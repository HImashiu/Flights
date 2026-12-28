import sys
# Builds the site from the source files.
#   index.html   - the trip planner (src/app/*: shell, styles and scripts, all inlined)
#   classic.html - the first planner (src/template.html), kept as it was
# Usage: python3 build.py
import json, os, hashlib
here = os.path.dirname(os.path.abspath(__file__))
src = lambda name: os.path.join(here, 'src', name)
s = open(src('template.html'), encoding='utf-8').read()
airports = open(src('ap.json'), encoding='utf-8').read().replace('</', '<\\/')
world = open(src('countries-50m.json'), encoding='utf-8').read()
rail = open(src('rail.json'), encoding='utf-8').read() if os.path.exists(src('rail.json')) else '{"lines":[]}'
world110 = open(src('countries-110m.json'), encoding='utf-8').read()
seed = {"currency": "COP", "k": 53548.33, "kCur": "COP", "flights": [
    {"id": "s1", "mode": "flight", "ref": "web fare Dec 2026", "from": "BOG", "to": "MAD", "date": "", "fno": "Avianca nonstop", "price": 2250000, "opt": "Via Madrid"},
    {"id": "s2", "mode": "flight", "ref": "web fare Dec 2026", "from": "MAD", "to": "PEK", "date": "", "fno": "Air China nonstop", "price": 1980000, "opt": "Via Madrid"},
    {"id": "s3", "mode": "flight", "ref": "web fare Dec 2026", "from": "BOG", "to": "NRT", "date": "", "fno": "1-2 stops", "price": 2520000, "opt": "Via Japan"},
    {"id": "s4", "mode": "flight", "ref": "web fare Dec 2026", "from": "NRT", "to": "PEK", "date": "", "fno": "Hainan nonstop", "price": 675000, "opt": "Via Japan"},
    {"id": "s5", "mode": "flight", "ref": "LifeMiles award, AwardTool Dec 2026", "from": "BOG", "to": "MAD", "date": "2027-07-07", "fno": "Iberia/Avianca award", "pay": "miles", "miles": 32920, "price": 489273, "opt": "Via Madrid + LifeMiles"},
    {"id": "s6", "mode": "flight", "ref": "web fare Dec 2026", "from": "MAD", "to": "PEK", "date": "", "fno": "", "price": 2376458, "opt": "Via Madrid + LifeMiles"},
    {"id": "s7", "mode": "flight", "ref": "", "from": "PEK", "to": "MAD", "date": "2027-07-28", "fno": "", "price": "", "opt": "Via Madrid"},
    {"id": "s8", "mode": "flight", "ref": "", "from": "MAD", "to": "BOG", "date": "2027-07-29", "fno": "", "price": "", "opt": "Via Madrid"},
    {"id": "s9", "mode": "flight", "ref": "", "from": "PEK", "to": "NRT", "date": "2027-07-27", "fno": "", "price": "", "opt": "Via Japan"},
    {"id": "s10", "mode": "flight", "ref": "", "from": "NRT", "to": "BOG", "date": "2027-07-28", "fno": "", "price": "", "opt": "Via Japan"},
    {"id": "s11", "mode": "flight", "ref": "", "from": "PEK", "to": "MAD", "date": "2027-07-28", "fno": "", "price": "", "opt": "Via Madrid + LifeMiles"},
    {"id": "s12", "mode": "flight", "ref": "LifeMiles award estimate, like BOG-MAD", "from": "MAD", "to": "BOG", "date": "2027-07-29", "fno": "Iberia/Avianca award", "pay": "miles", "miles": 32920, "price": 593182, "opt": "Via Madrid + LifeMiles"}]}
