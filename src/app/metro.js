// ---------- Metro: every day of the itinerary by metro, stop to stop: the stations, the lines, the times and when you get there ----------
// data/transit.json (tools/transit.py from OpenStreetMap: each line's stations in riding order), with the fares
// (tools/metro_fares.json) and the hours (tools/metro_hours.json) read from operators and travel guides.
// Ride times are estimates from the distance between stations; the page says so.
let MX=null;
const MXSPD=36,MXDWELL=.5,MXCHG=4,MXWALK=1.3/4.6*60,MXNEAR=1.6; // km/h between stations, min stopped, min between platforms, min a km on foot, km to a station
function mxLoad(){if(mxLoad.on)return;mxLoad.on=1;fetch('data/transit.json?v='+DATAV).then(r=>r.json()).then(d=>{MX=d;MX.G={};HOPC.clear();render()}).catch(()=>{mxLoad.on=0})}

// the networks around a trip city (Osaka · Kyoto gets both), as one graph of station × line
function mxNet(c){if(!MX||!c)return null;if(c.id in MX.G)return MX.G[c.id];
  const ids=Object.keys(MX.cities).filter(k=>{const s=MX.cities[k].st;if(!s.length)return false;let la=0,lo=0;for(const x of s){la+=x[2];lo+=x[3]}return km(c,{lat:la/s.length,lon:lo/s.length})<70});
  if(!ids.length)return MX.G[c.id]=null;
  const st=[],lines=[],sv=[];
  for(const k of ids){const C=MX.cities[k],o=st.length;for(const s of C.st)st.push({n:s[0],l:s[1],lat:s[2],lon:s[3],net:k});
    for(const L of C.lines)lines.push({...L,net:k,seq:L.seq.map(q=>q.map(i=>i+o))})}
  const H=mxHours(ids[0]),wait=H.off?H.off/2:3;
  const adj=new Map(),add=(a,b,w,k,x)=>{let v=adj.get(a);if(!v)adj.set(a,v=[]);v.push([b,w,k,x])};
  lines.forEach((L,li)=>{for(const q of L.seq)for(let j=1;j<q.length;j++){const a=q[j-1],b=q[j];if(a===b)continue;const m=MXDWELL+km(st[a],st[b])*1.05/MXSPD*60;
    add(a*256+li,b*256+li,m,'ride');add(b*256+li,a*256+li,m,'ride');(sv[a]=sv[a]||new Set).add(li);(sv[b]=sv[b]||new Set).add(li)}});
  sv.forEach((ls,s)=>{if(!ls)return;for(const a of ls)for(const b of ls)if(a!==b)add(s*256+a,s*256+b,MXCHG+wait,'chg')});
  // two stations a short walk apart (different names, one exit): a change on foot
  for(let i=0;i<st.length;i++)if(sv[i])for(let j=i+1;j<st.length;j++)if(sv[j]&&st[i].net===st[j].net){const d=km(st[i],st[j]);if(d<.3){const w=Math.max(3,d*MXWALK*1.4)+wait;
    for(const a of sv[i])for(const b of sv[j]){add(i*256+a,j*256+b,w,'walk');add(j*256+b,i*256+a,w,'walk')}}}
  return MX.G[c.id]={ids,st,lines,sv,adj,wait}}

function mxHours(k){const h=MX&&MX.hours&&MX.hours[k]||{};const o=h.ops?h.ops[0]:h;const num=v=>v==null?null:typeof v==='number'?v:(String(v).match(/\d+(\.\d+)?/g)||[]).map(Number).reduce((a,b,_,r)=>a+b/r.length,0)||null;
  return {...o,off:num(o.off)||null,ops:h.ops||[o]}}
function mxFare(k,kmr){const f=MX&&MX.fares&&MX.fares[k];if(!f)return null;const b=f.single&&f.single.bands;if(!b)return null;
  for(const [up,p] of b)if(kmr<=up)return {p,cur:f.cur};const last=b[b.length-1];return {p:last[1],cur:f.cur}}

