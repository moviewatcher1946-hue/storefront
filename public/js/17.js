function talkHuman(){V.supPrefill={topic:"Other",message:"",transcript:chatTranscript()||""};go("support/contact");draw()}
function pickTopic(t){V.supPrefill={topic:t,message:""};go("support/contact");draw()}
async function askAI(text){const i=$("chatq"),t=((text!=null?text:(i&&i.value))||"").trim();if(t.length<2||V.chatBusy)return;
  V.chat.push({role:"user",text:t.slice(0,500)});if(i)i.value="";V.chatBusy=1;renderChat();
  const b=$("chatgo");if(b)b.disabled=true;
  try{const d=await api("/support/chat",{method:"POST",body:{messages:V.chat.slice(-10).map(m=>({role:m.role,content:m.text}))}});V.chat.push({role:"assistant",text:d.reply,handoff:!d.handled})}
  catch(e){V.chat.push({role:"assistant",text:"I couldn’t answer just now.",handoff:true})}
  finally{V.chatBusy=0;if(b)b.disabled=false;renderChat();const q=$("chatq");if(q&&!LOCATE_OK)q.focus({preventScroll:true})}}
function support(h){if(h==="support/help")return supHelp();if(h==="support/contact")return supForm();if(h==="support/more")return supMore();return supChat()}
/* page 1 */
function supChat(){return `<div class="sup-head"><h2 class="ph">Help &amp; Support</h2></div>
<section class="chatcard chatfull" aria-label="Chat with Lumix"><header class="chathead"><span class="lav lmx-av">${lumixMark()}</span><div><b>Lumix</b><small><i class="dot"></i>Online · delivery, fees, payment and pickup</small></div><button type="button" class="g chatmore" onclick="go('support/more');draw()">More options</button></header>
<div id="chatlog" class="chatlog" aria-live="polite"></div>
<form class="chatbar" onsubmit="event.preventDefault();askAI()"><input id="chatq" maxlength="500" placeholder="Type your question…" aria-label="Your question"><button type="submit" id="chatgo" aria-label="Send">${SEND_ICON}</button></form></section>`}
function supMore(){return `<button type="button" class="g back" onclick="go('support');draw()">← Back to chat</button>
<div class="sup-head"><h2 class="ph">Other ways to get help</h2></div>
<div class="sup-cards"><div class="sup-card"><h3>Browse help topics</h3><p>Pick what your question is about and we’ll route it to our team.</p><button type="button" class="g" onclick="go('support/help');draw()">See help topics</button></div>
<div class="sup-card"><h3>Talk to a person</h3><p>Send a message and we’ll reply by phone or email.</p><button type="button" onclick="talkHuman()">Talk to a person</button></div></div>`}
function supHelp(){return `<button type="button" class="g back" onclick="go('support');draw()">← Back to chat</button>
<div class="sup-head"><h2 class="ph">How can we help?</h2><p>Choose a topic and we’ll send it to our team.</p></div>
<div class="stack">${TOPIC_TILES.map(t=>`<button type="button" class="topicrow" onclick="pickTopic('${esc(t)}')"><span>${esc(t)}</span><span class="chev" aria-hidden="true">›</span></button>`).join("")}</div>
<div class="sup-cards"><div class="sup-card"><h3>Prefer to write to us?</h3><p>Send a message and we’ll reply by phone or email.</p><button type="button" onclick="V.supPrefill=null;go('support/contact');draw()">Talk to a person</button></div></div>`}
function supForm(){const p=V.supPrefill||{},name=P.user?P.user.name:"";
return `<button type="button" class="g back" onclick="go('support/help');draw()">← Help topics</button>
<div class="sup-head"><h2 class="ph">Talk to a person</h2><p>We reply by the phone or email you give us.</p></div>
<div class="sup-cards sup-form-grid"><div class="sup-card form">
<label class="fld">Your name<input id="sn" value="${esc(name)}" autocomplete="name"></label>
<label class="fld">Mobile number or email<input id="sc" autocomplete="tel"></label>
<label class="fld">Topic<select id="st">${TOPICS_C.map(t=>`<option${t===(p.topic||"Other")?" selected":""}>${esc(t)}</option>`).join("")}</select></label>
<label class="fld">Message<textarea id="sm" rows="7" maxlength="2000" placeholder="Tell us what you need help with">${esc(p.message||"")}</textarea></label>
${p.transcript?`<div class="tr-opt"><label class="tr-chk"><input type="checkbox" id="sincl"> Also send my chat with Lumix so our team has the context</label><details><summary>See what would be sent</summary><pre>${esc(p.transcript.slice(0,1500))}</pre></details></div>`:""}
<button type="button" id="sb" onclick="sendSupport()">Send message</button></div>
<div class="sup-card"><h3>Contact us</h3>${contactLines()}</div></div>`}
