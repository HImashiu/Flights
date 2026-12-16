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
import math, re, unicodedata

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
    return max(1, min(5, int(round(s))))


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


def unify(g, explore=None):
    added = add_explore(g, explore or {}) if explore else 0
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
    return {'wiki_added': added, 'places_before': before, 'merged': len(alias), 'places': len(g['places']), 'zones': len(g['zones'])}
