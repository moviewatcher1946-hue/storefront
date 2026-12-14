function adOrderList(){
if(V.ol==3&&V.oScope=="all")return '<div class="empty">Could not load orders.<br><br><button type="button" onclick="V.ol=0;draw()">Try again</button></div>';
if(!adReady())return '<div class="empty">Loading orders…</div>';
const q=AD.oq.trim().toLowerCase(),list=V.orders.filter(o=>(AD.of=="all"||grp(o)==AD.of)&&(!q||("#"+o.id+" "+o.name+" "+o.phone).toLowerCase().includes(q)));
if(!list.length)return `<div class="empty">${q?"No orders match your search.":AD.of=="todo"?"All caught up. Nothing needs action right now.":"No orders here yet."}</div>`;
return list.map(adOrder).join("")}
const adOrders=()=>{const cnt=k=>!adReady()?"":k=="all"?V.orders.length:V.orders.filter(o=>grp(o)==k).length;
return `<div class="chips scroll">${Object.keys(GL).map(k=>`<button type="button" class="chip${AD.of==k?" on":""}" onclick="AD.of='${k}';AD.fx=1;draw()">${GL[k]} <b>${cnt(k)}</b></button>`).join("")}</div>
<div class="sbar"><input type="search" placeholder="Search by order number, name or phone" value="${esc(AD.oq)}" oninput="AD.oq=this.value;$('alist').innerHTML=adOrderList()"></div><div id="alist">${adOrderList()}</div>`};
async function adSet(id,s,b){if(b&&b.tagName=="BUTTON"){b.disabled=true;b.innerHTML='<span class="sp"></span>'}await setSt(id,s)}
function adCancel(id,b){if(confirm("Cancel order #"+id+"? The items go back into stock."))adSet(id,"Cancelled",b)}

/* ---------- products ---------- */
const cntP=k=>k=="all"?V.prods.length:k=="low"?V.prods.filter(p=>!p.arch&&p.stock<=LOW).length:V.prods.filter(p=>p.arch).length;
/* the admin row shows every size with its price, so it matches what the shop shows (a size without its own price shows the base price) */
const adPrices=p=>{const f=sizeFrom(p);return f?"Sizes: "+f.list.map(([s,x])=>esc(s)+" "+peso(x)).join(" · "):peso(p.price)};
const adRow=p=>{const nv=(p.variations||[]).length,ns=(p.sizes||[]).length;
return `<article class="arow${p.arch?" off":""}"><div class="at">${p.img?`<img src="${esc(p.img)}" alt="" loading="lazy">`:ic("cam")}</div>
<div class="am"><b>${esc(p.name)}</b><small>${esc(p.cat||"No category")} · ${adPrices(p)}${p.was>p.price?` <s>${peso(p.was)}</s>`:""}</small><small>${nv?nv+(nv>1?" variations":" variation"):"No variations"} · ${ns?ns+(ns>1?" sizes":" size"):"No sizes"}</small>
<span>${p.stock<=0?'<span class="badge cx">Sold out</span>':p.stock<=LOW?`<span class="badge">Only ${p.stock} left</span>`:""}${p.arch?' <span class="badge">Hidden from shop</span>':""}</span></div>
<label class="qs">Stock<input type="number" inputmode="numeric" min="0" value="${p.stock}" onchange="adStock(${p.id},this)"></label>
<div class="aa"><button type="button" onclick="edOpen(${p.id})">Edit</button><label class="sw2" title="Show this product in the shop"><input type="checkbox" ${p.arch?"":"checked"} onchange="adShow(${p.id},this.checked)"><i></i><span>${p.arch?"Hidden":"Visible"}</span></label></div></article>`};
function adProdList(){const q=AD.pq.trim().toLowerCase(),list=V.prods.filter(p=>(AD.pf=="all"||(AD.pf=="low"?!p.arch&&p.stock<=LOW:p.arch))&&(!q||(p.name+" "+(p.cat||"")).toLowerCase().includes(q)));
if(!V.prods.length)return `<div class="empty"><b>No products yet.</b><br>Add your first product — it only takes a minute.<br><br><button type="button" onclick="edOpen(0)">${ic("plus")}Add product</button></div>`;
return list.map(adRow).join("")||'<div class="empty">No products match.</div>'}
const adProducts=()=>`${adSale()}<div class="tb"><div class="sbar"><input type="search" placeholder="Search products" value="${esc(AD.pq)}" oninput="AD.pq=this.value;$('plist').innerHTML=adProdList()"></div><button type="button" onclick="edOpen(0)">${ic("plus")}Add product</button></div>
<div class="chips scroll">${[["all","All"],["low","Low stock"],["hidden","Hidden"]].map(([k,l])=>`<button type="button" class="chip${AD.pf==k?" on":""}" onclick="AD.pf='${k}';AD.fx=1;draw()">${l} <b>${cntP(k)}</b></button>`).join("")}</div><div id="plist">${adProdList()}</div>`;
const adStock=(id,el)=>pp(id,{stock:Math.max(0,Math.floor(+el.value||0))}).then(p=>{if(p)toast("Stock saved");draw()});
const adShow=(id,on)=>pp(id,{arch:!on}).then(p=>{if(p)toast(on?"Now visible in the shop":"Hidden from the shop");draw()});

/* ---------- the product editor sheet ---------- */
