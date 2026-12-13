// What counts in the plan, and what happens to items when a city gets shorter: `node tests/plan.test.js`
const fs=require('fs'),vm=require('vm'),path=require('path');const root=process.argv[2]||path.join(__dirname,'..');
const store={},toasts=[];const ctx={console,Date,Math,JSON,Map,Set,Object,Array,String,Number,isNaN,Intl,setTimeout:()=>0,clearTimeout(){},setInterval(){},
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v},location:{hash:'',pathname:'/',hostname:'localhost',search:''},navigator:{onLine:true},document:{},
  STATIONS:[],FARES:[],ETA:{},ICONS:{},ACT:{},toast:m=>toasts.push(m),render(){},addEventListener(){}};vm.createContext(ctx);
vm.runInContext(['core','share'].map(f=>fs.readFileSync(root+'/src/app/'+f+'.js','utf8')).join('\n')+'\n;this.api={get T(){return T},load,change,inPlan,anytime,tripEach,dayOfItem,cityStarts};',ctx);
const A=ctx.api;A.load();let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const sh=A.T.cities.find(c=>c.id==='sh');
const mk=o=>Object.assign({id:Math.random().toString(36).slice(2),kind:'place',title:'x',city:'sh',dOff:null,price:100,cur:'CNY',per:'each',status:'idea',votes:[],comments:[],photos:[]},o);
const idea=mk({title:'idea'}),chosen=mk({title:'chosen',status:'chosen'}),loose=mk({title:'loose',city:null,status:'chosen'});
A.change(()=>A.T.items.push(idea,chosen,loose));
ok(!A.inPlan(idea),'an idea without a day is not counted');
ok(A.inPlan(chosen)&&A.anytime(chosen),'a chosen thing for a city without a day is counted (anytime)');
ok(!A.inPlan(loose),'a chosen thing with no city is not counted');
const before=A.tripEach().other;A.change(()=>{chosen.status='idea'});ok(A.tripEach().other<before,'the trip total drops when it goes back to an idea');
// shrink Shanghai from 2 nights to 1: Day 2 of Shanghai (dOff 1) stays (the day you leave), dOff 2 loses its day
const late=mk({title:'late',dOff:2,t:'10:00',status:'chosen'}),leave=mk({title:'leave day',dOff:1,status:'chosen'});
A.change(()=>A.T.items.push(late,leave));sh.nights=2;A.change(()=>{});toasts.length=0;
A.change(()=>{sh.nights=1});
ok(late.dOff==null&&late.city==='sh','a thing past the new last day keeps its city, loses its day');
ok(leave.dOff===1,'the day you leave stays');
ok(toasts.some(m=>/late moved to No date yet/.test(m)),'you are told what moved');
ok(A.inPlan(late),'and it still counts, as anytime in Shanghai');
process.exit(fails?1:0);
