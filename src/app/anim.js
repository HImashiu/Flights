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

// ---------- a state that changed lands: each watched thing is compared with how it was before the last redraw ----------
// render() rebuilds the markup, so an animation keyed to a class would replay on every redraw; instead each thing
// gets a key, and only a real change (not the first time it is seen) is marked
const SEEN=new Map();
const keyOf=(el,i)=>el.dataset.id||el.dataset.g||el.dataset.k||((el.closest('[id]')||{}).id||'')+'#'+i;
const WATCH=[
  // to-do checkbox (20) and the small burst when the whole to-do is done for everyone (4)
  ['.cbx',el=>el.classList.contains('on'),(el,on)=>{mark(el,'just');if(on)confetti(el)}],
  // like (18)
  ['.vb',el=>el.classList.contains('on'),el=>mark(el,'just')],
  // save on a photo: the plus turns into a check that draws itself (6, 7)
  ['.xq',el=>el.classList.contains('on'),el=>mark(el,'just')],
  // numbers that changed pop in (2)
  ['.lktot2 b,.pfoot b,.gtabs small,.cat em',el=>el.textContent,el=>popText(el,'npop')],
  // a label that says something else now swaps (3)
  ['.pfoot .k,.pfoot button',el=>el.textContent,el=>mark(el,'ts')],
  // a new day or city heading is revealed (13)
  ['.dhd h2,.gcity h2',el=>el.textContent,el=>mark(el,'rv')],
];
function mark(el,c){el.classList.remove(c);void el.offsetWidth;el.classList.add(c);el.addEventListener('animationend',e=>{if(e.target===el)el.classList.remove(c)},{once:true})}
// numbers keep their box: only the figures move, so nothing around them shifts
function popText(el,c){if(el.querySelector('.'+c))return;const s=document.createElement('span');s.className=c;s.append(...el.childNodes);el.append(s)}
let seenQ=0;
function diffStates(){if(RM.matches){SEEN.clear();return}
  const now=new Map();
  WATCH.forEach(([sel,get,on],w)=>document.querySelectorAll(sel).forEach((el,i)=>{
    const k=w+'|'+keyOf(el,i),v=get(el);now.set(k,v);if(SEEN.has(k)&&SEEN.get(k)!==v)on(el,v)}));
  SEEN.clear();now.forEach((v,k)=>SEEN.set(k,v));
  document.querySelectorAll('.gph img:not(.ld),.gmos img:not(.ld)').forEach(i=>{if(i.complete)i.classList.add('ld')})}
new MutationObserver(rs=>{if(seenQ)return;if(rs.every(r=>r.target.id==='ov'||r.target.closest&&r.target.closest('#ov,#tiles,.burst')))return;seenQ=requestAnimationFrame(()=>{seenQ=0;diffStates()})}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
// photos fade in over their skeleton once they arrive (12); a photo that fails stops shimmering too
['load','error'].forEach(ev=>document.addEventListener(ev,e=>{const t=e.target;if(t.tagName==='IMG'&&t.closest&&t.closest('.gph,.gmos'))t.classList.add('ld')},true));

// a small burst in the trip's own colours, from the thing that was finished (4)
function confetti(el){if(RM.matches||!el.getBoundingClientRect)return;const r=el.getBoundingClientRect(),b=document.createElement('div');b.className='burst';
  b.style.left=r.left+r.width/2+'px';b.style.top=r.top+r.height/2+'px';const C=['var(--accent)','var(--ok)','var(--link)','var(--accent-tint)'];
  for(let k=0;k<12;k++){const a=k/12*Math.PI*2+Math.random()*.4,d=18+Math.random()*16,i=document.createElement('i');
    i.style.background=C[k%C.length];i.style.setProperty('--bx',Math.cos(a)*d+'px');i.style.setProperty('--by',Math.sin(a)*d+'px');i.style.rotate=Math.random()*90+'deg';b.append(i)}
  document.body.append(b);setTimeout(()=>b.remove(),700)}

// something that cannot be done shakes its field (10)
function shake(el){if(!el)return;if(RM.matches){el.focus&&el.focus();return}mark(el,'shake')}
// a field that was sent clears by letting its text dissolve upward (11)
function dissolve(inp){const v=inp.value;inp.value='';if(RM.matches||!v)return;const box=inp.parentElement,cs=getComputedStyle(inp),g=document.createElement('span');
  g.className='ghost-txt';g.textContent=v;g.style.font=cs.font;g.style.color=cs.color;g.style.left=inp.offsetLeft+parseFloat(cs.paddingLeft)+'px';g.style.top=inp.offsetTop+'px';g.style.lineHeight=inp.offsetHeight+'px';g.style.maxWidth=inp.clientWidth+'px';
  if(getComputedStyle(box).position==='static')box.style.position='relative';box.append(g);g.addEventListener('animationend',()=>g.remove(),{once:true})}

// Explore cards lean a little toward the pointer (1); mouse only, never on touch
{const fine=matchMedia('(hover:hover) and (pointer:fine)');let cur=null,raf=0;
  document.addEventListener('pointermove',e=>{if(!fine.matches||RM.matches||e.pointerType!=='mouse')return;const c=e.target.closest&&e.target.closest('.gcard');
    if(cur&&cur!==c){cur.classList.remove('tilt');cur.style.removeProperty('--tx');cur.style.removeProperty('--ty')}cur=c;if(!c)return;
    cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      c.classList.add('tilt');c.style.setProperty('--tx',(x*6).toFixed(2)+'deg');c.style.setProperty('--ty',(-y*6).toFixed(2)+'deg')})},{passive:true});
  document.addEventListener('pointerleave',e=>{if(cur&&e.target===cur){cur.classList.remove('tilt');cur=null}},true)}
