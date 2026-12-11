// ---------- motion: highlights that slide, a map camera that glides, things that answer a press ----------
const RM=matchMedia('(prefers-reduced-motion: reduce)');
// a highlight under the chosen tab / day / segment, which slides to the new one instead of jumping
const IND=new Map();
const IND_GROUPS=['.mtabs','.segs','.dchips','.tdstrip'];
function slideInds(){IND_GROUPS.forEach(g=>document.querySelectorAll(g).forEach((box,n)=>{
  const el=[...box.children].find(c=>c.classList.contains('on')&&!c.classList.contains('ind'));let ind=[...box.children].find(c=>c.classList.contains('ind'));
  if(!el||!el.offsetWidth){if(ind)ind.style.opacity=0;return}
  if(!ind){ind=document.createElement('i');ind.className='ind';box.prepend(ind);box.classList.add('has-ind')}
  const key=g+'|'+(box.id||(box.closest('[id]')||{}).id||'')+'|'+n,r=[el.offsetLeft,el.offsetTop,el.offsetWidth,el.offsetHeight],p=IND.get(key);IND.set(key,r);
  const put=q=>{ind.style.transform=`translate(${q[0]}px,${q[1]}px)`;ind.style.width=q[2]+'px';ind.style.height=q[3]+'px';ind.style.opacity=1};
  if(!ind._placed&&p&&!RM.matches){ind.style.transition='none';put(p);ind.offsetWidth;ind.style.transition=''}else if(!ind._placed){ind.style.transition='none';put(r);ind.offsetWidth;ind.style.transition=''}
  ind._placed=1;put(r)}))}
let indQ=0;new MutationObserver(rs=>{if(indQ)return;if(rs.every(r=>r.target.id==='ov'||r.target.closest&&r.target.closest('#ov,#tiles')))return;indQ=requestAnimationFrame(()=>{indQ=0;slideInds()})}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
addEventListener('resize',()=>requestAnimationFrame(slideInds));

// the map camera glides to where it is sent: zoom out a little on long hops, then in
const CAM={raf:0};
function camTo(z,cx,cy,ms=620){cancelAnimationFrame(CAM.raf);if(RM.matches||!MAP.el||!MAP.el.offsetWidth){MAP.z=z;MAP.cx=cx;MAP.cy=cy;drawMap();return}
  const a={z:MAP.z,cx:MAP.cx,cy:MAP.cy},t0=performance.now();const dist=Math.hypot(cx-a.cx,cy-a.cy)*256*2**Math.min(a.z,z)/Math.max(MAP.el.clientWidth,1);const lift=Math.min(2.2,Math.max(0,Math.log2(dist+1)-.6));
  const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  const step=now=>{const t=Math.min(1,(now-t0)/ms),e=ease(t);
    MAP.z=a.z+(z-a.z)*e-lift*Math.sin(Math.PI*t);MAP.cx=a.cx+(cx-a.cx)*e;MAP.cy=a.cy+(cy-a.cy)*e;drawMap();if(t<1)CAM.raf=requestAnimationFrame(step);else{MAP.z=z;MAP.cx=cx;MAP.cy=cy;drawMap()}};
  CAM.raf=requestAnimationFrame(step)}
// fitMap works out the view; the camera then glides there
{const fit0=fitMap;fitMap=function(pts,pad){const a=[MAP.z,MAP.cx,MAP.cy];const dm=drawMap;drawMap=()=>{};try{fit0(pts,pad)}finally{drawMap=dm}const b=[MAP.z,MAP.cx,MAP.cy];[MAP.z,MAP.cx,MAP.cy]=a;
  if(!fitMap.ready){fitMap.ready=1;MAP.z=b[0];MAP.cx=b[1];MAP.cy=b[2];drawMap();return}camTo(...b)}}
document.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('#map'))cancelAnimationFrame(CAM.raf)},true);
document.addEventListener('wheel',e=>{if(e.target.closest&&e.target.closest('#map'))cancelAnimationFrame(CAM.raf)},{capture:true,passive:true});
