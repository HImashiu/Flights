// ---------- world map: terrain image + overlay, pan and zoom ----------
const MAP={z:4.6,cx:0,cy:0,el:null,img:null,ov:null,drag:null,tool:'sel',pen:null,sel:null,hoverCity:null};
const merc=lat=>{const r=lat*Math.PI/180;return (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2};
const wxy=(lon,lat)=>[(lon+180)/360,merc(lat)];
const unmerc=y=>Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI;
function mW(){return 256*Math.pow(2,MAP.z)}
function scr(lon,lat){const [x,y]=wxy(lon,lat),W=mW(),r=MAP.el.getBoundingClientRect();return [x*W-MAP.cx*W+r.width/2,y*W-MAP.cy*W+r.height/2]}
function unscr(px,py){const W=mW(),r=MAP.el.getBoundingClientRect();const x=MAP.cx+(px-r.width/2)/W,y=MAP.cy+(py-r.height/2)/W;return [x*360-180,unmerc(y)]}
function fitMap(pts,pad=120){if(!pts.length)return;const r=MAP.el.getBoundingClientRect();const xs=pts.map(p=>wxy(p[0],p[1]));
  const x0=Math.min(...xs.map(p=>p[0])),x1=Math.max(...xs.map(p=>p[0])),y0=Math.min(...xs.map(p=>p[1])),y1=Math.max(...xs.map(p=>p[1]));
  if(innerWidth<=820){const L=96,R=40,Tp=150,B=200;const w=Math.max(120,r.width-L-R),h=Math.max(120,r.height-Tp-B);
    MAP.z=clamp(Math.log2(Math.min(w/((x1-x0)*256||1),h/((y1-y0)*256||1))),2,9.5);const W=mW();
    MAP.cx=(x0+x1)/2-(L-R)/2/W;MAP.cy=(y0+y1)/2-(Tp-B)/2/W;drawMap();return}
  const sideW=UI.panel||UI.sheet?470:0;const w=Math.max(200,r.width-pad*2-sideW),h=Math.max(200,r.height-pad*2-90);
  MAP.z=clamp(Math.log2(Math.min(w/((x1-x0)*256||1),h/((y1-y0)*256||1))),2,9.5);const W=mW();
  MAP.cx=(x0+x1)/2+sideW/2/W;MAP.cy=(y0+y1)/2+40/W;drawMap()}
const PT=new Map();let PINCH=null;
function initMap(){
  MAP.el=$('#map');MAP.img=$('#terr');MAP.ov=$('#ov');
  const el=MAP.el;let moved=false;
  el.addEventListener('pointerdown',e=>{if(e.target.closest('.cpin,.tear,.rpill,.wpin,.wlbl,.epin,.clbl2,.ctag,.xchip,.pbox2,.ilbl,.clbl,.rb,.ppill,.edgechip,.phm,.npin,.ipin,.alabel,.tlabel,.zoom,.tools,.menu,.lpop,.ecard,.side,.bsheet,.pillbar,.ccard'))return;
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
      MAP.z=clamp(PINCH.z+Math.log2(Math.hypot(a.x-b.x,a.y-b.y)/PINCH.d),2,17.5);const [wx,wy]=wxy(PINCH.at[0],PINCH.at[1]),W=mW();MAP.cx=wx-(mx-r.width/2)/W;MAP.cy=wy-(my-r.height/2)/W;
      if(!zr)zr=requestAnimationFrame(()=>{zr=0;drawMap()});return}
    if(!MAP.drag)return;const W=mW();const dx=e.clientX-MAP.drag.x,dy=e.clientY-MAP.drag.y;if(Math.abs(dx)+Math.abs(dy)>3)moved=true;
    MAP.cx=MAP.drag.cx-dx/W;MAP.cy=MAP.drag.cy-dy/W;placeTerrain();MAP.ov.style.transform=`translate(${dx}px,${dy}px)`});
  const end=e=>{if(MAP.pen){const pts=MAP.pen,kind=MAP.penKind||'pen';MAP.pen=null;const r4=p=>[+p[0].toFixed(4),+p[1].toFixed(4)];
      if(kind==='area'){const a=pts[0],b=pts[pts.length-1];const r=km({lon:a[0],lat:a[1]},{lon:b[0],lat:b[1]});if(r<.05){drawMap();return}const label=prompt('Name this area',r<15?'Stay around here':'Explore here');if(label===null){drawMap();return}
        change(()=>T.drawings.push({id:uid(),by:ME,kind:'area',c:r4(a),r:+r.toFixed(3),label,pts:[r4(a)]}),{text:'marked an area: '+label});return}
      if(pts.length>2)change(()=>T.drawings.push({id:uid(),by:ME,kind,pts:(kind==='route'?pts.filter((p,k)=>k%3===0||k===pts.length-1):pts).map(r4)}),{text:kind==='route'?'drew a route':'drew on the map'});return}
    PT.delete(e.pointerId);
    if(PINCH){if(PT.size<2){PINCH=null;const rest=[...PT.values()][0];if(rest)MAP.drag={x:rest.x,y:rest.y,cx:MAP.cx,cy:MAP.cy};drawMap()}return}
    if(!MAP.drag)return;MAP.drag=null;el.classList.remove('drag');MAP.ov.style.transform='';drawMap();if(!moved){MAP.sel=null;closeCard();drawMap()}};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  el.addEventListener('wheel',e=>{if(e.target.closest('.side,.bsheet,.menu,.lpop,.ecard'))return;e.preventDefault();zoomAt(e.offsetX,e.offsetY,-e.deltaY*(e.ctrlKey?0.012:0.0025))},{passive:false});
  window.addEventListener('resize',()=>drawMap());
}
let zr=0;function zoomAt(px,py,dz){const [lon,lat]=unscr(px,py);MAP.z=clamp(MAP.z+dz,2,17.5);const [nx,ny]=scr(lon,lat);const W=mW();MAP.cx+=(nx-px)/W;MAP.cy+=(ny-py)/W;
  if(!zr)zr=requestAnimationFrame(()=>{zr=0;drawMap()})}