# Real prices fetched by the "Fetch flight prices" action (tools/prices.py) replace the reference fares.
if os.path.exists(src('prices.json')):
    pr = json.load(open(src('prices.json'), encoding='utf-8'))
    for leg in pr.get('legs', []):
        for f in seed['flights']:
            if f['from'] == leg['from'] and f['to'] == leg['to'] and f.get('pay') != 'miles':
                stops = 'nonstop' if leg['stops'] == 0 else f"{leg['stops']} stop{'s' if leg['stops'] > 1 else ''}"
                f.update(price=leg['price'], date=leg['date'], fno=leg['airline'].split(',')[0] + ' · ' + stops,
                         ref='Google Flights ' + pr['fetched'])
s = s.replace('__STATE__', json.dumps(seed).replace('<', '\\u003c')).replace('__AIRPORTS__', airports).replace('__LAND110__', world110).replace('__RAIL__', rail).replace('__LAND__', world)
open(os.path.join(here, 'classic.html'), 'w', encoding='utf-8').write(s)
print('classic.html', len(s), 'bytes')

# ---- the new planner ----
app = lambda name: open(os.path.join(here, 'src', 'app', name), encoding='utf-8').read()
ORDER = ['icons', 'ref', 'core', 'money', 'ui', 'map', 'ways', 'mapstyle', 'main', 'sheet', 'sheetlist', 'xlsx', 'pdfmap', 'pdfday', 'pdf', 'itin', 'line', 'panels', 'views', 'split', 'select', 'explore', 'guide', 'disc', 'dayplan', 'places', 'find', 'metro', 'city', 'share', 'inbox', 'climate', 'weather', 'extras', 'wallet', 'pack', 'plans', 'routes', 'anim']

# if the page fails to open with the copy of the trip this phone kept, keep that copy aside and open once more from the
# shared trip on the server, so a phone never stays on a blank page; a second failure says so on the page
BOOT_GUARD = r"""try{boot();setTimeout(()=>{try{delete sessionStorage.bootRetry}catch(_){}},8000)}
catch(e){console.error(e);try{if(!sessionStorage.bootRetry&&localStorage.getItem(LS)){sessionStorage.bootRetry='1';try{localStorage.setItem(LS+'-before-error',localStorage.getItem(LS))}catch(_){}localStorage.removeItem(LS);location.reload()}
  else {const b=document.getElementById('boot')||document.body.appendChild(Object.assign(document.createElement('div'),{className:'boot'}));b.removeAttribute('aria-hidden');b.className='boot bad';
    b.innerHTML='<div class="bfail" role="alert"><b>The trip could not open</b><span>Nothing was lost: the shared trip is safe. Reload to try again.</span><button class="pri" onclick="location.reload()">Reload</button></div>'}}catch(_){}}"""

js = '\n'.join(f'// ===== {n}.js =====\n' + app(n + '.js') for n in ORDER) + '\n' + BOOT_GUARD + '\n'
js = js.replace('</script', '<\\/script')
# China, Taiwan and Japan as plain GeoJSON, so the base map can tint every other country at low zoom
def home_land():
    t = json.loads(world); tr = t.get('transform'); arcs = []
    for a in t['arcs']:
        x = y = 0; pts = []
        for p in a:
            if tr: x += p[0]; y += p[1]; pts.append([round(x * tr['scale'][0] + tr['translate'][0], 3), round(y * tr['scale'][1] + tr['translate'][1], 3)])
            else: pts.append([round(p[0], 3), round(p[1], 3)])
        arcs.append(pts)
    def ring(r):
        out = []
        for i in r:
            seg = arcs[i] if i >= 0 else arcs[~i][::-1]
            out.extend(seg if not out else seg[1:])
        return out
    feats = []
    for g in t['objects']['countries']['geometries']:
        if g.get('properties', {}).get('name') not in ('China', 'Taiwan', 'Japan'): continue
        polys = [g['arcs']] if g['type'] == 'Polygon' else g['arcs']
        feats.append({'type': 'Feature', 'properties': {}, 'geometry': {'type': 'MultiPolygon', 'coordinates': [[ring(r) for r in p] for p in polys]}})
    return json.dumps({'type': 'FeatureCollection', 'features': feats}, separators=(',', ':'))
