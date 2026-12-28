// ---------- UI state (per device, not shared) ----------
const UI={view:'map',cat:'All',sheet:false,panel:null,arg:null,open:innerWidth>820,scope:innerWidth>820?'trip':'day',win:[1,innerWidth>820?7:5],day:3,mins:true,sv:'T',fold:{'c:sh':1,'d:3':1},
  hover:null,menu:false,layers:false,draw:false,qaDay:null,tab:'plan',edit:null,cityView:null,pv:'All'};
function toast(msg,undoable){const L=$('#live');if(L)L.textContent=msg;const t=$('#toast'),open=!t.classList.contains('hide')&&!t.classList.contains('out');t.innerHTML='<span>'+esc(msg)+'</span>'+(undoable?'<button data-act="undo">Undo</button>':'');t.classList.remove('hide','out');t.classList.toggle('swap',open);clearTimeout(t._h);
  // it leaves the way it came: up and out, then hidden
  t._h=setTimeout(()=>{if(RM.matches){t.classList.add('hide');return}t.classList.remove('swap');t.classList.add('out');t._h=setTimeout(()=>t.classList.add('hide'),220)},4200)}
const av=(id,s=28,extra='')=>{const i=T.people.findIndex(p=>p.id===id);const p=T.people[i]||{name:pname(id)};const [bg,fg]=i<0?['var(--line)','var(--ink-3)']:PCOL[i%PCOL.length];
  return `<span class="av" title="${esc(p.name)}" style="width:${s}px;height:${s}px;background:${bg};color:${fg};font-size:${Math.max(10,Math.round(s*.42))}px;${extra}">${esc((p.name||id).slice(0,1).toUpperCase())}</span>`};
// (someone who left the trip with money still in Split keeps their name there)
const pname=id=>(T.people.find(p=>p.id===id)||{name:((T.split||{}).left||{})[id]||id}).name;
const kc=(i,extra='')=>{const K=KIND[i.kind]||KIND.other;return `<span class="kc" style="background:${K.bg};color:${K.fg};${extra}" data-item="${i.id}">${ic(K.icon,12,2.2)}<span>${esc(i.title)}</span></span>`};
const stPill=i=>{const s=stInfo(i);return `<span class="st" style="background:${s[1]};color:${s[2]}">${s[0]}</span>`};
const when=ts=>{const d=(Date.now()-ts)/1000;if(d<90)return 'now';if(d<3600)return Math.round(d/60)+' min';if(d<86400)return Math.round(d/3600)+' h';return new Date(ts).toLocaleDateString('en-GB',{day:'numeric',month:'short'})};

