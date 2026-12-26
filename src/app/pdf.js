// ---------- the itinerary as a PDF: a printed book of the trip ----------
// One A4 landscape document in Spanish, built from the same data and helpers as the itinerary and set in the app's own typeface,
// colours and corners: the cover, the route, the chapters, a page a week (hours across, one box per stop), then city by city its
// opening and its days, each day told on its own map (pdfday.js, pdfmap.js) with the stops in order on a card.
// It is laid out in passes: the first says which maps and photos it needs, they are fetched at the size they print, and the last
// pass sets them in. The browser prints it, so everything travels inside the PDF.
const pdfEsc=x=>esc(x==null?'':String(x));
const PDF_DF=new Map();const pdfDate=(d,o)=>{o=o||{weekday:'long',day:'numeric',month:'long'};const k=JSON.stringify(o);let f=PDF_DF.get(k);if(!f){f=new Intl.DateTimeFormat('es-CO',{...o,timeZone:'UTC'});PDF_DF.set(k,f)}const v=f.format(dateOf(d)).replace(/ de /g,' ');return o.weekday&&!o.day?v.charAt(0).toUpperCase()+v.slice(1):v};
const pdfSpan=(a,b)=>String(fmtSpan(a,b)).replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g,m=>({Jan:'ene',Apr:'abr',Aug:'ago',Dec:'dic'})[m]||m.toLowerCase());
const pdfShort=c=>c?String(c.name).replace(' · ',' y '):'';
const pdfMove=i=>!!i&&(i.kind==='train'||i.kind==='flight');
const pdfN=n=>Math.round(n).toLocaleString('es-CO');
const pdfM=n=>n>=1e6?(n/1e6).toFixed(1).replace(/\.0$/,'').replace('.',',')+' M':pdfN(n);
const pdfNights=n=>n+(n===1?' noche':' noches');
const pdfTown=t=>String(t||'').replace(/\bBogota\b/g,'Bogotá').replace(/\s*·\s*/g,' y ');
// a day's name as the itinerary has it, in Spanish
const pdfDayName=d=>pdfTown(String(dayLabel(d)).replace(/^In the air · /,'En el aire, ').replace(/^Fly home$/i,'Vuelta a casa').replace(/^([^→]+?)\s*→.*→\s*([^→]+)$/,'$1 → $2'));
const pdfNorm=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/\(.*?\)/g,'').replace(/[^a-z0-9\u3040-\u9fff]+/g,' ').trim();

// ---------- a photo for everything ----------
// (pdfPics below puts them in order)
function pdfGuideMatch(i){if(typeof GD==='undefined'||!GD||!GD.places)return null;const t=pdfNorm(i.title);if(!t)return null;
  const c=cityById(i.city),ks=c?String(c.name).split(' · ').map(pdfNorm):[];
  return GD.places.find(p=>p.img&&(!ks.length||ks.includes(p.c))&&[p.n,p.wt,p.lo].some(n=>n&&pdfNorm(n)===t))||null}
function pdfGuideNear(i,m){if(typeof GD==='undefined'||!GD||!GD.places||i.lat==null)return null;let best=null,bd=m||700;
  for(const p of GD.places){if(!p.img||!p.ll)continue;const d=km(i,{lat:p.ll[0],lon:p.ll[1]})*1000;if(d<bd){bd=d;best=p}}return best}
function pdfCityPhoto(c){const u=pdfCityPhoto0(c);if(u||!c)return u;const it=T.items.find(i=>i.city===c.id&&dayOfItem(i)!=null&&i.photos&&i.photos[0]&&i.kind!=='stay');return it?it.photos[0]:''}
function pdfCityPhoto0(c){if(!c)return '';if(c.travel){const j=T.cities.indexOf(c);c=T.cities.slice(j+1).find(x=>!x.travel&&!x.open)||T.cities.slice(0,j).reverse().find(x=>!x.travel&&!x.open)}
  if(!c)return '';try{return cityPhoto(c)||''}catch(e){return ''}}
// photos already on the page, so a stand-in photo is not shown twice
const PDF_USED=new Set();
// a few kinds of stop no guide has a picture of
const PDF_EXTRA=[[/zhanxi/i,'2023_Zegarek_Citizen_CTZ-9104.jpg'],[/baima/i,'Baima_Garment_Market.jpg'],[/xuelei|fragancia/i,'Perfume_bottles_displayed_at_a_shop_near_Charminar_in_Hyderabad%2C_India.jpg'],[/pipa yuan/i,'Yuanyang_Chongqing_Hotpot_Box_Hill.jpg'],[/metro l[ií]nea/i,'Inside_a_train_of_Line_10%2C_Chengdu_Metro%2C_2017-09-15.jpg']].map(([r,f])=>[r,'https://commons.wikimedia.org/wiki/Special:FilePath/'+f+'?width=960']);
// stops the guide knows under another name, or by the dish they are for: its photo of that
const PDF_LIKE=[[/parque ol[ií]mpico|nido de p[aá]jaro/i,'Olympic Park at night'],[/casilleros/i,'Kyoto Tower'],[/show de drones/i,'Two Rivers night cruise'],[/tower of vitality/i,'Chengdu SKP'],[/puerta de wulingyuan/i,'Wulingyuan'],[/china zun/i,'CITIC Tower'],[/nanjing east road/i,'Nanjing Road'],[/qianmen/i,'Qianmen and Dashilar'],[/raffles city/i,'Raffles City Crystal'],[/guanyinqiao/i,'Guanyinqiao'],[/chongqing 1949/i,'Chongqing 1949'],[/centro c[ií]vico/i,'Civic Center (Shenzhen)'],[/casco viejo de/i,'Nanqiao Riverside Night View'],[/noche en el r[ií]o jialing/i,'Hongya Cave'],[/cambio de rostro/i,'Sichuan opera face changing'],[/palacio de verano/i,'Summer Palace'],[/panjiayuan/i,'Panjiayuan Antique Market'],[/skp-s/i,'SKP Beijing'],[/pato pek[ií]n|siji minfu/i,'Juqi Roast Duck'],[/heming/i,"Mahjong & gaiwan tea in People's Park"],[/valle de los pandas/i,'Panda keeper volunteer day'],[/longshuixia/i,'Longshuixia Fissure Gorge'],[/hotpot|liu yi shou/i,'Local Hotpot'],[/super brand mall/i,'Super Brand Mall'],[/sunflour/i,'Former French Concession: Anfu Road and Wukang Road']];
const pdfLike=i=>{const t=i&&i.title||'',m=PDF_LIKE.find(([r])=>r.test(t)),p=m&&typeof GD!=='undefined'&&GD&&GD.places&&GD.places.find(p=>p.n===m[1]);return p&&p.img||''};
const pdfExtraPhoto=i=>{const t=i&&(i.title||i.name)||'';for(const [r,u] of PDF_EXTRA)if(r.test(t))return u;return ''};
// every photo that shows a stop, best first: its own, the guide's of the same place, its Wikipedia picture, and last a sight at the very
// same spot. A walk is shown by its sights before its shops and its meals. Never the city's: a stop with no photo goes without one
function pdfPics(i,wk,kids){if(!i)return [];const th=typeof THUMB!=='undefined'?THUMB:{};
  const one=k=>{const L=[...(k.photos||[])];if(!L.length)L.push(pdfExtraPhoto(k),pdfLike(k));L.push((pdfGuideMatch(k)||{}).img);if(typeof wkT==='function')L.push(th[wkT(k.title)]);return L};
  let L;if(kids&&kids.length){const r=k=>k.kind==='food'?2:k.kind==='shop'?1:0,all=[i,...(kids||[]).filter(k=>k.id!==i.id)].sort((a,b)=>r(a)-r(b));L=[...(wk&&wk.photos||[]),wk&&pdfLike(wk),...all.flatMap(one)]}else L=[...one(i),...(wk&&wk!==i?one(wk):[])];
  if(!['food','shop'].includes(i.kind))L.push((pdfGuideNear(i,150)||{}).img);L.push(th['~'+i.id]);
  const c=pdfCityPhoto(cityById(i.city)),own=new Set(i.photos||[]);return [...new Set(L)].filter(u=>u&&!PDFP.bad.has(u)&&(u!==c||own.has(u)))}
const pdfMomPhoto=m=>pdfPics(m.i,m.wk,m.kids).find(u=>!PDF_USED.has(u))||'';
// the Wikipedia lead images the guide does not have, asked for before the book is laid out (a few seconds at most)
async function pdfThumbs(){if(typeof THUMB==='undefined'||typeof wiki!=='function')return;
  const need=[...new Set(T.items.filter(i=>dayOfItem(i)!=null&&!pdfMove(i)&&i.kind!=='stay'&&!(i.photos&&i.photos[0])&&!pdfGuideMatch(i)).map(i=>wkT(i.title)).filter(t=>t&&!(t in THUMB)))];
  for(let k=0;k<need.length;k+=20){const part=need.slice(k,k+20);try{const j=await wiki({action:'query',prop:'pageimages',piprop:'thumbnail',pithumbsize:'800',redirects:'1',titles:part.join('|')});
      const map={};(j.query.normalized||[]).concat(j.query.redirects||[]).forEach(x=>map[x.to]=x.from);part.forEach(t=>THUMB[t]='');
      Object.values(j.query.pages||{}).forEach(pg=>{let t=pg.title;while(map[t])t=map[t];if(pg.thumbnail)THUMB[t]=pg.thumbnail.source})}catch(e){return}}
  // a stop whose name finds no article: the nearest article at the same spot that has a picture
  const near=T.items.filter(i=>dayOfItem(i)!=null&&!pdfMove(i)&&i.kind!=='stay'&&i.lat!=null&&!(i.photos&&i.photos[0])&&!pdfGuideMatch(i)&&!THUMB[wkT(i.title)]&&!pdfPics(i).length&&!(('~'+i.id) in THUMB));
  for(let k=0;k<near.length;k+=3)await Promise.all(near.slice(k,k+3).map(async i=>{try{const j=await wiki({action:'query',generator:'geosearch',ggscoord:i.lat+'|'+i.lon,ggsradius:'250',ggslimit:'6',prop:'pageimages',piprop:'thumbnail',pithumbsize:'800'});
      const pg=Object.values(j.query&&j.query.pages||{}).filter(p=>p.thumbnail&&!/\.svg|station|platform|lobby|metro|rail_transit/i.test(p.thumbnail.source)).sort((a,b)=>(a.index||0)-(b.index||0))[0];THUMB['~'+i.id]=pg?pg.thumbnail.source:''}catch(e){}}));
  try{localStorage.setItem('trip-thumbs',JSON.stringify(THUMB))}catch(e){}}

