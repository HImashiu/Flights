// The game-style base map: OpenStreetMap vector tiles (OpenFreeMap) drawn as Mini Motorways land.
const MS={land:'#F6F3EA',water:'#8FD0E8',grid:'#84C7E0',beach:'#FFFFFF',green:'#E1EAD3',tree:'#9FC783',tree2:'#B4D59A',
  cas:'#AFC3CA',casUp:'#A3B9C0',fill:'#FCFAF4',shadow:'#6E6378',ink:'#1E1E24',rail:'#5B5F6B',other:'#E3DDCC',block:'#EFE8D8',btop:'#EAE1CF',bside:'#D5C9B1',label:'#6B7280',wlabel:'#4FA3C4'};
const OFM='https://tiles.openfreemap.org';
// road widths at zoom 16 (casing, fill), as on the hand-drawn board
const RW={motorway:[32,23],trunk:[26,18],primary:[21,14.5],secondary:[17,11.5],tertiary:[15,10],minor:[13,8.6],service:[7.5,4.6],ramp:[15,10]};
const RMIN={motorway:5,trunk:6,primary:8,secondary:10,tertiary:11,minor:12.5,service:14,ramp:12};
let ROADF=true;const PLACEF=['match',['get','class'],['city','town','suburb','neighbourhood','quarter'],true,false];
// the trip's stations sit where the map would print those cities' names: leave a clear ring round each, sized for the zoom
// The trip's stations and tags sit where the map would print its own names: those names give way.
// Stations get a clear ring sized for the zoom; tags and pills get their box, refreshed a moment after the map stops moving.
let AVOID={pts:[],rects:[],k:'',t:0};
function avoidStations(map,pts){AVOID.pts=pts;applyAvoid(map)}
function hideUnder(map,rects){AVOID.rects=rects;clearTimeout(AVOID.t);AVOID.t=setTimeout(()=>applyAvoid(map),160)}
function applyAvoid(map){if(!map||!map.isStyleLoaded())return;const {pts,rects}=AVOID;
  const k=pts.map(p=>p.join()).join(';')+'|'+rects.map(r=>r.flat().map(v=>v.toFixed(3)).join()).join(';');if(k===AVOID.k)return;AVOID.k=k;
  const ring=r=>pts.map(([lon,lat])=>{const c=[];for(let i=0;i<=24;i++){const a=i/24*2*Math.PI;c.push([lon+r*Math.cos(a)/Math.cos(lat*Math.PI/180),lat+r*Math.sin(a)])}return [c]});
  const boxes=rects.map(([[x0,y0],[x1,y1]])=>[[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]]]);
  const out=polys=>polys.length?['!',['within',{type:'Feature',properties:{},geometry:{type:'MultiPolygon',coordinates:polys}}]]:true;
  const f=(base,r)=>['all',base,out(r==null?boxes:ring(r).concat(boxes))];
  map.setFilter('place-label',pts.length?['step',['zoom'],f(PLACEF,2.6),5,f(PLACEF,1.3),6,f(PLACEF,.55),7.5,f(PLACEF,.25),9,f(PLACEF)]:f(PLACEF));
  map.setFilter('water-label',f(true));
}
function gameStyle(){const ph=innerWidth<=820;
  const L=[],cls=['match',['get','class'],['motorway'],'motorway',['trunk'],'trunk',['primary'],'primary',['secondary'],'secondary',['tertiary'],'tertiary',['minor'],'minor',['service'],'service','other'];
  const latin=['upcase',['coalesce',['get','name:latin'],['get','name:en'],['get','name']]];
  // other countries a shade darker at low zoom, as on the trip board; China, Taiwan and Japan keep the light land
  L.push({id:'bg',type:'background',paint:{'background-color':['interpolate',['linear'],['zoom'],5.5,MS.other,7,MS.land]}});
  L.push({id:'home',type:'fill',source:'home',maxzoom:7.2,paint:{'fill-color':MS.land,'fill-antialias':false}});
  L.push({id:'blocks',type:'fill',source:'o','source-layer':'landuse',minzoom:14,filter:['match',['get','class'],['residential','neighbourhood','commercial','retail'],true,false],paint:{'fill-color':MS.block,'fill-opacity':['interpolate',['linear'],['zoom'],14,0,15,.85]}});
  L.push({id:'green',type:'fill',source:'o','source-layer':'park',paint:{'fill-color':MS.green}});
  L.push({id:'landcover',type:'fill',source:'o','source-layer':'landcover',filter:['match',['get','class'],['grass','wood','forest','farmland'],true,false],paint:{'fill-color':MS.green,'fill-opacity':['match',['get','class'],'farmland',.45,1]}});
  L.push({id:'landuse-park',type:'fill',source:'o','source-layer':'landuse',filter:['match',['get','class'],['park','cemetery','pitch','stadium','grass','garden','golf_course','playground'],true,false],paint:{'fill-color':MS.green}});
  L.push({id:'trees',type:'fill',source:'o','source-layer':'park',minzoom:12,paint:{'fill-pattern':'trees'}});
  L.push({id:'trees-wood',type:'fill',source:'o','source-layer':'landcover',minzoom:12,filter:['match',['get','class'],['wood','forest'],true,false],paint:{'fill-pattern':'trees'}});
  // water: a white beach line drawn first, then the water on top leaves its outer half showing
  L.push({id:'beach',type:'line',source:'o','source-layer':'water',paint:{'line-color':MS.beach,'line-width':['interpolate',['linear'],['zoom'],4,4,10,8,16,14]},layout:{'line-join':'round'}});
  L.push({id:'river-beach',type:'line',source:'o','source-layer':'waterway',minzoom:8,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':MS.beach,'line-width':['interpolate',['exponential',1.5],['zoom'],8,3,14,10,18,40]}});
  L.push({id:'river',type:'line',source:'o','source-layer':'waterway',minzoom:8,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':MS.water,'line-width':['interpolate',['exponential',1.5],['zoom'],8,1,14,5,18,30]}});
  L.push({id:'water',type:'fill',source:'o','source-layer':'water',paint:{'fill-color':MS.water}});
  L.push({id:'water-grid',type:'fill',source:'o','source-layer':'water',paint:{'fill-pattern':'grid'}});
  // rail
  L.push({id:'rail',type:'line',source:'o','source-layer':'transportation',minzoom:9,filter:['all',['match',['get','class'],['rail','transit'],true,false],['!=',['get','brunnel'],'tunnel']],layout:{'line-cap':'round'},paint:{'line-color':['interpolate',['linear'],['zoom'],9,MS.rail,13,'#8A8F9A',16,'#767B87'],'line-width':['interpolate',['linear'],['zoom'],9,.8,13,1,14,1.2,17,2.2]}});
  L.push({id:'rail-ties',type:'line',source:'o','source-layer':'transportation',minzoom:14,filter:['all',['match',['get','class'],['rail','transit'],true,false],['!=',['get','brunnel'],'tunnel']],paint:{'line-color':MS.rail,'line-opacity':['interpolate',['linear'],['zoom'],14,0,15,.4,17,.55],'line-width':['interpolate',['linear'],['zoom'],14,3,17,5.5],'line-dasharray':[.25,1]}});
  // buildings: a long soft shadow from stepped copies, a darker side, then the top
  const bh=['coalesce',['get','render_height'],10];
  [[3,0],[6,0],[9,20],[13,40],[18,70]].forEach(([d,hmin],i)=>L.push({id:'bshadow'+i,type:'fill',source:'o','source-layer':'building',minzoom:14,filter:['>=',bh,hmin],
    paint:{'fill-color':MS.shadow,'fill-opacity':['interpolate',['linear'],['zoom'],14,0,15,.06],'fill-translate':[d,d],'fill-antialias':false}}));
  L.push({id:'bside',type:'fill',source:'o','source-layer':'building',minzoom:14,paint:{'fill-color':MS.bside,'fill-translate':[1.6,2.4]}});
  L.push({id:'btop',type:'fill',source:'o','source-layer':'building',minzoom:14,paint:{'fill-color':MS.btop}});
  // roads: ground, then bridges with a soft shadow and light rails
  const ramp=['==',['get','ramp'],1];
  // MapLibre only allows ["zoom"] at the top level of an expression: build per-class interpolations whose stops are matches
  function W(k,add=0){
    const stops=[[5,.06],[11,.28],[13,.5],[16,1],[19,2.4]];
    const e=['interpolate',['exponential',1.6],['zoom']];
    for(const [z,f] of stops){const m=['match',['get','class']];for(const c of Object.keys(RW)){if(c==='ramp')continue;m.push(c,Math.max(.5,RW[c][k]*f+add))}m.push(Math.max(.5,RW.service[k]*f+add));e.push(z,['case',ramp,Math.max(.5,RW.ramp[k]*f+add),m])}
    return e;
  }
  const roadf=['match',['get','class'],['motorway','trunk','primary','secondary','tertiary','minor','service'],true,false];
  const minz=['step',['zoom'],['match',['get','class'],['motorway'],true,false],6,['match',['get','class'],['motorway','trunk'],true,false],8,['match',['get','class'],['motorway','trunk','primary'],true,false],10,['match',['get','class'],['motorway','trunk','primary','secondary','tertiary'],true,false],12.5,['match',['get','class'],['motorway','trunk','primary','secondary','tertiary','minor'],true,false],14,roadf];
  const lvl={tunnel:['==',['get','brunnel'],'tunnel'],ground:['all',['!=',['get','brunnel'],'tunnel'],['!=',['get','brunnel'],'bridge']],bridge:['==',['get','brunnel'],'bridge']};
  const rl=(id,f,paint,minzoom=5,cap='round')=>L.push({id,type:'line',source:'o','source-layer':'transportation',minzoom,filter:['all',minz,f],layout:{'line-cap':cap,'line-join':'round','line-sort-key':['match',['get','class'],'motorway',7,'trunk',6,'primary',5,'secondary',4,'tertiary',3,'minor',2,1]},paint});
  L.push({id:'ped-cas',type:'line',source:'o','source-layer':'transportation',minzoom:14.5,filter:['all',['==',['get','class'],'path'],['match',['get','subclass'],['pedestrian','living_street','footway'],true,false],['!=',['get','brunnel'],'tunnel']],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':MS.cas,'line-width':['interpolate',['exponential',1.6],['zoom'],14.5,2,16,6,19,14]}});
  L.push({id:'ped-fill',type:'line',source:'o','source-layer':'transportation',minzoom:14.5,filter:['all',['==',['get','class'],'path'],['match',['get','subclass'],['pedestrian','living_street','footway'],true,false],['!=',['get','brunnel'],'tunnel']],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':MS.fill,'line-width':['interpolate',['exponential',1.6],['zoom'],14.5,1,16,3.6,19,9]}});
  // tunnels are not drawn: under water or blocks they would read as streets floating on top
  rl('road-cas',lvl.ground,{'line-color':MS.cas,'line-width':W(0)});
  rl('road-fill',lvl.ground,{'line-color':MS.fill,'line-width':W(1)});
  // bridge edges end flat, so a bridge runs straight into the road it meets with no outlined stub
  rl('br-shadow',lvl.bridge,{'line-color':MS.shadow,'line-opacity':.13,'line-width':W(0),'line-translate':[3,5]},13,'butt');
  rl('br-rail',lvl.bridge,{'line-color':'#A3ADB8','line-width':W(0,1.8)},14,'butt');
  rl('br-cas',lvl.bridge,{'line-color':MS.casUp,'line-width':W(0)},5,'butt');
  rl('br-fill',lvl.bridge,{'line-color':MS.fill,'line-width':W(1)});
  // labels: small letter-spaced capitals
  const hasLatin=['any',['has','name:latin'],['has','name:en']];
  ROADF=['all',['!=',['get','brunnel'],'tunnel'],['match',['get','class'],['motorway','trunk','primary','secondary','tertiary','minor'],true,false],['any',hasLatin,['>=',['zoom'],16]]];
  L.push({id:'road-label',type:'symbol',source:'o','source-layer':'transportation_name',minzoom:13,filter:ROADF,
    layout:{'symbol-placement':'line','text-field':latin,'text-font':['Noto Sans Bold'],'text-size':['interpolate',['linear'],['zoom'],13,8,17,10.5],'text-letter-spacing':.14,'symbol-spacing':260,'text-max-angle':30,'text-padding':12},
    paint:{'text-color':MS.label,'text-halo-color':MS.fill,'text-halo-width':1}});
  L.push({id:'water-label',type:'symbol',source:'o','source-layer':'water_name',minzoom:ph?5:3,layout:{'text-field':latin,'text-font':['Noto Sans Bold'],'text-size':11,'text-letter-spacing':.3},paint:{'text-color':MS.wlabel}});
  L.push({id:'place-label',type:'symbol',source:'o','source-layer':'place',minzoom:ph?4.8:0,filter:PLACEF,
    layout:{'text-field':latin,'text-font':['Noto Sans Bold'],'text-size':['match',['get','class'],'city',13,'town',11,10],'text-letter-spacing':.16,'text-padding':20},paint:{'text-color':'#4B5563','text-halo-color':MS.land,'text-halo-width':1.4}});
  return {version:8,glyphs:OFM+'/fonts/{fontstack}/{range}.pbf',sources:{o:{type:'vector',url:OFM+'/planet'},home:{type:'geojson',data:typeof HOME_LAND!=='undefined'?HOME_LAND:{type:'FeatureCollection',features:[]}}},layers:L};
}
// the two pattern images: tree clusters with their slanted shadow, and the faint sea grid
function gameImages(map){
  const dpr=2,mk=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w*dpr;c.height=h*dpr;const g=c.getContext('2d');g.scale(dpr,dpr);draw(g);return {width:c.width,height:c.height,data:new Uint8Array(g.getImageData(0,0,c.width,c.height).data.buffer)}};
  const T=mk(120,120,g=>{let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;const pts=[];
    for(let i=0;i<22;i++){const x=10+rnd()*100,y=10+rnd()*100;if(pts.some(p=>Math.hypot(p[0]-x,p[1]-y)<22))continue;const n=1+Math.floor(rnd()*3);for(let k=0;k<n;k++)pts.push([x+(rnd()-.5)*9,y+(rnd()-.5)*7,4.6+rnd()*1.4])}
    g.lineCap='round';g.strokeStyle='rgba(110,99,120,.16)';for(const [x,y,r] of pts){g.lineWidth=2*r;g.beginPath();g.moveTo(x,y);g.lineTo(x+r*2.1,y+r*2.1);g.stroke()}
    for(const [x,y,r] of pts){g.fillStyle=MS.tree;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle=MS.tree2;g.beginPath();g.arc(x-r*.22,y-r*.22,r*.62,0,7);g.fill()}});
  const G=mk(48,48,g=>{g.strokeStyle=MS.grid;g.lineWidth=1;g.beginPath();g.moveTo(.5,0);g.lineTo(.5,48);g.moveTo(0,.5);g.lineTo(48,.5);g.stroke()});
  map.addImage('trees',T,{pixelRatio:dpr});map.addImage('grid',G,{pixelRatio:dpr});
}
