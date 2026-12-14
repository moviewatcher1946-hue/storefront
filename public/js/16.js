async function supSet(id,st,b){try{if(b)b.disabled=true;const m=await api("/admin/support/"+id,{method:"PATCH",body:{status:st}});V.sup=(V.sup||[]).map(x=>x.id==id?m:x);draw()}catch(e){if(b)b.disabled=false}}
/* customer: Help & Support page */
const TOPICS_C=["Order or delivery","Payment","Product question","Returns or cancellation","Other"];
/* Help & Support: the AI assistant answers first; if it cannot help, the customer can talk to a person */
V.chat=V.chat||[];V.supView=V.supView||"help";
const TOPIC_TILES=["Order or delivery","Payment","Product question","Returns or cancellation","Other"];
const contactLines=()=>{const s=V.set;return [s.supportPhone&&`<p><b>Phone</b><br><a href="tel:${esc(s.supportPhone)}">${esc(s.supportPhone)}</a></p>`,s.supportEmail&&`<p><b>Email</b><br><a href="mailto:${esc(s.supportEmail)}">${esc(s.supportEmail)}</a></p>`,s.supportHours&&`<p><b>Hours</b><br>${esc(s.supportHours)}</p>`].filter(Boolean).join("")||'<p class="mute">Contact details coming soon.</p>'};
/* Lumix starts the conversation: a greeting bubble and quick-reply buttons appear until the customer types something */
/* Lumix logo: a white speech bubble with an orange spark, on the shop purple. Used everywhere Lumix appears. */
let LMXN=0;
function lumixMark(size,bare){const d=size?` width="${size}" height="${size}"`:"",sh=c=>`<circle cx="21.6" cy="29.8" r="6" fill="${c}"/><circle cx="71.6" cy="29.8" r="6" fill="${c}"/><g fill="none" stroke="${c}" stroke-width="12" stroke-linecap="round"><line x1="46.6" y1="29.8" x2="21.6" y2="60.6"/><line x1="60.3" y1="43.8" x2="46.6" y2="60.6"/></g>`;
if(bare)return `<svg viewBox="6.6 5.2 80 80"${d} aria-hidden="true" focusable="false">${sh("#3f0a52")}</svg>`;
const id="lmxg"+(++LMXN);
return `<svg viewBox="0 0 64 64"${d} aria-hidden="true" focusable="false"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a2a8f"/><stop offset="1" stop-color="#3f0a52"/></linearGradient></defs><rect width="64" height="64" rx="18" fill="url(#${id})"/><g transform="translate(32 32) scale(.62) translate(-46.6 -45.2)">${sh("#fff")}</g></svg>`}
const GREETING="Hi, I’m Lumix, ready to help! Ask me about delivery, fees, payment or pickup, or pick a quick option below.";
const SEND_ICON='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 11.5l18-8-7.5 17-2.5-6.5z" fill="#fff"/></svg>';
function renderChat(){const el=$("chatlog");if(!el)return;
  if(!V.chat.length)V.chat.push({role:"assistant",text:GREETING,greet:1});
  el.textContent="";
  for(const m of V.chat){const u=m.role==="user",row=document.createElement("div");row.className="msg "+(u?"u":"a");
    if(!u){const av=document.createElement("span");av.className="lav sm";av.innerHTML=lumixMark();row.appendChild(av)}
    const p=document.createElement("p");p.className="bub";p.textContent=m.text;row.appendChild(p);el.appendChild(row);
    if(m.handoff){const box=document.createElement("div");box.className="handoff";const q=document.createElement("p");q.textContent="I can’t fully answer this. You can browse help topics or talk to a person.";const r=document.createElement("div");r.className="row";const h2=document.createElement("button");h2.type="button";h2.className="g";h2.textContent="See help topics";h2.onclick=()=>{go("support/help");draw()};const b=document.createElement("button");b.type="button";b.textContent="Talk to a person";b.onclick=talkHuman;r.appendChild(h2);r.appendChild(b);box.appendChild(q);box.appendChild(r);el.appendChild(box)}}
  if(V.chat.length===1&&V.chat[0].greet){const row=document.createElement("div");row.className="qrow";
    for(const q of ["Delivery fees","Payment methods","Pickup","Talk to a person"]){const b=document.createElement("button");b.type="button";b.className="qchip";b.textContent=q;b.onclick=()=>q==="Talk to a person"?talkHuman():askAI(q);row.appendChild(b)}
    el.appendChild(row)}
  el.scrollTop=el.scrollHeight}
function chatTranscript(){return V.chat.length?"Chat with our assistant:\n"+V.chat.slice(-8).map(m=>(m.role==="user"?"Customer: ":"Assistant: ")+m.text).join("\n"):null}
