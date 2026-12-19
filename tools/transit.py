# Metro lines of the trip cities as stations in order, for the Metro tab (routes between a day's stops).
# Writes src/transit.json; build.py copies it to data/transit.json. One Overpass query per city, 5 s apart.
#   {"attribution", "cities": {id: {"lines": [{"ref","n","loc","col","net","seq": [[station index, ...], ...]}],
#                                   "st": [[english name, local name, lat, lon], ...]}}}
# "seq" holds each direction / branch of the line as station indexes in riding order (from the route relations'
# stop members). Stations of different lines with the same name within 600 m are one station (a transfer).
# Data (c) OpenStreetMap contributors, ODbL.
# TRANSIT_CACHE=<dir> keeps the raw answers so the filters can be tuned without asking Overpass again.
import json, math, os, re, sys, time, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from metro_keep import KEEP  # the lines the map shows, and the names to show them by

URL = 'https://overpass-api.de/api/interpreter'
UA = 'flights-planner-transit-build'
OUT = 'src/transit.json'

# bbox = south, west, north, east; nets = networks (network or operator tag, regex) that are the city's metro;
# extra = the few train lines visitors ride inside the city, matched by name
CITIES = {
    'tokyo':     {'bbox': (35.50, 139.55, 35.82, 139.92), 'nets': r'東京メトロ|都営地下鉄|東京都交通局|ゆりかもめ', 'extra': r'山手線|Yamanote|中央・総武'},
    'osaka':     {'bbox': (34.55, 135.35, 34.82, 135.65), 'nets': r'大阪市高速電気軌道|Osaka Metro', 'extra': r'大阪環状線|Osaka Loop'},
    'kyoto':     {'bbox': (34.90, 135.65, 35.10, 135.85), 'nets': r'京都市営地下鉄|京都市交通局', 'extra': None},
    'shanghai':  {'bbox': (30.95, 121.20, 31.45, 121.75), 'nets': r'上海地铁|上海轨道交通|Shanghai Metro', 'extra': None},
    'shenzhen':  {'bbox': (22.47, 113.75, 22.85, 114.40), 'nets': r'深圳地铁|深圳轨道交通|Shenzhen Metro', 'extra': None},
    'guangzhou': {'bbox': (22.75, 113.05, 23.45, 113.65), 'nets': r'广州地铁|广州市地下铁道|广州轨道交通|Guangzhou Metro', 'extra': None},
    'chongqing': {'bbox': (29.35, 106.30, 29.80, 106.80), 'nets': r'重庆轨道交通|Chongqing Rail Transit|CRT', 'extra': None},
    'chengdu':   {'bbox': (30.45, 103.85, 30.85, 104.30), 'nets': r'成都地铁|成都轨道交通|Chengdu Metro', 'extra': None},
    'xian':      {'bbox': (34.15, 108.75, 34.45, 109.15), 'nets': r'西安地铁|西安轨道交通|Xi.an Metro', 'extra': None},
    'beijing':   {'bbox': (39.70, 116.10, 40.15, 116.75), 'nets': r'北京地铁|北京轨道交通|京港地铁|Beijing Subway|北京市轨道交通', 'extra': None},
}
LOCAL = {'tokyo': 'ja', 'osaka': 'ja', 'kyoto': 'ja'}

