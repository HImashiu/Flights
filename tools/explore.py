# Builds data/explore.json: the best-known attractions of each trip country, with photos, ranked by how much people read about them.
# Source: English Wikipedia (lead photo, coordinates, one-line description, page views of the last 60 days, more photos from the article).
# Usage: python3 tools/explore.py, then python3 tools/discover.py (adds cover photos, local interest, lenses, trend, prices, videos)
import json, os, re, time, urllib.parse, urllib.request, urllib.error

here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = 'https://en.wikipedia.org/w/api.php'
UA = {'User-Agent': 'trip-planner-explore/1.0 (personal trip planner)'}

# kind: temple (temples, palaces, shrines, historic), nature, city (streets, districts, skylines), museum, food (markets, food streets), modern
PLACES = {
 'China': [
  ('Forbidden City','temple'),('Great Wall of China','temple'),('Mutianyu','temple'),('Temple of Heaven','temple'),('Summer Palace','temple'),
  ('Terracotta Army','museum'),('The Bund','city'),('Shanghai Tower','modern'),('Oriental Pearl Tower','modern'),('Yu Garden','temple'),
  ('Zhangjiajie National Forest Park','nature'),('Li River','nature'),('Jiuzhaigou','nature'),('Huangshan','nature'),('West Lake','nature'),
  ('Potala Palace','temple'),('Mogao Caves','temple'),('Leshan Giant Buddha','temple'),('Chengdu Research Base of Giant Panda Breeding','nature'),('Mount Emei','nature'),
  ('Tiananmen Square','city'),('Ming tombs','temple'),('Lama Temple','temple'),('Beihai Park','nature'),('Old Summer Palace','temple'),
  ('Canton Tower','modern'),('Shamian Island','city'),('Hongyadong','city'),('Wulong Karst','nature'),('Ciqikou','city'),
  ('Classical Gardens of Suzhou','temple'),('Zhouzhuang','city'),('Lijiang','city'),('Fenghuang County','city'),('Longji Rice Terraces','nature'),
  ('Yungang Grottoes','temple'),('Longmen Grottoes','temple'),('Shaolin Monastery','temple'),('Mount Tai','nature'),('Pingyao','city'),
  ('Xi\'an City Wall','temple'),('Giant Wild Goose Pagoda','temple'),('Jade Dragon Snow Mountain','nature'),('Tiger Leaping Gorge','nature'),('Hukou Waterfall','nature'),
  ('Shanghai Museum','museum'),('National Museum of China','museum'),('Nanjing Road','city'),('Wangfujing','food'),
  ('Jinli','food'),('Kuanzhai Alley','city'),('Wuzhen','city'),('Hong Kong Disneyland','modern'),('Victoria Peak','nature'),
  ('Rainbow Mountains','nature'),('Yuanyang Rice Terraces','nature'),('Detian – Ban Gioc Falls','nature'),('Beijing National Stadium','modern'),('Tianzifang','city')],
 'Japan': [
  ('Mount Fuji','nature'),('Fushimi Inari-taisha','temple'),('Kinkaku-ji','temple'),('Kiyomizu-dera','temple'),('Sensō-ji','temple'),
  ('Shibuya Crossing','city'),('Tokyo Skytree','modern'),('Tokyo Tower','modern'),('Meiji Shrine','temple'),('Himeji Castle','temple'),
  ('Itsukushima Shrine','temple'),('Hiroshima Peace Memorial','museum'),('Nara Park','nature'),('Tōdai-ji','temple'),('Arashiyama','nature'),
  ('Osaka Castle','temple'),('Dōtonbori','food'),('Gion','city'),('Ginkaku-ji','temple'),('Nijō Castle','temple'),
  ('Shinjuku Gyoen','nature'),('Ueno Park','nature'),('Akihabara','city'),('Harajuku','city'),('Ginza','city'),
  ('Tsukiji fish market','food'),('Nishiki Market','food'),('Kuromon Ichiba Market','food'),('Shirakawa-gō','city'),('Kenroku-en','nature'),
  ('Nikkō Tōshō-gū','temple'),('Hakone','nature'),('Lake Kawaguchi','nature'),('Arakurayama Sengen Park','temple'),('Kamakura','city'),
  ('Kōtoku-in','temple'),('Takayama, Gifu','city'),('Matsumoto Castle','temple'),('Jigokudani Monkey Park','nature'),('Mount Koya','temple'),
  ('Kumano Kodō','nature'),('Yakushima','nature'),('Shuri Castle','temple'),('Odaiba','modern'),('Tokyo Disneyland','modern'),
  ('Universal Studios Japan','modern'),('Tokyo National Museum','museum'),('Ghibli Museum','museum'),('Roppongi Hills','modern'),('Kyoto Imperial Palace','temple'),
  ('Ryōan-ji','temple'),('Sanjūsangen-dō','temple'),('Philosopher\'s Walk','nature'),('Kobe','city'),('Hokkaido Shrine','temple'),
  ('Sapporo Snow Festival','city'),('Naoshima, Kagawa','museum'),('Ise Grand Shrine','temple'),('Kurobe Dam','nature'),('Shinkyō','temple')],
}
# more places from Wikipedia categories around the cities people go to: kind '' means guess it from the name and description
CATS = {
 'China': [('Restaurants in Shanghai', 'food'), ('Restaurants in Beijing', 'food'), ('Restaurants in Guangzhou', 'food'), ('Restaurants in China', 'food'), ('Hutongs', 'city'),
  ('Shopping malls in Shanghai', 'shop'), ('Shopping malls in Beijing', 'shop'), ('Shopping malls in Guangzhou', 'shop'), ('Shopping malls in Shenzhen', 'shop'), ('Shopping districts and streets in China', 'shop'),
  ('Parks in Shanghai', 'nature'), ('Parks in Beijing', 'nature'), ('Parks in Guangzhou', 'nature'), ('Classical Chinese gardens', 'nature'),
  ('Buddhist temples in Beijing', 'temple'), ('Buddhist temples in Shanghai', 'temple'), ('Buddhist temples in Chengdu', 'temple'), ('Museums in Beijing', 'museum'), ('Museums in Shanghai', 'museum'),
  ('Tourist attractions in Beijing', ''), ('Tourist attractions in Shanghai', ''), ('Tourist attractions in Guangzhou', ''), ('Tourist attractions in Chengdu', ''), ('Tourist attractions in Chongqing', ''),
  ('Tourist attractions in Hangzhou', ''), ("Tourist attractions in Xi'an", ''), ('Tourist attractions in Shenzhen', '')],
 'Japan': [('Restaurants in Tokyo', 'food'), ('Restaurants in Osaka', 'food'), ('Restaurants in Kyoto', 'food'), ('Retail markets in Japan', 'food'),
  ('Shopping malls in Tokyo', 'shop'), ('Shopping malls in Osaka', 'shop'), ('Shopping districts and streets in Japan', 'shop'), ('Department stores of Japan', 'shop'),
  ('Parks and gardens in Tokyo', 'nature'), ('Parks and gardens in Kyoto', 'nature'), ('Gardens in Japan', 'nature'), ('Waterfalls of Japan', 'nature'), ('Hot springs of Japan', 'nature'),
  ('Buddhist temples in Kyoto', 'temple'), ('Buddhist temples in Tokyo', 'temple'), ('Shinto shrines in Kyoto', 'temple'), ('Shinto shrines in Tokyo', 'temple'), ('Buddhist temples in Nara Prefecture', 'temple'),
  ('Museums in Tokyo', 'museum'), ('Neighborhoods of Tokyo', 'city'),
  ('Tourist attractions in Tokyo', ''), ('Tourist attractions in Osaka', ''), ('Tourist attractions in Kyoto', ''), ('Tourist attractions in Hiroshima', ''), ('Tourist attractions in Kobe', ''), ('Tourist attractions in Yokohama', '')]}
