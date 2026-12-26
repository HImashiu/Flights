// ---------- trip sheet ----------
const fmtK=n=>n>=1e6?(n/1e6).toFixed(1).replace(/\.0$/,'')+'M':Math.round(n/1e3)+'K';
function tbar(pct,label,over,col){return `<span class="tbcol"><small class="tbt">${label}</small><span class="tbar"><i style="width:${clamp(pct,0,100)}%;${over?'background:var(--bad)':col?'background:'+col:''}"></i></span></span>`}
function srow(level,opts){const {name,sub,each,bar,fold,dot,icn,cls='',item,status,id}=opts;
  const car=fold!=null?`<button class="tcar" data-act="fold" data-k="${fold}" aria-label="Open or close ${esc(name)}">${ic(UI.fold[fold]?'down':'chev',12,2.6)}</button>`:'<span class="tcar"></span>';
  const lead=dot?`<span class="ii" style="--k:${dot}">${ic(opts.dicn||'pin',13)}</span>`:icn?`<span class="ii" style="--k:${(Object.values(KIND).find(k=>k.icon===icn)||(icn==='metro'?KIND.ride:{v:'var(--ink-2)'})).v}">${ic(icn,13)}</span>`:'';
  const mid=bar||(status?status:'<span></span>');
  const ev=each==null?`<span class="np" ${item?`data-act="price" data-id="${item}"`:''}>add price</span>`:each;
  return `<div class="tr l${level} ${cls}" ${item?`data-item="${item}" data-hov="${item}"`:''} ${id?`id="${id}"`:''}><span class="tn">${car}${lead}<span class="tx"><b>${esc(name)}</b><small>${sub||''}</small></span></span>${mid}<span class="te" ${item?`data-act="price" data-id="${item}"`:''}>${ev}</span></div>`}
function itemRow(i,level=3,showDay){const e=eachCost(i);const sty=i.kind==='stay';const tm=sty?(i.t?'Check in '+checkInAt(i)+' · ':''):i.t?i.t+' ':'';const K=KIND[i.kind]||KIND.other;
  const sub=[i.sub,i.cur!=='COP'&&i.price!=null?fmtN(i.price)+' '+i.cur+(i.per==='each'||!i.per?'':perShort(i)):'',i.who&&i.who.length<nPeople()?'only '+i.who.map(pname).join(', '):''].filter(Boolean).join(' · ')||K.n+' · by '+pname(i.by);
  const st=stInfo(i)[0],stw=/^(chosen|idea)$/i.test(st)?'':st.toLowerCase();
  // a flat list across the trip (search, to price, to book, only mine) says which day each row is on
  const dd=(level===1||showDay)&&dayOfItem(i),day=dd?fmtDay(dd,{weekday:'short',day:'numeric',month:'short'}):'';
  return srow(level,{name:tm+(sty?stayShort(i):i.title),sub:esc([day,sub,stw].filter(Boolean).join(' · ')),each:e==null?null:(e===0?'free':fmtN(e)),icn:K.icon,item:i.id,cls:i.grp&&!isChosen(i)?'idea':''})}
// The sheet, top to bottom: what the trip costs each of you against the budget, a bar for every day, and under them the same money
// by day, by place, by kind or by person. The bars stay at the top as you scroll: they are the way around the list.
function renderSheet(){const v=UI.sv==='P'||UI.sv==='K'||UI.sv==='U'?UI.sv:'T';
  const tabs=[['T','Day'],['P','Place'],['K','Kind'],['U','Person']].map(([k,n])=>`<button class="${v===k&&!UI.sf?'on':''}" data-act="sv" data-v="${k}">${n}</button>`).join('');
  const C=SH.C=dayCosts();
  return `<button class="grab" data-act="sheet" aria-label="Fold the trip sheet away">${ic('chev',12,2.6)}</button><div class="inner lk"><div class="lkbody" id="sbody">${shHead(C)}<div class="shs"><div class="segs">${tabs}</div></div>
<div class="shv" data-v="${UI.sf?'f':v}">${UI.sf?sheetFiltered():v==='P'?sheetPlace():v==='K'?sheetKind():v==='U'?sheetPerson():sheetDays(C)}</div></div><div id="sfocus">${focusCard()}</div></div>`}

// ---------- what each day costs one person ----------
// The bed is shared out over the nights it is paid for; food is that day's meals and what they leave of the city's allowance, shared
// over its days; then things to do and the metro. Flights and trains between cities (go) stand apart. The days and the things without a
// day (loose) add up to the trip's total.
function hotelDays(c){const s=cityStarts()[c.id],L=[];for(let d=s;d<s+c.nights;d++)if(!dayMoves(d).some(m=>{const r=mvArr(m);return r&&r.dp>0&&m.city===c.id}))L.push(d);
  if(L.length&&nightOut(s+c.nights)&&L[L.length-1]===s+c.nights-1)L.pop();return L.length?L:Array.from({length:c.nights},(_,k)=>s+k)}
function dayCosts(){const n=tripDays(),st=cityStarts(),D=[null],te=tripEach();
  for(let d=1;d<=n;d++)D.push({d,c:cityOnDay(d),todo:0,stays:0,food:foodDayMeals(d),metro:metroDayEach(d),go:0,mode:'',meals:foodDayMeals(d),est:{}});
  for(const c of T.cities){const S=stayEach(c),L=legInto(c);
    if(S.v){const H=hotelDays(c);H.forEach(d=>{if(D[d]){D[d].stays+=S.v/H.length;D[d].est.stays=S.est}})}
    if(L.v!=null&&L.est&&D[st[c.id]]){const o=D[st[c.id]];o.go+=L.v;o.mode=o.mode||L.mode;o.est.go=true}
    else if(L.v!=null)for(const i of L.items){const d=dayOfItem(i),o=D[d];if(o){o.go+=eachCost(i)||0;o.mode=i.kind==='flight'?'flight':o.mode||i.kind}}
    if(!realCity(c)||!c.nights)continue;
    const F=D.filter(o=>o&&o.c===c&&foodDayBudget(o.d)),left=foodCityBase(c)-F.reduce((a,o)=>a+o.meals,0);if(left>0)F.forEach(o=>{o.food+=left/F.length;o.est.food=true});
    const E=metroCityEst(c),X=F.filter(o=>!dayStopsOf(o.d).length);if(E&&X.length)X.forEach(o=>{o.metro+=E/X.length;o.est.metro=true})}
  for(const i of T.items){if(!inPlan(i)||isMove(i)||i.kind==='stay'||i.kind==='food'||!sharers(i).includes(ME))continue;const o=D[dayOfItem(i)];if(o)o.todo+=eachCost(i)||0}
  // the day you fly home from the last city has its food too
  const lf=te.food-D.reduce((a,o)=>a+(o?o.food:0),0);if(lf>1&&D[n]){D[n].food+=lf;D[n].est.food=true}
  D.forEach(o=>{if(o){o.v=o.todo+o.stays+o.food+o.metro;o.all=o.v+o.go}});
  return {n,te,D,loose:te.total-D.reduce((a,o)=>a+(o?o.all:0),0)}}

