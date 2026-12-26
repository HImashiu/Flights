// ---------- Search: the trip and every place in the guide, forgiving of typos, by name, local name, kind, dish or area ----------
// One box finds what is already in the trip and every place the guide knows (the editors' picks first), and adds a place to the
// day in view, or to its city's ideas, in one tap. With nothing typed it shows the best places near the day's stops.
const fNorm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9぀-ヿ㐀-鿿]+/g,' ').trim();
// what people type for a kind of place, and the words that mean it in the guide
const FSYN={ramen:['ramen','tsukemen','shoyu','tonkotsu'],noodle:['noodle','noodles','ramen','udon','soba','mian','biangbiang'],noodles:['noodle','ramen','udon','soba','mian'],
  sushi:['sushi','omakase','sashimi'],hotpot:['hotpot','hot pot','huoguo'],dumpling:['dumpling','dumplings','xiaolongbao','jiaozi','gyoza','bao','shengjian'],dumplings:['dumpling','xiaolongbao','jiaozi','gyoza','bao'],
  duck:['duck','roast duck'],bbq:['bbq','barbecue','yakiniku','skewer','chuan'],coffee:['coffee','cafe','roastery'],cafe:['cafe','coffee'],tea:['tea','teahouse','matcha'],
  bar:['bar','cocktail','izakaya','pub','speakeasy','beer'],bars:['bar','cocktail','izakaya','pub'],rooftop:['rooftop','sky bar','skybar','terrace','top floor'],
  market:['market','bazaar','food street','snack street','night market'],night:['night','after dark','neon','bar','show','lit'],
  temple:['temple','shrine','pagoda','monastery','buddhist'],shrine:['shrine','temple','torii'],view:['view','views','observation','observatory','deck','skyline','lookout','panorama'],
  park:['park','garden','gardens','nature'],garden:['garden','gardens','park'],museum:['museum','gallery','exhibition'],art:['art','gallery','museum','teamlab'],
  shopping:['shopping','mall','market','store','shop','street'],shop:['shop','store','mall','market'],cheap:['cheap','budget','street food','snack'],
  breakfast:['breakfast','morning'],lunch:['lunch'],dinner:['dinner'],panda:['panda','pandas'],wall:['wall','great wall'],hike:['hike','hiking','trail','walk']};
const FKIND={food:'food',eat:'food',restaurant:'food',restaurants:'food',night:'night',bar:'night',bars:'night',temple:'temple',temples:'temple',shrine:'temple',
  museum:'museum',museums:'museum',view:'view',views:'view',nature:'nature',park:'nature',shop:'shop',shopping:'shop',walk:'walk',walks:'walk',hotel:'hotel',stay:'hotel',gem:'gem',gems:'gem'};
// what is typed in Chinese or Japanese for a dish or a kind of place, in the words the guide uses
const FCJK={'拉面':'ramen','ラーメン':'ramen','らーめん':'ramen','面':'noodle','麺':'noodle','小笼包':'xiaolongbao','小籠包':'xiaolongbao','饺子':'dumpling','餃子':'dumpling','ギョーザ':'dumpling',
  '火锅':'hotpot','火鍋':'hotpot','烤鸭':'duck','北京烤鸭':'duck','寿司':'sushi','すし':'sushi','鮨':'sushi','夜市':'night market','市场':'market','市場':'market','寺':'temple','神社':'shrine','公园':'park','公園':'park',
  '博物馆':'museum','博物館':'museum','美术馆':'art','美術館':'art','酒吧':'bar','居酒屋':'izakaya','咖啡':'coffee','カフェ':'cafe','茶':'tea','天妇罗':'tempura','天ぷら':'tempura','うどん':'udon','そば':'soba',
  '烧烤':'bbq','焼肉':'yakiniku','串':'skewer','长城':'great wall','故宫':'forbidden city','兵马俑':'terracotta','熊猫':'panda','外滩':'bund','浅草寺':'senso ji','渋谷':'shibuya','新宿':'shinjuku','道頓堀':'dotonbori'};
// edit distance, stopped early once it is over the limit
function fLev(a,b,max){if(Math.abs(a.length-b.length)>max)return max+1;let p=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const c=[i];let lo=i;for(let j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(c[j]<lo)lo=c[j]}if(lo>max)return max+1;p=c}return p[b.length]}
// each place's words, worked out once
const FIX=new Map();
function fIdx(p){let x=FIX.get(p);if(x)return x;const c=GD.C[p.c];
  x={n:fNorm(p.n),nw:fNorm(p.n).split(' '),lo:String(p.lo||'')+' '+String(p.zh||''),a:fNorm(p.a),cu:fNorm(p.cu),k:p.k,kl:fNorm((GK[p.k]||[''])[0]),y:fNorm(p.y),c:fNorm(c&&c.n)};
  x.yw=x.y.split(' ');FIX.set(p,x);return x}
