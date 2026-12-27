"""Baut tempo_zeit.json: einzeln geprüfte niedrigere Dauerlimits (Liste GESEHEN, h = [0,24]) und Tempo 30 mit Uhrzeit (Zeichen 274-30 + Zusatzzeichen 1040/1042) aus den amtlichen Verkehrszeichen der Stadt Leipzig,
dort wo OpenStreetMap weder 30 noch ein Limit mit Uhrzeit kennt. Jede Strecke ist ein Linienzug in Fahrtrichtung.
Nur von Hand starten (die Schilderliste hat 109 MB). Eingaben:
  schilder.json  = https://geodienste.leipzig.de/l3/OpenData/wfs?SERVICE=WFS&VERSION=1.1.0&REQUEST=GetFeature&outputFormat=application/json&srsName=EPSG:4326&typeName=OpenData:verkehrszeichen
  osm.json.gz    = {"ways":[[id,tags,[[lat,lon],…]],…]} aller Straßen mit highway (Overpass, per Prüflauf)
Aufruf: build_tempo_zeit.py <schilder.json> <osm.json.gz> <ziel.json>
Ende einer Strecke: Zeichen 278 oder ein anderes Limit in Fahrtrichtung, sonst das letzte Zeitschild der Gegenrichtung (höchstens 400 m), sonst 200 m."""
import collections, datetime, gzip, json, math, re, sys

LUECKE, REST = 400, 200
# In Street View (Aug. 2022) nicht zu sehen und nicht geklärt: weggelassen
OHNE = {'Leipziger Straße', 'Lindenthaler Straße'}
# Niedrigere Dauerlimits als in OSM, einzeln in Street View bestätigt (27.12.2026, Bilder 08/2022 bis 08/2023)
GESEHEN = {
    '02788.032', '02732.808',                                                    # Brandiser, Hirschfelder Straße: 70
    '02162.049', '05004.111', '05004.855', '01055.067', '01055.068',             # Hermann-Liebmann-Straße, Jahnallee, Ranstädter Steinweg
    '02014.805', '02014.807', '02014.808', '02014.809', '02187.027', '02187.811',  # Kieler Straße, Krätzbergstraße
    '06001.906', '06001.908', '07550.073', '07550.084', '04143.084',             # Merseburger, Miltitzer Straße, Goethesteig
    '04124.007', '04124.057', '04124.062', '06083.052', '02308.829',             # Prinz-Eugen-, Rehbacher, Wodanstraße
    '03004.824', '03004.825', '03004.826', '02418.007'}                          # Zweinaundorfer, Göbschelwitzer Straße
LUECKE_DAUER = 1000   # Dauerlimits gelten bis zum Endeschild, auch über mehrere Kreuzungen
KX, KY = 111320 * math.cos(math.radians(51.34)), 111195


def norm(s):
    s = (s or '').lower().replace('straße', 'str').replace('strasse', 'str').replace('ß', 'ss')
    return re.sub(r'[^a-zäöü]', '', s)


def xy(la, lo):
    return (lo - 12.37) * KX, (la - 51.34) * KY


def ll(p):
    return [round(p[1] / KY + 51.34, 5), round(p[0] / KX + 12.37, 5)]


def dif(a, b):
    return abs((a - b + 180) % 360 - 180)


def kurs(a, b):
    return math.degrees(math.atan2(b[0] - a[0], b[1] - a[1])) % 360


def osm_limit(t, vor):
    v = t.get('maxspeed:' + ('forward' if vor else 'backward')) or t.get('maxspeed') or ''
    m = re.search(r'\d+', v)
    return int(m[0]) if m else None


def bekannt(t, vor):
    """OSM kennt hier schon 30 oder ein Limit mit Uhrzeit"""
    k = 'forward' if vor else 'backward'
    return bool(t.get('maxspeed:conditional') or t.get(f'maxspeed:{k}:conditional')) or (osm_limit(t, vor) or 50) <= 30


def zeit(z):
    if re.search(r'Nässe|3,5 t|Lkw|Anlieger', z):
        return None
    m = re.search(r'(Mo\s*-\s*Fr)?\s*(\d+)\s*-\s*(\d+)\s*h', z)
    return ('Mo-Fr' if m[1] else '', int(m[2]), int(m[3])) if m else None


def projektion(p, linie):
    """(Abstand, Weg entlang der Linie, Kurs dort)"""
    best, s = None, 0
    for a, b in zip(linie, linie[1:]):
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dy)
        if L < 1e-6:
            continue
        u = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L / L))
        q = math.hypot(a[0] + u * dx - p[0], a[1] + u * dy - p[1])
        if best is None or q < best[0]:
            best = (q, s + u * L, kurs(a, b))
        s += L
    return best


def teil(linie, von, bis):
    out, s = [], 0
    for a, b in zip(linie, linie[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < 1e-6:
            continue
        u0, u1 = max(0, (von - s) / L), min(1, (bis - s) / L)
        if u0 <= u1:
            for u in (u0, u1):
                q = (a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1]))
                if not out or math.dist(out[-1], q) > .5:
                    out.append(q)
        s += L
    return out


