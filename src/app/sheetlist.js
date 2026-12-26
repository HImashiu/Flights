// ---------- the lists of the trip sheet: the kinds, one kind on its own page, what has no price, what is not booked ----------
// A list is made of rows {i the item, v what it costs one person (null: no price yet, 0: free), own: counts for me, d the day, c the city,
// n the name, t minutes}. shList draws any of them: filtered (UI.kf), and in the order picked in its menu (UI.so).
const KG=[['Flights','plane',i=>i.kind==='flight'],['Trains','train',i=>i.kind==='train'],['Stays','bed',i=>i.kind==='stay'],['Food','food',i=>i.kind==='food'],
  ['Tickets and sights','sight',i=>i.kind==='place'||i.kind==='walk','Tickets'],['Getting around','taxi',i=>i.kind==='ride'],['Metro','metro',()=>false],
  ['Shopping and own items','bag',i=>i.kind==='shop','Shopping'],['Ideas and other','idea',i=>['idea','note','other','photo'].includes(i.kind)]];
const kgOf=n=>KG.find(g=>g[0]===n),shShort=n=>n.length>15?kgOf(n)[3]||n:n;
const kindOf=n=>KIND[({Flights:'flight',Trains:'train',Stays:'stay',Food:'food',Metro:'ride','Getting around':'ride','Tickets and sights':'place','Shopping and own items':'shop','Ideas and other':'idea'})[n]]||KIND.other;
// which page the sheet is on: a kind (UI.kd), or what is left to price or to book (UI.sf); null on the four tabs
const shPage=()=>UI.sf||(UI.sv==='K'&&UI.kd?'kd':null);
const shMine=i=>sharers(i).includes(ME);
const shIt=i=>({i,v:eachCost(i),own:shMine(i),d:dayOfItem(i),c:cityById(i.city),n:i.kind==='stay'?stayShort(i):i.title||'',t:toMin(i.kind==='stay'?checkInAt(i):i.t)});
const toBook=i=>(i.kind==='train'||i.kind==='flight'||i.kind==='stay')&&!['booked','paid'].includes(i.status);
const mealCounts=i=>i.kind==='food'&&(inPlan(i)&&sugDayOf(i)==null||sugCounts(i));

// what each kind costs one person; they add up to the trip's total
function shKinds(te){const sum=f=>T.items.filter(i=>f(i)&&inPlan(i)&&shMine(i)).reduce((a,i)=>a+(eachCost(i)||0),0),fl=sum(kgOf('Flights')[2]);
  const V={Flights:fl,Trains:Math.max(0,te.moves+te.est-fl)+sum(i=>i.trip&&i.kind==='train'),Stays:te.stays,Food:te.food,Metro:te.metro};
  return KG.map(([n,icn,is,s])=>({n,icn,s,v:n in V?V[n]:sum(is),its:T.items.filter(is),col:kindOf(n).fg}))}
// a kind in a few words: what is planned, and what still needs a price
function shKindSub(o){if(o.n==='Stays')return stayGroupSub();
  if(o.n==='Metro'){let r=0;for(let d=1;d<=tripDays();d++)r+=dayMetro(d).length;const e=T.cities.reduce((a,c)=>a+(metroCityEst(c)?metroEstDays(c):0),0);return r+' ride'+(r===1?'':'s')+(e?' · '+e+' day'+(e===1?'':'s')+' estimated':'')}
  if(o.n==='Food'){const {cn,jp}=foodDays(),ov=foodOverAll();return cn+jp+' days'+(ov?' · '+fmtN(ov)+' over':T.food.mode==='day'?' · daily allowance':' · 3 meals a day')}
  const on=o.its.filter(inPlan),un=on.filter(i=>eachCost(i)==null).length;return on.length+' planned'+(un?' · '+un+' to price':'')}

// ---- the menu of orders ----
// every list has its own: the kinds (o), a kind's things (k), the days (t), the cities (p)
const SHS={day:['By day','cal','By day'],city:['By city','pin','By city'],hi:['Highest first','sort','Highest price first'],lo:['Lowest first','sort','Lowest price first'],az:['A to Z','list','Name, A to Z']};
const SHO={o:['hi','lo','az'],k:['day','city','hi','lo','az'],f:['day','hi','lo','az'],t:['day','hi','lo'],p:['day','hi','lo','az']};
const shSo=f=>{const v=(UI.so||{})[f==='f'?'k':f];return SHO[f].includes(v)?v:SHO[f][0]};
const shSoN=(f,v,k=0)=>v==='day'&&f==='p'?'By route':v==='day'&&f==='t'?'By date':k&&(f==='o'||f==='p'||f==='t')?SHS[v][2].replace('price','cost'):SHS[v][k];
const shSort=f=>{const n=shSoN(f,shSo(f));return `<button class="chip shso" data-act="shsort" data-f="${f}" aria-haspopup="listbox" aria-label="Order: ${n}">${ic('sort',14,2.2)}${n}${ic('down',11,2.6)}</button>`};
const shOrder=(L,s,v,n)=>s==='az'?L.sort((a,b)=>n(a).localeCompare(n(b))):s==='hi'?L.sort((a,b)=>v(b)-v(a)):s==='lo'?L.sort((a,b)=>v(a)-v(b)):L;

