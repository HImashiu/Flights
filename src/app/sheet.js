// ---------- trip sheet ----------
const fmtK=n=>n>=1e6?(n/1e6).toFixed(1).replace(/\.0$/,'')+'M':Math.round(n/1e3)+'K';
function tbar(pct,label,over,col){return `<span class="tbcol"><small class="tbt">${label}</small><span class="tbar"><i style="width:${clamp(pct,0,100)}%;${over?'background:var(--bad)':col?'background:'+col:''}"></i></span></span>`}
function srow(level,opts){const {name,sub,each,bar,fold,dot,icn,cls='',item,status,id}=opts;
  const car=fold!=null?`<button class="tcar" data-act="fold" data-k="${fold}" aria-label="Open or close ${esc(name)}">${ic(UI.fold[fold]?'down':'chev',12,2.6)}</button>`:'<span class="tcar"></span>';
  const lead=dot?`<span class="ii" style="--k:${dot}">${ic(opts.dicn||'pin',13)}</span>`:icn?`<span class="ii" style="--k:${(Object.values(KIND).find(k=>k.icon===icn)||{fg:'var(--ink-2)'}).fg}">${ic(icn,13)}</span>`:'';
  const mid=bar||(status?status:'<span></span>');
  const ev=each==null?`<span class="np" ${item?`data-act="price" data-id="${item}"`:''}>add price</span>`:each;
  return `<div class="tr l${level} ${cls}" ${item?`data-item="${item}" data-hov="${item}"`:''} ${id?`id="${id}"`:''}><span class="tn">${car}${lead}<span class="tx"><b>${esc(name)}</b><small>${sub||''}</small></span></span>${mid}<span class="te" ${item?`data-act="price" data-id="${item}"`:''}>${ev}</span></div>`}
function itemRow(i,level=3,showDay){const e=eachCost(i);const sty=i.kind==='stay';const tm=sty?(i.t?'Check in '+checkInAt(i)+' · ':''):i.t?i.t+' ':'';const K=KIND[i.kind]||KIND.other;
  const sub=[i.sub,i.cur!=='COP'&&i.price!=null?fmtN(i.price)+' '+i.cur+(i.per==='each'||!i.per?'':perShort(i)):'',i.who&&i.who.length<nPeople()?'only '+i.who.map(pname).join(', '):''].filter(Boolean).join(' · ')||K.n+' · by '+pname(i.by);
  const st=stInfo(i)[0],stw=/^(chosen|idea)$/i.test(st)?'':st.toLowerCase();
  // a flat list across the trip (search, to price, to book, only mine) says which day each row is on
  const dd=(level===1||showDay)&&dayOfItem(i),day=dd?fmtDay(dd,{weekday:'short',day:'numeric',month:'short'}):'';
  return srow(level,{name:tm+(sty?stayShort(i):i.title),sub:esc([day,sub,stw].filter(Boolean).join(' · ')),each:e==null?null:(e===0?'free':fmtN(e)),icn:K.icon,item:i.id,cls:i.grp&&!isChosen(i)?'idea':''})}
function renderSheet(){const v=UI.sv,te=tripEach(),bud=T.budget;
  if(v==='T')return `<button class="grab" data-act="sheet" aria-label="Fold the trip sheet away">${ic('chev',12,2.6)}</button>`+look4();
  {const H=lkHead();const body=v==='P'?sheetPlace():v==='D'?sheetDay():v==='K'?sheetKind():sheetPerson();
   return `<button class="grab" data-act="sheet" aria-label="Fold the trip sheet away">${ic('chev',12,2.6)}</button><div class="inner lk">${H.html}<div id="sfocus">${focusCard()}</div>
${v==='P'?'':`<div class="thd"><span>${v==='D'?'DAY · ITEM':v==='K'?'KIND':'PERSON'}</span><span>${v==='U'?'':v==='D'?'OF '+fmtK(T.dayBudget||450000):'BUDGET'}</span><span>EACH</span></div>`}<div class="lkbody" id="sbody">${UI.sq||UI.sf?sheetFiltered():body}</div></div>`}
  const segs=[['T','Table'],['P','Place'],['K','Kind'],['U','Person']].map(([k,n])=>`<button class="${v===k?'on':''}" data-act="sv" data-v="${k}">${n}</button>`).join('');
  const unpriced=T.items.filter(i=>inPlan(i)&&(i.price==null||i.price==='')).length,tobook=T.items.filter(i=>inPlan(i)&&(i.kind==='train'||i.kind==='flight'||i.kind==='stay')&&!['booked','paid'].includes(i.status)).length;
  let body='';
  if(v==='T')body=sheetTable();else if(v==='P')body=sheetPlace();else if(v==='D')body=sheetDay();else if(v==='K')body=sheetKind();else body=sheetPerson();
  return `<button class="grab" data-act="sheet" aria-label="Fold the trip sheet away">${ic('chev',12,2.6)}</button><div class="inner">
<div class="phd" style="padding:16px 18px 10px"><span class="mi" style="background:var(--bg-muted)">${ic('sheet',16)}</span><div style="min-width:0"><b>Trip sheet</b><div class="sub" style="display:flex;align-items:center;gap:5px"><i style="width:7px;height:7px;border-radius:50%;background:var(--ok);display:inline-block"></i>${T.activity[0]?esc(pname(T.activity[0].by))+' · '+when(T.activity[0].at)+' ago':'Live'}</div></div>
<button class="ghostb sadd" style="margin-left:auto" data-act="menu" aria-label="Add">${ic('plus',14,2.4)}<span>Add</span></button></div>
<div style="padding:0 18px 10px"><div class="segs">${segs}</div></div>
<div style="padding:0 18px 10px;display:flex;gap:6px;align-items:center"><label class="srch">${ic('search',13)}<input id="sq" placeholder="Search ${T.items.length} items" value="${esc(UI.sq||'')}"></label><button class="chip ${UI.sf==='un'?'on':''}" data-act="sf" data-f="un">Unpriced <em>${unpriced}</em></button><button class="chip ${UI.sf==='bk'?'on':''}" data-act="sf" data-f="bk">To book <em>${tobook}</em></button></div>
<div id="sfocus">${focusCard()}</div>
${v==='T'?'<div class="thd tg"><span>TIME</span><span>WHAT</span><span>EACH</span></div>':`<div class="thd"><span>${v==='P'?'PLACE · DAY · ITEM':v==='D'?'DAY · ITEM':v==='K'?'KIND':'PERSON'}</span><span>${v==='U'?'':v==='D'?'OF '+fmtK(T.dayBudget||450000):'BUDGET'}</span><span>EACH</span></div>`}
<div style="flex:1;overflow:auto" id="sbody">${UI.sq||UI.sf?sheetFiltered():body}
<label class="addrow">${ic('plus',14,2.4)}<input id="srow" placeholder="Type a row: “Lunch 120 CNY D3”"></label></div>
<div class="sfoot"><div><div class="k">Chosen</div><b>${fmtN(confirmedEach())}</b></div>
<div><div class="k">Plan</div><b style="color:${te.total>bud?'#B91C1C':'inherit'}">${fmtN(te.total)}</b></div>
<div><div class="k">To price</div><b>${unpriced} item${unpriced===1?'':'s'}</b></div></div></div>`}
function sheetFiltered(){const q=(UI.sq||'').toLowerCase();let its=T.items.filter(i=>!q||(i.title+' '+(i.sub||'')+' '+(cityById(i.city)||{name:''}).name).toLowerCase().includes(q));
  if(UI.sf==='un')its=its.filter(i=>inPlan(i)&&(i.price==null||i.price===''));if(UI.sf==='bk')its=its.filter(i=>inPlan(i)&&(i.kind==='train'||i.kind==='flight'||i.kind==='stay')&&!['booked','paid'].includes(i.status));
  const dk=i=>(dayOfItem(i)||999)*H1+(toMin(i.t)??H1);its=its.slice().sort((a,b)=>dk(a)-dk(b));
  return (UI.sf==='un'?gFillRow(its):'')+(its.length?its.map(i=>itemRow(i,1)).join(''):`<div class="empty">${ic('search',22)}<b>Nothing found</b>Try another word, or clear the filter.</div>`)}
