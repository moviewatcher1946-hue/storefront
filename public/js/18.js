async function sendSupport(){const v=id=>$(id).value.trim(),b=$("sb"),tr=(V.supPrefill||{}).transcript,incl=false,body={name:v("sn"),contact:v("sc"),topic:$("st").value,message:v("sm")};
if(body.name.length<2)return toast("Enter your name");if(body.contact.length<5)return toast("Enter a phone number or email");if(body.message.length<10)return toast("Write at least 10 characters");if(incl)body.message=(body.message+"\n\n— Chat with Lumix —\n"+tr.slice(0,1500)).slice(0,2000);
b.disabled=true;try{await api("/support",{method:"POST",body});V.supPrefill=null;V.chat=[];toast("Thanks! We’ve got your message.");go("support");draw()}catch(e){}finally{b.disabled=false}}
function adShip(){const s=V.set,pk=s.pickup||{},A=AR(),
pt=(k,l,h)=>`<label class="fld">${l}<input value="${esc(pk[k])}" onchange="V.set.pickup={...V.set.pickup,${k}:this.value};ss()">${h?`<small>${h}</small>`:""}</label>`;
return `<div class="pn"><h3>Delivery fees</h3><label class="fld" style="margin:0 0 12px"><input type="checkbox" ${s.mapFull?"checked":""} onchange="setMapFull(this.checked)"> Show the full map to customers</label>
<label class="fld" style="max-width:280px">Standard fee (₱)<input type="number" inputmode="decimal" min="0" value="${V.defaultFee}" onchange="V.defaultFee=+this.value;V.set.defaultFee=V.defaultFee;ss();draw()"><small></small></label>
<div class="regs">${A.towns.map(t=>`<label class="fld">${esc(t.name)} (₱)<input type="number" inputmode="decimal" min="0" placeholder="${V.defaultFee}" value="${(s.townFees||{})[t.name]??""}" onchange="setTownFee('${esc(t.name)}',this.value)"></label>`).join("")}</div></div>
<div class="pn"><h3>Pickup</h3><div class="two2">${pt("name","Pickup place")}${pt("hours","Pickup hours")}</div>${pt("addr","Pickup address")}</div>${ppAdmin()}`}
const adBackup=()=>`<div class="pn"><h3>Backup</h3><button type="button" onclick="bk()">${ic("dl")}Download backup</button></div>
<div class="pn"><h3>Restore</h3><input type="file" id="bkf" accept=".json,application/json" style="display:none" onchange="bkRestore(this)"><button type="button" onclick="document.getElementById('bkf').click()">Restore from file</button></div>`;

/* ---------- limited sale: start and stop. The server works out the countdown; the shop shows it from the server's clock. ---------- */
function saleTog(id){AD.saleIds=AD.saleIds||[];const i=AD.saleIds.indexOf(id);i<0?AD.saleIds.push(id):AD.saleIds.splice(i,1);draw()}
async function saleStart(){const sd=Date.parse(AD.saleStartAt||"");const body={label:AD.saleLabel||"Limited sale",percentOff:+(AD.salePct||10),durationMin:+(AD.saleDur||60),atZero:AD.saleZero=="repeat"?"repeat":"end",productIds:AD.saleIds||[],message:AD.saleMsg||"",badge:AD.saleBadge||"",color:AD.saleColor||"",countdownLabel:AD.saleCd||"",showCountdown:AD.saleShowCd!==false,startsAt:sd>0?new Date(sd).toISOString():""};
try{await api("/admin/sale/start",{method:"POST",body});await load();toast("Sale started");draw()}catch(e){}}
async function saleStop(){try{await api("/admin/sale/stop",{method:"POST"});await load();toast("Sale stopped");draw()}catch(e){}}
function adSale(){const s=V.sale,live=!!s,pick=AD.saleIds||[],shown=V.prods.filter(p=>!p.arch);
return `<div class="pn"><h3>Sale</h3><p class="hint">${live?`Running: ${esc(s.label||"Limited sale")} · ${s.percentOff}% off · ends ${esc(new Date(s.endsAt).toLocaleString("en-PH"))}`:"No sale is running."}</p>
<label class="fld">Name<input maxlength="80" value="${esc(AD.saleLabel||"Limited sale")}" oninput="AD.saleLabel=this.value"></label>
<label class="fld">Message<input maxlength="200" value="${esc(AD.saleMsg||"")}" placeholder="e.g. 20% off the Institute pins" oninput="AD.saleMsg=this.value"></label>
<div class="two2"><label class="fld">Badge<input maxlength="24" value="${esc(AD.saleBadge||"")}" placeholder="e.g. Holiday deal" oninput="AD.saleBadge=this.value"></label>
<label class="fld">Countdown label<input maxlength="30" value="${esc(AD.saleCd||"")}" placeholder="ends in" oninput="AD.saleCd=this.value"></label></div>
<div class="two2"><label class="fld">Bar color<input type="color" value="${AD.saleColor||"#a73954"}" oninput="AD.saleColor=this.value"></label>
<label class="fld">Starts at<input type="datetime-local" value="${AD.saleStartAt||""}" oninput="AD.saleStartAt=this.value"></label></div>
<label class="fld"><input type="checkbox" ${AD.saleShowCd!==false?"checked":""} onchange="AD.saleShowCd=this.checked"> Show the countdown</label>
<div class="two2"><label class="fld">Percent off<input type="number" min="1" max="90" value="${AD.salePct||10}" oninput="AD.salePct=this.value"></label>
<label class="fld">Minutes<input type="number" min="1" max="10080" value="${AD.saleDur||60}" oninput="AD.saleDur=this.value"></label></div>
<label class="fld">At zero<select onchange="AD.saleZero=this.value"><option value="end" ${AD.saleZero!="repeat"?"selected":""}>End</option><option value="repeat" ${AD.saleZero=="repeat"?"selected":""}>Repeat</option></select></label>
<p class="hint">Products</p><div class="chips">${shown.map(p=>`<button type="button" class="chip${pick.includes(p.id)?" on":""}" onclick="saleTog(${p.id})">${esc(p.name)}</button>`).join("")||'<span class="hint">Add products first.</span>'}</div>
<div class="af"><button type="button" onclick="saleStart()">Start</button>${live?'<button type="button" class="g" onclick="saleStop()">Stop</button>':""}</div></div>`}

