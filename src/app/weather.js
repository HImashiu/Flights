// ---------- Weather: what each city usually does on the trip's dates, and the real forecast once the days are near ----------
// CLIM (climate.js) holds the official averages of 1991-2020 month by month, so it works offline. From 16 days before, Open-Meteo's
// forecast takes over day by day (only the city's coordinates are sent) and stays on the phone for when there is no signal.
const clNm=n=>String(n||'').toLowerCase().split(' · ')[0].replace(/ and .*/,'').replace(/['’]/g,'').trim();
function climOf(c){if(!c||c.travel||c.open)return null;const n=clNm(c.n||c.name),k=Object.keys(CLIM).find(k=>clNm(k)===n);if(k)return CLIM[k];
  const ll=c.ll||(c.lat!=null?[c.lat,c.lon]:null);if(!ll)return null;let b=null,bk=40;for(const x of Object.values(CLIM)){const d=km({lat:ll[0],lon:ll[1]},{lat:x.ll[0],lon:x.ll[1]});if(d<bk){bk=d;b=x}}return b}
// a month's average holds for its middle; a day between two middles gets its share of each. [afternoon, night, days with rain out of ten]
function climDay(x,dt){const y=dt.getUTCFullYear(),m=dt.getUTCMonth(),n=k=>new Date(Date.UTC(y,k+1,0)).getUTCDate(),f=(dt.getUTCDate()-.5)/n(m)-.5,o=(m+(f<0?11:1))%12,g=Math.abs(f),v=(a,q=1)=>a[m]/(q||n(m))*(1-g)+a[o]/(q||n(o))*g;
  return [Math.round(v(x.hi)),Math.round(v(x.lo)),Math.round(10*v(x.wet,0))]}
const monthPart=d=>(p=>(p<11?'early ':p<21?'mid ':'late ')+fmtDay(d,{month:'long'}))(dateOf(d).getUTCDate());
// one day: {hi,lo,wet} with wet out of ten days, or from the forecast {hi,lo,p,mm,fc:1} with p the chance of rain in percent
const FC={at:0,c:{}};try{Object.assign(FC,JSON.parse(localStorage.getItem('trip-wx')||'{}'))}catch(e){}
const isoDay=d=>dateOf(d).toISOString().slice(0,10);
function wxDay(d,c=cityOnDay(d)){if(!c||c.travel||c.open)return null;const f=((FC.c[c.id]||{}).d||{})[isoDay(d)];if(f&&Date.now()-FC.at<3*864e5)return {hi:f[0],lo:f[1],p:f[2],mm:f[3],fc:1};
  const x=climOf(c),r=x&&climDay(x,dateOf(d));return r?{hi:r[0],lo:r[1],wet:r[2]}:null}
const wxRain=w=>w.fc?w.p>=50:w.wet>=4;
const wxTxt=w=>w.fc?(w.p>=20?w.p+'% chance of rain':'no rain expected'):'rain on '+w.wet+' of 10 days';
// a city in the guide or on its card: over the days you are there, or halfway through the trip when it is not in the plan
function wxLine(c){const n=clNm(c.n||c.name),m=T.cities.find(x=>!x.travel&&!x.open&&(x.id===c.id||clNm(x.name)===n||String(x.name).toLowerCase().split(' · ').some(y=>clNm(y)===n))),d=m?cityStarts()[m.id]:Math.round(tripDays()/2),x=climOf(c),r=x&&climDay(x,dateOf(d));if(!r)return '';
  return `<div class="gwx">${ic(r[2]>=4?'rain':'sun',13,2.2)}<span>Usual for ${fmtDay(d,m?{day:'numeric',month:'long'}:{month:'long'})}: ${r[0]}° in the afternoon, ${r[1]}° at night, rain on ${r[2]} of 10 days</span></div>`}
// asks for the forecast of the cities whose days fall in the next 16, at most every three hours
async function fcLoad(){if(!navigator.onLine||Date.now()-FC.at<3*36e5||FC.on)return;const now=Date.now(),st=cityStarts(),L=T.cities.filter(c=>!c.travel&&!c.open&&c.lat!=null&&dateOf(st[c.id]+c.nights).getTime()>now-864e5&&dateOf(st[c.id]).getTime()<now+15*864e5);if(!L.length)return;
  FC.on=1;try{const u='https://api.open-meteo.com/v1/forecast?latitude='+L.map(c=>(+c.lat).toFixed(2)).join()+'&longitude='+L.map(c=>(+c.lon).toFixed(2)).join()+'&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum&timezone=auto&forecast_days=16';
    const r=await fetch(u);if(r.ok){let j=await r.json();if(!Array.isArray(j))j=[j];FC.c={};j.forEach((x,k)=>{const D=x.daily,o={};D.time.forEach((t,n)=>{if(D.temperature_2m_max[n]!=null)o[t]=[Math.round(D.temperature_2m_max[n]),Math.round(D.temperature_2m_min[n]),D.precipitation_probability_max[n]||0,Math.round(D.precipitation_sum[n]||0)]});FC.c[L[k].id]={d:o}});
      FC.at=now;try{localStorage.setItem('trip-wx',JSON.stringify({at:FC.at,c:FC.c}))}catch(e){}syncRender()}}catch(e){}FC.on=0}
setTimeout(fcLoad,4000);setInterval(fcLoad,36e5);
