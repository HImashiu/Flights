// ---------- trip sheet ----------
const fmtK=n=>n>=1e6?(n/1e6).toFixed(1).replace(/\.0$/,'')+'M':Math.round(n/1e3)+'K';
// The sheet, top to bottom: what the trip costs each of you against the budget, a bar for every day, and under them the same money
// by day, by place, by kind or by person. The bars stay at the top as you scroll: they are the way around the list.
function renderSheet(){const v=UI.sv==='P'||UI.sv==='K'||UI.sv==='U'?UI.sv:'T';
  const tabs=[['T','Day'],['P','Place'],['K','Kind'],['U','Person']].map(([k,n])=>`<button class="${v===k?'on':''}" data-act="sv" data-v="${k}">${n}</button>`).join('');
  const C=SH.C=dayCosts(),pg=shPage();SH.K=shKd(C);
  return `<button class="grab" data-act="sheet" aria-label="Fold the trip sheet away">${ic('chev',12,2.6)}</button><div class="inner lk"><div class="lkbody" id="sbody">${shHead(C)}<div class="shs">${pg?shPgHead(C):`<div class="segs">${tabs}</div>`}</div>
<div class="shv" data-v="${pg||v}">${UI.sf?sheetLeft(UI.sf):pg?sheetKd(C):v==='P'?sheetPlace(C):v==='K'?sheetKind(C):v==='U'?sheetPerson():sheetDays(C)}</div></div><div id="sfocus">${focusCard()}</div></div>`}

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
const SH={C:null,K:null,d:0,y:0};
// what stays in sight at the top as the list scrolls: the bars, and the tabs or the head of the open page
const shStop=()=>$$('#sbody>.shc,#sbody>.shs').reduce((a,e)=>a+e.offsetHeight,0);
function shHead(C){const te=C.te,bud=T.budget,over=te.total-bud,W=Math.max(te.total,bud),P=tripParts(te),plan=T.items.filter(inPlan),un=plan.filter(i=>i.price==null||i.price==='').length,bk=plan.filter(i=>(i.kind==='train'||i.kind==='flight'||i.kind==='stay')&&!['booked','paid'].includes(i.status)).length;
  let gx=0;const gs=SPL.filter(([k])=>P[k]).map(g=>{const o=[...g,gx];gx+=P[g[0]]/W;return o});
  const pill=(f,n,t)=>n?`<button class="lkp${UI.sf===f?' on':''}" data-act="sf" data-f="${f}" aria-pressed="${UI.sf===f}">${n} ${t}${ic(UI.sf===f?'x':'chev',11,2.6)}</button>`:'';
  return `<header class="shh"><div class="shn"><b>${fmtN(te.total)}</b><small>COP<br>each</small><button class="ib" data-act="xlsx" aria-label="Download the prices as Excel" title="Download the prices as Excel">${ic('download',17,2.1)}</button><button class="ib" data-act="menu" aria-label="Add">${ic('plus',18,2.4)}</button></div>
    <div class="shg"><div class="shgb">${gs.map(([k,n,col,icn,x])=>`<button class="${over>0&&bud/W>x&&bud/W<x+.09?'r':''}" style="flex-grow:${P[k]};background:${col}" data-act="${k==='moves'?'sv':'shkind'}" data-v="K" data-k="${{todo:'Tickets and sights',stays:'Stays',food:'Food',metro:'Metro'}[k]||''}" title="${n} · ${fmtN(P[k])}" aria-label="${n}, ${fmtN(P[k])}">${P[k]/W>.07?ic(icn,15,2.1):''}</button>`).join('')}${over<0?`<span style="flex-grow:${-over}"></span>`:''}</div>${over>0?`<i class="shgt" style="left:${(bud/W*100).toFixed(2)}%"><small>${fmtK(bud)}</small></i>`:''}</div>
    <div class="shl"><span class="shov${over>0?' over':''}"><b>${fmtK(Math.abs(over))}</b> ${over>0?'over':'left of '+fmtK(bud)}</span><span class="lkpills">${pill('un',un,'to price')}${pill('bk',bk,'to book')}</span></div></header>${shBars(C)}`}
