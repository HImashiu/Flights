// ---------- the itinerary as a PDF: a printed brochure of the Week and Day views ----------
// One A4 landscape document built from the same data and helpers as the itinerary, laid out like a city guide or an
// architecture practice's book: photographs everywhere and to the edge, few typefaces in many sizes, a 12-column grid,
// each city its own colour (as the city guides colour each edition) and a map drawn as a plan for every day.
//   Cover: a full-bleed photo and the title.  Route: the route drawn on China and Japan, the cities with their photos.
//   A page a week (the Week view: a strip of the seven days' photos, then a row a day with the hours across).
//   A page a city (its colour, its photo, its highlights) and a page a day with stops (the Day view: the stops in order with
//   their photos, the walk, metro or DiDi between them, and the day drawn on the city's metro map).
// The browser prints it, so the photos travel inside the PDF.

const pdfEsc=s=>esc(s==null?'':String(s));
const PDF_DF=new Map();const pdfDate=(d,o)=>{o=o||{weekday:'long',day:'numeric',month:'long'};const k=JSON.stringify(o);let f=PDF_DF.get(k);if(!f){f=new Intl.DateTimeFormat('es-CO',{...o,timeZone:'UTC'});PDF_DF.set(k,f)}const v=f.format(dateOf(d)).replace(/ de /g,' ');return o.weekday&&!o.day?v.charAt(0).toUpperCase()+v.slice(1):v};
const pdfSpan=(a,b)=>String(fmtSpan(a,b)).replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g,m=>({Jan:'ene',Apr:'abr',Aug:'ago',Dec:'dic'})[m]||m.toLowerCase());
const pdfShort=c=>c?String(c.name).replace(' · ',' y '):'';
const pdfMove=i=>!!i&&(i.kind==='train'||i.kind==='flight');
const pdf2=n=>String(n).padStart(2,'0');
// a photo wide enough for print: Wikimedia's thumbnails come at 500 px, ask for its next standard size (960); a file smaller than
// that has no such copy, so the original thumbnail sits under it as a second background and shows where the big one fails
const pdfImg=u=>u&&/^https:\/\/upload\.wikimedia\.org\/.*\/thumb\/.*\/\d+px-[^/]+$/.test(u)?String(u).replace(/\/(\d+)px-([^/]+)$/,(m,n,f)=>+n<960?'/960px-'+f:m):u||'';
const pdfNorm=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/\(.*?\)/g,'').replace(/[^a-z0-9\u3040-\u9fff]+/g,' ').trim();

// ---------- a photo for everything ----------
// a stop's own photo; else the guide's photo of the same place; else its Wikipedia lead image; else the guide's nearest place
// with a photo (within 700 m); else the city's photo. A flight or train shows where it lands, a stay its own photo or its city
function pdfGuideMatch(i){if(typeof GD==='undefined'||!GD||!GD.places)return null;const t=pdfNorm(i.title);if(!t)return null;
  const c=cityById(i.city),ks=c?String(c.name).split(' · ').map(pdfNorm):[];
  return GD.places.find(p=>p.img&&(!ks.length||ks.includes(p.c))&&[p.n,p.wt,p.lo].some(n=>n&&pdfNorm(n)===t))||null}
function pdfGuideNear(i,m){if(typeof GD==='undefined'||!GD||!GD.places||i.lat==null)return null;let best=null,bd=m||700;
  for(const p of GD.places){if(!p.img||!p.ll)continue;const d=km(i,{lat:p.ll[0],lon:p.ll[1]})*1000;if(d<bd){bd=d;best=p}}return best}
function pdfCityPhoto(c){const u=pdfCityPhoto0(c);if(u||!c)return u;const it=T.items.find(i=>i.city===c.id&&dayOfItem(i)!=null&&i.photos&&i.photos[0]&&i.kind!=='stay');return it?it.photos[0]:''}
function pdfCityPhoto0(c){if(!c)return '';if(c.travel){const j=T.cities.indexOf(c);c=T.cities.slice(j+1).find(x=>!x.travel&&!x.open)||T.cities.slice(0,j).reverse().find(x=>!x.travel&&!x.open)}
  if(!c)return '';try{return cityPhoto(c)||''}catch(e){return ''}}
function pdfPhotoOf(i){if(!i)return '';
  if(i.syn){const s=i.stay;return s&&s.photos&&s.photos[0]||''}
  if(pdfMove(i)){const B=tdEnd(i,1);const c=B&&T.cities.find(x=>!x.travel&&x.lat!=null&&km(x,B)<80);return pdfCityPhoto(c||cityById(i.city))}
  if(i.photos&&i.photos[0])return i.photos[0];
  if(i.kind==='stay')return pdfCityPhoto(cityById(i.city));
  const g=pdfGuideMatch(i);if(g)return g.img;
  const w=typeof THUMB!=='undefined'&&typeof wkT==='function'?THUMB[wkT(i.title)]:'';if(w)return w;
  const n=pdfGuideNear(i);if(n)return n.img;
  const wg=typeof THUMB!=='undefined'?THUMB['@'+i.id]:'';if(wg)return wg;
  return pdfCityFb(i)}
// the city's own photo stands in for a stop without one only when the stop is in town: a canyon or a station two hours out gets none
function pdfCityFb(i,c){c=c||cityById(i&&i.city);if(!i||!c||i.lat==null||c.lat==null||km(i,c)>25)return '';return pdfCityPhoto(c)}
// the Wikipedia lead images the guide does not have, asked for before the document is built (at most a few seconds)
async function pdfThumbs(){if(typeof THUMB==='undefined'||typeof wiki!=='function')return;
  const need=[...new Set(T.items.filter(i=>dayOfItem(i)!=null&&!pdfMove(i)&&i.kind!=='stay'&&!(i.photos&&i.photos[0])&&!pdfGuideMatch(i)).map(i=>wkT(i.title)).filter(t=>t&&!(t in THUMB)))];
  for(let k=0;k<need.length;k+=20){const part=need.slice(k,k+20);try{const j=await wiki({action:'query',prop:'pageimages',piprop:'thumbnail',pithumbsize:'800',redirects:'1',titles:part.join('|')});
      const map={};(j.query.normalized||[]).concat(j.query.redirects||[]).forEach(x=>map[x.to]=x.from);part.forEach(t=>THUMB[t]='');
      Object.values(j.query.pages||{}).forEach(pg=>{let t=pg.title;while(map[t])t=map[t];if(pg.thumbnail)THUMB[t]=pg.thumbnail.source})}catch(e){return}}
  // a stop whose name finds no article: the nearest article within a kilometre that has a picture
  const near=T.items.filter(i=>dayOfItem(i)!=null&&!pdfMove(i)&&i.kind!=='stay'&&i.lat!=null&&!(i.photos&&i.photos[0])&&!pdfGuideMatch(i)&&!THUMB[wkT(i.title)]&&!pdfGuideNear(i)&&!(('@'+i.id) in THUMB));
  for(let k=0;k<near.length;k+=6)await Promise.all(near.slice(k,k+6).map(async i=>{THUMB['@'+i.id]='';try{const j=await wiki({action:'query',generator:'geosearch',ggscoord:i.lat+'|'+i.lon,ggsradius:'1000',ggslimit:'6',prop:'pageimages',piprop:'thumbnail',pithumbsize:'800'});
      const pg=Object.values(j.query&&j.query.pages||{}).filter(p=>p.thumbnail&&!/\.svg|station|platform|lobby|metro|rail_transit/i.test(p.thumbnail.source)).sort((a,b)=>(a.index||0)-(b.index||0))[0];if(pg)THUMB['@'+i.id]=pg.thumbnail.source}catch(e){}}));
  try{localStorage.setItem('trip-thumbs',JSON.stringify(THUMB))}catch(e){}}

// ---------- the day, as the Day view orders it ----------
// the stops in order, each with the way there from the stop before (as stopList builds it) and a number for the map
function pdfDayStops(d){const its=T.items.filter(i=>dayOfItem(i)===d);let main=its.filter(i=>!i.grp||isChosen(i));
  const sk=i=>(toMin(i.t)??9999)+(i.dayShift||0)*1440-(isWalkHead(i)?.5:0);
  if(main.length&&typeof hmEntries==='function'){try{const ex=hmEntries(d,main);main=main.map(i=>ex.back.get(i.id)||i).concat(ex.add)}catch(e){}}
  main.sort((a,b)=>sk(a)-sk(b));
  const out=[];let prev=null,ride=null,n=0;
  for(const i of main){if(i.kind==='ride'){ride=i;continue}
    let hop=null;
    if(prev){if(ride)hop={mode:'didi',txt:ride.title.replace(/^DiDi\s*/,'DiDi · ')+(eachCost(ride)?' · '+fmtN(eachCost(ride)):'')};
      else{const a=pdfMove(prev)?tdEnd(prev,1):prev,b=pdfMove(i)?tdEnd(i):i;
        if(a&&b&&a.lat&&b.lat){const k=km(a,b)*1.3;if(k>.15&&k<90){try{const bb={...b,go:i.go,city:i.city},H=hopPlan(a,bb,cityById(i.city)||cityById(prev.city));hop={mode:H.mode,txt:hopTxt(H),a,b:bb,move:pdfMove(prev)||pdfMove(i)}}catch(e){}}}}}
    ride=null;out.push({i,hop,n:i.syn?0:++n});prev=i}
  if(ride&&prev)out.push({i:null,hop:{mode:'didi',txt:ride.title+(eachCost(ride)?' · '+fmtN(eachCost(ride)):'')}});
  return out}
function pdfDayTotal(d){let t=0;try{t=lkDayItems(d).filter(i=>i.kind!=='food').reduce((a,i)=>a+(eachCost(i)||0),0)+dayMetro(d).reduce((a,x)=>a+(x.cop||0),0)}catch(e){}return t}
function pdfStayName(i){const n=stayShort(i);if(!/^https?:|www\.|\.com\b/i.test(n))return n;return 'Hotel en '+pdfShort(cityById(i.city))}
function pdfStayOf(c){return c&&!c.travel?T.items.find(i=>i.kind==='stay'&&i.city===c.id&&(!i.grp||isChosen(i)))||null:null}
function pdfHero(d,L){L=L||pdfDayStops(d);const c=cityOnDay(d);const its=L.map(x=>x.i).filter(i=>i&&!i.syn&&!pdfMove(i)&&i.kind!=='stay');
  const own=its.find(i=>i.photos&&i.photos[0]);if(own)return {url:own.photos[0],cap:own.title};
  for(const i of its){const u=pdfPhotoOf(i);if(u&&u!==pdfCityPhoto(c))return {url:u,cap:i.title}}
  const mv=L.map(x=>x.i).find(pdfMove);return mv?{url:pdfPhotoOf(mv),cap:pdfShort(cityById(mv.city))}:{url:pdfCityPhoto(c),cap:pdfShort(c)}}

// ---------- the streets of every walk and DiDi ride, and the walks at each end of a metro ride, asked for before the plans are drawn ----------
// (the map finds them on the road tiles; at most 15 seconds, after which a path not found yet is drawn straight)
async function pdfRoutes(ms){if(typeof ROUTES!=='undefined')for(const [k,v] of ROUTES)if(v&&v.fail)ROUTES.delete(k);if(typeof hopRoute!=='function'||typeof solveRoutes!=='function')return;const n=tripDays(),t0=Date.now(),lim=ms||30000;
  // the live map clears the queue when it redraws, so ask again until every path is found or known to fail
  for(let pass=0;pass<6&&Date.now()-t0<lim;pass++){
    for(let d=1;d<=n;d++)try{pdfDay(d)}catch(e){}
    for(let d=1;d<=n;d++)for(const x of pdfDayStops(d)){const h=x.hop;if(!h||!h.a||h.move)continue;
      try{const H=hopPlan(h.a,h.b);if(H.mode==='metro')hopPieces(H,h.a,h.b);else hopRoute(h.a,h.b,H.mode==='walk'?'foot':'car')}catch(e){}}
    await new Promise(r=>setTimeout(r,120));if(!RWANT.length&&!RBUSY)break;
    while(Date.now()-t0<lim&&(RWANT.length||RBUSY)){if(!RBUSY)solveRoutes();await new Promise(r=>setTimeout(r,200))}}}
// a city's photos: its own, then the guide's best places there, for days and strips that would otherwise repeat one picture
function pdfCityPics(c){const out=[];const add=u=>{if(u&&!out.includes(u))out.push(u)};add(pdfCityPhoto(c));
  if(c&&c.travel){const j=T.cities.indexOf(c);c=T.cities.slice(j+1).find(x=>!x.travel&&!x.open)||c}
  if(c&&typeof GD!=='undefined'&&GD&&GD.places){const ks=String(c.name).split(' · ').map(pdfNorm);GD.places.filter(p=>p.img&&ks.includes(p.c)).sort((a,b)=>(b.uq||0)-(a.uq||0)).forEach(p=>add(p.img))}
  return out}
// a travel day drawn as its legs: where the trains and flights leave from and land, on the land when it is all in Asia
function pdfLegEnds(i){const A=tdEnd(i),B=tdEnd(i,1);const ll=x=>x&&x.lat!=null&&x.lon!=null?{lat:+x.lat,lon:+x.lon,n:x.city||x.name||''}:null;
  let a=ll(A),b=ll(B);if(!a&&typeof apLL==='function'){const q=apLL(i.from);if(q)a={lon:q[0],lat:q[1],n:i.from}}if(!b&&typeof apLL==='function'){const q=apLL(i.to);if(q)b={lon:q[0],lat:q[1],n:i.to}}
  return a&&b?{a,b}:null}
// ---------- pieces ----------
// a photo as a background, in layers: the big copy, the small one, and a fallback (the city's photo) for a link that no longer opens
// photos that show the wrong season for a June trip, swapped for summer ones
const PDF_SWAP={'Ueno_park.jpg':'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/be/Shinobazu_pond_%40_Ueno_Park_%2814273619522%29.jpg/960px-Shinobazu_pond_%40_Ueno_Park_%2814273619522%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail','Sumida_Park.jpg':'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2d/Sumida_River_%2B_Tokyo_Skytree_%40_Asakusa_%2813824463095%29.jpg/960px-Sumida_River_%2B_Tokyo_Skytree_%40_Asakusa_%2813824463095%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'};
const pdfSwap=u=>{if(!u)return u;for(const k in PDF_SWAP)if(u.includes('/'+k+'/')||u.endsWith('/'+k))return PDF_SWAP[k];return u};
function pdfPhoto(url,cls,cap,fb){url=pdfSwap(url);const ls=[...new Set([pdfImg(url),url,fb&&fb!==url?pdfImg(fb):'',fb&&fb!==url?fb:''].filter(Boolean))],bg=ls.map(u=>`url('${pdfEsc(u)}')`).join(',');return `<div class="ph ${cls||''}"${bg?` style="background-image:${bg}"`:''}>${cap?`<span class="cap">${pdfEsc(cap)}</span>`:''}</div>`}
function pdfFoot(n,label,inv){return `<div class="foot${inv?' inv':''}"><span>${pdfEsc(T.name||'Itinerario')}</span><span>${pdfEsc(label||'')}</span><span>${pdf2(n)}</span></div>`}
function pdfTags(i){const t=typeof tagTxt==='function'?tagTxt(i):'';const w=isWalkHead(i)?'Paseo · '+walkKids(i).length+' puntos':'';return [w,t].filter(Boolean)}

// ---------- pages ----------
function pdfCover(){const n=tripDays(),cs=T.cities.filter(c=>!c.travel&&!c.open);
  const hero=cs.map(pdfCityPhoto).find(Boolean)||'';const ppl=(T.people||[]).map(p=>p.name).join(' · ');
  return `<section class="pg cover">${pdfPhoto(hero,'cvph')}<div class="cvshade"></div>
    <div class="cvtop"><span>Itinerario</span><span>${n} días · ${cs.length} ciudades</span></div>
    <div class="cvt"><h1>${pdfEsc(T.name||'Viaje')}</h1><p>${pdfEsc(pdfDate(1,{day:'numeric',month:'long'}))} — ${pdfEsc(pdfDate(n,{day:'numeric',month:'long',year:'numeric'}))}</p></div>
    <div class="cvb"><span>${pdfEsc(cs.map(pdfShort).join('  ·  '))}</span><span>${pdfEsc(ppl)}</span></div></section>`}

// ---------- the app's map on a page ----------
// Every map in the document is a view (pdfmap.js) drawn in three layers: the base (the app's own tiles and colours, rendered to a
// picture before the document is built), the lines and pins as on the live map (an SVG in the view's pixels), and the labels and
// photo cards (HTML set in millimetres). A view pixel prints at PX mm, so the app's 13 px labels print at the size they read on screen.
const PX=.27;
const pdfF=n=>(+n).toFixed(1);
const pdfAt=(x,y)=>`left:${(x*PX).toFixed(2)}mm;top:${(y*PX).toFixed(2)}mm`;
const pdfD=(v,ll)=>ll.map((q,i)=>{const p=v.P(q[0],q[1]);return (i?'L':'M')+pdfF(p[0])+' '+pdfF(p[1])}).join('');
const pdfDs=P=>P.map((p,i)=>(i?'L':'M')+pdfF(p[0])+' '+pdfF(p[1])).join('');
// a route's screen path made clean: no hairpins or little back-and-forth bits, fewer points, corners rounded
function pdfClean(Q,tol){if(!Q||Q.length<3)return Q;tol=tol||3.2;let P=[Q[0]];for(const q of Q)if(Math.hypot(q[0]-P[P.length-1][0],q[1]-P[P.length-1][1])>1.5)P.push(q);if(P.length<2)return [Q[0],Q[Q.length-1]];
  const last=Q[Q.length-1];if(P[P.length-1]!==last)P[P.length-1]=last;
  for(let pass=0;pass<4;pass++){let ch=false;for(let i=1;i<P.length-1;i++){const a=P[i-1],b=P[i],c=P[i+1],u=[b[0]-a[0],b[1]-a[1]],w=[c[0]-b[0],c[1]-b[1]],lu=Math.hypot(...u),lw=Math.hypot(...w);
      if(!lu||!lw)continue;const cs=(u[0]*w[0]+u[1]*w[1])/(lu*lw);if(cs<-.35&&Math.min(lu,lw)<(tol>4?70:40)){P.splice(i,1);i--;ch=true}}if(!ch)break}
  const dp=(A)=>{if(A.length<3)return A;const a=A[0],b=A[A.length-1],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;let mi=0,md=0;
    for(let i=1;i<A.length-1;i++){const d=Math.abs((A[i][0]-a[0])*dy-(A[i][1]-a[1])*dx)/L;if(d>md){md=d;mi=i}}return md>tol?dp(A.slice(0,mi+1)).slice(0,-1).concat(dp(A.slice(mi))):[a,b]};
  P=dp(P);for(let it=0;it<2;it++){if(P.length<3)break;const R=[P[0]];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];if(i>0)R.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25]);if(i<P.length-2)R.push([a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}R.push(P[P.length-1]);P=R}
  return P}
function pdfBaseImg(v){const u=PDFM.url.get(v.key);if(!u)PDFM.want.set(v.key,{lon:v.lon,lat:v.lat,z:v.z,W:v.W,H:v.H,wrap:!!v.wrap});
  return u?`<img class="mb" src="${pdfEsc(u)}" alt="">`:'<div class="mb mb0"></div>'}
function pdfFrame(v,svg,html,cls,style){return `<div class="mf ${cls||''}" style="width:${(v.W*PX).toFixed(2)}mm;height:${(v.H*PX).toFixed(2)}mm;${style||''}">${pdfBaseImg(v)}<svg class="mo" viewBox="0 0 ${v.W} ${v.H}" preserveAspectRatio="none">${svg}</svg>${html||''}<span class="attr">© OpenStreetMap · OpenFreeMap</span></div>`}
// rectangles kept apart: every label, card, pin and badge books its box, and a new one goes only where nothing is booked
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
const PRC='stroke-linecap="round" stroke-linejoin="round" fill="none"';
const pdfRide=(d,col)=>`<path d="${d}" stroke="#1E1E24" stroke-opacity=".16" stroke-width="13" ${PRC} transform="translate(0 1.5)"/><path d="${d}" stroke="#fff" stroke-width="10" ${PRC}/><path d="${d}" stroke="${col}" stroke-width="6" ${PRC}/>`;
const pdfDots=(d,col)=>`<path d="${d}" stroke="#fff" stroke-width="10" stroke-dasharray="0 10" ${PRC}/><path d="${d}" stroke="${col||'#3F4B5B'}" stroke-width="6.2" stroke-dasharray="0 10" ${PRC}/>`;
const pdfArc=(Q,col)=>{const [a,b]=[Q[0],Q[Q.length-1]],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,dx=b[0]-a[0],dy=b[1]-a[1],k=.14,d=`M${pdfF(a[0])} ${pdfF(a[1])}Q${pdfF(mx-dy*k)} ${pdfF(my+dx*k)} ${pdfF(b[0])} ${pdfF(b[1])}`;return `<path d="${d}" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${col}" stroke-width="2.6" stroke-dasharray="7 5" fill="none" stroke-linecap="round"/>`};
const pdfBand=(d,col)=>`<path d="${d}" stroke="#fff" stroke-width="8" ${PRC}/><path d="${d}" stroke="${col}" stroke-width="4.4" ${PRC}/>`;
const pdfTrail=d=>`<path d="${d}" stroke="#fff" stroke-width="11" ${PRC}/><path d="${d}" stroke="#16A34A" stroke-width="7" stroke-opacity=".85" ${PRC}/>`;
function pdfBoard(P,mode,w,veh){const col=mode==='flight'?FLIGHTC:TRAINC,d=pdfDs(P);let s=`<path d="${d}" stroke="#fff" stroke-width="${w+5}" ${PRC}/><path d="${d}" stroke="${col}" stroke-width="${w}" ${PRC}/>`;
  if(veh&&pdfLen(P)>90){const [x,y,a]=pdfAlong(P,.5),V=vehShape(mode==='flight'?'flight':'train',col,w);s+=`<g transform="translate(${pdfF(x)} ${pdfF(y)}) rotate(${a.toFixed(0)})">${V.g}</g>`}return s}