// fastest way between two points by metro: walk to a station near A, ride, change, ride, walk from a station near B
function mxRoute(a,b,c){const N=mxNet(c);if(!N)return null;
  const near=p=>N.st.map((s,i)=>[i,km(p,s)]).filter(x=>x[1]<MXNEAR&&N.sv[x[0]]).sort((x,y)=>x[1]-y[1]).slice(0,6);
  const A=near(a),B=near(b);if(!A.length||!B.length)return {none:1};
  const goal=new Map(B.map(([i,d])=>[i,d]));const dist=new Map(),prev=new Map(),Q=[];
  const push=(s,d)=>{Q.push([d,s]);let i=Q.length-1;while(i){const p=(i-1)>>1;if(Q[p][0]<=Q[i][0])break;[Q[p],Q[i]]=[Q[i],Q[p]];i=p}};
  const pop=()=>{const t=Q[0],l=Q.pop();if(Q.length){Q[0]=l;let i=0;for(;;){const a=2*i+1,b=a+1;let m=i;if(a<Q.length&&Q[a][0]<Q[m][0])m=a;if(b<Q.length&&Q[b][0]<Q[m][0])m=b;if(m===i)break;[Q[m],Q[i]]=[Q[i],Q[m]];i=m}}return t};
  for(const [i,d] of A)for(const li of N.sv[i]){const s=i*256+li,w=d*MXWALK+N.wait;if(w<(dist.get(s)??1e9)){dist.set(s,w);prev.set(s,null);push(s,w)}}
  let best=null,bestT=1e9;
  while(Q.length){const [d,s]=pop();if(d>(dist.get(s)??1e9))continue;if(d>bestT)break;const si=s>>8;
    if(goal.has(si)){const t=d+goal.get(si)*MXWALK;if(t<bestT){bestT=t;best=s}}
    for(const [n,w,k] of N.adj.get(s)||[]){const nd=d+w;if(nd<(dist.get(n)??1e9)){dist.set(n,nd);prev.set(n,[s,k,w]);push(n,nd)}}}
  if(best==null)return {none:1};
  const path=[];for(let s=best;s!=null;){const p=prev.get(s);path.unshift([s,p]);s=p?p[0]:null}
  const s0=path[0][0]>>8,sN=best>>8,w0=km(a,N.st[s0]),wN=km(b,N.st[sN]);
  const legs=[];let cur=null;
  for(const [s,p] of path){const si=s>>8,li=s&255;if(!p){cur={line:li,stops:[si],min:0};continue}
    if(p[1]==='ride'){if(!cur||cur.line!==li){cur&&cur.stops.length>1&&legs.push(cur);cur={line:li,stops:[p[0]>>8],min:0}}cur.stops.push(si);cur.min+=p[2]}
    else{if(cur&&cur.stops.length>1)legs.push(cur);legs.push({chg:p[1],at:p[0]>>8,to:si,min:p[2]});cur={line:li,stops:[si],min:0}}}
  if(cur&&cur.stops.length>1)legs.push(cur);
  // a change with no ride after it (or before it) is noise from the search: drop it
  const L=legs.filter((g,k)=>!g.chg||(legs[k-1]&&!legs[k-1].chg&&legs[k+1]&&!legs[k+1].chg));
  const rides=L.filter(g=>!g.chg);if(!rides.length)return {none:1};
  for(const r of rides){let k=0;for(let j=1;j<r.stops.length;j++)k+=km(N.st[r.stops[j-1]],N.st[r.stops[j]]);r.km=k*1.05;r.dir=mxDir(N,r)}
  const kmr=rides.reduce((s,r)=>s+r.km,0);
  return {N,legs:L,rides,walkIn:{st:s0,km:w0,min:Math.max(1,Math.round(w0*MXWALK))},walkOut:{st:sN,km:wN,min:Math.max(1,Math.round(wN*MXWALK))},
    wait:N.wait,total:bestT,kmr,fare:mxFare(N.st[s0].net,kmr)}}
// which way the train goes: its last station that way, or on a loop line the next station
function mxDir(N,r){const L=N.lines[r.line],a=r.stops[0],b=r.stops[1];
  for(const q of L.seq){const i=q.indexOf(a),j=q.indexOf(b);if(i<0||j<0)continue;const loop=q[0]===q[q.length-1];
    if(loop)return {loop:1,st:b};return {st:j>i?q[q.length-1]:q[0]}}
  return {st:r.stops[r.stops.length-1]}}

