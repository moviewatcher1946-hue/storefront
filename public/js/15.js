const setTownFee=(n,v)=>{V.set.townFees={...(V.set.townFees||{})};v===""?delete V.set.townFees[n]:V.set.townFees[n]=Math.max(0,+v||0);ss()};
/* admin: Lumix with full store data (read only) */
V.achat=V.achat||[];
const LUMIX_ASKS=["Which orders need action today?","What is low on stock?","How are sales so far?","Which products are hidden?"];
function adLumix(){setTimeout(renderAdminChat,0);return `<div class="inboxwrap"><h2 class="ph">Complaints and problems</h2><p class="hint">Messages from customers who need help. Mark each one as resolved when it is done.</p>${adSupport()}</div><div class="lmx">
<div class="lmx-head"><div class="lmx-title"><span class="lmx-av">${lumixMark()}</span><h2 class="ph">Ask Lumix</h2></div><p class="hint">Lumix can’t change anything and never sees customer details.</p></div>${V.achat.length?'<button type="button" class="g" onclick="lmxClear()">Clear chat</button>':""}</div>
<div id="alog" class="lmx-log" aria-live="polite"></div>
<div class="lmx-asks">${LUMIX_ASKS.map(q=>`<button type="button" class="chip" data-q="${esc(q)}" onclick="askAdmin(this.dataset.q)">${esc(q)}</button>`).join("")}</div>
<form class="lmx-bar" onsubmit="event.preventDefault();askAdmin()"><input id="aq" maxlength="800" placeholder="Ask about orders, stock or sales" aria-label="Ask Lumix"><button type="submit" id="ago">Send</button></form></div>`}
const LMX_SHOW=6;
/* keep the newest Lumix message in view (works in the page and in the keyboard-mode chat) */
function lmxFollow(el){requestAnimationFrame(()=>{const last=el.lastElementChild;if(!last)return;const beh=matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",inner=/(auto|scroll)/.test(getComputedStyle(el).overflowY),tall=last.classList.contains("a")&&!last.classList.contains("think")&&last.offsetHeight>innerHeight*.5;
if(inner){const top=tall?el.scrollTop+last.getBoundingClientRect().top-el.getBoundingClientRect().top-8:el.scrollHeight;el.scrollTo({top,behavior:beh});return}
if(tall)scrollTo({top:last.getBoundingClientRect().top+scrollY-90,behavior:beh});else scrollTo({top:document.documentElement.scrollHeight,behavior:beh})})}
function renderAdminChat(follow){const el=$("alog");if(!el)return;el.textContent="";
if(!V.achat.length){const p=document.createElement("p");p.className="lmx-empty";p.textContent="Hi! Ask me anything about your shop, or tap a suggestion below.";el.appendChild(p)}
const shown=V.achat.slice(-LMX_SHOW);if(V.achat.length>LMX_SHOW){const n=document.createElement("p");n.className="lmx-more";n.textContent="Earlier messages are hidden. Clear chat to start fresh.";el.appendChild(n)}
for(const m of shown){const p=document.createElement("p");p.className="lmx-m "+(m.role==="user"?"u":"a");p.textContent=m.text;el.appendChild(p)}
if(V.achatBusy){const p=document.createElement("p");p.className="lmx-m a think";p.textContent="Lumix is checking your shop…";el.appendChild(p)}
if(follow)lmxFollow(el)}
async function askAdmin(text){const i=$("aq"),t=(text!=null?String(text):((i&&i.value)||"")).trim();if(t.length<2||V.achatBusy)return;
V.achat.push({role:"user",text:t.slice(0,800)});if(i)i.value="";V.achatBusy=1;renderAdminChat(1);const b=$("ago");if(b)b.disabled=true;
try{const d=await api("/admin/ai",{method:"POST",body:{messages:V.achat.slice(-12).map(m=>({role:m.role,content:m.text}))}});
V.achat.push({role:"assistant",text:(d.reply||"").trim()||"I didn’t get an answer. Try asking in a different way."})}
catch(e){const m=e&&e.message||"";V.achat.push({role:"assistant",text:m&&!/fetch|load failed|network/i.test(m)?m:"I couldn’t reach the assistant just now. Check your connection and try again."})}
finally{V.achatBusy=0;if(b)b.disabled=false;renderAdminChat(1);if(AD.tab=="lumix"&&!LOCATE_OK){const q=$("aq");q&&q.focus({preventScroll:true})}}}
function lmxClear(){V.achat=[];draw()}
/* admin: support contact details and the customer messages inbox */
function adSupport(){const s=V.set,inp=(k,l,h)=>`<label class="fld">${l}<input value="${esc(s[k]||"")}" onchange="V.set.${k}=this.value;ss()">${h?`<small>${h}</small>`:""}</label>`;
if(!V.sup&&!V.supLoad){V.supLoad=1;api("/admin/support").then(d=>{V.sup=d;V.supLoad=0;draw()}).catch(()=>{V.supLoad=0})}
const items=V.sup?V.sup.map(m=>`<article class="acard ${m.status=="Resolved"?"ok":""}"><div class="ah"><b>#${m.id}</b><span class="badge ${m.status=="Resolved"?"done":""}">${esc(m.status)}</span><small>${fmtDate(m.created)}</small></div><div class="ag"><div><h5>From</h5><b>${esc(m.name)}</b><br>${esc(m.contact)}</div><div><h5>Topic</h5>${esc(m.topic)}</div></div><p class="an">${esc(m.message)}</p><div class="af">${m.status=="Open"?`<button type="button" onclick="supSet(${m.id},'Resolved',this)">${ic("check")}Mark resolved</button>`:`<button type="button" class="g" onclick="supSet(${m.id},'Open',this)">Reopen</button>`}</div></article>`).join(""):'<div class="empty">Loading messages…</div>';
return `<div class="pn"><h3>Support contact</h3><p class="hint">Shown on the Help &amp; Support page.</p>${inp("supportPhone","Phone")}${inp("supportEmail","Email")}${inp("supportHours","Opening hours","e.g. Mon–Sat, 9am–6pm")}</div>
<div class="pn"><h3>Customer messages</h3><button type="button" class="g" onclick="V.sup=null;draw()">Refresh</button>${V.sup&&!V.sup.length?'<p class="hint">No messages yet.</p>':""}${items}</div>`}
