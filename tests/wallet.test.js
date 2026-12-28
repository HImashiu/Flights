// Tickets (wallet.js): what is read from a confirmation, which booking it is for, and the lock. Invented bookings: `node tests/wallet.test.js`
const fs=require('fs'),vm=require('vm'),path=require('path');const root=process.argv[2]||path.join(__dirname,'..');
const store={};const ctx={console,Date,Math,JSON,Map,Set,Object,Array,String,Number,isNaN,Intl,RegExp,Uint8Array,TextEncoder,TextDecoder,crypto:globalThis.crypto,btoa,atob,CompressionStream:undefined,setTimeout:()=>0,clearTimeout(){},setInterval(){},
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v},location:{hash:'',pathname:'/',hostname:'localhost',search:''},navigator:{onLine:true},document:{},
  STATIONS:[],FARES:[],ETA:{},ICONS:{},ACT:{},PANELS:{},toast(){},render(){},addEventListener(){},bookTodos:()=>[],stayShort:i=>i.title};ctx.window=ctx;vm.createContext(ctx);
vm.runInContext(['core','share','wallet'].map(f=>fs.readFileSync(root+'/src/app/'+f+'.js','utf8')).join('\n')+'\n;this.api={get T(){return T},setT(v){T=v},load,tkParse,tkMatch,tkLooks,tkDates,tkSeal,tkOpenSeal,tkLockId,tkKeyRx,b64u,syncMerge,change,lean,SYNC};',ctx);
const A=ctx.api;A.load();let fails=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' · '+JSON.stringify(x)));if(!c)fails++};
const trip=require('./e2e/trip.js'),mk=o=>({kind:'place',price:0,cur:'CNY',per:'each',status:'chosen',votes:[],comments:[],photos:[],...o});
Object.assign(A.T,{start:trip.start,cities:JSON.parse(JSON.stringify(trip.cities)),items:JSON.parse(JSON.stringify(trip.items))});delete A.T.seed;
A.T.items.push(mk({id:'stTyo',kind:'stay',title:'Airbnb · Takadanobaba',link:'https://www.airbnb.com/rooms/1',city:'bhrjt3x',dOff:0,t:'15:00'}),mk({id:'stSha',kind:'stay',title:'Paper Crane Hotel (The Bund, Shanghai)',city:'sq1xtdr',dOff:0,t:'15:00'}),
  mk({id:'pLab',title:'teamLab Borderless',city:'bhrjt3x',dOff:2,t:'09:30',status:'booked'}));
const S={
  booking:`Thanks! Your booking in Shanghai is confirmed.\nPaper Crane Hotel (The Bund, Shanghai)\nConfirmation number: 1234567890123\nPIN code: 9876\nCheck-in Monday 21 June 2027 (from 15:00)\nCheck-out Friday 25 June 2027\nTotal price\nCOP 1,350,000`,
  air:`Avianca. Tu viaje está listo\nCódigo de reserva: K7QXMP\nAV 254 Bogotá (BOG) - Toronto (YYZ)\nAC 1 Toronto (YYZ) - Tokio (HND)\nMartes 15 de junio de 2027 · 00:05\nAsientos 14A, 14B y 14C\nNúmero de tiquete 1342345678901`,
  tripcom:`Your train tickets are booked\nOrder No.: 1128100012345678\nE-ticket number E482913377\nG899 Shanghai Hongqiao - Shenzhen North\nJun 24, 2027 20:15\nCar 05, Seats 12A 12B 12C, 2nd class\nTotal: CNY 2,082.00`,
  rail12306:`【铁路12306】订单E482913377,您已购6月24日G899次5车12A号、5车12B号,上海虹桥站20:15开。`,
  airbnb:`Your reservation is confirmed\nYou're going to Tokyo!\nCheck-in Wed, Jun 16 3:00 PM\nCheckout Sun, Jun 20\nConfirmation code\nHMABCD2345\nGuests 3 adults\nAirbnb · Takadanobaba`,
  klook:`Booking confirmed: teamLab Borderless Tokyo\nBooking reference ID: ABC123456\nParticipation date: 2027-06-18\nTime 09:30\nAmount paid: ¥11,400`,
  chat:`Tomorrow we meet at the station at nine, bring your passport and the confirmation, and please do not forget the umbrella because it rains`};