// how well one typed word fits a place: 0 is not at all
function fTok(t,x,last){const cjk=/[぀-ヿ㐀-鿿]/.test(t);if(cjk){if(x.lo.includes(t)||x.n.includes(t))return 10;const en=FCJK[t];return en?Math.min(...en.split(' ').map(w=>fTok(w,x,false))):0}
  let s=0;const pre=w=>w.startsWith(t);
  if(x.nw.some(pre))s=Math.max(s,10);else if(x.n.includes(t))s=Math.max(s,7);
  if(x.cu&&(x.cu.includes(t)))s=Math.max(s,7);
  if(FKIND[t]===x.k||x.kl.startsWith(t))s=Math.max(s,6);
  if(x.a&&x.a.split(' ').some(pre))s=Math.max(s,5);
  if(x.c&&x.c.split(' ').some(pre))s=Math.max(s,3);
  const syn=FSYN[t];if(syn&&syn.some(w=>x.n.includes(w)||x.cu.includes(w)))s=Math.max(s,6);else if(syn&&syn.some(w=>x.y.includes(w)))s=Math.max(s,3);
  if(!s&&t.length>=3&&x.yw.some(w=>last?w.startsWith(t):w===t))s=2;
  // a typo: one letter off in a word of four or more, two in a long one
  if(!s&&t.length>=4){const m=t.length>=7?2:1;if(x.nw.some(w=>fLev(t,w,m)<=m))s=6;else if(x.cu&&x.cu.split(' ').some(w=>fLev(t,w,m)<=m))s=5;
    // a near miss on the start of a longer word ranks last: "ramn" is ramen before it is Rainbow Bridge
    else if(last&&x.nw.some(w=>w.length>t.length&&fLev(t,w.slice(0,t.length),m)<=m))s=2;if(s)fTok.fz=1}
  return s}
// the day in view: its stops with a position, for "near" and for a one-tap add
function fDay(){const d=UI.day,c=d&&cityOnDay(d);if(!c||c.travel)return null;return {d,c,stops:T.items.filter(i=>i.lat!=null&&dayOfItem(i)===d&&!['train','flight','ride'].includes(i.kind))}}
function fNear(p,D){if(!D||!D.stops.length)return null;let b=null;for(const i of D.stops){const k=km(gLL(p),i);if(!b||k<b.k)b={k,i}}return b}
function fSearch(q){if(!GD)return [];const toks=fNorm(q).split(' ').filter(Boolean);if(!toks.length)return [];const D=fDay();const out=[];
  for(const p of GD.places){if(!p.ll)continue;const x=fIdx(p);let s=0,ok=true;fTok.fz=0;
    for(let i=0;i<toks.length;i++){const v=fTok(toks[i],x,i===toks.length-1);if(!v){ok=false;break}s+=v}
    if(!ok)continue;const c=GD.C[p.c],inTrip=c&&T.cities.some(t=>!t.travel&&km(t,gLL(p))<70);
    s+=(p.ed?8:0)+(p.rk?Math.max(0,5-p.rk*.3):0)-(p.dm?6:0)+(inTrip?6:-12)-(p.k==='hotel'&&!toks.some(t=>FKIND[t]==='hotel')?9:0);const nr=fNear(p,D);if(nr&&nr.k<1.5)s+=4-nr.k*2;
    out.push({p,s,nr,fz:fTok.fz})}
  // a near miss ("famen" for "ramen") only counts when the words as typed find too little
  const exact=out.filter(r=>!r.fz);return (exact.length>=3?exact:out).sort((a,b)=>b.s-a.s).slice(0,40)}
// with nothing typed: the editors' best places around the day's stops that are not in the trip yet
function fAround(){const D=fDay();if(!GD||!D||!D.stops.length)return null;const L=[];
  for(const p of GD.places){if(!p.ll||p.dm||p.k==='hotel'||gIn(p))continue;const nr=fNear(p,D);if(!nr||nr.k>1.2)continue;L.push({p,nr,s:(p.ed?10:0)+(p.rk?Math.max(0,6-p.rk*.4):0)+(p.sw?0:3)-nr.k*3})}
  return {D,L:L.sort((a,b)=>b.s-a.s).slice(0,8)}}
