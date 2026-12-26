// ---------- world map: game-style base map + overlay, pan and zoom ----------
const MAP={z:4.6,cx:0,cy:0,el:null,img:null,ov:null,drag:null,tool:'sel',pen:null,sel:null,hoverCity:null};
const merc=lat=>{const r=lat*Math.PI/180;return (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2};
const wxy=(lon,lat)=>[(lon+180)/360,merc(lat)];
const unmerc=y=>Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI;
// a photo on the map: framed, with a pointer; several close together become a stack with a count; hovering shows it big
function photoBy(i,u){const p=T.people.find(p=>p.id===i.by),n=p?p.name:i.by||'';return n?(/wikimedia|wikipedia/.test(u)?'saved by ':'photo by ')+n:''}
function photoPin(its,x,y){const i=its[0],u=i.photos[0],n=its.reduce((s,i)=>s+i.photos.length,0),big=String(u).replace(/\/\d+px-/,'/500px-'),sm=typeof exSmall==='function'?exSmall(u):u;
  const d=dayOfItem(i),sub=its.length>1?esc(its.slice(1,3).map(i=>i.title).join(', '))+(its.length>3?` and ${its.length-3} more`:''):[esc(photoBy(i,u)),d?'Day '+d:''].filter(Boolean).join(' · ');
  const at=its.length>1?`data-act="phzoom" data-ids="${its.map(i=>i.id).join(',')}"`:`data-item="${i.id}"`;
  const img=v=>`<img src="${esc(typeof exSmall==='function'?exSmall(v):v)}" alt="" loading="lazy" decoding="async">`;
  // in a stack each photo is a card of its own: while the stack shuffles on hover, the photo in front grows into it with its name, as if it were alone
  const cards=its.filter(i=>i.photos&&i.photos.length).slice(0,3),cs=i=>{const v=i.photos[0],dd=dayOfItem(i);return [esc(photoBy(i,v)),dd?'Day '+dd:''].filter(Boolean).join(' · ')};
  const face=its.length>1?`<span class="phs">${cards.map((c,k)=>`<span class="phb phc" data-p="${k}" style="--k:${k}">${img(c.photos[0])}<span class="pht"><b>${esc(c.title)}</b>${cs(c)?`<small>${cs(c)}</small>`:''}</span></span>`).join('')}</span>`
    :`<span class="phb"><img src="${esc(big)}" alt="" loading="lazy" decoding="async" onerror="this.removeAttribute('onerror');this.src='${esc(sm)}'"><span class="pht"><b>${esc(i.title)}</b>${sub?`<small>${sub}</small>`:''}</span></span>`;
  // the pop-up opens upward, or downward when the bars at the top of the map would cover it
  const dn=y-66-(its.length>1?130:90)<(photoPin.top||0)+8;
  // near a side of the map a single photo grows away from it, so its card stays on screen
  // near a side of the map (the tool column, the sheet) a single photo grows away from it, and a fanned stack slides over, so the card stays in view
  const L=(photoPin.l||0)+8,R=(photoPin.r||photoPin.w||1e9)-8;
  const sd=its.length>1?'':x-158<L?' phl':x+158>R?' phr':'',sx=its.length>1?(x-160<L?L-(x-160):x+214>R?R-(x+214):0):0;
  return `<span class="phm${its.length>1?' stk':' one'}${d?' in':''}${dn?' phdn':''}${sd}" style="left:${x}px;top:${y}px${sx?`;--sx:${Math.round(sx)}px`:''}" ${at} aria-label="${esc(its.length>1?its.length+' places with photos':i.title)}">${face}${n>1?`<span class="phn">${n}</span>`:''}</span>`}
// a stack under the mouse deals its front photo to the back every 2.4 s; the CSS grows whichever is in front
let phDeal=null;
function phShuffle(el){clearInterval(phDeal);phDeal=null;document.querySelectorAll('.phm.stk.fan').forEach(e=>e!==el&&e.classList.remove('fan'));if(!el)return;el.classList.add('fan');
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  phDeal=setInterval(()=>{if(!el.isConnected||!el.matches(':hover')){el.classList.remove('fan');clearInterval(phDeal);phDeal=null;return}const cs=[...el.querySelectorAll('.phc')],n=cs.length;cs.forEach(c=>c.dataset.p=(+c.dataset.p+n-1)%n)},2400)}
if(matchMedia('(hover:hover)').matches){document.addEventListener('mouseover',e=>{const s=e.target.closest&&e.target.closest('.phm.stk');if(s&&!s.classList.contains('fan'))phShuffle(s)});
  document.addEventListener('mouseout',e=>{const s=e.target.closest&&e.target.closest('.phm.stk.fan');if(s&&!s.contains(e.relatedTarget))phShuffle(null)})}
function mW(){return 256*Math.pow(2,MAP.z)}
// the camera stays where the base map can follow: MapLibre will not show past the top or bottom of the world, so neither do we
// (zoomed out and panned north, the trip layer used to keep going while the map below it stopped)
// (a place without coordinates must never leave the camera at NaN: it keeps its last good spot instead)
function clampCam(){if(!MAP.el)return;if(![MAP.z,MAP.cx,MAP.cy].every(Number.isFinite))Object.assign(MAP,MAP.good||{z:4.6,cx:.8,cy:.38});
  const W=mW(),m=(MAP.el.offsetHeight||0)/2/W;MAP.cy=m>=.5?.5:clamp(MAP.cy,m,1-m);MAP.good={z:MAP.z,cx:MAP.cx,cy:MAP.cy}}
function scr(lon,lat){const [x,y]=wxy(lon,lat),W=mW(),r=MAP.el.getBoundingClientRect();return [x*W-MAP.cx*W+r.width/2,y*W-MAP.cy*W+r.height/2]}
function unscr(px,py){const W=mW(),r=MAP.el.getBoundingClientRect();const x=MAP.cx+(px-r.width/2)/W,y=MAP.cy+(py-r.height/2)/W;return [x*360-180,unmerc(y)]}
function fitMap(pts,pad=120){pts=pts.filter(p=>Number.isFinite(+p[0])&&Number.isFinite(+p[1])&&p[0]!=null&&p[1]!=null);if(!pts.length)return;const r=MAP.el.getBoundingClientRect();const xs=pts.map(p=>wxy(p[0],p[1]));
  const x0=Math.min(...xs.map(p=>p[0])),x1=Math.max(...xs.map(p=>p[0])),y0=Math.min(...xs.map(p=>p[1])),y1=Math.max(...xs.map(p=>p[1]));
  if(innerWidth<=820){const L=96,R=40,Tp=150,B=200;const w=Math.max(120,r.width-L-R),h=Math.max(120,r.height-Tp-B);
    MAP.z=clamp(Math.log2(Math.min(w/((x1-x0)*256||1),h/((y1-y0)*256||1))),2,9.5);const W=mW();
    MAP.cx=(x0+x1)/2-(L-R)/2/W;MAP.cy=(y0+y1)/2-(Tp-B)/2/W;drawMap();return}
  // in the room left beside the panels and above the line, with a margin for the names that hang off the dots
  const F=mapFree(),m=Math.min(pad*.4,(F.x1-F.x0)/6),w=F.x1-F.x0-2*m,h=F.y1-F.y0-40;
  MAP.z=clamp(Math.log2(Math.min(w/((x1-x0)*256||1),h/((y1-y0)*256||1))),2,9.5);const W=mW();
  MAP.cx=(x0+x1)/2-((F.x0+F.x1)/2-r.width/2)/W;MAP.cy=(y0+y1)/2-((F.y0+F.y1)/2-r.height/2)/W;drawMap()}
const PT=new Map();let PINCH=null;
function initMap(){
  MAP.el=$('#map');MAP.ov=$('#ov');MAP.edges=$('#edges');initBase();
  const el=MAP.el;let moved=false;
  el.addEventListener('pointerdown',e=>{if(e.target.closest('.stn,.btag,.tear,.tgrp,.rpill,.wpin,.wlbl,.epin,.clbl2,.ctag,.phm,.ilbl,.clbl,.ppill,.edgechip,.phm,.npin,.ipin,.xpin,.xpbig,.alabel,.tlabel,.zoom,.tools,.menu,.lpop,.ecard,.side,.bsheet,.ccard'))return;
    if(MAP.tool==='pen'||MAP.tool==='route'||MAP.tool==='area'){MAP.pen=[unscr(e.offsetX,e.offsetY)];MAP.penKind=MAP.tool;el.setPointerCapture(e.pointerId);return}
    if(MAP.tool==='note'||MAP.tool==='pin'||MAP.tool==='text'){const [lon,lat]=unscr(e.offsetX,e.offsetY);addMapThing(MAP.tool,lon,lat);return}
    PT.set(e.pointerId,{x:e.clientX,y:e.clientY});try{el.setPointerCapture(e.pointerId)}catch(_){}
    if(PT.size===2){MAP.drag=null;MAP.ov.style.transform='';moved=true;const [a,b]=[...PT.values()],r=el.getBoundingClientRect();const mx=(a.x+b.x)/2-r.left,my=(a.y+b.y)/2-r.top;
      PINCH={d:Math.hypot(a.x-b.x,a.y-b.y)||1,z:MAP.z,at:unscr(mx,my)};drawMap();return}
    if(PT.size>2)return;
    MAP.drag={x:e.clientX,y:e.clientY,cx:MAP.cx,cy:MAP.cy};moved=false;el.classList.add('drag')});
  el.addEventListener('pointermove',e=>{
    if(MAP.pen){MAP.pen.push(unscr(e.offsetX,e.offsetY));drawPenPreview();return}
    if(PT.has(e.pointerId))PT.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(PINCH&&PT.size>=2){const [a,b]=[...PT.values()],r=el.getBoundingClientRect();const mx=(a.x+b.x)/2-r.left,my=(a.y+b.y)/2-r.top;
      MAP.z=clamp(PINCH.z+Math.log2(Math.hypot(a.x-b.x,a.y-b.y)/PINCH.d),2,18.5);const [wx,wy]=wxy(PINCH.at[0],PINCH.at[1]),W=mW();MAP.cx=wx-(mx-r.width/2)/W;MAP.cy=wy-(my-r.height/2)/W;
      if(!zr)zr=requestAnimationFrame(()=>{zr=0;drawMap()});return}
    if(!MAP.drag)return;const W=mW();const dx=e.clientX-MAP.drag.x,dy=e.clientY-MAP.drag.y;if(Math.abs(dx)+Math.abs(dy)>3)moved=true;
    MAP.cx=MAP.drag.cx-dx/W;MAP.cy=MAP.drag.cy-dy/W;clampCam();placeTerrain();MAP.ov.style.transform=`translate(${dx}px,${((MAP.drag.cy-MAP.cy)*W).toFixed(1)}px)`;drawEdges()});
  const end=e=>{if(MAP.pen){const pts=MAP.pen,kind=MAP.penKind||'pen';MAP.pen=null;const r4=p=>[+p[0].toFixed(4),+p[1].toFixed(4)];
      if(kind==='area'){const a=pts[0],b=pts[pts.length-1];const r=km({lon:a[0],lat:a[1]},{lon:b[0],lat:b[1]});if(r<.05){drawMap();return}ask({title:'Name this area',label:'Name',value:r<15?'Stay around here':'Explore here',ok:'Add'}).then(label=>{if(!label){drawMap();return}
        change(()=>T.drawings.push({id:uid(),by:ME,kind:'area',c:r4(a),r:+r.toFixed(3),label,pts:[r4(a)]}),{text:'marked an area: '+label})});return}
      if(pts.length>2)change(()=>T.drawings.push({id:uid(),by:ME,kind,pts:(kind==='route'?pts.filter((p,k)=>k%3===0||k===pts.length-1):pts).map(r4)}),{text:kind==='route'?'drew a route':'drew on the map'});return}
    PT.delete(e.pointerId);
    if(PINCH){if(PT.size<2){PINCH=null;const rest=[...PT.values()][0];if(rest)MAP.drag={x:rest.x,y:rest.y,cx:MAP.cx,cy:MAP.cy};drawMap()}return}
    if(!MAP.drag)return;MAP.drag=null;el.classList.remove('drag');MAP.ov.style.transform='';drawMap();if(!moved){MAP.sel=null;closeCard();drawMap()}};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  el.addEventListener('wheel',e=>{if(e.target.closest('.side,.bsheet,.menu,.lpop,.ecard'))return;e.preventDefault();zoomAt(e.offsetX,e.offsetY,-e.deltaY*(e.ctrlKey?0.012:0.0025))},{passive:false});
  window.addEventListener('resize',()=>drawMap());
}
let zr=0;function zoomAt(px,py,dz){const [lon,lat]=unscr(px,py);MAP.z=clamp(MAP.z+dz,2,18.5);const [nx,ny]=scr(lon,lat);const W=mW();MAP.cx+=(nx-px)/W;MAP.cy+=(ny-py)/W;
  if(!zr)zr=requestAnimationFrame(()=>{zr=0;drawMap()})}
// the base map: OpenStreetMap vector tiles drawn in the game style; it never takes input, it follows our camera
// (our zoom counts 256 px tiles, MapLibre's 512 px tiles, hence the -1)
function initBase(){if(mapHidden()){MAP.mlWait=1;return}MAP.mlWait=0;if(!window.maplibregl&&!document.getElementById('mlsrc')){const sc=document.createElement('script');sc.src='vendor/maplibre-gl.js';sc.async=true;sc.id='mlsrc';document.head.appendChild(sc)}const go=()=>{if(MAP.ml||!window.maplibregl)return;try{
    const gs=gameStyle(),land=gs.layers[0].paint;gs.layers[0].paint={'background-color':['interpolate',['linear'],['zoom'],5.5,MS.water,7,MS.land]};
    MAP.ml=new maplibregl.Map({container:'base',style:gs,interactive:false,attributionControl:false,fadeDuration:0,maxZoom:19,renderWorldCopies:true,trackResize:false});
    gameImages(MAP.ml);MAP.ml.on('styleimagemissing',()=>{});MAP.ml.on('error',()=>{});MAP.ml.once('load',()=>{MAP.ml.setPaintProperty('bg','background-color',land['background-color']);AVOID.k='';drawMap();metroInit()});placeTerrain()}catch(e){MAP.ml=null}};
  if(window.maplibregl)go();else{const s=document.getElementById('mlsrc');s&&s.addEventListener('load',go)}}
let BSZ='';function placeTerrain(){const m=MAP.ml;if(!m)return;const r=MAP.el.getBoundingClientRect(),k=r.width+'x'+r.height;if(k!==BSZ){BSZ=k;m.resize()}
  // only move the base map when the camera moved: every jumpTo repaints the whole WebGL map
  const [lon,lat]=unscr(r.width/2,r.height/2),c=[((lon+540)%360)-180,clamp(lat,-85,85)],z=Math.max(0,MAP.z-1),ck=c[0].toFixed(6)+','+c[1].toFixed(6)+','+z.toFixed(4);if(ck===placeTerrain.k)return;placeTerrain.k=ck;m.jumpTo({center:c,zoom:z})}

// ---------- rail paths (OSM high-speed lines, from the first version) ----------
const railDecode=L=>L.map(f=>{const c=[];let x=0,y=0;for(let i=0;i<f.length;i+=2){x+=f[i];y+=f[i+1];c.push([x/1000,y/1000])}return c});
const RAILL=railDecode(RAILD.lines||[]);let RG=null;const RCACHE=new Map();
function railGraph(){if(RG)return RG;const key=new Map(),X=[],Y=[],LN=[],adj=[];const cs=Math.cos(32*Math.PI/180);
  const d=(i,j)=>Math.hypot((X[i]-X[j])*cs,Y[i]-Y[j]);
  const id=(x,y,l)=>{const k=Math.round(x*300)+','+Math.round(y*300);let i=key.get(k);if(i==null){i=X.length;key.set(k,i);X.push(x);Y.push(y);LN.push(l);adj.push([])}return i};
  const link=(a,b,w)=>{if(a===b)return;adj[a].push(b,w);adj[b].push(a,w)};const ends=[];
  RAILL.forEach((l,li)=>{let pv=-1;l.forEach(p=>{const i=id(p[0],p[1],li);if(pv>=0)link(pv,i,d(pv,i));pv=i});ends.push(id(l[0][0],l[0][1],li),pv)});
  const grid=new Map(),gk=(x,y)=>Math.floor(x*10)+','+Math.floor(y*10);X.forEach((x,i)=>{const k=gk(x,Y[i]);(grid.get(k)||grid.set(k,[]).get(k)).push(i)});
  const nearIn=(x,y,r,skip)=>{let best=-1,bd=r;const cx=Math.floor(x*10),cy=Math.floor(y*10),n=Math.ceil(r*10)+1;for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++)for(const i of grid.get((cx+a)+','+(cy+b))||[]){if(skip!=null&&LN[i]===skip)continue;const dd=Math.hypot((X[i]-x)*cs,Y[i]-y);if(dd<bd){bd=dd;best=i}}return best};
  for(const e of ends){const j=nearIn(X[e],Y[e],.08,LN[e]);if(j>=0)link(e,j,d(e,j)*1.2)}
  RG={X,Y,adj,nearIn};return RG}
