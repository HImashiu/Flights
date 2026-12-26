// ---------- Day plan: a day and a night in a city, picked from ranked options, one row for each part of the day ----------
// The picks are a draft kept on this phone; nothing reaches the trip until "Put on" a day (the guide never adds by itself).
const DPS=[['am','Morning','09:30'],['lunch','Lunch','12:30'],['pm','Afternoon','14:30'],['dinner','Dinner','19:00'],['night','Night','21:00']];
const dpMin=t=>{const [a,b]=t.split(':').map(Number);return a*60+b};
const dpHM=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
// minutes from one place to the next, as gMove says them
const dpGo=(a,b)=>{const k=km(gLL(a),gLL(b));return k<1.4?Math.max(3,Math.round(k*14)):k<12?Math.round(k*3+6):Math.round(k/50*60+20)};
// what fits each part of the day
function dpFits(p,s){if(p.k==='hotel'||p.b||p.cl)return false;const w=p.w||'any',m=p.meal;
  if(p.k==='food')return s==='lunch'?(m?/lunch|any|breakfast/.test(m):w!=='eve'&&w!=='night'):s==='dinner'?(m?/dinner|any|late/.test(m):w==='eve'||w==='night'||w==='any'):false;
  if(s==='lunch'||s==='dinner')return false;
  if(s==='night')return p.k==='night'||w==='night'||(w==='eve'&&/view|walk|exp|gem/.test(p.k));
  if(p.k==='night')return false;
  return s==='am'?w==='am'||(w==='any'&&p.k!=='shop'):w==='pm'||w==='any'}
// the guides' ranked picks first, then the hand-picked places, then the wide sweep
function dpPool(c,s){const P=GD.places.filter(p=>p.c===c.id&&km(gLL(p),gLL(c))<40&&dpFits(p,s));let i=0,j=0;
  return P.map(p=>({p,q:p.rk!=null?p.rk-1+(p.k==='shop'?5:0):p.sw?20+j++:2+i++}))}
// the options for a part of the day, the best ones close to the place before first
function dpOpts(c,s,prev,used,wk=1.5,seen){return dpPool(c,s).filter(o=>!used.has(o.p.id)).map(o=>({p:o.p,v:o.q+(prev?km(gLL(prev),gLL(o.p))*wk:0)+(seen&&seen.has(o.p.id)?8:0)})).sort((a,b)=>a.v-b.v).map(o=>o.p)}
// the draft of each city, on this phone
let DP=null;const dpAll=()=>{if(!DP)try{DP=JSON.parse(localStorage.getItem('dplan')||'{}')}catch(e){DP={}}return DP};
const dpKeep=()=>{try{localStorage.setItem('dplan',JSON.stringify(DP))}catch(e){}};
// a whole day from one first stop: then the best of each part of the day close to the stop before
// (a plan of several keeps to its own part of the city, and takes what the plans before it took only when nothing else is near)
function dpGrow(c,first,seen){const s={},used=new Set();let prev=null;for(const [k] of DPS){const p=k==='am'&&first?first:dpOpts(c,k,prev,used,seen?2.5:1.5,seen)[0];s[k]=p?[p.id]:[];if(p){used.add(p.id);prev=p;if(seen)seen.add(p.id)}}return s}
// several plans for a city: each starts at another of the best morning places, at least 2.5 km from the others' (another part of
// the city); then the guide's ideal days
function dpGen(c){GD._dpg=GD._dpg||{};if(GD._dpg[c.id])return GD._dpg[c.id];const am=dpPool(c,'am').sort((a,b)=>a.q-b.q).map(o=>o.p),an=[];
  for(const p of am){if(km(gLL(p),gLL(c))<15&&an.every(a=>km(gLL(a),gLL(p))>2.5))an.push(p);if(an.length>=4)break}
  const seen=new Set();return GD._dpg[c.id]=an.map((a,i)=>({id:'@g'+i,n:a.n+' and around',s:dpGrow(c,a,seen)}))}
function dpPlans(c){return [...dpGen(c),...GD.days.filter(d=>d.c===c.id).map(d=>({id:d.id,n:d.n,t:d.t,s:dpFromDay(d)}))]}
const dpCopy=o=>{const s={from:o.id};for(const [k] of DPS)s[k]=(o.s[k]||[]).slice();return s};
function dpGet(c){const A=dpAll();let s=A[c.id];if(!s||!DPS.every(([k])=>Array.isArray(s[k]))){const o=dpPlans(c)[0];s=A[c.id]=o?dpCopy(o):{from:''};for(const [k] of DPS)s[k]=s[k]||[]}
  for(const [k] of DPS)s[k]=s[k].filter(id=>GD.P[id]);return s}
// an ideal day of the guide, sorted into the parts of the day by its own times
function dpFromDay(d){const s={from:d.id};for(const [k] of DPS)s[k]=[];for(const [t,id] of d.s){const p=GD.P[id];if(!p)continue;const h=dpMin(t)/60;
  s[p.k==='food'?(h<16?'lunch':'dinner'):h<12?'am':h<18.5?'pm':'night'].push(id)}return s}
