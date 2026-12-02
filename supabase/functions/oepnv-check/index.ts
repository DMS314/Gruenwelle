// oepnv-check: einmalige Prüfung der Mobilithek-Abos für ÖPNV-Echtzeit (SIRI ET Oberelbe, DELFI GTFS-RT).
// Gibt nur eine Zusammenfassung zurück (keine Rohdaten).
// Schutz: Einmal-Schlüssel (Header x-nonce), der vorher per SQL in public.check_nonce angelegt wird und hier verbraucht wird.
// Aufruf (SQL):
//   with n as (insert into public.check_nonce(n) values (encode(gen_random_bytes(24),'hex')) returning n)
//   select net.http_post(url := '<projekt>/functions/v1/oepnv-check', headers := jsonb_build_object('x-nonce',(select n from n)), body := '{}'::jsonb, timeout_milliseconds := 140000);
//   danach: select content from net._http_response where id = <req_id>;
import forge from "npm:node-forge@1.3.1";
import GtfsRealtimeBindings from "npm:gtfs-realtime-bindings@1.1.1";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const SIRI = "1065021033039159296";
const GTFSRT = "1065018294355759104";
const H = "https://mobilithek.info:8443/mobilithek/api/v1.0/subscription";
const LEIPZIG = "de:14713:";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

function client() {
  const b64 = (Deno.env.get("MOBILITHEK_P12") || Deno.env.get("MOBILITHEK_12") || "").replace(/\s+/g, "");
  const pass = Deno.env.get("MOBILITHEK_P12_PASS") || Deno.env.get("MOBILITHEK_12_PASS") || "";
  const p12 = forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(forge.util.decode64(b64)), false, pass);
  const kb = [
    ...(p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag })[forge.pki.oids.pkcs8ShroudedKeyBag] || []),
    ...(p12.getBags({ bagType: forge.pki.oids.keyBag })[forge.pki.oids.keyBag] || []),
  ];
  const cb = p12.getBags({ bagType: forge.pki.oids.certBag })[forge.pki.oids.certBag] || [];
  // @ts-ignore Deno API
  return Deno.createHttpClient({ key: forge.pki.privateKeyToPem(kb[0].key), cert: cb.map((b: any) => forge.pki.certificateToPem(b.cert)).join("\n") });
}

async function pull(c: any, sub: string) {
  const t0 = Date.now();
  // Adresse laut Mobilithek-Abo-Seite; ältere Form als Ersatz
  let r = await fetch(`https://mobilithek.info:8443/mobilithek/api/v1.0/container/subscription?subscriptionID=${sub}`, { headers: { "Accept-Encoding": "gzip" }, client: c } as any);
  if (r.status === 403 || r.status === 404) { await r.body?.cancel(); r = await fetch(`${H}/${sub}/clientPullService?subscriptionID=${sub}`, { headers: { "Accept-Encoding": "gzip" }, client: c } as any); }
  const buf = new Uint8Array(await r.arrayBuffer());
  const hd: Record<string, string> = {};
  for (const k of ["content-type", "etag", "last-modified", "date"]) { const v = r.headers.get(k); if (v) hd[k] = v; }
  return { status: r.status, ms: Date.now() - t0, bytes: buf.length, headers: hd, buf };
}

const tag = (s: string, n: string) => { const m = s.match(new RegExp(`<(?:\\w+:)?${n}[^>]*>([^<]*)<`)); return m ? m[1] : null; };