function wholeTripRow(){const te=tripEach();return srow(0,{name:'Whole trip',sub:(te.total>T.budget?fmtN(te.total-T.budget)+' over':fmtN(T.budget-te.total)+' left'),bar:tbar(te.total/T.budget*100,fmtK(T.budget),te.total>T.budget),each:fmtN(te.total),cls:'trip'})}
// Place: the budget on top, then the route. A dot per city on one line, the flight or train between two cities as a chip with
// its price, and each stop as a photo card with its total, its cost a night and a bar of stays, food and things to do.
// Tapping a card opens its days, as before.
const SPL=[['moves','Flights and trains',KIND.flight.fg],['stays','Stays',KIND.stay.fg],['food','Food',KIND.food.fg],['todo','Things to do',KIND.place.fg],['metro','Metro',KIND.ride.fg]];
function cityFood(c){if(c.travel||!c.nights)return 0;const base=c.nights*foodRate();
  return base+foodCityOver(c)}
function cityParts(c){const S=stayEach(c),todo=T.items.filter(i=>i.city===c.id&&inPlan(i)&&!isMove(i)&&i.kind!=='stay'&&i.kind!=='food').reduce((a,i)=>a+(eachCost(i)||0),0);
  return {stays:S.v,stayEst:S.est,food:cityFood(c),todo,metro:typeof metroCityEach==='function'?metroCityEach(c):0}}
function splBar(parts,whole){return `<span class="splbar">${SPL.filter(([k])=>parts[k]).map(([k,n,col])=>`<i style="width:${clamp(parts[k]/whole*100,0,100)}%;background:${col}" title="${n} · ${fmtN(parts[k])}"></i>`).join('')}</span>`}
function splLeg(c,L){const its=L.items||[],pl=L.mode==='flight'||c.travel&&!L.mode;const nm=c.travel?c.name:(L.label||'');if(L.v==null&&!its.length&&!c.travel)return '';
  return `<div class="splleg"><button class="chip"${its[0]?` data-item="${its[0].id}"`:''}>${ic(pl?'plane':'train',13,2.2)}<span>${esc(nm)}</span>${L.v!=null?`<b>${(L.est?'≈ ':'')+fmtN(L.v)}</b>`:'<b class="np">no price yet</b>'}</button></div>`}
function sheetPlace(){const st=cityStarts(),te=tripEach(),bud=T.budget;if(!GD)gdLoad();
  const parts={moves:te.moves+te.est,stays:te.stays,food:te.food,todo:te.other,metro:te.metro},whole=Math.max(te.total,bud);
  let h=`<div class="splbud"><div class="splh"><b>${fmtN(te.total)}</b><small>of ${fmtN(bud)} · ${te.total>bud?fmtN(te.total-bud)+' over':fmtN(bud-te.total)+' left'}</small></div>${splBar(parts,whole)}
    <div class="splkey">${SPL.map(([k,n,col])=>`<span><i style="background:${col}"></i>${n}</span>`).join('')}</div></div><div class="splroute">`;
  for(const c of T.cities){const s=st[c.id],L=legInto(c),fk='c:'+c.id;
    if(c.travel&&!c.open){h+=splLeg(c,L);continue}
    if(c.open){h+=`<div class="splstop splopen" style="--c:${c.color}"><i class="spldot"></i><button class="splfree" data-act="cityday" data-d="${s}"><b>${c.nights} day${c.nights===1?'':'s'} without a city</b><small>${esc(fmtSpan(s,s+c.nights-1))}</small><span class="ghostb">Choose a city</span></button></div>`;continue}
    h+=splLeg(c,L);
    const P=cityParts(c),tot=P.stays+P.food+P.todo+P.metro,ph=cityPhoto(c),its=T.items.filter(i=>i.city===c.id);
    h+=`<div class="splstop" style="--c:${c.color}"><i class="spldot"></i><div class="splcard${UI.fold[fk]?' on':''}" data-act="fold" data-k="${fk}" role="button" aria-expanded="${!!UI.fold[fk]}">
      <em class="splph" style="${ph?`background-image:url('${esc(ph)}')`:''}"></em>
      <div class="splrow"><span><b>${esc(cName(c))}</b><small>${esc(cityWhen(c))}</small></span><span class="splsum"><b>${fmtN(tot)}</b><small>${c.nights?fmtN(tot/c.nights)+' a night':''}</small></span></div>
      ${tot?splBar(P,tot):''}</div></div>`;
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
      h+='</div>'}}
  h+='</div>';
  const loose=T.items.filter(i=>!i.city||!cityById(i.city));if(loose.length){h+=srow(1,{name:'No place · trip-wide',sub:loose.length+' items',dot:'#9ca3af',fold:'loose',each:null});if(UI.fold.loose)loose.forEach(i=>h+=itemRow(i,2))}
  return h}
