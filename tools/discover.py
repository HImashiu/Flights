# Adds discovery fields to src/explore.json (made by tools/explore.py), so Explore can surface more than the places English readers know.
# Only adds fields; every field explore.py writes stays as it is. Per place:
#   cov, cw, ch   best cover photo (landscape, large, not a map/plaque/logo, July-ish preferred) from the article's photos and the lead photo
#   g[i].jul      true on gallery photos taken June-August (Commons DateTimeOriginal)
#   vz, vj        Chinese / Japanese Wikipedia views, last 60 days (null: no article in that language)
#   loc           local interest: zh (China) or ja (Japan) views / English views, same 60 days (null when unknown)
#   lens          what the place is good for: its kind plus arch, view, night, market, odd (Wikidata P31 and the description)
#   arch_by       architect (Wikidata P84), only when known
#   tr            trend: en+zh+ja views of the last 60 days / the same 60 days a year earlier (null when unknown)
#   p, pcur       adult entry price and its currency (tools/explore/prices.txt, checked by hand); null when unknown
#   ptier         0 free, 1 cheap, 2 mid, 3 pricey (from the price, else from the guide's ¥ tier); null when unknown
#   yt            up to 3 YouTube video ids (SerpApi, needs SERPAPI_KEY; skipped without it). Kept from the last run.
# HTTP answers are kept in tools/.cache/ (not in git). Wikimedia is asked politely: one Action API call at a time, a few REST calls at once.
# Usage: python3 tools/discover.py        (env: SERPAPI_KEY, EXPLORE_YT_MAX=60, EXPLORE_PREV=<older explore.json to keep yt from>)
import json, os, re, sys, time, math, hashlib, threading, unicodedata, datetime
import urllib.parse, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor

here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(here, 'tools', '.cache')
UA = 'trip-planner-explore/1.1 (personal trip planner; https://github.com/HImashiu/Flights)'
EN = 'https://en.wikipedia.org/w/api.php'
WD = 'https://www.wikidata.org/w/api.php'
PV = 'https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/{p}.wikipedia/all-access/user/{t}/daily/{a}/{b}'
LANG = {'China': 'zh', 'Japan': 'ja'}

# ---------- polite cached HTTP ----------
_locks = {}; _last = {}; _glock = threading.Lock()
GAP = {'en.wikipedia.org': 0.4, 'www.wikidata.org': 0.4, 'wikimedia.org': 0.05, 'serpapi.com': 1.0}
def fetch(url, cache=True):
    """JSON from url, or None for a 404; kept in tools/.cache"""
    f = os.path.join(CACHE, hashlib.sha1(url.encode()).hexdigest() + '.json')
    if cache and os.path.exists(f):
        with open(f, encoding='utf-8') as fh: return json.load(fh)
    hostn = urllib.parse.urlparse(url).netloc
    with _glock: lock = _locks.setdefault(hostn, threading.Lock())
    err = None
    for i in range(8):
        with lock:  # spacing between calls to one host
            w = _last.get(hostn, 0) + GAP.get(hostn, 0.5) - time.time()
            if w > 0: time.sleep(w)
            _last[hostn] = time.time()
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'application/json'}), timeout=40) as r:
                d = json.load(r)
            if isinstance(d, dict) and (d.get('error') or {}).get('code') == 'maxlag':
                time.sleep(5 * (i + 1)); continue
            break
        except urllib.error.HTTPError as e:
            if e.code == 404: d = None; break
            err = e; w = int(e.headers.get('Retry-After') or 0) or min(60, 5 * (i + 1)); print('  wait', w, 's (', e.code, hostn, ')', flush=True); time.sleep(w)
        except Exception as e:
            err = e; time.sleep(3 * (i + 1))
    else:
        raise err or RuntimeError('failed ' + url)
    if cache:
        os.makedirs(CACHE, exist_ok=True)
        with open(f, 'w', encoding='utf-8') as fh: json.dump(d, fh)
    return d

def api(base, **params):
    q = {'format': 'json', 'formatversion': 2, 'maxlag': 5, **params}
    return fetch(base + '?' + urllib.parse.urlencode(q))

def chunks(xs, n):
    for i in range(0, len(xs), n): yield xs[i:i + n]

