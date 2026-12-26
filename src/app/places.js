// ---------- Places: every place once, sorted into Must / Want / Maybe / Skip, and shown by zone, one city at a time ----------
// The catalogue is the guide (data/guide.json, one record a place: tools/places.py). A place the group sorted is a trip item
// with tier; a skipped place the group never saved is T.skip[id] (a time: skipped then; negative: taken back then), merged
// key by key across phones in share.js. Nothing here adds to the trip without a tap.
const TIERS=[['must','Must'],['want','Want'],['maybe','Maybe'],['skip','Skip']],TIERN=Object.fromEntries(TIERS),MUSTCAP=10;
const PLK=new Set(['place','food','walk','shop','photo','idea']);
const isPlaceItem=i=>PLK.has(i.kind)&&!i.inbox&&!(i.grp&&!isChosen(i));
// a place the group saved keeps that choice: on a day or voted for is a Must, saved is a Want
const tierOf=i=>i.tier||(i.dOff!=null||(i.votes||[]).length?'must':'want');
const skipped=id=>(T.skip||{})[id]>0;
const realTrip=()=>T.cities.filter(c=>!c.travel&&!c.open&&c.lat!=null);
// the trip city of a guide city: the nearest one, up to a day trip away (Nara for Osaka · Kyoto, Suzhou for Shanghai)
function plTripOfG(cid){PL.tg=PL.tg||{};if(cid in PL.tg)return PL.tg[cid];const c=GD.C[cid];let best=null,bd=170;
  if(c&&c.ll)for(const t of realTrip()){const d=km(t,gLL(c));if(d<bd){bd=d;best=t}}return PL.tg[cid]=best?best.id:null}
const plTripOf=p=>p&&plTripOfG(p.c);
const plDayTrip=p=>{const t=cityById(plTripOf(p));return !!(t&&p.ll&&km(t,gLL(p))>40)};
// an item's city: its own, else the trip city its position is in
function itemCity(i){if(i.city&&cityById(i.city)&&!cityById(i.city).travel)return i.city;if(i.lat==null){const p=GD&&plPlaceOf(i);return p?plTripOf(p):null}const c=exNear({lat:i.lat,lon:i.lon},150);return c?c.id:null}
const PL={};
// the catalogue by trip city, and the guide's places by name, worked out once for each version of the guide and the cities
function plCat(cid){const key=T.cities.map(c=>c.id+(c.lat||'')).join();if(PL.key!==key||PL.gd!==GD){PL.key=key;PL.gd=GD;PL.tg={};PL.by={};PL.nm=new Map();PL.wd={};
    for(const p of GD.places){if(p.ll){const n=p.n.toLowerCase();if(!PL.nm.has(n))PL.nm.set(n,[]);PL.nm.get(n).push(p)}if(p.k==='hotel'||!p.ll)continue;const t=plTripOfG(p.c);if(t)(PL.by[t]=PL.by[t]||[]).push(p)}
    for(const p of GD.loose||[]){const t=plTripOfG(p.c);if(t)(PL.by[t]=PL.by[t]||[]).push(p)}}
  return PL.by[cid]||[]}
// the trip items each catalogue place is saved as (an old id finds its place through the aliases)
// a saved place's catalogue record: by its id, else by its name near its position (by name alone when it has none and only one place has it)
function plPlaceOf(i){plCat('');if(i.gp&&GD.P[i.gp])return GD.P[i.gp];const L=PL.nm.get((i.title||'').toLowerCase())||[];return (i.lat!=null?L.find(q=>km(gLL(q),i)<1):L.length===1?L[0]:null)||null}
function plIndex(){const m=new Map();for(const i of T.items){if(!isPlaceItem(i))continue;const p=plPlaceOf(i);if(p&&!m.has(p.id))m.set(p.id,i)}return m}
// the same place saved twice: a copy with no day next to one on a day (or the older of two with no day) is an extra copy
function plExtras(L){const key=i=>{const p=plPlaceOf(i);return (itemCity(i)||'-')+'|'+(p?p.id:(i.title||'').toLowerCase().trim())},g=new Map();
  for(const i of L){const k=key(i);if(!g.has(k))g.set(k,[]);g.get(k).push(i)}const extra=new Map();
  for(const G of g.values()){if(G.length<2)continue;const keep=G.filter(i=>i.dOff!=null);const main=keep.length?keep:[G.sort((a,b)=>(b.at||0)-(a.at||0))[0]];
    const ex=G.filter(i=>!main.includes(i));if(ex.length)main.forEach(m=>extra.set(m.id,ex))}return extra}
// a zone of the item's place, else the nearest zone of its city it lies inside
function plZoneOf(i,zs){const p=plPlaceOf(i);if(p&&p.z)return p.z;if(i.lat==null)return '~';let best='',bd=1e9;
  for(const z of zs){const d=km({lat:z.ll[0],lon:z.ll[1]},i);if(d<=Math.max(1.2,z.r+.8)&&d<bd){bd=d;best=z.id}}return best}
