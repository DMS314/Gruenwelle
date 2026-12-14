"""Baut mobile.json: amtlich angekündigte mobile Geschwindigkeitskontrollen (Tag + Straße).

Quellen (nur amtlich veröffentlichte, frei nutzbare Daten): derzeit KEINE.
  Stand 14.12.2026: Für Leipzig gibt es keine freie amtliche Vorab-Liste. Das Ordnungsamt gibt Messorte nur an Polizei und
  Presse bzw. veröffentlicht sie im Nachhinein; Open-Data-Portal Leipzig und Mobilithek haben nichts dazu. Die frühere Quelle
  Stadt Bonn ist entfernt (in Leipzig wirkungslos). Eine neue Quelle in SOURCES eintragen, mit 'fetch': Funktion → [(datum, straße)].

Die Straßennamen werden über Overpass in OSM-Linien umgerechnet. Ergebnis je Eintrag:
  items: {"d": "2026-11-23", "s": "<quelle>", "n": "<Straße>"}, Linien je Straße einmal in geo["<quelle>|<Straße>"] = [[lon,lat,lon,lat,...], ...]
Aufruf: build_mobile.py <ziel.json>
"""
import json, re, sys, html, datetime, time, urllib.request, urllib.parse

UA = 'Gruenwelle-Ampeldaten/1.0 (+https://github.com/DMS314/Gruenwelle)'
OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter',
            'https://overpass.private.coffee/api/interpreter']
HW = '^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street)(_link)?$'

# id: {'name', 'lic', 'city', 'bbox': (süd, west, nord, ost), 'fetch': Funktion(src) → [("JJJJ-MM-TT", "Straße")]}
SOURCES = {}


def get(url, data=None, timeout=60):
    req = urllib.request.Request(url, data=data, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode('utf-8')


def norm(s):
    return re.sub(r'[\s\-]', '', s.lower().replace('ß', 'ss'))


def overpass(src, names):
    rx = '|'.join(re.sub(r'[()\[\]{}|*+?^$\\"]', '.', n) for n in sorted(names))   # Sonderzeichen als Platzhalter
    b = src['bbox']
    q = f'[out:json][timeout:90];way["highway"~"{HW}"]["name"~"^({rx})$"]({b[0]},{b[1]},{b[2]},{b[3]});out tags geom;'
    for attempt in range(2):
        for u in OVERPASS:
            try:
                return json.loads(get(u, data=urllib.parse.urlencode({'data': q}).encode(), timeout=120)).get('elements', [])
            except Exception as e:
                print('Overpass', u, e, file=sys.stderr)
                time.sleep(10)
    return None


def nominatim(src, name):
    """Ausweichweg: Linie der Straße über Nominatim (max. 1 Anfrage/s)."""
    time.sleep(1.1)
    b = src['bbox']
    url = 'https://nominatim.openstreetmap.org/search?' + urllib.parse.urlencode({
        'street': name, 'city': src['city'], 'countrycodes': 'de', 'format': 'jsonv2', 'polygon_geojson': 1, 'limit': 10,
        'viewbox': f'{b[1]},{b[2]},{b[3]},{b[0]}', 'bounded': 1})
    lines = []
    for r in json.loads(get(url)):
        g = r.get('geojson') or {}
        cs = [g['coordinates']] if g.get('type') == 'LineString' else g.get('coordinates', []) if g.get('type') == 'MultiLineString' else []
        for c in cs:
            if len(c) >= 2:
                lines.append([v for p in c for v in (round(p[0], 5), round(p[1], 5))])
    return lines


def geocode(src, names):
    """Straßennamen → {name: [linie, …]}: eine Overpass-Abfrage, sonst Nominatim je Straße."""
    if not names:
        return {}
    by = {norm(n): n for n in names}
    res = {}
    els = overpass(src, names)
    if els is not None:
        for w in els:
            n = by.get(norm((w.get('tags') or {}).get('name', '')))
            g = w.get('geometry') or []
            if n and len(g) >= 2:
                res.setdefault(n, []).append([v for p in g for v in (round(p['lon'], 5), round(p['lat'], 5))])
    for n in sorted(names - set(res)) if els is None else []:
        try:
            ls = nominatim(src, n)
            if ls:
                res[n] = ls
        except Exception as e:
            print('Nominatim', n, e, file=sys.stderr)
    return res


def build(dst):
    today = datetime.date.today()
    keep_from = (today - datetime.timedelta(days=1)).isoformat()
    out = {'updated': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M UTC'), 'sources': [], 'items': [], 'geo': {}}
    try:   # Straßenlinien aus früheren Läufen wiederverwenden
        cache = json.load(open(dst, encoding='utf-8')).get('geo', {})
    except Exception:
        cache = {}
    for sid, src in SOURCES.items():
        info = {'id': sid, 'name': src['name'], 'lic': src['lic'], 'n': 0, 'miss': [], 'state': 'ok'}
        try:
            rows = [r for r in src['fetch'](src) if r[0] >= keep_from]
            want = {st for _, st in rows}
            geo = {st: cache[f'{sid}|{st}'] for st in want if f'{sid}|{st}' in cache}
            geo.update(geocode(src, want - set(geo)))
            for d, st in rows:
                if st in geo:
                    out['items'].append({'d': d, 's': sid, 'n': st})
                    out['geo'][f'{sid}|{st}'] = geo[st]
                elif st not in info['miss']:
                    info['miss'].append(st)
            info['n'] = sum(1 for it in out['items'] if it['s'] == sid)
            info['days'] = sorted({d for d, _ in rows})
        except Exception as e:
            info['state'] = f'Fehler: {e}'
            print(sid, e, file=sys.stderr)
        out['sources'].append(info)
        print(f"{sid}: {info['n']} Einträge, {len(info['miss'])} ohne Treffer {info['miss'][:10]}, {info['state']}")
    if not out['items'] and any(s['state'] != 'ok' for s in out['sources']):
        try:   # bei Fehlern alte Datei behalten, wenn sie noch Einträge hat
            old = json.load(open(dst, encoding='utf-8'))
            if any(it['d'] >= keep_from for it in old.get('items', [])):
                print('Fehler, alte Datei bleibt'); return
        except Exception:
            pass
    try:   # nur schreiben, wenn sich inhaltlich etwas geändert hat (sonst Commit bei jedem Lauf)
        old = json.load(open(dst, encoding='utf-8'))
        if {k: v for k, v in old.items() if k != 'updated'} == {k: v for k, v in out.items() if k != 'updated'}:
            print('Unverändert'); return
    except Exception:
        pass
    with open(dst, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else 'mobile.json')
