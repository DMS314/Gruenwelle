// lsa-eigen (Option B, 07.12.2026): eigenes Ampelmodell je Signalgruppe aus den gespeicherten Stadt-Grünbeginnen (lsa_green_h).
// Wird alle 10 Minuten per pg_cron aufgerufen (Header x-gw-token, geprüft gegen das Vault-Secret gw_eigen_token über lsa_eigen_auth). Schreibt:
//   lsa_own       aktuelles Modell je Gruppe (Umlauf, Sicherheit, nächster Grünbeginn)
//   lsa_own_fc    Vorhersage 90–240 s voraus, die später mit der Stadt verglichen wird
//   lsa_own_q     Qualität je Tag, Tagestyp und Sicherheit (ok3 / ok10 gegen die Stadt-Grünbeginne)
// Die Stadt-Prognose bleibt Hauptquelle; dieses Modell dient zum Vergleich und als Rückfall.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { modell, classOf, berlin, fensterVorhersage, abstandStadt, TREFFER } from "./model.mjs";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

const DAY = 86400, HOUR = 3600;

// Zeilen aus lsa_green_h: nur Stunden, die in `hours` liegen (lokale Berliner Stunde), seit `since`. Seitenweise (max. 1000 je Aufruf).
type Row = { grp: string; h: string; s: number[] };
async function rowsSince(since: Date, hours: number[]): Promise<Row[]> {
  const out: Row[] = [];
  for (let off = 0; ; off += 1000) {
    const { data, error } = await sb.rpc("lsa_eigen_rows", { p_since: since.toISOString(), p_hours: hours, p_off: off, p_lim: 1000 });
    if (error) throw error;
    out.push(...((data || []) as Row[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}

// Grünbeginne (Sekunden seit 1970) aus Zeilen
function starts(rows: Row[]): Map<string, number[]> {
  const m = new Map<string, number[]>();
  for (const r of rows) {
    const base = Date.parse(r.h) / 1000;
    const a = m.get(r.grp) || [];
    for (const x of r.s || []) a.push(base + x);
    m.set(r.grp, a);
  }
  for (const a of m.values()) a.sort((x, y) => x - y);
  return m;
}

Deno.serve(async (req) => {
  // Token liegt nur im Supabase-Vault (gw_eigen_token), nie im Repo; ohne gültigen Token wird alles abgelehnt
  const tok = req.headers.get("x-gw-token") || "";
  const { data: okTok, error: eTok } = tok ? await sb.rpc("lsa_eigen_auth", { p: tok }) : { data: false, error: null };
  if (eTok || okTok !== true) return new Response(null, { status: 404 });
  const t0 = performance.now();
  try {
    const now = Math.floor(Date.now() / 1000);
    const nowDate = new Date(now * 1000);
    const hour = berlin(now).hour;
    const cls = classOf(now);

    // 1) Verlauf: 7 Tage, gleiche Tageszeit (±1 h) — Tagestyp wird unten gefiltert
    const todHours = [hour - 1, hour, hour + 1].map((h) => (h + 24) % 24);
    const histRows = await rowsSince(new Date(now * 1000 - 7 * DAY * 1000), todHours);
    // 2) Live: letzte 2 Stunden (alle Stunden)
    const liveRows = await rowsSince(new Date(now * 1000 - 2 * HOUR * 1000), Array.from({ length: 24 }, (_, i) => i));

    const hist = starts(histRows.filter((r) => classOf(Date.parse(r.h) / 1000) === cls));
    const live = starts(liveRows);

    // 3) Modell je Gruppe
    const models: any[] = [];
    const fc: any[] = [];
    for (const [grp, lv] of live) {
      const hs = hist.get(grp) || [];
      const m = modell(lv, hs, now);
      models.push({
        grp, cls, status: m.status, cyc: m.cyc ?? null, conf: m.conf ?? null, n: m.n ?? null,
        last_t: m.last ? new Date(m.last * 1000).toISOString() : null,
        next_t: m.next ? new Date(m.next * 1000).toISOString() : null,
        sicher: !!m.sicher, updated: nowDate.toISOString(),
      });
      const p = fensterVorhersage(m, now);
      if (p !== null) fc.push({ grp, pub: nowDate.toISOString(), t: new Date(p * 1000).toISOString(), cls, conf: m.conf, sicher: !!m.sicher });
    }
    for (let i = 0; i < models.length; i += 500) {
      const { error } = await sb.from("lsa_own").upsert(models.slice(i, i + 500), { onConflict: "grp" });
      if (error) throw error;
    }

    // 4) Qualität: frühere Vorhersagen, deren Zeitpunkt vorbei ist (≥ 60 s), gegen die Stadt-Grünbeginne vergleichen
    const { data: due, error: e1 } = await sb.from("lsa_own_fc").select("id, grp, t, cls, sicher")
      .lte("t", new Date((now - 60) * 1000).toISOString()).limit(5000);
    if (e1) throw e1;
    let evaluated = 0;
    if (due && due.length) {
      const grps = [...new Set(due.map((d: any) => d.grp))];
      const cityRows: Row[] = [];
      const hMin = new Date((now - 3 * HOUR) * 1000); // Fenster genug weit
      for (let i = 0; i < grps.length; i += 200) {
        for (let off = 0; ; off += 1000) {
          const { data, error } = await sb.from("lsa_green_h").select("grp, h, s").in("grp", grps.slice(i, i + 200))
            .gte("h", hMin.toISOString()).order("grp").order("h").range(off, off + 999);
          if (error) throw error;
          cityRows.push(...((data || []) as Row[]));
          if (!data || data.length < 1000) break;
        }
      }
      const city = starts(cityRows);
      const agg = new Map<string, { day: string; cls: string; sicher: boolean; n: number; ok3: number; ok10: number }>();
      for (const d of due as any[]) {
        const tt = Date.parse(d.t) / 1000;
        const err = abstandStadt(tt, city.get(d.grp) || []);
        const day = new Date(tt * 1000).toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
        const key = `${day}|${d.cls}|${d.sicher}`;
        const a = agg.get(key) || { day, cls: d.cls, sicher: d.sicher, n: 0, ok3: 0, ok10: 0 };
        a.n++;
        if (err <= TREFFER) a.ok3++;
        if (err <= 10) a.ok10++;
        agg.set(key, a);
        evaluated++;
      }
      const { error: e2 } = await sb.rpc("lsa_own_add", { p: [...agg.values()] });
      if (e2) throw e2;
      const ids = due.map((d: any) => d.id);
      for (let i = 0; i < ids.length; i += 500) {
        const { error } = await sb.from("lsa_own_fc").delete().in("id", ids.slice(i, i + 500));
        if (error) throw error;
      }
    }

    // 5) Neue Vorhersagen speichern
    for (let i = 0; i < fc.length; i += 500) {
      const { error } = await sb.from("lsa_own_fc").insert(fc.slice(i, i + 500));
      if (error) throw error;
    }

    const out = {
      ok: true, cls, gruppen: models.length, ok_modell: models.filter((m) => m.status === "ok").length,
      sicher: models.filter((m) => m.sicher).length, vorhersagen: fc.length, verglichen: evaluated,
      ms: Math.round(performance.now() - t0),
    };
    console.log(JSON.stringify(out));
    return Response.json(out);
  } catch (e) {
    const msg = e instanceof Error ? e.message : JSON.stringify(e);
    console.error("lsa-eigen", msg);
    return Response.json({ ok: false, error: msg.slice(0, 500) }, { status: 500 });
  }
});
