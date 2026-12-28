// ---------- Tickets: booking codes, seats and ticket files, locked with a key only the travellers have ----------
// Anyone with the page's address can read the shared trip, so nothing here travels in the clear. T.tix holds one record for a booking's
// code (k:'c', id 'c-'+item), one for each file (k:'f') and one for each person who has the key (k:'k'). What the first two say is in e,
// encrypted on the phone (AES-GCM) with a key that never goes to the server: it passes from phone to phone in a link (#k=…).
// T.lock names the key in use, so a phone knows whether the one it has fits.
// The files are too big for the trip itself. They live on the phone (IndexedDB), so they open with no signal, and travel encrypted
// through the table trip_files (supabase/schema.sql). Without that table a file stays on the phone that added it, and it says so.
const TK={keys:{},read:new Map(),url:new Map(),have:new Set(),srv:null,srvAt:0,off:0,busy:0,syn:0,db:null};
const TKKEY='trip-keys',tkEnc=s=>new TextEncoder().encode(s),tkDec=b=>new TextDecoder().decode(b);
try{TK.keys=JSON.parse(localStorage.getItem(TKKEY)||'{}')}catch(e){}
const tkRecs=k=>(T.tix||[]).filter(x=>x&&x.k===k);

// ---- the key ----
async function tkLockId(key){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',tkEnc('trip lock '+key)));return [...h.slice(0,8)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const tkMine=()=>T.lock&&TK.keys[T.lock.id]||'';
const tkAes=key=>crypto.subtle.importKey('raw',b64u.dec(key),'AES-GCM',false,['encrypt','decrypt']);
// the record's id is sealed in with it, so what one ticket says cannot be passed off as another's
async function tkSeal(id,key,bytes){const iv=crypto.getRandomValues(new Uint8Array(12)),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:tkEnc(id)},await tkAes(key),bytes));
  const out=new Uint8Array(12+ct.length);out.set(iv);out.set(ct,12);return out}
