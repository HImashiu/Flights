// Route plans: cities and nights now, the dates later. A plan lives in T.routes (a synced setting) as a name and its
// cities in order, each with its nights; it has no days. The editor is the Route sheet itself: a nights bar over the
// open days where the plan would land, the ride between two cities on the edge between them, the city you pick with
// its stepper, places to go next, and the start day. "Put on" fills the open days with setCityAt, one city after the
// other, and the plan goes (Undo brings it back). The map draws the plan as a dashed line with a photo per city.
const rpList=()=>Object.entries(T.routes||{}).map(([id,r])=>({id,...r,cs:r.cs||[]}));
const rpCur=()=>UI.rp&&T.routes&&T.routes[UI.rp]?{id:UI.rp,...T.routes[UI.rp],cs:T.routes[UI.rp].cs||[]}:null;
const rpN=r=>r.cs.reduce((s,c)=>s+c.k,0);
const rpNights=k=>k+' night'+(k===1?'':'s');
const rpImg=(n,w)=>cityPhoto({name:n}).replace(/\/960px-/,'/'+w+'px-');
// the colours the cities will get on the trip: setCityAt hands out the free ones in order
function rpCols(r){const used=new Set(T.cities.map(c=>c.color)),free=CCOL.filter(c=>!used.has(c));return r.cs.map((c,i)=>free.length?free[i%free.length]:CCOL[i%CCOL.length])}
const rpSta=n=>CITY_STA[n]||([...STA.values()].find(s=>s.city===n)||{}).code;
function rpLeg(a,b){const A=rpSta(a),B=rpSta(b),o=A&&B?trainOpts(A,B)[0]:null;return o&&o.min?{min:o.min,cop:toCOP(o.amt,o.cur)}:null}
// the stretches of open days, and the start days where the whole plan fits in one of them
function rpOpen(){const st=cityStarts();return T.cities.filter(c=>c.open).map(c=>({a:st[c.id],n:c.nights}))}
function rpStarts(r){const N=rpN(r),out=[];if(!N)return out;for(const o of rpOpen())for(let d=o.a;d+N<=o.a+o.n;d++)out.push(d);return out}
// where the plan sits now: the start picked if it still fits, otherwise the first that does
function rpWhere(r){const st=rpStarts(r),O=rpOpen(),d0=st.includes(UI.rpAt)?UI.rpAt:st.length?st[0]:null;
  const blk=d0!=null?O.find(o=>d0>=o.a&&d0<o.a+o.n):O.slice().sort((a,b)=>b.n-a.n)[0]||null;return {d0,blk,off:d0!=null&&blk?d0-blk.a:0}}
// the city the plan leaves from: the last one on the trip before the open days
function rpFrom(d){const c=d>1?cityOnDay(d-1):null;if(c&&!c.travel&&c.lat!=null)return c;const i=T.cities.findIndex(x=>x.open);
  for(let j=(i<0?T.cities.length:i)-1;j>=0;j--){const x=T.cities[j];if(!x.travel&&x.lat!=null)return x}return null}
const rpFromName=c=>c?c.name.split(' · ')[0]:'';

// ---------- the card in No date yet ----------
function rpCard(r){const cols=rpCols(r),ph=r.cs.map(c=>rpImg(c.n,250)).filter(Boolean).slice(0,3),N=rpN(r);
  return `<button class="wplan rplan" data-act="rpopen" data-id="${r.id}"><span class="wpmos">${ph.map(u=>`<em style="background-image:url('${esc(u)}')"></em>`).join('')||`<em class="none">${ic('route',20,1.8)}</em>`}</span><b>${esc(r.n)}</b><small>${r.cs.length?`${r.cs.length} cit${r.cs.length>1?'ies':'y'} · ${rpNights(N)}`:'No cities yet'}</small>${r.cs.length?`<span class="rpbar">${r.cs.map((c,i)=>`<span style="flex:${c.k};background:${cols[i]}"></span>`).join('')}</span>`:''}<i>No dates yet</i></button>`}