// how the group gets from one stop to the next: what someone chose (the next stop's `go`: walk, metro or didi), else a suggestion:
// a car runs about 25 km/h in town and 60 km/h past the first 15 km (expressways out of town). On foot under about 2 km, the metro when one runs between them, else DiDi (a taxi in Japan). Used by the plan, the map and this tab.
const HOPC=new Map();
const carMinK=k=>Math.round((k<=15?k/25:.6+(k-15)/60)*60+5);
function hopPlan(a,b,c){c=c||cityById(b.city)||cityById(a.city);const k=km(a,b)*1.3,walkMin=Math.max(1,Math.round(k/4.5*60)),carMin=carMinK(k);
  let R=null;if(c&&k>=1.2){if(!MX)mxLoad();else{const key=c.id+':'+a.lat.toFixed(5)+','+a.lon.toFixed(5)+'>'+b.lat.toFixed(5)+','+b.lon.toFixed(5);
    R=HOPC.get(key);if(R===undefined){R=mxRoute(a,b,c);if(!R||R.none)R=null;HOPC.set(key,R)}}}
  const auto=k<2?'walk':R?'metro':'didi',want=b.go||auto,mode=want==='metro'&&!R?(k<2?'walk':'didi'):want;
  return {mode,auto,chosen:!!b.go,noMetro:want==='metro'&&!R&&!!MX,min:mode==='walk'?walkMin:mode==='metro'?Math.round(R.total):carMin,km:k,R,walkMin,carMin,jp:!!(c&&c.country==='Japan'),c}}
// a metro hop door to door: the walk to the station, the lines, the walk from the last one ("walk 9 min, Line 14, walk 6 min")
const hopWalks=R=>`walk ${R.walkIn.min} min, ${R.rides.map(r=>R.N.lines[r.line].n).join(', ')}, walk ${R.walkOut.min} min`;
// a ride along its line's own track (data/metro.json, the lines the map draws), station to station. Between two stations the track
// is cut from the line's piece that runs past both; straight only where no shape is known (a city with no line shapes yet, or a
// station too far from its line). [[lon,lat],...]; kept on the ride once the shapes have loaded
function mxTrack(net,ref){if(!METRO||!METRO.cities)return null;const k=net+'|'+ref;if(mxTrack.c.has(k))return mxTrack.c.get(k);
  const C=METRO.cities[net],L=C&&(C.lines||[]).find(l=>String(l.ref)===String(ref));
  const ps=L?(L.c||[]).map(p=>{const q=[];let x=0,y=0;for(let i=0;i<p.length;i+=2){x+=p[i];y+=p[i+1];q.push([x/1e5,y/1e5])}return q}).filter(q=>q.length>1):[];
  mxTrack.c.set(k,ps);return ps}
mxTrack.c=new Map();
// where a point falls on a polyline: the segment, the point on it, metres off it and metres along it
function mxProj(q,p){const kx=111320*Math.cos(p[1]*Math.PI/180),ky=110574;let best=null,acc=0;
  for(let i=1;i<q.length;i++){const A=q[i-1],B=q[i],ax=(B[0]-A[0])*kx,ay=(B[1]-A[1])*ky,px=(p[0]-A[0])*kx,py=(p[1]-A[1])*ky,L2=ax*ax+ay*ay,t=L2?Math.max(0,Math.min(1,(px*ax+py*ay)/L2)):0,d=Math.hypot(px-ax*t,py-ay*t),sl=Math.sqrt(L2);
    if(!best||d<best.d)best={i,d,s:acc+sl*t,pt:[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t]};acc+=sl}
  if(best)best.len=acc;return best}
// the track between two stations on one piece of line, the short way round on a loop
function mxCut(q,a,b){const n=q.length,loop=gdist(q[0],q[n-1])<40,fw=Math.abs(b.s-a.s);let pts;
  if(loop&&a.len-fw<fw)pts=a.s>b.s?[a.pt,...q.slice(a.i),...q.slice(1,b.i),b.pt]:[a.pt,...q.slice(0,a.i).reverse(),...q.slice(b.i,n-1).reverse(),b.pt];
  else pts=a.s<=b.s?[a.pt,...q.slice(a.i,b.i),b.pt]:[a.pt,...q.slice(b.i,a.i).reverse(),b.pt];
  let m=0;for(let k=1;k<pts.length;k++)m+=gdist(pts[k-1],pts[k]);return {pts,m}}
