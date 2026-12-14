"""Baut den Straßenbahn- und Bus-Fahrplan für Leipzig aus dem GTFS-Nahverkehrsfeed (gtfs.de, DELFI, CC BY 4.0).

Aufruf: python3 build_trams.py <gtfs.zip> <zielordner> <west,süd,ost,nord>

Ergebnis:
  <ziel>/v2/meta.json       Stand, Quelle, Kachelgröße und Liste der Kacheln
  <ziel>/v2/k/<y>_<x>.json  Kachel (0,02° x 0,03°, ca. 2 x 2 km), für sich vollständig: u Stand, start/days Gültigkeit,
                         L Linien [Name, Farbe, Art] mit Art 't' Straßenbahn / 'b' Bus,
                         s Haltestellen-Steige [Nr, Name, lat, lon, Linien, Steig, Haupt] (ab 09.12.2026: je Steig ein Eintrag
                         an seiner echten Lage, Steige einer Haltestelle näher als 15 m zusammen; Steig = platform_code,
                         Haupt = 1 beim Steig mit den meisten Abfahrten der Haltestelle, dort zeigt die App den Namen),
                         T Fahrt-IDs (trip_id aus gtfs.de, für die Echtzeit), M Tage-Bitmaske je Fahrt,
                         d Abfahrten je Haltestelle {h: Ziele, g: [[Linie, Ziel, [ΔMinute, ΔFahrt, Halt-Nr., ...], Richtung weiter,
                         Richtung her], ...]} (Richtungen ab 09.12.2026: Kompass-Grad zur nächsten / von der vorigen Haltestelle, sonst null)
                         (je Linie+Ziel nach Minute sortiert; ΔMinute/ΔFahrt = Abstand zum Vorgänger in derselben Gruppe,
                         Fahrt = Index in T, Halt-Nr. = stop_sequence). So bleibt die Kachel trotz Fahrt-IDs etwa so klein
                         wie vorher (größte Kachel ~650 kB, komprimiert ~120 kB).
                         (bis 03.12.2026 lagen die Kacheln ohne v2/ und ohne Fahrt-IDs im Zweig)
  <ziel>/trips.txt       alle Fahrt-IDs der Kacheln (eine je Zeile), damit der Echtzeit-Abruf (Supabase-Funktion oepnv-rt)
                         nur die Leipziger Fahrten aus dem bundesweiten Strom behält
  <ziel>/tripstops.json  Halte je Fahrt (Halt-Nr. und stop_id, nur im Gebiet) zur Prüfung der Echtzeit in oepnv-rt (ab 14.12.2026)
  <ziel>/feed.txt        Stand des gtfs.de-Fahrplans (Last-Modified), aus dem gebaut wurde; der Workflow baut nur bei neuem
                         Stand oder neuem Tag neu
Die Daten liegen im Zweig 'fahrplan' (ohne Verlauf, bei jedem Lauf ersetzt), nicht in main.
Die Bitmaske gilt ab 'start' (Datum der Erstellung, Ortszeit) für 'days' Tage.
"""
import csv, io, json, math, os, sys, zipfile, datetime, collections, shutil

DAYS = 21
src, dst, bbox_s = sys.argv[1], sys.argv[2], sys.argv[3]
W, S, E, N = [float(x) for x in bbox_s.split(',')]
TRAM_TYPES = {'0', '900', '901', '902', '903', '904', '905', '906'}
# Busse (auch Rufbus/Obus); Fernbusse (200er) nicht
BUS_TYPES = {'3', '11', '800'} | {str(x) for x in range(700, 717)}

try:
    from zoneinfo import ZoneInfo
    today = datetime.datetime.now(ZoneInfo('Europe/Berlin')).date()
except Exception:
    today = datetime.date.today()
dates = [today + datetime.timedelta(days=i) for i in range(DAYS)]
date_idx = {d.strftime('%Y%m%d'): i for i, d in enumerate(dates)}

zf = zipfile.ZipFile(src)
names = {os.path.basename(n): n for n in zf.namelist()}


def rows(name):
    if name not in names:
        return
    with zf.open(names[name]) as f:
        r = csv.reader(io.TextIOWrapper(f, encoding='utf-8-sig', newline=''))
        head = next(r)
        idx = {h.strip(): i for i, h in enumerate(head)}
        yield idx
        for row in r:
            yield row