// ---------- the head ----------
// the marker of the bars (SH.d) follows the list as it scrolls; C is what they are drawn from
const SH={C:null,d:0};
const shStop=()=>{const h=$('#sbody .shc');return h?h.offsetHeight:0};
function shHead(C){const te=C.te,bud=T.budget,over=te.total-bud,W=Math.max(te.total,bud),P=tripParts(te),plan=T.items.filter(inPlan),un=plan.filter(i=>i.price==null||i.price==='').length,bk=plan.filter(i=>(i.kind==='train'||i.kind==='flight'||i.kind==='stay')&&!['booked','paid'].includes(i.status)).length;
  let gx=0;const gs=SPL.filter(([k])=>P[k]).map(g=>{const o=[...g,gx];gx+=P[g[0]]/W;return o});
  const pill=(f,n,t)=>n?`<button class="lkp${UI.sf===f?' on':''}" data-act="sf" data-f="${f}" aria-pressed="${UI.sf===f}">${n} ${t}${ic(UI.sf===f?'x':'chev',11,2.6)}</button>`:'';
  return `<header class="shh"><div class="shn"><b>${fmtN(te.total)}</b><small>COP<br>each</small><button class="ib" data-act="xlsx" aria-label="Download the prices as Excel" title="Download the prices as Excel">${ic('download',17,2.1)}</button><button class="ib" data-act="menu" aria-label="Add">${ic('plus',18,2.4)}</button></div>
    <div class="shg"><div class="shgb">${gs.map(([k,n,col,icn,x])=>`<button class="${over>0&&bud/W>x&&bud/W<x+.09?'r':''}" style="flex-grow:${P[k]};background:${col}" data-act="sv" data-v="K" title="${n} · ${fmtN(P[k])}" aria-label="${n}, ${fmtN(P[k])}">${P[k]/W>.07?ic(icn,15,2.1):''}</button>`).join('')}${over<0?`<span style="flex-grow:${-over}"></span>`:''}</div>${over>0?`<i class="shgt" style="left:${(bud/W*100).toFixed(2)}%"><small>${fmtK(bud)}</small></i>`:''}</div>
    <div class="shl"><span class="shov${over>0?' over':''}"><b>${fmtK(Math.abs(over))}</b> ${over>0?'over':'left of '+fmtK(bud)}</span><span class="lkpills">${pill('un',un,'to price')}${pill('bk',bk,'to book')}</span></div></header>${shBars(C)}`}
function shBars(C){const b=T.dayBudget||450000,mx=Math.max(b*1.08,...C.D.slice(1).map(o=>o.v)),sp=lineSpans();
  const bar=o=>`<i class="shb" data-d="${o.d}" data-c="${o.c?o.c.id:''}" style="left:${(o.d-1)/C.n*100}%">${o.go?`<em>${ic(o.mode==='train'?'train':'plane',10,2.4)}</em>`:''}${['todo','stays','food','metro'].filter(k=>o[k]>0).map(k=>`<u data-k="${k}" style="height:${(o[k]/mx*100).toFixed(2)}%;background:${SPLC[k]}"></u>`).join('')}</i>`;
  return `<div class="shc" style="--n:${C.n}"><div class="shr"><span id="shr">${shRead(UI.day)}</span><button data-act="setdb" title="Change what a day may cost, without flights and trains">${fmtK(b)} a day</button></div>
    <div class="shp" id="shp" role="slider" tabindex="0" aria-label="Day of the trip" aria-valuemin="1" aria-valuemax="${C.n}" aria-valuenow="${UI.day}" aria-valuetext="${esc(shSay(UI.day))}"><div class="shpb"><s style="bottom:${(b/mx*100).toFixed(2)}%"></s>${C.D.slice(1).map(bar).join('')}</div>
    <div class="shpl">${sp.map(({c,a,k})=>`<i style="left:${(a-1)/C.n*100}%;width:${k/C.n*100}%;--c:${c.color}"></i>`).join('')}<b id="shm" style="left:${(UI.day-.5)/C.n*100}%">${fmtDay(UI.day,{day:'numeric'})}</b></div></div></div>`}
const shSay=d=>{const o=SH.C.D[d];return o?`${fmtDay(d)}, ${fmtN(o.v)} each${o.go?` and ${fmtN(o.go)} for the ${o.mode==='train'?'train':'flight'}`:''}`:''};
const shRead=d=>{const o=SH.C.D[d];return o?`${esc(fmtDay(d))}${o.v||!o.go?`<b>${fmtN(o.v)}</b>`:''}${o.go?`<em>${ic(o.mode==='train'?'train':'plane',12,2.2)}${fmtN(o.go)}</em>`:''}`:''};
// put the marker on a day without drawing the sheet again
function shMark(d){const m=$('#shm');if(!m||!SH.C||!SH.C.D[d]||SH.d===d)return;SH.d=d;m.style.left=(d-.5)/SH.C.n*100+'%';m.textContent=fmtDay(d,{day:'numeric'});$('#shr').innerHTML=shRead(d);const p=$('#shp');p.setAttribute('aria-valuenow',d);p.setAttribute('aria-valuetext',shSay(d))}
// the day under the head as the list scrolls
document.addEventListener('scroll',e=>{const b=e.target;if(b.id!=='sbody'||SH.drag||SH.raf)return;SH.raf=requestAnimationFrame(()=>{SH.raf=0;const y=b.getBoundingClientRect().top+shStop()+72;let on=null;for(const r of b.querySelectorAll('[data-sd]')){if(r.getBoundingClientRect().top>y)break;on=r}if(on&&b.scrollTop>8)shMark(+on.dataset.sd)})},true);
function shTo(d,smooth){const b=$('#sbody');if(!b)return;const L=[...b.querySelectorAll('[data-sd]')],r=L.find(x=>+x.dataset.sd<=d&&d<=+(x.dataset.sd2||x.dataset.sd))||L.filter(x=>+x.dataset.sd<=d).pop();if(!r)return;
  b.scrollTo({top:b.scrollTop+r.getBoundingClientRect().top-b.getBoundingClientRect().top-shStop()-60,behavior:smooth?'smooth':'auto'})}
// a finger along the bars: the list follows it; letting go opens that day
{const at=x=>{const r=$('#shp').getBoundingClientRect();return clamp(Math.floor((x-r.left)/r.width*SH.C.n)+1,1,SH.C.n)};
  const go=d=>{shMark(d);if(UI.sv!=='K'&&UI.sv!=='U'&&!UI.sf)shTo(d)};
  const open=d=>{UI.sf=null;UI.sv='T';delete UI.fold['s:'+d];ACT.goday({dataset:{d},closest:()=>null});shTo(d)};
  document.addEventListener('pointerdown',e=>{const p=e.target.closest&&e.target.closest('#shp');if(!p||e.button)return;SH.drag={id:e.pointerId};try{p.setPointerCapture(e.pointerId)}catch(_){}go(at(e.clientX))});
  document.addEventListener('pointermove',e=>{if(SH.drag&&$('#shp'))go(at(e.clientX));else if(e.pointerType==='mouse'&&e.target.closest){const p=e.target.closest('#shp');if(p){SH.peek=1;const d=at(e.clientX);$('#shr').innerHTML=shRead(d)}else if(SH.peek){SH.peek=0;const r=$('#shr');if(r)r.innerHTML=shRead(SH.d||UI.day)}}});
  document.addEventListener('pointerup',()=>{if(!SH.drag)return;SH.drag=null;open(SH.d||UI.day)});document.addEventListener('pointercancel',()=>{SH.drag=null});
  document.addEventListener('keydown',e=>{if(e.target.id!=='shp')return;const k={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:7,PageDown:-7}[e.key],d0=SH.d||UI.day,d=k?clamp(d0+k,1,SH.C.n):e.key==='Home'?1:e.key==='End'?SH.C.n:0;
    if(d){e.preventDefault();e.stopPropagation();go(d)}else if(e.key==='Enter'){e.preventDefault();open(d0);const p=$('#shp');p&&p.focus({preventScroll:true})}},true)}

// ---------- Day: down the line, a stop a day ----------
const shOpen=d=>!!(UI.fold['s:'+d]??UI.day===d);
// a city's photo at the head of its days, and in Place
function shBand(c,tot,at){const ph=dayPhoto(c),N=cityNat(c);
  return `<div class="shbd${ph?'':' np'}"${ph?` style="background-image:url('${esc(ph)}')"`:''} role="button" tabindex="0" ${at}>${N?natTag(N.t[0],N.l):''}<span><b>${esc(cName(c))}</b><small>${esc(cityWhen(c))}</small></span><span class="shbs"><b>${fmtN(tot)}</b><small>${c.nights?fmtN(tot/c.nights)+' a night':''}</small></span></div>`}
// the way into a city that is not a row of a day yet: an estimate, or no price
function shHop(c){const L=legInto(c),its=L.items||[],pl=L.mode==='flight'||c.travel&&!L.mode,nm=c.travel?c.name:(L.label||'');if(L.v==null&&!its.length&&!c.travel)return '';
  return `<div class="shhp" style="--c:${pl?KIND.flight.v:KIND.train.v}"><i>${ic(pl?'plane':'train',14,2.2)}</i><button${its[0]?` data-item="${its[0].id}"`:''}><span>${esc(nm)}</span>${L.v!=null?`<b>${(L.est?'≈ ':'')+fmtN(L.v)}</b>`:'<b class="np">no price yet</b>'}</button></div>`}
