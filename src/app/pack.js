// ---------- Packing: a list made from this trip (its weather, its days, its countries and its plans), ticked by each person ----------
// The suggestions are worked out each time, never stored. What is stored are ticks, one to-do per person and thing
// ({id:'pk-'+person+'-'+key,pk:key}), so two phones never write over each other; off:1 = not needed; add:1 = one added by hand, for everyone.
function packFacts(){const st=cityStarts(),C=T.cities.filter(c=>!c.travel&&!c.open),L=T.items.filter(i=>inPlan(i)&&(!i.grp||isChosen(i))),W=[];
  for(let d=1;d<=tripDays();d++){const c=cityOnDay(d),w=wxDay(d,c);if(w)W.push({d,c,...w})}
  const nm=c=>c.name.split(' · ')[0],uniq=a=>[...new Set(a)],has=rx=>L.filter(i=>rx.test([i.title,i.sub,i.kind].join(' ')));
  return {n:tripDays(),C,L,W,jp:C.some(c=>c.country==='Japan'),cn:C.some(c=>c.country==='China'),hi:Math.max(...W.map(w=>w.hi)),lo:Math.min(...W.map(w=>w.lo)),wet:uniq(W.filter(w=>w.fc?w.p>=50:w.wet>=4).map(w=>nm(w.c))),
    hot:uniq(W.filter(w=>w.hi>=30).map(w=>nm(w.c))),cool:W.filter(w=>w.lo<=16),nm,has,
    air:Math.max(0,...L.filter(i=>i.kind==='flight').map(i=>i.dur||0)),night:L.find(i=>i.kind==='train'&&mvArr(i)&&mvArr(i).dp>0)}}
const someOf=(a,n=3)=>a.length>n?a.slice(0,n-1).join(', ')+' and '+(a.length-n+1)+' more':a.join(', ').replace(/, ([^,]*)$/,' and $1');
function packIdeas(){const f=packFacts(),o=[],add=(g,k,t,s)=>o.push({g,k,title:t,sub:s||''});if(!f.W.length)return o;const set=Math.min(8,f.n);
  const hike=f.has(/great wall|muralla|mountain|avatar|tianmen|national forest|hik(e|ing)|trek|fushimi/i),temple=f.has(/temple|shrine|templo|santuario|senso|kiyomizu|lama/i),swim=f.has(/onsen|pool|beach|swim|playa|piscina|hot spring|termas/i);
  add('In your bag','pass','Passport','Trains in China open the gate with it');if(f.air>=360)add('In your bag','air','For the long flight',`${Math.round(f.air/60)} hours: neck pillow, socks, a layer, toothbrush`);
  add('In your bag','med','Your medicines, in their boxes','With the prescription'+(f.jp?': Japan does not let some in':''));add('In your bag','pen','A pen');
  add('In your bag','bank','Power bank','In the bag you carry on, never in the checked one');add('In your bag','card','Two bank cards');
  if(f.jp)add('In your bag','yen','Some yen in cash','Small shops, shrines and ticket machines');
  add('Clothes','tops',`Tops for ${set} days`,f.n>set?`Wash ${f.n>16?'every week':'once'}: the trip is ${f.n} days`:'');add('Clothes','under',`Underwear and socks for ${set} days`,temple.length&&f.jp?'Shoes come off in temples and inns: socks without holes':'');
  add('Clothes','legs',f.hi>=26?'Light trousers and shorts':'Trousers',f.hi>=26?`Up to ${f.hi}° in the afternoon`:'');add('Clothes','shoes','Walking shoes, already worn in',hike.length?'For '+someOf(hike.map(i=>i.title.replace(/\s*\(.*\)/,'')),2):'');
  if(f.cool.length||f.lo<20)add('Clothes','layer',f.lo<10?'A warm jacket':'A light jacket',`${f.lo}° at night in ${f.nm(f.W.find(w=>w.lo===f.lo).c)}, and cold trains`);else add('Clothes','layer','A thin layer','Trains and malls are cold inside');
  if(temple.length)add('Clothes','cover','Something that covers shoulders and knees','For '+someOf(temple.map(i=>i.title.replace(/\s*\(.*\)/,'')),2));add('Clothes','pj','Pyjamas'+(f.night?' and slippers':''),f.night?'You sleep on the train to '+String(f.night.title).split('→').pop().trim():'');
  if(swim.length)add('Clothes','swim','Swimwear','For '+someOf(swim.map(i=>i.title),2));
  if(f.wet.length)add('For the weather','rain','Folding umbrella or raincoat','It often rains in '+someOf(f.wet));if(f.wet.length>1)add('For the weather','dry','A dry bag for phones and passports');
  if(f.hi>=28)add('For the weather','sun','Sunscreen, hat and sunglasses',`30° or more in ${someOf(f.hot.length?f.hot:[f.nm(f.C[0])])}`);if(f.hi>=30)add('For the weather','water','A water bottle',f.cn?'Hot drinking water is free in every station':'');if(f.lo>=20||f.W.some(w=>w.lo>=21))add('For the weather','bug','Mosquito repellent','');
  add('Plugs and phone','char','Chargers and cables');if(f.cn)add('Plugs and phone','plugc','Adapter for China','220 V, slanted three-pin sockets (type I); flat two-pin plugs often fit');if(f.jp)add('Plugs and phone','plugj','Two-pin adapter for Japan','100 V, flat two-pin sockets with no third hole');
  add('Plugs and phone','phone','Headphones');if(f.cn||f.jp)add('Plugs and phone','trans','Translation saved for offline',someOf([f.cn&&'Chinese',f.jp&&'Japanese'].filter(Boolean)));if(f.cn)add('Plugs and phone','apps','Alipay, WeChat, DiDi and Amap signed in','Codes arrive by SMS: do it before leaving');
  add('Toiletries','wash','Toothbrush, deodorant and shampoo','Bottles up to 100 ml in the cabin');if(f.cn)add('Toiletries','tissue','Tissues and hand gel','Public toilets in China often have none');add('Toiletries','aid','Plasters and something for the stomach');
  if(f.n>10)add('Toiletries','laun','Laundry sheets');return o}
