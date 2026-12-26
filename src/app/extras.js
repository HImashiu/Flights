// ---------- Planning helpers: who is here, a check of each day, jet lag, July weather, places on the way, decide-by dates,
// booking dates in the calendar, a private spending limit, and a card for taxi drivers ----------

// ---- who has the app open right now, and what they have open (over the live connection, nothing stored) ----
const HERE={};
function hereSend(){if(typeof RT==='undefined'||!RT.joined||document.hidden)return;RT.send(RT.topic,'broadcast',{type:'broadcast',event:'here',payload:{who:ME,edit:UI.edit||null,rp:UI.rp||null,at:Date.now()}})}
function hereGot(p){if(!p||!p.who||p.who===ME)return;const was=HERE[p.who];HERE[p.who]={at:Date.now(),edit:p.edit,rp:p.rp||null};hereMark();
  if(p.rp&&p.rp===UI.rp&&(!was||was.rp!==p.rp)){const r=T.routes&&T.routes[p.rp];if(r)toast(pname(p.who)+' is in '+r.n+' too · you both see each other’s changes')}
  if((was&&was.rp||null)!==(p.rp||null)&&UI.rp&&typeof render==='function')syncRender();
  if(p.edit&&p.edit===UI.edit&&(!was||was.edit!==p.edit)){const i=T.items.find(x=>x.id===p.edit);if(i)toast(pname(p.who)+' has '+i.title+' open too')}}
const hereNow=id=>id===ME||(HERE[id]&&Date.now()-HERE[id].at<50000);
function hereMark(){$$('#avs .av').forEach(a=>{const p=T.people.find(x=>x.name===a.title);if(!p)return;const on=hereNow(p.id)&&p.id!==ME;a.classList.toggle('here',on);
  const e=on&&HERE[p.id].edit&&T.items.find(x=>x.id===HERE[p.id].edit),rr=on&&HERE[p.id].rp&&T.routes&&T.routes[HERE[p.id].rp];
  a.dataset.t=on?(e?p.name+' is looking at '+e.title:rr?p.name+' is in '+rr.n:p.name+' is here now'):''})}
// the people who have this route plan open right now, for its header
const rpHere=id=>T.people.filter(p=>p.id!==ME&&hereNow(p.id)&&HERE[p.id].rp===id);
setInterval(()=>{hereSend();hereMark()},20000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)hereSend()});
{let lastEdit=null,lastRp=null;setInterval(()=>{if(UI.edit!==lastEdit||(UI.rp||null)!==lastRp){lastEdit=UI.edit;lastRp=UI.rp||null;hereSend()}},1500)}

// ---- time zones: home and where each trip city is, for jet lag ----
const TZH={Colombia:-5,China:8,'Hong Kong':8,Japan:9,France:1,Spain:1,Netherlands:1,'United Kingdom':0,Germany:1,'South Korea':9,Taiwan:8,Thailand:7,Singapore:8,'United States':-5,Mexico:-6};
const cityTz=c=>c&&TZH[c.country]!=null?TZH[c.country]+(c.country==='France'||c.country==='Spain'||c.country==='Germany'||c.country==='Netherlands'?1:0):null;
// the body clock moves about an hour and a half a day toward local time
function jetLag(d){const st=cityStarts();let first=null;for(const c of T.cities){if(c.travel||c.open||cityTz(c)==null||Math.abs(cityTz(c)-TZH.Colombia)<6)continue;if(first==null||st[c.id]<first[0])first=[st[c.id],c]}
  if(!first||d<first[0])return null;const c=cityOnDay(d),tz=cityTz(c);if(tz==null)return null;const left=Math.max(0,(tz-TZH.Colombia)-1.5*(d-first[0]+.5));return left>=3?Math.round(left):null}
const felt=(m,lag)=>((Math.floor(m/60)-lag)%24+24)%24;