function sheetDays(C){const n=C.n;let b='<div class="shd">',d=1;
  while(d<=n){const c=cityOnDay(d);let e=d;while(e<n&&cityOnDay(e+1)===c)e++;
    if(c&&c.id==='home'&&!T.items.some(i=>dayOfItem(i)>=d&&dayOfItem(i)<=e&&inPlan(i))){d=e+1;continue}
    b+=`<section class="shct" style="--c:${c?c.color:'var(--line-strong)'}">`;
    if(c&&!c.open){const L=legInto(c);if(!(L.items&&L.items.length))b+=shHop(c);
      if(!c.travel){const P=cityParts(c);b+=shBand(c,P.stays+P.food+P.todo+P.metro,`data-act="citycard" data-id="${c.id}" data-d="${d}"`)}}
    const busy=x=>lkDayItems(x).length||daySugs(x).length;let k=d;while(k<=e){if(busy(k)||c&&!c.open&&!c.travel&&k===e){b+=lkDay(k,C.D[k]);k++}else{let z=k;while(z<e&&!busy(z+1))z++;b+=lkOpen(k,z,c);k=z+1}}
    b+='</section>';d=e+1}
  return b+'</div>'+lkNoDate(C)}
function sheetFiltered(){let its=T.items;
  if(UI.sf==='un')its=its.filter(i=>inPlan(i)&&(i.price==null||i.price===''));if(UI.sf==='bk')its=its.filter(i=>inPlan(i)&&(i.kind==='train'||i.kind==='flight'||i.kind==='stay')&&!['booked','paid'].includes(i.status));
  const dk=i=>(dayOfItem(i)||999)*H1+(toMin(i.t)??H1);its=its.slice().sort((a,b)=>dk(a)-dk(b));
  return (UI.sf==='un'?gFillRow(its):'')+(its.length?its.map(i=>itemRow(i,1)).join(''):`<div class="empty">${ic('search',22)}<b>Nothing left here</b></div>`)}
const SPL=[['moves','Flights and trains',KIND.flight.v,'plane'],['todo','Things to do',KIND.place.v,'sight'],['stays','Stays',KIND.stay.v,'bed'],['food','Food',KIND.food.v,'food'],['metro','Metro',KIND.ride.v,'metro']];
const SPLC=Object.fromEntries(SPL.map(([k,,c])=>[k,c]));
function cityFood(c){if(c.travel||!c.nights)return 0;const base=c.nights*foodRate();
  return base+foodCityOver(c)}
function cityParts(c){const S=stayEach(c),todo=T.items.filter(i=>i.city===c.id&&inPlan(i)&&!isMove(i)&&i.kind!=='stay'&&i.kind!=='food').reduce((a,i)=>a+(eachCost(i)||0),0);
  return {stays:S.v,stayEst:S.est,food:cityFood(c),todo,metro:typeof metroCityEach==='function'?metroCityEach(c):0}}
function splBar(parts,whole){return `<span class="splbar">${SPL.filter(([k])=>parts[k]).map(([k,n,col])=>`<i style="width:${clamp(parts[k]/whole*100,0,100)}%;background:${col}" title="${n} · ${fmtN(parts[k])}"></i>`).join('')}</span>`}
// Place: the route down the line, a stretch per city with its photo, its total and a bar of what it is made of, all on one scale;
// between two of them the flight or train. A city opens into its days.
function sheetPlace(){const st=cityStarts(),te=tripEach();if(!GD)gdLoad();
  const parts=tripParts(te),sum=c=>{const P=cityParts(c);return P.stays+P.food+P.todo+P.metro},mx=Math.max(1,...T.cities.filter(c=>!c.travel&&!c.open).map(sum));
  let h=`<div class="splkey">${SPL.filter(([k])=>parts[k]).map(([k,n,col])=>`<span><i style="background:${col}"></i>${n}<b>${fmtK(parts[k])}</b></span>`).join('')}</div><div class="shd">`;
  for(const c of T.cities){const s=st[c.id],L=legInto(c),fk='c:'+c.id;
    if(c.travel&&!c.open){h+=shHop(c);continue}
    if(c.open){h+=`<section class="shct open" style="--c:var(--line-strong)">${lkOpen(s,s+Math.max(0,c.nights-1),c)}</section>`;continue}
    h+=shHop(c);
    const P=cityParts(c),tot=sum(c),its=T.items.filter(i=>i.city===c.id),on=!!UI.fold[fk];
    h+=`<section class="shct" style="--c:${c.color};--k:${Math.max(1,c.nights)}" data-sd="${s}" data-sd2="${s+Math.max(0,c.nights-1)}"><i class="shrl"></i><div class="shcd${on?' on':''}">${shBand(c,tot,`data-act="fold" data-k="${fk}" aria-expanded="${on}"`)}
      ${tot?`<div class="shcb" data-act="fold" data-k="${fk}" aria-expanded="${!!on}" aria-label="What ${esc(c.name)} is made of"><span style="width:${(tot/mx*100).toFixed(1)}%">${splBar(P,tot)}</span>${ic(on?'down':'chev',14,2.4)}</div>`:''}</div>`;
    if(UI.fold[fk]){const S=stayEach(c);h+='<div class="spldays">';
      const GI=!c.travel&&typeof getIn==='function'?getIn():null;
      if(GI&&GI.c===c){const dn=GI.done;h+=srow(2,{name:'From '+GI.ap,sub:dn?esc(dn.title.split(' · ')[0])+' · '+esc(fmtDay(GI.day,{weekday:'short',day:'numeric'}))+' '+dn.t+' · estimate':'not planned yet · you land '+GI.land,icn:dn&&dn.giMode==='didi'?'taxi':'train',each:dn?fmtN(eachCost(dn)):'',bar:'<span class="tbcol"><button class="chip tbchip" data-act="panel" data-p="getin">'+(dn?'Change':'Choose')+'</button></span>'});
        const S=stayEach(c);h+=srow(2,{name:c.nights+' night'+(c.nights===1?'':'s'),sub:S.est?'typical price · '+fmtN(stayRateOf(c))+' a night each':'chosen stay',icn:'bed',each:fmtN(S.v),bar:S.est?`<span class="tbcol"><button class="chip tbchip" data-act="panel" data-p="stay" data-arg="${c.id}">Compare stays</button></span>`:'<span></span>'});
        if(P.food)h+=srow(2,{name:'Food',sub:foodSub(c),icn:'food',each:fmtN(P.food),bar:'<span class="tbcol"><button class="chip tbchip" data-act="sv" data-v="K">Change</button></span>'})}
      else if(!c.travel){h+=srow(2,{name:'Getting there',sub:esc(L.label||'')+(L.est?' · estimate':''),icn:L.mode==='flight'?'plane':'train',each:L.v!=null?fmtN(L.v):null,bar:L.est?'<span class="st" style="background:var(--bg-muted);color:var(--muted)">Estimate</span>':'<span></span>'});
        h+=srow(2,{name:c.nights+' night'+(c.nights===1?'':'s'),sub:S.est?'typical price · '+fmtN(stayRateOf(c))+' a night each':'chosen stay',icn:'bed',each:fmtN(S.v),bar:S.est?`<span class="tbcol"><button class="chip tbchip" data-act="panel" data-p="stay" data-arg="${c.id}">Compare stays</button></span>`:'<span></span>'});
        if(P.food)h+=srow(2,{name:'Food',sub:foodSub(c),icn:'food',each:fmtN(P.food),bar:'<span class="tbcol"><button class="chip tbchip" data-act="sv" data-v="K">Change</button></span>'})}
      for(let d=0;d<=c.nights;d++){if(c.travel&&d>1)break;const di=its.filter(i=>i.dOff===d);if(!di.length&&d===c.nights&&!c.travel)continue;const dk='d:'+(s+d);
        const mx=dayMetro(s+d),dt=dayItemsCost(di,s+d)+mx.reduce((a,x)=>a+(x.cop||0),0);const db=c.budget&&c.nights?c.budget/Math.max(c.nights,1):null;
        h+=srow(2,{name:fmtDay(s+d),sub:di.length?di.length+' item'+(di.length>1?'s':'')+' · '+di.filter(i=>i.price!=null).length+' priced':'nothing yet',fold:di.length?dk:null,bar:db?tbar(dt/db*100,fmtK(db),dt>db):'<span></span>',each:dt?fmtN(dt):''});
        if(UI.fold[dk]){di.sort((a,b)=>(toMin(a.t)??9999)-(toMin(b.t)??9999)).forEach(i=>h+=itemRow(i));mx.forEach(x=>{const r=metroRow(x);h+=srow(3,{name:r.name,sub:esc(r.sub),icn:'metro',each:r.each==null?'':fmtN(r.each)})})}}
      const nd=its.filter(i=>i.dOff==null);if(nd.length){const nk='n:'+c.id;h+=srow(2,{name:'No date yet',sub:ndSub(nd),fold:nk,each:ndEach(nd)});if(UI.fold[nk])nd.forEach(i=>h+=itemRow(i))}
      h+='</div>'}
    h+='</section>'}
  h+='</div>';
  const loose=T.items.filter(i=>!i.city||!cityById(i.city));if(loose.length){h+=srow(1,{name:'No place · trip-wide',sub:loose.length+' items',dot:'#9ca3af',fold:'loose',each:null});if(UI.fold.loose)loose.forEach(i=>h+=itemRow(i,2))}
  return h}
