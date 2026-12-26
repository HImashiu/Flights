const {chromium,devices}=require('./pw.js');(async()=>{const b=await chromium.launch();const errs=[];const c=await b.newContext({...devices['Pixel 7']});const m=await c.newPage();m.on('pageerror',e=>errs.push(e.message));
await m.route(/wikipedia|wikimedia/,r=>r.abort());await m.goto('http://localhost:8765/');await m.waitForTimeout(2000);
// the user's trip: travel day, Beijing 2 nights, open days, and the two split legs
await m.evaluate(()=>{T.cities=[{id:'out',lat:4.7,lon:-74.1,name:'Bogotá → Paris → Beijing',color:'#2563EB',fixed:true,nights:1,travel:true,country:''},{id:'ws87p6n',name:'Beijing',country:'China',lat:39.9,lon:116.4,nights:2,color:'#0E92B4'},{id:'open-x',name:'Open days',open:true,color:'#D1D5DB',nights:12,travel:true,country:'',lat:null,lon:null},{id:'home',lat:4.7,lon:-74.1,name:'Fly home',color:'#2563EB',fixed:true,nights:0,travel:true,country:''}];
 T.items=T.items.filter(i=>i.kind!=='flight'&&i.kind!=='train').map(i=>Object.assign(i,{dOff:null}));T.choice={};
 T.items.push({t:'13:35',at:1797099415057,by:'B',id:'zofag4d',to:'CDG',cur:'COP',dur:620,per:'each',sub:'AV 54',who:null,city:'out',dOff:0,from:'BOG',kind:'flight',price:1140000,title:'Bogota → Paris',votes:[],status:'chosen',comments:[],photos:[]},
  {t:'12:30',at:1797099415058,by:'B',id:'dxe9jim',to:'PEK',cur:'COP',dur:605,per:'each',sub:'CA 876',who:null,city:'ws87p6n',dOff:0,from:'CDG',kind:'flight',price:1140000,title:'Paris → Beijing',votes:[],status:'chosen',comments:[],photos:[]});save()});
await m.reload();await m.waitForTimeout(2500);
const show=()=>m.evaluate(()=>JSON.stringify(T.items.filter(i=>i.kind==='flight').map(i=>({id:i.id,title:i.title,from:i.from,to:i.to,t:i.t,dur:i.dur,price:i.price,sub:i.sub,stops:i.stops,day:dayOfItem(i)}))));
console.log('merged',await show());
await m.click('#mtabs [data-tab=sheet]');await m.waitForTimeout(500);
console.log('sheet',await m.evaluate(()=>[...document.querySelectorAll('.shd .lkdh')].map(p=>p.innerText.replace(/\s+/g,' ').trim()).join(' | ')),await m.evaluate(()=>document.querySelector('.shn').innerText.replace(/\s+/g,' ')));
// the bars of the days and what has no day add up to the total
console.log('days add up',await m.evaluate(()=>{const C=dayCosts();return Math.abs(C.D.reduce((a,o)=>a+(o?o.all:0),0)+C.loose-C.te.total)<1&&Math.abs(C.loose)<1}));
await m.screenshot({path:'out/fs_sheet.png'});
await m.click('#mtabs [data-tab=plan]');await m.waitForTimeout(300);await m.evaluate(()=>{UI.scope='day';UI.day=1;render()});await m.waitForTimeout(400);
console.log('day',await m.evaluate(()=>(document.querySelector('.tklist')||{}).textContent.replace(/\s+/g,' ')));await m.screenshot({path:'out/fs_day.png'});
await m.evaluate(()=>{UI.scope='week';UI.win=[1,5];render()});await m.waitForTimeout(400);console.log('week blocks',await m.evaluate(()=>document.querySelectorAll('#itin .wb[data-item]').length),'ticks',await m.evaluate(()=>document.querySelectorAll('.wstop').length));await m.screenshot({path:'out/fs_week.png'});
// edit: open the merged flight, add ICN stop
await m.evaluate(()=>fEditOpen(T.items.find(i=>i.kind==='flight').id));await m.waitForTimeout(300);
console.log('edit pts',await m.evaluate(()=>JSON.stringify(UI.form.pts)),'price',await m.inputValue('[data-f="price"]'));
await m.click('[data-act="fptadd"]');await m.waitForTimeout(200);const n=await m.evaluate(()=>UI.form.pts.length);await m.fill(`[data-f="p${n-2}ap"]`,'ICN');await m.evaluate(()=>render());
await m.locator('[data-act="fsave"]').last().click();await m.waitForTimeout(300);console.log('after edit',await show());
// new flight via the form: one item
await m.evaluate(()=>openPanel('flight'));await m.waitForTimeout(300);for(const [k,v] of [['p0ap','NRT'],['p1ap','BOG']]){await m.fill(`[data-f="${k}"]`,v);await m.evaluate(()=>render())}
await m.click('[data-act="fptadd"]');await m.fill('[data-f="p1ap"]','LAX');await m.evaluate(()=>render());await m.fill('[data-f="price"]','5M');await m.locator('[data-act="fsave"]').last().click();await m.waitForTimeout(300);
console.log('new',await m.evaluate(()=>JSON.stringify(T.items.filter(i=>i.kind==='flight').slice(-1).map(i=>[i.title,i.price,i.stops&&i.stops.map(x=>x.ap)]))),'count',await m.evaluate(()=>T.items.filter(i=>i.kind==='flight').length));
console.log(errs.length?errs.join('\n'):'no errors');await b.close()})();