const rpTray=()=>UI.scope==='city'?'':rpList().map(rpCard).join('');
const rpNewBtn=()=>UI.scope==='city'?'':`<button class="wplan add" data-act="rpnew">${ic('route',18,2.2)}<b>New route plan</b><small>Cities and nights now, the dates later</small></button>`;

// ---------- the editor ----------
function rpSugg(r,from){const last=r.cs.length?r.cs[r.cs.length-1]:from?{n:rpFromName(from),lat:from.lat,lon:from.lon}:null;if(!last||last.lat==null)return [];
  const have=new Set(r.cs.map(c=>c.n));
  return KNOWN_CITIES.filter(k=>!have.has(k[0])&&k[0]!==last.n&&!k[0].includes(' · ')).map(k=>({n:k[0],co:k[1],lat:k[2],lon:k[3],d:km(last,{lat:k[2],lon:k[3]})}))
    .filter(k=>k.d<2500&&rpImg(k.n,250)).sort((a,b)=>a.d-b.d).slice(0,4)
    .map(k=>{const l=rpLeg(last.n,k.n);return {...k,s:l?`Train from ${last.n} · ${durTxt(l.min)}`:k.d<160?`Next to ${last.n}`:`${Math.round(k.d/10)*10} km from ${last.n}`}})}