// ---- typical July weather (climate normals), for the cities on this trip ----
const WX={beijing:[31,13],shanghai:[32,12],chongqing:[33,13],chengdu:[30,15],xian:[32,10],"xi'an":[32,10],hangzhou:[33,13],guilin:[32,16],'hong kong':[31,17],shenzhen:[32,16],guangzhou:[33,16],zhangjiajie:[31,15],lhasa:[23,16],harbin:[28,13],qingdao:[27,11],suzhou:[32,12],kunming:[24,20],
  tokyo:[30,12],kyoto:[32,13],osaka:[32,11],nara:[32,13],hiroshima:[30,12],sapporo:[25,9],fukuoka:[31,13],nagoya:[31,12],hakone:[26,15],kanazawa:[30,12],okinawa:[32,10],naha:[32,10],takayama:[28,14],nikko:[26,16]};
function wxOf(name){const n=String(name||'').toLowerCase().split(' · ')[0].replace(/ and .*/,'').trim();return WX[n]||null}
function wxLine(c){const w=wxOf(c.n||c.name);return w?`<div class="gwx">${ic('sun',13,2.2)}<span>Typical July: ${w[0]}° in the afternoon, rain on ${w[1]} of 31 days</span></div>`:''}

// ---- a check of one day: travel time between stops, closures, late starts, jet lag; and the places on the way ----
function gapMin(a,b){const k=km(a,b);return k<1.4?Math.round(k*14):k<12?Math.round(k*3+6):Math.round(k/50*60+20)}
function dayCheck(d){const its=T.items.filter(i=>dayOfItem(i)===d&&(!i.grp||isChosen(i))&&i.t).sort((a,b)=>toMin(a.t)-toMin(b.t)),out=[];
  const dt=dateOf(d),wd=dt.getUTCDay();
  const ld=landOn(d).find(x=>x.last);if(ld){const air=its.filter(i=>!isMove(i)&&i.kind!=='stay'&&toMin(i.t)<ld.end);if(air.length)out.push(`${air.length===1?esc(air[0].title)+' is':esc(air[0].title)+' and '+(air.length-1)+' more are'} before you land at ${toHHMM(ld.end)}`)}
  for(let k=1;k<its.length;k++){const a=its[k-1],b=its[k];if(a.lat==null||b.lat==null||isMove(a)||isMove(b)||a.kind==='ride'||b.kind==='ride')continue;
    const gap=toMin(b.t)-(toMin(a.t)+(a.dur||60)),need=gapMin(a,b);if(need>15&&gap<need)out.push(`${esc(a.title)} to ${esc(b.title)} takes about ${durTxt(need)}, and there ${gap<=0?'is no time':'are '+durTxt(gap)} between them`)}
  for(const i of its){const p=gPlaceOf(i);if(p&&gClosed(p).includes(wd))out.push(`${esc(i.title)} is closed on ${['Sundays','Mondays','Tuesdays','Wednesdays','Thursdays','Fridays','Saturdays'][wd]}`);
    if(/place|sight/.test(i.kind)&&p&&/museum|temple|sight/.test(p.k)&&toMin(i.t)>=17*60)out.push(`${esc(i.title)} at ${i.t}: most sights close by 17:00`)}
  const lag=jetLag(d);if(lag){const night=its.filter(i=>!isMove(i)&&i.kind!=='stay'&&i.kind!=='ride'&&felt(toMin(i.t),lag)<5);if(night.length)out.push(night.length===1?`${esc(night[0].title)} at ${night[0].t} is ${felt(toMin(night[0].t),lag)}:00 by your body clock`:`${esc(night[0].title)} and ${night.length-1} more are before 05:00 by your body clock`)}
  return out}
