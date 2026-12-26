// ---------- Split: the shared money of the trip, on its own tab (the sums are in money.js) ----------
// Left on a computer: a line to type what was paid, and the list, the totals and what has happened. Right, or on top on a phone: what you
// are owed, the lines of who owes whom, drawn like the metro, and each person. Everything opens in the side panel.
const XP={v:'exp',q:'',f:'',cat:'',who:'',g:0,per:'',day:'',D:null,S:null,I:null,files:[],n:60,cur:'COP',seen:0,mark:0,st:null};
try{XP.cur=localStorage.getItem('trip-xcur')||'COP';XP.seen=+localStorage.getItem('trip-xseen')||0}catch(e){}
const XPC=[KIND.train.v,KIND.flight.v,KIND.place.v,KIND.stay.v,KIND.food.v,CCOL[0]];
const XPCUR=['COP','JPY','CNY','USD','EUR','HKD','MOP','KRW','TWD','GBP'],XPUNIT={JPY:'yen',CNY:'yuan'};
const XPHOW=['Cash','Nequi','Bre-B','Bank transfer','Card'];
const XPLAND={Japan:'JPY',China:'CNY','Hong Kong':'HKD',Macau:'MOP',Korea:'KRW','South Korea':'KRW',Taiwan:'TWD'};
const xpAllP=()=>T.people.map(p=>p.id),xpSet=()=>T.split||{};
const xpCol=id=>id==='pot'?'var(--faint)':XPC[Math.max(0,T.people.findIndex(p=>p.id===id))%XPC.length];
const xpName=(id,low)=>id==='pot'?(low?'the pot':'The pot'):id===ME?(low?'you':'You'):pname(id);
const xpAv=(id,s,x='')=>id==='pot'?`<span class="av owpot" title="The pot" style="width:${s}px;height:${s}px;${x}">${ic('wallet',Math.round(s*.5),2)}</span>`:av(id,s,x);
const xpNames=(ids,low)=>{const n=ids.map((k,j)=>xpName(k,low||j>0));return n.length<2?n.join(''):n.slice(0,-1).join(', ')+' and '+n[n.length-1]};
const xpF=(v,c='COP')=>{const a=Math.abs(v),d=xpDec(c),r=Math.round(a*10**d)/10**d;return r.toLocaleString('en-US',{minimumFractionDigits:r%1?d:0,maximumFractionDigits:d})};
const xpM=(v,c='COP')=>xpF(v,c)+' '+(XPUNIT[c]||c);
// pesos in the money the balances are shown in
const xpTo=cop=>cop/rate(XP.cur),xpB=cop=>xpM(xpTo(cop),XP.cur);
const xpDayN=iso=>iso?Math.round((Date.parse(iso)-Date.parse(T.start))/864e5)+1:null;
const xpInTrip=iso=>{const n=xpDayN(iso);return n>=1&&n<=tripDays()};
const xpCurOn=iso=>{if(!xpInTrip(iso))return 'COP';const c=cityOnDay(xpDayN(iso));return c&&XPLAND[c.country]||'COP'};
const xpDate=(iso,o={weekday:'short',day:'numeric',month:'short'})=>{const d=new Date(iso+'T00:00:00Z'),y=iso.slice(0,4)!==String(new Date().getFullYear())&&iso.slice(0,4)!==T.start.slice(0,4);return d.toLocaleDateString('en-GB',{...o,...(y?{year:'numeric'}:{}),timeZone:'UTC'}).replace(',','')};
const xpFind=id=>xpAll().find(e=>e.id===id)||(T.exp||[]).find(e=>e.id===id);
const xpPayers=e=>Object.keys(e.pay||{}).filter(k=>+e.pay[k]);

// ---- where everyone stands ----
// L everything that counts, N each one's balance in pesos, M the payments that settle it ({from,to,v,cur}, v in cur)
function xpState(){const all=xpAllP(),L=xpAll(),N=xpNet(L,all),S=xpSet(),mv=S.simp===false?(x)=>xpPairs(x,all):x=>xpMoves(xpNet(x,all));let M;
  if(S.apart){M=[];const C=new Set(L.map(e=>e.cur||'COP'));for(const c of C){const one=L.filter(e=>(e.cur||'COP')===c).map(e=>({...e,cur:'COP',r:1})),tol=.6/10**xpDec(c);
      (S.simp===false?xpPairs(one,all,tol):xpMoves(xpNet(one,all),tol)).forEach(m=>M.push({...m,cur:c,cop:m.v*rate(c)}))}M.sort((a,b)=>b.cop-a.cop)}
  else M=mv(L).map(m=>({...m,cop:m.v,v:xpTo(m.v),cur:XP.cur})).filter(m=>m.v>=.5/10**xpDec(m.cur));
  return XP.st={all,L,N,M}}
// what is mine between people, one amount for each currency; what the pot still holds of mine stands apart
function xpHead({M}){const h={};let pot=0;for(const m of M){const s=m.to===ME?1:m.from===ME?-1:0;if(!s)continue;if(m.from==='pot'||m.to==='pot')pot+=s*m.cop;else xpAdd(h,m.cur,s*m.v)}
  return {h:Object.entries(h).sort((a,b)=>Math.abs(b[1])*rate(b[0])-Math.abs(a[1])*rate(a[0])),pot}}

// ---- the lines of who owes whom ----
// like the metro: who pays on the left, who gets on the right, a line as thick as the debt, and dashes that run towards who gets it
function xpMap({M,N,all}){const W=PH()?343:400,ids=[...all,...(N.pot&&(Math.abs(N.pot.v)>1||xpSet().pot)?['pot']:[])],out=new Set(M.map(m=>m.from)),inn=new Set(M.map(m=>m.to)),P={};
  const st=(id,x,y,w)=>{P[id]={x,y,w}};
  if(!M.length){const y=46,g=(W-88)/Math.max(1,ids.length-1);ids.forEach((k,j)=>st(k,ids.length<2?W/2:44+j*g,y,''));
    return `<svg class="owm" viewBox="0 0 ${W} 104" role="img" aria-label="Nobody owes anything"><path d="M${P[ids[0]].x} ${y}H${P[ids[ids.length-1]].x}" stroke="var(--ok)" stroke-width="8" stroke-linecap="round"/>${ids.map(k=>xpStop(k,P[k])).join('')}</svg>`}
  const A=ids.filter(k=>out.has(k)&&!inn.has(k)),B=ids.filter(k=>inn.has(k)&&!out.has(k)),C=ids.filter(k=>out.has(k)&&inn.has(k)),E=ids.filter(k=>!out.has(k)&&!inn.has(k)),rows=Math.max(A.length,B.length,1),G=88,top=34;
  const put=(L,x)=>L.forEach((k,j)=>st(k,x,top+(rows===1?0:L.length===1?(rows-1)*G/2:j*(rows-1)*G/(L.length-1)),''));put(A,44);put(B,W-44);
  let y=top+(rows-1)*G;if(C.length||E.length){y+=G;[...C,...E].forEach((k,j,L)=>st(k,W/2+(j-(L.length-1)/2)*96,y,''))}
  const H=y+58,mx=Math.max(...M.map(m=>m.cop)),wd=m=>Math.max(5,Math.min(16,16*Math.sqrt(m.cop/mx)));
  // lines at the same station run side by side
  const lane=(L,key)=>{const o=new Map();for(const id of ids){const x=L.filter(m=>m[key]===id).sort((a,b)=>P[a[key==='from'?'to':'from']].y-P[b[key==='from'?'to':'from']].y),w=x.reduce((s,m)=>s+wd(m)+2,-2);let q=-w/2;for(const m of x){o.set(m,q+wd(m)/2);q+=wd(m)+2}}return o},la=lane(M,'from'),lb=lane(M,'to');
  const lines=M.map((m,j)=>{const a=P[m.from],b=P[m.to],lv=a.y===b.y,y1=a.y+(lv?(la.get(m)+lb.get(m))/2:la.get(m)),y2=lv?y1:b.y+lb.get(m),mid=C.includes(m.from)||C.includes(m.to),s=b.x>=a.x?1:-1,dy=Math.abs(y2-y1),L=Math.abs(b.x-a.x),dg=Math.min(dy,L-52),fr=M.filter(x=>x.from===m.from).length===1,to=M.filter(x=>x.to===m.to).length===1;
    // level, down the slope, level again: the slope sits by the end that has only this line
    const x1=fr||!to?(L-dg)*(dy>2&&fr&&!to?.62:.5):(L-dg)*.38,p=[[a.x,y1],[a.x+s*x1,y1],[a.x+s*(x1+dg),y2],[b.x,y2]];
    const q=(u,v,r)=>{const d=Math.hypot(v[0]-u[0],v[1]-u[1])||1,t=Math.min(r,d/2)/d;return [u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t]},R=z=>z.map(n=>n.toFixed(1)).join(' ');
    const d=dy<2?`M${R(p[0])}L${R(p[3])}`:`M${R(p[0])}L${R(q(p[1],p[0],16))}Q${R(p[1])} ${R(q(p[1],p[2],16))}L${R(q(p[2],p[1],16))}Q${R(p[2])} ${R(q(p[2],p[3],16))}L${R(p[3])}`;
    const tx=xpF(m.v,m.cur),w=tx.length*8+22,at=dy<2?[(a.x+b.x)/2,y1]:mid?[(p[1][0]+p[2][0])/2,(y1+y2)/2]:fr&&!to?[a.x+s*Math.max(26+w/2,(26+x1)/2),y1]:to&&!fr?[b.x-s*Math.max(26+w/2,(26+L-x1-dg)/2),y2]:[(p[1][0]+p[2][0])/2,(y1+y2)/2];
    return {l:`<g class="owl" data-act="xpgo" data-m="${j}" tabindex="0" role="button" aria-label="${esc(xpOwes(m))}, settle it"><path d="${d}" class="owhit"/><path d="${d}" stroke="${xpCol(m.from)}" stroke-width="${wd(m).toFixed(1)}"/><path d="${d}" class="owrun" /></g>`,
      t:`<g class="owv" data-act="xpgo" data-m="${j}" transform="translate(${at.map(n=>n.toFixed(1)).join(' ')})"><rect x="${-w/2}" y="-13" width="${w}" height="26" rx="13"/><text y="4.5">${tx}</text></g>`}});
  return `<svg class="owm" viewBox="0 0 ${W} ${H}" role="group" aria-label="Who owes whom">${lines.map(x=>x.l).join('')}${ids.map(k=>xpStop(k,P[k])).join('')}${lines.map(x=>x.t).join('')}</svg>`}
function xpStop(id,p){const i=T.people.findIndex(x=>x.id===id),pc=PCOL[Math.max(0,i)%PCOL.length];
  return `<g class="ows${XP.who===id?' on':''}" data-act="xpwho" data-w="${id}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})" tabindex="0" role="button" aria-label="Only what ${esc(xpName(id,1))} took part in"><circle r="20" fill="${id==='pot'?'var(--ink-3)':pc[0]}"/>${id==='pot'?`<g transform="translate(-9 -9)" color="var(--bg)">${ic('wallet',18,2)}</g>`:`<text class="owsl" y="5.5" fill="${pc[1]}">${esc(pname(id).slice(0,1).toUpperCase())}</text>`}<text class="owsn" y="39">${esc(xpName(id))}</text></g>`}
const xpOwes=m=>m.from==='pot'?`The pot has ${xpM(m.v,m.cur)} of ${m.to===ME?'yours':pname(m.to)+'’s'}`:`${xpName(m.from)} owe${m.from===ME?'':'s'} ${xpName(m.to,1)} ${xpM(m.v,m.cur)}`;

