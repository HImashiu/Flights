// The sums of the Split tab (money.js), with made-up people: `node tests/split.test.js`
const fs=require('fs'),vm=require('vm'),path=require('path');const root=process.argv[2]||path.join(__dirname,'..');
const store={};const ctx={console,Date,Math,JSON,Map,Set,Object,Array,String,Number,isNaN,Intl,setTimeout:()=>0,clearTimeout(){},setInterval(){},
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v},location:{hash:'',pathname:'/',hostname:'localhost',search:''},navigator:{onLine:true},document:{},
  STATIONS:[],FARES:[],ETA:{},ICONS:{},ACT:{},toast(){},render(){},addEventListener(){},DATAV:'t',fetch:()=>new Promise(()=>{})};vm.createContext(ctx);
vm.runInContext(['core','money'].map(f=>fs.readFileSync(root+'/src/app/'+f+'.js','utf8')).join('\n')+'\n;this.api={setT(v){T=v},xpShare,xpParts,xpCheck,xpNet,xpNetCur,xpMoves,xpPairs,xpRepeats,xpAll,xpCalc,xpParse,xpCat,xpImport,xpImported,xpExport,xpReceipt,xpSum,xpDec};',ctx);
const A=ctx.api;let fails=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' · '+JSON.stringify(x)));if(!c)fails++};
const P=['a','l','m'],near=(x,y,t=.001)=>Math.abs(x-y)<=t,J=x=>JSON.stringify(x);
const E=(o)=>({id:'e'+Math.random(),k:'exp',ti:'x',v:300,cur:'COP',pay:{a:o.v||300},mode:'eq',w:{a:1,l:1,m:1},...o});
// sharing out
let p=A.xpShare(100,{a:1,l:1,m:1},'COP');ok(A.xpSum(p)===100&&Object.values(p).every(v=>v===33||v===34),'100 pesos in three: 33 or 34, and it adds up',p);
p=A.xpShare(10,{a:1,l:1,m:1},'CNY');ok(near(A.xpSum(p),10,1e-9)&&Object.values(p).every(v=>v===3.33||v===3.34),'10 yuan in three, to the cent',p);
ok(new Set([0,1,2].map(s=>Object.entries(A.xpShare(100,{a:1,l:1,m:1},'COP',s)).find(x=>x[1]===34)[0])).size===3,'the odd peso goes round');
{let bad=0;for(let i=0;i<4000;i++){const c=['COP','JPY','CNY','USD'][i%4],d=10**A.xpDec(c),v=Math.round(Math.random()*1e6)/d,w={a:Math.random()*9,l:Math.random()*3,m:i%3?Math.random():0,z:i%5};const s=A.xpSum(A.xpShare(v,w,c,i));if(!near(s,v,1e-6))bad++}ok(!bad,'4,000 random splits add up to the last cent',bad)}
// every way to split
ok(J(A.xpParts(E({w:{a:1,l:1}}),P))===J({a:150,l:150}),'equal, only two of them');
ok(J(A.xpParts(E({mode:'ex',w:{a:100,l:200}}),P))===J({a:100,l:200}),'exact amounts');
ok(J(A.xpParts(E({mode:'pc',w:{a:50,l:25,m:25}}),P))===J({a:150,l:75,m:75}),'percent');
ok(J(A.xpParts(E({mode:'sh',w:{a:2,l:1}}),P))===J({a:200,l:100}),'shares, 2 to 1');
ok(J(A.xpParts(E({mode:'adj',w:{a:0,l:60,m:0}}),P))===J({a:80,l:140,m:80}),'equal, with 60 more for one');
p=A.xpParts(E({v:330,mode:'it',li:[{n:'ramen',v:200,w:['a']},{n:'gyoza',v:100,w:['a','l']}],xt:{tax:30}}),P);ok(p.a===275&&p.l===55&&!p.m,'line by line: the tax follows what each one ordered',p);
p=A.xpParts(E({v:280,mode:'it',li:[{n:'x',v:300,w:['a','l','m']}],xt:{off:20}}),P);ok(near(A.xpSum(p),280),'a discount comes off everyone',p);
ok(A.xpCheck(E({mode:'pc',w:{a:50,l:40}}),P).left===10,'percent: says 10 % is left');ok(A.xpCheck(E({mode:'ex',w:{a:100,l:150}}),P).left===50,'amounts: says 50 is left');
ok(A.xpCheck(E({pay:{a:100}}),P).bad==='pay','who paid has to add up too');ok(A.xpCheck(E({}),P).bad==='','a good one is good');
// balances
let L=[E({v:300,pay:{a:300}}),E({v:90,pay:{l:90},w:{l:1,m:1}})],N=A.xpNet(L,P);
ok(N.a.v===200&&N.l.v===-55&&N.m.v===-145,'who is owed and who owes',N);ok(near(N.a.v+N.l.v+N.m.v,0),'the balances cancel out');
let M=A.xpMoves(N);ok(M.length===2&&M.every(m=>m.to==='a')&&M[0].from==='m'&&M[0].v===145,'simplified: two payments, both to who paid',M);
let Q=A.xpPairs(L,P);ok(Q.length===3&&Q.find(x=>x.from==='m'&&x.to==='l').v===45,'not simplified: each pair on its own',Q);
L.push({id:'p1',k:'pay',from:'m',to:'a',v:145,cur:'COP'});N=A.xpNet(L,P);ok(near(N.m.v,0)&&N.a.v===55,'a payment settles it',N);
N=A.xpNet([E({v:300,pay:{a:200,l:100}})],P);ok(N.a.v===100&&N.l.v===0&&N.m.v===-100,'two people paid');
N=A.xpNet([E({v:300}),E({v:300,rf:1})],P);ok(P.every(k=>near(N[k].v,0)),'a refund undoes it');
N=A.xpNet([E({v:300}),E({v:300,del:{by:'a',at:1}})],P);ok(N.a.v===200,'a deleted one does not count');
N=A.xpNet([E({v:100,cur:'CNY',r:500,pay:{a:100},w:{a:1,l:1}})],P);ok(N.a.v===25000,'the rate of the day it was paid counts, not today’s',N.a);
N=A.xpNetCur([E({v:100,cur:'CNY',r:500,pay:{a:100},w:{a:1,l:1}}),E({v:900,cur:'JPY',pay:{l:900},w:{a:1,l:1}})],P);ok(N.CNY.a.v===50&&N.JPY.a.v===-450,'each currency on its own');
N=A.xpNet([{id:'1',k:'pay',from:'a',to:'pot',v:300,cur:'COP'},{id:'2',k:'pay',from:'l',to:'pot',v:300,cur:'COP'},E({v:400,pay:{pot:400},w:{a:1,l:1}})],P);ok(N.pot.v===-200&&N.a.v===100&&N.l.v===100,'the shared pot holds what is left and owes it back',N);
{let bad=0;for(let i=0;i<300;i++){const X=[];for(let k=0;k<12;k++){const who=P[k%3],v=1000+Math.floor(Math.random()*90000);X.push(E({id:'r'+i+k,v,pay:{[who]:v},w:{a:k%2,l:1,m:(k+1)%2}}))}const n=A.xpNet(X,P);for(const m of A.xpMoves(n)){n[m.from].v+=m.v;n[m.to].v-=m.v}if(Object.values(n).some(x=>Math.abs(x.v)>2)||A.xpMoves(A.xpNet(X,P)).length>2)bad++}ok(!bad,'300 made-up trips: at most two payments leave three people even',bad)}
// repeats, the plan and old payments
ok(J(A.xpRepeats({on:'2027-01-31',rep:{e:'m'}},'2027-04-30'))===J(['2027-02-28','2027-03-31','2027-04-30']),'each month, on its last day when it is short');
ok(J(A.xpRepeats({on:'2027-06-01',rep:{e:'f'}},'2027-07-01'))===J(['2027-06-15','2027-06-29']),'every two weeks');
ok(A.xpRepeats({on:'2027-06-01',rep:{e:'d',until:'2027-06-04'}},'2027-07-01').length===3,'each day until it ends');
const T={v:2,start:'2027-06-14',people:[{id:'a',name:'Ana'},{id:'l',name:'Luis'},{id:'m',name:'Mía Rey'}],cities:[],choice:{},rates:{COP:1,CNY:500,JPY:25,USD:4000,EUR:4500},fxManual:{CNY:1,JPY:1},
  items:[{id:'i1',title:'Hotel',kind:'stay',price:600,cur:'COP',per:'total',paidBy:'l',status:'paid'},{id:'i2',title:'Museum',kind:'place',price:100,cur:'COP',per:'each',paidBy:'a'}],payments:[{from:'m',to:'l',v:50,at:1}],
  exp:[E({id:'w',on:'2027-06-14',rep:{e:'w'}}),E({id:'w@2027-06-21',on:'2027-06-21',del:{by:'a',at:1},rof:'w'}),E({id:'q',item:'i2',v:300})]};
