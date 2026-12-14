async function sendSupport(){const v=id=>$(id).value.trim(),b=$("sb"),tr=(V.supPrefill||{}).transcript,incl=!!tr&&!!($("sincl")&&$("sincl").checked),body={name:v("sn"),contact:v("sc"),topic:$("st").value,message:v("sm")};
if(body.name.length<2)return toast("Enter your name");if(body.contact.length<5)return toast("Enter a mobile number or email we can reach you on");if(body.message.length<10)return toast("Tell us a little more (at least 10 characters)");if(incl)body.message=(body.message+"\n\n— Chat with Lumix —\n"+tr.slice(0,1500)).slice(0,2000);
b.disabled=true;try{await api("/support",{method:"POST",body});V.supPrefill=null;V.chat=[];toast("Thanks! We’ve got your message.");go("support");draw()}catch(e){}finally{b.disabled=false}}
function adShip(){const s=V.set,pk=s.pickup||{},A=AR(),
pt=(k,l,h)=>`<label class="fld">${l}<input value="${esc(pk[k])}" onchange="V.set.pickup={...V.set.pickup,${k}:this.value};ss()">${h?`<small>${h}</small>`:""}</label>`;
return `<div class="pn"><h3>Delivery fees</h3><label class="fld" style="margin:0 0 12px"><input type="checkbox" ${s.mapFull?"checked":""} onchange="setMapFull(this.checked)"> Show the full map to customers (off = Oriental Mindoro only)</label><p class="hint">Delivery is limited to <b>${esc(A.province)}</b> (${esc(A.region)}). Region and province are fixed on the shop page. Set the fee for each municipality. Leave a box empty to use the standard fee.</p>
<label class="fld" style="max-width:280px">Standard fee (₱)<input type="number" inputmode="decimal" min="0" value="${V.defaultFee}" onchange="V.defaultFee=+this.value;V.set.defaultFee=V.defaultFee;ss();draw()"><small>Used for any municipality without its own fee.</small></label>
<div class="regs">${A.towns.map(t=>`<label class="fld">${esc(t.name)} (₱)<input type="number" inputmode="decimal" min="0" placeholder="${V.defaultFee}" value="${(s.townFees||{})[t.name]??""}" onchange="setTownFee('${esc(t.name)}',this.value)"></label>`).join("")}</div></div>
<div class="pn"><h3>Pickup</h3><div class="two2">${pt("name","Pickup place","e.g. Our school booth")}${pt("hours","Pickup hours","e.g. Mon–Fri, 12–1 PM")}</div>${pt("addr","Pickup address")}</div>`}
const adBackup=()=>`<div class="pn"><h3>Backup</h3><p class="hint">Keep this file somewhere safe.</p><button type="button" onclick="bk()">${ic("dl")}Download backup</button></div>
<div class="pn"><h3>Restore backup</h3><p class="hint">Adds back or updates items from the file. Nothing is deleted.</p><input type="file" id="bkf" accept=".json,application/json" style="display:none" onchange="bkRestore(this)"><button type="button" onclick="document.getElementById('bkf').click()">Restore from file</button></div>`;

