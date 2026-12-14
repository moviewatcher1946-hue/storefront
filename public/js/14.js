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
const edSizeFill=()=>{AE.sizePrices={};for(const z of AE.sizes||[])AE.sizePrices[z]=String(AE.price||"");draw()};
const edSizePrice=(z,v)=>{AE.sizePrices=AE.sizePrices||{};if(v==="")delete AE.sizePrices[z];else AE.sizePrices[z]=v};
const edSizeAt=i=>{delete AE.sizeImages[AE.sizes[i]];AE.sizes.splice(i,1);edRe()};
const edSzImg=async(el,i)=>{const f=el.files[0];if(!f)return;AE.sizeImages[AE.sizes[i]]=await shrink(f,1200);edRe()};
const edSzDel=i=>{delete AE.sizeImages[AE.sizes[i]];edRe()};
const edSizeAdd=()=>{const el=$("szin"),v=el.value.trim().slice(0,40);if(v&&!AE.sizes.some(x=>x.toLowerCase()==v.toLowerCase()))AE.sizes.push(v);edRe();$("szin").focus()};
function edValidate(){const a=AE;if(!a.name.trim())return"Please give the product a name.";if(!(+a.price>0))return"Please enter a price above 0.";
if(a.stock===""||isNaN(+a.stock)||+a.stock<0)return"Please enter how many are in stock (0 if sold out).";
const seen=new Set();for(const [i,v] of a.vars.entries()){const n=v.name.trim().toLowerCase();if(!n)return`Variation ${i+1} needs a name.`;if(seen.has(n))return`Two variations are called “${v.name.trim()}”. Give each its own name.`;seen.add(n)}return""}
async function edSave(){const e=edValidate();if(e){AE.err=e;renderEd();return}
AE.err="";AE.busy=1;renderEd();const a=AE,body={name:a.name.trim(),cat:a.cat.trim(),price:+a.price,was:+a.was||0,stock:Math.max(0,Math.floor(+a.stock)),desc:a.desc,img:a.img,gallery:a.gallery,sizes:sortSizes(a.sizes),sizePrices:Object.fromEntries(Object.entries(a.sizePrices||{}).filter(([k,v])=>a.sizes.includes(k)&&v!==""&&v!=null&&Number.isFinite(+v)).map(([k,v])=>[k,+v])),sizeImages:Object.fromEntries(Object.entries(a.sizeImages).filter(([k,v])=>v&&a.sizes.includes(k))),
variations:a.vars.map(v=>({id:v.id,name:v.name.trim(),colorHex:v.imageUrl?"":v.colorHex||"",imageUrl:v.imageUrl,priceModifier:+v.priceModifier||0,stockCount:v.stockCount===""||v.stockCount==null?null:Math.max(0,Math.floor(+v.stockCount))}))};
try{if(a.id){const p=await api("/admin/products/"+a.id,{method:"PATCH",body});delete PD[a.id];delete PL[a.id];const t=V.prods.find(x=>x.id==a.id);t?Object.assign(t,p):V.prods.unshift(p)}else V.prods.unshift(await api("/admin/products",{method:"POST",body}));
edClose(1);draw();toast("Product saved")}catch(err){if(AE){AE.busy=0;AE.err=err.message||"Could not save. Please try again.";renderEd()}}}
function edClose(force){if(AE&&AE.dirty&&!force&&!confirm("Close without saving your changes?"))return;AE=null;const s=$("sheet");s&&s.remove();document.body.classList.remove("noscroll")}
async function edDelete(){if(!confirm("Delete “"+AE.name+"” for good? This can’t be undone.\n\nTip: to just take it off the shop for now, use the Visible switch instead."))return;
try{await api("/admin/products/"+AE.id,{method:"DELETE"});V.prods=V.prods.filter(x=>x.id!=AE.id);edClose(1);draw();toast("Product deleted")}catch(e){}}
addEventListener("keydown",e=>{if(e.key=="Escape"&&AE)edClose()});

/* ---------- store look, delivery, backup ---------- */
function adLook(){const s=V.set,f=(k,l,h)=>`<label class="fld">${l}<input value="${esc(s[k])}" onchange="V.set['${k}']=this.value;ss();theme()">${h?`<small>${h}</small>`:""}</label>`,
im=(k,l,m,h)=>`<div class="fld">${l}${tile(s[k],`up(this,'${k}',${m})`,`rm('${k}')`,"Add image","lg")}<small>${h}</small></div>`;
return `<div class="pn"><h3>Name and words</h3><div class="two2">${f("name","Shop name")}${f("tagline","Tagline","Small line under the name")}</div>${f("headline","Homepage headline","Big text on the banner")}${f("footer","Footer text")}</div>
<div class="pn"><h3>Colors</h3><div class="colors">${[["--purple","Main color","Header, side bar and headings"],["--terra","Button color","Buttons and highlights"],["--plum","Accent color","Sale badges, hearts and prices"],["--cream","Soft background","Warm background areas"]].map(([k,l,h])=>`<label class="fld">${l}<input type="color" value="${esc(s.col[k])}" oninput="V.set.col['${k}']=this.value;ss();theme()"><small>${h}</small></label>`).join("")}</div></div>
<div class="pn"><h3>Logos and banner</h3><div class="utiles2">${im("logo","Square logo",600,"Icon in the side bar")}${im("logoWide","Wide logo",900,"Shown in the top bar")}${im("logoClear","Transparent logo",600,"For purple areas")}${im("banner","Banner picture",1600,"Right side of the homepage banner")}</div></div>
<div class="pn"><h3>Store banner</h3><label class="fld"><input type="checkbox" ${s.bannerOn?"checked":""} onchange="V.set.bannerOn=this.checked;ss();theme();draw()"> Show the banner at the top of the shop</label><label class="fld">Title (bold, first line)<input maxlength="120" value="${esc(s.bannerTitle)}" onchange="V.set.bannerTitle=this.value;ss();draw()"></label><label class="fld">Message (press Enter for a new line)<textarea rows="4" maxlength="600" onchange="V.set.bannerBody=this.value;ss();draw()">${esc(s.bannerBody||s.bannerText||"")}</textarea><small>Shoppers can close it. A new title or message shows it again to everyone.</small></label></div>
<div class="pn"><h3>Homepage tiles</h3><div class="utiles3">${[0,1,2].map(i=>{const p=(s.promos||[])[i]||{};return `<div class="fld"><b>Tile ${i+1}</b>${tile(p.img,`imgT(this,${i})`,`rmT(${i})`,"Add image","")}<input placeholder="Title" value="${esc(p.t)}" onchange="pm(${i},'t',this.value)"><input placeholder="Subtitle" value="${esc(p.s)}" onchange="pm(${i},'s',this.value)"></div>`}).join("")}</div></div>
<div class="pn"><details><summary class="sum2">Terms &amp; Privacy pages</summary><label class="fld" style="margin-top:12px">Terms &amp; Conditions<textarea rows="8" onchange="V.set.terms=this.value;ss()">${esc(s.terms)}</textarea></label><label class="fld">Privacy Policy<textarea rows="8" onchange="V.set.privacy=this.value;ss()">${esc(s.privacy)}</textarea></label></details></div>
`}
