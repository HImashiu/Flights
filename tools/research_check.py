"""Mechanical checks on one city's research results (no judgement): JSON shape, every photo and source link resolves,
photos are real images at least 800 px wide, coordinates fall near the city, currency codes are valid.

  python tools/research_check.py <city-id>     writes research/results/checks-<city-id>.json and prints a summary
"""
import glob, json, math, os, sys
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from research_tool import image, UA, km  # noqa: E402
import urllib.request

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(HERE, 'research', 'results')
CENTRE = {'tokyo': (35.68, 139.76), 'osaka-kyoto': (34.85, 135.62), 'shanghai': (31.23, 121.47), 'shenzhen': (22.54, 114.06),
          'zhangjiajie': (29.12, 110.48), 'chongqing': (29.56, 106.55), 'chengdu': (30.66, 104.06), 'xian': (34.34, 108.94),
          'beijing': (39.91, 116.40)}
CUR = {'JPY', 'CNY', 'HKD', 'MOP', 'USD'}
KEYS = ['id', 'name', 'status', 'location', 'price', 'photos', 'missing']


def page(u):
    try:
        req = urllib.request.Request(u, headers={**UA, 'Range': 'bytes=0-2047'})
        with urllib.request.urlopen(req, timeout=30) as r: return r.status
    except urllib.error.HTTPError as e:
        return e.code
    except Exception:
        return 0


def main(city):
    files = sorted(f for f in glob.glob(os.path.join(RES, f'*-{city}-*.json')) if not f.endswith('.verified.json'))
    c = CENTRE[city]; out = {}; jobs = []
    for f in files:
        bid = os.path.basename(f)[:-5]
        try:
            recs = json.load(open(f, encoding='utf-8'))
        except Exception as e:
            out[bid] = {'file_error': str(e)[:200]}; continue
        items = {}
        for r in recs:
            p = []
            p += [f'missing key {k}' for k in KEYS if k not in r]
            loc = r.get('location') or {}
            if loc.get('lat') is not None and loc.get('lng') is not None:
                d = km((loc['lat'], loc['lng']), c)
                if d > 400: p.append(f'coordinates {d:.0f} km from {city}: wrong?')
                elif d > 60: p.append(f'coordinates {d:.0f} km out (fine only for a day trip)')
            pr = r.get('price') or {}
            if pr and pr.get('currency') and pr['currency'] not in CUR: p.append(f'currency {pr["currency"]}')
            if pr and pr.get('min') is not None and pr.get('max') is not None and pr['min'] > pr['max']: p.append('price min > max')
            ph = r.get('photos') or []
            if len(ph) < 3: p.append(f'{len(ph)} photos')
            urls = [x.get('url') for x in ph if x.get('url')]
            if len(set(urls)) < len(urls): p.append('duplicate photo url')
            items[r.get('id', '?')] = {'problems': p, 'photos': {}, 'links': {}}
            for u in urls: jobs.append(('img', bid, r.get('id', '?'), u))
            for u in {loc.get('source_url'), pr.get('source_url')} - {None, ''}: jobs.append(('page', bid, r.get('id', '?'), u))
        out[bid] = items
    def run(j):
        k, bid, iid, u = j
        return j, (image(u) if k == 'img' else page(u))
    with ThreadPoolExecutor(6) as ex:
        for (k, bid, iid, u), res in ex.map(run, jobs):
            it = out[bid][iid]
            if k == 'img':
                ok = res.get('status') in (200, 206) and res.get('is_image') and (res.get('width') or 0) >= 800
                it['photos'][u] = 'ok' if ok else f"bad: status {res.get('status')}, {res.get('type')}, {res.get('width')} px"
                if not ok: it['problems'].append('photo fails: ' + u[-60:])
            else:
                ok = res in (200, 206, 403, 405)  # 403/405: the site blocks scripts, not a dead page
                it['links'][u] = res
                if not ok: it['problems'].append(f'link {res}: ' + u[-60:])
    json.dump(out, open(os.path.join(RES, f'checks-{city}.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    n = sum(len(v) for v in out.values() if isinstance(v, dict))
    bad = {iid: v['problems'] for b in out.values() if isinstance(b, dict) for iid, v in b.items() if isinstance(v, dict) and v.get('problems')}
    print(json.dumps({'city': city, 'files': len(files), 'items': n, 'items_with_problems': len(bad),
                      'photo_checks': sum(1 for j in jobs if j[0] == 'img'), 'problems': bad}, ensure_ascii=False, indent=1)[:12000])


if __name__ == '__main__':
    if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
    main(sys.argv[1])
