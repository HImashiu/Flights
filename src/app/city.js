// ---------- city view: a real street map (OpenStreetMap) with the day's stops and how to get between them ----------
const CV={id:null,z:13,x:0,y:0};const RTCACHE={};const TS=256;
const lx=lon=>(lon+180)/360, ly=lat=>{const s=Math.sin(lat*Math.PI/180);return .5-Math.log((1+s)/(1-s))/(4*Math.PI)};
function openCity(id){const c=cityById(id);if(!c)return;UI.cityView=id;UI.view='map';const s=cityStarts()[id];if(UI.day<s||UI.day>s+Math.max(0,c.nights-1))UI.day=s;
  const st=dayStops();const pts=st.length?st:[c];cvFit(pts);UI.panel='ride';UI.form={};render()}
function cvFit(pts){const el=$('#city');const W=el.clientWidth||innerWidth,H=el.clientHeight||innerHeight;const xs=pts.map(p=>lx(p.lon)),ys=pts.map(p=>ly(p.lat));
  const dx=Math.max(...xs)-Math.min(...xs),dy=Math.max(...ys)-Math.min(...ys);let z=15;while(z>10&&(dx*TS*2**z>W-520||dy*TS*2**z>H-260))z--;
  CV.z=z;CV.x=(Math.max(...xs)+Math.min(...xs))/2;CV.y=(Math.max(...ys)+Math.min(...ys))/2;const side=UI.panel||UI.sheet?200:0;CV.x+=side/(TS*2**z)}
function dayStops(){const c=cityById(UI.cityView);if(!c)return[];const d=UI.day;
  const its=T.items.filter(i=>dayOfItem(i)===d&&i.lat&&i.kind!=='ride'&&i.kind!=='flight'&&i.kind!=='train'&&(!i.grp||isChosen(i))&&i.kind!=='stay').sort((a,b)=>(toMin(a.t)??9999)-(toMin(b.t)??9999));
  const stay=T.items.find(i=>i.kind==='stay'&&i.city===c.id&&isChosen(i)&&i.lat);return stay?[stay,...its]:its}
function cvPx(lon,lat){const el=$('#city');const W=el.clientWidth,H=el.clientHeight,n=TS*2**CV.z;return [(lx(lon)-CV.x)*n+W/2,(ly(lat)-CV.y)*n+H/2]}
function legs(){const s=dayStops();const out=[];for(let k=1;k<s.length;k++){const a=s[k-1],b=s[k];const key=a.lat.toFixed(4)+','+a.lon.toFixed(4)+';'+b.lat.toFixed(4)+','+b.lon.toFixed(4);const straight=km(a,b);
  const mode=b.go||(straight<1.4?'walk':'didi');const r=RTCACHE[(mode==='walk'?'f':'c')+key];
  const dist=r&&r.km||straight*1.3;const min=mode==='walk'?(r&&r.min||dist/4.6*60):mode==='metro'?dist/30*60+12:(r&&r.min||dist/24*60+4);
  out.push({a,b,key,mode,dist,min,geo:r&&r.geo,routed:!!r})}return out}
function didiCNY(L){const lo=8+L.dist*1.5+L.min*.3,hi=10+L.dist*2.5+L.min*.5;return [lo,hi]}
function legCost(L){if(L.mode==='walk')return {cny:0,each:0};if(L.mode==='metro'){const y=L.dist<6?3:L.dist<16?5:7;return {cny:y,each:y*rate('CNY'),txt:'¥'+y+' each'}}
  const [lo,hi]=didiCNY(L);const n=nPeople();return {cny:hi,each:hi*rate('CNY')/n,txt:'¥'+Math.round(lo)+'–'+Math.round(hi)+' · split by '+n}}
