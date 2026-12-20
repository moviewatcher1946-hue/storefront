
const COL={"--cream":"#E8D7BE","--terra":"#E7832D","--plum":"#A73954","--purple":"#530C6C"};
const PAY={delivery:["GCash QR","Cash on Delivery"],pickup:["GCash QR","Pay at Pickup"]};
const STEPS={delivery:["Pending","Packed","Out for delivery","Delivered"],pickup:["Pending","Packed","Ready for pickup","Picked up"]};
/* V = server data. P = this browser only (cart, address, session). G = Philippine location lists (PSGC). */
let V={set:{promos:[{},{},{}],pickup:{},col:{...COL}},prods:[],orders:[],fees:{},defaultFee:100,views:0,gid:"",ol:0},S={q:"",cat:"",max:""};
let P={recent:[],cart:[],user:null,token:"",addr:{},ck:null,m:"delivery",ct:{},pk:"",note:""};
/* the free-text address box: FA.txt is what the customer typed, FA.msg is the status line under it */
const FA={txt:"",msg:"",t:0,seq:0};
const G={data:{},lists:{}};
const PD={},PL={},D={id:0,vid:"",size:"",last:"v",qty:1,img:"",err:0,fade:0,more:0,imgs:[]},AO={}; /* PD/PL = full product details + in-flight loads, D = product page selection, AO = admin editors left open */
try{const x=JSON.parse(localStorage.getItem("shop2")||"null");if(x)P=Object.assign(P,x)}catch(e){}
const $=i=>document.getElementById(i),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const peso=n=>"₱"+Number(n).toLocaleString("en-PH",{minimumFractionDigits:2});
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const CK='<svg viewBox="0 0 24 24" style="stroke-dasharray:24;animation:dr .35s ease-out both"><path d="M5 13l4 4L19 7"/></svg>';
const save=()=>{try{localStorage.setItem("shop2",JSON.stringify(P))}catch(e){}};
let tt;function toast(t){const e=$("toast");e.textContent=t;e.classList.add("on");clearTimeout(tt);tt=setTimeout(()=>e.classList.remove("on"),2400)}
async function api(u,o={}){const h={"content-type":"application/json"};if(P.token)h.authorization="Bearer "+P.token;
let r,j;try{r=await fetch("/api"+u,{...o,headers:h,body:o.body&&JSON.stringify(o.body)});j=await r.json().catch(()=>({}))}catch(e){toast("No connection");throw e}
if(r.status==401&&P.token){P.token="";P.user=null;save()}if(!r.ok){toast(j.error||"Error "+r.status);throw new Error(j.error)}return j}
async function load(){const j=await api("/bootstrap");V.set=Object.assign({promos:[{},{},{}],pickup:{}},j.set);V.set.col=Object.assign({},COL,V.set.col);V.prods=j.prods;
/* the limited sale and the server's clock: the offset lets the countdown match the server even when this phone's clock is wrong */
V.sale=j.sale||null;V.clockOff=j.sale&&j.sale.serverNow?j.sale.serverNow-Date.now():0;
V.fees=j.fees||{};V.defaultFee=j.defaultFee??100;V.area=j.area||V.area;V.gid=j.gid||"";V.views=j.views||0;V.favs=j.favs||[];P.user=j.user;if(!j.user)P.token="";migrateAddr();Object.keys(PD).forEach(k=>delete PD[k]);Object.keys(PL).forEach(k=>delete PL[k]);fixCart();save()}
/* Re-validate the saved cart against the live catalogue: drop lines whose product is gone, convert old name-based option keys to ids,
   clear sizes/options the product no longer has, and merge lines that now collapse into the same key. */
