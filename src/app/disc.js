// ---------- Discovery: every place reaches each of us, looks its best, says what it costs and who loves it ----------
// Guide places (data/guide.json) are joined to the Explore records (data/explore.json, tools/discover.py) for the signals:
// cov cover photo, loc local interest, tr trend, lens kinds, arch_by architect, p/pcur/ptier price, yt videos.
let XJ=null;
function gX(p){if(!EXD||!GD||!p)return null;if(!XJ){XJ={};const L=Object.values(EXD.countries).flat(),byT=new Map(L.map(x=>[x.t.toLowerCase(),x]));
    for(const q of GD.places){let x=(q.wt&&byT.get(q.wt.toLowerCase()))||byT.get(q.n.toLowerCase());
      // only a sight is the landmark next to it: a restaurant, bar, shop or walk would borrow the wrong photo
      if(!x&&!/hotel|food|night|shop|walk/.test(q.k)){let bd=.3;for(const y of L){if(Math.abs(y.lat-q.ll[0])>.01)continue;const d=km(gLL(q),y);if(d<bd){bd=d;x=y}}}if(x)XJ[q.id]=x}}
  return XJ[p.id]||null}
const LENS={arch:'Architecture',view:'Views',night:'Night',market:'Markets',odd:'Odd and fun'};
// a local favourite: in the top quarter of its own country for local interest (Japanese pages run far higher than Chinese ones)
let LOCQ=null;function locQ(){if(LOCQ||!EXD)return LOCQ||{};LOCQ={};for(const [c,L] of Object.entries(EXD.countries)){const v=L.map(x=>x.loc).filter(x=>x!=null).sort((a,b)=>a-b);LOCQ[c]=v.length?v[Math.floor(v.length*.75)]:1e9;for(const x of L)x._c=c}return LOCQ}
const dLoc=x=>!!x&&x.loc!=null&&x.loc>=(locQ()[x._c]||1e9)&&x.loc>=1.2;
const dRise=x=>!!x&&x.tr!=null&&x.tr>=1.1;
// a price that was checked on a page, in the place's own money; the guide's ¥ levels stay when there is none
// (the guide's own checked price comes first: it is for this very place, with its source and a note; then Explore's)
function dPrice(p){if(p&&p.pr!=null)return {v:p.pr,cur:p.pc||'CNY',src:p.ps,note:p.pn,meal:p.k==='food',night:p.k==='hotel',inc:!!p.pinc};const x=gX(p);if(!x||x.p==null)return null;return {v:x.p,cur:x.pcur||((GD.C[p.c]||{}).co==='Japan'?'JPY':'CNY')}}
const CURS={CNY:'¥',JPY:'¥',HKD:'HK$',MOP:'MOP '};
// when a guide price was read: the editors' date, else the December 2026 sweep
const dSeen=p=>{const d=p&&p.pseen&&new Date(p.pseen);return d&&!isNaN(d)?d.toLocaleDateString('en-GB',{month:'short',year:'numeric'}):'Dec 2026'};
const dPriceTxt=q=>q.v===0?'Free':(CURS[q.cur]||q.cur+' ')+fmtN(q.v)+(q.meal?' a person':q.night?' a night':'');
// the photo the group picked, else the guide's own; places without one borrow Explore's best cover
const dImg=p=>(T.covers&&T.covers[p.id])||p.img||((gX(p)||{}).cov)||'';

// ---- who has seen what: kept on this phone, per person ----
const SEENK=()=>'xseen-'+ME;let SEEN_P=null;
function pSeen(){if(!SEEN_P||SEEN_P.me!==ME){try{SEEN_P={me:ME,s:new Set(JSON.parse(localStorage.getItem(SEENK())||'[]'))}}catch(e){SEEN_P={me:ME,s:new Set()}}}return SEEN_P.s}
function markSeen(ids){const s=pSeen();let n=0;for(const id of ids)if(!s.has(id)){s.add(id);n++}if(n)try{localStorage.setItem(SEENK(),JSON.stringify([...s]))}catch(e){}}
const SEEN_IO=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(es=>{const ids=[];for(const e of es)if(e.isIntersecting&&e.intersectionRatio>.6){ids.push(e.target.dataset.g.slice(2));SEEN_IO.unobserve(e.target)}
  if(ids.length)setTimeout(()=>markSeen(ids),1200)},{threshold:[.6]}):null;
function watchSeen(){if(!SEEN_IO)return;$$('#xview .gpl[data-g]').forEach(c=>{if(!pSeen().has(c.dataset.g.slice(2)))SEEN_IO.observe(c)})}