function shBars(C){const K=SH.K,b=T.dayBudget||450000,mx=Math.max(b*1.08,...C.D.slice(1).map(o=>o.v)),sp=lineSpans();
  // with a kind open the bars are its own: what it costs each day, on its own scale
  const bar=K?o=>`<i class="shb" data-d="${o.d}" style="left:${(o.d-1)/C.n*100}%">${K.D[o.d]>0?`<u style="height:${Math.max(3,K.D[o.d]/K.mx*100).toFixed(2)}%;background:${K.col}"></u>`:'<u class="z"></u>'}</i>`:o=>`<i class="shb" data-d="${o.d}" data-c="${o.c?o.c.id:''}" style="left:${(o.d-1)/C.n*100}%">${o.go?`<em>${ic(o.mode==='train'?'train':'plane',10,2.4)}</em>`:''}${['todo','stays','food','metro'].filter(k=>o[k]>0).map(k=>`<u data-k="${k}" style="height:${(o[k]/mx*100).toFixed(2)}%;background:${SPLC[k]}"></u>`).join('')}</i>`;
  return `<div class="shc" style="--n:${C.n}"><div class="shr"><span id="shr">${shRead(UI.day)}</span>${K?`<span>up to ${fmtK(K.mx)} a day</span>`:`<button data-act="setdb" title="Change what a day may cost, without flights and trains">${fmtK(b)} a day</button>`}</div>
    <div class="shp" id="shp" role="slider" tabindex="0" aria-label="Day of the trip" aria-valuemin="1" aria-valuemax="${C.n}" aria-valuenow="${UI.day}" aria-valuetext="${esc(shSay(UI.day))}"><div class="shpb">${K?'':`<s style="bottom:${(b/mx*100).toFixed(2)}%"></s>`}${C.D.slice(1).map(bar).join('')}</div>
    <div class="shpl">${sp.map(({c,a,k})=>`<i style="left:${(a-1)/C.n*100}%;width:${k/C.n*100}%;--c:${c.color}"></i>`).join('')}<b id="shm" style="left:${(UI.day-.5)/C.n*100}%">${fmtDay(UI.day,{day:'numeric'})}</b></div></div></div>`}
const shSay=d=>{const o=SH.C.D[d];return SH.K&&o?`${fmtDay(d)}, ${fmtN(SH.K.D[d])||'nothing'} each on ${SH.K.n.toLowerCase()}`:o?`${fmtDay(d)}, ${fmtN(o.v)} each${o.go?` and ${fmtN(o.go)} for the ${o.mode==='train'?'train':'flight'}`:''}`:''};
const shRead=d=>{const o=SH.C.D[d];return SH.K&&o?`${esc(fmtDay(d))}<b>${fmtN(SH.K.D[d])||'0'}</b>`:o?`${esc(fmtDay(d))}${o.v||!o.go?`<b>${fmtN(o.v)}</b>`:''}${o.go?`<em>${ic(o.mode==='train'?'train':'plane',12,2.2)}${fmtN(o.go)}</em>`:''}`:''};
// put the marker on a day without drawing the sheet again
function shMark(d){const m=$('#shm');if(!m||!SH.C||!SH.C.D[d]||SH.d===d)return;SH.d=d;m.style.left=(d-.5)/SH.C.n*100+'%';m.textContent=fmtDay(d,{day:'numeric'});$('#shr').innerHTML=shRead(d);const p=$('#shp');p.setAttribute('aria-valuenow',d);p.setAttribute('aria-valuetext',shSay(d))}
// the day under the head as the list scrolls
document.addEventListener('scroll',e=>{const b=e.target;if(b.id!=='sbody'||SH.drag||SH.raf)return;SH.raf=requestAnimationFrame(()=>{SH.raf=0;const y=b.getBoundingClientRect().top+shStop()+16;let on=null;for(const r of b.querySelectorAll('[data-sd]')){if(r.getBoundingClientRect().top>y)break;on=r}if(on&&b.scrollTop>8)shMark(+on.dataset.sd)})},true);
function shTo(d,smooth){const b=$('#sbody');if(!b)return;const L=[...b.querySelectorAll('[data-sd]')],r=L.find(x=>+x.dataset.sd<=d&&d<=+(x.dataset.sd2||x.dataset.sd))||L.filter(x=>+x.dataset.sd<=d).pop();if(!r)return;
  b.scrollTo({top:b.scrollTop+r.getBoundingClientRect().top-b.getBoundingClientRect().top-shStop()-4,behavior:smooth?'smooth':'auto'})}