# picked by hand: food streets, markets, shopping, and quieter places worth the trip (g: hidden gem)
MORE = {
 'China': [(t, 'food', 0) for t in ('Donghuamen Night Market', 'Guijie', 'Nanluoguxiang', 'Qianmen Street', 'Huanghe Road', 'Qibao', 'Shangxiajiu Pedestrian Street', 'Chunxi Road', 'Muslim Quarter (Xi\'an)', 'Hefang Street', 'Quanjude', 'Yunnan Road (Shanghai)', 'Wenmiao Snack Street')] +
  [(t, 'shop', 0) for t in ('Sanlitun', 'Xintiandi', 'Shanghai IFC', 'Grand Gateway 66', 'Plaza 66', 'Taikoo Hui', 'Huaqiangbei', 'Dongmen, Shenzhen', 'Beijing Road (Guangzhou)', 'Silk Street', 'Panjiayuan', 'Huaihai Road', 'Taikoo Li Sanlitun', 'IFS Chengdu', 'Jiefangbei')] +
  [(t, k, 1) for t, k in (('Jingshan Park', 'nature'), ('Fragrant Hills', 'nature'), ('Zhujiajiao', 'city'), ('Sheshan', 'nature'), ('Baiyun Mountain', 'nature'), ('Yuexiu Park', 'nature'), ('Qingcheng Mountain', 'nature'),
    ('Dujiangyan Irrigation System', 'nature'), ('Wenshu Monastery', 'temple'), ('Jing\'an Temple', 'temple'), ('Longhua Temple', 'temple'), ('Tanzhe Temple', 'temple'), ('Jiaoshan Great Wall', 'temple'), ('Gubeikou', 'temple'),
    ('Huangshan', 'nature'), ('Moganshan', 'nature'), ('Xitang', 'city'), ('Chen Clan Ancestral Hall', 'temple'), ('Liurong Temple', 'temple'), ('Dazu Rock Carvings', 'temple'), ('Ciqikou', 'city'), ('Shanghai Botanical Garden', 'nature'), ('Fuxing Park', 'nature'), ('M50 Creative Park', 'city'), ('798 Art Zone', 'city'))],
 'Japan': [(t, 'food', 0) for t in ('Omoide Yokochō', 'Golden Gai', 'Ameya-Yokochō', 'Tsukiji Outer Market', 'Toyosu Market', 'Kappabashi-dōgu Street', 'Shin-Yokohama Rāmen Museum', 'Yokohama Chinatown', 'Shinsekai', 'Hōzen-ji', 'Ponto-chō', 'Sukiyabashi Jiro', 'Kuromon Market', 'Ōmichō Market', 'Kobe Chinatown')] +
  [(t, 'shop', 0) for t in ('Takeshita Street', 'Omotesandō', 'Nakano Broadway', 'Shinsaibashi', 'Den Den Town', 'Tenjinbashisuji Shopping Street', 'Shibuya 109', 'Isetan', 'Ginza Six', 'Mitsukoshi', 'Shimokitazawa', 'Kichijōji', 'Shin-Kyōgoku', 'Teramachi Street', 'Amerika-mura', 'Tokyo Midtown')] +
  [(t, k, 1) for t, k in (('Gōtoku-ji', 'temple'), ('Yanaka, Tokyo', 'city'), ('Todoroki Valley', 'nature'), ('Rikugi-en', 'nature'), ('Kiyosumi Garden', 'nature'), ('Kyū-Furukawa Gardens', 'nature'), ('Hōkoku-ji', 'temple'),
    ('Daigo-ji', 'temple'), ('Ōhara, Kyoto', 'nature'), ('Kurama-dera', 'temple'), ('Kifune Shrine', 'temple'), ('Otagi Nenbutsu-ji', 'temple'), ('Giō-ji', 'temple'), ('Tōfuku-ji', 'temple'), ('Minoo Park', 'nature'),
    ('Nunobiki Falls', 'nature'), ('Sankei-en', 'nature'), ('Kōtoku-in', 'temple'), ('Hasedera (Kamakura)', 'temple'), ('Enoshima', 'nature'), ('Okunoin', 'temple'), ('Uji, Kyoto', 'city'), ('Byōdō-in', 'temple'), ('Ine, Kyoto', 'city'), ('Kurashiki', 'city'), ('Nezu Shrine', 'temple'), ('Inokashira Park', 'nature'), ('Takao (Tokyo)', 'nature'), ('Mount Takao', 'nature'), ('Shōren-in', 'temple'))]}