// ---- Kind: the mosaic, and under it every kind with its bar on one scale ----
function sheetKind(C){const te=C.te,L=shKinds(te),mx=Math.max(1,...L.map(o=>o.v),...L.map(o=>(T.kindBudget||{})[o.n]||0));
  const row=o=>{const b=(T.kindBudget||{})[o.n],p=o.v/te.total*100;
    return `<button class="shkr" id="kr-${o.n.replace(/\W/g,'')}" data-act="shkind" data-k="${esc(o.n)}" style="--k:${kindOf(o.n).v}"><span class="ii">${ic(o.icn,17)}</span><span class="shkx"><b>${esc(o.n)}</b><b>${o.v?fmtN(o.v):'0'}</b></span><span class="shkb"><i style="width:${(o.v/mx*100).toFixed(1)}%"></i>${b?`<s style="left:${(b/mx*100).toFixed(1)}%"></s>`:''}</span><span class="shkx"><small>${esc(shKindSub(o))}</small><small${b&&o.v>b?' class="over"':''}>${b?(o.v>b?fmtK(o.v-b)+' over ':fmtK(b-o.v)+' left of ')+fmtK(b):p&&p<1?'under 1%':Math.round(p)+'%'}</small></span></button>`};
  return shMosaic(L,te.total)+`<div class="shtb">${shSort('o')}</div><div class="shks">${shOrder(L.slice(),shSo('o'),o=>o.v,o=>o.n).map(row).join('')}</div>`}

// ---- the head of a page: the way back, what it is, what it adds up to; it takes the place of the tabs and stays in sight ----
function shPgHead(C){const pg=shPage(),back=`<button class="ib" data-act="shback" aria-label="Back to the sheet">${ic('chevl',20,2.3)}</button>`;
  if(pg!=='kd'){const L=shLeft(pg),un=pg==='un',v=L.reduce((a,i)=>a+(eachCost(i)||0),0),n=L.length;
    return `<div class="shkh" style="--k:var(--ink)">${back}<span class="ii">${ic(un?'wallet':'ticket',17)}</span><span class="shkt"><b>${un?'To price':'To book'}</b><small>${n+(un?' without a price':' not booked yet')}</small></span>${un?n>1?`<button class="pri sm" data-act="price" data-id="${shSorted(L.map(shIt))[0].i.id}">Price them</button>`:'':`<span class="shkv"><b>${fmtN(v)}</b><small>each</small></span>`}</div>`}
  const o=shKinds(C.te).find(x=>x.n===UI.kd),b=(T.kindBudget||{})[o.n],p=o.v/C.te.total*100,over=b&&o.v>b;
  return `<div class="shkh" style="--k:${kindOf(o.n).v}">${back}<button class="shkm" data-act="shkm" aria-haspopup="listbox" title="Go to another kind"><span class="ii">${ic(o.icn,17)}</span><span class="shkt"><b><span>${esc(shShort(o.n))}</span>${ic('down',12,2.6)}</b><small>${p&&p<1?'under 1%':Math.round(p)+'%'} of the trip</small></span></button>
    <span class="shkv"><b>${fmtN(o.v)||'0'}</b><button class="kbud${over?' over':''}" data-act="setkb" data-k="${esc(o.n)}" title="A limit for ${esc(o.n.toLowerCase())}">${b?fmtK(Math.abs(b-o.v))+(over?' over ':' left of ')+fmtK(b):'Set a limit'}</button></span></div>`}
// what is in the plan and has no price (un), or has to be booked and is not (bk)
const shLeft=f=>T.items.filter(i=>inPlan(i)&&(f==='un'?i.price==null||i.price==='':toBook(i)));
const shKeyD=r=>(r.d??999)*H1+(r.t??H1)-(r.i&&isWalkHead(r.i)?.5:0);
const shSorted=R=>R.sort((a,b)=>shKeyD(a)-shKeyD(b));
function sheetLeft(f){const L=shLeft(f);if(!L.length)return `<div class="empty">${ic('check',22,2.4)}<b>${f==='un'?'Everything has a price':'Everything is booked'}</b></div>`;
  return (f==='un'?gFillRow(L):'')+shList(shSorted(L.map(shIt)),{k:f,flat:true,act:f})}