// Stays, city by city: the hotel chosen for each city first (or "no hotel chosen" and the typical price it counts), then the other
// options. Every row says its nights, a night for one person and the whole stay for one person, and who proposed it.
function stayGroupSub(){const cs=T.cities.filter(c=>realCity(c)&&c.nights>0),ch=cs.filter(c=>stayEach(c).est===false).length;return ch+' of '+cs.length+' cities with a hotel chosen · prices each'}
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
function sheetDay(){let h=wholeTripRow();const n=tripDays();
  for(let d=1;d<=n;d++){const c=cityOnDay(d);const di=T.items.filter(i=>dayOfItem(i)===d);const mx=dayMetro(d),mv=mx.reduce((a,x)=>a+(x.cop||0),0),dt=dayItemsCost(di,d)+mv;const dk='dd:'+d;const dl=di.filter(i=>inPlan(i)&&!isMove(i)).reduce((a,i)=>a+(eachCost(i)||0),0)+mv;
    h+=srow(1,{name:'Day '+d+' · '+fmtDay(d),sub:esc(dayLabel(d))+' · '+(di.length?di.length+' items':'nothing planned'),dot:c?c.color:'#9ca3af',fold:di.length?dk:null,each:dt?fmtN(dt):null,bar:`<span data-act="setdb" style="cursor:pointer" title="Daily budget: everything except travel between cities">${tbar(dl/(T.dayBudget||450000)*100,fmtK(dl),dl>(T.dayBudget||450000),c&&c.color)}</span>`});
    if(UI.fold[dk]){di.sort((a,b)=>(toMin(a.t)??9999)-(toMin(b.t)??9999)).forEach(i=>h+=itemRow(i,2));mx.forEach(x=>{const r=metroRow(x);h+=srow(2,{name:r.name,sub:esc(r.sub),icn:'metro',each:r.each==null?'':fmtN(r.each)})})}}
  const nd=T.items.filter(i=>i.dOff==null);h+=srow(1,{name:'No date yet',sub:ndSub(nd),dot:'#e5e7eb',fold:'ndall',each:ndEach(nd)});if(UI.fold.ndall)nd.forEach(i=>h+=itemRow(i,2));
  return h}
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
function sheetKind(){let h=wholeTripRow();const te=tripEach();
  const fl=T.items.filter(i=>i.kind==='flight'&&inPlan(i)&&sharers(i).includes(ME)).reduce((a,i)=>a+(eachCost(i)||0),0);
  const groups=[['Flights','plane',fl,i=>i.kind==='flight'],['Trains','train',Math.max(0,te.moves+te.est-fl)+T.items.filter(i=>i.trip&&i.kind==='train'&&inPlan(i)&&sharers(i).includes(ME)).reduce((a,i)=>a+(eachCost(i)||0),0),i=>i.kind==='train'],['Stays','bed',te.stays,i=>i.kind==='stay'],['Getting around','taxi',null,i=>i.kind==='ride'],['Tickets and sights','sight',null,i=>['place','walk'].includes(i.kind)],['Shopping and own items','bag',null,i=>i.kind==='shop'],['Ideas and other','idea',null,i=>['idea','note','other','photo'].includes(i.kind)]];
  for(const [n,icn,fixed,f] of groups){const its=T.items.filter(f);const tot=fixed!=null?fixed:its.filter(i=>inPlan(i)&&sharers(i).includes(ME)).reduce((a,i)=>a+(eachCost(i)||0),0);const k='k:'+n;
    h+=srow(1,{name:n,sub:(n==='Stays'?stayGroupSub():(()=>{const on=its.filter(inPlan).length,off=its.length-on;return on+' in the itinerary'+(off?' · '+off+' idea'+(off===1?'':'s')+' not counted':'')})())+(n==='Trains'&&te.est?' · '+fmtN(te.est)+' estimated':''),icn,fold:its.length?k:null,each:tot?fmtN(tot):null,
      bar:(()=>{const kb=(T.kindBudget||{})[n];return kb?`<span data-act="setkb" data-k="${n}" style="cursor:pointer">${tbar(tot/kb*100,fmtK(kb),tot>kb)}</span>`:`<span class="tbcol nobud" data-act="setkb" data-k="${n}" title="Set a budget for ${n}"><small class="tbt">no budget</small><span class="tbar"><i style="width:0"></i></span></span>`})()});
    if(UI.fold[k])h+=n==='Stays'?stayRows():kindRows(its,k)}
  {const all=[];for(let d=1;d<=tripDays();d++)for(const x of dayMetro(d))all.push([d,x]);
   const est=T.cities.map(c=>[c,metroCityEst(c)]).filter(x=>x[1]),ed=est.reduce((a,[c])=>a+metroEstDays(c),0);
   h+=srow(1,{name:'Metro',sub:all.length+' ride'+(all.length===1?'':'s')+' between the day\'s stops · single fares'+(ed?' · '+ed+' day'+(ed>1?'s':'')+' with nothing planned estimated':''),icn:'metro',fold:all.length||est.length?'k:Metro':null,each:te.metro?fmtN(te.metro):null,bar:'<span></span>'});
   if(UI.fold['k:Metro']){all.forEach(([d,x])=>{const r=metroRow(x);h+=srow(2,{name:r.name,sub:esc(fmtDay(d,{weekday:'short',day:'numeric',month:'short'})+' · '+r.sub),icn:'metro',each:r.each==null?'':fmtN(r.each)})});
     est.forEach(([c,v])=>h+=srow(2,{name:'Metro · '+c.name,sub:esc(metroEstSub(c)),icn:'metro',each:fmtN(v)}))}}
  const f=T.food,{cn,jp}=foodDays();
  {let ov=foodOverAll();var fsub=(f.mode==='day'?'Daily allowance · '+(cn+jp)+' days':'Each meal · 3 a day')+' · planned meals and ticked suggestions count only beyond it'+(ov?' · '+fmtN(ov)+' over':'')}
  h+=srow(1,{name:'Food',sub:fsub,icn:'food',fold:'k:Food',each:fmtN(te.food),bar:'<span></span>'});
  if(UI.fold['k:Food'])h+=foodRows();
  h+=`<div class="foodbox"><div class="segs"><button class="${f.mode==='day'?'on':''}" data-act="food" data-m="day">Daily allowance</button><button class="${f.mode==='meal'?'on':''}" data-act="food" data-m="meal">Each meal</button></div>
  ${f.mode==='day'?`<div class="fdl"><span>Each person, each day · ${cn+jp} days in every city</span><input data-food="perDay" value="${fmtN(f.perDay)}"></div>`
  :`<div class="fdl"><span>Each person, each meal · ${cn+jp} days of 3 meals</span></div><div class="fdl"><span>Breakfast</span><input data-food="b" value="${fmtN(f.meals.b)}"></div><div class="fdl"><span>Lunch</span><input data-food="l" value="${fmtN(f.meals.l)}"></div><div class="fdl"><span>Dinner</span><input data-food="d" value="${fmtN(f.meals.d)}"></div>`}</div>`;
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
    h+=`<div class="sl">${esc(pname(ME))} · budget ${fmtN(T.budget)}</div><div class="pbud">${av(ME,22)}<span class="tbar"><i style="width:${clamp(te.total/T.budget*100,0,100)}%"></i></span><b>${fmtN(te.total)}</b></div>${myLimitRows()}
    <div class="sl">Only mine</div>${own.length?own.map(i=>itemRow(i,1)).join(''):'<div class="k">Nothing only for you yet. Open an item and untick the others under “Who”.</div>'}
    <div class="hint">${ic('info',13)}<span>“Mine” is your share of everything in the plan plus things only you pay for. Switch who you are in Who’s going.</span></div></div>`;return h}
  h+=`<div class="sl">Paid so far</div>`+net.map(x=>`<div class="prow">${av(x.id,28)}<div><b>${esc(pname(x.id))}</b><small>paid ${fmtN(x.paid)} · share ${fmtN(x.share)}</small></div><span style="color:${x.v>1?'var(--ok-ink)':x.v<-1?'#B91C1C':'var(--muted)'}">${x.v>1?'gets back '+fmtN(x.v):x.v<-1?'owes '+fmtN(-x.v):'even'}</span></div>`).join('');
  h+=`<div class="settle"><b>To settle up</b>${moves.length?moves.map(m=>`<div class="sline">${av(m.from,20)}<span>${esc(pname(m.from))} pays ${esc(pname(m.to))}</span><b>${fmtN(m.v)}</b><button class="sec sm" data-act="mpaid" data-f="${m.from}" data-t="${m.to}" data-v="${Math.round(m.v)}">Mark as paid</button></div>`).join(''):'<div class="k">Everyone is even.</div>'}</div>`;
  h+=`<div class="sl">Budgets · ${fmtN(T.budget)} each</div>`+T.people.map(p=>{const v=tripEach(p.id).total;return `<div class="pbud">${av(p.id,22)}<span class="tbar"><i style="width:${clamp(v/T.budget*100,0,100)}%;${v>T.budget?'background:var(--bad)':''}"></i></span><b>${fmtN(v)}</b></div>`}).join('');
  h+=`<div class="hint">${ic('info',13)}<span>Shared items split between everyone on them. Things only one person adds (like a Mall day) count only for them.</span></div></div>`;return h}
