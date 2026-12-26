// ---------- Explore guide: per city, ideal days to copy, the places worth going to, where to eat and stay, and the routes to the next city ----------
// data/guide.json comes from tools/guide.py (the lists in tools/guide/*.txt, with Wikipedia's photos and coordinates)
let GD=null;
function gdLoad(){if(gdLoad.on)return;gdLoad.on=1;fetch('data/guide.json?v='+DATAV).then(r=>r.json()).then(d=>{GD=d;GD.P={};GD.C={};GD.D={};GD.R={};
  for(const p of d.places)GD.P[p.id]=p;GD.loose=d.places.filter(p=>!p.ll);d.places=GD.places=d.places.filter(p=>p.ll);for(const c of d.cities)GD.C[c.id]=c;for(const x of d.days)GD.D[x.id]=x;for(const r of d.routes)GD.R[r.id]=r;GD.B={};for(const b of d.brands||[])GD.B[b.id]=b;for(const [a,k] of Object.entries(d.alias||{}))if(GD.P[k])GD.P[a]=GD.P[k];
  if(exOn()){renderExplore();gFit();drawMap()}else if(document.querySelector('.dstart,.shbd.np,.nbs.np,.skp.np')||UI.panel==='todo')render();if(UI.modal==='plan'&&typeof planRender==='function')planRender();if(UI.scope==='ideas')render()}).catch(()=>{gdLoad.on=0})}
const GMAIN={China:['beijing','shanghai','chongqing','hongkong'],Japan:['tokyo','kyoto','osaka']};
const GK={sight:['Sight','sight'],temple:['Temple','sight'],museum:['Museum','cam'],view:['View','eye'],nature:['Nature','sun'],exp:['Experience','star'],gem:['Hidden gem','star'],night:['Night','idea'],shop:['Shopping','bag'],tech:['Tech','chip'],food:['Food','food'],hotel:['Stay','bed'],walk:['Walk','walk']};
const GKC={sight:'#B45309',temple:'#9A3412',museum:'#7C3AED',view:'#0369A1',nature:'#15803D',exp:'#DB2777',gem:'#CA8A04',night:'#312E81',shop:'#0F766E',tech:'#0891B2',food:'#DC2626',hotel:'#334155',walk:'#0E7490'};
// shopping brands: what kind of shop each is
const SHC={fashion:'Fashion',sportswear:'Sportswear',beauty:'Beauty',pharmacy:'Pharmacy',electronics:'Electronics',toys:'Toys and anime',home:'Home and stationery',jewellery:'Jewellery',department:'Department stores',discount:'Discount stores',food:'Food to take home',outdoor:'Outdoor',bags:'Bags',tea:'Tea and medicine'};
const GT={classic:'First day',morning:'Ideal morning',afternoon:'Ideal afternoon',evening:'Ideal evening',night:'Night out',nature:'Nature day',food:'Food day',art:'Art day',culture:'Culture day',family:'Fun day',rainy:'Rainy day',history:'History day',zen:'Gardens day',festival:'Festival',neighbourhoods:'Neighbourhoods'};
const GTC={classic:'#111827',morning:'#D97706',afternoon:'#0284C7',evening:'#7C3AED',night:'#1E1B4B',nature:'#15803D',food:'#DC2626',art:'#DB2777',culture:'#B45309',family:'#0891B2',rainy:'#475569',history:'#92400E',zen:'#4D7C0F',festival:'#E11D48',neighbourhoods:'#0F766E'};
const GW={am:'Morning',pm:'Afternoon',eve:'Evening',night:'Night',any:'Any time'};
const gHours=h=>h==null?'':h<1?Math.round(h*60)+' min':(h%1?h.toFixed(1).replace('.5','½'):h)+' h';
const gYen=p=>p?'¥'.repeat(p):'';
// a place with no position (a citywide food) measures as nowhere: every distance to it is NaN, so no near-by list takes it
const gLL=p=>p.ll?{lat:p.ll[0],lon:p.ll[1]}:{lat:NaN,lon:NaN};
const gImg=(u,w)=>u?(w?u.replace('/500px-','/'+w+'px-'):u):'';
const gDock=()=>innerWidth>820&&UI.xdock==='side';
UI.xdock=localStorage.xdock||'';

// the guide cities of a country: the main ones first, then those near them
function gCities(C){if(!GD)return [];const m=GMAIN[C]||[];return GD.cities.filter(c=>c.co===C).sort((a,b)=>(m.includes(a.id)?m.indexOf(a.id):99)-(m.includes(b.id)?m.indexOf(b.id):99))}
// the guide city a trip city stands for, and the other way round (within 60 km)
const gNearTrip=c=>exNear(gLL(c));
function gDefault(C){const cs=gCities(C);for(const t of T.cities){if(t.travel||t.lat==null||t.country!==C)continue;const g=cs.find(c=>km(gLL(c),t)<60);if(g)return g.id}return (cs[0]||{}).id||''}
const gCover=id=>{const p=GD.places.find(p=>p.c===id&&p.img&&/sight|temple|view/.test(p.k))||GD.places.find(p=>p.c===id&&p.img);return p?gImg(p.img,120):''};
const gIn=p=>T.items.some(i=>i.gp===p.id||(i.title||'').toLowerCase()===p.n.toLowerCase());
// '@routes' is the country's own page of routes: every way between its cities, the slow scenic ones with their stops
const gRoutes=id=>id==='@routes'?GD.routes.filter(r=>[r.f,r.to].some(c=>(GD.C[c]||{}).co===UI.xc)):GD.routes.filter(r=>r.f===id||r.to===id);
// the editor's picks (tools/guide/curate) lead, in their rank; then the guides' own ranks; then the order they came in
const gEd=p=>p.ed?0:1;
const gByRank=L=>L.map((p,i)=>[p,i]).sort((a,b)=>gEd(a[0])-gEd(b[0])||(a[0].rk||99)-(b[0].rk||99)||a[1]-b[1]).map(x=>x[0]);
function gLists(id){const P=GD.places.filter(p=>p.c===id&&!p.dm),st=P.filter(p=>p.b&&GD.B[p.b]),c=GD.C[id];return {plan:c&&dpOn()&&UI.xg===id?dpStops(c):GD.days.filter(d=>d.c===id),days:GD.days.filter(d=>d.c===id),walks:gByRank(P.filter(p=>p.k==='walk')),places:P.filter(p=>p.k!=='food'&&p.k!=='hotel'&&p.k!=='walk'&&!p.b&&!(p.k==='shop'&&p.rl)),eat:gByRank(P.filter(p=>p.k==='food')),rstores:gByRank(P.filter(p=>p.k==='shop'&&p.rl)),shop:(GD.brands||[]).filter(b=>st.some(p=>p.b===b.id)),stores:st,stay:gStayList(P),routes:gRoutes(id),
    // the places from our own list of things found only here, checked by the research: the most one-of-a-kind first, closed ones last
    only:P.filter(p=>p.rid&&p.k!=='hotel').map((p,i)=>[p,(p.rst==='closed'?-9:0)+(p.ru||0)+(p.img?1:0)+((p.g||[]).length?.5:0),i]).sort((a,b)=>b[1]-a[1]||a[2]-b[2]).map(x=>x[0])}}
// a brand's stores in a city, the flagship first
const gStores=(b,cid)=>GD.places.filter(p=>p.b===b.id&&p.c===cid).sort((x,y)=>(y.fl?1:0)-(x.fl?1:0));

