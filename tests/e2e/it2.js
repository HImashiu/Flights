const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];const O='out/gd/';
const m=await b.newPage({viewport:{width:1280,height:720}});m.on('pageerror',e=>errs.push(e.message));await m.goto('http://localhost:8765/');await m.waitForTimeout(2500);
await m.evaluate(()=>{UI.open=false;ACT.itin()});await m.waitForTimeout(800);await m.click('[data-act=scope][data-s=week]');await m.waitForTimeout(500);
const id=await m.evaluate(()=>{const i=T.items.find(i=>i.title.includes('Great Wall'));UI.day=dayOfItem(i)||UI.day;render();return i.id});await m.waitForTimeout(500);
const box=m.locator(`#itin [data-item="${id}"]`).first();console.log('box',await box.count());
const z0=await m.evaluate(()=>MAP.z);await box.click();await m.waitForTimeout(1200);
console.log(await m.evaluate(()=>{const c=document.querySelector('#ecard').getBoundingClientRect();return {top:c.top,bottom:c.bottom,ih:innerHeight,z:MAP.z}}),'z0',z0);
await m.waitForTimeout(800);await m.screenshot({path:O+'e1.png'});console.log(errs.length?errs:'no errors');await b.close()})();
