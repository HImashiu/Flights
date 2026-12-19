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
    'chongqing': {'bbox': (29.35, 106.30, 29.80, 106.80), 'nets': r'重庆轨道交通|Chongqing Rail Transit|CRT', 'loose': r'重庆|Chongqing', 'tiles': 2},
    'chengdu':   {'bbox': (30.45, 103.85, 30.85, 104.30), 'nets': r'成都地铁|成都轨道交通|Chengdu Metro', 'loose': r'成都|Chengdu'},
    'xian':      {'bbox': (34.15, 108.65, 34.50, 109.20), 'nets': r'西安地铁|西安轨道交通|Xi.an Metro', 'loose': r'西安|Xi.an', 'tiles': 2},
    'guangzhou': {'bbox': (22.75, 113.05, 23.45, 113.65), 'nets': r'广州地铁|广州市地下铁道|广州轨道交通|Guangzhou Metro', 'loose': r'广州|Guangzhou', 'tiles': 2},
    'beijing':   {'bbox': (39.70, 116.10, 40.15, 116.75), 'nets': r'北京地铁|北京轨道交通|京港地铁|Beijing Subway|北京市轨道交通', 'loose': r'北京|Beijing', 'tiles': 3},
    # a city already in src/metro.json: only these refs are added to it
    'tokyo':     {'bbox': (35.70, 139.74, 35.84, 139.80), 'nets': r'日暮里・舎人ライナー|東京都交通局|Nippori', 'only': {'NT'}},
}

def fetch_box(cid, bb):
    q = (f'[out:json][timeout:300];rel["type"="route"]["route"~"^(subway|light_rail|monorail)$"]{bb}->.r;.r out geom;'
         f'node["railway"~"^(station|halt)$"]{bb};out;')
    for attempt in range(6):
        url = URLS[attempt % len(URLS)]
        try:
            req = urllib.request.Request(url, data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': UA})
            return json.load(urllib.request.urlopen(req, timeout=400))['elements']
        except Exception as ex:
            print(cid, bb, 'attempt', attempt, url.split('/')[2], str(ex)[:120], flush=True); time.sleep(30)
    return None

def fetch(cid, c):
    """All route relations and stations in the city's box. A big city is asked in tiles x tiles pieces,
    since one query for the whole box can be too heavy for Overpass. Returns None if any piece fails."""
    cf = os.environ.get('METRO_CACHE')
    if cf and os.path.exists(f'{cf}/more-{cid}.json'): return json.load(open(f'{cf}/more-{cid}.json', encoding='utf-8'))
    s, w, n, e = c['bbox']; k = c.get('tiles', 1)
    seen, els = set(), []
    for i in range(k):
        for j in range(k):
            bb = f'({s + (n - s) * i / k:.4f},{w + (e - w) * j / k:.4f},{s + (n - s) * (i + 1) / k:.4f},{w + (e - w) * (j + 1) / k:.4f})'
            part = fetch_box(cid, bb)
            if part is None: return None
            for el in part:
                key = (el['type'], el['id'])
                if key not in seen: seen.add(key); els.append(el)
            time.sleep(5)
    if cf: os.makedirs(cf, exist_ok=True); json.dump(els, open(f'{cf}/more-{cid}.json', 'w', encoding='utf-8'))
    return els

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
        if ref not in want: continue
        tagged = rx.search(t.get('network') or '') or rx.search(t.get('operator') or '')
        # some lines carry no network tag, or a different spelling: accept a subway whose own tags name the city
        loose = c.get('loose') and t.get('route') == 'subway' and re.search(c['loose'], ' '.join(t.get(x) or '' for x in ('network', 'operator', 'name', 'name:en', 'name:zh')))
        if not (tagged or loose): continue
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
    pick = set(filter(None, os.environ.get('METRO_CITIES', '').split(',')))
    for i, (cid, c) in enumerate(CITIES.items()):
        if pick and cid not in pick: continue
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
        else:  # replace the city, but keep a line found by an earlier run that this run missed
            old = [l for l in mj['cities'].get(cid, {}).get('lines', []) if l.get('ref') in want and l.get('ref') not in found]
            got['lines'] += old
            if old:
                names = {s[0] for s in got['st']}
                got['st'] = sorted(got['st'] + [s for s in mj['cities'][cid]['st'] if s[0] not in names], key=lambda s: (s[0], s[1], s[2]))
            mj['cities'][cid] = got
        print(f'{cid}: {len(got["lines"])} of {len(want)} lines, {len(got["st"])} stations' + (f'; missing {miss}' if miss else ''), flush=True)
    json.dump(mj, open(OUT, 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
    print('wrote', OUT, os.path.getsize(OUT), 'bytes')

if __name__ == '__main__':
    main()
