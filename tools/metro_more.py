# Adds the line shapes of the metro cities that src/metro.json does not have yet (Chongqing, Chengdu, Xi'an, Beijing)
# and of the lines it lacks in a city it has (Tokyo's Nippori-Toneri Liner), without touching the cities already there.
# The lines are the ones data/transit.json rides (same ref, name and colour), so the day route can draw each metro ride
# along its own track (mxShape in src/app/metro.js). One Overpass query per city, 5 s apart. Data (c) OpenStreetMap
# contributors, ODbL. Run: python3 tools/metro_more.py && python3 build.py. Optional: METRO_CACHE=<dir> keeps the answers.
import json, math, os, re, sys, time, urllib.request, urllib.parse
from shapely.geometry import LineString, MultiLineString, Point
from shapely.ops import linemerge, unary_union
from shapely.prepared import prep

# the main Overpass server, then two public mirrors: a busy server answers 429 or 504 to a large city
URLS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter']
UA = 'flights-planner-metro-build'
SCALE, SIMPLIFY, ST_NEAR = 100000, 0.0002, 0.002
OUT, TRANSIT = 'src/metro.json', 'src/transit.json'

# bbox = south, west, north, east; nets = the network or operator tags that are the city's metro (as in tools/transit.py)
CITIES = {
    'chongqing': {'bbox': (29.35, 106.30, 29.80, 106.80), 'nets': r'重庆轨道交通|Chongqing Rail Transit|CRT'},
    'chengdu':   {'bbox': (30.45, 103.85, 30.85, 104.30), 'nets': r'成都地铁|成都轨道交通|Chengdu Metro'},
    'xian':      {'bbox': (34.15, 108.75, 34.45, 109.15), 'nets': r'西安地铁|西安轨道交通|Xi.an Metro'},
    'beijing':   {'bbox': (39.70, 116.10, 40.15, 116.75), 'nets': r'北京地铁|北京轨道交通|京港地铁|Beijing Subway|北京市轨道交通'},
    # a city already in src/metro.json: only these refs are added to it
    'tokyo':     {'bbox': (35.70, 139.74, 35.84, 139.80), 'nets': r'日暮里・舎人ライナー|東京都交通局|Nippori', 'only': {'NT'}},
}

def fetch(cid, c):
    cf = os.environ.get('METRO_CACHE')
    if cf and os.path.exists(f'{cf}/more-{cid}.json'): return json.load(open(f'{cf}/more-{cid}.json', encoding='utf-8'))
    s, w, n, e = c['bbox']; bb = f'({s},{w},{n},{e})'
    q = (f'[out:json][timeout:300];rel["type"="route"]["route"~"^(subway|light_rail|monorail)$"]{bb}->.r;.r out geom;'
         f'node["railway"~"^(station|halt)$"]{bb};out;')
    for attempt in range(6):
        url = URLS[attempt % len(URLS)]
        try:
            req = urllib.request.Request(url, data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': UA})
            els = json.load(urllib.request.urlopen(req, timeout=400))['elements']
            if cf: os.makedirs(cf, exist_ok=True); json.dump(els, open(f'{cf}/more-{cid}.json', 'w', encoding='utf-8'))
            return els
        except Exception as ex:
            print(cid, 'attempt', attempt, url.split('/')[2], str(ex)[:120], flush=True); time.sleep(20)
    return None

def encode(coords):
    pts = [(round(x * SCALE), round(y * SCALE)) for x, y in coords]
    flat = [pts[0][0], pts[0][1]]
    for (a, b), (c, d) in zip(pts, pts[1:]):
        if (c, d) != (a, b): flat += [c - a, d - b]
    return flat

def dist_m(a, b):
    return math.hypot((a[0] - b[0]) * 111320, (a[1] - b[1]) * 111320 * math.cos(math.radians(a[0])))

def build(cid, c, want, els):
    """want: {ref: transit line}. Returns ({'lines','st'}, refs found)."""
    rx = re.compile(c['nets'])
    ways = {}
    for r in els:
        if r['type'] != 'relation': continue
        t = r.get('tags', {})
        ref = (t.get('ref') or '').strip()
        if ref not in want or not (rx.search(t.get('network') or '') or rx.search(t.get('operator') or '')): continue
        for m in r.get('members', []):
            if m['type'] != 'way' or m.get('role', '') not in ('', 'forward', 'backward'): continue
            geo = m.get('geometry')
            if geo and len(geo) > 1: ways.setdefault(ref, {})[m['ref']] = [(p['lon'], p['lat']) for p in geo]
    lines, full = [], []
    for ref, L in want.items():
        if ref not in ways: continue
        merged = linemerge(MultiLineString([LineString(v) for v in ways[ref].values()]))
        full.append(merged)
        enc = []
        for ln in (list(merged.geoms) if hasattr(merged, 'geoms') else [merged]):
            s = ln.simplify(SIMPLIFY)
            if len(s.coords) >= 2: enc.append(encode(list(s.coords)))
        if enc: lines.append({'ref': ref, 'n': L['n'], 'col': L.get('col'), 'c': enc})
    near = prep(unary_union(full).buffer(ST_NEAR)) if full else None
    st = []
    for e in els:
        if e['type'] != 'node' or not near: continue
        t = e.get('tags', {})
        nm = t.get('name:en') or t.get('name')
        if not nm or not near.contains(Point(e['lon'], e['lat'])): continue
        p = (round(e['lat'], 5), round(e['lon'], 5))
        if any(s[0] == nm and dist_m((s[1], s[2]), p) < 300 for s in st): continue
        st.append([nm, p[0], p[1]])
    st.sort(key=lambda s: (s[0], s[1], s[2]))
    return {'lines': lines, 'st': st}, {l['ref'] for l in lines}

def main():
    mj = json.load(open(OUT, encoding='utf-8'))
    tj = json.load(open(TRANSIT, encoding='utf-8'))
    for i, (cid, c) in enumerate(CITIES.items()):
        tl = {l['ref']: l for l in tj['cities'].get(cid, {}).get('lines', [])}
        want = {r: l for r, l in tl.items() if r in c['only']} if 'only' in c else tl
        if not want: print(cid, 'no lines in', TRANSIT); continue
        if i and not os.environ.get('METRO_CACHE_ONLY'): time.sleep(5)
        els = fetch(cid, c)
        if els is None: print(f'{cid}: Overpass did not answer, left as it was', flush=True); continue
        got, found = build(cid, c, want, els)
        miss = sorted(set(want) - found)
        if 'only' in c:  # add to the city already there, replacing an earlier copy of the same line
            have = mj['cities'].setdefault(cid, {'lines': [], 'st': []})
            have['lines'] = [l for l in have['lines'] if l.get('ref') not in found] + got['lines']
            names = {s[0] for s in have['st']}
            have['st'] = sorted(have['st'] + [s for s in got['st'] if s[0] not in names], key=lambda s: (s[0], s[1], s[2]))
        else:
            mj['cities'][cid] = got
        print(f'{cid}: {len(got["lines"])} of {len(want)} lines, {len(got["st"])} stations' + (f'; missing {miss}' if miss else ''), flush=True)
    json.dump(mj, open(OUT, 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
    print('wrote', OUT, os.path.getsize(OUT), 'bytes')

if __name__ == '__main__':
    main()