// ---- the dark card: the number, the lines, and each person ----
function xpCard(s){const H=xpHead(s),[c,v]=H.h[0]||[xpSet().apart?'COP':XP.cur,0],big=xpF(v,c);
  return `<header class="shh owh"><div class="owt"><span>${v>0?'You get back':v<0?'You owe':s.L.length?'You are even':'Nothing spent yet'}</span><button class="ib" data-act="panel" data-p="xpset" aria-label="Split settings" title="Split settings">${ic('gear',17,2)}</button><button class="ib" data-act="xpnew" aria-label="Add an expense" title="Add an expense">${ic('plus',18,2.4)}</button></div>
    <div class="shn"><b class="${big.length<=9?'xl':''}">${big}</b><button class="lkp" data-act="xpcur" aria-label="Show the balances in another currency">${XPUNIT[c]||c}${ic('down',11,2.6)}</button></div>
    ${H.h.length>1?`<div class="owx">${H.h.slice(1).map(([k,x])=>`<span>${x>0?'+':'−'}${xpM(x,k)}</span>`).join('')}</div>`:''}
    ${xpMap(s)}</header>`}
function xpBody(s){const S=xpSet(),{N,M,L,all}=s;let h='';
  const td=xpToday();if(xpInTrip(td)){const v=xpBy(L.filter(e=>e.on===td&&!['flight','train','stay'].includes(e.cat)),()=>'d',ME,all).d||0,b=T.dayBudget||450000;
    h+=`<div class="sl">Today</div><div class="shpr"><span class="owi" style="--k:var(--accent)">${ic('sun',18,2)}</span><div><b>${xpB(Math.abs(b-v))} ${v>b?'over':'left'}</b><span class="shpb2"><i style="width:${Math.min(100,v/b*100).toFixed(1)}%;background:var(--accent)"></i></span></div><span class="shpv"><b>${xpB(v)}</b><small>of ${xpB(b)}</small></span></div>`}
  if(M.length)h+=`<div class="sl">To settle up</div>${M.map((m,j)=>`<div class="owd"><span class="owp2">${xpAv(m.from,32)}${xpAv(m.to,32)}</span><span class="owdt"><b>${xpM(m.v,m.cur)}</b><small>${m.from==='pot'?`the pot gives back to ${esc(xpName(m.to,1))}`:`${esc(xpName(m.from))} ${m.from===ME?'pay':'pays'} ${esc(xpName(m.to,1))}`}</small></span>${m.to===ME&&m.from!=='pot'?`<button class="ib" data-act="xpnudge" data-m="${j}" aria-label="Remind ${esc(pname(m.from))}" title="Remind ${esc(pname(m.from))}">${ic('send',16,2)}</button>`:''}<button class="sec sm" data-act="xpgo" data-m="${j}">${m.from===ME?'Pay':'Settle'}</button></div>`).join('')}${M.length>1?`<button class="sec owall" data-act="xpsettleall">${ic('check',15,2.4)}Settle everything</button>`:''}`;
  else if(L.length)h+=`<div class="shev">${ic('check',18,2.6)}Everyone is even</div>`;
  if(L.some(e=>e.k!=='pay')){const P=all.map(k=>N[k]),mx=Math.max(1,...P.map(n=>Math.max(n.paid,n.share)))*1.02;
    h+=`<div class="sl">Paid, against their part</div>${P.map(n=>`<button class="shpr owper${XP.who===n.id?' on':''}" data-act="xpwho" data-w="${n.id}" aria-pressed="${XP.who===n.id}">${av(n.id,36)}<div><b>${esc(xpName(n.id))}</b><span class="shpb2"><i style="width:${(Math.max(0,n.paid)/mx*100).toFixed(1)}%;background:${xpCol(n.id)}"></i><s style="left:${(Math.max(0,n.share)/mx*100).toFixed(1)}%"></s></span></div><span class="shpv"><b>${xpF(xpTo(n.paid),XP.cur)}</b><small>of ${xpF(xpTo(n.share),XP.cur)}</small></span></button>`).join('')}`;
    // whoever is furthest behind pays next, so nobody has to settle
    const nx=[...P].sort((a,b)=>a.v-b.v)[0];if(nx&&nx.v<-1&&all.length>1)h+=`<div class="ownext">${av(nx.id,24)}<span><b>${esc(xpName(nx.id))}</b> pay${nx.id===ME?'':'s'} next</span></div>`}
  if(S.pot){const n=N.pot,left=n?-n.v:0;h+=`<div class="sl">The pot</div><div class="owd">${xpAv('pot',36)}<span class="owdt"><b>${left<0?'−':''}${xpB(left)}</b><small>${left<0?'spent more than was put in':'left in it'}</small></span><button class="sec sm" data-act="xpput">Put in</button></div>`}
  h+=`<div class="sl">Group note</div><button class="owboard" data-act="xpboard">${S.board?esc(S.board):'<span>Who booked what, what you agreed on</span>'}</button>`;
  return `<div class="owb">${h}</div>`}

// ---- the line you type in ----
const xpCtx=()=>({people:T.people,me:ME,today:xpToday(),start:T.start,curOn:xpCurOn});
const xpDefW=()=>{const S=xpSet(),d=S.def;if(d&&d.w&&Object.keys(d.w).some(k=>d.w[k]>0&&xpAllP().includes(k)))return {mode:'sh',w:Object.fromEntries(xpAllP().filter(k=>d.w[k]>0).map(k=>[k,d.w[k]]))};return {mode:'eq',w:Object.fromEntries(xpAllP().map(k=>[k,1]))}};
function xpFromLine(t){const p=xpParse(t,xpCtx()),d=p.w?{mode:'eq',w:Object.fromEntries(p.w.map(k=>[k,1]))}:xpDefW();
  return {id:uid(),k:'exp',ti:p.ti||(XCAT[p.cat]||XCAT.other)[0],v:p.v,cur:p.cur,r:rate(p.cur),on:p.on||xpToday(),cat:p.cat,pay:p.v!=null?{[p.pay]:p.v}:{},...d,by:ME,at:Date.now(),payer:p.pay}}
function xpHeard(){const t=XP.q.trim();if(!t)return '';const e=xpFromLine(t),C=XCAT[e.cat],who=Object.keys(e.w),all=who.length===xpAllP().length;
  return `<span class="owk"><i style="--k:${C[2]}">${ic(C[1],13,2.2)}</i>${esc(e.ti)}</span><span class="owk${e.v==null?' no':''}">${e.v==null?'how much?':xpM(e.v,e.cur)}</span><span class="owk">${esc(xpName(e.payer))} paid</span><span class="owk">${all?(e.mode==='sh'?'your usual split':'split by '+who.length):'for '+esc(xpNames(who,1))}</span><span class="owk">${esc(xpDate(e.on))}</span><button class="lnk" data-act="xpmore">More</button>`}
function xpQuick(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  return `<div class="owq"><div class="qin"><input id="xpq" value="${esc(XP.q)}" placeholder="Ramen 4500 yen${PH()?'':' with '+esc((T.people.find(p=>p.id!==ME)||{name:'everyone'}).name)}" aria-label="Type an expense in one line" autocomplete="off" autocapitalize="sentences" enterkeyhint="done">${SR?`<button class="qmic${XP.live?' live':''}" data-act="xpmic" aria-label="${XP.live?'Stop':'Say an expense'}">${ic('mic',16,2.2)}</button>`:''}<label class="qmic" title="Photo of a receipt">${ic('camera',16,2.2)}<input type="file" accept="image/*" class="hide" data-xprc="new" aria-label="Photo of a receipt"></label><button class="qmic go" data-act="xpadd" aria-label="Add it">${ic('plus',18,2.6)}</button></div><div class="owhr" id="xphr" aria-live="polite">${xpHeard()}</div></div>`}

// ---- the list ----
function xpRow(e,all){
  if(e.k==='pay')return `<button class="owr pay" data-act="xpopen" data-id="${esc(e.id)}"><span class="owi" style="--k:var(--ok)">${ic('check',18,2.4)}</span><span class="owrt"><b>${esc(xpName(e.from))} paid ${esc(xpName(e.to,1))}</b><small>${esc([e.how,e.note].filter(Boolean).join(' · ')||'Payment')}</small></span><span class="owra"><b>${xpM(e.v,e.cur)}</b></span></button>`;
  const C=XCAT[e.cat]||XCAT.other,p=xpParts(e,all),s=e.rf?-1:1,py=xpPayers(e),who=Object.keys(p).filter(k=>p[k]),me=s*((+(e.pay||{})[ME]||0)-(p[ME]||0)),r=xpR(e),mine=Math.abs(me)*r>.5,tot=xpSum(p)||1;
  const sub=[`${py.length>1?py.length+' people':xpName(py[0]||ME)} ${e.rf?'got back':'paid'} ${xpM(e.v,e.cur)}`,who.length<all.length?'for '+xpNames(who,1):'',(e.cm||[]).length?e.cm.length+' comment'+(e.cm.length>1?'s':''):''].filter(Boolean).join(' · ');
  return `<button class="owr" data-act="xpopen" data-id="${esc(e.id)}"><span class="owi" style="--k:${C[2]}">${ic(C[1],18,2)}</span><span class="owrt"><b>${esc(e.ti)}${e.rep||e.rof?ic('repeat',12,2.4):''}${e.rc&&e.rc.length?ic('receipt',12,2.4):''}${e.virt==='item'?'<em>plan</em>':''}</b><small>${esc(sub)}</small></span>
    <span class="owra ${!mine?'':me>0?'in':'out'}"><b title="${!mine?'Nothing between you':me>0?'You get this back':'Your part, which you owe'}">${mine?(me>0?'+':'−')+xpF(xpTo(Math.abs(me)*r),XP.cur):p[ME]?'yours':'—'}</b><span class="owsp" aria-hidden="true">${who.map(k=>`<i style="flex-grow:${p[k]/tot};background:${xpCol(k)}"></i>`).join('')}</span></span></button>`}
function xpMatch(e){const q=xpPlain(XP.f).trim();if(XP.cat&&(XP.cat==='pay'?e.k!=='pay':e.k==='pay'||(e.cat||'other')!==XP.cat))return false;
  if(XP.who&&!(e.k==='pay'?[e.from,e.to]:[...xpPayers(e),...Object.keys(xpParts(e,xpAllP()))]).includes(XP.who))return false;if(XP.day&&!(e.on||'').startsWith(XP.day))return false;
  if(!q)return true;return xpPlain([e.ti,e.note,(XCAT[e.cat]||[''])[0],e.v,e.cur,...(e.k==='pay'?[pname(e.from),pname(e.to),e.how,'payment']:xpPayers(e).map(pname)),...(e.li||[]).map(l=>l.n),...(e.cm||[]).map(c=>c.x)].join(' ')).includes(q)}
