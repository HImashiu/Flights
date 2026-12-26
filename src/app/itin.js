// ---------- itinerary ----------
// Every row is in local time: where you are that day. The hours start at 06:00, or earlier when something in view
// happens before then (a 00:05 departure, a flight landing at 04:35), so its start and end are on the scale.
// blocks picked together (shift-click, or hold and let go on a phone); not saved, only this screen
const mselOn=id=>!!(UI.msel&&UI.msel.includes(id));
function mselToggle(id){const a=UI.msel||[];UI.msel=a.includes(id)?a.filter(x=>x!==id):[...a,id];render()}
// what can go in a day plan: things to do, not flights, stays or rides between cities
const mselOk=i=>i&&!i.grp&&i.kind!=='flight'&&i.kind!=='stay'&&i.kind!=='ride'&&!isMove(i);
function mselSync(){UI.msel=(UI.msel||[]).filter(id=>T.items.some(i=>i.id===id));let b=$('#msel');const n=UI.msel.length;
  const it=$('#itin');if(!n||!it||!it.offsetParent){b&&b.remove();return}
  if(!b){b=document.createElement('div');b.id='msel';b.className='mselbar';document.body.appendChild(b)}
  b.innerHTML=`<b>${n} picked</b><button class="sec sm" data-act="mselclear">Clear</button><button class="pri sm" data-act="mselplan">${ic('cal',14,2.2)} Make a day plan</button>`}
Object.assign(ACT,{
  mselclear:()=>{UI.msel=[];render()},
  // the picked stops become one day plan, in the order they happen, on the day of the first one
  mselplan:async()=>{const its=(UI.msel||[]).map(id=>T.items.find(i=>i.id===id)).filter(mselOk).sort((a,b)=>(dayOfItem(a)??99)-(dayOfItem(b)??99)||(toMin(a.t)??0)-(toMin(b.t)??0));
    if(!its.length){toast('Flights, stays and rides can’t go in a day plan',true);return}
    const c=cityById(its[0].city);if(!c||!realCity(c)){toast('Put these in a city first',true);return}
    if(its.some(i=>i.city!==c.id)){toast('Pick stops in one city: a day plan is one day in one place',true);return}
    const v=await ask({title:'New day plan',label:'Name',value:'A day in '+c.name.split(' · ')[0],ok:'Create'});if(!v)return;const id=uid(),d=its.map(dayOfItem).find(x=>x!=null),left=(UI.msel||[]).length-its.length;
    change(()=>{T.plans=Object.assign({},T.plans||{});T.plans[id]={n:v.trim(),c:c.id};its.forEach((i,k)=>{i.pl=id;i.po=k});
      if(d!=null){const tm=planTimes(its);its.forEach((i,k)=>{placeOnDay(i,d);i.t=toHHMM(tm[k])})}},{text:'made the day plan '+v.trim()+' from '+its.length+' stops'});
    UI.msel=[];UI.plId=id;openModal('plan');toast(v.trim()+' · '+its.length+' stop'+(its.length===1?'':'s')+(left?' · '+left+' left out (flights, stays, rides)':''),true)}});
let H0=6*60;const H1=24*60,NH=()=>(H1-H0)/60;
// the hours start at the first stop (6:00 at the latest). A flight or train already under way then is cut at the edge and says when it left,
// so one flight just after midnight does not squeeze the whole week
function hourStart(days){let m=6*60;for(const d of days){for(const i of T.items)if(dayOfItem(i)===d&&i.t&&(!i.grp||isChosen(i))){const s=toMin(i.t);if(s!=null&&!(isMove(i)&&s+(i.dur||60)>=6*60+45))m=Math.min(m,s)}for(const x of landOn(d))if(x.end<6*60+45)m=Math.min(m,x.end-30)}return clamp(Math.floor(m/60)*60,0,6*60)}
// on a phone the day column narrows and the hours get room: the timeline scrolls sideways under the fixed day column
const PH=()=>innerWidth<=820,LB=()=>PH()?56:156,PITCH=()=>PH()?40:29,BH=()=>PH()?34:24;
const hzMin=()=>Math.max(.15,(innerWidth-LB()-12)/(NH()*88));
const HRS=()=>{const a=H0/60,n=NH();if(!PH()&&!zd())return Array.from({length:n+1},(_,k)=>k+a).filter(h=>h%3===0||(h===a&&a%3===1));const hp=ixW()/n,st=hp<40?3:hp<64?2:1;return Array.from({length:n},(_,k)=>k+a).filter(h=>h%st===0)};
// on the desktop the hours fit the width (1×) and stretch up to 4× (pinch, Ctrl and scroll, or − and +); the day column stays put
const HZD=4,zd=()=>!PH()&&(UI.hzd||1)>1.01;
function ixW(){if(PH())return NH()*88*Math.max(hzMin(),UI.hz||1);const b=$('#ibody');return Math.max(400,(b?b.clientWidth:900)-LB()-8)*clamp(UI.hzd||1,1,HZD)}
const tX=m=>LB()+(clamp(m,H0,H1)-H0)/(H1-H0)*ixW();
const xT=x=>H0+(x-LB())/ixW()*(H1-H0);
function winDays(){const n=tripDays();if(UI.scope==='day')return [UI.day];if(UI.scope==='city'){const c=cityOnDay(UI.day);const s=cityStarts()[c.id];return Array.from({length:Math.max(c.nights,0)+1},(_,k)=>s+k).filter(d=>d<=n)}
  const [s,len]=UI.win;return Array.from({length:len},(_,k)=>s+k).filter(d=>d>=1&&d<=n)}
// the room a stop takes in its lane on the desktop: a name that does not fit its block stands beside it
const wNm=i=>i.kind==='stay'?stayShort(i):i.title;
const wOut=(i,w)=>!PH()&&!isMove(i)&&w<96&&w<scrubW(wNm(i),12)+34,wTake=(i,w)=>wOut(i,w)?w+Math.min(92,scrubW(wNm(i),12))+12:w;
function wbox(i,y,opts={}){const K=KIND[i.kind]||KIND.other;const m=toMin(i.t);const x=tX(m),w=Math.max(tX(m+(i.dur||60))-x,26);const chosen=!i.grp||isChosen(i),pre=m!=null&&m<H0,ar=isMove(i)?mvArr(i):null;
  const zf=i.kind==='flight'&&fTz(i.from,dayOfItem(i)||1)!=null&&fTz(i.from,dayOfItem(i)||1)!==fTz(i.to,dayOfItem(i)||1);const out=wOut(i,w),short=!out&&w<56;const cls=['wb',pre?'pre':'',m+(i.dur||60)>H1?'cont':'',chosen?'':'ghost',UI.sel===i.id||mselOn(i.id)?'sel':'',short?'ic1':'',out?'icw':'',i.status==='idea'&&!i.grp?'idea':''].join(' ');
  const end=m+(i.dur||60);const za0=fTz(i.from,1),tk=(i.stops||[]).map(x=>{const zs=fTz(x.ap,1),a=toMin(x.arr);return a==null||za0==null||zs==null||m==null?null:tX(m+(x.dArr||0)*1440+a-zs-(m-za0))-tX(m)}).filter(px=>px!=null&&px>w-80&&px<w-4);
  const cont=end>H1?`<i class="wcont"${tk.length?` style="margin-right:${Math.round(w-Math.min(...tk)+2)}px"`:''}>${ar?`${i.kind==='flight'?'lands':'arrives'} ${fmtDay(dayOfItem(i)+ar.dp,{weekday:'short'})} ${ar.t}${zf?' '+esc(apCity(i.to))+' time':''}`:'next day'}</i>`:'';
  const bg=i.kind==='train'&&chosen?'#E8590C':K.bg,fg=i.kind==='train'&&chosen?'#fff':`color-mix(in srgb,${K.fg} 72%,var(--ink))`;
  return `<div class="${cls}" style="left:${x}px;top:${y}px;width:${w}px;background:${bg};color:${fg};${i.status==='idea'&&!i.grp?'opacity:.85':''}" data-item="${i.id}" data-hov="${i.id}" data-drag="item" title="${esc(i.title)}${i.t?' · '+i.t:''}">${ic(K.icon,12,2.2)}<span>${esc(wNm(i))}${isMove(i)&&i.dur?` <small style="opacity:.8;font-weight:500">${zf?i.t+' '+esc(apCity(i.from))+' time · ':pre?i.t+' · ':''}${durTxt(i.dur)}</small>`:''}</span>${cont}${(i.stops||[]).map(x=>{const za=fTz(i.from,1),zs=fTz(x.ap,1),a=toMin(x.arr),dd=toMin(x.dep);if(a==null||za==null||zs==null||m==null)return '';const off=(x.dArr||0)*1440+a-zs-(m-za),lay=dd!=null?((dd-a)%1440+1440)%1440:0;const px=tX(m+off)-tX(m),pw=Math.max(5,tX(m+off+lay)-tX(m+off));return px>28&&px<w-4?`<i class="wstop" style="left:${px.toFixed(1)}px;width:${Math.min(pw,w-4-px).toFixed(1)}px" title="${esc(apCity(x.ap))}${lay?' · '+durTxt(lay)+' between flights':''}"></i>`:''}).join('')}<i class="rz" data-drag="rz"></i></div>${out?(()=>{const r=Math.min(opts.room??240,LB()+ixW()-x-w)-9,l=(opts.left??0)-9,lt=r<72&&l>r;return `<span class="wbn${lt?' lt':''}" data-item="${i.id}" data-hov="${i.id}" style="${lt?`right:calc(100% - ${x-5}px);max-width:${Math.min(l,240)}px`:`left:${x+w+5}px;max-width:${Math.max(30,Math.min(r,240))}px`};top:${y}px">${esc(wNm(i))}</span>`})():''}`}
function lanesFor(list,init=[]){const L=init.slice();const out=new Map();list.sort((a,b)=>toMin(a.t)-toMin(b.t));for(const i of list){const s=toMin(i.t),w0=(i.dur||60)/(H1-H0)*ixW(),wd=wTake(i,PH()&&w0<56?26:Math.max(26,w0)),e=s+Math.floor((wd-2)/ixW()*(H1-H0));let k=0;while(L[k]!=null&&L[k]>s)k++;L[k]=e;out.set(i.id,k)}return {lanes:Math.max(L.length,1),at:out}}
// a soft grey path along the day: thin between things, swelling smoothly around each one
function laneRiver(bx,cy){const x0=LB(),x1=LB()+ixW(),S=3,n=Math.ceil((x1-x0)/S)+1,base=2.5,pad=5,reach=16;
  const up=new Float32Array(n).fill(cy-base),dn=new Float32Array(n).fill(cy+base);
  for(const [a,b,t,bt] of bx){const i0=Math.max(0,Math.floor((a-reach-x0)/S)),i1=Math.min(n-1,Math.ceil((b+reach-x0)/S));for(let k=i0;k<=i1;k++){up[k]=Math.min(up[k],t-pad);dn[k]=Math.max(dn[k],bt+pad)}}
  const blur=(A,r)=>{for(let p=0;p<3;p++){const B=Float32Array.from(A);for(let k=0;k<n;k++){let s=0,c=0;for(let j=Math.max(0,k-r);j<=Math.min(n-1,k+r);j++){s+=B[j];c++}A[k]=s/c}}};blur(up,4);blur(dn,4);
  const P=(A,rev)=>{const idx=[...Array(n).keys()];if(rev)idx.reverse();return idx.map(k=>`${(x0+k*S).toFixed(1)},${A[k].toFixed(1)}`).join(' L')};
  return `<svg class="lriver" width="${x1+8}" height="${Math.max(...dn)+8}" aria-hidden="true"><path d="M${x0},${cy} L${P(up)} L${x1},${cy} L${P(dn,1)} Z" /></svg>`}
// A flight or train that runs past midnight is also on the day (or days) after: until it lands, in the local time where it lands.
function landOn(d){const out=[];for(const i of T.items){if(!isMove(i)||(i.grp&&!isChosen(i))||!i.t||!i.dur)continue;const d0=dayOfItem(i);if(d0==null||d0>=d)continue;
  const A=mvArr(i).e,k=d-d0;if(A>k*1440)out.push({i,end:Math.min(A-k*1440,1440),last:A<=(k+1)*1440,first:k===1})}return out}
// an empty day's button starts after an overnight flight lands
const wx0=d=>landOn(d).reduce((m,x)=>Math.max(m,tX(x.end)+(x.last&&tX(x.end)-LB()<240?196:8)),LB());
// sunset on a week row: a thin dashed line at its time
const wSun=d=>{const ss=sunsetOn(d);return ss!=null&&ss>H0&&ss<H1?`<i class="wsun" style="left:${tX(ss)}px" title="Sunset ${toHHMM(ss)}"></i>`:''};
function dayRow(d){const c=cityOnDay(d);const its=T.items.filter(i=>dayOfItem(i)===d&&catOn(i.kind));const st=cityStarts();
  const main=its.filter(i=>(!i.grp||isChosen(i))&&i.t).map(i=>i.kind==='stay'?{...i,t:checkInAt(i)}:i),untimed=its.filter(i=>!i.t&&(!i.grp||isChosen(i))),opts=its.filter(i=>i.grp&&!isChosen(i)&&LAYERS.options&&!(PH()&&UI.scope==='week')&&(PH()||UI.wopt===d));
  // a flight still landing from the night before holds the top lane only until it lands; what comes after shares it
  const air=landOn(d).filter(x=>catOn(x.i.kind));
  const LW=180,lout=x=>x.last&&tX(x.end)-LB()<LW+60;const {lanes,at}=lanesFor(main.slice(),air.map(x=>x.end+(lout(x)?Math.ceil((LW+8)/ixW()*(H1-H0)):0)));const og=[...new Set(opts.map(i=>i.grp+':'+i.alt))];
  let y=8,h='';const bx=[];
  air.forEach((A,k)=>{const {i,end,last}=A;const t=y+k*PITCH(),K=KIND[i.kind]||KIND.other,x=LB(),w=Math.max(tX(end)-x,26),bg=i.kind==='train'?'#E8590C':K.bg,fg=i.kind==='train'?'#fff':K.fg;bx.push([x,x+w,t,t+BH()+2]);
    const d0=dayOfItem(i)||1,za=i.kind==='flight'?fTz(i.from,d0):null,zb=i.kind==='flight'?fTz(i.to,d0):null,dz=za!=null&&zb!=null?zb-za:0,zn=dz?' '+esc(apCity(i.to))+' time':'',lt=toHHMM(end%1440),out=lout(A);
    const note=last?`lands ${lt}${zn}`:dz?`in the air · clocks go ${durTxt(Math.abs(dz))} ${dz>0?'ahead':'back'}`:'in the air';
    h+=`<div class="wb air" style="left:${x}px;top:${t}px;width:${w}px;background:${bg};color:${fg}" data-item="${i.id}" data-hov="${i.id}" title="${esc(i.title)} · ${note}">${ic(K.icon,12,2.2)}${out?'':`<span>${esc(i.title)} <small style="opacity:.8;font-weight:500">${note}</small></span>`}</div>`;
    if(out)h+=`<span class="wland" style="left:${x+w+6}px;top:${t}px;height:${BH()}px" data-item="${i.id}" data-hov="${i.id}"><b>Lands ${lt}</b>${zn}</span>`});
  for(const i of main){const m=toMin(i.t),x=tX(m),w=Math.max(tX(m+(i.dur||60))-x,26),t=y+at.get(i.id)*PITCH();bx.push([x,x+w,t,t+BH()+2]);const sl=main.filter(j=>j!==i&&at.get(j.id)===at.get(i.id)),nx=sl.filter(j=>toMin(j.t)>m).reduce((a,j)=>Math.min(a,tX(toMin(j.t))),Infinity),pv=sl.filter(j=>toMin(j.t)<=m).reduce((a,j)=>{const jx=tX(toMin(j.t)),jw=Math.max(tX(toMin(j.t)+(j.dur||60))-jx,26);return Math.max(a,jx+wTake(j,jw))},air.length&&at.get(i.id)===0?Math.max(...air.map(x=>tX(x.end))):LB());h+=wbox(i,t,{room:nx-x-w,left:x-pv})}
  y+=lanes*PITCH();
  if(untimed.length){let x=PH()?tX(7*60)+4:LB();for(const i of untimed){const K=KIND[i.kind]||KIND.other;h+=`<div class="wb hatch" style="left:${x}px;top:${y}px;width:170px" data-item="${i.id}" data-hov="${i.id}" data-drag="item">${ic(K.icon,12,2.2)}<span>${esc(i.title)} · time not set</span></div>`;x+=178}y+=PITCH()}
  for(const g of og){const [grp,alt]=g.split(':');const gi=opts.filter(i=>i.grp===grp&&i.alt===alt);const votes=[...new Set(gi.flatMap(i=>i.votes||[]))];
    const delta=altCost(grp,alt)-altCost(grp,T.choice[grp]||'A');
    h+=`<div class="wb opt" style="left:${PH()?tX(7*60)+4:LB()}px;top:${y}px" data-act="choose" data-g="${grp}" data-a="${alt}" title="Make option ${alt} the plan"><span class="wol">${alt}</span><span>${esc(gi[0].kind==='stay'?'Other stay · '+stayShort(gi[0]):gi[0].sub||gi[0].title)}</span><span style="color:${delta<0?'var(--ok-ink)':'var(--muted)'};margin-left:4px">${delta?(delta>0?'+':'−')+fmtN(Math.abs(delta)):''}</span>${votes.length?'<span style="display:flex;margin-left:4px">'+votes.map(v=>av(v,16)).join('')+'</span>':''}</div>`;
    for(const i of gi)if(i.t&&(i.kind==='train'||i.kind==='flight')&&tX(toMin(i.t))>LB()+420)h+=wbox(i,y);y+=PITCH()}
  // days with no city: one button names the whole gap, on its first day in view; the other days just say so
  if(!its.length&&c&&c.open){const g0=st[c.id],g1=g0+Math.max(c.nights,1)-1,first=Math.max(g0,winDays()[0]||g0);
    h+=`<div class="wempty" style="left:${wx0(d)}px;top:8px${PH()&&landOn(d).length?`;margin-left:${wx0(d)-LB()+8}px`:''}">${d===first?`<button class="wcity" data-act="cityday" data-d="${d}">${ic('pin',13,2.4)} Choose a city for ${esc(fmtSpan(g0,g1))}</button>`:'<span>No city yet</span>'}</div>`}
  // an empty day in a city: one quiet "Plan this day"; the choices come after the tap
  if(!its.length&&c&&!c.travel&&!c.open){const ideas=T.items.filter(i=>i.city===c.id&&i.dOff==null).slice(0,3);
    h+=`<div class="wempty" style="left:${wx0(d)}px;top:8px${PH()&&landOn(d).length?`;margin-left:${wx0(d)-LB()+8}px`:''}">${UI.planDay===d?`<button data-act="tpl" data-d="${d}" data-k="slow">Slow day</button><button data-act="tpl" data-d="${d}" data-k="packed">Packed day</button>${ideas.map(i=>`<button data-act="putday" data-id="${i.id}" data-d="${d}">+ ${esc(i.title)}</button>`).join('')}<button data-act="panel" data-p="place" data-arg="${c.id}">Find places</button>`:`<button class="wpday" data-act="planday" data-d="${d}">${ic('plus',12,2.4)} Plan this day</button>`}</div>`;y=40}
  const H=Math.max(y+6,44);const cur=d===UI.day;const n=T.items.filter(i=>dayOfItem(i)===d&&i.grp&&!isChosen(i)).length;
  if(PH())return `<div class="wrow ${cur?'cur':''}" data-day="${d}" style="height:${H}px;width:${LB()+ixW()+12}px"><div class="wday" data-act="goday" data-d="${d}"><small>${fmtDay(d,{weekday:'short'})}</small><b>${fmtDay(d,{day:'numeric'})}</b><i style="background:${c?c.color:'var(--faint)'}"></i></div>${wSun(d)}${h}</div>`;
  return `<div class="wrow ${cur?'cur':''}" data-day="${d}" style="height:${H}px${zd()?`;width:${LB()+ixW()+12}px`:''}"><div class="wday" data-act="goday" data-d="${d}"><span class="wn" style="--c:${c?c.color:'var(--muted)'}">${d}</span><span><b>${fmtDay(d)}</b><small class="wcity" data-act="citycard" data-d="${d}">${esc(dayLabel(d))}</small>${n?`<button class="wmore" data-act="wopts" data-d="${d}" aria-expanded="${UI.wopt===d}">${UI.wopt===d?'Hide options':n+' other option'+(n>1?'s':'')}</button>`:''}</span></div>${wSun(d)}${h}</div>`}
