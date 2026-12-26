// ---------- shared money: who paid, who owes, how to settle ----------
// Only the sums live here, nothing of the page (the screens are in split.js), so tests/split.test.js can check every rule.
// An expense: {id,k:'exp',ti,v,cur,r,on,cat,pay:{person:amount},mode,w:{person:number},li,xt,rf,item,note,rc,rep,cm,log,by,at,del}
//   v is in its own currency; r is what one unit of it was worth in pesos when it was written down, so a balance never moves with the market
//   on is the real date it was paid ('2027-06-14'): an expense is a record of something that happened, not a plan, so it does not move with the trip
//   mode: eq equal, ex exact amounts, pc percent, sh shares, adj equal and then more or less, it line by line of the receipt
//   rf: a refund (money that came back). del: deleted, by whom and when; it can be brought back
//   rep: it repeats ({e:'d|w|f|m',until}); the later dates are counted, not stored, and one changed on its own is kept as <id>@<date> with rof
//   part: only a part of the price of its place in the plan (a deposit), so the rest is still to pay. was: the id it had before
// A payment between two people: {id,k:'pay',from,to,v,cur,r,on,how,note,of}; of: the expense it is towards, when it pays one back bit by bit
const XDEC={COP:0,JPY:0,KRW:0},xpDec=c=>XDEC[c]??2;
const xpRound=(v,c)=>{const m=10**xpDec(c);return Math.round((v+Number.EPSILON*Math.sign(v))*m)/m};
// the kinds of expense, with the words that give one away, in English and Spanish
const XCAT={
  food:['Food','food',KIND.food.v,/ramen|sushi|lunch|dinner|breakfast|brunch|almuerzo|cena|desayuno|comida|food|restaurant|hot ?pot|noodle|dumpling|snack|market|mercado|super|bakery|panader|udon|soba|curry|konbini|lawson|7.?eleven|family ?mart|bbq|pizza|burger|hambur|pollo|duck|pato|dim ?sum|ice ?cream|helado|onsen egg|street food/],
  drink:['Drinks and coffee','cup',KIND.idea.v,/beer|cerveza|\bbar\b|cocktail|coctel|coffee|\bcafe\b|\btea\b|\bte\b|sake|\bvino|wine|boba|starbucks|luckin|karaoke|\bclub\b|izakaya|\bagua\b|water|juice|jugo/],
  train:['Trains','train',KIND.train.v,/\btrain|\btren\b|shinkansen|railway|jr pass|high.?speed|nozomi|haruka|12306/],
  flight:['Flights','plane',KIND.flight.v,/flight|vuelo|airline|aerol|avianca|baggage|equipaje|maleta/],
  stay:['Stays','bed',KIND.stay.v,/hotel|airbnb|hostel|ryokan|\bstay\b|hospedaje|alojamiento|apartment|apartamento|\broom\b/],
  ride:['Getting around','taxi',KIND.ride.v,/taxi|didi|uber|metro|subway|\bbus\b|suica|icoca|pasmo|\bride|ferry|transport|\bgrab\b|maglev|scooter|bici|parking|toll|peaje/],
  place:['Tickets and sights','sight',KIND.place.v,/ticket|entrada|boleta|museum|museo|temple|templo|\btour|tower|torre|park\b|parque|disney|universal|teamlab|show|cruise|crucero|cable ?car|telef|shrine|castle|castillo|garden|jardin|aquarium|onsen|bungee/],
  shop:['Shopping and gifts','bag',KIND.shop.v,/uniqlo|pop ?mart|gift|regalo|souvenir|recuerdo|camiseta|t-?shirt|shopping|compras|donki|quijote|muji|anime|figur|shoes|zapat|tenis|clothes|ropa|cosmetic|sephora|book|libro/],
  sim:['SIM and data','metro',KIND.walk.v,/\be?sim\b|\bdata\b|\bdatos\b|wi-?fi|\bvpn\b|roaming|internet/],
  health:['Health and insurance','heart','#DC2626',/pharmac|farmac|drugstore|medicin|doctor|clinic|insurance|seguro|vacun|vaccine/],
  other:['Other','wallet',KIND.other.v,/^$/]};
const XCATK={flight:'flight',train:'train',ride:'ride',stay:'stay',food:'food',place:'place',walk:'place',shop:'shop'};
const xpPlain=s=>String(s||'').toLowerCase().replace(/[áàäâ]/g,'a').replace(/[éèëê]/g,'e').replace(/[íìïî]/g,'i').replace(/[óòöô]/g,'o').replace(/[úùüû]/g,'u').replace(/ñ/g,'n');
function xpCat(t){const s=xpPlain(t);for(const k in XCAT)if(k!=='other'&&XCAT[k][3].test(s))return k;return 'other'}
const xpHash=s=>{let h=2166136261;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0};

// ---- sharing an amount out ----
// to the last cent: everyone gets the whole part of theirs, then the units left over go to the largest remainders (a tie goes round by
// seed, so the same person does not always get the odd one). The parts always add up to the amount.
function xpShare(v,w,cur,seed=0){const ids=Object.keys(w).filter(k=>w[k]>0),W=ids.reduce((s,k)=>s+w[k],0),m=10**xpDec(cur),sg=v<0?-1:1,U=Math.round(Math.abs(v)*m),out={};if(!W)return out;
  const L=ids.map((k,i)=>{const x=U*w[k]/W,f=Math.floor(x+1e-9);return {k,f,d:x-f,o:(i+seed)%ids.length}});let left=U-L.reduce((s,x)=>s+x.f,0);
  for(const x of [...L].sort((a,b)=>Math.abs(b.d-a.d)>1e-9?b.d-a.d:a.o-b.o)){if(left<=0)break;x.f++;left--}
  for(const x of L)out[x.k]=sg*x.f/m;return out}