let p=A.tkParse(S.booking),m=A.tkMatch(S.booking,p);ok(p.code==='1234567890123','hotel: the code',p);ok(p.pin==='9876','hotel: the PIN',p);ok(p.amt===1350000&&p.cur==='COP','hotel: the total on the next line',p);ok(m&&m.id==='stSha','hotel: finds the stay in Shanghai',m&&m.title);
p=A.tkParse(S.air);m=A.tkMatch(S.air,p);ok(p.code==='K7QXMP','airline, in Spanish: the six letters, not the ticket number',p);ok(p.seat==='14A, 14B, 14C','airline: the seats',p);ok(p.nos.includes('AV254')&&p.nos.includes('AC1'),'airline: both flights',p.nos);ok(m&&m.id==='4wsgr87','airline: finds Bogota to Tokyo',m&&m.title);
p=A.tkParse(S.tripcom);m=A.tkMatch(S.tripcom,p);ok(p.code==='1128100012345678','train: the order number',p);ok(p.seat==='Car 5 · 12A, 12B, 12C','train: car and seats',p);ok(p.amt===2082&&p.cur==='CNY','train: the total',p);ok(m&&m.id==='zojyin6','train: finds Shanghai to Shenzhen by its number',m&&m.title);
p=A.tkParse(S.rail12306);m=A.tkMatch(S.rail12306,p);ok(p.seat==='Car 5 · 12A, 12B','12306 message: car and seats',p);ok(m&&m.id==='zojyin6','12306 message: finds the train',m&&m.title);
p=A.tkParse(S.airbnb);m=A.tkMatch(S.airbnb,p);ok(p.code==='HMABCD2345','Airbnb: the code on the next line',p);ok(m&&m.id==='stTyo','Airbnb: finds the stay in Tokyo',m&&m.title);
p=A.tkParse(S.klook);m=A.tkMatch(S.klook,p);ok(p.code==='ABC123456','a museum: the reference',p);ok(p.amt===11400&&p.cur==='','a museum: ¥ alone is left for the city to say, yen or yuan',p);ok(m&&m.id==='pLab','a museum: finds the place',m&&m.title);
ok(!A.tkLooks(S.chat)&&!A.tkLooks('Sushi at 8'),'a chat message is not taken for a confirmation',A.tkParse(S.chat));ok(['booking','air','tripcom','airbnb','klook'].every(k=>A.tkLooks(S[k])),'the confirmations are');
ok(A.tkDates('24/06/2027').join()==='10'&&A.tkDates('June 24').join()==='10'&&A.tkDates('24 de junio').join()==='10'&&A.tkDates('6月24日').join()==='10','the same day written four ways',[A.tkDates('24/06/2027'),A.tkDates('June 24'),A.tkDates('24 de junio'),A.tkDates('6月24日')]);
ok(!A.tkDates('Booked on 2 January 2026, call 24/7').length,'dates outside the trip are left out');
(async()=>{const k=A.b64u.enc(crypto.getRandomValues(new Uint8Array(16))),k2=A.b64u.enc(crypto.getRandomValues(new Uint8Array(16))),t=new TextEncoder().encode('K7QXMP'),b=await A.tkSeal('c-1',k,t),b2=await A.tkSeal('c-1',k,t);
  ok(new TextDecoder().decode(await A.tkOpenSeal('c-1',k,b))==='K7QXMP','locked and opened again with the key');ok(Buffer.from(b).toString('hex')!==Buffer.from(b2).toString('hex'),'the same code never looks the same twice');
  const no=async f=>{try{await f();return false}catch(e){return true}};ok(await no(()=>A.tkOpenSeal('c-1',k2,b)),'another key does not open it');ok(await no(()=>A.tkOpenSeal('c-2',k,b)),'a code moved to another booking does not open');b[20]^=1;ok(await no(()=>A.tkOpenSeal('c-1',k,b)),'a changed one does not open');
  ok((await A.tkLockId(k))!==(await A.tkLockId(k2))&&!(await A.tkLockId(k)).includes(k.slice(0,6)),'the lock\'s name does not give the key away');
  ok(('https://x.y/z/#k='+k).match(A.tkKeyRx)[1]===k&&(' '+k+' ').match(A.tkKeyRx)[1]===k&&!A.tkKeyRx.test('https://x.y/z/#k=short'),'the key is found in its link, or alone');
  // the shared copy carries the tickets both ways
  const o=JSON.parse(JSON.stringify(A.lean(A.T)));o.tix=[{id:'c-1',k:'c',i:'zojyin6',e:'xx',l:'aa',by:'B',u:Date.now()}];o.lock={id:'aa',by:'B'};o.fu={...(o.fu||{}),lock:Date.now()};A.syncMerge(o);
  ok(A.T.tix&&A.T.tix.length===1&&A.T.lock&&A.T.lock.id==='aa','tickets and the lock arrive with the shared trip',[A.T.tix,A.T.lock]);process.exit(fails?1:0)})();
