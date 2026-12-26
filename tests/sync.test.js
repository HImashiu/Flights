// Two phones editing at once: run with `node tests/sync.test.js`
const fs=require('fs'),vm=require('vm');const root=process.argv[2]||require("path").join(__dirname,"..");
function phone(name){const store={};const ctx={console,Date,Math,JSON,Map,Set,Object,Array,String,Number,isNaN,Intl,setTimeout:()=>0,clearTimeout(){},setInterval(){},
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v},location:{hash:'',pathname:'/'},navigator:{onLine:true},document:{},
  STATIONS:[],FARES:[],ETA:{},ICONS:{},ACT:{},toast(){},render(){},addEventListener(){}};vm.createContext(ctx);
  const src=['core','share'].map(f=>fs.readFileSync(root+'/src/app/'+f+'.js','utf8')).join('\n')+'\n;this.api={get T(){return T},set T(v){T=v},load,change,syncMerge,lean,leaner,SYNC,newerHere};';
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
// ---- route plans: several people on the same plan, and on different plans, at once
A.change(()=>{A.T.routes={P1:{n:'Plan one',cs:[{n:'Beijing',k:3},{n:'Xi\'an',k:2}]},P2:{n:'Plan two',cs:[{n:'Osaka',k:2}]}}});push(A);push(B);
ok(B.T.routes&&B.T.routes.P1&&B.T.routes.P2,'route plans reach the other phone');
// A changes plan one's nights in Beijing and renames plan two; B, not synced yet, adds a city to plan one and changes Xi'an
wait(5);A.change(()=>{A.T.routes.P1.cs[0].k=4;A.T.routes.P2.n='Kansai'});
wait(5);B.change(()=>{B.T.routes.P1.cs.push({n:'Chengdu',k:2});B.T.routes.P1.cs[1].k=1});
push(A);push(B);push(A);
const r1=A.T.routes.P1,r1b=B.T.routes.P1,nm=r=>r.cs.map(c=>c.n+c.k).join(',');
ok(nm(r1)==='Beijing4,Xi\'an1,Chengdu2'&&nm(r1b)===nm(r1),'same plan, different cities: both people\'s changes are kept ('+nm(r1)+')');
ok(A.T.routes.P2.n==='Kansai'&&B.T.routes.P2.n==='Kansai','a rename on another plan is not undone by the other phone');
// same piece on both: the later change wins everywhere
wait(5);A.change(()=>{A.T.routes.P1.cs[0].k=5});wait(5);B.change(()=>{B.T.routes.P1.cs[0].k=6});push(A);push(B);push(A);
ok(A.T.routes.P1.cs[0].k===6&&B.T.routes.P1.cs[0].k===6,'the same city on both: the later change wins on both phones');
// A takes a city out while B renames the plan: the city stays out, the name changes
wait(5);A.change(()=>{A.T.routes.P1.cs=A.T.routes.P1.cs.filter(c=>c.n!=='Chengdu')});wait(5);B.change(()=>{B.T.routes.P1.n='Silk road'});push(A);push(B);push(A);
ok(!A.T.routes.P1.cs.some(c=>c.n==='Chengdu')&&!B.T.routes.P1.cs.some(c=>c.n==='Chengdu')&&A.T.routes.P1.n==='Silk road','a city taken out stays out while the other renames the plan');
// a plan deleted on one phone does not come back from the other
wait(5);A.change(()=>{const r={...A.T.routes};delete r.P2;A.T.routes=r});push(A);wait(5);B.change(()=>{B.T.routes.P1.cs[0].k=2});push(B);push(A);
ok(!A.T.routes.P2&&!B.T.routes.P2&&A.T.routes.P1.cs[0].k===2,'a deleted plan stays deleted while the other phone keeps editing');
// an older copy overwrote the server: the phone that holds the newer edit sees it must send it again; once sent, nobody is ahead
{let srv=JSON.parse(JSON.stringify(A.lean(A.T)));B.syncMerge(srv);wait(5);A.change(()=>{A.T.items.find(i=>i.id===X).title='A, after B'});
  const stale=JSON.parse(JSON.stringify(B.lean(B.T)));A.syncMerge(stale);
  ok(A.newerHere(stale)&&A.T.items.find(i=>i.id===X).title==='A, after B','a phone sees when the server lost its newer edit, and keeps it');
  srv=JSON.parse(JSON.stringify(A.lean(A.T)));B.syncMerge(srv);
  ok(!A.newerHere(srv)&&!B.newerHere(srv)&&B.T.items.find(i=>i.id===X).title==='A, after B','after sending, the edit is on both phones and neither is ahead');}
