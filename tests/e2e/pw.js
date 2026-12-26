// Playwright as the scripts use it, on a device that already said who it is: the first-visit question ("Who are you?") would cover the page
const pw=require('playwright');
module.exports={...pw,chromium:{launch:async o=>{const b=await pw.chromium.launch(o);
  for(const k of ['newPage','newContext']){const f=b[k].bind(b);b[k]=async o=>{const x=await f(o);await x.addInitScript(()=>{try{localStorage['trip-planner-me']=localStorage['trip-planner-me']||'A'}catch(e){}});return x}}
  return b}}};
