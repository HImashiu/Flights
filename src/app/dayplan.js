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
function dpOpts(c,s,prev,used){return dpPool(c,s).filter(o=>!used.has(o.p.id)).map(o=>({p:o.p,v:o.q+(prev?km(gLL(prev),gLL(o.p))*1.5:0)})).sort((a,b)=>a.v-b.v).map(o=>o.p)}
// the draft of each city, on this phone
let DP=null;const dpAll=()=>{if(!DP)try{DP=JSON.parse(localStorage.getItem('dplan')||'{}')}catch(e){DP={}}return DP};
const dpKeep=()=>{try{localStorage.setItem('dplan',JSON.stringify(DP))}catch(e){}};
// a first draft: the best of each part of the day, each close to the one before
function dpTop(c){const s={},used=new Set();let prev=null;for(const [k] of DPS){const p=dpOpts(c,k,prev,used)[0];s[k]=p?[p.id]:[];if(p){used.add(p.id);prev=p}}s.from='top';return s}
function dpGet(c){const A=dpAll();let s=A[c.id];if(!s||!DPS.every(([k])=>Array.isArray(s[k])))s=A[c.id]=dpTop(c);for(const [k] of DPS)s[k]=s[k].filter(id=>GD.P[id]);return s}
// an ideal day of the guide, sorted into the parts of the day by its own times
function dpFromDay(d){const s={from:d.id};for(const [k] of DPS)s[k]=[];for(const [t,id] of d.s){const p=GD.P[id];if(!p)continue;const h=dpMin(t)/60;
  s[p.k==='food'?(h<16?'lunch':'dinner'):h<12?'am':h<18.5?'pm':'night'].push(id)}return s}
// the stops in order, each with its time: a part of the day starts at its hour, or later when the stop before runs over
function dpStops(c){const s=dpGet(c),out=[];let end=null,prev=null;
  for(const [k,,t0] of DPS)for(const id of s[k]){const p=GD.P[id];let t=dpMin(t0);if(end!=null)t=Math.max(t,end+dpGo(prev,p));t=Math.ceil(t/15)*15;
    out.push({k,p,t});end=t+Math.round((p.h||1)*60);prev=p}
  return out}
// the draft as a day of the guide, so the map draws it and "Put on" places it like any ideal day
function dpDay(c){const st=dpStops(c),d={id:'@plan',c:c.id,t:'classic',n:c.n+' day plan',y:'',s:st.map(x=>[dpHM(x.t),x.p.id])};GD.D['@plan']=d;return d}
const dpOn=()=>!!(GD&&UI.xt==='plan'&&UI.xg&&GD.C[UI.xg]);

// ---- the tab ----
function dpCard(p,k,on,prev){const mv=prev&&prev!==p?gMove(gLL(prev),gLL(p)):null,meta=p.k==='food'?(p.cu||'Food'):p.k==='walk'?'Walk':GK[p.k][0];
  return `<button class="gcard gpl dpo${on?' on':''}" data-act="gopen" data-g="p:${p.id}" data-gh="p:${p.id}"><span class="gph">${gPh(p,250)}${p.rk?`<b class="grk">${p.rk}</b>`:''}<em class="xq${on?' on':''}" role="button" data-act="dppick" data-s="${k}" data-g="${p.id}" aria-label="${on?'Take out of the plan':'Put in the plan'}">${ic('plus',14,2.8)}${ic('check',13,3)}</em></span>
    <span class="gcb"><span class="gmeta"><i style="color:${GKC[p.k]}">${esc(meta)}</i>${p.km?`<span>${p.km} km</span>`:''}${p.h?`<span>${gHours(p.h)}</span>`:''}${dCardMeta(p)}</span><b>${esc(p.n)}</b>${mv?`<span class="garea">${mv[0]}${esc(mv[1])}</span>`:p.a?`<span class="garea">${ic('pin',12,2.2)}${esc(p.a)}</span>`:''}</span></button>`}