function onTheWay(d){if(!GD){gdLoad();return []}const stops=T.items.filter(i=>dayOfItem(i)===d&&i.lat!=null&&!isMove(i));if(!stops.length)return [];
  const nm=x=>String(x||'').toLowerCase().replace(/^the |giant |\(.*\)/g,'').replace(/[^a-z0-9]/g,''),have=T.items.map(i=>nm(i.title)).filter(x=>x.length>3);
  const GEN=/^(great|tower|temple|street|streets|garden|market|night|cruise|river|rivers|museum|park|palace|shibuya|shanghai|beijing|tokyo|osaka|kyoto|building|center|centre|hotel|pedestrian)$/,words=x=>new Set(String(x||'').toLowerCase().split(/[^a-z]+/).filter(w=>w.length>=5&&!GEN.test(w)));
  const used=T.items.map(i=>words(i.title)),seen=[];
  return GD.places.filter(p=>p.k!=='hotel'&&!gIn(p)&&!have.some(h=>{const n=nm(p.n);return n.length>3&&(h.includes(n)||n.includes(h))})&&![...words(p.n)].some(w=>used.some(u=>u.has(w)))).map(p=>[p,Math.min(...stops.map(s=>km(gLL(p),s)))]).filter(([,k])=>k>=.05&&k<=1.2).sort((a,b)=>a[1]-b[1])
    .filter(([p])=>{const w=words(p.n);if([...w].some(x=>seen.includes(x)))return false;seen.push(...w);return true}).slice(0,8)}
// the weather and the jet lag, said once: the weather on the day you arrive in a city, the jet lag on the first day it shows (after that the day's own warnings say when a stop falls in your night)
function dayTiles(d){const c=cityOnDay(d),pv=d>1?cityOnDay(d-1):null,lag=jetLag(d),w=c&&!c.travel&&!c.open&&pv!==c?wxOf(c.name):null,lg=lag&&(d===1||!jetLag(d-1))?lag:0;
  return w||lg?`<div class="dtiles">${w?`<div class="dtile"><span>${ic('sun',15,2.2)}<b>${w[0]}°</b></span><small>Typical July in ${esc(c.name.split(' · ')[0])} · rain on ${w[1]} of 31 days</small></div>`:''}${lg?`<div class="dtile"><span>${ic('clock',15,2.2)}<b>${lg} h</b></span><small>Jet lag · your body is that far behind</small></div>`:''}</div>`:''}
function dayExtras(d){return `<div class="dx">${dayExtras0(d)}</div>`}
function dayExtras0(d){const ck=dayCheck(d),ow=onTheWay(d);let h=dayTiles(d);
  if(ck.length)h+=`<div class="dcheck">${ck.map(x=>`<div class="hint keep warn">${ic('info',13)}<span>${x}</span></div>`).join('')}</div>`;
  if(ow.length)h+=`<div class="sl dsl">On your way · within a 15-minute walk</div><div class="gchips dway">${ow.map(([p,k])=>wayChip(p,d,k<.15?'next door':Math.max(2,Math.round(k*14))+' min')).join('')}</div>`;
  if(typeof plNearToday==='function')h+=plNearToday(d);
  return h}
function wayChip(p,d,note){return `<button data-act="oyw" data-g="${p.id}" data-d="${d}" title="${esc(p.y)}">${dImg(p)?`<em style="background-image:url('${esc(gImg(dImg(p),120))}')"></em>`:`<em class="dwi">${ic((GK[p.k]||[])[1]||'sight',14)}</em>`}${esc(p.n)}${note?`<small>${esc(note)}</small>`:''}${ic('plus',12,2.6)}</button>`}
// An empty day: what the city is known for, one tap to add, and the ways to find more. Nothing is added by itself.
// The best guide places of a city not in the trip yet, one per sight (four Great Wall sections count once)
function cityTop(c,n){if(!GD){gdLoad();return []}const gid=String(c.name||'').toLowerCase(),seen=new Set();
  return GD.places.filter(p=>p.c===gid&&p.k!=='hotel'&&!gIn(p)).filter(p=>{const w=String(p.n).toLowerCase().split(/[^a-z]+/).filter(x=>x.length>=4&&!/^(park|night|street|the)$/.test(x));if(w.some(x=>seen.has(x)))return false;w.forEach(x=>seen.add(x));return true}).slice(0,n)}
// A city's photo: its entry in the top cities, else its best guide sight with a photo
function cityPhoto(c){if(!GD){gdLoad();return ''}const k=String(c.name||'').split(' · ').pop().toLowerCase(),t=(GD.top||[]).find(x=>x.img&&String(x.n).toLowerCase()===k);
  if(t)return gImg(t.img,960);const p=GD.places.find(p=>p.c===k&&p.img&&/sight|temple|view/.test(p.k));return p?gImg(p.img,960):''}
