"""Baut gruenpfeil.json: amtliche Grünpfeilschilder (Zeichen 720) der Stadt Leipzig, je Schild [lat, lon, Kompassrichtung der Fahrt].
Ohne Schilder nur für den Radverkehr (720-1010-52) und ohne die wenigen quer zur Straße geführten (Richtung unklar). Von Hand starten.
Aufruf: build_gruenpfeil.py <ziel.json>   (Test: GRUENWELLE_GP=<datei>)"""
import datetime, json, os, sys, urllib.parse, urllib.request

URL = ('https://geodienste.leipzig.de/l3/OpenData/wfs?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&typeNames=OpenData:verkehrszeichen'
       '&outputFormat=application/json&srsName=EPSG:4326&CQL_FILTER=' + urllib.parse.quote("vz_nr LIKE '720%'"))


def build(features, heute):
    out = set()
    for f in features:
        p = f['properties']
        if p.get('vz_kat_nr') != '720' or 'rad' in (p.get('vz_zus_tx') or '').lower() or p.get('vz_rtg_id') not in ('A', 'B') or p.get('so_sym_wk') is None:
            continue
        if p.get('so_end') and p['so_end'] < heute:
            continue
        lo, la = f['geometry']['coordinates']
        # Richtung wie in build_tempo_zeit.py: −Symbolwinkel, bei Seite A um 180° gedreht
        out.add((round(la, 5), round(lo, 5), round(-p['so_sym_wk'] - (180 if p['vz_rtg_id'] == 'A' else 0)) % 360))
    return [list(x) for x in sorted(out)]


if __name__ == '__main__':
    if os.environ.get('GRUENWELLE_GP'):
        data = json.load(open(os.environ['GRUENWELLE_GP'], encoding='utf-8'))
    else:
        with urllib.request.urlopen(urllib.request.Request(URL, headers={'User-Agent': 'Gruenwelle/1.0'}), timeout=180) as r:
            data = json.load(r)
    tag = datetime.date.today().isoformat()
    items = build(data['features'], tag)
    if len(items) < 100:
        sys.exit('Zu wenig Schilder, alte Datei bleibt')
    json.dump({'stand': tag, 'source': 'Stadt Leipzig, Verkehrszeichen (opendata.leipzig.de)', 'items': items},
              open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(items), 'Grünpfeilschilder')
