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
const pdfDate=(d,o)=>fmtDay(d,o||{weekday:'long',day:'numeric',month:'long'});
const pdfShort=c=>c?String(c.name).split(' · ')[0]:'';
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
function pdfCityPhoto(c){if(!c)return '';if(c.travel){const j=T.cities.indexOf(c);c=T.cities.slice(j+1).find(x=>!x.travel&&!x.open)||T.cities.slice(0,j).reverse().find(x=>!x.travel&&!x.open)}
  if(!c)return '';try{return cityPhoto(c)||''}catch(e){return ''}}
function pdfPhotoOf(i){if(!i)return '';
  if(i.syn){const s=i.stay;return s&&s.photos&&s.photos[0]||''}
  if(pdfMove(i)){const B=tdEnd(i,1);const c=B&&T.cities.find(x=>!x.travel&&x.lat!=null&&km(x,B)<80);return pdfCityPhoto(c||cityById(i.city))}
  if(i.photos&&i.photos[0])return i.photos[0];
  if(i.kind==='stay')return pdfCityPhoto(cityById(i.city));
  const g=pdfGuideMatch(i);if(g)return g.img;
  const w=typeof THUMB!=='undefined'&&typeof wkT==='function'?THUMB[wkT(i.title)]:'';if(w)return w;
  const n=pdfGuideNear(i);if(n)return n.img;
  return pdfCityPhoto(cityById(i.city))}
