// ---------- trip sheet ----------
function tbar(pct,label,over){return `<span class="tbcol"><span class="tbar"><i style="width:${clamp(pct,0,100)}%;${over?'background:#DC2626':''}"></i></span><small class="tbt">${label}</small></span>`}
function srow(level,opts){const {name,sub,each,bar,fold,dot,icn,cls='',item,status,id}=opts;
  const car=fold!=null?`<button class="tcar" data-act="fold" data-k="${fold}" aria-label="Open or close ${esc(name)}">${ic(UI.fold[fold]?'down':'chev',12,2.6)}</button>`:'<span class="tcar"></span>';
  const lead=dot?`<span class="tdot" style="background:${dot}"></span>`:icn?`<span class="ii">${ic(icn,13)}</span>`:'';
  const mid=bar||(status?status:'<span></span>');
  const ev=each==null?`<span class="np" ${item?`data-act="price" data-id="${item}"`:''}>add price</span>`:each;
  return `<div class="tr l${level} ${cls}" ${item?`data-item="${item}" data-hov="${item}"`:''} ${id?`id="${id}"`:''}><span class="tn">${car}${lead}<span class="tx"><b>${esc(name)}</b><small>${sub||''}</small></span></span>${mid}<span class="te" ${item?`data-act="price" data-id="${item}"`:''}>${ev}</span></div>`}
function itemRow(i,level=3){const e=eachCost(i);const tm=i.t?i.t+' ':'';const K=KIND[i.kind]||KIND.other;
  const sub=[i.sub,i.cur!=='COP'&&i.price!=null?fmtN(i.price)+' '+i.cur+(i.per==='night'?' a night':i.per==='total'?' total':''):'',i.who&&i.who.length<nPeople()?'only '+i.who.map(pname).join(', '):''].filter(Boolean).join(' · ')||K.n+' · by '+pname(i.by);
  return srow(level,{name:tm+i.title,sub:esc(sub),each:e==null?null:(e===0?'free':fmtN(e)),icn:K.icon,item:i.id,status:stPill(i),cls:i.grp&&!isChosen(i)?'idea':''})}
function renderSheet(){const v=UI.sv,te=tripEach(),bud=T.budget;
  const segs=[['P','Place'],['D','Day'],['K','Kind'],['U','Person']].map(([k,n])=>`<button class="${v===k?'on':''}" data-act="sv" data-v="${k}">${n}</button>`).join('');
  const unpriced=T.items.filter(i=>inPlan(i)&&(i.price==null||i.price==='')).length,tobook=T.items.filter(i=>inPlan(i)&&(i.kind==='train'||i.kind==='flight'||i.kind==='stay')&&!['booked','paid'].includes(i.status)).length;
  let body='';
  if(v==='P')body=sheetPlace();else if(v==='D')body=sheetDay();else if(v==='K')body=sheetKind();else body=sheetPerson();
  return `<button class="grab" data-act="sheet" aria-label="Fold the trip sheet away">${ic('chev',12,2.6)}</button><div class="inner">
<div class="phd" style="padding:16px 18px 10px"><span class="mi" style="background:#F3F4F6">${ic('sheet',16)}</span><div style="min-width:0"><b>Trip sheet</b><div class="sub" style="display:flex;align-items:center;gap:5px"><i style="width:7px;height:7px;border-radius:50%;background:#16A34A;display:inline-block"></i>Live with the map${T.activity[0]?' · '+esc(pname(T.activity[0].by))+' edited '+when(T.activity[0].at)+' ago':''}</div></div>
<button class="ghostb" style="margin-left:auto" data-act="menu">${ic('plus',14,2.4)}Add</button></div>
<div style="padding:0 18px 10px"><div class="segs">${segs}</div></div>
<div style="padding:0 18px 10px;display:flex;gap:6px;align-items:center"><label class="srch">${ic('search',13)}<input id="sq" placeholder="Search ${T.items.length} items" value="${esc(UI.sq||'')}"></label><button class="chip ${UI.sf==='un'?'on':''}" data-act="sf" data-f="un">Unpriced <em>${unpriced}</em></button><button class="chip ${UI.sf==='bk'?'on':''}" data-act="sf" data-f="bk">To book <em>${tobook}</em></button></div>
<div id="sfocus">${focusCard()}</div>
<div class="thd"><span>${v==='P'?'PLACE · DAY · ITEM':v==='D'?'DAY · ITEM':v==='K'?'KIND':'PERSON'}</span><span>${v==='U'?'':'BUDGET'}</span><span>EACH</span></div>
<div style="flex:1;overflow:auto" id="sbody">${UI.sq||UI.sf?sheetFiltered():body}
<label class="addrow">${ic('plus',14,2.4)}<input id="srow" placeholder="Type a row: “Lunch 120 CNY D3”"></label></div>
<div class="sfoot"><div><div class="k">Chosen so far</div><b>${fmtN(confirmedEach())}</b><div class="k">each · booked or paid</div></div>
<div><div class="k">Whole plan</div><b style="color:${te.total>bud?'#B91C1C':'inherit'}">${fmtN(te.total)}</b><div class="k">each · options picked</div></div>
<div><div class="k">To price</div><b>${unpriced} item${unpriced===1?'':'s'}</b><div class="k">all prices in COP</div></div></div></div>`}
function sheetFiltered(){const q=(UI.sq||'').toLowerCase();let its=T.items.filter(i=>!q||(i.title+' '+(i.sub||'')+' '+(cityById(i.city)||{name:''}).name).toLowerCase().includes(q));
  if(UI.sf==='un')its=its.filter(i=>inPlan(i)&&(i.price==null||i.price===''));if(UI.sf==='bk')its=its.filter(i=>inPlan(i)&&(i.kind==='train'||i.kind==='flight'||i.kind==='stay')&&!['booked','paid'].includes(i.status));
  return its.length?its.map(i=>itemRow(i,1)).join(''):`<div class="empty">${ic('search',22)}<b>Nothing found</b>Try another word, or clear the filter.</div>`}
