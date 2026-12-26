// ---------- prices to Excel ----------
// The trip sheet's prices as an .xlsx file, built here with no library: a small writer (XL) that zips a few XML parts, and
// the workbook (xlPriceBook): Summary (totals, by kind, by city, the rates), By day, Detail (one row a cost, with its price in
// its own money, the rate and who shares it) and Not counted (ideas and options left out of the totals). Every total is a
// formula over Detail, so a changed rate or price in the file updates the rest; the values the app worked out are stored with
// the formulas, so the file shows the same numbers as the sheet even where nothing recalculates (previews, phones).

// ---- the writer ----
const XL=(()=>{
  const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
  const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
  // a zip with every part stored as it is (no compression): small enough here, and any spreadsheet opens it
  function zip(files){const enc=new TextEncoder(),parts=[],cd=[];let off=0;const d=new Date(),
      tm=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1),dt=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();
    for(const [name,text] of files){const nb=enc.encode(name),data=enc.encode(text),crc=crc32(data);
      const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);
      h.setUint16(10,tm,true);h.setUint16(12,dt,true);h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,nb.length,true);h.setUint16(28,0,true);
      parts.push(new Uint8Array(h.buffer),nb,data);
      const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);
      c.setUint16(12,tm,true);c.setUint16(14,dt,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,nb.length,true);
      c.setUint32(42,off,true);cd.push(new Uint8Array(c.buffer),nb);off+=30+nb.length+data.length}
    const cdLen=cd.reduce((a,x)=>a+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);
    e.setUint32(12,cdLen,true);e.setUint32(16,off,true);return new Blob([...parts,...cd,new Uint8Array(e.buffer)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
  const x=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
  const colL=n=>{let s='';n++;while(n){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=(n-m-1)/26}return s};
  const ref=(r,c)=>colL(c)+(r+1);
  // styles: each distinct look gets one cellXfs entry; a look is {b,i,sz,col,fill,fmt,h,wrap,bt,bb}
  function styles(){const fonts=[],fills=['<fill><patternFill patternType="none"/></fill>','<fill><patternFill patternType="gray125"/></fill>'],borders=['<border><left/><right/><top/><bottom/><diagonal/></border>'],fmts=[],xfs=[],seen=new Map();
    const idx=(arr,s)=>{let i=arr.indexOf(s);if(i<0){arr.push(s);i=arr.length-1}return i};const rgb=c=>'FF'+c.replace('#','').toUpperCase();
    fonts.push('<font><sz val="11"/><color rgb="FF111827"/><name val="Calibri"/><family val="2"/></font>');
    const get=st=>{st=st||{};const k=JSON.stringify(st);if(seen.has(k))return seen.get(k);
      const fo=idx(fonts,`<font>${st.b?'<b/>':''}${st.i?'<i/>':''}<sz val="${st.sz||11}"/><color rgb="${rgb(st.col||'#111827')}"/><name val="Calibri"/><family val="2"/></font>`);
      const fi=st.fill?idx(fills,`<fill><patternFill patternType="solid"><fgColor rgb="${rgb(st.fill)}"/><bgColor indexed="64"/></patternFill></fill>`):0;
      const ln=c=>c?`<color rgb="${rgb(c)}"/>`:'';const bo=st.bt||st.bb?idx(borders,`<border><left/><right/>${st.bt?`<top style="thin">${ln(st.bt)}</top>`:'<top/>'}${st.bb?`<bottom style="thin">${ln(st.bb)}</bottom>`:'<bottom/>'}<diagonal/></border>`):0;
      const nf=st.fmt?164+idx(fmts,st.fmt):0;
      const al=st.h||st.wrap||st.v?`<alignment${st.h?` horizontal="${st.h}"`:''} vertical="${st.v||'center'}"${st.wrap?' wrapText="1"':''}${st.ind?` indent="${st.ind}"`:''}/>`:'<alignment vertical="center"/>';
      xfs.push(`<xf numFmtId="${nf}" fontId="${fo}" fillId="${fi}" borderId="${bo}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${al}</xf>`);
      seen.set(k,xfs.length-1);return xfs.length-1};
    get({});
    const xml=()=>`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">`+
      (fmts.length?`<numFmts count="${fmts.length}">${fmts.map((f,i)=>`<numFmt numFmtId="${164+i}" formatCode="${x(f)}"/>`).join('')}</numFmts>`:'')+
      `<fonts count="${fonts.length}">${fonts.join('')}</fonts><fills count="${fills.length}">${fills.join('')}</fills><borders count="${borders.length}">${borders.join('')}</borders>`+
      `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs>`+
      `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
    return {get,xml}}
  // a sheet: {name, cols:[width…], rows:[[cell…]], heights:{row:h}, merges:['B2:F2'], freeze:{r,c}, filter:'A4:S90', lists:[{ref,items}], grid:false, tab:'#hex'}
  // a cell: null, a value, or {v, f (formula without =), s (look)}; a formula keeps v as its stored result
  function sheetXml(S,st){const rows=S.rows.map((row,r)=>{if(!row)return '';const cs=row.map((c,k)=>{if(c==null||c==='')return '';
        const o=typeof c==='object'&&!(c instanceof Date)?c:{v:c},s=st.get(o.s),a=` r="${ref(r,k)}"${s?` s="${s}"`:''}`,v=o.v;
        if(o.f!=null){const num=typeof v==='number'&&isFinite(v);return `<c${a}${num||v==null?'':' t="str"'}><f>${x(o.f)}</f>${v==null?'':`<v>${num?v:x(v)}</v>`}</c>`}
        if(v==null||v==='')return s?`<c${a}/>`:'';
        if(typeof v==='number')return isFinite(v)?`<c${a}><v>${v}</v></c>`:'';
        return `<c${a} t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`}).join('');
      const h=S.heights&&S.heights[r];return `<row r="${r+1}"${h?` ht="${h}" customHeight="1"`:''}>${cs}</row>`}).join('');
    const w=Math.max(1,...S.rows.map(r=>r?r.length:0)),dim=`A1:${ref(Math.max(0,S.rows.length-1),w-1)}`;
    const fz=S.freeze?`<pane${S.freeze.c?` xSplit="${S.freeze.c}"`:''}${S.freeze.r?` ySplit="${S.freeze.r}"`:''} topLeftCell="${ref(S.freeze.r||0,S.freeze.c||0)}" activePane="${S.freeze.r&&S.freeze.c?'bottomRight':S.freeze.r?'bottomLeft':'topRight'}" state="frozen"/>`:'';
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">`+
      `<sheetPr>${S.tab?`<tabColor rgb="FF${S.tab.replace('#','').toUpperCase()}"/>`:''}<pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="${dim}"/>`+
      `<sheetViews><sheetView workbookViewId="0"${S.grid===false?' showGridLines="0"':''}${S.active?' tabSelected="1"':''}>${fz}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="16"/>`+
      (S.cols?`<cols>${S.cols.map((cw,k)=>`<col min="${k+1}" max="${k+1}" width="${cw}" customWidth="1"/>`).join('')}</cols>`:'')+
      `<sheetData>${rows}</sheetData>`+(S.filter?`<autoFilter ref="${S.filter}"/>`:'')+
      (S.merges&&S.merges.length?`<mergeCells count="${S.merges.length}">${S.merges.map(m=>`<mergeCell ref="${m}"/>`).join('')}</mergeCells>`:'')+
      (S.lists&&S.lists.length?`<dataValidations count="${S.lists.length}">${S.lists.map(l=>`<dataValidation type="list" allowBlank="0" showDropDown="0" sqref="${l.ref}"><formula1>"${x(l.items.join(','))}"</formula1></dataValidation>`).join('')}</dataValidations>`:'')+
      `<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`}
  function book(sheets,names){const st=styles(),xs=sheets.map(S=>sheetXml(S,st));
    const files=[['[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${sheets.map((s,i)=>`<sheet name="${x(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets>`+
        `<definedNames>${sheets.map((s,i)=>s.filter?`<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${x(s.name)}'!${s.filter.replace(/([A-Z]+)(\d+)/g,'$$$1$$$2')}</definedName>`:'').join('')}${Object.entries(names||{}).map(([n,r])=>`<definedName name="${n}">${x(r)}</definedName>`).join('')}</definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
      ['xl/_rels/workbook.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ...xs.map((s,i)=>[`xl/worksheets/sheet${i+1}.xml`,s]),['xl/styles.xml',st.xml()]];
    return zip(files)}
  return {book,colL,ref}})();

// ---- what the trip costs, one row a cost ----
// Rows mirror tripEach(): the way into each city (legInto), each city's stay (stayEach), the food allowance a day plus what a
// city's meals spend beyond it (cityFood), everything else in the plan, and the metro rides (dayMetro, metroCityEst).
// A row: {d (trip day or null), c (city), cat, part, item, t, st (status), amt, cur, per (words), f (factor), who [ids], on (counted), sort}
const XL_PART={Flights:'Flights and trains',Trains:'Flights and trains',Stays:'Stays',Food:'Food','Getting around':'Things to do','Tickets and sights':'Things to do',Shopping:'Things to do',Other:'Things to do',Metro:'Metro'};
const XL_CATS=['Flights','Trains','Stays','Food','Getting around','Tickets and sights','Shopping','Other','Metro'];
const XL_PARTS=['Flights and trains','Stays','Food','Things to do','Metro'];
function xlCat(i){return i.kind==='flight'?'Flights':i.kind==='train'?'Trains':i.kind==='stay'?'Stays':i.kind==='food'?'Food':i.kind==='ride'?'Getting around':['place','walk'].includes(i.kind)?'Tickets and sights':i.kind==='shop'?'Shopping':'Other'}
// what turns an item's price into one person's share (eachCost, without the rate)
function xlFactor(i){const c=cityById(i.city),n=c?Math.max(hotelNights(c),1):1,s=sharers(i).length;return i.per==='night'?n/s:i.per==='pnight'?n:i.per==='total'?1/s:1}
function xlPer(i){const c=cityById(i.city),n=c?Math.max(hotelNights(c),1):1;return (PERS[i.per]||PERS.each)+(i.per==='night'||i.per==='pnight'?' · '+n+' night'+(n===1?'':'s'):'')}
function xlItemRow(i,o){const pr=i.price!=null&&i.price!=='';const d=dayOfItem(i),c=cityById(i.city);
  return Object.assign({d,c,cat:xlCat(i),item:i.kind==='stay'?stayShort(i):i.title,t:i.kind==='stay'?checkInAt(i):i.t||'',st:(stInfo(i)[0]==='Idea'?'Planned':stInfo(i)[0])+(pr?'':' · no price yet'),
    amt:pr?+i.price:null,cur:i.cur||'COP',per:xlPer(i),f:xlFactor(i),who:sharers(i).slice(),on:true,id:i.id},o||{})}
function xlRows(){const st=cityStarts(),all=T.people.map(p=>p.id),out=[],used=new Set(),R=o=>{out.push(Object.assign({who:all,on:true,cur:'COP',f:1,t:'',per:'each person'},o));return out[out.length-1]};
  for(const c of T.cities){const s=st[c.id],L=legInto(c);
    // getting there: its flights and trains, or the reference fare while none is planned or priced
    (L.items||[]).forEach(i=>{used.add(i.id);out.push(xlItemRow(i,{c,sort:1}))});
    const priced=(L.items||[]).some(i=>i.price!=null&&i.price!=='');
    if(!priced&&L.v!=null)R({d:s,c,cat:L.mode==='flight'?'Flights':'Trains',item:'Getting to '+cName(c)+(L.label?' · '+L.label:''),st:'Estimate',amt:Math.round(L.v),sort:1});
    if(c.travel||c.open||!c.nights)continue;
    // the stay: the chosen hotel, or the city's typical price for its hotel nights
    const sts=T.items.filter(i=>i.kind==='stay'&&i.city===c.id&&isChosen(i));sts.forEach(i=>{used.add(i.id);out.push(xlItemRow(i,{c,sort:2}))});
    if(!sts.length){const hn=hotelNights(c);if(hn)R({d:s,c,cat:'Stays',item:'No hotel chosen yet · typical price',st:'Typical price',amt:stayRateOf(c),per:'a night, each person · '+hn+' night'+(hn===1?'':'s'),f:hn,sort:2})}
    // food: the allowance each day in the city, and what its meals spend beyond the whole of it
    const fdays=[];for(let d=1;d<=tripDays();d++)if(cityOnDay(d)===c&&foodDayBudget(d))fdays.push(d);
    const fr=foodRate(),fnm=T.food.mode==='day'?'Food allowance':'Food · breakfast, lunch and dinner';
    if(fdays.length===c.nights)fdays.forEach(d=>R({d,c,cat:'Food',item:fnm,st:'Allowance',amt:fr,sort:5}));
    else if(c.nights)R({d:s,c,cat:'Food',item:fnm+' · '+c.nights+' day'+(c.nights===1?'':'s'),st:'Allowance',amt:fr,f:c.nights,per:'each person · a day',sort:5});
    const ov=foodCityOver(c);if(ov>0)R({d:s+c.nights-1,c,cat:'Food',item:'Meals beyond the food allowance in '+cName(c),st:'Over the allowance',amt:Math.round(ov),sort:7});
    const mx=metroCityEst(c);if(mx){const t=metroTypical(c),n=metroEstDays(c);R({d:s,c,cat:'Metro',item:'Metro · '+n+' day'+(n>1?'s':'')+' with nothing planned · '+MX_DAY+' rides a day',st:'Estimate',amt:t.p,cur:t.cur,f:n*MX_DAY,per:'a ride, each person',sort:8})}}
  // meals: on a day in a city they come out of the allowance (listed, not counted again); on a travel day they count in full
  for(const i of T.items){if(used.has(i.id))continue;
    if(i.kind==='food'){const fc=foodItemCity(i),sg=sugCounts(i);if(!(inPlan(i)&&sugDayOf(i)==null)&&!sg)continue;used.add(i.id);
      if(realCity(fc))out.push(xlItemRow(i,{c:fc,d:sg?sugDayOf(i):dayOfItem(i),t:i.t||i.sugT||'',on:false,st:(sg?'Suggestion, ticked':stInfo(i)[0])+' · in the allowance',sort:6}));
      else out.push(xlItemRow(i,{c:fc||cityById(i.city),sort:6}));continue}
    if(!inPlan(i)||isMove(i))continue;
    if(i.kind==='stay'){continue}
    used.add(i.id);out.push(xlItemRow(i,{sort:4}))}
  // metro rides between the day's stops
  for(let d=1;d<=tripDays();d++)for(const x of dayMetro(d)){const r=metroRow(x),c=cityOnDay(d);
    R({d,c,cat:'Metro',item:r.name,st:x.fare?(x.est?'Estimate':'Fare'):'Fare not known',amt:x.fare?x.fare.p:null,cur:x.fare?x.fare.cur:'COP',per:'a ride, each person',t:x.b&&x.b.t||'',sort:9})}
  out.forEach(r=>{if(!r.part)r.part=XL_PART[r.cat]||'Things to do'});
  const key=r=>(r.d??999)*1e6+(r.sort||5)*1e4+(toMin(r.t)??1439);return out.sort((a,b)=>key(a)-key(b))}
// left out of the totals: ideas without a day, options not chosen, stays not chosen, food suggestions not ticked
function xlLeftOut(used){return T.items.filter(i=>!used.has(i.id)&&!(i.kind==='food'&&sugCounts(i))).map(i=>{const pr=i.price!=null&&i.price!=='';
  const why=i.grp&&!isChosen(i)?'Option '+(i.alt||'')+' · not the chosen one':i.kind==='food'&&sugDayOf(i)!=null?'Food suggestion · not ticked':i.kind==='stay'&&inPlan(i)?'Stay not chosen':!inPlan(i)?'Idea · no day yet':'Not counted';
  return {c:cityById(i.city),cat:xlCat(i),item:i.kind==='stay'?stayShort(i):i.title,why,amt:pr?+i.price:null,cur:i.cur||'COP',per:xlPer(i),f:xlFactor(i)}})
  .sort((a,b)=>T.cities.indexOf(a.c)-T.cities.indexOf(b.c)||XL_CATS.indexOf(a.cat)-XL_CATS.indexOf(b.cat))}

// ---- the workbook ----
function xlPriceBook(){const rows=xlRows(),used=new Set(rows.map(r=>r.id).filter(Boolean)),left=xlLeftOut(used),P=T.people,np=P.length,me=Math.max(0,P.findIndex(p=>p.id===ME));
  const L=XL.colL,serial=d=>{const [y,m,dd]=T.start.split('-').map(Number);return (Date.UTC(y,m-1,dd+d-1)-Date.UTC(1899,11,30))/864e5};
  const INK='#111827',MUTED='#6B7280',LINE='#E5E7EB',SOFT='#F3F4F6',INPUT='#FFF7ED',COP='#,##0',AMT=v=>Number.isInteger(v)?'#,##0':'#,##0.00';
  const H={b:1,fill:SOFT,bb:'#D1D5DB',col:INK},HN={...H,h:'right'},TOT={b:1,bt:'#9CA3AF',fmt:COP},TOTL={b:1,bt:'#9CA3AF'},MU={col:MUTED},NUM={fmt:COP},ROW={bb:LINE};
  const cityNm=c=>c?(c.travel?c.name:cName(c)):'';
  // rates: every currency the rows use, at the rate the app counts with now
  const curs=[...new Set(['COP',...rows.map(r=>r.cur),...left.map(r=>r.cur)].filter(Boolean))];
  const rate1=c=>rate(c);
  // Detail: one row a cost
  const DH=['','Day','Date','City','Kind','Part','What','Time','Status','Price','Currency','Price is','COP for 1','× share','Each (COP)',...P.map(p=>p.name),'Group (COP)','Counted'];
  const cI=DH.indexOf('Price'),cCur=cI+1,cRate=cI+3,cF=cI+4,cE=cI+5,cP0=cE+1,cG=cP0+np,cOn=cG+1,R0=4,R1=R0+rows.length-1;
  const rng=k=>`Detail!$${L(k)}$${R0+1}:$${L(k)}$${Math.max(R1,R0)+1}`;
  const det=[[null,{v:'Detail · every cost the trip sheet counts',s:{b:1,sz:16}}],[null,{v:'One row a cost. The price is in its own money; the rate and the share turn it into what one person pays. Rows marked No are listed but already counted in another row.',s:MU}],null,
    DH.map((h,k)=>({v:h,s:k===cCur||k===cOn||k===1?{...H,h:'center'}:k>=cI&&k!==cCur+1?HN:H}))];
  const cache={};// the app's numbers, kept with each formula
  rows.forEach((r,j)=>{const n=R0+j+1,rt=rate1(r.cur),each=r.amt==null?null:r.amt*rt*r.f;r.each=each;
    const cs=r.c&&r.c.color||'#D1D5DB';
    det.push([{v:'',s:{fill:cs}},{v:r.d??'',s:{h:'center'}},r.d!=null?{v:serial(r.d),s:{fmt:'ddd d mmm',h:'left'}}:'',cityNm(r.c),r.cat,r.part,r.item,r.t||'',r.st,
      r.amt==null?'':{v:r.amt,s:{fmt:AMT(r.amt)}},{v:r.cur,s:{h:'center'}},{v:r.per,s:MU},{f:`IFERROR(VLOOKUP(${L(cCur)}${n},Rates,2,FALSE),1)`,v:rt,s:{fmt:'#,##0.00',col:MUTED}},{v:r.f,s:{fmt:Number.isInteger(r.f)?'0':'0.00',col:MUTED}},
      {f:`IF(${L(cI)}${n}="","",${L(cI)}${n}*${L(cRate)}${n}*${L(cF)}${n})`,v:each==null?'':each,s:NUM},
      ...P.map((p,k)=>r.who.includes(p.id)?{f:`IF(${L(cE)}${n}="",0,${L(cE)}${n})`,v:each||0,s:NUM}:{v:0,s:{fmt:COP,col:'#D1D5DB'}}),
      {f:`SUM(${L(cP0)}${n}:${L(cP0+np-1)}${n})`,v:(each||0)*r.who.filter(w=>P.some(p=>p.id===w)).length,s:NUM},r.on?{v:'Yes',s:{h:'center'}}:{v:'No',s:{...MU,h:'center'}}].map((v,k)=>k===0?v:(v&&typeof v==='object'?{...v,s:{...v.s,...ROW}}:{v,s:ROW})))});
  const dn=R1+2;det.push(null,[null,null,null,null,null,null,{v:'Counted total',s:TOTL},...Array(cE-7).fill({v:'',s:TOTL}),
    {v:'',s:TOTL},...P.map((p,k)=>({f:`SUMIFS(${rng(cP0+k)},${rng(cOn)},"Yes")`,v:rows.filter(r=>r.on&&r.who.includes(p.id)).reduce((a,r)=>a+(r.each||0),0),s:TOT})),
    {f:`SUMIFS(${rng(cG)},${rng(cOn)},"Yes")`,v:rows.filter(r=>r.on).reduce((a,r)=>a+(r.each||0)*r.who.filter(w=>P.some(p=>p.id===w)).length,0),s:TOT}]);
  // sums for the cached values: what person k pays for rows that match
  const sumP=(k,f)=>rows.filter(r=>r.on&&(!f||f(r))&&(k==null||r.who.includes(P[k].id))).reduce((a,r)=>a+(r.each||0)*(k==null?r.who.filter(w=>P.some(p=>p.id===w)).length:1),0);
  // the person the summary shows (a drop-down), as the column of their shares in Detail
  const PSEL='Summary!$C$5',pcol=`INDEX(Detail!$${L(cP0)}$${R0+1}:$${L(cP0+np-1)}$${Math.max(R1,R0)+1},0,MATCH(${PSEL},Detail!$${L(cP0)}$${R0}:$${L(cP0+np-1)}$${R0},0))`;
  const sumF=(crit)=>`SUMIFS(${pcol},${rng(cOn)},"Yes"${crit})`,grpF=crit=>`SUMIFS(${rng(cG)},${rng(cOn)},"Yes"${crit})`;
  // Summary
  const te=tripEach(ME),days=tripDays(),sum=[];const put=(r,cells)=>{sum[r]=cells};
  const end=fmtDay(days,{weekday:'short',day:'numeric',month:'short'}),beg=fmtDay(1,{weekday:'short',day:'numeric',month:'short'});
  put(1,[null,{v:(T.name||'Trip')+' · prices',s:{b:1,sz:20}}]);
  put(2,[null,{v:beg+' – '+end+' '+T.start.slice(0,4)+' · '+days+' days · '+P.map(p=>p.name).join(', ')+' · from the trip planner, '+new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),s:MU}]);
  put(4,[null,{v:'Each person',s:{b:1}},{v:P[me].name,s:{b:1,fill:INPUT,bb:'#FDBA74',bt:'#FDBA74'}},{v:'Pick who the "each" columns are for',s:MU}]);
  const tot=sumP(me),bud=T.budget||0,totF=sumF(''),grp=sumP(null);
  put(6,[null,...['Total for one','Budget each','Left','Group total'].map(t=>({v:t,s:MU}))]);
  put(7,[null,{f:totF,v:tot,s:{b:1,sz:16,fmt:COP,h:'left'}},{v:bud,s:{b:1,sz:16,fmt:COP,fill:INPUT,h:'left'}},{f:'C8-B8',v:bud-tot,s:{b:1,sz:16,fmt:'#,##0;[Red]-#,##0',h:'left'}},{f:grpF(''),v:grp,s:{b:1,sz:16,fmt:COP,h:'left'}}]);
  put(8,[null,{v:'COP',s:MU},{v:'COP',s:MU},{v:'COP',s:MU},{v:'COP · '+np+' people',s:MU}]);
  // by kind
  let r=10;put(r,[null,{v:'By kind',s:{...H}},{f:PSEL,v:P[me].name,s:HN},...P.map(p=>({v:p.name,s:HN})),{v:'Group',s:HN},{v:'Share',s:HN}]);
  const k0=r+1;XL_CATS.forEach((cat,j)=>{const rr=k0+j,cr=`,${rng(DH.indexOf('Kind'))},$B${rr+1}`,v=sumP(me,x=>x.cat===cat);
    put(rr,[null,{v:cat,s:ROW},{f:sumF(cr),v,s:{...NUM,...ROW}},...P.map((p,k)=>({f:`SUMIFS(${rng(cP0+k)},${rng(cOn)},"Yes"${cr})`,v:sumP(k,x=>x.cat===cat),s:{...NUM,...ROW}})),
      {f:grpF(cr),v:sumP(null,x=>x.cat===cat),s:{...NUM,...ROW}},{f:`IF($C$${k0+XL_CATS.length+1}=0,0,C${rr+1}/$C$${k0+XL_CATS.length+1})`,v:tot?v/tot:0,s:{fmt:'0%',col:MUTED,...ROW}}])});
  r=k0+XL_CATS.length;const kc=(k)=>`SUM(${L(k)}${k0+1}:${L(k)}${r})`;
  put(r,[null,{v:'Total',s:TOTL},{f:kc(2),v:tot,s:TOT},...P.map((p,k)=>({f:kc(3+k),v:sumP(k),s:TOT})),{f:kc(3+np),v:grp,s:TOT},{v:'',s:TOTL}]);
  // by city
  r+=2;const cityH=['By city','Dates','Nights',...XL_PARTS,'Total','A night','Group'];put(r,[null,...cityH.map((h,k)=>({v:h,s:k>2?HN:k===2?{...H,h:'center'}:H}))]);
  const cs=T.cities.filter(c=>!c.open),ci0=r+1;
  cs.forEach((c,j)=>{const rr=ci0+j,cr=`,${rng(DH.indexOf('City'))},$B${rr+1}`,s=cityStarts()[c.id],e=s+Math.max(0,c.nights-1);
    const vs=XL_PARTS.map(pt=>sumP(me,x=>x.c===c&&x.part===pt)),t=vs.reduce((a,b)=>a+b,0);
    put(rr,[{v:'',s:{fill:c.color||'#D1D5DB'}},{v:cityNm(c),s:ROW},{v:fmtSpan(s,e),s:{...MU,...ROW}},{v:c.travel?'':c.nights,s:{h:'center',...ROW}},
      ...XL_PARTS.map((pt,k)=>({f:sumF(cr+`,${rng(DH.indexOf('Part'))},"${pt}"`),v:vs[k],s:{...NUM,...ROW}})),
      {f:`SUM(E${rr+1}:${L(3+XL_PARTS.length)}${rr+1})`,v:t,s:{b:1,...NUM,...ROW}},{f:c.nights&&!c.travel?`${L(4+XL_PARTS.length)}${rr+1}/D${rr+1}`:'0',v:c.nights&&!c.travel?t/c.nights:0,s:{fmt:'#,##0;;""',col:MUTED,...ROW}},
      {f:grpF(cr),v:sumP(null,x=>x.c===c),s:{...NUM,...ROW}}])});
  r=ci0+cs.length;const nod=sumP(me,x=>!x.c||x.c.open);
  if(rows.some(x=>!x.c||x.c.open)){put(r,[null,{v:'No city',s:ROW},'','',...XL_PARTS.map(pt=>({v:sumP(me,x=>(!x.c||x.c.open)&&x.part===pt),s:{...NUM,...ROW}})),{v:nod,s:{...NUM,...ROW}},'',{v:sumP(null,x=>!x.c||x.c.open),s:{...NUM,...ROW}}]);r++}
  const cc=k=>`SUM(${L(k)}${ci0+1}:${L(k)}${r})`;
  put(r,[null,{v:'Total',s:TOTL},{v:'',s:TOTL},{f:`SUM(D${ci0+1}:D${r})`,v:cs.reduce((a,c)=>a+(c.travel?0:c.nights),0),s:{...TOTL,h:'center'}},...XL_PARTS.map((pt,k)=>({f:cc(4+k),v:sumP(me,x=>x.part===pt),s:TOT})),{f:cc(4+XL_PARTS.length),v:tot,s:TOT},{v:'',s:TOTL},{f:cc(6+XL_PARTS.length),v:grp,s:TOT}]);
  // rates
  r+=2;put(r,[null,{v:'Rates',s:H},{v:'COP for 1',s:HN},{v:'Change a rate and every price in that money follows',s:MU}]);const ra=r+1;
  curs.forEach((c,j)=>put(ra+j,[null,{v:c,s:ROW},{v:rate1(c),s:{fmt:'#,##0.00',fill:c==='COP'?undefined:INPUT,...ROW}}]));r=ra+curs.length;
  r+=1;put(r,[null,{v:'Counted: everything on a day, the chosen option of each choice, things decided for a city without a day, each city\'s stay (the typical price until a hotel is chosen), the food allowance and the metro. Ideas and options not chosen are on Not counted.',s:{...MU,wrap:1,v:'top'}}]);
  const sumS={name:'Summary',active:1,grid:false,cols:[2.5,24,22,14,14,14,14,14,14,14,12,14],rows:sum,heights:{1:30,7:24,[r]:44},merges:[`B${r+1}:L${r+1}`],lists:[{ref:'C5',items:P.map(p=>p.name)}]};
  // By day
  const by=[[null,{v:'By day',s:{b:1,sz:16}}],[null,{f:`"Each column is for "&${PSEL}&", except Group"`,v:'Each column is for '+P[me].name+', except Group',s:MU}],null,
    [null,...['Day','Date','City',...XL_PARTS,'Total','Group','So far'].map((h,k)=>({v:h,s:k>2?HN:H}))]];
  const b0=by.length;let run=0;
  for(let d=1;d<=days;d++){const rr=b0+d-1,c=cityOnDay(d),cr=`,${rng(DH.indexOf('Day'))},$B${rr+1}`,vs=XL_PARTS.map(pt=>sumP(me,x=>x.d===d&&x.part===pt)),t=vs.reduce((a,b)=>a+b,0);run+=t;
    by.push([{v:'',s:{fill:c&&c.color||'#D1D5DB'}},{v:d,s:{h:'center',...ROW}},{v:serial(d),s:{fmt:'ddd d mmm',h:'left',...ROW}},{v:cityNm(c),s:ROW},...XL_PARTS.map((pt,k)=>({f:sumF(cr+`,${rng(DH.indexOf('Part'))},"${pt}"`),v:vs[k],s:{fmt:'#,##0;;""',...ROW}})),
      {f:`SUM(E${rr+1}:${L(3+XL_PARTS.length)}${rr+1})`,v:t,s:{b:1,...NUM,...ROW}},{f:grpF(cr),v:sumP(null,x=>x.d===d),s:{...NUM,...ROW}},{f:d===1?`${L(4+XL_PARTS.length)}${rr+1}`:`${L(6+XL_PARTS.length)}${rr}+${L(4+XL_PARTS.length)}${rr+1}`,v:run,s:{fmt:COP,col:MUTED,...ROW}}])}
  {const rr=by.length,vs=XL_PARTS.map(pt=>sumP(me,x=>x.d==null&&x.part===pt)),t=vs.reduce((a,b)=>a+b,0);run+=t;const cr=`,${rng(DH.indexOf('Day'))},""`;
    by.push([null,{v:'No day yet',s:ROW},{v:'',s:ROW},{v:'decided, no day',s:{...MU,...ROW}},...XL_PARTS.map((pt,k)=>({f:sumF(cr+`,${rng(DH.indexOf('Part'))},"${pt}"`),v:vs[k],s:{fmt:'#,##0;;""',...ROW}})),
      {f:`SUM(E${rr+1}:${L(3+XL_PARTS.length)}${rr+1})`,v:t,s:{b:1,...NUM,...ROW}},{f:grpF(cr),v:sumP(null,x=>x.d==null),s:{...NUM,...ROW}},{f:`${L(6+XL_PARTS.length)}${rr}+${L(4+XL_PARTS.length)}${rr+1}`,v:run,s:{fmt:COP,col:MUTED,...ROW}}]);
    const bc=k=>`SUM(${L(k)}${b0+1}:${L(k)}${rr+1})`;
    by.push([null,{v:'Total',s:TOTL},{v:'',s:TOTL},{v:'',s:TOTL},...XL_PARTS.map((pt,k)=>({f:bc(4+k),v:sumP(me,x=>x.part===pt),s:TOT})),{f:bc(4+XL_PARTS.length),v:tot,s:TOT},{f:bc(5+XL_PARTS.length),v:grp,s:TOT},{v:'',s:TOTL}])}
  const byS={name:'By day',grid:false,cols:[1.5,6,12,22,14,12,12,12,12,14,14,14],rows:by,freeze:{r:4,c:0}};
  // Not counted
  const nc=[[null,{v:'Not counted · ideas and options left out of the totals',s:{b:1,sz:16}}],[null,{v:'Put one on a day or choose it in the app and it moves into the totals.',s:MU}],null,
    [null,...['City','Kind','What','Why it is left out','Price','Currency','Price is','Each (COP)'].map((h,k)=>({v:h,s:k===4||k===7?HN:H}))]];
  left.forEach((x,j)=>{const n=nc.length+1,e=x.amt==null?null:x.amt*rate1(x.cur)*x.f;
    nc.push([{v:'',s:{fill:x.c&&x.c.color||'#D1D5DB'}},{v:x.c?cityNm(x.c):'No city',s:ROW},{v:x.cat,s:ROW},{v:x.item,s:ROW},{v:x.why,s:{...MU,...ROW}},x.amt==null?{v:'',s:ROW}:{v:x.amt,s:{fmt:AMT(x.amt),...ROW}},{v:x.cur,s:ROW},{v:x.per,s:{...MU,...ROW}},
      {f:`IF(F${n}="","",F${n}*IFERROR(VLOOKUP(G${n},Rates,2,FALSE),1)*${x.f})`,v:e==null?'':e,s:{...NUM,...ROW}}])});
  const ncS={name:'Not counted',cols:[1.5,18,18,44,30,12,10,26,14],rows:nc,freeze:{r:4,c:0},filter:left.length?`B4:I${3+left.length+1}`:null};
  const detS={name:'Detail',cols:[1.5,6,12,18,18,18,46,8,22,12,10,26,11,9,14,...P.map(()=>13),14,9],rows:det,freeze:{r:4,c:0},filter:rows.length?`B4:${L(cOn)}${R1+1}`:null};
  // Shared expenses: what is in Split, each one's part of it in pesos, and at the foot who gets money back
  const xs=[];{const st=xpState(),P=st.every.map(id=>({id,name:pname(id)})),np=P.length;const all=st.all,XE=xpAll().sort((a,b)=>xpWhen(b,a));if(XE.length){const h0=['Date','What','Kind','Paid by','Amount','Currency','COP for 1','Total (COP)',...P.map(p=>p.name+' · part'),...P.map(p=>p.name+' · paid'),'Note'],c1=8,a1=5;
    const iso=s=>{const [y,m,d]=s.split('-').map(Number);return (Date.UTC(y,m-1,d)-Date.UTC(1899,11,30))/864e5},ex=[[null,{v:'Shared expenses · who paid, and each one’s part',s:{b:1,sz:16}}],[null,{v:'Each amount is in its own money, at the rate of the day it was written down. A payment between two people counts as paid by one and as a part of the other.',s:MU}],null,[null,...h0.map((h,k)=>({v:h,s:k>=4&&k!==5&&k<h0.length-1?HN:H}))]];
    XE.forEach(e=>{const n=ex.length+1,r=xpR(e),s=e.rf?-1:1,pay=e.k==='pay',pt=pay?{[e.to]:e.v}:xpParts(e,all),pd=pay?{[e.from]:e.v}:e.pay||{},on=o=>P.map(p=>o[p.id]?{f:`${s*o[p.id]}*H${n}`,v:s*o[p.id]*r,s:{...NUM,...ROW}}:{v:0,s:{fmt:COP,col:'#D1D5DB',...ROW}});
      ex.push([null,e.on?{v:iso(e.on),s:{fmt:'ddd d mmm yyyy',h:'left',...ROW}}:{v:'In the plan',s:{...MU,...ROW}},{v:pay?(e.from==='pot'?'The pot':pname(e.from))+' paid '+(e.to==='pot'?'the pot':pname(e.to)):e.ti,s:ROW},{v:pay?'Payment':XCAT[e.cat||'other'][0],s:ROW},{v:Object.keys(pd).map(k=>k==='pot'?'The pot':pname(k)).join(', '),s:ROW},{v:s*e.v,s:{fmt:AMT(e.v),...ROW}},{v:e.cur||'COP',s:ROW},{v:r,s:{fmt:'#,##0.00',col:MUTED,...ROW}},{f:`F${n}*H${n}`,v:s*e.v*r,s:{...NUM,...ROW}},...on(pt),...on(pd),{v:[e.how,e.note].filter(Boolean).join(' · '),s:{...MU,...ROW}}])});
    const a=a1,z=ex.length,sm=k=>`SUM(${L(k)}${a}:${L(k)}${z})`,N=xpNet(XE,all),t=z+1;ex.push([null,{v:'Total',s:TOTL},...Array(7).fill({v:'',s:TOTL}),...P.map((p,k)=>({f:sm(c1+1+k),v:N[p.id].share+N[p.id].got,s:TOT})),...P.map((p,k)=>({f:sm(c1+1+np+k),v:N[p.id].paid+N[p.id].sent,s:TOT})),{v:'',s:TOTL}]);
    ex.push([null,{v:'Gets back (or owes, below zero)',s:{b:1}},...Array(7).fill(null),...P.map((p,k)=>({f:`${L(c1+1+np+k)}${t}-${L(c1+1+k)}${t}`,v:N[p.id].v,s:{b:1,...NUM}}))]);
    xs.push({name:'Shared expenses',cols:[1.5,16,40,18,16,12,10,11,14,...P.map(()=>14),...P.map(()=>14),34],rows:ex,freeze:{r:4,c:0}})}}
  const blob=XL.book([sumS,byS,detS,ncS,...xs],{Rates:`Summary!$B$${ra+1}:$C$${ra+curs.length}`});
  return {blob,rows,left,tot,grp,te}}
function xlFileName(){const d=new Date(),p=n=>String(n).padStart(2,'0');return (T.name||'Trip').replace(/[^\w\-+ ]+/g,' ').replace(/\s+/g,' ').trim()+' prices '+d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'.xlsx'}
Object.assign(ACT,{xlsx:()=>{try{const {blob}=xlPriceBook(),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=xlFileName();document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(u),4000);toast('Prices saved as Excel')}catch(e){console.error(e);toast('Could not make the Excel file')}}});
