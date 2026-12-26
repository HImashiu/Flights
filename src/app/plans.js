// Day plans: a named, ordered day for a city that is not on a date yet. The plan's name and city live in
// T.plans (a synced setting); its stops are ordinary items carrying pl (plan id) and po (order). Putting a plan
// on a day sets each stop's day and time; taking it off clears the day and keeps the stops together.
const planList=()=>Object.entries(T.plans||{}).map(([id,p])=>({id,...p})).filter(p=>cityById(p.c));
const planStops=id=>T.items.filter(i=>i.pl===id).sort((a,b)=>(a.po??0)-(b.po??0));
const inDayPlan=i=>i.pl&&T.plans&&T.plans[i.pl]&&cityById(T.plans[i.pl].c);
const planDay=id=>{const s=planStops(id).find(i=>i.dOff!=null);return s?dayOfItem(s):null};
const thumb=(i,w=250)=>{const u=i.photos&&i.photos[0];return u?String(u).replace(/\/\d+px-/,'/'+w+'px-'):''};
// Minutes between two stops: on foot up to ~25 min, otherwise metro or taxi
function planHop(a,b){if(a.lat==null||b.lat==null)return null;const k=km(a,b)*1.3;const w=Math.round(k/4.5*60);
  return w<=25?{m:Math.max(3,w),how:'walk'}:k<30?{m:Math.round(k/22*60)+12,how:'metro or taxi'}:{m:Math.round(k/55*60)+15,how:'car'}}
const dur=m=>m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')
function planTimes(st){let m=toMin(st[0]&&st[0].t)??9*60;return st.map((s,k)=>{const at=k?Math.ceil(m/5)*5:m,h=k<st.length-1?planHop(s,st[k+1]):null;m=at+(s.dur||60)+(h?h.m:15);return at})}
function planCityFor(){const c=UI.scope==='city'?cityOnDay(UI.day):cityOnDay(UI.day);if(c&&realCity(c))return c;return T.cities.find(x=>realCity(x))}

// a thing with no day as a photo card: the Plan tray and the Trip sheet use the same one
function wcardHTML(i,drag){const K=KIND[i.kind]||KIND.other,ph=thumb(i),c=cityById(i.city);
  return `<span class="wcard" data-item="${i.id}" data-hov="${i.id}"${drag?' data-drag="chip"':''}><em style="${ph?`background-image:url('${esc(ph)}')`:`color:${K.fg};background:${K.bg}`}">${ph?'':ic(K.icon,22,1.8)}</em><b>${esc(i.title)}</b><small>${esc([c&&realCity(c)?c.name.split(' · ')[0]:'',pname(i.by)].filter(Boolean).join(' · '))}</small></span>`}
// The No date yet tray: day plans first, then loose ideas as photo cards
function trayHTML(nd){const cid=UI.scope==='city'?(cityOnDay(UI.day)||{}).id:null;
  const pls=planList().filter(p=>!cid||p.c===cid),loose=nd.filter(i=>!inDayPlan(i));
  const card=i=>wcardHTML(i,true);
  const plan=p=>{const st=planStops(p.id),d=planDay(p.id),c=cityById(p.c),ph=st.map(i=>thumb(i,120)).filter(Boolean).slice(0,3);
    return `<button class="wplan${d?' on':''}" data-act="plopen" data-id="${p.id}" style="--c:${c.color}"><span class="wpmos">${ph.map(u=>`<em style="background-image:url('${esc(u)}')"></em>`).join('')||`<em class="none">${ic('cal',20,1.8)}</em>`}</span><b>${esc(p.n)}</b><small>${st.length} stop${st.length===1?'':'s'} · ${esc(c.name.split(' · ')[0])}</small><i>${d?esc(fmtDay(d,{weekday:'short',day:'numeric'})):'No day yet'}</i></button>`};
  return `<div class="wcards">${rpTray()}${pls.map(plan).join('')}<button class="wplan add" data-act="plnew">${ic('plus',18,2.2)}<b>New day plan</b><small>Plan a day now, pick the date later</small></button>${rpNewBtn()}${loose.map(card).join('')}</div>`}