function railRoute(a,b){if(!RAILL.length||!a||!b)return null;const k=a.lon+','+a.lat+'-'+b.lon+','+b.lat;if(RCACHE.has(k))return RCACHE.get(k);const g=railGraph();
  const s=g.nearIn(a.lon,a.lat,.35),t=g.nearIn(b.lon,b.lat,.35);let out=null;
  if(s>=0&&t>=0){const n=g.X.length,dist=new Float64Array(n).fill(Infinity),prev=new Int32Array(n).fill(-1);dist[s]=0;const h=[[0,s]];
    const push=x=>{h.push(x);let i=h.length-1;while(i){const p=(i-1)>>1;if(h[p][0]<=h[i][0])break;[h[p],h[i]]=[h[i],h[p]];i=p}};
    const pop=()=>{const top=h[0],l=h.pop();if(h.length){h[0]=l;let i=0;for(;;){let m=i;const L=2*i+1,R=L+1;if(L<h.length&&h[L][0]<h[m][0])m=L;if(R<h.length&&h[R][0]<h[m][0])m=R;if(m===i)break;[h[m],h[i]]=[h[i],h[m]];i=m}}return top};
    while(h.length){const [dd,u]=pop();if(dd>dist[u])continue;if(u===t)break;const A=g.adj[u];for(let q=0;q<A.length;q+=2){const v=A[q],nd=dd+A[q+1];if(nd<dist[v]){dist[v]=nd;prev[v]=u;push([nd,v])}}}
    if(dist[t]<Infinity){const c=[[b.lon,b.lat]];for(let u=t;u>=0;u=prev[u])c.push([g.X[u],g.Y[u]]);c.push([a.lon,a.lat]);out=c.reverse()}}
  RCACHE.set(k,out);return out}

// ---------- what the map shows ----------
const LAYERS={photos:true,options:true,drawings:true,places:true,metro:true};
function catOn(kind){return UI.cat==='All'||KIND[kind]&&KIND[kind].cat===UI.cat}
function routeLegs(){ // consecutive cities, with the move that joins them
  const out=[];const cs=T.cities.filter(c=>!c.travel||c.id==='home');
  const CS=T.cities.filter(c=>!c.open);for(let k=1;k<CS.length;k++){const a=CS[k-1],b=CS[k];if(a.travel&&a.id==='out')continue;if(b.id==='home')continue;
    const L=legInto(b);out.push({a,b,L})}
  return out}
// the trip layer, as on the game boards: Mini Metro lines (straight, then 45 degrees with a rounded corner),
// a bordered plane or a one-piece bullet train riding each line, the line opening a round-ended gap around it
const RMQ=matchMedia('(prefers-reduced-motion: reduce)');
let LW=8,VMID=0;
const APLL={BOG:[-74.15,4.70],MAD:[-3.57,40.49],PEK:[116.60,40.08],PVG:[121.80,31.14],NRT:[140.39,35.77],HND:[139.78,35.55],KIX:[135.24,34.43],ICN:[126.45,37.46],DOH:[51.61,25.27],IST:[28.75,41.26],DXB:[55.36,25.25],AMS:[4.76,52.31],CDG:[2.55,49.01],FRA:[8.56,50.04],LHR:[-0.45,51.47],MEX:[-99.07,19.44],LAX:[-118.41,33.94],SFO:[-122.38,37.62],YVR:[-123.18,49.19],DFW:[-97.04,32.90],JFK:[-73.78,40.64],IAH:[-95.34,29.98],PTY:[-79.38,9.07],CAN:[113.30,23.39],HKG:[113.92,22.31],TFU:[104.44,30.32],CKG:[106.64,29.72]};const PB=3.4,PG=2.6,TRAINC='#EB5A1E',FLIGHTC='#2F64E0',SEAC='#0E7490',INK='#1E1E24';
// an airport's [lon, lat]: the short list first, else the full airport list (a layover like Toronto is only there)
const apLL=a=>APLL[a]||(typeof AP!=='undefined'&&AP.get(a)&&AP.get(a).lat!=null?[AP.get(a).lon,AP.get(a).lat]:null);
const PLANE='M15 0C15 -1.2 13.8 -1.7 12.4 -1.7L4 -1.7L-3.2 -11.6C-3.5 -12.1 -4 -12.3 -4.6 -12.3L-6.4 -12.3L-2.4 -1.7L-9.2 -1.7L-11.8 -5.4C-12 -5.7 -12.3 -5.8 -12.6 -5.8L-14 -5.8L-12.6 0L-14 5.8L-12.6 5.8C-12.3 5.8 -12 5.7 -11.8 5.4L-9.2 1.7L-2.4 1.7L-6.4 12.3L-4.6 12.3C-4 12.3 -3.5 12.1 -3.2 11.6L4 1.7L12.4 1.7C13.8 1.7 15 1.2 15 0Z';
// the vehicle drawn nose to the right at the origin; its length behind and ahead, for the gap in the line
function vehShape(mode,col,w){if(mode==='flight'){const s=w/(innerWidth<=820?6.4:5.2);
    return {g:`<g transform="scale(${s.toFixed(3)})"><path d="${PLANE}" fill="#fff" stroke="#fff" stroke-width="${((PB*2+1.6*s)/s).toFixed(2)}" stroke-linejoin="round"/><path d="${PLANE}" fill="${col}" stroke="${col}" stroke-width="1.6" stroke-linejoin="round"/></g>`,back:14*s,front:15*s}}
  // a ferry: a hull with a pointed bow and a cabin, white-bordered like the plane
  if(mode==='boat'){const s=w/5.2,H='M-13 -4.6L6 -4.6Q12 -4.6 15 0Q12 4.6 6 4.6L-13 4.6Q-14.5 4.6 -14.5 3L-14.5 -3Q-14.5 -4.6 -13 -4.6Z';
    return {g:`<g transform="scale(${s.toFixed(3)})"><path d="${H}" fill="#fff" stroke="#fff" stroke-width="${((PB*2)/s).toFixed(2)}" stroke-linejoin="round"/><path d="${H}" fill="${col}"/><rect x="-9" y="-2.4" width="10" height="4.8" rx="1.6" fill="#fff" opacity=".9"/></g>`,back:14.5*s,front:15*s}}
  // a Mini Metro carriage: a short rounded block a little wider than the line, in its colour, with a white border
  const L=3.6*w,H=1.6*w;
  return {g:`<rect x="${-L/2}" y="${-H/2}" width="${L}" height="${H}" rx="${(.4*w).toFixed(1)}" fill="${col}" stroke="#fff" stroke-width="${PB*2}" paint-order="stroke"/>`,back:L/2,front:L/2}}
// a taxi: a small dark block with a windscreen, white-bordered like the carriage
const carShape=(col,w)=>{const L=3.3*w,H=1.7*w;return {g:`<rect x="${-L/2}" y="${-H/2}" width="${L}" height="${H}" rx="${(.6*w).toFixed(1)}" fill="${col}" stroke="#fff" stroke-width="${PB*2}" paint-order="stroke"/><rect x="${(L*.1).toFixed(1)}" y="${(-H*.29).toFixed(1)}" width="${(L*.17).toFixed(1)}" height="${(H*.58).toFixed(1)}" rx="1" fill="#fff"/>`,back:L/2,front:L/2}};
// one leg: the line and its vehicle on the shared clock (reduced motion parks it halfway)
const VPH=new Map();
function vehicleLine(d,mode,col,len,w,sel,key){
  const glow=sel?`<path d="${d}" stroke="#FFD43B" stroke-width="${w+16}" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>`:'';
  return glow+`<path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`+vehicleOn(d,mode,col,len,w,key)}
function vehicleOn(d,mode,col,len,w,key){const vs=MAP.ms||1,V=mode==='car'?carShape(col,w*vs):vehShape(mode,col,w*vs),gap=V.back+V.front+2*(PB+PG)*vs+w,g=gap/len*100,c0=(V.back-V.front)/2/len*100;
  // short legs keep a plain line: a vehicle there would sit on the stations
  if(len<(innerWidth<=820?130:110)||g>30)return '';
  if(RMQ.matches)return `<g class="veh" style="offset-path:path('${d}');offset-distance:50%">${V.g}</g>`;
  // the vehicle grows out of the station it leaves while it speeds up, cruises at a steady speed on screen, then slows and
  // shrinks into the next one.
  const dur=clamp(len/(innerWidth<=820?26:32),5,45),now=performance.now()/1000,ph0=key&&VPH.get(key),
    t0=ph0?now-(((now-ph0.t0)/ph0.dur)%1)*dur:0,b0=-(((now-t0)%dur+dur)%dur);if(key)VPH.set(key,{t0,dur});
  // (the place along the line is kept across redraws: a new length only changes the speed of what is left)
  const t=`dur="${dur.toFixed(2)}s" begin="${b0.toFixed(2)}s" repeatCount="indefinite"`;
  const ga=Math.max(.095*len,V.back+V.front+18),tg=Math.min(2*ga/(len+2*ga),.36),a=Math.min(len*tg/(2*(1-tg))/len,.3),T1=tg.toFixed(3),T2=(1-tg).toFixed(3);
  const kt=`keyTimes="0;${T1};${T2};1" calcMode="spline"`,ks=`keySplines=".2 .6 .35 1;0 0 1 1;.65 0 .8 .4"`;
  const move=`<animateMotion ${t} rotate="auto" path="${d}" keyPoints="0;${a.toFixed(3)};${(1-a).toFixed(3)};1" ${kt} keySplines=".333 0 .667 .333;0 0 1 1;.333 .667 .667 1"/>`;
  const grow=`<animateTransform attributeName="transform" type="scale" values="0;1;1;0" ${kt} ${ks} ${t}/>`;
  // the carriage rides on top of a solid line, its white border keeping it apart: no cut-out in the line, so nothing flickers when the map redraws
  return `<g class="veh">${move}<g transform="scale(0)">${grow}${V.g}</g></g>`}
// a leg not booked yet: a dashed double line
function tunnelLine(d,col,w){return `<path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-dasharray="${w} ${(w*.7).toFixed(1)}" stroke-linejoin="round"/><path d="${d}" stroke="#F6F3EA" stroke-width="${(w*.4).toFixed(1)}" fill="none" stroke-linejoin="round"/>`}
function sideBySide(PS){const st=(LW+2)/2,segs=[];
  PS.forEach((P,i)=>{for(let k=1;k<P.length;k++){const a=P[k-1],b=P[k],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>14)segs.push({i,a,b,l,ux:(b[0]-a[0])/l,uy:(b[1]-a[1])/l})}});
  const sh=PS.map(()=>[0,0]),seen=new Set();
  for(let x=0;x<segs.length;x++)for(let y=x+1;y<segs.length;y++){const A=segs[x],B=segs[y];if(A.i===B.i||seen.has(A.i+','+B.i))continue;
    const dot=A.ux*B.ux+A.uy*B.uy;if(Math.abs(dot)<.995)continue;const nx=-A.uy,ny=A.ux,off=(B.a[0]-A.a[0])*nx+(B.a[1]-A.a[1])*ny;if(Math.abs(off)>LW)continue;
    const t1=(B.a[0]-A.a[0])*A.ux+(B.a[1]-A.a[1])*A.uy,t2=(B.b[0]-A.a[0])*A.ux+(B.b[1]-A.a[1])*A.uy,ov=Math.min(A.l,Math.max(t1,t2))-Math.max(0,Math.min(t1,t2));if(ov<12)continue;
    seen.add(A.i+','+B.i);sh[A.i][0]-=nx*st;sh[A.i][1]-=ny*st;sh[B.i][0]+=nx*st;sh[B.i][1]+=ny*st}
  // the step aside fades out over the last 24 px at each end, so every line still arrives at the middle of its station
  PS.forEach((P,i)=>{let [dx,dy]=sh[i];const m=Math.hypot(dx,dy);if(!m)return;if(m>st*1.6){dx*=st*1.6/m;dy*=st*1.6/m}
    const L=plen(P);let acc=0;const at=P.map((q,k)=>(k&&(acc+=Math.hypot(q[0]-P[k-1][0],q[1]-P[k-1][1])),acc));
    P.forEach((q,k)=>{const f=Math.min(1,at[k]/24,(L-at[k])/24);q[0]+=dx*f;q[1]+=dy*f})})}
// lines bend like a metro map: straight runs and 45° turns, the corner rounded only a little, so from afar they never read as curves
// (near: a line within a few degrees of straight has no corner at all, which would only be a tiny stub at one station)
function octi(p,q,diagFirst,r=26,near){const dx=q[0]-p[0],dy=q[1]-p[1],ax=Math.abs(dx),ay=Math.abs(dy),d=Math.min(ax,ay),sx=Math.sign(dx),sy=Math.sign(dy);
  if(near&&bendAt(p,q,diagFirst).length<3)return [p,q];
  const c=diagFirst?[p[0]+sx*d,p[1]+sy*d]:ax>ay?[p[0]+sx*(ax-d),p[1]]:[p[0],p[1]+sy*(ay-d)];
  const l1=Math.hypot(c[0]-p[0],c[1]-p[1]),l2=Math.hypot(q[0]-c[0],q[1]-c[1]);r=Math.min(r*.5*(MAP.ms||1),l1*.25,l2*.25);if(r<1)return l1<.5||l2<.5?[p,q]:[p,c,q];
  const u1=[(c[0]-p[0])/l1,(c[1]-p[1])/l1],u2=[(q[0]-c[0])/l2,(q[1]-c[1])/l2],a=[c[0]-u1[0]*r,c[1]-u1[1]*r],b=[c[0]+u2[0]*r,c[1]+u2[1]*r];
  const out=[p,a];for(let i=1;i<10;i++){const t=i/10;out.push([(1-t)**2*a[0]+2*(1-t)*t*c[0]+t*t*b[0],(1-t)**2*a[1]+2*(1-t)*t*c[1]+t*t*b[1]])}return out.concat([b,q])}