function xpList({L,all}){const on=XP.f||XP.cat||XP.who||XP.day,R=[...L].filter(xpMatch).sort(xpWhen),cut=R.slice(0,XP.n);
  const bar=`<div class="owf"><label class="srch">${ic('search',15,2.2)}<input id="xpf" value="${esc(XP.f)}" placeholder="Search" aria-label="Search the expenses" autocomplete="off" enterkeyhint="search"></label><button class="chip${XP.cat?' on':''}" data-act="xpcat">${XP.cat?esc(XP.cat==='pay'?'Payments':XCAT[XP.cat][0]):'All kinds'}${ic('down',12,2.4)}</button>${XP.who?`<button class="chip on" data-act="xpwho" data-w="${XP.who}">${esc(xpName(XP.who))}${ic('x',12,2.4)}</button>`:''}${XP.day?`<button class="chip on" data-act="xpday" data-d="">${esc(XP.day.length>7?xpDate(XP.day,{day:'numeric',month:'short'}):xpDate(XP.day+'-01',{month:'long'}))}${ic('x',12,2.4)}</button>`:''}</div>`;
  if(!L.length)return `<div class="empty owe"><span class="owe3">${T.people.slice(0,4).map(p=>av(p.id,44)).join('')}</span><b>What did you pay for first?</b><button class="pri" data-act="xpnew">Add an expense</button><button class="lnk quiet" data-act="panel" data-p="xpset">Bring yours in from Splitwise</button></div>`;
  if(!R.length)return bar+`<div class="empty"><b>Nothing here</b><button class="sec" data-act="xpclear">Show everything</button></div>`;
  let h=bar,d0=null,o=false;for(const e of cut){const k=e.on||'';if(k!==d0){if(o)h+='</div>';o=true;d0=k;const c=xpInTrip(k)?cityOnDay(xpDayN(k)):null,t=R.filter(x=>(x.on||'')===k&&x.k!=='pay').reduce((s,x)=>s+(x.rf?-1:1)*x.v*xpR(x),0);
      h+=`<div class="owday"><b>${k?esc(k===xpToday()?'Today':xpDate(k)):'Paid in the plan'}</b>${c&&!c.travel?`<span><i style="--c:${c.color}"></i>${esc(cName(c))}</span>`:''}${t?`<em>${xpB(t)}</em>`:''}</div><div class="owcard">`}h+=xpRow(e,all)}
  return h+'</div>'+(R.length>cut.length?`<button class="sec owmore" data-act="xpmorerows">Show ${Math.min(60,R.length-cut.length)} more</button>`:'')}

// ---- totals ----
function xpTotals({L,all,N}){const G=XP.g,X=L.filter(e=>e.k!=='pay').filter(e=>!XP.per||(XP.per==='trip'?xpInTrip(e.on)||(!e.on&&e.virt!=='item'):!xpInTrip(e.on))),who=G?null:ME,K=xpBy(X,e=>e.cat||'other',who,all),tot=xpSum(K);
  const paid=X.reduce((s,e)=>s+(e.rf?-1:1)*xpR(e)*(G?e.v:+(e.pay||{})[ME]||0),0),seg=(a,k,v)=>`<div class="segs">${a.map(([x,n])=>`<button class="${v===x?'on':''}" data-act="${k}" data-v="${x}">${n}</button>`).join('')}</div>`;
  let h=`<div class="owtb">${seg([[0,'You'],[1,'All of you']],'xpg',G)}${seg([['','All'],['before','Before'],['trip','On the trip']],'xpper',XP.per)}</div>`;
  if(!tot)return h+`<div class="empty"><b>Nothing spent ${XP.per==='trip'?'on the trip yet':XP.per?'before the trip':'yet'}</b></div>`;
  const pays=L.filter(e=>e.k==='pay'),sent=pays.filter(e=>G||e.from===ME).reduce((s,e)=>s+e.v*xpR(e),0);
  h+=`<div class="owfig"><div><b>${xpF(xpTo(tot),XP.cur)}</b><small>${G?'spent together':'your part'}</small></div><div><b>${xpF(xpTo(G?tot/all.length:paid),XP.cur)}</b><small>${G?'each, on average':'you paid'}</small></div>${sent>.5?`<div><b>${xpF(xpTo(sent),XP.cur)}</b><small>${G?'settled so far':'you sent to others'}</small></div>`:''}</div>`;
  // by kind: the same tiles as the trip sheet, and the list of all of them
  const C=Object.entries(K).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).map(([k,v])=>({n:XCAT[k][0],s:XCAT[k][0].split(' ')[0],icn:XCAT[k][1],col:XCAT[k][2],v,k})),W=PH()?343:640,Hh=PH()?230:220,B=mosaic(C.filter(o=>o.v>=tot*.025),W,Hh);
  h+=`<div class="owbox"><h3>By kind</h3><div class="shmo" style="aspect-ratio:${W}/${Hh}">${B.map(o=>{const z=o.w>=92&&o.h>=92?'l':o.w>=76&&o.h>=70?'m':'s';return `<button class="${z}" style="left:${(o.x/W*100).toFixed(2)}%;top:${(o.y/Hh*100).toFixed(2)}%;width:${(o.w/W*100).toFixed(2)}%;height:${(o.h/Hh*100).toFixed(2)}%;--c:${o.col}" data-act="xpkind" data-k="${o.k}" title="${esc(o.n)} · ${xpB(o.v)}" aria-label="${esc(o.n)}, ${xpB(o.v)}"><span>${ic(o.icn,z==='s'?15:19,2)}${z==='l'?`<em>${Math.round(o.v/tot*100)}%</em>`:''}</span>${z==='s'?'':`<small>${esc(o.s)}</small><b>${xpTo(o.v)>=1e4?fmtK(xpTo(o.v)):xpF(xpTo(o.v),XP.cur)}</b>`}</button>`}).join('')}</div>
    <div class="owkl">${C.map(o=>`<button data-act="xpkind" data-k="${o.k}"><i style="background:${o.col}"></i><span>${esc(o.n)}</span><b>${xpB(o.v)}</b></button>`).join('')}</div></div>`;
  h+=xpBars(X,who,all);
  if(G){const mx=Math.max(1,...all.map(k=>Math.max(N[k].paid,N[k].share)))*1.02;h+=`<div class="owbox"><h3>By person</h3>${all.map(k=>shPer(k,xpTo(N[k].paid),xpTo(N[k].share),xpTo(mx),'part '+xpF(xpTo(N[k].share),XP.cur),'',xpCol(k))).join('')}</div>`}
  else if(!XP.per){const te=tripEach(),P=tripParts(te),map={moves:['flight','train'],todo:['ride','place','shop','sim','health','other'],stays:['stay'],food:['food','drink'],metro:[]},R=SPL.map(([k,n,col,icn])=>({k,n,col,icn,p:P[k]||0,s:map[k].reduce((a,c)=>a+(K[c]||0),0)})).filter(r=>r.k!=='metro'&&(r.p||r.s)),mx=Math.max(1,...R.map(r=>Math.max(r.p,r.s)))*1.02;
    h+=`<div class="owbox"><h3>Against the plan</h3>${R.map(r=>`<div class="shpr"><span class="owi" style="--k:${r.col}">${ic(r.icn,18,2)}</span><div><b>${r.n}</b><span class="shpb2"><i style="width:${(r.s/mx*100).toFixed(1)}%;background:${r.col}"></i><s style="left:${(r.p/mx*100).toFixed(1)}%"></s></span></div><span class="shpv"><b>${xpF(xpTo(r.s),XP.cur)}</b><small class="${r.s>r.p?'over':''}">of ${xpF(xpTo(r.p),XP.cur)}</small></span></div>`).join('')}</div>`}
  return h}
// a bar for every day, or for every month when they are far apart; a tap shows that day's list
function xpBars(X,who,all){const D=X.filter(e=>e.on);if(D.length<2)return '';const on=D.map(e=>e.on).sort(),span=(Date.parse(on[on.length-1])-Date.parse(on[0]))/864e5,mon=span>45,key=e=>mon?e.on.slice(0,7):e.on,V=xpBy(D,key,who,all),ks=[];
  if(mon){let [y,m]=on[0].split('-').map(Number);const end=on[on.length-1].slice(0,7);for(let n=0;n<36;n++){const k=y+'-'+String(m).padStart(2,'0');ks.push(k);if(k>=end)break;if(++m>12){m=1;y++}}}
  else for(let t=Date.parse(on[0]);t<=Date.parse(on[on.length-1]);t+=864e5)ks.push(new Date(t).toISOString().slice(0,10));
  if(ks.length<2)return '';const mx=Math.max(1,...ks.map(k=>V[k]||0)),top=ks.reduce((a,k)=>(V[k]||0)>(V[a]||0)?k:a,ks[0]),nm=k=>mon?xpDate(k+'-01',{month:'long'}):xpDate(k),every=Math.ceil(ks.length/(PH()?7:14));
  return `<div class="owbox"><h3>By ${mon?'month':'day'}</h3><div class="owbars" style="--n:${ks.length}">${ks.map(k=>`<button data-act="xpday" data-d="${k}" title="${esc(nm(k))} · ${xpB(V[k]||0)}" aria-label="${esc(nm(k))}, ${xpB(V[k]||0)}"${V[k]>0?'':' disabled'}>${k===top?`<em>${xpTo(V[k])>=1e4?fmtK(xpTo(V[k])):xpF(xpTo(V[k]),XP.cur)}</em>`:''}<i style="height:${Math.max(0,(V[k]||0)/mx*100).toFixed(1)}%"></i></button>`).join('')}</div><div class="owbl">${ks.map((k,j)=>`<span>${j%every?'':mon?xpDate(k+'-01',{month:'short'}).slice(0,3):+k.slice(8)}</span>`).join('')}</div></div>`}

// ---- what has happened ----
function xpFeed(){const F=[];for(const e of T.exp||[]){const n=e.k==='pay'?'':e.ti,a=xpM(e.v,e.cur);
    F.push({at:e.at,by:e.by,id:e.id,h:e.src?'brought in':e.k==='pay'?'wrote down a payment':'added',n,s:e.k==='pay'?`${xpName(e.from)} paid ${xpName(e.to,1)} ${a}`:a,del:e.del});
    for(const l of e.log||[])F.push({at:l.at,by:l.by,id:e.id,h:'changed',n:n||'a payment',s:l.x});for(const c of e.cm||[])F.push({at:c.at,by:c.by,id:e.id,h:'commented on',n:n||'a payment',s:c.x});
    if(e.del)F.push({at:e.del.at,by:e.del.by,id:e.id,h:'deleted',n:n||'a payment',s:a,back:1})}
  // a whole file brought in at once is one line
  const out=[],im={};for(const f of F){if(f.h==='brought in'){const k=f.by+f.at;if(im[k]){im[k].c++;continue}im[k]=f;f.c=1}out.push(f)}
  out.forEach(f=>{if(f.c){f.n='';f.s=f.c+(f.c===1?' expense':' expenses')+' from Splitwise';f.id=null}});return out.sort((a,b)=>b.at-a.at)}
const xpUnseen=()=>{let n=0;for(const e of T.exp||[]){if(e.by!==ME&&e.at>XP.seen)n++;for(const x of [...(e.cm||[]),...(e.log||[]),...(e.del?[e.del]:[])])if(x.by!==ME&&x.at>XP.seen)n++}return n};
function xpActivity(){const F=xpFeed().slice(0,120);if(!F.length)return '<div class="empty"><b>Nothing has happened yet</b></div>';
  return `<div class="owcard">${F.map(f=>`<div class="owr act${f.by!==ME&&f.at>XP.mark?' new':''}"${f.id?` data-act="xpopen" data-id="${esc(f.id)}"`:''}>${av(f.by,36)}<span class="owrt"><b>${esc(xpName(f.by))} ${f.h}${f.n?' '+esc(f.n):''}</b><small>${esc(f.s)}</small></span>${f.back?`<button class="sec sm" data-act="xpback" data-id="${esc(f.id)}">Bring back</button>`:`<time>${when(f.at)}</time>`}</div>`).join('')}</div>`}

