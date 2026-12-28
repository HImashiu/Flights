// ---------- the line: the whole trip as one metro line, a stop for every day ----------
// Desktop: along the bottom of the map, always there. Phone: over the map, at the top of a day, and as the strip of the trip and the sheet.
// Each city is a stretch of the line in its colour with its own name on it; the day you look at is the marker, which can be dragged along.
// The days a city covers: its nights; the last block also has the day you land
function lineSpans(){const st=cityStarts(),L=T.cities.length;return T.cities.map((c,j)=>({c,a:st[c.id],k:c.nights+(j===L-1?1:0)})).filter(s=>s.k>0)}
// a city's own name as it is written there (core.js), in the small font made for it
const natTag=(t,l,cls='')=>`<span class="nat${cls}" lang="${l}" translate="no" aria-hidden="true">${t}</span>`;
// what fits over a stretch w px wide: both names, the name alone, or the first two characters of the local one
function lineLabel(c,w){if(c.travel)return '';if(c.open)return w>84?'<b>Choose a city</b>':ic('plus',13,2.6);
  const N=cityNat(c),nm=c.name.split(' · ')[0],wl=t=>scrubW(t,12),wn=t=>t.length*14.5,b=t=>`<b>${esc(t)}</b>`;
  for(const t of [c.name,nm])if(N&&wn(N.t[0])+wl(t)+12<=w)return natTag(N.t[0],N.l)+b(t);
  if(wl(nm)+8<=w)return b(nm);if(N&&wn(N.t[0])<=w)return natTag(N.t[0],N.l);if(N&&wn('00')<=w+2)return natTag(N.t[0].slice(0,2),N.l);return ''}
function lineTrack(cw){const n=tripDays(),sp=lineSpans(),ns=UI.nbsel&&cityById(UI.nbsel),at=(a,k=1)=>`--a:${a-1};--k:${k}`;let seg='',lab='',leg='',day='';
  sp.forEach(({c,a,k},j)=>{const nm=c.open?`${k} day${k>1?'s':''} without a city`:cName(c);
    seg+=`<i class="lns${j===sp.length-1?' end':''}${c.open?' open':''}" style="${at(a,k)};--c:${c.color}"></i>`;
    lab+=`<button class="lnc" data-c="${c.id}" style="${at(a,k)}" ${c.open?`data-act="cityday" data-d="${a}"`:`data-act="nbcity" data-id="${c.id}"`} title="${esc(nm)}" aria-label="${esc(nm)}" tabindex="${c.travel?-1:0}">${lineLabel(c,cw*k-6)}</button>`;
    if(!j)return;const p=sp[j-1].c,ok=x=>(!x.travel||x.open)&&!x.fixed;
    // between two cities: how you get from one to the other; with one of them picked, the grip that moves a night between them
    if(ns&&(p===ns||c===ns)&&ok(p)&&ok(c)&&!(p.open&&c.open)&&T.cities[T.cities.indexOf(p)+1]===c)leg+=`<span class="rknob" data-drag="rknob" data-id="${p.id}" style="left:${(a-1)/n*100}%" title="Drag to move a night between ${esc(p.open?'the open days':p.name)} and ${esc(c.open?'the open days':c.name)}"><i></i></span>`;
    else if(!c.open&&!p.open)leg+=`<i class="lng" style="${at(a)}">${ic(c.travel||p.travel||legInto(c).mode==='flight'?'plane':'train',11,2.4)}</i>`});
  const [s,len]=UI.open?scrubWin():[UI.day,1];
  for(let d=1;d<=n;d++)day+=`<button class="scd" style="${at(d)}" data-act="goday" data-d="${d}" data-nbd="${d}" aria-label="${esc(fmtDay(d))}"><i></i><b>${fmtDay(d,{day:'numeric'})}</b><small>${fmtDay(d,{weekday:'short'}).slice(0,1)}</small></button>`;
  return `${lab}${seg}${day}<div class="swin" data-drag="win" style="left:${(s-1)/n*100}%;width:${len/n*100}%"><span class="sh l" data-drag="winl"></span><span class="sh r" data-drag="winr"></span></div>${leg}<button class="lnm" style="${at(UI.day)}" data-act="goday" data-d="${UI.day}" aria-label="${esc(fmtDay(UI.day))}, the day on show"></button>`}