KW = [('food', r'restaurant|market|food|noodle|ramen|sushi|dumpling|snack|tea ?house|izakaya|eatery|cuisine|yokocho'),
      ('shop', r'shopping|mall|department store|plaza|arcade|outlet|shotengai|shopping street|retail'),
      ('temple', r'temple|shrine|pagoda|palace|castle|tomb|mausoleum|monastery|cathedral|church|mosque|gate|grotto|buddha'),
      ('museum', r'museum|gallery|exhibition|aquarium|zoo|memorial'),
      ('nature', r'park|garden|mountain|mount |lake|river|waterfall|falls|island|gorge|forest|valley|beach|hot spring|onsen|bamboo|canal|hill'),
      ('modern', r'tower|stadium|skyscraper|building|bridge|theme park|observation|arena|centre|center')]
def guess(t, d, k):
    if k: return k
    s = (t + ' ' + d).lower()
    for kind, rx in KW:
        if re.search(rx, s): return kind
    return 'city'

# regions: the place takes the name of the nearest of these
REGIONS = {'China': {'Beijing':(39.90,116.40),'Shanghai':(31.23,121.47),'Chengdu':(30.66,104.06),'Chongqing':(29.56,106.55),'Guangzhou':(23.13,113.26),"Xi'an":(34.26,108.94),
  'Guilin':(25.27,110.29),'Hangzhou':(30.27,120.15),'Suzhou':(31.30,120.58),'Zhangjiajie':(29.12,110.48),'Lhasa':(29.65,91.13),'Lijiang':(26.86,100.23),'Hong Kong':(22.30,114.17),
  'Dunhuang':(40.14,94.66),'Huangshan':(29.71,118.31),'Datong':(40.08,113.30),'Luoyang':(34.62,112.45),'Kunming':(25.04,102.71),'Jiuzhaigou':(33.26,103.92),'Taiyuan':(37.87,112.55),'Zhangye':(38.93,100.45),'Shenzhen':(22.54,114.06)},
 'Japan': {'Tokyo':(35.68,139.76),'Kyoto':(35.01,135.77),'Osaka':(34.69,135.50),'Nara':(34.68,135.80),'Hiroshima':(34.39,132.46),'Hakone':(35.23,139.11),'Mount Fuji':(35.36,138.73),
  'Kanazawa':(36.56,136.66),'Takayama':(36.14,137.25),'Nikko':(36.75,139.60),'Kamakura':(35.32,139.55),'Sapporo':(43.06,141.35),'Okinawa':(26.21,127.68),'Kobe':(34.69,135.20),
  'Himeji':(34.84,134.69),'Matsumoto':(36.24,137.97),'Nagano':(36.65,138.19),'Wakayama':(34.23,135.17),'Kagoshima':(31.60,130.56),'Ise':(34.49,136.71),'Toyama':(36.70,137.21),'Naoshima':(34.46,133.99),'Yokohama':(35.44,139.64),'Nagoya':(35.18,136.91),'Fukuoka':(33.59,130.40)}}