function fetchRoutes(){for(const L of legs()){if(L.mode==='metro'||L.routed)continue;const k=(L.mode==='walk'?'f':'c')+L.key;if(RTCACHE[k]!==undefined)continue;RTCACHE[k]=null;
  const prof=L.mode==='walk'?'routed-foot/route/v1/foot':'routed-car/route/v1/driving';
  fetch(`https://routing.openstreetmap.de/${prof}/${L.a.lon},${L.a.lat};${L.b.lon},${L.b.lat}?overview=full&geometries=geojson`).then(r=>r.json()).then(j=>{const rt=j.routes&&j.routes[0];if(!rt)return;
    RTCACHE[k]={km:rt.distance/1000,min:rt.duration/60*(L.mode==='walk'?1:1.25),geo:rt.geometry.coordinates};if(UI.cityView)renderCity(),UI.panel==='ride'&&($('#side').innerHTML=renderPanel())}).catch(()=>{})}}
function renderCity(){const el=$('#city');const c=cityById(UI.cityView);if(!c){el.classList.add('hide');return}el.classList.remove('hide');
  const W=el.clientWidth,H=el.clientHeight,n=2**CV.z,cx=CV.x*n*TS-W/2,cy=CV.y*n*TS-H/2;let tiles='';
  for(let tx=Math.floor(cx/TS);tx<=Math.floor((cx+W)/TS);tx++)for(let ty=Math.floor(cy/TS);ty<=Math.floor((cy+H)/TS);ty++){if(ty<0||ty>=n)continue;const wx=((tx%n)+n)%n;
    tiles+=`<img class="tile" alt="" src="https://tile.openstreetmap.org/${CV.z}/${wx}/${ty}.png" style="left:${Math.round(tx*TS-cx)}px;top:${Math.round(ty*TS-cy)}px">`}
  const st=dayStops(),L=legs();const col={walk:'#16A34A',didi:'#E8590C',metro:'#4F46E5'};
  const paths=L.map((g,k)=>{const pts=(g.geo||[[g.a.lon,g.a.lat],[g.b.lon,g.b.lat]]).map(p=>cvPx(p[0],p[1]).map(v=>v.toFixed(1)).join(',')).join(' ');
    return `<polyline points="${pts}" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pts}" fill="none" stroke="${col[g.mode]}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" ${g.routed||g.mode==='metro'?'':'stroke-dasharray="1 8"'} data-act="leg2" data-k="${k}" style="cursor:pointer;pointer-events:stroke"/>`}).join('');
  const pins=st.map((i,k)=>{const [x,y]=cvPx(i.lon,i.lat);const K=KIND[i.kind]||KIND.other;return `<div class="lchip" style="left:${x}px;top:${y}px" data-item="${i.id}" data-hov="${i.id}"><span class="dn" style="background:${k===0&&i.kind==='stay'?K.fg:'#E8590C'}">${k===0&&i.kind==='stay'?ic('bed',11,2.4):k}</span>${esc(i.title)}${i.t?' · '+i.t:''}</div>`}).join('');
  const other=T.items.filter(i=>i.city===c.id&&i.lat&&!st.includes(i)&&i.kind!=='ride').map(i=>{const [x,y]=cvPx(i.lon,i.lat);if(x<-40||y<-40||x>W+40||y>H+40)return '';const K=KIND[i.kind]||KIND.other;
    return `<div class="lchip" style="left:${x}px;top:${y}px;opacity:.8;background:${K.bg};color:${K.fg}" data-item="${i.id}" data-hov="${i.id}" title="${dayOfItem(i)?'Day '+dayOfItem(i):'No date yet'}">${ic(K.icon,11,2.2)}${esc(i.title)}</div>`}).join('');
  const s=cityStarts()[c.id],last=s+Math.max(0,c.nights-1);
  el.innerHTML=tiles+`<svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none">${paths}</svg>${other}${pins}
   <div class="crumb"><button class="ib" data-act="cityback" aria-label="Back to the trip">${ic('chevl',14,2.6)}</button><b data-act="cityback" style="cursor:pointer">Trip</b><span>/</span><b>${esc(c.name)}</b><span>/</span>
   <button class="ib" data-act="cday" data-d="-1" ${UI.day<=s?'disabled':''} aria-label="Day before">${ic('chevl',13,2.6)}</button><b>Day ${UI.day} · ${fmtDay(UI.day,{weekday:'short',day:'numeric',month:'short'})}</b><button class="ib" data-act="cday" data-d="1" ${UI.day>=last?'disabled':''} aria-label="Next day">${ic('chevr',13,2.6)}</button></div>
   <div class="zoom" style="position:absolute;right:16px;bottom:96px;display:flex;flex-direction:column;gap:6px;z-index:8"><button class="tb" data-act="czin" aria-label="Zoom in">${ic('plus',16)}</button><button class="tb" data-act="czout" aria-label="Zoom out">${ic('minus',16)}</button></div>
   <div style="position:absolute;right:6px;bottom:4px;font-size:10px;background:rgba(255,255,255,.85);padding:1px 6px;border-radius:4px;z-index:8">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors · routes FOSSGIS</div>`;
  fetchRoutes()}
