"""Parse the research brief (Shanghai 240 and Only here) into research/items.json and research/batches/*.json.

Usage: python tools/research_parse.py <brief.md>
Each item keeps its name, area, category, why, tip and the [CHECK] / [NEW] flags. A Shanghai place in both lists is one item
with both lists and both ids. Each item names the catalogue place it matches (data/guide.json), so research fills gaps
instead of starting over.
"""
import json, os, re, sys, math, unicodedata

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'tools'))
from places import nk, words, km  # noqa: E402

P1 = {'Tourist places': ('places', 'sight'), 'Photo spots': ('photo', 'photo'), 'Shopping centres': ('malls', 'shop'),
      'Brand stores': ('brands', 'shop'), 'Tours & activities': ('tours', 'experience'), 'Hidden gems': ('gems', 'sight')}
CITY = {'Tokyo': 'tokyo', 'Osaka · Kyoto': 'osaka-kyoto', 'Shanghai': 'shanghai', 'Shenzhen': 'shenzhen', 'Zhangjiajie': 'zhangjiajie',
        'Chongqing': 'chongqing', 'Chengdu': 'chengdu', "Xi'an": 'xian', 'Beijing': 'beijing'}
DASH = re.compile(r'\s+[—–]\s+')


def flags(s):
    f = {'check': '[CHECK]' in s, 'new': '[NEW]' in s}
    return re.sub(r'\s*\[(CHECK|NEW)\]\s*', ' ', s).strip(), f


def parse(md):
    items, part, sec = [], None, None
    for line in md.splitlines():
        if line.startswith('# PART 1'): part = 1; continue
        if line.startswith('# PART 2'): part = 2; continue
        m = re.match(r'^## (.+?)(?: \((\d+)\)| \(.*\))?$', line)
        if m and part:
            sec = m.group(1).strip(); continue
        m = re.match(r'^(\d+)\.\s+(.*)$', line)
        if not (m and part and sec): continue
        n, body = int(m.group(1)), m.group(2)
        body, fl = flags(body)
        if part == 1:
            key = next((k for k in P1 if sec.startswith(k)), None)
            if not key: continue
            short, typ = P1[key]
            bits = DASH.split(body, 2)
            items.append({'id': f'sh240-{short}-{n:03d}' if short == 'places' else f'sh240-{short}-{n:02d}', 'lists': ['sh240'],
                          'section': 'Shanghai', 'city': 'shanghai', 'subsection': key, 'name': bits[0].strip(),
                          'area': bits[1].strip() if len(bits) > 1 else '', 'why': bits[2].strip() if len(bits) > 2 else '',
                          'tip': '', 'type_hint': typ, **fl})
        else:
            city = next((v for k, v in CITY.items() if sec.startswith(k)), None)
            if not city: continue
            bits = DASH.split(body, 3)
            rest = bits[3] if len(bits) > 3 else ''
            why, tip = (rest.split(' Tip: ', 1) + [''])[:2]
            items.append({'id': f'only-{city}-{n:02d}', 'lists': ['only-here'], 'section': sec.split(' (')[0], 'city': city,
                          'subsection': bits[2].strip() if len(bits) > 2 else '', 'name': bits[0].strip(),
                          'area': bits[1].strip() if len(bits) > 1 else '', 'why': why.strip(), 'tip': tip.strip(), **fl})
    return items


def same_name(a, b):
    x, y = nk(a), nk(b)
    if x == y or (len(x) > 6 and (x in y or y in x)):
        return True
    p, q = words(a), words(b)
    return bool(p and q and len(p & q) / len(p | q) >= 0.6)


def dedupe(items):
    out = []
    for it in items:
        twin = next((o for o in out if o['city'] == it['city'] and same_name(o['name'], it['name'])), None)
        if twin:
            twin['lists'] = sorted(set(twin['lists']) | set(it['lists']))
            twin.setdefault('also', []).append(it['id'])
            for k in ('why', 'tip'):
                if it[k] and it[k] not in twin[k]:
                    twin[k] = (twin[k] + ' / ' + it[k]).strip(' /')
            twin['check'] = twin['check'] and it['check']
            twin['new'] = twin['new'] or it['new']
            continue
        out.append(it)
    return out


def match_catalogue(items):
    g = json.load(open(os.path.join(HERE, 'data', 'guide.json'), encoding='utf-8'))
    gc = {'osaka-kyoto': ('osaka', 'kyoto', 'nara', 'kobe', 'himeji'), 'shanghai': ('shanghai', 'suzhou', 'hangzhou'),
          'shenzhen': ('shenzhen', 'hongkong', 'macau'), 'tokyo': ('tokyo', 'kamakura', 'yokohama', 'hakone', 'fuji', 'nikko')}
    by = {}
    for p in g['places']:
        if p['k'] != 'hotel': by.setdefault(p['c'], []).append(p)
    n = 0
    for it in items:
        cs = gc.get(it['city'], (it['city'],))
        best = next((p for c in cs for p in by.get(c, []) if same_name(p['n'], it['name'])), None)
        if best:
            n += 1
            it['catalogue'] = {k: v for k, v in {'id': best['id'], 'name': best['n'], 'll': best.get('ll'), 'img': best.get('img'),
                                                 'price': best.get('pn') or (best.get('pr') is not None and f"{best.get('pr')} {best.get('pc')}") or None,
                                                 'source': best.get('ps') or best.get('src')}.items() if v}
    return n


def main(path):
    items = parse(open(path, encoding='utf-8').read())
    total = len(items)
    items = dedupe(items)
    matched = match_catalogue(items)
    rdir = os.path.join(HERE, 'research'); bdir = os.path.join(rdir, 'batches')
    os.makedirs(bdir, exist_ok=True); os.makedirs(os.path.join(rdir, 'results'), exist_ok=True)
    json.dump(items, open(os.path.join(rdir, 'items.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    # batches of about 20, one city and one list each
    groups = {}
    for it in items:
        key = (it['city'], 'sh240' if 'sh240' in it['lists'] else 'only')
        groups.setdefault(key, []).append(it)
    batches = []
    for (city, lst), L in groups.items():
        k = math.ceil(len(L) / 20); size = math.ceil(len(L) / k)
        for i in range(k):
            bid = f'{lst}-{city}-{i + 1}'
            part = L[i * size:(i + 1) * size]
            json.dump(part, open(os.path.join(bdir, bid + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
            batches.append({'id': bid, 'city': city, 'n': len(part)})
    json.dump(batches, open(os.path.join(rdir, 'batches.json'), 'w', encoding='utf-8'), indent=1)
    print({'parsed': total, 'items': len(items), 'merged': total - len(items), 'matched_catalogue': matched, 'batches': len(batches),
           'check': sum(i['check'] for i in items), 'new': sum(i['new'] for i in items)})


if __name__ == '__main__':
    main(sys.argv[1])