/* ---------- limited sale: start and stop. The server works out the countdown; the shop shows it from the server's clock. ---------- */
function saleTog(id,vid){AD.saleTargets=AD.saleTargets||[];const v=vid||"",i=AD.saleTargets.findIndex(t=>t.id===id&&t.vid===v);i<0?AD.saleTargets.push({id,vid:v}):AD.saleTargets.splice(i,1);draw()}
async function saleStart(){const body={label:AD.saleLabel||"Limited sale",percentOff:+(AD.salePct||10),durationMin:+(AD.saleDur||60),atZero:AD.saleZero=="repeat"?"repeat":"end",stockLimit:+(AD.saleUnits||0),endAction:AD.saleEnd=="soldout"?"soldout":"base",targets:AD.saleTargets||[]};
try{await api("/admin/sale/start",{method:"POST",body});await load();toast("Sale started");draw()}catch(e){}}
async function saleStop(){try{await api("/admin/sale/stop",{method:"POST"});await load();toast("Sale stopped");draw()}catch(e){}}
function adSale(){const s=V.sale,live=!!s,pick=AD.saleTargets||[],on=(id,vid)=>pick.some(t=>t.id===id&&t.vid===(vid||"")),shown=V.prods.filter(p=>!p.arch);
const status=live?`Running: ${esc(s.label||"Limited sale")} · ${s.percentOff||s.pct}% off${s.left!=null?` · ${s.left} left`:""} · ${s.endAction=="soldout"?"then out of stock":"then base price"} · ends ${esc(new Date(s.endsAt).toLocaleString("en-PH"))}`:"No sale is running.";
return `<div class="pn"><h3>Limited sale</h3><p class="hint">${status}</p>
<label class="fld">Name shoppers see<input maxlength="80" value="${esc(AD.saleLabel||"Limited sale")}" oninput="AD.saleLabel=this.value"></label>
<div class="two2"><label class="fld">Percent off (1–90)<input type="number" min="1" max="90" value="${AD.salePct||10}" oninput="AD.salePct=this.value"></label>
<label class="fld">Lasts (minutes, up to 10080)<input type="number" min="1" max="10080" value="${AD.saleDur||60}" oninput="AD.saleDur=this.value"></label></div>
<div class="two2"><label class="fld">Units on sale (0 = no limit)<input type="number" min="0" max="100000" value="${AD.saleUnits||0}" oninput="AD.saleUnits=this.value"><small>The sale ends when these sell out.</small></label>
<label class="fld">When it ends<select onchange="AD.saleEnd=this.value"><option value="base" ${AD.saleEnd!="soldout"?"selected":""}>Back to base price</option><option value="soldout" ${AD.saleEnd=="soldout"?"selected":""}>Out of stock</option></select></label></div>
<label class="fld">When the timer hits zero<select onchange="AD.saleZero=this.value"><option value="end" ${AD.saleZero!="repeat"?"selected":""}>End the sale</option><option value="repeat" ${AD.saleZero=="repeat"?"selected":""}>Start it again</option></select></label>
<p class="hint">Products and variations in this sale. Pick a whole product, or just one of its colors or options.</p>
<div class="chips">${shown.map(p=>{const vs=p.variations||[];return `<div style="width:100%"><button type="button" class="chip${on(p.id,"")?" on":""}" onclick="saleTog(${p.id},'')">${esc(p.name)} · whole product</button>${vs.length?`<div class="chips" style="margin:6px 0 10px 12px">${vs.map(v=>`<button type="button" class="chip${on(p.id,v.id)?" on":""}" onclick="saleTog(${p.id},'${esc(v.id)}')">${esc(v.name)}</button>`).join("")}</div>`:""}</div>`}).join("")||'<span class="hint">Add products first.</span>'}</div>
<div class="af"><button type="button" onclick="saleStart()">Start sale</button>${live?'<button type="button" class="g" onclick="saleStop()">Stop sale</button>':""}</div></div>`}

/* ---------- the page ---------- */
const adSettings=()=>{const sub=AD.sub||"look";return `<div class="chips">${[["look","Store look"],["ship","Delivery & pickup"],["backup","Backup"]].map(([k,l])=>`<button type="button" class="chip${sub==k?" on":""}" onclick="AD.sub='${k}';AD.fx=1;draw()">${l}</button>`).join("")}</div>${sub=="ship"?adShip():sub=="backup"?adBackup():adLook()}`};
function admin(){if(!isA())return '<div class="pn" style="text-align:center">Admin access only. Use Sign in with a Google account listed as admin.</div>';
const AL=adReady()?V.orders:[],todo=AL.filter(o=>grp(o)=="todo").length,going=AL.filter(o=>grp(o)=="going").length,low=cntP("low"),sales=AL.filter(o=>o.status!="Cancelled").reduce((a,o)=>a+o.total,0),
c=(n,l,cls,on)=>on?`<button type="button" class="stat ${cls}" onclick="${on}"><b>${n}</b><span>${l}</span></button>`:`<div class="stat"><b>${n}</b><span>${l}</span></div>`,
body=AD.tab=="products"?adProducts():AD.tab=="settings"?adSettings():AD.tab=="support"?adSupport():AD.tab=="lumix"?adLumix():adOrders();
const fx=AD.fx;AD.fx=0;
return `<div class="adm${fx?" fx":""}"><div class="admtop"><h2 class="ph">Admin</h2><a onclick="go('')">View shop</a></div>
<div class="stats">${c(adReady()?todo:"…","Orders need action",todo?"hot":"","adGo('orders','todo')")}${c(adReady()?going:"…","Orders in progress","","adGo('orders','going')")}${c(low,"Low or sold out",low?"hot":"","adGo('products','','low')")}${c(adReady()?peso(sales):"…","Total sales")}${c(V.views??"–","Shop visits")}</div>
<nav class="tabs" role="tablist">${TABS.map(([k,l,i])=>`<button type="button" role="tab" aria-selected="${AD.tab==k}" class="tab${AD.tab==k?" on":""}" data-k="${k}" onclick="AD.tab='${k}';AD.fx=1;draw()">${ic(i)}${l}${k=="orders"&&todo?`<span class="n">${todo}</span>`:""}</button>`).join("")}</nav><section>${body}</section></div>`}
