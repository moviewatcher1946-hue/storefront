const showHint=()=>{const h=$("pinhint");if(h)h.innerHTML=pinHint()};
/* barangay suggestions come from the PSGC list when it is reachable; typing always works when it is not */
function brgyHints(a){const paths=["/regions"],reg=(G.data["/regions"]||[]).find(r=>/mimaropa/i.test(r.name));
if(reg)paths.push("/regions/"+reg.code+"/provinces");const prv=reg&&(G.data["/regions/"+reg.code+"/provinces"]||[]).find(p=>/oriental mindoro/i.test(p.name));
if(prv)paths.push("/provinces/"+prv.code+"/cities");const tw=prv&&a.city&&(G.data["/provinces/"+prv.code+"/cities"]||[]).find(c=>normTown(c.name)===normTown(a.city));
if(tw)paths.push("/cities/"+tw.code+"/barangays");fetchGeo(paths);return tw?(G.data["/cities/"+tw.code+"/barangays"]||[]).map(b=>b.name):[]}
/* Custom address: any place the customer writes (outside the municipality list). Flat fee; the server sets the same amount. */
const CUSTOM_FEE=150;
function custTog(){const a=P.addr;return `<label class="fld" style="margin:10px 0 0"><input type="checkbox" ${a.custom?"checked":""} onchange="setCustom(this.checked)"> My address isn’t in the list (delivery fee ${peso(CUSTOM_FEE)})</label>`}
function setCustom(v){P.addr.custom=!!v;save();draw()}
async function validateCustom(){const t=(P.addr.customText||"").trim();try{await api("/address/validate",{method:"POST",body:{text:t}});P.addr.customOk=true;save();toast("Address validated");draw()}catch(e){P.addr.customOk=false;save();const s=$("cvst");if(s)s.textContent="Not validated yet"}}
function addrCustom(){const a=P.addr;return `<div class="pn"><h3>Delivery location</h3><p class="area">${ic("pin")}<span>Type your full address. A flat delivery fee of <b>${peso(CUSTOM_FEE)}</b> applies.</span></p>${custTog()}<label style="margin-top:12px">Your full address<textarea rows="3" maxlength="300" placeholder="House no., street, barangay, town, province, postal code" oninput="P.addr.customText=this.value;P.addr.customOk=false;save();const s=$('cvst');if(s)s.textContent='Not validated yet'">${esc(a.customText||"")}</textarea></label><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button type="button" class="g" onclick="validateCustom()">Validate address</button><span class="geo-s" id="cvst">${a.customOk?"Validated \u2713":"Not validated yet"}</span></div><p class="geo-s">Delivering to a custom address · ${peso(CUSTOM_FEE)}</p></div>`}
function addr(){if(P.addr.custom)return addrCustom();return addrList()}
function addrList(){const a=P.addr,A=AR(),fee=a.city?` · Delivery fee <b>${peso(townFee(a.city))}</b>`:"";
const place=a.brgy||a.city||"the area";
return `<div class="pn"><h3>Delivery location</h3>
${custTog()}
<label class="fa-box">Type your full address<textarea id="fa" rows="2" oninput="faType(this.value)" placeholder="e.g. Pakyas Victoria, or 12 Rizal St., Pakyas, Victoria">${esc(FA.txt)}</textarea></label>
<p class="geo-s" id="fast">${esc(FA.msg)}</p>
<label class="fa-box">Where in ${esc(place)}? (optional)<input id="fnote" maxlength="200" value="${esc(a.note||"")}" placeholder="e.g. beside the chapel, blue gate, near the sari-sari store" onchange="P.addr.note=this.value.trim();save()"></label>
${a.city?`<p class="geo-s">Delivering to ${esc(a.city)}${fee}</p>`:""}
<button type="button" class="g" onclick="setManual(${P.addrManual?"false":"true"})">${P.addrManual?"Hide manual fields":"Fill in manually"}</button>
${P.addrManual?manualFields(a,A):""}</div>`}
function manualFields(a,A){const hints=brgyHints(a);return `<div id="mapslot" class="mapslot"></div><p class="pinhint" id="pinhint">${pinHint()}</p>
${LOCATE_OK?`<button type="button" class="g" onclick="locate()">${ic("pin")}Use my current location</button>`:""}
<div class="row" style="margin-top:12px">
<label class="locked">Region<select disabled aria-disabled="true" title="Fixed: we only deliver here"><option>${esc(A.region)}</option></select></label>
<label class="locked">Province<select disabled aria-disabled="true" title="Fixed: we only deliver here"><option>${esc(A.province)}</option></select></label>
<label>City / Municipality<select onchange="setTown(this.value)"><option value="">Choose municipality</option>${A.towns.map(t=>`<option value="${esc(t.name)}" ${t.name==a.city?"selected":""}>${esc(t.name)} · ${peso(townFee(t.name))}</option>`).join("")}</select></label>
<label>Barangay<input list="brgys" value="${esc(a.brgy)}" autocomplete="off" placeholder="${a.city?"Type or pick your barangay":"Choose municipality first"}" ${a.city?"":"disabled"} oninput="P.addr.brgy=this.value;delete P.addr.brgyAuto;save()"></label><datalist id="brgys">${hints.map(b=>`<option value="${esc(b)}">`).join("")}</datalist>
<label>Postal code<input inputmode="numeric" value="${esc(a.zip)}" onchange="P.addr.zip=this.value;save()"></label></div>
<p class="geo-s">${a.city?"":"Choose your municipality to see the delivery fee."}</p>`}
/* the map (Leaflet + OpenStreetMap) is downloaded only when an address form is on screen. The map element is kept alive between redraws. */
/* the "use my current location" button is shown on phones and tablets only (touch screens); laptops and desktops get the map and the search instead */
const LOCATE_OK=matchMedia("(pointer: coarse)").matches;
const MP={el:null,map:null,mk:null,p:null,starting:0,failed:0,note:0};
function loadLeaflet(){if(window.L&&window.L.map)return Promise.resolve();return MP.p||(MP.p=new Promise((ok,no)=>{const l=document.createElement("link");l.rel="stylesheet";l.href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";document.head.appendChild(l);
const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";s.onload=()=>window.L&&window.L.map?ok():no(new Error("map"));s.onerror=()=>no(new Error("map"));document.head.appendChild(s)}).catch(e=>{MP.p=null;throw e}))}
const pinIcon=()=>window.L.divIcon({className:"pinic",html:'<svg viewBox="0 0 34 44"><path d="M17 43S3 28 3 16a14 14 0 0 1 28 0c0 12-14 27-14 27z" style="fill:var(--plum)" stroke="#fff" stroke-width="2.5"/><circle cx="17" cy="16" r="5.5" fill="#fff"/></svg>',iconSize:[34,44],iconAnchor:[17,43]});