// a finger along the bars: the list follows it; letting go opens that day, or stays on it in the list of an open page
{const at=x=>{const r=$('#shp').getBoundingClientRect();return clamp(Math.floor((x-r.left)/r.width*SH.C.n)+1,1,SH.C.n)};
  const byDay=()=>shPage()?shSo('k')==='day':UI.sv==='P'||UI.sv==='T'?shSo(UI.sv==='P'?'p':'t')==='day':false;
  const go=d=>{shMark(d);if(byDay())shTo(d)};
  const open=d=>{if(shPage()){if(!byDay()){UI.so={...UI.so,k:'day'};render()}SH.d=0;shMark(d);shTo(d,true);return}
    UI.sv='T';if(shSo('t')!=='day')UI.so={...UI.so,t:'day'};delete UI.fold['s:'+d];ACT.goday({dataset:{d},closest:()=>null});shTo(d)};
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
function sheetDays(C){const n=C.n,tb=`<div class="shtb">${shSort('t')}</div>`,s=shSo('t');
  if(s!=='day')return tb+`<div class="shd srt">${shOrder(C.D.filter(o=>o&&o.all),s,o=>o.all).map(o=>`<section class="shct" style="--c:${o.c?o.c.color:'var(--line-strong)'}">${lkDay(o.d,o,1)}</section>`).join('')}</div>`;
  let b=tb+'<div class="shd">',d=1;
  while(d<=n){const c=cityOnDay(d);let e=d;while(e<n&&cityOnDay(e+1)===c)e++;
    if(c&&c.id==='home'&&!T.items.some(i=>dayOfItem(i)>=d&&dayOfItem(i)<=e&&inPlan(i))){d=e+1;continue}
    b+=`<section class="shct" style="--c:${c?c.color:'var(--line-strong)'}">`;
    if(c&&!c.open){const L=legInto(c);if(!(L.items&&L.items.length))b+=shHop(c);
      if(!c.travel){const P=cityParts(c);b+=shBand(c,P.stays+P.food+P.todo+P.metro,`data-act="citycard" data-id="${c.id}" data-d="${d}"`)}}
    const busy=x=>lkDayItems(x).length||daySugs(x).length;let k=d;while(k<=e){if(busy(k)||c&&!c.open&&!c.travel&&k===e){b+=lkDay(k,C.D[k]);k++}else{let z=k;while(z<e&&!busy(z+1))z++;b+=lkOpen(k,z,c);k=z+1}}
    b+='</section>';d=e+1}
  return b+'</div>'+lkNoDate(C)}
const SPL=[['moves','Flights and trains',KIND.flight.v,'plane'],['todo','Things to do',KIND.place.v,'sight'],['stays','Stays',KIND.stay.v,'bed'],['food','Food',KIND.food.v,'food'],['metro','Metro',KIND.ride.v,'metro']];
const SPLC=Object.fromEntries(SPL.map(([k,,c])=>[k,c]));
function cityFood(c){if(c.travel||!c.nights)return 0;const base=c.nights*foodRate();
  return base+foodCityOver(c)}
function cityParts(c){const S=stayEach(c),todo=T.items.filter(i=>i.city===c.id&&inPlan(i)&&!isMove(i)&&i.kind!=='stay'&&i.kind!=='food').reduce((a,i)=>a+(eachCost(i)||0),0);
  return {stays:S.v,stayEst:S.est,food:cityFood(c),todo,metro:typeof metroCityEach==='function'?metroCityEach(c):0}}
function splBar(parts,whole){return `<span class="splbar">${SPL.filter(([k])=>parts[k]).map(([k,n,col])=>`<i style="width:${clamp(parts[k]/whole*100,0,100)}%;background:${col}" title="${n} · ${fmtN(parts[k])}"></i>`).join('')}</span>`}
// Place: the route down the line, a stretch per city with its photo, its total and a bar of what it is made of, all on one scale;
// between two of them the flight or train. A city opens into what it is made of and its days, the same ones as under Day. In any other
// order (by cost, by name) the cities stand on their own, without the way between them.
function sheetPlace(C){const st=cityStarts(),te=C.te,so=shSo('p');if(!GD)gdLoad();
  const parts=tripParts(te),sum=c=>{const P=cityParts(c);return P.stays+P.food+P.todo+P.metro},real=T.cities.filter(c=>!c.travel&&!c.open),mx=Math.max(1,...real.map(sum)),L=so==='day'?T.cities:shOrder(real.slice(),so,sum,cName);
  let h=`<div class="shtb">${shSort('p')}</div><div class="splkey">${SPL.filter(([k])=>parts[k]).map(([k,n,col])=>`<span><i style="background:${col}"></i>${n}<b>${fmtK(parts[k])}</b></span>`).join('')}</div><div class="shd${so==='day'?'':' srt'}">`;
  for(const c of L){const s=st[c.id],fk='c:'+c.id;
    if(c.travel&&!c.open){h+=shHop(c);continue}
    if(c.open){h+=`<section class="shct open" style="--c:var(--line-strong)">${lkOpen(s,s+Math.max(0,c.nights-1),c)}</section>`;continue}
    if(so==='day')h+=shHop(c);
    const P=cityParts(c),tot=sum(c),on=!!UI.fold[fk];
    h+=`<section class="shct" style="--c:${c.color};--k:${Math.max(1,c.nights)}" data-sd="${s}" data-sd2="${s+Math.max(0,c.nights-1)}"><i class="shrl"></i><div class="shcd${on?' on':''}">${shBand(c,tot,`data-act="fold" data-k="${fk}" aria-expanded="${on}"`)}
      ${tot?`<div class="shcb" data-act="fold" data-k="${fk}" aria-expanded="${!!on}" aria-label="What ${esc(c.name)} is made of"><span style="width:${(tot/mx*100).toFixed(1)}%">${splBar(P,tot)}</span>${ic(on?'down':'chev',14,2.4)}</div>`:''}</div>`;
    if(on){const S=cityStay(c),GI=typeof getIn==='function'?getIn():null,gi=GI&&GI.c===c?GI:null,sm=(k,icn,n,v,sub,at)=>shTile(k,icn,n,v,sub,at);
      h+=`<div class="shts">${gi?sm(gi.done&&gi.done.giMode==='didi'?'ride':'train',gi.done&&gi.done.giMode==='didi'?'taxi':'train','From '+esc(gi.ap),gi.done?fmtN(eachCost(gi.done)||0):'Choose',gi.done?'change it':'you land '+gi.land,'data-act="panel" data-p="getin"'):''}${sm('stay','bed',S?esc(stayShort(S)):c.nights+' night'+(c.nights===1?'':'s'),(P.stayEst?'≈ ':'')+fmtN(P.stays),S?c.nights+' night'+(c.nights===1?'':'s'):'typical, choose one',S&&!P.stayEst?`data-item="${S.id}"`:`data-act="panel" data-p="stay" data-arg="${c.id}"`)}${P.food?sm('food','food','Food',fmtN(P.food),'see the meals','data-act="shkind" data-k="Food"'):''}${P.metro?sm('ride','metro','Metro',fmtN(P.metro),'see the rides','data-act="shkind" data-k="Metro"'):''}</div><div class="shdys">`;
      for(let d=s;d<=s+c.nights;d++)if(cityOnDay(d)===c)h+=lkDay(d,C.D[d]);
      const nd=T.items.filter(i=>i.city===c.id&&i.dOff==null&&!i.grp&&!sugCounts(i));if(nd.length){const nk='n:'+c.id,o=!!UI.fold[nk];
        h+=`<div class="lkday${o?' on':''}"><button class="lkdh" data-act="fold" data-k="${nk}" aria-expanded="${o}"><i class="shst">?</i><span class="shdt"><b>No date yet</b><small>${esc(ndSub(nd))}</small></span>${o?'<span></span>':shStack(nd.map(shIt))}<span class="shdv"><b>${ndEach(nd)}</b></span>${ic(o?'down':'chev',14,2.4)}</button>${o?`<div class="shrs">${nd.map(i=>lkRow(i,{cur:1,flat:1,act:anytime(i)?null:'idea'})).join('')}</div>`:''}</div>`}
      h+='</div>'}
    h+='</section>'}
  h+='</div>';
  const loose=T.items.filter(i=>!i.city||!cityById(i.city));if(loose.length&&so==='day'){const o=!!UI.fold.loose;h+=`<div class="shl2"><button class="lkr shfr" data-act="fold" data-k="loose" aria-expanded="${o}">${shStack(loose.map(shIt))}<span class="lkrx"><b>No place yet</b><small>${loose.length} idea${loose.length===1?'':'s'}, not in the total</small></span>${ic(o?'down':'chev',14,2.4)}</button>${o?loose.map(i=>lkRow(i,{cur:1,flat:1,act:'idea'})).join(''):''}</div>`}
  return h}
// how many cities have their hotel chosen
function stayGroupSub(){const cs=T.cities.filter(c=>realCity(c)&&c.nights>0),ch=cs.filter(c=>stayEach(c).est===false).length;return ch+' of '+cs.length+' cities chosen'}
// things without a day: the decided ones count (anytime in their city), ideas don't
function ndSub(nd){const k=nd.filter(anytime).length,n=nd.length-k;return [k?k+' decided, no day':'',n?n+' idea'+(n===1?'':'s'):''].filter(Boolean).join(' · ')}
function ndEach(nd){const v=nd.filter(anytime).reduce((a,i)=>a+(eachCost(i)||0),0);return v?fmtN(v):''}
// boxes as big as their numbers in a w × h field: laid in rows along its shorter side for as long as that makes them squarer
function mosaic(L,w,h){const tot=L.reduce((a,o)=>a+o.v,0),out=[];if(!tot)return out;let x=0,y=0,W=w,H=h;const q=L.map(o=>({...o,a:o.v/tot*w*h})).sort((a,b)=>b.a-a.a),sum=r=>r.reduce((a,o)=>a+o.a,0);
  const worst=(r,s)=>{const S=sum(r);return Math.max(...r.map(o=>Math.max(s*s*o.a/(S*S),S*S/(s*s*o.a))))};
  while(q.length){const s=Math.min(W,H),r=[q.shift()];while(q.length&&worst([...r,q[0]],s)<=worst(r,s))r.push(q.shift());
    const t=sum(r)/s;let p=0;for(const o of r){const l=o.a/t;out.push(W>=H?{...o,x,y:y+p,w:t,h:l}:{...o,x:x+p,y,w:l,h:t});p+=l}
    if(W>=H){x+=t;W-=t}else{y+=t;H-=t}}
  return out}
function shMosaic(L,all){const W=PH()?343:404,H=PH()?286:252,B=mosaic(L.filter(o=>o.v>=all*.02),W,H);
  return `<div class="shmo" style="aspect-ratio:${W}/${H}">${B.map(o=>{const z=o.w>=92&&o.h>=96?'l':o.w>=72&&o.h>=74?'m':'s';
    return `<button class="${z}" style="left:${(o.x/W*100).toFixed(2)}%;top:${(o.y/H*100).toFixed(2)}%;width:${(o.w/W*100).toFixed(2)}%;height:${(o.h/H*100).toFixed(2)}%;--c:${o.col}" data-act="shkind" data-k="${esc(o.n)}" title="${esc(o.n)} · ${fmtN(o.v)}"><span>${ic(o.icn,z==='s'?15:19,2)}${z==='l'?`<em>${Math.round(o.v/all*100)}%</em>`:''}</span>${z==='s'?'':`<small>${esc(o.s||o.n)}</small><b>${fmtK(o.v)}</b>`}</button>`}).join('')}</div>`}
// settle up: who paid, who owes
// one person's bar, with a mark where their share or their budget ends
const shPer=(id,v,mark,cap,right,cls,col)=>`<div class="shpr">${av(id,36)}<div><b>${esc(pname(id))}</b><span class="shpb2"><i style="width:${(v/cap*100).toFixed(1)}%;background:${col}"></i>${mark!=null?`<s style="left:${(mark/cap*100).toFixed(1)}%"></s>`:''}</span></div><span class="shpv"><b>${fmtN(v)}</b><small class="${cls}">${right}</small></span></div>`;
const shBud=(id,v,b)=>shPer(id,v,b,Math.max(v,b)*1.02,fmtK(Math.abs(b-v))+(v>b?' over':' left'),v>b?'over':'under','var(--accent)');
function sheetPerson(){let h=`<div class="pv"><div class="segs"><button class="${UI.pmode!=='mine'?'on':''}" data-act="pmode" data-m="pot">All of you</button><button class="${UI.pmode==='mine'?'on':''}" data-act="pmode" data-m="mine">Mine</button></div>`;
  if(UI.pmode==='mine'){const mine=T.items.filter(i=>inPlan(i)&&sharers(i).includes(ME));const own=mine.filter(i=>i.who&&i.who.length===1);const te=tripEach();
    h+=`<div class="sl">Planned · budget ${fmtN(T.budget)}</div>${shBud(ME,te.total,T.budget)}${myLimitRows()}
    <div class="sl">Only mine</div>${own.length?`</div>${shList(shSorted(own.map(shIt)),{k:'mine',flat:true})}<div class="pv">`:'<div class="k">Nothing only for you yet. Open an item and untick the others under “Who”.</div>'}</div>`;return h}
  // who owes whom has its own tab: here, only where you stand
  const X=xpState(),H=xpHead(X).h[0],v=H?H[1]:0;
  h+=`<button class="shlink" data-act="gosplit"><span class="owi" style="--k:var(--ink)">${ic('split',18,2)}</span><b>${v>0?'You get back '+xpM(v,H[0]):v<0?'You owe '+xpM(v,H[0]):'You are even'}</b>${ic('chev',16,2.2)}</button>`;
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
  $$('.lkr.hl').forEach(r=>r.classList.remove('hl'));if(id){const r=$(`#sbody .lkr[data-hov="${id}"]`);if(r){r.classList.add('hl');if(UI.sv!=='T')r.scrollIntoView({block:'nearest'})}}}
Object.assign(ACT,{
  fold:t=>{const k=t.dataset.k;UI.fold[k]=!UI.fold[k];render()},
  // changing the view keeps the head as far up as it was
  sv:t=>{const b=$('#sbody'),y=b?Math.min(b.scrollTop,b.querySelector('.shh').offsetHeight):0;UI.sv=t.dataset.v;UI.sf=UI.kd=null;render();const n=$('#sbody');if(n)n.scrollTop=y},
  // a day opens and closes where it stands: the map goes to it, and the row stays under the finger
  shday:t=>{const d=+t.dataset.d,y=t.getBoundingClientRect().top,o=shOpen(d);UI.fold['s:'+d]=o?0:1;if(o||cityOnDay(d)&&cityOnDay(d).open)render();else ACT.goday({dataset:{d},closest:()=>null});
    const b=$('#sbody'),r=b&&b.querySelector(`.lkdh[data-d="${d}"]`);if(r)b.scrollTop+=r.getBoundingClientRect().top-y;SH.d=0;shMark(d)},
  pmode:t=>{UI.pmode=t.dataset.m;render()},
  food:t=>change(()=>T.food.mode=t.dataset.m),
  setdb:async()=>{const v=await ask({title:'Budget for a day',label:'Each person',money:1,value:fmtN(T.dayBudget||450000)});if(v)change(()=>T.dayBudget=parseAmt(v),{text:'set the daily budget'})},
  setkb:async t=>{const k=t.dataset.k,h=(T.kindBudget||{})[k];const v=await ask({title:'Budget for '+k.toLowerCase(),label:'Each person',money:1,value:h?fmtN(h):'',remove:h?'Remove':''});if(v==null)return;const n=v?parseAmt(v):0;change(()=>{T.kindBudget=T.kindBudget||{};if(typeof n==='number'&&n>0)T.kindBudget[k]=n;else delete T.kindBudget[k]},{text:'set a budget for '+k})},
  gosplit:()=>{if(PH()){UI.tab='split';mobileTab()}else{UI.view='split';UI.ex=0;UI.sheet=false;render()}},
  setbud:async t=>{let c=cityById(t.dataset.id);const v=await ask({title:'Budget for '+c.name,label:'Each person',money:1,value:fmtN(c.budget||c.nights*400000),remove:c.budget?'Remove':''});c=cityById(t.dataset.id);if(v==null||!c)return;const n=v?parseAmt(v):null;change(()=>c.budget=typeof n==='number'?n:null,{text:'set a budget for '+c.name})},
});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.food;if(k){const v=parseAmt(e.target.value);if(typeof v!=='number')return;change(()=>{if(k in T.food.meals)T.food.meals[k]=v;else T.food[k]=v})}});
document.addEventListener('mouseover',e=>{const h=e.target.closest('[data-hov]');if(h&&h.closest('#itin,#ov,#city,.today'))setHover(h.dataset.hov)});
document.addEventListener('mouseout',e=>{const h=e.target.closest('[data-hov]');if(h&&h.closest('#itin,#ov')&&!h.contains(e.relatedTarget))setHover(null)});

