# Reads the videos and posts shared into the trip's Inbox and finds the places in them (ideas 11 and 16).
# For each Inbox item with a link that has not been read yet:
#   1. yt-dlp reads the title, description, chapters and captions (no video is downloaded);
#      when a site refuses (Instagram, Xiaohongshu often do), the title and caption the app already saved are used;
#   2. Claude lists the places named or shown, with the moment in the video when there are captions;
#   3. each place is looked up on OpenStreetMap (Nominatim, one request a second) for its coordinates;
#   4. the item gets found:[{n,c,y,at,s,lat,lon}] and read:1 and a new edit time, and the row is written back.
# The phones merge item by item by edit time, so this never overwrites anyone's edits to other items.
# Only links the group shared are read. Usage: ANTHROPIC_API_KEY=… python3 tools/gems.py [--dry FILE.json]
import json, os, re, subprocess, sys, time, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
SHARE = open(os.path.join(HERE, '..', 'src', 'app', 'share.js'), encoding='utf-8').read()
CFG = dict(re.findall(r"(url|key|trip):'([^']+)'", SHARE.split('SYNC_CFG=', 1)[1].split('}', 1)[0]))
MODEL = os.environ.get('GEMS_MODEL', 'claude-sonnet-5-5')
UA = 'trip-planner-gems/1.0'


def http(url, data=None, headers=None, method=None, timeout=60):
    req = urllib.request.Request(url, data=json.dumps(data).encode() if data is not None else None,
                                 headers={'User-Agent': UA, **(headers or {})}, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode() or 'null')


def sb_headers():
    return {'apikey': CFG['key'], 'Authorization': 'Bearer ' + CFG['key'], 'Content-Type': 'application/json'}


def read_row():
    rows = http(f"{CFG['url']}/rest/v1/trips?id=eq.{CFG['trip']}&select=data", headers=sb_headers())
    return rows[0]['data'] if rows else None


def write_row(data):
    http(f"{CFG['url']}/rest/v1/trips?on_conflict=id", data={'id': CFG['trip'], 'data': data}, method='POST',
         headers={**sb_headers(), 'Prefer': 'resolution=merge-duplicates,return=minimal'})


def mmss(s):
    s = int(s)
    return f'{s // 60}:{s % 60:02d}'


def captions(info):
    """Caption lines as 'm:ss text', from the first English, Chinese or Japanese track; '' when none."""
    for src in ('subtitles', 'automatic_captions'):
        tracks = info.get(src) or {}
        for lang in ('en', 'en-US', 'zh-Hans', 'zh', 'zh-CN', 'ja'):
            for f in tracks.get(lang) or []:
                if f.get('ext') != 'json3':
                    continue
                try:
                    with urllib.request.urlopen(urllib.request.Request(f['url'], headers={'User-Agent': UA}), timeout=30) as r:
                        ev = json.loads(r.read().decode())
                except Exception:
                    continue
                out = []
                for e in ev.get('events', []):
                    t = ''.join(x.get('utf8', '') for x in e.get('segs') or []).strip()
                    if t:
                        out.append(f"{mmss(e.get('tStartMs', 0) / 1000)} {t}")
                if out:
                    return '\n'.join(out)[:24000]
    return ''


def read_link(item):
    """What the link says: title, description, chapters, captions. Falls back to what the app saved."""
    text, has_time = '', False
    try:
        p = subprocess.run(['yt-dlp', '-J', '--skip-download', '--no-warnings', item['link']], capture_output=True, text=True, timeout=120)
        if p.returncode == 0:
            info = json.loads(p.stdout)
            ch = '\n'.join(f"{mmss(c.get('start_time', 0))} {c.get('title', '')}" for c in info.get('chapters') or [])
            cap = captions(info)
            has_time = bool(ch or cap)
            text = '\n\n'.join(x for x in [info.get('title') or '', info.get('description') or '', 'Chapters:\n' + ch if ch else '', 'Captions:\n' + cap if cap else ''] if x)
    except Exception as e:
        print('  yt-dlp:', e)
    if not text:
        text = '\n'.join(x for x in [item.get('title') or '', item.get('sub') or ''] if x)
    return text[:30000], has_time


