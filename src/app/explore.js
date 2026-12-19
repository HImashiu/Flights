// ---------- Explore: the best-known places, hidden gems, food and shopping of each trip country, on a sheet over the map ----------
// data/explore.json comes from tools/explore.py (Wikipedia: lead photo, more photos, coordinates, page views of the last 60 days)
let EXD=null,EXL=null;
// fetched the first time Explore opens (it is the biggest data file)
function exLoad(){fetch('data/explore.json?v='+DATAV).then(r=>r.json()).then(d=>{EXD=d;if(UI.ex){renderExplore();exFit();drawMap()}}).catch(()=>{exLoad.on=0})}
const XK={gem:'Hidden gems',nature:'Nature',food:'Food',shop:'Shopping',temple:'Temples',city:'City',museum:'Museums',modern:'Modern'};
const exOn=()=>!!UI.ex&&UI.view==='map'&&!UI.cityView;
// both countries of the trip always, even before a city of one is on the route (that is when you look for one)
function exCountries(){return ['China','Japan']}
// the trip city this place is close to (within 60 km), and the closest one at all
function exNear(p,max=60){let best=null,bd=1e9;for(const c of T.cities){if(c.travel||c.lat==null)continue;const d=km(c,p);if(d<bd){bd=d;best=c}}return bd<=max?best:null}
const exIn=p=>T.items.some(i=>i.xp===p.t||(i.title||'').toLowerCase()===p.t.toLowerCase());
const exName=t=>t.replace(/ \(.*\)$/,'');
const exSmall=u=>u.replace('/500px-','/120px-');
// the wall is built once per country, filter and trip shape; opening, closing or adding a place only touches that place
function exKey(C,F){return C+'|'+F+'|'+T.cities.map(c=>c.id+':'+c.nights+':'+c.lat).join(',')}
function exList(){const C=UI.xc,F=UI.xf||'all',k=exKey(C,F);if(EXL&&EXL.k===k)return EXL.list;
  const list=(EXD.countries[C]||[]).map((p,i)=>({...p,rank:i+1,near:exNear(p)})).filter(p=>F==='all'||(F==='near'?p.near:F==='gem'?p.x:p.k===F));EXL={k,list};return list}
// Pinterest order: each card goes to the column that is shortest so far, so the ranking reads left to right, top to bottom
function exCols(cards,list){const w=($('#xview')||{}).clientWidth||innerWidth,n=w<=620?2:w<1000?3:4,H=Array(n).fill(0),C=Array.from({length:n},()=>[]);
  cards.forEach((h,i)=>{const p=list[i];let k=0;for(let j=1;j<n;j++)if(H[j]<H[k]-1)k=j;C[k].push(h);H[k]+=p.h/p.w+.28});
  return C.map(c=>`<div class="xcol">${c.join('')}</div>`).join('')}

// ---- the sheet: low (the map), half, high; dragged by its top, or by the wall when the wall is at its top ----
const XS={snap:'mid',off:0};
function exFrame(){const ph=innerWidth<=820,top=ph?0:130,H=innerHeight-top;return {ph,top,H,high:ph?54:14,mid:Math.round(H*(ph?.44:.42)),low:H-(ph?212:150)}}
function exPlace(anim){const el=$('#xview');if(!el)return;el.classList.toggle('xdock',gDock());
  if(gDock()){XS.off=0;el.style.top='';el.style.setProperty('--xoff','0px');el.style.transform='';const sc=el.querySelector('.xsc');if(sc)sc.style.paddingBottom='28px';MAP.obsT=0;clearTimeout(exPlace.t);exPlace.t=setTimeout(drawMap,0);return}
  const f=exFrame(),y=f[XS.snap]??f.mid;XS.off=y-f.high;
  el.style.top=(f.top+f.high)+'px';el.style.setProperty('--xoff',XS.off+'px');el.style.transition=anim?'':'none';el.style.transform=`translateY(${XS.off}px)`;
  const sc=el.querySelector('.xsc');if(sc)sc.style.paddingBottom=(XS.off+(f.ph?96:28))+'px';if(!anim)void el.offsetWidth;el.style.transition='';
  MAP.obsT=0;clearTimeout(exPlace.t);exPlace.t=setTimeout(drawMap,anim?330:0)}
function exSnapTo(s){XS.snap=s;exPlace(true)}