def table(name):
    it = rows(name)
    if it is None:
        return
    idx = next(it, None)
    if idx is None:
        return
    for row in it:
        yield {k: (row[i] if i < len(row) else '') for k, i in idx.items()}


# Linien
routes = {}
for r in table('routes.txt'):
    rt = r.get('route_type', '').strip()
    kind = 't' if rt in TRAM_TYPES else 'b' if rt in BUS_TYPES else None
    if kind:
        short = (r.get('route_short_name') or r.get('route_long_name') or '').strip()
        for p in ('STR ', 'Tram ', 'STR', 'Bus ', 'BUS '):
            if short.startswith(p):
                short = short[len(p):].strip()
        col = (r.get('route_color') or '').strip().lstrip('#')
        routes[r['route_id']] = (short or '?', col if len(col) == 6 else '', kind)
print(f"{sum(1 for v in routes.values() if v[2] == 't')} Straßenbahn-, {sum(1 for v in routes.values() if v[2] == 'b')} Buslinien (bundesweit)")

# Haltestellen im Gebiet
stops, parent_of, plat = {}, {}, {}
for s in table('stops.txt'):
    try:
        lat, lon = float(s['stop_lat']), float(s['stop_lon'])
    except (ValueError, KeyError):
        continue
    stops[s['stop_id']] = (s.get('stop_name', '').strip(), lat, lon)
    plat[s['stop_id']] = (s.get('platform_code') or '').strip()
    if s.get('parent_station'):
        parent_of[s['stop_id']] = s['parent_station']
inbox = {sid for sid, (_, la, lo) in stops.items() if S <= la <= N and W <= lo <= E}
print(f'{len(inbox)} Haltepunkte im Gebiet')

# Verkehrstage
svc_mask = collections.defaultdict(int)
WD = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
for c in table('calendar.txt'):
    try:
        a = datetime.datetime.strptime(c['start_date'], '%Y%m%d').date()
        b = datetime.datetime.strptime(c['end_date'], '%Y%m%d').date()
    except (ValueError, KeyError):
        continue
    for i, d in enumerate(dates):
        if a <= d <= b and c.get(WD[d.weekday()], '0').strip() == '1':
            svc_mask[c['service_id']] |= 1 << i
for c in table('calendar_dates.txt'):
    i = date_idx.get(c.get('date', '').strip())
    if i is None:
        continue
    if c.get('exception_type', '').strip() == '1':
        svc_mask[c['service_id']] |= 1 << i
    elif c.get('exception_type', '').strip() == '2':
        svc_mask[c['service_id']] &= ~(1 << i)

# Fahrten der Straßenbahnlinien mit mindestens einem Verkehrstag im Zeitraum
trips = {}
for t in table('trips.txt'):
    rid = t.get('route_id')
    if rid in routes:
        m = svc_mask.get(t.get('service_id'), 0)
        if m:
            trips[t['trip_id']] = (rid, m, (t.get('trip_headsign') or '').strip())
print(f'{len(trips)} Fahrten im Zeitraum (bundesweit)')

# Haltezeiten streamen (große Datei): nur Halte im Gebiet merken, je Fahrt außerdem den Endhalt
# (bundesweit alle Busfahrten komplett zu speichern, bräuchte mehrere GB Speicher)
per_trip = collections.defaultdict(list)
last_of = {}
it = rows('stop_times.txt')
idx = next(it)
ti, si, di, ai, qi = idx['trip_id'], idx['stop_id'], idx.get('departure_time'), idx.get('arrival_time'), idx.get('stop_sequence')
n = 0
cnt = collections.Counter()
for row in it:
    n += 1
    tid = row[ti]
    if tid not in trips:
        continue
    try:
        seq = int(row[qi]) if qi is not None else cnt[tid]
    except ValueError:
        continue
    if qi is None:
        cnt[tid] += 1
    sid = row[si]
    l = last_of.get(tid)
    if l is None or seq > l[0]:
        last_of[tid] = (seq, sid)
    if sid not in inbox:
        continue
    tm = (row[di] if di is not None else '') or (row[ai] if ai is not None else '')
    if not tm:
        continue
    try:
        h, m_, s_ = tm.strip().split(':')
        mins = int(h) * 60 + int(m_)
    except ValueError:
        continue
    per_trip[tid].append((seq, sid, mins))
