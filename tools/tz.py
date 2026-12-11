"""Add each airport's time zone (IANA name) to src/ap.json as a 7th field, from OpenFlights airports.dat.
Airports missing there get the zone of the nearest airport that has one. Run: python3 tools/tz.py airports.dat"""
import csv, json, math, os, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
apf = os.path.join(root, 'src', 'ap.json')
tz = {}
for r in csv.reader(open(sys.argv[1], encoding='utf-8')):
    if len(r) > 11 and len(r[4]) == 3 and r[11] not in ('\\N', ''):
        tz[r[4]] = (r[11], float(r[6]), float(r[7]))
ap = json.load(open(apf, encoding='utf-8'))
known = list(tz.values())
miss = 0
for a in ap:
    a[:] = a[:6]
    z = tz.get(a[0])
    if not z:
        miss += 1
        z = min(known, key=lambda k: (k[1]-a[4])**2 + ((k[2]-a[5])*math.cos(math.radians(a[4])))**2)
    a.append(z[0])
json.dump(ap, open(apf, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(ap), 'airports,', miss, 'filled from nearest')