// ---- the page ----
function renderSplit(){const el=$('#split'),on=UI.view==='split';el.classList.toggle('hide',!on);if(!on){if(el.innerHTML)el.innerHTML='';return}
  if(XP.v==='bal'&&!PH())XP.v='exp';const s=xpState(),un=xpUnseen(),back=keepFocus(el),y=el.querySelector('.owl1'),top=PH()?el.scrollTop:y?y.scrollTop:0;
  if(XP.v==='act'&&(un||!XP.seen)){XP.mark=XP.seen;XP.seen=Date.now();try{localStorage.setItem('trip-xseen',XP.seen)}catch(e){}}
  const tabs=[['exp','Expenses'],...(PH()?[['bal','Balances']]:[]),['tot','Totals'],['act','Activity']];
  el.innerHTML=`<section class="owl1" aria-label="Expenses"><div class="ows1">${xpQuick()}<div class="shs"><div class="segs">${tabs.map(([k,n])=>`<button class="${XP.v===k?'on':''}" data-act="xpv" data-v="${k}">${n}${k==='act'&&un&&XP.v!=='act'?'<i class="hdot"></i>':''}</button>`).join('')}</div></div><div class="owv1" data-v="${XP.v}">${XP.v==='tot'?xpTotals(s):XP.v==='act'?xpActivity():XP.v==='bal'?xpBody(s):xpList(s)}</div></div></section><aside class="owc" aria-label="Balances">${xpCard(s)}${xpBody(s)}</aside>`;
  if(top)(PH()?el:el.querySelector('.owl1')).scrollTop=top;back()}
const xpRe=()=>part('split','#split',renderSplit);
// the panel alone, for the taps inside a form (the map and the plan behind it have not changed)
function xpSide(){const b=$('#side .pbody'),y=b?b.scrollTop:0,back=keepFocus($('#side'));part('side','#side',()=>{$('#side').innerHTML=renderPanel()});const n=$('#side .pbody');if(n)n.scrollTop=y;back()}

// ---- one expense, to read ----
function xpBarOf(e,p,drag){const ids=Object.keys(p).filter(k=>p[k]>0),tot=ids.reduce((s,k)=>s+p[k],0)||1;return `<div class="owsb${drag?' drag':''}"${drag?' id="xpsb"':' aria-hidden="true"'}>${ids.map((k,j)=>`<i data-w="${k}" style="flex-grow:${p[k]/tot};background:${xpCol(k)}">${p[k]/tot>.08?xpAv(k,24):''}</i>${drag&&j<ids.length-1?`<u role="slider" tabindex="0" data-j="${j}" aria-label="Move the split between ${esc(xpName(k,1))} and ${esc(xpName(ids[j+1],1))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p[k]/tot*100)}"></u>`:''}`).join('')}</div>`}
PANELS.xpv=()=>{const e=xpFind(UI.arg),all=xpAllP();if(!e)return phd('split','','var(--ink)','This one is gone','')+'<div class="pbody"></div>';
  if(e.k==='pay')return phd('check','','var(--ok)',`${esc(xpName(e.from))} paid ${esc(xpName(e.to,1))}`,e.on?esc(xpDate(e.on)):'')+`<div class="pbody owpv"><div class="owam">${xpF(e.v,e.cur)}<small>${XPUNIT[e.cur]||e.cur||'COP'}</small></div>${e.cur&&e.cur!=='COP'?`<div class="k">${fmtN(e.v*xpR(e))} COP</div>`:''}<div class="owtags">${[e.how,e.note].filter(Boolean).map(x=>`<span class="owk">${esc(x)}</span>`).join('')}</div>${xpTalk(e)}</div><div class="pfoot">${e.del?`<span style="margin-left:auto"></span><button class="pri" data-act="xpback" data-id="${esc(e.id)}">Bring back</button>`:`<button class="sec dang" data-act="xpdel" data-id="${esc(e.id)}">Delete</button><span style="margin-left:auto"></span>${e.virt?'':`<button class="pri" data-act="xpedit" data-id="${esc(e.id)}">Edit</button>`}`}</div>`;
  const C=XCAT[e.cat]||XCAT.other,p=xpParts(e,all),r=xpR(e),who=[...new Set([...xpPayers(e),...Object.keys(p).filter(k=>p[k])])],c=e.on&&xpInTrip(e.on)?cityOnDay(xpDayN(e.on)):null;
  return phd(C[1],'',C[2],esc(e.ti),esc([e.on?xpDate(e.on):e.virt==='item'?'Paid in the plan':'',c&&!c.travel?cName(c):''].filter(Boolean).join(' · ')))+`<div class="pbody owpv"><div class="owam">${e.rf?'+':''}${xpF(e.v,e.cur)}<small>${XPUNIT[e.cur]||e.cur||'COP'}</small></div>${e.cur&&e.cur!=='COP'?`<div class="k">${fmtN(e.v*r)} COP, at ${fmtRate(r)} each</div>`:''}
    ${xpBarOf(e,p)}<div class="owpp">${who.map(k=>`<div>${xpAv(k,32)}<span><b>${esc(xpName(k))}</b>${+(e.pay||{})[k]?`<small>${e.rf?'got back':'paid'} ${xpM(e.pay[k],e.cur)}</small>`:''}</span><b>${xpM(p[k]||0,e.cur)}</b></div>`).join('')}</div>
    ${(e.li||[]).length&&e.mode==='it'?`<div class="sl">On the receipt</div><div class="owli2">${e.li.map(l=>`<div><span>${esc(l.n||'Item')}</span><span class="owav">${(l.w&&l.w.length?l.w:all).map(k=>av(k,18)).join('')}</span><b>${xpF(l.v,e.cur)}</b></div>`).join('')}${[['tax','Tax and service'],['tip','Tip'],['off','Discount']].filter(([k])=>e.xt&&+e.xt[k]).map(([k,n])=>`<div><span>${n}</span><b>${k==='off'?'−':''}${xpF(e.xt[k],e.cur)}</b></div>`).join('')}</div>`:''}
    <div class="owtags"><span class="owk"><i style="--k:${C[2]}">${ic(C[1],13,2.2)}</i>${C[0]}</span>${e.rep?`<span class="owk">${ic('repeat',13,2.2)}${XPREP[e.rep.e]}</span>`:''}${e.rof?`<button class="owk" data-act="xpopen" data-id="${esc(e.rof)}">${ic('repeat',13,2.2)}See the first one</button>`:''}${e.item?`<button class="owk" data-act="xpplan" data-id="${esc(e.item)}">${ic('cal',13,2.2)}In the plan</button>`:''}</div>
    ${e.note?`<p class="pvwhy">${esc(e.note)}</p>`:''}${(e.rc||[]).length?`<div class="owrc">${e.rc.map((s,j)=>`<button data-act="xpsee" data-id="${esc(e.id)}" data-k="${j}" aria-label="Open the receipt"><img src="${esc(s)}" alt="Receipt"></button>`).join('')}</div>`:''}
    ${e.virt?'':xpTalk(e)}</div>
    <div class="pfoot">${e.del?`<span style="margin-left:auto"></span><button class="pri" data-act="xpback" data-id="${esc(e.id)}">Bring back</button>`:`<button class="sec dang" data-act="xpdel" data-id="${esc(e.id)}">Delete</button><button class="sec" data-act="xpcopy" data-id="${esc(e.id)}">Repeat it</button><span style="margin-left:auto"></span><button class="pri" data-act="xpedit" data-id="${esc(e.id)}">Edit</button>`}</div>`};
// comments, and every change with who made it
function xpTalk(e){const H=[{by:e.by,at:e.at,x:e.src?'brought it in from Splitwise':'added it',l:1},...(e.log||[]).map(l=>({...l,l:1})),...(e.cm||[])].sort((a,b)=>a.at-b.at);
  return `<div class="cmts">${H.map(c=>c.l?`<div class="owlog">${esc(xpName(c.by))} ${esc(c.x)} · ${when(c.at)}</div>`:`<div class="cmt">${av(c.by,22)}<div>${esc(c.x)}<small>${esc(xpName(c.by))} · ${when(c.at)}</small></div></div>`).join('')}</div><label class="compose"><input id="xpcm" placeholder="Comment" aria-label="Comment for the others" autocomplete="off" enterkeyhint="send" data-id="${esc(e.id)}"></label>`}

// ---- one expense, to write ----
const XPREP={d:'Every day',w:'Every week',f:'Every two weeks',m:'Every month'};
const XPMODE=[['eq','Equal','Split it equally'],['ex','Amounts','Say each amount'],['pc','%','By percent'],['sh','Shares','By shares'],['adj','+/−','Equal, with a bit more or less for some'],['it','Items','Line by line, from the receipt']];
// a draft keeps what was typed for every way to split, so trying another one loses nothing
function xpDraft(e){const all=xpAllP(),D=JSON.parse(JSON.stringify(e)),W={eq:Object.fromEntries(all.map(k=>[k,1])),ex:{},pc:{},sh:Object.fromEntries(all.map(k=>[k,1])),adj:{},it:{}};if(D.mode&&D.w)W[D.mode]={...D.w};
  D.mode=D.mode||'eq';D.W=W;D.li=D.li||[];D.xt=D.xt||{};D.rc=D.rc||[];D.many=xpPayers(D).length>1;D.payer=D.payer||xpPayers(D)[0]||ME;D.auto=!D.ti||D.cat==='other';D.r=D.r||rate(D.cur||'COP');D.cur=D.cur||'COP';D.vt=D.v!=null?xpF(D.v,D.cur):'';XP.D=D;return D}
function xpNewE(o={}){const on=o.on||xpToday(),cur=o.cur||xpCurOn(on);return {id:uid(),k:'exp',ti:'',v:null,cur,r:rate(cur),on,cat:'other',pay:{},...xpDefW(),by:ME,at:Date.now(),...o}}
// the draft as an expense: only the way that was chosen, and who paid
function xpBuilt(D){const e={id:D.id,k:'exp',ti:(D.ti||'').trim()||(XCAT[D.cat]||XCAT.other)[0],v:D.v,cur:D.cur,r:D.r,on:D.on,cat:D.cat,mode:D.mode,by:D.by,at:D.at};
  if(D.mode==='it'){const li=D.li.filter(l=>+l.v);e.li=li;const x={};for(const k of ['tax','tip','off'])if(+D.xt[k])x[k]=+D.xt[k];if(Object.keys(x).length)e.xt=x;e.v=xpRound(li.reduce((s,l)=>s+ +l.v,0)+(x.tax||0)+(x.tip||0)-(x.off||0),D.cur)}
  const all=xpAllP(),keep=D.W[D.mode]||{};e.w=Object.fromEntries(Object.entries(keep).filter(([k,v])=>all.includes(k)&&(D.mode==='adj'?v!=null:+v)));if(D.mode==='adj')for(const k of all)if(D.W.eq[k]&&e.w[k]==null)e.w[k]=0;
  e.pay=D.many?Object.fromEntries(Object.entries(D.pay||{}).filter(([,v])=>+v)):{[D.payer]:e.v};
  for(const k of ['item','note','rep','rf','rof','src'])if(D[k])e[k]=D[k];if(D.rc.length)e.rc=D.rc;return e}