function mxShape(N,r){if(r.geo)return r.geo;const L=N.lines[r.line],S=r.stops.map(i=>N.st[i]),parts=mxTrack(S[0].net,L.ref);
  const out=[];for(let j=1;j<S.length;j++){const p=[S[j-1].lon,S[j-1].lat],q=[S[j].lon,S[j].lat],direct=gdist(p,q);let best=null;
    for(const part of parts||[]){const a=mxProj(part,p),b=mxProj(part,q);if(!a||!b||a.d>300||b.d>300)continue;const c=mxCut(part,a,b);
      if(c.m>direct*3+800)continue;const sc=a.d+b.d+c.m*.05;if(!best||sc<best.sc)best={sc,pts:c.pts}}
    const seg=best?best.pts:[p,q];out.push(...(out.length?seg.slice(1):seg))}
  if(parts)r.geo=out;return out}
// a walk at either end of a metro hop (or between two stations): along the streets once they have loaded, straight until then
function mxWalk(p,q){if(gdist(p,q)<80)return [p,q];const rt=typeof hopRoute==='function'?hopRoute({lon:p[0],lat:p[1]},{lon:q[0],lat:q[1]},'foot'):null;return rt?rt.pts:[p,q]}
// a metro hop as the pieces it is travelled in, [lon,lat] points: walk to the first station, each ride along its track,
// a walk between two rides when the change is on foot, and the walk from the last station
function hopPieces(H,a,b){const N=H.R.N,out=[];let at=[a.lon,a.lat];
  for(const r of H.R.rides){const g=mxShape(N,r),s0=N.st[r.stops[0]],w=mxWalk(at,[s0.lon,s0.lat]);out.push({walk:1,ll:[...w,g[0]]},{r,ll:g});at=g[g.length-1]}
  const z=N.st[H.R.rides[H.R.rides.length-1].stops.slice(-1)[0]],w=mxWalk([z.lon,z.lat],[b.lon,b.lat]);out.push({walk:1,ll:[at,...w]});return out}
// one hop drawn on the map the way it is travelled: a metro ride along its line's track in the line's colour with a dotted walk at each end,
// a walk along the streets (dotted), a DiDi along the roads; straight only until the streets have loaded. scr(lon,lat) gives screen points
function hopSvg(a,b,scr,col){const H=hopPlan(a,b),line=(pts,c,w,dash)=>{if(pts.length<2)return '';const d='M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L');
    return `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w+4}" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${dash?' stroke-dasharray="0.1 6.5"':''}/>`};
  const A=scr(a.lon,a.lat),B=scr(b.lon,b.lat);
  if(H.mode==='metro'){const N=H.R.N;let s='';
    for(const pc of hopPieces(H,a,b)){const q=pc.ll.map(p=>scr(p[0],p[1]));s+=pc.walk?line(q,col,3.2,1):line(q,N.lines[pc.r.line].col||'#475569',4.6)}return s}
  const rt=typeof hopRoute==='function'?hopRoute(a,b,H.mode==='walk'?'foot':'car'):null;
  return line(rt?rt.pts.map(q=>scr(q[0],q[1])):[A,B],col,H.mode==='walk'?3.2:3.4,H.mode==='walk')}
// ---------- the day's metro rides as costs in the Trip sheet ----------
// The stops of a day in time order, as the map joins them (the same filter as the day route in map.js)
function dayStopsOf(d){return dayRoute(d)}
// each hop the plan takes by metro (chosen, or suggested by hopPlan) with its single fare for one person: the fare table's band
// for the distance ridden, or, where a city publishes only a range (Kyoto), the middle of it as an estimate. A hop whose ride
// was already saved as an item of the day (Save to Day) is left out, so nothing counts twice
function dayMetro(d){const ds=dayStopsOf(d),out=[];
  for(let k=1;k<ds.length;k++){const a=ds[k-1],b=ds[k],H=hopPlan(a,b);if(H.mode!=='metro'||!H.R)continue;
    if(T.items.some(i=>i.kind==='ride'&&i.legOf===b.id&&dayOfItem(i)===d))continue;
    let f=H.R.fare,est=false;if(!f){const s=MX&&MX.fares&&MX.fares[H.R.N.st[H.R.walkIn.st].net],S=s&&s.single;if(S&&S.min!=null){f={p:Math.round((S.min+(S.max||S.min))/2),cur:s.cur};est=true}}
    out.push({a,b,H,fare:f,est,cop:f?toCOP(f.p,f.cur):null})}
  return out}