// ---- second look: what one of us saved reaches the other two until they say yes or no ----
const dSavedBy=p=>T.items.filter(i=>i.gp===p.id);
function dAsk(p){const its=dSavedBy(p).filter(i=>i.by&&i.by!==ME);if(!its.length)return null;const i=its[0];
  const said=(i.votes||[]).includes(ME)?'yes':(i.nay||[]).includes(ME)?'no':'';return {i,by:i.by,said}}

// ---- taste: what each of us saved, liked or passed on teaches the "for you" order ----
function dFeat(p){const x=gX(p),f=['k:'+p.k];if(x){for(const l of x.lens||[])if(LENS[l])f.push('l:'+l);if(dLoc(x))f.push('loc');if(x.ptier!=null)f.push('t:'+x.ptier);if(dRise(x))f.push('rise')}if(p.p)f.push('t:'+p.p);return f}
let TASTE=null;
function dTaste(){const sig=ME+'|'+T.items.length+'|'+(T.fu&&T.fu.items||'')+'|'+T.updated;if(TASTE&&TASTE.sig===sig)return TASTE;const pos={},neg={};let np=0;
  if(GD)for(const i of T.items){if(!i.gp||!GD.P[i.gp])continue;const yes=i.by===ME||(i.votes||[]).includes(ME),no=(i.nay||[]).includes(ME);if(!yes&&!no)continue;if(yes)np++;
    for(const f of dFeat(GD.P[i.gp]))(yes?pos:neg)[f]=((yes?pos:neg)[f]||0)+1}
  TASTE={sig,pos,neg,np};return TASTE}
const FEATN={loc:'loved by locals',rise:'rising'};
function dFit(p){const t=dTaste();if(t.np<3)return null;let s=0;const why=[];
  for(const f of dFeat(p)){const w=Math.log(((t.pos[f]||0)+.5)/((t.neg[f]||0)+.5));s+=w;if((t.pos[f]||0)>=2&&w>.6)why.push(FEATN[f]||(f[0]==='l'?LENS[f.slice(2)].toLowerCase():f[0]==='k'?(GK[f.slice(2)]||[f])[0].toLowerCase():''))}
  return {s,why:why.filter(Boolean).slice(0,2)}}

// ---- crowds and closures: rules, not live data, and said so ----
function dCrowd(p){const x=gX(p),co=(GD.C[p.c]||{}).co,out=[];
  if(/forbidden city|palace museum|national museum|mausoleum/i.test(p.n)||(p.k==='museum'&&co==='China'))out.push('Closed Mondays');else if(p.k==='museum')out.push('Often closed one weekday');
  const big=x&&x.v>40000;if(big&&/sight|temple|museum|view/.test(p.k))out.push(co==='China'?'Busiest 10–15, summer holidays from 10 Jul':'Busiest 10–15');
  if(p.k==='view'||(x&&(x.lens||[]).includes('night')))out.push('Best near sunset, about 19:30');
  return out}

// ---- the city page ----
// what we have saved of each kind in this city next to what the guide has
function dMissing(c,L){if(!GD)return '';const all=L.places.concat(L.eat),saved=all.filter(gIn).length;
  const kinds=Object.keys(GK).filter(k=>k!=='hotel').map(k=>[k,GK[k][0],all.filter(p=>p.k===k)]).filter(([,,a])=>a.length>=2);
  const arch=L.places.filter(p=>((gX(p)||{}).lens||[]).includes('arch'));if(arch.length>=2)kinds.push(['L:arch','Architecture',arch]);
  const rows=kinds.map(([k,n,a])=>[k,n,a.length,a.filter(gIn).length]).sort((a,b)=>a[3]/a[2]-b[3]/b[2]);
  if(!rows.length)return '';
  return `<div class="gmiss"><span class="gmh">${saved?`Saved ${saved} of ${all.length}`:'Nothing saved here yet'}</span>${rows.slice(0,6).map(([k,n,t,s])=>`<button class="${s?'':'none'}" data-act="gmiss" data-k="${k}">${esc(n)}<small>${s} of ${t}</small></button>`).join('')}</div>`}
// the order of the Places tab: what one of us saved and the others haven't answered, then the rest mixed so lesser-known places are never buried
function dOrder(list){const seen=pSeen(),ask=[],known=[],tail=[];
  for(const p of list){const a=dAsk(p);if(a&&!a.said){ask.push(p);continue}const x=gX(p);(p.k==='gem'||dLoc(x)||((x&&x.lens)||[]).some(l=>l==='odd'||l==='arch')?tail:known).push(p)}
  const mix=[];while(known.length||tail.length){mix.push(...known.splice(0,2));if(tail.length)mix.push(tail.shift())}
  return [...ask,...mix.filter(p=>!seen.has(p.id)),...mix.filter(p=>seen.has(p.id))]}