function placeTerrain(){const W=mW(),r=MAP.el.getBoundingClientRect();const s=W/4096;MAP.img.style.transform=`translate(${-MAP.cx*W+r.width/2}px,${-MAP.cy*W+r.height/2}px) scale(${s})`;placeTiles(r)}
// ---------- street tiles: fade in over the terrain when zoomed into a city ----------
const TILES={el:null,imgs:new Map(),tz:-1};
// the German OSM server writes Chinese and Japanese street names in Latin letters too
const TILE_SRC=(z,x,y)=>`https://tile.openstreetmap.de/${z}/${x}/${y}.png`;
const TILE_ALT=(z,x,y)=>`https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
function placeTiles(r){const L=TILES.el||(TILES.el=document.getElementById('tiles'));if(!L)return;
  const op=clamp((MAP.z-5.6)/1.4,0,1);L.style.opacity=op;MAP.el.classList.toggle('street',op>0);if(!op){if(TILES.imgs.size){TILES.imgs.forEach(i=>i.remove());TILES.imgs.clear()}return}
  const tz=clamp(devicePixelRatio>=1.5?Math.ceil(MAP.z-.15):Math.floor(MAP.z+.35),3,19),n=2**tz,ts=256*2**(MAP.z-tz),W=mW();const ox=-MAP.cx*W+r.width/2,oy=-MAP.cy*W+r.height/2;
  const x0=Math.floor(-ox/ts),x1=Math.floor((r.width-ox)/ts),y0=Math.max(0,Math.floor(-oy/ts)),y1=Math.min(n-1,Math.floor((r.height-oy)/ts));
  const want=new Set();let pending=0;
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const wx=((tx%n)+n)%n,k=tz+'/'+tx+'/'+ty;want.add(k);let im=TILES.imgs.get(k);
    if(!im){im=new Image();im.alt='';im.draggable=false;im.className='tile';im.decoding='async';im.dataset.z=tz;im.onload=()=>{im.classList.add('in');if(TILES.tz===tz)sweep()};im.onerror=()=>{if(!im.dataset.alt){im.dataset.alt=1;im.src=TILE_ALT(tz,wx,ty)}};im.src=TILE_SRC(tz,wx,ty);L.appendChild(im);TILES.imgs.set(k,im)}
    if(!im.complete)pending++;im.style.zIndex=20;im.style.transform=`translate(${tx*ts+ox}px,${ty*ts+oy}px) scale(${ts/256})`}
  // older tiles stay underneath until the new ones have loaded, so zooming never flashes the blurry terrain
  TILES.imgs.forEach((im,k)=>{if(want.has(k))return;const z=+im.dataset.z,[,X,Y]=k.split('/').map(Number),s2=256*2**(MAP.z-z);
    im.style.zIndex=10-Math.abs(z-tz);im.style.transform=`translate(${X*s2+ox}px,${Y*s2+oy}px) scale(${s2/256})`});
  TILES.tz=tz;TILES.want=want;if(!pending)sweep()}
function sweep(){const w=TILES.want;if(!w)return;for(const k of w){const im=TILES.imgs.get(k);if(im&&!im.complete)return}
  TILES.imgs.forEach((im,k)=>{if(!w.has(k)){im.remove();TILES.imgs.delete(k)}})}

// ---------- rail paths (OSM high-speed lines, from the first version) ----------
const RAILL=(typeof RAILD!=='undefined'?RAILD.lines||[]:[]).map(f=>{const c=[];let x=0,y=0;for(let i=0;i<f.length;i+=2){x+=f[i];y+=f[i+1];c.push([x/1000,y/1000])}return c});
let RG=null;const RCACHE=new Map();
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
const LAYERS={photos:true,options:true,drawings:true,places:true};
function catOn(kind){return UI.cat==='All'||KIND[kind]&&KIND[kind].cat===UI.cat}
function routeLegs(){ // consecutive cities, with the move that joins them
  const out=[];const cs=T.cities.filter(c=>!c.travel||c.id==='home');
  for(let k=1;k<T.cities.length;k++){const a=T.cities[k-1],b=T.cities[k];if(a.travel&&a.id==='out')continue;if(b.id==='home')continue;
    const L=legInto(b);out.push({a,b,L})}
  return out}
// a plane or a train gliding along a line, fading in and out at the ends; all of them keep one clock so redraws do not restart them
const RMQ=matchMedia('(prefers-reduced-motion: reduce)');
const PINP='M0 0C-.8 -3.4 -4.2 -6.6 -7.6 -10C-10.6 -13 -11.8 -16.2 -11.4 -19.6C-10.8 -25.4 -5.8 -29.4 0 -29.4C5.8 -29.4 10.8 -25.4 11.4 -19.6C11.8 -16.2 10.6 -13 7.6 -10C4.2 -6.6 .8 -3.4 0 0Z';
const PLANE='M14 0C14 -1 13 -1.6 11.5 -1.6L3 -1.6L-4 -11L-6.5 -11L-2.5 -1.6L-9 -1.6L-11.5 -5.5L-13 -5.5L-11.8 0L-13 5.5L-11.5 5.5L-9 1.6L-2.5 1.6L-6.5 11L-4 11L3 1.6L11.5 1.6C13 1.6 14 1 14 0Z';
// flat vehicles, nose to the right: solid colour, white outline, a flat offset shadow
const NOSE='M-14 -5H-2C8 -5 16 -3 19 0C16 3 8 5 -2 5H-14Q-15 5 -15 4V-4Q-15 -5 -14 -5Z',WIND='M7 -3.4C12 -3.2 15.5 -1.7 16.6 0C15.5 1.7 12 3.2 7 3.4C8.4 1.2 8.4 -1.2 7 -3.4Z',MIDC='M-13 -5H13Q14.5 -5 14.5 -3.5V3.5Q14.5 5 13 5H-13Q-14.5 5 -14.5 3.5V-3.5Q-14.5 -5 -13 -5Z';
const OUT='stroke="#fff" stroke-width="2" stroke-linejoin="round" paint-order="stroke"';
// flat vehicles, nose to the right: solid colour, white outline, a flat offset shadow
function vehShape(mode,col){if(mode==='flight')return `<path d="${PLANE}" transform="translate(1.5 2)" fill="#0F172A" opacity=".18"/><path d="${PLANE}" fill="${col}" ${OUT}/>`;
  const sh=d=>`<path d="${d}" transform="translate(1.5 2)" fill="#0F172A" opacity=".18"/>`;
  if(mode==='mid')return sh(MIDC)+`<path d="${MIDC}" fill="${col}" ${OUT}/><rect x="-12.5" y="-3.2" width="25" height="6.4" rx="2" fill="#fff" opacity=".22"/><rect x="-11" y="-.9" width="22" height="1.8" rx=".9" fill="#fff" opacity=".9"/><path d="M-3 -3.2L0 -1.4L3 -3.2M-3 3.2L0 1.4L3 3.2" stroke="#fff" stroke-width="1.1" fill="none" stroke-linecap="round" opacity=".8"/>`;
  const end=sh(NOSE)+`<path d="${NOSE}" fill="${col}" ${OUT}/><rect x="-13" y="-3.2" width="17" height="6.4" rx="2" fill="#fff" opacity=".22"/><path d="${WIND}" fill="#1E293B"/><rect x="-12" y="-.8" width="15" height="1.6" rx=".8" fill="#fff"/>`;
  return mode==='tail'?`<g transform="scale(-1 1)">${end}</g>`:end}
// a plane or a train flying along its line and drawing it on behind itself, then the line rests as a pale track;
// all of them keep one clock so redraws do not restart them
function vehicle(d,mode,col,len){if(RMQ.matches||len<70)return '';const dur=clamp(len/55,3.5,11),b0=-((performance.now()/1000)%dur),t=`dur="${dur.toFixed(2)}s" begin="${b0.toFixed(2)}s" repeatCount="indefinite"`;
  return `<path d="${d}" stroke="${col}" stroke-width="3.5" fill="none" stroke-linecap="round" pathLength="100" stroke-dasharray="100 100" stroke-dashoffset="100" class="veh"><animate attributeName="stroke-dashoffset" values="100;0;0" keyTimes="0;.88;1" ${t}/><animate attributeName="opacity" values="1;1;0" keyTimes="0;.88;1" ${t}/></path>`
    +(mode==='flight'?[['flight',0]]:[['nose',0],['mid',1],['tail',2]]).map(([m,k])=>{
      // each car rides the line a car-length behind the one ahead, so the train bends with the curve
      const lag=k*42/(len*1.02/dur),bk=(b0+lag).toFixed(2);const tk=`dur="${dur.toFixed(2)}s" begin="${bk}s" repeatCount="indefinite"`;
      return `<g class="veh" opacity="0"><g transform="scale(${m==='flight'?1.05:1.05})">${vehShape(m,col)}</g><animateMotion ${tk} rotate="auto" path="${d}"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.06;.86;.9;1" ${tk}/></g>`}).reverse().join('')}
