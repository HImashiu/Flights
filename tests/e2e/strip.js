// the line of the trip: on the phone's day and trip, along the bottom of the desktop; its marker is dragged from day to day,
// and holding a city's tower and pulling it sideways changes the order of the cities
const {chromium,devices}=require('./pw.js');(async()=>{const b=await chromium.launch();const errs=[];
const phone=async()=>{const m=await b.newPage({...devices['Pixel 7']});m.on('pageerror',e=>errs.push(e.message));await m.goto('http://localhost:8765/');await m.waitForTimeout(2500);
  await m.evaluate(()=>{document.querySelector('[data-tab=plan]').click()});await m.waitForTimeout(600);
  await m.evaluate(()=>{UI.scope='day';UI.day=8;render()});await m.waitForTimeout(600);
  let k=await m.locator('#itin .strk').first().boundingBox();await m.screenshot({path:'shots/s_ph.png',clip:{x:0,y:k.y-6,width:412,height:k.height+12}});
  await m.evaluate(()=>{UI.scope='trip';render()});await m.waitForTimeout(600);k=await m.locator('.rstrip').boundingBox();await m.screenshot({path:'shots/s_ph2.png',clip:{x:0,y:k.y,width:412,height:k.height}})};
const desk=async()=>{const d=await b.newPage({viewport:{width:1440,height:900}});d.on('pageerror',e=>errs.push(e.message));await d.goto('http://localhost:8765/');await d.waitForTimeout(2500);
  await d.evaluate(()=>{UI.open=true;UI.scope='day';UI.day=4;render()});await d.waitForTimeout(600);let k=await d.locator('#line').boundingBox();
  await d.screenshot({path:'shots/s_pc.png',clip:{x:k.x,y:k.y-6,width:k.width,height:k.height+6}});
  const m=await d.locator('#line .lnm').boundingBox(),w=(await d.locator('#line .strk').boundingBox()).width/await d.evaluate(()=>tripDays());
  await d.mouse.move(m.x+m.width/2,m.y+m.height/2);await d.mouse.down();for(let i=1;i<=6;i++)await d.mouse.move(m.x+m.width/2+w*i/2,m.y+m.height/2);await d.mouse.up();await d.waitForTimeout(400);
  console.log('marker dragged from day 4 to',await d.evaluate(()=>UI.day),'and nothing else opened',await d.evaluate(()=>!document.querySelector('.scrim')));
  await d.evaluate(()=>{UI.scope='trip';render()});await d.waitForTimeout(700);const o0=await d.evaluate(()=>T.cities.map(c=>c.name).join(' > '));
  const L=await d.evaluate(()=>T.cities.filter(c=>!c.travel&&!c.open).slice(0,3).map(c=>c.id)),B=async id=>d.locator(`.skt[data-city-row="${id}"] .skp`).boundingBox(),a=await B(L[0]),z=await B(L[1]);
  await d.mouse.move(a.x+a.width/2,a.y+a.height/2);await d.mouse.down();await d.waitForTimeout(450);for(let i=1;i<=12;i++){await d.mouse.move(a.x+a.width/2+(z.x+z.width-a.x)*i/12,a.y+a.height/2);await d.waitForTimeout(15)}await d.mouse.up();await d.waitForTimeout(500);
  const o1=await d.evaluate(()=>T.cities.map(c=>c.name).join(' > '));if(o1===o0)errs.push('the tower did not move');console.log('order',o0,'\n   ->',o1);await d.keyboard.press('Control+z');await d.waitForTimeout(300);console.log('undo gives the first order back',await d.evaluate(()=>T.cities.map(c=>c.name).join(' > '))===o0)};
await Promise.all([phone(),desk()]);console.log(errs.length?errs:'no errors');await b.close()})();
