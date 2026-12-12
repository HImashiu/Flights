// ---------- Explore: the best-known places of each trip country as a wall of photos, most read about first ----------
// data/explore.json comes from tools/explore.py (Wikipedia: lead photo, more photos, coordinates, page views of the last 60 days)
let EXD=null;
// fetched the first time Explore opens (it is the biggest data file)
function exLoad(){fetch('data/explore.json?v='+DATAV).then(r=>r.json()).then(d=>{EXD=d;if(UI.view==='explore')renderExplore()}).catch(()=>{exLoad.on=0})}
const XK={temple:'Temples',nature:'Nature',city:'City',museum:'Museums',food:'Food',modern:'Modern'};
function exCountries(){if(!EXD)return [];const inTrip=[...new Set(T.cities.filter(c=>!c.travel).map(c=>c.country))];return ['China','Japan'].filter(c=>EXD.countries[c]&&(inTrip.includes(c)||!inTrip.length))}
// the trip city this place is close to (within 60 km), and the closest one at all
function exNear(p,max=60){let best=null,bd=1e9;for(const c of T.cities){if(c.travel||c.lat==null)continue;const d=km(c,p);if(d<bd){bd=d;best=c}}return bd<=max?best:null}
const exIn=p=>T.items.some(i=>i.xp===p.t||(i.title||'').toLowerCase()===p.t.toLowerCase());
const exName=t=>t.replace(/ \(.*\)$/,'');
function exList(){const C=UI.xc,F=UI.xf||'all';return (EXD.countries[C]||[]).map((p,i)=>({...p,rank:i+1,near:exNear(p)})).filter(p=>F==='all'||(F==='near'?p.near:p.k===F))}
// Pinterest order: each card goes to the column that is shortest so far, so the ranking reads left to right, top to bottom
function exCols(cards,list){const w=($('#xview')||{}).clientWidth||innerWidth,n=w<=820?2:w<1280?4:5,H=Array(n).fill(0),C=Array.from({length:n},()=>[]);
  cards.forEach((h,i)=>{const p=list[i];let k=0;for(let j=1;j<n;j++)if(H[j]<H[k]-1)k=j;C[k].push(h);H[k]+=p.h/p.w+.28});
  return C.map(c=>`<div class="xcol">${c.join('')}</div>`).join('')}
function renderExplore(){const el=$('#xview');if(!el)return;if(UI.view!=='explore'){document.body.classList.remove('xopen');if(el.innerHTML){el.innerHTML='';el.classList.add('hide')}return}el.classList.remove('hide');
  if(!EXD){if(!exLoad.on){exLoad.on=1;exLoad()}el.innerHTML=`<div class="xhd"><h2>Explore</h2></div><div class="xwait">${ic('globe',22)}<b>Getting the photos…</b></div>`;return}
  const cs=exCountries();if(!cs.includes(UI.xc))UI.xc=cs[0]||'China';const C=UI.xc,F=UI.xf||'all';
  const all=EXD.countries[C]||[],list=exList();
  const kinds=Object.keys(XK).filter(k=>all.some(p=>p.k===k));const nNear=all.filter(p=>exNear(p)).length;
  const sk=window.__xsk===C+F?el.querySelector('.xwall')&&el.scrollTop:0;
  el.innerHTML=`<div class="xhd"><h2>Explore</h2><div class="segs xseg">${cs.map(c=>`<button class="${c===C?'on':''}" data-act="xc" data-k="${c}">${c}<small>${EXD.countries[c].length}</small></button>`).join('')}</div></div>
  <div class="xchips">${[['all','All'],...(nNear?[['near','Near your stops']]:[]),...kinds.map(k=>[k,XK[k]])].map(([k,n])=>`<button class="${F===k?'on':''}" data-act="xf" data-k="${k}">${n}</button>`).join('')}</div>
  <div class="xwall">${exCols(list.map(p=>{const n=p.near,st=n?cityStarts()[n.id]:0,inT=exIn(p);
    return `<button class="xcard" data-act="xopen" data-t="${esc(p.t)}" style="--ar:${p.w}/${p.h}"><span class="xph"><img src="${esc(p.img)}" alt="" loading="lazy" decoding="async" onerror="exRetry(this)">${p.rank<=10&&F==='all'?`<em class="xrk">#${p.rank}</em>`:''}${inT?`<em class="xin">${ic('check',12,3)}</em>`:''}</span>
      <span class="xcap"><b>${esc(exName(p.t))}</b><small>${n?`<i style="background:${n.color}"></i>Near ${esc(n.name.split(' · ')[0])} · Day ${st}`:esc(p.r)}</small></span></button>`}),list)}</div>
  <div class="xsrc">Photos and text from Wikipedia and Wikimedia Commons · ranked by how many people read about each place</div>
  ${UI.xo?exDetail():''}`;document.body.classList.toggle('xopen',!!UI.xo);
  if(sk)el.scrollTop=sk;window.__xsk=C+F}