// Stays, city by city: the hotel chosen for each city first (or "no hotel chosen" and the typical price it counts), then the other
// options. Every row says its nights, a night for one person and the whole stay for one person, and who proposed it.
function stayGroupSub(){const cs=T.cities.filter(c=>realCity(c)&&c.nights>0),ch=cs.filter(c=>stayEach(c).est===false).length;return ch+' of '+cs.length+' cities chosen'}
function stayRows(){let h='';const st=cityStarts();
  for(const c of T.cities){if(!realCity(c)||!c.nights)continue;const hn=hotelNights(c),ln=lastNightOut(c),tn=c.nights-hn-(ln?1:0),s=st[c.id],S=stayEach(c),its=T.items.filter(i=>i.kind==='stay'&&i.city===c.id);
    const ch=its.find(i=>i.grp?isChosen(i):i.status!=='idea'),opts=its.filter(i=>i!==ch);
    const when=fmtDay(s,{day:'numeric',month:'short'})+' – '+fmtDay(s+hn,{day:'numeric',month:'short'})+' · '+hn+' night'+(hn===1?'':'s')+(tn?' (+'+tn+' on the train)':'')+(ln?' · last night not booked, you leave before dawn':'');
    h+=srow(2,{name:cName(c),sub:esc(when),dot:c.color,dicn:'bed',each:!S.est&&!S.v?'<span class="np">no price yet</span>':fmtN(S.v)+(S.est?' <small class="np">typical</small>':''),bar:`<span class="tbcol"><button class="chip tbchip" data-act="panel" data-p="stay" data-arg="${c.id}">${its.length?'Compare '+its.length:'Add a stay'}</button></span>`});
    const row=(i,on)=>{const F=stayFig(i),stars=stayStars(i);
      const sub=[on?'<b class="stch">Chosen</b>':'Option',F.night!=null?fmtN(F.night)+' a night each':'no price yet',stars,'by '+esc(pname(i.by))].filter(Boolean).join(' · ');
      return srow(3,{name:stayShort(i),sub,icn:'bed',item:i.id,cls:on?'stay on':'idea stay',each:F.each==null?null:fmtN(F.each),bar:on||!i.grp?'<span></span>':`<span class="tbcol"><button class="chip tbchip" data-act="choose" data-g="${i.grp}" data-a="${i.alt}">Choose</button></span>`})};
    if(ch)h+=row(ch,true);else h+=srow(3,{name:'No hotel chosen yet',sub:esc('counting a typical '+fmtN(stayRateOf(c))+' a night each'),icn:'bed',each:fmtN(S.v),cls:'idea'});
    opts.forEach(i=>h+=row(i,false))}
  return h}
// things without a day: the decided ones count (anytime in their city), ideas don't
function ndSub(nd){const k=nd.filter(anytime).length,n=nd.length-k;return [k?k+' decided, no day':'',n?n+' idea'+(n===1?'':'s'):''].filter(Boolean).join(' · ')}
function ndEach(nd){const v=nd.filter(anytime).reduce((a,i)=>a+(eachCost(i)||0),0);return v?fmtN(v):'<span class="np">not counted</span>'}
// a kind's rows: what is in the itinerary first, by day (these make the total), then the ideas without a day folded under one row that says they don't count
function kindRows(its,k){const on=its.filter(inPlan).sort((a,b)=>(dayOfItem(a)??999)-(dayOfItem(b)??999)||(toMin(a.t)??9999)-(toMin(b.t)??9999)),off=its.filter(i=>!inPlan(i)),kx=k+':x';
  let h=on.map(i=>itemRow(i,2,true)).join('');
  if(off.length){h+=srow(2,{name:'Not in the itinerary',sub:off.length+' idea'+(off.length===1?'':'s')+' without a day · not in the total',icn:'idea',fold:kx,each:'<span class="np">not counted</span>',cls:'idea'});
    if(UI.fold[kx])h+=off.map(i=>{const r=itemRow(i,3);return r.replace('class="tr l3 ','class="tr l3 idea ')}).join('')}
  return h}
// Food opened: each city's allowance against its meals (what one day leaves over covers another day in the same city,
// so only a city's excess counts on top), then its days, and under a day the meals that count (planned, or ticked suggestions)
const dayMealItems=d=>T.items.filter(i=>(i.kind==='food'&&inPlan(i)&&sugDayOf(i)==null&&dayOfItem(i)===d)||(sugCounts(i)&&sugDayOf(i)===d)).sort((a,b)=>(toMin(a.t||a.sugT)??9999)-(toMin(b.t||b.sugT)??9999));
function foodRows(){let h='';const n=tripDays(),dd=c=>{const o=[];for(let d=1;d<=n;d++)if(cityOnDay(d)===c&&foodDayBudget(d))o.push(d);return o};
  const lr=(v,b)=>v>b?'<b class="fov">'+fmtN(v-b)+' over</b>':fmtN(b-v)+' left';
  for(const c of T.cities.filter(c=>realCity(c)&&c.nights)){const ds=dd(c),base=c.nights*foodRate(),meals=foodMeals(c),k='kf:'+c.id;
    h+=srow(2,{name:cName(c),sub:c.nights+' day'+(c.nights===1?'':'s')+' · allowance '+fmtN(base)+' · meals '+fmtN(meals)+' · '+lr(meals,base),dot:c.color,dicn:'food',fold:ds.length?k:null,each:fmtN(cityFood(c))});
    if(UI.fold[k])for(const d of ds){const m=foodDayMeals(d),b=foodDayBudget(d),its=dayMealItems(d),kd='kfd:'+d;
      h+=srow(3,{name:fmtDay(d,{weekday:'short',day:'numeric',month:'short'}),sub:its.length?its.length+' meal'+(its.length===1?'':'s')+' · '+fmtN(m)+' of '+fmtN(b)+' · '+lr(m,b):'no meals planned · '+fmtN(b)+' allowance',fold:its.length?kd:null,each:m?fmtN(m):'<span class="np">allowance</span>'});
      if(UI.fold[kd])h+=its.map(i=>{const sg=sugDayOf(i)!=null;return srow(4,{name:((i.t||i.sugT)?(i.t||i.sugT)+' ':'')+i.title,sub:sg?'suggestion · ticked':'planned meal',icn:'food',item:i.id,each:eachCost(i)==null?null:fmtN(eachCost(i))})}).join('')}}
  const other=T.items.filter(i=>i.kind==='food'&&inPlan(i)&&!realCity(foodItemCity(i)));
  if(other.length)h+=srow(2,{name:'Meals on travel days',sub:other.length+' · counted in full, no allowance those days',icn:'food',each:fmtN(other.reduce((a,i)=>a+(eachCost(i)||0),0))});
  return h}
