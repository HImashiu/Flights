# Downloads high-speed rail track (tagged highspeed=yes, or with a top speed of 200 km/h and more: newer Chinese lines often carry only that) from OpenStreetMap (Overpass API) and writes src/rail.json:
# simplified polylines, {"lines": [[lon0, lat0, dlon1, dlat1, ...] (x1000, deltas)], "attribution": ...}
# Run by .github/workflows/rail.yml. Data (c) OpenStreetMap contributors, ODbL.
import json, time, urllib.request, urllib.parse
from shapely.geometry import LineString, MultiLineString
from shapely.ops import linemerge

AREAS = ['CN', 'HK', 'JP', 'ES']
URLS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter']

def fetch(cc):
    q = f'[out:json][timeout:900];area["ISO3166-1"="{cc}"][admin_level=2]->.a;(way(area.a)["railway"="rail"]["highspeed"="yes"];way(area.a)["railway"="rail"]["maxspeed"~"^(2[0-9][0-9]|3[0-9][0-9])$"];);out geom;'
    for attempt in range(6):
        URL = URLS[attempt % len(URLS)]
        try:
            req = urllib.request.Request(URL, data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': 'flights-planner-rail-build'})
            return json.load(urllib.request.urlopen(req, timeout=1000))['elements']
        except Exception as e:
            print(cc, 'attempt', attempt, e); time.sleep(60)
    raise SystemExit('Overpass failed for ' + cc)

out = []
for cc in AREAS:
    ways = [w for w in fetch(cc) if w.get('geometry') and w.get('tags', {}).get('service') is None]
    segs = [LineString([(p['lon'], p['lat']) for p in w['geometry']]) for w in ways if len(w['geometry']) > 1]
    merged = linemerge(MultiLineString(segs))
    parts = list(merged.geoms) if hasattr(merged, 'geoms') else [merged]
    n = 0
    for ln in parts:
        s = ln.simplify(0.004)
        if s.length < 0.02: continue
        pts = [(round(x * 1000), round(y * 1000)) for x, y in s.coords]
        flat = [pts[0][0], pts[0][1]]
        for (a, b), (c, d) in zip(pts, pts[1:]):
            if (c, d) != (a, b): flat += [c - a, d - b]
        out.append(flat); n += len(flat) // 2
    print(cc, len(ways), 'ways ->', len(parts), 'lines,', n, 'points')

json.dump({'attribution': 'Rail track (c) OpenStreetMap contributors, ODbL', 'lines': out}, open('src/rail.json', 'w'), separators=(',', ':'))
