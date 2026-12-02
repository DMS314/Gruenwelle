"""Prüft, ob der freie GTFS-RT-Stream von gtfs.de Echtzeitdaten der LVB (Leipzig) enthält.

Aufruf: python3 check_gtfsrt.py <gtfs.zip> <realtime.pb> <ausgabe.json> <west,süd,ost,nord>
Schreibt eine Zusammenfassung: Fahrten mit Echtzeit, Verspätungen, Störungsmeldungen für Leipzig.
"""
import csv, io, json, os, sys, zipfile, collections, datetime
from google.transit import gtfs_realtime_pb2

zpath, pbpath, out, bbox = sys.argv[1:5]
W, S, E, N = map(float, bbox.split(','))
zf = zipfile.ZipFile(zpath)
names = {os.path.basename(n): n for n in zf.namelist()}


def table(name):
    with zf.open(names[name]) as f:
        yield from csv.DictReader(io.TextIOWrapper(f, encoding='utf-8-sig', newline=''))


agencies = {a['agency_id']: a.get('agency_name', '') for a in table('agency.txt')}
lvb_ag = {k for k, v in agencies.items() if 'Leipziger Verkehrsbetriebe' in v or v.strip() in ('LVB', 'LVB GmbH')}
routes = {}
for r in table('routes.txt'):
    routes[r['route_id']] = (r.get('agency_id', ''), (r.get('route_short_name') or '').strip(), r.get('route_type', ''))
lvb_routes = {rid for rid, (ag, _, _) in routes.items() if ag in lvb_ag}
stops_in = set()
for s in table('stops.txt'):
    try:
        la, lo = float(s['stop_lat']), float(s['stop_lon'])
    except ValueError:
        continue
    if S <= la <= N and W <= lo <= E:
        stops_in.add(s['stop_id'])
trip_route = {}
for t in table('trips.txt'):
    trip_route[t['trip_id']] = t['route_id']
print('LVB-Betreiber:', [agencies[a] for a in lvb_ag], '| LVB-Linien:', len(lvb_routes), '| Haltepunkte Leipzig:', len(stops_in))

feed = gtfs_realtime_pb2.FeedMessage()
feed.ParseFromString(open(pbpath, 'rb').read())
ts = feed.header.timestamp
res = {'stream_zeit': datetime.datetime.utcfromtimestamp(ts).isoformat() + 'Z' if ts else None,
       'entities': len(feed.entity), 'lvb_betreiber': [agencies[a] for a in lvb_ag], 'lvb_linien_statisch': len(lvb_routes)}

tu_all = 0; tu_lvb = 0; tu_match = 0; tu_leipzig_stop = 0
delays = []; lines = collections.Counter(); samples = []; agency_cnt = collections.Counter(); canceled = 0
alerts_all = 0; alerts_lvb = []
for e in feed.entity:
    if e.HasField('trip_update'):
        tu_all += 1
        tu = e.trip_update
        rid = tu.trip.route_id or trip_route.get(tu.trip.trip_id, '')
        if tu.trip.trip_id in trip_route:
            tu_match += 1
        ag = routes.get(rid, ('', '', ''))[0]
        agency_cnt[agencies.get(ag, '?')] += 1
        stop_hit = any(stu.stop_id in stops_in for stu in tu.stop_time_update)
        if stop_hit:
            tu_leipzig_stop += 1
        if rid in lvb_routes:
            tu_lvb += 1
            short = routes[rid][1]
            lines[f"{short} ({'Tram' if routes[rid][2] in ('0', '900') else 'Bus'})"] += 1
            if tu.trip.schedule_relationship == 3:
                canceled += 1
            for stu in tu.stop_time_update:
                d = stu.departure.delay if stu.HasField('departure') else (stu.arrival.delay if stu.HasField('arrival') else None)
                if d is not None:
                    delays.append(d)
                    break
            if len(samples) < 8:
                stu = tu.stop_time_update[0] if tu.stop_time_update else None
                samples.append({'linie': short, 'trip_id': tu.trip.trip_id, 'start': tu.trip.start_date + ' ' + tu.trip.start_time,
                                'halte_mit_echtzeit': len(tu.stop_time_update),
                                'erste_verspaetung_s': (stu.departure.delay if stu and stu.HasField('departure') else (stu.arrival.delay if stu and stu.HasField('arrival') else None))})
    if e.HasField('alert'):
        alerts_all += 1
        al = e.alert
        hit = any(ie.route_id in lvb_routes or ie.stop_id in stops_in or ie.agency_id in lvb_ag for ie in al.informed_entity)
        if hit and len(alerts_lvb) < 15:
            txt = lambda ts_: next((t.text for t in ts_.translation if t.language in ('de', '')), ts_.translation[0].text if ts_.translation else '')
            alerts_lvb.append({'kopf': txt(al.header_text)[:160], 'text': txt(al.description_text)[:300],
                               'linien': sorted({routes.get(ie.route_id, ('', ie.route_id, ''))[1] for ie in al.informed_entity if ie.route_id})[:10]})

res.update({'trip_updates_gesamt': tu_all, 'trip_ids_im_statischen_feed': tu_match, 'trip_updates_lvb': tu_lvb,
            'trip_updates_mit_halt_in_leipzig': tu_leipzig_stop, 'lvb_linien_mit_echtzeit': dict(lines.most_common()),
            'lvb_ausfaelle': canceled,
            'lvb_verspaetung': ({'anzahl': len(delays), 'mittel_s': round(sum(delays) / len(delays)), 'max_s': max(delays),
                                 'puenktlich_anteil': round(sum(1 for d in delays if abs(d) < 60) / len(delays), 2)} if delays else None),
            'lvb_beispiele': samples, 'stoerungsmeldungen_gesamt': alerts_all, 'stoerungsmeldungen_leipzig': alerts_lvb,
            'top_betreiber_mit_echtzeit': agency_cnt.most_common(15)})
os.makedirs(os.path.dirname(out), exist_ok=True)
json.dump(res, open(out, 'w'), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in res.items() if k not in ('lvb_beispiele', 'stoerungsmeldungen_leipzig')}, ensure_ascii=False, indent=1))
