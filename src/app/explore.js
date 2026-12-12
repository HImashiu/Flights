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
// the wall is built once per country, filter and trip shape; opening, closing or adding a place only touches the sheet and that one card
function exKey(C,F){return C+'|'+F+'|'+T.cities.map(c=>c.id+':'+c.nights+':'+c.lat).join(',')}
function renderExplore(){const el=$('#xview');if(!el)return;if(UI.view!=='explore'){document.body.classList.remove('xopen');if(el.innerHTML){el.innerHTML='';el.classList.add('hide');el.dataset.k=''}return}el.classList.remove('hide');
  if(!EXD){if(!exLoad.on){exLoad.on=1;exLoad()}el.innerHTML=`<div class="xhd"><h2>Explore</h2></div><div class="xwait">${ic('globe',22)}<b>Getting the photos…</b></div>`;el.dataset.k='';return}
  const cs=exCountries();if(!cs.includes(UI.xc))UI.xc=cs[0]||'China';const C=UI.xc,F=UI.xf||'all',key=exKey(C,F)+'|'+(innerWidth<=820?2:innerWidth<1280?4:5);
  if(el.dataset.k!==key||!el.querySelector('.xpage')){
    const all=EXD.countries[C]||[],list=exList();
    const kinds=Object.keys(XK).filter(k=>all.some(p=>p.k===k));const nNear=all.filter(p=>exNear(p)).length;
    const sk=el.querySelector('.xpage')&&window.__xsk===C+F?el.scrollTop:0;const st0=cityStarts();
    el.innerHTML=`<div class="xpage"><div class="xhd"><h2>Explore</h2><div class="segs xseg">${cs.map(c=>`<button class="${c===C?'on':''}" data-act="xc" data-k="${c}">${c}<small>${EXD.countries[c].length}</small></button>`).join('')}</div></div>
    <div class="xchips">${[['all','All'],...(nNear?[['near','Near your stops']]:[]),...kinds.map(k=>[k,XK[k]])].map(([k,n])=>`<button class="${F===k?'on':''}" data-act="xf" data-k="${k}">${n}</button>`).join('')}</div>
    <div class="xwall">${exCols(list.map(p=>{const n=p.near,st=n?st0[n.id]:0,inT=exIn(p);
      return `<button class="xcard" data-act="xopen" data-t="${esc(p.t)}" style="--ar:${p.w}/${p.h}"><span class="xph"><img src="${esc(p.img)}" alt="" loading="lazy" decoding="async" onerror="exRetry(this)">${p.rank<=10&&F==='all'?`<em class="xrk">#${p.rank}</em>`:''}<em class="xq${inT?' on':''}" role="button" data-act="xquick" data-t="${esc(p.t)}" aria-label="${inT?'Take out of the trip':'Add to the trip'}">${ic('plus',14,2.8)}${ic('check',13,3)}</em></span>
        <span class="xcap"><b>${esc(exName(p.t))}</b><small>${n?`<i style="background:${n.color}"></i>Near ${esc(n.name.split(' · ')[0])} · Day ${st}`:esc(p.r)}</small></span></button>`}),list)}</div>
    <div class="xsrc">Photos and text from Wikipedia and Wikimedia Commons · ranked by how many people read about each place</div></div><div class="xlay"></div>`;
    el.dataset.k=key;if(sk)el.scrollTop=sk;window.__xsk=C+F;exSheet(true)}
  else{exMarks();exSheet()}}
// check marks follow the trip without rebuilding the wall
function exMarks(){const L=EXD.countries[UI.xc]||[];$$('#xview .xcard').forEach(k=>{const p=L.find(x=>x.t===k.dataset.t);const m=k.querySelector('.xq');if(p&&m){const on=exIn(p);m.classList.toggle('on',on);m.setAttribute('aria-label',on?'Take out of the trip':'Add to the trip')}})}
// the place sheet: slides up on phone, grows in on desktop; the wall under it is left alone
function exSheet(force){const lay=$('#xview .xlay');if(!lay)return;const o=UI.xo||'',p=o&&exFind(o),sig=$('#xview').dataset.k+'|'+(p&&exIn(p)?1:0);
  if(!force&&lay.dataset.o===o&&lay.dataset.s===sig)return;
  const was=lay.dataset.o;lay.dataset.o=o;lay.dataset.s=sig;clearTimeout(exSheet.t);
  if(!o){document.body.classList.remove('xopen');if(lay.classList.contains('on')){lay.classList.remove('on');exSheet.t=setTimeout(()=>{if(!UI.xo)lay.innerHTML=''},260)}else lay.innerHTML='';return}
  const g=lay.querySelector('.xgal'),gl=g&&was===o?g.scrollLeft:0;
  lay.innerHTML=exDetail();document.body.classList.add('xopen');
  if(gl){const g2=lay.querySelector('.xgal');g2.scrollLeft=gl;exDots(g2)}
  if(!lay.classList.contains('on')){void lay.offsetWidth;requestAnimationFrame(()=>lay.classList.add('on'))}}