// where things stand on a line already drawn: the day on show, the days in view, the city they are in
function scrubMark(k,s,len){if(s==null)[s,len]=UI.open?scrubWin():[UI.day,1];const n=tripDays(),trip=UI.scope==='trip'&&UI.open,c=cityOnDay(UI.day),m=k.querySelector('.lnm'),w=k.querySelector('.swin');
  k.querySelectorAll('.scd').forEach(e=>{const d=+e.dataset.d,on=!trip&&d===UI.day;e.classList.toggle('in',!trip&&d>=s&&d<s+len);e.classList.toggle('now',on);on?e.setAttribute('aria-current','date'):e.removeAttribute('aria-current')});
  k.querySelectorAll('.lnc').forEach(e=>e.classList.toggle('on',trip?e.dataset.c===UI.nbsel:!!c&&e.dataset.c===c.id));
  if(m){m.classList.toggle('off',trip);m.style.setProperty('--a',UI.day-1);m.style.setProperty('--c',c&&!c.open?c.color:'var(--ink)');m.dataset.d=UI.day;m.textContent=fmtDay(UI.day,{day:'numeric'});m.setAttribute('aria-label',fmtDay(UI.day)+', the day on show')}
  if(w&&!w.classList.contains('drag')){w.classList.toggle('off',trip||len===1||!UI.open);w.style.left=(s-1)/n*100+'%';w.style.width=len/n*100+'%'}}
// phone: the line can be wider than the screen (two fingers stretch it, one finger scrolls it)
function renderScrub(W){const n=tripDays();if(!(W>0))W=bodyW()-32;const w=W*scrubZ(W,n);return `<div class="svp" data-fw="${W}"><div class="strk" style="--n:${n};width:${w.toFixed(1)}px">${lineTrack(w/n)}</div></div>`}
// a strip drawn anew starts its marker where the last one stood, so it slides to the new day
function scrubIn(root){root.querySelectorAll('.strk').forEach(k=>{const m=k.querySelector('.lnm'),to=UI.day,from=scrubIn.d;scrubIn.d=to;
  if(m&&from&&from!==to&&!RM.matches){UI.day=from;scrubMark(k);void m.offsetWidth;UI.day=to}scrubMark(k)})}
function renderLine(){const el=$('#line');if(!el)return;const ph=PH(),n=tripDays();el.classList.toggle('hide',ph&&UI.open);if(ph&&UI.open)return;
  if(!ph)document.documentElement.style.setProperty('--lnh',el.offsetHeight+'px');
  const W=ph?innerWidth-24-60:innerWidth-32-LN.l-LN.r,key=JSON.stringify([ph,W,n,T.start,UI.nbsel,UI.sz,T.cities.map(c=>[c.id,c.name,c.nights,c.color,c.open,c.fixed])]);
  if(el.dataset.k!==key){el.dataset.k=key;const play=`<button class="lnp" data-act="play"></button>`;
    el.innerHTML=ph?`${play}${renderScrub(W)}`
      :`<div class="lnl"><button class="itb" data-act="itin">${ic('list',16,2.2)}Itinerary</button>${play}</div><div class="strk" style="--n:${n}">${lineTrack(W/n)}</div><div class="lnr"><button class="ib" data-act="dprev" aria-label="Previous day" title="Previous day">${ic('chevl',16,2.3)}</button><div class="lnt" aria-live="polite"></div><button class="ib" data-act="dnext" aria-label="Next day" title="Next day">${ic('chev',16,2.3)}</button></div>`}
  scrubIn(el);const p=el.querySelector('.lnp'),t=el.querySelector('.lnt'),ib=el.querySelector('.itb'),on=!!PLAY.on;
  if(p&&p.dataset.on!==String(on)){p.dataset.on=on;p.innerHTML=ic(on?'pause':'play',16,2.2);p.setAttribute('aria-label',on?'Stop':'Play the trip, day by day');p.title=on?'Stop':'Play the trip, day by day'}
  if(ib){ib.classList.toggle('on',!!UI.open);ib.setAttribute('aria-expanded',!!UI.open)}
  if(t)t.innerHTML=`<b>Day ${UI.day}</b><small>of ${n}</small>`}
