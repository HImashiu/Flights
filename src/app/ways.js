// ---------- ways: how a route becomes a line on the map ----------
// A route arrives as points from the streets, the metro's track or the railway. Before it is drawn it is made clean (no hairpins, fewer
// points, corners rounded), and the ways of one day are laid out together: a street walked twice is drawn once, and two different ways
// along the same street run side by side. The printed book uses the same helpers (pdfday.js).
function wayRound(P,r){if(!P||P.length<3)return P;const R=[P[0]];for(let i=1;i<P.length-1;i++){const a=P[i-1],b=P[i],c=P[i+1],l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]);if(!l1||!l2){R.push(b);continue}
    const t1=Math.min(r,l1*.45)/l1,t2=Math.min(r,l2*.45)/l2,p1=[b[0]-(b[0]-a[0])*t1,b[1]-(b[1]-a[1])*t1],p2=[b[0]+(c[0]-b[0])*t2,b[1]+(c[1]-b[1])*t2];
    for(let j=0;j<=4;j++){const t=j/4,u=1-t;R.push([u*u*p1[0]+2*u*t*b[0]+t*t*p2[0],u*u*p1[1]+2*u*t*b[1]+t*t*p2[1]])}}R.push(P[P.length-1]);return R}
// fewer points: whatever strays less than tol from the line between its neighbours goes
function wayThin(P,tol){const n=P.length;if(n<3)return P;const keep=new Uint8Array(n);keep[0]=keep[n-1]=1;const st=[[0,n-1]];
  while(st.length){const [s,e]=st.pop(),a=P[s],b=P[e],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);let mi=-1,md=tol;
    for(let i=s+1;i<e;i++){const d=L<1e-6?Math.hypot(P[i][0]-a[0],P[i][1]-a[1]):Math.abs((P[i][0]-a[0])*dy-(P[i][1]-a[1])*dx)/L;if(d>md){md=d;mi=i}}
    if(mi>0){keep[mi]=1;st.push([s,mi],[mi,e])}}
  return P.filter((p,i)=>keep[i])}
// a route's screen path made clean: no hairpins or little back-and-forth bits, fewer points, corners rounded over a few pixels only,
// so a line that turns at a crossing stays on the street and never cuts the block
function wayClean(Q,tol,r){if(!Q||Q.length<3)return Q;tol=tol||3.2;let P=[Q[0]];for(const q of Q)if(Math.hypot(q[0]-P[P.length-1][0],q[1]-P[P.length-1][1])>1.5)P.push(q);if(P.length<2)return [Q[0],Q[Q.length-1]];
  const last=Q[Q.length-1];if(P[P.length-1]!==last)P[P.length-1]=last;
  for(let pass=0;pass<4;pass++){let ch=false;for(let i=1;i<P.length-1;i++){const a=P[i-1],b=P[i],c=P[i+1],u=[b[0]-a[0],b[1]-a[1]],w=[c[0]-b[0],c[1]-b[1]],lu=Math.hypot(...u),lw=Math.hypot(...w);
      if(!lu||!lw)continue;const cs=(u[0]*w[0]+u[1]*w[1])/(lu*lw);if(cs<-.35&&Math.min(lu,lw)<(tol>4?70:40)){P.splice(i,1);i--;ch=true}}if(!ch)break}
  return wayRound(wayThin(P,tol),r||6)}