del cnt
print(f'{n} Haltezeiten gelesen, {len(per_trip)} Fahrten mit Halt im Gebiet')

# Haltestellen gruppieren (Elternhaltestelle, sonst Name)
def gkey(sid):
    p = parent_of.get(sid)
    return p if p else 'n:' + stops[sid][0]


def dist_m(a, b):
    dy = (a[0] - b[0]) * 111320
    dx = (a[1] - b[1]) * 111320 * math.cos(math.radians((a[0] + b[0]) / 2))
    return math.hypot(dx, dy)


# Abfahrten je Fahrt (der Endhalt ist keine Abfahrt)
trip_lists = {}
dep_n = collections.Counter()
for tid, lst in per_trip.items():
    lst.sort()
    lseq, last = last_of[tid]
    if lst and lst[-1][0] == lseq:
        lst = lst[:-1]
    if lst:
        trip_lists[tid] = lst
        for _, sid, _ in lst:
            dep_n[sid] += 1

# Steige statt Haltestellen (09.12.2026): Früher lagen alle Steige einer Haltestelle in einem Symbol in ihrer Mitte,
# oft 25 bis 100 m neben den echten Steigen und mitten auf der Straße (Kolmstr., Rathaus Stötteritz,
# Richard-Lehmann-/Zwickauer Str.). Jetzt bekommt jeder Steig seinen eigenen Punkt; Steige derselben Haltestelle,
# die näher als STEIG_M beieinander liegen, bleiben ein Punkt. Der erste Punkt (Steig mit den meisten Abfahrten) ist der Hauptsteig.
STEIG_M = 15
members = collections.defaultdict(set)
for lst in trip_lists.values():
    for _, sid, _ in lst:
        members[gkey(sid)].add(sid)
sid2c = {}
for g, mem in members.items():
    cl = []
    for sid in sorted(mem, key=lambda x: (-dep_n[x], x)):
        p = (stops[sid][1], stops[sid][2])
        for c in cl:
            if dist_m(p, c[0]) < STEIG_M:
                c[1].append(sid)
                break
        else:
            cl.append((p, [sid]))
    for i, (_, sids) in enumerate(cl):
        for sid in sids:
            sid2c[sid] = (g, i)


def clean(name):
    for p in ('Leipzig, ', 'Leipzig '):
        if name.startswith(p):
            return name[len(p):]
    return name


groups = {}
deps = collections.defaultdict(lambda: collections.defaultdict(int))
heads = {}
line_ids = {}
lines = []
# Fahrtrichtung je Steig, Linie und Ziel (09.12.2026, Bahn-Hinweis an der Ampel): Richtung zur nächsten und von der
# vorigen Haltestelle der Fahrt (Kompass-Grad). Die App zählt damit nur Bahnen/Busse, die wirklich über die Ampel fahren.
dirv = collections.defaultdict(lambda: [0.0, 0.0, 0.0, 0.0])


def brg(a, b):
    y = math.sin(math.radians(b[1] - a[1])) * math.cos(math.radians(b[0]))
    x = (math.cos(math.radians(a[0])) * math.sin(math.radians(b[0]))
         - math.sin(math.radians(a[0])) * math.cos(math.radians(b[0])) * math.cos(math.radians(b[1] - a[1])))
    return math.atan2(y, x)


for tid, lst in trip_lists.items():
    lseq, last = last_of[tid]
    full = per_trip[tid]  # nach Halt-Nr. sortiert, mit Endhalt (falls im Gebiet)
    pos = {q: i for i, (q, _, _) in enumerate(full)}
    rid, mask, head = trips[tid]
    short, col, kind = routes[rid]
    if not head:
        head = stops.get(last, ('',))[0]
    head = clean(head)
    lk = (short, kind)
    if lk not in line_ids:
        line_ids[lk] = len(lines)
        lines.append([short, col, kind])
    elif col and not lines[line_ids[lk]][1]:
        lines[line_ids[lk]][1] = col
    li = line_ids[lk]
    for seq, sid, mins in lst:
        ck = sid2c[sid]
        g = ck[0]
        if ck not in groups:
            groups[ck] = {'sids': set(), 'lines': set(), 'name': None}
        gr = groups[ck]
        gr['sids'].add(sid)
        gr['lines'].add(li)
        if gr['name'] is None:
            pn = stops.get(g, (None,))[0] if not g.startswith('n:') else None
            gr['name'] = clean(pn or stops[sid][0])
        hd = heads.setdefault(ck, {})
        hi = hd.setdefault(head, len(hd))
        deps[ck][(mins, li, hi, tid, seq)] |= mask
        a = (stops[sid][1], stops[sid][2])
        i = pos[seq]
        nx = full[i + 1][1] if i + 1 < len(full) else (last if last in stops and last != sid else None)
        pv = full[i - 1][1] if i > 0 else None
        v = dirv[(ck, li, hi)]
        if nx is not None and dist_m(a, stops[nx][1:3]) > 20:
            r = brg(a, stops[nx][1:3])
            v[0] += math.sin(r)
            v[1] += math.cos(r)
        if pv is not None and dist_m(stops[pv][1:3], a) > 20:
            r = brg(stops[pv][1:3], a)
            v[2] += math.sin(r)
            v[3] += math.cos(r)