// a line between places: a pale track, solid when the motion is off; dotted while it is only an estimate
function legLine(d,col,est,sel,len){if(est)return `<path d="${d}" stroke="${col}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-dasharray="0.1 6" opacity=".75"/>`;
  const w=sel?5:3.5,moving=!(RMQ.matches||len<70);
  return `<path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round" opacity="${moving&&!sel?.3:1}"/>`}
function pathD(pts){return pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ')}
function arc(p,q,bend=.18){const mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2,dx=q[0]-p[0],dy=q[1]-p[1];const cx=mx-dy*bend,cy=my+dx*bend;
  const pts=[];for(let t=0;t<=1.0001;t+=.05){pts.push([(1-t)*(1-t)*p[0]+2*(1-t)*t*cx+t*t*q[0],(1-t)*(1-t)*p[1]+2*(1-t)*t*cy+t*t*q[1]])}return pts}
function drawMap(){if(!MAP.el||UI.view!=='map')return;placeTerrain();const r=MAP.el.getBoundingClientRect();
  const st=cityStarts();let svg='',html='';const W=r.width,H=r.height;
  const on=(x,y,m=60)=>x>-m&&y>-m&&x<W+m&&y<H+m;
  // at street level the cities and the lines between them step aside: neighbours wait at the screen edge instead
  const close=MAP.z>=10;
  // drawings
  if(LAYERS.drawings)for(const d of T.drawings){
    if(d.kind==='area'){const [cx,cy]=scr(d.c[0],d.c[1]);const [ex]=scr(d.c[0]+d.r/(111.32*Math.cos(d.c[1]*Math.PI/180)),d.c[1]);const rr=Math.max(6,Math.abs(ex-cx));
      svg+=`<circle cx="${cx}" cy="${cy}" r="${rr}" fill="#3B82F6" fill-opacity=".16" stroke="#3B82F6" stroke-opacity=".5" stroke-width="1.5"/>`;html+=`<span class="alabel" style="left:${cx}px;top:${cy+rr+4}px" data-draw="${d.id}">${esc(d.label||'')}</span>`;continue}
    const p=d.pts.map(q=>scr(q[0],q[1]));
    if(d.kind==='route'){svg+=`<path d="${pathD(p)}" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${pathD(p)}" stroke="#2563EB" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;const l=p[p.length-1];svg+=`<circle cx="${l[0]}" cy="${l[1]}" r="5" fill="#2563EB" stroke="#fff" stroke-width="2"/>`;continue}
    svg+=`<path d="${pathD(p)}" stroke="#7C3AED" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>`}
  // routes between cities
  const legs=routeLegs();const RBS=[];
  for(const g of legs){if(close)break;const {a,b,L}=g;const pa=scr(a.lon,a.lat),pb=scr(b.lon,b.lat);let pts=null;const mode=L.mode||(L.items[0]&&L.items[0].kind)||'train';
    const showT=catOn('train'),showF=catOn('flight');
    if(mode==='train'){if(!showT)continue;pts=arc(pa,pb,.08)}
    else{if(!showF)continue;pts=arc(pa,pb)}
    const d=pathD(pts),est=L.est&&!L.items.length,sel=MAP.sel==='leg:'+b.id;
    const col=mode==='train'?'#E8590C':'#2F6FEB';
    const len=Math.hypot(pb[0]-pa[0],pb[1]-pa[1]);svg+=legLine(d,col,est,sel,len);
    svg+=`<path class="hit" d="${d}" stroke="transparent" stroke-width="16" fill="none" data-leg="${b.id}"/>`;
    if(!est)svg+=vehicle(d,mode,col,len);
    const m=pts[Math.floor(pts.length/2)];if(on(m[0],m[1])){
      const tip=`${L.label||''}${L.v!=null?' · '+fmtN(L.v)+' each':''}${est?' · estimate':''}`;
      RBS.push(sel?`<span class="ppill" style="left:${m[0]}px;top:${m[1]}px" data-leg="${b.id}">${L.v!=null?fmtN(L.v):'no price'}</span>`:innerWidth<=820?'':`<span class="rb" style="left:${m[0]}px;top:${m[1]}px;color:${col}" data-leg="${b.id}" data-t="${esc(tip)}">${ic(mode==='train'?'train':'plane',13,2.2)}</span>`);RBS[RBS.length-1]={h:RBS[RBS.length-1],x:m[0],y:m[1]}}}
  // other flights in the plan that are not city-to-city (the way in and out)
  const first=T.cities.find(c=>!c.travel),lastC=[...T.cities].reverse().find(c=>!c.travel);
  if(first&&catOn('flight')&&!close){const ph=innerWidth<=820;
    const ends=[[first,T.items.filter(i=>i.city==='out'&&inPlan(i)),'l'],[lastC,T.items.filter(i=>i.city==='home'),'r']];
    for(const [c,L,side] of ends){if(!c)continue;const pc=scr(c.lon,c.lat);const tot=L.reduce((s,i)=>s+(eachCost(i)||0),0);
      const y=clamp(pc[1]-(side==='l'?110:70),ph?170:70,H-(ph?250:90)),x=side==='l'?(ph?96:120):W-24;
      const p0=side==='l'?[x,y]:pc,p1=side==='l'?pc:[x,y],d=pathD(arc(p0,p1,side==='l'?.12:-.12));
      const ln=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);svg+=legLine(d,'#2F6FEB',false,false,ln)+vehicle(d,'flight','#2F6FEB',ln);
      html+=`<span class="xchip ${side}" style="top:${y}px;${side==='l'?'left:'+(x-6)+'px':'right:10px'}" data-open="flight"><i>${ic('plane',11,2.4)}BOG</i><b>Bogotá</b></span>`}}
  // cities, as on the map board: numbered pins, a plain label beside each, a photo box above cities with photos.
  // Nothing overlaps: a label that has no room is left out, and pins that touch merge into one (tap it to zoom in).
  const M=MAP.el.getBoundingClientRect(),obs=[];
  for(const q of ['#side','.tools','#pill','#itin','#mtabs','.zoom','.edgechip']){document.querySelectorAll(q).forEach(e=>{if(e.closest('#ov'))return;const b=e.getBoundingClientRect();if(b.width&&b.height&&getComputedStyle(e).display!=='none'&&!e.classList.contains('hide'))obs.push([b.left-M.left-4,b.top-M.top-4,b.right-M.left+4,b.bottom-M.top+4])})}
  const hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];const placed=[];const free=r=>!obs.some(b=>hit(r,b))&&!placed.some(b=>hit(r,b))&&r[0]>2&&r[2]<W-2&&r[1]>2&&r[3]<H-2;
  const groups=[];for(const c of close?[]:T.cities){if(c.travel)continue;const [x,y]=scr(c.lon,c.lat);if(!on(x,y,10))continue;const g=groups.find(g=>Math.hypot(g.x-x,g.y-y)<40);if(g){g.cs.push(c)}else groups.push({x,y,cs:[c]})}
  if(typeof loadThumbs==='function')loadThumbs(T.cities.filter(c=>!c.travel).map(c=>c.name.split(' · ')[0]));
  const tw=t=>t.length*6.9+4;let pins='',labels='',boxes='';
  for(const g of groups)placed.push([g.x-12,g.y-31,g.x+12,g.y+3]);
  for(const g of groups){const {x,y,cs}=g;const c=cs[0];
    const name=cs.length>1?(cs.every(o=>o.country===c.country)&&c.country!=='China'?c.country:cs.map(o=>o.name.split(' · ')[0]).join(' + ')):c.name.replace(' · ','–');
    const s0=st[c.id],last=cs[cs.length-1],e0=st[last.id]+last.nights,sub='D'+s0+(e0>s0?'–'+e0:'');
    const nums=`<i>${sub}</i>`;
    const w=sub.length*6.6+name.length*7+30,h=26;const act=cs.length>1?`data-zoomto="${cs.map(c=>c.id).join(',')}"`:`data-city="${c.id}"`;
    pins+=`<span class="cpin" style="left:${x}px;top:${y}px;--pc:${c.color}" ${act}><svg width="26" height="35" viewBox="-13 -31 26 35" overflow="visible"><path d="${PINP}" transform="matrix(1 0 -.9 .42 0 0)" fill="#0F172A" opacity=".13"/><path d="${PINP}" fill="${c.color}" ${OUT}/>${cs.length>1?`<text y="-15.3" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">${cs.length}</text>`:'<circle cy="-19.6" r="4.2" fill="#fff"/>'}</svg></span>`;
    let side=null;const hy=y-19.6;for(const [sd,r] of [['sr',[x+13,hy-h/2,x+13+w,hy+h/2]],['sl',[x-13-w,hy-h/2,x-13,hy+h/2]],['up',[x-w/2,y-42-h,x+w/2,y-34]],['bl',[x-w/2,y+5,x+w/2,y+7+h]],['up',[x-14,y-42-h,x-14+w,y-34]],['bl',[x-14,y+5,x-14+w,y+7+h]],['up',[x+14-w,y-42-h,x+14,y-34]],['bl',[x+14-w,y+5,x+14,y+7+h]]]){if(free(r)){side=[sd,r];break}}
    if(side){placed.push(side[1]);const off=side[0][0]==='s'?0:side[1][0]+w/2-x;labels+=`<span class="ctag ${side[0]}" style="left:${x+off}px;top:${y}px;--tx:${-off}px;--pc:${c.color}" ${act}>${nums}<b>${esc(name)}</b></span>`}
    else labels+=`<span class="ctag mini sr" style="left:${x}px;top:${y}px;--pc:${c.color}" ${act}>${nums}</span>`;
    if(cs.length===1){const ph=T.items.filter(i=>i.city===c.id&&i.photos&&i.photos.length).flatMap(i=>i.photos);
      if(ph.length&&LAYERS.photos&&catOn('photo')){const bw=50,bh=46,r=[x-bw/2-3,y-52-bh-3,x+bw/2+3,y-49];if(free(r)){placed.push(r);boxes+=`<span class="pbox2" style="left:${x-bw/2}px;top:${y-52-bh}px" data-photos="${c.id}">${ph.length>1?'<span class="pstk"></span>':''}<img src="${esc(ph[0])}" alt="" loading="lazy">${ph.length>1?`<span class="pcnt">${ph.length}</span>`:''}</span>`}}}}
  html+=boxes+pins+labels;
  if(close)html+=edgePins(W,H,on);
  // the train or plane badge on each route, only where there is room
  for(const rb of RBS){const r=[rb.x-15,rb.y-15,rb.x+15,rb.y+15];if(rb.h.includes('ppill')||free(r)){placed.push(r);html+=rb.h}}
  // the chosen day, zoomed into a city: its stops as numbered teardrops in time order, joined by the day's route, a ride pill on each hop
  const dayIds=new Set();
  if(LAYERS.places&&MAP.z>=10&&UI.day){const dc=cityById(cityOnDay(UI.day))||{color:'#E8590C'};
    const ds=T.items.filter(i=>i.lat!=null&&dayOfItem(i)===UI.day&&!['train','flight','ride'].includes(i.kind)&&(!i.grp||isChosen(i))).sort((a,b)=>(toMin(a.t)??9999)-(toMin(b.t)??9999));
    const P=ds.map(i=>scr(i.lon,i.lat));
    P.forEach(([x,y])=>placed.push([x-14,y-34,x+14,y]));
    if(P.length>1){for(let k=1;k<P.length;k++){const d=`M${P[k-1][0].toFixed(1)} ${P[k-1][1].toFixed(1)}L${P[k][0].toFixed(1)} ${P[k][1].toFixed(1)}`,walk=km(ds[k-1],ds[k])*1.3<2;
        svg+=`<path d="${d}" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".9"/><path d="${d}" stroke="${dc.color}" stroke-width="${walk?3.2:3.4}" fill="none" stroke-linecap="round" ${walk?'stroke-dasharray="0.1 6.5"':''}/>`}
      for(let k=1;k<P.length;k++){const a=ds[k-1],b=ds[k],kk=km(a,b)*1.3;if(kk<.15||kk>90)continue;const mx=(P[k-1][0]+P[k][0])/2,my=(P[k-1][1]+P[k][1])/2;
        if(Math.hypot(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1])<90||!on(mx,my))continue;const r=[mx-46,my-12,mx+46,my+12];if(!free(r))continue;placed.push(r);
        const walk=kk<2,min=walk?Math.round(kk/4.5*60):Math.round(kk/25*60+5);
        html+=`<span class="rpill" style="left:${mx}px;top:${my}px">${ic(walk?'walk':'taxi',11,2.3)}${durTxt(min)} · ${kk<10?kk.toFixed(1):Math.round(kk)} km</span>`}}
    ds.forEach((i,k)=>{const [x,y]=P[k];dayIds.add(i.id);if(!on(x,y))return;
      html+=`<span class="tear" style="left:${x}px;top:${y}px;--pc:${dc.color}" data-item="${i.id}" data-hov="${i.id}" data-t="${esc(i.title)}"><i>${k+1}</i></span>`;
      const sub=i.t||'',w=Math.min(170,Math.max(i.title.length,sub.length)*6.3+20),lh=sub?34:24,cy=y-17;
      const R=[x+16,cy-lh/2,x+16+w,cy+lh/2],L=[x-16-w,cy-lh/2,x-16,cy+lh/2];const side=free(R)&&R[2]<W?'r':free(L)&&L[0]>0?'l':'';
      if(side){placed.push(side==='r'?R:L);html+=`<span class="ilbl ${side}" style="left:${x+(side==='r'?-4:4)}px;top:${cy}px;max-width:${w}px" data-item="${i.id}"><b>${esc(i.title)}</b>${sub?`<small>${sub}</small>`:''}</span>`}})}
  // places with coordinates, zoomed in, where there is room
  if(LAYERS.places&&MAP.z>5.6)for(const i of T.items){if(dayIds.has(i.id))continue;if(i.lat==null||!catOn(i.kind)||i.kind==='stay'&&!isChosen(i)&&!LAYERS.options)continue;if(i.grp&&!isChosen(i)&&!LAYERS.options)continue;
    const [x,y]=scr(i.lon,i.lat);if(!on(x,y))continue;const big=MAP.z>=10.5,h=big?16:14;const r=[x-h,y-h,x+h,y+h];if(!free(r))continue;placed.push(r);const K=KIND[i.kind]||KIND.other;
    html+=`<span class="ipin tipx${big?' big':''}" style="left:${x}px;top:${y}px;background:#fff;color:${K.fg}" data-item="${i.id}" data-hov="${i.id}" data-t="${esc(i.title)}">${ic(K.icon,big?15:13,2.2)}</span>`;
    if(big){const d=dayOfItem(i);const sub=[d?'Day '+d:'',i.t||''].filter(Boolean).join(' · ');const w=Math.min(170,Math.max(i.title.length,sub.length)*6.3+20),lh=sub?34:24;
      const R=[x+20,y-lh/2,x+20+w,y+lh/2],L=[x-20-w,y-lh/2,x-20,y+lh/2];const side=free(R)&&R[2]<MAP.el.clientWidth?'r':free(L)&&L[0]>0?'l':'';
      if(side){placed.push(side==='r'?R:L);html+=`<span class="ilbl ${side}" style="left:${x}px;top:${y}px;max-width:${w}px" data-item="${i.id}"><b>${esc(i.title)}</b>${sub?`<small>${sub}</small>`:''}</span>`}}}
  // sights around, from Wikipedia, when zoomed into a city: a small photo pin each, a name when there is room
  if(LAYERS.places&&MAP.z>=13){const [clon,clat]=unscr(W/2,H/2);loadNear(clat,clon);const have=new Set(T.items.map(i=>(i.wiki||i.title).toLowerCase()));const seen=new Set();
    for(const k in NEAR.cache)for(const p of NEAR.cache[k]){if(seen.has(p.id)||have.has(p.t.toLowerCase()))continue;seen.add(p.id);const [x,y]=scr(p.lon,p.lat);if(!on(x,y))continue;
      const r=[x-13,y-13,x+13,y+13];if(!free(r))continue;placed.push(r);
      html+=`<span class="wpin${NEAR.sel===p.id?' on':''}" style="left:${x}px;top:${y}px" data-wp="${p.id}" aria-label="${esc(p.t)}">${p.th?`<img src="${esc(p.th)}" alt="" loading="lazy">`:ic('sight',12,2.2)}</span>`;
      if(MAP.z>=14.2){const w=Math.min(150,p.t.length*6.2+8),R=[x+15,y-8,x+15+w,y+8];if(free(R)&&R[2]<W){placed.push(R);html+=`<span class="wlbl" style="left:${x+15}px;top:${y}px;max-width:${w}px" data-wp="${p.id}">${esc(p.t)}</span>`}}}}
  // notes on the map
  if(LAYERS.drawings)for(const n of T.notes){const [x,y]=scr(n.lon,n.lat);if(!on(x,y))continue;if(n.kind==='text'){html+=`<span class="tlabel" style="left:${x}px;top:${y}px" data-note="${n.id}">${esc(n.text)}</span>`;continue}html+=`<span class="npin" style="left:${x}px;top:${y}px" data-note="${n.id}">${ic('note',11,2.2)} ${esc(n.text)}</span>`}
  MAP.ov.innerHTML=`<svg width="${W}" height="${H}" aria-hidden="false">${svg}<path id="penp" stroke="#7C3AED" stroke-width="3" fill="none" stroke-linecap="round"/></svg>${html}`;
}
function drawPenPreview(){const p=$('#penp');if(!p||!MAP.pen)return;const pts=MAP.pen.map(q=>scr(q[0],q[1]));
  if(MAP.penKind==='area'){const a=pts[0],b=pts[pts.length-1];const r=Math.hypot(b[0]-a[0],b[1]-a[1]);p.setAttribute('d',`M${a[0]-r},${a[1]}a${r},${r} 0 1,0 ${2*r},0a${r},${r} 0 1,0 ${-2*r},0`);p.setAttribute('stroke','#3B82F6');return}
  p.setAttribute('stroke',MAP.penKind==='route'?'#2563EB':'#7C3AED');p.setAttribute('d',pathD(pts))}
function addMapThing(tool,lon,lat){if(tool==='text'){const text=prompt('Text on the map');if(!text)return;change(()=>T.notes.push({id:uid(),by:ME,kind:'text',text,lon,lat}),{text:'wrote on the map: '+text});return}if(tool==='note'){const text=prompt('Note on the map');if(!text)return;change(()=>T.notes.push({id:uid(),by:ME,text,lon,lat}),{text:'left a note: '+text})}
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
function edgePins(W,H,on){const cs=T.cities.filter(c=>!c.travel);if(!cs.length)return '';const [clon,clat]=unscr(W/2,H/2);const here={lon:clon,lat:clat};
  const cur=cs.reduce((a,c)=>km(here,c)<km(here,a)?c:a,cs[0]);const k=cs.indexOf(cur);const st=cityStarts();
  const ph=innerWidth<=820,T0=ph?96:64,B0=ph?196:104,L0=ph?30:96,R0=30;const cx=W/2,cy=(T0+H-B0)/2;let h='';
  for(const c of [cs[k-1],cs[k+1]]){if(!c)continue;const [x,y]=scr(c.lon,c.lat);if(on(x,y,-30))continue;
    const dx=x-cx,dy=y-cy;const t=Math.min(dx?((dx>0?W-R0-cx:L0-cx)/dx):1e9,dy?((dy>0?H-B0-cy:T0-cy)/dy):1e9);let ex=cx+dx*t,ey=cy+dy*t;if(ph&&ex<100&&ey<250){ex=110;ey=T0}
    const side=ex>W*.62?'l':'r';const d=Math.round(km(here,c));
    h+=`<span class="epin ${side}" style="left:${ex.toFixed(0)}px;top:${ey.toFixed(0)}px;--pc:${c.color}" data-goto="${c.id}" aria-label="Go to ${esc(c.name)}"><i style="transform:rotate(${Math.atan2(dy,dx).toFixed(3)}rad)"></i><b>${st[c.id]}</b><small><em>${esc(c.name.split(' · ')[0])}</em>${fmtN(d)} km</small></span>`}
  return h}
