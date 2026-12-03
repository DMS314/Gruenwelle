// Grünwelle: Echtzeit-Abfahrten (LVB) aus dem freien GTFS-RT-Strom von gtfs.de (CC BY-SA 4.0).
// Der Strom ist bundesweit (~20 MB) und ohne CORS, deshalb holt ihn diese Funktion und gibt der App
// nur die Fahrten zurück, die sie gerade anzeigt.
// Aufruf: GET /functions/v1/oepnv-rt?t=<trip_id>,<trip_id>,...   (höchstens 80 Fahrten)
//         GET /functions/v1/oepnv-rt                                (nur Zustand: Stand, Anzahl Leipziger Fahrten)
// Antwort: { t: Stand des Stroms (Unix-s), n: Leipziger Fahrten mit Echtzeit,
//            r: { "<trip_id>|<JJJJMMTT>": "x" (fällt aus) | [[Halt-Nr., Zeit (Unix-s) oder 0, Verspätung (s) oder null, entfällt 0/1], ...] } }
// Abgerufen wird nur auf Anfrage (kein Zeitplan), höchstens alle 30 s je Server-Instanz.
// Welche Fahrten zu Leipzig gehören, steht in trips.txt im Zweig „fahrplan“ (vom Fahrplan-Job gebaut).
const FEED = 'https://realtime.gtfs.de/realtime-free.pb';
const TRIPS = 'https://raw.githubusercontent.com/DMS314/Gruenwelle/fahrplan/trips.txt';
const TTL = 30_000, TRIPS_TTL = 3 * 3600_000, MAX_Q = 80;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, x-client-info, content-type', 'Access-Control-Allow-Methods': 'GET, OPTIONS' };

type Stu = [number, number, number | null, number];
type Rt = { at: number; t: number; r: Map<string, 'x' | Stu[]> };
let trips: { at: number; set: Set<string> } | null = null;
let rt: Rt | null = null;
let busy: Promise<Rt> | null = null;

const out = (status: number, body: unknown, maxAge = 0) => new Response(JSON.stringify(body), {
  status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8', 'cache-control': maxAge ? `public, max-age=${maxAge}` : 'no-store' },
});

async function tripSet(): Promise<Set<string>> {
  if (trips && Date.now() - trips.at < TRIPS_TTL) return trips.set;
  try {
    const r = await fetch(TRIPS);
    if (!r.ok) throw new Error('trips.txt HTTP ' + r.status);
    const set = new Set((await r.text()).split('\n').map((s) => s.trim()).filter(Boolean));
    if (set.size < 100) throw new Error('trips.txt zu klein (' + set.size + ')');
    trips = { at: Date.now(), set };
  } catch (e) {
    if (!trips) throw e;
    console.error('oepnv-rt: ' + e + ' – nutze alte Liste');
    trips.at = Date.now() - TRIPS_TTL + 600_000; // in 10 Min erneut versuchen
  }
  return trips.set;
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
// StopTimeUpdate: stop_sequence(1), arrival(2), departure(3), schedule_relationship(5)
function stu(end: number): Stu {
  let seq = -1, arr: [number, number | null] | null = null, dep: [number, number | null] | null = null, rel = 0;
  while (p < end) {
    const k = vr(), f = k >>> 3, wt = k & 7;
    if (f === 1 && wt === 0) seq = vr();
    else if ((f === 2 || f === 3) && wt === 2) { const n = vr(), e = p + n; const v = ev(e); p = e; if (f === 2) arr = v; else dep = v; }
    else if (f === 5 && wt === 0) rel = vr();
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
function tripUpdate(end: number, keep: Set<string>, r: Rt['r']) {
  const start = p;
  let td: ReturnType<typeof trip> | null = null;
  // erst nur die Fahrt-Kennung lesen; fremde Fahrten (fast alle) gleich überspringen
  while (p < end) { const k = vr(), f = k >>> 3, wt = k & 7; if (f === 1 && wt === 2) { const n = vr(), e = p + n; td = trip(e); p = e; break; } skip(wt); }
  if (!td || !keep.has(td.id)) { p = end; return; }
  const key = td.id + '|' + td.date;
  if (td.rel === 3) { r.set(key, 'x'); p = end; return; }
  p = start;
  const list: Stu[] = [];
  let tripDelay: number | null = null;
  while (p < end) {
    const k = vr(), f = k >>> 3, wt = k & 7;
    if (f === 2 && wt === 2) { const n = vr(), e = p + n; list.push(stu(e)); p = e; }
    else if (f === 5 && wt === 0) tripDelay = i32();
    else skip(wt);
  }
  // nur Verspätung der ganzen Fahrt: als Halt-Nr. -1 weitergeben (gilt dann für alle Halte)
  if (!list.length && tripDelay !== null) list.push([-1, 0, tripDelay, 0]);
  if (list.length) r.set(key, list);
}

function parse(buf: Uint8Array, keep: Set<string>): Rt {
  b = buf; p = 0;
  const r: Rt['r'] = new Map();
  let t = 0;
  while (p < b.length) {
    const k = vr(), f = k >>> 3, wt = k & 7;
    if (f === 1 && wt === 2) { // FeedHeader: timestamp(3)
      const n = vr(), e = p + n;
      while (p < e) { const k2 = vr(); if ((k2 >>> 3) === 3 && (k2 & 7) === 0) t = vr(); else skip(k2 & 7); }
      p = e;
    } else if (f === 2 && wt === 2) { // FeedEntity: trip_update(3)
      const n = vr(), e = p + n;
      while (p < e) { const k2 = vr(), f2 = k2 >>> 3, w2 = k2 & 7; if (f2 === 3 && w2 === 2) { const m = vr(), e2 = p + m; tripUpdate(e2, keep, r); p = e2; } else skip(w2); }
      p = e;
    } else skip(wt);
  }
  b = new Uint8Array(0);
  return { at: Date.now(), t, r };
}

async function load(): Promise<Rt> {
  if (rt && Date.now() - rt.at < TTL) return rt;
  if (busy) return busy;
  busy = (async () => {
    try {
      const keep = await tripSet();
      const res = await fetch(FEED, { headers: { 'Accept-Encoding': 'gzip' } });
      if (!res.ok) throw new Error('gtfs.de HTTP ' + res.status);
      rt = parse(new Uint8Array(await res.arrayBuffer()), keep);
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
  return out(200, { t: d.t, n: d.r.size, r }, 15);
});
