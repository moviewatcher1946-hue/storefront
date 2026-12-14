const showHint=()=>{const h=$("pinhint");if(h)h.innerHTML=pinHint()};
/* barangay suggestions come from the PSGC list when it is reachable; typing always works when it is not */
function brgyHints(a){const paths=["/regions"],reg=(G.data["/regions"]||[]).find(r=>/mimaropa/i.test(r.name));
if(reg)paths.push("/regions/"+reg.code+"/provinces");const prv=reg&&(G.data["/regions/"+reg.code+"/provinces"]||[]).find(p=>/oriental mindoro/i.test(p.name));
if(prv)paths.push("/provinces/"+prv.code+"/cities");const tw=prv&&a.city&&(G.data["/provinces/"+prv.code+"/cities"]||[]).find(c=>normTown(c.name)===normTown(a.city));
if(tw)paths.push("/cities/"+tw.code+"/barangays");fetchGeo(paths);return tw?(G.data["/cities/"+tw.code+"/barangays"]||[]).map(b=>b.name):[]}
/* the manual fields are hidden on every visit. Only the "Fill in manually" button shows them, and that choice is not saved. */
let ADDR_MANUAL=false;
function setManual(v){ADDR_MANUAL=!!v;draw()}
function addr(){return addrList()}
function addrList(){const a=P.addr,A=AR(),fee=a.city?` · Delivery fee <b>${peso(townFee(a.city))}</b>`:"",line=[a.street,a.brgy,a.city].filter(Boolean).join(", ");
return `<div class="pn"><h3>Delivery location</h3>
<label class="lb">Where should we deliver?<textarea id="fatxt" rows="2" maxlength="400" placeholder="Type your location any way you like, e.g. Pakas, Victoria" oninput="faType(this.value)">${esc(FA.txt)}</textarea></label>
<p class="geo-s" id="famsg" aria-live="polite">${esc(FA.msg)}</p>
${a.city?`<p class="geo-s">Delivering to <b>${esc(line)}</b>${fee}</p>`:`<p class="geo-s">Type your location above and Lumix will fill in the address for you.</p>`}
<label class="lb">Specific directions <small>(optional)</small><textarea id="fadir" rows="2" maxlength="200" placeholder="Helps the rider find you. e.g. Pakas, but where in there? Blue gate beside the sari-sari store, near the basketball court" onchange="P.addr.note=this.value.trim();save()">${esc(a.note||"")}</textarea></label>
<button type="button" class="g" onclick="setManual(${ADDR_MANUAL?"false":"true"})">${ADDR_MANUAL?"Hide address fields":"Change location manually"}</button>
${ADDR_MANUAL?manualFields(a,A):""}</div>`}
function manualFields(a,A){const hints=brgyHints(a);return `<div id="mapslot" class="mapslot"></div><p class="pinhint" id="pinhint">${pinHint()}</p>
${LOCATE_OK?`<button type="button" class="g" onclick="locate()">${ic("pin")}Use my current location</button>`:""}
<div class="row" style="margin-top:12px">
<label class="locked">Region<select disabled aria-disabled="true" title="Fixed: we only deliver here"><option>${esc(A.region)}</option></select></label>
<label class="locked">Province<select disabled aria-disabled="true" title="Fixed: we only deliver here"><option>${esc(A.province)}</option></select></label>
<label>City / Municipality<select onchange="setTown(this.value)"><option value="">Choose municipality</option>${A.towns.map(t=>`<option value="${esc(t.name)}" ${t.name==a.city?"selected":""}>${esc(t.name)} · ${peso(townFee(t.name))}</option>`).join("")}</select></label>
<label>Barangay<input list="brgys" value="${esc(a.brgy)}" autocomplete="off" placeholder="${a.city?"Type or pick your barangay":"Choose municipality first"}" ${a.city?"":"disabled"} oninput="P.addr.brgy=this.value;delete P.addr.brgyAuto;save()"></label><datalist id="brgys">${hints.map(b=>`<option value="${esc(b)}">`).join("")}</datalist>
<label>Street / house no.<input value="${esc(a.street||"")}" maxlength="120" onchange="P.addr.street=this.value.trim();save()"></label>
<label>Postal code<input inputmode="numeric" value="${esc(a.zip)}" onchange="P.addr.zip=this.value;save()"></label></div>
<p class="geo-s">${a.city?"":"Choose your municipality to see the delivery fee."}</p>`}
/* the map (Leaflet + OpenStreetMap) is downloaded only when an address form is on screen. The map element is kept alive between redraws. */
/* the "use my current location" button is shown on phones and tablets only (touch screens); laptops and desktops get the map and the search instead */
const LOCATE_OK=matchMedia("(pointer: coarse)").matches;
const MP={el:null,map:null,mk:null,p:null,starting:0,failed:0,note:0};
function loadLeaflet(){if(window.L&&window.L.map)return Promise.resolve();return MP.p||(MP.p=new Promise((ok,no)=>{const l=document.createElement("link");l.rel="stylesheet";l.href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";document.head.appendChild(l);
const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";s.onload=()=>window.L&&window.L.map?ok():no(new Error("map"));s.onerror=()=>no(new Error("map"));document.head.appendChild(s)}).catch(e=>{MP.p=null;throw e}))}
const pinIcon=()=>window.L.divIcon({className:"pinic",html:'<svg viewBox="0 0 34 44"><path d="M17 43S3 28 3 16a14 14 0 0 1 28 0c0 12-14 27-14 27z" style="fill:var(--plum)" stroke="#fff" stroke-width="2.5"/><circle cx="17" cy="16" r="5.5" fill="#fff"/></svg>',iconSize:[34,44],iconAnchor:[17,43]});