// a speech-bubble tail from a tag (a pill, box r) to the place it names, stopping just short of its mark (radius rad)
function tagTail(r,sx,sy,rad){const h=r[3]-r[1],my=(r[1]+r[3])/2,lo=r[0]+h/2,hi=r[2]-h/2,qx=clamp(sx,lo,hi),qy=my;
  const dx=sx-qx,dy=sy-qy,L=Math.hypot(dx,dy);if(L<h/2+rad+4)return '';const ux=dx/L,uy=dy/L,nx=-uy,ny=ux,f=v=>v.toFixed(1);
  // where the line to the place leaves the pill: through a round end, or through the flat top or bottom
  // where the line to the place leaves the pill: through a round end, or through the flat top or bottom
  const round=sx<lo||sx>hi,t=round?h/2:Math.min(h/2/Math.max(Math.abs(uy),.01),h/2+40),ex=qx+ux*t,ey=qy+uy*t;
  const ax=sx-ux*(rad+3),ay=sy-uy*(rad+3),len=Math.hypot(ax-ex,ay-ey);if(len<4)return '';
  const S=MAP.ms||1,bw=Math.min((7+len*.06)*S,11*S,h*.42,len*.45),fr=Math.min(7*S,h*.36,len*.35);
  // the fillet starts a little way along the tag's own outline (a stadium: flat top and bottom, round ends)
  const R=h/2,O=[];for(let i=0;i<=16;i++){const a=-Math.PI/2+Math.PI*i/16;O.push([hi+R*Math.cos(a),my+R*Math.sin(a)])}
  for(let i=0;i<=16;i++){const a=Math.PI/2+Math.PI*i/16;O.push([lo+R*Math.cos(a),my+R*Math.sin(a)])}
  let k0=0;O.forEach((p,i)=>{if(Math.hypot(p[0]-ex,p[1]-ey)<Math.hypot(O[k0][0]-ex,O[k0][1]-ey))k0=i});
  const walk=(sgn,dist)=>{const n0=O.length,nb=O[(k0+1)%n0],dir=((nb[0]-ex)*nx+(nb[1]-ey)*ny)*sgn>0?1:-1;let p=[ex,ey],k=k0,acc=0;
    for(let i=0;i<n0;i++){const q=O[((k+dir)%n0+n0)%n0],sg=Math.hypot(q[0]-p[0],q[1]-p[1]);if(acc+sg>=dist){const t2=(dist-acc)/sg;return [p[0]+(q[0]-p[0])*t2,p[1]+(q[1]-p[1])*t2]}acc+=sg;p=q;k+=dir}return p};
  const side=sgn=>{const K=[ex+nx*bw*sgn,ey+ny*bw*sgn],F=walk(sgn,bw+fr),
    da=Math.hypot(ax-K[0],ay-K[1]),vx=(ax-K[0])/da,vy=(ay-K[1])/da,G=[K[0]+vx*fr,K[1]+vy*fr],F2=walk(sgn,bw+fr-1),tl=Math.hypot(F2[0]-F[0],F2[1]-F[1])||1,
      // a cubic that leaves the tag along its own edge and meets the tail side along the side, so neither end has a corner
      k=fr*.62,A=[F[0]+(F2[0]-F[0])/tl*k,F[1]+(F2[1]-F[1])/tl*k],B=[G[0]-vx*k,G[1]-vy*k];return {K,F,G,A,B}};
  const s1=side(1),s2=side(-1),c1=[(s1.G[0]+ax)/2,(s1.G[1]+ay)/2],c2=[(s2.G[0]+ax)/2,(s2.G[1]+ay)/2];
  // flared into the tag with a rounded fillet on each side, then gently bowed sides meeting in a round tip
  const d=`M${f(ex-ux*8)} ${f(ey-uy*8)}L${f(s1.F[0]-ux*2)} ${f(s1.F[1]-uy*2)}L${f(s1.F[0])} ${f(s1.F[1])}C${f(s1.A[0])} ${f(s1.A[1])} ${f(s1.B[0])} ${f(s1.B[1])} ${f(s1.G[0])} ${f(s1.G[1])}Q${f(c1[0])} ${f(c1[1])} ${f(ax)} ${f(ay)}Q${f(c2[0])} ${f(c2[1])} ${f(s2.G[0])} ${f(s2.G[1])}C${f(s2.B[0])} ${f(s2.B[1])} ${f(s2.A[0])} ${f(s2.A[1])} ${f(s2.F[0])} ${f(s2.F[1])}L${f(s2.F[0]-ux*2)} ${f(s2.F[1]-uy*2)}Z`;
  return `<path d="${d}" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`}