prices = open(src('prices.json'), encoding='utf-8').read() if os.path.exists(src('prices.json')) else '{"legs":[]}'
page = app('shell.html')
# airports and rail lines are separate files, fetched after the page is up (they are most of the weight)
os.makedirs(os.path.join(here, 'data'), exist_ok=True)
open(os.path.join(here, 'data', 'ap.json'), 'w', encoding='utf-8').write(open(src('ap.json'), encoding='utf-8').read())
open(os.path.join(here, 'data', 'rail.json'), 'w', encoding='utf-8').write(rail)
# city metro lines and their fares (tools/metro.py, tools/metro_fares.json): fetched when the map is near a city
metro = open(src('metro.json'), encoding='utf-8').read() if os.path.exists(src('metro.json')) else '{"cities":{}}'
fares = json.load(open(os.path.join(here, 'tools', 'metro_fares.json'), encoding='utf-8')) if os.path.exists(os.path.join(here, 'tools', 'metro_fares.json')) else {}
sys.path.insert(0, os.path.join(here, 'tools')); import metro_keep
mj = metro_keep.clean(json.loads(metro)); mj['fares'] = fares
open(os.path.join(here, 'data', 'metro.json'), 'w', encoding='utf-8').write(json.dumps(mj, ensure_ascii=False, separators=(',', ':')))
# the Metro tab: each line's stations in order (tools/transit.py), with the fares above and the hours (tools/metro_hours.json)
transit = open(src('transit.json'), encoding='utf-8').read() if os.path.exists(src('transit.json')) else '{"cities":{}}'
tj = json.loads(transit); tj['fares'] = fares
tj['hours'] = json.load(open(os.path.join(here, 'tools', 'metro_hours.json'), encoding='utf-8')) if os.path.exists(os.path.join(here, 'tools', 'metro_hours.json')) else {}
transit = json.dumps(tj, ensure_ascii=False, separators=(',', ':'))
open(os.path.join(here, 'data', 'transit.json'), 'w', encoding='utf-8').write(transit)
explore = open(src('explore.json'), encoding='utf-8').read() if os.path.exists(src('explore.json')) else '{"countries":{}}'
open(os.path.join(here, 'data', 'explore.json'), 'w', encoding='utf-8').write(explore)
guide = open(src('guide.json'), encoding='utf-8').read() if os.path.exists(src('guide.json')) else '{"cities":[],"places":[],"days":[],"routes":[]}'
# the wide sweep (tools/guide/sweep/<city>.json: Wikivoyage, Wikipedia, OpenStreetMap, Trip.com and travel sites, each with its photo), added after
# the hand-picked places so a rebuild of src/guide.json by tools/guide.py never loses it
SWEEP_CITIES = {
    'xian': {'id': 'xian', 'n': "Xi'an", 'co': 'China', 'll': [34.3416, 108.9398],
             'y': "The old capital of thirteen dynasties: a whole city wall to cycle, the Terracotta Army, and the Muslim Quarter's noodles and lamb."},
    'zhangjiajie': {'id': 'zhangjiajie', 'n': 'Zhangjiajie', 'co': 'China', 'll': [29.117, 110.479],
                    'y': 'Thousands of sandstone pillars in the clouds at Wulingyuan, Tianmen Mountain\'s cable car and cave, and glass bridges over canyons.'},
}
sw_dir = os.path.join(here, 'tools', 'guide', 'sweep')
if os.path.isdir(sw_dir):
    g = json.loads(guide); have = {p['id'] for p in g['places']}; cids = {c['id'] for c in g['cities']}
    for f in sorted(os.listdir(sw_dir)):
        if not f.endswith('.json'): continue
        cid = f[:-5]
        if cid not in cids and cid in SWEEP_CITIES: g['cities'].append(SWEEP_CITIES[cid]); cids.add(cid)
        if cid not in cids: continue
        g['places'] += [p for p in json.load(open(os.path.join(sw_dir, f), encoding='utf-8')) if p['id'] not in have]
    guide = json.dumps(g, ensure_ascii=False, separators=(',', ':'))