const pkRec=(k,w=ME)=>T.todos.find(t=>t.id==='pk-'+w+'-'+k);
function packList(w=ME){const own=T.todos.filter(t=>t.pk&&t.add).map(t=>({g:'Added by you',k:t.pk,title:t.title,sub:'',by:t.by}));return [...packIdeas(),...own].map(x=>{const r=pkRec(x.k,w);return {...x,on:!!(r&&r.done&&r.done[w]),off:!!(r&&r.off)}})}
const packNum=w=>{const L=packList(w).filter(x=>!x.off);return [L.filter(x=>x.on).length,L.length]};
function packView(){const L=packList(),show=L.filter(x=>!x.off),off=L.length-show.length,G=[...new Set(show.map(x=>x.g))],[a,b]=packNum(ME);
  const row=x=>`<div class="todo${x.on?' on':''}"><button class="cbx${x.on?' on':''}" data-act="pktick" data-k="${x.k}" aria-pressed="${x.on}" aria-label="${esc(x.title)}, packed">${x.on?ic('check',11,3):''}</button><button class="tdt pkt" data-act="pktick" data-k="${x.k}" tabindex="-1"><b>${esc(x.title)}</b>${x.sub?`<small>${esc(x.sub)}</small>`:''}</button><button class="ib pkx" data-act="pkoff" data-k="${x.k}" aria-label="Not needed: ${esc(x.title)}">${ic('x',14,2.2)}</button></div>`;
  return `<div class="tprog"><i style="width:${b?a/b*100:0}%"></i></div><div class="pkwho">${T.people.map(p=>{const [m,n]=packNum(p.id);return `<span>${av(p.id,22)}<b>${m}</b>of ${n}</span>`}).join('')}</div>
  ${G.map(g=>`<div class="sl">${g}</div>`+show.filter(x=>x.g===g).map(row).join('')).join('')}
  ${off?`<button class="lnk quiet" data-act="pkback">Put back ${off} taken out</button>`:''}
  <div class="cardb"><div class="frow">${fd('Something else',`<input data-f="pkn" placeholder="Camera" value="${esc(F('pkn',''))}" enterkeyhint="done">`)}<button class="sec" data-act="pkadd">Add</button></div></div>`}
function pkSet(k,fn,w=ME){const x=packList(w).find(x=>x.k===k);if(!x)return;change(()=>{let r=pkRec(k,w);if(!r){r={id:'pk-'+w+'-'+k,pk:k,g:'Packing',title:x.title,sub:'',who:[w],done:{}};T.todos.push(r)}fn(r,x)})}
Object.assign(ACT,{pktick:t=>pkSet(t.dataset.k,(r,x)=>{if(x.on)delete r.done[ME];else r.done[ME]=1}),pkoff:t=>{pkSet(t.dataset.k,r=>{r.off=1});toast('Taken off your list',true)},pkback:()=>change(()=>{for(const t of T.todos)if(t.pk&&t.off&&t.who[0]===ME)delete t.off}),
  pkadd:()=>{const v=String(UI.form.pkn||'').trim();if(!v){const i=document.querySelector('#side [data-f="pkn"]');shake(i);if(i)i.focus();return}UI.form.pkn='';const k=uid();change(()=>T.todos.push({id:'pk-'+k,pk:k,add:1,g:'Packing',title:v,sub:'',by:ME,who:T.people.map(p=>p.id),done:{}}));const i=document.querySelector('#side [data-f="pkn"]');if(i)i.focus()}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.f==='pkn'){e.preventDefault();ACT.pkadd()}});
