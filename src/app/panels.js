// ---------- side panels ----------
// one ticket card for flights and trains: big codes, a line with the vehicle in the middle, a torn-off strip with the price
function tkCard(o){return `<div class="tkt ${o.on?'on':''}" ${o.attrs}><div class="tkm">
  <div class="tke"><small>${esc(o.fromName)}</small><b>${esc(o.fromCode)}</b><small>${esc(o.fromTime||'—')}</small></div>
  <div class="tkmid"><small>${o.midTop}</small><div class="tkl"><i></i><span>${ic(o.icon,15,2.2)}</span><i></i></div><small>${esc(o.dur||'')}</small></div>
  <div class="tke r"><small>${esc(o.toName)}</small><b>${esc(o.toCode)}</b><small>${o.toTime||'—'}</small></div></div>
  ${o.extra||''}<div class="tkf"><span class="tks">${o.status}</span><span class="tkp">${o.price}${o.price&&!o.plain?'<small>/each</small>':''}</span></div></div>`}
const AP=new Map((typeof AIRPORTS!=='undefined'?AIRPORTS:[]).map(a=>[a[0],{code:a[0],name:a[1],city:a[2],country:a[3],lat:a[4],lon:a[5]}]));
const PANEL_INIT={};
function phd(icn,bg,fg,title,sub){return `<div class="phd"><span class="mi" style="background:${fg}">${ic(icn,16)}</span><div style="min-width:0"><b>${title}</b>${sub?`<div class="sub">${sub}</div>`:''}</div><button class="ib" data-act="close" aria-label="Close" style="margin-left:auto">${ic('x',16)}</button></div>`}
function fd(label,inner,style=''){return `<label class="fd" style="${style}"><span>${label}</span>${inner}</label>`}
function daySelect(name,val,withNone=true){const n=tripDays();return `<select data-f="${name}">${withNone?`<option value="" ${val==null?'selected':''}>No date yet</option>`:''}${Array.from({length:n},(_,k)=>`<option value="${k+1}" ${val===k+1?'selected':''}>Day ${k+1} · ${fmtDay(k+1,{weekday:'short',day:'numeric',month:'short'})} · ${esc(cName(cityOnDay(k+1)))}</option>`).join('')}</select>`}
function curSelect(name,val){return `<select data-f="${name}">${Object.keys(T.rates).map(c=>`<option ${c===val?'selected':''}>${c}</option>`).join('')}</select>`}
function renderPanel(){const p=UI.panel;const F=PANELS[p];return F?F():''}
function F(k,d){return UI.form&&UI.form[k]!=null?UI.form[k]:d}
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.f;if(!k||!e.target.closest('.side,.modal'))return;UI.form=UI.form||{};UI.form[k]=e.target.type==='checkbox'?e.target.checked:e.target.value;
  if(e.target.dataset.live!=null){const fn=LIVE[UI.panel];if(fn)fn(e.target)}});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.f;if(!k||!e.target.closest('.side'))return;if(e.target.tagName==='SELECT'&&e.target.dataset.rerender!=null){UI.form[k]=e.target.value;render()}});
const LIVE={};
function newItem(o){return Object.assign({id:uid(),kind:'idea',title:'',city:null,dOff:null,t:null,dur:60,price:null,cur:'COP',per:'each',who:null,status:'idea',by:ME,votes:[],comments:[],photos:[],at:Date.now()},o)}
function placeOnDay(it,day){if(!day){it.dOff=null;return}const c=cityOnDay(+day);it.city=c.id;it.dOff=+day-cityStarts()[c.id];if(!it.t)it.t=freeSlot(+day,it.dur,it.id)}
// the fetched fare for a leg, as the form's starting value
function fxD(a,b,k){const fx=((typeof PRICES!=='undefined'?PRICES.legs:[])||[]).find(l=>l.from===a&&l.to===b);return fx?(k==='p'?fmtN(fx.price):durTxt(fx.minutes)):''}
function nextAlt(g){const a=altsOf(g);return String.fromCharCode(65+a.length)}

// airport field with suggestions
function apBig(name,label,val){const A=AP.get((val||'').toUpperCase());return `<small>${label}</small><span style="position:relative;display:block"><input class="apbig" data-f="${name}" data-ap value="${esc(val||'')}" placeholder="code" autocomplete="off" aria-label="${label}"><div class="sug hide"></div></span><small>${esc(A?A.city:'type a city or code')}</small>`}
function apField(name,label,val){return `<label class="fd" style="position:relative"><span>${label}</span><input data-f="${name}" data-ap value="${esc(val||'')}" placeholder="City or code" autocomplete="off"><div class="sug hide"></div></label>`}
document.addEventListener('input',e=>{if(e.target.dataset.ap==null)return;const q=e.target.value.trim().toLowerCase();const box=e.target.parentElement.querySelector('.sug');if(q.length<2){box.classList.add('hide');return}
  const res=[];for(const a of AP.values()){if(a.code.toLowerCase()===q||a.city.toLowerCase().startsWith(q)||a.name.toLowerCase().includes(q))res.push(a);if(res.length>40)break}
  res.sort((a,b)=>(b.code.toLowerCase()===q)-(a.code.toLowerCase()===q));
  box.innerHTML=res.slice(0,8).map(a=>`<div data-pick="${a.code}"><b>${a.code}</b><span>${esc(a.city)}</span><small>${esc(a.country)}</small></div>`).join('')||'<div>No airport found</div>';box.classList.remove('hide')});
document.addEventListener('mousedown',e=>{const p=e.target.closest('[data-pick]');if(!p)return;e.preventDefault();const inp=p.parentElement.parentElement.querySelector('input');inp.value=p.dataset.pick;UI.form[inp.dataset.f]=p.dataset.pick;p.parentElement.classList.add('hide');render()});
document.addEventListener('focusout',e=>{if(e.target.dataset&&e.target.dataset.ap!=null)setTimeout(()=>{const b=e.target.parentElement&&e.target.parentElement.querySelector('.sug');if(b)b.classList.add('hide')},150)});

const AIRC={IB:'#D7192D',TK:'#C8102E',QR:'#5C0632',KE:'#00256C',AV:'#DA291C',CA:'#E60012',MU:'#1A4A8D',CZ:'#0B5FA5',NH:'#13448F',JL:'#C8102E',LH:'#05164D',AF:'#002157',KL:'#00A1DE',EK:'#D71921',UX:'#1F3F7A',LA:'#1B0088',CM:'#0F4D92',AM:'#0B2343'};
function airLogo(code){code=(code||'').slice(0,2).toUpperCase()||'✈';return `<span class="alt" style="background:${AIRC[code]||'var(--ink-2)'}">${esc(code)}</span>`}
function codeOf(i){return i.air||(i.sub||'').match(/\b([A-Z0-9]{2}) ?\d{2,4}\b/)?.[1]||''}

// ---------- FLIGHT ----------
// ---------- FLIGHT form: the route as a list of airports with times and flight numbers, like the classic page ----------
const FTZ={China:'Asia/Shanghai',Japan:'Asia/Tokyo',Colombia:'America/Bogota',Spain:'Europe/Madrid',France:'Europe/Paris','South Korea':'Asia/Seoul',Netherlands:'Europe/Amsterdam',Germany:'Europe/Berlin','United Kingdom':'Europe/London','United States':'America/New_York',Mexico:'America/Mexico_City',Panama:'America/Panama','Hong Kong':'Asia/Hong_Kong',Qatar:'Asia/Qatar','United Arab Emirates':'Asia/Dubai',Turkey:'Europe/Istanbul',Italy:'Europe/Rome',Portugal:'Europe/Lisbon',Taiwan:'Asia/Taipei',Singapore:'Asia/Singapore',Thailand:'Asia/Bangkok',Canada:'America/Toronto'};
const ftzC=new Map();
function fTz(code,day){const a=AP.get(code);if(!a)return null;const k=code+day;if(ftzC.has(k))return ftzC.get(k);let o=Math.round(a.lon/15)*60;const tz=FTZ[a.country];
  if(tz)try{const d=new Date(dateOf(day||1).getTime()+12*36e5);const p=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}).formatToParts(d);const g=t=>+p.find(x=>x.type===t).value;o=Math.round((Date.UTC(g('year'),g('month')-1,g('day'),g('hour')%24,g('minute'))-d.getTime())/6e4)}catch(e){}
  ftzC.set(k,o);return o}
function flightStopsTxt(i){const st=i&&i.stops||[];if(!st.length)return '';return (st.length===1?'1 stop':st.length+' stops')+' · '+st.map(x=>apCity(x.ap)).join(', ')}
function stopLay(x){const a=toMin(x.arr),b=toMin(x.dep);return a!=null&&b!=null?((x.dDep||0)-(x.dArr||0))*1440+b-a:null}
const apCity=c=>{const a=AP.get(c);return a?a.city.replace(/ \(.*\)$/,''):c};
const fEst=(a,b)=>{const A=AP.get(a),B=AP.get(b);return A&&B?Math.round(km(A,B)/830*60+30):null};
// days after departure for each arrival and departure, flight times and layovers, from local times and time zones
function fPlan(P,day){const n=P.length,o={arr:[],dep:[0],dur:[],lay:[],est:[]};let u=null;const d0=toMin(P[0].dep),z0=fTz(P[0].ap,day);if(d0!=null&&z0!=null)u=d0-z0;
  for(let i=0;i<n-1;i++){o.est[i]=fEst(P[i].ap,P[i+1].ap);const a=toMin(P[i+1].arr),za=fTz(P[i+1].ap,day);let ad=null;
    if(u!=null&&a!=null&&za!=null){let best=null;for(let d=-1;d<=3;d++){const dur=d*1440+a-za-u;if(dur<15||dur>30*60)continue;const sc=o.est[i]!=null?Math.abs(dur-o.est[i]):dur;if(!best||sc<best.sc)best={d,dur,sc}}if(best){ad=best.d;o.dur[i]=best.dur;o.arr[i+1]=ad}}
    if(o.dur[i]==null&&o.est[i]!=null&&u!=null&&za!=null){const m=u+o.est[i]+za;o.arr[i+1]=Math.floor(m/1440);o.guess=o.guess||[];o.guess[i+1]=toHHMM(((m%1440)+1440)%1440)}
    u=null;if(i+1<n-1){const b=toMin(P[i+1].dep),aa=a!=null?a:(o.guess&&o.guess[i+1]?toMin(o.guess[i+1]):null);if(aa!=null&&b!=null){const lay=b>=aa?b-aa:b-aa+1440;o.lay[i+1]=lay;const ad2=o.arr[i+1]!=null?o.arr[i+1]:0;o.dep[i+1]=ad2+(b>=aa?0:1);if(za!=null)u=o.dep[i+1]*1440+b-za}}
    else if(i+1<n-1){const b=toMin(P[i+1].dep);o.dep[i+1]=o.arr[i+1]||0;if(b!=null&&za!=null&&o.arr[i+1]!=null)u=o.dep[i+1]*1440+b-za}}
  const durs=o.dur.slice(0,n-1);if(durs.length===n-1&&durs.every(x=>x!=null)&&P.slice(1,-1).every((_,k)=>o.lay[k+1]!=null))o.total=durs.reduce((s,x)=>s+x,0)+o.lay.filter(x=>x!=null).reduce((s,x)=>s+x,0);
  return o}
function normT(v){v=String(v||'').trim().toLowerCase();if(!v)return '';const pm=/p/.test(v),am=/a/.test(v);let m=v.replace(/[^\d:]/g,'');let h,mi;if(m.includes(':'))[h,mi]=m.split(':');else if(m.length<=2){h=m;mi='0'}else{h=m.slice(0,m.length-2);mi=m.slice(-2)}h=+h;mi=+mi;if(isNaN(h)||isNaN(mi)||mi>59)return '';if(pm&&h<12)h+=12;if(am&&h===12)h=0;if(h>23)return '';return String(h).padStart(2,'0')+':'+String(mi).padStart(2,'0')}
function fPts(){const f=UI.form;f.pts=f.pts||[{ap:'',arr:'',dep:'',fno:''},{ap:'',arr:'',dep:'',fno:''}];
  f.pts.forEach((p,k)=>{for(const q of ['ap','arr','dep','fno']){const v=f['p'+k+q];if(v!=null){p[q]=q==='ap'?String(v).toUpperCase().trim():(q==='arr'||q==='dep')?normT(v):v;delete f['p'+k+q]}}});return f.pts}
function fRoutes(codes){const g=new Map();for(const i of T.items.filter(i=>i.kind==='flight'&&i.grp)){if(!g.has(i.grp))g.set(i.grp,[])}
  const out=[];for(const grp of g.keys())for(const a of altsOf(grp)){const its=groupItems(grp).filter(i=>i.alt===a).sort((p,q)=>(dayOfItem(p)||0)-(dayOfItem(q)||0)||(p.t||'').localeCompare(q.t||''));if(!its.length)continue;
    if(its[0].from===codes[0]||its[its.length-1].to===codes[codes.length-1])out.push({grp,a,its})}return out}
function fRouteHTML(){const f=UI.form,P=fPts(),day=+(f.day||1),o=fPlan(P,day),n=P.length;
  const plus=d=>d>0?`<sup>+${d}</sup>`:d<0?`<sup>${d}</sup>`:'';
  let h=`<div class="frt${n===2?' two':''}">`;
  P.forEach((p,k)=>{const first=k===0,last=k===n-1,A=AP.get(p.ap);
    h+=`<div class="frp${first||last?' end':''}" data-k="${k}"><span class="frg" data-drag="fpt" data-k="${k}" title="Drag to reorder">${ic('grip',14,2)}</span><span class="frd${first||last?' end':''}"></span>
      <span class="fra"><input data-f="p${k}ap" data-ap value="${esc(p.ap)}" placeholder="${first?'From':last?'To':'Stop, e.g. CDG'}" autocomplete="off" aria-label="${first?'From':last?'To':'Stop '+k}"><div class="sug hide"></div><small>${A?esc(apCity(p.ap)+' · '+A.name):first?'Airport or city':last?'Airport or city':'Stop'}</small></span>
      ${first?'':`<span class="frt2"><input data-f="p${k}arr" class="ftm" value="${esc(p.arr)}" inputmode="numeric" maxlength="7" aria-label="Arrives" placeholder="${!p.arr&&o.guess&&o.guess[k]?'≈'+o.guess[k]:'--:--'}">${plus(o.arr[k]||0)}<small>Arrives</small></span>`}
      ${last?'':`<span class="frt2"><input data-f="p${k}dep" class="ftm" value="${esc(p.dep)}" inputmode="numeric" maxlength="7" aria-label="Departs" placeholder="--:--">${k?plus(o.dep[k]||0):''}<small>Departs</small></span>`}
      ${first||last?'':`<button class="ib frx" data-act="fptx" data-k="${k}" aria-label="Remove this stop">${ic('x',12,2.6)}</button>`}</div>`;
    if(!first&&!last&&o.lay[k]!=null)h+=`<div class="frl${o.lay[k]>=360||o.lay[k]<60?' warn':''}">${ic('clock',12,2.2)} ${durTxt(o.lay[k])} layover in ${esc(apCity(p.ap))}${o.lay[k]>=360?' · long':o.lay[k]<60?' · short connection':''}</div>`;
    if(!last){const q=P[k+1];const gf=p.ap&&q.ap?'https://www.google.com/travel/flights?q='+encodeURIComponent('Flights from '+p.ap+' to '+q.ap+' on '+dateOf(day).toISOString().slice(0,10)+' one way'):'';
      const tt=o.dur[k]!=null?durTxt(o.dur[k])+((o.arr[k+1]||0)>(o.dep[k]||0)?' · overnight':''):o.est[k]!=null?'≈ '+durTxt(o.est[k]):'';
      h+=`<div class="frf"><span></span><span class="frln"></span><input data-f="p${k}fno" value="${esc(p.fno)}" placeholder="Flight, e.g. AF 475 · Air France" autocomplete="off"><small>${tt}${gf?` · <a href="${gf}" target="_blank" rel="noopener">Google Flights ↗</a>`:''}</small></div>`}});
  h+=`<div class="frb"><button class="fra2" data-act="fptadd">${ic('plus',13,2.6)} Add stop</button><button class="fra2" data-act="fswap">${ic('swap',13,2.4)} Reverse</button><span>${o.total!=null?'Total '+durTxt(o.total):''}</span></div></div>`;
  return h}
function fPriceHTML(){const f=UI.form,P=fPts(),codes=P.map(p=>p.ap).filter(Boolean);const pay=f.pay==='miles'?'miles':'cash';
  const fx=[];for(let k=1;k<codes.length;k++){const v=parseAmt(fxD(codes[k-1],codes[k],'p'));if(typeof v==='number')fx.push(v)}const sug=fx.length===codes.length-1&&fx.length?fmtN(fx.reduce((s,x)=>s+x,0)):'';
  const k=T.milesK||53548.33;const curs=Object.keys(T.rates);
  return `<div class="fpay"><span>Pay with</span><div class="segs"><button class="${pay==='cash'?'on':''}" data-act="fpay" data-v="cash">Cash</button><button class="${pay==='miles'?'on':''}" data-act="fpay" data-v="miles">LifeMiles</button></div></div>
  ${pay==='miles'?`<div class="frow">${fd('Miles',`<input data-amt data-f="miles" value="${esc(F('miles',''))}" placeholder="35,000" inputmode="numeric">`)}${fd('Plus taxes & fees',`<input data-f="mtax" value="${esc(F('mtax',''))}" placeholder="250k">`)}</div><div class="k">1,000 miles ≈ ${fmtN(k)} COP</div>`
  :`<label class="fd"><span>Price each${codes.length>2?' · whole trip':''}</span><span class="famt"><select data-f="pcur">${curs.map(c=>`<option ${c===F('pcur','COP')?'selected':''}>${c}</option>`).join('')}</select><input data-amt data-f="price" value="${esc(F('price',sug))}" placeholder="2.45M or 850k" inputmode="decimal"></span></label>`}
  <details class="fdays"${(f.days||[]).length?' open':''}><summary>${ic('plus',12,2.6)} Days it flies (optional)</summary><div class="segs fdw">${[['1','Mo'],['2','Tu'],['3','We'],['4','Th'],['5','Fr'],['6','Sa'],['0','Su']].map(([d,n])=>`<button class="${(f.days||[]).includes(+d)?'on':''}" data-act="fday2" data-d="${d}">${n}</button>`).join('')}</div></details>`}
