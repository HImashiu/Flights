// ---------- the app's own map for the PDF ----------
// The same OpenFreeMap vector tiles and the same game colours and road widths as the live map (mapstyle.js: MS, RW),
// drawn on a 2D canvas so the PDF gets a picture of it on any device (the live map is WebGL and cannot be printed).
// A view is a centre, a zoom on our 256 px tile scale (as MAP.z) and a size in px; view.P(lon,lat) gives its [x,y].
const PDFM={tj:null,tiles:new Map()};
const pdfMerc=lat=>{const s=Math.sin(Math.max(-85.05,Math.min(85.05,lat))*Math.PI/180);return .5-Math.log((1+s)/(1-s))/(4*Math.PI)};
const pdfUnmerc=y=>Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI;
function pdfView(o){const v={...o},ws=256*2**v.z;v.ws=ws;v.cx=(v.lon+180)/360*ws;v.cy=pdfMerc(v.lat)*ws;
  v.P=(lon,lat)=>{let x=(lon+180)/360*ws-v.cx;if(v.wrap){while(x>ws/2)x-=ws;while(x<-ws/2)x+=ws}return [x+v.W/2,pdfMerc(lat)*ws-v.cy+v.H/2]};
  v.key=[v.lon.toFixed(5),v.lat.toFixed(5),v.z.toFixed(3),v.W,v.H].join(',');return v}
// the view that shows these [lon,lat] points inside box [x0,y0,x1,y1] of a W×H view, no closer than zmax
function pdfFit(pts,W,H,box,zmax,zmin){const xs=pts.map(p=>(p[0]+180)/360),ys=pts.map(p=>pdfMerc(p[1]));
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),bw=box[2]-box[0],bh=box[3]-box[1];
  let z=Math.log2(Math.min(bw/Math.max(x1-x0,1e-9),bh/Math.max(y1-y0,1e-9))/256);z=Math.max(zmin||1,Math.min(zmax||16,z));
  const ws=256*2**z,mx=(x0+x1)/2*ws,my=(y0+y1)/2*ws,cx=mx-((box[0]+box[2])/2-W/2),cy=my-((box[1]+box[3])/2-H/2);
  return pdfView({lon:cx/ws*360-180,lat:pdfUnmerc(cy/ws),z:+z.toFixed(3),W,H})}

// ---- Mapbox Vector Tile reader (protobuf): layers of features with their properties and geometry in tile units ----
function pdfMVT(buf){const b=new Uint8Array(buf),td=new TextDecoder();let p=0;
  const vi=()=>{let r=0,s=1,c;do{c=b[p++];r+=(c&127)*s;s*=128}while(c>=128);return r};
  const skip=t=>{if(t===0)vi();else if(t===1)p+=8;else if(t===2){const l=vi();p+=l}else if(t===5)p+=4};
  const S=()=>{const l=vi(),s=td.decode(b.subarray(p,p+l));p+=l;return s};
  const out={};
  while(p<b.length){const k=vi();if((k>>3)!==3||(k&7)!==2){skip(k&7);continue}
    const e=p+vi(),L={keys:[],vals:[],feats:[],ext:4096};let name='';
    while(p<e){const k2=vi(),f2=k2>>3,t2=k2&7;
      if(f2===1)name=S();
      else if(f2===2){const e2=p+vi(),F={type:0,tags:[],geom:[]};
        while(p<e2){const k3=vi(),f3=k3>>3,t3=k3&7;if(f3===2||f3===4){const e3=p+vi(),A=f3===2?F.tags:F.geom;while(p<e3)A.push(vi())}else if(f3===3)F.type=vi();else skip(t3)}
        L.feats.push(F)}
      else if(f2===3)L.keys.push(S());
      else if(f2===4){const e2=p+vi();let v=null;
        while(p<e2){const k3=vi(),f3=k3>>3,t3=k3&7;
          if(f3===1)v=S();else if(f3===2){v=new DataView(b.buffer,b.byteOffset+p,4).getFloat32(0,true);p+=4}else if(f3===3){v=new DataView(b.buffer,b.byteOffset+p,8).getFloat64(0,true);p+=8}
          else if(f3===4||f3===5)v=vi();else if(f3===6){const n=vi();v=n%2?-(n+1)/2:n/2}else if(f3===7)v=!!vi();else skip(t3)}
        L.vals.push(v)}
      else if(f2===5)L.ext=vi();else skip(t2)}
    for(const F of L.feats){const pr={};for(let i=0;i+1<F.tags.length;i+=2)pr[L.keys[F.tags[i]]]=L.vals[F.tags[i+1]];F.p=pr}
    out[name]=L}
  return out}