// the spot at the top of the sheet that explains whatever you hover in the itinerary or on the map
function focusCard(){const i=UI.hover&&T.items.find(x=>x.id===UI.hover);if(!i)return '';const c=cityById(i.city);const e=eachCost(i),tot=totalCost(i);const K=KIND[i.kind]||KIND.other;
  const d=dayOfItem(i);const dayTot=d?T.items.filter(x=>dayOfItem(x)===d&&inPlan(x)).reduce((a,x)=>a+(eachCost(x)||0),0):null;
  let alt='';if(i.grp){alt=altsOf(i.grp).map(a=>`<span class="st" style="background:${a===T.choice[i.grp]?'var(--ink)':'var(--bg-muted)'};color:${a===T.choice[i.grp]?'var(--bg)':'var(--ink-3)'}">${a} · ${fmtN(altCost(i.grp,a))}</span>`).join(' ')}
  return `<div style="margin:0 18px 10px;padding:10px 12px;border-radius:14px;background:${K.bg}55;display:flex;flex-direction:column;gap:5px">
  <div style="display:flex;align-items:center;gap:8px">${kc(i)}${stPill(i)}<b style="margin-left:auto;font-size:var(--fs-15)">${e==null?'—':fmtN(e)}</b><span class="k">each</span></div>
  <div class="k">${[i.price!=null&&i.cur!=='COP'?fmtN(i.price)+' '+i.cur+(i.per==='night'||i.per==='pnight'?perShort(i):''):'',tot!=null?fmtN(tot)+' for '+sharers(i).length:'',c?esc(c.name):'',d?'Day '+d+(i.t?' · '+i.t:''):'No date yet'].filter(Boolean).join(' · ')}</div>
  ${alt?`<div style="display:flex;gap:4px;flex-wrap:wrap">${alt}</div>`:''}
  ${d?`<div class="k">Day ${d} so far: <b style="color:var(--ink)">${fmtN(dayTot)}</b> each${c&&c.budget?' · city budget '+fmtN(c.budget):''}</div>`:''}</div>`}
function setHover(id){if(UI.hover===id)return;UI.hover=id;const f=$('#sfocus');if(f)f.innerHTML=focusCard();
  $$('.tr.hl').forEach(r=>r.classList.remove('hl'));if(id){const r=$(`.tr[data-hov="${id}"]`);if(r){r.classList.add('hl');r.scrollIntoView({block:'nearest'})}}}
