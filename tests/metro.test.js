// The Metro tab's routing on a small made-up network: `node tests/metro.test.js`
const fs=require('fs'),vm=require('vm'),path=require('path');const root=process.argv[2]||path.join(__dirname,'..');
const store={};const ctx={console,Date,Math,JSON,Map,Set,Object,Array,String,Number,isNaN,Intl,setTimeout:()=>0,clearTimeout(){},setInterval(){},
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v},location:{hash:'',pathname:'/',hostname:'localhost',search:''},navigator:{onLine:true},document:{},
  STATIONS:[],FARES:[],ETA:{},ICONS:{},ACT:{},toast(){},render(){},addEventListener(){},DATAV:'t',fetch:()=>new Promise(()=>{})};vm.createContext(ctx);
vm.runInContext(['core','metro'].map(f=>fs.readFileSync(root+'/src/app/'+f+'.js','utf8')).join('\n')+'\n;this.api={set MX(v){MX=v},mxNet,mxRoute,hopPlan,mxFare};',ctx);
const A=ctx.api;let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
// a cross: the red line runs west to east along lat 0, the blue line south to north along lon 0, they meet at "Centre";
// stations about 1.1 km apart (0.01 degrees)
const st=[['W2','',0,-.02],['W1','',0,-.01],['Centre','中心',0,0],['E1','',0,.01],['E2','',0,.02],['S2','',-.02,0],['S1','',-.01,0],['N1','',.01,0],['N2','',.02,0]];
A.MX={cities:{toy:{lines:[{ref:'R',n:'Red Line',col:'#E11D48',seq:[[0,1,2,3,4]]},{ref:'B',n:'Blue Line',col:'#1D4ED8',seq:[[5,6,2,7,8]]}],st}},
  fares:{toy:{cur:'CNY',single:{bands:[[4,3],[8,4]]}}},hours:{toy:{first:'05:30',last:'23:00',off:6}},G:{}};
const c={id:'c1',lat:0,lon:0,country:'China'};
const N=A.mxNet(c);ok(N&&N.lines.length===2&&N.st.length===9,'the network near the city is found');
ok(N.wait===3,'the wait is half the time between trains');
const r=A.mxRoute({lat:0,lon:-.021},{lat:.021,lon:0},c);
ok(r&&!r.none&&r.rides.length===2,'west to north takes two rides');
ok(r.rides[0].stops.length===3&&N.st[r.rides[0].stops[0]].n==='W2'&&N.st[r.rides[0].stops[2]].n==='Centre','first ride: W2 to Centre on the red line');
ok(N.st[r.rides[0].dir.st].n==='E2','towards the end of the line it rides to');
ok(r.legs.some(g=>g.chg&&N.st[g.at].n==='Centre'),'it changes at Centre');
ok(N.st[r.rides[1].stops[r.rides[1].stops.length-1]].n==='N2','and gets off at N2');
ok(r.fare&&r.fare.p===4,'about 4.6 km of riding is the 4 to 8 km fare');
const same=A.mxRoute({lat:0,lon:-.021},{lat:0,lon:.021},c);ok(same.rides.length===1&&same.legs.length===1,'along one line: one ride, no change');
const far=A.mxRoute({lat:1,lon:1},{lat:0,lon:0},c);ok(far&&far.none,'no station near the start: no metro');
ok(A.hopPlan({lat:0,lon:0},{lat:0,lon:.005},c).mode==='walk','a short hop is a walk');
ok(A.hopPlan({lat:0,lon:-.021},{lat:.021,lon:0},c).mode==='metro','a long one with a line between is the metro');
ok(A.hopPlan({lat:0,lon:-.021},{lat:.021,lon:0,go:'didi'},c).mode==='didi','what someone chose wins');
ok(A.hopPlan({lat:1,lon:1},{lat:1.05,lon:1.05,go:'metro'},c).mode==='didi','metro chosen where no line runs: DiDi, and it says so');
process.exit(fails?1:0);