function dayStart(d){const c=cityOnDay(d);
  if(!c||c.open)return `<div class="dempty dstart"><p>No city on this day yet.</p><div class="dacts"><button data-act="cityday" data-d="${d}">${ic('pin',13,2.2)} Choose a city</button></div></div>`;
  if(c.travel)return `<div class="dempty dstart"><p>A travel day.</p><div class="dacts"><button data-act="citycard" data-d="${d}">${ic('plane',13,2.2)} Flights and stops</button></div></div>`;
  const top=cityTop(c,6);
  const ideas=ideasAll().filter(i=>i.city===c.id).length;
  return `<div class="dempty dstart">${top.length?`<div class="dsh"><b>The best of ${esc(c.name)}</b><small>${(x=>x?`You land at ${toHHMM(x.end)} · `:'')(landOn(d).find(x=>x.last))}Nothing planned yet · tap + to put one on this day</small></div><div class="dpick">${top.map(p=>`<button data-act="oyw" data-g="${p.id}" data-d="${d}" title="${esc(p.y)}">${dImg(p)?`<em style="background-image:url('${esc(gImg(dImg(p),250))}')"></em>`:`<em class="dwi">${ic((GK[p.k]||[])[1]||'sight',20)}</em>`}<b>${esc(p.n)}</b><small>${esc((GK[p.k]||[])[0]||'')}</small><i>${ic('plus',13,2.6)}</i></button>`).join('')}</div>`:''}
    <div class="dacts"><button data-act="panel" data-p="place" data-arg="${c.id}">${ic('search',13,2.2)} Find places in ${esc(c.name)}</button>${ideas?`<button data-act="scope" data-s="ideas">${ic('idea',13,2.2)} ${ideas} idea${ideas>1?'s':''} for ${esc(c.name)}</button>`:''}</div></div>`}

// ---- decide-by dates: an open choice closes when its tickets go on sale; the option with most votes then becomes the plan ----
function decideBy(g){const its=groupItems(g);if(!its.length)return null;const d=Math.min(...its.map(i=>dayOfItem(i)||999));if(d===999)return null;const k=its[0].kind;
  const before=k==='train'?(its[0].cur==='JPY'?30:15):k==='flight'?60:k==='stay'?45:21;return new Date(dateOf(d).getTime()-before*864e5)}
const fmtDate=t=>t.toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
function voteLead(g){const N={};for(const i of groupItems(g))for(const v of i.votes||[])(N[i.alt]=N[i.alt]||new Set()).add(v);const r=Object.entries(N).map(([a,s])=>[a,s.size]).sort((a,b)=>b[1]-a[1]);
  return r.length&&(r.length===1||r[0][1]>r[1][1])?{a:r[0][0],n:r[0][1],m:r[1]?r[1][1]:0}:null}
function decideDue(){if(typeof SYNC!=='undefined'&&SYNC.readOnly&&SYNC.readOnly())return;const now=Date.now(),won=[];
  for(const g of [...new Set(T.items.map(i=>i.grp).filter(Boolean))]){if((T.decided||{})[g])continue;const by=decideBy(g);if(!by||by.getTime()>now||altsOf(g).length<2)continue;const L=voteLead(g);if(!L)continue;won.push([g,L])}
  if(!won.length)return;change(()=>{T.decided=Object.assign({},T.decided||{});for(const [g,L] of won){T.choice[g]=L.a;T.decided[g]=1}},{text:won.map(([g,L])=>'option '+L.a+' won '+L.n+'–'+L.m).join(', ')});
  toast(won.length===1?'Option '+won[0][1].a+' won '+won[0][1].n+'–'+won[0][1].m+' and is now the plan':won.length+' choices were decided by vote',true)}
setTimeout(decideDue,6000);

