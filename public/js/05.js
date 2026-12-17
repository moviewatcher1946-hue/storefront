function putMarker(lat,lng){const Lf=window.L;if(!MP.map)return;if(MP.mk)MP.mk.setLatLng([lat,lng]);else{MP.mk=Lf.marker([lat,lng],{draggable:true,icon:pinIcon(),keyboard:true,title:"Your delivery pin"}).addTo(MP.map);MP.mk.on("dragend",()=>{const p=MP.mk.getLatLng();setPin(p.lat,p.lng)})}}
/* the address behind a pin comes from OpenStreetMap's Nominatim (OSM data, not our rough town centres). A short pause avoids hammering it while the pin is dragged. */
const brgyOf=d=>d.suburb||d.village||d.neighbourhood||d.quarter||d.hamlet||"",townIn=d=>{for(const k of ["municipality","town","city","county","city_district","state_district"]){const t=d[k]&&townOf(d[k]);if(t)return t}return null};
let rgTimer=0,rgSeq=0;
function reverse(lat,lng){clearTimeout(rgTimer);const my=++rgSeq;MP.rg={status:"loading"};
rgTimer=setTimeout(async()=>{let d=null;try{const r=await fetch("https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=en&lat="+lat+"&lon="+lng,{signal:AbortSignal.timeout(8000)});if(r.ok)d=(await r.json()).address||null}catch(e){}
if(my!=rgSeq)return;const a=P.addr;
if(!d){MP.rg={status:"fail"};return showHint()}
const t=townIn(d),other=d.municipality||d.town||d.city||d.county||"";
if(!t&&other){MP.rg={status:"outside",name:other};return showHint()}
if(!t){MP.rg={status:"fail"};return showHint()}
const b=brgyOf(d),next={...a,city:t.name,region:AR().region,prov:AR().province};
if(b&&(!a.brgy||a.brgyAuto)){next.brgy=b;next.brgyAuto=1}if(d.road&&!a.street)next.street=d.road;if(/^\\d{4}$/.test(d.postcode||"")&&!a.zip)next.zip=d.postcode;
P.addr=next;save();MP.rg={status:"ok",town:t.name,brgy:next.brgy||""};draw()},700)}
function setPin(lat,lng,zoom,acc){
/* a spot outside the delivery province is never saved or shown: the map stays on the province and the customer is told why */
if(!inArea(lat,lng)){rgSeq++;MP.rg=null;MP.note=1;MP.acc=0;const{lat:_x,lng:_y,...r}=P.addr;P.addr=r;save();
  if(MP.map){if(MP.mk){MP.map.removeLayer(MP.mk);MP.mk=null}if(MP.circle){MP.map.removeLayer(MP.circle);MP.circle=null}}showHint();return}
MP.note=0;MP.acc=acc||0;P.addr={...P.addr,lat:lat.toFixed(5),lng:lng.toFixed(5)};save();putMarker(lat,lng);
if(MP.map){if(MP.circle){MP.map.removeLayer(MP.circle);MP.circle=null}if(acc>40)MP.circle=window.L.circle([lat,lng],{radius:acc,weight:1,color:"#4a7bd0",fillOpacity:.12}).addTo(MP.map);if(zoom)MP.map.setView([lat,lng],acc>600?14:zoom)}
inArea(lat,lng)?reverse(lat,lng):(rgSeq++,MP.rg={status:"fail"});showHint()}
function clearPin(){rgSeq++;MP.rg=null;MP.note=0;MP.acc=0;const{lat,lng,...r}=P.addr;P.addr=r;save();if(MP.map){if(MP.mk){MP.map.removeLayer(MP.mk);MP.mk=null}if(MP.circle){MP.map.removeLayer(MP.circle);MP.circle=null}}showHint()}
function initMap(){const Lf=window.L,A=AR(),a=P.addr,has=a.lat&&a.lng,full=!!V.set.mapFull;
/* default: the map stays on Oriental Mindoro (no panning or zooming past the province). The admin can turn on the full map. */
const o=full?{minZoom:3}:{minZoom:8,maxBounds:Lf.latLngBounds(A.bounds),maxBoundsViscosity:1};
MP.map=Lf.map(MP.el,o).setView(has?[+a.lat,+a.lng]:(full?[12.9,121.0]:[13.0,121.35]),has?15:(full?6:9));
Lf.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:18,attribution:"© OpenStreetMap contributors"}).addTo(MP.map);
MP.map.on("click",e=>setPin(e.latlng.lat,e.latlng.lng));if(has)putMarker(+a.lat,+a.lng)}
/* admin switch: rebuild the map so the change shows at once */
function setMapFull(v){V.set.mapFull=!!v;ss();if(MP.map){MP.map.remove();MP.map=null}MP.mk=null;MP.circle=null;if(MP.el&&MP.el.parentNode)MP.el.parentNode.removeChild(MP.el);MP.el=null;draw()}
function mountMap(){const sl=$("mapslot");if(!sl)return;
/* on a phone, ask for the GPS position once, when the map first shows and no pin is set yet */
if(LOCATE_OK&&!P.addr.lat&&!window.__autoLoc){window.__autoLoc=1;setTimeout(()=>{if(!P.addr.lat)locate()},400)}
if(!MP.el){MP.el=document.createElement("div");MP.el.id="lmap";MP.el.setAttribute("role","application");MP.el.setAttribute("aria-label","Delivery map. Tap the map to place your pin.")}
sl.appendChild(MP.el);
if(MP.map){MP.map.invalidateSize();if(P.addr.lat&&P.addr.lng)putMarker(+P.addr.lat,+P.addr.lng);return}
if(MP.starting)return;MP.starting=1;MP.failed=0;MP.el.innerHTML='<div class="mapfail">Loading map…</div>';
loadLeaflet().then(()=>{MP.starting=0;MP.el.innerHTML="";initMap();const s2=$("mapslot");if(s2&&MP.el.parentNode!==s2)s2.appendChild(MP.el);MP.map.invalidateSize()})
.catch(()=>{MP.starting=0;MP.failed=1;MP.el.innerHTML='<div class="mapfail"><span>The map couldn’t load. You can still choose your municipality below.</span><button type="button" class="g" onclick="mountMap()">Try again</button></div>'})}
