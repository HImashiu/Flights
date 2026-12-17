# Which OpenStreetMap routes become a city's train lines on the map, and what to call them.
# tools/metro.py fetches every rail route near a city; this keeps the subway (and the few JR / MTR lines
# visitors ride), joins a line's direction variants into one, and drops lines of the next city over
# (Shenzhen's lines show up near Hong Kong) and the trams and through-services.
import re, math

KEEP = {  # city: [(ref, name in OSM must match, name to show, colour or None to keep OSM's)]
 'tokyo': [('G','Ginza Line','Ginza Line',None),('M','Marunouchi','Marunouchi Line',None),('H','Hibiya Line \\(','Hibiya Line',None),
   ('T','Tōzai Line','Tōzai Line',None),('C','Chiyoda Line','Chiyoda Line',None),('Y','Yūrakuchō Line','Yūrakuchō Line',None),
   ('Z','Hanzōmon Line','Hanzōmon Line',None),('N','Namboku Line','Namboku Line',None),('F','Fukutoshin Line','Fukutoshin Line',None),
   ('A','Asakusa Line','Toei Asakusa Line',None),('I','Mita Line','Toei Mita Line',None),('S','^Shinjuku Line','Toei Shinjuku Line',None),
   ('E','Oedo Line','Toei Ōedo Line',None),('JY','Yamanote','JR Yamanote Line',None),('JB','JR Chuo-Sobu','JR Chūō-Sōbu Line',None),
   ('U','Yurikamome','Yurikamome',None),('NT','Nippori','Nippori-Toneri Liner',None)],
 'osaka': [('M','Osaka Metro Midosuji','Midōsuji Line',None),('T','Tanimachi','Tanimachi Line',None),('Y','Yotsubashi','Yotsubashi Line',None),
   ('C','Subway Ch','Chūō Line',None),('S','Sennichimae','Sennichimae Line',None),('K','Sakaisuji','Sakaisuji Line',None),
   ('N','Nagahori','Nagahori Tsurumi-ryokuchi Line',None),('I','Imazatosuji','Imazatosuji Line',None),('P','Port Town','Nankō Port Town Line',None),
   ('O','Osaka Loop','JR Osaka Loop Line',None)],
 'kyoto': [('K','Karasuma','Karasuma Line',None),('T','Tōzai','Tōzai Line',None)],
 'shanghai': [(str(n),'^Line %d$'%n,'Line %d'%n,None) for n in range(1,19)]+[('浦江','Pujiang','Pujiang Line',None)],
 'shenzhen': [(r,'^Subway Line %s$'%r.replace('6B','6 Branch'),'Line %s'%r,None) for r in ['1','2','3','4','5','6','6B','7','8','9','10','11','12','13','14','16','20']],
 'hongkong': [('ISL','Island Line','Island Line',None),('TWL','Tsuen Wan','Tsuen Wan Line',None),('KTL','Kwun Tong','Kwun Tong Line',None),
   ('TKL','Tseung Kwan O','Tseung Kwan O Line',None),('TCL','Tung Chung','Tung Chung Line',None),('AEL','Airport Express','Airport Express',None),
   ('EAL','East Rail','East Rail Line',None),('TML','Tuen Ma','Tuen Ma Line',None),('SIL','South Island','South Island Line',None),
   ('DRL','Disneyland','Disneyland Resort Line',None)],
}

def _pts(part):
    x = y = 0; out = []
    for i in range(0, len(part), 2):
        x += part[i]; y += part[i+1]; out.append((x/1e5, y/1e5))
    return out

def _near(p, segs, m):  # is point p (lon,lat) within m metres of any segment
    k = math.cos(math.radians(p[1])) * 111320; q = (p[0]*k, p[1]*110540)
    for (ax, ay), (bx, by) in segs:
        a = (ax*k, ay*110540); b = (bx*k, by*110540); dx, dy = b[0]-a[0], b[1]-a[1]; L = dx*dx+dy*dy
        t = 0 if L == 0 else max(0, min(1, ((q[0]-a[0])*dx+(q[1]-a[1])*dy)/L))
        if (a[0]+t*dx-q[0])**2+(a[1]+t*dy-q[1])**2 < m*m: return True
    return False

def clean(mj):
    for cid, c in mj.get('cities', {}).items():
        keep = KEEP.get(cid)
        if not keep: continue
        lines = []
        for ref, rx, name, col in keep:
            hit = [l for l in c['lines'] if (l.get('ref') or '') == ref and re.search(rx, l.get('n') or '')]
            if not hit: continue
            parts, seen = [], set()
            for l in hit:
                for p in l['c']:
                    k = tuple(p[:4]) + (len(p),)
                    if k not in seen: seen.add(k); parts.append(p)
            lines.append({'ref': ref, 'n': name, 'col': col or next((l['col'] for l in hit if l.get('col')), '#6B7280'), 'c': parts})
        segs = []
        for l in lines:
            for p in l['c']:
                q = _pts(p); segs += list(zip(q, q[1:]))
        st, names = [], set()
        for s in c.get('st', []):
            if s[0] and s[0] not in names and _near((s[2], s[1]), segs, 220): names.add(s[0]); st.append(s)
        c['lines'], c['st'] = lines, st
    return mj
