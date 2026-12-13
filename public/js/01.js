
const COL={"--cream":"#E8D7BE","--terra":"#E7832D","--plum":"#A73954","--purple":"#530C6C"};
const PAY={delivery:["GCash QR","Cash on Delivery"],pickup:["GCash QR","Pay at Pickup"]};
const STEPS={delivery:["Pending","Packed","Out for delivery","Delivered"],pickup:["Pending","Packed","Ready for pickup","Picked up"]};
/* V = server data. P = this browser only (cart, address, session). G = Philippine location lists (PSGC). */
let V={set:{promos:[{},{},{}],pickup:{},col:{...COL}},prods:[],orders:[],fees:{},defaultFee:100,views:0,gid:"",ol:0},S={q:"",cat:"",max:""};
let P={recent:[],cart:[],user:null,token:"",addr:{},ck:null,toured:0,m:"delivery",ct:{},pk:"",note:""};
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
if("serviceWorker" in navigator)addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
{const off=()=>{const b=$("offline");if(b)b.hidden=navigator.onLine};addEventListener("offline",off);addEventListener("online",()=>{off();load().then(()=>draw()).catch(()=>{});if(MP.failed)mountMap()});addEventListener("DOMContentLoaded",off)}
const ek=k=>encodeURIComponent(k).replace(/'/g,"%27");
/* locations: fetched once per list, cached by the server too */