function render(){if(typeof itDragging==='function'&&itDragging()){window.RPEND=1;return}if(UI.tab==='split'&&UI.view!=='split')UI.tab='map';if(typeof MAP!=='undefined')MAP.obsT=0;
  document.title=T.name+' · trip planner';
  part('header','',renderHeader);part('nav','',renderNav);part('tools','',renderTools);
  // redrawing the side pane keeps where it was scrolled to, as long as it shows the same thing (opening a row, a price)
  const sk=UI.panel?'p:'+UI.panel+':'+(UI.arg||''):UI.sheet?'s:'+UI.sv:'',sEl=sk===render.sk&&$('#side').querySelector('#sbody,.pbody'),sTop=sEl?sEl.scrollTop:0;
  part('side','#side',()=>{$('#side').innerHTML=UI.panel?renderPanel():(UI.sheet?renderSheet():'')});
  if(sTop){const n=$('#side').querySelector('#sbody,.pbody');if(n)n.scrollTop=sTop}render.sk=sk;
  $('#side').className=UI.panel?'side':(UI.sheet?'side sheet':'hide');
  document.body.classList.toggle('mopen',innerWidth<=820&&!!UI.menu);document.body.classList.toggle('ttalk',innerWidth<=820&&UI.tab==='talk'&&UI.panel==='talk');document.body.classList.toggle('pfull',innerWidth<=820&&['flight','train','place','stay','voice'].includes(UI.panel));
  $('#rail').classList.toggle('hide',!!(UI.panel||UI.sheet));document.body.classList.toggle('panel-on',!!UI.panel);document.body.classList.toggle('side-on',!!(UI.panel||UI.sheet));
  if(!UI.panel&&!UI.sheet)$('#rail').innerHTML=`${ic('sheet',18,2)}<span class="rl">Trip sheet<b>${fmtN(tripEach().total)}</b></span>`;
  part('itin','#itin',renderItin);part('line','#line',renderLine);part('photos','#pview',renderPhotos);part('split','#split',renderSplit);part('today','#today',renderToday);part('explore','#xview',renderExplore);if(typeof hereMark==='function')hereMark();
  $('#pview').classList.toggle('hide',UI.view!=='photos');
  if(UI.cityView)part('city','#city',renderCity);else{$('#city').classList.add('hide')}
  drawMapLazy();if(UI.edit)part('editor','#ecard',renderEditor);
  $$('.mtabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===UI.tab));
}
function renderHeader(){const n=tripDays();
  $('#ttl').innerHTML=`<b data-act="rename" title="Rename the trip">${esc(T.name)}</b><span data-act="when" title="Change when you leave and fly home">${tripSpan(n)} · ${n} days</span>`;
  $('#pMin').textContent='Search places and the trip';
  const td=T.todos.filter(t=>!t.pk),done=td.filter(t=>t.who.every(w=>t.done[w])).length;
  $('#hTodo').innerHTML=`${ic('check',16,2.2)}<em>${done}/${td.length}</em>`;
  const unseen=T.activity.filter(a=>a.by!==ME&&a.at>(T.seen[ME]||0)).length;
  $('#hTalk').innerHTML=ic('chat',16,2.2)+(unseen?'<i class="hdot"></i>':'');
  $('#avs').innerHTML=T.people.map(p=>av(p.id,32)).join('');
  const exv=!!UI.ex&&UI.view==='map';$$('#vseg button').forEach(b=>b.classList.toggle('on',b.dataset.view==='explore'?exv:b.dataset.view===UI.view&&!exv));
  const xn=typeof xpUnseen==='function'&&xpUnseen()>0;$$('#vseg [data-view=split],#mtabs [data-tab=split]').forEach(b=>b.classList.toggle('new',xn&&!(UI.view==='split'&&XP.v==='act')));
  $('#bSheet').classList.toggle('on',!!UI.sheet&&!UI.panel);
}
const CATS=[['All','grid'],['Flights','plane'],['Trains','train'],['Rides','taxi'],['Stays','bed'],['Food','food'],['Sights','sight'],['Photos','cam'],['Ideas','idea']];
// "Sun 4 – Mon 19 Jul 2027": the month and year once when both days share them
function tripSpan(n){const w={weekday:'short',day:'numeric'},m={month:'short'},y={year:'numeric'},f=(d,o)=>fmtDay(d,o).replace(',','');
  const sm=f(1,m)===f(n,m),sy=f(1,y)===f(n,y);return f(1,sm&&sy?w:sy?{...w,...m}:{...w,...m,...y})+' – '+f(n,{...w,...m,...y})}
// the category row lives in the map style menu, so the map keeps the height it used to take
function renderNav(){const e=$('#cats');if(e)e.innerHTML=navHTML()}
function navHTML(){const cnt=c=>c==='All'?T.items.length:c==='Photos'?T.items.reduce((s,i)=>s+(i.photos?i.photos.length:0),0):T.items.filter(i=>KIND[i.kind]&&KIND[i.kind].cat===c).length;
  return CATS.map(([c,icn])=>`<button class="cat ${UI.cat===c&&!UI.ex?'on':''}" data-cat="${c}"><span class="ci">${ic(icn,22,1.6)}</span><span>${c}</span><em>${fmtN(cnt(c))}</em></button>`).join('');
}
const DRAW=['pen','route','area','text','note'];
const TOOLS=[['sel','sel','Select and move the map'],['pin','pin','Drop a place'],['route','route','Draw a route'],['area','area','Mark an area: drag from the middle out'],['pen','pen','Draw on the map'],['text','text','Write on the map'],['note','note','Leave a note'],['cam','cam','Add photos']];
// four tools: select, drop a place, one Draw menu (by hand, route, area, text, note) and photos
// the last change, one press back (Ctrl+Z does the same); greyed out when there is nothing to undo
function undoB(cls){const l=UNDO[UNDO.length-1],t=l?'Undo'+(l.text?': '+l.text:' the last change'):'Nothing to undo';return `<button class="${cls} undob" data-act="undo" aria-label="${esc(t)}" title="${esc(t)}"${l?'':' disabled'}>${ic('undo',18)}</button>`}
function renderTools(){const tb=([k,icn,t])=>`<button class="tb ${MAP.tool===k?'on':''}" data-tool="${k}" aria-label="${t}" title="${t}">${ic(icn,18)}</button>`,T8=k=>TOOLS.find(x=>x[0]===k),dk=DRAW.includes(MAP.tool)?MAP.tool:'pen';
  $('#tcol').innerHTML=tb(T8('sel'))+tb(T8('pin'))+`<button class="tb ${DRAW.includes(MAP.tool)||UI.draw?'on':''}" data-act="drawmenu" id="bDraw" aria-label="Draw" title="Draw: by hand, a route, an area, text or a note" aria-expanded="${!!UI.draw}">${ic(T8(dk)[1],18)}</button>`+tb(T8('cam'))+undoB('tb');
  $('#dpop').classList.toggle('hide',!UI.draw);
  if(UI.draw)$('#dpop').innerHTML='<div class="mlbl">Draw</div>'+DRAW.map(k=>{const t=T8(k);return `<div class="swr${MAP.tool===k?' on':''}" data-tool="${k}">${ic(t[1],16)} ${t[2].replace(/:.*/,'')}</div>`}).join('');
  $('#map').classList.toggle('pen',MAP.tool!=='sel');
  $('#menu').classList.toggle('hide',!UI.menu);if(UI.menu){const m=$('#mrps');if(m)m.innerHTML=menuRps()}$('#bAdd').setAttribute('aria-expanded',!!UI.menu);document.body.classList.toggle('mopen',innerWidth<=820&&!!UI.menu);$('#lpop').classList.toggle('hide',!UI.layers);
  // the day it goes on is always one of the buttons shown: a day picked from the timeline's + is shown too, and forgotten when the menu closes
  if(!UI.menu)UI.qaDay=null;
  if(UI.menu){const qd=UI.qaDay;const days=[...new Set([null,qd,UI.day,UI.day+1].filter(d=>d==null||d>=1&&d<=tripDays()))];
    $('#qto').innerHTML='<small>Put it on</small>'+days.map(d=>`<button class="${qd===d?'on':''}" data-qad="${d==null?'':d}">${d==null?'No date yet':esc(fmtDay(d,{weekday:'short',day:'numeric'}))}</button>`).join('')}
  if(UI.layers)$('#lpop').innerHTML=`<div class="mlbl">Show</div><div class="lcats" id="cats">${navHTML()}</div><div class="segs" style="margin-bottom:4px"><button class="${LAYERS.plain?'':'on'}" data-act="mstyle" data-v="0">Map</button><button class="${LAYERS.plain?'on':''}" data-act="mstyle" data-v="1">Plain</button></div>`+[['photos','Photos on the map'],['options','Options not picked'],['places','Places when zoomed in'],['drawings','Drawings and notes'],['metro','City trains and fares']].map(([k,t])=>`<div class="swr" data-layer="${k}">${t}<span class="swt ${LAYERS[k]?'on':''}"><i></i></span></div>`).join('')+
    `<div class="swr" data-act="fit">${ic('globe',14)} Show the whole trip</div><div class="swr" data-act="cleardraw">${ic('trash',14)} Clear my drawings</div>`;
}

// ---------- small card on the map for a city or a route ----------
function openCard(kind,id,x,y){const c=$('#ccard');let h='';
  if(kind==='city'){const ct=cityById(id),s=cityStarts()[id],L=legInto(ct),S=stayEach(ct);const its=T.items.filter(i=>i.city===id);
    const sp=its.filter(i=>inPlan(i)&&!isMove(i)&&i.kind!=='stay').reduce((a,i)=>a+(eachCost(i)||0),0);const tot=(L.v||0)+S.v+sp;
    h=`<div class="eh" style="display:flex;align-items:center;gap:10px"><span class="mi" style="background:${ct.color}">${ic('pin',16)}</span><div style="flex:1"><b style="font-size:var(--fs-15)">${esc(ct.name)}</b><div class="k">Day ${s}${ct.nights?'–'+(s+ct.nights):''} · ${fmtDay(s,{day:'numeric',month:'short'})} · ${ct.nights} night${ct.nights===1?'':'s'}</div></div><button class="ib" data-act="closecard" aria-label="Close">${ic('x',14)}</button></div>
      <div class="fdl"><span>${ic(L.mode==='flight'?'plane':'train',12)} Getting there</span><b style="margin-left:auto">${L.v!=null?fmtN(L.v):'—'}</b></div><div class="k" style="margin-top:-6px">${esc(L.label||'')}${L.est?' · estimate':''}</div>
      <div class="fdl"><span>${ic('bed',12)} ${ct.nights} night${ct.nights===1?'':'s'}</span><b style="margin-left:auto">${fmtN(S.v)}</b></div>${S.est?'<div class="k" style="margin-top:-6px">typical price · no stay chosen yet</div>':''}
      <div class="fdl"><span>${ic('sight',12)} Things planned</span><b style="margin-left:auto">${fmtN(sp)}</b></div>
      <div class="fdl" style="border-top:1px solid var(--line-soft);padding-top:6px"><b>Each, in this city</b><b style="margin-left:auto">${fmtN(tot)}</b></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="pri sm" data-act="citymap" data-id="${id}">Open the city</button><button class="sec sm" data-act="panel" data-p="stay" data-arg="${id}">Stays</button><button class="sec sm" data-act="panel" data-p="place" data-arg="${id}">Add a place</button><button class="sec sm" data-act="nights" data-id="${id}">Nights</button></div>`}
  else if(kind==='leg'){const b=cityById(id),a=T.cities[T.cities.indexOf(b)-1],L=legInto(b);const d=cityStarts()[b.id];
    const its=T.items.filter(i=>isMove(i)&&dayOfItem(i)===d&&(!i.grp||true));const grp=(its.find(i=>i.grp)||{}).grp;
    const ch=L.items.length?L.items:its.filter(i=>!i.grp||isChosen(i));const f=ch[0],l=ch[ch.length-1];
    const t0=f&&f.t,t1=l&&l.t?toHHMM(toMin(l.t)+(l.dur||0)):null;const dist=Math.round(km(a,b));
    const alts=grp?altsOf(grp):[];const pick=grp?(T.choice[grp]||'A'):null;
    const chips=alts.map(x=>{const gi=groupItems(grp).filter(i=>i.alt===x);const v=altCost(grp,x);const k=gi[0]&&gi[0].kind;return `<button class="lopt ${x===pick?'on':''}" data-act="choose" data-g="${grp}" data-a="${x}" title="${esc(gi.map(i=>i.sub||i.title).join(' + '))}">${x} · ${v?fmtN(v/1000)+'k':esc((KIND[k]||{n:''}).n.toLowerCase())}</button>`}).join('');
    const voters=grp?[...new Set(groupItems(grp).filter(i=>i.alt===pick).flatMap(i=>i.votes||[]))]:[];
    h=`<div style="display:flex;align-items:center;gap:10px"><span class="mi">${ic(L.mode==='flight'?'plane':'train',16)}</span><div style="flex:1;min-width:0"><b style="font-size:var(--fs-15)">${esc(f&&f.from&&f.to?(STA.get(f.from)||AP.get(f.from)||{name:a.name}).name+' → '+(STA.get(f.to)||AP.get(f.to)||{name:b.name}).name:a.name+' → '+b.name)}</b><div class="k">Day ${d}${t0?' · '+t0+(t1?'–'+t1:''):''} · ${fmtN(dist)} km${L.est?' · estimate':''}</div></div><button class="ib" data-act="closecard" aria-label="Close">${ic('x',14)}</button></div>
      ${chips?`<div class="lopts">${chips}</div>`:`<div style="display:flex;align-items:baseline;gap:6px"><b style="font-size:var(--fs-20)">${L.v!=null?fmtN(L.v):'—'}</b><span class="k">each${L.est?' · from the fare tables':''}</span></div>`}
      <div style="display:flex;align-items:center;gap:6px">${voters.map(v=>av(v,20)).join('')}<span class="k">${grp?voters.length+' of '+nPeople()+' picked '+pick:esc(L.label||'')}</span><button class="lnk" data-act="panel" data-p="${L.mode==='flight'?'flight':'train'}" data-arg="${a.id}>${b.id}" style="margin-left:auto">Open</button></div>`}
  else if(kind==='wp'){try{const p=nearById(id);const near=T.cities.filter(c=>!c.travel).sort((a,b)=>km(p,a)-km(p,b))[0];const st=cityStarts()[near.id];const d=UI.day>=st&&UI.day<=st+near.nights?UI.day:st;
    const big=p.th?p.th.replace(/\/\d+px-/,'/500px-'):p.big||'';h=`${big?`<img class="wpbig" src="${esc(big)}" alt="" onerror="${p.th?`this.src='${esc(p.th)}'`:'this.remove()'}">`:''}<div style="display:flex;gap:10px;align-items:flex-start">${big?'':`<span class="mi" style="background:${KIND.place.v}">${ic('sight',16)}</span>`}<div style="flex:1;min-width:0"><b style="font-size:var(--fs-15)">${esc(p.t)}</b><div class="k" style="font-size:var(--fs-13);color:var(--ink-2)">${esc(p.d?p.d.charAt(0).toUpperCase()+p.d.slice(1):near.name)}</div>${p.x?`<p class="wpx">${esc(p.x)}</p>`:''}<a class="lnk" href="https://en.wikipedia.org/?curid=${p.id}" target="_blank" rel="noopener">Wikipedia ↗</a></div><button class="ib" data-act="closecard" aria-label="Close">${ic('x',14)}</button></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="pri sm" data-act="wpadd" data-wp="${p.id}" data-d="${d}">Add to Day ${d}</button><button class="sec sm" data-act="wpadd" data-wp="${p.id}" data-d="">Save as idea</button></div>`}catch(err){const p=nearById(id)||{t:'This place',id};h=`<div style="display:flex;gap:10px;align-items:center"><b style="flex:1;font-size:var(--fs-15)">${esc(p.t)}</b><button class="ib" data-act="closecard" aria-label="Close">${ic('x',14)}</button></div><a class="lnk" href="https://en.wikipedia.org/?curid=${p.id}" target="_blank" rel="noopener">Wikipedia ↗</a>`}}
  c.innerHTML=h;c.classList.remove('hide');const r=$('#map').getBoundingClientRect();
  if(kind==='wp')wpMore(id,x,y);
  // a phone gets a card along the bottom, and the map slides the place up above it
  if(innerWidth<=820){c.classList.add('ccb');c.style.left='';c.style.top='';requestAnimationFrame(()=>{const p=kind==='wp'&&nearById(id),yy=p?scr(p.lon,p.lat)[1]:y,cr=c.getBoundingClientRect(),limit=cr.top-r.top-40;if(yy>limit&&MAP.el){camTo(MAP.z,MAP.cx,MAP.cy+(yy-limit*0.55)/mW(),380)}});return}
  c.classList.remove('ccb');c.style.left=clamp(x+18,10,r.width-360)+'px';c.style.top=clamp(y-60,10,r.height-300)+'px'}
// the nearby card fills in a line about the place, and a photo when the pin had none
async function wpMore(id,x,y){const p=nearById(id);if(!p||p.x!=null)return;p.x='';
  try{const j=await wiki({action:'query',pageids:p.id,prop:'pageimages|extracts',piprop:'thumbnail',pithumbsize:600,exintro:1,explaintext:1,exsentences:2});const q=((j.query||{}).pages||{})[p.id]||{};
    p.x=(q.extract||'').replace(/\s*\([^)]*\)/g,'').trim();if(q.thumbnail)p.big=q.thumbnail.source}catch(e){return}
  if(NEAR.sel===p.id&&!$('#ccard').classList.contains('hide')&&(p.x||p.big)){openCard('wp',id,x,y)}}
