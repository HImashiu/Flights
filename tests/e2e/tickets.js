// Tickets on two phones against a server that lives in this script: a pasted confirmation, a PDF, the key link, no signal, a server without
// the files table; then the packing list, the weather and the calendar's alarms. Nothing reaches the real trip.
const {chromium,devices}=require('./pw.js'),fs=require('fs');const trip=require('./trip.js'),URL0='http://localhost:'+(process.env.PORT||8765)+'/?sync=1';
let bad=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' · '+JSON.stringify(x)));if(!c)bad++};
const srv={row:null,files:new Map(),table:true,n:0,full:0};
const route=async r=>{const q=r.request(),u=new URL(q.url()),m=q.method(),h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'},J=(b,s=200)=>r.fulfill({status:s,contentType:'application/json',headers:h,body:JSON.stringify(b)});
  if(m==='OPTIONS')return r.fulfill({status:200,headers:h});
  if(u.pathname.endsWith('/trips')){if(m==='GET'){const a=u.searchParams.get('select')==='updated_at';if(!a)srv.full++;return J(srv.row?[a?{updated_at:srv.row.updated_at}:srv.row]:[])}srv.row={data:JSON.parse(q.postData()).data,updated_at:'t'+(++srv.n)};return J([{updated_at:srv.row.updated_at}])}
  if(u.pathname.endsWith('/trip_files')){if(!srv.table)return J({},404);const id=(u.searchParams.get('id')||'').replace('eq.','');if(m==='GET')return J(id?(srv.files.has(id)?[{data:srv.files.get(id)}]:[]):[...srv.files.keys()].map(id=>({id})));if(m==='DELETE'){srv.files.delete(id);return J([])}const b=JSON.parse(q.postData());srv.files.set(b.id,b.data);return J([],201)}
  return J({},404)};
