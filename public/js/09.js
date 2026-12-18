/* V.ol: 0 = needs loading, 1 = loading, 2 = loaded, 3 = failed. V.oScope: "mine" (Orders page) or "all" (Admin, admins only). */
function orders(){if(!P.user)return '<div class="pn" style="text-align:center">Sign in to see your orders.</div>';
const body=V.ol==2&&V.oScope=="mine"?(V.orders.map(ord).join("")||'<div class="pn" style="text-align:center">No orders yet.<br><br><button onclick="go(\\'\\')">Start shopping</button></div>'):V.ol==3&&V.oScope=="mine"?'<div class="pn" style="text-align:center">Could not load your orders.<br><br><button onclick="V.ol=0;draw()">Try again</button></div>':'<div class="pn">Loading…</div>';
return `<h2 class="ph">Your orders</h2>`+body}
/* cart */
const vOf=(p,id)=>(p.variations||[]).find(x=>x.id==id||x.name==id);
/* sale: the same rule the server uses at checkout (size price or base price, minus the sale %, then the option modifier added on top) */
const saleOf=p=>{const s=V.sale;return s&&s.endsAt&&Array.isArray(s.ids)&&s.ids.includes(p.id)&&Date.parse(s.endsAt)>Date.now()+(V.clockOff||0)?+s.pct||+s.percentOff||0:0};
const cents=x=>Math.round(x*100)/100;
const listUnit=(p,id,size)=>{const v=vOf(p,id),sp=size&&p.sizePrices?p.sizePrices[size]:undefined;return Math.max(0,(sp!=null&&sp!==""?Number(sp):Number(p.basePrice))+(v?Number(v.priceModifier)||0:0))};
const unit=(p,id,size)=>{const v=vOf(p,id),sp=size&&p.sizePrices?p.sizePrices[size]:undefined,base=sp!=null&&sp!==""?Number(sp):Number(p.basePrice),pc=saleOf(p),d=pc?cents(base*(100-pc)/100):base;return Math.max(0,cents(d+(v?Number(v.priceModifier)||0:0)))};
const sizeOk=(p,s)=>!p.hasSizes||(!!s&&p.availableSizes.includes(s));
const needsOpt=c=>{const p=V.prods.find(x=>x.id==c.id);return !!p&&(!sizeOk(p,c.size)||((p.variations||[]).length>0&&!vOf(p,c.vid)))};
/* how many of this cart line can exist: capped by product stock and by variation stock, both shared with the product's other cart lines */
const room=(p,vid,k)=>{const v=vOf(p,vid),used=f=>P.cart.filter(x=>x.id==p.id&&x.k!=k&&f(x)).reduce((a,x)=>a+x.n,0);
return Math.max(0,Math.min(99,p.stock-used(()=>true),v&&v.stockCount!=null?v.stockCount-used(x=>vOf(p,x.vid)===v):1e9))};
function cartAdd(id,vid,size,n,b){const p=V.prods.find(x=>x.id==id);if(!p)return toast("That product is no longer available");
const v=vOf(p,vid),vid2=v?v.id:"",size2=p.hasSizes?size||"":"";
if(!sizeOk(p,size2))return toast("Please select a size");
if((p.variations||[]).length&&!v)return toast("Please choose an option");
const k=[id,vid2,size2].join("|"),c=P.cart.find(x=>x.k==k),cap=room(p,vid2,k),add=Math.min(n,cap-(c?c.n:0));
if(add<=0)return toast(cap?"You already have all "+cap+" available in your cart":"Sorry, that item is sold out");
P.recent=[id,...(P.recent||[]).filter(x=>x!=id)].slice(0,5);c?c.n+=add:P.cart.push({k,id,vid:vid2,size:size2,n:add});save();theme();
if(add<n)toast("Only "+cap+" available, added "+add);else if(b&&!b.classList.contains("ok")){const t=b.innerHTML;b.classList.add("ok");b.innerHTML=CK;setTimeout(()=>{b.classList.remove("ok");b.innerHTML=t},1100)}else toast("Added to cart")}
const add=(id,b)=>cartAdd(id,"","",1,b);
function qty(k,d){k=decodeURIComponent(k);const c=P.cart.find(x=>x.k==k);if(!c)return;if(d>0){const p=V.prods.find(x=>x.id==c.id);if(p&&c.n+d>room(p,c.vid,k))return toast("No more stock available")}c.n+=d;if(c.n<=0)P.cart=P.cart.filter(x=>x!=c);save();theme();draw()}
const fee=()=>P.m=="delivery"&&P.addr.city?townFee(P.addr.city):0;
function slots(){const o=[],n=new Date;for(let d=0;d<4;d++)for(const h of[10,13,16]){const t=new Date(n);t.setDate(n.getDate()+d);t.setHours(h,0,0,0);if(t-n<36e5)continue;o.push(t.toLocaleDateString("en-PH",{weekday:"short",month:"short",day:"numeric"})+" · "+t.toLocaleTimeString("en-PH",{hour:"numeric",minute:"2-digit"}))}return o.slice(0,9)}
function setM(m){P.m=m;save();const s=document.querySelector(".seg");if(s)s.dataset.v=m;setTimeout(draw,RM?0:280)}
function cart(){const L=P.cart.map(c=>({...c,p:V.prods.find(p=>p.id==c.id)})).filter(c=>c.p),sub=L.reduce((a,c)=>a+unit(c.p,c.vid,c.size)*c.n,0);
if(!L.length)return '<div class="pn" style="text-align:center">Your cart is empty.</div>';
const dl=P.m=="delivery",pk=V.set.pickup||{},sl=slots();if(!sl.includes(P.pk))P.pk=sl[0]||"";const ct=P.ct;if(!ct.name&&P.user)ct.name=P.user.name;
return `<h2 class="ph">Your cart</h2><div class="two"><div><div class="pn">${L.map((c,i)=>`<div class="ln" style="--i:${i}"><span>${esc(c.p.name)}${vOf(c.p,c.vid)?" · "+esc(vOf(c.p,c.vid).name):""}${c.size?" · Size "+esc(c.size):""}<br><small style="color:var(--mute)">${peso(unit(c.p,c.vid,c.size))} each</small>${needsOpt(c)?`<br><a href="#product/${c.id}" style="color:var(--plum)">Choose options →</a>`:""}${c.n>room(c.p,c.vid,c.k)?`<br><small style="color:var(--plum)">Only ${room(c.p,c.vid,c.k)} available. Lower the quantity.</small>`:""}</span><span class="qt"><button class="g" onclick="qty('${ek(c.k)}',-1)">−</button><b class="bp">${c.n}</b><button class="g" onclick="qty('${ek(c.k)}',1)">+</button> ${saleOf(c.p)?`<s>${peso(listUnit(c.p,c.vid,c.size)*c.n)}</s> `:""}<b>${peso(unit(c.p,c.vid,c.size)*c.n)}</b> <a onclick="qty('${ek(c.k)}',-999)">remove</a></span></div>`).join("")}</div>
<div class="pn"><h3>Delivery or pickup?</h3><div class="seg" data-v="${P.m}"><i></i><button onclick="setM('delivery')">Delivery</button><button onclick="setM('pickup')">Pickup</button></div>
<div class="row" style="margin-top:12px"><label>Full name<input value="${esc(ct.name)}" onchange="P.ct.name=this.value;save()"></label><label>Mobile number<input type="tel" value="${esc(ct.phone)}" onchange="P.ct.phone=this.value;save()"></label></div></div>
${dl?addr():pickupBlock(pk,sl)}
<label class="lb pn" style="display:grid">Note to seller (optional)<textarea style="width:100%" onchange="P.note=this.value;save()">${esc(P.note)}</textarea></label></div>
<div class="pn sum"><h3>Payment</h3><select id="pay" style="width:100%" onchange="payHint()">${PAY[P.m].map(x=>`<option>${x}</option>`).join("")}</select><div id="ph">${payHtml(PAY[P.m][0])}</div>
<p>Subtotal ${peso(sub)}<br>${dl?"Delivery "+(P.addr.city?peso(fee()):"choose a municipality"):"Pickup · Free"}<br><span class="tot">${peso(sub+fee())}</span></p><button id="po" onclick="order()" style="width:100%">Place order</button></div></div>`}

