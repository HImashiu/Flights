// ---------- item editor (opens on any item, anywhere) ----------
function openEditor(id,e){{const fi=T.items.find(v=>v.id===id);if(fi&&fi.kind==='train'&&!fi.trip&&fi.from&&fi.to&&typeof tEditOpen==='function'&&STA.get(fi.from)&&STA.get(fi.to)){UI.edit=null;UI.sel=id;$('#ecard').classList.add('hide');tEditOpen(id);showOnMap(fi);return}if(fi&&fi.kind==='flight'&&fi.from&&fi.to&&typeof fEditOpen==='function'){UI.edit=null;UI.sel=id;$('#ecard').classList.add('hide');fEditOpen(id);showOnMap(fi);return}}
  if(UI.edit!==id)UI.emode=null;UI.edit=id;UI.sel=id;const c=$('#ecard');c.classList.remove('hide');
  let x=innerWidth/2-170,y=150;if(e&&e.clientX){x=e.clientX+14;y=e.clientY-120}x=clamp(x,10,innerWidth-360);c.style.left=x+'px';c.style.top='0px';renderEditor();
  ecFit(y);
  const i=T.items.find(v=>v.id===id);if(i)showOnMap(i)}
// the whole card stays on screen, whatever its height: never taller than the room under the top bar (it scrolls inside),
// and moved up when it grows (Edit, an option added), so nothing is cut off at the bottom of the window
function ecFit(y){const c=$('#ecard');if(!c||c.classList.contains('hide')||innerWidth<=820)return;
  const tb=Math.max(70,...['#top','#cats'].map(q=>{const el=$(q);return el&&el.offsetParent?el.getBoundingClientRect().bottom+8:0})),room=innerHeight-tb-10;
  if(c.style.maxHeight!==room+'px')c.style.maxHeight=room+'px';const h=Math.min(c.scrollHeight,room),t=clamp(y!=null?y:parseFloat(c.style.top)||tb,tb,innerHeight-h-10)+'px';if(c.style.top!==t)c.style.top=t}
if(typeof ResizeObserver==='function')addEventListener('DOMContentLoaded',()=>{const c=$('#ecard');if(c)new ResizeObserver(()=>ecFit()).observe(c)});addEventListener('resize',()=>ecFit());
// the item comes into view on the map, above the itinerary when it is open
// the room the map has beside the open card and above the itinerary: the widest gap left or right of the card
function mapGap(){const F=innerWidth>820?mapFree():null,r=MAP.el.getBoundingClientRect(),ec=$('#ecard'),L=F?F.x0:20,R=F?F.x1:r.width-20;
  let x0=L,x1=R;if(ec&&!ec.classList.contains('hide')){const b=ec.getBoundingClientRect(),cl=b.left-r.left,cr=b.right-r.left;if(cl-L>R-cr)x1=cl-20;else x0=cr+20}
  return {r,x0,x1,y0:F?F.y0:40,y1:F?F.y1:r.height-30}}
// an entry with no spot of its own (a train, a metro ride, a walk): the map shows the way it takes. A walk shows its landmarks, a train its two
// stations, anything else the whole path of its day, so tapping a ride in the itinerary never leaves the map out at the city
function showWay(i){let pts=[];if(i.kind==='walk'&&typeof walkKids==='function')pts=walkKids(i).filter(x=>x.lat!=null).map(x=>({lat:+x.lat,lon:+x.lon}));
  if(!pts.length&&(i.kind==='train'||i.kind==='flight')&&typeof tdEnd==='function'){for(const e of [tdEnd(i),tdEnd(i,1)])if(e&&e.lat!=null)pts.push({lat:+e.lat,lon:+e.lon});if(pts.length<2)pts=[]}
  const d=dayOfItem(i);if(!pts.length&&d!=null&&typeof dayPathPts==='function')pts=dayPathPts(d);if(!pts.length)return false;
  const g=mapGap(),xs=pts.map(p=>wxy(p.lon,p.lat)),X0=Math.min(...xs.map(p=>p[0])),X1=Math.max(...xs.map(p=>p[0])),Y0=Math.min(...xs.map(p=>p[1])),Y1=Math.max(...xs.map(p=>p[1]));
  const W2=clamp(Math.min(Math.max(g.x1-g.x0-40,160)/Math.max(X1-X0,1e-7),Math.max(g.y1-g.y0-40,120)/Math.max(Y1-Y0,1e-7)),600,256*Math.pow(2,pts.length>1?16:14));
  camTo(Math.log2(W2/256),(X0+X1)/2-((g.x0+g.x1)/2-g.r.width/2)/W2,(Y0+Y1)/2-((g.y0+g.y1)/2-g.r.height/2)/W2);return true}
function showOnMap(i){if(UI.view!=='map'||!MAP.el||mapHidden())return;if(i.lat==null&&showWay(i))return;let ll=i.lat!=null?[i.lon,i.lat]:null;
  if(!ll&&(i.from||i.to)){const a=STA.get(i.to)||AP.get(i.to);if(a&&a.lat!=null)ll=[a.lon,a.lat]}
  if(!ll){const c=cityById(i.city);if(c&&c.lat!=null)ll=[c.lon,c.lat]}if(!ll)return;
  // already in view, in the widest gap beside the open card: the map stays
  const G=mapGap(),r=G.r,[x,y]=scr(ll[0],ll[1]),near=i.lat!=null?MAP.z>=11:MAP.z>=5;if(near&&x>G.x0&&x<G.x1&&y>G.y0&&y<G.y1)return;
  const tx=(G.x0+G.x1)/2,ty=(G.y0+G.y1)/2,z=clamp(Math.max(MAP.z,i.lat!=null?13.5:7),3,16),W=256*Math.pow(2,z),[wx,wy]=wxy(ll[0],ll[1]);camTo(z,wx-(tx-r.width/2)/W,wy-(ty-r.height/2)/W)}
