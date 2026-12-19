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
  const stay=T.items.find(i=>i.kind==='stay'&&i.city===c.id&&isChosen(i)&&i.lat);const out=stay?[stay,...its]:its;
  // arriving that day by train or plane: start from the station or airport
  const arr=T.items.find(i=>(i.kind==='train'||i.kind==='flight')&&(!i.grp||isChosen(i))&&dayOfItem(i)===d&&i.to&&(STA.get(i.to)||AP.get(i.to))&&km(STA.get(i.to)||AP.get(i.to),c)<80);
  if(arr){const P=STA.get(arr.to)||AP.get(arr.to);const t=toMin(arr.t)!=null?toHHMM(toMin(arr.t)+(arr.dur||0)):null;
    out.unshift({id:arr.id,title:P.name,lat:P.lat,lon:P.lon,kind:arr.kind,t,arrival:true})}
  return out}
function cvPx(lon,lat){const el=$('#city');const W=el.clientWidth,H=el.clientHeight,n=TS*2**CV.z;return [(lx(lon)-CV.x)*n+W/2,(ly(lat)-CV.y)*n+H/2]}
function legs(){const s=dayStops();const out=[];for(let k=1;k<s.length;k++){const a=s[k-1],b=s[k];const key=a.lat.toFixed(4)+','+a.lon.toFixed(4)+';'+b.lat.toFixed(4)+','+b.lon.toFixed(4);const straight=km(a,b);
  const mode=b.go||(straight<2?'walk':'didi');const r=RTCACHE[(mode==='walk'?'f':'c')+key];
  const dist=r&&r.km||straight*1.3;const min=mode==='walk'?(r&&r.min||dist/4.6*60):mode==='metro'?dist/30*60+12:(r&&r.min||dist/24*60+4);
  out.push({a,b,key,mode,dist,min,geo:r&&r.geo,routed:!!r})}return out}
// DiDi: travel-guide ranges, not DiDi's official card. Classes multiply the fare; a car takes 4 (XL 6).
const DCLS={express:['Express',1,4],premier:['Premier',1.6,4],xl:['XL · 6 seats',1.4,6]};
function didiCfg(){T.didi=T.didi||{cls:'express',km:[1.5,2.5],min:[.3,.5]};return T.didi}
function didiCNY(L){const g=didiCfg(),m=DCLS[g.cls][1];const lo=(8+L.dist*g.km[0]+L.min*g.min[0])*m,hi=(10+L.dist*g.km[1]+L.min*g.min[1])*m;return [lo,hi,hi*1.8]}
function riders(){return T.didi&&T.didi.riders||nPeople()}
// Japan has no DiDi: a taxi there starts at ¥500 and runs about ¥400 a km (yen); its metro is ¥180–330 a ride
function legJP(L){const c=cityById(L.b.city);return !!(c&&c.country==='Japan')}
function taxiYen(L){const lo=500+L.dist*380,hi=500+L.dist*440+L.min*15;return [lo,hi,hi*1.25]}
function legCost(L){const jp=legJP(L),cur=jp?'JPY':'CNY';if(L.mode==='walk')return {cny:0,cur,each:0,yuan:'free'};
  if(L.mode==='metro'){const y=jp?(L.dist<6?180:L.dist<16?260:330):(L.dist<6?3:L.dist<16?5:7);return {cny:y,cur,each:y*rate(cur),txt:'¥'+y+' each',yuan:'¥'+y+' each'}}
  const [lo,hi]=jp?taxiYen(L):didiCNY(L);const r=riders(),cars=Math.ceil(r/(jp?4:DCLS[didiCfg().cls][2]));const each=hi*cars*rate(cur)/r;
  return {cny:hi*cars,cur,each,lo:lo*cars,txt:'¥'+Math.round(lo)+'–'+Math.round(hi)+(cars>1?' × '+cars+' cars':'')+' · split by '+r,yuan:'¥'+Math.round(lo*cars)+'–'+Math.round(hi*cars)}}
// the same ride taken another way: its time and price, for the choice in the panel
function legAs(L,m){if(m===L.mode)return L;const r=RTCACHE[(m==='walk'?'f':'c')+L.key],dist=r&&r.km||km(L.a,L.b)*1.3;
  return {...L,mode:m,dist,min:m==='walk'?(r&&r.min||dist/4.6*60):m==='metro'?dist/30*60+12:(r&&r.min||dist/24*60+4)}}