const metroDayEach=d=>dayMetro(d).reduce((s,x)=>s+(x.cop||0),0);
// a day in a city with nothing planned yet still has metro rides: MX_DAY rides at the fare of a typical ride (MX_KM km on the
// city's own fare table, or the middle of its range where it publishes only a range), counted as an estimate until the day
// has stops. A city with no metro (Zhangjiajie) has none
const MX_DAY=4,MX_KM=7;
function metroTypical(c){if(!MX||!c||c.travel||c.open)return null;const N=mxNet(c);if(!N)return null;
  const cen=k=>{const s=MX.cities[k].st;let la=0,lo=0;for(const x of s){la+=x[2];lo+=x[3]}return {lat:la/s.length,lon:lo/s.length}};
  const k=N.ids.slice().sort((a,b)=>km(c,cen(a))-km(c,cen(b)))[0],f=MX.fares&&MX.fares[k],S=f&&f.single;if(!S)return null;
  let fr=mxFare(k,MX_KM);if(!fr&&S.min!=null)fr={p:Math.round((S.min+(S.max||S.min))/2),cur:f.cur};if(!fr)return null;
  return {...fr,net:k,cop:toCOP(fr.p,fr.cur)}}
function metroEstDays(c){const s=cityStarts()[c.id];if(s==null||c.travel||c.open)return 0;let n=0;for(let d=s;d<s+Math.max(0,c.nights);d++)if(cityOnDay(d)===c&&!dayStopsOf(d).length)n++;return n}
function metroCityEst(c){const t=metroTypical(c);return t&&t.cop?metroEstDays(c)*MX_DAY*t.cop:0}
function metroCityEach(c){const s=cityStarts()[c.id];if(s==null||c.travel||c.open)return 0;let v=metroCityEst(c);for(let d=s;d<=s+Math.max(0,c.nights);d++)if(cityOnDay(d)===c)v+=metroDayEach(d);return v}
function metroEach(){let v=0;for(let d=1;d<=tripDays();d++)v+=metroDayEach(d);for(const c of T.cities)v+=metroCityEst(c);return v}
// the estimate in words: "4 rides a day · 2 days · about ¥210 each · estimate"
function metroEstSub(c){const t=metroTypical(c),n=metroEstDays(c);if(!t||!n)return '';const sym=t.cur==='JPY'||t.cur==='CNY'?'¥':t.cur+' ';
  return `${MX_DAY} rides a day · ${n} day${n>1?'s':''} with nothing planned · about ${sym}${fmtN(t.p)} each · estimate`}
// one metro hop as a row of the sheet: from and to, the lines, the fare in its own money
function metroRow(x){const H=x.H,lines=H.R.rides.map(r=>H.R.N.lines[r.line].n).join(', '),sym=x.fare?(x.fare.cur==='JPY'||x.fare.cur==='CNY'?'¥':x.fare.cur+' '):'';
  const nm=i=>i.kind==='stay'?stayShort(i):i.title;return {name:'Metro · '+nm(x.a)+' → '+nm(x.b),sub:lines+(x.fare?' · '+(x.est?'about ':'')+sym+fmtN(x.fare.p)+' each':' · fare not known'),each:x.cop}}
const hopIcon=m=>m==='walk'?'walk':m==='metro'?'metro':'taxi';
const hopName=(m,jp)=>m==='walk'?'Walk':m==='metro'?'Metro':jp?'Taxi':'DiDi';
// the hop in words: "12 min walk · 0.9 km", "Metro 19 min · Line 2, Line 10", "DiDi 14 min · 5 km"
function hopTxt(H){const kk=H.km<10?H.km.toFixed(1):Math.round(H.km);if(H.mode==='walk')return `${H.min} min walk · ${kk} km`;
  if(H.mode==='metro')return `Metro ${H.min} min · ${hopWalks(H.R)}`;return `${hopName('didi',H.jp)} ${H.min} min · ${kk} km`}