function tripShape(){const st=cityStarts(),n=tripDays();const te=tripEach();
  // the route bar above is the trip's shape (drag there to move a city); this is its table: nights and what each city costs one person
  let h='<div class="ttr tth"><span>City</span><span>Nights</span><span>Getting there</span><span>Stay</span><span>City total</span><i></i></div>';
  T.cities.forEach((c,k)=>{const s=st[c.id],L=legInto(c),S=stayEach(c),tv=c.travel&&!c.open,ph=!c.open&&!tv?cityPhoto(c):'';const sp=T.items.filter(i=>i.city===c.id&&inPlan(i)&&!isMove(i)&&i.kind!=='stay').reduce((a,i)=>a+(eachCost(i)||0),0);
    const go=tv&&c.id==='out'?T.items.filter(i=>i.city==='out'&&inPlan(i)).reduce((a,i)=>a+(eachCost(i)||0),0):L.v,est=(v,e)=>`<span${e?' class="est"':''}>${e?'≈ ':''}${fmtN(v)}</span>`,nm=c.open?`${c.nights} day${c.nights===1?'':'s'} without a city`:esc(cName(c));
    h+=`<div class="ttr${tv?' tv':''}" data-city-row="${c.id}"><button class="ttc" data-act="${c.open?'cityday':tv&&!c.fixed?'opencity':'citycard'}" data-id="${c.id}" data-d="${s}"><em style="--c:${c.color}${ph?`;background-image:url('${esc(ph)}')`:''}">${ph?'':ic(tv?'plane':'pin',16,2.1)}</em><span><b>${nm}</b><small>${esc(c.nights&&!tv?fmtSpan(s,s+c.nights):fmtDay(s,{day:'numeric',month:'short'}))}</small></span></button>
      ${c.fixed||tv?'<span></span>':`<span class="rstp"><button data-act="nightsm" data-id="${c.id}" aria-label="One night less in ${nm}">${ic('minus',12,2.6)}</button><em>${c.nights}</em><button data-act="nightsp" data-id="${c.id}" aria-label="One more night in ${nm}">${ic('plus',12,2.6)}</button></span>`}
      ${go!=null?`<span title="${esc(L.label||'')}${L.min?' · '+durTxt(L.min):''}"${L.est?' class="est"':''}>${L.est?'≈ ':''}${fmtN(go)}</span>`:c.id==='home'?'<span class="np">add price</span>':'<span></span>'}
      ${tv||c.open?'<span></span>':est(S.v,S.est)}<b>${tv?(go!=null?fmtN(go):''):fmtN((L.v||0)+S.v+sp)}</b>${c.fixed||tv?'<i></i>':`<button class="ib ttx" data-act="cityx" data-id="${c.id}" aria-label="Remove ${nm}" title="Remove">${ic('x',13,2.4)}</button>`}</div>`});
  h=`<div class="ttab">${h}<div class="ttr tta"><label class="fd"><select id="addcity" aria-label="Add a city"><option value="">+ Add a city…</option>${KNOWN_CITIES.filter(k=>!T.cities.some(c=>c.name===k[0])).map(k=>`<option>${esc(k[0])}</option>`).join('')}<option value="?">Another city…</option></select></label></div></div>`;
  const over=te.total-T.budget;
  h+=`<div class="tssum"><div><small>Each person</small><b>${fmtN(te.total)}</b><em>of ${fmtN(T.budget)}</em></div>
  <div class="${over>0?'over':'under'}"><small>${over>0?'Over budget':'Left in budget'}</small><b>${fmtN(Math.abs(over))}</b><em>${Math.round(Math.abs(over)/T.budget*100)}% ${over>0?'more than planned':'to spare'}</em></div>
  <div><small>Back in Bogotá</small><b>${fmtDay(n)}</b><em>${n} days away</em></div></div>`;
  return `<div class="tshape">${h}</div>`}
// the day strip: days on a grey track, the chosen days under a white thumb; each city one joined colour line; names placed where they fit whole
let SCRUBF=null;const scrubW=(t,px)=>{if(!SCRUBF){SCRUBF=document.createElement('canvas').getContext('2d')}SCRUBF.font=`600 ${px}px ${getComputedStyle(document.body).fontFamily}`;return SCRUBF.measureText(t).width};
function scrubWin(){const n=tripDays(),st=cityStarts();if(UI.scope==='day')return [UI.day,1];if(UI.scope==='city'){const c=cityOnDay(UI.day);return [st[c.id],c.nights+1]}if(UI.scope==='trip')return [1,n];return UI.win}
function scrubMark(k,s,len){const n=tripDays(),CW=k.offsetWidth/n;k.querySelectorAll('[data-nbd]').forEach(el=>{const d=+el.dataset.nbd;if(!el.querySelector('b'))el.classList.toggle('in',d>=s&&d<s+len)});$$('.scd',k).forEach(el=>{const d=+el.dataset.d;el.classList.toggle('in',d>=s&&d<s+len);el.classList.toggle('wl',d===s);el.classList.toggle('wr',d===s+len-1);if(UI.scope!=='trip')el.classList.toggle('now',d===UI.day)});const hi=k.querySelector('.slns.hi');if(hi)hi.style.clipPath=`inset(5px ${(n-(s+len-1))*CW+5}px 5px ${(s-1)*CW+5}px round 10px)`}
const CITYCODE={'Beijing':'BJS','Shanghai':'SHA','Chengdu':'CTU','Chongqing':'CKG','Guangzhou':'CAN','Shenzhen':'SZX','Hong Kong':'HKG','Xi\'an':'XIY','Hangzhou':'HGH','Guilin':'KWL','Osaka · Kyoto':'OSA','Osaka':'OSA','Kyoto':'UKY','Tokyo':'TYO','Seoul':'SEL','Nara':'NRA','Hiroshima':'HIJ'};
const cityCode=c=>CITYCODE[c.name]||c.name.replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase();
// phone: the strip can be wider than the screen (two fingers zoom it, one finger scrolls it); by default each day gets at least 34 px
// the panel's width; while it is hidden (the sheet closed, another tab open) it reads 0, so use the screen's
// (a 0 here once drew every day of the route bar on top of each other at its left edge)
const bodyW=()=>{const b=$('#ibody');return b&&b.clientWidth||Math.min(innerWidth,900)};
const scrubZ=(fw,n)=>UI.sz==null?Math.max(1,44*n/fw):UI.sz;
function renderScrub(W){const n=tripDays();if(W!=null&&!(W>0))W=bodyW()-32;const w=W?W*scrubZ(W,n):bodyW();const CW=w/n;const st=cityStarts();const [s,len]=scrubWin();
  let h=`<div class="strk"${W?` style="width:${w.toFixed(1)}px"`:''}>`;for(let d=1;d<=n;d++){const c=cityOnDay(d),p=d>1&&cityOnDay(d-1),q=d<n&&cityOnDay(d+1);
    const cls=['scd',d>=s&&d<s+len?'in':'',d===s?'wl':'',d===s+len-1?'wr':'',d===UI.day&&UI.scope!=='trip'?'now':'',p===c?'jl':'',q===c?'jr':''].filter(Boolean).join(' ');
    h+=`<span class="${cls}" style="left:${(d-1)*CW}px;width:${CW}px" data-act="goday" data-d="${d}"><b>${fmtDay(d,{day:'numeric'})}</b><small>${fmtDay(d,{weekday:'short'}).slice(0,1)}</small></span>`}
  {const px=W?10:11,e2=s+len-1;let L='',Lh='';const lb=(c,w)=>{const nm=c?(c.open?'+ City':c.travel?'':c.name):'';w-=4;return !nm?'':scrubW(nm,px)<=w-8?nm:scrubW(cityCode(c),px)<=w-4?cityCode(c):''};
   for(let d=1;d<=n;){const c=cityOnDay(d);let e=d;while(e<n&&cityOnDay(e+1)===c)e++;const st=`left:${(d-1)*CW}px;width:${(e-d+1)*CW}px;--c:${c?c.color:'#e5e7eb'}`;
    // a city cut by the selector: its name sits centred on the part outside (grey) and on the part inside (bright)
    const a=Math.max(d,s),z=Math.min(e,e2);const cut=a<=z&&(a>d||z<e);
    const oa=cut?(a>d?d:z+1):d,oz=cut?(a>d?a-1:e):e;
    L+=`<i class="sln" style="${st}"><span${cut?` style="left:${(oa-d)*CW}px;right:${(e-oz)*CW}px"`:''}>${esc(lb(c,(oz-oa+1)*CW-(cut?6:0)))}</span></i>`;
    Lh+=`<i class="sln" style="${st}"><span${cut?` style="left:${(a-d)*CW}px;right:${(e-z)*CW}px"`:''}>${esc(lb(c,cut?(z-a+1)*CW:(e-d+1)*CW))}</span></i>`;d=e+1}
   h+=`<div class="slns">${L}</div><div class="slns hi" style="clip-path:inset(5px ${(n-e2)*CW+5}px 5px ${(s-1)*CW+5}px round 10px)">${Lh}</div>`}
  // the whole trip has no window to drag: one covering every day took every touch, so on a phone the strip could not be swiped sideways
  h+=`<div class="sthumb" style="left:${(s-1)*CW}px;width:${len*CW}px"></div>${UI.scope==='trip'?'':`<div class="swin" style="left:${(s-1)*CW}px;width:${len*CW}px" data-drag="win"><span class="sh l" data-drag="winl"></span><span class="sh r" data-drag="winr"></span></div>`}</div>`;
  return W?`<div class="svp" data-fw="${W}">${h}</div>`:h}
function svpFix(){$$('.svp').forEach(vp=>{const k=vp.querySelector('.strk');if(!k)return;const n=tripDays(),CW=k.offsetWidth/n,[s,len]=scrubWin();
  let x=UI.sxl==null?0:UI.sxl;const o=k.offsetLeft-16,a=o+(s-1)*CW,b=o+(s-1+len)*CW+32,vw=vp.clientWidth;if(a<x||b>x+vw)x=len*CW>vw?a:(a+b)/2-vw/2;vp.scrollLeft=x;UI.sxl=vp.scrollLeft})}
document.addEventListener('scroll',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('svp'))UI.sxl=t.scrollLeft},true);
// desktop: when the Route sheet opens on a day, or the day changes, the map frames that day's stops above the sheet
function dayFrame(){if(UI.view!=='map'||UI.ex||(UI.rp&&typeof rpCur==='function'&&rpCur()))return;const pill=!UI.open;
  if(!pill&&!['day','week','city'].includes(UI.scope))return;const k=(pill?'p':UI.scope)+UI.day;
  // with the sheet closed, picking a day in the strip zooms into that day's city; the first draw keeps the whole trip in view
  if(pill){if(UI._fp===undefined){UI._fp=k;return}if(UI._fp===k)return;UI._fp=k}else{if(UI._fd===k)return;UI._fd=k}
  // the camera frames the path you follow: the day's stops from its hotel to its hotel (on a travel day, the part in the city you arrive in),
  // or, for a city, every day's path there. Other hotel options and saved places don't widen it.
  const c=cityOnDay(UI.day),pts=dayPathPts;
  let all=[];if(!pill&&UI.scope==='city'&&c&&!c.travel){const s=cityStarts()[c.id];for(let d=s;d<s+Math.max(1,c.nights)&&d<=tripDays();d++)all.push(...pts(d))}else all=pts(UI.day);
  // a little room round the path: the pins stand up from their spot and carry a label, so the top edge needs more than the bottom
  if(all.length>1){const la=all.map(p=>+p.lat),lo=all.map(p=>+p.lon),y0=Math.min(...la),y1=Math.max(...la),x0=Math.min(...lo),x1=Math.max(...lo),dy=Math.max(y1-y0,.004),dx=Math.max(x1-x0,.004);
    all=all.concat([{lat:y1+dy*.12,lon:x0-dx*.05},{lat:y0-dy*.04,lon:x1+dx*.05}])}
  // the week view frames the picked day's path too (the whole week's cities sent the map out to the country); wait for the itinerary panel to finish opening before measuring the map left free
  const wait=UI._fo!==UI.open?480:60;UI._fo=UI.open;
  setTimeout(()=>{if(all.length>1)camFit(()=>bandFit(all,15));else if(all.length===1)camFit(()=>bandFit(all,14));else if(c&&!c.travel&&!c.open)camFit(()=>bandFit([c],12))},wait)}
// the points of the path a day follows, for framing it: its stops from hotel to hotel (on a travel day, the part in the city you arrive in, from
// the station or airport you get in at), and both stations of any day trip's train, so a day out of town (Dujiangyan, Wulong, Fenghuang) is seen whole
function dayPathPts(d){const cc=cityOnDay(d),R=dayRoute(d).filter(i=>i.lat!=null);let own=R.filter(i=>i.city===(cc&&cc.id));
  if(own.length&&own.length<R.length&&typeof tdEnd==='function'){const mv=dayMoves(d),lm=mv[mv.length-1],e=lm&&tdEnd(lm,1);if(e&&e.lat!=null)own.push({lat:e.lat,lon:e.lon})}
  if(!own.length)own=R;if(typeof tdEnd==='function')for(const m of dayTrips(d))for(const e of [tdEnd(m),tdEnd(m,1)])if(e&&e.lat!=null)own.push({lat:+e.lat,lon:+e.lon});
  return own}
// the zoom at which the map starts drawing a day's path: street level for a day in town, further out for a day whose path runs out of town,
// so its whole route shows once the map frames it (a path is never drawn at country scale)
function dayPathZ(d){const P=dayPathPts(d);let z=10;
  if(P.length>1&&MAP.el){const xs=P.map(p=>wxy(+p.lon,+p.lat)),dx=Math.max(...xs.map(p=>p[0]))-Math.min(...xs.map(p=>p[0])),dy=Math.max(...xs.map(p=>p[1]))-Math.min(...xs.map(p=>p[1])),r=MAP.el.getBoundingClientRect();
    const zf=Math.log2(Math.min(Math.max(r.width*.6,200)/(dx*256||1e-9),Math.max(r.height*.4,150)/(dy*256||1e-9)));z=clamp(zf-1.2,6.5,10)}
  return z}
// work out a view with fn (which sets the camera), then glide there instead of jumping
function camFit(fn){const a=[MAP.z,MAP.cx,MAP.cy],dm=drawMap;drawMap=()=>{};try{fn()}finally{drawMap=dm}const b=[MAP.z,MAP.cx,MAP.cy];[MAP.z,MAP.cx,MAP.cy]=a;
  if(Math.abs(a[0]-b[0])<.01&&Math.abs(a[1]-b[1])<1e-7&&Math.abs(a[2]-b[2])<1e-7)return;camTo(...b)}
// the hotel options of a day's city that have a real spot on the map (see stayLocate)
function dayStays(d){const c=cityOnDay(d);if(!c||c.travel||c.open)return [];return T.items.filter(i=>i.kind==='stay'&&i.city===c.id&&typeof stayHasPlace==='function'&&stayHasPlace(i))}
function renderItin(){requestAnimationFrame(svpFix);requestAnimationFrame(mselSync);dayFrame();if(!UI.open)UI._fd=null;const it=$('#itin'),pill=$('#pill');const n=tripDays();UI.day=clamp(UI.day,1,n);
  if(!UI.open){it.classList.add('hide');pill.classList.remove('hide');
    pill.innerHTML=`<button class="itb" data-act="itin">${ic('up',16,2.4)}Itinerary</button><button class="ib" data-act="dprev" aria-label="Previous day">${ic('chevl',14,2.4)}</button><div class="dchips">${Array.from({length:n},(_,k)=>{const c=cityOnDay(k+1);return `<button class="dchipb ${UI.day===k+1?'on':''}" style="--c:${c?c.color:'var(--line)'}" data-act="goday" data-d="${k+1}" aria-label="Day ${k+1}"><i></i>${fmtDay(k+1,{day:'numeric'})}</button>`}).join('')}</div><button class="ib" data-act="dnext" aria-label="Next day">${ic('chev',14,2.4)}</button><div class="dtt"><b>Day ${UI.day} · ${fmtDay(UI.day)}</b><small>${esc(dayLabel(UI.day))}</small></div>`;
    setTimeout(()=>{const on=$('.dchipb.on');if(on)on.scrollIntoView({block:'nearest',inline:'center'})});return}
  pill.classList.add('hide');it.classList.remove('hide','closing');it.classList.toggle('rped',!!(UI.rp&&rpCur()));
  // a route plan open: the sheet is its editor
  if(UI.rp&&rpCur()){it.classList.toggle('full',!UI.sheet&&!UI.panel);it.classList.remove('dayv');it.innerHTML=rpEditor();return}if(innerWidth>820&&UI.ih){it.style.setProperty('--ih',ihClamp(UI.ih)+'px')}else it.style.removeProperty('--ih');it.classList.toggle('full',!UI.sheet&&!UI.panel);it.classList.toggle('nbmin',!!UI.nbmin);it.classList.toggle('dayv',UI.scope==='day'&&innerWidth>820);it.classList.toggle('wkv',(UI.scope==='week'||UI.scope==='city'||UI.scope==='trip'||UI.scope==='ideas')&&innerWidth>820);
  // the switch is for how far you look (Day, Week, Trip); City is a filter inside Week; Ideas, with the Inbox folded in, is a button of its own
  if(UI.scope==='inbox')UI.scope='ideas';
  const wk=UI.scope==='week'||UI.scope==='city',nIdeas=inboxAll().length;
  const scopes=[['day','Day'],['week','Week'],['trip','Trip']].map(([k,t])=>`<button class="${UI.scope===k||k==='week'&&wk?'on':''}" data-act="scope" data-s="${k}">${t}</button>`).join('');
  const ideasB=`<button class="ghostb ideasb${UI.scope==='ideas'?' on':''}" data-act="scope" data-s="ideas" aria-pressed="${UI.scope==='ideas'}">Places${nIdeas?`<em>${nIdeas}</em>`:''}</button>`;
  const days=winDays(),phoneW=innerWidth<=820;
  // on the desktop the title is what you are looking at: the day, the days in view, or the trip; two arrows step through it
  const step=(a,b,la,lb,lo,hi)=>[`<button class="ib" data-act="${a}" aria-label="${la}" title="${la}"${lo?' disabled':''}>${ic('chevl',16,2.3)}</button>`,`<button class="ib" data-act="${b}" aria-label="${lb}" title="${lb}"${hi?' disabled':''}>${ic('chev',16,2.3)}</button>`];
  const hd=()=>{const T2=(t,sub,ar=['',''])=>`${ar[0]}${ar[1]}<div class="ihtx"><h2>${esc(t)}</h2><div class="wleg">${sub}</div></div>`;
    if(UI.scope==='ideas')return T2('Places',`<span>${nIdeas} saved, no day yet</span>`);
    if(UI.scope==='trip')return T2('The whole trip',`<span>${routeSum()}</span>`);
    if(wk){const cs=[...new Set(days.map(cityOnDay))].filter(c=>c&&!c.travel&&!c.open).map(c=>cName(c).split(' · ')[0]);
      return T2(days.length?fmtSpan(days[0],days[days.length-1]):'',`<span>${days.length} day${days.length===1?'':'s'}</span>${cs.length?`<span>${esc(cs.join(', '))}</span>`:''}`,step('wprev','wnext','Earlier days','Later days',days[0]<=1,days[days.length-1]>=n))}
    const d=UI.day,c=cityOnDay(d),ss=sunsetOn(d);
    return T2(fmtDay(d),`<span>Day ${d}</span><button class="wlc" data-act="${c&&c.open?'cityday':'citycard'}" data-d="${d}">${esc(dayLabel(d))}</button>${ss!=null?`<span class="dhs">${ic('sun',13,2.2)}Sunset ${toHHMM(ss)}</span>`:''}`,step('dprev','dnext','Previous day','Next day',d<=1,d>=n))};
  it.innerHTML=`<div class="igrab" aria-label="Pull down to close"><i></i></div>
<div class="ihd"><div class="iht">${phoneW?'':hd()}</div>
<div class="scope">${UI.scope==='city'?`<button class="chip on" data-act="scope" data-s="week" title="Show every city">${esc(cityOnDay(UI.day).name.split(' · ')[0])} only ${ic('x',11,2.6)}</button>`:''}${UI.scope==='trip'&&!phoneW?tripDates():''}<div class="segs">${scopes}</div>${ideasB}${UNDO.length?undoB('ib'):''}${phoneW?'':`<button class="ib" data-act="imore" aria-haspopup="listbox" aria-label="More for the itinerary" title="More">${ic('more',18,2.4)}</button>`}</div><button class="ib iclose" data-act="itin" aria-label="Close the itinerary" title="Close">${ic('x',17,2.3)}</button></div>
<div class="scrub" id="scrub"></div>
<div class="ibody" id="ibody"></div>`;
  const body=$('#ibody');const phone=innerWidth<=820;const sc=$('#scrub');sc.classList.toggle('rscrub',phone);sc.innerHTML=phone?(UI.scope==='trip'?'':renderScrub(Math.max(260,(sc.clientWidth>100?sc.clientWidth:innerWidth)-32))):nightsBar();sc.classList.toggle('ph',phone);$('#scrub').classList.toggle('hide',phone&&UI.scope==='trip');
  if(UI.scope==='ideas'){if(phone)sc.classList.add('hide');body.innerHTML=ideasBoard();return}
  if(UI.scope==='trip'){body.innerHTML=phone?`<div class="tdrow">${tripDates()}</div>`+tripRoute():tripShape();return}
  if(UI.scope==='day'&&UI.mins&&innerWidth>820){body.innerHTML=agendaView([UI.day]);return}
  if(innerWidth<=820&&UI.scope==='day'){body.innerHTML=agendaView([UI.day]);return}
  if(UI.scope==='day'){body.innerHTML=dayDesk(UI.day);dtScroll();return}
  // the timeline: a row per day, the hours running across (asked for back on the phone and the desktop, 13 Dec)
  H0=hourStart(days);
  let h=`<div class="axis">${PH()?'':'<b class="axl">Local time</b>'}${HRS().map(hh=>`<span style="left:${tX(hh*60)}px">${String(hh).padStart(2,'0')}</span>`).join('')}</div><div class="wrows">${HRS().map(hh=>`<i class="gl" style="left:${tX(hh*60)}px"></i>`).join('')}${days.map(dayRow).join('')}</div>`;
  const nd=T.items.filter(i=>i.dOff==null&&(UI.scope!=='city'||i.city===cityOnDay(UI.day).id));
  h+=`<div class="widea"><div class="wday"><span class="wn" style="background:var(--bg);color:var(--muted);box-shadow:inset 0 0 0 1.5px var(--line-strong)">?</span><span><b>No date yet</b></span></div>${trayHTML(nd)}</div>`;
  body.innerHTML=h;
  if(!PH()){const z=zd();body.classList.toggle('zm',z);if(z){$('.axis',body).style.width=(LB()+ixW()+12)+'px';body.scrollLeft=UI.hzx||0}else UI.hzx=0;body.onscroll=()=>{UI.hzx=body.scrollLeft;body.style.setProperty('--zx',body.scrollLeft+'px')};body.onscroll()}
  if(PH()){$('.axis',body).style.width=(LB()+ixW()+12)+'px';const key=UI.scope+':'+days[0];body.onscroll=()=>{body.style.setProperty('--sx',body.scrollLeft+'px');laterPills(body)};if(renderItin.at!==key){renderItin.at=key;body.scrollLeft=tX(7*60)-LB()-4;const r=body.querySelector('.wrow.cur');if(r)body.scrollTop=Math.max(0,r.offsetTop-40)}body.onscroll()}}

