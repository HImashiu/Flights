// ---------- Inbox: links and videos shared in, the places found in them, and tips from people who know the cities ----------
// A shared link is an idea item with inbox:1 and link; it leaves the Inbox when kept as an idea or when its places are added.
// found:[{n,c,at,lat,lon,skip}] is filled by the gems workflow (.github/workflows/gems.yml) for videos.
const FN_BASE=SYNC_CFG.url+'/functions/v1',FN_H={apikey:SYNC_CFG.key};
const URLRX=/https?:\/\/[^\s<>"']+/i;
const inboxAll=()=>T.items.filter(i=>i.inbox);
const hostOf=u=>{try{return new URL(u).hostname.replace(/^www\.|^m\./,'')}catch(e){return ''}};
const SITE={'youtube.com':'YouTube','youtu.be':'YouTube','tiktok.com':'TikTok','vm.tiktok.com':'TikTok','instagram.com':'Instagram','xiaohongshu.com':'Xiaohongshu','xhslink.com':'Xiaohongshu','bilibili.com':'Bilibili','douyin.com':'Douyin','reddit.com':'Reddit'};
const siteOf=u=>{const h=hostOf(u);return SITE[h]||SITE[h.split('.').slice(-2).join('.')]||h};
// the ideas already taken from a link: other items that carry the same link (its address without the part after ? or #)
const linkKey=u=>String(u||'').split(/[?#]/)[0].replace(/\/+$/,'').toLowerCase();
const ibLinked=i=>{if(!i.link)return [];const k=linkKey(i.link);return T.items.filter(x=>x!==i&&!x.inbox&&x.kind!=='idea'&&x.link&&linkKey(x.link)===k)};
// an idea taken from a shared link, drawn like a place card in Explore: photo, kind, price, time, name, one line, its city and the link it came from; tapped, it opens the idea
function ibIdeaCard(x){const K=KIND[x.kind]||KIND.other,ph=(x.photos||[])[0],c=cityById(x.city),pr=typeof plPrice==='function'?plPrice(x,x.gp&&GD&&GD.P[x.gp]):'',du=typeof plDur==='function'?plDur(x.dur):'',why=String(x.sub||x.note||'').split('\n')[0];
  return `<div class="gcard gpl ibg" data-item="${x.id}" role="button" tabindex="0" aria-label="Open ${esc(x.title)}"><span class="gph">${ph?`<img src="${esc(gImg(ph,500))}" alt="" loading="lazy" decoding="async" onerror="exRetry(this)">`:`<span class="gnone" style="--k:${K.fg}">${ic(K.icon,24,1.8)}</span>`}</span>
    <span class="gcb"><span class="gmeta"><i style="color:${K.fg}">${esc(K.n||x.kind)}</i>${pr?`<span class="gpr">${esc(pr)}</span>`:''}${du?`<span>${du}</span>`:''}</span><b>${esc(x.title)}</b>${why?`<span class="gwhy">${esc(why)}</span>`:''}${c?`<span class="garea">${ic('pin',12,2.2)}${esc(c.name.split(' · ')[0])}</span>`:''}${x.link?`<a class="chip xs iblink" href="${esc(x.link)}" target="_blank" rel="noopener" aria-label="Open the ${esc(siteOf(x.link))} post it came from">${ic('link',11,2.4)} From your ${esc(siteOf(x.link))} link</a>`:''}</span></div>`}
const ytId=u=>{const m=String(u||'').match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);return m?m[1]:''};

function addLink(link,o={}){link=link.trim().replace(/[).,]+$/,'');if(T.items.some(i=>i.link===link&&i.inbox)){toast('Already in the Inbox');openInbox();return}
  const yt=ytId(link);const it=newItem({kind:'idea',title:o.title||siteOf(link)+' link',sub:o.text||'',link,inbox:1,src:o.src||'paste',photos:yt?['https://i.ytimg.com/vi/'+yt+'/mqdefault.jpg']:[],found:[]});
  change(()=>T.items.push(it),{text:'shared '+(/^[AEIOU]/.test(siteOf(link))?'an ':'a ')+siteOf(link)+' link',ref:it.id});toast('Saved to the Inbox',true);unfurl(it.id);return it}
// the link's own title, picture and caption, read by the unfurl function; a link alone still works when that fails
async function unfurl(id){const i=T.items.find(x=>x.id===id);if(!i||!i.link)return;
  // the site's own oEmbed first where it allows the page to ask (YouTube, TikTok), then the unfurl function for the rest
  const OE={YouTube:'https://www.youtube.com/oembed?format=json&url=',TikTok:'https://www.tiktok.com/oembed?url='};
  const get=async()=>{const oe=OE[siteOf(i.link)];if(oe)try{const r=await fetch(oe+encodeURIComponent(i.link));if(r.ok){const o=await r.json();return {title:o.title,image:o.thumbnail_url,author:o.author_name,provider:o.provider_name}}}catch(e){}
    const r=await fetch(FN_BASE+'/unfurl?url='+encodeURIComponent(i.link),{headers:FN_H});return r.ok?r.json():null};
  try{const j=await get();if(!j)return;const x=T.items.find(y=>y.id===id);if(!x)return;if(siteOf(x.link)==='TikTok'&&j.title&&!x.sub){j.caption=j.title;j.title=(j.author?j.author+' on TikTok':'TikTok video')}
    change(()=>{if(j.title)x.title=String(j.title).slice(0,120);if(j.caption&&!x.sub)x.sub=String(j.caption).slice(0,240);if(j.image&&!(x.photos||[]).length)x.photos=[j.image];if(j.author)x.author=String(j.author).slice(0,60);if(j.provider)x.site=String(j.provider).slice(0,30)},j.title?{text:'read the link '+j.title}:null)}catch(e){}}  // a link that gave no title is not news in Talk
function openInbox(){UI.scope='ideas';if(innerWidth<=820){UI.tab='plan';mobileTab()}else UI.open=true;UI.menu=false;render()}

// ---- the board ----
// the city a post is about: the one it was given, else the first trip city its words or its places name
function ibCity(i,cs){if(i.city)return cityById(i.city);const txt=[i.title,i.sub,i.author,...(i.found||[]).filter(f=>!f.skip).map(f=>f.c)].join(' ').toLowerCase();
  let best=null,at=1e9;for(const c of cs)for(const w of c.name.toLowerCase().split(/ · | and /)){const k=txt.indexOf(w.trim());if(k>=0&&k<at){at=k;best=c}}return best}
// the Inbox lives at the top of Ideas: the paste box, then what was shared and not yet kept
const inboxHead=()=>`<div class="ibhead"><div class="qin"><input id="ibin" placeholder="Paste a link from TikTok, Instagram, YouTube, Xiaohongshu…" aria-label="Paste a link"><button class="qmic" data-act="ibadd" aria-label="Save the link">${ic('plus',14,2.6)}</button></div>
    <button class="ghostb" data-act="askloc">${ic('users',14,2.2)} Ask a local</button></div>`;
// the ideas taken from shared links stand on their own, like Explore's cards; a link stays as a card only while nothing has been taken from it
const ibSoc=u=>Object.values(SITE).includes(siteOf(u||''));
const ibFromLinks=()=>T.items.filter(x=>!x.inbox&&x.kind!=='idea'&&x.link&&ibSoc(x.link)).sort((a,b)=>(b.at||0)-(a.at||0));
function inboxSection(){const L=inboxAll().filter(i=>!ibLinked(i).length).sort((a,b)=>(b.at||0)-(a.at||0)),I=ibFromLinks(),n=L.length+I.length;const cs=T.cities.filter(c=>!c.travel&&!c.open);
  if(!n)return '';
  const card=i=>{const ph=i.photos&&i.photos[0],F=(i.found||[]).filter(f=>!f.skip),guest=String(i.by||'').startsWith('guest:');
    return `<div class="icard ibx" data-hov="${i.id}"><${i.link?'a':'div'} class="icph${ph?'':' none'}"${i.link?` href="${esc(i.link)}" target="_blank" rel="noopener" aria-label="Open the link"`:''}>${ph?`<img src="${esc(ph)}" alt="" loading="lazy" decoding="async">`:`<span style="background:var(--bg-muted);color:var(--ink-3)">${ic(guest?'users':'link',guest?26:16,2)}${i.link&&!guest?`<b>Open on ${esc(i.site||siteOf(i.link))}</b>`:''}</span>`}${ytId(i.link)?`<em class="ibplay">${ic('play',14,2.4)}</em>`:''}</${i.link?'a':'div'}>
      <div class="ictx"><b>${esc(i.title)}</b><small>${guest?'Tip from '+esc(i.by.slice(6)):esc(i.site||siteOf(i.link||''))+(i.author?' · '+esc(i.author):'')+' · shared by '+(i.by===ME?'you':esc(pname(i.by)))}</small>${i.sub?`<small class="ibsub">${esc(i.sub)}</small>`:''}</div>
      ${F.length?`<div class="ibfound"><div class="sl">Places in this ${ytId(i.link)||/tiktok|douyin|bilibili/.test(i.link||'')?'video':'post'}</div>${F.map((f,k)=>`<div class="ibf"><span class="ibat">${f.at?esc(f.at):''}</span><span class="ibfn"><b>${esc(f.n)}</b>${f.c?`<small>${esc(f.c)}</small>`:''}</span><button class="chip" data-act="ibfadd" data-id="${i.id}" data-k="${(i.found||[]).indexOf(f)}">${ic('plus',12,2.6)} Add</button><button class="chip" data-act="ibfskip" data-id="${i.id}" data-k="${(i.found||[]).indexOf(f)}">Skip</button></div>`).join('')}</div>`:
        (i.link&&!guest&&!i.read?`<div class="ibfound"><small class="ibwait">Places in it are read on the next run of the video reader</small></div>`:'')}
      <div class="icput">${(()=>{const g=ibCity(i,cs);return g?`<button data-act="ibkeep" data-id="${i.id}" data-c="${g.id}"><i style="background:${g.color}"></i>Keep for ${esc(g.name.split(' · ')[0])}</button><button data-act="ibkeep" data-id="${i.id}" data-c="">Keep</button>`:`<button data-act="ibkeep" data-id="${i.id}" data-c="">Keep in Ideas</button>`})()}<button class="icdel" data-act="idel" data-id="${i.id}" aria-label="Remove">${ic('trash',13,2.2)}</button></div></div>`};
  // more than two links fold into one line, so the places below stay in view
  const fold=n>2&&!UI.ibo;
  return `<section class="igrp"><h4${n>2?` data-act="ibo" role="button" aria-expanded="${!fold}"`:''}>Shared with the trip<em>${n}</em>${n>2?ic('chev',14,2.4):''}</h4>${fold?'':`<div class="icards ibcards">${I.map(ibIdeaCard).join('')}${L.map(card).join('')}</div>`}</section>`}

// ---- tips from someone who knows the place: ?guest opens a small form instead of the planner ----
function guestTip(){const q=new URLSearchParams(location.search);if(!q.has('guest'))return false;document.body.classList.add('guestm');
  const name=(q.get('guest')||'').replace(/[^\p{L}\p{N} .'-]/gu,'').slice(0,30);const cs=T.cities.filter(c=>!c.travel&&!c.open);
  const el=document.createElement('div');el.className='guest';el.innerHTML=`<div class="card gform"><b class="gfh">Where would you take a friend?</b><span class="gfs">${esc(T.people.map(p=>p.name).join(', '))} are going to ${esc([...new Set(cs.map(c=>c.name.split(' · ')[0]))].join(', '))} in ${fmtDay(1,{month:'long'})}. Your tip goes straight to their trip.</span>
    <label class="fd"><span>Your name</span><input id="gq_by" value="${esc(name==='1'?'':name)}" maxlength="30"></label>
    <label class="fd"><span>The place</span><input id="gq_n" placeholder="A noodle stall, a rooftop, a street…" maxlength="80"></label>
    <label class="fd"><span>City</span><select id="gq_c">${cs.map(c=>`<option value="${c.id}">${esc(c.name.split(' · ')[0])}</option>`).join('')}<option value="">Somewhere else</option></select></label>
    <label class="fd"><span>Why go, and when</span><textarea id="gq_y" rows="3" maxlength="400"></textarea></label>
    <label class="fd"><span>A link, if you have one</span><input id="gq_l" placeholder="https://" maxlength="300"></label>
    <button class="pri" id="gq_go">Send the tip</button><span class="gfok" id="gq_ok"></span></div>`;document.body.append(el);
  el.querySelector('#gq_go').onclick=()=>{const by=el.querySelector('#gq_by').value.trim(),n=el.querySelector('#gq_n').value.trim();
    if(!by){shake(el.querySelector('#gq_by'));return}if(!n){shake(el.querySelector('#gq_n'));return}const l=(el.querySelector('#gq_l').value.match(URLRX)||[''])[0];
    const it=newItem({kind:'place',title:n,sub:el.querySelector('#gq_y').value.trim(),city:el.querySelector('#gq_c').value||null,link:l||undefined,inbox:1,src:'guest',by:'guest:'+by});
    change(()=>T.items.push(it),{text:by+' sent a tip: '+n});if(typeof SYNC!=='undefined'&&SYNC.flush)SYNC.flush();
    el.querySelector('#gq_ok').textContent='Sent. Thank you, '+by+'. Add another?';['#gq_n','#gq_y','#gq_l'].forEach(s=>dissolve(el.querySelector(s)))};
  // the trip arrives from the server a moment later on a guest's phone: refresh the cities when it does
  let sig='';const fill=()=>{const cs=T.cities.filter(c=>!c.travel&&!c.open),k=cs.map(c=>c.id).join();if(k===sig)return;sig=k;const sel=el.querySelector('#gq_c'),v=sel.value;
    sel.innerHTML=cs.map(c=>`<option value="${c.id}">${esc(c.name.split(' · ')[0])}</option>`).join('')+'<option value="">Somewhere else</option>';if([...sel.options].some(o=>o.value===v))sel.value=v;
    el.querySelector('.gfs').textContent=`${T.people.map(p=>p.name).join(', ')} are going to ${[...new Set(cs.map(c=>c.name.split(' · ')[0]))].join(', ')} in ${fmtDay(1,{month:'long'})}. Your tip goes straight to their trip.`};
  fill();const tm=setInterval(fill,1000);setTimeout(()=>clearInterval(tm),30000);
  return true}

// ---- what's this: a photo of a building or a dish, named and explained ----
PANELS.whatsthis=()=>{const f=UI.form,r=f.wt;
  const body=f.wtBusy?`<div class="k"><span class="shim">Looking at the photo…</span></div>`:r&&r.error?`<div class="hint keep">${ic('info',13)}<span>${esc(r.error==='needs the AI key'?'This needs the AI key on the server first. It is set up once, in Supabase.':r.error)}</span></div>`:
    r?`<div class="wtr">${f.wtImg?`<img src="${f.wtImg}" alt="">`:''}<b>${esc(r.name||'Not sure')}</b>${r.local_name?`<span class="wtl">${esc(r.local_name)}</span>`:''}<p>${esc(r.what||'')}</p>${r.why_it_matters?`<p>${esc(r.why_it_matters)}</p>`:''}<small>${r.confidence==='high'?'Sure':r.confidence==='medium'?'Fairly sure':'A guess'}</small>
      ${r.name?`<div class="xbtns"><button class="pri" data-act="wtadd">${ic('plus',14,2.6)} Save as an idea</button></div>`:''}</div>`:`<div class="k">Point the camera at a building, a sign or a dish. The photo is only used for this answer.</div>`;
  return phd('camera','#F3F4F6','#374151',"What's this?",'')+`<div class="pbody">${body}</div><div class="pfoot"><label class="pri wtcam">${ic('camera',14,2.4)} ${r?'Another photo':'Take a photo'}<input type="file" accept="image/*" capture="environment" data-act-change="wtfile" hidden></label></div>`};
async function whatsThis(file){UI.form.wtBusy=1;UI.form.wt=null;render();
  try{const bmp=await createImageBitmap(file),sc=Math.min(1,1600/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.round(bmp.width*sc);c.height=Math.round(bmp.height*sc);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
    let q=.85,d;do{d=c.toDataURL('image/jpeg',q);q-=.1}while(d.length>1.9e6&&q>.3);UI.form.wtImg=c.toDataURL('image/jpeg',.5);
    const body={image:d.split(',')[1]};const pos=await new Promise(ok=>{if(!navigator.geolocation)return ok(null);navigator.geolocation.getCurrentPosition(p=>ok(p.coords),()=>ok(null),{timeout:4000,maximumAge:6e5})});
    if(pos)Object.assign(body,{lat:pos.latitude,lon:pos.longitude});UI.form.wtLL=pos?[pos.latitude,pos.longitude]:null;
    const r=await fetch(FN_BASE+'/whatsthis',{method:'POST',headers:{...FN_H,'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json().catch(()=>({error:r.status===404?'needs the AI key':'The server did not answer'}));
    UI.form.wt=r.ok?j:{error:j.error||'The server did not answer'}}catch(e){UI.form.wt={error:navigator.onLine?'needs the AI key':'No connection right now. Try again when you have signal.'}}
  UI.form.wtBusy=0;render()}
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.actChange==='wtfile'&&t.files&&t.files[0])whatsThis(t.files[0])});

Object.assign(ACT,{
  ibadd:()=>{const v=$('#ibin');const m=(v.value.match(URLRX)||[''])[0];if(!m){shake(v.closest('.qin'));return}dissolve(v);addLink(m)},
  ibkeep:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i)return;const c=t.dataset.c||null;change(()=>{delete i.inbox;if(c)i.city=c},{text:'kept '+i.title+' as an idea',ref:i.id});toast(c?'Kept for '+cityById(c).name.split(' · ')[0]:'Kept in Ideas',true)},
  ibfadd:t=>{const i=T.items.find(x=>x.id===t.dataset.id),f=i&&(i.found||[])[+t.dataset.k];if(!f)return;const c=f.lat!=null?exNear({lat:f.lat,lon:f.lon})||exNear({lat:f.lat,lon:f.lon},400):null;
    const it=newItem({kind:'place',title:f.n,sub:f.y||'',city:c?c.id:null,lat:f.lat,lon:f.lon,link:i.link+(f.s!=null&&ytId(i.link)?'&t='+f.s+'s':''),from:i.id,photos:i.photos||[]});
    change(()=>{f.skip=1;T.items.push(it);if(!(i.found||[]).some(x=>!x.skip))delete i.inbox},{text:'added '+f.n+' from a video',ref:it.id});toast(c?'Added to No date yet in '+c.name.split(' · ')[0]:'Added to ideas',true)},
  ibfskip:t=>{const i=T.items.find(x=>x.id===t.dataset.id),f=i&&(i.found||[])[+t.dataset.k];if(!f)return;change(()=>{f.skip=1},{text:'skipped '+f.n})},
  askloc:async()=>{const u=location.origin+location.pathname+'?guest=1';try{if(navigator.share){await navigator.share({title:'A tip for our trip',text:'Where would you take a friend? Tell us here:',url:u});return}await navigator.clipboard.writeText(u);toast('Link copied: send it to someone who knows the cities')}catch(e){if(!e||e.name!=='AbortError')copyBox('Send this link',u)}},
  wtadd:()=>{const r=UI.form.wt;if(!r||!r.name)return;const ll=UI.form.wtLL;const c=ll?exNear({lat:ll[0],lon:ll[1]})||exNear({lat:ll[0],lon:ll[1]},400):null;
    const it=newItem({kind:'place',title:r.name,sub:r.what||'',local:r.local_name||undefined,city:c?c.id:null,lat:ll?ll[0]:undefined,lon:ll?ll[1]:undefined});change(()=>T.items.push(it),{text:'saved '+r.name+' from a photo',ref:it.id});toast('Saved as an idea',true)}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='ibin')ACT.ibadd()});

// ---- shared in from the phone's share sheet (Android: the installed app; iPhone: the Shortcut in the README) ----
window.addEventListener('DOMContentLoaded',()=>{if(guestTip())return;const q=new URLSearchParams(location.search);const raw=[q.get('url'),q.get('text'),q.get('share'),q.get('title')].filter(Boolean).join(' ');
  const m=raw.match(URLRX);if(tkLooks(raw)){history.replaceState(null,'',location.pathname+location.hash);setTimeout(()=>tkBook({text:raw}),300);return}if(!m)return;history.replaceState(null,'',location.pathname+location.hash);setTimeout(()=>{addLink(m[0],{src:'share',text:(q.get('text')||'').replace(m[0],'').trim().slice(0,240)});openInbox()},300)});
ACT.openinbox=()=>openInbox();
ACT.ibo=()=>{UI.ibo=!UI.ibo;render()};
