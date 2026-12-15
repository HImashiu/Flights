// trains: fast and slow groups in words, real stations and prices, placed trains open with their timetable
const {chromium,devices}=require('playwright');const TRIP=require('./trip.js');
(async()=>{const b=await chromium.launch();const errs=[];
for(const ph of [false,true]){const c=await b.newContext(ph?{...devices['Pixel 7']}:{viewport:{width:1280,height:800}});const m=await c.newPage();m.on('pageerror',e=>errs.push(e.message));
await m.route(/wikipedia|wikimedia|supabase|jsdelivr|er-api/,r=>r.abort());await m.goto('http://localhost:8765/');await m.waitForTimeout(1500);
await m.evaluate(t=>{Object.assign(T,JSON.parse(JSON.stringify(t)));save()},TRIP);await m.reload();await m.waitForTimeout(2000);
const tag=ph?'phone':'pc';
const panel=async(a,b,g)=>{await m.evaluate(([a,b,g])=>{openPanel('train');Object.assign(UI.form,{from:a,to:b,grp:g||null,train:null});render()},[a,b,g]);await m.waitForTimeout(400);
  return m.evaluate(()=>({ticket:(document.querySelector('#side .tklist .tkt')||{}).textContent?.replace(/\s+/g,' ').trim(),tabs:[...document.querySelectorAll('[data-act=tgrp]')].map(x=>x.textContent.replace(/\s+/g,' ').trim()),rows:[...document.querySelectorAll('.tkrow')].slice(0,3).map(x=>x.textContent.replace(/\s+/g,' ').trim()),n:document.querySelectorAll('.tkrow').length}))};
console.log(tag,'CDE-XAN',JSON.stringify(await panel('CDE','XAN')));
console.log(tag,'CDE-XAN slow',JSON.stringify(await panel('CDE','XAN','slow')));
await m.screenshot({path:'out/tr_'+tag+'_cdexan.png'});
console.log(tag,'XAN-BJS slow',JSON.stringify(await panel('XAN','BJS','slow')));
console.log(tag,'SZN-ZJW',JSON.stringify(await panel('SZN','ZJW')));
console.log(tag,'ZJW-CQN',JSON.stringify(await panel('ZJW','CQN')));
console.log(tag,'TYO-OSA',JSON.stringify(await panel('TYO','OSA')));
if(!ph){// pick Z316 and save
 await panel('CDE','XAN','slow');await m.click('.tkrow[data-n=Z316]');await m.waitForTimeout(200);await m.click('.pfoot .pri');await m.waitForTimeout(300);
 console.log('saved',await m.evaluate(()=>JSON.stringify(T.items.filter(i=>i.kind==='train'&&i.from==='CDE').map(i=>[i.title,i.t,i.dur,i.price,i.cur,i.sub]))));
 // open the placed G2882, switch to G8634, keep id
 await m.evaluate(()=>{UI.panel=null;render();openEditor('ynjyrjr')});await m.waitForTimeout(400);
 console.log('edit on',await m.evaluate(()=>[UI.panel,(document.querySelector('.tkrow.on')||{}).dataset?.n,document.querySelector('.phd b').textContent]));
 await m.screenshot({path:'out/tr_edit.png'});
 await m.click('.tkrow[data-n=G8634]');await m.click('.pfoot .pri');await m.waitForTimeout(300);
 console.log('after edit',await m.evaluate(()=>JSON.stringify(T.items.filter(i=>i.id==='ynjyrjr').map(i=>[i.id,i.t,i.dur,i.price,i.sub,dayOfItem(i)]))));
}
if(ph){await m.evaluate(()=>{UI.panel=null;render()});await m.click('#mtabs [data-tab=plan]');await m.waitForTimeout(300);
 for(const id of ['iyyhozi','ynjyrjr','m4pdmev']){await m.evaluate(id=>{UI.scope='day';UI.day=dayOfItem(T.items.find(i=>i.id===id));render()},id);await m.waitForTimeout(400);
 console.log('day card',id,await m.evaluate(()=>[...document.querySelectorAll('.tklist .tkt')].map(x=>x.textContent.replace(/\s+/g,' ').trim()).join(' | ').slice(0,300)))}
 await m.screenshot({path:'out/tr_day.png'})}
await c.close()}
console.log(errs.length?errs:'no errors');await b.close()})();