// the days in a city, and whether a place is open on them (from the closed days the guide names)
function plDays(c){const s=cityStarts()[c.id];return Array.from({length:Math.max(1,c.nights)+1},(_,k)=>s+k).filter(d=>d<=tripDays())}
function plFit(p,c){const cd=gClosed(p);if(!cd.length)return 1;const ds=PL.wd[c.id+T.start]||(PL.wd[c.id+T.start]=plDays(c).map(d=>dateOf(d).getDay()));const open=ds.filter(w=>!cd.includes(w)).length;return open?open<ds.length?.5:1:0}
const WDN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
function plBadges(p,c){const b=[];if(!p)return b;if(p.rst==='closed'||p.rst==='moved')return [p.rst==='closed'?'Closed':'Moved'];if(p.rdc)b.push('Not on your dates');const f=plFit(p,c);if(f===0)b.push('Closed on your days');else if(f<1)b.push('Closed '+gClosed(p).map(w=>WDN[w]).join(', '));if(plDayTrip(p))b.push('Day trip');return b.slice(0,2)}
// the places of a city still to sort: the guide's picks, ranked lists and research, the most worth it on your dates first
function plInbox(c,ix){const out=[];for(const p of plCat(c.id)){if(p.dm||ix.has(p.id)||skipped(p.id)||p.rst==='closed')continue;
    const tg=p.tg||[];if(!(tg.includes('editor')||tg.includes('ranked')||tg.includes('wiki')||tg.some(t=>/^(sh240|only|photo|new)/.test(t))||p.uq>=3))continue;
    out.push(p)}
  return out.map(p=>[p,(p.rdc?0:plFit(p,c))*10+p.uq+(p.img?.5:0)+(p.rid?.5:0)-(plDayTrip(p)?1.5:0)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])}
const plZones=c=>{plCat('');return (PL.zs=PL.zs&&PL.zs.gd===GD&&PL.zs.key===PL.key?PL.zs:{gd:GD,key:PL.key})[c.id]||(PL.zs[c.id]=(GD.zones||[]).filter(z=>plTripOfG(z.c)===c.id))};
const plWhen=c=>{const ds=plDays(c);return fmtSpan(ds[0],ds[ds.length-1])};
const plShort=(s,n=90)=>{s=String(s||'').replace(/\s+/g,' ').trim();if(s.length<=n)return s;const t=s.slice(0,n);const k=Math.max(t.lastIndexOf('. '),t.lastIndexOf('; '));return (k>40?t.slice(0,k+1):t.replace(/\s+\S*$/,'')+'…')};
const plPrice=(i,p)=>i&&i.price!=null&&i.price!==''?(+i.price===0?'Free':fmtK(eachCost(i))+' '+(T.currency||'COP')):p?gRowPrice(p):'';
const plDur=m=>{if(!m)return '';if(m<60)return m+' min';const h=Math.round(m/30)/2;return (h%1?Math.floor(h)+'½':h)+' h'};

// ---- the board: one city at a time, its Must and Want by zone; everything else in the Library ----
function plCityNow(){const cs=realTrip();if(!cs.length)return null;let c=UI.plc&&cityById(UI.plc);if(c&&cs.includes(c))return c;
  c=cityOnDay(UI.day);return cs.includes(c)?c:cs[0]}