function renderEditor(){const i=T.items.find(x=>x.id===UI.edit);const c=$('#ecard');if(!i){c.classList.add('hide');UI.edit=null;return}const K=KIND[i.kind]||KIND.other;const d=dayOfItem(i);
  if(!UI.emode&&PVIEW.includes(i.kind)){c.innerHTML=placeView(i);c.classList.add('placecard');if(!PVC[i.id])pvGal(i);return}c.classList.remove('placecard');
  const statuses=i.grp?[]:['idea','chosen','booked','paid'];const e=eachCost(i);
  c.innerHTML=`<div class="eh"><span class="mi" style="background:${K.v}">${ic(K.icon,16)}</span><input data-e="title" value="${esc(i.title)}" aria-label="Name"><button class="ib" data-act="eclose" aria-label="Close">${ic('x',16)}</button></div>
  ${i.local?`<div class="k" style="margin-top:-6px">${esc(i.local)}</div>`:''}
  <div class="stseg">${i.grp?altsOf(i.grp).map(a=>`<button class="${T.choice[i.grp]===a?'on':''}" data-act="choose" data-g="${i.grp}" data-a="${a}">Option ${a}${a===i.alt?' · this':''}</button>`).join('')+`<button data-act="ealt">+ Option</button>`:statuses.map(s=>`<button class="${i.status===s?'on':''}" data-act="est" data-s="${s}">${STATUS[s][0]}</button>`).join('')+`<button data-act="ealt" title="Make another option to compare">+ Option</button>`}</div>
  ${i.grp?`<div class="stseg">${['option','booked','paid'].map(s=>`<button class="${(i.status||'option')===s?'on':''}" data-act="est" data-s="${s}">${s==='option'?'Not booked':STATUS[s][0]}</button>`).join('')}</div>`:''}
  ${i.kind==='flight'?(()=>{const lg=legChain(i.grp?groupItems(i.grp).filter(x=>x.alt===i.alt):[i]);const cs=[lg[0].from,...lg.map(x=>x.to)].filter(Boolean);return `<div class="eroute"><span>${cs.map(esc).join(' → ')}</span><button class="sec sm" data-act="froute" data-id="${i.id}">${ic('route',12)} Edit route · Add stop</button></div>`})():''}
  <div class="frow">${fd('Kind',`<select data-e="kind">${Object.entries(KIND).map(([k,v])=>`<option value="${k}" ${k===i.kind?'selected':''}>${v.n}</option>`).join('')}</select>`)}${fd('City',`<select data-e="city"><option value="">None</option>${T.cities.map(x=>`<option value="${x.id}" ${x.id===i.city?'selected':''}>${esc(x.name)}</option>`).join('')}</select>`)}</div>
  <div class="frow">${fd('Day',`<select data-e="day"><option value="">No date yet</option>${Array.from({length:tripDays()},(_,k)=>`<option value="${k+1}" ${d===k+1?'selected':''}>Day ${k+1} · ${fmtDay(k+1,{day:'numeric',month:'short'})}</option>`).join('')}</select>`)}${fd('Starts',`<input type="time" data-e="t" value="${esc(i.t||'')}">`,'flex:.7')}${fd('Takes',`<input data-e="dur" value="${durTxt(i.dur||60)}">`,'flex:.7')}</div>
  <div class="frow">${fd('Price',`<input data-amt data-e="price" value="${i.price!=null?fmtN(i.price):''}" placeholder="add price">`)}${fd('In',`<select data-e="cur">${Object.keys(T.rates).map(k=>`<option ${k===i.cur?'selected':''}>${k}</option>`).join('')}</select>`,'flex:.6')}${fd('This price is for',`<select data-e="per">${(i.kind==='stay'?[['night','1 night · whole room'],['pnight','1 night · each person'],['total','all nights · whole room'],['each','all nights · each person']]:[['each','each person'],['total','all of us · split'],['night','a night · split'],['pnight','a night · each person']]).map(([k,n])=>`<option value="${k}" ${k===(i.per||'each')?'selected':''}>${n}</option>`).join('')}</select>`,'flex:1.1')}</div>
  <div style="display:flex;align-items:center;gap:8px"><span class="k">Who</span><span class="who">${T.people.map(p=>`<span data-act="ewho" data-w="${p.id}">${av(p.id,24,sharers(i).includes(p.id)?'':'opacity:.3')}</span>`).join('')}</span><span class="k" style="margin-left:auto">${e==null?'':fmtN(e)+' each'}</span></div>
  ${['booked','paid'].includes(i.status)?`<div class="frow">${fd('Paid by',`<select data-e="paidBy"><option value="">—</option>${T.people.map(p=>`<option value="${p.id}" ${i.paidBy===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select>`)}</div>`:''}
  <div class="frow">${fd('Link',`<input data-e="link" value="${esc(i.link||'')}" placeholder="https://">`)}${fd('Name in Chinese / Japanese',`<input data-e="local" value="${esc(i.local||'')}" placeholder="for taxi drivers">`)}</div>
  ${fd('Notes',`<textarea data-e="note" rows="2" placeholder="Opening hours, why it matters">${esc(i.note||i.sub||'')}</textarea>`)}
  ${inPlan(i)?`<div>${tkChip(i,1)}</div>`:''}
  <div class="ephotos">${(i.photos||[]).map((p,k)=>`<img src="${esc(p)}" alt="" title="Click to remove" data-act="ephx" data-k="${k}">`).join('')}<label title="Add photos">${ic('cam',18)}<input type="file" accept="image/*" multiple class="hide" data-photofor="${i.id}"></label></div>
  <div class="cmts">${(i.comments||[]).map(c=>`<div class="cmt">${av(c.by,22)}<div>${esc(c.text)}<small>${esc(pname(c.by))} · ${when(c.at)}</small></div></div>`).join('')}</div>
  <div class="cin"><input id="ecmt" placeholder="Comment for the others…"><button class="vb ${(i.votes||[]).includes(ME)?'on':''}" data-act="vote" data-id="${i.id}" aria-label="Vote">${ic('heart',13,2.2)}</button></div>
  <div style="display:flex;gap:6px;align-items:center">${i.lat?`<button class="sec sm" data-act="ego">${ic('pin',12)} On the map</button>`:''}${i.lat&&dayOfItem(i)?`<button class="sec sm" data-act="eride">${ic('taxi',12)} Getting there</button>`:''}<button class="sec sm dang" style="margin-left:auto" data-act="edel">${ic('trash',12)} Delete</button></div>
  <div class="k">Added by ${esc(pname(i.by))}${i.src?' · '+esc(i.src):''}</div>`}
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.e;if(!k)return;const i=T.items.find(x=>x.id===UI.edit);if(!i)return;let v=e.target.value;
  change(()=>{if(k==='price'){const p=parseAmt(v);if(p==null)i.price=null;else if(typeof p==='object'){i.price=p.v;i.cur=p.cur}else i.price=p;if(/free|gratis/i.test(v))i.price=0}
    else if(k==='day'){if(!v){i.dOff=null}else{const c=cityOnDay(+v);i.city=c.id;i.dOff=+v-cityStarts()[c.id];if(!i.t)i.t=freeSlot(+v,i.dur,i.id)}}
    else if(k==='city'){i.city=v||null;if(!v)i.dOff=null;else if(i.dOff!=null){const c=cityById(v);i.dOff=Math.min(i.dOff,c.nights)}}
    else if(k==='dur'){const h=v.match(/(\d+(?:\.\d+)?)\s*h/),m=v.match(/(\d+)\s*m/),n=v.match(/^\s*(\d+)\s*$/);i.dur=Math.round((h?+h[1]*60:0)+(m?+m[1]:0)+(n?+n[1]:0))||60}
    else if(k==='t')i.t=v||null;else if(k==='note'){i.note=v;if(i.sub&&!i.note)i.sub=''}else i[k]=v},{text:'edited '+i.title,ref:i.id});
  // a stay given a new link, name or city is looked up on the map again
  if(i.kind==='stay'&&/^(link|title|city|kind)$/.test(k)&&typeof stayLocate==='function')stayLocate(i,true)});
document.addEventListener('keydown',e=>{if(e.target.id==='ecmt'&&e.key==='Enter'&&e.target.value.trim()){const i=T.items.find(x=>x.id===UI.edit);const v=e.target.value.trim();change(()=>{i.comments=i.comments||[];i.comments.push({by:ME,at:Date.now(),text:v})},{text:'commented on '+i.title,ref:i.id})}
  if(e.target.dataset&&e.target.dataset.e==='title'&&e.key==='Enter')e.target.blur()});
Object.assign(ACT,{
  eclose:()=>{UI.edit=null;UI.sel=null;$('#ecard').classList.add('hide');render()},
  est:t=>{const i=T.items.find(x=>x.id===UI.edit);change(()=>{i.status=t.dataset.s;if(t.dataset.s==='paid'&&!i.paidBy)i.paidBy=ME},{text:'marked '+i.title+' '+STATUS[t.dataset.s][0],ref:i.id})},
  ewho:t=>{const i=T.items.find(x=>x.id===UI.edit);const w=t.dataset.w;let l=sharers(i);l=l.includes(w)?l.filter(x=>x!==w):[...l,w];if(!l.length)return;change(()=>i.who=l.length===nPeople()?null:l)},
  ephx:t=>{const i=T.items.find(x=>x.id===UI.edit);change(()=>i.photos.splice(+t.dataset.k,1),{text:'removed a photo from '+i.title,ref:i.id});toast('Photo removed',true)},
  edel:()=>{const i=T.items.find(x=>x.id===UI.edit);change(()=>T.items=T.items.filter(x=>x!==i),{text:'deleted '+i.title});UI.edit=null;$('#ecard').classList.add('hide');toast('Deleted '+i.title,true)},
  ealt:()=>{const i=T.items.find(x=>x.id===UI.edit);const g=i.grp||('g-'+uid());const c=JSON.parse(JSON.stringify(i));
    change(()=>{if(!i.grp){i.grp=g;i.alt='A';T.choice[g]='A'}c.id=uid();c.alt=nextAlt(g);c.grp=g;c.title=i.title+' (other)';c.votes=[];c.comments=[];c.by=ME;c.status='option';T.items.push(c)},{text:'added another option for '+i.title});UI.edit=c.id;renderEditor()},
  ego:()=>{const i=T.items.find(x=>x.id===UI.edit);UI.view='map';UI.cityView=null;render();const [x,y]=wxy(i.lon,i.lat);camTo(13,x,y)},
  eride:()=>{const i=T.items.find(x=>x.id===UI.edit);UI.day=dayOfItem(i);openCity(i.city)},
});

// ---------- modals: people, settings, search ----------
const MODALN={people:'Who’s going',settings:'Trip settings',search:'Search',install:'Install the app',cityday:'Choose the city',citycard:'City',plan:'Day plan',tri:'Sort the new places'};
function openModal(k){const was=!!UI.modal;UI.modal=k;$('#modal').classList.remove('hide');renderModal();if(!was)modalFocus(true);
  // a phone keeps its keyboard down until a field is tapped; the search opens ready to type
  if(k!=='search')requestAnimationFrame(()=>{const m=$('#modal .modal');if(m&&!m.contains(document.activeElement))m.focus({preventScroll:true})})}
function closeModal(){const was=!!UI.modal;UI.modal=null;$('#modal').classList.add('hide');$('#modal').innerHTML='';if(was)modalFocus(false)}
function renderModal(){const k=UI.modal;let h='';
  if(k==='people'){const n=nPeople(),te=T.people.map(p=>tripEach(p.id).total);
    h=`<div style="display:flex;align-items:center;gap:10px"><span class="mi">${ic('users',16)}</span><div><b style="font-size:var(--fs-15)">Who’s going</b></div><button class="ib" data-act="mclose" style="margin-left:auto">${ic('x',16)}</button></div>
    <div class="memg">${T.people.map((p,k)=>`<div class="mem${p.id===ME?' me':''}">${av(p.id,40)}<div class="memt"><input data-pn="${p.id}" value="${esc(p.name)}" aria-label="Name"><small>${p.pending?'Not joined yet':fmtN(te[k])+' planned'}</small></div>${p.id===ME?'<span class="chip on">You</span>':`<button class="sec sm" data-act="beme" data-id="${p.id}">I’m ${esc(p.name)}</button>`}${n>1?`<button class="ib" data-act="prm" data-id="${p.id}" aria-label="Remove ${esc(p.name)}">${ic('x',14)}</button>`:'<span></span>'}</div>`).join('')}</div>
    <button class="sec" data-act="padd2">${ic('plus',13,2.4)}Add a person</button>
    <div class="split s3"><div><small>Each, planned</small><b>${fmtN(tripEach().total)}</b></div><div><small>Budget each</small><b>${fmtN(T.budget)}</b></div><div><small>Together</small><b>${fmtN(T.budget*n)}</b></div></div>
    ${(()=>{const pend=T.people.find(p=>p.pending);if(n!==3&&!pend)return '';const base=pend?n-1:n,m=base+1;
      const shared=T.items.filter(i=>(i.kind==='stay'||i.kind==='ride')&&(!i.grp||isChosen(i))).reduce((s,i)=>s+(eachCost(i)||0)*base,0);
      return `<div class="cardb"><label class="sw4"><span><b>If ${['','one person goes','two go','three go','a 4th person comes','a 5th person comes'][m]||m+' go'}</b><small>${pend?'Counted now, not joined yet':'Stays and rides each, and the rooms'}</small></span><input type="checkbox" data-act="p4" ${pend?'checked':''}><i></i></label>
      <div class="split s3"><div><small>Each</small><b>${fmtN(shared/m)}</b><small>now ${fmtK(shared/base)}</small></div><div><small>Rooms</small><b>${Math.ceil(m/2)}</b></div><div><small>Cars per ride</small><b>${Math.ceil(m/4)}</b></div></div></div>`})()}
    <div class="sl">Share the trip</div>
    <div class="ilink">${ic('link',14)}<span>A link with the whole plan inside it</span><button class="sec sm" data-act="sharelink">Copy link</button></div>
    <div class="ilink">${ic('download',14)}<span>A file, photos too</span><button class="sec sm" data-act="export">Save file</button><label class="sec sm" style="display:inline-flex;align-items:center;cursor:pointer">Open file<input type="file" accept=".json,application/json" class="hide" id="impf"></label></div>
    <div class="ilink">${ic('list',14)}<span>The itinerary as a book to print</span><button class="sec sm" data-act="pdf">Save PDF</button></div>
    <div class="ilink">${ic('cal',14)}<span>Each planned stop, for your calendar</span><button class="sec sm" data-act="icsplan">Calendar file</button></div>
    <div class="hint">${ic('info',13)}<span>${typeof SYNC!=='undefined'&&SYNC.on?(SYNC.ok===false?'Live sync is on, but the server can’t be reached right now: your changes are kept on this phone and sent when it’s back.':'Live sync is on: everyone’s changes reach the others within about 15 seconds. The link and the file still work as a backup.'):'Live sync between phones is ready but switched off until the backend is set up (see BACKEND.md in the repository). Until then, share with the link or the file: opening it merges the changes, newest edit wins.'}</span></div>`}
  else if(k==='install'){h=`<div style="display:flex;align-items:center;gap:var(--sp-3)"><span class="mi">${ic('download',16)}</span><b style="font-size:var(--fs-15)">Install on this ${INST.ios?'iPhone':'phone'}</b><button class="ib" data-act="mclose" style="margin-left:auto" aria-label="Close">${ic('x',16)}</button></div>
    <ol class="isteps">${INST.ios?`<li>Tap Share <span class="iglyph">${ic('share',15,2.2)}</span> in Safari’s bar at the bottom, or beside the address in Chrome.</li><li>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</li>`:`<li>Opened from another app? Tap <b>⋮</b> at the top and choose <b>Open in Chrome</b>.</li><li>In Chrome, tap <b>⋮</b> at the top right, then <b>Install app</b> or <b>Add to home screen</b>.</li>`}<li>Open Trip from its icon: full screen, and it works offline.</li></ol>`}
  else if(k==='settings'){h=`<div style="display:flex;align-items:center;gap:10px"><span class="mi">${ic('gear',16)}</span><b style="font-size:var(--fs-15)">Trip settings</b><button class="ib" data-act="mclose" style="margin-left:auto">${ic('x',16)}</button></div>
    <div class="tdrow">${tripDates()}</div><div class="frow">${fd('Budget each (COP)',`<input data-amt data-s="budget" value="${fmtN(T.budget)}">`)}${fd('A day, each',`<input data-s="dayBudget" value="${fmtN(T.dayBudget||450000)}">`)}</div>
    <div class="sl">Exchange rates · COP for 1 · ${FXL.at?'live '+new Date(FXL.at).toLocaleDateString('en-GB',{day:'numeric',month:'short'}):'saved'}</div><div class="frow">${Object.keys(T.rates).filter(c=>c!=='COP').map(c=>fd(`${c}${T.fxManual&&T.fxManual[c]&&FXL.rates[c]?`<button class="fxlive" data-act="fxlive" data-c="${c}" aria-label="Use the live ${c} rate">${ic('undo',11,2.4)} live</button>`:''}`,`<input data-amt="rate" data-rate="${c}" inputmode="decimal" value="${fmtRate(rate(c))}">`)).join('')}</div>
    <div class="sl">Typical stay a night, each</div><div class="frow fwrap">${Object.keys(T.stayRate).map(c=>fd(c,`<input data-amt data-srate="${c}" value="${fmtN(T.stayRate[c])}">`)).join('')}</div>
    <div class="sl">Calendar</div><div class="frow" style="align-items:center"><span class="k" style="flex:1">Every planned stop, with its time and place</span><button class="sec sm" data-act="icsplan">${ic('cal',13,2.2)} The plan</button></div>
    <div class="sl">LifeMiles</div><div class="frow">${fd('COP for 1,000 miles',`<input data-amt data-s="milesK" value="${fmtN(T.milesK||53548.33)}">`)}</div>
    <div class="hint">${ic('info',13)}<span>Rates update by themselves every day; type one to use your own. Prices typed in yuan or yen stay in that currency and convert with these. The old planner is still at <a href="classic.html">classic.html</a>.</span></div>
    <button class="sec sm dang" data-act="reset" style="align-self:flex-start">Reload the shared trip</button>`}
  else if(k==='search'){
    h=`<label class="srch fsrch">${ic('search',16)}<input id="gq" placeholder="Places, dishes, areas, 拉面" value="${esc(UI.gq||'')}" autocomplete="off" autofocus></label>
    <div id="fres">${fBody()}</div>
    <div class="sl">Cities</div><div style="display:flex;gap:6px;flex-wrap:wrap">${T.cities.filter(c=>!c.travel).map(c=>`<button class="chip" data-act="mcity" data-id="${c.id}">${esc(c.name)}</button>`).join('')}</div>`}
  if(k==='cityday')h=cityDayModal();
  if(k==='citycard')h=cityCardModal();
  if(k==='plan')h=planModal();
  if(k==='tri')h=triModal();
  const refocus=keepFocus($('#modal')),mo=$('#modal .modal'),mTop=mo&&renderModal.k===k?mo.scrollTop:0;renderModal.k=k;
  $('#modal').innerHTML=`<div class="scrim" data-act="mclose"></div><div class="modal${k==='plan'?' mwide':''}${k==='tri'?' trim':''}" role="dialog" aria-modal="true" aria-label="${esc(MODALN[k]||'Details')}" tabindex="-1">${h}</div>`;if(mTop)$('#modal .modal').scrollTop=mTop;refocus();if(k==='search')setTimeout(()=>{const g=$('#gq');g.focus();g.setSelectionRange(g.value.length,g.value.length)})}
document.addEventListener('input',e=>{if(e.target.id==='gq'){UI.gq=e.target.value;clearTimeout(fBody.t);fBody.t=setTimeout(()=>{const r=$('#fres');if(r)r.innerHTML=fBody()},60)}});
document.addEventListener('change',e=>{const d=e.target.dataset||{};
  if(d.pn)change(()=>T.people.find(p=>p.id===d.pn).name=e.target.value||d.pn);
  if(d.s){const v=d.s==='start'?e.target.value:parseAmt(e.target.value);if(v!=null&&v!=='')change(()=>T[d.s]=v,{text:'changed the trip '+d.s});renderModal()}
  if(d.rate){const v=parseRate(e.target.value);if(v)change(()=>{T.rates[d.rate]=v;(T.fxManual=T.fxManual||{})[d.rate]=1},{text:'set the '+d.rate+' rate'});renderModal()}
  if(d.srate){const v=parseAmt(e.target.value);if(typeof v==='number')change(()=>T.stayRate[d.srate]=v)}
  if(e.target.id==='impf'&&e.target.files[0]){e.target.files[0].text().then(t=>{try{mergeTrip(JSON.parse(t));closeModal()}catch(x){toast('That file is not a trip file')}})}});
Object.assign(ACT,{mclose:()=>closeModal(),fxlive:el=>{const c=el.dataset.c;change(()=>{if(T.fxManual)delete T.fxManual[c]},{text:'went back to the live '+c+' rate'});renderModal()},
  beme:t=>{setMe(t.dataset.id);renderModal()},
  prm:async t=>{const p=T.people.find(x=>x.id===t.dataset.id);const owe=xpState().M.filter(m=>m.from===p.id||m.to===p.id),inn=xpAll().some(e=>e.k==='pay'?e.from===p.id||e.to===p.id:xpInIt(e).includes(p.id));
    if(!await sure({title:'Remove '+p.name+'?',text:(owe.length?owe.map(xpOwes).join('. ')+'. That stays in Split until it is settled. ':'')+'What they added stays in the trip. Costs are split between the others.',ok:'Remove',danger:1}))return;change(()=>{if(inn)T.split={...xpSet(),left:{...(xpSet().left||{}),[p.id]:p.name}};T.people=T.people.filter(x=>x!==p);T.items.forEach(i=>{if(i.who)i.who=i.who.filter(w=>w!==p.id)})},{text:'removed '+p.name});if(ME===p.id){ME=T.people[0].id;localStorage.setItem(LSME,ME)}renderModal()},
  p4:()=>{const pend=T.people.find(p=>p.pending);if(pend)change(()=>{T.people=T.people.filter(x=>x!==pend);T.items.forEach(i=>{if(i.who)i.who=i.who.filter(w=>w!==pend.id)})},{text:'took the 4th person out of the plan'});else change(()=>T.people.push({id:'D',name:'4th person',pending:true}),{text:'counted a 4th person'});renderModal()},
  padd2:async()=>{const name=await ask({title:'Add a person',label:'Name',max:30,ok:'Add'});if(!name)return;const id='P'+uid().slice(0,4);change(()=>T.people.push({id,name}),{text:'added '+name+' to the trip'});renderModal()},
  // this device drops its own copy and takes the shared one again; it never writes to the shared trip
  reset:async()=>{if(!await sure({title:'Reload the shared trip?',text:'This device takes a fresh copy of the trip the three of you share. Changes made here that were not sent yet are lost.',ok:'Reload'}))return;
    if(!navigator.onLine){toast('Go online first: the fresh copy comes from the server');return}
    if(!await SYNC.fresh()){toast('The shared trip could not be reached. Nothing was changed.');return}
    closeModal();render();fitTrip();toast('Loaded the shared trip')},
  mcity:t=>{closeModal();const c=cityById(t.dataset.id);UI.view='map';render();const [x,y]=wxy(c.lon,c.lat);camTo(8,x,y)}});

// ---------- photos view: how the trip will look, and ideas to explore ----------
const EXPLORE={Beijing:[['Forbidden City','place'],['Temple of Heaven','place'],['Hutong walk','walk'],['Peking duck dinner','food']],Shanghai:[['Yu Garden','place'],['The Bund at night','walk'],['Tianzifang lanes','walk'],['Xiaolongbao lunch','food']],
  Chengdu:[['Giant Panda Base','place'],['Jinli Street','walk'],['Sichuan opera','place'],['Hotpot dinner','food']],Chongqing:[['Hongyadong','walk'],['Liziba metro station','place'],['Yangtze cable car','place'],['Chongqing noodles','food']],
  Guangzhou:[['Canton Tower','place'],['Shamian Island','walk'],['Dim sum breakfast','food'],['Pearl River cruise','place']],'Osaka · Kyoto':[['Fushimi Inari','place'],['Arashiyama bamboo','walk'],['Dotonbori','food'],['Nara deer park','place']],
  Tokyo:[['Senso-ji','place'],['Shibuya Crossing','walk'],['teamLab Planets','place'],['Tsukiji outer market','food']]};
// idea thumbnails: one Wikipedia lead image per title, kept in localStorage; grey tiles until they load
const THUMB=(()=>{try{return JSON.parse(localStorage.getItem('trip-thumbs2')||'{}')}catch(e){return {}}})();let thumbAsk=0,thumbFail=0;
function loadThumbs(titles){const need=titles.filter(t=>!(t in THUMB));if(!need.length||thumbAsk||Date.now()-thumbFail<60000)return;thumbAsk=1;
  const run=async()=>{for(let k=0;k<need.length;k+=20){const part=need.slice(k,k+20);try{const j=await wiki({action:'query',prop:'pageimages',piprop:'thumbnail',pithumbsize:'330',redirects:'1',titles:part.join('|')});
      const map={};(j.query.normalized||[]).concat(j.query.redirects||[]).forEach(x=>map[x.to]=x.from);
      part.forEach(t=>THUMB[t]='');Object.values(j.query.pages||{}).forEach(pg=>{let t=pg.title;while(map[t])t=map[t];if(pg.thumbnail)THUMB[t]=pg.thumbnail.source})}catch(e){thumbAsk=0;thumbFail=Date.now();return}}
    try{localStorage.setItem('trip-thumbs2',JSON.stringify(THUMB))}catch(e){}thumbAsk=0;if(UI.view==='photos')renderPhotos();else if(typeof drawMap==='function')drawMap();if($('#today.on'))renderToday();shPics()};run()}
const WIKI_T={'Hutong walk':'Hutong','Peking duck dinner':'Peking duck','The Bund at night':'The Bund','Tianzifang lanes':'Tianzifang','Xiaolongbao lunch':'Xiaolongbao','Giant Panda Base':'Chengdu Research Base of Giant Panda Breeding','Jinli Street':'Jinli','Sichuan opera':'Sichuan opera','Hotpot dinner':'Hot pot','Liziba metro station':'Liziba station','Yangtze cable car':'Yangtze River Cableway','Chongqing noodles':'Chongqing noodles','Dim sum breakfast':'Dim sum','Pearl River cruise':'Pearl River','Fushimi Inari':'Fushimi Inari-taisha','Arashiyama bamboo':'Arashiyama','Nara deer park':'Nara Park','Shibuya Crossing':'Shibuya Crossing','Tsukiji outer market':'Tsukiji fish market','Senso-ji':'Sensō-ji','teamLab Planets':'TeamLab Planets'};
const wkT=t=>WIKI_T[t]||t;
function renderPhotos(){const el=$('#pview');if(UI.view!=='photos'){el.innerHTML='';return}const cs=T.cities.filter(c=>!c.travel);const f=UI.pv||'All';
  const inF=id=>{const c=cityById(id);return f==='All'||id===f||(f==='Japan'&&c&&c.country==='Japan')};
  const hasJp=cs.some(c=>c.country==='Japan');
  const ph=T.items.filter(i=>inF(i.city)&&i.photos&&i.photos.length).flatMap(i=>i.photos.map(p=>({p,i})));
  const allPh=T.items.reduce((s,i)=>s+(i.photos?i.photos.length:0),0);
  const idc=cs.filter(c=>inF(c.id));const nIdeas=idc.reduce((s,c)=>s+(EXPLORE[c.name]||[]).length,0);
  loadThumbs(idc.flatMap(c=>(EXPLORE[c.name]||[]).map(([t])=>wkT(t))));
  const chips=[['All','All'],...cs.filter(c=>c.country!=='Japan').map(c=>[c.id,c.name]),...(hasJp?[['Japan','Japan']]:[])];
  el.innerHTML=`<div class="pvh"><div><h2>How the trip will look</h2><div class="k">${allPh} photo${allPh===1?'':'s'} from the ${nPeople()===3?'three':nPeople()} of you · ${nIdeas} ideas to explore</div></div>
  <div class="pvchips">${chips.map(([k,n])=>`<button class="${f===k?'on':''}" data-act="pvf" data-k="${k}">${esc(n)}</button>`).join('')}</div><button class="pri sm" data-act="panel" data-p="photo">${ic('plus',13,2.4)} Add photos</button></div>
  <div class="pvcols${ph.length?'':' none'}"><div class="pvl">${ph.length?'<div class="sl">Your photos</div>':''}
  ${ph.length?`<div class="mason">${ph.map(x=>{const c=cityById(x.i.city);return `<div class="mph" data-item="${x.i.id}"><img src="${esc(x.p)}" alt="${esc(x.i.title)}" loading="lazy" data-ic="${(KIND[x.i.kind]||KIND.other).icon}" style="--k:${(KIND[x.i.kind]||KIND.other).fg}"><div class="cap"><b>${esc(x.i.title)}</b><small>${c?`<span class="tdot" style="background:${c.color}"></span>${esc(c.name)}`:''}${dayOfItem(x.i)?' · Day '+dayOfItem(x.i):''}</small>${x.i.by?`<span class="pav">${av(x.i.by,20)}</span>`:''}</div></div>`}).join('')}</div>`
   :`<div class="hint pvempty">${ic('cam',15)}<span><b>No photos ${f==='All'?'yet':'here yet'}.</b> Add your own or paste a screenshot; places found through Add a place bring a photo with them.</span></div>`}</div>
  <div class="pvr"><div class="sl">Ideas to explore</div>
  ${idc.filter(c=>(EXPLORE[c.name]||[]).length).map(c=>`<div class="idc"><div class="row"><b>${esc(c.name)}</b><span class="k">${(EXPLORE[c.name]||[]).length} ideas · from ${esc(fmtDay(cityStarts()[c.id],{day:'numeric',month:'short'}))}</span>
    <button class="chip" style="margin-left:auto;height:24px" data-act="panel" data-p="place" data-arg="${c.id}">${ic('search',11)} More</button></div>
    <div class="idg2">${(EXPLORE[c.name]||[]).map(([t,k])=>{const has=T.items.find(i=>i.title.toLowerCase().includes(t.toLowerCase().split(' ')[0])&&i.city===c.id);const th=THUMB[wkT(t)]||has&&(has.photos||[])[0];const K=KIND[k];
      return `<div class="idi"><span class="th" style="--k:${K.fg}${th?`;background-image:url('${esc(th)}')`:''}">${th?'':ic(K.icon,22,1.8)}${has?`<em class="xq on" title="In the trip">${ic('plus',14,2.8)}${ic('check',13,3)}</em>`:`<button class="xq" data-act="xidea" data-t="${esc(t)}" data-k="${k}" data-c="${c.id}" aria-label="Save ${esc(t)} as an idea" title="Save as an idea">${ic('plus',14,2.8)}${ic('check',13,3)}</button>`}</span><b title="${esc(t)}">${esc(t)}</b></div>`}).join('')}</div></div>`).join('')}
  </div></div>`}
Object.assign(ACT,{pvf:t=>{UI.pv=t.dataset.k;renderPhotos()},
  xidea:t=>{const it=newItem({kind:t.dataset.k,title:t.dataset.t,city:t.dataset.c});change(()=>T.items.push(it),{text:'added the idea '+it.title,ref:it.id});toast('Added to No date yet in '+cityById(t.dataset.c).name,true)}});

// ---------- Today: the phone view on the day itself ----------
function todayDay(){const now=new Date();const d=Math.floor((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-D0().getTime())/864e5)+1;return d>=1&&d<=tripDays()?{d,live:true}:{d:UI.day,live:false}}
function tdKb(k,s=32){const K=KIND[k]||KIND.other;return `<span class="kb" style="width:${s}px;height:${s}px;background:${K.v}">${ic(K.icon,Math.round(s*.47),2.1)}</span>`}
function tdHop(a,b){if(!a||!b||!a.lat||!b.lat)return '';const k=km(a,b)*1.3;if(k<.15||k>90)return '';
  return k<2?`<div class="hop"><span>${ic('walk',11,2.3)} Walk · ${k.toFixed(1)} km · ${Math.round(k/4.5*60)} min</span></div>`
   :`<div class="hop"><span>${ic('taxi',11,2.3)} DiDi · ${Math.round(k)} km · ${carMinK(k)} min · ¥${Math.round(k*1.5+k/25*18+8)}–${Math.round(k*2.5+k/25*30+10)}</span></div>`}
function tdEnd(i,end){const M=i.kind==='flight'?AP:STA;const c=M.get(end?i.to:i.from);return c||null}
// the day as a calendar: an hour axis, each thing a tinted block as long as it lasts, on a soft grey path that swells around it
function dayCal(its,next,nowMin){const tm=its.filter(i=>i.t),untimed=its.filter(i=>!i.t);if(!tm.length&&!untimed.length)return '';
  const PX=.8,MINH=30;const st=i=>toMin(i.t),en=i=>Math.min(24*60,st(i)+(i.dur||60));
  let h0=tm.length?Math.floor(Math.min(...tm.map(st))/60)*60:8*60,h1=tm.length?Math.ceil(Math.max(...tm.map(en))/60)*60:h0+60;if(h1-h0<180)h1=h0+180;
  const Y=m=>(m-h0)*PX;const L=[],lane=new Map();for(const i of tm){let k=0;while(L[k]!=null&&L[k]>st(i))k++;L[k]=Math.max(en(i),st(i)+MINH/PX);lane.set(i.id,k)}const nl=Math.max(1,L.length);
  const H=Y(h1)+8;let g='',bl='',hop='';
  for(let m=h0;m<=h1;m+=60)g+=`<div class="dch" style="top:${Y(m)}px"><span>${String(m/60%24).padStart(2,'0')}:00</span></div>`;
  const box=[];tm.forEach((i,k)=>{const K=KIND[i.kind]||KIND.other;const y=Y(st(i)),hh=Math.max(MINH,Y(en(i))-y-3);const ln=lane.get(i.id);box.push([y,y+hh]);
    const filled=false;const bg=filled?(i.kind==='flight'?'#1D4ED8':'#E8590C'):K.bg,fg=filled?'#fff':K.fg;
    const sub=[i.t+(i.dur?'–'+toHHMM(en(i)%1440):''),i.local,i.sub].filter(Boolean).join(' · ');
    bl+=`<div class="dcb${hh<44?' s':''}${i.done?' done':''}${i===next?' now':''}" style="top:${y}px;height:${hh}px;left:calc(${ln/nl*100}% + 2px);width:calc(${100/nl}% - 4px);background:${bg};color:${fg}" data-item="${i.id}"><div class="dct">${ic(K.icon,13,2.2)}<b>${esc(i.title)}</b>${eachCost(i)?`<em>${fmtN(eachCost(i))}</em>`:''}</div>${hh>=44?`<small>${esc(sub)}</small>`:''}</div>`;
    const nx=tm[k+1];if(nx&&nx.kind!=='ride'&&i.kind!=='ride'){const gy=Y(en(i)),gy2=Y(st(nx));const a=i.kind==='train'||i.kind==='flight'?tdEnd(i,1):i,b=nx.kind==='train'||nx.kind==='flight'?tdEnd(nx):nx;
      if(gy2-gy>=20&&a&&b&&a.lat&&b.lat){const d=km(a,b)*1.3;if(d>.15)hop+=`<div class="dcg" style="top:${(gy+gy2)/2}px">${ic(d<2?'walk':'taxi',11,2.3)} ${d<2?`Walk · ${d.toFixed(1)} km · ${Math.round(d/4.5*60)} min`:`DiDi · ${Math.round(d)} km · ${carMinK(d)} min`}</div>`}}});
  // the path: half-width per row of pixels, then smoothed so it swells and narrows softly
  const n=Math.ceil(H/3)+1,w=new Float32Array(n).fill(1.6);for(const [a,b] of box){for(let k=Math.max(0,Math.floor((a-10)/3));k<=Math.min(n-1,Math.ceil((b+10)/3));k++)w[k]=52}
  for(let p=0;p<3;p++){const B=Float32Array.from(w);for(let k=0;k<n;k++){let s2=0,c=0;for(let j=Math.max(0,k-4);j<=Math.min(n-1,k+4);j++){s2+=B[j];c++}w[k]=s2/c}}
  const pts=[...w].map((v,k)=>[50-v,k*3]),pts2=[...w].map((v,k)=>[50+v,k*3]).reverse();
  const river=`<svg class="dcr" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="M${pts.map(p=>p.join(',')).join(' L')} L${pts2.map(p=>p.join(',')).join(' L')} Z"/></svg>`;
  const now=nowMin!=null&&nowMin>=h0&&nowMin<=h1?`<div class="dcn" style="top:${Y(nowMin)}px"></div>`:'';
  return `<div class="dcal"><div class="dcg0" style="height:${H}px">${g}<div class="dccol">${bl}${hop}</div>${now}</div>${untimed.length?`<div class="dcu">${untimed.map(i=>kc(i)).join('')}</div>`:''}</div>`}
// ---------- a day's stops as a metro line: a station for each, with its number on the map, and between two of them the ride itself ----------
// The line takes the colours of the metro lines you ride, dots for a walk, a plain grey line for a car. Flights and trains are tickets, a hotel is a
// black station, everything else a plain row with its photo. The rail is drawn in pieces: what comes in, the station, what goes out.
function stopList(its){const sk=i=>(toMin(i.t)??9999)+(i.dayShift||0)*1440-(isWalkHead(i)?.5:0);let main=its.filter(i=>!i.grp||isChosen(i));
  const mv=i=>i.kind==='train'||i.kind==='flight',d0=main.length?dayOfItem(main[0]):null;if(d0&&typeof hmEntries==='function'){const ex=hmEntries(d0,main);main=main.map(i=>ex.back.get(i.id)||i).concat(ex.add)}main.sort((a,b)=>sk(a)-sk(b));const NUM=d0?dayNums(d0):new Map();
  // the stops, each with how you get to it: a saved ride, else the way hopPlan suggests (or the one chosen for this stop)
  const L=[];let ride=null;for(const i of main){if(i.kind==='ride'){ride=i;continue}const prev=L.length?L[L.length-1].i:null;let H=null,near=false;
    if(prev&&!ride){const a=mv(prev)?tdEnd(prev,1):prev,b=mv(i)?tdEnd(i):i;if(a&&b&&a.lat&&b.lat){const d=km(a,b)*1.3;if(d>.15&&d<90)H=hopPlan(a,{...b,go:i.go,city:i.city},cityById(i.city)||cityById(prev.city));else near=d<=.15}}
    L.push({i,prev,ride,H,S:!prev?[]:ride?[{m:'car'}]:H?hopSegs(H):[{m:near?'walk':'skip'}]});ride=null}
  const rtxt=r=>`${esc(r.title.replace(/^DiDi\s*/,'DiDi · '))}${eachCost(r)?' · '+fmtN(eachCost(r)):''}`,row=(S,body,cls='')=>`<div class="tlx${cls}"><span class="tlr">${S.map(x=>segTag(x)).join('')}</span>${body}</div>`;
  let h=(d0?dayTools(d0):'')+'<div class="tl">';
  L.forEach(({i,prev,ride,H,S},k)=>{
    if(ride)h+=row(S,`<span class="tlxp">${ic('taxi',15,2.1)}<span>${rtxt(ride)}</span></span>`);
    // a tap on the way opens the three ways (and the metro ride as tickets, station to station); picking one changes it for everyone
    else if(H){const tm={walk:'walking',metro:'transit',didi:'driving'}[H.mode],pick=!mv(i)&&!mv(prev),open=pick&&(UI.hopAll?H.km>=1.2:UI.hopx===i.id),pe=toMin(prev.t),dep=pe!=null?pe+(prev.dur||0):null,mt=H.mode==='metro'&&H.R,[a,...b]=hopTxt(H).split(' · ');
      const inn=`${mt?S.map(x=>lineBadge(x.L)).join(''):ic(hopIcon(H.mode),15,2.1)}<span>${esc(a)}${b.length?`<small>${esc(b.join(' · '))}</small>`:''}</span>`;
      h+=row(S,`${pick?`<button class="tlxp" data-act="hopx" data-id="${i.id}" aria-expanded="${open}">${inn}${ic(open?'up':'down',12,2.4)}</button>`:`<span class="tlxp">${inn}</span>`}${i.lat?`<a class="stdir" href="https://www.google.com/maps/dir/?api=1&destination=${i.lat},${i.lon}&travelmode=${tm}" target="_blank" rel="noopener" aria-label="Directions to ${esc(i.title)}" title="Directions">${ic('nav',16,2)}</a>`:''}`);
      if(open)h+=row([S[S.length-1]],`<div>${hopWays(i,H)}${mt?hopTickets(H,dep):''}</div>`,' tlhop')}
    const nx=L[k+1],out=nx?nx.S[0]:ride0(k)?{m:'car'}:null,hm=i.home||i.syn||i.kind==='stay',K=hm?KIND.stay:KIND[i.kind]||KIND.other,th=hm&&!i.kind?'':i.photos&&i.photos[0]||(!mv(i)&&!hm?THUMB[wkT(i.title)]:''),ec=eachCost(i);
    const s0=toMin(i.t),e0=s0!=null&&i.dur?s0+i.dur:null,nk=NUM.get(i.id),pic=(src,ico=K)=>`<span class="tlph${src?'':' no'}"${src?` style="background-image:url('${esc(src)}')"`:''}><i style="--k:${ico.v}">${ic(ico.icon,src?13:20,2.1)}</i></span>`;let body;
    if(mv(i)){const A=tdEnd(i),B=tdEnd(i,1),fl=i.kind==='flight';
      body=`<div class="tklist" style="--tk:${fl?'var(--link)':'var(--accent-ink)'}">${tkCard({on:true,attrs:'',fromName:A?(fl?A.city:A.name):'',fromCode:i.from||'',fromTime:i.t,toName:B?(fl?B.city:B.name):'',toCode:i.to||'',toTime:(()=>{if(e0==null)return '';let e=e0;if(fl){const za=fTz(i.from,dayOfItem(i)||1),zb=fTz(i.to,dayOfItem(i)||1);if(za!=null&&zb!=null)e=e0-za+zb}const dp=Math.floor(e/1440);return toHHMM(((e%1440)+1440)%1440)+(dp>0?`<sup>+${dp}</sup>`:'')})(),midTop:esc(i.stops&&i.stops.length?flightStopsTxt(i):fl?(i.sub||'').split(' · ')[0]:/^[A-Z]\w*\d|^(Nozomi|Hikari|Kodama)/.test(i.sub||'')?(i.sub||'').split(' · ').slice(0,2).join(' · '):'Pick a train'),icon:fl?'plane':'train',dur:i.dur?durTxt(i.dur):'',status:esc(((tkOf(i.id)||{}).c||{}).s||(i.stops&&i.stops.length?i.sub:fl?(i.sub||'').split(' · ').slice(1,2).join(''):(i.sub||'').split(' · ').slice(/^[A-Z]\w*\d|^(Nozomi|Hikari|Kodama)/.test(i.sub||'')?2:0,3).join(' · '))||(fl?'Flight':'Train')),plain:!!tkOf(i.id),price:tkChip(i)||(ec?fmtN(ec):'—')})}${i.stops&&i.stops.length?`<div class="tkstops">${i.stops.map(x=>{const l=stopLay(x);return `<span>${ic('clock',11,2.4)} ${esc(apCity(x.ap))}${l!=null?' · '+durTxt(l)+' layover':''}</span>`}).join('')}</div>`:''}</div>`}
    // a hotel reads like any stop: its name, what happens there, its photo
    else if(i.syn||i.kind==='stay'){const S=i.syn?i.stay:i,nm=S?stayShort(S):String(i.title).split(' · ★')[0].split(' | ')[0],sp=S&&S.photos&&S.photos[0],cc=cityById(i.city),d0=dayOfItem(i),nn=!i.syn&&cc?hotelNights(cc):0;
      const l=i.syn?hmSub(i):'Check in · '+nn+' night'+(nn===1?'':'s')+(d0&&nn?', out '+fmtDay(d0+nn,{weekday:'short',day:'numeric'}):'');
      body=`<div class="tlpl tlhm${S?'':' none'}"${S?'':` data-act="panel" data-p="stay" data-arg="${esc(i.cid)}"`}><div><b class="tln">${esc(nm)}</b><div class="tlm"><span>${l}</span>${!i.syn&&ec?`<span class="pr">${fmtN(ec)} each</span>`:''}</div>${S&&!i.syn?tkChip(S):''}</div>${sp&&!i.syn?pic(sp):''}</div>`}
    else{const desc=[i.local,i.sub].filter(Boolean).join(' · '),tg=(i.fixed?'<em class="tag fx">Fixed time</em>':'')+(i.view?'<em class="tag vw">From outside</em>':'')+(isWalkHead(i)?'<em class="tag wk">Walk · '+walkKids(i).length+' stop'+(walkKids(i).length===1?'':'s')+'</em>':'');
      body=`<div class="tlpl"><div><b class="tln">${esc(i.title)}</b>${tg?`<div>${tg}</div>`:''}${desc?`<p>${esc(desc)}</p>`:''}<div class="tlm">${e0!=null?`<span>until ${toHHMM(e0%1440)}</span>`:''}${ec?`<span class="pr">${fmtN(ec)} each</span>`:ec===0?'<span>free</span>':`<span class="np">no price yet</span>`}</div>${tkChip(i)}</div>${pic(th)}</div>`}
    // the station: a number where the stop has one on the map, else its kind
    h+=`<div class="tli${i.done?' done':''}${mv(i)?' mv':''}${i.syn?' hm':''}${i.walk?' tlwk':''}"${i.syn?(i.stay?` data-item="${i.stay.id}"`:''):` data-item="${i.id}"`}><div class="tlt"><b>${i.syn?'~'+i.t:i.t||'—'}</b>${i.syn?`<small>${i.hm==='a'?(i.co?'check out':'leave'):i.hm==='drop'?'leave bags':i.hm==='pick'?'pick up bags':'back'}</small>`:i.dur&&!mv(i)&&i.kind!=='stay'?`<small>${durTxt(i.dur)}</small>`:''}</div>${segTag(S[S.length-1],' a')}${segTag(out,' z')}<span class="tlc${mv(i)?' go':hm?' ho':''}"${mv(i)?` style="--k:${K.v}"`:''}${nk?' title="Its number on the map"':''}>${nk||ic(K.icon,hm||mv(i)?14:13,2.3)}</span><div class="tlb">${body}</div></div>`});
  function ride0(k){return k===L.length-1&&ride}
  if(ride&&L.length)h+=row([{m:'car'}],`<span class="tlxp">${ic('taxi',15,2.1)}<span>${rtxt(ride)}</span></span>`);
  loadThumbs(main.filter(i=>!mv(i)&&i.kind!=='stay'&&!(i.photos&&i.photos[0])).map(i=>wkT(i.title)));
  return h+'</div>'}
// days to pick from: weekday, date, the city in its colour; the chosen one filled in that colour
function datePills(d,act){const n=tripDays();const gs=[];for(let x=1;x<=n;x++){const c=cityOnDay(x);const id=c?c.id:'-';if(!gs.length||gs[gs.length-1].id!==id)gs.push({id,c,days:[]});gs[gs.length-1].days.push(x)}
  return `<div class="dsel">${gs.map(g=>`<div class="dgrp" style="--cc:${g.c?g.c.color:'var(--muted)'}"><em>${esc(g.c?g.c.name.split(/ [·+–-] /)[0]:'')}</em><div>${g.days.map(x=>{const dx=new Date(D0().getTime()+(x-1)*864e5);
    return `<button class="${x===d?'on':''}" data-act="${act}" data-d="${x}"><small>${dx.toLocaleDateString('en-GB',{weekday:'short',timeZone:'UTC'})}</small><b>${dx.getUTCDate()}</b></button>`}).join('')}</div></div>`).join('')}</div>`}
function centerPill(root){setTimeout(()=>{const on=root&&root.querySelector('.dsel .on');if(on){const p=on.closest('.dsel'),a=on.getBoundingClientRect(),b=p.getBoundingClientRect();p.scrollTo({left:p.scrollLeft+a.left-b.left-(p.clientWidth-a.width)/2,behavior:'smooth'})}})}
function renderToday(){const el=$('#today');if(!el)return;if(!(innerWidth<=820&&UI.tab==='today')&&!UI.todayDesk){el.classList.remove('on');el.innerHTML='';return}el.classList.add('on');if(innerWidth>820){$('#side').classList.add('hide');$('#rail').classList.add('hide')}
  const {d,live}=todayDay();const c=cityOnDay(d);const its=T.items.filter(i=>dayOfItem(i)===d&&(!i.grp||isChosen(i))).sort((a,b)=>(toMin(a.t)??9999)-(toMin(b.t)??9999));
  const now=new Date();const nm=live?now.getHours()*60+now.getMinutes():0;const next=its.find(i=>!i.done&&(toMin(i.t)??0)+(i.dur||60)>=nm)||its.find(i=>!i.done);
  const stay=T.items.find(i=>i.kind==='stay'&&i.city===(c||{}).id&&isChosen(i)&&i.lat);
  const prevStop=next&&its.slice(0,its.indexOf(next)).reverse().find(i=>i.lat)||stay;
  const gm=(i,w)=>`https://www.google.com/maps/dir/?api=1&destination=${i.lat},${i.lon}&travelmode=${w?'walking':'driving'}`;
  const am=i=>`https://uri.amap.com/marker?position=${i.lon},${i.lat}&name=${encodeURIComponent(i.local||i.title)}`;
  const n=tripDays(),f0=Math.max(1,Math.min(d-3,n-6));
  const strip=`<div class="tdstrip">${Array.from({length:Math.min(7,n)},(_,k)=>{const x=f0+k,cc=cityOnDay(x),dx=new Date(D0().getTime()+(x-1)*864e5);return `<button class="${x===d?'on':''}" data-act="tdday" data-d="${x}" aria-label="Day ${x}"><small>${dx.toLocaleDateString('en-GB',{weekday:'short',timeZone:'UTC'})}</small><b>${dx.getUTCDate()}</b><i style="background:${cc?cc.color:'var(--faint)'}"></i></button>`}).join('')}</div>`;
  const left=Math.ceil((D0().getTime()-Date.now())/864e5);
  const pre=live?'':`<div class="tdpre"><span class="pd"></span>Preview${left>0?` · the trip starts in ${left} days`:''}<span class="off">${navigator.onLine?ic('check',11,3)+' Saved offline':ic('wifioff',11,2.4)+' Offline'}</span></div>`;
  let hero='';const tot=its.reduce((s,i)=>s+(eachCost(i)||0),0);
  if(next&&(next.kind==='train'||next.kind==='flight')){const A=tdEnd(next),B=tdEnd(next,1);const sm=toMin(next.t);const eTime=sm!=null&&next.dur?toHHMM((sm+next.dur)%1440):'';
    const bk=['booked','paid'].includes(next.status);const dur=next.dur?`${Math.floor(next.dur/60)} h ${next.dur%60?String(next.dur%60).padStart(2,'0')+' m':''}`:'';
    hero=`<div class="tdtk" style="--tk:${next.kind==='flight'?'var(--link)':'#EA580C'}">${tkCard({on:true,attrs:`data-item="${next.id}"`,fromName:A?A.name:next.title.split(' → ')[0],fromCode:next.from||'',fromTime:next.t,toName:B?B.name:next.title.split(' → ')[1]||'',toCode:next.to||'',toTime:eTime,icon:next.kind==='flight'?'plane':'train',midTop:esc((next.sub||'').split(' · ').slice(0,2).join(' · ')),dur,status:bk?ic('check',12,3)+' Booked · '+T.people.length+' tickets':ic('clock',12,2.4)+' Not booked yet',price:eachCost(next)?fmtN(eachCost(next)):'—'})}</div>
    <div class="tdacts">${A&&A.lat?`<a class="btn s" href="${gm(A)}" target="_blank" rel="noopener">${ic('nav',14)} To the ${next.kind==='flight'?'airport':'station'}</a>`:''}${tkOf(next.id)?`<button class="btn p" data-act="tkshow" data-id="${next.id}">${ic('ticket',14)} Show ticket</button>`:next.link?`<a class="btn p" href="${esc(next.link)}" target="_blank" rel="noopener">${ic('ticket',14)} Show ticket</a>`:`<button class="btn p" data-act="tdone2" data-id="${next.id}">${ic('check',14,2.6)} Done</button>`}</div>`}
  else if(next){const k=prevStop&&next.lat&&prevStop!==next?km(prevStop,next)*1.3:0;const th=next.photos&&next.photos[0]||THUMB[wkT(next.title)];if(!next.photos||!next.photos[0])loadThumbs([wkT(next.title)]);
    const ride=k?(k<2?{kind:'walk',b:'Walk from '+(prevStop===stay?'the hotel':esc(prevStop.title)),s:`${k.toFixed(1)} km · ${Math.round(k/4.5*60)} min`}:{kind:'ride',b:'DiDi from '+(prevStop===stay?'the hotel':esc(prevStop.title)),s:`${k.toFixed(1)} km · ${carMinK(k)} min · ¥${Math.round(k*1.5+k/25*18+8)}–${Math.round(k*2.5+k/25*30+10)} · split by ${T.people.length}`}):null;
    hero=`<div class="tdhero" data-item="${next.id}"><div class="hph" ${th?`style="background-image:url('${esc(th)}')"`:''}><span class="hk">${tdKb(next.kind,30)}</span>${eachCost(next)?`<span class="hpr">${fmtN(eachCost(next))} <small>each</small></span>`:''}</div>
    <div class="hb"><div class="hrow"><b>${esc(next.title)}</b>${next.sub?`<small>${esc(next.sub)}</small>`:''}</div>
    ${next.local?`<button class="zh" data-act="driver" data-id="${next.id}"><span>${esc(next.local)}</span><small>Show this<br>to the driver</small></button>`:''}
    ${ride?`<div class="ride">${tdKb(ride.kind,28)}<div><b>${ride.b}</b><small>${ride.s}</small></div></div>`:''}
    <div class="tdacts">${next.lat?`<a class="btn s" href="${gm(next,ride&&ride.kind==='walk')}" target="_blank" rel="noopener">${ic('nav',14)} Directions</a>${c&&c.country!=='Japan'?`<a class="btn s" href="${am(next)}" target="_blank" rel="noopener">${ic('pin',14)} Amap</a>`:''}`:''}<button class="btn g" data-act="tdone2" data-id="${next.id}">${ic('check',15,2.6)} Done</button></div></div></div>`}
  const cal=dayCal(its,null,live?nm:null);
  const bud=T.dayBudget||450000;const spent=its.filter(i=>i.kind!=='train'&&i.kind!=='flight').reduce((s,i)=>s+(eachCost(i)||0),0);
  const dt=new Date(D0().getTime()+(d-1)*864e5);
  const pills=datePills(d,'tdday');
  const nx=next&&next.lat?next:null;
  el.innerHTML=`${dayHero(d)}<div class="dcard">${pills}<div class="dlinks">${nx?`<a href="${gm(nx)}" target="_blank" rel="noopener">${ic('nav',13,2.2)} Directions to ${esc(nx.title)}</a>`:''}<button data-act="tdfocus">${ic('plus',13,2.4)} Add a stop</button></div>
  ${its.length?stopList(its)+dayExtras(d):dayExtras(d)+dayStart(d)}
  <div class="dspent"><div><span>Spent today</span><b>${fmtN(spent)}</b><em>of ${fmtN(bud)} each</em></div><div class="bar"><i style="width:${Math.min(100,spent/bud*100)}%;${spent>bud?'background:var(--bad)':''}"></i></div></div>
  <label class="dadd">${ic('plus',15,2.4)}<input id="tdadd" placeholder="Add to Day ${d}: “Lunch 80 CNY 13:00”"></label></div>`;
  centerPill(el)}
ACT.tdfocus=(t,e)=>{const i=$('#tdadd');if(i)i.focus()};
ACT.tdday=t=>{UI.day=+t.dataset.d;renderToday()};
document.addEventListener('change',e=>{if(e.target.id==='tdsel'){UI.day=+e.target.value;renderToday()}});
document.addEventListener('keydown',e=>{if(e.target.id==='tdadd'&&e.key==='Enter'){UI.qaDay=todayDay().d;quickAdd(e.target.value);e.target.value=''}});
ACT.tdone2=t=>{const i=T.items.find(x=>x.id===t.dataset.id);change(()=>i.done=true,{text:'did '+i.title})};
ACT.today=()=>{UI.todayDesk=!UI.todayDesk;render()};
function mobileTab(){if(innerWidth>820)return;const t=UI.tab;if(t==='plan'&&!UI._mplan){UI._mplan=1;UI.scope='day';UI.mins=true}UI.open=t==='plan';UI.sheet=t==='sheet';if(t==='talk'){UI.panel='talk';UI.form={}}else if(t!=='map')UI.panel=null;if(t==='split')UI.view='split';else if(t==='map'||UI.view==='split')UI.view='map';if(t==='explore'){UI.view='map';UI.ex=1;UI.xo=null;UI.cityView=null}else UI.ex=0;render();if(t==='map')setTimeout(fitTrip,30);if(t==='explore')setTimeout(exFit,60)}

// ---------- static parts of the page: buttons, the add menu, phone tabs ----------
const MENU=[['flight','plane',KIND.flight.v,'Flight','Search, compare, add stops'],['train','train',KIND.train.v,'Train','China, Japan and Europe fares'],
  ['stay','bed',KIND.stay.v,'Stay','Propose places, vote, choose'],['place','sight',KIND.place.v,'Place','Find sights nearby, with photos'],
  // two even rows of four; "Say it" is the mic in the text field, and "What's this?" is a choice after picking one photo
  ['photo','cam',KIND.photo.v,'Photos','Pin them, or ask what is in one'],['dayplan','cal',KIND.idea.v,'Day plan','Plan a day now, pick the date later'],['todo','check',KIND.walk.v,'To-do','Things to book or prepare'],
  ['routeplan','route',KIND.flight.v,'Route plan','Cities and nights now, the dates later']];
function shellInit(){$('#hSet').innerHTML=ic('gear',16,2);$('#hTix').innerHTML=ic('ticket',17,2.1);$('#bShare').innerHTML=ic('share',14)+'<span>Share</span>';
  $('#bAdd').innerHTML=ic('plus',22,2.4);$('#bLay').innerHTML=ic('layers',20,2);$('#bSheet').innerHTML=ic('sheet',14)+'<span>Trip sheet</span>';$('#bMic').innerHTML=ic('mic',14,2.2);
  $('#mrows').innerHTML='<div class="mlbl">Or add with details</div>'+MENU.map(([p,i,fg,t,s])=>`<button class="mrow" data-act="${p==='inbox'?'openinbox':p==='dayplan'?'menuplan':p==='routeplan'?'menurp':'panel'}" data-p="${p}"><span class="mi" style="background:${fg}">${ic(i,16)}</span><span><b>${t}</b><small>${s}</small></span></button>`).join('');
  $('#mtabs').innerHTML=[['map','pin','Map'],['explore','globe','Explore'],['plan','cal','Plan'],['sheet','sheet','Sheet'],['split','split','Split'],['talk','chat','Talk']].map(([k,i,t])=>`<button data-tab="${k}" aria-label="${t}">${ic(i,20)}<span>${t}</span></button>`).join('')}

// ---------- a place opens as itself: photos, what it is, what to do, when; editing is one tap away ----------
const PVIEW=['place','food','walk','stay','idea','shop','night'];
const pvBig=u=>u?u.replace(/\/\d+px-/,'/500px-'):u;
// a price says what was typed, in its own money, then what it comes to for each of us in pesos: "577 yuan each · 302,878 COP"
const CURN={CNY:'yuan',JPY:'yen',USD:'US$',COP:'COP',EUR:'€'};
function pvPrice(i,e){const own=+i.price,c=i.cur||'COP',n=CURN[c]||c,per=perShort(i);
  return c==='COP'&&(i.per==='each'||!i.per)?fmtN(e)+' each':fmtN(own)+' '+n+per+' · '+fmtN(e)+' COP'+(i.per==='each'||!i.per?'':' each')}
function placeView(i){const K=KIND[i.kind]||KIND.other,d=dayOfItem(i),c=cityById(i.city),g=i.gp&&typeof GD!=='undefined'&&GD&&GD.P[i.gp],e=eachCost(i);
  const ph=[...new Set([...(i.photos||[]).map(pvBig),...(g&&g.img?[g.img]:[]),...(PVC[i.id]&&PVC[i.id].lead?[PVC[i.id].lead]:[]),...((PVC[i.id]&&PVC[i.id].g||[]).map(x=>x.u))])].filter(Boolean);
  const why=g?g.y:((PVC[i.id]&&PVC[i.id].ext)||i.sub||'');const tip=[i.note,i.sub].filter(x=>x&&x!==why).join(' · ');const W={am:'morning',pm:'afternoon',eve:'evening',night:'night'};
  const facts=[[K.icon,K.n],g&&g.a?['pin',g.a]:c&&!c.travel?['pin',c.name.split(' · ')[0]]:null,g&&g.w&&W[g.w]?['sun','Best in the '+W[g.w]]:null,['clock',i.dur?(i.dur>=60?(i.dur/60).toFixed(i.dur%60?1:0)+' h':i.dur+' min'):''],i.hours?['clock',i.hours]:null,e!=null?[/^(CNY|JPY)$/.test(i.cur)?'yen':'wallet',e===0?'Free':pvPrice(i,e)]:g&&g.p?['yen','¥'.repeat(g.p)]:null].filter(f=>f&&f[1]);
  const days=c&&!c.travel?Array.from({length:Math.max(1,c.nights)},(_,j)=>cityStarts()[c.id]+j):[];
  const used=g&&GD.days.filter(x=>x.s.some(s=>s[1]===g.id));
  const sl=i.kind==='stay'&&typeof stayLinkOk==='function'&&stayLinkOk(i.link);
  return `<div class="pvh"><b>${sl?`<a class="snm" href="${esc(i.link)}" target="_blank" rel="noopener" title="Open its page">${esc(i.title)}</a>`:esc(i.title)}</b>${i.local?`<small>${esc(i.local)}</small>`:''}<button class="ib" data-act="eclose" aria-label="Close">${ic('x',16)}</button></div>
  ${ph.length?`<div class="pvgal">${ph.map((u,j)=>`<img src="${esc(u)}" alt="" ${j?'loading="lazy"':''} decoding="async" onerror="exRetry(this)">`).join('')}</div>`:`<div class="pvnone" style="background:${K.bg};color:${K.fg}">${ic(K.icon,30,1.6)}</div>`}
  ${why?`<p class="pvwhy">${esc(why)}</p>`:''}${tip?`<p class="pvtip">${ic('info',13,2.2)}${esc(tip)}</p>`:''}
  <div class="pvfacts">${facts.map(([n,t])=>`<span>${ic(n,13,2.2)}${esc(t)}</span>`).join('')}${i.price&&inPlan(i)?xpPaidBtn(i):''}${tkChip(i,inPlan(i)&&(i.kind==='stay'||/^(booked|paid)$/.test(i.status)))}</div>
  ${used&&used.length?`<div class="gused"><span>Part of</span>${used.map(x=>`<button data-act="pvday" data-g="${x.id}"><i style="background:${GTC[x.t]}"></i>${esc(x.n)}</button>`).join('')}</div>`:''}
  <div class="pvwhen">${d?`<b>${esc(fmtDay(d,{weekday:'long',day:'numeric',month:'short'}))}${i.t?' · '+i.t:''}</b><button class="lnk quiet" data-act="pvundate" data-id="${i.id}">Take off the day</button>`:days.length?`<span>Put on</span>${days.map(n=>`<button data-act="iput" data-id="${i.id}" data-d="${n}">${esc(fmtDay(n,{weekday:'short',day:'numeric'}))}</button>`).join('')}`:'<span class="k">Choose a city to put it on a day</span>'}</div>
  <div class="pvbtns">${i.lat!=null?`<button class="sec sm" data-act="ego">${ic('pin',13,2.2)} On the map</button>`:''}${i.wiki||i.url||(PVC[i.id]&&PVC[i.id].t)?`<a class="sec sm" href="${esc(i.url||'https://en.wikipedia.org/wiki/'+encodeURIComponent(String(i.wiki||PVC[i.id].t).replace(/ /g,'_')))}" target="_blank" rel="noopener">Wikipedia</a>`:''}${sl?`<a class="sec sm" href="${esc(i.link)}" target="_blank" rel="noopener">${esc(stayHost(i.link))} ↗</a>`:''}<button class="sec sm" data-act="pvedit" style="margin-left:auto">${ic('pen',13,2.2)} Edit</button></div>`}
// photos and a line about the place, from Wikipedia; a place typed in by hand is found by its name and city
const PVC={};
async function pvGal(i){const C=PVC[i.id]={};let t=i.wiki||(i.gp&&GD&&GD.P[i.gp]&&GD.P[i.gp].wt)||i.xp;
  try{const c=cityById(i.city),cn=c&&!c.travel?' '+c.name.split(' · ')[0]:'';const P={prop:'pageimages|extracts',piprop:'thumbnail',pithumbsize:800,exintro:1,explaintext:1,exsentences:2};
    const j=t?await wiki({action:'query',redirects:1,titles:t,...P}):await wiki({action:'query',generator:'search',gsrsearch:i.title+cn,gsrlimit:1,...P});
    const p=Object.values((j.query||{}).pages||{}).find(p=>!p.missing);if(p){t=p.title;C.lead=p.thumbnail?p.thumbnail.source:'';C.ext=(p.extract||'').replace(/\s*\([^)]*\)/g,'').trim()}}catch(e){}
  C.t=t;if(t){const q={t,img:C.lead||(i.photos||[])[0]||''};await exGal(q);C.g=(q.g||[]).slice(0,6)}
  if(UI.edit===i.id&&!UI.emode)renderEditor()}
Object.assign(ACT,{
  pvedit:()=>{UI.emode='edit';renderEditor()},
  pvundate:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(i)change(()=>{i.dOff=null},{text:'took '+i.title+' off its day',ref:i.id})},
  pvday:t=>{UI.ex=true;UI.view='map';UI.xd='d:'+t.dataset.g;const d=GD.D[t.dataset.g];if(d){UI.xc=GD.C[d.c].co;UI.xg=d.c}ACT.eclose();render();setTimeout(()=>{gShow(true);gFit();drawMap()},80)}});