function rpEditor(){const r=rpCur();if(!r)return '';if(!GD&&typeof gdLoad==='function')gdLoad();
  const N=rpN(r),cols=rpCols(r),{d0,blk,off}=rpWhere(r),open=blk?blk.n:0,n=Math.max(open,off+N,1),free=Math.max(0,open-off-N),from=rpFrom(d0||(blk&&blk.a)||1);
  const sel=r.cs.length?clamp(UI.rpSel??0,0,r.cs.length-1):null,a0=d0!=null?d0:blk?blk.a:null,phone=innerWidth<=820;
  // the bar: open days before the plan, its cities, what is left
  let segs='',acc=off,hd='',lg='';
  if(off)segs+=`<span class="nbs free" style="--k:${off}"><b>${rpNights(off)} before</b></span>`;
  r.cs.forEach((c,i)=>{const ph=rpImg(c.n,500);
    segs+=`<button class="nbs${c.k===1?' n1':''}${ph?'':' np'}${i===sel?' sel':''}" style="--k:${c.k};--c:${cols[i]}${ph?`;background-image:url('${esc(ph)}')`:''}" data-act="rpsel" data-i="${i}" data-rpseg="${i}"><b>${esc(c.n)}</b><small>${rpNights(c.k)}${phone&&a0!=null?' · '+esc(fmtSpan(a0+acc-off,a0+acc-off+c.k)):''}</small></button>`;
    acc+=c.k;hd+=`<span class="nbh" data-drag="rpnight" data-i="${i}" style="--a:${acc}" title="Drag to change the nights"><i></i></span>`;
    const nx=r.cs[i+1],l=nx&&rpLeg(c.n,nx.n);if(l)lg+=`<span class="relg" style="--a:${acc}">${ic('train',12,2.3)}${durTxt(l.min)}</span>`});
  segs+=`<button class="nbs free${free?'':' z'}" style="--k:${Math.max(free,1)};--kf:${clamp(free,1,2)}" data-act="rpfree" data-rpfree><b>${phone?'Add a city · '+rpNights(free)+' free':rpNights(free)+' free'}</b>${ic('plus',phone?15:13,2.4)}</button>`;
  let tk='';if(a0!=null)for(let j=0;j<n;j++){const d=(blk?blk.a:a0)+j;tk+=`<span class="${j>=off&&j<off+N?'in':''}${j>=open?' over':''}">${fmtDay(d,{day:'numeric'})}</span>`}
  const bar=`<div class="nbar rpnb" style="--n:${n}"><div class="nbsegs">${segs}${hd}${phone?lg:''}</div>${tk?`<div class="nbt">${tk}</div>`:''}${!phone&&lg?`<div class="relegs">${lg}</div>`:''}</div>`;
  // the city picked: where it comes from, its nights, its place in the order
  let pick='';if(sel!=null){const c=r.cs[sel],pv=sel?r.cs[sel-1].n:rpFromName(from),l=pv&&rpLeg(pv,c.n),ph=rpImg(c.n,120),s=a0!=null?a0+r.cs.slice(0,sel).reduce((x,y)=>x+y.k,0):null;
    const how=pv?l?`Train from ${pv} · ${durTxt(l.min)} · ${fmtN(l.cop)}`:`From ${pv}`:'';
    pick=`<div class="resel"><em style="${ph?`background-image:url('${esc(ph)}')`:`background:${cols[sel]}`}"></em><div><b>${esc(c.n)}</b><small>${esc([s!=null?fmtSpan(s,s+c.k):'',how].filter(Boolean).join(' · '))}</small></div>
      <button class="ib" data-act="rpmv" data-d="-1" aria-label="Earlier in the route" ${sel?'':'disabled'}>${ic('chevl',14,2.4)}</button><button class="ib" data-act="rpmv" data-d="1" aria-label="Later in the route" ${sel<r.cs.length-1?'':'disabled'}>${ic('chevr',14,2.4)}</button>
      <span class="rstp"><button data-act="rpk" data-k="-1" aria-label="One night less" ${c.k>1?'':'disabled'}>${ic('minus',12,2.6)}</button><em>${c.k} <small>night${c.k===1?'':'s'}</small></em><button data-act="rpk" data-k="1" aria-label="One more night">${ic('plus',12,2.6)}</button></span>
      <button class="ib" data-act="rpx" aria-label="Take ${esc(c.n)} out">${ic('x',14,2.4)}</button></div>`}
  const sg=rpSugg(r,from),lastN=r.cs.length?r.cs[r.cs.length-1].n:rpFromName(from);
  const sugg=sg.length?`<div class="sl">Add next${lastN?' · near '+esc(lastN):''}</div><div class="dpick resg">${sg.map(s=>`<button data-act="rpadd" data-n="${esc(s.n)}"><em style="background-image:url('${esc(rpImg(s.n,500))}')"></em><b>${esc(s.n)}</b><small>${esc(s.s)}</small><i>${ic('plus',14,2.6)}</i></button>`).join('')}</div>`:'';
  const find=`<label class="cdq rpq">${ic('search',15)}<input id="rpq" value="${esc(UI.rpQ||'')}" placeholder="Add a city" autocomplete="off"></label><div class="cdw" id="rpres">${rpResults(r)}</div>`;
  // when: the start days where it fits, and one button
  const st=rpStarts(r);let when='';
  if(N){when=`<div class="sl">Put it on the trip</div>`;
    if(st.length)when+=rpCal(r,st,d0,N,cols)+`<div class="rpput"><button class="pri" data-act="rpput">${ic('cal',16,2.2)} Put on ${esc(fmtDay(d0,{weekday:'short',day:'numeric'}))} – ${esc(fmtDay(d0+N,{weekday:'short',day:'numeric',month:'short'}))}</button></div>`;
    else when+=`<p class="rpnote">${open?`This needs ${rpNights(N)} and the longest stretch of open days has ${open}. Take nights off, or add open days in Trip.`:'The trip has no open days. Add days in Trip, or take a city off, to make room.'}</p>`}
  const sub=r.cs.length?`${r.cs.length} cit${r.cs.length>1?'ies':'y'} · ${phone?'drag a line':'drag an edge'} to change the nights`:'Cities and nights now, the dates later';
  const fit=open?`<span class="refit"><span><b>${N}</b> of ${open} open days</span><span class="rebar">${r.cs.map((c,i)=>`<span style="flex:${c.k};background:${cols[i]}"></span>`).join('')}${free||off?`<span class="free" style="flex:${free+off}"></span>`:''}</span></span>`:'';
  return `<div class="igrab" aria-label="Pull down to close"><i></i></div>
<div class="rehd"><button class="ib" data-act="rpback" aria-label="Back to the route">${ic('chevl',16,2.4)}</button><div class="retl"><input data-rpn="${r.id}" value="${esc(r.n)}" aria-label="Name of the route plan"><small>${sub}</small></div>${fit}<button class="pri sm" data-act="rpback">Done</button></div>
<div class="ibody rebody"><div class="re3">${bar}${pick}${sugg}${find}${when}<div class="plfoot"><button class="ghostb dang" data-act="rpdel">Delete the route plan</button></div></div></div>`}
// the open days as a little calendar, a week to a row: tap the first day; the stretch the plan fills shows at once,
// each night in its city's colour; days it cannot start on are faded
function rpCal(r,st,d0,N,cols){const O=rpOpen(),a=Math.min(...O.map(o=>o.a)),z=Math.max(...O.map(o=>o.a+o.n)),ok=new Set(st);
  const city=[];r.cs.forEach((c,i)=>{for(let k=0;k<c.k;k++)city.push(i)});
  const wd=d=>(dateOf(d).getUTCDay()+6)%7;let h='<div class="rpcal"><div class="rpwk">'+['M','T','W','T','F','S','S'].map(x=>`<span>${x}</span>`).join('')+'</div><div class="rpdays">';
  for(let d=a;d<=z;d++){const k=d-d0,inn=k>=0&&k<N,end=k===N,i=inn?city[k]:null;
    const cls=['rpd',inn?'in':'',k===0?'a':'',end?'z':'',(inn||end)&&wd(d)===0?'rs':'',(inn||end)&&wd(d)===6?'re':'',!ok.has(d)?'no':''].filter(Boolean).join(' ');
    const sty=[d===a?`grid-column-start:${wd(d)+1}`:'',inn?`--c:${cols[i]}`:''].filter(Boolean).join(';');
    h+=`<button class="${cls}"${sty?` style="${sty}"`:''}${ok.has(d)?` data-act="rpat" data-d="${d}"`:' disabled'} aria-label="${esc(fmtDay(d))}"><b>${fmtDay(d,{day:'numeric'})}</b>${d===a||fmtDay(d,{day:'numeric'})==='1'?`<small>${fmtDay(d,{month:'short'})}</small>`:''}</button>`}
  return h+'</div></div>'}