// ---------- the day ----------
function pdfDayTotal(d){let t=0;try{t=lkDayItems(d).filter(i=>i.kind!=='food').reduce((a,i)=>a+(eachCost(i)||0),0)+dayMetro(d).reduce((a,x)=>a+(x.cop||0),0)}catch(e){}return t}
function pdfStayName(i){const n=stayShort(i);if(!/^https?:|www\.|\.com\b/i.test(n))return n;return 'Hotel en '+pdfShort(cityById(i.city))}
function pdfStayOf(c){return c&&!c.travel?T.items.find(i=>i.kind==='stay'&&i.city===c.id&&(!i.grp||isChosen(i)))||null:null}
// the streets of every walk and taxi ride, and the walks at each end of a metro ride, found before the maps are drawn (map.js finds them
// on the road tiles; after ms milliseconds a way not found yet is drawn straight). on(share done) as they come
async function pdfRoutes(ms,lend,stop,on){if(typeof solveRoutes!=='function')return;for(const [k,v] of ROUTES)if(v&&v.fail)ROUTES.delete(k);
  const t0=Date.now(),left=()=>Date.now()-t0<ms&&!stop(),wait=t=>new Promise(r=>setTimeout(r,t));let all=1;
  // the live map clears the queue when it redraws, so ask again until every way is found or known to fail
  for(let pass=0;pass<6&&left();pass++){lend(()=>{for(let d=1;d<=tripDays();d++)try{pdfDay(d)}catch(e){}});await wait(120);if(!RWANT.length&&!RBUSY)break;all=Math.max(all,RWANT.length+1);
    while(left()&&(RWANT.length||RBUSY)){if(!RBUSY)solveRoutes();await wait(200);on(Math.min(1,1-RWANT.length/all))}}}
// a city's photos: its own, then the guide's best places there, for days and strips that would otherwise repeat one picture
function pdfCityPics(c){const out=[];const add=u=>{if(u&&!out.includes(u))out.push(u)};add(pdfCityPhoto(c));
  if(c&&c.travel){const j=T.cities.indexOf(c);c=T.cities.slice(j+1).find(x=>!x.travel&&!x.open)||c}
  if(c&&typeof GD!=='undefined'&&GD&&GD.places){const ks=String(c.name).split(' · ').map(pdfNorm);GD.places.filter(p=>p.img&&ks.includes(p.c)).sort((a,b)=>(b.uq||0)-(a.uq||0)).forEach(p=>add(p.img))}
  return out}
// a travel day drawn as its legs: where the trains and flights leave from and land, on the land when it is all in Asia
function pdfLegEnds(i){const A=tdEnd(i),B=tdEnd(i,1);const ll=x=>x&&x.lat!=null&&x.lon!=null?{lat:+x.lat,lon:+x.lon,n:x.city||x.name||''}:null;
  let a=ll(A),b=ll(B);if(!a&&typeof apLL==='function'){const q=apLL(i.from);if(q)a={lon:q[0],lat:q[1],n:i.from}}if(!b&&typeof apLL==='function'){const q=apLL(i.to);if(q)b={lon:q[0],lat:q[1],n:i.to}}
  return a&&b?{a,b}:null}
// photos that show the wrong season for a June trip, swapped for summer ones
const PDF_SWAP={'Ueno_park.jpg':'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/be/Shinobazu_pond_%40_Ueno_Park_%2814273619522%29.jpg/960px-Shinobazu_pond_%40_Ueno_Park_%2814273619522%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail','Sumida_Park.jpg':'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2d/Sumida_River_%2B_Tokyo_Skytree_%40_Asakusa_%2813824463095%29.jpg/960px-Sumida_River_%2B_Tokyo_Skytree_%40_Asakusa_%2813824463095%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'};
const pdfSwap=u=>{if(!u)return u;for(const k in PDF_SWAP)if(u.includes('/'+k+'/')||u.endsWith('/'+k))return PDF_SWAP[k];return u};
function pdfDayParts(M){const {ds,NUM,hops}=M,segs=[];let cur=[];
  ds.forEach((i,k)=>{const h=hops[k];if(k&&h&&(h.mode==='far'||h.mode==='move'&&h.km>(h.mv&&h.mv.trip?20:40))){segs.push(cur);cur=[]}cur.push(k)});if(cur.length)segs.push(cur);
  const cnt=s=>s.filter(k=>NUM[k]).length,mx=Math.max(0,...segs.map(cnt)),need=mx>=2?2:1;
  // a side of the day with a single stop (a stop on the way) is not worth its own map: it joins the next page's list
  const parts=[];let pend=[];for(const sg of segs){if(cnt(sg)>=need){parts.push({L:pend.concat(sg),Mp:sg});pend=[]}else pend=pend.concat(sg)}
  if(pend.length&&parts.length)parts[parts.length-1].L=parts[parts.length-1].L.concat(pend);
  return parts}
// the hotel's name on its own, without what follows it on the booking page
const pdfShortStay=i=>String(pdfStayName(i)).replace(/\s*[\(（].*$/,'').replace(/\s*[|·,].*$/,'').trim()||'Hotel';
function pdfEndOf(i,M,k){const t=toMin(i.t);if(t==null)return null;let e=t+(i.dur||45);const W0=M&&M.WK&&M.WK[k];
  if(W0&&!W0.cont)for(const x of T.items)if(x.walk===W0.w.id&&x.id!==W0.w.id&&dayOfItem(x)===M.d&&toMin(x.t)!=null)e=Math.max(e,toMin(x.t)+(x.dur||20));return e}
// a title for print: a bracket in Chinese or Japanese script goes (the Latin name is enough), and a long one loses its bracket
const pdfTitle=(t,n)=>{t=String(t||'').replace(/\s*[\(（][^)）]*[\u3040-\u30ff\u3400-\u9fff][^)）]*[\)）]/g,'').trim();if(t.length>n)t=t.replace(/\s+[\(（][^)）]*[\)）]/g,'').trim();return t};
const pdfName=t=>pdfTitle(String(t||''),42).replace(/\s*[:：].*$/,'').replace(/\s*\((por fuera|opcional|optional|el [^)]*)\)/ig,'').replace(/^(Almuerzo|Cena|Desayuno)\s*·\s*/i,'').trim();
const pdfJoin=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' y '+a[a.length-1];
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
const pdfMomDur=m=>{if(m.ty!=='stop'&&m.ty!=='loose')return 0;let d=m.i.dur||45;if(m.wk&&m.kids.length){const t0=toMin(m.i.t),e=Math.max(...m.kids.map(x=>(toMin(x.t)??0)+(x.dur||20)));if(t0!=null&&e>t0)d=Math.max(d,e-t0)}return d+(m.i.kind==='food'?-20:0)};

// ---------- photos at the size they print ----------
// Each photo is fetched from the smallest copy that is sharp enough, cut to its frame and kept as a JPEG at 220 dots per inch, so the
// file stays small and the print never waits for the network. A server that does not allow that has its picture used as it is.
const PDFP={want:new Map(),url:new Map(),bad:new Set()},PDF_DPI=220;
function pdfSrcs(u,px){u=pdfSwap(u);if(!u)return [];
  const o=/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/[^/]+\/)([0-9a-f]\/[0-9a-f]{2}\/)([^/?]+\.(?:jpe?g|png))$/i.exec(u);if(o)u=`${o[1]}thumb/${o[2]}${o[3]}/960px-${o[3]}`;
  const m=/^(https:\/\/(?:upload|thumb)\.wikimedia\.org\/.*\/thumb\/.*\/)\d+px-([^/?]+)/.exec(u);if(!m)return [u];
  const S=[250,500,960,1280,1920],k=S.findIndex(w=>w>=px*.8),i=k<0?S.length-1:k;return [...new Set([S[i],S[Math.max(1,i-1)]].map(w=>m[1]+w+'px-'+m[2]).concat(u))]}
function pdfPhoto(u,cls,w,h){let bg='';if(u&&!PDFP.bad.has(u)){const key=[u,w.toFixed(1),h.toFixed(1)].join('|'),got=PDFP.url.get(key);if(got)bg=`;background-image:url('${pdfEsc(got)}')`;else PDFP.want.set(key,{u,w,h})}
  return `<div class="ph ${cls||''}" style="width:${w.toFixed(2)}mm;height:${h.toFixed(2)}mm${bg}"></div>`}
async function pdfFetchPhoto(u){for(let k=0;k<3;k++){try{const r=await fetch(u,{signal:AbortSignal.timeout(15000)});if(r.ok)return await createImageBitmap(await r.blob());if(r.status!==429&&r.status<500)return null}
    catch(e){return new Promise(res=>{const im=new Image();im.onload=()=>res({plain:u});im.onerror=()=>res(null);setTimeout(()=>res(null),12000);im.src=u})}
    await new Promise(r=>setTimeout(r,1500*(k+1)))}return null}
// every photo asked for so far, a few at a time; on(done,all) after each
async function pdfPhotos(on,stop){const by=new Map();for(const [key,x] of PDFP.want){if(!by.has(x.u))by.set(x.u,[]);by.get(x.u).push([key,x])}PDFP.want.clear();
  const Q=[...by],all=Q.length;let done=0;const one=async()=>{while(Q.length&&!(stop&&stop())){const [u,L]=Q.shift(),px=Math.max(...L.map(([,x])=>x.w/25.4*PDF_DPI));let im=null;for(const s of pdfSrcs(u,px)){im=await pdfFetchPhoto(s);if(im)break}
      if(!im)PDFP.bad.add(u);else if(im.plain)for(const [key] of L)PDFP.url.set(key,im.plain);
      else{for(const [key,x] of L){const a=x.w/x.h,iw=im.width,ih=im.height,cw=Math.min(iw,ih*a),ch=cw/a,W=Math.max(1,Math.round(Math.min(cw,x.w/25.4*PDF_DPI))),cv=document.createElement('canvas');cv.width=W;cv.height=Math.max(1,Math.round(W/a));const c2=cv.getContext('2d');c2.imageSmoothingQuality='high';
          // an upright photo in a wide frame keeps its upper part, where the tower's top and the faces are
          c2.drawImage(im,(iw-cw)/2,(ih-ch)*(ih>iw?.3:.5),cw,ch,0,0,cv.width,cv.height);PDFP.url.set(key,cv.toDataURL('image/jpeg',W>1200?.8:.84))}im.close()}
      if(on)on(++done,all)}};
  await Promise.all(Array.from({length:6},one))}

