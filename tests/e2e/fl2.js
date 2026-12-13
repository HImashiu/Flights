const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
for(const [nm,opt] of [['ph',{...devices['Pixel 7']}],['pc',{viewport:{width:1440,height:900}}]]){
const c=await b.newContext(opt);const m=await c.newPage();m.on('pageerror',e=>errs.push(nm+': '+e.message));
await m.route(/wikipedia|wikimedia/,r=>r.abort());await m.goto('http://localhost:8765/');await m.waitForTimeout(2500);
await m.evaluate(()=>openPanel('flight'));await m.waitForTimeout(400);
const fill=async(sel,v)=>{await m.fill(sel,v);await m.waitForTimeout(150)};
await fill('[data-f="p0ap"]','BOG');await m.evaluate(()=>render());
await fill('[data-f="p1ap"]','PEK');await m.evaluate(()=>render());
await m.click('[data-act="fptadd"]');await m.waitForTimeout(200);
await fill('[data-f="p1ap"]','CDG');await m.evaluate(()=>render());
await fill('[data-f="p0dep"]','07:10');await fill('[data-f="p1arr"]','23:55');await fill('[data-f="p1dep"]','13:30');await fill('[data-f="p2arr"]','06:20');await fill('[data-f="p0fno"]','AF 475 · Air France');await fill('[data-f="price"]','4.2M');
await m.evaluate(()=>render());await m.waitForTimeout(300);
console.log(nm,await m.evaluate(()=>[...document.querySelectorAll('.frl,.frf small,.frb span,.frt2 sup')].map(e=>e.textContent.trim()).filter(Boolean).join(' | ')));
await m.screenshot({path:'out/fl_'+nm+'.png'});
const n0=await m.evaluate(()=>T.items.length);await m.click('[data-act="fsave"]');await m.waitForTimeout(400);
console.log(nm,'added',await m.evaluate(n0=>T.items.slice(n0).map(i=>[i.title,dayOfItem(i),i.t,i.dur,Math.round(i.price),i.sub,i.grp||'',i.alt||''].join('/')),n0));
// edit route
const id=await m.evaluate(n0=>T.items[n0].id,n0);await m.evaluate(id=>fEditOpen(id),id);await m.waitForTimeout(300);
console.log(nm,'edit pts',await m.evaluate(()=>UI.form.pts.map(p=>p.ap+'@'+p.dep+'/'+p.arr).join(' ')));
await m.click('[data-act="fptadd"]');await fill('[data-f="p2ap"]','ICN');await m.evaluate(()=>render());await m.click('[data-act="fsave"]');await m.waitForTimeout(300);
console.log(nm,'after edit',await m.evaluate(n0=>T.items.slice(n0).map(i=>i.from+'>'+i.to).join(' '),n0));
await c.close()}
console.log(errs.length?errs:'no errors');await b.close()})();