const pdfInk=c=>{const m=/^#?([0-9a-f]{6})$/i.exec(c||'');if(!m)return '#fff';const n=parseInt(m[1],16);return (.2126*(n>>16)+.7152*(n>>8&255)+.0722*(n&255))/255>.62?'#1E1E24':'#fff'};
const pdfSym=c=>c==='JPY'||c==='CNY'?'¥':(c||'')+' ';

// ---------- a day as the map draws it ----------
// The stops in time order as the live map joins them (dayRoute: the hotel it starts from, the stops, the hotel it ends at), the
// stations of a train or flight that day set in, each walk counted as one stop; and each hop as the pieces it is travelled in,
// along the streets, the metro track or the rail line, with its minutes and its price for one of us
function pdfDay(d){const ds=dayRoute(d).map(i=>({...i}));
  for(const m of dayMoves(d)){const A=pdfMoveEnd(m),B=pdfMoveEnd(m,1);if(!A||!B)continue;const tm=toMin(m.t);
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
// the hop in words, for the day's list: how, how long, how far or which line, and the price for one of us
function pdfHopTxt(h,c){if(!h||h.mode==='paseo'||h.mode==='far')return null;
  const jp=c&&c.country==='Japan',money=h.fare?`${h.est?'about ':''}${pdfSym(h.fare.cur)}${fmtN(h.fare.p)} each`:h.cost?fmtN(h.cost)+' COP each':'';
  if(h.mode==='move')return null;
  if(h.mode==='walk'){const m=h.km!=null?h.km<1?Math.round(h.km*100)*10+' m':h.km.toFixed(1)+' km':'';return {ic:'walk',col:'#5B6B7F',t:'A pie',s:[durTxt(h.min),m].filter(Boolean).join(' · ')}}
  if(h.mode==='metro'){const rides=h.pcs.filter(p=>p.t==='ride');return {ic:'metro',col:rides[0]?rides[0].col:'#475569',t:'Metro',lines:rides.map(r=>({ref:r.ref,col:r.col,n:String(r.ln||'').replace(/\s*\(.*$/,'')})),s:[durTxt(h.min),h.wIn!=null&&h.wIn+h.wOut>0?`walk ${h.wIn+h.wOut} min`:''].filter(Boolean).join(' · '),cop:h.cost,est:h.est}}
  return {ic:'taxi',col:(c&&c.color)||'#E8590C',t:h.ride?String(h.ride.title).replace(/\s*·.*$/,''):hopName('didi',jp),s:[durTxt(h.min),h.km!=null?(h.km<10?h.km.toFixed(1):Math.round(h.km))+' km':''].filter(Boolean).join(' · '),cop:h.cost,est:h.est}}

// ---------- the day on the app's map, with the photos of its stops joined by the way between them ----------
// seg: the indices of the day's stops on this page. The view fits them with room around for the cards; the hops are drawn as on the
// live map; each stop gets its teardrop and a photo card set beside it where nothing else is (a thin line back to its pin);
// the stations, the walk's landmarks and the minutes of each hop go where there is room left
function pdfStopPhoto(i,w){if(!i)return '';if(!i.hm&&!(i.photos&&i.photos[0])&&!w){const x=pdfExtraPhoto(i);if(x)return x}if(i.hm)return (i.stay&&i.stay.photos&&i.stay.photos[0])||pdfCityPhoto(cityById(i.city));
  if(i.photos&&i.photos[0])return i.photos[0];const g=pdfGuideMatch(i);if(g)return g.img;if(w&&w.photos&&w.photos[0])return w.photos[0];return pdfPhotoOf(i)}
function pdfDayMap(M,seg,W,H,o){PDF_USED.clear();o=o||{};const {ds,NUM,inW,hops}=M,c=M.c||{},col=c.color||'#E8590C';
  const S=new Set(seg),G=12,gap=36,keys=seg.filter(k=>NUM[k]),n=keys.length;
  // every hop on this page, with the stops it joins, so its label can say which way it goes (1 → 2)
  const HS=seg.filter(k=>k>0&&S.has(k-1)).map(k=>({k,h:hops[k]})).filter(x=>x.h&&x.h.mode!=='far'&&!(x.h.mode==='move'&&x.h.km>60)),hs=HS.map(x=>x.h);
  const numAt=k=>{for(let j=k;j>=0;j--){if(NUM[j]&&!(M.WK[j]&&M.WK[j].cont))return NUM[j];if(ds[j].hm)return 'H'}return null};
  const nextNum=k=>{for(let j=k;j<ds.length;j++){if(NUM[j])return NUM[j];if(ds[j].hm)return 'H'}return null};
  const outer=k=>!!(ds[k]&&(ds[k].hm||ds[k].mv)),hot=x=>outer(x.k)||outer(x.k-1);
  // the view frames the stops and the ways between them; the hotel joins it only when it is close by, otherwise its trips run off the edge to a label
  const stopPts=seg.filter(k=>!outer(k)).map(k=>[+ds[k].lon,+ds[k].lat]);
  const ptsOf=L=>{const r=[];for(const x of L)for(const p of x.h.pcs)for(let j=0;j<p.ll.length;j+=Math.max(1,Math.floor(p.ll.length/12)))r.push(p.ll[j]);return r};
  let P2=stopPts.concat(ptsOf(HS.filter(x=>!hot(x))));
  if(stopPts.length){const xs=stopPts.map(p=>p[0]),ys=stopPts.map(p=>p[1]),bw=Math.max(.004,Math.max(...xs)-Math.min(...xs)),bh=Math.max(.004,Math.max(...ys)-Math.min(...ys));for(const hk of seg.filter(outer)){const hx=+ds[hk].lon,hy=+ds[hk].lat;
    if(hx>Math.min(...xs)-bw*.45&&hx<Math.max(...xs)+bw*.45&&hy>Math.min(...ys)-bh*.45&&hy<Math.max(...ys)+bh*.45){ds[hk].near=1;P2=P2.concat([[hx,hy]],ptsOf(HS.filter(x=>x.k===hk||x.k-1===hk)))}}}
  if(!P2.length)P2=seg.map(k=>[+ds[k].lon,+ds[k].lat]);
  const area=[8,8,W-8,H-8],pd=o.pad||[150,128,150,138];
  let v=pdfFit(P2,W,H,[pd[0],pd[1],W-pd[2],H-pd[3]],16.4,9.5);
  // on the story map the day's opening box sits top left: if it would hide a stop, frame the stops below it
  if(o.story&&o.block&&o.block[0]){const hb=o.block[0],hid=()=>stopPts.some(q=>{const [x,y]=v.P(q[0],q[1]);return x>hb[0]-14&&x<hb[2]+14&&y>hb[1]-14&&y<hb[3]+34});
    if(hid()){v=pdfFit(P2,W,H,[pd[0],Math.max(pd[1],hb[3]+46),W-pd[2],H-pd[3]],16.4,9.5);if(hid())v=pdfFit(P2,W,H,[Math.max(pd[0],hb[2]+40),pd[1],W-pd[2],H-pd[3]],16.4,9.5)}}
  const B=pdfBook(W,H);let svg='',html='',top='';
  // when a label's first spots are taken, look in widening rings around its point for one clear of lines, pins, cards and other labels
  const ringF=(ops,m,mx)=>{if(!ops||!ops.length)return null;const w=ops[0][2]-ops[0][0],h=ops[0][3]-ops[0][1],cx=ops.reduce((a,r)=>a+(r[0]+r[2])/2,0)/ops.length,cy=ops.reduce((a,r)=>a+(r[1]+r[3])/2,0)/ops.length;
    for(const rad of [14,24,36,50,66,84,106,130,160,200].filter(r=>!mx||r<=mx))for(let t=0;t<16;t++){const th=t/16*Math.PI*2,x=cx+Math.cos(th)*(w/2+rad),y=cy+Math.sin(th)*(h/2+rad*.6),r=[x-w/2,y-h/2,x+w/2,y+h/2];if(B.free(r,m||6,false))return r}return null};
  if(o.block)for(const r of o.block)B.add(r);
  const P=k=>v.P(+ds[k].lon,+ds[k].lat);
  // the routes
  let rs='';const badges=[];
  const edges=[];
  const LANE=new Map();
  // the story map draws every leg clean: a metro line follows its track, a car ride is one smooth curve, a short walk one straight stroke
  const cleanPc=(pc,PJ)=>{const Q=pc.ll.map(q=>PJ(q[0],q[1]));if(Q.length<2)return null;const L=pdfLen(Q),a=Q[0],b=Q[Q.length-1],ch=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(pc.t==='ride')return pdfClean(Q,2.2);
    if(pc.t==='car'){if(ch<6)return null;const nx=-(b[1]-a[1])/ch,ny=(b[0]-a[0])/ch,bend=Math.min(56,ch*.12),c=[(a[0]+b[0])/2+nx*bend,(a[1]+b[1])/2+ny*bend],R=[];
      for(let i=0;i<=28;i++){const t=i/28,u=1-t;R.push([u*u*a[0]+2*u*t*c[0]+t*t*b[0],u*u*a[1]+2*u*t*c[1]+t*t*b[1]])}return R}
    if(pc.t==='walk'){if(L<18)return null;if(ch<70||ch/L>.6)return [a,b];return pdfClean(Q,12)}
    if(pc.t==='paseo'){if(L<18)return null;return pdfClean(Q,8)}
    return Q};
  const nearQ=(Q,R,th)=>{let hit=0,n=0;for(let j=0;j<Q.length;j+=Math.max(1,Math.floor(Q.length/30))){n++;const p=Q[j];for(let r=1;r<R.length;r++){const a=R[r-1],b=R[r],dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L2));if(Math.hypot(a[0]+dx*t-p[0],a[1]+dy*t-p[1])<th){hit++;break}}}return n?hit/n:0};
  const tone=(c,f)=>{const h=String(c||'#888').replace('#',''),n=parseInt(h.length===3?h.split('').map(x=>x+x).join(''):h,16);let r=n>>16&255,g=n>>8&255,b=n&255;const lum=(.299*r+.587*g+.114*b)/255,ff=lum>.55?-f:f*1.15;
    const m=x=>Math.round(ff<0?x*(1+ff):x+(255-x)*ff);return `rgb(${m(r)},${m(g)},${m(b)})`};
  // one leg drawn: its line (white edge, colour band) and a plain row of chevrons as wide as the band, spaced by their own length
  const rendPc=(Q,t,lc,sc)=>{if(!Q||Q.length<2)return '';const d=pdfDs(Q);let out='';
    const Hh=(t==='ride'?9.4:t==='walk'?6.6:t==='paseo'?7:4.4)*sc,Wd=Hh+(t==='ride'?3:t==='car'?3.6:1.8)*sc,cc=t==='walk'?'#56606E':t==='paseo'?'#16A34A':lc;
    if(t==='board')return pdfBoard(Q,'train',7,true);
    if(t==='ride')out+=`<path d="${d}" stroke="#1E1E24" stroke-opacity=".14" stroke-width="${pdfF(Wd+.6*sc)}" ${PRC} transform="translate(0 ${pdfF(1.4*sc)})"/>`;
    out+=`<path d="${d}" stroke="#fff" stroke-width="${pdfF(Wd)}" ${PRC}/><path class="rt" d="${d}" stroke="${cc}" stroke-width="${pdfF(Hh)}" ${PRC}/>`;
    const L=pdfLen(Q),ln=Hh,th=ln*.46,pitch=ln*2,ink=tone(cc,.2);if(L<pitch*1.5)return out;
    const a=ln/2,h=Hh/2,cv=`M${pdfF(-a)} ${pdfF(-h)}L${pdfF(-a+th)} ${pdfF(-h)}L${pdfF(a)} 0L${pdfF(-a+th)} ${pdfF(h)}L${pdfF(-a)} ${pdfF(h)}L${pdfF(a-th)} 0Z`;
    const n=Math.max(0,Math.floor((L-2*ln)/pitch)+1),off=(L-((n-1)*pitch+ln))/2;
    for(let k=0;k<n;k++){const [x,y,ang]=pdfAlong(Q,(off+k*pitch+ln/2)/L);out+=`<path transform="translate(${pdfF(x)} ${pdfF(y)}) rotate(${ang.toFixed(1)})" d="${cv}" fill="${ink}"/>`}
    return out};
  const SP=[];
  const laneQ=(Q,off)=>{if(!off||Q.length<2)return Q;return Q.map((p,j)=>{const a=Q[Math.max(0,j-1)],b=Q[Math.min(Q.length-1,j+1)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;return [p[0]-dy/L*off,p[1]+dx/L*off]})};
  // a trip to or from what lies off the map ends at a clear stop just inside the edge: the line is cut there, nothing runs on past it
  const TRIM=new Map(),HEND=new Map();if(o.story){const m=58,inA2=q=>q[0]>=m&&q[0]<=W-m&&q[1]>=m&&q[1]<=H-m&&!(o.block||[]).some(r=>q[0]>r[0]-10&&q[0]<r[2]+10&&q[1]>r[1]-10&&q[1]<r[3]+10);
    HS.forEach((x,xi)=>{if(!hot(x))return;const ok=outer(x.k)?x.k:x.k-1;if(ds[ok].near||inA2(v.P(+ds[ok].lon,+ds[ok].lat)))return;const from=ok===x.k-1;
      const SQ=x.h.pcs.map(pc=>pc.ll.map(q=>v.P(q[0],q[1])));let cp=-1,cj=-1;
      if(from){outer1:for(let a=0;a<SQ.length;a++)for(let j=0;j<SQ[a].length;j++)if(inA2(SQ[a][j])){cp=a;cj=j;break outer1}}
      else{outer2:for(let a=SQ.length-1;a>=0;a--)for(let j=SQ[a].length-1;j>=0;j--)if(inA2(SQ[a][j])){cp=a;cj=j;break outer2}}
      if(cp<0)return;HEND.set(x.k,{q:SQ[cp][cj],from});
      x.h.pcs.forEach((pc,pi)=>{if(from?pi<cp:pi>cp)TRIM.set(xi+':'+pi,null);else if(pi===cp)TRIM.set(xi+':'+pi,from?pc.ll.slice(cj):pc.ll.slice(0,cj+1))})})}
  const CHEV=[];
  let hx=-1;for(const {k:hk2,h} of HS){hx++;
    // a short hop between two stops close together is one straight stroke on foot; two stops almost on top of each other need no line at all
    let shortH=null;if(o.story&&!['metro','move','far'].includes(h.mode)&&S.has(hk2-1)&&!h.pcs.some((q,pi)=>TRIM.has(hx+':'+pi))&&ds[hk2-1].lat!=null&&ds[hk2].lat!=null){const a=P(hk2-1),b=P(hk2),dd=Math.hypot(a[0]-b[0],a[1]-b[1]);
      if(dd<22)continue;if((h.km||0)<.4||(h.mode==='walk'&&dd<90)){shortH=1;const t=h.pcs.length&&h.pcs.every(q=>q.t==='paseo')?'paseo':'walk',ll=[[+ds[hk2-1].lon,+ds[hk2-1].lat],[+ds[hk2].lon,+ds[hk2].lat]];SP.push({hk:hk2,t,ll,Q:[a,b],col:'#56606E',short:1})}}
    const a0=numAt(hk2-1),b0=nextNum(hk2),dir=a0!=null&&b0!=null?`${a0==='H'?'Hotel':a0} → ${b0==='H'?'Hotel':b0}`:'';const tag=dir?`<em class="rbn">${dir}</em>`:'';
    h.pcs.forEach((pc0,pi)=>{const tk=hx+':'+pi;if(TRIM.has(tk)&&(!TRIM.get(tk)||TRIM.get(tk).length<2))return;const pc=TRIM.has(tk)?Object.assign({},pc0,{ll:TRIM.get(tk)}):pc0;if(o.story){if(shortH)return;const Q=cleanPc(pc,v.P);if(Q)SP.push({hk:hk2,t:['ride','walk','paseo','car'].includes(pc.t)?pc.t:'board',ll:pc.ll,Q,col:pc.t==='ride'?pc.col:col,pc});return}const off=LANE.get(hx+':'+pi)||0,Q0=o.story?pdfClean(pc.ll.map(q=>v.P(q[0],q[1])),pc.t==='ride'?2.2:pc.t==='car'?4:6):pc.ll.map(q=>v.P(q[0],q[1])),Q=laneQ(Q0,off),d=o.story?pdfDs(Q):pdfD(v,pc.ll);
      if(o.story)CHEV.push({Q,t:pc.t,col:pc.t==='ride'?pc.col:pc.t==='walk'?'#3F4B5B':pc.t==='paseo'?'#16A34A':pc.t==='car'?col:'#fff'});
      rs+=pc.t==='ride'?(o.story?`<path d="${d}" stroke="#1E1E24" stroke-opacity=".14" stroke-width="13" ${PRC} transform="translate(0 1.4)"/><path d="${d}" stroke="#fff" stroke-width="12.4" ${PRC}/><path d="${d}" stroke="${pc.col}" stroke-width="9.4" ${PRC}/>`:pdfRide(d,pc.col)):pc.t==='walk'?(o.story?`<path d="${d}" stroke="#fff" stroke-width="8.4" ${PRC}/><path d="${d}" stroke="#56606E" stroke-width="6.6" ${PRC}/>`:pdfDots(d)):pc.t==='paseo'?pdfTrail(d):pc.t==='car'?(pc.ll.length<=2?pdfArc(pc.ll.map(q=>v.P(q[0],q[1])),col):pdfBand(d,col)):pdfBoard(Q,pc.fl?'flight':'train',7,true)});
    // the line along the route is soft-booked: a badge may sit on it, a card would rather not
    for(const pc of h.pcs){const Q=pc.ll.map(q=>v.P(q[0],q[1]));for(let j=1;j<Q.length;j++){const a=Q[j-1],b=Q[j],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/14);for(let s=0;s<n;s++){const x=a[0]+(b[0]-a[0])*s/n,y=a[1]+(b[1]-a[1])*s/n;B.add([x-6,y-6,x+6,y+6],1)}}}
    if(h.mode==='metro')h.pcs.forEach((pc,j)=>{const Q=pc.ll.map(q=>v.P(q[0],q[1]));if(pc.t==='ride')badges.push({Q,hk:hk2,h:tag+`<i class="rln" style="--lc:${pc.col};--lt:${pdfInk(pc.col)}">${pdfEsc(pc.ref)}</i>${durTxt(Math.round(pc.min))}`,w:durTxt(Math.round(pc.min)).length*6.6+pc.ref.length*7+40+(dir?dir.length*5.2+8:0)});
        else{const m=j===0?h.wIn:j===h.pcs.length-1?h.wOut:0;if(m>=3&&pdfLen(Q)>56)badges.push({Q,hk:hk2,sub:1,h:`${ic('walk',11,2.4)}${m} min`,w:62})}});
    else if((h.mode==='walk'||h.mode==='didi')&&h.min){const Q=h.pcs[0].ll.map(q=>v.P(q[0],q[1]));if(pdfLen(Q)>70)badges.push({Q,hk:hk2,h:tag+`${ic(h.mode==='walk'?'walk':'taxi',11,2.4)}${durTxt(h.min)}`,w:durTxt(h.min).length*6.6+36+(dir?dir.length*5.2+8:0)})}}
  svg+=rs;
  // two legs on the same streets share one line; only a leg that comes back the way it went keeps two lanes, nearly touching; a little walk around one place is left out
  let HIDB=new Set(),zfr='';
  if(o.story){const stopP=keys.map(k=>P(k)),ACC=[],e=q=>q[q.length-1];
    for(const p of SP){if(p.t==='board'){p.ok=1;continue}
      if((p.t==='walk'||p.t==='paseo')&&!p.short){const a=p.Q[0],b=e(p.Q);if(pdfLen(p.Q)<120&&stopP.some(q=>Math.hypot(q[0]-a[0],q[1]-a[1])<26&&Math.hypot(q[0]-b[0],q[1]-b[1])<26)){p.ok=0;continue}}
      let hit=null;for(const r of ACC)if(nearQ(p.Q,r.Q,9)>.5){hit=r;break}
      if(!hit){ACC.push(p);p.ok=1;continue}
      const rev=Math.hypot(p.Q[0][0]-e(hit.Q)[0],p.Q[0][1]-e(hit.Q)[1])<40&&Math.hypot(e(p.Q)[0]-hit.Q[0][0],e(p.Q)[1]-hit.Q[0][1])<40;
      if(rev&&!hit.off){p.ok=1;p.off=4.6;hit.off=-4.6;ACC.push(p)}else p.ok=0}
    for(const p of SP)if(p.off<0)p.off=4.6}
  // the way the day goes: a row of chevrons inside every line, a tone of the line's own colour, pointing on to the next stop
  // a plain row of chevrons, all the same size and tone, evenly spaced along the line
  // a plain row like a road marking: each arrow as tall as the line's colour band, as long as it is tall, with thick arms, and a gap as long as an arrow
  for(const c of CHEV){const L=pdfLen(c.Q);const walk=c.t==='walk',lc=walk?'#56606E':c.col,Hh=c.t==='ride'?9.4:walk?6.6:c.t==='paseo'?7:4.4,ln=Hh,th=ln*.46,pitch=ln*2,ink=tone(lc,.2);if(L<pitch*1.5)continue;
    const a=ln/2,h=Hh/2,d=`M${pdfF(-a)} ${pdfF(-h)}L${pdfF(-a+th)} ${pdfF(-h)}L${pdfF(a)} 0L${pdfF(-a+th)} ${pdfF(h)}L${pdfF(-a)} ${pdfF(h)}L${pdfF(a-th)} 0Z`;
    const n=Math.max(0,Math.floor((L-2*ln)/pitch)+1),off=(L-((n-1)*pitch+ln))/2;
    for(let k=0;k<n;k++){const at=off+k*pitch+ln/2,[x,y,ang]=pdfAlong(c.Q,at/L);
      svg+=`<path transform="translate(${pdfF(x)} ${pdfF(y)}) rotate(${ang.toFixed(1)})" d="${d}" fill="${ink}"/>`}}
  // where stops crowd together on the map, a zoom box shows them closer, with their own pins and ways; on the map a dashed frame marks the spot
  const pin={};for(const k of keys)pin[k]=P(k);
  const par={};const fnd=k=>par[k]===k?k:(par[k]=fnd(par[k]));for(const k of keys)par[k]=k;
  for(let x=0;x<keys.length;x++)for(let y=x+1;y<keys.length;y++){const A=pin[keys[x]],Bp=pin[keys[y]];if(Math.hypot(A[0]-Bp[0],A[1]-Bp[1])<(o.story?80:54))par[fnd(keys[x])]=fnd(keys[y])}
  const grp={};for(const k of keys)(grp[fnd(k)]=grp[fnd(k)]||[]).push(k);
  const groups=Object.values(grp).filter(g=>g.length>=2).sort((p,q)=>q.length-p.length).slice(0,o.story?3:2);
  const ZW=W>900?300:250,ZH=W>900?228:200,zooms=[],inZ={};let zoomH='';
  for(const g of groups){const ks=new Set();for(const k of g){ks.add(k);for(let j=k+1;j<ds.length&&inW(j);j++)ks.add(j)}
    const gp=[...ks].map(k=>[+ds[k].lon,+ds[k].lat]),gh=HS.filter(x=>ks.has(x.k)&&ks.has(x.k-1));for(const x of gh)for(const pc of x.h.pcs)for(const q of pc.ll)gp.push(q);
    const zv=pdfFit(gp,ZW,ZH,[44,46,ZW-44,ZH-30],17.2,v.z+1);if(zv.z<v.z+(o.story?1.4:.9))continue;
    const Q=gp.map(q=>v.P(q[0],q[1])),rx0=Math.min(...Q.map(q=>q[0]))-12,ry0=Math.min(...Q.map(q=>q[1]))-26,rx1=Math.max(...Q.map(q=>q[0]))+12,ry1=Math.max(...Q.map(q=>q[1]))+10,reg=[rx0,ry0,rx1,ry1];
    const cx=(rx0+rx1)/2,cy=(ry0+ry1)/2,cand=[[G,G],[W-G-ZW,G],[G,H-G-ZH],[W-G-ZW,H-G-ZH],[W/2-ZW/2,G],[W/2-ZW/2,H-G-ZH],[G,H/2-ZH/2],[W-G-ZW,H/2-ZH/2]].map(([x,y])=>[x,y,x+ZW,y+ZH]);
    const hit=(r,q)=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1];let best=null;
    for(const r of cand){if(hit(r,reg)||zooms.some(z=>hit(r,z.r))||B.R.some(q=>!q.soft&&hit(r,q)))continue;const cost=B.cost(r)*3+Math.hypot((r[0]+r[2])/2-cx,(r[1]+r[3])/2-cy);if(!best||cost<best.cost)best={r,cost}}
    if(!best)continue;const r=best.r;B.add(r);zooms.push({r,reg,zv,g,ks});for(const k of g)inZ[k]=zooms.length-1;
    // the zoom box: its own base, the group's ways and pins
    let zs='',zt='';if(o.story){for(const x of gh)for(const p of SP)if(p.hk===x.k&&p.ok)zs+=rendPc(cleanPc({t:p.t,ll:p.ll},zv.P),p.t,p.col,.8);
      const zst=[];for(const x of gh)for(const p of SP)if(p.hk===x.k&&p.ok&&p.t==='ride')for(const q of [p.ll[0],p.ll[p.ll.length-1]]){const [qx,qy]=zv.P(q[0],q[1]);if(zst.some(z=>Math.hypot(z[0]-qx,z[1]-qy)<12))continue;zst.push([qx,qy]);zs+=`<circle cx="${pdfF(qx)}" cy="${pdfF(qy)}" r="4.6" fill="#fff" stroke="${p.col}" stroke-width="2.4"/>`}}
    else for(const x of gh)for(const pc of x.h.pcs){const d=o.story?pdfDs(pdfClean(pc.ll.map(q=>zv.P(q[0],q[1])),pc.t==='ride'?2.2:3)):pdfD(zv,pc.ll);zs+=pc.t==='ride'?pdfRide(d,pc.col):pc.t==='walk'?pdfDots(d):pc.t==='paseo'?pdfTrail(d):pc.t==='car'?(pc.ll.length<=2?pdfArc(pc.ll.map(q=>zv.P(q[0],q[1])),col):pdfBand(d,col)):''}
    if(!o.story)for(const x of gh)for(const pc of x.h.pcs)if(pc.t==='ride')for(const q of [pc.ll[0],pc.ll[pc.ll.length-1]]){const [qx,qy]=zv.P(q[0],q[1]);zs+=`<circle cx="${pdfF(qx)}" cy="${pdfF(qy)}" r="5.5" fill="#fff" stroke="${pc.col}" stroke-width="2.6"/>`}
    for(const k of ks){const [qx,qy]=zv.P(+ds[k].lon,+ds[k].lat);if(inW(k)&&!NUM[k]){zs+=`<circle cx="${pdfF(qx)}" cy="${pdfF(qy)}" r="4.5" fill="#fff" stroke="#15803D" stroke-width="2.4"/>`;continue}zt+=`<span class="tear sm" style="${pdfAt(qx,qy)};--pc:${col}"><i>${NUM[k]}</i></span>`}
    const zm=Math.round(2**(zv.z-v.z));
    zoomH+=`<div class="zoomw${o.story?' zs':''}" style="${pdfAt(r[0],r[1])};--zc:${col}">${pdfFrame(zv,`<rect width="${ZW}" height="${ZH}" fill="#fff" fill-opacity=".25"/>`+zs,zt+`<span class="zx">×${zm}</span>`,'zoomf')}</div>`;
    if(o.story){// a rounded frame in the day's colour on the map, and a light wedge from it to the box, along the outside of both
      const pts=[[rx0,ry0,0],[rx1,ry0,0],[rx1,ry1,0],[rx0,ry1,0],[r[0],r[1],1],[r[2],r[1],1],[r[2],r[3],1],[r[0],r[3],1]],cr=(o1,a,b)=>(a[0]-o1[0])*(b[1]-o1[1])-(a[1]-o1[1])*(b[0]-o1[0]);
      const so=[...pts].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),lo=[],up=[];for(const q of so){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q)}for(const q of so.reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],q)<=0)up.pop();up.push(q)}
      const hull=lo.slice(0,-1).concat(up.slice(0,-1));for(let t=0;t<hull.length;t++){const a=hull[t],b=hull[(t+1)%hull.length];if(a[2]!==b[2])zfr+=`<path d="M${pdfF(a[0])} ${pdfF(a[1])}L${pdfF(b[0])} ${pdfF(b[1])}" stroke="${col}" stroke-opacity=".38" stroke-width="1.1" fill="none"/>`}
      zfr+=`<rect x="${pdfF(rx0)}" y="${pdfF(ry0)}" width="${pdfF(rx1-rx0)}" height="${pdfF(ry1-ry0)}" rx="12" fill="${col}" fill-opacity=".07" stroke="${col}" stroke-opacity=".8" stroke-width="1.8"/>`;B.add(reg,1);continue}
    svg+=`<rect x="${pdfF(rx0)}" y="${pdfF(ry0)}" width="${pdfF(rx1-rx0)}" height="${pdfF(ry1-ry0)}" rx="10" fill="#fff" fill-opacity=".35" stroke="#1E1E24" stroke-opacity=".55" stroke-width="1.4" stroke-dasharray="4 3"/>`;
    // the frame and its box joined at their nearest corners
    const pt=(R,x,y)=>[Math.max(R[0],Math.min(R[2],x)),Math.max(R[1],Math.min(R[3],y))],zc=[(r[0]+r[2])/2,(r[1]+r[3])/2],e1=pt(reg,...zc),e2=pt(r,...e1);
    svg+=`<path d="M${pdfF(e1[0])} ${pdfF(e1[1])}L${pdfF(e2[0])} ${pdfF(e2[1])}" stroke="#1E1E24" stroke-opacity=".45" stroke-width="1.2" stroke-dasharray="4 3" fill="none"/>`;B.add(reg,1)}
  if(o.story){for(const z of zooms)for(const x of HS)if(z.ks.has(x.k)&&z.ks.has(x.k-1))HIDB.add(x.k);
    for(const p of SP)if(p.ok&&!HIDB.has(p.hk)){const Q=laneQ(p.Q,p.off||0);svg+=rendPc(Q,p.t,p.col,1);const w=p.t==='ride'?8:6;
      for(let j=1;j<Q.length;j++){const a=Q[j-1],b=Q[j],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/8);for(let t=0;t<n;t++){const x=a[0]+(b[0]-a[0])*t/n,y=a[1]+(b[1]-a[1])*t/n;B.add([x-w,y-w,x+w,y+w],1)}}}svg+=zfr}
  // pins in the book: nothing may cover a stop
  for(const k of seg){const [x,y]=P(k);if(ds[k].hm)B.add([x-17,y-17,x+17,y+17]);else if(inW(k)||inZ[k]!=null)B.add([x-6,y-6,x+6,y+6]);else B.add([x-23,y-45,x+23,y+6])}
  // the photo cards: each beside its own stop (or beside its pin in the zoom box), the day's main stops larger, the rest smaller
  const span=k=>{const i=ds[k],W0=M.WK[k];let d=i.dur||45;if(W0&&!W0.cont&&W0.w){const e=pdfEndOf(i,M,k),t=toMin(i.t);if(e!=null&&t!=null)d=Math.max(d,e-t)}return d};
  const rank=[...keys].sort((p,q)=>span(q)-span(p)||p-q),sh=(W>900?1.12:1)*(n>=8?.84:n>=6?.9:1)*(o.story?(n<=4?1.3:n<=6?1.16:1.06):1);
  const sizeOf=k=>{const r=rank.indexOf(k),z=r===0&&n>1?[170,156]:r<Math.max(1,Math.round(n/3))+(n>1?1:0)?[134,126]:[110,104];return [z[0]*sh,z[1]*sh]};
  const hard=r0=>{const r=[r0[0]-5,r0[1]-5,r0[2]+5,r0[3]+5];let a=0;for(const q of B.R)if(!q.soft&&r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1])a+=(Math.min(r[2],q[2])-Math.max(r[0],q[0]))*(Math.min(r[3],q[3])-Math.max(r[1],q[1]));return a};
  // the hotel's name beside its sign
  {const hk=seg.find(k=>ds[k].hm);if(hk!=null){const i=ds[hk],[x,y]=P(hk),nm=pdfShortStay(i.stay||i),w=Math.min(230,nm.length*6.6+28);
    const ops=[[x+19,y-12,x+19+w,y+12],[x-19-w,y-12,x-19,y+12],[x-w/2,y+19,x+w/2,y+43],[x-w/2,y-43,x+w/2,y-19]],op=ops.find(r=>B.free(r,6,false))||(o.story?ringF(ops,6):ops.find(r=>B.free(r,6,true)));if(op){B.add(op);top+=`<span class="hlbl" style="${pdfAt(op[0],op[1])};width:${(w*PX).toFixed(2)}mm">${ic('bed',10,2.4)}${pdfEsc(nm)}</span>`}}}
  const cards=[];
  // a card's line to its pin must not run under another card
  const legC=(r,an)=>{const qx=Math.max(r[0],Math.min(r[2],an[0])),qy=Math.max(r[1],Math.min(r[3],an[1]));let c=0;for(let t=1;t<10;t++){const x=qx+(an[0]-qx)*t/10,y=qy+(an[1]-qy)*t/10;for(const o of cards){const q=o.r;if(x>q[0]-3&&x<q[2]+3&&y>q[1]-3&&y<q[3]+3)c+=3000}}for(const o of cards){const R=o.r,ox=Math.max(R[0],Math.min(R[2],o.an[0])),oy=Math.max(R[1],Math.min(R[3],o.an[1]));for(let t=1;t<10;t++){const x=ox+(o.an[0]-ox)*t/10,y=oy+(o.an[1]-oy)*t/10;if(x>r[0]-3&&x<r[2]+3&&y>r[1]-3&&y<r[3]+3)c+=3000}}const X=(a,b,c,d)=>{const o=(p,q,r)=>Math.sign((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]));return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0};for(const o of cards){const R=o.r,oq=[Math.max(R[0],Math.min(R[2],o.an[0])),Math.max(R[1],Math.min(R[3],o.an[1]))];if(X([qx,qy],an,oq,o.an))c+=1500}return c+Math.hypot(qx-an[0],qy-an[1])*.8};
  for(const k of rank){const i=ds[k],W0=M.WK[k],wk=W0&&!W0.cont?W0.w:null;let [cw,ch]=sizeOf(k);
    const z=inZ[k]!=null?zooms[inZ[k]]:null,an=z?(()=>{const q=z.zv.P(+i.lon,+i.lat);return [z.r[0]+q[0],z.r[1]+q[1]]})():pin[k],ay=an[1]-(z?10:16);
    let best=null;
    for(const rad of z?[10,30,58,92,132,180,230,290]:[10,30,58,92,132,180])for(let t=0;t<16;t++){const th=t/16*Math.PI*2,ux=Math.cos(th),uy=Math.sin(th);
      const cx=an[0]+ux*(cw/2+rad),cy=ay+uy*(ch/2+rad*.8),r=[cx-cw/2,cy-ch/2,cx+cw/2,cy+ch/2];if(!B.in(r,8))continue;
      const hv=hard(r),cost=hv*40+B.cost(r)*.6+rad*(o.story?4:1.4)+legC(r,an)+(z&&!(r[0]>=z.r[2]||r[2]<=z.r[0]||r[1]>=z.r[3]||r[3]<=z.r[1])?1e6:0);if(!best||cost<best.cost)best={r,cost,hv}}
    // no free spot: the card shrinks before it covers anything
    if(best&&best.hv>0)for(const f of [.82,.68,.56]){const w2=cw*f,h2=ch*f;let b2=null;
      for(const rad of [8,24,48,80,120,170,230,300])for(let t=0;t<16;t++){const th=t/16*Math.PI*2,cx=an[0]+Math.cos(th)*(w2/2+rad),cy=ay+Math.sin(th)*(h2/2+rad*.8),r=[cx-w2/2,cy-h2/2,cx+w2/2,cy+h2/2];if(!B.in(r,8))continue;
        const hv=hard(r),cost=hv*40+B.cost(r)*.6+rad*(o.story?4:1.4)+legC(r,an)+(z&&!(r[0]>=z.r[2]||r[2]<=z.r[0]||r[1]>=z.r[3]||r[3]<=z.r[1])?1e6:0);if(!b2||cost<b2.cost)b2={r,cost,hv}}
      if(b2&&b2.hv<best.hv){best=b2;cw=w2;ch=h2}if(best.hv===0)break}
    if(!best)continue;B.add([best.r[0]-4,best.r[1]-4,best.r[2]+4,best.r[3]+4]);
    const ttl0=pdfTitle(wk?wk.title:i.title,52),cpl0=Math.floor((cw*PX-2.4)/1.42)-(wk?2:0),ttl=ttl0.length>cpl0*3?ttl0.slice(0,cpl0*3-1).replace(/[\s·,:(]+\S*$/,'')+'…':ttl0,u=pdfMomPhoto({ty:'stop',i,wk:W0&&W0.w,kids:wk?walkKids(wk):null})||pdfStopPhoto(i,W0&&W0.w),ec=(PDF_USED.add(u),wk?null:eachCost(i));
    const sub=wk?[i.t,walkKidsN(wk)+' paradas a pie'].filter(Boolean).join(' · '):[i.t,i.dur?durTxt(i.dur):''].filter(Boolean).join(' · ');
    cards.push({k,r:best.r,cw,ch,an,ttl,u,sub,ec,wk})}
  cards.sort((p,q)=>p.k-q.k);
  let lead='';
  // each card grows a tapered white tail, like a speech bubble, that points at its own pin
  if(o.story)for(const cd of cards){const r=cd.r,z=inZ[cd.k]!=null,tx=cd.an[0],ty=cd.an[1]-(z?0:21),stop=z?7:17;
    const qx=Math.max(r[0]+10,Math.min(r[2]-10,tx)),qy=Math.max(r[1]+10,Math.min(r[3]-10,ty));let dx=tx-qx,dy=ty-qy,L=Math.hypot(dx,dy);if(L<stop+6||L>150)continue;
    // the base sits on the card's edge facing the pin, a little inside it so the tail merges with the card
    const cx=(r[0]+r[2])/2,cy=(r[1]+r[3])/2,ux=dx/L,uy=dy/L,inX=tx<r[0]||tx>r[2],inY=ty<r[1]||ty>r[3];
    const bx=inX&&!inY?(tx<r[0]?r[0]+6:r[2]-6):qx,by=inY&&!inX?(ty<r[1]?r[1]+6:r[3]-6):qy;
    const ax=tx-ux*stop,ay=ty-uy*stop,hw=Math.min(15,Math.max(9,L*.22)),vx=-uy*hw,vy=ux*hw,mx=(bx+ax)/2,my=(by+ay)/2;
    const d=`M${pdfF(bx+vx)} ${pdfF(by+vy)}Q${pdfF(mx+vx*.28)} ${pdfF(my+vy*.28)} ${pdfF(ax)} ${pdfF(ay)}Q${pdfF(mx-vx*.28)} ${pdfF(my-vy*.28)} ${pdfF(bx-vx)} ${pdfF(by-vy)}Z`;
    lead+=`<path d="${d}" fill="#000" fill-opacity=".10" transform="translate(0 1.6)" filter="url(#tsh)"/><path d="${d}" fill="#fff"/>`}
  if(lead)lead=`<defs><filter id="tsh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6"/></filter></defs>`+lead;
  // the stations where a ride starts and ends: a white disc ringed in its line's colour, its name beside it where there is room
  const stSeen=[],RPC=o.story?SP.filter(p=>p.ok&&p.t==='ride'&&!HIDB.has(p.hk)).map(p=>p.pc):[].concat(...hs.map(h=>h.pcs));for(const pc of RPC)if(pc.t==='ride')for(const [s,q] of [[pc.a,pc.ll[0]],[pc.z,pc.ll[pc.ll.length-1]]]){const [x,y]=v.P(q[0],q[1]);if(o.story&&keys.some(k=>{const a=P(k);return Math.hypot(a[0]-x,a[1]-y)<16}))continue;const sk=String(s&&s.n||'');if(stSeen.some(o=>o.n===sk&&Math.hypot(o.x-x,o.y-y)<40)){svg+=`<circle cx="${pdfF(x)}" cy="${pdfF(y)}" r="6.5" fill="#fff" stroke="${pc.col}" stroke-width="3"/>`;continue}stSeen.push({n:sk,x,y});
    svg+=`<circle cx="${pdfF(x)}" cy="${pdfF(y)}" r="6.5" fill="#fff" stroke="${pc.col}" stroke-width="3"/>`;B.add([x-8,y-8,x+8,y+8]);
    const nm=String(s&&s.n||'').replace(/\s*(Station|駅|站)$/i,'');if(!nm)continue;const w=nm.length*6.1+16;
    if(seg.some(k=>String(ds[k].title||'').toLowerCase().includes(nm.toLowerCase())))continue;
    const ops=[[x+11,y-9,x+11+w,y+9,'r'],[x-11-w,y-9,x-11,y+9,'l'],[x-w/2,y+11,x+w/2,y+29,'b'],[x-w/2,y-29,x+w/2,y-11,'t'],[x+11,y+4,x+11+w,y+22],[x-11-w,y+4,x-11,y+22],[x+11,y-22,x+11+w,y-4],[x-11-w,y-22,x-11,y-4]],op=ops.find(r=>B.free(r,6,false))||(o.story?ringF(ops.slice(0,4),6,40):ops.slice(0,4).find(r=>B.free(r,6,true)));
    if(op){B.add(op);top+=`<span class="rstn" style="${pdfAt(op[0],op[1])};width:${(w*PX).toFixed(2)}mm">${pdfEsc(nm)}</span>`}}
  // the stops: the hotel's sign, the walk's landmarks as small points, every other stop its numbered teardrop
  const tears=[],RET=[];
  // where the day starts and ends: the hotel, on the map or at the edge where its trip comes in, carries the Inicio / Final flag
  const inA0=q=>q[0]>=8&&q[0]<=W-8&&q[1]>=8&&q[1]<=H-8,isH=k=>k!=null&&ds[k]&&ds[k].hm&&ds[k].hm!=='drop'&&!(ds[k].hm==='back'&&((hops[k]&&hops[k].mode==='far')||(hops[k+1]&&hops[k+1].mode==='far')));
  const s0=seg[0],s1=seg[seg.length-1],hStart=o.story&&o.first!==false?(()=>{let r=isH(s0-1)&&!(ds[s0]&&ds[s0].mv)?s0-1:null;for(const k of seg){if(NUM[k])break;if(isH(k)&&!(ds[k+1]&&ds[k+1].mv))r=k}return r})():null,
    hEnd=o.story&&o.last!==false?(()=>{let r=isH(s1+1)&&!(ds[s1]&&ds[s1].mv)?s1+1:null;for(let j=seg.length-1;j>=0;j--){const k=seg[j];if(NUM[k])break;if(isH(k)&&!(ds[k-1]&&ds[k-1].mv))r=k}return r})():null;
  const hpos=(k,from)=>{if(k==null||!S.has(k))return null;if(ds[k].near||inA0(P(k)))return P(k);const e=HEND.get(from?k+1:k);return e?e.q:null};
  let sP=hpos(hStart,true),eP=hpos(hEnd,false);
  // a hotel too far to draw its trip (another town): a label beside the first or last stop says the way to it
  const farLab=(k,from)=>{if(k==null)return null;const hk=from?k+1:k,h=hops[hk],ot=from?k+1:k-1;if(!h||!S.has(ot)||HEND.has(hk))return null;
    const [x,y]=P(ot),what=from?'Desde el hotel':'Al hotel',sub=h.min?durTxt(Math.round(h.min)):h.km?Math.round(h.km)+' km':'',w=what.length*6.4+(sub?sub.length*6.6+12:0)+34;
    const ops=[[x+24,y-30],[x-24-w,y-30],[x-w/2,y+12],[x+24,y-6],[x-24-w,y-6],[x-w/2,y-72]].map(([a,b])=>[a,b,a+w,b+22]),op=ops.find(r=>B.free(r,6,false))||(o.story?ringF(ops,6):ops.find(r=>B.free(r,6,true)))||ops[0];B.add(op);
    top+=`<span class="hedge" style="${pdfAt(op[0],op[1])};width:${(w*PX).toFixed(2)}mm"><i class="hei" style="background:${KIND.stay.fg}">${ic('bed',9,2.6)}</i><span style="color:${KIND.stay.fg}">${what}</span>${sub}</span>`;return [(op[0]+op[2])/2,op[1]+6]};
  if(!sP)sP=farLab(hStart,true);if(!eP)eP=farLab(hEnd,false);
  // no hotel on the map yet: the first and last stops say so
  const fN=seg.findIndex(k=>NUM[k]),lN=seg.length-1-[...seg].reverse().findIndex(k=>NUM[k]),pre=fN<0?[]:seg.slice(0,fN),post=fN<0?[]:seg.slice(lN+1);
  const noS=o.story&&o.first!==false&&!pre.some(k=>isH(k)||ds[k].mv)&&!isH(s0-1),noE=o.story&&o.last!==false&&!post.some(k=>isH(k)||ds[k].mv)&&!isH(s1+1);
  if(noS||noE){const st=M.c?pdfStayOf(M.c):null,hn=st?(st.lat==null?'Hotel sin ubicación':pdfShortStay(st).slice(0,26)):'Hotel por definir',nk=seg.filter(q=>NUM[q]&&!ds[q].mv&&!inW(q));
    const tag=(k,pre)=>{const [x,y]=P(k),w=(pre+hn).length*5.9+34,ops=[];for(const rad of [26,46,70,100,140,190])for(let t=0;t<16;t++){const th=t/16*Math.PI*2,cx=x+Math.cos(th)*(w/2+rad),cy=y-12+Math.sin(th)*(11+rad*.7);ops.push([cx-w/2,cy-11,cx+w/2,cy+11])}
      const op=ops.find(r=>B.free(r,6,false))||(o.story?ringF(ops,6):ops.find(r=>B.free(r,6,true)))||ops.find(r=>B.in(r,8))||ops[0];B.add(op);
      top+=`<span class="hedge" style="${pdfAt(op[0],op[1])};width:${(w*PX).toFixed(2)}mm"><i class="hei" style="background:${KIND.stay.fg}">${ic('bed',9,2.6)}</i><span style="color:${KIND.stay.fg}">${pdfEsc(pre+hn)}</span></span>`;return [(op[0]+op[2])/2,op[1]+6]};
    if(nk.length&&noS&&!sP)sP=tag(nk[0],'');if(nk.length&&noE&&!eP){const a=P(nk[0]),b=P(nk[nk.length-1]);eP=sP&&noS&&Math.hypot(a[0]-b[0],a[1]-b[1])<260?sP:tag(nk[nk.length-1],'')}}
  for(const k of seg){const i=ds[k],[x,y]=P(k);
    if(i.mv){const fl=i.mv.kind==='flight';svg+=`<g transform="translate(${pdfF(x)} ${pdfF(y)})"><circle r="13" fill="${fl?FLIGHTC:TRAINC}" stroke="#fff" stroke-width="3"/><g transform="translate(-7 -7)" color="#fff">${ic(fl?'plane':'train',14,2.4)}</g></g>`;continue}
    if(i.hm){svg+=`<g transform="translate(${pdfF(x)} ${pdfF(y)})"><circle r="15" fill="${KIND.stay.fg}" stroke="#fff" stroke-width="3"/><g transform="translate(-8 -8)" color="#fff">${ic(KIND.stay.icon,16,2.4)}</g></g>`;continue}
    if(inW(k)){if(o.story&&(zooms.some(z=>z.ks.has(k))||keys.some(q=>{const a=P(q);return Math.hypot(a[0]-x,a[1]-y)<20})))continue;svg+=`<circle cx="${pdfF(x)}" cy="${pdfF(y)}" r="5" fill="#fff" stroke="#15803D" stroke-width="2.6"/>`;continue}
    if(inZ[k]!=null){svg+=`<circle cx="${pdfF(x)}" cy="${pdfF(y)}" r="4.6" fill="${col}" stroke="#fff" stroke-width="1.8"/>`;continue}
    const nk=seg.filter(q=>NUM[q]&&!ds[q].mv&&!ds[q].hm&&!inW(q)),fl=o.story&&nk.length>=1?(k===nk[0]&&!sP?(o.first===false?(seg.slice(0,seg.indexOf(k)).some(q=>ds[q].hm)?'':(RET.push([P(k),'Viene del otro mapa']),'')):' start'):k===nk[nk.length-1]&&!eP&&(nk.length>1||sP)?(o.last===false?(seg.slice(seg.indexOf(k)+1).some(q=>ds[q].hm)?'':(RET.push([P(k),'Sigue en el otro mapa']),'')):' end'):''):'';tears.push(`<span class="tear${fl}" style="${pdfAt(x,y)};--pc:${col}"><i>${NUM[k]}</i></span>`)}
  // the trips to and from what lies off the map (the hotel, a station, an airport): a label where the way comes in, or leaves
  const inA=q=>q[0]>=area[0]&&q[0]<=area[2]&&q[1]>=area[1]&&q[1]<=area[3];let skipB=new Set();
  const HMK=[],nmS=x=>String(x||'').replace(/\s*(Station|International Airport|Airport)$/i,'');
  for(const x of HS.filter(hot)){const ok=outer(x.k)?x.k:x.k-1;if(ds[ok].near||inA(P(ok)))continue;const from=ok===x.k-1;
    const Q=[].concat(...x.h.pcs.map(pc=>pc.ll.map(q=>v.P(q[0],q[1]))));if(Q.length<2)continue;skipB.add(x.k);
    let q;if(HEND.has(x.k))q=HEND.get(x.k).q;else{const j=from?Q.findIndex(inA):(()=>{for(let t=Q.length-1;t>=0;t--)if(inA(Q[t]))return t;return -1})();if(j<0)continue;q=Q[j]}
    const big=o.story&&HEND.has(x.k),R0=big?15:5,mk=HMK.find(z=>z.ico===(ds[ok].mv?'mv'+ok:'hm')&&Math.hypot(z.q[0]-q[0],z.q[1]-q[1])<44);if(mk)q=mk.q;
    let ico='bed',what=from?'Desde el hotel':'Al hotel',cc=KIND.stay.fg;
    if(ds[ok].mv){const m=ds[ok].mv,fl=m.kind==='flight',E=tdEnd(m,from?1:0);ico=fl?'plane':'train';cc=fl?FLIGHTC:TRAINC;what=(from?'Desde ':'Hacia ')+nmS((E&&(fl?E.name||E.city:E.name))||(from?m.to:m.from))}
    const t=pdfHopTxt(x.h,M.c),ln=t&&t.lines?t.lines.map(l=>`<i class="rln" style="--lc:${l.col};--lt:${pdfInk(l.col)}">${pdfEsc(l.ref)}</i>`).join(''):'';
    const lab=`${big?'':`<i class="hei" style="background:${cc}">${ic(ico,9,2.6)}</i>`}<span style="color:${cc}">${pdfEsc(what)}</span>${ln||(t?ic(t.ic,10,2.4):'')}${x.h.min?durTxt(Math.round(x.h.min)):''}`,w=Math.min(260,what.length*6.4+80+(ln?24:0));
    const g=R0+5,ops=[[q[0]+g,q[1]-11],[q[0]-g-w,q[1]-11],[q[0]-w/2,q[1]+g],[q[0]-w/2,q[1]-g-22],[q[0]+g,q[1]-g-16],[q[0]-g-w,q[1]-g-16],[q[0]+g,q[1]+g-6],[q[0]-g-w,q[1]+g-6]].map(([x1,y1])=>[x1,y1,x1+w,y1+22]),op=ops.find(r=>B.free(r,6,false))||(o.story?ringF(ops,6):ops.find(r=>B.free(r,6,true)));
    if(!mk){HMK.push({q,ico:ds[ok].mv?'mv'+ok:'hm'});if(big){svg+=`<g transform="translate(${pdfF(q[0])} ${pdfF(q[1])})"><circle r="${R0}" fill="${cc}" stroke="#fff" stroke-width="3"/><g transform="translate(-8 -8)" color="#fff">${ic(ico,16,2.4)}</g></g>`;B.add([q[0]-R0-3,q[1]-R0-3,q[0]+R0+3,q[1]+R0+3])}else svg+=`<circle cx="${pdfF(q[0])}" cy="${pdfF(q[1])}" r="5" fill="${cc}" stroke="#fff" stroke-width="2"/>`}
    if(op){B.add(op);top+=`<span class="hedge" style="${pdfAt(op[0],op[1])};width:${(w*PX).toFixed(2)}mm">${lab}</span>`}}
  if(sP)sP=(HMK.find(z=>Math.hypot(z.q[0]-sP[0],z.q[1]-sP[1])<44)||{q:sP}).q;if(eP)eP=(HMK.find(z=>Math.hypot(z.q[0]-eP[0],z.q[1]-eP[1])<44)||{q:eP}).q;
  {const fl=[...RET.map(([q,t])=>[[q[0],q[1]-2],t])];if(sP&&eP&&Math.hypot(sP[0]-eP[0],sP[1]-eP[1])<40)fl.push([sP,'Inicio y final']);else{if(sP)fl.push([sP,'Inicio']);if(eP)fl.push([eP,'Final'])}
    for(const [q,t] of fl){const fw=t.length*6.2+18,ops=[[0,-19],[0,44]];for(const rad of [20,36,56,80,110])for(let t=0;t<12;t++){const th=t/12*Math.PI*2;ops.push([Math.cos(th)*(fw/2+rad),Math.sin(th)*(14+rad*.7)+12])}const R=ops.map(([dx,dy])=>[q[0]+dx-fw/2,q[1]+dy-24,q[0]+dx+fw/2,q[1]+dy]),op=R.find(r=>B.free(r,8,false))||ringF(R,8)||R.find(r=>B.free(r,8,true))||R.find(r=>B.in(r,8))||R[0];
      top+=`<span class="hflag" style="${pdfAt((op[0]+op[2])/2,op[3])}">${t}</span>`;B.add(op)}}
  for(let t=badges.length-1;t>=0;t--)if(skipB.has(badges[t].hk)||HIDB.has(badges[t].hk))badges.splice(t,1);
  // a badge sits just beside its line, never on another; if there is no room beside it, on its own line
  if(o.story){const keep=[];for(const b of badges){if(HIDB.has(b.hk)||b.sub)continue;const tx=String(b.h).replace(/<[^>]+>/g,'');if(keep.some(x=>x.hk===b.hk&&x.tx===tx))continue;b.tx=tx;
      const sp=SP.filter(p=>p.hk===b.hk&&p.ok);if(sp.length){const best=sp.reduce((a,c)=>pdfLen(c.Q)>pdfLen(a.Q)?c:a);b.Q=laneQ(best.Q,best.off||0)}b.w=b.w*1.12+6;keep.push(b)}badges.length=0;badges.push(...keep)}
  for(const b of badges){let put=null;
    if(o.story){for(const f of [.5,.4,.6,.3,.7,.22,.78,.15,.85])for(const off of [20,-20,28,-28,38,-38,50,-50,64,-64]){const [mx0,my0,an]=pdfAlong(b.Q,f),nx=-Math.sin(an*Math.PI/180),ny=Math.cos(an*Math.PI/180),mx=mx0+nx*off,my=my0+ny*off,r=[mx-b.w/2,my-12,mx+b.w/2,my+12];
        if(B.free(r,8,false)){put=[mx,my,r];break}if(put)break}if(put){B.add([put[2][0]-3,put[2][1]-3,put[2][2]+3,put[2][3]+3]);top+=`<span class="rbad" style="${pdfAt(put[0],put[1])}">${b.h}</span>`}continue}
    for(const hard of [false,true]){for(const f of [.5,.4,.6,.3,.7,.22,.78])for(const off of hard?[0,18,-18,30,-30,44,-44]:[17,-17,26,-26,36,-36,50,-50]){const [mx0,my0,an]=pdfAlong(b.Q,f),nx=-Math.sin(an*Math.PI/180),ny=Math.cos(an*Math.PI/180),mx=mx0+nx*off,my=my0+ny*off,r=[mx-b.w/2,my-11,mx+b.w/2,my+11];
        if(B.free(r,6,hard)){put=[mx,my,r];break}}if(put)break;if(put)break}
    if(put){B.add(put[2]);top+=`<span class="rbad" style="${pdfAt(put[0],put[1])}">${b.h}</span>`}}
  // the walk's landmarks by name, small, beside their points
  for(const k of seg){if(!inW(k))continue;const i=ds[k],[x,y]=P(k);if(o.story&&(zooms.some(z=>z.ks.has(k))||keys.some(q=>{const a=P(q);return Math.hypot(a[0]-x,a[1]-y)<20})))continue;const nm=String(i.title||'').replace(/\s+[\(（][^)）]*[\)）]/g,'').slice(0,40),w=nm.length*6.1+14;
    const ops=[[x+8,y-8,x+8+w,y+8],[x-8-w,y-8,x-8,y+8],[x-w/2,y+8,x+w/2,y+24],[x-w/2,y-24,x+w/2,y-8]],op=ops.find(r=>B.free(r,6,false))||(o.story?ringF(ops,6):ops.find(r=>B.free(r,6,true)));if(op){B.add(op);top+=`<span class="wkl" style="${pdfAt(op[0],op[1])};width:${(w*PX).toFixed(2)}mm">${pdfEsc(nm)}</span>`}}
  const cardH=cards.map((cd,j)=>{const cpl=Math.floor((cd.cw*PX-2.4)/1.42),tt=cd.ttl.length>cpl*3-(cd.wk?2:0)?cd.ttl.slice(0,cpl*3-(cd.wk?3:1)).replace(/[\s·,:(]+\S*$/,'')+'…':cd.ttl,two=tt.length>cpl,l3=tt.length>cpl*2-(cd.wk?2:0)-8,tx=(l3?15.4:two?12.4:9.4)/PX;return `<div class="scard${l3?' l3':''}" style="${pdfAt(cd.r[0],cd.r[1])};width:${(cd.cw*PX).toFixed(2)}mm;height:${(cd.ch*PX).toFixed(2)}mm;transform:rotate(${j%2?-1:1}deg)">${pdfPhoto(cd.u,'scph','',pdfCityFb(ds[cd.k],c)).replace('class="ph scph"',`class="ph scph" style="height:${((cd.ch-tx)*PX).toFixed(2)}mm;`+'"').replace('" style="background','; background')}<i class="scno" style="background:${col}">${NUM[cd.k]}</i><b>${cd.wk?ic('walk',9,2.6)+' ':''}${pdfEsc(tt)}</b><small><span>${(()=>{const t=ds[cd.k].t,sb=String(cd.sub||'');return t&&sb.startsWith(t)?`<i class="stt" style="color:${col}">${pdfEsc(t)}</i>${pdfEsc(sb.slice(t.length))}`:pdfEsc(sb)})()}</span>${cd.ec?`<em>${fmtN(cd.ec)}</em>`:''}</small></div>`}).join('');
  // a scale bar in round metres
  const mpp=156543.03*Math.cos(v.lat*Math.PI/180)/2**v.z,m=[50,100,200,250,500,1000,2000,5000,10000,20000].reduce((a,q)=>q/mpp<=W*.16?q:a,50),bw=m/mpp;
  const scale=`<g class="msc"><path d="M${pdfF(W-24-bw)} ${H-30}v5h${pdfF(bw)}v-5" stroke="#1E1E24" stroke-width="1.6" fill="none"/><text x="${pdfF(W-24-bw/2)}" y="${H-36}" text-anchor="middle">${m>=1000?m/1000+' km':m+' m'}</text></g>`;
  return {v,html:pdfFrame(v,`<rect width="${W}" height="${H}" fill="#fff" fill-opacity=".3"/>`+svg+scale,html+top+tears.join('')+zoomH+`<svg class="mo" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${lead}</svg>`+cardH+(o.extra||''),o.cls),B}}
const walkKidsN=w=>T.items.filter(x=>x.walk===w.id&&x.id!==w.id&&(dayOfItem(x)!=null)).length;

// ---------- a train or flight drawn as on the trip board: its line and vehicle, the stations as the board's white rings ----------
// moves: the day's trains and flights. A flight to or from the Americas gets the whole Pacific (the view wraps the date line)
function pdfLegMap(moves,W,H,o){o=o||{};const legs=moves.map(m=>{const e=pdfLegEnds(m);if(!e)return null;const P=[{...e.a,code:m.from,t:m.t}];
    for(const s of (m.stops||[])){const q=apLL(s.ap);if(q)P.push({lon:q[0],lat:q[1],n:s.ap,code:s.ap,t:s.dep,via:1})}
    let arr='';try{const a=mvArr(m);if(a)arr=a.t+(a.dp?' +'+a.dp:'')}catch(e){}P.push({...e.b,code:m.to,t:arr});return {m,P}}).filter(Boolean);
  if(!legs.length)return null;
  const all=legs.flatMap(l=>l.P),world=all.some(p=>p.lon<60);
  if(world){const sp=a=>Math.max(...a)-Math.min(...a),L=all.map(p=>+p.lon),L2=L.map(x=>x<0?x+360:x);if(sp(L2)<sp(L))for(const p of all)if(p.lon<0)p.lon+=360}
  const pad=o.pad||(W<400?[40,40,40,40]:[120,150,120,150]);
  const fitP=all.map(p=>[+p.lon,+p.lat]);if(!world)for(const L of legs)if(L.m.kind==='train')for(let j=1;j<L.P.length;j++){const rr=typeof railRoute==='function'?railRoute(L.P[j-1],L.P[j]):null;if(rr)for(let q=0;q<rr.length;q+=4)fitP.push(rr[q])}
  const v=pdfFit(fitP,W,H,[pad[0],pad[1],W-pad[2],H-pad[3]],world?3.2:9,W<400?1.2:world?1.6:1.95);if(world)v.wrap=true;
  const B=pdfBook(W,H);if(o.block)for(const r of o.block)B.add(r);let svg='',top='';const sm=W<400,lw=sm?5:8;
  for(const L of legs){const fl=L.m.kind==='flight';for(let j=1;j<L.P.length;j++){const a=L.P[j-1],b=L.P[j],p=v.P(+a.lon,+a.lat),q=v.P(+b.lon,+b.lat);let Q;
      if(fl){const mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2,dx=q[0]-p[0],dy=q[1]-p[1],cx=mx-dy*.16,cy=my+dx*.16;Q=[];for(let s=0;s<=24;s++){const t=s/24;Q.push([(1-t)**2*p[0]+2*(1-t)*t*cx+t*t*q[0],(1-t)**2*p[1]+2*(1-t)*t*cy+t*t*q[1]])}}
      else{const rr=typeof railRoute==='function'?railRoute(a,b):null;Q=rr?rr.map(z=>v.P(z[0],z[1])):[p,q]}
      svg+=pdfBoard(Q,fl?'flight':'train',lw,true);for(let s=0;s<Q.length;s+=2)B.add([Q[s][0]-8,Q[s][1]-8,Q[s][0]+8,Q[s][1]+8],1)}}
  const seen=[];for(const L of legs)for(const p of L.P){const [x,y]=v.P(+p.lon,+p.lat);if(seen.some(s=>Math.hypot(s[0]-x,s[1]-y)<10))continue;seen.push([x,y]);
    svg+=`<circle cx="${pdfF(x)}" cy="${pdfF(y)}" r="${sm?5.4:7.6}" fill="#fff" stroke="${INK}" stroke-width="${sm?2.8:3.6}"/>`;B.add([x-10,y-10,x+10,y+10])}
  seen.length=0;
  for(const L of legs)for(const p of L.P){const [x,y]=v.P(+p.lon,+p.lat);if(seen.some(s=>Math.hypot(s[0]-x,s[1]-y)<10))continue;seen.push([x,y]);
    const nm=p.via?p.code:String(p.n||p.code||''),sub=p.via?'escala':p.t||'',w=(nm.length*(sm?6.2:7)+sub.length*(sm?5.6:6.6)+(sm?22:30)),h=sm?20:26,A=sm?10:14;
    const op=[[x+A,y-h/2,x+A+w,y+h/2],[x-A-w,y-h/2,x-A,y+h/2],[x-w/2,y-A-h,x+w/2,y-A],[x-w/2,y+A,x+w/2,y+A+h],[x+A,y-h-A,x+A+w,y-A],[x-A-w,y+A,x-A,y+A+h]].find(r=>B.free(r,4,true));
    if(!op)continue;B.add(op);top+=`<span class="ctg${sm?' sm':''}" style="${pdfAt(op[0],op[1])};--pc:${p.via?'#8a8f9a':FLIGHTC}"><b>${pdfEsc(nm)}</b>${sub?`<i>${pdfEsc(sub)}</i>`:''}</span>`}
  return {v,html:pdfFrame(v,svg,top+(o.extra||''),o.cls,o.style),B}}

// ---------- page 2: the route on the app's map ----------
// The trip board as the app draws it, at the scale of the whole trip: each leg a board line (orange train, blue plane) bending at 45°,
// its vehicle riding it, the cities as the board's stations (a triangle in Japan), each with its photo and its dates on a card
function pdfRoute(pn){const W=1100,H=778,cs=T.cities.filter(c=>!c.travel&&!c.open&&c.lat!=null);if(!cs.length)return '';
  const n=tripDays(),st=cityStarts(),nights=cs.reduce((a,c)=>a+c.nights,0);let te=null;try{te=tripEach()}catch(e){}
  const panel=[0,0,360,330];
  const v=pdfFit(cs.map(c=>[+c.lon,+c.lat]),W,H,[430,175,W-170,H-150],7.2,3);
  const B=pdfBook(W,H);B.add(panel);const P=c=>v.P(+c.lon,+c.lat);
  // the legs: an octilinear line between consecutive cities, set side by side where two run together
  const legs=[];for(let j=1;j<cs.length;j++){const a=cs[j-1],b=cs[j];let L=null;try{L=legInto(b)}catch(e){}const mode=L&&L.mode==='flight'?'flight':'train';
    const p=P(a),q=P(b);legs.push({a,b,mode,Q:octi(p,q,Math.abs(q[1]-p[1])>Math.abs(q[0]-p[0]),30).map(z=>[z[0],z[1]])})}
  try{sideBySide(legs.map(l=>l.Q))}catch(e){}
  let svg='',top='';
  // the flights out and home: a blue line from Tokyo off the right edge, from Beijing off the top, each with its plane and a pill at the edge
  const fo=T.items.find(i=>i.city==='out'&&i.kind==='flight'&&inPlan(i)),fh=T.items.find(i=>i.city==='home'&&i.kind==='flight'&&inPlan(i));
  const edge=(c,dir,f)=>{if(!c)return;const [x,y]=P(c),e=dir==='r'?[W+20,y]:[x-(y+20)*.55,-20],Q=octi([x,y],e,false,30).map(z=>[z[0],z[1]]);svg+=pdfBoard(Q,'flight',8,true);
    for(let s=0;s<Q.length;s++)B.add([Q[s][0]-9,Q[s][1]-9,Q[s][0]+9,Q[s][1]+9],1);
    const lab=dir==='r'?'Desde Bogotá':'Regreso a Bogotá',sub=f?fmtDay(dayOfItem(f)||1,{day:'numeric',month:'short'})+' · '+(f.t||''):'',w=lab.length*7.4+sub.length*6.6+36,h=26;
    const r=dir==='r'?[W-14-w,y-44-h,W-14,y-44]:[Math.max(380,e[0]+30),18,Math.max(380,e[0]+30)+w,18+h];B.add(r);
    top+=`<span class="ctg" style="${pdfAt(r[0],r[1])};--pc:${FLIGHTC}">${ic('plane',11,2.4)}<b>${pdfEsc(lab)}</b><i>${pdfEsc(sub)}</i></span>`};
  edge(cs.find(c=>c.country==='Japan')||cs[0],'r',fo);edge(cs[cs.length-1],'t',fh);
  for(const l of legs){svg+=pdfBoard(l.Q,l.mode,8,true);for(let s=0;s<l.Q.length;s++)B.add([l.Q[s][0]-8,l.Q[s][1]-8,l.Q[s][0]+8,l.Q[s][1]+8],1)}
  // the stations
  for(const c of cs){const [x,y]=P(c),jp=c.country==='Japan';svg+=`<circle cx="${pdfF(x)}" cy="${pdfF(y)}" r="13" fill="${c.color}" stroke="#fff" stroke-width="3.4"/><text x="${pdfF(x)}" y="${pdfF(y+4.6)}" text-anchor="middle" font-family="Inter Tight,Inter,sans-serif" font-weight="800" font-size="13" fill="#fff">${pdf2(cs.indexOf(c)+1)}</text>`;B.add([x-15,y-15,x+15,y+15])}
  // a card for each city: its photo, its number in its colour, its name and dates, the nearest free place to its station
  const CW=128,CH=118;let lead='',cards='';
  cs.forEach((c,j)=>{const [x,y]=P(c);let best=null;
    for(const rd of [0,40,90,150,220])for(const [dx,dy] of [[0,-1],[1,0],[-1,0],[0,1],[1,-1],[-1,-1],[1,1],[-1,1]]){const cx=x+dx*(CW/2+22+rd),cy=y+dy*(CH/2+22+rd*.8),r=[cx-CW/2,cy-CH/2,cx+CW/2,cy+CH/2];
      if(!B.in(r,10))continue;const cost=B.cost(r)*10+Math.hypot(cx-x,cy-y);if(!best||cost<best.cost)best={r,cost}}
    if(!best)return;B.add(best.r);const r=best.r,qx=Math.max(r[0],Math.min(r[2],x)),qy=Math.max(r[1],Math.min(r[3],y));
    // the card's number is on its station, no line
    const s=st[c.id];cards+=`<div class="rcard" style="${pdfAt(r[0],r[1])};width:${(CW*PX).toFixed(2)}mm;height:${(CH*PX).toFixed(2)}mm">${pdfPhoto(pdfCityPhoto(c),'rcph','',pdfCityPics(c)[1])}<i class="rcno" style="background:${c.color}">${pdf2(j+1)}</i><b>${pdfEsc(pdfShort(c))}</b><small><span style="background:${c.color}">${pdfEsc(pdfSpan(s,s+c.nights))}</span>${c.nights} noche${c.nights===1?'':'s'}</small></div>`});
  const legend=`<div class="rleg"><span><i style="background:${TRAINC}"></i>Tren</span><span><i style="background:${FLIGHTC}"></i>Vuelo</span></div>`;
  const card=`<div class="rpanel"><div class="kick">La ruta</div><h2>${pdfEsc(T.name||'Viaje')}</h2><p>${pdfEsc(pdfDate(1,{day:'numeric',month:'long'}))} al ${pdfEsc(pdfDate(n,{day:'numeric',month:'long'}))}</p>
    <div class="facts"><div><b>${n}</b><small>días</small></div><div><b>${cs.length}</b><small>ciudades</small></div><div><b>${nights}</b><small>noches</small></div>${te&&te.total?`<div><b>${fmtK(te.total)}</b><small>COP por persona</small></div>`:''}</div>${legend}</div>`;
  return `<section class="pg route">${pdfFrame(v,svg+lead,top+cards+card,'full')}${pdfFoot(pn,'La ruta')}</section>`}

// ---------- page 3: the cities, each a photo card ----------
function pdfCities(pn){const cs=T.cities.filter(c=>!c.travel&&!c.open),st=cityStarts();
  const cards=cs.map((c,j)=>{const s=st[c.id],stay=pdfStayOf(c),days=Array.from({length:c.nights},(_,k)=>s+k);
    const its=days.flatMap(d=>pdfDayStops(d).map(x=>x.i)).filter(i=>i&&!i.syn&&!pdfMove(i)&&i.kind!=='stay'&&i.kind!=='food'&&!i.home&&!(i.walk&&!isWalkHead(i))&&i.city===c.id);
    let hl=its.slice(0,3).map(i=>i.title);if(!hl.length&&typeof GD!=='undefined'&&GD&&GD.places){const ks=String(c.name).split(' · ').map(pdfNorm);hl=GD.places.filter(p=>ks.includes(p.c)&&p.uq>=4).slice(0,3).map(p=>p.n)}
    let cost=0;try{cost=days.reduce((a,d)=>a+pdfDayTotal(d),0)}catch(e){}
    return `<figure class="cc">${pdfPhoto(pdfCityPhoto(c),'ccph','',pdfCityPics(c)[1])}<div class="ccshade"></div><i class="ccno" style="background:${c.color}">${pdf2(j+1)}</i>
      <div class="cct"><b>${pdfEsc(c.name.replace(' · ',' & '))}</b><span>${pdfEsc(pdfSpan(s,s+c.nights))}</span></div><div class="ccn"><b>${c.nights}</b><small>noche${c.nights===1?'':'s'}</small></div>
      <figcaption>${stay?`<span>${ic('bed',9,2.4)}${pdfEsc(pdfStayName(stay))}</span>`:''}<span class="cchl">${hl.length?pdfEsc(hl.join(' · ')):'Nada planeado aún'}</span></figcaption></figure>`}).join('');
  return `<section class="pg cities"><header><div class="kick">${cs.length} ciudades</div><h2>Dónde dormimos</h2><p>${pdfEsc(cs.map(pdfShort).join(' → '))}</p></header><div class="ccgrid">${cards}</div>${pdfFoot(pn,'Las ciudades')}</section>`}

// ---------- a page a week: the Week view, set as a printed timetable ----------
// The seven days' photos as tabs along the top, then a row a day with the hours across: each stop a tile in its kind's colours with
// its icon, name and time; a walk a green band across its hours; a train or flight a solid bar in the board's colour with its route;
// the sunset a small sun on its hour
function pdfWeek(days,wn,pn){const n0=days[0],n1=days[days.length-1];
  let m0=8*60;for(const d of days)for(const i of T.items)if(dayOfItem(i)===d&&i.t&&(!i.grp||isChosen(i))&&!pdfMove(i)&&i.kind!=='stay'){const s=toMin(i.t);if(s!=null&&s>=300)m0=Math.min(m0,s)}
  const H0=Math.max(6,Math.min(8,Math.floor(m0/60))),H1=24,LW=40,GW=297-28-LW,XE=LW+GW,X=m=>LW+(Math.max(H0*60,Math.min(H1*60,m))-H0*60)/((H1-H0)*60)*GW;
  const used=new Set(),key=u=>String(u||'').replace(/[?#].*$/,'').replace(/\/\d+px-/,'/').replace(/^.*\/commons\/(thumb\/)?/,'');
  const strip=days.map(d=>{let h=pdfHero(d);const c=cityOnDay(d);if(used.has(key(h.url))){const u=pdfCityPics(c).find(u=>!used.has(key(u)));if(u)h={url:u,cap:pdfShort(c)}}used.add(key(h.url));
    return `<figure>${pdfPhoto(h.url,'wsp','',pdfCityPhoto(c))}<figcaption><b style="color:${c?c.color:'#151515'}">${pdf2(d)}</b><span><em>${pdfEsc(pdfDate(d,{weekday:'short',day:'numeric'}))}</em>${pdfEsc(h.cap||'')}</span></figcaption></figure>`}).join('');
  // each day: a thin time ribbon where every stop is a bar exactly as long as it lasts (bars share a track unless they truly overlap in time),
  // and under it the stops' labels (photo, name, hour), each joined to its bar by a short line; labels take more lines only when they would touch
  const WC=(k,K)=>k==='shop'||k==='photo'?'#0E7490':K.fg,TK=2.4,TG=.6,LG=1.1,PADT=1.8,PADB=1.6;let LH=7.6;
  const BH=()=>LH+.4,BG=.5;
  const build=()=>days.map(d=>{const c=cityOnDay(d);
    const its=T.items.filter(i=>dayOfItem(i)===d&&(!i.grp||isChosen(i))&&i.kind!=='ride'&&!(i.walk&&!isWalkHead(i))&&!i.home);
    const bl=[];for(const x of (typeof landOn==='function'?landOn(d):[])){if(x.i.grp&&!isChosen(x.i))continue;if(x.end>H0*60)bl.push({i:x.i,s:H0*60,e:x.end,air:1})}
    for(const i of its){const s=toMin(i.kind==='stay'?checkInAt(i):i.t);if(s==null)continue;let e=s+Math.max(i.kind==='stay'?30:(i.dur||(isWalkHead(i)?90:60)),15);
      if(pdfMove(i)){try{const z=mvArr(i);if(z){const a=toMin(z.t)+(z.dp?1440:0);if(a>s)e=a}}catch(er){}}
      if(isWalkHead(i)){const ks=T.items.filter(x=>x.walk===i.id&&x.id!==i.id&&toMin(x.t)!=null);for(const x of ks)e=Math.max(e,toMin(x.t)+(x.dur||20))}
      if(e<=H0*60)continue;bl.push({i,s:Math.max(s,H0*60),e:Math.min(e,H1*60)})}
    bl.sort((a,b)=>a.s-b.s||b.e-a.e);
    // each stop a box exactly as long as it lasts, never shorter than a small square; a box that would run into the next one ends where it starts,
    // and a box goes on a second line only when the two really happen at the same time
    const MINW=11,MINS=7.4,XE=X(H1*60);for(const b of bl){b.x=X(b.s);b.w=Math.max(X(b.e)-b.x,MINW);if(b.x+b.w>XE)b.x=Math.max(X(H0*60),XE-b.w)}
    const tr=[];for(const b of bl){let k=-1;for(let q=0;q<tr.length;q++){const pr=tr[q];if(!pr||pr.e<=b.s){if(pr&&pr.x+pr.w>b.x-BG)pr.w=Math.max(MINS,b.x-BG-pr.x);if(!pr||pr.x+pr.w<=b.x-BG+.01){k=q;break}}}
      if(k<0){k=tr.length;tr.push(null)}tr[k]=b;b.T=k}
    const nT=Math.max(1,tr.length),h=PADT+nT*(BH()+BG)+PADB;return {bl,nT,nL:0,h:Math.max(h,11)}});
  let DB;for(const t of [9.6,8.6,7.6,6.8]){LH=t;DB=build();if(DB.reduce((a,x)=>a+x.h,0)<=122)break}if(DB.reduce((a,x)=>a+x.h,0)>122){LH=9.6;DB=build()}
  const hrs=Array.from({length:H1-H0+1},(_,k)=>H0+k);
  const row=(d,ri)=>{const c=cityOnDay(d),col=c?c.color:'#151515',{bl,h}=DB[ri],ss=sunsetOn(d);let boxes='';
    for(const b of bl){const i=b.i,mv=pdfMove(i),wk=isWalkHead(i),K=wk?KIND.walk:KIND[i.kind]||KIND.other,y=PADT+b.T*(BH()+BG);
      const kc=mv?(i.kind==='flight'?FLIGHTC:TRAINC):wk?'#15803D':WC(i.kind,K);
      let tm=i.kind==='stay'?(checkInAt(i)||''):i.t||'';if(mv){let a='';try{const z=mvArr(i);if(z)a=z.t}catch(e){}tm=b.air?'llega '+toHHMM(b.e%1440):(i.t||'')+(a?'–'+a:'')}
      const t=mv?`${i.from} → ${i.to}`:i.kind==='stay'?pdfShortStay(i):pdfTitle(b.w<16?String(i.title).replace(/\s*[(（].*?[)）]/g,''):i.title,40),pw=BH()-1.2,ph=!mv&&b.w>=pw+13?pdfPhoto(i.kind==='stay'?(i.photos&&i.photos[0])||pdfCityPhoto(cityById(i.city)):pdfStopPhoto(i,wk?i:null),'wbph','',pdfCityPhoto(cityById(i.city)||c)):'';
      const txt=b.w>=(ph?pw+5:5.5),nar=b.w<16;if(mv&&b.w<26)tm=b.air?toHHMM(b.e%1440):(i.t||'');
      const fb=LH<7.5?5.1:LH>8.5?6.4:5.6,fbn=nar?fb-.7:fb,fs=LH<7.5?4.7:LH>8.5?5.6:5,cl=Math.max(1,Math.floor((BH()-1.2-(fs*.3528*1.25+.3))/(fbn*.3528*1.1)));
      boxes+=`<div class="wbx${mv?' mv':''}${nar?' nar':''}" style="left:${b.x.toFixed(2)}mm;top:${y.toFixed(2)}mm;width:${b.w.toFixed(2)}mm;height:${BH().toFixed(2)}mm;--kc:${kc};--ph:${pw.toFixed(2)}mm;--cl:${cl}${LH<7.5?';--fb:5.1pt;--fs:4.7pt':LH>8.5?';--fb:6.4pt;--fs:5.6pt':''}">${mv&&!nar?`<span class="wbi">${ic(i.kind==='flight'?'plane':'train',8,2.6)}</span>`:ph}${txt?`<span class="wbt"><b>${pdfEsc(t)}</b><small>${mv?'':ic(wk?'walk':K.icon,6,2.6)}${pdfEsc(tm)}</small></span>`:''}</div>`}
    const free=!bl.some(b=>!pdfMove(b.i)&&b.i.kind!=='stay');
    return `<div class="wr${ri%2?' alt':''}" style="height:${h.toFixed(2)}mm"><div class="wd"><b style="color:${col}">${pdf2(d)}</b><span><em>${pdfEsc(pdfDate(d,{weekday:'short',day:'numeric',month:'short'}))}</em><small>${pdfEsc(dayLabel(d))}</small></span></div>
      ${ss!=null&&ss/60>H0?(()=>{const pc=t=>Math.max(0,Math.min(100,(t-H0*60)/((H1-H0)*60)*100)).toFixed(1)+'%';return `<i class="ssg" style="left:${X(H0*60).toFixed(2)}mm;width:${(X(H1*60)-X(H0*60)).toFixed(2)}mm;background:linear-gradient(90deg,rgba(255,196,120,0) ${pc(ss-170)},rgba(255,186,110,.16) ${pc(ss-70)},rgba(246,120,110,.2) ${pc(ss)},rgba(150,120,190,.13) ${pc(ss+45)},rgba(70,100,170,.12) ${pc(ss+120)},rgba(50,72,140,.13) 100%)"></i><i class="ss" style="left:${X(ss).toFixed(2)}mm">${ic('sun',8,2.4)}</i>`})():''}${boxes}${free&&c&&!c.travel?`<span class="wfree" style="left:${(X(bl.length?Math.max(...bl.map(b=>b.e)):H0*60)+3).toFixed(2)}mm">${bl.length?'':'Día libre en '+pdfEsc(pdfShort(c))}</span>`:''}</div>`};
  // as many days on a page as fit; the rest go on the next page of the same week
  const groups=[];const tot=DB.reduce((a,x)=>a+x.h,0);let g=[],room=tot>126?Math.min(126,tot/2+12):126;for(let k=0;k<days.length;k++){const h=DB[k].h;if(g.length&&h>room){groups.push(g);g=[];room=160}g.push(k);room-=h}if(g.length)groups.push(g);
  const legend=['place','food','shop','walk','stay','train','flight'].map(k=>`<span><i style="background:${k==='train'?TRAINC:k==='flight'?FLIGHTC:k==='walk'?'#5BC786':WC(k,KIND[k])}"></i>${({place:'Lugar',food:'Comida',shop:'Compras',walk:'Paseo',stay:'Hotel',train:'Tren',flight:'Vuelo'})[k]||KIND[k].n}</span>`).join('')+`<span><i class="ssk" style="width:9mm;background:linear-gradient(90deg,rgba(255,186,110,.25),rgba(246,120,110,.35),rgba(70,100,170,.25))"></i>Atardecer y noche</span>`;
  const cities=[...new Set(days.map(d=>cityOnDay(d)).filter(c=>c&&!c.travel))];
  return groups.map((ks,gi)=>`<section class="pg week${gi?' cont':''}"><header class="wh"><div><div class="kick">Semana ${pdf2(wn)}${groups.length>1?` · ${gi+1} de ${groups.length}`:''}</div><h2>${pdfEsc(gi?pdfSpan(days[ks[0]],days[ks[ks.length-1]]):pdfSpan(n0,n1))}</h2></div><div class="wcities">${cities.map(c=>`<span><i style="background:${c.color}"></i>${pdfEsc(pdfShort(c))}</span>`).join('')}</div></header>
    ${gi?'':`<div class="wstrip" style="grid-template-columns:repeat(${days.length},minmax(0,1fr))">${strip}</div>`}
    <div class="wgrid"><div class="wax">${hrs.map(hh=>`<span style="left:${X(hh*60).toFixed(2)}mm">${pdf2(hh%24)}</span>`).join('')}</div><div class="wlines">${hrs.map(hh=>`<i class="${hh%3?'':'m'}" style="left:${X(hh*60).toFixed(2)}mm"></i>`).join('')}</div>${ks.map(k=>row(days[k],k)).join('')}</div><div class="wleg">${legend}</div>${pdfFoot(pn+gi,'Semana '+wn)}</section>`)}

// ---------- a city's opening page: its colour, its name large, its photo to the edge, its days ----------
function pdfCityPage(c,pn){const st=cityStarts(),s=st[c.id],stay=pdfStayOf(c),idx=T.cities.filter(x=>!x.travel&&!x.open).indexOf(c)+1;
  const days=Array.from({length:c.nights},(_,k)=>s+k);
  const its=days.flatMap(d=>pdfDayStops(d).map(x=>x.i)).filter(i=>i&&!i.syn&&!pdfMove(i)&&i.kind!=='stay'&&i.city===c.id&&!(i.walk&&!isWalkHead(i)));
  const hl=[];for(const i of its){const u=pdfPhotoOf(i);if(u&&!hl.some(h=>h.u===u)&&u!==pdfCityPhoto(c))hl.push({i,u});if(hl.length>=4)break}
  if(hl.length<4&&typeof GD!=='undefined'&&GD&&GD.places){const ks=String(c.name).split(' · ').map(pdfNorm);for(const p of GD.places){if(hl.length>=4)break;if(p.img&&ks.includes(p.c)&&p.uq>=4&&!hl.some(h=>h.u===p.img)&&p.img!==pdfCityPhoto(c))hl.push({i:{title:p.n},u:p.img,guide:1})}}
  let main=pdfCityPhoto(c);if(!main&&hl.length){main=hl.shift().u}
  const lines=days.map(d=>{const L=pdfDayStops(d).filter(x=>x.i&&!x.i.syn&&x.i.kind!=='stay'&&!(x.i.walk&&!isWalkHead(x.i))&&(x.i.city===c.id||pdfMove(x.i))).map(x=>pdfMove(x.i)?`${x.i.from} → ${x.i.to}`:x.i.title);const h=pdfHero(d);
    return `<li>${pdfPhoto(h.url,'cdph','',pdfCityPhoto(c))}<b>${pdfEsc(pdfDate(d,{weekday:'short',day:'numeric',month:'short'}))}</b><span>${L.length?pdfEsc(L.slice(0,4).join(' · '))+(L.length>4?` <em>+${L.length-4} más</em>`:''):'<em>Día libre · nada planeado aún</em>'}</span></li>`}).join('');
  return `<section class="pg city" style="--cc:${c.color}"><div class="cpanel"><div class="cno">${pdf2(idx)}</div><div class="kick inv">${pdfEsc(c.country||'')}</div><h2 class="cn">${pdfEsc(c.name.replace(' · ',' & '))}</h2>
    <p class="cl">${pdfEsc(pdfSpan(s,s+c.nights))} · ${c.nights} noche${c.nights===1?'':'s'}</p>${stay?`<div class="stay"><small>Hotel</small><b>${pdfEsc(pdfStayName(stay))}</b></div>`:''}<ul class="cdays">${lines}</ul></div>
    <div class="cright">${pdfPhoto(main,'cph',pdfShort(c),pdfCityPics(c)[1])}<div class="chl" style="grid-template-columns:repeat(${Math.max(1,hl.length)},minmax(0,1fr))">${hl.map((h,j)=>`<figure>${pdfPhoto(h.u,'hph')}<figcaption><b>${h.guide?'':pdf2(j+1)}</b> ${pdfEsc(h.i.title)}${h.guide?' <em>from the guide</em>':''}</figcaption></figure>`).join('')}</div></div>${pdfFoot(pn,pdfShort(c),1)}</section>`}

// ---------- a page a day: the day's list on the left, the day on the app's map on the right ----------
// A day that changes city (a flight or a long train in the middle) gets a page for each side of the move, each with its own map;
// the move itself is a row in the list and a small board map in the corner. A day with no places on the map shows its legs or its photos.
function pdfDayParts(M){const {ds,NUM,hops}=M,segs=[];let cur=[];
  ds.forEach((i,k)=>{const h=hops[k];if(k&&h&&(h.mode==='far'||h.mode==='move'&&h.km>40)){segs.push(cur);cur=[]}cur.push(k)});if(cur.length)segs.push(cur);
  const cnt=s=>s.filter(k=>NUM[k]).length,mx=Math.max(0,...segs.map(cnt)),need=mx>=2?2:1;
  // a side of the day with a single stop (a stop on the way) is not worth its own map: it joins the next page's list
  const parts=[];let pend=[];for(const sg of segs){if(cnt(sg)>=need){parts.push({L:pend.concat(sg),Mp:sg});pend=[]}else pend=pend.concat(sg)}
  if(pend.length&&parts.length)parts[parts.length-1].L=parts[parts.length-1].L.concat(pend);
  return parts}
// ---------- the day's list, set as a printed timetable ----------
// One rail down the page joins the stops. Each stop: its hour, its photo with its number, its name and what it is, its price. The rail
// between two stops is drawn the way that leg is travelled (dots on foot, the line's colour on the metro, the city's colour by DiDi) with
// the leg in one line beside it. A gap of more than an hour and a quarter shows as free time. Meals are marked as coming out of the food budget.
const pdfShortStay=i=>String(pdfStayName(i)).replace(/\s*[\(（].*$/,'').replace(/\s*[|·,].*$/,'').trim()||'Hotel';
function pdfEndOf(i,M,k){const t=toMin(i.t);if(t==null)return null;let e=t+(i.dur||45);const W0=M&&M.WK&&M.WK[k];
  if(W0&&!W0.cont)for(const x of T.items)if(x.walk===W0.w.id&&x.id!==W0.w.id&&dayOfItem(x)===M.d&&toMin(x.t)!=null)e=Math.max(e,toMin(x.t)+(x.dur||20));return e}
// a title for print: a bracket in Chinese or Japanese script goes (the Latin name is enough), and a long one loses its bracket
const pdfTitle=(t,n)=>{t=String(t||'').replace(/\s*[\(（][^)）]*[\u3040-\u30ff\u3400-\u9fff][^)）]*[\)）]/g,'').trim();if(t.length>n)t=t.replace(/\s+[\(（][^)）]*[\)）]/g,'').trim();return t};
// the leg as a small map of its own: its way drawn as on the day's map, the stop it leaves and the one it reaches
function pdfMini(M,h,k,w,hh){const pcs=(h&&h.pcs||[]).filter(pc=>pc.ll&&pc.ll.length>=2);if(!pcs.length)return '';
  const W=Math.round(w/PX),H=Math.round(hh/PX),all=[].concat(...pcs.map(pc=>pc.ll));
  const v=pdfFit(all,W,H,[10,10,W-10,H-10],16.6,6);const col=(M.c&&M.c.color)||'#E8590C';let s='';
  for(const pc of pcs){const d=pdfD(v,pc.ll);
    if(pc.t==='ride')s+=`<path d="${d}" stroke="#fff" stroke-width="6.4" ${PRC}/><path d="${d}" stroke="${pc.col}" stroke-width="3.8" ${PRC}/>`;
    else if(pc.t==='walk')s+=`<path d="${d}" stroke="#fff" stroke-width="5" ${PRC}/><path d="${d}" stroke="#3F4B5B" stroke-width="2.6" stroke-dasharray="0 4.2" ${PRC}/>`;
    else if(pc.t==='paseo')s+=`<path d="${d}" stroke="#fff" stroke-width="6" ${PRC}/><path d="${d}" stroke="#16A34A" stroke-width="3.6" ${PRC}/>`;
    else if(pc.t==='car')s+=`<path d="${d}" stroke="#fff" stroke-width="5.6" ${PRC}/><path d="${d}" stroke="${col}" stroke-width="3.2" ${PRC}/>`}
  for(const pc of pcs)if(pc.t==='ride')for(const q of [pc.ll[0],pc.ll[pc.ll.length-1]]){const [x,y]=v.P(q[0],q[1]);s+=`<circle cx="${pdfF(x)}" cy="${pdfF(y)}" r="3" fill="#fff" stroke="${pc.col}" stroke-width="1.8"/>`}
  const a=all[0],b=all[all.length-1],[ax,ay]=v.P(a[0],a[1]),[bx,by]=v.P(b[0],b[1]);
  const end=(x,y,j)=>{const i=M.ds[j];if(!i)return '';if(i.hm)return `<span class="mpin hot" style="${pdfAt(x,y)}">${ic('bed',6,2.8)}</span>`;
    const n=M.NUM[j]||(()=>{for(let t=j;t>=0;t--)if(M.NUM[t])return M.NUM[t];return ''})();return `<span class="mpin" style="${pdfAt(x,y)};--pc:${col}">${n}</span>`};
  return pdfFrame(v,`<rect width="${W}" height="${H}" fill="#fff" fill-opacity=".25"/>`+s,end(ax,ay,k-1)+end(bx,by,k),'mini')}
// the way between two stops, down the list's rail, drawn as on the map: dots on foot, the line's colour on the metro, the city's colour by DiDi
function pdfSpine(h,col){if(!h)return '';const sg=[];
  if(h.mode==='metro'){for(const pc of h.pcs){const L=pdfLen(pc.ll.map(q=>[q[0]*1e4,q[1]*1e4]));if(pc.t==='ride')sg.push(`<i class="sg r" style="--f:${Math.max(2,Math.round(pc.min||4))};--lc:${pc.col}"></i>`);else sg.push(`<i class="sg w" style="--f:${Math.max(1.4,Math.min(4,L/12))}"></i>`)}
    return `<span class="spine">${sg.join('')}</span>`}
  const t=h.mode==='didi'?'c':h.mode==='paseo'?'p':'w';return `<span class="spine"><i class="sg ${t}" style="--f:1;--lc:${col}"></i></span>`}
function pdfRow(M,k){const i=M.ds[k],c=M.c||{},col=c.color||'#E8590C';
  if(i.hm){const w={a:'Salida del hotel',in:'Check-in',back:'Regreso al hotel',b:'Regreso al hotel'}[i.hm]||'Hotel',u=(i.stay&&i.stay.photos&&i.stay.photos[0])||'';
    return `<div class="sr hot"><span class="st">${i.hm==='a'||i.hm==='b'?'':pdfEsc(i.t||'')}</span><span class="sp"><span class="spin hot">${ic('bed',8,2.6)}</span></span><span class="sph">${u?pdfPhoto(u,'srph'):''}</span><span class="sb"><b>${pdfEsc(w)}</b><small>${pdfEsc(pdfShortStay(i.stay||i))}</small></span><span class="spr"></span></div>`}
  const W0=M.WK[k],wk=W0&&!W0.cont?W0.w:null,ttl=pdfTitle(wk?wk.title:i.title,44);let sub=[],price=null,food=i.kind==='food';
  if(W0&&W0.cont)sub.push('Sigue el paseo');
  if(wk){const ks=T.items.filter(x=>x.walk===wk.id&&x.id!==wk.id&&dayOfItem(x)!=null&&!M.ds.some((y,j)=>y.id===x.id&&M.NUM[j]&&!(M.WK[j]&&!M.WK[j].cont))).sort((a,b)=>(toMin(a.t)??0)-(toMin(b.t)??0));
    sub.push(ks.length?ks.length+' paradas a pie · '+ks.map(x=>x.title.replace(/\s*[\(（].*$/,'')).join(', '):'A pie');const inDay=new Set(lkDayItems(dayOfItem(i)).map(x=>x.id)),kk=ks.filter(x=>inDay.has(x.id));price=kk.filter(x=>x.kind!=='food').reduce((a,x)=>a+(eachCost(x)||0),0)||null;
    const fp=kk.filter(x=>x.kind==='food').reduce((a,x)=>a+(eachCost(x)||0),0);if(!price&&fp){price=fp;food=true}}
  else{const tg=pdfTags(i);if(i.dur)sub.push(durTxt(i.dur));if(tg.length)sub.push(tg.join(' · '));else if(i.local)sub.push(i.local);price=eachCost(i)}
  const u=pdfStopPhoto(i,W0&&W0.w)||pdfMomPhoto({ty:'stop',i,wk:W0&&W0.w,kids:W0&&W0.w?walkKids(W0.w):null});
  return `<div class="sr${wk?' wk':''}"><span class="st">${pdfEsc(i.t||'')}</span><span class="sp"><span class="spin" style="--pc:${col}"><i>${M.NUM[k]}</i></span></span><span class="sph">${pdfPhoto(u,'srph','',pdfCityFb(i,cityById(i.city)||c))}</span><span class="sb"><b>${pdfEsc(ttl)}</b>${sub.length?`<small>${wk?ic('walk',7,2.8):''}${pdfEsc(sub.join(' · '))}</small>`:''}</span><span class="spr${food?' food':''}">${price?(food?ic('food',7,2.6):'')+fmtN(price):price===0?'<em>Gratis</em>':''}</span></div>`}
function pdfMoveRow(m,arrive){const fl=m.kind==='flight',A=tdEnd(m),B=tdEnd(m,1);let arr='';try{const a=mvArr(m);if(a)arr=a.t+(a.dp?' +'+a.dp:'')}catch(e){}
  const nm=x=>String(x||'').replace(/\s*(Station|International Airport|Airport)$/i,'');
  const where=A&&B?(fl?`${nm(A.city||m.from)} → ${nm(B.city||m.to)}`:`${nm(A.name||m.from)} → ${nm(B.name||m.to)}`):`${m.from} → ${m.to}`;
  const sub=[`${m.t||''}${arr?'–'+arr:''}`,m.dur?durTxt(m.dur):'',String(m.sub||'').split(' · ').filter(x=>!/→/.test(x)).slice(0,2).join(' · ')].filter(Boolean).join(' · '),ec=eachCost(m);
  return `<div class="sr mv"><span class="st">${pdfEsc(arrive?arr:m.t||'')}</span><span class="sp"><span class="spin ic" style="--pc:${fl?FLIGHTC:TRAINC}">${ic(fl?'plane':'train',9,2.4)}</span></span><span class="sph"></span><span class="sb"><b>${pdfEsc(where)}</b><small>${pdfEsc((fl?'Flight · ':'Train · ')+sub)}</small></span><span class="spr">${ec?fmtN(ec):''}</span></div>`}
function pdfHopRow(h,c,M,k){const t=pdfHopTxt(h,c);if(!t)return '';const col=(c&&c.color)||'#E8590C';
  if(h.mode==='walk'&&(h.min||0)<=2)return `<div class="hr near"><span></span><span class="sp">${pdfSpine(h,col)}</span><span class="hx">Al lado</span></div>`;
  const ln=t.lines?t.lines.map(l=>`<i class="hl" style="background:${l.col};color:${pdfInk(l.col)}">${pdfEsc(l.ref)}</i>`).join(''):'';
  const mini=M?pdfMini(M,h,k,21,11.6):'';
  return `<div class="hr ${h.mode}"><span></span><span class="sp">${pdfSpine(h,col)}</span><span class="hmap">${mini}</span><span class="hx"><span class="hk" style="--ic:${h.mode==='walk'?'#3F4B5B':t.col}">${ic(t.ic,8,2.6)}${ln?`<span class="hls">${ln}</span>`:`<b>${pdfEsc(t.t)}</b>`}</span><small>${pdfEsc(t.s)}</small></span><span class="hpr">${t.cop?(t.est?'≈ ':'')+fmtN(Math.round(t.cop)):''}</span></div>`}
function pdfDayList(M,seg,o){o=o||{};const {ds,inW,hops}=M,S=new Set(o.all||seg);let h='',last=null;
  if(o.before)h+=o.before;
  const lz=(o.loose||[]).slice(),lrow=x=>`<div class="sr loose"><span class="st">${pdfEsc(x.t||'')}</span><span class="sp"><span class="spin loose"><i>·</i></span></span><span class="sph">${pdfPhotoOf(x)?pdfPhoto(pdfPhotoOf(x),'srph'):''}</span><span class="sb"><b>${pdfEsc(pdfTitle(x.title,60))}</b><small>${pdfEsc([x.dur?durTxt(x.dur):'',x.local||''].filter(Boolean).join(' · ')||'Fuera del mapa')}</small></span><span class="spr">${eachCost(x)?fmtN(eachCost(x)):''}</span></div>`;
  const flush=t=>{while(lz.length&&(t==null||(toMin(lz[0].t)??-1)<t)){h+=lrow(lz.shift())}};
  for(const k of seg){const i=ds[k];let hp=null;
    if(!i.mv&&!inW(k)&&toMin(i.t)!=null)flush(toMin(i.t));
    if(k>seg[0]||(o.lead&&k>0)){hp=hops[k];if(hp&&hp.mode==='move'&&S.has(k-1)){h+=pdfMoveRow(hp.mv);last=null;continue}}
    if(i.mv||inW(k))continue;
    // free time: more than 75 minutes between the end of the last stop (and the way here) and this one
    const t=toMin(i.t);if(last!=null&&t!=null&&!i.hm){const gap=t-last-((hp&&hp.min)||0);if(gap>75)h+=`<div class="hr free"><span></span><span class="sp"><span class="spine"><i class="sg f" style="--f:1"></i></span></span><span class="hx">Tiempo libre · ${durTxt(gap)}</span></div>`}
    if(hp&&!inW(k))h+=pdfHopRow(hp,M.c,M,k);
    h+=pdfRow(M,k);const e=pdfEndOf(i,M,k);if(e!=null)last=e}
  flush(null);
  if(o.after)h+=o.after;return h}
// how tall a list will print, in millimetres, to choose between one page and two
const pdfListH=L=>(L.match(/class="sr/g)||[]).length*10.2+(L.match(/class="hr (?!near|free)/g)||[]).length*11.8+(L.match(/class="hr (near|free)/g)||[]).length*5;
function pdfDayPage(d,pn){const M=pdfDay(d),c=M.c,col=c?c.color:'#151515',ss=sunsetOn(d),w=c&&!c.travel?wxOf(c.name):null,tot=pdfDayTotal(d);
  let metro=0;try{metro=dayMetro(d).reduce((a,x)=>a+(x.cop||0),0)}catch(e){}
  const parts=pdfDayParts(M),moves=dayMoves(d);
  const loose=T.items.filter(i=>dayOfItem(i)===d&&(!i.grp||isChosen(i))&&i.lat==null&&!i.home&&!['train','flight','ride','stay'].includes(i.kind)&&!isWalkHead(i)).sort((a,b)=>(toMin(a.t)??0)-(toMin(b.t)??0));
  const head=(k,of,sub)=>`<div class="kick" style="color:${col}">Día ${pdf2(d)} · ${pdfEsc(dayLabel(d))}${of>1?`<span style="white-space:nowrap"> · ${k} de ${of}</span>`:''}</div><h2><span>${pdfEsc(pdfDate(d,{weekday:'long'}))}</span>${pdfEsc(pdfDate(d,{day:'numeric',month:'long'}))}</h2>
    <div class="meta">${ss!=null?`<span>${ic('sun',9,2.4)}Atardecer ${toHHMM(ss)}</span>`:''}${w?`<span>${w[0]}° normal</span>`:''}${sub?`<span>${pdfEsc(sub)}</span>`:''}</div>`;
  const didi=M.hops.reduce((a,h)=>a+(h&&h.est&&h.mode==='didi'&&h.cost?h.cost:0),0);let rides=0;try{rides=T.items.filter(i=>i.kind==='ride'&&dayOfItem(i)===d&&(!i.grp||isChosen(i))).reduce((a,i)=>a+(eachCost(i)||0),0)}catch(e){}
  const spend=`<div class="spend"><div class="sp1"><small>Today, each</small><b>${tot?fmtN(tot)+'<i>COP</i>':'Nada que pagar'}</b></div><div class="sp2">${tot?`<span><em>Tickets & places</em>${fmtN(Math.max(0,tot-metro-rides))}</span>`:''}${metro?`<span><em>Metro</em>${fmtN(metro)}</span>`:''}${rides?`<span><em>Trayectos</em>${fmtN(rides)}</span>`:''}${didi?`<span class="est"><em>DiDi, estimated, not in the total</em>≈ ${fmtN(Math.round(didi))}</span>`:''}<span class="fd">${ic('food',7,2.6)}<em>Las comidas salen del presupuesto diario de comida</em></span></div></div>`;
  const pages=[];
  if(!parts.length){
    // a day with nothing on the map: its legs on the board, else its stops as photos
    let right='';const lm=moves.length?pdfLegMap(moves,760,778,{pad:[110,110,330,240],block:[[466,520,760,778]]}):null;
    if(lm){const dc=T.cities.find(x=>!x.travel&&!x.open&&cityStarts()[x.id]===d)||(moves.length?cityById(moves[moves.length-1].city):null);
      const pc=dc&&!dc.travel?`<div class="arrive">${pdfPhoto(pdfCityPhoto(dc),'arph','',pdfCityPics(dc)[1])}<span><small>Llegando a</small><b>${pdfEsc(pdfShort(dc))}</b></span></div>`:'';right=lm.html.replace('<span class="attr">',pc+'<span class="attr">')}
    else{const ph=loose.map(i=>({u:pdfPhotoOf(i),t:i.title,tm:i.t})).filter(x=>x.u).slice(0,3);right=ph.length?`<div class="dgal n${ph.length}">${ph.map(x=>`<figure>${pdfPhoto(x.u,'dgph')}<figcaption><b>${pdfEsc(x.tm||'')}</b> ${pdfEsc(x.t)}</figcaption></figure>`).join('')}</div>`:pdfPhoto(pdfCityPhoto(c),'dgone')}
    const hk=M.ds.map((x,k)=>k).filter(k=>M.ds[k].hm),m0=moves.length?toMin(moves[0].t):null,pre=hk.filter(k=>moves.length&&(M.ds[k].hm==='a'||m0!=null&&toMin(M.ds[k].t)!=null&&toMin(M.ds[k].t)<m0)),post=hk.filter(k=>!pre.includes(k));
    let list=pre.length?pdfDayList(M,pre,{}):'';for(const m of moves)list+=pdfMoveRow(m);list+=pdfDayList(M,post,{loose,lead:pre.length?1:0});
    pages.push(`<section class="pg day"><div class="dl">${head(1,1)}<div class="list">${list}</div>${spend}</div><div class="dr">${right}</div>${pdfFoot(pn,pdfShort(c)+' · Día '+d)}</section>`);return pages}
  // a light day split over two or more maps still reads as one page of moments, then its maps
  const PM=parts.map((pt,pi)=>{const seg=pt.L,first=seg[0],last=seg[seg.length-1];
    const mvh=h=>h&&(h.mode==='move'||h.mode==='far')?h:null,into=first>0?mvh(M.hops[first]):null,out=last+1<M.ds.length?mvh(M.hops[last+1]):null;
    const tl=seg.map(k=>toMin(M.ds[k].t)).filter(x=>x!=null),t0=Math.min(...tl,9999),t1=Math.max(...tl,-1);
    const mine=loose.filter(x=>{const t=toMin(x.t);return parts.length===1||t==null?pi===parts.length-1:(t>=t0-60&&(pi===parts.length-1||t<=t1+60))});
    return pdfMoments(M,seg,{into:into&&into.mv,out:out&&out.mv,loose:mine})});
  const merged=!MAPSTORY&&parts.length>1&&PM.reduce((a,x)=>a+x.length,0)<=10;
  if(merged){const all=[];PM.forEach(x=>x.forEach(m=>{if(!(m.ty==='hotel'&&all.some(y=>y.ty==='hotel'&&y.i.hm===m.i.hm))&&!(m.ty==='move'&&all.some(y=>y.ty==='move'&&y.mv===m.mv)))all.push(m)}));pages.push(pdfStoryPage(d,all,{M,tot,foot:foot(),flip:d%2===0,bg:bgOf(parts[0])}))}
  parts.forEach((pt,pi)=>{const seg=pt.L,first=seg[0],last=seg[seg.length-1];
    // the move that brought us here, and the one that takes us on
    const mvh=h=>h&&(h.mode==='move'||h.mode==='far')?h:null,into=first>0?mvh(M.hops[first]):null,out=last+1<M.ds.length?mvh(M.hops[last+1]):null;
    const inner=seg.filter(k=>k>first&&mvh(M.hops[k])&&M.hops[k].mv&&!pt.Mp.includes(k)).map(k=>M.hops[k].mv);
    const lg=[...new Set([into&&into.mv,...inner,out&&out.mv].filter(Boolean))];
    const tl=seg.map(k=>toMin(M.ds[k].t)).filter(x=>x!=null),t0=Math.min(...tl,9999),t1=Math.max(...tl,-1);
    const mine=loose.filter(x=>{const t=toMin(x.t);return parts.length===1||t==null?pi===parts.length-1:(t>=t0-60&&(pi===parts.length-1||t<=t1+60))});
    let inset=null,block=[];if(lg.length){inset=pdfLegMap(lg,300,206,{cls:'inset'});if(inset)block.push([10,778-220,326,778-10])}
    const list=pdfDayList(M,seg,{before:into&&into.mv?pdfMoveRow(into.mv,1):'',after:out&&out.mv?pdfMoveRow(out.mv):'',loose:mine});
    const pc=cityById(M.ds[pt.Mp.find(k=>M.NUM[k])].city),lh=pdfListH(list);
    if(lh>150){
      // a full day gets two pages: its list in two columns beside its photo, then its map across the whole page
      const vis=seg.filter(k=>!M.ds[k].mv&&!M.inW(k)),half=Math.ceil(vis.length/2);let cut=seg.indexOf(vis[half]);
      if(cut<1)cut=Math.ceil(seg.length/2);
      const sA=seg.slice(0,cut),sB=seg.slice(cut);
      const lA=pdfDayList(M,sA,{all:seg,before:into&&into.mv?pdfMoveRow(into.mv,1):''}),lB=pdfDayList(M,sB,{all:seg,lead:1,after:out&&out.mv?pdfMoveRow(out.mv):'',loose:mine});
      const span=L=>{const t=L.map(k=>M.ds[k]).filter(i=>!i.hm&&i.t).map(i=>i.t);return t.length?t[0]+(t.length>1?' – '+t[t.length-1]:''):''};
      const hero=pdfHero(d),capA=span(sA),capB=span(sB);
      const colL=(L,cap)=>{return `<div class="list${pdfListH(L)<150?' roomy':''}"><div class="lcap"><span>${pdfEsc(cap)}</span><span>COP por persona</span></div>${L}</div>`};
      pages.push(`<section class="pg day dayA"><div class="dl">${head(pi+1,parts.length,parts.length>1&&pc?'In '+pdfShort(pc):'')}
        <figure class="dhero">${pdfPhoto(hero.url,'dhph','',pdfCityPhoto(c))}${hero.cap?`<figcaption>${pdfEsc(hero.cap)}</figcaption>`:''}</figure>${pi===parts.length-1?spend:''}</div>
        <div class="dcol">${colL(lA,capA)}</div><div class="dcol">${colL(lB,capB)}</div>${pdfFoot(pn+pages.length,pdfShort(c)+' · Día '+d)}</section>`);
      let inset2=null;const blk2=[[12,12,372,96]];if(lg.length){inset2=pdfLegMap(lg,300,206,{cls:'inset'});if(inset2)blk2.push([10,778-220,326,778-10])}
      const tl=`<div class="dmt" style="${pdfAt(16,16)}"><b style="color:${col}">${pdf2(d)}</b><span><small>Día ${pdf2(d)} · ${pdfEsc(dayLabel(d))}${parts.length>1?` · ${pi+1} de ${parts.length}`:''}</small><em>${pdfEsc(pdfDate(d,{weekday:'long',day:'numeric',month:'long'}))}</em></span><span class="dmpn"></span></div>`;
      const dm2=pdfDayMap(M,pt.Mp,1100,778,{block:blk2,extra:tl+(inset2?`<div class="insetw" style="${pdfAt(14,778-220)}">${inset2.html}</div>`:'')});
      pages.push(`<section class="pg daymap">${dm2.html.replace('<span class="dmpn"></span>',`<span class="dmpn">${pdf2(pn+pages.length)}</span>`)}</section>`);return}
    const dm=pdfDayMap(M,pt.Mp,760,778,{block,extra:inset?`<div class="insetw" style="${pdfAt(14,778-220)}">${inset.html}</div>`:''});
    pages.push(`<section class="pg day"><div class="dl">${head(pi+1,parts.length,parts.length>1&&pc?'In '+pdfShort(pc):'')}<div class="list${lh<118?' roomy':lh>136?' tight':''}"><div class="lcap"><span>Hora</span><span>COP por persona</span></div>${list}</div>${pi===parts.length-1?spend:''}</div><div class="dr">${dm.html}</div>${pdfFoot(pn+pages.length,pdfShort(c)+' · Día '+d)}</section>`)});
  return pages}

// ---------- the story: pages that read as a trip told in order, not as tables ----------
// Every story page is laid out the same way underneath: a few pins along a path that sweeps across the page, and a card (a photo with its
// words) set beside each pin where nothing else is. The path is drawn the way that leg is travelled, so a day reads as moments joined
// by the way between them; the chapters page and the weeks use the same engine with the cities and the days as their moments.
const PDF_PARTS=['Morning','Afternoon','Evening','Night'];
const pdfPart=(t,ss)=>t==null?null:t<12*60?0:t<Math.min(17*60+40,(ss||19*60)-45)?1:t<21*60+15?2:3;
const pdfName=t=>pdfTitle(String(t||''),42).replace(/\s*[:：].*$/,'').replace(/\s*\((por fuera|opcional|optional|el [^)]*)\)/ig,'').replace(/^(Almuerzo|Cena|Desayuno)\s*·\s*/i,'').trim();
const pdfJoin=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' y '+a[a.length-1];
// a smooth path through points (Catmull-Rom as cubic Béziers): one piece per gap, so each gap can be drawn its own way
function pdfSpline(P,t){t=t==null?.5:t;const seg=[];for(let k=0;k+1<P.length;k++){const p0=P[k-1]||P[k],p1=P[k],p2=P[k+1],p3=P[k+2]||P[k+1];
  const c1=[p1[0]+(p2[0]-p0[0])*t/3,p1[1]+(p2[1]-p0[1])*t/3],c2=[p2[0]-(p3[0]-p1[0])*t/3,p2[1]-(p3[1]-p1[1])*t/3];seg.push([p1,c1,c2,p2])}return seg}
const pdfBz=(s,u)=>{const v=1-u;return [v*v*v*s[0][0]+3*v*v*u*s[1][0]+3*v*u*u*s[2][0]+u*u*u*s[3][0],v*v*v*s[0][1]+3*v*v*u*s[1][1]+3*v*u*u*s[2][1]+u*u*u*s[3][1]]};
const pdfBzD=s=>`M${s[0][0].toFixed(2)} ${s[0][1].toFixed(2)}C${s[1][0].toFixed(2)} ${s[1][1].toFixed(2)} ${s[2][0].toFixed(2)} ${s[2][1].toFixed(2)} ${s[3][0].toFixed(2)} ${s[3][1].toFixed(2)}`;
// where the cards go: each in turn (largest first) at the free spot nearest its pin; a card that finds no free spot shrinks and tries again
function pdfPlace(o){const W=o.W||297,H=o.H||210,R=(o.block||[]).map(r=>r.slice()),cards=[],path=o.path||[];
  const hit=(a,b,g)=>a[0]<b[2]+g&&a[2]>b[0]-g&&a[1]<b[3]+g&&a[3]>b[1]-g,ov=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
  const pins=o.pins.map(p=>[p.x-2.6,p.y-2.6,p.x+2.6,p.y+2.6]);
  const order=o.items.map((it,j)=>j).sort((a,b)=>(o.items[b].pr||0)-(o.items[a].pr||0)||a-b);
  for(const j of order){const it=o.items[j],p=o.pins[j];let best=null;
    for(const f of [1,.86,.74,.62]){const w=it.w*f,h=it.h*f;
      const dirs=[];for(let a=0;a<16;a++){const th=a/16*Math.PI*2;dirs.push([Math.cos(th),Math.sin(th)])}
      for(const g of [3,7,13,21,31,44])for(const [ux,uy] of dirs){const cx=p.x+ux*(w/2+g),cy=p.y+uy*(h/2+g*.8),r=[cx-w/2,cy-h/2,cx+w/2,cy+h/2];
        if(p.side===-1&&r[3]>p.y-2.5||p.side===1&&r[1]<p.y+2.5)continue;
        const m=it.bleed?-14:o.m||8;if(r[0]<m||r[1]<(o.top||8)||r[2]>W-m||r[3]>H-(o.bot||14))continue;
        let bad=0;for(const q of R)bad+=ov(r,q);for(const q of cards)if(q)bad+=ov(r,[q.r[0]-2,q.r[1]-2,q.r[2]+2,q.r[3]+2]);for(const q of pins)bad+=ov(r,q)*4;
        let pp=0;for(const q of path)if(q[0]>r[0]-1&&q[0]<r[2]+1&&q[1]>r[1]-1&&q[1]<r[3]+1)pp++;
        const pref=it.side?(it.side*uy>0?0:30):0,cost=bad*50+pp*28+g*1.2+pref+(it.lean?Math.abs(ux-it.lean)*6:0);
        if(!best||cost<best.cost)best={r,cost,bad,pp,f}}
      if(best&&best.bad===0&&best.pp<=2)break}
    if(!best){const w=it.w*.62,h=it.h*.62,x=Math.max(8,Math.min(W-8-w,p.x-w/2)),y=Math.max(8,Math.min(H-14-h,p.y+3));best={r:[x,y,x+w,y+h],f:.62}}
    cards[j]={r:best.r,f:best.f,j};R.push(best.r)}
  return cards}
// a pill on the path (the leg in words) at the free spot nearest the middle of its piece
function pdfPill(seg,w,R,W,H){for(const u of [.5,.4,.6,.3,.7,.22,.78])for(const off of [0,4.5,-4.5,8,-8,11.5,-11.5,15,-15]){const [x,y]=pdfBz(seg,u),r=[x-w/2,y-2.4+off,x+w/2,y+2.4+off];
    if(r[0]<8||r[2]>W-8||r[1]<10||r[3]>H-14)continue;if(R.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]))continue;R.push(r);return r}return null}
const pdfLegStyle=(h,c)=>{const col=(c&&c.color)||'#E8590C';if(!h)return {s:'#B8B2A7',w:.5,da:'1 1.6'};
  if(h.mode==='metro'){const r=h.pcs.find(p=>p.t==='ride');return {s:r?r.col:'#475569',w:1.5}}
  if(h.mode==='didi')return {s:col,w:1.1,da:'3 1.6'};if(h.mode==='paseo')return {s:'#16A34A',w:1.3};
  if(h.mode==='move')return h.mv&&h.mv.kind==='flight'?{s:FLIGHTC,w:1.3,da:'2.4 1.6'}:{s:TRAINC,w:1.8};
  return {s:'#3F4B5B',w:.75,da:'0 1.9'}};
// the leg in a pill's words: its icon, its line or its kind, its minutes and its price for one of us
function pdfLegPill(h,c){if(!h||h.mode==='paseo'||h.mode==='far')return null;
  if(h.mode==='walk'&&(h.min||0)<=2)return {h:`<span class="yic" style="color:#3F4B5B">${ic('walk',7,2.6)}</span><b>Al lado</b>`,w:15};
  const t=pdfHopTxt(h,c);if(!t)return null;const ln=t.lines?t.lines.map(l=>`<i class="yln" style="background:${l.col};color:${pdfInk(l.col)}">${pdfEsc(l.ref)}</i>`).join(''):'';
  const txt=(h.mode==='walk'?'':t.t+' · ')+(t.s||'').split(' · ')[0],pr=t.cop?(t.est?'≈':'')+fmtN(Math.round(t.cop)):'';
  return {h:`<span class="yic" style="color:${h.mode==='walk'?'#3F4B5B':t.col}">${ic(t.ic,7,2.6)}</span>${ln}<b>${pdfEsc(h.mode==='metro'?(t.s||'').split(' · ')[0]:txt)}</b>${pr?`<em>${pr}</em>`:''}`,w:9+(h.mode==='metro'?(t.lines||[]).length*4.2+10:txt.length*1.32)+(pr?pr.length*1.15+2:0)}}
// the day's moments in order: the hotel, each stop (a walk with its stops on foot inside it), each train or flight, and what has no place on the map
function pdfMoments(M,seg,o){o=o||{};const out=[],{ds,NUM,WK,inW,hops}=M;let walk=null;
  for(const k of seg){const i=ds[k];
    if(inW(k)){if(walk)walk.kids.push(i);continue}
    walk=null;if(i.mvB)continue;
    if(i.hm){out.push({ty:'hotel',k,i,t:i.hm==='a'||i.hm==='b'?null:toMin(i.t),via:k>seg[0]||o.lead?hops[k]:null});continue}
    if(i.mv){out.push({ty:'move',k,i,mv:i.mv,t:toMin(i.mv.t),via:k>seg[0]||o.lead?hops[k]:null});continue}
    const W0=WK[k],wk=W0&&!W0.cont?W0.w:null,m={ty:'stop',k,i,wk,cont:W0&&W0.cont,n:NUM[k],t:toMin(i.t),via:k>seg[0]||o.lead?hops[k]:null,kids:[]};if(wk)walk=m;out.push(m)}
  if(o.into)out.unshift({ty:'move',mv:o.into,t:toMin(o.into.t),arrive:1});if(o.out)out.push({ty:'move',mv:o.out,t:toMin(o.out.t)});
  for(const x of o.loose||[]){const t=toMin(x.t);let j=out.findIndex(m=>m.t!=null&&t!=null&&m.t>t&&m.ty!=='hotel');if(j<0)j=out.length;while(j>0&&out[j-1].ty==='hotel'&&out[j-1].i&&out[j-1].i.hm==='b')j--;out.splice(j,0,{ty:'loose',i:x,t})}
  // the walk's own stops, for its card, and the price of the walk (what is paid along it)
  for(const m of out)if(m.wk){const ks=T.items.filter(x=>x.walk===m.wk.id&&x.id!==m.wk.id&&dayOfItem(x)===M.d).sort((a,b)=>(toMin(a.t)??0)-(toMin(b.t)??0));m.kids=ks;
    const inDay=new Set(lkDayItems(M.d).map(x=>x.id));m.price=ks.filter(x=>inDay.has(x.id)).reduce((a,x)=>a+(eachCost(x)||0),0)||null}
  return out}
const pdfMomPhoto0=(m,c)=>m.ty==='stop'?pdfStopPhoto(m.i,m.wk):m.ty==='loose'?pdfPhotoOf(m.i):m.ty==='hotel'?pdfStopPhoto(m.i):'';
// no photo of its own: a walk shows its first stop that has one, a place the guide's nearest photo within a few km (the same valley or park)
const PDF_EXTRA=[[/zhanxi/i,'https://commons.wikimedia.org/wiki/Special:FilePath/2023_Zegarek_Citizen_CTZ-9104.jpg?width=960'],[/baima/i,'https://commons.wikimedia.org/wiki/Special:FilePath/Baima_Garment_Market.jpg?width=960'],[/xuelei|fragancia/i,'https://commons.wikimedia.org/wiki/Special:FilePath/Perfume_bottles_displayed_at_a_shop_near_Charminar_in_Hyderabad%2C_India.jpg?width=960'],[/pipa yuan/i,'https://commons.wikimedia.org/wiki/Special:FilePath/Yuanyang_Chongqing_Hotpot_Box_Hill.jpg?width=960'],[/metro l[ií]nea/i,'https://commons.wikimedia.org/wiki/Special:FilePath/Inside_a_train_of_Line_10%2C_Chengdu_Metro%2C_2017-09-15.jpg?width=960']];
const pdfExtraPhoto=i=>{const t=i&&(i.title||i.name)||'';for(const [r,u] of PDF_EXTRA)if(r.test(t))return u;return ''};
const pdfMomPhoto=(m,c)=>{let u=pdfMomPhoto0(m,c)||pdfExtraPhoto(m.i);if(u&&PDF_USED.has(u)&&m.ty!=='hotel'){const alt=m.i&&m.i.photos&&m.i.photos.find(x=>!PDF_USED.has(x));u=alt||''}if(u||(m.ty!=='stop'&&m.ty!=='loose'))return u;
  if(m.kids)for(const k of m.kids){const v=pdfStopPhoto(k,m.wk);if(v&&!PDF_USED.has(v))return v}
  if(!m.i||m.i.lat==null||typeof GD==='undefined'||!GD||!GD.places)return (m.i&&m.i.photos&&m.i.photos[0])||'';let best=null,bd=6000;
  for(const g of GD.places){if(!g.img||!g.ll||PDF_USED.has(g.img))continue;const d=km(m.i,{lat:g.ll[0],lon:g.ll[1]})*1000;if(d<bd){bd=d;best=g}}return best?best.img:((m.i.photos&&m.i.photos[0])||'')};
// photos already on the page, so a stand-in photo is not shown twice
const PDF_USED=new Set();
// how long a moment lasts, to size its card: the day's longest stops are its largest photos
const pdfMomDur=m=>{if(m.ty!=='stop'&&m.ty!=='loose')return 0;let d=m.i.dur||45;if(m.wk&&m.kids.length){const t0=toMin(m.i.t),e=Math.max(...m.kids.map(x=>(toMin(x.t)??0)+(x.dur||20)));if(t0!=null&&e>t0)d=Math.max(d,e-t0)}return d+(m.i.kind==='food'?-20:0)};
// a sentence for the day, from its moments by part of the day: what it is about, in the order it happens
function pdfDayDek(ms,ss){const by=[[],[],[],[]],used=new Set();
  for(const m of ms){if(m.ty!=='stop'&&m.ty!=='loose')continue;const p=pdfPart(m.t,ss);if(p==null)continue;const nm=pdfName(m.wk?m.wk.title:m.i.title);if(!nm||used.has(nm))continue;used.add(nm);by[p].push({nm,d:pdfMomDur(m),food:m.i.kind==='food',t:m.t})}
  const out=[];by.forEach((L,p)=>{if(!L.length)return;const top=L.slice().sort((a,b)=>(a.food-b.food)||b.d-a.d).slice(0,2).sort((a,b)=>a.t-b.t).map(x=>x.nm);
    const sun=p>=2&&ss!=null&&L.some(x=>Math.abs(x.t-ss)<=60);out.push(pdfJoin(top)+(p===0?' en la mañana':p===1?' en la tarde':sun?' al atardecer':p===2?' en la noche':' de noche'))});
  if(!out.length)return '';const s=pdfJoin(out);return s.charAt(0).toUpperCase()+s.slice(1)+'.'}
// the pins: a path that sweeps across the page in rows, gently waving, starting where the header leaves room
function pdfPins(n,o){o=o||{};const x0=o.x0||26,x1=o.x1||271,yc=o.yc||118,amp=o.amp==null?9:o.amp,P=[],s0=o.s0||-1;
  for(let j=0;j<n;j++){const f=n===1?.5:j/(n-1),x=x0+(x1-x0)*f,y=yc+amp*Math.sin((o.ph||0)+f*Math.PI*(o.waves||1.6))+(o.tilt||0)*(f-.5);P.push({x,y,side:j%2?-s0:s0})}return P}
// one card: its photo with the stop's number, its hour large, its name, how long and its price
function pdfMomCard(m,c,r,big){const col=(c&&c.color)||'#E8590C',w=r[2]-r[0],h=r[3]-r[1];
  if(m.ty==='move'){const mv=m.mv,fl=mv.kind==='flight',A=tdEnd(mv),B=tdEnd(mv,1);let arr='';try{const a=mvArr(mv);if(a)arr=a.t+(a.dp?' +'+a.dp:'')}catch(e){}
    const nm=x=>String(x||'').replace(/\s*(Station|International Airport|Airport)$/i,''),where=A&&B?`${nm(fl?A.city||mv.from:A.name||mv.from)} → ${nm(fl?B.city||mv.to:B.name||mv.to)}`:`${mv.from} → ${mv.to}`,ec=eachCost(mv);
    return `<div class="ymv" style="left:${r[0].toFixed(2)}mm;top:${r[1].toFixed(2)}mm;width:${w.toFixed(2)}mm;--mc:${fl?FLIGHTC:TRAINC}"><span class="ymvi">${ic(fl?'plane':'train',12,2.2)}</span><span><small>${fl?'Vuelo':'Tren'} · ${pdfEsc((mv.t||'')+(arr?'–'+arr:''))}${mv.dur?' · '+durTxt(mv.dur):''}</small><b>${pdfEsc(where)}</b>${ec?`<em>${fmtN(ec)} COP</em>`:''}</span></div>`}
  if(m.ty==='hotel'){const i=m.i,w0={a:'Salida del hotel',in:'Check-in',back:'Regreso al hotel',b:'Regreso al hotel',drop:'Dejar las maletas'}[i.hm]||'Hotel';
    return `<div class="yho" style="left:${r[0].toFixed(2)}mm;top:${r[1].toFixed(2)}mm;width:${w.toFixed(2)}mm"><span class="yhi">${ic('bed',8,2.4)}</span><span><b>${pdfEsc(w0)}${m.t!=null?' · '+toHHMM(m.t):''}</b><small>${pdfEsc(pdfShortStay(i.stay||i))}</small></span></div>`}
  const i=m.i,u=pdfMomPhoto(m,c);if(u)PDF_USED.add(u);const ttl=pdfTitle(m.wk?m.wk.title:i.title,60),food=i.kind==='food'||(m.wk&&!m.price&&false);
  let sub=[];if(m.wk)sub.push(m.kids.length?`${m.kids.length} paradas a pie`:'A pie');else{if(i.dur)sub.push(durTxt(i.dur));const tg=pdfTags(i);if(tg.length)sub.push(tg[0])}
  if(m.cont)sub.unshift('Sigue el paseo');if(m.ty==='loose')sub.push('Fuera del mapa');
  const price=m.wk?m.price:eachCost(i),cap=big?15:12.4,ph=Math.max(8,h-cap);
  const kids=m.wk&&m.kids.length?`<span class="ykids">${m.kids.map(x=>pdfEsc(pdfName(x.title))).join(' · ')}</span>`:'';
  return `<div class="ymo${big?' big':''}" style="left:${r[0].toFixed(2)}mm;top:${r[1].toFixed(2)}mm;width:${w.toFixed(2)}mm;height:${h.toFixed(2)}mm">
    ${u?pdfPhoto(u,'ymph','','').replace('class="ph ymph"',`class="ph ymph" style="height:${ph.toFixed(2)}mm;`+'"').replace('" style="background','; background'):`<div class="ph ymph ynoph" style="height:${ph.toFixed(2)}mm;--mc:${col}"><span>${pdfEsc(pdfName(m.wk?m.wk.title:i.title))}</span></div>`}${m.n?`<i class="yno" style="background:${col}">${m.n}</i>`:''}${kids}
    <div class="ycap"><span class="ytm" style="color:${col}">${pdfEsc(i.t||'')}</span><span class="ytx"><b>${pdfEsc(ttl)}</b><small>${m.wk?ic('walk',6.5,2.8)+' ':''}${pdfEsc(sub.join(' · '))}${price?` · <em>${food?ic('food',6.5,2.6)+' ':''}${fmtN(price)}</em>`:price===0?' · <em>Gratis</em>':''}</small></span></div></div>`}
// a story page for a day (or part of one): the header with the date and the day in a sentence, then the moments along the path
const pdfNumPin=(x,y,r,col,t)=>`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" fill="${col}" stroke="#fff" stroke-width=".7"/><text x="${x.toFixed(2)}" y="${(y+r*.36).toFixed(2)}" text-anchor="middle" font-family="Inter Tight,Inter,sans-serif" font-weight="800" font-size="${(r*1.02).toFixed(2)}" fill="#fff">${t}</text>`;
function pdfStoryPage(d,ms,o){PDF_USED.clear();const M=o.M,c=M.c||cityOnDay(d),col=(c&&c.color)||'#151515',ss=sunsetOn(d),wx=c&&!c.travel?wxOf(c.name):null;
  const n=ms.length,dek=o.dek!=null?o.dek:pdfDayDek(ms,ss);
  // the header's box, left or right by the day, so pages turn with a different rhythm
  const dl=Math.ceil(String(dek||'').length/52),hb=Math.max(62,10+27+dl*5.6+8),right=o.flip,HB=right?[176,10,286,hb]:[11,10,121,hb];
  const big=ms.map(m=>m.ty==='stop'||m.ty==='loose'?pdfMomDur(m):-1),rk=big.map((v,j)=>j).filter(j=>big[j]>=0).sort((a,b)=>big[b]-big[a]||a-b),hero=rk[0];
  const np=ms.filter(m=>m.ty==='stop'||m.ty==='loose').length,base=np<=2?104:np<=4?88:np<=6?74:np<=8?62:52;
  const pins=pdfPins(n,{x0:n<=2?60:24,x1:n<=2?240:273,yc:n<=3?122:114,amp:n>7?10:14,ph:d*.7,s0:right&&n%2===0?-1:1});
  const dx=n>1?(pins[n-1].x-pins[0].x)/(n-1):200,wmax=Math.max(40,2*dx-5);
  // the path through the pins, sampled, so the cards keep off it
  const P=pins.map(p=>[p.x,p.y]),S=pdfSpline(P,.55),samp=[];for(const s of S)for(let u=0;u<=1;u+=.08)samp.push(pdfBz(s,u));
  const items=ms.map((m,j)=>{if(m.ty==='hotel')return {w:44,h:10,pr:0};if(m.ty==='move')return {w:72,h:16,pr:5};
    const r=rk.indexOf(j),f=j===hero&&n>1?1.22:r>=0&&r<Math.max(1,Math.round(n/3))?1.04:.88;let w=Math.min(base,wmax)*f;const band=pins[j].side<0?pins[j].y-16:196-pins[j].y-4,cap=j===hero?15:12.4,ar=Math.max(.62,Math.min(1.08,(band-cap)*.86/w));if(w*ar+cap>band)w=(band-cap)/ar;return {w,h:w*ar+cap,pr:10-r,lean:j===hero?(right?-1:1):0}});
  const cards=pdfPlace({pins,items,block:[HB,[0,197,297,210]],path:samp,top:8,bot:13});
  // the path: each gap drawn the way that leg is travelled, a pill with the leg in words at its middle
  let svg='',pills='';const R=[HB,...cards.map(x=>x.r),...pins.map(p=>[p.x-4,p.y-4,p.x+4,p.y+4])];
  S.forEach((s,j)=>{const m=ms[j+1],h=m&&m.via,st=m&&m.ty==='move'&&!m.arrive?{s:'#B8B2A7',w:.5,da:'1 1.6'}:pdfLegStyle(h,c);
    const d0=pdfBzD(s);svg+=`<path d="${d0}" stroke="#fff" stroke-width="${(st.w+1.4).toFixed(2)}" fill="none" stroke-linecap="round"/><path d="${d0}" stroke="${st.s}" stroke-width="${st.w}" fill="none" stroke-linecap="round"${st.da?` stroke-dasharray="${st.da}"`:''}/>`;
    const lp=pdfLegPill(h,c);if(lp){const r=pdfPill(s,lp.w,R,297,210);if(r)pills+=`<span class="ypill" style="left:${r[0].toFixed(2)}mm;top:${r[1].toFixed(2)}mm;width:${lp.w.toFixed(2)}mm">${lp.h}</span>`}});
  // the pins and a short line from each card to its pin
  // no loose lines into and out of the page: the day starts and ends at its pins
  let lead='',pinH='';ms.forEach((m,j)=>{const p=pins[j],r=cards[j].r,qx=Math.max(r[0],Math.min(r[2],p.x)),qy=Math.max(r[1],Math.min(r[3],p.y));
    if(m.ty!=='stop'&&m.ty!=='loose'&&Math.hypot(qx-p.x,qy-p.y)>2.2&&Math.hypot(qx-p.x,qy-p.y)<9)lead+=`<path d="M${qx.toFixed(2)} ${qy.toFixed(2)}L${p.x.toFixed(2)} ${p.y.toFixed(2)}" stroke="#1E1E24" stroke-width=".25" stroke-opacity=".4"/>`;
    const mc=m.ty==='move'?(m.mv.kind==='flight'?FLIGHTC:TRAINC):m.ty==='hotel'?'#6D28D9':m.ty==='loose'?'#9A948A':col;
    pinH+=m.n&&(m.ty==='stop'||m.ty==='loose')?pdfNumPin(p.x,p.y,2.9,mc,m.n):`<circle cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="${m.ty==='stop'?2.3:1.7}" fill="${m.ty==='stop'?mc:'#fff'}" stroke="${m.ty==='stop'?'#fff':mc}" stroke-width=".7"/>`});
  // the parts of the day, large and faint behind the cards, at their first moment
  let parts='';const seen=new Set(),PR=[];if(false)ms.forEach((m,j)=>{const p=pdfPart(m.t,ss);if(p==null||seen.has(p)||m.ty==='hotel')return;seen.add(p);const pin=pins[j],w=PDF_PARTS[p].length*7.4;
    for(const [dx,dy] of [[-4,-16],[-w+4,-16],[-4,12],[-w/2,-20],[-w+4,12]]){const r=[pin.x+dx,pin.y+dy-9,pin.x+dx+w,pin.y+dy];if(r[0]<10||r[2]>287||r[1]<8||r[3]>196)continue;
      if([HB,...cards.map(x=>x.r),...PR].some(q=>r[0]<q[2]+3&&r[2]+3>q[0]&&r[1]<q[3]&&r[3]>q[1]))continue;PR.push(r);parts+=`<span class="ypart" style="left:${r[0].toFixed(2)}mm;top:${r[1].toFixed(2)}mm">${PDF_PARTS[p]}</span>`;break}});
  const head=`<header class="yhd" style="left:${HB[0]}mm;top:${HB[1]}mm;width:${HB[2]-HB[0]}mm"><div class="kick" style="color:${col}">Día ${pdf2(d)} · ${pdfEsc(dayLabel(d))}${o.of>1?` · ${o.k} of ${o.of}`:''}</div>
    <h2><span>${pdfEsc(pdfDate(d,{weekday:'long'}))}</span>${pdfEsc(pdfDate(d,{day:'numeric',month:'long'}))}</h2>${dek?`<p class="ydek">${pdfEsc(dek)}</p>`:''}
    <div class="meta">${ss!=null?`<span>${ic('sun',9,2.4)}Atardecer ${toHHMM(ss)}</span>`:''}${wx?`<span>${wx[0]}° normal</span>`:''}${o.tot?`<span><b>${fmtN(o.tot)}</b> COP por persona hoy</span>`:''}</div></header>`;
  const body=cards.map((x,j)=>pdfMomCard(ms[j],c,x.r,j===hero&&n>1)).join('');
  return `<section class="pg ystory${o.bg?' hasbg':''}">${o.bg?`<div class="ybg">${o.bg}</div>`:''}${parts}<svg class="ysv" viewBox="0 0 297 210">${svg}${lead}${pinH}</svg>${head}${body}${pills}${o.foot||''}</section>`}
// split a full day into pages at the part of the day nearest its middle, so each page has room for its photos
function pdfSplitMoments(ms,ss,max){if(ms.length<=max)return [ms];const half=ms.length/2;let best=null;
  for(let j=3;j<=ms.length-3;j++){const a=pdfPart(ms[j-1].t,ss),b=pdfPart(ms[j].t,ss),s=Math.abs(j-half)-(a!==b&&a!=null&&b!=null?2.5:0);if(best==null||s<best.s)best={j,s}}
  const j=best?best.j:Math.ceil(half);return [...pdfSplitMoments(ms.slice(0,j),ss,max),...pdfSplitMoments(ms.slice(j),ss,max)]}

// ---------- the chapters: the trip in order, each city a chapter with its photo, joined by the way we travel between them ----------
function pdfChapters(pn){const cs=T.cities.filter(c=>!c.travel&&!c.open),st=cityStarts(),n=cs.length;
  const pins=pdfPins(n,{x0:24,x1:273,yc:120,amp:12,ph:.4,s0:1});const P=pins.map(p=>[p.x,p.y]),S=pdfSpline(P,.55),samp=[];for(const s of S)for(let u=0;u<=1;u+=.08)samp.push(pdfBz(s,u));
  const mx=Math.max(...cs.map(c=>c.nights));
  const items=cs.map(c=>{const w=46+18*(c.nights/mx);return {w,h:w*.66+15,pr:c.nights}});const HB=[11,10,150,62];
  const cards=pdfPlace({pins,items,block:[HB,[0,197,297,210]],path:samp,top:8,bot:13});
  // the legs between the cities: by train or plane, from the day the move is on
  let svg='',pills='';const R=[HB,...cards.map(x=>x.r),...pins.map(p=>[p.x-3.8,p.y-3.8,p.x+3.8,p.y+3.8])];
  S.forEach((s,j)=>{const b=cs[j+1],d=st[b.id],mv=dayMoves(d).concat(dayMoves(d-1)).find(m=>m.city===b.id)||dayMoves(d)[0]||dayMoves(d-1).slice(-1)[0],fl=mv&&mv.kind==='flight';
    const d0=pdfBzD(s),sc=fl?FLIGHTC:TRAINC;svg+=`<path d="${d0}" stroke="#fff" stroke-width="3.4" fill="none"/><path d="${d0}" stroke="${sc}" stroke-width="${fl?1.2:1.7}" fill="none" stroke-linecap="round"${fl?' stroke-dasharray="2.4 1.6"':''}/>`;
    if(mv){const t=mv.dur?durTxt(mv.dur):(fl?'Vuelo':'Tren'),w=t.length*1.35+8,r=pdfPill(s,w,R,297,210);if(r)pills+=`<span class="ypill" style="left:${r[0].toFixed(2)}mm;top:${r[1].toFixed(2)}mm;width:${w.toFixed(2)}mm"><span class="yic" style="color:${sc}">${ic(fl?'plane':'train',7,2.6)}</span><b>${pdfEsc(t)}</b></span>`}});
  let lead='',pinH='';cs.forEach((c,j)=>{const p=pins[j],r=cards[j].r,qx=Math.max(r[0],Math.min(r[2],p.x)),qy=Math.max(r[1],Math.min(r[3],p.y));pinH+=pdfNumPin(p.x,p.y,3.4,c.color,pdf2(j+1))});
  const body=cs.map((c,j)=>{const r=cards[j].r,w=r[2]-r[0],h=r[3]-r[1],s=st[c.id],days=Array.from({length:c.nights},(_,k)=>s+k),stay=pdfStayOf(c);
    const its=days.flatMap(d=>pdfMoments(pdfDay(d),pdfDay(d).ds.map((x,k)=>k))).filter(m=>m.ty==='stop'&&m.i.city===c.id&&m.i.kind!=='food').sort((a,b)=>pdfMomDur(b)-pdfMomDur(a)).slice(0,3).map(m=>pdfName(m.wk?m.wk.title:m.i.title));
    return `<div class="ych" style="left:${r[0].toFixed(2)}mm;top:${r[1].toFixed(2)}mm;width:${w.toFixed(2)}mm;height:${h.toFixed(2)}mm;--cc:${c.color}">${pdfPhoto(pdfCityPhoto(c),'ychph','',pdfCityPics(c)[1]).replace('class="ph ychph"',`class="ph ychph" style="height:${(h-15).toFixed(2)}mm;`+'"').replace('" style="background','; background')}
      <i class="ychno">${pdf2(j+1)}</i><div class="ychc"><b>${pdfEsc(c.name.replace(' · ',' & '))}</b><small>${pdfEsc(pdfSpan(s,s+c.nights))} · ${c.nights} noche${c.nights===1?'':'s'}${stay?' · '+pdfEsc(pdfShortStay(stay)):''}</small><span>${its.length?pdfEsc(its.join(' · ')):'Tiempo libre'}</span></div></div>`}).join('');
  const head=`<header class="yhd" style="left:${HB[0]}mm;top:${HB[1]}mm;width:${HB[2]-HB[0]}mm"><div class="kick">${n} capítulos · ${tripDays()} días</div><h2>El viaje en ${n} capítulos</h2><p class="ydek">${pdfEsc(cs.map(pdfShort).join(', luego ').replace(/, luego ([^,]*)$/,' y por último $1'))}.</p></header>`;
  return `<section class="pg ystory"><svg class="ysv" viewBox="0 0 297 210">${svg}${lead}${pinH}</svg>${head}${body}${pills}${pdfFoot(pn,'Los capítulos')}</section>`}

// ---------- the chapters page, three test layouts in the style of the city openings ----------
function pdfChapData(){const cs=T.cities.filter(c=>!c.travel&&!c.open),st=cityStarts();
  return cs.map((c,j)=>{const s=st[c.id],days=Array.from({length:c.nights},(_,k)=>s+k),stay=pdfStayOf(c);
    const its=days.flatMap(d=>pdfMoments(pdfDay(d),pdfDay(d).ds.map((x,k)=>k))).filter(m=>m.ty==='stop'&&m.i.city===c.id&&m.i.kind!=='food').sort((a,b)=>pdfMomDur(b)-pdfMomDur(a)).map(m=>pdfName(m.wk?m.wk.title:m.i.title).replace(/\s*[(（].*?[)）]/g,'').trim()).filter((x,k,a)=>x&&a.indexOf(x)===k);
    let leg=null;if(j){const d=s,mv=dayMoves(d).concat(dayMoves(d-1)).find(m=>m.city===c.id)||dayMoves(d)[0]||dayMoves(d-1).slice(-1)[0];if(mv)leg={fl:mv.kind==='flight',t:mv.dur?durTxt(mv.dur):''}}
    return {c,j,s,e:s+c.nights,stay,its,leg,name:String(c.name).replace(' · ',' y '),photo:pdfCityPhoto(c),alt:pdfCityPics(c)[1],col:c.color}})}
// as many whole names as fit in a number of characters, never cut
const pdfFitList=(its,max,sep)=>{sep=sep||' · ';const out=[];let n=0;for(const x of its){const add=(out.length?sep.length:0)+x.length;if(n+add>max)continue;out.push(x);n+=add;if(out.length>=3)break}return out.join(sep)};
const pdfChapHead=(cs,cls)=>`<header class="chh${cls?' '+cls:''}"><div class="kick">${cs.length} capítulos · ${tripDays()} días</div><h2>El viaje en ${cs.length} capítulos</h2><p>${pdfEsc(cs.map(x=>x.name).join(', ').replace(/, ([^,]*)$/,' y $1'))}.</p></header>`;
const pdfLegTxt=l=>l?`${ic(l.fl?'plane':'train',7,2.6)}<span>${l.fl?'Vuelo':'Tren'}${l.t?' · '+pdfEsc(l.t):''}</span>`:'';
// A: nine colour strips side by side, photo above, the city's colour below, the trip read left to right
function pdfChaptersA(pn){const cs=pdfChapData(),n=cs.length,x0=11,x1=286,g=1.6,w=(x1-x0-g*(n-1))/n,y0=56,y1=196,ph=70;
  const strips=cs.map((x,j)=>{const L=x0+j*(w+g);return `<div class="chs" style="left:${L.toFixed(2)}mm;top:${y0}mm;width:${w.toFixed(2)}mm;height:${y1-y0}mm;--cc:${x.col}">
    ${pdfPhoto(x.photo,'chsph','',x.alt).replace('class="ph chsph"',`class="ph chsph" style="height:${ph}mm;`+'"').replace('" style="background','; background')}
    <div class="chsb"><i>${pdf2(j+1)}</i><b>${pdfEsc(x.name)}</b><small>${pdfEsc(pdfSpan(x.s,x.e))}</small><small>${x.c.nights} noche${x.c.nights===1?'':'s'}</small><ul>${pdfFitList(x.its,60,'|').split('|').filter(Boolean).map(t=>`<li>${pdfEsc(t)}</li>`).join('')}</ul></div></div>`}).join('');
  const legs=cs.slice(1).map((x,k)=>{const L=x0+(k+1)*(w+g)-g/2;return x.leg?`<span class="chleg" style="left:${L.toFixed(2)}mm;top:${y0+ph}mm">${ic(x.leg.fl?'plane':'train',7,2.6)}</span>`:''}).join('');
  return `<section class="pg chA">${pdfChapHead(cs)}${strips}${legs}${pdfFoot(pn,'Los capítulos')}</section>`}
// B: a table of contents: a block in ink with the title, then one row per chapter with its photo, dates and what it holds
function pdfChaptersB(pn){const cs=pdfChapData(),n=cs.length,y0=12,y1=196,rh=(y1-y0)/n;
  const rows=cs.map((x,j)=>`<div class="chr" style="top:${(y0+j*rh).toFixed(2)}mm;height:${(rh-1.4).toFixed(2)}mm;--cc:${x.col}">
    <i>${pdf2(j+1)}</i>${pdfPhoto(x.photo,'chrph','',x.alt)}<div class="chrt"><b>${pdfEsc(x.name)}</b><small>${pdfEsc(pdfSpan(x.s,x.e))} · ${x.c.nights} noche${x.c.nights===1?'':'s'}${x.stay?' · '+pdfEsc(pdfShortStay(x.stay)):''}</small><span>${pdfEsc(pdfFitList(x.its,70))}</span></div>
    <em class="chrl">${x.leg?pdfLegTxt(x.leg):'Desde Bogotá'}</em><span class="chrd">Días ${pdf2(x.s)}${x.c.nights>1?'–'+pdf2(x.e-1):''}</span></div>`).join('');
  return `<section class="pg chB"><div class="chbk">${pdfChapHead(cs,'inv')}<div class="chst"><span><b>${tripDays()}</b>días</span><span><b>${n}</b>ciudades</span><span><b>2</b>países</span></div></div><div class="chrs">${rows}</div>${pdfFoot(pn,'Los capítulos')}</section>`}
// C: a grid of nine equal tiles, each a photo with its colour band, how you arrive and what it holds
function pdfChaptersC(pn){const cs=pdfChapData(),cols=3,x0=104,x1=286,y0=12,y1=196,g=2.2,w=(x1-x0-g*(cols-1))/cols,rows=Math.ceil(cs.length/cols),h=(y1-y0-g*(rows-1))/rows;
  const tiles=cs.map((x,j)=>{const cx=x0+(j%cols)*(w+g),cy=y0+Math.floor(j/cols)*(h+g);return `<div class="cht" style="left:${cx.toFixed(2)}mm;top:${cy.toFixed(2)}mm;width:${w.toFixed(2)}mm;height:${h.toFixed(2)}mm;--cc:${x.col}">
    ${pdfPhoto(x.photo,'chtph','',x.alt)}<div class="chtb"><i>${pdf2(j+1)}</i><div><b>${pdfEsc(x.name)}</b><small>${pdfEsc(pdfSpan(x.s,x.e))} · ${x.c.nights} noche${x.c.nights===1?'':'s'}</small></div></div>
    ${x.leg?`<em class="chtl">${pdfLegTxt(x.leg)}</em>`:''}<span class="chti">${pdfEsc(pdfFitList(x.its,46))}</span></div>`}).join('');
  return `<section class="pg chC">${pdfChapHead(cs)}<div class="chcl">${cs.map((x,j)=>`<span style="--cc:${x.col}"><i>${pdf2(j+1)}</i>${pdfEsc(x.name)}<small>${pdfEsc(pdfSpan(x.s,x.e))}</small></span>`).join('')}</div>${tiles}${pdfFoot(pn,'Los capítulos')}</section>`}
// ---------- a week: its days as photos along the way, each with what it is about ----------
function pdfWeekStory(days,wn,pn){const n=days.length,flip=wn%2===0,HB=flip?[176,10,286,58]:[11,10,121,58];
  const pins=pdfPins(n,{x0:26,x1:271,yc:122,amp:12,ph:wn*1.3,s0:1});
  const P=pins.map(p=>[p.x,p.y]),S=pdfSpline(P,.55),samp=[];for(const s of S)for(let u=0;u<=1;u+=.08)samp.push(pdfBz(s,u));
  const info=days.map(d=>{const M=pdfDay(d),ms=pdfMoments(M,M.ds.map((x,k)=>k)),stops=ms.filter(m=>m.ty==='stop'||m.ty==='loose'),mv=dayMoves(d);
    const t=stops.map(m=>m.t).filter(x=>x!=null);return {d,M,ms,stops,mv,c:cityOnDay(d),dek:pdfDayDek(ms,sunsetOn(d)),span:t.length?toHHMM(Math.min(...t))+'–'+toHHMM(Math.max(...t)):'',w:stops.length}});
  const mxw=Math.max(1,...info.map(x=>x.w));
  const items=info.map(x=>{const w=Math.min(76,52+26*(x.w/mxw));return {w,h:w*.62+22,pr:x.w}});
  const cards=pdfPlace({pins,items,block:[HB,[0,197,297,210]],path:samp,top:8,bot:13});
  let svg='',pills='';const R=[HB,...cards.map(x=>x.r),...pins.map(p=>[p.x-3.8,p.y-3.8,p.x+3.8,p.y+3.8])];
  S.forEach((s,j)=>{const b=info[j+1],mv=b.mv[0]||null,fl=mv&&mv.kind==='flight',sc=mv?(fl?FLIGHTC:TRAINC):'#C9C2B6';const d0=pdfBzD(s);
    svg+=`<path d="${d0}" stroke="#fff" stroke-width="3" fill="none"/><path d="${d0}" stroke="${sc}" stroke-width="${mv?1.6:.7}" fill="none" stroke-linecap="round"${mv?fl?' stroke-dasharray="2.4 1.6"':'':' stroke-dasharray="0 1.9"'}/>`;
    if(mv){const t=`${mv.from} → ${mv.to}`,w=t.length*1.3+9,r=pdfPill(s,w,R,297,210);if(r)pills+=`<span class="ypill" style="left:${r[0].toFixed(2)}mm;top:${r[1].toFixed(2)}mm;width:${w.toFixed(2)}mm"><span class="yic" style="color:${sc}">${ic(fl?'plane':'train',7,2.6)}</span><b>${pdfEsc(t)}</b></span>`}});
  let lead='',pinH='';info.forEach((x,j)=>{const p=pins[j],r=cards[j].r,qx=Math.max(r[0],Math.min(r[2],p.x)),qy=Math.max(r[1],Math.min(r[3],p.y));pinH+=pdfNumPin(p.x,p.y,3.4,x.c?x.c.color:'#151515',pdf2(x.d))});
  const used=new Set(),key=u=>String(u||'').replace(/[?#].*$/,'').replace(/\/\d+px-/,'/');
  const body=info.map((x,j)=>{const r=cards[j].r,w=r[2]-r[0],h=r[3]-r[1],col=x.c?x.c.color:'#151515';let hero=pdfHero(x.d);if(used.has(key(hero.url))){const u=pdfCityPics(x.c).find(u=>!used.has(key(u)));if(u)hero={url:u}}used.add(key(hero.url));
    const sub=x.mv.length&&!x.stops.length?x.mv.map(m=>`${m.kind==='flight'?'Vuelo':'Tren'} ${m.from} → ${m.to}${m.t?' · '+m.t:''}`).join(' · '):x.dek||(x.c&&!x.c.travel?'A free day in '+pdfShort(x.c):'');
    return `<div class="ywk" style="left:${r[0].toFixed(2)}mm;top:${r[1].toFixed(2)}mm;width:${w.toFixed(2)}mm;height:${h.toFixed(2)}mm">${pdfPhoto(hero.url,'ywkph','',pdfCityPhoto(x.c)).replace('class="ph ywkph"',`class="ph ywkph" style="height:${(h-22).toFixed(2)}mm;`+'"').replace('" style="background','; background')}
      <div class="ywkc"><b style="color:${col}">${pdf2(x.d)}</b><span><em>${pdfEsc(pdfDate(x.d,{weekday:'long',day:'numeric',month:'short'}))}</em><small>${pdfEsc(dayLabel(x.d))}${x.w?` · ${x.w} parada${x.w===1?'':'s'}${x.span?' · '+x.span:''}`:''}</small><i>${pdfEsc(sub)}</i></span></div></div>`}).join('');
  const cities=[...new Set(days.map(d=>cityOnDay(d)).filter(c=>c&&!c.travel))];
  const head=`<header class="yhd" style="left:${HB[0]}mm;top:${HB[1]}mm;width:${HB[2]-HB[0]}mm"><div class="kick">Semana ${pdf2(wn)}</div><h2>${pdfEsc(pdfSpan(days[0],days[n-1]))}</h2><p class="ydek">${pdfEsc(pdfJoin(cities.map(pdfShort)))}</p></header>`;
  return `<section class="pg ystory">${'<svg class="ysv" viewBox="0 0 297 210">'+svg+lead+pinH+'</svg>'}${head}${body}${pills}${pdfFoot(pn,'Semana '+wn)}</section>`}

// ---------- a city's opening: its photo to the edges, its number and name large, the city in a sentence, its days as a short line ----------
function pdfCityOpen(c,pn){const st=cityStarts(),s=st[c.id],stay=pdfStayOf(c),idx=T.cities.filter(x=>!x.travel&&!x.open).indexOf(c)+1,days=Array.from({length:c.nights},(_,k)=>s+k);
  const all=days.map(d=>{const M=pdfDay(d);return {d,ms:pdfMoments(M,M.ds.map((x,k)=>k))}});
  const top=all.flatMap(x=>x.ms).filter(m=>m.ty==='stop'&&m.i.city===c.id&&m.i.kind!=='food').sort((a,b)=>pdfMomDur(b)-pdfMomDur(a));
  const names=[...new Set(top.map(m=>pdfName(m.wk?m.wk.title:m.i.title)))].slice(0,4);
  const words=['','Un día','Dos días','Tres días','Cuatro días','Cinco días','Seis días'][c.nights]||c.nights+' días';
  const dek=names.length?`${c.nights===1?'Una noche':words} en ${pdfShort(c)}: ${pdfJoin(names)}.`:`${words} en ${pdfShort(c)}, con tiempo libre.`;
  // the chapter's best moments, in the order they happen, each a photo with its number and its name
  const cover=pdfCityPhoto(c),pk=[];for(const x of all)for(const m of x.ms){if(m.ty!=='stop'||m.i.city!==c.id||m.i.kind==='food')continue;const u=pdfStopPhoto(m.i,m.wk);if(!u||u===cover||PDF_EXTRA.some(e=>e[1]===u)||pk.some(q=>q.u===u))continue;pk.push({u,nm:pdfName(m.wk?m.wk.title:m.i.title),d:x.d,dur:pdfMomDur(m),t:m.t})}
  const best=pk.slice().sort((a,b)=>b.dur-a.dur).slice(0,4).sort((a,b)=>a.d-b.d||(a.t??0)-(b.t??0));
  const strip=best.map((q,j)=>`<figure class="yrow r${j}">${pdfPhoto(q.u,'yrph')}<figcaption><i style="background:var(--cc)">${j+1}</i><span><b>${pdfEsc(q.nm)}</b><small>Día ${pdf2(q.d)}</small></span></figcaption></figure>`).join('');
  const line=all.map(x=>{const dk=pdfDayDek(x.ms,sunsetOn(x.d));return `<li><b>${pdf2(x.d)}</b><span><em>${pdfEsc(pdfDate(x.d,{weekday:'short',day:'numeric',month:'short'}))}</em>${pdfEsc(dk||'Tiempo libre')}</span></li>`}).join('');
  return `<section class="pg yopen2" style="--cc:${c.color}">${pdfPhoto(cover,'yo2ph','',pdfCityPics(c)[1])}
    <div class="yo2bk"><div class="yopno">${pdf2(idx)}</div><div class="kick inv">${pdfEsc(c.country==='Japan'?'Japón':c.country||'')} · Capítulo ${idx}</div><h2>${pdfEsc(c.name.replace(' · ',' y '))}</h2><p class="ydek">${pdfEsc(dek)}</p>
    <p class="yopm">${pdfEsc(pdfSpan(s,s+c.nights))} · ${c.nights} noche${c.nights===1?'':'s'}${stay?' · '+pdfEsc(pdfStayName(stay)):''}</p><ul class="yopd">${line}</ul></div>
    <div class="yo2row">${strip}</div>${pdfFoot(pn,pdfShort(c),1)}</section>`}

// ---------- a day: its story page or pages, then its map across a whole page ----------
// a day that is only travel: one page, the route on the map and the journey told as a ticket beside it
function pdfTravelPage(d,moves,o){PDF_USED.clear();const c=cityOnDay(d),j=T.cities.indexOf(c),nxt=T.cities.slice(j+1).find(x=>!x.travel&&!x.open),prv=T.cities.slice(0,j).reverse().find(x=>!x.travel&&!x.open),dest=nxt||prv;
  const lm=pdfLegMap(moves,1100,778,{pad:[470,120,110,120]});
  const cty=x=>{let r;try{r=apCity(x)}catch(e){r=x}return String(r).replace(/^Bogota$/,'Bogotá')},hm=t=>toMin(t);
  // the journey in words: from, the changes, to, and how long it all takes
  const pts=[];for(const mv of moves){const st=mv.stops||[];let arr='';try{const a=mvArr(mv);if(a)arr=a.t+(a.dp?' +'+a.dp:'')}catch(e){}
    pts.push({code:mv.from,t:mv.t,mv});for(const x of st)pts.push({code:x.ap,arr:x.arr,t:x.dep,mv,via:1});pts.push({code:mv.to,arr,mv,end:1})}
  const first=moves[0],last=moves[moves.length-1],via=pts.filter(x=>x.via).map(x=>cty(x.code));
  const total=moves.reduce((a,m)=>a+(+m.dur||0),0);
  const dek=`${cty(first.from)} a ${cty(last.to)}${via.length?' con escala en '+via.join(' y '):''}${total?', unas '+durTxt(total)+' de puerta a puerta':''}.`;
  let rows='';for(let k=0;k<pts.length;k++){const a=pts[k];if(a.end&&k===pts.length-1)break;const b=pts[k+1];if(!b||b.mv!==a.mv)continue;
    const fn=(a.mv.fnos||[])[pts.filter((x,q)=>q<k&&x.mv===a.mv&&!x.end).length]||'';
    rows+=`<div class="tvleg"><div class="tvap"><b>${pdfEsc(a.code)}</b><span>${pdfEsc(a.t||'')}</span><small>${pdfEsc(cty(a.code))}</small></div><div class="tvln"><i></i>${ic('plane',9,2.2)}<i></i><small>${pdfEsc(fn)}</small></div><div class="tvap r"><b>${pdfEsc(b.code)}</b><span>${pdfEsc(b.arr||'')}</span><small>${pdfEsc(cty(b.code))}</small></div></div>`;
    if(b.via&&b.arr&&b.t){const w=(hm(b.t)-hm(b.arr)+1440)%1440;rows+=`<div class="tvchg">Escala en ${pdfEsc(cty(b.code))}${w?' · '+durTxt(w):''}</div>`}}
  const ec=moves.reduce((a,m)=>a+(eachCost(m)||0),0);
  // the picture: where the journey takes them, or the city they leave behind
  let ph='';if(dest){const cp=pdfCityPhoto(dest),cand=T.items.filter(i=>i.city===dest.id&&dayOfItem(i)!=null&&i.photos&&i.photos[0]&&i.photos[0]!==cp&&i.kind!=='stay'&&i.kind!=='food').sort((a,b)=>(+b.dur||0)-(+a.dur||0));
    const u=(cand[0]&&cand[0].photos[0])||cp;if(u)ph=`<div class="tvph">${pdfPhoto(u,'tvimg','','')}<span class="tvcap"><small>${nxt?'Siguiente':'Saliendo de'}</small>${pdfEsc(dest.name)}</span></div>`}
  const card=`<div class="tvcard"><div class="kick" style="color:${FLIGHTC}">Día ${pdf2(d)} · ${pdfEsc(dayLabel(d))}</div><h2><span>${pdfEsc(pdfDate(d,{weekday:'long'}))}</span>${pdfEsc(pdfDate(d,{day:'numeric',month:'long'}))}</h2><p class="ydek">${pdfEsc(dek)}</p>
    <div class="tvlegs">${rows}</div>${ec?`<div class="tvfoot"><span>${moves.length>1?'Vuelos':'Vuelo'}</span><b>${fmtN(ec)} COP</b><small>each</small></div>`:''}${ph}</div>`;
  return `<section class="pg daymap travel">${lm?lm.html:''}${card}${o.foot||''}</section>`}
function pdfDayStoryPages(d,pn){const M=pdfDay(d),c=M.c,col=c?c.color:'#151515',ss=sunsetOn(d),tot=pdfDayTotal(d);
  const bgOf=pt=>{try{const dm=pdfDayMap(M,pt.Mp,1100,778,{block:[[12,12,372,96]]});return dm&&dm.v?pdfBaseImg(dm.v):''}catch(e){return ''}};
  const parts0=pdfDayParts(M),moves=dayMoves(d);
  // a busy side of the day (eight stops or more) is told over two maps, the second picking up where the first stops, so each map has room for its photos
  const km=(a,b)=>{const A=M.ds[a],B=M.ds[b],r=Math.PI/180,x=(+B.lon-+A.lon)*Math.cos((+A.lat+ +B.lat)/2*r),y=+B.lat-+A.lat;return Math.hypot(x,y)*111};
  const parts=[];for(const pt of parts0){const nk=pt.Mp.filter(k=>M.NUM[k]&&M.ds[k].lat!=null);
    // stops in two far-apart groups: each group gets its own map, cut at the long trip between them
    if(nk.length>=5&&nk.length<7){let diag=0;for(const a of nk)for(const b of nk)diag=Math.max(diag,km(a,b));let jb=-1,jv=0;
      for(let q=2;q<=nk.length-2;q++){const v=km(nk[q-1],nk[q]);if(v>jv){jv=v;jb=q}}
      if(jb>0&&jv>diag*.5&&diag>6){const ca=pt.Mp.indexOf(nk[jb-1]),cb=pt.Mp.indexOf(nk[jb]),L=pt.L;
        parts.push({L:L.slice(0,L.indexOf(pt.Mp[0])).concat(pt.Mp.slice(0,ca+1)),Mp:pt.Mp.slice(0,ca+1)});
        parts.push({L:pt.Mp.slice(ca+1).concat(L.slice(L.indexOf(pt.Mp[pt.Mp.length-1])+1)),Mp:pt.Mp.slice(cb),cont:true});continue}}
    if(nk.length<7){parts.push(pt);continue}
    const n=Math.ceil(nk.length/6.5),cuts=[];for(let q=1;q<n;q++)cuts.push(nk[Math.round(q*(nk.length-1)/n)]);
    let a=0;const L=pt.L,Mp=pt.Mp;[...cuts,null].forEach((ck,q)=>{const e=ck==null?Mp.length-1:Mp.indexOf(ck);const mp=Mp.slice(a,e+1);
      const lo=q===0?L.slice(0,L.indexOf(Mp[0])).concat(mp):mp,hi=ck==null?lo.concat(L.slice(L.indexOf(Mp[Mp.length-1])+1)):lo;parts.push({L:hi,Mp:mp,cont:q>0});a=e})}
  const loose=T.items.filter(i=>dayOfItem(i)===d&&(!i.grp||isChosen(i))&&i.lat==null&&!i.home&&!['train','flight','ride','stay'].includes(i.kind)&&!isWalkHead(i)).sort((a,b)=>(toMin(a.t)??0)-(toMin(b.t)??0));
  const pages=[],foot=()=>pdfFoot(pn+pages.length,pdfShort(c)+' · Día '+d);
  if(!parts.length){
    const ms=pdfMoments(M,M.ds.map((x,k)=>k),{loose}).filter(m=>m.ty!=='move'||!m.i||!m.i.mvB);
    for(const m of moves)if(!ms.some(x=>x.mv===m))ms.push({ty:'move',mv:m,t:toMin(m.t)});ms.sort((a,b)=>(a.ty==='hotel'&&a.i.hm==='a'?-1:0)-(b.ty==='hotel'&&b.i.hm==='a'?-1:0)||(a.t??(a.ty==='hotel'&&a.i.hm==='b'?3000:-1))-(b.t??(b.ty==='hotel'&&b.i.hm==='b'?3000:-1)));
    const onlyAir=moves.length&&ms.every(m=>m.ty==='move'||(m.ty==='hotel'&&false));
    if(onlyAir){pages.push(pdfTravelPage(d,moves,{foot:foot()}));return pages}
    pages.push(pdfStoryPage(d,ms,{M,tot,foot:foot(),flip:d%2===0}));
    if(moves.length){const lm=pdfLegMap(moves,1100,778,{pad:[110,110,330,240]});if(lm)pages.push(`<section class="pg daymap">${lm.html}</section>`)}
    return pages}
  // a light day split over two or more maps still reads as one page of moments, then its maps
  const PM=parts.map((pt,pi)=>{const seg=pt.L,first=seg[0],last=seg[seg.length-1];
    const mvh=h=>h&&(h.mode==='move'||h.mode==='far')?h:null,into=first>0?mvh(M.hops[first]):null,out=last+1<M.ds.length?mvh(M.hops[last+1]):null;
    const tl=seg.map(k=>toMin(M.ds[k].t)).filter(x=>x!=null),t0=Math.min(...tl,9999),t1=Math.max(...tl,-1);
    const mine=loose.filter(x=>{const t=toMin(x.t);return parts.length===1||t==null?pi===parts.length-1:(t>=t0-60&&(pi===parts.length-1||t<=t1+60))});
    return pdfMoments(M,seg,{into:into&&into.mv,out:out&&out.mv,loose:mine})});
  const MAPSTORY=true,dekAll=pdfDayDek(PM.flat(),ss);
  const merged=!MAPSTORY&&parts.length>1&&PM.reduce((a,x)=>a+x.length,0)<=10;
  if(merged){const all=[];PM.forEach(x=>x.forEach(m=>{if(!(m.ty==='hotel'&&all.some(y=>y.ty==='hotel'&&y.i.hm===m.i.hm))&&!(m.ty==='move'&&all.some(y=>y.ty==='move'&&y.mv===m.mv)))all.push(m)}));pages.push(pdfStoryPage(d,all,{M,tot,foot:foot(),flip:d%2===0}))}
  parts.forEach((pt,pi)=>{const seg=pt.L,first=seg[0],last=seg[seg.length-1];
    const mvh=h=>h&&(h.mode==='move'||h.mode==='far')?h:null,into=first>0?mvh(M.hops[first]):null,out=last+1<M.ds.length?mvh(M.hops[last+1]):null;
    const tl=seg.map(k=>toMin(M.ds[k].t)).filter(x=>x!=null),t0=Math.min(...tl,9999),t1=Math.max(...tl,-1);
    const mine=loose.filter(x=>{const t=toMin(x.t);return parts.length===1||t==null?pi===parts.length-1:(t>=t0-60&&(pi===parts.length-1||t<=t1+60))});
    const ms=PM[pi],chunks=merged||MAPSTORY?[]:pdfSplitMoments(ms,ss,11);
    const bg=chunks.length?bgOf(pt):'';chunks.forEach((ch,ci)=>pages.push(pdfStoryPage(d,ch,{M,tot:pi===0&&ci===0?tot:0,foot:foot(),flip:(d+ci)%2===0,k:ci+1,of:chunks.length,dek:ci?'':null,bg})));
    const lg=[...new Set([into&&into.mv,out&&out.mv].filter(Boolean))];let inset=null;
    // the day's opening: the date and the day in a sentence, on the first of its maps
    let headH='',hb=null;if(MAPSTORY){const first=pi===0,wx=c&&!c.travel?wxOf(c.name):null,lz=first?mine.map(x=>pdfName(x.title)):[],dk=first?dekAll:'';
      // the trail of the day, in order: where it starts, each stop with its number and time, how they get to the next, and where it ends
      const mi=h=>!h?'':h.mode==='metro'?'metro':h.mode==='walk'||h.mode==='paseo'?'walk':h.mode==='didi'?'taxi':h.mode==='move'||h.mode==='far'?'train':'';
      const steps=[];for(const m of ms){if(m.ty==='hotel'){steps.push({k:'h',nm:m.i.hm==='back'&&((M.hops[m.k]&&M.hops[m.k].mode==='far')||(M.hops[m.k+1]&&M.hops[m.k+1].mode==='far'))?'Hotel por definir':m.i.hm==='a'?'Hotel':m.i.hm==='in'?'Check-in':m.i.hm==='drop'?'Maletas':'Hotel',t:m.t,via:mi(m.via)});continue}
        if(m.ty==='move'){steps.push({k:'mv',nm:(m.mv.kind==='flight'?'Vuelo a ':'Tren a ')+(()=>{const cc=cityById(m.mv.city);let t=m.mv.to;try{const E=tdEnd(m.mv,1);if(E)t=E.city||E.name||t;else t=apCity(t)||t}catch(e){}t=String(t||'').split(' / ')[0].replace(/\s+(South|North|East|West|Railway Station|Station|Hongqiao|Pudong)\b.*$/i,'').trim();return cc&&t&&String(cc.name).toLowerCase().includes(t.toLowerCase())?pdfShort(cc):t||pdfShort(cc)})(),t:toMin(m.mv.t),via:''});continue}
        if(m.ty==='stop'&&m.n)steps.push({k:'s',n:m.n,nm:pdfName(m.wk?m.wk.title:m.i.title),t:m.t,via:mi(m.via)})}
      // a day with no hotel on the map yet says so where it starts and ends
      {const st=c&&!c.travel?pdfStayOf(c):null,hn=st&&st.lat!=null?pdfShortStay(st):st?pdfShortStay(st)+' (sin ubicación)':'Hotel por definir';
        if(pi===0&&steps.length&&steps[0].k!=='h'&&!(steps[0].k==='mv'&&!M.ds.some(x=>x.hm)))steps.unshift({k:'h',nm:hn||'Hotel',t:null,via:''});
        if(pi===parts.length-1&&steps.length&&steps[steps.length-1].k==='s')steps.push({k:'h',nm:hn||'Hotel',t:null,via:''})}
      const chainTxt=steps.map(x=>(x.n||'')+x.nm+(x.t!=null?toHHMM(x.t):'')).join('   ');
      const chain=steps.map((x,q)=>`${q?`<span class="hstep">${x.via?ic(x.via,8,2.4):''}<i>→</i></span>`:''}<span class="hclue${x.k==='s'?'':' '+x.k}">${x.k==='s'?`<b style="background:${col}">${x.n}</b>`:x.k==='mv'?`<b class="mvb">${ic('train',8,2.6)}</b>`:`<b class="hb">${ic('bed',8,2.6)}</b>`}<span>${pdfEsc(x.nm)}${x.t!=null?`<small>${toHHMM(x.t)}</small>`:''}</span></span>`).join('');
      const dl=Math.ceil(String(dk||'').length/58),lh=lz.length?Math.ceil(lz.join(' · ').length/70):0,ch=steps.length?Math.ceil(chainTxt.length/78):0,
        hmm=8+4.6+5.4+12+(dk?dl*5.2+3:0)+7+(ch?3.4+ch*6:0)+(lh?3+lh*3.6:0)+4;
      hb=[12,12,12+118/PX,12+hmm/PX];
      headH=`<div class="dmh" style="${pdfAt(12,12)};width:118mm;height:${hmm.toFixed(2)}mm"><div class="kick" style="color:${col}">Día ${pdf2(d)} · ${pdfEsc(dayLabel(d))}${parts.length>1?` · mapa ${pi+1} de ${parts.length}`:''}</div><h2><span>${pdfEsc(pdfDate(d,{weekday:'long'}))}</span>${pdfEsc(pdfDate(d,{day:'numeric',month:'long'}))}</h2>${dk?`<p>${pdfEsc(dk)}</p>`:''}<div class="meta">${ss!=null?`<span>${ic('sun',9,2.4)}Atardecer ${toHHMM(ss)}</span>`:''}${wx&&first?`<span>${wx[0]}° normal</span>`:''}${tot&&first?`<span><b>${fmtN(tot)}</b> COP por persona hoy</span>`:''}</div>${steps.length?`<div class="hchain">${chain}</div>`:''}${lz.length?`<div class="dmlz"><b>Fuera del mapa</b> ${pdfEsc(lz.join(' · '))}</div>`:''}<span class="dmpn"></span></div>`}
    const blk=[hb||[12,12,372,96]];if(lg.length){inset=pdfLegMap(lg,300,206,{cls:'inset'});if(inset)blk.push([10,778-220,326,778-10])}
    const tag=`<div class="dmt" style="${pdfAt(16,16)}"><b style="color:${col}">${pdf2(d)}</b><span><small>Día ${pdf2(d)} · ${pdfEsc(dayLabel(d))}${parts.length>1?` · ${pi+1} de ${parts.length}`:''}</small><em>${pdfEsc(pdfDate(d,{weekday:'long',day:'numeric',month:'long'}))}</em></span><span class="dmpn"></span></div>`;
    const dm=pdfDayMap(M,pt.Mp,1100,778,{story:MAPSTORY,first:pi===0,last:pi===parts.length-1,block:blk,extra:(headH||tag)+(inset?`<div class="insetw" style="${pdfAt(14,778-220)}">${inset.html}</div>`:'')});
    pages.push(`<section class="pg daymap">${dm.html.replace('<span class="dmpn"></span>',`<span class="dmpn">${pdf2(pn+pages.length)}</span>`)}</section>`)});
  return pages}

// the whole document: cover, the route, the cities, the weeks, then city by city its opening page and its days
function itinPdfHTML(o){o=o||{};const n=tripDays(),pages=[pdfCover(),pdfRoute(2),...(window.PDF_CHVAR?[pdfChaptersA(3),pdfChaptersB(3),pdfChaptersC(3)]:[pdfChapters(3)])];let pn=3;
  if(o.weeks!==false)for(let s=1,w=1;s<=n;s+=7,w++){const P=pdfWeek(Array.from({length:Math.min(7,n-s+1)},(_,k)=>s+k),w,pn+1);pages.push(...P);pn+=P.length}
  if(o.days!==false){const done=new Set();
    for(let d=1;d<=n;d++){const c=cityOnDay(d);
      if(c&&!c.travel&&!c.open&&!done.has(c.id)){done.add(c.id);pages.push(pdfCityOpen(c,++pn))}
      if(o.only&&!o.only.includes(d))continue;
      const M=pdfDay(d),has=M.ds.some((x,k)=>M.NUM[k])||dayMoves(d).length||T.items.some(i=>dayOfItem(i)===d&&(!i.grp||isChosen(i))&&i.lat==null&&!i.home&&!['train','flight','ride','stay'].includes(i.kind));
      if(has){const P=pdfDayStoryPages(d,pn+1);pages.push(...P);pn+=P.length}}}
  return `<!doctype html><html><head><meta charset="utf-8"><title>${pdfEsc((T.name||'Viaje')+' · Itinerary')}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300..800&family=Inter+Tight:wght@200..800&family=Instrument+Serif:ital@0;1&display=swap">
<style>${PDF_CSS}</style></head><body>${pages.join('')}<script>${PDF_FIT}</script></body></html>`}
// a day's list that runs past its space steps down a size until it fits (roomy, normal, tight, tighter, then scaled)
const PDF_FIT=`for(const L of document.querySelectorAll('.list')){const fits=()=>L.scrollHeight<=L.clientHeight+1;if(fits())continue;
  const set=(c,z)=>{L.classList.remove('airy','roomy','tight','x2');if(c)L.classList.add(...c.split(' '));L.style.zoom=z==null?'':z};let ok=false;
  for(const c of ['roomy','','tight']){set(c);if(fits()){ok=true;break}}
  for(let z=.97;!ok&&z>=.82;z-=.03){set('tight',z.toFixed(2));if(fits())ok=true}
  if(!ok){set('tight x2');if(!fits()){const k=L.clientHeight/L.scrollHeight;L.style.zoom=Math.max(.7,k).toFixed(3)}}}`;

const PDF_CSS=`@page{size:297mm 210mm;margin:0}
*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff}
body{font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:#1E1E24;-webkit-print-color-adjust:exact;print-color-adjust:exact;font-size:8.5pt;line-height:1.35;font-feature-settings:"tnum" 1}
h1,h2,.cn{font-family:"Inter Tight",Inter,system-ui,sans-serif;font-weight:700;letter-spacing:-.035em;margin:0;line-height:.95}
figure{margin:0}
.pg{position:relative;width:297mm;height:210mm;overflow:hidden;page-break-after:always;break-after:page;background:#fff}
.kick{font-size:6.8pt;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:#8a8a8a}.kick.inv{color:rgba(255,255,255,.8)}
.foot{position:absolute;left:14mm;right:14mm;bottom:6mm;display:flex;justify-content:space-between;font-size:6pt;letter-spacing:.14em;text-transform:uppercase;color:#9a9a9a;z-index:5}
.ph{background:#E9E6E0 center/cover no-repeat;position:relative;border-radius:3mm;overflow:hidden}
.ph .cap{position:absolute;left:4.5mm;bottom:4mm;right:4.5mm;font-size:6.2pt;letter-spacing:.14em;text-transform:uppercase;color:#fff;text-shadow:0 0 2.5mm rgba(0,0,0,.55)}
/* cover */
.cvph{position:absolute;inset:8mm;border-radius:4mm}
.cvshade{position:absolute;inset:8mm;border-radius:4mm;background:linear-gradient(180deg,rgba(0,0,0,.28) 0,rgba(0,0,0,0) 28%,rgba(0,0,0,0) 48%,rgba(0,0,0,.62) 100%)}
.cvtop,.cvb{position:absolute;left:20mm;right:20mm;display:flex;justify-content:space-between;color:#fff;font-size:7pt;font-weight:600;letter-spacing:.18em;text-transform:uppercase}
.cvtop{top:18mm}.cvb{bottom:18mm;font-weight:500}
.cvt{position:absolute;left:20mm;bottom:31mm;color:#fff}
.cover h1{font-size:96pt;font-weight:800;letter-spacing:-.045em}
.cvt p{font-size:15pt;font-weight:400;margin:5mm 0 0;letter-spacing:-.01em}
/* the app's map: the base picture, the lines, the labels (sizes in the view's px times .27 mm) */
.mf{position:relative;overflow:hidden;background:#F6F3EA}
.mb{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover}.mb0{background:#F6F3EA}
.mo{position:absolute;inset:0;width:100%;height:100%}
.attr{position:absolute;right:1.6mm;bottom:1.2mm;font-size:4.6pt;color:#6b6b6b;background:rgba(255,255,255,.75);padding:.2mm 1mm;border-radius:1mm}
.tear{position:absolute;width:7.6mm;height:7.6mm;margin:-9.6mm 0 0 -3.8mm;background:var(--pc);border:.68mm solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 .5mm 1.6mm rgba(16,24,40,.28);display:flex;align-items:center;justify-content:center}
.tear i{transform:rotate(45deg);font-style:normal;font-weight:800;font-size:9pt;color:#fff;line-height:1}
.rbad{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;gap:1mm;height:5.9mm;padding:0 1.8mm 0 1.2mm;background:#fff;border-radius:3mm;box-shadow:0 .5mm 2.4mm rgba(16,24,40,.16);font-size:7.2pt;font-weight:700;white-space:nowrap;color:#1E1E24}
.rbad svg{color:#5B6B7F}.rln{font-style:normal;background:var(--lc);color:var(--lt);border-radius:1.2mm;padding:.2mm 1.1mm;font-size:6.6pt;font-weight:800}
.rstn,.wkl,.hlbl{position:absolute;height:4.9mm;display:flex;align-items:center;font-size:6.6pt;font-weight:600;color:#1E1E24;background:rgba(255,255,255,.92);border-radius:2.5mm;padding:0 1.5mm;white-space:nowrap;overflow:hidden;box-shadow:0 .3mm 1.4mm rgba(16,24,40,.12)}
.wkl{height:4.3mm;font-size:6pt;font-weight:500;color:#15803D}
.hlbl{height:6.5mm;font-size:7pt;font-weight:700;color:#6D28D9;gap:1mm}
.mcard{position:absolute;background:#fff;border-radius:2.6mm;padding:1.2mm;box-shadow:0 .6mm 3mm rgba(16,24,40,.22);display:flex;flex-direction:column}
.mcph{height:20.6mm;border-radius:1.8mm;flex:none}
.mcno{position:absolute;left:-1.6mm;top:-1.6mm;width:6.2mm;height:6.2mm;border-radius:50%;border:.55mm solid #fff;color:#fff;font-style:normal;font-weight:800;font-size:7.6pt;display:flex;align-items:center;justify-content:center;box-shadow:0 .3mm 1mm rgba(0,0,0,.2)}
.mcard b{font-size:7.3pt;font-weight:700;line-height:1.15;margin-top:1.1mm;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;letter-spacing:-.01em}
.mcard b svg{color:#16A34A;vertical-align:-.2mm}.mcard.l3 .mcph{height:auto;flex:1;min-height:0}.mcard.l3 b{-webkit-line-clamp:3}.mcn{display:inline-flex;align-items:center;justify-content:center;width:3.9mm;height:3.9mm;border-radius:50%;color:#fff;font-style:normal;font-weight:800;font-size:6.2pt;margin-right:1mm;vertical-align:.15mm}
.mcard small{display:flex;justify-content:space-between;gap:1mm;font-size:6.3pt;color:#6b6b6b;margin-top:auto;white-space:nowrap}.mcard small em{font-style:normal;font-weight:700;color:#1E1E24}
.msc text{font:600 11px Inter,sans-serif;fill:#1E1E24}
.ctg{position:absolute;display:flex;align-items:center;gap:1.6mm;height:7mm;padding:0 .8mm 0 2.4mm;background:#fff;border-radius:3.5mm;box-shadow:0 .55mm 2.7mm rgba(16,24,40,.14);white-space:nowrap}
.ctg b{font-size:9pt;font-weight:800;letter-spacing:-.01em}.ctg i{font-style:normal;background:var(--pc);color:#fff;font-size:7.2pt;font-weight:800;border-radius:2.6mm;padding:.5mm 1.6mm}.ctg svg{color:var(--pc)}
.ctg.sm{height:5.4mm;gap:1mm;padding:0 .6mm 0 1.6mm}.ctg.sm b{font-size:7pt}.ctg.sm i{font-size:5.8pt;padding:.3mm 1.2mm}
.insetw{position:absolute;border-radius:2.6mm;overflow:hidden;border:.8mm solid #fff;box-shadow:0 .6mm 3mm rgba(16,24,40,.22)}.insetw .attr{display:none}
/* route: the whole trip on the map, the title on a card */
.route .mf.full{position:absolute;inset:0}
.rpanel{position:absolute;left:10mm;top:10mm;width:86mm;background:#fff;border-radius:4mm;padding:7mm 7mm 6mm;box-shadow:0 .8mm 4mm rgba(16,24,40,.16)}
.rpanel h2{font-size:28pt;margin-top:2mm}.rpanel p{margin:2.2mm 0 0;font-size:9pt;color:#555}
.facts{display:flex;gap:6mm;margin-top:5mm;padding-top:4mm;border-top:.3mm solid #1E1E24}
.facts b{display:block;font-family:"Inter Tight",Inter,sans-serif;font-size:19pt;font-weight:700;letter-spacing:-.03em;line-height:1}.facts small{font-size:5.6pt;letter-spacing:.16em;text-transform:uppercase;color:#777}
.rleg{display:flex;gap:5mm;margin-top:4.5mm;font-size:7pt;color:#555}.rleg i{display:inline-block;width:6mm;height:1.8mm;border-radius:1mm;margin-right:1.6mm;vertical-align:.2mm}
.rcard{position:absolute;background:#fff;border-radius:2.6mm;padding:1.2mm;box-shadow:0 .7mm 3.2mm rgba(16,24,40,.22);display:flex;flex-direction:column}
.rcph{height:20mm;border-radius:1.8mm;flex:none}.rcno{position:absolute;left:-1.8mm;top:-1.8mm;width:7mm;height:7mm;border-radius:50%;border:.6mm solid #fff;color:#fff;font-style:normal;font-weight:800;font-size:7pt;display:flex;align-items:center;justify-content:center}
.rcard b{font-size:9pt;font-weight:800;margin-top:1.2mm;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rcard small{display:flex;align-items:center;gap:1.4mm;font-size:6.2pt;color:#6b6b6b;margin-top:.6mm;white-space:nowrap}
.rcard small span{color:#fff;font-weight:800;border-radius:2mm;padding:.3mm 1.3mm}
/* the cities */
.cities{padding:13mm 14mm 14mm}
.cities header{display:flex;align-items:baseline;gap:6mm}.cities h2{font-size:26pt}.cities header p{margin:0 0 0 auto;font-size:7.5pt;color:#777}
.ccgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr));gap:4.5mm 5mm;margin-top:6mm;height:157mm}
.cc{position:relative;display:flex;flex-direction:column;min-height:0;min-width:0}
.ccph{flex:1;border-radius:3mm}.ccshade{position:absolute;left:0;right:0;top:0;bottom:7.5mm;border-radius:3mm;background:linear-gradient(180deg,rgba(0,0,0,0) 40%,rgba(0,0,0,.58) 100%)}
.ccno{position:absolute;left:3mm;top:3mm;font-style:normal;color:#fff;font-weight:800;font-size:7.5pt;border-radius:2.2mm;padding:.6mm 1.8mm}
.cct{position:absolute;left:3.6mm;bottom:10.5mm;color:#fff}.cct b{display:block;font-family:"Inter Tight",Inter,sans-serif;font-size:15pt;font-weight:800;letter-spacing:-.03em;line-height:1}.cct span{font-size:7.2pt;opacity:.92}
.ccn{position:absolute;right:3.6mm;bottom:10.5mm;color:#fff;text-align:right}.ccn b{display:block;font-family:"Inter Tight",Inter,sans-serif;font-size:17pt;font-weight:300;line-height:1}.ccn small{font-size:5.4pt;letter-spacing:.14em;text-transform:uppercase}
.cc figcaption{height:7.5mm;display:flex;flex-direction:column;justify-content:center;font-size:6.3pt;color:#555;line-height:1.3}
.cc figcaption span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cc figcaption svg{color:#6D28D9;vertical-align:-.3mm;margin-right:.8mm}.cchl{color:#8a8a8a}
/* week */
.week{padding:11mm 14mm}
.wh{display:flex;align-items:flex-end}.wh h2{font-size:24pt;margin-top:1.5mm}
.wcities{margin-left:auto;display:flex;gap:5mm;font-size:7.5pt;font-weight:600;color:#444}.wcities i{display:inline-block;width:2.4mm;height:2.4mm;border-radius:50%;margin-right:1.6mm;vertical-align:-.1mm}
.wstrip{display:grid;gap:2.4mm;margin-top:4.5mm}
.wsp{height:24mm;border-radius:2.4mm}.wstrip figcaption{display:flex;gap:1.6mm;align-items:flex-start;margin-top:1.4mm;font-size:6pt;color:#666;line-height:1.25}
.wstrip figcaption b{font-family:"Inter Tight",Inter,sans-serif;font-size:12pt;font-weight:800;line-height:1;letter-spacing:-.02em}.wstrip figcaption span{min-width:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.wstrip figcaption em{display:block;font-style:normal;font-weight:700;color:#1E1E24}
.wgrid{position:relative;margin-top:3.5mm}
.wax{position:relative;height:4.6mm;border-bottom:.3mm solid #1E1E24}.wax span{position:absolute;top:.6mm;transform:translateX(-50%);font-size:5.8pt;font-weight:600;color:#8a8a8a}
.wlines{position:absolute;inset:4.6mm 0 0 0;pointer-events:none}.wlines i{position:absolute;top:0;bottom:0;border-left:.12mm solid #EEEBE5}.wlines i.m{border-left-color:#E0DCD3}
.wbx{position:absolute;z-index:2;display:flex;gap:1mm;align-items:center;padding:.6mm;box-sizing:border-box;border-radius:1.6mm;background:color-mix(in srgb,var(--kc) 13%,#fff);overflow:hidden}
.wbx.mv{background:var(--kc);color:#fff}.wbx.mv b,.wbx.mv small{color:#fff!important}
.wbph{flex:none;width:var(--ph);height:var(--ph);border-radius:1.1mm}
.wbi{flex:none;width:4.6mm;height:4.6mm;border-radius:50%;background:rgba(255,255,255,.22);display:flex;align-items:center;justify-content:center;margin-left:.6mm}
.wbt{min-width:0;display:flex;flex-direction:column}
.wbx b{font-size:var(--fb,5.6pt);font-weight:700;line-height:1.08;color:color-mix(in srgb,var(--kc) 70%,#111);display:-webkit-box;-webkit-line-clamp:var(--cl,3);-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:normal;word-break:normal;hyphens:manual;line-height:1.1}
.wbx.nar{padding:.6mm .7mm}.wbx.nar b{font-size:calc(var(--fb,5.6pt) - .7pt);letter-spacing:-.02em}.wbx.nar small svg{display:none}
.wbx small{font-size:var(--fs,5pt);font-weight:600;color:var(--kc);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:.5mm;margin-top:.3mm}
.wr{position:relative;border-bottom:.2mm solid #E6E2DA}.wr.alt{background:rgba(246,243,234,.55)}
.wd{position:absolute;left:0;top:1.6mm;width:38mm;display:flex;gap:2mm;align-items:flex-start}
.wd b{font-family:"Inter Tight",Inter,sans-serif;font-size:15pt;font-weight:800;line-height:1;letter-spacing:-.03em}
.wd em{display:block;font-style:normal;font-weight:700;font-size:7pt}.wd small{display:block;font-size:6pt;color:#777;line-height:1.2;margin-top:.3mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:26mm}
.wb{position:absolute;border-radius:1.3mm;background:var(--bg);color:var(--fg);display:flex;align-items:center;gap:.9mm;padding:0 1mm;overflow:hidden}
.wb .wi{flex:none;display:flex}.wb.hp{padding:0 1mm 0 .4mm;gap:1.1mm}.wph{flex:none;border-radius:.9mm}.wb .wt small i{font-style:normal;display:inline-flex;vertical-align:-.3mm;margin-right:.5mm}.wb .wt{min-width:0;display:flex;flex-direction:column;line-height:1.1}
.wb.tl .wt b{font-size:5.6pt;line-height:1.08;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;text-overflow:clip}.wb .wt b{font-size:5.9pt;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wb .wt small{font-size:5.2pt;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wb.tr{background:${'#EB5A1E'};color:#fff}.wb.fl{background:${'#2F64E0'};color:#fff}.wb.wk{background:#C3EFD3;color:#166534}
.ssg{position:absolute;top:0;bottom:0;z-index:0;pointer-events:none}.ss{position:absolute;top:.4mm;margin-left:-1.4mm;z-index:1;color:#E0685A;display:flex;opacity:.85}
.wsv{position:absolute;left:0;top:0;width:297mm;overflow:visible;pointer-events:none}
.wbar{position:absolute;height:2.4mm;border-radius:1.2mm;display:flex;align-items:center;gap:.8mm;padding:0;color:#fff;overflow:hidden}
.wbar.big{height:4.6mm;border-radius:1.4mm;padding:0 1.2mm;font-style:normal}.wbar.big b{font-size:5.8pt;font-weight:700;white-space:nowrap}.wbar.big small{font-size:5.2pt;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wl{position:absolute;height:7.6mm;display:flex;gap:1.1mm;align-items:center;overflow:hidden}.wl b{overflow-wrap:anywhere}
.wlph{flex:none;width:var(--ph,7.4mm);height:var(--ph,7.4mm);border-radius:1.3mm}
.wli{flex:none;width:4.4mm;height:4.4mm;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff}
.wl>span{min-width:0;display:flex;flex-direction:column;line-height:1.1}
.wl b{font-size:var(--fb,5.7pt);font-weight:700;color:#1E1E24;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.wl small{font-size:var(--fs,5.1pt);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:.5mm;margin-top:.2mm}
.week.cont .wgrid{margin-top:5mm}
.wfree{position:absolute;top:2.4mm;font-size:6.8pt;color:#a0a0a0;font-style:italic;white-space:nowrap}
.wleg{display:flex;gap:4.5mm;margin-top:3mm;font-size:6.3pt;color:#555;align-items:center}.wleg i{display:inline-flex;align-items:center;justify-content:center;width:4.2mm;height:3.4mm;border-radius:.9mm;margin-right:1.4mm;vertical-align:-.8mm}.wleg .ssk{color:#E8590C;background:none}
/* story pages */
.ystory{background:#FBFAF7}
.ybg{position:absolute;inset:0;overflow:hidden;z-index:0}.ybg .mb{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.42;filter:saturate(.55) contrast(.95)}
.ybg::after{content:'';position:absolute;inset:0;background:radial-gradient(ellipse 60% 70% at 50% 58%,rgba(251,250,247,0) 0,rgba(251,250,247,.35) 100%)}
.ystory.hasbg .yhd{background:rgba(251,250,247,.9);border-radius:3mm;padding:3.4mm 4mm 3mm;margin:-3.4mm 0 0 -4mm;box-shadow:0 .6mm 3mm rgba(20,18,12,.08)}

.ysv{position:absolute;left:0;top:0;width:297mm;height:210mm;overflow:visible}
.yhd{position:absolute;z-index:3}
.yhd h2{font-size:30pt;line-height:.98;margin-top:2mm;letter-spacing:-.035em}.yhd h2 span{display:block;font-size:13pt;font-weight:300;letter-spacing:-.01em;color:#6b6b6b;margin-bottom:.6mm}
.ydek{font-family:"Instrument Serif",Georgia,serif;font-size:13.5pt;line-height:1.16;color:#2a2a2e;margin-top:2.6mm;letter-spacing:-.005em}
.yhd .meta{margin-top:2.4mm;display:flex;flex-wrap:wrap;gap:1mm 3.6mm;font-size:6.6pt;color:#666}.yhd .meta span{display:inline-flex;align-items:center;gap:1mm}.yhd .meta b{color:#1E1E24}
.ypart{position:absolute;z-index:0;font-family:"Instrument Serif",Georgia,serif;font-style:italic;font-size:30pt;line-height:1;color:#E7E1D6;white-space:nowrap}
.ymo{position:absolute;z-index:2;background:#fff;border-radius:2.4mm;box-shadow:0 .5mm 2.6mm rgba(20,18,12,.16);overflow:hidden}
.ymph{width:100%;border-radius:0}
.ynoph{display:flex;align-items:flex-end;padding:3mm;box-sizing:border-box;background:color-mix(in srgb,var(--mc) 16%,#F4F1EA)!important}.ynoph span{font:italic 400 13pt/1.05 'Instrument Serif',Georgia,serif;color:color-mix(in srgb,var(--mc) 70%,#1d1d1b);letter-spacing:-.01em}
.yno{position:absolute;left:1.6mm;top:1.6mm;min-width:4.6mm;height:4.6mm;padding:0 .9mm;border-radius:2.3mm;color:#fff;font-style:normal;font-size:6.6pt;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 .5mm #fff}
.ycap{display:flex;gap:1.8mm;align-items:flex-start;padding:1.5mm 2mm 0}
.ytm{font-family:"Inter Tight",Inter,sans-serif;font-weight:800;font-size:10pt;line-height:1;letter-spacing:-.03em;flex:none}
.ymo.big .ytm{font-size:13pt}
.ytx{min-width:0;display:flex;flex-direction:column;line-height:1.12}
.ytx b{font-size:6.8pt;font-weight:700;color:#1E1E24;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ymo.big .ytx b{font-size:8pt}
.ytx small{font-size:5.6pt;color:#777;margin-top:.4mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ytx small em{font-style:normal;font-weight:700;color:#1E1E24}
.ykids{position:absolute;left:0;right:0;bottom:auto;padding:4mm 2mm 1.4mm;margin-top:-9mm;font-size:5.4pt;font-weight:600;color:#fff;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.6));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tvcard{position:absolute;z-index:4;left:12mm;top:12mm;width:98mm;background:#FBFAF6;border-radius:3.2mm;padding:6mm 6mm 5mm;box-sizing:border-box;box-shadow:0 1mm 5mm rgba(20,18,12,.16)}
.tvcard .kick{font:600 6pt/1 'Inter Tight',Inter,sans-serif;letter-spacing:.22em;text-transform:uppercase}
.tvcard h2{margin:2.4mm 0 0;font:700 26pt/0.95 'Inter Tight',Inter,sans-serif;letter-spacing:-.03em}.tvcard h2 span{display:block;font:400 10pt/1.2 'Inter Tight',Inter,sans-serif;letter-spacing:0;color:#555;margin-bottom:1mm}
.tvcard .ydek{margin:3mm 0 0;font:400 10pt/1.3 'Instrument Serif',Georgia,serif;color:#333}
.tvlegs{margin-top:4.4mm;border-top:.25mm solid #E3DED4;padding-top:3.4mm}
.tvleg{display:flex;align-items:center;gap:2mm;margin:1.2mm 0}.tvap{width:22mm}.tvap.r{text-align:right}.tvap b{display:block;font:700 15pt/1 'Inter Tight',Inter,sans-serif;letter-spacing:-.02em}.tvap span{display:block;font:600 7.4pt/1.3 'Inter Tight',Inter,sans-serif;color:#2a2a2a;margin-top:.6mm}.tvap small{display:block;font:400 6pt/1.2 'Inter Tight',Inter,sans-serif;color:#8a857b}
.tvln{flex:1;display:flex;align-items:center;gap:1mm;color:#2E5BDB;position:relative}.tvln i{flex:1;border-top:.35mm dashed #2E5BDB}.tvln small{position:absolute;left:0;right:0;top:3.2mm;text-align:center;font:600 5.6pt/1 'Inter Tight',Inter,sans-serif;color:#2E5BDB;letter-spacing:.06em}
.tvchg{margin:2.2mm 0 2.2mm 24mm;font:italic 400 8.4pt/1.2 'Instrument Serif',Georgia,serif;color:#6b665d}
.tvfoot{display:flex;align-items:baseline;gap:1.6mm;margin-top:3.4mm;padding-top:2.6mm;border-top:.25mm solid #E3DED4;font:400 6.6pt/1 'Inter Tight',Inter,sans-serif;color:#666}.tvfoot b{margin-left:auto;font:700 9pt/1 'Inter Tight',Inter,sans-serif;color:#151515}
.tvph{position:relative;margin-top:4.4mm}.tvph .tvimg{height:58mm;border-radius:2.6mm;background-size:cover;background-position:center}
.tvcap{position:absolute;left:3mm;bottom:2.6mm;color:#fff;font:700 13pt/1 'Inter Tight',Inter,sans-serif;text-shadow:0 .4mm 2mm rgba(0,0,0,.45)}.tvcap small{display:block;font:600 5.6pt/1 'Inter Tight',Inter,sans-serif;letter-spacing:.2em;text-transform:uppercase;margin-bottom:1mm}
.ymv{position:absolute;z-index:2;display:flex;gap:2mm;align-items:center;background:var(--mc);color:#fff;border-radius:2.4mm;padding:1.6mm 2.4mm;box-shadow:0 .5mm 2.4mm rgba(20,18,12,.18)}
.ymvi{flex:none;display:flex}.ymv span{display:flex;flex-direction:column;line-height:1.15;min-width:0}.ymv small{font-size:5.6pt;opacity:.85}.ymv b{font-size:8pt;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ymv em{font-style:normal;font-size:5.6pt;opacity:.9}
.yho{position:absolute;z-index:2;display:flex;gap:1.4mm;align-items:center;background:#fff;border-radius:5mm;padding:1mm 2.4mm 1mm 1mm;box-shadow:0 .4mm 1.8mm rgba(20,18,12,.14)}
.yhi{flex:none;width:6mm;height:6mm;border-radius:50%;background:#6D28D9;color:#fff;display:flex;align-items:center;justify-content:center}.yho span{display:flex;flex-direction:column;line-height:1.12;min-width:0}.yho b{font-size:6pt;font-weight:700;color:#6D28D9;white-space:nowrap}.yho small{font-size:5.4pt;color:#777;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ypill{position:absolute;z-index:1;height:4.8mm;display:flex;align-items:center;gap:.8mm;padding:0 1.6mm;background:#fff;border-radius:2.4mm;box-shadow:0 .3mm 1.2mm rgba(20,18,12,.14);font-size:5.6pt;white-space:nowrap;overflow:hidden}
.ypill b{font-weight:600;color:#33333a}.ypill em{font-style:normal;font-weight:700;color:#1E1E24;margin-left:.4mm}.yic{display:flex}
.yln{font-style:normal;font-size:5.2pt;font-weight:800;padding:.2mm .9mm;border-radius:.9mm}
/* chapters */
.chh{position:absolute;left:11mm;top:11mm;width:190mm}.chh .kick{font-size:6pt;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:#888}
.chh h2{font-size:30pt;line-height:1;letter-spacing:-.035em;margin:1.6mm 0 0}.chh p{font-family:"Instrument Serif",Georgia,serif;font-size:11pt;line-height:1.25;color:#444;margin:2mm 0 0;max-width:180mm}
.chs{position:absolute;border-radius:2.6mm;overflow:hidden;background:var(--cc);color:#fff}.chsph{width:100%;display:block}
.chsb{padding:2.6mm 2.2mm;position:relative}.chsb i{display:block;font-style:normal;font-family:"Inter Tight",Inter,sans-serif;font-weight:200;font-size:26pt;line-height:.9;opacity:.45;letter-spacing:-.04em}
.chsb b{display:block;font-size:9.4pt;font-weight:800;line-height:1.05;margin-top:2mm;letter-spacing:-.01em}.chsb small{display:block;font-size:6pt;opacity:.85;margin-top:.8mm}
.chsb ul{list-style:none;margin:3mm 0 0;padding:0;border-top:.25mm solid rgba(255,255,255,.4)}.chsb li{font-family:"Instrument Serif",Georgia,serif;font-size:7.6pt;line-height:1.15;padding:1.3mm 0;border-bottom:.25mm solid rgba(255,255,255,.25)}
.chleg{position:absolute;z-index:3;width:6.4mm;height:6.4mm;margin:-3.2mm 0 0 -3.2mm;border-radius:50%;background:#fff;color:#1E1E24;display:flex;align-items:center;justify-content:center;box-shadow:0 .4mm 1.6mm rgba(0,0,0,.25)}
.chbk{position:absolute;left:0;top:0;bottom:0;width:96mm;background:#1E1E24;color:#fff}.chh.inv{width:76mm;left:10mm;top:14mm}.chh.inv .kick{color:rgba(255,255,255,.6)}.chh.inv h2{font-size:34pt}.chh.inv p{color:rgba(255,255,255,.8);font-size:11pt}
.chst{position:absolute;left:10mm;bottom:20mm;display:flex;gap:7mm}.chst span{font-size:6.4pt;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.6)}.chst b{display:block;font-size:24pt;font-weight:800;color:#fff;letter-spacing:-.03em}
.chrs{position:absolute;left:104mm;right:11mm;top:0;bottom:0}.chr{position:absolute;left:0;right:0;display:flex;align-items:center;gap:3mm;border-bottom:.25mm solid #E6E2DA}
.chr>i{flex:none;width:11mm;font-style:normal;font-family:"Inter Tight",Inter,sans-serif;font-weight:800;font-size:17pt;color:var(--cc);letter-spacing:-.04em}
.chrph{flex:none;width:27mm;height:calc(100% - 2.6mm);border-radius:1.8mm}.chrt{flex:1;min-width:0}.chrt b{display:block;font-size:10pt;font-weight:800;color:var(--cc);letter-spacing:-.01em}
.chrt small{display:block;font-size:6pt;color:#777;margin-top:.4mm}.chrt span{display:block;font-family:"Instrument Serif",Georgia,serif;font-size:8pt;color:#333;margin-top:.6mm}
.chrl{flex:none;width:28mm;font-style:normal;font-size:6pt;color:#666;display:flex;align-items:center;gap:1mm}.chrd{flex:none;width:17mm;text-align:right;font-size:6pt;font-weight:700;color:#999;letter-spacing:.06em}
.chcl{position:absolute;left:11mm;top:96mm;width:84mm;display:flex;flex-direction:column;gap:2.6mm}.chcl span{display:flex;align-items:baseline;gap:2mm;font-size:8pt;font-weight:700;color:#1E1E24}
.chcl i{font-style:normal;color:var(--cc);font-weight:800;width:6mm}.chcl small{margin-left:auto;font-size:6pt;color:#999;font-weight:500}.chC .chh{width:84mm}.chC .chh h2{font-size:28pt}.chC .chh p{font-size:10pt}
.cht{position:absolute;border-radius:2.6mm;overflow:hidden;background:var(--cc)}.chtph{position:absolute;inset:0 0 13mm 0}
.chtb{position:absolute;left:0;right:0;bottom:0;height:13mm;background:var(--cc);color:#fff;display:flex;align-items:center;gap:2mm;padding:0 2.4mm}
.chtb i{font-style:normal;font-family:"Inter Tight",Inter,sans-serif;font-weight:200;font-size:18pt;opacity:.55;letter-spacing:-.04em}.chtb b{display:block;font-size:9pt;font-weight:800;line-height:1.05}.chtb small{display:block;font-size:5.8pt;opacity:.85;margin-top:.5mm}
.chtl{position:absolute;left:2mm;top:2mm;font-style:normal;background:rgba(255,255,255,.94);color:#1E1E24;border-radius:3mm;padding:.6mm 1.8mm .6mm 1.2mm;font-size:5.8pt;font-weight:700;display:flex;align-items:center;gap:1mm}
.chti{position:absolute;left:0;right:0;bottom:13mm;padding:6mm 2.4mm 1.6mm;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.55));color:#fff;font-family:"Instrument Serif",Georgia,serif;font-size:7.6pt;line-height:1.15}
.ych{position:absolute;z-index:2;background:#fff;border-radius:2.6mm;overflow:hidden;box-shadow:0 .6mm 3mm rgba(20,18,12,.18)}
.ychph{width:100%}.ychno{position:absolute;left:2mm;top:1.6mm;font-style:normal;font-family:"Inter Tight",Inter,sans-serif;font-weight:800;font-size:18pt;color:#fff;letter-spacing:-.04em;text-shadow:0 .4mm 2mm rgba(0,0,0,.35)}
.ychc{padding:1.4mm 2.2mm;line-height:1.15}.ychc b{display:block;font-size:8.4pt;font-weight:800;color:var(--cc);letter-spacing:-.01em}.ychc small{display:block;font-size:5.6pt;color:#777;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ychc span{display:block;font-family:"Instrument Serif",Georgia,serif;font-size:7.6pt;color:#333;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:.3mm}
/* weeks */
.ywk{position:absolute;z-index:2;background:#fff;border-radius:2.6mm;overflow:hidden;box-shadow:0 .6mm 3mm rgba(20,18,12,.18)}
.ywkph{width:100%}.ywkc{display:flex;gap:2mm;padding:1.5mm 2.2mm;align-items:flex-start}
.ywkc b{font-family:"Inter Tight",Inter,sans-serif;font-weight:800;font-size:17pt;line-height:.9;letter-spacing:-.04em;flex:none}
.ywkc span{min-width:0;display:flex;flex-direction:column;line-height:1.14}.ywkc em{font-style:normal;font-weight:700;font-size:6.8pt;color:#1E1E24}.ywkc small{font-size:5.5pt;color:#777;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ywkc i{font-style:normal;font-family:"Instrument Serif",Georgia,serif;font-size:7.4pt;color:#333;line-height:1.1;margin-top:.4mm;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
/* city opener */
.yopen2{background:var(--cc);color:#fff}
.yo2ph{position:absolute;right:0;top:0;width:176mm;height:210mm;border-radius:0}
.yo2bk{position:absolute;left:0;top:0;width:121mm;height:210mm;background:var(--cc);padding:12mm 12mm 0 14mm;box-sizing:border-box}
.yo2bk .yopno{position:static;color:rgba(255,255,255,.28);font-family:"Inter Tight",Inter,sans-serif;font-weight:200;font-size:84pt;line-height:.9;letter-spacing:-.06em;text-shadow:none}
.yo2bk .kick{margin-top:6mm;color:rgba(255,255,255,.8)}
.yo2bk h2{font-size:40pt;line-height:.95;margin:2.4mm 0 0;letter-spacing:-.04em;font-weight:800}
.yo2bk .ydek{color:#fff;font-size:12pt;line-height:1.25;margin-top:4mm}
.yo2bk .yopm{color:rgba(255,255,255,.78);font-size:7pt}
.yo2bk .yopd{position:static;width:auto;margin-top:6mm;border-left:.5mm solid rgba(255,255,255,.5)}
.yo2bk .yopd li b{color:#fff}
.yo2row{position:absolute;left:96mm;bottom:16mm;display:flex;gap:4mm;align-items:flex-end}
.yrow{margin:0;width:44mm;background:#fff;border-radius:2.6mm;padding:1.2mm;box-sizing:border-box;box-shadow:0 1.2mm 5mm rgba(0,0,0,.28);color:#1E1E24}
.yrow.r0{transform:translateY(-6mm) rotate(-1.6deg)}.yrow.r1{transform:rotate(1.2deg)}.yrow.r2{transform:translateY(-9mm) rotate(-.8deg)}.yrow.r3{transform:translateY(-2mm) rotate(1.8deg)}
.yrph{height:32mm;border-radius:1.8mm}
.yrow figcaption{display:flex;gap:1.6mm;align-items:center;padding:1.6mm .6mm .4mm}
.yrow i{flex:none;width:5mm;height:5mm;border-radius:50%;color:#fff;font-style:normal;font-weight:800;font-size:7pt;display:flex;align-items:center;justify-content:center}
.yrow b{display:block;font-size:7pt;line-height:1.15;font-weight:700;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.yrow small{display:block;font-size:5.8pt;color:#888;margin-top:.3mm}
.yopen{color:#fff;background:#111}
.yopph{position:absolute;inset:0;border-radius:0}
.yopsh{position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,10,14,.82) 0%,rgba(10,10,14,.55) 38%,rgba(10,10,14,.05) 70%),linear-gradient(0deg,rgba(10,10,14,.5),rgba(10,10,14,0) 40%)}
.yopno{position:absolute;left:12mm;top:4mm;font-family:"Inter Tight",Inter,sans-serif;font-weight:200;font-size:96pt;line-height:1;letter-spacing:-.06em;color:var(--cc);text-shadow:0 1mm 6mm rgba(0,0,0,.25)}
.yopt{position:absolute;left:14mm;top:52mm;width:122mm}
.yopt h2{font-size:52pt;line-height:.92;letter-spacing:-.045em;margin-top:2mm;color:#fff}
.yopt .ydek{color:#F1EEE8;font-size:17pt;line-height:1.14;margin-top:4mm}
.yopm{font-size:7.2pt;color:#d5d1ca;margin-top:3.4mm}
.yopd{position:absolute;left:14mm;bottom:18mm;width:150mm;list-style:none;margin:0;padding:0 0 0 4mm;border-left:.5mm solid var(--cc)}
.yopd li{display:flex;gap:2.6mm;align-items:baseline;margin:1.6mm 0;line-height:1.15}.yopd b{font-family:"Inter Tight",Inter,sans-serif;font-weight:800;font-size:10pt;color:var(--cc);flex:none}
.yopd span{font-size:6.6pt;color:#ece8e1}.yopd em{font-style:normal;font-weight:700;color:#fff;margin-right:1.6mm}
.yins{position:absolute;margin:0;border-radius:2.4mm;overflow:hidden;box-shadow:0 1mm 5mm rgba(0,0,0,.4);border:1mm solid #fff}
.yinph{width:100%;height:100%;border-radius:0}
.yins.y0{right:16mm;bottom:22mm;width:62mm;height:44mm;transform:rotate(-2.2deg)}
.yins.y1{right:70mm;bottom:12mm;width:44mm;height:32mm;transform:rotate(1.8deg)}
.yins.y2{right:12mm;bottom:70mm;width:38mm;height:28mm;transform:rotate(2.6deg)}
/* city opener */
.city{display:grid;grid-template-columns:112mm 1fr}
.cpanel{background:var(--cc);color:#fff;padding:14mm 12mm 16mm 14mm;display:flex;flex-direction:column}
.cno{font-family:"Inter Tight",Inter,sans-serif;font-weight:300;font-size:60pt;letter-spacing:-.05em;line-height:.85;opacity:.55;margin-bottom:4mm}
.cn{font-size:40pt;font-weight:800;margin-top:2mm}.cl{font-size:11pt;margin:3mm 0 0;opacity:.9}
.stay{margin-top:6mm;padding-top:3.5mm;border-top:.3mm solid rgba(255,255,255,.6)}.stay small{display:block;font-size:6pt;letter-spacing:.16em;text-transform:uppercase;opacity:.75}.stay b{font-size:9.5pt;font-weight:600}
.cdays{list-style:none;margin:auto 0 0;padding:0}
.cdays li{display:grid;grid-template-columns:11mm 19mm 1fr;gap:2.6mm;align-items:center;padding:1.4mm 0;border-top:.2mm solid rgba(255,255,255,.35);font-size:6.8pt;line-height:1.3}
.cdph{width:11mm;height:8.5mm;border-radius:1.2mm}.cdays b{font-weight:700}.cdays em{font-style:normal;opacity:.75}
.cright{display:grid;grid-template-rows:1fr 44mm;gap:3mm;padding:10mm 10mm 0 10mm;background:#fff}
.chl{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;padding:0 0 12mm}
.chl figure{display:flex;flex-direction:column;min-height:0}.hph{flex:1;border-radius:2mm}.chl figcaption{font-size:6.2pt;color:#555;margin-top:1.2mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chl figcaption b{color:var(--cc);font-weight:700}.chl figcaption em{font-style:normal;color:#aaa}
.foot.inv{color:rgba(255,255,255,.75);right:auto;width:84mm}
/* day: the list on the left, the map on the right */
.day{display:grid;grid-template-columns:91.8mm 205.2mm}
.zoomw{position:absolute;border-radius:3mm;overflow:hidden;box-shadow:0 .8mm 3.6mm rgba(16,24,40,.28);border:.9mm solid #fff}.zoomw .attr{display:none}.zoomw.zs{border:.7mm solid #fff;box-shadow:0 0 0 .45mm var(--zc),0 .8mm 3.6mm rgba(16,24,40,.24)}.zoomw.zs .zx{background:var(--zc);color:#fff}
.zx{position:absolute;right:1.6mm;top:1.4mm;font-size:6pt;font-weight:800;color:#1E1E24;background:rgba(255,255,255,.9);border-radius:1.4mm;padding:.2mm 1.2mm}
.tear.sm{width:6.2mm;height:6.2mm;margin:-7.9mm 0 0 -3.1mm;border-width:.55mm}.tear.sm i{font-size:7.4pt}
.hei{font-style:normal;width:4.4mm;height:4.4mm;border-radius:50%;color:#fff;display:inline-flex;align-items:center;justify-content:center;flex:none}
.scard.l3 b{-webkit-line-clamp:3}
.scard{position:absolute;background:#fff;border-radius:2.6mm;padding:1.1mm;box-shadow:0 .6mm 2.6mm rgba(16,24,40,.18);display:flex;flex-direction:column;box-sizing:border-box}
.scph{width:100%;border-radius:1.8mm;flex:none}
.scno{position:absolute;left:2mm;top:2mm;width:6.4mm;height:6.4mm;border-radius:50%;border:.55mm solid #fff;color:#fff;font-style:normal;font-weight:800;font-size:8pt;display:flex;align-items:center;justify-content:center;box-shadow:0 .3mm 1.2mm rgba(0,0,0,.25)}
.scard b{font-size:7pt;font-weight:700;line-height:1.16;margin-top:1mm;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;letter-spacing:-.01em}.scard b svg{color:#16A34A;vertical-align:-.2mm}
.scard small{display:flex;justify-content:space-between;gap:1mm;font-size:6.2pt;color:#6b6b6b;margin-top:auto;white-space:nowrap}.scard small span{overflow:hidden;text-overflow:ellipsis}.scard small em{font-style:normal;font-weight:700;color:#1E1E24}
.hopc{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:.2mm;background:#fff;border-radius:2mm;padding:.9mm .6mm .7mm;min-width:7mm;box-shadow:0 .3mm 1.4mm rgba(16,24,40,.16)}
.hopc .hr{font-style:normal;background:var(--cc);color:var(--ct);border-radius:1mm;font-size:6pt;font-weight:800;padding:0 1mm;line-height:1.5}.hopc .hi2{font-style:normal;color:var(--cc);display:flex}
.hopc b{font-size:8pt;font-weight:800;line-height:1;color:#1E1E24}.hopc small{font-size:5pt;color:#8a8a8a;line-height:1}
.rbn{font-style:normal;font-size:6.2pt;font-weight:700;color:#8a8a8a;margin-right:.4mm}
.hedge{position:absolute;height:5.9mm;display:flex;align-items:center;gap:1mm;padding:0 1.8mm 0 1.4mm;background:#fff;border-radius:3mm;box-shadow:0 .5mm 2.4mm rgba(16,24,40,.16);font-size:6.8pt;font-weight:700;color:#1E1E24;white-space:nowrap;box-sizing:border-box}
.dayA{display:grid;grid-template-columns:91.8mm 1fr 1fr;column-gap:0}
.dayA .dcol{padding:11mm 5mm 13mm 3mm;display:flex;flex-direction:column;min-height:0}.dayA .dcol+.dcol{padding-left:5mm;padding-right:12mm;border-left:.25mm solid #ECE8E0}
.dhero{flex:1;min-height:0;margin:5mm 0 0;display:flex;flex-direction:column}.dhero .dhph{flex:1;min-height:0;border-radius:2.6mm}.dhero figcaption{font-size:6.4pt;color:#8a8a8a;margin-top:1.2mm}
.daymap>.mf{position:absolute;inset:0}
.hchain{margin-top:3.4mm;padding-top:2.6mm;border-top:.25mm solid #ECE8E0;display:flex;flex-wrap:wrap;align-items:center;row-gap:1.8mm;column-gap:.6mm;font-size:6.6pt;line-height:1.1}
.hclue{display:inline-flex;align-items:center;gap:1.1mm;white-space:nowrap}.hclue b{flex:none;width:4.4mm;height:4.4mm;border-radius:50%;color:#fff;font-size:6.2pt;font-weight:800;display:flex;align-items:center;justify-content:center}
.hclue b.hb{background:#6D28D9}.hclue b.mvb{background:#E8590C}.hclue span{font-weight:650;color:#1E1E24}.hclue small{font-weight:700;color:#8a857b;margin-left:1mm;font-size:6pt}
.hstep{display:inline-flex;align-items:center;gap:.4mm;color:#9a948a;margin:0 .8mm}.hstep i{font-style:normal;font-size:7pt}
.tear i{position:relative}.tear.start i::after,.tear.end i::after{position:absolute;left:50%;top:-7.4mm;transform:translateX(-50%);background:#1E1E24;color:#fff;font-size:5.4pt;font-weight:800;letter-spacing:.14em;text-transform:uppercase;padding:.7mm 1.6mm;border-radius:1.4mm;white-space:nowrap}
.hflag{position:absolute;z-index:8;transform:translate(-50%,-100%);background:#1E1E24;color:#fff;font-size:5.4pt;font-weight:800;letter-spacing:.14em;text-transform:uppercase;padding:.7mm 1.6mm;border-radius:1.4mm;white-space:nowrap}.tear.start,.tear.end{z-index:8}.tear.start i::after{content:'Inicio'}.tear.end i::after{content:'Final'}.tear.start.re i::after{content:'Sigue aquí'}.tear.end.re i::after{content:'Sigue en el otro mapa'}
.dmh{position:absolute;z-index:6;background:#fff;border-radius:3.2mm;padding:5mm 6mm 4mm;box-sizing:border-box;box-shadow:0 1mm 5mm rgba(16,24,40,.2)}
.dmh .kick{font-size:6.2pt;font-weight:700;letter-spacing:.2em;text-transform:uppercase}
.dmh h2{margin:1.6mm 0 0;font-size:28pt;font-weight:800;letter-spacing:-.035em;line-height:.95}.dmh h2 span{display:block;font-size:10pt;font-weight:400;letter-spacing:0;color:#555;margin-bottom:1mm}
.dmh p{margin:2.6mm 0 0;font-family:"Instrument Serif",Georgia,serif;font-size:10.6pt;line-height:1.24;color:#2a2a2a}
.dmh .meta{margin-top:2.6mm;display:flex;flex-wrap:wrap;gap:1mm 3.6mm;font-size:6.6pt;color:#666}.dmh .meta svg{vertical-align:-.4mm;margin-right:.8mm;color:#E8590C}
.dmlz{margin-top:2.4mm;padding-top:2mm;border-top:.25mm solid #ECE8E0;font-size:6.2pt;line-height:1.35;color:#555}.dmlz b{color:#1E1E24;margin-right:1mm}
.dmh .dmpn{position:absolute;right:4mm;top:4mm;font-size:6pt;color:#aaa;letter-spacing:.1em}
.stt{font-style:normal;font-weight:800;margin-right:.3mm}
.dmt{position:absolute;display:flex;align-items:center;gap:3mm;background:#fff;border-radius:3mm;padding:2.4mm 4.5mm 2.4mm 3.5mm;box-shadow:0 .6mm 3mm rgba(16,24,40,.2);width:97mm;height:22.6mm;box-sizing:border-box}
.dmt b{font-size:30pt;font-weight:800;letter-spacing:-.04em;line-height:1}.dmt span{display:flex;flex-direction:column;gap:.8mm}.dmt small{font-size:6.4pt;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#8a8a8a}.dmt em{font-style:normal;font-size:12pt;font-weight:600;letter-spacing:-.01em}
.dmt .dmpn{margin-left:auto;align-self:flex-end;font-size:6pt;color:#a0a0a0;letter-spacing:.1em}
.dl{padding:11mm 6mm 13mm 12mm;display:flex;flex-direction:column;min-height:0}
.day h2{font-size:24pt;margin-top:2mm}.day h2 span{display:block;font-weight:300;font-size:13pt;letter-spacing:-.01em;color:#8a8a8a;margin-bottom:.6mm}
.meta{display:flex;flex-wrap:wrap;gap:1mm 3.5mm;margin-top:2.6mm;font-size:6.8pt;color:#666}.meta span{display:inline-flex;align-items:center;gap:.8mm}.meta svg{color:#E8590C}
.spend{margin-top:3mm;padding-top:2.6mm;border-top:.25mm solid #1E1E24}
.sp1{display:flex;justify-content:space-between;align-items:baseline}.sp1 small{font-size:5.8pt;letter-spacing:.16em;text-transform:uppercase;color:#777;font-weight:700}
.sp1 b{font-family:"Inter Tight",Inter,sans-serif;font-size:15pt;font-weight:700;letter-spacing:-.025em;font-feature-settings:"tnum" 1}.sp1 b i{font-style:normal;font-size:7pt;font-weight:600;color:#888;margin-left:1mm;letter-spacing:.04em}
.sp2{display:flex;flex-wrap:wrap;gap:.6mm 4mm;margin-top:1.2mm;font-size:6.2pt;font-weight:600;color:#444}.sp2 em{font-style:normal;font-weight:500;color:#8a8a8a;margin-right:1mm}.sp2 .fd{flex-basis:100%;color:#8a8a8a}.sp2 .est{color:#8a8a8a}.sp2 .fd svg{color:#BE185D;vertical-align:-.3mm;margin-right:.8mm}
.dr{position:relative;overflow:hidden}
.day .foot{left:12mm;right:auto;width:74mm;bottom:5mm}
.arrive{position:absolute;right:6mm;bottom:8mm;width:72mm;background:#fff;border-radius:3mm;padding:1.4mm;box-shadow:0 .7mm 3.2mm rgba(16,24,40,.22)}
.arph{height:44mm;border-radius:2mm}.arrive span{display:block;padding:1.6mm 1mm .4mm}.arrive small{display:block;font-size:6pt;letter-spacing:.14em;text-transform:uppercase;color:#888}.arrive b{font-family:"Inter Tight",Inter,sans-serif;font-size:16pt;font-weight:800;letter-spacing:-.02em}
.dgal{position:absolute;inset:10mm 10mm 14mm 4mm;display:grid;gap:4mm}.dgal.n2{grid-template-rows:1fr 1fr}.dgal.n3{grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr}.dgal.n3 figure:first-child{grid-column:1/3}
.dgal figure{display:flex;flex-direction:column;min-height:0}.dgph{flex:1}.dgal figcaption{font-size:7pt;color:#555;margin-top:1.4mm}.dgal figcaption b{color:#1E1E24}
.dgone{position:absolute;inset:10mm 10mm 14mm 4mm}
/* the day's list: a rail down the page that is the day's route, the same pins and the same lines as its map */
.list{margin-top:4mm;flex:1;min-height:0;position:relative;overflow:hidden;--tc:9.6mm;--sp:6.4mm;--ph:13mm;--rh:10.2mm;--hh:11.8mm;--mw:19mm;--ms:.905}
.lcap{display:grid;grid-template-columns:var(--tc) 1fr auto;gap:0 2mm;font-size:5.2pt;letter-spacing:.16em;text-transform:uppercase;color:#a6a6a6;font-weight:700;padding-bottom:1.2mm;margin-bottom:1mm;border-bottom:.25mm solid #1E1E24}
.lcap span:nth-child(2){grid-column:3}
.sr,.hr{display:grid;grid-template-columns:var(--tc) var(--sp) var(--ph) 1fr minmax(10mm,auto);gap:0 2mm;align-items:center;position:relative}
.sr{min-height:var(--rh)}
.hr{min-height:var(--hh);grid-template-columns:var(--tc) var(--sp) var(--mw) 1fr minmax(10mm,auto)}
.hr.near,.hr.free{min-height:5mm;grid-template-columns:var(--tc) var(--sp) 1fr}
.sp{align-self:stretch;display:flex;justify-content:center;align-items:center;position:relative}
.st{font-size:7.6pt;font-weight:700;white-space:nowrap;letter-spacing:-.01em}
.spin{width:5.6mm;height:5.6mm;background:var(--pc);border:.5mm solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 .35mm 1.1mm rgba(16,24,40,.3);display:flex;align-items:center;justify-content:center;flex:none}
.spin i{transform:rotate(45deg);font-style:normal;font-weight:800;font-size:7pt;color:#fff;line-height:1}
.spin.hot,.spin.ic{transform:none;border-radius:50%;background:${KIND.stay.fg};color:#fff;width:5.8mm;height:5.8mm}
.spin.ic{background:var(--pc)}
.spin.loose{background:#fff;box-shadow:0 0 0 .3mm #bbb;transform:none;border-radius:50%;width:3.6mm;height:3.6mm}.spin.loose i{color:#999;transform:none}
.sr.loose{min-height:7mm}.sr.loose .sph{height:0}.sr.loose .sb b{font-weight:600;font-size:7.4pt}.sr.loose .st{font-weight:500;color:#777}
.sph{width:var(--ph);height:calc(var(--ph)*.74);position:relative}
.srph{position:absolute;inset:0;border-radius:1.6mm;box-shadow:0 .25mm .9mm rgba(16,24,40,.18)}
.sb{min-width:0}
.sb b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:8.1pt;font-weight:650;line-height:1.18;letter-spacing:-.012em}
.sb small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:6.2pt;color:#808080;line-height:1.3;margin-top:.3mm}
.sb small svg{color:#16A34A;vertical-align:-.25mm;margin-right:.6mm}
.spr{font-size:7.4pt;font-weight:600;text-align:right;white-space:nowrap;letter-spacing:-.01em;font-feature-settings:"tnum" 1}
.spr em{font-style:normal;font-size:6.2pt;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#15803D}
.spr.food{color:#a0a0a0;font-weight:500}.spr.food svg{color:#BE185D;vertical-align:-.3mm;margin-right:.7mm}
.sr.hot .sb b{color:#6D28D9;font-weight:600;font-size:7.6pt}.sr.hot .st{color:#6D28D9}
.sr.mv .sb b{font-weight:700}
.sr.hot .sph:empty,.sr.mv .sph:empty{height:2mm}
/* the rail between stops */
.spine{position:absolute;top:-.8mm;bottom:-.8mm;left:50%;width:2mm;margin-left:-1mm;display:flex;flex-direction:column;align-items:center;gap:.5mm}
.sg{flex:var(--f) 1 0;width:1.5mm;min-height:1.6mm;display:block}
.sg.r{background:var(--lc);border-radius:.8mm;box-shadow:0 0 0 .38mm #fff,0 .3mm .8mm rgba(16,24,40,.25)}
.sg.w{width:1.4mm;background:radial-gradient(circle,#3F4B5B .42mm,transparent .5mm) center top/1.4mm 1.45mm repeat-y}
.sg.c{width:1.3mm;background:var(--lc);border-radius:.7mm;box-shadow:0 0 0 .38mm #fff}
.sg.p{width:1.7mm;background:#16A34A;border-radius:.9mm;opacity:.88;box-shadow:0 0 0 .38mm #fff}
.sg.f{width:.5mm;background:repeating-linear-gradient(to bottom,#CFC8BC 0 1mm,transparent 1mm 2mm)}
.hmap{width:var(--mw);height:calc(var(--mw)*.552);position:relative;border-radius:1.6mm;overflow:hidden;box-shadow:0 .25mm .9mm rgba(16,24,40,.2);background:#F6F3EA}
.hmap .mf.mini{position:absolute;left:0;top:0;transform:scale(var(--ms));transform-origin:0 0}
.hmap .mf .attr{display:none}
.mpin{position:absolute;width:3.3mm;height:3.3mm;margin:-1.65mm 0 0 -1.65mm;border-radius:50%;background:var(--pc);color:#fff;font-size:5pt;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 .35mm #fff}
.mpin.hot{background:${KIND.stay.fg}}
.hx{min-width:0;font-size:6.2pt;color:#6b6b6b;line-height:1.3}
.hx .hk{display:flex;align-items:center;gap:1mm;color:var(--ic)}
.hx .hk b{font-weight:700;color:#1E1E24;font-size:6.8pt}
.hx small{display:block;font-size:6.2pt;color:#6b6b6b;margin-top:.3mm}
.hls{display:inline-flex;gap:.6mm}
.hl{font-style:normal;font-weight:800;font-size:5.6pt;border-radius:.9mm;padding:0 .9mm;line-height:1.55}
.hpr{font-size:6.4pt;color:#8a8a8a;font-weight:600;white-space:nowrap;text-align:right;font-feature-settings:"tnum" 1}
.hr.near .hx{color:#a0a0a0;font-size:5.8pt}
.hr.free .hx{font-style:italic;color:#9a9a9a;font-size:6.4pt}
.list.roomy{--rh:11.6mm;--hh:13.6mm;--ph:14.4mm;--mw:21mm;--ms:1}
.list.roomy .sb b{font-size:8.8pt}.list.roomy .sb small{font-size:6.6pt}.list.roomy .st{font-size:8.2pt}
.list.tight{--rh:9.2mm;--hh:10.6mm;--ph:11.6mm;--mw:17.2mm;--ms:.819}
.list.tight .sb small{-webkit-line-clamp:1}
.dayA .dcol .list{margin-top:0}.dayA .lcap{grid-template-columns:1fr auto;font-size:6pt}
`;

// every map's base drawn to a picture before the document is built (the tiles come from the network; at most 25 seconds, after
// which a map not drawn yet prints on the plain land colour)
async function pdfBases(){const V=[...PDFM.want.values()],t0=Date.now();
  for(const o of V){if(Date.now()-t0>25000)break;const v=pdfView(o);if(PDFM.url.has(v.key))continue;try{const cv=await pdfBase(v,2.2);PDFM.url.set(v.key,cv.toDataURL('image/jpeg',.86))}catch(e){}}}

// ---------- the Export PDF button: fetch what the document needs, build it, wait for its photos and fonts, then print it ----------
// On a computer it prints from a hidden frame; on a phone or tablet, where a frame would print the app instead, from a new tab
// (opened at once, while the tap still counts, and filled when the document is ready).
async function itinPdfExport(){const touch=matchMedia('(pointer:coarse)').matches;let w=touch?window.open('','_blank'):null,f=null;
  if(w)w.document.write('<p style="font:15px system-ui;padding:24px">Preparing the PDF…</p>');
  toast('Preparing the PDF…');
  try{if(typeof GD==='undefined'||!GD){gdLoad();for(let k=0;k<40&&!GD;k++)await new Promise(r=>setTimeout(r,150))}}catch(e){}
  let keep=null,mx=null;try{if(typeof METRO==='undefined'||!METRO||!METRO.cities)mx=await (await fetch('data/metro.json?v='+DATAV)).json()}catch(e){}
  try{if(typeof MX==='undefined'||!MX)mxLoad();for(let k=0;k<30&&!MX;k++)await new Promise(r=>setTimeout(r,150))}catch(e){}
  await Promise.race([pdfThumbs(),new Promise(r=>setTimeout(r,6000))]);
  if(mx){keep=METRO;METRO=mx}try{await pdfRoutes()}finally{if(mx)METRO=keep}
  // the map's metro lines, for the day plans, without touching the live map's own copy
  if(mx){keep=METRO;METRO=mx}let html;try{PDFM.want.clear();itinPdfHTML();await pdfBases();html=itinPdfHTML()}finally{if(mx)METRO=keep}
  if(!w){f=document.createElement('iframe');f.setAttribute('aria-hidden','true');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0';document.body.appendChild(f);w=f.contentWindow}
  w.document.open();w.document.write(html);w.document.close();
  // the photos are backgrounds, not images: load each one first (at most 10 seconds in all) so the print waits for them
  const urls=[...new Set([...html.matchAll(/url\('([^']+)'\)/g)].map(m=>m[1].replace(/&amp;/g,'&').replace(/&#39;/g,"'")))];
  const imgs=urls.map(u=>new Promise(r=>{const im=new w.Image();im.onload=im.onerror=()=>r();im.src=u}));
  const fonts=w.document.fonts&&w.document.fonts.ready?w.document.fonts.ready:Promise.resolve();
  await Promise.race([Promise.all([...imgs,fonts]),new Promise(r=>setTimeout(r,10000))]);
  setTimeout(()=>{try{w.focus();w.print()}catch(e){toast('Could not open printing')}if(f)setTimeout(()=>f.remove(),60000)},300)}
Object.assign(ACT,{pdf:()=>{itinPdfExport()}});

