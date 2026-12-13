const showHint=()=>{const h=$("pinhint");if(h)h.innerHTML=pinHint()};
/* barangay suggestions come from the PSGC list when it is reachable; typing always works when it is not */
function brgyHints(a){const paths=["/regions"],reg=(G.data["/regions"]||[]).find(r=>/mimaropa/i.test(r.name));
if(reg)paths.push("/regions/"+reg.code+"/provinces");const prv=reg&&(G.data["/regions/"+reg.code+"/provinces"]||[]).find(p=>/oriental mindoro/i.test(p.name));
if(prv)paths.push("/provinces/"+prv.code+"/cities");const tw=prv&&a.city&&(G.data["/provinces/"+prv.code+"/cities"]||[]).find(c=>normTown(c.name)===normTown(a.city));
if(tw)paths.push("/cities/"+tw.code+"/barangays");fetchGeo(paths);return tw?(G.data["/cities/"+tw.code+"/barangays"]||[]).map(b=>b.name):[]}
function addr(){const a=P.addr,A=AR(),hints=brgyHints(a),fee=a.city?` · Delivery fee <b>${peso(townFee(a.city))}</b>`:"";
const manualMenu=`<div class="row" style="margin-top:12px">
<label class="locked">Region<select disabled aria-disabled="true" title="Fixed: we only deliver here"><option>${esc(A.region)}</option></select></label>
<label class="locked">Province<select disabled aria-disabled="true" title="Fixed: we only deliver here"><option>${esc(A.province)}</option></select></label>
<label>City / Municipality<select onchange="setTown(this.value)"><option value="">Choose municipality</option>${A.towns.map(t=>`<option value="${esc(t.name)}" ${t.name==a.city?"selected":""}>${esc(t.name)} · ${peso(townFee(t.name))}</option>`).join("")}</select></label>
<label>Barangay<input list="brgys" value="${esc(a.brgy)}" autocomplete="off" placeholder="${a.city?"Type or pick your barangay":"Choose municipality first"}" ${a.city?"":"disabled"} oninput="P.addr.brgy=this.value;delete P.addr.brgyAuto;save()"></label><datalist id="brgys">${hints.map(b=>`<option value="${esc(b)}">`).join("")}</datalist>
<label>Street / house no.<input value="${esc(a.street)}" onchange="P.addr.street=this.value;save()"></label><label>Postal code<input inputmode="numeric" value="${esc(a.zip)}" onchange="P.addr.zip=this.value;save()"></label></div>
<button type="button" class="g" style="margin-top:10px" onclick="setManual(0)">Back to typed address</button>`;
const summary=`<div style="display:grid;gap:8px;margin-top:10px">${a.city?`<p style="margin:0"><b>${esc(a.street||"No street")}</b>, ${esc(a.brgy||"No barangay")}<br>${esc(a.city)}${a.zip?" "+esc(a.zip):""}</p>`:`<p class="geo-s" style="margin:0">Nothing filled in yet. Type your address above.</p>`}<button type="button" class="g" style="justify-self:start" onclick="setManual(1)">Fill in manually</button></div>`;
return `<div class="pn"><h3>Delivery location</h3>
<p class="area">${ic("pin")}<span>We deliver within <b>${esc(A.province)}</b> only. Choose your municipality to see the delivery fee.</span></p>
<div id="mapslot" class="mapslot"></div><p class="pinhint" id="pinhint">${pinHint()}</p>
${LOCATE_OK?`<button type="button" class="g" onclick="locate()">${ic("pin")}Use my current location</button>`:""}
<label class="fa-box">Type your full address<textarea id="fa" rows="2" oninput="faType(this.value)" placeholder="Any format: street, barangay, town, postal code, in any order">${esc(FA.txt)}</textarea></label>
<p class="geo-s" id="fast">${esc(FA.msg)}</p>
${P.manual?manualMenu:summary}
<label class="fa-box">Custom area: exact spot (you write this, the AI never changes it)<input id="fnote" maxlength="200" value="${esc(P.addr.note||"")}" placeholder="e.g. beside the chapel, blue gate, near the sari-sari store" onchange="P.addr.note=this.value.trim();save()"></label>
<p class="geo-s">${a.city?`Delivering to ${esc(a.city)}${fee}`:"Choose your municipality to see the delivery fee."}</p></div>`}
/* manual mode: the old municipality/barangay/street menu. Off by default; the typed address fills it in. */
function setManual(v){P.manual=v?1:0;save();draw()}
/* the map (Leaflet + OpenStreetMap) is downloaded only when an address form is on screen. The map element is kept alive between redraws. */
/* the "use my current location" button is shown on phones and tablets only (touch screens); laptops and desktops get the map and the search instead */
const LOCATE_OK=matchMedia("(pointer: coarse)").matches;
const MP={el:null,map:null,mk:null,p:null,starting:0,failed:0,note:0};
function loadLeaflet(){if(window.L&&window.L.map)return Promise.resolve();return MP.p||(MP.p=new Promise((ok,no)=>{const l=document.createElement("link");l.rel="stylesheet";l.href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";document.head.appendChild(l);
const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";s.onload=()=>window.L&&window.L.map?ok():no(new Error("map"));s.onerror=()=>no(new Error("map"));document.head.appendChild(s)}).catch(e=>{MP.p=null;throw e}))}
const pinIcon=()=>window.L.divIcon({className:"pinic",html:'<svg viewBox="0 0 34 44"><path d="M17 43S3 28 3 16a14 14 0 0 1 28 0c0 12-14 27-14 27z" style="fill:var(--plum)" stroke="#fff" stroke-width="2.5"/><circle cx="17" cy="16" r="5.5" fill="#fff"/></svg>',iconSize:[34,44],iconAnchor:[17,43]});
