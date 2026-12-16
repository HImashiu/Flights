"""Small open-data lookups for the research agents. Prints JSON. No keys, generic User-Agent, polite pauses.

  python tools/research_tool.py commons "<words>" [lat lng km]     Commons photos (JPEG >= 800 px) with author, licence, page
  python tools/research_tool.py near <lat> <lng> [metres]          Commons photos taken near a point
  python tools/research_tool.py openverse "<words>"                 openly licensed photos (mostly Flickr) with licence
  python tools/research_tool.py wikidata "<name>" [lang]            Wikidata matches: labels en/zh/ja, coordinates, website, Commons category
  python tools/research_tool.py category "<Commons category>"       photos in a Commons category (the place's own gallery)
  python tools/research_tool.py osm "<name>, <city>"                OpenStreetMap geocode (Nominatim; at most one call a second)
  python tools/research_tool.py reverse <lat> <lng>                 what OpenStreetMap has at a point (to check an address against coordinates)
  python tools/research_tool.py links <lat> <lng> "<name>" [cn]     Google Maps link, and for China (cn) an Amap link in GCJ-02
  python tools/research_tool.py image <url>                         HTTP status, content type and pixel size of an image
  python tools/research_tool.py get <url>                           a page as plain text (first 6000 characters)
  python tools/research_tool.py fx <amount> <CNY|JPY>               approximate USD and COP at the rates of 16 Dec 2026
"""
import json, math, os, re, struct, sys, time, urllib.parse, urllib.request, html

UA = {'User-Agent': 'trip-planner-research/1.0 (personal trip planner)'}
COMMONS = 'https://commons.wikimedia.org/w/api.php'
BAD = re.compile(r'(map|logo|flag|icon|symbol|locator|plan|diagram|seal|coat[_ ]of|emblem|svg|sign[_ ]?board|ticket|screenshot)', re.I)
FX = {'date': '2026-12-16', 'USD': {'CNY': 6.7073, 'JPY': 161.876}, 'COP_per_USD': 3520.79}
LIC = {'by': 'CC BY', 'by-sa': 'CC BY-SA', 'cc0': 'CC0', 'pdm': 'public domain'}


def fetch(url, tries=5, raw=False):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                b = r.read()
                return b if raw else json.loads(b)
        except urllib.error.HTTPError as e:
            if e.code in (429, 503) and i < tries - 1: time.sleep(4 * (i + 1)); continue
            raise
        except Exception:
            if i == tries - 1: raise
            time.sleep(3 * (i + 1))


def cq(params):
    time.sleep(0.8)
    return fetch(COMMONS + '?' + urllib.parse.urlencode({'format': 'json', 'formatversion': 2, 'maxlag': 5, **params}))


def km(a, b): return math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 111 * math.cos(math.radians(a[0])))


def files(d, near=None):
    out = []
    for p in (d.get('query') or {}).get('pages', []):
        ii = (p.get('imageinfo') or [{}])[0]; t = p.get('title', '')
        if not ii.get('thumburl') or BAD.search(t) or not re.search(r'\.jpe?g$', t, re.I) or ii.get('width', 0) < 800: continue
        md = ii.get('extmetadata') or {}
        v = lambda k: re.sub('<[^>]+>', '', html.unescape((md.get(k) or {}).get('value', '') or '')).strip()
        lat, lon = v('GPSLatitude'), v('GPSLongitude')
        ll = [round(float(lat), 6), round(float(lon), 6)] if lat and lon else None
        u = re.sub(r'^https://thumb\.wikimedia\.org/', 'https://upload.wikimedia.org/', ii['thumburl'].split('?')[0])
        out.append({'file': t, 'url': u, 'width': ii['width'], 'height': ii['height'], 'source_page': ii.get('descriptionurl'),
                    'author': v('Artist')[:80], 'licence': v('LicenseShortName'), 'taken': v('DateTimeOriginal')[:10],
                    'description': v('ImageDescription')[:160], 'll': ll,
                    'km_from_point': round(km(ll, near), 2) if ll and near else None})
    return out


II = {'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata', 'iiurlwidth': 1280}


def commons(q, lat=None, lng=None, r=None):
    d = cq({'action': 'query', 'generator': 'search', 'gsrsearch': q + ' filetype:bitmap', 'gsrnamespace': 6, 'gsrlimit': 20, **II})
    near = [float(lat), float(lng)] if lat else None
    out = files(d, near)
    if near and r: out = [x for x in out if x['km_from_point'] is None or x['km_from_point'] <= float(r)]
    return out