const LN={l:196,r:148};
addEventListener('resize',()=>{clearTimeout(LN.t);LN.t=setTimeout(()=>{renderLine();skyFit()},80)});

// ---------- playing the trip: a day at a time, the map flying from one to the next ----------
const PLAY={on:0,t:0};
function playStop(){if(!PLAY.on)return;PLAY.on=0;clearTimeout(PLAY.t);renderLine()}
function playStep(){PLAY.t=setTimeout(()=>{if(!PLAY.on)return;if(UI.day>=tripDays())return playStop();UI.day++;render();playStep()},PLAY.ms)}
PLAY.ms=2600;
ACT.play=()=>{if(PLAY.on)return playStop();PLAY.on=1;if(UI.scope!=='day'){UI.scope='day';UI.mins=true}if(UI.day>=tripDays())UI.day=1;UI.nbsel=null;render();playStep()};
// anything you do yourself takes the trip back from it
for(const ev of ['pointerdown','keydown','wheel'])document.addEventListener(ev,e=>{if(PLAY.on&&!(e.target.closest&&e.target.closest('.lnp')))playStop()},{capture:true,passive:true});

// ---------- dragging the marker along the line ----------
{let M=null,raf=0;
  document.addEventListener('pointerdown',e=>{const m=e.target.closest&&e.target.closest('.lnm');if(!m||e.button)return;e.preventDefault();e.stopPropagation();M={m,k:m.closest('.strk'),d:UI.day};try{m.setPointerCapture(e.pointerId)}catch(_){}m.classList.add('drag')},true);
  document.addEventListener('pointermove',e=>{if(!M)return;const b=M.k.getBoundingClientRect(),n=tripDays(),d=clamp(Math.floor((e.clientX-b.left)/b.width*n)+1,1,n);if(d===UI.day)return;UI.day=d;M.mv=1;
    // the desktop panel and the map follow as you go; on the phone the strip is part of the page, so it waits for the finger to lift
    if(PH())scrubMark(M.k,d,1);else if(!raf)raf=requestAnimationFrame(()=>{raf=0;render()})},true);
  document.addEventListener('touchmove',e=>{if(M)e.preventDefault()},{passive:false});
  const end=()=>{if(!M)return;const m=M;M=null;m.m.classList.remove('drag');if(!m.mv)return;window.JUSTDRAG=Date.now();const eat=x=>{x.stopPropagation();x.preventDefault()};addEventListener('click',eat,{once:true,capture:true});setTimeout(()=>removeEventListener('click',eat,true),0); // letting go is not a tap on the day
    scrubIn.d=UI.day;if(UI.scope==='week'){const [s,len]=UI.win;if(UI.day<s||UI.day>=s+len)UI.win=[clamp(UI.day-1,1,Math.max(1,tripDays()-len+1)),len]}render()};
  document.addEventListener('pointerup',end,true);document.addEventListener('pointercancel',end,true)}