const xpAdd=(o,k,v)=>{o[k]=(o[k]||0)+v};
const xpSum=o=>Object.values(o||{}).reduce((s,v)=>s+(+v||0),0);
// what each person's part of an expense is, in its currency
function xpParts(e,all){const w=e.w||{},c=e.cur||'COP',seed=xpHash(e.id||e.ti||'')%97,out={},ones=ids=>Object.fromEntries(ids.map(k=>[k,1]));
  if(e.mode==='it'){const sub={};for(const l of e.li||[]){const who=l.w&&l.w.length?l.w:all;const p=xpShare(+l.v||0,ones(who),c,seed);for(const k in p)xpAdd(sub,k,p[k])}
    const x=e.xt||{},ex=(+x.tax||0)+(+x.tip||0)-(+x.off||0),p=ex?xpShare(ex,Object.keys(sub).some(k=>sub[k]>0)?sub:ones(all),c,seed):{};
    for(const k of new Set([...Object.keys(sub),...Object.keys(p)]))out[k]=xpRound((sub[k]||0)+(p[k]||0),c)}
  else if(e.mode==='ex')for(const k in w){if(+w[k])out[k]=xpRound(+w[k],c)}
  else if(e.mode==='pc'||e.mode==='sh')Object.assign(out,xpShare(e.v,w,c,seed));
  else if(e.mode==='adj'){const ids=Object.keys(w).filter(k=>w[k]!=null),p=xpShare(e.v-ids.reduce((s,k)=>s+(+w[k]||0),0),ones(ids),c,seed);for(const k of ids)out[k]=xpRound((p[k]||0)+(+w[k]||0),c)}
  else{const ids=Object.keys(w).filter(k=>w[k]);Object.assign(out,xpShare(e.v,ones(ids.length?ids:all),c,seed))}
  return out}
// what is wrong with a split, said as what is left to do; '' when it adds up. left is that amount (or percent)
function xpCheck(e,all){const c=e.cur||'COP',tol=.5/10**xpDec(c);if(!(e.v>0))return {bad:'v'};
  const p=xpRound(e.v-xpSum(e.pay),c);if(Math.abs(p)>tol)return {bad:'pay',left:p};
  if(e.mode==='pc'){const l=Math.round((100-xpSum(e.w))*100)/100;if(Math.abs(l)>.01)return {bad:'pc',left:l}}
  if(e.mode==='ex'){const l=xpRound(e.v-xpSum(e.w),c);if(Math.abs(l)>tol)return {bad:'ex',left:l}}
  if(e.mode==='sh'&&!(xpSum(e.w)>0))return {bad:'who'};
  if(e.mode==='adj'){if(xpSum(e.w)>e.v+tol)return {bad:'ex',left:xpRound(e.v-xpSum(e.w),c)};const lo=Object.entries(xpParts(e,all)).find(([,v])=>v<-tol);if(lo)return {bad:'low',who:lo[0]}}
  if(e.mode==='it'&&!(e.li||[]).some(l=>+l.v))return {bad:'li'};
  if(!Object.keys(xpParts(e,all)).length)return {bad:'who'};return {bad:''}}
const xpR=e=>!e.cur||e.cur==='COP'?1:e.r||rate(e.cur);

// ---- balances ----
// what each person put in and what their part is, in pesos: paid, share, and v = what they get back (or owe, below zero)
function xpNet(L,all){const N={},g=k=>N[k]=N[k]||{id:k,paid:0,share:0,sent:0,got:0,v:0};all.forEach(g);
  for(const e of L){if(e.del)continue;const r=xpR(e);
    if(e.k==='pay'){g(e.from).sent+=e.v*r;g(e.to).got+=e.v*r;continue}
    const s=e.rf?-1:1,p=xpParts(e,all);for(const k in e.pay||{})g(k).paid+=s*e.pay[k]*r;for(const k in p)g(k).share+=s*p[k]*r}
  for(const k in N){const n=N[k];n.v=n.paid-n.share+n.sent-n.got}return N}
// the same, one currency at a time and in that currency (each keeps its own cents)
const xpOnly=(L,c)=>L.filter(e=>!e.del&&(e.cur||'COP')===c).map(e=>({...e,r:1}));
function xpNetCur(L,all){const out={};for(const c of new Set(L.map(e=>e.cur||'COP'))){const x=xpOnly(L,c);if(x.length)out[c]=xpNet(x,all)}return out}
// the fewest payments that leave everyone even: first two who cancel out exactly, then the largest debt to the largest credit
function xpMoves(N,tol=1){const D=[],C=[],M=[];for(const n of Object.values(N)){if(n.v<-tol)D.push({id:n.id,v:-n.v});else if(n.v>tol)C.push({id:n.id,v:n.v})}
  for(const d of D)for(const c of C)if(d.v&&c.v&&Math.abs(d.v-c.v)<=tol){M.push({from:d.id,to:c.id,v:d.v});d.v=c.v=0}
  for(;;){D.sort((a,b)=>b.v-a.v);C.sort((a,b)=>b.v-a.v);const d=D[0],c=C[0];if(!d||!c||d.v<=tol||c.v<=tol)break;const v=Math.min(d.v,c.v);M.push({from:d.id,to:c.id,v});d.v-=v;c.v-=v}
  return M.sort((a,b)=>b.v-a.v)}
