// ---------- the itinerary as a PDF: a printed brochure of the Week and Day views ----------
// One A4 landscape document, built from the same data and helpers as the itinerary: a cover with the route, a page a
// week (the Week view: a row a day, the hours across) and, city by city, an opening page and a page a day with stops
// (the Day view: the stops in order with the walks, metro rides and DiDi between them). The browser prints it to PDF.
// Its look is its own, a printed brochure: white paper, black type, the city colour as the one accent, big photos.

const PDF_KIND_ORDER=['flight','train','stay','place','walk','food','shop','ride'];
const pdfEsc=s=>esc(s==null?'':String(s));
const pdfDate=(d,o)=>fmtDay(d,o||{weekday:'long',day:'numeric',month:'long'});
const pdfCityName=c=>c?String(c.name):'';
const pdfShort=c=>c?String(c.name).split(' · ')[0]:'';
const pdfMove=i=>i.kind==='train'||i.kind==='flight';
// a photo that fits a page: the guide's thumbnails come at 500 px; ask Wikimedia for a wider one
const pdfImg=(u,w)=>u?String(u).replace(/\/(\d+)px-([^/]+)$/,(m,n,f)=>'/'+Math.max(+n,w||960)+'px-'+f):'';
function pdfPhotoOf(i){if(!i||pdfMove(i)||i.kind==='stay'||i.syn)return '';return (i.photos&&i.photos[0])||(typeof THUMB!=='undefined'&&typeof wkT==='function'&&THUMB[wkT(i.title)])||''}
function pdfCityPhoto(c){try{return c&&!c.travel&&!c.open?cityPhoto(c):''}catch(e){return ''}}

// the stops of a day in the Day view's order, each with the way there from the stop before (as stopList builds it)
function pdfDayStops(d){const its=T.items.filter(i=>dayOfItem(i)===d);let main=its.filter(i=>!i.grp||isChosen(i));
  const sk=i=>(toMin(i.t)??9999)+(i.dayShift||0)*1440-(isWalkHead(i)?.5:0);
  if(main.length&&typeof hmEntries==='function'){try{const ex=hmEntries(d,main);main=main.map(i=>ex.back.get(i.id)||i).concat(ex.add)}catch(e){}}
  main.sort((a,b)=>sk(a)-sk(b));
  const out=[];let prev=null,ride=null;
  for(const i of main){if(i.kind==='ride'){ride=i;continue}
    let hop=null;
    if(prev){if(ride)hop={mode:'didi',txt:ride.title.replace(/^DiDi\s*/,'DiDi · ')+(eachCost(ride)?' · '+fmtN(eachCost(ride)):'')};
      else{const a=pdfMove(prev)?tdEnd(prev,1):prev,b=pdfMove(i)?tdEnd(i):i;
        if(a&&b&&a.lat&&b.lat){const k=km(a,b)*1.3;if(k>.15&&k<90){try{const H=hopPlan(a,{...b,go:i.go,city:i.city},cityById(i.city)||cityById(prev.city));hop={mode:H.mode,txt:hopTxt(H)}}catch(e){}}}}}
    ride=null;out.push({i,hop});prev=i}
  if(ride&&prev)out.push({i:null,hop:{mode:'didi',txt:ride.title+(eachCost(ride)?' · '+fmtN(eachCost(ride)):'')}});
  return out}
// the day's total, as in the Trip sheet's day card: what is paid that day, food aside (it has its own daily budget), with the metro
function pdfDayTotal(d){let t=0;try{t=lkDayItems(d).filter(i=>i.kind!=='food').reduce((a,i)=>a+(eachCost(i)||0),0)+dayMetro(d).reduce((a,x)=>a+(x.cop||0),0)}catch(e){}return t}
function pdfStayName(i){const n=stayShort(i);if(!/^https?:|www\.|\.com\b/i.test(n))return n;const c=cityById(i.city);return 'Hotel in '+pdfShort(c)}
function pdfStayOn(d){const c=cityOnDay(d);if(!c||c.travel)return null;return T.items.find(i=>i.kind==='stay'&&i.city===c.id&&(!i.grp||isChosen(i)))||null}