// ---------- the room the map has left on the desktop: beside the panel on the left, the one on the right, above the line ----------
function mapFree(){const r=MAP.el.getBoundingClientRect(),box=q=>{const e=$(q);if(!e||e.classList.contains('hide'))return null;const b=e.getBoundingClientRect();return b.width&&b.height?b:null};
  const it=box('#itin'),sky=it&&$('#itin').classList.contains('sky'),ln=box('#line'),sd=box('#side')||(sky&&box('.skc')),tl=box('.skl .skt.tallest');
  let x0=80,x1=r.width-70,y0=96,y1=(ln?ln.top-r.top:r.height)-28;
  if(it&&!sky)x0=it.right-r.left+84;if(sd)x1=sd.left-r.left-24;if(sky){x0=212;if(tl)y1=tl.top-r.top-44}
  // a panel that takes nearly the whole width leaves a strip: use what there is
  if(x1-x0<150){x0=Math.max(20,Math.min(x0,r.width-190));x1=Math.max(x1,x0+150)}
  if(y1-y0<110)y1=y0+110;return {r,x0,x1,y0,y1}}

// ---------- the trip as a skyline ----------
// Every city is a photo standing on its stretch of the line: as wide as its nights, as tall as a night there costs one person
// (getting there, the bed, food, things to do and the metro, over its nights; from zero, so twice as tall costs twice as much).
const cityAll=c=>{const P=cityParts(c);return (legInto(c).v||0)+P.stays+P.food+P.todo+P.metro};
const skyNight=c=>c.travel||c.open||!c.nights?0:cityAll(c)/c.nights;
function tripSky(){const n=tripDays(),sp=lineSpans(),mx=Math.max(1,...sp.map(s=>skyNight(s.c))),cw=(innerWidth-32-LN.l-LN.r)/n;
  return `<div class="skl" style="--n:${n}">${sp.map(({c,a,k})=>{const w=cw*k-6,v=skyNight(c),on=UI.nbsel===c.id?' on':'',at=`--a:${a-1};--k:${k};--c:${c.color}`,nm=c.open?'Days without a city':cName(c);
    if(c.open)return `<div class="skt low open" style="${at}" data-city-row="${c.id}"><button class="skp" data-act="cityday" data-d="${a}" aria-label="${esc(nm)}: choose a city">${ic('plus',16,2.4)}</button></div>`;
    if(c.travel){const L=legInto(c),go=c.id==='out'?T.items.filter(i=>i.city==='out'&&inPlan(i)).reduce((s,i)=>s+(eachCost(i)||0),0):L.v;
      return `<div class="skt low fly${on}" style="${at}" data-city-row="${c.id}">${go?`<span class="skv">${fmtK(go)}</span>`:''}<button class="skp" data-act="skcity" data-id="${c.id}" title="${esc(nm)}" aria-label="${esc(nm)}${go?', '+fmtN(go)+' each':''}">${ic('plane',17,2.2)}</button></div>`}
    const ph=dayPhoto(c),N=cityNat(c),L=c.name.split(' · ')[0],f=[20,15,13].find(f=>scrubW(L,f)*1.02+12<=w),nt=c.nights+' night'+(c.nights===1?'':'s');
    return `<div class="skt${v===mx?' tallest':''}${on}${f?'':' thin'}" style="${at};--h:${(v/mx).toFixed(3)}" data-city-row="${c.id}"><span class="skv">${fmtK(v)}${w>96?' a night':''}</span><button class="skp${ph?'':' np'}" data-act="skcity" data-id="${c.id}"${ph?` style="background-image:url('${esc(ph)}')"`:''} title="${esc(c.name)} · ${nt} · ${fmtN(cityAll(c))} each" aria-pressed="${!!on}" aria-label="${esc(c.name)}, ${nt}, ${fmtN(cityAll(c))} each, ${fmtN(v)} a night">
      ${N?natTag(N.t[0],N.l):''}<span class="skn${f===20?' l':f===13?' s':''}"><b>${esc(L)}</b>${f?`<small>${nt}</small>`:''}</span></button></div>`}).join('')}</div>${skyCard()}`}