// ---- a kind's page ----
function shRowsOf(n,C){const is=kgOf(n)[2];
  if(n==='Stays'){const st=cityStarts();return T.cities.filter(c=>realCity(c)&&c.nights).map(c=>{const S=stayEach(c),i=cityStay(c);return {stay:1,i,c,d:st[c.id],v:S.v||null,own:true,est:S.est,n:i?stayShort(i):'No hotel chosen yet'}})}
  if(n==='Metro'){const R=[];for(let d=1;d<=C.n;d++)for(const x of dayMetro(d)){const r=metroRow(x);R.push({met:1,d,c:cityOnDay(d),v:r.each,own:true,n:r.name.replace(/^Metro · /,''),s:r.sub})}
    for(const c of T.cities){const v=metroCityEst(c);if(v)R.push({met:1,d:null,c,v,own:true,n:'A guess for '+cityKey(c),s:metroEstSub(c)})}return R}
  if(n==='Food')return shSorted(T.items.filter(mealCounts).map(i=>{const r=shIt(i),s=sugDayOf(i);if(s!=null){r.d=s;r.t=toMin(i.t||i.sugT);r.sug=1}r.c=(r.d!=null&&cityOnDay(r.d))||r.c;return r}));
  const R=T.items.filter(i=>is(i)&&inPlan(i)).map(shIt);
  // a train with no ticket yet counts with a typical fare
  if(n==='Trains')for(const c of T.cities){const L=legInto(c);if(L.v!=null&&L.est)R.push({hop:1,d:cityStarts()[c.id],c,v:L.v,own:true,est:true,n:'To '+cityKey(c),s:L.label})}
  return shSorted(R)}
// the bars above keep only the open kind's money: what it costs each day
function shKd(C){if(shPage()!=='kd')return null;const n=UI.kd,D=Array(C.n+1).fill(0),k={Stays:'stays',Food:'food',Metro:'metro'}[n];
  if(k)C.D.forEach(o=>{if(o)D[o.d]=o[k]});else for(const r of shRowsOf(n,C))if(r.own&&D[r.d]!=null&&r.d)D[r.d]+=r.v||0;
  return {n,D,col:kindOf(n).v,mx:Math.max(1,...D)}}
function sheetKd(C){const n=UI.kd,flat=n==='Stays'||n==='Flights'||n==='Trains',R=shRowsOf(n,C),off=n==='Stays'||n==='Metro'?[]:T.items.filter(i=>kgOf(n)[2](i)&&!inPlan(i)&&!(i.kind==='food'&&mealCounts(i)));
  return (n==='Food'?shFoodBox():'')+shList(R,{k:n,flat,off,C})}
// what a day of food may cost: the allowance the page adds up from
function shFoodBox(){const f=T.food,{cn,jp}=foodDays(),n=cn+jp,ln=(t,k,v)=>`<label class="fdl"><span>${t}</span><input data-food="${k}" data-amt inputmode="decimal" value="${fmtN(v)}"></label>`;
  return `<div class="foodbox"><div class="segs"><button class="${f.mode==='day'?'on':''}" data-act="food" data-m="day">Daily allowance</button><button class="${f.mode==='meal'?'on':''}" data-act="food" data-m="meal">Each meal</button></div>
  ${f.mode==='day'?ln('Each person, each day · '+n+' days','perDay',f.perDay):ln('Breakfast','b',f.meals.b)+ln('Lunch','l',f.meals.l)+ln('Dinner','d',f.meals.d)}</div>`}

// ---- one thing as a row ----
const lkPic=p=>String(p).replace(/\/\d+px-/,'/120px-');
const shPic=i=>i&&(i.photos&&i.photos[0]||THUMB[wkT(i.title)])||'';
// the picture of a place, or its kind's icon until there is one (data-th: put in when it arrives, shPics)
const shFace=i=>{const K=KIND[i.kind]||KIND.other,p=i.kind!=='stay'&&!isMove(i)?shPic(i):i.photos&&i.photos[0];
  return p?`<span class="lkph" style="background-image:url('${esc(lkPic(p))}')"></span>`:`<span class="ii"${['place','walk','shop'].includes(i.kind)?` data-th="${esc(wkT(i.title))}"`:''} style="--k:${K.v}">${ic(K.icon,14)}</span>`};
