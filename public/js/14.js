function adLook(){const s=V.set,bn=s.announce||{on:s.bannerOn,text:s.bannerText},f=(k,l,h)=>`<label class="fld">${l}<input value="${esc(s[k])}" onchange="V.set['${k}']=this.value;ss();theme()">${h?`<small>${h}</small>`:""}</label>`,
im=(k,l,m,h)=>`<div class="fld">${l}${tile(s[k],`up(this,'${k}',${m})`,`rm('${k}')`,"Add image","lg")}<small>${h}</small></div>`;
return `<div class="pn"><h3>Name</h3><div class="two2">${f("name","Shop name")}${f("tagline","Tagline")}</div>${f("headline","Headline")}${f("footer","Footer")}</div>
<div class="pn"><h3>Colors</h3><div class="colors">${[["--purple","Main"],["--terra","Buttons"],["--plum","Accent"],["--cream","Background"]].map(([k,l])=>`<label class="fld">${l}<input type="color" value="${esc(s.col[k])}" oninput="V.set.col['${k}']=this.value;ss();theme()"></label>`).join("")}</div></div>
<div class="pn"><h3>Images</h3><div class="utiles2">${im("logo","Square logo",600,"Sidebar")}${im("logoWide","Wide logo",900,"Top bar")}${im("logoClear","Light logo",600,"Purple areas")}${im("banner","Banner",1600,"Homepage")}</div></div>
<div class="pn"><h3>Announcement</h3>
<label class="fld"><input type="checkbox" ${bn.on?"checked":""} onchange="bnSet('on',this.checked)"> On</label>
<label class="fld">Style<select onchange="bnSet('display',this.value)"><option value="card" ${bn.display!=="bar"?"selected":""}>Card</option><option value="bar" ${bn.display==="bar"?"selected":""}>Bar</option></select></label>
<label class="fld">Title<input maxlength="80" value="${esc(bn.title||"")}" onchange="bnSet('title',this.value)"></label>
<label class="fld">Text<input maxlength="200" value="${esc(bn.text||"")}" onchange="bnSet('text',this.value)"></label>
<div class="two2"><label class="fld">Icon<input maxlength="4" value="${esc(bn.icon||"")}" onchange="bnSet('icon',this.value)"></label>
<label class="fld">Button text<input maxlength="40" value="${esc(bn.linkText||"")}" onchange="bnSet('linkText',this.value)"></label></div>
<label class="fld">Button link<input maxlength="300" value="${esc(bn.linkUrl||"")}" onchange="bnSet('linkUrl',this.value)"></label>
<div class="two2"><label class="fld">Background<input type="color" value="${bn.bg||"#530c6c"}" onchange="bnSet('bg',this.value)"></label>
<label class="fld">Text color<input type="color" value="${bn.fg||"#ffffff"}" onchange="bnSet('fg',this.value)"></label></div>
<div class="two2"><label class="fld">Style<select onchange="bnSet('style',this.value)">${["solid","gradient","outline"].map(v=>`<option value="${v}" ${bn.style===v||(!bn.style&&v==="solid")?"selected":""}>${v==="solid"?"Solid":v==="gradient"?"Gradient":"Outline"}</option>`).join("")}</select></label>
<label class="fld">Position<select onchange="bnSet('position',this.value)"><option value="top" ${bn.position!=="bottom"?"selected":""}>Top</option><option value="bottom" ${bn.position==="bottom"?"selected":""}>Bottom</option></select></label></div>
<div class="two2"><label class="fld">Show from<input type="datetime-local" value="${bnLocal(bn.startsAt)}" onchange="bnSet('startsAt',bnFromLocal(this.value))"></label>
<label class="fld">Hide after<input type="datetime-local" value="${bnLocal(bn.endsAt)}" onchange="bnSet('endsAt',bnFromLocal(this.value))"></label></div>
<label class="fld"><input type="checkbox" ${bn.dismissible!==false?"checked":""} onchange="bnSet('dismissible',this.checked)"> Can be closed</label>
</div>
<div class="pn"><h3>Tiles</h3><div class="utiles3">${[0,1,2].map(i=>{const p=(s.promos||[])[i]||{};return `<div class="fld"><b>${i+1}</b>${tile(p.img,`imgT(this,${i})`,`rmT(${i})`,"Add image","")}<input placeholder="Title" value="${esc(p.t)}" onchange="pm(${i},'t',this.value)"><input placeholder="Subtitle" value="${esc(p.s)}" onchange="pm(${i},'s',this.value)"></div>`}).join("")}</div></div>
<div class="pn"><details><summary class="sum2">Legal</summary><label class="fld" style="margin-top:12px">Terms<textarea rows="8" onchange="V.set.terms=this.value;ss()">${esc(s.terms)}</textarea></label><label class="fld">Privacy<textarea rows="8" onchange="V.set.privacy=this.value;ss()">${esc(s.privacy)}</textarea></label></details></div>
`}

/* announcement form helpers: set one field, save (debounced), and convert to and from the date box's local time */
function bnSet(k,v){V.set.announce={...(V.set.announce||{on:V.set.bannerOn,text:V.set.bannerText}),[k]:v};ss();theme();draw()}
function bnLocal(iso){if(!iso)return"";const d=new Date(iso);if(isNaN(d))return"";const p=n=>String(n).padStart(2,"0");return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes())}
function bnFromLocal(v){const t=Date.parse(v);return v&&t>0?new Date(t).toISOString():""}