function xpSay(D){const e=xpBuilt(D),c=xpCheck(e,xpAllP()),l=c.left;return {e,c,t:c.bad==='v'?'How much was it?':c.bad==='pay'?(l>0?xpM(l,e.cur)+' more was paid by someone':xpM(l,e.cur)+' too much paid'):c.bad==='pc'?(l>0?l+'% left to share':-l+'% too much'):c.bad==='ex'?(l>0?xpM(l,e.cur)+' left to share':xpM(l,e.cur)+' too much'):c.bad==='who'?'Choose who it is for':c.bad==='li'?'Add the lines of the receipt':''}}
const xpStep=(k,v)=>`<span class="owst"><button class="ib" data-act="xpsh" data-w="${k}" data-d="-1" aria-label="One share less for ${esc(xpName(k,1))}">${ic('minus',14,2.4)}</button><b>${v}</b><button class="ib" data-act="xpsh" data-w="${k}" data-d="1" aria-label="One share more for ${esc(xpName(k,1))}">${ic('plus',14,2.4)}</button></span>`;
const xpInp=(x,w,v,o='')=>`<input data-x="${x}" data-w="${w}" value="${v==null||v===''?'':v}" inputmode="decimal" autocomplete="off" ${o}>`;
PANELS.xp=()=>{const D=XP.D;if(!D)return '';const all=xpAllP(),C=XCAT[D.cat]||XCAT.other,S=xpSay(D),p=xpParts(S.e,all),old=(T.exp||[]).some(e=>e.id===D.id),W=D.W[D.mode]||{};
  const row=k=>{const on=D.mode==='eq'?W[k]:D.mode==='adj'?D.W.eq[k]:1;return `<div class="owpr${on?'':' off'}"><button class="owpb" data-act="xpeq" data-w="${k}" ${D.mode==='eq'||D.mode==='adj'?`aria-pressed="${!!on}"`:'disabled'}>${xpAv(k,32)}<b>${esc(xpName(k))}</b></button>${D.mode==='ex'?xpInp('ex',k,W[k]!=null?xpF(W[k],D.cur):'',`placeholder="0" aria-label="Amount for ${esc(xpName(k,1))}"`):D.mode==='pc'?`<label class="owpc">${xpInp('pc',k,W[k],`placeholder="0" aria-label="Percent for ${esc(xpName(k,1))}"`)}%</label>`:D.mode==='sh'?xpStep(k,W[k]||0):D.mode==='adj'&&on?xpInp('adj',k,W[k]?(W[k]>0?'+':'−')+xpF(W[k],D.cur):'',`placeholder="+0" aria-label="More or less for ${esc(xpName(k,1))}"`):''}<em data-part="${k}">${on||p[k]?xpF(p[k]||0,D.cur):''}</em></div>`};
  const items=()=>`<div class="owli">${D.li.map((l,j)=>`<div class="owln"><input data-x="ln" data-j="${j}" value="${esc(l.n||'')}" placeholder="Ramen" aria-label="What it was" autocomplete="off"><input data-x="lv" data-j="${j}" value="${l.v?xpF(l.v,D.cur):''}" placeholder="0" inputmode="decimal" aria-label="Its price" autocomplete="off"><button class="ib" data-act="xpldel" data-j="${j}" aria-label="Take this line out">${ic('x',14,2.2)}</button><span class="owlw">${all.map(k=>`<button data-act="xplw" data-j="${j}" data-w="${k}" aria-pressed="${!l.w||!l.w.length||l.w.includes(k)}" aria-label="${esc(xpName(k))}">${av(k,28)}</button>`).join('')}</span></div>`).join('')}<button class="sec sm" data-act="xpladd">${ic('plus',13,2.4)}Add a line</button><div class="frow">${[['tax','Tax and service'],['tip','Tip'],['off','Discount']].map(([k,n])=>fd(n,`<input data-x="xt" data-w="${k}" value="${D.xt[k]?xpF(D.xt[k],D.cur):''}" placeholder="0" inputmode="decimal" autocomplete="off">`)).join('')}</div></div>`;
  const plan=T.items.filter(i=>i.id===D.item||(i.price!=null&&i.price!==''&&+i.price&&!i.paidBy&&inPlan(i)&&!(T.exp||[]).some(e=>!e.del&&e.item===i.id&&e.id!==D.id)));
  return phd(C[1],'',C[2],old?'Edit expense':D.rf?'Money back':'New expense','')+`<div class="pbody owed">
    <div class="owhero"><button class="owi" style="--k:${C[2]}" data-act="xpecat" aria-label="Kind: ${esc(C[0])}. Change it" title="${esc(C[0])}">${ic(C[1],22,2)}</button><input id="xpti" data-x="ti" value="${esc(D.ti||'')}" placeholder="What was it?" aria-label="What was it?" autocomplete="off" autocapitalize="sentences" maxlength="80"></div>
    <div class="owamt"><input id="xpamt" data-x="v" value="${esc(D.mode==='it'?xpF(S.e.v||0,D.cur):D.vt)}" placeholder="0" inputmode="decimal" aria-label="Amount" autocomplete="off"${D.mode==='it'?' readonly':''}><button class="lkp" data-act="xpecur" aria-label="Currency">${XPUNIT[D.cur]||D.cur}${ic('down',11,2.6)}</button></div>
    <div class="owcop" id="xpcop">${xpCop(D,S.e)}</div>
    <div class="sl">${D.rf?'Who got it back':'Who paid'}</div><div class="owwho">${[...all,...(xpSet().pot||D.payer==='pot'?['pot']:[])].map(k=>`<button data-act="xppay" data-w="${k}" aria-pressed="${D.many?!!+(D.pay||{})[k]:D.payer===k}">${xpAv(k,28)}${esc(xpName(k))}</button>`).join('')}${all.length>1?`<button data-act="xpmany" aria-pressed="${D.many}">Several</button>`:''}</div>
    ${D.many?`<div class="owrows">${[...all,...(xpSet().pot?['pot']:[])].map(k=>`<div class="owpr"><span class="owpb">${xpAv(k,32)}<b>${esc(xpName(k))}</b></span>${xpInp('pay',k,+(D.pay||{})[k]?xpF(D.pay[k],D.cur):'',`placeholder="0" aria-label="${esc(xpName(k))} paid"`)}</div>`).join('')}</div>`:''}
    <div class="sl">Split</div><div class="segs owmd">${XPMODE.map(([k,n,t])=>`<button class="${D.mode===k?'on':''}" data-act="xpmode" data-v="${k}" title="${t}" aria-label="${t}">${n}</button>`).join('')}</div>
    <div id="xpsbw">${S.e.v>0&&Object.keys(p).length?xpBarOf(S.e,p,D.mode!=='it'&&D.mode!=='adj'):''}</div>${D.mode==='it'?items():`<div class="owrows">${all.map(row).join('')}</div>`}
    <div class="frow">${fd('Date',`<input type="date" data-x="on" value="${esc(D.on||'')}">`)}${fd('Repeats',`<select data-x="rep"><option value="">No</option>${Object.entries(XPREP).map(([k,n])=>`<option value="${k}"${D.rep&&D.rep.e===k?' selected':''}>${n}</option>`).join('')}</select>`)}${D.rep?fd('Until',`<input type="date" data-x="until" value="${esc(D.rep.until||'')}">`):''}</div>
    ${plan.length?fd('In the plan',`<select data-x="item"><option value="">Not in the plan</option>${plan.map(i=>`<option value="${i.id}"${i.id===D.item?' selected':''}>${esc((dayOfItem(i)?fmtDay(dayOfItem(i),{day:'numeric',month:'short'})+' · ':'')+i.title)}</option>`).join('')}</select>`):''}
    ${fd('Note',`<textarea data-x="note" rows="2" maxlength="400">${esc(D.note||'')}</textarea>`)}
    <div class="owrc">${D.rc.map((s,j)=>`<span><button data-act="xpsee" data-k="${j}" aria-label="Open the receipt"><img src="${esc(s)}" alt="Receipt"></button><button class="ib" data-act="xprcx" data-k="${j}" aria-label="Take the receipt out">${ic('x',12,2.6)}</button></span>`).join('')}<label class="sec sm">${ic('camera',14,2.2)}${D.rc.length?'Another photo':'Receipt'}<input type="file" accept="image/*" class="hide" data-xprc="add"></label>${XP.files.length?`<button class="sec sm" data-act="xpread">${ic('receipt',14,2.2)}Read the receipt</button>`:''}</div>
    <button class="owrf" data-act="xprf" aria-pressed="${!!D.rf}">Money that came back<span class="swt${D.rf?' on':''}"><i></i></span></button></div>
    <div class="pfoot"><b id="xpsay" class="owsay${!S.t?' ok':S.c.bad==='v'?' q':''}">${xpSayHTML(S)}</b><span style="margin-left:auto"></span><button class="pri" data-act="xpsave" id="xpsave"${S.t?' disabled':''}>Save</button></div>`};
const xpSayHTML=S=>S.t?esc(S.t):S.e.w&&xpParts(S.e,xpAllP())[ME]?`${ic('check',15,2.6)}Your part ${xpM(xpParts(S.e,xpAllP())[ME],S.e.cur)}`:`${ic('check',15,2.6)}All shared out`;
const xpCop=(D,e)=>D.cur==='COP'?'':`<button class="lnk quiet" data-act="xprate">${e.v?fmtN(e.v*D.r)+' COP · ':''}1 ${XPUNIT[D.cur]||D.cur} = ${fmtRate(D.r)} COP</button>`;
// what changes as you type: the parts, the bar, what is left and the button; never the field you are in
function xpLive(){const D=XP.D;if(!D||UI.panel!=='xp')return;const S=xpSay(D),p=xpParts(S.e,xpAllP());$$('#side [data-part]').forEach(n=>{const k=n.dataset.part;n.textContent=p[k]?xpF(p[k],D.cur):n.closest('.off')?'':'0'});
  const b=$('#xpsbw');if(b&&!XP.drag)b.innerHTML=S.e.v>0&&Object.keys(p).length?xpBarOf(S.e,p,D.mode!=='it'&&D.mode!=='adj'):'';const a=$('#xpamt');if(a&&D.mode==='it')a.value=xpF(S.e.v||0,D.cur);
  const s=$('#xpsay');if(s){s.innerHTML=xpSayHTML(S);s.classList.toggle('ok',!S.t);s.classList.toggle('q',S.c.bad==='v')}const c=$('#xpcop');if(c)c.innerHTML=xpCop(D,S.e);const v=$('#xpsave');if(v)v.disabled=!!S.t}
const xpNum=(s,cur)=>{const t=String(s||'').replace(/−/g,'-').trim();if(!t)return null;const n=xpCalc(t.replace(/^\+/,''));if(n!=null)return n;const p=parseAmt(t);return p==null?null:typeof p==='object'?p.v:p};
document.addEventListener('input',e=>{const t=e.target,x=t.dataset&&t.dataset.x;if(t.id==='xpq'){XP.q=t.value;$('#xphr').innerHTML=xpHeard();return}if(t.id==='xpf'){XP.f=t.value;XP.n=60;xpRe();return}if(!x||!t.closest('#side'))return;
  const Q=XP.S;if(UI.panel==='xps'&&Q){if(x==='sv'){Q.v=xpNum(t.value,Q.cur);const b=$('#xpsok');if(b)b.disabled=!(Q.v>0)}else if(x==='son')Q.on=t.value;else if(x==='snote')Q.note=t.value;return}
  const D=XP.D;if(!D)return;const w=t.dataset.w,j=+t.dataset.j;
  if(x==='ti'){D.ti=t.value;if(D.auto){const c=xpCat(D.ti);if(c!==D.cat){D.cat=c;const C=XCAT[c],b=$('#side .owhero .owi');if(b){b.style.setProperty('--k',C[2]);b.innerHTML=ic(C[1],22,2);b.title=C[0];b.setAttribute('aria-label','Kind: '+C[0]+'. Change it')}}}}
  else if(x==='v'){D.vt=t.value;const p=parseAmt(t.value);if(p&&typeof p==='object'&&p.cur!==D.cur){D.cur=p.cur;D.r=rate(p.cur);D.v=p.v;D.vt=xpF(p.v,p.cur);xpSide();return}D.v=xpNum(t.value,D.cur);if(D.v!=null)D.v=xpRound(D.v,D.cur)}
  else if(x==='pay'){(D.pay=D.pay||{})[w]=xpNum(t.value)||0}
  else if(x==='ex'||x==='pc')D.W[x][w]=xpNum(t.value)||0;
  else if(x==='adj'){const n=xpNum(t.value);D.W.adj[w]=n||0}
  else if(x==='ln')D.li[j].n=t.value;else if(x==='lv')D.li[j].v=xpNum(t.value)||0;else if(x==='xt')D.xt[w]=xpNum(t.value)||0;
  else if(x==='note')D.note=t.value;else return;xpLive()});
