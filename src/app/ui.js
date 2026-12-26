// ---------- the parts every screen shares: questions, focus, connection, who you are, photos that fail, parts that fail ----------

// ---- a question in the app's own sheet, instead of the browser's prompt() and confirm() boxes ----
// ask() gives back what was typed, '' when the thing was removed, or null when it was called off
let DLGN=0;
function dlg(html,o={}){return new Promise(res=>{const d=document.createElement('dialog'),id='dlg'+(++DLGN);d.className='dlg'+(o.cls?' '+o.cls:'');d.setAttribute('aria-labelledby',id);
    d.innerHTML=`<form method="dialog" class="dlgf"><h2 id="${id}">${esc(o.title)}</h2>${html}</form>`;
    const back=document.activeElement;let out=null;const done=v=>{out=v;d.close()};
    d.addEventListener('close',()=>{d.remove();if(back&&back.isConnected&&back.focus)back.focus({preventScroll:true});res(out)},{once:true});
    // a press on the dimmed page calls it off; a drag that only ends there (selecting text) does not
    let dn=false;d.addEventListener('pointerdown',e=>{dn=e.target===d});d.addEventListener('click',e=>{if(e.target===d&&dn&&!o.hold)done(null)});
    document.body.append(d);if(o.init)o.init(d,done);d.showModal()})}
function ask(o){const long=o.long,money=o.money;
  return dlg(`${o.text?`<p>${esc(o.text)}</p>`:''}<label class="fd dlgi"><span>${esc(o.label||o.title)}</span>${long?`<textarea rows="3" maxlength="400" placeholder="${esc(o.hint||'')}"></textarea>`:`<input ${money?`inputmode="decimal" data-amt${o.rate?'="rate"':''} `:''}maxlength="${o.max||120}" autocomplete="off" autocapitalize="sentences" enterkeyhint="done" placeholder="${esc(o.hint||'')}">`}${money?`<em>${esc(o.unit||'COP')}</em>`:''}</label>
    ${money?'<p class="dlgh" aria-live="polite"></p>':''}<div class="dlgb">${o.remove?`<button type="button" class="sec dang" data-rm>${esc(o.remove)}</button>`:''}<button type="button" class="sec" data-no>Cancel</button><button class="pri" data-ok>${esc(o.ok||'Save')}</button></div>`,
  {title:o.title,cls:'ask',init(d,done){const f=d.querySelector('input,textarea'),ok=d.querySelector('[data-ok]'),h=d.querySelector('.dlgh');f.value=o.value==null?'':o.value;
    const val=()=>f.value.trim(),amt=()=>o.rate?parseRate(val()):parseAmt(val()),bad=()=>money?val()!==''&&typeof amt()!=='number':false;
    const see=()=>{ok.disabled=(!val()&&!o.empty)||bad();if(h){const n=money&&amt();h.textContent=bad()?'Type an amount, like 850k or 2.45M':typeof n==='number'&&val()&&!o.rate?fmtN(n)+' '+(o.unit||'COP'):'\u00a0'}};
    f.addEventListener('input',see);see();
    d.querySelector('form').addEventListener('submit',e=>{e.preventDefault();if(!ok.disabled)done(val())});
    if(long)f.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)&&!ok.disabled)done(val())});
    d.querySelector('[data-no]').onclick=()=>done(null);const rm=d.querySelector('[data-rm]');if(rm)rm.onclick=()=>done('');
    requestAnimationFrame(()=>{f.focus();f.select()})}})}
// sure() is true only when the button that names the action was pressed
function sure(o){return dlg(`${o.text?`<p>${esc(o.text)}</p>`:''}<div class="dlgb"><button type="button" class="sec" data-no autofocus>${esc(o.no||'Cancel')}</button><button type="button" class="pri${o.danger?' dang':''}" data-ok>${esc(o.ok)}</button></div>`,
  {title:o.title,init(d,done){d.querySelector('[data-no]').onclick=()=>done(null);d.querySelector('[data-ok]').onclick=()=>done(true)}}).then(v=>v===true)}