// ---- the header: country, the cities as photo chips, the dock and close buttons ----
const DOCKI={b:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 13h18" /><rect x="3" y="13" width="18" height="7" rx="2" fill="currentColor" stroke="none"/></svg>',
  s:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="3"/><rect x="13" y="4" width="8" height="16" rx="2" fill="currentColor" stroke="none"/></svg>'};
function exHead(cs,C){const n=c=>GD?GD.places.filter(p=>(GD.C[p.c]||{}).co===c).length:(EXD&&EXD.countries[c]||[]).length;
  const g=UI.xg||'',dock=gDockBtns(),at=GD&&GD.C[g],title=at?`<button class="gcsel" data-act="gcmenu" aria-expanded="${!!UI.xcm}" title="Another city"><span>${esc(at.n)}</span>${ic('down',18,2.4)}</button>`:g==='@routes'?'Routes in '+esc(C):g==='@top'?`Top ${gTops(C).length} cities in ${esc(C)}`:'Explore';
  return `<div class="xhd"><h2>${title}</h2><div class="segs xseg">${cs.map(c=>`<button class="${c===C?'on':''}" data-act="xc" data-k="${c}">${c}<small>${n(c)}</small></button>`).join('')}</div>${dock}${exShut()}</div>
  <div class="gchips${g&&g[0]!=='@'&&!UI.xcm?' hide':''}${UI.xcm?' open':''}">${gTops(C).length?`<button class="${g==='@top'?'on':''} all" data-act="gc" data-k="@top">${ic('star',15,2.2)}Top ${gTops(C).length} cities</button>`:''}${gRoutes.n(C)?`<button class="${g==='@routes'?'on':''} all" data-act="gc" data-k="@routes">${ic('train',15,2.2)}Routes</button>`:''}${gCities(C).map(c=>{const t=gNearTrip(c),m=(GMAIN[C]||[]).includes(c.id);return `<button class="${c.id===g?'on':''}${m?'':' sm'}" data-act="gc" data-k="${c.id}">${c.id===g?'':''}<em style="background-image:url('${esc(gCover(c.id))}')"></em>${esc(c.n.replace(/ and .*/,''))}${t?`<i style="background:${t.color}"></i>`:''}</button>`}).join('')}
    <button class="${g?'':'on'} all" data-act="gc" data-k="">${ic('grid',15,2.2)}All of ${esc(C)}</button></div>`}
function gDockBtns(){return innerWidth>820?`<div class="xdk" role="group" aria-label="Where Explore sits"><button class="${gDock()?'':'on'}" data-act="xdock" data-k="" aria-label="Below the map" title="Below the map">${DOCKI.b}</button><button class="${gDock()?'on':''}" data-act="xdock" data-k="side" aria-label="At the side" title="At the side">${DOCKI.s}</button></div>`:'';}


// ---- the city page ----
function gPage(){const c=GD.C[UI.xg];if(!c)return '';const L=gLists(c.id),t=gNearTrip(c);
  const MN=gMetro(c),cnt=k=>k==='best'?gBest(c,L).length:k==='shop'?L.shop.length+L.rstores.length:k==='metro'?(MN?MN.lines.length:0):L[k].length,tabs=[['best','Best'],['only','Only here'],['plan','Day plan'],['walks','Walks'],['eat','Eat'],['places','Places'],['shop','Shop'],['stay','Stay'],['routes','Routes'],['metro','Metro']].filter(([k])=>cnt(k));
  if(!tabs.some(([k])=>k===UI.xt))UI.xt=tabs[0][0];const T0=UI.xt,list=L[T0]||[];
  let trip='';if(t){const st=cityStarts()[t.id],n=t.nights;trip=`<span class="gtrip" style="--c:${t.color}"><i></i>${esc(cityWhen(t))}</span>`}
  const kinds=T0==='plan'||T0==='walks'||T0==='best'?[]:T0==='places'?[...dChips(list),...Object.keys(GK).filter(k=>list.some(p=>p.k===k)).map(k=>[k,GK[k][0]])]:T0==='shop'?[...['best','cheap'].filter(k=>L.rstores.some(p=>p.rl===k)).map(k=>[k,k==='best'?'Best stores':'Cheap stores']),...Object.keys(SHC).filter(k=>list.some(b=>b.cat===k)).map(k=>[k,SHC[k]])]:T0==='stay'&&list.some(p=>p.rk)?[['top','Five-star under US$400']]:[];
  if(UI.xk!=='all'&&!kinds.some(([k])=>k===UI.xk))UI.xk='all';const F=UI.xk||'all';
  const shown=T0==='shop'&&(F==='best'||F==='cheap')?L.rstores.filter(p=>p.rl===F):T0==='stay'&&F==='top'?list.filter(p=>p.rk||p.top&&gNight(p)==null):F==='all'?(T0==='places'?dOrder(list):list):(T0==='places'&&dFilter(F,list))||list.filter(x=>(x.t||x.k||x.cat)===F);
  return `<div class="gcity"><p class="gdesc${UI.xmore?' open':''}" data-act="gmore" title="${UI.xmore?'Less':'More'}">${esc(c.y)}</p><div class="gct">${trip}${typeof wxLine==='function'?wxLine(c):''}</div></div>${T0==='places'?dMissing(c,L):''}
  <div class="gtabs" role="tablist">${tabs.map(([k,n])=>`<button role="tab" class="${k===T0?'on':''}" data-act="gt" data-k="${k}">${n}${k==='best'?'':`<small>${cnt(k)}</small>`}</button>`).join('')}${kinds.length>(T0==='stay'?0:1)?`<button class="gflt${UI.xfo||F!=='all'?' on':''}" data-act="gfo" aria-expanded="${!!(UI.xfo||F!=='all')}">${ic('sel',14,2.2)}${F==='all'?'Filter':esc((kinds.find(([k])=>k===F)||[,''])[1])}</button>`:''}</div>
  ${kinds.length>(T0==='stay'?0:1)&&(UI.xfo||F!=='all')?`<div class="xchips">${[['all','All'],...kinds].map(([k,n])=>`<button class="${F===k?'on':''}" data-act="gk" data-k="${k}">${esc(n)}</button>`).join('')}</div>`:''}
  ${T0==='metro'?mxCity(c,MN):T0==='best'?gBestPage(c,L):T0==='plan'?dpPage(c):`<div class="ggrid g${T0}">${shown.map(T0==='routes'?gRouteCard:T0==='shop'&&F!=='best'&&F!=='cheap'?b=>gBrandCard(b,c.id):gPlaceCard).join('')}</div>`}
  ${T0==='metro'?'':`<div class="xsrc">${T0==='only'?'From our own list of things found only here · each place checked against its sources: its photos, hours and price say where they come from':T0==='best'?'Hand-picked places first, then the wider sweep; restaurants, walks, stores and hotels ranked from the guides each links to: Michelin, Tabelog, Black Pearl, Time Out, japan-guide and others':T0==='plan'||T0==='walks'||(T0==='eat'&&list.some(p=>p.rk))||(T0==='shop'&&(F==='best'||F==='cheap'))?'Ranked from the guides each place links to: Michelin, Tabelog, Black Pearl, Time Out, japan-guide and others':T0==='shop'?'Brands from shopping guides and their own sites · prices from their online stores, each linked':list.some(p=>p.sw)?'Some picked by hand, more gathered from Wikivoyage, OpenStreetMap and travel sites · each photo says whose it is':'Picked by hand · photos from Wikipedia and Wikimedia Commons'}</div>`}`}
// ---- Best: what to do first in a city, a short ranked list per kind (the guide's own order, hand picks before the wider sweep;
// restaurants, walks, stores and hotels by their rank), each row the day plan's own row: photo, name, why, what it costs ----
const BESTN=5;
function gBest(c,L){const hand=p=>p.sw?1:0,top=(ps,n)=>ps.map((p,i)=>[p,i]).sort((a,b)=>gEd(a[0])-gEd(b[0])||(a[0].rk||99)-(b[0].rk||99)||hand(a[0])-hand(b[0])||a[1]-b[1]).map(x=>x[0]).slice(0,n||BESTN);
  const pl=L.places,S=[
    ['only','Only here',L.only.slice(0,BESTN),L.only.length],
    ['places','Must see',top(pl.filter(p=>!['gem','night','shop','tech'].includes(p.k))),pl.length],
    ['eat','Where to eat',top(L.eat),L.eat.length],
    ['places','After dark',top(pl.filter(p=>p.k==='night'||p.w==='night')),0],
    ['walks','Walks',top(L.walks,3),L.walks.length],
    ['places','Hidden gems',top(pl.filter(p=>p.k==='gem')),0],
    ['shop','Shopping',top(L.rstores.filter(p=>p.rl==='best')).concat(top(L.rstores.filter(p=>p.rl==='cheap'),2)),L.rstores.length+L.shop.length],
    ['stay','Where to stay',L.stay.slice(0,3),L.stay.length]];
  return S.filter(s=>s[2].length)}
// the editors' notes carry their sources as bare links: the text reads without them
const gNoUrl=s=>String(s||'').replace(/\s*\(?(?:see\s+)?https?:\/\/\S+\)?/g,'').replace(/[.;,\s]+$/,'');
// a place that sells out: how far ahead to book, and the official page; nothing when the editors found no need
function gBook(p){const t=String(p.bkn||'');if(!t||/^(not|no)\b/i.test(t))return '';const u=(t.match(/https?:\/\/[^\s),]+/)||[])[0];
  return `<p class="dpord"><b>${/^\w+ queue/i.test(t)?'Queues':'Book ahead'}</b> ${esc(gNoUrl(t))}${u?` · <a href="${esc(u)}" target="_blank" rel="noopener">${esc(gHost(u))}</a>`:''}</p>`}
// a row's price: what was read on a page (in its own money), else the price tier
const gRowPrice=p=>{const q=dPrice(p);return q&&q.src!==undefined&&!q.inc?dPriceTxt(q):q&&q.inc?'in the park ticket':p.p?['','Cheap','Mid-price','Pricey'][p.p]||'':''};
function gBestRow(p,k){const on=gIn(p),n=p.k==='hotel'?gNight(p):null,meta=[p.k==='food'?p.cu||'Food':p.k==='shop'?(p.rl==='cheap'?'Cheap':'Best store'):p.k==='hotel'?gStayTag(p).split(' · ')[0]:(GK[p.k]||['Place'])[0],
    p.a,p.k==='walk'?gHours(p.h):'',n!=null?fmtN(n)+' COP a night':gRowPrice(p)].filter(Boolean).join(' · ');
  return `<li class="gsp" data-act="gopen" data-g="p:${p.id}" data-gh="p:${p.id}"><span class="gt">${k+1}</span><span class="gph">${gPh(p,250)}<em class="xq${on?' on':''}" role="button" data-act="gsave" data-g="${p.id}" aria-label="${on?'Saved · take out':'Save as an idea'}">${ic('plus',14,2.8)}${ic('check',13,3)}</em></span><span class="gtx"><b>${esc(p.n)}</b><span>${esc(p.y||'')}</span><small>${esc(meta)}</small></span></li>`}