function plen(P){let l=0;for(let i=1;i<P.length;i++)l+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);return l}
function pathD(pts){return pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ')}
function arc(p,q,bend=.18){const mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2,dx=q[0]-p[0],dy=q[1]-p[1];const cx=mx-dy*bend,cy=my+dx*bend;
  const pts=[];for(let t=0;t<=1.0001;t+=.05){pts.push([(1-t)*(1-t)*p[0]+2*(1-t)*t*cx+t*t*q[0],(1-t)*(1-t)*p[1]+2*(1-t)*t*cy+t*t*q[1]])}return pts}
// on a phone the Today, Plan, Sheet and Talk tabs cover the map: nothing is drawn under them until the map is back
const mapHidden=()=>innerWidth<=820&&UI.tab&&UI.tab!=='map'&&UI.tab!=='explore';
// no city planned yet: the way in ends at the airport of its last flight, marked like a station
function standIn(){const fc=T.cities.find(c=>!c.travel&&c.lat!=null);const o=T.items.filter(i=>i.city==='out'&&i.kind==='flight'&&inPlan(i)).sort((p,q)=>(p.dOff||0)-(q.dOff||0)||(p.dayShift||0)-(q.dayShift||0)),ap=o.length?o[o.length-1].to:null;
  if(!ap||!apLL(ap)||ap==='BOG')return null;if(fc&&(CITY_AP[fc.name]||CITY_AP[fc.name.split(' · ')[0]])===ap)return null;
  // the flight lands somewhere that is not the first city of the plan: it ends at its airport, and a dashed line waits for the way on
  return {name:Object.keys(CITY_AP).find(k=>CITY_AP[k]===ap)||ap,lon:apLL(ap)[0],lat:apLL(ap)[1],ap,end:o[o.length-1],next:fc||null}}
// render() redraws the map only when something it shows changed: the trip's places and lines, what is selected or
// hovered, the camera and the window. Any other call (panning, zooming, data arriving) draws and forgets the key.
// (the trip sheet's tab and folds never show on the map; no layout reads here, they would force one on every render)
function mapKey(){const{sv,fold,...ui}=UI;return JSON.stringify([ui,T.cities,T.items,T.routes,T.drawings,T.notes,T.choice,typeof LAYERS!=='undefined'?LAYERS:0,
  MAP.z,MAP.cx,MAP.cy,MAP.tool,MAP.sel,MAP.hoverCity,MAP.pen,innerWidth,innerHeight,document.body.className])}
function drawMapLazy(){const k=mapKey();if(k===MAP.lastKey)return;drawMap();MAP.lastKey=k}
function drawMap(){MAP.lastKey=null;if(!MAP.el||UI.view!=='map'||mapHidden())return;metroFare();if(MAP.mlWait)initBase();clampCam();placeTerrain();
  // far out everything on the map is drawn smaller: 0.6 at continent zoom, full size from about z 6.6
  const MS=MAP.ms=clamp(.6+.13*(MAP.z-3.5),.6,1),MT=Math.max(MS,.9);MAP.el.style.setProperty('--ms',MS.toFixed(3));MAP.el.style.setProperty('--mt',MT.toFixed(3));LW=Math.max(3.5,(innerWidth<=820?6:8)*MS);const STAND=standIn();if(MAP.ml)avoidStations(MAP.ml,T.cities.filter(c=>!c.travel&&c.lat!=null&&c.lon!=null).map(c=>[+c.lon.toFixed(3),+c.lat.toFixed(3)]).concat(STAND?[[STAND.lon,STAND.lat]]:[]));const r=MAP.el.getBoundingClientRect();
  const st=cityStarts();let svg='',html='';const W=r.width,H=r.height;
  const on=(x,y,m=60)=>x>-m&&y>-m&&x<W+m&&y<H+m;
  // at street level the cities and the lines between them step aside: neighbours wait at the screen edge instead
  const close=MAP.z>=10.6,legF=clamp((10.6-MAP.z)/1.2,0,1),pinF=clamp((MAP.z-9.4)/1.2,0,1);
  // in a city, pins grow with the zoom: about two thirds size with the whole city in view, full size at street level
  const PZ=MAP.pz=clamp(.62+.12*(MAP.z-11),.62,1);MAP.el.style.setProperty('--pz',PZ.toFixed(3));
  // the chosen day's path shows from the zoom that frames it (street level for a day in town, further out for a day trip out of town)
  // (while Explore shows a day plan of its own, only that plan's path is on the map)
  const dayOn=!!(LAYERS.places&&UI.day&&!(typeof exOn==='function'&&exOn()&&UI.xd&&UI.xd[0]==='d')&&MAP.z>=(typeof dayPathZ==='function'?dayPathZ(UI.day):10));
  // drawings
  if(LAYERS.drawings)for(const d of T.drawings){
    if(d.kind==='area'){const [cx,cy]=scr(d.c[0],d.c[1]);const [ex]=scr(d.c[0]+d.r/(111.32*Math.cos(d.c[1]*Math.PI/180)),d.c[1]);const rr=Math.max(6,Math.abs(ex-cx));
      svg+=`<circle cx="${cx}" cy="${cy}" r="${rr}" fill="#3B82F6" fill-opacity=".16" stroke="#3B82F6" stroke-opacity=".5" stroke-width="1.5"/>`;html+=`<span class="alabel" style="left:${cx}px;top:${cy+rr+4}px" data-draw="${d.id}">${esc(d.label||'')}</span>`;continue}
    const p=d.pts.map(q=>scr(q[0],q[1]));
    if(d.kind==='route'){svg+=`<path d="${pathD(p)}" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${pathD(p)}" stroke="#2563EB" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;const l=p[p.length-1];svg+=`<circle cx="${l[0]}" cy="${l[1]}" r="5" fill="#2563EB" stroke="#fff" stroke-width="2"/>`;continue}
    svg+=`<path d="${pathD(p)}" stroke="#7C3AED" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>`}
  // routes between cities
  const legs=routeLegs();const RBS=[],LINEB=[],LG=[],s0=svg.length;
  // where each city's station stands: cities that would touch share one, midway between them, and the lines run to it
  const dayC=dayOn?cityOnDay(UI.day):null,GRP=[],STN=new Map();for(const c of close?[]:T.cities){if(c.travel||c.lat==null||dayC&&c.id===dayC.id)continue;const [x,y]=scr(c.lon,c.lat),g=GRP.find(g=>Math.hypot(g.ax-x,g.ay-y)<40*MS);
    if(g){g.cs.push(c);g.x+=(x-g.x)/g.cs.length;g.y+=(y-g.y)/g.cs.length}else GRP.push({ax:x,ay:y,x,y,cs:[c]})}
  for(const g of GRP)for(const c of g.cs)STN.set(c.id,g);const stnAt=c=>{const g=STN.get(c.id);return g?[g.x,g.y]:scr(c.lon,c.lat)};
  // a train or flight of the chosen day is drawn with the day's path, along its own track: not a second time here
  const DM=new Set(dayOn?[...dayMoves(UI.day),...dayTrips(UI.day)].map(m=>m.id):[]);
  for(const g of legs){if(close)break;const {a,b,L}=g;if(a.lat==null||b.lat==null||STN.has(a.id)&&STN.get(a.id)===STN.get(b.id)||L.items.some(i=>DM.has(i.id)))continue;const mode=L.mode||(L.items[0]&&L.items[0].kind)||'train';
    const showT=catOn('train'),showF=catOn('flight');
    if(mode==='train'){if(!showT)continue}else if(!showF)continue;
    LG.push({mode,L,a,b,pa:stnAt(a),pb:stnAt(b)})}
  if(LG.length){const B=lineBends(legs.filter(g=>g.a.lat!=null&&g.b.lat!=null).map(g=>({a:g.a,b:g.b,mode:g.L.mode||(g.L.items[0]&&g.L.items[0].kind)||'train'}))),I=new Map(legs.filter(g=>g.a.lat!=null&&g.b.lat!=null).map((g,k)=>[g.b.id,B[k]]));
    for(const o of LG)o.pts=octi(o.pa,o.pb,I.get(o.b.id),26,1)}
  // lines never lie on top of each other: where two run along the same stretch, each steps half a line aside
  sideBySide(LG.map(o=>o.pts));
  // every line on a white edge, the edges first, so lines read apart from the land and from each other where they cross
  const edge=(d,w)=>`<path d="${d}" stroke="#fff" stroke-width="${(w+4*MS).toFixed(1)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  svg+=LG.map(o=>edge(pathD(o.pts),LW)).join('');
  for(const {pa,pb,pts,mode,L,b} of LG){
    const d=pathD(pts),est=L.est&&!L.items.length,sel=MAP.sel==='leg:'+b.id;
    const col=mode==='train'?TRAINC:FLIGHTC;
    for(let k=1;k<pts.length;k++){const a2=pts[k-1],b2=pts[k],n=Math.ceil(Math.hypot(b2[0]-a2[0],b2[1]-a2[1])/12);for(let j=0;j<=n;j++){const x=a2[0]+(b2[0]-a2[0])*j/n,y=a2[1]+(b2[1]-a2[1])*j/n;if(Math.hypot(x-pa[0],y-pa[1])<18||Math.hypot(x-pb[0],y-pb[1])<18)continue;{const hw=mode==='train'?LW*.5+3:LW*1.6+2;LINEB.push([x-hw,y-hw,x+hw,y+hw])}}}
    const len=plen(pts);svg+=est?tunnelLine(d,col,LW):vehicleLine(d,mode==='train'?'train':'flight',col,len,LW,sel,'L'+b.id);
    svg+=`<path class="hit" d="${d}" stroke="transparent" stroke-width="18" fill="none" data-leg="${b.id}"/>`;
    const m=pts[Math.floor(pts.length/2)];if(on(m[0],m[1])){
      const tip=`${L.label||''}${L.v!=null?' · '+fmtN(L.v)+' each':''}${est?' · estimate':''}`;
      if(sel)RBS.push({h:`<span class="ppill" style="left:${m[0]}px;top:${m[1]}px;--pc:${col}" data-leg="${b.id}" title="${esc(tip)}"><i>${ic(mode==='train'?'train':'plane',12,2.4)}</i>${L.v!=null?fmtN(L.v)+'<small> each</small>':'no price'}</span>`,x:m[0],y:m[1]})}}
  // other flights in the plan that are not city-to-city (the way in and out)
  const first=STAND||T.cities.find(c=>!c.travel),lastC=[...T.cities].reverse().find(c=>!c.travel);let ENDB=null;
  if(first&&catOn('flight')&&!close){const ph=innerWidth<=820;
    const ends=[[first,T.items.filter(i=>i.city==='out'&&inPlan(i)),'l'],[lastC,T.items.filter(i=>i.city==='home'&&inPlan(i)),'r']].filter(e=>e[2]==='l'||e[1].length);
    for(const [c,L,side] of ends){if(!c||L.some(i=>DM.has(i.id)))continue;let pc=c.id?stnAt(c):scr(c.lon,c.lat);
      // an airport too close to its city to stand apart: the line runs to the city's own station
      if(c.ap&&c.next&&c.next.lat!=null){const pn=stnAt(c.next);if(Math.hypot(pn[0]-pc[0],pn[1]-pc[1])<=44*MS)pc=pn}
      // the real way: through the airports of the planned flights to where Bogotá is, each hop the short way round the globe
      const its=[...L].sort((p,q)=>(p.dOff||0)-(q.dOff||0)||String(p.t).localeCompare(String(q.t))),cap=c.ap||CITY_AP[c.name]||'';
      let aps=its.length?[its[0].from,...its.flatMap(i=>[...(i.stops||[]).map(x=>x.ap),i.to])]:[];if(side==='r')aps.reverse();if(!aps.length)aps=['BOG'];if(aps[0]!=='BOG')aps.unshift('BOG');
      aps=aps.filter((a,i)=>apLL(a)&&a!==cap&&aps.indexOf(a)===i);
      // the line starts where the flights start: a flight home that leaves from another city (Beijing, while the trip ends in Tokyo) is drawn from there, with no made-up leg to it
      aps.reverse();let lon=c.lon,p0=pc;{const ea=its.length?(side==='r'?its[0].from:its[its.length-1].to):null,o=ea&&aps[0]===ea&&aps.length>1&&apLL(ea);if(o&&km({lat:c.lat,lon:c.lon},{lat:o[1],lon:o[0]})>150){let l=o[0];while(l-lon>180)l-=360;while(lon-l>180)l+=360;lon=l;p0=scr(l,o[1]);aps.shift()}}
      const chain=[p0];for(const a of aps){const ll=apLL(a);let l=ll[0];while(l-lon>180)l-=360;while(lon-l>180)l+=360;lon=l;chain.push(scr(l,ll[1]))}
      let P=[];for(let k=1;k<chain.length;k++){const seg=octi(chain[k-1],chain[k],false,40);P=P.concat(k>1?seg.slice(1):seg)}
      // keep what is on screen and a screen beyond each edge, so dragging the map never shows where the line was cut
      const inn=q=>q[0]>-60&&q[0]<W+60&&q[1]>-60&&q[1]<H+60,bogOn=inn(P[P.length-1])&&on(P[P.length-1][0],P[P.length-1][1]);
      const M=Math.max(W,H),far=q=>q[0]>-M&&q[0]<W+M&&q[1]>-M&&q[1]<H+M;
      let Q=[P[0]];for(let k=1;k<P.length;k++){const q=P[k];if(far(q)){Q.push(q);continue}const o=Q[Q.length-1];let lo2=0,hi2=1;for(let it=0;it<20;it++){const m2=(lo2+hi2)/2;far([o[0]+(q[0]-o[0])*m2,o[1]+(q[1]-o[1])*m2])?lo2=m2:hi2=m2}Q.push([o[0]+(q[0]-o[0])*lo2,o[1]+(q[1]-o[1])*lo2]);break}
      if(Q.length<2||plen(Q)<20)continue;
      const apOn=c.ap&&c.next&&(()=>{const pn=scr(c.next.lon,c.next.lat);return Math.hypot(pn[0]-pc[0],pn[1]-pc[1])>44*MS})();
      if(apOn){const pn=scr(c.next.lon,c.next.lat),pp=octi(pc,pn,true),G=typeof getIn==='function'?getIn():null,dn=G&&G.done;
        svg+=dn?`<path d="${pathD(pp)}" stroke="${FLIGHTC}" stroke-width="${(LW*.8).toFixed(1)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`:tunnelLine(pathD(pp),FLIGHTC,LW*.8);
        // the way in, one tap away: beside the airport, on the side away from the city (its tag and the city's are on the other)
        const vx=pn[0]-pc[0],vy=pn[1]-pc[1],vl=Math.hypot(vx,vy)||1,m=[pc[0]-vx/vl*26*MT,pc[1]-vy/vl*26*MT];
        if(G&&on(pc[0],pc[1],0)&&Math.hypot(vx,vy)>110){LINEB.push([m[0]-70,m[1]-14,m[0]+70,m[1]+14]);html+=`<span class="rpill gipill" style="left:${m[0].toFixed(1)}px;top:${m[1].toFixed(1)}px" data-act="panel" data-p="getin" title="How to get from ${esc(G.ap)} into ${esc(G.c.name)}">${ic(dn&&dn.giMode==='didi'?'taxi':'train',12,2.4)}${dn?esc(giName(dn.giMode,G.c))+' · '+dn.t:'Way into '+esc(G.c.name)}</span>`}}
      if(apOn&&on(pc[0],pc[1])){const day=fmtDay(1+(c.end.dOff||0)+(c.end.dayShift||0),{day:'numeric',month:'short'}),bw=(day.length*6.6+c.name.length*7+40)*MT,o16=16*MS,h26=26*MT;
        svg+=`<circle cx="${pc[0].toFixed(1)}" cy="${pc[1].toFixed(1)}" r="${(7.6*MS).toFixed(1)}" fill="#fff" stroke="${INK}" stroke-width="${(3.6*MS).toFixed(1)}"/>`;
        ENDB=[pc[0]-bw/2-6,pc[1]-o16-h26-4,pc[0]+bw/2+6,pc[1]+12];LINEB.push([pc[0]-bw/2,pc[1]-o16-h26,pc[0]+bw/2,pc[1]-o16],[pc[0]-10,pc[1]-10,pc[0]+10,pc[1]+10]);
        html+=`<span class="btag l" style="top:${pc[1]}px;left:${pc[0]}px;opacity:${legF.toFixed(2)}" data-t="${pc[0].toFixed(1)},${pc[1].toFixed(1)},${(9*MS).toFixed(1)}" data-open="flights"><b>${esc(c.name)}</b><i>${day}</i></span>`}
      const tot=L.reduce((s,i)=>s+(eachCost(i)||0),0),Pd=side==='l'?[...Q].reverse():Q,d=pathD(Pd);
      svg+=edge(d,LW)+vehicleLine(d,'flight',FLIGHTC,plen(Pd),LW,false,'B'+side);
      // a way home that starts at another city's airport (Beijing) starts at a dot, like a station
      if(p0!==pc&&on(p0[0],p0[1])){svg+=`<circle cx="${p0[0].toFixed(1)}" cy="${p0[1].toFixed(1)}" r="${(7.6*MS).toFixed(1)}" fill="#fff" stroke="${INK}" stroke-width="${(3.6*MS).toFixed(1)}"/>`;LINEB.push([p0[0]-10,p0[1]-10,p0[0]+10,p0[1]+10])}
      for(let k=1;k<Q.length;k++){const a2=Q[k-1],b2=Q[k],n=Math.ceil(Math.hypot(b2[0]-a2[0],b2[1]-a2[1])/12);for(let j=0;j<=n;j++){const x=a2[0]+(b2[0]-a2[0])*j/n,y=a2[1]+(b2[1]-a2[1])*j/n;if(Math.hypot(x-pc[0],y-pc[1])<18||!on(x,y))continue;const hw=LW*1.6+2;LINEB.push([x-hw,y-hw,x+hw,y+hw])}}
      // the tag: at Bogotá when it is on screen (the line ends there in a bar), else where the line leaves the screen
      const ph2=innerWidth<=820,ins=[ph2?16:100,ph2?160:80,W-(ph2?16:24),H-(ph2?240:90)];let e=Q[Q.length-1],f=Q[Q.length-2];
      let io=v=>v[0]>ins[0]&&v[0]<ins[2]&&v[1]>ins[1]&&v[1]<ins[3];if(!bogOn){let k0=Q.findIndex(io);if(k0<0){ins[1]=48*MS;k0=Q.findIndex(io)}if(k0<0)continue;for(let k=Math.max(1,k0+1);k<Q.length;k++){const q=Q[k],o=Q[k-1];if(!io(q)){let lo2=0,hi2=1;for(let it=0;it<20;it++){const m2=(lo2+hi2)/2;io([o[0]+(q[0]-o[0])*m2,o[1]+(q[1]-o[1])*m2])?lo2=m2:hi2=m2}e=[o[0]+(q[0]-o[0])*lo2,o[1]+(q[1]-o[1])*lo2];f=o;break}}}
      if(bogOn){const g=Math.atan2(e[1]-f[1],e[0]-f[0]),nx=-Math.sin(g)*LW*1.3,ny=Math.cos(g)*LW*1.3;
        svg+=`<path d="M${(e[0]-nx).toFixed(1)} ${(e[1]-ny).toFixed(1)}L${(e[0]+nx).toFixed(1)} ${(e[1]+ny).toFixed(1)}" stroke="${FLIGHTC}" stroke-width="${LW}" stroke-linecap="square"/>`}
      const day=side==='l'?fmtDay(1,{day:'numeric',month:'short'}):fmtDay(tripDays(),{day:'numeric',month:'short'});
      const bw=(day.length*6.6+64)*MT,o16=16*MS,h26=26*MT;let ts=e[0]>Math.max(W*.7,W-bw/2-12)?'r':e[0]<Math.min(W*.3,bw/2+120)?'q':'l';const br=ts==='l'?[e[0]-bw/2,e[1]-o16-h26,e[0]+bw/2,e[1]-o16]:ts==='r'?[e[0]-bw+6,e[1]-o16-h26,e[0]+6,e[1]-o16]:[e[0]-6,e[1]-o16-h26,e[0]-6+bw,e[1]-o16];
      // never on top of the end station's own tag: slide back along the line until clear, or leave it out
      const hitE=r=>ENDB&&r[0]<ENDB[2]&&r[2]>ENDB[0]&&r[1]<ENDB[3]&&r[3]>ENDB[1];
      if(hitE(br)){const RQ=[...Q].reverse(),ix=RQ.findIndex(q=>Math.hypot(q[0]-e[0],q[1]-e[1])<1);let ok=false;
        // walk from the tag towards the city end (the Bogotá end is RQ[0]); try each point 12 px apart, both directions
        const pts=[];for(let k=1;k<Q.length;k++){const a2=Q[k-1],b2=Q[k],n=Math.max(1,Math.ceil(Math.hypot(b2[0]-a2[0],b2[1]-a2[1])/12));for(let j=0;j<n;j++)pts.push([a2[0]+(b2[0]-a2[0])*j/n,a2[1]+(b2[1]-a2[1])*j/n])}
        for(const p of pts){if(!io(p))continue;const r2=[p[0]-bw/2,p[1]-o16-h26,p[0]+bw/2,p[1]-o16];if(!hitE(r2)&&!hitE([p[0]-8,p[1]-8,p[0]+8,p[1]+8])){e=p;br.splice(0,4,...r2);ok=true}}
        if(!ok)continue;ts='l'}
      LINEB.push(br,[e[0]-LW*1.6,e[1]-LW*1.6,e[0]+LW*1.6,e[1]+LW*1.6]);
      html+=`<span class="btag ${ts}" style="top:${e[1]}px;left:${e[0]}px;opacity:${legF.toFixed(2)}" data-t="${e[0].toFixed(1)},${e[1].toFixed(1)},${(bogOn?LW*1.3:LW*.6).toFixed(1)}" data-open="flights" title="${tot?fmtN(tot)+' each':''}"><b>Bogotá</b><i>${day}</i>${bogOn?'':`<span class="bdir" style="rotate:${(Math.atan2(e[1]-f[1],e[0]-f[0])*180/Math.PI).toFixed(0)}deg">${ic('chev',12,2.8)}</span>`}</span>`}}
  // zooming in, the lines between cities fade out while the street-level view fades in
  // with a day's path on the map, the lines between cities step back behind it
  let WOVER=LG.map(o=>o.pts);const lf=dayOn&&!close?legF*.3:legF;if(lf<1&&svg.length>s0)svg=svg.slice(0,s0)+`<g opacity="${lf.toFixed(2)}">`+svg.slice(s0)+'</g>';
  // cities, as on the map board: numbered pins, a plain label beside each, a photo box above cities with photos.
  // Nothing overlaps: a label that has no room is left out, and pins that touch merge into one (tap it to zoom in).
  const M=MAP.el.getBoundingClientRect();let obs=[];const nowT=performance.now();if(MAP.obsT&&nowT-MAP.obsT<250)obs=MAP.obs;else{MAP.obsT=nowT;MAP.obs=obs;
  for(const q of ['#side','.tools','#line','#itin:not(.sky)','.sky .ihd','.skc','.skp','#mtabs','.zoom','.edgechip','.tleft','.pill','.tright','.rail','.attrib','#ccard','.lpop','.menu','#xview']){document.querySelectorAll(q).forEach(e=>{if(e.closest('#ov'))return;const b=e.getBoundingClientRect();if(b.width&&b.height&&getComputedStyle(e).display!=='none'&&!e.classList.contains('hide'))obs.push([b.left-M.left-4,b.top-M.top-4,b.right-M.left+4,b.bottom-M.top+4])})}}
  const hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];const placed=[];const free=r=>!obs.some(b=>hit(r,b))&&!placed.some(b=>hit(r,b))&&r[0]>2&&r[2]<W-2&&r[1]>2&&r[3]<H-2;
  // a badge that belongs on the route may sit on the route's own line (marked .rt), never on a pin or a label
  const freeOn=r=>!obs.some(b=>hit(r,b))&&!placed.some(b=>!b.rt&&hit(r,b))&&r[0]>2&&r[2]<W-2&&r[1]>2&&r[3]<H-2;
    // with the day's path on the map, its own city's station steps aside: the day's stops and hotel stand for it
  const groups=GRP.filter(g=>on(g.x,g.y,10));
  if(typeof loadThumbs==='function')loadThumbs(T.cities.filter(c=>!c.travel).map(c=>c.name.split(' · ')[0]));
  const tw=t=>t.length*6.9+4;let pins='',labels='',boxes='';
  for(const g of groups)placed.push([g.x-9.5*MS,g.y-9.5*MS,g.x+9.5*MS,g.y+9.5*MS]);for(const r of LINEB)placed.push(r);for(const rb of RBS)placed.push([rb.x-66,rb.y-16,rb.x+66,rb.y+16]);
  for(const g of groups){const {x,y,cs}=g;const c=cs[0];
    const name=cs.length>1?(cs.every(o=>o.country===c.country)&&c.country!=='China'?c.country:cs.map(o=>o.name.split(' · ')[0]).join(' + ')):c.name.replace(' · ','–');
    const s0=st[c.id],last=cs[cs.length-1],e0=st[last.id]+last.nights,sub=fmtSpan(s0,e0);
    const nums=`<i>${sub}</i>`;
    const w=(sub.length*6.6+name.length*7+30)*MT,h=26*MT;const act=cs.length>1?`data-zoomto="${cs.map(c=>c.id).join(',')}"`:`data-city="${c.id}"`;
    const today=UI.day&&cs.some(o=>UI.day>=st[o.id]&&UI.day<st[o.id]+Math.max(1,o.nights)),jp=c.country==='Japan';
    pins+=`<span class="stn${today?' now':''}" style="left:${x}px;top:${y}px;--pc:${c.color}" ${act}><svg width="${(30*MS).toFixed(1)}" height="${(30*MS).toFixed(1)}" viewBox="-15 -15 30 30">${today?`<circle r="13.5" fill="none" stroke="${c.color}" stroke-width="3" opacity=".5"/>`:''}${cs.length>1?`<rect x="-11.5" y="-7.6" width="23" height="15.2" rx="7.6" fill="#fff" stroke="${INK}" stroke-width="3.6"/>`:jp?'<path d="M0 -8.6L8.6 6.4H-8.6Z" fill="#fff" stroke="'+INK+'" stroke-width="3.6" stroke-linejoin="round"/>':`<circle r="7.6" fill="#fff" stroke="${INK}" stroke-width="3.6"/>`}</svg></span>`;
    // beside the station first, then above or below, then off a corner; every spot keeps 4 px clear of the others
    const A=14*MS,B=16*MS,C=6*MS,m4=r=>[r[0]-3,r[1]-3,r[2]+3,r[3]+3],dg=h*.5+19*MS,dg2=h+30*MS;
    let side=null;for(const [sd,r,dy] of [['sr',[x+A,y-h/2,x+A+w,y+h/2],0],['sl',[x-A-w,y-h/2,x-A,y+h/2],0],['up',[x-w/2,y-B-h,x+w/2,y-A],0],['bl',[x-w/2,y+A,x+w/2,y+B+h],0],['up',[x-A,y-B-h,x-A+w,y-A],0],['bl',[x-A,y+A,x-A+w,y+B+h],0],['up',[x+A-w,y-B-h,x+A,y-A],0],['bl',[x+A-w,y+A,x+A,y+B+h],0],
      ['sr',[x+A,y-dg-h/2,x+A+w,y-dg+h/2],-dg],['sr',[x+A,y+dg-h/2,x+A+w,y+dg+h/2],dg],['sl',[x-A-w,y-dg-h/2,x-A,y-dg+h/2],-dg],['sl',[x-A-w,y+dg-h/2,x-A,y+dg+h/2],dg],
      ['up',[x+C,y-A-h,x+C+w,y-A],0],['up',[x-C-w,y-A-h,x-C,y-A],0],['bl',[x+C,y+A,x+C+w,y+A+h],0],['bl',[x-C-w,y+A,x-C,y+A+h],0],
      ['sr',[x+A,y-dg2-h/2,x+A+w,y-dg2+h/2],-dg2],['sr',[x+A,y+dg2-h/2,x+A+w,y+dg2+h/2],dg2],['sl',[x-A-w,y-dg2-h/2,x-A,y-dg2+h/2],-dg2],['sl',[x-A-w,y+dg2-h/2,x-A,y+dg2+h/2],dg2]]){if(free(m4(r))){side=[sd,r,dy];break}}
    const rad=(today?13:9)*MS;
    if(side){placed.push(side[1]);const off=side[0][0]==='s'?0:side[1][0]+w/2-x;labels+=`<span class="ctag ${side[0]}" style="left:${x+off}px;top:${y+side[2]}px;--tx:${-off}px;--pc:${c.color}" data-t="${x.toFixed(1)},${y.toFixed(1)},${rad}" ${act}><b>${esc(name)}</b>${nums}</span>`}
    else{const mw=(sub.length*6.6+16)*MT,A=14*MS,H=13*MT,U=42*MS,cands=[['sr',[x+A,y-H,x+A+mw,y+H]],['sl',[x-A-mw,y-H,x-A,y+H]],['up',[x-mw/2,y-U,x+mw/2,y-A]],['bl',[x-mw/2,y+A,x+mw/2,y+U]]];
      const inside=cands.filter(([,r])=>r[0]>2&&r[2]<W-2&&r[1]>2&&r[3]<H-2&&!obs.some(b=>hit(r,b)));const pool=inside.length?inside:cands;const pick=pool.find(([,r])=>free(r));if(!pick)continue;placed.push(pick[1]);
      labels+=`<span class="ctag mini ${pick[0]}" style="left:${x}px;top:${y}px;--pc:${c.color}" data-t="${x.toFixed(1)},${y.toFixed(1)},${rad}" ${act}>${nums}</span>`}
}
  html+=boxes+pins+labels;
  MAP.pinF=pinF;drawEdges(W,H,placed);
  // the chosen leg's fare
  for(const rb of RBS)html+=rb.h;
  // the chosen day, zoomed into a city: its stops as numbered teardrops in time order, joined by the day's route, a ride pill on each hop
  const dayIds=new Set();let quiet=false;
  if(dayOn){const dc=cityById(cityOnDay(UI.day))||{color:'#E8590C'};
    const ds=dayRoute(UI.day).slice(),NUM=[],SEEN=new Map();
    // a train or flight that day: its stations join the path, and the leg between them is drawn as on the trip map (the plane or train riding its line)
    for(const m of [...dayMoves(UI.day),...dayTrips(UI.day)]){const A=tdEnd(m),B=tdEnd(m,1);if(!A||!B||A.lat==null||B.lat==null)continue;const tm=toMin(m.t);
      let k=ds.findIndex(i=>i.hm!=='a'&&(i.hm==='b'||toMin(i.t)!=null&&toMin(i.t)>=tm));if(k<0)k=ds.length;
      ds.splice(k,0,{id:'mvA'+m.id,mv:m,lat:+A.lat,lon:+A.lon,title:A.name||m.from,code:m.from,t:m.t,city:m.city},{id:'mvB'+m.id,mv:m,mvB:1,lat:+B.lat,lon:+B.lon,title:B.name||m.to,code:m.to,t:null,city:m.city});
      // seen from the window: a stop "from outside" while the train is running is no detour of the day's path; a fine line looks out to it from the track
      const t1=m.kind==='train'&&m.dur?tm+m.dur:-1;for(const i of ds)if(i.view&&!i.hm&&!i.mv&&!i.walk&&toMin(i.t)!=null&&toMin(i.t)>=tm&&toMin(i.t)<t1)SEEN.set(i.id,m)}
    // a walk counts as one stop: its first landmark carries the number, the others are points on its route
    const inW=k=>!!(k>0&&ds[k].walk&&ds[k-1].walk===ds[k].walk);
    {let n=0;ds.forEach((i,k)=>NUM[k]=i.hm||i.mv||inW(k)?0:++n);
      if(SEEN.size){const L=ds.map((i,k)=>[i,NUM[k]]),v=L.filter(q=>SEEN.has(q[0].id)),o=L.filter(q=>!SEEN.has(q[0].id)).concat(v);ds.splice(0,ds.length,...o.map(q=>q[0]));NUM.splice(0,NUM.length,...o.map(q=>q[1]))}}
    const nh=ds.length-SEEN.size;
    const P=ds.map(i=>scr(i.lon,i.lat));RWANT=[];
    P.forEach(([x,y])=>placed.push([x-14*PZ,y-34*PZ,x+14*PZ,y]));
    // the other hotels' signs are drawn after the rides: keep their spots, so no sign lands on a ride's badge
    if(LAYERS.places&&MAP.z>=7)for(const i of T.items)if(i.kind==='stay'&&!dayIds.has(i.id)&&stayHasPlace(i)){const [x,y]=scr(i.lon,i.lat);if(on(x,y))placed.push([x-16,y-16,x+16,y+16])}
    // stops that would sit on top of each other share one pin: it lists their numbers, and a click zooms in until they part
    const CL=[];ds.forEach((i,k)=>{if(i.hm||i.mv||inW(k))return;const [x,y]=P[k],c=CL.find(c=>Math.hypot(c.x-x,c.y-y)<26*PZ);if(c){c.k.push(k);c.x=(c.x*(c.k.length-1)+x)/c.k.length;c.y=(c.y*(c.k.length-1)+y)/c.k.length}else CL.push({x,y,k:[k]})});
    const inCl=new Map();for(const c of CL)if(c.k.length>1)for(const k of c.k)inCl.set(k,c);
    // each hop follows the streets once a route is known (see streetRoute), a straight line until then
    // a metro hop (chosen, or suggested: see hopPlan) runs station to station in the line's colour, with a dotted walk at each end and at a change
    const HOP=[],HKM=[],HW=[],HM=[],HPC=[];for(let k=1;k<nh;k++){const a=ds[k-1],b=ds[k];
      // the ride itself, or a jump between cities with no ride on it (drawn by the trip map): no street route
      // a long hop between two stops with no train of its own on it (a ride that takes the train, as to Fenghuang): along the railway when one runs
      // that way, with the ride to and from the line along the streets; failing that a dashed line, so the day's path never breaks
      if(km(a,b)>80&&!(a.mv&&b.mv&&a.mv===b.mv)){const rr=railRoute(a,b);let rl=0;if(rr)for(let q=1;q<rr.length;q++)rl+=km({lat:rr[q-1][1],lon:rr[q-1][0]},{lat:rr[q][1],lon:rr[q][0]});
        HW.push(false);HPC.push(null);
        if(rr&&rr.length>3&&rl<1.6*km(a,b)+30){const s0={lon:rr[1][0],lat:rr[1][1]},s1={lon:rr[rr.length-2][0],lat:rr[rr.length-2][1]};
          HM.push({mode:'rail'});HKM.push(rl);HOP.push([]);HPC[k-1]=[wayCar(a,s0,'l'),{t:'rail',ll:rr.slice(1,-1)},wayCar(s1,b,'l')].flat();continue}
        HM.push({mode:'far'});HKM.push(km(a,b));HOP.push([P[k-1],P[k]]);continue}
      if(a.mv&&b.mv&&a.mv===b.mv){const mv=true;HW.push(false);HM.push({mode:mv?'move':'far',mv:a.mv});HPC.push(null);HKM.push(km(a,b));
        // a train runs along the high-speed track (rail.json) out of the city, not straight across it; a track far longer than the trip (a line missing from the data) is not used
        const rr=mv&&a.mv.kind==='train'?railRoute(a,b):null;let rl=0;if(rr)for(let q=1;q<rr.length;q++)rl+=km({lat:rr[q-1][1],lon:rr[q-1][0]},{lat:rr[q][1],lon:rr[q][0]});
        // a flight keeps the bends of the trip's lines
        HOP.push(rr&&rl<1.6*km(a,b)+30?wayClean(rr.map(q=>scr(q[0],q[1])),1.4,26):a.mv.kind==='flight'?octi(P[k-1],P[k],true,26,1):[P[k-1],P[k]]);continue}
      const w=wayHop(a,b,inW(k));HW.push(w.H.mode==='walk');HM.push(w.H);HPC.push(w.pcs);HKM.push(w.km);HOP.push([])}
    // all the ways of the day are laid out together (ways.js): rides first, then taxis, guided walks and plain walks
    wayDay(UI.day,HPC.flatMap(p=>p||[]));HPC.forEach((p,k)=>{if(p)HOP[k]=p.flatMap(pc=>pc.pts)});
    for(const [qi,Q] of HOP.entries()){if(['move','far','rail'].includes(HM[qi].mode))continue;for(let k=1;k<Q.length;k++){const a2=Q[k-1],b2=Q[k],n=Math.ceil(Math.hypot(b2[0]-a2[0],b2[1]-a2[1])/10);for(let j=1;j<n;j++){const x=a2[0]+(b2[0]-a2[0])*j/n,y=a2[1]+(b2[1]-a2[1])*j/n,q=[x-5,y-5,x+5,y+5];q.rt=1;placed.push(q)}}}
    quiet=nh>1;
    if(nh>1){
      let rs='',rv='';const DL=[],RC='stroke-linecap="round" stroke-linejoin="round" fill="none"';
      for(let k=1;k<nh;k++){const m=HM[k-1],d=pathD(HOP[k-1]);
        if(m.mode==='far')rs+=`<path d="${d}" stroke="#fff" stroke-width="7" ${RC} opacity=".8"/><path d="${d}" stroke="${CARC}" stroke-width="3" stroke-dasharray="1 8" ${RC}/>`;
        if(m.mode==='move'){const fl=m.mv.kind==='flight';rs+=edge(d,LW);rv+=vehicleLine(d,fl?'flight':'train',fl?FLIGHTC:TRAINC,plen(HOP[k-1]),LW,false,'D'+m.mv.id);DL.push(HOP[k-1])}}
      const DW=waySvg(HPC.flatMap(p=>p||[]),UI.day);
      // seen from the window: a fine line from the track to the pin
      for(let k=nh;k<ds.length;k++){const m=SEEN.get(ds[k].id),h=HM.findIndex(q=>q.mode==='move'&&q.mv===m),q=h>=0&&wayAt(HOP[h],P[k],1e9);if(q)rs+=waySight([q,P[k]])}
      // the carriages and planes ride over everything else on the path
      rs+=DW.s+rv+DW.v;WOVER=DL.concat(DW.over);
      // the stations where you get on and off: a white disc ringed in the line's colour, with the station's name beside it
      const stSaid=[];for(const pcs of HPC)if(pcs)for(const pc of pcs)if(pc.ln)for(const [s,p] of [[pc.a,pc.pts[0]],[pc.z,pc.pts[pc.pts.length-1]]]){const [x,y]=p;
        rs+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6.5" fill="#fff" stroke="${pc.col}" stroke-width="3"/>`;placed.push([x-8,y-8,x+8,y+8]);
        // changing lines: both platforms carry the same name, said once
        if(stSaid.some(q=>q[0]===s.n&&Math.hypot(q[1]-x,q[2]-y)<120))continue;
        const n=String(s.n||'').replace(/\s*(Station|駅|站)$/i,''),w=n.length*6.4+20;if(!n||!on(x,y))continue;
        // the stop itself already says "Akihabara": the station beside it needs no second label
        if(ds.some((i,k)=>i.title.toLowerCase().includes(n.toLowerCase())&&Math.hypot(P[k][0]-x,P[k][1]-y)<90))continue;
        // beside the ring where there is room (right, left, below, above): the ride's own line usually runs through one side
        const opts=[[x+11,y,[x+11,y-10,x+11+w,y+10],'r'],[x-11,y,[x-11-w,y-10,x-11,y+10],'l'],[x,y+20,[x-w/2,y+10,x+w/2,y+30],'b'],[x,y-20,[x-w/2,y-30,x+w/2,y-10],'t']],o=opts.find(o=>free(o[2])&&o[2][0]>0&&o[2][2]<W);
        if(!o)continue;placed.push(o[2]);stSaid.push([s.n,x,y]);html+=`<span class="rstn ${o[3]}" style="left:${o[0]}px;top:${o[1]}px">${esc(n)}</span>`}
      // each ride carries its line's badge (its letter or number in the line's colour, as on the platform signs) and its minutes;
      // each walk long enough to matter carries its minutes. Set on the route where it has room, or just beside a short leg
      const ink=c=>{const m=/^#?([0-9a-f]{6})$/i.exec(c||'');if(!m)return '#fff';const n=parseInt(m[1],16);return (.2126*(n>>16)+.7152*(n>>8&255)+.0722*(n&255))/255>.62?'#1E1E24':'#fff'};
      const badge=(pts,h,w)=>{for(const [f,dy] of [[.5,0],[.35,0],[.65,0],[.5,-20],[.5,20],[.3,-20],[.7,20],[.3,20],[.7,-20]]){const [mx,my0]=polyAt(pts,f),my=my0+dy,r=[mx-w/2,my-12,mx+w/2,my+12];
        if(!on(mx,my)||!freeOn(r))continue;placed.push(r);html+=`<span class="rbad" style="left:${mx}px;top:${my}px">${h}</span>`;return}};
      for(const pcs of HPC)if(pcs&&HM[HPC.indexOf(pcs)].mode==='metro'){const H=HM[HPC.indexOf(pcs)];pcs.forEach((pc,j)=>{const len=pc.pts.length>1?pc.pts.slice(1).reduce((a,q,i)=>a+Math.hypot(q[0]-pc.pts[i][0],q[1]-pc.pts[i][1]),0):0;
        if(pc.ln){const ref=String(pc.ref||pc.ln.replace(/\D+/g,'')||'').slice(0,3),t=durTxt(Math.round(pc.min));badge(pc.pts,`<i class="rln" style="--lc:${pc.col};--lt:${ink(pc.col)}">${esc(ref||'M')}</i>${t}`,t.length*6.6+(ref.length*7+18)+22)}
        else{const m=j===0?H.R.walkIn.min:j===pcs.length-1?H.R.walkOut.min:0;if(m>=3&&len>56)badge(pc.pts,`${ic('walk',11,2.4)}${m} min`,64)}})}
      for(let k=1;k<nh;k++){const kk=HKM[k-1];if(kk<.15||kk>90||['metro','move','far','rail'].includes(HM[k-1].mode)||inW(k))continue;const Q=HOP[k-1];
        if(Math.hypot(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1])<70)continue;const walk=HW[k-1],min=walk?Math.round(kk/4.5*60):carMinK(kk);
        badge(Q,`${ic(hopIcon(HM[k-1].mode),11,2.4)}${durTxt(min)}`,durTxt(min).length*6.6+36)}
      // a newly opened day draws itself in: the start time is kept, so a redraw while the map moves carries on instead of starting over
      const rk=UI.day+':'+ds.map(i=>i.id+(i.go||'')).join(),now=performance.now();if(MAP.rk!==rk){MAP.rk=rk;MAP.rt0=now}
      const el=(now-MAP.rt0)/1000;svg+=`<g class="droute${el<1.2&&!RMQ.matches?' rin':''}" style="--rd:${(-el).toFixed(2)}s">${rs}</g>`}
    for(const c of CL){if(c.k.length<2||!on(c.x,c.y))continue;const its=c.k.map(k=>ds[k]),nums=c.k.map(k=>NUM[k]),lab=nums.length<=3?nums.join(' · '):nums[0]+'–'+nums[nums.length-1];
      html+=`<span class="tgrp" style="left:${c.x}px;top:${c.y}px;--pc:${dc.color}" data-act="phzoom" data-ids="${its.map(i=>i.id).join(',')}" title="${esc(its.map(i=>i.title).join(', '))} · click to zoom in"><i>${lab}</i></span>`;
      const b=its[0].title+(its.length>1?' +'+(its.length-1):''),sub=its.map(i=>i.t).filter(Boolean).join(' · '),w=Math.min(190,Math.max(b.length,sub.length)*6.3+20),cy=c.y-17,lh=34;
      const R=[c.x+18,cy-lh/2,c.x+18+w,cy+lh/2],L=[c.x-18-w,cy-lh/2,c.x-18,cy+lh/2],side=free(R)&&R[2]<W?'r':free(L)&&L[0]>0?'l':'';
      if(side){placed.push(side==='r'?R:L);html+=`<span class="ilbl ${side}" style="left:${c.x+(side==='r'?-4:4)}px;top:${cy}px;max-width:${w}px" data-act="phzoom" data-ids="${its.map(i=>i.id).join(',')}"><b>${esc(b)}</b>${sub?`<small>${sub}</small>`:''}</span>`}}
    const hmDone=new Set();ds.forEach((i,k)=>{const [x,y]=P[k];dayIds.add(i.id);if(i.stay)dayIds.add(i.stay.id);if(!on(x,y)||inCl.has(k))return;const hm=!!i.hm;
      if(hm){if(hmDone.has(i.stay.id))return;hmDone.add(i.stay.id)}
      if(i.mv){const fl=i.mv.kind==='flight',col=fl?FLIGHTC:TRAINC,lab=(i.mvB?'Arrive · ':'Leave · ')+(i.code||'')+(i.mvB?'':' '+(i.t||''));
        html+=`<span class="mvst" style="left:${x}px;top:${y}px;--mc:${col}" data-item="${i.mv.id}" title="${esc(i.title)}">${ic(fl?'plane':'train',13,2.4)}</span>`;
        const w=lab.length*6.6+20,R=[x+16,y-12,x+16+w,y+12],L=[x-16-w,y-12,x-16,y+12],side=free(R)&&R[2]<W?'r':free(L)&&L[0]>0?'l':'';
        if(side){placed.push(side==='r'?R:L);html+=`<span class="ilbl ${side}" style="left:${x+(side==='r'?-4:4)}px;top:${y}px;max-width:${w}px" data-item="${i.mv.id}"><b>${esc(lab)}</b><small>${esc(String(i.title).slice(0,40))}</small></span>`}return}
      // the stay the day sets out from is its hotel sign, not a numbered stop; the stops count from 1 after it
      html+=hm?`<span class="ipin hotel big" style="left:${x}px;top:${y}px;--kc:${KIND.stay.fg}" data-item="${i.stay.id}" data-hov="${i.stay.id}" data-t="${esc(i.title)}" title="${esc(i.title)}">${ic(KIND.stay.icon,16,2.4)}</span>`
        :inW(k)?`<span class="wkpt" style="left:${x}px;top:${y}px" data-item="${i.id}" data-hov="${i.id}" data-t="${esc(i.title)}" title="${esc(i.title)}"></span>`
        :`<span class="tear${i.walk?' wk':''}" style="left:${x}px;top:${y}px;--pc:${dc.color}" data-item="${i.id}" data-hov="${i.id}" data-t="${esc(i.title)}"><i>${NUM[k]}</i></span>`;
      if(hm){const nm=(i.kind==='stay'?stayShort(i.stay||i):String(i.title).split(' · ★')[0].split(' | ')[0]),w=Math.min(190,Math.max(nm.length,9)*6.3+20),R=[x+20,y-17,x+20+w,y+17],L=[x-20-w,y-17,x-20,y+17],side=free(R)&&R[2]<W?'r':free(L)&&L[0]>0?'l':'';
        if(side){placed.push(side==='r'?R:L);html+=`<span class="ilbl pl ${side}" style="left:${x}px;top:${y}px;max-width:${w}px;--kc:${KIND.stay.fg}" data-item="${i.stay.id}">${stayNameLink(i.stay,nm)}<small>${esc(hmWhen(ds,i.stay.id))}</small></span>`}return}
      // a landmark inside a walk: its name only, small, beside its point
      if(inW(k)){const w=Math.min(150,i.title.length*5.9+16),R=[x+9,y-10,x+9+w,y+10],L=[x-9-w,y-10,x-9,y+10],side=free(R)&&R[2]<W?'r':free(L)&&L[0]>0?'l':'';
        if(side){placed.push(side==='r'?R:L);html+=`<span class="ilbl wkl ${side}" style="left:${x+(side==='r'?-12:12)}px;top:${y}px;max-width:${w}px" data-item="${i.id}">${esc(i.title)}${i.view?' <em>· from outside</em>':''}</span>`}return}
      const wk=walkOf(i),ttl=wk?wk.title:i.title,sub=[(i.fixed?'⏱ ':'')+(wk?wk.t||i.t||'':i.t||''),wk?i.title:'',tagTxt(i).toLowerCase()].filter(Boolean).join(' · '),w=Math.min(190,Math.max(ttl.length,sub.length)*6.3+20),lh=sub?34:24,cy=y-17*PZ;
      const R=[x+16,cy-lh/2,x+16+w,cy+lh/2],L=[x-16-w,cy-lh/2,x-16,cy+lh/2];const side=free(R)&&R[2]<W?'r':free(L)&&L[0]>0?'l':'';
      if(side){placed.push(side==='r'?R:L);html+=`<span class="ilbl${wk?' wkh':''} ${side}" style="left:${x+(side==='r'?-4:4)}px;top:${cy}px;max-width:${w}px" data-item="${wk?wk.id:i.id}"><b>${wk?ic('walk',11,2.6)+' ':''}${esc(ttl)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span>`}})}
  metroQuiet(quiet);
  // every stay with a spot of its own shows as a hotel sign; in the day's city, and close in, with its name, option and price
  if(LAYERS.places&&MAP.z>=7){const dc=UI.day&&cityOnDay(UI.day);for(const i of T.items){if(i.kind!=='stay'||dayIds.has(i.id)||typeof stayHasPlace!=='function'||!stayHasPlace(i))continue;
    const [x,y]=scr(i.lon,i.lat);if(!on(x,y))continue;dayIds.add(i.id);const K=KIND.stay,lab=MAP.z>=11||(dc&&i.city===dc.id&&MAP.z>=9);
    placed.push([x-16,y-16,x+16,y+16]);html+=`<span class="ipin hotel${lab?' big':''}" style="left:${x}px;top:${y}px;--kc:${K.fg}" data-item="${i.id}" data-hov="${i.id}" data-t="${esc(i.title)}" title="${esc(i.title)}">${ic(K.icon,lab?16:13,2.4)}</span>`;
    if(!lab)continue;const e=eachCost(i),nm=(i.kind==='stay'?stayShort(i.stay||i):String(i.title).split(' · ★')[0].split(' | ')[0]),sub=[i.grp?'Option '+i.alt+(isChosen(i)?' · chosen':''):'',e?fmtN(e)+' each':''].filter(Boolean).join(' · '),w=Math.min(190,Math.max(nm.length,sub.length)*6.3+20),lh=sub?34:24;
    const R=[x+20,y-lh/2,x+20+w,y+lh/2],L=[x-20-w,y-lh/2,x-20,y+lh/2],spot=[0,-24,24,-48,48].flatMap(dy=>[['r',dy,R],['l',dy,L]]).find(([sd,dy,r])=>free([r[0],r[1]+dy,r[2],r[3]+dy])&&(sd==='r'?r[2]<W:r[0]>0));
    // hotels side by side: the name takes the free side, or a line up or down; with no room at all the sign stands alone
    if(!spot)continue;const [side,dy,r0]=spot;placed.push([r0[0],r0[1]+dy,r0[2],r0[3]+dy]);
    html+=`<span class="ilbl pl ${side}" style="left:${x}px;top:${y+dy}px;max-width:${w}px;--kc:${K.fg}" data-item="${i.id}">${stayNameLink(i,nm)}${sub?`<small>${esc(sub)}</small>`:''}</span>`}}
  // places with coordinates, zoomed in, where there is room
  // places with a photo show the photo itself, at every zoom; in the Photos tab they all show
  if(LAYERS.photos&&!exOn()){const grp=[],mt=MAP.el.getBoundingClientRect().top;const mh=MAP.el.clientHeight;// the room a photo can grow into: between the tool column on the left and the sheet or panel on the right
    {const ml=MAP.el.getBoundingClientRect().left,vis=e=>e&&e.offsetParent!==null&&!e.classList.contains('hide')?e.getBoundingClientRect():null,tl=vis(document.querySelector('.tools')),sd=vis(document.querySelector('#side'));
      photoPin.l=tl&&tl.width<120?tl.right-ml:0;photoPin.r=sd&&sd.left>W/3?sd.left-ml:W}
    photoPin.w=W;photoPin.top=Math.max(0,...[...document.querySelectorAll('header.top,nav.nav,#mtabs,.gtabs,.xchips')].map(e=>{const b=e.getBoundingClientRect();return b.height&&b.bottom-mt<mh/2?b.bottom-mt:0}));
    for(const i of T.items){if(dayIds.has(i.id)||i.lat==null||!(i.photos&&i.photos.length)||['train','flight','ride'].includes(i.kind))continue;if(!(UI.cat==='Photos'||catOn(i.kind)))continue;if(i.grp&&!isChosen(i)&&!LAYERS.options)continue;
      const [x,y]=scr(i.lon,i.lat);if(!on(x,y,0))continue;dayIds.add(i.id);const g=grp.find(g=>Math.hypot(g.x-x,g.y-y)<44/MS);if(g)g.its.push(i);else grp.push({x,y,its:[i]})}
    if(quiet&&MAP.z<14.5)grp.length=0;
    for(const g of grp){const {x,its}=g;let y=g.y,r=[x-32,y-70,x+(its.length>1?42:30),y];if(its.length>1)while(!free(r)&&g.y-y<64){y-=8;r=[x-32,y-70,x+42,y]}if(!free(r))continue;placed.push(r);html+=quiet?photoPin(its,x,y).replace('class="phm','class="phm dim'):photoPin(its,x,y)}}
  if(LAYERS.places&&MAP.z>5.6)for(const i of T.items){if(dayIds.has(i.id))continue;if(i.lat==null||!catOn(i.kind)||i.kind==='stay'&&!isChosen(i)&&!LAYERS.options)continue;if(i.grp&&!isChosen(i)&&!LAYERS.options)continue;
    // a place's tier shows on its pin: Must ringed, Maybe faint, Skip not drawn
    const tr=typeof isPlaceItem==='function'&&isPlaceItem(i)?tierOf(i):'';if(tr==='skip')continue;
    if(quiet&&MAP.z<13.8)continue;const [x,y]=scr(i.lon,i.lat);if(!on(x,y))continue;const big=MAP.z>=10.5&&!quiet,h=(big?16:quiet?11:14)*PZ;const r=[x-h,y-h,x+h,y+h];if(!free(r))continue;placed.push(r);const K=KIND[i.kind]||KIND.other;
    html+=`<span class="ipin tipx${big?' big':''}${quiet||tr==='maybe'?' dim':''}${tr==='must'?' must':''}" style="left:${x}px;top:${y}px;--kc:${K.fg}" data-item="${i.id}" data-hov="${i.id}" data-t="${esc(i.title)}">${ic(K.icon,big?15:12,2.4)}</span>`;
    if(big){const d=dayOfItem(i);const sub=[d?'Day '+d:'',i.t||''].filter(Boolean).join(' · ');const w=Math.min(170,Math.max(i.title.length,sub.length)*6.3+20),lh=sub?34:24;
      const R=[x+20,y-lh/2,x+20+w,y+lh/2],L=[x-20-w,y-lh/2,x-20,y+lh/2];const side=free(R)&&R[2]<MAP.el.clientWidth?'r':free(L)&&L[0]>0?'l':'';
      if(side){placed.push(side==='r'?R:L);html+=`<span class="ilbl pl ${side}" style="left:${x}px;top:${y}px;max-width:${w}px;--kc:${K.fg}" data-item="${i.id}"><b>${esc(i.title)}</b>${sub?`<small>${sub}</small>`:''}</span>`}}}
  // sights around, from Wikipedia, when zoomed into a city: a small photo pin each, a name when there is room
  if(LAYERS.places&&MAP.z>=13&&!exOn()){const [clon,clat]=unscr(W/2,H/2);loadNear(clat,clon);const have=new Set(T.items.map(i=>(i.wiki||i.title).toLowerCase()));const seen=new Set();
    for(const k in NEAR.cache)for(const p of NEAR.cache[k]){if(seen.has(p.id)||have.has(p.t.toLowerCase()))continue;seen.add(p.id);const [x,y]=scr(p.lon,p.lat);if(!on(x,y))continue;
      const r=[x-13,y-13,x+13,y+13];if(!free(r))continue;placed.push(r);
      html+=`<span class="wpin${NEAR.sel===p.id?' on':''}${quiet?' dim':''}" style="left:${x}px;top:${y}px" data-wp="${p.id}" aria-label="${esc(p.t)}">${p.th?`<img src="${esc(p.th)}" alt="" loading="lazy">`:ic('sight',12,2.2)}</span>`;
      if(MAP.z>=14.2&&!quiet){const w=Math.min(150,p.t.length*6.2+8),R=[x+15,y-8,x+15+w,y+8];if(free(R)&&R[2]<W){placed.push(R);html+=`<span class="wlbl" style="left:${x+15}px;top:${y}px;max-width:${w}px" data-wp="${p.id}">${esc(p.t)}</span>`}}}}
  // Explore: the list's places as photo pins
  if(exOn()&&UI.xg){const G=gMap(scr,on,free,placed);svg+=G.s;html+=G.h}else html+=exPins(scr,on,free,placed);
  // notes on the map
  if(LAYERS.drawings)for(const n of T.notes){const [x,y]=scr(n.lon,n.lat);if(!on(x,y))continue;if(n.kind==='text'){html+=`<span class="tlabel" style="left:${x}px;top:${y}px" data-note="${n.id}">${esc(n.text)}</span>`;continue}html+=`<span class="npin" style="left:${x}px;top:${y}px" data-note="${n.id}">${ic('note',11,2.2)} ${esc(n.text)}</span>`}
  if(MAP.ml)hideUnder(MAP.ml,placed.filter(r=>r[2]-r[0]>28&&!r.keep).map(r=>[unscr(r[0]-30,r[3]+6),unscr(r[2]+30,r[1]-6)]),lf<.05&&!quiet?[]:wayOver(WOVER).map(Q=>Q.map(q=>unscr(q[0],q[1]))));
  // a fare hovered in the train panel: its route on the map
  if(UI.thov&&UI.panel==='train'){const A=STA.get(UI.thov[0]),B=STA.get(UI.thov[1]);if(A&&B){const tr=trackOf(UI.thov[0],UI.thov[1])||railRoute(A,B),ll=tr||[[A.lon,A.lat],[B.lon,B.lat]];const p=wayClean(ll.map(q=>scr(q[0],q[1])),1.4,20);const d=pathD(p);
    // the real track when it is known; otherwise a dashed straight line, labelled as such
    svg+=`<path d="${d}" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="#111827" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"${tr?'':' stroke-dasharray="2 10"'}/>`;
    if(!tr){const mq=[(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2];html+=`<span class="thlbl thest" style="left:${mq[0].toFixed(1)}px;top:${mq[1].toFixed(1)}px">Straight line · track not on the map</span>`}
    for(const [q,S] of [[p[0],A],[p[p.length-1],B]]){svg+=`<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="6.5" fill="#fff" stroke="#111827" stroke-width="3"/>`;html+=`<span class="thlbl" style="left:${q[0].toFixed(1)}px;top:${q[1].toFixed(1)}px">${esc(S.city)}</span>`}}}
  MAP.ov.innerHTML=`<svg width="${W}" height="${H}" aria-hidden="false"><defs><filter id="tsh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#101828" flood-opacity=".16"/></filter></defs>${svg}<g id="tails" filter="url(#tsh)"></g><path id="penp" stroke="#7C3AED" stroke-width="3" fill="none" stroke-linecap="round"/></svg>${html}`;
  bubbles();if(typeof rpMap==='function')rpMap();
}
// each tag's white pill and its tail are one shape with one shadow, so the joint has no seam
function bubbles(){const g=MAP.ov.querySelector('#tails');if(!g)return;const o=MAP.ov.getBoundingClientRect();let out='';
  MAP.ov.querySelectorAll('[data-t]').forEach(el=>{if(el.classList.contains('tipx'))return;const b=el.getBoundingClientRect();if(!b.width)return;const [sx,sy,rad]=el.dataset.t.split(',').map(Number);if(isNaN(sx)||isNaN(sy))return;const r=[b.left-o.left,b.top-o.top,b.right-o.left,b.bottom-o.top],h=r[3]-r[1];
    const op=el.style.opacity;out+=(op&&op<1?`<g opacity="${op}">`:'<g>')+`<rect x="${(r[0]+1.5).toFixed(1)}" y="${(r[1]+1.5).toFixed(1)}" width="${(r[2]-r[0]-3).toFixed(1)}" height="${(h-3).toFixed(1)}" rx="${(h/2-1.5).toFixed(1)}" fill="#fff" stroke="#fff" stroke-width="3"/>`+tagTail([r[0]+1.5,r[1]+1.5,r[2]-1.5,r[3]-1.5],sx,sy,rad)+'</g>'});
  g.innerHTML=out}
// ---------- streets for the day's hops: a graph from the road features the base map has loaded, searched with A* ----------
const ROUTES=new Map();let RWANT=[],RTIMER=0;
// the ways already found are kept on this device, so a day opens with its paths in place (and without a connection too)
const WAYK='trip-ways1';let WAYT=0;
try{for(const [k,m,i,o,q] of JSON.parse(localStorage.getItem(WAYK)||'[]')){const pts=[];let x=0,y=0;for(let j=0;j<q.length;j+=2)pts.push([(x+=q[j])/1e5,(y+=q[j+1])/1e5]);ROUTES.set(k,{pts,m,in:i,out:o})}}catch(e){}
function waysKeep(){if(WAYT)return;WAYT=setTimeout(()=>{WAYT=0;const L=[...ROUTES].filter(([,r])=>r.pts).slice(-400).map(([k,r])=>{let x=0,y=0;const q=[],c=Math.cos(r.pts[0][1]*Math.PI/180);
    for(const [a,b] of wayThin(r.pts.map(p=>[p[0]*c,p[1]]),1.2e-5)){const u=Math.round(a/c*1e5),v=Math.round(b*1e5);q.push(u-x,v-y);x=u;y=v}return [k,Math.round(r.m),Math.round(r.in||0),Math.round(r.out||0),q]});
    try{localStorage.setItem(WAYK,JSON.stringify(L))}catch(e){try{localStorage.removeItem(WAYK)}catch(e){}}},1500)}
function polyAt(Q,f){let L=0;for(let k=1;k<Q.length;k++)L+=Math.hypot(Q[k][0]-Q[k-1][0],Q[k][1]-Q[k-1][1]);let t=L*f;
  for(let k=1;k<Q.length;k++){const s=Math.hypot(Q[k][0]-Q[k-1][0],Q[k][1]-Q[k-1][1]);if(t<=s&&s>0)return [Q[k-1][0]+(Q[k][0]-Q[k-1][0])*t/s,Q[k-1][1]+(Q[k][1]-Q[k-1][1])*t/s];t-=s}return Q[Q.length-1]}
// what the hotel pin says about the day: "Start of the day · back 13:30 · end of the day"
function hmWhen(ds,id){const L=ds.filter(i=>i.hm&&i.stay.id===id).map(i=>i.hm==='a'?'Start of the day':i.hm==='in'?'Check in '+(i.t||''):i.hm==='back'?'Back '+(i.t||''):'End of the day');return L.join(' · ').replace(/ · End of the day$/,' · end')}
function hopRoute(a,b,mode){const k=mode+':'+a.lon.toFixed(5)+','+a.lat.toFixed(5)+'>'+b.lon.toFixed(5)+','+b.lat.toFixed(5),r=ROUTES.get(k);
  if(r)return r.pts?r:null;if(km(a,b)<(mode==='foot'?5:60)&&!RWANT.some(w=>w.k===k)){RWANT.push({k,a,b,mode});clearTimeout(RTIMER);RTIMER=setTimeout(solveRoutes,60)}return null}
// the streets come from the most detailed road tiles around the hop, read directly (whatever the map's zoom), and cached
let RBUSY=false;
async function solveRoutes(){if(RBUSY||!RWANT.length)return;RBUSY=true;let got=0,t0=performance.now();
  try{while(RWANT.length){const w=RWANT.shift();if(ROUTES.has(w.k))continue;ROUTES.set(w.k,{pending:1});let r=null;
      try{r=await routeLeg(w.a,w.b,w.mode);
        // no way through in one go: the hop is cut at its middle and each half routed (a long ride to an airport needs fewer tiles per half);
        // a walk that still finds no way (stairs, levels, covered passages missing from the tiles) tries the streets that cars use
        if(!r&&km(w.a,w.b)>.04){const m={lon:(w.a.lon+w.b.lon)/2,lat:(w.a.lat+w.b.lat)/2},r1=await routeLeg(w.a,m,w.mode),r2=r1&&await routeLeg(m,w.b,w.mode);
          if(r1&&r2)r={pts:[...r1.pts.slice(0,-1),...r2.pts.slice(1)],m:r1.m+r2.m,in:r1.in,out:r2.out}}
        if(!r&&w.mode==='foot')r=await routeLeg(w.a,w.b,'car')}catch(e){}
      if(r){ROUTES.set(w.k,r);waysKeep();got++;if(performance.now()-t0>400){t0=performance.now();got=0;drawMap()}}else ROUTES.set(w.k,{fail:1})}}
  finally{RBUSY=false}if(got)drawMap()}
// one hop on the streets: the most detailed road tiles first; a long car ride (a station or an airport to town) needs more tiles than the
// detailed zoom allows, and when the tiles give no way through (too many tiles, or a gap in the graph) the next zoom out is tried
async function routeLeg(a,b,mode){const pad=Math.max(.004,Math.abs(a.lon-b.lon)*.25,Math.abs(a.lat-b.lat)*.25),box=[Math.min(a.lon,b.lon)-pad,Math.min(a.lat,b.lat)-pad,Math.max(a.lon,b.lon)+pad,Math.max(a.lat,b.lat)+pad];
  // a car's end may sit off the road graph (a terminal, a canyon walk): it may be farther from the nearest road than a walk's
  const d=km(a,b),lim=mode==='car'?d>10?1500:1000:600;
  for(const z of mode==='foot'?[14,13]:d<4?[14,13,12]:[13,12,11,10]){const fs=await roadTiles(...box,z);const g=fs&&fs.length&&roadGraph(mode,fs);const r=g&&routeOn(g,[a.lon,a.lat],[b.lon,b.lat],z<=11?2500:lim,mode);if(r)return r}return null}
let TURL=null;const TILEC=new Map();
async function roadTiles(x0,y0,x1,y1,z){if(!TURL)TURL=fetch(OFM+'/planet').then(r=>r.json()).then(j=>j.tiles[0]);const url=await TURL;
  const n=2**z,tx=l=>Math.floor((l+180)/360*n),ty=l=>Math.floor(merc(l)*n),X0=tx(x0),X1=tx(x1),Y0=ty(y1),Y1=ty(y0);if((X1-X0+1)*(Y1-Y0+1)>36)return null;
  const jobs=[];for(let x=X0;x<=X1;x++)for(let y=Y0;y<=Y1;y++){const key=z+'/'+x+'/'+y;if(!TILEC.has(key))TILEC.set(key,fetch(url.replace('{z}',z).replace('{x}',x).replace('{y}',y)).then(r=>r.ok?r.arrayBuffer():null).then(b=>b?mvtRoads(b,z,x,y):[]).catch(()=>{TILEC.delete(key);return []}));jobs.push(TILEC.get(key))}
  return (await Promise.all(jobs)).flat()}
// a small reader for Mapbox vector tiles: only the 'transportation' layer's lines, with their class, subclass, bridge or tunnel, ramp
function mvtRoads(buf,z,tx,ty){const b=new Uint8Array(buf),dv=new DataView(buf);let p=0;
  const vi=()=>{let r=0,s=1,x;do{x=b[p++];r+=(x&127)*s;s*=128}while(x&128);return r},skip=t=>{if(t===0)vi();else if(t===1)p+=8;else if(t===2){const l=vi();p+=l}else if(t===5)p+=4},zz=v=>v%2?-(v+1)/2:v/2;
  const td=new TextDecoder(),out=[];
  while(p<b.length){const tag=vi();if(tag>>3!==3||(tag&7)!==2){skip(tag&7);continue}const end=vi()+p;let name='',ext=4096;const keys=[],vals=[],feats=[];
    while(p<end){const t=vi(),f=t>>3;
      if(f===1){const l=vi();name=td.decode(b.subarray(p,p+l));p+=l}
      else if(f===3){const l=vi();keys.push(td.decode(b.subarray(p,p+l)));p+=l}
      else if(f===4){const e=vi()+p;let v=null;while(p<e){const t2=vi(),f2=t2>>3;if(f2===1){const l=vi();v=td.decode(b.subarray(p,p+l));p+=l}else if(f2===2){v=dv.getFloat32(p,true);p+=4}else if(f2===3){v=dv.getFloat64(p,true);p+=8}else if(f2===4||f2===5)v=vi();else if(f2===6)v=zz(vi());else if(f2===7)v=!!vi();else skip(t2&7)}vals.push(v)}
      else if(f===5)ext=vi();else if(f===2){const l=vi();feats.push([p,p+l]);p+=l}else skip(t&7)}
    if(name!=='transportation'){p=end;continue}
    const sc=1/(ext*2**z),toLL=(px,py)=>[(tx+px/ext)/2**z*360-180,unmerc((ty+py/ext)/2**z)];
    for(const [s0,e0] of feats){p=s0;let type=0,tags=[],geo=[];
      while(p<e0){const t=vi(),f=t>>3;if(f===2||f===4){const e=vi()+p,arr=[];while(p<e)arr.push(vi());f===2?tags=arr:geo=arr}else if(f===3)type=vi();else skip(t&7)}
      if(type!==2)continue;const pr={};for(let i=0;i<tags.length;i+=2)pr[keys[tags[i]]]=vals[tags[i+1]];
      const ls=[];let cx=0,cy=0,cur=null;for(let i=0;i<geo.length;){const c=geo[i++],id=c&7,cnt=c>>3;
        if(id===1||id===2){for(let j=0;j<cnt;j++){cx+=zz(geo[i++]);cy+=zz(geo[i++]);if(id===1){cur=[];ls.push(cur)}cur.push(toLL(cx,cy))}}}
      out.push({properties:pr,geometry:{type:'MultiLineString',coordinates:ls}})}
    p=end}
  return out}
const gdist=(a,b)=>{const kx=111320*Math.cos(a[1]*Math.PI/180);return Math.hypot((a[0]-b[0])*kx,(a[1]-b[1])*110574)};
function roadGraph(mode,fs){
  const car=new Set(['motorway','trunk','primary','secondary','tertiary','minor','service']),no=new Set(['rail','transit','ferry','aerialway','pier']);
  const nodes=[],adj=[],key=new Map(),cell=new Map(),C=.0001;
  const id=(lon,lat)=>{const k=Math.round(lon*2e5)+','+Math.round(lat*2e5);let i=key.get(k);if(i!=null)return i;i=nodes.length;nodes.push([lon,lat]);adj.push([]);key.set(k,i);
    const ck=Math.floor(lon/C)+','+Math.floor(lat/C);let a=cell.get(ck);if(!a)cell.set(ck,a=[]);a.push(i);return i};
  // a way's cost: its length, a little less on footpaths and quiet streets for a walk, a little more beside heavy traffic
  const link=(i,j,w=1)=>{if(i===j)return;const d=gdist(nodes[i],nodes[j])*w;adj[i].push(j,d);adj[j].push(i,d)},FW={path:.92,pedestrian:.9,track:.95,primary:1.12,secondary:1.08,trunk:1.3,service:1.05};
  for(const f of fs){const p=f.properties||{},cl=p.class;if(no.has(cl))continue;
    if(mode==='car'?!car.has(cl):(cl==='motorway'||cl==='trunk'&&p.ramp===1||p.brunnel==='tunnel'&&car.has(cl)))continue;
    const g=f.geometry,ls=g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[];
    const w=mode==='foot'?FW[cl]||1:cl==='service'?1.3:1;for(const l of ls){let prev=-1;for(const c of l){const i=id(c[0],c[1]);if(prev>=0)link(prev,i,w);prev=i}}}
  // ends that touch without sharing a point (tile edges, crossings drawn without a node) are joined when within 4 m
  for(let i=0;i<nodes.length;i++){const [lon,lat]=nodes[i],x=Math.floor(lon/C),y=Math.floor(lat/C);
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const a=cell.get((x+dx)+','+(y+dy));if(a)for(const j of a)if(j>i&&gdist(nodes[i],nodes[j])<9)link(i,j)}}
  // a street that ends on the side of another (no shared point in the tiles) is joined to it, up to 12 m away
  const S=.0002,seg=new Map(),segs=[];for(let i=0;i<nodes.length;i++){const e=adj[i];for(let k=0;k<e.length;k+=2){const j=e[k];if(j<i)continue;segs.push([i,j]);
      const a=nodes[i],b=nodes[j],x0=Math.floor(Math.min(a[0],b[0])/S),x1=Math.floor(Math.max(a[0],b[0])/S),y0=Math.floor(Math.min(a[1],b[1])/S),y1=Math.floor(Math.max(a[1],b[1])/S);
      if((x1-x0+1)*(y1-y0+1)>400)continue;for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const ck=x+','+y;let l=seg.get(ck);if(!l)seg.set(ck,l=[]);l.push(segs.length-1)}}}
  const n0=nodes.length;for(let i=0;i<n0;i++){if(adj[i].length!==2)continue;const p=nodes[i],kx=111320*Math.cos(p[1]*Math.PI/180),x=Math.floor(p[0]/S),y=Math.floor(p[1]/S);let best=null,bd=12;
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const l=seg.get((x+dx)+','+(y+dy));if(l)for(const si of l){const [u,v]=segs[si];if(u===i||v===i||u===adj[i][0]||v===adj[i][0])continue;
      const A=nodes[u],B=nodes[v],ax=(B[0]-A[0])*kx,ay=(B[1]-A[1])*110574,px=(p[0]-A[0])*kx,py=(p[1]-A[1])*110574,L2=ax*ax+ay*ay,t=L2?Math.max(0,Math.min(1,(px*ax+py*ay)/L2)):0,d=Math.hypot(px-ax*t,py-ay*t);
      if(d<bd){bd=d;best=[u,v,t]}}}
    if(best){const [u,v,t]=best,A=nodes[u],B=nodes[v],q=nodes.length;nodes.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t]);adj.push([]);link(u,q);link(q,v);link(i,q)}}
  // pieces: routes start and end on a large connected piece, never on a stray fragment
  const comp=new Int32Array(nodes.length).fill(-1),size=[];for(let s0=0;s0<nodes.length;s0++){if(comp[s0]>=0)continue;const c=size.length;let q=[s0],n=0;comp[s0]=c;
    while(q.length){const i=q.pop();n++;const e=adj[i];for(let k=0;k<e.length;k+=2)if(comp[e[k]]<0){comp[e[k]]=c;q.push(e[k])}}size.push(n)}
  return {nodes,adj,comp,size}}