function closeCard(){$('#ccard').classList.add('hide');if(typeof NEAR!=='undefined'&&NEAR.sel){NEAR.sel=null;drawMap()}}
function wpAdd(t){const p=nearById(t.dataset.wp);if(!p)return;const near=T.cities.filter(c=>!c.travel).sort((a,b)=>km(p,a)-km(p,b))[0];
  const it=newItem({kind:'place',title:p.t,city:near.id,sub:p.d,dur:90,lat:p.lat,lon:p.lon,wiki:p.t,photos:p.th?[p.th]:[]});placeOnDay(it,t.dataset.d?+t.dataset.d:null);if(!t.dataset.d)it.city=near.id;
  change(()=>T.items.push(it),{text:'added '+p.t,ref:it.id});closeCard();toast('Added '+p.t+(t.dataset.d?' to Day '+t.dataset.d:' to No date yet'),true)}

// ---------- events (one delegated handler) ----------
// a tap on a map pin counts even when the map redraws the pin between finger down and finger up
(()=>{const SEL='#ov .wpin,#ov .wlbl,#ov .ipin,#ov .ilbl,#ov .xpin,#ov .xpbig,#ov .phm';let P=null;
  const key=el=>el.dataset.wp?'wp:'+el.dataset.wp:el.dataset.item?'item:'+el.dataset.item:el.dataset.xt?'xt:'+el.dataset.xt:'';
  document.addEventListener('pointerdown',e=>{const el=e.target.closest&&!e.target.closest('a[href]')&&e.target.closest(SEL);P=el&&key(el)?{k:key(el),el,x:e.clientX,y:e.clientY}:null},true);
  document.addEventListener('pointerup',e=>{const p=P;P=null;if(!p||Math.hypot(e.clientX-p.x,e.clientY-p.y)>10)return;
    const [k,v]=[p.k.slice(0,p.k.indexOf(':')),p.k.slice(p.k.indexOf(':')+1)];const live=document.querySelector(`#ov [data-${k}="${CSS.escape(v)}"]`)||p.el;
    window.PINTAP=Date.now();onClick({target:live,clientX:e.clientX,clientY:e.clientY,synthetic:true,preventDefault(){},stopPropagation(){}})},true)})();