// the money beside it: the whole trip, or the city you picked
function skyCard(){const c=UI.nbsel&&cityById(UI.nbsel),row=(col,n,v,est)=>v?`<div class="skr"><i style="background:${col}"></i><span>${n}</span><b>${est?'≈ ':''}${fmtN(v)}</b></div>`:'',close=`<button class="ib" data-act="skall" aria-label="Back to the whole trip" title="The whole trip">${ic('x',16,2.3)}</button>`;
  if(c&&!c.open){const s=cityStarts()[c.id],P=cityParts(c),L=legInto(c),tv=c.travel,go=tv&&c.id==='out'?T.items.filter(i=>i.city==='out'&&inPlan(i)).reduce((a,i)=>a+(eachCost(i)||0),0):L.v,tot=tv?go:cityAll(c),N=cityNat(c),nm=esc(cName(c)),ph=tv?'':dayPhoto(c);
    return `<aside class="skc" aria-label="${nm}"><div class="skh${ph?'':' np'}"${ph?` style="background-image:url('${esc(ph)}')"`:''}>${N?natTag(N.t.join(' '),N.l):ic(tv?'plane':'pin',28,1.8)}<b>${nm}</b><small>${esc(c.nights&&!tv?fmtSpan(s,s+c.nights):fmtDay(s))}</small>${close}</div>
      <div class="skm"><b>${tot!=null?fmtN(tot):'—'}</b><small>COP each</small></div>
      ${tv?'':`<div class="skrs">${SPL.map(([k,n,col])=>k==='moves'?row(col,'Getting there'+(L.min?' · '+durTxt(L.min):''),L.v,L.est):row(col,n,P[k],k==='stays'&&P.stayEst)).join('')}</div>`}
      <div class="skf">${c.fixed||tv?'':`<span class="rstp"><button data-act="nightsm" data-id="${c.id}" aria-label="One night less in ${nm}">${ic('minus',12,2.6)}</button><em>${c.nights} <small>night${c.nights===1?'':'s'}</small></em><button data-act="nightsp" data-id="${c.id}" aria-label="One more night in ${nm}">${ic('plus',12,2.6)}</button></span><button class="ib" data-act="cityx" data-id="${c.id}" aria-label="Remove ${nm}" title="Remove from the trip">${ic('trash',16,2.1)}</button>`}<button class="pri" data-act="${tv?'citycard':'skdays'}" data-id="${c.id}" data-d="${s}">${tv?'Flights and stops':'Open its days'}</button></div></aside>`}
  const te=tripEach(),P=tripParts(te),over=te.total-T.budget;
  return `<aside class="skc" aria-label="What the trip costs"><div class="skm"><button class="skm1" data-act="sheet" title="Open the trip sheet"><b>${fmtN(te.total)}</b><small>COP each</small></button></div>
    ${splBar(P,Math.max(te.total,T.budget))}<div class="skb ${over>0?'over':'under'}"><b>${fmtK(Math.abs(over))} ${over>0?'over':'left'}</b> of ${fmtK(T.budget)}</div>
    <div class="skrs">${SPL.map(([k,n,col])=>row(col,n,P[k])).join('')}</div>
    <div class="tdrow">${tripDates()}</div>
    <div class="skf"><label class="fd"><select id="addcity" aria-label="Add a city"><option value="">+ Add a city…</option>${KNOWN_CITIES.filter(k=>!T.cities.some(c=>c.name===k[0])).map(k=>`<option>${esc(k[0])}</option>`).join('')}<option value="?">Another city…</option></select></label><button class="pri" data-act="sheet">Trip sheet</button></div></aside>`}
