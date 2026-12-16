"""Fill in the coordinates the editors could not find (tools/guide/curate/<city>.json, picks with "ll": null).

Asks OpenStreetMap through Overpass (three public servers in turn), one query every 1.5 s: the exact local or English name, then the local name (OSM is mapped in Chinese and
Japanese), then the English name (name:en). Only places within reach of the city count (40 km; 70 for Zhangjiajie, whose
park and Tianmen Mountain are far apart). Each filled place keeps the OSM object it came from (llsrc). Run again: it only fills gaps.
"""
import json, os, re, sys, time, math, urllib.parse, urllib.request

here = os.path.dirname(os.path.abspath(__file__))
cur = os.path.join(here, 'curate')
guide = json.load(open(os.path.join(here, '..', '..', 'data', 'guide.json'), encoding='utf-8'))
CITY = {c['id']: c for c in guide['cities']}
LOCAL = {'tokyo': '東京', 'osaka': '大阪', 'kyoto': '京都', 'nara': '奈良', 'shanghai': '上海', 'shenzhen': '深圳', 'zhangjiajie': '张家界',
         'chongqing': '重庆', 'chengdu': '成都', 'xian': '西安', 'beijing': '北京'}
UA = {'User-Agent': 'trip-planner-guide/1.0 (personal trip planner)'}
last = [0.0]


def ask(q):
    """One Overpass query (OpenStreetMap's own query service), at most one a second."""
    wait = 1.5 - (time.time() - last[0])
    if wait > 0: time.sleep(wait)
    last[0] = time.time()
    data = urllib.parse.urlencode({'data': q}).encode()
    for k in range(len(EP) * 2):
        ep = EP[(ask.n + k) % len(EP)]
        try:
            with urllib.request.urlopen(urllib.request.Request(ep, data=data, headers=UA), timeout=45) as r:
                ask.n += 1; return json.load(r).get('elements', [])
        except Exception as e:
            print('  ! ', ep.split('/')[2], e); time.sleep(3)
    return []


# the public Overpass servers, taken in turn: the main one is often overloaded at night
EP = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter']
ask.n = 0


def esc(s): return re.sub(r'([.\\^$|?*+()\[\]{}"])', r'\\\1', s)


def km(a, b):
    r = math.pi / 180; x = math.sin((b[0] - a[0]) * r / 2) ** 2 + math.cos(a[0] * r) * math.cos(b[0] * r) * math.sin((b[1] - a[1]) * r / 2) ** 2
    return 12742 * math.asin(math.sqrt(x))


def words(s): return {w for w in re.sub(r'[^a-z0-9 ]', ' ', (s or '').lower()).split() if len(w) > 2 and w not in ('the', 'restaurant', 'street', 'road', 'branch', 'shop', 'bar')}


def find(e, cid):
    c = CITY.get(cid)
    if not c: return None
    lim = 70000 if cid == 'zhangjiajie' else 40000
    at = f"(around:{lim},{c['ll'][0]},{c['ll'][1]})"
    lo = re.split(r'[（(·]', e.get('local') or '')[0].strip()
    n = re.sub(r'\s*\(.*?\)', '', e['n']).strip()
    tries = []
    # an exact name is answered from the index in a second; the pattern search scans the area, so it comes after
    if len(lo) >= 2: tries.append(f'[out:json][timeout:25];nwr{at}["name"="{lo}"];out center 5;')
    if len(n) >= 4: tries.append(f'[out:json][timeout:25];nwr{at}["name:en"="{n}"];out center 5;')
    if len(lo) >= 2: tries.append(f'[out:json][timeout:30];nwr{at}["name"~"{esc(lo)}"];out center 5;')
    if len(n) >= 4: tries.append(f'[out:json][timeout:30];nwr{at}["name:en"~"^{esc(n)}",i];out center 5;')
    for q in tries:
        rs = ask(q)
        for r in rs:
            ll = [r.get('lat') or (r.get('center') or {}).get('lat'), r.get('lon') or (r.get('center') or {}).get('lon')]
            if ll[0] is None: continue
            return [round(ll[0], 5), round(ll[1], 5)], f"https://www.openstreetmap.org/{ {'node':'node','way':'way','relation':'relation'}[r['type']] }/{r['id']}"
    return None


only = set(sys.argv[1:])
for f in sorted(os.listdir(cur)):
    if not f.endswith('.json') or (only and f[:-5] not in only): continue
    p = os.path.join(cur, f); d = json.load(open(p, encoding='utf-8')); got = miss = 0
    for e in d.get('picks') or []:
        if e.get('ll') or e.get('grp') == 'price' or not e.get('n') or e.get('match'): continue
        r = find(e, e.get('c') or d.get('city'))
        if r: e['ll'], e['llsrc'] = r; got += 1; print('  +', e['n'], r[0])
        else: miss += 1; print('  -', e['n'])
    # the file may have been edited while we asked (prices added): read it again and add only the positions found
    if got:
        found = {(e.get('n'), e.get('grp')): (e['ll'], e['llsrc']) for e in d['picks'] if e.get('llsrc') and 'openstreetmap' in e['llsrc']}
        d = json.load(open(p, encoding='utf-8'))
        for e in d['picks']:
            k = (e.get('n'), e.get('grp'))
            if k in found and not e.get('ll'): e['ll'], e['llsrc'] = found[k]
        json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f[:-5], 'found', got, 'still missing', miss)