function placesBoard(){if(!GD){gdLoad();return `<div class="plc"><p class="k">Loading the places…</p></div>`}
  const c=plCityNow();if(!c)return '';const ix=plIndex(),zs=plZones(c),st=cityStarts();
  const all=T.items.filter(i=>isPlaceItem(i)&&itemCity(i)===c.id);PL.ex=plExtras(all);const hide=new Set([...PL.ex.values()].flat().map(i=>i.id));
  const mine=all.filter(i=>!hide.has(i.id)),short=mine.filter(i=>/must|want/.test(tierOf(i))),inbox=plInbox(c,ix);
  const nM=short.filter(i=>tierOf(i)==='must').length,nW=short.length-nM;
  const nLib=plCat(c.id).filter(p=>!ix.has(p.id)).length+mine.length-short.length;
  const chips=`<div class="xchips plcs">${realTrip().sort((a,b)=>st[a.id]-st[b.id]).map(x=>`<button class="${x===c?'on':''}" data-act="plcity" data-c="${x.id}">${esc(x.name)}</button>`).join('')}</div>`;
  const head=`<div class="plhd"><span class="plnm"><i style="background:${c.color}"></i><b>${esc(c.name)}</b><small>${esc(plWhen(c))}</small></span>
    <span class="pln"><span><b>${nM}</b> must</span><span><b>${nW}</b> want</span></span>${inbox.length?`<button class="pri sm" data-act="tri" data-c="${c.id}">Sort ${inbox.length} new</button>`:''}</div>`;
  // zones with something on the shortlist, the most Musts first
  const byZ=new Map();for(const i of short.filter(i=>plPass(plPlaceOf(i),i,c))){const z=plZoneOf(i,zs);if(!byZ.has(z))byZ.set(z,[]);byZ.get(z).push(i)}
  const tw={must:0,want:1};const zOrd=[...byZ.keys()].sort((a,b)=>!a-!b||byZ.get(b).filter(i=>tierOf(i)==='must').length-byZ.get(a).filter(i=>tierOf(i)==='must').length||byZ.get(b).length-byZ.get(a).length);
  const zName=id=>{const z=zs.find(z=>z.id===id);return z?z.n:id==='~'?'No position yet':'Further out'};
  const zones=zOrd.map(zid=>{const L=byZ.get(zid).sort((a,b)=>tw[tierOf(a)]-tw[tierOf(b)]||(dayOfItem(a)||99)-(dayOfItem(b)||99));const m=L.filter(i=>tierOf(i)==='must').length,mins=L.reduce((s,i)=>s+(i.dur||60),0);
    return `<section class="igrp plz"><h4>${esc(zName(zid))}<small>${[m?m+' must':'',L.length-m?(L.length-m)+' want':'',plDur(Math.round(mins/30)*30)].filter(Boolean).join(' · ')}</small></h4><ol class="gtl">${L.map(i=>plRow(i,c,ix)).join('')}</ol></section>`}).join('');
  const empty=!short.length?`<div class="empty"><b>Nothing on the list for ${esc(c.name.split(' · ')[0])} yet</b>${inbox.length?`<button class="pri sm" data-act="tri" data-c="${c.id}">Sort ${inbox.length} new places</button>`:''}</div>`:'';
  const nocity=T.items.filter(i=>isPlaceItem(i)&&!itemCity(i)&&i.dOff==null);
  const lib=`<button class="ghostb plib${UI.plib?' on':''}" data-act="plib" aria-expanded="${!!UI.plib}">${ic('list',14,2.2)} Library · ${nLib}</button>${UI.plib?plLibrary(c,zs,ix,mine):''}`;
  const nc=nocity.length?`<section class="igrp plz"><h4>No city yet<small>${nocity.length}</small></h4><ol class="gtl">${nocity.map(i=>plRow(i,null,ix)).join('')}</ol></section>`:'';
  const v=UI.plv||'zones',cl=plClashes(c,mine);
  const views=`<div class="segs plv">${[['zones','By zone'],['book','Book by'],['rain','Rainy day'],['clash','Clashes'+(cl.length?' '+cl.length:'')]].map(([k,n])=>`<button class="${v===k?'on':''}" data-act="plv" data-v="${k}">${n}</button>`).join('')}</div>`;
  if(v==='book')return `<div class="plc">${chips}${head}${views}${plBookBy()}</div>`;
  if(v==='rain')return `<div class="plc">${chips}${head}${views}${plRainy(c,mine,ix)}</div>`;
  if(v==='clash')return `<div class="plc">${chips}${head}${views}${plClashView(cl,c)}</div>`;
  const facets=`<div class="xchips plf">${PLF.map(([k,n])=>`<button class="${(UI.plf||{})[k]?'on':''}" data-act="plf" data-k="${k}">${n}</button>`).join('')}</div>`;
  return `<div class="plc">${chips}${head}${views}${facets}${zones?`<div class="plzs">${zones}</div>`:short.length?`<div class="empty"><b>Nothing on the list fits these filters</b><button class="ghostb sm" data-act="plf" data-k="">Clear the filters</button></div>`:''}${empty}${lib}${nc}</div>`}
// one place on the list: photo, name, one line, then kind, price, time and at most two badges; tapped, its actions open below
function plRow(i,c,ix){const p=i.gp&&GD.P[i.gp],K=KIND[i.kind]||KIND.other,ph=(i.photos||[])[0]||(p&&p.img),t=tierOf(i),d=dayOfItem(i),open=UI.plx===i.id;
  const meta=[K.n||i.kind,plPrice(i,p),plDur(i.dur),d?fmtDay(d,{weekday:'short',day:'numeric'})+(i.t?' '+i.t:''):''].filter(Boolean).join(' · ');
  const ex=(PL.ex&&PL.ex.get(i.id))||[],bd=[...(ex.length?['Saved '+(ex.length+1)+' times']:[]),...(c&&p?plBadges(p,c):[])].slice(0,2);
  return `<li class="gsp plr${open?' on':''}" data-act="plx" data-id="${i.id}"><span class="gt plt ${t}">${TIERN[t]}</span><span class="gph">${ph?`<img src="${esc(gImg(ph,250))}" alt="" loading="lazy" decoding="async" onerror="exRetry(this)">`:`<span class="gnone" style="--k:${K.fg}">${ic(K.icon,18,2)}</span>`}</span>
    <span class="gtx"><b>${esc(i.title)}</b>${i.sub||p&&p.y?`<span>${esc(plShort(i.sub||p.y,80))}</span>`:''}<small>${esc(meta)}${bd.map(b=>` <em class="plb">${esc(b)}</em>`).join('')}</small></span></li>${open?plActs(i,c):''}`}