// the way between two points on the streets. Both ends join the nearest point of a street, not its nearest corner, and every turn costs a
// few metres, so a route keeps to one street and turns once, instead of climbing a grid of streets like a staircase.
// in, out: how far each end is from its street, in metres
function routeOn(G,a,b,snap=600,mode='foot'){
  const {nodes,adj}=G;if(!nodes.length)return null;const big=Math.max(...G.size)*.3;
  const cut=(u,v)=>{const e=adj[u];for(let k=0;k<e.length;k+=2)if(e[k]===v){const w=e[k+1];e.splice(k,2);return w}return 0};
  const join=(p,c)=>{const kx=111320*Math.cos(p[1]*Math.PI/180),ky=110574;let B=null,bd=1e9;
    for(let u=0;u<nodes.length;u++){const cu=u<G.comp.length?G.comp[u]:-1;if(c==null?cu<0||G.size[cu]<big:cu>=0&&cu!==c)continue;const A=nodes[u],e=adj[u],px=(p[0]-A[0])*kx,py=(p[1]-A[1])*ky;
      for(let k=0;k<e.length;k+=2){const v=e[k];if(v<u)continue;const V=nodes[v],ax=(V[0]-A[0])*kx,ay=(V[1]-A[1])*ky,L2=ax*ax+ay*ay,t=L2?Math.max(0,Math.min(1,(px*ax+py*ay)/L2)):0,d=Math.hypot(px-ax*t,py-ay*t);if(d<bd){bd=d;B=[u,v,t,cu]}}}
    if(!B||bd>snap)return null;const [u,v,t,cu]=B;if(t<.02)return [u,bd,cu];if(t>.98)return [v,bd,cu];
    const A=nodes[u],V=nodes[v],q=nodes.length,w=cut(u,v);cut(v,u);nodes.push([A[0]+(V[0]-A[0])*t,A[1]+(V[1]-A[1])*t]);adj.push([u,w*t,v,w*(1-t)]);adj[u].push(q,w*t);adj[v].push(q,w*(1-t));return [q,bd,cu]};
  const S=join(a,null);if(!S)return null;const E=join(b,S[2]);if(!E)return null;const s=S[0],t=E[0];if(s===t)return {pts:[a,nodes[s],b],m:S[1]+E[1],in:S[1],out:E[1]};
  // searched street by street (each state is a stretch and the way it is walked), so a turn can be counted
  const n=nodes.length,off=new Int32Array(n+1);for(let i=0;i<n;i++)off[i+1]=off[i]+adj[i].length/2;const N=off[n],own=new Int32Array(N),to=new Int32Array(N);
  for(let i=0;i<n;i++)for(let k=0;k<adj[i].length;k+=2){own[off[i]+k/2]=i;to[off[i]+k/2]=adj[i][k]}
  const g=new Float64Array(N).fill(Infinity),head=new Float32Array(N),from=new Int32Array(N).fill(-1),done=new Uint8Array(N),H=[],kx=111320*Math.cos(a[1]*Math.PI/180),P=mode==='car'?45:16,hf=mode==='car'?1:.9;
  const push=(f,i)=>{H.push([f,i]);let c=H.length-1;while(c>0){const p=(c-1)>>1;if(H[p][0]<=H[c][0])break;[H[p],H[c]]=[H[c],H[p]];c=p}};
  const pop=()=>{const top=H[0],l=H.pop();if(H.length){H[0]=l;let c=0;for(;;){const a2=2*c+1,b2=a2+1;let m=c;if(a2<H.length&&H[a2][0]<H[m][0])m=a2;if(b2<H.length&&H[b2][0]<H[m][0])m=b2;if(m===c)break;[H[m],H[c]]=[H[c],H[m]];c=m}}return top};
  // (a stretch of a few metres, where two streets meet, has no direction of its own: it keeps the one it was reached with)
  const go=(i,h0,g0,pr)=>{const e=adj[i];for(let k=0;k<e.length;k+=2){const id=off[i]+k/2,j=e[k];if(done[id]||pr>=0&&j===own[pr])continue;const dx=(nodes[j][0]-nodes[i][0])*kx,dy=(nodes[j][1]-nodes[i][1])*110574;let h=h0,c=e[k+1];
      if(Math.hypot(dx,dy)>7){h=Math.atan2(dy,dx);if(h0<9){let d=Math.abs(h-h0);if(d>Math.PI)d=2*Math.PI-d;if(d>.5)c+=P*Math.min(1,(d-.5)/.9)*(d>2.5?3:1)}}
      const ng=g0+c;if(ng<g[id]){g[id]=ng;head[id]=h;from[id]=pr;push(ng+gdist(nodes[j],nodes[t])*hf,id)}}};
  go(s,99,0,-1);let steps=0,last=-1;
  while(H.length&&steps++<900000){const [,id]=pop();if(done[id])continue;done[id]=1;if(to[id]===t){last=id;break}go(to[id],head[id],g[id],id)}
  if(last<0)return null;const path=[nodes[t]];for(let i=last;i>=0;i=from[i])path.push(nodes[own[i]]);path.reverse();
  let m=S[1]+E[1];for(let k=1;k<path.length;k++)m+=gdist(path[k-1],path[k]);if(m>4*gdist(a,b)+400)return null;return {pts:[a,...path,b],m,in:S[1],out:E[1]}}
