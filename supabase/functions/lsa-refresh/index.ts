// lsa-refresh: wird jede Minute per pg_cron aufgerufen (Header x-gw-token).
// Holt die LSA-Schaltzeitprognose (und stündlich die Haltelinien) von der Mobilithek
// und schreibt sie kompakt in lsa_prog / lsa_stop (über lsa_put).
// Seit 01.12.2026: je Haltelinie die Fahrtrichtungen ihrer Verkehrsströme (turns l/s/r/u, ex = Ausfahrt-Peilungen) aus den OpenLR-Linien.
import forge from "npm:node-forge@1.3.1";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const PROG = "1063213005260148736";
const STOP = "1063213513819705344";
const H = "https://mobilithek.info:8443/mobilithek/api/v1.0/subscription";
const TOKEN = Deno.env.get("GW_TOKEN") || "TOKEN";   // echter Wert nur in der Supabase-Version (nicht im öffentlichen Repo)
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

let client: Deno.HttpClient | null = null;
function loadClient() {
  if (client) return client;
  const b64 = (Deno.env.get("MOBILITHEK_P12") || Deno.env.get("MOBILITHEK_12") || "").replace(/\s+/g, "");
  const pass = Deno.env.get("MOBILITHEK_P12_PASS") || Deno.env.get("MOBILITHEK_12_PASS") || "";
  const p12 = forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(forge.util.decode64(b64)), false, pass);
  const kb = [
    ...(p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag })[forge.pki.oids.pkcs8ShroudedKeyBag] || []),
    ...(p12.getBags({ bagType: forge.pki.oids.keyBag })[forge.pki.oids.keyBag] || []),
  ];
  const cb = p12.getBags({ bagType: forge.pki.oids.certBag })[forge.pki.oids.certBag] || [];
  // @ts-ignore Deno API
  client = Deno.createHttpClient({
    key: forge.pki.privateKeyToPem(kb[0].key),
    cert: cb.map((b: any) => forge.pki.certificateToPem(b.cert)).join("\n"),
  });
  return client;
}

async function pull(sub: string) {
  const r = await fetch(`${H}/${sub}/clientPullService?subscriptionID=${sub}`, {
    headers: { "Accept-Encoding": "gzip" }, client: loadClient(),
  } as any);
  if (r.status !== 200) throw new Error(`Mobilithek ${sub}: HTTP ${r.status}`);
  return await r.text();
}

const tag = (s: string, n: string) => {
  const a = s.indexOf(`<${n}>`); if (a < 0) return null;
  const b = s.indexOf(`</${n}>`, a); return s.slice(a + n.length + 2, b);
};

// OpenLR-Linie (Binärformat v3) entschlüsseln: Punkte mit Lage und Peilung. Der letzte Punkt zeigt rückwärts (OpenLR-Regel).
function olr(b64: string) {
  const s = atob(b64); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  const i24 = (o: number) => { let v = (b[o] << 16) | (b[o + 1] << 8) | b[o + 2]; if (v & 0x800000) v -= 0x1000000; return v; };
  const i16 = (o: number) => { let v = (b[o] << 8) | b[o + 1]; if (v & 0x8000) v -= 0x10000; return v; };
  const deg = (v: number) => (v - Math.sign(v) * 0.5) * 360 / 16777216;
  const P: { lat: number; lon: number; brg: number }[] = []; let o = 1;
  let lon = deg(i24(o)), lat = deg(i24(o + 3)); o += 6;
  P.push({ lat, lon, brg: ((b[o + 1] & 31) + 0.5) * 11.25 }); o += 3;
  while (b.length - o >= 13) { lon += i16(o) / 100000; lat += i16(o + 2) / 100000; P.push({ lat, lon, brg: ((b[o + 5] & 31) + 0.5) * 11.25 }); o += 7; }
  if (b.length - o < 6) throw new Error("OpenLR zu kurz");
  lon += i16(o) / 100000; lat += i16(o + 2) / 100000; P.push({ lat, lon, brg: ((b[o + 5] & 31) + 0.5) * 11.25 });
  return P;
}
// Fahrtrichtung eines Verkehrsstroms: Ausfahrt-Peilung (letzter Punkt + 180°) gegen die Richtung der Haltelinie
function turnOf(stopBrg: number, exitBrg: number) {
  const d = ((exitBrg - stopBrg) % 360 + 540) % 360 - 180;   // -180..180, positiv = rechts
  return Math.abs(d) <= 30 ? "s" : Math.abs(d) >= 150 ? "u" : d > 0 ? "r" : "l";
}
function parseStop(x: string) {
  const byId = new Map<string, any>();
  for (const m of x.matchAll(/<trafficStream>([\s\S]*?)<\/trafficStream>/g)) {
    const t = m[1];
    let ex: number | null = null;
    const ol = tag(t, "base64binary");
    if (ol) { try { const P = olr(ol); ex = Math.round((P[P.length - 1].brg + 180) % 360); } catch (_) { /* Strom ohne Richtung */ } }
    for (const sp of t.matchAll(/<stopLinePoint id="[^"]+">([\s\S]*?)<\/stopLinePoint>/g)) {
      const b = sp[1];
      const grp = tag(b, "mainSignalGroupId"); if (!grp) continue;
      const s = {
        grp, anl: tag(b, "trafficSignalId") || "", lat: +(tag(b, "latitude") || 0), lon: +(tag(b, "longitude") || 0),
        brg: Math.round(+(tag(b, "stopLineBearing") || 0)), lanes: +(tag(b, "numberOfLanes") || 0), pos: +(tag(b, "lanePositionOnRoadSegment") || 0),
      };
      if (!s.lat) continue;
      const id = `${s.grp}|${s.lat}|${s.lon}|${s.brg}|${s.pos}`;
      let r = byId.get(id); if (!r) byId.set(id, r = { id, ...s, T: new Set<string>(), E: new Set<number>() });
      r.lanes = Math.max(r.lanes, s.lanes);
      if (ex != null) { r.T.add(turnOf(s.brg, ex)); r.E.add(ex); }
    }
  }
  return [...byId.values()].map(({ T, E, ...r }) => ({ ...r, turns: "lsru".split("").filter((c) => T.has(c)).join("") || null, ex: E.size ? [...E].join(",") : null }));
}