# shopping (tools/guide/shop/<market>.json): the brands people go for, each with its price list, and their stores, which join the
# places as shops tied to their brand (b) so they sit on the map, open, and save like any place
sh_dir = os.path.join(here, 'tools', 'guide', 'shop')
if os.path.isdir(sh_dir):
    g = json.loads(guide); cids = {c['id'] for c in g['cities']}; have = {p['id'] for p in g['places']}
    g['brands'], g['shoptax'] = [], {}
    for f in sorted(os.listdir(sh_dir)):
        if not f.endswith('.json'): continue
        m = json.load(open(os.path.join(sh_dir, f), encoding='utf-8'))
        g['shoptax'][m['mk']] = m.get('tax') or []
        for b in m['brands']:
            st = [s for s in b.get('st') or [] if s['c'] in cids and s['id'] not in have]
            if not st: continue
            bid = m['mk'].lower() + '-' + b['id']  # the same brand in two markets has two price lists
            g['brands'].append({k: v for k, v in {'id': bid, 'mk': m['mk'], 'cur': m['cur'], 'n': b['n'], 'local': b.get('local'), 'cat': b['cat'], 'y': b['y'],
                                'img': b.get('img'), 'ib': b.get('ib'), 'site': b.get('site'), 'items': b.get('items') or [], 'chk': m.get('chk')}.items() if v is not None})
            for s in st:
                have.add(s['id'])
                g['places'].append({k: v for k, v in {'id': s['id'], 'c': s['c'], 'k': 'shop', 'n': s['n'], 'a': s.get('a'), 'll': s['ll'], 'y': b['y'],
                                    'img': s.get('img') or b.get('img'), 'ib': s.get('ib') if s.get('img') else b.get('ib'), 'b': bid, 'fl': 1 if s.get('fl') else None,
                                    'src': s.get('u') or b.get('site'), 'sw': 1}.items() if v is not None})
    guide = json.dumps(g, ensure_ascii=False, separators=(',', ':'))
# the top five-star hotels (tools/guide/hotels/*.json, ranked per city, with Trip.com prices for 3 people in one room or two):
# each joins the same hotel already in the guide (keeping its photo) or is added; one without coordinates is left out
ho_dir = os.path.join(here, 'tools', 'guide', 'hotels')
if os.path.isdir(ho_dir):
    import re as _re
    g = json.loads(guide); cids = {c['id'] for c in g['cities']}
    def _k(n): return set(w for w in _re.sub(r"[^a-z0-9 ]", " ", n.lower().replace('&', ' ')).split() if w not in ('the', 'hotel', 'hotels', 'resort', 'and', 'a', 'by', 'shanghai', 'beijing', 'shenzhen', 'hong', 'kong', 'tokyo', 'osaka', 'kyoto', 'chengdu', 'chongqing', 'xian', 'xi', 'an', 'zhangjiajie', 'pudong', 'bund'))
    rank, skipped = {}, []
    for f in sorted(os.listdir(ho_dir)):
        if not f.endswith('.json'): continue
        for h in json.load(open(os.path.join(ho_dir, f), encoding='utf-8')):
            if h.get('c') not in cids: continue
            rank[h['c']] = rank.get(h['c'], 0) + 1; r = rank[h['c']]
            kh = _k(h['n']); same = None
            for p in g['places']:
                if p.get('c') == h['c'] and p.get('k') == 'hotel':
                    kp = _k(p['n'])
                    near = h.get('ll') and p.get('ll') and abs(h['ll'][0]-p['ll'][0]) < .0014 and abs(h['ll'][1]-p['ll'][1]) < .0016  # about 150 m
                    if kh and kp and (kh == kp or (min(len(kh), len(kp)) >= 2 or near) and (kh <= kp or kp <= kh or len(kh & kp) / min(len(kh), len(kp)) >= .75)): same = p; break
            add = {k: h[k] for k in ('one', 'two', 'pc', 'pd', 'ps', 'seen', 'note', 'st', 'ref', 'local') if h.get(k) is not None}
            add['top'] = r
            if h.get('ps'): add['book'] = h['ps']
            if same:
                same.update(add)
                if len(h.get('y') or '') > len(same.get('y') or ''): same['y'] = h['y']
                if h.get('img') and not same.get('img'): same['img'], same['ib'] = h['img'], h.get('ib')
            elif h.get('ll'):
                q = {k: h[k] for k in ('id', 'c', 'k', 'n', 'a', 'll', 'y', 'p', 'img', 'ib') if h.get(k) is not None}
                q.update(add); q.setdefault('w', 'any'); q.setdefault('h', 0.0); g['places'].append(q)
            else: skipped.append(h['n'])
    if skipped: print('hotels without coordinates, left out:', ', '.join(skipped))
    guide = json.dumps(g, ensure_ascii=False, separators=(',', ':'))