function renderExplore(){const el=$('#xview');if(!el)return;document.body.classList.toggle('xmode',exOn());
  if(!exOn()){if(!el.classList.contains('hide')){el.classList.add('hide');el.innerHTML='';el.dataset.k=''}return}
  const fresh=el.classList.contains('hide');el.classList.remove('hide');
  if(!el.querySelector('.xsc')){el.innerHTML=`<span class="xgrab" aria-hidden="true"></span><div class="xsc"></div>`;el.dataset.k=''}
  const sc=el.querySelector('.xsc');if(fresh){XS.snap=UI.xo?'mid':(XS.snap||'mid');exPlace(false)}
  gdLoad();if(!EXD&&!exLoad.on){exLoad.on=1;exLoad()}
  if(!GD||(!EXD&&UI.xg==='')){sc.innerHTML=`<div class="xhd"><h2>Explore</h2>${exShut()}</div><div class="xwait">${ic('globe',22)}<b>Getting the photos…</b></div>`;el.dataset.k='';return}
  const cs=exCountries();if(!cs.includes(UI.xc))UI.xc=cs[0]||'China';const C=UI.xc,F=UI.xf||'all',key=exKey(C,F)+'|'+UI.xdock+'|'+(el.clientWidth<=620?2:el.clientWidth<1000?3:4);
  if(UI.xg===undefined||(UI.xg&&UI.xg[0]!=='@'&&(GD.C[UI.xg]||{}).co!==C))UI.xg=gDefault(C);
  if(UI.xg){const k='g|'+UI.xg+'|'+UI.xt+'|'+UI.xk+'|'+(MX?'m'+UI.mvl:'')+'|'+(UI.xcm?1:0)+(UI.xfo?1:0)+(UI.xmore?1:0)+'|'+key+'|'+dSig()+(UI.xt==='plan'?'|'+JSON.stringify(dpAll()[UI.xg]||'')+UI.dpsw:'');
    if(el.dataset.k!==k||!sc.querySelector('.xpage')){sc.innerHTML=`<div class="xpage">${exHead(cs,C)}${UI.xg==='@top'?gTopPage(C):UI.xg==='@routes'?gRoutesPage(C):gPage()}</div><div class="xlay"></div>`;el.dataset.k=k;gShow(true)}else{gMarks();gShow()}watchSeen();return}
  if(el.dataset.k!==key||!sc.querySelector('.xpage')){
    const all=EXD.countries[C]||[],list=exList();
    const kinds=Object.keys(XK).filter(k=>all.some(p=>k==='gem'?p.x:p.k===k));const nNear=all.filter(p=>exNear(p)).length;const st0=cityStarts();
    sc.innerHTML=`<div class="xpage">${exHead(cs,C)}
    <div class="xchips">${[['all','All'],...(nNear?[['near','Near your stops']]:[]),...kinds.map(k=>[k,XK[k]])].map(([k,n])=>`<button class="${F===k?'on':''}" data-act="xf" data-k="${k}">${n}</button>`).join('')}</div>
    <div class="xwall">${exCols(list.map(p=>{const n=p.near,st=n?st0[n.id]:0,inT=exIn(p);
      return `<button class="xcard" data-act="xopen" data-xt="${esc(p.t)}" style="--ar:${p.w}/${p.h}"><span class="xph"><img src="${esc(p.img)}" alt="" loading="lazy" decoding="async" onerror="exRetry(this)">${p.rank<=10&&F==='all'?`<em class="xrk">#${p.rank}</em>`:''}<em class="xq${inT?' on':''}" role="button" data-act="xquick" data-xt="${esc(p.t)}" aria-label="${inT?'Take out of the trip':'Add to the trip'}">${ic('plus',14,2.8)}${ic('check',13,3)}</em></span>
        <span class="xcap"><b>${esc(exName(p.t))}</b><small>${n?`<i style="background:${n.color}"></i>Near ${esc(n.name.split(' · ')[0])} · Day ${st}`:esc(p.r)}</small></span></button>`}),list)}</div>
    ${list.length?'':`<div class="xwait"><b>Nothing here yet</b></div>`}
    <div class="xsrc">Photos and text from Wikipedia and Wikimedia Commons · ranked by how many people read about each place</div></div><div class="xlay"></div>`;
    el.dataset.k=key;exShow(true)}
  else{exMarks();exShow()}}
