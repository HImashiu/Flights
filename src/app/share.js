// ---------- sharing without a server: a link with the plan inside, or a file ----------
const b64u={enc:b=>{let s='';const a=new Uint8Array(b);for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},
  dec:s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');const b=atob(s);return Uint8Array.from(b,c=>c.charCodeAt(0))}};
async function pack(obj){const txt=new TextEncoder().encode(JSON.stringify(obj));
  if(!window.CompressionStream)return 'j'+b64u.enc(txt);const cs=new Blob([txt]).stream().pipeThrough(new CompressionStream('deflate-raw'));return 'z'+b64u.enc(await new Response(cs).arrayBuffer())}
async function unpack(s){const b=b64u.dec(s.slice(1));if(s[0]==='j')return JSON.parse(new TextDecoder().decode(b));
  const ds=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return JSON.parse(await new Response(ds).text())}
// photos stored inside the trip are too big for a link: links keep photo addresses (https) only
function lean(t){const c=JSON.parse(JSON.stringify(t));const keep=a=>(a||[]).filter(p=>!/^data:/.test(p));c.items.forEach(i=>i.photos=keep(i.photos));c.activity=c.activity.slice(0,40);return c}
// a link has no room for the receipts either (they are small and do go to the other phones)
function leaner(t){const c=lean(t);(c.exp||[]).forEach(e=>{delete e.rc});return c}
// an expense's comments and its history are added to by everyone: both copies' lines are kept, whichever copy won
function expJoin(a,b){const m=new Map();for(const x of [...(a||[]),...(b||[])]){const k=x.at+'|'+x.by,o=m.get(k);if(!o||x.x)m.set(k,x)}return [...m.values()].sort((x,y)=>x.at-y.at)}
function expMerge(m,x,win){const cm=expJoin(m.cm,x.cm),log=expJoin(m.log,x.log);if(win){for(const k in m)if(!(k in x)&&k!=='rc')delete m[k];Object.assign(m,x)}if(cm.length)m.cm=cm;if(log.length)m.log=log.slice(-40)}
// merge another copy of the trip into this one: nothing is lost, the newer copy wins where both changed
function mergeTrip(o){if(!o||o.v!==2||!Array.isArray(o.items)){toast('That is not a trip from this planner');return}
  const newer=(o.updated||0)>(T.updated||0);const byId=new Map(T.items.map(i=>[i.id,i]));let add=0,upd=0;
  change(()=>{for(const i of o.items){const m=byId.get(i.id);if(!m){T.items.push(i);add++}else if(winsU(i,m,newer)&&JSON.stringify(m)!==JSON.stringify({...i,photos:m.photos})){const ph=[...new Set([...(m.photos||[]),...(i.photos||[])])];Object.assign(m,i,{photos:ph});upd++}}
    for(const k of ['name','start','budget','cities','choice','food','stayRate','rates','fxManual','people'])if(o[k]!==undefined&&winsK(o,k,newer))T[k]=o[k]
    const tid=new Set(T.todos.map(t=>t.id));for(const t of o.todos||[]){if(!tid.has(t.id))T.todos.push(t);else{const m=T.todos.find(x=>x.id===t.id);m.done={...m.done,...t.done}}}
    const seen=new Set(T.activity.map(a=>a.at+a.by+a.text));T.activity=[...T.activity,...(o.activity||[]).filter(a=>!seen.has(a.at+a.by+a.text))].sort((a,b)=>b.at-a.at).slice(0,200);
    const cid=new Set((T.chat||[]).map(c=>c.at+c.by));T.chat=[...(T.chat||[]),...(o.chat||[]).filter(c=>!cid.has(c.at+c.by))].sort((a,b)=>a.at-b.at);
    const did=new Set(T.drawings.map(d=>d.id));(o.drawings||[]).forEach(d=>{if(!did.has(d.id))T.drawings.push(d)});
    T.exp=T.exp||[];const eid=new Map(T.exp.map(e=>[e.id,e]));for(const e of o.exp||[]){const m=eid.get(e.id);if(m)expMerge(m,e,winsU(e,m,newer));else T.exp.push(e)}if(o.split&&winsK(o,'split',newer))T.split=o.split;
    T.tix=T.tix||[];const xid=new Map(T.tix.map(x=>[x.id,x]));for(const x of o.tix||[]){const m=xid.get(x.id);if(!m)T.tix.push(x);else if(winsU(x,m,newer))Object.assign(m,x)}if(o.lock&&(!T.lock||winsK(o,'lock',newer)))T.lock=o.lock;
    const nid=new Set(T.notes.map(d=>d.id));(o.notes||[]).forEach(d=>{if(!nid.has(d.id))T.notes.push(d)});
  },{text:'merged a shared copy of the trip'});
  toast(`Merged: ${add} new, ${upd} updated`+(newer?'':' · your copy was newer, so your edits were kept'),true)}
async function readShareHash(){const m=location.hash.match(/#trip=([^&]+)/);if(!m)return;
  try{const o=await unpack(m[1]);history.replaceState(null,'',location.pathname+location.search);
    const fresh=!localStorage.getItem(LS);if(fresh){T=o;stampReset();save();render();setTimeout(mergeTickets,0);fitTrip();toast('Opened the shared trip')}
    else if(await sure({title:'Merge the shared copy?',text:'This link holds someone’s copy of the trip. Merging keeps both: where the two differ, the later edit wins.',ok:'Merge',no:'Keep mine'}))mergeTrip(o)}
  catch(e){toast('That trip link is broken or cut short')}}
Object.assign(ACT,{
  sharelink:async()=>{const s=await pack(leaner(T));const url=location.origin+location.pathname+'#trip='+s;
    try{await navigator.clipboard.writeText(url);toast('Link copied · '+Math.round(url.length/1024)+' KB · photos you uploaded go only in the file')}catch(e){copyBox('Copy this link',url)}},
  export:()=>{const b=new Blob([JSON.stringify(T)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);
    a.download=(T.name||'trip').replace(/[^\w]+/g,'-').toLowerCase()+'-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast('Saved the trip file')}});
// ---------- live sync between phones (Supabase, one row holds the whole trip) ----------
// The URL and the publishable key are meant to be public; the table only accepts this one trip's row.
const SYNC_CFG={url:'https://cuiutfjnqqoczwhvteyk.supabase.co',key:'sb_publishable_sXtM74efTN8sngd4yobzew_BKWldTt1',trip:'china-japan-2027'};
// Deletions are remembered in T.gone: id -> time (positive = deleted, negative = brought back), so they reach every phone.
// rpits: the stops planned in a route plan's cities, kept apart from items until the plan is on the trip
const SYNC_LISTS=['items','todos','drawings','notes','rpits','exp','tix'];
function syncIds(t){const s=new Set();SYNC_LISTS.forEach(k=>(t[k]||[]).forEach(x=>x&&x.id&&s.add(x.id)));Object.keys(t.routes||{}).forEach(id=>s.add(id));return s}
// One route plan from two people: each piece (its name, the order of its cities, each city) from whoever changed it last.
// A city one of them took out stays out unless the other changed it later. Pieces never stamped follow the copy saved last.
function rpMerge(m,x,newer){const fm=m.fu||{},fx=x.fu||{},whole=winsU(x,m,newer),pick=k=>{const a=fx[k]||0,b=fm[k]||0;return (a||b)?a>b:whole};
  const out={},fu={},st=k=>{const v=Math.max(fx[k]||0,fm[k]||0);if(v)fu[k]=v};
  for(const k of new Set([...Object.keys(m),...Object.keys(x)]))if(k!=='u'&&k!=='fu'&&k!=='cs'){const t=pick(k)?x:m;if(t[k]!==undefined)out[k]=t[k];st(k)}
  const cm=new Map((m.cs||[]).map(c=>[c.n,c])),cx=new Map((x.cs||[]).map(c=>[c.n,c])),keep=new Map();
  for(const n of new Set([...cm.keys(),...cx.keys()])){const t=pick('@'+n)?cx:cm;if(t.has(n))keep.set(n,t.get(n));st('@'+n)}
  const cs=[];for(const c of (pick('order')?x:m).cs||[])if(keep.has(c.n)){cs.push(keep.get(c.n));keep.delete(c.n)}for(const c of keep.values())cs.push(c);st('order');
  out.cs=cs;if(Object.keys(fu).length)out.fu=fu;const u=Math.max(m.u||0,x.u||0);if(u)out.u=u;return out}
function trackGone(){if(!SYNC.prev){SYNC.prev=syncIds(T);return}const now=syncIds(T);T.gone=T.gone||{};const t=Date.now();
  SYNC.prev.forEach(id=>{if(!now.has(id))T.gone[id]=t});now.forEach(id=>{if(T.gone[id]>0)T.gone[id]=-t});SYNC.prev=now}
function syncSig(k,x){return k==='items'?[x.kind,x.title,x.city,x.dOff,x.t].join('|'):k==='todos'?[x.g,x.title].join('|'):null}
// which copy of one thing wins: its own edit time when both have one, else the copy of the trip saved last
// true when this copy holds an edit the server's copy lacks: a newer edit time, or a thing the server never had and nobody
// deleted. A phone that finds this after a pull sends its copy again, so an edit overwritten by an older copy comes back.
function newerHere(o){if(!o||!Array.isArray(o.items))return false;const g=o.gone||{};
  for(const k of SYNC_LISTS){const by=new Map((o[k]||[]).filter(x=>x&&x.id).map(x=>[x.id,x]));
    for(const x of T[k]||[]){if(!x||!x.id)continue;const m=by.get(x.id);if(m?(x.u||0)>(m.u||0):!(g[x.id]>0))return true}}
  for(const k of STAMP_KEYS)if(((T.fu||{})[k]||0)>((o.fu||{})[k]||0))return true;
  for(const [id,v] of Object.entries(T.skip||{}))if(Math.abs(v)>Math.abs((o.skip||{})[id]||0))return true;return false}
const winsU=(x,m,newer)=>(x.u||m.u)?(x.u||0)>(m.u||0):newer;
const winsK=(o,k,newer)=>{const a=(o.fu||{})[k],b=(T.fu||{})[k];return (a||b)?(a||0)>(b||0):newer};
function syncMerge(o){if(!o||o.v!==2||!Array.isArray(o.items))return false;
  // a phone that has only the sample trip takes the shared copy as it is
  if(T.seed){const ph=new Map(T.items.filter(i=>i.photos&&i.photos.length).map(i=>[syncSig('items',i),i.photos]));T=JSON.parse(JSON.stringify(o));delete T.seed;
    T.items.forEach(i=>{const p=ph.get(syncSig('items',i));if(p)i.photos=[...new Set([...(i.photos||[]),...p])]});SYNC.prev=syncIds(T);stampReset();try{localStorage.setItem(LS,JSON.stringify(T))}catch(e){}return false}
  const newer=(o.updated||0)>(T.updated||0);
  const gone={...(o.gone||{})};for(const [id,v] of Object.entries(T.gone||{}))if(!(id in gone)||Math.abs(v)>Math.abs(gone[id]))gone[id]=v;T.gone=gone;
  const dead=id=>gone[id]>0;
  // places skipped (a time) or taken back (minus the time), id by id: the later of the two phones wins
  {const s={...(o.skip||{})};for(const [id,v] of Object.entries(T.skip||{}))if(!(id in s)||Math.abs(v)>Math.abs(s[id]))s[id]=v;if(Object.keys(s).length)T.skip=s}
  for(const k of SYNC_LISTS){const mine=T[k]||[],by=new Map(mine.map(x=>[x.id,x]));
    // twins: the same thing typed on two phones before either had synced (only older, unstamped copies)
    const rid=new Set((o[k]||[]).map(x=>x&&x.id));const sigs=new Map(mine.filter(x=>!x.u&&!rid.has(x.id)&&syncSig(k,x)).map(x=>[syncSig(k,x),x]));
    for(const x of o[k]||[]){if(!x||!x.id)continue;const m=by.get(x.id);
      if(!m){const twin=!x.u&&syncSig(k,x)&&sigs.get(syncSig(k,x));if(twin){if(newer){const ph=twin.photos;Object.assign(twin,x);if(ph)twin.photos=[...new Set([...ph,...(x.photos||[])])]}else twin.id=x.id;sigs.delete(syncSig(k,x));continue}mine.push(x);continue}
      const win=winsU(x,m,newer);
      if(k==='items'){if(win){const ph=[...new Set([...(m.photos||[]),...(x.photos||[])])];Object.assign(m,x,{photos:ph})}}
      else if(k==='exp')expMerge(m,x,win);
      else if(k==='todos'){const d=win?{...m.done,...x.done}:{...x.done,...m.done};if(win)Object.assign(m,x);m.done=d}
      else if(win)Object.assign(m,x)}
    T[k]=mine.filter(x=>!dead(x.id))}
  // route plans: plan by plan. A plan only one side has and nobody stamped yet (saved before plans were merged one by one)
  // keeps the old rule: the copy whose plans changed last decides whether it is still there.
  {const mine=Object.assign({},T.routes||{}),theirs=o.routes||{},oldW=winsK(o,'routes',newer);
    for(const [id,x] of Object.entries(theirs)){if(!x)continue;const m=mine[id];if(m)mine[id]=rpMerge(m,x,newer);else if(x.u||oldW)mine[id]=x}
    for(const id of Object.keys(mine))if(dead(id)||(!theirs[id]&&!mine[id].u&&oldW&&o.routes))delete mine[id];
    if(T.routes||Object.keys(mine).length)T.routes=mine}
  T.fu=T.fu||{};
  for(const k of STAMP_KEYS)if(o[k]!==undefined&&winsK(o,k,newer)){T[k]=o[k];if(o.fu&&o.fu[k])T.fu[k]=o.fu[k]}
  const seen=new Set(T.activity.map(a=>a.at+a.by+a.text));T.activity=[...T.activity,...(o.activity||[]).filter(a=>!seen.has(a.at+a.by+a.text))].sort((a,b)=>b.at-a.at).slice(0,200);
  const cid=new Set((T.chat||[]).map(c=>c.at+c.by));T.chat=[...(T.chat||[]),...(o.chat||[]).filter(c=>!cid.has(c.at+c.by))].sort((a,b)=>a.at-b.at);
  if(!winsK(o,'payments',newer)){const pid=new Set((T.payments||[]).map(m=>m.at));(o.payments||[]).forEach(m=>{if(!pid.has(m.at))(T.payments=T.payments||[]).push(m)})}
  T.updated=Math.max(T.updated||0,o.updated||0);SYNC.prev=syncIds(T);stampReset();
  try{localStorage.setItem(LS,JSON.stringify(T))}catch(e){}
  const strip=t=>{const c=lean(t);delete c.updated;return JSON.stringify(c)};return strip(T)!==strip(o)}
// ---------- "the trip changed": a nudge over Supabase Realtime (broadcast), so other phones pull at once ----------
// Nothing about the trip travels this way, only the nudge; the trip itself still comes from the table.
const RT={ws:null,ref:0,hb:null,joined:false,back:1000,topic:'realtime:trip-'+SYNC_CFG.trip,
  start(){if(!('WebSocket' in window)||RT.ws)return;let ws;
    try{ws=new WebSocket(SYNC_CFG.url.replace(/^http/,'ws')+'/realtime/v1/websocket?apikey='+encodeURIComponent(SYNC_CFG.key)+'&vsn=1.0.0')}catch(e){return}
    RT.ws=ws;
    ws.onopen=()=>{RT.back=1000;RT.send(RT.topic,'phx_join',{config:{broadcast:{self:false,ack:false},presence:{key:''},private:false}});
      clearInterval(RT.hb);RT.hb=setInterval(()=>RT.send('phoenix','heartbeat',{}),25000)};
    ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(_){return}if(m.topic!==RT.topic)return;
      if(m.event==='phx_reply'&&m.payload&&m.payload.status==='ok'){RT.joined=true;if(typeof hereSend==='function')setTimeout(hereSend,500)}
      else if(m.event==='broadcast'&&m.payload&&m.payload.event==='changed'){clearTimeout(RT.pt);RT.pt=setTimeout(()=>SYNC.pull(),150)}
      else if(m.event==='broadcast'&&m.payload&&m.payload.event==='here'&&typeof hereGot==='function')hereGot(m.payload.payload)};
    ws.onclose=()=>{clearInterval(RT.hb);RT.ws=null;RT.joined=false;setTimeout(()=>RT.start(),RT.back);RT.back=Math.min(RT.back*2,30000)}},
  send(topic,event,payload){const ws=RT.ws;if(ws&&ws.readyState===1)ws.send(JSON.stringify({topic,event,payload,ref:String(++RT.ref)}))},
  nudge(){RT.send(RT.topic,'broadcast',{type:'broadcast',event:'changed',payload:{at:Date.now()}})}};
// someone else's change arrives while you type (a route plan's name, a city search): the page redraws once you leave the field
function syncRender(){const a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&a.closest&&a.closest('#itin,#side,#ecard,#split')){
    if(!SYNC.later){SYNC.later=1;a.addEventListener('blur',()=>{SYNC.later=0;setTimeout(render,0)},{once:true})}return}render()}
const SYNC={on:false,timer:null,stamp:'',busy:false,ok:null,
  async start(){if(!SYNC_CFG.url||!SYNC_CFG.key)return;SYNC.on=true;SYNC.prev=syncIds(T);
    const ahead=await SYNC.pull();if(ahead)SYNC.flush(true);
    RT.start();
    setInterval(()=>{if(!document.hidden&&(!RT.joined||Date.now()-(SYNC.at||0)>60000))SYNC.pull()},15000);addEventListener('online',()=>SYNC.flush());
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)SYNC.pull()})},
  h(){return {apikey:SYNC_CFG.key,'Content-Type':'application/json'}},
  async row(what){const r=await fetch(`${SYNC_CFG.url}/rest/v1/trips?id=eq.${SYNC_CFG.trip}&select=${what}`,{headers:SYNC.h(),cache:'no-store'});if(!r.ok)throw new Error(r.status);return r.json()},
  // returns true when this phone has something the server lacks. Most of the time nothing changed, so after the first read it asks only
  // when the trip was last saved (a few bytes) and fetches the trip itself (hundreds of KB) when that moved
  async pull(){if(!navigator.onLine)return false;SYNC.at=Date.now();try{
      if(SYNC.stamp){const s=await SYNC.row('updated_at');SYNC.ok=true;if(s[0]&&s[0].updated_at===SYNC.stamp)return false}
      const j=await SYNC.row('data,updated_at');SYNC.ok=true;if(!j[0])return true;if(j[0].updated_at===SYNC.stamp)return false;
      SYNC.stamp=j[0].updated_at;const before=JSON.stringify(T);const ahead=syncMerge(j[0].data);if(!SYNC.busy&&!T.seed&&newerHere(j[0].data))SYNC.push();if(typeof mergeTickets==='function')setTimeout(mergeTickets,0);if(typeof tkGot==='function')tkGot();if(JSON.stringify(T)!==before&&typeof render==='function')syncRender();return ahead}
    catch(e){SYNC.ok=false;return false}},
  // the shared copy as it is on the server, in place of this device's own; nothing is sent. Photos uploaded here stay (they are only here)
  async fresh(){try{const r=await fetch(`${SYNC_CFG.url}/rest/v1/trips?id=eq.${SYNC_CFG.trip}&select=data,updated_at`,{headers:SYNC.h(),cache:'no-store'});if(!r.ok)return false;const j=await r.json(),o=j[0]&&j[0].data;
      if(!o||o.v!==2||!Array.isArray(o.items))return false;clearTimeout(SYNC.timer);const up=new Map(T.items.map(i=>[i.id,(i.photos||[]).filter(p=>/^data:/.test(p))]));
      T=o;T.items.forEach(i=>{const p=up.get(i.id);if(p&&p.length)i.photos=[...new Set([...(i.photos||[]),...p])]});SYNC.stamp=j[0].updated_at;SYNC.prev=syncIds(T);SYNC.ok=true;UNDO.length=0;stampReset();
      try{localStorage.setItem(LS,JSON.stringify(T))}catch(e){}return true}catch(e){return false}},
  push(){if(!SYNC.on)return;trackGone();clearTimeout(SYNC.timer);SYNC.timer=setTimeout(()=>SYNC.flush(),1200)},
  // a copy running on this computer (localhost) only reads the shared trip, unless opened with ?sync=1
  readOnly(){return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)&&!/[?&]sync=1\b/.test(location.search)},
  // never sends without first taking the server's copy in: a failed read sends nothing (a copy that missed others' edits would
  // overwrite them). A save while a send is under way goes out right after it, not never.
  async flush(skipPull){if(!navigator.onLine||SYNC.readOnly())return;if(SYNC.busy){SYNC.again=1;return}SYNC.busy=true;SYNC.again=0;
    try{if(!skipPull){await SYNC.pull();if(!SYNC.ok)return}const r=await fetch(`${SYNC_CFG.url}/rest/v1/trips?on_conflict=id&select=updated_at`,{method:'POST',headers:{...SYNC.h(),Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify({id:SYNC_CFG.trip,data:lean(T)})});
      if(!r.ok)throw new Error(r.status);const j=await r.json();if(j[0])SYNC.stamp=j[0].updated_at;SYNC.ok=true;RT.nudge()}catch(e){SYNC.ok=false}finally{SYNC.busy=false;if(SYNC.again){SYNC.again=0;SYNC.push()}}}};
