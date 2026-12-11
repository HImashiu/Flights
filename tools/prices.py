# Looks up the cheapest one-way Google Flights price for each leg in src/price-request.json
# (via SerpApi, key from the SERPAPI_KEY secret) and writes src/prices.json. Run by .github/workflows/prices.yml.
import json, os, sys, urllib.request, urllib.parse, datetime
key = os.environ.get('SERPAPI_KEY')
if not key: sys.exit('SERPAPI_KEY secret is not set: add it under Settings > Secrets and variables > Actions')
req = json.load(open('src/price-request.json'))
cur = req.get('currency', 'COP')
out = {'currency': cur, 'fetched': datetime.date.today().isoformat(), 'legs': []}
# Reuse results under 3 days old for the same leg and date, to save searches (free plan: 100 a month).
old = {}
try:
    o = json.load(open('src/prices.json'))
    if o.get('currency') == cur and (datetime.date.today() - datetime.date.fromisoformat(o['fetched'])).days < 3:
        old = {(l['from'], l['to'], l['date']): l for l in o['legs']}
except Exception:
    pass
for leg in req['legs']:
    if (leg['from'], leg['to'], leg['date']) in old:
        out['legs'].append(old[(leg['from'], leg['to'], leg['date'])]); print(leg, 'reused'); continue
    q = {'engine': 'google_flights', 'departure_id': leg['from'], 'arrival_id': leg['to'], 'outbound_date': leg['date'],
         'type': '2', 'currency': cur, 'hl': 'en', 'api_key': key}
    try:
        d = json.load(urllib.request.urlopen('https://serpapi.com/search.json?' + urllib.parse.urlencode(q), timeout=90))
    except Exception as e:
        print(leg, 'failed:', e); continue
    opts = [o for o in d.get('best_flights', []) + d.get('other_flights', []) if o.get('price')]
    if not opts:
        print(leg, 'no results', d.get('error', '')); continue
    o = min(opts, key=lambda o: o['price'])
    segs = o.get('flights', [])
    airlines = ', '.join(dict.fromkeys(s.get('airline', '') for s in segs if s.get('airline')))
    stops = len(segs) - 1
    out['legs'].append({**leg, 'price': o['price'], 'airline': airlines, 'stops': stops,
                        'numbers': ' / '.join(s.get('flight_number', '') for s in segs),
                        'minutes': o.get('total_duration')})
    print(leg['from'], leg['to'], leg['date'], o['price'], cur, airlines, stops, 'stops')
json.dump(out, open('src/prices.json', 'w'), indent=1)