function shPics(){$$('#sbody [data-th]').forEach(e=>{const u=THUMB[e.dataset.th];if(!u)return;e.className='lkph';e.innerHTML='';e.style.backgroundImage=`url("${lkPic(u)}")`;e.removeAttribute('data-th')})}
// o.when: the day in front, in the lists that are not by day; o.bar: how long it is next to the dearest one; o.act: what can be done from the row
function lkRow(i,o={}){const K=KIND[i.kind]||KIND.other,mv=isMove(i),sty=i.kind==='stay',at=`data-item="${i.id}" data-hov="${i.id}"`,tt=sty?checkInAt(i):i.t||(o.sug?i.sugT:''),lead=[o.when,tt].filter(Boolean).join(' · '),
    only=o.cur&&i.who&&i.who.length<nPeople()?'only '+i.who.map(pname).join(', ')+' · ':'',done=o.cur&&(i.status==='booked'||i.status==='paid')?`<em class="tag wk">${i.status==='paid'?'Paid':'Booked'}</em>`:'';
  const foot=(o.bar!=null?`<span class="shbr"><i style="width:${o.bar.toFixed(1)}%;background:${o.col||K.v}"></i></span>`:'')+(o.act?shActs(i,o.act):''),pr=lkPrice(i,o);
  // a flight or train reads as in the day itinerary: its two ends with their times, joined by the dotted line
  if(mv&&i.from&&i.to)return `<div class="lkr lktk" ${at}${o.sd||''}><span class="lktf" style="--tk:${K.fg}"><span class="tke"><b>${esc(i.from)}</b><small>${esc(i.t||'')}</small></span><span class="tkl"><i></i><span>${ic(K.icon,14,2.2)}</span><i></i></span><span class="tke r"><b>${esc(i.to)}</b><small>${dtArr(i)}</small></span></span><span class="lkrx"><small>${o.when?`<i>${esc(o.when)}</i>`:''}${done}${only}${esc([i.fnos&&i.fnos.length?i.fnos.join(' · '):'',i.title].filter(Boolean).join(' · '))}${i.stops&&i.stops.length?' · via '+esc(i.stops.map(x=>apCity(x.ap)).join(', ')):''}</small>${foot}</span>${pr}</div>`;
  // a walk heads its landmarks, which sit under it; a set time and a place seen only from outside carry a tag
  const nm=sty?(o.cur?'':'Check in · ')+stayShort(i):mv&&i.fnos&&i.fnos.length?i.fnos.join(' · '):i.title,sub=mv?(i.fnos&&i.fnos.length?i.title:i.sub||'')+(i.stops&&i.stops.length?' · via '+i.stops.map(x=>apCity(x.ap)).join(', '):''):(i.sub||K.n),wk=!o.flat&&walkOf(i),kids=isWalkHead(i)?walkKids(i).length:0;
  const tg=done+(i.fixed?'<em class="tag fx">Fixed time</em>':'')+(i.view?'<em class="tag vw">From outside</em>':'')+(kids?`<em class="tag wk">Walk · ${kids} stop${kids===1?'':'s'}</em>`:'')+(o.sug?'<em class="tag sg">Suggestion</em>':'');
  return `<div class="lkr${wk?' lkwk':''}" ${at}${o.sd||''}>${shFace(i)}<span class="lkrx"><b>${esc(nm)}</b>${lead||sub||tg?`<small>${lead?`<i>${esc(lead)}${i.dayShift?'<sup>+'+i.dayShift+'</sup>':''}</i>`:''}${tg}${only}${esc(sub)}</small>`:''}${foot}</span>${pr}</div>`}
// a stay's row carries the whole stay; what one night of it costs is in the day's own tile. o.cur: under it, the price in its own money
function lkPrice(i,o={}){const e=eachCost(i),c=i.kind==='stay'&&cityById(i.city),n=c?hotelNights(c):0,sm=n>1&&e?n+' nights':o.cur&&e&&i.cur&&i.cur!=='COP'?fmtN(i.price)+' '+i.cur:'';
  return `<button class="lkpr" data-act="price" data-id="${i.id}"${e==null?` data-un="${i.id}"`:''} aria-label="Price of ${esc(i.title)}: ${e==null?'add it':e===0?'free':fmtN(e)}">${e==null?'<span class="np">Add price</span>':e===0?'Free':fmtN(e)}${sm?`<small>${sm}</small>`:''}</button>`}
// what can be done without opening it
function shActs(i,k){const b=(a,t,icn)=>`<button class="chip" data-act="${a}" data-id="${i.id}">${ic(icn,13,2.3)}${t}</button>`;let h='';
  if(k==='un'){const p=GD&&gPriceFor(i);if(p)h+=b('shguide',esc(dPriceTxt({v:p.pr,cur:p.pc}))+' in the guide','wallet');h+=b('shfree','It’s free','check')}
  if(k==='bk')h+=b('shbk','Mark as booked','check');if(k==='idea')h+=b('shadd','Add to a day','cal');return h?`<span class="shac">${h}</span>`:''}
