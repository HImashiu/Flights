"""Find a photo on Wikimedia Commons for the editors' picks that have none (tools/guide/curate/<city>.json).

Searches Commons files by the place's local name, then its English name with the city, and keeps a file only when its title
names the place: the whole local name (Chinese or Japanese), or every distinctive word of the English name. Prefers large
landscape photos; skips maps, logos, plans and diagrams. Writes img (a 500 px thumbnail, as the guide uses) and ib (the
author, from the file's metadata) into the pick; --dry prints what it would take. One request every 3 s (Commons
refuses faster), a pause on a refusal, no key.

    python tools/guide/curate_photos.py [--dry] [city ...]
"""
import json, os, re, sys, time, urllib.parse, urllib.request, html

here = os.path.dirname(os.path.abspath(__file__))
cur = os.path.join(here, 'curate')
guide = json.load(open(os.path.join(here, '..', '..', 'data', 'guide.json'), encoding='utf-8'))
NP = {p['id']: p for p in guide['places']}
CN = {c['id']: c['n'] for c in guide['cities']}
UA = {'User-Agent': 'trip-planner-guide/1.0 (personal trip planner; photos for a private itinerary)'}
SKIP = re.compile(r'map|plan|logo|diagram|sign|menu|ticket|svg|location|interior of a train|coat of arms|flag', re.I)
GEN = {'the', 'and', 'of', 'restaurant', 'street', 'road', 'shop', 'bar', 'park', 'temple', 'branch', 'store', 'noodle', 'noodles',
       'house', 'hall', 'market', 'night', 'at', 'tokyo', 'osaka', 'kyoto', 'beijing', 'shanghai', 'shenzhen', 'chengdu',
       'chongqing', 'xian', 'zhangjiajie', 'old', 'new', 'food', 'museum', 'tower', 'garden', 'square', 'lane', 'area'}
last = [0.0]


def get(params):
    wait = 3.0 - (time.time() - last[0])
    if wait > 0: time.sleep(wait)
    last[0] = time.time()
    u = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({**params, 'format': 'json', 'formatversion': 2})
    for k in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30) as r: return json.load(r)
        except Exception as e:
            print('  ! ', e); time.sleep(30 * (k + 1) if '429' in str(e) else 3)
    return {}


def search(q):
    d = get({'action': 'query', 'generator': 'search', 'gsrsearch': q, 'gsrnamespace': 6, 'gsrlimit': 12,
             'prop': 'imageinfo', 'iiprop': 'url|size|mime|extmetadata', 'iiurlwidth': 500})
    return (d.get('query') or {}).get('pages') or []


def names_it(title, e, city):
    t = title.lower().replace('_', ' ')
    lo = re.split(r'[（(·]', e.get('local') or '')[0].strip()
    if len(lo) >= 2 and lo.lower() in t: return True
    # by the English name: every distinctive word, the city's name too (else "Ralph's Bar" takes a Pasadena supermarket),
    # and the branch in brackets when the pick names one (a Quanjude at another mall is not the Qianmen one)
    words = [w for w in re.sub(r'[^a-z0-9 ]', ' ', re.sub(r'\(.*?\)', '', e.get('n') or '').lower()).split() if len(w) > 2 and w not in GEN]
    br = [w for w in re.sub(r'[^a-z0-9 ]', ' ', ' '.join(re.findall(r'\((.*?)\)', e.get('n') or '')).lower()).split() if len(w) > 3 and w not in GEN]
    cn = re.sub(r'[^a-z]', '', CN.get(city, city).split('·')[0].lower())
    return bool(words) and all(w in t for w in words) and cn in re.sub(r'[^a-z]', '', t) and all(w in t for w in br)


def pick(e, city):
    lo = re.split(r'[（(·]', e.get('local') or '')[0].strip()
    qs = ([lo] if len(lo) >= 2 else []) + [re.sub(r'\s*\(.*?\)', '', e['n']) + ' ' + CN.get(city, city)]
    for q in qs:
        best = None
        for p in search(q):
            ii = (p.get('imageinfo') or [{}])[0]
            if ii.get('mime') not in ('image/jpeg', 'image/png') or SKIP.search(p['title']) or not names_it(p['title'], e, city): continue
            w, h = ii.get('width', 0), ii.get('height', 0)
            if w < 800 or h < 500: continue
            s = (1 if w >= h else 0) * 2 + min(w, 4000) / 4000
            if not best or s > best[0]:
                a = html.unescape(re.sub(r'<[^>]+>', '', (((ii.get('extmetadata') or {}).get('Artist') or {}).get('value') or ''))).strip()
                best = (s, (ii.get('thumburl') or '').split('?')[0].replace('//thumb.wikimedia.org/', '//upload.wikimedia.org/'), a[:60] or None, p['title'])
        if best: return best
    return None


dry = '--dry' in sys.argv
only = {a for a in sys.argv[1:] if not a.startswith('--')}
for f in sorted(os.listdir(cur)):
    if not f.endswith('.json') or (only and f[:-5] not in only): continue
    p = os.path.join(cur, f); d = json.load(open(p, encoding='utf-8')); got = []
    for e in d['picks']:
        if e.get('grp') == 'price' or e.get('img') or not e.get('n'): continue
        g = NP.get(e.get('match'))
        if g and g.get('img'): continue
        c = e.get('c') or (g or {}).get('c') or d.get('city')
        r = pick(e, c)
        if r:
            print('  +', e['n'], '<-', r[3]); got.append((e.get('n'), e.get('grp'), r[1], r[2]))
        else: print('  -', e['n'])
    if got and not dry:
        d = json.load(open(p, encoding='utf-8'))  # read again: other tools may have written meanwhile
        G = {(n, g): (u, a) for n, g, u, a in got}
        for e in d['picks']:
            k = (e.get('n'), e.get('grp'))
            if k in G and not e.get('img'): e['img'], e['ib'] = G[k]
        json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f[:-5], 'photos', len(got))
