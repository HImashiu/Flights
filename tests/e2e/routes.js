// Explore: the Routes page of a country lists every route between its cities; a route opens on the map
const {chromium,devices}=require('playwright');const TRIP=require('./trip.js');
(async()=>{const b=await chromium.launch();const errs=[];
for(const ph of [false,true]){const c=await b.newContext(ph?{...devices['Pixel 7']}:{viewport:{width:1280,height:800}});const m=await c.newPage();m.on('pageerror',e=>errs.push(e.message));
await m.route(/wikipedia|wikimedia|supabase|jsdelivr|er-api/,r=>r.abort());await m.goto('http://localhost:8765/');await m.waitForTimeout(1500);
await m.evaluate(t=>{Object.assign(T,JSON.parse(JSON.stringify(t)));save()},TRIP);await m.reload();await m.waitForTimeout(2000);const tag=ph?'phone':'pc';
await m.evaluate(()=>{UI.tab='explore';UI.view='map';UI.ex=1;UI.xc='China';render();renderExplore()});
await m.waitForTimeout(1500);
console.log(tag,'chips',await m.evaluate(()=>[...document.querySelectorAll('.gchips .all')].map(x=>x.textContent.trim())));
await m.evaluate(()=>{UI.xcm=1;renderExplore()});await m.waitForTimeout(300);
await m.click('.gchips [data-k="@routes"]');await m.waitForTimeout(1200);
console.log(tag,'page',await m.evaluate(()=>[document.querySelector('#xview h2:not(:first-child), #xview .gct h2')?.textContent,document.querySelectorAll('#xview .grt').length,[...document.querySelectorAll('#xview .grt b')].map(x=>x.textContent).join(' | ')]));
await m.screenshot({path:`out/rt_${tag}.png`});
await m.click('#xview .grt >> nth=0');await m.waitForTimeout(1200);await m.screenshot({path:`out/rt_${tag}_open.png`});
await m.evaluate(()=>{UI.xc='Japan';UI.xg='@routes';renderExplore();gFit()});await m.waitForTimeout(800);
console.log(tag,'japan',await m.evaluate(()=>document.querySelectorAll('#xview .grt').length))}
console.log(errs.length?errs:'no errors');await b.close()})();