# ranked picks (tools/guide/picks/*.json): per city, the places to eat, the night out, the best and the cheap clothes stores, and the walks
# (wander, look around, go into shops), each ranked from the guides it names; one already in the guide takes the rank and keeps its photo;
# one without coordinates is left out
pk_dir = os.path.join(here, 'tools', 'guide', 'picks')
if os.path.isdir(pk_dir):
    import re as _re
    g = json.loads(guide); cids = {c['id'] for c in g['cities']}; have = {p['id'] for p in g['places']}
    byn = {(p['c'], p['n'].lower()): p for p in g['places'] if not p.get('b')}
    KIND = {'eat': 'food', 'night': 'night', 'best': 'shop', 'cheap': 'shop', 'walk': 'walk'}
    MEALW = {'breakfast': 'am', 'lunch': 'pm', 'dinner': 'eve', 'late': 'night', 'any': 'any'}
    left = []
    for f in sorted(os.listdir(pk_dir)):
        if not f.endswith('.json'): continue
        for e in json.load(open(os.path.join(pk_dir, f), encoding='utf-8')):
            L = e.get('list') or ('walk' if e.get('pts') else None)
            if e.get('c') not in cids or L not in KIND: continue
            if L == 'walk' and e.get('pts'): e['ll'] = e['pts'][0]['ll']
            if not e.get('ll'): left.append(e['n']); continue
            k = KIND[L]; src = [u for u in (e.get('src') or []) if u]
            q = {'c': e['c'], 'k': k, 'n': e['n'], 'a': e.get('a'), 'll': [round(e['ll'][0], 5), round(e['ll'][1], 5)], 'y': e.get('y'),
                 'rk': e.get('rank'), 'rl': L, 'img': e.get('img'), 'ib': e.get('ib'), 'src': src[0] if src else None, 'srcs': src or None,
                 'lo': e.get('local'), 'cu': e.get('cu'), 'o': e.get('o') or e.get('eg'), 'bk': e.get('bk'), 'aw': e.get('aw'), 'meal': e.get('meal'), 'seen': e.get('seen')}
            if k == 'food':
                q.update({'w': MEALW.get(e.get('meal'), 'any'), 'h': {1: .75, 2: 1.25}.get(e.get('pl'), 2.0), 'p': e.get('pl')})
                if e.get('pp') is not None: q.update({'pr': e['pp'], 'pc': e.get('cur'), 'ps': q['src']})
            elif k == 'night': q.update({'w': 'night', 'h': 1.5, 'p': e.get('pl')})
            elif k == 'shop': q.update({'w': 'pm', 'h': 1.0, 'p': e.get('pl')})
            else:
                q.update({'w': e.get('w') or 'pm', 'h': e.get('h') or 2.0, 'km': e.get('km'), 't': e.get('t'),
                          'pts': [{kk: v for kk, v in {'n': x['n'], 'll': [round(x['ll'][0], 5), round(x['ll'][1], 5)], 'k': x.get('k'), 'y': x.get('y')}.items() if v} for x in e['pts'] if x.get('ll')],
                          'path': e.get('path')})
            q = {kk: v for kk, v in q.items() if v is not None}
            same = byn.get((e['c'], e['n'].lower()))
            if same and same.get('k') in (k, 'food', 'night', 'shop', 'exp', 'gem', 'view'):
                for kk, v in q.items():
                    if kk in ('img', 'ib') and same.get('img'): continue
                    if kk in ('c', 'n', 'k', 'll') : continue
                    same[kk] = v
                continue
            base = e['c'] + '-' + _re.sub(r'[^a-z0-9]+', '-', e['n'].lower()).strip('-'); pid = base; n = 2
            while pid in have: pid = base + '-' + str(n); n += 1
            have.add(pid); q['id'] = pid; g['places'].append(q); byn[(e['c'], e['n'].lower())] = q
    if left: print('picks without coordinates, left out:', len(left))
    guide = json.dumps(g, ensure_ascii=False, separators=(',', ':'))