function rpResults(r){const q=(UI.rpQ||'').trim().toLowerCase();if(!q)return '';const have=new Set(r.cs.map(c=>c.n));
  const m=KNOWN_CITIES.filter(k=>!have.has(k[0])&&k[0].toLowerCase().includes(q)).slice(0,8);
  return m.length?m.map(k=>`<button class="cdc" data-act="rpadd" data-n="${esc(k[0])}"><b>${esc(k[0])}</b><small>${esc(k[1])}</small></button>`).join(''):`<span class="rpnote">No city by that name in the list yet</span>`}

// ---------- the map: the plan as a dashed line from the city it leaves, a photo per city with its nights ----------
function rpMap(){if(!MAP.ov)return;MAP.ov.querySelectorAll('.rpx').forEach(e=>e.remove());const r=rpCur();MAP.ov.classList.toggle('rpon',!!(r&&r.cs.length));
  if(!r||!r.cs.length||UI.view!=='map')return;const {d0,blk}=rpWhere(r),from=rpFrom(d0||(blk&&blk.a)||1),cols=rpCols(r);
  const pts=[...(from?[from]:[]),...r.cs].filter(c=>c.lat!=null).map(c=>scr(c.lon,c.lat));if(!pts.length)return;
  const W=MAP.el.clientWidth,H=MAP.el.clientHeight;
  let h=`<svg class="rpx rpov" width="${W}" height="${H}"><path class="w" d="${pathD(pts)}"/><path class="d" d="${pathD(pts)}"/></svg>`;
  r.cs.forEach((c,i)=>{if(c.lat==null)return;const [x,y]=scr(c.lon,c.lat),ph=rpImg(c.n,120);
    h+=`<span class="rpx phm one rpp" style="left:${x}px;top:${y}px" data-act="rpsel" data-i="${i}" title="${esc(c.n)} · ${rpNights(c.k)}"><span class="phb">${ph?`<img src="${esc(ph)}" alt="">`:''}</span><span class="phn" style="background:${cols[i]}">${c.k}</span></span>`});
  MAP.ov.insertAdjacentHTML('beforeend',h)}