function onClick(e){{const a=e.target.closest&&e.target.closest('a[href][target="_blank"]');if(a&&!a.dataset.act)return}if(!e.synthetic&&Date.now()-(window.PINTAP||0)<700&&e.target.closest&&e.target.closest('#ov .wpin,#ov .wlbl,#ov .ipin,#ov .ilbl,#ov .xpin,#ov .xpbig,#ov .phm'))return;if(Date.now()-(window.JUSTDRAG||0)<350&&e.target.closest&&e.target.closest('.troute'))return;const t=e.target.closest('[data-act],[data-cat],[data-tool],[data-layer],[data-city],[data-leg],[data-item],[data-open],[data-photos],[data-note],[data-draw],[data-tab],[data-view],[data-qad],[data-zoomto],[data-wp],[data-goto]');if(!t)return;
  const d=t.dataset;
  if(d.goto){const c=cityById(d.goto);if(!c)return;const [x,y]=wxy(c.lon,c.lat);camTo(Math.max(MAP.z,11),x,y);return}
  if(d.wp&&!d.act){const p=nearById(d.wp);if(!p)return;NEAR.sel=p.id;const [x,y]=scr(p.lon,p.lat);openCard('wp',p.id,x,y);drawMap();return}
  if(d.zoomto){const cs=d.zoomto.split(',').map(cityById).filter(Boolean);fitMap(cs.map(c=>[c.lon,c.lat]),Math.min(innerWidth,innerHeight)/3);return}
  if(d.cat){UI.cat=d.cat;if(innerWidth>820){UI.ex=0;if(d.cat==='Flights'){openPanel('flights');return}if(UI.panel==='flights')UI.panel=null}render();return}
  if(d.view){const exv=!!UI.ex&&UI.view==='map';if(d.view==='explore'){if(!exv)ACT.explore();return}if(exv&&d.view==='map'){ACT.explore();return}UI.view=d.view;UI.ex=0;UI.cityView=null;render();return}
  if(d.tab){UI.tab=d.tab;mobileTab();return}
  if(d.tool){UI.draw=false;if(d.tool==='cam'){openPanel('photo');renderTools();return}MAP.tool=MAP.tool===d.tool?'sel':d.tool;renderTools();if(MAP.tool!=='sel')toast(TOOLS.find(x=>x[0]===d.tool)[2]+': '+(['pen','route','area'].includes(d.tool)?'drag on the map':'click on the map'));return}
  if(d.layer){LAYERS[d.layer]=!LAYERS[d.layer];renderTools();if(typeof metroShow==='function')metroShow();drawMap();return}
  if(d.qad!==undefined){UI.qaDay=d.qad===''?null:+d.qad;renderTools();if(innerWidth<=820)$('#qain').focus();return}
  if(d.leg&&!d.act){const r=$('#map').getBoundingClientRect();MAP.sel='leg:'+d.leg;drawMap();openCard('leg',d.leg,e.clientX-r.left,e.clientY-r.top);return}
  if(d.city&&!d.act){const r=$('#map').getBoundingClientRect();openCard('city',d.city,e.clientX-r.left,e.clientY-r.top);return}
  if(d.photos){UI.view='photos';UI.pv=d.photos;render();return}
  if(d.draw){const dr=T.drawings.find(x=>x.id===d.draw);if(dr){ask({title:'Area on the map',label:'Name',value:dr.label||'',remove:'Delete'}).then(v=>{if(v==null)return;const x=T.drawings.find(x=>x.id===dr.id);if(!x)return;change(()=>{if(v)x.label=v;else T.drawings=T.drawings.filter(y=>y!==x)},{text:v?'renamed an area':'deleted an area'});if(!v)toast('Area deleted',true)})}return}
  if(d.note){const n=T.notes.find(x=>x.id===d.note);if(n){ask({title:n.kind==='text'?'Text on the map':'Note on the map',label:n.kind==='text'?'Text':'Note',value:n.text,long:n.kind!=='text',remove:'Delete'}).then(v=>{if(v==null)return;const x=T.notes.find(x=>x.id===n.id);if(!x)return;change(()=>{if(v)x.text=v;else T.notes=T.notes.filter(y=>y!==x)},{text:v?'edited a note':'deleted a note'});if(!v)toast('Deleted',true)})}return}
  if(d.open&&!d.act){openPanel(d.open);return}
  if(d.item&&!d.act){if(Date.now()-(window.JUSTDRAG||0)<400)return;openEditor(d.item,e);return}
  const A=ACT[d.act];if(A){e.preventDefault();A(t,e)}
}
const ACT={
  undo:()=>undo(),redraw:()=>render(),skipplan:()=>{UI.open=true;if(innerWidth<=820){UI.tab='plan';mobileTab()}else render();$('#itin').focus()},
  menu:()=>{UI.menu=!UI.menu;UI.layers=false;UI.draw=false;renderTools();if(UI.menu&&innerWidth>820)setTimeout(()=>$('#qain').focus(),30);if(!UI.menu)document.body.classList.remove('qtyping')},
  drawmenu:()=>{UI.draw=!UI.draw;UI.layers=false;UI.menu=false;renderTools();const b=$('#bDraw'),p=$('#dpop');if(b&&p){const r=b.getBoundingClientRect(),o=(p.offsetParent||document.body).getBoundingClientRect();p.style.top=(r.top-o.top-8)+'px';p.style.left=(r.right-o.left+14)+'px'}},
  layers:()=>{UI.layers=!UI.layers;UI.menu=false;UI.draw=false;renderTools();const lb=$('#bLay'),lp=$('#lpop');if(lb&&lp){const r=lb.getBoundingClientRect(),o=(lp.offsetParent||document.body).getBoundingClientRect();const ln=$('#line').getBoundingClientRect(),top=Math.max(12,Math.min(r.top,(PH()?innerHeight-88:ln.top||innerHeight)-12-lp.offsetHeight));lp.style.top=(top-o.top)+'px';lp.style.left=(r.right+10+lp.offsetWidth>innerWidth?r.left-o.left-10-lp.offsetWidth:r.right-o.left+10)+'px'}},
  fit:()=>fitTrip(),
  mstyle:t=>{LAYERS.plain=t.dataset.v==='1';$('#map').classList.toggle('plain',LAYERS.plain);renderTools()},
  cleardraw:()=>{change(()=>{T.drawings=T.drawings.filter(d=>d.by!==ME);T.notes=T.notes.filter(n=>n.by!==ME)},{text:'cleared their drawings'})},
  zin:()=>zoomAt($('#map').clientWidth/2,$('#map').clientHeight/2,.6),zout:()=>zoomAt($('#map').clientWidth/2,$('#map').clientHeight/2,-.6),
  sheet:()=>{UI.sheet=!UI.sheet;UI.panel=null;render()},
  panel:t=>{openPanel(t.dataset.p,t.dataset.arg)},
  close:()=>{UI.panel=null;UI.arg=null;render()},
  closecard:()=>{closeCard();MAP.sel=null;drawMap()},
  citymap:t=>{closeCard();openCity(t.dataset.id)},
  nights:t=>{closeCard();ACT.when()},
  rename:async()=>{const v=await ask({title:'Rename the trip',label:'Name',value:T.name,max:40});if(v&&v!==T.name)change(()=>T.name=v,{text:'renamed the trip to '+v})},
  people:()=>openModal('people'),settings:()=>openModal('settings'),share:()=>openModal('people'),
  todo:()=>openPanel('todo'),talk:()=>{T.seen[ME]=Date.now();if(innerWidth<=820){UI.tab='talk';mobileTab();return}openPanel('talk')},
  voice:()=>openPanel('voice'),
  when:()=>{UI.open=true;UI.scope='trip';UI.view='map';render();if(innerWidth>820)fitTrip()},who:()=>openModal('people'),
  search:()=>openModal('search'),
};
function escOne(){if(UI.modal)return closeModal();if(UI.menu||UI.layers||UI.draw){UI.menu=UI.layers=UI.draw=false;renderTools();return}
  if(UI.edit)return ACT.eclose();if(!$('#ccard').classList.contains('hide'))return ACT.closecard();
  // typing in a panel's form: the first Escape only leaves the field, so what was typed is not lost
  const f=document.activeElement;if(UI.panel&&f&&f.matches('#side input,#side textarea')){f.blur();return}
  if(UI.panel)return ACT.close()}