MAIN = {'China': ['Beijing', 'Shanghai', 'Guangzhou', 'Shenzhen', 'Chengdu', 'Chongqing', "Xi'an", 'Hangzhou', 'Guilin', 'Suzhou', 'Hong Kong'],
        'Japan': ['Tokyo', 'Osaka', 'Kyoto', 'Nara', 'Kobe', 'Hiroshima', 'Yokohama', 'Kamakura', 'Hakone', 'Nagoya', 'Fukuoka', 'Kanazawa', 'Nikko']}
def kmto(lat, lon, c):
    import math
    a, b = c; return math.hypot((a - lat) * 111, (b - lon) * 111 * math.cos(math.radians(lat)))

CACHE = os.environ.get('EXPLORE_CACHE')  # a folder: answers kept there are not asked for again
def get(params):
    q = urllib.parse.urlencode({'format': 'json', 'formatversion': 2, 'maxlag': 5, **params}); err = None
    if CACHE:
        import hashlib; f = os.path.join(CACHE, hashlib.sha1(q.encode()).hexdigest() + '.json')
        if os.path.exists(f): return json.load(open(f))
        os.makedirs(CACHE, exist_ok=True); d = get.__wrapped__(q); json.dump(d, open(f, 'w')); return d
    return get.__wrapped__(q)
def _get(q):
    err = None
    for i in range(30):
        try:
            time.sleep(1.2)
            with urllib.request.urlopen(urllib.request.Request(API + '?' + q, headers=UA), timeout=40) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            err = e; w = int(e.headers.get('Retry-After') or 0) or min(60, 10 * (i + 1)); print('  wait', w, 's (', e.code, ')', flush=True); time.sleep(w + 2)
        except Exception as e:
            err = e; time.sleep(3 * (i + 1))
    raise err