// without simplifying: who owes whom for what they really shared, pair by pair
function xpPairs(L,all,tol=1){const P={},add=(a,b,v)=>{if(a===b||!v)return;const k=a<b?a+'|'+b:b+'|'+a;xpAdd(P,k,a<b?v:-v)};
  for(const e of L){if(e.del)continue;const r=xpR(e);if(e.k==='pay'){add(e.to,e.from,e.v*r);continue}
    const s=e.rf?-1:1,p=xpParts(e,all),tot=xpSum(e.pay);if(!tot)continue;for(const a in p)for(const b in e.pay)add(a,b,s*p[a]*r*e.pay[b]/tot)}
  return Object.entries(P).filter(([,v])=>Math.abs(v)>tol).map(([k,v])=>{const [a,b]=k.split('|');return v>0?{from:a,to:b,v}:{from:b,to:a,v:-v}}).sort((a,b)=>b.v-a.v)}

// what makes up the debt from a to b: every expense one of them paid for the other and every payment between them, in pesos (above zero is
// what a owes b). They add up to the pair's own debt; when payments are joined, the rest came through the others
function xpLedger(L,all,a,b){const out=[];for(const e of L){if(e.del)continue;const r=xpR(e);let v=0;
    if(e.k==='pay')v=e.from===a&&e.to===b?-e.v*r:e.from===b&&e.to===a?e.v*r:0;
    else{const s=e.rf?-1:1,p=xpParts(e,all),tot=xpSum(e.pay);if(tot)v=s*r*((p[a]||0)*(+(e.pay||{})[b]||0)-(p[b]||0)*(+(e.pay||{})[a]||0))/tot}
    if(Math.abs(v)>1e-6)out.push({e,v})}return out.sort((x,y)=>xpWhen(x.e,y.e))}
// who still owes something for one expense, in its money: their part less what they put in, what they have paid back towards it, and what is
// left. Nobody owes more for one expense than they owe in all, so a general payment that leaves someone even clears every one of them
function xpOwed(e,L,all,N){if(e.k==='pay'||e.rf)return [];const p=xpParts(e,all),py=e.pay||{},r=xpR(e),c=e.cur||'COP',tol=.6/10**xpDec(c),net=k=>(p[k]||0)-(+py[k]||0),to=Object.keys(py).sort((a,b)=>net(a)-net(b))[0];
  return Object.keys(p).filter(k=>net(k)>tol&&k!==to).map(id=>{const owe=xpRound(net(id),c),back=xpRound(L.filter(m=>m.k==='pay'&&!m.del&&m.of&&(m.of===e.id||m.of===e.was)&&m.from===id).reduce((s,m)=>s+m.v*xpR(m),0)/r,c),max=-((N[id]||{v:0}).v)/r;
    const left=Math.max(0,xpRound(Math.min(owe-back,max),c));return {id,to,owe,back:Math.min(owe,back),left:left>tol?left:0}})}
// the same thing written down twice, by two people or by the same one: one that says the same amount, within a day (three for a payment)
function xpTwin(e,L){const far=(a,b)=>a&&b?Math.abs(Date.parse(a)-Date.parse(b))/864e5:0,tol=.5/10**xpDec(e.cur||'COP'),py=x=>Object.keys(x.pay||{}).filter(k=>+x.pay[k]).sort().join();
  return L.find(x=>x.id!==e.id&&x.k===e.k&&!x.del&&(x.cur||'COP')===(e.cur||'COP')&&Math.abs(x.v-e.v)<=tol&&!x.rf===!e.rf&&!(e.rof&&x.rof===e.rof)&&(e.k==='pay'?x.from===e.from&&x.to===e.to&&far(x.on,e.on)<=3:py(x)===py(e)&&far(x.on,e.on)<=(x.virt==='item'?999:1)&&(x.by!==e.by||xpPlain(x.ti).trim()===xpPlain(e.ti).trim())))}

// ---- everything there is to count ----
const xpISO=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const xpToday=()=>xpISO(new Date());
// the later dates of something that repeats, up to today: each day, each week, every two weeks, or each month on the same day (the last one when the month is short)
function xpRepeats(e,today){const out=[],R=e.rep;if(!R||!e.on)return out;const [y,m,d]=e.on.split('-').map(Number),end=R.until&&R.until<today?R.until:today;
  for(let n=1;n<800;n++){let x;if(R.e==='m'){const last=new Date(Date.UTC(y,m-1+n+1,0)).getUTCDate();x=new Date(Date.UTC(y,m-1+n,Math.min(d,last)))}else x=new Date(Date.UTC(y,m-1,d+n*(R.e==='w'?7:R.e==='f'?14:1)));
    const s=x.toISOString().slice(0,10);if(s>end)break;out.push(s)}return out}
// a place of the plan that is paid, as an expense. i.paid is what it was when it was paid ({on,v,cur,r,w}): a night more in the plan, a new
// rate or someone who joins later does not change money that has already moved
const xpWho=(i,t=T)=>{const real=sharers(i).filter(k=>!((t.people||[]).find(p=>p.id===k)||{}).pending);return real.length?real:sharers(i)};
function xpOfItem(i,t=T){const p=i.paid||{},c=p.v!=null?p.cur:i.cur||'COP',tot=p.v!=null?null:totalCost(i),v=p.v!=null?p.v:tot?xpRound(tot/rate(c),c):0;if(!v)return null;
  return {id:'it:'+i.id,k:'exp',ti:xpTitle(i),v,cur:c,r:p.r||null,on:p.on||null,cat:XCATK[i.kind]||'other',pay:{[i.paidBy]:v},mode:'eq',w:Object.fromEntries((p.w||xpWho(i,t)).map(k=>[k,1])),item:i.id,by:i.paidBy,at:i.at||0,virt:'item'}}