function rpFrame(){const r=rpCur();if(!r||!r.cs.length||UI.view!=='map'||typeof fitMap!=='function')return;const {d0,blk}=rpWhere(r),from=rpFrom(d0||(blk&&blk.a)||1);
  bandFit([...(from?[from]:[]),...r.cs])}
// frame places in the band of map left between the top bar and the sheet; one place alone opens at street level (max zoom 14)
function bandFit(ps,zmax=8){const xs=ps.filter(c=>c&&c.lat!=null).map(c=>wxy(c.lon,c.lat));if(!xs.length||!MAP.el)return;
  const mr=MAP.el.getBoundingClientRect(),it=$('#itin'),ph=innerWidth<=820,bt=(ph?130:90)-mr.top+40,bb=(it&&!it.classList.contains('hide')?it.getBoundingClientRect().top:innerHeight-90)-mr.top-48;
  const x0=Math.min(...xs.map(p=>p[0])),x1=Math.max(...xs.map(p=>p[0])),y0=Math.min(...xs.map(p=>p[1])),y1=Math.max(...xs.map(p=>p[1]));
  const W2=clamp(Math.min((bb-bt)/Math.max(y1-y0,1e-6),(mr.width-(ph?60:240))/Math.max(x1-x0,1e-6)),600,256*Math.pow(2,zmax));
  MAP.z=Math.log2(W2/256);MAP.cx=(x0+x1)/2;MAP.cy=(y0+y1)/2+(mr.height/2-(bt+bb)/2)/W2;drawMap()}

// ---------- changes ----------
function rpEdit(fn,text){const id=UI.rp;if(!id||!T.routes||!T.routes[id])return;
  change(()=>{T.routes=Object.assign({},T.routes);const r={...T.routes[id],cs:(T.routes[id].cs||[]).map(c=>({...c}))};fn(r);T.routes[id]=r},{text})}
const rpCity=n=>{const k=KNOWN_CITIES.find(x=>x[0]===n);return k?{n:k[0],co:k[1],lat:k[2],lon:k[3],k:2}:null};
Object.assign(ACT,{
  rpnew:()=>{const id=uid(),k=rpList().length,n='Route plan'+(k?' '+(k+1):'');UI.rp=id;UI.rpSel=0;UI.rpAt=null;UI.rpQ='';UI.open=true;
    change(()=>{T.routes=Object.assign({},T.routes||{});T.routes[id]={n,cs:[]}},{text:'made the route plan '+n});setTimeout(()=>{const i=$('#rpq');if(i&&innerWidth>820)i.focus()},30)},
  rpopen:t=>{UI.rp=t.dataset.id;UI.rpSel=0;UI.rpAt=null;UI.rpQ='';UI.open=true;render();setTimeout(rpFrame,350)},
  rpback:()=>{UI.rp=null;render()},
  rpsel:t=>{UI.rpSel=+t.dataset.i;render()},
  rpfree:()=>{const i=$('#rpq');if(i){i.scrollIntoView({block:'center',behavior:'smooth'});i.focus()}},
  rpat:t=>{UI.rpAt=+t.dataset.d;render()},
  rpk:t=>{const i=UI.rpSel,dk=+t.dataset.k;rpEdit(r=>{const c=r.cs[i];if(c)c.k=Math.max(1,c.k+dk)},'changed the nights in a route plan')},
  rpmv:t=>{const i=UI.rpSel,j=i+(+t.dataset.d);rpEdit(r=>{if(j<0||j>=r.cs.length)return;[r.cs[i],r.cs[j]]=[r.cs[j],r.cs[i]]},'reordered a route plan');UI.rpSel=j;render()},
  rpx:()=>{const i=UI.rpSel,r=rpCur(),c=r&&r.cs[i];if(!c)return;rpEdit(r=>r.cs.splice(i,1),'took '+c.n+' out of a route plan');UI.rpSel=Math.max(0,i-1);render();toast(c.n+' taken out',true)},
  rpadd:t=>{const c=rpCity(t.dataset.n),r=rpCur();if(!c||!r)return;const {blk,off}=rpWhere(r),left=blk?blk.n-off-rpN(r):2;c.k=clamp(left,1,2);
    UI.rpQ='';rpEdit(x=>x.cs.push(c),'added '+c.n+' to a route plan');UI.rpSel=r.cs.length;render();setTimeout(rpFrame,50)},
  rpput:()=>{const r=rpCur();if(!r||!r.cs.length)return;const {d0}=rpWhere(r);if(d0==null)return;const N=rpN(r);let ok=true;
    change(()=>{let d=d0;for(const c of r.cs){if(setCityAt(d,[c.n,c.co,c.lat,c.lon],c.k)===false){ok=false;return}d+=c.k}T.routes=Object.assign({},T.routes);delete T.routes[r.id]},{text:'put the route plan '+r.n+' on the trip from '+fmtDay(d0,{day:'numeric',month:'short'})});
    if(!ok)return;UI.rp=null;UI.day=d0;render();toast(r.n+' · '+fmtSpan(d0,d0+N),true)},
  rpdel:()=>{const r=rpCur();if(!r)return;change(()=>{T.routes=Object.assign({},T.routes);delete T.routes[r.id]},{text:'deleted the route plan '+r.n});UI.rp=null;render();toast('Route plan deleted',true)}});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.rpn){const id=t.dataset.rpn,v=t.value.trim();if(v&&T.routes&&T.routes[id]&&v!==T.routes[id].n)rpEdit(r=>r.n=v,'renamed a route plan to '+v)}});