# ---------- Wikidata: item ids, P31, P84, zh/ja titles ----------
def wikidata(titles):
    qid = {}
    for part in chunks(titles, 50):
        d = api(EN, action='query', titles='|'.join(part), prop='pageprops', ppprop='wikibase_item', redirects=1)
        q = d.get('query') or {}; back = {}
        for r in q.get('normalized', []) + q.get('redirects', []): back[r['to']] = back.get(r['from'], r['from'])
        for p in q.get('pages', []):
            item = (p.get('pageprops') or {}).get('wikibase_item')
            if item: qid[back.get(p['title'], p['title'])] = item
    ents = {}
    for part in chunks(sorted(set(qid.values())), 50):
        d = api(WD, action='wbgetentities', ids='|'.join(part), props='claims|sitelinks', sitefilter='zhwiki|jawiki')
        ents.update(d.get('entities') or {})
    def vals(e, prop):
        return [c['mainsnak']['datavalue']['value']['id'] for c in (e.get('claims') or {}).get(prop, [])
                if c.get('mainsnak', {}).get('datavalue', {}).get('value', {}).get('id')]
    need = set()
    for e in ents.values(): need.update(vals(e, 'P31')); need.update(vals(e, 'P84'))
    labels = {}
    for part in chunks(sorted(need), 50):
        d = api(WD, action='wbgetentities', ids='|'.join(part), props='labels', languages='en')
        for k, e in (d.get('entities') or {}).items():
            labels[k] = ((e.get('labels') or {}).get('en') or {}).get('value', '')
    out = {}
    for t, q in qid.items():
        e = ents.get(q) or {}; sl = e.get('sitelinks') or {}
        out[t] = {'qid': q, 'p31': [labels.get(x, '') for x in vals(e, 'P31')], 'arch': [labels[x] for x in vals(e, 'P84') if labels.get(x)],
                  'zh': (sl.get('zhwiki') or {}).get('title'), 'ja': (sl.get('jawiki') or {}).get('title')}
    return out

# ---------- page views: last 60 days and the same days a year earlier ----------
END = datetime.date.today() - datetime.timedelta(days=1)
NOW0 = END - datetime.timedelta(days=59)
OLD1, OLD0 = END - datetime.timedelta(days=365), NOW0 - datetime.timedelta(days=365)
def views(proj, title):
    """(last 60 days, same 60 days a year earlier or None when the article had no data back then); None when no data at all"""
    t = urllib.parse.quote(title.replace(' ', '_'), safe='')
    d = fetch(PV.format(p=proj, t=t, a=OLD0.strftime('%Y%m%d00'), b=END.strftime('%Y%m%d00')))
    if not d or not d.get('items'): return None
    now = old = 0; seen_old = False
    for it in d['items']:
        day = datetime.date(int(it['timestamp'][:4]), int(it['timestamp'][4:6]), int(it['timestamp'][6:8]))
        if NOW0 <= day <= END: now += it['views']
        elif OLD0 <= day <= OLD1: old += it['views']; seen_old = True
    return now, (old if seen_old else None)

