addEventListener("hashchange",()=>{if(location.hash=="#admin")AD.fx=1;draw(1)});addEventListener("keydown",e=>{if(e.key=="/"&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();$("q").focus()}});
$("cookie").hidden=P.ck!==null&&P.ck!==undefined;
$("app").innerHTML='<div class="skel"></div>';
load().catch(()=>{}).finally(()=>{render(1);liveKey()});

/* live updates: every 20 seconds the browser asks the server whether the shop changed (prices, stock, products, sale, banner, settings).
   Only a changed answer reloads the data. When nothing changed the server answers "not modified", which is cheap.
   The check pauses while someone is typing, so an edit is never wiped out. */
let LIVE_KEY="";
const liveSig=j=>JSON.stringify([j.set,j.prods,j.sale,j.fees,j.defaultFee]);
async function liveFetch(){const r=await fetch("/api/bootstrap",{cache:"no-cache",headers:P.token?{authorization:"Bearer "+P.token}:{}});if(!r.ok)throw new Error("live");return r.json()}
async function liveKey(){try{LIVE_KEY=liveSig(await liveFetch())}catch(e){}}
setInterval(async()=>{if(document.hidden)return;const a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;
  try{const sig=liveSig(await liveFetch());if(LIVE_KEY&&sig!==LIVE_KEY){LIVE_KEY=sig;await load();draw()}else LIVE_KEY=sig}catch(e){}},20000);