// a row's actions: its tier, a day and a part of the day, the details
const SLOTS=[['am','Morning','09:00'],['pm','Afternoon','13:30'],['eve','Evening','18:00'],['night','Night','21:00']];
function plSlotFor(i){const p=i.gp&&GD.P[i.gp],w=p&&(p.meal||p.w)||'';if(/dinner|late/.test(w))return 'eve';if(/lunch/.test(w))return 'pm';if(p&&p.k==='night')return 'night';return {am:'am',pm:'pm',eve:'eve',night:'night'}[w]||(i.kind==='food'?'pm':'am')}
function plActs(i,c){const t=tierOf(i),cc=c||null,d=UI.pld&&UI.pld.id===i.id?UI.pld.d:null,sug=plSlotFor(i);
  const days=cc?plDays(cc):[];
  return `<li class="plact"><div class="segs plt4">${TIERS.map(([k,n])=>`<button class="${t===k?'on':''}" data-act="pltier" data-id="${i.id}" data-t="${k}">${n}</button>`).join('')}</div>
    ${cc?`<div class="gput"><span>${d?esc(fmtDay(d,{weekday:'short',day:'numeric'})):'Put on'}</span>${d?SLOTS.map(([k,n])=>`<button class="${k===sug?'':'plsl'}" data-act="plslot" data-id="${i.id}" data-d="${d}" data-s="${k}">${n}</button>`).join(''):days.map(x=>`<button class="${dayOfItem(i)===x?'':'plsl'}" data-act="plday" data-id="${i.id}" data-d="${x}">${esc(fmtDay(x,{weekday:'short',day:'numeric'}))}</button>`).join('')}</div>`:
      `<div class="gput"><span>Keep for</span>${realTrip().map(x=>`<button class="plsl" data-act="plkeep" data-id="${i.id}" data-c="${x.id}">${esc(x.name.split(' · ')[0])}</button>`).join('')}</div>`}
    <div class="plmore">${((PL.ex&&PL.ex.get(i.id))||[]).length?`<button class="ghostb" data-act="plmerge" data-id="${i.id}">Remove the extra copy</button>`:''}${dayOfItem(i)?`<button class="ghostb" data-act="plslot" data-id="${i.id}" data-d="">Take off the day</button>`:''}<button class="ghostb" data-item="${i.id}">Details</button></div></li>`}
// the Library: every place of the city, by zone, each zone folded until opened
function plLibrary(c,zs,ix,mine){const rows=new Map();const add=(z,r)=>{if(!rows.has(z))rows.set(z,[]);rows.get(z).push(r)};
  for(const i of mine)if(!/must|want/.test(tierOf(i))&&plPass(plPlaceOf(i),i,c))add(plZoneOf(i,zs),{i});
  for(const p of plCat(c.id))if(!ix.has(p.id)&&plPass(p,null,c))add(p.z||(p.ll?'':'~'),{p});
  const zn=id=>{const z=zs.find(z=>z.id===id);return z?z.n:id==='~'?'No position yet':'Further out'};
  const ord=[...rows.keys()].sort((a,b)=>rows.get(b).length-rows.get(a).length);
  return `<div class="pllib">${ord.map(z=>{const L=rows.get(z),open=(UI.plzo||'')===z;
    return `<section class="igrp plz"><h4 data-act="plzo" data-z="${esc(z)}" role="button" aria-expanded="${open}">${esc(zn(z))}<em>${L.length}</em></h4>${open?`<ol class="gtl">${L.sort((a,b)=>(b.p?b.p.uq:0)-(a.p?a.p.uq:0)).slice(0,80).map(r=>r.i?plRow(r.i,c,ix):plLibRow(r.p,c)).join('')}</ol>`:''}</section>`}).join('')}</div>`}
function plLibRow(p,c){const t=skipped(p.id)?'skip':'',open=UI.plx==='p:'+p.id,meta=[(GK[p.k]||['Place'])[0],gRowPrice(p),p.h?gHours(p.h):''].filter(Boolean).join(' · '),bd=plBadges(p,c);
  return `<li class="gsp plr${open?' on':''}" data-act="plx" data-id="p:${p.id}"><span class="gt plt ${t}">${t?'Skip':''}</span><span class="gph">${gPh(p,250)}</span><span class="gtx"><b>${esc(p.n)}</b>${p.y?`<span>${esc(plShort(p.y,80))}</span>`:''}<small>${esc(meta)}${bd.map(b=>` <em class="plb">${esc(b)}</em>`).join('')}</small></span></li>
    ${open?`<li class="plact"><div class="segs plt4">${TIERS.map(([k,n])=>`<button class="${t===k?'on':''}" data-act="plset" data-g="${p.id}" data-t="${k}">${n}</button>`).join('')}</div><div class="plmore"><button class="ghostb" data-act="gopen" data-g="p:${p.id}">Details</button></div></li>`:''}`}