// something that takes a while: what is going on, how far along it is, and a way out. step(share, what) moves it on; off turns true when
// it was called off; ready(title, button) asks for one more tap at the end and is true when it came
function busy(o){const B={off:false};let D,end,got=()=>{};dlg(`<p role="status"></p><div class="dlgpr" role="progressbar" aria-label="${esc(o.title)}" aria-valuemin="0" aria-valuemax="100"><i></i></div><div class="dlgb"><button type="button" class="sec" data-no>Cancel</button></div>`,
    {title:o.title,hold:1,init(d,done){D=d;end=done;d.querySelector('[data-no]').onclick=()=>done(null)}}).then(v=>{if(v==null)B.off=true;got(v===true)});
  const say=D.querySelector('p'),bar=D.querySelector('.dlgpr');say.textContent=o.text||'';let at=0;
  B.step=(f,t)=>{at=Math.max(at,f);bar.firstChild.style.transform=`scaleX(${at.toFixed(3)})`;bar.setAttribute('aria-valuenow',Math.round(at*100));if(t&&say.textContent!==t)say.textContent=t};
  B.end=()=>end(false);
  B.ready=(title,ok)=>new Promise(r=>{if(B.off)return r(false);got=r;D.querySelector('h2').textContent=title;say.textContent='Print it or save it as a PDF from there.';bar.remove();const b=document.createElement('button');b.type='button';b.className='pri';b.textContent=ok;b.onclick=()=>end(true);D.querySelector('.dlgb').append(b);b.focus()});return B}
// a link the browser would not put on the clipboard: shown, already selected
function copyBox(title,url){return dlg(`<label class="fd dlgi"><span>Link</span><input readonly></label><div class="dlgb"><button class="pri" data-ok>Done</button></div>`,
  {title,cls:'ask',init(d,done){const f=d.querySelector('input');f.value=url;d.querySelector('form').addEventListener('submit',e=>{e.preventDefault();done(true)});requestAnimationFrame(()=>{f.focus();f.select()})}})}

// ---- commas in every amount as it is typed (commas() in core.js) ----
// data-amt marks a field that holds an amount; the line typed in Split is a sentence with one in it. Runs before the field's own listener
const AMTV=new WeakMap();
function amtType(t){const line=t.id==='xpq',prev=AMTV.get(t)||'',c=t.selectionStart??t.value.length,[v,p]=commas(t.value,c,{prev,line,rate:t.dataset.amt==='rate'});AMTV.set(t,v);if(v===t.value)return false;t.value=v;if(document.activeElement===t)t.setSelectionRange(p,p);return true}
const amtField=t=>t instanceof HTMLInputElement&&!t.readOnly&&(t.dataset.amt!=null||t.id==='xpq');
document.addEventListener('focusin',e=>{if(amtField(e.target))AMTV.set(e.target,e.target.value)},true);
// a keyboard that is still composing a word is left alone until it is done with it
document.addEventListener('input',e=>{if(!e.isComposing&&amtField(e.target))amtType(e.target)},true);
document.addEventListener('compositionend',e=>{if(amtField(e.target)&&amtType(e.target))e.target.dispatchEvent(new Event('input',{bubbles:true}))},true);

// ---- the app's own sheet (#modal): the page behind it is out of reach, and focus goes in and comes back ----
const MODALF={back:null};
function modalFocus(open){const m=$('#modal');for(const el of $('#app').children)if(el!==m&&el.id!=='toast'&&el.id!=='live')el.inert=!!open;
  if(open){MODALF.back=document.activeElement;return}const b=MODALF.back;MODALF.back=null;if(b&&b.isConnected&&b.focus)b.focus({preventScroll:true})}
// a redraw replaces the markup: focus stays on the same control. Returns what puts it back
function keepFocus(box){const a=document.activeElement;if(!a||!box.contains(a))return ()=>{};
  const sel=a.id?'#'+CSS.escape(a.id):a.tagName.toLowerCase()+Object.entries(a.dataset).map(([k,v])=>`[data-${k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())}="${CSS.escape(v)}"]`).join('');
  const s=a.selectionStart,e=a.selectionEnd;return ()=>{let n=null;try{n=sel!==a.tagName.toLowerCase()&&box.querySelector(sel)}catch(_){}
    if(n&&n!==document.activeElement){n.focus({preventScroll:true});if(s!=null)try{n.setSelectionRange(s,e)}catch(_){}}}}
