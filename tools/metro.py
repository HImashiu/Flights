# Downloads urban rail / metro lines and stations of the trip cities from OpenStreetMap (Overpass API)
# and writes src/metro.json:
#   {"attribution": ..., "cities": {city: {"lines": [{"ref","n","net","col","c": [[lon0, lat0, dlon1, dlat1, ...]]}], "st": [[name, lat, lon]]}}}
# One entry per line (ref + operator); both directions, variants and branches merged by way id, then linemerge.
# Polylines are x100000 integers, delta-encoded after the first point (like tools/rail.py, which uses x1000).
# One Overpass query per city, 5 s apart. Data (c) OpenStreetMap contributors, ODbL.
# Optional: METRO_CACHE=<dir> keeps the raw Overpass answers there so the filters can be tuned without re-querying.
import json, math, os, re, time, urllib.request, urllib.parse
from shapely.geometry import LineString, MultiLineString, Point
from shapely.ops import linemerge, unary_union
from shapely.prepared import prep

URL = 'https://overpass-api.de/api/interpreter'
UA = 'flights-planner-metro-build'
SCALE = 100000
SIMPLIFY = 0.0002
OUT = 'src/metro.json'
ST_NEAR = 0.002  # a station must lie within ~200 m of a kept line

# bbox = south, west, north, east. extra = explicit JR city loops (route=train, matched by name).
CITIES = {
    'tokyo':    {'bbox': (35.50, 139.55, 35.82, 139.92), 'extra': 'Yamanote|山手線|Chūō-Sōbu|Chuo-Sobu|中央・総武線|中央・総武緩行線'},
    'osaka':    {'bbox': (34.55, 135.35, 34.82, 135.65), 'extra': 'Osaka Loop|大阪環状線'},
    'kyoto':    {'bbox': (34.90, 135.65, 35.10, 135.85), 'extra': None},
    'shanghai': {'bbox': (30.95, 121.20, 31.45, 121.75), 'extra': None},
    'shenzhen': {'bbox': (22.47, 113.75, 22.85, 114.40), 'extra': None},
    'hongkong': {'bbox': (22.15, 113.85, 22.56, 114.35), 'extra': None},
}
MTR_LINES = {'ISL', 'TWL', 'KTL', 'TKL', 'TML', 'EAL', 'TCL', 'SIL', 'DRL', 'AEL'}
# Names OSM gives without the word "Line"
NAME_FIX = {('osaka', 'N'): 'Nagahori Tsurumi-ryokuchi Line'}

def net_of(city, t):
    """Allowlist: returns the short operator name when this relation belongs on the map, else None."""
    kind = t.get('route') or t.get('route_master')
    net, op, ref = t.get('network') or '', t.get('operator') or '', t.get('ref') or ''
    if city == 'tokyo':
        if kind == 'subway' and re.fullmatch(r'[A-Z]', ref):
            if net == '東京メトロ': return 'Tokyo Metro'
            if net == '都営地下鉄' and op == '東京都交通局': return 'Toei'
        if kind == 'train' and ref in ('JY', 'JB') and op == '東日本旅客鉄道': return 'JR East'
    elif city == 'osaka':
        if kind in ('subway', 'light_rail') and net == '大阪市高速電気軌道': return 'Osaka Metro'
        if kind == 'train' and ref == 'O' and op == '西日本旅客鉄道': return 'JR West'
    elif city == 'kyoto':
        if kind == 'subway' and net == '京都市営地下鉄': return 'Kyoto Municipal'
    elif city == 'shanghai':
        if kind == 'subway' and net == '上海地铁' and re.fullmatch(r'\d+', ref): return 'Shanghai Metro'
    elif city == 'shenzhen':
        if kind == 'subway' and net == '深圳地铁' and re.fullmatch(r'\d+', ref): return 'Shenzhen Metro'
    elif city == 'hongkong':
        if kind in ('subway', 'train') and '港鐵' in net and ref in MTR_LINES: return 'MTR'
    return None

def fetch(name, c):
    cf = os.environ.get('METRO_CACHE')
    if cf and os.path.exists(f'{cf}/{name}.json'): return json.load(open(f'{cf}/{name}.json', encoding='utf-8'))
    els = fetch_net(name, c)
    if cf:
        os.makedirs(cf, exist_ok=True); json.dump(els, open(f'{cf}/{name}.json', 'w', encoding='utf-8'))
    return els