// ---------- desktop: one day laid out across, the full width of the sheet ----------
// The date, the city and the sunset are the sheet's title. Here: what the day needs (weather, jet lag, travel that does not fit,
// a shorter order) in one row, then the stops from left to right with the walks and rides between them; on an empty day, the best of the city.
function dayDesk(d){
  const its=T.items.filter(i=>dayOfItem(i)===d&&catOn(i.kind)),main=its.filter(i=>!i.grp||isChosen(i)),opts=its.filter(i=>i.grp&&!isChosen(i));
  const og=[...new Set(opts.map(i=>i.grp+':'+i.alt))],ck=dayCheck(d),ow=onTheWay(d);
  const tiles=dayTiles(d);
  const optH=og.map(g=>{const [grp,alt]=g.split(':');const gi=opts.filter(i=>i.grp===grp&&i.alt===alt);const delta=altCost(grp,alt)-altCost(grp,T.choice[grp]||'A');
    return `<button class="ago2" data-act="choose" data-g="${grp}" data-a="${alt}"><span class="wol">${alt}</span><span class="agot">${esc(gi[0].kind==='stay'?'Other stay · '+stayShort(gi[0]):gi[0].sub||gi[0].title)}</span><em style="color:${delta<0?'var(--ok-ink)':'var(--muted)'}">${delta?(delta>0?'+':'−')+fmtN(Math.abs(delta)):''}</em></button>`}).join('');
  const more=(ck.length?`<div class="dcheck">${ck.map(x=>`<div class="hint keep warn">${ic('info',13)}<span>${x}</span></div>`).join('')}</div>`:'')
    +(ow.length?`<div class="sl dsl">On your way · within a 15-minute walk</div><div class="gchips dway">${ow.map(([p,k])=>wayChip(p,d,k<.15?'next door':Math.max(2,Math.round(k*14))+' min')).join('')}</div>`:'')
    +(og.length?`<details class="agopts2"><summary>${og.length} other option${og.length>1?'s':''}</summary>${optH}</details>`:'');
  return `<div class="dday">${main.length?dayTrack(d,its,{lead:tiles}):tiles+dayStart(d)}${more}${clearB(d)}</div>`}

// the route in a line under the title,
// the same count as the phone's Trip view: days away and the cities slept in
function routeSum(){const n=tripDays(),k=T.cities.filter(c=>c.nights&&!c.travel&&!c.open).length;return `${n} days · ${n-1} nights · ${k} cit${k===1?'y':'ies'}`}
// ---------- desktop: the route as one bar, a column a day ----------
// Each city spans its nights, with its photo; a flight is a plain block; days without a city are a dashed gap.
// The handle on the edge between two cities moves a night from one to the other (the phone strip's knob, same drag).
// Under it the dates: the open city's in ink, the open day circled. Drop a stop's icon on a date to move it to that day.
// As on the canvas: the city of the day you look at is outlined and the day has its dark circle.
// A city's grips (to move nights between it and its neighbours) show only once you click that city.
document.addEventListener('click',e=>{if(UI.nbsel&&!e.target.closest('.nbar')){UI.nbsel=null;requestAnimationFrame(render)}});
function nightsBar(){const n=tripDays(),st=cityStarts(),cur=cityOnDay(UI.day),L=T.cities.length,ns=UI.nbsel&&cityById(UI.nbsel);
  // what fits in a city's block: its whole name, the name a step smaller, the short code of the phone strip, or that code upright
  const cw=Math.max(300,$('#scrub').clientWidth||innerWidth-72)/n,fit=(c,k)=>{const w=cw*k-3,nm=c.name.split(/ [·+–-] /)[0];return w<34?[' cz vt',cityCode(c)]:scrubW(c.name,13)+26<=w?['',c.name]:scrubW(nm,13)+26<=w?['',nm]:scrubW(nm,11)+16<=w?[' cz',nm]:[w<62?' cz cd':' cz',cityCode(c)]};
  const sp=[];T.cities.forEach((c,j)=>{const k=c.nights+(j===L-1?1:0);if(k>0)sp.push([c,k])});
  let h='';for(const [c,k] of sp){const a=st[c.id],on=c===(ns||cur)?' sel':'';
    if(c.open)h+=`<button class="nbs free${on}" style="grid-column:span ${k}" data-act="cityday" data-d="${a}"><b>${k} day${k>1?'s':''} free</b>${ic('plus',13,2.4)}</button>`;
    else if(c.travel)h+=`<button class="nbs tr${on}" style="grid-column:span ${k}" data-act="nbcity" data-id="${c.id}" title="${esc(cName(c))}" aria-label="${esc(cName(c))}">${ic('plane',15,2.2)}</button>`;
    else{const ph=cityPhoto(c);h+=`<button class="nbs${fit(c,k)[0]}${ph?'':' np'}${on}" style="grid-column:span ${k};--c:${c.color}${ph?`;background-image:url('${esc(ph)}')`:''}" data-act="nbcity" data-id="${c.id}" title="${esc(c.name)} · ${c.nights} night${c.nights===1?'':'s'}"><b>${esc(fit(c,k)[1])}</b><small>${c.nights} night${c.nights===1?'':'s'}</small></button>`}}
  let acc=0;sp.forEach(([c,k],j)=>{acc+=k;const nx=sp[j+1];if(!nx||T.cities[T.cities.indexOf(c)+1]!==nx[0])return;const ok=x=>(!x.travel||x.open)&&!x.fixed;if(!ok(c)||!ok(nx[0])||c.open&&nx[0].open||(c!==ns&&nx[0]!==ns))return;
    h+=`<span class="nbh" data-drag="rknob" data-id="${c.id}" style="left:calc((100% + 3px) * ${acc} / ${n} - 1.5px)" title="Drag to move a night between ${esc(c.open?'the open days':c.name)} and ${esc(nx[0].open?'the open days':nx[0].name)}"><i></i></span>`});
  // the days in view sit in a white window on a grey track, as on the day strip: drag it to move, drag a grip to take more days
  const [ws,wl]=scrubWin();let tk='';
  for(let d=1;d<=n;d++){const t=fmtDay(d,{day:'numeric'}),on=d===UI.day&&UI.scope!=='trip';
    tk+=`<button class="${on?'on':d>=ws&&d<ws+wl?'in':''}" data-act="goday" data-d="${d}" data-nbd="${d}" aria-label="${esc(fmtDay(d))}">${on?`<b>${t}</b>`:t}</button>`}
  const win=UI.scope==='trip'?'':`<div class="sthumb" style="left:${(ws-1)/n*100}%;width:${wl/n*100}%"></div><div class="swin${wl===1?' one':''}" style="left:${(ws-1)/n*100}%;width:${wl/n*100}%" data-drag="win"><span class="sh l" data-drag="winl"></span><span class="sh r" data-drag="winr"></span></div>`;
  return `<div class="nbar${UI.nbmin?' min':''}" style="--n:${n}"><div class="nbsegs">${h}</div><div class="nbt">${tk}${win}</div></div>`}
// the city bar can shrink to a thin coloured strip (kept on this device), and the sheet shrinks with it, so the map gets the room
UI.nbmin=localStorage.nbmin==='1';ACT.nbmin=()=>{UI.nbmin=!UI.nbmin;localStorage.nbmin=UI.nbmin?'1':'0';UI._fd=null;render()};
// ---------- desktop day: the stops on an hour line ----------
// Three bands on one hour scale: the line with each stop's icon and time, the cards as wide as they last, the hours.
// Between two stops the walk or ride, then what is left of the gap as a dashed slot to fill.
// Drag a stop's icon along the line to change its time (or onto a date in the route bar to change its day);
// drag a card's edge to change how long it takes. Points at or selected, small arrows beside the icon show it moves.
const DT={PX0:60,PXH:60,GAP:8,B0:510,HW:148},DZ=[.35,3];
// zoom the day line: keep the time under the pointer (or the middle) where it is
function dzSet(k,mx){const w=$('.dpw');if(!w)return;mx=mx??w.clientWidth/2;const m=dtM(mx+w.scrollLeft);k=clamp(k,DZ[0],DZ[1]);if(Math.abs(k-1)<.04)k=1;
  if(Math.abs(k-(UI.dz||1))<.001)return;UI.dz=k;UI.dpsx=Math.max(0,(m-DT.B0)/60*DT.PX0*k-mx);UI.dpd=UI.day;renderItin()}
document.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey)||!e.target.closest)return;const w=e.target.closest('#itin .dpw');if(!w)return;
  e.preventDefault();dzSet((UI.dz||1)*Math.exp(-e.deltaY*(e.deltaMode?.05:.0025)),e.clientX-w.getBoundingClientRect().left)},{passive:false});
document.addEventListener('dblclick',e=>{if(e.target.closest&&e.target.closest('#itin .dpru'))dzSet((UI.dz||1)>1.01||(UI.dz||1)<.99?1:2,e.clientX-$('.dpw').getBoundingClientRect().left)});
// The day line keeps time in order but gives every stop room to read: a short stop widens to a card you can read and a
// gap with a ride in it widens to fit the ride, so the scale stretches in places. DT.K holds the knots [minute, x].
function dtX(m){const K=DT.K,P=DT.PXH;if(!K||!K.length)return (m-DT.B0)/60*P;if(m<=K[0][0])return K[0][1]+(m-K[0][0])/60*P;
  for(let j=1;j<K.length;j++)if(m<=K[j][0]){const [a,xa]=K[j-1],[b,xb]=K[j];return b===a?xa:xa+(m-a)/(b-a)*(xb-xa)}const [z,xz]=K[K.length-1];return xz+(m-z)/60*P}
function dtM(x){const K=DT.K,P=DT.PXH;if(!K||!K.length)return x/P*60+DT.B0;if(x<=K[0][1])return K[0][0]+(x-K[0][1])/P*60;
  for(let j=1;j<K.length;j++)if(x<=K[j][1]){const [a,xa]=K[j-1],[b,xb]=K[j];return xb===xa?a:a+(x-xa)/(xb-xa)*(b-a)}const [z,xz]=K[K.length-1];return z+(x-xz)/P*60}
// a stop's card is never narrower than this, and a gap with a ride shown in it never narrower than DT.GW
DT.CW=168;DT.GW=124;
function dtHop(a,b){const mv=i=>i.kind==='train'||i.kind==='flight';const p=mv(a)?tdEnd(a,1):a,q=mv(b)?tdEnd(b):b;if(!p||!q||!p.lat||!q.lat)return null;
  const k=km(p,q)*1.3;if(k<.15||k>90)return null;const H=hopPlan(p,{...q,go:b.go,city:b.city},cityById(b.city)||cityById(a.city));
  return {walk:H.mode==='walk',icon:hopIcon(H.mode),name:hopName(H.mode,H.jp),min:H.min,txt:hopTxt(H),ft:H.R&&H.mode==='metro'?`${H.R.walkIn.min} + ${H.R.walkOut.min} min walk`:'',both:k>=1.2?hopBoth(H):null}}
// the metro and the car side by side, door to door, each with its price for one of us: "Metro 25 min · ¥4", "DiDi 18 min · ¥12"
function hopBoth(H){const r=Math.max(1,riders()),L={dist:H.km,min:H.carMin},[lo,hi]=H.jp?taxiYen(L):didiCNY(L),cars=Math.ceil(r/(H.jp?4:DCLS[didiCfg().cls][2]));
  return {m:H.R?{min:Math.round(H.R.total),fare:H.R.fare?H.R.fare.p:null}:null,d:{min:H.carMin,each:Math.round((lo+hi)/2*cars/r)},car:hopName('didi',H.jp)}}
const hopBothRows=b=>b?[b.m?['metro','Metro '+b.m.min+' min'+(b.m.fare!=null?' · ¥'+b.m.fare:'')]:null,['taxi',b.car+' '+b.d.min+' min · ¥'+fmtN(b.d.each)+' each']].filter(Boolean):[];
// on the day line: a line for each way, its minutes and its price, the one in the plan in ink
const hopRows=hp=>{const b=hp.both,R=[];if(!b||hp.icon==='walk')R.push([hp.icon,hp.min+' min','',1]);
  if(b){if(b.m)R.push(['metro',b.m.min+' min',b.m.fare!=null?'¥'+fmtN(b.m.fare):'',hp.icon==='metro']);R.push(['taxi',b.d.min+' min','¥'+fmtN(b.d.each),hp.icon==='taxi'])}
  return R.map(([n,t,p,on])=>`<span class="dpw1${on?' on':''}">${ic(n,13,2.2)}<b>${t}</b>${p?`<small>${p}</small>`:''}</span>`).join('')};
// travel that does not fit: a stop that starts before the one before it ends plus the time to get there.
// Flights, trains and stays keep their times; everything else can move later to make room.
const dayFixed=i=>i.kind==='flight'||i.kind==='train'||i.kind==='stay'||!!i.dayShift;
function dayRun(d){return T.items.filter(i=>dayOfItem(i)===d&&(!i.grp||isChosen(i))&&i.kind!=='ride'&&toMin(i.t)!=null&&!i.dayShift).sort((a,b)=>toMin(a.t)-toMin(b.t))}
function dayShort(d){const L=dayRun(d),out=[];for(let k=1;k<L.length;k++){const a=L[k-1],b=L[k];if(dayFixed(b)||a.kind==='stay')continue;const hp=dtHop(a,b);if(!hp)continue;
  const need=toMin(a.t)+(a.dur||60)+hp.min;if(toMin(b.t)<need)out.push({a,b,short:need-toMin(b.t)})}return out}
// each stop moves to when the one before ends plus the way there, on the 5-minute grid; the ones after follow only if they now clash
function daySpace(d){const L=dayRun(d);let n=0;change(()=>{for(let k=1;k<L.length;k++){const a=L[k-1],b=L[k];if(dayFixed(b)||a.kind==='stay')continue;const hp=dtHop(a,b);
  const need=Math.ceil((toMin(a.t)+(a.dur||60)+(hp?hp.min:0))/5)*5;if(toMin(b.t)<need&&(hp||toMin(b.t)<toMin(a.t)+(a.dur||60))){b.t=toHHMM(Math.min(need,H1-(b.dur||15)));n++}}},{text:'spaced Day '+d+' by the time to get between stops'});
  toast(n?n+' stop'+(n>1?'s':'')+' moved later to make room to get there':'Every stop already has time to get there',true)}
// the shortest order for a day's sights: meals, trains, flights, the hotel and anything from 17:00 stay where they are; the sights between two of
// them are tried in every order (up to 7) and the shortest walk wins. Each keeps the slot times the day already had, in order,
// starting no earlier than the stop before it ends plus the way there.
const dayMov=i=>!dayFixed(i)&&i.kind!=='food'&&i.lat!=null&&toMin(i.t)<17*60;  // evening stops (night views, markets, shows) are chosen for the hour
function dayPath(L){let s=0;for(let k=1;k<L.length;k++)s+=km(L[k-1],L[k]);return s}
function dayPerm(a){if(a.length<=1)return [a];const out=[];a.forEach((x,k)=>{for(const r of dayPerm(a.filter((_,j)=>j!==k)))out.push([x,...r])});return out}
function dayOrder(d){const L=dayRun(d).filter(i=>i.lat!=null||dayFixed(i));const segs=[];let cur=[],prev=null;
  // a train or flight joins the path at its stations: the sights before it end at where it leaves, the ones after start where it arrives
  const at=(i,end)=>{if(i.lat!=null)return i;if(i.kind==='train'||i.kind==='flight'){const s=tdEnd(i,end);return s&&s.lat!=null?s:null}return null};
  for(const i of L){if(dayMov(i))cur.push(i);else{if(cur.length)segs.push({a:prev,L:cur,b:at(i,0)});cur=[];prev=at(i,1)||prev}}if(cur.length)segs.push({a:prev,L:cur,b:null});
  let was=0,now=0;const plan=[];
  for(const g of segs){const ends=x=>[g.a,...x,g.b].filter(Boolean),c0=dayPath(ends(g.L));let best=g.L,bc=c0;
    if(g.L.length>=2&&g.L.length<=7)for(const p of dayPerm(g.L)){const c=dayPath(ends(p));if(c<bc-.05){bc=c;best=p}}
    was+=c0;now+=bc;if(best!==g.L)plan.push({old:g.L,best})}
  return {was,now,plan}}
function dayReorder(d){const o=dayOrder(d);if(!o.plan.length)return;
  change(()=>{for(const g of o.plan){const slots=g.old.map(i=>toMin(i.t)).sort((a,b)=>a-b);let end=null,prev=null;
    g.best.forEach((i,k)=>{let t=slots[k];if(end!=null)t=Math.max(t,Math.ceil((end+(prev?gapMin(prev,i):0))/5)*5);i.t=toHHMM(Math.min(t,H1-(i.dur||15)));end=toMin(i.t)+(i.dur||60);prev=i})}},
    {text:'put Day '+d+' in the shortest order'});
  toast('Shorter by '+(o.was-o.now).toFixed(1)+' km between stops',true)}
// shown only when it saves at least a kilometre and a fifth of the way
const dayOrderB=d=>{const o=dayOrder(d),s=o.was-o.now;return o.plan.length&&s>=1&&s>=o.was*.2?`<button class="ghostb dfix dord" data-act="dorder" data-d="${d}">${ic('route',14,2.2)}Shortest order<small>−${s.toFixed(1)} km</small></button>`:''};
// the day's two repairs on one row: make room between stops, and the shortest order
const dayTools=d=>{const h=dayFixB(d)+dayOrderB(d);return h?`<div class="dtools">${h}</div>`:''};
const dayFixB=d=>{const s=dayShort(d);return s.length?`<button class="ghostb dfix" data-act="dspace" data-d="${d}">${ic('clock',14,2.2)}Make room to get between stops<small>${s.length}</small></button>`:''};
// when a train or flight gets in, in the local time where it lands
// When a flight or train arrives, in the local time where it arrives: e counts minutes from midnight of the day it left,
// dp is how many days later that is. Time zones come from each airport on the trip's dates (Toronto is on summer time in July).
function mvArr(i){const s=toMin(i.t);if(s==null)return null;let e=s+(i.dur||60);
  if(i.kind==='flight'&&typeof fTz==='function'){const d=dayOfItem(i)||1,a=fTz(i.from,d),b=fTz(i.to,d);if(a!=null&&b!=null)e=e-a+b}
  const dp=Math.floor(e/1440);return {e,dp,t:toHHMM(((e%1440)+1440)%1440)}}