document.addEventListener('input',e=>{if(e.target.id==='rpq'){UI.rpQ=e.target.value;const r=rpCur(),o=$('#rpres');if(r&&o)o.innerHTML=rpResults(r)}});
document.addEventListener('keydown',e=>{if(e.target.id==='rpq'&&e.key==='Enter'){const b=$('#rpres [data-act=rpadd]');if(b){e.preventDefault();b.click()}}});
// drag the edge after a city: it gives or takes nights from the next city (or from the free days after the last)
document.addEventListener('pointerdown',e=>{const h=e.target.closest&&e.target.closest('[data-drag=rpnight]');if(!h)return;const r=rpCur();if(!r)return;
  e.preventDefault();e.stopPropagation();const bar=h.closest('.nbsegs'),phone=innerWidth<=820,i=+h.dataset.i,last=i===r.cs.length-1;
  const n=+getComputedStyle(h.closest('.nbar')).getPropertyValue('--n'),{blk,off}=rpWhere(r),room=blk?blk.n-off-rpN(r):0;
  const step=phone?(parseFloat(getComputedStyle(bar).getPropertyValue('--rh'))||32)+3:(bar.getBoundingClientRect().width+3)/n;
  const segs=[...bar.querySelectorAll('[data-rpseg]')],fr=bar.querySelector('[data-rpfree]'),k0=r.cs[i].k,k1=last?room:r.cs[i+1].k,a0=+h.style.getPropertyValue('--a');
  const p0=phone?e.clientY:e.clientX;let dk=0;h.classList.add('on');h.setPointerCapture&&h.setPointerCapture(e.pointerId);document.body.classList.add('dpdrag');
  const set=v=>{dk=v;segs[i].style.setProperty('--k',k0+v);const sm=segs[i].querySelector('small');if(sm)sm.textContent=rpNights(k0+v);h.style.setProperty('--a',a0+v);
    if(last){fr.style.setProperty('--k',Math.max(1,k1-v));fr.style.setProperty('--kf',clamp(k1-v,1,2));fr.classList.toggle('z',k1-v<=0);fr.querySelector('b').textContent=(phone?'Add a city · ':'')+rpNights(Math.max(0,k1-v))+' free'}
    else{segs[i+1].style.setProperty('--k',k1-v);const s2=segs[i+1].querySelector('small');if(s2)s2.textContent=rpNights(k1-v)}};
  const mv=ev=>{const v=clamp(Math.round(((phone?ev.clientY:ev.clientX)-p0)/step),1-k0,last?Math.max(0,k1):k1-1);if(v!==dk)set(v)};
  const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);h.classList.remove('on');document.body.classList.remove('dpdrag');window.JUSTDRAG=Date.now();
    if(!dk){render();return}UI.rpSel=i;rpEdit(x=>{x.cs[i].k=k0+dk;if(!last)x.cs[i+1].k=k1-dk},'changed the nights in a route plan')};
  addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up)},true);
