# Rebuilds index.html from src/template.html and the data files.
# Usage: python3 build.py
import json, os
here = os.path.dirname(os.path.abspath(__file__))
src = lambda name: os.path.join(here, 'src', name)
s = open(src('template.html'), encoding='utf-8').read()
airports = open(src('ap.json'), encoding='utf-8').read().replace('</', '<\\/')
world = open(src('countries-50m.json'), encoding='utf-8').read()
world110 = open(src('countries-110m.json'), encoding='utf-8').read()
seed = {"currency": "COP", "k": 53548.33, "kCur": "COP", "flights": [
    {"id": "s1", "mode": "flight", "ref": "", "from": "BOG", "to": "MAD", "date": "", "fno": "", "price": "", "opt": "Via Madrid"},
    {"id": "s2", "mode": "flight", "ref": "", "from": "MAD", "to": "PEK", "date": "", "fno": "", "price": "", "opt": "Via Madrid"},
    {"id": "s3", "mode": "flight", "ref": "", "from": "BOG", "to": "NRT", "date": "", "fno": "", "price": "", "opt": "Via Japan"},
    {"id": "s4", "mode": "flight", "ref": "", "from": "NRT", "to": "PEK", "date": "", "fno": "", "price": "", "opt": "Via Japan"}]}
s = s.replace('__STATE__', json.dumps(seed).replace('<', '\\u003c')).replace('__AIRPORTS__', airports).replace('__LAND110__', world110).replace('__LAND__', world)
open(os.path.join(here, 'index.html'), 'w', encoding='utf-8').write(s)
print('index.html', len(s), 'bytes')