function fEditExtras(){const f=UI.form,its=(f.replace||[]).map(id=>T.items.find(x=>x.id===id)).filter(Boolean),i=its[0];if(!i)return '';
  const alts=i.grp?altsOf(i.grp):[];
  return `${alts.length>1?`<div class="finto"><span class="k">Option</span><div class="fichips">${alts.map(a=>`<button class="wchip ${a===i.alt?'on':''}" data-act="faltpick" data-a="${a}">Option ${a}${T.choice[i.grp]===a?' · the plan':''}</button>`).join('')}</div></div>`:''}
  <div class="stseg">${[['','Not booked'],['booked','Booked'],['paid','Paid']].map(([k,n])=>`<button class="${(f.st||'')===k?'on':''}" data-act="fst" data-s="${k}">${n}</button>`).join('')}</div>
  <div style="display:flex;align-items:center;gap:8px"><span class="k">Who</span><span class="who">${T.people.map(p=>`<span data-act="fwho" data-w="${p.id}">${av(p.id,24,(f.who||[]).includes(p.id)?'':'opacity:.3')}</span>`).join('')}</span></div>
  ${fd('Notes',`<textarea data-f="note" rows="2" placeholder="Booking code, baggage, seats">${esc(f.note||'')}</textarea>`)}`}
function fIntoHTML(){const f=UI.form,codes=fPts().map(p=>p.ap).filter(Boolean);if(f.replace)return fEditExtras();
  const rs=fRoutes(codes);if(!rs.length)return '';const v=f.into||'new';
  return `<div class="finto"><span>Adding to</span><div class="fichips"><button class="${v==='new'?'on':''}" data-act="finto" data-v="new">A new option</button>${rs.map(r=>{const id=r.grp+':'+r.a,tot=r.its.reduce((s,i)=>s+(eachCost(i)||0),0);return `<button class="${v===id?'on':''}" data-act="finto" data-v="${id}">Option ${r.a} · ${esc(r.its[0].from+' → '+r.its[r.its.length-1].to)}${tot?' · '+fmtK(tot):''}</button>`}).join('')}</div></div>`}
// legs in travel order: follow the airports (to → from), then day and time
function legChain(its){const dd=x=>(dayOfItem(x)||0)+(x.dayShift||0);const a=its.slice().sort((p,q)=>dd(p)-dd(q)||(p.t||'').localeCompare(q.t||''));
  const tos=new Set(a.map(x=>x.to));let cur=a.find(x=>!tos.has(x.from))||a[0];const out=[];const left=a.slice();
  while(cur){out.push(cur);left.splice(left.indexOf(cur),1);cur=left.find(x=>x.from===cur.to)||left[0]}return out}
function fEditOpen(id){const i=T.items.find(x=>x.id===id);if(!i)return;
  if(i.stops&&i.stops.length){openPanel('flight','edit');const f=UI.form;f.replace=[i.id];f.replaceLbl=i.from+' → '+i.to;f.grp=i.grp||null;f.alt=i.alt||null;f.day=String(dayOfItem(i)||1);const fn=i.fnos||[];
    const za=fTz(i.from,1),zb=fTz(i.to,1);const arr=i.t&&i.dur&&za!=null&&zb!=null?toHHMM(((toMin(i.t)-za+i.dur+zb)%1440+1440)%1440):'';
    f.pts=[{ap:i.from,arr:'',dep:i.t||'',fno:fn[0]||''},...i.stops.map((x,k)=>({ap:x.ap,arr:x.arr||'',dep:x.dep||'',fno:fn[k+1]||''})),{ap:i.to,arr,dep:'',fno:''}];
    if(eachCost(i))f.price=fmtN(eachCost(i));f.pcur='COP';f.days=i.days||[];f.st=['booked','paid'].includes(i.status)?i.status:'';f.who=sharers(i).slice();f.note=i.note||'';render();return}
  const its=legChain(i.grp?groupItems(i.grp).filter(x=>x.alt===i.alt):[i]);
  openPanel('flight','edit');const f=UI.form;f.replace=its.map(x=>x.id);f.replaceLbl=its[0].from+' → '+its[its.length-1].to;f.grp=i.grp||null;f.alt=i.alt||null;f.day=String((dayOfItem(its[0])||1)+(its[0].dayShift||0));
  f.pts=[...its.map((x,k)=>({ap:x.from||'',arr:k&&its[k-1].dur&&its[k-1].t?'':'',dep:x.t||'',fno:x.sub&&!/LifeMiles/.test(x.sub)?x.sub:''})),{ap:its[its.length-1].to||'',arr:'',dep:'',fno:''}];
  its.forEach((x,k)=>{if(x.t&&x.dur){const a=fTz(x.from,1),b=fTz(x.to,1);if(a!=null&&b!=null)f.pts[k+1].arr=toHHMM(((toMin(x.t)-a+x.dur+b)%1440+1440)%1440)}});
  const tot=its.reduce((s,x)=>s+(eachCost(x)||0),0);if(tot)f.price=fmtN(tot);f.pcur='COP';f.days=its[0].days||[];f.st=its[0].status==='booked'||its[0].status==='paid'?its[0].status:'';f.who=sharers(its[0]).slice();f.note=its[0].note||'';f.link=its[0].link||'';render()}
PANEL_INIT.flight=()=>{const a=UI.arg;if(a==='edit')return;UI.form={};const E=()=>({ap:'',arr:'',dep:'',fno:''});
  if(a&&a.includes('>')){const [x,y]=a.split('>').map(cityById);UI.form.pts=[{...E(),ap:CITY_AP[x.name]||''},{...E(),ap:CITY_AP[y.name]||''}];UI.form.day=String(cityStarts()[y.id])}
  else{UI.form.pts=[E(),E()];UI.form.day=String(UI.day||1)}render()};
