// Grünwelle: Echtzeit-Abfahrten (LVB) aus dem freien GTFS-RT-Strom von gtfs.de (CC BY-SA 4.0).
// Der Strom ist bundesweit (~20 MB) und ohne CORS, deshalb holt ihn diese Funktion und gibt der App
// nur die Fahrten zurück, die sie gerade anzeigt.
// Aufruf: GET /functions/v1/oepnv-rt?t=<trip_id>,<trip_id>,...   (höchstens 80 Fahrten)
//         GET /functions/v1/oepnv-rt                                (nur Zustand: Stand, Anzahl Leipziger Fahrten)
// Antwort: { t: Stand des Stroms (Unix-s), n: Leipziger Fahrten mit Echtzeit,
//            r: { "<trip_id>|<JJJJMMTT>": "x" (fällt aus) | [[Halt-Nr., Zeit (Unix-s) oder 0, Verspätung (s) oder null, entfällt 0/1], ...] } }
// Abgerufen wird nur auf Anfrage (kein Zeitplan), höchstens alle 30 s je Server-Instanz.
// Welche Fahrten zu Leipzig gehören, steht in trips.txt im Zweig „fahrplan“ (vom Fahrplan-Job gebaut).
// Prüfung (ab 14.12.2026): gtfs.de vergibt die Fahrt-IDs bei jedem Fahrplan-Stand neu. Bezieht sich der Echtzeit-Strom auf einen
// anderen Stand als die Kacheln der App, zeigt dieselbe ID auf eine fremde Fahrt (Fahrt 14.12.2026: 402 von 578 Treffern fuhren laut
// Kachel an einem anderen Tag). Darum wird jede Leipziger Fahrt an ihren Halten geprüft: Die stop_id jedes Halts im Strom muss zur
// stop_id derselben Halt-Nr. in tripstops.json passen. Passt weniger als die Hälfte, wird die Fahrt verworfen (die App zeigt dann
// den Fahrplan). Antwort zusätzlich: chk = { ok, bad, un } (geprüft passend, verworfen, nicht prüfbar) und feed = Stand der Kacheln.
// trips.txt/tripstops.json werden neu geladen, sobald sich feed.txt im Zweig ändert (geprüft höchstens alle 2 Minuten).
const FEED = 'https://realtime.gtfs.de/realtime-free.pb';
const FP = 'https://raw.githubusercontent.com/DMS314/Gruenwelle/fahrplan/';
const TTL = 30_000, REF_TTL = 120_000, MAX_Q = 80;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, x-client-info, content-type', 'Access-Control-Allow-Methods': 'GET, OPTIONS' };

type Stu = [number, number, number | null, number];
type Chk = { ok: number; bad: number; un: number };
type Rt = { at: number; t: number; r: Map<string, 'x' | Stu[]>; feed: string; chk: Chk };
type Ref = { at: number; full: number; feed: string; set: Set<string>; pat: (string | number)[][] | null; tp: Map<string, number> | null; pm: Map<number, Map<number, string>> };
let ref: Ref | null = null;
let rt: Rt | null = null;
let busy: Promise<Rt> | null = null;

const out = (status: number, body: unknown, maxAge = 0) => new Response(JSON.stringify(body), {
  status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8', 'cache-control': maxAge ? `public, max-age=${maxAge}` : 'no-store' },
});