get.__wrapped__ = _get

def near(lat, lon, regs):
    import math
    return min(regs, key=lambda k: (regs[k][0] - lat) ** 2 + ((regs[k][1] - lon) * math.cos(math.radians(lat))) ** 2)

BAD = re.compile(r'(map|logo|flag|icon|symbol|location|plan|diagram|seal|coat[_ ]of|locator|emblem|commons-|wiki|stub|svg|edit-clear|question_book|ambox|padlock|portal)', re.I)

def gallery(title, lead):
    try:
        d = get({'action': 'query', 'generator': 'images', 'titles': title, 'gimlimit': 40, 'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata', 'iiurlwidth': 800})
    except Exception: return []
    out = []
    for p in (d.get('query') or {}).get('pages', []):
        ii = (p.get('imageinfo') or [{}])[0]; t = p.get('title', '')
        if not ii.get('thumburl') or BAD.search(t) or not re.search(r'\.(jpe?g)$', t, re.I): continue
        if ii.get('width', 0) < 700 or ii.get('height', 0) < 450: continue
        md = ii.get('extmetadata') or {}
        cred = re.sub('<[^>]+>', '', (md.get('Artist') or {}).get('value', '')).strip()[:60]
        out.append({'u': ii['thumburl'], 'w': ii.get('thumbwidth'), 'h': ii.get('thumbheight'), 'by': cred})
    lead_name = (lead or '').split('/')[-1].split('px-')[-1]
    out = [g for g in out if lead_name not in g['u']]
    return out[:8]

# a logo or drawing as the lead picture (Disneyland, Universal…): the article's first real photo takes its place
def host(u, w=None):
    u = re.sub(r'^https://thumb\.wikimedia\.org/', 'https://upload.wikimedia.org/', u.split('?')[0])
    return re.sub(r'/\d+px-', f'/{w}px-', u) if w else u

def fix(rows):
    for r in rows:
        r['img'] = host(r['img'])
        if r['g'] is None: r['img'] = host(r['img'], 500); continue  # more photos are asked for when the place opens
        r['g'] = [{**g, 'u': host(g['u'])} for g in r['g']]
        if not re.search(r'\.jpe?g', r['img'], re.I) and r['g']:
            g = r['g'].pop(0); r['img'], r['w'], r['h'] = g['u'], g['w'], g['h']
        r['img'] = host(r['img'], 500)  # the wall shows small photos; the detail asks for 960 px

def facts(titles, kinds, country, cat=None):
    """lead photo, coordinates, description and 60-day views for each title (or for every page of a category); kinds maps a title to its kind"""
    rows = []
    for i in (range(0, len(titles), 20) if cat is None else [0]):
        base = {'action': 'query', 'redirects': 1, 'prop': 'pageimages|coordinates|description|pageviews|info',
                'pithumbsize': 640, 'pilicense': 'any', 'inprop': 'url', 'pilimit': 50, 'colimit': 50}
        base.update({'titles': '|'.join(titles[i:i + 20])} if cat is None else {'generator': 'categorymembers', 'gcmtitle': 'Category:' + cat, 'gcmnamespace': 0, 'gcmtype': 'page', 'gcmlimit': 50})
        q = {'pages': [], 'redirects': [], 'normalized': []}; byid = {}; cont = {}
        while True:  # the API answers in parts: merge every part into one page each
            try: d = get({**base, **cont})
            except Exception as e: print('  failed', cat or titles[i], e); break
            dq = d.get('query') or {}
            for k in ('redirects', 'normalized'):
                if not cont: q[k] += dq.get(k, [])
            for p in dq.get('pages', []):
                key = p.get('pageid') or p.get('title')
                if key in byid:
                    for k, v in p.items():
                        if k == 'pageviews' and v: byid[key].setdefault('pageviews', {}).update({a: b for a, b in v.items() if b is not None})
                        elif v and not byid[key].get(k): byid[key][k] = v
                else: byid[key] = p
            if 'continue' not in d: break
            cont = d['continue']
        back = {}
        for r in q.get('redirects', []) + q.get('normalized', []): back[r['to']] = back.get(r['from'], r['from'])
        for p in byid.values():
            if p.get('missing'): continue
            src = back.get(p['title'], p['title'])
            th = p.get('thumbnail'); co = (p.get('coordinates') or [None])[0]
            if not th or not co: continue
            views = sum(v or 0 for v in (p.get('pageviews') or {}).values())
            if p['title'].startswith('List of'): continue
            rows.append({'t': p['title'], 'src': src, 'k': kinds.get(src, kinds.get(p['title'], '')) if cat is None else kinds, 'd': (p.get('description') or '')[:90],
                         'lat': round(co['lat'], 4), 'lon': round(co['lon'], 4), 'img': th['source'], 'w': th['width'], 'h': th['height'],
                         'v': views, 'url': p.get('fullurl'), 'r': near(co['lat'], co['lon'], REGIONS[country])})
        print('  facts', cat or min(i + 20, len(titles)), len(rows), flush=True)
    return rows