// a line as points every step pixels along it
function waySamp(Q,st){const R=[Q[0]];let carry=0;for(let i=1;i<Q.length;i++){const a=Q[i-1],b=Q[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);let d=st-carry;while(d<=L){R.push([a[0]+(b[0]-a[0])*d/L,a[1]+(b[1]-a[1])*d/L]);d+=st}carry=L-(d-st)}if(R.length<2||R[R.length-1]!==Q[Q.length-1])R.push(Q[Q.length-1]);return R}
// how wide each way is drawn: a ride, a taxi, a guided walk (a trail), a plain walk
const WAYW={ride:6,car:4.6,trail:6.4,walk:4.6};
// lay the ways of a day out together. W: [{t,col,q:[[x,y],…]}], the most important first; each gets .pts (its whole line) and .runs (the
// parts to draw). On foot, a stretch already on the map is not drawn again; beside another kind of way it keeps its own lane.
function wayLay(W){const S=4,C=16,G=new Map(),ck=(x,y)=>Math.floor(x/C)*1e6+Math.floor(y/C);
  const put=e=>{const k=ck(e.x,e.y);let l=G.get(k);if(!l)G.set(k,l=[]);l.push(e)};
  const near=(x,y,tx,ty,r,par,ok)=>{let b=null,bd=r;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const l=G.get(ck(x+dx*C,y+dy*C));if(l)for(const e of l){const d=Math.hypot(e.x-x,e.y-y);if(d<bd&&Math.abs(e.tx*tx+e.ty*ty)>par&&ok(e)){bd=d;b=e}}}return b};
  const dirs=Z=>Z.map((p,i)=>{const a=Z[Math.max(0,i-2)],b=Z[Math.min(Z.length-1,i+2)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;return [dx/L,dy/L]});
  W.forEach((w,wi)=>{const foot=w.t==='walk'||w.t==='trail',k=foot?'foot':w.t+(w.col||''),Q=wayClean(w.q,foot?2.4:1.6,w.t==='ride'?12:8);
    w.pts=Q;w.runs=[];if(!Q||Q.length<2||plen(Q)<3)return;let Z=waySamp(Q,S),D=dirs(Z);const n=Z.length,keep=new Uint8Array(n).fill(1);
    // the same street a second time
    const own=[];for(let i=0;i<n;i++){const [x,y]=Z[i],[tx,ty]=D[i];if(near(x,y,tx,ty,foot?7.5:5,.72,e=>e.k===k&&!(e.w===wi&&e.i>i-12)))keep[i]=0;else{const e={x,y,tx,ty,k,w:wi,i,t:w.t};own.push(e);put(e)}}
    const flat=(v,m)=>{for(let i=0;i<n;){let j=i;while(j<n&&keep[j]===keep[i])j++;if(keep[i]===v&&j-i<m&&!(v===1&&i===0&&j===n))keep.fill(1-v,i,j);i=j}};flat(0,4);flat(1,5);
    for(const e of own){const l=G.get(ck(e.x,e.y));l.splice(l.indexOf(e),1)}
    // beside another way on the same street: a lane of its own, on the side it comes from
    const X=new Array(n).fill(null);for(let i=0;i<n;i++){if(!keep[i])continue;const [x,y]=Z[i],[tx,ty]=D[i];
      const e=near(x,y,tx,ty,9,.85,e=>e.k!==k);if(!e)continue;const g=(WAYW[w.t]+WAYW[e.t])/2+2.6,nx=-e.ty,ny=e.tx,l=(x-e.x)*nx+(y-e.y)*ny;if(Math.abs(l)<g)X[i]={nx,ny,l,g}}
    let M=null;for(let i=0;i<n;){if(!X[i]){i++;continue}let j=i,gap=0,last=i;while(j<n&&gap<5){if(X[j]){last=j;gap=0}else gap++;j++}
      if(last-i>=4){let s=0;const a=X[i],b=X[last],lat=(q,X0,p)=>(q[0]-p[0])*X0.nx+(q[1]-p[1])*X0.ny+X0.l;
        for(let h=1;h<=10;h++){if(i-h>=0)s+=lat(Z[i-h],a,Z[i]);if(last+h<n){const v=lat(Z[last+h],b,Z[last]);s+=a.nx*b.nx+a.ny*b.ny<0?-v:v}}
        if(Math.abs(s)<6)s=0,X.slice(i,last+1).forEach(x=>{if(x)s+=x.l});const sd=s<0?-1:1;M=M||Z.map(()=>[0,0]);let pv=a,flip=1;
        for(let h=i;h<=last;h++){const x=X[h]||pv;if(x!==pv&&x.nx*pv.nx+x.ny*pv.ny<0)flip=-flip;pv=x;const m=sd*flip*x.g-x.l;M[h]=[x.nx*m,x.ny*m]}}
      i=last+1}
    if(M){for(let pass=0;pass<2;pass++){const N=M.map(()=>[0,0]);for(let i=0;i<n;i++){let sx=0,sy=0,c=0;for(let h=-4;h<=4;h++){const q=M[clamp(i+h,0,n-1)];sx+=q[0];sy+=q[1];c++}N[i]=[sx/c,sy/c]}M=N}
      Z=Z.map((p,i)=>{const f=Math.min(1,i/6,(n-1-i)/6);return [p[0]+M[i][0]*f,p[1]+M[i][1]*f]});D=dirs(Z);w.pts=wayRound(wayThin(Z,.7),8)}
    for(let i=0;i<n;){if(!keep[i]){i++;continue}let j=i;while(j<n&&keep[j])j++;
      // a part that starts or ends on a street already drawn reaches it, so the two read as one path
      const R=Z.slice(Math.max(0,i-1),Math.min(n,j+1));if(R.length>1)w.runs.push(M||i>0||j<n?wayRound(wayThin(R,.7),8):Q);i=j}
    for(let i=0;i<n;i++)if(keep[i])put({x:Z[i][0],y:Z[i][1],tx:D[i][0],ty:D[i][1],k,w:wi,i,t:w.t})});
  return W}