const xpPriceKey=i=>JSON.stringify([i.price??null,i.cur||'COP',i.per||'',i.who||[]]),xpFolks=()=>T.people.map(p=>p.id).join();
const xpFreeze=(i,o={})=>{const p=o.paid||{},x=xpOfItem({...i,paid:null});return {on:p.on||null,...(x?{v:x.v,cur:x.cur,r:p.r&&p.cur===x.cur?p.r:rate(x.cur),w:Object.keys(x.w)}:{})}};
// round every change of the trip (change() in core.js): what was paid before it, then what to keep after it.
// Newly paid: today and today's rate. A new price: the new amount. Taken out of the plan: the money was spent all the same, so it becomes an
// expense of its own. fold: the item went into another one, which carries its price
function xpPaidWas(){const m=new Map();for(const i of T.items||[])if(i.paidBy)m.set(i.id,{k:xpPriceKey(i),x:xpOfItem(i)});return {m,folk:xpFolks(),t:T}}
function xpPaidKeep(was,log){if(was.t!==T)return [];const now=new Set(),kept=[];
  for(const i of T.items||[]){now.add(i.id);if(!i.paidBy){if(i.paid)delete i.paid;continue}const w=was.m.get(i.id);
    if(!w){if(!i.paid)i.paid=xpFreeze(i,{paid:{on:xpToday()}})}
    else if(!i.paid){if(w.x)i.paid=w.k===xpPriceKey(i)?{on:null,v:w.x.v,cur:w.x.cur,r:rate(w.x.cur),w:Object.keys(w.x.w)}:xpFreeze(i)}
    else if(w.k!==xpPriceKey(i)&&was.folk===xpFolks())i.paid=xpFreeze(i,i)}
  if(log&&log.fold)return kept;
  const own=new Set((T.exp||[]).filter(e=>e.item&&!e.del).map(e=>e.item));
  for(const [id,w] of was.m)if(!now.has(id)&&w.x&&!own.has(id)){const {virt,item,...e}=w.x;kept.push({...e,id:'kp'+id,was:'it:'+id,on:e.on||xpToday(),r:e.r||rate(e.cur),by:ME,at:Date.now(),src:'plan'})}
  if(kept.length){const nu=new Set(kept.map(e=>e.id));T.exp=[...(T.exp||[]).filter(e=>!nu.has(e.id)),...kept]}return kept}
// what is written down, what repeats, what the plan says is already paid, and the payments marked before Split had its own tab
function xpAll(t=T,today=xpToday()){const own=t.exp||[],ids=new Set(own.map(e=>e.id)),out=own.filter(e=>!e.del&&!(e.rep&&ids.has(e.id+'@'+e.on))),item=new Set(out.filter(e=>e.item).map(e=>e.item));
  for(const e of own)if(e.rep&&!e.del)for(const on of xpRepeats(e,today)){const id=e.id+'@'+on;if(!ids.has(id))out.push({...e,id,on,rep:null,rof:e.id,cm:[],log:[],virt:'rep'})}
  for(const i of t.items||[])if(i.paidBy&&!item.has(i.id)){const x=xpOfItem(i,t);if(x)out.push(x)}
  for(const m of t.payments||[])out.push({id:'pm:'+m.at,k:'pay',from:m.from,to:m.to,v:m.v,cur:'COP',r:1,on:xpISO(new Date(m.at)),by:m.from,at:m.at,virt:'pay'});
  return out}
// a change to something that repeats. on: the date it was opened at; scope: 'one' that date, 'later' that one and those after it, 'all'.
// nu: what it says now, or null to delete it. What was changed on its own before stays, and follows its date
const xpShift1=(iso,k)=>{const d=new Date(iso+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+k);return d.toISOString().slice(0,10)};
function xpSeries(E,id,on,scope,nu,by,at,nid){const B=E.find(x=>x.id===id);if(!B)return E;const old=JSON.parse(JSON.stringify(B)),mine=x=>x.rof===id&&x.id.startsWith(id+'@'),was=x=>x.id.slice(id.length+1),gone={by,at},far='2099-12-31';
  const days=b=>[b.on,...xpRepeats({...b,rep:{...b.rep,until:''}},far)],move=(L,from,to,key)=>{const a=days(from),b=to.rep?days(to):[];for(const x of L){const d=b[a.indexOf(was(x))];if(d){if(x.on===was(x))x.on=d;x.id=key+'@'+d;x.rof=key}}
    for(const m of E)if(m.of&&m.of.startsWith(id+'@')){const d=b[a.indexOf(m.of.slice(id.length+1))];if(d)m.of=key+'@'+d}};
  if(scope==='one'){const k=id+'@'+on,{rep,cm,log,...one}=nu||old,x={...one,id:k,rof:id,on:nu?nu.on:on,by:B.by,at:nu?B.at:at};if(!nu)x.del=gone;return [...E.filter(y=>y.id!==k),x]}
  if(scope==='all'||on<=B.on){if(!nu){B.del=gone;E.forEach(x=>{if(mine(x)&&!x.del)x.del=gone});return E}
    const k=Math.round((Date.parse(nu.on)-Date.parse(on))/864e5),{cm,log}=B;for(const q in B)delete B[q];Object.assign(B,nu,{id,on:k?xpShift1(old.on,k):old.on,by:old.by,at:old.at},cm?{cm}:{},log?{log}:{});
    if(B.on!==old.on||(B.rep||{}).e!==old.rep.e)move(E.filter(mine),old,B,id);return E}
  B.rep={...old.rep,until:xpShift1(on,-1)};const L=E.filter(x=>mine(x)&&was(x)>=on);
  if(!nu){L.forEach(x=>{if(!x.del)x.del=gone});return E}
  const N={...nu,id:nid,by,at};delete N.rof;delete N.cm;delete N.log;if(N.rep)N.rep={...N.rep,until:nu.rep.until||old.rep.until||''};move(L.filter(x=>was(x)>on),{...old,on},N,nid);return [...E.filter(x=>!(mine(x)&&was(x)===on)),N]}