def deg(sn, cs):
    return None if abs(sn) + abs(cs) < 1e-9 else round(math.degrees(math.atan2(sn, cs))) % 360


dir_by = collections.defaultdict(dict)
for (c, li, hi), v in dirv.items():
    dir_by[c][(li, hi)] = (deg(v[0], v[1]), deg(v[2], v[3]))

if len(groups) < int(os.environ.get('MIN_STOPS', '30')):
    sys.exit(f'Zu wenige Haltestellen gefunden ({len(groups)}), nichts geschrieben')

# Linien natürlich sortieren, Straßenbahn vor Bus
order = sorted(range(len(lines)), key=lambda i: (lines[i][2] != 't', int(lines[i][0]) if lines[i][0].isdigit() else 999999, lines[i][0]))
remap = {old: new for new, old in enumerate(order)}
lines = [lines[i] for i in order]

# Ausgabe in Kacheln (ca. 2 x 2 km): die App lädt nur die Kacheln in ihrer Nähe
TLAT, TLON = 0.02, 0.03


def tkey(la, lo):
    return f'{math.floor(la / TLAT)}_{math.floor(lo / TLON)}'


tmp = dst + '.tmp'
shutil.rmtree(tmp, ignore_errors=True)
os.makedirs(os.path.join(tmp, 'v2', 'k'))
# Jede Kachel ist für sich vollständig (eigene Linienliste, Stand, Startdatum), damit nie Kacheln
# verschiedener Läufe durcheinander geraten (z. B. aus dem Offline-Speicher der App).
tiles = {}
n_stops = 0
for n_, (g, gr) in enumerate(sorted(groups.items(), key=lambda x: (x[1]['name'], x[0][0], x[0][1]))):
    # Lage = Mitte der (höchstens STEIG_M auseinanderliegenden) Steige dieses Punkts, nicht mehr der ganzen Haltestelle
    la = sum(stops[x][1] for x in gr['sids']) / len(gr['sids'])
    lo = sum(stops[x][2] for x in gr['sids']) / len(gr['sids'])
    steig = '/'.join(sorted({plat.get(x, '') for x in gr['sids']} - {''}, key=lambda v: (len(v), v)))
    k = tkey(la, lo)
    t = tiles.setdefault(k, {'u': today.isoformat(), 'start': today.isoformat(), 'days': DAYS, 'L': [], 's': [], 'd': {}, '_li': {}, '_rows': {}})

    def loc(li):
        gi = remap[li]
        if gi not in t['_li']:
            t['_li'][gi] = len(t['L'])
            t['L'].append(lines[gi])
        return t['_li'][gi]
    t['s'].append([n_, gr['name'], round(la, 6), round(lo, 6), sorted(loc(x) for x in sorted(gr['lines'], key=lambda x: remap[x])),
                   steig, 1 if g[1] == 0 else 0])
    hl = [h for h, _ in sorted(heads[g].items(), key=lambda x: x[1])]
    t['_rows'][n_] = (hl, [(m, loc(li), hi, tid, seq) for (m, li, hi, tid, seq) in deps[g]],
                      {(loc(li), hi): d for (li, hi), d in dir_by[g].items()})
    n_stops += 1