# the editor's lists (tools/guide/curate/<city>.json, one per trip city): per city a ranked list of what to see, eat, do at night,
# the lesser-known places and where to shop, each with why, best time, how long, a price read on its source page (with the
# page and the date) and a photo; a place already in the guide takes the rank and the facts and keeps its photo, a new one is
# added; "drop" marks the sweep's filler (dm) so the lists leave it out while search still finds it; "price" fills a price only
cu_dir = os.path.join(here, 'tools', 'guide', 'curate')
if os.path.isdir(cu_dir):
    import re as _re
    g = json.loads(guide); cids = {c['id'] for c in g['cities']}; have = {p['id'] for p in g['places']}; byid = {p['id']: p for p in g['places']}
    def _nk(n): return _re.sub(r'[^a-z0-9]+', ' ', (n or '').lower()).strip()
    byn = {(p['c'], _nk(p['n'])): p for p in g['places'] if not p.get('b')}
    GRPK = {'eat': 'food', 'night': 'night', 'gem': 'gem'}
    stats = []
    for f in sorted(os.listdir(cu_dir)):
        if not f.endswith('.json'): continue
        try: d = json.load(open(os.path.join(cu_dir, f), encoding='utf-8'))
        except Exception as e: print('curate: cannot read', f, e); continue
        seen = d.get('checked'); added = upd = dropped = priced = 0
        for x in d.get('drop') or []:
            q = byid.get(x.get('id') if isinstance(x, dict) else x)
            if q and not q.get('ed'): q['dm'] = 1; dropped += 1
        for e in d.get('picks') or []:
            c = e.get('c') or d.get('city')
            if c not in cids: continue
            q = byid.get(e.get('match')) if e.get('match') else None
            if not q: q = byn.get((c, _nk(e.get('n'))))
            if not q and e.get('ll'):  # the same name within about 200 m
                for p2 in g['places']:
                    if p2.get('c') == c and p2.get('ll') and abs(p2['ll'][0]-e['ll'][0]) < .002 and abs(p2['ll'][1]-e['ll'][1]) < .0024 and (_nk(e['n']) in _nk(p2['n']) or _nk(p2['n']) in _nk(e['n'])): q = p2; break
            # a free place may come without a currency: the country's own
            pc = e.get('pc') or (({c2['id']: c2.get('co') for c2 in g['cities']}.get(c) == 'Japan' and 'JPY' or 'CNY') if e.get('pr') == 0 else None)
            pn = _re.sub(r'[;,.]?\s*[Cc]oordinates (?:are|is)[^;.]*', '', e.get('pn') or '').strip(' ;,') or None  # where the pin sits is for us
            price = {'pr': e.get('pr'), 'pc': pc, 'ps': e.get('ps'), 'pn': pn, 'pseen': seen} if e.get('pr') is not None and pc else {}
            # a viewpoint inside a park whose pass covers it: the pass's price, marked so it is shown and counted once
            if price and (e.get('pn') or '').lower().startswith('included'): price['pinc'] = 1
            if e.get('grp') == 'price':
                if q and price: q.update(price); priced += 1
                continue
            grp = e.get('grp'); k = GRPK.get(grp) or e.get('k') or 'sight'
            if grp == 'shop': k = 'shop'
            # the editors' notes on where a pin sits ("Coordinates are the hotel") are for us, not for the reader
            y = _re.sub(r'(?:[.;]\s*|\s+)[Cc]oordinates (?:are|is)[^.;]*[.;]?', '.', e.get('y') or '').replace('..', '.').strip()
            y = _re.sub(r'([.!?]\s+)([a-z])', lambda m: m.group(1) + m.group(2).upper(), y) or None
            info = {'y': y, 'w': e.get('w'), 'h': e.get('h'), 'cu': e.get('cu'), 'lo': e.get('local'), 'tr': e.get('trend'), 'bkn': e.get('book'),
                    'srcs': [u for u in (e.get('src') or []) if u] or None, 'ed': 1, 'eg': grp, 'rk': e.get('rank')}
            if grp == 'shop': info['rl'] = 'best'
            info.update(price); info = {kk: v for kk, v in info.items() if v is not None}
            if q:
                q.update(info); q.pop('dm', None); upd += 1
                if grp in ('eat', 'night', 'gem', 'shop') and q.get('k') not in ('walk', 'hotel'): q['k'] = k
                if e.get('img') and not q.get('img'): q['img'], q['ib'] = e['img'], e.get('ib')
                if e.get('wt') and not q.get('wt'): q['wt'] = e['wt']
                continue
            if not e.get('ll'): continue
            base = c + '-' + _re.sub(r'[^a-z0-9]+', '-', e['n'].lower()).strip('-'); pid = base; n = 2
            while pid in have: pid = base + '-' + str(n); n += 1
            q = {'id': pid, 'c': c, 'k': k, 'n': e['n'], 'a': e.get('a'), 'll': [round(e['ll'][0], 5), round(e['ll'][1], 5)], 'wt': e.get('wt'),
                 'img': e.get('img'), 'ib': e.get('ib'), 'src': (e.get('src') or [None])[0]}
            q.update(info); q = {kk: v for kk, v in q.items() if v is not None}; q.setdefault('w', 'any'); q.setdefault('h', 1.0)
            have.add(pid); byid[pid] = q; byn[(c, _nk(e['n']))] = q; g['places'].append(q); added += 1
        stats.append(f"{f[:-5]} +{added} ~{upd} -{dropped} ${priced}")
    if stats: print('curated:', ', '.join(stats))
    guide = json.dumps(g, ensure_ascii=False, separators=(',', ':'))