// ---- facts a filter or a view needs, from the research when it has them, else from the guide's own notes ----
// rain: research says indoor or rain-proof; without it, only the plain cases (a museum, a mall, a restaurant is inside)
function plRain(p,i){if(p&&p.rn!=null)return !!p.rn;const k=p?p.k:i&&i.kind;return /^(museum|shop|food|tech)$/.test(k)?true:/^(nature|walk|temple)$/.test(k)?false:null}
function plBook(p){if(!p)return null;if(p.rbk)return p.rbk.n===false?null:{days:p.rbk.d!=null?p.rbk.d:null,how:p.rbk.h||'',by:p.rbk.by||null};const b=gBookBy(p);return b?{days:b.days,how:b.note,at:b.at,mon:b.mon}:null}
function plFree(p,i){if(i&&i.price!=null&&i.price!=='')return +i.price===0;return !!p&&(p.pr===0||/^free\b/i.test(p.pn||''))}
function plTimes(p,i){const w=[p&&p.w,p&&p.meal,...(p&&p.bt||[])].filter(Boolean).join(' ');const out=new Set();
  if(/am|morning|any/.test(w))out.add('am');if(/eve|dinner|late|night|any/.test(w))out.add('eve');if(p&&p.k==='night')out.add('eve');if(i&&i.t){const m=toMin(i.t);out.add(m<12*60?'am':m>=17*60?'eve':'pm')}return out}
const PLF=[['fit','Fits my dates'],['rain','Rain-proof'],['book','Needs booking'],['free','Free'],['am','Morning'],['eve','Evening']];
function plPass(p,i,c){const f=UI.plf||{};if(!Object.keys(f).length)return true;
  if(f.fit&&(p&&(plFit(p,c)===0||p.rdc)))return false;if(f.rain&&plRain(p,i)!==true)return false;if(f.book&&!plBook(p))return false;
  if(f.free&&!plFree(p,i))return false;if(f.am&&!plTimes(p,i).has('am'))return false;if(f.eve&&!plTimes(p,i).has('eve'))return false;return true}

// ---- Book by: every Must and Want that sells out, across the trip, by the date to book it ----
function plDue(i,p,b){const c=cityById(itemCity(i)),d=dayOfItem(i)||(c?cityStarts()[c.id]+(c.nights>0?1:0):null);if(!d)return null;
  if(b.by)return {due:b.by,d,firm:true};const x=dateOf(d);
  if(b.mon)return {due:new Date(Date.UTC(x.getUTCFullYear(),x.getUTCMonth()-1,b.mon)).toISOString().slice(0,10),d,firm:true};
  if(b.days!=null)return {due:new Date(x.getTime()-b.days*864e5).toISOString().slice(0,10),d,firm:true};
  return {due:x.toISOString().slice(0,10),d,firm:false}}
function plBookBy(){if(!GD)return '';const rows=[];
  for(const i of T.items){if(!isPlaceItem(i)||!/must|want/.test(tierOf(i))||['booked','paid'].includes(i.status))continue;const p=plPlaceOf(i),b=plBook(p);if(!b)continue;const due=plDue(i,p,b);if(due)rows.push({i,p,b,...due})}
  if(!rows.length)return `<div class="empty"><b>Nothing on your list needs booking yet</b><span>Places that sell out show here, by the date to book them, once they are a Must or a Want.</span></div>`;
  rows.sort((a,b)=>b.firm-a.firm||(a.due<b.due?-1:a.due>b.due?1:a.d-b.d));const today=new Date().toISOString().slice(0,10);const by=new Map();
  for(const r of rows){const m=r.firm?new Date(r.due+'T00:00Z').toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}):'No sale date known';if(!by.has(m))by.set(m,[]);by.get(m).push(r)}
  return `<p class="k">Book each by the date on the left. Booked ones leave this list when marked Booked.</p>`+[...by].map(([m,L])=>`<section class="igrp plz"><h4>${esc(m)}<small>${L.length}</small></h4><ol class="gtl">${L.map(r=>{const c=cityById(itemCity(r.i)),dt=new Date(r.due+'T00:00Z');
    const when=r.firm?dt.toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'}):'—',late=r.firm&&r.due<today;
    const meta=[c&&c.name.split(' · ')[0],(dayOfItem(r.i)?'':'around ')+fmtDay(r.d,{weekday:'short',day:'numeric',month:'short'}),r.b.days!=null?'opens '+r.b.days+' days before':''].filter(Boolean).join(' · ');
    return `<li class="gsp plr" data-item="${r.i.id}"><span class="gt plt pldt">${esc(when)}</span><span class="gph">${(r.i.photos||[])[0]||r.p&&r.p.img?`<img src="${esc(gImg((r.i.photos||[])[0]||r.p.img,250))}" alt="" loading="lazy" decoding="async" onerror="exRetry(this)">`:''}</span>
      <span class="gtx"><b>${esc(r.i.title)}</b>${r.b.how?`<span>${esc(plShort(gNoUrl(r.b.how),90))}</span>`:''}<small>${esc(meta)}${late?' <em class="plb">Book now</em>':''}</small></span></li>`}).join('')}</ol></section>`).join('')}