// the rows that are not items of their own: a stay with its city, a metro ride, a train without a ticket
const shPlain=(r,o,face,s,more='')=>`<div class="lkr${r.i?'':' lkmx'}"${r.i?` data-item="${r.i.id}" data-hov="${r.i.id}"`:''}${o.sd||''}>${face}<span class="lkrx"><b>${esc(r.n)}</b><small>${s}</small>${o.bar!=null?`<span class="shbr"><i style="width:${o.bar.toFixed(1)}%;background:${o.col}"></i></span>`:''}${more}</span>${r.i?lkPrice(r.i,o):`<span class="lkpr">${r.v==null?'<span class="np">No fare</span>':(r.est?'≈ ':'')+fmtN(r.v)}</span>`}</div>`;
const shInk=(k,icn)=>`<span class="ii" style="--k:${KIND[k].v}">${ic(icn,14)}</span>`;
function shStay(r,o){const c=r.c,i=r.i,s=r.d,n=hotelNights(c),alt=T.items.filter(x=>x.kind==='stay'&&x.city===c.id&&x!==i),F=i&&stayFig(i),lo=alt.map(eachCost).filter(v=>v!=null),ln=lastNightOut(c);
  const sm=[i?F.night!=null?fmtN(F.night)+' a night':'':fmtN(stayRateOf(c))+' a night, typical',i?stayStars(i):'',ln?'last night not booked':''].filter(Boolean).join(' · ');
  return shPlain(r,o,i?shFace(i):shInk('stay','bed'),`<i>${esc(cName(c))}</i>${i&&(i.status==='booked'||i.status==='paid')?`<em class="tag wk">${i.status==='paid'?'Paid':'Booked'}</em>`:''}${esc(fmtSpan(s,s+n))}`,
    `<small>${esc(sm)}</small><span class="shac">${o.act==='bk'&&i?`<button class="chip" data-act="shbk" data-id="${i.id}">${ic('check',13,2.3)}Mark as booked</button>`:''}${i&&!alt.length?'':`<button class="chip" data-act="panel" data-p="stay" data-arg="${c.id}">${ic(alt.length?'swap':'plus',13,2.3)}${alt.length?`Compare ${alt.length}${lo.length?' · from '+fmtK(Math.min(...lo)):''}`:'Add a stay'}</button>`}</span>`)}
function shRow(r,o){if(r.stay)return shStay(r,o);const day=o.when!=null?o.when:'';
  if(r.met)return shPlain(r,{col:KIND.ride.v,...o},shInk('ride','metro'),(day?`<i>${esc(day)}</i>`:'')+esc(r.s));
  if(r.hop)return shPlain(r,{col:KIND.train.v,...o},shInk('train','train'),(day?`<i>${esc(day)}</i>`:'')+esc(r.s));
  return lkRow(r.i,{...o,sug:r.sug})}

// ---- the list ----
const SHF={all:['All',()=>true],un:['To price',r=>r.v==null],bk:['To book',r=>!!r.i&&inPlan(r.i)&&toBook(r.i)],done:['Booked',r=>!!r.i&&['booked','paid'].includes(r.i.status)],cost:['With a price',r=>r.v>0],free:['Free',r=>r.v===0]};
function shList(R,o){const f0=shPage()==='kd'?UI.kf||'all':'all',off=o.off||[],use=f0==='idea'&&off.length?'idea':SHF[f0]&&R.some(SHF[f0][1])?f0:'all',F=o.flat?'f':'k',s=shSo(F);
  const cnt=Object.entries(SHF).map(([k,[n,t]])=>[k,n,R.filter(t).length]).filter(([k,,n])=>k==='all'||n&&n<R.length);if(off.length)cnt.push(['idea','Ideas',off.length]);
  const chips=cnt.length>1&&shPage()==='kd'?`<div class="shfl">${cnt.map(([k,n,c])=>`<button class="chip${use===k?' on':''}" data-act="shfil" data-f="${k}" aria-pressed="${use===k}">${n} <em>${c}</em></button>`).join('')}</div>`:'';
  const L=use==='idea'?off.map(shIt):R.filter(SHF[use][1]),act=o.act||(['un','bk','idea'].includes(use)?use:null);
  loadThumbs([...new Set(L.filter(r=>r.i&&['place','walk','shop'].includes(r.i.kind)&&!(r.i.photos&&r.i.photos[0])).map(r=>wkT(r.i.title)))]);
  return `<div class="shtb">${shSort(F)}${chips}</div>`+(s==='hi'||s==='lo'||s==='az'?shFlat(L,o,s,act):o.flat&&use!=='idea'?shPlainDays(L,o,act):shGroups(L,o,use==='idea'||s==='city'?'city':'day',use,act))}
const shWhen=r=>{const D=r.d!=null&&r.d<999?fmtDay(r.d,{weekday:'short',day:'numeric',month:'short'}):'',c=r.d!=null?cityOnDay(r.d):r.c;return D||(c&&!c.travel?cityKey(c):'No date yet')};
// flights, trains, stays, and what is left to do: one after the other in the order of the trip, each with its day
const shPlainDays=(L,o,act)=>`<div class="shl2">${L.map(r=>shRow(r,{when:shWhen(r),cur:1,act,flat:1,sd:r.d?` data-sd="${r.d}"`:''})).join('')}</div>`;
// by price or by name: one list, with a bar against the dearest; the free ones are one line at the end
function shFlat(L,o,s,act){const z=r=>shRow(r,{when:shWhen(r),cur:1,act,flat:1,bar:s!=='az'&&r.v>0?r.v/mx*100:null,col:kgOf(o.k)?kindOf(o.k).v:r.stay?KIND.stay.v:undefined}),mx=Math.max(1,...L.map(r=>r.v||0));
  if(s==='az')return `<div class="shl2">${shOrder(L.slice(),'az',null,r=>r.n).map(z).join('')}</div>`;
  const P=shOrder(L.filter(r=>r.v>0),s,r=>r.v),U=L.filter(r=>r.v==null),E=L.filter(r=>r.v===0),k='g:'+o.k+':free',on=!!UI.fold[k]||!P.length&&!U.length;
  const rest=o.k==='Food'&&o.C?o.C.te.food-P.reduce((a,r)=>a+(r.own?r.v:0),0):0;
  return `<div class="shl2">${P.map(z).join('')}${rest>1?`<div class="lkr lkmx">${shInk('food','food')}<span class="lkrx"><b>The rest of the allowance</b><small>For the meals you have not planned</small></span><span class="lkpr">${fmtN(rest)}</span></div>`:''}${U.map(z).join('')}${E.length?`<button class="lkr shfr" data-act="fold" data-k="${k}" aria-expanded="${on}">${shStack(E)}<span class="lkrx"><b>${E.length} free</b><small>${esc(E.slice(0,4).map(r=>r.n).join(', '))}</small></span>${ic(on?'down':'chev',14,2.4)}</button>${on?E.map(z).join(''):''}`:''}</div>`}