def members(cat):
    out, cont = [], {}
    while True:
        try: d = get({'action': 'query', 'list': 'categorymembers', 'cmtitle': 'Category:' + cat, 'cmnamespace': 0, 'cmtype': 'page', 'cmlimit': 500, **cont})
        except Exception as e: print('  category failed', cat, e); return out
        out += [m['title'] for m in (d.get('query') or {}).get('categorymembers', [])]
        if 'continue' not in d: return out
        cont = d['continue']

def main():
    res = {'built': time.strftime('%Y-%m-%d'), 'countries': {}}
    for country, places in PLACES.items():
        kinds = {t: k for t, k in places}
        rows = facts([t for t, _ in places], kinds, country)
        for r in rows: r['k'] = r['k'] or 'city'
        rows.sort(key=lambda r: -r['v'])
        try: old = {r['t']: r['g'] for r in json.load(open(os.path.join(here, 'src', 'explore.json')))['countries'][country] if r.get('g')}
        except Exception: old = {}
        for r in rows: r['g'] = old[r['t']] if r['t'] in old else gallery(r['t'], r['img'])
        have = {r['t'] for r in rows} | {r['src'] for r in rows}
        # more: restaurants, shopping, parks, temples… from categories, close to the cities people go to
        extra = []
        for cat, k in CATS[country]: extra += facts([], k, country, cat)
        mk = {t: (k, g) for t, k, g in MORE[country] if t not in have}
        picked = facts(list(mk), {t: k for t, (k, g) in mk.items()}, country)
        for r in picked:
            k, g = mk.get(r['src'], mk.get(r['t'], ('city', 0))); r['k'] = k; r['pick'] = 1
            if g: r['x'] = 1
        extra = picked + extra
        main_c = [REGIONS[country][c] for c in MAIN[country]]
        seen = set(have); more = []
        for r in sorted(extra, key=lambda r: -r['v']):
            if r['t'] in seen: continue
            if not r.get('pick'):
                if not re.search(r'\.jpe?g', r['img'], re.I) or r['v'] < 500: continue
                r['k'] = guess(r['t'], r['d'], r['k'])
                if min(kmto(r['lat'], r['lon'], c) for c in main_c) > (120 if r['k'] == 'nature' else 45): continue
            seen.add(r['t']); more.append(r)
        more = [r for r in more if r.get('pick')] + [r for r in more if not r.get('pick')][:300]
        # hidden gems: well-photographed sights near the cities that few people read about
        vs = sorted(r['v'] for r in rows + more); cut = vs[len(vs) // 2]
        for r in more:
            if not r.get('x') and r['k'] in ('temple', 'nature', 'city', 'museum') and 1000 <= r['v'] <= cut: r['x'] = 1
        allr = rows + more
        allr.sort(key=lambda r: -r['v'])
        for r in allr: r.setdefault('g', None); r.pop('src', None); r.pop('pick', None)
        fix(allr)
        res['countries'][country] = allr
        from collections import Counter
        print(country, len(allr), 'places', dict(Counter(r['k'] for r in allr)), 'gems', sum(1 for r in allr if r.get('x')), flush=True)
    os.makedirs(os.path.join(here, 'src'), exist_ok=True)
    json.dump(res, open(os.path.join(here, 'src', 'explore.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('src/explore.json', os.path.getsize(os.path.join(here, 'src', 'explore.json')), 'bytes')

if __name__ == "__main__": main()