function openPanel(p,arg){UI.panel=p;UI.arg=arg||null;UI.menu=false;closeCard();UI.form={};if(innerWidth<=820)UI.tab=UI.view==='split'?'split':'map';render();if(PANEL_INIT[p])PANEL_INIT[p]();centerPill($('#side'))}
function fitTrip(){const pts=T.cities.filter(c=>!c.travel).map(c=>[c.lon,c.lat]);fitMap(pts)}

// quick add: "Lunch 120 CNY D3", a link, or plain text -> an idea on the chosen day
function quickAdd(text){text=text.trim();if(!text)return;if(tkLooks(text)){tkBook({text});return}{const m=text.match(URLRX);if(m&&text.replace(m[0],'').trim().length<40){addLink(m[0],{text:text.replace(m[0],'').trim()});return}}const it={id:uid(),kind:'idea',title:text,city:null,dOff:null,status:'idea',by:ME,votes:[],comments:[],photos:[],cur:'COP',per:'each',dur:60};
  const url=text.match(/https?:\/\/\S+/);if(url){it.link=url[0];it.title=text.replace(url[0],'').trim()||new URL(url[0]).hostname.replace(/^www\./,'');if(/booking|airbnb|trip\.com|agoda|hotel/i.test(url[0]))it.kind='stay'}
  const dm=text.match(/\b(?:d|day|d[ií]a)\s?(\d{1,2})\b/i),wm=text.match(/\b(?:mon|tue|wed|thu|fri|sat|sun|lun|mar|mi[eé]|jue|vie|s[aá]b|dom)[a-z]*\.?\s+(\d{1,2})\b|\b(\d{1,2})\s+(?:jul|aug|ago|jun)[a-z]*\b/i);let day=UI.qaDay;
  if(wm){const n=+(wm[1]||wm[2]);for(let d=1;d<=tripDays();d++)if(+fmtDay(d,{day:'numeric'})===n){day=d;break}it.title=it.title.replace(wm[0],'').trim()}else if(dm){day=+dm[1];it.title=it.title.replace(dm[0],'').trim()}
  const tm=text.match(/\b(\d{1,2}):(\d{2})\b/);if(tm){it.t=tm[0];it.title=it.title.replace(tm[0],'').trim()}
  const pm=it.title.match(/(\d[\d.,]*\s?(?:k|m|mil)?\s?(?:cop|cny|rmb|yuan|jpy|yen|usd|eur|¥|\$|€)?)\s*$/i);if(pm&&/\d/.test(pm[1])){const p=parseAmt(pm[1]);if(p!=null){if(typeof p==='object'){it.price=p.v;it.cur=p.cur}else it.price=p;it.title=it.title.slice(0,pm.index).trim()}}
  it.kind=it.kind!=='idea'?it.kind:guessKind(it.title);
  if(day){const c=cityOnDay(day);if(c){it.city=c.id;it.dOff=day-cityStarts()[c.id];if(!it.t)it.t=freeSlot(day,it.dur,it.id)}}else{const c=cityOnDay(UI.day);if(c&&!c.travel)it.city=c.id}
  change(()=>T.items.push(it),{text:'added '+it.title,ref:it.id});toast('Added “'+it.title+'”'+(day?' to '+fmtDay(day,{weekday:'short',day:'numeric',month:'short'})+(it.t?' · '+it.t:''):' to No date yet'),true)}
