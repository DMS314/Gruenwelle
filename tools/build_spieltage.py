"""Baut spieltage.json: kommende Heimspiele von RB Leipzig (alle Wettbewerbe) für den Verkehrshinweis rund ums Stadion.
Quelle: OpenLigaDB (api.openligadb.de, ODbL, ohne Schlüssel). Verlegte Spiele kommen mit dem nächsten Lauf.
Aufruf: build_spieltage.py <ziel.json>   (Test: GRUENWELLE_OLDB=<datei.json>)"""
import datetime, json, os, sys, urllib.request

URL = 'https://api.openligadb.de/getmatchesbyteam/Leipzig/0/10'
UA = 'Gruenwelle/1.0 (+https://github.com/DMS314/Gruenwelle)'
RB = 1635  # teamId der Männermannschaft (6069 = Frauen, spielen nicht im großen Stadion)


def build(data):
    out = {}
    for m in data:
        if (m.get('team1') or {}).get('teamId') != RB or m.get('matchIsFinished') or not m.get('matchDateTimeUTC'):
            continue
        t = m['matchDateTimeUTC']
        out[m['matchID']] = {'t': t if t.endswith('Z') else t + 'Z', 'g': m['team2']['teamName'], 'w': m.get('leagueShortcut') or ''}
    return sorted(out.values(), key=lambda x: x['t'])


def main(ziel):
    f = os.environ.get('GRUENWELLE_OLDB')
    if f:
        data = json.load(open(f, encoding='utf-8'))
    else:
        with urllib.request.urlopen(urllib.request.Request(URL, headers={'User-Agent': UA}), timeout=60) as r:
            data = json.load(r)
    # Leere Antwort ist in der Sommerpause normal, eine kaputte Antwort wirft vorher einen Fehler und lässt die alte Datei stehen
    if not isinstance(data, list):
        raise SystemExit('Unerwartete Antwort')
    out = {'ts': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d'), 'src': 'OpenLigaDB (ODbL)', 'items': build(data)}
    with open(ziel, 'w', encoding='utf-8') as g:
        json.dump(out, g, ensure_ascii=False, separators=(',', ':'))
    print(len(out['items']), 'Heimspiele')


if __name__ == '__main__':
    main(sys.argv[1])
