function pdpRefresh(){const e=$("pdp");if(!e)return;const f=document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.f;e.innerHTML=pdpInner(curP());D.fade=0;if(f){const n=e.querySelector(`[data-f="${f}"]`);if(n&&!n.disabled)n.focus()}}
const pdpV=i=>{const v=((curP()||{}).variations||[])[i];if(!v)return;D.vid=v.id;D.last="v";D.img="";D.fade=1;pdpRefresh()};
const pdpS=i=>{const p=curP();if(!p||!p.availableSizes)return;D.size=p.availableSizes[i];D.last="s";D.img="";D.fade=1;D.err=0;pdpRefresh()};
const pdpQ=d=>{D.qty+=d;pdpRefresh()};
/* a thumbnail that belongs to a variation or a size selects it too, so image, label, price and stock never disagree */
const pdpImg=i=>{const x=D.imgs[i],p=curP();if(!x||!p)return;const v=x!==p.img&&(p.variations||[]).find(y=>y.imageUrl===x&&left(p,y)>0),
z=x!==p.img&&!v&&Object.keys(p.sizeImages||{}).find(k=>p.sizeImages[k]===x&&(p.availableSizes||[]).includes(k));
if(v){D.vid=v.id;D.last="v";D.img=""}else if(z){D.size=z;D.err=0;D.last="s";D.img=""}else D.img=x;D.fade=1;pdpRefresh()};
const pdpMore=()=>{D.more=D.more?0:1;pdpRefresh()};
function pdpAdd(b){const p=curP();if(!p)return;
if(p.hasSizes&&!(p.availableSizes||[]).includes(D.size)){D.size="";D.err=1;pdpRefresh();const e=document.querySelector("#szb .opts button");if(e){e.focus({preventScroll:true});e.scrollIntoView({block:"center",behavior:RM?"auto":"smooth"})}return}
if((p.variations||[]).length&&!vOf(p,D.vid))return toast("Please choose an option");
if(left(p,vOf(p,D.vid))<=0)return toast("Sorry, that option is sold out");
cartAdd(p.id,D.vid,D.size,D.qty,b)}
function pdp(id){const lp=V.prods.find(x=>x.id==id),p=PD[id]||lp;
if(!p)return '<div class="pn" style="text-align:center">We could not find that product.<br><br><button onclick="go(\'\')">Back to shop</button></div>';
if(D.id!=id){const vs=p.variations||[],f=vs.find(x=>left(p,x)>0)||vs[0];Object.assign(D,{id,vid:f?f.id:"",size:"",last:"v",qty:1,img:"",err:0,fade:0,more:0});P.recent=[id,...(P.recent||[]).filter(x=>x!=id)].slice(0,5);save()}
if(!PD[id]&&!PL[id]){PL[id]=1;api("/products/"+id).then(d=>{PD[id]=d;if(location.hash=="#product/"+id)draw()}).catch(()=>{delete PL[id]})}
return `<p style="margin:0 0 12px"><a href="#">‹ All products</a></p><div class="pd" id="pdp">${pdpInner(p)}</div>`}
/* orders */
const CKS='<svg viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg>';
const fmtDate=x=>{const d=new Date(x);return isNaN(d)?"":d.toLocaleDateString("en-PH",{year:"numeric",month:"short",day:"numeric"})};
const addrLine=a=>a?[a.street,a.barangay,a.city,a.province].filter(Boolean).join(", ")||"Address not recorded":"Address not recorded";
const addrHtml=a=>a?[a.street,[a.barangay,a.city].filter(Boolean).join(", "),[a.province,a.postalCode].filter(Boolean).join(" "),a.country,a.note?"Note: "+a.note:""].filter(Boolean).map(esc).join("<br>"):"";
/* the receipt is fetched with the sign-in token (only the customer and the seller can open it), then written into the tab that was opened for it */
async function receiptOpen(id){const w=window.open("","_blank");try{const r=await fetch("/api/orders/"+id+"/receipt",{headers:{authorization:"Bearer "+P.token}});if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(j.error||"Could not open the receipt")}const html=await r.text();if(!w){toast("Allow pop-ups to open your receipt");return}w.document.open();w.document.write(html);w.document.close()}catch(e){if(w)w.close();toast(e.message||"Could not open the receipt")}}
const ord=o=>{const st=o.orderStatus||o.status,s=STEPS[o.method],last=s.length-1,k=st=="Awaiting payment"?-1:s.indexOf(st),cx=st=="Cancelled",pk=V.set.pickup||{},pay=o.paymentMethod||o.pay,
badge=cx?"cx":k==last?"done":"",
track=cx?'<p class="cx">This order was cancelled.</p>':`<ol class="stepper" aria-label="Order progress">${s.map((t,j)=>{const c=j<k||(j==k&&k==last)?"done":j==k?"cur":"";return `<li class="${c}"${j==k?' aria-current="step"':""}><span class="dot">${c=="done"?CKS:""}</span>${t}</li>`}).join("")}</ol>${st=="Awaiting payment"?'<p class="cx">Waiting for our team to confirm your payment</p>':""}`,
where=o.method=="pickup"?`<h4>Pickup</h4><p><b>${esc(pk.name||"Our store")}</b>${pk.addr?"<br>"+esc(pk.addr):""}<br>${o.pickup?esc(o.pickup):'<span class="mute">Pickup time to be confirmed</span>'}</p>`:`<h4>Delivery address</h4><p><b>${[o.name,o.phone].filter(Boolean).map(esc).join(" · ")||"Recipient"}</b><br>${addrHtml(o.shippingAddress)||'<span class="mute">Address not recorded</span>'}</p>`,
cash=/^(Cash on Delivery|Pay at Pickup)$/.test(pay||""),payState=cx?"Order cancelled":cash?(k==last?"Paid in cash":o.method=="pickup"?"To be paid at pickup":"To be paid on delivery"):st=="Awaiting payment"?"Awaiting payment confirmation":"Payment confirmed",
lines=(o.items||[]).map(i=>`<div class="ln"><span>${esc(i.name)}${i.v?` <small class="mute">· ${esc(i.v)}</small>`:""}${i.size?` <small class="mute">· Size ${esc(i.size)}</small>`:""}</span><span>× ${i.n}${i.price!=null?" · "+peso(i.price*i.n):""}</span></div>`).join(""),
cancel=["Awaiting payment","Pending"].includes(st)?`<button class="g btn-cancel" onclick="cancelO(${o.id})" style="margin-top:10px">Cancel order</button>`:"";
return `<div class="pn od"><div class="ob"><div><b>Order #${o.id}</b><br><small class="mute">${fmtDate(o.created)} · ${o.method=="pickup"?"Pickup":"Delivery"}</small></div><span class="badge ${badge}">${esc(st)}</span></div>${track}
<div class="ofacts"><div>${where}</div><div><h4>Mode of payment</h4><p><b>${esc(pay||"Not recorded")}</b><br><small class="mute">${payState}</small></p></div></div>
<div style="margin-top:12px">${lines}<div class="ln"><span>Subtotal</span><span>${peso(o.subtotal)}</span></div>${o.method=="delivery"?`<div class="ln"><span>Delivery fee</span><span>${peso(o.fee)}</span></div>`:""}<div class="ln" style="border:0"><b>Total</b><b>${peso(o.total)}</b></div></div>${cancel}${cx?"":`<button type="button" class="g" style="margin-top:10px" onclick="receiptOpen(${o.id})">View receipt</button>`}</div>`};