/* ---------- the page ---------- */
const adSettings=()=>{const sub=AD.sub||"look";return `<div class="chips">${[["look","Store"],["ship","Delivery"],["sale","Sale"],["backup","Backup"]].map(([k,l])=>`<button type="button" class="chip${sub==k?" on":""}" onclick="AD.sub='${k}';AD.fx=1;draw()">${l}</button>`).join("")}</div>${sub=="ship"?adShip():sub=="sale"?adSale():sub=="backup"?adBackup():adLook()}${sub=="look"?adSupportContact():""}`};
function admin(){if(!isA())return '<div class="pn" style="text-align:center">Admin access only. Use Sign in with a Google account listed as admin.</div>';
const AL=adReady()?V.orders:[],todo=AL.filter(o=>grp(o)=="todo").length,going=AL.filter(o=>grp(o)=="going").length,low=cntP("low"),sales=AL.filter(o=>o.status!="Cancelled").reduce((a,o)=>a+o.total,0),
c=(n,l,cls,on)=>on?`<button type="button" class="stat ${cls}" onclick="${on}"><b>${n}</b><span>${l}</span></button>`:`<div class="stat"><b>${n}</b><span>${l}</span></div>`,
body=AD.tab=="products"?adProducts():AD.tab=="settings"?adSettings():AD.tab=="support"?adSupport():AD.tab=="lumix"?adLumix():adOrders();
const fx=AD.fx;AD.fx=0;
return `<div class="adm${fx?" fx":""}"><div class="admtop"><h2 class="ph">Admin</h2><a onclick="go('')">View shop</a></div>
<div class="stats">${c(adReady()?todo:"…","Needs action",todo?"hot":"","adGo('orders','todo')")}${c(adReady()?going:"…","In progress","","adGo('orders','going')")}${c(low,"Low stock",low?"hot":"","adGo('products','','low')")}${c(adReady()?peso(sales):"…","Sales")}${c(V.views??"–","Visits")}</div>
<nav class="tabs" role="tablist">${TABS.map(([k,l,i])=>`<button type="button" role="tab" aria-selected="${AD.tab==k}" class="tab${AD.tab==k?" on":""}" data-k="${k}" onclick="AD.tab='${k}';AD.fx=1;draw()">${ic(i)}${l}${k=="orders"&&todo?`<span class="n">${todo}</span>`:""}</button>`).join("")}</nav><section>${body}</section></div>`}

/* admin: church and event pickup places, each with its own date and time */
function ppAdmin(){const list=V.set.pickupPlaces||[];
return `<div class="pn"><h3>Church and event places</h3>${list.map((x,i)=>`<div class="pp2"><input placeholder="Name" value="${esc(x.name)}" onchange="ppSet(${i},'name',this.value)"><input placeholder="Address" value="${esc(x.addr)}" onchange="ppSet(${i},'addr',this.value)"><label class="fld">Date and time<input type="datetime-local" value="${bnLocal(x.when)}" onchange="ppSet(${i},'when',bnFromLocal(this.value))"></label><input placeholder="Note" value="${esc(x.note||"")}" onchange="ppSet(${i},'note',this.value)"><button type="button" class="g" onclick="ppDel(${i})">Remove</button></div>`).join("")}<button type="button" class="g" onclick="ppAdd()">Add place</button></div>`}
function ppSet(i,k,v){const l=[...(V.set.pickupPlaces||[])];l[i]={...l[i],[k]:v};V.set.pickupPlaces=l;ss()}
function ppAdd(){V.set.pickupPlaces=[...(V.set.pickupPlaces||[]),{id:Math.random().toString(36).slice(2,10),name:"",addr:"",when:"",note:""}];ss();draw()}
function ppDel(i){V.set.pickupPlaces=(V.set.pickupPlaces||[]).filter((_,j)=>j!==i);ss();draw()}