function drawPenPreview(){const p=$('#penp');if(!p||!MAP.pen)return;const pts=MAP.pen.map(q=>scr(q[0],q[1]));
  if(MAP.penKind==='area'){const a=pts[0],b=pts[pts.length-1];const r=Math.hypot(b[0]-a[0],b[1]-a[1]);p.setAttribute('d',`M${a[0]-r},${a[1]}a${r},${r} 0 1,0 ${2*r},0a${r},${r} 0 1,0 ${-2*r},0`);p.setAttribute('stroke','#3B82F6');return}
  p.setAttribute('stroke',MAP.penKind==='route'?'#2563EB':'#7C3AED');p.setAttribute('d',pathD(pts))}
function addMapThing(tool,lon,lat){if(tool==='text'||tool==='note'){const n=tool==='note';ask({title:n?'Leave a note here':'Write on the map',label:n?'Note':'Text',long:n,ok:'Add'}).then(text=>{if(text)change(()=>T.notes.push({id:uid(),by:ME,...(n?{}:{kind:'text'}),text,lon,lat}),{text:(n?'left a note: ':'wrote on the map: ')+text})});return}
  else{const near=T.cities.filter(c=>!c.travel).sort((a,b)=>km({lat,lon},a)-km({lat,lon},b))[0];const it={id:uid(),kind:'place',title:'New place',city:near?near.id:null,dOff:null,lat,lon,status:'idea',by:ME,votes:[],comments:[],photos:[],cur:'COP',per:'each',dur:60};
    change(()=>T.items.push(it),{text:'dropped a pin'});MAP.tool='sel';renderTools();openEditor(it.id)}}

