const go=h=>location.hash=h,isA=()=>P.user&&P.user.role=="admin";
/* modals and sign-in */
function closeM(){const m=document.querySelector("#m .modal");if(!m)return;m.classList.add("out");setTimeout(()=>$("m").innerHTML="",180)}
function signoutAsk(){$("m").innerHTML=`<div class="modal" onclick="if(event.target==this)closeM()"><div><h3>Sign out?</h3><p style="margin:0 0 14px;color:var(--mute)">${esc(P.user.name)}</p><div style="display:flex;gap:8px"><button onclick="closeM();signout()">Sign out</button><button class="g" onclick="closeM()">Cancel</button></div></div></div>`}
function auth(){if(P.user)return matchMedia("(max-width:720px)").matches?signoutAsk():signout();$("m").innerHTML=`<div class="modal" onclick="if(event.target==this)closeM()"><div><h3>Sign in</h3>${V.gid?'<p style="margin:0 0 14px;color:var(--mute)">Sign in or create an account with Google.</p><div id="gb"></div>':'<p>Google sign-in is not set up yet.</p>'}</div></div>`;if(V.gid)gis()}
function gis(){const run=()=>{google.accounts.id.initialize({client_id:V.gid,callback:r=>login("/auth/google",{credential:r.credential})});google.accounts.id.renderButton($("gb"),{theme:"outline",size:"large",width:290})};if(window.google&&google.accounts)return run();const s=document.createElement("script");s.src="https://accounts.google.com/gsi/client";s.onload=run;document.head.appendChild(s)}
async function login(u,b){try{const j=await api(u,{method:"POST",body:b});swClear();P.token=j.token;P.user=j.user;save();V.ol=0;V.orders=[];closeM();await load();toast("Signed in as "+j.user.name);draw()}catch(e){}}
function signout(){swClear();P.user=null;P.token="";P.ct={};save();V.ol=0;V.orders=[];load().then(()=>{draw(1);if(location.hash=="#admin")go("")})}
function ck(v){P.ck=v;save();const c=$("cookie");c.classList.add("out");setTimeout(()=>c.hidden=true,200)}
/* delivery address: Region > Province > City/Municipality > Barangay, all official PSGC names */
/* ---------- delivery area, fees per municipality, and the map ---------- */
const AR=()=>V.area||{region:"MIMAROPA Region",province:"Oriental Mindoro",bounds:[[12.2,120.8],[13.7,121.7]],towns:[]};
const normTown=x=>String(x||"").toLowerCase().replace(/\(.*?\)|\bcity of\b|\bmunicipality of\b|\bcity\b/g," ").replace(/[^a-z0-9]+/g," ").trim();
const townOf=x=>AR().towns.find(t=>normTown(t.name)===normTown(x));
const townFee=n=>{const f=(V.set.townFees||{})[n];return f===undefined||f===null||f===""?V.defaultFee:+f};
const inArea=(lat,lng)=>{const b=AR().bounds;return lat>=b[0][0]&&lat<=b[1][0]&&lng>=b[0][1]&&lng<=b[1][1]};
const km=(a,b,c,d)=>{const r=Math.PI/180,x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742*Math.asin(Math.sqrt(x))};
const nearest=(lat,lng)=>AR().towns.reduce((m,t)=>{const d=km(lat,lng,t.lat,t.lng);return !m||d<m.d?{name:t.name,d}:m},null);
/* saved addresses from before (PSGC names and codes) are mapped to the new municipality list, or cleared if they do not match */
function migrateAddr(){const a=P.addr||{};if(!V.area)return;const t=a.city&&townOf(a.city);
if(a.city&&!t)P.addr={...a,city:"",brgy:""};else if(t&&t.name!==a.city)P.addr={...a,city:t.name};
if(P.addr.rc||P.addr.cityc||P.addr.brgyc){const{rc,provc,cityc,brgyc,...r}=P.addr;P.addr=r}save()}
const setTown=n=>setA({city:n,region:AR().region,prov:AR().province,brgy:""});
function pinHint(){const a=P.addr;if(!(a.lat&&a.lng)){if(MP.note)return `<span class="bad">That spot is outside ${esc(AR().province)}. We only deliver there. Tap the map inside the province to set your pin.</span>`;return "Optional: tap the map"+(LOCATE_OK?" or use your current location":"")+" to drop a pin. We’ll fill in your municipality and barangay from it.";}
const lat=+a.lat,lng=+a.lng,rg=MP.rg||{},n=nearest(lat,lng),clr=` · <a onclick="clearPin()">Remove pin</a>`,acc=MP.acc>150?`<br><span class="bad">Your device found you only within about ${MP.acc>=1000?(MP.acc/1000).toFixed(1)+" km":Math.round(MP.acc)+" m"}, which is common on computers. Drag the pin to your exact spot.</span>`:"";
if(rg.status=="outside")return `<span class="bad">That pin is in ${esc(rg.name)}. We only deliver within ${esc(AR().province)}.</span>${clr}`;
if(!inArea(lat,lng))return `<span class="bad">That pin is outside ${esc(AR().province)}. We only deliver within the province.</span>${clr}`;
if(rg.status=="loading")return `Pin saved · Looking up your address…${clr}${acc}`;
if(rg.status=="ok")return `Pin saved · <b>${esc(rg.town)}</b>${rg.brgy?", "+esc(rg.brgy):""}${clr}${acc}<br><small>Not right? Drag the pin or choose your municipality below.</small>`;
return `Pin saved · We couldn’t look up the address${n?`. Closest town centre (approximate): <b>${esc(n.name)}</b>${a.city==n.name?"":` (<a onclick="setTown('${esc(n.name)}')">use ${esc(n.name)}</a>)`}`:""}${clr}${acc}`}