const exShut=()=>`<button class="ib xshut" data-act="explore" aria-label="Close Explore" title="Close">${ic('x',16)}</button>`;
// check marks follow the trip without rebuilding the wall
function exMarks(){const L=EXD.countries[UI.xc]||[];$$('#xview .xcard').forEach(k=>{const p=L.find(x=>x.t===k.dataset.xt);const m=k.querySelector('.xq');if(p&&m){const on=exIn(p);m.classList.toggle('on',on);m.setAttribute('aria-label',on?'Take out of the trip':'Add to the trip')}})}
// one place: the sheet shows it in place of the wall; the wall keeps its scroll for when you come back
function exShow(force){const el=$('#xview'),lay=el&&el.querySelector('.xlay');if(!lay)return;const sc=el.querySelector('.xsc');const o=UI.xo||'',p=o&&exFind(o),sig=el.dataset.k+'|'+(p&&exIn(p)?1:0)+'|'+(p&&p.g?p.g.length:'-');
  if(!force&&lay.dataset.o===o&&lay.dataset.s===sig)return;const was=lay.dataset.o||'';lay.dataset.o=o;lay.dataset.s=sig;
  if(!o||!p){if(was){el.classList.remove('xplace');lay.innerHTML='';sc.scrollTop=UI.xst||0}return}
  const g=lay.querySelector('.xgal'),gl=g&&was===o?g.scrollLeft:0;
  if(!was)UI.xst=sc.scrollTop;lay.innerHTML=exDetail(p);el.classList.add('xplace');if(was!==o)sc.scrollTop=0;
  if(gl)lay.querySelector('.xgal').scrollLeft=gl;if(!p.g)exGal(p)}
const exBy=b=>/^(this image|this file|unknown|see below|own work|no machine)/i.test(b||'')?'':(b||'');
function exDetail(p){const L=EXD.countries[UI.xc]||[],n=exNear(p),far=exNear(p,400),inT=exIn(p),rank=L.indexOf(p)+1;
  const ph=[{u:p.img,w:p.w,h:p.h,by:''},...(p.g||[])];
  return `<div class="xpl"><div class="xplh"><button class="ib xback" data-act="xclose" aria-label="Back to all places">${ic('chevl',18,2.4)}</button><h3>${esc(exName(p.t))}</h3><span class="xrank">#${rank} in ${esc(UI.xc)}</span></div>
    <div class="xgal">${ph.map((g,i)=>`<figure style="--ar:${g.w}/${g.h}"><img src="${esc(g.u)}" alt="" ${i?'loading="lazy"':''} decoding="async" onerror="exRetry(this)">${exBy(g.by)?`<figcaption>${esc(exBy(g.by))}</figcaption>`:''}</figure>`).join('')}${p.g?'':'<figure class="xgw" style="--ar:3/4"></figure>'}</div>
    ${p.d?`<p>${esc(p.d.charAt(0).toUpperCase()+p.d.slice(1))}</p>`:''}
    <div class="xtags">${p.x?`<span class="gem">${ic('star',12,2.4)} Hidden gem</span>`:''}<span>${esc(XK[p.k]||'Place')}</span><span>${n?`<i style="background:${n.color}"></i>Near ${esc(n.name.split(' · ')[0])} · Day ${cityStarts()[n.id]}`:esc(p.r)}</span></div>
    <div class="xbtns">${inT?`<button class="xdone" data-act="xquick" data-xt="${esc(p.t)}" aria-label="In the trip · tap to take it out">${ic('check',14,2.6)} In the trip</button>`:`<button class="pri" data-act="xadd" data-xt="${esc(p.t)}">${ic('plus',14,2.6)} ${n?'Add to '+esc(n.name.split(' · ')[0]):far?'Add near '+esc(far.name.split(' · ')[0]):'Add as an idea'}</button>`}
      <a class="sec" href="${esc(p.url)}" target="_blank" rel="noopener">Wikipedia</a></div></div>`}