Object.assign(ACT,{
  fold:t=>{const k=t.dataset.k;UI.fold[k]=!UI.fold[k];render()},
  sv:t=>{UI.sv=t.dataset.v;render()},
  sf:t=>{UI.sf=UI.sf===t.dataset.f?null:t.dataset.f;render()},
  pmode:t=>{UI.pmode=t.dataset.m;render()},
  food:t=>change(()=>T.food.mode=t.dataset.m),
  setdb:async()=>{const v=await ask({title:'Budget for a day',label:'Each person',money:1,value:fmtN(T.dayBudget||450000)});if(v)change(()=>T.dayBudget=parseAmt(v),{text:'set the daily budget'})},
  setkb:async t=>{const k=t.dataset.k,h=(T.kindBudget||{})[k];const v=await ask({title:'Budget for '+k.toLowerCase(),label:'Each person',money:1,value:h?fmtN(h):'',remove:h?'Remove':''});if(v==null)return;const n=v?parseAmt(v):0;change(()=>{T.kindBudget=T.kindBudget||{};if(typeof n==='number'&&n>0)T.kindBudget[k]=n;else delete T.kindBudget[k]},{text:'set a budget for '+k})},
  mpaid:t=>{const m={from:t.dataset.f,to:t.dataset.t,v:+t.dataset.v,at:Date.now()};change(()=>{T.payments=T.payments||[];T.payments.push(m)},{text:pname(m.from)+' paid '+pname(m.to)+' '+fmtN(m.v)})},
  setbud:async t=>{let c=cityById(t.dataset.id);const v=await ask({title:'Budget for '+c.name,label:'Each person',money:1,value:fmtN(c.budget||c.nights*400000),remove:c.budget?'Remove':''});c=cityById(t.dataset.id);if(v==null||!c)return;const n=v?parseAmt(v):null;change(()=>c.budget=typeof n==='number'?n:null,{text:'set a budget for '+c.name})},
  price:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i)return;const cell=t.closest('.tr').querySelector('.te');cell.innerHTML=`<input value="${i.price!=null?fmtN(i.price)+(i.cur!=='COP'?' '+i.cur:''):''}" placeholder="120 CNY">`;const inp=cell.querySelector('input');inp.focus();inp.select();
    const done=ok=>{if(ok){const p=parseAmt(inp.value);change(()=>{if(p==null){i.price=null}else if(typeof p==='object'){i.price=p.v;i.cur=p.cur}else i.price=p},{text:'priced '+i.title,ref:i.id})}else render()};
    inp.addEventListener('keydown',e=>{if(e.key==='Enter')done(true);if(e.key==='Escape')done(false)});inp.addEventListener('blur',()=>done(true));inp.addEventListener('click',e=>e.stopPropagation())},
});
document.addEventListener('input',e=>{if(e.target.id==='sq'){UI.sq=e.target.value;const b=$('#sbody');const keep=e.target.selectionStart;render();const s=$('#sq');s.focus();s.setSelectionRange(keep,keep)}});
document.addEventListener('keydown',e=>{if(e.target.id==='srow'&&e.key==='Enter'){quickAdd(e.target.value);e.target.value=''}});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.food;if(k){const v=parseAmt(e.target.value);if(typeof v!=='number')return;change(()=>{if(k in T.food.meals)T.food.meals[k]=v;else T.food[k]=v})}});
document.addEventListener('mouseover',e=>{const h=e.target.closest('[data-hov]');if(h&&h.closest('#itin,#ov,#city,.today'))setHover(h.dataset.hov)});
document.addEventListener('mouseout',e=>{const h=e.target.closest('[data-hov]');if(h&&h.closest('#itin,#ov')&&!h.contains(e.relatedTarget))setHover(null)});

// ---------- Table: the plan as one grid, a group a day; time, name and price are edited in place ----------
function sheetTable(){const n=tripDays();let h='';const st=cityStarts();
  const row=i=>{const e=eachCost(i),K=KIND[i.kind]||KIND.other,c=cityById(i.city),stt=stInfo(i)[0];
    return `<div class="tg tr" data-item="${i.id}" data-hov="${i.id}"><span class="tgt" data-ed="t" data-id="${i.id}">${i.t||'<i>—</i>'}</span>
      <span class="tgw"><span class="ii" style="--k:${K.fg}">${ic(K.icon,13)}</span><span class="tx"><b data-ed="title" data-id="${i.id}">${esc(i.title)}</b><small>${esc([c&&!c.travel?c.name.split(' · ')[0]:'',/^(booked|paid)$/i.test(stt)?stt:''].filter(Boolean).join(' · '))}</small></span></span>
      <span class="te" data-act="price" data-id="${i.id}">${e==null?'<span class="np">add price</span>':e===0?'free':fmtN(e)}</span></div>`};
  for(let d=1;d<=n;d++){const its=T.items.filter(i=>dayOfItem(i)===d&&inPlan(i)).sort((a,b)=>(a.t||'99').localeCompare(b.t||'99'));const c=cityOnDay(d);
    const tot=its.reduce((a,i)=>a+(eachCost(i)||0),0);
    h+=`<div class="tgd${UI.day===d?' cur':''}" data-act="goday" data-d="${d}"><b>Day ${d}</b><span>${esc(fmtDay(d,{weekday:'short',day:'numeric',month:'short'}))}</span>${c?`<em style="--c:${c.color}">${esc(c.name.split(' · ')[0])}</em>`:''}<strong>${tot?fmtN(tot):''}</strong></div>`;
    h+=its.length?its.map(row).join(''):`<div class="tgnone">Nothing yet</div>`}
  const nd=T.items.filter(i=>i.dOff==null&&!isMove(i)&&!(i.grp&&!isChosen(i)));
  if(nd.length)h+=`<div class="tgd"><b>No date yet</b><span>${ndSub(nd)}</span></div>`+nd.map(row).join('');
  return h}
// a cell becomes an input; Enter or leaving it saves, Escape puts it back
document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('#side [data-ed]');if(!c||c.querySelector('input'))return;e.stopPropagation();e.preventDefault();
  const i=T.items.find(x=>x.id===c.dataset.id);if(!i)return;const k=c.dataset.ed,inp=document.createElement('input');inp.className='tgin';inp.type=k==='t'?'time':'text';inp.value=k==='t'?(i.t||''):i.title;
  const old=c.innerHTML;c.innerHTML='';c.appendChild(inp);inp.focus();if(inp.select)inp.select();let done=false;
  const save=ok=>{if(done)return;done=true;const v=inp.value.trim();if(!ok||(k==='title'&&!v)||v===(k==='t'?(i.t||''):i.title)){c.innerHTML=old;return}
    change(()=>{if(k==='t')i.t=v||null;else i.title=v},{text:(k==='t'?'set the time of ':'renamed ')+i.title,ref:i.id})};
  inp.addEventListener('keydown',ev=>{if(ev.key==='Enter')save(true);if(ev.key==='Escape')save(false);ev.stopPropagation()});inp.addEventListener('blur',()=>save(true));inp.addEventListener('click',ev=>ev.stopPropagation())},true);