document.addEventListener('change',e=>{const t=e.target,x=t.dataset&&t.dataset.x,D=XP.D;if(t.dataset&&t.dataset.xprc){const f=t.files&&t.files[0];t.value='';if(f)xpReceiptIn(f,t.dataset.xprc);return}if(t.id==='xpcsv'){const f=t.files&&t.files[0];t.value='';if(f)xpBringIn(f);return}
  if(t.dataset&&t.dataset.xpm!=null&&XP.I){XP.I.map[+t.dataset.xpm]=t.value||null;xpSide();return}
  if(!x||!t.closest('#side')||UI.panel!=='xp'||!D)return;
  if(x==='on'){D.on=t.value||xpToday()}else if(x==='rep'){D.rep=t.value?{e:t.value,until:(D.rep||{}).until||''}:null;xpSide()}else if(x==='until')D.rep.until=t.value;else if(x==='item'){D.item=t.value||null;const i=T.items.find(y=>y.id===D.item);if(i)xpFill(D,i);xpSide()}});
document.addEventListener('keydown',e=>{if(e.key!=='Enter')return;const t=e.target;if(t.id==='xpq'){e.preventDefault();ACT.xpadd()}else if(t.id==='xpcm'&&t.value.trim()){const v=t.value.trim(),x=(T.exp||[]).find(y=>y.id===t.dataset.id);if(x){t.value='';change(()=>{(x.cm=x.cm||[]).push({by:ME,at:Date.now(),x:v})},{text:'commented on '+(x.ti||'a payment')});const n=$('#xpcm');if(n)n.focus()}}
  else if(UI.panel==='xp'&&t.closest('#side')&&t.tagName==='INPUT'){e.preventDefault();const b=$('#xpsave');if(b&&!b.disabled)ACT.xpsave();else{const f=[...$('#side').querySelectorAll('.pbody input:not([type=file]):not([readonly])')],n=f[f.indexOf(t)+1];if(n)n.focus()}}});
// the bar itself splits it: drag the line between two people (or use the arrow keys)
function xpShift(j,pct){const D=XP.D,S=xpSay(D),p=xpParts(S.e,xpAllP()),ids=Object.keys(p).filter(k=>p[k]>0),tot=ids.reduce((s,k)=>s+p[k],0);if(!tot)return null;if(D.mode!=='pc'){const q=xpShare(100,Object.fromEntries(ids.map(k=>[k,p[k]])),'COP');D.W.pc=q;D.mode='pc'}
  const W=D.W.pc,a=ids[j],b=ids[j+1],sum=(+W[a]||0)+(+W[b]||0),x=clamp(Math.round(pct(W,ids)),1,sum-1);if(W[a]===x)return ids;W[a]=x;W[b]=sum-x;return ids}
document.addEventListener('pointerdown',e=>{const h=e.target.closest&&e.target.closest('#xpsb u');if(!h||!XP.D)return;e.preventDefault();const box=$('#xpsb'),r=box.getBoundingClientRect(),j=+h.dataset.j;XP.drag=1;box.classList.add('on');h.setPointerCapture(e.pointerId);
  const mv=ev=>{const ids=xpShift(j,(W,I)=>{let s=0;for(let k=0;k<j;k++)s+=+W[I[k]]||0;return (ev.clientX-r.left)/r.width*100-s});if(!ids)return;const S=xpSay(XP.D),p=xpParts(S.e,xpAllP());for(const i of box.querySelectorAll('i'))i.style.flexGrow=(XP.D.W.pc[i.dataset.w]||0)/100;h.setAttribute('aria-valuenow',XP.D.W.pc[ids[j]]);xpLive();$$('#side [data-x=pc]').forEach(n=>{n.value=XP.D.W.pc[n.dataset.w]||''})};
  const up=()=>{h.removeEventListener('pointermove',mv);h.removeEventListener('pointerup',up);h.removeEventListener('pointercancel',up);XP.drag=0;xpSide()};h.addEventListener('pointermove',mv);h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up)});
document.addEventListener('keydown',e=>{const h=e.target.closest&&e.target.closest('#xpsb u');if(!h||!/^Arrow(Left|Right)$/.test(e.key))return;e.preventDefault();const j=+h.dataset.j;xpShift(j,(W,I)=>(+W[I[j]]||0)+(e.key==='ArrowRight'?1:-1));xpSide();const n=$(`#xpsb u[data-j="${j}"]`);if(n)n.focus()});

// ---- saving ----
// what an edit changed, in words, for the others
function xpDiff(a,b){const o=[],nm=x=>xpNames(xpPayers(x),1),wh=x=>xpNames(Object.keys(xpParts(x,xpAllP())),1);if(a.v!==b.v||a.cur!==b.cur)o.push(`the amount from ${xpM(a.v,a.cur)} to ${xpM(b.v,b.cur)}`);if(a.ti!==b.ti)o.push(`the name from “${a.ti}”`);if(JSON.stringify(xpPayers(a))!==JSON.stringify(xpPayers(b)))o.push(`who paid from ${nm(a)} to ${nm(b)}`);
  if(wh(a)!==wh(b))o.push(`who it is for to ${wh(b)}`);else if(a.mode!==b.mode||JSON.stringify(a.w)!==JSON.stringify(b.w)||JSON.stringify(a.li)!==JSON.stringify(b.li))o.push('how it is split');if(a.on!==b.on&&b.on)o.push('the date to '+xpDate(b.on));if(a.cat!==b.cat)o.push('the kind to '+XCAT[b.cat][0].toLowerCase());if((a.note||'')!==(b.note||''))o.push('the note');if((a.rc||[]).length!==(b.rc||[]).length)o.push('the receipt');return o.length?'changed '+(o.length<2?o[0]:o.slice(0,-1).join(', ')+' and '+o[o.length-1]):''}