// what one person's total is made of, for the bar under it and its key in Place
const tripParts=te=>({moves:te.moves+te.est,stays:te.stays,food:te.food,todo:te.other,metro:te.metro});
function lkDayItems(d){const k=i=>(i.dayShift||0)*1440+(toMin(i.kind==='stay'?checkInAt(i):i.t)??1439)-(isWalkHead(i)?.5:0);return T.items.filter(i=>dayOfItem(i)===d&&inPlan(i)).sort((a,b)=>k(a)-k(b))}
function lkAlts(d){const out=[];const gs=new Set(lkDayItems(d).filter(i=>i.grp).map(i=>i.grp));gs.forEach(g=>{const ch=T.items.find(i=>i.grp===g&&isChosen(i));T.items.filter(i=>i.grp===g&&!isChosen(i)&&dayOfItem(i)===d).forEach(i=>out.push([i,(eachCost(i)||0)-(eachCost(ch)||0)]))});return out}
function lkNoDate(C){const nd=T.items.filter(i=>i.dOff==null&&!isMove(i)&&!(i.grp&&!isChosen(i)));if(!nd.length)return '';
  return `<section class="lknd"><div class="lkndh"><span class="wn">?</span><b>No date yet</b>${C&&C.loose>1?`<span>${fmtN(C.loose)}</span>`:''}</div><div class="wcards">${nd.map(i=>wcardHTML(i)).join('')}</div></section>`}