const shStack=R=>{const p=R.map(r=>r.i&&!isMove(r.i)&&r.i.kind!=='stay'?shPic(r.i):'').filter(Boolean).slice(0,3);return p.length?`<span class="shth">${p.map(u=>`<i style="background-image:url('${esc(lkPic(u))}')"></i>`).join('')}</span>`:'<span></span>'};
// by day or by city, down the line in each city's colour. What a day is about is in sight: what costs something or has no price. The rest
// (what is free, the meals under an allowance, the rides) waits behind the head, which says how much of it there is
function shGroups(L,o,by,use,act){const G=new Map(),n=o.k,C=o.C||SH.C,food=n==='Food',met=n==='Metro',st=cityStarts();
  const put=(k,d,c)=>{if(!G.has(k))G.set(k,{k,d,c,R:[]});return G.get(k)},gone={id:'',name:'No place yet',color:'var(--line-strong)'};
  if(by==='day'){if(use==='all'&&(food||met))for(let d=1;d<=C.n;d++)if(C.D[d][food?'food':'metro']>0)put(d,d,cityOnDay(d));L.forEach(r=>(r.d!=null?put(r.d,r.d,cityOnDay(r.d)):put('x',null,null)).R.push(r))}
  else L.forEach(r=>{const c=(r.d!=null&&cityOnDay(r.d))||r.c,x=c&&!c.open&&(!c.travel||r.d!=null)?c:gone;put(x.id,null,x).R.push(r)});
  const at=g=>by==='day'?g.d??999:g.c===gone?999:st[g.c.id]??998;
  return `<div class="shd">${[...G.values()].sort((a,b)=>at(a)-at(b)).map(g=>{const quiet=r=>food||met?r.v!=null:r.v===0,hid=use==='all'&&!act?g.R.filter(quiet):[],vis=g.R.filter(r=>!hid.includes(r)),fk='g:'+n+':'+g.k,on=!!UI.fold[fk],c=g.c;
    const sum=use==='all'&&food?(by==='day'?g.d?C.D[g.d].food:g.R.reduce((a,r)=>a+(r.v||0),0):realCity(c)?cityFood(c):g.R.reduce((a,r)=>a+(r.v||0),0)):use==='all'&&met&&g.d?C.D[g.d].metro:g.R.reduce((a,r)=>a+(r.own&&r.v||0),0),meals=food?g.R.reduce((a,r)=>a+(r.v||0),0):0,h=hid.length,m=g.R.length;
    const what=food?(m?m+' meal'+(m===1?'':'s')+(use==='all'&&by==='city'&&realCity(c)?', '+fmtK(meals)+' of '+fmtK(c.nights*foodRate()):''):'allowance'):met?(m?m+' ride'+(m===1?'':'s'):'a guess'):use==='idea'?m+' idea'+(m===1?'':'s'):m+(m===1?' thing':' things')+(h&&h<m?', '+h+' free':'');
    const lead=by==='day'?g.d?`<i class="shst">${fmtDay(g.d,{day:'numeric'})}</i>`:'<i class="shst">?</i>':(p=>p?`<i class="shst pic" style="background-image:url('${esc(p)}')"></i>`:`<i class="shst">${ic('pin',14,2.2)}</i>`)(c.id&&dayPhoto(c));
    const nm=by==='day'?g.d?fmtDay(g.d,{weekday:'long'}):'No date yet':cName(c)||c.name,ct=by==='day'&&c&&!c.open?c.travel?cName(c):cityKey(c):'',over=food&&by==='city'&&realCity(c)&&meals>c.nights*foodRate();
    const hd=`${lead}<span class="shdt"><b>${esc(nm)}</b><small>${esc(ct?ct+' · ':'')}<span${over?' class="over"':''}>${what}</span>${h?ic(on?'down':'chev',11,2.8):''}</small></span>${h&&!on&&!vis.length&&!(food&&by==='city')?shStack(hid):'<span></span>'}<span class="shdv"><b>${use==='idea'?'':sum?fmtN(sum):use==='free'||h===m&&m?'Free':''}</b></span>`;
    const rows=(on?g.R:vis).map(r=>shRow(r,{cur:1,act,flat:by!=='day'||!on,when:by==='day'?null:use==='idea'?'':r.d!=null?fmtDay(r.d,{weekday:'short',day:'numeric',month:'short'}):''})).join('');
    return `<section class="shct" style="--c:${c?c.color:'var(--line-strong)'}"><div class="lkday${rows?' on':''}${g.d&&g.d===UI.day?' cur':''}"${g.d?` data-sd="${g.d}"`:by==='city'&&st[c.id]&&c.nights?` data-sd="${st[c.id]}" data-sd2="${st[c.id]+Math.max(0,c.nights-1)}"`:''}>${h?`<button class="lkdh" data-act="fold" data-k="${fk}" aria-expanded="${on}">${hd}</button>`:`<div class="lkdh">${hd}</div>`}${rows?`<div class="shrs">${rows}</div>`:''}</div></section>`}).join('')}</div>`}

