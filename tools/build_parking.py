"""Baut parking.json: öffentliche und Kunden-Parkplätze in der Region Leipzig für die Zielführung.

Eingabe: osmium-geojsonseq-Export von amenity=parking (Flächen) und amenity=parking_entrance (Punkte)
oder eine Overpass-Antwort (out geom). Ausgabe je Parkplatz:
  [lat, lon, Fläche m², halbe Diagonale m, Merkmale, Ziel-lat, Ziel-lon, Name]
Merkmale: 1 Parkhaus, 2 Tiefgarage, 4 Ziel ist Einfahrt, 8 nur Kunden, 16 Ziel liegt mitten auf der Fläche.
Ziel: bei ebenerdigen Flächen der Punkt mit größtem Randabstand (Route endet mitten auf dem Parkplatz),
bei Parkhäusern/Tiefgaragen die nächste Einfahrt (≤ 40 m vom Rand), sonst der Mittelpunkt.
"""
import json, math, sys, datetime

SKIP_ACCESS = {'private', 'no', 'delivery', 'permit', 'employees', 'residents', 'staff', 'emergency'}
SKIP_KIND = {'street_side', 'lane', 'on_street', 'layby', 'on_kerb', 'half_on_kerb', 'carports', 'garage_boxes', 'rooftop'}
MIN_AREA = 250


def xy(o, p):
    return ((p[0] - o[0]) * 111320 * math.cos(math.radians(o[1])), (p[1] - o[1]) * 111000)


def ring_area(r):  # r: [[lon,lat],…] → m²
    o = r[0]
    a = 0.0
    for i in range(1, len(r) - 1):
        x1, y1 = xy(o, r[i])
        x2, y2 = xy(o, r[i + 1])
        a += x1 * y2 - x2 * y1
    return abs(a) / 2


def inside(pt, rings):
    c = False
    for r in rings:
        for i in range(len(r) - 1):
            (x1, y1), (x2, y2) = r[i], r[i + 1]
            if (y1 > pt[1]) != (y2 > pt[1]) and pt[0] < (x2 - x1) * (pt[1] - y1) / (y2 - y1) + x1:
                c = not c
    return c


def edge_dist(pt, rings):
    best = 1e9
    for r in rings:
        for i in range(len(r) - 1):
            ax, ay = xy(pt, r[i])
            bx, by = xy(pt, r[i + 1])
            dx, dy = bx - ax, by - ay
            L = dx * dx + dy * dy
            t = max(0, min(1, -(ax * dx + ay * dy) / L)) if L else 0
            best = min(best, math.hypot(ax + t * dx, ay + t * dy))
    return best


def deep_point(outer, holes):
    """Punkt auf der Fläche mit größtem Randabstand (grob, Raster 14×14 und eine Verfeinerung)."""
    pts = [p for r in outer for p in r]
    x0, x1 = min(p[0] for p in pts), max(p[0] for p in pts)
    y0, y1 = min(p[1] for p in pts), max(p[1] for p in pts)
    rings = outer + holes
    best, bd = None, -1
    for _ in range(2):
        n = 14
        for i in range(n + 1):
            for j in range(n + 1):
                q = (x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * j / n)
                if not any(inside(q, [r]) for r in outer) or any(inside(q, [h]) for h in holes):
                    continue
                d = edge_dist(q, rings)
                if d > bd:
                    bd, best = d, q
        if not best:
            return None, 0
        dx, dy = (x1 - x0) / 7, (y1 - y0) / 7
        x0, x1, y0, y1 = best[0] - dx, best[0] + dx, best[1] - dy, best[1] + dy
    return best, bd