function wholeTripRow(){const te=tripEach();return srow(0,{name:'Whole trip',sub:fmtN(T.budget)+' each · '+nPeople()+' people · '+(te.total>T.budget?fmtN(te.total-T.budget)+' over':fmtN(T.budget-te.total)+' left'),icn:'wallet',bar:tbar(te.total/T.budget*100,Math.round(te.total/T.budget*100)+'% of budget planned',te.total>T.budget),each:fmtN(te.total),cls:'trip'})}
function sheetPlace(){let h=wholeTripRow();const st=cityStarts();
  {const mv=T.items.filter(i=>isMove(i));const te=tripEach();const ch=mv.filter(i=>inPlan(i)).length;
   h+=srow(1,{name:'Between cities',sub:mv.length+' flights and trains · '+ch+' in the plan'+(te.est?' · some estimated':''),icn:'route',fold:'between',bar:'<span></span>',each:fmtN(te.moves+te.est)});
   if(UI.fold.between)T.cities.forEach(c=>{const L=legInto(c);if(L.v==null&&!L.items.length)return;h+=srow(2,{name:esc(L.label||c.name),sub:'into '+esc(c.name)+' · Day '+st[c.id]+(L.est?' · estimate':''),icn:L.mode==='flight'?'plane':'train',bar:'<span></span>',each:L.v!=null?fmtN(L.v):null})})}
  for(const c of T.cities){const s=st[c.id];const L=legInto(c),S=stayEach(c);const its=T.items.filter(i=>i.city===c.id);
    const spend=its.filter(i=>inPlan(i)&&!isMove(i)&&i.kind!=='stay').reduce((a,i)=>a+(eachCost(i)||0),0);
    const tot=(L.v||0)+S.v+spend;const fk='c:'+c.id;
    const bud=c.budget;const bar=bud?tbar(tot/bud*100,'of '+fmtN(bud),tot>bud):c.travel?'<span></span>':`<span class="tbcol nobud" data-act="setbud" data-id="${c.id}" title="Set a budget for ${esc(c.name)}"><span class="tbar"><i style="width:0"></i></span><small>no budget</small></span>`;
    h+=srow(1,{name:c.name,sub:c.travel?(c.id==='out'?'Days 1–2 · fixed':'Day '+s):`Days ${s}–${s+c.nights} · ${its.length} items`,dot:c.color,fold:fk,bar,each:tot?fmtN(tot):null});
    if(UI.fold[fk]){
      if(!c.travel){h+=srow(2,{name:'Getting there',sub:esc(L.label||'')+(L.est?' · estimate':''),icn:L.mode==='flight'?'plane':'train',each:L.v!=null?fmtN(L.v):null,bar:L.est?'<span class="st" style="background:#F3F4F6;color:#6b7280">Estimate</span>':'<span></span>'});
        h+=srow(2,{name:c.nights+' night'+(c.nights===1?'':'s'),sub:S.est?'typical price · '+fmtN(T.stayRate[c.country]||150000)+' a night each':'chosen stay',icn:'bed',each:fmtN(S.v),bar:S.est?`<span class="tbcol"><button class="chip" style="height:22px;font-size:11px" data-act="panel" data-p="stay" data-arg="${c.id}">Compare stays</button></span>`:'<span></span>'})}
      for(let d=0;d<=c.nights;d++){if(c.travel&&d>1)break;const di=its.filter(i=>i.dOff===d);if(!di.length&&d===c.nights&&!c.travel)continue;const dk='d:'+(s+d);
        const dt=di.filter(i=>inPlan(i)).reduce((a,i)=>a+(eachCost(i)||0),0);const db=c.budget&&c.nights?c.budget/Math.max(c.nights,1):null;
        h+=srow(2,{name:'Day '+(s+d)+' · '+fmtDay(s+d),sub:di.length?di.length+' item'+(di.length>1?'s':'')+' · '+di.filter(i=>i.price!=null).length+' priced':'nothing yet',fold:di.length?dk:null,bar:db?tbar(dt/db*100,'of '+fmtN(db),dt>db):'<span></span>',each:dt?fmtN(dt):null});
        if(UI.fold[dk])di.sort((a,b)=>(toMin(a.t)??9999)-(toMin(b.t)??9999)).forEach(i=>h+=itemRow(i))}
      const nd=its.filter(i=>i.dOff==null);if(nd.length){const nk='n:'+c.id;h+=srow(2,{name:'No date yet',sub:nd.map(i=>esc(i.title)).join(' · '),fold:nk,each:'<span class="np">not counted</span>'});if(UI.fold[nk])nd.forEach(i=>h+=itemRow(i))}}}
  const loose=T.items.filter(i=>!i.city||!cityById(i.city));if(loose.length){h+=srow(1,{name:'No place · trip-wide',sub:loose.length+' items',dot:'#9ca3af',fold:'loose',each:null});if(UI.fold.loose)loose.forEach(i=>h+=itemRow(i,2))}
  return h}