# ---------- photos ----------
NOTPHOTO = re.compile(r'(map|plaque|logo|diagram|sign|flag|coat[_ ]of|plan\b|plan[_ .]|seal|emblem|locator|location|icon|symbol|chart|board|notice|ticket|drawing|sketch|scheme|model|panel)', re.I)
MONTHS = {m: i for i, m in enumerate(['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], 1)}
def month(s):
    s = re.sub('<[^>]+>', ' ', s or '')
    m = re.search(r'\b(1[89]\d\d|20\d\d)[-:/.](\d\d)[-:/.]\d\d', s)
    if m: return int(m.group(2))
    m = re.search(r'\b(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?\s+(1[89]\d\d|20\d\d)', s) or re.search(r'\b([A-Za-z]{3})[a-z]*\.?\s+\d{1,2},?\s+(1[89]\d\d|20\d\d)', s)
    if m:
        for g in m.groups():
            if g and g[:3].lower() in MONTHS: return MONTHS[g[:3].lower()]
    return None

def fname(u):
    """Commons file name of an upload.wikimedia.org URL (thumb or original)"""
    u = urllib.parse.unquote((u or '').split('?')[0])
    m = re.search(r'/commons/thumb/[0-9a-f]/[0-9a-f]{2}/([^/]+)/', u) or re.search(r'/commons/[0-9a-f]/[0-9a-f]{2}/([^/]+)$', u)
    return m.group(1).replace('_', ' ') if m else None

def host(u):
    return re.sub(r'^https://thumb\.wikimedia\.org/', 'https://upload.wikimedia.org/', u.split('?')[0])

def photos(title):
    """every photo in the article: {file: (url at 960px, w, h, original w, original h, month)}"""
    d = api(EN, action='query', generator='images', titles=title, gimlimit=50, prop='imageinfo', iiprop='url|size|extmetadata',
            iiurlwidth=960, iiextmetadatafilter='DateTimeOriginal|DateTime', redirects=1)
    out = {}
    for p in (d.get('query') or {}).get('pages', []):
        ii = (p.get('imageinfo') or [{}])[0]; t = p.get('title', '').split(':', 1)[-1]
        if not ii.get('thumburl') or not re.search(r'\.jpe?g$', t, re.I): continue
        md = ii.get('extmetadata') or {}
        mo = month((md.get('DateTimeOriginal') or {}).get('value'))
        out[t] = (host(ii['thumburl']), ii.get('thumbwidth'), ii.get('thumbheight'), ii.get('width', 0), ii.get('height', 0), mo)
    return out

def cover(r, ph):
    """best cover: big, landscape, a real photo; July-ish and the lead photo get a nudge"""
    lead = fname(r['img']); best = None
    for f, (u, w, h, W, H, mo) in ph.items():
        if NOTPHOTO.search(f) or not W or not H or W < 800 or H < 450: continue
        ratio = W / H
        s = min(W * H, 12e6) / 12e6 * 2 + (2 if 1.25 <= ratio <= 2.2 else 1 if ratio >= 1.05 else -1.5)
        if mo in (6, 7, 8): s += 1.5
        if f == lead: s += 0.75
        if W < 1200: s -= 0.5
        if best is None or s > best[0]: best = (s, u, w, h)
    if best: return best[1:]
    if re.search(r'\.jpe?g', r['img'], re.I): return (r['img'], r['w'], r['h'])
    return (None, None, None)

# ---------- lenses ----------
LENS = [('arch', r'skyscraper|tower|bridge|castle|palace|pagoda|gate|mausoleum|cathedral|church|mosque|architectural|building|station|stadium|arena|observation|dam\b|city wall|fortification|villa|mansion|residence|library|concert hall|theatre|theater|museum building'),
        ('view', r'observation|viewpoint|lookout|mountain|volcano|peak|summit|hill\b|scenic|skyscraper|tower|ropeway|cable car|gorge|canyon|waterfall|terrace'),
        ('night', r'night market|nightlife|entertainment district|red-light|\bbars?\b|izakaya|yokoch|golden gai|\bpub\b|night ?view|illuminat'),
        ('market', r'market|bazaar|shopping street|shopping district|shotengai|arcade|food street|snack street|pedestrian street|department store'),
        ('odd', r'cemetery|graveyard|ruin|abandoned|ghost town|cave|grotto|art installation|art island|monkey|cat island|crater|\bhells?\b|ossuary|torii|robot|oddit|unusual')]
def lenses(r, wd):
    s = ' '.join((wd or {}).get('p31', [])).lower(); desc = (r.get('t', '') + ' ' + r.get('d', '')).lower()
    out = [r['k']] if r.get('k') else []
    for name, rx in LENS:
        if name in out: continue
        if re.search(rx, s) or (name in ('night', 'market', 'odd') and re.search(rx, desc)) or (name == 'arch' and (wd or {}).get('arch')):
            out.append(name)
    return out

# ---------- prices ----------
def fold(s):
    return ''.join(c for c in unicodedata.normalize('NFKD', s or '') if not unicodedata.combining(c)).casefold().strip()
USD = {'CNY': 0.14, 'HKD': 0.128, 'JPY': 0.0067, 'USD': 1.0}
def tier(amount, cur):
    if amount == 0: return 0
    usd = amount * USD.get(cur, 0)
    if not usd: return None
    return 1 if usd < 12 else 2 if usd < 35 else 3
def price_list():
    out = {}
    f = os.path.join(here, 'tools', 'explore', 'prices.txt')
    if not os.path.exists(f): return out
    for line in open(f, encoding='utf-8'):
        line = line.strip()
        if not line or line.startswith('#'): continue
        parts = [x.strip() for x in line.split('|')]
        if len(parts) < 3: continue
        try: amt = float(parts[1])
        except ValueError: continue
        out[fold(parts[0])] = (int(amt) if amt == int(amt) else amt, parts[2].upper())
    return out
def guide_tiers():
    f = os.path.join(here, 'src', 'guide.json')
    if not os.path.exists(f): return {}
    out = {}
    for p in json.load(open(f, encoding='utf-8')).get('places', []):
        if p.get('p') is None: continue
        for n in (p.get('wt'), p.get('n')):
            if n: out[fold(n)] = min(3, int(p['p']))  # guide: 1..4 ¥ signs
    return out

# ---------- YouTube ----------
def youtube(title, country):
    key = os.environ.get('SERPAPI_KEY')
    if not key: return None
    q = urllib.parse.urlencode({'engine': 'youtube', 'search_query': f'{title} {country} travel', 'api_key': key})
    try: d = fetch('https://serpapi.com/search.json?' + q, cache=False)
    except Exception as e: print('  youtube failed', title, e); return None
    ids = []
    for v in (d or {}).get('video_results', []):
        m = re.search(r'[?&]v=([\w-]{11})', v.get('link', ''))
        if m and m.group(1) not in ids: ids.append(m.group(1))
        if len(ids) == 3: break
    return ids

# ---------- main ----------
def main():
    path = os.path.join(here, 'src', 'explore.json')
    data = json.load(open(path, encoding='utf-8'))
    prev = os.environ.get('EXPLORE_PREV')
    old_yt = {}
    for f in ([prev] if prev and os.path.exists(prev) else []) + [path]:
        for rows in json.load(open(f, encoding='utf-8')).get('countries', {}).values():
            for r in rows:
                if r.get('yt'): old_yt.setdefault(r['t'], r['yt'])
    allrows = [(c, r) for c, rows in data['countries'].items() for r in rows]
    titles = sorted({r['t'] for _, r in allrows})
    print('wikidata for', len(titles), 'places', flush=True)
    wd = wikidata(titles)

    print('page views', flush=True)
    jobs = []
    for c, r in allrows:
        w = wd.get(r['t']) or {}
        jobs += [(r['t'], 'en', r['t'])] + [(r['t'], l, w[l]) for l in ('zh', 'ja') if w.get(l)]
    jobs = sorted(set(jobs))
    with ThreadPoolExecutor(4) as ex: res = list(ex.map(lambda j: views(j[1] if j[1] != 'en' else 'en', j[2]), jobs))
    pv = {(t, l): v for (t, l, _), v in zip(jobs, res)}

    print('photos', flush=True)
    ph = {}
    for i, t in enumerate(titles):
        try: ph[t] = photos(t)
        except Exception as e: print('  photos failed', t, e); ph[t] = {}
        if i % 50 == 49: print(' ', i + 1, flush=True)

    prices, gt = price_list(), guide_tiers()
    yt_max = int(os.environ.get('EXPLORE_YT_MAX', '60')); yt_new = 0
    for c, r in sorted(allrows, key=lambda x: -x[1]['v']):
        t = r['t']; w = wd.get(t) or {}
        # photos
        u, cw, ch = cover(r, ph.get(t, {}))
        r['cov'], r['cw'], r['ch'] = u, cw, ch
        months = {f: v[5] for f, v in ph.get(t, {}).items()}
        for g in r.get('g') or []:
            if months.get(fname(g['u'])) in (6, 7, 8): g['jul'] = True
            else: g.pop('jul', None)
        # local interest and trend
        en, zh, ja = pv.get((t, 'en')), pv.get((t, 'zh')), pv.get((t, 'ja'))
        r['vz'] = zh[0] if zh else None
        r['vj'] = ja[0] if ja else None
        loc = zh if c == 'China' else ja
        r['loc'] = round(loc[0] / en[0], 3) if loc and en and en[0] >= 30 else None
        if en and en[1]:
            now = en[0] + sum(x[0] for x in (zh, ja) if x and x[1] is not None)
            old = en[1] + sum(x[1] for x in (zh, ja) if x and x[1] is not None)
            r['tr'] = round(now / old, 2) if old >= 100 else None
        else: r['tr'] = None
        # lenses
        r['lens'] = lenses(r, w)
        if w.get('arch'): r['arch_by'] = ', '.join(w['arch'][:2])
        else: r.pop('arch_by', None)
        # price
        hit = prices.get(fold(t))
        if hit: r['p'], r['pcur'], r['ptier'] = hit[0], hit[1], tier(*hit)
        else: r['p'], r['pcur'], r['ptier'] = None, None, gt.get(fold(t))
        # videos
        if t in old_yt: r['yt'] = old_yt[t]
        elif yt_new < yt_max:
            ids = youtube(t, c)
            if ids is not None:
                yt_new += 1
                if ids: r['yt'] = ids

    data['disc'] = time.strftime('%Y-%m-%d')
    json.dump(data, open(path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    rows = [r for _, r in allrows]; n = len(rows)
    cnt = lambda f: sum(1 for r in rows if f(r))
    print(f"{n} places: cov {cnt(lambda r: r.get('cov'))}, loc {cnt(lambda r: r.get('loc') is not None)}, "
          f"lens beyond kind {cnt(lambda r: len(r.get('lens') or []) > 1)}, arch_by {cnt(lambda r: r.get('arch_by'))}, tr {cnt(lambda r: r.get('tr') is not None)}, "
          f"p {cnt(lambda r: r.get('p') is not None)}, ptier {cnt(lambda r: r.get('ptier') is not None)}, yt {cnt(lambda r: r.get('yt'))}, "
          f"jul photos {sum(1 for r in rows for g in (r.get('g') or []) if g.get('jul'))}")
    print('src/explore.json', os.path.getsize(path), 'bytes')

if __name__ == '__main__': main()