function pdfGeom(g){const out=[];let x=0,y=0,i=0,cur=null;
  while(i<g.length){const c=g[i++],id=c&7,n=c>>3;
    if(id===1||id===2){for(let j=0;j<n;j++){const dx=g[i++],dy=g[i++];x+=(dx>>>1)^-(dx&1);y+=(dy>>>1)^-(dy&1);if(id===1){cur=[[x,y]];out.push(cur)}else cur.push([x,y])}}}
  return out}

async function pdfTileJSON(){if(PDFM.tj)return PDFM.tj;const r=await fetch(OFM+'/planet');PDFM.tj=await r.json();return PDFM.tj}
async function pdfTile(z,x,y){const k=z+'/'+x+'/'+y;if(PDFM.tiles.has(k))return PDFM.tiles.get(k);
  const pr=(async()=>{try{const tj=await pdfTileJSON(),u=tj.tiles[0].replace('{z}',z).replace('{x}',x).replace('{y}',y);const r=await fetch(u);if(!r.ok)return null;return pdfMVT(await r.arrayBuffer())}catch(e){PDFM.err=String(e);return null}})();
  PDFM.tiles.set(k,pr);return pr}

// MapLibre's interpolate, on its zoom (ours minus one)
const pdfLin=(z,st)=>{if(z<=st[0][0])return st[0][1];for(let i=1;i<st.length;i++)if(z<=st[i][0]){const [a,va]=st[i-1],[b,vb]=st[i];return va+(vb-va)*(z-a)/(b-a)}return st[st.length-1][1]};
const pdfExp=(z,st,base)=>{if(z<=st[0][0])return st[0][1];for(let i=1;i<st.length;i++)if(z<=st[i][0]){const [a,va]=st[i-1],[b,vb]=st[i],t=(base**(z-a)-1)/(base**(b-a)-1);return va+(vb-va)*t}return st[st.length-1][1]};
const pdfMix=(c1,c2,t)=>{const h=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),a=h(c1),b=h(c2);return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*Math.max(0,Math.min(1,t))).toString(16).padStart(2,'0')).join('')};