const kindOf=n=>KIND[({Flights:'flight',Trains:'train',Stays:'stay',Food:'food',Metro:'ride','Getting around':'ride','Tickets and sights':'place','Shopping and own items':'shop','Ideas and other':'idea'})[n]]||KIND.other;
const kbar=(n,tot,all)=>{const K=kindOf(n),kb=(T.kindBudget||{})[n],p=all?tot/all*100:0;
  return kb?tbar(tot/kb*100,'of '+fmtK(kb),tot>kb,K.v):tbar(p,p<1&&tot?'under 1%':Math.round(p)+'%',false,K.v)};
// boxes as big as their numbers in a w × h field: laid in rows along its shorter side for as long as that makes them squarer
function mosaic(L,w,h){const tot=L.reduce((a,o)=>a+o.v,0),out=[];if(!tot)return out;let x=0,y=0,W=w,H=h;const q=L.map(o=>({...o,a:o.v/tot*w*h})).sort((a,b)=>b.a-a.a),sum=r=>r.reduce((a,o)=>a+o.a,0);
  const worst=(r,s)=>{const S=sum(r);return Math.max(...r.map(o=>Math.max(s*s*o.a/(S*S),S*S/(s*s*o.a))))};
  while(q.length){const s=Math.min(W,H),r=[q.shift()];while(q.length&&worst([...r,q[0]],s)<=worst(r,s))r.push(q.shift());
    const t=sum(r)/s;let p=0;for(const o of r){const l=o.a/t;out.push(W>=H?{...o,x,y:y+p,w:t,h:l}:{...o,x:x+p,y,w:l,h:t});p+=l}
    if(W>=H){x+=t;W-=t}else{y+=t;H-=t}}
  return out}
function shMosaic(L,all){const W=PH()?343:404,H=PH()?286:252,B=mosaic(L.filter(o=>o.v>=all*.02),W,H),on=L.find(o=>UI.fold['k:'+o.n]);
  return `<div class="shmo${on?' some':''}" style="aspect-ratio:${W}/${H}">${B.map(o=>{const z=o.w>=92&&o.h>=96?'l':o.w>=72&&o.h>=74?'m':'s';
    return `<button class="${z}${UI.fold['k:'+o.n]?' on':''}" style="left:${(o.x/W*100).toFixed(2)}%;top:${(o.y/H*100).toFixed(2)}%;width:${(o.w/W*100).toFixed(2)}%;height:${(o.h/H*100).toFixed(2)}%;--c:${o.col}" data-act="shkind" data-k="${esc(o.n)}" aria-expanded="${!!UI.fold['k:'+o.n]}" title="${esc(o.n)} · ${fmtN(o.v)}"><span>${ic(o.icn,z==='s'?15:19,2)}${z==='l'?`<em>${Math.round(o.v/all*100)}%</em>`:''}</span>${z==='s'?'':`<small>${esc(o.s||o.n)}</small><b>${fmtK(o.v)}</b>`}</button>`}).join('')}</div>`}
function sheetKind(){let h='';const te=tripEach(),MO=[];
  const fl=T.items.filter(i=>i.kind==='flight'&&inPlan(i)&&sharers(i).includes(ME)).reduce((a,i)=>a+(eachCost(i)||0),0);
  const groups=[['Flights','plane',fl,i=>i.kind==='flight'],['Trains','train',Math.max(0,te.moves+te.est-fl)+T.items.filter(i=>i.trip&&i.kind==='train'&&inPlan(i)&&sharers(i).includes(ME)).reduce((a,i)=>a+(eachCost(i)||0),0),i=>i.kind==='train'],['Stays','bed',te.stays,i=>i.kind==='stay'],['Getting around','taxi',null,i=>i.kind==='ride'],['Tickets and sights','sight',null,i=>['place','walk'].includes(i.kind)],['Shopping and own items','bag',null,i=>i.kind==='shop'],['Ideas and other','idea',null,i=>['idea','note','other','photo'].includes(i.kind)]];
  for(const [n,icn,fixed,f] of groups){const its=T.items.filter(f);const tot=fixed!=null?fixed:its.filter(i=>inPlan(i)&&sharers(i).includes(ME)).reduce((a,i)=>a+(eachCost(i)||0),0);const k='k:'+n;MO.push({n,icn,v:tot,col:kindOf(n).fg,s:n==='Tickets and sights'?'Tickets':''});
    h+=srow(1,{id:'kr-'+n.replace(/\W/g,''),name:n,sub:(n==='Stays'?stayGroupSub():(()=>{const on=its.filter(inPlan).length,off=its.length-on;return on+' planned'+(off?' · '+off+' idea'+(off===1?'':'s'):'')})()),icn,fold:its.length?k:null,each:tot?fmtN(tot):null,
      bar:`<button class="kbud" data-act="setkb" data-k="${n}" title="Set a budget for ${n.toLowerCase()}" aria-label="Set a budget for ${n.toLowerCase()}">${kbar(n,tot,te.total)}</button>`});
    if(UI.fold[k])h+=n==='Stays'?stayRows():kindRows(its,k)}
  {const all=[];for(let d=1;d<=tripDays();d++)for(const x of dayMetro(d))all.push([d,x]);
   const est=T.cities.map(c=>[c,metroCityEst(c)]).filter(x=>x[1]),ed=est.reduce((a,[c])=>a+metroEstDays(c),0);
   MO.push({n:'Metro',icn:'metro',v:te.metro,col:kindOf('Metro').fg});h+=srow(1,{id:'kr-Metro',name:'Metro',sub:all.length+' ride'+(all.length===1?'':'s')+(ed?' · '+ed+' day'+(ed>1?'s':'')+' estimated':''),icn:'metro',fold:all.length||est.length?'k:Metro':null,each:te.metro?fmtN(te.metro):null,bar:kbar('Metro',te.metro,te.total)});
   if(UI.fold['k:Metro']){all.forEach(([d,x])=>{const r=metroRow(x);h+=srow(2,{name:r.name,sub:esc(fmtDay(d,{weekday:'short',day:'numeric',month:'short'})+' · '+r.sub),icn:'metro',each:r.each==null?'':fmtN(r.each)})});
     est.forEach(([c,v])=>h+=srow(2,{name:'Metro · '+c.name,sub:esc(metroEstSub(c)),icn:'metro',each:fmtN(v)}))}}
  const f=T.food,{cn,jp}=foodDays();
  {let ov=foodOverAll();var fsub=(cn+jp)+' days'+(ov?' · '+fmtN(ov)+' over':f.mode==='day'?' · daily allowance':' · 3 meals a day')}
  MO.push({n:'Food',icn:'food',v:te.food,col:kindOf('Food').fg});h+=srow(1,{id:'kr-Food',name:'Food',sub:fsub,icn:'food',fold:'k:Food',each:fmtN(te.food),bar:kbar('Food',te.food,te.total)});
  if(UI.fold['k:Food'])h+=foodRows();
  h+=`<div class="foodbox"><div class="segs"><button class="${f.mode==='day'?'on':''}" data-act="food" data-m="day">Daily allowance</button><button class="${f.mode==='meal'?'on':''}" data-act="food" data-m="meal">Each meal</button></div>
  ${f.mode==='day'?`<div class="fdl"><span>Each person, each day · ${cn+jp} days in every city</span><input data-food="perDay" value="${fmtN(f.perDay)}"></div>`
  :`<div class="fdl"><span>Each person, each meal · ${cn+jp} days of 3 meals</span></div><div class="fdl"><span>Breakfast</span><input data-food="b" value="${fmtN(f.meals.b)}"></div><div class="fdl"><span>Lunch</span><input data-food="l" value="${fmtN(f.meals.l)}"></div><div class="fdl"><span>Dinner</span><input data-food="d" value="${fmtN(f.meals.d)}"></div>`}</div>`;
  return shMosaic(MO,te.total)+h}