function guessKind(s){s=s.toLowerCase();if(/lunch|dinner|breakfast|food|hotpot|dumpling|ramen|sushi|almuerzo|cena|desayuno|comida|restaurant/.test(s))return 'food';
  if(/hotel|hostel|stay|room|airbnb|hostal/.test(s))return 'stay';if(/didi|taxi|uber|metro|bus/.test(s))return 'ride';if(/flight|vuelo/.test(s))return 'flight';if(/train|tren/.test(s))return 'train';
  if(/mall|shop|market|compras|tienda/.test(s))return 'shop';if(/walk|caminar|bund|street|calle/.test(s))return 'walk';if(/temple|museum|garden|tower|park|palace|wall|templo|museo|jard[ií]n|parque/.test(s))return 'place';return 'idea'}

// airports and rail lines arrive after the page is up; whatever needs them is drawn again once they are here
function loadData(){const v='?v='+DATAV;
  fetch('data/ap.json'+v).then(r=>r.json()).then(a=>{for(const x of a)AP.set(x[0],{code:x[0],name:x[1],city:x[2],country:x[3],lat:x[4],lon:x[5]});if(UI.panel||UI.cityView)render();mergeTickets()}).catch(()=>{});
  fetch('data/rail.json'+v).then(r=>r.json()).then(d=>{RAILL.push(...railDecode(d.lines||[]));RG=null;RCACHE.clear();drawMap()}).catch(()=>{})}
