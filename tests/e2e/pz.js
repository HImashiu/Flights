const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];const c=await b.newContext({...devices['Pixel 7']});const m=await c.newPage();m.on('pageerror',e=>errs.push(e.message));
await m.route(/wikipedia|wikimedia/,r=>r.abort());await m.goto('http://localhost:8765/');await m.waitForTimeout(2500);
await m.evaluate(()=>{T.cities.splice(2,0,{id:'open-x',name:'Open days',open:true,color:'#D1D5DB',nights:3,travel:true,country:'',lat:null,lon:null});UI.scope='week';UI.win=[1,7];UI.day=1;render()});await m.waitForTimeout(500);
const info=()=>m.evaluate(()=>{const b=$('#ibody');const w=b.querySelector('.wb');const e=b.querySelector('.wempty');return {hz:UI.hz||1,sl:Math.round(b.scrollLeft),ax:b.querySelector('.axis').style.width,wb:w&&w.style.width,emptyX:e&&Math.round(e.getBoundingClientRect().left)}});
console.log('before',JSON.stringify(await info()));
const bb=await m.locator('#ibody').boundingBox();const cx=bb.x+bb.width/2,cy=bb.y+bb.height/2;const cdp=await c.newCDPSession(m);
const tp=(d)=>[{x:cx-d,y:cy,id:1},{x:cx+d,y:cy,id:2}];
await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:tp(40)});
for(let k=1;k<=15;k++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:tp(40+k*6)});await m.waitForTimeout(16)}
console.log('mid',JSON.stringify(await info()));
await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await m.waitForTimeout(300);
console.log('after',JSON.stringify(await info()));
// horizontal scroll: empty buttons should stay at same screen x
const x0=(await info()).emptyX;await m.evaluate(()=>{$('#ibody').scrollLeft+=300});await m.waitForTimeout(50);const x1=(await info()).emptyX;console.log('empty x while scrolling',x0,x1);
await m.screenshot({path:'out/pz.png'});
console.log(errs.length?errs.join('\n'):'no errors');await b.close()})();