async function tkOpenSeal(id,key,b){return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12),additionalData:tkEnc(id)},await tkAes(key),b.subarray(12)))}
const tkKeyRx=/(?:#k=|^\s*)([A-Za-z0-9_-]{22})(?![A-Za-z0-9_-])/;
async function tkKeep(key){const id=await tkLockId(key);TK.keys[id]=key;try{localStorage.setItem(TKKEY,JSON.stringify(TK.keys))}catch(e){}return id}
// the first ticket makes the key; a trip that already has one asks for it instead. False when there is no key to work with
async function tkKey(){if(tkMine())return true;if(typeof SYNC!=='undefined'&&SYNC.on&&navigator.onLine)await SYNC.pull();if(tkMine())return true;if(T.lock)return tkUnlock();
  if(!(window.crypto&&crypto.subtle)){toast('This browser cannot lock tickets: open the planner in Chrome or Safari');return false}
  const id=await tkKeep(b64u.enc(crypto.getRandomValues(new Uint8Array(16))));change(()=>{T.lock={id,by:ME,at:Date.now()};tkHold()});UNDO.pop();return true}
// this person has the key: said once in the trip, so the others know who still needs it
function tkHold(){if(!meKnown()||!T.people.some(p=>p.id===ME))return;const id='k-'+ME,x=(T.tix=T.tix||[]).find(x=>x.id===id);if(x)x.l=T.lock.id;else T.tix.push({id,k:'k',l:T.lock.id,by:ME,at:Date.now()})}
function tkNote(){if(tkMine()&&meKnown()&&T.people.some(p=>p.id===ME)&&!tkHolders().has(ME)){change(tkHold);UNDO.pop()}}
const tkHolders=()=>new Set(tkRecs('k').filter(x=>T.lock&&x.l===T.lock.id).map(x=>x.by));
const tkNeed=()=>{const h=tkHolders();return T.people.filter(p=>p.id!==ME&&!h.has(p.id))};
const tkNames=L=>L.map(p=>p.name).join(', ').replace(/, ([^,]*)$/,' and $1');
// a key that came in a link or was pasted: kept on this phone; it opens the tickets when it is this trip's
async function tkTake(key){const id=await tkKeep(key);if(!T.lock||T.lock.id!==id){if(typeof SYNC!=='undefined'&&SYNC.on)await SYNC.pull();
    if(!T.lock||T.lock.id!==id){toast('That key is not the one this trip uses now');return false}}
  tkNote();await tkRead();render();toast('The tickets are open on this phone');tkSync();return true}
async function tkHash(){const m=location.hash.match(/#k=([A-Za-z0-9_-]{22})$/);if(!m)return;history.replaceState(null,'',location.pathname+location.search);if(await tkTake(m[1]))openPanel('tix')}
addEventListener('hashchange',()=>{if(/^#k=/.test(location.hash))tkHash()});
function tkUnlock(){const who=T.people.filter(p=>tkHolders().has(p.id)&&p.id!==ME);
  return dlg(`<p>${tkHolders().has(ME)?'You have the key on another device. There, open Tickets and send it to yourself.':esc(who.length?tkNames(who):'Someone on the trip')+' can send you the key from Tickets.'} Open the link here, or paste it.</p>
    <label class="fd dlgi"><span>The link with the key</span><input autocomplete="off" spellcheck="false" placeholder="https://…#k=…"></label><p class="dlgh" aria-live="polite"></p>
    <div class="dlgb"><button type="button" class="sec" data-new>Nobody has it</button><button type="button" class="sec" data-no>Cancel</button><button class="pri" data-ok disabled>Unlock</button></div>`,
  {title:'These tickets are locked',cls:'ask',init(d,done){const f=d.querySelector('input'),ok=d.querySelector('[data-ok]'),h=d.querySelector('.dlgh');
    f.addEventListener('input',()=>{ok.disabled=!tkKeyRx.test(f.value);h.textContent=f.value.trim()&&ok.disabled?'That is not the whole link':'\u00a0'});h.textContent='\u00a0';
    d.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();if(ok.disabled)return;ok.disabled=true;if(await tkTake(f.value.match(tkKeyRx)[1]))done(true);else h.textContent='That key is not the one this trip uses now'});
    d.querySelector('[data-no]').onclick=()=>done(null);d.querySelector('[data-new]').onclick=()=>done('new')}}).then(async v=>{if(v!=='new')return v===true;
    if(!await sure({title:'Start again with a new key?',text:'The codes and tickets saved so far are taken out for everyone, because no one could open them. The plan stays as it is.',ok:'Start again',danger:1}))return false;
    const id=await tkKeep(b64u.enc(crypto.getRandomValues(new Uint8Array(16))));change(()=>{T.tix=[];T.lock={id,by:ME,at:Date.now()};tkHold()},{text:'started again with a new key for the tickets'});return true})}
// the link goes by the phone's own share sheet, or the clipboard
async function tkSend(){if(!await tkKey())return;const L=tkNeed(),url=location.origin+location.pathname+'#k='+tkMine(),who=L.length?tkNames(L):'another device';
  const go=await dlg(`<p>Whoever opens this link can see the codes and the tickets, so send it only to people on the trip. Each phone or computer needs it once.</p>
    <div class="dlgb"><button type="button" class="${navigator.share?'sec':'pri'}" data-cp>${ic('link',14,2.2)} Copy the link</button>${navigator.share?`<button type="button" class="pri" data-ok>${ic('send',14,2.2)} Send</button>`:''}</div>`,
    {title:'Send the key to '+who,init(d,done){d.querySelector('[data-cp]').onclick=()=>done('cp');const b=d.querySelector('[data-ok]');if(b)b.onclick=()=>done('sh')}});
  if(go==='sh'){try{await navigator.share({title:T.name,text:'The key to our tickets for '+T.name,url})}catch(e){}}
  else if(go==='cp'){try{await navigator.clipboard.writeText(url);toast(L.length?'Copied: paste it in a chat with '+who:'Copied: open it on the other device')}catch(e){copyBox('Copy this link',url)}}}

// ---- reading: every record is opened once and kept in memory ----
async function tkRead(){if(TK.busy){TK.busy=2;return}TK.busy=1;let n=0;
  for(const x of T.tix||[]){if(!x.e||!TK.keys[x.l])continue;const o=TK.read.get(x.id);if(o&&o.e===x.e)continue;
    let v=null;try{v=JSON.parse(tkDec(await tkOpenSeal(x.id,TK.keys[x.l],b64u.dec(x.e))))}catch(e){}TK.read.set(x.id,{e:x.e,v});n++}
  const again=TK.busy===2;TK.busy=0;if(again)await tkRead();if(n)syncRender()}
const tkVal=x=>{const o=x&&TK.read.get(x.id);return o&&o.e===x.e?o.v:null};
// what one booking has: c {code, seat, pin}, f its files, locked when this phone cannot read them; null when nothing was added
function tkOf(id){const L=(T.tix||[]).filter(x=>x.i===id);if(!L.length)return null;
  return {c:tkVal(L.find(x=>x.k==='c')),f:L.filter(x=>x.k==='f').sort((a,b)=>a.at-b.at).map(x=>({id:x.id,by:x.by,v:tkVal(x)})),locked:L.some(x=>!TK.keys[x.l])}}

// ---- the files, on this phone ----
const tkDb=()=>TK.db||(TK.db=new Promise((r,j)=>{const q=indexedDB.open('trip-tickets',1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onsuccess=()=>r(q.result);q.onerror=()=>{TK.db=null;j(q.error)}}));
async function tkIdb(mode,fn){const db=await tkDb();return new Promise((r,j)=>{const t=db.transaction('f',mode),q=fn(t.objectStore('f'));t.oncomplete=()=>r(q&&q.result);t.onerror=t.onabort=()=>j(t.error)})}
async function tkUrl(id){if(TK.url.has(id))return TK.url.get(id);const x=(T.tix||[]).find(x=>x.id===id),b=x&&TK.keys[x.l]&&await tkIdb('readonly',s=>s.get(id));if(!b)return '';
  const u=URL.createObjectURL(new Blob([await tkOpenSeal(id,TK.keys[x.l],b)],{type:(tkVal(x)||{}).t||'image/webp'}));TK.url.set(id,u);return u}
// files this phone lacks come down, files the server lacks go up from whichever phone has them (so one lost there comes back), and files of
// tickets taken out a day ago are let go on both sides. The server's list of ids is asked again after ten minutes, or when a file is missing here
async function tkSync(){if(TK.syn){TK.syn=2;return}TK.syn=1;let n=0;
  try{const have=TK.have=new Set(await tkIdb('readonly',s=>s.getAllKeys())),F=tkRecs('f'),U=SYNC_CFG.url+'/rest/v1/trip_files',old=[...have].filter(id=>(T.gone||{})[id]>0&&Date.now()-T.gone[id]>864e5);
    if(!TK.off&&SYNC.on&&navigator.onLine){const go=async(q,o)=>{const r=await fetch(U+q,{cache:'no-store',...o,headers:{...SYNC.h(),...(o||{}).headers}});if(r.status===404)TK.off=1;if(!r.ok)throw new Error(r.status);return r};
      if(!TK.srv||Date.now()-TK.srvAt>6e5||F.some(x=>!have.has(x.id)||!TK.srv.has(x.id))){TK.srv=new Set((await(await go('?select=id')).json()).map(x=>x.id));TK.srvAt=Date.now()}
      for(const x of F){if(!have.has(x.id)){if(!TK.srv.has(x.id))continue;const j=await(await go('?select=data&id=eq.'+encodeURIComponent(x.id))).json();
          if(j[0]){const b=b64u.dec(j[0].data);await tkIdb('readwrite',s=>s.put(b,x.id));have.add(x.id);n++}}
        else if(!TK.srv.has(x.id)&&!SYNC.readOnly()){const b=await tkIdb('readonly',s=>s.get(x.id));
          await go('?on_conflict=id',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify({id:x.id,trip:SYNC_CFG.trip,data:b64u.enc(b)})});TK.srv.add(x.id);n++}}
      if(!SYNC.readOnly())for(const id of old)if(TK.srv.has(id)){await go('?id=eq.'+encodeURIComponent(id),{method:'DELETE'});TK.srv.delete(id)}
      for(const id of old){await tkIdb('readwrite',s=>s.delete(id));have.delete(id)}}}
  catch(e){}
  const again=TK.syn===2;TK.syn=0;if(n&&!document.querySelector('dialog[open]'))syncRender();if(again)tkSync()}
// after the trip changed here or came from another phone (share.js, core.js)
function tkGot(){if(!(T.tix||[]).length)return;clearTimeout(TK.t);TK.t=setTimeout(async()=>{await tkRead();tkNote();if(tkRecs('f').length)tkSync()},60)}
async function tkStart(){await tkHash();tkGot();addEventListener('online',()=>tkGot());tkShared()}

// ---- a photo or a PDF becomes pictures small enough to send, sharp enough for a scanner ----
async function tkPic(src,w,h,name){const c=document.createElement('canvas');let b=null;
  for(const [px,q] of [[1800,.82],[1600,.7],[1400,.6],[1200,.5],[1000,.4]]){const k=Math.min(1,px/Math.max(w,h));c.width=Math.round(w*k);c.height=Math.round(h*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(src,0,0,c.width,c.height);
    b=await new Promise(r=>c.toBlob(r,'image/webp',q));if(!b||b.type!=='image/webp')b=await new Promise(r=>c.toBlob(r,'image/jpeg',q));if(b&&b.size<300e3)break}
  return b&&{n:name,t:b.type,b:new Uint8Array(await b.arrayBuffer()),url:URL.createObjectURL(b)}}
// a page of a PDF without its white margins, so the ticket fills the screen
function tkTrim(c){const k=Math.min(1,300/Math.max(c.width,c.height)),s=document.createElement('canvas');s.width=Math.max(1,Math.round(c.width*k));s.height=Math.max(1,Math.round(c.height*k));const g=s.getContext('2d');g.drawImage(c,0,0,s.width,s.height);const D=g.getImageData(0,0,s.width,s.height).data;
  let x0=s.width,x1=-1,y0=s.height,y1=-1;for(let y=0;y<s.height;y++)for(let x=0;x<s.width;x++){const i=(y*s.width+x)*4;if(D[i]+D[i+1]+D[i+2]<735){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
  if(x1<0)return c;const m=8;x0=Math.max(0,x0-m)/k;y0=Math.max(0,y0-m)/k;x1=Math.min(s.width,x1+1+m)/k;y1=Math.min(s.height,y1+1+m)/k;const o=document.createElement('canvas');o.width=Math.min(c.width,Math.round(x1-x0));o.height=Math.min(c.height,Math.round(y1-y0));o.getContext('2d').drawImage(c,x0,y0,o.width,o.height,0,0,o.width,o.height);return o}
// PDF reader (vendor/pdf.min.js, Mozilla), fetched the first time a PDF is added
let TKPDF=null;
const tkPdfLib=()=>TKPDF||(TKPDF=import(new URL('vendor/pdf.min.js',document.baseURI).href).then(m=>{m.GlobalWorkerOptions.workerSrc=new URL('vendor/pdf.worker.min.js',document.baseURI).href;return m}).catch(e=>{TKPDF=null;throw e}));
const TKPAGES=8;
async function tkFiles(files){const pics=[];let text='',bad=0;
  for(const f of files){const name=String(f.name||'Ticket').replace(/\.[a-z0-9]+$/i,'').slice(0,60);
    try{if(f.type==='application/pdf'||/\.pdf$/i.test(f.name||'')){const L=await tkPdfLib(),doc=await L.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}).promise;
        for(let p=1;p<=Math.min(doc.numPages,TKPAGES);p++){const pg=await doc.getPage(p),v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:Math.min(3,1800/Math.max(v0.width,v0.height))}),c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);
          await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;const t=tkTrim(c),x=await tkPic(t,t.width,t.height,name+(doc.numPages>1?' · '+p:''));if(x)pics.push(x);
          let y=null;for(const it of (await pg.getTextContent()).items){if(it.str===undefined)continue;const ny=it.transform&&Math.round(it.transform[5]);text+=(y!=null&&ny!==y&&!/\n$/.test(text)?'\n':'')+it.str+(it.hasEOL?'\n':'');y=ny}text+='\n'}
        if(doc.numPages>TKPAGES)toast('The first '+TKPAGES+' pages were kept');doc.destroy()}
      else if(/^image\//.test(f.type)){const b=await createImageBitmap(f),x=await tkPic(b,b.width,b.height,name);if(x)pics.push(x);else bad++}
      else if(/^text\/|\.(txt|eml|html?)$/i.test(f.type+f.name))text+=(await f.text()).replace(/<style[\s\S]*?<\/style>|<[^>]+>/g,' ')+'\n';
      else bad++}
    catch(e){console.warn('ticket file',e);bad++}}
  if(bad)toast(bad===1?'One file could not be opened: a photo or a PDF works':bad+' files could not be opened: photos and PDFs work');return {pics,text}}

// ---- reading a confirmation: the code, the seats, the dates, the total; and which booking of the trip it is for ----
const TKMON={jan:1,ene:1,feb:2,mar:3,apr:4,abr:4,may:5,jun:6,jul:7,aug:8,ago:8,sep:9,set:9,oct:10,nov:11,dec:12,dic:12};
// every date in the text that falls in the trip (a day either side), as day numbers of the trip; a date with no year is read in the trip's
function tkDates(s){const out=new Set(),y0=D0().getUTCFullYear(),n=tripDays(),add=(y,m,d)=>{y=+y||y0;if(y<100)y+=2000;const t=Date.UTC(y,m-1,d),k=Math.round((t-D0().getTime())/864e5)+1;if(m>=1&&m<=12&&d>=1&&d<=31&&k>=0&&k<=n+1){out.add(k);return true}return false};let m;
  const R=(rx,f)=>{while((m=rx.exec(s)))f(m)},M='(jan|ene|feb|mar|apr|abr|may|jun|jul|aug|ago|sept?|set|oct|nov|dec|dic)[a-záé]*\\.?';
  R(/\b(20\d\d)[-/.](\d{1,2})[-/.](\d{1,2})\b/g,m=>add(m[1],+m[2],+m[3]));R(/(?:(20\d\d)\s*年\s*)?(\d{1,2})\s*月\s*(\d{1,2})\s*日/g,m=>add(m[1],+m[2],+m[3]));
  R(/\b(\d{1,2})[/.](\d{1,2})[/.](20\d\d|\d\d)\b/g,m=>add(m[3],+m[2],+m[1])||add(m[3],+m[1],+m[2]));
  R(new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?[\\s-]*(?:de\\s+|of\\s+)?'+M+'(?:[\\s,-]*(?:de\\s+)?(20\\d\\d))?','gi'),m=>add(m[3],TKMON[m[2].slice(0,3).toLowerCase()],+m[1]));
  R(new RegExp('\\b'+M+'\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:[\\s,]+(20\\d\\d))?','gi'),m=>add(m[3],TKMON[m[1].slice(0,3).toLowerCase()],+m[2]));
  return [...out].sort((a,b)=>a-b)}
const TKWORD=/^(number|code|reference|confirmation|confirmed|reservation|booking|details|status|itinerary|ticket|please|online|manage|change|cancel|hotel|flight|total|guest|email|check|below|above|today|before|after|https?|details?|policy|c[oó]digo|n[uú]mero|reserva|confirmada|su|your|this|with|from|date|name)$/i;
function tkParse(txt){const s=String(txt||'').replace(/[\u00a0\u2000-\u200b\u3000]/g,' ').replace(/：/g,':').replace(/＃/g,'#'),out={code:'',seat:'',pin:'',nos:[],days:tkDates(s),amt:null,cur:''};let m;
  // the code: what stands after its label, on the same line or the next. An airline's six letters come before a shop's order number
  const LAB=[/(?:record\s+locator|airline\s+(?:booking\s+)?(?:reference|confirmation)(?:\s*(?:number|code|no\.?))?|\bpnr\b|localizador|航空公司预订号|booking\s+ref(?:erence)?(?:\s*(?:number|code|id|no\.?))?|c[oó]digo\s+de\s+(?:la\s+)?reserva|reservation\s+code|confirmation\s+code|c[oó]digo\s+de\s+confirmaci[oó]n)/gi,
    /(?:confirmation(?:\s*(?:number|no\.?|#|id))|reservation(?:\s*(?:number|no\.?|#|id))|booking(?:\s*(?:number|no\.?|#|id))|n[uú]mero\s+de\s+(?:reserva|confirmaci[oó]n)|(?:reserva|confirmaci[oó]n)\s*(?:n[.º°o]*|#)|予約番号|確認番号|取票号|预订号|确认号)/gi,
    /(?:order(?:\s*(?:number|no\.?|#|id))|voucher(?:\s*(?:number|no\.?|#|code))?|e-?ticket(?:\s*(?:number|no\.?|#))|ticket(?:\s*(?:number|no\.?|#))|n[uú]mero\s+de\s+(?:pedido|orden|billete|tiquete)|订单号|订单编号|注文番号)/gi];
  for(const rx of LAB){while(!out.code&&(m=rx.exec(s))){const r=s.slice(rx.lastIndex,rx.lastIndex+70).match(/^[\s:#.\-–(is]*?([A-Z0-9][A-Z0-9]*(?:[.\-][A-Z0-9]+)*)(?![a-z])/);const c=r&&r[1];
      if(c&&c.length>=5&&c.length<=24&&!TKWORD.test(c)&&(/\d/.test(c)||/^[A-Z]{6}$/.test(c)))out.code=c}if(out.code)break}
  const seats=[];const RS=/(?:seats?|asientos?|座位(?:号)?|席)\s*(?:no\.?|number|:|#)?\s*:?\s*((?:\d{1,2}[A-K]\b[\s,;/&y]*(?:and\s+)?)+)/gi;while((m=RS.exec(s)))for(const x of m[1].match(/\d{1,2}[A-K]\b/g)||[])if(!seats.includes(x))seats.push(x);
  const car=s.match(/(?:coach|carriage|car|coche|vag[oó]n)\s*(?:no\.?|:|#)?\s*(\d{1,2})\b|(\d{1,2})\s*(?:车|号车|号車)/i);
  const zh=[...s.matchAll(/(\d{1,2})\s*车\s*(\d{1,2}[A-F])\s*号?/g)].map(x=>x[2]);for(const x of zh)if(!seats.includes(x))seats.push(x);
  if(seats.length)out.seat=(car?'Car '+ +(car[1]||car[2])+' · ':'')+seats.join(', ');
  if((m=s.match(/\bpin(?:\s*code)?\s*(?:is|:|#)?\s*(\d{4,6})\b/i)))out.pin=m[1];
  // flight and train numbers: AV 254, G899
  for(const x of s.matchAll(/\b([A-Z]{2}|[A-Z]\d|\d[A-Z])\s?(\d{1,4})\b/g))out.nos.push(x[1]+x[2]);for(const x of s.matchAll(/\b([GDCZTK]\d{1,4})\b/g))out.nos.push(x[1]);out.nos=[...new Set(out.nos)];
  const CU={'¥':'','￥':'CNY','US$':'USD','$':'','€':'EUR','RMB':'CNY','COP$':'COP','COP $':'COP'},cu='(US\\$|COP ?\\$?|CNY|RMB|JPY|USD|EUR|￥|¥|\\$|€)',num='(\\d[\\d.,]*\\d|\\d)';
  const best=[...s.matchAll(new RegExp('(?:grand\\s+total|total(?:\\s+(?:price|amount|paid|cost|charge))?|amount\\s+(?:paid|due)|total\\s+a\\s+pagar|precio\\s+total|importe(?:\\s+total)?|合计|总价|总额|合計)[^\\d¥￥$€A-Z\\n]{0,24}\\n?\\s*(?:'+cu+'\\s*'+num+'|'+num+'\\s*'+cu+')','gi'))].pop();
  if(best){const c=(best[1]||best[4]||'').trim().toUpperCase(),v=parseAmt(best[2]||best[3]);out.cur=CU[c]!==undefined?CU[c]:c;out.amt=typeof v==='number'?v:null}
  return out}
// the bookings of the trip in order: every flight, train and stay in the plan, and the places that are booked or must be
function tkItems(){const must=new Set(bookTodos().map(t=>t.id.slice(5)));
  return T.items.filter(i=>i.kind!=='ride'&&!i.inbox&&inPlan(i)&&(/^(flight|train|stay)$/.test(i.kind)||/^(booked|paid)$/.test(i.status)||must.has(i.id)||tkOf(i.id)))
    .map(i=>({i,d:dayOfItem(i)||999,t:(toMin(i.t)??720)+(i.dayShift||0)*1440})).sort((a,b)=>a.d-b.d||a.t-b.t).map(x=>x.i)}
const tkWords=t=>new Set(String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/[^a-z0-9]+/).filter(w=>w.length>3&&!/^(hotel|hostel|station|store|branch|city|center|centre|road|street|the|with|from|train|flight|metro|tren|apartment)$/.test(w)));
function tkMatch(txt,P=tkParse(txt)){const low=' '+[...tkWords(txt)].join(' ')+' ',U=String(txt||'').toUpperCase();let best=null,bs=0;
  for(const i of tkItems()){const d=dayOfItem(i),mv=isMove(i);let n=0;const nos=mv?[...String((i.sub||'')+' '+(i.fnos||[]).join(' ')).matchAll(/\b([A-Z]{2}\s?\d{1,4}|[GDCZTK]\d{1,4})\b/g)].map(x=>x[1].replace(/\s/g,'')):[];
    if(nos.some(x=>P.nos.includes(x)))n+=8;
    if(mv){for(const c of [i.from,i.to])if(c&&i.kind==='flight'&&new RegExp('\\b'+c+'\\b').test(U))n+=2;const w=[...tkWords(String(i.title).replace(/→/g,' '))];if(w.length&&w.every(x=>low.includes(' '+x+' ')))n+=4}
    else{const w=[...tkWords(i.title)],hit=w.filter(x=>low.includes(' '+x+' ')).length;n+=w.length?Math.min(8,hit*2+(hit===w.length?3:0)):0;const c=cityById(i.city);if(c&&[...tkWords(c.name)].some(x=>low.includes(' '+x+' ')))n+=i.kind==='stay'?2:1;
      if(i.kind==='stay'&&/check.?in|night|noche|guest|room|habitaci/i.test(txt))n+=1;if(i.kind==='stay'&&/airbnb/i.test(i.link||'')&&/airbnb/i.test(txt))n+=3}
    if(d&&P.days.includes(d))n+=3;if(!mv&&P.nos.length&&/flight|vuelo|boarding/i.test(txt))n-=3;
    if(n>bs){bs=n;best=i}}
  return bs>=5?best:null}
// text long enough and with a code in it is a confirmation, not a quick note (quick add, paste and share use it)
const tkLooks=t=>String(t||'').length>60&&!!tkParse(t).code;

// ---- adding and changing a booking ----
const tkTi=i=>i.kind==='stay'?stayShort(i):i.title;
const tkSeatL=i=>i.kind==='stay'?'Room':'Seats';
async function tkBook(o={}){if(T.lock&&!tkMine()&&!await tkUnlock())return;const L=tkItems();if(o.i&&!L.includes(o.i))L.push(o.i);
  const st={i:o.i||null,pics:[],pic:!!o.i,txt:o.text||'',P:null},has=st.i&&tkOf(st.i.id)||{c:null,f:[]},gone=new Set(),c0=has.c||{};
  const opt=i=>{const d=dayOfItem(i);return `<option value="${i.id}"${st.i===i?' selected':''}>${esc(tkTi(i))}${d?' · '+esc(fmtDay(d,{weekday:'short',day:'numeric',month:'short'})):''}</option>`};
  const v=await dlg(`<label class="fd dlgi tktx"${o.i?' hidden':''}><span>The confirmation</span><textarea rows="4" placeholder="Paste the email or the message"></textarea></label>
    <div class="owwho"><label>${ic('ticket',14,2.2)}PDF or photo<input type="file" class="sro" accept="image/*,application/pdf" multiple></label>${o.i?`<button type="button" data-pt>${ic('note',14,2.2)}Paste the confirmation</button>`:''}</div>
    <div class="tkfl"${o.i?'':' hidden'}>
    <label class="fd dlgi"${o.i?' hidden':''}><span>For</span><select data-for>${st.i?'':'<option value="">Choose the booking</option>'}${L.map(opt).join('')}</select></label>
    <div class="tkph"></div>
    <label class="fd dlgi"><span>Booking code</span><input data-c autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" enterkeyhint="next"></label>
    <div class="frow"><label class="fd dlgi"><span data-sl>Seats</span><input data-s autocomplete="off" maxlength="60" enterkeyhint="next"></label><label class="fd dlgi"><span>PIN or note</span><input data-x autocomplete="off" maxlength="80" enterkeyhint="done"></label></div>
    <div class="owwho" data-tg></div><p class="tkw" aria-live="polite"></p></div>
    <div class="dlgb"><button type="button" class="sec" data-no>Cancel</button><button class="pri" data-ok>Save</button></div>`,
  {title:o.i?tkTi(o.i):'Add a booking',cls:'ask tkd',init(d,done){const q=s=>d.querySelector(s),ta=q('textarea'),C=q('[data-c]'),S=q('[data-s]'),X=q('[data-x]'),F=q('[data-for]'),ok=q('[data-ok]'),fl=q('.tkfl'),tg=q('[data-tg]'),w=q('.tkw'),ph=q('.tkph');
    C.value=c0.c||'';S.value=c0.s||'';X.value=c0.x||'';const on={bk:true,pr:null};
    const pics=()=>{ph.innerHTML=has.f.filter(f=>!gone.has(f.id)).map(f=>`<button type="button" data-rx="${f.id}" aria-label="Take out ${esc((f.v||{}).n||'the file')}"><img alt="" data-f="${f.id}">${ic('x',12,2.8)}</button>`).join('')+st.pics.map((p,k)=>`<button type="button" data-rn="${k}" aria-label="Take out ${esc(p.n)}"><img alt="" src="${p.url}">${ic('x',12,2.8)}</button>`).join('');
      ph.querySelectorAll('[data-f]').forEach(async m=>{const u=await tkUrl(m.dataset.f).catch(()=>'');if(u)m.src=u});
      ph.querySelectorAll('[data-rx]').forEach(b=>b.onclick=()=>{gone.add(b.dataset.rx);pics();see()});ph.querySelectorAll('[data-rn]').forEach(b=>b.onclick=()=>{st.pics.splice(+b.dataset.rn,1);pics();see()})};
    // what else the confirmation can settle: that it is booked, and its total when the trip says something else
    const tot=()=>{const P=st.P,i=st.i;if(!P||P.amt==null||!i)return null;const c=cityById(i.city),cur=P.cur||(i.cur&&i.cur!=='COP'?i.cur:c&&c.country==='Japan'?'JPY':c&&c.country==='China'?'CNY':'');if(!cur||!T.rates[cur]&&cur!=='COP')return null;
      const e=toCOP(P.amt,cur)/Math.max(1,sharers(i).length),now=eachCost(i);return now!=null&&Math.abs(e-now)<=Math.max(2,now*.01)?null:{amt:P.amt,cur}};
    const see=()=>{const i=st.i,t=tot(),bk=i&&!['booked','paid'].includes(i.status);q('[data-sl]').textContent=i?tkSeatL(i):'Seats';if(on.pr==null&&t)on.pr=!!(i&&!eachCost(i));
      tg.innerHTML=(bk?`<button type="button" data-k="bk" aria-pressed="${on.bk}">${ic('check',14,2.4)}Booked</button>`:'')+(t?`<button type="button" data-k="pr" aria-pressed="${!!on.pr}">${ic('wallet',14,2.2)}Price ${fmtN(t.amt)} ${t.cur} for all</button>`:'');
      tg.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{on[b.dataset.k]=!on[b.dataset.k];see()});
      const D=i&&dayOfItem(i),P=st.P;w.textContent=P&&D&&P.days.length&&!P.days.includes(D)?`It says ${fmtDay(P.days[0],{weekday:'long',day:'numeric',month:'long'})}. In the trip this is on ${fmtDay(D,{weekday:'long',day:'numeric',month:'long'})}.`:P&&!P.code&&!C.value&&ta.value.trim()?'No code found in that text: type it above.':'';
      const any=C.value.trim()||S.value.trim()||X.value.trim()||st.pics.length||has.f.length>gone.size;ok.disabled=!i||(!any&&!has.c&&!has.f.length)};
    const took=(txt)=>{fl.hidden=false;const P=st.P=tkParse(txt);if(!o.i){const m=tkMatch(txt,P);if(m){st.i=m;F.value=m.id}}if(P.code)C.value=P.code;if(P.seat)S.value=P.seat;if(P.pin)X.value='PIN '+P.pin;on.pr=null;see()};
    ta.value=st.txt;ta.addEventListener('input',()=>{if(ta.value.trim().length>4)took(ta.value);else see()});[C,S,X].forEach(f=>f.addEventListener('input',see));
    F.addEventListener('change',()=>{st.i=T.items.find(x=>x.id===F.value)||null;on.pr=null;see()});
    const pt=q('[data-pt]');if(pt)pt.onclick=()=>{q('.tktx').hidden=false;pt.remove();ta.focus()};
    const inp=q('[type=file]'),add=async files=>{const lb=inp.closest('label');lb.classList.add('busy');inp.disabled=true;const r=await tkFiles(files);lb.classList.remove('busy');inp.disabled=false;inp.value='';st.pics.push(...r.pics);fl.hidden=false;pics();if(r.text.trim())took(ta.value+'\n'+r.text);else see()};
    inp.addEventListener('change',()=>inp.files.length&&add([...inp.files]));d.addEventListener('paste',e=>{const f=[...((e.clipboardData||{}).files||[])];if(f.length){e.preventDefault();e.stopPropagation();add(f)}});
    if(o.files&&o.files.length)add(o.files);if(st.txt)took(st.txt);pics();see();
    q('[data-no]').onclick=()=>done(null);q('form').addEventListener('submit',e=>{e.preventDefault();if(!ok.disabled)done({c:C.value.trim(),s:S.value.trim(),x:X.value.trim(),bk:on.bk&&!!tg.querySelector('[data-k="bk"]'),pr:on.pr&&tot()})});
    requestAnimationFrame(()=>{(o.i?C:ta).focus()})}});
  if(!v||!st.i||!await tkKey())return;await tkStore(st.i,v,st.pics,gone)}
async function tkStore(i,v,pics,gone){const l=T.lock.id,key=tkMine(),id='c-'+i.id,had=tkOf(i.id),old=had&&had.c,rec=o=>({l,by:ME,at:Date.now(),i:i.id,...o});
  const say={};if(v.c)say.c=v.c;if(v.s)say.s=v.s;if(v.x)say.x=v.x;const some=Object.keys(say).length>0,e=some?b64u.enc(await tkSeal(id,key,tkEnc(JSON.stringify(say)))):'';
  const F=[];for(const p of pics){const fid='f'+b64u.enc(crypto.getRandomValues(new Uint8Array(12))).replace(/[-_]/g,'x').toLowerCase(),meta={n:p.n,t:p.t};
    try{const b=await tkSeal(fid,key,p.b);await tkIdb('readwrite',s=>s.put(b,fid));TK.have.add(fid);TK.url.set(fid,p.url)}catch(e){toast('This phone has no room for the ticket');continue}
    const me=b64u.enc(await tkSeal(fid,key,tkEnc(JSON.stringify(meta))));F.push(rec({id:fid,k:'f',e:me}));TK.read.set(fid,{e:me,v:meta})}
  if(F.length&&navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  if(some)TK.read.set(id,{e,v:say});
  change(()=>{T.tix=(T.tix||[]).filter(x=>!(gone&&gone.has(x.id))&&(some||x.id!==id));const c=T.tix.find(x=>x.id===id);if(some){if(!c)T.tix.push(rec({id,k:'c',e}));else if(JSON.stringify(old)!==JSON.stringify(say))Object.assign(c,{e,l,by:ME})}T.tix.push(...F);
    if(v.bk)i.status='booked';if(v.pr){i.price=v.pr.amt;i.cur=v.pr.cur;i.per='total'}},{text:(had?'changed':'added')+' the booking of '+tkTi(i),ref:i.id});
  toast(had?'Booking saved':'Booking added',true);tkSync()}

// ---- one ticket on the whole screen: the code large enough to read out, the files as they are ----
const tkCol=i=>i.kind==='flight'?'var(--link)':i.kind==='train'?'var(--accent-ink)':(KIND[i.kind]||KIND.other).v;
// a booking as the app's ticket: a flight or a train from place to place, a stay from night to night, a place on its day
function tkCardOf(i,o={}){const d=dayOfItem(i),B=tkOf(i.id),fd=(n,f)=>n?fmtDay(n,f):'',DM={day:'numeric',month:'short'},c=B&&B.c||{},K=KIND[i.kind]||KIND.other;let r;
  if(isMove(i)){const a=tdEnd(i),b=tdEnd(i,1),fl=i.kind==='flight',ar=typeof mvArr==='function'&&mvArr(i);
    r={fromName:a?(fl?a.city:a.name):'',fromCode:i.from||'',fromTime:i.t,toName:b?(fl?b.city:b.name):'',toCode:i.to||'',toTime:ar?toHHMM(((ar.e%1440)+1440)%1440)+(ar.e>=1440?`<sup>+${Math.floor(ar.e/1440)}</sup>`:''):'',midTop:fd(d,{weekday:'short',...DM}),icon:K.icon,dur:esc((i.fnos||[]).filter(Boolean).join(' · ')||(/^[A-Z]{1,2}\s?\d/.test(i.sub||'')?i.sub.split(' · ')[0]:i.dur?durTxt(i.dur):''))}}
  else if(i.kind==='stay'){const ct=cityById(i.city),n=ct?Math.max(1,hotelNights(ct)):1;r={fromName:'Check in',fromCode:fd(d,DM),fromTime:fd(d,{weekday:'long'}),toName:'Check out',toCode:d?fd(d+n,DM):'',toTime:d?fd(d+n,{weekday:'long'}):'',midTop:'',icon:'bed',dur:n+' night'+(n===1?'':'s')}}
  else r={fromName:'Day',fromCode:fd(d,DM),fromTime:fd(d,{weekday:'long'}),toName:'Time',toCode:i.t||'Any',toTime:i.dur&&i.t?'until '+toHHMM((toMin(i.t)+i.dur)%1440):' ',midTop:'',icon:K.icon,dur:''};
  const nf=B?B.f.length:0,st=!B?'':B.locked&&!B.c?`${ic('lock',14,2.2)}Locked`:c.c?`<b class="tkcd">${esc(c.c)}</b>`:nf?`${ic('ticket',14,2.2)}${nf} file${nf===1?'':'s'}`:esc(c.s||c.x||'');
  return tkCard({on:true,attrs:o.attrs||'',...r,extra:isMove(i)?'':`<b class="tknm">${esc(tkTi(i))}</b>`,status:st,plain:1,price:c.c&&c.s&&!o.big?`<span class="tkse">${esc(c.s)}</span>`:''})}
async function tkShow(id){const i=T.items.find(x=>x.id===id);if(!i)return;const B=tkOf(id);if(!B)return tkBook({i});if(B.locked&&!B.c&&!B.f.some(f=>f.v)){if(!await tkUnlock())return;return tkShow(id)}
  const c=B.c||{},len=String(c.c||'').length,cc=cityById(i.city),drv=cc&&/^(China|Japan)$/.test(cc.country)&&i.lat!=null&&!isMove(i);let wl=null;
  const lock=async()=>{try{if(document.visibilityState==='visible')wl=await navigator.wakeLock.request('screen')}catch(e){}};
  const v=await dlg(`<button type="button" class="ib tkx" data-no aria-label="Close">${ic('x',18,2.2)}</button><div class="tklist" style="--tk:${tkCol(i)}">${tkCardOf(i,{big:1}).replace(/<div class="tkf">[\s\S]*$/,'</div>')}</div>
    ${c.c?`<button type="button" class="tkbig${len>16?' s':len>9?' m':''}" data-cp aria-label="Booking code ${esc(c.c.split('').join(' '))}. Copy"><small>Booking code</small><b>${esc(c.c)}</b>${ic('copy',18,2)}</button>`:''}
    ${c.s||c.x?`<div class="dstats tkst">${c.s?`<div><b>${esc(c.s)}</b><small>${tkSeatL(i)}</small></div>`:''}${c.x?`<div><b>${esc(c.x.replace(/^PIN /,''))}</b><small>${/^PIN /.test(c.x)?'PIN':'Note'}</small></div>`:''}</div>`:''}
    <div class="tkpg">${B.f.map(f=>`<figure data-pf="${f.id}"><button type="button" aria-label="${esc((f.v||{}).n||'Ticket')}: larger"><img alt="${esc((f.v||{}).n||'Ticket')}"></button><figcaption>${esc((f.v||{}).n||'')}</figcaption></figure>`).join('')}</div>
    <div class="dlgb"><button type="button" class="sec" data-ed>${ic('pen',14,2.2)} Edit</button>${drv?`<button type="button" class="sec" data-dr>${ic('taxi',14,2.2)} Driver</button>`:''}${i.link&&/^https?:/.test(i.link)?`<a class="sec" href="${esc(i.link)}" target="_blank" rel="noopener">${ic('link',14,2.2)} ${esc(hostOf(i.link)||'Link')}</a>`:''}</div>`,
  {title:tkTi(i),cls:'ask tkv',init(d,done){lock();d.querySelector('[data-no]').onclick=()=>done(null);d.querySelector('[data-ed]').onclick=()=>done('ed');const dr=d.querySelector('[data-dr]');if(dr)dr.onclick=()=>done('dr');
    const cp=d.querySelector('[data-cp]');if(cp)cp.onclick=async()=>{try{await navigator.clipboard.writeText(c.c);cp.classList.add('ok');cp.querySelector('small').textContent='Copied';setTimeout(()=>{cp.classList.remove('ok');cp.querySelector('small').textContent='Booking code'},1600)}catch(e){}};
    d.querySelectorAll('[data-pf]').forEach(async g=>{const u=await tkUrl(g.dataset.pf).catch(()=>''),im=g.querySelector('img'),b=g.querySelector('button');if(u){im.src=u;b.onclick=()=>g.classList.toggle('z')}
      else{const f=B.f.find(f=>f.id===g.dataset.pf);g.classList.add('no');b.disabled=true;im.remove();b.innerHTML=ic('ticket',22,1.8);g.querySelector('figcaption').textContent=f.v?`Only on ${f.by===ME?'the phone it was added on':esc(pname(f.by))+'’s phone'} so far`:'Locked'}})}});
  if(wl)wl.release().catch(()=>{});if(v==='ed')tkBook({i});if(v==='dr')openDriver(id)}
// the ticket's code as a small button on a stop, a card or an editor; what has none offers to add it where a booking is expected
function tkChip(i,add){const B=tkOf(i.id);if(!B)return add?`<button class="chip tkc" data-act="tkadd" data-id="${i.id}">${ic('ticket',13,2.2)}Add the booking</button>`:'';
  return `<button class="chip tkc on" data-act="tkshow" data-id="${i.id}" aria-label="Show the ticket of ${esc(tkTi(i))}">${ic(B.locked&&!B.c?'lock':'ticket',13,2.2)}${B.c&&B.c.c?esc(B.c.c):B.locked?'Locked':'Ticket'}</button>`}

const tkEd=f=>{const i=f.replace&&T.items.find(x=>x.id===[].concat(f.replace)[0]);return i?`<div>${tkChip(i,1)}</div>`:''};

// ---- the panel: every booking of the trip, the ones with a ticket first ----
const TKF=[['all','All'],['flight','Flights'],['train','Trains'],['stay','Stays'],['other','Places']];
PANELS.tix=()=>{const all=tkItems(),kind=i=>/^(flight|train|stay)$/.test(i.kind)?i.kind:'other',f=UI.form.k||'all',L=all.filter(i=>f==='all'||kind(i)===f),t=todayDay(),past=i=>t.live&&(dayOfItem(i)||999)<t.d&&!(i.kind==='stay'&&dayOfItem(i)+hotelNights(cityById(i.city))>=t.d);
  const got=L.filter(i=>tkOf(i.id)),now=got.filter(i=>!past(i)),used=got.filter(past),none=L.filter(i=>!tkOf(i.id)&&!past(i)),locked=T.lock&&!tkMine()&&got.length,need=T.lock&&tkMine()&&got.length?tkNeed():[];
  const card=i=>`<div class="tklist" style="--tk:${tkCol(i)}">${tkCardOf(i,{attrs:`data-act="tkshow" data-id="${i.id}"`})}</div>`;
  const row=i=>{const d=dayOfItem(i),K=KIND[i.kind]||KIND.other;return `<button class="tkno" data-act="tkadd" data-id="${i.id}"><span class="mi" style="background:${K.v}">${ic(K.icon,16)}</span><span><b>${esc(tkTi(i))}</b><small>${esc([d?fmtDay(d,{weekday:'short',day:'numeric',month:'short'}):'',i.t&&i.kind!=='stay'?i.t:'',/^(booked|paid)$/.test(i.status)?STATUS[i.status][0]:''].filter(Boolean).join(' · '))}</small></span>${ic('plus',16,2.4)}</button>`};
  const fl=TKF.map(([k,n])=>[k,n,k==='all'?all.length:all.filter(i=>kind(i)===k).length]).filter(x=>x[2]);
  return phd('ticket','','var(--ink)','Tickets',`${all.filter(i=>tkOf(i.id)).length} of ${all.length} bookings here`)+`<div class="pbody tkp1">
  ${locked?`<button class="tkkey" data-act="tkunlock">${ic('lock',18,2)}<span><b>Locked on this ${PH()?'phone':'computer'}</b><small>Paste the link with the key</small></span>${ic('chevr',16,2.2)}</button>`:''}
  ${need.length?`<button class="tkkey" data-act="tksend">${ic('key',18,2)}<span><b>Send the key to ${esc(tkNames(need))}</b><small>Without it they cannot open these</small></span>${ic('chevr',16,2.2)}</button>`:''}
  <div class="shfl" role="group" aria-label="Show">${fl.map(([k,n,c])=>`<button class="chip${f===k?' on':''}" data-act="tkk" data-k="${k}" aria-pressed="${f===k}">${n}<em>${c}</em></button>`).join('')}</div>
  ${now.map(card).join('')}
  ${none.length?`<div class="sl">Still to add</div><div class="tknos">${none.map(row).join('')}</div>`:''}
  ${used.length?`<button class="lnk quiet" data-act="tkused" aria-expanded="${!!UI.form.u}">${UI.form.u?'Hide the used ones':used.length+' used'}</button>${UI.form.u?used.map(card).join(''):''}`:''}
  ${T.lock&&tkMine()&&got.length&&!need.length?`<button class="lnk quiet" data-act="tksend">Open these on another device</button>`:''}
  </div><div class="pfoot"><button class="pri tkadd1" data-act="tkadd">${ic('plus',15,2.4)} Add a booking</button></div>`};
Object.assign(ACT,{tix:()=>openPanel('tix'),tkk:t=>{UI.form.k=t.dataset.k;render()},tkused:()=>{UI.form.u=!UI.form.u;render()},tksend:()=>tkSend(),tkunlock:()=>tkUnlock(),
  tkadd:t=>tkBook({i:t.dataset.id&&T.items.find(x=>x.id===t.dataset.id)}),tkshow:(t,e)=>{if(e)e.stopPropagation();tkShow(t.dataset.id)}});
// ---- a PDF or a photo shared to the app from another one: the service worker leaves it in a cache and opens the page with ?shared ----
async function tkShared(){if(!new URLSearchParams(location.search).has('shared')||!window.caches)return;history.replaceState(null,'',location.pathname+location.hash);
  try{const c=await caches.open('shared'),F=[];for(const k of await c.keys()){const r=await c.match(k),b=await r.blob();F.push(new File([b],decodeURIComponent(r.headers.get('X-Name')||'Ticket'),{type:b.type}));await c.delete(k)}if(F.length)tkBook({files:F})}catch(e){}}
