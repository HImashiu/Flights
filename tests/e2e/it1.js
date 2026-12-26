const {chromium}=require('./pw.js');(async()=>{const b=await chromium.launch();const errs=[];const O='out/gd/';
const m=await b.newPage({viewport:{width:1440,height:900}});m.on('pageerror',e=>errs.push(e.message));await m.goto('http://localhost:8765/');await m.waitForTimeout(2500);
await m.evaluate(()=>{UI.open=false;ACT.itin()});await m.waitForTimeout(800);await m.screenshot({path:O+'i1.png'});
await m.click('[data-act=scope][data-s=trip]');await m.waitForTimeout(500);await m.screenshot({path:O+'i2.png'});
const n0=await m.evaluate(()=>tripDays());
await m.evaluate(()=>{const i=document.querySelector('[data-trip=end]');const d=new Date(i.value+'T12:00:00');d.setDate(d.getDate()+2);i.value=d.toISOString().slice(0,10);i.dispatchEvent(new Event('change',{bubbles:true}))});await m.waitForTimeout(400);
console.log('days',n0,'->',await m.evaluate(()=>tripDays()));
await m.click('[data-act=scope][data-s=week]');await m.waitForTimeout(400);
await m.evaluate(()=>{UI.open=false;ACT.itin()});await m.waitForTimeout(300);await m.click('.iclose');await m.waitForTimeout(300);console.log('open after close',await m.evaluate(()=>UI.open));
// pulling the page down closes it: phone only, the desktop has no sheet to pull
await m.setViewportSize({width:375,height:812});await m.evaluate(()=>{UI.open=false;ACT.itin()});await m.waitForTimeout(600);
const g=await m.evaluate(()=>{const r=document.querySelector('#itin .igrab').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]});
await m.mouse.move(g[0],g[1]);await m.mouse.down();for(let i=1;i<=20;i++){await m.mouse.move(g[0],g[1]+i*25);await m.waitForTimeout(10)}await m.mouse.up();await m.waitForTimeout(500);
console.log('open after drag down',await m.evaluate(()=>UI.open));
console.log(errs.length?errs:'no errors');await b.close()})();