// more photos of a place that came without them: asked of Wikipedia when it opens
async function exGal(p){if(p.g||p._gl)return;p._gl=1;
  const u='https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&generator=images&gimlimit=30&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=800&titles='+encodeURIComponent(p.t);
  try{const d=await (await fetch(u)).json();const BAD=/(map|logo|flag|icon|symbol|location|plan|diagram|seal|coat[_ ]of|locator|emblem|commons-|wiki|stub|svg|edit-clear|question_book|ambox|padlock|portal)/i;const lead=p.img.split('/').pop().split('px-').pop();
    p.g=((d.query||{}).pages||[]).map(x=>({t:x.title||'',ii:(x.imageinfo||[])[0]||{}})).filter(({t,ii})=>ii.thumburl&&!BAD.test(t)&&/\.jpe?g$/i.test(t)&&ii.width>=700&&ii.height>=450&&!(lead&&ii.thumburl.includes(lead))).slice(0,8)
      .map(({ii})=>({u:ii.thumburl.replace('https://thumb.wikimedia.org/','https://upload.wikimedia.org/').split('?')[0],w:ii.thumbwidth,h:ii.thumbheight,by:String((((ii.extmetadata||{}).Artist||{}).value)||'').replace(/<[^>]+>/g,'').trim().replace(/^(this image|unknown|see below|own work).*$/i,'').slice(0,60)}))}
  catch(e){p.g=[]}if(UI.xo===p.t)exShow()}
// a photo that failed (busy image server) is asked for once more a moment later
function exRetry(im){if(im.dataset.r){im.style.display='none';return}im.dataset.r=1;setTimeout(()=>{im.src=im.src+(im.src.includes('?')?'&':'?')+'r=1'},1200+Math.random()*1500)}
function exAdd(p){const c=exNear(p)||exNear(p,400);
  const it=newItem({kind:'place',title:exName(p.t),sub:p.d||'',city:c?c.id:null,lat:p.lat,lon:p.lon,photos:[p.img],xp:p.t,url:p.url});
  change(()=>T.items.push(it),{text:'added '+it.title+' from Explore',ref:it.id});toast(c?'Added to No date yet in '+c.name.split(' · ')[0]:'Added to ideas',true)}
function exFind(t){return (EXD.countries[UI.xc]||[]).find(x=>x.t===t)}

// ---- the map: a photo pin for each place in the list, a big one with its name for the open place ----
function exPins(scr,on,free,placed){if(!exOn()||!EXD)return '';const L=exList();let h='',n=0;const sel=UI.xo&&exFind(UI.xo);
  if(sel){const [x,y]=scr(sel.lon,sel.lat);const R=[x-34,y-76,x+34,y+30];R.keep=1;placed.push(R);
    h+=`<span class="xpbig" style="left:${x}px;top:${y}px" data-act="xopen" data-xt="${esc(sel.t)}"><span class="xpbp"><img src="${esc(sel.img)}" alt=""></span><b>${esc(exName(sel.t))}</b></span>`}
  for(const p of L){if(sel&&p.t===sel.t)continue;const [x,y]=scr(p.lon,p.lat);if(!on(x,y,0))continue;const r=[x-16,y-16,x+16,y+16];if(!free(r))continue;r.keep=1;placed.push(r);
    h+=`<span class="xpin${exIn(p)?' in':''}${p.x?' gem':''}" style="left:${x}px;top:${y}px" data-act="xopen" data-xt="${esc(p.t)}" aria-label="${esc(exName(p.t))}"><img src="${esc(exSmall(p.img))}" alt="" loading="lazy" decoding="async"></span>`;if(++n>=80)break}
  return h}
// the open place goes to the middle of the map that the sheet leaves free
function exFly(p){if(!MAP.el)return;const F=exFree(),z=clamp(Math.max(MAP.z,13.2),3,16.5),W=256*Math.pow(2,z),[x,y]=wxy(p.lon,p.lat);camTo(z,x-((F.x0+F.x1)/2-F.r.width/2)/W,y-((F.y0+F.y1)/2+30-F.r.height/2)/W)}
// the list's first places fill the free part of the map
function exFit(){if(!EXD||!MAP.el||!exOn())return;if(UI.xg)return gFit();const L=exList().slice(0,30);if(L.length)fitFree(L.map(p=>[p.lat,p.lon]),14)}