function siri(x: string) {
  const ops = new Map<string, number>(); const lines = new Map<string, number>();
  let journeys = 0, inL = 0, lvb = 0, canc = 0; const delays: number[] = []; const samples: any[] = [];
  const stamp = tag(x, "ResponseTimestamp");
  const re = /<(?:\w+:)?EstimatedVehicleJourney\b[^>]*>([\s\S]*?)<\/(?:\w+:)?EstimatedVehicleJourney>/g;
  for (const m of x.matchAll(re)) {
    journeys++;
    const j = m[1];
    const op = tag(j, "OperatorRef") || "";
    ops.set(op, (ops.get(op) || 0) + 1);
    const stops = [...j.matchAll(/<(?:\w+:)?StopPointRef[^>]*>([^<]*)</g)].map((a) => a[1]);
    const L = stops.some((s) => s.startsWith(LEIPZIG));
    if (L) inL++;
    const ln = tag(j, "PublishedLineName") || tag(j, "LineRef") || "?";
    if (!(/LVB|Leipziger/i.test(op) || (L && /^(\d{1,2}|N\d+|SEV\d*)$/.test(ln)))) continue;
    lvb++;
    lines.set(ln, (lines.get(ln) || 0) + 1);
    if (/<(?:\w+:)?Cancellation>true</.test(j)) canc++;
    const call = j.match(/<(?:\w+:)?EstimatedCall\b[^>]*>([\s\S]*?)<\/(?:\w+:)?EstimatedCall>/);
    if (call) {
      const a = tag(call[1], "AimedDepartureTime") || tag(call[1], "AimedArrivalTime");
      const e = tag(call[1], "ExpectedDepartureTime") || tag(call[1], "ExpectedArrivalTime");
      if (a && e) delays.push((Date.parse(e) - Date.parse(a)) / 1000);
    }
    if (samples.length < 4) {
      const fields = [...new Set([...j.matchAll(/<(?:\w+:)?(\w+)[\s>]/g)].map((a) => a[1]))].slice(0, 30);
      samples.push({ linie: ln, betreiber: op, lineRef: tag(j, "LineRef"), fahrtRef: tag(j, "DatedVehicleJourneyRef"), halte: stops.length, erster_halt: stops[0], felder: fields });
    }
  }
  const sorted = [...ops.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);
  return {
    zeitstempel: stamp, fahrten_gesamt: journeys, fahrten_mit_halt_in_leipzig: inL, lvb_fahrten: lvb,
    lvb_linien: Object.fromEntries([...lines.entries()].sort((a, b) => b[1] - a[1])), lvb_ausfaelle: canc,
    lvb_verspaetung: delays.length ? { anzahl: delays.length, mittel_s: Math.round(delays.reduce((s, d) => s + d, 0) / delays.length), max_s: Math.max(...delays), unter_1_min: +(delays.filter((d) => Math.abs(d) < 60).length / delays.length).toFixed(2) } : null,
    betreiber_top: sorted, beispiele: samples,
  };
}

function gtfsrt(buf: Uint8Array) {
  const f = GtfsRealtimeBindings.transit_realtime.FeedMessage.decode(buf);
  let tu = 0, al = 0, inL = 0;
  for (const e of f.entity) {
    if (e.tripUpdate) { tu++; if ((e.tripUpdate.stopTimeUpdate || []).some((s: any) => (s.stopId || "").startsWith(LEIPZIG))) inL++; }
    if (e.alert) al++;
  }
  return { zeitstempel: Number(f.header.timestamp), trip_updates: tu, alerts: al, trip_updates_mit_halt_in_leipzig_dhid: inL };
}

Deno.serve(async (req) => {
  const n = req.headers.get("x-nonce") || "";
  if (n.length < 20) return new Response("nein", { status: 403 });
  const { data } = await sb.from("check_nonce").delete().eq("n", n).gt("created_at", new Date(Date.now() - 600000).toISOString()).select("n");
  if (!data || !data.length) return new Response("nein", { status: 403 });
  const out: any = {};
  try {
    const c = client();
    for (const [name, sub] of [["siri_et_oberelbe", SIRI], ["delfi_gtfsrt", GTFSRT]]) {
      try {
        const r = await pull(c, sub);
        const o: any = { http: r.status, ms: r.ms, bytes: r.bytes, headers: r.headers };
        if (r.status === 200 && r.bytes) {
          try {
            if (name === "siri_et_oberelbe") o.auswertung = siri(new TextDecoder().decode(r.buf));
            else o.auswertung = gtfsrt(r.buf);
          } catch (e) { o.fehler = String(e).slice(0, 200); o.anfang = new TextDecoder().decode(r.buf.slice(0, 300)); }
        } else if (r.bytes) o.antwort = new TextDecoder().decode(r.buf.slice(0, 400));
        out[name] = o;
      } catch (e) { out[name] = { fehler: String(e).slice(0, 300) }; }
    }
  } catch (e) { out.fehler = String(e).slice(0, 300); }
  return new Response(JSON.stringify(out), { headers: { "Content-Type": "application/json" } });
});