// ---- a price ----
// the money a new price is likely to be in: the one of the city it is in
const shCurOf=i=>{if(i.price!=null&&i.price!=='')return i.cur||'COP';const d=dayOfItem(i),c=(d&&cityOnDay(d))||cityById(i.city),k=c&&XPLAND[c.country];return k&&T.rates[k]?k:i.cur||'COP'};
// the amount, its money, who it is for, and what that comes to for each of you. q: where it stands among several to price, one after the other
function priceDlg(i,q){const sty=i.kind==='stay',P=sty?[['night','A night, whole room'],['pnight','A night, each'],['total','Whole stay, all of us'],['each','Whole stay, each']]:[['each','Each person'],['total','All of us']],per0=i.per||'each',g=GD&&gPriceFor(i),d=dayOfItem(i),c=cityById(i.city),cur0=shCurOf(i),has=i.price!=null&&i.price!=='';if(!GD)gdLoad();
  if(!P.some(p=>p[0]===per0))P.push([per0,PERS[per0]||per0]);let per=per0;
  return dlg(`<p class="prw">${esc([d?fmtDay(d):'',c&&!c.travel?cityKey(c):'',i.sub].filter(Boolean).join(' · '))}</p>
    <div class="prr"><label class="fd dlgi"><span>Price</span><input data-amt inputmode="decimal" maxlength="24" autocomplete="off" enterkeyhint="${q?'next':'done'}" placeholder="0" value="${has?(Number.isInteger(+i.price)?fmtN(i.price):i.price):''}"></label><label class="fd dlgi"><span>Currency</span><select>${Object.keys(T.rates).map(k=>`<option${k===cur0?' selected':''}>${k}</option>`).join('')}</select></label></div>
    <div class="owwho" role="group" aria-label="Who the price is for">${P.map(([k,n])=>`<button type="button" data-per="${k}" aria-pressed="${k===per0}">${n}</button>`).join('')}</div>
    <p class="dlgh" aria-live="polite"></p><div class="shac"><button type="button" class="chip" data-fr>${ic('check',13,2.3)}It’s free</button>${g?`<button type="button" class="chip" data-gd>${ic('wallet',13,2.3)}${esc(dPriceTxt({v:g.pr,cur:g.pc}))} in the guide</button>`:''}${has?`<button type="button" class="chip" data-rm>${ic('x',13,2.3)}No price</button>`:''}</div>
    <div class="dlgb"><button type="button" class="sec" data-no>${q?'Stop':'Cancel'}</button>${q&&q.k<q.n-1?'<button type="button" class="sec" data-sk>Skip</button>':''}<button class="pri" data-ok>${q&&q.k<q.n-1?'Save and next':'Save'}</button></div>`,
  {title:(q?`${q.k+1} of ${q.n} · `:'')+(sty?stayShort(i):i.title),cls:'ask price',init(dl,done){const f=dl.querySelector('input'),s=dl.querySelector('select'),ok=dl.querySelector('[data-ok]'),h=dl.querySelector('.dlgh');
    const val=()=>{const p=parseAmt(f.value);return p&&typeof p==='object'?p.v:p},see=()=>{const p=parseAmt(f.value);if(p&&typeof p==='object'&&T.rates[p.cur])s.value=p.cur;const v=val(),bad=f.value.trim()!==''&&typeof v!=='number';ok.disabled=typeof v!=='number';
      const e=typeof v==='number'?eachCost({...i,price:v,cur:s.value,per}):null;h.textContent=bad?'Type an amount, like 1,200 or 85k':e===0?'Free':e!=null?fmtN(e)+' COP each'+(per==='each'?'':' of '+sharers(i).length)+(s.value==='COP'?'':' · 1 '+s.value+' = '+fmtRate(rate(s.value))+' COP'):'\u00a0'};
    const out=o=>done({cur:s.value,per,...o});
    f.addEventListener('input',see);s.addEventListener('change',see);dl.querySelectorAll('[data-per]').forEach(b=>b.onclick=()=>{per=b.dataset.per;dl.querySelectorAll('[data-per]').forEach(x=>x.setAttribute('aria-pressed',x===b));see()});see();
    dl.querySelector('form').addEventListener('submit',e=>{e.preventDefault();if(!ok.disabled)out({price:val()})});
    dl.querySelector('[data-no]').onclick=()=>done(null);const on=(q,fn)=>{const b=dl.querySelector(q);if(b)b.onclick=fn};
    on('[data-sk]',()=>done({skip:1}));on('[data-fr]',()=>out({price:0}));on('[data-rm]',()=>done({price:null}));on('[data-gd]',()=>out({price:g.pr,cur:g.pc,per:'each'}));
    requestAnimationFrame(()=>{f.focus();f.select()})}})}