// places skipped on two phones: each skip stays, and taking one back later wins over the older skip
{let srv=JSON.parse(JSON.stringify(A.lean(A.T)));B.syncMerge(srv);
  A.change(()=>{A.T.skip={...(A.T.skip||{}),'p-one':Date.now()}});wait(3);B.change(()=>{B.T.skip={...(B.T.skip||{}),'p-two':Date.now()}});
  srv=JSON.parse(JSON.stringify(A.lean(A.T)));B.syncMerge(srv);srv=JSON.parse(JSON.stringify(B.lean(B.T)));A.syncMerge(srv);
  ok(A.T.skip['p-one']>0&&A.T.skip['p-two']>0&&B.T.skip['p-one']>0,'two people skipping different places keep both skips');
  wait(3);B.change(()=>{B.T.skip['p-one']=-Date.now()});ok(B.newerHere(srv),'taking a skip back is an edit the server lacks');
  srv=JSON.parse(JSON.stringify(B.lean(B.T)));A.syncMerge(srv);ok(A.T.skip['p-one']<0&&A.T.skip['p-two']>0,'the later take-back wins over the older skip');}
// shared expenses: comments from two phones at once, a delete, a bring back, and the way Split works
{const sync=()=>{A.syncMerge(server);B.syncMerge(server);server=JSON.parse(JSON.stringify(A.lean(A.T)));B.syncMerge(server)},E=(p,id)=>(p.T.exp||[]).find(e=>e.id===id);server=JSON.parse(JSON.stringify(A.lean(A.T)));sync();
  A.change(()=>{A.T.exp=[{id:'e1',k:'exp',ti:'Ramen',v:4500,cur:'JPY',r:26,pay:{A:4500},mode:'eq',w:{A:1,B:1},rc:['data:image/webp;base64,AAAA'],by:'A',at:1}]});push(A);push(B);
  ok(E(B,'e1')&&E(B,'e1').v===4500&&E(B,'e1').rc.length===1,'an expense and its receipt reach the other phone');
  wait(3);A.change(()=>{(E(A,'e1').cm=E(A,'e1').cm||[]).push({by:'A',at:10,x:'from A'})});wait(3);B.change(()=>{(E(B,'e1').cm=E(B,'e1').cm||[]).push({by:'B',at:11,x:'from B'});E(B,'e1').v=4800});push(A);push(B);push(A);
  ok([A,B].every(p=>E(p,'e1').cm.map(c=>c.x).join()==='from A,from B'&&E(p,'e1').v===4800),'two people commenting at once: both comments stay, and the later amount');
  A.change(()=>{A.T.exp.push({id:'a1',k:'exp',ti:'Taxi',v:900,by:'A',at:2})});wait(3);B.change(()=>{B.T.exp.push({id:'b1',k:'pay',from:'B',to:'A',v:1000,by:'B',at:3})});push(A);push(B);push(A);
  ok([A,B].every(p=>p.T.exp.map(e=>e.id).sort().join()==='a1,b1,e1'),'an expense on one phone and a payment on the other: both are kept');
  wait(3);A.change(()=>{E(A,'a1').del={by:'A',at:20}});push(A);push(B);ok(E(B,'a1').del,'a deleted expense is deleted for everyone, and can still be found');
  wait(3);B.change(()=>{delete E(B,'a1').del});push(B);push(A);ok(!E(A,'a1').del&&!E(B,'a1').del,'one brought back is back for everyone');
  A.change(()=>{A.T.split={apart:1}});push(A);push(B);ok(B.T.split&&B.T.split.apart===1,'how Split works is the same for everyone');
  {const old=JSON.parse(JSON.stringify(A.lean(A.T)));delete old.exp;delete old.split;wait(3);A.change(()=>{E(A,'e1').v=5000});B.syncMerge(old);A.syncMerge(old);
    ok(A.T.exp.length===3&&B.T.exp.length===3&&A.newerHere(old)&&B.newerHere(old)&&B.T.split.apart===1,'a phone on an old version that sends the trip without its expenses wipes nothing, and they are sent again');server=JSON.parse(JSON.stringify(A.lean(A.T)));push(B);push(A);ok(E(B,'e1').v===5000&&server.exp.length===3,'and they are back on the server');}
  ok(!JSON.stringify(A.leaner(A.T)).includes('data:image')&&JSON.stringify(A.lean(A.T)).includes('data:image')&&E(A,'e1').rc.length===1,'a share link carries no receipts, and the trip keeps them');}
process.exit(fails?1:0);