// ---------- sights near the map centre (Wikipedia geosearch), cached per 2 km cell ----------
const NEAR=(()=>{let c={};try{c=JSON.parse(localStorage.getItem('trip-near')||'{}')}catch(e){}return {cache:c,ask:null,fail:0,sel:null}})();
function loadNear(lat,lon){const k=(Math.round(lat*50)/50).toFixed(2)+','+(Math.round(lon*50)/50).toFixed(2);if(NEAR.cache[k]||NEAR.ask||Date.now()-NEAR.fail<30000)return;NEAR.ask=k;
  wiki({action:'query',generator:'geosearch',ggscoord:lat.toFixed(4)+'|'+lon.toFixed(4),ggsradius:3000,ggslimit:40,prop:'coordinates|pageimages|description',piprop:'thumbnail',pithumbsize:160})
  .then(j=>{NEAR.cache[k]=Object.values((j.query||{}).pages||{}).filter(p=>p.coordinates).map(p=>({id:p.pageid,t:p.title,d:p.description||'',lat:p.coordinates[0].lat,lon:p.coordinates[0].lon,th:p.thumbnail?p.thumbnail.source:''}));
    NEAR.ask=null;const ks=Object.keys(NEAR.cache);if(ks.length>60)delete NEAR.cache[ks[0]];try{localStorage.setItem('trip-near',JSON.stringify(NEAR.cache))}catch(e){}drawMap()})
  .catch(()=>{NEAR.ask=null;NEAR.fail=Date.now()})}