function dpPage(c){const s=dpGet(c),st=dpStops(c),d=dpDay(c),t=gNearTrip(c);let put='';
  if(t&&st.length){const s0=cityStarts()[t.id],n=Math.max(1,t.nights);put=`<div class="gput"><span>Put on</span>${Array.from({length:n},(_,i)=>`<button data-act="dpput" data-n="${s0+i}">${esc(fmtDay(s0+i,{weekday:'short',day:'numeric'}))}</button>`).join('')}</div>`}
  let walk=0;for(let i=1;i<st.length;i++)walk+=km(gLL(st[i-1].p),gLL(st[i].p));
  const last=st[st.length-1],days=GD.days.filter(x=>x.c===c.id);
  const from=`<div class="xchips dpfrom"><button class="${s.from==='top'?'on':''}" data-act="dpfrom" data-g="top">Top picks</button>${days.map(x=>`<button class="${s.from===x.id?'on':''}" data-act="dpfrom" data-g="${x.id}">${esc(x.n)}</button>`).join('')}</div>`;
  const head=st.length?`<div class="gfoot dphd"><div class="gchip2"><span>${ic('clock',13,2.2)}${dpHM(st[0].t)} – ${dpHM(last.t+Math.round((last.p.h||1)*60))}</span><span>${st.length} stop${st.length>1?'s':''}</span><span>${walk<1?'All close by':Math.round(walk)+' km between the stops'}</span></div>${put}</div>`:'';
  const used=new Set(st.map(x=>x.p.id));let prev=null;
  const rows=DPS.map(([k,n,t0])=>{const mine=s[k].map(id=>GD.P[id]),first=st.find(x=>x.k===k),before=prev;
    const opts=dpOpts(c,k,mine[mine.length-1]||before,used).slice(0,10);if(mine.length)prev=mine[mine.length-1];
    if(!mine.length&&!opts.length)return '';
    return `<section class="dpr"><div class="dprh"><b>${n}</b><span>${first?dpHM(first.t):t0}</span></div><div class="dpst">${mine.map(p=>dpCard(p,k,1,before)).join('')}${opts.map(p=>dpCard(p,k,0,mine[mine.length-1]||before)).join('')}</div></section>`}).join('');
  return from+head+rows}
// a walk opened: its stops in walking order
function dpWalk(p){if(!p.pts||!p.pts.length)return '';
  return `<ol class="gwk">${p.pts.map((x,i)=>`<li><b>${i+1}</b><span><em>${esc(x.n)}</em>${x.y?`<small>${esc(x.y)}</small>`:''}</span></li>`).join('')}</ol>`}
// a walk on the map: its path through the streets, else straight between its stops
function dpPath(p,scr,col){const ll=p.path&&p.path.length>1?p.path:(p.pts||[]).map(x=>x.ll);if(ll.length<2)return '';return gLine(ll.map(([a,b])=>scr(b,a)),col||GKC.walk,4)}

Object.assign(ACT,{
  dppick:t=>{const c=GD&&GD.C[UI.xg],p=GD&&GD.P[t.dataset.g];if(!c||!p)return;const s=dpGet(c),k=t.dataset.s,L=s[k];
    if(L.includes(p.id))s[k]=L.filter(x=>x!==p.id);else{for(const [kk] of DPS)s[kk]=s[kk].filter(x=>x!==p.id);s[k]=k==='lunch'||k==='dinner'?[p.id]:[...L,p.id].slice(-3)}
    s.from='';dpKeep();renderExplore();drawMap()},
  dpfrom:t=>{const c=GD&&GD.C[UI.xg];if(!c)return;const g=t.dataset.g,d=GD.D[g];dpAll()[c.id]=g==='top'?dpTop(c):d?dpFromDay(d):dpTop(c);dpKeep();renderExplore();drawMap();gFit()},
  dpput:t=>{const c=GD&&GD.C[UI.xg];if(!c)return;gPut(dpDay(c),+t.dataset.n)}});