var PANELS={};
PANELS.flight=()=>{const f=UI.form;const P0=fPts();f.from=P0[0].ap;f.to=P0[P0.length-1].ap;f.stops=P0.slice(1,-1).map(p=>p.ap);const codes=P0.map(p=>p.ap).filter(Boolean);const day=+(f.day||1);
  const legs=[];for(let k=1;k<codes.length;k++)legs.push([codes[k-1],codes[k]]);
  const fetched=(typeof PRICES!=='undefined'?PRICES.legs:[])||[];
  // options already in the trip for this route, and fetched fares
  const sameRoute=T.items.filter(i=>i.kind==='flight'&&(i.from===f.from||i.to===f.to));const grps=[...new Set(sameRoute.map(i=>i.grp).filter(Boolean))];
  let cards='';const alts=[];
  for(const g of grps)for(const a of altsOf(g)){const its=groupItems(g).filter(i=>i.alt===a);const tot=its.reduce((s,i)=>s+(eachCost(i)||0),0);const mins=its.reduce((s,i)=>s+(i.dur||0),0);alts.push({g,a,its,tot,mins,stops:its.length-1+its.reduce((s,i)=>s+(+((i.sub||'').match(/(\d) stop/)||[0,0])[1]),0)})}
  const best=alts.slice().sort((x,y)=>(x.tot/1e5+x.mins/60)-(y.tot/1e5+y.mins/60))[0],cheap=alts.slice().sort((x,y)=>x.tot-y.tot)[0],fast=alts.slice().sort((x,y)=>x.mins-y.mins)[0];
  const airlineOf=o=>((o.its[0].sub||'').split('·')[0]||'').trim();const airlines=[...new Set(alts.map(airlineOf).filter(Boolean))];
  const fs=f.fstops||'any',fa=f.fair||'';const sortBy=f.sort||'best';const shown=alts.filter(o=>(fs==='any'||(fs==='0'?o.stops===0:o.stops<=1))&&(!fa||airlineOf(o)===fa)).slice().sort(sortBy==='cheap'?(x,y)=>x.tot-y.tot:sortBy==='fast'?(x,y)=>x.mins-y.mins:(x,y)=>(x.tot/1e5+x.mins/60)-(y.tot/1e5+y.mins/60));
  for(const o of shown){const first=o.its[0],last=o.its[o.its.length-1];const on=T.choice[o.g]===o.a;const tag=o===best?['Best','#ECFDF5','#047857']:o===cheap?['Cheapest','#EFF6FF','#1D4ED8']:o===fast?['Fastest','#FFF7ED','#C2410C']:null;
    const A0=AP.get(first.from)||{city:first.from},B0=AP.get(last.to)||{city:last.to};const nums=o.its.map(i=>((i.sub||'').match(/\b[A-Z0-9]{2}\s?\d{2,4}\b/)||[''])[0]).filter(Boolean);
    const legsHtml=on?`<div class="klegs">${o.its.map((i,k)=>{let lay='';if(k){const p=o.its[k-1];const pe=toMin(p.t)!=null?toMin(p.t)+(p.dur||0):null,ns=toMin(i.t);if(pe!=null&&ns!=null){const g=((ns-pe)%1440+1440)%1440;lay=`<div class="klay">${ic('clock',12)} ${durTxt(g)} layover in ${esc((AP.get(p.to)||{city:p.to}).city)}</div>`}}
        const e=eachCost(i);return lay+`<div class="kleg">${airLogo(codeOf(i))}<div><b>${esc(i.from)} → ${esc(i.to)}</b><small>${esc(i.sub||'')}${i.dur?' · '+durTxt(i.dur):''}</small></div><span>${e!=null?fmtN(e):'<span class="np">add price</span>'}</span></div>`}).join('')}<div class="klay">${ic('ticket',12)} Economy · ${o.its.length} ticket${o.its.length>1?'s':''} · ${nPeople()} seats</div></div>`:'';
    const stops=o.its.length>1?'via '+o.its.slice(0,-1).map(i=>i.to).join(', '):'Nonstop';
    cards+=tkCard({on,attrs:`data-act="choose" data-g="${o.g}" data-a="${o.a}"`,fromName:A0.city,fromCode:first.from||'',fromTime:first.t,toName:B0.city,toCode:last.to||'',toTime:last.t&&last.dur?toHHMM((toMin(last.t)+last.dur)%1440)+(toMin(last.t)+last.dur>=1440?'<sup>+1</sup>':''):'',
      midTop:esc(((first.sub||'').split('·')[0]||'').trim()+(nums.length?' · '+nums.join(' '):'')),icon:'plane',dur:durTxt(o.mins)+' trip',extra:legsHtml,
      status:`${on?ic('check',13,3)+' ':''}${tag?tag[0]+' · ':''}${esc(stops)}`,price:fmtN(o.tot)})}
  const legRows=legs.map(([a,b])=>{const fx=fetched.find(l=>l.from===a&&l.to===b);const A=AP.get(a),B=AP.get(b);const dist=A&&B?Math.round(km(A,B)):null;
    const gf='https://www.google.com/travel/flights?q='+encodeURIComponent('Flights from '+a+' to '+b+' on '+dateOf(day).toISOString().slice(0,10)+' one way');
    return `<div class="res"><div style="display:flex;align-items:center;gap:8px">${airLogo(fx?(fx.numbers||'').slice(0,2):'')}<b>${a} → ${b}</b><span class="k">${dist?fmtN(dist)+' km':''}</span><a class="k" style="margin-left:auto;color:var(--link);font-weight:600" href="${gf}" target="_blank" rel="noopener">Google Flights ↗</a></div>
      ${fx?`<div class="k">${esc(fx.airline)} · ${esc(fx.numbers||'')} · ${fx.stops?fx.stops+' stop'+(fx.stops>1?'s':''):'nonstop'} · ${durTxt(fx.minutes)} · found ${esc(PRICES.fetched)} for ${esc(fx.date)}</div>`:''}
      <div class="frow">${fd('Price each',`<input data-amt data-f="p_${a}_${b}" value="${esc(F('p_'+a+'_'+b,fx?fmtN(fx.price):''))}" placeholder="2.4M or 850k">`)}${fd('Departs',`<input type="time" data-f="t_${a}_${b}" value="${esc(F('t_'+a+'_'+b,''))}">`)}${fd('Takes',`<input data-f="m_${a}_${b}" value="${esc(F('m_'+a+'_'+b,fx?durTxt(fx.minutes):''))}" placeholder="9 h 40 m">`)}</div></div>`}).join('');
  const miles=F('miles','');const k=T.milesK||53548.33;const ftot=legs.reduce((s,[a,b])=>{const v=parseAmt(F('p_'+a+'_'+b,fxD(a,b,'p')));return s+(typeof v==='number'?v:0)},0);
  return phd('plane','#EFF6FF','#1D4ED8',f.replace?'Edit flight':'Add a flight','')+`<div class="pbody">
  <div class="fdate"><label class="fchip">${ic('cal',13)}${daySelect('day',+f.day||null,false)}</label><span class="fchip">${ic('users',13)} ${nPeople()} travellers</span></div>
  ${fRouteHTML()}
  ${tkEd(f)}${fPriceHTML()}
  ${fIntoHTML()}
  ${alts.length&&!f.replace?`<div class="sorts"><button class="${sortBy==='best'?'on':''}" data-act="fsort" data-s="best"><b>Best</b><span>${fmtN(best.tot)}</span><small>${durTxt(best.mins)}</small></button><button class="${sortBy==='cheap'?'on':''}" data-act="fsort" data-s="cheap"><b>Cheapest</b><span>${fmtN(cheap.tot)}</span><small>${durTxt(cheap.mins)}</small></button><button class="${sortBy==='fast'?'on':''}" data-act="fsort" data-s="fast"><b>Fastest</b><span>${fmtN(fast.tot)}</span><small>${durTxt(fast.mins)}</small></button></div>
  <div class="ffil"><label>Stops <select data-f="fstops" data-rerender><option value="any" ${fs==='any'?'selected':''}>Any</option><option value="0" ${fs==='0'?'selected':''}>Nonstop</option><option value="1" ${fs==='1'?'selected':''}>1 stop at most</option></select></label>${airlines.length>1?`<label>Airlines <select data-f="fair" data-rerender><option value="">All</option>${airlines.map(x=>`<option ${x===fa?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`:''}<span class="k">${shown.length} of ${alts.length} · each price is for one person</span></div>
  <div class="sl osl">Options in the trip</div>${cards?`<div class="tklist" style="--tk:var(--link)">${cards}</div>`:'<div class="k">No option matches these filters.</div>'}`:''}
  <div class="hint">${ic('info',13)}<span>Fares come from Google Flights through the repository’s price action (${esc(typeof PRICES!=='undefined'?PRICES.fetched:'')}). To fetch new routes or dates, edit <a href="https://github.com/HImashiu/Flights/edit/main/src/price-request.json" target="_blank" rel="noopener">price-request.json</a>; the page updates itself.</span></div></div>
  <div class="pfoot"><div><div class="k">${esc(codes.length>1?codes.join(' → '):'Choose the airports')} · Day ${day}</div><b>${fTotal()?fmtN(fTotal()):'—'}</b> <span class="k">each</span></div><span style="margin-left:auto"></span>${f.replace?`<button class="sec dang" data-act="fdel">${ic('trash',13)} Delete</button>`:''}<button class="pri" data-act="fsave">${f.replace?'Save':'Add to Day '+day}</button></div>`};
function fTotal(){const f=UI.form;if(f.pay==='miles'){const mi=parseAmt(f.miles||''),tx=parseAmt(f.mtax||0)||0;return typeof mi==='number'?mi/1000*(T.milesK||53548.33)+(+tx||0):0}const v=parseAmt(F('price',''));const n=typeof v==='number'?v:v&&v.v;if(!n)return 0;const cur=(v&&v.cur)||F('pcur','COP');return cur==='COP'?n:toCOP(n,cur)}
// ---------- FLIGHTS: every flight in the trip as a ticket, journey by journey ----------
function journeyCard(its,on,attrs,status){const first=its[0],last=its[its.length-1],A0=AP.get(first.from)||{city:first.from||''},B0=AP.get(last.to)||{city:last.to||''};
  const tot=its.reduce((s,i)=>s+(eachCost(i)||0),0),mins=its.reduce((s,i)=>s+(i.dur||0),0),nums=its.map(i=>((i.sub||'').match(/\b[A-Z0-9]{2}\s?\d{2,4}\b/)||[''])[0]).filter(Boolean);
  const day=dayOfItem(first),when=day?fmtDay(day,{weekday:'short',day:'numeric',month:'short'}):'No date yet';
  const legs=its.length>1?`<div class="klegs">${its.map(i=>{const e=eachCost(i);return `<div class="kleg">${airLogo(codeOf(i))}<div><b>${esc(i.from)} → ${esc(i.to)}</b><small>${esc(i.sub||'')}${i.dur?' · '+durTxt(i.dur):''}</small></div><span>${e!=null?fmtN(e):'<span class="np">add price</span>'}</span></div>`}).join('')}</div>`:'';
  return tkCard({on,attrs,fromName:A0.city,fromCode:first.from||'',fromTime:first.t,toName:B0.city,toCode:last.to||'',toTime:last.t&&last.dur?toHHMM((toMin(last.t)+last.dur)%1440):'',
    midTop:esc(when+(nums.length?' · '+nums.join(' '):'')),icon:'plane',dur:mins?durTxt(mins):(its.length>1?'via '+its.slice(0,-1).map(i=>i.to).join(', '):''),extra:legs,status,price:tot?fmtN(tot):'add price'})}
// options for one flight, compared on one line each: what it costs next to the chosen one, door to door, when it lands, who likes it
function flightRows(g,alts){return alts.map(a=>{const its=groupItems(g).filter(i=>i.alt===a).sort((p,q)=>(p.dOff||0)-(q.dOff||0)||(p.dayShift||0)-(q.dayShift||0));
  const first=its[0],last=its[its.length-1],tot=its.reduce((s,i)=>s+(eachCost(i)||0),0)||null,mins=its.reduce((s,i)=>s+(i.dur||0),0)||null;
  const stops=its.length>1?its.length-1:(first.stops||[]).length,arrM=last.t&&last.dur?toMin(last.t)+last.dur:null;
  return {a,its,tot,mins,stops,dep:first.t||'',arr:arrM==null?'':toHHMM(arrM%1440),plus:arrM==null?0:Math.floor(arrM/1440),vs:[...new Set(its.flatMap(i=>i.votes||[]))],air:((first.sub||'').match(/^[^·,]+/)||[''])[0].trim()}})}
function flightCompare(g,alts){const R=flightRows(g,alts),ch=T.choice[g]||'A',S=UI.form.fs||'best';
  const cheap=Math.min(...R.map(r=>r.tot||Infinity)),fast=Math.min(...R.map(r=>r.mins||Infinity)),N=Math.max(1,nPeople());
  const score=r=>(r.tot?r.tot/cheap:1.6)+(r.mins?r.mins/fast:1.6)*.6-r.vs.length/N*.5;
  const by={best:(x,y)=>score(x)-score(y),cheap:(x,y)=>(x.tot||1e15)-(y.tot||1e15),fast:(x,y)=>(x.mins||1e9)-(y.mins||1e9)}[S]||(()=>0);
  const on=R.find(r=>r.a===ch)||R[0],rest=R.filter(r=>r!==on).sort(by);
  const tag=r=>[r.tot&&r.tot===cheap&&R.length>1?'Cheapest':'',r.mins&&r.mins===fast&&R.length>1?'Fastest':''].filter(Boolean).join(' · ');
  const row=r=>{const d=r.tot!=null&&on.tot!=null?r.tot-on.tot:null,me=r.vs.includes(ME);
    return `<div class="tkrow" role="button" tabindex="0" data-act="choose" data-g="${g}" data-a="${r.a}" aria-label="Make option ${r.a} the plan"><span class="alt" style="background:var(--link)">${r.a}</span>
      <span class="tkrw"><b>${esc(r.dep)} – ${esc(r.arr)}${r.plus?`<sup>+${r.plus}</sup>`:''}</b><small>${r.stops?r.stops+(r.stops>1?' stops':' stop'):'Direct'}${r.mins?' · '+durTxt(r.mins):''}${r.air?' · '+esc(r.air):''}</small></span>
      <span class="tkrv">${r.vs.map(v=>av(v,18)).join('')}<em class="vb${me?' on':''}" role="button" data-act="fvote" data-g="${g}" data-a="${r.a}" aria-label="${me?'Take back my vote':'I like this one'}">${ic('heart',12,2.2)}</em></span>
      <span class="tkrp"><b>${d==null?(r.tot?fmtK(r.tot):'no price'):d===0?'Same':(d>0?'+':'−')+fmtK(Math.abs(d))}</b><small>${esc(tag(r))||'each'}</small></span></div>`};
  const head=on.its[0],day=dayOfItem(head);
  return `<div class="tkcmp"><div class="tkch"><b>${esc(head.from||'')} → ${esc(on.its[on.its.length-1].to||'')}</b><small>${day?esc(fmtDay(day,{weekday:'short',day:'numeric',month:'short'})):'No date yet'} · ${R.length} options${(()=>{const by=decideBy(g),L=voteLead(g);return (T.decided||{})[g]?' · decided by vote':by?' · decide by '+fmtDate(by)+(L&&L.n?', '+L.a+' leads '+L.n+'–'+L.m:''):''})()}</small>
    ${R.length>2?`<div class="segs">${[['best','Best'],['cheap','Cheapest'],['fast','Fastest']].map(([k,n])=>`<button class="${S===k?'on':''}" data-act="fcsort" data-k="${k}">${n}</button>`).join('')}</div>`:''}</div>
    <div class="tklist" style="--tk:var(--link)">${journeyCard(on.its,true,`data-item="${head.id}"`,ic('check',13,3)+' In the plan · option '+on.a)}${rest.map(row).join('')}</div></div>`}
Object.assign(ACT,{
  fcsort:t=>{UI.form.fs=t.dataset.k;render()},
  fvote:(t,e)=>{e.stopPropagation();const its=groupItems(t.dataset.g).filter(i=>i.alt===t.dataset.a);if(!its.length)return;const on=its.some(i=>(i.votes||[]).includes(ME));
    change(()=>its.forEach(i=>{i.votes=(i.votes||[]).filter(v=>v!==ME);if(!on)i.votes.push(ME)}),{text:(on?'took back a vote for ':'voted for ')+'option '+t.dataset.a,ref:its[0].id})}});
PANELS.flights=()=>{const fl=T.items.filter(i=>i.kind==='flight');const grps=[...new Set(fl.map(i=>i.grp).filter(Boolean))];let html='';
  const byDay=(a,b)=>(dayOfItem(a[0])||99)-(dayOfItem(b[0])||99);const J=[];
  for(const g of grps){const alts=altsOf(g);J.push({its:groupItems(g),g,alts})}
  for(const i of fl.filter(i=>!i.grp))J.push({its:[i]});
  J.sort((x,y)=>byDay(x.its,y.its));
  for(const j of J){if(j.g){html+=flightCompare(j.g,j.alts);continue}
    else{const i=j.its[0],on=inPlan(i);html+=`<div class="tklist" style="--tk:var(--link)">${journeyCard(j.its,on,`data-item="${i.id}"`,on?ic('check',13,3)+' In the plan':'Option')}</div>`}}
  return phd('plane','#EFF6FF','#1D4ED8','Flights','')+`<div class="pbody fls">${html||'<div class="k">No flights yet.</div>'}</div>
  <div class="pfoot"><div><div class="k">${fl.length} flight${fl.length===1?'':'s'} · ${nPeople()} travellers</div><b>${fmtN(fl.filter(inPlan).reduce((s,i)=>s+(eachCost(i)||0),0))}</b> <span class="k">each in the plan</span></div><span style="margin-left:auto"></span><button class="pri" data-act="panel" data-p="flight">${ic('plus',14,2.4)} Add a flight</button></div>`};
Object.assign(ACT,{
  froute:t=>{const id=t.dataset.id;ACT.eclose();fEditOpen(id)},
  fptadd:()=>{const P=fPts();P.splice(P.length-1,0,{ap:'',arr:'',dep:'',fno:''});render();const ins=$$('.frp .fra input');ins[ins.length-2]&&ins[ins.length-2].focus()},
  fptx:t=>{const P=fPts();P.splice(+t.dataset.k,1);render()},
  finto:t=>{UI.form.into=t.dataset.v;render()},
  fday2:t=>{const f=UI.form,d=+t.dataset.d;f.days=f.days||[];f.days=f.days.includes(d)?f.days.filter(x=>x!==d):[...f.days,d];render()},
  fst:t=>{UI.form.st=t.dataset.s;render()},
  fwho:t=>{const f=UI.form,w=t.dataset.w;f.who=f.who||T.people.map(p=>p.id);f.who=f.who.includes(w)?f.who.filter(x=>x!==w):[...f.who,w];if(!f.who.length)f.who=[w];render()},
  faltpick:t=>{const f=UI.form,i=T.items.find(x=>x.id===(f.replace||[])[0]);if(!i)return;const o=groupItems(i.grp).find(x=>x.alt===t.dataset.a);if(o)fEditOpen(o.id)},
  fdel:()=>{const ids=UI.form.replace||[];change(()=>T.items=T.items.filter(i=>!ids.includes(i.id)),{text:'deleted a flight'});UI.panel=null;render();toast('Flight deleted',true)},
  fsort:t=>{UI.form.sort=t.dataset.s;render()},
  fpay:t=>{UI.form.pay=t.dataset.v;render()},
  fswap:()=>{const P=fPts();const aps=P.map(p=>p.ap).reverse();P.forEach((p,k)=>{p.ap=aps[k];p.arr='';p.dep=''});render()},
  fsave:()=>{const f=UI.form,P=fPts();const day=+(f.day||1);if(P.some(p=>!p.ap)||P.length<2){toast(P[0].ap?'Fill in every airport, or remove the empty stop':'Choose where from and where to');return}
    const o=fPlan(P,day);const tot=fTotal();const n=P.length-1;let grp=null,alt=null;
    if(f.replace){grp=f.grp;alt=f.alt}else{const v=f.into||'new';if(v!=='new'){[grp,alt]=v.split(':')}else{const rs=fRoutes(P.map(p=>p.ap));if(rs.length){grp=rs[0].grp;alt=nextAlt(grp)}}}
    const durs=P.slice(0,-1).map((_,k)=>o.dur[k]!=null?o.dur[k]:(o.est[k]||180)),lays=P.slice(1,-1).map((_,j)=>o.lay[j+1]!=null?o.lay[j+1]:90);
    const fnos=P.slice(0,-1).map(p=>(p.fno||'').trim());const miles=f.pay==='miles'&&f.miles?fmtN(parseAmt(f.miles))+' LifeMiles + taxes':'';
    const it=newItem({kind:'flight',title:apCity(P[0].ap)+' → '+apCity(P[n].ap),from:P[0].ap,to:P[n].ap,price:tot||null,cur:'COP',t:P[0].dep||null,dur:o.total!=null?o.total:durs.reduce((x,y)=>x+y,0)+lays.reduce((x,y)=>x+y,0),status:'chosen',sub:fnos.filter(Boolean).join(' · ')||miles,grp:grp||undefined,alt:alt||undefined});
    if(n>1){it.stops=P.slice(1,-1).map((p,j)=>({ap:p.ap,arr:p.arr||(o.guess&&o.guess[j+1])||'',dep:p.dep||'',dArr:o.arr[j+1]||0,dDep:p.dep?o.dep[j+1]||0:o.arr[j+1]||0}));it.fnos=fnos}
    if(grp){it.status=f.replace?((T.items.find(x=>x.id===f.replace[0])||{}).status||'option'):'option'}
    if(f.replace){const old=T.items.find(x=>x.id===f.replace[0])||{};['by','comments','votes','paidBy','paid','link','local','photos','src','at'].forEach(q=>{if(old[q]!=null)it[q]=old[q]});if(old.id)it.id=old.id;
      if(f.st)it.status=f.st;else if(['booked','paid'].includes(it.status))it.status=grp?'option':'chosen';if(f.who&&f.who.length)it.who=f.who.slice();if(f.note!=null)it.note=f.note}
    if((f.days||[]).length)it.days=f.days.slice();placeOnDay(it,day);const its=[it];
    const lbl=P.map(p=>p.ap).join(' → ');
    change(()=>{if(f.replace)T.items=T.items.filter(i=>!f.replace.includes(i.id));T.items.push(...its);if(grp&&!T.choice[grp]&&!f.replace)T.choice[grp]=alt},{text:(f.replace?'changed ':'added ')+(alt&&!f.replace?'option '+alt+': ':'')+lbl,fold:1});
    UI.panel=null;render();toast((f.replace?'Saved ':'Added ')+lbl+(alt&&!f.replace?' as option '+alt:''),true)},
});

// ---------- TRAIN (same ticket design as flights) ----------
PANEL_INIT.train=()=>{const a=UI.arg;if(a==='edit')return;UI.form={};let x,y;if(a&&a.includes('>')){[x,y]=a.split('>').map(cityById)}else{const c=cityOnDay(UI.day),k=T.cities.indexOf(c);x=T.cities[k];y=T.cities[k+1]}
  UI.form.from=x&&CITY_STA[x.name]||'BJS';UI.form.to=y&&CITY_STA[y.name]||'SHH';UI.form.day=String(y?cityStarts()[y.id]:UI.day);UI.form.dep='08:00';UI.form.tab=STA.get(UI.form.from)&&STA.get(UI.form.from).country==='Japan'?'jp':'cn';render();setTimeout(()=>trainFit(UI.form.tab==='jp'?'Japan':'China',true),60)};
function trainOpts(a,b){const pr=x=>(x[0]===a&&x[1]===b)||(x[0]===b&&x[1]===a);const out=[];const t=ETA[a+'-'+b]||ETA[b+'-'+a];const r=FARES.find(pr);const c=CHEAP.find(pr);
  const A=STA.get(a),B=STA.get(b);
  if(r)out.push({k:'fast',name:r[5]&&r[3]==='CNY'?r[5]+' · 2nd class':r[5]?r[5]+' · reserved':r[3]==='JPY'?'Shinkansen · reserved':r[3]==='EUR'?'High-speed':'G train · 2nd class',logo:r[5]&&r[3]==='CNY'?'D':r[5]?'N':r[3]==='JPY'?'新':'G',col:r[3]==='JPY'?'#1E40AF':'#E8590C',amt:r[2],cur:r[3],min:t,note:(()=>{const k=CN_RANGE[a+'-'+b]||CN_RANGE[b+'-'+a],n=CN_NOTE[a+'-'+b]||CN_NOTE[b+'-'+a];return [k?'¥'+fmtN(k[0])+'–'+fmtN(k[1])+' by train and hour':'reference fare · changes by date',n].filter(Boolean).join(' · ')})()});
  if(c)out.push({k:'cheap',name:c[4],logo:/sleeper|night/i.test(c[4])?'Z':'K',col:'#7C3AED',amt:c[2],cur:c[3],min:c[5],note:/sleeper/.test(c[4])?'saves a hotel night':'slower, cheaper',night:/sleeper|overnight/i.test(c[4])});
  if(!r&&A&&B){const d=km(A,B);if(A.country==='China'&&B.country==='China')out.push({k:'fast',name:'G train · 2nd class',logo:'G',col:'#E8590C',amt:Math.max(20,Math.round(d*.5/5)*5),cur:'CNY',min:Math.round(d/250*60),note:'rough estimate from distance'});
    if(A.country==='Japan'&&B.country==='Japan')out.push({k:'fast',name:'Shinkansen · reserved',logo:'新',col:'#1E40AF',amt:Math.max(1000,Math.round(d*33/10)*10),cur:'JPY',min:Math.round(d/220*60),note:'rough estimate from distance'})}
  return out}
// the day follows the from-station: the last day in that city (the day you leave it)
function trainDayFor(code){const S=STA.get(code);if(!S)return null;const c=T.cities.find(x=>!x.travel&&(x.name===S.city||x.name.split(' · ').includes(S.city)||CITY_STA[x.name]===code));return c?cityStarts()[c.id]+c.nights:null}
// a timetable row in words: what kind of train it is, fast or slow, and what one seat costs
function trainInfo(x,a,b){const tt=TT[a+'-'+b]||{},jp=!!tt.every,L=x[0][0],sl=x[7]==='sleeper';
  const w=jp?({Nozomi:'Fastest',Hikari:'A few stops',Kodama:'Every stop'}[x[0]]||'Shinkansen')
    :L==='G'?'High-speed':L==='C'?'Intercity':L==='D'?(sl?'Night bullet':'Bullet'):L==='Z'||L==='T'?'Night express':L==='K'?'Regular':'Local';
  const slow=!!x[11]||sl||(!jp&&!'GDC'.includes(L));let price=x[9],seat=x[10]||'',cur=jp?'JPY':'CNY';
  if(price==null){const pr=y=>(y[0]===a&&y[1]===b)||(y[0]===b&&y[1]===a),r=FARES.find(pr),c=CHEAP.find(pr);
    if(slow&&c&&c[3]==='CNY'){price=c[2];seat=/sleeper/.test(c[4])?'hard sleeper':'hard seat'}else if(r&&!slow){price=r[2];seat=r[3]==='JPY'?'reserved':'2nd class';cur=r[3]}}
  return {w,slow,beds:/sleeper/.test(seat)||sl,price,cur,seat}}
// the route's trains as rows, each with its own times (a route that runs all day leaves at the time asked)
function trainRows(f){const a=f.from,b=f.to,tt=TT[a+'-'+b];if(!tt)return [];
  return tt.trains.map(x=>{const I=trainInfo(x,a,b),dp=tt.every?toMin(f.dep||'08:00'):toMin(x[2]),ar=dp+x[6];
    return {x,n:x[0],...I,dep:toHHMM(dp),arr:toHHMM(ar%1440),days:tt.every?Math.floor(ar/1440):x[5],min:x[6],fromSta:x[1],toSta:x[3]}}).sort((p,q)=>toMin(p.dep)-toMin(q.dep))}
// the train picked, or the first fast one leaving at or after the time asked
function trainPick(f,rows){const g=f.grp||(rows.some(r=>!r.slow)?'fast':'slow'),inG=rows.filter(r=>(g==='slow')===r.slow);
  return rows.find(r=>r.n===f.train)||inG.find(r=>toMin(r.dep)>=toMin(f.dep||'08:00'))||inG[0]||rows[0]||null}
function trainSub(r){return [r.n,r.w,r.seat,r.fromSta+' → '+r.toSta].filter(Boolean).join(' · ')}
PANELS.train=()=>{const f=UI.form;if(!f.replace&&f._dayFrom!==f.from){if(f._dayFrom!==undefined||!f.day){const d=trainDayFor(f.from);if(d)f.day=String(d)}f._dayFrom=f.from}const a=f.from,b=f.to,A=STA.get(a),B=STA.get(b);const opts=trainOpts(a,b);const day=+(f.day||UI.day);const dep=toMin(f.dep||'08:00');
  const tt=TT[a+'-'+b],rows=trainRows(f),fastR=rows.filter(r=>!r.slow),slowR=rows.filter(r=>r.slow),grp=f.grp||(fastR.length?'fast':'slow'),pick=rows.length?trainPick(f,rows):null;
  const cop=r=>r.price!=null?toCOP(r.price,r.cur):null,sym=c=>c==='EUR'?'€':'¥';
  // the ticket: the train picked, or (no timetable) the reference fare as an estimate
  let ticket='',po=null;
  if(pick){const p=cop(pick);po={amt:pick.price,cur:pick.cur};
    ticket=tkCard({on:true,attrs:'',fromName:pick.fromSta,fromCode:a,fromTime:pick.dep,toName:pick.toSta,toCode:b,toTime:pick.arr+(pick.days?`<sup>+${pick.days}</sup>`:''),
      midTop:esc(pick.n+' · '+pick.w),icon:'train',dur:durTxt(pick.min),status:esc((pick.seat?pick.seat[0].toUpperCase()+pick.seat.slice(1):'')+(pick.price!=null?' · '+sym(pick.cur)+fmtN(pick.price):'')),price:p!=null?fmtN(p):'—'})}
  else if(opts.length){const sorted=opts.slice().sort((x,y)=>(x.min||999)-(y.min||999)),k=f.pick||sorted[0].k;
    ticket=sorted.map(o=>{const ar=(o.night?20*60+30:dep)+(o.min||0);return tkCard({on:k===o.k,attrs:`data-act="tpick" data-k="${o.k}"`,fromName:A?A.name:a,fromCode:a,fromTime:toHHMM(o.night?20*60+30:dep),toName:B?B.name:b,toCode:b,toTime:o.min?'≈ '+toHHMM(ar%1440)+(ar>=1440?'<sup>+'+Math.floor(ar/1440)+'</sup>':''):'',
      midTop:esc(o.name),icon:'train',dur:o.min?'≈ '+durTxt(o.min):'',status:`${k===o.k?ic('check',13,3)+' ':''}${sym(o.cur)}${fmtN(o.amt)} · estimate, no timetable yet`,price:fmtN(toCOP(o.amt,o.cur))})}).join('');
    const o=sorted.find(x=>x.k===k);po=o&&{amt:o.amt,cur:o.cur}}
  else ticket=`<div class="empty">${ic('train',22)}<b>No fare for this pair yet</b>Pick two stations in the same country, or type a price after adding.</div>`;
  // fast and slow, side by side: the shortest trip and the lowest fare of each
  const sum=R=>R.length?{min:Math.min(...R.map(r=>r.min)),p:Math.min(...R.map(r=>cop(r)??Infinity))}:null,sf=sum(fastR),ss=sum(slowR);
  const tabs=rows.length&&!tt.every?`<div class="sorts" style="grid-template-columns:1fr 1fr">${[['fast','Fast trains',sf,fastR],['slow','Slow trains',ss,slowR]].map(([k,n,s,R])=>`<button class="${grp===k?'on':''}" data-act="tgrp" data-g="${k}" ${R.length?'':'disabled'}><b>${n}</b><small>${s?R.length+' · from '+durTxt(s.min)+(s.p<Infinity?' · '+fmtN(s.p):''):'none on this route'}</small></button>`).join('')}</div>`:'';
  const list=tt&&tt.every?rows:(grp==='slow'?slowR:fastR);
  const rowsH=list.length?`<div class="tklist" style="--tk:${grp==='slow'&&!tt.every?'#7C3AED':'#EA580C'}">${list.map(r=>{const p=cop(r);return `<div class="tkrow${pick&&pick.n===r.n?' on':''}" role="button" tabindex="0" data-act="ttrain" data-n="${esc(r.n)}" aria-pressed="${pick&&pick.n===r.n}"><span class="alt" style="background:${r.slow?'#7C3AED':'var(--accent)'}">${esc(tt.every?r.n.slice(0,2):r.n[0])}</span>
    <span class="tkrw"><b>${esc(r.dep)} – ${esc(r.arr)}${r.days?'<sup>+'+r.days+'</sup>':''}</b><small>${esc(r.n)} · ${esc(r.w)}</small><small>${esc(r.fromSta)} → ${esc(r.toSta)}</small></span><span class="tkrp"><b>${durTxt(r.min).replace(' m','m').replace(' h ','h ')}</b><small>${p!=null?fmtN(p):'—'}</small><small>${esc(r.seat)}</small></span></div>`}).join('')}</div>`:'';
  const hint=tt?`<div class="hint">${ic('clock',13)}<span>${tt.every?'Shinkansen leave every few minutes all day, '+esc(tt.first)+'–'+esc(tt.last)+'. Set the time you want to leave.':(tt.n?'About '+tt.n+' trains a day, '+esc(tt.first)+'–'+esc(tt.last)+'. ':'')+'Timetable from '+esc(tt.src.replace(/^https?:\/\/(www\.)?/,'').split('/')[0])+', Dec 2026; July times move a little. Tickets open 15 days before.'}</span></div>`:'';
  const st=[...STA.values()].filter(s=>f.tab==='jp'?s.country==='Japan':f.tab==='es'?s.country==='Spain':s.country==='China'||s.country==='Hong Kong');
  const byC=[...STA.values()].reduce((m,s)=>((m[s.country]=m[s.country]||[]).push(s),m),{});
  const sel=(n,v)=>`<select data-f="${n}" data-rerender>${Object.entries(byC).map(([k,ss])=>`<optgroup label="${esc(k)}">${ss.map(s=>`<option value="${s.code}" ${s.code===v?'selected':''}>${esc(s.name)}${s.name===s.city?'':' · '+esc(s.city)}</option>`).join('')}</optgroup>`).join('')}</select>`;
  const codes=st.map(s=>s.code).filter(c=>STA.get(c).country!=='Japan'||['TYO','KNZ','NGY','KYO','OSA','HIJ','FUK'].includes(c));
  let mt=`<div class="mxw"><table class="mx"${PH()&&codes.length>7?` style="min-width:${64+codes.length*44}px"`:''}><thead><tr><th></th>${codes.map(c=>`<th scope="col">${esc(STA.get(c).city.slice(0,4))}</th>`).join('')}</tr></thead><tbody>`;
  for(const x of codes){mt+=`<tr><th scope="row">${esc(STA.get(x).city)}</th>`;for(const y of codes){if(x===y){mt+='<td class="x"></td>';continue}const o=trainOpts(x,y)[0];mt+=o?`<td class="${(x===a&&y===b)||(x===b&&y===a)?'on':''}" data-act="tcell" data-a="${x}" data-b="${y}" title="${esc(STA.get(x).city+' → '+STA.get(y).city+' · '+o.name+' · '+(o.cur==='COP'?'':(o.cur==='EUR'?'€':'¥')+fmtN(o.amt)+' ≈ ')+fmtN(toCOP(o.amt,o.cur))+' COP')}"><b>${fmtN(toCOP(o.amt,o.cur)/1000)}</b><small>${o.min?(o.min>=60?Math.floor(o.min/60)+'h'+(o.min%60?String(o.min%60).padStart(2,'0'):''):o.min+'m'):''}</small></td>`:'<td class="x">—</td>'}mt+='</tr>'}mt+='</tbody></table></div>';
  const ed=!!f.replace;
  return phd('train','#FFF7ED','#C2410C',ed?'Edit train':'Add a train','')+`<div class="pbody">
  <div class="frow" style="align-items:center">${fd('From',sel('from',a))}<button class="ib" data-act="tswap" aria-label="Swap" style="border:1px solid var(--line);border-radius:50%">${ic('swap',14)}</button>${fd('To',sel('to',b))}</div>
  ${PH()?`<div class="fdays">${datePills(+day,'fday')}</div>`:''}<div class="frow">${PH()?'':fd('Day',daySelect('day',day,false).replace('<select ','<select data-rerender '))}${fd(tt&&!tt.every?'Leave after':'Departs',`<input type="time" data-f="dep" data-rerender value="${esc(f.dep||'08:00')}">`)}</div>
  <div class="tklist" style="--tk:${pick&&pick.slow?'#7C3AED':'#EA580C'}">${ticket}</div>
  ${tkEd(f)}${tabs}${rowsH}${hint}
  ${ed?'':`<div class="sl" style="justify-content:space-between">Fares · thousand COP<span class="segs" style="padding:2px">${[['cn','China'],['jp','Japan'],['es','Spain']].map(([k,n])=>`<button class="${(f.tab||'cn')===k?'on':''}" data-act="ttab" data-t="${k}">${n}</button>`).join('')}</span></div>${mt}
  <div class="hint">${f.tab==='jp'?ic('yen',13):ic('info',13)}<span>${f.tab==='jp'?'Japan prices are kept in yen, shown in COP at ¥1 ≈ '+fmtRate(rate('JPY'))+' COP (change it in Settings). A 7-day JR Pass is ¥50,000 ≈ '+fmtN(toCOP(50000,'JPY'))+': only worth it with two long rides.':'Click a cell to fill From and To. China tickets go on sale 15 days before the train, on 12306 or Trip.com.'}</span></div>`}</div>
  <div class="pfoot"><div><div class="k">Day ${day} · ${nPeople()} tickets</div><b>${po&&po.amt!=null?fmtN(toCOP(po.amt,po.cur)*nPeople()):'—'}</b> <span class="k">COP</span></div><span style="margin-left:auto"></span>${ed?`<button class="sec dang" data-act="tdel">${ic('trash',13)} Delete</button>`:`<button class="sec" data-act="tsave" data-mode="opt">${innerWidth<=820?'As an option':'Add as an option'}</button>`}<button class="pri" data-act="tsave" ${po?'':'disabled'}>${ed?'Save':'Add to Day '+day}</button></div>`};
// a train already on the trip opens here, with its timetable, to pick the exact train
function tEditOpen(id){const i=T.items.find(x=>x.id===id);if(!i)return;openPanel('train','edit');const f=UI.form;
  Object.assign(f,{replace:[id],from:i.from,to:i.to,day:String(dayOfItem(i)||UI.day),dep:i.t||'08:00',train:null,_dayFrom:i.from,tab:STA.get(i.from)&&STA.get(i.from).country==='Japan'?'jp':'cn'});
  const n=(i.sub||'').split(' · ')[0],tt=TT[i.from+'-'+i.to];if(tt&&tt.trains.some(x=>x[0]===n))f.train=n;if(f.train){const r=trainRows(f).find(r=>r.n===n);if(r)f.grp=r.slow?'slow':'fast'}render();setTimeout(()=>{const o=document.querySelector('#side .tkrow.on');o&&o.scrollIntoView({block:'center'})},60)}
Object.assign(ACT,{ttrain:t=>{const f=UI.form,r=trainRows(f).find(y=>y.n===t.dataset.n);if(!r)return;f.train=r.n;if(!TT[f.from+'-'+f.to].every)f.dep=r.dep;render()},
  tgrp:t=>{const f=UI.form;f.grp=t.dataset.g;f.train=null;render()},
  tswap:()=>{const f=UI.form;[f.from,f.to]=[f.to,f.from];f.train=null;f.grp=null;render()},tpick:t=>{UI.form.pick=t.dataset.k;render()},
  ttab:t=>{UI.form.tab=t.dataset.t;render();trainFit({cn:'China',jp:'Japan',es:'Spain'}[t.dataset.t])},tcell:t=>{const f=UI.form;f.from=t.dataset.a;f.to=t.dataset.b;f.pick=null;f.train=null;f.grp=null;render()},
  tdel:()=>{const ids=UI.form.replace||[];change(()=>T.items=T.items.filter(i=>!ids.includes(i.id)),{text:'deleted a train'});UI.panel=null;render();toast('Train deleted',true)},
  tsave:t=>{const f=UI.form,a=f.from,b=f.to,A=STA.get(a),B=STA.get(b);const day=+(f.day||UI.day);const rows=trainRows(f),r=rows.length?trainPick(f,rows):null;
    let fields;
    if(r)fields={title:(A?A.city:a)+' → '+(B?B.city:b)+(r.beds?' · sleeper':''),from:a,to:b,price:r.price,cur:r.cur,t:r.dep,dur:r.min,sub:trainSub(r)};
    else{const opts=trainOpts(a,b),o=opts.find(x=>x.k===(f.pick||opts[0]&&opts[0].k))||opts[0];if(!o)return;
      fields={title:(A?A.city:a)+' → '+(B?B.city:b)+(o.night?' · sleeper':''),from:a,to:b,price:o.amt,cur:o.cur,t:o.night?'20:30':f.dep||'08:00',dur:o.min||120,sub:o.name}}
    const night=r?r.beds&&r.days>0:/sleeper|overnight/i.test(fields.sub);
    if(f.replace){const id=f.replace[0];change(()=>{const i=T.items.find(x=>x.id===id);if(!i)return;Object.assign(i,fields);placeOnDay(i,day)},{text:'changed the train '+fields.title});UI.panel=null;render();toast('Saved '+fields.title,true);return}
    let grp=null,alt=null;const ex=T.items.find(i=>i.kind==='train'&&((i.from===a&&i.to===b)||(i.from===b&&i.to===a)));
    if(t.dataset.mode==='opt'||ex){grp=ex&&ex.grp||('t-'+uid());if(ex&&!ex.grp){ex.grp=grp;ex.alt='A';T.choice[grp]='A'}alt=nextAlt(grp)}
    const it=newItem({kind:'train',...fields,status:grp?'option':'chosen',grp:grp||undefined,alt:alt||undefined});
    placeOnDay(it,day);if(B){const c=T.cities.find(c=>CITY_STA[c.name]===b);if(c&&!night){it.city=c.id;it.dOff=0}}
    change(()=>T.items.push(it),{text:'added a train '+it.title+(alt?' as option '+alt:'')});UI.panel=null;render();toast('Train added'+(alt?' as option '+alt+' · pick it in the itinerary':''),true)}});

// ---------- STAY: compare proposals, vote, choose ----------
PANEL_INIT.stay=()=>{UI.form={city:UI.arg||(cityOnDay(UI.day)||{}).id};if(cityById(UI.form.city)?.travel)UI.form.city=T.cities.find(c=>!c.travel).id;render()};
PANELS.stay=()=>{const f=UI.form;if(f.scity&&f.scity!==f.city)f.city=f.scity;const c=cityById(f.city)||T.cities.find(x=>!x.travel);const g='stay-'+c.id;const props=T.items.filter(i=>i.kind==='stay'&&i.city===c.id);
  // a hotel saved from Explore or Add a place joins the comparison once, through change() so it syncs
  if(props.some(i=>!i.grp||!i.alt))setTimeout(()=>{const L=T.items.filter(i=>i.kind==='stay'&&i.city===c.id&&(!i.grp||!i.alt));if(L.length)change(()=>L.forEach(i=>{i.grp=g;i.alt=nextAlt(g);i.status=i.status||'option';if(i.dOff==null){i.dOff=0;i.t=i.t||'14:00'}}),{text:'added the saved hotels to the stays in '+c.name})},0);
  const ch=T.choice[g];const s=cityStarts()[c.id];
  const chI=props.find(i=>(T.choice[g]||'A')===i.alt);const cards=props.slice().sort((a,b)=>(b===chI)-(a===chI)||String(a.alt).localeCompare(String(b.alt))).map(i=>{const tot=totalCost(i)||0;const each=eachCost(i);const on=i===chI;const vs=i.votes||[];const F=stayFig(i);
    return `<div class="scard ${on?'on':''}" data-act="choose" data-g="${i.grp}" data-a="${i.alt}">${i.photos&&i.photos[0]?(stayLinkOk(i.link)?`<a class="sph" href="${esc(i.link)}" target="_blank" rel="noopener" title="Open its page"><img src="${esc(i.photos[0])}" alt=""></a>`:`<img class="sph" src="${esc(i.photos[0])}" alt="">`):`<label class="sph" style="display:flex;align-items:center;justify-content:center;color:var(--faint);cursor:pointer" title="Add a photo">${ic('cam',20)}<input type="file" accept="image/*" class="hide" data-photofor="${i.id}"></label>`}
     <div class="sinfo"><div class="sstate ${on?'on':''}">${on?ic('check',11,3)+' Chosen for '+esc(cityKey(c)):'Option '+esc(i.alt||'')+' · tap to choose it'}</div><div class="sname">${stayLinkOk(i.link)?`<a class="snm" href="${esc(i.link)}" target="_blank" rel="noopener" title="Open its page"><b>${esc(stayShort(i))}</b></a>`:`<b>${esc(stayShort(i))}</b>`}<span class="srd">${ic('check',11,3)}</span></div><small>${stayShort(i)!==i.title?esc(i.title)+'<br>':''}${esc(i.sub||'')}${i.link?`${i.sub?' · ':''}<a class="slink" href="${esc(i.link)}" target="_blank" rel="noopener">${esc(stayHost(i.link))} ↗</a>`:''}</small><div class="stags">${(i.tags||[]).map(t=>`<em>${esc(t)}</em>`).join('')}</div>
     <div class="sprice"><span><b>${F.night!=null?fmtN(F.night)+' a night each':'No price yet'}</b><small>${F.n} night${F.n===1?'':'s'} · ${fmtDay(s,{day:'numeric',month:'short'})} – ${fmtDay(s+F.n,{day:'numeric',month:'short'})}${i.price!=null?' · '+fmtN(tot)+' for all '+sharers(i).length+(i.cur&&i.cur!=='COP'?' · '+fmtN(i.price)+' '+i.cur+' '+(PERS[i.per||'night']||''):''):''}${i.psrc?' · '+esc(i.psrc):''}</small></span><span class="each"><b>${each!=null?fmtN(each):'—'}</b><small>whole stay each</small></span></div>
     <div class="svote">${av(i.by,18)}<small>${esc(pname(i.by))} proposed</small><span style="margin-left:auto;display:flex;align-items:center;gap:2px">${vs.map(v=>av(v,20)).join('')||'<small>no votes yet</small>'}</span><button class="vb ${vs.includes(ME)?'on':''}" data-act="vote" data-id="${i.id}" aria-label="Vote for ${esc(i.title)}">${ic('heart',12,2.2)}</button><button class="vb" style="background:var(--bg-muted);color:var(--ink-2)" data-item="${i.id}" aria-label="Edit">${ic('pen',12,2.2)}</button></div></div></div>`}).join('');
  const lead=props.slice().sort((a,b)=>(b.votes||[]).length-(a.votes||[]).length).find(i=>(i.votes||[]).length);
  const tab=f.stab||(props.length?'cmp':'link');const rooms=c.rooms||'1 for '+nPeople()+', or '+Math.ceil(nPeople()/2);
  const propose=stayForm(c);
  const pick=tab==='link'&&f.snot&&!f.scity;
  const hn=hotelNights(c),tn=c.nights-hn;
  return phd('bed','#F5F3FF','#6D28D9',pick?'Stay':'Stay · '+esc(c.name),pick?'Which city is it for?':`${hn} hotel night${hn===1?'':'s'}${tn?` (+${tn} on the train)`:''} · ${fmtDay(s,{day:'numeric',month:'short'})} – ${fmtDay(s+hn,{day:'numeric',month:'short'})} · ${nPeople()} people`)+`<div class="pbody">
  ${pick?'':`<div class="schosen ${chI?'on':''}">${ic('bed',14)}<span>${chI?'Chosen for '+esc(cityKey(c))+': <b>'+esc(stayShort(chI))+'</b>':'No hotel chosen for '+esc(cityKey(c))+' yet · the sheet counts a typical '+fmtN(stayRateOf(c))+' a night each'}</span></div>`}
  <div class="segs"><button class="${tab==='cmp'?'on':''}" data-act="stab" data-v="cmp">Compare ${props.length}</button><button data-act="stmap">On the map</button><button class="${tab==='link'?'on':''}" data-act="stab" data-v="link">Add a stay</button></div>
  ${pick?'':`<div class="frow">${fd('Check in',`<input readonly value="${fmtDay(s,{weekday:'short',day:'numeric',month:'short'})}">`)}${fd('Check out',`<input readonly value="${fmtDay(s+hn,{weekday:'short',day:'numeric',month:'short'})}">`)}${fd('Rooms',`<input data-sroom value="${esc(rooms)}">`)}</div>`}
  ${tab==='link'?propose:`${cards||`<div class="empty">${ic('bed',22)}<b>No stays proposed for ${esc(c.name)} yet</b>Until someone proposes one, the sheet counts the typical price: ${fmtN(stayRateOf(c)*hn)} each.<button class="pri sm" data-act="stab" data-v="link">${ic('plus',13,2.6)} Add a stay</button></div>`}
  <div class="frow">${fd('City',`<select data-f="city" data-rerender>${T.cities.filter(x=>!x.travel).map(x=>`<option value="${x.id}" ${x.id===c.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select>`)}${fd('Typical night in '+esc(cityKey(c))+', each',`<input data-amt data-f="rate" value="${fmtN(stayRateOf(c))}" data-act-change="rate">`)}</div>`}
  <div class="hint">${ic('info',13)}<span>Each stay says what its price covers (a night or all nights, the room or each person); the sheet splits it by everyone. The chosen one counts in the sheet; vote with the heart.</span></div></div>
  <div class="pfoot"><div><div class="k">${lead?'Most votes · '+(lead.votes||[]).length+' of '+nPeople()+' · '+esc(stayShort(lead)):chI?'Chosen · '+esc(stayShort(chI)):props.length?'Nothing chosen yet':'No stays proposed'}</div><b>${(lead||chI)&&eachCost(lead||chI)!=null?fmtN(eachCost(lead||chI)):'—'}</b> <span class="k">whole stay each</span></div><span style="margin-left:auto"></span>${lead?(ch===lead.alt?`<button class="sec" disabled>${ic('check',13,2.6)} Chosen</button>`:`<button class="pri" data-act="choose" data-g="${lead.grp}" data-a="${lead.alt}" title="${esc(lead.title)}">Choose this stay</button>`):''}</div>`};
ACT.stab=t=>{UI.form.stab=t.dataset.v;$('#side').innerHTML=renderPanel()};
ACT.stmap=()=>{const id=UI.form.city;openCity(id);openPanel('stay');UI.form.city=id;render()};
document.addEventListener('change',e=>{if(e.target.dataset.sroom!=null&&UI.panel==='stay'){const c=cityById(UI.form.city);const v=e.target.value.trim();change(()=>c.rooms=v,{text:'set the rooms in '+c.name})}});
// a pasted link is read by the unfurl function: a hotel page gives its name, address, rating, "from" price and photos
// the trip city a hotel is in, read from its address and name ("…, Pudong, Shanghai, China" is Shanghai; "Osaka · Kyoto" matches
// either name); null when it names none of them
const stayNorm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[^a-z]/g,'');
function stayCityOf(addr,name){const a=stayNorm(addr),n=stayNorm(name);
  for(const src of [a,n]){if(!src)continue;const c=T.cities.find(x=>!x.travel&&x.name.split(' · ').some(p=>{const k=stayNorm(p);return k.length>2&&src.includes(k)}));if(c)return c}return null}
// where the address says it is, for the note: the town and region, without the country
const stayWhere=a=>{const p=String(a||'').split(',').map(s=>s.trim()).filter(Boolean);if(p.length>1&&/^(china|japan|people's republic of china)$/i.test(p[p.length-1]))p.pop();return p.slice(-2).join(', ')};
// a stay's name, bold, as a link to its booking page when it has one (opens in a new tab)
const stayLinkOk=u=>/^https?:\/\//i.test(String(u||''));
const stayNameLink=(i,nm)=>stayLinkOk(i.link)?`<a class="stl" href="${esc(i.link)}" target="_blank" rel="noopener" title="Open its page">${esc(nm)} ↗</a>`:`<b>${esc(nm)}</b>`;
const stayHost=u=>{try{return new URL(u).hostname.replace(/^(www|m|us|uk|au|sg|en)\./,'')}catch(e){return 'link'}};
// ---- a stay's place: the point its booking page gives (Trip.com, Booking and most hotel sites carry one) or, failing that,
// its name looked up on OpenStreetMap near the city. The address and the name for taxi drivers come along where they were
// empty. Every stay without a place of its own is looked up once a session, one at a time; a stay that sits on the city's
// own point counts as having none ----
const LOCT=new Set();let stayQ=Promise.resolve();
const stayHasPlace=i=>{if(i.lat==null||i.lon==null||i.lat===''||i.lon==='')return false;const c=cityById(i.city);return !(c&&Math.abs(i.lat-c.lat)<1e-4&&Math.abs(i.lon-c.lon)<1e-4)};
function stayLocate(i,again){if(!i||i.kind!=='stay'||stayHasPlace(i)||!again&&LOCT.has(i.id))return;LOCT.add(i.id);stayQ=stayQ.then(()=>stayFind(i.id)).catch(()=>{})}
function stayLocateAll(){for(const i of T.items)if(i.kind==='stay')stayLocate(i)}
// the name to look a stay up by: a listing's title loses its rating and selling points, and a bare "Rental unit in Tokyo" has no name to find
const stayName=t=>{const s=String(t||'').split(' · ★')[0].split(' | ')[0].trim();return /^https?:|^(rental unit|vivienda|entire|private room|apartment|condo|room|habitaci[oó]n|casa|loft|home)\b/i.test(s)?'':s.slice(0,150)};
const looksAddr=s=>!!s&&/\d/.test(s)&&s.includes(',')&&s.length<200;
const LODGE=/^(hotel|hostel|guest_house|motel|apartment|chalet|resort)$/;
const nmWords=s=>String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9\u3040-\u30ff\u3400-\u9fff]+/g,' ').trim().split(' ').filter(w=>w&&!/^(the|hotel|hotels|inn|by|and|de|of)$/.test(w));
const nmScore=(a,g)=>{const A=nmWords(a),G=new Set(nmWords(g));return A.length?A.filter(w=>G.has(w)).length/A.length:0};
// the same search from this browser, for when the server's searches are turned away: Photon, then Nominatim, near the city
async function browserFind(q,c,addr){const d=.35,bb=[c.lon-d,c.lat-d,c.lon+d,c.lat+d].map(x=>x.toFixed(4)),rows=[];
  try{const r=await fetch('https://photon.komoot.io/api/?q='+encodeURIComponent(q)+'&lat='+c.lat+'&lon='+c.lon+'&limit=8&bbox='+bb.join(','));
    if(r.ok)((await r.json()).features||[]).forEach(f=>{const p=f.properties||{},g=(f.geometry&&f.geometry.coordinates)||[];
      rows.push({name:p.name||'',lat:+g[1],lon:+g[0],lodge:p.osm_key==='tourism'&&LODGE.test(p.osm_value),address:[p.street&&((p.housenumber?p.housenumber+' ':'')+p.street),p.district||p.locality,p.city].filter(Boolean).join(', ')})})}catch(_){}
  if(!rows.length)try{const r=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8&q='+encodeURIComponent(q)+'&viewbox='+[bb[0],bb[3],bb[2],bb[1]].join(',')+'&bounded=1');
    if(r.ok)(await r.json()).forEach(x=>rows.push({name:x.name||'',lat:+x.lat,lon:+x.lon,lodge:x.category==='tourism'&&LODGE.test(x.type),address:String(x.display_name||'').split(', ').slice(0,3).join(', ')}))}catch(_){}
  const ok=rows.filter(r=>Number.isFinite(r.lat)&&Number.isFinite(r.lon)&&km(c,r)<60);if(addr)return ok[0]||null;
  const sc=ok.map(r=>({r,s:nmScore(q,r.name)})).filter(x=>x.s>=.5&&(x.r.lodge||x.s>=.99)).sort((a,b)=>(b.r.lodge-a.r.lodge)||(b.s-a.s));return sc.length?sc[0].r:null}
async function stayFind(id){const i=T.items.find(x=>x.id===id),c=i&&cityById(i.city);if(!i||!c||c.lat==null)return;let s=null,src='';
  const get=async u=>{try{const r=await fetch(u,{headers:FN_H});return r.ok?await r.json():null}catch(_){return null}};
  if(i.link&&/^https?:\/\//.test(i.link)){const j=await get(FN_BASE+'/unfurl?url='+encodeURIComponent(i.link)),h=j&&j.hotel;
    if(h&&h.lat!=null&&h.lon!=null&&km(c,{lat:h.lat,lon:h.lon})<80){s={lat:h.lat,lon:h.lon,address:h.address};src=stayHost(i.link)}}
  const nm=stayName(i.title);
  if(!s&&nm){const j=await get(FN_BASE+'/place?q='+encodeURIComponent(nm)+'&lat='+c.lat+'&lon='+c.lon);if(j&&j.spot){s=j.spot;src='OpenStreetMap'}}
  if(!s&&nm){const r=await browserFind(nm,c);if(r){s=r;src='OpenStreetMap'}}
  // no name to find, or not found by name: its address, when the stay has one
  if(!s&&looksAddr(i.sub)){const r=await browserFind(i.sub.replace(/\b\d{3}-\d{4}\b,?\s*/,''),c,true);if(r){s={lat:r.lat,lon:r.lon};src='OpenStreetMap, by its address'}}
  const cur=T.items.find(x=>x.id===id);if(!s||!cur||stayHasPlace(cur))return;
  change(()=>{cur.lat=s.lat;cur.lon=s.lon;if(!cur.sub&&s.address)cur.sub=s.address;if(!cur.local&&s.local)cur.local=s.local;cur.locFrom=src},{text:'found '+cur.title+' on the map',ref:cur.id});
  toast('Found '+cur.title+' on the map')}
function stayForm(c){const f=UI.form,ph=f.sphotos||[],cur0=c.country==='Japan'?'JPY':'CNY';
  const prev=f.sload?`<div class="sread"><span class="shim">Reading ${esc(stayHost(f.slink))}…</span></div>`
    :f.serr?`<div class="hint keep">${ic('info',13)}<span>${esc(f.serr)}</span></div>`
    :ph.length?`<div class="sread"><div class="sphs">${ph.map(u=>`<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`).join('')}</div>${f.srate||f.saddr?`<small>${[f.srate,f.saddr].filter(Boolean).map(esc).join(' · ')}</small>`:''}${f.sfrom?`<small>${esc(f.sfrom)} a night on ${esc(f.ssite)}, ${esc(f.sdate)} · for your dates it can differ</small>`:''}</div>`:'';
  const tc=T.cities.filter(x=>!x.travel),pick=f.snot&&!f.scity,city=fd('For',`<select data-f="scity" data-rerender>${pick?'<option value="" selected disabled>Which city?</option>':''}${tc.map(x=>`<option value="${x.id}"${!pick&&x.id===c.id?' selected':''}>${esc(x.name)}</option>`).join('')}</select>`);
  return `<div class="cardb sadd2"><div class="frow">${fd('Link from Trip.com, Booking, Airbnb…',`<input data-f="slink" data-slink inputmode="url" placeholder="Paste the hotel's link" value="${esc(F('slink',''))}">`)}</div>${prev}${f.snot?`<div class="hint keep">${ic('info',13)}<span>This hotel is in ${esc(f.snot)}, which is not one of the trip's cities. Pick the city it is for, or add ${esc(f.snot.split(', ')[0])} to the route first.</span></div>`:''}
  <div class="frow">${fd('Hotel name',`<input data-f="sname" placeholder="Hotel near the Bund" value="${esc(F('sname',''))}">`)}</div>
  <div class="frow">${city}</div>
  <div class="frow">${fd('Price',`<input data-amt data-f="sprice" inputmode="decimal" placeholder="620" value="${esc(F('sprice',''))}">`)}${fd('Currency',curSelect('scur',F('scur',cur0)))}</div>
  <div class="fd sper"><span class="k">This price is for</span><div class="sperg">${[['night','1 night','whole room'],['pnight','1 night','each person'],['total','all nights','whole room'],['each','all nights','each person']].map(([k,a,b])=>`<button class="${(f.sper||'night')===k?'on':''}" data-act="sper" data-v="${k}" aria-pressed="${(f.sper||'night')===k}"><b>${a}</b><small>${b}</small></button>`).join('')}</div><small class="spx" id="spx">${stayPerTxt(c)}</small></div>
  <div class="frow">${fd('Beds and rooms · optional',`<input data-f="stags" placeholder="3 beds, breakfast" value="${esc(F('stags',''))}">`)}</div>
  <button class="pri" data-act="sadd"${f.sload||pick?' disabled':''}>${ic('plus',13,2.6)} ${pick?'Pick the city first':'Add to '+esc(c.name.split(' · ')[0])}</button></div>`}
// the sum under the price, as you type: what the stay comes to for everyone and for each person, so "a night" or "each" can't be misread
function stayPerTxt(c){const f=UI.form,p=parseAmt(f.sprice||''),v=typeof p==='number'?p:p&&p.v,cur=p&&p.cur||F('scur',c.country==='Japan'?'JPY':'CNY'),n=Math.max(1,hotelNights(c)||1),k=nPeople(),per=f.sper||'night';
  if(!(v>0))return `${n} night${n===1?'':'s'} · ${k} people. Type the price as the page shows it, then say what it covers.`;
  const room=per==='night'?v*n:per==='pnight'?v*n*k:per==='total'?v:v*k,cop=toCOP(room,cur);
  return `${fmtN(v)} ${cur} × ${per==='night'?n+' night'+(n===1?'':'s'):per==='pnight'?n+' night'+(n===1?'':'s')+' × '+k+' people':per==='each'?k+' people':'1'} = ${fmtN(room)} ${cur} for everyone · ${fmtN(cop/k)} COP each`}
ACT.sper=t=>{UI.form.sper=t.dataset.v;stayRedraw()};
document.addEventListener('change',e=>{if(e.target.dataset.f==='scur'&&UI.panel==='stay'){UI.form.scur=e.target.value;const x=$('#spx'),c=cityById(UI.form.city);if(x&&c)x.textContent=stayPerTxt(c)}});
document.addEventListener('input',e=>{if(e.target.dataset.f==='sprice'&&UI.panel==='stay'){UI.form.sprice=e.target.value;const x=$('#spx'),c=cityById(UI.form.city);if(x&&c)x.textContent=stayPerTxt(c)}});
const stayRedraw=()=>{if(UI.panel!=='stay')return;const b=$('#side .pbody'),y=b?b.scrollTop:0;$('#side').innerHTML=renderPanel();const n=$('#side .pbody');if(n)n.scrollTop=y};
let stayN=0,stayT=0;
document.addEventListener('input',e=>{if(e.target.dataset.slink==null)return;const f=UI.form,v=e.target.value.trim();f.slink=v;let u;try{u=new URL(v)}catch(x){return}
  // a paste reads at once; typing waits until it stops
  if(!/\.[a-z]{2,}$/i.test(u.hostname)||f.sread===v)return;clearTimeout(stayT);stayT=setTimeout(()=>{if(UI.form!==f||f.slink!==v)return;f.sread=v;const n=++stayN;f.sload=true;f.serr='';stayRedraw();
  (async()=>{let j=null,err='';try{const r=await fetch(FN_BASE+'/unfurl?url='+encodeURIComponent(v),{headers:FN_H});j=await r.json().catch(()=>null);if(!r.ok)err=j&&j.error||'The page did not answer';}catch(x){err='No connection'}
    if(n!==stayN||UI.form!==f)return;f.sload=false;const h=j&&j.hotel;
    if(err||!j){f.serr=(err||'Could not read that page')+'. Type the name and price below.'}
    else{const name=h&&h.name||String(j.title||'').replace(/\s*[|–-]\s*(Trip\.com|Booking\.com|Airbnb|Agoda|Expedia).*$/i,'').replace(/\s*\(.*?\)\s*/g,' ').replace(/\s*,\s*[^,]*-\s*Deals.*$/i,'').trim();
      if(name&&!f.sname)f.sname=name;f.sphotos=(h&&h.photos&&h.photos.length?h.photos:j.image?[j.image]:[]).slice(0,8);f.saddr=h&&h.address||'';
      f.srate=h&&h.rating!=null?h.rating+'/'+(h.best||10)+(h.reviews?' · '+fmtN(h.reviews)+' reviews':''):'';f.ssite=stayHost(j.url||v).replace(/\.com$/,'.com');f.sdate=new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short'});
      const p=h&&h.price;if(p&&p.v!=null&&p.cur&&T.rates[p.cur]){if(!f.sprice){f.sprice=String(p.v);f.scur=p.cur}f.sfrom=p.text;f.sfromv=p.v;f.sfromc=p.cur}else f.sfrom='';
      if(!h&&!j.image)f.serr='That page has no hotel details. Type the name and price below.';
      const hc=f.saddr||name?stayCityOf(f.saddr,name):null;f.snot='';f.scity='';
      if(hc){f.city=hc.id}else if(f.saddr)f.snot=stayWhere(f.saddr)}
    stayRedraw()})()},e.inputType==='insertFromPaste'?0:700)});
Object.assign(ACT,{
  vote:(t,e)=>{e.stopPropagation();const i=T.items.find(x=>x.id===t.dataset.id);change(()=>{i.votes=i.votes||[];i.votes=i.votes.includes(ME)?i.votes.filter(v=>v!==ME):[...i.votes,ME]},{text:'voted for '+i.title,ref:i.id})},
  sadd:()=>{const f=UI.form,c=cityById(f.city);if(f.sload)return;if(f.snot&&!f.scity){toast('Pick the city this stay is for');return}if(!(f.sname||'').trim()){toast('Give the stay a name');const n=$('[data-f="sname"]');if(n)n.focus();return}const g='stay-'+c.id;const p=parseAmt(f.sprice||'');
    // the currency shown is the one saved, even when nobody touched the box
    const cur=p&&p.cur||F('scur',c.country==='Japan'?'JPY':'CNY'),tags=[...(f.stags||'').split(',').map(s=>s.trim()).filter(Boolean),...(f.srate?[f.srate.split(' · ')[0]]:[])];
    const it=newItem({kind:'stay',title:f.sname.trim(),city:c.id,dOff:0,t:'14:00',price:typeof p==='number'?p:p&&p.v,cur,per:f.sper||'night',sub:f.saddr||'',tags,link:f.slink||'',photos:f.sphotos||[],
      grp:g,alt:nextAlt(g),status:'option'});
    // the page's "from" price, kept as it was read: it says where and when it came from
    if(f.sfrom&&it.price===f.sfromv&&cur===f.sfromc)it.psrc='from '+f.ssite+', '+f.sdate;
    change(()=>{T.items.push(it);if(!T.choice[g])T.choice[g]=it.alt},{text:'proposed a stay '+it.title,ref:it.id});stayLocate(it);UI.form={city:c.id,stab:'cmp'};render();toast('Proposed '+it.title+' for '+c.name.split(' · ')[0],true)}});
document.addEventListener('change',e=>{if(e.target.dataset.f==='rate'&&UI.panel==='stay'){const c=cityById(UI.form.city);const v=parseAmt(e.target.value);if(typeof v==='number'&&v!==stayRateOf(c))change(()=>{T.stayRate=Object.assign({},T.stayRate,{[cityKey(c)]:v})},{text:'changed the typical stay price in '+cityKey(c)})}
  if(e.target.dataset.photofor){addPhotoFiles([...e.target.files],e.target.dataset.photofor)}});

// ---------- PLACE: search Wikipedia, facts, put on a day ----------
const placeCities=()=>T.cities.filter(x=>!x.travel&&x.name&&x.lat!=null);
PANEL_INIT.place=()=>{const c=cityById(UI.arg)||cityOnDay(UI.day);const pc=c&&!c.travel&&c.lat!=null?c:placeCities()[0];const ps=pc?cityStarts()[pc.id]:null;
  UI.form={city:pc?pc.id:'',q:'',res:null,pick:null,day:pc&&ps!=null?String(UI.day>=ps&&UI.day<=ps+pc.nights?UI.day:ps):null};render();
  // on a phone the keyboard waits until the box is tapped, so the list is seen first
  if(innerWidth>820)setTimeout(()=>{const q=$('[data-f="q"]');q&&q.focus()},50);nearby()};
async function wiki(params){const u='https://en.wikipedia.org/w/api.php?format=json&origin=*&'+new URLSearchParams(params);const r=await fetch(u);if(!r.ok)throw new Error('wiki');return r.json()}
const WP={prop:'coordinates|pageimages|extracts|description',exintro:1,explaintext:1,exsentences:3,piprop:'thumbnail',pithumbsize:600,exlimit:20,pilimit:20,colimit:20};
// Before anything is typed: the city guide's own places (hand-picked, a photo and a line on why each is worth it), not in
// the trip yet. Only a city the guide does not cover falls back to Wikipedia's articles near its centre, without events,
// districts, companies or people.
async function nearby(){const c=cityById(UI.form.city);if(!c||c.lat==null)return;UI.form.loading=true;const f=UI.form;
  if(typeof GD!=='undefined'&&!GD&&typeof gdLoad==='function'){gdLoad();for(let k=0;k<40&&!GD;k++)await new Promise(r=>setTimeout(r,100))}
  const g=typeof cityTop==='function'&&GD?cityTop(c,14):[];
  if(g.length){if(UI.form!==f)return;f.res=g.map((p,k)=>({pageid:-(k+1),gp:p.id,gk:p.k,title:p.n,description:p.y||'',extract:p.y||'',thumbnail:p.img?{source:gImg(p.img,250)}:null,coordinates:[{lat:p.ll[0],lon:p.ll[1]}]}));
    f.near='guide';f.loading=false;if(UI.panel==='place')render();return}
  try{const j=await wiki({action:'query',generator:'geosearch',ggscoord:c.lat+'|'+c.lon,ggsradius:10000,ggslimit:20,...WP});UI.form.res=placeFilter(Object.values((j.query||{}).pages||{}).filter(p=>p.thumbnail).sort((a,b)=>(a.index||0)-(b.index||0)));UI.form.near=true;placeFill()}
  catch(e){UI.form.err='Wikipedia did not answer. Check the connection, or type the place yourself.'}UI.form.loading=false;if(UI.panel==='place')render()}
// the search only ever shows places on the map in the trip's part of the world, the ones near the chosen city first; a part of a word is enough
function placeBox(){const cs=T.cities.filter(c=>c.lat!=null&&c.lon!=null&&!c.travel);if(!cs.length)return [18,73,46,146];const m=6;
  return [Math.min(...cs.map(c=>c.lat))-m,Math.min(...cs.map(c=>c.lon))-m,Math.max(...cs.map(c=>c.lat))+m,Math.max(...cs.map(c=>c.lon))+m]}
async function placeSearch(q,c){const run=async(g,lim)=>{const j=await wiki({action:'query',generator:'search',gsrsearch:g,gsrlimit:lim,...WP});return Object.values((j.query||{}).pages||{}).sort((a,b)=>a.index-b.index)};
  const w=q.trim().replace(/[*"]/g,'');const pre=/\s$/.test(q)?w:w+'*';
  const near=c&&c.lat!=null?run(pre+' nearcoord:150km,'+c.lat.toFixed(3)+','+c.lon.toFixed(3),15).catch(()=>[]):Promise.resolve([]);
  let all=await run(pre,40).catch(()=>null);if(!all||!all.length)all=await run(w,40);
  const seen=new Set();return [...await near,...all].filter(p=>!seen.has(p.pageid)&&seen.add(p.pageid))}
let wt=0,wn=0;LIVE.place=inp=>{const sv=$('#psaved');if(sv)sv.innerHTML=placeSaved();clearTimeout(wt);wt=setTimeout(async()=>{const f=UI.form,q=f.q||'';if(q.trim().length<2)return;const n=++wn;
  // the city guide's places first (typos, Chinese and Japanese names, "ramen"), with their prices and notes; Wikipedia after
  const c=cityById(f.city),gm=typeof fSearch==='function'&&GD?fSearch(q).map(x=>x.p).filter(p=>!c||c.lat==null||km(c,gLL(p))<60).slice(0,6):[],
    gr=gm.map((p,k)=>({pageid:-(k+1),gp:p.id,gk:p.k,title:p.n,description:p.y||'',extract:p.y||'',thumbnail:p.img?{source:gImg(p.img,250)}:null,coordinates:[{lat:p.ll[0],lon:p.ll[1]}]})),
    seen=new Set(gm.map(p=>fNorm(p.n)));
  try{const r=await placeSearch(q,c);if(n!==wn||UI.form!==f)return;f.res=[...gr,...placeFilter(r).filter(p=>!seen.has(fNorm(p.title)))];f.near=gr.length?'mix':false;f.err=null;f.pick=null;placeFill()}
  catch(e){if(n!==wn)return;if(gr.length){f.res=gr;f.near='mix';f.err=null}else f.err='Wikipedia did not answer. You can still add it by hand below.'}
  const el=$('#placeres');if(el)el.innerHTML=placeResults()},450)};
function placeKind(p){const t=((p.description||'')+' '+(p.extract||'').slice(0,160)+' '+p.title).toLowerCase();return /market|street|shopping|mall|bazaar|road\b/.test(t)?'shop':/restaurant|cuisine|food|dish|tea house/.test(t)?'food':/park|garden|lake|mountain|river|bamboo|walk/.test(t)?'walk':'place'}
// only places: no disambiguation pages, and when enough results have a spot on the map, only those
// not somewhere to go: events, places that are whole cities or districts, groups, people and works
const PLACE_NOT=/\b(attacks?|bombings?|raids?|wars?|battles?|massacres?|earthquakes?|disasters?|incidents?|riots?|protests?|elections?|olympics?|assassinations?|sieges?|uprisings?|metropolitan area|prefecture|capital (city )?of|largest city|most populous|city (in|of)|ward (in|of)|special ward|district (in|of)|municipality|village in|town in|country in|region (in|of)|neighbou?rhood in|area of|company|corporation|organi[sz]ation|politician|actor|actress|singer|band|film|novel|album|song|television|newspaper|magazine|railway line|expressway|government|ministry|embassy|consulate|agency|association|political party)\b/i;
function placeFilter(arr){const [a,b,c,d]=placeBox(),cn=new Set(T.cities.map(x=>String(x.name||'').toLowerCase()));return arr.filter(p=>p.coordinates&&!PLACE_NOT.test(p.description||'')&&!cn.has(String(p.title).toLowerCase())&&!/referred to by the same term|disambiguation|^list of/i.test((p.description||'')+' '+p.title)&&!/may refer to/i.test(p.extract||'')&&(o=>o.lat>=a&&o.lat<=c&&o.lon>=b&&o.lon<=d)(p.coordinates[0])).slice(0,8)}
// a result without a picture takes the first good photo of its article
async function placeFill(){const f=UI.form;const need=(f.res||[]).filter(p=>!p.thumbnail).slice(0,4);for(const p of need){const q={t:p.title,img:''};await exGal(q);if(q.g&&q.g[0])p.thumbnail={source:q.g[0].u}}
  if(need.some(p=>p.thumbnail)&&UI.panel==='place'&&UI.form===f&&!f.pick&&!f.hand){const el=$('#placeres');if(el)el.innerHTML=placeResults()}}
function placeDist(p,c){if(!p.coordinates||!c||c.lat==null)return '';const k=km(c,{lat:p.coordinates[0].lat,lon:p.coordinates[0].lon});return k<1?Math.round(k*1000)+' m from the centre':k<100?k.toFixed(k<10?1:0)+' km from the centre':Math.round(k)+' km away'}
function placeTile(p,sz){return p.thumbnail?`<img class="ptile" src="${esc(p.thumbnail.source)}" alt="" loading="lazy" onerror="exRetry(this)">`:(K=>`<span class="ptile none" style="background:${K.bg};color:${K.fg}">${ic(K.icon,sz||20,1.8)}</span>`)(KIND[p.gk?({food:'food',shop:'shop',hotel:'stay'}[p.gk]||'place'):placeKind(p)]||KIND.place)}
function placeResults(){const f=UI.form;if(f.err)return `<div class="hint keep">${ic('info',13)}<span>${esc(f.err)}</span></div>`;if(!f.res)return f.loading?'<div class="k"><span class="shim">Looking for places nearby…</span></div>':'<div class="k" style="padding:14px 4px">Type a place in China or Japan.</div>';
  const c=cityById(f.city);const hand=f.q&&f.q.length>1?`<button class="phand" data-act="phand">${ic('pen',13,2.2)} Not here? Add “${esc(f.q)}” by hand</button>`:'';
  if(!f.res.length)return `<div class="empty">${ic('search',22)}<b>No places found</b>Try the English name.</div>`+hand;
  return (f.near==='guide'?'<div class="sl">The best of '+esc((c||{}).name||'')+' · from the city guide</div>':f.near==='mix'?'<div class="sl">From the city guide first, then Wikipedia</div>':f.near?'<div class="sl">Near the centre of '+esc((c||{}).name||'')+'</div>':ideasAll().length?'<div class="sl">On Wikipedia</div>':'')+'<div class="plist2">'+f.res.map(p=>{const ok=f.added&&f.added[p.pageid];const dd=placeDist(p,c);
    return `<div class="pres2"><button class="prow" data-act="ppick" data-id="${p.pageid}">${placeTile(p)}<span class="ptx"><b>${esc(p.title)}</b><small>${esc(p.description?p.description.charAt(0).toUpperCase()+p.description.slice(1):(p.extract||'').slice(0,90))}</small>${dd?`<em>${dd}</em>`:''}</span></button><button class="pplus${ok?' ok':''}" data-act="pplus" data-id="${p.pageid}" aria-label="${ok?'Added':'Add '+esc(p.title)}">${ic(ok?'check':'plus',18,2.6)}</button></div>`}).join('')+'</div>'+hand}
// what the three of us saved for this city and haven't put on a day: found by typing, narrowed by kind, put on the chosen day in one tap
function placeSaved(){const f=UI.form,c=cityById(f.city),q=(f.q||'').trim().toLowerCase(),day=f.day?+f.day:null;
  // an idea saved without a city counts for the city it is near
  const L=ideasAll().filter(i=>!c||i.city===c.id||!cityById(i.city)&&i.lat!=null&&c.lat!=null&&km(i,c)<40);if(!L.length)return '';
  const kinds=[...new Set(L.map(i=>KIND[i.kind]?i.kind:'other'))],sk=kinds.includes(f.sk)?f.sk:'';
  const M=L.filter(i=>(!sk||(KIND[i.kind]?i.kind:'other')===sk)&&(!q||(i.title+' '+(i.sub||'')+' '+(i.note||'')).toLowerCase().includes(q))),n=f.sall?M.length:4;
  const row=i=>{const K=KIND[i.kind]||KIND.other,u=thumb(i,120);
    return `<div class="pres2"><span class="prow">${u?`<img class="ptile" src="${esc(u)}" alt="" loading="lazy">`:`<span class="ptile none" style="background:${K.bg};color:${K.fg}">${ic(K.icon,20,1.8)}</span>`}<span class="ptx"><b>${esc(i.title)}</b><small>${esc(K.n)} · saved by ${esc(pname(i.by))}</small></span></span>${day?`<button class="pplus" data-act="iput" data-id="${i.id}" data-d="${day}" aria-label="Put ${esc(i.title)} on ${esc(fmtDay(day,{weekday:'short',day:'numeric'}))}">${ic('plus',18,2.6)}</button>`:''}</div>`};
  return `<div class="sl">Saved for ${esc(c?c.name.split(' · ')[0]:'the trip')} · ${L.length}</div>`+
    (kinds.length>1?`<div class="xchips psk"><button class="${sk?'':'on'}" data-act="psk" data-k="">All</button>${kinds.map(k=>`<button class="${sk===k?'on':''}" data-act="psk" data-k="${k}">${esc(KIND[k].n)} <small>${L.filter(i=>(KIND[i.kind]?i.kind:'other')===k).length}</small></button>`).join('')}</div>`:'')+
    (M.length?`<div class="plist2">${M.slice(0,n).map(row).join('')}</div>${M.length>n?`<button class="phand" data-act="psall">${ic('down',13,2.4)} All ${M.length} saved</button>`:''}`:`<p class="k psnone">Nothing saved${q?' matches “'+esc(f.q)+'”':' of this kind'}</p>`)+
    ''}
PANELS.place=()=>{const f=UI.form;const p=f.res&&f.res.find(x=>x.pageid===f.pick);const c=cityById(f.city);const dl=f.day?'Day '+f.day:'ideas';
  const facts=`<div class="facts2"><label>${ic('clock',14)}<span><small>Open</small><input data-f="hours" placeholder="add hours" value="${esc(F('hours',''))}"></span></label><label>${ic('cal',14)}<span><small>Time needed</small><input data-f="dur" placeholder="2 h" value="${esc(F('dur','2 h'))}"></span></label><label>${ic('ticket',14)}<span><small>Ticket each</small><input data-amt data-f="price" placeholder="add price" value="${esc(F('price',''))}"></span></label><label>${ic('clock',14)}<span><small>At</small><input type="time" data-f="t" value="${esc(F('t',''))}"></span></label></div>`;
  const det=p?`<button class="pback" data-act="ppick" data-id="">${ic('chevl',15,2.4)} All results</button><div class="cardb pdet">${p.thumbnail?`<img class="pdimg" src="${esc(p.thumbnail.source)}" alt="">`:placeTile(p,34)}
   <div><b style="font-size:var(--fs-15)">${esc(p.title)}</b>${placeDist(p,c)?`<div class="k">${placeDist(p,c)}</div>`:''}<p class="psum">${esc(p.extract||'')} <a href="${p.gp?'https://en.wikipedia.org/wiki/'+encodeURIComponent(((GD&&GD.P[p.gp])||{}).wt||p.title):'https://en.wikipedia.org/?curid='+p.pageid}" target="_blank" rel="noopener" style="color:var(--link);font-weight:600;text-decoration:none">Wikipedia ↗</a></p></div>${facts}</div>`
   :f.hand?`<button class="pback" data-act="phand">${ic('chevl',15,2.4)} All results</button><div class="cardb"><b style="font-size:var(--fs-13)">Add it by hand</b><div class="frow">${fd('Name',`<input data-f="name" placeholder="Night market" value="${esc(F('name',f.q||''))}">`)}</div>${facts}</div>`:'';
  return phd('pin','#ECFDF5','#047857','Add a place','')+`<div class="pbody">
  <div class="psbar">${ic('search',15)}<input data-f="q" data-live aria-label="Search a place" placeholder="Yu Garden, panda base…" value="${esc(f.q||'')}"></div>
  ${placeCities().length?`<div class="pcities">${placeCities().map(x=>`<button class="${x.id===f.city?'on':''}" data-act="pcity" data-id="${x.id}" style="--cc:${x.color}"><i></i>${esc(x.name.split(/ [·+–-] /)[0])}</button>`).join('')}</div>`:''}
  <div class="pdays"><button class="${f.day?'':'on'}" data-act="fday" data-d="">No date</button>${(c&&cityStarts()[c.id]!=null?Array.from({length:Math.max(1,c.nights)},(_,k)=>cityStarts()[c.id]+k):Array.from({length:tripDays()},(_,k)=>k+1)).map(d=>{const cc=cityOnDay(d);return `<button class="${+f.day===d?'on':''}" data-act="fday" data-d="${d}" style="--cc:${cc?cc.color:'var(--faint)'}" title="${esc(cc?cc.name:'')}"><i></i>${esc(fmtDay(d,{weekday:'short',day:'numeric'}))}</button>`}).join('')}</div>
  ${det||`<div id="psaved">${placeSaved()}</div><div id="placeres">${placeResults()}</div>`}</div>
  ${det?`<div class="pfoot"><span style="margin-left:auto"></span><button class="pri" data-act="padd">Add to ${dl}</button></div>`:''}`};
// one place from a Wikipedia result (or typed by hand), onto the chosen day or into ideas
function addFromWiki(p,o){const f=UI.form;o=o||{};const pr=parseAmt(o.price||'');const dm=String(o.dur||'').match(/(\d+(?:\.\d+)?)\s*h/);const mm=String(o.dur||'').match(/(\d+)\s*m/);
  const name=p?p.title:o.name;const it=newItem({gp:p&&p.gp||undefined,kind:p&&p.gk?({food:'food',shop:'shop',hotel:'stay'}[p.gk]||'place'):p?placeKind(p):/market|street|walk|bund|road/i.test(name)?'walk':'place',title:name,city:f.city,sub:p?(p.description||''):'',hours:o.hours||'',price:typeof pr==='number'?pr:pr&&pr.v,cur:pr&&pr.cur||'COP',dur:dm?Math.round(+dm[1]*60):mm?+mm[1]:120,t:o.t||null,
    lat:p&&p.coordinates?p.coordinates[0].lat:null,lon:p&&p.coordinates?p.coordinates[0].lon:null,wiki:p?(p.gp&&GD&&GD.P[p.gp]&&GD.P[p.gp].wt)||p.title:null,photos:p&&p.thumbnail?[p.thumbnail.source]:[]});
  if(/free|gratis/i.test(o.price||''))it.price=0;
  // a place from the city guide brings the price read on its page, as when it is saved from Explore
  const gg=p&&p.gp&&GD&&GD.P[p.gp];if((it.price==null||it.price==='')&&gg&&gg.pr!=null&&gg.pc&&!gg.pinc){it.price=gg.pr;it.cur=gg.pc;it.per='each'}
  placeOnDay(it,f.day?+f.day:null);if(!f.day)it.city=f.city;
  change(()=>T.items.push(it),{text:'added '+name,ref:it.id});toast('Added '+name+(f.day?' to Day '+f.day:' to ideas'),true);return it}
Object.assign(ACT,{psk:t=>{UI.form.sk=t.dataset.k;UI.form.sall=false;const sv=$('#psaved');if(sv)sv.innerHTML=placeSaved()},psall:()=>{UI.form.sall=true;const sv=$('#psaved');if(sv)sv.innerHTML=placeSaved()},
  ppick:t=>{UI.form.pick=t.dataset.id?+t.dataset.id:null;UI.form.hand=false;render();const b=$('#side .pbody');if(b)b.scrollTop=0},
  padd:()=>{const f=UI.form;const p=f.res&&f.res.find(x=>x.pageid===f.pick);if(!p&&!f.name&&!(f.hand&&f.q)){toast('Search a place or type its name');return}
    if(p){f.added=f.added||{};f.added[p.pageid]=1}addFromWiki(p,{price:f.price,dur:f.dur,hours:f.hours,t:f.t,name:f.name||f.q});f.pick=null;f.hand=false;f.price=f.dur=f.hours=f.t=f.name='';render()},
  pplus:t=>{const f=UI.form;const p=f.res&&f.res.find(x=>x.pageid===+t.dataset.id);if(!p)return;f.added=f.added||{};if(f.added[p.pageid]){toast(p.title+' is already in the trip');return}
    f.added[p.pageid]=1;addFromWiki(p);const b=$(`#side .pplus[data-id="${p.pageid}"]`);if(b){b.classList.add('ok');b.innerHTML=ic('check',18,2.6)}},
  phand:()=>{const f=UI.form;f.hand=!f.hand;f.pick=null;render()},
  pcity:t=>{const f=UI.form;const c=cityById(t.dataset.id);if(!c)return;f.city=c.id;const s0=cityStarts()[c.id];if(f.day&&(+f.day<s0||+f.day>s0+c.nights))f.day=String(s0);f.res=null;f.pick=null;f.hand=false;render();
    if(f.q&&f.q.length>1&&LIVE.place)LIVE.place();else nearby()}});


// ---------- TO-DOS ----------
// the stops whose tickets must be bought ahead (the guide's booking notes), each on the day its sale opens when the note says
function bookTodos(){if(typeof GD==='undefined'||!GD){gdLoad();return []}const out=[];
  for(const i of T.items){if(!inPlan(i)||(i.grp&&!isChosen(i))||['booked','paid'].includes(i.status)||/^(train|flight|stay|ride)$/.test(i.kind))continue;const d=dayOfItem(i);if(!d)continue;
    const p=gPlaceOf(i),b=p&&gBookBy(p);if(!b)continue;let due='';
    if(b.mon){const x=dateOf(d);due=new Date(Date.UTC(x.getUTCFullYear(),x.getUTCMonth()-1,b.mon)).toISOString().slice(0,10)}
    else if(b.days!=null)due=new Date(dateOf(d).getTime()-b.days*864e5).toISOString().slice(0,10);
    const by=!due;if(by)due=dateOf(d).toISOString().slice(0,10);  // no sale date in the note: the visit itself is the last day to book
    out.push({id:'auto-'+i.id,g:'Tickets · sale dates',title:'Book '+i.title,sub:b.note+(b.at&&!b.note.includes(b.at)?' · sale opens '+b.at+' local time':'')+' · for '+fmtDay(d),who:[i.by],done:{},due,auto:true,by})}
  return out}
function autoTodos(){const out=bookTodos();for(const i of T.items){if(!inPlan(i)||i.kind!=='train'||['booked','paid'].includes(i.status))continue;const d=dayOfItem(i);if(!d)continue;
  const jp=i.cur==='JPY';const open=new Date(dateOf(d).getTime()-(jp?30:15)*864e5);out.push({id:'auto-'+i.id,g:'Tickets · sale dates',title:'Buy '+i.title,sub:(jp?'Seats open 1 month before':'Sale opens 15 days before')+' · ticks itself when marked Booked',who:[i.by],done:{},due:open.toISOString().slice(0,10),auto:true})}return out}
PANELS.todo=()=>{const all=[...T.todos.filter(t=>t.due!=='auto:train'&&!t.pk),...autoTodos()];const done=all.filter(t=>t.who.every(w=>t.done[w])).length;const f=UI.form;const mode=f.tm||'all';
  let list=all;if(mode==='mine')list=all.filter(t=>t.who.includes(ME));if(mode==='done')list=all.filter(t=>t.who.every(w=>t.done[w]));else if(mode!=='date')list=list.filter(t=>mode==='mine'||true);
  if(mode==='date')list=list.slice().sort((a,b)=>(a.due||'9')>(b.due||'9')?1:-1);
  const groups=mode==='date'?[['By date',list]]:[...new Set(list.map(t=>t.g))].map(g=>[g,list.filter(t=>t.g===g)]);
  const row=t=>{const all=t.who.every(w=>t.done[w]);const dueS=t.due&&t.due.match(/^\d{4}/)?new Date(t.due+'T00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'}):'';const soon=t.due&&!all&&new Date(t.due)-Date.now()<45*864e5;
    // the title and note get the full width; who and when sit on a second line; delete is inside the to-do (tap its title)
    const open=!t.auto&&UI.form.topen===t.id;
    return `<div class="todo ${all?'on':''}"><button class="cbx ${all?'on':''}" data-act="tdone" data-id="${t.id}" aria-label="Done for me">${all?ic('check',11,3):''}</button><div class="tdt"${t.auto?'':` data-act="topen" data-id="${t.id}" role="button" aria-expanded="${open}"`}><b>${esc(t.title)}</b>${t.sub?`<small>${esc(t.sub)}</small>`:''}
      <span class="tdmeta"><span class="tdw">${t.who.map(w=>`<span data-act="tdw" data-id="${t.id}" data-w="${w}" title="${esc(pname(w))}${t.done[w]?' · done':''}">${av(w,22,t.done[w]?'box-shadow:0 0 0 2px #16A34A':'')}</span>`).join('')}</span>${!all&&t.who.length>1&&t.who.some(w=>t.done[w])?`<span class="tdn">${t.who.filter(w=>t.done[w]).length} of ${t.who.length}</span>`:''}<span class="tdc ${soon?'warn':''}">${all?'done':dueS?(t.auto&&!t.by?'opens ':'by ')+dueS:'any time'}</span></span>
      ${open?`<span class="tdopen"><button class="sec sm" data-act="tdx" data-id="${t.id}">${ic('trash',13,2.2)} Delete</button></span>`:''}</div></div>`};
  return phd('check','#ECFDF5','#047857','Before the trip',mode==='pack'?packNum(ME).join(' of ')+' packed':`${done} of ${all.length} done · you leave ${fmtDay(1)}`)+`<div class="pbody">
  ${mode==='pack'?'':`<div class="tprog"><i style="width:${all.length?done/all.length*100:0}%"></i></div>`}
  <div class="segs">${[['all','All'],['mine','Mine'],['date','By date'],['pack','Packing'],['done','Done']].map(([k,n])=>`<button class="${mode===k?'on':''}" data-act="tmode" data-m="${k}">${n}</button>`).join('')}</div>
  ${mode==='pack'?packView()+'</div>':`${groups.map(([g,l])=>`<div class="sl">${esc(g)}</div>`+l.map(row).join('')).join('')||'<div class="empty"><b>Nothing here</b></div>'}
  <div class="cardb"><div class="frow">${fd('New to-do',`<input data-f="tt" placeholder="Book the panda base" value="${esc(F('tt',''))}">`)}${fd('By',`<input type="date" data-f="td" value="${esc(F('td',''))}">`,'flex:.6')}</div><div style="display:flex;gap:6px;align-items:center"><span class="k">Who</span>${T.people.map(p=>`<span data-act="twho" data-w="${p.id}" style="cursor:pointer;opacity:${(UI.form.tw||[ME]).includes(p.id)?1:.3}">${av(p.id,22)}</span>`).join('')}<button class="sec sm" style="margin-left:auto" data-act="tadd">Add</button></div></div></div>`}
  ${(()=>{if(mode==='pack')return '';const nx=all.filter(t=>!t.who.every(w=>t.done[w])).sort((a,b)=>(a.due||'9')>(b.due||'9')?1:-1)[0];return `<div class="pfoot"><div style="min-width:0"><div class="k keep">Next</div><b style="font-size:var(--fs-15);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${nx?esc(nx.title):'All done'}</b></div><span style="margin-left:auto"></span><button class="sec" data-act="icssave" title="Sale dates and decide-by dates, with a reminder the day before">${ic('cal',13,2.2)} Calendar</button><button class="pri" data-act="tfocus">${ic('plus',13,2.4)} To-do</button></div>`})()}`};
ACT.tfocus=()=>{const i=$('[data-f="tt"]');if(i){i.scrollIntoView({block:'center',behavior:'smooth'});i.focus()}};
Object.assign(ACT,{tmode:t=>{UI.form.tm=t.dataset.m;render()},
  tdone:t=>{const td=T.todos.find(x=>x.id===t.dataset.id);if(!td){const i=T.items.find(x=>'auto-'+x.id===t.dataset.id);if(i)change(()=>i.status='booked',{text:'booked '+i.title,ref:i.id});return}change(()=>{const all=td.who.every(w=>td.done[w]);td.who.forEach(w=>{if(all)delete td.done[w];else td.done[w]=1})},{text:'ticked '+td.title})},
  tdw:t=>{const td=T.todos.find(x=>x.id===t.dataset.id);if(!td)return;const w=t.dataset.w;change(()=>{if(td.done[w])delete td.done[w];else td.done[w]=1})},
  tdx:t=>{const td=T.todos.find(x=>x.id===t.dataset.id);UI.form.topen=null;change(()=>T.todos=T.todos.filter(x=>x.id!==t.dataset.id),{text:'deleted the to-do '+(td?td.title:'')})},
  topen:t=>{if(t.closest('[data-act="tdw"]'))return;UI.form.topen=UI.form.topen===t.dataset.id?null:t.dataset.id;render()},
  twho:t=>{const w=t.dataset.w;let l=UI.form.tw||[ME];l=l.includes(w)?l.filter(x=>x!==w):[...l,w];UI.form.tw=l;render()},
  tadd:t=>{const f=UI.form;if(!f.tt){const i=document.querySelector('#side [data-f="tt"]');shake(i);if(i)i.focus();return}change(()=>T.todos.push({id:uid(),g:'Added by you',title:f.tt,sub:'',who:f.tw||[ME],done:{},due:f.td||''}),{text:'added a to-do: '+f.tt});UI.form={tm:f.tm};render()}});

// ---------- TALK: votes, comments, changes ----------
// Talk feed: one person's edits in a row become one entry ("Juan · 11 changes · 2 h – 24 h", the first lines and "8 more"),
// the same line twice reads "×2"; messages are bubbles, yours on the right
function talkFeed(show){const out=[];for(const x of show){const g=out[out.length-1];if(x.type==='change'&&g&&g.grp&&g.by===x.by)g.its.push(x);else out.push(x.type==='change'?{grp:1,by:x.by,its:[x]}:x)}
  const line=x=>{const it=x.ref&&T.items.find(i=>i.id===x.ref);return `${x.h} ${it?kc(it):''}`};
  return out.map((x,k)=>{if(x.grp){const L=[];for(const e of x.its){const h=line(e),p=L.find(l=>l.h===h);if(p)p.n++;else L.push({h,n:1})}
      const t0=x.its[x.its.length-1].at,t1=x.its[0].at,open=UI.form.ag&&UI.form.ag[k],shown=open?L:L.slice(0,3);
      const span=when(t1)===when(t0)?when(t1):when(t1)+' – '+when(t0);
      return `<div class="aev">${av(x.by,26)}<div class="abody"><div class="aline"><b>${esc(pname(x.by))}</b>${x.its.length>1?` · ${x.its.length} changes`:''}<small>${span}</small></div>${shown.map(l=>`<div class="achg">${l.h}${l.n>1?`<em>×${l.n}</em>`:''}</div>`).join('')}${L.length>3?`<button class="lnk amore" data-act="agopen" data-k="${k}">${open?'Show less':(L.length-3)+' more'}</button>`:''}</div></div>`}
    const mine=x.by===ME&&x.msg;
    return `<div class="aev${mine?' me':''}">${mine?'':av(x.by,26)}<div class="abody">${mine?'':`<div class="aline"><b>${esc(pname(x.by))}</b> ${x.h}<small>${when(x.at)}</small></div>`}${x.q?`<div class="aq">${x.voice?ic('mic',13,2.2)+' ':''}${esc(x.q)}</div>`:''}${mine?`<small class="atime">${when(x.at)}</small>`:''}</div></div>`}).join('')}
PANELS.talk=()=>{const mode=UI.form.am||'all';const groups=[...new Set(T.items.filter(i=>i.grp).map(i=>i.grp))];
  let nOpen=0,nDone=0;const votes0=groups.map(g=>{const alts=altsOf(g);if(alts.length<2)return '';const its=groupItems(g);const t=its[0];const max=Math.max(1,...alts.map(a=>new Set(its.filter(i=>i.alt===a).flatMap(i=>i.votes||[])).size));const voted=new Set(its.flatMap(i=>i.votes||[]));const left=T.people.filter(p=>!voted.has(p.id));
    if(!left.length&&!UI.form.vall){nDone++;return ''}if(left.length)nOpen++;
    return `<div class="vcard"><div class="vch"><b>${esc(g.startsWith('stay')?'Stay in '+(cityById(t.city)||{}).name:g==='out'?'How we get to China':t.title)}</b><small>${left.length?esc(left.map(p=>p.name).join(', '))+' still to vote':'everyone voted'}</small></div>`+
      alts.map(a=>{const ai=its.filter(i=>i.alt===a);const vs=[...new Set(ai.flatMap(i=>i.votes||[]))];return `<button class="vopt ${T.choice[g]===a?'on':''} ${vs.includes(ME)?'mine':''}" data-act="avote" data-g="${g}" data-a="${a}"><span class="wol">${a}</span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(ai.map(i=>i.title).join(' + '))} · ${fmtN(altCost(g,a))}</span><span class="vbar"><i style="width:${vs.length/max*100}%"></i></span>${vs.map(v=>av(v,18)).join('')}</button>`}).join('')+'</div>'}).join('');
  const votes=votes0+(nDone?`<button class="vfold" data-act="vall">${ic('check',13,2.6)} ${nDone} decided · everyone voted<span style="margin-left:auto">Show</span></button>`:UI.form.vall?`<button class="vfold" data-act="vall">Hide the decided votes</button>`:'');
  const feed=[];T.activity.forEach(a=>/^read the link\s*$/.test(a.text||'')||feed.push({at:a.at,by:a.by,h:esc(String(a.text||'').replace(/\bshared a (?=[AEIOU])/,'shared an ')),ref:a.ref,type:'change'}));
  T.items.forEach(i=>(i.comments||[]).forEach(c=>feed.push({at:c.at,by:c.by,h:'commented on '+kc(i),q:c.text,type:'comment'})));(T.chat||[]).forEach(c=>{const v=c.voice||/^\u{1F399}\uFE0F? /u.test(c.text||'');feed.push({at:c.at,by:c.by,h:'',q:v?String(c.text).replace(/^\u{1F399}\uFE0F? /u,''):c.text,voice:v,type:'comment',msg:1})});
  feed.sort((a,b)=>b.at-a.at);const show=feed.filter(x=>mode==='all'||(mode==='comments'&&x.type==='comment')||(mode==='changes'&&x.type==='change')).slice(0,80);
  return phd('chat','#EFF6FF','#1D4ED8','Talk and changes','')+`<div class="pbody">
  <div class="segs">${[['all','All'],['votes','Votes'],['comments','Comments'],['changes','Changes']].map(([k,n])=>`<button class="${mode===k?'on':''}" data-act="amode" data-m="${k}">${n}${k==='votes'&&nOpen?`<span class="sbadge">${nOpen}</span>`:''}</button>`).join('')}</div>
  ${mode==='all'||mode==='votes'?votes:''}
  ${mode!=='votes'?talkFeed(show):''}</div>
  <div class="pfoot"><label class="compose">${ic('chat',14)}<input id="chatin" placeholder="Write to ${esc(T.people.filter(p=>p.id!==ME).map(p=>p.name).join(' and '))}…"></label><button class="ib cmic" data-act="voice" aria-label="Record a voice note">${ic('mic',16)}</button><button class="pri" style="width:48px;flex:none;padding:0" data-act="chatsend" aria-label="Send">${ic('send',15)}</button></div>`};
Object.assign(ACT,{amode:t=>{UI.form.am=t.dataset.m;render()},agopen:t=>{UI.form.ag=UI.form.ag||{};UI.form.ag[t.dataset.k]=!UI.form.ag[t.dataset.k];render()},vall:()=>{UI.form.vall=!UI.form.vall;render()},
  avote:t=>{const g=t.dataset.g,a=t.dataset.a;change(()=>{for(const i of groupItems(g)){i.votes=(i.votes||[]).filter(v=>v!==ME);if(i.alt===a)i.votes.push(ME)}},{text:'voted for option '+a})},
  chatsend:()=>{const v=$('#chatin').value.trim();if(!v)return;change(()=>{T.chat=T.chat||[];T.chat.push({by:ME,at:Date.now(),text:v})})}});
document.addEventListener('keydown',e=>{if(e.target.id==='chatin'&&e.key==='Enter')ACT.chatsend()});

// ---------- VOICE NOTE -> items ----------
const VO={rec:null,text:'',live:false,items:[]};
function parseVoice(text){const out=[];const parts=text.split(/(?:,|\.|;|\by luego\b|\bluego\b|\by después\b|\bthen\b|\band then\b|\by en la\b|\by\s+(?=(?:en|por|a|al)\b)|\by\s+(?=\w+ar\b))/i).map(s=>s&&s.trim()).filter(s=>s&&s.length>3);
  let day=null;const dm=text.match(/\b(?:d[ií]a|day)\s+(\d{1,2}|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\b/i);const W={uno:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10};
  if(dm)day=+dm[1]||W[dm[1].toLowerCase()];
  for(let p of parts){let t=null;if(/mañana|morning|desayun|breakfast/i.test(p))t='09:30';else if(/almuerz|lunch|mediod/i.test(p))t='13:00';else if(/tarde|afternoon/i.test(p))t='16:00';else if(/noche|night|cena|dinner/i.test(p))t='19:30';
    let price=null,cur='COP';const pm=p.match(/(\d[\d.,]*)\s*(k|mil|millones)?\s*(yuan(?:es)?|cny|rmb|yenes|yen|jpy|pesos|cop|d[oó]lares|usd)?/i);
    if(pm&&(pm[3]||pm[2]||+pm[1]>99)&&!/d[ií]a\s*$/i.test(p.slice(0,pm.index))){const v=parseAmt(pm[1]+(pm[2]?' '+pm[2]:'')+(pm[3]?' '+pm[3]:''));if(v!=null){if(typeof v==='object'){price=v.v;cur=v.cur}else price=v}p=p.replace(pm[0],'')}
    let title=p.replace(/\b(el|la|los|las|un|una)?\s*d[ií]a\s+\w+\b/ig,'').replace(/\b(podr[ií]amos|podemos|vamos a|quiero|queremos|we could|let'?s|i want to|ir al|ir a la|ir a|go to|hacer|ver|almorzar|cenar|desayunar|por la mañana|en la mañana|por la noche|en la noche|como|cada uno|each|about|around|en la|cerca del?|near)\b/ig,' ').replace(/\s+/g,' ').trim();
    if(/almorz|lunch/i.test(p)&&!/lunch|almuerzo/i.test(title))title='Lunch: '+title;if(/cen|dinner/i.test(p)&&!/dinner|cena/i.test(title))title='Dinner: '+title;
    if(title.length<3)continue;title=title[0].toUpperCase()+title.slice(1);out.push({on:true,title,t,price,cur,kind:guessKind(p+' '+title),day})}
  return out}
PANELS.voice=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;const its=VO.items;const day=its[0]&&its[0].day||UI.day;
  return phd('mic','#FDF2F8','#BE185D','Voice note','')+`<div class="pbody">
  <div class="vrec"><button class="vmic ${VO.live?'live':''}" data-act="vrec" aria-label="${VO.live?'Stop':'Start'} recording">${ic('mic',22,2.2)}</button><div class="wave">${Array.from({length:28},(_,k)=>`<i style="height:${VO.live?6+Math.round(Math.abs(Math.sin(k*1.7+Date.now()/300))*20):4}px"></i>`).join('')}</div><b>${VO.live?'<span class="vtime">0:00</span> · listening':SR?'tap to talk':'typing only'}</b></div>
  ${SR?'':`<div class="hint keep">${ic('info',13)}<span>This browser cannot listen. Type or paste what you would say.</span></div>`}
  <label class="fd"><span>What you said · you can edit it</span><textarea data-f="vtext" data-live rows="4" placeholder="El día 4 podríamos ir al Bund por la mañana, almorzar dumplings cerca del Yu Garden y en la noche el crucero por el río, como 150 yuanes cada uno.">${esc(VO.text)}</textarea></label>
  <div id="vitems">${voiceItems()}</div></div>
  <div class="pfoot"><div><div class="k keep">${its.filter(x=>x.on).length?its.filter(x=>x.on).length+' things':''}</div><b style="font-size:var(--fs-13)">${day?'Day '+day+' · '+fmtDay(day):'No date yet'}</b></div><span style="margin-left:auto"></span><button class="sec" data-act="vnote">Keep as a note</button><button class="pri" data-act="vadd" ${its.some(x=>x.on)?'':'disabled'}>Add ${its.filter(x=>x.on).length||''}</button></div>`};
function voiceItems(){const its=VO.items;if(!its.length)return '';return `<div class="sl">Heard ${its.length} thing${its.length>1?'s':''}</div>`+its.map((x,k)=>{const K=KIND[x.kind]||KIND.other;return `<div class="vitem"><button class="cbx ${x.on?'on':''}" data-act="vtog" data-k="${k}">${x.on?ic('check',11,3):''}</button><span class="kc" style="background:${K.bg};color:${K.fg}">${ic(K.icon,12,2.2)}<span>${esc(x.title)}</span></span><span class="vw">${x.day?'Day '+x.day:'Day ?'}${x.t?' · '+x.t:''}</span><b class="vp">${x.price!=null?fmtN(toCOP(x.price,x.cur)):'<span class="np">no price</span>'}</b></div>`}).join('')}
LIVE.voice=inp=>{VO.text=inp.value;VO.items=parseVoice(VO.text);$('#vitems').innerHTML=voiceItems();
  const n=VO.items.filter(x=>x.on).length,d=VO.items[0]&&VO.items[0].day||UI.day,f=$('#side .pfoot');if(f){f.querySelector('.k').textContent=n?n+' thing'+(n===1?'':'s'):'';f.querySelector('b').textContent=d?'Day '+d+' · '+fmtDay(d):'No date yet';const b=f.querySelector('[data-act=vadd]');b.disabled=!n;b.textContent=n?'Add '+n+' to Day '+d:'Add'}};
Object.assign(ACT,{
  vrec:()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){toast('This browser cannot listen; type instead.');return}
    if(VO.live){VO.rec&&VO.rec.stop();return}const r=new SR();r.lang=navigator.language&&navigator.language.startsWith('en')?'en-US':'es-CO';r.interimResults=true;r.continuous=true;let base=VO.text?VO.text+' ':'';
    r.onresult=e=>{let s='';for(let k=0;k<e.results.length;k++)s+=e.results[k][0].transcript;VO.text=base+s;VO.items=parseVoice(VO.text);const ta=$('[data-f="vtext"]');if(ta)ta.value=VO.text;const vi=$('#vitems');if(vi)vi.innerHTML=voiceItems()};
    r.onend=()=>{VO.live=false;render()};r.onerror=e=>{VO.live=false;toast('Could not listen: '+e.error);render()};VO.rec=r;VO.live=true;VO.t0=Date.now();r.start();render();
    const tick=()=>{if(!VO.live)return;$$('.wave i').forEach((w,k)=>w.style.height=(6+Math.round(Math.abs(Math.sin(k*1.7+Date.now()/180))*22))+'px');const vt=$('.vtime');if(vt){const z=Math.floor((Date.now()-VO.t0)/1000);vt.textContent=Math.floor(z/60)+':'+String(z%60).padStart(2,'0')}requestAnimationFrame(tick)};tick()},
  vtog:t=>{const x=VO.items[+t.dataset.k];x.on=!x.on;render()},
  vadd:()=>{const its=VO.items.filter(x=>x.on).map(x=>{const it=newItem({kind:x.kind,title:x.title,t:x.t,price:x.price,cur:x.cur,note:'From a voice note: '+VO.text});placeOnDay(it,x.day||null);if(!x.day){const c=cityOnDay(UI.day);if(c&&!c.travel)it.city=c.id}return it});
    change(()=>T.items.push(...its),{text:'added '+its.length+' items from a voice note'});VO.items=[];VO.text='';UI.panel=null;render();toast('Added '+its.length+' items',true)},
  vnote:()=>{if(!VO.text)return;change(()=>{T.chat=T.chat||[];T.chat.push({by:ME,at:Date.now(),text:VO.text,voice:1})},{text:'left a voice note'});VO.text='';VO.items=[];openPanel('talk')}});

// ---------- PHOTOS ----------
PANELS.photo=()=>{const c=cityOnDay(UI.day);return phd('cam','#FDF2F8','#BE185D','Add photos','')+`<div class="pbody">
  ${UI.form.phPick?`<div class="cardb phpick"><img src="${UI.form.phPick.url}" alt=""><div class="xbtns"><button class="pri" data-act="phkeep">Add to the trip</button><button class="sec" data-act="phwhat">${ic('camera',14,2.2)} What's this?</button></div></div>`:
  `<label class="cardb" style="align-items:center;text-align:center;cursor:pointer;padding:28px 12px;background:#FDF2F8">${ic('upload',26)}<b>Choose photos</b><span class="k">or paste them anywhere, even in a text box · they are made smaller to keep the trip light</span><input type="file" accept="image/*" multiple class="hide" id="phin"></label>`}
  <div class="frow">${fd('Attach to',`<select data-f="pfor"><option value="">The city · ${esc(c&&!c.travel?c.name:'')}</option>${T.items.filter(i=>i.lat||i.kind==='place'||i.kind==='stay').map(i=>`<option value="${i.id}">${esc(i.title)}</option>`).join('')}</select>`)}</div>
  <div class="frow">${fd('Or a photo link',`<input data-f="purl" placeholder="https://…jpg">`)}<button class="sec" data-act="purl" style="align-self:stretch">Add</button></div></div>`};
// one photo picked: add it, or ask what it shows; several go straight in
document.addEventListener('change',e=>{if(e.target.id!=='phin')return;const fs=[...e.target.files];if(fs.length===1){UI.form.phPick={file:fs[0],url:URL.createObjectURL(fs[0])};render();return}addPhotoFiles(fs,UI.form&&UI.form.pfor||null)});
Object.assign(ACT,{phkeep:()=>{const p=UI.form.phPick;if(!p)return;UI.form.phPick=null;addPhotoFiles([p.file],UI.form.pfor||null);render()},
  phwhat:()=>{const p=UI.form.phPick;if(!p)return;openPanel('whatsthis');whatsThis(p.file)},
  menuplan:()=>{UI.menu=false;render();ACT.plnew()},
  menurp:()=>{UI.menu=false;render();ACT.rpnew()},
  menurpopen:t=>{UI.menu=false;ACT.rpopen(t)}});
ACT.purl=()=>{const u=UI.form.purl;if(!u)return;attachPhotos([u],UI.form.pfor||null)};
function shrink(file){return new Promise(res=>{const img=new Image();img.onload=()=>{const s=Math.min(1,1000/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.72));URL.revokeObjectURL(img.src)};img.onerror=()=>res(null);img.src=URL.createObjectURL(file)})}
// pasted pictures go where the person is: What's this asks about the first one; the Photos panel shows a single one first, to keep
// or ask about, and adds several to what its "Attach to" names; with a stop open in the editor they join that stop; else a new
// photo set for the day's city
function pastePhotos(f){if(UI.panel==='whatsthis'){whatsThis(f[0]);return}
  if(UI.panel==='photo'){if(f.length===1){UI.form.phPick={file:f[0],url:URL.createObjectURL(f[0])};render();return}addPhotoFiles(f,UI.form.pfor||null);return}
  const ec=$('#ecard');addPhotoFiles(f,UI.edit&&ec&&!ec.classList.contains('hide')?UI.edit:null)}
async function addPhotoFiles(files,forId){const out=[];for(const f of files.slice(0,12)){const d=await shrink(f);if(d)out.push(d)}if(out.length)attachPhotos(out,forId)}
function attachPhotos(srcs,forId){let it=forId&&T.items.find(i=>i.id===forId);
  change(()=>{if(!it){const c=cityOnDay(UI.day);it=newItem({kind:'photo',title:'Photos · '+(c?c.name:''),city:c&&!c.travel?c.id:null,lat:c&&c.lat,lon:c&&c.lon});T.items.push(it)}it.photos=[...(it.photos||[]),...srcs]},{text:'added '+srcs.length+' photo'+(srcs.length>1?'s':''),ref:null});toast('Added '+srcs.length+' photo'+(srcs.length>1?'s':''))}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.f==='tt'){UI.form.tt=e.target.value;ACT.tadd()}});
ACT.fday=t=>{UI.form.day=t.dataset.d||null;render();const r=$('#side .fdays');if(r)centerPill(r);const o=$('#side .pdays .on');if(o){const p=o.parentElement;p.scrollLeft=o.offsetLeft-p.clientWidth/2+o.offsetWidth/2}};
// drag a stop by its grip to move it in the route; each leg keeps its flight number
document.addEventListener('pointerdown',e=>{const g=e.target.closest&&e.target.closest('.frg[data-drag="fpt"]');if(!g)return;e.preventDefault();e.stopPropagation();
  const box=g.closest('.frt'),rows=[...box.querySelectorAll('.frp')],from=+g.dataset.k,row=rows[from],y0=e.clientY;const mids=rows.map(r=>{const b=r.getBoundingClientRect();return b.top+b.height/2});let to=from;row.classList.add('drag');
  const mv=ev=>{const dy=ev.clientY-y0;row.style.transform='translateY('+dy+'px)';const y=mids[from]+dy;to=0;for(let k=0;k<mids.length;k++)if(k!==from&&y>mids[k])to++;rows.forEach((r,k)=>{r.classList.toggle('dropb',to>from&&k===to);r.classList.toggle('dropt',to<from&&k===to)})};
  const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);row.style.transform='';if(to!==from){const P=fPts();const fn=P.map(p=>p.fno);const [p]=P.splice(from,1);P.splice(to,0,p);P.forEach((q,k)=>q.fno=fn[k]||'');P.forEach(q=>{q.arr=q.arr;})}render()};
  addEventListener('pointermove',mv);addEventListener('pointerup',up)},true);

document.addEventListener('focusout',e=>{if(e.target.classList&&e.target.classList.contains('ftm')&&UI.panel==='flight'){setTimeout(()=>{const a=document.activeElement;if(!a||!a.closest('.frt')){const k=a&&a.dataset&&a.dataset.f,cs=a&&a.selectionStart;render();if(k){const n=document.querySelector(`#side [data-f="${k}"]`);if(n){n.focus();try{if(cs!=null)n.setSelectionRange(cs,cs)}catch(_){}}}}else{const v=normT(e.target.value);e.target.value=v;}},0)}});

// the train panel keeps one view per country: every station in that country's fares, so hovering a fare only draws its route
function trainFit(co,force){if(!MAP.el||typeof fitFree!=='function'||(!force&&trainFit.co===co))return;
  const st=[...new Set(FARES.flatMap(r=>[r[0],r[1]]))].map(c=>STA.get(c)).filter(S=>S&&S.country===co);if(st.length<2)return;trainFit.co=co;fitFree(st.map(S=>[S.lat,S.lon]),9)}
// hovering a fare draws its route on the map
{let tk=0;const show=(a,b)=>{const k=a&&b?a+'>'+b:null;if((UI.thov?UI.thov.join('>'):null)===k)return;UI.thov=k?[a,b]:null;drawMap();clearTimeout(tk);
  if(k)tk=setTimeout(()=>{const A=STA.get(a);if(A)trainFit(A.country)},350)};
 document.addEventListener('pointerover',e=>{if(e.pointerType==='touch'||UI.panel!=='train')return;const c=e.target.closest&&e.target.closest('#side [data-act="tcell"]');show(c&&c.dataset.a,c&&c.dataset.b)});
 document.addEventListener('pointerleave',e=>{if(UI.thov&&e.target&&e.target.id==='side')show(null,null)},true);}
