"""Give each walk in tools/guide/picks/walks.json its path through the streets.

The walk's stops are joined by OpenStreetMap's foot routing (routing.openstreetmap.de, FOSSGIS), simplified to about
10 m and stored as `path` [[lat, lon], ...]. A walk that already has a path keeps it; one the router can't follow
keeps none and the map joins its stops in straight lines. Run, then `python3 build.py`.
"""
import json, math, os, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
FILE = os.path.join(HERE, 'guide', 'picks', 'walks.json')
URL = 'https://routing.openstreetmap.de/routed-foot/route/v1/driving/{}?overview=full&geometries=geojson'
UA = {'User-Agent': 'trip-planner/1.0 (walk paths, a few requests by hand)'}


def simplify(pts, tol=10.0):
    """Douglas-Peucker on [lat, lon], tolerance in metres."""
    if len(pts) < 3: return pts
    lat0 = math.radians(pts[0][0]); kx, ky = 111320 * math.cos(lat0), 110540
    xy = [(p[1] * kx, p[0] * ky) for p in pts]
    keep = [False] * len(pts); keep[0] = keep[-1] = True; st = [(0, len(pts) - 1)]
    while st:
        a, b = st.pop(); (ax, ay), (bx, by) = xy[a], xy[b]; L = math.hypot(bx - ax, by - ay) or 1e-9; best, bi = 0, -1
        for i in range(a + 1, b):
            x, y = xy[i]; d = abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / L
            if d > best: best, bi = d, i
        if best > tol: keep[bi] = True; st += [(a, bi), (bi, b)]
    return [p for p, k in zip(pts, keep) if k]


def main():
    walks = json.load(open(FILE, encoding='utf-8')); n = 0
    for w in walks:
        pts = [p['ll'] for p in w.get('pts') or [] if p.get('ll')]
        if w.get('path') or len(pts) < 2: continue
        q = ';'.join(f'{lon},{lat}' for lat, lon in pts)
        try:
            r = json.load(urllib.request.urlopen(urllib.request.Request(URL.format(q), headers=UA), timeout=30))
            g = r['routes'][0]
            line = [[round(lat, 5), round(lon, 5)] for lon, lat in g['geometry']['coordinates']]
            # a route much longer than the walk said means the router went round something: keep the straight lines
            if w.get('km') and g['distance'] / 1000 > max(2.2 * w['km'], w['km'] + 3): print('too long, skipped:', w['n'], round(g['distance'] / 1000, 1), 'km'); continue
            w['path'] = simplify(line); n += 1
            if not w.get('km'): w['km'] = round(g['distance'] / 1000, 1)
        except Exception as e:
            print('no route:', w['n'], e)
        time.sleep(1.2)
    json.dump(walks, open(FILE, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print(n, 'paths added')


if __name__ == '__main__':
    main()