// a one-page PDF with real text, as an airline would send it
function pdf(lines){const t='BT /F1 14 Tf 40 780 Td 18 TL '+lines.map(l=>`(${l.replace(/[()\\]/g,'\\$&')}) Tj T*`).join(' ')+' ET',O=['<</Type/Catalog/Pages 2 0 R>>','<</Type/Pages/Kids[3 0 R]/Count 1>>','<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',`<</Length ${t.length}>>stream\n${t}\nendstream`,'<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];
  let s='%PDF-1.4\n';const at=[];O.forEach((o,k)=>{at.push(s.length);s+=`${k+1} 0 obj${o}endobj\n`});const x=s.length;s+=`xref\n0 6\n0000000000 65535 f \n${at.map(a=>String(a).padStart(10,'0')+' 00000 n \n').join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;return Buffer.from(s,'latin1')}
(async()=>{const b=await chromium.launch(),errs=[];
  const phone=async(me,opt)=>{const c=await b.newContext(opt||{...devices['Pixel 7'],viewport:{width:375,height:812}});await c.addInitScript(me=>{localStorage['trip-planner-me']=me},me);await c.route(/supabase/,route);await c.route(/wikipedia|wikimedia|photon|nominatim|er-api|open-meteo/,r=>r.abort());
    const p=await c.newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(me+': '+e.message));p.on('console',m=>m.type()==='error'&&!/ERR_|404|CORS/.test(m.text())&&errs.push(me+': '+m.text()));return p};
  const A=await phone('A');await A.goto(URL0);await A.waitForTimeout(900);
  await A.evaluate(t=>{change(()=>{T.start=t.start;T.cities=t.cities;T.items=t.items;T.choice={};
    T.items.push({id:'stSha',kind:'stay',title:'Paper Crane Hotel (The Bund, Shanghai)',city:'sq1xtdr',dOff:0,t:'15:00',price:0,cur:'COP',per:'total',status:'chosen',votes:[],comments:[],photos:[],lat:31.23,lon:121.48})});SYNC.on=true;return SYNC.flush()},trip);await A.waitForTimeout(500);
  await A.evaluate(()=>{UI.tab='plan';mobileTab()});await A.locator('.tixb').click();ok(await A.locator('.tkno').count()>=9,'every flight, train and stay is waiting for its ticket');
  // a pasted confirmation
  await A.locator('.tkadd1').click();await A.locator('dialog textarea').fill('Your booking is confirmed\nPaper Crane Hotel (The Bund, Shanghai)\nConfirmation number: 1234567890123\nPIN code: 9876\nCheck-in Monday 21 June 2027\nTotal price COP 1,350,000');
  ok(await A.locator('dialog [data-for]').inputValue()==='stSha'&&await A.locator('dialog [data-c]').inputValue()==='1234567890123','a pasted confirmation finds its hotel and its code');
  await A.locator('dialog [data-ok]').click();await A.waitForTimeout(700);let i=await A.evaluate(()=>{const i=T.items.find(i=>i.id==='stSha');return [i.status,i.price,i.cur]});ok(i.join()==='booked,1350000,COP','and marks it booked, with its price',i);
  // a PDF
  await A.locator('.tkadd1').click();await A.locator('dialog [type=file]').setInputFiles({name:'e-ticket.pdf',mimeType:'application/pdf',buffer:pdf(['Avianca','Reservation code: K7QXMP','AV 254 Bogota BOG - Toronto YYZ','AC 1 Toronto YYZ - Tokyo HND','15 June 2027 00:05','Seats 14A, 14B, 14C'])});
  await A.locator('dialog .tkph img').waitFor();await A.waitForFunction(()=>document.querySelector('dialog [data-c]').value);
  ok(await A.locator('dialog [data-c]').inputValue()==='K7QXMP'&&await A.locator('dialog [data-s]').inputValue()==='14A, 14B, 14C','a PDF is read: code and seats');ok(await A.locator('dialog [data-for]').inputValue()==='4wsgr87','and goes to its flight');
  await A.locator('dialog [data-ok]').click();await A.waitForTimeout(1200);await A.evaluate(()=>SYNC.flush());await A.waitForTimeout(400);
  ok(srv.files.size===1&&srv.row.data.tix.length>=4,'the ticket and its file went up',[srv.files.size,(srv.row.data.tix||[]).length]);
  const all=JSON.stringify(srv.row)+[...srv.files.values()].join();ok(!/K7QXMP|1234567890123|9876"|14A, 14B|e-ticket/.test(all)&&!all.includes(await A.evaluate(()=>tkMine())),'the server has neither the codes nor the key');
  const link=await A.evaluate(()=>location.origin+location.pathname+'?sync=1#k='+tkMine());
  // the second phone, without the key and then with it
  const B=await phone('B');await B.goto(URL0);await B.waitForTimeout(1800);await B.evaluate(()=>openPanel('tix'));await B.waitForTimeout(300);
  ok(await B.locator('.tkkey').innerText().then(t=>/Locked on this/.test(t))&&!/K7QXMP/.test(await B.locator('#side').innerText()),'another phone sees that it is there, not what it says');
  await B.locator('.tkkey').click();await B.locator('dialog input').fill('https://x.y/#k=AAAAAAAAAAAAAAAAAAAAAA');await B.locator('dialog [data-ok]').click();await B.waitForTimeout(500);ok(/not the one/.test(await B.locator('dialog .dlgh').innerText()),'a wrong key says so');
  await B.locator('dialog input').fill(link);await B.locator('dialog [data-ok]').click();await B.waitForTimeout(1500);ok(/K7QXMP/.test(await B.locator('#side').innerText()),'with the key it opens');
  ok(await A.evaluate(async()=>{await SYNC.pull();return tkNeed().map(p=>p.id).join()})==='C','the first phone knows who still needs the key');
  // a third one opens the link itself; the key does not stay in the address
  const C=await phone('C');await C.goto(link);await C.waitForTimeout(2600);ok(!C.url().includes('#k=')&&/K7QXMP/.test(await C.locator('#side').innerText()),'the link alone opens them, and leaves the address clean');
  // no signal
  await B.waitForFunction(()=>TK.have.size===1);await B.context().setOffline(true);await B.locator('.tkt',{hasText:'K7QXMP'}).click();await B.waitForFunction(()=>{const m=document.querySelector('dialog .tkpg img');return m&&m.naturalWidth>400});
  ok(/K7QXMP/.test(await B.locator('dialog .tkbig').innerText()),'with no signal the code and the ticket itself open');const box=await B.locator('dialog').boundingBox();ok(box.width<=375&&await B.evaluate(()=>{const d=document.querySelector('dialog');return d.scrollWidth<=d.clientWidth}),'the ticket fits the phone',box);
  await B.screenshot({path:'out/tickets.png'});await B.locator('dialog [data-no]').click();await B.context().setOffline(false);
  // the plan shows it where it is needed; editing and taking out
  await A.evaluate(()=>{UI.panel=null;UI.day=1;UI.scope='day';UI.tab='plan';mobileTab()});await A.waitForTimeout(400);ok(await A.locator('#itin .tkc.on',{hasText:'K7QXMP'}).count()===1,'the day shows the code on the flight');
  const s0=JSON.stringify(await A.evaluate(()=>[icsPlan(),T.activity]));ok(!/K7QXMP|1234567890123/.test(s0),'the calendar file and the list of changes do not carry codes');
  ok((await A.evaluate(()=>icsPlan())).split('BEGIN:VALARM').length>9,'the calendar rings before flights and trains');
  await A.evaluate(()=>{tkBook({i:T.items.find(i=>i.id==='4wsgr87')});0});await A.locator('dialog [data-rx]').click();await A.locator('dialog [data-s]').fill('15A, 15B, 15C');await A.locator('dialog [data-ok]').click();await A.waitForTimeout(500);await A.evaluate(()=>SYNC.flush());
  await B.evaluate(()=>SYNC.pull());await B.waitForTimeout(500);ok(await B.evaluate(()=>{const o=tkOf('4wsgr87');return o.c.s==='15A, 15B, 15C'&&!o.f.length}),'a change and a file taken out reach the other phone');
  // nothing changed: the trip is not downloaded again
  await A.evaluate(()=>SYNC.pull());const f0=srv.full;for(let k=0;k<4;k++)await A.evaluate(()=>SYNC.pull());ok(srv.full===f0,'when nothing changed, looking costs a few bytes',srv.full-f0);
  // a server without the files table
  srv.table=false;await C.evaluate(()=>{TK.srv=null;TK.srvAt=0;tkBook({i:T.items.find(i=>i.id==='zojyin6'),text:'Order no.: E482913377 G899'});0});await C.locator('dialog [type=file]').setInputFiles({name:'train.pdf',mimeType:'application/pdf',buffer:pdf(['G899'])});await C.locator('dialog .tkph img').waitFor();await C.locator('dialog [data-ok]').click();await C.waitForTimeout(700);await C.evaluate(()=>SYNC.flush());
  await A.evaluate(()=>SYNC.pull());await A.waitForTimeout(500);await A.evaluate(()=>{tkShow('zojyin6');0});await A.waitForTimeout(500);ok(/E482913377/.test(await A.locator('dialog').innerText())&&/phone so far/.test(await A.locator('dialog .tkpg').innerText()),'without the files table the code still arrives, and it says where the file is');await A.locator('dialog [data-no]').click();
  // packing: one's own ticks
  const td0=await A.evaluate(()=>document.querySelector('#hTodo').textContent);await A.evaluate(()=>{openPanel('todo');UI.form.tm='pack';render()});await A.locator('#side .cbx[data-k="pass"]').click();await A.waitForTimeout(300);await A.evaluate(()=>SYNC.flush());await B.evaluate(()=>SYNC.pull());
  ok((await B.evaluate(()=>[packNum('A')[0],packNum('B')[0]])).join()==='1,0','packing: each one ticks their own');ok(await A.evaluate(()=>document.querySelector('#hTodo').textContent)===td0,'and it does not count as a to-do');
  ok((await A.evaluate(()=>packIdeas().map(x=>x.k))).filter(k=>['rain','plugc','plugj','sun'].includes(k)).length===4,'it comes from the trip: rain, sun and a plug for each country');
  const w=await A.evaluate(()=>[wxDay(8),document.body.innerHTML.includes('Typical July')]);ok(w[0].hi>25&&w[0].hi<32&&!w[1],'the weather is that of June in Shanghai',w);
  // the PC: a list inside a dialog can be used
  const D=await phone('A',{viewport:{width:1280,height:800}});await D.goto(link);await D.waitForTimeout(2200);await D.locator('.tkadd1').click();await D.locator('dialog textarea').fill('Booking number: 55512345');const sel=D.locator('dialog .selbtn, dialog select').first();await sel.click();await D.waitForTimeout(200);
  const op=D.locator('.selpop .selo').nth(2);if(await op.count()){await op.click();ok(await D.evaluate(()=>!!document.querySelector('dialog [data-for]').value),'PC: the booking is chosen from the list')}else{await D.locator('dialog select').selectOption({index:2});ok(true,'PC: the booking is chosen from the list')}
  await D.locator('dialog [data-ok]').click();await D.waitForTimeout(500);await D.screenshot({path:'out/tickets-pc.png'});
  console.log(errs.length?errs.join('\n'):bad?bad+' failed':'no errors');await b.close();process.exit(errs.length||bad?1:0)})().catch(e=>{console.log(String(e).slice(0,600));process.exit(1)});