// the base map of a view as a canvas, scale times its size in px
async function pdfBase(v,scale){scale=scale||2;const zm=v.z-1,tz=Math.max(0,Math.min(14,Math.floor(zm+.35))),n=2**tz;
  const cv=document.createElement('canvas');cv.width=Math.round(v.W*scale);cv.height=Math.round(v.H*scale);const g=cv.getContext('2d');g.scale(scale,scale);
  // the tiles under the view
  const tw=v.ws/n,tx0=Math.floor((v.cx-v.W/2)/tw),tx1=Math.floor((v.cx+v.W/2)/tw),ty0=Math.max(0,Math.floor((v.cy-v.H/2)/tw)),ty1=Math.min(n-1,Math.floor((v.cy+v.H/2)/tw));
  const want=[];for(let x=tx0;x<=tx1;x++)for(let y=ty0;y<=ty1;y++)want.push([x,y]);
  const got=await Promise.all(want.map(([x,y])=>pdfTile(tz,((x%n)+n)%n,y).then(t=>({x,y,t}))));
  // a tile's feature as screen paths
  const TP=(T,f)=>{const s=tw/T.ext,ox=T.x*tw-v.cx+v.W/2,oy=T.y*tw-v.cy+v.H/2;return pdfGeom(f.geom).map(r=>r.map(q=>[ox+q[0]*s,oy+q[1]*s]))};
  const path=(rings,close)=>{g.beginPath();for(const r of rings){r.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));if(close)g.closePath()}};
  const each=(layer,test,fn)=>{for(const o of got){if(!o.t||!o.t[layer])continue;const T={...o.t[layer],x:o.x,y:o.y};for(const f of T.feats)if(!test||test(f.p,f))fn(TP(T,f),f.p,f)}};
  const fillL=(layer,test,col,alpha)=>{g.save();g.globalAlpha=alpha==null?1:alpha;g.fillStyle=col;each(layer,test,(R,p,f)=>{if(f.type!==3)return;path(R,true);g.fill()});g.restore()};
  const lineL=(layer,test,col,w,dash,cap)=>{g.save();g.strokeStyle=col;g.lineJoin='round';g.lineCap=cap||'round';if(dash)g.setLineDash(dash);each(layer,test,(R,p,f)=>{const lw=typeof w==='function'?w(p):w;if(lw<=0)return;g.lineWidth=lw;path(R,f.type===3);g.stroke()});g.restore()};
  const has=(k,list)=>p=>list.includes(p[k]);
  // land: other countries a shade darker far out, China, Taiwan and Japan the light land (as the trip board)
  g.fillStyle=pdfMix(MS.other,MS.land,(zm-5.5)/1.5);g.fillRect(0,0,v.W,v.H);
  if(zm<7.2&&typeof HOME_LAND!=='undefined'&&HOME_LAND){g.fillStyle=MS.land;g.beginPath();
    for(const f of HOME_LAND.features||[]){const G=f.geometry,polys=G.type==='Polygon'?[G.coordinates]:G.coordinates;for(const poly of polys)for(const r of poly)r.forEach((q,i)=>{const [x,y]=v.P(q[0],q[1]);i?g.lineTo(x,y):g.moveTo(x,y)})}
    g.fill('evenodd')}
  if(zm>=14)fillL('landuse',has('class',['residential','neighbourhood','commercial','retail']),MS.block,pdfLin(zm,[[14,0],[15,.85]]));
  fillL('park',null,MS.green);
  fillL('landcover',has('class',['grass','wood','forest']),MS.green);fillL('landcover',has('class',['farmland']),MS.green,.45);
  fillL('landuse',has('class',['park','cemetery','pitch','stadium','grass','garden','golf_course','playground']),MS.green);
  // water: the white beach line first, then the water over its inner half; rivers the same; the faint grid on the sea
  lineL('water',null,MS.beach,pdfLin(zm,[[4,4],[10,8],[16,14]]));
  if(zm>=8){lineL('waterway',null,MS.beach,pdfExp(zm,[[8,3],[14,10],[18,40]],1.5));lineL('waterway',null,MS.water,pdfExp(zm,[[8,1],[14,5],[18,30]],1.5))}
  fillL('water',null,MS.water);
  {const pc=document.createElement('canvas');pc.width=pc.height=14;const q=pc.getContext('2d');q.strokeStyle=MS.grid;q.globalAlpha=.55;q.lineWidth=1;q.beginPath();q.moveTo(.5,0);q.lineTo(.5,14);q.moveTo(0,.5);q.lineTo(14,.5);q.stroke();
    g.save();g.fillStyle=g.createPattern(pc,'repeat');each('water',null,(R,p,f)=>{if(f.type!==3)return;path(R,true);g.fill()});g.restore()}
  // rail
  if(zm>=9){const rf=p=>['rail','transit'].includes(p.class)&&p.brunnel!=='tunnel';lineL('transportation',rf,zm<13?MS.rail:'#8A8F9A',pdfLin(zm,[[9,.8],[13,1],[14,1.2],[17,2.2]]))}
  // buildings: a soft shadow, the side, the top
  if(zm>=14){fillL('building',null,MS.shadow,pdfLin(zm,[[14,0],[15,.06]]));g.save();g.translate(1.6,2.4);fillL('building',null,MS.bside);g.restore();fillL('building',null,MS.btop)}
  // roads: which classes show at this zoom, then casing and fill at the board's widths
  const RC=['motorway','trunk','primary','secondary','tertiary','minor','service'],show=zm<6?['motorway']:zm<8?['motorway','trunk']:zm<10?['motorway','trunk','primary']:zm<12.5?['motorway','trunk','primary','secondary','tertiary']:zm<14?RC.slice(0,6):RC;
  const RW2=(p,k)=>{const f=pdfExp(zm,[[5,.06],[11,.28],[13,.5],[16,1],[19,2.4]],1.6),w=(p.ramp===1?RW.ramp:RW[p.class]||RW.service)[k];return Math.max(.5,w*f)};
  const ground=p=>show.includes(p.class)&&p.brunnel!=='tunnel'&&p.brunnel!=='bridge',bridge=p=>show.includes(p.class)&&p.brunnel==='bridge';
  const order=p=>RC.length-RC.indexOf(p.class);
  const roads=(test,col,k)=>{const L=[];each('transportation',test,(R,p,f)=>L.push([order(p),R,p]));L.sort((a,b)=>b[0]-a[0]);g.save();g.strokeStyle=col;g.lineJoin='round';g.lineCap='round';for(const [,R,p] of L){g.lineWidth=RW2(p,k);path(R,false);g.stroke()}g.restore()};
  if(zm>=14.5){const ped=p=>p.class==='path'&&['pedestrian','living_street','footway'].includes(p.subclass)&&p.brunnel!=='tunnel';lineL('transportation',ped,MS.cas,pdfExp(zm,[[14.5,2],[16,6],[19,14]],1.6));lineL('transportation',ped,MS.fill,pdfExp(zm,[[14.5,1],[16,3.6],[19,10]],1.6))}
  roads(ground,MS.cas,0);roads(ground,MS.fill,1);roads(bridge,MS.casUp,0);roads(bridge,MS.fill,1);
  return cv}
