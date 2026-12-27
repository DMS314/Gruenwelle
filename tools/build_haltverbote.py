"""Baut haltverbote.json: angekündigte Umzüge, Haltverbotszonen und Vollsperrungen der Stadt Leipzig für die nächsten Wochen.
Quelle wie closures.json (Verkehrs- und Tiefbauamt, opendata.leipzig.de, WFS). Die App vergleicht sie nur auf dem Gerät mit dem geparkten Auto.
Aufruf: build_haltverbote.py <ziel.json>   (Test: GRUENWELLE_WFS=<datei.json>)"""
import datetime, json, os, re, sys, urllib.request

URL = ('https://geodienste.leipzig.de/l3/OpenData/wfs?VERSION=1.3.0&REQUEST=getFeature'
       '&typeName=OpenData%3Averkehrsraumeinschraenkungen&outputFormat=application/json&srsName=EPSG:4326')
UA = 'Gruenwelle/1.0 (+https://github.com/DMS314/Gruenwelle)'
VORAUS = 45  # Tage


def art(p):
    s, a = (p.get('sparte') or '').strip(), (p.get('sperrart') or '').strip()
    if a == 'Vollsperrung':
        return 'Vollsperrung'
    return {'Umzug': 'Umzug', 'Haltverbotszone': 'Haltverbotszone'}.get(s)


def thin(ring, maxn=24):
    if len(ring) > maxn:
        ring = [ring[int(i * len(ring) / (maxn - 1))] for i in range(maxn - 1)] + [ring[-1]]
    return [[round(x, 5), round(y, 5)] for x, y in ring]


def build(data, today):
    bis = (today + datetime.timedelta(days=VORAUS)).isoformat()
    out = []
    for f in data.get('features', []):
        p, g = f.get('properties') or {}, f.get('geometry') or {}
        b, e, k = (p.get('beginn') or '')[:10], (p.get('ende') or '')[:10], art(p)
        # Nur was noch bevorsteht: Bei laufenden Haltverboten stehen die Schilder beim Parken schon.
        if not k or not b or b < today.isoformat() or b > bis or (e and e < b):
            continue
        polys = g.get('coordinates') or []
        if g.get('type') == 'Polygon':
            polys = [polys]
        rings = [thin(pl[0]) for pl in polys if pl and len(pl[0]) >= 4]
        if rings:
            adr = re.sub(r'\s+', ' ', (p.get('adresse') or '').strip()) or 'Straße'
            out.append({'id': str(p.get('objectid')), 'k': k, 'a': adr, 'b': b, 'e': e or b, 'p': rings})
    return sorted(out, key=lambda x: (x['b'], x['id']))


if __name__ == '__main__':
    if os.environ.get('GRUENWELLE_WFS'):
        data = json.load(open(os.environ['GRUENWELLE_WFS'], encoding='utf-8'))
    else:
        req = urllib.request.Request(URL, headers={'User-Agent': UA, 'Accept': 'application/json'})
        with urllib.request.urlopen(req, timeout=120) as r:
            data = json.load(r)
    if not data.get('features'):
        sys.exit('Keine Daten vom Geodienst, alte Datei bleibt')
    now = datetime.datetime.now(datetime.timezone.utc)
    items = build(data, now.date())
    json.dump({'updated': now.strftime('%Y-%m-%d %H:%M UTC'),
               'source': 'Stadt Leipzig, Verkehrs- und Tiefbauamt: Verkehrsraumeinschränkungen (opendata.leipzig.de)', 'items': items},
              open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(items), 'angekündigte Einträge')