// the stops in order, each with its time: a part of the day starts at its hour, or later when the stop before runs over
function dpStopsOf(s){const out=[];let end=null,prev=null;
  for(const [k,,t0] of DPS)for(const id of s[k]||[]){const p=GD.P[id];if(!p)continue;let t=dpMin(t0);if(end!=null)t=Math.max(t,end+dpGo(prev,p));t=Math.ceil(t/15)*15;
    out.push({k,p,t});end=t+Math.round((p.h||1)*60);prev=p}
  return out}
const dpStops=c=>dpStopsOf(dpGet(c));
const dpEnd=st=>{const l=st[st.length-1];return l?l.t+Math.round((l.p.h||1)*60):0};
// the draft as a day of the guide, so the map draws it and "Put on" places it like any ideal day
function dpDay(c){const st=dpStops(c),d={id:'@plan',c:c.id,t:'classic',n:c.n+' day plan',y:'',s:st.map(x=>[dpHM(x.t),x.p.id])};GD.D['@plan']=d;return d}
const dpOn=()=>!!(GD&&UI.xt==='plan'&&UI.xg&&GD.C[UI.xg]);
// what could take a stop's place: fits the same part of the day, the best close to both the stop before and the one after
function dpNear(c,k,prev,next,used){return dpPool(c,k).filter(o=>!used.has(o.p.id)).map(o=>({p:o.p,v:o.q+((prev?km(gLL(prev),gLL(o.p)):0)+(next?km(gLL(o.p),gLL(next)):0))*1.2})).sort((a,b)=>a.v-b.v).map(o=>o.p)}

// ---- the tab ----
// an option: tapped, it puts this place in the plan (in place of the one being swapped)
function dpCard(p,k,prev,r){const mv=prev&&prev!==p?gMove(gLL(prev),gLL(p)):null,meta=p.k==='food'?(p.cu||'Food'):p.k==='walk'?'Walk':GK[p.k][0];
  return `<button class="gcard gpl dpo" data-act="gopen" data-g="p:${p.id}" data-gh="p:${p.id}"><span class="gph">${gPh(p,250)}${p.rk?`<b class="grk">${p.rk}</b>`:''}<em class="xq" role="button" data-act="dppick" data-s="${k}" data-g="${p.id}"${r?` data-r="${r}"`:''} aria-label="${r?'Swap in':'Put in the plan'}">${ic(r?'swap':'plus',14,2.6)}${ic('check',13,3)}</em></span>
    <span class="gcb"><span class="gmeta"><i style="color:${GKC[p.k]}">${esc(meta)}</i>${p.km?`<span>${p.km} km</span>`:''}${p.h?`<span>${gHours(p.h)}</span>`:''}${dCardMeta(p)}</span><b>${esc(p.n)}</b>${mv?`<span class="garea">${mv[0]}${esc(mv[1])}</span>`:p.a?`<span class="garea">${ic('pin',12,2.2)}${esc(p.a)}</span>`:''}</span></button>`}
// a plan to start from: its photos, hours and stops, like an ideal day
function dpPlanCard(o,on,i){const st=dpStopsOf(o.s);if(!st.length)return '';
  return `<button class="gcard gday dpp${on?' on':''}" data-act="dpfrom" data-g="${o.id}">${gMos(st.map(x=>x.p))}<span class="gcb"><i class="gtag" style="background:${o.t?GTC[o.t]||'var(--ink)':'var(--ink)'}">${esc(o.t?GT[o.t]||o.t:'Plan '+(i+1))}</i><b>${esc(o.n)}</b>
    <span class="gtm">${dpHM(st[0].t)} – ${dpHM(dpEnd(st))}<small>${st.length} stops</small></span><span class="gst">${st.map(x=>esc(x.p.n)).join(' · ')}</span></span></button>`}
