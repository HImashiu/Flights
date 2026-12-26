// ---------- the day on its map, for the printed book ----------
// Every map in the book is a view (pdfmap.js) in three layers: the base (the app's own tiles and colours, drawn to a picture before
// the book is built), the lines and pins as on the live map (an SVG in the view's pixels), and the labels and photo cards (HTML in
// millimetres). A view pixel prints at PX mm.
const PX=.27;
const pdfF=n=>(+n).toFixed(1);
const pdfMm=px=>(px*PX).toFixed(2);
const pdfAt=(x,y)=>`left:${pdfMm(x)}mm;top:${pdfMm(y)}mm`;
const pdfDs=P=>P.map((p,i)=>(i?'L':'M')+pdfF(p[0])+' '+pdfF(p[1])).join('');
// The book's typeface: the app's own Inter in fixed weights (tools/print_fonts.py), which a PDF holds as real type; the variable file
// goes in as drawn shapes that many viewers show unevenly. Titles have their own cut
const PDF_FONTS=[['Inter Book',400,'400'],['Inter Book',500,'500'],['Inter Book',600,'600'],['Inter Book',700,'700'],['Inter Book Title',700,'display']].map(([f,w,n])=>({f,w,url:new URL(`fonts/print/inter-${n}.woff2`,document.baseURI).href}));
async function pdfFonts(){for(const x of PDF_FONTS){if([...document.fonts].some(q=>q.family.replace(/"/g,'')===x.f&&q.weight===String(x.w)))continue;const F=new FontFace(x.f,`url(${x.url}) format("woff2")`,{weight:String(x.w)});await F.load();document.fonts.add(F)}}
// how wide a text prints, in mm, measured in that typeface: every label is as wide as its words, and nothing is guessed
const PDFT={g:null,w:new Map()};
function pdfTW(t,pt,wt){t=String(t==null?'':t);const k=(wt||500)+t;let w=PDFT.w.get(k);
  if(w==null){if(!PDFT.g)PDFT.g=document.createElement('canvas').getContext('2d');PDFT.g.font=`${wt||500} 100px "Inter Book",Inter,sans-serif`;w=PDFT.g.measureText(t).width/100;PDFT.w.set(k,w)}return w*pt*25.4/72}
// the lines a text takes in a width of w mm, breaking only between words
function pdfWrap(t,pt,wt,w){const out=[];let cur='';for(const x of String(t||'').split(/\s+/).filter(Boolean)){const n=cur?cur+' '+x:x;if(cur&&pdfTW(n,pt,wt)>w){out.push(cur);cur=x}else cur=n}if(cur)out.push(cur);return out}
// a text cut between words to fit that many lines
function pdfCut(t,pt,wt,w,n){t=String(t||'').trim();if(pdfWrap(t,pt,wt,w).length<=n)return t;const W=t.split(/\s+/);
  while(W.length>1){W.pop();const s=W.join(' ').replace(/[\s·,:(–-]+$/,'')+'…';if(pdfWrap(s,pt,wt,w).length<=n)return s}return t}
// a colour deep enough to carry white text (4.5:1), or to be text on white
const PDFC=new Map();
function pdfDeep(c){if(PDFC.has(c))return PDFC.get(c);const m=/^#([0-9a-f]{6})$/i.exec(c||'');if(!m)return c||'#1b1a19';let v=[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16));
  const lum=a=>{const f=a.map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]};
  for(let k=0;k<40&&1.05/(lum(v)+.05)<4.6;k++)v=v.map(x=>x*.965);const r='#'+v.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('');PDFC.set(c,r);return r}
// a route's screen path made clean: no hairpins or little back-and-forth bits, fewer points, corners rounded
function pdfClean(Q,tol){if(!Q||Q.length<3)return Q;tol=tol||3.2;let P=[Q[0]];for(const q of Q)if(Math.hypot(q[0]-P[P.length-1][0],q[1]-P[P.length-1][1])>1.5)P.push(q);if(P.length<2)return [Q[0],Q[Q.length-1]];
  const last=Q[Q.length-1];if(P[P.length-1]!==last)P[P.length-1]=last;
  for(let pass=0;pass<4;pass++){let ch=false;for(let i=1;i<P.length-1;i++){const a=P[i-1],b=P[i],c=P[i+1],u=[b[0]-a[0],b[1]-a[1]],w=[c[0]-b[0],c[1]-b[1]],lu=Math.hypot(...u),lw=Math.hypot(...w);
      if(!lu||!lw)continue;const cs=(u[0]*w[0]+u[1]*w[1])/(lu*lw);if(cs<-.35&&Math.min(lu,lw)<(tol>4?70:40)){P.splice(i,1);i--;ch=true}}if(!ch)break}
  const dp=(A)=>{if(A.length<3)return A;const a=A[0],b=A[A.length-1],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;let mi=0,md=0;
    for(let i=1;i<A.length-1;i++){const d=Math.abs((A[i][0]-a[0])*dy-(A[i][1]-a[1])*dx)/L;if(d>md){md=d;mi=i}}return md>tol?dp(A.slice(0,mi+1)).slice(0,-1).concat(dp(A.slice(mi))):[a,b]};
  P=dp(P);return pdfRound(P,6)}
// each corner rounded off over a few pixels only, so a line that turns at a crossing stays on the street and never cuts the block
// a line as points every step pixels along it
function pdfSamp(Q,st){const R=[Q[0]];let carry=0;for(let i=1;i<Q.length;i++){const a=Q[i-1],b=Q[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);let d=st-carry;while(d<=L){R.push([a[0]+(b[0]-a[0])*d/L,a[1]+(b[1]-a[1])*d/L]);d+=st}carry=L-(d-st)}if(R.length<2||R[R.length-1]!==Q[Q.length-1])R.push(Q[Q.length-1]);return R}
function pdfRound(P,r){if(!P||P.length<3)return P;const R=[P[0]];for(let i=1;i<P.length-1;i++){const a=P[i-1],b=P[i],c=P[i+1],l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]);if(!l1||!l2){R.push(b);continue}
    const t1=Math.min(r,l1*.45)/l1,t2=Math.min(r,l2*.45)/l2,p1=[b[0]-(b[0]-a[0])*t1,b[1]-(b[1]-a[1])*t1],p2=[b[0]+(c[0]-b[0])*t2,b[1]+(c[1]-b[1])*t2];
    for(let j=0;j<=4;j++){const t=j/4,u=1-t;R.push([u*u*p1[0]+2*u*t*b[0]+t*t*p2[0],u*u*p1[1]+2*u*t*b[1]+t*t*p2[1]])}}R.push(P[P.length-1]);return R}
function pdfBaseImg(v){const u=PDFM.url.get(v.key);if(!u)PDFM.want.set(v.key,{lon:v.lon,lat:v.lat,z:v.z,W:v.W,H:v.H,wrap:!!v.wrap});
  return u?`<img class="mb" src="${pdfEsc(u)}" alt="">`:'<div class="mb"></div>'}
function pdfFrame(v,svg,html,cls){return `<div class="mf ${cls||''}" style="width:${pdfMm(v.W)}mm;height:${pdfMm(v.H)}mm">${pdfBaseImg(v)}<svg class="mo" viewBox="0 0 ${v.W} ${v.H}" preserveAspectRatio="none">${svg}</svg>${html||''}<span class="attr">© OpenStreetMap · OpenFreeMap</span></div>`}
function pdfBook(W,H){const R=[];const hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
  return {R,add(r,soft){r.soft=!!soft;R.push(r);return r},in(r,m){m=m==null?4:m;return r[0]>=m&&r[1]>=m&&r[2]<=W-m&&r[3]<=H-m},
    free(r,m,hard){return this.in(r,m)&&!R.some(b=>(!hard||!b.soft)&&hit(r,b))},cost(r){let c=0;for(const b of R)if(hit(r,b)){const ix=Math.min(r[2],b[2])-Math.max(r[0],b[0]),iy=Math.min(r[3],b[3])-Math.max(r[1],b[1]);c+=ix*iy*(b.soft?.25:1)}return c}}}
// a point and the direction a polyline runs at a fraction of its length
function pdfAlong(Q,f){let L=0;for(let k=1;k<Q.length;k++)L+=Math.hypot(Q[k][0]-Q[k-1][0],Q[k][1]-Q[k-1][1]);let t=L*f;
  for(let k=1;k<Q.length;k++){const l=Math.hypot(Q[k][0]-Q[k-1][0],Q[k][1]-Q[k-1][1]);if(t<=l||k===Q.length-1){const u=l?t/l:0;return [Q[k-1][0]+(Q[k][0]-Q[k-1][0])*u,Q[k-1][1]+(Q[k][1]-Q[k-1][1])*u,Math.atan2(Q[k][1]-Q[k-1][1],Q[k][0]-Q[k-1][0])*180/Math.PI]}t-=l}
  return [Q[0][0],Q[0][1],0]}
const pdfLen=Q=>{let L=0;for(let k=1;k<Q.length;k++)L+=Math.hypot(Q[k][0]-Q[k-1][0],Q[k][1]-Q[k-1][1]);return L};
// the live map's ways of drawing a route (map.js, the day layer): a ride on a white edge with a soft shadow, a walk as ringed dots,
// a taxi as a band in the day's colour, a leg inside a walk as a soft green trail, a train or flight as its board line with its vehicle
const PRC='stroke-linecap="round" stroke-linejoin="round" fill="none"',CARC='#4B5260';
function pdfBoard(P,mode,w,veh){const col=mode==='flight'?FLIGHTC:TRAINC,d=pdfDs(P);let s=`<path d="${d}" stroke="#fff" stroke-width="${w+5}" ${PRC}/><path d="${d}" stroke="${col}" stroke-width="${w}" ${PRC}/>`;
  if(veh&&pdfLen(P)>90){const [x,y,a]=pdfAlong(P,.5),V=vehShape(mode==='flight'?'flight':'train',col,w);s+=`<g transform="translate(${pdfF(x)} ${pdfF(y)}) rotate(${a.toFixed(0)})">${V.g}</g>`}return s}
const pdfInk=c=>{const m=/^#?([0-9a-f]{6})$/i.exec(c||'');if(!m)return '#fff';const n=parseInt(m[1],16);return (.2126*(n>>16)+.7152*(n>>8&255)+.0722*(n&255))/255>.62?'#1E1E24':'#fff'};
// ---------- a day as the map draws it ----------
// The stops in time order as the live map joins them (dayRoute: the hotel it starts from, the stops, the hotel it ends at), the
// stations of a train or flight that day set in, each walk counted as one stop; and each hop as the pieces it is travelled in,
// along the streets, the metro track or the rail line, with its minutes and its price for one of us
function pdfDay(d){const ds=dayRoute(d).map(i=>({...i}));
  // the trains of a day trip count as much as those that change city
  for(const m of [...dayMoves(d),...dayTrips(d)].sort((a,b)=>toMin(a.t)-toMin(b.t))){const A=pdfMoveEnd(m),B=pdfMoveEnd(m,1);if(!A||!B)continue;const tm=toMin(m.t);
    let k=ds.findIndex(i=>i.hm!=='a'&&(i.hm==='b'||toMin(i.t)!=null&&toMin(i.t)>=tm));if(k<0)k=ds.length;
    let arr='';try{const a=mvArr(m);if(a)arr=a.t}catch(e){}
    ds.splice(k,0,{id:'mvA'+m.id,mv:m,lat:A.lat,lon:A.lon,title:A.n,code:m.from,t:m.t,city:m.city},{id:'mvB'+m.id,mv:m,mvB:1,lat:B.lat,lon:B.lon,title:B.n,code:m.to,t:arr,city:m.city})}
  const inW=k=>!!(k>0&&ds[k].walk&&ds[k-1].walk===ds[k].walk);
  let n=0;const NUM=ds.map((i,k)=>i.hm||i.mv||inW(k)?0:++n);
  const wSeen=new Set(),WK=ds.map((i,k)=>{if(!i.walk||inW(k))return null;const w=walkOf(i);if(!w)return null;if(wSeen.has(w.id))return {w,cont:1};wSeen.add(w.id);return {w}});
  const rides=T.items.filter(i=>i.kind==='ride'&&dayOfItem(i)===d&&(!i.grp||isChosen(i))).map(i=>({i,t:toMin(i.t)})),usedR=new Set();
  const hops=[null];
  for(let k=1;k<ds.length;k++){const a=ds[k-1],b=ds[k],h={k,pcs:[]};hops.push(h);
    if(a.mv&&b.mv&&a.mv===b.mv||km(a,b)>80){const mv=a.mv&&a.mv===b.mv?a.mv:null;h.mode=mv?'move':'far';h.mv=mv;h.km=km(a,b);
      const rr=mv&&mv.kind==='train'&&typeof railRoute==='function'?railRoute(a,b):null;let rl=0;if(rr)for(let q=1;q<rr.length;q++)rl+=km({lat:rr[q-1][1],lon:rr[q-1][0]},{lat:rr[q][1],lon:rr[q][0]});
      h.pcs.push({t:'move',fl:!!(mv&&mv.kind==='flight'),ll:rr&&rl<1.6*h.km+30?rr:[[a.lon,a.lat],[b.lon,b.lat]]});
      if(mv){h.min=mv.dur||null;h.cost=eachCost(mv)}continue}
    let H;try{H=hopPlan(a,inW(k)?{...b,go:'walk'}:b)}catch(e){H=null}
    if(!H){h.mode='walk';h.pcs.push({t:'walk',ll:[[a.lon,a.lat],[b.lon,b.lat]]});continue}
    h.H=H;h.mode=inW(k)?'paseo':H.mode;h.min=H.min;h.km=H.km;
    if(H.mode==='metro'){const N=H.R.N;for(const pc of hopPieces(H,a,b)){if(pc.walk){h.pcs.push({t:'walk',ll:pc.ll});continue}const L=N.lines[pc.r.line];
        h.pcs.push({t:'ride',ll:pc.ll,col:lineInk(L.col||'#475569'),ln:L.n,ref:String(L.ref||String(L.n||'').replace(/\D+/g,'')||'M').slice(0,3),min:pc.r.min,a:N.st[pc.r.stops[0]],z:N.st[pc.r.stops[pc.r.stops.length-1]]})}
      let f=H.R.fare,est=false;if(!f){const s=MX&&MX.fares&&MX.fares[N.st[H.R.walkIn.st].net],S=s&&s.single;if(S&&S.min!=null){f={p:Math.round((S.min+(S.max||S.min))/2),cur:s.cur};est=true}}
      if(f){h.fare=f;h.est=est;h.cost=toCOP(f.p,f.cur)}h.wIn=H.R.walkIn.min;h.wOut=H.R.walkOut.min}
    else{const rt=hopRoute(a,b,H.mode==='walk'||inW(k)?'foot':'car');h.pcs.push({t:inW(k)?'paseo':H.mode==='walk'?'walk':'car',ll:rt?rt.pts:[[a.lon,a.lat],[b.lon,b.lat]]});
      if(rt&&rt.m){h.km=rt.m/1000;
        // a long ride (to an airport or a station out of town) is mostly on highways: timed by the length of the road, not at town speed
        if(H.mode==='didi'&&!inW(k)&&h.km>12)h.min=Math.round(5+(8/22+(h.km-8)/60)*60)}
      if(H.mode==='didi'&&!inW(k)){const tb=toMin(b.t),r=rides.find(x=>!usedR.has(x)&&x.t!=null&&(tb==null||x.t<=tb)&&x.t>=(toMin(a.t)??-1)-5);
        if(r){usedR.add(r);h.ride=r.i;h.cost=eachCost(r.i)}else{try{const B=hopBoth(H);h.fare={p:B.d.each,cur:H.jp?'JPY':'CNY'};h.est=true;h.cost=toCOP(B.d.each,h.fare.cur)}catch(e){}}}}}
  return {d,ds,NUM,WK,inW,hops,c:cityOnDay(d)}}
function pdfMoveEnd(m,end){const e=pdfLegEnds(m);if(!e)return null;const p=end?e.b:e.a;return {lat:+p.lat,lon:+p.lon,n:p.n}}
// ---------- a day's stops on the map, joined by the way between them ----------
// seg: the indices of the day's stops on this page. The view fits them with room around for the photos; the ways are drawn as on the
// live map; each stop gets its numbered pin and a photo card beside it, its tail on the pin; the stations, a walk's landmarks and the
// minutes of each way go where there is room left, close to what they name or not at all.
// o.block: places already taken (the day's card, an inset); o.first / o.last: this map starts / ends the day; o.back / o.next: the
// number of the map it continues from / on
const pdfSoft=d=>`<path d="${d}" stroke="#1b1a19" stroke-opacity=".035" stroke-width="7" stroke-linejoin="round" transform="translate(0 2)"/><path d="${d}" stroke="#1b1a19" stroke-opacity=".05" stroke-width="4" stroke-linejoin="round" transform="translate(0 1.2)"/><path d="${d}" stroke="#1b1a19" stroke-opacity=".1" stroke-width="1.6" stroke-linejoin="round" transform="translate(0 .3)"/>`;
const pdfRR=(x0,y0,x1,y1,r)=>`M${pdfF(x0+r)} ${pdfF(y0)}H${pdfF(x1-r)}Q${pdfF(x1)} ${pdfF(y0)} ${pdfF(x1)} ${pdfF(y0+r)}V${pdfF(y1-r)}Q${pdfF(x1)} ${pdfF(y1)} ${pdfF(x1-r)} ${pdfF(y1)}H${pdfF(x0+r)}Q${pdfF(x0)} ${pdfF(y1)} ${pdfF(x0)} ${pdfF(y1-r)}V${pdfF(y0+r)}Q${pdfF(x0)} ${pdfF(y0)} ${pdfF(x0+r)} ${pdfF(y0)}Z`;
function pdfDayMap(M,seg,W,H,o){PDF_USED.clear();o=o||{};
  const {ds,NUM,inW,hops}=M,c=M.c||{},col=pdfDeep(c.color||'#E8590C'),S=new Set(seg),keys=seg.filter(k=>NUM[k]),n=keys.length,bed=KIND.stay.fg;
  const tw=(t,pt,wt)=>pdfTW(t,pt,wt)/PX,LBH=20,G=12;
  const HS=seg.filter(k=>k>0&&S.has(k-1)).map(k=>({k,h:hops[k]})).filter(x=>x.h&&x.h.mode!=='far'&&!(x.h.mode==='move'&&x.h.km>60));
  // which stop a way leaves and reaches, so its label can say so (1 → 2)
  const hub=mv=>mv.kind==='flight'?'Aeropuerto':'Estación';
  const numAt=k=>{for(let j=k;j>=0;j--){if(NUM[j]&&!(M.WK[j]&&M.WK[j].cont))return NUM[j];if(ds[j].hm)return 'Hotel';if(ds[j].mv)return hub(ds[j].mv)}return null};
  const nextNum=k=>{for(let j=k;j<ds.length;j++){if(NUM[j])return NUM[j];if(ds[j].hm)return 'Hotel';if(ds[j].mv)return hub(ds[j].mv)}return null};
  const outer=k=>!!(ds[k]&&(ds[k].hm||ds[k].mv)),hot=x=>outer(x.k)||outer(x.k-1);
  // the view frames the stops and the ways between them; the hotel joins it only when it is close by, otherwise its trips run to the edge
  const stopPts=seg.filter(k=>!outer(k)).map(k=>[+ds[k].lon,+ds[k].lat]);
  const ptsOf=L=>{const r=[];for(const x of L)for(const p of x.h.pcs)for(let j=0;j<p.ll.length;j+=Math.max(1,Math.floor(p.ll.length/12)))r.push(p.ll[j]);return r};
  let P2=stopPts.concat(ptsOf(HS.filter(x=>!hot(x))));
  if(stopPts.length){const xs=stopPts.map(p=>p[0]),ys=stopPts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),bw=Math.max(.004,x1-x0),bh=Math.max(.004,y1-y0);
    for(const hk of seg.filter(outer)){const hx=+ds[hk].lon,hy=+ds[hk].lat;if(hx>x0-bw*.45&&hx<x1+bw*.45&&hy>y0-bh*.45&&hy<y1+bh*.45){ds[hk].near=1;P2=P2.concat([[hx,hy]],ptsOf(HS.filter(x=>x.k===hk||x.k-1===hk)))}}}
  // a day with one stop has room for its hotel too, up to 20 km away
  if(n===1&&stopPts.length)for(const hk of seg)if(ds[hk].hm&&!ds[hk].near&&ds[hk].lat!=null&&km(ds[hk],{lat:stopPts[0][1],lon:stopPts[0][0]})<20){ds[hk].near=1;P2=P2.concat([[+ds[hk].lon,+ds[hk].lat]],ptsOf(HS.filter(x=>x.k===hk&&!ds[hk-1].mv||x.k-1===hk)))}
  for(let q=HS.length-1;q>=0;q--){const k=HS[q].k;if(outer(k)&&outer(k-1)&&!ds[k].near&&!ds[k-1].near)HS.splice(q,1)}
  if(!P2.length)P2=seg.map(k=>[+ds[k].lon,+ds[k].lat]);
  // the day's card sits top left: the stops are framed over the whole page if it hides none of them, else beside it or below it, whichever shows more
  const pd=[120,116,120,116],fit=(l,t)=>pdfFit(P2,W,H,[l,t,W-pd[2],H-pd[3]],16.4,9.5);let v=fit(pd[0],pd[1]);
  if(o.block&&o.block[0]){const hb=o.block[0],hid=w=>stopPts.some(q=>{const [x,y]=w.P(q[0],q[1]);return x>hb[0]-20&&x<hb[2]+30&&y>hb[1]-14&&y<hb[3]+44});
    if(hid(v)){const V=[fit(hb[2]+70,pd[1])];if(H-pd[3]-hb[3]>240)V.push(fit(pd[0],hb[3]+60));v=V.sort((a,b)=>b.z-a.z).find(w=>!hid(w))||V[0]}}
  const B=pdfBook(W,H),P=k=>v.P(+ds[k].lon,+ds[k].lat);let svg='',top='';for(const r of o.block||[])B.add(r);
  // a place for a label: its first choices, then a small ring around the point; never far from what it names
  const near=(ops,w,h,q,mx)=>{let r=ops.find(r=>B.free(r,6,false));if(r)return r;for(const rad of [16,26,38,52,70].filter(x=>x<=(mx||38)))for(let t=0;t<16;t++){const th=t/16*Math.PI*2,x=q[0]+Math.cos(th)*(w/2+rad),y=q[1]+Math.sin(th)*(h/2+rad*.8);r=[x-w/2,y-h/2,x+w/2,y+h/2];if(B.free(r,6,false))return r}return null};
  const around=(q,w,h,g)=>[[q[0]+g,q[1]-h/2],[q[0]-g-w,q[1]-h/2],[q[0]-w/2,q[1]+g],[q[0]-w/2,q[1]-g-h],[q[0]+g*.7,q[1]-g-h*.8],[q[0]-g*.7-w,q[1]-g-h*.8],[q[0]+g*.7,q[1]+g-h*.2],[q[0]-g*.7-w,q[1]+g-h*.2]].map(([x,y])=>[x,y,x+w,y+h]);
  const box=(cls,r,html,st)=>{B.add([r[0]-2,r[1]-2,r[2]+2,r[3]+2]);top+=`<span class="${cls}" style="${pdfAt(r[0],r[1])};width:${pdfMm(r[2]-r[0])}mm;${st||''}">${html}</span>`};

  // ---- the ways ----
  const cleanPc=(pc,PJ)=>{const Q=pc.ll.map(q=>PJ(q[0],q[1]));if(Q.length<2)return null;const a=Q[0],b=Q[Q.length-1];
    if(pc.t==='ride')return pdfClean(Q,2.2);if(pc.t==='car')return Math.hypot(b[0]-a[0],b[1]-a[1])<6?null:pdfClean(Q,3);
    if(pc.t==='walk'||pc.t==='paseo')return pdfLen(Q)<18?null:pdfClean(Q,2.6);return Q};
  const nearQ=(Q,R,th)=>{let hit=0,m=0;for(let j=0;j<Q.length;j+=Math.max(1,Math.floor(Q.length/30))){m++;if(pdfOff(Q[j],R)<th)hit++}return m?hit/m:0};
  const tone=(c,f)=>{const h=String(c||'#888').replace('#',''),k=parseInt(h.length===3?h.split('').map(x=>x+x).join(''):h,16),r=k>>16&255,g=k>>8&255,b=k&255,lum=(.299*r+.587*g+.114*b)/255,ff=lum>.55?-f:f*1.15,m=x=>Math.round(ff<0?x*(1+ff):x+(255-x)*ff);return `rgb(${m(r)},${m(g)},${m(b)})`};
  // one way drawn: on foot a row of round dots in the day's colour; a ride or a car its line on a white edge, with a plain row of
  // chevrons inside it, as wide as the line and spaced by their own length, pointing the way
  const draw=(Q,t,lc,sc)=>{if(!Q||Q.length<2)return '';if(t==='board')return pdfBoard(Q,'train',7,true);const d=pdfDs(Q);
    if(t==='walk'||t==='paseo'){const g=(11*sc).toFixed(1);return `<path d="${d}" stroke="#fff" stroke-width="${pdfF(9.6*sc)}" stroke-dasharray="0 ${g}" ${PRC}/><path d="${d}" stroke="${col}" stroke-width="${pdfF(6.4*sc)}" stroke-dasharray="0 ${g}" ${PRC}/>`}
    const Hh=(t==='ride'?9.4:7.4)*sc,cc=t==='car'?CARC:lc;let s=`<path d="${d}" stroke="#fff" stroke-width="${pdfF(Hh+3.4*sc)}" ${PRC}/><path d="${d}" stroke="${cc}" stroke-width="${pdfF(Hh)}" ${PRC}/>`;
    const L=pdfLen(Q),th=Hh*.46,pitch=Hh*2;if(L<pitch*1.5)return s;const a=Hh/2,cv=`M${pdfF(-a)} ${pdfF(-a)}L${pdfF(-a+th)} ${pdfF(-a)}L${pdfF(a)} 0L${pdfF(-a+th)} ${pdfF(a)}L${pdfF(-a)} ${pdfF(a)}L${pdfF(a-th)} 0Z`,ink=tone(cc,.2);
    const m=Math.max(0,Math.floor((L-2*Hh)/pitch)+1),off=(L-((m-1)*pitch+Hh))/2;
    for(let k=0;k<m;k++){const [x,y,ang]=pdfAlong(Q,(off+k*pitch+a)/L);s+=`<path transform="translate(${pdfF(x)} ${pdfF(y)}) rotate(${ang.toFixed(1)})" d="${cv}" fill="${ink}"/>`}return s};
  const laneQ=(Q,off)=>!off||Q.length<2?Q:Q.map((p,j)=>{const a=Q[Math.max(0,j-1)],b=Q[Math.min(Q.length-1,j+1)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;return [p[0]-dy/L*off,p[1]+dx/L*off]});
  // a trip to or from what lies off the map ends at a clear stop just inside the edge: the line is cut there, nothing runs on past it
  const TRIM=new Map(),HEND=new Map();{const m=58,inA=q=>q[0]>=m&&q[0]<=W-m&&q[1]>=m&&q[1]<=H-m&&!(o.block||[]).some(r=>q[0]>r[0]-22&&q[0]<r[2]+22&&q[1]>r[1]-22&&q[1]<r[3]+22);
    HS.forEach((x,xi)=>{if(!hot(x))return;const ok=outer(x.k)?x.k:x.k-1;if(ds[ok].near||inA(P(ok)))return;const from=ok===x.k-1,SQ=x.h.pcs.map(pc=>pc.ll.map(q=>v.P(q[0],q[1])));let cp=-1,cj=-1;
      if(from){out1:for(let a=0;a<SQ.length;a++)for(let j=0;j<SQ[a].length;j++)if(inA(SQ[a][j])){cp=a;cj=j;break out1}}
      else{out2:for(let a=SQ.length-1;a>=0;a--)for(let j=SQ[a].length-1;j>=0;j--)if(inA(SQ[a][j])){cp=a;cj=j;break out2}}
      if(cp<0)return;HEND.set(x.k,{q:SQ[cp][cj],from});
      x.h.pcs.forEach((pc,pi)=>{if(from?pi<cp:pi>cp)TRIM.set(xi+':'+pi,null);else if(pi===cp)TRIM.set(xi+':'+pi,from?pc.ll.slice(cj):pc.ll.slice(0,cj+1))})})}
  // a hotel whose trips are cut at the edge has its sign there, not a second one
  const cutH=k=>!ds[k].near&&[[k,false],[k+1,true]].some(([j,f])=>HEND.has(j)&&HEND.get(j).from===f);
  const SP=[],badges=[];
  HS.forEach(({k,h},hx)=>{
    // a short way between two stops close together is one straight stroke on foot; two stops almost on top of each other need none
    let short=false;if(!['metro','move','far'].includes(h.mode)&&!h.pcs.some((q,pi)=>TRIM.has(hx+':'+pi))&&ds[k-1].lat!=null&&ds[k].lat!=null){const a=P(k-1),b=P(k);if(Math.hypot(a[0]-b[0],a[1]-b[1])<22)return;
      if(h.pcs.every(q=>!q.ll||q.ll.length<=2)){short=true;SP.push({hk:k,t:h.pcs.length&&h.pcs.every(q=>q.t==='paseo')?'paseo':'walk',ll:[[+ds[k-1].lon,+ds[k-1].lat],[+ds[k].lon,+ds[k].lat]],Q:[a,b],col,short:1})}}
    if(!short)h.pcs.forEach((pc0,pi)=>{const tk=hx+':'+pi;if(TRIM.has(tk)&&(!TRIM.get(tk)||TRIM.get(tk).length<2))return;const pc=TRIM.has(tk)?{...pc0,ll:TRIM.get(tk)}:pc0,Q=cleanPc(pc,v.P);
      if(Q)SP.push({hk:k,t:['ride','walk','paseo','car'].includes(pc.t)?pc.t:'board',ll:pc.ll,Q,col:pc.t==='ride'?pc.col:col,pc,pi})});
    for(const pc of h.pcs){const Q=pc.ll.map(q=>v.P(q[0],q[1]));for(let j=1;j<Q.length;j++){const a=Q[j-1],b=Q[j],m=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/14);for(let s=0;s<m;s++){const x=a[0]+(b[0]-a[0])*s/m,y=a[1]+(b[1]-a[1])*s/m;B.add([x-6,y-6,x+6,y+6],1)}}}
    // its label: which way it goes, on what, and how long
    const a0=numAt(k-1),b0=nextNum(k),dir=a0!=null&&b0!=null?`${a0} → ${b0}`:'',tag=dir?`<em>${dir}</em>`:'',dw=dir?tw(dir,7,600)+5:0;
    if(h.mode==='metro'){h.pcs.forEach((pc,pi)=>{if(pc.t!=='ride')return;const m=durTxt(Math.round(pc.min));badges.push({hk:k,pi,tx:dir+pc.ref+m,h:tag+pdfLine(pc)+m,w:dw+tw(pdfRef(pc),7,700)+tw(m,7.6,700)+32})})}
    else if((h.mode==='walk'||h.mode==='didi')&&h.min&&pdfLen(h.pcs[0].ll.map(q=>v.P(q[0],q[1])))>70){const m=durTxt(Math.round(h.min));badges.push({hk:k,tx:dir+m,h:tag+ic(h.mode==='walk'?'walk':'taxi',11,2.4)+m,w:dw+tw(m,7.6,700)+34})}});
  // two ways on the same streets share one line; only one that comes back the way it went keeps a second lane, nearly touching. A walk
  // never lays its dots over another walk's, or over its own on the way back, and a little turn around one place is left out
  {const stopP=keys.map(k=>P(k)),ACC=[],ACCW=[],e=q=>q[q.length-1];
    for(const p of SP){if(p.t==='board'){p.ok=1;continue}const foot=p.t==='walk'||p.t==='paseo';
      if(foot&&!p.short){const a=p.Q[0],b=e(p.Q);if(pdfLen(p.Q)<120&&stopP.some(q=>Math.hypot(q[0]-a[0],q[1]-a[1])<26&&Math.hypot(q[0]-b[0],q[1]-b[1])<26))continue}
      if(foot){const Z=pdfSamp(p.Q,3),runs=[];let cur=[];Z.forEach((q,ix)=>{if(ACCW.some(R=>pdfOff(q,R)<11)||(ix>10&&pdfOff(q,Z.slice(0,ix-8))<11)){if(cur.length>4)runs.push(cur);cur=[]}else cur.push(q)});if(cur.length>4)runs.push(cur);
        if(!runs.length)continue;p.ok=1;p.runs=runs;ACCW.push(...runs);ACC.push(p);continue}
      const hit=ACC.find(r=>nearQ(p.Q,r.Q,9)>.5);if(!hit){ACC.push(p);p.ok=1;continue}
      const rev=Math.hypot(p.Q[0][0]-e(hit.Q)[0],p.Q[0][1]-e(hit.Q)[1])<40&&Math.hypot(e(p.Q)[0]-hit.Q[0][0],e(p.Q)[1]-hit.Q[0][1])<40;
      if(rev&&!hit.off){p.ok=1;p.off=4.6;hit.off=-4.6;ACC.push(p)}}
    for(const p of SP)if(p.off<0)p.off=4.6}

  // ---- where stops crowd together, a box shows them closer, with their own pins and ways; on the map a frame marks the spot ----
  const fan=(ks,Pf)=>{const A={},L=ks.map(k=>({k,p:Pf(k)}));for(const a of L){const g=L.filter(b=>Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1])<13);A[a.k]=g.length<2?0:(g.findIndex(b=>b.k===a.k)-(g.length-1)/2)*(g.length===2?84:62)}return A};
  const tear=(k,q,a,sm)=>{const R=(sm?4.9:5.8)/PX,t=a*Math.PI/180;return `<span class="tear${sm?' sm':''}" style="${pdfAt(q[0]+R*Math.sin(t),q[1]+R*(1-Math.cos(t)))};--pc:${col}${a?`;--r:${a}deg`:''}"><i>${NUM[k]}</i></span>`};
  const pin={},par={},fnd=k=>par[k]===k?k:(par[k]=fnd(par[k]));for(const k of keys){pin[k]=P(k);par[k]=k}
  for(let x=0;x<n;x++)for(let y=x+1;y<n;y++){const a=pin[keys[x]],b=pin[keys[y]];if(Math.hypot(a[0]-b[0],a[1]-b[1])<80)par[fnd(keys[x])]=fnd(keys[y])}
  const grp={};for(const k of keys)(grp[fnd(k)]=grp[fnd(k)]||[]).push(k);
  const ZW=300,ZH=228,zooms=[],inZ={};let zoomH='',frames='';const hitR=(r,q)=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1];
  for(const g of Object.values(grp).filter(g=>g.length>=2).sort((p,q)=>q.length-p.length).slice(0,3)){const ks=new Set();for(const k of g){ks.add(k);for(let j=k+1;j<ds.length&&inW(j);j++)ks.add(j)}
    const gp=[...ks].map(k=>[+ds[k].lon,+ds[k].lat]),gh=HS.filter(x=>ks.has(x.k)&&ks.has(x.k-1));for(const x of gh)for(const pc of x.h.pcs)gp.push(...pc.ll);
    const zv=pdfFit(gp,ZW,ZH,[44,46,ZW-44,ZH-30],17.2,v.z+1);if(zv.z<v.z+1.4)continue;
    if(!g.some((a,x)=>g.some((b,y)=>{if(y<=x)return false;const p=zv.P(+ds[a].lon,+ds[a].lat),q=zv.P(+ds[b].lon,+ds[b].lat);return Math.hypot(p[0]-q[0],p[1]-q[1])>34})))continue;
    const Q=gp.map(q=>v.P(q[0],q[1])),xs=Q.map(q=>q[0]),ys=Q.map(q=>q[1]),reg=[Math.min(...xs)-12,Math.min(...ys)-26,Math.max(...xs)+12,Math.max(...ys)+10],cx=(reg[0]+reg[2])/2,cy=(reg[1]+reg[3])/2;
    let best=null;for(const [x,y] of [[G,G],[W-G-ZW,G],[G,H-G-ZH],[W-G-ZW,H-G-ZH],[W/2-ZW/2,G],[W/2-ZW/2,H-G-ZH],[G,H/2-ZH/2],[W-G-ZW,H/2-ZH/2]]){const r=[x,y,x+ZW,y+ZH];if(hitR(r,reg)||zooms.some(z=>hitR(r,z.r))||B.R.some(q=>!q.soft&&hitR(r,q)))continue;const cost=B.cost(r)*3+Math.hypot(x+ZW/2-cx,y+ZH/2-cy);if(!best||cost<best.cost)best={r,cost}}
    if(!best)continue;const r=best.r;B.add(r);zooms.push({r,reg,zv,ks});for(const k of g)inZ[k]=zooms.length-1;
    let zs='',zt='';const zst=[],zf=fan([...ks].filter(k=>NUM[k]&&!(inW(k)&&!NUM[k])),k=>zv.P(+ds[k].lon,+ds[k].lat));
    for(const x of gh){const L=SP.filter(p=>p.hk===x.k);for(const p of L.length?L:[{t:'walk',ll:[[+ds[x.k-1].lon,+ds[x.k-1].lat],[+ds[x.k].lon,+ds[x.k].lat]],col}])zs+=draw(cleanPc({t:p.t,ll:p.ll},zv.P),p.t,p.col,.8)}
    for(const x of gh)for(const p of SP)if(p.hk===x.k&&p.ok&&p.t==='ride')for(const q of [p.ll[0],p.ll[p.ll.length-1]]){const [x0,y0]=zv.P(q[0],q[1]);if(zst.some(z=>Math.hypot(z[0]-x0,z[1]-y0)<12))continue;zst.push([x0,y0]);zs+=`<circle cx="${pdfF(x0)}" cy="${pdfF(y0)}" r="4.6" fill="#fff" stroke="${p.col}" stroke-width="2.4"/>`}
    for(const k of ks){const [x0,y0]=zv.P(+ds[k].lon,+ds[k].lat);if(inW(k)&&!NUM[k])zs+=`<circle cx="${pdfF(x0)}" cy="${pdfF(y0)}" r="4.5" fill="#fff" stroke="${col}" stroke-width="2.4"/>`;else zt+=tear(k,[x0,y0],zf[k]||0,1)}
    zoomH+=`<div class="zoom" style="${pdfAt(r[0],r[1])};--pc:${col}">${pdfFrame(zv,`<rect width="${ZW}" height="${ZH}" fill="#fff" fill-opacity=".25"/>`+zs,zt+`<span class="zx">×${Math.round(2**(zv.z-v.z))}</span>`)}</div>`;
    // the frame on the map, joined to its box by two lines along the outside of both
    const pts=[[reg[0],reg[1],0],[reg[2],reg[1],0],[reg[2],reg[3],0],[reg[0],reg[3],0],[r[0],r[1],1],[r[2],r[1],1],[r[2],r[3],1],[r[0],r[3],1]],cr=(p,a,b)=>(a[0]-p[0])*(b[1]-p[1])-(a[1]-p[1])*(b[0]-p[0]),so=[...pts].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),lo=[],up=[];
    for(const q of so){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q)}for(const q of so.reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],q)<=0)up.pop();up.push(q)}
    const hull=lo.slice(0,-1).concat(up.slice(0,-1));for(let t=0;t<hull.length;t++){const a=hull[t],b=hull[(t+1)%hull.length];if(a[2]!==b[2])frames+=`<path d="M${pdfF(a[0])} ${pdfF(a[1])}L${pdfF(b[0])} ${pdfF(b[1])}" stroke="${col}" stroke-opacity=".45" stroke-width="1.1" fill="none"/>`}
    frames+=`<rect x="${pdfF(reg[0])}" y="${pdfF(reg[1])}" width="${pdfF(reg[2]-reg[0])}" height="${pdfF(reg[3]-reg[1])}" rx="12" fill="${col}" fill-opacity=".07" stroke="${col}" stroke-opacity=".8" stroke-width="1.8"/>`;B.add(reg,1)}
  const HID=new Set();for(const z of zooms)for(const x of HS)if(z.ks.has(x.k)&&z.ks.has(x.k-1))HID.add(x.k);
  const SHOW=SP.filter(p=>p.ok&&!HID.has(p.hk));
  for(const p of SHOW){const Q=laneQ(p.Q,p.off||0);for(const R of p.runs||[Q])svg+=draw(R,p.t,p.col,1);const w=p.t==='ride'?8:6;
    for(let j=1;j<Q.length;j++){const a=Q[j-1],b=Q[j],m=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/8);for(let t=0;t<m;t++){const x=a[0]+(b[0]-a[0])*t/m,y=a[1]+(b[1]-a[1])*t/m;B.add([x-w,y-w,x+w,y+w],1)}}}
  svg+=frames;
  // nothing may cover a stop
  for(const k of seg){const [x,y]=P(k),r=ds[k].hm?[17,17,17]:inW(k)||inZ[k]!=null?[6,6,6]:[17,45,6];B.add([x-r[0],y-r[1],x+r[0],y+r[2]])}

  // ---- the hotel: its sign, its name, and whether the day starts or ends there ----
  const isH=k=>k!=null&&ds[k]&&ds[k].hm&&ds[k].hm!=='drop'&&!(ds[k].hm==='back'&&[k,k+1].some(j=>hops[j]&&hops[j].mode==='far')),s0=seg[0],s1=seg[seg.length-1];
  const kStart=o.first===false?null:(()=>{let r=isH(s0-1)&&!(ds[s0]&&ds[s0].mv)?s0-1:null;for(const k of seg){if(NUM[k])break;if(isH(k)&&!(ds[k+1]&&ds[k+1].mv))r=k}return r})();
  const kEnd=o.last===false?null:(()=>{let r=isH(s1+1)&&!(ds[s1]&&ds[s1].mv)?s1+1:null;for(let j=seg.length-1;j>=0;j--){const k=seg[j];if(NUM[k])break;if(isH(k)&&!(ds[k-1]&&ds[k-1].mv))r=k}return r})();
  const hotelLab=(q,g,pre,nm)=>{const t=(pre?pre+' · ':'')+nm,w=tw(t,7.4,700)+18,r=near(around(q,w,LBH,g),w,LBH,q,70);if(r)box('lab htl',r,pdfEsc(t))};
  {const at=[];for(const k of seg)if(ds[k].hm&&!cutH(k)){const q=P(k);if(q[0]<8||q[0]>W-8||q[1]<8||q[1]>H-8)continue;let h=at.find(a=>Math.hypot(a.q[0]-q[0],a.q[1]-q[1])<14);if(!h)at.push(h={q,k,s:0,e:0});if(k===kStart)h.s=1;if(k===kEnd)h.e=1}
    for(const h of at)hotelLab(h.q,20,h.s&&h.e?'Inicio y final':h.s?'Inicio':h.e?'Final':'',pdfShortStay(ds[h.k].stay||ds[h.k]))}

  // ---- the photo cards: each beside its own stop (or its pin in the zoom box), the day's main stops larger ----
  const span=k=>{const i=ds[k],W0=M.WK[k];let d=i.dur||45;if(W0&&!W0.cont&&W0.w){const e=pdfEndOf(i,M,k),t=toMin(i.t);if(e!=null&&t!=null)d=Math.max(d,e-t)}return d};
  const rank=[...keys].sort((p,q)=>span(q)-span(p)||p-q),sh=n===1?2.2:n===2?1.6:n<=4?1.32:n<=6?1.12:1;
  const sizeOf=k=>{const r=rank.indexOf(k),z=r===0&&n>1?[176,158]:r<Math.max(1,Math.round(n/3))+(n>1?1:0)?[146,134]:[126,118];return [z[0]*sh,z[1]*sh]};
  const hard=r0=>{const r=[r0[0]-5,r0[1]-5,r0[2]+5,r0[3]+5];let a=0;for(const q of B.R)if(!q.soft&&hitR(r,q))a+=(Math.min(r[2],q[2])-Math.max(r[0],q[0]))*(Math.min(r[3],q[3])-Math.max(r[1],q[1]));return a};
  const cards=[],clampR=(r,q)=>[Math.max(r[0],Math.min(r[2],q[0])),Math.max(r[1],Math.min(r[3],q[1]))],inR=(q,r)=>q[0]>r[0]-3&&q[0]<r[2]+3&&q[1]>r[1]-3&&q[1]<r[3]+3;
  // a card's tail must not run under another card, nor cross another tail
  const legC=(r,an)=>{const p=clampR(r,an);let c=Math.hypot(p[0]-an[0],p[1]-an[1])*.8;const sg=(a,b,c)=>Math.sign((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));
    for(const k of cards){const q=clampR(k.r,k.an);for(let t=1;t<10;t++){if(inR([p[0]+(an[0]-p[0])*t/10,p[1]+(an[1]-p[1])*t/10],k.r))c+=3000;if(inR([q[0]+(k.an[0]-q[0])*t/10,q[1]+(k.an[1]-q[1])*t/10],r))c+=3000}
      if(sg(p,an,q)*sg(p,an,k.an)<0&&sg(q,k.an,p)*sg(q,k.an,an)<0)c+=1500}return c};
  const place=(k,cw,ch,an,ay,z)=>{let b=null;for(const rad of z?[10,30,58,92,132,180,230,290]:[8,22,40,64,96,132,180])for(let t=0;t<24;t++){const th=t/24*Math.PI*2,cx=an[0]+Math.cos(th)*(cw/2+rad),cy=ay+Math.sin(th)*(ch/2+rad*.8),r=[cx-cw/2,cy-ch/2,cx+cw/2,cy+ch/2];if(!B.in(r,10))continue;
      const hv=hard(r),cost=hv*40+B.cost(r)*.6+rad*4+legC(r,an)+(z&&hitR(r,z.r)?1e6:0);if(!b||cost<b.cost)b={r,cost,hv}}return b};
  const names=[];
  for(const k of rank){const i=ds[k],W0=M.WK[k],wk=W0&&!W0.cont?W0.w:null,z=inZ[k]!=null?zooms[inZ[k]]:null,an=z?(()=>{const q=z.zv.P(+i.lon,+i.lat);return [z.r[0]+q[0],z.r[1]+q[1]]})():pin[k],ay=an[1]-(z?10:16),nm=pdfName(wk?wk.title:i.title)||pdfTitle(i.title,60);
    const u=pdfMomPhoto({ty:'stop',i,wk:W0&&W0.w,kids:wk?walkKids(wk):null});let best=null,cw,ch,L;
    if(u)for(const f of [1,.88,.78,.7]){const [w0,h0]=sizeOf(k);cw=Math.max(96,w0*f);L=Math.min(2,pdfWrap(nm,8,700,cw*PX-3.4).length);ch=Math.max(h0*f,(pdfCapH(L)+15)/PX);const b=place(k,cw,ch,an,ay,z);if(b&&(!best||b.hv<best.hv))best={...b,cw,ch,L};if(best&&best.hv===0)break}
    // no photo of its own, or no room for one without covering something: its name beside the pin
    if(!best||best.hv>260){names.push({k,nm,an,z});continue}
    PDF_USED.add(u);B.add([best.r[0]-4,best.r[1]-4,best.r[2]+4,best.r[3]+4]);
    const ec=wk?null:eachCost(i),sub=wk?walkKidsN(wk)+' paradas a pie':i.dur?durTxt(i.dur):'',mny=ec?'$'+pdfN(ec):'',room=best.cw*PX-3.4-pdfTW((i.t||'')+'  '+sub,7,600)-2;
    cards.push({k,r:best.r,cw:best.cw,ch:best.ch,L:best.L,an,z,nm:pdfCut(nm,8,700,best.cw*PX-3.4,2),u,t:i.t||'',sub,ec:mny&&pdfTW(mny,7,700)<room?mny:''})}
  cards.sort((p,q)=>p.k-q.k);
  // each card and its tail are one white shape: the tail leaves the card's edge in two rounded fillets and tapers to its pin
  let paper='';for(const cd of cards){const rx=2.4/PX,f=9,[x0,y0]=cd.r,x1=x0+cd.cw,y1=y0+cd.ch,cx=(x0+x1)/2,cy=(y0+y1)/2,tx=cd.an[0],ty=cd.an[1]-(cd.z?0:21),stop=cd.z?7:17;let tail='';
    const [gap,sd]=[[x0-tx,'l'],[tx-x1,'r'],[y0-ty,'t'],[ty-y1,'b']].sort((p,q)=>q[0]-p[0])[0];
    if(gap>stop+4&&Math.hypot(tx-cx,ty-cy)<280){const hw=Math.min(14,Math.max(9,gap*.2)),m=hw+f+rx,cl=(v,a,b)=>Math.max(a+m,Math.min(b-m,v));
      const E=sd==='l'?[x0,cl(ty,y0,y1)]:sd==='r'?[x1,cl(ty,y0,y1)]:sd==='t'?[cl(tx,x0,x1),y0]:[cl(tx,x0,x1),y1],nn=sd==='l'?[-1,0]:sd==='r'?[1,0]:sd==='t'?[0,-1]:[0,1],t=[-nn[1],nn[0]],dx=tx-E[0],dy=ty-E[1],L=Math.hypot(dx,dy);
      if(L>stop+6&&L<190){const u=[dx/L,dy/L],A=[tx-u[0]*stop,ty-u[1]*stop],at=(p,k)=>[E[0]+t[0]*p+nn[0]*k,E[1]+t[1]*p+nn[1]*k],F=q=>pdfF(q[0])+' '+pdfF(q[1]);
        const S1=at(hw*.8,f*.9),S2=at(-hw*.8,f*.9),M1=[(S1[0]+A[0])/2-t[0]*hw*.22,(S1[1]+A[1])/2-t[1]*hw*.22],M2=[(S2[0]+A[0])/2+t[0]*hw*.22,(S2[1]+A[1])/2+t[1]*hw*.22];
        tail=`M${F(at(hw+f,-12))}L${F(at(hw+f,0))}Q${F(at(hw,0))} ${F(S1)}Q${F(M1)} ${F(A)}Q${F(M2)} ${F(S2)}Q${F(at(-hw,0))} ${F(at(-hw-f,0))}L${F(at(-hw-f,-12))}Z`}}
    const d=pdfRR(x0,y0,x1,y1,rx);paper+=`<g fill="none">${pdfSoft(d+tail)}</g><path d="${d}" fill="#fff"/>${tail?`<path d="${tail}" fill="#fff"/>`:''}`}
  let over='';for(const z of zooms){z.B=pdfBook(ZW,ZH);for(const k of z.ks){const q=z.zv.P(+ds[k].lon,+ds[k].lat);z.B.add(NUM[k]?[q[0]-14,q[1]-33,q[0]+14,q[1]+5]:[q[0]-6,q[1]-6,q[0]+6,q[1]+6])}z.B.add([ZW-32,0,ZW,24])}
  for(const x of names){const t=pdfCut(x.nm,7.8,700,46,1),w=tw(t,7.8,700)+18;
    if(x.z){const q=[x.an[0]-x.z.r[0],x.an[1]-x.z.r[1]-17],r=around(q,w,LBH,17).concat([[q[0]-w/2,q[1]+24,q[0]+w/2,q[1]+24+LBH]]).find(r=>x.z.B.free(r,5,false));if(r){x.z.B.add(r);over+=`<span class="lab nam" style="${pdfAt(x.z.r[0]+r[0],x.z.r[1]+r[1])};width:${pdfMm(w)}mm">${pdfEsc(t)}</span>`}continue}
    const q=[x.an[0],x.an[1]-18],r=near(around(q,w,LBH,20),w,LBH,q,38);if(r)box('lab nam',r,pdfEsc(t))}

  // ---- the stations where a ride starts and ends: a white disc ringed in its line's colour, its name beside it where there is room ----
  const seen=[];for(const pc of SHOW.filter(p=>p.t==='ride').map(p=>p.pc))for(const [s,q] of [[pc.a,pc.ll[0]],[pc.z,pc.ll[pc.ll.length-1]]]){const [x,y]=v.P(q[0],q[1]);if(keys.some(k=>{const a=P(k);return Math.hypot(a[0]-x,a[1]-y)<16}))continue;
    const nm=String(s&&s.n||'').replace(/\s*(Station|駅|站)$/i,''),dup=seen.some(z=>z.nm===nm&&Math.hypot(z.x-x,z.y-y)<40);svg+=`<circle cx="${pdfF(x)}" cy="${pdfF(y)}" r="6.5" fill="#fff" stroke="${pc.col}" stroke-width="3"/>`;if(dup)continue;seen.push({nm,x,y});B.add([x-8,y-8,x+8,y+8]);
    if(!nm||seg.some(k=>String(ds[k].title||'').toLowerCase().includes(nm.toLowerCase())))continue;const w=tw(nm,7,600)+14,r=near(around([x,y],w,18,11),w,18,[x,y],26);if(r)box('lab stn',r,pdfEsc(nm))}

  // ---- the stops ----
  const tears=[],WR=[],FA=fan(seg.filter(k=>NUM[k]&&!ds[k].mv&&!ds[k].hm&&!inW(k)&&inZ[k]==null),P);
  for(const k of seg){const i=ds[k],[x,y]=P(k),sign=(r,bg,icn)=>`<g transform="translate(${pdfF(x)} ${pdfF(y)})"><circle r="${r}" fill="${bg}" stroke="#fff" stroke-width="3"/><g transform="translate(-8 -8)" color="#fff">${ic(icn,16,2.4)}</g></g>`;
    if(i.mv){const fl=i.mv.kind==='flight';svg+=sign(15,fl?FLIGHTC:TRAINC,fl?'plane':'train');continue}
    if(i.hm){if(!cutH(k))svg+=sign(15,bed,KIND.stay.icon);continue}
    if(inW(k)){if(zooms.some(z=>z.ks.has(k))||keys.some(q=>{const a=P(q);return Math.hypot(a[0]-x,a[1]-y)<36})||seg.some(q=>ds[q].hm&&Math.hypot(P(q)[0]-x,P(q)[1]-y)<30)||WR.some(q=>Math.hypot(q[0]-x,q[1]-y)<16))continue;WR.push([x,y,k]);svg+=`<circle cx="${pdfF(x)}" cy="${pdfF(y)}" r="5" fill="#fff" stroke="${col}" stroke-width="2.6"/>`;continue}
    if(inZ[k]!=null){svg+=`<circle cx="${pdfF(x)}" cy="${pdfF(y)}" r="4.6" fill="${col}" stroke="#fff" stroke-width="1.8"/>`;continue}
    tears.push(tear(k,[x,y],FA[k]||0))}

  // ---- the trips to and from what lies off the map (the hotel, a station, an airport): a sign and a label where the way comes in or leaves ----
  const EDGE=[],SKIP=new Set(),st=x=>String(x||'').replace(/\s*(Station|International Airport|Airport)$/i,'');
  for(const x of HS.filter(hot)){const ok=outer(x.k)?x.k:x.k-1,he=HEND.get(x.k);if(!he)continue;SKIP.add(x.k);const from=he.from,mv=ds[ok].mv,fl=mv&&mv.kind==='flight',id=mv?'mv'+ok:'hm',mk=EDGE.find(z=>z.id===id&&Math.hypot(z.q[0]-he.q[0],z.q[1]-he.q[1])<44),q=mk?mk.q:he.q,cc=mv?(fl?FLIGHTC:TRAINC):bed;
    if(!mk){EDGE.push({q,id});svg+=`<g transform="translate(${pdfF(q[0])} ${pdfF(q[1])})"><circle r="15" fill="${cc}" stroke="#fff" stroke-width="3"/><g transform="translate(-8 -8)" color="#fff">${ic(mv?(fl?'plane':'train'):'bed',16,2.4)}</g></g>`;B.add([q[0]-18,q[1]-18,q[0]+18,q[1]+18])}
    let what=from?'Desde el hotel':'Al hotel';if(mv){const E=tdEnd(mv,from?1:0),at=(E&&(fl?E.name||E.city:E.name))||(from?mv.to:mv.from);what=(from?'Desde ':'Hacia ')+(!fl&&/\//.test(at)?'la estación':pdfCut(pdfTown(st(at)),7.4,700,34,1))}
    const rd=x.h.mode==='metro'?x.h.pcs.filter(p=>p.t==='ride'):[],m=x.h.min?durTxt(Math.round(x.h.min)):'',w=tw(what,7.4,700)+(rd.length?rd.reduce((a,p)=>a+tw(pdfRef(p),7,700)+12,0):16)+tw(m,7.4,700)+30,r=near(around(q,w,LBH,20),w,LBH,q,70);
    if(r)box('lab',r,`<b style="color:${pdfDeep(cc)}">${pdfEsc(what)}</b>${rd.length?rd.map(pdfLine).join(''):ic(x.h.mode==='didi'?'taxi':'walk',11,2.4)}${m}`)}
  // where the day goes on in its other map
  {const nk=seg.filter(q=>NUM[q]&&!inW(q));
    if(nk.length)for(const [k,t] of [[nk[0],o.back?'Viene del mapa '+o.back:''],[nk[nk.length-1],o.next?'Sigue en el mapa '+o.next:'']])if(t&&inZ[k]==null){const q=P(k),w=tw(t,7.2,700)+16,r=near([[q[0]-w/2,q[1]+8,q[0]+w/2,q[1]+8+LBH]].concat(around([q[0],q[1]-18],w,LBH,20)),w,LBH,[q[0],q[1]-18],52);if(r)box('lab ink',r,t)}}

  // ---- the minutes of each way: just beside its line, never on another ----
  const said=new Set();for(const b of badges){if(SKIP.has(b.hk)||HID.has(b.hk)||said.has(b.tx))continue;const hs=SHOW.filter(p=>p.hk===b.hk),sp=b.pi==null?hs:SP.filter(p=>p.hk===b.hk&&p.pi===b.pi);if(!hs.length||!sp.length)continue;said.add(b.tx);const s=sp.reduce((a,c)=>pdfLen(c.Q)>pdfLen(a.Q)?c:a),Q=laneQ(s.Q,s.off||0),others=SHOW.filter(p=>p!==s&&p.t==='ride').map(p=>p.Q);let put=null;
    lp:for(const f of [.5,.4,.6,.3,.7,.22,.78,.15,.85])for(const off of [19,-19,26,-26,36,-36,48,-48]){const [x,y,an]=pdfAlong(Q,f),nx=-Math.sin(an*Math.PI/180),ny=Math.cos(an*Math.PI/180),ex=Math.abs(nx)*(b.w/2-12),mx=x+nx*(off+Math.sign(off)*ex),my=y+ny*off,r=[mx-b.w/2,my-LBH/2,mx+b.w/2,my+LBH/2];if(B.free(r,8,false)&&!others.some(R=>pdfOff([mx,my],R)<pdfOff([mx,my],Q)-2)){put=r;break lp}}
    if(put)box('lab leg',put,b.h)}
  // a walk's landmarks by name, right beside their points
  for(const [x,y,k] of WR){const nm=pdfCut(pdfTitle(String(ds[k].title||''),40),7,600,38,1),w=tw(nm,7,600)+14,r=around([x,y],w,18,9).find(r=>B.free(r,6,false));if(r)box('lab stn',r,pdfEsc(nm))}

  const cardH=cards.map(cd=>{const w=cd.cw*PX,h=cd.ch*PX,cap=pdfCapH(cd.L);return `<div class="sc" style="${pdfAt(cd.r[0],cd.r[1])};width:${w.toFixed(2)}mm;height:${h.toFixed(2)}mm">${pdfPhoto(cd.u,'',w-2.2,h-cap-1.1)}<i class="no" style="background:${col}">${NUM[cd.k]}</i><b>${pdfEsc(cd.nm)}</b><small><em style="color:${col}">${cd.t}</em>${pdfEsc(cd.sub)}${cd.ec?`<u>${cd.ec}</u>`:''}</small></div>`}).join('');
  // the key: only the lines drawn on this map
  const tys=new Set(SHOW.map(p=>p.t)),rc=[...new Set(SHOW.filter(p=>p.t==='ride').map(p=>p.col))].slice(0,3),its=[];
  if(tys.has('walk')||tys.has('paseo'))its.push(['dot','A pie']);if(tys.has('car'))its.push([CARC,'Taxi o DiDi']);if(rc.length)its.push([rc.length>1?`linear-gradient(90deg,${rc.map((c,j)=>`${c} ${j*100/rc.length}% ${(j+1)*100/rc.length}%`).join(',')})`:rc[0],'Metro']);
  let key='';if(its.length){const w=its.reduce((a,x)=>a+tw(x[1],7,600)+34,10),h=22,cs=[[G,H-G-h],[W-G-w,H-64-h],[W/2-w/2,H-G-h]].map(([x,y])=>[x,y,x+w,y+h]),r=cs.find(q=>B.free(q,4,false))||cs.find(q=>B.free(q,4,true));
    if(r)box('lab key',r,its.map(([c,t])=>`<span><i ${c==='dot'?`class="dt" style="--c:${col}"`:`style="background:${c}"`}></i>${t}</span>`).join(''))}
  const mpp=156543.03*Math.cos(v.lat*Math.PI/180)/2**v.z,m=[50,100,200,250,500,1000,2000,5000,10000,20000].reduce((a,q)=>q/mpp<=W*.12?q:a,50),bw=m/mpp,sr=[W-G-bw-6,H-52,W-G,H-20];
  const scale=B.free(sr,4,true)?`<g class="scale"><path d="M${pdfF(W-G-bw)} ${H-30}v5h${pdfF(bw)}v-5" stroke="#1b1a19" stroke-width="1.5" fill="none"/><text x="${pdfF(W-G-bw/2)}" y="${H-35}" text-anchor="middle">${m>=1000?m/1000+' km':m+' m'}</text></g>`:'';
  return pdfFrame(v,`<rect width="${W}" height="${H}" fill="#fff" fill-opacity=".3"/>`+svg+scale,`<svg class="mo" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${paper}</svg>`+top+tears.join('')+zoomH+over+cardH+(o.extra||''))}
// the caption under a card's photo: the name on one or two lines, then the time
const pdfCapH=L=>1.1+3.4*L+.5+3+1.5;
// how far a point is from a line
function pdfOff(q,R){let m=1e9;for(let r=1;r<R.length;r++){const a=R[r-1],b=R[r],dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((q[0]-a[0])*dx+(q[1]-a[1])*dy)/L2));m=Math.min(m,Math.hypot(a[0]+dx*t-q[0],a[1]+dy*t-q[1]))}return m}
// a line's name as its sign has it; the ring line's is a Chinese character
const pdfRef=p=>String(p.ref||'').replace(/^环线?$/,'Loop');
const pdfLine=p=>`<i class="ln" style="--lc:${p.col};--lt:${pdfInk(p.col)}">${pdfEsc(pdfRef(p))}</i>`;
const walkKidsN=w=>T.items.filter(x=>x.walk===w.id&&x.id!==w.id&&(dayOfItem(x)!=null)).length;