def fetch_net(name, c):
    s, w, n, e = c['bbox']
    bb = f'({s},{w},{n},{e})'
    extra = f'rel["route"="train"]["name"~"{c["extra"]}"]{bb};' if c['extra'] else ''
    q = (f'[out:json][timeout:300];(rel["route"~"^(subway|light_rail)$"]{bb};{extra})->.r;'
         f'.r out geom;'
         f'rel(br.r)["type"="route_master"];out tags;'
         f'(node["railway"="station"]["station"="subway"]{bb};node(r.r)["public_transport"="station"]{bb};);out;')
    for attempt in range(4):
        try:
            req = urllib.request.Request(URL, data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': UA})
            return json.load(urllib.request.urlopen(req, timeout=400))['elements']
        except Exception as ex:
            print(name, 'attempt', attempt, ex); time.sleep(60)
    raise SystemExit('Overpass failed for ' + name)

PREFIX = re.compile(r'^(Tokyo Metro|Toei|Osaka Metro|Osaka Municipal Subway|Shanghai Metro|Subway|Metro|MTR|JR)\s+', re.I)
def clean_name(n):
    """'Tokyo Metro Ginza Line (Asakusa --> Shibuya)' -> 'Ginza Line'; 'Subway Line 1: A → B' -> 'Line 1'."""
    n = re.split(r'\s*[\(（:：]', n)[0]
    n = re.split(r'\s*(-->|→|=>|<=>|↔)', n)[0]
    n = PREFIX.sub('', n.strip()).strip()
    return n

def latin_names(t):
    out = []
    for k in ('name:en', 'name'):
        v = t.get(k)
        if v and re.match(r'[A-Za-z]', v): out.append(clean_name(v))
        if out: break
    return [n for n in out if n]

def colour(t):
    c = (t.get('colour') or t.get('color') or '').strip()
    if re.fullmatch(r'#[0-9a-fA-F]{6}', c): return c.upper()
    if re.fullmatch(r'#[0-9a-fA-F]{3}', c): return '#' + ''.join(ch * 2 for ch in c[1:]).upper()
    return None

def encode(coords):
    pts = [(round(x * SCALE), round(y * SCALE)) for x, y in coords]
    flat = [pts[0][0], pts[0][1]]
    for (a, b), (c, d) in zip(pts, pts[1:]):
        if (c, d) != (a, b): flat += [c - a, d - b]
    return flat

def dist_m(a, b):
    dy = (a[0] - b[0]) * 111320
    dx = (a[1] - b[1]) * 111320 * math.cos(math.radians(a[0]))
    return math.hypot(dx, dy)

result = {}
total_lines = 0
for i, (name, c) in enumerate(CITIES.items()):
    if i and not os.environ.get('METRO_CACHE_ONLY'): time.sleep(5)
    els = fetch(name, c)
    groups = {}
    def group(t):
        net = net_of(name, t)
        if not net: return None
        return groups.setdefault((t['ref'], net), {'ref': t['ref'], 'net': net, 'names': [], 'master_names': [], 'cols': [], 'master_cols': [], 'ways': {}})
    nrel = 0
    for r in els:
        if r['type'] != 'relation': continue
        t = r.get('tags', {})
        if t.get('type') == 'route_master':
            g = group(t)
            if g: g['master_names'] += latin_names(t); g['master_cols'].append(colour(t))
            continue
        if t.get('type') != 'route': continue  # superroutes (through-service bundles)
        g = group(t)
        if not g: continue
        nrel += 1
        g['names'] += latin_names(t); g['cols'].append(colour(t))
        for m in r.get('members', []):
            if m['type'] != 'way' or m.get('role', '') not in ('', 'forward', 'backward'): continue
            geo = m.get('geometry')
            if geo and len(geo) > 1: g['ways'][m['ref']] = [(p['lon'], p['lat']) for p in geo]
    lines, full, npts = [], [], 0
    for key, g in sorted(groups.items(), key=lambda kv: (kv[0][1], kv[0][0].zfill(3))):
        segs = [LineString(v) for v in g['ways'].values()]
        if not segs: continue
        merged = linemerge(MultiLineString(segs))
        full.append(merged)
        parts = list(merged.geoms) if hasattr(merged, 'geoms') else [merged]
        enc = []
        for ln in parts:
            s = ln.simplify(SIMPLIFY)
            if len(s.coords) >= 2: enc.append(encode(list(s.coords)))
        if not enc: continue
        # name: route_master first, else the most common cleaned name among the relations
        pool = g['master_names'] or g['names']
        n = NAME_FIX.get((name, g['ref'])) or (max(sorted(set(pool)), key=lambda x: (pool.count(x), -len(x))) if pool else '')
        col = next((x for x in g['cols'] + g['master_cols'] if x), None)
        lines.append({'ref': g['ref'], 'n': n, 'net': g['net'], 'col': col, 'c': enc})
        npts += sum(len(p) // 2 for p in enc)
    # stations: near a kept line, deduped by name within 300 m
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
    result[name] = {'lines': lines, 'st': st}
    total_lines += len(lines)
    print(f'{name}: {nrel} relations -> {len(lines)} lines, {npts} points, {len(st)} stations; no colour: {sum(1 for l in lines if not l["col"])}')

json.dump({'attribution': 'Metro lines (c) OpenStreetMap contributors, ODbL', 'cities': result}, open(OUT, 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
print('wrote', OUT, os.path.getsize(OUT), 'bytes,', total_lines, 'lines')