Object.assign(ACT,{
  explore:()=>{UI.ex=!exOn();UI.view='map';UI.xo=null;UI.xd=null;UI.xh=null;if(UI.ex&&innerWidth>820){UI.cityView=null;UI.sheet=false;UI.panel=null}UI._fd=null;render();if(UI.ex)setTimeout(exFit,60);else if(!UI.open&&typeof fitTrip==='function')setTimeout(fitTrip,60)},
  xc:t=>{UI.xc=t.dataset.k;UI.xo=null;UI.xd=null;UI.xg=gDefault(UI.xc);renderExplore();$('#xview .xsc').scrollTop=0;drawMap();exFit();if(typeof slideInds==='function')requestAnimationFrame(slideInds)},
  xf:t=>{UI.xf=t.dataset.k;UI.xo=null;renderExplore();$('#xview .xsc').scrollTop=0;drawMap();exFit()},
  xopen:t=>{const p=exFind(t.dataset.xt);if(!p)return;UI.xo=p.t;if(XS.snap!=='mid'&&!gDock())exSnapTo('mid');exShow();exFly(p);drawMap()},
  xclose:()=>{UI.xo=null;exShow();drawMap()},
  xadd:t=>{const p=exFind(t.dataset.xt);if(p)exAdd(p)},
  xquick:t=>{const p=exFind(t.dataset.xt);if(!p)return;if(!exIn(p))return exAdd(p);
    const gone=T.items.filter(i=>i.xp===p.t||(i.title||'').toLowerCase()===p.t.toLowerCase());
    change(()=>{T.items=T.items.filter(i=>!gone.includes(i))},{text:'took '+exName(p.t)+' out of the trip'});toast('Taken out',true)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&UI.xo&&exOn()){UI.xo=null;exShow();drawMap()}});
addEventListener('resize',()=>{if(exOn())exPlace(false)});

// dragging the sheet: by its top bar and header with a finger or the mouse, and by the wall itself when it is scrolled to the top
(()=>{let d=null;const el=()=>$('#xview');
  const begin=(y,x,src)=>{if(gDock())return;const f=exFrame();d={y0:y,x0:x,off0:XS.off,f,on:0,src,last:[[performance.now(),y]]}};
  const move=(y,x,e)=>{if(!d)return false;const dy=y-d.y0,dx=x-d.x0;
    if(!d.on){if(Math.abs(dy)<6||Math.abs(dx)>Math.abs(dy)){if(Math.abs(dx)>10)d=null;return false}
      if(d.src==='wall'){const sc=el().querySelector('.xsc');const top=XS.off<=0;if(dy<0&&top){d=null;return false}if(dy>0&&sc.scrollTop>0){d=null;return false}}
      d.on=1;el().style.transition='none';el().classList.add('xdrag')}
    const lo=d.f.low-d.f.high;let off=d.off0+dy;if(off<0)off=off/3;if(off>lo)off=lo+(off-lo)/3;XS.off=off;el().style.transform=`translateY(${off}px)`;
    d.last.push([performance.now(),y]);if(d.last.length>5)d.last.shift();if(e&&e.cancelable)e.preventDefault();return true};
  const end=()=>{if(!d)return;const was=d.on,f=d.f;const L=d.last,v=L.length>1?(L[L.length-1][1]-L[0][1])/Math.max(16,L[L.length-1][0]-L[0][0]):0;d=null;if(!was)return;
    const e=el();e.style.transition='';e.classList.remove('xdrag');window.JUSTDRAG=Date.now();
    const goal=XS.off+f.high+v*180;const s=['high','mid','low'].reduce((a,b)=>Math.abs(f[b]-goal)<Math.abs(f[a]-goal)?b:a);exSnapTo(s)};
  document.addEventListener('touchstart',e=>{const t=e.target;if(!t.closest||!t.closest('#xview')||e.touches.length>1)return;if(t.closest('.xgal,.xchips'))return;
    const src=t.closest('.xgrab,.xhd,.xplh')?'top':'wall';begin(e.touches[0].clientY,e.touches[0].clientX,src)},{passive:true});
  document.addEventListener('touchmove',e=>{if(d)move(e.touches[0].clientY,e.touches[0].clientX,e)},{passive:false});
  document.addEventListener('touchend',end,{passive:true});document.addEventListener('touchcancel',end,{passive:true});
  document.addEventListener('mousedown',e=>{const t=e.target;if(!t.closest||!t.closest('#xview .xgrab,#xview .xhd,#xview .xplh')||t.closest('button,a'))return;begin(e.clientY,e.clientX,'top');e.preventDefault()});
  document.addEventListener('mousemove',e=>{if(d)move(e.clientY,e.clientX,null)});document.addEventListener('mouseup',end);
  // a tap on the bar steps the sheet: low → half → high → half
  document.addEventListener('click',e=>{if(!e.target.closest||!e.target.closest('#xview .xgrab')||gDock())return;exSnapTo(XS.snap==='low'?'mid':XS.snap==='mid'?'high':'mid')})})();