function nearById(id){for(const k in NEAR.cache){const p=NEAR.cache[k].find(p=>p.id===+id);if(p)return p}return null}

// ---------- street level: the trip's neighbouring cities as pins held at the screen edge (tap to fly there) ----------
// neighbouring cities off screen, at street level: a tab on the left or right edge of the map, at the height of the
// direction they lie in; it follows the map while dragging
function drawEdges(W,H,placed){const box=MAP.edges;if(!box)return;const f=MAP.pinF||0;if(f<=0){box.innerHTML='';return}
  W=W||MAP.el.clientWidth;H=H||MAP.el.clientHeight;box.style.opacity=f.toFixed(2);box.innerHTML=edgePins(W,H,placed)}
function edgePins(W,H,placed){const cs=T.cities.filter(c=>!c.travel);if(!cs.length)return '';const [clon,clat]=unscr(W/2,H/2);const here={lon:clon,lat:clat};
  const cur=cs.reduce((a,c)=>km(here,c)<km(here,a)?c:a,cs[0]);const k=cs.indexOf(cur);const st=cityStarts();
  const ph=innerWidth<=820,F=ph?null:mapFree(),it=$('#itin'),pl=F&&it&&!it.classList.contains('hide')&&!it.classList.contains('sky')?it.getBoundingClientRect().right-F.r.left:0,sd=$('#side'),pr=F&&sd&&!sd.classList.contains('hide')?W-(sd.getBoundingClientRect().left-F.r.left):0,lims={l:[ph?320:500,ph?H-200:F.y1],r:[ph?175:160,ph?H-200:F.y1]},cx=F?(F.x0+F.x1)/2:W/2,cy=F?(F.y0+F.y1)/2:H/2,used={l:[],r:[]};let h='';
  for(const c of [cs[k-1],cs[k+1]]){if(!c)continue;const [x,y]=scr(c.lon,c.lat);if(x>-20&&x<W+20&&y>-20&&y<H+20)continue;
    const dx=x-cx,dy=y-cy,side=dx<0?'l':'r',ex=side==='l'?pl:W-pr;let ey=Math.abs(dx)>1?cy+dy*(ex-cx)/dx:(dy<0?-1e4:1e4);
    const [t0,t1]=lims[side];ey=clamp(ey,t0+22,t1-22);for(const u of used[side])if(Math.abs(u-ey)<50)ey=u+(ey>=u&&u+50<t1-22?50:-50);used[side].push(ey);
    const d=Math.round(km(here,c)),name=esc(c.name.split(' · ')[0]),w=Math.max(name.length*7.4,fmtN(d).length*6.4+22)+66;
    if(placed)placed.push(side==='l'?[pl,ey-24,pl+w+8,ey+24]:[W-pr-w-8,ey-24,W-pr,ey+24]);
    h+=`<span class="epin ${side}" style="top:${ey.toFixed(0)}px;${side==='l'?`left:${pl}`:`right:${pr}`}px;--pc:${c.color}" data-goto="${c.id}" aria-label="Go to ${esc(c.name)}"><i>${ic(side==='l'?'chevl':'chev',14,2.6)}</i><b>${st[c.id]}</b><small><em>${name}</em>${fmtN(d)} km</small></span>`}
  return h}
// ---------- city trains: each metro line in its own colour under the map's labels, stations once zoomed in ----------
// data/metro.json (tools/metro.py, OpenStreetMap) carries the fares too (tools/metro_fares.json, from the operators' pages)
let METRO=null;const METROL=['metro-case','metro','metro-st','metro-st-label'];
const metroName=l=>(l.n||l.ref||'').replace(/\s*\([^)]*\)\s*/g,' ').replace(/\s*-+>.*$/,'').trim();
function metroInit(){const m=MAP.ml;if(!m||METRO)return;METRO={};
  fetch('data/metro.json?v='+DATAV).then(r=>r.json()).then(d=>{METRO=d;METRO.ctr={};const F=[],S=[];
    for(const [cid,c] of Object.entries(d.cities||{})){
      for(const l of c.lines||[])for(const p of l.c||[]){const q=[];let x=0,y=0;for(let i=0;i<p.length;i+=2){x+=p[i];y+=p[i+1];q.push([x/1e5,y/1e5])}
        if(q.length>1)F.push({type:'Feature',properties:{col:l.col||'#6B7280'},geometry:{type:'LineString',coordinates:q}})}
      const st=c.st||[];if(st.length)METRO.ctr[cid]=[st.reduce((a,s)=>a+s[2],0)/st.length,st.reduce((a,s)=>a+s[1],0)/st.length];
      for(const s of st)S.push({type:'Feature',properties:{n:s[0]},geometry:{type:'Point',coordinates:[s[2],s[1]]}})}
    const before=m.getLayer('road-label')?'road-label':undefined,W=(a,b,c)=>['interpolate',['linear'],['zoom'],9,a,13,b,16,c];
    m.addSource('metro',{type:'geojson',data:{type:'FeatureCollection',features:F}});m.addSource('metrost',{type:'geojson',data:{type:'FeatureCollection',features:S}});
    m.addLayer({id:'metro-case',type:'line',source:'metro',minzoom:9,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#fff','line-width':W(1.6,4.6,8)}},before);
    m.addLayer({id:'metro',type:'line',source:'metro',minzoom:9,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','col'],'line-width':W(.8,2.6,5),'line-opacity':METROP}},before);
    m.addLayer({id:'metro-st',type:'circle',source:'metrost',minzoom:12.5,paint:{'circle-radius':['interpolate',['linear'],['zoom'],12.5,2,16,5],'circle-color':'#fff','circle-stroke-color':'#1E1E24','circle-stroke-width':1.2}},before);
    m.addLayer({id:'metro-st-label',type:'symbol',source:'metrost',minzoom:14,layout:{'text-field':['get','n'],'text-font':['Noto Sans Bold'],'text-size':10,'text-offset':[0,.9],'text-anchor':'top','text-padding':6,'text-optional':true},paint:{'text-color':'#374151','text-halo-color':'#fff','text-halo-width':1.3}});
    metroShow();drawMap()}).catch(()=>{METRO=null})}
// a line's own colour, deepened when it is a pale grey (Tokyo's silver Hibiya line) that on the light map would read as a road;
// coloured lines keep their colour, the dark edge under every ride keeps the light ones readable
function lineInk(c){const m=/^#?([0-9a-f]{6})$/i.exec(c||'');if(!m)return c;const n=parseInt(m[1],16),r=n>>16,g=n>>8&255,b=n&255;
  if((.2126*r+.7152*g+.0722*b)/255<.55||Math.max(r,g,b)-Math.min(r,g,b)>40)return c;const k=.68,h=v=>Math.round(v*k).toString(16).padStart(2,'0');return '#'+h(r)+h(g)+h(b)}
// while a day's route is on the map the rest of the city's network is hidden, as in a directions view: only the day's rides show,
// drawn over the map in their own colours
const METROP=['interpolate',['linear'],['zoom'],9,.45,12,.9];
function metroQuiet(q){const m=MAP.ml;if(!m||!m.getLayer('metro')||MAP.mq===q)return;MAP.mq=q;
  METROL.forEach(id=>m.setLayoutProperty(id,'visibility',q||LAYERS.metro===false?'none':'visible'));
  // and the base map steps back under the route: street outlines and railways soften, so the day's lines are the strongest thing on it
  const Q=[['road-cas','line-opacity',.5],['br-cas','line-opacity',.5],['ped-cas','line-opacity',.5],['rail','line-opacity',.3],['rail-ties','line-opacity',0],['br-rail','line-opacity',.4]];
  MAP.mq0=MAP.mq0||{};for(const [id,k,v] of Q){if(!m.getLayer(id))continue;if(!(id in MAP.mq0))MAP.mq0[id]=m.getPaintProperty(id,k)??1;m.setPaintProperty(id,k,q?v:MAP.mq0[id])}}
function metroShow(){const m=MAP.ml;if(!m||!m.getLayer('metro'))return;MAP.mq=null;const v=LAYERS.metro===false?'none':'visible';METROL.forEach(id=>m.setLayoutProperty(id,'visibility',v))}
// near a city with trains: what a ride and a pass cost there, one tap from the details
const METRON={tokyo:'Tokyo',osaka:'Osaka',kyoto:'Kyoto',shanghai:'Shanghai',shenzhen:'Shenzhen',hongkong:'Hong Kong',guangzhou:'Guangzhou',chongqing:'Chongqing',chengdu:'Chengdu',xian:'Xi’an',beijing:'Beijing'};
function metroCity(){if(!METRO||!METRO.ctr||MAP.z<10.5||LAYERS.metro===false)return null;const r=MAP.el.getBoundingClientRect(),[lon,lat]=unscr(r.width/2,r.height/2);
  let best=null,bd=30;for(const [cid,[x,y]] of Object.entries(METRO.ctr)){const d=km({lat,lon},{lat:y,lon:x});if(d<bd&&METRO.fares&&METRO.fares[cid]){bd=d;best=cid}}return best}
function metroFare(){let el=$('#mfare');const cid=metroCity();if(!cid){el&&el.remove();return}
  if(!el){el=document.createElement('div');el.id='mfare';el.className='mfare';MAP.el.appendChild(el);el.addEventListener('click',e=>{if(e.target.closest('a'))return;e.stopPropagation();el.classList.toggle('open');metroFare()})}
  if(el.dataset.c===cid&&el.dataset.o===String(el.classList.contains('open')))return;el.dataset.c=cid;el.dataset.o=String(el.classList.contains('open'));
  const f=METRO.fares[cid],cur=f.cur,sym={JPY:'¥',CNY:'¥',HKD:'HK$'}[cur]||cur+' ',P=v=>v==null?'':typeof v==='number'?sym+fmtN(v):sym+String(v).replace(/\d+/g,n=>fmtN(+n)).replace(/-/g,'–'),cop=v=>typeof v==='number'?' · '+fmtN(toCOP(v,cur))+' COP':'',s=f.single||{};
  const one=s.min!=null?P(s.min)+(s.max!=null?'–'+P(s.max).replace(sym,''):'+'):'';
  const row=(n,v,u,sub)=>`<a class="mfr" href="${esc(u||'#')}" target="_blank" rel="noopener"><span><b>${esc(n)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span><em>${P(v)}<small>${cop(v)}</small></em></a>`;
  el.innerHTML=`<div class="mfh">${ic('train',14,2.2)}<b>${METRON[cid]||'City'} trains</b><span>${one?'a ride '+one:''}</span>${ic(el.classList.contains('open')?'down':'chev',12,2.6)}</div>`+(el.classList.contains('open')?`<div class="mfb">
    ${one?row('One ride',s.min,s.u,(s.max!=null?'up to '+P(s.max)+', ':'')+'by distance'):''}
    ${(f.eg||[]).map(x=>row(x.t,x.pr,x.u)).join('')}
    ${(f.pass||[]).filter(x=>x.pr!=null).map(x=>row(x.n,x.pr,x.u,(x.cov||'').split(';')[0])).join('')}
    ${(f.air||[]).filter(x=>x.pr!=null).map(x=>row(x.n,x.pr,x.u)).join('')}
    ${f.pay?`<p>${esc(f.pay)}</p>`:''}<p class="mfs">Each adult. From the operators' own pages, checked ${esc(fmtSeen(f.seen))}; tap a price for its page.</p></div>`:'');}
const fmtSeen=s=>{const d=s&&new Date(s);return d&&!isNaN(d)?d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'2026'};