def fetch(name, c):
    cf = os.environ.get('TRANSIT_CACHE')
    if cf and os.path.exists(f'{cf}/{name}.json'):
        return json.load(open(f'{cf}/{name}.json', encoding='utf-8'))
    s, w, n, e = c['bbox']; bb = f'({s},{w},{n},{e})'
    extra = f'rel["type"="route"]["route"="train"]["name"~"{c["extra"]}"]{bb};' if c['extra'] else ''
    q = (f'[out:json][timeout:300];(rel["type"="route"]["route"~"^(subway|light_rail|monorail)$"]{bb};{extra})->.r;'
         f'.r out body;rel(br.r)["type"="route_master"];out tags;node(r.r);out;'
         f'node["railway"~"^(station|halt)$"]{bb};out;')
    for attempt in range(4):
        try:
            req = urllib.request.Request(URL, data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': UA})
            els = json.load(urllib.request.urlopen(req, timeout=400))['elements']
            if cf:
                os.makedirs(cf, exist_ok=True); json.dump(els, open(f'{cf}/{name}.json', 'w', encoding='utf-8'))
            return els
        except Exception as ex:
            print(name, 'attempt', attempt, ex, file=sys.stderr); time.sleep(60)
    raise SystemExit('Overpass failed for ' + name)

def dist_m(a, b):
    dy = (a[0] - b[0]) * 111320
    dx = (a[1] - b[1]) * 111320 * math.cos(math.radians(a[0]))
    return math.hypot(dx, dy)

def colour(t):
    c = (t.get('colour') or t.get('color') or '').strip()
    if re.fullmatch(r'#[0-9a-fA-F]{6}', c): return c.upper()
    if re.fullmatch(r'#[0-9a-fA-F]{3}', c): return '#' + ''.join(ch * 2 for ch in c[1:]).upper()
    return None

PREFIX = re.compile(r'^(Tokyo Metro|Toei|Osaka Metro|Kyoto Municipal Subway|Kyoto City Subway|Shanghai Metro|Shenzhen Metro|Guangzhou Metro|'
                    r'Chongqing Rail Transit|Chengdu Metro|Xi.an Metro|Beijing Subway|Subway|Metro|JR)\s+', re.I)
def clean(n):
    n = re.split(r'\s*[\(（:：]', n)[0]
    n = re.split(r'\s*(-->|→|=>|<=>|↔|⇒)', n)[0]
    return PREFIX.sub('', n.strip()).strip()

def en_name(t):
    for k in ('name:en', 'name:ja_rm', 'name:ja-Latn', 'name:zh_pinyin', 'name:zh-Latn-pinyin'):
        v = t.get(k)
        if v and re.match(r'[A-Za-z]', v): return v.strip()
    v = t.get('name') or ''
    return v.strip() if re.match(r'[A-Za-z]', v) else None

def loc_name(t, lang):
    for k in ((f'name:{lang}', 'name') if lang == 'ja' else ('name:zh', 'name:zh-Hans', 'name')):
        v = t.get(k)
        if v and not re.match(r'[A-Za-z]', v): return v.strip()
    return None

STRIP = re.compile(r'\s*(station|metro station|subway station|railway station|\(.*?\)|（.*?）)$', re.I)
def st_clean(n):
    n = n.strip()
    for _ in range(2): n = STRIP.sub('', n).strip()
    return n
def lst_clean(n):
    return re.sub(r'(站|駅)$', '', re.sub(r'[\(（].*?[\)）]', '', n)).strip()

EXTRA_KEEP = {'tokyo': {'NT'}}
STOP_ROLES = ('stop', 'stop_entry_only', 'stop_exit_only', 'stop_1', 'stop_2')
result = {}
ONLY = [x for x in os.environ.get('TRANSIT_ONLY', '').split(',') if x]  # e.g. TRANSIT_ONLY=tokyo to try the filters on one city
for i, (cid, c) in enumerate(CITIES.items()):
    if ONLY and cid not in ONLY: continue
    if i and not os.environ.get('TRANSIT_CACHE_ONLY'): time.sleep(5)
    els = fetch(cid, c)
    lang = LOCAL.get(cid, 'zh')
    nodes = {e['id']: e for e in els if e['type'] == 'node'}
    stations = [e for e in nodes.values() if e.get('tags', {}).get('railway') in ('station', 'halt')]
    master_of = {}
    for r in els:
        if r['type'] == 'relation' and r.get('tags', {}).get('type') == 'route_master':
            for m in r.get('members', []): master_of[m['ref']] = r
    nets = re.compile(c['nets']); extra = re.compile(c['extra']) if c['extra'] else None
    groups = {}
    for r in els:
        if r['type'] != 'relation': continue
        t = r.get('tags', {})
        if t.get('type') != 'route': continue
        net = ' '.join(t.get(k, '') for k in ('network', 'operator', 'network:en', 'operator:en'))
        if t.get('route') == 'train':
            if not (extra and extra.search(t.get('name', '') + ' ' + t.get('name:en', ''))): continue
        elif not nets.search(net): continue
        mt = master_of.get(r['id'], {}).get('tags', {})
        ref = (t.get('ref') or mt.get('ref') or '').strip()
        if not ref or re.search(r'[;,–—]|^-|\s-\s', ref): continue  # through-services that run onto other railways
        if cid in KEEP and ref not in {k[0] for k in KEEP[cid]} | EXTRA_KEEP.get(cid, set()): continue
        g = groups.setdefault(ref, {'ref': ref, 'tags': [], 'mtags': [], 'seqs': []})
        g['tags'].append(t); g['mtags'].append(mt)
        seq = []
        mem = r.get('members', [])
        stops = [m for m in mem if m['type'] == 'node' and m.get('role', '') in STOP_ROLES]
        if len(stops) < 2: stops = [m for m in mem if m['type'] == 'node' and m.get('role', '').startswith('platform')]
        for m in stops:
            n = nodes.get(m['ref'])
            if n: seq.append(n)
        if len(seq) >= 2: g['seqs'].append(seq)
    # stations: name a stop by the station node it stands in (its English name), merge same-name stations within 600 m
    st, st_ix = [], {}
    def station_for(n):
        t = n.get('tags', {}); p = (n['lat'], n['lon'])
        best, bd = None, 1e9
        ln = loc_name(t, lang)
        for s in stations:
            d = dist_m(p, (s['lat'], s['lon']))
            if d > 450: continue
            sl = loc_name(s.get('tags', {}), lang)
            if ln and sl and lst_clean(sl) == lst_clean(ln): d -= 300  # same name: prefer it
            if d < bd: best, bd = s, d
        en = en_name(best['tags']) if best else None
        en = en or en_name(t)
        lo = loc_name(best['tags'], lang) if best else None
        lo = lo or ln
        en = st_clean(en) if en else None
        lo = lst_clean(lo) if lo else None
        if not en and not lo: return None
        key = (en or lo).lower()
        for k in st_ix.get(key, []):
            if dist_m(p, (st[k][2], st[k][3])) < 600: return k
        st.append([en or lo, lo if lo != en else '', round(n['lat'], 5), round(n['lon'], 5)])
        st_ix.setdefault(key, []).append(len(st) - 1)
        return len(st) - 1
    lines = []
    for ref, g in sorted(groups.items(), key=lambda kv: (not kv[0].isdigit(), kv[0].zfill(3))):
        seqs = []
        for s in g['seqs']:
            ix = [station_for(n) for n in s]
            ix = [k for k in ix if k is not None]
            ix = [k for j, k in enumerate(ix) if j == 0 or k != ix[j - 1]]
            if len(ix) >= 2 and ix not in seqs and ix[::-1] not in seqs: seqs.append(ix)
        if not seqs: continue
        # drop a sequence contained in a longer one (the same direction, or the other way round)
        def inside(a, b):
            s = ',' + ','.join(map(str, b)) + ','
            return (',' + ','.join(map(str, a)) + ',') in s or (',' + ','.join(map(str, a[::-1])) + ',') in s
        seqs.sort(key=len, reverse=True)
        keep = []
        for s in seqs:
            if not any(inside(s, k) for k in keep): keep.append(s)
        pool = [clean(x.get('name:en', '')) for x in g['mtags'] + g['tags'] if x.get('name:en')]
        if not pool: pool = [clean(x.get('name', '')) for x in g['mtags'] + g['tags'] if re.match(r'[A-Za-z]', x.get('name', ''))]
        n = max(sorted(set(pool)), key=lambda x: (pool.count(x), -len(x))) if pool else ('Line ' + ref if ref.isdigit() else ref)
        if ref.isdigit() and (n == ref or not re.search(r'\d', n)): n = 'Line ' + ref
        n = next((k[2] for k in KEEP.get(cid, []) if k[0] == ref), n)
        if n == ref and not ref.isdigit(): continue  # a line with no name to show (suburban railways)
        lpool = [clean(x.get('name', '')) for x in g['mtags'] + g['tags'] if x.get('name') and not re.match(r'[A-Za-z]', x.get('name'))]
        loc = max(sorted(set(lpool)), key=lambda x: (lpool.count(x), -len(x))) if lpool else ''
        col = next((colour(x) for x in g['mtags'] + g['tags'] if colour(x)), None)
        net = next((x.get('network') for x in g['tags'] if x.get('network')), '')
        lines.append({'ref': ref, 'n': n, 'loc': loc if loc != n else '', 'col': col, 'net': net, 'seq': keep})
    result[cid] = {'lines': lines, 'st': st}
    print(f'{cid}: {len(lines)} lines, {len(st)} stations, no colour: {[l["ref"] for l in lines if not l["col"]]}', file=sys.stderr)

if ONLY: OUT = os.environ.get('TRANSIT_OUT', 'transit-try.json')
json.dump({'attribution': 'Metro stations and lines (c) OpenStreetMap contributors, ODbL', 'cities': result},
          open(OUT, 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
print('wrote', OUT, os.path.getsize(OUT), 'bytes', file=sys.stderr)