function sheetDay(){let h=wholeTripRow();const n=tripDays();
  for(let d=1;d<=n;d++){const c=cityOnDay(d);const di=T.items.filter(i=>dayOfItem(i)===d);const dt=di.filter(i=>inPlan(i)).reduce((a,i)=>a+(eachCost(i)||0),0);const dk='dd:'+d;const dl=di.filter(i=>inPlan(i)&&!isMove(i)).reduce((a,i)=>a+(eachCost(i)||0),0);
    h+=srow(1,{name:'Day '+d+' · '+fmtDay(d),sub:esc(dayLabel(d))+' · '+(di.length?di.length+' items':'nothing planned'),dot:c?c.color:'#9ca3af',fold:di.length?dk:null,each:dt?fmtN(dt):null,bar:`<span data-act="setdb" style="cursor:pointer" title="Daily budget: everything except travel between cities">${tbar(dl/(T.dayBudget||450000)*100,(dl<dt?fmtN(dl)+' ':'')+'of '+fmtN(T.dayBudget||450000),dl>(T.dayBudget||450000))}</span>`});
    if(UI.fold[dk])di.sort((a,b)=>(toMin(a.t)??9999)-(toMin(b.t)??9999)).forEach(i=>h+=itemRow(i,2))}
  const nd=T.items.filter(i=>i.dOff==null);h+=srow(1,{name:'No date yet',sub:nd.length+' ideas',dot:'#e5e7eb',fold:'ndall',each:'<span class="np">not counted</span>'});if(UI.fold.ndall)nd.forEach(i=>h+=itemRow(i,2));
  return h}
