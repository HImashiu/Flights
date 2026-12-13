"""Finds a photo for each guide place that has no Wikipedia article (restaurants, bars, hotels, new museums).

Writes tools/guide/photos.json: place id -> {img, iw, ih, by, how}. tools/guide.py uses it for places Wikipedia
gave no photo; delete a line there to drop a wrong photo, and it is not looked for again unless the file is removed.

Where a photo comes from, in order (each must be a real JPEG of at least 800 px, not a map, logo or plan):
  wiki     the English Wikipedia article a search for "name city" finds, if its title shares a word with the name
           and it lies within 3 km of the place
  commons  a Commons file whose name shares a word with the place's name, taken within 3 km
  near     for sights, views, nature, gems and nights only: the Commons photo taken closest to the pin (within 150 m)
  openverse  an openly licensed photo (mostly Flickr) found by Openverse's open API, whose title or tags carry the
           place's own name and its city; credited as "creator · licence"
Run:  EXPLORE_CACHE=<folder> python3 tools/guide_photos.py   (add --again to look again, in Openverse only, for the
places that found nothing last time)
"""
import json, math, os, re, sys, time, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(__file__))
from explore import get, host, BAD, UA, CACHE

HERE = os.path.dirname(__file__)
OUT = os.path.join(HERE, 'guide', 'photos.json')
GUIDE = os.path.join(HERE, '..', 'src', 'guide.json')
COMMONS = 'https://commons.wikimedia.org/w/api.php'
GEN = set('the and with by of at in on old new park street road garden gardens museum temple tower hotel bar restaurant night market lane lanes city china japan great west east north south center centre house hall shop mall'.split())

def cget(params):
    q = urllib.parse.urlencode({'format': 'json', 'formatversion': 2, 'maxlag': 5, **params})
    f = None
    if CACHE:
        import hashlib; f = os.path.join(CACHE, 'c' + hashlib.sha1(q.encode()).hexdigest() + '.json')
        if os.path.exists(f): return json.load(open(f))
    for i in range(8):
        try:
            time.sleep(1.2)
            with urllib.request.urlopen(urllib.request.Request(COMMONS + '?' + q, headers=UA), timeout=40) as r: d = json.load(r)
            if f: os.makedirs(CACHE, exist_ok=True); json.dump(d, open(f, 'w'))
            return d
        except Exception as e:
            print('  retry', e, flush=True); time.sleep(5 * (i + 1))
    return {}

def km(a, b): return math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 111 * math.cos(math.radians(a[0])))
def words(s):
    s = re.sub(r'\(.*?\)', ' ', s.lower())
    return {w for w in re.findall(r'[a-z]+', s) if len(w) >= 4 and w not in GEN}

def good(ii, t):
    return ii.get('thumburl') and not BAD.search(t) and re.search(r'\.jpe?g$', t, re.I) and ii.get('width', 0) >= 800 and ii.get('height', 0) >= 500

def info(d):
    out = []
    for p in (d.get('query') or {}).get('pages', []):
        ii = (p.get('imageinfo') or [{}])[0]; t = p.get('title', '')
        if not good(ii, t): continue
        md = ii.get('extmetadata') or {}
        lat, lon = (md.get('GPSLatitude') or {}).get('value'), (md.get('GPSLongitude') or {}).get('value')
        by = re.sub('<[^>]+>', '', (md.get('Artist') or {}).get('value', '')).strip()[:60]
        co = [float(lat), float(lon)] if lat and lon else None
        out.append({'t': t, 'u': ii['thumburl'], 'w': ii['thumbwidth'], 'h': ii['thumbheight'], 'by': by, 'll': co})
    return out

def pack(c, how):
    return {'img': host(c['u'], 500), 'iw': 500, 'ih': round(500 * c['h'] / max(1, c['w'])), 'by': c.get('by', ''), 'how': how}

def by_wiki(p, city):
    d = get({'action': 'query', 'list': 'search', 'srsearch': f'{p["n"]} {city}', 'srlimit': 5})
    W = words(p['n'])
    for r in (d.get('query') or {}).get('search', []):
        if not W or not (W & words(r['title'])): continue
        q = get({'action': 'query', 'titles': r['title'], 'redirects': 1, 'prop': 'pageimages|coordinates', 'piprop': 'original'})
        pg = ((q.get('query') or {}).get('pages') or [{}])[0]
        co = (pg.get('coordinates') or [None])[0]
        if not co or km([co['lat'], co['lon']], p['ll']) > 3: continue
        name = ((pg.get('original') or {}).get('source') or '').split('/')[-1]
        if not name: continue
        d2 = cget({'action': 'query', 'titles': 'File:' + urllib.parse.unquote(name), 'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata', 'iiurlwidth': 800})
        c = info(d2)
        if c: return pack(c[0], 'wiki')
    return None