// settle up: who paid, who owes
function balances(){const bal={};T.people.forEach(p=>bal[p.id]={paid:0,share:0});
  for(const i of T.items){if(!i.paidBy||!['paid','booked'].includes(i.status)&&!i.paidBy)continue;const tot=totalCost(i);if(tot==null)continue;const sh=sharers(i);
    if(bal[i.paidBy])bal[i.paidBy].paid+=tot;sh.forEach(w=>{if(bal[w])bal[w].share+=tot/sh.length})}
  (T.payments||[]).forEach(m=>{if(bal[m.from])bal[m.from].paid+=m.v;if(bal[m.to])bal[m.to].paid-=m.v});
  const net=T.people.map(p=>({id:p.id,v:bal[p.id].paid-bal[p.id].share,...bal[p.id]}));
  const deb=net.filter(x=>x.v<-1).map(x=>({...x})),cre=net.filter(x=>x.v>1).map(x=>({...x}));const moves=[];
  for(const d of deb){for(const c of cre){if(d.v>=-1)break;const m=Math.min(-d.v,c.v);if(m>1){moves.push({from:d.id,to:c.id,v:m});d.v+=m;c.v-=m}}}
  return {net,moves}}
// one person's bar, with a mark where their share or their budget ends
const shPer=(id,v,mark,cap,right,cls,col)=>`<div class="shpr">${av(id,36)}<div><b>${esc(pname(id))}</b><span class="shpb2"><i style="width:${(v/cap*100).toFixed(1)}%;background:${col}"></i>${mark!=null?`<s style="left:${(mark/cap*100).toFixed(1)}%"></s>`:''}</span></div><span class="shpv"><b>${fmtN(v)}</b><small class="${cls}">${right}</small></span></div>`;
const shBud=(id,v,b)=>shPer(id,v,b,Math.max(v,b)*1.02,fmtK(Math.abs(b-v))+(v>b?' over':' left'),v>b?'over':'under','var(--accent)');
function sheetPerson(){const {net,moves}=balances();let h=`<div class="pv"><div class="segs"><button class="${UI.pmode!=='mine'?'on':''}" data-act="pmode" data-m="pot">Shared pot</button><button class="${UI.pmode==='mine'?'on':''}" data-act="pmode" data-m="mine">Mine</button></div>`;
  if(UI.pmode==='mine'){const mine=T.items.filter(i=>inPlan(i)&&sharers(i).includes(ME));const own=mine.filter(i=>i.who&&i.who.length===1);const te=tripEach();
    h+=`<div class="sl">Planned · budget ${fmtN(T.budget)}</div>${shBud(ME,te.total,T.budget)}${myLimitRows()}
    <div class="sl">Only mine</div>${own.length?own.map(i=>itemRow(i,1)).join(''):'<div class="k">Nothing only for you yet. Open an item and untick the others under “Who”.</div>'}</div>`;return h}
  // what is owed is a ticket from one of you to another; then what each has paid against their share, and against the budget
  h+=moves.length?`<div class="tklist shtk">${moves.map(m=>`<div class="tkt on" style="--tk:var(--ink)"><div class="tkm"><span class="tke">${av(m.from,40)}<small>${esc(pname(m.from))}</small></span><span class="tkmid"><b>${fmtN(m.v)}</b><span class="tkl"><i></i><span>${ic('wallet',16,2)}</span><i></i></span></span><span class="tke r">${av(m.to,40)}<small>${esc(pname(m.to))}</small></span></div><div class="tkf"><span class="tks">${esc(pname(m.from))} pays ${esc(pname(m.to))}</span><button class="sec sm" data-act="mpaid" data-f="${m.from}" data-t="${m.to}" data-v="${Math.round(m.v)}">Mark as paid</button></div></div>`).join('')}</div>`:`<div class="shev">${ic('check',18,2.6)}Everyone is even</div>`;
  const pm=Math.max(1,...net.map(x=>Math.max(x.paid,x.share)))*1.02;
  if(net.some(x=>x.paid||x.share))h+=`<div class="sl">Paid so far · a share is ${fmtN(net[0].share)}</div>`+net.map(x=>shPer(x.id,Math.max(0,x.paid),x.share,pm,x.v>1?'gets back '+fmtK(x.v):x.v<-1?'owes '+fmtK(-x.v):'even',x.v>1?'under':x.v<-1?'over':'','var(--ink)')).join('');
  h+=`<div class="sl">Planned · budget ${fmtN(T.budget)} each</div>`+T.people.map(p=>shBud(p.id,tripEach(p.id).total,T.budget)).join('');
  return h+'</div>'}
// the spot at the top of the sheet that explains whatever you hover in the itinerary or on the map
function focusCard(){const i=UI.hover&&T.items.find(x=>x.id===UI.hover);if(!i)return '';const c=cityById(i.city);const e=eachCost(i),tot=totalCost(i);const K=KIND[i.kind]||KIND.other;
  const d=dayOfItem(i);
  let alt='';if(i.grp){alt=altsOf(i.grp).map(a=>`<span class="st" style="background:${a===T.choice[i.grp]?'var(--ink)':'var(--bg-muted)'};color:${a===T.choice[i.grp]?'var(--bg)':'var(--ink-3)'}">${a} · ${fmtN(altCost(i.grp,a))}</span>`).join(' ')}
  return `<div class="shfo"><div>${kc(i)}${stPill(i)}<b>${e==null?'—':fmtN(e)}</b><span class="k">each</span></div>
  <div class="k">${[i.price!=null&&i.cur!=='COP'?fmtN(i.price)+' '+i.cur+(i.per==='night'||i.per==='pnight'?perShort(i):''):'',tot!=null?fmtN(tot)+' for '+sharers(i).length:'',c?esc(c.name):'',d?'Day '+d+(i.t?' · '+i.t:''):'No date yet'].filter(Boolean).join(' · ')}</div>
  ${alt?`<div>${alt}</div>`:''}${c&&c.budget?`<div class="k">City budget ${fmtN(c.budget)}</div>`:''}</div>`}
function setHover(id){if(UI.hover===id)return;UI.hover=id;const f=$('#sfocus');if(f)f.innerHTML=focusCard();
  $$('.tr.hl').forEach(r=>r.classList.remove('hl'));if(id){const r=$(`.tr[data-hov="${id}"]`);if(r){r.classList.add('hl');r.scrollIntoView({block:'nearest'})}}}