// the ways of the day on screen, each with .pts and .runs: laid out once for each quarter step of zoom, then only moved and scaled, so
// panning and zooming stay smooth. Rides are laid first, then taxis, guided walks and plain walks
const WAYC=new Map(),WAYO={ride:0,car:1,trail:2,walk:3};
function wayDay(id,A){for(const w of A)if(!(w.t in WAYO)||w.guess||w.ll.length<2){w.pts=w.ll.map(q=>scr(q[0],q[1]));if(w.t==='rail')w.pts=wayClean(w.pts,1.4,26);w.runs=w.guess?[w.pts]:[]}
  const W=A.filter(w=>!w.runs||!w.pts).sort((p,q)=>WAYO[p.t]-WAYO[q.t]);if(!W.length)return A;const zc=Math.round(MAP.z*4)/4,w0=256*2**zc,o=W[0].ll[0],[ox,oy]=wxy(o[0],o[1]);
  const key=id+'|'+W.map(w=>w.t+(w.col||'')+w.ll.length+':'+w.ll[0].map(v=>v.toFixed(4))+w.ll[w.ll.length-1].map(v=>v.toFixed(4))).join(';');let C=WAYC.get(id);if(!C||C.k!==key){if(WAYC.size>6)WAYC.clear();WAYC.set(id,C={k:key,m:new Map()})}
  let L=C.m.get(zc);if(!L){L=wayLay(W.map(w=>({t:w.t,col:w.col,q:w.ll.map(p=>{const [x,y]=wxy(p[0],p[1]);return [(x-ox)*w0,(y-oy)*w0]})})));if(C.m.size>12)C.m.clear();C.m.set(zc,L)}
  const s=2**(MAP.z-zc),[sx,sy]=scr(o[0],o[1]),at=Q=>Q.map(p=>[p[0]*s+sx,p[1]*s+sy]);
  W.forEach((w,i)=>{w.pts=at(L[i].pts);w.runs=L[i].runs.map(at)});return A}