def near(lat, lng, m=200):
    d = cq({'action': 'query', 'generator': 'geosearch', 'ggscoord': f'{lat}|{lng}', 'ggsradius': int(m), 'ggsnamespace': 6, 'ggslimit': 30, **II})
    out = files(d, [float(lat), float(lng)])
    return sorted(out, key=lambda x: x['km_from_point'] if x['km_from_point'] is not None else 9)


def category(c):
    c = c if c.startswith('Category:') else 'Category:' + c
    return files(cq({'action': 'query', 'generator': 'categorymembers', 'gcmtitle': c, 'gcmtype': 'file', 'gcmlimit': 40, **II}))


def openverse(q):
    time.sleep(2)
    d = fetch('https://api.openverse.org/v1/images/?' + urllib.parse.urlencode({'q': q, 'page_size': 20, 'mature': 'false', 'license_type': 'all'}))
    out = []
    for c in d.get('results', []):
        if (c.get('width') or 0) and c['width'] < 800: continue
        out.append({'title': c.get('title'), 'url': c.get('url'), 'width': c.get('width'), 'height': c.get('height'),
                    'source_page': c.get('foreign_landing_url'), 'author': (c.get('creator') or '')[:80],
                    'licence': (LIC.get(c.get('license')) or ('CC ' + (c.get('license') or '').upper())) + (' ' + c['license_version'] if c.get('license_version') else ''),
                    'tags': [t.get('name') for t in (c.get('tags') or [])][:12]})
    return out


def wikidata(name, lang='en'):
    s = fetch('https://www.wikidata.org/w/api.php?' + urllib.parse.urlencode({'action': 'wbsearchentities', 'search': name, 'language': lang, 'limit': 5, 'format': 'json'}))
    ids = [x['id'] for x in s.get('search', [])]
    if not ids: return []
    d = fetch('https://www.wikidata.org/w/api.php?' + urllib.parse.urlencode({'action': 'wbgetentities', 'ids': '|'.join(ids), 'props': 'labels|descriptions|claims|sitelinks', 'languages': 'en|zh|zh-hans|ja', 'format': 'json'}))
    out = []
    for i in ids:
        e = d['entities'].get(i) or {}
        cl = e.get('claims') or {}
        val = lambda p: ((cl.get(p) or [{}])[0].get('mainsnak') or {}).get('datavalue', {}).get('value')
        co = val('P625')
        lab = lambda l: (e.get('labels', {}).get(l) or {}).get('value')
        out.append({'id': i, 'en': lab('en'), 'zh': lab('zh-hans') or lab('zh'), 'ja': lab('ja'),
                    'description': (e.get('descriptions', {}).get('en') or {}).get('value'),
                    'll': [co['latitude'], co['longitude']] if isinstance(co, dict) else None,
                    'website': val('P856'), 'commons_category': val('P373'),
                    'image': val('P18'), 'enwiki': (e.get('sitelinks', {}).get('enwiki') or {}).get('title')})
    return out


def osm(q):
    lock = os.path.join(os.environ.get('TEMP', '/tmp'), 'nominatim.lock')
    while True:  # one call a second across all agents on this machine
        try:
            last = os.path.getmtime(lock)
        except OSError:
            last = 0
        if time.time() - last >= 1.2: break
        time.sleep(0.5)
    open(lock, 'w').close()
    d = fetch('https://nominatim.openstreetmap.org/search?' + urllib.parse.urlencode({'q': q, 'format': 'jsonv2', 'limit': 5, 'accept-language': 'en', 'addressdetails': 0}))
    return [{'name': x.get('display_name'), 'll': [round(float(x['lat']), 6), round(float(x['lon']), 6)], 'type': x.get('type'), 'osm': f"https://www.openstreetmap.org/{x['osm_type']}/{x['osm_id']}"} for x in d]


def reverse(lat, lng):
    lock = os.path.join(os.environ.get('TEMP', '/tmp'), 'nominatim.lock')
    while True:
        try:
            last = os.path.getmtime(lock)
        except OSError:
            last = 0
        if time.time() - last >= 1.2: break
        time.sleep(0.5)
    open(lock, 'w').close()
    d = fetch('https://nominatim.openstreetmap.org/reverse?' + urllib.parse.urlencode({'lat': lat, 'lon': lng, 'format': 'jsonv2', 'accept-language': 'en', 'zoom': 18}))
    return {'name': d.get('display_name'), 'type': d.get('type')}