A.setT(T);const X=A.xpAll(T,'2027-06-30');ok(X.filter(e=>e.rof==='w').map(e=>e.on).join()==='2027-06-28','a repeat deleted on one date stays out on that date',X.map(e=>e.id));
ok(X.find(e=>e.id==='it:i1').v===600&&!X.some(e=>e.id==='it:i2'),'what the plan says is paid counts once');ok(X.some(e=>e.k==='pay'&&e.from==='m'),'payments marked before still count');
// one line
const o={people:T.people,me:'a',today:'2027-06-16',start:'2027-06-14',curOn:d=>d<'2027-06-20'?'JPY':'CNY'},R=s=>A.xpParse(s,o);
let r=R('Ramen 4500 yen paid by Luis split with Ana');ok(r.ti==='Ramen'&&r.v===4500&&r.cur==='JPY'&&r.pay==='l'&&J([...r.w].sort())===J(['a','l'])&&r.cat==='food','"Ramen 4500 yen paid by Luis split with Ana"',r);
r=R('taxi al hotel 35 yuan pagó mia ayer entre todos');ok(r.v===35&&r.cur==='CNY'&&r.pay==='m'&&r.on==='2027-06-15'&&r.w.length===3,'"taxi al hotel 35 yuan pagó mia ayer entre todos"',r);
r=R('Beers 3x650 con luis');ok(r.v===1950&&r.cur==='JPY'&&r.w.length===2&&r.cat==='drink','"Beers 3x650 con luis": does the sum, in the money of that day’s city',r);
r=R('Cena 45 mil pesos');ok(r.v===45000&&r.cur==='COP'&&r.ti==='Cena','"Cena 45 mil pesos"',r);
r=R('Luis paid 120 cny museum tickets 22 jun for me');ok(r.pay==='l'&&r.on==='2027-06-22'&&J(r.w)===J(['a'])&&r.cat==='place'&&r.v===120,'"Luis paid 120 cny museum tickets 22 jun for me"',r);
r=R('Room 204 hotel ¥18,000');ok(r.v===18000&&r.cur==='JPY'&&r.ti==='Room 204 hotel','"Room 204 hotel ¥18,000": ¥ is yen in Japan',r);
r=R('Hotpot ¥240 day 9');ok(r.cur==='CNY'&&r.on==='2027-06-22','"Hotpot ¥240 day 9": ¥ is yuan in China',r);
r=R('Souvenirs $45.000');ok(r.v===45000&&r.cur==='COP'&&r.cat==='shop','"Souvenirs $45.000"',r);r=R('eSIM $12');ok(r.cur==='USD'&&r.cat==='sim','"eSIM $12"',r);
r=R('Dinner with Carla 5200');ok(r.ti==='Dinner with Carla'&&r.w===null&&r.v===5200,'someone who is not on the trip stays in the name',r);
ok(R('ramen').v===null,'no amount: none');ok(A.xpCalc('4500+1200*2')===6900&&A.xpCalc('(120+30)/2')===75&&A.xpCalc('2+')===null&&A.xpCalc('hola')===null,'sums in the amount');
// Splitwise's file
const csv='Date,Description,Category,Cost,Currency,Ana,Luis,Mia Rey\n\n2027-06-15,"Ramen, two bowls",Dining out,3000.00,JPY,2000.00,-1000.00,-1000.00\n2027-06-16,Hotel,Hotel,100.00,USD,-50.00,50.00,0.00\n2027-06-17,Ana paid Luis,Payment,20.00,USD,20.00,-20.00,0.00\n2027-06-18,Mixed,General,90.00,USD,30.00,10.00,-40.00\n\n2027-06-18,Total balance, , ,JPY,2000.00,-1000.00,-1000.00\n';
const I=A.xpImport(csv);ok(I&&I.names.join()==='Ana,Luis,Mia Rey'&&I.rows.length===4,'reads the file, without its total line',I&&I.rows.length);
const S=A.xpImported(I,['a','l','m'],'a',1);ok(S.out.length===4&&S.out[0].mode==='eq'&&S.out[0].pay.a===3000&&S.out[0].cat==='food','an equal split comes in as equal',S.out[0]);
N=A.xpNetCur(S.out,P);ok(near(N.JPY.a.v,2000)&&near(N.USD.a.v,-50+20+30,.011)&&near(N.USD.m.v,-40,.011)&&near(N.USD.l.v,50-20+10,.011),'and the balances are the file’s',N.USD);
ok(J(A.xpImported(I,['a','l','m'],'a',2).out.map(e=>e.id))===J(S.out.map(e=>e.id))&&new Set(S.out.map(e=>e.id)).size===4,'the same file twice gives the same expenses');
const back=A.xpImport(A.xpExport(S.out,T.people,P));ok(back.rows.length===4&&J(back.rows.map(x=>x.n.map(v=>Math.round(v*100))).sort())===J(I.rows.map(x=>x.n.map(v=>Math.round(v*100))).sort()),'what goes out comes back in the same');
// receipts
r=A.xpReceipt('ラーメン一番\n東京都渋谷区 1-2-3\n2027年6月15日 19:32\n醤油ラーメン 980\n餃子 450\n生ビール 600\n小計 2,030\n消費税 10% 203\n合計 ¥2,233\n現金 3,000\nお釣り 767');ok(r.tot===2233&&r.cur==='JPY'&&r.on==='2027-06-15'&&r.items.length===3&&r.tax===203,'a receipt in Japanese',r);
r=A.xpReceipt('BLUE BOTTLE\nLatte 6.50\nCookie 3.25\nSubtotal 9.75\nTax 0.85\nTotal $10.60\nVisa 1234');ok(r.tot===10.6&&r.items.length===2&&r.tax===.85&&r.shop==='BLUE BOTTLE','and one in English',r);
process.exit(fails?1:0);