// ---- Rainy day: for each day here, what on it is outdoors and what on your list (or nearby) stays dry ----
function plRainy(c,mine,ix){const short=mine.filter(i=>/must|want/.test(tierOf(i))),dry=short.filter(i=>plRain(plPlaceOf(i),i)===true&&dayOfItem(i)==null);
  const days=plDays(c).map(d=>{const its=T.items.filter(i=>isPlaceItem(i)&&dayOfItem(i)===d),wet=its.filter(i=>plRain(plPlaceOf(i),i)===false);if(!wet.length)return '';
    const near=[...dry,...plCat(c.id).filter(p=>!ix.has(p.id)&&!skipped(p.id)&&plRain(p)===true&&p.uq>=3&&p.k!=='food')].map(x=>{const ll=x.kind?x:{lat:gLL(x).lat,lon:gLL(x).lon};return [x,Math.min(...wet.filter(w=>w.lat!=null).map(w=>km(w,ll)))]}).filter(([,k])=>k<3).sort((a,b)=>(a[0].kind?0:1)-(b[0].kind?0:1)||a[1]-b[1]).slice(0,4);
    return `<section class="igrp plz"><h4>If it rains on ${esc(fmtDay(d,{weekday:'short',day:'numeric'}))}<small>${wet.length} outdoors: ${esc(wet.map(i=>i.title).join(', '))}</small></h4>${near.length?`<ol class="gtl">${near.map(([x])=>x.kind?plRow(x,c,ix):plLibRow(x,c)).join('')}</ol>`:`<p class="k">Nothing dry on your list within 3 km.</p>`}</section>`}).join('');
  return (days||`<div class="empty"><b>No outdoor stops on your ${esc(c.name.split(' · ')[0])} days yet</b></div>`)+(dry.length?`<section class="igrp plz"><h4>Dry places on your list, no day yet<small>${dry.length}</small></h4><ol class="gtl">${dry.map(i=>plRow(i,c,ix)).join('')}</ol></section>`:'')}

// ---- Clashes: a stop on a day it is closed, two stops at the same time, a place that is closed, moved or out of season ----
function plClashes(c,mine){const out=[];if(!GD)return out;const its=T.items.filter(i=>isPlaceItem(i)&&itemCity(i)===c.id);
  for(const i of its){const p=plPlaceOf(i),d=dayOfItem(i);
    if(p&&/closed|moved/.test(p.rst||''))out.push({i,t:p.rst==='moved'?'Moved':'Closed',n:p.rsn||''});
    else if(p&&p.rdc&&/must|want/.test(tierOf(i)))out.push({i,t:'Not on while you are there',n:p.rsn||''});
    if(d&&p){const w=dateOf(d).getDay();if(gClosed(p).includes(w))out.push({i,t:'Closed on '+fmtDay(d,{weekday:'long'}),n:'Move it to another day'})}}
  for(const d of plDays(c)){const L=T.items.filter(i=>dayOfItem(i)===d&&i.t&&!(i.grp&&!isChosen(i))&&!/^(ride)$/.test(i.kind)).sort((a,b)=>toMin(a.t)-toMin(b.t));
    for(let k=1;k<L.length;k++){const a=L[k-1],b=L[k];if(toMin(a.t)+(a.dur||60)>toMin(b.t)+5)out.push({i:b,t:'Overlaps '+a.title,n:a.t+'–'+toHHMM((toMin(a.t)+(a.dur||60))%1440)+' and '+b.t})}}
  return out}
function plClashView(cl,c){if(!cl.length)return `<div class="empty"><b>No clashes in ${esc(c.name.split(' · ')[0])}</b><span>Closed days, overlapping times and closed places show here.</span></div>`;
  return `<ol class="gtl">${cl.map(x=>{const d=dayOfItem(x.i);return `<li class="gsp plr" data-item="${x.i.id}"><span class="gt plt">${d?esc(fmtDay(d,{weekday:'short',day:'numeric'})):''}</span><span class="gph">${(x.i.photos||[])[0]?`<img src="${esc(gImg(x.i.photos[0],250))}" alt="" loading="lazy" onerror="exRetry(this)">`:''}</span>
    <span class="gtx"><b>${esc(x.i.title)}</b><span>${esc(plShort(x.n,90))}</span><small><em class="plb">${esc(x.t)}</em></small></span></li>`}).join('')}</ol>`}