// the plan's own item says who paid it, so the plan and Split always agree
function xpTie(e,off){const i=e.item&&T.items.find(x=>x.id===e.item);if(!i)return;if(off){i.paidBy=null;if(i.status==='paid')i.status='booked'}else{const p=xpPayers(e).sort((a,b)=>e.pay[b]-e.pay[a])[0];if(p&&p!=='pot')i.paidBy=p;i.status='paid'}}
function xpFill(D,i){const tot=totalCost(i),c=i.cur||'COP';if(!D.ti)D.ti=xpTitle(i);D.cat=XCATK[i.kind]||xpCat(i.title);if(tot&&D.v==null){D.cur=c;D.r=rate(c);D.v=xpRound(tot/rate(c),c);D.vt=xpF(D.v,c)}D.W.eq=Object.fromEntries(sharers(i).map(k=>[k,1]))}
function xpPut(e,log){change(()=>{T.exp=T.exp||[];const x=T.exp.findIndex(y=>y.id===e.id);if(x>=0){const o=T.exp[x];if(o.item&&o.item!==e.item)xpTie(o,1);const d=log&&log.diff||'';T.exp[x]={...e,by:o.by,at:o.at,...(o.cm?{cm:o.cm}:{}),log:[...(o.log||[]),...(d?[{by:ME,at:Date.now(),x:d}]:[])].slice(-40)}}else T.exp.push(e);xpTie(e)},{text:log.text})}
Object.assign(ACT,{
  xpv:t=>{XP.v=t.dataset.v;XP.n=60;xpRe()},
  xpnew:()=>{XP.files=[];xpDraft(XP.q.trim()?xpFromLine(XP.q):xpNewE());XP.D.auto=true;openPanel('xp');if(!PH())$('#xpti').focus()},
  xpmore:()=>ACT.xpnew(),
  xpadd:()=>{const t=XP.q.trim();if(!t){ACT.xpnew();return}const e=xpFromLine(t);if(e.v==null){ACT.xpnew();const a=$('#xpamt');if(a)a.focus();return}delete e.payer;XP.q='';XP.v='exp';xpPut(e,{text:'added '+e.ti+' · '+xpM(e.v,e.cur)});toast(e.ti+' · '+xpM(e.v,e.cur),true);const q=$('#xpq');if(q&&!PH())q.focus()},
  xpopen:t=>openPanel('xpv',t.dataset.id),
  xpedit:t=>{const e=xpFind(t.dataset.id);if(!e)return;XP.files=[];if(e.k==='pay'){XP.S={...e,edit:1};openPanel('xps');return}const c=JSON.parse(JSON.stringify(e));if(e.virt==='item'){c.id=uid();c.at=Date.now();c.by=ME;c.on=xpToday();c.r=rate(c.cur)}delete c.virt;xpDraft(c);XP.D.auto=false;openPanel('xp')},
  xpcopy:t=>{const e=xpFind(t.dataset.id);if(!e)return;XP.files=[];const c=JSON.parse(JSON.stringify(e));for(const k of ['virt','rep','rof','item','cm','log','del','rc','src'])delete c[k];Object.assign(c,{id:uid(),by:ME,at:Date.now(),on:xpToday(),r:rate(c.cur||'COP')});xpDraft(c);XP.D.auto=false;openPanel('xp')},
  xpdel:t=>{const e=xpFind(t.dataset.id);if(!e)return;const n=e.k==='pay'?'the payment':e.ti;UI.panel=null;UI.arg=null;
    change(()=>{if(e.virt==='pay'){T.payments=T.payments.filter(m=>'pm:'+m.at!==e.id);return}if(e.virt==='item'){xpTie(e,1);return}T.exp=T.exp||[];const x=T.exp.find(y=>y.id===e.id),del={by:ME,at:Date.now()};if(x)x.del=del;else{const c={...e,del};delete c.virt;T.exp.push(c)}xpTie(e,1)},{text:'deleted '+n});toast('Deleted '+n,true)},
  xpback:t=>{const e=(T.exp||[]).find(x=>x.id===t.dataset.id);if(!e)return;change(()=>{delete e.del;(e.log=e.log||[]).push({by:ME,at:Date.now(),x:'brought it back'});if(e.k!=='pay')xpTie(e)},{text:'brought back '+(e.ti||'a payment')});toast('Brought back',true)},
  xpsave:()=>{const D=XP.D,S=xpSay(D);if(!D||S.t)return;const e=S.e,o=(T.exp||[]).find(x=>x.id===e.id);if(e.rc&&!xpRoom(e))return;UI.panel=null;UI.arg=null;XP.D=null;XP.files=[];if(XP.q.trim())XP.q='';
    xpPut(e,o?{text:'edited '+e.ti,diff:xpDiff(o,e)}:{text:(e.rf?'got money back: ':'added ')+e.ti+' · '+xpM(e.v,e.cur)});toast((o?'Saved ':'Added ')+e.ti,true)},
  // the form
  xpecat:t=>selMenu(t,Object.entries(XCAT).map(([k,c])=>({v:k,i:ic(c[1],16,2),b:c[0],on:XP.D.cat===k})),v=>{XP.D.cat=v;XP.D.auto=false;xpSide()}),
  xpecur:t=>{const D=XP.D;selMenu(t,[...new Set([D.cur,xpCurOn(D.on),...XPCUR])].map(c=>({v:c,b:c,s:c==='COP'?'':'1 = '+fmtRate(rate(c))+' COP',on:c===D.cur})),v=>{if(v===D.cur)return;D.cur=v;D.r=rate(v);if(D.v!=null){D.v=xpRound(D.v,v);D.vt=xpF(D.v,v)}xpSide()})},
  xprate:async()=>{const D=XP.D,v=await ask({title:'What 1 '+(XPUNIT[D.cur]||D.cur)+' was worth',label:'COP',value:fmtRate(D.r),money:1});if(!v)return;const n=parseAmt(v);if(n>0){D.r=n;xpSide()}},
  xppay:t=>{const D=XP.D,w=t.dataset.w;if(D.many){const P=D.pay=D.pay||{};if(+P[w])P[w]=0;else P[w]=Math.max(0,xpRound((D.v||0)-xpSum(P),D.cur))}else D.payer=w;xpSide()},
  xpmany:()=>{const D=XP.D;D.many=!D.many;if(D.many&&!xpSum(D.pay))D.pay={[D.payer]:D.v||0};xpSide()},
  xpmode:t=>{const D=XP.D,m=t.dataset.v,p=xpParts(xpBuilt(D),xpAllP());if(m!==D.mode){// the way it was split so far is where the new one starts
      const has=x=>Object.values(D.W[x]).some(v=>+v);if(m==='ex'&&!has('ex')&&D.v)D.W.ex={...p};if(m==='pc'&&!has('pc')&&D.v)D.W.pc=xpShare(100,p,'COP');if(m==='it'&&!D.li.length)D.li=[{n:'',v:D.v||0,w:[]}];if(D.mode==='it'){const v=xpBuilt(D).v;if(v>0){D.v=v;D.vt=xpF(v,D.cur)}}D.mode=m}xpSide()},
  xpeq:t=>{const W=XP.D.W.eq,k=t.dataset.w;W[k]=W[k]?0:1;if(!W[k])delete XP.D.W.adj[k];xpSide()},
  xpsh:t=>{const W=XP.D.W.sh,k=t.dataset.w;W[k]=Math.max(0,(W[k]||0)+ +t.dataset.d);xpSide()},
  xpladd:()=>{XP.D.li.push({n:'',v:0,w:[]});xpSide();const f=$$('#side [data-x=ln]').pop();if(f)f.focus()},xpldel:t=>{XP.D.li.splice(+t.dataset.j,1);xpSide()},
  xplw:t=>{const l=XP.D.li[+t.dataset.j],all=xpAllP(),k=t.dataset.w;let w=l.w&&l.w.length?l.w:all;w=w.includes(k)?w.filter(x=>x!==k):[...w,k];if(!w.length)w=[k];l.w=w.length===all.length?[]:w;xpSide()},
  xprf:()=>{XP.D.rf=XP.D.rf?0:1;xpSide()},
  xprcx:t=>{XP.D.rc.splice(+t.dataset.k,1);xpSide()},
  xpsee:t=>{const e=t.dataset.id?xpFind(t.dataset.id):XP.D,s=e&&e.rc&&e.rc[+t.dataset.k];if(s)dlg(`<img class="owbig" src="${esc(s)}" alt="Receipt"><div class="dlgb"><button class="pri" data-ok>Close</button></div>`,{title:e.ti||'Receipt',init(d,done){d.querySelector('form').addEventListener('submit',x=>{x.preventDefault();done(true)})}})},
  xpplan:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i)return;UI.view='map';UI.panel=null;UI.arg=null;render();openEditor(i.id)},
  // one tap on a place of the plan: you paid it, for everyone it is for
  ipaid:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i)return;if(i.paidBy){const e=xpAll().find(x=>x.item===i.id);UI.edit=null;$('#ecard').classList.add('hide');if(PH()){UI.tab='split';UI.open=false}UI.view='split';UI.ex=0;UI.sheet=false;XP.v='exp';if(e)openPanel('xpv',e.id);else render();return}
    change(()=>{i.paidBy=ME;i.status='paid'},{text:'paid for '+i.title,ref:i.id});toast('You paid '+xpTitle(i)+' · '+xpM(xpRound(totalCost(i)/rate(i.cur||'COP'),i.cur||'COP'),i.cur||'COP'),true)},
  // the list
  xpcat:t=>selMenu(t,[{v:'',b:'All kinds',on:!XP.cat},...Object.entries(XCAT).filter(([k])=>XP.st.L.some(e=>e.k!=='pay'&&(e.cat||'other')===k)).map(([k,c])=>({v:k,i:ic(c[1],16,2),b:c[0],on:XP.cat===k})),{v:'pay',i:ic('check',16,2),b:'Payments',on:XP.cat==='pay'}],v=>{XP.cat=v;XP.n=60;xpRe()}),
  xpwho:t=>{const w=t.dataset.w;XP.who=XP.who===w?'':w;XP.v='exp';XP.n=60;xpRe()},xpkind:t=>{XP.cat=t.dataset.k;XP.v='exp';xpRe()},xpday:t=>{XP.day=t.dataset.d;XP.v='exp';xpRe()},
  xpclear:()=>{XP.f=XP.cat=XP.who=XP.day='';xpRe()},xpmorerows:()=>{XP.n+=60;xpRe()},xpg:t=>{XP.g=+t.dataset.v;xpRe()},xpper:t=>{XP.per=t.dataset.v;xpRe()},
  xpcur:t=>selMenu(t,[...XPCUR.map(c=>({v:c,b:c,on:!xpSet().apart&&c===XP.cur})),{v:'apart',b:'Each on its own',s:'no conversion',on:!!xpSet().apart}],v=>{if(v==='apart'){change(()=>{T.split={...xpSet(),apart:1}},{text:'kept the currencies apart'});return}XP.cur=v;try{localStorage.setItem('trip-xcur',v)}catch(e){}if(xpSet().apart)change(()=>{T.split={...xpSet(),apart:0}},{text:'put the balances in one currency'});else xpRe()}),
  xpboard:async()=>{const v=await ask({title:'Group note',label:'Everyone can read and change it',value:xpSet().board||'',long:1,empty:1});if(v==null||v===(xpSet().board||''))return;change(()=>{T.split={...xpSet(),board:v}},{text:'changed the group note'})},
  // settling
  xpgo:t=>{const m=XP.st&&XP.st.M[+t.dataset.m];if(!m)return;XP.S={id:uid(),k:'pay',from:m.from,to:m.to,v:xpRound(m.v,m.cur),cur:m.cur,on:xpToday(),how:'',note:'',full:xpRound(m.v,m.cur)};openPanel('xps')},
  xpput:()=>{XP.S={id:uid(),k:'pay',from:ME,to:'pot',v:null,cur:xpCurOn(xpToday()),on:xpToday(),how:'',note:''};openPanel('xps')},
  xpsfrom:t=>xpSwap(t,'from'),xpsto:t=>xpSwap(t,'to'),
  xpshow:t=>{const S=XP.S;S.how=S.how===t.dataset.v?'':t.dataset.v;xpSide()},
  xpscur:t=>{const S=XP.S;selMenu(t,[...new Set([S.cur,...XPCUR])].map(c=>({v:c,b:c,on:c===S.cur})),v=>{if(v===S.cur)return;const k=(S.r&&S.edit?S.r:rate(S.cur))/rate(v);if(S.v)S.v=xpRound(S.v*k,v);if(S.full)S.full=xpRound(S.full*k,v);S.cur=v;S.r=null;xpSide()})},
  xpsave2:()=>{const S=XP.S;if(!S||!(S.v>0)||S.from===S.to)return;const o=(T.exp||[]).find(x=>x.id===S.id),e={id:S.id,k:'pay',from:S.from,to:S.to,v:S.v,cur:S.cur,r:o&&o.cur===S.cur?o.r:rate(S.cur),on:S.on||xpToday(),by:o?o.by:ME,at:o?o.at:Date.now()};if(S.how)e.how=S.how;if((S.note||'').trim())e.note=S.note.trim();
    UI.panel=null;UI.arg=null;XP.S=null;const tx=`${xpName(e.from)} paid ${xpName(e.to,1)} ${xpM(e.v,e.cur)}`;xpPut(e,{text:`wrote down: ${pname(e.from)==='pot'?'the pot':pname(e.from)} paid ${e.to==='pot'?'the pot':pname(e.to)} ${xpM(e.v,e.cur)}`,diff:o?`changed the payment from ${xpM(o.v,o.cur)} to ${xpM(e.v,e.cur)}`:''});toast(tx,true);if(!xpState().M.length){const g=$('#split .shev')||$('#split .owm');if(g)confetti(g)}},
  xpsettleall:async()=>{const M=XP.st.M;if(!(await sure({title:'Settle everything?',text:M.map(m=>`${xpName(m.from)} pay${m.from===ME?'':'s'} ${xpName(m.to,1)} ${xpM(m.v,m.cur)}`).join(' · ')+'. Do this once the money has been sent.',ok:'It has been sent'})))return;const at=Date.now();
    change(()=>{T.exp=T.exp||[];M.forEach((m,j)=>T.exp.push({id:uid(),k:'pay',from:m.from,to:m.to,v:xpRound(m.v,m.cur),cur:m.cur,r:rate(m.cur),on:xpToday(),by:ME,at:at+j}))},{text:'settled everything'});toast('Everyone is even',true)},
  xpnudge:t=>{const m=XP.st.M[+t.dataset.m];if(!m)return;const link=location.origin+location.pathname,tx=`Hi ${pname(m.from)}, you owe ${pname(m.to)} ${xpM(m.v,m.cur)} for ${T.name}.`,both=tx+' '+link;
    selMenu(t,[...(navigator.share?[{v:'s',i:ic('share',16,2),b:'Share'}]:[]),{v:'w',i:ic('send',16,2),b:'WhatsApp'},{v:'t',i:ic('chat',16,2),b:'Write it in Talk'},{v:'c',i:ic('link',16,2),b:'Copy the message'}],async v=>{
      if(v==='s'){try{await navigator.share({text:tx,url:link})}catch(e){}return}if(v==='w'){window.open('https://wa.me/?text='+encodeURIComponent(both),'_blank','noopener');return}
      if(v==='t'){change(()=>{(T.chat=T.chat||[]).push({by:ME,at:Date.now(),text:tx})});toast('Written in Talk',true);return}try{await navigator.clipboard.writeText(both);toast('Copied')}catch(e){copyBox('Copy the message',both)}})},
  // settings
  xpopt:t=>{const k=t.dataset.k;change(()=>{const S={...xpSet()};if(k==='simp')S.simp=S.simp===false;else S[k]=S[k]?0:1;T.split=S},{text:'changed how Split works'})},
  xpdef:t=>{const k=t.dataset.w,w={...xpDefW().w};for(const p of xpAllP())w[p]=w[p]||0;w[k]=Math.max(0,w[k]+ +t.dataset.d);if(!Object.values(w).some(v=>v))return;change(()=>{const eq=xpAllP().every(p=>w[p]===w[xpAllP()[0]]);T.split={...xpSet(),def:eq?null:{w}}},{text:'changed the usual split'})},
  xpcsvout:()=>xpDown(new Blob([xpExport(xpAll(),T.people,xpAllP())],{type:'text/csv'}),(T.name||'Trip').replace(/[^\w\-+ ]+/g,' ').trim()+' expenses '+xpToday()+'.csv'),
  xpimpgo:()=>{const I=XP.I;if(!I)return;const {out}=xpImported(I.I,I.map,ME,Date.now()),have=new Set((T.exp||[]).map(e=>e.id)),nu=out.filter(e=>!have.has(e.id));if(!nu.length)return;nu.forEach(e=>{e.r=rate(e.cur)});UI.panel=null;UI.arg=null;XP.I=null;XP.v='exp';change(()=>{T.exp=[...(T.exp||[]),...nu]},{text:'brought in '+nu.length+' expenses from Splitwise'});toast('Brought in '+nu.length,true)},
  xpmic:()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return;if(XP.live){XP.live.stop();return}const r=new SR();r.lang=/^en/.test(navigator.language||'')?'en-US':'es-CO';r.interimResults=true;
    r.onresult=e=>{XP.q=[...e.results].map(x=>x[0].transcript).join('');const q=$('#xpq');if(q)q.value=XP.q;const h=$('#xphr');if(h)h.innerHTML=xpHeard()};r.onend=()=>{XP.live=null;xpRe()};r.onerror=e=>{if(e.error!=='no-speech'&&e.error!=='aborted')toast('Could not listen: '+e.error)};XP.live=r;r.start();xpRe()},
  xpread:()=>xpRead(),
});
function xpSwap(t,k){const S=XP.S,o=k==='from'?'to':'from';selMenu(t,[...xpAllP(),...(xpSet().pot||S.from==='pot'||S.to==='pot'?['pot']:[])].map(id=>({v:id,i:xpAv(id,22),b:xpName(id),on:S[k]===id})),v=>{if(S[o]===v)S[o]=S[k];S[k]=v;S.full=null;const m=XP.st.M.find(m=>m.from===S.from&&m.to===S.to);if(m&&!S.edit){S.cur=m.cur;S.v=S.full=xpRound(m.v,m.cur)}xpSide()})}
function xpDown(b,name){const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast('Saved '+name)}
// a payment: a ticket from one person to another
PANELS.xps=()=>{const S=XP.S;if(!S)return '';const face=(k,a)=>`<button class="tke${k==='to'?' r':''}" data-act="${a}" aria-label="${k==='to'?'Who gets it':'Who pays'}: ${esc(xpName(S[k]))}. Change">${xpAv(S[k],44)}<small>${esc(xpName(S[k]))}</small></button>`;
  return phd('check','','var(--ok)',S.edit?'Edit payment':S.to==='pot'?'Put in the pot':'Settle up','')+`<div class="pbody owed"><div class="tklist shtk owtk"><div class="tkt on" style="--tk:var(--ink)"><div class="tkm">${face('from','xpsfrom')}<span class="tkmid"><span class="tkl"><i></i><span>${ic('wallet',16,2)}</span><i></i></span></span>${face('to','xpsto')}</div>
    <div class="tkf"><span class="owamt"><input id="xpsv" data-x="sv" value="${S.v?xpF(S.v,S.cur):''}" placeholder="0" inputmode="decimal" aria-label="Amount" autocomplete="off"><button class="lkp" data-act="xpscur" aria-label="Currency">${XPUNIT[S.cur]||S.cur}${ic('down',11,2.6)}</button></span></div></div></div>
    ${S.full?`<div class="k">All of it is ${xpM(S.full,S.cur)}</div>`:''}<div class="sl">How</div><div class="owwho">${XPHOW.map(h=>`<button data-act="xpshow" data-v="${h}" aria-pressed="${S.how===h}">${h}</button>`).join('')}</div>
    <div class="frow">${fd('Date',`<input type="date" data-x="son" value="${esc(S.on||'')}">`)}${fd('Note',`<input data-x="snote" value="${esc(S.note||'')}" maxlength="120" autocomplete="off">`,'flex:1.6')}</div></div>
    <div class="pfoot"><span style="margin-left:auto"></span><button class="pri" data-act="xpsave2" id="xpsok"${S.v>0?'':' disabled'}>${S.edit?'Save':'It has been paid'}</button></div>`};
