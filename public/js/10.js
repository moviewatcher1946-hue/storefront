function payHtml(v){
if(/GCash/.test(v))return '<div style="margin-top:12px;text-align:center"><img src="/gcash-qr.svg" alt="GCash QR code" style="width:180px;max-width:100%"><p style="margin:8px 0 0"><small>Scan to pay, then place your order.</small></p></div>';
if(v=="Cash on Delivery")return '<div style="margin-top:12px;text-align:center"><img src="/cod.svg" alt="" style="width:72px"><p style="margin:6px 0 0"><small>Pay the rider in cash when your order arrives.</small></p></div>';
return "";}
function payHint(){const e=$("ph");if(e)e.innerHTML=payHtml($("pay").value)}
async function order(){if(!P.user)return auth();if(!navigator.onLine)return toast("You’re offline.");const b=$("po"),dl=P.m=="delivery",a=P.addr,ct=P.ct;
if(!ct.name||!ct.phone)return toast("Enter your name and mobile number");
const nb=P.cart.find(needsOpt);if(nb){toast("Choose a size or option");return go("product/"+nb.id)}
const ov=P.cart.find(c=>{const p=V.prods.find(x=>x.id==c.id);return p&&c.n>room(p,c.vid,c.k)});if(ov)return toast("Lower the quantity of items that are low on stock")
if(dl&&!String(a.note||"").trim())return toast("Add directions");
if(dl&&(!a.city||!a.brgy))return toast("Enter your location");
if(dl&&(!a.lat||!a.lng))return toast("Pin your location on the map");
if(dl&&a.lat&&a.lng&&(!inArea(+a.lat,+a.lng)||(MP.rg&&MP.rg.status=="outside")))return toast("Your pin is outside "+AR().province+". Move it.");
const body={items:P.cart.map(c=>({id:c.id,vid:c.vid,size:c.size,n:c.n})),method:P.m,pay:$("pay").value,name:ct.name,phone:ct.phone,note:P.note,addr:dl?a:null,pickup:dl?"":($("pk")?$("pk").value:""),pickupPlace:dl?"":(P.pkPlace||"main")};
const t=b.innerHTML;b.disabled=true;b.innerHTML='<span class="sp"></span>';
try{const o=await api("/orders",{method:"POST",body});b.disabled=false;b.classList.add("ok");b.innerHTML=CK+" Order #"+o.id;P.cart=[];P.note="";save();V.ol=0;await load();theme();setTimeout(()=>go("orders"),RM?0:800)}
catch(e){b.disabled=false;b.innerHTML=t}}
async function cancelO(id){if(!confirm("Cancel this order?"))return;try{await api("/orders/"+id+"/cancel",{method:"POST"});V.ol=0;await load();draw()}catch(e){toast(e.message||"Could not cancel")}}
/* admin */
/* settings are saved to the server (and the database) about half a second after the last change. If the page is closed or hidden first, the pending save is sent right away. */
let st,SS_PEND=0;
function ssNow(){clearTimeout(st);SS_PEND=0;const want=V.set;return saveApi("/admin/settings","PUT",want,async()=>{const j=await api("/bootstrap");const g=j.set||{};return (g.name||"")===(want.name||"")&&(g.tagline||"")===(want.tagline||"")&&(g.headline||"")===(want.headline||"")&&!!g.bannerOn===!!want.bannerOn&&(g.bannerTitle||"")===(want.bannerTitle||"")&&(g.bannerBody||"")===(want.bannerBody||"")}).then(()=>toast("Saved")).catch(()=>{})}
function ss(){SS_PEND=1;clearTimeout(st);st=setTimeout(ssNow,500)}
function ssFlush(){if(!SS_PEND||!P.token)return;SS_PEND=0;clearTimeout(st);try{fetch("/api/admin/settings",{method:"PUT",keepalive:true,headers:{"content-type":"application/json",authorization:"Bearer "+P.token},body:JSON.stringify(V.set)})}catch(e){}}
addEventListener("pagehide",ssFlush);addEventListener("visibilitychange",()=>{if(document.hidden)ssFlush()});
const shrink=(f,m)=>new Promise(res=>{const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>{const k=Math.min(1,m/Math.max(i.width,i.height)),c=document.createElement("canvas");c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);c.getContext("2d").drawImage(i,0,0,c.width,c.height);res(c.toDataURL("image/webp",.88))};i.src=r.result};r.readAsDataURL(f)});
async function up(el,key,m){const f=el.files[0];if(!f)return;V.set[key]=await shrink(f,m);ss();theme();draw()}
async function imgT(el,i){const f=el.files[0];if(!f)return;V.set.promos=V.set.promos||[{},{},{}];V.set.promos[i]=V.set.promos[i]||{};V.set.promos[i].img=await shrink(f,900);ss();draw()}
const pp=(id,b)=>api("/admin/products/"+id,{method:"PATCH",body:b}).then(p=>{delete PD[id];delete PL[id];return Object.assign(V.prods.find(x=>x.id==id),p)}).catch(()=>{});
async function imgP(el,id){const f=el.files[0];if(!f)return;await pp(id,{img:await shrink(f,800)});draw()}
const rm=k=>{V.set[k]="";ss();theme();draw()};
function rmT(i){if(V.set.promos&&V.set.promos[i]){V.set.promos[i].img="";ss();draw()}}
function pm(i,k,v){V.set.promos=V.set.promos||[{},{},{}];V.set.promos[i]=V.set.promos[i]||{};V.set.promos[i][k]=v;ss();draw()}
async function delp(id){if(!confirm("Delete this product?"))return;try{await api("/admin/products/"+id,{method:"DELETE"});V.prods=V.prods.filter(x=>x.id!=id);draw()}catch(e){}}
async function setSt(id,s){try{const o=await api("/admin/orders/"+id,{method:"PATCH",body:{status:s}});const t=V.orders.find(x=>x.id==id);if(t)Object.assign(t,o);await load();draw()}catch(e){draw()}}
async function bk(){const r=await fetch("/api/admin/export",{headers:{authorization:"Bearer "+P.token}}),a=document.createElement("a");a.href=URL.createObjectURL(await r.blob());a.download="storefront-backup-"+new Date().toISOString().slice(0,10)+".json";a.click()}

async function bkRestore(inp){const f=inp.files&&inp.files[0];inp.value="";if(!f)return;
let j;try{j=JSON.parse(await f.text())}catch(e){return toast("That file is not a valid backup")}
if(!j||typeof j!="object"||Array.isArray(j))return toast("That file is not a valid backup");
const n=k=>Array.isArray(j[k])?j[k].length:0;
if(!confirm("Restore this backup?\n\n"+n("products")+" products, "+n("orders")+" orders, "+n("users")+" customers"+(j.site?", store settings":"")+".\nExisting items with the same number are replaced by the file's version. Nothing else is deleted."))return;
try{const r=await api("/admin/restore",{method:"POST",body:j});delete PD[0];Object.keys(PD).forEach(k=>delete PD[k]);Object.keys(PL).forEach(k=>delete PL[k]);await load();V.ol=0;toast("Restored "+r.products+" products, "+r.orders+" orders, "+r.users+" customers");draw()}catch(e){}}