function exDots(g){const i=Math.round(g.scrollLeft/g.clientWidth);$$('.xdots i').forEach((d,k)=>d.classList.toggle('on',k===i))}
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
function exAdd(p){const c=exNear(p)||exNear(p,400);
  const it=newItem({kind:'place',title:exName(p.t),sub:p.d||'',city:c?c.id:null,lat:p.lat,lon:p.lon,photos:[p.img],xp:p.t,url:p.url});
  change(()=>T.items.push(it),{text:'added '+it.title+' from Explore',ref:it.id});toast(c?'Added to No date yet in '+c.name.split(' · ')[0]:'Added to ideas',true)}
function exFind(t){return (EXD.countries[UI.xc]||[]).find(x=>x.t===t)}
Object.assign(ACT,{
  explore:()=>{UI.view='explore';UI.xo=null;render()},
  xc:t=>{UI.xc=t.dataset.k;UI.xo=null;renderExplore();$('#xview').scrollTop=0;if(typeof slideInds==='function')requestAnimationFrame(slideInds)},
  xf:t=>{UI.xf=t.dataset.k;renderExplore();$('#xview').scrollTop=0},
  xopen:t=>{UI.xo=t.dataset.t;exSheet()},
  xclose:()=>{UI.xo=null;exSheet()},
  xadd:t=>{const p=exFind(t.dataset.t);if(p)exAdd(p)},
  xquick:t=>{const p=exFind(t.dataset.t);if(!p)return;if(!exIn(p))return exAdd(p);
    const gone=T.items.filter(i=>i.xp===p.t||(i.title||'').toLowerCase()===p.t.toLowerCase());
    change(()=>{T.items=T.items.filter(i=>!gone.includes(i))},{text:'took '+exName(p.t)+' out of the trip'});toast('Taken out',true)},
  xmap:t=>{const p=exFind(t.dataset.t);if(!p)return;UI.xo=null;UI.view='map';if(innerWidth<=820){UI.tab='map'}render();const [x,y]=wxy(p.lon,p.lat);setTimeout(()=>camTo(12,x,y),60)}});
// the gallery's dots follow the swipe
document.addEventListener('scroll',e=>{const g=e.target;if(!g.classList||!g.classList.contains('xgal'))return;exDots(g)},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&UI.xo){UI.xo=null;exSheet()}});
// on phone the sheet follows a finger pulling it down from its top, and lets go past 90px to close
(()=>{let y0=null,x0=0,dy=0,on=0,det=null;
  document.addEventListener('touchstart',e=>{det=e.target.closest&&e.target.closest('.xlay .xdet');if(!det||innerWidth>820||det.scrollTop>0){det=null;return}y0=e.touches[0].clientY;x0=e.touches[0].clientX;dy=0;on=0},{passive:true});
  document.addEventListener('touchmove',e=>{if(!det)return;const t=e.touches[0],d=t.clientY-y0,dx=t.clientX-x0;
    if(!on){if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(d)){det=null;return}if(d>8&&det.scrollTop<=0){on=1;det.style.transition='none'}else if(d<-4){det=null;return}else return}
    dy=Math.max(0,d-8);det.style.transform=`translateY(${dy}px)`;const sc=det.parentNode.querySelector('.xscrim');if(sc)sc.style.opacity=Math.max(0,1-dy/400);e.preventDefault()},{passive:false});
  document.addEventListener('touchend',()=>{if(!det)return;const d=det,sc=d.parentNode.querySelector('.xscrim');d.style.transition='';d.style.transform='';if(sc)sc.style.opacity='';
    if(on&&dy>90){d.style.transform=`translateY(${dy}px)`;requestAnimationFrame(()=>{d.style.transform='';UI.xo=null;exSheet()})}det=null;on=0},{passive:true})})();
