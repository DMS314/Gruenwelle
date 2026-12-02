"""Wertet einen Abruf der Mobilithek-Abos aus (SIRI ET Oberelbe, DELFI GTFS-RT) und zählt LVB-Daten.

Aufruf: python3 check_mobilithek.py <siri.xml|leer> <gtfsrt.pb|leer> <status.txt> <ausgabe.json>
Schreibt nur eine Zusammenfassung, keine Rohdaten.
"""
import json, os, sys, collections, re, datetime
import xml.etree.ElementTree as ET

siri_path, pb_path, status_path, out = sys.argv[1:5]
res = {'abruf': open(status_path, encoding='utf-8', errors='replace').read().strip().splitlines() if os.path.exists(status_path) else []}
LEIPZIG = 'de:14713:'  # DHID-Präfix Stadt Leipzig


def parse_time(s):
    try:
        return datetime.datetime.fromisoformat(s.replace('Z', '+00:00'))
    except Exception:
        return None


if siri_path and os.path.exists(siri_path) and os.path.getsize(siri_path) > 0:
    r = {'bytes': os.path.getsize(siri_path)}
    try:
        tree = ET.parse(siri_path)
        root = tree.getroot()
        strip = lambda t: t.split('}', 1)[-1]
        ops = collections.Counter(); lvb = 0; lines = collections.Counter(); delays = []; cancelled = 0
        samples = []; journeys = 0; stamp = None; leipzig_stops = 0
        for el in root.iter():
            if strip(el.tag) == 'ResponseTimestamp' and stamp is None:
                stamp = el.text
            if strip(el.tag) != 'EstimatedVehicleJourney':
                continue
            journeys += 1
            f = {strip(c.tag): c for c in el}
            op = (f.get('OperatorRef').text if f.get('OperatorRef') is not None else '') or ''
            ops[op] += 1
            stops = [x.text or '' for x in el.iter() if strip(x.tag) == 'StopPointRef']
            in_l = any(s.startswith(LEIPZIG) for s in stops)
            if in_l:
                leipzig_stops += 1
            if not (re.search(r'LVB|Leipziger', op, re.I) or (in_l and re.search(r'^(\d{1,2}|N\d+|SEV\d*)$', (f.get('PublishedLineName').text if f.get('PublishedLineName') is not None else '') or ''))):
                continue
            lvb += 1
            ln = (f.get('PublishedLineName').text if f.get('PublishedLineName') is not None else None) or (f.get('LineRef').text if f.get('LineRef') is not None else '?')
            lines[ln] += 1
            if f.get('Cancellation') is not None and (f['Cancellation'].text or '').lower() == 'true':
                cancelled += 1
            for call in el.iter():
                if strip(call.tag) != 'EstimatedCall':
                    continue
                c = {strip(x.tag): x.text for x in call}
                a, e = c.get('AimedDepartureTime') or c.get('AimedArrivalTime'), c.get('ExpectedDepartureTime') or c.get('ExpectedArrivalTime')
                if a and e and parse_time(a) and parse_time(e):
                    delays.append((parse_time(e) - parse_time(a)).total_seconds())
                    break
            if len(samples) < 5:
                samples.append({'linie': ln, 'betreiber': op, 'felder': sorted(f.keys())[:20], 'halte': len(stops), 'erster_halt': stops[0] if stops else None})
        r.update({'zeitstempel': stamp, 'fahrten_gesamt': journeys, 'fahrten_mit_halt_in_leipzig': leipzig_stops, 'lvb_fahrten': lvb,
                  'lvb_linien': dict(lines.most_common()), 'lvb_ausfaelle': cancelled,
                  'lvb_verspaetung': ({'anzahl': len(delays), 'mittel_s': round(sum(delays) / len(delays)), 'max_s': max(delays),
                                       'unter_1_min': round(sum(1 for d in delays if abs(d) < 60) / len(delays), 2)} if delays else None),
                  'betreiber_top': ops.most_common(15), 'beispiele': samples})
    except ET.ParseError as e:
        r['fehler'] = 'kein gültiges XML: ' + str(e)
        r['anfang'] = open(siri_path, 'rb').read(300).decode('utf-8', 'replace')
    res['siri_et_oberelbe'] = r

if pb_path and os.path.exists(pb_path) and os.path.getsize(pb_path) > 0:
    r = {'bytes': os.path.getsize(pb_path)}
    try:
        from google.transit import gtfs_realtime_pb2
        feed = gtfs_realtime_pb2.FeedMessage()
        feed.ParseFromString(open(pb_path, 'rb').read())
        tu = sum(1 for e in feed.entity if e.HasField('trip_update'))
        al = sum(1 for e in feed.entity if e.HasField('alert'))
        lstop = sum(1 for e in feed.entity if e.HasField('trip_update') and any(s.stop_id.startswith(LEIPZIG) for s in e.trip_update.stop_time_update))
        r.update({'zeitstempel': feed.header.timestamp, 'trip_updates': tu, 'alerts': al, 'trip_updates_mit_halt_in_leipzig_dhid': lstop})
    except Exception as e:
        r['fehler'] = 'kein gültiges GTFS-RT: ' + str(e)[:200]
        r['anfang'] = open(pb_path, 'rb').read(200).decode('utf-8', 'replace')
    res['delfi_gtfsrt'] = r

os.makedirs(os.path.dirname(out), exist_ok=True)
json.dump(res, open(out, 'w'), ensure_ascii=False, indent=1)
print(json.dumps(res, ensure_ascii=False, indent=1)[:4000])