// ---------- pages ----------
const pdfFoot=(n,label)=>`<div class="foot"><span>${pdfEsc(T.name||'Itinerario')}</span><span>${pdfEsc(label||'')}</span><b>${n}</b></div>`;
function pdfCover(){const n=tripDays(),cs=T.cities.filter(c=>!c.travel&&!c.open),hero=cs.map(pdfCityPhoto).find(u=>u&&!PDFP.bad.has(u))||'';
  return `<section class="pg cover">${pdfPhoto(hero,'cvph',281,194)}<div class="cvsh"></div><div class="cvt"><h1>${pdfEsc(T.name||'Viaje')}</h1><p>${pdfEsc(pdfDate(1,{day:'numeric',month:'long'}))} al ${pdfEsc(pdfDate(n,{day:'numeric',month:'long',year:'numeric'}))}</p>
    <div class="cvb"><span>${pdfEsc(cs.map(pdfShort).join(', '))}</span><span>${pdfEsc(pdfJoin((T.people||[]).map(p=>p.name)))}</span></div></div></section>`}

// ---------- page 2: the whole route on the app's map ----------
// each leg a board line (orange train, blue plane) with its vehicle riding it; each city a numbered station and a card with its photo,
// joined to its station by a line in its colour
function pdfRoute(pn){const W=1100,H=778,cs=T.cities.filter(c=>!c.travel&&!c.open&&c.lat!=null);if(!cs.length)return '';
  const n=tripDays(),st=cityStarts(),nights=cs.reduce((a,c)=>a+c.nights,0);let te=null;try{te=tripEach()}catch(e){}
  const v=pdfFit(cs.map(c=>[+c.lon,+c.lat]),W,H,[430,175,W-170,H-150],7.2,3),B=pdfBook(W,H);B.add([0,0,350,300]);
  // two cities too close to tell apart at this scale stand side by side
  const XY=new Map(cs.map(c=>[c.id,v.P(+c.lon,+c.lat)])),P=c=>XY.get(c.id);
  for(let k=0;k<40;k++)for(let a=0;a<cs.length;a++)for(let b=a+1;b<cs.length;b++){const p=P(cs[a]),q=P(cs[b]),dx=q[0]-p[0],dy=q[1]-p[1],d=Math.hypot(dx,dy)||1;if(d<40){const m=(40-d)/2+.5;p[0]-=dx/d*m;p[1]-=dy/d*m;q[0]+=dx/d*m;q[1]+=dy/d*m}}
  const legs=[];for(let j=1;j<cs.length;j++){const a=cs[j-1],b=cs[j];let L=null;try{L=legInto(b)}catch(e){}const p=P(a),q=P(b);legs.push({mode:L&&L.mode==='flight'?'flight':'train',Q:octi(p,q,Math.abs(q[1]-p[1])>Math.abs(q[0]-p[0]),30).map(z=>[z[0],z[1]])})}
  try{sideBySide(legs.map(l=>l.Q))}catch(e){}
  let svg='',top='',lead='';
  const soft=(Q,r)=>{for(let s=1;s<Q.length;s++){const a=Q[s-1],b=Q[s],m=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/10);for(let t=0;t<=m;t++){const x=a[0]+(b[0]-a[0])*t/m,y=a[1]+(b[1]-a[1])*t/m;B.add([x-r,y-r,x+r,y+r],1)}}};
  // the flights out and home run off the page, each with its plane and a label at the edge
  const fo=T.items.find(i=>i.city==='out'&&i.kind==='flight'&&inPlan(i)),fh=T.items.find(i=>i.city==='home'&&i.kind==='flight'&&inPlan(i)),home=f=>f?pdfTown(apCity(f)):'casa';
  const edge=(c,dir,f)=>{if(!c)return;const [x,y]=P(c),e=dir==='r'?[W+20,y]:[x-(y+20)*.55,-20],Q=octi([x,y],e,false,30).map(z=>[z[0],z[1]]);svg+=pdfBoard(Q,'flight',8,true);soft(Q,9);
    const lab=dir==='r'?'Desde '+home(fo&&fo.from):'Regreso a '+home(fh&&fh.to),sub=f?pdfDate(dayOfItem(f)||1,{day:'numeric',month:'short'}).replace('.','')+(f.t?', '+f.t:''):'',w=(pdfTW(lab,9.4,700)+pdfTW(sub,7.6,700)+12.4)/PX,h=27,x0=dir==='r'?W-22-w:Math.max(370,e[0]+34),y0=dir==='r'?y-52-h:20;B.add([x0,y0,x0+w,y0+h]);
    top+=`<span class="tag" style="${pdfAt(x0,y0)};--pc:${FLIGHTC}">${ic('plane',11,2.4)}<b>${pdfEsc(lab)}</b><i>${pdfEsc(sub)}</i></span>`};
  edge(cs.find(c=>c.country==='Japan')||cs[0],'r',fo);edge(cs[cs.length-1],'t',fh);
  for(const l of legs){svg+=pdfBoard(l.Q,l.mode,8,true);soft(l.Q,9)}
  for(const c of cs){const [x,y]=P(c);B.add([x-19,y-19,x+19,y+19])}
  const CW=132,CH=116,cards=[];cs.forEach((c,j)=>{const [x,y]=P(c);let best=null;
    for(const rd of [6,24,48,80,120,170,230])for(let t=0;t<16;t++){const th=t/16*Math.PI*2,cx=x+Math.cos(th)*(CW/2+20+rd),cy=y+Math.sin(th)*(CH/2+20+rd),r=[cx-CW/2,cy-CH/2,cx+CW/2,cy+CH/2];if(!B.in(r,22))continue;
      const qx=Math.max(r[0],Math.min(r[2],x)),qy=Math.max(r[1],Math.min(r[3],y));let cost=B.cost([r[0]-6,r[1]-6,r[2]+6,r[3]+6])*10+Math.hypot(qx-x,qy-y)*3;
      for(let s=1;s<10;s++){const px=x+(qx-x)*s/10,py=y+(qy-y)*s/10;if(B.R.some(b=>!b.soft&&px>b[0]&&px<b[2]&&py>b[1]&&py<b[3]&&!(x>b[0]&&x<b[2]&&y>b[1]&&y<b[3])))cost+=4000;if(B.R.some(b=>b.soft&&px>b[0]&&px<b[2]&&py>b[1]&&py<b[3]&&Math.hypot(px-x,py-y)>40))cost+=90}
      if(!best||cost<best.cost)best={r,cost,q:[qx,qy]}}
    if(!best)return;B.add(best.r);const col=pdfDeep(c.color),r=best.r,s=st[c.id],d=`M${pdfF(x)} ${pdfF(y)}L${pdfF(best.q[0])} ${pdfF(best.q[1])}`;
    lead+=`<path d="${d}" stroke="#fff" stroke-width="6" ${PRC}/><path d="${d}" stroke="${col}" stroke-width="2.6" ${PRC}/>`;soft([[x,y],best.q],4);
    cards.push(`<div class="rc" style="${pdfAt(r[0],r[1])};width:${pdfMm(CW)}mm;height:${pdfMm(CH)}mm">${pdfPhoto(pdfCityPhoto(c),'',CW*PX-2.4,18.6)}<b>${pdfEsc(pdfShort(c))}</b><small><em style="color:${col}">${pdfEsc(pdfSpan(s,s+c.nights))}</em>${pdfNights(c.nights)}</small></div>`)});
  svg+=lead;for(const c of cs){const [x,y]=P(c);svg+=`<circle cx="${pdfF(x)}" cy="${pdfF(y)}" r="14" fill="${pdfDeep(c.color)}" stroke="#fff" stroke-width="3.4"/><text class="rn" x="${pdfF(x)}" y="${pdfF(y+4.9)}">${cs.indexOf(c)+1}</text>`}
  const modes=new Set(legs.map(l=>l.mode));if(fo||fh)modes.add('flight');
  const panel=`<div class="dc rp"><div class="dct"><b>La ruta</b><span>${pn}</span></div><h2>${pdfEsc(T.name||'Viaje')}</h2><p>${pdfEsc(pdfDate(1,{day:'numeric',month:'long'}))} al ${pdfEsc(pdfDate(n,{day:'numeric',month:'long',year:'numeric'}))}</p>
    <div class="facts"><div><b>${n}</b>días</div><div><b>${cs.length}</b>ciudades</div><div><b>${nights}</b>noches</div></div>${te&&te.total?`<p class="rpm"><b>${pdfM(te.total)}</b> COP por persona</p>`:''}
    <div class="rl">${modes.has('train')?`<span><i style="background:${TRAINC}"></i>Tren</span>`:''}${modes.has('flight')?`<span><i style="background:${FLIGHTC}"></i>Vuelo</span>`:''}</div></div>`;
  return `<section class="pg map">${pdfFrame(v,svg,top+cards.join('')+panel)}</section>`}

// ---------- page 3: the chapters, a city each, three across ----------
function pdfChapters(pn){const cs=T.cities.filter(c=>!c.travel&&!c.open),st=cityStarts(),n=cs.length,rows=Math.ceil(n/3)||1,CH=(210-14-15.5-7-17-(rows-1)*5)/rows,W=(269-12)/3,PH=Math.min(CH-9.4,62);
  const cards=cs.map((c,j)=>{const s=st[c.id],stay=pdfStayOf(c),seen=new Set(),its=Array.from({length:c.nights},(_,k)=>s+k).flatMap(d=>{const M=pdfDay(d);return pdfMoments(M,M.ds.map((x,k)=>k))}).filter(m=>m.ty==='stop'&&m.i.city===c.id&&m.i.kind!=='food').sort((a,b)=>pdfMomDur(b)-pdfMomDur(a)).map(m=>pdfPlain(m.wk?m.wk.title:m.i.title)).filter(x=>x&&!seen.has(x)&&seen.add(x)).filter((x,k,a)=>!a.some((y,q)=>q!==k&&y.length>x.length&&y.toLowerCase().includes(x.toLowerCase())));
    let hl='',m=0;for(const x of its){const t=hl?hl+', '+x:x;if(m<4&&pdfTW(t,7.4,400)<W-1){hl=t;m++}}
    const mv=j?dayMoves(s).concat(dayMoves(s-1)).find(m=>m.city===c.id)||dayMoves(s)[0]||dayMoves(s-1).slice(-1)[0]:null,leg=mv?`<em>${ic(mv.kind==='flight'?'plane':'train',9,2.4)}${mv.kind==='flight'?'Vuelo':'Tren'}${mv.dur?' de '+durTxt(mv.dur):''}</em>`:'';
    return `<figure class="cc" style="height:${(PH+9.4).toFixed(2)}mm">${pdfPhoto(pdfCityPhoto(c),'',W,PH)}<div class="ccs" style="height:${PH.toFixed(2)}mm"><i class="no" style="background:${pdfDeep(c.color)}">${j+1}</i><b>${pdfEsc(pdfShort(c))}</b><span>${pdfEsc(pdfSpan(s,s+c.nights))}, ${pdfNights(c.nights)}</span></div>
      <figcaption><p><b>${ic('bed',9,2.4)}${pdfEsc(stay?pdfShortStay(stay):'Hotel por definir')}</b>${leg}</p><p>${pdfEsc(hl||'Tiempo libre')}</p></figcaption></figure>`}).join('');
  return `<section class="pg in"><header class="hd"><h2>El viaje en ${n} capítulos</h2><p>${tripDays()} días</p></header><div class="ccg">${cards}</div>${pdfFoot(pn,'Los capítulos')}</section>`}