def gcj(lat, lng):
    a, ee = 6378245.0, 0.00669342162296594323
    def tl(x, y):
        r = -100 + 2 * x + 3 * y + .2 * y * y + .1 * x * y + .2 * math.sqrt(abs(x))
        r += (20 * math.sin(6 * x * math.pi) + 20 * math.sin(2 * x * math.pi)) * 2 / 3
        r += (20 * math.sin(y * math.pi) + 40 * math.sin(y / 3 * math.pi)) * 2 / 3
        return r + (160 * math.sin(y / 12 * math.pi) + 320 * math.sin(y * math.pi / 30)) * 2 / 3
    def tg(x, y):
        r = 300 + x + 2 * y + .1 * x * x + .1 * x * y + .1 * math.sqrt(abs(x))
        r += (20 * math.sin(6 * x * math.pi) + 20 * math.sin(2 * x * math.pi)) * 2 / 3
        r += (20 * math.sin(x * math.pi) + 40 * math.sin(x / 3 * math.pi)) * 2 / 3
        return r + (150 * math.sin(x / 12 * math.pi) + 300 * math.sin(x / 30 * math.pi)) * 2 / 3
    dl, dg = tl(lng - 105, lat - 35), tg(lng - 105, lat - 35)
    rl = lat / 180 * math.pi; m = 1 - ee * math.sin(rl) ** 2; sm = math.sqrt(m)
    dl = dl * 180 / ((a * (1 - ee)) / (m * sm) * math.pi); dg = dg * 180 / (a / sm * math.cos(rl) * math.pi)
    return round(lat + dl, 6), round(lng + dg, 6)


def links(lat, lng, name, cn=None):
    lat, lng = float(lat), float(lng)
    out = {'google_maps_url': f'https://www.google.com/maps/search/?api=1&query={lat},{lng}'}
    if cn:
        glat, glng = gcj(lat, lng)
        out['amap_url'] = f'https://uri.amap.com/marker?position={glng},{glat}&name={urllib.parse.quote(name)}&coordinate=gaode&callnative=1'
        out['gcj02'] = [glat, glng]
    return out


def image(u):
    b = b''
    try:
        req = urllib.request.Request(u, headers={**UA, 'Range': 'bytes=0-65535'})
        with urllib.request.urlopen(req, timeout=40) as r:
            st, ct = r.status, r.headers.get('Content-Type', ''); b = r.read(65536)
    except urllib.error.HTTPError as e:
        return {'url': u, 'status': e.code}
    except Exception as e:
        return {'url': u, 'status': 0, 'error': str(e)[:120]}
    w = h = None
    if b[:8] == b'\x89PNG\r\n\x1a\n': w, h = struct.unpack('>II', b[16:24])
    elif b[:2] == b'\xff\xd8':
        i = 2
        while i < len(b) - 9:
            if b[i] != 0xFF: i += 1; continue
            mk = b[i + 1]
            if mk in (0xC0, 0xC1, 0xC2): h, w = struct.unpack('>HH', b[i + 5:i + 9]); break
            i += 2 + struct.unpack('>H', b[i + 2:i + 4])[0]
    elif b[:4] == b'RIFF' and b[8:12] == b'WEBP' and b[12:16] == b'VP8X': w = 1 + int.from_bytes(b[24:27], 'little'); h = 1 + int.from_bytes(b[27:30], 'little')
    return {'url': u, 'status': st, 'type': ct, 'width': w, 'height': h, 'is_image': ct.startswith('image/')}


def get(u):
    b = fetch(u, raw=True).decode('utf-8', 'replace')
    b = re.sub(r'(?s)<(script|style)[^>]*>.*?</\1>', ' ', b)
    return re.sub(r'\s+', ' ', html.unescape(re.sub('<[^>]+>', ' ', b)))[:6000]


def fx(amount, cur):
    usd = float(amount) / FX['USD'][cur]
    return {'usd': round(usd, 1), 'cop': round(usd * FX['COP_per_USD'], -2), 'fx_date': FX['date'],
            'rate': f"1 USD = {FX['USD'][cur]} {cur} = {FX['COP_per_USD']} COP"}


if __name__ == '__main__':
    if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
    cmd, *a = sys.argv[1:]
    f = {'commons': commons, 'near': near, 'openverse': openverse, 'wikidata': wikidata, 'category': category, 'osm': osm,
         'links': links, 'image': image, 'reverse': reverse, 'get': get, 'fx': fx}[cmd]
    try:
        r = f(*a)
    except Exception as e:
        r = {'error': f'{type(e).__name__}: {e}'[:300]}
    print(r if isinstance(r, str) else json.dumps(r, ensure_ascii=False, indent=1))