function dtArr(i){const a=mvArr(i);return a?a.t+(a.dp>0?`<sup>+${a.dp}</sup>`:''):''}
// under a stop's name: when it ends, how long it takes and what it costs each
function dpMeta(i){if(i.kind==='train'||i.kind==='flight')return '';const s=toMin(i.t),e=eachCost(i),p=[];if(s!=null&&i.dur)p.push('until '+toHHMM((s+i.dur)%1440));
  if(e!=null)p.push(e===0?'free':fmtN(e));return p.length?`<span class="dpmeta">${p.join(' · ')}</span>`:''}
// the hotel on the day line: where the day starts (leave about the time it takes to reach the first stop) and where it ends,
// and every "back to the hotel" stop placed at the hotel. A city with no hotel chosen yet shows a card that opens its stays.
const HMD=10;
function hmEntries(d,main){const R=dayRoute(d),back=new Map(),add=[];for(const r of R)if(r.hm==='back')back.set(r.id,{...r.src,lat:r.lat,lon:r.lon,stay:r.stay,hm:'back'});
  for(const i of main)if(i.kind==='stay'&&!i.syn){const t=checkInAt(i);if(t!==i.t)back.set(i.id,{...i,t})}
  // a stop back at a hotel that has no address yet: it still names that hotel on the day line, with no pin on the map
  for(const i of main)if(i.home&&!back.has(i.id)){const s=homeAt(d,i.t,false);if(s)back.set(i.id,{...i,lat:null,lon:null,stay:s,hm:'back'})}
  const tm=main.map(i=>back.get(i.id)||i).filter(i=>toMin(i.t)!=null&&i.kind!=='ride').sort((a,b)=>toMin(a.t)-toMin(b.t));
  const H=dayHomes(d,false),y=d>1?cityOnDay(d-1):null,over=d>1&&(nightOut(d)||dayMoves(d-1).some(m=>{const r=mvArr(m);return r&&r.dp>0}));
  const ll=s=>s&&hasSpot(s)?{lat:s.lat,lon:s.lon}:{lat:null,lon:null},hp=(a,b)=>a.lat!=null&&b.lat!=null?dtHop(a,b):null;
  const syn=(s,hm,t,c)=>({id:'hm'+hm+d,syn:1,hm,kind:'stay',title:s?s.title:'No hotel chosen in '+String(c.name).split(' · ')[0]+' yet',stay:s,...ll(s),t:toHHMM(clamp(t,0,1430)),dur:HMD,city:(s||c).city||c.id,cid:c.id});
  // bags: arriving well before check-in, leave them at reception; leaving after check-out (midday), check out in the morning, leave
  // them at reception and pick them up on the way to the train or flight. Check-in is the stay's own time, else 15:00; check-out 12:00
  const slept=!over&&y&&realCity(y)&&y.nights>0,c0=cityOnDay(d),hasBagStop=T.items.some(i=>dayOfItem(i)===d&&/maleta|luggage|bags?\b/i.test(i.title||''));let co=false;
  if(realCity(c0)&&!hasBagStop){const st=T.items.find(i=>i.kind==='stay'&&i.city===c0.id&&(i.grp?isChosen(i):i.status!=='idea')&&dayOfItem(i)===d),CI=st&&toMin(st.t)!=null?toMin(st.t):15*60,e=reachTown(d);
    if(e!=null&&e>=5*60&&e<=CI-60){const b=syn(H.b||cityStay(c0,false),'drop',Math.ceil(e/5)*5,c0);b.ci=toHHMM(CI);add.push(b)}}
  if(slept&&!hasBagStop){const lv=(m,base)=>{const t=base+toMin(m.t)-(m.kind==='flight'?180:60);return Math.floor(t/5)*5};const m0=dayMoves(d)[0],nx=nightOut(d+1)&&dayMoves(d+1)[0];
    if(m0&&toMin(m0.t)>=13*60){add.push(syn(H.a,'pick',lv(m0,0),y));co=true}
    else if(nx&&!m0&&realCity(c0)){add.push(syn(H.a,'pick',Math.min(23*60+50,lv(nx,1440)),y));co=true}}
  if(!tm.length){if(co&&!add.some(x=>x.hm==='a')){const a=syn(H.a,'a',11*60,y);a.co=1;add.push(a)}return {back,add}}
  const first=tm[0];
  if(!over&&y&&!y.travel&&!y.open&&y.nights>0&&!(first.kind==='stay')){const a=syn(H.a,'a',0,y),g=hp(a,first);a.t=toHHMM(Math.max(0,Math.floor((toMin(first.t)-(g?g.min:H.a?15:0)-HMD)/5)*5));a.co=co?1:0;if(co){const pk=add.find(x=>x.hm==='pick');if(pk&&toMin(a.t)>=toMin(pk.t))a.t=toHHMM(Math.min(11*60,toMin(pk.t)-60))}add.push(a)}
  const end=i=>toMin(i.t)+(i.dur||60),last=tm.reduce((m,i)=>end(i)>=end(m)?i:m,tm[0]),c=cityOnDay(d);
  if(H.b&&!(last.hm==='back')&&!(last.kind==='stay'&&last.id===H.b.id)&&end(last)<24*60-20){const b=syn(H.b,'b',0,c),g=hp(last,b);b.t=toHHMM(Math.min(24*60-HMD,Math.ceil((end(last)+(g?g.min:0))/5)*5));add.push(b)}
  return {back,add}}
// in a free gap: go back to the hotel then (to rest, change or leave the bags)
const hmB=(d,t,w)=>w>=120&&homeAt(d,t,false)?`<span class="dphb" role="button" tabindex="0" data-act="hmback" data-d="${d}" data-t="${t}" title="Go back to the hotel at ${t}">${ic('bed',12,2.3)}Hotel</span>`:'';
ACT.hmback=t=>{const d=+t.dataset.d,mv=dayMoves(d),pre=d>1&&mv.length&&toMin(t.dataset.t)<toMin(mv[0].t),c=pre?cityOnDay(d-1):cityOnDay(d),it=newItem({kind:'place',home:1,title:'Back to the hotel',city:c.id,t:t.dataset.t,dur:60,status:'chosen'});placeOnDay(it,d);it.city=c.id;it.dOff=d-cityStarts()[c.id];
  change(()=>T.items.push(it),{text:'went back to the hotel on Day '+d+' at '+t.dataset.t});toast('Back to the hotel at '+t.dataset.t+' · drag it to change the time',true)};
// what a hotel entry on the day line says: its label and the line under it
const hmLab=i=>i.hm==='a'?(i.co?'Check out ':'Leave ')+i.t:i.hm==='drop'?'Leave bags '+i.t:i.hm==='pick'?'Pick up bags '+i.t:'Back about '+i.t;
const hmSub=i=>i.hm==='drop'?'Bags at reception · check in from '+i.ci:i.hm==='pick'?'Bags from reception, then on your way':i.hm==='a'&&i.co?'Bags at reception until you leave':!i.stay?'Tap to pick one':i.lat==null?'No address yet · add it to see it on the map':i.hm==='a'?'Start of the day':'End of the day';
function hmCard(i,x,w,top,bh){const nm=i.stay?stayShort(i.stay):String(i.title).split(' · ★')[0].split(' | ')[0],K=KIND.stay,ph=i.stay&&i.stay.photos&&i.stay.photos[0];
  const act=i.stay?`data-item="${i.stay.id}"`:`data-act="panel" data-p="stay" data-arg="${esc(i.cid)}"`;
  return `<div class="dpc dphm${i.stay?'':' none'}${ph?'':' txt'}" ${act} style="left:${x}px;width:${w}px"><div class="dph"><span class="tlc" style="--k:${K.fg}">${ic(K.icon,15,2.2)}</span><b>${hmLab(i)}</b></div>
    <div class="tlpl" style="top:${top}px;height:${bh}px" title="${esc(i.title)}">${ph?`<span class="tlph" style="background-image:url('${esc(ph)}')"></span>`:''}<div>${ph?'':`<small class="dpkk" style="color:${K.fg}">Hotel</small>`}<b class="tln">${esc(nm)}</b><p>${esc(hmSub(i))}</p></div></div></div>`}
function dayTrack(d,its,o={}){const mv=i=>i.kind==='train'||i.kind==='flight',PL=!!o.plan,B0keep=DT.B0,PXkeep=DT.PXH,Kkeep=DT.K;DT.K=null;DT.PXH=DT.PX0*(PL?1:clamp(UI.dz||1,DZ[0],DZ[1]));
  let main=its.filter(i=>(!i.grp||isChosen(i))&&i.kind!=='ride');if(d!=null&&!PL){const ex=hmEntries(d,main);main=main.map(i=>ex.back.get(i.id)||i).concat(ex.add)}const tm=main.filter(i=>toMin(i.t)!=null).sort((a,b)=>toMin(a.t)-toMin(b.t)||isWalkHead(b)-isWalkHead(a)),nt=main.filter(i=>toMin(i.t)==null);
  const st=i=>toMin(i.t),en=i=>st(i)+(i.dur||60),P=DT.PXH,G=DT.GAP,r5=m=>Math.round(m/5)*5;
  // a ride planned between two stops (a bus or shuttle on a day trip) stands in the gap instead of the suggested walk, metro or DiDi, as in the phone list
  const rides=its.filter(i=>i.kind==='ride'&&(!i.grp||isChosen(i))&&toMin(i.t)!=null),hopFor=(a,b)=>{const r=rides.filter(x=>st(x)>=st(a)&&st(x)<=st(b)).pop();
    if(!r)return dtHop(a,b);const c=eachCost(r),t=r.title+(c?' · '+fmtN(c):'');return {ride:true,walk:false,icon:'taxi',name:r.title,min:r.dur||0,txt:t,ft:'',both:null}};
  // the way to a walk is the way to its first landmark
  const hd1=n=>isWalkHead(n)&&n.lat==null&&walkKids(n)[0]||n;
  let B0=8*60+30,B1=23*60;for(const i of tm){B0=Math.min(B0,Math.floor((st(i)-30)/60)*60+30);B1=Math.max(B1,Math.min(24*60,en(i)+60))}B0=Math.max(0,B0);DT.B0=B0;
  // the knots: every start and end on the day, spaced by time, then widened where a card or a ride needs room
  {const ts=[...new Set([B0,B1,...tm.map(st),...tm.map(i=>Math.min(en(i),24*60))])].filter(t=>t>=B0&&t<=B1).sort((a,b)=>a-b),W=ts.slice(1).map((t,j)=>(t-ts[j])/60*P),ix=t=>ts.indexOf(t);
    for(const i of tm){const a=ix(st(i)),b=ix(Math.min(en(i),24*60,B1));if(a<0||b<=a)continue;let c=0;for(let j=a;j<b;j++)c+=W[j];const need=(i.syn?DT.HW:DT.CW)+G;if(c<need)for(let j=a;j<b;j++)W[j]*=need/c}
    tm.forEach((i,k)=>{const n=tm[k+1];if(!n||st(n)<=en(i))return;if(tm.some(x=>x!==i&&x!==n&&st(x)<st(n)&&en(x)>en(i)))return;const a=ix(en(i));if(a<0||ts[a+1]!==st(n))return;
      const hp=hopFor(i,hd1(n)),free=st(n)-en(i)-(hp?hp.min:0);if(hp||(!PL&&free>=30))W[a]=Math.max(W[a],hp&&(hp.both||hp.ride)?DT.GW:hp?104:96)});
    if(!PL&&tm.length){const z=ix(Math.min(en(tm[tm.length-1]),24*60));if(z>=0&&z<W.length)W[z]=Math.max(W[z],150)}
    let x=0;DT.K=ts.map((t,j)=>{const k=[t,x];x+=W[j]||0;return k})}
  // stops that overlap share the card band, one lane each
  const lane=new Map();for(let a=0;a<tm.length;){let b=a,e=en(tm[a]);while(b+1<tm.length&&st(tm[b+1])<e){b++;e=Math.max(e,en(tm[b]))}
    const C=tm.slice(a,b+1),heads=C.filter(isWalkHead),own=C.filter(i=>!isWalkHead(i)),L=[],band=heads.length&&own.length;
    for(const i of band?own:C){let j=0;while(L[j]!=null&&L[j]>st(i))j++;L[j]=en(i);lane.set(i.id,j)}for(const i of C)lane.set(i.id+'n',L.length),band&&lane.set(i.id+'w',1);a=b+1}
  const NUM=d!=null&&!PL?dayNums(d):new Map();
  const tkFace=i=>{const K=KIND[i.kind]||KIND.other;return `<span class="tlph dptk" style="--tk:${K.fg}"><span class="tke"><b>${esc(i.from||'')}</b><small>${i.t}</small></span><span class="tkl"><i></i><span>${ic(K.icon,14,2.2)}</span><i></i></span><span class="tke r"><b>${esc(i.to||'')}</b><small>${dtArr(i)}</small></span></span>`};
  const air=PL?[]:landOn(d).filter(o=>o.end>B0),airEnd=air.reduce((m,o)=>Math.max(m,Math.min(o.end,B1)),0);
  let h=tm.length?`<i class="dprl" style="left:${dtX(st(tm[0]))}px;width:${dtX(B1)-dtX(st(tm[0]))}px"></i>`:'';
  let capEnd=false;tm.forEach((i,k)=>{const K=i.home?KIND.stay:KIND[i.kind]||KIND.other,x=dtX(st(i)),nx0=tm[k+1],tt=!!nx0&&dtX(st(nx0))-x<84,w=Math.max(30,dtX(Math.min(en(i),24*60))-x-G),nl=lane.get(i.id+'n'),ln=lane.get(i.id),sel=UI.sel===i.id||mselOn(i.id);
    const th=i.home?'':i.photos&&i.photos[0]||(!mv(i)&&i.kind!=='stay'?THUMB[wkT(i.title)]:''),sub=[i.local,i.sub].filter(Boolean).join(' · ');
    const wb=lane.get(i.id+'w'),band=wb&&isWalkHead(i),t0y=wb?74:40,bh=(196-t0y-(nl-1)*G)/nl,top=t0y+(ln||0)*(bh+G),txt=!th&&!mv(i),num=NUM.get(i.id);
    // the top of a card: its photo; a train or flight shows its ticket (codes and times); anything else without a photo is a card of words
    const face=th?`<span class="tlph" style="background-image:url('${esc(th)}')"></span>`:mv(i)?tkFace(i):'';
    const kick=txt?`<small class="dpkk" style="color:${K.fg}">${i.home?'Hotel':i.kind==='stay'?'Check in':K.n}</small>`:'';
    // a short stop shows only its photo: its name sits beside it, in the free time before the next stop
    const room=(nx0&&st(nx0)>=en(i)?dtX(st(nx0)):!nx0?dtX(B1):x+w)-(x+w),cap=w<96&&!txt&&room>=72?Math.min(200,room-2*G):0;if(k===tm.length-1)capEnd=!!cap;
    if(i.syn)h+=hmCard(i,x,w,top,bh);
    else if(band)h+=`<div class="dpc wh${sel?' sel':''}" data-item="${i.id}" data-id="${i.id}" style="left:${x}px;width:${w}px"><div class="dph" title="${esc(i.title)}"><span class="tlc" ${PL?'':'data-drag="dmove"'} tabindex="0" role="slider" aria-label="Time of ${esc(i.title)}" aria-valuetext="${i.t}" title="Drag along the line to change the time" style="--k:${K.fg}">${ic(K.icon,13,2.2)}</span><b>${esc(i.title)}</b><small>${i.t} – ${toHHMM(en(i)%1440)} · ${walkKids(i).length} stop${walkKids(i).length===1?'':'s'}</small></div>
      ${PL?'':`<i class="dpz l" data-drag="dz" data-e="l" title="Drag to start earlier or later" style="top:40px;height:30px"></i><i class="dpz r" data-drag="dz" data-e="r" title="Drag to change how long it takes" style="top:40px;height:30px"></i>`}</div>`;
    else h+=`<div class="dpc${sel?' sel':''}${w<96?' nar':''}${w<96&&th&&!cap?' nc':''}${nl>1?' cmp':''}${tt?' tt':''}${txt?' txt':''}${wb?' inw':''}" data-item="${i.id}" data-id="${i.id}" style="left:${x}px;width:${w}px">
      <div class="dph"><i class="dpar l">${ic('chevl',13,2.8)}</i><span class="tlc" ${PL?'':'data-drag="dmove"'} tabindex="0" role="slider" aria-label="Time of ${esc(i.title)}" aria-valuetext="${i.t}" title="Drag along the line to change the time" style="--k:${K.fg}">${ic(K.icon,15,2.2)}</span><i class="dpar r">${ic('chevr',13,2.8)}</i><b>${sel?i.t+' – '+toHHMM(en(i)%1440):i.t}</b>${w>=140&&!sel&&i.dur?`<small>${durTxt(i.dur)}</small>`:''}</div>
      <div class="tlpl" style="top:${top}px;height:${bh}px" title="${esc(i.title)}" data-t="${esc(i.t)}">${face}${num?`<i class="dpn" title="Its number on the map">${num}</i>`:''}<div>${kick}<b class="tln">${esc(i.title)}</b>${dpMeta(i)}${sub?`<p>${esc(sub)}</p>`:''}</div></div>
      ${cap?`<div class="dpcap" style="top:${top}px;width:${cap}px"><b class="tln">${esc(i.title)}</b>${sub?`<p>${esc(sub)}</p>`:''}</div>`:''}
      ${PL?'':`<i class="dpz l" data-drag="dz" data-e="l" title="Drag to start earlier or later" style="top:${top}px;height:${bh}px"></i><i class="dpz r" data-drag="dz" data-e="r" title="Drag to change how long it takes" style="top:${top}px;height:${bh}px"></i>`}</div>`;
    // between two stops: how you get there and the time left, as quiet words in the gap; pointed at, the gap fills and adds a stop there
    const n=tm[k+1];if(!n||st(n)<en(i))return;const a=x+w,b=dtX(st(n)),hp=hopFor(i,hd1(n)),free=r5(st(n)-en(i)-(hp?hp.min:0)),go=hp&&b-a>=40,fr=!PL&&free>=30&&b-a>=72;
    // not enough time to get there: the gap says how much is missing, and a tap moves the next stop later
    if(!PL&&hp&&free<0&&!dayFixed(n)&&b-a>=40){h+=`<button class="dpgap short${b-a<104?' st':''}" data-act="dspace" data-d="${d}" style="left:${a}px;width:${b-a}px" title="${esc(hp.txt)} · tap to move ${esc(n.title)} later"><span class="dpgo">${-free} min short</span><span class="dpways" role="button" tabindex="0" data-act="hopmenu" data-a="${i.id}" data-id="${n.id}" aria-label="${esc(hp.txt)} · change how you get there" title="Walk, metro or ${hp.both?hp.both.car:'car'}">${hopRows(hp)}</span></button>`;return}
    if(!go&&!fr)return;
    const t0=toHHMM(Math.ceil((en(i)+(hp?hp.min:0))/5)*5),inner=(go?(PL||hp.ride?`<span class="dpgo"${hp.ride?` title="${esc(hp.txt)}"`:''}>${ic(hp.icon,13,2.3)}<span>${hp.min} min</span></span>${hp.ride?`<span class="dpft dpride">${esc(hp.txt)}</span>`:''}`:`<span class="dpgo dpways" role="button" tabindex="0" data-act="hopmenu" data-a="${i.id}" data-id="${n.id}" aria-label="${esc(hp.txt)} · change how you get there" title="${esc(hp.txt)} · walk, metro or ${hp.both?hp.both.car:'car'}">${hopRows(hp)}</span>`):'')+(fr?`<span class="dpfr">${durTxt(free)} free${ic('plus',11,2.6)}</span>${hmB(d,t0,b-a)}`:''),
      at=`data-a="${i.id}" data-b="${n.id}" style="left:${a}px;width:${b-a}px"`,cls=`dpgap${b-a<104?' st':''}${cap?' cap':''}`;
    h+=fr?`<button class="${cls}" data-act="dpadd" data-d="${d}" data-t="${t0}" ${at} title="${esc((hp?hp.txt+' · ':'')+'Add something at '+t0)}">${inner}</button>`:`<span class="${cls}" ${at} title="${esc(hp.txt)}">${inner}</span>`});
  const last=tm[tm.length-1],le=Math.max(last?en(last):airEnd?0:9*60,airEnd?Math.ceil((airEnd+60)/5)*5:0);
  if(!PL&&le<22*60){const a=dtX(le);h+=`<button class="dpgap end${capEnd?' cap':''}" data-act="dpadd" data-d="${d}" data-t="${toHHMM(le)}" style="left:${a}px;width:${dtX(B1)-a}px"><span class="dpfr">${last||airEnd?'Free after '+toHHMM(le):'Nothing with a time yet'}${ic('plus',11,2.6)}</span></button>`}
  // still in the air from an overnight flight: the same ticket card as on the day it left, running until it lands
  for(const {i,end,last} of air){const K=KIND[i.kind]||KIND.other,x0=dtX(B0),w=Math.max(60,dtX(Math.min(end,B1))-x0-G),sel=UI.sel===i.id,sub=[i.local,i.sub].filter(Boolean).join(' · ');
    h=`<div class="dpc dpcont${sel?' sel':''}" data-item="${i.id}" style="left:${x0}px;width:${w}px"><div class="dph"><span class="tlc" style="--k:${K.fg}">${ic(K.icon,15,2.2)}</span><b>${last?'Lands '+toHHMM(end%1440):'In the air'}</b><small>Left ${esc(fmtDay(dayOfItem(i),{weekday:'short'}))} ${i.t}</small></div>
      <div class="tlpl" style="top:40px;height:156px" title="${esc(i.title)}">${tkFace(i)}<div><b class="tln">${esc(i.title)}</b>${sub?`<p>${esc(sub)}</p>`:''}</div></div></div>`+h}
  let ru='';const rs=P<30?180:P<48?120:60;for(let m=Math.ceil(B0/rs)*rs;m<=B1;m+=rs)ru+=`<span style="left:${dtX(m)}px">${String(m/60%24).padStart(2,'0')}:00</span>`;
  // sunset: a dashed line across the day and its time on the hour line
  {const ss=d!=null&&!PL?sunsetOn(d):null;if(ss!=null&&ss>=B0&&ss<=B1){h=`<i class="dpsunl" style="left:${dtX(ss)}px" title="Sunset ${toHHMM(ss)}"></i>`+h;ru+=`<span class="dpsun" style="left:${dtX(ss)}px">${ic('sun',11,2.4)}Sunset ${toHHMM(ss)}</span>`}}
  const ntH=nt.length?`<div class="dpnt"><span class="sl">No time yet · drag onto the line</span>${nt.map(i=>{const K=KIND[i.kind]||KIND.other;return `<span class="wchip" data-item="${i.id}" data-id="${i.id}"><span class="dpnk" data-drag="dmove" title="Drag onto the line to give it a time" style="color:${K.fg}">${ic(K.icon,14,2.2)}</span>${esc(i.title)}</span>`}).join('')}</div>`:'';
  loadThumbs(tm.filter(i=>!mv(i)&&i.kind!=='stay'&&!(i.photos&&i.photos[0])).map(i=>wkT(i.title)));
  const wd=dtX(B1);if(PL){DT.B0=B0keep;DT.PXH=PXkeep;DT.K=Kkeep}
  const lead=PL||d==null?'':(o.lead||'')+dayFixB(d)+dayOrderB(d);
  return `${lead?`<div class="dlead">${lead}</div>`:''}<div class="dpw"><div class="dpin" style="width:${wd}px">${h}<div class="dpru">${ru}</div></div></div>${ntH}`}
