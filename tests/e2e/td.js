const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];const c=await b.newContext({...devices['Pixel 7']});const m=await c.newPage();m.on('pageerror',e=>errs.push(e.message));
await m.route(/wikipedia|wikimedia/,r=>r.abort());await m.goto('http://localhost:8765/');await m.waitForTimeout(2500);
await m.click('#mtabs [data-tab=plan]');await m.waitForTimeout(400);await m.evaluate(()=>{UI.day=3;UI.scope='week';UI.win=[3,5];render()});await m.waitForTimeout(500);
const w=m.locator('#itin .wb[data-drag]').first();const id=await w.getAttribute('data-item');const bf=await m.evaluate(id=>{const i=T.items.find(x=>x.id===id);return dayOfItem(i)+' '+i.t},id);
const q=await w.boundingBox();const cdp=await c.newCDPSession(m);const T0=(x,y)=>[{x,y,id:1}];
await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:T0(q.x+15,q.y+12)});await m.waitForTimeout(500);
const samples=[];for(let k=1;k<=25;k++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:T0(q.x+15+k*4,q.y+12+k*4)});await m.waitForTimeout(16);if(k%6==0)samples.push(await w.evaluate(e=>e.style.transform))}
const gl=await m.evaluate(()=>document.querySelector('#gline b')&&document.querySelector('#gline b').textContent);await m.screenshot({path:'out/td.png'});
await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await m.waitForTimeout(400);
console.log('touch drag',bf,'->',await m.evaluate(id=>{const i=T.items.find(x=>x.id===id);return dayOfItem(i)+' '+i.t},id),'|',samples.join(' ; '),'|',gl);
console.log(errs.length?errs.join('\n'):'no errors');await b.close()})();