document.addEventListener('keydown',e=>{if(e.key!=='Tab'||!UI.modal)return;const m=$('#modal .modal');if(!m||document.querySelector('dialog[open]'))return;
  const f=[...m.querySelectorAll('button,a[href],input,select,textarea,[tabindex="0"]')].filter(x=>!x.disabled&&x.offsetParent);if(!f.length)return;
  const i=f.indexOf(document.activeElement),to=e.shiftKey?(i<=0?f.length-1:null):(i===f.length-1||i<0?0:null);if(to!=null){e.preventDefault();f[to].focus()}});

// ---- anything that answers a click answers the keyboard too ----
const ROLES='[data-act],[data-item],[data-open],[data-cat],[data-tool],[data-layer],[data-goto]';
const NATIVE=/^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL|SUMMARY)$/;
function keyable(root){(root||document.body).querySelectorAll(ROLES).forEach(el=>{if(NATIVE.test(el.tagName)||el.hasAttribute('tabindex')||el.closest('#ov')||el.classList.contains('scrim'))return;
    // a card that holds buttons of its own stays a group: a button inside a button cannot be reached by a screen reader
    if(!el.querySelector('button,a,input,select'))el.setAttribute('role','button');el.tabIndex=0});
  // an icon alone says nothing to a screen reader: its tooltip becomes its name
  (root||document.body).querySelectorAll('button[title]:not([aria-label])').forEach(b=>{if(!b.textContent.trim())b.setAttribute('aria-label',b.title)});
  (root||document.body).querySelectorAll('button.ib:not([aria-label]):not([title])').forEach(b=>{if(!b.textContent.trim()&&/close|cancel|mclose|eclose/.test(b.dataset.act||''))b.setAttribute('aria-label','Close')});
  $$('.segs>button,.mtabs>button,.gtabs>button,#vseg>button').forEach(b=>{const on=String(b.classList.contains('on'));if(b.getAttribute('aria-pressed')!==on)b.setAttribute('aria-pressed',on)})}