// drawn the way a transit map draws a route: a ride is a solid band in its line's colour on a white edge with a soft shadow, with small
// white stops along it and its carriage running the way you go; a taxi is a plain dark line with its car; on foot is always dots: grey for
// the way between two stops, white on a green trail for a guided walk; a fine dotted line is only a look at something.
// Returns the paths, the vehicles (to go on top) and the lines the base map's names should keep clear of
const WALKC='#5B6B7F',WALKR='#16A34A',CARC='#3A404C';
function waySight(Q){const d=pathD(Q);return `<path d="${d}" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/><path class="rdots" d="${d}" stroke="${INK}" stroke-width="2" stroke-dasharray="0 6" stroke-linecap="round" fill="none"/>`}
function waySvg(A,id){let s='',v='';const over=[],RC='stroke-linecap="round" stroke-linejoin="round" fill="none"',P=t=>A.map((w,k)=>[w,k]).filter(([w])=>w.t===t&&w.runs);
  const lay=(R,col,w,cas,sh)=>R.map(pathD).map(d=>(sh?`<path d="${d}" stroke="${INK}" stroke-opacity=".16" stroke-width="${cas+3}" ${RC} transform="translate(0 1.5)"/>`:'')+`<path d="${d}" stroke="#fff" stroke-width="${cas}" ${RC}/><path class="rsolid" pathLength="1" d="${d}" stroke="${col}" stroke-width="${w}" ${RC}/>`).join('');
  const dots=(R,w,cas,col,st)=>R.map(pathD).map(d=>(cas?`<path class="rdots" d="${d}" stroke="#fff" stroke-width="${cas}" stroke-dasharray="0 ${st}" ${RC}/>`:'')+`<path class="rdots" d="${d}" stroke="${col}" stroke-width="${w}" stroke-dasharray="0 ${st}" ${RC}/>`).join(''),
    ghost=(w,h)=>w.guess?`<g opacity=".4">${h}</g>`:h,run=(w,k,mode,col,wd)=>{if(w.runs.length===1&&!w.guess)v+=vehicleOn(pathD(w.runs[0]),mode,col,plen(w.runs[0]),wd,id+mode+k)};
  for(const [w] of P('sight'))s+=waySight(w.pts);
  for(const [w] of P('walk'))s+=ghost(w,dots(w.runs,WAYW.walk,8.2,WALKC,9));
  for(const [w] of P('trail'))s+=w.guess?ghost(w,dots(w.runs,WAYW.walk,8.2,WALKR,9)):lay(w.runs,WALKR,WAYW.trail,10.4)+dots(w.runs,2.4,0,'#fff',8);
  for(const [w,k] of P('car')){s+=w.guess?ghost(w,dots(w.runs,3,7,CARC,8)):lay(w.runs,CARC,WAYW.car,8.6);run(w,k,'car',CARC,WAYW.car+1)}
  for(const [w,k] of P('rail')){const d=pathD(w.pts);s+=`<path d="${d}" stroke="#fff" stroke-width="${LW+4}" ${RC}/>`;v+=vehicleLine(d,'train',TRAINC,plen(w.pts),LW,false,id+'rail'+k);over.push(w.pts)}
  for(const [w,k] of P('ride')){s+=lay(w.runs,w.col,WAYW.ride,10,1);over.push(w.pts);run(w,k,'train',w.col,WAYW.ride);
    // the stops it passes, where they stand far enough apart to be seen
    if(w.mid&&plen(w.pts)/(w.mid.length+1)>16)for(const st of w.mid){const q=wayAt(w.pts,scr(st.lon,st.lat));if(q)s+=`<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="1.7" fill="#fff"/>`}}
  return {s,v,over}}
// what a hop is made of, each piece with the way it is travelled: 'walk', 'trail' (a leg inside a guided walk), 'car', 'ride' (a metro line).
// Until its streets are known a piece is a straight stretch, drawn faint (guess)
function wayHop(a,b,trail){const H=hopPlan(a,trail?{...b,go:'walk'}:b),A=[+a.lon,+a.lat],B=[+b.lon,+b.lat];
  if(H.mode==='metro'){const N=H.R.N;return {H,km:H.km,pcs:hopPieces(H,a,b).map(pc=>{if(pc.walk)return {t:'walk',ll:pc.ll};const r=pc.r,L=N.lines[r.line];
    return {t:'ride',col:lineInk(L.col||'#475569'),ll:pc.ll,ln:L.n,ref:L.ref,min:r.min,a:N.st[r.stops[0]],z:N.st[r.stops[r.stops.length-1]],mid:r.stops.slice(1,-1).map(i=>N.st[i])}})}}
  if(H.mode!=='walk'){const rt=hopRoute(a,b,'car');return {H,pcs:wayCar(a,b),km:rt?rt.m/1000:km(a,b)*1.3}}
  const rt=hopRoute(a,b,'foot');return {H,pcs:rt?wayFoot(rt,trail):[{t:trail?'trail':'walk',ll:[A,B],guess:km(a,b)>.08}],km:rt?rt.m/1000:km(a,b)*1.3}}