const pdfPlain=t=>pdfName(t).replace(/\s*[(（].*?[)）]/g,'').trim();

// ---------- a page a week: the Week view as a printed timetable ----------
// A row a day, with its photo, and the hours across. Each stop is one box where it starts, as wide as its name needs; the darker part is
// as long as the stop lasts. A box goes on a second line only when it would touch the one before. The evening is tinted from sunset on
function pdfWeek(days,wn,pn){const LW=47,GW=269-LW,XE=269,TP=7.2,TS=7;
  let m0=8*60;for(const d of days)for(const i of T.items)if(dayOfItem(i)===d&&i.t&&(!i.grp||isChosen(i))&&!pdfMove(i)&&i.kind!=='stay'){const s=toMin(i.t);if(s!=null&&s>=300)m0=Math.min(m0,s)}
  const H0=Math.max(6,Math.min(8,Math.floor(m0/60))),H1=24,X=m=>LW+(Math.max(H0*60,Math.min(H1*60,m))-H0*60)/((H1-H0)*60)*GW;
  const ink=k=>k==='shop'||k==='photo'?'#0E7490':(KIND[k]||KIND.other).fg;
  const items=d=>{const L=[];for(const x of (typeof landOn==='function'?landOn(d):[])){if(x.i.grp&&!isChosen(x.i))continue;if(x.end>H0*60)L.push({i:x.i,s:H0*60,e:x.end,air:1})}
    for(const i of T.items){if(dayOfItem(i)!==d||(i.grp&&!isChosen(i))||i.kind==='ride'||(i.walk&&!isWalkHead(i))||i.home)continue;const s=toMin(i.kind==='stay'?checkInAt(i):i.t);if(s==null)continue;let e=s+Math.max(i.kind==='stay'?30:(i.dur||(isWalkHead(i)?90:60)),15);
      if(pdfMove(i))try{const z=mvArr(i);if(z){const a=toMin(z.t)+(z.dp?1440:0);if(a>s)e=a}}catch(er){}
      if(isWalkHead(i))for(const x of T.items)if(x.walk===i.id&&x.id!==i.id&&toMin(x.t)!=null)e=Math.max(e,toMin(x.t)+(x.dur||20));
      if(e>H0*60)L.push({i,s:Math.max(s,H0*60),e:Math.min(e,H1*60)})}
    for(const b of L){const i=b.i,mv=pdfMove(i),wk=isWalkHead(i);b.mv=mv;b.wk=wk;b.col=mv?(i.kind==='flight'?FLIGHTC:pdfDeep(TRAINC)):wk?KIND.walk.fg:ink(i.kind);b.icn=mv?(i.kind==='flight'?'plane':'train'):wk?'walk':(KIND[i.kind]||KIND.other).icon;
      b.nm=mv?`${i.from} → ${i.to}`:i.kind==='stay'?pdfShortStay(i):pdfPlain(i.title);b.tm=i.kind==='stay'?(checkInAt(i)||''):i.t||'';if(mv){let a='';try{const z=mvArr(i);if(z)a=z.t}catch(e){}b.tm=b.air?'llega '+toHHMM(b.e%1440):(i.t||'')+(a?' a '+a:'')}}
    return L.sort((a,b)=>a.s-b.s||b.e-a.e)};
  const need=(b,n)=>{const w0=pdfTW(b.tm,TS,600)+5.2;for(let w=Math.max(12,w0);w<44;w+=.8){const L=pdfWrap(b.nm,TP,700,w-2.4);if(L.length<=n&&L.every(x=>pdfTW(x,TP,700)<=w-2.2))return w}return 44};
  // the day's boxes on as few lines as they need, their names on two or on three lines, whichever makes the shorter row
  const lay=(L,n,pad)=>{const tr=[],BH=2+n*2.95+2.9;for(const b of L){b.w=Math.max(X(b.e)-X(b.s),need(b,n));b.x=Math.max(LW,Math.min(X(b.s),XE-b.w));let k=tr.findIndex(e=>e<=b.x-.5);
      // a little late rather than a line lower
      if(k<0){const j=tr.findIndex(e=>e<=b.x+3&&e+.6+b.w<=XE);if(j>=0){k=j;b.x=tr[j]+.6}}
      if(k<0){k=tr.length;tr.push(0)}tr[k]=b.x+b.w;b.T=k}return {L:L.map(b=>({...b})),n,BH,k:Math.max(1,tr.length),h:Math.max(12.8+pad,pad+Math.max(1,tr.length)*(BH+.7))}};
  // a full week closes up a little to stay on one page; one that still does not fit is split in two halves. What room is left makes the rows taller
  const AV=156,sum=ks=>ks.reduce((a,k)=>a+DB[k].h,0),all=days.map((d,k)=>k);let DB=[];for(const pad of [2.4,1.2,.4]){DB=days.map(d=>{const L=items(d),two=lay(L,2,pad);if(two.k<2)return two;const three=lay(L,3,pad);return three.h<two.h-1?three:two});if(sum(all)<=AV)break}
  const h=Math.ceil(days.length/2),groups=sum(all)<=AV?[all]:[all.slice(0,h),all.slice(h)];
  const used=new Set(),kinds=new Set();
  const row=(k,h)=>{const d=days[k],c=cityOnDay(d),col=pdfDeep(c?c.color:'#1b1a19'),{L,BH}=DB[k],ss=sunsetOn(d),pad=(h-DB[k].k*(BH+.7)+.7)/2,hero=pdfHero(d,used);if(hero)used.add(hero);
    const bx=L.map(b=>{const y=pad+b.T*(BH+.7),dw=X(b.e)-X(b.s);kinds.add(b.mv?b.i.kind:b.wk?'walk':b.i.kind);const pw=BH-1.6,u=!b.mv&&b.i.kind!=='stay'&&b.w>=need(b,DB[k].n)+pw+1?pdfPics(b.i,b.wk?b.i:null,b.wk?walkKids(b.i):null)[0]:'';
      return `<div class="wb${b.mv?' mv':''}" style="left:${b.x.toFixed(2)}mm;top:${y.toFixed(2)}mm;width:${b.w.toFixed(2)}mm;height:${BH.toFixed(2)}mm;--kc:${b.col}">${b.mv?'':`<i style="width:${Math.min(b.w,dw).toFixed(2)}mm"></i>`}${u?pdfPhoto(u,'',pw,pw):''}<span><b>${pdfEsc(b.nm)}</b><small>${ic(b.icn,8,2.4)}${pdfEsc(b.tm)}</small></span></div>`}).join('');
    const pc=t=>Math.max(0,Math.min(100,(t-H0*60)/((H1-H0)*60)*100)).toFixed(1)+'%',free=!L.some(b=>!b.mv&&b.i.kind!=='stay')&&!L.some(b=>b.mv);
    return `<div class="wr" style="height:${h.toFixed(2)}mm">${ss!=null&&ss/60>H0?`<i class="wev" style="left:${LW}mm;width:${GW}mm;background:linear-gradient(90deg,rgba(255,170,90,0) ${pc(ss-110)},rgba(255,150,90,.13) ${pc(ss)},rgba(96,110,170,.12) ${pc(ss+75)},rgba(70,86,150,.13) 100%)"></i>`:''}
      <div class="wd">${pdfPhoto(hero,'',19,h-2.4)}<div><b style="color:${col}">${d}</b><em>${pdfEsc(pdfDate(d,{weekday:'short',day:'numeric',month:'short'}).replace(/[.,]/g,''))}</em><small>${pdfEsc(pdfCut(pdfDayName(d),7,400,22.5,Math.max(1,Math.floor((h-12.6)/3))))}</small></div></div>${bx}${free&&c&&!c.travel?`<span class="wfree" style="left:${LW+2}mm">Día libre en ${pdfEsc(pdfShort(c))}</span>`:''}</div>`};
  const hrs=Array.from({length:H1-H0+1},(_,k)=>H0+k),names={place:'Lugar',food:'Comida',shop:'Compras',walk:'Paseo a pie',stay:'Hotel',train:'Tren',flight:'Vuelo'};
  return groups.map((ks,gi)=>{const tot=sum(ks),more=Math.min(5,Math.max(0,(AV-tot)/ks.length));kinds.clear();const rows=ks.map(k=>row(k,DB[k].h+more)).join('');
    return `<section class="pg in"><header class="hd"><h2>${pdfEsc(pdfSpan(days[ks[0]],days[ks[ks.length-1]]))}</h2><p>Semana ${wn}${groups.length>1?`, página ${gi+1} de ${groups.length}`:''}</p></header>
    <div class="wg"><div class="wax">${hrs.map(hh=>`<span style="left:${X(hh*60).toFixed(2)}mm">${hh%24}</span>`).join('')}</div><div class="wln">${hrs.slice(0,-1).map(hh=>`<i style="left:${X(hh*60).toFixed(2)}mm"></i>`).join('')}</div>${rows}</div>
    <div class="wlg">${Object.keys(names).filter(k=>kinds.has(k)).map(k=>`<span><em style="color:${k==='train'?pdfDeep(TRAINC):k==='flight'?FLIGHTC:k==='walk'?KIND.walk.fg:ink(k)}">${ic(k==='train'?'train':k==='flight'?'plane':k==='walk'?'walk':(KIND[k]||KIND.other).icon,11,2.4)}</em>${names[k]}</span>`).join('')}<span><i class="wdk"></i>La parte oscura es lo que dura</span></div>${pdfFoot(pn+gi,'Semana '+wn)}</section>`})}
