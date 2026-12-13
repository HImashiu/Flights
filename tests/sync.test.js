// Two phones editing at once: run with `node tests/sync.test.js`
const fs=require('fs'),vm=require('vm');const root=process.argv[2]||require("path").join(__dirname,"..");
function phone(name){const store={};const ctx={console,Date,Math,JSON,Map,Set,Object,Array,String,Number,isNaN,Intl,setTimeout:()=>0,clearTimeout(){},setInterval(){},
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v},location:{hash:'',pathname:'/'},navigator:{onLine:true},document:{},
  STATIONS:[],FARES:[],ETA:{},ICONS:{},ACT:{},toast(){},render(){},addEventListener(){}};vm.createContext(ctx);
  const src=['core','share'].map(f=>fs.readFileSync(root+'/src/app/'+f+'.js','utf8')).join('\n')+'\n;this.api={get T(){return T},set T(v){T=v},load,change,syncMerge,lean,SYNC};';
  vm.runInContext(src,ctx);ctx.api.load();ctx.api.SYNC.on=true;return ctx.api}
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const wait=ms=>{const e=Date.now()+ms;while(Date.now()<e);};
const A=phone('A'),B=phone('B');
// both start from the same shared trip
A.change(()=>{});const base=JSON.parse(JSON.stringify(A.lean(A.T)));B.syncMerge(base);
const X=A.T.items[0].id,Y=A.T.items[1].id;
let server=JSON.parse(JSON.stringify(base));
const push=p=>{p.syncMerge(server);server=JSON.parse(JSON.stringify(p.lean(p.T)))};
// A edits X and sends; B (who has not pulled yet) edits Y later, then pulls and sends
A.change(()=>{A.T.items.find(i=>i.id===X).title='A edited X'});wait(5);push(A);
wait(5);B.change(()=>{B.T.items.find(i=>i.id===Y).title='B edited Y'});push(B);
A.syncMerge(server);
ok(B.T.items.find(i=>i.id===X).title==='A edited X','B keeps A\'s edit to X');
ok(A.T.items.find(i=>i.id===X).title==='A edited X','A\'s edit to X survives the round trip');
ok(A.T.items.find(i=>i.id===Y).title==='B edited Y','A receives B\'s edit to Y');
// both edit the same item: the later edit wins on both phones
A.change(()=>{A.T.items.find(i=>i.id===X).price=111});wait(5);B.change(()=>{B.T.items.find(i=>i.id===X).price=222});
push(A);push(B);A.syncMerge(server);
ok(A.T.items.find(i=>i.id===X).price===222&&B.T.items.find(i=>i.id===X).price===222,'same item: the later edit wins everywhere');
// settings: A changes nights, B later changes budget; both survive
A.change(()=>{A.T.cities[2].nights=5});push(A);wait(5);B.change(()=>{B.T.budget=123});push(B);A.syncMerge(server);
ok(A.T.cities[2].nights===5&&A.T.budget===123,'A sees its nights change and B\'s budget');
ok(B.T.cities[2].nights===5,'B takes A\'s nights change');
// a merge alone must not mark things as edited here
const before=JSON.stringify(A.T.items.map(i=>i.u));A.change(()=>{});ok(JSON.stringify(A.T.items.map(i=>i.u))===before,'saving with no edit stamps nothing');
// deletion still wins
A.change(()=>{A.T.items=A.T.items.filter(i=>i.id!==Y)});push(A);push(B);
ok(!B.T.items.some(i=>i.id===Y),'a deleted item stays deleted on the other phone');
// stops planned in a route plan's city: their own list, merged one by one like items
A.change(()=>{A.T.rpits=[...(A.T.rpits||[]),{id:'rs1',rp:'R',cn:'Shanghai',title:'The Bund',dOff:0,po:0}]});push(A);
wait(5);B.change(()=>{B.T.rpits=[...(B.T.rpits||[]),{id:'rs2',rp:'R',cn:'Shanghai',title:'Yu Garden',dOff:1,po:0}]});push(B);A.syncMerge(server);
ok(A.T.rpits.length===2&&B.T.rpits.length===2,'two phones planning stops in the same plan city keep both');
A.change(()=>{A.T.rpits.find(s=>s.id==='rs2').dOff=0});wait(5);push(A);push(B);
ok(B.T.rpits.find(s=>s.id==='rs2').dOff===0,'moving a planned stop to another day reaches the other phone');
// putting the plan on the trip: the stops leave rpits and come back as items, on every phone
A.change(()=>{const st=A.T.rpits.filter(s=>s.rp==='R');A.T.rpits=A.T.rpits.filter(s=>s.rp!=='R');st.forEach(s=>A.T.items.push({id:'it_'+s.id,title:s.title,city:A.T.cities[2].id,dOff:0}))});push(A);push(B);
ok(!B.T.rpits.length&&B.T.items.some(i=>i.id==='it_rs1')&&B.T.items.some(i=>i.id==='it_rs2'),'a plan put on the trip: its stops become items on the other phone too');
process.exit(fails?1:0);