// ---- Today: places on your list close to the day's stops, that are not on a day yet ----
function plNearToday(d){if(!GD)return '';const its=T.items.filter(i=>dayOfItem(i)===d&&i.lat!=null&&!/^(train|flight|ride|stay)$/.test(i.kind));if(!its.length)return '';
  const L=T.items.filter(i=>isPlaceItem(i)&&i.dOff==null&&i.lat!=null&&/must|want/.test(tierOf(i))).map(i=>[i,Math.min(...its.map(s=>km(s,i)))]).filter(([,k])=>k<1.5).sort((a,b)=>(tierOf(a[0])==='must'?0:1)-(tierOf(b[0])==='must'?0:1)||a[1]-b[1]).slice(0,4);
  if(!L.length)return '';return `<div class="sl dsl">On your list, close to today's stops</div><ol class="gtl pltd">${L.map(([i,k])=>`<li class="gsp plr" data-item="${i.id}"><span class="gt plt ${tierOf(i)}">${TIERN[tierOf(i)]}</span><span class="gph">${(i.photos||[])[0]?`<img src="${esc(gImg(i.photos[0],250))}" alt="" loading="lazy" onerror="exRetry(this)">`:''}</span><span class="gtx"><b>${esc(i.title)}</b><small>${k<.15?'next door':Math.max(2,Math.round(k*14))+' min walk'}</small></span></li>`).join('')}</ol>`}

// ---- setting a tier: a saved place changes its tier, a catalogue place becomes an item (or a skip); Must is capped ----
function plMustCount(cid,except){return T.items.filter(i=>isPlaceItem(i)&&i.id!==except&&itemCity(i)===cid&&tierOf(i)==='must').length}
function plSetTier(ref,t,cb){// ref: an item, or a catalogue place
  const it=ref.kind?ref:plIndex().get(ref.id),p=ref.kind?(ref.gp&&GD.P[ref.gp]):ref,cid=it?itemCity(it):plTripOf(p);
  if(t==='must'&&cid&&plMustCount(cid,it&&it.id)>=MUSTCAP){UI.demote={ref:it?it.id:'p:'+p.id,c:cid};if(UI.modal!=='tri')openModal('tri');else renderModal();return false}
  const nm=it?it.title:p.n;
  change(()=>{if(it){it.tier=t;if(t==='skip'&&it.dOff!=null){it.dOff=null;it.t=null}if(p&&T.skip&&T.skip[p.id]>0)T.skip[p.id]=-Date.now()}
    else if(t==='skip'){T.skip=T.skip||{};T.skip[p.id]=Date.now()}
    else{const n=gItem(p,{tier:t});if(!n.city&&cid)n.city=cid;T.items.push(n);if(T.skip&&T.skip[p.id]>0)T.skip[p.id]=-Date.now()}},{text:'sorted '+nm+': '+TIERN[t]});
  if(cb)cb();return true}

// ---- triage: one card at a time, the most worth it on your dates first ----
function plTriOpen(cid){const c=cityById(cid);if(!c||!GD)return;UI.tri={c:cid,q:plInbox(c,plIndex()).map(p=>p.id),k:0,done:[]};UI.demote=null;openModal('tri')}
function triModal(){const s=UI.tri;const close=`<button class="ib" data-act="mclose" aria-label="Close">${ic('x',16)}</button>`;
  if(UI.demote){const c=cityById(UI.demote.c),L=T.items.filter(i=>isPlaceItem(i)&&itemCity(i)===UI.demote.c&&tierOf(i)==='must');
    return `<div class="trih"><b>${MUSTCAP} Musts in ${esc(c?c.name.split(' · ')[0]:'this city')}</b><small></small>${close}</div><p class="k">Make one of them a Want to add another.</p>
      <ol class="gtl">${L.map(i=>`<li class="gsp plr"><span class="gt plt must">Must</span><span class="gph">${(i.photos||[])[0]?`<img src="${esc(gImg(i.photos[0],250))}" alt="" loading="lazy">`:''}</span><span class="gtx"><b>${esc(i.title)}</b><small>${esc(dayOfItem(i)?fmtDay(dayOfItem(i),{weekday:'short',day:'numeric'}):'No day yet')}</small><button class="ghostb sm" data-act="pldemote" data-id="${i.id}">Make it a Want</button></span></li>`).join('')}</ol>
      <div class="xbtns"><button class="ghostb" data-act="plnodemote">Keep the ${MUSTCAP}</button></div>`}
  if(!s)return '';const c=cityById(s.c);const id=s.q[s.k],p=id&&GD.P[id];
  if(!p)return `<div class="trih"><b>${esc(c.name.split(' · ')[0])}</b><small></small>${close}</div><div class="empty"><b>All sorted</b><span>${s.done.length} place${s.done.length===1?'':'s'} sorted. Skipped ones stay in the Library and in search.</span><button class="pri sm" data-act="mclose">Done</button></div>`;
  const z=(GD.zones||[]).find(z=>z.id===p.z),bd=plBadges(p,c),meta=[z&&z.n,gRowPrice(p),p.h?gHours(p.h):'',(GK[p.k]||['Place'])[0]].filter(Boolean);
  return `<div class="trih"><b>${esc(c.name.split(' · ')[0])}</b><small>${s.k+1} of ${s.q.length}</small>${s.done.length?`<button class="ghostb sm" data-act="triundo">Undo</button>`:''}${close}</div>
    <div class="tric" id="tric"><span class="triph">${gPh(p,500)}${bd.length?`<span class="trib">${bd.map(b=>`<em class="plb">${esc(b)}</em>`).join('')}</span>`:''}</span>
      <b class="trin">${esc(p.n)}</b>${p.zh||p.local?`<span class="tril">${esc(p.zh||p.local)}</span>`:''}<span class="triy">${esc(plShort(p.y,140))}</span><small class="trimt">${esc(meta.join(' · '))}</small></div>
    <div class="segs trib4">${[['skip','Skip'],['maybe','Maybe'],['want','Want'],['must','Must']].map(([k,n])=>`<button data-act="trit" data-t="${k}">${n}</button>`).join('')}</div>`}
