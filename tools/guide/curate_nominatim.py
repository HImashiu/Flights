"""Fill the coordinates still missing in tools/guide/curate/<city>.json through OpenStreetMap's Nominatim search, for the few
places the Overpass run (curate_geo.py) could not reach while its servers were overloaded.

Searches inside a box around the city (0.4°, 0.7° for Zhangjiajie) by the local name, then by the English name. A result
counts only when its own name holds the local name, or every distinctive English word, and it lies within 40 km of the
city (70 for Zhangjiajie). Check what it found before saving (--dry first): a chain's other branch can pass, as
two Xi'an roujiamo shops did on 16 Dec. Keeps the OSM object it came from (llsrc). One request every 1.2 s, as Nominatim's usage policy
asks; no key. Re-reads each file before saving, so other tools' edits are kept.

    python tools/guide/curate_nominatim.py [--dry] [city ...]
"""
import json, math, os, re, sys, time, urllib.parse, urllib.request

here = os.path.dirname(os.path.abspath(__file__))
cur = os.path.join(here, 'curate')
guide = json.load(open(os.path.join(here, '..', '..', 'data', 'guide.json'), encoding='utf-8'))
CITY = {c['id']: c for c in guide['cities']}
IDS = {p['id'] for p in guide['places']}
UA = {'User-Agent': 'trip-planner-guide/1.0 (personal trip planner)', 'Accept-Language': 'en'}
GEN = {'the', 'and', 'restaurant', 'street', 'road', 'shop', 'branch', 'store', 'noodle', 'noodles', 'house', 'hall', 'food',
       'specialty', 'honten', 'main', 'old', 'new', 'area'}
last = [0.0]


def get(q, box):
    wait = 1.2 - (time.time() - last[0])
    if wait > 0: time.sleep(wait)
    last[0] = time.time()
    u = 'https://nominatim.openstreetmap.org/search?' + urllib.parse.urlencode(
        {'q': q, 'format': 'jsonv2', 'limit': 8, 'viewbox': ','.join(map(str, box)), 'bounded': 1, 'namedetails': 1})
    try:
        with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30) as r: return json.load(r)
    except Exception as e:
        print('  ! ', e); return []


def km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    return 6371 * 2 * math.asin(math.sqrt(math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2))


def names(r):
    nd = r.get('namedetails') or {}
    return ' '.join([r.get('name') or ''] + [v for k, v in nd.items() if k.startswith('name')]).lower()


def ok(r, e):
    t = names(r)
    lo = re.split(r'[（(·]', e.get('local') or '')[0].strip()
    if len(lo) >= 2 and lo.lower() in t: return True
    w = [x for x in re.sub(r'[^a-z0-9 ]', ' ', re.sub(r'\(.*?\)', '', e['n']).lower()).split() if len(x) > 2 and x not in GEN]
    return bool(w) and all(x in t for x in w)


dry = '--dry' in sys.argv
only = {a for a in sys.argv[1:] if not a.startswith('--')}
for f in sorted(os.listdir(cur)):
    if not f.endswith('.json') or (only and f[:-5] not in only): continue
    p = os.path.join(cur, f); d = json.load(open(p, encoding='utf-8')); got = {}
    for e in d['picks']:
        if e.get('grp') == 'price' or e.get('ll') or not e.get('n') or e.get('match') in IDS: continue
        c = CITY.get(e.get('c') or d.get('city')) or {}
        ll = c.get('ll')
        if not ll: print('  ? no city for', e['n']); continue
        far, r0 = (70, .7) if 'zhangjiajie' in (c.get('id') or '') else (40, .4)
        box = (ll[1] - r0, ll[0] + r0, ll[1] + r0, ll[0] - r0)
        lo = re.split(r'[（(·]', e.get('local') or '')[0].strip()
        hit = None
        for q in ([lo] if len(lo) >= 2 else []) + [re.sub(r'\s*\(.*?\)', '', e['n'])]:
            for r in get(q, box):
                pt = (float(r['lat']), float(r['lon']))
                if ok(r, e) and km(pt, ll) <= far:
                    hit = ([round(pt[0], 6), round(pt[1], 6)], f"https://www.openstreetmap.org/{r['osm_type']}/{r['osm_id']}", r.get('name')); break
            if hit: break
        if hit: got[(e['n'], e.get('grp'))] = hit[:2]; print('  +', e['n'], '<-', hit[2], hit[0])
        else: print('  -', e['n'])
    if got and not dry:
        d = json.load(open(p, encoding='utf-8'))
        for e in d['picks']:
            k = (e.get('n'), e.get('grp'))
            if k in got and not e.get('ll'): e['ll'], e['llsrc'] = got[k]
        json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f[:-5], 'found', len(got))