function gBestPage(c,L){const days=(L.days||[]).slice(0,3);
  return `<div class="gbest">${gBest(c,L).map(([k,n,ps,all])=>`<section class="gbs"><div class="gbh"><h3>${esc(n)}</h3>${all>ps.length?`<button class="lnk" data-act="gt" data-k="${k}">See all ${all}</button>`:''}</div><ol class="gtl">${ps.map(gBestRow).join('')}</ol></section>`).join('')}
    ${days.length?`<section class="gbs"><div class="gbh"><h3>Ready-made days</h3><button class="lnk" data-act="gt" data-k="plan">Plan a day</button></div><ol class="gtl">${days.map((d,i)=>{const S=d.s.map(s=>GD.P[s[1]]).filter(Boolean),p=S[0]||{};
      return `<li class="gsp" data-act="gopen" data-g="d:${d.id}"><span class="gt">${i+1}</span><span class="gph">${gPh(p,250)}</span><span class="gtx"><b>${esc(d.n)}</b><span>${esc(S.map(x=>x.n).join(' · '))}</span><small>${d.s[0][0]} – ${gEnd(d.s[d.s.length-1][0],(S[S.length-1]||{}).h)} · ${d.s.length} stops</small></span></li>`}).join('')}</ol></section>`:''}</div>`}
function gMos(ps){ps=ps.filter(p=>p&&p.img).slice(0,4);if(!ps.length)return `<span class="gmos n0"></span>`;
  return `<span class="gmos n${ps.length}">${ps.map((p,i)=>`<span><img src="${esc(gImg(p.img,i?250:500))}" alt="" loading="lazy" decoding="async" onerror="exRetry(this)"></span>`).join('')}</span>`}
function gDayCard(d){const S=d.s.map(s=>GD.P[s[1]]);const last=S[S.length-1];
  return `<button class="gcard gday" data-act="gopen" data-g="d:${d.id}">${gMos(S)}<span class="gcb"><i class="gtag" style="background:${GTC[d.t]||'var(--ink)'}">${esc(GT[d.t]||d.t)}</i><b>${esc(d.n)}</b>
    <span class="gtm">${d.s[0][0]} – ${gEnd(d.s[d.s.length-1][0],last.h)}<small>${d.s.length} stops</small></span><span class="gst">${S.map(p=>esc(p.n)).join(' · ')}</span></span></button>`}
function gEnd(t,h){const [a,b]=t.split(':').map(Number),m=a*60+b+Math.round((h||1)*60);return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
const gHost=u=>{const h=String(u).replace(/^https?:\/\/((www|m|[a-z]{2})\.)?/,'').split('/')[0];return ({'trip.com':'Trip.com','tripadvisor.com':'Tripadvisor','booking.com':'Booking.com','agoda.com':'Agoda','en.wikivoyage.org':'Wikivoyage','wikivoyage.org':'Wikivoyage','openstreetmap.org':'OpenStreetMap'})[h]||h};
function gPh(p,w){const u=dImg(p);return u?`<img src="${esc(gImg(u,w))}" alt="" loading="lazy" decoding="async" data-ic="${(GK[p.k]||[])[1]||'pin'}" style="--k:${GKC[p.k]||'var(--ink-3)'}" onerror="exRetry(this)">`:`<span class="gnone" style="--k:${GKC[p.k]||'var(--ink-3)'}">${ic((GK[p.k]||[])[1]||'pin',26,1.8)}</span>`}
function gPlaceCard(p){const on=gIn(p);
  return `<button class="gcard gpl" data-act="gopen" data-g="p:${p.id}"><span class="gph">${gPh(p,500)}${p.rk?`<b class="grk">${p.rk}</b>`:''}<em class="xq${on?' on':''}" role="button" data-act="gsave" data-g="${p.id}" aria-label="${on?'Saved · take out':'Save as an idea'}">${ic('plus',14,2.8)}${ic('check',13,3)}</em></span>
    <span class="gcb"><span class="gmeta"><i style="color:${GKC[p.k]}">${p.top?gStayTag(p):esc(p.cu||GK[p.k][0])}</i>${p.km?`<span>${p.km} km</span>`:p.w&&p.w!=='any'?`<span>${GW[p.w]}</span>`:''}${p.h?`<span>${gHours(p.h)}</span>`:''}${p.top?'':dCardMeta(p)}</span><b>${esc(p.n)}</b><span class="gwhy">${esc(p.y)}</span>${p.top?gStay(p):''}${p.a?`<span class="garea">${ic('pin',12,2.2)}${esc(p.a)}</span>`:''}${dCardTags(p)}</span></button>`}
// the best hotels, but none over US$400 a night for the three of us (the cheaper of one room for 3 or two rooms):
// those under it keep their order and are numbered again; one with no price yet follows; dearer ones drop to the end of the list
const STAYCAP=400;
const gNight=p=>{const v=[p.one,p.two].filter(o=>o&&o.pr!=null).map(o=>toCOP(o.pr,p.pc));return v.length?Math.min(...v):null};
function gStayList(P){const H=P.filter(p=>p.k==='hotel'),cap=STAYCAP*rate('USD'),g=p=>!p.top?3:gNight(p)==null?1:gNight(p)<=cap?0:2;
  const L=H.sort((a,b)=>g(a)-g(b)||(a.top||99)-(b.top||99));let n=0;for(const p of L)p.rk=g(p)===0?++n:0;return L}
const gStayTag=p=>{const k=p.st===5?'Five-star':'Top hotel';return p.rk?k+' · no. '+p.rk:gNight(p)==null?k+' · no price yet':'Over US$'+STAYCAP+' a night'};
// a night for the three of us: one room that takes 3, or two rooms; in the local money and in pesos
function gStay(p,full){const sym=CURS[p.pc]||(p.pc?p.pc+' ':''),row=(n,o)=>`<span class="ghr"><small>${n}</small>${o&&o.pr!=null?`<b>${sym}${fmtN(o.pr)}</b><em>${fmtN(toCOP(o.pr,p.pc))} COP</em>`:`<i>${full?'no room for 3 listed':'not listed'}</i>`}</span>`;
  if(!p.one&&!p.two)return p.ref&&p.ref.pr!=null?`<span class="ghp"><span class="ghr"><small>From, any room</small><b>${sym}${fmtN(p.ref.pr)}</b><em>no price for 3 yet</em></span></span>`:'';
  return `<span class="ghp">${row('1 room for 3',p.one)}${row('2 rooms',p.two)}</span>${full?`<p class="ghn">${p.one&&p.one.room?esc(p.one.room)+'. ':''}${p.two&&p.two.room?esc(p.two.room)+'. ':''}A night with taxes, on Trip.com for ${esc(fmtSeenD(p.pd))}, seen ${esc(fmtSeenD(p.seen))}.</p>`:''}`}
const fmtSeenD=s=>{const d=s&&new Date(s+'T12:00');return d&&!isNaN(d)?d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):''};
// a brand: its photo, what kind of shop, the price range of what people buy there, where its store is
function gBrandCard(b,cid){const pi=!b.img&&((b.items||[]).find(i=>i.img)||{}).img,st=gStores(b,cid),f=st[0],on=st.some(gIn),pr=(b.items||[]).map(i=>i.pr).filter(v=>v!=null),lo=Math.min(...pr),hi=Math.max(...pr);
  return `<button class="gcard gpl" data-act="gopen" data-g="b:${b.id}"><span class="gph">${b.img?`<img src="${esc(gImg(b.img,500))}" alt="" loading="lazy" decoding="async" onerror="exRetry(this)">`:pi?`<img class="gpi" src="${esc(pi)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">`:`<span class="gnone" style="--k:${GKC.shop}">${ic('bag',26,1.8)}</span>`}${f?`<em class="xq${on?' on':''}" role="button" data-act="gsave" data-g="${f.id}" aria-label="${on?'Saved · take out':'Save the store as an idea'}">${ic('plus',14,2.8)}${ic('check',13,3)}</em>`:''}</span>
    <span class="gcb"><span class="gmeta"><i style="color:${GKC.shop}">${esc(SHC[b.cat]||'Shopping')}</i>${pr.length?`<span class="gpr">${CURS[b.cur]||''}${fmtN(lo)}${hi>lo?' – '+fmtN(hi):''}</span>`:''}</span><b>${esc(b.n)}</b><span class="gwhy">${esc(b.y)}</span>${f&&f.a?`<span class="garea">${ic('pin',12,2.2)}${esc(f.a)}${st.length>1?' · '+st.length+' stores':''}</span>`:''}</span></button>`}
function gRouteCard(r){const A=GD.C[r.f],B=GD.C[r.to];
  return `<button class="gcard grt" data-act="gopen" data-g="r:${r.id}"><span class="gcb"><span class="grh"><b>${esc(r.n)}</b><i>${esc(gMode(r.m))}</i></span><span class="gtm">${esc(r.d)}</span>
    <span class="gline"><u title="${esc(A?A.n:'')}"></u>${r.s.map(s=>`<em></em><span title="${esc(s.n)}">${s.img?`<img src="${esc(gImg(s.img,120))}" alt="" loading="lazy">`:''}</span>`).join('')}<em></em><u title="${esc(B?B.n:'')}"></u></span>
    <span class="gst">${r.s.map(s=>esc(s.n.split(':')[0])).filter((v,i,a)=>a.indexOf(v)===i).join(' · ')}</span><span class="gwhy">${esc(r.y)}</span></span></button>`}
const gMode=m=>({plane:'Flight',boat:'Boat',ferry:'Ferry',car:'Car',bus:'Bus',flight:'Flight',mix:'Train and boat'})[m]||m;

// ---- one day, place or route, in place of the list ----
function gShow(force){const el=$('#xview'),lay=el&&el.querySelector('.xlay');if(!lay)return;const sc=el.querySelector('.xsc');const o=UI.xd||'';
  const sig=o+'|'+(o?gSig(o):'');if(!force&&lay.dataset.o===o&&lay.dataset.s===sig)return;const was=lay.dataset.o||'';lay.dataset.o=o;lay.dataset.s=sig;
  const h=o&&gDetail(o);if(!h){UI.xd=null;if(was){el.classList.remove('xplace');lay.innerHTML='';sc.scrollTop=UI.xst||0}return}
  if(!was)UI.xst=sc.scrollTop;lay.innerHTML=h;el.classList.add('xplace');if(was!==o)sc.scrollTop=0}