// the line keeps where you scrolled it while you stay on the same day; a new day opens at its first stop
function dtScroll(){const w=$('.dpw');if(!w)return;const f=w.querySelector('.dpc');if(UI.dpd===UI.day&&UI.dpsx!=null)w.scrollLeft=UI.dpsx;else{w.scrollLeft=f?Math.max(0,f.offsetLeft-4):0;UI.dpd=UI.day}UI.dpsx=w.scrollLeft;dtEdge(w)}
const dtEdge=w=>{const f=w.querySelector('.dpc');w.classList.toggle('ml',w.scrollLeft>(f?f.offsetLeft:4));w.classList.toggle('mr',w.scrollLeft+w.clientWidth<w.scrollWidth-4)};
document.addEventListener('scroll',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('dpw')){UI.dpsx=t.scrollLeft;dtEdge(t)}},true);
document.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.target.closest)return;const w=e.target.closest('#itin .dpw'),b=w&&w.closest('.dday');
  if(!w||b&&b.scrollHeight>b.clientHeight+2||w.scrollWidth<=w.clientWidth)return;e.preventDefault();w.scrollLeft+=e.deltaMode?e.deltaY*32:e.deltaY},{passive:false});
// ---------- phone: the days as an agenda, one card a day ----------
// The day's header: the city's photo with the date on it; a plain heading when the day has no city photo
function dayHead(d,c){const ph=c&&!c.travel&&!c.open&&!UI.nbmin?cityPhoto(c):'',ss=sunsetOn(d),sun=ss!=null?`<span class="dhs">${ic('sun',13,2.2)}Sunset ${toHHMM(ss)}</span>`:'',lbl=esc(dayLabel(d)),dt=esc(fmtDay(d));
  if(ph)return `<div class="agh2 dhero" data-act="goday" data-d="${d}" style="background-image:url('${esc(ph)}')"><small class="dhl" data-act="citycard" data-d="${d}"><span>Day ${d} · ${lbl}</span>${sun}</small><h3>${dt}</h3><button class="nbmin ph on" data-act="nbmin" title="Hide the photo so the map has more room">${ic('rows',15,2.2)}</button></div>`;
  return `<div class="agh2" data-act="goday" data-d="${d}"><h3>${dt}</h3><span>Day ${d}</span>${UI.nbmin&&c&&!c.travel&&!c.open&&cityPhoto(c)?`<button class="nbmin ph" data-act="nbmin" title="Show the photo">${ic('rowsbig',15,2.2)}</button>`:''}</div><div class="dsub" data-act="${c&&c.open?'cityday':'citycard'}" data-d="${d}"><span>${lbl}</span>${sun}</div>`}
// ---------- clearing a day ----------
// Plan this day fills a day with stops to start from; Clear this day takes them off again.
// A stop nobody touched (a template title, no place, price, link, note, photo or comment) goes; anything with
// something of ours in it moves to No date yet, so nothing real is lost. Flights, trains, stays and rides stay. One undo.
const TPLT=new Set(['Breakfast','One big sight','Coffee and a walk','Dinner','Morning sight','Lunch','Afternoon sight','Market or street','Night view']);
const dayClearable=d=>T.items.filter(i=>dayOfItem(i)===d&&!isMove(i)&&i.kind!=='stay'&&i.kind!=='ride'&&!i.fixed);
const tplBlank=i=>TPLT.has(i.title)&&i.lat==null&&!i.link&&i.price==null&&!i.note&&!(i.photos||[]).length&&!(i.comments||[]).length&&!i.grp;
function clearB(d){const send=dayRunText(d).length?`<button class="ghostb" data-act="dsend" data-d="${d}">${ic('share',13,2.4)}Send this day</button>`:'',
  clr=dayClearable(d).length?`<button class="ghostb" data-act="clearday" data-d="${d}">${ic('x',13,2.4)}Clear this day</button>`:'';
  return send||clr?`<div class="dtools dclr">${send}${clr}</div>`:''}
// a day as plain text for the group chat: each stop's time, name, length, price where it is paid, and a map link
function dayRunText(d){return T.items.filter(i=>dayOfItem(i)===d&&(!i.grp||isChosen(i))&&i.kind!=='ride'&&toMin(i.t)!=null).sort((a,b)=>toMin(a.t)-toMin(b.t))}
function dayText(d){const c=cityOnDay(d),L=dayRunText(d),out=[fmtDay(d,{weekday:'long',day:'numeric',month:'long'})+(c?' · '+c.name:'')];
  for(const i of L){const pr=i.price!=null&&i.price!==''&&i.cur?dPriceTxt({v:+i.price,cur:i.cur})+(i.per==='each'||!i.per?'':perShort(i)):'';
    out.push(i.t+'  '+i.title+(i.dur&&i.kind!=='stay'?' ('+durTxt(i.dur)+')':'')+(pr?' · '+pr:''));
    if(i.lat!=null&&i.kind!=='flight'&&i.kind!=='train')out.push('      https://maps.google.com/?q='+(+i.lat).toFixed(5)+','+(+i.lon).toFixed(5))}
  return out.join('\n')}