// the tallest tower grows into the room there is: under the switch on the left and the card on the right
function skyFit(){const it=$('#itin'),sk=it&&it.querySelector('.skl');if(!sk||it.classList.contains('hide'))return;const b=it.getBoundingClientRect(),ob=[it.querySelector('.ihd'),document.body.classList.contains('side-on')?null:it.querySelector('.skc')].filter(Boolean).map(e=>e.getBoundingClientRect());
  let H=Math.min(innerHeight*(ob.length<2?.36:.46),b.height-190);
  sk.querySelectorAll('.skt:not(.low)').forEach(t=>{const r=t.getBoundingClientRect(),h=+t.style.getPropertyValue('--h')||.1;for(const o of ob)if(o.left<r.right+8&&o.right>r.left-8)H=Math.min(H,(b.bottom-o.bottom-48)/h)});
  H=Math.round(clamp(H,150,460));it.style.setProperty('--H',H+'px');
  // the city's own name runs down its tower as large as there is room for above the name and the nights
  sk.querySelectorAll('.skt .nat').forEach(e=>{const t=e.closest('.skt'),k=e.textContent.length,room=(+t.style.getPropertyValue('--h'))*H-26-(t.classList.contains('thin')?0:48),w=t.clientWidth;t.dataset.n=[28,20,15].find(f=>f*1.08*k<=room&&f+14<=w)||0})}
Object.assign(ACT,{
  // a tower: the first tap shows what the city costs and flies there, the second opens its days
  skcity:t=>{const c=cityById(t.dataset.id);if(!c)return;if(UI.nbsel===c.id)return openCityDays(c);UI.nbsel=c.id;render();if(!c.travel)bandFit([{lat:c.lat,lon:c.lon}],9)},
  skdays:t=>{const c=cityById(t.dataset.id);if(c)openCityDays(c)},
  skall:()=>{UI.nbsel=null;render();fitTrip()}});
// its first full day; a flight has a card of its own instead
function openCityDays(c){const s=cityStarts()[c.id];if(c.travel)return openCityCard(c.id,s);UI.nbsel=c.id;UI.day=s+Math.min(1,Math.max(c.nights-1,0));UI.scope='day';UI.mins=true;render()}

// ---------- the top of a day ----------
// the photo a city goes by: its own, else the first photo of something you do there
function dayPhoto(c){if(!c||c.travel||c.open)return '';const p=cityPhoto(c);if(p)return p;const i=T.items.find(i=>i.city===c.id&&i.photos&&i.photos[0]&&inPlan(i)&&i.kind!=='stay')||T.items.find(i=>i.city===c.id&&i.photos&&i.photos[0]);return i?pvBig(i.photos[0]):''}
function dayHero(d){const c=cityOnDay(d),ph=UI.nbmin?'':dayPhoto(c),N=c&&!c.open&&!c.travel?cityNat(c):null,ss=sunsetOn(d),w=wxDay(d,c);
  return `<div class="dhero${ph?'':' flat'}${UI.nbmin?' min':''}"${ph?` style="background-image:url('${esc(ph)}')"`:''}>${N?natTag(N.t[0],N.l):c&&c.travel?ic('plane',150,1):''}
    <div class="dhd1"><b>${fmtDay(d,{day:'numeric'})}</b><h2><span>${fmtDay(d,{weekday:'long'})}</span><span>${fmtDay(d,{month:'long'})}</span></h2></div>
    <div class="dhl"><button data-act="${c&&c.open?'cityday':'citycard'}" data-d="${d}">Day ${d} · ${esc(dayLabel(d))}</button>${ss!=null||w?`<span title="${w?(w.fc?'Forecast':'Usual')+' afternoon and ':''}sunset">${ic(w&&wxRain(w)?'rain':'sun',14,2.2)}${[w?w.hi+'°':'',ss!=null?'sunset '+toHHMM(ss):''].filter(Boolean).join(' · ')}</span>`:''}</div></div>`}
// the day in three figures: how many stops, how far on foot, what it costs one person
function dayStats(d){const R=dayStopsOf(d);if(R.length<2)return '';let foot=0,ride=0;for(let k=1;k<R.length;k++){const H=hopPlan(R[k-1],R[k]);if(H.mode==='walk')foot+=H.km;else if(H.km<150)ride+=H.min}  // farther than that is the flight or the train of the day
  const n=dayNums(d).size,sum=T.items.filter(i=>dayOfItem(i)===d&&inPlan(i)&&!isMove(i)&&i.kind!=='stay').reduce((s,i)=>s+(eachCost(i)||0),0)+metroDayEach(d),t=(v,l)=>`<div><b>${v}</b><small>${l}</small></div>`;
  return `<div class="dstats">${n?t(n,'stop'+(n===1?'':'s')):''}${foot>=.1?t(foot.toFixed(1)+'<i> km</i>','on foot'):''}${ride?t(ride>=60?(ride/60).toFixed(1)+'<i> h</i>':ride+'<i> min</i>','riding'):''}${sum?t(fmtK(sum),'each'):''}</div>`}

