// ---------- sharing without a server: a link with the plan inside, or a file ----------
const b64u={enc:b=>{let s='';const a=new Uint8Array(b);for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},
  dec:s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');const b=atob(s);return Uint8Array.from(b,c=>c.charCodeAt(0))}};
async function pack(obj){const txt=new TextEncoder().encode(JSON.stringify(obj));
  if(!window.CompressionStream)return 'j'+b64u.enc(txt);const cs=new Blob([txt]).stream().pipeThrough(new CompressionStream('deflate-raw'));return 'z'+b64u.enc(await new Response(cs).arrayBuffer())}
async function unpack(s){const b=b64u.dec(s.slice(1));if(s[0]==='j')return JSON.parse(new TextDecoder().decode(b));
  const ds=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return JSON.parse(await new Response(ds).text())}
// photos stored inside the trip are too big for a link: links keep photo addresses (https) only
function lean(t){const c=JSON.parse(JSON.stringify(t));const keep=a=>(a||[]).filter(p=>!/^data:/.test(p));c.items.forEach(i=>i.photos=keep(i.photos));c.activity=c.activity.slice(0,40);return c}
// merge another copy of the trip into this one: nothing is lost, the newer copy wins where both changed
function mergeTrip(o){if(!o||o.v!==2||!Array.isArray(o.items)){toast('That is not a trip from this planner');return}
  const newer=(o.updated||0)>(T.updated||0);const byId=new Map(T.items.map(i=>[i.id,i]));let add=0,upd=0;
  change(()=>{for(const i of o.items){const m=byId.get(i.id);if(!m){T.items.push(i);add++}else if(newer&&JSON.stringify(m)!==JSON.stringify({...i,photos:m.photos})){const ph=[...new Set([...(m.photos||[]),...(i.photos||[])])];Object.assign(m,i,{photos:ph});upd++}}
    if(newer){for(const k of ['name','start','budget','cities','choice','food','stayRate','rates','people'])if(o[k]!==undefined)T[k]=o[k]}
    const tid=new Set(T.todos.map(t=>t.id));for(const t of o.todos||[]){if(!tid.has(t.id))T.todos.push(t);else{const m=T.todos.find(x=>x.id===t.id);m.done={...m.done,...t.done}}}
    const seen=new Set(T.activity.map(a=>a.at+a.by+a.text));T.activity=[...T.activity,...(o.activity||[]).filter(a=>!seen.has(a.at+a.by+a.text))].sort((a,b)=>b.at-a.at).slice(0,200);
    const cid=new Set((T.chat||[]).map(c=>c.at+c.by));T.chat=[...(T.chat||[]),...(o.chat||[]).filter(c=>!cid.has(c.at+c.by))].sort((a,b)=>a.at-b.at);
    const did=new Set(T.drawings.map(d=>d.id));(o.drawings||[]).forEach(d=>{if(!did.has(d.id))T.drawings.push(d)});
    const nid=new Set(T.notes.map(d=>d.id));(o.notes||[]).forEach(d=>{if(!nid.has(d.id))T.notes.push(d)});
  },{text:'merged a shared copy of the trip'});
  toast(`Merged: ${add} new, ${upd} updated`+(newer?'':' · your copy was newer, so your edits were kept'),true)}
async function readShareHash(){const m=location.hash.match(/#trip=([^&]+)/);if(!m)return;
  try{const o=await unpack(m[1]);history.replaceState(null,'',location.pathname+location.search);
    const fresh=!localStorage.getItem(LS);if(fresh){T=o;save();render();fitTrip();toast('Opened the shared trip')}
    else if(confirm('Someone shared their copy of the trip. Merge it into yours? (Cancel keeps yours unchanged.)'))mergeTrip(o)}
  catch(e){toast('That trip link is broken or cut short')}}
Object.assign(ACT,{
  sharelink:async()=>{const s=await pack(lean(T));const url=location.origin+location.pathname+'#trip='+s;
    try{await navigator.clipboard.writeText(url);toast('Link copied · '+Math.round(url.length/1024)+' KB · photos you uploaded go only in the file')}catch(e){prompt('Copy this link',url)}},
  export:()=>{const b=new Blob([JSON.stringify(T)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);
    a.download=(T.name||'trip').replace(/[^\w]+/g,'-').toLowerCase()+'-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast('Saved the trip file')}});
// ---------- live sync between phones: ready, switched off until the backend exists (see BACKEND.md) ----------
// To switch it on, fill SYNC_CFG with the Supabase project URL and its publishable (anon) key. Both are safe to publish.
const SYNC_CFG={url:'',key:'',trip:'china-japan-2027'};
const SYNC={on:false,timer:null,lastPull:0,
  async start(){if(!SYNC_CFG.url||!SYNC_CFG.key)return;SYNC.on=true;await SYNC.pull();setInterval(()=>SYNC.pull(),15000);addEventListener('online',()=>SYNC.flush())},
  h(){return {apikey:SYNC_CFG.key,Authorization:'Bearer '+SYNC_CFG.key,'Content-Type':'application/json'}},
  async pull(){try{const r=await fetch(`${SYNC_CFG.url}/rest/v1/trips?id=eq.${SYNC_CFG.trip}&select=data,updated_at`,{headers:SYNC.h()});const j=await r.json();
    if(j[0]&&j[0].data&&(j[0].data.updated||0)>(T.updated||0)){const keep=T.updated;mergeTrip(j[0].data);if(T.updated===keep)render()}}catch(e){}},
  push(){if(!SYNC.on)return;clearTimeout(SYNC.timer);SYNC.timer=setTimeout(()=>SYNC.flush(),1200)},
  async flush(){if(!navigator.onLine)return;try{await fetch(`${SYNC_CFG.url}/rest/v1/trips`,{method:'POST',headers:{...SYNC.h(),Prefer:'resolution=merge-duplicates'},body:JSON.stringify({id:SYNC_CFG.trip,data:lean(T)})})}catch(e){}}};