function boot(){shellInit();load();setTimeout(liveRates,1500);setTimeout(loadData,200);if(typeof readShareHash==='function')readShareHash();
  document.addEventListener('click',onClick);
  // the Where / When / Who bar opens on hover or a click and folds back to one line when you leave it
  {const p=$('.pill');p.addEventListener('mouseleave',()=>p.classList.remove('open'));document.addEventListener('pointerdown',e=>{if(!e.target.closest('.pill'))p.classList.remove('open')})}
  initMap();initItinDrag();
  // on a phone, typing shows only the line and its days, right on the keyboard; the tiles come back a moment after, so a tap on a day still lands
  {const q=$('#qain');let tb=0;if(innerWidth<=820)q.placeholder='Type it: Hotpot 120 CNY Tue 6 19:00';
   q.addEventListener('focus',()=>{clearTimeout(tb);if(innerWidth<=820)document.body.classList.add('qtyping')});
   q.addEventListener('blur',()=>{clearTimeout(tb);tb=setTimeout(()=>{if(document.activeElement!==q)document.body.classList.remove('qtyping')},380)})}
  // the place search, too, leaves the list in view above the keyboard
  {let tp=0;document.addEventListener('focusin',e=>{if(innerWidth<=820&&e.target.matches&&e.target.matches('#side [data-f="q"]')){clearTimeout(tp);$('#side').classList.add('ptyping')}});
   document.addEventListener('focusout',e=>{if(e.target.matches&&e.target.matches('#side [data-f="q"]')){clearTimeout(tp);tp=setTimeout(()=>{const a=document.activeElement;if(!(a&&a.matches&&a.matches('#side [data-f="q"]')))$('#side').classList.remove('ptyping')},380)}})}
  $('#qain').addEventListener('keydown',e=>{if(e.key==='Enter'){const q=e.target;if(!q.value.trim()){shake(q.closest('.qin'));return}quickAdd(q.value);dissolve(q)}});
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='z'&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();undo()}
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!UI.modal&&!document.querySelector('dialog[open]'))openModal('search')}
    // Escape closes one thing, the one on top
    if(e.key==='Escape'&&!document.querySelector('dialog[open],.selpop'))escOne()});
  // a pasted picture is taken even while a text box has focus (a box cannot hold one), so a phone can paste with a long press in any field.
  // Text pasted outside a box is a quick add, as before
  document.addEventListener('paste',e=>{const cd=e.clipboardData||{};let f=[...(cd.files||[])].filter(x=>x.type&&x.type.startsWith('image/'));
    if(!f.length&&cd.items)f=[...cd.items].filter(x=>x.kind==='file'&&x.type&&x.type.startsWith('image/')).map(x=>x.getAsFile()).filter(Boolean);
    if(f.length){e.preventDefault();pastePhotos(f);return}
    const a=document.activeElement;if(a&&(/INPUT|TEXTAREA|SELECT/.test(a.tagName)||a.isContentEditable))return;
    const pd=[...(cd.files||[])].filter(x=>x.type==='application/pdf');if(pd.length){e.preventDefault();tkBook({files:pd});return}
    const t=cd.getData&&cd.getData('text');if(t){quickAdd(t)}});
  // it opens on the whole trip; while you are away, on today
  if(innerWidth<=820)UI.tab='plan';{const t=todayDay();if(t.live){UI.day=t.d;UI.scope='day'}}
  render();fitTrip();mobileTab();setTimeout(mergeTickets,0);
  setTimeout(()=>{if(typeof stayLocateAll==='function')stayLocateAll()},4000);
  {const BUILD='__BUILD__';let last=0;const chk=()=>{if(document.visibilityState!=='visible'||Date.now()-last<30000||location.protocol!=='https:'||/INPUT|SELECT|TEXTAREA/.test((document.activeElement||{}).tagName||''))return;last=Date.now();
    fetch('version.json?'+last,{cache:'no-store'}).then(r=>r.ok?r.json():null).then(v=>{if(v&&v.build&&v.build!==BUILD&&sessionStorage.bld!==v.build){sessionStorage.bld=v.build;location.reload()}}).catch(()=>{})};
   document.addEventListener('visibilitychange',chk);setInterval(chk,300000);setTimeout(chk,4000)}
  if('serviceWorker' in navigator&&location.protocol==='https:'){const had=!!navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{});navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!sessionStorage.swr){sessionStorage.swr=1;location.reload()}})}
  if(typeof SYNC!=='undefined'&&SYNC.start)SYNC.start();tkStart();
  keyWatch();netWatch();whoWatch();bootDone();
}
ACT.wpadd=wpAdd;