# one place, one record (tools/places.py): duplicates merged into aliases, Wikipedia places joined, tags, uniqueness and zones
sys.path.insert(0, os.path.join(here, 'tools'))
import places as _places
g = json.loads(guide); print('places:', _places.unify(g, json.loads(explore))); guide = json.dumps(g, ensure_ascii=False, separators=(',', ':'))
open(os.path.join(here, 'data', 'guide.json'), 'w', encoding='utf-8').write(guide)
datav = hashlib.sha1((airports + rail + explore + guide + metro + transit + json.dumps(fares)).encode('utf-8')).hexdigest()[:8]
for key, val in (('__CSS__', app('app.css')), ('__HOME__', home_land()), ('__DATAV__', datav), ('__PRICES__', prices.replace('</', '<\\/')), ('__JS__', js)):
    page = page.replace(key, val, 1)
# a build id: an open page asks for version.json when it comes back to the front and reloads if the site has moved on
bid = hashlib.sha1(page.encode('utf-8')).hexdigest()[:12]
page = page.replace('__BUILD__', bid, 1)
open(os.path.join(here, 'version.json'), 'w', encoding='utf-8').write(json.dumps({'build': bid}))
open(os.path.join(here, 'index.html'), 'w', encoding='utf-8').write(page)
print('index.html', len(page), 'bytes')