// ---------- Trip sheet pieces shared by every tab ----------
function lkHead(){const te=tripEach(),bud=T.budget,plan=T.items.filter(inPlan),unpriced=plan.filter(i=>i.price==null||i.price==='').length,tobook=plan.filter(i=>(i.kind==='train'||i.kind==='flight'||i.kind==='stay')&&!['booked','paid'].includes(i.status)).length;
  const live=T.activity[0]?esc(pname(T.activity[0].by))+' · '+when(T.activity[0].at)+' ago':'Live';
  const segs=[['T','Day'],['P','Place'],['K','Kind'],['U','Person']].map(([k,n])=>`<button class="${UI.sv===k?'on':''}" data-act="sv" data-v="${k}">${n}</button>`).join('');
  const tot=te.total?`<b>${te.total>=1e7?fmtK(te.total):fmtN(te.total)}</b><small>COP each</small>`:`<b>Trip sheet</b>`;
  return {te,bud,unpriced,tobook,html:`<div class="lkbar"><div class="lktot2" title="${live}">${tot}</div>${lkPills(unpriced,tobook)}<button class="lkplus" data-act="menu" aria-label="Add">${ic('plus',18,2.4)}</button></div>
<div class="lkseg"><div class="segs">${segs}</div><button class="lkplus" data-act="xlsx" aria-label="Download the prices as Excel" title="Download the prices as Excel">${ic('download',16,2.2)}</button></div>`}}
function lkPills(unpriced,tobook){return `<span class="lkpills">${unpriced?`<button class="lkp${UI.sf==='un'?' on':''}" data-act="sf" data-f="un">${unpriced} to price${ic('chev',11,2.6)}</button>`:''}${tobook?`<button class="lkp${UI.sf==='bk'?' on':''}" data-act="sf" data-f="bk">${tobook} to book${ic('chev',11,2.6)}</button>`:''}</span>`}
function lkStrip(H){const n=tripDays();const sw=UI.scope;UI.scope='trip';const s=renderScrub(Math.max(300,innerWidth-32));UI.scope=sw;
  return `<div class="rstrip lkstrip"><div class="rsh"><b>${fmtN(H.te.total)} <small style="font-weight:600">COP each</small></b>${lkPills(H.unpriced,H.tobook)}</div><div class="rscrub">${s}</div></div>`}
function lkDayItems(d){const k=i=>(i.dayShift||0)*1440+(toMin(i.kind==='stay'?checkInAt(i):i.t)??1439)-(isWalkHead(i)?.5:0);return T.items.filter(i=>dayOfItem(i)===d&&inPlan(i)).sort((a,b)=>k(a)-k(b))}
function lkAlts(d){const out=[];const gs=new Set(lkDayItems(d).filter(i=>i.grp).map(i=>i.grp));gs.forEach(g=>{const ch=T.items.find(i=>i.grp===g&&isChosen(i));T.items.filter(i=>i.grp===g&&!isChosen(i)&&dayOfItem(i)===d).forEach(i=>out.push([i,(eachCost(i)||0)-(eachCost(ch)||0)]))});return out}
function lkPrice(i){const e=eachCost(i);return `<span class="lkpr" data-act="price" data-id="${i.id}">${e==null?'<span class="np">add price</span>':e===0?'free':fmtN(e)}</span>`}
function lkWday(d){const c=cityOnDay(d);return `<div class="lkwd" data-act="goday" data-d="${d}"><small>${fmtDay(d,{weekday:'short'})}</small><b>${fmtDay(d,{day:'numeric'})}</b><i style="background:${c?c.color:'var(--line-strong)'}"></i></div>`}
function lkNoDate(){const nd=T.items.filter(i=>i.dOff==null&&!isMove(i)&&!(i.grp&&!isChosen(i)));if(!nd.length)return '';
  return `<section class="lknd"><div class="lkndh"><span class="wn">?</span><b>No date yet</b></div><div class="wcards">${nd.map(i=>wcardHTML(i)).join('')}</div></section>`}