function triNext(t){const s=UI.tri,id=s&&s.q[s.k],p=id&&GD.P[id];if(!p)return;
  if(plSetTier(p,t)){s.done.push({id,t});s.k++;renderModal();if(UI.open||UI.tab==='plan')render()}}
// swipe the card: right is Want, left is Skip
document.addEventListener('pointerdown',e=>{const el=e.target.closest&&e.target.closest('#tric');if(!el||e.button)return;const x0=e.clientX;let dx=0;el.setPointerCapture(e.pointerId);el.style.transition='none';
  const mv=ev=>{dx=ev.clientX-x0;el.style.transform=`translateX(${dx}px) rotate(${dx/40}deg)`};
  const up=()=>{el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);
    el.style.transition='';if(Math.abs(dx)>90)triNext(dx>0?'want':'skip');else el.style.transform=''};
  el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)});

Object.assign(ACT,{
  plcity:t=>{UI.plc=t.dataset.c;UI.plx=null;UI.plib=0;UI.plzo='';render()},
  plv:t=>{UI.plv=t.dataset.v;UI.plx=null;render()},
  plf:t=>{const k=t.dataset.k;if(!k)UI.plf={};else{UI.plf={...(UI.plf||{})};if(UI.plf[k])delete UI.plf[k];else UI.plf[k]=1}render()},
  plib:()=>{UI.plib=!UI.plib;render()},
  plzo:t=>{UI.plzo=UI.plzo===t.dataset.z?'':t.dataset.z;render()},
  plx:(t,e)=>{if(e&&e.target.closest('[data-act]:not(.plr)'))return;UI.plx=UI.plx===t.dataset.id?null:t.dataset.id;UI.pld=null;render()},
  pltier:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(i)plSetTier(i,t.dataset.t)},
  plset:t=>{const p=GD.P[t.dataset.g];if(p&&plSetTier(p,t.dataset.t))UI.plx=null},
  plday:t=>{UI.pld={id:t.dataset.id,d:+t.dataset.d};render()},
  plslot:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i)return;const d=+t.dataset.d;
    if(!d){change(()=>{i.dOff=null;i.t=null},{text:'took '+i.title+' off its day',ref:i.id});UI.pld=null;return}
    const s=SLOTS.find(x=>x[0]===t.dataset.s),was=tierOf(i);change(()=>{i.t=null;placeOnDay(i,d);i.t=freeSlot(d,i.dur,i.id,toMin(s[2]));if(!i.tier)i.tier=was},{text:'put '+i.title+' on day '+d,ref:i.id});
    UI.pld=null;toast(i.title+' · '+fmtDay(d,{weekday:'short',day:'numeric'})+' · '+i.t,true)},
  plmerge:t=>{const i=T.items.find(x=>x.id===t.dataset.id),ex=(PL.ex&&PL.ex.get(t.dataset.id))||[];if(!i||!ex.length)return;const ids=new Set(ex.map(x=>x.id));
    change(()=>{for(const x of ex){if(!i.lat&&x.lat!=null){i.lat=x.lat;i.lon=x.lon}i.photos=[...new Set([...(i.photos||[]),...(x.photos||[])])];i.votes=[...new Set([...(i.votes||[]),...(x.votes||[])])]}T.items=T.items.filter(x=>!ids.has(x.id))},{text:'kept one copy of '+i.title,ref:i.id,fold:1});toast('Kept one '+i.title,true)},
  plkeep:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i)return;change(()=>{i.city=t.dataset.c},{text:'kept '+i.title+' for '+cityById(t.dataset.c).name,ref:i.id});UI.plx=null},
  tri:t=>plTriOpen(t.dataset.c),
  trit:t=>triNext(t.dataset.t),
  triundo:()=>{const s=UI.tri,l=s&&s.done.pop();if(!l)return;undo();s.k=Math.max(0,s.k-1);renderModal()},
  pldemote:t=>{const i=T.items.find(x=>x.id===t.dataset.id),d=UI.demote;if(!i||!d)return;change(()=>{i.tier='want'},{text:'made '+i.title+' a Want'});UI.demote=null;
    const ref=d.ref.startsWith('p:')?GD.P[d.ref.slice(2)]:T.items.find(x=>x.id===d.ref);if(UI.tri&&ref&&!ref.kind&&ref.id===UI.tri.q[UI.tri.k])triNext('must');else{if(ref)plSetTier(ref,'must');if(UI.tri)renderModal();else closeModal()}},
  plnodemote:()=>{UI.demote=null;if(UI.tri)renderModal();else closeModal()}});
