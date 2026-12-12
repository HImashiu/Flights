# Builds data/explore.json: the best-known attractions of each trip country, with photos, ranked by how much people read about them.
# Source: English Wikipedia (lead photo, coordinates, one-line description, page views of the last 60 days, more photos from the article).
# Usage: python3 tools/explore.py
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
# regions: the place takes the name of the nearest of these
REGIONS = {'China': {'Beijing':(39.90,116.40),'Shanghai':(31.23,121.47),'Chengdu':(30.66,104.06),'Chongqing':(29.56,106.55),'Guangzhou':(23.13,113.26),"Xi'an":(34.26,108.94),
  'Guilin':(25.27,110.29),'Hangzhou':(30.27,120.15),'Suzhou':(31.30,120.58),'Zhangjiajie':(29.12,110.48),'Lhasa':(29.65,91.13),'Lijiang':(26.86,100.23),'Hong Kong':(22.30,114.17),
  'Dunhuang':(40.14,94.66),'Huangshan':(29.71,118.31),'Datong':(40.08,113.30),'Luoyang':(34.62,112.45),'Kunming':(25.04,102.71),'Jiuzhaigou':(33.26,103.92),'Taiyuan':(37.87,112.55),'Zhangye':(38.93,100.45),'Shenzhen':(22.54,114.06)},
 'Japan': {'Tokyo':(35.68,139.76),'Kyoto':(35.01,135.77),'Osaka':(34.69,135.50),'Nara':(34.68,135.80),'Hiroshima':(34.39,132.46),'Hakone':(35.23,139.11),'Mount Fuji':(35.36,138.73),
  'Kanazawa':(36.56,136.66),'Takayama':(36.14,137.25),'Nikko':(36.75,139.60),'Kamakura':(35.32,139.55),'Sapporo':(43.06,141.35),'Okinawa':(26.21,127.68),'Kobe':(34.69,135.20),
  'Himeji':(34.84,134.69),'Matsumoto':(36.24,137.97),'Nagano':(36.65,138.19),'Wakayama':(34.23,135.17),'Kagoshima':(31.60,130.56),'Ise':(34.49,136.71),'Toyama':(36.70,137.21),'Naoshima':(34.46,133.99)}}

def get(params):
    q = urllib.parse.urlencode({'format': 'json', 'formatversion': 2, 'maxlag': 5, **params}); err = None
    for i in range(7):
        try:
            time.sleep(.8)
            with urllib.request.urlopen(urllib.request.Request(API + '?' + q, headers=UA), timeout=40) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            err = e; time.sleep(int(e.headers.get('Retry-After') or 0) or 10 * (i + 1))
        except Exception as e:
            err = e; time.sleep(3 * (i + 1))
    raise err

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
        r['img'] = host(r['img']); r['g'] = [{**g, 'u': host(g['u'])} for g in r['g']]
        if not re.search(r'\.jpe?g', r['img'], re.I) and r['g']:
            g = r['g'].pop(0); r['img'], r['w'], r['h'] = g['u'], g['w'], g['h']
        r['img'] = host(r['img'], 500)  # the wall shows small photos; the detail asks for 960 px

def main():
    res = {'built': time.strftime('%Y-%m-%d'), 'countries': {}}
    for country, places in PLACES.items():
        kinds = {t: k for t, k in places}; rows = []
        titles = [t for t, _ in places]
        for i in range(0, len(titles), 20):
            base = {'action': 'query', 'titles': '|'.join(titles[i:i + 20]), 'redirects': 1, 'prop': 'pageimages|coordinates|description|pageviews|info',
                    'pithumbsize': 640, 'pilicense': 'any', 'inprop': 'url', 'pilimit': 50, 'colimit': 50}
            q = {'pages': [], 'redirects': [], 'normalized': []}; byid = {}; cont = {}
            while True:  # the API answers in parts: merge every part into one page each
                d = get({**base, **cont}); dq = d.get('query') or {}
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
            q['pages'] = list(byid.values())
            back = {}
            for r in q.get('redirects', []) + q.get('normalized', []): back[r['to']] = back.get(r['from'], r['from'])
            for p in q.get('pages', []):
                if p.get('missing'): print('missing', p.get('title')); continue
                src = back.get(p['title'], p['title'])
                th = p.get('thumbnail'); co = (p.get('coordinates') or [None])[0]
                if not th or not co: print('no photo/coords', p['title']); continue
                views = sum(v or 0 for v in (p.get('pageviews') or {}).values())
                rows.append({'t': p['title'], 'k': kinds.get(src, kinds.get(p['title'], 'city')), 'd': (p.get('description') or '')[:90],
                             'lat': round(co['lat'], 4), 'lon': round(co['lon'], 4), 'img': th['source'], 'w': th['width'], 'h': th['height'],
                             'v': views, 'url': p.get('fullurl'), 'r': near(co['lat'], co['lon'], REGIONS[country])})
        rows.sort(key=lambda r: -r['v'])
        for r in rows:
            r['g'] = gallery(r['t'], r['img'])
        fix(rows)
        res['countries'][country] = rows
        print(country, len(rows), 'places; top:', ', '.join(r['t'] for r in rows[:10]))
    os.makedirs(os.path.join(here, 'src'), exist_ok=True)
    json.dump(res, open(os.path.join(here, 'src', 'explore.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('src/explore.json', os.path.getsize(os.path.join(here, 'src', 'explore.json')), 'bytes')

main()