let keyQ=0;
function keyWatch(){keyable();new MutationObserver(rs=>{if(keyQ||rs.every(r=>r.target.closest&&r.target.closest('#ov,#base,.burst')))return;keyQ=setTimeout(()=>{keyQ=0;keyable()},120)}).observe($('#app'),{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  document.addEventListener('keydown',e=>{if((e.key!=='Enter'&&e.key!==' ')||e.target.getAttribute('role')!=='button'&&e.target.tabIndex!==0||NATIVE.test(e.target.tagName)||e.target.isContentEditable||!e.target.matches(ROLES)||e.defaultPrevented)return;
    e.preventDefault();e.target.click()})}

// ---- photos: a busy server gets two more tries, a size Wikimedia does not make becomes the next one it does, and a photo
// that still will not come (Wikipedia is closed in mainland China) leaves its kind's icon (data-ic) or a quiet tile, never a broken picture ----
const WMW=[20,40,60,120,250,330,500,960,1280,1920,3840];
const wmSize=u=>/wikimedia\.org\/.*\/thumb\//.test(u)?u.replace(/\/(\d+)px-/,(m,w)=>WMW.includes(+w)?m:`/${WMW.find(x=>x>=+w)||3840}px-`):u;
function imgRetry(im){const n=+im.dataset.r||0,src=im.getAttribute('src')||'';
  if((!/^https?:/.test(src)||n>=2)&&im.dataset.ic){const x=im.closest('.gph'),m=im.closest('.mph');if(m){im.classList.remove('wait');im.classList.add('bad');if(!m.querySelector('.gnone'))im.insertAdjacentHTML('beforebegin',`<span class="gnone" style="${im.getAttribute('style')||''}">${ic(im.dataset.ic,26,1.8)}</span>`);return}im.outerHTML=x?`<span class="gnone" style="${im.getAttribute('style')||''}">${ic(im.dataset.ic,26,1.8)}</span>`:`<span class="fnone">${ic(im.dataset.ic,16,2)}</span>`;return}
  if(!/^https?:/.test(src)||n>=2){im.classList.remove('wait');im.classList.add('bad');if(im.parentElement)im.parentElement.classList.add('noimg');return}
  im.dataset.r=n+1;im.classList.add('wait');const fix=wmSize(src);if(fix!==src){im.src=fix;return}
  if(!navigator.onLine){addEventListener('online',()=>{im.src=src},{once:true});return}
  setTimeout(()=>{if(im.isConnected){im.src='';im.src=src}},(n?5000:1200)+Math.random()*1500)}
document.addEventListener('error',e=>{const t=e.target;if(t&&t.tagName==='IMG'&&!t.getAttribute('onerror')&&!t.closest('#base'))imgRetry(t)},true);
document.addEventListener('load',e=>{const t=e.target;if(t&&t.tagName==='IMG'&&t.parentElement){t.classList.remove('wait');t.parentElement.classList.remove('noimg');if(t.parentElement.classList.contains('mph'))t.parentElement.classList.add('ok')}},true);

// ---- one part of the page that cannot be drawn does not take the others with it ----
const FAILED={};
function part(name,box,fn){try{fn();if(FAILED[name]){delete FAILED[name]}}catch(e){console.error(name,e);FAILED[name]=1;const b=box&&$(box);
  if(b&&!b.classList.contains('hide'))b.innerHTML=`<div class="empty partbad"><b>This part could not be drawn</b><span>The rest of the trip still works, and nothing was lost.</span><button class="sec sm" data-act="redraw">Try again</button></div>`}}

// ---- the connection: silent while all is well; a line along the top when changes are waiting on this device ----
const NET={t:0,shown:''};
function netState(){if(!navigator.onLine)return 'off';if(typeof SYNC!=='undefined'&&SYNC.on&&SYNC.ok===false)return 'down';return ''}
function netBar(){const s=netState();clearTimeout(NET.t);
  // one missed request is not news: it has to last a few seconds
  NET.t=setTimeout(()=>{const now=netState();if(now===NET.shown)return;const was=NET.shown;NET.shown=now;const b=$('#net');
    if(now)b.innerHTML=`${ic('cloudoff',14,2.2)}<span>${now==='off'?'You’re offline':'Can’t reach the shared trip'}</span><small>Changes are kept here and sent later</small>`;
    document.body.classList.toggle('netoff',!!now);b.classList.toggle('hide',!now);dispatchEvent(new Event('resize'));
    if(was&&!now)toast('Back online')},s==='down'?3000:s?400:0)}
function netWatch(){addEventListener('online',netBar);addEventListener('offline',netBar);setInterval(()=>{if(netState()!==NET.shown)netBar()},4000);netBar()}

// ---- who is using this device: asked once, so votes, comments and payments carry the right name ----
const meKnown=()=>{try{return !!localStorage.getItem(LSME)}catch(e){return true}};
function askWho(){if(meKnown()||UI.modal||document.querySelector('dialog[open]')||document.body.classList.contains('guestm')||T.people.length<2)return;
  dlg(`<p>Votes, comments and payments carry your name. You can change this later under Who’s going.</p><div class="whos">${T.people.filter(p=>!p.pending).map(p=>`<button type="button" class="whob" data-who="${esc(p.id)}">${av(p.id,56)}<b>${esc(p.name)}</b></button>`).join('')}</div><div class="dlgb"><button type="button" class="sec" data-no>Just looking</button></div>`,
    {title:'Who are you?',cls:'ask',init(d,done){d.querySelectorAll('[data-who]').forEach(b=>b.onclick=()=>done(b.dataset.who));d.querySelector('[data-no]').onclick=()=>done(null)}})
  .then(id=>{if(!id){try{sessionStorage.looking='1'}catch(e){}return}setMe(id);toast('This device is '+pname(id)+'’s')})}
function setMe(id){ME=id;try{localStorage.setItem(LSME,ME)}catch(e){}if(typeof hereSend==='function')hereSend();render()}
function whoWatch(){if(meKnown())return;try{if(sessionStorage.looking)return}catch(e){}
  // the names come with the shared trip: wait for it, but not for long
  const t0=Date.now(),go=()=>{if(typeof SYNC!=='undefined'&&SYNC.on&&SYNC.ok==null&&Date.now()-t0<5000)return setTimeout(go,250);askWho()};setTimeout(go,900)}

// the page is up: the picture of an empty page (shell.html) leaves
function bootDone(){const b=$('#boot');if(!b)return;b.classList.add('out');setTimeout(()=>b.remove(),400)}