// drag a route plan's card from No date yet onto a day: the plan goes on the trip from that day, as its start-day
// buttons do. The day must have room for the whole plan in the open days; if not, it says where the plan fits.
// (a mouse drags at once; a finger holds the card a moment first, so the tray still scrolls)
document.addEventListener('pointerdown',e=>{const card=e.target.closest&&e.target.closest('#itin .rplan[data-id]');if(!card||e.button>0)return;
  const r=rpList().find(x=>x.id===card.dataset.id);if(!r||!r.cs.length)return;const touch=e.pointerType==='touch',x0=e.clientX,y0=e.clientY,t0=Date.now();
  let G=null,hot=null,dead=false;const starts=rpStarts(r),N=rpN(r);
  const dayAt=(x,y)=>{const el=document.elementFromPoint(x,y),t=el&&el.closest('#itin [data-day],#itin [data-d]');return t&&!t.closest('.rplan')?{t,d:+(t.dataset.day||t.dataset.d)}:null};
  const begin=()=>{const b=card.getBoundingClientRect();G=card.cloneNode(true);G.classList.add('rpghost');G.style.width=b.width+'px';document.body.appendChild(G);card.classList.add('rplift');document.body.classList.add('dpdrag');navigator.vibrate&&navigator.vibrate(10)};
  const mv=ev=>{if(dead)return;const dx=ev.clientX-x0,dy=ev.clientY-y0;
    if(!G){if(touch&&Date.now()-t0<350){if(Math.hypot(dx,dy)>8)dead=true;return}if(Math.hypot(dx,dy)<6)return;begin()}
    ev.preventDefault();G.style.left=ev.clientX+'px';G.style.top=ev.clientY+'px';const h=dayAt(ev.clientX,ev.clientY);
    if(hot&&(!h||h.t!==hot.t))hot.t.classList.remove('rpdrop','rpno');hot=h;if(h)h.t.classList.add(starts.includes(h.d)?'rpdrop':'rpno')};
  const up=ev=>{removeEventListener('pointermove',mv,{capture:true});removeEventListener('pointerup',up,true);removeEventListener('pointercancel',up,true);
    if(!G)return;G.remove();card.classList.remove('rplift');document.body.classList.remove('dpdrag');if(hot)hot.t.classList.remove('rpdrop','rpno');window.JUSTDRAG=Date.now();
    const eat=c=>{c.stopPropagation();c.preventDefault()};addEventListener('click',eat,{capture:true,once:true});setTimeout(()=>removeEventListener('click',eat,true),400);
    if(ev.type==='pointercancel'||!hot)return;const d=hot.d;
    if(!starts.includes(d)){toast(starts.length?`${r.n} needs ${rpNights(N)} in the open days: it fits from ${fmtDay(starts[0],{weekday:'short',day:'numeric'})}${starts.length>1?' to '+fmtDay(starts[starts.length-1],{weekday:'short',day:'numeric'}):''}`:`${r.n} needs ${rpNights(N)} in a row and the open days have fewer`,true);return}
    const was=[UI.rp,UI.rpAt];UI.rp=r.id;UI.rpAt=d;ACT.rpput();if(UI.rp===r.id){UI.rp=was[0];UI.rpAt=was[1];render()}};
  addEventListener('pointermove',mv,{capture:true,passive:false});addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true)});
