"""Baut ladesaeulen.json und parkzonen.json aus dem Geodienst der Stadt Leipzig (ändert sich selten, von Hand aufrufen).
- Ladesäulen: Ladesäulenregister der Bundesnetzagentur (CC BY 4.0), Leipziger Auszug. Säulen desselben Betreibers bis 40 m werden zu einem Standort zusammengefasst.
- Bewohnerparken: Adressen mit Bewohnerparkbereich (Stadt Leipzig, opendata.leipzig.de), auf rund 11 m gerundet.
Aufruf: build_stadtdaten.py <ladesaeulen.json> <parkzonen.json>   (Test: GRUENWELLE_LS=<datei> GRUENWELLE_BW=<datei>)"""
import datetime, json, math, os, re, sys, urllib.request

WFS = ('https://geodienste.leipzig.de/l3/OpenData/wfs?VERSION=1.3.0&REQUEST=getFeature&outputFormat=application/json'
       '&srsName=EPSG:4326&typeName=OpenData%3A')


def load(env, layer):
    if os.environ.get(env):
        return json.load(open(os.environ[env], encoding='utf-8'))['features']
    req = urllib.request.Request(WFS + layer, headers={'User-Agent': 'Gruenwelle/1.0', 'Accept': 'application/json'})
    with urllib.request.urlopen(req, timeout=180) as r:
        return json.load(r)['features']


def dist(a, b):
    return math.hypot((a[0] - b[0]) * 111195, (a[1] - b[1]) * 111320 * math.cos(math.radians(a[0])))


def stecker(p):
    s, kw = set(), 0.0
    for i in range(1, 7):
        t = p.get(f'steckertypen{i}') or ''
        for k, n in (('CCS', 'CCS'), ('CHAdeMO', 'CHAdeMO'), ('Typ 2', 'Typ 2'), ('MCS', 'MCS')):
            if n in t:
                s.add(k)
        for x in re.findall(r'\d+(?:[.,]\d+)?', str(p.get(f'nennleistung_stecker{i}') or '')):
            kw = max(kw, float(x.replace(',', '.')))
    return s, kw


def firma(n):
    n = re.sub(r'\s+', ' ', n or '').strip()
    # Privatpersonen im Register ohne Firmenform: Name nicht übernehmen
    if not re.search(r'\b(GmbH|AG|SE|KG|GbR|OHG|mbH|Ltd|S\.r\.l|e\.? ?V|e\.? ?K|Stiftung|Gesellschaft|Hotel|Holding|Group)\b|gesellschaft|haus\b', n, re.I):
        return ''
    if n.startswith('EDEKA'):
        return 'EDEKA'
    kurz = re.sub(r'\s+(GmbH|AG|SE|KG|mbH|e\.? ?V\.?|Co\.? ?KG|&|und|Co\.?|Deutschland|Germany)(?=\s|$|\.)', '', n).strip(' .,&+')
    return kurz or n


def laden(F):
    G = []
    for f in F:
        p = f['properties']
        if p.get('status') != 'In Betrieb':
            continue
        lo, la = f['geometry']['coordinates']
        op, (st, kw) = firma(p.get('betreiber')), stecker(p)
        op = firma((p.get('anzeigename_karte') or '') + ' GmbH') if op and p.get('anzeigename_karte') and op != 'Stadtwerke Leipzig' else op
        n = int(p.get('anzahl_ladepunkte') or 1)
        z = f"{p.get('hnr') or ''}{p.get('hnr_z') if re.fullmatch(r'[a-zA-Z]', p.get('hnr_z') or '') else ''}"
        adr = re.sub(r'\s+', ' ', f"{p.get('str') or ''} {z}").strip()
        ort = re.sub(r'\s+', ' ', p.get('standortbezeichnung') or '').strip()
        if not re.search(r'P\+R|Parkhaus|Tiefgarage|Arena|Hotel|Motel|markt|Autohaus|Netto|EDEKA', ort) or re.search(r'\d{5}|_', ort):
            ort = ''
        op = '' if '#' in op else op
        g = next((g for g in G if g['op'] == op and dist((la, lo), (g['la'], g['lo'])) <= 40), None)
        if not g:
            g = {'op': op, 'la': la, 'lo': lo, 'n': 0, 's': 0, 'kw': 0, 'st': set(), 'adr': adr, 'ort': ort, 'k': False, 'z': False}
            G.append(g)
        g['n'] += n
        g['s'] += n if kw >= 50 else 0
        g['kw'] = max(g['kw'], kw)
        g['st'] |= st
        g['ort'] = g['ort'] or ort
        g['k'] |= 'Kunden' in (p.get('informationen_zum_parkraum') or '')
        g['z'] |= p.get('oeffnungszeiten') == 'Eingeschränkt'
    return [{k: v for k, v in (('o', g['op']), ('la', round(g['la'], 5)), ('lo', round(g['lo'], 5)), ('n', g['n']), ('s', g['s']),
                               ('kw', round(g['kw'], 1) if g['kw'] % 1 else int(g['kw'])), ('st', sorted(g['st'])), ('a', g['adr']),
                               ('t', g['ort']), ('k', int(g['k'])), ('z', int(g['z']))) if v not in ('', 0, [])}
            for g in sorted(G, key=lambda g: (-g['kw'], g['op'], g['la']))]


def zonen(F):
    Z = {}
    for f in F:
        p = f['properties']
        m = re.search(r'Bereich ([A-Z]\w*)', p.get('pzone') or '')
        if p.get('parken') == 'ja' and m:
            lo, la = f['geometry']['coordinates']
            Z.setdefault(m[1], set()).add((round(la * 1e4), round(lo * 1e4)))
    return {k: [list(x) for x in sorted(Z[k])] for k in sorted(Z)}


if __name__ == '__main__':
    tag = datetime.date.today().isoformat()
    L, Z = laden(load('GRUENWELLE_LS', 'ladesaeule_bundesnetzagentur')), zonen(load('GRUENWELLE_BW', 'bewohnerparken'))
    if len(L) < 100 or len(Z) < 3:
        sys.exit('Zu wenig Daten vom Geodienst, alte Dateien bleiben')
    for ziel, obj in ((sys.argv[1], {'stand': tag, 'source': 'Bundesnetzagentur.de (CC BY 4.0), über Stadt Leipzig', 'items': L}),
                      (sys.argv[2], {'stand': tag, 'source': 'Stadt Leipzig, Bewohnerparken (opendata.leipzig.de)', 'z': Z})):
        json.dump(obj, open(ziel, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(L), 'Ladestandorte,', {k: len(v) for k, v in Z.items()})