/* pickup: the main place (time slots) or a church or event place with its own date and time */
function pickupBlock(pk,sl){
  const places=V.set.pickupPlaces||[],cur=P.pkPlace||"main",sec=places.find(x=>x.id===cur);
  const opts=[`<option value="main" ${cur=="main"?"selected":""}>${esc(pk.name||"Our store")}</option>`].concat(places.map(x=>`<option value="${esc(x.id)}" ${cur==x.id?"selected":""}>${esc(x.name)}</option>`)).join("");
  const sel=`<label class="lb">Pickup place<select id="pkp" onchange="P.pkPlace=this.value;save();draw()">${opts}</select></label>`;
  const info=sec?`<p style="margin:12px 0 0"><b>${esc(sec.name)}</b><br>${esc(sec.addr||"")}<br>${sec.when?esc(new Date(sec.when).toLocaleString("en-PH",{dateStyle:"medium",timeStyle:"short"})):'<span class="mute">Date to be announced</span>'}${sec.note?"<br><small>"+esc(sec.note)+"</small>":""}</p>`:`<p style="margin:12px 0 0"><b>${esc(pk.name||"Our store")}</b><br>${esc(pk.addr||"Address coming soon")}<br><small>${esc(pk.hours||"")}</small></p>`;
  const slot=sec?"":`<label class="lb" style="margin-top:12px">Pickup time<select id="pk" onchange="P.pk=this.value;save()">${sl.map(s=>`<option ${s==P.pk?"selected":""}>${s}</option>`).join("")}</select></label>`;
  return `<div class="pn"><h3>Pickup</h3>${sel}${info}${slot}</div>`;
}