size = 0
for k, t in tiles.items():
    del t['_li']
    # Fahrten der Kachel nach Linie und erster Abfahrt nummerieren (kleine Abstände = kleine Datei)
    first = {}
    for _, rows, _ in t['_rows'].values():
        for m, li, hi, tid, seq in rows:
            if tid not in first or (li, m) < first[tid]:
                first[tid] = (li, m)
    t['T'] = sorted(first, key=lambda x: (first[x], x))
    ti = {x: i for i, x in enumerate(t['T'])}
    t['M'] = [trips[x][1] for x in t['T']]
    for n_, (hl, rows, dirs) in t.pop('_rows').items():
        grp = {}
        for m, li, hi, tid, seq in sorted(rows):
            grp.setdefault((li, hi), []).append((m, ti[tid], seq))
        out = []
        for (li, hi), lst in sorted(grp.items()):
            flat, pm, pt = [], 0, 0
            for m, x, seq in lst:
                flat += [m - pm, x - pt, seq]
                pm, pt = m, x
            # [Linie, Ziel, Abfahrten, Richtung zur nächsten Haltestelle, Richtung von der vorigen] (Grad oder null)
            out.append([li, hi, flat, *dirs.get((li, hi), (None, None))])
        t['d'][n_] = {'h': hl, 'g': out}
    fn = os.path.join(tmp, 'v2', 'k', f'{k}.json')
    with open(fn, 'w', encoding='utf-8') as f:
        json.dump(t, f, separators=(',', ':'), ensure_ascii=False)
    size += os.path.getsize(fn)
rt_trips = sorted({k[3] for v in deps.values() for k in v})
with open(os.path.join(tmp, 'trips.txt'), 'w', encoding='utf-8') as f:
    f.write('\n'.join(rt_trips) + '\n')
# Halte je Fahrt (ab 14.12.2026) für die Prüfung in oepnv-rt: Der Echtzeit-Strom nennt je Halt die stop_id. Passt sie nicht zur
# stop_id dieser Fahrt-ID im Fahrplan, gehören Echtzeit und Kacheln zu verschiedenen Fahrplan-Ständen (gtfs.de vergibt die
# Fahrt-IDs bei jedem Stand neu) und die Verspätung gehört zu einer fremden Fahrt. Gleiche Haltefolgen teilen sich einen Eintrag:
# {"feed": Stand von gtfs.de, "p": [[Halt-Nr., stop_id, Halt-Nr., stop_id, ...], ...], "t": {trip_id: Index in p}}
FEED = os.environ.get('FEED_LM', '').strip()
pat_ix, pats, tmap = {}, [], {}
for tid in rt_trips:
    key = tuple(x for q, sid, _ in sorted(per_trip.get(tid, [])) for x in (q, sid))
    if not key:
        continue
    if key not in pat_ix:
        pat_ix[key] = len(pats)
        pats.append(list(key))
    tmap[tid] = pat_ix[key]
with open(os.path.join(tmp, 'tripstops.json'), 'w', encoding='utf-8') as f:
    json.dump({'feed': FEED, 'p': pats, 't': tmap}, f, separators=(',', ':'), ensure_ascii=False)
with open(os.path.join(tmp, 'feed.txt'), 'w', encoding='utf-8') as f:
    f.write(FEED + '\n')
print(f'tripstops.json: {len(tmap)} Fahrten, {len(pats)} Haltefolgen, Stand gtfs.de: {FEED or "unbekannt"}')
meta = {
    'updated': today.isoformat(), 'days': DAYS,
    'source': 'Fahrplan: DELFI e.V. über gtfs.de, CC BY 4.0',
    'tile': [TLAT, TLON], 'tiles': sorted(tiles), 'stops': n_stops, 'trips': len(rt_trips), 'feed': FEED,
}
with open(os.path.join(tmp, 'v2', 'meta.json'), 'w', encoding='utf-8') as f:
    json.dump(meta, f, separators=(',', ':'), ensure_ascii=False)
shutil.rmtree(dst, ignore_errors=True)
os.replace(tmp, dst)
tot = sum(len(v) for v in deps.values())
print(f'{n_stops} Haltestellen in {len(tiles)} Kacheln ({size / 1e6:.1f} MB, größte {max(os.path.getsize(os.path.join(dst, "v2", "k", k + ".json")) for k in tiles) / 1e3:.0f} kB), '
      f'{len(lines)} Linien im Gebiet ({", ".join(l[0] for l in lines)}), {tot} Abfahrtszeilen, {len(rt_trips)} Fahrten')