async function daySend(d){const text=dayText(d);
  try{if(navigator.share&&innerWidth<=820){await navigator.share({title:fmtDay(d),text});return}}catch(e){if(e&&e.name==='AbortError')return}
  let ok=false;try{await navigator.clipboard.writeText(text);ok=true}catch(e){}
  // where the clipboard API is refused (an embedded browser, an older phone), the old way: select a hidden text box and copy
  if(!ok){const ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;opacity:0;top:0';document.body.append(ta);ta.select();try{ok=document.execCommand('copy')}catch(e){}ta.remove()}
  toast(ok?'Day copied: paste it in the chat':'Could not copy the day')}
function agendaView(days){let h='<div class="agenda2">';
  for(const d of days){const c=cityOnDay(d);const its=T.items.filter(i=>dayOfItem(i)===d&&catOn(i.kind));const opts=its.filter(i=>i.grp&&!isChosen(i));
    const og=[...new Set(opts.map(i=>i.grp+':'+i.alt))];const dt=new Date(D0().getTime()+(d-1)*864e5);
    const optH=og.map(g=>{const [grp,alt]=g.split(':');const gi=opts.filter(i=>i.grp===grp&&i.alt===alt);const delta=altCost(grp,alt)-altCost(grp,T.choice[grp]||'A');
      return `<button class="ago2" data-act="choose" data-g="${grp}" data-a="${alt}"><span class="wol">${alt}</span><span class="agot">${esc(gi[0].kind==='stay'?'Other stay · '+stayShort(gi[0]):gi[0].sub||gi[0].title)}</span><em style="color:${delta<0?'var(--ok-ink)':'var(--muted)'}">${delta?(delta>0?'+':'−')+fmtN(Math.abs(delta)):''}</em></button>`}).join('');
    h+=`<section class="agd2${d===UI.day?' cur':''}" data-day="${d}">${innerWidth>820?'':dayHead(d,c)}
      ${its.filter(i=>!i.grp||isChosen(i)).length?stopList(its)+dayExtras(d)+clearB(d):dayExtras(d)+dayStart(d)}${og.length?`<details class="agopts2"><summary>${og.length} other option${og.length>1?'s':''}</summary>${optH}</details>`:''}</section>`}
  return h+'</div>'}


// ---------- phone trip: one strip for the whole trip, then the route top to bottom ----------
function cityEach(c){const L=legInto(c),S=stayEach(c);const sp=T.items.filter(i=>i.city===c.id&&inPlan(i)&&!isMove(i)&&i.kind!=='stay').reduce((a,i)=>a+(eachCost(i)||0),0);
  return c.travel?T.items.filter(i=>i.city===c.id&&inPlan(i)).reduce((a,i)=>a+(eachCost(i)||0),0):(L.v||0)+S.v+sp}
function tripRoute(){const st=cityStarts(),n=tripDays(),te=tripEach();const D=o=>fmtDay(o,{weekday:'short',day:'numeric'});
  const bw=bodyW()-32;
  let h=`<div class="rstrip"><div class="rsh"><b>${n} days · ${n-1} nights</b>${innerWidth<=820?`<button class="ghostb" data-act="pdf">${ic('download',14,2.2)}Save PDF</button>`:''}</div><div class="rscrub">${renderScrub(bw)}</div></div>`;
  h+='<div class="rroute"><i class="rrail"></i>';
  T.cities.forEach((c,k)=>{const s=st[c.id];
    if(false){const L=legInto(c);if(L.v!=null||L.min){const pl=L.mode==='flight';h+=`<div class="rleg${L.est?' rguess':''}"><i>${ic(pl?'plane':'train',11,2.3)}</i>${pl?'Flight':'Train'}${L.min?' · '+durTxt(L.min):''}<b>${L.v!=null?(L.est?'≈ ':'')+fmtN(L.v):''}</b></div>`}}
    const dates=c.open?D(s)+' – '+fmtDay(s+c.nights,{weekday:'short',day:'numeric',month:'short'}):c.travel?(c.id==='out'?D(s)+' – '+fmtDay(s+1,{weekday:'short',day:'numeric',month:'short'}):fmtDay(s,{weekday:'short',day:'numeric',month:'short'})):D(s)+' – '+fmtDay(s+c.nights,{weekday:'short',day:'numeric',month:'short'});
    const tot=cityEach(c);const nd=c.travel&&!c.open?`<span class="rnd pl" style="--c:${c.color}">${ic('plane',11,2.3)}</span>`:`<span class="rnd" style="--c:${c.color}"></span>`;
    const right=c.open?`<button class="ghostb" data-act="cityday" data-d="${s}">Choose a city</button>`:c.fixed||c.travel?'<span class="rfx">fixed</span>':`<span class="rstp"><button data-act="nightsm" data-id="${c.id}" aria-label="One night less in ${esc(cName(c))}">${ic('minus',12,2.6)}</button><em>${c.nights} <small>night${c.nights===1?'':'s'}</small></em><button data-act="nightsp" data-id="${c.id}" aria-label="One more night in ${esc(cName(c))}">${ic('plus',12,2.6)}</button></span>`;
    const w=Math.max(c.nights,c.travel?1:.5);const bar=`<div class="rtl"><span class="gbar${c.fixed||c.travel?' fx':''}" style="left:${(s-1)/n*100}%;width:${w/n*100}%;--c:${c.color}"${c.fixed||c.travel?'':` data-drag="cmove" data-id="${c.id}"`} data-act="opencity" data-id="${c.id}" aria-label="${esc(c.open?'Days without a city':cName(c))}">${c.fixed||c.travel?'':`<span class="tsh r" data-drag="nights" data-id="${c.id}"></span>`}</span></div>`;
    h+=`<div class="rswp" data-rc="${c.id}" data-city-row="${c.id}">${c.fixed||c.travel?'':`<button class="rrm" data-act="cityx" data-id="${c.id}">Remove</button>`}<div class="rstop"${c.fixed||c.travel?'':` data-drag="rrow" data-id="${c.id}"`}>${nd}<div class="rtx" data-act="${c.open?'cityday':c.travel&&!c.fixed?'opencity':'citycard'}" data-id="${c.id}" data-d="${s}"><b>${c.open?`${c.nights} day${c.nights===1?'':'s'} without a city`:esc(cName(c))}</b><small>${dates}${tot?' · '+fmtN(tot):''}</small></div>${right}${bar}</div></div>`});
  h+='</div>';
  h+=`<div class="rgr"><label class="fd"><select id="addcity" aria-label="Add a city"><option value="">+ Add a city…</option>${KNOWN_CITIES.filter(k=>!T.cities.some(c=>c.name===k[0])).map(k=>`<option>${esc(k[0])}</option>`).join('')}<option value="?">Another city…</option></select></label></div>`;
  const over=te.total-T.budget;
  h+=`<div class="tssum"><div><small>Back in Bogotá</small><b>${fmtDay(n)}</b></div><div><small>Each person</small><b>${fmtN(te.total)}</b></div><div class="${over>0?'over':'under'}"><small>${over>0?'Over budget':'Left in budget'}</small><b>${fmtN(Math.abs(over))}</b></div></div>`;
  return `<div class="troute" style="--n:${n}">${h}</div>`}
// ---------- dragging: items, chips, the day window, city nights ----------
function initItinDrag(){let D=null;
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#itin .wb[data-item],#itin .dpc[data-id]');if(!b||e.target.closest('[data-act]'))return;
    const id=b.dataset.item||b.dataset.id,i=T.items.find(x=>x.id===id);if(!i)return;
    if(e.shiftKey||e.ctrlKey||e.metaKey||(UI.msel&&UI.msel.length)){e.preventDefault();e.stopPropagation();if(Date.now()-(window.JUSTDRAG||0)<350)return;mselToggle(id)}},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&UI.msel&&UI.msel.length){UI.msel=[];render()}});
  // two fingers on the day strip: spread or pinch to scale the window, the middle between the fingers sets where it sits
  {let last=0;document.addEventListener('touchend',e=>{if(!PH()||e.changedTouches.length!==1||e.touches.length)return;const ax=e.target.closest&&e.target.closest('#ibody .axis');if(!ax)return;const now=Date.now();
    if(now-last<320){last=0;const whole=(UI.hz||1)<=hzMin()+.01;UI.hz=whole?1:hzMin();renderItin.at=null;renderItin();const b=$('#ibody');if(b&&!whole)b.scrollLeft=0;e.preventDefault()}else last=now},true)}
  // two fingers on the phone timeline stretch the hours; the time under the fingers stays put
  {let Z=null;const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
   document.addEventListener('touchstart',e=>{if(!PH()||e.touches.length!==2)return;const body=$('#ibody');if(!body||!body.contains(e.touches[0].target)||!body.contains(e.touches[1].target))return;if(!body.querySelector('.axis'))return;
     const r=body.getBoundingClientRect(),mx=(e.touches[0].clientX+e.touches[1].clientX)/2-r.left;
     const els=[...body.querySelectorAll('.axis>span,.gl,.wb,#gline')].map(el=>({el,l:parseFloat(el.style.left)||0,w:el.classList.contains('wb')&&!el.classList.contains('opt')?parseFloat(el.style.width)||0:0}));
     const rows=[...body.querySelectorAll('.wrow,.axis')].map(el=>({el,w:parseFloat(el.style.width)||el.offsetWidth}));
     Z={body,els,rows,d0:dist(e.touches),k0:Math.max(hzMin(),UI.hz||1),r:1,mx,cx:mx+body.scrollLeft,raf:0};e.preventDefault()},{passive:false,capture:true});
   const frame=()=>{if(!Z)return;Z.raf=0;const L=LB(),r=Z.r;for(const o of Z.els){o.el.style.left=(L+(o.l-L)*r)+'px';if(o.w)o.el.style.width=Math.max(26,o.w*r)+'px'}for(const o of Z.rows)o.el.style.width=(L+(o.w-L)*r)+'px';Z.body.scrollLeft=L+(Z.cx-L)*r-Z.mx};
   document.addEventListener('touchmove',e=>{if(!Z)return;e.preventDefault();if(e.touches.length<2)return;const k=clamp(Z.k0*dist(e.touches)/Z.d0,hzMin(),3.5);Z.r=k/Z.k0;if(!Z.raf)Z.raf=requestAnimationFrame(frame)},{passive:false,capture:true});
   const end=e=>{if(!Z||(e.touches&&e.touches.length>=2))return;const z=Z;Z=null;if(z.raf)cancelAnimationFrame(z.raf);window.JUSTDRAG=Date.now();if(Math.abs(z.r-1)<.01)return;
     UI.hz=z.k0*z.r;renderItin();const b=$('#ibody');if(b)b.scrollLeft=LB()+(z.cx-LB())*z.r-z.mx};
   document.addEventListener('touchend',end,true);document.addEventListener('touchcancel',end,true)}
  let PZ=null;const tdist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  document.addEventListener('touchstart',e=>{if(e.touches.length!==2)return;let vp=null;for(const t of e.touches){const el=t.target.closest&&t.target.closest('.svp,.rstrip,#scrub');if(el){vp=el.classList.contains('svp')?el:el.querySelector('.svp');if(vp)break}}if(!vp)return;D=null;const n=tripDays(),fw=+vp.dataset.fw;
    const t=e.touches,b=vp.getBoundingClientRect(),mx=(t[0].clientX+t[1].clientX)/2-b.left,CW=vp.querySelector('.strk').offsetWidth/n;
    PZ={vp,n,fw,d0:tdist(t),z0:scrubZ(fw,n),at:(mx+vp.scrollLeft-vp.querySelector('.strk').offsetLeft)/CW};e.preventDefault()},{passive:false,capture:true});
  document.addEventListener('touchmove',e=>{if(!PZ||e.touches.length!==2)return;e.preventDefault();const t=e.touches,vp=PZ.vp,b=vp.getBoundingClientRect(),mx=(t[0].clientX+t[1].clientX)/2-b.left;
    UI.sz=clamp(PZ.z0*tdist(t)/PZ.d0,1,4);const tmp=document.createElement('div');tmp.innerHTML=renderScrub(PZ.fw);vp.innerHTML=tmp.firstChild.innerHTML;
    const CW=PZ.fw*UI.sz/PZ.n;vp.scrollLeft=PZ.at*CW+vp.querySelector('.strk').offsetLeft-mx;UI.sxl=vp.scrollLeft},{passive:false,capture:true});
  document.addEventListener('touchend',e=>{if(!PZ||e.touches.length>=2)return;PZ=null;window.JUSTDRAG=Date.now()},true);
  // phone route: drag a divider in the strip, swipe a stop left to remove, hold a stop to move it in the order
  let R=null;
  document.addEventListener('pointerdown',e=>{const k=e.target.closest('[data-drag="rknob"]');const row=!k&&!e.target.closest('.gbar')&&e.target.closest('[data-drag="rrow"]');if(!k&&!row)return;if(e.target.closest('button'))return;
    $$('.rswp.open').forEach(x=>{if(!row||x!==row.parentElement)x.classList.remove('open')});
    if(k){const c=cityById(k.dataset.id),nx=T.cities[T.cities.indexOf(c)+1];const bar=k.parentElement;R={kind:'knob',k,c,nx,x0:e.clientX,n0:c.nights,m0:nx&&(!nx.travel||nx.open)?nx.nights:null,DW:bar.offsetWidth/tripDays()};k.classList.add('on');e.preventDefault();k.setPointerCapture&&k.setPointerCapture(e.pointerId);return}
    const sw=row.parentElement;R={kind:'row',row,sw,c:cityById(row.dataset.id),x0:e.clientX,y0:e.clientY,ax:null,open:sw.classList.contains('open'),t:setTimeout(()=>{if(R&&!R.ax){R.ax='v';R.row.classList.add('lift');navigator.vibrate&&navigator.vibrate(12)}},e.pointerType==='touch'?320:180),pid:e.pointerId}},true);
  document.addEventListener('pointermove',e=>{if(!R)return;const dx=e.clientX-R.x0,dy=e.clientY-(R.y0||0);
    if(R.kind==='knob'){let d=Math.round(dx/R.DW);d=Math.max(d,1-R.n0);if(R.m0!=null)d=Math.min(d,R.m0-1);if(R.n0+d<1)d=1-R.n0;R.d=d;
      let tip=$('#rtip');if(!tip){tip=document.createElement('span');tip.id='rtip';tip.className='rtip';R.k.parentElement.appendChild(tip)}tip.style.left=R.k.style.left;
      tip.textContent=R.c.name+' '+(R.n0+d)+(R.m0!=null?' · '+R.nx.name+' '+(R.m0-d):' nights');const lo=(1-R.n0)*R.DW,hi=R.m0!=null?(R.m0-1)*R.DW:1e4,fx=Math.max(lo,Math.min(hi,dx));R.k.style.transition='none';R.k.style.transform=`translateX(${fx}px)`;tip.style.transform=`translateX(calc(-50% + ${d*R.DW}px))`;return}
    if(!R.ax){if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)){R.ax='h';clearTimeout(R.t)}else if(Math.abs(dy)>8){clearTimeout(R.t);R=null;return}else return}
    e.preventDefault();if(!R.cap){R.cap=1;try{R.row.setPointerCapture(R.pid)}catch(_){}}
    if(R.ax==='h'){const off=Math.min(0,Math.max(-110,dx+(R.open?-92:0)));R.row.style.transition='none';R.row.style.transform=`translateX(${off}px)`;R.off=off}
    else{R.row.style.transform=`translateY(${dy}px)`;$$('.rswp.dropt').forEach(x=>x.classList.remove('dropt'));const t=document.elementsFromPoint(e.clientX,e.clientY).map(el=>el.closest&&el.closest('.rswp')).find(x=>x&&x!==R.sw);
      const tc=t&&cityById(t.dataset.rc);R.to=tc&&!tc.travel&&!tc.fixed?tc:null;if(R.to)t.classList.add(dy>0?'dropt':'dropb')}},{passive:false});
  document.addEventListener('touchmove',e=>{if(R&&R.ax)e.preventDefault()},{passive:false});
  const rEnd=e=>{if(!R)return;const r=R;R=null;clearTimeout(r.t);
    if(r.kind==='knob'){$('#rtip')&&$('#rtip').remove();r.k.classList.remove('on');r.k.style.transition='';r.k.style.transform=r.d?`translateX(${r.d*r.DW}px)`:'';if(r.d){window.JUSTDRAG=Date.now();change(()=>{r.c.nights=r.n0+r.d;if(r.m0!=null)r.nx.nights=r.m0-r.d},{text:'changed nights in '+r.c.name+(r.m0!=null?' and '+r.nx.name:'')});toast(r.c.name+' '+(r.n0+r.d)+' nights'+(r.m0!=null?' · '+r.nx.name+' '+(r.m0-r.d):''),true)}return}
    r.row.style.transition='';r.row.style.transform='';r.row.classList.remove('lift');$$('.rswp.dropt,.rswp.dropb').forEach(x=>x.classList.remove('dropt','dropb'));
    if(r.ax==='h'){window.JUSTDRAG=Date.now();r.sw.classList.toggle('open',(r.off||0)<-46)}
    else if(r.ax==='v'&&r.to){window.JUSTDRAG=Date.now();const down=e.clientY>r.y0;change(()=>{const a=T.cities;a.splice(a.indexOf(r.c),1);a.splice(a.indexOf(r.to)+(down?1:0),0,r.c)},{text:'moved '+r.c.name+' in the order'});toast(r.c.name+' moved',true)}
    else if(r.ax==='v'){}};
  document.addEventListener('pointerup',rEnd,true);document.addEventListener('pointercancel',rEnd,true);
  // on a touch screen a block or chip lifts only after a long press, so a swipe still scrolls the timeline
  let LP=null;const lpCancel=()=>{if(LP){clearTimeout(LP.t);LP=null}};
  document.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;const h=e.target.closest('[data-drag="item"],[data-drag="chip"]');if(!h||!h.closest('#itin'))return;
    LP={x:e.clientX,y:e.clientY,t:setTimeout(()=>{if(!LP)return;LP=null;const box=h.closest('[data-item]');const i=box&&T.items.find(x=>x.id===box.dataset.item);if(!i)return;
      D={kind:'move',i,box,x0:e.clientX,y0:e.clientY,moved:false,chip:h.dataset.drag==='chip',left:box.offsetLeft,w:box.offsetWidth,touch:1};box.classList.add('lift');navigator.vibrate&&navigator.vibrate(12)},380)}},true);
  document.addEventListener('pointermove',e=>{if(LP&&Math.hypot(e.clientX-LP.x,e.clientY-LP.y)>8)lpCancel()},true);
  document.addEventListener('pointerup',lpCancel,true);document.addEventListener('pointercancel',e=>{lpCancel();if(D&&D.touch&&!D.moved){D.box.classList.remove('lift');D=null}},true);
  document.addEventListener('touchmove',e=>{if(D&&D.touch)e.preventDefault()},{passive:false});
  document.addEventListener('pointerdown',e=>{const h=e.target.closest('[data-drag]');if(!h||!h.closest('#itin'))return;const kind=h.dataset.drag;if(e.pointerType==='touch'&&(kind==='item'||kind==='chip'||kind==='rz'))return;
    if(kind==='rz'||kind==='item'||kind==='chip'){const box=h.closest('[data-item]');const i=T.items.find(x=>x.id===box.dataset.item);if(!i)return;
      D={kind:kind==='rz'?'rz':'move',i,box,x0:e.clientX,y0:e.clientY,moved:false,chip:kind==='chip',left:box.offsetLeft,w:box.offsetWidth}}
    else if(kind.startsWith('win')){const n=tripDays(),CW=h.closest('.strk,.nbt').offsetWidth/n;D={kind,x0:e.clientX,win:[...(UI.scope==='week'?UI.win:UI.scope==='trip'?[1,n]:scrubWin())],CW}}
    else if(kind==='cmove'){const c=cityById(h.dataset.id);D={kind,c,bar:h,x0:e.clientX,y0:e.clientY,PX:h.offsetWidth/Math.max(c.nights,.5)+.0001,ax:null}}
    else if(kind==='nights'){e.stopPropagation();const c=cityById(h.dataset.id);D={kind,c,x0:e.clientX,n0:c.nights,PX:h.parentElement.offsetWidth/Math.max(c.nights,.5)}}
    if(D){e.preventDefault();h.setPointerCapture&&h.setPointerCapture(e.pointerId)}});
  // one frame per screen refresh: the whole block follows the finger, lifted; a dashed slot shows where it will land,
  // on the 15-minute grid and the day row under the finger; near an edge the timeline scrolls along
  const moveFrame=()=>{if(!D||D.kind!=='move')return;D.raf=0;const {x,y}=D.ev,b=$('#ibody');if(!b)return;
    if(!D.row0){D.row0=D.box.closest('.wrow');D.sl0=b.scrollLeft;D.st0=b.scrollTop;
      D.box.classList.add('lift','dragging');
      D.grp=(mselOn(D.i.id)?UI.msel.filter(id=>id!==D.i.id):[]).map(id=>({i:T.items.find(v=>v.id===id),el:b.querySelector(`.wb[data-item="${id}"]`)})).filter(g=>g.i&&g.el);D.grp.forEach(g=>g.el.classList.add('lift','dragging'))}
    const br=b.getBoundingClientRect(),E=36,L=LB()+E;let vx=0,vy=0;
    if(x<br.left+L)vx=x-(br.left+L);else if(x>br.right-E)vx=x-(br.right-E);if(y<br.top+E)vy=y-(br.top+E);else if(y>br.bottom-E)vy=y-(br.bottom-E);
    if(vx||vy){const sp=v=>Math.sign(v)*Math.min(16,Math.abs(v)/2.5+2);const l0=b.scrollLeft,t0=b.scrollTop;b.scrollLeft+=sp(vx);b.scrollTop+=sp(vy);if(b.scrollLeft!==l0||b.scrollTop!==t0)D.raf=requestAnimationFrame(moveFrame)}
    const dx=x-D.x0+b.scrollLeft-D.sl0,dy=y-D.y0+b.scrollTop-D.st0,tf=`translate(${dx}px,${dy}px)`;
    D.box.style.transform=tf;D.grp.forEach(g=>g.el.style.transform=tf);
    const r=document.elementsFromPoint(x,y).find(el=>el.classList&&el.classList.contains('wrow'))||D.row;
    if(r!==D.row){D.row&&D.row.classList.remove('dropt');r&&r.classList.add('dropt');D.row=r}
    if(D.chip){D.box.style.position='relative';D.box.style.zIndex=20;D.m=null;return}
    const mm=clamp(Math.round(xT(D.left+dx)/15)*15,H0,H1-15);D.m=mm;
    D.ty=r&&D.row0?r.getBoundingClientRect().top-D.row0.getBoundingClientRect().top:0;D.tx=tX(mm)-D.left;
    // the slot sits in the day row it will land in, in the same place a block there would
    let sl=$('#dslot');if(!sl){sl=document.createElement('div');sl.id='dslot';sl.className='dslot'}const tr=r||D.row0;if(sl.parentElement!==tr)tr.appendChild(sl);
    sl.style.left=tX(mm)+'px';sl.style.top=D.box.offsetTop+'px';sl.style.width=D.box.offsetWidth+'px';sl.style.height=D.box.offsetHeight+'px';
    let g=$('#gline');if(!g){g=document.createElement('div');g.id='gline';g.className='ghostline';b.appendChild(g)}g.style.left=tX(mm)+'px';
    const dd=r?+r.dataset.day:null;g.innerHTML='<b>'+(dd?fmtDay(dd,{weekday:'short',day:'numeric'})+' · ':'')+toHHMM(mm)+'</b>'};
  // let go: the block glides into its slot (or back where it was) before the timeline redraws
  const settle=(d,to,then)=>{const els=[d.box,...(d.grp||[]).map(g=>g.el)],sl=$('#dslot');if(sl)sl.remove();
    els.forEach(el=>{el.classList.remove('lift');el.style.transition='transform var(--dur-2) var(--ease),scale var(--dur-2) var(--ease),rotate var(--dur-2) var(--ease),box-shadow var(--dur-2) var(--ease)';el.style.transform=to});
    setTimeout(()=>{els.forEach(el=>el.classList.remove('dragging'));then()},190)};
  window.itDragging=()=>!!(D&&D.moved);
  document.addEventListener('pointermove',e=>{if(!D)return;const dx=e.clientX-D.x0,dy=e.clientY-(D.y0||0);if(Math.abs(dx)+Math.abs(dy)>4)D.moved=true;if(!D.moved)return;
    if(D.kind==='move'){D.ev={x:e.clientX,y:e.clientY};if(!D.raf)D.raf=requestAnimationFrame(moveFrame)}
    else if(D.kind==='rz'){D.box.style.width=Math.max(26,D.w+dx)+'px';D.dur=Math.max(15,Math.round((xT(D.left+D.w+dx)-xT(D.left))/15)*15)}
    else if(D.kind.startsWith('win')){const k=Math.round(dx/D.CW);const n=tripDays();let [s,len]=D.win;if(D.kind==='win')s=clamp(s+k,1,n-len+1);else if(D.kind==='winl'){const ns=clamp(s+k,1,s+len-1);len+=s-ns;s=ns}else len=clamp(len+k,1,n-s+1);
      UI.scope=len===1?'day':'week';UI.win=[s,len];UI.day=s;const sw=$('.swin'),th=$('.sthumb');const [s0,l0]=D.win;sw.classList.add('drag');th&&th.classList.add('drag');
      // the window snaps from day to day with a short glide, so the bright days, the city name and the day mark always sit inside it
      sw.style.left=(s-1)*D.CW+'px';sw.style.width=len*D.CW+'px';if(th){th.style.left=sw.style.left;th.style.width=sw.style.width}scrubMark(sw.parentElement,UI.win[0],UI.win[1])}
    else if(D.kind==='cmove'){if(!D.ax)D.ax=Math.abs(dx)>=Math.abs(dy)?'h':'v';D.bar.classList.add('dragging');
      if(D.ax==='h'){const ci=T.cities.indexOf(D.c),pv=T.cities[ci-1];const PX=(D.bar.parentElement.offsetWidth?$('.tsc')?parseFloat(getComputedStyle($('.tsc')).getPropertyValue('--tw'))/tripDays():D.PX:D.PX)||D.PX;
        let k=Math.round(dx/PX);if(!pv||pv.fixed)k=Math.max(0,k);if(pv)k=Math.max(k,-pv.nights+(pv.fixed?0:0));D.k=pv&&!pv.fixed?k:0;D.bar.style.transform=`translateX(${D.k*PX}px)`}
      else{D.bar.style.transform=`translateY(${dy}px)`;D.bar.style.zIndex=5;$$('[data-city-row].dropt').forEach(r=>r.classList.remove('dropt'));const r=document.elementsFromPoint(e.clientX,e.clientY).map(el=>el.closest&&el.closest('[data-city-row]')).find(r=>r&&r.dataset.cityRow!==D.c.id);
        const tc=r&&cityById(r.dataset.cityRow);D.to=tc&&!tc.fixed&&tc!==D.c?tc:null;if(D.to)r.classList.add('dropt')}}
    else if(D.kind==='nights'){const k=Math.round(dx/(D.PX||20));D.n=clamp(D.n0+k,0,30);const bar=D.c&&$(`[data-city-row="${D.c.id}"] .gbar`);if(bar)bar.style.width=Math.max(D.n,.5)*D.PX-3+'px'}});
  const dEnd=e=>{if(!D)return;if(D.kind==='move'&&D.moved&&D.raf){cancelAnimationFrame(D.raf);moveFrame()}const d=D;D=null;if(d.raf)cancelAnimationFrame(d.raf);const g=$('#gline');if(g)g.remove();const rp=window.RPEND;window.RPEND=0;if(rp)setTimeout(render,0);
    if(!d.moved){if(d.box)d.box.classList.remove('lift');if(d.touch&&d.kind==='move'&&!d.chip&&e.type==='pointerup'){window.JUSTDRAG=Date.now();mselToggle(d.i.id);return}if(d.kind&&d.kind.startsWith('win')){const k=$('.swin')&&e.target.closest('.strk,.nbt');if(k){const dd=Math.floor((e.clientX-k.getBoundingClientRect().left)/d.CW)+1;const el=k.querySelector(`.scd[data-d="${dd}"],[data-nbd="${dd}"]`);el&&el.click()}}return}
    window.JUSTDRAG=Date.now();if(d.box)d.box.dataset.moved='1';
    if(d.kind==='move'){const r=document.elementsFromPoint(e.clientX,e.clientY).find(el=>el.classList&&el.classList.contains('wrow'))||d.row;$$('.wrow.dropt').forEach(r=>r.classList.remove('dropt'));
      const i=d.i;const day=r?+r.dataset.day:dayOfItem(i);const m=d.m;
      if(day==null||e.type==='pointercancel'){if(d.chip)render();else settle(d,'translate(0,0)',render);return}const c=cityOnDay(day);
      const d0=dayOfItem(i),dd=d0!=null?day-d0:0,dm=m!=null&&toMin(i.t)!=null?m-toMin(i.t):0,n=tripDays(),many=d.grp&&d.grp.length?(d.grp.length+1)+' stops':'';
      const go=()=>{change(()=>{i.city=c.id;i.dOff=day-cityStarts()[c.id];if(m!=null&&m>=0)i.t=toHHMM(m);else if(!i.t)i.t=freeSlot(day,i.dur,i.id);
        // the rest of the selection moves by the same days and minutes
        for(const g of d.grp||[]){const gi=g.i,gd=dayOfItem(gi);if(gd!=null){const nd=clamp(gd+dd,1,n),gc=cityOnDay(nd);gi.city=gc.id;gi.dOff=nd-cityStarts()[gc.id]}if(toMin(gi.t)!=null)gi.t=toHHMM(clamp(toMin(gi.t)+dm,0,H1-(gi.dur||15)))}},
        {text:'moved '+(many||i.title)+' to Day '+day+(i.t?' · '+i.t:''),ref:i.id});toast((many?many+' moved':'Moved')+' to '+fmtDay(day,{weekday:'short',day:'numeric'})+(i.t?' · '+i.t:''),true)};
      if(d.chip||d.tx==null)go();else settle(d,`translate(${d.tx}px,${d.ty}px)`,go)}
    else if(d.kind==='rz'){if(d.dur)change(()=>d.i.dur=d.dur,{text:'changed how long '+d.i.title+' takes'})}
    else if(d.kind.startsWith('win')){for(const sw of $$('.swin,.sthumb')){sw.classList.remove('drag');sw.style.left=(UI.win[0]-1)*d.CW+'px';sw.style.width=UI.win[1]*d.CW+'px'}setTimeout(render,230)}
    else if(d.kind==='cmove'){$$('[data-city-row].dropt').forEach(r=>r.classList.remove('dropt'));const c=d.c;
      if(d.ax==='h'&&d.k){const pv=T.cities[T.cities.indexOf(c)-1];change(()=>pv.nights+=d.k,{text:'moved '+c.name+' '+Math.abs(d.k)+' day'+(Math.abs(d.k)>1?'s':'')+(d.k>0?' later':' earlier')});toast(c.name+' now from '+fmtDay(cityStarts()[c.id],{day:'numeric',month:'short'}),true)}
      else if(d.ax==='v'&&d.to){change(()=>{const a=T.cities;a.splice(a.indexOf(c),1);a.splice(a.indexOf(d.to)+(d.y0<e.clientY?1:0),0,c)},{text:'moved '+c.name+' in the order'});toast(c.name+' moved',true)}
      else render()}
    else if(d.kind==='nights'&&d.n!=null&&d.n!==d.n0)change(()=>d.c.nights=d.n,{text:(d.n>d.n0?'added':'removed')+' nights in '+d.c.name})};
  document.addEventListener('pointerup',dEnd);document.addEventListener('pointercancel',e=>{if(D&&D.moved)dEnd(e)});
  // desktop day line: grab a card (or its icon) and the whole card lifts and follows the pointer along the hours; a dashed
  // slot shows the 5-minute time it lands on, and letting go glides it there. Onto a date in the route bar: that day, same
  // time. A card's edge changes how long it takes. On a touch screen a card lifts after a short hold, so a swipe still scrolls.
  {let M=null,LP=null;const r5=m=>Math.round(m/5)*5;
   const start=(e,h,x,y)=>{const box=h.closest('[data-id]'),pin=$('.dpin');const i=box&&T.items.find(v=>v.id===box.dataset.id);if(!i||!pin)return false;
     M={pid:e.pointerId,kind:h.dataset.drag,edge:h.dataset.e,i,box,pin,h,x0:x,y0:y,s0:toMin(i.t),d0:i.dur||60,chip:box.classList.contains('wchip'),moved:false,w:pin.closest('.dpw')};return true};
   document.addEventListener('pointerdown',e=>{if(e.button)return;let h=e.target.closest('[data-drag="dmove"],[data-drag="dz"]');const card=!h&&e.target.closest('.dpc .tlpl');
     if(card){if(e.shiftKey||e.ctrlKey||e.metaKey||e.target.closest('button,a'))return;h=card.closest('.dpc').querySelector('[data-drag="dmove"]')}
     if(!h||!h.closest('#itin'))return;
     if(card&&e.pointerType==='touch'){const x=e.clientX,y=e.clientY;LP={x,y,t:setTimeout(()=>{LP=null;if(start(e,h,x,y)){M.touch=1;mv({clientX:x,clientY:y},1);navigator.vibrate&&navigator.vibrate(12)}},350)};return}
     e.preventDefault();if(!card)e.stopPropagation();start(e,h,e.clientX,e.clientY)},true);
   document.addEventListener('touchmove',e=>{if(M&&M.touch)e.preventDefault()},{passive:false});
   const pills=()=>[...M.pin.querySelectorAll('.dpgap[data-a]')];
   const mv=(e,force)=>{const dx0=e.clientX-M.x0,dy=e.clientY-M.y0;
     if(!M.moved){if(!force&&Math.abs(dx0)+Math.abs(dy)<4)return;M.moved=true;try{M.h.setPointerCapture(M.pid)}catch(_){}M.h.classList.add('on');M.box.classList.add('lift');M.pin.classList.add('moving');document.body.classList.add('dpdrag');M.sl0=M.w?M.w.scrollLeft:0;M.l0=M.box.offsetLeft;
       M.grp=(M.kind==='dmove'&&!M.chip&&mselOn(M.i.id)?UI.msel.filter(id=>id!==M.i.id):[]).map(id=>({i:T.items.find(v=>v.id===id),el:M.pin.querySelector(`.dpc[data-id="${id}"]`)})).filter(g=>g.i&&g.el&&toMin(g.i.t)!=null);
       M.grp.forEach(g=>{g.l0=g.el.offsetLeft;g.el.classList.add('lift')})}
     M.ev=e;const dx=dx0+(M.w?M.w.scrollLeft-M.sl0:0);const P=DT.PXH,tb=M.box.querySelector('.dph b');
     // over a date in the route bar: that day, same time
     const nd=document.elementsFromPoint(e.clientX,e.clientY).map(el=>el.closest&&el.closest('[data-nbd]')).find(Boolean);$$('.nbt .drop').forEach(x=>x!==nd&&x.classList.remove('drop'));M.day=M.kind==='dmove'&&nd?+nd.dataset.nbd:null;if(M.day)nd.classList.add('drop');
     if(M.kind==='dz'){let s=M.s0,u=M.d0;if(M.edge==='r')u=Math.max(15,r5(dtM(dtX(M.s0+M.d0)+dx)-M.s0));else{const e2=M.s0+M.d0;s=Math.min(e2-15,r5(dtM(dtX(M.s0)+dx)));u=e2-s}M.s=s;M.u=u;
       M.box.style.left=dtX(s)+'px';M.box.style.width=Math.max(DT.CW,dtX(s+u)-dtX(s)-DT.GAP)+'px';if(tb)tb.textContent=toHHMM(s)+' – '+toHHMM((s+u)%1440);return}
     if(M.chip){M.box.style.transform=`translate(${dx0}px,${dy}px)`;const r=M.pin.getBoundingClientRect();const over=e.clientY>r.top-20&&e.clientY<r.bottom;let mk=M.pin.querySelector('.dpmark');
       if(over&&!M.day){M.s=clamp(r5(dtM(e.clientX-r.left)),0,24*60-M.d0);if(!mk){mk=document.createElement('i');mk.className='dpmark';M.pin.appendChild(mk)}mk.style.left=dtX(M.s)+'px';mk.innerHTML=`<b>${toHHMM(M.s)}</b>`}else{M.s=null;mk&&mk.remove()}return}
     const s=clamp(r5(dtM(M.l0+dx)),0,24*60-M.d0);M.s=s;const fx=clamp(M.l0+dx,dtX(0),dtX(24*60-M.d0));
     M.box.style.left=fx+'px';M.box.style.transform=M.day?`translateY(${dy}px)`:'';M.grp.forEach(g=>g.el.style.left=g.l0+fx-M.l0+'px');
     let sl=M.pin.querySelector('.dpslot'),tl=M.box.querySelector('.tlpl');if(!sl){sl=document.createElement('i');sl.className='dpslot';M.pin.appendChild(sl)}
     sl.style.cssText=M.day?'display:none':`left:${dtX(s)}px;top:${tl.style.top};height:${tl.style.height};width:${M.box.offsetWidth}px`;
     if(tb)tb.textContent=toHHMM(s)+' – '+toHHMM((s+M.d0)%1440);
     // the walk or ride either side stays in its gap
     for(const p of pills()){if(!p.dataset.a)continue;const a=M.pin.querySelector(`.dpc[data-id="${p.dataset.a}"]`),b=M.pin.querySelector(`.dpc[data-id="${p.dataset.b}"]`);if(a&&b&&(a===M.box||b===M.box)){const l=a.offsetLeft+a.offsetWidth;p.style.left=l+'px';p.style.width=Math.max(0,b.offsetLeft-l)+'px'}}};
   // near the left or right edge the line scrolls along while the card is held there
   const auto=()=>{if(!M||!M.moved||!M.w||!M.ev){if(M)M.raf=requestAnimationFrame(auto);return}const r=M.w.getBoundingClientRect(),x=M.ev.clientX,E=48;const v=x<r.left+E?x-(r.left+E):x>r.right-E?x-(r.right-E):0;
     if(v&&M.kind!=='dz'){const l=M.w.scrollLeft;M.w.scrollLeft+=Math.sign(v)*Math.min(14,Math.abs(v)/3+2);if(M.w.scrollLeft!==l)mv(M.ev,1)}M.raf=requestAnimationFrame(auto)};
   document.addEventListener('pointermove',e=>{if(LP&&Math.hypot(e.clientX-LP.x,e.clientY-LP.y)>8){clearTimeout(LP.t);LP=null}if(!M)return;mv(e);if(M.moved&&!M.raf)M.raf=requestAnimationFrame(auto)});
   const end=e=>{if(LP){clearTimeout(LP.t);LP=null}if(!M)return;const m=M;M=null;if(m.raf)cancelAnimationFrame(m.raf);document.body.classList.remove('dpdrag');$$('.nbt .drop').forEach(x=>x.classList.remove('drop'));const mk=m.pin.querySelector('.dpmark');mk&&mk.remove();
     const sl=m.pin.querySelector('.dpslot');if(sl)sl.remove();
     if(!m.moved){m.box.classList.remove('lift');if(m.touch&&e.type==='pointerup'){window.JUSTDRAG=Date.now();mselToggle(m.i.id)}return}window.JUSTDRAG=Date.now();const i=m.i,cancel=e.type==='pointercancel';
     if(!cancel&&m.day&&m.day!==dayOfItem(i)){const c=cityOnDay(m.day);if(c){change(()=>{i.city=c.id;i.dOff=m.day-cityStarts()[c.id]},{text:'moved '+i.title+' to Day '+m.day,ref:i.id});toast('Moved to '+fmtDay(m.day)+(i.t?' · '+i.t:''),true);return}}
     if(!cancel&&m.kind==='dz'&&m.s!=null&&(m.s!==m.s0||m.u!==m.d0)){change(()=>{i.t=toHHMM(m.s);i.dur=m.u},{text:'changed how long '+i.title+' takes',ref:i.id});return}
     // the card (and the rest of the selection) glides into its slot, or back, before the line redraws
     const els=[m.box,...(m.grp||[]).map(g=>g.el)],ok=!cancel&&m.kind==='dmove'&&!m.chip&&m.s!=null&&m.s!==m.s0,ds=ok?m.s-m.s0:0;
     if(m.chip){if(!cancel&&m.s!=null&&m.s!==m.s0){change(()=>i.t=toHHMM(m.s),{text:'moved '+i.title+' to '+toHHMM(m.s),ref:i.id});toast(i.title+' · '+toHHMM(m.s)+' – '+toHHMM((m.s+m.d0)%1440),true)}else render();return}
     els.forEach(el=>{el.classList.remove('lift');el.style.transition='left var(--dur-2) var(--ease),transform var(--dur-2) var(--ease)';el.style.transform=''});
     m.box.style.left=dtX(ok?m.s:m.s0)+'px';(m.grp||[]).forEach(g=>g.el.style.left=g.l0+dtX(m.s0+ds)-dtX(m.s0)+'px');
     setTimeout(()=>{if(!ok){render();return}const many=m.grp&&m.grp.length?(m.grp.length+1)+' stops':'';
       change(()=>{i.t=toHHMM(m.s);for(const g of m.grp||[])g.i.t=toHHMM(clamp(toMin(g.i.t)+ds,0,24*60-(g.i.dur||15)))},{text:'moved '+(many||i.title)+' to '+toHHMM(m.s),ref:i.id});
       toast(many?many+' moved '+(ds>0?'later':'earlier')+' by '+durTxt(Math.abs(ds)):i.title+' · '+toHHMM(m.s)+' – '+toHHMM((m.s+m.d0)%1440),true)},190)};
   document.addEventListener('pointerup',end,true);document.addEventListener('pointercancel',end,true);
   // with the keyboard: the arrows move a focused icon by a quarter of an hour
   document.addEventListener('keydown',e=>{const h=e.target.closest&&e.target.closest('.dpc [data-drag="dmove"]');if(!h||(e.key!=='ArrowLeft'&&e.key!=='ArrowRight'))return;const i=T.items.find(x=>x.id===h.closest('[data-id]').dataset.id);if(!i||toMin(i.t)==null)return;e.preventDefault();
     const s=clamp(toMin(i.t)+(e.key==='ArrowRight'?15:-15),0,24*60-(i.dur||60));change(()=>i.t=toHHMM(s),{text:'moved '+i.title+' to '+toHHMM(s),ref:i.id});requestAnimationFrame(()=>{const f=$(`.dpc[data-id="${i.id}"] [data-drag="dmove"]`);f&&f.focus()})})}
  document.addEventListener('dblclick',e=>{const r=e.target.closest('.wrow');if(!r||e.target.closest('.wb'))return;const b=$('#ibody').getBoundingClientRect();const m=Math.round(xT(e.clientX-b.left)/15)*15;const day=+r.dataset.day;
    ask({title:'Add to '+fmtDay(day,{weekday:'short',day:'numeric',month:'short'})+' at '+toHHMM(m),label:'What',hint:'Lunch 120 CNY',ok:'Add'}).then(t=>{if(!t)return;UI.qaDay=day;quickAdd(t+' '+toHHMM(m))})});
  document.addEventListener('change',async e=>{if(e.target.id==='addcity'){const v=e.target.value;if(!v)return;let k=KNOWN_CITIES.find(x=>x[0]===v);
      if(v==='?'){const name=await ask({title:'Another city',label:'City name',ok:'Add'});if(!name)return render();k=[name,'China',null,null];toast('Search the city in Add a place to put it on the map.')}
      const ob=T.cities.find(c=>c.open&&c.nights>0);if(ob&&k[2]!=null){const d=cityStarts()[ob.id];change(()=>setCityAt(d,k,Math.min(2,ob.nights)),{text:'put '+k[0]+' on day '+d});UI.day=d;render();toast(k[0]+' · from '+fmtDay(d,{day:'numeric',month:'short'}),true);return}
      addTripCity(k,2)}});
}
// a new city goes after the last city of the same country (China before Japan), else just before flying home
function addTripCity(k,nights=2){const used=new Set(T.cities.map(c=>c.color));const col=CCOL.find(c=>!used.has(c))||CCOL[T.cities.length%CCOL.length];
  let at=-1;T.cities.forEach((c,j)=>{if(c.country===k[1]&&!c.travel)at=j});at=at<0?T.cities.length-1:at+1;
  change(()=>T.cities.splice(at,0,{id:uid(),name:k[0],country:k[1],lat:k[2],lon:k[3],nights,color:col,budget:null}),{text:'added '+k[0]+' to the trip'});
  const L=legInto(T.cities[at]);toast(k[0]+' added: getting there '+(L.v!=null?(L.est?'≈ ':'')+fmtN(L.v)+' each':'not priced yet')+(L.label?' · '+L.label:''),true);return T.cities[at]}