Object.assign(ACT,{
  fold:t=>{const k=t.dataset.k;UI.fold[k]=!UI.fold[k];render()},
  // changing the view keeps the head as far up as it was
  sv:t=>{const b=$('#sbody'),y=b?Math.min(b.scrollTop,b.querySelector('.shh').offsetHeight):0;UI.sv=t.dataset.v;UI.sf=null;render();const n=$('#sbody');if(n)n.scrollTop=y},
  sf:t=>{UI.sf=UI.sf===t.dataset.f?null:t.dataset.f;render();const n=$('#sbody');if(n)n.scrollTop=0},
  // a day opens and closes where it stands: the map goes to it, and the row stays under the finger
  shday:t=>{const d=+t.dataset.d,y=t.getBoundingClientRect().top,o=shOpen(d);UI.fold['s:'+d]=o?0:1;if(o||cityOnDay(d)&&cityOnDay(d).open)render();else ACT.goday({dataset:{d},closest:()=>null});
    const b=$('#sbody'),r=b&&b.querySelector(`.lkdh[data-d="${d}"]`);if(r)b.scrollTop+=r.getBoundingClientRect().top-y;SH.d=0;shMark(d)},
  shkind:t=>{const k='k:'+t.dataset.k,on=!UI.fold[k];for(const x in UI.fold)if(/^k:[^:]+$/.test(x))delete UI.fold[x];if(on)UI.fold[k]=1;render();
    if(on)requestAnimationFrame(()=>{const b=$('#sbody'),r=document.getElementById('kr-'+t.dataset.k.replace(/\W/g,''));if(r)b.scrollTo({top:b.scrollTop+r.getBoundingClientRect().top-b.getBoundingClientRect().top-shStop()-56,behavior:'smooth'})})},
  pmode:t=>{UI.pmode=t.dataset.m;render()},
  food:t=>change(()=>T.food.mode=t.dataset.m),
  setdb:async()=>{const v=await ask({title:'Budget for a day',label:'Each person',money:1,value:fmtN(T.dayBudget||450000)});if(v)change(()=>T.dayBudget=parseAmt(v),{text:'set the daily budget'})},
  setkb:async t=>{const k=t.dataset.k,h=(T.kindBudget||{})[k];const v=await ask({title:'Budget for '+k.toLowerCase(),label:'Each person',money:1,value:h?fmtN(h):'',remove:h?'Remove':''});if(v==null)return;const n=v?parseAmt(v):0;change(()=>{T.kindBudget=T.kindBudget||{};if(typeof n==='number'&&n>0)T.kindBudget[k]=n;else delete T.kindBudget[k]},{text:'set a budget for '+k})},
  mpaid:t=>{const m={from:t.dataset.f,to:t.dataset.t,v:+t.dataset.v,at:Date.now()};change(()=>{T.payments=T.payments||[];T.payments.push(m)},{text:pname(m.from)+' paid '+pname(m.to)+' '+fmtN(m.v)})},
  setbud:async t=>{let c=cityById(t.dataset.id);const v=await ask({title:'Budget for '+c.name,label:'Each person',money:1,value:fmtN(c.budget||c.nights*400000),remove:c.budget?'Remove':''});c=cityById(t.dataset.id);if(v==null||!c)return;const n=v?parseAmt(v):null;change(()=>c.budget=typeof n==='number'?n:null,{text:'set a budget for '+c.name})},
  price:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i)return;const cell=t.closest('.lkpr')||t.closest('.tr').querySelector('.te');cell.innerHTML=`<input value="${i.price!=null?fmtN(i.price)+(i.cur!=='COP'?' '+i.cur:''):''}" placeholder="120 CNY">`;const inp=cell.querySelector('input');inp.focus();inp.select();
    const done=ok=>{if(ok){const p=parseAmt(inp.value);change(()=>{if(p==null){i.price=null}else if(typeof p==='object'){i.price=p.v;i.cur=p.cur}else i.price=p},{text:'priced '+i.title,ref:i.id})}else render()};
    inp.addEventListener('keydown',e=>{if(e.key==='Enter')done(true);if(e.key==='Escape')done(false)});inp.addEventListener('blur',()=>done(true));inp.addEventListener('click',e=>e.stopPropagation())},
});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.food;if(k){const v=parseAmt(e.target.value);if(typeof v!=='number')return;change(()=>{if(k in T.food.meals)T.food.meals[k]=v;else T.food[k]=v})}});
document.addEventListener('mouseover',e=>{const h=e.target.closest('[data-hov]');if(h&&h.closest('#itin,#ov,#city,.today'))setHover(h.dataset.hov)});
document.addEventListener('mouseout',e=>{const h=e.target.closest('[data-hov]');if(h&&h.closest('#itin,#ov')&&!h.contains(e.relatedTarget))setHover(null)});

// what one person's total is made of, for the bar under it and its key in Place
const tripParts=te=>({moves:te.moves+te.est,stays:te.stays,food:te.food,todo:te.other,metro:te.metro});
function lkDayItems(d){const k=i=>(i.dayShift||0)*1440+(toMin(i.kind==='stay'?checkInAt(i):i.t)??1439)-(isWalkHead(i)?.5:0);return T.items.filter(i=>dayOfItem(i)===d&&inPlan(i)).sort((a,b)=>k(a)-k(b))}
function lkAlts(d){const out=[];const gs=new Set(lkDayItems(d).filter(i=>i.grp).map(i=>i.grp));gs.forEach(g=>{const ch=T.items.find(i=>i.grp===g&&isChosen(i));T.items.filter(i=>i.grp===g&&!isChosen(i)&&dayOfItem(i)===d).forEach(i=>out.push([i,(eachCost(i)||0)-(eachCost(ch)||0)]))});return out}
// a stay's row carries the whole stay; what one night of it costs is in the day's own tile
function lkPrice(i){const e=eachCost(i),c=i.kind==='stay'&&cityById(i.city),n=c?hotelNights(c):0;if(n>1&&e)return `<span class="lkpr all" data-act="price" data-id="${i.id}">${fmtN(e)}<small>${n} nights</small></span>`;return `<span class="lkpr" data-act="price" data-id="${i.id}">${e==null?'<span class="np">add price</span>':e===0?'free':fmtN(e)}</span>`}
function lkNoDate(C){const nd=T.items.filter(i=>i.dOff==null&&!isMove(i)&&!(i.grp&&!isChosen(i)));if(!nd.length)return '';
  return `<section class="lknd"><div class="lkndh"><span class="wn">?</span><b>No date yet</b>${C&&C.loose>1?`<span>${fmtN(C.loose)}</span>`:''}</div><div class="wcards">${nd.map(i=>wcardHTML(i)).join('')}</div></section>`}
