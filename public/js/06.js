function locate(){
if(!window.isSecureContext||!navigator.geolocation)return toast("Location needs an https page in a browser that supports it. You can still tap the map.");
toast("Finding your location…");
let best=null,wid=null,t=null,fin=false,high=true;
const stopWatch=()=>{if(wid!==null)navigator.geolocation.clearWatch(wid);wid=null};
const finish=()=>{if(fin)return;fin=true;stopWatch();clearTimeout(t);
 if(!best)return toast("Couldn’t get your location. Check that location is on for this browser, or tap the map.");
 const{latitude:la,longitude:ln,accuracy:ac}=best.coords;
 toast(!inArea(la,ln)?"You seem to be outside "+AR().province+". We only deliver within the province.":ac<=60?"Location found.":"Location found, within about "+Math.round(ac)+" m. Drag the pin if it isn’t exact.")};
const take=p=>{if(fin)return;const c=p.coords;if(!best||c.accuracy<best.coords.accuracy){best=p;setPin(c.latitude,c.longitude,17,c.accuracy)}if(c.accuracy<=30)finish()};
const onErr=e=>{if(fin)return;
  if(e&&e.code===1){fin=true;stopWatch();clearTimeout(t);return toast("Location access is blocked. Allow it in your browser or phone settings, or tap the map.")}
  if(!best&&high){high=false;stopWatch();start()}};
const start=()=>{wid=navigator.geolocation.watchPosition(take,onErr,{enableHighAccuracy:high,maximumAge:0,timeout:high?12000:20000})};
/* 1) a quick, rough fix (last known or network location) so the pin appears at once */
navigator.geolocation.getCurrentPosition(take,()=>{},{enableHighAccuracy:false,maximumAge:300000,timeout:5000});
/* 2) keep refining with the best sensor for up to 20 seconds */
start();
t=setTimeout(finish,20000)}

const chg=f=>`<label class="chg">Change image<input type="file" accept="image/*" hidden onchange="${f}"></label>`;
const chgI=f=>`<label class="chg ci" title="Change image" aria-label="Change image">${ic("cam")}<input type="file" accept="image/*" hidden onchange="${f}"></label>`;
const heart=p=>{const on=(V.favs||[]).includes(p.id);return `<button class="fv${on?" on":""}${V.popId==p.id?" pop":""}" onclick="tf(${p.id})" aria-pressed="${on}" aria-label="${on?"Remove from favorites":"Add to favorites"}">${ic("heart")}${p.favs>0?`<span>${p.favs}</span>`:""}</button>`};
async function tf(id){if(!P.user)return auth();const on=(V.favs||[]).includes(id);try{await api("/favorites/"+id,{method:on?"DELETE":"POST"});V.favs=on?V.favs.filter(x=>x!=id):[...(V.favs||[]),id];V.popId=on?0:id;setTimeout(()=>V.popId=0,700);const p=V.prods.find(x=>x.id==id);if(p)p.favs=Math.max(0,(p.favs||0)+(on?-1:1));draw()}catch(e){toast("Could not update favorites")}}
/* size prices: the lowest price a shopper can pay for this product (sizes without their own price use the base price) */
const sizeFrom=p=>{if(!p.hasSizes||!p.availableSizes||!p.availableSizes.length)return null;const sp=p.sizePrices||{},pr=p.availableSizes.map(s=>sp[s]!=null?Number(sp[s]):Number(p.basePrice??p.price));return{min:Math.min(...pr),max:Math.max(...pr),list:p.availableSizes.map((s,i)=>[s,pr[i]])}};
const card=(p,i)=>{const vs=p.variations||[],opt=vs.length>0||p.hasSizes,out=p.stock<=0,dots=vs.filter(v=>v.colorHex).slice(0,5),sf=sizeFrom(p),
meta=[vs.length?vs.length+" option"+(vs.length>1?"s":""):"",p.hasSizes?p.availableSizes.length+(p.availableSizes.length>1?" sizes":" size"):""].filter(Boolean).join(" · ");
const sp0=saleOf(p),shown0=sf?sf.min:p.price,shown=sp0?cents(shown0*(100-sp0)/100):shown0,fromTxt=sf&&sf.min!==sf.max?"from ":"";
const sizeList=sf&&isA()?`<small class="sp-list" style="display:block;color:var(--mute)">${sf.list.map(([s,x])=>esc(s)+" "+peso(x)).join(" · ")}</small>`:"";
return `<div class="pc" style="--i:${i||0}" ><div class="pi">${p.img?`<img loading="lazy" src="${esc(p.img)}" alt="${esc(p.name)}">`:""}${out?'<span class="tag no">Sold out</span>':sp0?`<span class="tag">${esc(V.sale.badge||"-"+sp0+"%")}</span>`:p.was>p.price?`<span class="tag">−${Math.round((1-p.price/p.was)*100)}%</span>`:""}${isA()?chgI("imgP(this,"+p.id+")"):""}${heart(p)}</div><h4><a class="pl" href="#product/${p.id}">${esc(p.name)}</a></h4><div class="pp">${p.note?`<small style="display:block;color:var(--plum);font-weight:700">${esc(p.note)}</small>`:""}${fromTxt?"<small>"+fromTxt+"</small>":""}<b class="${sp0?"saleprice":""}">${peso(shown)}</b>${sp0?`<s class="oldprice">${peso(shown0)}</s>`:p.was>p.price?`<s>${peso(p.was)}</s>`:""}</div>${sizeList}${meta?`<div class="sws">${dots.map(v=>`<i style="--c:${esc(v.colorHex)}" title="${esc(v.name)}"></i>`).join("")}<small>${meta}</small></div>`:""}${opt?`<button onclick="go('product/${p.id}')" style="width:100%;margin-top:8px">${out?"View":"Choose"}${out?"":ic("chev")}</button>`:`<button ${out?"disabled":""} onclick="add(${p.id},this)" style="width:100%;margin-top:8px">${out?"Sold out":"Add to cart"}</button>`}</div>`};
function cgroups(L){return [...new Set(L.map(p=>p.cat||"Other"))].map(c=>{const items=L.filter(p=>(p.cat||"Other")==c);return `<div class="sec" style="margin:26px 0 12px;padding-top:0;border:0"><h2 style="font-size:20px">${esc(c)}</h2><span style="color:var(--mute)">${items.length}</span></div><div class="gr">${items.map(card).join("")}</div>`}).join("")}