// Install on phones: where Chrome hands over its install prompt, one tap installs; elsewhere (iPhone, or a page opened
// inside another app) the button shows the steps instead
const INST={ev:null,ios:/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)};
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function instBtn(){const b=$('#hInstall');if(!b)return;if(!b.firstChild)b.innerHTML=ic('download',15,2.4)+'<span>Install</span>';
  b.classList.toggle('hide',installed()||!matchMedia('(pointer:coarse)').matches)}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();INST.ev=e;instBtn()});
addEventListener('appinstalled',()=>{INST.ev=null;instBtn()});
ACT.install=()=>{if(INST.ev){const e=INST.ev;INST.ev=null;e.prompt();e.userChoice.finally(instBtn);return}openModal('install')};
instBtn();

// phone keyboard: keep sheets above it
if(window.visualViewport){const vv=visualViewport;const kb=()=>{const k=Math.max(0,innerHeight-vv.height-vv.offsetTop);document.documentElement.style.setProperty('--kb',k+'px');document.documentElement.style.setProperty('--vvh',vv.height+'px')};vv.addEventListener('resize',kb);vv.addEventListener('scroll',kb);kb()}
document.addEventListener('pointerdown',e=>{if(UI.menu&&innerWidth<=820&&!e.target.closest('#menu,.tools'))ACT.menu()},true);
// a stack of photos: zoom in until its photos stand apart
Object.assign(ACT,{phzoom:t=>{const its=t.dataset.ids.split(',').map(id=>T.items.find(i=>i.id===id)).filter(Boolean);if(!its.length)return;
  const w=its.map(i=>wxy(i.lon,i.lat)),cx=w.reduce((s,p)=>s+p[0],0)/w.length,cy=w.reduce((s,p)=>s+p[1],0)/w.length;
  // zoom until the closest two are about 70 px apart, as far as the map goes
  let dmin=1;for(let a=0;a<w.length;a++)for(let b=a+1;b<w.length;b++)dmin=Math.min(dmin,Math.hypot(w[a][0]-w[b][0],w[a][1]-w[b][1])||1);
  camTo(clamp(Math.log2(70/(256*dmin)),MAP.z+1,16),cx,cy,520)}});