PANELS.xpset=()=>{const S=xpSet(),W=xpDefW().w,sw=(k,on,t,s)=>`<button class="owopt" data-act="xpopt" data-k="${k}" aria-pressed="${!!on}"><span><b>${t}</b><small>${s}</small></span><span class="swt${on?' on':''}"><i></i></span></button>`,ex=(T.exp||[]).length;
  return phd('gear','','var(--ink)','Split settings','')+`<div class="pbody owed">${sw('simp',S.simp!==false,'Fewest payments','Debts between you are joined, so less money changes hands')}${sw('apart',S.apart,'Each currency on its own','Yen stay yen and yuan stay yuan')}${sw('pot',S.pot,'Shared pot','Everyone puts money in, and it pays for things')}
    <div class="sl">Usual split</div><div class="owrows">${xpAllP().map(k=>`<div class="owpr"><span class="owpb">${av(k,32)}<b>${esc(xpName(k))}</b></span><span class="owst"><button class="ib" data-act="xpdef" data-w="${k}" data-d="-1" aria-label="One share less">${ic('minus',14,2.4)}</button><b>${W[k]||0}</b><button class="ib" data-act="xpdef" data-w="${k}" data-d="1" aria-label="One share more">${ic('plus',14,2.4)}</button></span></div>`).join('')}</div>
    <div class="sl">Splitwise</div><label class="owopt"><span><b>Bring expenses in</b><small>From Splitwise: open the group, then Export as spreadsheet</small></span>${ic('upload',18,2)}<input type="file" id="xpcsv" accept=".csv,text/csv" class="hide"></label>
    <button class="owopt" data-act="xpcsvout"><span><b>Take them out</b><small>A spreadsheet with the same columns as Splitwise’s</small></span>${ic('download',18,2)}</button>
    <button class="owopt" data-act="xlsx"><span><b>The whole trip as Excel</b><small>The plan’s prices${ex?' and the shared expenses':''}</small></span>${ic('sheet',18,2)}</button></div>`};
// ---- Splitwise's file: who is who, then in ----
async function xpBringIn(f){const I=xpImport(await f.text());if(!I||!I.rows.length){toast('That is not a Splitwise spreadsheet');return}
  const used=new Set(),map=I.names.map(n=>{const a=xpPlain(n).trim(),b=a.split(' ')[0],p=T.people.find(p=>!used.has(p.id)&&(xpPlain(p.name).trim()===a))||T.people.find(p=>!used.has(p.id)&&xpPlain(p.name).trim().split(' ')[0]===b);if(p)used.add(p.id);return p?p.id:null});XP.I={I,map};openPanel('xpimp')}
PANELS.xpimp=()=>{const X=XP.I;if(!X)return '';const {out,skip}=xpImported(X.I,X.map,ME,1),have=new Set((T.exp||[]).map(e=>e.id)),nu=out.filter(e=>!have.has(e.id)),dup=out.length-nu.length,twice=X.map.filter(Boolean).length!==new Set(X.map.filter(Boolean)).size;
  return phd('upload','','var(--ink)','From Splitwise','')+`<div class="pbody owed"><div class="owfig"><div><b>${nu.length}</b><small>to bring in</small></div>${dup?`<div><b>${dup}</b><small>already here</small></div>`:''}${skip?`<div><b>${skip}</b><small>left out</small></div>`:''}</div><div class="sl">Who is who</div>${X.I.names.map((n,j)=>fd(esc(n),`<select data-xpm="${j}"><option value="">Not on this trip</option>${T.people.map(p=>`<option value="${p.id}"${X.map[j]===p.id?' selected':''}>${esc(p.name)}</option>`).join('')}</select>`)).join('')}${twice?'<div class="owsay">Two of them are the same person</div>':''}
    <div class="sl">In the file</div><div class="owpp">${nu.slice(0,6).map(e=>`<div><span><b>${esc(e.k==='pay'?xpName(e.from)+' paid '+xpName(e.to,1):e.ti)}</b><small>${esc(xpDate(e.on))}</small></span><b>${xpM(e.v,e.cur)}</b></div>`).join('')}</div></div><div class="pfoot"><span style="margin-left:auto"></span><button class="pri" data-act="xpimpgo"${nu.length&&!twice?'':' disabled'}>Bring in ${nu.length}</button></div>`};

// ---- receipts ----
// small enough to travel with the trip: about 40 KB each, and no more than XPRC for all of them
const XPRC=700e3;
async function xpSmall(f){let s=null;try{const b=await createImageBitmap(f);for(const [px,q] of [[1000,.55],[860,.45],[720,.4],[600,.35]]){const k=Math.min(1,px/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext('2d').drawImage(b,0,0,c.width,c.height);s=c.toDataURL('image/webp',q);if(!/^data:image\/webp/.test(s))s=c.toDataURL('image/jpeg',q);if(s.length<56e3)break}}catch(e){s=null}return s}
const xpRcSize=()=>(T.exp||[]).reduce((s,e)=>s+(e.rc||[]).reduce((a,x)=>a+x.length,0),0);
// no room left: first the receipts of deleted expenses go, then it says so
function xpRoom(e){const nu=(e.rc||[]).reduce((a,x)=>a+x.length,0),old=((T.exp||[]).find(x=>x.id===e.id)||{}).rc||[],had=old.reduce((a,x)=>a+x.length,0);if(xpRcSize()-had+nu<=XPRC)return true;for(const x of T.exp||[])if(x.del&&x.rc)delete x.rc;if(xpRcSize()-had+nu<=XPRC)return true;toast('No room for more receipts: take out an old one');return false}
async function xpReceiptIn(f,how){const s=await xpSmall(f);if(!s){toast('That photo could not be opened');return}if(how==='new'){XP.files=[];xpDraft(XP.q.trim()?xpFromLine(XP.q):xpNewE());XP.D.auto=true}XP.D.rc.push(s);XP.files.push(f);if(how==='new')openPanel('xp');else xpSide()}
// read on this device: the photo goes nowhere, only the reader and its dictionary are fetched, the first time
const XPOCR='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
async function xpRead(){const f=XP.files[XP.files.length-1],D=XP.D;if(!f||!D)return;const lang=D.cur==='JPY'?['jpn','eng']:D.cur==='CNY'||D.cur==='HKD'||D.cur==='TWD'?['chi_sim','eng']:['eng'],B=busy({title:'Reading the receipt',text:'Getting the reader'});let w=null;
  try{if(!window.Tesseract)await new Promise((ok,no)=>{const s=document.createElement('script');s.src=XPOCR;s.crossOrigin='anonymous';s.integrity='sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F';s.onload=ok;s.onerror=no;document.head.append(s)});if(B.off)return;
    w=await Tesseract.createWorker(lang,1,{logger:m=>{if(!B.off)B.step(m.status==='recognizing text'?.5+m.progress*.5:/load/.test(m.status)?.05+m.progress*.4:.05,m.status==='recognizing text'?'Reading it':'Getting the reader')}});if(B.off)return;
    const r=await w.recognize(f);if(B.off)return;const R=xpReceipt(r.data.text);B.end();if(XP.D!==D)return;if(R.tot==null){toast('No total could be read: type it in');return}
    if(R.cur&&R.cur!==D.cur){D.cur=R.cur;D.r=rate(R.cur)}D.v=xpRound(R.tot,D.cur);D.vt=xpF(D.v,D.cur);if(!D.ti&&R.shop){D.ti=R.shop;D.cat=xpCat(R.shop);if(D.cat==='other')D.cat='food'}if(R.on)D.on=R.on;
    const sum=R.items.reduce((s,i)=>s+i.v,0);if(R.items.length>1&&sum<=R.tot*1.02){D.li=R.items.map(i=>({n:i.n,v:i.v,w:[]}));const x=xpRound(R.tot-sum,D.cur);D.xt=x>0?{tax:x}:x<0?{off:-x}:{}}XP.files=[];xpSide();toast('Check that '+xpM(D.v,D.cur)+' is right')}
  catch(e){B.end();toast(navigator.onLine?'It could not be read: type it in':'Reading a receipt needs a connection the first time')}finally{if(w)w.terminate()}}