// ---------- a train or flight drawn as on the trip board: its line and vehicle, the stations as white rings ----------
// moves: the day's trains and flights. A flight to or from the Americas gets the whole Pacific (the view wraps the date line)
function pdfLegMap(moves,W,H,o){o=o||{};const legs=moves.map(m=>{const e=pdfLegEnds(m);if(!e)return null;const P=[{...e.a,code:m.from,t:m.t}];
    for(const s of (m.stops||[])){const q=apLL(s.ap);if(q)P.push({lon:q[0],lat:q[1],code:s.ap,t:s.dep,via:1})}
    let arr='';try{const a=mvArr(m);if(a)arr=a.t+(a.dp?' +'+a.dp:'')}catch(e){}P.push({...e.b,code:m.to,t:arr});return {m,P}}).filter(Boolean);
  if(!legs.length)return null;
  const all=legs.flatMap(l=>l.P),world=all.some(p=>p.lon<60);
  if(world){const sp=a=>Math.max(...a)-Math.min(...a),L=all.map(p=>+p.lon),L2=L.map(x=>x<0?x+360:x);if(sp(L2)<sp(L))for(const p of all)if(p.lon<0)p.lon+=360}
  const sm=W<400,pad=o.pad||(sm?[44,44,44,44]:[120,150,120,150]),fitP=all.map(p=>[+p.lon,+p.lat]);
  const rails=(a,b)=>typeof railRoute==='function'?railRoute(a,b):null;
  if(!world)for(const L of legs)if(L.m.kind==='train')for(let j=1;j<L.P.length;j++){const rr=rails(L.P[j-1],L.P[j]);if(rr)for(let q=0;q<rr.length;q+=4)fitP.push(rr[q])}
  const v=pdfFit(fitP,W,H,[pad[0],pad[1],W-pad[2],H-pad[3]],world?3.2:9,sm?1.2:world?1.6:1.95);if(world)v.wrap=true;
  const B=pdfBook(W,H);for(const r of o.block||[])B.add(r);let svg='',top='';
  for(const L of legs){const fl=L.m.kind==='flight';for(let j=1;j<L.P.length;j++){const a=L.P[j-1],b=L.P[j],p=v.P(+a.lon,+a.lat),q=v.P(+b.lon,+b.lat);let Q;
      if(fl){const dx=q[0]-p[0],dy=q[1]-p[1],cx=(p[0]+q[0])/2-dy*.16,cy=(p[1]+q[1])/2+dx*.16;Q=[];for(let s=0;s<=24;s++){const t=s/24;Q.push([(1-t)**2*p[0]+2*(1-t)*t*cx+t*t*q[0],(1-t)**2*p[1]+2*(1-t)*t*cy+t*t*q[1]])}}
      else{const rr=rails(a,b);Q=rr?rr.map(z=>v.P(z[0],z[1])):[p,q]}
      svg+=pdfBoard(Q,fl?'flight':'train',sm?5:8,true);for(let s=0;s<Q.length;s+=2)B.add([Q[s][0]-8,Q[s][1]-8,Q[s][0]+8,Q[s][1]+8],1)}}
  const pts=[];for(const L of legs)for(const p of L.P){const [x,y]=v.P(+p.lon,+p.lat);if(pts.some(s=>Math.hypot(s.x-x,s.y-y)<10))continue;pts.push({p,x,y,fl:L.m.kind==='flight'});
    svg+=`<circle cx="${pdfF(x)}" cy="${pdfF(y)}" r="${sm?5.4:7.6}" fill="#fff" stroke="#1b1a19" stroke-width="${sm?2.8:3.6}"/>`;B.add([x-10,y-10,x+10,y+10])}
  for(const {p,x,y,fl} of pts){const nm=pdfTown(p.via?(typeof apCity==='function'&&apCity(p.code))||p.code:p.n||p.code),sub=p.via?'escala':p.t||'',f=sm?7.4:9.4,g=sm?7:7.6,w=(pdfTW(nm,f,700)+(sub?pdfTW(sub,g,700)+4.6:2)+3.4)/PX,h=sm?21:27,A=sm?10:14;
    const r=[[x+A,y-h/2],[x-A-w,y-h/2],[x-w/2,y-A-h],[x-w/2,y+A],[x+A,y-h-A],[x-A-w,y+A]].map(([a,b])=>[a,b,a+w,b+h]).find(r=>B.free(r,4,true));if(!r)continue;B.add(r);
    top+=`<span class="tag${sm?' sm':''}" style="${pdfAt(r[0],r[1])};--pc:${p.via?'#6c6863':fl?FLIGHTC:pdfDeep(TRAINC)}"><b>${pdfEsc(nm)}</b>${sub?`<i>${pdfEsc(sub)}</i>`:''}</span>`}
  return pdfFrame(v,svg,top+(o.extra||''),o.cls)}