// a day: its number on the line, what it holds and what it costs one person; open, one row per thing and then the night's bed, the food and the metro
function lkDay(d,o){const its=lkDayItems(d),on=shOpen(d),c=cityOnDay(d),sg0=daySugs(d).length,np=its.filter(i=>i.price==null||i.price==='').length,nt=its.filter(i=>!isMove(i)&&i.kind!=='stay').length;
  const ths=its.filter(i=>!isMove(i)&&i.kind!=='stay').map(i=>i.photos&&i.photos[0]||THUMB[wkT(i.title)]).filter(Boolean).slice(0,3);
  const head=`<button class="lkdh" data-act="shday" data-d="${d}" aria-expanded="${on}"><i class="shst">${fmtDay(d,{day:'numeric'})}</i><span class="shdt"><b>${esc(fmtDay(d,{weekday:'long'}))}</b><small>${nt?nt+' thing'+(nt===1?'':'s'):sg0?sg0+' idea'+(sg0===1?'':'s'):'Day '+d}${np?` · <em>${np} to price</em>`:''}</small></span><span class="shth">${ths.map(p=>`<i style="background-image:url('${esc(String(p).replace(/\/\d+px-/,'/120px-'))}')"></i>`).join('')}</span><span class="shdv"><b>${o.all?fmtN(o.all):''}</b>${o.go&&o.v?`<small>${ic(o.mode==='train'?'train':'plane',11,2.3)}${fmtK(o.go)}</small>`:''}</span></button>`;
  if(!on)return `<div class="lkday${UI.day===d?' cur':''}" data-sd="${d}">${head}</div>`;
  const alts=lkAlts(d),mx=dayMetro(d),mto=new Map(mx.filter(x=>x.b.hm!=='b').map(x=>[x.b.id,x])),mEnd=mx.filter(x=>x.b.hm==='b');
  loadThumbs(its.filter(i=>!isMove(i)&&i.kind!=='stay'&&!(i.photos&&i.photos[0])).map(i=>wkT(i.title)));
  const row=i=>{const K=KIND[i.kind]||KIND.other,mv=isMove(i),sty=i.kind==='stay',nm=sty?'Check in · '+stayShort(i):mv&&i.fnos&&i.fnos.length?i.fnos.join(' · '):i.title,tt=sty?checkInAt(i):i.t,
      sub=mv?(i.fnos&&i.fnos.length?i.title:'')+(i.stops&&i.stops.length?' · via '+i.stops.map(x=>apCity(x.ap)).join(', '):''):(i.sub||K.n);
    const ph=!mv&&i.kind!=='stay'&&(i.photos&&i.photos[0]||THUMB[wkT(i.title)]);
    // a flight or train reads as in the day itinerary: its two ends with their times, joined by the dotted line
    if(mv&&i.from&&i.to)return `<div class="lkr lktk" data-item="${i.id}" data-hov="${i.id}"><span class="lktf" style="--tk:${K.fg}"><span class="tke"><b>${esc(i.from)}</b><small>${esc(i.t||'')}</small></span><span class="tkl"><i></i><span>${ic(K.icon,14,2.2)}</span><i></i></span><span class="tke r"><b>${esc(i.to)}</b><small>${dtArr(i)}</small></span></span><span class="lkrx"><small>${esc([i.fnos&&i.fnos.length?i.fnos.join(' · '):'',i.title].filter(Boolean).join(' · '))}${i.stops&&i.stops.length?' · via '+esc(i.stops.map(x=>apCity(x.ap)).join(', ')):''}</small></span>${lkPrice(i)}</div>`;
    // a walk heads its landmarks, which sit under it; a set time and a place seen only from outside carry a tag
    const wk=walkOf(i),head=isWalkHead(i),tg=(i.fixed?'<em class="tag fx">Fixed time</em>':'')+(i.view?'<em class="tag vw">From outside</em>':'')+(head?'<em class="tag wk">Walk · '+walkKids(i).length+' stop'+(walkKids(i).length===1?'':'s')+'</em>':'');
    return `<div class="lkr${wk?' lkwk':''}" data-item="${i.id}" data-hov="${i.id}">${ph?`<span class="lkph" style="background-image:url('${esc(String(ph).replace(/\/\d+px-/,'/120px-'))}')"></span>`:`<span class="ii" style="--k:${K.v}">${ic(K.icon,14)}</span>`}<span class="lkrx"><b>${esc(nm)}</b>${tt||sub||tg?`<small>${tt?`<i>${esc(tt)}${i.dayShift?'<sup>+'+i.dayShift+'</sup>':''}</i>`:''}${tg}${esc(sub)}</small>`:''}</span>${lkPrice(i)}</div>`};
  const mrow=x=>{const r=metroRow(x);return `<div class="lkr lkmx"><span class="ii" style="--k:${KIND.ride.v}">${ic('metro',14)}</span><span class="lkrx"><b>${esc(r.name)}</b><small>${esc(r.sub)}</small></span><span class="lkpr">${r.each==null?'<span class="np">no fare</span>':fmtN(r.each)}</span></div>`};
  // what the day costs without being a row of its own: the bed tonight, its food, the metro when it is a guess
  const S=c&&!c.travel&&!c.open?cityStay(c):null,tile=(k,icn,n,v,sub,at)=>`<button class="shtl" style="--k:${KIND[k].v}" ${at}><i>${ic(icn,14,2.1)}</i><span><small>${n}</small><b>${v}</b><small>${sub}</small></span></button>`,b=foodDayBudget(d);
  const tiles=[o.stays?tile('stay','bed',S?esc(stayShort(S)):'A bed',(o.est.stays?'≈ ':'')+fmtN(o.stays),o.est.stays?'typical, choose one':'tonight',o.est.stays||!S?`data-act="panel" data-p="stay" data-arg="${c.id}"`:`data-item="${S.id}"`):'',
    o.food?tile('food','food','Food',(o.est.food?'≈ ':'')+fmtN(o.food),o.meals?`${fmtK(o.meals)} in meals`:'the day’s allowance',`data-act="sv" data-v="K" title="${c&&c.nights&&realCity(c)?esc(foodSub(c)):'Change it under Kind'}"`):'',
    o.est.metro?tile('ride','metro','Metro','≈ '+fmtN(o.metro),'a guess',`data-act="sv" data-v="K"`):''].join('');
  return `<div class="lkday on${UI.day===d?' cur':''}" data-sd="${d}">${head}<div class="shrs">
    ${(()=>{const sg=daySugs(d),key=x=>(x.dayShift||0)*1440+(toMin(x.t)??1439),sk=x=>toMin(x.sugT)??1439;
      const srow=i=>{const K=KIND[i.kind]||KIND.other,e=eachCost(i),on=sugCounts(i),fd=i.kind==='food';
        return `<div class="lkr lksg${on?' on':''}" data-item="${i.id}" data-hov="${i.id}"><span class="ii" style="--k:${K.v}">${ic(K.icon,14)}</span><span class="lkrx"><b>${esc(i.title)}</b><small>${i.sugT?`<i>${esc(i.sugT)}</i>`:''}Suggestion${i.grp?' · option '+esc(i.alt||'')+' of '+groupItems(i.grp).length:''}${fd?(on?' · counts in the food budget':' · not counted'):''}${i.sub?' · '+esc(i.sub):''}</small></span><span class="lkpr">${e?(on?'':'≈ ')+fmtN(e):''}</span><span class="lksgx">${fd?`<button class="lksgc${on?' on':''}" role="checkbox" aria-checked="${on}" data-act="sugon" data-id="${i.id}" aria-label="Count it in the food budget" title="${on?'Counts in the food budget · untick to leave it out':'Not counted · tick to count it in the food budget'}"><i>${on?ic('check',11,3):''}</i></button>`:''}<button class="chip lksga" data-act="sugadd" data-id="${i.id}">Add</button></span></div>`};
      // each suggestion sits among the day's plans at its time, before anything planned at the same minute or later
      let out='',k=0;// the ride into a walk sits above the walk, not between the walk and its first landmark
      const fk=new Map(its.filter(isWalkHead).map(w=>{const f=walkKids(w)[0];return [w.id,f&&f.id]})),skip=new Set(fk.values());
      its.forEach(i=>{while(k<sg.length&&sk(sg[k])<key(i)){out+=srow(sg[k]);k++}const mk=fk.has(i.id)?fk.get(i.id):skip.has(i.id)?null:i.id;out+=(mk&&mto.has(mk)?mrow(mto.get(mk)):'')+row(i)});
      while(k<sg.length){out+=srow(sg[k]);k++}return out+mEnd.map(mrow).join('')})()}
    ${alts.map(([i,dl])=>`<div class="lkopt" data-act="choose" data-g="${i.grp}" data-a="${i.alt}"><span class="wol">${i.alt}</span><span class="lkt">${esc(i.kind==='stay'?'Other stay · '+stayShort(i):i.sub||i.title)}</span><em style="color:${dl<0?'var(--ok-ink)':'var(--muted)'}">${dl?(dl>0?'+':'−')+fmtN(Math.abs(dl)):''}</em></div>`).join('')}${tiles?`<div class="shts">${tiles}</div>`:''}</div></div>`}
function lkOpen(d,e,c){const cnt=e-d+1,open=c&&c.open;
  return `<button class="lkfree2${UI.day>=d&&UI.day<=e?' cur':''}" data-sd="${d}" data-sd2="${e}" data-act="${open?'cityday':'goday'}" data-d="${d}"><span><b>${esc(cnt>1?fmtSpan(d,e):fmtDay(d,{weekday:'short',day:'numeric',month:'short'}))}</b><small>${open?'No city yet':'Nothing planned yet'}</small></span>${ic('plus',14,2.6)}</button>`}
// a city's typical stay price and its food allowance are in the total, so they are shown under the city, one tap from changing them
function foodSub(c){const f=T.food,base=c.nights*foodRate(),ov=Math.max(0,cityFood(c)-base);
  return (f.mode==='day'?fmtN(f.perDay)+' a day each':'breakfast, lunch and dinner each')+' · planned meals come out of it'+(ov?' · '+fmtN(ov)+' over it':'')+' · estimate'}
// a day picked anywhere else opens in the sheet too, and the sheet goes to it
{const g=ACT.goday;ACT.goday=t=>{const d=+t.dataset.d;if(UI.sheet&&UI.fold['s:'+d]===0)delete UI.fold['s:'+d];g(t);if(!UI.sheet||UI.sv!=='T'||UI.sf||t.closest&&!t.closest('#line,#itin'))return;setTimeout(()=>shTo(d,true),40)}}

// a suggestion goes onto its day at its time, and from then on counts like any planned meal
Object.assign(ACT,{sugon:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i)return;const was=sugCounts(i),ti=i.title;
  change(()=>{i.sugOn=!was},{text:(was?'left out of the food budget: ':'counted in the food budget: ')+ti,ref:i.id});render()},sugadd:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i||i.sugDOff==null)return;const ti=i.title;
  change(()=>{i.dOff=+i.sugDOff;if(i.sugT&&!i.t)i.t=i.sugT;i.status='chosen';if(i.grp)T.choice[i.grp]=i.alt},{text:'added '+ti+' to its day'});render();toast(ti+' is on the day now')}});