function sheetKind(){let h=wholeTripRow();const te=tripEach();
  const fl=T.items.filter(i=>i.kind==='flight'&&inPlan(i)&&sharers(i).includes(ME)).reduce((a,i)=>a+(eachCost(i)||0),0);
  const groups=[['Flights','plane',fl,i=>i.kind==='flight'],['Trains','train',Math.max(0,te.moves+te.est-fl),i=>isMove(i)&&i.kind!=='flight'],['Stays','bed',te.stays,i=>i.kind==='stay'],['Getting around','taxi',null,i=>i.kind==='ride'],['Tickets and sights','sight',null,i=>['place','walk'].includes(i.kind)],['Shopping and own items','bag',null,i=>i.kind==='shop'],['Ideas and other','idea',null,i=>['idea','note','other','photo'].includes(i.kind)]];
  for(const [n,icn,fixed,f] of groups){const its=T.items.filter(f);const tot=fixed!=null?fixed:its.filter(i=>inPlan(i)&&sharers(i).includes(ME)).reduce((a,i)=>a+(eachCost(i)||0),0);const k='k:'+n;
    h+=srow(1,{name:n,sub:its.length+' items · '+its.filter(inPlan).length+' in the plan'+(n==='Trains'&&te.est?' · '+fmtN(te.est)+' estimated':'')+(n==='Stays'?' · typical price where none is chosen':''),icn,fold:its.length?k:null,each:tot?fmtN(tot):null,
      bar:(()=>{const kb=(T.kindBudget||{})[n];return kb?`<span data-act="setkb" data-k="${n}" style="cursor:pointer">${tbar(tot/kb*100,'of '+fmtN(kb),tot>kb)}</span>`:`<span class="tbcol nobud" data-act="setkb" data-k="${n}" title="Set a budget for ${n}"><span class="tbar"><i style="width:0"></i></span><small>no budget</small></span>`})()});
    if(UI.fold[k])its.forEach(i=>h+=itemRow(i,2))}
  const f=T.food,{cn,jp}=foodDays();
  h+=srow(1,{name:'Food',sub:f.mode==='day'?'Daily allowance · '+(cn+jp)+' days':'Each meal · 3 a day, plus planned meals',icn:'food',each:fmtN(te.food),bar:'<span></span>'});
  h+=`<div class="foodbox"><div class="segs"><button class="${f.mode==='day'?'on':''}" data-act="food" data-m="day">Daily allowance</button><button class="${f.mode==='meal'?'on':''}" data-act="food" data-m="meal">Each meal</button></div>
  ${f.mode==='day'?`<div class="fdl"><span>Each person, each day in China · ${cn} days</span><input data-food="perDay" value="${fmtN(f.perDay)}"></div><div class="fdl"><span>Each day in Japan · ${jp} days</span><input data-food="perDayJp" value="${fmtN(f.perDayJp)}"></div><div class="k">Food items you add count inside the allowance.</div>`
  :`<div class="fdl"><span>Breakfast</span><input data-food="b" value="${fmtN(f.meals.b)}"></div><div class="fdl"><span>Lunch</span><input data-food="l" value="${fmtN(f.meals.l)}"></div><div class="fdl"><span>Dinner</span><input data-food="d" value="${fmtN(f.meals.d)}"></div><div class="k">A planned meal (like Hotpot) replaces that day's dinner amount.</div>`}</div>`;
  return h}
// settle up: who paid, who owes
function balances(){const bal={};T.people.forEach(p=>bal[p.id]={paid:0,share:0});
  for(const i of T.items){if(!i.paidBy||!['paid','booked'].includes(i.status)&&!i.paidBy)continue;const tot=totalCost(i);if(tot==null)continue;const sh=sharers(i);
    if(bal[i.paidBy])bal[i.paidBy].paid+=tot;sh.forEach(w=>{if(bal[w])bal[w].share+=tot/sh.length})}
  (T.payments||[]).forEach(m=>{if(bal[m.from])bal[m.from].paid+=m.v;if(bal[m.to])bal[m.to].paid-=m.v});
  const net=T.people.map(p=>({id:p.id,v:bal[p.id].paid-bal[p.id].share,...bal[p.id]}));
  const deb=net.filter(x=>x.v<-1).map(x=>({...x})),cre=net.filter(x=>x.v>1).map(x=>({...x}));const moves=[];
  for(const d of deb){for(const c of cre){if(d.v>=-1)break;const m=Math.min(-d.v,c.v);if(m>1){moves.push({from:d.id,to:c.id,v:m});d.v+=m;c.v-=m}}}
  return {net,moves}}