const xpWhen=(a,b)=>(b.on||'').localeCompare(a.on||'')||(b.at||0)-(a.at||0);
// what one person's part comes to, in pesos, and a list of them added up by any key
const xpMine=(e,who,all)=>e.k==='pay'?0:(xpParts(e,all)[who]||0)*xpR(e)*(e.rf?-1:1);
function xpBy(L,key,who,all){const o={};for(const e of L){if(e.k==='pay'||e.del)continue;const k=key(e),v=who?xpMine(e,who,all):e.v*xpR(e)*(e.rf?-1:1);if(v)xpAdd(o,k,v)}return o}

// ---- one line typed or said: "Ramen 4500 yen paid by Ana split with Luis yesterday" ----
const XCUR=[['JPY',/jpy|yen(?:es)?/],['CNY',/cny|rmb|yuan(?:es)?|kuai/],['HKD',/hkd|hk\$/],['MOP',/mop/],['USD',/us\$|usd|dollars?|dolar(?:es)?/],['EUR',/eur(?:os?)?|€/],['COP',/cop|pesos?/],['¥',/¥/],['$',/\$/]];
const XCURX='jpy|yen(?:es)?|cny|rmb|yuan(?:es)?|kuai|hkd|hk\\$|mop|us\\$|usd|dollars?|dolar(?:es)?|eur(?:os?)?|cop|pesos?|€|¥|\\$';
// a sum typed as it comes: "4500+1200", "3 x 850", "(120+30)/2"
function xpCalc(s){const t=String(s).toLowerCase().replace(/[×x]/g,'*').replace(/÷/g,'/').replace(/\s+/g,'').match(/[\d.,]+(?:mil|k|m(?![a-z]))?|[-+*/()]/g);if(!t||t.join('')!==String(s).toLowerCase().replace(/[×x]/g,'*').replace(/÷/g,'/').replace(/\s+/g,''))return null;let i=0;
  const num=()=>{if(t[i]==='('){i++;const v=add();if(t[i]!==')')return NaN;i++;return v}if(t[i]==='-'){i++;return -num()}const v=parseAmt(t[i++]);return typeof v==='number'?v:NaN};
  const mul=()=>{let v=num();while(t[i]==='*'||t[i]==='/')v=t[i++]==='*'?v*num():v/num();return v};
  const add=()=>{let v=mul();while(t[i]==='+'||t[i]==='-')v=t[i++]==='+'?v+mul():v-mul();return v};
  const v=add();return i===t.length&&Number.isFinite(v)?v:null}
