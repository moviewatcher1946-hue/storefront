const tile=(src,pick,clear,txt,cls="",multi)=>`<div class="up ${cls}${src?" has":""}"><label>${src?`<img src="${esc(src)}" alt="">`:`<span>${ic("cam")}<em>${txt}</em></span>`}<input type="file" accept="image/*" ${multi?"multiple":""} hidden onchange="${pick}"></label>${src&&clear?`<button type="button" class="x" aria-label="Remove photo" onclick="${clear}">×</button>`:""}</div>`;
const sortSizes=a=>[...a].sort((x,y)=>{const i=SIZES.indexOf(x),j=SIZES.indexOf(y);return i<0&&j<0?0:i<0?1:j<0?-1:i-j});
function edOpen(id){const p=id&&V.prods.find(x=>x.id==id);
AE=p?{id:p.id,name:p.name,cat:p.cat||"",price:p.basePrice??p.price,was:p.was||"",stock:p.stock,hideStock:!!p.hideStock,note:p.note||"",desc:p.description||"",img:p.img||"",gallery:[...(p.gallery||[])],sizes:[...(p.sizes||[])],sizeImages:{...(p.sizeImages||{})},sizePrices:{...(p.sizePrices||{})},
vars:(p.variations||[]).map(v=>({id:v.id,name:v.name,colorHex:v.colorHex||"",imageUrl:v.imageUrl||"",priceModifier:Number(v.priceModifier)||0,stockCount:v.stockCount??""}))}
:{id:0,name:"",cat:"",price:"",was:"",stock:"",desc:"",img:"",gallery:[],sizes:[],sizeImages:{},vars:[],hideStock:false,note:""};
AE.err="";AE.busy=0;AE.dirty=0;document.body.classList.add("noscroll");renderEd();setTimeout(()=>{const sh=$("sheet"),n=sh&&sh.querySelector("[data-first]");if(n&&AE&&!AE.id)n.focus()},50)}
function renderEd(){if(!AE)return;let el=$("sheet");if(!el){el=document.createElement("div");el.id="sheet";document.body.appendChild(el)}
const b=el.querySelector(".sh-body"),y=b?b.scrollTop:0;el.innerHTML=edHtml();el.querySelector(".sh-body").scrollTop=y}
const edVRow=(v,i)=>`<div class="vr">${tile(v.imageUrl,`edVImg(this,${i})`,`edV(${i},'imageUrl','');renderEd()`,"Add photo","sm")}
<div class="vf"><label class="fld">Name *<input data-n value="${esc(v.name)}" maxlength="40" placeholder="e.g. Red, Blue" oninput="edV(${i},'name',this.value)"></label>
<div class="vg"><label class="fld">Price change<input type="number" inputmode="decimal" step="0.01" value="${v.priceModifier}" oninput="edV(${i},'priceModifier',this.value)"><small>In ₱. Use − for cheaper.</small></label>
<label class="fld">Stock<input type="number" inputmode="numeric" min="0" value="${v.stockCount}" placeholder="Shared" oninput="edV(${i},'stockCount',this.value)"><small></small></label>
${v.imageUrl?"":`<label class="fld">Color<input type="color" value="${esc(v.colorHex||"#cccccc")}" oninput="edV(${i},'colorHex',this.value)"><small></small></label>`}</div></div>
<button type="button" class="g rmv" onclick="edVDel(${i})" aria-label="Remove variation">${ic("trash")}</button></div>`;
function edHtml(){const a=AE,cats=[...new Set(V.prods.map(p=>p.cat).filter(Boolean))],custom=a.sizes.map((z,i)=>[z,i]).filter(([z])=>!SIZES.includes(z));
return `<div class="sh-bg" onclick="edClose()"></div><div class="sh" role="dialog" aria-modal="true" aria-label="${a.id?"Edit product":"Add product"}">
<div class="sh-h"><h3>${a.id?"Edit product":"New product"}</h3><button type="button" class="g ib" aria-label="Close" onclick="edClose()">${ic("x")}</button></div>
<div class="sh-body"><datalist id="cats">${cats.map(c=>`<option value="${esc(c)}">`).join("")}</datalist>
<section class="sec2"><h4>1. Photos</h4>
<div class="utiles"><div class="capw">${tile(a.img,"edImg(this)","edSet('img','');renderEd()","Main photo","lg")}<small>Main</small></div>${a.gallery.map((g,i)=>tile(g,`edGalSet(this,${i})`,`edGalDel(${i})`,"")).join("")}${a.gallery.length<8?tile("","edGalAdd(this)","","More","",1):""}</div></section>
<section class="sec2"><h4>2. Details</h4>
<label class="fld">Name *<input data-first value="${esc(a.name)}" maxlength="120" placeholder="e.g. Faith over Fear T-shirt" oninput="edSet('name',this.value)"></label>
<div class="two2"><label class="fld">Price (₱) *<input type="number" inputmode="decimal" min="0" step="0.01" value="${a.price}" oninput="edSet('price',this.value)"></label>
<label class="fld">Old price (₱)<input type="number" inputmode="decimal" min="0" step="0.01" value="${a.was}" oninput="edSet('was',this.value)"><small></small></label></div>
<label class="fld">Pre-order or note (optional)<input maxlength="120" value="${esc(a.note||"")}" placeholder="e.g. Pre-order: ships in 2 weeks" oninput="edSet('note',this.value)"><small>Shown under the product name. Shoppers see it.</small></label>
<label class="fld" style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" ${a.hideStock?"checked":""} onchange="edSet('hideStock',this.checked)" style="width:auto;margin:0"> Hide the stock number from shoppers</label>
<div class="two2"><label class="fld">Stock *<input type="number" inputmode="numeric" min="0" value="${a.stock}" oninput="edSet('stock',this.value)"><small></small></label>
<label class="fld">Category<input list="cats" value="${esc(a.cat)}" maxlength="60" placeholder="Pick or type" oninput="edSet('cat',this.value)"></label></div>
<label class="fld">Description<textarea rows="5" maxlength="2000" placeholder="Describe the product" oninput="edSet('desc',this.value);$('dcnt').textContent=this.value.length+' / 2000'">${esc(a.desc)}</textarea><small id="dcnt">${a.desc.length} / 2000</small></label></section>
<section class="sec2"><h4>3. Sizes <i>optional</i></h4>
<div class="chips">${SIZES.map(z=>`<button type="button" class="chip${a.sizes.includes(z)?" on":""}" onclick="edSize('${z}')">${z}</button>`).join("")}${custom.map(([z,i])=>`<button type="button" class="chip on" onclick="edSizeAt(${i})">${esc(z)} ×</button>`).join("")}</div>
<div class="addsz"><input id="szin" maxlength="40" placeholder="Other size, e.g. 38 or Kids" onkeydown="if(event.key=='Enter'){event.preventDefault();edSizeAdd()}"><button type="button" class="g" onclick="edSizeAdd()">Add</button></div>
${a.sizes.length?`<div class="szp szprice"><h5>Price for each size</h5><div class="szg">${sortSizes(a.sizes).map(z=>`<label class="fld">Size ${esc(z)} (₱)<input type="number" inputmode="decimal" min="0" step="0.01" value="${a.sizePrices&&a.sizePrices[z]!=null?a.sizePrices[z]:""}" placeholder="Base ${a.price||""}" oninput="edSizePrice('${esc(z)}',this.value)"></label>`).join("")}</div><button type="button" class="g" style="margin-top:10px" onclick="edSizeFill()">Use base price for all</button></div><div class="szp"><h5>Photo for each size</h5><div class="szg">${sortSizes(a.sizes).map(z=>{const i=a.sizes.indexOf(z);return `<div class="szr">${tile(a.sizeImages[z],`edSzImg(this,${i})`,`edSzDel(${i})`,"Add photo","sm")}<b>${esc(z)}</b></div>`}).join("")}</div></div>`:""}</section>
<section class="sec2"><h4>4. Variations <i>optional</i></h4>
${a.vars.map(edVRow).join("")}<div class="vbtns"><button type="button" class="g" onclick="edVAdd()">${ic("plus")}Add</button><label class="btnl">${ic("cam")}Add photos<input type="file" accept="image/*" multiple hidden onchange="edVMany(this)"></label></div></section></div>
<div class="sh-f">${a.err?`<p class="sherr" role="alert">${esc(a.err)}</p>`:""}<div>${a.id?`<button type="button" class="g dgr ib" aria-label="Delete product" title="Delete product" onclick="edDelete()">${ic("trash")}</button>`:""}<span class="sp1"></span><button type="button" class="g" onclick="edClose()">Cancel</button><button type="button" onclick="edSave()" ${a.busy?"disabled":""}>${a.busy?'<span class="sp"></span>':ic("check")}${a.id?"Save":"Add"}</button></div></div></div>`}