// on foot: along the streets. A place far from any street (out on the water, across a gorge) is looked at from the nearest one
function wayFoot(rt,trail){const n=rt.pts.length,i=rt.in>150&&n>3?1:0,o=rt.out>150&&n>3?1:0;
  return [i?{t:'sight',ll:rt.pts.slice(0,2)}:null,{t:trail?'trail':'walk',ll:rt.pts.slice(i,n-o)},o?{t:'sight',ll:rt.pts.slice(-2)}:null].filter(Boolean)}
// a car ride: along the streets, and on foot where the way in or out of the car is longer than a few steps
function wayCar(a,b,far){const A=[+a.lon,+a.lat],B=[+b.lon,+b.lat],r=km(a,b)>(far?.8:0)?hopRoute({lon:A[0],lat:A[1]},{lon:B[0],lat:B[1]},'car'):null;if(!r)return [{t:'car',ll:[A,B],guess:km(a,b)>(far?.8:.08)}];
  const n=r.pts.length,i=r.in>60&&n>3?1:0,o=r.out>60&&n>3?1:0;return [i?{t:'walk',ll:r.pts.slice(0,2)}:null,{t:'car',ll:r.pts.slice(i,n-o)},o?{t:'walk',ll:r.pts.slice(-2)}:null].filter(Boolean)}
// the point of a line nearest to a place, when it passes that close
function wayAt(Q,p,mx=40){let b=null,bd=mx;for(let i=1;i<Q.length;i++){const A=Q[i-1],B=Q[i],dx=B[0]-A[0],dy=B[1]-A[1],l=dx*dx+dy*dy,t=l?clamp(((p[0]-A[0])*dx+(p[1]-A[1])*dy)/l,0,1):0,x=A[0]+dx*t,y=A[1]+dy*t,d=Math.hypot(p[0]-x,p[1]-y);if(d<bd){bd=d;b=[x,y]}}return b}