def by_commons(p, city):
    W = words(p['n'])
    if not W: return None
    d = cget({'action': 'query', 'generator': 'search', 'gsrsearch': f'{p["n"]} {city} filetype:bitmap', 'gsrnamespace': 6, 'gsrlimit': 12,
              'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata', 'iiurlwidth': 800})
    for c in info(d):
        if W & words(c['t'].replace('_', ' ')) and c['ll'] and km(c['ll'], p['ll']) <= 3: return pack(c, 'commons')
    return None

def by_near(p):
    if p['k'] not in ('sight', 'temple', 'view', 'nature', 'gem', 'night', 'exp'): return None
    d = cget({'action': 'query', 'generator': 'geosearch', 'ggscoord': f'{p["ll"][0]}|{p["ll"][1]}', 'ggsradius': 150, 'ggsnamespace': 6, 'ggslimit': 20,
              'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata', 'iiurlwidth': 800})
    c = [x for x in info(d) if x['ll']]
    c.sort(key=lambda x: (0 if words(p['n']) & words(x['t'].replace('_', ' ')) else 1, km(x['ll'], p['ll'])))
    return pack(c[0], 'near') if c else None

LIC = {'by': 'CC BY', 'by-sa': 'CC BY-SA', 'by-nc': 'CC BY-NC', 'by-nc-sa': 'CC BY-NC-SA', 'by-nd': 'CC BY-ND', 'by-nc-nd': 'CC BY-NC-ND', 'cc0': 'CC0', 'pdm': 'public domain'}
def flat(s): return re.sub(r'[^a-z]', '', s.lower())
def by_openverse(p, city):
    W = words(p['n'])
    if not W: return None
    q = urllib.parse.urlencode({'q': f'{re.sub(r"[(].*?[)]", "", p["n"]).strip()} {city}', 'page_size': 20, 'mature': 'false'})
    for i in range(4):
        try:
            time.sleep(2.5)
            with urllib.request.urlopen(urllib.request.Request('https://api.openverse.org/v1/images/?' + q, headers=UA), timeout=40) as r: d = json.load(r)
            break
        except Exception as e:
            print('  retry', e, flush=True); time.sleep(20 * (i + 1)); d = {}
    cw = flat(city)
    for c in d.get('results', []):
        text = (c.get('title') or '') + ' ' + ' '.join(t.get('name', '') for t in c.get('tags') or [])
        ft = flat(text)
        # every distinctive word of the name, and the city, must be there (tags run words together: "dadong")
        if not all(w in ft for w in W) or cw not in ft: continue
        if BAD.search(c.get('title') or '') or (c.get('width') or 0) and c['width'] < 800: continue
        u = c.get('url') or ''
        if not re.search(r'\.jpe?g$', u, re.I): continue
        u = re.sub(r'_[a-z]\.jpg$', '_z.jpg', u) if 'staticflickr' in u else u
        w, h = c.get('width') or 4, c.get('height') or 3
        by = ' · '.join(x for x in [(c.get('creator') or '')[:50], LIC.get(c.get('license'), '')] if x)
        return {'img': u, 'iw': 500, 'ih': round(500 * h / max(1, w)), 'by': by, 'how': 'openverse', 'src': c.get('foreign_landing_url', '')}
    return None

def main():
    g = json.load(open(GUIDE, encoding='utf-8'))
    have = json.load(open(OUT, encoding='utf-8')) if os.path.exists(OUT) else {}
    cities = {c['id']: c['n'] for c in g['cities']}
    again = '--again' in sys.argv
    todo = [p for p in g['places'] if not p.get('img') and (p['id'] not in have or again and not have[p['id']])]
    print(len(todo), 'places to look for', flush=True)
    for i, p in enumerate(todo, 1):
        city = cities.get(p['c'], '')
        r = by_openverse(p, city) if again else (by_wiki(p, city) or by_commons(p, city) or by_near(p) or by_openverse(p, city))
        have[p['id']] = r or {}
        print(f'  {i}/{len(todo)} {p["n"]}: {r["how"] if r else "none"}', flush=True)
        if i % 10 == 0: json.dump(have, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)
    json.dump(have, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)
    n = sum(1 for v in have.values() if v)
    print(n, 'of', len(have), 'found;', OUT)

if __name__ == '__main__': main()