function sheetPerson(){const {net,moves}=balances();let h=`<div class="pv"><div class="segs"><button class="${UI.pmode!=='mine'?'on':''}" data-act="pmode" data-m="pot">Shared pot</button><button class="${UI.pmode==='mine'?'on':''}" data-act="pmode" data-m="mine">Mine</button></div>`;
  if(UI.pmode==='mine'){const mine=T.items.filter(i=>inPlan(i)&&sharers(i).includes(ME));const own=mine.filter(i=>i.who&&i.who.length===1);const te=tripEach();
    h+=`<div class="sl">${esc(pname(ME))} · budget ${fmtN(T.budget)}</div><div class="pbud">${av(ME,22)}<span class="tbar"><i style="width:${clamp(te.total/T.budget*100,0,100)}%"></i></span><b>${fmtN(te.total)}</b></div>
    <div class="sl">Only mine</div>${own.length?own.map(i=>itemRow(i,1)).join(''):'<div class="k">Nothing only for you yet. Open an item and untick the others under “Who”.</div>'}
    <div class="hint">${ic('info',13)}<span>“Mine” is your share of everything in the plan plus things only you pay for. Switch who you are in Who’s going.</span></div></div>`;return h}
  h+=`<div class="sl">Paid so far · mark an item Paid and choose who paid</div>`+net.map(x=>`<div class="prow">${av(x.id,28)}<div><b>${esc(pname(x.id))}</b><small>paid ${fmtN(x.paid)} · share ${fmtN(x.share)}</small></div><span style="color:${x.v>1?'#15803D':x.v<-1?'#B91C1C':'#6b7280'}">${x.v>1?'gets back '+fmtN(x.v):x.v<-1?'owes '+fmtN(-x.v):'even'}</span></div>`).join('');
  h+=`<div class="settle"><b>To settle up</b>${moves.length?moves.map(m=>`<div class="sline">${av(m.from,20)}<span>${esc(pname(m.from))} pays ${esc(pname(m.to))}</span><b>${fmtN(m.v)}</b><button class="sec sm" data-act="mpaid" data-f="${m.from}" data-t="${m.to}" data-v="${Math.round(m.v)}">Mark as paid</button></div>`).join(''):'<div class="k">Everyone is even.</div>'}</div>`;
  h+=`<div class="sl">Budgets · ${fmtN(T.budget)} each</div>`+T.people.map(p=>{const v=tripEach(p.id).total;return `<div class="pbud">${av(p.id,22)}<span class="tbar"><i style="width:${clamp(v/T.budget*100,0,100)}%;${v>T.budget?'background:#DC2626':''}"></i></span><b>${fmtN(v)}</b></div>`}).join('');
  h+=`<div class="hint">${ic('info',13)}<span>Shared items split between everyone on them. Things only one person adds (like a Mall day) count only for them.</span></div></div>`;return h}
// the spot at the top of the sheet that explains whatever you hover in the itinerary or on the map
function focusCard(){const i=UI.hover&&T.items.find(x=>x.id===UI.hover);if(!i)return '';const c=cityById(i.city);const e=eachCost(i),tot=totalCost(i);const K=KIND[i.kind]||KIND.other;
  const d=dayOfItem(i);const dayTot=d?T.items.filter(x=>dayOfItem(x)===d&&inPlan(x)).reduce((a,x)=>a+(eachCost(x)||0),0):null;
  let alt='';if(i.grp){alt=altsOf(i.grp).map(a=>`<span class="st" style="background:${a===T.choice[i.grp]?'#111827':'#F3F4F6'};color:${a===T.choice[i.grp]?'#fff':'#4b5563'}">${a} · ${fmtN(altCost(i.grp,a))}</span>`).join(' ')}
  return `<div style="margin:0 18px 10px;padding:10px 12px;border-radius:14px;background:${K.bg}55;display:flex;flex-direction:column;gap:5px">
  <div style="display:flex;align-items:center;gap:8px">${kc(i)}${stPill(i)}<b style="margin-left:auto;font-size:16px">${e==null?'—':fmtN(e)}</b><span class="k">each</span></div>
  <div class="k">${[i.price!=null&&i.cur!=='COP'?fmtN(i.price)+' '+i.cur+(i.per==='night'?' a night':''):'',tot!=null?fmtN(tot)+' for '+sharers(i).length:'',c?esc(c.name):'',d?'Day '+d+(i.t?' · '+i.t:''):'No date yet'].filter(Boolean).join(' · ')}</div>
  ${alt?`<div style="display:flex;gap:4px;flex-wrap:wrap">${alt}</div>`:''}
  ${d?`<div class="k">Day ${d} so far: <b style="color:#111827">${fmtN(dayTot)}</b> each${c&&c.budget?' · city budget '+fmtN(c.budget):''}</div>`:''}</div>`}
