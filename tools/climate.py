#!/usr/bin/env python3
"""What the weather usually does in each city, month by month: the official averages of 1991-2020.

Source: WMO Climatological Normals 1991-2020 (NOAA archive 0253808, public), measured by each country's own weather
office. Each city takes the nearest station. Writes src/app/climate.js, which the page carries with it so the weather
works offline. Run again only to add a city; a new country needs its folder in COUNTRIES:

    python3 tools/climate.py
"""
import csv, io, json, math, os, re, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
COUNTRIES = ['China', 'Japan', 'Korea', 'HongKongChina', 'MacaoChina']
NEAR = 60                    # km: a station farther than this does not speak for the city
HIGH = 1500                  # m: the top of a mountain does not speak for the town below it
# farther ones that do: the same plain or coast, and for Zhangjiajie the nearest valley among mountains like its own
BY_HAND = {'Himeji': 'Osaka_47772', 'Macau': 'HongKongObservatory_45005', 'Suzhou': 'SHANGHAI__BAOSHAN_58362', 'Zhangjiajie': 'ENSHI_57447'}
CACHE = os.path.join(HERE, '.cache', 'climate')
BASE = 'https://www.ncei.noaa.gov/data/oceans/archive/arc0216/0253808/6.6/data/0-data/Region-2-WMO-Normals-9120/'


def get(path):
    os.makedirs(CACHE, exist_ok=True)
    f = os.path.join(CACHE, re.sub(r'\W+', '-', path))
    if not os.path.exists(f):
        for wait in (3, 10, 30, 0):
            try:
                b = urllib.request.urlopen(urllib.request.Request(BASE + path, headers={'User-Agent': 'trip-planner-climate'}), timeout=60).read()
                break
            except Exception as e:
                if not wait:
                    raise
                print('  ', path, e, 'waiting', wait, file=sys.stderr)
                time.sleep(wait)
        open(f, 'wb').write(b)
    return open(f, encoding='utf-8', errors='replace').read()


def cities():
    """Every city the planner knows by name: the list for adding one, and the guide's."""
    out = {}
    core = open(os.path.join(ROOT, 'src', 'app', 'core.js'), encoding='utf-8').read()
    raw = re.search(r'const KNOWN_CITIES=(\[.*?\]\]);', core, re.S).group(1)
    for m in re.finditer(r"""\[(?:'([^']+)'|"([^"]+)"),'[^']+',(-?[\d.]+),(-?[\d.]+)\]""", raw):
        out[m.group(1) or m.group(2)] = (float(m.group(3)), float(m.group(4)))
    guide = json.load(open(os.path.join(ROOT, 'data', 'guide.json'), encoding='utf-8'))
    for c in guide['cities']:
        out.setdefault(c['n'], tuple(c['ll']))
    return {n: ll for n, ll in out.items() if ' · ' not in n}


def km(a, b):
    p = math.pi / 180
    h = math.sin((b[0] - a[0]) * p / 2) ** 2 + math.cos(a[0] * p) * math.cos(b[0] * p) * math.sin((b[1] - a[1]) * p / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def station(path):
    """One station's sheet: place, height, and twelve months of highs, lows and days with 1 mm of rain or more."""
    R = list(csv.reader(io.StringIO(get(path))))
    out = {'n': path.split('/')[-1][:-4]}
    for i, r in enumerate(R):
        if r and r[0] == 'WMO_Number' and r[1:2] == ['Latitude']:
            v = R[i + 1]
            deg = lambda t: (lambda d, m, s, h: (float(d) + float(m) / 60 + float(s or 0) / 3600) * (-1 if h in 'SW' else 1))(*t.split('|'))
            out['ll'], out['h'] = (deg(v[1]), deg(v[2])), float(v[3] or 0)
        if r and r[0] == 'Parameter_Code' and i + 1 < len(R):
            name = R[i + 1][1]
            k = 'hi' if name == 'Daily_Maximum_Temperature' else 'lo' if name == 'Daily_Minimum_Temperature' else 'wet' if name.startswith('Number_of_Days_with_Precipitation_>=_1') else None
            row = next((x for x in R[i + 2:i + 6] if len(x) > 15 and x[2] in ('Mean', 'Count')), None)
            if k and row:
                try:
                    out[k] = [float(x) for x in row[4:16]]
                except ValueError:
                    pass
    return out if all(k in out for k in ('ll', 'hi', 'lo', 'wet')) else None


def main():
    paths = [f'{c}/CSV/{f}' for c in COUNTRIES for f in re.findall(r'href="([A-Z][^"]*\.csv)"', get(f'{c}/CSV/'))]
    with ThreadPoolExecutor(4) as ex:
        S = [s for s in ex.map(station, paths) if s]
    print(len(paths), 'stations,', len(S), 'complete')
    rows = {}
    for name, ll in sorted(cities().items()):
        near = sorted(((km(ll, s['ll']), s) for s in S if (s['n'] == BY_HAND[name] if name in BY_HAND else km(ll, s['ll']) <= NEAR and s['h'] < HIGH)), key=lambda x: x[0])
        if not near:
            print(name, 'has no station within', NEAR, 'km')
            continue
        k, s = near[0]
        rows[name] = {'ll': [round(ll[0], 2), round(ll[1], 2)], 'hi': [round(x, 1) for x in s['hi']], 'lo': [round(x, 1) for x in s['lo']], 'wet': [round(x, 1) for x in s['wet']]}
        print(f"{name}: {s['n']} at {k:.0f} km, {s['h']:.0f} m; June {s['hi'][5]}/{s['lo'][5]} rain {s['wet'][5]}, July {s['hi'][6]}/{s['lo'][6]} rain {s['wet'][6]}")
    js = ('// Made by tools/climate.py, do not edit. Official monthly averages of 1991-2020 (WMO Climatological Normals, NOAA archive 0253808).\n'
          '// CLIM[city]: twelve months each of hi (afternoon, °C), lo (night, °C) and wet (days with 1 mm of rain or more)\n'
          'const CLIM=' + json.dumps(rows, ensure_ascii=False, separators=(',', ':')) + ';\n')
    open(os.path.join(ROOT, 'src', 'app', 'climate.js'), 'w', encoding='utf-8').write(js)
    print('src/app/climate.js', len(js), 'bytes', len(rows), 'cities')


if __name__ == '__main__':
    main()