// The Trip sheet: cities as sections (the Trip view's rows), days inside them (the Week view's day column and coloured pills)
function lkOpenRun(d,n){const c=cityOnDay(d);let e=d;while(e<n&&!lkDayItems(e+1).length&&cityOnDay(e+1)===c)e++;return [e,c]}
// on a travel day the section already names the route and carries the price: a flight's row shows what is new, its flight numbers and stops
// each day is a card under its city, as in Place: the date and the day's total on top, then one row per thing
function lkDay(d){const its=lkDayItems(d),alts=lkAlts(d),mx=dayMetro(d),mto=new Map(mx.filter(x=>x.b.hm!=='b').map(x=>[x.b.id,x])),mEnd=mx.filter(x=>x.b.hm==='b'),tot=its.filter(i=>i.kind!=='food').reduce((a,i)=>a+(eachCost(i)||0),0)+mx.reduce((a,x)=>a+(x.cop||0),0);
  loadThumbs(its.filter(i=>!isMove(i)&&i.kind!=='stay'&&!(i.photos&&i.photos[0])).map(i=>wkT(i.title)));
  const row=i=>{const K=KIND[i.kind]||KIND.other,mv=isMove(i),sty=i.kind==='stay',nm=sty?'Check in · '+stayShort(i):mv&&i.fnos&&i.fnos.length?i.fnos.join(' · '):i.title,tt=sty?checkInAt(i):i.t,
      sub=mv?(i.fnos&&i.fnos.length?i.title:'')+(i.stops&&i.stops.length?' · via '+i.stops.map(x=>apCity(x.ap)).join(', '):''):(i.sub||K.n);
    const ph=!mv&&i.kind!=='stay'&&(i.photos&&i.photos[0]||THUMB[wkT(i.title)]);
    // a flight or train reads as in the day itinerary: its two ends with their times, joined by the dotted line
    if(mv&&i.from&&i.to)return `<div class="lkr lktk" data-item="${i.id}" data-hov="${i.id}"><span class="lktf" style="--tk:${K.fg}"><span class="tke"><b>${esc(i.from)}</b><small>${esc(i.t||'')}</small></span><span class="tkl"><i></i><span>${ic(K.icon,14,2.2)}</span><i></i></span><span class="tke r"><b>${esc(i.to)}</b><small>${dtArr(i)}</small></span></span><span class="lkrx"><small>${esc([i.fnos&&i.fnos.length?i.fnos.join(' · '):'',i.title].filter(Boolean).join(' · '))}${i.stops&&i.stops.length?' · via '+esc(i.stops.map(x=>apCity(x.ap)).join(', ')):''}</small></span>${lkPrice(i)}</div>`;
    // a walk heads its landmarks, which sit under it; a set time and a place seen only from outside carry a tag
    const wk=walkOf(i),head=isWalkHead(i),tg=(i.fixed?'<em class="tag fx">Fixed time</em>':'')+(i.view?'<em class="tag vw">From outside</em>':'')+(head?'<em class="tag wk">Walk · '+walkKids(i).length+' stop'+(walkKids(i).length===1?'':'s')+'</em>':'');
    return `<div class="lkr${wk?' lkwk':''}" data-item="${i.id}" data-hov="${i.id}">${ph?`<span class="lkph" style="background-image:url('${esc(String(ph).replace(/\/\d+px-/,'/120px-'))}')"></span>`:`<span class="ii" style="--k:${K.fg}">${ic(K.icon,14)}</span>`}<span class="lkrx"><b>${tt?`<i>${esc(tt)}${i.dayShift?'<sup>+'+i.dayShift+'</sup>':''}</i>`:''}${esc(nm)}</b>${sub||tg?`<small>${tg}${esc(sub)}</small>`:''}</span>${lkPrice(i)}</div>`};
  const mrow=x=>{const r=metroRow(x);return `<div class="lkr lkmx"><span class="ii" style="--k:${KIND.ride.fg}">${ic('metro',14)}</span><span class="lkrx"><b>${esc(r.name)}</b><small>${esc(r.sub)}</small></span><span class="lkpr">${r.each==null?'<span class="np">no fare</span>':fmtN(r.each)}</span></div>`};
  return `<div class="lkday${UI.day===d?' cur':''}" data-sd="${d}"><div class="lkdh" data-act="goday" data-d="${d}"><b>${esc(fmtDay(d,{weekday:'short',day:'numeric',month:'short'}))}</b>${tot&&its.filter(i=>eachCost(i)).length+mx.length>1?`<span>${fmtN(tot)}</span>`:''}</div>
    ${(()=>{const b=foodDayBudget(d);return b?`<div class="lkfd">${foodBar(foodDayMeals(d),b,'Food today · each')}</div>`:''})()}
    ${(()=>{const sg=daySugs(d),key=x=>(x.dayShift||0)*1440+(toMin(x.t)??1439),sk=x=>toMin(x.sugT)??1439;
      const srow=i=>{const K=KIND[i.kind]||KIND.other,e=eachCost(i),on=sugCounts(i),fd=i.kind==='food';
        return `<div class="lkr lksg${on?' on':''}" data-item="${i.id}" data-hov="${i.id}"><span class="ii" style="--k:${K.fg}">${ic(K.icon,14)}</span><span class="lkrx"><b>${i.sugT?`<i>${esc(i.sugT)}</i>`:''}${esc(i.title)}</b><small>Suggestion${i.grp?' · option '+esc(i.alt||'')+' of '+groupItems(i.grp).length:''}${fd?(on?' · counts in the food budget':' · not counted'):''}${i.sub?' · '+esc(i.sub):''}</small></span><span class="lkpr">${e?(on?'':'≈ ')+fmtN(e):''}</span><span class="lksgx">${fd?`<button class="lksgc${on?' on':''}" role="checkbox" aria-checked="${on}" data-act="sugon" data-id="${i.id}" aria-label="Count it in the food budget" title="${on?'Counts in the food budget · untick to leave it out':'Not counted · tick to count it in the food budget'}"><i>${on?ic('check',11,3):''}</i></button>`:''}<button class="chip lksga" data-act="sugadd" data-id="${i.id}">Add</button></span></div>`};
      // each suggestion sits among the day's plans at its time, before anything planned at the same minute or later
      let out='',k=0;// the ride into a walk sits above the walk, not between the walk and its first landmark
      const fk=new Map(its.filter(isWalkHead).map(w=>{const f=walkKids(w)[0];return [w.id,f&&f.id]})),skip=new Set(fk.values());
      its.forEach(i=>{while(k<sg.length&&sk(sg[k])<key(i)){out+=srow(sg[k]);k++}const mk=fk.has(i.id)?fk.get(i.id):skip.has(i.id)?null:i.id;out+=(mk&&mto.has(mk)?mrow(mto.get(mk)):'')+row(i)});
      while(k<sg.length){out+=srow(sg[k]);k++}return out+mEnd.map(mrow).join('')})()}
    ${alts.map(([i,dl])=>`<div class="lkopt" data-act="choose" data-g="${i.grp}" data-a="${i.alt}"><span class="wol">${i.alt}</span><span class="lkt">${esc(i.kind==='stay'?'Other stay · '+stayShort(i):i.sub||i.title)}</span><em style="color:${dl<0?'var(--ok-ink)':'var(--muted)'}">${dl?(dl>0?'+':'−')+fmtN(Math.abs(dl)):''}</em></div>`).join('')}</div>`}
function lkOpen(d,e,c){const cnt=e-d+1,open=c&&c.open;
  return `<button class="lkfree2${UI.day>=d&&UI.day<=e?' cur':''}" data-sd="${d}" data-sd2="${e}" data-act="${open?'cityday':'goday'}" data-d="${d}"><span><b>${esc(cnt>1?fmtSpan(d,e):fmtDay(d,{weekday:'short',day:'numeric',month:'short'}))}</b><small>${open?'No city yet':'Nothing planned yet'}</small></span>${ic('plus',14,2.6)}</button>`}
// a city's typical stay price and its food allowance are in the total, so they are shown under the city, one tap from changing them
function foodSub(c){const f=T.food,base=c.nights*foodRate(),ov=Math.max(0,cityFood(c)-base);
  return (f.mode==='day'?fmtN(f.perDay)+' a day each':'breakfast, lunch and dinner each')+' · planned meals come out of it'+(ov?' · '+fmtN(ov)+' over it':'')+' · estimate'}
// the food allowance as a bar: what the planned meals use of it, and what is left (or how far over)
function foodBar(used,budget,label){const left=budget-used,pct=budget?Math.min(100,used/budget*100):100;
  return `<div class="fdbar${left<0?' over':''}"><div class="fdt"><span>${label}</span><b>${fmtN(used)} <small>of ${fmtN(budget)}</small></b><em>${left>=0?fmtN(left)+' left':fmtN(-left)+' over'}</em></div><i><s style="width:${pct.toFixed(1)}%"></s></i></div>`}
