"""One place, one record: run by build.py over the guide before it is written to data/guide.json.

- Duplicates (the same place from two lists) become one record: same name within 400 m, or within 150 m with mostly the
  same words. The richer record stays; the other's facts fill its gaps, its tags join, and its id becomes an alias
  (g['alias']) so a trip item saved under the old id still finds it.
- Where a place came from becomes a tag (tg): editor, ranked, local, gem, sweep, brand, wiki, and later the research lists.
- Wikipedia places from Explore that the guide lacks join it, tagged wiki.
- Each place gets uq, 1 to 5: how much it is a reason to be in that city (editor's pick, rank, locals, hidden gem).
- Each city's places are grouped into zones (g['zones']): clusters you can walk in half a day, named after the best-known
  places in them. A zone is z on the place.
"""
import glob, json, math, os, re, unicodedata

STOP = {'the', 'a', 'of', 'and', 'in', 'at', 'on', 'de', 'shop', 'store', 'restaurant', 'cafe', 'museum', 'temple', 'park'}


def km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(min(1, h)))


def nk(s):
    s = unicodedata.normalize('NFKD', s or '').encode('ascii', 'ignore').decode().lower().replace('&', ' and ')
    s = re.sub(r'\([^)]*\)', ' ', s)
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


def words(s, drop=()):
    return {w for w in nk(s).split() if w not in STOP and w not in drop and len(w) > 1}


def rich(p):
    return len(p) + (6 if p.get('ed') else 0) + (3 if p.get('rk') is not None else 0) + (2 if p.get('img') else 0) - (4 if p.get('sw') else 0)


def same(p, q, city_names):
    if (p['k'] == 'hotel') != (q['k'] == 'hotel') or not p.get('ll') or not q.get('ll'):
        return False
    d = km(p['ll'], q['ll'])
    if p.get('b') or q.get('b'):  # a brand's store is not the mall or street it is in
        return bool(p.get('b') and p.get('b') == q.get('b') and d < 0.05)
    a, b = nk(p['n']), nk(q['n'])
    for c in city_names:
        a, b = a.replace(c, '').strip(), b.replace(c, '').strip()
    if a and a == b and d < 0.4:
        return True
    if p.get('zh') and p.get('zh') == q.get('zh') and d < 0.4:
        return True
    if d < 0.15:
        drop = {w for c in city_names for w in c.split()}
        x, y = words(p['n'], drop), words(q['n'], drop)
        if x and y and len(x & y) / len(x | y) >= 0.6:
            return True
    return False


def tags(p):
    t = set(p.get('tg') or [])
    if p.get('ed'): t.add('editor')
    if p.get('rk') is not None: t.add('ranked')
    if p.get('lo'): t.add('local')
    if p.get('k') == 'gem': t.add('gem')
    if p.get('sw') and not p.get('ed') and p.get('rk') is None: t.add('sweep')
    if p.get('b'): t.add('brand')
    return sorted(t)


def uniq(p):
    s = 1.0
    if p.get('ed'): s += 1.6
    rk = p.get('rk')
    if rk is not None: s += 1.2 if rk <= 5 else 0.8 if rk <= 15 else 0.4
    if p.get('lo'): s += 0.8
    if p.get('k') in ('gem', 'exp', 'night', 'view'): s += 0.5
    if p.get('img'): s += 0.3
    if p.get('dm'): s -= 0.8
    if 'wiki' in (p.get('tg') or []): s += 0.6
    return max(1, min(5, max(int(round(s)), p.get('ru') or 0)))


EXK = {'temple': 'temple', 'nature': 'nature', 'museum': 'museum', 'modern': 'sight', 'shop': 'shop', 'food': 'food'}


def add_explore(g, explore):
    """Wikipedia places the guide lacks, near one of its cities."""
    cities = [c for c in g['cities'] if c.get('ll')]
    byname = {}
    for p in g['places']:
        for n in (p.get('wt'), p.get('n')):
            if n: byname.setdefault(nk(n), []).append(p)
    used = {p['id'] for p in g['places']}
    added = 0
    for L in (explore.get('countries') or {}).values():
        for x in L:
            k = EXK.get(x.get('k'))
            if not k or x.get('lat') is None:
                continue
            ll = [x['lat'], x['lon']]
            if any(km(ll, q['ll']) < 1.5 for q in byname.get(nk(x['t']), []) if q.get('ll')):
                continue
            c = min(cities, key=lambda c: km(ll, c['ll']))
            if km(ll, c['ll']) > 30:
                continue
            pid = 'x-' + re.sub(r'[^a-z0-9]+', '-', nk(x['t'])).strip('-')
            if pid in used:
                continue
            used.add(pid)
            g['places'].append({k2: v for k2, v in {
                'id': pid, 'c': c['id'], 'k': k, 'n': x['t'], 'wt': x['t'], 'll': ll, 'y': x.get('d') or '',
                'img': x.get('cov') or x.get('img'), 'src': x.get('url'), 'tg': ['wiki'],
                'p': x.get('ptier')}.items() if v is not None})
            added += 1
    return added