const XMON='jan(?:uary)?|ene(?:ro)?|feb(?:ruary|rero)?|mar(?:ch|zo)?|apr(?:il)?|abr(?:il)?|may(?:o)?|jun(?:e|io)?|jul(?:y|io)?|aug(?:ust)?|ago(?:sto)?|sep(?:tember|tiembre)?|oct(?:ober|ubre)?|nov(?:ember|iembre)?|dec(?:ember)?|dic(?:iembre)?';
const xpMon=s=>({jan:1,ene:1,feb:2,mar:3,apr:4,abr:4,may:5,jun:6,jul:7,aug:8,ago:8,sep:9,oct:10,nov:11,dec:12,dic:12})[s.slice(0,3)];
// o: people [{id,name}], me, today, start (the trip's first date), days (how many), curOn(date) = the currency of the city that day
function xpParse(text,o){let s=' '+String(text||'').replace(/\s+/g,' ').trim()+' ',n=xpPlain(s);const out={ti:'',v:null,cur:null,pay:o.me,w:null,on:null,cat:'other',found:{}};
  const cut=m=>{s=s.slice(0,m.index)+' '+s.slice(m.index+m[0].length);n=n.slice(0,m.index)+' '+n.slice(m.index+m[0].length)};
  // the names of the trip, and "me"
  const who={me:o.me,i:o.me,yo:o.me,mi:o.me,mine:o.me};for(const p of o.people){const k=xpPlain(p.name).trim();if(k){who[k]=p.id;const f=k.split(' ')[0];if(!(f in who))who[f]=p.id}}
  const nm=Object.keys(who).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[^a-z0-9 ]/g,'\\$&')).join('|'),NM=`(?:${nm})(?![a-z0-9])`,LS=`${NM}(?:\\s*(?:,|and|y|e|&|\\+)\\s*${NM})*`,ALL='(?:all|everyone|everybody|all of us|todos|todas)(?![a-z])';
  const list=x=>[...x.matchAll(new RegExp(`(?<![a-z0-9])${NM}`,'g'))].map(m=>who[m[0]]),try1=(...rx)=>{for(const r of rx){const m=n.match(new RegExp(r));if(m){cut(m);return m}}return null};
  // "Juan paid me 50000", "I sent Dani 20 usd", "pagué 20000 a Dani": money from one person to another
  const AMT=`[\\d.,]+(?:\\s?(?:millones|mil|k|m)(?![a-z]))?(?:\\s?(?:${XCURX})(?![a-z]))?`,SENT='(?:paid|pays|sent|gave|repaid|settled with|pago|paga|envio|mando|transfirio|devolvio|abono|dio)',MINE='(?:pague|envie|mande|transferi|devolvi|abone|di)',swap=(m,keep)=>{s=s.slice(0,m.index)+' '+keep+' '+s.slice(m.index+m[0].length);n=n.slice(0,m.index)+' '+xpPlain(keep)+' '+n.slice(m.index+m[0].length)};
  const P2=(rx,f,t,k)=>{if(out.kind)return;const m=n.match(new RegExp(rx));if(!m)return;const from=f?who[m[f]]:o.me,to=t?who[m[t]]:o.me;if(!from||!to||from===to)return;swap(m,k?s.slice(m.index,m.index+m[0].length).match(new RegExp(AMT,'i'))[0]:'');out.kind='pay';out.from=from;out.to=to};
  P2(`(?<![a-z0-9])(${NM})\\s+me\\s+${SENT}(?![a-z])`,1,0);P2(`(?<![a-z0-9])(${NM})\\s+(?:le\\s+)?${SENT}\\s+(?:back\\s+)?(?:a\\s+|to\\s+)?(${NM})(?:\\s+back(?![a-z]))?`,1,2);P2(`(?<![a-z0-9])(${NM})\\s+(?:le\\s+)?${SENT}\\s+${AMT}\\s+(?:a|to)\\s+(${NM})`,1,2,1);
  P2(`(?<![a-z])(?:le\\s+)?(?:${MINE}|paid|sent|repaid)\\s+(?:a\\s+)?(${NM})(?:\\s+back(?![a-z]))?`,0,1);P2(`(?<![a-z])(?:le\\s+)?${MINE}\\s+${AMT}\\s+a\\s+(${NM})`,0,1,1);P2(`(?<![a-z])(?:paid|sent)\\s+${AMT}\\s+to\\s+(${NM})`,0,1,1);
  // "I owe Dani 2000 yen for ramen", "Juan me debe 30 mil": the other one paid for it
  const OW=(rx,d,c)=>{if(out.kind)return;const m=n.match(new RegExp(rx));if(!m)return;const a=d?who[m[d]]:o.me,b=c?who[m[c]]:o.me;if(!a||!b||a===b)return;cut(m);out.kind='owe';out.pay=b;out.w=[a];out.found.pay=out.found.w=1};
  OW(`(?<![a-z0-9])(${NM})\\s+me\\s+debe(?![a-z])`,1,0);OW(`(?<![a-z0-9])(${NM})\\s+(?:le\\s+)?(?:owes?|debe|debo)\\s+(?:a\\s+)?(${NM})`,1,2);OW(`(?<![a-z])(?:le\\s+)?debo\\s+(?:a\\s+)?(${NM})`,0,1);
  let m=out.kind?null:try1(`(?<![a-z])(?:paid by|pagado por|pagada por|la pago|lo pago|pago|pays|paga)\\s+(${LS})`,`(?<![a-z0-9])(${LS})\\s+(?:paid|pago|pague|pays|paga)(?![a-z])`);
  if(m){out.pay=list(m[1])[0];out.found.pay=1}else if(!out.kind&&(m=try1('(?<![a-z])(?:pague|i paid|my treat|invito yo)(?![a-z])')))out.found.pay=1;
  const every=o.people.map(p=>p.id);
  if(out.kind);else if((m=try1(`(?<![a-z])(?:(?:split|divided?|shared?|dividid[oa]|partid[oa])\\s+)?(?:between|among|entre)\\s+(${ALL}|${LS})`)))out.w=/^(all|every|tod)/.test(m[1])?every:list(m[1]);
  else if((m=try1(`(?<![a-z])(?:split\\s+with|dividid[oa]\\s+con|shared\\s+with|with|con)\\s+(${ALL}|${LS})`)))out.w=/^(all|every|tod)/.test(m[1])?every:[...new Set([out.pay,...list(m[1])])];
  else if((m=try1(`(?<![a-z])(?:only\\s+for|just\\s+for|solo\\s+para|only|just|solo|for|para)\\s+(${ALL}|${LS})`)))out.w=/^(all|every|tod)/.test(m[1])?every:list(m[1]);
  else if((m=try1(`(?<![a-z])${ALL}`)))out.w=every;
  if(out.w)out.found.w=1;if(!out.kind)try1('(?<![a-z])(?:split|equally|dividido|dividida|por igual|a medias)(?![a-z])');
  // the date
  const shift=(iso,k)=>{const d=new Date(iso+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+k);return d.toISOString().slice(0,10)};
  if((m=try1('(?<![a-z])(?:day before yesterday|anteayer|antier)(?![a-z])')))out.on=shift(o.today,-2);else if((m=try1('(?<![a-z])(?:yesterday|ayer)(?![a-z])')))out.on=shift(o.today,-1);else if((m=try1('(?<![a-z])(?:today|hoy)(?![a-z])')))out.on=o.today;
  else if((m=try1('(?<![a-z0-9])(?:day|dia|d)\\s?(\\d{1,2})(?![\\d.,])'))){if(o.start)out.on=shift(o.start,+m[1]-1)}
  else if((m=try1(`(?<![a-z0-9.,])(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:de\\s+|of\\s+)?(${XMON})(?![a-z])`,`(?<![a-z])(${XMON})\\s+(\\d{1,2})(?![\\d.,])`))){
    const day=+(/^\d/.test(m[1])?m[1]:m[2]),mo=xpMon(/^\d/.test(m[1])?m[2]:m[1]),y=+(o.start||o.today).slice(0,4),mk=q=>q+'-'+String(mo).padStart(2,'0')+'-'+String(day).padStart(2,'0');
    // the year that leaves it nearest to today
    out.on=[y-1,y,y+1].map(mk).sort((a,b)=>Math.abs(Date.parse(a)-Date.parse(o.today))-Math.abs(Date.parse(b)-Date.parse(o.today)))[0]}
  if(out.on)out.found.on=1;
  // the amount: the one with a currency beside it, else the largest number there is
  const E='\\(?\\d[\\d.,]*(?:\\s?(?:millones|mil|k|m)(?![a-z]))?(?:\\s*[-+*x×/]\\s*\\(?\\d[\\d.,]*(?:\\s?(?:mil|k)(?![a-z]))?\\)?)*',C=[...n.matchAll(new RegExp(`(?<![a-z0-9.,])(?:(${XCURX})\\s?)?(${E})(?:\\s?(${XCURX})(?![a-z]))?`,'g'))]
    .map(m=>{const raw=m[2].replace(/[.,]+$/,''),v=xpCalc(raw)??(x=>typeof x==='number'?x:null)(parseAmt(raw));return {m,v,c:m[3]||m[1]}}).filter(x=>x.v>0);
  const A=C.filter(x=>x.c).pop()||C.sort((a,b)=>b.v-a.v)[0];
  if(A){out.v=A.v;cut(A.m);if(A.c){const k=(XCUR.find(([,r])=>r.test(A.c))||[])[0],here=o.curOn&&o.curOn(out.on||o.today);out.cur=k==='¥'?(here==='JPY'?'JPY':'CNY'):k==='$'?(A.v>=1000?'COP':'USD'):k;out.found.cur=1}}
  if(!out.cur)out.cur=(o.curOn&&o.curOn(out.on||o.today))||o.cur||'COP';if(out.v!=null)out.v=xpRound(out.v,out.cur);
  let ti=s.replace(/\s+/g,' ').trim().replace(/^(?:[-–:,.]|paid |pagu[eé] |for |de |del |por |para |en |at |the )+/i,'').replace(/(?:[-–:,.]| for| de| por| para| en| el| at| on| and| y| with| con| of| to| a)+$/i,'').trim();
  out.cat=xpCat(ti);out.ti=ti?ti[0].toUpperCase()+ti.slice(1):'';return out}