function gSig(o){const [k,id]=o.split(':');if(k==='b'){const b=GD.B[id];return b?gStores(b,UI.xg).map(p=>gIn(p)?1:0).join('')+'|'+rate(b.cur):''}if(k==='p'){const p=GD.P[id];return p?(gIn(p)?1:0)+'|'+(p.g?p.g.length:'-')+'|'+dSavedBy(p).map(i=>(i.votes||[]).join('')+'/'+(i.nay||[]).join('')+i.by).join()+'|'+((T.covers||{})[id]||'')+'|'+(EXD?1:0)+ME:''}
  if(k==='d'){const d=GD.D[id];return d?d.s.map(s=>gIn(GD.P[s[1]])?1:0).join('')+T.cities.map(c=>c.id+c.nights).join(''):''}return ''}
// a brand opened: what it is, what things cost there (with our money), the visitor tax rule, its stores in this city
const gMon=d=>{const m=/^(\d{4})-(\d{2})/.exec(d||'');return m?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m[2]-1]+' '+m[1]:''};
function gBrand(b,c,back){if(!b||!c)return '';const st=gStores(b,c.id),f=st[0],on=f&&gIn(f),t=f&&(exNear(gLL(f))||exNear(gLL(f),400)),tax=(GD.shoptax||{})[b.mk]||[],cur=T.currency||'COP';
  return `<div class="xpl">${back}<h3>${esc(b.n)}</h3>
    ${b.img?`<div class="xgal"><figure style="--ar:3/2"><img src="${esc(gImg(b.img,960)||b.img)}" alt="" decoding="async" onerror="exRetry(this)">${exBy(b.ib)?`<figcaption>${esc(exBy(b.ib))}</figcaption>`:''}</figure></div>`:''}
    <p>${esc(b.y)}</p>
    <div class="xtags"><span style="color:${GKC.shop}">${ic('bag',12,2.4)} ${esc(SHC[b.cat]||'Shopping')}</span>${b.local?`<span lang="${b.mk==='JP'?'ja':'zh'}">${esc(b.local)}</span>`:''}<span>${ic('pin',12,2.2)} ${st.length} store${st.length>1?'s':''} in ${esc(c.n)}</span></div>
    ${(b.items||[]).length?`<div class="sl gsl">What it costs</div><ul class="gprl">${b.items.map(i=>`<li><a href="${esc(i.u)}" target="_blank" rel="noopener">${i.img?`<img src="${esc(i.img)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">`:''}<span>${esc(i.n)}${i.note?`<small>${esc(i.note)}</small>`:''}</span><b>${CURS[b.cur]||''}${fmtN(i.pr)}<small>${fmtN(toCOP(i.pr,b.cur))} ${esc(cur)}</small></b></a></li>`).join('')}</ul>
      <div class="gsrc"><span>Tap a price to see the page it comes from</span>${b.chk?`<span>Checked ${gMon(b.chk)}</span>`:''}</div>`:''}
    ${tax.map(x=>`<div class="gsrc"><span>${esc(x.t)}</span><a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(gHost(x.u))}</a></div>`).join('')}
    ${st.length?`<div class="sl gsl">Stores in ${esc(c.n)}</div><ul class="gprl">${st.map(p=>`<li><button data-act="gopen" data-g="p:${p.id}"><span>${esc(p.n)}<small>${esc([p.fl?'Flagship':'',p.a].filter(Boolean).join(' · '))}</small></span>${gIn(p)?ic('check',14,2.6):ic('chev',14,2.4)}</button></li>`).join('')}</ul>`:''}
    <div class="xbtns">${f?(on?`<button class="xdone" data-act="gsave" data-g="${f.id}">${ic('check',14,2.6)} Saved</button>`:`<button class="pri" data-act="gsave" data-g="${f.id}">${ic('plus',14,2.6)} ${t?'Save to '+esc(t.name.split(' · ')[0]):'Save as an idea'}</button>`):''}${b.site?`<a class="sec" href="${esc(b.site)}" target="_blank" rel="noopener">${esc(gHost(b.site))}</a>`:''}${f?`<a class="sec" href="https://www.google.com/maps/search/?api=1&query=${f.ll[0]},${f.ll[1]}" target="_blank" rel="noopener">Maps</a>`:''}</div></div>`}
// between two places of a guide plan: the same suggestion the itinerary makes (walk under about 2 km, the metro when a line runs between them,
// else DiDi, a taxi in Japan), with the lines to take; far apart, the train
function gMove(a,b){const k=km(a,b);if(k>40)return [ic('train',13,2.2),Math.round(k/50*60+20)+' min by train or car'];
  const c=T.cities.filter(x=>!x.travel&&x.lat!=null).sort((x,y)=>km(x,a)-km(y,a))[0],H=hopPlan(a,b,c&&km(c,a)<70?c:null);return [ic(hopIcon(H.mode),13,2.2),hopTxt(H)]}
function gDetail(o){const [k,id]=o.split(':'),c=GD.C[UI.xg];const back=`<div class="xplh gbk"><button class="ib xback" data-act="gback" aria-label="Back">${ic('chevl',18,2.4)}</button><span>${esc(c?c.n:'')}</span>${gDockBtns()}</div>`;
  if(k==='d'){const d=GD.D[id];if(!d)return '';const S=d.s.map(s=>GD.P[s[1]]),last=S[S.length-1];let walk=0;for(let i=1;i<S.length;i++)walk+=km(gLL(S[i-1]),gLL(S[i]));
    const t=gNearTrip(GD.C[d.c]);let put='';
    if(t){const st=cityStarts()[t.id],n=Math.max(1,t.nights);put=`<div class="gput"><span>Put on</span>${Array.from({length:n},(_,i)=>`<button data-act="gput" data-g="${d.id}" data-n="${st+i}">${esc(fmtDay(st+i,{weekday:'short',day:'numeric'}))}</button>`).join('')}</div>`}
    const all=S.every(gIn);
    return `<div class="xpl gdl">${back}<i class="gtag" style="background:${GTC[d.t]}">${esc(GT[d.t]||d.t)}</i><h3>${esc(d.n)}</h3><p>${esc(d.y)}</p>
      <div class="gchip2"><span>${ic('clock',13,2.2)}${d.s[0][0]} – ${gEnd(d.s[d.s.length-1][0],last.h)}</span><span>${d.s.length} stops</span><span>${walk<1?'All close by':Math.round(walk)+' km between the stops'}</span></div>
      <div class="gfoot">${all?`<button class="xdone" data-act="gsaveall" data-g="${d.id}">${ic('check',14,2.6)} Stops saved</button>`:`<button class="sec" data-act="gsaveall" data-g="${d.id}">${ic('plus',14,2.6)} Save the stops</button>`}${put}</div>
      <ol class="gtl">${S.map((p,i)=>{const mv=i?gMove(gLL(S[i-1]),gLL(p)):null;return `${mv?`<li class="gmv">${mv[0]}${mv[1]}</li>`:''}<li class="gsp" data-act="gopen" data-g="p:${p.id}" data-gh="p:${p.id}"><span class="gt">${d.s[i][0]}</span><span class="gph">${gPh(p,250)}<b>${i+1}</b></span><span class="gtx"><b>${esc(p.n)}</b><span>${esc(p.y)}</span><small>${esc(GK[p.k][0])}${p.h?' · '+gHours(p.h):''}${p.p?' · '+gYen(p.p):''}</small></span></li>`}).join('')}</ol>
    </div>`}
  if(k==='p'){const p=GD.P[id];if(!p)return '';const on=gIn(p),t=exNear(gLL(p))||exNear(gLL(p),400);const cv=dImg(p),ph=dGal([...(cv?[{u:gImg(cv,960)||cv,w:p.iw||4,h:p.ih||3,cv:1,by:cv===p.img?p.ib:'',dish:cv===p.img&&p.io==='dish'}]:[]),...(p.g||[]).filter(g=>!cv||gBase(g.u)!==gBase(cv))]);
    return `<div class="xpl">${back}<h3>${esc(p.n)}</h3>
      ${ph.length?`<div class="xgal">${ph.map((g,i)=>`<figure style="--ar:${g.w}/${g.h}"><img src="${esc(g.u)}" alt="" ${i?'loading="lazy"':''} decoding="async" onerror="exRetry(this)">${exBy(g.by)||g.jul||g.dish?`<figcaption>${esc([g.dish?'The dish, not this place':'',exBy(g.by),g.jul?'summer photo':''].filter(Boolean).join(' · '))}</figcaption>`:''}${g.cv?'':`<button class="gcov" data-act="dcover" data-g="${p.id}" data-u="${esc(g.u.replace(/\/\d+px-/,'/500px-'))}">Use as cover</button>`}</figure>`).join('')}${p.g||!p.wt?'':'<figure class="xgw" style="--ar:3/4"></figure>'}</div>`:`<div class="gbig">${gPh(p)}</div>`}
      <p>${esc(p.y)}</p>${p.o?`<p class="dpord"><b>${p.k==='food'?'Order':p.k==='shop'?'Prices':'Do'}</b> ${esc(p.o)}</p>`:''}${p.rbk?'':gBook(p)}${gResearch(p)}${p.tr?`<p class="dpord"><b>Popular online</b> ${esc(gNoUrl(p.tr))}</p>`:''}${dpWalk(p)}
      <div class="xtags"><span style="color:${GKC[p.k]}">${ic(GK[p.k][1],12,2.4)} ${esc(GK[p.k][0])}</span>${p.a?`<span>${ic('pin',12,2.2)} ${esc(p.a)}</span>`:''}${p.zh||p.lo?`<span lang="${(GD.C[p.c]||{}).co==='Japan'?'ja':'zh'}">${esc(p.zh||p.lo)}</span>`:''}${p.tier?`<span>${esc(p.tier[0].toUpperCase()+p.tier.slice(1))}</span>`:''}${p.cu?`<span>${esc(p.cu)}</span>`:''}${p.km?`<span>${ic('walk',12,2.2)} ${p.km} km</span>`:''}${p.aw?`<span>${esc(p.aw)}</span>`:''}${p.bk?`<span>${esc(p.bk.charAt(0).toUpperCase()+p.bk.slice(1))}</span>`:''}${p.sub&&p.k==='food'?`<span>Known for ${esc(p.sub)}</span>`:''}${p.w&&p.w!=='any'?`<span>Best: ${GW[p.w].toLowerCase()}</span>`:''}${p.h?`<span>${ic('clock',12,2.2)} ${gHours(p.h)}</span>`:''}${dPriceChip(p)}</div>
      ${p.top?gStay(p,1):''}
      ${p.b&&GD.B[p.b]?`<button class="ghostb gtob" data-act="gopen" data-g="b:${p.b}">${ic('bag',14,2.2)} ${esc(GD.B[p.b].n)}: prices and stores${ic('chev',14,2.4)}</button>`:''}${dDetail(p)}${gUsed(p)}
      <div class="xbtns">${on?`<button class="xdone" data-act="gsave" data-g="${p.id}">${ic('check',14,2.6)} Saved</button>`:`<button class="pri" data-act="gsave" data-g="${p.id}">${ic('plus',14,2.6)} ${t?'Save to '+esc(t.name.split(' · ')[0]):'Save as an idea'}</button>`}
        ${p.wt?`<a class="sec" href="https://en.wikipedia.org/wiki/${esc(encodeURIComponent(p.wt.replace(/ /g,'_')))}" target="_blank" rel="noopener">Wikipedia</a>`:''}${!p.wt&&(p.book||p.src)?`<a class="sec" href="${esc(p.book||p.src)}" target="_blank" rel="noopener">${esc(gHost(p.book||p.src))}</a>`:''}<a class="sec" href="https://www.google.com/maps/search/?api=1&query=${p.ll?p.ll[0]+','+p.ll[1]:esc(encodeURIComponent(p.n+' '+((GD.C[p.c]||{}).n||'')))}" target="_blank" rel="noopener">Maps</a>${p.am?`<a class="sec" href="${esc(p.am)}" target="_blank" rel="noopener">Amap</a>`:''}</div></div>`}
  if(k==='b')return gBrand(GD.B[id],c,back);
  if(k==='r'){const r=GD.R[id];if(!r)return '';const A=GD.C[r.f],B=GD.C[r.to];
    return `<div class="xpl gdl">${back}<i class="gtag" style="background:#2F64E0">${esc(gMode(r.m))}</i><h3>${esc(r.n)}</h3><p>${esc(r.y)}</p><div class="gchip2"><span>${ic('clock',13,2.2)}${esc(r.d)}</span><span>${r.s.length} stops on the way</span></div>
      <ol class="gtl grl"><li class="gend"><span class="gt"></span><span class="gdot"></span><span class="gtx"><b>${esc(A?A.n:r.f)}</b></span></li>
      ${r.s.map((s,i)=>`<li class="gsp" data-gh="s:${r.id}:${i}"><span class="gt"></span><span class="gph">${s.img?`<img src="${esc(gImg(s.img,250))}" alt="" loading="lazy">`:`<span class="gnone" style="--k:#2F64E0">${ic('pin',22,1.8)}</span>`}<b>${i+1}</b></span><span class="gtx"><b>${esc(s.n)}</b><span>${esc(s.y)}</span>${s.h?`<small>${esc(s.h)}</small>`:''}</span></li>`).join('')}
      <li class="gend"><span class="gt"></span><span class="gdot"></span><span class="gtx"><b>${esc(B?B.n:r.to)}</b></span></li></ol></div>`}
  return ''}