// ---- the dates tickets go on sale, as calendar events with a reminder the day before ----
function icsDates(){const ev=autoTodos().map(t=>({t:t.title,s:t.sub,d:t.due}));
  for(const g of [...new Set(T.items.map(i=>i.grp).filter(Boolean))]){const by=decideBy(g);if(by&&altsOf(g).length>1&&!(T.decided||{})[g])ev.push({t:'Decide: '+(groupItems(g)[0].title||'options'),s:'The option with most votes becomes the plan',d:by.toISOString().slice(0,10)})}
  const esc2=s=>String(s||'').replace(/[\\;,]/g,m=>'\\'+m).replace(/\n/g,'\\n'),stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const body=ev.filter(e=>e.d).map((e,k)=>{const d=e.d.replace(/-/g,''),n=new Date(Date.UTC(+d.slice(0,4),+d.slice(4,6)-1,+d.slice(6,8)+1)).toISOString().slice(0,10).replace(/-/g,'');
    return ['BEGIN:VEVENT','UID:trip-'+k+'-'+d+'@himashiu.github.io','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+d,'DTEND;VALUE=DATE:'+n,'SUMMARY:'+esc2(e.t),'DESCRIPTION:'+esc2(e.s),'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:'+esc2(e.t),'END:VALARM','END:VEVENT'].join('\r\n')});
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//trip planner//EN','CALSCALE:GREGORIAN','X-WR-CALNAME:'+esc2(T.name||'Trip')+' · booking dates',...body,'END:VCALENDAR'].join('\r\n')}
// ---- the plan itself, for the phone's calendar: each stop at its local time (floating, so 09:00 in Tokyo reads 09:00 there),
// with its place and a stable id, so importing again updates instead of doubling; a flight ends at the local time it lands ----
function icsPlan(){const esc2=s=>String(s||'').replace(/[\\;,]/g,m=>'\\'+m).replace(/\n/g,'\\n'),stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z',p2=n=>String(n).padStart(2,'0');
  const at=(d,m)=>{const x=dateOf(d);x.setUTCMinutes(x.getUTCMinutes()+m);return x.getUTCFullYear()+p2(x.getUTCMonth()+1)+p2(x.getUTCDate())+'T'+p2(x.getUTCHours())+p2(x.getUTCMinutes())+'00'};
  const L=T.items.filter(i=>inPlan(i)&&(!i.grp||isChosen(i))&&i.kind!=='ride'&&dayOfItem(i)&&toMin(i.t)!=null);
  const body=L.map(i=>{const d=dayOfItem(i),m=toMin(i.t),c=cityById(i.city),e=eachCost(i);
    return ['BEGIN:VEVENT','UID:'+i.id+'@trip-planner','DTSTAMP:'+stamp,'DTSTART:'+at(d,m),'DTEND:'+at(d,(i.kind==='flight'||i.kind==='train')&&mvArr(i)?mvArr(i).e:m+Math.max(15,i.dur||60)),'SUMMARY:'+esc2(i.title),
      'LOCATION:'+esc2([i.addr||i.sub&&i.kind==='stay'&&i.sub,c&&c.name].filter(Boolean).join(', ')),...(i.lat!=null?['GEO:'+i.lat+';'+i.lon]:[]),
      'DESCRIPTION:'+esc2([i.sub,e?fmtN(e)+' '+(T.currency||'COP')+' each':'',i.link].filter(Boolean).join('\n')),'END:VEVENT'].join('\r\n')});
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//trip planner//EN','CALSCALE:GREGORIAN','X-WR-CALNAME:'+esc2(T.name||'Trip'),...body,'END:VCALENDAR'].join('\r\n')}
function icsSave(f){const b=new Blob([(f||icsDates)()],{type:'text/calendar'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f===icsPlan?'trip-plan.ics':'booking-dates.ics';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast('Saved '+a.download+' · open it to add it to your calendar')}

// ---- my own limit: kept on this phone only; what would take me over it is marked for me ----
const myMax=()=>+localStorage.getItem('mymax-'+ME)||0;
function myLimitRows(){const m=myMax();if(!m)return `<button class="sec sm" data-act="setmymax">Set my own limit</button>`;const te=tripEach().total,over=te-m;
  const mine=T.items.filter(i=>inPlan(i)&&sharers(i).includes(ME)&&!isMove(i)&&i.kind!=='stay'&&(eachCost(i)||0)>0&&sharers(i).length>1).sort((a,b)=>eachCost(b)-eachCost(a));
  return `<div class="pbud">${av(ME,22)}<span class="tbar"><i style="width:${clamp(te/m*100,0,100)}%;${over>0?'background:var(--bad)':''}"></i></span><b>${fmtN(te)}</b></div>
    <div class="k">My own limit ${fmtN(m)} · only on this phone · <button class="lnk" data-act="setmymax">change</button></div>
    ${over>0?`<div class="hint keep warn">${ic('info',13)}<span>${fmtN(over)} over your limit. Shared plans you could sit out:</span></div>${mine.slice(0,5).map(i=>`<div class="prow">${ic((KIND[i.kind]||KIND.other).icon,16)}<div><b>${esc(i.title)}</b><small>${fmtN(eachCost(i))} each</small></div><button class="sec sm" data-act="skipme" data-id="${i.id}">Skip me</button></div>`).join('')}`:''}`}

// ---- a card for the driver: the place in big Chinese or Japanese, the address, the map apps ----
function openDriver(id){const i=T.items.find(x=>x.id===id);if(!i)return;const c=cityById(i.city)||cityOnDay(dayOfItem(i)||UI.day),jp=c&&c.country==='Japan';
  const el=document.createElement('div');el.className='drv';el.innerHTML=`<button class="ib drvx" aria-label="Close">${ic('x',18)}</button><div class="drvb">
    <span class="drvk">${jp?'ここへ行きたいです':'请带我去这里'}</span><b class="drvn">${esc(i.local||i.title)}</b>${i.local?`<span class="drve">${esc(i.title)}</span>`:''}${i.addr?`<span class="drva">${esc(i.addr)}</span>`:''}
    ${i.lat!=null?`<div class="drvl"><a class="sec" href="https://uri.amap.com/marker?position=${i.lon},${i.lat}&name=${encodeURIComponent(i.local||i.title)}" target="_blank" rel="noopener">Amap</a><a class="sec" href="https://www.google.com/maps/search/?api=1&query=${i.lat},${i.lon}" target="_blank" rel="noopener">Google Maps</a></div><span class="drvc">${i.lat.toFixed(5)}, ${i.lon.toFixed(5)}</span>`:''}
    ${i.local?'':`<span class="drvh">Add its name in Chinese or Japanese in the item, under “Name in Chinese / Japanese”.</span>`}</div>`;
  document.body.append(el);const close=()=>el.remove();el.querySelector('.drvx').onclick=close;el.addEventListener('click',e=>{if(e.target===el)close()});
  try{if(screen.orientation&&screen.orientation.lock)screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}

Object.assign(ACT,{
  oyw:t=>{const p=GD&&GD.P[t.dataset.g],d=+t.dataset.d;if(!p)return;const c=cityOnDay(d);const it=gItem(p,{city:c?c.id:null});change(()=>{T.items.push(it);placeOnDay(it,d)},{text:'added '+p.n+' on the way, day '+d,ref:it.id});toast(p.n+' · '+fmtDay(d)+(it.t?' · '+it.t:''),true)},
  icssave:()=>icsSave(),icsplan:()=>icsSave(icsPlan),
  setmymax:async()=>{const v=await ask({title:'Your own limit',text:'For the whole trip. Only this device knows it.',label:'You',money:1,value:fmtN(myMax()||T.budget)});if(v==null)return;const n=parseAmt(v);if(typeof n==='number'&&n>=0){localStorage.setItem('mymax-'+ME,n);render()}},
  skipme:t=>{const i=T.items.find(x=>x.id===t.dataset.id);if(!i)return;const who=sharers(i).filter(w=>w!==ME);if(!who.length)return;change(()=>{i.who=who},{text:'sits out '+i.title,ref:i.id});toast(pname(ME)+' sits out '+i.title,true)},
  driver:t=>openDriver(t.dataset.id)});