async function txt(name: string): Promise<string> {
  const r = await fetch(FP + name, { headers: { 'cache-control': 'no-cache' } });
  if (!r.ok) throw new Error(name + ' HTTP ' + r.status);
  return await r.text();
}
async function refLoad(): Promise<Ref> {
  if (ref && Date.now() - ref.at < REF_TTL) return ref;
  try {
    const feed = (await txt('feed.txt').catch(() => '')).trim();
    // ohne feed.txt (älterer Fahrplan-Job) oder bei Lesefehler: spätestens nach 3 h trotzdem neu laden
    if (ref && feed === ref.feed && (feed || Date.now() - ref.full < 3 * 3600_000)) { ref.at = Date.now(); return ref; }
    const set = new Set((await txt('trips.txt')).split('\n').map((s) => s.trim()).filter(Boolean));
    if (set.size < 100) throw new Error('trips.txt zu klein (' + set.size + ')');
    let pat: Ref['pat'] = null, tp: Ref['tp'] = null;
    try { const j = JSON.parse(await txt('tripstops.json')); pat = j.p; tp = new Map(Object.entries(j.t as Record<string, number>)); }
    catch (e) { console.error('oepnv-rt: tripstops.json fehlt (' + e + '), ohne Prüfung'); }
    ref = { at: Date.now(), full: Date.now(), feed, set, pat, tp, pm: new Map() };
  } catch (e) {
    if (!ref) throw e;
    console.error('oepnv-rt: ' + e + ' – nutze alte Liste');
    ref.at = Date.now() - REF_TTL + 30_000; // in 30 s erneut versuchen
  }
  return ref;
}
// Halt-Nr. → stop_id einer Fahrt laut Fahrplan (null = nicht prüfbar)
function stopsOf(R: Ref, id: string): Map<number, string> | null {
  if (!R.pat || !R.tp) return null;
  const i = R.tp.get(id);
  if (i === undefined) return null;
  let m = R.pm.get(i);
  if (!m) { m = new Map(); const P = R.pat[i]; for (let k = 0; k + 1 < P.length; k += 2) m.set(Number(P[k]), String(P[k + 1])); R.pm.set(i, m); }
  return m;
}

// ---------- kleiner Protobuf-Leser (nur was GTFS-RT TripUpdates brauchen) ----------
let b = new Uint8Array(0), p = 0;
function vr(): number { let r = 0, m = 1, x; do { x = b[p++]; r += (x & 127) * m; m *= 128; } while (x & 128); return r; }
function i32(): number { let lo = 0, s = 0, x; do { x = b[p++]; if (s < 32) lo |= (x & 127) << s; s += 7; } while (x & 128); return lo | 0; }
function skip(wt: number) { if (wt === 0) vr(); else if (wt === 1) p += 8; else if (wt === 2) { const n = vr(); p += n; } else if (wt === 5) p += 4; else throw new Error('Wire-Typ ' + wt); }
const dec = new TextDecoder();
function str(): string { const n = vr(); const s = dec.decode(b.subarray(p, p + n)); p += n; return s; }

// StopTimeEvent: delay(1) int32, time(2) int64
function ev(end: number): [number, number | null] {
  let t = 0, d: number | null = null;
  while (p < end) { const k = vr(), f = k >>> 3, wt = k & 7; if (f === 1 && wt === 0) d = i32(); else if (f === 2 && wt === 0) t = vr(); else skip(wt); }
  return [t, d];
}
// StopTimeUpdate: stop_sequence(1), arrival(2), departure(3), stop_id(4), schedule_relationship(5); stop_id landet in lastSid
let lastSid = '';
function stu(end: number): Stu {
  let seq = -1, arr: [number, number | null] | null = null, dep: [number, number | null] | null = null, rel = 0;
  lastSid = '';
  while (p < end) {
    const k = vr(), f = k >>> 3, wt = k & 7;
    if (f === 1 && wt === 0) seq = vr();
    else if ((f === 2 || f === 3) && wt === 2) { const n = vr(), e = p + n; const v = ev(e); p = e; if (f === 2) arr = v; else dep = v; }
    else if (f === 5 && wt === 0) rel = vr();
    else if (f === 4 && wt === 2) lastSid = str();
    else skip(wt);
  }
  const v = dep && (dep[0] || dep[1] !== null) ? dep : arr || [0, null];
  return [seq, v[0], v[1], rel === 1 ? 1 : 0];
}
// TripDescriptor: trip_id(1), start_date(3), schedule_relationship(4)
function trip(end: number) {
  let id = '', date = '', rel = 0;
  while (p < end) { const k = vr(), f = k >>> 3, wt = k & 7; if (f === 1 && wt === 2) id = str(); else if (f === 3 && wt === 2) date = str(); else if (f === 4 && wt === 0) rel = vr(); else skip(wt); }
  return { id, date, rel };
}
// TripUpdate: trip(1), stop_time_update(2), delay(5)
function tripUpdate(end: number, R: Ref, r: Rt['r'], chk: Chk) {
  const keep = R.set;
  const start = p;
  let td: ReturnType<typeof trip> | null = null;
  // erst nur die Fahrt-Kennung lesen; fremde Fahrten (fast alle) gleich überspringen
  while (p < end) { const k = vr(), f = k >>> 3, wt = k & 7; if (f === 1 && wt === 2) { const n = vr(), e = p + n; td = trip(e); p = e; break; } skip(wt); }
  if (!td || !keep.has(td.id)) { p = end; return; }
  const key = td.id + '|' + td.date;
  if (td.rel === 3) { r.set(key, 'x'); chk.un++; p = end; return; }
  p = start;
  const list: Stu[] = [];
  const want = stopsOf(R, td.id);
  let cmp = 0, hit = 0;
  let tripDelay: number | null = null;
  while (p < end) {
    const k = vr(), f = k >>> 3, wt = k & 7;
    if (f === 2 && wt === 2) {
      const n = vr(), e = p + n; const u = stu(e); p = e; list.push(u);
      if (want && lastSid && u[0] >= 0) { const w = want.get(u[0]); if (w !== undefined) { cmp++; if (w === lastSid) hit++; } }
    }
    else if (f === 5 && wt === 0) tripDelay = i32();
    else skip(wt);
  }
  // nur Verspätung der ganzen Fahrt: als Halt-Nr. -1 weitergeben (gilt dann für alle Halte)
  if (!list.length && tripDelay !== null) list.push([-1, 0, tripDelay, 0]);
  if (!cmp) chk.un++;
  else if (hit * 2 < cmp) { chk.bad++; return; }   // gehört zu einem anderen Fahrplan-Stand: verwerfen
  else chk.ok++;
  if (list.length) r.set(key, list);
}