// what the research found and a second agent checked: status, hours, price, address, station, booking
function gResearch(p){if(!p.rid)return '';const row=(b,t,u)=>t?`<p class="dpord"><b>${b}</b> ${esc(t)}${u?` · <a href="${esc(u)}" target="_blank" rel="noopener">${esc(gHost(u))}</a>`:''}</p>`:'';
  const st={closed:'Closed',moved:'Moved',seasonal:'Seasonal'}[p.rst];
  return (st||p.rdc?row(st||'Your dates',p.rsn||''):p.rsn?row('Note',p.rsn):'')+row('Hours',[p.hrs,p.cd&&p.cd.length?'closed '+p.cd.map(w=>WDN[w]).join(', '):''].filter(Boolean).join(' · '))
    +row('Price',p.pn?p.pn+(p.pseen?' (checked '+new Date(p.pseen+'T00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})+')':''):'',p.ps)
    +(p.rbk&&p.rbk.n?row('Book ahead',[p.rbk.h,p.rbk.d!=null?'opens '+p.rbk.d+' days before':''].filter(Boolean).join(' · ')):'')
    +row('Address',[p.ad,p.adl].filter(Boolean).join(' · '))+row('Station',p.sta||'')}
// the ideal days a place is part of, as links
const gBase=u=>decodeURIComponent(String(u||'').split('/').pop()).replace(/^\d+px-/,'').toLowerCase();
function gUsed(p){const ds=GD.days.filter(d=>d.s.some(s=>s[1]===p.id));return ds.length?`<div class="gused"><span>Part of</span>${ds.map(d=>`<button data-act="gopen" data-g="d:${d.id}"><i style="background:${GTC[d.t]}"></i>${esc(d.n)}</button>`).join('')}</div>`:''}

// ---- prices the guide knows for things in the trip that have none ----
// the guide place an item came from, else the same name within 5 km; only a price read on a page, never a level or a park's ticket
// the guide place a trip item is: the one it was saved from, else the same name within 5 km
function gPlaceOf(i){if(!GD)return null;const n=(i.title||'').toLowerCase();return GD.P[i.gp]||(i.lat!=null&&GD.places.find(p=>p.n.toLowerCase()===n&&p.ll&&km(gLL(p),i)<5))||null}
// the weekdays a place is closed (0 = Sunday), as its notes say: "closed Mondays", "closed Sundays and Mondays", "closed Mondays and Fridays"
const GWD=['sun','mon','tues','wednes','thurs','fri','satur'];
function gClosed(p){if(!p)return [];if(p.cd)return p.cd;if(p._cd)return p._cd;const t=[p.y,p.pn,p.bkn,p.o].filter(Boolean).join(' '),out=new Set();
  for(const m of t.matchAll(/closed (?:on )?((?:(?:mon|tues|wednes|thurs|fri|satur|sun)days?(?:,|\s+and|\s+or|\/)?\s*)+)/gi))for(const w of m[1].toLowerCase().matchAll(/(mon|tues|wednes|thurs|fri|satur|sun)day/g))out.add(GWD.indexOf(w[1]));
  if(dCrowd(p).includes('Closed Mondays'))out.add(1);return p._cd=[...out]}
// when a place's tickets have to be bought, from the editors' booking note: how many days before the visit the sale opens
// ("exactly 7 days ahead", "up to 14 days ahead", "3-5 days ahead" -> the earliest, "2-4 weeks ahead"), the hour it opens, and
// Ghibli's "on the 10th for the following month". No number in the note, no date: the to-do says only what the note says.
const GNUM={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,fourteen:14,a:1};
function gBookBy(p){const b=gNoUrl(p&&p.bkn||'').trim();if(!b||/^(not required|no |optional|buy (entry )?on site|same-day|pagoda climb)/i.test(b)||/no advance booking|on site only|^\w+ queue/i.test(b))return null;
  const t=b.toLowerCase().replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|fourteen|a)\b(?=[\s-]+(days?|weeks?)\b)/g,m=>GNUM[m]);let days=null;
  for(const m of t.matchAll(/(\d+)(?:\s*[-–]\s*(\d+))?\s*(day|week)s?\s+(ahead|before|out)/g)){const n=+(m[2]||m[1])*(m[3]==='week'?7:1);if(days==null||n>days)days=n}
  if(days==null&&/a week or more ahead/.test(t))days=7;
  const at=(t.match(/(?:sale|release[sd]?)[^.;]*?\b(\d{1,2}:\d{2})\b/)||[])[1]||null,ghibli=/on the (\d+)(?:st|nd|rd|th) for the following month/.exec(t);
  return {days,at,mon:ghibli?+ghibli[1]:null,note:b.split(/[.;]\s/)[0].replace(/[;:,.]\s*$/,'')}}
function gPriceFor(i){if(!GD||i.price!=null&&i.price!==''||i.kind==='stay'||i.kind==='flight'||i.kind==='train'||i.kind==='ride')return null;
  const p=gPlaceOf(i);
  // a night ticket is no price for a morning visit
  if(p&&/\bnight\b/i.test(p.pn||'')&&i.t&&toMin(i.t)<17*60)return null;
  return p&&p.pr!=null&&p.pc&&!p.pinc?p:null}