const DPN=Object.fromEntries(DPS.map(([k,n])=>[k,n]));
function dpPage(c){const s=dpGet(c),st=dpStops(c),t=gNearTrip(c);dpDay(c);let put='';
  if(t&&st.length){const s0=cityStarts()[t.id],n=Math.max(1,t.nights);put=`<div class="gput"><span>Put on</span>${Array.from({length:n},(_,i)=>`<button data-act="dpput" data-n="${s0+i}">${esc(fmtDay(s0+i,{weekday:'short',day:'numeric'}))}</button>`).join('')}</div>`}
  let walk=0;for(let i=1;i<st.length;i++)walk+=km(gLL(st[i-1].p),gLL(st[i].p));
  const plans=`<div class="dpst dpps">${dpPlans(c).map((o,i)=>dpPlanCard(o,s.from===o.id,i)).join('')}</div>`;
  const head=st.length?`<div class="gfoot dphd"><div class="gchip2"><span>${ic('clock',13,2.2)}${dpHM(st[0].t)} – ${dpHM(dpEnd(st))}</span><span>${st.length} stop${st.length>1?'s':''}</span><span>${walk<1?'All close by':Math.round(walk)+' km between the stops'}</span></div>${put}</div>`:'';
  const used=new Set(st.map(x=>x.p.id)),sw=UI.dpsw||'';
  const alts=(k,prev,next,r)=>{const L=dpNear(c,k,prev,next,used).slice(0,8);return L.length?`<li class="dpalt"><div class="dpst">${L.map(p=>dpCard(p,k,prev,r)).join('')}</div></li>`:`<li class="dpalt"><p class="k">Nothing else close by for the ${DPN[k].toLowerCase()}</p></li>`};
  const tl=st.map((x,i)=>{const mv=i?gMove(gLL(st[i-1].p),gLL(x.p)):null,p=x.p,on=sw===x.k+':'+p.id;
    return `${mv?`<li class="gmv">${mv[0]}${mv[1]}</li>`:''}<li class="gsp dpsp" data-act="gopen" data-g="p:${p.id}" data-gh="p:${p.id}"><span class="gt">${dpHM(x.t)}<small>${DPN[x.k]}</small></span><span class="gph">${gPh(p,250)}<b>${i+1}</b></span>
      <span class="gtx"><b>${esc(p.n)}</b><span>${esc(p.y||'')}</span><small>${esc(p.k==='food'?(p.cu||'Food'):GK[p.k][0])}${p.h?' · '+gHours(p.h):''}${p.p?' · '+gYen(p.p):''}</small></span>
      <span class="dpact"><button class="ghostb${on?' on':''}" data-act="dpsw" data-s="${x.k}" data-g="${p.id}" aria-expanded="${on}">${ic('swap',14,2.2)}Swap</button><button class="ib" data-act="dpdrop" data-s="${x.k}" data-g="${p.id}" aria-label="Take ${esc(p.n)} out of the plan" title="Take out">${ic('x',14,2.4)}</button></span></li>
      ${on?alts(x.k,st[i-1]&&st[i-1].p,st[i+1]&&st[i+1].p,p.id):''}`}).join('');
  // adding a stop to a part of the day
  const add=`<div class="xchips dpadd">${DPS.map(([k,n])=>`<button class="${sw===k+':'?'on':''}" data-act="dpsw" data-s="${k}" data-g="">${ic('plus',13,2.4)} ${n}</button>`).join('')}</div>`;
  const ak=sw.endsWith(':')?sw.slice(0,-1):'';let addAlts='';
  if(ak){const ord=DPS.map(([k])=>k),bef=st.filter(x=>ord.indexOf(x.k)<=ord.indexOf(ak)).pop(),aft=st.find(x=>ord.indexOf(x.k)>ord.indexOf(ak));addAlts=`<ol class="gtl">${alts(ak,bef&&bef.p,aft&&aft.p,'')}</ol>`}
  return plans+head+`<ol class="gtl dptl">${tl}</ol>`+add+addAlts}
// a walk opened: its stops in walking order
function dpWalk(p){if(!p.pts||!p.pts.length)return '';
  return `<ol class="gwk">${p.pts.map((x,i)=>`<li><b>${i+1}</b><span><em>${esc(x.n)}</em>${x.y?`<small>${esc(x.y)}</small>`:''}</span></li>`).join('')}</ol>`}
// a walk on the map: its path through the streets, else straight between its stops
function dpPath(p,scr,col){const ll=p.path&&p.path.length>1?p.path:(p.pts||[]).map(x=>x.ll);if(ll.length<2)return '';return gLine(ll.map(([a,b])=>scr(b,a)),col||GKC.walk,4)}

Object.assign(ACT,{
  // swap a stop for an option, or put an option in a part of the day
  dppick:t=>{const c=GD&&GD.C[UI.xg],p=GD&&GD.P[t.dataset.g];if(!c||!p)return;const s=dpGet(c),k=t.dataset.s,r=t.dataset.r;
    for(const [kk] of DPS)s[kk]=s[kk].filter(x=>x!==p.id);
    if(r&&s[k].includes(r))s[k]=s[k].map(x=>x===r?p.id:x);else s[k]=k==='lunch'||k==='dinner'?[p.id]:[...s[k],p.id].slice(-3);
    UI.dpsw='';dpKeep();renderExplore();drawMap()},
  dpdrop:t=>{const c=GD&&GD.C[UI.xg];if(!c)return;const s=dpGet(c),k=t.dataset.s;s[k]=s[k].filter(x=>x!==t.dataset.g);UI.dpsw='';dpKeep();renderExplore();drawMap()},
  dpsw:t=>{const v=t.dataset.s+':'+(t.dataset.g||'');UI.dpsw=UI.dpsw===v?'':v;renderExplore();drawMap()},
  dpfrom:t=>{const c=GD&&GD.C[UI.xg];if(!c)return;const o=dpPlans(c).find(o=>o.id===t.dataset.g);if(!o)return;dpAll()[c.id]=dpCopy(o);UI.dpsw='';dpKeep();renderExplore();drawMap();gFit()},
  dpput:t=>{const c=GD&&GD.C[UI.xg];if(!c)return;gPut(dpDay(c),+t.dataset.n)}});
