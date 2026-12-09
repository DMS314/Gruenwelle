"""Prüft, wie der Fahrplan-Builder (build_trams.py) Haltestellen zusammenfasst (nur Diagnose, ändert nichts).

Aufruf: python3 check_stops.py <gtfs.zip> <ausgabe.json> <west,süd,ost,nord>

Der Builder fasst Haltepunkte über die Elternhaltestelle (parent_station) zusammen, ohne Elternhaltestelle über den
Namen, und setzt das Symbol in die Mitte aller Haltepunkte der Gruppe. Dieses Skript zeigt je Gruppe, welche
Haltepunkte darin stecken, wo sie liegen und wie weit sie von der gemeinsamen Mitte entfernt sind.
"""
import csv, io, json, math, os, sys, zipfile, collections

src, out, bbox_s = sys.argv[1], sys.argv[2], sys.argv[3]
W, S, E, N = [float(x) for x in bbox_s.split(',')]
TRAM_TYPES = {'0', '900', '901', '902', '903', '904', '905', '906'}
BUS_TYPES = {'3', '11', '800'} | {str(x) for x in range(700, 717)}
EXAMPLES = ['Kolmstr', 'Rathaus Stötteritz', 'Richard-Lehmann', 'Breslauer Str', 'Schönbachstr', 'Holzhäuser Str']

zf = zipfile.ZipFile(src)
names = {os.path.basename(n): n for n in zf.namelist()}


def rows(name):
    with zf.open(names[name]) as f:
        r = csv.reader(io.TextIOWrapper(f, encoding='utf-8-sig', newline=''))
        head = next(r)
        yield {h.strip(): i for i, h in enumerate(head)}
        for row in r:
            yield row


def table(name):
    it = rows(name)
    idx = next(it)
    for row in it:
        yield {k: (row[i] if i < len(row) else '') for k, i in idx.items()}


def dist(a, b):
    dy = (a[0] - b[0]) * 111320
    dx = (a[1] - b[1]) * 111320 * math.cos(math.radians((a[0] + b[0]) / 2))
    return math.hypot(dx, dy)


routes = {}
for r in table('routes.txt'):
    rt = r.get('route_type', '').strip()
    kind = 'Bahn' if rt in TRAM_TYPES else 'Bus' if rt in BUS_TYPES else None
    if kind:
        short = (r.get('route_short_name') or r.get('route_long_name') or '').strip()
        for p in ('STR ', 'Tram ', 'STR', 'Bus ', 'BUS '):
            if short.startswith(p):
                short = short[len(p):].strip()
        routes[r['route_id']] = f'{kind} {short or "?"}'

stops = {}
stop_cols = None
for s in table('stops.txt'):
    if stop_cols is None:
        stop_cols = list(s.keys())
    try:
        lat, lon = float(s['stop_lat']), float(s['stop_lon'])
    except (ValueError, KeyError):
        lat = lon = None
    stops[s['stop_id']] = {'id': s['stop_id'], 'name': s.get('stop_name', '').strip(), 'lat': lat, 'lon': lon,
                           'parent': s.get('parent_station', '').strip(), 'type': s.get('location_type', '').strip(),
                           'platform': s.get('platform_code', '').strip()}
inbox = {k for k, v in stops.items() if v['lat'] is not None and S <= v['lat'] <= N and W <= v['lon'] <= E}

trips = {}
for t in table('trips.txt'):
    if t.get('route_id') in routes:
        trips[t['trip_id']] = routes[t['route_id']]

lines_at = collections.defaultdict(set)
deps = collections.Counter()
it = rows('stop_times.txt')
idx = next(it)
ti, si = idx['trip_id'], idx['stop_id']
for row in it:
    sid = row[si]
    if sid not in inbox:
        continue
    ln = trips.get(row[ti])
    if ln is None:
        continue
    lines_at[sid].add(ln)
    deps[sid] += 1


def gkey(sid):
    p = stops[sid]['parent']
    return p if p else 'n:' + stops[sid]['name']


groups = collections.defaultdict(list)
for sid in lines_at:
    groups[gkey(sid)].append(sid)


def ginfo(g, mem):
    la = sum(stops[m]['lat'] for m in mem) / len(mem)
    lo = sum(stops[m]['lon'] for m in mem) / len(mem)
    par = stops.get(g) if not g.startswith('n:') else None
    members = []
    for m in sorted(mem, key=lambda x: (-deps[x], x)):
        s = stops[m]
        members.append({'id': m, 'name': s['name'], 'lat': s['lat'], 'lon': s['lon'], 'platform': s['platform'],
                        'type': s['type'], 'lines': sorted(lines_at[m]), 'departures': deps[m],
                        'to_symbol_m': round(dist((s['lat'], s['lon']), (la, lo)), 1)})
    return {'group': g, 'by': 'Elternhaltestelle' if par is not None or not g.startswith('n:') else 'Name',
            'name': (par or {}).get('name') or stops[mem[0]]['name'],
            'symbol': [round(la, 6), round(lo, 6)],
            'parent_pos': [par['lat'], par['lon']] if par and par['lat'] is not None else None,
            'spread_m': max(x['to_symbol_m'] for x in members), 'n': len(mem),
            'bahn_und_bus': any(l.startswith('Bahn') for m in mem for l in lines_at[m]) and any(l.startswith('Bus') for m in mem for l in lines_at[m]),
            'members': members}


infos = [ginfo(g, mem) for g, mem in groups.items()]
bins = [(0, 10), (10, 25), (25, 50), (50, 100), (100, 500), (500, 1e9)]
hist = {f'{a}-{b if b < 1e9 else "mehr"} m': sum(1 for x in infos if a <= x['spread_m'] < b) for a, b in bins}

# Vorschau Weg A: jeder Haltepunkt eigenes Symbol, Punkte derselben Gruppe näher als 15 m zusammengelegt
def clusters(mem, r=15):
    cl = []
    for m in mem:
        p = (stops[m]['lat'], stops[m]['lon'])
        for c in cl:
            if dist(p, c['p']) < r:
                c['m'].append(m)
                break
        else:
            cl.append({'p': p, 'm': [m]})
    return len(cl)

res = {
    'stops_txt_spalten': stop_cols,
    'haltepunkte_mit_abfahrten': len(lines_at),
    'gruppen': len(infos),
    'gruppen_nach_eltern': sum(1 for x in infos if x['by'] == 'Elternhaltestelle'),
    'gruppen_nach_name': sum(1 for x in infos if x['by'] == 'Name'),
    'gruppen_bahn_und_bus': sum(1 for x in infos if x['bahn_und_bus']),
    'abstand_steig_zum_symbol': hist,
    'weg_A_symbole_je_steig': len(lines_at),
    'weg_A_symbole_steige_unter_15m_zusammen': sum(clusters(mem) for mem in groups.values()),
    'beispiele': [x for x in sorted(infos, key=lambda x: x['name']) if any(e in x['name'] for e in EXAMPLES)],
    'groesste_abstaende': [{k: x[k] for k in ('name', 'by', 'n', 'spread_m', 'symbol', 'bahn_und_bus')}
                           for x in sorted(infos, key=lambda x: -x['spread_m'])[:40]],
}
os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
with open(out, 'w', encoding='utf-8') as f:
    json.dump(res, f, ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in res.items() if k not in ('beispiele', 'groesste_abstaende')}, ensure_ascii=False, indent=1))