// ---------- the pieces of a metro line between two stops of a day (views.js) ----------
const lineTxt=c=>{const m=/^#?([0-9a-f]{6})$/i.exec(c||'');if(!m)return 'var(--bg)';const n=parseInt(m[1],16);return (.2126*(n>>16)+.7152*(n>>8&255)+.0722*(n&255))/255>.62?'var(--ink)':'var(--bg)'};
const lineRef=L=>String(L.ref||String(L.n||'').replace(/\D+/g,'')||'M').slice(0,3);
const lineBadge=L=>`<em class="rln" style="--lc:${L.col||'var(--muted)'};--lt:${lineTxt(L.col)}">${esc(lineRef(L))}</em>`;
const hopSegs=H=>H.mode==='metro'&&H.R?H.R.rides.map(r=>({m:'metro',L:H.R.N.lines[r.line]})):[{m:H.mode==='walk'?'walk':'car'}];
const segTag=(s,cls='')=>s?`<i class="tls m-${s.m}${cls}"${s.L?` style="--l:${s.L.col||'var(--muted)'}"`:''}></i>`:'';

// ---------- a tower picked up and carried along the line changes the order of the cities ----------
{let G=null;const shift=()=>{const {t,L,dx}=G,mid=t.x+t.w/2+dx;let at=L.indexOf(t);G.to=0;
    // the others make room: whoever's middle the carried one has passed steps into the place it left
    L.forEach((o,k)=>{if(o===t)return;const m=o.x+o.w/2,mv=k>at&&mid>m?-t.w:k<at&&mid<m?t.w:0;if(mv)G.to+=mv<0?1:-1;o.e.style.transform=mv?`translateX(${mv}px)`:''})};
  document.addEventListener('pointerdown',e=>{const p=e.target.closest&&e.target.closest('.skt:not(.low) .skp');if(!p||e.button)return;const sk=p.closest('.skl'),c=cityById(p.dataset.id);if(!c||c.fixed||c.travel)return;
    const L=[...sk.querySelectorAll('.skt')].filter(x=>{const y=cityById(x.dataset.cityRow);return y&&!y.fixed&&!y.travel}).map(e=>({e,x:e.offsetLeft,w:e.offsetWidth}));G={c,p,L,t:L.find(o=>o.e===p.parentElement),x0:e.clientX,dx:0,pid:e.pointerId}});
  document.addEventListener('pointermove',e=>{if(!G||!G.t)return;G.dx=e.clientX-G.x0;if(!G.on){if(Math.abs(G.dx)<7)return;G.on=1;try{G.p.setPointerCapture(G.pid)}catch(_){}G.p.closest('.skl').classList.add('moving');G.t.e.classList.add('lift')}
    e.preventDefault();G.t.e.style.transform=`translateX(${G.dx}px)`;shift()});
  const end=e=>{if(!G)return;const g=G;G=null;if(!g.on)return;window.JUSTDRAG=Date.now();g.p.addEventListener('click',x=>{x.stopPropagation();x.preventDefault()},{once:true,capture:true});
    const sk=g.p.closest('.skl');sk&&sk.classList.remove('moving');g.L.forEach(o=>{o.e.classList.remove('lift');o.e.style.transform=''});
    if(g.to&&e.type==='pointerup'){change(()=>{const a=T.cities,i=a.indexOf(g.c);a.splice(i,1);a.splice(i+g.to,0,g.c)},{text:'moved '+g.c.name+' in the order'});toast(g.c.name+' moved',true)}};
  document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end)}