function fixCart(){const out=[];for(const c of P.cart||[]){const p=V.prods.find(x=>x.id==c.id);if(!p)continue;
const v=vOf(p,c.vid??c.v??""),vid=v?v.id:"",size=p.hasSizes&&p.availableSizes.includes(c.size)?c.size:"",k=[c.id,vid,size].join("|"),n=Math.min(99,Math.max(1,c.n|0)),h=out.find(x=>x.k==k);
h?h.n=Math.min(99,h.n+n):out.push({k,id:c.id,vid,size,n})}P.cart=out}
/* offline + caching: the service worker keeps the shop usable without a connection (see sw.js) */
const swClear=()=>{try{navigator.serviceWorker&&navigator.serviceWorker.controller&&navigator.serviceWorker.controller.postMessage({type:"clear-private"})}catch(e){}};
{const off=()=>{const b=$("offline");if(b)b.hidden=navigator.onLine};addEventListener("offline",off);addEventListener("online",()=>{off();load().then(()=>draw()).catch(()=>{});if(MP.failed)mountMap()});addEventListener("DOMContentLoaded",off)}
const ek=k=>encodeURIComponent(k).replace(/'/g,"%27");
/* locations: fetched once per list, cached by the server too */

/* ---------- saving with a check and a fallback ----------
   saveApi sends a change, then checks the server kept it (verify). If the connection drops, the change is kept
   on this device (outbox) and sent on the next visit or when back online. Nothing is reported as saved until it is. */
const OUT_KEY="outbox";
const outGet=()=>{try{return JSON.parse(localStorage.getItem(OUT_KEY)||"[]")}catch(e){return[]}};
const outPut=a=>{try{localStorage.setItem(OUT_KEY,JSON.stringify(a))}catch(e){}};
async function saveApi(path,method,body,verify){
  let r;
  try{r=await api(path,{method,body})}
  catch(e){
    if(e instanceof TypeError){outPut([...outGet(),{path,method,body,at:Date.now()}]);toast("No connection. Saved on this device; it will be sent when you are back online.")}
    throw e;
  }
  if(verify){
    let ok=false;try{ok=!!(await verify(r))}catch(e){ok=false}
    if(!ok){toast("The server did not keep this change. Please check it and save again.");throw new Error("not kept")}
  }
  return r;
}
async function flushOutbox(){
  const q=outGet();if(!q.length)return;const left=[];
  for(const it of q){try{await api(it.path,{method:it.method,body:it.body})}catch(e){if(e instanceof TypeError)left.push(it)}}
  outPut(left);if(left.length<q.length)toast("Saved changes were sent.");
}
addEventListener("online",flushOutbox);
setTimeout(flushOutbox,2000);

/* ---------- product editor and delivery fee helpers (restored: the editor buttons were calling functions that no longer existed) ---------- */
const edSet=(k,v)=>{AE[k]=v;AE.dirty=1},edV=(i,k,v)=>{AE.vars[i][k]=v;AE.dirty=1},edRe=()=>{AE.dirty=1;renderEd()};
const edImg=async el=>{const f=el.files[0];if(!f)return;AE.img=await shrink(f,1000);edRe()};
const edGalAdd=async el=>{for(const f of [...el.files].slice(0,8-AE.gallery.length))AE.gallery.push(await shrink(f,1200));edRe()};
const edGalSet=async(el,i)=>{const f=el.files[0];if(!f)return;AE.gallery[i]=await shrink(f,1200);edRe()};
const edGalDel=i=>{AE.gallery.splice(i,1);edRe()};
const edVImg=async(el,i)=>{const f=el.files[0];if(!f)return;AE.vars[i].imageUrl=await shrink(f,1200);edRe()};
const blankV=(name="",imageUrl="")=>({id:"",name,colorHex:"",imageUrl,priceModifier:0,stockCount:""});
const edVAdd=()=>{AE.vars.push(blankV());edRe();const n=[...$("sheet").querySelectorAll("input[data-n]")].pop();if(n){n.scrollIntoView({block:"center"});n.focus()}};
const edVMany=async el=>{for(const f of [...el.files]){const nm=f.name.replace(/\.[^.]+$/,"").replace(/[-_]+/g," ").trim().slice(0,40);AE.vars.push(blankV(nm.charAt(0).toUpperCase()+nm.slice(1),await shrink(f,1200)))}edRe()};
const edVDel=i=>{if(!AE.vars[i].name&&!AE.vars[i].imageUrl||confirm("Remove this variation?")){AE.vars.splice(i,1);edRe()}};
const edSize=z=>{const i=AE.sizes.indexOf(z);if(i<0)AE.sizes.push(z);else{AE.sizes.splice(i,1);delete AE.sizeImages[z]}edRe()};
const edSizeFill=()=>{AE.sizePrices={};for(const z of AE.sizes||[])AE.sizePrices[z]=String(AE.price||"");edRe()};
const edSizePrice=(z,v)=>{AE.sizePrices=AE.sizePrices||{};if(v==="")delete AE.sizePrices[z];else AE.sizePrices[z]=v};
const edSizeAt=i=>{delete AE.sizeImages[AE.sizes[i]];AE.sizes.splice(i,1);edRe()};
const edSzImg=async(el,i)=>{const f=el.files[0];if(!f)return;AE.sizeImages[AE.sizes[i]]=await shrink(f,1200);edRe()};
const edSzDel=i=>{delete AE.sizeImages[AE.sizes[i]];edRe()};
const edSizeAdd=()=>{const el=$("szin"),v=el.value.trim().slice(0,40);if(v&&!AE.sizes.some(x=>x.toLowerCase()==v.toLowerCase()))AE.sizes.push(v);edRe();$("szin").focus()};
function edValidate(){const a=AE;if(!a.name.trim())return"Please give the product a name.";if(!(+a.price>0))return"Please enter a price above 0.";
if(a.stock===""||isNaN(+a.stock)||+a.stock<0)return"Please enter how many are in stock (0 if sold out).";
const seen=new Set();for(const [i,v] of a.vars.entries()){const n=v.name.trim().toLowerCase();if(!n)return`Variation ${i+1} needs a name.`;if(seen.has(n))return`Two variations are called "${v.name.trim()}". Give each its own name.`;seen.add(n)}return""}
/* Save: the product is sent, then read back from the server. If the server did not keep the price or the variations,
   the editor stays open and says so. A dropped connection keeps the change on this device (see saveApi). */
async function edSave(){const e=edValidate();if(e){AE.err=e;renderEd();return}
AE.err="";AE.busy=1;renderEd();const a=AE,body={name:a.name.trim(),cat:a.cat.trim(),price:+a.price,was:+a.was||0,stock:Math.max(0,Math.floor(+a.stock)),desc:a.desc,img:a.img,hideStock:!!a.hideStock,note:String(a.note||"").trim(),gallery:a.gallery,sizes:sortSizes(a.sizes),sizePrices:Object.fromEntries(Object.entries(a.sizePrices||{}).filter(([k,v])=>a.sizes.includes(k)&&v!==""&&v!=null&&Number.isFinite(+v)).map(([k,v])=>[k,+v])),sizeImages:Object.fromEntries(Object.entries(a.sizeImages||{}).filter(([k,v])=>v&&a.sizes.includes(k))),
variations:a.vars.map(v=>({id:v.id,name:v.name.trim(),colorHex:v.imageUrl?"":v.colorHex||"",imageUrl:v.imageUrl,priceModifier:+v.priceModifier||0,stockCount:v.stockCount===""||v.stockCount==null?null:Math.max(0,Math.floor(+v.stockCount))}))};
const same=g=>+g.price===+body.price&&(g.variations||[]).length===body.variations.length&&(g.sizes||[]).join()===body.sizes.join();
try{
  if(a.id){const p=await saveApi("/admin/products/"+a.id,"PATCH",body,async()=>same(await api("/products/"+a.id)));delete PD[a.id];delete PL[a.id];const t=V.prods.find(x=>x.id==a.id);t?Object.assign(t,p):V.prods.unshift(p)}
  else{const p=await saveApi("/admin/products","POST",body,async r=>same(await api("/products/"+r.id)));V.prods.unshift(p)}
  edClose(1);draw();toast("Product saved")
}catch(err){if(AE){AE.busy=0;AE.err=err.message&&err.message!=="not kept"?err.message:"The server did not keep this change. Please check it and save again.";renderEd()}}}
function edClose(force){if(AE&&AE.dirty&&!force&&!confirm("Close without saving your changes?"))return;AE=null;const s=$("sheet");s&&s.remove();document.body.classList.remove("noscroll")}
async function edDelete(){if(!confirm("Delete “"+AE.name+"” for good? This can’t be undone.\n\nTip: to just take it off the shop for now, use the Visible switch instead."))return;
try{await api("/admin/products/"+AE.id,{method:"DELETE"});V.prods=V.prods.filter(x=>x.id!=AE.id);edClose(1);draw();toast("Product deleted")}catch(e){}}
addEventListener("keydown",e=>{if(e.key=="Escape"&&AE)edClose()});
/* delivery: the municipality chosen on the form, and the fee for each municipality (an empty box removes that fee) */
function setTownFee(t,v){const tf={...(V.set.townFees||{})};if(v==="")delete tf[t];else tf[t]=+v;V.set.townFees=tf;ss();draw()}