function exDetail(){const p=(EXD.countries[UI.xc]||[]).find(x=>x.t===UI.xo);if(!p)return '';const n=exNear(p),far=exNear(p,400),inT=exIn(p),rank=(EXD.countries[UI.xc]||[]).indexOf(p)+1;
  const ph=[{u:p.img,w:p.w,h:p.h,by:''},...(p.g||[])];
  return `<div class="xscrim" data-act="xclose"></div><div class="xdet" role="dialog" aria-label="${esc(exName(p.t))}">
    <button class="ib xx" data-act="xclose" aria-label="Close">${ic('x',16)}</button>
    <div class="xgal">${ph.map((g,i)=>`<figure style="--ar:${g.w}/${g.h}"><img src="${esc(g.u)}" alt="" ${i?'loading="lazy"':''} decoding="async">${g.by?`<figcaption>${esc(g.by)}</figcaption>`:''}</figure>`).join('')}</div>
    ${ph.length>1?`<div class="xdots">${ph.map((_,i)=>`<i class="${i?'':'on'}"></i>`).join('')}</div>`:''}
    <div class="xbody"><div class="xtt"><h3>${esc(exName(p.t))}</h3><span class="xrank">#${rank} in ${esc(UI.xc)}</span></div>
      ${p.d?`<p>${esc(p.d.charAt(0).toUpperCase()+p.d.slice(1))}</p>`:''}
      <div class="xtags"><span>${esc(XK[p.k]||'Place')}</span><span>${n?`<i style="background:${n.color}"></i>Near ${esc(n.name.split(' · ')[0])} · Day ${cityStarts()[n.id]}`:esc(p.r)}</span></div>
      <div class="xbtns">${inT?`<span class="xdone">${ic('check',14,2.6)} In the trip</span>`:`<button class="pri" data-act="xadd" data-t="${esc(p.t)}">${ic('plus',14,2.6)} ${n?'Add to '+esc(n.name.split(' · ')[0]):far?'Add near '+esc(far.name.split(' · ')[0]):'Add as an idea'}</button>`}
        <button class="sec" data-act="xmap" data-t="${esc(p.t)}">${ic('pin',14)} Map</button><a class="sec" href="${esc(p.url)}" target="_blank" rel="noopener">Wikipedia</a></div></div></div>`}
// a photo that failed (busy image server) is asked for once more a moment later
function exRetry(im){if(im.dataset.r)return;im.dataset.r=1;setTimeout(()=>{im.src=im.src+(im.src.includes('?')?'&':'?')+'r=1'},1200+Math.random()*1500)}
function exFind(t){return (EXD.countries[UI.xc]||[]).find(x=>x.t===t)}
Object.assign(ACT,{
  explore:()=>{UI.view='explore';UI.xo=null;render()},
  xc:t=>{UI.xc=t.dataset.k;UI.xo=null;renderExplore();$('#xview').scrollTop=0;if(typeof slideInds==='function')requestAnimationFrame(slideInds)},
  xf:t=>{UI.xf=t.dataset.k;renderExplore();$('#xview').scrollTop=0},
  xopen:t=>{UI.xo=t.dataset.t;renderExplore()},
  xclose:()=>{UI.xo=null;renderExplore()},
  xadd:t=>{const p=exFind(t.dataset.t);if(!p)return;const c=exNear(p)||exNear(p,400);
    const it=newItem({kind:'place',title:exName(p.t),sub:p.d||'',city:c?c.id:null,lat:p.lat,lon:p.lon,photos:[p.img],xp:p.t,url:p.url});
    change(()=>T.items.push(it),{text:'added '+it.title+' from Explore',ref:it.id});toast(c?'Added to No date yet in '+c.name:'Added to ideas',true);renderExplore()},
  xmap:t=>{const p=exFind(t.dataset.t);if(!p)return;UI.xo=null;UI.view='map';if(innerWidth<=820){UI.tab='map'}render();const [x,y]=wxy(p.lon,p.lat);setTimeout(()=>camTo(12,x,y),60)}});
// the gallery's dots follow the swipe
document.addEventListener('scroll',e=>{const g=e.target;if(!g.classList||!g.classList.contains('xgal'))return;const i=Math.round(g.scrollLeft/g.clientWidth);$$('.xdots i').forEach((d,k)=>d.classList.toggle('on',k===i))},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&UI.xo){UI.xo=null;renderExplore()}});
