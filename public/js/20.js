const page=k=>`<div class="pn"><h3>${k=="terms"?"Terms &amp; Conditions":"Privacy Policy"}</h3>${V.set[k]?`<p style="white-space:pre-wrap">${esc(V.set[k])}</p>`:`<div class="pol">${POL[k].replace(/\{\{OPERATOR\}\}/g,esc(V.set.operator||"")).replace(/\{\{EMAIL\}\}/g,esc(V.set.contactEmail||""))}</div>`}</div>`;
/* render + transitions */
function qrView(){return `<h2 class="ph">Payment methods</h2><div class="pn" style="text-align:center"><h3>GCash</h3><img src="/gcash-qr.svg" alt="GCash QR code" style="width:240px;max-width:100%"><p><small>Scan to pay, then place your order.</small></p><h3 style="margin-top:18px">Cash on Delivery</h3><img src="/cod.svg" alt="" style="width:72px"><p><small>Pay the rider in cash when your order arrives.</small></p></div>`}
function render(fx){const y=scrollY,h=location.hash.slice(1),a=$("app");theme();if(!h.startsWith("product/"))D.id=0;
a.innerHTML=h.startsWith("product/")?pdp(+h.slice(8)):h=="cart"?cart():h=="qr"?qrView():h=="orders"?orders():h=="lumix"?(isA()?(AD.tab="lumix",admin()):shop()):h=="admin"?admin():h=="loc"?loc():h.split("/")[0]=="support"?support(h):h=="terms"||h=="privacy"?page(h):shop();if(h==="support")renderChat();if(h==="admin"&&AD.tab==="lumix")renderAdminChat();
mountMap();kbSync();adDock();const i=$("q");if(i&&i.value!=S.q)i.value=S.q;tick();
a.classList.toggle("fx",!!fx);if(fx){scrollTo(0,0);setTimeout(()=>a.classList.remove("fx"),1100)}else scrollTo(0,y);
const sc=h=="admin"?"all":"mine";if((h=="orders"||h=="admin")&&P.user&&(!V.ol||V.oScope!=sc)){const tk=V.ot=(V.ot||0)+1;V.ol=1;V.oScope=sc;api("/orders"+(sc=="all"?"?all=1":"")).then(o=>{if(tk!=V.ot)return;V.orders=o;V.ol=2;draw()}).catch(()=>{if(tk!=V.ot)return;V.ol=3;draw()})}}
function draw(nav){if(nav&&!RM&&document.startViewTransition)document.startViewTransition(()=>render(1));else render(nav)}
/* press ripple on every button */
document.addEventListener("pointerdown",e=>{const b=e.target.closest("button");if(!b||b.disabled||RM)return;const r=b.getBoundingClientRect(),d=Math.max(r.width,r.height),s=document.createElement("span");s.className="ripple";s.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;b.appendChild(s);setTimeout(()=>s.remove(),650)});
/* Lumix chats on phones: while the keyboard is open the chat fills the visible screen, so the page never scrolls away */
function adDock(){let d=$("lmxdock");const on=isA()&&location.hash=="#admin"&&AD.tab!="lumix";if(!on){if(d)d.remove();return}
if(!d){d=document.createElement("button");d.id="lmxdock";d.type="button";d.setAttribute("aria-label","Ask Lumix");d.innerHTML=lumixMark(44,1)+"<span>Ask Lumix</span>";d.onclick=()=>{AD.tab="lumix";AD.fx=1;draw()};document.body.appendChild(d)}}
let kbY;
function kbSync(){const h=document.documentElement,a=document.activeElement;if(h.classList.contains("kbd")&&!(a&&a.matches&&a.matches("#chatq,#aq")))h.classList.remove("kbd")}
{const vv=window.visualViewport,h=document.documentElement,mob=()=>matchMedia("(max-width:720px)").matches,chatIn=t=>t&&t.matches&&t.matches("#chatq,#aq");
const vset=()=>{if(!vv)return;h.style.setProperty("--vvh",vv.height+"px");h.style.setProperty("--vvt",vv.offsetTop+"px")};
if(vv){vv.addEventListener("resize",vset);vv.addEventListener("scroll",vset)}vset();
document.addEventListener("pointerdown",e=>{if(chatIn(e.target))kbY=scrollY},true);
document.addEventListener("mousedown",e=>{if(h.classList.contains("kbd")&&e.target.closest&&e.target.closest("#chatgo,#ago"))e.preventDefault()});
document.addEventListener("focusin",e=>{if(chatIn(e.target)&&mob()){if(typeof kbY!="number")kbY=scrollY;vset();h.classList.add("kbd")}});
document.addEventListener("focusout",e=>{if(!chatIn(e.target))return;setTimeout(()=>{if(chatIn(document.activeElement))return;if(!h.classList.contains("kbd"))return;h.classList.remove("kbd");const y=kbY;kbY=undefined;if(typeof y=="number")requestAnimationFrame(()=>scrollTo(0,y))},80)})}