TOOL = {'name': 'places', 'description': 'The places a traveller could visit that this video or post names or shows.',
        'input_schema': {'type': 'object', 'properties': {'places': {'type': 'array', 'items': {'type': 'object', 'properties': {
            'name': {'type': 'string', 'description': 'The place name in English, as on a map'},
            'local_name': {'type': 'string', 'description': 'Its name in Chinese or Japanese, if known'},
            'city': {'type': 'string', 'description': 'City it is in'},
            'what': {'type': 'string', 'description': 'One short sentence: what it is and why the video recommends it'},
            'at': {'type': 'string', 'description': 'm:ss when it appears in the video, only if the captions or chapters show it'}},
            'required': ['name', 'city', 'what']}}}, 'required': ['places']}}


def ask_claude(text, has_time, cities):
    body = {'model': MODEL, 'max_tokens': 2000, 'tools': [TOOL], 'tool_choice': {'type': 'tool', 'name': 'places'},
            'messages': [{'role': 'user', 'content':
                f"Three friends are going to {', '.join(cities)} in July. Below is what a video or post they saved says. "
                "List every specific place in it they could go to (sights, restaurants, streets, shops, viewpoints), "
                "not general areas or whole cities. Leave out anything you are not sure is a real place. "
                + ("Give the m:ss when each place comes up. " if has_time else "There are no timestamps; leave 'at' out. ")
                + "\n\n<content>\n" + text + "\n</content>"}]}
    r = http('https://api.anthropic.com/v1/messages', data=body, timeout=120,
             headers={'x-api-key': os.environ['ANTHROPIC_API_KEY'], 'anthropic-version': '2023-06-01', 'content-type': 'application/json'})
    for b in r.get('content', []):
        if b.get('type') == 'tool_use':
            return b['input'].get('places', [])
    return []


def geocode(name, city):
    q = urllib.parse.urlencode({'q': f'{name}, {city}', 'format': 'json', 'limit': 1})
    time.sleep(1.1)
    try:
        r = http('https://nominatim.openstreetmap.org/search?' + q, timeout=30)
        if r:
            return round(float(r[0]['lat']), 5), round(float(r[0]['lon']), 5)
    except Exception:
        pass
    return None, None


def secs(at):
    m = re.match(r'^(\d+):(\d\d)$', at or '')
    return int(m.group(1)) * 60 + int(m.group(2)) if m else None


def run(data):
    cities = [c['name'].split(' · ')[0] for c in data.get('cities', []) if not c.get('travel') and not c.get('open')] or ['China', 'Japan']
    todo = [i for i in data.get('items', []) if i.get('inbox') and i.get('link') and not i.get('read') and not str(i.get('by', '')).startswith('guest:')]
    print(f'{len(todo)} links to read')
    done = {}
    for it in todo[:int(os.environ.get('GEMS_MAX', '12'))]:
        print('-', it['link'])
        text, has_time = read_link(it)
        found = []
        try:
            for p in ask_claude(text, has_time, cities) if text.strip() else []:
                lat, lon = geocode(p['name'], p.get('city', ''))
                f = {'n': p['name'][:80], 'c': p.get('city', '')[:40], 'y': p.get('what', '')[:200], 'lat': lat, 'lon': lon}
                if p.get('local_name'):
                    f['local'] = p['local_name'][:40]
                if has_time and secs(p.get('at')) is not None:
                    f['at'], f['s'] = p['at'], secs(p['at'])
                found.append(f)
        except Exception as e:
            print('  claude:', e)
            continue
        print(f'  {len(found)} places')
        done[it['id']] = found
    return done


def main():
    dry = sys.argv[2] if len(sys.argv) > 2 and sys.argv[1] == '--dry' else None
    if not os.environ.get('ANTHROPIC_API_KEY'):
        print('ANTHROPIC_API_KEY is not set: nothing read. Add it under Settings > Secrets > Actions.')
        return
    data = json.load(open(dry, encoding='utf-8')) if dry else read_row()
    if not data:
        print('No trip row')
        return
    done = run(data)
    if not done:
        return
    if dry:
        print(json.dumps(done, ensure_ascii=False, indent=1))
        return
    fresh = read_row()  # read again just before writing, so edits made meanwhile are kept
    now = int(time.time() * 1000)
    for i in fresh.get('items', []):
        if i.get('id') in done:
            i['found'] = (i.get('found') or []) + done[i['id']]
            i['read'] = 1
            i['u'] = now
    fresh['updated'] = now
    write_row(fresh)
    print('written')


if __name__ == '__main__':
    main()