function planModal(){const p=T.plans&&T.plans[UI.plId];if(!p){UI.modal=null;return ''}const id=UI.plId,c=cityById(p.c),st=planStops(id),tm=planTimes(st),d=planDay(id);
  const s0=cityStarts()[c.id],n=Math.max(1,c.nights),end=st.length?tm[tm.length-1]+(st[st.length-1].dur||60):0;
  const top=cityTop(c,10),more=T.items.filter(i=>i.city===c.id&&i.dOff==null&&!inDayPlan(i)&&!i.grp&&i.kind!=='stay'&&i.kind!=='ride'&&!isMove(i));
  const nm=esc(c.name.split(' · ')[0]);
  // the stops as on a day in the itinerary: the hour line, each stop a card as long as it lasts, the walk or ride between
  const track=st.length?dayTrack(null,st.map((s,k)=>({...s,t:toHHMM(tm[k])})),{plan:true}):'';
  // their order sets the times: the same chips as No time yet, with Earlier, Later and Take out
  const order=st.length?`<div class="dpnt"><span class="sl">Order · the times follow it</span>${st.map((s,k)=>{const K=KIND[s.kind]||KIND.other;return `<span class="wchip plchip"><span class="dpnk" style="color:${K.fg}">${ic(K.icon,14,2.2)}</span>${esc(s.title)}<button class="ib" data-act="plmv" data-id="${s.id}" data-d="-1" aria-label="Earlier" ${k?'':'disabled'}>${ic('chevl',13,2.4)}</button><button class="ib" data-act="plmv" data-id="${s.id}" data-d="1" aria-label="Later" ${k<st.length-1?'':'disabled'}>${ic('chevr',13,2.4)}</button><button class="ib" data-act="plout" data-id="${s.id}" aria-label="Take ${esc(s.title)} out of the plan">${ic('x',13,2.4)}</button></span>`}).join('')}</div>`:'';
  // what to add: the photo cards of an empty day, the city guide's best first, then your own ideas
  const card=(act,attr,img,icn,n,sub,tip)=>`<button data-act="${act}" ${attr}${tip?` title="${esc(tip)}"`:''}>${img?`<em style="background-image:url('${esc(img)}')"></em>`:`<em class="dwi">${ic(icn,20)}</em>`}<b>${esc(n)}</b><small>${esc(sub)}</small><i>${ic('plus',13,2.6)}</i></button>`;
  const pickTop=top.length?`<div class="dsh"><b>The best of ${nm}</b><small>${st.length?'Tap + to add it after the last stop':'Nothing in the plan yet · tap + to add a stop; the times and the way between fill in by themselves'}</small></div><div class="dpick plpick">${top.map(g=>card('pladdg',`data-g="${g.id}"`,dImg(g)?gImg(dImg(g),250):'',(GK[g.k]||[])[1]||'sight',g.n,(GK[g.k]||[])[0]||'',g.y)).join('')}</div>`:'';
  const pickOwn=more.length?`<div class="dsh"><b>Your ideas for ${nm}</b><small>Saved by the three of you, not on a day yet</small></div><div class="dpick plpick">${more.map(i=>{const K=KIND[i.kind]||KIND.other;return card('pladd',`data-id="${i.id}"`,thumb(i,250),K.icon,i.title,K.n+' · '+pname(i.by))}).join('')}</div>`:'';
  return `<div class="plh"><span class="mi" style="background:color-mix(in srgb,${c.color} 16%,var(--bg));color:${c.color}">${ic('cal',16)}</span><input data-pln="${id}" value="${esc(p.n)}" aria-label="Name of the day plan"><button class="ib" data-act="mclose">${ic('x',16)}</button></div>
    <small class="plsub">${esc(c.name)} · ${st.length} stop${st.length===1?'':'s'}${st.length?' · '+toHHMM(tm[0])+'–'+toHHMM(end%1440):''}${d?' · on '+esc(fmtDay(d,{weekday:'long',day:'numeric',month:'short'})):''}</small>
    ${end>23*60?`<div class="plwarn">${ic('clock',14,2.2)}<span>This runs to ${toHHMM(end%1440)}${end>=1440?' the next day':''}: too much for one day. Take a stop out or split it into two plans.</span></div>`:''}${track}${order}
    ${pickTop}${pickOwn}
    <div class="sl">${d?'On the plan for':'Put it on a day'}</div>
    <div class="pldays">${Array.from({length:n},(_,j)=>s0+j).map(x=>`<button class="${x===d?'on':''}" data-act="${x===d?'ploff':'plput'}" data-d="${x}" ${st.length?'':'disabled'}>${esc(fmtDay(x,{weekday:'short',day:'numeric'}))}</button>`).join('')}</div>
    <div class="plfoot">${d?`<button class="sec sm" data-act="ploff">Take it off the day</button>`:''}<button class="ghostb dang" data-act="pldel">Delete the plan</button></div>`}

