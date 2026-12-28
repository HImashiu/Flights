// ---------- small helpers ----------
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=(n,s=18,sw=2)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]||''}</svg>`;
const uid=()=>Math.random().toString(36).slice(2,9);
const fmtN=v=>v==null||isNaN(v)?'':Math.round(v).toLocaleString('en-US');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const toMin=t=>{if(!t)return null;const m=String(t).match(/(\d{1,2}):?(\d{2})?/);return m?(+m[1])*60+(+(m[2]||0)):null};
const toHHMM=m=>m==null?'':String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(Math.round(m%60)).padStart(2,'0');
const durTxt=m=>m==null?'':(m>=60?Math.floor(m/60)+' h'+(m%60?' '+(m%60)+' m':''):m+' min');
const km=(a,b)=>{const R=6371,r=Math.PI/180,dLat=(b.lat-a.lat)*r,dLon=(b.lon-a.lon)*r;const x=Math.sin(dLat/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(x))};
// "2.45M", "850k", "120 cny", "1.234.567" -> number (+ currency if typed)
function parseAmt(v){let s=String(v??'').trim().toLowerCase();if(!s)return null;let cur=null;
  const cm=s.match(/\b(cop|cny|rmb|yuan(?:es)?|jpy|yen(?:es)?|usd|eur|euros?|dollars?|d[oó]lares?)\b|[¥$€]/);
  if(cm){const c=cm[0];cur=/cny|rmb|yuan/.test(c)?'CNY':/jpy|yen/.test(c)?'JPY':/eur|€/.test(c)?'EUR':/usd|dol|\$/.test(c)?'USD':c==='¥'?'CNY':'COP';s=s.replace(cm[0],'')}
  s=s.replace(/\s/g,'');let mul=1;const m=s.match(/(millones|millon|mill|mil|mm|m|k)$/);if(m){mul=/^(k|mil)$/.test(m[1])?1e3:1e6;s=s.slice(0,-m[1].length)}
  if(!/^[\d.,]+$/.test(s))return null;const seps=s.match(/[.,]/g)||[];let ip=s,dp='';
  if(seps.length){const last=Math.max(s.lastIndexOf('.'),s.lastIndexOf(','));const after=s.slice(last+1);const mixed=s.includes('.')&&s.includes(',');
    if(mixed||(seps.length===1&&(after.length!==3||mul>1))){ip=s.slice(0,last);dp=after}}
  const n=parseFloat(ip.replace(/[.,]/g,'')+(dp?'.'+dp:''));if(isNaN(n))return null;return cur?{v:n*mul,cur}:n*mul}
// what one unit of a currency is worth: here a dot is always a decimal ("26.123" is twenty-six and a bit)
const parseRate=s=>{let t=String(s??'').trim();t=/^\d+,\d{1,3}$/.test(t)&&!/^\d{1,3},\d{3}$/.test(t)?t.replace(',','.'):t.replace(/[,\s]/g,'');const v=parseFloat(t);return v>0?v:null};
// the thousands are marked while an amount is typed: "45000" reads 45,000 at every step. s is what the field says, c where the cursor is.
// o.prev what it said before, o.line a sentence with an amount in it, o.rate a rate (its dot is never a thousands mark). Gives [text, cursor]
function commas(s,c,o={}){const prev=o.prev||'',del=s.length<prev.length,ok=t=>/^\d{1,3}(,\d{3})+$/.test(t),mark=d=>d.replace(/\B(?=(\d{3})+$)/g,',');
  // a comma typed by hand is a decimal ("12,5"), and so is a pasted one
  if(!o.line){if(s.length===prev.length+1&&s[c-1]===','&&/\d/.test(s[c-2]||''))s=s.slice(0,c-1)+(/^[\d,]*\./.test(s.slice(c))||/\.\d*$/.test(s.slice(0,c-1))?'':'.')+s.slice(c);
    s=s.replace(/\d{1,3}(?:\.\d{3}){2,}(?!\d)/g,m=>m.replace(/\./g,''));if(!del)s=s.replace(/(^|[^\d,.])(\d+),(\d{1,2})(?![\d,.])/g,'$1$2.$3')}
  const out=s.replace(o.line?/(?:(?<=\d[x×])|(?<![\p{L}\d.,]))\d[\d,]*(?![\d.])/gu:/\d[\d,]*(?:\.\d*)?/g,(m,at)=>{
    if(o.line){const t=m.replace(/,+$/,''),end=m.slice(t.length);if(ok(t))return m;if(!t.includes(','))return (t.length>3?mark(t):t)+end;const g=t.split(',').pop().length,was=(prev.slice(at).match(/^[\d,]*\d/)||[''])[0];
      return g>=3||(del&&ok(was))?mark(t.replace(/,/g,''))+end:m}
    let [a,b]=m.split('.');a=a.replace(/,/g,'');if(b&&b.length===3&&!del&&!o.rate&&+a>0){a+=b;b=null}return mark(a)+(b!=null?'.'+b:'')});
  let n=s.slice(0,c).replace(/[.,]/g,'').length,p=0;while(p<out.length&&n>0){if(!/[.,]/.test(out[p]))n--;p++}
  if(/[.,]/.test(s[c-1]||'')&&s[c-1]===out[p])p++;return [out,p]}

// ---------- reference places ----------
const STA=new Map(STATIONS.map(a=>[a[0],{code:a[0],name:a[1],city:a[2],country:a[3],lat:a[4],lon:a[5]}]));
// city name -> main station code (for fares and rail paths)
const CITY_STA={Beijing:'BJS',Shanghai:'SHH',Chengdu:'CDE',Chongqing:'CQN',Guangzhou:'GZS',Shenzhen:'SZN',Tokyo:'TYO',Kyoto:'KYO',Osaka:'OSA','Osaka · Kyoto':'OSA',Nagoya:'NGY',Hiroshima:'HIJ',Fukuoka:'FUK',Sendai:'SDJ',Kanazawa:'KNZ',"Xi'an":'XAN',Xian:'XAN',Hangzhou:'HGE',Guilin:'GLN',Zhangjiajie:'ZJW','Hong Kong':'HKW'};
const CITY_AP={Beijing:'PEK',Shanghai:'PVG',Chengdu:'TFU',Chongqing:'CKG',Guangzhou:'CAN',Shenzhen:'SZX',Tokyo:'NRT','Osaka · Kyoto':'KIX',Osaka:'KIX',Kyoto:'KIX',Bogotá:'BOG',Madrid:'MAD',Xian:'XIY',"Xi'an":'XIY',Guilin:'KWL',Hangzhou:'HGH',Fukuoka:'FUK',Sapporo:'CTS',Seoul:'ICN','Hong Kong':'HKG'};
// Quick-pick cities with coordinates, so adding a city needs no lookup.
const KNOWN_CITIES=[['Beijing','China',39.9042,116.4074],['Shanghai','China',31.2304,121.4737],['Chengdu','China',30.5728,104.0665],['Chongqing','China',29.563,106.5516],['Guangzhou','China',23.1291,113.2644],['Shenzhen','China',22.5431,114.0579],["Xi'an",'China',34.3416,108.9398],['Hangzhou','China',30.2741,120.1551],['Guilin','China',25.2736,110.29],['Zhangjiajie','China',29.117,110.479],['Hong Kong','China',22.3193,114.1694],['Osaka · Kyoto','Japan',34.6937,135.5023],['Tokyo','Japan',35.6895,139.6917],['Kyoto','Japan',35.0116,135.7681],['Osaka','Japan',34.6937,135.5023],['Hiroshima','Japan',34.3853,132.4553],['Fukuoka','Japan',33.5904,130.4017],['Nagoya','Japan',35.1815,136.9066],['Sapporo','Japan',43.0618,141.3545],['Seoul','South Korea',37.5665,126.978]];
// what a city is called where it is (a name of two cities keeps one word for each), with the language it is written in, for the font and screen readers
const NAT={ja:{Tokyo:'東京',Osaka:'大阪',Kyoto:'京都',Nara:'奈良',Kobe:'神戸',Himeji:'姫路',Hiroshima:'広島',Nagoya:'名古屋',Yokohama:'横浜',Kamakura:'鎌倉',Hakone:'箱根',Nikko:'日光',Kanazawa:'金沢',Takayama:'高山',Fukuoka:'福岡',Sapporo:'札幌',Okinawa:'沖縄',Sendai:'仙台',Nagasaki:'長崎'},
  zh:{Beijing:'北京',Shanghai:'上海',Suzhou:'苏州',Hangzhou:'杭州',Chongqing:'重庆',Chengdu:'成都','Hong Kong':'香港',Macau:'澳门',Shenzhen:'深圳',Guangzhou:'广州',"Xi'an":'西安',Xian:'西安',Zhangjiajie:'张家界',Guilin:'桂林',Yangshuo:'阳朔',Huangshan:'黄山',Lijiang:'丽江',Pingyao:'平遥',Luoyang:'洛阳',Dunhuang:'敦煌',Nanjing:'南京',Wuhan:'武汉',Changsha:'长沙',Xiamen:'厦门',Kunming:'昆明',Dali:'大理',Qingdao:'青岛',Harbin:'哈尔滨',Tianjin:'天津',Datong:'大同',Zhuhai:'珠海',Sanya:'三亚',Lhasa:'拉萨',Guiyang:'贵阳','Shangri-La':'香格里拉',Zhengzhou:'郑州',Jiuzhaigou:'九寨沟',Fenghuang:'凤凰',Leshan:'乐山'}};
const NATC=new Map();
function cityNat(c){const n=c&&!c.travel&&!c.open?String(c.name||''):'';if(!n)return null;if(NATC.has(n))return NATC.get(n);let r=null;
  for(const l of ['ja','zh']){const t=n.split(' · ').map(x=>NAT[l][x.trim()]).filter(Boolean);if(t.length){r={t,l};break}}NATC.set(n,r);return r}
const CCOL=['#0891B2','#E8590C','#16A34A','#CA8A04','#4F46E5','#BE123C','#DB2777','#7C3AED','#0D9488','#9333EA','#B45309'];

// ---------- kinds ----------
const KIND={
 flight:{n:'Flight',icon:'plane',bg:'#DBEAFE',fg:'#1E40AF',v:'#2563EB',cat:'Flights'},
 train:{n:'Train',icon:'train',bg:'#FFEDD5',fg:'#C2410C',v:'#E8590C',cat:'Trains'},
 ride:{n:'Ride',icon:'taxi',bg:'#FEF3C7',fg:'#92400E',v:'#D97706',cat:'Rides'},
 stay:{n:'Stay',icon:'bed',bg:'#EDE9FE',fg:'#6D28D9',v:'#7C3AED',cat:'Stays'},
 food:{n:'Food',icon:'food',bg:'#FCE7F3',fg:'#BE185D',v:'#DB2777',cat:'Food'},
 place:{n:'Place',icon:'sight',bg:'#DCFCE7',fg:'#15803D',v:'#16A34A',cat:'Sights'},
 walk:{n:'Walk',icon:'walk',bg:'#DCFCE7',fg:'#15803D',v:'#0D9488',cat:'Sights'},
 shop:{n:'Shopping',icon:'bag',bg:'#FDF2F8',fg:'#BE185D',v:'#C026D3',cat:'Sights'},
 photo:{n:'Photo',icon:'cam',bg:'#FDF2F8',fg:'#BE185D',v:'#DB2777',cat:'Photos'},
 idea:{n:'Idea',icon:'idea',bg:'#FEF9C3',fg:'#854D0E',v:'#A16207',cat:'Ideas'},
 note:{n:'Note',icon:'note',bg:'#F3F4F6',fg:'#374151',v:'#6C6863',cat:'Ideas'},
 other:{n:'Other',icon:'wallet',bg:'#F3F4F6',fg:'#374151',v:'#6C6863',cat:'Ideas'}};
const STATUS={idea:['Idea','#F3F4F6','#4b5563'],option:['Option','#FFF7ED','#C2410C'],chosen:['Chosen','#ECFDF5','#047857'],booked:['Booked','#DBEAFE','#1E40AF'],paid:['Paid','#111827','#fff']};
const PCOL=[['#FFEDD5','#9A3412'],['#DBEAFE','#1E40AF'],['#DCFCE7','#166534'],['#F3E8FF','#6B21A8'],['#FCE7F3','#9D174D'],['#E0F2FE','#075985']];

// ---------- the starting trip (everything here can be changed in the page) ----------
function seedTrip(){
  const P=typeof PRICES!=='undefined'?PRICES:{legs:[]};const leg=(f,t)=>(P.legs||[]).find(l=>l.from===f&&l.to===t)||{};
  const c=(id,name,country,lat,lon,nights,color,budget,extra={})=>({id,name,country,lat,lon,nights,color,budget,...extra});
  const cities=[
    c('out','Bogotá → Beijing','',4.7016,-74.1469,1,'#2563EB',null,{fixed:true,travel:true}),
    c('bj','Beijing','China',39.9042,116.4074,1,'#0891B2',null),
    c('sh','Shanghai','China',31.2304,121.4737,2,'#E8590C',3000000),
    c('cd','Chengdu','China',30.5728,104.0665,2,'#16A34A',null),
    c('cq','Chongqing','China',29.563,106.5516,1,'#CA8A04',null),
    c('gz','Guangzhou','China',23.1291,113.2644,2,'#4F46E5',null),
    c('ky','Osaka · Kyoto','Japan',34.6937,135.5023,3,'#BE123C',null),
    c('tk','Tokyo','Japan',35.6895,139.6917,3,'#DB2777',null),
    c('home','Fly home','',4.7016,-74.1469,0,'#2563EB',null,{fixed:true,travel:true})];
  const L1=leg('BOG','MAD'),L2=leg('MAD','PEK'),L3=leg('BOG','NRT'),L4=leg('NRT','PEK');
  const it=(o)=>Object.assign({id:uid(),kind:'idea',title:'',city:null,dOff:null,t:null,dur:60,price:null,cur:'COP',per:'each',who:null,status:'idea',by:'A',votes:[],comments:[],photos:[],at:Date.now()},o);
  const items=[
    it({kind:'flight',title:'Bogotá → Madrid',city:'out',dOff:0,t:'17:00',dur:L1.minutes||580,price:L1.price||2450650,from:'BOG',to:'MAD',sub:(L1.airline||'Iberia')+' · '+(L1.numbers||'IB 156')+' · nonstop',air:'IB',grp:'out',alt:'A',status:'option',by:'A',src:'Google Flights '+(P.fetched||'')}),
    it({kind:'flight',title:'Madrid → Beijing',city:'out',dOff:0,t:'13:30',dur:L2.minutes||1010,price:L2.price||2376458,from:'MAD',to:'PEK',sub:(L2.airline||'Turkish Airlines')+' · '+(L2.numbers||'TK 1360 / TK 196')+' · 1 stop',air:'TK',grp:'out',alt:'A',status:'option',by:'A',dayShift:1,src:'Google Flights '+(P.fetched||'')}),
    it({kind:'flight',title:'Bogotá → Tokyo',city:'out',dOff:0,t:'10:00',dur:L3.minutes||2135,price:L3.price||5279777,from:'BOG',to:'NRT',sub:(L3.airline||'Qatar Airways')+' · 2 stops',air:'QR',grp:'out',alt:'B',status:'option',by:'C'}),
    it({kind:'flight',title:'Tokyo → Beijing',city:'out',dOff:1,t:'14:00',dur:L4.minutes||340,price:L4.price||1439037,from:'NRT',to:'PEK',sub:(L4.airline||'Korean Air')+' · 1 stop',air:'KE',grp:'out',alt:'B',status:'option',by:'C'}),
    it({kind:'train',title:'Beijing → Shanghai',city:'sh',dOff:0,t:'08:00',dur:258,price:626,cur:'CNY',from:'BJS',to:'SHH',sub:'G train · 2nd class · 1,310 km',grp:'bjsh',alt:'A',status:'chosen',by:'A',votes:['A','C']}),
    it({kind:'train',title:'Beijing → Shanghai · sleeper',city:'bj',dOff:1,t:'20:30',dur:720,price:304,cur:'CNY',from:'BJS',to:'SHH',sub:'Overnight · hard sleeper · saves a hotel night',grp:'bjsh',alt:'B',status:'option',by:'B',votes:['B'],comments:[{by:'B',at:Date.now()-36e5,text:'Then we keep Day 3 for the Great Wall?'},{by:'A',at:Date.now()-3e6,text:'Yes, but no shower that night.'}]}),
    it({kind:'ride',title:'DiDi Hongqiao → hotel',city:'sh',dOff:0,t:'12:35',dur:35,price:53,cur:'CNY',per:'total',sub:'20 km · split by 3',lat:31.194,lon:121.3203,status:'idea',by:'C'}),
    it({kind:'stay',title:'Family room near Nanjing Rd',city:'sh',dOff:0,t:'14:00',dur:60,price:620,cur:'CNY',per:'night',sub:'Huangpu · 900 m to the Bund',tags:['3 beds','breakfast','free cancel to 1 Jul'],lat:31.236,lon:121.48,grp:'stay-sh',alt:'A',status:'option',by:'C',votes:['A','C'],link:''}),
    it({kind:'stay',title:'Old-town guesthouse',city:'sh',dOff:0,t:'14:00',dur:60,price:430,cur:'CNY',per:'night',sub:'Next to Yu Garden · 400 m',tags:['2 rooms','no lift','quiet street'],lat:31.226,lon:121.489,grp:'stay-sh',alt:'B',status:'option',by:'B',votes:['B']}),
    it({kind:'stay',title:'Private room in a hostel',city:'sh',dOff:0,t:'14:00',dur:60,price:360,cur:'CNY',per:'night',sub:'Jing’an · metro 2 stops',tags:['3 beds','shared kitchen'],lat:31.229,lon:121.447,grp:'stay-sh',alt:'C',status:'option',by:'A'}),
    it({kind:'place',title:'Yu Garden',local:'豫园',city:'sh',dOff:0,t:'15:30',dur:120,price:40,cur:'CNY',sub:'Classical garden from 1559 · old town',hours:'09:00–16:30',lat:31.2272,lon:121.4921,status:'idea',by:'B',wiki:'Yu Garden'}),
    it({kind:'walk',title:'Bund at night',local:'外滩',city:'sh',dOff:0,t:'19:30',dur:90,price:0,sub:'Walk along the river',lat:31.24,lon:121.4904,status:'idea',by:'B',wiki:'The Bund'}),
    it({kind:'walk',title:'Bund in the morning',local:'外滩',city:'sh',dOff:1,t:'09:30',dur:90,price:0,lat:31.24,lon:121.4904,status:'idea',by:'A'}),
    it({kind:'place',title:'Shanghai Tower',local:'上海中心大厦',city:'sh',dOff:1,t:'12:00',dur:90,price:180,cur:'CNY',lat:31.2335,lon:121.5056,status:'idea',by:'C',wiki:'Shanghai Tower'}),
    it({kind:'food',title:'Dinner',city:'sh',dOff:1,t:'19:00',dur:90,price:null,status:'idea',by:'A'}),
    it({kind:'place',title:'Great Wall at Mutianyu',local:'慕田峪长城',city:'bj',dOff:0,t:'09:00',dur:300,price:45,cur:'CNY',lat:40.4319,lon:116.5704,status:'idea',by:'B',wiki:'Mutianyu'}),
    it({kind:'place',title:'Forbidden City',local:'故宫',city:'bj',dOff:null,price:60,cur:'CNY',lat:39.9169,lon:116.3972,status:'idea',by:'A',wiki:'Forbidden City',sub:'Book 7 days ahead, passport needed'}),
    it({kind:'flight',title:'Shanghai → Chengdu',city:'cd',dOff:0,t:null,dur:180,price:null,from:'PVG',to:'TFU',status:'idea',by:'A',sub:'or train · 721 CNY · 11 h'}),
    it({kind:'place',title:'Giant Panda Base',local:'成都大熊猫繁育研究基地',city:'cd',dOff:1,t:'07:30',dur:180,price:55,cur:'CNY',lat:30.7333,lon:104.1464,status:'idea',by:'C',wiki:'Chengdu Research Base of Giant Panda Breeding'}),
    it({kind:'food',title:'Hotpot',city:'cd',dOff:null,price:120,cur:'CNY',status:'idea',by:'B'}),
    it({kind:'train',title:'Chengdu → Chongqing',city:'cq',dOff:0,t:'10:00',dur:65,price:154,cur:'CNY',from:'CDE',to:'CQN',sub:'G train · 2nd class',status:'chosen',by:'A'}),
    it({kind:'place',title:'Hongyadong at night',local:'洪崖洞',city:'cq',dOff:0,t:'20:00',dur:90,price:0,lat:29.563,lon:106.579,status:'idea',by:'B'}),
    it({kind:'train',title:'Chongqing → Guangzhou',city:'gz',dOff:0,t:'09:00',dur:360,price:583,cur:'CNY',from:'CQN',to:'GZS',sub:'G train · 2nd class',status:'chosen',by:'A'}),
    it({kind:'place',title:'Canton Tower',local:'广州塔',city:'gz',dOff:1,t:'18:00',dur:120,price:150,cur:'CNY',lat:23.1064,lon:113.3245,status:'idea',by:'C'}),
    it({kind:'flight',title:'Guangzhou → Osaka',city:'ky',dOff:0,t:'09:30',dur:240,price:600000,from:'CAN',to:'KIX',sub:'China → Japan · estimate',status:'idea',by:'C'}),
    it({kind:'place',title:'Fushimi Inari',local:'伏見稲荷大社',city:'ky',dOff:1,t:'07:30',dur:150,price:0,lat:34.9671,lon:135.7727,status:'idea',by:'B'}),
    it({kind:'food',title:'Dotonbori street food',city:'ky',dOff:0,t:'19:00',dur:120,price:3000,cur:'JPY',lat:34.6687,lon:135.5013,status:'idea',by:'A'}),
    it({kind:'train',title:'Kyoto → Tokyo',city:'tk',dOff:0,t:'10:00',dur:135,price:14170,cur:'JPY',from:'KYO',to:'TYO',sub:'Shinkansen Nozomi · reserved',status:'chosen',by:'B'}),
    it({kind:'place',title:'Senso-ji',local:'浅草寺',city:'tk',dOff:1,t:'08:00',dur:90,price:0,lat:35.7148,lon:139.7967,status:'idea',by:'A'}),
    it({kind:'walk',title:'Shibuya Crossing',city:'tk',dOff:1,t:'18:00',dur:60,price:0,lat:35.6595,lon:139.7005,status:'idea',by:'C'}),
    it({kind:'flight',title:'Tokyo → Bogotá',city:'home',dOff:0,t:'18:00',dur:1500,price:null,from:'NRT',to:'BOG',status:'idea',by:'A',sub:'not searched yet'}),
    it({kind:'shop',title:'Mall day',city:'sh',dOff:null,price:600000,who:['B'],status:'idea',by:'B',sub:'B wants · somewhere big for clothes and snacks'}),
    it({kind:'idea',title:'Light show cruise',city:'sh',dOff:null,price:150,cur:'CNY',status:'idea',by:'A'}),
  ];
  const todos=[
    {id:uid(),g:'Papers',title:'China visa for Colombian passports',sub:'Check the rule that applies to you · apply 1–3 months before',who:['A','B','C'],done:{},due:'2027-05-01'},
    {id:uid(),g:'Papers',title:'Japan entry rule',sub:'Check if a visa is needed for your passport',who:['A','B','C'],done:{},due:'2027-05-01'},
    {id:uid(),g:'Papers',title:'Passports valid 6 months after return',sub:'',who:['A','B','C'],done:{A:1,B:1,C:1},due:''},
    {id:uid(),g:'Papers',title:'Travel insurance',sub:'One that covers China and Japan',who:['A','B','C'],done:{},due:'2027-06-01'},
    {id:uid(),g:'Money and phone',title:'Alipay linked to a card',sub:'Most shops and DiDi take it',who:['A','B','C'],done:{A:1,B:1},due:''},
    {id:uid(),g:'Money and phone',title:'WeChat Pay linked to a card',sub:'Backup for places without Alipay',who:['A','B','C'],done:{},due:''},
    {id:uid(),g:'Money and phone',title:'eSIM that works in China',sub:'Roaming eSIMs keep Google, WhatsApp and maps working',who:['A','B','C'],done:{},due:'2027-06-25'},
    {id:uid(),g:'Tickets · sale dates',title:'12306 account with passport check',sub:'Needed for China trains',who:['A'],done:{A:1},due:''},
    {id:uid(),g:'Tickets · sale dates',title:'Buy Beijing → Shanghai train',sub:'Sale opens 15 days before the train',who:['A'],done:{},due:'auto:train',ref:'bjsh'},
    {id:uid(),g:'Tickets · sale dates',title:'China → Japan flight',sub:'Book once the China days are set',who:['C'],done:{},due:''},
    {id:uid(),g:'Tickets · sale dates',title:'Shinkansen Kyoto → Tokyo',sub:'Seats open 1 month before',who:['B'],done:{},due:''}];
  return {v:2,seed:true,name:'China + Japan',start:'2027-07-04',budget:10000000,currency:'COP',
    rates:{COP:1,CNY:560,JPY:27,USD:4000,EUR:4650},fxManual:{},
    people:[{id:'A',name:'A'},{id:'B',name:'B'},{id:'C',name:'C'}],maybe:2,
    cities,items,todos,choice:{out:'A',bjsh:'A','stay-sh':'A'},
    food:{mode:'day',perDay:120000,perDayJp:120000,meals:{b:15000,l:35000,d:70000}},
    stayRate:{China:150000,Japan:300000},
    activity:[{by:'C',at:Date.now()-12e4,text:'proposed a stay',ref:null},{by:'A',at:Date.now()-108e5,text:'moved Bund at night to Day 3'}],
    drawings:[],notes:[],seen:{}}
}

// ---------- state ----------
const LS='trip-planner-v2', LSME='trip-planner-me';
let T=null; // the trip
let ME=localStorage.getItem(LSME)||'A';
const UNDO=[];
function load(){
  try{const h=location.hash.match(/#trip=([^&]+)/);if(h){/* handled by share.js after load */}}catch(e){}
  try{const s=localStorage.getItem(LS);if(s)T=JSON.parse(s)}catch(e){}
  if(!T||T.v!==2)T=seedTrip();
  stampReset();
}
let saveTimer=null;
// Each synced thing carries its own edit time, so a merge keeps the newer copy of every item, city list or
// setting instead of trusting whichever whole trip was saved last. stampTrip() finds what changed since the
// last save by comparing each part to what it was then.
const STAMP_LISTS=['items','todos','drawings','notes','rpits','exp','tix'],STAMP_KEYS=['name','start','budget','cities','choice','food','stayRate','rates','fxManual','people','maybe','dayBudget','kindBudget','payments','split','didi','milesK','covers','decided','plans','lock'];
// Route plans are several people's work at once: each plan keeps its own edit times, one per piece (its name, the order of
// its cities, each city by name), in r.fu, so two people on the same plan both keep what they did (see rpMerge in share.js).
function rpSnap(r){const m={};for(const [k,v] of Object.entries(r))if(k!=='u'&&k!=='fu'&&k!=='cs')m[k]=JSON.stringify(v);
  m.order=JSON.stringify((r.cs||[]).map(c=>c.n));for(const c of r.cs||[])m['@'+c.n]=JSON.stringify(c);return m}
let STAMPS=null;
function stampSnap(t){const m=new Map();for(const k of STAMP_LISTS)for(const x of t[k]||[])if(x&&x.id){const{u,...r}=x;m.set(k+':'+x.id,JSON.stringify(r))}
  for(const k of STAMP_KEYS)if(t[k]!==undefined)m.set('$'+k,JSON.stringify(t[k]));
  for(const [id,r] of Object.entries(t.routes||{}))if(r)m.set('route:'+id,rpSnap(r));return m}
function stampTrip(){const now=Date.now(),snap=stampSnap(T);T.fu=T.fu||{};
  if(STAMPS){for(const k of STAMP_LISTS)for(const x of T[k]||[]){if(!x||!x.id)continue;const key=k+':'+x.id;if(STAMPS.get(key)!==snap.get(key))x.u=now}
    for(const k of STAMP_KEYS){const key='$'+k;if(snap.has(key)&&STAMPS.get(key)!==snap.get(key))T.fu[k]=now}
    for(const [id,r] of Object.entries(T.routes||{})){if(!r)continue;const a=STAMPS.get('route:'+id)||{},b=snap.get('route:'+id);let ch=false;
      for(const k of new Set([...Object.keys(a),...Object.keys(b)]))if(a[k]!==b[k]){(r.fu=r.fu||{})[k]=now;ch=true}if(ch)r.u=now}}
  STAMPS=snap}
// after taking someone else's copy, what we hold now is the baseline (nothing here was edited on this phone)
function stampReset(){STAMPS=stampSnap(T)}
function save(why){
  stampTrip();T.updated=Date.now();
  try{localStorage.setItem(LS,JSON.stringify(T))}catch(e){toast('This browser is out of space for photos: remove some, or keep them as links.')}
  if(typeof SYNC!=='undefined'&&SYNC.push)SYNC.push(T);
}
// Every change goes through change(): it keeps an undo step, logs it for the others, saves and redraws.
function change(fn,log){if(T.seed)delete T.seed;
  const before=JSON.stringify(T),paid=typeof xpPaidWas==='function'?xpPaidWas():null;
  fn();const moved=fitItems(),kept=paid?xpPaidKeep(paid,log):[];
  UNDO.push({b:before,a:JSON.stringify(T),text:log&&log.text||''});if(UNDO.length>60)UNDO.shift();
  if(log)T.activity.unshift({by:ME,at:Date.now(),text:log.text,ref:log.ref||null});
  if(T.activity.length>200)T.activity.length=200;
  save();render();
  // a paid place left the plan: said after the caller's own message
  if(kept.length)setTimeout(()=>toast((kept.length===1?kept[0].ti+' stays':kept.length+' paid places stay')+' in Split: the money was spent',true),0);
  if(moved.length)toast(moved.length===1?moved[0]+' moved to No date yet':moved.length+' things moved to No date yet',true);
}
// a city made shorter: what was on a day it no longer has keeps its city and loses only its day
// (the day after the last night stays: that is the day you leave)
function fitItems(){const out=[];for(const i of T.items){if(i.dOff==null||i.city==null)continue;const c=cityById(i.city);
  if(realCity(c)&&i.dOff>c.nights){i.dOff=null;out.push(i.title||'1 thing')}}return out}
// Undo puts back only what the last change touched (each thing as it was before), so what the others changed in the meantime stays.
// A thing changed again since (by anyone) is left as it is now.
function undo(){const st=UNDO.pop();if(!st)return;const B=JSON.parse(st.b),A=JSON.parse(st.a);let n=0;
  for(const k of STAMP_LISTS){const bb=new Map((B[k]||[]).filter(x=>x&&x.id).map(x=>[x.id,x])),aa=new Map((A[k]||[]).filter(x=>x&&x.id).map(x=>[x.id,x]));
    const cur=T[k]=T[k]||[],nu=x=>{const{u,...r}=x||{};return JSON.stringify(r)};
    for(const id of new Set([...bb.keys(),...aa.keys()])){const b=bb.get(id),a=aa.get(id);if(nu(b)===nu(a))continue;const ix=cur.findIndex(x=>x&&x.id===id);
      if(a&&ix>=0&&nu(cur[ix])!==nu(a))continue;
      if(!b){if(ix>=0){cur.splice(ix,1);n++}continue}
      if(ix>=0)cur[ix]=b;else{const at=(B[k]||[]).findIndex(x=>x&&x.id===id);cur.splice(Math.min(at,cur.length),0,b)}n++}}
  for(const k of [...STAMP_KEYS,'routes']){const b=JSON.stringify(B[k]),a=JSON.stringify(A[k]);if(b===a||JSON.stringify(T[k])!==a)continue;if(B[k]===undefined)delete T[k];else T[k]=JSON.parse(b);n++}
  save();render();toast(n?'Undone'+(st.text?': '+st.text:''):'Nothing to undo: it was already changed again')}

// ---------- derived: days, dates, money ----------
const D0=()=>new Date(T.start+'T00:00:00Z');
const dateOf=n=>new Date(D0().getTime()+(n-1)*864e5);
// dates are formatted a lot (every strip cell, row and card): one formatter per style, and each answer kept
const FDF=new Map(),FDC=new Map();
const fmtDay=(n,o={weekday:'short',day:'numeric',month:'short'})=>{const ok=JSON.stringify(o),k=T.start+'|'+n+'|'+ok;let v=FDC.get(k);if(v!=null)return v;
  let f=FDF.get(ok);if(!f){f=new Intl.DateTimeFormat('en-GB',{...o,timeZone:'UTC'});FDF.set(ok,f)}v=f.format(dateOf(n));if(FDC.size>4000)FDC.clear();FDC.set(k,v);return v};
// one date form everywhere: "Tue 6 Jul" for a day (fmtDay), "5–7 Jul" for a span, "5–7 Jul · 2 nights" for a stay
const fmtSpan=(a,b)=>{const dm={day:'numeric',month:'short'};if(b==null||b===a)return fmtDay(a,dm);return fmtDay(a,{month:'short'})===fmtDay(b,{month:'short'})?fmtDay(a,{day:'numeric'})+'–'+fmtDay(b,dm):fmtDay(a,dm)+' – '+fmtDay(b,dm)};
const cityWhen=c=>{const s=cityStarts()[c.id];return c.nights>0?fmtSpan(s,s+c.nights)+' · '+c.nights+' night'+(c.nights===1?'':'s'):fmtDay(s,{day:'numeric',month:'short'})};
function cityStarts(){let d=1;const out={};for(const c of T.cities){out[c.id]=d;d+=c.nights}return out}
function tripDays(){let d=1;for(const c of T.cities)d+=c.nights;return d} // last day = the day you fly home
const cityById=id=>T.cities.find(c=>c.id===id);
function dayOfItem(i){if(i.city==null||i.dOff==null)return null;const s=cityStarts()[i.city];return s==null?null:s+i.dOff}
function cityOnDay(n){const st=cityStarts();let cur=null;for(const c of T.cities){if(st[c.id]<=n)cur=c}return cur}
// a stay has a spot of its own when it has coordinates that are not just its city's point (the same test as stayHasPlace)
function hasSpot(i){if(i.lat==null||i.lon==null||i.lat===''||i.lon==='')return false;const c=cityById(i.city);return !(c&&Math.abs(i.lat-c.lat)<1e-4&&Math.abs(i.lon-c.lon)<1e-4)}
// the chosen stay of a city (with a spot of its own on the map when spot is set)
function cityStay(c,spot){if(!c||c.travel||c.open)return null;return T.items.find(i=>i.kind==='stay'&&i.city===c.id&&(i.grp?isChosen(i):i.status!=='idea')&&(!spot||hasSpot(i)))||null}
const dayMoves=d=>T.items.filter(i=>isMove(i)&&(!i.grp||isChosen(i))&&dayOfItem(i)===d&&toMin(i.t)!=null).sort((a,b)=>toMin(a.t)-toMin(b.t));
// the day trips' trains of day d (drawn on the day's map like any train, but no move between cities)
const dayTrips=d=>T.items.filter(i=>i.trip&&(i.kind==='train'||i.kind==='flight')&&(!i.grp||isChosen(i))&&dayOfItem(i)===d&&toMin(i.t)!=null).sort((a,b)=>toMin(a.t)-toMin(b.t));
// a train or flight that leaves before 04:00 on day d (the 01:55 flight home): you leave the hotel the evening before, so that night
// is not booked (check out at midday, bags at reception, pick them up on the way out)
const NIGHT_OUT=4*60;
const nightOut=d=>dayMoves(d).some(m=>toMin(m.t)<NIGHT_OUT);
// the hotel a day starts from (where you slept the night before) and the one it ends at (where you sleep that night).
// No start after a night on a train or plane; no end when the day ends by leaving on one overnight.
function dayHomes(d,spot=true){const st=T.items.filter(i=>dayOfItem(i)===d&&!['train','flight','ride'].includes(i.kind)&&(!i.grp||isChosen(i))&&toMin(i.t)!=null);
  const lastStop=st.reduce((m,i)=>Math.max(m,toMin(i.t)),-1);let a=null,b=null;
  if(d>1){const y=cityOnDay(d-1),over=nightOut(d)||dayMoves(d-1).some(m=>{const r=typeof mvArr==='function'&&mvArr(m);return r&&r.dp>0});if(!over)a=cityStay(y,spot)}
  const mv=dayMoves(d),lm=mv[mv.length-1];
  if(lm&&toMin(lm.t)>=lastStop){const r=typeof mvArr==='function'&&mvArr(lm);b=r&&r.dp>0?null:cityStay(cityOnDay(d),spot)}else b=cityStay(cityOnDay(d),spot);
  if(nightOut(d+1))b=null;
  return {a,b}}
// the hotel a stop marked "back to the hotel" goes to: before the day's first train or flight, the one you slept in; after it, the new one.
// Before you leave it is never the next city's hotel (a morning stay with no address yet has no pin, it isn't swapped for Shanghai's)
function homeAt(d,t,spot=true){const H=dayHomes(d,spot),m=toMin(t),mv=dayMoves(d);if(mv.length&&m!=null&&m<toMin(mv[0].t))return H.a;return H.b||H.a}
function dayHome(d){return dayHomes(d).a}
// when you really reach a hotel on the day you arrive: a check-in time from before you land (the 14:00 a new stay starts with)
// counts as about an hour and a half after landing, so the day's path goes airport → hotel, not hotel → airport
// when you could be at the hotel on day d after the day's last arrival (minutes), or null when nothing gets in that day
function reachTown(d){let arr=-1;
  // the last train or flight that gets in that day: one that left that day, or the night before and lands that day
  for(const m of T.items){if(!isMove(m)||(m.grp&&!isChosen(m)))continue;const md=dayOfItem(m),r=typeof mvArr==='function'&&mvArr(m);if(md==null||!r)continue;if(md+r.dp===d)arr=Math.max(arr,r.e-1440*r.dp)}
  if(arr<0)return null;let e=arr+90;
  // the way in from the airport or station that day (the train or taxi into town, the Maglev) ends before the hotel
  for(const x of T.items){if(dayOfItem(x)!==d||isMove(x)||x.kind==='stay'||(x.grp&&!isChosen(x)))continue;const s=toMin(x.t);if(s==null||s<arr-30)continue;if(x.giMode||x.kind==='ride'||/maglev|airport|aeropuerto/i.test(x.title||''))e=Math.max(e,s+(x.dur||45)+(x.giMode?15:40))}
  return e}
function checkInAt(i){const d=dayOfItem(i),t=toMin(i.t);if(d==null||t==null)return i.t;const e=reachTown(d);if(e==null)return i.t;
  return t<e?toHHMM(Math.min(23*60+30,Math.ceil(e/5)*5)):i.t}
// a stay's short name: the hotel's own name, or for a listing with none ("Rental unit in Tokyo · ★4.42 …") the site and the area
function stayShort(i){const n=/^https?:/.test(i.title||'')?'':stayNm(i.title);if(n)return n;const l=(i.link||'')+' '+(i.title||''),h=/airbnb/i.test(l)?'Airbnb':/booking\./i.test(l)?'Booking':/trip\.com/i.test(l)?'Trip.com':'Rental';const c=cityById(i.city);return h+' · '+(i.area||(c?cityKey(c):''))}
const stayNm=t=>{const s=String(t||'').split(' · ★')[0].split(' | ')[0].trim();return /^(rental unit|vivienda|entire|private room|apartment|condo|room|habitaci[oó]n|casa|loft|home)\b/i.test(s)?'':s.slice(0,80)};
const stayStars=i=>{const m=String(i.title||'').match(/★\s?([\d.]+)/)||(i.tags||[]).join(' ').match(/([\d.]+\/10)/);return m?(m[0].startsWith('★')?'★'+m[1]:m[1]):''};
// a stay's figures for one person: its hotel nights, a night each, and the whole stay each
function stayFig(i){const c=cityById(i.city),n=c?Math.max(hotelNights(c),1):1,e=eachCost(i);return {n,each:e,night:e==null?null:e/n}}
// a walk: one outing along a road or an area, with the landmarks on it as its points. The walk itself is an entry of kind walk that holds the
// time and length; each landmark is an entry of its own carrying walk: <the walk's id>, so it keeps its place, time and photo. On the map the
// walk is one numbered stop with its route along the streets and its landmarks as small points; in the lists its landmarks sit under it.
// view: true marks a place seen only from outside; fixed: true a time that is set (a show, a ticket, the sunset)
const isWalkHead=i=>!!i&&i.kind==='walk'&&T.items.some(x=>x.walk===i.id&&x.id!==i.id);
const walkOf=i=>i&&i.walk?T.items.find(w=>w.id===i.walk&&w.kind==='walk')||null:null;
const walkKids=w=>T.items.filter(i=>i.walk===w.id&&i.id!==w.id&&(!i.grp||isChosen(i))).sort((a,b)=>(toMin(a.t)??9999)-(toMin(b.t)??9999));
const tagTxt=i=>[i.fixed?'Fixed time':'',i.view?'From outside':''].filter(Boolean).join(' · ');
// a day's stops in time order, as the map joins them: from the hotel you wake up in to the one you sleep in, with any stop back at the hotel
// on the way. Hotel entries are copies of the stay carrying hm: 'a' (start), 'in' (check in), 'back' (back at the hotel), 'b' (end)
function dayRoute(d){const H=dayHomes(d);
  let ds=T.items.filter(i=>dayOfItem(i)===d&&!['train','flight','ride'].includes(i.kind)&&(!i.grp||isChosen(i))&&(i.lat!=null||i.home)&&!isWalkHead(i)).sort((a,b)=>(toMin(a.t)??9999)-(toMin(b.t)??9999));
  ds=ds.map(i=>{if(i.home){const h=homeAt(d,i.t);return h?{...h,id:i.id,t:i.t,dur:i.dur,hm:'back',stay:h,src:i}:null}if(i.kind==='stay')return {...i,t:checkInAt(i),hm:'in',stay:i};return i}).filter(Boolean).sort((a,b)=>(toMin(a.t)??9999)-(toMin(b.t)??9999));
  if(H.a&&!(ds[0]&&ds[0].hm&&ds[0].stay.id===H.a.id&&!toMin(ds[0].t)))ds.unshift({...H.a,hm:'a',stay:H.a,t:null});
  const L=ds[ds.length-1];if(H.b&&ds.some(i=>!i.hm)&&!(L&&L.hm&&L.stay.id===H.b.id))ds.push({...H.b,hm:'b',stay:H.b,t:null});
  return ds}
// the number each stop has on the map, in time order: a walk counts once, on its first landmark; hotels and rides have none
function dayNums(d){let n=0,w=null;const m=new Map();for(const i of dayRoute(d)){if(i.hm||i.lat==null)continue;if(i.walk&&i.walk===w)continue;w=i.walk||null;m.set(i.id,++n)}return m}
// sunset on a day, where you are that evening (the city of that day), in its local time: the NOAA sunrise/sunset formula,
// with the zone's offset on that date (China +8, Japan +9; elsewhere from the longitude). Minutes from midnight, or null.
function sunsetOn(d){const c=cityOnDay(d);if(!c||c.travel||c.lat==null||c.lon==null)return null;const dt=dateOf(d),y=dt.getFullYear(),mo=dt.getMonth()+1,da=dt.getDate();
  let tz=Math.round(c.lon/15)*60;const z=typeof FTZ!=='undefined'&&FTZ[c.country];if(z)try{const u=new Date(Date.UTC(y,mo-1,da,12)),p=new Intl.DateTimeFormat('en-US',{timeZone:z,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}).formatToParts(u),g=t=>+p.find(x=>x.type===t).value;tz=Math.round((Date.UTC(g('year'),g('month')-1,g('day'),g('hour')%24,g('minute'))-u.getTime())/6e4)}catch(e){}
  const r=Math.PI/180,lat=+c.lat,lh=+c.lon/15,N=Math.floor(275*mo/9)-Math.floor((mo+9)/12)*(1+Math.floor((y-4*Math.floor(y/4)+2)/3))+da-30,t=N+(18-lh)/24,M=0.9856*t-3.289;
  let L=(M+1.916*Math.sin(M*r)+0.020*Math.sin(2*M*r)+282.634+360)%360,RA=(Math.atan(0.91764*Math.tan(L*r))/r+360)%360;RA=(RA+Math.floor(L/90)*90-Math.floor(RA/90)*90)/15;
  const sd=0.39782*Math.sin(L*r),cd=Math.cos(Math.asin(sd)),ch=(Math.cos(90.833*r)-sd*Math.sin(lat*r))/(cd*Math.cos(lat*r));if(ch>1||ch<-1)return null;
  const UT=((Math.acos(ch)/r)/15+RA-0.06571*t-6.622-lh+48)%24;return Math.round((UT*60+tz+1440)%1440)}
function dayLabel(n){const st=cityStarts();const arr=T.cities.filter(c=>st[c.id]===n&&n>1);const here=cityOnDay(n);
  if(arr.length&&n>1){const prev=T.cities[T.cities.indexOf(arr[0])-1];
    // still flying: an overnight flight that lands on a later day is the day's name
    const pf=routeFlight(prev),pa=pf&&typeof mvArr==='function'&&mvArr(pf);if(pa&&(dayOfItem(pf)||1)+pa.dp>n)return 'In the air · '+cName(prev);
    if(routeFlight(arr[arr.length-1]))return cName(arr[arr.length-1]);
    if(prev&&prev.nights>0||prev)return (prev?prev.name.replace(/ → .*/,''):'')+' → '+arr[arr.length-1].name}
  return here?cName(here):''}
// a flying day's name follows its booked flight: where it leaves from, its stops, the city it lands for.
// The stored name ('Bogotá → Beijing') is only the fallback, for before a flight is chosen.
function routeFlight(c){return c&&c.travel&&!c.open?T.items.find(i=>i.kind==='flight'&&i.city===c.id&&inPlan(i)):null}
// It names the airports' cities as people say them (Paris, not "Paris (Roissy-en-France, Val-d'Oise)"), the place it
// really lands (Beijing, even when the plan's first city is Tokyo) and home by the trip's own spelling (Bogotá).
function cName(c){const f=routeFlight(c);if(!f)return c?c.name:'';const o=T.cities[0],home=o&&o.travel?o.name.split(/\s*→\s*/)[0]:null,of=routeFlight(o);
  const ap=x=>of&&home&&x===of.from?home:String((typeof AP!=='undefined'&&AP.get(x)||{}).city||x).replace(/\s*\(.*\)$/,'');
  return [c===o&&home?home:ap(f.from),...(f.stops||[]).map(s=>ap(s.ap)),ap(f.to)].join(' → ')}
// exchange rates: live ones (fetched at most every 12 h, kept on this phone, never synced as a trip change),
// unless someone typed their own for that currency; the trip's saved rates are the fallback
let FXL={rates:{},at:0};try{FXL=JSON.parse(localStorage.getItem('trip-fx'))||FXL}catch(e){}
// not trip currencies, only guide prices and shared expenses: the live rate when there is one, else a rough one
const FXD={HKD:520,MOP:505,KRW:2.8,TWD:125,GBP:5300};
const rate=c=>c==='COP'?1:(T.fxManual&&T.fxManual[c]?T.rates[c]:FXL.rates[c]||T.rates[c]||FXD[c])||1;
const fmtRate=v=>v==null||isNaN(v)?'':v>=100?Math.round(v).toLocaleString('en-US'):(+v).toFixed(2);
function liveRates(){if(Date.now()-FXL.at<12*36e5||!navigator.onLine)return;
  const use=r=>{const out={};for(const c of [...Object.keys(T.rates),...Object.keys(FXD)])if(c!=='COP'&&r[c])out[c]=r[c];if(!Object.keys(out).length)throw 0;
    const moved=Object.keys(out).some(c=>Math.abs(out[c]/(FXL.rates[c]||1)-1)>.005);FXL={rates:out,at:Date.now()};try{localStorage.setItem('trip-fx',JSON.stringify(FXL))}catch(e){}if(moved&&typeof render==='function')render()};
  fetch('https://open.er-api.com/v6/latest/USD').then(r=>r.json()).then(j=>{const R=j.rates,o={};for(const c in R)o[c]=R.COP/R[c];use(o)})
   .catch(()=>fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/cop.json').then(r=>r.json()).then(j=>{const o={};for(const c in j.cop)o[c.toUpperCase()]=1/j.cop[c];use(o)})).catch(()=>{})}
const toCOP=(v,c)=>v==null?null:v*rate(c||'COP');
const nPeople=()=>T.people.length;
function sharers(i){return i.who&&i.who.length?i.who:T.people.map(p=>p.id)}
// cost for one person, in COP
function eachCost(i){if(i.price==null||i.price==='')return null;let v=toCOP(+i.price,i.cur);
  if(i.per==='night'){const c=cityById(i.city);v=v*(c?Math.max(hotelNights(c),1):1)/sharers(i).length}
  else if(i.per==='pnight'){const c=cityById(i.city);v=v*(c?Math.max(hotelNights(c),1):1)}
  else if(i.per==='total')v=v/sharers(i).length;
  return v}
// what a price is for, said in full: a stay's price can be a night or the whole stay, for the room or for each person
const PERS={night:'a night, whole room',pnight:'a night, each person',total:'whole stay, all of us',each:'each person'};
const perShort=i=>i.per==='night'?' a night':i.per==='pnight'?' a night each':i.per==='total'?' in all':' each';
function totalCost(i){const e=eachCost(i);return e==null?null:e*sharers(i).length}
// is this item in the plan? (options: only the chosen letter of its group)
function isChosen(i){return !!i.grp&&(T.choice[i.grp]||'A')===i.alt}
// a real city (not the flight there, not open days)
const realCity=c=>!!c&&!c.open&&!c.travel;
// "anytime": decided for a city (chosen, booked or paid) but not put on a day yet: it counts, and gets a day when you know
function anytime(i){return i.dOff==null&&!i.grp&&i.status!=='idea'&&realCity(cityById(i.city))}
// in the plan: chosen option of a group, anything with a day, or anything decided for a city without a day
function inPlan(i){if(i.grp)return isChosen(i);return dayOfItem(i)!=null||anytime(i)}
// confirmed: in the plan and decided (chosen, booked or paid)
function confirmed(i){return inPlan(i)&&(i.grp?true:i.status!=='idea')}
function counts(i){return inPlan(i)}
function groupItems(g){return T.items.filter(i=>i.grp===g)}
function altsOf(g){return [...new Set(groupItems(g).map(i=>i.alt))].sort()}
function altCost(g,a){return groupItems(g).filter(i=>i.alt===a).reduce((s,i)=>s+(eachCost(i)||0),0)}
function stInfo(i){if(i.grp)return isChosen(i)?(i.status==='booked'||i.status==='paid'?STATUS[i.status]:STATUS.chosen):STATUS.option;return STATUS[i.status]||STATUS.idea}
function stKey(i){if(i.grp&&!isChosen(i))return 'option';if(i.grp&&isChosen(i)&&!(i.status==='booked'||i.status==='paid'))return 'chosen';return i.status}

// Food, auto: allowance a day, or each meal
function foodDays(){const st=cityStarts();let cn=0,jp=0;for(const c of T.cities){if(c.travel)continue;const n=Math.max(c.nights,0)+(c===T.cities[T.cities.length-2]?1:0);if(c.country==='Japan')jp+=c.nights;else cn+=c.nights}return {cn,jp}}
// Each day in a city counts the daily allowance (or its three meals). Meals added as items are paid from the city's
// whole allowance (allowance a day x its days), so what one day leaves over covers another day in the same city; only
// what a city's meals spend beyond its whole allowance counts on top. Day totals leave meals out for the same reason.
// one daily food allowance for every city, Japan too (the group's rule: 120,000 COP a day each); perDayJp is no longer used
const foodRate=()=>{const f=T.food;return f.mode==='day'?f.perDay:f.meals.b+f.meals.l+f.meals.d};
function foodDayBudget(d){const c=cityOnDay(d);if(!c||c.travel||c.open)return 0;return foodRate()}
const foodItemCity=i=>{const d=dayOfItem(i);return d!=null?cityOnDay(d):cityById(i.city)};
const foodMeals=c=>T.items.filter(i=>(i.kind==='food'&&inPlan(i)&&sugDayOf(i)==null&&foodItemCity(i)===c)||(sugCounts(i)&&cityOnDay(sugDayOf(i))===c)).reduce((a,i)=>a+(eachCost(i)||0),0);
function foodCityBase(c){let s=0;for(let d=1;d<=tripDays();d++)if(cityOnDay(d)===c)s+=foodDayBudget(d);return s}
// a food suggestion: an idea kept off the itinerary, with the day and time it would fit (sugDOff, sugT); it costs nothing until put on its day
function sugDayOf(i){if(i.city==null||i.sugDOff==null||i.sugDOff===''||i.dOff!=null)return null;const s=cityStarts()[i.city];return s==null?null:s+(+i.sugDOff)}
const daySugs=d=>T.items.filter(i=>i.status==='idea'&&sugDayOf(i)===d).sort((a,b)=>(toMin(a.sugT)??9999)-(toMin(b.sugT)??9999));
// a food suggestion counts in the food budget unless its box is unticked (sugOn false). Suggestions that are options for
// one meal (the same group, or else the same day and time) count one at a time: the group's chosen one, else the first,
// until another is ticked (sugOn true)
const sugSlot=i=>i.grp||('t'+(i.sugT||''));
function sugCounts(i){if(i.kind!=='food'||i.status!=='idea')return false;const d=sugDayOf(i);if(d==null)return false;if(i.sugOn===true)return true;if(i.sugOn===false)return false;
  const ch=i.grp&&T.choice[i.grp];if(ch)return i.alt===ch;
  const f=daySugs(d).find(x=>x.kind==='food'&&x.sugOn!==false&&sugSlot(x)===sugSlot(i));return f===i}
// what a day's planned meals spend (ideas not on a day are suggestions and do not count until put on one)
const foodDayMeals=d=>T.items.filter(i=>(i.kind==='food'&&inPlan(i)&&sugDayOf(i)==null&&dayOfItem(i)===d)||(sugCounts(i)&&sugDayOf(i)===d)).reduce((a,i)=>a+(eachCost(i)||0),0);
const foodCityOver=c=>realCity(c)?Math.max(0,foodMeals(c)-foodCityBase(c)):0;
const foodOverAll=()=>T.cities.filter(realCity).reduce((a,c)=>a+foodCityOver(c),0)+T.items.filter(i=>i.kind==='food'&&inPlan(i)&&!realCity(foodItemCity(i))).reduce((a,i)=>a+(eachCost(i)||0),0);
// a day's cost: its items, leaving meals out (they come from the city's food allowance)
const dayItemsCost=(its,d)=>its.filter(i=>inPlan(i)&&i.kind!=='food').reduce((a,i)=>a+(eachCost(i)||0),0);
function foodEach(){const {cn,jp}=foodDays(),base=(cn+jp)*foodRate();
  return base+foodOverAll()}
// Stays: chosen stay items, else the city's typical rate (an estimate shown as such)
// A night's stay differs by city, not only by country. The group sets a typical price per country (Settings);
// each city is that times how dear it usually is against the rest of its country (an estimate: Tokyo and Kyoto
// above Japan's, Osaka and Hiroshima below; Shanghai and Hong Kong above China's, Chengdu and Chongqing below).
// A price set for the city itself (in Compare stays) wins.
const STAY_X={Tokyo:1.25,Kyoto:1.2,Hakone:1.3,Nikko:.9,Kamakura:1.1,Osaka:.9,Nara:.85,Kobe:.9,Nagoya:.85,Kanazawa:.85,Takayama:.85,Hiroshima:.8,Fukuoka:.8,Sapporo:.85,Okinawa:1,
  'Hong Kong':2,Macau:1.4,Shanghai:1.3,Beijing:1.2,Hangzhou:1.05,Suzhou:.95,Shenzhen:1,Guangzhou:.95,Chengdu:.8,Chongqing:.75,"Xi'an":.8,Guilin:.7,Yangshuo:.7,Zhangjiajie:.7,Kunming:.75,Lijiang:.8};
const cityKey=c=>String(c.name||'').split(' · ')[0];
function stayRateOf(c){const k=cityKey(c),own=T.stayRate[k];if(typeof own==='number')return own;return Math.round((T.stayRate[c.country]||150000)*(STAY_X[k]||1)/1000)*1000}
// the nights a city's hotel is paid for: its nights, less any spent on an overnight train or plane that leaves from it
// (Shanghai's last night is on the sleeper to Shenzhen, so its hotel is 4 nights of 5)
// and less the last night when you leave for a train or flight before 04:00 the next morning (Beijing's 01:55 flight home)
function hotelNights(c){if(!c||c.travel)return 0;const s=cityStarts()[c.id];let n=c.nights;for(let d=s;d<s+c.nights;d++)if(dayMoves(d).some(m=>{const r=typeof mvArr==='function'&&mvArr(m);return r&&r.dp>0&&m.city===c.id}))n--;
  if(c.nights>0&&nightOut(s+c.nights))n--;return Math.max(0,n)}
const lastNightOut=c=>!!c&&!c.travel&&c.nights>0&&nightOut(cityStarts()[c.id]+c.nights);
const trainNights=c=>c&&!c.travel?c.nights-hotelNights(c)-(lastNightOut(c)?1:0):0;
function stayEach(c){if(c.travel||!c.nights)return {v:0,est:false};const st=T.items.filter(i=>i.kind==='stay'&&i.city===c.id&&isChosen(i));
  if(st.length)return {v:st.reduce((s,i)=>s+(eachCost(i)||0),0),est:false};return {v:hotelNights(c)*stayRateOf(c),est:true}}
// Getting into a city: the planned train/flight items that arrive there, else a reference fare from the loaded tables
// a day trip by train (trip: a train out of the city and back the same day, e.g. Chongqing → Wulong): it is no leg between cities,
// so it never counts as getting to a city, never moves the hotel and costs like any other stop of the day
const isMove=i=>(i.kind==='train'||i.kind==='flight')&&!i.trip;
// A train or flight is filed under the city it leaves from (it is on that city's last day), but it is the way INTO
// the city it goes to: Tokyo → Osaka is how you reach Osaka. So each move counts for the first city at or after
// the one it is filed under whose name matches where it goes (its station or airport, else the end of its title).
// The flights out and home stay with their travel days.
function moveDest(i){const S=typeof STA!=='undefined'&&STA.get&&STA.get(i.to),A=typeof AP!=='undefined'&&AP.get(i.to);
  return [S&&S.city,A&&A.city,String(i.title||'').split(/\s*→\s*/).pop()].filter(Boolean).map(x=>x.split(/[ (]/)[0].toLowerCase())}
function moveLegCity(i){const c0=cityById(i.city);if(!c0||c0.travel)return i.city;const ds=moveDest(i);if(!ds.length)return i.city;
  const hit=x=>x.name.split(' · ').some(n=>{n=n.toLowerCase();return ds.some(d=>d===n||d.startsWith(n)||n.startsWith(d))});
  if(hit(c0))return i.city;const k=T.cities.indexOf(c0),m=T.cities.slice(k+1).find(x=>!x.travel&&!x.open&&hit(x));return m?m.id:i.city}
function legInto(c){const its=T.items.filter(i=>isMove(i)&&inPlan(i)&&moveLegCity(i)===c.id);
  if(its.length){const pr=its.filter(i=>i.price!=null&&i.price!=='');const v=pr.reduce((s,i)=>s+(eachCost(i)||0),0);
    if(pr.length)return {v,items:its,label:its.map(i=>i.title).join(' + '),min:its.reduce((s,i)=>s+(i.dur||0),0),est:false,mode:its[0].kind};
    const CS=T.cities.filter(x=>!x.open),prev=CS[CS.indexOf(c)-1];const f=prev&&!prev.travel&&!c.travel&&refFare(prev,c);
    return f?{v:f.cop,items:its,label:f.label,est:true,min:f.min,mode:f.mode}:{v:null,items:its,label:'not priced yet',est:false,mode:its[0].kind}}
  const idx=T.cities.indexOf(c),prev=T.cities[idx-1];if(!prev||prev.travel||c.travel)return {v:null,items:[],label:c.travel?'not priced yet':'',est:true};
  const f=refFare(prev,c);return f?{v:f.cop,items:[],label:f.label,est:true,min:f.min,mode:f.mode}:{v:null,items:[],label:'no fare yet',est:true}}
function refFare(a,b){const sa=CITY_STA[a.name],sb=CITY_STA[b.name];const pr=x=>(x[0]===sa&&x[1]===sb)||(x[0]===sb&&x[1]===sa);
  const r=sa&&sb&&FARES.find(pr);const t=sa&&sb&&(ETA[sa+'-'+sb]||ETA[sb+'-'+sa]);
  if(r)return {cop:toCOP(r[2],r[3]),cur:r[3],amt:r[2],label:'Train '+(r[5]||(r[3]==='JPY'?'Shinkansen':'G'))+' · '+(t?durTxt(t):'')+' · '+r[2].toLocaleString()+' '+r[3],min:t,mode:'train'};
  if(a.country===b.country&&a.lat){const d=km(a,b);if(a.country==='China'&&d<1500){const amt=Math.round(d*.5/5)*5;return {cop:toCOP(amt,'CNY'),label:'Train · ≈ '+Math.round(d)+' km · rough estimate',min:Math.round(d/250*60),mode:'train'}}
    if(a.country==='Japan'&&d<1000){const amt=Math.round(d*33/10)*10;return {cop:toCOP(amt,'JPY'),label:'Shinkansen · ≈ '+Math.round(d)+' km · rough estimate',min:Math.round(d/220*60),mode:'train'}}}
  if(a.lat){const d=km(a,b);return {cop:Math.round((250000+d*180)/1000)*1000,label:'Flight · ≈ '+Math.round(d)+' km · rough estimate',min:Math.round(d/700*60+90),mode:'flight'}}
  return null}
// Whole trip for one person (ME): moves between cities, stays, food, and everything else in the plan
function tripEach(who=ME){const r={moves:0,stays:0,food:foodEach(),other:0,est:0,unpriced:0,metro:0};
  for(const c of T.cities){const L=legInto(c);if(L.v!=null){if(L.est)r.est+=L.v;else r.moves+=L.v}else if(!L.est||c.travel)r.unpriced++;
    r.stays+=stayEach(c).v}
  for(const i of T.items){if(!inPlan(i)||isMove(i)||i.kind==='stay'||i.kind==='food')continue;if(!sharers(i).includes(who))continue;const e=eachCost(i);if(e==null){r.unpriced++;continue}r.other+=e}
  // the metro rides between the day's stops, at their single fares (metro.js): one ride a person, shared by nobody
  r.metro=typeof metroEach==='function'?metroEach():0;
  r.total=r.moves+r.stays+r.food+r.other+r.est+r.metro;return r}
function confirmedEach(who=ME){return T.items.filter(i=>confirmed(i)&&sharers(i).includes(who)).reduce((s,i)=>s+(eachCost(i)||0),0)}
// ---------- days without a city yet: "open" blocks, and putting a city on any day ----------
const isOpen=c=>!!(c&&c.open);
function openBlock(n){return {id:'open-'+uid(),name:'Open days',country:'',lat:null,lon:null,nights:n,color:'#D1D5DB',open:true,travel:true,budget:null}}
// city k ([name,country,lat,lon] or a trip city to repeat) from day `day` for `m` nights; null clears those days back to open
function setCityAt(day,k,m){const C0=T.cities,st=cityStarts();const first=C0.findIndex(c=>!c.fixed),last=C0.length-1-[...C0].reverse().findIndex(c=>!c.fixed);
  let head=C0.slice(0,first),tail=C0.slice(last+1);if(first<0){const hi=C0.findIndex(c=>c.fixed&&c.nights===0&&C0.indexOf(c)>0);head=hi<0?C0:C0.slice(0,hi);tail=hi<0?[]:C0.slice(hi)}
  const d0=head.reduce((a,c)=>a+c.nights,1);if(day<d0){toast('Day '+day+' is the flight there');return false}
  // one slot per night from d0
  let slots=[];for(const c of C0.slice(head.length,C0.length-tail.length))for(let j=0;j<c.nights;j++)slots.push(c.open?null:c);
  const at=day-d0;while(slots.length<at+m)slots.push(null);
  const before=at>0?slots[at-1]:null,after=slots[at+m]||null;
  let ref=null;if(k){const nm=Array.isArray(k)?k[0]:k.name;ref=[before,after].find(c=>c&&!c.open&&c.name===nm)||(Array.isArray(k)?null:(C0.includes(k)&&!slots.slice(0,at).concat(slots.slice(at+m)).includes(k)?k:null));
    if(!ref){const kk=Array.isArray(k)?k:[k.name,k.country,k.lat,k.lon];const used=new Set(C0.map(c=>c.color));ref={id:uid(),name:kk[0],country:kk[1],lat:kk[2],lon:kk[3],nights:0,color:CCOL.find(c=>!used.has(c))||CCOL[C0.length%CCOL.length],budget:null}}}
  const OPEN={};for(let j=at;j<at+m;j++)slots[j]=ref||OPEN;
  slots=slots.map(s=>s||OPEN);
  // where each item was, by day
  const dayOf=new Map(T.items.map(i=>[i,dayOfItem(i)]));
  // compress the slots back into cities
  const mid=[],seen=new Set();for(let j=0;j<slots.length;){const s=slots[j];let e=j;while(e+1<slots.length&&slots[e+1]===s)e++;const n=e-j+1;
    if(s===OPEN||s.open)mid.push(openBlock(n));else if(seen.has(s))mid.push({...s,id:uid(),nights:n});else{seen.add(s);s.nights=n;mid.push(s)}j=e+1}
  // open blocks side by side become one
  const out=[];for(const c of mid){const p=out[out.length-1];if(p&&p.open&&c.open)p.nights+=c.nights;else out.push(c)}
  T.cities=[...head,...out,...tail];const ns=cityStarts();
  for(const [i,d] of dayOf){if(d==null||i.city==null)continue;const own=T.cities.find(c=>c.id===i.city);
    if(own&&d>=ns[own.id]&&d<ns[own.id]+Math.max(1,own.nights)){i.dOff=d-ns[own.id];continue}
    const here=cityOnDay(d);if(here&&!here.open&&!here.travel&&(!own||here.name===own.name)){i.city=here.id;i.dOff=d-ns[here.id]}else{i.dOff=null;if(!own)i.city=null}}
  return ref}

// a flight with stops is one booking: legs saved apart by older versions are joined into the first one
function foldLegs(L){const r=L[0],d0=dayOfItem(r)||1;const dd=x=>dayOfItem(x)||d0;const tz=(c,d)=>(typeof fTz==='function'?fTz(c,d):0)||0;
  const okT=L.every(x=>x.t&&x.dur);const abs=x=>dd(x)*1440+toMin(x.t)-tz(x.from,dd(x));const s0=okT?abs(r):0;const stops=[];let end=okT?s0+r.dur:0;
  for(let k=1;k<L.length;k++){const x=L[k],pv=L[k-1];if(okT){const pe=abs(pv)+pv.dur,loc=pe+tz(x.from,dd(x));stops.push({ap:x.from,arr:toHHMM(((loc%1440)+1440)%1440),dep:x.t,dArr:Math.floor(loc/1440)-d0,dDep:dd(x)-d0});end=abs(x)+x.dur}
    else stops.push({ap:x.from,arr:'',dep:x.t||'',dArr:0,dDep:dd(x)-d0})}
  const fn=L.map(x=>x.tkOf?(x.sub||''):(x.sub||''));const sameCur=L.every(x=>(x.cur||'COP')===(r.cur||'COP'));const pr=L.map(x=>x.price).filter(v=>v!=null&&v!=='');
  r.to=L[L.length-1].to;r.title=r.title.split(' → ')[0]+' → '+(L[L.length-1].title.split(' → ')[1]||apCity(r.to));r.dur=okT?end-s0:L.reduce((a,x)=>a+(x.dur||0),0);r.stops=stops;r.fnos=fn;r.sub=fn.filter(Boolean).join(' · ');
  if(pr.length)r.price=sameCur?pr.reduce((a,v)=>a+ +v,0):L.reduce((a,x)=>a+(eachCost(x)||0),0),r.cur=sameCur?(r.cur||'COP'):'COP';
  for(const x of L.slice(1)){r.comments=(r.comments||[]).concat(x.comments||[]);r.votes=[...new Set([...(r.votes||[]),...(x.votes||[])])]}delete r.tkOf}
function mergeTickets(){if(typeof AP==='undefined'||AP.size<500)return false;const fl=T.items.filter(i=>i.kind==='flight');const used=new Set(),groups=[];
  for(const r of fl){if(used.has(r.id)||r.tkOf)continue;const L=[r];let cur=r;
    for(;;){const nx=fl.find(x=>!used.has(x.id)&&x!==cur&&!L.includes(x)&&x.from===cur.to&&((x.tkOf&&x.tkOf===r.id)||(!x.tkOf&&!r.src&&!x.src&&!r.stops&&!x.stops&&x.by===r.by&&x.at&&cur.at&&x.at>cur.at&&x.at-cur.at<=60&&(x.grp||'')===(r.grp||'')&&(x.alt||'')===(r.alt||'')&&+x.price===+r.price)));if(!nx)break;L.push(nx);cur=nx}
    if(L.length>1){L.forEach(x=>used.add(x.id));groups.push(L)}}
  if(!groups.length)return false;
  change(()=>{for(const L of groups){foldLegs(L);const gone=new Set(L.slice(1).map(x=>x.id));T.items=T.items.filter(x=>!gone.has(x.id))}},{text:'joined '+groups.length+' flight'+(groups.length>1?'s':'')+' with stops into one booking',fold:1});return true}