// ---- Splitwise's own file, in and out ----
function xpCSVrows(t){const R=[];let r=[],f='',q=false;t=String(t).replace(/^\ufeff/,'');for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===','){r.push(f);f=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;r.push(f);f='';if(r.some(x=>x.trim()))R.push(r);r=[]}else f+=c}
  r.push(f);if(r.some(x=>x.trim()))R.push(r);return R}
const XSW=[[/food|dining|grocer|comida|restauran|supermerc/,'food'],[/liquor|alcohol|licor/,'drink'],[/hotel|rent|alquiler/,'stay'],[/taxi|bus|train|transport|car|gas|parking|bicycle|tren/,'ride'],[/plane|avi/,'flight'],[/entertain|movie|music|sport|game|entreten/,'place'],[/cloth|electronic|gift|household|ropa|regalo/,'shop'],[/phone|tv|internet|tel/,'sim'],[/medical|insurance|medic|seguro/,'health']];
// the people named in the file, then what each row is: a row holds the balance it left each person (what they paid less their part)
// a place of the plan, by a name short enough for a list; one that is only a link is its kind and its city
function xpTitle(i){const s=String(i.title||'').split(' · ★')[0].split(' | ')[0].trim(),c=T.cities.find(c=>c.id===i.city);return /^https?:/i.test(s)?(i.kind==='stay'?'Hotel':XCAT[XCATK[i.kind]||'other'][0])+(c?' in '+c.name:''):s}
function xpImport(text){const R=xpCSVrows(text);const h=R.findIndex(r=>r.length>5&&/date|fecha/i.test(r[0])&&/cost|costo|coste|importe/i.test(r[3]));if(h<0)return null;const names=R[h].slice(5).map(x=>x.trim());
  const rows=R.slice(h+1).map(r=>({on:(r[0]||'').trim(),ti:(r[1]||'').trim(),sw:(r[2]||'').trim(),v:parseFloat(String(r[3]).replace(/,/g,'')),cur:(r[4]||'COP').trim().toUpperCase(),n:names.map((_,k)=>parseFloat(String(r[5+k]||0).replace(/,/g,''))||0)})).filter(r=>/^\d{4}-\d\d-\d\d/.test(r.on)&&r.v)
    // below zero: money that came back
    .map(r=>r.v<0?{...r,v:-r.v,n:r.n.map(x=>-x),rf:1}:r);
  return {names,rows}}
