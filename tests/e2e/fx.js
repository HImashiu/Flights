const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
for(const [nm,opt] of [['ph',{...devices['Pixel 7']}],['pc',{viewport:{width:1440,height:900}}]]){
const c=await b.newContext(opt);const m=await c.newPage();m.on('pageerror',e=>errs.push(nm+': '+e.message));
await m.route(/wikipedia|wikimedia/,r=>r.abort());await m.goto('http://localhost:8765/');await m.waitForTimeout(2500);
await m.evaluate(()=>openPanel('flight'));await m.waitForTimeout(300);
await m.fill('[data-f="p0ap"]','BOG');await m.evaluate(()=>render());await m.fill('[data-f="p1ap"]','PEK');await m.evaluate(()=>render());
await m.click('[data-act="fptadd"]');await m.fill('[data-f="p1ap"]','CDG');await m.evaluate(()=>render());
await m.locator('[data-act="fsave"]').last().click();await m.waitForTimeout(300);
const ids=await m.evaluate(()=>T.items.filter(i=>i.kind==='flight'&&i.from==='BOG'&&i.to==='CDG').map(i=>i.id));const id=ids[ids.length-1];
// mark it booked with a note via the editor
await m.evaluate(()=>{UI.panel=null;render()});if(nm==='ph'){await m.click('#mtabs [data-tab=plan]');await m.waitForTimeout(400)}else await m.evaluate(()=>{UI.open=true;render()});
await m.evaluate(()=>{UI.day=1;UI.scope='week';UI.win=[1,5];render()});await m.waitForTimeout(400);
const fid=await m.evaluate(()=>{const e=[...document.querySelectorAll('#itin [data-item]')].find(e=>{const i=T.items.find(x=>x.id===e.dataset.item);return i&&i.kind==='flight'});return e&&e.dataset.item});
await m.locator(`#itin [data-item="${fid}"]`).first().click();await m.waitForTimeout(400);
console.log(nm,'panel',await m.evaluate(()=>UI.panel+' '+UI.arg+' '+!!document.querySelector('#side [data-act=fdel]')));
await m.click('#side [data-act=fst][data-s=booked]');await m.fill('#side [data-f=note]','ref XYZ');await m.locator('#side [data-act=fsave]').last().click();await m.waitForTimeout(300);
const kept=await m.evaluate(()=>T.items.filter(i=>i.note==='ref XYZ').map(i=>i.id));console.log(nm,'kept',await m.evaluate(()=>JSON.stringify(T.items.filter(i=>i.note==='ref XYZ').map(i=>[i.title,i.status,i.grp,i.alt]))));
await m.evaluate(id=>openEditor(id),kept[0]);await m.waitForTimeout(400);
const del=m.locator('#side [data-act=fdel]');await del.scrollIntoViewIfNeeded();const bb=await del.boundingBox();
const top=await m.evaluate(([x,y])=>{const e=document.elementFromPoint(x,y);return e&&(e.closest('[data-act=fdel]')?'ok':e.outerHTML.slice(0,80))},[bb.x+bb.width/2,bb.y+bb.height/2]);
console.log(nm,'delete reachable',top);await m.screenshot({path:'out/fx_'+nm+'.png'});
const n0=await m.evaluate(()=>T.items.length);await del.click();await m.waitForTimeout(300);console.log(nm,'deleted',n0,'->',await m.evaluate(()=>T.items.length));
console.log(nm,'strip',await m.evaluate(()=>[...document.querySelectorAll('.scd b, .dchipb')].slice(0,4).map(e=>e.textContent.trim()).join(',')));
if(nm==='pc'){await m.evaluate(()=>{UI.open=true;UI.scope='week';UI.panel=null;render()});await m.waitForTimeout(400);
 const w=m.locator('#itin .wb[data-drag]').nth(1);const id2=await w.getAttribute('data-item');const bf=await m.evaluate(id=>{const i=T.items.find(x=>x.id===id);return dayOfItem(i)+' '+i.t},id2);
 const q=await w.boundingBox();await m.mouse.move(q.x+15,q.y+10);await m.mouse.down();for(let k=1;k<=20;k++){await m.mouse.move(q.x+15+k*6,q.y+10+k*3);await m.waitForTimeout(16)}
 const tr=await w.evaluate(e=>e.style.transform);const gl=await m.evaluate(()=>document.querySelector('#gline b')&&document.querySelector('#gline b').textContent);await m.mouse.up();await m.waitForTimeout(300);
 console.log('drag',bf,'->',await m.evaluate(id=>{const i=T.items.find(x=>x.id===id);return dayOfItem(i)+' '+i.t},id2),'| mid',tr,gl)}
await c.close()}
console.log(errs.length?errs.join('\n'):'no errors');await b.close()})();