const fDist=k=>k<1?Math.round(k*1000/50)*50+' m':k.toFixed(1)+' km';
function fRow({p,nr}){const on=gIn(p),c=GD.C[p.c],q=typeof dPrice==='function'?dPrice(p):null,D=fDay(),here=D&&exNear(gLL(p))===D.c;
  const meta=[(GK[p.k]||['Place'])[0]+(p.cu?' · '+p.cu:''),p.a,c&&c.n,q?dPriceTxt(q):'',nr&&nr.k<3?fDist(nr.k)+' from '+nr.i.title:''].filter(Boolean).map(esc).join(' · ');
  return `<div class="pres fres" data-act="fgo" data-g="${p.id}">${p.img?`<img src="${esc(gImg(p.img,250))}" alt="" loading="lazy" decoding="async" data-ic="${(GK[p.k]||['','pin'])[1]}">`:`<span class="fnone">${ic((GK[p.k]||['','pin'])[1],16,2)}</span>`}
    <span class="ftx"><b>${esc(p.n)}</b><small>${p.ed?`<em>Editor’s pick</em> · `:''}${meta}</small></span>
    <button class="ib fadd${on?' on':''}" data-act="fadd" data-g="${p.id}" aria-label="${on?'In the trip':here?'Add to day '+D.d:'Save as an idea'}" title="${on?'In the trip':here?'Add to day '+D.d:'Save to '+esc(c?c.n:'ideas')}">${ic(on?'check':'plus',16,2.6)}</button></div>`}
function fBody(){const q=(UI.gq||'').trim(),ql=q.toLowerCase();
  const items=q?T.items.filter(i=>fNorm(i.title+' '+(i.sub||'')+' '+(i.note||'')).includes(fNorm(q))).slice(0,6):[];
  const P=q?fSearch(q):[],A=!q&&fAround();
  const its=items.map(i=>`<div class="pres" data-item="${i.id}">${kc(i)}<small style="margin-left:auto">${dayOfItem(i)?'Day '+dayOfItem(i):'No date'} · ${esc((cityById(i.city)||{name:''}).name)}</small></div>`).join('');
  if(!GD)gdLoad();
  return `${its?`<div class="sl">In the trip</div>${its}`:''}
    ${P.length?`<div class="sl">Places</div>${P.map(fRow).join('')}`:''}
    ${q&&!its&&!P.length?`<div class="empty"><b>Nothing found for “${esc(q)}”</b>Try a kind of place (ramen, rooftop bar, night market), an area or the name in Chinese or Japanese.</div>`:''}
    ${A&&A.L.length?`<div class="sl">Near your stops on ${esc(fmtDay(A.D.d,{weekday:'short',day:'numeric',month:'short'}))}</div>${A.L.map(fRow).join('')}`:''}
    ${!q&&!(A&&A.L.length)?`<div class="k">Type a place, a dish, a kind of place or an area: ramen, rooftop bar, night market, Shibuya, 小笼包.</div>`:''}`}
Object.assign(ACT,{
  // a found place, in one tap: onto the day in view when it is in that day's city, else into its city's ideas
  fadd:(t,e)=>{e&&e.stopPropagation();const p=GD&&GD.P[t.dataset.g];if(!p)return;if(gIn(p)){toast('Already in the trip');return}
    const D=fDay(),here=D&&exNear(gLL(p))===D.c,it=gItem(p);
    // at the place's own time of day: a bar at night, breakfast in the morning, the first free slot from then
    if(here){it.t=freeSlot(D.d,it.dur,it.id,{am:9*60,pm:13*60,eve:18*60,night:20*60+30}[p.w]||9*60);placeOnDay(it,D.d)}
    change(()=>T.items.push(it),{text:(here?'added '+p.n+' to day '+D.d:'saved '+p.n+' from search'),ref:it.id});
    toast(here?p.n+' is on '+fmtDay(D.d,{weekday:'short',day:'numeric',month:'short'})+(it.t?' at '+it.t:''):'Saved to '+((cityById(it.city)||{}).name||'ideas'),true);const r=$('#fres');if(r)r.innerHTML=fBody()},
  // open the place in Explore, its city's guide behind it
  fgo:t=>{const p=GD&&GD.P[t.dataset.g];if(!p)return;UI.ex=true;UI.view='map';UI.xd='p:'+p.id;UI.xc=(GD.C[p.c]||{}).co;UI.xg=p.c;UI.xt='best';ACT.mclose();render();setTimeout(()=>{gShow(true);gFit();drawMap()},80)}});