function setHover(id){if(UI.hover===id)return;UI.hover=id;const f=$('#sfocus');if(f)f.innerHTML=focusCard();
  $$('.tr.hl').forEach(r=>r.classList.remove('hl'));if(id){const r=$(`.tr[data-hov="${id}"]`);if(r){r.classList.add('hl');r.scrollIntoView({block:'nearest'})}}}
Object.assign(ACT,{
  fold:t=>{const k=t.dataset.k;UI.fold[k]=!UI.fold[k];render()},
  sv:t=>{UI.sv=t.dataset.v;render()},
  sf:t=>{UI.sf=UI.sf===t.dataset.f?null:t.dataset.f;render()},
  pmode:t=>{UI.pmode=t.dataset.m;render()},
  food:t=>change(()=>T.food.mode=t.dataset.m),
  setdb:()=>{const v=prompt('Budget for one day, each person (COP)',fmtN(T.dayBudget||450000));if(v==null)return;const n=parseAmt(v);if(typeof n==='number')change(()=>T.dayBudget=n,{text:'set the daily budget'})},
  setkb:t=>{const k=t.dataset.k;const v=prompt('Budget for '+k+', each person (COP)',fmtN((T.kindBudget||{})[k]||0));if(v==null)return;const n=parseAmt(v);change(()=>{T.kindBudget=T.kindBudget||{};if(typeof n==='number'&&n>0)T.kindBudget[k]=n;else delete T.kindBudget[k]},{text:'set a budget for '+k})},
  mpaid:t=>{const m={from:t.dataset.f,to:t.dataset.t,v:+t.dataset.v,at:Date.now()};change(()=>{T.payments=T.payments||[];T.payments.push(m)},{text:pname(m.from)+' paid '+pname(m.to)+' '+fmtN(m.v)})},
  setbud:t=>{const c=cityById(t.dataset.id);const v=prompt('Budget for '+c.name+', each person (COP)',c.budget?fmtN(c.budget):fmtN(c.nights*400000));if(v==null)return;const n=parseAmt(v);change(()=>c.budget=typeof n==='number'?n:null,{text:'set a budget for '+c.name})},
  price:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i)return;const cell=t.closest('.tr').querySelector('.te');cell.innerHTML=`<input value="${i.price!=null?fmtN(i.price)+(i.cur!=='COP'?' '+i.cur:''):''}" placeholder="120 CNY">`;const inp=cell.querySelector('input');inp.focus();inp.select();
    const done=ok=>{if(ok){const p=parseAmt(inp.value);change(()=>{if(p==null){i.price=null}else if(typeof p==='object'){i.price=p.v;i.cur=p.cur}else i.price=p},{text:'priced '+i.title,ref:i.id})}else render()};
    inp.addEventListener('keydown',e=>{if(e.key==='Enter')done(true);if(e.key==='Escape')done(false)});inp.addEventListener('blur',()=>done(true));inp.addEventListener('click',e=>e.stopPropagation())},
});
document.addEventListener('input',e=>{if(e.target.id==='sq'){UI.sq=e.target.value;const b=$('#sbody');const keep=e.target.selectionStart;render();const s=$('#sq');s.focus();s.setSelectionRange(keep,keep)}});
document.addEventListener('keydown',e=>{if(e.target.id==='srow'&&e.key==='Enter'){quickAdd(e.target.value);e.target.value=''}});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.food;if(k){const v=parseAmt(e.target.value);if(typeof v!=='number')return;change(()=>{if(k in T.food.meals)T.food.meals[k]=v;else T.food[k]=v})}});
document.addEventListener('mouseover',e=>{const h=e.target.closest('[data-hov]');if(h&&h.closest('#itin,#ov,#city,.today'))setHover(h.dataset.hov)});
document.addEventListener('mouseout',e=>{const h=e.target.closest('[data-hov]');if(h&&h.closest('#itin,#ov')&&!h.contains(e.relatedTarget))setHover(null)});