// a part of a day or of a city that is not a row of its own: the bed, the food, the metro
const shTile=(k,icn,n,v,sub,at)=>`<button class="shtl" style="--k:${KIND[k].v}" ${at}><i>${ic(icn,14,2.1)}</i><span><small>${n}</small><b>${v}</b><small>${sub}</small></span></button>`;
// a day: its number on the line, what it holds and what it costs one person; open, one row per thing and then the night's bed, the food and the metro
function lkDay(d,o,far){const its=lkDayItems(d),on=shOpen(d),c=cityOnDay(d),sg0=daySugs(d).length,np=its.filter(i=>i.price==null||i.price==='').length,nt=its.filter(i=>!isMove(i)&&i.kind!=='stay').length;
  const ths=its.filter(i=>!isMove(i)&&i.kind!=='stay').map(i=>i.photos&&i.photos[0]||THUMB[wkT(i.title)]).filter(Boolean).slice(0,3);
  const head=`<button class="lkdh" data-act="shday" data-d="${d}" aria-expanded="${on}"><i class="shst">${fmtDay(d,{day:'numeric'})}</i><span class="shdt"><b>${esc(fmtDay(d,{weekday:'long'}))}</b><small>${far?esc(fmtDay(d,{day:'numeric',month:'short'})+(c&&!c.open?' · '+(c.travel?cName(c):cityKey(c)):'')):nt?nt+' thing'+(nt===1?'':'s'):sg0?sg0+' idea'+(sg0===1?'':'s'):'Day '+d}${np&&!far?` · <em>${np} to price</em>`:''}</small></span><span class="shth">${ths.map(p=>`<i style="background-image:url('${esc(lkPic(p))}')"></i>`).join('')}</span><span class="shdv"><b>${o.all?fmtN(o.all):''}</b>${o.go&&o.v?`<small>${ic(o.mode==='train'?'train':'plane',11,2.3)}${fmtK(o.go)}</small>`:''}</span></button>`;
  if(!on)return `<div class="lkday${UI.day===d?' cur':''}" data-sd="${d}">${head}</div>`;
  const alts=lkAlts(d),mx=dayMetro(d),mto=new Map(mx.filter(x=>x.b.hm!=='b').map(x=>[x.b.id,x])),mEnd=mx.filter(x=>x.b.hm==='b');
  loadThumbs(its.filter(i=>!isMove(i)&&i.kind!=='stay'&&!(i.photos&&i.photos[0])).map(i=>wkT(i.title)));
  const mrow=x=>{const r=metroRow(x);return `<div class="lkr lkmx"><span class="ii" style="--k:${KIND.ride.v}">${ic('metro',14)}</span><span class="lkrx"><b>${esc(r.name)}</b><small>${esc(r.sub)}</small></span><span class="lkpr">${r.each==null?'<span class="np">no fare</span>':fmtN(r.each)}</span></div>`};
  // what the day costs without being a row of its own: the bed tonight, its food, the metro when it is a guess
  const S=c&&!c.travel&&!c.open?cityStay(c):null;
  const tiles=[o.stays?shTile('stay','bed',S?esc(stayShort(S)):'A bed',(o.est.stays?'≈ ':'')+fmtN(o.stays),o.est.stays?'typical, choose one':'tonight',o.est.stays||!S?`data-act="panel" data-p="stay" data-arg="${c.id}"`:`data-item="${S.id}"`):'',
    o.food?shTile('food','food','Food',(o.est.food?'≈ ':'')+fmtN(o.food),o.meals?`${fmtK(o.meals)} in meals`:'the day’s allowance',`data-act="shkind" data-k="Food" title="${c&&c.nights&&realCity(c)?esc(foodSub(c)):'Change it'}"`):'',
    o.est.metro?shTile('ride','metro','Metro','≈ '+fmtN(o.metro),'a guess',`data-act="shkind" data-k="Metro"`):''].join('');
  return `<div class="lkday on${UI.day===d?' cur':''}" data-sd="${d}">${head}<div class="shrs">
    ${(()=>{const sg=daySugs(d),key=x=>(x.dayShift||0)*1440+(toMin(x.t)??1439),sk=x=>toMin(x.sugT)??1439;
      const srow=i=>{const K=KIND[i.kind]||KIND.other,e=eachCost(i),on=sugCounts(i),fd=i.kind==='food';
        return `<div class="lkr lksg${on?' on':''}" data-item="${i.id}" data-hov="${i.id}"><span class="ii" style="--k:${K.v}">${ic(K.icon,14)}</span><span class="lkrx"><b>${esc(i.title)}</b><small>${i.sugT?`<i>${esc(i.sugT)}</i>`:''}Suggestion${i.grp?' · option '+esc(i.alt||'')+' of '+groupItems(i.grp).length:''}${fd?(on?' · counts in the food budget':' · not counted'):''}${i.sub?' · '+esc(i.sub):''}</small></span><span class="lkpr">${e?(on?'':'≈ ')+fmtN(e):''}</span><span class="lksgx">${fd?`<button class="lksgc${on?' on':''}" role="checkbox" aria-checked="${on}" data-act="sugon" data-id="${i.id}" aria-label="Count it in the food budget" title="${on?'Counts in the food budget · untick to leave it out':'Not counted · tick to count it in the food budget'}"><i>${on?ic('check',11,3):''}</i></button>`:''}<button class="chip lksga" data-act="sugadd" data-id="${i.id}">Add</button></span></div>`};
      // each suggestion sits among the day's plans at its time, before anything planned at the same minute or later
      let out='',k=0;// the ride into a walk sits above the walk, not between the walk and its first landmark
      const fk=new Map(its.filter(isWalkHead).map(w=>{const f=walkKids(w)[0];return [w.id,f&&f.id]})),skip=new Set(fk.values());
      its.forEach(i=>{while(k<sg.length&&sk(sg[k])<key(i)){out+=srow(sg[k]);k++}const mk=fk.has(i.id)?fk.get(i.id):skip.has(i.id)?null:i.id;out+=(mk&&mto.has(mk)?mrow(mto.get(mk)):'')+lkRow(i)});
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
