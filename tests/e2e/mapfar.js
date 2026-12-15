// far zoom: no tag on another tag or a photo, lines without long curves, a dot where the way home starts
const {chromium,devices}=require('playwright');const TRIP=require('./trip.js');
const PH=[['Zhangjiajie National Forest Park',29.3499,110.4352],['Temple of Heaven',39.8822,116.4066],['Great Wall of China',40.4314,116.5644],['Mount Fuji',35.3608,138.7275],['Shibuya Crossing',35.6595,139.7006],['Osaka Aquarium Kaiyukan',34.6545,135.4289],['Forbidden City',39.9158,116.3908],['Oriental Pearl Tower',31.2417,121.4947],['Wulong Karst',29.3,108],['Panda Base',30.73861,104.14194],['Tokyo Tower',35.65861,139.74556]];
(async()=>{const b=await chromium.launch();const errs=[];
for(const ph of [false,true]){const c=await b.newContext(ph?{...devices['Pixel 7']}:{viewport:{width:1280,height:800}});const m=await c.newPage();m.on('pageerror',e=>errs.push(e.message));
await m.route(/wikipedia|wikimedia|supabase|jsdelivr|er-api/,r=>r.abort());await m.goto('http://localhost:8765/');await m.waitForTimeout(1500);
await m.evaluate(([t,P])=>{Object.assign(T,JSON.parse(JSON.stringify(t)));P.forEach(([n,la,lo],k)=>T.items.push({id:'ph'+k,kind:'place',title:n,lat:la,lon:lo,city:null,photos:['icon-192.png'],votes:[],comments:[]}));save()},[TRIP,PH]);await m.reload();await m.waitForTimeout(2000);
const tag=ph?'phone':'pc';
for(const z of [3.2,3.8,4.6]){await m.evaluate(z=>{UI.panel=null;UI.open=false;UI.tab='map';render();const a=wxy(118,33);MAP.z=z;MAP.cx=a[0];MAP.cy=a[1];drawMap()},z);await m.waitForTimeout(700);
 const r=await m.evaluate(()=>{const R=[...document.querySelectorAll('#ov .ctag,#ov .btag,#ov .phm,#ov .gipill,#ov .stn')].filter(e=>getComputedStyle(e).opacity>0.1).map(e=>{const b=e.getBoundingClientRect();return [e.className.split(' ')[0]+':'+e.textContent.trim().slice(0,22),b.left,b.top,b.right,b.bottom]});
  const o=[];for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i],b=R[j];if(a[0].startsWith('stn')&&b[0].startsWith('stn'))continue;const w=Math.min(a[3],b[3])-Math.max(a[1],b[1]),h=Math.min(a[4],b[4])-Math.max(a[2],b[2]);if(w>3&&h>3)o.push(a[0]+' X '+b[0])}return o});
 console.log(tag,'z',z,'overlaps',r.length,JSON.stringify(r.slice(0,8)));await m.screenshot({path:`out/mf_${tag}_${z}.png`})}}
console.log(errs.length?errs:'no errors');await b.close()})();