function fetchRoutes(){for(const L of legs()){if(L.mode==='metro'||L.routed)continue;const k=(L.mode==='walk'?'f':'c')+L.key;if(RTCACHE[k]!==undefined)continue;RTCACHE[k]=null;
  const prof=L.mode==='walk'?'routed-foot/route/v1/foot':'routed-car/route/v1/driving';
  fetch(`https://routing.openstreetmap.de/${prof}/${L.a.lon},${L.a.lat};${L.b.lon},${L.b.lat}?overview=full&geometries=geojson`).then(r=>r.json()).then(j=>{const rt=j.routes&&j.routes[0];if(!rt)return;
    RTCACHE[k]={km:rt.distance/1000,min:rt.duration/60*(L.mode==='walk'?1:1.25),geo:rt.geometry.coordinates};if(UI.cityView)renderCity(),UI.panel==='ride'&&($('#side').innerHTML=renderPanel())}).catch(()=>{})}}
function renderCity(){const el=$('#city');const c=cityById(UI.cityView);if(!c){el.classList.add('hide');return}el.classList.remove('hide');
  const W=el.clientWidth,H=el.clientHeight,n=2**CV.z,cx=CV.x*n*TS-W/2,cy=CV.y*n*TS-H/2;let tiles='';
  for(let tx=Math.floor(cx/TS);tx<=Math.floor((cx+W)/TS);tx++)for(let ty=Math.floor(cy/TS);ty<=Math.floor((cy+H)/TS);ty++){if(ty<0||ty>=n)continue;const wx=((tx%n)+n)%n;
    tiles+=`<img class="tile" alt="" referrerpolicy="strict-origin-when-cross-origin" src="https://tile.openstreetmap.org/${CV.z}/${wx}/${ty}.png" style="left:${Math.round(tx*TS-cx)}px;top:${Math.round(ty*TS-cy)}px">`}
  const st=dayStops(),L=legs();const col={walk:'#16A34A',didi:'#E8590C',metro:'#4F46E5'};
  const paths=L.map((g,k)=>{const pts=(g.geo||[[g.a.lon,g.a.lat],[g.b.lon,g.b.lat]]).map(p=>cvPx(p[0],p[1]).map(v=>v.toFixed(1)).join(',')).join(' ');
    return `<polyline points="${pts}" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pts}" fill="none" stroke="${col[g.mode]}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" ${g.routed||g.mode==='metro'?'':'stroke-dasharray="1 8"'} data-act="leg2" data-k="${k}" style="cursor:pointer;pointer-events:stroke"/>`}).join('');
  const chips=L.map((g,k)=>{const pts=g.geo||[[g.a.lon,g.a.lat],[g.b.lon,g.b.lat]];const m=pts[Math.floor(pts.length/2)];const [x,y]=g.geo?cvPx(m[0],m[1]):cvPx((g.a.lon+g.b.lon)/2,(g.a.lat+g.b.lat)/2);
    const [ax,ay]=cvPx(g.a.lon,g.a.lat),[bx,by]=cvPx(g.b.lon,g.b.lat);if(Math.hypot(ax-bx,ay-by)<120)return '';
    const t=g.mode==='didi'?`${ic('taxi',11,2.2)} DiDi · ${g.dist.toFixed(0)} km · ${Math.round(g.min)} min`:g.mode==='metro'?`${ic('metro',11,2.2)} Metro · ${Math.round(g.min)} min`:`${ic('walk',11,2.2)} ${g.dist.toFixed(1)} km`;
    return `<span class="rlab ${g.mode}" style="left:${x}px;top:${y}px" data-act="leg2" data-k="${k}">${t}</span>`}).join('');
  const pins=st.map((i,k)=>{const [x,y]=cvPx(i.lon,i.lat);const K=KIND[i.kind]||KIND.other;return `<div class="lchip" style="left:${x}px;top:${y}px" data-item="${i.id}" data-hov="${i.id}"><span class="dn" style="background:${i.arrival?'#374151':i.kind==='stay'?K.fg:'#E8590C'}">${i.arrival?ic(i.kind==='flight'?'plane':'train',11,2.4):i.kind==='stay'?ic('bed',11,2.4):k}</span>${esc(i.title)}${i.t?' · '+i.t:''}</div>`}).join('');
  const other=T.items.filter(i=>i.city===c.id&&i.lat&&!st.includes(i)&&i.kind!=='ride').map(i=>{const [x,y]=cvPx(i.lon,i.lat);if(x<-40||y<-40||x>W+40||y>H+40)return '';const K=KIND[i.kind]||KIND.other;
    return `<div class="lchip" style="left:${x}px;top:${y}px;opacity:.8;background:${K.bg};color:${K.fg}" data-item="${i.id}" data-hov="${i.id}" title="${dayOfItem(i)?'Day '+dayOfItem(i):'No date yet'}">${ic(K.icon,11,2.2)}${esc(i.title)}</div>`}).join('');
  const s=cityStarts()[c.id],last=s+Math.max(0,c.nights-1);
  el.innerHTML=tiles+`<svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none">${paths}</svg>${other}${chips}${pins}
   <div class="crumb"><button class="ib" data-act="cityback" aria-label="Back to the trip">${ic('chevl',14,2.6)}</button><b data-act="cityback" style="cursor:pointer">${esc(c.country)}</b><span>/</span><b>${esc(c.name)}</b><span>/</span>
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
PANELS.ride=()=>{const c=cityById(UI.cityView);if(!c)return '';const st=dayStops(),L=legs();const s0=cityStarts()[c.id];const g=didiCfg();
  let sel=UI.form.leg;if(sel==null||!L[sel])sel=L.findIndex(x=>x.mode==='didi');if(sel<0)sel=0;const S=L[sel];
  const tot=L.reduce((s,x)=>s+legCost(x).each,0),tmin=L.reduce((s,x)=>s+x.min,0);const r=riders();
  const days=Array.from({length:Math.max(1,c.nights+1)},(_,k)=>s0+k).filter(d=>d<=tripDays());
  const jp=c.country==='Japan',cur=jp?'JPY':'CNY',nm={walk:['walk','Walk'],didi:['taxi',jp?'Taxi':'DiDi'],metro:['metro','Metro']};
  // the ride picked in the list: the three ways to take it, each with its time and price, then how the car fare is worked out
  let det='';if(S){det=`<div class="sl rsl">Ride ${sel+1} · ${esc(S.a.title)} → ${esc(S.b.title)}</div>
    <div class="rways">${['walk','metro','didi'].map(m=>{const v=legAs(S,m),co=legCost(v);return `<button class="${S.mode===m?'on':''}" data-act="gomode" data-id="${S.b.id}" data-m="${m}" aria-pressed="${S.mode===m}">${ic(nm[m][0],15,2.2)}<b>${nm[m][1]}</b><small>${Math.round(v.min)} min · ${co.yuan}</small></button>`}).join('')}</div>`;
    if(S.mode==='didi'){const [lo,hi,sg]=jp?taxiYen(S):didiCNY(S);const cars=Math.ceil(r/(jp?4:DCLS[g.cls][2]));const mx=sg*cars;
    det+=(jp?'':`<div class="segs">${Object.entries(DCLS).map(([k,v])=>`<button class="${g.cls===k?'on':''}" data-act="dcls" data-v="${k}">${v[0]}</button>`).join('')}</div>
    <div class="frow">${fd('Per km (¥)',`<input data-dd="km" value="${g.km[0]} – ${g.km[1]}">`)}${fd('Per minute (¥)',`<input data-dd="min" value="${g.min[0]} – ${g.min[1]}">`)}${fd('Riders',`<input data-dd="riders" value="${r}">`)}</div>`)+`
    <div class="est"><div class="fdl"><span class="k">${jp?'Taxi meter · estimate':'Optimistic'}</span><b class="estv">¥${Math.round(lo*cars)}</b></div>
      <div class="dbar"><i style="width:${lo/sg*100}%"></i><i class="hi" style="width:${(hi-lo)/sg*100}%"></i></div>
      <div class="fdl k"><span>¥${Math.round(lo*cars)} ${jp?'light traffic':'optimistic'}</span><span class="estr">¥${Math.round(hi*cars)} typical</span><span>¥${Math.round(mx)} ${jp?'late at night':'with 1.8× surge'}</span></div>
      <div class="fdl estt"><span>${fmtN(lo*cars*rate(cur))} – ${fmtN(hi*cars*rate(cur))} COP</span><b>${fmtN(lo*cars*rate(cur)/r)} – ${fmtN(hi*cars*rate(cur)/r)} each</b></div></div>
    ${cars>1?`<div class="k">${cars} cars</div>`:''}`}}
  return phd('taxi','#FEF3C7','#92400E','Getting around · '+esc(c.name),'Day '+UI.day)+`<div class="pbody">
  <div class="segs">${days.map(d=>`<button class="${UI.day===d?'on':''}" data-act="rday" data-d="${d}">Day ${d}</button>`).join('')}</div>
  ${st.length<2?`<div class="empty">${ic('pin',24)}<b>${st.length?'Only one stop on this day':'No stops with a place on this day'}</b>Add places to Day ${UI.day} and the routes between them show up here.</div>`:''}
  ${L.map((x,k)=>{const co=legCost(x);const n=nm[x.mode];return `<div class="dleg ${sel===k?'on':''}" data-hov="${x.b.id}" data-act="leg2" data-k="${k}"><span class="dn">${k+1}</span><div class="dlt"><b>${esc(x.a.title)} → ${esc(x.b.title)}</b><small>${x.dist.toFixed(1)} km · ${Math.round(x.min)} min${x.mode==='walk'&&x.dist<1.5?' · short ride saves little':''}</small></div>
    <span class="mbadge ${x.mode}">${ic(n[0],12,2.2)} ${n[1]}</span><span class="dp">${co.yuan}</span></div>`}).join('')}
  <button class="addrow" data-act="panel" data-p="place" data-arg="${c.id}" style="margin:0;width:auto">${ic('plus',14,2.4)} Add a stop</button>
  ${det}
  ${L.length?`<div class="sl rsl">Directions on your phone</div>${st.slice(1).map((i,k)=>`<div class="fdl"><span>${esc(i.title)}</span><a class="chip" style="margin-left:auto" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&origin=${st[k].lat},${st[k].lon}&destination=${i.lat},${i.lon}&travelmode=${L[k].mode==='walk'?'walking':L[k].mode==='metro'?'transit':'driving'}">Google</a><a class="chip" target="_blank" rel="noopener" href="https://uri.amap.com/navigation?from=${st[k].lon},${st[k].lat}&to=${i.lon},${i.lat},${encodeURIComponent(i.local||i.title)}&mode=${L[k].mode==='walk'?'walk':L[k].mode==='metro'?'bus':'car'}">Amap</a></div>`).join('')}`:''}
  </div>
  ${L.length?`<div class="pfoot"><div><div class="k">Day ${UI.day} rides · split by ${r} · ${Math.round(tmin)} min moving</div><b>${fmtN(tot)}</b> <span class="k">each · typical</span></div><span style="margin-left:auto"></span><button class="pri" data-act="saverides">Save to Day ${UI.day}</button></div>`:''}`};
Object.assign(ACT,{cityback:()=>{UI.cityView=null;if(UI.panel==='ride')UI.panel=null;render();fitTrip()},
  cday:t=>{UI.day+=+t.dataset.d;const st=dayStops();if(st.length)cvFit(st);UI.form={};render()},
  czin:()=>{const el=$('#city');cvZoom(el.clientWidth/2,el.clientHeight/2,1)},czout:()=>{const el=$('#city');cvZoom(el.clientWidth/2,el.clientHeight/2,-1)},
  gomode:t=>{const i=T.items.find(x=>x.id===t.dataset.id);change(()=>i.go=t.dataset.m)},
  leg2:t=>{UI.form.leg=+t.dataset.k;$('#side').innerHTML=renderPanel()},
  rday:t=>{UI.day=+t.dataset.d;UI.form={};const st=dayStops();if(st.length)cvFit(st);render()},
  dcls:t=>{change(()=>didiCfg().cls=t.dataset.v)},
  saverides:()=>{const L=legs();change(()=>{T.items=T.items.filter(i=>!(i.kind==='ride'&&i.legOf&&dayOfItem(i)===UI.day));
    for(const g of L){if(g.mode==='walk')continue;const co=legCost(g);const t0=toMin(g.b.t);const it=newItem({kind:'ride',title:(g.mode==='metro'?'Metro':legJP(g)?'Taxi':'DiDi')+' → '+g.b.title,city:g.b.city,lat:g.b.lat,lon:g.b.lon,price:Math.round(co.cny),cur:co.cur,per:g.mode==='metro'?'each':'total',
      sub:g.dist.toFixed(1)+' km · '+Math.round(g.min)+' min',t:t0!=null?toHHMM(Math.max(0,t0-Math.round(g.min))):null,dur:Math.round(g.min)});it.dOff=g.b.dOff;it.legOf=g.b.id;it.status='chosen';T.items.push(it)}},{text:'saved the rides for Day '+UI.day});toast('Rides saved to Day '+UI.day,true)}});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.dd;if(!k)return;const g=didiCfg();const v=e.target.value;
  if(k==='riders'){const n=parseInt(v);if(n>0)change(()=>g.riders=n);return}
  const m=v.match(/([\d.]+)\s*[–-]\s*([\d.]+)/)||v.match(/([\d.]+)/);if(!m)return;const a=+m[1],b=+(m[2]||m[1]);change(()=>g[k]=[Math.min(a,b),Math.max(a,b)])});

// ---------- the way in from the airport ----------
// A flight that lands at an airport that is not the first city's own (Haneda for Tokyo) leaves a dashed line on the map.
// Its pill, the airport or Getting there in the sheet show the ways into the city with the same estimates as the rides
// between stops (by distance), and one tap puts the ride on the day you land, 45 minutes after landing.
const apShort=c=>{const a=AP.get(c);if(!a)return c;return a.name.replace(a.city,'').replace(/\b(International|Airport)\b/g,'').replace(/\s+/g,' ').trim()||c};
function getIn(){const S=typeof standIn==='function'&&standIn();if(!S||!S.next||S.next.lat==null)return null;const c=S.next,A=mvArr(S.end);if(!A)return null;
  const day=dayOfItem(S.end)+A.dp,at=Math.min((A.e%1440+1440)%1440+45,23*60+30);
  const a={lat:S.lat,lon:S.lon},b={lat:c.lat,lon:c.lon,city:c.id,title:c.name},dist=km(a,b)*1.3;
  const ways=['metro','didi'].map(m=>{const L={a,b,mode:m,dist,min:m==='metro'?dist/30*60+12:dist/24*60+4};return {m,L,co:legCost(L)}});
  const done=T.items.find(i=>i.kind==='ride'&&i.apIn===S.ap&&i.city===c.id);
  return {S,c,day,land:A.t,at,ways,done,ap:apShort(S.ap)}}
const giName=(m,c)=>m==='metro'?(c.country==='Japan'?'Train and metro':'Metro'):(c.country==='Japan'?'Taxi':'DiDi');
PANELS.getin=()=>{const G=getIn();if(!G)return phd('train',KIND.train.bg,KIND.train.fg,'The way in','')+`<div class="pbody"><div class="empty">${ic('plane',22)}<b>Every flight lands in a city of the trip</b>Nothing to plan from the airport.</div></div>`;
  const when=fmtDay(G.day,{weekday:'short',day:'numeric',month:'short'});
  return phd('train',KIND.train.bg,KIND.train.fg,esc(G.ap)+' → '+esc(G.c.name),'You land '+esc(when)+' at '+G.land)+`<div class="pbody">
  <div class="sl">Ways into ${esc(G.c.name)} · about ${Math.round(G.ways[0].L.dist)} km</div><div class="plist2">${G.ways.map(w=>{const K=w.m==='metro'?KIND.train:KIND.ride,on=G.done&&G.done.giMode===w.m;
    return `<div class="pres2"><span class="prow"><span class="ptile none" style="background:${K.bg};color:${K.fg}">${ic(w.m==='metro'?'train':'taxi',20,1.8)}</span><span class="ptx"><b>${giName(w.m,G.c)}</b><small>about ${Math.round(w.L.min)} min · ${esc(w.co.txt)} · estimate</small><em>${on?'On '+esc(fmtDay(G.day,{weekday:'short',day:'numeric'}))+' at '+G.done.t:'≈ '+fmtN(w.co.each)+' COP each'}</em></span></span><button class="pplus${on?' ok':''}" data-act="getinadd" data-m="${w.m}" aria-label="${on?'Added':'Put '+giName(w.m,G.c)+' on '+esc(when)}">${ic(on?'check':'plus',18,2.6)}</button></div>`}).join('')}</div>
  <div class="hint keep">${ic('info',13)}<span>Estimates from the distance, as for the rides between stops. The + puts it on ${esc(when)} at ${toHHMM(G.at)}, 45 minutes after you land; check the fare before you go.</span></div></div>`};
Object.assign(ACT,{getinadd:t=>{const G=getIn();if(!G)return;const w=G.ways.find(x=>x.m===t.dataset.m);if(!w)return;const co=w.co,nm=giName(w.m,G.c);
  const it=newItem({kind:'ride',title:nm+' · '+G.ap+' → '+G.c.name,city:G.c.id,lat:G.c.lat,lon:G.c.lon,price:Math.round(co.cny),cur:co.cur,per:w.m==='metro'?'each':'total',
    sub:Math.round(w.L.dist)+' km · about '+Math.round(w.L.min)+' min · estimate',t:toHHMM(G.at),dur:Math.round(w.L.min)});
  it.apIn=G.S.ap;it.giMode=w.m;it.status='chosen';it.dOff=Math.max(0,G.day-cityStarts()[G.c.id]);
  change(()=>{T.items=T.items.filter(i=>!(i.kind==='ride'&&i.apIn===G.S.ap&&i.city===G.c.id));T.items.push(it)},{text:'planned the way in from '+G.ap,ref:it.id});
  toast(nm+' on '+fmtDay(G.day,{weekday:'short',day:'numeric'})+' at '+it.t,true)}});