// ---------- the lines between cities ----------
// Each line has two ways to bend: along first and then across at 45°, or the other way round. All of them are chosen together, so lines
// leave a station in different directions, cross as little as possible, never run through another city, and have no tiny stub at a station
let BENDC={k:'',v:null};
function lineBends(L){const key=L.map(o=>o.a.id+o.a.lon.toFixed(2)+','+o.a.lat.toFixed(2)+'>'+o.b.id+o.b.lon.toFixed(2)+','+o.b.lat.toFixed(2)+o.mode).join('|');if(BENDC.k===key)return BENDC.v;
  const W=L.map(o=>[wxy(o.a.lon,o.a.lat),wxy(o.b.lon,o.b.lat)]),big=Math.max(1e-9,...W.map(([p,q])=>Math.hypot(q[0]-p[0],q[1]-p[1]))),sc=1000/big,pt=W.map(w=>w.map(p=>[p[0]*sc,p[1]*sc]));
  const opt=pt.map(([p,q],i)=>[false,true].map(d=>bendAt(p,q,d))),segs=P=>P.slice(1).map((q,k)=>[P[k],q]);
  const off=(p,[a,b])=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l,0,1):0;return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t)};
  const side=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),cross=([a,b],[c,d])=>side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0;
  const one=opt.map((o,i)=>o.map((P,d)=>{let c=d===(L[i].mode!=='train'?1:0)?0:.1;const s=segs(P);if(s.length>1){const m=Math.min(...s.map(([a,b])=>Math.hypot(b[0]-a[0],b[1]-a[1])));if(m<70)c+=(70-m)/70}
    pt.forEach((w,j)=>w.forEach(q=>{if(Math.hypot(q[0]-P[0][0],q[1]-P[0][1])>45&&Math.hypot(q[0]-P[P.length-1][0],q[1]-P[P.length-1][1])>45&&s.some(g=>off(q,g)<26))c+=2.5}));return c}));
  const dirOf=(P,q)=>{const e=Math.hypot(P[0][0]-q[0],P[0][1]-q[1])<1,a=e?P[0]:P[P.length-1],b=e?P[1]:P[P.length-2];return Math.atan2(b[1]-a[1],b[0]-a[0])};
  const two=(i,di,j,dj)=>{const A=opt[i][di],B=opt[j][dj];let c=0;for(const a of segs(A))for(const b of segs(B))if(cross(a,b))c+=5;
    for(const p of pt[i])for(const q of pt[j])if(Math.hypot(p[0]-q[0],p[1]-q[1])<1){let t=Math.abs(dirOf(A,p)-dirOf(B,p));if(t>Math.PI)t=2*Math.PI-t;t=t*180/Math.PI;c+=t<20?6:t<60?2:t<100?.5:t<140?.2:0}return c};
  const n=L.length,T2=new Map(),tw=(i,a,j,b)=>{const k=i*4000+j*4+a*2+b;let v=T2.get(k);if(v==null)T2.set(k,v=two(i,a,j,b));return v};
  const cost=v=>{let c=0;for(let i=0;i<n;i++){c+=one[i][v[i]];for(let j=i+1;j<n;j++)c+=tw(i,v[i],j,v[j])}return c};
  let best=L.map(o=>o.mode!=='train'?1:0),bc=cost(best);
  if(n<=9)for(let m=0;m<1<<n;m++){const v=best.map((x,i)=>m>>i&1),c=cost(v);if(c<bc-1e-9){bc=c;best=v}}
  else for(let pass=0;pass<6;pass++){let ch=false;for(let i=0;i<n;i++){const v=best.slice();v[i]=1-v[i];const c=cost(v);if(c<bc-1e-9){bc=c;best=v;ch=true}}if(!ch)break}
  BENDC={k:key,v:best.map(x=>!!x)};return BENDC.v}
// the corner of one line; within a few degrees of straight there is none
function bendAt(p,q,diagFirst){const dx=q[0]-p[0],dy=q[1]-p[1],ax=Math.abs(dx),ay=Math.abs(dy),d=Math.min(ax,ay),m=Math.max(ax,ay)||1;if(d/m<.07||d/m>.88)return [p,q];
  const sx=Math.sign(dx),sy=Math.sign(dy);return [p,diagFirst?[p[0]+sx*d,p[1]+sy*d]:ax>ay?[p[0]+sx*(ax-d),p[1]]:[p[0],p[1]+sy*(ay-d)],q]}
// the names the base map prints under a line: each straight run as a box as wide as a name, so no line strikes a name through
function wayOver(PS){const w=46,h=11,out=[];for(const P of PS){const Q=wayThin(P,6);for(let k=1;k<Q.length;k++){let [a,b]=[Q[k-1],Q[k]];if(a[0]>b[0])[a,b]=[b,a];
    const up=b[1]<a[1];out.push((up?[[a[0]-w,a[1]-h],[b[0]-w,b[1]-h],[b[0]+w,b[1]-h],[b[0]+w,b[1]+h],[a[0]+w,a[1]+h],[a[0]-w,a[1]+h]]:[[a[0]-w,a[1]-h],[a[0]+w,a[1]-h],[b[0]+w,b[1]-h],[b[0]+w,b[1]+h],[b[0]-w,b[1]+h],[a[0]-w,a[1]+h]]))}}return out}