// extra filters on top of the kinds: new for me, second look, local favourites, the lenses, and my fit
function dChips(list){const out=[],seen=pSeen();const nNew=list.filter(p=>!seen.has(p.id)).length,nAsk=list.filter(p=>{const a=dAsk(p);return a&&!a.said}).length;
  if(nAsk)out.push(['ask','Second look · '+nAsk]);if(nNew&&nNew<list.length)out.push(['new','New for you · '+nNew]);
  if(dTaste().np>=3)out.push(['fit','For you']);if(list.filter(p=>dLoc(gX(p))).length>=2)out.push(['loc','Locals love it']);
  for(const l of Object.keys(LENS))if(list.filter(p=>((gX(p)||{}).lens||[]).includes(l)).length>=2)out.push(['L:'+l,LENS[l]]);return out}
function dFilter(F,list){if(F==='new'){const s=pSeen();return list.filter(p=>!s.has(p.id))}if(F==='ask')return list.filter(p=>{const a=dAsk(p);return a&&!a.said});
  if(F==='loc')return list.filter(p=>dLoc(gX(p)));if(F==='fit')return list.map(p=>[p,(dFit(p)||{s:-9}).s]).filter(([,s])=>s>0).sort((a,b)=>b[1]-a[1]).map(([p])=>p);
  if(F.startsWith('L:'))return list.filter(p=>((gX(p)||{}).lens||[]).includes(F.slice(2)));return null}

// ---- a place card: price, who loves it, what kind, who saved it ----
function dCardMeta(p){if(p&&p.cl)return `<span class="shut">Closed in July</span>`;const q=dPrice(p);return q?`<span class="gpr">${dPriceTxt(q)}</span>`:(p.p?`<span>${gYen(p.p)}</span>`:'')}
function dCardTags(p){const x=gX(p),a=dAsk(p),f=dFit(p),t=[];
  if(a&&!a.said)t.push(`<span class="who">${av(a.by,16)}Saved by ${esc(pname(a.by))}</span>`);
  if(dLoc(x))t.push('<span class="gem">Locals love it</span>');if(dRise(x))t.push('<span>Rising</span>');
  if(x&&(x.lens||[]).includes('arch')&&p.k!=='museum')t.push('<span>Architecture</span>');if(x&&x.yt&&x.yt.length)t.push(`<span>${ic('play',11,2.4)} Video</span>`);
  if(f&&f.s>1&&f.why.length)t.push(`<span class="fit">For you · ${esc(f.why.join(', '))}</span>`);
  if(!pSeen().has(p.id)&&!t.length)t.push('<span class="new">New</span>');
  return t.length?`<span class="xtags">${t.slice(0,3).join('')}</span>`:''}