function lkEst(c){if(c.travel||c.open||!c.nights)return '';const S=stayEach(c),F=cityFood(c);
  const ch=[];if(S.est)ch.push(`<button class="chip" data-act="panel" data-p="stay" data-arg="${c.id}" title="No stay chosen yet: ${c.nights} night${c.nights>1?'s':''} at the typical price for ${esc(c.country||'')} count until one is · tap to compare stays">${ic('bed',13,2.2)}<span>Typical stay</span><b>≈ ${fmtN(S.v)}</b></button>`);
  if(F)ch.push(`<button class="chip" data-act="sv" data-v="K" title="${esc(foodSub(c))} · change it under Kind">${ic('food',13,2.2)}<span>Food</span><b>≈ ${fmtN(F)}</b></button>`);
  const M=metroCityEst(c);if(M)ch.push(`<button class="chip" data-act="sv" data-v="K" title="${esc(metroEstSub(c))}">${ic('metro',13,2.2)}<span>Metro</span><b>≈ ${fmtN(M)}</b></button>`);
  const fb=T.food&&foodCityBase(c)?foodBar(foodMeals(c),foodCityBase(c),'Food, each'):'';
  return ch.length||fb?`<div class="lkest splleg">${ch.join('')}</div>${fb?`<div class="lkfb">${fb}</div>`:''}`:''}
function lkCityHead(c,s,e,its){const n=tripDays();const own=!c.travel&&!c.open&&c.nights;const tot=its.filter(i=>!own||i.kind!=='stay'&&i.kind!=='food').reduce((a,i)=>a+(eachCost(i)||0),0)+(own?stayEach(c).v+cityFood(c)+metroCityEach(c):0),np=its.filter(i=>i.price==null||i.price==='').length;
  const dates=esc(fmtDay(s,{weekday:'short',day:'numeric'}))+(e>s?' – '+esc(fmtDay(e,{weekday:'short',day:'numeric',month:'short'})):' '+esc(fmtDay(s,{month:'short'})));
  const act=c.open?`data-act="cityday" data-d="${s}"`:c.travel&&!c.fixed?`data-act="goday" data-d="${s}"`:`data-act="citycard" data-id="${c.id}" data-d="${s}"`;
  return `<div class="lkch" style="--c:${c.color};--n:${n}" ${act}>${c.travel?`<span class="rnd pl" style="--c:${c.color}">${ic('plane',13,2.2)}</span>`:c.open?`<span class="rnd" style="--c:var(--line-strong)"></span>`:`<span class="rnd" style="--c:${c.color}"></span>`}
    <div class="rtx"><b>${c.open?'Open days':esc(cName(c))}</b><small>${dates}${c.nights&&!c.travel?' · '+c.nights+' night'+(c.nights>1?'s':''):''}</small></div>
    ${tot||np?`<span class="lkctot"><b>${tot?fmtN(tot):''}</b>${np?`<small>${np} to price</small>`:''}</span>`:''}
    ${c.travel?'':`<div class="rtl"><span class="gbar" style="left:${(s-1)/n*100}%;width:${(e-s+1)/n*100}%;--c:${c.color}"></span></div>`}</div>`}
// the way into a city: a booked flight or train is already a row of its day, so only an estimate keeps its chip here
const lkLeg=c=>{const L=legInto(c);return L.items&&L.items.length?'':splLeg(c,L)};
function look4(){const H=lkHead();const n=tripDays();let b='<div class="splroute lkroute">';
  // a stretch of days that share a city: its route chip and photo card (as in Place), then a card per day
  let d=1;while(d<=n){const c=cityOnDay(d);let e=d;while(e<n&&cityOnDay(e+1)===c)e++;
    if(c&&c.id==='home'&&!T.items.some(i=>dayOfItem(i)>=d&&dayOfItem(i)<=e&&inPlan(i))){d=e+1;continue}
    if(c&&c.travel&&!c.open)b+=lkLeg(c);
    else if(c&&!c.open){b+=lkLeg(c);const P=cityParts(c),tot=P.stays+P.food+P.todo+P.metro,ph=cityPhoto(c);
      b+=`<div class="splstop" style="--c:${c.color}"><i class="spldot"></i><div class="splcard" data-act="citycard" data-id="${c.id}" data-d="${d}" role="button">
        <em class="splph" style="${ph?`background-image:url('${esc(ph)}')`:''}"></em>
        <div class="splrow"><span><b>${esc(cName(c))}</b><small>${esc(cityWhen(c))}</small></span><span class="splsum"><b>${fmtN(tot)}</b><small>${c.nights?fmtN(tot/c.nights)+' a night':''}</small></span></div>
        ${tot?splBar(P,tot):''}</div></div>${lkEst(c)}`}
    const busy=x=>lkDayItems(x).length||daySugs(x).length;let k=d;while(k<=e){if(busy(k)){b+=lkDay(k);k++}else{let z=k;while(z<e&&!busy(z+1))z++;b+=lkOpen(k,z,c);k=z+1}}
    d=e+1}
  b+='</div>';
  return `<div class="inner lk">${H.html}<div class="lkbody" id="sbody">${UI.sq||UI.sf?sheetFiltered():b+lkNoDate()}</div></div>`}

// in the sheet, picking a day scrolls the sheet to it
{const g=ACT.goday;ACT.goday=t=>{g(t);if(!(UI.sheet&&UI.sv==='T'&&t.closest&&t.closest('#side')))return;const d=+t.dataset.d;
  setTimeout(()=>{const b=$('#sbody');if(!b)return;const r=[...b.querySelectorAll('[data-sd]')].find(x=>+x.dataset.sd<=d&&d<=+(x.dataset.sd2||x.dataset.sd))||[...b.querySelectorAll('[data-sd]')].filter(x=>+x.dataset.sd<=d).pop();if(r)b.scrollTo({top:r.offsetTop-b.offsetTop,behavior:'smooth'})},40)}}

// a suggestion goes onto its day at its time, and from then on counts like any planned meal
Object.assign(ACT,{sugon:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i)return;const was=sugCounts(i),ti=i.title;
  change(()=>{i.sugOn=!was},{text:(was?'left out of the food budget: ':'counted in the food budget: ')+ti,ref:i.id});render()},sugadd:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i||i.sugDOff==null)return;const ti=i.title;
  change(()=>{i.dOff=+i.sugDOff;if(i.sugT&&!i.t)i.t=i.sugT;i.status='chosen';if(i.grp)T.choice[i.grp]=i.alt},{text:'added '+ti+' to its day'});render();toast(ti+' is on the day now')}});