function gFillRow(its){if(!GD){gdLoad();return ''}const M=its.map(i=>[i,gPriceFor(i)]).filter(x=>x[1]);if(!M.length)return '';
  return `<div class="pres fres gfill">${ic('wallet',18,2.2)}<span class="ftx"><b>${M.length} ${M.length===1?'has':'have'} a price in the guide</b>${M.map(([i,p])=>`<small>${esc(i.title)}: <b>${esc(dPriceTxt({v:p.pr,cur:p.pc}))}</b>${p.pn&&!(p.pr===0&&/^free\b/i.test(p.pn))?' · '+esc(p.pn):''}</small>`).join('')}</span><button class="pri sm" data-act="gfill">Use them</button></div>`}
ACT.gfill=()=>{const M=T.items.filter(i=>inPlan(i)).map(i=>[i,gPriceFor(i)]).filter(x=>x[1]);if(!M.length)return;
  change(()=>{for(const [i,p] of M){i.price=p.pr;i.cur=p.pc;i.per='each'}},{text:'took '+M.length+' prices from the guide'});toast(M.length+' prices from the guide',true)};

// ---- into the trip, only when asked ----
function gItem(p,o={}){const t=exNear(gLL(p))||exNear(gLL(p),400);
  const pr=p.k!=='hotel'&&!p.pinc&&p.pr!=null&&p.pc?{price:p.pr,cur:p.pc,per:'each'}:{};
  return newItem(Object.assign({kind:p.k==='food'?'food':p.k==='hotel'?'stay':'place',title:p.n,sub:p.y,city:t?t.id:p.ll?null:plTripOf(p),lat:p.ll?p.ll[0]:undefined,lon:p.ll?p.ll[1]:undefined,photos:p.img?[p.img]:[],gp:p.id,wiki:p.wt||undefined,dur:Math.round((p.h||1)*60)},pr,o))}
function gSave(p){if(gIn(p)){const gone=T.items.filter(i=>i.gp===p.id||(i.title||'').toLowerCase()===p.n.toLowerCase());change(()=>{T.items=T.items.filter(i=>!gone.includes(i))},{text:'took '+p.n+' out of the ideas'});toast('Taken out',true);return}
  const it=gItem(p);change(()=>T.items.push(it),{text:'saved '+p.n+' from Explore',ref:it.id});const c=T.cities.find(x=>x.id===it.city);toast(c?'Saved to No date yet in '+c.name.split(' · ')[0]:'Saved to ideas',true)}
function gSaveAll(d){const S=d.s.map(s=>GD.P[s[1]]).filter(p=>!gIn(p));if(!S.length)return;const its=S.map(p=>gItem(p));change(()=>T.items.push(...its),{text:'saved the stops of '+d.n});toast(its.length+' stops saved as ideas',true)}
function gPut(d,n){const c=cityOnDay(n);if(!c)return;const st=cityStarts()[c.id];
  const its=d.s.map(([t,id])=>{const p=GD.P[id],had=T.items.find(i=>i.gp===id&&i.dOff==null);return had?Object.assign(had,{dOff:n-st,t,city:c.id}):gItem(p,{city:c.id,dOff:n-st,t})});
  const fresh=its.filter(i=>!T.items.includes(i));change(()=>T.items.push(...fresh),{text:'put '+d.n+' on day '+n});toast(d.n+' is on '+fmtDay(n),true)}

// ---- the map ----
// the part of the map that Explore leaves free, in the map's own pixels
function exFree(){const r=MAP.el.getBoundingClientRect(),f=exFrame();
  if(gDock())return {x0:24,y0:24,x1:Math.max(200,r.width-($('#xview')||{}).offsetWidth-40||r.width-560),y1:r.height-24,r};
  const top=Math.min(r.height,f.top+f[XS.snap==='high'?'mid':XS.snap]-r.top);return {x0:30,y0:f.ph?70:30,x1:r.width-30,y1:Math.max((f.ph?70:30)+120,top-30),r}}
function fitFree(lls,maxZ=15){if(!MAP.el||!lls.length)return;const F=exFree(),pts=lls.map(([lat,lon])=>wxy(lon,lat)),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),w=F.x1-F.x0-60,h=F.y1-F.y0-70;
  const z=clamp(Math.log2(Math.min(w/((x1-x0)*256||1e-9),h/((y1-y0)*256||1e-9))),3,maxZ),W=256*Math.pow(2,z);
  camTo(z,(x0+x1)/2-((F.x0+F.x1)/2-F.r.width/2)/W,(y0+y1)/2-((F.y0+F.y1)/2+10-F.r.height/2)/W)}
// what is on the map: the open day, place or route; else what the tab lists
function gFocus(o){if(!o)return null;const [k,id]=o.split(':');return k==='d'?GD.D[id]&&{k,d:GD.D[id]}:k==='p'?GD.P[id]&&GD.P[id].ll&&{k,p:GD.P[id]}:k==='r'?GD.R[id]&&{k,r:GD.R[id]}:k==='b'?GD.B&&GD.B[id]&&{k,b:GD.B[id]}:null}
function gFit(o){if(!GD||!exOn()||!UI.xg)return;if(UI.xg==='@top'){const ts=gTops(UI.xc);return fitFree(ts.map(t=>t.ll),6)}const f=gFocus(o===undefined?UI.xd:o);
  if(f&&f.k==='p'){const p=f.p,z=clamp(Math.max(MAP.z,14),3,16);const F=exFree(),W=256*Math.pow(2,z),[x,y]=wxy(p.ll[1],p.ll[0]);camTo(z,x-((F.x0+F.x1)/2-F.r.width/2)/W,y-((F.y0+F.y1)/2+30-F.r.height/2)/W);return}
  if(!f&&dpOn()){const d=GD.D['@plan'];if(d&&d.c===UI.xg&&d.s.length)return fitFree(d.s.map(s=>GD.P[s[1]].ll),15.5)}
  if(f&&f.k==='p'&&f.p.k==='walk'&&f.p.pts)return fitFree(f.p.pts.map(x=>x.ll),16);
  if(f&&f.k==='d')return fitFree(f.d.s.map(s=>GD.P[s[1]].ll),15.5);
  if(f&&f.k==='r')return fitFree(gRoutePath(f.r),9);
  if(f&&f.k==='b'){const st=gStores(f.b,UI.xg);if(st.length)return fitFree(st.map(p=>p.ll),15)}
  const L=gLists(UI.xg),c=GD.C[UI.xg];
  if(UI.xt==='routes'||UI.xg==='@routes'){const pts=L.routes.flatMap(gRoutePath);return fitFree(pts,9)}
  const ps=(UI.xt==='best'?gBest(c,L).flatMap(s=>s[2]):UI.xt==='shop'?L.stores.concat(L.rstores):L[UI.xt]||[]).filter(p=>km(gLL(p),gLL(c))<40);fitFree(ps.length?ps.map(p=>p.ll):[c.ll],14)}
const gLine=(pts,col,w,dash)=>{const d='M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L');
  return `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w+5}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${dash?` stroke-dasharray="${dash}"`:''}/>`};
function gPinH(p,x,y,cls='',n){return `<span class="xpin gp${p.img?'':' dot'}${gIn(p)?' in':''}${cls}" style="left:${x}px;top:${y}px;${p.img?'':'--k:'+(GKC[p.k]||'#475569')}" data-act="gopen" data-g="p:${p.id}" data-gp="${p.id}" aria-label="${esc(p.n)}">${p.img?`<img src="${esc(gImg(p.img,120))}" alt="" loading="lazy" decoding="async">`:ic((GK[p.k]||[])[1]||'pin',14,2.2)}${n?`<b>${n}</b>`:''}</span>`}
function gBig(p,x,y,placed){const R=[x-34,y-76,x+34,y+30];R.keep=1;placed.push(R);
  return `<span class="xpbig" style="left:${x}px;top:${y}px" data-act="gopen" data-g="p:${p.id}"><span class="xpbp">${p.img?`<img src="${esc(gImg(p.img,250))}" alt="">`:`<span class="gnone" style="--k:${GKC[p.k]}">${ic(GK[p.k][1],22,1.8)}</span>`}</span><b>${esc(p.n)}</b></span>`}
