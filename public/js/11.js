/* ================= ADMIN: Orders · Products · Store look · Delivery · Backup =================
   Everything here is plain, labelled and tap-friendly. Products are edited in one sheet with an explicit Save button. */
const AD={tab:"orders",of:"todo",oq:"",pq:"",pf:"all"},LOW=5,SIZES=["XS","S","M","L","XL","2XL","3XL"];
let AE=null; /* the product being edited in the sheet (null = sheet closed) */
const TABS=[["orders","Orders","rec"],["products","Products","bag"],["support","Support","rec"],["settings","Settings","set"],["lumix","Lumix","lumix"]];
const adGo=(tab,of,pf)=>{AD.tab=tab;if(of)AD.of=of;if(pf)AD.pf=pf;draw()};

/* ---------- orders ---------- */
const ACTION=["Awaiting payment","Pending"],DONE=["Delivered","Picked up"];
const grp=o=>o.status=="Cancelled"?"cancelled":ACTION.includes(o.status)?"todo":DONE.includes(o.status)?"done":"going";
const GL={todo:"Needs action",going:"In progress",done:"Completed",cancelled:"Cancelled",all:"All"};
const STEP_BTN={"Pending":"Payment received","Packed":"Mark as packed","Out for delivery":"Out for delivery","Ready for pickup":"Ready for pickup","Delivered":"Mark as delivered","Picked up":"Mark as picked up"};
const nextStatus=o=>{const f=["Awaiting payment",...STEPS[o.method]],i=f.indexOf(o.status);return i>=0&&i<f.length-1?f[i+1]:null};
const cashPay=o=>/^(Cash on Delivery|Pay at Pickup)$/.test(o.pay||"");
const payNote=o=>o.status=="Cancelled"?"Order cancelled":cashPay(o)?(o.status==STEPS[o.method].slice(-1)[0]?"Paid in cash":o.method=="pickup"?"Collect payment at pickup":"Collect payment on delivery"):o.status=="Awaiting payment"?"Waiting for payment. Check your account, then press “Payment received”.":"Payment confirmed";
const adReady=()=>V.ol==2&&V.oScope=="all";
const pinLink=o=>{const a=o.addr||{},la=Number(a.lat),ln=Number(a.lng);return a.lat&&a.lng&&Number.isFinite(la)&&Number.isFinite(ln)?`<br><a href="https://www.openstreetmap.org/?mlat=${la}&mlon=${ln}#map=17/${la}/${ln}" target="_blank" rel="noopener">View map pin</a>`:""};
const adTog=id=>{AD.oo=AD.oo||{};AD.oo[id]=!AD.oo[id];draw()};
const adOrder=o=>{const nx=nextStatus(o),cx=o.status=="Cancelled",done=DONE.includes(o.status),op=!!(AD.oo&&AD.oo[o.id]),cnt=(o.items||[]).reduce((q,i)=>q+(+i.n||0),0),
items=(o.items||[]).map(i=>`<li><span>${esc(i.name)}${i.v?" · "+esc(i.v):""}${i.size?" · Size "+esc(i.size):""}</span><b>× ${i.n}</b></li>`).join("");
return `<article class="acard ${cx?"cx":done?"ok":""}${op?" open":""}"><div class="ah" role="button" tabindex="0" aria-expanded="${op}" onclick="adTog(${o.id})" onkeydown="if(event.key=='Enter')adTog(${o.id})"><b>#${o.id}</b><span class="badge ${cx?"cx":done?"done":""}">${esc(o.status)}</span><small>${fmtDate(o.created)}</small><strong>${peso(o.total)}</strong></div>
<p class="asum" onclick="adTog(${o.id})">${esc(o.name)} · ${cnt} item${cnt==1?"":"s"}</p>
${op?`<div class="ag"><div><h5>Customer</h5><b>${esc(o.name)}</b><br><a href="tel:${esc(o.phone)}">${esc(o.phone)}</a></div>
<div><h5>${o.method=="pickup"?"Pickup":"Deliver to"}</h5>${o.method=="pickup"?(o.pickup?esc(o.pickup):'<span class="mute">Time not set</span>'):(addrHtml(o.shippingAddress)||'<span class="mute">Address not recorded</span>')+pinLink(o)}</div>
<div><h5>Payment</h5><b>${esc(o.pay||"Not recorded")}</b><br><small>${payNote(o)}</small></div></div>
<ul class="ai">${items||'<li class="mute">No items</li>'}</ul>${o.note?`<p class="an">Note from customer: ${esc(o.note)}</p>`:""}`:""}
<div class="af">${nx?`<button type="button" onclick="adSet(${o.id},'${nx}',this)">${ic("check")}${STEP_BTN[nx]}</button>`:""}${op&&!cx&&!done?`<button type="button" class="g" onclick="adCancel(${o.id},this)">Cancel order</button>`:""}${op?`<select class="stsel" aria-label="Set status manually" onchange="adSet(${o.id},this.value,this)"><option value="" selected disabled>Other status…</option>${["Awaiting payment",...STEPS[o.method],"Cancelled"].filter(x=>x!=o.status).map(x=>`<option>${x}</option>`).join("")}</select>`:""}</div></article>`};