def lies_schilder(features):
    pfosten, heute = collections.defaultdict(list), datetime.date.today().isoformat()
    for f in features:
        p = f['properties']
        if p.get('vz_nr') and p.get('so_sym_wk') is not None and not (p.get('so_end') and p['so_end'] < heute):
            pfosten[p['so_id'], p['vz_rtg_id']].append((p, f['geometry']['coordinates']))
    out = []
    for (so, rtg), L in pfosten.items():
        if rtg not in 'AB':
            continue
        L.sort(key=lambda x: x[0]['vz_pos'] or 0)
        for i, (p, c) in enumerate(L):
            nr = str(p['vz_nr'])
            if nr not in ('274', '274.1', '274.2', '278', '282', '310', '311'):
                continue
            zus = []
            for q, _c in L[i + 1:]:
                if q['vz_pos'] == p['vz_pos']:
                    continue
                if not re.match(r'1\d{3}', str(q['vz_nr'])):
                    break
                zus.append((q['vz_bez'] or '') + ' ' + (q['vz_zus_tx'] or ''))
            m = re.search(r'-(\d+)$', p['vz_kat_nr'] or '')
            # Kompassrichtung der Fahrt: −Symbolwinkel bei Schildern, die dem Fahrer zugewandt sind (B), sonst + 180°
            out.append({'id': so, 'nr': nr, 'v': int(m[1]) if m else None, 'z': zeit(' '.join(zus)), 'zus': bool(zus), 'str': p['so_seg_sn'],
                        'k': (-p['so_sym_wk'] - (180 if rtg == 'A' else 0)) % 360, 'p': xy(c[1], c[0])})
    return out


def build(features, ways):
    S = lies_schilder(features)
    je = collections.defaultdict(list)
    for s in S:
        je[norm(s['str'])].append(s)
    W = collections.defaultdict(list)
    for i, t, g in ways:
        W[norm(t.get('name'))].append({'t': t, 'g': [xy(*p) for p in g]})
    out = []
    for nm, L in je.items():
        start = [s for s in L if s['nr'] == '274' and (s['v'] == 30 and s['z'] and s['str'] not in OHNE or s['id'] in GESEHEN and not s['zus'])]
        for s in start:
            weit = LUECKE if s['z'] else LUECKE_DAUER
            B = None
            for w in W[nm]:
                for vor in (True, False):
                    if not vor and w['t'].get('oneway') == 'yes':
                        continue
                    g = w['g'] if vor else w['g'][::-1]
                    q = projektion(s['p'], g)
                    if q and q[0] <= 20 and dif(q[2], s['k']) <= 35 and (B is None or q[0] < B[0]):
                        B = (q[0], q[1], g, w, vor)
            if not B:
                continue
            _, s0, g, w, vor = B
            linie, seen, kennt = list(g), {id(w)}, bekannt(w['t'], vor)
            while projektion(linie[-1], linie)[1] < s0 + weit + 60:   # gleiche Straße geradeaus weiter
                k, best = kurs(linie[-2], linie[-1]), None
                for w2 in W[nm]:
                    if id(w2) in seen:
                        continue
                    for v2 in (True, False):
                        if not v2 and w2['t'].get('oneway') == 'yes':
                            continue
                        h = w2['g'] if v2 else w2['g'][::-1]
                        if math.dist(h[0], linie[-1]) < 1:
                            d = dif(k, kurs(h[0], h[1]))
                            if d < 60 and (best is None or d < best[0]):
                                best = (d, h, w2, v2)
                if not best:
                    break
                seen.add(id(best[2]))
                if projektion(linie[-1], linie)[1] < s0 + 60:
                    kennt = kennt or bekannt(best[2]['t'], best[3])
                linie += best[1][1:]
            ende, gegen = None, None
            for o in L:
                q = projektion(o['p'], linie)
                if o is s or q[0] > 25 or not 5 < q[1] - s0 <= weit:
                    continue
                if dif(q[2], o['k']) <= 40:
                    # zusätzliche Schilder „bei Nässe“ oder für Lkw beenden nichts
                    if o['nr'] == '274' and o['zus'] and not o['z']:
                        continue
                    ende = min(ende or 1e9, q[1])
                elif dif(q[2] + 180, o['k']) <= 40 and o in start and o['v'] == s['v'] and o['z'] == s['z']:
                    gegen = max(gegen or 0, q[1])
            if kennt and s['z']:
                continue
            bis = ende or gegen or s0 + REST
            P = teil(linie, s0, bis)
            if len(P) > 1:
                d, a, b = s['z'] or ('', 0, 24)
                out.append({'n': w['t']['name'], 'v': s['v'], 'd': d, 'h': [a, b], 'l': [ll(p) for p in P], '_m': round(bis - s0), '_e': 'Schild' if ende else 'Gegenrichtung' if gegen else 'Annahme'})
    return sorted(out, key=lambda x: (x['n'], x['l'][0]))


if __name__ == '__main__':
    F = json.load(open(sys.argv[1], encoding='utf-8'))['features']
    O = json.load(gzip.open(sys.argv[2]))
    R = build(F, O['ways'])
    for r in R:
        print(r['n'], r['v'], r['d'], r['h'], r.pop('_m'), 'm', r.pop('_e'))
    json.dump({'ts': O.get('ts', '')[:10], 'src': 'Stadt Leipzig, Verkehrszeichen; © OpenStreetMap-Mitwirkende (ODbL)', 'items': R}, open(sys.argv[3], 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(R), 'Strecken')