// the three ways for one hop as chips, the one in use filled; metro left out when no line runs between the two
function hopWays(b,H){const ways=[['walk',H.walkMin,H.km<6],['metro',H.R?Math.round(H.R.total):null,!!H.R],['didi',H.carMin,H.km>=.5]].filter(w=>w[2]||H.mode===w[0]);
  return `<div class="hways" role="group" aria-label="How to get to ${esc(b.title)}">${ways.map(([m,min])=>`<button class="chip${H.mode===m?' on':''}" data-act="hopgo" data-id="${b.id}" data-m="${m}" aria-pressed="${H.mode===m}">${ic(hopIcon(m),13,2.3)}${hopName(m,H.jp)}${min!=null?` <em>${min} min</em>`:''}</button>`).join('')}</div>${H.noMetro?'<div class="k">No metro line runs between these two.</div>':''}`}
// a metro hop as tickets, one per train: the stations in English and as written on the signs, the times, the line in its colour,
// which way it goes, the stations on the way, and the fare on the first one
function hopTickets(H,dep){const R=H.R,N=R.N,Hr=mxHours(N.ids[0]),late=m=>m!=null&&m<180?m+1440:m,last=late(toMin(String(Hr.last||'').split('-')[0]));
  let t=dep!=null?dep+R.walkIn.min+R.wait:null,k=0;const out=[],code=s=>s.l&&s.l.length<=6?s.l:s.n;
  for(const g of R.legs){if(g.chg){if(t!=null)t+=g.min;continue}
    const L=N.lines[g.line],a=N.st[g.stops[0]],z=N.st[g.stops[g.stops.length-1]],n=g.stops.length-1,t1=t!=null?t+g.min:null,mid=g.stops.slice(1,-1).map(i=>N.st[i].n);
    const way=g.dir.loop?'Towards '+N.st[g.dir.st].n+', loop line':'Towards '+N.st[g.dir.st].n;
    const st=t!=null&&last!=null&&t>last?`After the last train (about ${String(Hr.last).replace('-','–')}): take a ${hopName('didi',H.jp)}`:way;
    const lastRide=g===R.rides[R.rides.length-1],note=[k===0?`Walk ${R.walkIn.min} min to ${a.n}`:`Change to ${L.n} at ${a.n}`,mid.length?'via '+mid.join(', '):'',lastRide?`then walk ${R.walkOut.min} min`:''].filter(Boolean).join(' · ');
    out.push(tkCard({on:false,attrs:`style="--tk:${L.col||'#475569'}"`,fromName:a.n,fromCode:code(a),fromTime:t!=null?toHHMM(t):'',toName:z.n,toCode:code(z),toTime:t1!=null?toHHMM(t1):'',
      midTop:esc(L.n),icon:'metro',dur:`${n} stop${n===1?'':'s'} · ${Math.round(g.min)} min`,extra:`<div class="tkst">${esc(note)}</div>`,status:esc(st),price:k===0&&R.fare?'¥'+fmtN(R.fare.p):''}));
    if(t!=null)t=t1;k++}
  return `<div class="tklist hoptk">${out.join('')}</div>`}
ACT.hopgo=t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i)return;const m=t.dataset.m;if(i.go===m)return;change(()=>{i.go=m},{text:hopName(m,(cityById(i.city)||{}).country==='Japan')+' to '+i.title,ref:i.id})};
// the hop's ways as the app's choice list (the desktop day track): each with its minutes, the metro with its lines
ACT.hopmenu=t=>{const b=T.items.find(x=>x.id===t.dataset.id),a=T.items.find(x=>x.id===t.dataset.a);if(!a||!b)return;const H=hopPlan(a,b);
  selMenu(t,[{v:'walk',i:ic('walk',15,2.2),b:'Walk',s:H.walkMin+' min · '+H.km.toFixed(1)+' km',on:H.mode==='walk',off:H.km>=6},
    {v:'metro',i:ic('metro',15,2.2),b:'Metro',s:H.R?Math.round(H.R.total)+' min · '+hopWalks(H.R)+(H.R.fare?' · ¥'+H.R.fare.p:''):'No line runs between these two',on:H.mode==='metro',off:!H.R},
    {v:'didi',i:ic('taxi',15,2.2),b:hopName('didi',H.jp),s:H.carMin+' min · '+H.km.toFixed(1)+' km',on:H.mode==='didi',off:H.km<.5}],
    m=>ACT.hopgo({dataset:{id:b.id,m}}))};
ACT.hopx=t=>{UI.hopx=UI.hopx===t.dataset.id?null:t.dataset.id;render()};

