"""Builds src/guide.json, the Explore guide (cities, places, ideal days, routes between cities), from tools/guide/*.txt.

Wikipedia gives each place with a title its photo and its exact position (kept only if it lies within 30 km of
the hand-set one, so a wrong article cannot move a pin across the country). Run with EXPLORE_CACHE set to a folder
to keep the answers between runs:  EXPLORE_CACHE=/tmp/wcache python3 tools/guide.py
"""
import json, math, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from explore import get, host

HERE = os.path.dirname(__file__)
SRC = os.path.join(HERE, 'guide')
OUT = os.path.join(HERE, '..', 'src', 'guide.json')

def slug(s): return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:48]
def ll(s): a, b = s.split(','); return [round(float(a), 5), round(float(b), 5)]
def km(a, b):
    return math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 111 * math.cos(math.radians(a[0])))

def parse():
    cities, places, days, routes, tops = [], [], [], [], []
    for fn in sorted(os.listdir(SRC)):
        if not fn.endswith('.txt'): continue
        city = None; route = None
        for n, line in enumerate(open(os.path.join(SRC, fn), encoding='utf-8'), 1):
            line = line.rstrip('\n')
            if not line.strip() or line.startswith('#'): continue
            try:
                if line.startswith('@top '):
                    cid, name, wt, pos, nights, blurb = line[5:].split('|')
                    tops.append({'id': cid, 'n': name, 'co': 'Japan' if 'japan' in fn else 'China', 'wt': wt, 'll': ll(pos), 'nt': int(nights), 'y': blurb}); continue
                if line.startswith('= '):
                    cid, name, country, pos, blurb = line[2:].split('|'); route = None
                    city = {'id': cid, 'n': name, 'co': country, 'll': ll(pos), 'y': blurb}; cities.append(city)
                elif line.startswith('@day '):
                    typ, title, stops, blurb = line[5:].split('|')
                    s = [];
                    for part in stops.split(' > '):
                        t, nm = part.strip().split(' ', 1); s.append([t, nm.strip()])
                    days.append({'id': city['id'] + '-' + slug(title), 'c': city['id'], 't': typ, 'n': title, 's': s, 'y': blurb})
                elif line.startswith('@route '):
                    rid, f, to, title, mode, dur, blurb = line[7:].split('|')
                    route = {'id': rid, 'f': f, 'to': to, 'n': title, 'm': mode, 'd': dur, 'y': blurb, 's': [], 'p': []}; routes.append(route)
                elif line.startswith('>'):
                    nm, wt, pos, why, how = line[1:].split('|')
                    route['s'].append({'n': nm, 'wt': None if wt == '-' else wt, 'll': ll(pos), 'y': why, 'h': how})
                elif line.startswith('@path '):
                    route['p'] = [ll(x) for x in line[6:].split(';')]
                else:
                    k, nm, wt, area, pos, when, hrs, why = line.split('|')
                    m = re.search(r'\s*(¥+)\s*$', why); price = len(m.group(1)) if m else None
                    if m: why = why[:m.start()]
                    places.append({'id': city['id'] + '-' + slug(nm), 'c': city['id'], 'k': k, 'n': nm, 'wt': None if wt == '-' else wt,
                                   'a': area, 'll': ll(pos), 'w': when, 'h': float(hrs), 'y': why, 'p': price})
            except Exception as e:
                sys.exit(f'{fn}:{n}: {e}\n  {line}')
    # every day stop must name a place of the guide
    names = {(p['c'], p['n']): p['id'] for p in places}
    for d in days:
        for st in d['s']:
            pid = names.get((d['c'], st[1]))
            if not pid: sys.exit(f'day "{d["n"]}" names "{st[1]}", which is not a place of {d["c"]}')
            st[1] = pid
    return cities, places, days, routes, tops

def wiki(titles):
    """title -> {img, iw, ih, ll} for each title Wikipedia knows"""
    out = {}; titles = sorted(set(t for t in titles if t))
    for i in range(0, len(titles), 40):
        chunk = titles[i:i + 40]
        d = get({'action': 'query', 'titles': '|'.join(chunk), 'redirects': 1, 'prop': 'pageimages|coordinates',
                 'piprop': 'thumbnail', 'pithumbsize': 640, 'colimit': 'max'})
        q = d.get('query', {}); back = {}
        for r in q.get('normalized', []) + q.get('redirects', []): back[r['to']] = back.get(r['from'], r['from'])
        for pg in q.get('pages', []):
            src = pg.get('title'); orig = back.get(src, src)
            while orig in back: orig = back[orig]
            info = {}
            th = pg.get('thumbnail')
            if th and re.search(r'\.(jpe?g|png|webp)', th['source'], re.I) and not re.search(r'\.svg', th['source'], re.I):
                info.update(img=th['source'], iw=th.get('width'), ih=th.get('height'))
            co = (pg.get('coordinates') or [None])[0]
            if co: info['ll'] = [round(co['lat'], 5), round(co['lon'], 5)]
            out[orig] = info; out[src] = info
        print('  wiki', i + len(chunk), '/', len(titles), flush=True)
    return out

def main():
    cities, places, days, routes, tops = parse()
    W = wiki([p['wt'] for p in places] + [s['wt'] for r in routes for s in r['s']] + [t['wt'] for t in tops])
    miss = []
    for o in places + [s for r in routes for s in r['s']] + tops:
        info = W.get(o['wt'] or '', {})
        if o['wt'] and not info: miss.append(o['wt'])
        if info.get('img'):  # small enough for the wall; the open place asks for a bigger one
            o['img'] = host(info['img'], 500); o['iw'], o['ih'] = 500, round(500 * info['ih'] / max(1, info['iw']))
        if info.get('ll') and km(info['ll'], o['ll']) < 30 and 'nt' not in o: o['ll'] = info['ll']
    # places Wikipedia has no photo for: the ones tools/guide_photos.py found (credited; 'near' = taken at the spot)
    PH = os.path.join(SRC, 'photos.json')
    extra = json.load(open(PH, encoding='utf-8')) if os.path.exists(PH) else {}
    for o in places:
        e = extra.get(o['id'])
        if not o.get('img') and e and e.get('img'): o.update(img=e['img'], iw=e['iw'], ih=e['ih'], ib=e.get('by', ''))
    out = {'cities': cities, 'places': places, 'days': days, 'routes': routes, 'top': tops}
    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    n = sum(1 for p in places if p.get('img'))
    print(f'{len(cities)} cities, {len(places)} places ({n} with photos), {len(days)} days, {len(routes)} routes')
    if miss: print('no article for:', ', '.join(sorted(set(miss))))
    print(OUT, os.path.getsize(OUT), 'bytes')

if __name__ == '__main__': main()
