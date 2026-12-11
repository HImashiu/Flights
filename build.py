# Builds the site from the source files.
#   index.html   - the trip planner (src/app/*: shell, styles and scripts, all inlined)
#   classic.html - the first planner (src/template.html), kept as it was
# Usage: python3 build.py
import json, os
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
ORDER = ['icons', 'ref', 'core', 'map', 'main', 'sheet', 'itin', 'panels', 'views', 'city', 'share', 'anim']
js = '\n'.join(f'// ===== {n}.js =====\n' + app(n + '.js') for n in ORDER) + '\nboot();\n'
js = js.replace('</script', '<\\/script')
prices = open(src('prices.json'), encoding='utf-8').read() if os.path.exists(src('prices.json')) else '{"legs":[]}'
page = app('shell.html')
for key, val in (('__CSS__', app('app.css')), ('__AIRPORTS__', airports), ('__RAIL__', rail), ('__PRICES__', prices.replace('</', '<\\/')), ('__JS__', js)):
    page = page.replace(key, val, 1)
open(os.path.join(here, 'index.html'), 'w', encoding='utf-8').write(page)
print('index.html', len(page), 'bytes')