// ---------- a city's metro in Explore (the Metro tab of a city page): when trains run, what a ride costs, passes, paying, and its lines ----------
// g is the guide's city; the lines the plan's metro hops use in that city come first
const gMetro=g=>{if(!MX){mxLoad();return null}return mxNet({id:'g:'+g.id,lat:g.ll[0],lon:g.ll[1]})};
function mxCity(g,N){const c=gNearTrip(g)||{nights:0,id:''};const H=mxHours(N.ids[0]),f=MX.fares&&MX.fares[N.ids[0]]||{},S=f.single||{},rng=v=>String(v).replace('-','–');
  const used=new Set();for(let k=0;k<(c.nights||0);k++){const its=T.items.filter(i=>dayOfItem(i)===cityStarts()[c.id]+k&&i.lat!=null&&!['ride','flight','train'].includes(i.kind)&&(!i.grp||isChosen(i))).sort((a,b)=>(toMin(a.t)??9999)-(toMin(b.t)??9999));
    for(let j=1;j<its.length;j++){const P=hopPlan(its[j-1],its[j],c);if(P.mode==='metro')for(const r of P.R.rides)used.add(r.line)}}
  const lines=N.lines.map((L,i)=>({L,i})).sort((a,b)=>used.has(b.i)-used.has(a.i)),open=lines.find(x=>UI.mvl===g.id+':'+x.i);
  const src=[...new Set([...H.ops.flatMap(o=>[].concat(o.u||[])),...[].concat(S.u||[])])].slice(0,3),host=u=>u.replace(/^https?:\/\/(www\.)?/,'').split('/')[0];
  const seen=f.seen?new Date(f.seen+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'}):'';
  return `<div class="gmx"><div class="idc"><div class="row"><b>${esc(g.n)}</b><span class="k">${N.lines.length} lines · ${N.st.filter((_,i)=>N.sv[i]).length} stations</span></div>
    <div class="sl">Trains run</div>${H.ops.map(o=>`<div class="mvrow"><span>${esc(o.n||'Metro')}</span>${o.first?`<b>${esc(o.first)} – ${esc(rng(o.last||'?'))}</b>`:'<span class="k">times not found</span>'}</div>`).join('')}
    ${H.ops[0].peak!=null||H.ops[0].off!=null?`<div class="k">${[H.ops[0].peak!=null?`Every ${rng(H.ops[0].peak)} min at rush hour`:'',H.ops[0].off!=null?`${rng(H.ops[0].off)} min otherwise`:''].filter(Boolean).join(', ')}</div>`:''}
    ${S.min!=null||S.how?`<div class="sl">A ride costs</div><div class="mvrow"><span>${S.min!=null?'By distance':esc(S.how.split(/\.\s/)[0])}</span>${S.min!=null?`<b>¥${fmtN(S.min)}${S.max?'–'+fmtN(S.max):' and up'}</b>`:''}</div>`:''}
    ${(f.pass||[]).length?`<div class="sl">Passes</div>${f.pass.map(p=>`<div class="mvrow"><span>${esc(p.n)}</span>${typeof p.pr==='number'?`<b>¥${fmtN(p.pr)}</b>`:''}</div>`).join('')}`:''}
    ${f.pay?`<div class="sl">Paying</div><div class="mvtx">${esc(f.pay.split(/;\s|\.\s/)[0])}.</div>`:''}
    <div class="k">From ${src.map(u=>`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(host(u))}</a>`).join(', ')||'travel guides'}${seen?', '+esc(seen):''}. Times between stations are estimates; stations © OpenStreetMap.</div></div>
  <div class="idc"><div class="row"><b>Lines</b>${used.size?`<span class="k">${used.size} on your days</span>`:''}</div>
    <div class="hways">${lines.map(({L,i})=>`<button class="chip${open&&open.i===i?' on':''}" data-act="mvl" data-k="${g.id}:${i}"><span class="tdot" style="background:${L.col||'#475569'}"></span>${esc(L.n)}</button>`).join('')}</div>
    ${open?`<div class="mvtx">${open.L.seq[0].map(s=>esc(N.st[s].n)+(N.st[s].l?' '+esc(N.st[s].l):'')).join(' · ')}</div>`:''}</div></div>`}

ACT.mvl=t=>{UI.mvl=UI.mvl===t.dataset.k?null:t.dataset.k;renderExplore()};
