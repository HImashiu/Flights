"""Adds to the guide's places what Wikipedia does not give: photos found by tools/guide_photos.py
(tools/guide/photos.json, credited) and prices checked by hand (tools/guide/prices.txt, with their source).

tools/guide.py calls apply() when it rebuilds src/guide.json. Run this file on its own to add them to the
src/guide.json there is now, without fetching anything:  python3 tools/guide_extras.py
"""
import json, os
HERE = os.path.dirname(__file__)
GUIDE = os.path.join(HERE, '..', 'src', 'guide.json')

def prices():
    out = {}
    for l in open(os.path.join(HERE, 'guide', 'prices.txt'), encoding='utf-8'):
        l = l.strip()
        if not l or l.startswith('#'): continue
        c = [x.strip() for x in l.split('|')] + [''] * 5
        out[c[0]] = {'pr': float(c[1]) if '.' in c[1] else int(c[1]), 'pc': c[2], 'ps': c[3], 'pn': c[4]}
    return out

def closed():
    out = {}
    for l in open(os.path.join(HERE, 'guide', 'closed.txt'), encoding='utf-8'):
        l = l.strip()
        if not l or l.startswith('#'): continue
        c = [x.strip() for x in l.split('|')] + [''] * 3
        out[c[0]] = {'cl': c[1], 'cs': c[2]}
    return out

def apply(places):
    ph = json.load(open(os.path.join(HERE, 'guide', 'photos.json'), encoding='utf-8'))
    pr, cl = prices(), closed()
    for o in places:
        for k in ('pr', 'pc', 'ps', 'pn', 'cl', 'cs'): o.pop(k, None)
        if o['id'] in cl: o.update(cl[o['id']])
        e = ph.get(o['id'])
        if e and e.get('img') and (not o.get('img') or o.get('ib') is not None):  # a found photo, not Wikipedia's own
            o.update(img=e['img'], iw=e['iw'], ih=e['ih'], ib=e.get('by', ''))
        elif e is not None and not e.get('img') and o.get('ib') is not None:  # a found photo since dropped as wrong
            for k in ('img', 'iw', 'ih', 'ib'): o.pop(k, None)
        if o['id'] in pr: o.update(pr[o['id']])
    return places

if __name__ == '__main__':
    g = json.load(open(GUIDE, encoding='utf-8'))
    apply(g['places'])
    json.dump(g, open(GUIDE, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    P = g['places']
    print(len(P), 'places,', sum(1 for p in P if p.get('img')), 'with photos,', sum(1 for p in P if 'pr' in p), 'with a checked price,', sum(1 for p in P if 'cl' in p), 'closed in July')