def read(src):
    """Liefert (Flächen [(id, tags, polygone)], Einfahrten [(lon,lat)])."""
    areas, ents = {}, []
    if src.endswith('.json'):  # Overpass out geom
        for e in json.load(open(src, encoding='utf-8')).get('elements', []):
            t = e.get('tags') or {}
            if e['type'] == 'node' and t.get('amenity') == 'parking_entrance':
                ents.append((e['lon'], e['lat']))
            elif t.get('amenity') == 'parking' and e['type'] == 'way' and e.get('geometry'):
                r = [[g['lon'], g['lat']] for g in e['geometry']]
                if len(r) > 3 and r[0] == r[-1]:
                    areas['w%d' % e['id']] = (t, [[r]])
            elif t.get('amenity') == 'parking' and e['type'] == 'relation':
                outer = [[[g['lon'], g['lat']] for g in m.get('geometry', [])] for m in e.get('members', []) if m.get('role') == 'outer']
                outer = [r for r in outer if len(r) > 3 and r[0] == r[-1]]
                if outer:
                    areas['r%d' % e['id']] = (t, [[r] for r in outer])
        return areas, ents
    with open(src, encoding='utf-8') as f:
        for line in f:
            line = line.strip('\x1e \n\r')
            if not line:
                continue
            ft = json.loads(line)
            g = ft.get('geometry') or {}
            t = ft.get('properties') or {}
            if g.get('type') == 'Point' and t.get('amenity') == 'parking_entrance':
                ents.append(tuple(g['coordinates']))
            elif t.get('amenity') == 'parking' and g.get('type') in ('Polygon', 'MultiPolygon'):
                polys = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
                areas[str(ft.get('id', len(areas)))] = (t, polys)
    return areas, ents


def build(src, bbox):
    areas, ents = read(src)
    grid = {}
    for e in ents:
        grid.setdefault((int(e[0] * 500), int(e[1] * 800)), []).append(e)
    out = []
    for _id, (t, polys) in areas.items():
        if t.get('access', '') in SKIP_ACCESS or t.get('parking', '') in SKIP_KIND:
            continue
        outer = [p[0] for p in polys if p and len(p[0]) > 3]
        if not outer:
            continue
        area = sum(ring_area(r) for r in outer) - sum(ring_area(h) for p in polys for h in p[1:])
        if area < MIN_AREA:
            continue
        pts = [p for r in outer for p in r[:-1]]
        lon = sum(p[0] for p in pts) / len(pts)
        lat = sum(p[1] for p in pts) / len(pts)
        if not (bbox[1] <= lat <= bbox[3] and bbox[0] <= lon <= bbox[2]):
            continue
        xs = [xy((lon, lat), p) for p in pts]
        h = math.hypot(max(x for x, _ in xs) - min(x for x, _ in xs), max(y for _, y in xs) - min(y for _, y in xs)) / 2
        kind = t.get('parking', '')
        fl = (1 if kind == 'multi-storey' else 0) | (2 if kind == 'underground' else 0) | (8 if t.get('access') == 'customers' else 0)
        holes = [h2 for p in polys for h2 in p[1:]]
        mid, md = deep_point(outer, holes)
        if mid and md >= 8:  # Platz für eine Fahrgasse mitten auf der Fläche
            fl |= 16
        ent, ed = None, 41
        gx, gy = int(lon * 500), int(lat * 800)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for e in grid.get((gx + dx, gy + dy), []):
                    d = edge_dist(e, outer)
                    if d < ed:
                        ed, ent = d, e
        tgt = mid if fl & 16 else (lon, lat)
        if ent and not (fl & 16 and not fl & 3):  # Parkhaus/Tiefgarage oder keine freie Mitte: zur Einfahrt
            tgt, fl = ent, fl | 4
        out.append([round(lat, 6), round(lon, 6), round(area), round(h), fl, round(tgt[1], 6), round(tgt[0], 6), (t.get('name') or '')[:40]])
    out.sort()
    return out


if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    bbox = [float(x) for x in sys.argv[3].split(',')]  # west,south,east,north
    P = build(src, bbox)
    if len(P) < 50:
        sys.exit('Zu wenige Parkplätze (%d), Datei bleibt unverändert' % len(P))
    json.dump({'updated': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d'),
               'source': '© OpenStreetMap-Mitwirkende, ODbL',
               'bbox': [bbox[1], bbox[0], bbox[3], bbox[2]],  # south,west,north,east
               'fields': 'lat,lon,Fläche m²,halbe Diagonale m,Merkmale(1 Parkhaus,2 Tiefgarage,4 Einfahrt,8 Kunden,16 Ziel mitten auf Fläche),Ziel-lat,Ziel-lon,Name',
               'p': P}, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('parking.json: %d Parkplätze' % len(P))