function planRender(){if(UI.modal==='plan')renderModal()}
Object.assign(ACT,{
  plnew:async()=>{const c=planCityFor();if(!c){toast('Add a city first',true);return}const v=await ask({title:'New day plan',label:'Name',value:'A day in '+c.name.split(' · ')[0],ok:'Create'});if(!v)return;const id=uid();
    change(()=>{T.plans=Object.assign({},T.plans||{});T.plans[id]={n:v.trim(),c:c.id}},{text:'made the day plan '+v.trim()});UI.plId=id;openModal('plan')},
  plopen:t=>{UI.plId=t.dataset.id;openModal('plan')},
  pladd:t=>{const i=T.items.find(x=>x.id===t.dataset.id),id=UI.plId;if(!i||!id)return;const st=planStops(id),d=planDay(id);
    change(()=>{i.pl=id;i.po=st.length?(st[st.length-1].po??st.length)+1:0;if(d){placeOnDay(i,d);i.t=toHHMM(planTimes(planStops(id)).pop())}},{text:'added '+i.title+' to '+T.plans[id].n,ref:i.id});planRender()},
  pladdg:t=>{const g=GD&&GD.P[t.dataset.g],id=UI.plId;if(!g||!id)return;const p=T.plans[id],st=planStops(id),d=planDay(id),it=gItem(g,{city:p.c});it.pl=id;it.po=st.length?(st[st.length-1].po??st.length)+1:0;
    change(()=>{T.items.push(it);if(d){placeOnDay(it,d);it.t=toHHMM(planTimes(planStops(id)).pop())}},{text:'added '+g.n+' to '+p.n,ref:it.id});planRender()},
  plout:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i)return;change(()=>{delete i.pl;delete i.po},{text:'took '+i.title+' out of a day plan',ref:i.id});planRender()},
  plmv:t=>{const st=planStops(UI.plId),k=st.findIndex(x=>x.id===t.dataset.id),j=k+(+t.dataset.d);if(k<0||j<0||j>=st.length)return;
    change(()=>{const a=st[k],b=st[j];st.forEach((s,x)=>s.po=x);[a.po,b.po]=[b.po,a.po];if(planDay(UI.plId)){const s2=planStops(UI.plId),tm=planTimes(s2);s2.forEach((s,x)=>s.t=toHHMM(tm[x]))}},{text:'reordered '+T.plans[UI.plId].n});planRender()},
  plput:t=>{const id=UI.plId,d=+t.dataset.d,st=planStops(id),tm=planTimes(st);if(!st.length)return;
    change(()=>st.forEach((s,k)=>{placeOnDay(s,d);s.t=toHHMM(tm[k])}),{text:'put '+T.plans[id].n+' on day '+d});closeModal();toast(T.plans[id].n+' · '+fmtDay(d,{weekday:'long',day:'numeric',month:'short'}),true)},
  ploff:()=>{const id=UI.plId,st=planStops(id);change(()=>st.forEach(s=>s.dOff=null),{text:'took '+T.plans[id].n+' off its day'});planRender();toast('Back to No date yet, stops and times kept',true)},
  pldel:()=>{const id=UI.plId,p=T.plans[id];if(!p)return;const st=planStops(id);
    change(()=>{st.forEach(s=>{delete s.pl;delete s.po});T.plans=Object.assign({},T.plans);delete T.plans[id]},{text:'deleted the day plan '+p.n});closeModal();toast(st.length?'Plan deleted, its stops stay in No date yet':'Plan deleted',true)}});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.pln){const id=t.dataset.pln,v=t.value.trim();if(v&&T.plans[id]&&v!==T.plans[id].n)change(()=>{T.plans=Object.assign({},T.plans);T.plans[id]={...T.plans[id],n:v}},{text:'renamed a day plan to '+v})}});