def dedupe(g):
    city_names = {nk(c['n']) for c in g['cities']}
    alias, out = {}, []
    by_city = {}
    for p in g['places']:
        by_city.setdefault(p['c'], []).append(p)
    for cid, L in by_city.items():
        L = sorted(L, key=rich, reverse=True)
        kept = []
        for p in L:
            twin = next((q for q in kept if same(q, p, city_names)), None)
            if twin is None:
                kept.append(p)
                continue
            for k, v in p.items():
                if k not in twin and v is not None:
                    twin[k] = v
            twin['tg'] = sorted(set(tags(twin)) | set(tags(p)))
            alias[p['id']] = twin['id']
        out += kept
    order = {p['id']: i for i, p in enumerate(g['places'])}
    g['places'] = sorted(out, key=lambda p: order[p['id']])
    for k in list(alias):
        while alias[k] in alias:
            alias[k] = alias[alias[k]]
    for d in g.get('days') or []:
        d['s'] = [[t, alias.get(i, i)] for t, i in d['s']]
    return alias


def short(n, city=''):
    n = re.sub(r'\s*\([^)]*\)', '', n).strip()
    if city and n.lower().startswith(city.lower() + ' ') and len(n.split()) > 2:
        n = n[len(city) + 1:]
    if len(n) <= 32:
        return n
    n = n[:32].rsplit(' ', 1)[0]
    while n.split()[-1].lower() in ('and', 'of', 'the', '&', 'in', 'at', '-'):
        n = n.rsplit(' ', 1)[0]
    return n


def weight(p):
    return p.get('uq', 1) + (1 if p['k'] in ('sight', 'temple', 'view', 'museum', 'nature', 'walk') else 0) + (0.5 if p.get('img') else 0)


def zones(g, radius=1.2, join=2.5):
    Z = []
    cname = {c['id']: c['n'] for c in g['cities']}
    by_city = {}
    for p in g['places']:
        if p.get('ll'): by_city.setdefault(p['c'], []).append(p)
    for cid, L in by_city.items():
        free = sorted([p for p in L if p['k'] != 'hotel'], key=weight, reverse=True)
        mine = []
        for seed in free:
            if seed.get('z'):
                continue
            mem = [p for p in free if not p.get('z') and km(seed['ll'], p['ll']) <= radius]
            if len(mem) < 3:
                continue
            zid = cid + '-' + str(len(mine) + 1)
            for p in mem:
                p['z'] = zid
            mine.append({'id': zid, 'c': cid, 'm': mem})
        # the rest join the nearest zone, or form their own wider groups (a day trip, a far park)
        for p in sorted([p for p in L if not p.get('z')], key=weight, reverse=True):
            near = min(mine, key=lambda z: km(z['m'][0]['ll'], p['ll']), default=None)
            if near and km(near['m'][0]['ll'], p['ll']) <= join:
                p['z'] = near['id']; near['m'].append(p)
                continue
            far = next((z for z in mine if z.get('far') and km(z['m'][0]['ll'], p['ll']) <= 8), None)
            if far:
                p['z'] = far['id']; far['m'].append(p)
                continue
            zid = cid + '-' + str(len(mine) + 1)
            p['z'] = zid
            mine.append({'id': zid, 'c': cid, 'm': [p], 'far': 1})
        # an area name is a zone's name only when it is a neighbourhood, not a whole district: its places lie close together
        spread = {}
        for p in L:
            a = (p.get('a') or '').strip()
            if a: spread.setdefault(a, []).append(p['ll'])
        def small(a):
            pts = spread.get(a) or []
            if not pts: return False
            c = [sum(x[0] for x in pts) / len(pts), sum(x[1] for x in pts) / len(pts)]
            return 2 * max(km(c, x) for x in pts) <= 2.5
        used_area = set()
        for z in sorted(mine, key=lambda z: -len(z['m'])):
            m = z['m']
            areas = {}
            for p in m:
                a = (p.get('a') or '').strip()
                if a and not re.search(r'[0-9,]', a) and len(a) <= 24 and nk(a) != nk(cname.get(cid, '')) and small(a):
                    areas[a] = areas.get(a, 0) + 1
            best = max(areas.items(), key=lambda x: x[1], default=(None, 0))
            z['area'] = best[0] if best[0] and best[1] >= max(3, 0.4 * len(m)) and best[0] not in used_area else None
            if z['area']: used_area.add(z['area'])
        for z in mine:
            m = z['m']
            lat = sum(p['ll'][0] for p in m) / len(m)
            lon = sum(p['ll'][1] for p in m) / len(m)
            r = max(km([lat, lon], p['ll']) for p in m)
            top = sorted([p for p in m if p['k'] not in ('hotel', 'food', 'shop', 'night', 'tech')] or m, key=weight, reverse=True)
            cn = cname.get(cid, '')
            n = short(top[0]['n'], cn)
            two = next((p for p in top[1:] if short(p['n'], cn) != n and km(p['ll'], top[0]['ll']) > 0.4 and weight(p) >= weight(top[0]) - 1), None)
            Z.append({'id': z['id'], 'c': cid, 'n': z.get('area') or (n + ' & ' + short(two['n'], cn) if two and len(n + short(two['n'], cn)) <= 34 else n), 'll': [round(lat, 5), round(lon, 5)],
                      'r': round(r, 2), 'np': len(m)})
    g['zones'] = Z