function gMap(scr,on,free,placed){const out={s:'',h:''};if(!GD||!UI.xg)return out;if(UI.xg==='@top')return gTopMap(scr,on,free,placed);let f=gFocus(UI.xh)||gFocus(UI.xd);const L=gLists(UI.xg);if(f&&f.k==='p'&&UI.xd&&UI.xd[0]!=='p')f=gFocus(UI.xd)||f;
  if(dpOn()&&!UI.xd&&(!f||f.k==='p')){const d=GD.D['@plan'];if(d&&d.c===UI.xg&&d.s.length)f={k:'d',d}}
  const S=p=>scr(p.ll[1],p.ll[0]);
  if(f&&f.k==='d'){const ps=f.d.s.map(s=>GD.P[s[1]]),xy=ps.map(S);const G=waySvg(wayDay('g'+(f.d.id||f.d.n||''),[...ps.slice(1).flatMap((p,k)=>wayHop(gLL(ps[k]),gLL(p)).pcs),...ps.filter(p=>p.k==='walk').map(p=>({t:'trail',ll:dpLL(p)})).filter(w=>w.ll.length>1)]),'g');out.s+=G.s+G.v;
    ps.forEach((p,i)=>{const [x,y]=xy[i];const R=[x-22,y-22,x+22,y+22];R.keep=1;placed.push(R);out.h+=gPinH(p,x,y,' num',i+1)});
    const hp=gFocus(UI.xh);if(hp&&hp.k==='p'){const [x,y]=S(hp.p);out.h+=gBig(hp.p,x,y,placed)}return out}
  if(f&&f.k==='r'||UI.xt==='routes'||UI.xg==='@routes'){const rs=f&&f.k==='r'?[f.r,...L.routes.filter(r=>r!==f.r)]:L.routes;
    out.s+=railNet(scr);
    // the route pointed at stands out; a ferry or river boat shows its way over the water in sea blue, with the boat sailing it
    rs.slice().reverse().forEach(r=>{const hot=f&&f.r===r,pts=gRoutePath(r).map(([a,b])=>scr(b,a)),d=pathD(pts),sea=r.m==='ferry'||r.m==='boat';
      if(hot&&sea){out.s+=`<path d="${d}" fill="none" stroke="#fff" stroke-width="${LW+5}" stroke-linecap="round" stroke-linejoin="round"/>`+vehicleLine(d,'boat',SEAC,plen(pts),LW,false,'G'+r.id);
        // its time on the water, halfway along the way ("2 h by air, or about 46 h by ferry" reads "About 46 h by ferry")
        const half=plen(pts)/2;let m=pts[0],acc=0;for(let k=1;k<pts.length;k++){const a=pts[k-1],b=pts[k],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(acc+l>=half){const t=(half-acc)/(l||1);m=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];break}acc+=l}
        const wt=(r.d.match(/[^,]*\bby (ferry|boat|cruise)\b/)||[r.d])[0].replace(/^\s*(or\s+)?/,''),lab=wt.charAt(0).toUpperCase()+wt.slice(1);
        if(on(m[0],m[1],0))out.h+=`<span class="rpill" style="left:${m[0].toFixed(1)}px;top:${(m[1]-LW-16).toFixed(1)}px;color:${SEAC}">${ic('ship',12,2.4)}${esc(lab)}</span>`}
      else out.s+=gLine(pts,hot?'#111827':f?'#CBD5E1':'#64748B',hot?5:3,r.m==='train'?'':'2 9');
      // the line itself answers the pointer too: resting on it picks its card, a click opens it
      out.s+=`<path class="hit" d="${d}" stroke="transparent" stroke-width="16" fill="none" data-gr="${r.id}" data-act="gopen" data-g="r:${r.id}"/>`});
    for(const id of new Set(rs.flatMap(r=>[r.f,r.to]))){const c=GD.C[id];if(!c)continue;const [x,y]=scr(c.ll[1],c.ll[0]);if(!on(x,y,0))continue;out.h+=`<span class="gcdot" style="left:${x}px;top:${y}px"></span><span class="wlbl gclb" style="left:${x+10}px;top:${y}px">${esc(c.n)}</span>`;placed.push([x-6,y-9,x+12+c.n.length*7,y+9])}
    const show=f&&f.k==='r'?[f.r]:L.routes;for(const r of show)r.s.forEach((s,i)=>{const [x,y]=scr(s.ll[1],s.ll[0]);if(!on(x,y,0))return;const R=[x-18,y-18,x+18,y+18];if(!free(R))return;R.keep=1;placed.push(R);
      out.h+=`<span class="xpin gp${s.img?'':' dot'}" style="left:${x}px;top:${y}px;--k:#2F64E0" data-gs="${r.id}:${i}" data-act="gopen" data-g="r:${r.id}" aria-label="${esc(s.n)}">${s.img?`<img src="${esc(gImg(s.img,120))}" alt="">`:ic('pin',14,2.2)}</span>`});
    return out}
  const sel=f&&f.k==='p'?f.p:null;if(sel){if(sel.k==='walk'&&dpLL(sel).length>1)out.s+=waySvg(wayDay('p'+sel.id,[{t:'trail',ll:dpLL(sel)}]),'p').s;const [x,y]=S(sel);out.h+=gBig(sel,x,y,placed)}
  const list=f&&f.k==='b'?gStores(f.b,UI.xg):UI.xt==='routes'||UI.xt==='plan'?[]:UI.xt==='best'?gBest(GD.C[UI.xg],L).flatMap(s=>s[2]):UI.xt==='shop'?L.stores.concat(L.rstores):L[UI.xt]||[];let n=0;
  for(const p of list){if(p===sel)continue;const [x,y]=S(p);if(!on(x,y,0))continue;const r=[x-16,y-16,x+16,y+16];if(!free(r))continue;r.keep=1;placed.push(r);out.h+=gPinH(p,x,y);if(++n>=90)break}
  return out}

// in the plan, the card also says what the stop costs and how to get there from the stop before: by metro and by car
function hovRows(i,d){const out=[],e=eachCost(i);if(e!=null)out.push([/^(CNY|JPY)$/.test(i.cur)?'yen':'wallet',e===0?'Free':pvPrice(i,e)]);
  if(d!=null&&typeof dayRun==='function'&&!['flight','train','ride','stay'].includes(i.kind)){const L=dayRun(d),k=L.indexOf(i),p=k>0?L[k-1]:null,hp=p&&dtHop(p,i);
    if(hp)out.push(...(hp.both?hopBothRows(hp.both):[[hp.icon,hp.txt]]).map(([n,t])=>[n,'From '+p.title+': '+t]))}
  return out}
// ---- a photo card on the map when the pointer rests on a pin ----
(()=>{let card=null,cur=null,dn=0;const hide=()=>{cur=null;if(card)card.classList.remove('on')};
  const show=(el,o)=>{if(!card){card=document.createElement('div');card.className='ghov';document.body.appendChild(card)}
    card.classList.toggle('sm',!!el.closest('#ov'));card.innerHTML=`${o.img?`<span class="ghi"><img src="${esc(o.img)}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></span>`:''}<span class="ght">${o.tag?`<i>${esc(o.tag)}</i>`:''}<b>${esc(o.n)}</b>${o.y?`<span>${esc(o.y)}</span>`:''}${(o.rows||[]).map(([n,t])=>`<em class="ghrow">${ic(n,12,2.2)}${esc(t)}</em>`).join('')}</span>`;
    const b=el.getBoundingClientRect(),w=card.classList.contains('sm')?240:300,left=b.left+b.width/2+w+24>innerWidth?b.left-w-14:b.right+14;card.style.left=Math.max(8,left)+'px';const h=card.offsetHeight||260;card.style.top=Math.max(72,Math.min(b.top+b.height/2-90,innerHeight-h-8))+'px';card.classList.add('on')};
  document.addEventListener('mouseover',e=>{if(!matchMedia('(hover:hover)').matches)return;const t=e.target.closest&&e.target.closest('#ov [data-gp],#ov [data-gs],#ov .xpin[data-xt],#ov [data-wp],#ov .ipin[data-item],#ov .xpin[data-item],#ibody .wb[data-item],#ibody .dpc[data-item],#ibody .lkr[data-item]');if(!t){if(cur)hide();return}if(t===cur)return;cur=t;
    // the pin just clicked is already open in its own card
    if(Date.now()-dn<700||(t.dataset.wp&&typeof NEAR!=='undefined'&&+t.dataset.wp===NEAR.sel)||(t.dataset.item&&t.dataset.item===UI.edit&&!$('#ecard').classList.contains('hide')))return;
    if(t.dataset.gp&&GD){const p=GD.P[t.dataset.gp];if(p)show(t,{img:gImg(p.img,500),n:p.n,y:p.y,tag:GK[p.k][0]+(p.h?' · '+gHours(p.h):'')})}
    else if(t.dataset.gs&&GD){const [r,i]=t.dataset.gs.split(':'),s=GD.R[r]&&GD.R[r].s[+i];if(s)show(t,{img:gImg(s.img,500),n:s.n,y:s.y,tag:s.h})}
    else if(t.dataset.wp&&typeof nearById==='function'){const p=nearById(t.dataset.wp);if(p)show(t,{img:p.th?p.th.replace(/\/\d+px-/,'/500px-'):'',n:p.t,y:p.d?p.d.charAt(0).toUpperCase()+p.d.slice(1):'',tag:'Nearby · click to add'})}
    else if(t.dataset.item){const i=T.items.find(x=>x.id===t.dataset.item);if(i){const g=i.gp&&GD&&GD.P[i.gp],d=dayOfItem(i);show(t,{img:(i.photos&&i.photos[0]||'').replace(/\/\d+px-/,'/500px-')||(g&&g.img)||'',n:i.title,y:g?g.y:(i.sub||''),tag:(KIND[i.kind]||KIND.other).n+(d?' · '+fmtDay(d,{weekday:'short',day:'numeric'})+(i.t?' '+i.t:''):' · no date yet'),rows:t.closest('#ibody')?hovRows(i,d):null})}}
    else if(t.dataset.xt&&EXD){const p=exFind(t.dataset.xt);if(p)show(t,{img:p.img,n:exName(p.t),y:p.d?p.d.charAt(0).toUpperCase()+p.d.slice(1):'',tag:XK[p.k]})}});
  addEventListener('wheel',hide,{passive:true});document.addEventListener('pointerdown',()=>{dn=Date.now();hide()})})();
// ---- the list's cards draw themselves on the map while the pointer rests on them ----
(()=>{let t=0,ft=0;const set=v=>{if(UI.xh===v)return;UI.xh=v;cancelAnimationFrame(t);t=requestAnimationFrame(drawMap);clearTimeout(ft);
  // resting on a day or route card for a moment brings all of it into view
  if(v&&!UI.xd&&(v[0]==='d'||v[0]==='r'))ft=setTimeout(()=>{if(UI.xh===v)gFit(v)},420)};
  let onMap=0;document.addEventListener('mouseover',e=>{if(!e.target.closest||!matchMedia('(hover:hover)').matches)return;const c=e.target.closest('#xview [data-gh],#xview .gcard[data-g]'),l=e.target.closest('#ov [data-gr]');
    if(l){onMap=1;set('r:'+l.dataset.gr);return}
    if(c&&c.closest('#xview')){onMap=0;set(c.dataset.gh||c.dataset.g)}else if(UI.xh&&(!e.target.closest('#ov')||onMap&&!e.target.closest('#ov .xpin,#ov .rpill'))){onMap=0;set(null)}})})();