function cvZoom(px,py,dz){const el=$('#city');const W=el.clientWidth,H=el.clientHeight;const n=TS*2**CV.z;const lxp=CV.x+(px-W/2)/n,lyp=CV.y+(py-H/2)/n;
  CV.z=clamp(CV.z+dz,3,18);const n2=TS*2**CV.z;CV.x=lxp-(px-W/2)/n2;CV.y=lyp-(py-H/2)/n2;renderCity()}
function initCity(){const el=$('#city');let drag=null;
  el.addEventListener('pointerdown',e=>{if(e.target.closest('.crumb,.zoom,.lchip,a,button'))return;drag={x:e.clientX,y:e.clientY,cx:CV.x,cy:CV.y};el.setPointerCapture(e.pointerId)});
  el.addEventListener('pointermove',e=>{if(!drag)return;const n=TS*2**CV.z;CV.x=drag.cx-(e.clientX-drag.x)/n;CV.y=drag.cy-(e.clientY-drag.y)/n;
    if(!el._raf)el._raf=requestAnimationFrame(()=>{el._raf=0;renderCity()})});
  el.addEventListener('pointerup',()=>drag=null);
  let acc=0;el.addEventListener('wheel',e=>{e.preventDefault();acc+=e.deltaY;if(Math.abs(acc)>60){const r=el.getBoundingClientRect();cvZoom(e.clientX-r.left,e.clientY-r.top,acc<0?1:-1);acc=0}},{passive:false});
  el.addEventListener('dblclick',e=>{if(e.target.closest('.lchip,.crumb'))return;const r=el.getBoundingClientRect();cvZoom(e.clientX-r.left,e.clientY-r.top,1)})}