function parseProg(x: string, want: Set<string>) {
  const out: any[] = [];
  const parts = x.split("<trafficSignalDynamicData>"); parts.shift();
  for (const p of parts) {
    if (tag(p, "signalOperatingStatus") !== "normalOperation") continue;
    const name = (tag(p, "trafficSignalID") || "").replace(/_/g, " ");
    const gp = p.split("<trafficSignalGroupDynamicData>"); gp.shift();
    for (const g of gp) {
      const id = tag(g, "signalGroupId"); if (!id || !want.has(id)) continue;
      const v: number[] = [];
      for (const m of g.matchAll(/second="(\d+)"><probabiltyForGo>([\d.]+)</g)) v.push(+m[1], +m[2]);
      out.push({
        g: id, a: String(Math.floor(+id / 1000)), n: name, s: tag(g, "signalState") || "",
        c: +(tag(g, "signalCycleTime") || 0), b: Date.parse(tag(g, "signalBaseTime") || ""), e: Date.parse(tag(g, "endOfPeriod") || ""), v,
      });
    }
  }
  const m = new Map<string, any>(); for (const r of out) m.set(r.g, r); // doppelte Gruppen-IDs vermeiden
  return { pub: tag(x, "publicationTime"), rows: [...m.values()] };
}

Deno.serve(async (req) => {
  if (req.headers.get("x-gw-token") !== TOKEN) return new Response(null, { status: 404 });
  const t0 = performance.now();
  try {
    // Haltelinien: wenn älter als 60 Min oder leer
    const { data: last } = await sb.from("lsa_stop").select("updated").order("updated", { ascending: false }).limit(1);
    const stale = !last?.length || Date.now() - Date.parse(last[0].updated) > 60 * 60_000;
    const [px, sx] = await Promise.all([pull(PROG), stale ? pull(STOP) : Promise.resolve(null)]);
    let stopsNew: any[] | null = null, want: Set<string>;
    if (sx) { stopsNew = parseStop(sx); want = new Set(stopsNew.map((s) => s.grp)); }
    else {
      want = new Set();
      for (let off = 0; off < 20000; off += 1000) { // PostgREST liefert max. 1000 Zeilen je Abfrage
        const { data, error } = await sb.from("lsa_stop").select("grp").order("id").range(off, off + 999);
        if (error) throw error;
        for (const r of data || []) want.add((r as any).grp);
        if (!data || data.length < 1000) break;
      }
    }
    const p = parseProg(px, want);
    const { data: res, error } = await sb.rpc("lsa_put", { p_prog: p.rows, p_pub: p.pub, p_stops: stopsNew });
    if (error) throw error;
    const out = { ok: true, pub: p.pub, res, ms: Math.round(performance.now() - t0), ...(stopsNew ? { turns: stopsNew.filter((s) => s.turns).length } : {}) };
    console.log(JSON.stringify(out));
    return Response.json(out);
  } catch (e) {
    const msg = e instanceof Error ? e.message : JSON.stringify(e);
    console.error("lsa-refresh", msg);
    return Response.json({ ok: false, error: msg.slice(0, 500) }, { status: 500 });
  }
});