Object.assign(ACT,{
  gc:t=>{if(UI.xg!==t.dataset.k)UI.xt='best';UI.xg=t.dataset.k;UI.xcm=0;UI.xmore=0;UI.xfo=0;UI.xd=null;UI.xh=null;UI.xo=null;UI.xk='all';renderExplore();$('#xview .xsc').scrollTop=0;drawMap();if(UI.xg)gFit();else exFit()},
  gt:t=>{UI.xt=t.dataset.k;UI.xk=UI.xt==='shop'&&GD&&GD.places.some(p=>p.c===UI.xg&&p.rl==='best')?'best':'all';UI.xd=null;renderExplore();drawMap();gFit()},
  gk:t=>{UI.xk=t.dataset.k;if(UI.xk==='all')UI.xfo=0;renderExplore();drawMap()},
  gfo:()=>{if(UI.xk&&UI.xk!=='all'){UI.xk='all';UI.xfo=0}else UI.xfo=!UI.xfo;renderExplore();drawMap()},
  gcmenu:()=>{UI.xcm=!UI.xcm;renderExplore()},
  gmore:()=>{UI.xmore=!UI.xmore;renderExplore()},
  gopen:t=>{const g=t.dataset.g;if(!g||!GD)return;if(t.closest('#ov')&&g[0]==='p'&&UI.xd===g)return;UI.xd=g;UI.xh=null;if(XS.snap==='low'&&!gDock())XS.snap='mid',exPlace(true);gShow();gFit();drawMap();if(g[0]==='p'){const p=GD.P[g.slice(2)];if(p&&p.wt&&!p.g)gGal(p)}},
  gback:()=>{UI.xd=null;gShow();gFit();drawMap()},
  gsave:t=>{const p=GD&&GD.P[t.dataset.g];if(p)gSave(p)},
  gsaveall:t=>{const d=GD&&GD.D[t.dataset.g];if(d)gSaveAll(d)},
  gput:t=>{const d=GD&&GD.D[t.dataset.g];if(d)gPut(d,+t.dataset.n)},
  xdock:t=>{UI.xdock=t.dataset.k;localStorage.xdock=UI.xdock;const el=$('#xview');if(el)el.dataset.k='';renderExplore();exPlace(false);setTimeout(()=>{if(UI.xg)gFit();else exFit()},60)}});
// more photos of a place, from its Wikipedia article
async function gGal(p){if(p.g||p._gl)return;p._gl=1;const x=gX(p);if(x&&x.g&&x.g.length){p.g=x.g.slice(0,10);if(UI.xd==='p:'+p.id)gShow();return}const q={t:p.wt,img:p.img||''};await exGal(q);p.g=q.g||[];if(UI.xd==='p:'+p.id)gShow()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&UI.xd&&exOn()){UI.xd=null;gShow();gFit();drawMap()}});
// saved marks follow the trip without rebuilding the page
function gMarks(){if(!GD)return;$$('#xview .gpl:not(.dpo) .xq').forEach(m=>{const p=GD.P[m.dataset.g];if(!p)return;const on=gIn(p);m.classList.toggle('on',on);m.setAttribute('aria-label',on?'Saved · take out':'Save as an idea')})}

// ---- routes between cities: a train follows the real high-speed track through its stops; a flight or boat stays a dashed line ----
function gRoutePath(r){if(r._rp)return r._rp;const way=[GD.C[r.f].ll,...r.s.map(s=>s.ll),GD.C[r.to].ll];let out=null;
  if(r.m==='train'&&typeof railRoute==='function'&&RAILL.length){out=[];for(let i=1;i<way.length;i++){const a={lat:way[i-1][0],lon:way[i-1][1]},b={lat:way[i][0],lon:way[i][1]};const q=railRoute(a,b);
    if(!q){out=null;break}out.push(...q.map(([lon,lat])=>[lat,lon]))}}
  return r._rp=out&&out.length?out:(r.p.length?r.p:way)}
// the high-speed lines, faint, so the cities they join can be seen
function railNet(scr){if(typeof RAILL==='undefined'||!RAILL.length)return '';let d='';const W=MAP.el.clientWidth,H=MAP.el.clientHeight;
  for(const l of RAILL){let seg='',inb=false;for(const [lon,lat] of l){const [x,y]=scr(lon,lat);if(x>-50&&y>-50&&x<W+50&&y<H+50)inb=true;seg+=(seg?'L':'M')+x.toFixed(0)+' '+y.toFixed(0)}if(inb)d+=seg}
  return d?`<path d="${d}" fill="none" stroke="#94A3B8" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/>`:''}

// ---- the 15 cities most worth a visit: on the map with the lines between them, one tap to put one in the trip ----
const gTops=C=>(GD&&GD.top||[]).filter(t=>t.co===C);
const gTripOf=t=>T.cities.find(c=>!c.travel&&c.lat!=null&&km(c,gLL(t))<40);
function gRailFrom(t){const me=gLL(t),from=T.cities.filter(c=>!c.travel&&c.lat!=null&&c.country===t.co&&km(c,me)>=40).sort((a,b)=>km(a,me)-km(b,me))[0];if(!from)return null;
  const straight=km(from,me),q=typeof railRoute==='function'?railRoute(from,me):null;let k=0;if(q)for(let i=1;i<q.length;i++)k+=km({lat:q[i-1][1],lon:q[i-1][0]},{lat:q[i][1],lon:q[i][0]});
  return q&&k<straight*1.8?{from,h:k/290+.4,train:1}:{from,h:straight/700+2.5,train:0}}
function gRoutesPage(C){const rs=gRoutes('@routes');
  return `<div class="ggrid groutes">${rs.map(gRouteCard).join('')}</div>`}
function gTopPage(C){const ts=gTops(C),st=cityStarts();
  return `<div class="gcity"><p>The cities most worth the trip, best first. Grey lines on the map are the high-speed railways; the ones on a line are an easy train ride apart.</p></div>
  <div class="gtop">${ts.map((t,i)=>{const in_=gTripOf(t),r=in_?null:gRailFrom(t),g=GD.C[t.id];
    const when=in_?cityWhen(in_):'';
    return `<article class="gtc${in_?' in':''}" style="${in_?'--c:'+in_.color:''}" data-act="${g?'gc':'gtfit'}" data-k="${g?t.id:i}">
      <span class="gtph">${t.img?`<img src="${esc(gImg(t.img,250))}" alt="" loading="lazy" decoding="async" onerror="exRetry(this)">`:`<span class="gnone" style="--k:#475569">${ic('pin',24,1.8)}</span>`}<b>${i+1}</b></span>
      <span class="gtb"><b>${esc(t.n)}</b><span>${esc(t.y)}</span>
      <small>${t.nt} night${t.nt>1?'s':''}${r?` · ${durTxt(Math.round(r.h*60/10)*10)} ${r.train?'by train':'flying'} from ${esc(r.from.name)}`:''}</small></span>
      ${in_?`<span class="gtin">${ic('check',13,2.6)} In the trip · ${when}</span>`:`<button class="gtadd" data-act="gtadd" data-k="${i}">${ic('plus',13,2.6)} Add ${t.nt} night${t.nt>1?'s':''}</button>`}
    </article>`}).join('')}</div>
  <div class="xsrc">Picked by hand · photos from Wikipedia · rail lines © OpenStreetMap contributors · train times are estimates</div>`}
function gTopMap(scr,on,free,placed){const out={s:railNet(scr),h:''};gTops(UI.xc).forEach((t,i)=>{const [x,y]=scr(t.ll[1],t.ll[0]);if(!on(x,y,0))return;const in_=gTripOf(t);
  const R=[x-17,y-17,x+17,y+17];R.keep=1;placed.push(R);
  out.h+=`<span class="xpin gp num tp${t.img?'':' dot'}${in_?' in':''}" style="left:${x}px;top:${y}px" data-act="gtfit" data-k="${i}" aria-label="${esc(t.n)}">${t.img?`<img src="${esc(gImg(t.img,120))}" alt="">`:ic('pin',14,2.2)}<b>${i+1}</b></span>`;
  const nm=t.n.replace(/ and .*/,''),w=nm.length*7+8,L=[x+20,y-9,x+20+w,y+9];if(free(L)){placed.push(L);out.h+=`<span class="wlbl gclb" style="left:${x+21}px;top:${y}px">${esc(nm)}</span>`}});return out}
Object.assign(ACT,{
  gtadd:(t,e)=>{e&&e.stopPropagation&&e.stopPropagation();const x=gTops(UI.xc)[+t.dataset.k];if(!x||gTripOf(x))return;addTripCity([x.n.replace(/ and .*/,''),x.co,x.ll[0],x.ll[1]],x.nt);el$k();renderExplore();drawMap()},
  gtfit:t=>{const x=gTops(UI.xc)[+t.dataset.k];if(x)fitFree([x.ll],8)}});
function el$k(){const el=$('#xview');if(el)el.dataset.k=''}

gRoutes.n=C=>GD.routes.filter(r=>[r.f,r.to].some(c=>(GD.C[c]||{}).co===C)).length;