Object.assign(ACT,{
  itin:()=>{UI.open=!UI.open;if(innerWidth<=820){UI.tab=UI.open?'plan':'map';if(UI.open&&UI.scope==='day'&&!UI.mins)UI.mins=true}render();if(UI.open)setTimeout(ihFit,80)},
  goday:t=>{UI.nbsel=null;const gd=+t.dataset.d,gc=cityOnDay(gd);if((gc&&gc.open)||(gd===UI.day&&t.closest('.strk'))){UI.day=gd;render();if(gc&&!gc.open&&(!gc.travel||gc.fixed))openCityCard(gc.id,gd);else openCityDay(gd);return}UI.day=gd;if(innerWidth<=820&&UI.open&&UI.scope!=='day')setTimeout(()=>{const s=document.querySelector('.wrow[data-day="'+UI.day+'"]');const b=$('#ibody');if(s&&b)b.scrollTo({top:Math.max(0,s.offsetTop-40),behavior:'smooth'})},60);if(UI.scope==='week'){const [s,len]=UI.win;if(UI.day<s||UI.day>=s+len)UI.win=[Math.max(1,UI.day-1),len]}render();if(!UI.open){const c=cityOnDay(UI.day);if(c&&!c.travel&&MAP.el){}}},
  wlday:t=>{UI.day=+t.dataset.d;UI.scope='day';render()},
  dprev:()=>{UI.day=Math.max(1,UI.day-1);render()},dnext:()=>{UI.day=Math.min(tripDays(),UI.day+1);render()},
  scope:t=>{UI.scope=t.dataset.s;if(UI.scope==='week'){const L=Math.min(innerWidth>820?7:5,tripDays());UI.win=[Math.max(1,Math.min(UI.day-1,tripDays()-L+1)),L]}render();
    // the day you were on stays in view
    requestAnimationFrame(()=>{const b=$('#ibody'),r=b&&b.querySelector('.wrow.cur');if(r&&(r.offsetTop<b.scrollTop||r.offsetTop+r.offsetHeight>b.scrollTop+b.clientHeight))b.scrollTop=Math.max(0,r.offsetTop-40)})},
  mins:t=>{UI.mins=t.dataset.v==='1';render()},
  wopts:t=>{const d=+t.dataset.d;UI.wopt=UI.wopt===d?null:d;render()},
  wprev:()=>winStep(-1),wnext:()=>winStep(1),
  // what you need now and then sits in one menu: how the day is shown, the zoom, the city photos, the PDF
  imore:t=>{const day=UI.scope==='day',wk=UI.scope==='week'||UI.scope==='city',I=n=>ic(n,16,2.1),R=[];
    if(day)R.push({v:'line',i:I('rowsbig'),b:'Hour line',on:!UI.mins},{v:'list',i:I('list'),b:'List',on:!!UI.mins});
    if(day&&!UI.mins||wk){const z=day?UI.dz||1:UI.hzd||1;R.push({v:'in',i:I('plus'),b:'Zoom in',off:z>=(day?DZ[1]:HZD)-.01},{v:'out',i:I('minus'),b:'Zoom out',off:z<=(day?DZ[0]:1)+.01})}
    if(UI.scope!=='ideas')R.push({v:'photos',i:I('rows'),b:UI.nbmin?'Show the city photos':'Hide the city photos'});
    R.push({v:'pdf',i:I('download'),b:'Save as PDF'});
    selMenu(t,R,v=>{if(v==='line'||v==='list'){UI.mins=v==='list';render()}else if(v==='photos')ACT.nbmin();else if(v==='pdf')ACT.pdf();else{const k=v==='in'?1.5:1/1.5;day?dzSet((UI.dz||1)*k):hzdSet((UI.hzd||1)*k)}})},
  // a city in the route bar: the first time shows its first day, again opens the city
  nbcity:t=>{const c=cityById(t.dataset.id);if(!c)return;const was=UI.nbsel===c.id;UI.nbsel=c.id;if(c===cityOnDay(UI.day)&&UI.scope==='day'){if(was)openCityCard(c.id,UI.day);else render();return}UI.day=cityStarts()[c.id]+(c.travel?0:Math.min(1,c.nights-1));if(UI.scope==='week'&&realCity(c))UI.scope='city';else if(UI.scope==='city')UI.scope=realCity(c)&&c!==cityOnDay(UI.day)?'city':'week';else if(UI.scope==='trip')UI.scope='day';render()},
  // a free slot on the day line: the + menu, on this day, with the time already typed
  dpadd:t=>{UI.qaDay=+t.dataset.d;UI.menu=true;UI.layers=false;UI.draw=false;renderTools();setTimeout(()=>{const q=$('#qain');if(!q)return;q.value=t.dataset.t+' ';q.focus();q.setSelectionRange(q.value.length,q.value.length)},40)},
  choose:t=>{const g=t.dataset.g,a=t.dataset.a;change(()=>T.choice[g]=a,{text:'made option '+a+' the plan'});toast('Option '+a+' is now the plan',true)},
  nightsm:t=>{const c=cityById(t.dataset.id);if(c.nights>0)change(()=>c.nights--,{text:'one night less in '+c.name})},
  nightsp:t=>{const c=cityById(t.dataset.id);change(()=>c.nights++,{text:'one more night in '+c.name})},
  cityx:t=>{const c=cityById(t.dataset.id);const s=cityStarts()[c.id];if(cityRemove(c,s,Math.max(1,c.nights))){render();toast('Removed '+c.name.split(' · ')[0]+' · its days are open',true)}},
  rjump:t=>{const r=$(`.rswp[data-rc="${t.dataset.id}"]`);r&&r.scrollIntoView({block:'center',behavior:'smooth'});r&&(r.classList.add('flash'),setTimeout(()=>r.classList.remove('flash'),900))},
  opencity:t=>{UI.day=cityStarts()[t.dataset.id];UI.scope='city';render()},
  dspace:t=>daySpace(+t.dataset.d),dsend:t=>daySend(+t.dataset.d),dorder:t=>dayReorder(+t.dataset.d),
  putday:t=>{const i=T.items.find(x=>x.id===t.dataset.id);const d=+t.dataset.d;const c=cityOnDay(d);change(()=>{i.city=c.id;i.dOff=d-cityStarts()[c.id];if(!i.t)i.t=freeSlot(d,i.dur,i.id)},{text:'put '+i.title+' on Day '+d})},
  clearday:t=>{const d=+t.dataset.d,its=dayClearable(d);if(!its.length)return;const gone=new Set(its.filter(tplBlank)),kept=its.filter(i=>!gone.has(i));
    change(()=>{T.items=T.items.filter(i=>!gone.has(i));for(const i of kept){i.dOff=null;i.t=null}},{text:'cleared Day '+d});
    toast(kept.length?`Day ${d} cleared · ${kept.length} moved to No date yet`:`Day ${d} cleared`,true)},
  tpl:t=>{const d=+t.dataset.d,c=cityOnDay(d),off=d-cityStarts()[c.id];const mk=(title,kind,tm,dur)=>({id:uid(),kind,title,city:c.id,dOff:off,t:tm,dur,status:'idea',by:ME,votes:[],comments:[],photos:[],cur:'COP',per:'each',price:null});
    const L=t.dataset.k==='slow'?[mk('Breakfast','food','09:00',60),mk('One big sight','place','11:00',180),mk('Coffee and a walk','walk','15:00',120),mk('Dinner','food','19:30',90)]:[mk('Breakfast','food','07:30',45),mk('Morning sight','place','08:30',150),mk('Lunch','food','12:00',60),mk('Afternoon sight','place','13:30',150),mk('Market or street','walk','16:30',120),mk('Dinner','food','19:00',90),mk('Night view','walk','21:00',90)];
    change(()=>T.items.push(...L),{text:'filled Day '+d+' with a '+t.dataset.k+' day'})},
});

// the Week view a window earlier or later; the open day comes along when it would fall outside
function winStep(k){const n=tripDays();if(UI.scope==='city'){const cs=T.cities.filter(realCity),c=cs[cs.indexOf(cityOnDay(UI.day))+k];if(!c)return;UI.day=cityStarts()[c.id]+Math.min(1,c.nights-1);render();return}
  const [s,len]=UI.win,a=clamp(s+k*len,1,Math.max(1,n-len+1));UI.win=[a,len];UI.day=clamp(UI.day,a,a+len-1);render()}
// phone rows: a pill at the right edge counts what is later in the day, tap to scroll to it
function laterPills(body){const L=body.scrollLeft,R=L+body.clientWidth-8;
  body.querySelectorAll('.wrow').forEach(r=>{const bs=[...r.querySelectorAll('.wb:not(.opt):not(.hatch)')].filter(b=>b.offsetLeft>R-30);let p=r.querySelector('.wlater');
    if(!bs.length){if(p)p.remove();return}if(!p){p=document.createElement('button');p.className='wlater';r.appendChild(p)}
    const first=Math.min(...bs.map(b=>b.offsetLeft));p.dataset.x=first;p.innerHTML='+'+bs.length+ic('chevr',11,2.6);p.setAttribute('aria-label',bs.length+' later in the day');p.style.left=(R-p.offsetWidth-4)+'px';p.style.top=(bs[0].offsetTop+2)+'px'})}