CAND = {'tokyo': ['tokyo', 'kamakura', 'yokohama', 'hakone', 'fuji', 'nikko'], 'osaka-kyoto': ['osaka', 'kyoto', 'nara', 'kobe', 'himeji'],
        'shanghai': ['shanghai', 'suzhou', 'hangzhou'], 'shenzhen': ['shenzhen', 'hongkong', 'macau']}
RK = {'sight': 'sight', 'food': 'food', 'night': 'night', 'shop': 'shop', 'experience': 'exp', 'photo': 'view', 'day-trip': 'sight', 'nature': 'nature'}
BT = {'morning': 'am', 'afternoon': 'pm', 'evening': 'eve', 'night': 'night'}
WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
RESEARCH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'research', 'results')


def research_records():
    """Verified research records only (a batch the verifier has not finished is left out)."""
    out = []
    for f in sorted(glob.glob(os.path.join(RESEARCH, '*.verified.json'))):
        try:
            out += [r for r in json.load(open(f, encoding='utf-8')) if isinstance(r, dict) and r.get('id') and r.get('verifier')]
        except Exception as e:
            print('  research: cannot read', os.path.basename(f), e)
    return out


def add_research(g):
    """The researched places: fill the facts of a guide place it matches, or add it as a new place. Only what a verifier
    confirmed or corrected goes in: rejected photos, locations and prices are left out."""
    recs = research_records()
    if not recs:
        return {'research': 0}
    items = {i['id']: i for i in json.load(open(os.path.join(os.path.dirname(RESEARCH), 'items.json'), encoding='utf-8'))}
    cities = {c['id']: c for c in g['cities'] if c.get('ll')}
    P = {p['id']: p for p in g['places']}
    byname = {}
    for p in g['places']:
        for n in (p.get('wt'), p.get('n')):
            if n: byname.setdefault(nk(n), []).append(p)
    n_new = n_upd = n_noloc = n_nopin = 0
    for r in recs:
        v = r.get('verifier') or {}
        loc = r.get('location') or {}
        ll = [round(loc['lat'], 6), round(loc['lng'], 6)] if v.get('location') != 'rejected' and loc.get('lat') is not None and loc.get('lng') is not None else None
        it = items.get(r['id']) or {}
        p = P.get((it.get('catalogue') or {}).get('id'))
        if not p and ll:
            p = next((q for q in byname.get(nk(r.get('name', '')), []) if q.get('ll') and km(q['ll'], ll) < 1.5), None)
        new = p is None
        if new:
            # with no confirmed position (a citywide food, a tour with no one meeting point) a place still goes in when a
            # verifier confirmed at least one photo of it: it sits in its city with no pin, under "No position yet"
            shown = any(x.get('verified_shows_place') is True and x.get('url') for x in r.get('photos') or [])
            cand = [cities[c] for c in CAND.get(r.get('city') or it.get('city'), [r.get('city') or it.get('city')]) if c in cities]
            if not cand or not (ll or shown):
                n_noloc += 1
                continue
            c = min(cand, key=lambda c: km(ll, c['ll'])) if ll else cand[0]
            p = {k: x for k, x in {'id': 'r-' + r['id'], 'c': c['id'], 'k': RK.get(r.get('type'), 'sight'), 'n': r.get('name'), 'll': ll, 'y': r.get('one_liner') or r.get('why') or ''}.items() if x is not None}
            g['places'].append(p); P[p['id']] = p
            n_new += 1
            if not ll: n_nopin += 1
        else:
            n_upd += 1
            if ll and not p.get('ll'): p['ll'] = ll
            if r.get('one_liner') and not p.get('ed'): p['y'] = r['one_liner']
        lists = set(r.get('lists') or it.get('lists') or [])
        p['tg'] = sorted(set(p.get('tg') or []) | {'research'} | {'sh240' if x == 'sh240' else 'only' for x in lists})
        p['rid'] = r['id']
        if r.get('name_local') and not (p.get('zh') or p.get('lo')):
            p['zh' if re.search(r'[\u4e00-\u9fff]', r['name_local']) and (cities.get(p['c']) or {}).get('co') == 'China' else 'lo'] = r['name_local']
        # a closure found for a part of a place (the Tianmen cableway, not the mountain) is a note on it, not the place's status
        whole = new or nk(r.get('name', '')) == nk(p.get('n', ''))
        if whole and r.get('status') in ('closed', 'moved', 'seasonal'): p['rst'] = r['status']
        if r.get('status_note'): p['rsn'] = (r['status_note'] if whole else r.get('name', '') + ': ' + r['status_note'])
        if whole and r.get('date_conflict'): p['rdc'] = 1
        for k, f in (('address_en', 'ad'), ('address_local', 'adl'), ('nearest_station', 'sta'), ('amap_url', 'am')):
            if loc.get(k) and v.get('location') != 'rejected': p[f] = loc[k]
        pr = r.get('price') or {}
        if pr.get('currency') and pr.get('min') is not None and v.get('price') != 'rejected':
            p['pr'], p['pc'] = pr['min'], pr['currency']
            rng = 'Free' if pr['min'] == 0 and (pr.get('max') or 0) == 0 else f"{pr['min']:g}" + (f"–{pr['max']:g}" if pr.get('max') not in (None, pr['min']) else '') + ' ' + pr['currency']
            p['pn'] = '; '.join(x for x in [rng + (' ' + pr['unit'] if pr.get('unit') and rng != 'Free' else ''), pr.get('covers')] if x)
            if pr.get('source_url'): p['ps'] = pr['source_url']
            if pr.get('checked_on'): p['pseen'] = pr['checked_on']
        if r.get('hours'): p['hrs'] = r['hours']
        cd = [WD.index(d[:3].title()) for d in (r.get('closed_days') or []) if isinstance(d, str) and d[:3].title() in WD]
        if cd: p['cd'] = sorted(set(cd))
        b = r.get('booking') or {}
        if b.get('needed') is not None:
            p['rbk'] = {k: x for k, x in {'n': bool(b.get('needed')), 'h': b.get('how'), 'd': b.get('opens_days_before'), 'by': b.get('book_by')}.items() if x not in (None, '')}
        if r.get('rain_ok') is not None: p['rn'] = 1 if r['rain_ok'] else 0
        if r.get('duration_min') and not p.get('h'): p['h'] = round(r['duration_min'] / 60, 2)
        bt = [BT[x] for x in (r.get('best_time') or []) if x in BT]
        if bt:
            p['bt'] = bt
            if not p.get('w'): p['w'] = bt[0]
        if r.get('uniqueness'): p['ru'] = int(r['uniqueness'])
        ph = [x for x in (r.get('photos') or []) if x.get('verified_shows_place') is True and x.get('url')]
        cred = lambda x: ' · '.join(y for y in [(x.get('author') or '')[:60], x.get('licence') or ''] if y)
        if ph:
            if not p.get('img'):
                p['img'], p['ib'] = ph[0]['url'], cred(ph[0])
                ph = ph[1:]
            have = {p.get('img')}
            p['g'] = [{'u': x['url'], 'w': 4, 'h': 3, 'by': cred(x), 's': x.get('source_page')} for x in ph if x['url'] not in have][:4]
            if not p['g']: p.pop('g')
        src = [x for x in (r.get('sources') or []) if isinstance(x, str)][:6]
        if src: p['srcs'] = list(dict.fromkeys((p.get('srcs') or []) + src)) if isinstance(p.get('srcs'), list) else src
    return {'research': len(recs), 'research_new': n_new, 'research_matched': n_upd, 'research_no_pin': n_nopin, 'research_left_out': n_noloc}


def unify(g, explore=None):
    added = add_explore(g, explore or {}) if explore else 0
    rs = add_research(g)
    for p in g['places']:
        p['tg'] = tags(p)
    before = len(g['places'])
    alias = dedupe(g)
    for p in g['places']:
        p['tg'] = tags(p)
        p['uq'] = uniq(p)
        p.pop('z', None)
    zones(g)
    g['alias'] = alias
    return {**rs, 'wiki_added': added, 'places_before': before, 'merged': len(alias), 'places': len(g['places']), 'zones': len(g['zones'])}