// ---------- pieces ----------
function pdfPhoto(url,cls,cap){return `<div class="ph ${cls||''}"${url?` style="background-image:url('${pdfEsc(pdfImg(url))}')"`:''}>${cap?`<span class="cap">${pdfEsc(cap)}</span>`:''}</div>`}
function pdfFoot(n,label){return `<div class="foot"><span>${pdfEsc(T.name||'Itinerary')}</span><span>${pdfEsc(label||'')}</span><span>${String(n).padStart(2,'0')}</span></div>`}
function pdfTags(i){const t=typeof tagTxt==='function'?tagTxt(i):'';const w=isWalkHead(i)?'Paseo · '+walkKids(i).length+' puntos':'';return [w,t].filter(Boolean)}

// the route drawn on China, Taiwan and Japan (HOME_LAND), the cities in order joined by one line
function pdfRouteMap(w,h){const cs=T.cities.filter(c=>!c.travel&&!c.open&&c.lat!=null&&c.lon!=null);if(!cs.length)return '';
  let x0=Math.min(...cs.map(c=>c.lon))-3,x1=Math.max(...cs.map(c=>c.lon))+3,y0=Math.min(...cs.map(c=>c.lat))-3,y1=Math.max(...cs.map(c=>c.lat))+3;
  const k=Math.cos((y0+y1)/2*Math.PI/180),sx=w/((x1-x0)*k),sy=h/(y1-y0),s=Math.min(sx,sy),ox=(w-(x1-x0)*k*s)/2,oy=(h-(y1-y0)*s)/2;
  const P=(lon,lat)=>[ox+(lon-x0)*k*s,oy+(y1-lat)*s];
  let land='';try{for(const f of (HOME_LAND.features||[]))for(const poly of f.geometry.coordinates)for(const r of poly){if(r.length<4)continue;land+='M'+r.map(p=>P(p[0],p[1]).map(v=>v.toFixed(1)).join(',')).join('L')+'Z'}}catch(e){}
  const pts=cs.map(c=>P(c.lon,c.lat));const st=cityStarts();
  const line=pts.map((p,j)=>(j?'L':'M')+p[0].toFixed(1)+','+p[1].toFixed(1)).join('');
  const placed=[];const labs=cs.map((c,j)=>{const [x]=pts[j];let y=pts[j][1];const right=x<w*.72&&!(j>0&&Math.abs(pts[j-1][0]-x)<14&&Math.abs(pts[j-1][1]-y)<8&&pts[j-1][0]<x);
    for(let g=0;g<8&&placed.some(q=>q.r===right&&Math.abs(q.x-x)<40&&Math.abs(q.y-y)<5.2);g++)y+=5.2;placed.push({x,y,r:right});return `<g><circle cx="${x.toFixed(1)}" cy="${pts[j][1].toFixed(1)}" r="2.6" fill="${c.color}"/>${Math.abs(y-pts[j][1])>.5?`<path d="M${x.toFixed(1)},${pts[j][1].toFixed(1)}L${(x+(right?4:-4)).toFixed(1)},${y.toFixed(1)}" class="lk"/>`:""}<text x="${(x+(right?5:-5)).toFixed(1)}" y="${(y+1.2).toFixed(1)}" text-anchor="${right?'start':'end'}" class="ml"><tspan class="mn">${String(j+1).padStart(2,'0')}</tspan> ${pdfEsc(pdfShort(c))}</text></g>`}).join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet"><path d="${land}" class="land"/><path d="${line}" class="rl"/>${labs}</svg>`}

// ---------- pages ----------
function pdfCover(){const n=tripDays(),cs=T.cities.filter(c=>!c.travel&&!c.open),st=cityStarts(),nights=cs.reduce((a,c)=>a+c.nights,0);
  const ppl=(T.people||[]).map(p=>p.name).join(' · ');let te=null;try{te=tripEach()}catch(e){}
  const rows=cs.map((c,j)=>{const s=st[c.id];return `<tr><td class="no">${String(j+1).padStart(2,'0')}</td><td><i style="background:${c.color}"></i>${pdfEsc(pdfCityName(c))}</td><td>${pdfEsc(c.country||'')}</td><td>${pdfEsc(fmtSpan(s,s+c.nights))}</td><td class="r">${c.nights}</td></tr>`}).join('');
  return `<section class="pg cover"><div class="cvl"><div class="kick">Itinerary</div><h1>${pdfEsc(T.name||'Trip')}</h1>
    <p class="lede">${pdfEsc(pdfDate(1,{weekday:'long',day:'numeric',month:'long'}))} to ${pdfEsc(pdfDate(n,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}</p>
    <div class="facts"><div><b>${n}</b><small>days</small></div><div><b>${cs.length}</b><small>cities</small></div><div><b>${nights}</b><small>nights</small></div>${te&&te.total?`<div><b>${fmtK(te.total)}</b><small>COP each</small></div>`:''}</div>
    <table class="route"><thead><tr><th></th><th>City</th><th>Country</th><th>Dates</th><th class="r">Nights</th></tr></thead><tbody>${rows}</tbody></table>
    ${ppl?`<div class="ppl">${pdfEsc(ppl)}</div>`:''}</div>
    <div class="cvr"><div class="map">${pdfRouteMap(150,170)}</div></div></section>`}

// the Week view: a row a day, the hours across, each stop a block in its kind's colour, a lane per overlap
function pdfWeek(days,wn){const n0=days[0],n1=days[days.length-1];
  let m0=7*60;for(const d of days){for(const i of T.items)if(dayOfItem(i)===d&&i.t&&(!i.grp||isChosen(i))&&!pdfMove(i)){const s=toMin(i.t);if(s!=null)m0=Math.min(m0,s)}}
  const H0=Math.max(5,Math.min(7,Math.floor(m0/60))),H1=24,LW=46,GW=297-2*14-LW;// mm
  const X=m=>LW+(Math.max(H0*60,Math.min(H1*60,m))-H0*60)/((H1-H0)*60)*GW;
  const rowH=(210-14-34-22)/7;
  let rows='';
  days.forEach((d,ri)=>{const c=cityOnDay(d);const its=T.items.filter(i=>dayOfItem(i)===d&&(!i.grp||isChosen(i))&&i.kind!=='ride');
    const bl=[];for(const x of (typeof landOn==='function'?landOn(d):[])){if(x.i.grp&&!isChosen(x.i))continue;bl.push({i:x.i,s:H0*60,e:x.end,air:1})}
    for(const i of its){const t=i.kind==='stay'?checkInAt(i):i.t;const s=toMin(t);if(s==null)continue;const e=s+Math.max(i.kind==='stay'?45:(i.dur||60),15);if(e<=H0*60)continue;bl.push({i,s:Math.max(s,H0*60),e})}
    bl.sort((a,b)=>a.s-b.s||b.e-a.e);const lanes=[];for(const b of bl){let L=lanes.findIndex(e=>e<=b.s+1);if(L<0){L=lanes.length;lanes.push(0)}lanes[L]=b.e;b.L=L}
    const nL=Math.max(1,lanes.length),lh=Math.min(5.4,(rowH-3)/nL),ss=sunsetOn(d);
    const bx=bl.map(b=>{const K=KIND[b.i.kind]||KIND.other,x=X(b.s),w=Math.max(X(b.e)-x,1.6),lab=w>11?pdfEsc(b.air?b.i.title+' · lands '+toHHMM(b.e%1440):b.i.title):'';
      return `<div class="wb${b.i.kind==='train'?' tr':''}" style="left:${x.toFixed(2)}mm;top:${(1.5+b.L*lh).toFixed(2)}mm;width:${w.toFixed(2)}mm;height:${(lh-.6).toFixed(2)}mm;--bg:${K.bg};--fg:${K.fg}">${lab}</div>`}).join('');
    rows+=`<div class="wr" style="height:${rowH.toFixed(2)}mm"><div class="wd"><b style="color:${c?c.color:'#111'}">${String(d).padStart(2,'0')}</b><span><em>${pdfEsc(pdfDate(d,{weekday:'short',day:'numeric',month:'short'}))}</em><small>${pdfEsc(dayLabel(d))}</small></span></div>${ss!=null&&ss/60>H0?`<i class="ss" style="left:${X(ss).toFixed(2)}mm"></i>`:''}${bx||`<span class="wfree" style="left:${(LW+2)}mm">${c&&!c.travel?'Free day':''}</span>`}</div>`});
  const axis=Array.from({length:H1-H0+1},(_,k)=>H0+k).filter(hh=>hh%3===0).map(hh=>`<span style="left:${X(hh*60).toFixed(2)}mm">${String(hh).padStart(2,'0')}</span>`).join('');
  const grid=Array.from({length:H1-H0+1},(_,k)=>H0+k).filter(hh=>hh%3===0).map(hh=>`<i style="left:${X(hh*60).toFixed(2)}mm"></i>`).join('');
  const legend=PDF_KIND_ORDER.map(k=>`<span><i style="background:${KIND[k].bg};box-shadow:inset 0 0 0 .25mm ${KIND[k].fg}"></i>${KIND[k].n}</span>`).join('')+`<span><i class="ssk"></i>Sunset</span>`;
  return `<section class="pg week"><header class="wh"><div><div class="kick">Week ${String(wn).padStart(2,'0')}</div><h2>${pdfEsc(fmtSpan(n0,n1))}</h2></div><div class="wcities">${[...new Set(days.map(d=>cityOnDay(d)).filter(c=>c&&!c.travel))].map(c=>`<span><i style="background:${c.color}"></i>${pdfEsc(pdfShort(c))}</span>`).join('')}</div></header>
    <div class="wgrid"><div class="wax">${axis}</div><div class="wlines">${grid}</div>${rows}</div><div class="wleg">${legend}</div>${pdfFoot(wn+1,'Week '+wn)}</section>`}

// a city's opening page: its photo, its dates and stay, and its days in one line each
function pdfCityPage(c,pn){const st=cityStarts(),s=st[c.id],stay=T.items.find(i=>i.kind==='stay'&&i.city===c.id&&(!i.grp||isChosen(i)));
  const idx=T.cities.filter(x=>!x.travel&&!x.open).indexOf(c)+1;
  const days=Array.from({length:c.nights},(_,k)=>s+k);
  const lines=days.map(d=>{const L=pdfDayStops(d).filter(x=>x.i&&!x.i.syn&&x.i.kind!=='stay'&&!x.i.walk&&(x.i.city===c.id||pdfMove(x.i))).map(x=>x.i.title);return `<li><b>${pdfEsc(pdfDate(d,{weekday:'short',day:'numeric',month:'short'}))}</b><span>${L.length?pdfEsc(L.slice(0,4).join(' · '))+(L.length>4?` <em>+${L.length-4}</em>`:''):'<em>Free day</em>'}</span></li>`}).join('');
  return `<section class="pg city"><div class="ctx"><div class="kick" style="color:${c.color}">${String(idx).padStart(2,'0')} · ${pdfEsc(c.country||'')}</div><h2 class="cn">${pdfEsc(pdfCityName(c))}</h2>
    <p class="lede">${pdfEsc(fmtSpan(s,s+c.nights))} · ${c.nights} night${c.nights===1?'':'s'}</p>
    ${stay?`<div class="stay"><small>Stay</small><b>${pdfEsc(pdfStayName(stay))}</b></div>`:''}
    <ul class="cdays">${lines}</ul></div>${pdfPhoto(pdfCityPhoto(c),'cph',pdfShort(c))}${pdfFoot(pn,pdfShort(c))}</section>`}

// the Day view: the stops in order, the way between them, the day's photo
function pdfStopRow(x){const i=x.i;let h='';
  if(x.hop)h+=`<div class="hop"><span>${pdfEsc(x.hop.txt)}</span></div>`;
  if(!i)return h;
  const K=i.syn?KIND.stay:KIND[i.kind]||KIND.other,ec=i.syn?null:eachCost(i),e0=toMin(i.t)!=null&&i.dur?toMin(i.t)+i.dur:null;
  let title,sub='',time=i.t||'—',dur='';
  if(i.syn){title=i.kind==='stay'||i.stay?pdfStayName(i.stay||i):String(i.title).split(' · ★')[0];if(/^https?:/i.test(title))title='Hotel';sub={a:i.co?'Check out':'Leave the hotel',drop:'Leave the bags',pick:'Pick up the bags',back:'Back to the hotel'}[i.hm]||'Back to the hotel';time='~'+(i.t||'')}
  else if(pdfMove(i)){const A=tdEnd(i),B=tdEnd(i,1);title=`${i.from||''} → ${i.to||''}`;let arr='';try{const a=mvArr(i);if(a)arr=' · arrives '+a.t+(a.dp?' (+'+a.dp+')':'')}catch(e){}
    sub=[A&&B?(i.kind==='flight'?A.city+' to '+B.city:A.name+' to '+B.name):'',i.sub].filter(Boolean).join(' · ')+arr;dur=i.dur?durTxt(i.dur):''}
  else if(i.kind==='stay'){let nn=0;try{nn=hotelNights(cityById(i.city))}catch(e){}title='Check in · '+pdfStayName(i);sub=nn?nn+' night'+(nn===1?'':'s'):'';time=checkInAt(i)||time}
  else{title=i.title;sub=[i.local,i.sub].filter(Boolean).join(' · ');dur=i.dur?durTxt(i.dur):''}
  const tg=i.syn?[]:pdfTags(i);
  return h+`<div class="st${i.walk&&!isWalkHead(i)?' kid':''}${i.syn?' syn':''}"><span class="tm">${pdfEsc(time)}</span><span class="dot" style="--fg:${K.fg}"></span><span class="bd"><b>${pdfEsc(title)}</b>${tg.length?`<em class="tg">${tg.map(pdfEsc).join(' · ')}</em>`:''}${sub?`<small>${pdfEsc(sub)}</small>`:''}</span><span class="du">${pdfEsc(dur||(e0!=null&&!pdfMove(i)&&i.kind!=='stay'?'until '+toHHMM(e0%1440):''))}</span><span class="pr">${ec?fmtN(ec):ec===0?'Free':''}</span></div>`}
// a long day goes on: the first page takes two columns of stops beside the photo, the next pages three across the page
function pdfUnits(x,two){let u=x.hop?.45:0;if(!x.i)return u;const t=String(x.i.title||'');u+=1;if(two&&t.length>26)u+=.5;if(!two&&(x.i.sub||x.i.local||pdfMove(x.i)))u+=.3;return u}
function pdfDayPage(d,pn){const c=cityOnDay(d),L=pdfDayStops(d),stay=pdfStayOn(d),ss=sunsetOn(d),w=c&&!c.travel?wxOf(c.name):null,tot=pdfDayTotal(d);
  const shots=L.map(x=>x.i).filter(i=>i&&pdfPhotoOf(i));const hero=shots[0]||null,heroUrl=hero?pdfPhotoOf(hero):pdfCityPhoto(c&&c.travel?T.cities[T.cities.indexOf(c)+1]:c);
  const u1=L.reduce((a,x)=>a+pdfUnits(x,false),0),u2=L.reduce((a,x)=>a+pdfUnits(x,true),0);
  const cols=u1<=15?1:2,chunks=[];
  if(cols===1||u2<=27)chunks.push(L);
  else{// two pages, the stops shared out evenly; past what two pages hold, more pages of the same
    const np=Math.max(2,Math.ceil(u2/29)),per=u2/np;let cur=[],u=0;for(const x of L){const k=pdfUnits(x,true);if(u+k>per*1.04&&cur.length&&chunks.length<np-1){chunks.push(cur);cur=[];u=0}cur.push(x);u+=k}if(cur.length)chunks.push(cur)}
  const strip=cols===1&&u1<=10?shots.slice(1,4):[];
  const meta=[ss!=null?'Sunset '+toHHMM(ss):'',w?w[0]+'° typical July':'',stay?'Stay · '+pdfStayName(stay):'',tot?fmtN(tot)+' COP each':''].filter(Boolean);
  const kick=`Day ${String(d).padStart(2,'0')} · ${pdfEsc(dayLabel(d))}`,col=c?c.color:'#111';
  const pages=[`<section class="pg day">${pdfPhoto(heroUrl,'dph',hero?hero.title:pdfShort(c))}<div class="dtx">
    <div class="kick" style="color:${col}">${kick}</div><h2>${pdfEsc(pdfDate(d))}</h2>
    ${meta.length?`<div class="meta">${meta.map(m=>`<span>${pdfEsc(m)}</span>`).join('')}</div>`:''}
    <div class="stops${cols>1?' two':''}">${chunks[0].map(pdfStopRow).join('')}</div>
    ${strip.length?`<div class="strip">${strip.map(i=>`<figure>${pdfPhoto(pdfPhotoOf(i),'sph')}<figcaption><b>${pdfEsc(i.t||'')}</b> ${pdfEsc(i.title)}</figcaption></figure>`).join('')}</div>`:''}
    </div>${pdfFoot(pn,pdfShort(c)+' · Day '+d)}</section>`];
  chunks.slice(1).forEach((ch,k)=>{const first={...ch[0],hop:null},more=shots.slice(1+k*4,5+k*4);
    pages.push(`<section class="pg dayc"><div class="dcx"><div class="kick" style="color:${col}">${kick} · continued</div><h2>${pdfEsc(pdfDate(d))}</h2><div class="stops two">${[first,...ch.slice(1)].map(pdfStopRow).join('')}</div></div>
      <div class="grid4">${[0,1,2,3].map(j=>{const i=more[j];return i?`<figure>${pdfPhoto(pdfPhotoOf(i),'gph')}<figcaption><b>${pdfEsc(i.t||'')}</b> ${pdfEsc(i.title)}</figcaption></figure>`:'<figure></figure>'}).join('')}</div>${pdfFoot(pn+k+1,pdfShort(c)+' · Day '+d)}</section>`)});
  return pages}

// the whole document: cover, the weeks, then city by city its opening page and its days with stops
function itinPdfHTML(o){o=o||{};const n=tripDays(),pages=[pdfCover()];let pn=1;
  if(o.weeks!==false)for(let s=1,w=1;s<=n;s+=7,w++){pages.push(pdfWeek(Array.from({length:Math.min(7,n-s+1)},(_,k)=>s+k),w));pn++}
  if(o.days!==false){const st=cityStarts(),done=new Set();
    for(let d=1;d<=n;d++){const c=cityOnDay(d);
      if(c&&!c.travel&&!c.open&&!done.has(c.id)){done.add(c.id);pages.push(pdfCityPage(c,++pn))}
      if(o.only&&!o.only.includes(d))continue;
      if(pdfDayStops(d).some(x=>x.i&&!x.i.syn)){const P=pdfDayPage(d,pn+1);pages.push(...P);pn+=P.length}}}
  return `<!doctype html><html><head><meta charset="utf-8"><title>${pdfEsc((T.name||'Trip')+' · Itinerary')}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300..800&family=Inter+Tight:wght@300..700&display=swap">
<style>${PDF_CSS}</style></head><body>${pages.join('')}</body></html>`}

const PDF_CSS=`@page{size:297mm 210mm;margin:0}
*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff}
body{font-family:Inter,"Inter Display",system-ui,-apple-system,"Segoe UI",sans-serif;color:#151515;-webkit-print-color-adjust:exact;print-color-adjust:exact;font-size:8.5pt;line-height:1.35;font-feature-settings:"tnum" 1,"ss01" 1}
h1,h2,.cn{font-family:"Inter Display","Inter Tight",Inter,system-ui,sans-serif;font-weight:600;letter-spacing:-.025em;margin:0;line-height:.98}
.pg{position:relative;width:297mm;height:210mm;overflow:hidden;page-break-after:always;break-after:page}
.kick{font-size:7pt;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:#151515}
.lede{font-size:11pt;color:#555;margin:3mm 0 0;font-weight:400}
.foot{position:absolute;left:14mm;right:14mm;bottom:7mm;display:flex;justify-content:space-between;font-size:6.5pt;letter-spacing:.12em;text-transform:uppercase;color:#8a8a8a}
.ph{background:#ECEAE5 center/cover no-repeat;position:relative}
.ph .cap{position:absolute;left:5mm;bottom:5mm;font-size:6.5pt;letter-spacing:.12em;text-transform:uppercase;color:#fff;text-shadow:0 0 3mm rgba(0,0,0,.45)}
/* cover */
.cover{display:grid;grid-template-columns:150mm 1fr}
.cvl{padding:16mm 14mm 14mm;display:flex;flex-direction:column}
.cover h1{font-size:58pt;margin-top:16mm}
.facts{display:flex;gap:9mm;margin-top:10mm;padding-top:5mm;border-top:.3mm solid #151515}
.facts b{display:block;font-family:"Inter Display",Inter,sans-serif;font-size:20pt;font-weight:500;letter-spacing:-.02em}.facts small{font-size:6.5pt;letter-spacing:.14em;text-transform:uppercase;color:#777}
.route{width:100%;border-collapse:collapse;margin-top:9mm;font-size:8pt}
.route th{font-size:6pt;letter-spacing:.14em;text-transform:uppercase;color:#888;font-weight:600;text-align:left;padding:0 0 1.6mm}
.route td{padding:1.2mm 0;border-top:.2mm solid #DEDBD5}.route .no{color:#999;width:9mm}.route .r{text-align:right}
.route td i{display:inline-block;width:2mm;height:2mm;border-radius:50%;margin-right:2.2mm;vertical-align:.15mm}
.ppl{margin-top:auto;padding-top:4mm;font-size:7pt;letter-spacing:.14em;text-transform:uppercase;color:#555}
.cvr{background:#F3F1EC;padding:14mm 10mm}.map{width:100%;height:100%}
.map .land{fill:#E4E1DA;stroke:#fff;stroke-width:.35}.map .rl{fill:none;stroke:#151515;stroke-width:.45;stroke-linejoin:round}
.map .lk{stroke:#999;stroke-width:.25;fill:none}.map .ml{font-size:4pt;font-family:Inter,sans-serif;font-weight:500;fill:#151515}.map .mn{fill:#999;font-weight:400}
/* week */
.week{padding:14mm}
.wh{display:flex;justify-content:space-between;align-items:flex-end;height:20mm}
.wh h2{font-size:30pt;margin-top:2mm}
.wcities{display:flex;gap:5mm;font-size:7.5pt;color:#444}.wcities i,.wleg i{display:inline-block;width:2.2mm;height:2.2mm;border-radius:50%;margin-right:1.6mm;vertical-align:-.1mm}
.wgrid{position:relative;margin-top:8mm;border-top:.3mm solid #151515}
.wax{position:relative;height:5mm}.wax span{position:absolute;top:1mm;transform:translateX(-50%);font-size:6pt;color:#888;letter-spacing:.06em}
.wlines{position:absolute;inset:5mm 0 0 0;pointer-events:none}.wlines i{position:absolute;top:0;bottom:0;border-left:.15mm solid #E6E3DD}
.wr{position:relative;border-top:.2mm solid #DEDBD5}
.wd{position:absolute;left:0;top:1.6mm;width:44mm;display:flex;gap:2.5mm;align-items:flex-start}
.wd b{font-family:"Inter Display",Inter,sans-serif;font-size:15pt;font-weight:500;line-height:1;letter-spacing:-.02em}
.wd em{display:block;font-style:normal;font-weight:600;font-size:7.5pt}.wd small{display:block;font-size:6.5pt;color:#777;line-height:1.25;margin-top:.4mm}
.wb{position:absolute;border-radius:.8mm;background:var(--bg);color:var(--fg);font-size:5.6pt;font-weight:600;line-height:1;padding:0 1mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center}
.wb.tr{background:#E8590C;color:#fff}
.ss{position:absolute;top:0;bottom:0;border-left:.3mm dotted #E8590C}
.wfree{position:absolute;top:2.5mm;font-size:7pt;color:#aaa}
.wleg{display:flex;gap:5mm;margin-top:4mm;font-size:6.5pt;color:#555}.wleg .ssk{width:0;height:2.6mm;border-radius:0;border-left:.3mm dotted #E8590C}
/* city */
.city{display:grid;grid-template-columns:118mm 1fr}
.ctx{padding:16mm 12mm 16mm 14mm;display:flex;flex-direction:column}
.cn{font-size:46pt;margin-top:24mm}
.stay{margin-top:9mm;padding-top:4mm;border-top:.3mm solid #151515}.stay small{display:block;font-size:6pt;letter-spacing:.14em;text-transform:uppercase;color:#888}.stay b{font-size:10pt;font-weight:600}
.cdays{list-style:none;margin:7mm 0 0;padding:0}
.cdays li{display:grid;grid-template-columns:24mm 1fr;gap:3mm;padding:1.8mm 0;border-top:.2mm solid #DEDBD5;font-size:7.5pt}
.cdays b{font-weight:600}.cdays span{color:#444}.cdays em{font-style:normal;color:#999}
.cph{height:210mm}
.city .foot{left:14mm;right:auto;width:90mm}
/* day */
.day{display:grid;grid-template-columns:92mm 1fr}
.dph{height:210mm}
.dtx{padding:14mm 14mm 16mm 12mm;display:flex;flex-direction:column;min-height:0}
.day h2{font-size:28pt;margin-top:2.5mm}
.meta{display:flex;flex-wrap:wrap;gap:1mm 5mm;margin-top:3.5mm;font-size:7.5pt;color:#555}
.stops{margin-top:6mm;border-top:.3mm solid #151515;padding-top:1mm}
.stops.two{column-count:2;column-gap:8mm;column-fill:auto;height:142mm}
.st{display:grid;grid-template-columns:11mm 3.5mm 1fr auto auto;gap:0 2mm;align-items:baseline;padding:1.5mm 0;border-bottom:.2mm solid #E6E3DD;break-inside:avoid}
.st .tm{font-weight:600;font-size:8pt}.st .dot{width:1.8mm;height:1.8mm;border-radius:50%;background:var(--fg);align-self:center}
.st .bd b{font-weight:600;font-size:8.5pt}.st .bd small{display:block;color:#777;font-size:6.8pt;margin-top:.3mm;line-height:1.3}
.st .tg{font-style:normal;font-size:6pt;letter-spacing:.1em;text-transform:uppercase;color:#E8590C;margin-left:2mm;font-weight:600}
.st .du{color:#888;font-size:6.8pt;white-space:nowrap}.st .pr{font-weight:600;font-size:7.5pt;text-align:right;min-width:15mm;white-space:nowrap}
.st.kid{padding-left:6mm;grid-template-columns:11mm 3.5mm 1fr auto auto}.st.kid .tm{color:#999;font-weight:400}.st.kid .bd b{font-weight:500}
.st.syn .bd b,.st.syn .tm{color:#777;font-weight:500}
.two .st .bd small{display:none}
.hop{padding:.6mm 0 .6mm 16.5mm;font-size:6.5pt;color:#8a8a8a;break-inside:avoid;position:relative}
.hop:before{content:"";position:absolute;left:12.3mm;top:0;bottom:0;border-left:.25mm dotted #bbb}
.strip{margin-top:auto;display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;padding-top:5mm}
.strip figure{margin:0}.sph{height:30mm}.strip figcaption{font-size:6.5pt;color:#555;margin-top:1.4mm}.strip figcaption b{font-weight:600;color:#151515}
.day .foot{left:106mm}
.dayc{display:grid;grid-template-columns:1fr 92mm}.dcx{padding:14mm 12mm 16mm 14mm}.dayc h2{font-size:20pt;margin-top:2mm}.dayc .stops.two{height:152mm}
.grid4{display:grid;grid-template-rows:repeat(4,1fr);gap:3mm;padding:14mm 14mm 16mm 0}.grid4 figure{margin:0;display:flex;flex-direction:column;min-height:0}.gph{flex:1}.grid4 figcaption{font-size:6.5pt;color:#555;margin-top:1mm}.grid4 figcaption b{color:#151515}
.st .bd small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
`;

// ---------- the Export PDF button: build the document, wait for its photos and fonts, then print it (Save as PDF) ----------
// On a computer it prints from a hidden frame; on a phone or tablet, where a frame would print the app instead, from a new tab.
function itinPdfExport(){const html=itinPdfHTML(),touch=matchMedia('(pointer:coarse)').matches;let w=null,f=null;
  if(touch){w=window.open('','_blank');if(w){w.document.open();w.document.write(html);w.document.close()}}
  if(!w){f=document.createElement('iframe');f.setAttribute('aria-hidden','true');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0';document.body.appendChild(f);w=f.contentWindow;w.document.open();w.document.write(html);w.document.close()}
  toast('Preparing the PDF…');
  // the photos are backgrounds, not images: load each one first (at most 8 seconds in all) so the print waits for them
  const urls=[...new Set([...html.matchAll(/url\('([^']+)'\)/g)].map(m=>m[1].replace(/&amp;/g,'&').replace(/&#39;/g,"'")))];
  const imgs=urls.map(u=>new Promise(r=>{const im=new w.Image();im.onload=im.onerror=()=>r();im.src=u}));
  const fonts=w.document.fonts&&w.document.fonts.ready?w.document.fonts.ready:Promise.resolve();
  Promise.race([Promise.all([...imgs,fonts]),new Promise(r=>setTimeout(r,8000))]).then(()=>setTimeout(()=>{try{w.focus();w.print()}catch(e){toast('Could not open printing')}if(f)setTimeout(()=>f.remove(),60000)},300))}
Object.assign(ACT,{pdf:()=>itinPdfExport()});