// the entry price as one chip beside the place's other details, with what it is in our money
function dPriceChip(p){const q=dPrice(p);if(q&&q.inc)return `<span class="xpr">${ic('ticket',12,2.2)} In its park's ticket, ${dPriceTxt(q)}</span>`;if(q)return `<span class="xpr">${q.v===0?'Free entry':`${ic(q.meal?'food':q.night?'home':'ticket',12,2.2)} ${dPriceTxt(q)} · ${fmtN(toCOP(q.v,q.cur))} ${esc(T.currency||'COP')}`}</span>`;return p.p?`<span class="xpr">${gYen(p.p)}</span>`:''}
// ---- a place opened: price with what it is in our money, the signals spelled out, crowds, videos, the group's answer ----
function dDetail(p){const x=gX(p),q=dPrice(p),a=dAsk(p),cr=dCrowd(p),tags=[];
  if(dLoc(x))tags.push(`<span class="gem">Locals love it · read ${x.loc>=10?Math.round(x.loc):x.loc.toFixed(1)}× more in ${(GD.C[p.c]||{}).co==='Japan'?'Japanese':'Chinese'} than English</span>`);
  if(dRise(x))tags.push(`<span>Rising · ${Math.round((x.tr-1)*100)}% more readers than a year ago</span>`);
  if(p&&p.tr)tags.push(`<span>Popular online · ${esc(String(p.tr).replace(/\s*https?:\/\/\S+/g,'').replace(/[.;,\s]+$/,''))}</span>`);
  if(x&&x.arch_by)tags.push(`<span>${ic('home',12,2.2)} By ${esc(x.arch_by)}</span>`);
  for(const l of (x&&x.lens)||[])if(LENS[l]&&l!=='arch')tags.push(`<span>${esc(LENS[l])}</span>`);
  const crowd=cr.length?`<div class="gcrowd">${ic('users',13,2.2)}<span>${cr.map(esc).join(' · ')}</span><small>estimate</small></div>`:'';
  const ask=a?`<div class="gask">${av(a.by,24)}<span><b>${esc(pname(a.by))} saved this</b><small>${a.said==='yes'?'You said yes':a.said==='no'?'You passed':'Are you in?'}</small></span>
    <button class="${a.said==='yes'?'pri':'sec'}" data-act="dyes" data-id="${a.i.id}">${ic('check',13,2.6)} I'm in</button><button class="${a.said==='no'?'pri':'sec'}" data-act="dno" data-id="${a.i.id}">Not for me</button></div>`:'';
  const vids=x&&x.yt&&x.yt.length?`<div class="sl">Videos</div><div class="gvid">${x.yt.slice(0,3).map(id=>`<button data-act="dvid" data-v="${esc(id)}" aria-label="Play video"><img src="https://i.ytimg.com/vi/${esc(id)}/mqdefault.jpg" alt="" loading="lazy">${ic('play',18,2.4)}</button>`).join('')}</div>`:'';
  // where the price comes from: its note (season, which ticket) and the page it was read on
  const src=q&&q.src?`<div class="gsrc">${q.note?`<span>${esc(q.note)}</span>`:''}<a href="${esc(q.src)}" target="_blank" rel="noopener">Price from ${esc(q.src.replace(/^https?:\/\/(www\.)?/,'').split('/')[0])} · checked ${esc(dSeen(p))}</a></div>`:'';
  // a place that sells out says how far ahead to book, and where
  const book=p&&p.bkn?`<div class="gsrc"><b>${ic('ticket',13,2.4)} Book ahead</b><span>${esc(String(p.bkn).replace(/\s*\(?https?:\/\/\S+\)?/g,'').trim())}</span>${(String(p.bkn).match(/https?:\/\/[^\s)]+/)||[])[0]?`<a href="${esc(String(p.bkn).match(/https?:\/\/[^\s)]+/)[0])}" target="_blank" rel="noopener">Official page</a>`:''}</div>`:'';
  // a place closed while we are there says so first, with the page that says so
  const shut=p&&p.cl?`<div class="gsrc shut"><b>${ic('info',13,2.4)} ${esc(p.cl)}</b>${p.cs?`<a href="${esc(p.cs)}" target="_blank" rel="noopener">${esc(p.cs.replace(/^https?:\/\/(www\.)?/,'').split('/')[0])}</a>`:''}</div>`:'';
  return `${shut}${book}${src}${tags.length?`<div class="xtags">${tags.join('')}</div>`:''}${crowd}${ask}${vids}`}
// gallery order: summer photos first, so a July visit is judged by a July photo; the group's cover first of all
function dGal(ph){return ph.map((g,i)=>[g,i]).sort((a,b)=>(b[0].jul?1:0)-(a[0].jul?1:0)||a[1]-b[1]).map(([g])=>g)}

Object.assign(ACT,{
  gmiss:t=>{const k=t.dataset.k;UI.xt='places';UI.xk=k;if(GK[k]&&['food'].includes(k))UI.xt='eat';renderExplore();$('#xview .xsc').scrollTop=$('#xview .ggrid')?Math.max(0,$('#xview .ggrid').offsetTop-120):0;drawMap()},
  dyes:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i)return;const on=(i.votes||[]).includes(ME);change(()=>{i.nay=(i.nay||[]).filter(v=>v!==ME);i.votes=(i.votes||[]).filter(v=>v!==ME);if(!on)i.votes.push(ME)},{text:(on?'took back a yes for ':'is in for ')+i.title,ref:i.id})},
  dno:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i)return;const on=(i.nay||[]).includes(ME);change(()=>{i.votes=(i.votes||[]).filter(v=>v!==ME);i.nay=(i.nay||[]).filter(v=>v!==ME);if(!on)i.nay.push(ME)},{text:(on?'took back a pass on ':'passed on ')+i.title,ref:i.id})},
  dcover:t=>{const id=t.dataset.g,u=t.dataset.u;change(()=>{T.covers=Object.assign({},T.covers||{});if(T.covers[id]===u)delete T.covers[id];else T.covers[id]=u},{text:'picked a cover photo'});toast('Cover photo changed for everyone',true)},
  dvid:t=>{const id=t.dataset.v;if(!/^[\w-]{6,20}$/.test(id))return;t.outerHTML=`<iframe class="gvf" src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1" title="Video" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`}});
// what the Places page depends on besides the trip shape: the signals, who I am, saves and answers, covers
function dSig(){return (EXD?1:0)+'|'+ME+'|'+T.items.filter(i=>i.gp).map(i=>i.gp+':'+(i.votes||[]).join('')+(i.nay||[]).join('')).join(',')+'|'+JSON.stringify(T.covers||{})}