const shSetPrice=(id,p)=>{const i=T.items.find(x=>x.id===id);if(!i)return;change(()=>{i.price=p.price;if(p.price!=null){i.cur=p.cur;i.per=p.per}},{text:'priced '+i.title,ref:i.id})};

Object.assign(ACT,{
  // from a list of what has no price, saving one goes on to the next
  price:async t=>{const id=t.dataset.id,run=UI.sf==='un'||shPage()==='kd'&&UI.kf==='un',L=run?$$('#sbody .lkpr[data-un]').map(e=>e.dataset.un):[id],Q=L.includes(id)?L.slice(L.indexOf(id)):[id];
    for(let k=0;k<Q.length;k++){const i=T.items.find(x=>x.id===Q[k]);if(!i)continue;const r=await priceDlg(i,Q.length>1?{k,n:Q.length}:null);if(!r)return;if(!r.skip)shSetPrice(i.id,r)}
    if(Q.length>1&&!shLeft('un').length)toast('Everything has a price')},
  shfree:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i)return;shSetPrice(i.id,{price:0,cur:shCurOf(i),per:i.per||'each'});toast(i.title+' is free',true)},
  shguide:t=>{const i=T.items.find(x=>x.id===t.dataset.id),p=i&&gPriceFor(i);if(!p)return;shSetPrice(i.id,{price:p.pr,cur:p.pc,per:'each'});toast(i.title+' · '+dPriceTxt({v:p.pr,cur:p.pc}),true)},
  shbk:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i)return;change(()=>{i.status='booked'},{text:'booked '+i.title,ref:i.id});toast('Booked',true)},
  shadd:t=>{const id=t.dataset.id,i=T.items.find(x=>x.id===id);if(!i)return;const c=cityById(i.city),s=c&&cityStarts()[c.id],D=[];for(let d=1;d<=tripDays();d++){const x=cityOnDay(d);if(x&&!x.travel&&!x.open&&(!realCity(c)||x===c||d===s+c.nights))D.push(d)}
    selMenu(t,D.map(d=>{const n=lkDayItems(d).length;return {v:d,b:fmtDay(d),s:cityKey(cityOnDay(d))+' · '+(n?n+' thing'+(n===1?'':'s'):'nothing yet')}}),d=>{ACT.putday({dataset:{id,d}});toast('On '+fmtDay(d),true)})},
  shsort:t=>{const f=t.dataset.f;selMenu(t,SHO[f].map(v=>({v,i:ic(SHS[v][1],15,2.1),b:shSoN(f,v,2),on:v===shSo(f)})),v=>{UI.so={...UI.so,[f==='f'?'k':f]:v};render();const b=$(`#sbody [data-act=shsort][data-f="${f}"]`);if(b)b.focus({preventScroll:true})})},
  shfil:t=>{const x=$('.shfl'),l=x?x.scrollLeft:0;UI.kf=t.dataset.f;render();const n=$('.shfl');if(n){n.scrollLeft=l;const b=n.querySelector('.on');b&&b.focus({preventScroll:true})}},
  // a kind opens as a page of its own, with the dark head rolled away so the list has the room
  shkind:t=>{const b=$('#sbody');if(b&&!shPage())SH.y=b.scrollTop;UI.sv='K';UI.sf=null;UI.kd=t.dataset.k;UI.kf='all';render();shGoTop(b?b.scrollTop:0)},
  shkm:t=>selMenu(t,shKinds(tripEach()).map(o=>({v:o.n,i:ic(o.icn,16,2),b:o.n,s:fmtK(o.v),on:o.n===UI.kd})),v=>ACT.shkind({dataset:{k:v}})),
  shback:()=>{UI.kd=null;UI.sf=null;render();const n=$('#sbody');if(n)n.scrollTop=SH.y||0;SH.y=0},
  sf:t=>{const b=$('#sbody');if(b&&!shPage())SH.y=b.scrollTop;const on=UI.sf!==t.dataset.f;UI.sf=on?t.dataset.f:null;render();if(on)shGoTop(0)}
});
const shGoTop=y=>{const n=$('#sbody'),h=n&&n.querySelector('.shh');if(!h)return;n.scrollTop=Math.min(y,h.offsetHeight);requestAnimationFrame(()=>n.scrollTo({top:h.offsetHeight,behavior:'smooth'}))};
