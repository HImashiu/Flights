// ---------- choosing from a list: the app's own list in place of the browser's ----------
// Every <select> stays in the page (its value, its change event, the keys that step through it), but a click opens
// this list instead: the app's card, its rows, a tick on the current choice. "Day 6 · Fri 9 Jul · Open days" reads
// as a name and its detail. On a touch phone the phone's own picker stays: it is the better one there.
const SELP={el:null,sel:null};
const selFine=()=>matchMedia('(pointer:fine)').matches;
function selClose(back){const p=SELP.el;if(!p)return;p.remove();const s=SELP.sel;SELP.el=SELP.sel=null;if(back&&s&&s.isConnected)s.focus({preventScroll:true})}
function selOpen(s){selClose();const box=s.closest('.fd')||s,r=box.getBoundingClientRect();
  const row=o=>{const t=o.textContent.trim(),k=t.indexOf(' · '),on=o.selected;
    return `<button type="button" class="selo${on?' on':''}" role="option" aria-selected="${on}" data-i="${o.index}"${o.disabled?' disabled':''}>${k>0?`<b>${esc(t.slice(0,k))}</b><small>${esc(t.slice(k+3))}</small>`:`<b>${esc(t)}</b>`}${on?ic('check',15,2.4):''}</button>`};
  let h='';for(const c of s.children)h+=c.tagName==='OPTGROUP'?`<div class="sl">${esc(c.label)}</div>${[...c.children].map(row).join('')}`:row(c);
  const p=document.createElement('div');p.className='selpop';p.setAttribute('role','listbox');p.innerHTML=h;(s.closest('dialog')||document.body).appendChild(p);SELP.el=p;SELP.sel=s;
  // under the field and as wide as it; above it when there is more room there
  const w=Math.max(r.width,240),below=innerHeight-r.bottom-12,above=r.top-12,up=below<240&&above>below,mh=Math.min(360,up?above:below);
  Object.assign(p.style,{left:Math.max(8,Math.min(r.left,innerWidth-w-8))+'px',width:w+'px',maxHeight:mh+'px',[up?'bottom':'top']:(up?innerHeight-r.top+4:r.bottom+4)+'px'});
  const cur=p.querySelector('.selo.on')||p.querySelector('.selo:not(:disabled)');if(cur){cur.scrollIntoView({block:'center'});cur.focus({preventScroll:true})}}
// the same card for a choice that is not a field (walk, metro or DiDi on a hop): rows of {v,b,s,on,off}, pick(v) on a tap
function selMenu(at,rows,pick){selClose();const r=at.getBoundingClientRect(),p=document.createElement('div');p.className='selpop';p.setAttribute('role','listbox');
  p.innerHTML=rows.map((o,k)=>`<button type="button" class="selo${o.on?' on':''}" role="option" aria-selected="${!!o.on}" data-i="${k}"${o.off?' disabled':''}>${o.i||''}<b>${esc(o.b)}</b>${o.s?`<small>${esc(o.s)}</small>`:''}${o.on?ic('check',15,2.4):''}</button>`).join('');
  document.body.appendChild(p);SELP.el=p;SELP.sel={isConnected:true,menu:1,pick:v=>pick(rows[v].v),focus(){}};
  const w=Math.max(r.width,250),below=innerHeight-r.bottom-12,above=r.top-12,up=below<200&&above>below;
  Object.assign(p.style,{left:Math.max(8,Math.min(r.left+r.width/2-w/2,innerWidth-w-8))+'px',width:w+'px',maxHeight:Math.min(360,up?above:below)+'px',[up?'bottom':'top']:(up?innerHeight-r.top+4:r.bottom+4)+'px'});
  const cur=p.querySelector('.selo.on')||p.querySelector('.selo:not(:disabled)');if(cur)cur.focus({preventScroll:true})}
function selPick(b){const s=SELP.sel;if(!s)return;if(s.menu){const i=+b.dataset.i;selClose();s.pick(i);return}const i=+b.dataset.i;selClose(true);if(s.selectedIndex===i)return;
  s.selectedIndex=i;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))}
document.addEventListener('mousedown',e=>{const s=e.target.closest&&e.target.closest('select');
  if(s&&!s.multiple&&!s.disabled&&e.button===0&&selFine()){e.preventDefault();if(SELP.sel===s)selClose(true);else{s.focus({preventScroll:true});selOpen(s)}return}
  if(SELP.el&&!SELP.el.contains(e.target))selClose()},true);
document.addEventListener('click',e=>{const b=SELP.el&&e.target.closest&&e.target.closest('.selpop .selo');if(b&&!b.disabled)selPick(b)});
document.addEventListener('keydown',e=>{const s=e.target;
  // on the field: Enter, Space or Alt and Down open the list, as they open the browser's
  if(s&&s.tagName==='SELECT'&&!s.multiple&&selFine()&&(e.key==='Enter'||e.key===' '||(e.altKey&&e.key==='ArrowDown'))){e.preventDefault();selOpen(s);return}
  const p=SELP.el;if(!p)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();selClose(true);return}
  if(e.key==='Tab'){selClose(true);return}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'||e.key==='Home'||e.key==='End'){e.preventDefault();const bs=[...p.querySelectorAll('.selo:not(:disabled)')],k=bs.indexOf(document.activeElement);
    const j=e.key==='Home'?0:e.key==='End'?bs.length-1:clamp(k+(e.key==='ArrowDown'?1:-1),0,bs.length-1);if(bs[j])bs[j].focus()}},true);
// the list belongs to where the field was: scrolling anything else, resizing or a redraw that took the field away closes it
addEventListener('resize',()=>selClose());
document.addEventListener('scroll',e=>{if(SELP.el&&!SELP.el.contains(e.target))selClose()},true);
new MutationObserver(()=>{if(SELP.sel&&!SELP.sel.isConnected)selClose()}).observe(document.body,{childList:true,subtree:true});