// the photo of a day: its first stop's, one not used on this page yet; a day of travel shows where it is going
function pdfHero(d,used){const has=u=>u&&!PDFP.bad.has(u)&&!(used&&used.has(u)),its=T.items.filter(i=>dayOfItem(i)===d&&(!i.grp||isChosen(i))).sort((a,b)=>(toMin(a.t)??0)-(toMin(b.t)??0)),st=its.filter(i=>!pdfMove(i)&&!['stay','ride'].includes(i.kind)&&!i.home);
  // the day's face is a sight, then anything else it has; a stand-in photo (a watch for the street of watches) comes last
  const ex=u=>PDF_EXTRA.some(e=>e[1]===u);for(const L of [st.filter(i=>!['food','other'].includes(i.kind)),st])for(const i of L)for(const u of pdfPics(i))if(has(u)&&!ex(u))return u;for(const i of st)for(const u of pdfPics(i))if(has(u))return u;return pdfCityPics(cityOnDay(d)).find(has)||''}

// ---------- a city's opening: its colour, its name, its days in a few words, its photo to the edge and four of its best moments ----------
function pdfCityOpen(c,pn){const st=cityStarts(),s=st[c.id],stay=pdfStayOf(c),idx=T.cities.filter(x=>!x.travel&&!x.open).indexOf(c)+1;
  // its days, and the morning of the day it is left
  const all=Array.from({length:c.nights+1},(_,k)=>s+k).filter(d=>d<=tripDays()).map(d=>{const M=pdfDay(d);return {d,ms:pdfMoments(M,M.ds.map((x,k)=>k)).filter(m=>(m.ty==='stop'||m.ty==='loose')&&m.i.city===c.id)}}).filter(x=>x.ms.length||x.d<s+c.nights),mine=m=>m.ty==='stop'&&m.i.city===c.id&&m.i.kind!=='food';
  const cover=[pdfCityPhoto(c),...pdfCityPics(c)].find(u=>u&&!PDFP.bad.has(u))||'',pk=[],key=u=>String(u).replace(/[?#].*$/,'').replace(/^.*\/([^/]+)$/,'$1').replace(/^\d+px-/,'');
  for(const x of all)for(const m of x.ms){if(!mine(m))continue;const u=pdfPics(m.i,m.wk,m.kids).find(u=>key(u)!==key(cover)&&!pk.some(q=>key(q.u)===key(u)));if(u)pk.push({u,ex:PDF_EXTRA.some(e=>e[1]===u),nm:pdfPlain(m.wk?m.wk.title:m.i.title),d:x.d,dur:pdfMomDur(m),t:m.t})}
  const best=pk.sort((a,b)=>a.ex-b.ex||b.dur-a.dur).slice(0,4).sort((a,b)=>a.d-b.d||(a.t??0)-(b.t??0));
  const strip=best.length<2?'':best.map(q=>`<figure>${pdfPhoto(q.u,'',36.8,27)}<b>${pdfEsc(pdfCut(q.nm,8,700,35.4,2))}</b><small>Día ${q.d}</small></figure>`).join('');
  // each day's stops in order, as many as three lines hold
  const lands=d=>{for(const m of [...dayMoves(d-1),...dayMoves(d)].reverse()){const a=mvArr(m);if(a&&cityOnDay(d)===c&&dayOfItem(m)+(a.dp||0)===d)return 'Llegada a las '+a.t}return ''};
  const said=x=>{const dt=pdfDate(x.d,{weekday:'short',day:'numeric',month:'short'}).replace(/[.,]/g,''),nn=[...new Set(x.ms.map(m=>pdfPlain(m.wk?m.wk.title:m.i.title)))],fit=t=>pdfWrap(dt+'  '+t,8.4,500,83).length<=3;let t='',k=0;
    for(;k<nn.length;k++){const y=t?t+', '+nn[k]:nn[k],rest=nn.length-k-1;if(!fit(y+(rest?` y ${rest} más`:'')))break;t=y}if(k<nn.length)t+=` y ${nn.length-k} más`;return `<em>${pdfEsc(dt)}</em>${pdfEsc(t||lands(x.d)||'Tiempo libre')}`};
  const line=all.map(x=>`<li><b>${x.d}</b><p>${said(x)}</p></li>`).join('');
  return `<section class="pg open" style="--cc:${pdfDeep(c.color)}">${pdfPhoto(cover,'opph',176,210)}<div class="opb"><div class="opn">${idx}</div><h2>${pdfEsc(pdfShort(c))}</h2><p class="opm">${pdfEsc(pdfSpan(s,s+c.nights))}, ${pdfNights(c.nights)}${stay?', '+pdfEsc(pdfShortStay(stay)):''}</p><ul class="n${all.length}">${line}</ul></div><div class="ops">${strip}</div>${pdfFoot(pn,'Capítulo '+idx)}</section>`}

// ---------- a day: its card with the stops in order, over its map ----------
// how tall a piece of the book is, in mm, set in the book's own styles out of sight
const PDFH={box:null};
function pdfHigh(html){if(!PDFH.box||!PDFH.box.isConnected){const h=document.createElement('div');h.setAttribute('aria-hidden','true');h.style.cssText='position:fixed;left:-9999px;top:0;width:0;height:0;overflow:hidden';const r=h.attachShadow({mode:'open'});r.innerHTML=`<style>${pdfCSS()}</style><div class="bk"></div>`;document.body.append(h);PDFH.box=h}
  const b=PDFH.box.shadowRoot.querySelector('.bk');b.innerHTML=html;const x=b.firstElementChild.getBoundingClientRect().height*25.4/96;b.innerHTML='';return x}
const pdfVia=h=>{if(!h||h.min==null||h.mode==='move'||h.mode==='far')return '';return `<em>${ic(h.mode==='metro'?'metro':h.mode==='didi'?'taxi':'walk',9,2.4)}${durTxt(Math.round(h.min))}</em>`};
function pdfCard(d,M,ms,o){const c=M.c,col=pdfDeep(c?c.color:'#1b1a19'),ss=sunsetOn(d),wx=c&&!c.travel?wxOf(c.name):null,R=[],seen=new Set(),far=k=>[k,k+1].some(j=>M.hops[j]&&M.hops[j].mode==='far');
  const htl=(nm,t,via,pre)=>R.push({cls:'h',no:ic('bed',9,2.6),bg:KIND.stay.fg,nm:pre||nm,t,via});
  for(const m of ms){if(m.ty==='hotel'){const nm=m.i.hm==='back'&&far(m.k)?'Hotel por definir':pdfShortStay(m.i.stay||m.i);htl(nm,m.t,m.via,m.i.hm==='in'?'Check-in, '+nm:m.i.hm==='drop'?'Dejar maletas, '+nm:'');continue}
    if(m.ty==='move'){if(seen.has(m.mv.id))continue;seen.add(m.mv.id);const cc=cityById(m.mv.city);let t=m.mv.to;try{const E=tdEnd(m.mv,1);t=E?E.city||E.name||t:apCity(t)||t}catch(e){}t=String(t||'').split(' / ')[0].replace(/\s+(South|North|East|West|Railway Station|Station|Hongqiao|Pudong)\b.*$/i,'').trim();if(cc&&t&&String(cc.name).toLowerCase().includes(t.toLowerCase())&&!String(cc.name).includes(' · '))t=pdfShort(cc);
      const fl=m.mv.kind==='flight';R.push({cls:'m',trip:m.mv.trip,no:ic(fl?'plane':'train',9,2.6),bg:fl?FLIGHTC:pdfDeep(TRAINC),nm:(fl?'Vuelo a ':'Tren a ')+pdfTown(t||pdfShort(cc)).replace(/\s*\(.*$/,''),t:toMin(m.mv.t),via:m.via});continue}
    if(m.ty==='stop'&&m.n)R.push({no:m.n,bg:col,nm:pdfName(m.wk?m.wk.title:m.i.title),t:m.t,via:m.via})}
  if(o.from&&R.length&&(!R[0].cls||R[0].trip))R.unshift({cls:'h',no:ic('bed',9,2.6),bg:KIND.stay.fg,nm:o.from});if(o.to&&R.length&&(!R[R.length-1].cls||R[R.length-1].trip))R.push({cls:'h',no:ic('bed',9,2.6),bg:KIND.stay.fg,nm:o.to});
  const list=R.map((r,q)=>`<li class="${r.cls||''}"><i style="background:${r.bg}">${r.no}</i><time>${r.t!=null?toHHMM(r.t):''}</time><b>${pdfEsc(r.nm)}</b>${q?pdfVia(r.via):''}</li>`).join('');
  return `<div class="dc"><div class="dct"><b style="color:${col}">Día ${d}, ${pdfEsc(pdfDayName(d))}</b><span>${o.pn}</span></div><h2><small>${pdfEsc(pdfDate(d,{weekday:'long'}))}</small>${pdfEsc(pdfDate(d,{day:'numeric',month:'long'}))}</h2>
    <div class="dcm">${o.of>1?`<span>Mapa ${o.k} de ${o.of}</span>`:''}${ss!=null?`<span>${ic('sun',9,2.4)}${toHHMM(ss)}</span>`:''}${wx&&o.k===1?`<span>${wx[0]}°</span>`:''}${o.tot&&o.k===1?`<span>$${pdfN(o.tot)} por persona</span>`:''}</div>
    ${list?`<ol>${list}</ol>`:''}${o.loose&&o.loose.length?`<p class="dcl"><b>Sin lugar en el mapa</b> ${pdfEsc(o.loose.join(', '))}</p>`:''}</div>`}
// a day that is only travel: the journey as a ticket on the card, the route on the map
function pdfTravel(d,moves,pn){const c=cityOnDay(d),j=T.cities.indexOf(c),nxt=T.cities.slice(j+1).find(x=>!x.travel&&!x.open),dest=nxt||T.cities.slice(0,j).reverse().find(x=>!x.travel&&!x.open);
  const cty=x=>{let r;try{r=apCity(x)}catch(e){r=x}return pdfTown(r)},pts=[];for(const mv of moves){let arr='';try{const a=mvArr(mv);if(a)arr=a.t+(a.dp?' +'+a.dp:'')}catch(e){}
    pts.push({code:mv.from,t:mv.t,mv});for(const x of mv.stops||[])pts.push({code:x.ap,arr:x.arr,t:x.dep,mv,via:1});pts.push({code:mv.to,arr,mv,end:1})}
  const total=moves.reduce((a,m)=>a+(+m.dur||0),0),ec=moves.reduce((a,m)=>a+(eachCost(m)||0),0);let rows='';
  pts.forEach((a,k)=>{const b=pts[k+1];if(!b||a.end||b.mv!==a.mv)return;const fn=(a.mv.fnos||[])[pts.filter((x,q)=>q<k&&x.mv===a.mv&&!x.end).length]||'';
    rows+=`<div class="tl"><div><b>${pdfEsc(a.code)}</b><time>${pdfEsc(a.t||'')}</time><small>${pdfEsc(cty(a.code))}</small></div><p><i></i>${ic(a.mv.kind==='flight'?'plane':'train',11,2.2)}<i></i><small>${pdfEsc(fn)}</small></p><div><b>${pdfEsc(b.code)}</b><time>${pdfEsc(b.arr||'')}</time><small>${pdfEsc(cty(b.code))}</small></div></div>`;
    if(b.via){const w=b.arr&&b.t?(toMin(b.t)-toMin(b.arr)+1440)%1440:0;rows+=`<p class="tw">Escala en ${pdfEsc(cty(b.code))}${w?' de '+durTxt(w):''}</p>`}});
  const u=dest?(pdfCityPics(dest).find(x=>x!==pdfCityPhoto(dest)&&!PDFP.bad.has(x))||pdfCityPhoto(dest)):'';
  const card=`<div class="dc tv"><div class="dct"><b style="color:${pdfDeep(FLIGHTC)}">Día ${d}, ${pdfEsc(pdfDayName(d))}</b><span>${pn}</span></div><h2><small>${pdfEsc(pdfDate(d,{weekday:'long'}))}</small>${pdfEsc(pdfDate(d,{day:'numeric',month:'long'}))}</h2>
    <div class="dcm">${total?`<span>${durTxt(total)} de puerta a puerta</span>`:''}${ec?`<span>$${pdfN(ec)} por persona</span>`:''}</div>${rows}${u?`<figure>${pdfPhoto(u,'',86,46)}<figcaption>${nxt?'Próxima parada, ':'Adiós, '}${pdfEsc(pdfShort(dest))}</figcaption></figure>`:''}</div>`;
  return `<section class="pg map">${pdfLegMap(moves,1100,778,{pad:[470,120,130,120],extra:card})||card}</section>`}
// the hotel slept in the night before, and the one of that night, by name; none on a night on the road
function pdfBeds(d){const nm=c=>{const s=c&&!c.travel&&pdfStayOf(c);return s?pdfShortStay(s):c&&!c.travel&&!c.open?'Hotel por definir':null},no=x=>{try{return nightOut(x)}catch(e){return false}};
  const late=d>1&&dayMoves(d-1).some(m=>{const r=typeof mvArr==='function'&&mvArr(m);return r&&r.dp>0});return {from:d>1&&!no(d)&&!late?nm(cityOnDay(d-1)):null,to:no(d+1)?null:nm(cityOnDay(d))}}
function pdfDayPages(d,pn){const M=pdfDay(d),c=M.c,tot=pdfDayTotal(d),moves=dayMoves(d),bed=pdfBeds(d),pages=[];
  // a busy side of the day (seven stops or more) is told over two maps, the second picking up where the first stops, so each has room for
  // its photos; stops in two far-apart groups get a map each, cut at the long trip between them
  const far=(a,b)=>{const A=M.ds[a],B=M.ds[b],r=Math.PI/180;return Math.hypot((+B.lon-+A.lon)*Math.cos((+A.lat+ +B.lat)/2*r),+B.lat-+A.lat)*111},parts=[];
  for(const pt of pdfDayParts(M)){const nk=pt.Mp.filter(k=>M.NUM[k]&&M.ds[k].lat!=null),L=pt.L,Mp=pt.Mp;
    if(nk.length>=5&&nk.length<7){let diag=0;for(const a of nk)for(const b of nk)diag=Math.max(diag,far(a,b));let jb=-1,jv=0;for(let q=2;q<=nk.length-2;q++){const v=far(nk[q-1],nk[q]);if(v>jv){jv=v;jb=q}}
      if(jb>0&&jv>diag*.5&&diag>6){const ca=Mp.indexOf(nk[jb-1]),cb=Mp.indexOf(nk[jb]);parts.push({L:L.slice(0,L.indexOf(Mp[0])).concat(Mp.slice(0,ca+1)),Mp:Mp.slice(0,ca+1)},{L:Mp.slice(ca+1).concat(L.slice(L.indexOf(Mp[Mp.length-1])+1)),Mp:Mp.slice(cb)});continue}}
    if(nk.length<7){parts.push(pt);continue}
    const n=Math.ceil(nk.length/6.5),cuts=[];for(let q=1;q<n;q++)cuts.push(nk[Math.round(q*(nk.length-1)/n)]);let a=0;[...cuts,null].forEach((ck,q)=>{const e=ck==null?Mp.length-1:Mp.indexOf(ck),mp=Mp.slice(a,e+1),lo=q===0?L.slice(0,L.indexOf(Mp[0])).concat(mp):mp;parts.push({L:ck==null?lo.concat(L.slice(L.indexOf(Mp[Mp.length-1])+1)):lo,Mp:mp});a=e})}
  const loose=T.items.filter(i=>dayOfItem(i)===d&&(!i.grp||isChosen(i))&&i.lat==null&&!i.home&&!['train','flight','ride','stay'].includes(i.kind)&&!isWalkHead(i)).sort((a,b)=>(toMin(a.t)??0)-(toMin(b.t)??0)),lz=L=>L.map(x=>(x.t?x.t+' ':'')+pdfName(x.title));
  if(!parts.length){if(moves.length&&!loose.length)return [pdfTravel(d,moves,pn)];
    // nothing on the map that day: the card over a photo of the city
    return [`<section class="pg map">${pdfPhoto(pdfHero(d)||'','full',297,210)}${pdfCard(d,M,pdfMoments(M,M.ds.map((x,k)=>k)),{pn,k:1,of:1,tot,loose:lz(loose),...bed})}</section>`]}
  parts.forEach((pt,pi)=>{const seg=pt.L,a=seg[0],z=seg[seg.length-1],mvh=h=>h&&(h.mode==='move'||h.mode==='far')?h:null,into=a>0?mvh(M.hops[a]):null,out=z+1<M.ds.length?mvh(M.hops[z+1]):null,first=pi===0,last=pi===parts.length-1;
    const tl=seg.map(k=>toMin(M.ds[k].t)).filter(x=>x!=null),t0=Math.min(...tl,9999),t1=Math.max(...tl,-1),mine=loose.filter(x=>{const t=toMin(x.t);return parts.length===1||t==null?last:t>=t0-60&&(last||t<=t1+60)});
    const o={pn:pn+pages.length,k:pi+1,of:parts.length,tot,loose:lz(mine),from:first?bed.from:null,to:last?bed.to:null},card=pdfCard(d,M,pdfMoments(M,seg,{into:into&&into.mv,out:out&&out.mv,loose:mine}),o),hi=pdfHigh(card);
    const blk=[[22,22,22+84/PX,22+hi/PX]],lg=[...new Set([into&&into.mv,out&&out.mv].filter(Boolean))];let inset='';if(lg.length&&22+hi/PX<520){const im=pdfLegMap(lg,300,206,{cls:'inset'});if(im){blk.push([22,550,326,760]);inset=`<div class="zoom ins" style="${pdfAt(22,550)}">${im}</div>`}}
    pages.push(`<section class="pg map">${pdfDayMap(M,pt.Mp,1100,778,{first,last,back:first?0:pi,next:last?0:pi+2,block:blk,extra:card+inset})}</section>`)});
  return pages}

// the whole book: cover, the route, the chapters, the weeks, then city by city its opening and its days
function itinPdfHTML(o){o=o||{};const n=tripDays(),pages=[pdfCover(),pdfRoute(2),pdfChapters(3)];let pn=3;
  if(o.weeks!==false)for(let s=1,w=1;s<=n;s+=7,w++){const P=pdfWeek(Array.from({length:Math.min(7,n-s+1)},(_,k)=>s+k),w,pn+1);pages.push(...P);pn+=P.length}
  if(o.days!==false){const done=new Set();for(let d=1;d<=n;d++){const c=cityOnDay(d);if(c&&!c.travel&&!c.open&&!done.has(c.id)){done.add(c.id);pages.push(pdfCityOpen(c,++pn))}
      if(o.only&&!o.only.includes(d))continue;const M=pdfDay(d),has=M.ds.some((x,k)=>M.NUM[k])||dayMoves(d).length||T.items.some(i=>dayOfItem(i)===d&&(!i.grp||isChosen(i))&&i.lat==null&&!i.home&&!['train','flight','ride','stay'].includes(i.kind));
      if(has){const P=pdfDayPages(d,pn+1);pages.push(...P);pn+=P.length}}}
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=1123"><title>${pdfEsc(pdfTitleOf())}</title><style>${pdfCSS()}</style></head><body class="bk">${pages.join('')}</body></html>`}
const pdfTitleOf=()=>(T.name||'Viaje')+', itinerario';

// ---------- the book's styles ----------
// The colours are the app's own tokens (read from the page), the typeface its own too. Sizes in points: 7 labels, 8 lists, 9 notes,
// 10.5 reading text, 28 a page's title, 46 a city's, 92 the cover; nothing smaller than 7. Shadows are flat rings, so the PDF keeps them
// as lines instead of turning them into pictures.
const PDF_TOK=['--ink','--ink-2','--ink-3','--muted','--faint','--bg','--bg-subtle','--bg-muted','--line-soft','--line','--line-strong','--accent-ink'];
function pdfCSS(){const cs=getComputedStyle(document.documentElement);return PDF_FONTS.map(x=>`@font-face{font-family:"${x.f}";font-weight:${x.w};src:url(${x.url}) format("woff2")}`).join('\n')+`
@page{size:297mm 210mm;margin:0}
.bk{${PDF_TOK.map(t=>t+':'+cs.getPropertyValue(t).trim()).join(';')};--card:0 0 0 .1mm rgba(27,26,25,.14),0 .25mm 0 .25mm rgba(27,26,25,.05),0 .5mm 0 .6mm rgba(27,26,25,.03)}
.bk *{box-sizing:border-box}.bk{margin:0;padding:0;background:#fff;color:var(--ink);font:400 8pt/1.35 "Inter Book",Inter,system-ui,sans-serif;text-rendering:geometricPrecision;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.bk h1,.bk h2,.facts b,.tl b,.wd b,.ccs b{font-family:"Inter Book Title","Inter Book",sans-serif}.dc h2 small{font-family:"Inter Book",sans-serif}
.bk h1,.bk h2,.bk p,.bk ul,.bk ol,.bk figure{margin:0;padding:0;list-style:none}.bk em,.bk i{font-style:normal}.bk u{text-decoration:none}.bk svg{flex:none;vertical-align:-.12em}.bk time,.bk .wax{font-feature-settings:"tnum" 1}
.pg{position:relative;width:297mm;height:210mm;overflow:hidden;break-after:page;background:var(--bg)}.pg.in{padding:14mm}
.ph{flex:none;background:var(--bg-muted) center/cover no-repeat;border-radius:2mm}.ph.full{position:absolute;inset:0;border-radius:0}
.no{display:flex;align-items:center;justify-content:center;width:5.6mm;height:5.6mm;border-radius:50%;color:#fff;font-size:8pt;font-weight:700;line-height:1}
.foot{position:absolute;left:14mm;right:14mm;bottom:7mm;display:flex;gap:3mm;font-size:7.5pt;line-height:1;color:var(--muted)}.foot span+span{margin-left:auto}.foot b{color:var(--ink);font-weight:700;min-width:5mm;text-align:right}
.hd{display:flex;align-items:baseline;justify-content:space-between;height:15.5mm}.hd h2{font-size:28pt;font-weight:700;line-height:1;letter-spacing:-.03em}.hd p{font-size:10.5pt;font-weight:500;color:var(--muted)}
/* cover */
.cvph,.cvsh{position:absolute;left:8mm;top:8mm;border-radius:4mm}.cvsh{width:281mm;height:194mm;background:linear-gradient(180deg,rgba(0,0,0,0) 38%,rgba(0,0,0,.42) 68%,rgba(0,0,0,.72) 100%)}
.cvt{position:absolute;left:22mm;right:22mm;bottom:21mm;color:#fff}.cvt h1{font-size:92pt;font-weight:700;line-height:.95;letter-spacing:-.045em;margin-left:-.05em}.cvt p{margin-top:5mm;font-size:18pt;font-weight:500;letter-spacing:-.01em}
.cvb{display:flex;justify-content:space-between;gap:10mm;margin-top:10mm;padding-top:4mm;border-top:.25mm solid rgba(255,255,255,.45);font-size:9.5pt;font-weight:500}.cvb span+span{white-space:nowrap}
/* maps */
.map .mf{position:absolute;left:0;top:0}.mf{position:relative;overflow:hidden;background:#F6F3EA}.mb{position:absolute;inset:0;width:100%;height:100%;display:block}.mo{position:absolute;inset:0;width:100%;height:100%}
.attr{position:absolute;right:0;bottom:0;padding:.5mm 1.6mm .7mm;font-size:5.5pt;line-height:1;color:var(--ink-3);background:rgba(255,255,255,.7)}
.scale text{font:600 9.6px "Inter Book",sans-serif;fill:#1b1a19}.rn{font:700 13.5px "Inter Book",sans-serif;fill:#fff;text-anchor:middle}
.tear{--r:0deg;position:absolute;width:7.6mm;height:7.6mm;margin:-9.6mm 0 0 -3.8mm;background:var(--pc);border:.65mm solid #fff;border-radius:50% 50% 50% 0;transform:rotate(calc(var(--r) - 45deg));box-shadow:0 0 0 .15mm rgba(27,26,25,.16);display:flex;align-items:center;justify-content:center}.tear i{transform:rotate(calc(45deg - var(--r)));font-weight:700;font-size:9.5pt;line-height:1;color:#fff}
.tear.sm{width:6.4mm;height:6.4mm;margin:-8.1mm 0 0 -3.2mm;border-width:.55mm}.tear.sm i{font-size:8pt}
.lab{position:absolute;height:5.4mm;display:flex;align-items:center;justify-content:center;gap:1mm;border-radius:2.7mm;background:#fff;box-shadow:var(--card);font-size:7.4pt;font-weight:700;line-height:1;white-space:nowrap}
.lab svg{color:var(--ink-3)}.leg{font-size:7.6pt}.leg em{font-size:7pt;font-weight:600;color:var(--muted)}.stn{height:4.86mm;font-size:7pt;font-weight:600;color:var(--ink-2)}.nam{font-size:7.8pt;border-radius:1.6mm}
.htl{background:#6D28D9;color:#fff}.ink{background:var(--ink);color:#fff;font-size:7.2pt}
.ln{background:var(--lc);color:var(--lt);border-radius:1mm;padding:.5mm 1.1mm;font-size:7pt;font-weight:700;line-height:1}
.key{height:5.94mm;gap:3mm;font-size:7pt;font-weight:600;color:var(--ink-2)}.key span{display:flex;align-items:center;gap:1.2mm}.key i{width:5.6mm;height:1.6mm;border-radius:.8mm}.key i.dt{height:1.4mm;background:radial-gradient(circle,var(--c) 55%,transparent 60%) 0 0/1.87mm 1.4mm repeat-x;border-radius:0}
.tag{position:absolute;height:7.3mm;display:flex;align-items:center;gap:1.6mm;padding:0 .9mm 0 2.4mm;background:#fff;border-radius:3.65mm;box-shadow:var(--card);white-space:nowrap;line-height:1}.tag svg{color:var(--pc)}.tag b{font-size:9.4pt;font-weight:700}.tag b:last-child{padding-right:1.6mm}.tag i{background:var(--pc);color:#fff;font-size:7.6pt;font-weight:700;border-radius:2.7mm;padding:1.1mm 1.7mm}
.tag.sm{height:5.7mm;gap:1.1mm;padding:0 .7mm 0 1.8mm}.tag.sm b{font-size:7.4pt}.tag.sm i{font-size:7pt;padding:.8mm 1.3mm}
.sc{position:absolute;padding:1.1mm;display:flex;flex-direction:column}.sc .ph{border-radius:1.5mm}.sc .no{position:absolute;left:2mm;top:2mm;width:6mm;height:6mm;border:.5mm solid #fff}
.sc b{margin:1.1mm .6mm 0;font-size:8pt;font-weight:700;line-height:3.4mm}.sc small{display:flex;gap:1.4mm;margin:.5mm .6mm 0;font-size:7pt;font-weight:500;line-height:3mm;color:var(--muted);white-space:nowrap}.sc em{font-weight:700}.sc u{margin-left:auto;font-weight:700;color:var(--ink)}
.zoom{position:absolute;border-radius:3mm;overflow:hidden;border:.6mm solid var(--pc,#fff)}.zoom .mf{position:relative;margin:-.6mm}.zoom .attr{display:none}.zoom.ins{border-color:#fff;box-shadow:var(--card)}
.zx{position:absolute;right:1.8mm;top:1.8mm;background:var(--pc);color:#fff;font-size:7pt;font-weight:700;line-height:1;border-radius:1.2mm;padding:.8mm 1.3mm}
/* the card on a map: the day, its stops in order */
.dc{position:absolute;left:5.94mm;top:5.94mm;width:84mm;padding:5mm;background:#fff;border-radius:3mm;box-shadow:var(--card)}
.dct{display:flex;justify-content:space-between;gap:4mm;font-size:8.5pt;line-height:1.25;font-weight:700}.dct span{font-size:7.5pt;line-height:1.4}
.dc h2{margin-top:2.6mm;font-size:27pt;font-weight:700;line-height:1;letter-spacing:-.03em}.dc h2 small{display:block;margin-bottom:.8mm;font-size:10.5pt;font-weight:500;letter-spacing:0;line-height:1.2;color:var(--ink-3)}
.dcm{display:flex;flex-wrap:wrap;gap:.8mm 3.6mm;margin-top:2.6mm;font-size:8pt;font-weight:500;color:var(--ink-3)}.dcm svg{color:var(--accent-ink);margin-right:1mm}
.dc ol{margin-top:3.4mm;padding-top:3mm;border-top:.2mm solid var(--line)}.dc li{position:relative;display:grid;grid-template-columns:4.8mm 9.2mm 1fr auto;column-gap:1.6mm;align-items:baseline;min-height:6mm;padding:1.1mm 0;font-size:8.4pt;line-height:3.7mm}
.dc li i{display:flex;align-items:center;justify-content:center;align-self:start;width:4.8mm;height:4.8mm;margin:-.55mm 0;border-radius:50%;color:#fff;font-size:7.4pt;font-weight:700;line-height:1;position:relative}.dc li:not(:last-child)::after{content:"";position:absolute;left:2.25mm;top:5.5mm;bottom:-.5mm;border-left:.3mm solid var(--line-strong)}
.dc li time{font-size:7.6pt;font-weight:500;color:var(--muted)}.dc li b{font-weight:600;letter-spacing:-.005em}.dc li.h b{font-weight:500;color:var(--ink-3)}.dc li em{line-height:1;font-size:7.2pt;color:var(--muted);white-space:nowrap}.dc li em svg{margin-right:.9mm}
.dcl{margin-top:2.6mm!important;padding-top:2.4mm!important;border-top:.2mm solid var(--line);font-size:7.6pt;line-height:1.4;color:var(--ink-3)}.dcl b{color:var(--ink);font-weight:600}
.tv{width:96mm}.tl{display:flex;align-items:flex-start;gap:3mm;margin-top:3.4mm}.dcm+.tl{margin-top:3.6mm;padding-top:4mm;border-top:.2mm solid var(--line)}.tl>div{width:21mm}.tl>div:last-child{text-align:right}.tl b{display:block;font-size:16pt;font-weight:700;line-height:1;letter-spacing:-.02em}.tl time{display:block;margin-top:1.2mm;font-size:9pt;font-weight:600;line-height:1.2}.tl small{font-size:7.6pt;color:var(--muted)}
.tl p{flex:1;display:flex;align-items:center;gap:1.4mm;height:5.6mm;position:relative;color:#1D4ED8}.tl p i{flex:1;border-top:.3mm solid currentColor}.tl p small{position:absolute;left:0;right:0;top:6.4mm;text-align:center;line-height:1.2}
.tw{margin:2.4mm 0 -.6mm!important;font-size:8pt;font-weight:500;color:var(--ink-3)}.tv figure{margin-top:5mm}.tv figcaption{margin-top:1.6mm;font-size:8.4pt;font-weight:600}
/* the route */
.rp p{margin-top:2mm;font-size:9pt;color:var(--ink-3)}.facts{display:flex;gap:8mm;margin-top:4.4mm;padding-top:4mm;border-top:.2mm solid var(--line);font-size:8pt;color:var(--muted)}.facts b{display:block;font-size:20pt;font-weight:700;line-height:1.05;letter-spacing:-.03em;color:var(--ink)}.rpm b{font-weight:700;color:var(--ink)}.rp .rpm{margin-top:3.6mm}
.rl{display:flex;gap:5mm;margin-top:3.8mm;font-size:8pt;font-weight:500;color:var(--ink-3)}.rl i{display:inline-block;width:7mm;height:2mm;border-radius:1mm;margin-right:1.6mm}
.rc{position:absolute;padding:1.2mm;background:#fff;border-radius:2.6mm;box-shadow:var(--card)}.rc .ph{border-radius:1.6mm}.rc b{display:block;margin:1.3mm .5mm 0;font-size:9pt;font-weight:700;line-height:1.2;letter-spacing:-.005em;white-space:nowrap}.rc small{display:flex;gap:1.6mm;margin:.5mm .5mm 0;font-size:7.4pt;line-height:1.3;color:var(--muted);white-space:nowrap}.rc em{font-weight:700}
/* the chapters */
.ccg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5mm 6mm;padding-top:1mm}.cc{position:relative}.cc .ph{border-radius:3mm}.ccs{position:absolute;left:0;right:0;top:0;border-radius:3mm;background:linear-gradient(180deg,rgba(0,0,0,0) 40%,rgba(0,0,0,.66) 100%);color:#fff;padding:3mm 3.4mm;display:flex;flex-direction:column;justify-content:flex-end}.ccs .no{position:absolute;left:3mm;top:3mm;width:6.6mm;height:6.6mm;font-size:9pt}.ccs b{font-size:16pt;font-weight:700;line-height:1.1;letter-spacing:-.02em}.ccs span{font-size:8.4pt;font-weight:500}
.cc figcaption{padding:1.5mm .4mm 0;font-size:7.4pt;line-height:3.7mm;color:var(--ink-3)}.cc figcaption p{display:flex;justify-content:space-between;white-space:nowrap}.cc figcaption b{font-size:8pt;font-weight:600;color:var(--ink)}.cc figcaption b svg{color:#6D28D9;margin-right:1.2mm}.cc figcaption em{color:var(--muted)}.cc figcaption em svg{margin-right:1mm}
/* the weeks */
.wg{position:relative}.wax{position:relative;height:5mm;border-bottom:.25mm solid var(--ink)}.wax span{position:absolute;top:0;transform:translateX(-50%);font-size:7.4pt;font-weight:600;line-height:1.2;color:var(--muted)}.wax span:last-child{transform:translateX(-100%)}
.wln{position:absolute;inset:5mm 0 0}.wln i{position:absolute;top:0;bottom:0;border-left:.12mm solid var(--line-soft)}
.wr{position:relative;border-bottom:.15mm solid var(--line)}.wev{position:absolute;top:0;bottom:0}.wd{position:absolute;left:0;top:1.2mm;width:45mm;display:flex;gap:2.4mm}.wd b{display:block;font-size:16pt;font-weight:700;line-height:.95;letter-spacing:-.03em}.wd em{display:block;margin-top:.7mm;font-size:7.6pt;font-weight:600;line-height:1.2}.wd small{display:block;font-size:7pt;line-height:3mm;color:var(--muted)}
.wb{position:absolute;display:flex;gap:1.1mm;align-items:center;padding:0 .9mm;border-radius:1.4mm;overflow:hidden;background:color-mix(in srgb,var(--kc) 9%,#fff)}.wb>i{position:absolute;left:0;top:0;bottom:0;background:color-mix(in srgb,var(--kc) 21%,#fff)}.wb .ph{position:relative;border-radius:.9mm;margin-left:-.1mm}.wb>span{position:relative;min-width:0}.wb b{display:block;font-size:7.2pt;font-weight:700;line-height:2.95mm;color:color-mix(in srgb,var(--kc) 62%,#111)}
.wb small{display:flex;align-items:center;gap:.7mm;font-size:7pt;font-weight:600;line-height:2.9mm;white-space:nowrap;color:color-mix(in srgb,var(--kc) 82%,#111)}.wb.mv{background:var(--kc)}.wb.mv b,.wb.mv small{color:#fff}
.wfree{position:absolute;top:50%;transform:translateY(-50%);font-size:8pt;color:var(--muted)}.wlg em svg{margin-right:1.1mm}.wlg{display:flex;gap:5mm;margin-top:2.8mm;font-size:7.4pt;color:var(--ink-3)}.wlg i{display:inline-block;width:3mm;height:3mm;border-radius:.8mm;margin-right:1.4mm;vertical-align:-.45mm}.wlg .wdk{width:7mm;background:linear-gradient(90deg,var(--faint) 58%,var(--line) 58%)}
/* a city's opening */
.open{background:var(--cc);color:#fff}.opph{position:absolute;right:0;top:0;border-radius:0}.opb{position:absolute;left:14mm;top:14mm;bottom:19mm;width:95mm;display:flex;flex-direction:column;align-items:flex-start}.opn{font-size:9pt;font-weight:700;line-height:7.4mm;width:7.4mm;text-align:center;border-radius:50%;background:#fff;color:var(--cc)}
.opb h2{margin-top:9mm;font-size:46pt;font-weight:700;line-height:.98;letter-spacing:-.04em;margin-left:-.04em}.opm{margin-top:4mm!important;font-size:9.5pt;font-weight:600}
.opb ul{width:100%;margin-top:auto;border-top:.2mm solid rgba(255,255,255,.45)}.opb li{display:grid;grid-template-columns:9mm 1fr;padding:2mm 0;border-bottom:.2mm solid rgba(255,255,255,.28);font-size:8.4pt;line-height:1.4}.opb li b{font-size:12pt;font-weight:700;line-height:1.1}.opb li em{font-weight:700;margin-right:1.6mm}
.open .foot{color:rgba(255,255,255,.86);right:190mm}.open .foot b{color:#fff}
.ops{position:absolute;left:127mm;right:6mm;bottom:8mm;display:flex;gap:3mm;justify-content:flex-end}.ops figure{width:39mm;padding:1.1mm;background:#fff;color:var(--ink);border-radius:2.6mm;display:flex;flex-direction:column}.ops .ph{border-radius:1.6mm}.ops b{margin:1.3mm .6mm 0;font-size:8pt;font-weight:700;line-height:1.22}.ops small{margin:auto .6mm .5mm;padding-top:.6mm;font-size:7.2pt;line-height:1.3;color:var(--muted)}
`}

// ---------- Save PDF: fetch what the book needs, lay it out, hand it to the browser's own print window ----------
// every map's base, drawn to a picture, two at a time; on(done,all) after each
async function pdfBases(on,stop){const Q=[...PDFM.want.values()],all=Q.length;PDFM.want.clear();let done=0;
  const one=async()=>{while(Q.length&&!(stop&&stop())){const o=Q.shift(),v=pdfView(o);if(o.wrap)v.wrap=true;if(!PDFM.url.has(v.key))try{const cv=await pdfBase(v,v.W>400?1.8:2.4);PDFM.url.set(v.key,cv.toDataURL('image/jpeg',.76))}catch(e){}if(on)on(++done,all);await new Promise(r=>setTimeout(r))}};
  await Promise.all([one(),one()])}
// the book as one HTML document. step(share of the work done, what is going on); stop() says it was called off
async function pdfMake(o,step,stop){step=step||(()=>{});stop=stop||(()=>false);let mx=null,html='';const till=async(f,n)=>{for(let k=0;k<n&&!f()&&!stop();k++)await new Promise(r=>setTimeout(r,150))};
  step(.02,'Gathering the trip');try{await pdfFonts()}catch(e){}try{if(typeof GD==='undefined'||!GD){gdLoad();await till(()=>GD,40)}}catch(e){}
  try{if(typeof METRO==='undefined'||!METRO||!METRO.cities)mx=await (await fetch('data/metro.json?v='+DATAV)).json()}catch(e){}try{if(!MX){mxLoad();await till(()=>MX,30)}}catch(e){}
  // the days are laid out on the whole metro network, lent only while a page is being built: the live map keeps its own
  const lend=f=>{if(!mx)return f();const k=METRO;METRO=mx;try{return f()}finally{METRO=k}};
  step(.06,'Finding photos and streets');let rt=0;await Promise.all([Promise.race([pdfThumbs(),new Promise(r=>setTimeout(r,12000))]),pdfRoutes(30000,lend,stop,p=>{if(p>rt){rt=p;step(.06+.34*p,'Finding the streets of every walk')}})]);
  // laid out again until nothing new is needed: a photo that did not come changes its page
  for(let pass=0;pass<4&&!stop();pass++){html=lend(()=>itinPdfHTML(o));const nP=PDFP.want.size,nM=PDFM.want.size;if(!nP&&!nM)break;const a=.4+pass*.3,w=pass?.08:.55;let p=0,m=0;
    const say=()=>step(Math.min(.98,a+w*((nP?p:1)*.5+(nM?m:1)*.5)),p<1&&nP?'Fetching photos':'Drawing the maps');await Promise.all([pdfPhotos((d,n)=>{p=d/n;say()},stop),pdfBases((d,n)=>{m=d/n;say()},stop)])}
  step(1,'Setting the pages');return html}
// a computer prints from a frame out of sight. On a phone or tablet, where that would print the app itself, the book opens in a tab of
// its own, from a second tap (a tab opened without one is blocked)
let PDF_ON=false;
async function itinPdfExport(){if(PDF_ON)return;PDF_ON=true;const touch=matchMedia('(pointer:coarse)').matches,B=busy({title:'Saving the itinerary',text:'About a minute the first time.'});
  try{const html=await pdfMake({},B.step,()=>B.off);if(B.off)return;
    if(touch){const url=URL.createObjectURL(new Blob([html.replace('</body>','<script>onload=()=>setTimeout(()=>print(),400)</'+'script></body>')],{type:'text/html'}));if(await B.ready('The book is ready','Open it')){open(url,'_blank')}setTimeout(()=>URL.revokeObjectURL(url),600000);return}
    const f=document.createElement('iframe');f.setAttribute('aria-hidden','true');f.tabIndex=-1;f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0';document.body.append(f);const w=f.contentWindow;w.document.open();w.document.write(html);w.document.close();
    if(w.document.readyState!=='complete')await new Promise(r=>w.addEventListener('load',r,{once:true}));await w.document.fonts.ready;await Promise.all([...w.document.images].map(i=>i.decode().catch(()=>{})));if(B.off){f.remove();return}B.end();
    // the browser names the file after the page
    const t=document.title,back=()=>{document.title=t;setTimeout(()=>f.remove(),1000)};document.title=pdfTitleOf();w.addEventListener('afterprint',back,{once:true});setTimeout(()=>{document.title=t},120000);w.focus();w.print()}
  catch(e){console.error('pdf',e);B.end();toast('The PDF could not be made. Check your connection and try again.')}
  finally{PDF_ON=false}}
Object.assign(ACT,{pdf:()=>{itinPdfExport()}});