// preview only: ?pdfbase=lon,lat,z,W,H or ?pdfbase=<json of views> shows the base maps one screen at a time (click for the next)
if(/[?&]pdfbase=/.test(location.search))setTimeout(async()=>{const q=new URLSearchParams(location.search),a=q.get('pdfbase');let V;
  if(/^(https?:|data\/|views)/.test(a))V=await (await fetch(a)).json();else{const [lon,lat,z,W,H]=a.split(',').map(Number);V=[{lon,lat,z,W,H}]}
  const sc=+(q.get('sc')||1.25),per=+(q.get('per')||1);let i=+(q.get('i')||0);
  document.body.innerHTML='';const box=document.createElement('div');box.style.cssText='position:fixed;inset:0;z-index:100000;background:#ff00ff;cursor:pointer';box.setAttribute('aria-label','base');document.body.appendChild(box);
  const show=async()=>{document.title='base loading '+i;box.innerHTML='';let x=0;
    for(const o of V.slice(i,i+per)){const v=pdfView(o),cv=await pdfBase(v,sc);cv.style.cssText=`position:absolute;left:${x}px;top:0;width:${v.W*sc}px;height:${v.H*sc}px`;box.appendChild(cv);x+=v.W*sc+8}
    let ok=0,tot=0,ly=new Set(),err='';for(const [k,pr] of PDFM.tiles){tot++;const t=await pr;if(t){ok++;Object.keys(t).forEach(n=>ly.add(n))}}try{await pdfTileJSON()}catch(e){err=String(e)}document.title='base ready '+i+' of '+V.length+' tiles '+ok+'/'+tot+' '+[...ly].slice(0,6).join(',')+' '+err+' '+(PDFM.err||'')+' '+(PDFM.tj&&PDFM.tj.tiles?PDFM.tj.tiles[0].slice(0,60):'no tj')};
  await show();box.onclick=async()=>{i+=per;await show()}},4000);