function parse(buf: Uint8Array, R: Ref): Rt {
  b = buf; p = 0;
  const r: Rt['r'] = new Map();
  const chk: Chk = { ok: 0, bad: 0, un: 0 };
  let t = 0;
  while (p < b.length) {
    const k = vr(), f = k >>> 3, wt = k & 7;
    if (f === 1 && wt === 2) { // FeedHeader: timestamp(3)
      const n = vr(), e = p + n;
      while (p < e) { const k2 = vr(); if ((k2 >>> 3) === 3 && (k2 & 7) === 0) t = vr(); else skip(k2 & 7); }
      p = e;
    } else if (f === 2 && wt === 2) { // FeedEntity: trip_update(3)
      const n = vr(), e = p + n;
      while (p < e) { const k2 = vr(), f2 = k2 >>> 3, w2 = k2 & 7; if (f2 === 3 && w2 === 2) { const m = vr(), e2 = p + m; tripUpdate(e2, R, r, chk); p = e2; } else skip(w2); }
      p = e;
    } else skip(wt);
  }
  b = new Uint8Array(0);
  if (chk.bad) console.log('oepnv-rt: ' + chk.bad + ' Fahrten verworfen (anderer Fahrplan-Stand), ' + chk.ok + ' passend, ' + chk.un + ' nicht prüfbar');
  return { at: Date.now(), t, r, feed: R.feed, chk };
}

async function load(): Promise<Rt> {
  if (busy) return busy;
  if (rt && Date.now() - rt.at < TTL && (!ref || Date.now() - ref.at < REF_TTL)) return rt;
  busy = (async () => {
    try {
      const R = await refLoad();
      if (rt && Date.now() - rt.at < TTL && rt.feed === R.feed) return rt;
      const res = await fetch(FEED, { headers: { 'Accept-Encoding': 'gzip' } });
      if (!res.ok) throw new Error('gtfs.de HTTP ' + res.status);
      rt = parse(new Uint8Array(await res.arrayBuffer()), R);
      return rt;
    } finally { busy = null; }
  })();
  return busy;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (req.method !== 'GET') return out(405, { e: 'nur GET' });
  const q = (new URL(req.url).searchParams.get('t') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (q.length > MAX_Q) return out(400, { e: 'höchstens ' + MAX_Q + ' Fahrten' });
  let d: Rt;
  try { d = await load(); } catch (e) {
    console.error('oepnv-rt: ' + e);
    if (!rt) return out(503, { e: String(e) });
    d = rt; // alter Stand ist besser als keiner; die App zeigt das Alter an
  }
  const r: Record<string, unknown> = {};
  if (q.length) {
    const want = new Set(q);
    for (const [k, v] of d.r) if (want.has(k.slice(0, k.indexOf('|')))) r[k] = v;
  }
  return out(200, { t: d.t, n: d.r.size, r, chk: d.chk, feed: d.feed }, 15);
});