document.addEventListener('click',e=>{const p=e.target.closest('.wlater');if(!p)return;e.stopPropagation();const b=$('#ibody');b.scrollTo({left:Math.max(0,+p.dataset.x-LB()-24),behavior:'smooth'})},true);

// phone: the itinerary is a sheet; pull its handle down (or tap it) and it slides back to the map
(function(){let D=null;const sheet=()=>$('#itin');
  const close=()=>{const el=sheet();el.style.transition='transform .28s cubic-bezier(.3,.7,.4,1)';el.style.transform='translateY(100%)';setTimeout(()=>{el.style.transition='';el.style.transform='';UI.open=true;ACT.itin()},280)};
  document.addEventListener('pointerdown',e=>{if(innerWidth>820)return;const g=e.target.closest('#itin .igrab,#itin .ihd>div:first-of-type');if(!g)return;D={y:e.clientY,t:Date.now(),dy:0,grab:g.classList.contains('igrab')}},true);
  document.addEventListener('pointermove',e=>{if(!D)return;D.dy=Math.max(0,e.clientY-D.y);sheet().style.transform=`translateY(${D.dy}px)`},true);
  document.addEventListener('pointerup',()=>{if(!D)return;const d=D;D=null;const el=sheet();if(d.dy>90||d.grab&&d.dy<6&&Date.now()-d.t<300)close();else{el.style.transition='transform .25s cubic-bezier(.2,.9,.25,1)';el.style.transform='';setTimeout(()=>el.style.transition='',260)}},true)})();
// desktop: the handle resizes the itinerary (a strip of map always stays); a tap switches between low and tall
const ihMax=()=>{const m=MAP.el?MAP.el.getBoundingClientRect().height:innerHeight-130;return Math.max(220,m-126)};
function ihClamp(h){return Math.round(clamp(h,200,ihMax()))}
UI.ih=+localStorage.ih||0;
function ihFit(){if(innerWidth<=820||!MAP.el)return;const el=$('#itin');if(!el||el.classList.contains('hide'))return;const sh=el.offsetHeight+16;
  const cs=T.cities.filter(c=>!c.travel&&c.lat!=null).map(c=>[c.lon,c.lat]);let pts=cs;
  if(!pts.length){const o=T.items.filter(i=>i.city==='out'&&i.kind==='flight'&&inPlan(i));pts=[...new Set(o.flatMap(i=>[i.from,i.to]))].filter(a=>apLL(a)&&a!=='BOG').map(a=>apLL(a))}
  if(!pts.length)return;const r=MAP.el.getBoundingClientRect(),vis=pts.some(p=>{const [x,y]=scr(p[0],p[1]);return x>0&&x<r.width&&y>0&&y<r.height-sh});if(vis)return;
  const W0=256*Math.pow(2,MAP.z);if(pts.length===1){const [x,y]=wxy(pts[0][0],pts[0][1]);const z=clamp(MAP.z,3,8),W=256*Math.pow(2,z);camTo(z,x,y+(sh/2)/W);return}
  fitMap(pts);const W=256*Math.pow(2,MAP.z);MAP.cy+=(sh/2)/W;drawMap()}
(function(){let D=null;
  document.addEventListener('pointerdown',e=>{if(innerWidth<=820)return;const g=e.target.closest('#itin .igrab');if(!g)return;e.preventDefault();const el=$('#itin');D={y:e.clientY,h:el.offsetHeight,t:Date.now(),dy:0}},true);
  document.addEventListener('pointermove',e=>{if(!D)return;D.dy=e.clientY-D.y;const h=D.h-D.dy;$('#itin').style.setProperty('--ih',(h<200?Math.max(60,h):ihClamp(h))+'px');$('#itin').classList.toggle('closing',h<150)},true);
  document.addEventListener('pointerup',()=>{if(!D)return;const d=D;D=null;const el=$('#itin');let h;
    if(Math.abs(d.dy)<6&&Date.now()-d.t<300)h=d.h>260?240:ihClamp(Math.min(480,(ihMax()+126)*.5));else{if(d.h-d.dy<150){el.style.removeProperty('--ih');el.classList.remove('closing');UI.open=true;ACT.itin();return}h=ihClamp(d.h-d.dy)}
    UI.ih=h;localStorage.ih=h;el.style.setProperty('--ih',h+'px');setTimeout(ihFit,60)},true)})();
// ---------- choosing the city of a day: tap an open day, or the day already selected ----------
function cityDayModal(){const d=UI.cdDay||UI.day,c=cityOnDay(d),m=UI.cdN||2,q=(UI.cdQ||'').toLowerCase();const real=c&&!c.travel;
  const trip=[...new Map(T.cities.filter(x=>!x.travel).map(x=>[x.name,x])).values()];
  const pick=(name,country,attr,dot)=>`<button class="cdc" ${attr}>${dot?`<i style="background:${dot}"></i>`:''}<b>${esc(name)}</b>${country?`<small>${esc(country)}</small>`:''}</button>`;
  const known=KNOWN_CITIES.filter(k=>!trip.some(t=>t.name===k[0])&&(!q||k[0].toLowerCase().includes(q)));
  const by=co=>known.filter(k=>k[1]===co);
  return `<div class="cdh"><div><b>Day ${d}</b><small>${fmtDay(d,{weekday:'long',day:'numeric',month:'long'})}</small></div><button class="ib" data-act="mclose" style="margin-left:auto" aria-label="Close">${ic('x',16)}</button></div>
  <div class="cdn"><span>From day ${d}, for</span><button class="ib" data-act="cdn" data-k="-1" aria-label="One night less">${ic('minus',14,2.6)}</button><b>${m} night${m===1?'':'s'}</b><button class="ib" data-act="cdn" data-k="1" aria-label="One night more">${ic('plus',14,2.6)}</button><em>until ${fmtDay(d+m,{weekday:'short',day:'numeric',month:'short'})}</em></div>
  <label class="cdq">${ic('search',15)}<input id="cdq" value="${esc(UI.cdQ||'')}" placeholder="Search a city" autocomplete="off"></label>
  ${trip.length&&!q?`<div class="cdg"><div class="cdl">In the trip</div><div class="cdw">${trip.map(t=>pick(t.name,'',`data-act="cdset" data-id="${t.id}"`,t.color)).join('')}</div></div>`:''}
  ${['China','Japan'].map(co=>by(co).length?`<div class="cdg"><div class="cdl">${co}</div><div class="cdw">${by(co).map(k=>pick(k[0],'',`data-act="cdset" data-k="${esc(k[0])}"`,'')).join('')}</div></div>`:'').join('')}
  ${q&&!known.length&&!trip.some(t=>t.name.toLowerCase().includes(q))?`<div class="cdw">${pick(UI.cdQ,'Other city',`data-act="cdset" data-new="1"`,'')}</div>`:''}
  ${real?`<button class="ghostb cdclr" data-act="cdset" data-clear="1">${ic('x',13,2.4)}Leave these days open</button>`:''}`}
function openCityDay(d){UI.cdDay=d;const c=cityOnDay(d);UI.cdN=c&&c.open?Math.min(2,Math.max(1,cityStarts()[c.id]+c.nights-d)):c&&!c.travel?Math.max(1,cityStarts()[c.id]+c.nights-d):2;UI.cdQ='';openModal('cityday');setTimeout(()=>{const i=$('#cdq');if(i&&innerWidth>820)i.focus()},30)}
Object.assign(ACT,{
  cityday:t=>openCityDay(+t.dataset.d),
  planday:t=>{UI.planDay=+t.dataset.d;render()},
  cdn:t=>{UI.cdN=clamp((UI.cdN||2)+ +t.dataset.k,1,30);renderModal()},
  cdset:t=>{const d=UI.cdDay,m=UI.cdN||2;let k;
    if(t.dataset.clear)k=null;else if(t.dataset.id)k=cityById(t.dataset.id);else if(t.dataset.new)k=[UI.cdQ.trim().replace(/^./,x=>x.toUpperCase()),'',null,null];else k=KNOWN_CITIES.find(x=>x[0]===t.dataset.k);
    let r;change(()=>{r=setCityAt(d,k,m)},{text:k?'put '+(k.name||k[0])+' on day '+d+(m>1?' for '+m+' nights':''):'left day '+d+' open'});
    if(r===false)return;closeModal();UI.day=d;render();toast(k?(k.name||k[0])+' · '+fmtDay(d,{day:'numeric',month:'short'})+' – '+fmtDay(d+m,{day:'numeric',month:'short'}):'Day '+d+' is open again',true)}});
document.addEventListener('input',e=>{if(e.target.id==='cdq'){UI.cdQ=e.target.value;const p=e.target.selectionStart;renderModal();const i=$('#cdq');i.focus();i.setSelectionRange(p,p)}});

// ---------- the trip's two dates, in the Trip view: leaving, and flying home ----------
const isoAdd=(iso,n)=>{const d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)};
function tripDates(){const end=isoAdd(T.start,tripDays()-1);
  // two cells in the app's date form; the browser's own date picker sits under each, invisible, and opens on a tap
  const cell=(k,lbl,d,v,min)=>`<label class="tdate"><span>${lbl}</span><b>${esc(fmtDay(d))}</b><input type="date" data-trip="${k}" value="${v}"${min?` min="${min}"`:''} aria-label="${lbl}" onclick="try{this.showPicker()}catch(e){}" onchange="tripDateSet(this)"></label>`;
  return cell('start','Leave',1,T.start)+cell('end','Fly home',tripDays(),end,isoAdd(T.start,1))}
// on the field itself, not the document: if the itinerary redrew while the date picker was open, the old field still applies the date
function tripDateSet(t){if(!t.dataset||!t.dataset.trip||!t.value)return;
  if(t.dataset.trip==='start'){change(()=>{T.start=t.value},{text:'moved the trip to leave on '+t.value});if(UI.modal&&typeof renderModal==='function')renderModal();return}
  const want=Math.round((new Date(t.value+'T12:00:00')-new Date(T.start+'T12:00:00'))/864e5)+1,diff=want-tripDays();if(!diff)return;
  // the days come off, or go on, the last stay before the flight home: an open block first, else the last city
  const C=[...T.cities].reverse().filter(c=>c.id!=='home'&&!c.fixed&&(c.open||!c.travel)),L=C[0];if(!L){toast('Add a city first');render();return}
  // ending earlier: days without a city go first (their block goes when it is used up), then nights from the last cities,
  // each keeping one night; items on a day that is gone move to No date yet
  if(diff<0){const cap=C.reduce((a,c)=>a+Math.max(0,c.open?c.nights:c.nights-1),0);
    if(cap<-diff){toast('The trip can end '+fmtDay(tripDays()-cap,{weekday:'short',day:'numeric',month:'short'})+' at the earliest: each city keeps one night');render();return}}
  change(()=>{if(diff>0){if(L.open)L.nights+=diff;else{const h=T.cities.findIndex(c=>c.id==='home');T.cities.splice(h<0?T.cities.length:h,0,openBlock(diff))}return}let need=-diff;
    for(const c of C){if(!need)break;const k=Math.min(need,Math.max(0,c.open?c.nights:c.nights-1));c.nights-=k;need-=k}
    const gone=new Set(T.cities.filter(c=>c.open&&c.nights<1).map(c=>c.id));T.cities=T.cities.filter(c=>!gone.has(c.id));
    for(const i of T.items){const c=i.city==null?null:cityById(i.city);if(gone.has(i.city)||(c&&c.open&&i.dOff!=null&&i.dOff>=c.nights)){i.dOff=null;if(gone.has(i.city))i.city=null}}},{text:'the trip now ends on '+t.value});if(UI.modal&&typeof renderModal==='function')renderModal();toast('Back in Bogotá '+fmtDay(want,{weekday:'short',day:'numeric',month:'short'}),true)}

// ---------- a free time on a day: the first gap between 09:00 and 22:00 long enough, so an added idea joins the day's lane ----------
function freeSlot(day,dur=60,skip,from=9*60){const busy=T.items.filter(i=>i.id!==skip&&dayOfItem(i)===day&&i.t&&(!i.grp||isChosen(i))).map(i=>[toMin(i.t),toMin(i.t)+(i.dur||60)]).sort((a,b)=>a[0]-b[0]);
  let t=from;const need=Math.max(30,dur||60);for(const [a,b] of busy){if(a-t>=need)break;t=Math.max(t,b)}if(t+need>23*60)t=busy.length?Math.min(22*60,busy[busy.length-1][1]):9*60;
  t=Math.ceil(t/15)*15;return toHHMM(t)}
// ---------- Ideas: everything saved without a day, as a board of cards by city ----------
const ideasAll=()=>T.items.filter(i=>!i.inbox&&i.dOff==null&&!isMove(i)&&i.kind!=='ride'&&!(i.grp&&!isChosen(i))&&i.city!=='out'&&i.city!=='home');
function ideasBoard(){return `<div class="iboard">${inboxHead()+inboxSection()}${placesBoard()}</div>`}
Object.assign(ACT,{
  iput:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i)return;const d=+t.dataset.d;change(()=>placeOnDay(i,d),{text:'put '+i.title+' on day '+d,ref:i.id});toast(i.title+' · '+fmtDay(d)+' · '+i.t,true)},
  idel:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i)return;change(()=>{T.items=T.items.filter(x=>x!==i)},{text:'removed '+i.title});toast('Removed',true)}});

// ---------- City card: nights, free one day, remove the city; other cities keep their dates ----------
function cityRange(c){const s=cityStarts()[c.id];return [s,s+Math.max(c.nights,1)-1]}
function openCityCard(id,d){const c=cityById(id);if(!c)return;if(c.open||c.travel&&!c.fixed){openCityDay(d||cityStarts()[c.id]);return}UI.ccId=id;UI.ccDay=d||null;openModal('citycard')}
function cityCardModal(){const c=cityById(UI.ccId);if(!c)return '';const s=cityStarts()[c.id],e=s+c.nights;const d=UI.ccDay;const nm=esc(c.name.split(' · ')[0]);
  const dd=x=>esc(fmtDay(x,{weekday:'short',day:'numeric',month:'short'}));const inside=d&&d>=s&&d<e&&c.nights>1;
  if(c.fixed&&c.travel){const stops=cName(c).split(/\s*→\s*/),byF=!!routeFlight(c);const fl=T.items.filter(i=>i.kind==='flight'&&inPlan(i)&&dayOfItem(i)===s);
    return `<div class="cdh"><span class="rnd ccr" style="--c:${c.color}">${ic('plane',13)}</span><div><b>${esc(cName(c))}</b><small>${dd(s)}</small></div><button class="ib" data-act="mclose" style="margin-left:auto" aria-label="Close">${ic('x',16)}</button></div>
    <div class="ccroute">${stops.map((x,k)=>`${k?`<i>${ic('chev',11,2.4)}</i>`:''}<span class="wchip">${esc(x)}${!byF&&k>0&&k<stops.length-1?`<button data-act="ccstop" data-k="${k}" aria-label="Remove ${esc(x)}">${ic('x',11,2.6)}</button>`:''}</span>`).join('')}</div>
    <div class="ccacts">
      ${!byF&&stops.length>2?stops.slice(1,-1).map((x,j)=>`<button class="ccb dang" data-act="ccstop" data-k="${j+1}">${ic('trash',15)}<span><b>Remove ${esc(x)}</b><small>${esc(stops[0])} → ${esc(stops[stops.length-1])}</small></span></button>`).join(''):''}
      <button class="ccb" data-act="ccflight">${ic('plane',15)}<span><b>${fl.length?'Edit the flight':'Add the flight'}</b></span></button>
      <button class="ccb" data-act="ccren">${ic('pen',15)}<span><b>Rename</b></span></button>
    </div>`}
  return `<div class="cdh"><span class="rnd ccr" style="--c:${c.color}"></span><div><b>${esc(c.name)}</b><small>${dd(s)}${c.nights?' – '+dd(e):''}</small></div><button class="ib" data-act="mclose" style="margin-left:auto" aria-label="Close">${ic('x',16)}</button></div>
  ${c.fixed||c.travel?'':`<div class="ccn"><span>Nights</span><span class="rstp"><button data-act="ccn" data-k="-1" aria-label="One night less">${ic('minus',12,2.6)}</button><em>${c.nights} <small>night${c.nights===1?'':'s'}</small></em><button data-act="ccn" data-k="1" aria-label="One more night">${ic('plus',12,2.6)}</button></span></div>`}
  <div class="ccacts">
    ${inside?`<button class="ccb" data-act="ccfree">${ic('cal',15)}<span><b>Free ${dd(d)}</b><small>${nm} keeps ${dd(s)}${c.nights>2?' and the rest':''}</small></span></button>`:''}
    <button class="ccb" data-act="ccdays">${ic('list',15)}<span><b>Open its days</b></span></button>
    ${c.fixed?'':`<button class="ccb" data-act="ccchange">${ic('swap',15)}<span><b>Change city</b></span></button>
    <button class="ccb dang" data-act="ccrm">${ic('trash',15)}<span><b>Remove ${nm}</b><small>its days become open · flights stay on their dates</small></span></button>`}
  </div>`}
function cityRemove(c,d0,m){const nm=c.name;let r;change(()=>{r=setCityAt(d0,null,m)},{text:m>=c.nights?'removed '+nm:'freed day '+d0+' from '+nm});return r!==false}
Object.assign(ACT,{
  ccstop:t=>{const c=cityById(UI.ccId);const st=c.name.split(/\s*→\s*/);const nm=st[+t.dataset.k];st.splice(+t.dataset.k,1);change(()=>c.name=st.join(' → '),{text:'removed '+nm+' from '+c.name});renderModal();toast(nm+' removed',true)},
  ccren:async()=>{const id=UI.ccId,v=await ask({title:'Rename the travel day',label:'Name',value:cityById(id).name}),c=cityById(id);if(v&&c)change(()=>c.name=v,{text:'renamed a travel day'});if(UI.modal)renderModal()},
  ccflight:()=>{const c=cityById(UI.ccId),s=cityStarts()[c.id];const f=T.items.find(i=>i.kind==='flight'&&inPlan(i)&&dayOfItem(i)===s);closeModal();if(f)fEditOpen(f.id);else{openPanel('flight');UI.form.day=String(s);render()}},
  citycard:t=>{const d=+t.dataset.d||null;const id=t.dataset.id||(d&&cityOnDay(d)&&cityOnDay(d).id);if(id)openCityCard(id,d)},
  ccn:t=>{const c=cityById(UI.ccId);const k=+t.dataset.k;if(k<0&&c.nights<=1){ACT.ccrm();return}change(()=>c.nights+=k,{text:(k>0?'one more night in ':'one night less in ')+c.name});renderModal()},
  ccfree:()=>{const c=cityById(UI.ccId),d=UI.ccDay;if(cityRemove(c,d,1)){closeModal();UI.day=d;render();toast(fmtDay(d,{weekday:'short',day:'numeric'})+' is open now',true)}},
  ccrm:()=>{const c=cityById(UI.ccId);const s=cityStarts()[c.id];if(cityRemove(c,s,Math.max(1,c.nights))){closeModal();render();toast('Removed '+c.name.split(' · ')[0]+' · its days are open',true)}},
  ccchange:()=>{const c=cityById(UI.ccId);const d=UI.ccDay||cityStarts()[c.id];closeModal();openCityDay(d)},
  ccdays:()=>{const c=cityById(UI.ccId);closeModal();UI.day=cityStarts()[c.id];UI.scope='city';UI.open=true;render()},
});

// desktop zoom of the week timeline: the time at mx (px from the timeline's left edge, default its middle) stays where it is
function hzdSet(k,mx){const b=$('#ibody');if(!b)return;mx=mx??b.clientWidth/2;const m=xT(mx+b.scrollLeft);
  k=clamp(k,1,HZD);if(k<1.03)k=1;if(Math.abs(k-(UI.hzd||1))<.001)return;UI.hzd=k;UI.hzx=Math.max(0,tX(m)-mx);renderItin()}
// Ctrl (or ⌘) and the wheel, or a trackpad pinch (which the browser sends as one), over the hours; a double click on them fits the day again
document.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey)||PH())return;const b=$('#ibody');if(!b||!b.contains(e.target)||!b.querySelector('.axis'))return;
  e.preventDefault();const r=b.getBoundingClientRect();hzdSet((UI.hzd||1)*Math.exp(-e.deltaY*(e.deltaMode?.05:.0025)),e.clientX-r.left)},{passive:false});
document.addEventListener('dblclick',e=>{if(PH()||!e.target.closest||!e.target.closest('#ibody .axis'))return;hzdSet(UI.hzd>1.01?1:2,e.clientX-$('#ibody').getBoundingClientRect().left)});