// the panel next to the city map: how to get from stop to stop, and what it costs
PANELS.ride=()=>{const c=cityById(UI.cityView);if(!c)return '';const st=dayStops(),L=legs();const sel=UI.form.leg;
  const tot=L.reduce((s,g)=>s+legCost(g).each,0),tmin=L.reduce((s,g)=>s+g.min,0);
  const saved=T.items.filter(i=>i.kind==='ride'&&dayOfItem(i)===UI.day&&i.legOf);
  return phd('taxi','#FEF3C7','#92400E','Getting around','Day '+UI.day+' in '+c.name+' · walk, DiDi or metro between stops')+`<div class="pbody">
  ${st.length<2?`<div class="empty">${ic('pin',24)}<b>${st.length?'Only one stop on this day':'No stops with a place on this day'}</b>Add places to Day ${UI.day} (Add a place, or drag an idea onto the day) and the routes between them show up here.<button class="pri sm" data-act="panel" data-p="place" data-arg="${c.id}" style="margin-top:8px">Add a place</button></div>`:''}
  ${L.map((g,k)=>{const co=legCost(g);return `<div class="dleg ${sel===k?'on':''}" data-hov="${g.b.id}"><span class="dn">${k+1}</span><div class="dlt"><b>${esc(g.a.title)} → ${esc(g.b.title)}</b><small>${g.dist.toFixed(1)} km · ${Math.round(g.min)} min${g.routed?'':' · straight-line estimate'}${co.txt?' · '+co.txt:''}</small></div>
    <div class="dmode">${[['walk','walk'],['didi','taxi'],['metro','metro']].map(([m,i])=>`<button class="${g.mode===m?'on':''}" data-act="gomode" data-id="${g.b.id}" data-m="${m}" title="${m==='didi'?'DiDi':m[0].toUpperCase()+m.slice(1)}" aria-label="${m}">${ic(i,12,2.2)}</button>`).join('')}</div><span class="dp">${co.each?fmtN(co.each):'free'}</span></div>`}).join('')}
  ${L.length?`<div class="est"><div class="fdl"><b>Moving around Day ${UI.day}</b><b style="margin-left:auto">${fmtN(tot)} each</b></div><div class="k">${Math.round(tmin)} min in transit · DiDi prices are estimates (¥8–10 start, ¥1.5–2.5 a km, ¥0.3–0.5 a minute) and can be up to 1.8× at rush hour or in rain</div>
    <button class="pri sm" data-act="saverides" style="align-self:flex-start">${ic('plus',12,2.4)} ${saved.length?'Update':'Save'} the rides in the trip sheet</button></div>`:''}
  ${saved.length?`<div class="k">${saved.length} ride${saved.length>1?'s':''} saved on Day ${UI.day}: they count in the budget as “Getting around”.</div>`:''}
  <div class="sl">Directions on your phone</div>${st.slice(1).map((i,k)=>`<div class="fdl"><span>${esc(i.title)}</span><a class="chip" style="margin-left:auto" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&origin=${st[k].lat},${st[k].lon}&destination=${i.lat},${i.lon}&travelmode=${L[k].mode==='walk'?'walking':L[k].mode==='metro'?'transit':'driving'}">Google</a><a class="chip" target="_blank" rel="noopener" href="https://uri.amap.com/navigation?from=${st[k].lon},${st[k].lat}&to=${i.lon},${i.lat},${encodeURIComponent(i.local||i.title)}&mode=${L[k].mode==='walk'?'walk':L[k].mode==='metro'?'bus':'car'}">Amap</a></div>`).join('')}
  </div>`};
Object.assign(ACT,{cityback:()=>{UI.cityView=null;if(UI.panel==='ride')UI.panel=null;render();fitTrip()},
  cday:t=>{UI.day+=+t.dataset.d;const st=dayStops();if(st.length)cvFit(st);UI.form={};render()},
  czin:()=>{const el=$('#city');cvZoom(el.clientWidth/2,el.clientHeight/2,1)},czout:()=>{const el=$('#city');cvZoom(el.clientWidth/2,el.clientHeight/2,-1)},
  gomode:t=>{const i=T.items.find(x=>x.id===t.dataset.id);change(()=>i.go=t.dataset.m)},
  leg2:t=>{UI.form.leg=+t.dataset.k;$('#side').innerHTML=renderPanel()},
  saverides:()=>{const L=legs();change(()=>{T.items=T.items.filter(i=>!(i.kind==='ride'&&i.legOf&&dayOfItem(i)===UI.day));
    for(const g of L){if(g.mode==='walk')continue;const co=legCost(g);const t0=toMin(g.b.t);const it=newItem({kind:'ride',title:(g.mode==='metro'?'Metro':'DiDi')+' → '+g.b.title,city:g.b.city,lat:g.b.lat,lon:g.b.lon,price:Math.round(co.cny),cur:'CNY',per:g.mode==='metro'?'each':'total',
      sub:g.dist.toFixed(1)+' km · '+Math.round(g.min)+' min',t:t0!=null?toHHMM(Math.max(0,t0-Math.round(g.min))):null,dur:Math.round(g.min)});it.dOff=g.b.dOff;it.legOf=g.b.id;it.status='chosen';T.items.push(it)}},{text:'saved the rides for Day '+UI.day});toast('Rides saved to Day '+UI.day,true)}});
