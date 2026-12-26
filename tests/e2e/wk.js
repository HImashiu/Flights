const {chromium,devices}=require('./pw.js');(async()=>{const b=await chromium.launch();const errs=[];
for(const [n,o] of [['pc',{viewport:{width:1440,height:900}}],['ph',devices['Pixel 7']]]){const c=await b.newContext(o);const m=await c.newPage();m.on('pageerror',e=>errs.push(e.message));
const img='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="800" height="500" fill="#c96"/></svg>');
await m.route('https://en.wikipedia.org/w/api.php**',r=>{const u=new URL(r.request().url());const P=Object.fromEntries(u.searchParams);let j={};
  if(P.generator==='search'||P.titles&&!P.generator)j={query:{pages:{'1':{pageid:1,title:'Temple of Heaven',extract:'A complex of imperial religious buildings (天坛) where emperors prayed for good harvests.',thumbnail:{source:img}}}}};
  else if(P.pageids)j={query:{pages:{[P.pageids]:{pageid:+P.pageids,extract:'Zz Gate A is the southern gate of the palace, built in 1420.',thumbnail:{source:img}}}}};
  else j={query:{pages:[]}};r.fulfill({contentType:'application/json',body:JSON.stringify(j)})});
// the example trip, not the shared one: this script needs its Forbidden City
await m.route(/supabase\.co/,r=>r.abort());await m.goto('http://localhost:8765/');await m.waitForTimeout(2500);if(n==='ph'){await m.getByText('Map',{exact:true}).last().click();await m.waitForTimeout(2000)}
await m.evaluate(()=>{const i=T.items.find(i=>i.title.includes('Forbidden'));delete i.wiki;i.photos=[];openEditor(i.id)});await m.waitForTimeout(1500);
console.log(n,'place',await m.evaluate(()=>[($('#ecard .pvtip')||{}).textContent,document.querySelectorAll('#ecard .pvgal img').length,($('#ecard .pvwhy')||{}).textContent,!!$('#ecard .pvbtns a')]));await m.screenshot({path:'gd/wk1'+n+'.png'});
await m.evaluate(()=>{$('#ecard').classList.add('hide');UI.edit=null;NEAR.cache['t']=[{id:123,t:'Zz Gate A',d:'gate',lat:39.9125,lon:116.3912,th:''}];const p=wxy(116.3912,39.9135);MAP.z=16.5;MAP.cx=p[0];MAP.cy=p[1];drawMap()});await m.waitForTimeout(800);
const bb=await m.evaluate(()=>{const r=document.querySelector('#ov [data-wp]').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]});
if(n==='ph')await m.touchscreen.tap(bb[0],bb[1]);else await m.mouse.click(bb[0],bb[1]);await m.waitForTimeout(1200);
console.log(n,'near',await m.evaluate(()=>[(()=>{const p=document.querySelector('#ov .wpin.on'),c=$('#ccard');return p?Math.round(p.getBoundingClientRect().bottom)+'<'+Math.round(c.getBoundingClientRect().top):'nopin'})(),!!$('#ccard .wpbig'),($('#ccard .wpx')||{}).textContent,$('#ccard').className]));await m.screenshot({path:'gd/wk2'+n+'.png'});await c.close()}
console.log(errs.length?errs:'no errors');await b.close()})();