// the Wikipedia lead images the guide does not have, asked for before the document is built (at most a few seconds)
async function pdfThumbs(){if(typeof THUMB==='undefined'||typeof wiki!=='function')return;
  const need=[...new Set(T.items.filter(i=>dayOfItem(i)!=null&&!pdfMove(i)&&i.kind!=='stay'&&!(i.photos&&i.photos[0])&&!pdfGuideMatch(i)).map(i=>wkT(i.title)).filter(t=>t&&!(t in THUMB)))];
  for(let k=0;k<need.length;k+=20){const part=need.slice(k,k+20);try{const j=await wiki({action:'query',prop:'pageimages',piprop:'thumbnail',pithumbsize:'800',redirects:'1',titles:part.join('|')});
      const map={};(j.query.normalized||[]).concat(j.query.redirects||[]).forEach(x=>map[x.to]=x.from);part.forEach(t=>THUMB[t]='');
      Object.values(j.query.pages||{}).forEach(pg=>{let t=pg.title;while(map[t])t=map[t];if(pg.thumbnail)THUMB[t]=pg.thumbnail.source})}catch(e){return}}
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
function pdfStayName(i){const n=stayShort(i);if(!/^https?:|www\.|\.com\b/i.test(n))return n;return 'Hotel in '+pdfShort(cityById(i.city))}
function pdfStayOf(c){return c&&!c.travel?T.items.find(i=>i.kind==='stay'&&i.city===c.id&&(!i.grp||isChosen(i)))||null:null}
function pdfHero(d,L){L=L||pdfDayStops(d);const c=cityOnDay(d);const its=L.map(x=>x.i).filter(i=>i&&!i.syn&&!pdfMove(i)&&i.kind!=='stay');
  const own=its.find(i=>i.photos&&i.photos[0]);if(own)return {url:own.photos[0],cap:own.title};
  for(const i of its){const u=pdfPhotoOf(i);if(u&&u!==pdfCityPhoto(c))return {url:u,cap:i.title}}
  const mv=L.map(x=>x.i).find(pdfMove);return mv?{url:pdfPhotoOf(mv),cap:pdfShort(cityById(mv.city))}:{url:pdfCityPhoto(c),cap:pdfShort(c)}}

// ---------- the streets of every walk and DiDi ride, and the walks at each end of a metro ride, asked for before the plans are drawn ----------
// (the map finds them on the road tiles; at most 15 seconds, after which a path not found yet is drawn straight)
async function pdfRoutes(ms){if(typeof hopRoute!=='function'||typeof solveRoutes!=='function')return;const n=tripDays(),t0=Date.now(),lim=ms||15000;
  // the live map clears the queue when it redraws, so ask again until every path is found or known to fail
  for(let pass=0;pass<6&&Date.now()-t0<lim;pass++){
    for(let d=1;d<=n;d++)for(const x of pdfDayStops(d)){const h=x.hop;if(!h||!h.a||h.move)continue;
      try{const H=hopPlan(h.a,h.b);if(H.mode==='metro')hopPieces(H,h.a,h.b);else hopRoute(h.a,h.b,H.mode==='walk'?'foot':'car')}catch(e){}}
    await new Promise(r=>setTimeout(r,120));if(!RWANT.length&&!RBUSY)break;
    while(Date.now()-t0<lim&&(RWANT.length||RBUSY)){if(!RBUSY)solveRoutes();await new Promise(r=>setTimeout(r,200))}}}

// ---------- the day drawn as a plan: the city's metro lines in grey, the day's route in colour, the stops numbered ----------
function pdfMetroLines(b){const M=typeof METRO!=='undefined'&&METRO&&METRO.cities?METRO.cities:null;if(!M)return [];const out=[];
  for(const k in M)for(const L of (M[k].lines||[]))for(const p of (L.c||[])){const q=[];let x=0,y=0;for(let j=0;j<p.length;j+=2){x+=p[j];y+=p[j+1];q.push([x/1e5,y/1e5])}
    if(q.some(v=>v[0]>b[0]&&v[0]<b[2]&&v[1]>b[1]&&v[1]<b[3]))out.push(q)}
  return out}
function pdfDayMap(d,L,W,H){const pts=L.filter(x=>x.i&&!pdfMove(x.i)&&x.i.lat!=null&&x.i.lon!=null).map(x=>({x,lat:+x.i.lat,lon:+x.i.lon}));
  if(!pts.length)return '';
  let w0=Math.min(...pts.map(p=>p.lon)),w1=Math.max(...pts.map(p=>p.lon)),s0=Math.min(...pts.map(p=>p.lat)),s1=Math.max(...pts.map(p=>p.lat));
  const k=Math.cos((s0+s1)/2*Math.PI/180),mn=.012;let dx=(w1-w0)*k,dy=s1-s0;if(dx<mn){w0-=(mn-dx)/2/k;w1+=(mn-dx)/2/k;dx=mn}if(dy<mn){s0-=(mn-dy)/2;s1+=(mn-dy)/2;dy=mn}
  const pad=28,sc=Math.min((W-2*pad)/dx,(H-2*pad)/dy),ox=(W-dx*sc)/2,oy=(H-dy*sc)/2;
  const scr=(lon,lat)=>[ox+(lon-w0)*k*sc,oy+(s1-lat)*sc];
  const bx=[w0-(ox/sc)/k,s0-(oy/sc),w1+(ox/sc)/k,s1+(oy/sc)];
  const bg=pdfMetroLines(bx).map(q=>`<path d="M${q.map(p=>scr(p[0],p[1]).map(v=>v.toFixed(1)).join(' ')).join('L')}" class="mbg"/>`).join('');
  const c=cityOnDay(d);let rt='';
  for(const x of L){if(!x.hop||!x.hop.a||x.hop.move)continue;try{rt+=hopSvg(x.hop.a,x.hop.b,scr,'#151515')}catch(e){}}
  // the stops: a numbered dot in the city's colour; a walk's points smaller and open; the hotel a black square
  const seen=[];const pins=pts.map(p=>{const [X,Y]=scr(p.lon,p.lat),i=p.x.i;
    if(i.syn){if(seen.some(s=>Math.hypot(s[0]-X,s[1]-Y)<4))return '';seen.push([X,Y]);return `<rect x="${(X-6).toFixed(1)}" y="${(Y-6).toFixed(1)}" width="12" height="12" rx="1.5" class="mh"/><text x="${X.toFixed(1)}" y="${(Y+2.8).toFixed(1)}" class="mht">H</text>`}
    const kid=i.walk&&!isWalkHead(i),r=kid?5.6:7.4;
    return `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${r}" class="${kid?'mk':'mp'}"${kid?'':` style="fill:${c?c.color:'#151515'}"`}/><text x="${X.toFixed(1)}" y="${(Y+(kid?2.3:2.9)).toFixed(1)}" class="${kid?'mkt':'mpt'}">${p.x.n}</text>`}).join('');
  // a scale bar in round metres
  const mPerU=110574/sc,targ=W*.22*mPerU,m=[100,200,250,500,1000,2000,5000,10000].reduce((a,v)=>v<=targ?v:a,100),bw=m/mPerU;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" class="dmap">${bg}${rt}${pins}<path d="M${W-pad} ${H-16}h-${bw.toFixed(1)}" class="msb"/><text x="${(W-pad-bw/2).toFixed(1)}" y="${H-21}" class="mst">${m>=1000?m/1000+' km':m+' m'}</text><text x="${pad-10}" y="${H-14}" class="mno">N ↑</text></svg>`}

// a city's photos: its own, then the guide's best places there, for days and strips that would otherwise repeat one picture
function pdfCityPics(c){const out=[];const add=u=>{if(u&&!out.includes(u))out.push(u)};add(pdfCityPhoto(c));
  if(c&&c.travel){const j=T.cities.indexOf(c);c=T.cities.slice(j+1).find(x=>!x.travel&&!x.open)||c}
  if(c&&typeof GD!=='undefined'&&GD&&GD.places){const ks=String(c.name).split(' · ').map(pdfNorm);GD.places.filter(p=>p.img&&ks.includes(p.c)).sort((a,b)=>(b.uq||0)-(a.uq||0)).forEach(p=>add(p.img))}
  return out}
// a travel day drawn as its legs: where the trains and flights leave from and land, on the land when it is all in Asia
function pdfLegEnds(i){const A=tdEnd(i),B=tdEnd(i,1);const ll=x=>x&&x.lat!=null&&x.lon!=null?{lat:+x.lat,lon:+x.lon,n:x.city||x.name||''}:null;
  let a=ll(A),b=ll(B);if(!a&&typeof apLL==='function'){const q=apLL(i.from);if(q)a={lon:q[0],lat:q[1],n:i.from}}if(!b&&typeof apLL==='function'){const q=apLL(i.to);if(q)b={lon:q[0],lat:q[1],n:i.to}}
  return a&&b?{a,b}:null}
function pdfLegMap(d,L,W,H){const mv=L.map(x=>x.i).filter(i=>i&&pdfMove(i)).map(i=>({i,e:pdfLegEnds(i)})).filter(m=>m.e);if(!mv.length)return '';
  const P=mv.flatMap(m=>[m.e.a,m.e.b]),asia=P.every(p=>p.lon>95&&p.lon<150&&p.lat>15);
  let x0=Math.min(...P.map(p=>p.lon)),x1=Math.max(...P.map(p=>p.lon)),y0=Math.min(...P.map(p=>p.lat)),y1=Math.max(...P.map(p=>p.lat));
  if(!asia){const out=mv.find(m=>!(m.e.a.lon>95&&m.e.b.lon>95));const far=out.e.a.lon>95?out.e.b:out.e.a,near=out.e.a.lon>95?out.e.a:out.e.b;
    // an ocean crossing: the two ends and an arc, no land
    const A=far===out.e.a?[60,H*.62]:[W-60,H*.62],B=far===out.e.a?[W-60,H*.62]:[60,H*.62],mx=(A[0]+B[0])/2,cy=H*.18;
    const K=out.i.kind==='flight'?'#2F64E0':'#E8590C',lab=(p,q,code,al)=>`<circle cx="${q[0]}" cy="${q[1]}" r="6" fill="${K}"/><text x="${q[0]}" y="${q[1]+30}" text-anchor="middle" class="lgc">${pdfEsc(code)}</text><text x="${q[0]}" y="${q[1]+46}" text-anchor="middle" class="lgn">${pdfEsc(p.n)}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" class="dmap"><path d="M${A[0]} ${A[1]}Q${mx} ${cy} ${B[0]} ${B[1]}" class="lga" style="stroke:${K}"/>${lab(out.e.a,A,out.i.from||'')}${lab(out.e.b,B,out.i.to||'')}<text x="${W/2}" y="${H*.42}" text-anchor="middle" class="lgt">${pdfEsc(out.i.sub||out.i.title||'')}</text><text x="${W/2}" y="${H*.42+16}" text-anchor="middle" class="lgn">${out.i.dur?pdfEsc(durTxt(out.i.dur)):''}</text></svg>`}
  const mn=2.2;let k=Math.cos((y0+y1)/2*Math.PI/180),dx=(x1-x0)*k,dy=y1-y0;if(dx<mn){x0-=(mn-dx)/2/k;x1+=(mn-dx)/2/k;dx=mn}if(dy<mn){y0-=(mn-dy)/2;y1+=(mn-dy)/2;dy=mn}
  const pad=60,sc=Math.min((W-2*pad)/dx,(H-2*pad)/dy),ox=(W-dx*sc)/2,oy=(H-dy*sc)/2,scr=(lon,lat)=>[ox+(lon-x0)*k*sc,oy+(y1-lat)*sc];
  let land='';try{for(const f of (HOME_LAND.features||[]))for(const poly of f.geometry.coordinates)for(const r of poly){if(r.length<4)continue;land+='M'+r.map(p=>scr(p[0],p[1]).map(v=>v.toFixed(1)).join(',')).join('L')+'Z'}}catch(e){}
  const ends=[];let lines='';
  for(const m of mv){const A=scr(m.e.a.lon,m.e.a.lat),B=scr(m.e.b.lon,m.e.b.lat),K=m.i.kind==='flight'?'#2F64E0':'#E8590C';
    if(m.i.kind==='flight'){const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2-Math.hypot(B[0]-A[0],B[1]-A[1])*.18;lines+=`<path d="M${A[0].toFixed(1)} ${A[1].toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${B[0].toFixed(1)} ${B[1].toFixed(1)}" class="lga" style="stroke:${K}"/>`}
    else lines+=`<path d="M${A[0].toFixed(1)} ${A[1].toFixed(1)}L${B[0].toFixed(1)} ${B[1].toFixed(1)}" class="lgr" style="stroke:${K}"/>`;
    let arr='';try{const a=mvArr(m.i);if(a)arr=a.t}catch(e){}
    ends.push({q:A,n:m.e.a.n,t:m.i.t||'',K},{q:B,n:m.e.b.n,t:arr,K})}
  const seen=[];const pins=ends.filter(e=>{if(seen.some(s=>Math.hypot(s[0]-e.q[0],s[1]-e.q[1])<8))return false;seen.push(e.q);return true}).map(e=>{const right=e.q[0]<W*.62;
    return `<circle cx="${e.q[0].toFixed(1)}" cy="${e.q[1].toFixed(1)}" r="6.5" class="lgp" style="stroke:${e.K}"/><text x="${(e.q[0]+(right?12:-12)).toFixed(1)}" y="${(e.q[1]-1).toFixed(1)}" text-anchor="${right?'start':'end'}" class="lgn"><tspan class="lgc2">${pdfEsc(e.n)}</tspan></text>${e.t?`<text x="${(e.q[0]+(right?12:-12)).toFixed(1)}" y="${(e.q[1]+13).toFixed(1)}" text-anchor="${right?'start':'end'}" class="lgtm">${pdfEsc(e.t)}</text>`:''}`}).join('');
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" class="dmap"><path d="${land}" class="lgl"/>${lines}${pins}<text x="${pad-38}" y="${H-14}" class="mno">N ↑</text></svg>`}
function pdfSpanKm(L){const p=L.filter(x=>x.i&&!pdfMove(x.i)&&x.i.lat!=null&&x.i.lon!=null).map(x=>x.i);let m=0;for(let a=0;a<p.length;a++)for(let b=a+1;b<p.length;b++)m=Math.max(m,km(p[a],p[b]));return m}

// the route on China, Taiwan and Japan (HOME_LAND), the cities in order joined by one line, labels kept apart
function pdfRouteMap(w,h){const cs=T.cities.filter(c=>!c.travel&&!c.open&&c.lat!=null&&c.lon!=null);if(!cs.length)return '';
  const x0=Math.min(...cs.map(c=>c.lon))-4,x1=Math.max(...cs.map(c=>c.lon))+4,y0=Math.min(...cs.map(c=>c.lat))-3,y1=Math.max(...cs.map(c=>c.lat))+3;
  const k=Math.cos((y0+y1)/2*Math.PI/180),s=Math.min(w/((x1-x0)*k),h/(y1-y0)),ox=(w-(x1-x0)*k*s)/2,oy=(h-(y1-y0)*s)/2;
  const P=(lon,lat)=>[ox+(lon-x0)*k*s,oy+(y1-lat)*s];
  let land='';try{for(const f of (HOME_LAND.features||[]))for(const poly of f.geometry.coordinates)for(const r of poly){if(r.length<4)continue;land+='M'+r.map(p=>P(p[0],p[1]).map(v=>v.toFixed(1)).join(',')).join('L')+'Z'}}catch(e){}
  const pts=cs.map(c=>P(c.lon,c.lat)),line=pts.map((p,j)=>(j?'L':'M')+p[0].toFixed(1)+','+p[1].toFixed(1)).join('');
  const placed=[];const labs=cs.map((c,j)=>{const [x,y0]=pts[j];let y=y0;const right=!(j>0&&pts[j-1][0]<x&&Math.abs(pts[j-1][0]-x)<16&&Math.abs(pts[j-1][1]-y0)<10)&&x<w*.8;
    for(let g=0;g<8&&placed.some(q=>q.r===right&&Math.abs(q.x-x)<45&&Math.abs(q.y-y)<6.5);g++)y+=6.5;placed.push({x,y,r:right});
    const lk=Math.abs(y-y0)>.5?`<path d="M${x.toFixed(1)},${y0.toFixed(1)}L${(x+(right?4.5:-4.5)).toFixed(1)},${y.toFixed(1)}" class="lk"/>`:'';
    return `${lk}<circle cx="${x.toFixed(1)}" cy="${y0.toFixed(1)}" r="3" fill="${c.color}"/><text x="${(x+(right?6:-6)).toFixed(1)}" y="${(y+1.6).toFixed(1)}" text-anchor="${right?'start':'end'}" class="ml"><tspan class="mn">${pdf2(j+1)}</tspan> ${pdfEsc(pdfShort(c))}</text>`}).join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet"><path d="${land}" class="land"/><path d="${line}" class="rl"/>${labs}</svg>`}

// ---------- pieces ----------
// a photo as a background, in layers: the big copy, the small one, and a fallback (the city's photo) for a link that no longer opens
function pdfPhoto(url,cls,cap,fb){const ls=[...new Set([pdfImg(url),url,fb&&fb!==url?pdfImg(fb):'',fb&&fb!==url?fb:''].filter(Boolean))],bg=ls.map(u=>`url('${pdfEsc(u)}')`).join(',');return `<div class="ph ${cls||''}"${bg?` style="background-image:${bg}"`:''}>${cap?`<span class="cap">${pdfEsc(cap)}</span>`:''}</div>`}
function pdfFoot(n,label,inv){return `<div class="foot${inv?' inv':''}"><span>${pdfEsc(T.name||'Itinerary')}</span><span>${pdfEsc(label||'')}</span><span>${pdf2(n)}</span></div>`}
function pdfTags(i){const t=typeof tagTxt==='function'?tagTxt(i):'';const w=isWalkHead(i)?'Paseo · '+walkKids(i).length+' puntos':'';return [w,t].filter(Boolean)}

// ---------- pages ----------
function pdfCover(){const n=tripDays(),cs=T.cities.filter(c=>!c.travel&&!c.open);
  const hero=cs.map(pdfCityPhoto).find(Boolean)||'';const ppl=(T.people||[]).map(p=>p.name).join(' · ');
  return `<section class="pg cover">${pdfPhoto(hero,'cvph')}<div class="cvshade"></div>
    <div class="cvtop"><span>Itinerary</span><span>${n} days · ${cs.length} cities</span></div>
    <div class="cvt"><h1>${pdfEsc(T.name||'Trip')}</h1><p>${pdfEsc(pdfDate(1,{day:'numeric',month:'long'}))} — ${pdfEsc(pdfDate(n,{day:'numeric',month:'long',year:'numeric'}))}</p></div>
    <div class="cvb"><span>${pdfEsc(cs.map(pdfShort).join('  ·  '))}</span><span>${pdfEsc(ppl)}</span></div></section>`}

function pdfRoute(pn){const n=tripDays(),cs=T.cities.filter(c=>!c.travel&&!c.open),st=cityStarts(),nights=cs.reduce((a,c)=>a+c.nights,0);let te=null;try{te=tripEach()}catch(e){}
  const rows=cs.map((c,j)=>{const s=st[c.id],sy=pdfStayOf(c);return `<div class="rr">${pdfPhoto(pdfCityPhoto(c),'rph')}<span class="rno" style="color:${c.color}">${pdf2(j+1)}</span><span class="rn"><b>${pdfEsc(c.name)}</b><small>${pdfEsc(c.country||'')}${sy?' · '+pdfEsc(pdfStayName(sy)):''}</small></span><span class="rd">${pdfEsc(fmtSpan(s,s+c.nights))}</span><span class="rk">${c.nights}<small>${c.nights===1?'night':'nights'}</small></span></div>`}).join('');
  return `<section class="pg route"><div class="rmap"><div class="kick">The route</div>${pdfRouteMap(160,170)}</div>
    <div class="rlist"><div class="facts"><div><b>${n}</b><small>days</small></div><div><b>${cs.length}</b><small>cities</small></div><div><b>${nights}</b><small>nights</small></div>${te&&te.total?`<div><b>${fmtK(te.total)}</b><small>COP each</small></div>`:''}</div>${rows}</div>${pdfFoot(pn,'The route')}</section>`}

// the Week view: the seven days' photos as a strip, then a row a day with the hours across, a lane per overlap
function pdfWeek(days,wn,pn){const n0=days[0],n1=days[days.length-1];
  let m0=7*60;for(const d of days)for(const i of T.items)if(dayOfItem(i)===d&&i.t&&(!i.grp||isChosen(i))&&!pdfMove(i)){const s=toMin(i.t);if(s!=null)m0=Math.min(m0,s)}
  const H0=Math.max(5,Math.min(7,Math.floor(m0/60))),H1=24,LW=44,GW=297-28-LW;
  const X=m=>LW+(Math.max(H0*60,Math.min(H1*60,m))-H0*60)/((H1-H0)*60)*GW;const rowH=15.2;
  const used=new Set(),key=u=>String(u||'').replace(/[?#].*$/,'').replace(/\/\d+px-/,'/').replace(/^.*\/commons\/(thumb\/)?/,'');const strip=days.map(d=>{let h=pdfHero(d);const c=cityOnDay(d);if(used.has(key(h.url))){const u=pdfCityPics(c).find(u=>!used.has(key(u)));if(u)h={url:u,cap:''}}used.add(key(h.url));return `<figure>${pdfPhoto(h.url,'wsp')}<figcaption><b style="color:${c?c.color:'#151515'}">${pdf2(d)}</b> ${pdfEsc(pdfDate(d,{weekday:'short'}))} · ${pdfEsc(h.cap||'')}</figcaption></figure>`}).join('');
  let rows='';
  days.forEach(d=>{const c=cityOnDay(d);const its=T.items.filter(i=>dayOfItem(i)===d&&(!i.grp||isChosen(i))&&i.kind!=='ride');
    const bl=[];for(const x of (typeof landOn==='function'?landOn(d):[])){if(x.i.grp&&!isChosen(x.i))continue;if(x.end>H0*60)bl.push({i:x.i,s:H0*60,e:x.end,air:1})}
    for(const i of its){const s=toMin(i.kind==='stay'?checkInAt(i):i.t);if(s==null)continue;const e=s+Math.max(i.kind==='stay'?45:(i.dur||60),15);if(e<=H0*60)continue;bl.push({i,s:Math.max(s,H0*60),e})}
    bl.sort((a,b)=>a.s-b.s||b.e-a.e);const lanes=[];for(const b of bl){let L=lanes.findIndex(e=>e<=b.s+1);if(L<0){L=lanes.length;lanes.push(0)}lanes[L]=b.e;b.L=L}
    const nL=Math.max(1,lanes.length),lh=Math.min(4.6,(rowH-2)/nL),ss=sunsetOn(d);
    const bx=bl.map(b=>{const K=KIND[b.i.kind]||KIND.other,x=X(b.s),w=Math.max(X(b.e)-x,1.4),lab=w>10&&lh>3?pdfEsc(b.air?b.i.title+' · lands '+toHHMM(b.e%1440):b.i.title):'';
      return `<div class="wb${b.i.kind==='train'?' tr':''}" style="left:${x.toFixed(2)}mm;top:${(1+b.L*lh).toFixed(2)}mm;width:${w.toFixed(2)}mm;height:${(lh-.5).toFixed(2)}mm;--bg:${K.bg};--fg:${K.fg}">${lab}</div>`}).join('');
    rows+=`<div class="wr" style="height:${rowH}mm"><div class="wd"><b style="color:${c?c.color:'#151515'}">${pdf2(d)}</b><span><em>${pdfEsc(pdfDate(d,{weekday:'short',day:'numeric',month:'short'}))}</em><small>${pdfEsc(dayLabel(d))}</small></span></div>${ss!=null&&ss/60>H0?`<i class="ss" style="left:${X(ss).toFixed(2)}mm"></i>`:''}${bx||`<span class="wfree" style="left:${LW+2}mm">${c&&!c.travel?'Free day in '+pdfEsc(pdfShort(c)):''}</span>`}</div>`});
  const hrs=Array.from({length:H1-H0+1},(_,k)=>H0+k).filter(hh=>hh%3===0);
  const legend=['flight','train','stay','place','food','shop'].map(k=>`<span><i style="background:${k==='train'?'#E8590C':KIND[k].bg};box-shadow:inset 0 0 0 .25mm ${KIND[k].fg}"></i>${KIND[k].n}</span>`).join('')+`<span><i class="ssk"></i>Sunset</span>`;
  return `<section class="pg week"><header class="wh"><div class="kick">Week ${pdf2(wn)}</div><h2>${pdfEsc(fmtSpan(n0,n1))}</h2><div class="wcities">${[...new Set(days.map(d=>cityOnDay(d)).filter(c=>c&&!c.travel))].map(c=>`<span><i style="background:${c.color}"></i>${pdfEsc(pdfShort(c))}</span>`).join('')}</div></header>
    <div class="wstrip" style="grid-template-columns:repeat(${days.length},1fr)">${strip}</div>
    <div class="wgrid"><div class="wax">${hrs.map(hh=>`<span style="left:${X(hh*60).toFixed(2)}mm">${pdf2(hh)}</span>`).join('')}</div><div class="wlines">${hrs.map(hh=>`<i style="left:${X(hh*60).toFixed(2)}mm"></i>`).join('')}</div>${rows}</div><div class="wleg">${legend}</div>${pdfFoot(pn,'Week '+wn)}</section>`}

// a city's opening page, as a city guide opens an edition: its colour, its name large, its photo to the edge, its highlights
function pdfCityPage(c,pn){const st=cityStarts(),s=st[c.id],stay=pdfStayOf(c),idx=T.cities.filter(x=>!x.travel&&!x.open).indexOf(c)+1;
  const days=Array.from({length:c.nights},(_,k)=>s+k);
  const its=days.flatMap(d=>pdfDayStops(d).map(x=>x.i)).filter(i=>i&&!i.syn&&!pdfMove(i)&&i.kind!=='stay'&&i.city===c.id&&!(i.walk&&!isWalkHead(i)));
  const hl=[];for(const i of its){const u=pdfPhotoOf(i);if(u&&!hl.some(h=>h.u===u)&&u!==pdfCityPhoto(c))hl.push({i,u});if(hl.length>=4)break}
  if(hl.length<4&&typeof GD!=='undefined'&&GD&&GD.places){const ks=String(c.name).split(' · ').map(pdfNorm);for(const p of GD.places){if(hl.length>=4)break;if(p.img&&ks.includes(p.c)&&p.uq>=4&&!hl.some(h=>h.u===p.img)&&p.img!==pdfCityPhoto(c))hl.push({i:{title:p.n},u:p.img})}}
  let main=pdfCityPhoto(c);if(!main&&hl.length){main=hl.shift().u;const ex=its.map(i=>({i,u:pdfPhotoOf(i)})).find(h=>h.u&&h.u!==main&&!hl.some(x=>x.u===h.u));if(ex)hl.push(ex)}
  const lines=days.map(d=>{const L=pdfDayStops(d).filter(x=>x.i&&!x.i.syn&&x.i.kind!=='stay'&&!x.i.walk&&(x.i.city===c.id||pdfMove(x.i))).map(x=>x.i.title);return `<li><b>${pdfEsc(pdfDate(d,{weekday:'short',day:'numeric',month:'short'}))}</b><span>${L.length?pdfEsc(L.slice(0,3).join(' · '))+(L.length>3?` <em>+${L.length-3}</em>`:''):'<em>Free day</em>'}</span></li>`}).join('');
  return `<section class="pg city" style="--cc:${c.color}"><div class="cpanel"><div class="cno">${pdf2(idx)}</div><div class="kick inv">${pdfEsc(c.country||'')}</div><h2 class="cn">${pdfEsc(c.name)}</h2>
    <p class="cl">${pdfEsc(fmtSpan(s,s+c.nights))} · ${c.nights} night${c.nights===1?'':'s'}</p>${stay?`<div class="stay"><small>Stay</small><b>${pdfEsc(pdfStayName(stay))}</b></div>`:''}<ul class="cdays">${lines}</ul></div>
    <div class="cright">${pdfPhoto(main,'cph',pdfShort(c),pdfCityPics(c)[1])}<div class="chl">${hl.map((h,j)=>`<figure>${pdfPhoto(h.u,'hph')}<figcaption><b>${pdf2(j+1)}</b> ${pdfEsc(h.i.title)}</figcaption></figure>`).join('')}</div></div>${pdfFoot(pn,pdfShort(c),1)}</section>`}

// the Day view: the stops with their photos and numbers, the way between them, the photo of the day and its plan
function pdfStopRow(x){const i=x.i;let h='';
  if(x.hop)h+=`<div class="hop"><span>${pdfEsc(x.hop.txt)}</span></div>`;
  if(!i)return h;
  const K=i.syn?KIND.stay:KIND[i.kind]||KIND.other,ec=i.syn?null:eachCost(i),t0=toMin(i.t),e0=t0!=null&&i.dur?t0+i.dur:null;
  let title,sub='',time=i.t||'—',dur='';
  if(i.syn){title=i.stay?pdfStayName(i.stay):String(i.title).split(' · ★')[0];if(/^https?:/i.test(title))title='Hotel';sub={a:i.co?'Check out':'Leave the hotel',drop:'Leave the bags',pick:'Pick up the bags'}[i.hm]||'Back to the hotel';time='~'+(i.t||'')}
  else if(pdfMove(i)){const A=tdEnd(i),B=tdEnd(i,1);title=`${i.from||''} → ${i.to||''}`;let arr='';try{const a=mvArr(i);if(a)arr=' · arrives '+a.t+(a.dp?' (+'+a.dp+')':'')}catch(e){}
    sub=[A&&B?(i.kind==='flight'?A.city+' to '+B.city:A.name+' to '+B.name):'',i.sub].filter(Boolean).join(' · ')+arr;dur=i.dur?durTxt(i.dur):''}
  else if(i.kind==='stay'){let nn=0;try{nn=hotelNights(cityById(i.city))}catch(e){}title='Check in · '+pdfStayName(i);sub=nn?nn+' night'+(nn===1?'':'s'):'';time=checkInAt(i)||time}
  else{title=i.title;sub=[i.local,i.sub].filter(Boolean).join(' · ');dur=i.dur?durTxt(i.dur):''}
  const tg=i.syn?[]:pdfTags(i),kid=i.walk&&!isWalkHead(i),u=pdfPhotoOf(i),dl=dur||(e0!=null&&!pdfMove(i)&&i.kind!=='stay'?'until '+toHHMM(e0%1440):'');
  return h+`<div class="st${kid?' kid':''}${i.syn?' syn':''}"><span class="tm">${pdfEsc(time)}</span>${pdfPhoto(u,'tph','',i.syn?'':pdfCityPhoto(cityById(i.city)||cityOnDay(dayOfItem(i)||1)))}<span class="bd">${x.n?`<i class="no">${x.n}</i>`:''}<b>${pdfEsc(title)}</b>${tg.length?`<em class="tg">${tg.map(pdfEsc).join(' · ')}</em>`:''}${sub||dl?`<small>${dl?`<span class="du">${pdfEsc(dl)}</span>`:''}${pdfEsc(sub)}</small>`:''}</span><span class="pr">${ec?fmtN(ec):ec===0?'Free':''}</span></div>`}
function pdfUnits(x,two){let u=x.hop?.42:0;if(!x.i)return u;u+=x.i.syn?.85:1.05;if(two&&String(x.i.title||'').length>24)u+=.35;return u}
function pdfDayPage(d,pn){const c=cityOnDay(d),L=pdfDayStops(d),stay=pdfStayOf(c),ss=sunsetOn(d),w=c&&!c.travel?wxOf(c.name):null,tot=pdfDayTotal(d),hero=pdfHero(d,L);
  const col=c?c.color:'#151515',kick=`Day ${pdf2(d)} · ${pdfEsc(dayLabel(d))}`;
  const hasMv=L.some(x=>x.i&&pdfMove(x.i)),span=pdfSpanKm(L);
  const map=(hasMv&&(span>60||!L.some(x=>x.i&&!x.i.syn&&!pdfMove(x.i)&&x.i.kind!=='stay'&&x.i.lat!=null)))?pdfLegMap(d,L,380,436)||pdfDayMap(d,L,380,436):pdfDayMap(d,L,380,436);
  const hk=String(hero.url||'').replace(/[?#].*$/,'').replace(/\/\d+px-/,'/');const alt=pdfCityPics(c).find(u=>String(u).replace(/[?#].*$/,'').replace(/\/\d+px-/,'/')!==hk)||pdfCityPhoto(c);
  const u1=L.reduce((a,x)=>a+pdfUnits(x,false),0),u2=L.reduce((a,x)=>a+pdfUnits(x,true),0);
  const cols=u1<=10.5?1:2,chunks=[];
  if(cols===1||u2<=21)chunks.push(L);
  else{let cur=[],u=0,cap=Math.min(21,u2/Math.max(2,1+Math.ceil((u2-21)/26))*1.05);
    for(const x of L){const k=pdfUnits(x,true);if(u+k>cap&&cur.length){chunks.push(cur);cur=[];u=0;cap=26}cur.push(x);u+=k}if(cur.length)chunks.push(cur)}
  const meta=[ss!=null?'Sunset '+toHHMM(ss):'',w?w[0]+'° typical July':'',stay?'Stay · '+pdfStayName(stay):'',tot?fmtN(tot)+' COP each':''].filter(Boolean);
  const pages=[`<section class="pg day"><div class="dleft">${pdfPhoto(hero.url,'dph',hero.cap)}${map?`<div class="dmapw">${map}</div>`:pdfPhoto(alt,'dph2','',pdfCityPhoto(c))}</div><div class="dtx">
    <div class="kick" style="color:${col}">${kick}</div><h2>${pdfEsc(pdfDate(d))}</h2>${meta.length?`<div class="meta">${meta.map(m=>`<span>${pdfEsc(m)}</span>`).join('')}</div>`:''}
    <div class="stops${cols>1?' two':''}">${chunks[0].map(pdfStopRow).join('')}</div></div>${pdfFoot(pn,pdfShort(c)+' · Day '+d)}</section>`];
  chunks.slice(1).forEach((ch,k)=>{const first={...ch[0],hop:null};const ph=ch.map(x=>x.i).filter(i=>i&&!i.syn&&!pdfMove(i)&&pdfPhotoOf(i)).slice(0,3);
    pages.push(`<section class="pg dayc"><div class="dcx"><div class="kick" style="color:${col}">${kick} · continued</div><h2>${pdfEsc(pdfDate(d))}</h2><div class="stops two">${[first,...ch.slice(1)].map(pdfStopRow).join('')}</div></div>
      <div class="dcr">${ph.map(i=>`<figure>${pdfPhoto(pdfPhotoOf(i),'gph')}<figcaption><b>${pdfEsc(i.t||'')}</b> ${pdfEsc(i.title)}</figcaption></figure>`).join('')}</div>${pdfFoot(pn+k+1,pdfShort(c)+' · Day '+d)}</section>`)});
  return pages}

// the whole document: cover, route, the weeks, then city by city its opening page and its days with stops
function itinPdfHTML(o){o=o||{};const n=tripDays(),pages=[pdfCover(),pdfRoute(2)];let pn=2;
  if(o.weeks!==false)for(let s=1,w=1;s<=n;s+=7,w++)pages.push(pdfWeek(Array.from({length:Math.min(7,n-s+1)},(_,k)=>s+k),w,++pn));
  if(o.days!==false){const done=new Set();
    for(let d=1;d<=n;d++){const c=cityOnDay(d);
      if(c&&!c.travel&&!c.open&&!done.has(c.id)){done.add(c.id);pages.push(pdfCityPage(c,++pn))}
      if(o.only&&!o.only.includes(d))continue;
      if(pdfDayStops(d).some(x=>x.i&&!x.i.syn)){const P=pdfDayPage(d,pn+1);pages.push(...P);pn+=P.length}}}
  return `<!doctype html><html><head><meta charset="utf-8"><title>${pdfEsc((T.name||'Trip')+' · Itinerary')}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300..800&family=Inter+Tight:wght@300..800&display=swap">
<style>${PDF_CSS}</style></head><body>${pages.join('')}</body></html>`}

const PDF_CSS=`@page{size:297mm 210mm;margin:0}
*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff}
body{font-family:Inter,"Inter Display",system-ui,-apple-system,"Segoe UI",sans-serif;color:#151515;-webkit-print-color-adjust:exact;print-color-adjust:exact;font-size:8.5pt;line-height:1.35;font-feature-settings:"tnum" 1}
h1,h2,.cn{font-family:"Inter Display","Inter Tight",Inter,system-ui,sans-serif;font-weight:700;letter-spacing:-.035em;margin:0;line-height:.92}
figure{margin:0}
.pg{position:relative;width:297mm;height:210mm;overflow:hidden;page-break-after:always;break-after:page}
.kick{font-size:6.8pt;font-weight:600;letter-spacing:.18em;text-transform:uppercase}.kick.inv{color:rgba(255,255,255,.8)}
.foot{position:absolute;left:14mm;right:14mm;bottom:6.5mm;display:flex;justify-content:space-between;font-size:6.2pt;letter-spacing:.14em;text-transform:uppercase;color:#8a8a8a}
.ph{background:#E9E6E0 center/cover no-repeat;position:relative;border-radius:3mm;overflow:hidden}
.ph .cap{position:absolute;left:4.5mm;bottom:4mm;right:4.5mm;font-size:6.2pt;letter-spacing:.14em;text-transform:uppercase;color:#fff;text-shadow:0 0 2.5mm rgba(0,0,0,.55)}
/* cover: one photo to the edge, the title set large */
.cvph{position:absolute;inset:8mm;border-radius:4mm}
.cvshade{position:absolute;inset:8mm;border-radius:4mm;background:linear-gradient(180deg,rgba(0,0,0,.28) 0,rgba(0,0,0,0) 28%,rgba(0,0,0,0) 48%,rgba(0,0,0,.62) 100%)}
.cvtop,.cvb{position:absolute;left:14mm;right:14mm;display:flex;justify-content:space-between;color:#fff;font-size:7pt;font-weight:600;letter-spacing:.18em;text-transform:uppercase}
.cvtop,.cvb{left:20mm;right:20mm}.cvtop{top:18mm}.cvb{bottom:18mm;font-weight:500}
.cvt{position:absolute;left:20mm;bottom:31mm;color:#fff}
.cover h1{font-size:96pt;font-weight:800;letter-spacing:-.045em}
.cvt p{font-size:15pt;font-weight:400;margin:5mm 0 0;letter-spacing:-.01em}
/* route */
.route{display:grid;grid-template-columns:150mm 1fr}
.rmap{background:#F3F1EC;padding:14mm 8mm 14mm 14mm;display:flex;flex-direction:column}.rmap svg{flex:1}
.land{fill:#E2DED6;stroke:#F3F1EC;stroke-width:.5}.rl{fill:none;stroke:#151515;stroke-width:.6;stroke-linejoin:round}.lk{stroke:#9a9a9a;stroke-width:.3;fill:none}
.ml{font-size:4.6pt;font-family:Inter,sans-serif;font-weight:600;fill:#151515}.mn{fill:#9a9a9a;font-weight:500}
.rlist{padding:14mm 14mm 16mm 10mm;display:flex;flex-direction:column}
.facts{display:flex;gap:8mm;padding-bottom:5mm;border-bottom:.35mm solid #151515;margin-bottom:2mm}
.facts b{display:block;font-family:"Inter Display",Inter,sans-serif;font-size:22pt;font-weight:600;letter-spacing:-.03em;line-height:1}.facts small{font-size:6pt;letter-spacing:.16em;text-transform:uppercase;color:#777}
.rr{display:grid;grid-template-columns:14mm 8mm 1fr auto 13mm;gap:0 3mm;align-items:center;padding:1.6mm 0;border-bottom:.2mm solid #E2DED6}
.rph{width:14mm;height:11mm;border-radius:1.4mm}.rno{font-family:"Inter Display",Inter,sans-serif;font-weight:700;font-size:10pt}
.rn b{display:block;font-size:9pt;font-weight:600}.rn small{display:block;font-size:6.5pt;color:#777;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:58mm}
.rd{font-size:7.5pt;color:#444;white-space:nowrap}.rk{text-align:right;font-weight:600;font-size:10pt}.rk small{display:block;font-size:5.6pt;letter-spacing:.12em;text-transform:uppercase;color:#888;font-weight:500}
/* week */
.week{padding:12mm 14mm}
.wh{display:flex;align-items:baseline;gap:6mm}.wh h2{font-size:26pt}.wh .kick{width:24mm}
.wcities{margin-left:auto;display:flex;gap:5mm;font-size:7.5pt;color:#444}.wcities i,.wleg i{display:inline-block;width:2.2mm;height:2.2mm;border-radius:50%;margin-right:1.6mm;vertical-align:-.1mm}
.wstrip{display:grid;gap:2.5mm;margin-top:5mm}
.wsp{height:27mm;border-radius:2mm}.wstrip figcaption{font-size:6pt;color:#555;margin-top:1.2mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wstrip figcaption b{font-weight:700}
.wgrid{position:relative;margin-top:4mm;border-top:.35mm solid #151515}
.wax{position:relative;height:4.5mm}.wax span{position:absolute;top:.9mm;transform:translateX(-50%);font-size:5.8pt;color:#888;letter-spacing:.06em}
.wlines{position:absolute;inset:4.5mm 0 0 0;pointer-events:none}.wlines i{position:absolute;top:0;bottom:0;border-left:.15mm solid #E9E6E0}
.wr{position:relative;border-top:.2mm solid #E2DED6}
.wd{position:absolute;left:0;top:1.3mm;width:43mm;display:flex;gap:2.2mm;align-items:flex-start}
.wd b{font-family:"Inter Display",Inter,sans-serif;font-size:13pt;font-weight:700;line-height:1;letter-spacing:-.02em}
.wd em{display:block;font-style:normal;font-weight:600;font-size:7pt}.wd small{display:block;font-size:6pt;color:#777;line-height:1.2;margin-top:.3mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:31mm}
.wb{position:absolute;border-radius:.7mm;background:var(--bg);color:var(--fg);font-size:5.4pt;font-weight:600;line-height:1;padding:0 .9mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center}
.wb.tr{background:#E8590C;color:#fff}
.ss{position:absolute;top:0;bottom:0;border-left:.3mm dotted #E8590C}
.wfree{position:absolute;top:2.2mm;font-size:6.8pt;color:#aaa}
.wleg{display:flex;gap:5mm;margin-top:3mm;font-size:6.3pt;color:#555}.wleg .ssk{width:0;height:2.6mm;border-radius:0;border-left:.3mm dotted #E8590C}
/* city: the colour panel and the photo */
.city{display:grid;grid-template-columns:112mm 1fr}
.cpanel{background:var(--cc);color:#fff;padding:14mm 12mm 16mm 14mm;display:flex;flex-direction:column}
.cno{font-family:"Inter Display",Inter,sans-serif;font-weight:300;font-size:64pt;letter-spacing:-.05em;line-height:.85;opacity:.55;margin-bottom:4mm}
.cn{font-size:44pt;font-weight:800;margin-top:2mm}
.cl{font-size:11pt;margin:3mm 0 0;opacity:.9}
.stay{margin-top:7mm;padding-top:3.5mm;border-top:.3mm solid rgba(255,255,255,.6)}.stay small{display:block;font-size:6pt;letter-spacing:.16em;text-transform:uppercase;opacity:.75}.stay b{font-size:9.5pt;font-weight:600}
.cdays{list-style:none;margin:auto 0 0;padding:0}
.cdays li{display:grid;grid-template-columns:20mm 1fr;gap:3mm;padding:1.5mm 0;border-top:.2mm solid rgba(255,255,255,.35);font-size:7pt}
.cdays b{font-weight:600}.cdays em{font-style:normal;opacity:.7}
.cright{display:grid;grid-template-rows:1fr 44mm;gap:3mm;padding:10mm 10mm 0 10mm;background:#fff}
.chl{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;padding:0 0 12mm}.hph{border-radius:2mm}
.chl figure{display:flex;flex-direction:column;min-height:0}.hph{flex:1}.chl figcaption{font-size:6.2pt;color:#555;margin-top:1.2mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chl figcaption b{color:var(--cc);font-weight:700}
.foot.inv{color:rgba(255,255,255,.75);right:auto;width:84mm}
/* day */
.day{display:grid;grid-template-columns:104mm 1fr}
.dleft{display:grid;grid-template-rows:94mm 1fr;gap:4mm;padding:10mm 0 10mm 10mm}
.dmapw{background:#F3F1EC;overflow:hidden;border-radius:3mm}.dmap{width:100%;height:100%;display:block}.lgl{fill:#E6E2D9;stroke:#fff;stroke-width:.8}.lga{fill:none;stroke-width:3;stroke-dasharray:7 5;stroke-linecap:round}.lgr{fill:none;stroke-width:4.2;stroke-linecap:round}.lgp{fill:#fff;stroke-width:3}.lgn{font:500 11px Inter,sans-serif;fill:#151515}.lgc2{font-weight:700}.lgtm{font:400 10px Inter,sans-serif;fill:#6b6b6b}.lgc{font:800 26px 'Inter Display',Inter,sans-serif;fill:#151515}.lgt{font:600 13px Inter,sans-serif;fill:#151515}
.mbg{fill:none;stroke:#DAD5CC;stroke-width:1.3;stroke-linejoin:round;stroke-linecap:round}
.mp{stroke:#fff;stroke-width:1.6}.mpt{font:700 8px Inter,sans-serif;fill:#fff;text-anchor:middle}
.mk{fill:#fff;stroke:#151515;stroke-width:1.2}.mkt{font:600 6.4px Inter,sans-serif;fill:#151515;text-anchor:middle}
.mh{fill:#151515;stroke:#fff;stroke-width:1.4}.mht{font:700 7.5px Inter,sans-serif;fill:#fff;text-anchor:middle}
.msb{stroke:#151515;stroke-width:1.2;fill:none}.mst,.mno{font:500 7px Inter,sans-serif;fill:#555;text-anchor:middle}.mno{text-anchor:start}
.dtx{padding:12mm 14mm 15mm 11mm;display:flex;flex-direction:column;min-height:0}
.day h2,.dayc h2{font-size:30pt;margin-top:2.5mm}
.meta{display:flex;flex-wrap:wrap;gap:1mm 5mm;margin-top:3mm;font-size:7.3pt;color:#555}
.stops{margin-top:5mm;border-top:.35mm solid #151515}
.stops.two{column-count:2;column-gap:7mm;column-fill:auto;height:148mm}
.st{display:grid;grid-template-columns:10mm 12mm 1fr auto;gap:0 2.4mm;align-items:center;padding:1.3mm 0;border-bottom:.2mm solid #E9E6E0;break-inside:avoid}
.st .tm{font-weight:600;font-size:7.8pt}.tph{width:12mm;height:10mm;border-radius:1.4mm}
.st .bd{min-width:0}.st .bd b{font-weight:600;font-size:8.3pt}.st .no{font-style:normal;display:inline-block;min-width:3.6mm;height:3.6mm;line-height:3.6mm;border-radius:2mm;background:#151515;color:#fff;font-size:5.6pt;font-weight:700;text-align:center;margin-right:1.6mm;vertical-align:.25mm;padding:0 .6mm}
.st .bd small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:#777;font-size:6.6pt;margin-top:.3mm;line-height:1.28}
.st .tg{font-style:normal;font-size:5.8pt;letter-spacing:.1em;text-transform:uppercase;color:#E8590C;margin-left:1.6mm;font-weight:600}
.st .du{color:#151515;font-weight:500}.st .du:after{content:' · ';color:#999}.st .pr{font-weight:600;font-size:7.4pt;text-align:right;min-width:13mm;white-space:nowrap}
.st.kid{grid-template-columns:10mm 9mm 1fr auto;padding-left:5mm}.st.kid .tph{width:9mm;height:7.5mm}.st.kid .tm{color:#999;font-weight:400}.st.kid .bd b{font-weight:500}.st.kid .no{background:#fff;color:#151515;box-shadow:inset 0 0 0 .25mm #151515}
.st.syn .bd b,.st.syn .tm{color:#777;font-weight:500}.st.syn .tph{height:7.5mm}
.two .st .bd small{-webkit-line-clamp:1}
.hop{padding:.5mm 0 .5mm 24.5mm;font-size:6.2pt;color:#8a8a8a;break-inside:avoid;position:relative}
.hop:before{content:"";position:absolute;left:16mm;top:0;bottom:0;border-left:.25mm dotted #bbb}
.day .foot{left:114mm}
.dayc{display:grid;grid-template-columns:1fr 78mm}.dcx{padding:12mm 10mm 15mm 14mm}.dayc h2{font-size:22pt}.dayc .stops.two{height:160mm}
.dcr{display:grid;grid-template-rows:repeat(3,1fr);gap:3mm;padding:10mm 10mm 12mm 0}.dcr figure{display:flex;flex-direction:column;min-height:0}.gph{flex:1}.dcr figcaption{font-size:6.2pt;color:#555;margin:1.2mm 4mm 0 0}.dcr figcaption b{color:#151515}
`;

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
  if(mx){keep=METRO;METRO=mx}let html;try{html=itinPdfHTML()}finally{if(mx)METRO=keep}
  if(!w){f=document.createElement('iframe');f.setAttribute('aria-hidden','true');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0';document.body.appendChild(f);w=f.contentWindow}
  w.document.open();w.document.write(html);w.document.close();
  // the photos are backgrounds, not images: load each one first (at most 10 seconds in all) so the print waits for them
  const urls=[...new Set([...html.matchAll(/url\('([^']+)'\)/g)].map(m=>m[1].replace(/&amp;/g,'&').replace(/&#39;/g,"'")))];
  const imgs=urls.map(u=>new Promise(r=>{const im=new w.Image();im.onload=im.onerror=()=>r();im.src=u}));
  const fonts=w.document.fonts&&w.document.fonts.ready?w.document.fonts.ready:Promise.resolve();
  await Promise.race([Promise.all([...imgs,fonts]),new Promise(r=>setTimeout(r,10000))]);
  setTimeout(()=>{try{w.focus();w.print()}catch(e){toast('Could not open printing')}if(f)setTimeout(()=>f.remove(),60000)},300)}
Object.assign(ACT,{pdf:()=>{itinPdfExport()}});