// map: for each name of the file, the person of the trip it is (null leaves that person's part out of the file: the row is skipped)
function xpImported(I,map,by,at){const out=[],seen={};let skip=0;for(const r of I.rows){const sig=[r.on.slice(0,10),r.ti,r.rf?-r.v:r.v,r.cur,...r.n.map(x=>r.rf?-x||0:x)].join('|');seen[sig]=(seen[sig]||0)+1;
    if(r.n.some((x,k)=>x&&!map[k])){skip++;continue}const id='sw'+xpHash(sig+'#'+seen[sig]).toString(36),b={id,ti:r.ti,cur:r.cur,on:r.on.slice(0,10),by,at,src:'splitwise',...(r.rf?{rf:1}:{})},c=r.cur;
    const pos=r.n.map((x,k)=>[map[k],x]).filter(x=>x[1]>0),neg=r.n.map((x,k)=>[map[k],-x]).filter(x=>x[1]>0);
    if(/^(payment|pago)$/i.test(r.sw)&&pos.length===1&&neg.length===1){out.push({...b,k:'pay',from:pos[0][0],to:neg[0][0],v:r.v,how:''});continue}
    if(!pos.length){skip++;continue}
    // the others' parts are what they were left owing; those who paid share the rest
    const rest=xpRound(r.v-neg.reduce((s,x)=>s+x[1],0),c),mine=rest>0?xpShare(rest,Object.fromEntries(pos.map(x=>[x[0],1])),c):{},w={},pay={};for(const [k,x] of neg)w[k]=xpRound(x,c);for(const [k,x] of pos){if(mine[k])w[k]=mine[k];pay[k]=xpRound(x+(mine[k]||0),c)}
    const vs=Object.values(w),eq=vs.length&&Math.max(...vs)-Math.min(...vs)<=1.01/10**xpDec(c);
    out.push({...b,k:'exp',v:r.v,cat:(XSW.find(([x])=>x.test(xpPlain(r.sw)))||[])[1]||xpCat(r.ti),pay,mode:eq?'eq':'ex',w:eq?Object.fromEntries(Object.keys(w).map(k=>[k,1])):w})}
  return {out,skip}}
const xpQ=s=>/[",\n]/.test(String(s))?'"'+String(s).replace(/"/g,'""')+'"':String(s);
function xpExport(L,people,all){const F=(v,c)=>v.toFixed(xpDec(c)),R=[['Date','Description','Category','Cost','Currency',...people.map(p=>p.name)]];
  for(const e of [...L].filter(e=>!e.del).sort((a,b)=>xpWhen(b,a))){const c=e.cur||'COP',s=e.rf?-1:1;
    if(e.k==='pay'){R.push([e.on||'','Payment'+(e.note?' · '+e.note:''),'Payment',F(e.v,c),c,...people.map(p=>F(p.id===e.from?e.v:p.id===e.to?-e.v:0,c))]);continue}
    const q=xpParts(e,all);R.push([e.on||'',e.ti,(XCAT[e.cat]||XCAT.other)[0],F(s*e.v,c),c,...people.map(p=>F(s*((e.pay[p.id]||0)-(q[p.id]||0)),c))])}
  return '\ufeff'+R.map(r=>r.map(xpQ).join(',')).join('\r\n')+'\r\n'}

// ---- a receipt that was read: the total, the shop, the date and the lines that end in a price ----
function xpReceipt(text){const L=String(text).split(/\n+/).map(l=>l.replace(/\s+/g,' ').trim()).filter(Boolean),num=l=>[...l.matchAll(/[¥￥$€]?\s?(\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)(?!\d|:|%)/g)].map(m=>parseAmt(m[1].replace(/\s/g,''))).filter(v=>typeof v==='number'&&v>0),low=l=>xpPlain(l);
  const TOT=/合\s?計|合\s?计|总\s?计|總\s?計|实\s?付|實\s?付|应\s?付|\btotal\b|amount due|a pagar|importe/,SUB=/小\s?計|小\s?计|sub ?-?total/,TAX=/税|\btax\b|\biva\b/,PAID=/お釣|釣銭|找零|change|cambio|cash|現金|现金|efectivo|visa|master|card|tarjeta|tel|電話|电话|no\.|#/;
  let tot=null;for(const l of L){const x=low(l);if(TOT.test(x)&&!SUB.test(x)){const v=num(l);if(v.length)tot=Math.max(tot||0,...v)}}
  const items=[];for(const l of L){const x=low(l);if(TOT.test(x)||SUB.test(x)||TAX.test(x)||PAID.test(x))continue;const m=l.match(/^(.*?\p{L}.*?)\s+[¥￥$€]?\s?(\d[\d.,]*)\s*(?:円|元|¥)?\s*[*※A-Z]?$/u);if(m){const v=parseAmt(m[2]);if(typeof v==='number'&&v>0&&(tot==null||v<=tot))items.push({n:m[1].replace(/[^\p{L}\p{N}\s.&'()-]/gu,'').trim(),v})}}
  let tax=null;for(const l of L)if(TAX.test(low(l))&&!TOT.test(low(l))&&!/税込|内税|内消費税/.test(l)){const v=num(l.replace(/\d+\s?%/g,''));if(v.length)tax=Math.min(...v)}
  if(tot==null&&items.length)tot=Math.max(...items.map(i=>i.v),items.reduce((s,i)=>s+i.v,0));
  const all=L.join(' '),d=all.match(/(20\d\d)\s?[-/.年]\s?(\d{1,2})\s?[-/.月]\s?(\d{1,2})/),shop=L.find(l=>/\p{L}{3,}/u.test(l)&&!/receipt|recibo|factura|領収|レシート|invoice/i.test(l));
  const cur=/円|税込|領収|合計/.test(all)?'JPY':/元|合计|总计|实付/.test(all)?'CNY':/€/.test(all)?'EUR':null;
  return {tot,tax,items,shop:shop?shop.slice(0,40):'',on:d?d[1]+'-'+d[2].padStart(2,'0')+'-'+d[3].padStart(2,'0'):null,cur}}
