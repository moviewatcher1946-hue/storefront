/* announcement: the text and on/off come from the admin and are saved on the server. Closing it hides it until this tab is reloaded;
   a changed message has a new key, so it shows again. Nothing is positioned over other layers. */
const bannerKey=s=>{let h=0;for(const c of String(s||""))h=(h*31+c.charCodeAt(0))|0;return "bn-"+(h>>>0).toString(36)};
function promoBanner(){
  const s=V.set||{},b=s.announce||{on:s.bannerOn,text:s.bannerText,style:"solid",position:"top",align:"center",dismissible:true};
  const now=Date.now()+(V.clockOff||0);
  if(!b.on||!String(b.text||"").trim())return "";
  if(b.startsAt&&Date.parse(b.startsAt)>now)return "";
  if(b.endsAt&&Date.parse(b.endsAt)<=now)return "";
  const k=bannerKey([b.text,b.linkText,b.linkUrl,b.icon].join("|"));
  let seen=null;try{seen=sessionStorage.getItem("banner-dismissed")}catch(e){}
  const closable=b.dismissible!==false;
  if(closable&&seen===k)return "";
  const bg=b.bg||"#530C6C",fg=b.fg||"#FFFFFF";
  const link=b.linkUrl&&b.linkText?`<a class="annc-link" href="${esc(b.linkUrl)}">${esc(b.linkText)} &rarr;</a>`:"";
  const x=closable?`<button type="button" class="annc-x" aria-label="Dismiss announcement" onclick="dismissBanner('${k}')">Dismiss</button>`:"";
  if(b.display!=="bar"){
    return `<section id="sbanner" class="annc" role="region" aria-label="Announcement" style="--annc:${bg}"><div class="annc-h"><span>Announcement</span>${x}</div>${b.title?`<h3 class="annc-t">${b.icon?esc(b.icon)+" ":""}${esc(b.title)}</h3>`:""}<p class="annc-b">${b.title?"":(b.icon?esc(b.icon)+" ":"")}${esc(b.text)}</p>${link}</section>`;
  }
  const back=b.style==="gradient"?`linear-gradient(120deg,${bg},${bg}bb)`:b.style==="outline"?"transparent":bg;
  const edge=b.style==="outline"?`border:2px solid ${bg};color:${bg}`:`color:${fg}`;
  const place=b.position==="bottom"?"position:fixed;left:0;right:0;bottom:0;z-index:40;border-radius:0":"border-radius:10px;margin:0 0 14px";
  return `<div id="sbanner" role="status" style="display:flex;align-items:center;justify-content:${b.align==="left"?"flex-start":"center"};gap:10px;flex-wrap:wrap;padding:10px 14px;${place};background:${back};${edge}"><span>${b.icon?esc(b.icon)+" ":""}${esc(b.text)}</span>${link}${x}</div>`;
}
/* Position: the card goes above the content (top), or between the homepage tiles and the limited sale (bottom). A thin bar at the bottom is fixed to the screen. */
const annAtBottom=()=>{const a=V.set&&V.set.announce;return !!a&&a.position==="bottom"&&a.display!=="bar"};
function dismissBanner(k){try{sessionStorage.setItem("banner-dismissed",k)}catch(e){}const b=$("sbanner");if(b)b.remove()}
function shop(){const q=S.q.toLowerCase(),A=V.prods.filter(p=>!p.arch),adm=isA(),s=V.set,grouped=!S.cat&&!q,
L=A.filter(p=>(!q||(p.name+p.cat).toLowerCase().includes(q))&&(!S.cat||p.cat==S.cat)&&(!S.max||p.price<=+S.max)),
cats=[...new Set(A.map(p=>p.cat).filter(Boolean))],deals=L.filter(p=>p.was>p.price),pick=A.filter(p=>(p.favs||0)+(p.sold||0)>0).sort((a,b)=>((b.sold||0)+(b.favs||0))-((a.sold||0)+(a.favs||0))).slice(0,8),rec=(P.recent||[]).map(id=>A.find(p=>p.id==id)).filter(Boolean)[0],
side=(t,p)=>`<h3>${t}</h3>${p?`<a class="box" href="#product/${p.id}" aria-label="Open ${esc(p.name)}">`:'<div class="box">'}<div class="im">${p&&p.img?`<img loading="lazy" src="${esc(p.img)}" alt="">`:""}</div>${p?`<small>${esc(p.name)}</small>`:'<small class="mute">Items you view appear here</small>'}${p?"</a>":"</div>"}`;
$("sg").innerHTML=A.map(p=>`<option value="${esc(p.name)}">`).join("");
const pr=s.promos||[],hl=esc(s.headline||s.name||""),faq=q&&/ship|deliver|pick|pay|gcash|cod|return/.test(q)?'<div class="pn" style="margin-top:16px">Choose delivery or pickup at checkout.</div>':"";
return `${annAtBottom()?"":promoBanner()}<div class="home"><div class="box cats">${["",...cats].map(c=>`<a class="${S.cat==c?"on":""}" onclick="S.cat='${esc(c)}';draw()">${c?esc(c):"All products"}${ic("grid").replace(/<path[^>]*>/,'<path d="M9 6l6 6-6 6"/>')}</a>`).join("")}</div>
<div><div class="hero"><div class="hc"><small>${esc(s.tagline)}</small><h1>${hl}</h1><button onclick="document.getElementById('all').scrollIntoView()">Browse products</button></div>${s.banner?`<img class="bn" src="${esc(s.banner)}" alt="">`:(adm?'<div class="dz">Upload a banner image</div>':"")}${adm?chg("up(this,'banner',1600)"):""}</div>
<div class="tiles box" style="border-top:0">${[0,1,2].map(i=>`<div class="tl${pr[i]&&(pr[i].t||pr[i].s)?"":" nt"}" style="--i:${i}">${esc(pr[i]&&pr[i].t)}<span>${esc(pr[i]&&pr[i].s)}</span>${pr[i]&&pr[i].img?`<img src="${esc(pr[i].img)}" alt="" loading="lazy">`:""}${adm?`<div class="tlctl">${chg("imgT(this,"+i+")")}${pr[i]&&pr[i].img?`<button type="button" class="rmT" onclick="rmT(${i})">Remove</button>`:""}</div>`:""}</div>`).join("")}</div></div>
<div class="side">${side("Recently Viewed",rec,"Items you view appear here")}</div></div>${faq}${annAtBottom()?promoBanner():""}
${(()=>{const sl=V.sale,on=sl&&A.filter(p=>saleOf(p)&&p.stock>0);return on&&on.length&&!q?`<div class="sec salesec"><h2>${esc(sl.label||"Limited sale")}</h2><span class="salepill">${esc(sl.badge||((sl.pct||sl.percentOff)+"% off"))}</span><span class="salecd" data-salecd>--:--:--</span></div><div class="rowx">${on.map(card).join("")}</div>`:""})()}
${grouped&&pick.length?`<div class="sec"><h2>Front page picks</h2><span style="color:var(--mute)">Most loved &amp; best sellers</span></div><div class="rowx">${pick.map(card).join("")}</div>`:""}
${deals.length?`<div class="sec"><h2>Deals of the Day</h2><span class="cd" id="cd"></span><a onclick="S.max='';S.cat='';draw()">View All Deals</a></div><div class="rowx">${deals.map(card).join("")}</div>`:""}
<div class="sec" id="all"><h2>${S.cat?esc(S.cat):"All products"}</h2><span style="color:var(--mute)">${L.length} item${L.length==1?"":"s"}</span><span style="margin-left:auto"><input type="number" placeholder="Max price (₱)" value="${esc(S.max)}" onchange="S.max=this.value;draw()" style="width:150px"></span></div>
${grouped?cgroups(L):`<div class="gr">${L.map(card).join("")}</div>`}${L.length?"":`<div class="pn" style="text-align:center">${A.length?"No products match your filters.":adm?"No products yet. Add your first one in Admin.":"Products are coming soon."}</div>`}`}
function tick(){const e=$("cd");if(!e)return;const n=new Date,m=new Date(n);m.setHours(24,0,0,0);let s=Math.floor((m-n)/1e3);const p=x=>String(x).padStart(2,"0");e.textContent=p(Math.floor(s/3600))+" : "+p(Math.floor(s%3600/60))+" : "+p(s%60)+" Left"}setInterval(tick,1000);
/* product detail page: #product/<id> */
const curP=()=>PD[D.id]||V.prods.find(x=>x.id==D.id);
const left=(p,v)=>Math.min(p.stock,v&&v.stockCount!=null?v.stockCount:1e9);
function pdpInner(p){const vs=p.variations||[];
/* self-heal: the admin may have changed options or sizes since this selection was made */
if(vs.length&&!vOf(p,D.vid))D.vid=(vs.find(x=>left(p,x)>0)||vs[0]).id;else if(!vs.length)D.vid="";
if(D.size&&!(p.hasSizes&&p.availableSizes.includes(D.size)))D.size="";
const v=vOf(p,D.vid),sizes=p.hasSizes&&p.availableSizes?p.availableSizes:[],lf=left(p,v),price=unit(p,D.vid,D.size),was=saleOf(p)?listUnit(p,D.vid,D.size):(p.was>p.basePrice?p.was+(v?Number(v.priceModifier)||0:0):0);
D.qty=Math.min(Math.max(1,D.qty),Math.max(1,Math.min(lf,99)));
const imgs=[],put=x=>{if(x&&!imgs.includes(x))imgs.push(x)};put(p.img);(p.gallery||[]).forEach(put);vs.forEach(x=>put(x.imageUrl));Object.values(p.sizeImages||{}).forEach(put);D.imgs=imgs;
/* photo rule: a thumbnail the shopper tapped wins, then the option picked most recently that has a photo (size or variation), then the other one, then the main photo */
const sImg=D.size&&p.sizeImages&&p.sizeImages[D.size]||"",vImg=v&&v.imageUrl||"",src=D.img||(D.last=="s"?sImg||vImg:vImg||sImg)||p.img||"",wait=!D.img&&v&&v.hasImage&&!v.imageUrl&&!PD[p.id]&&PL[p.id],t=p.title||p.name,
desc=String(p.description||"").replace(/\r\n?/g,"\n").trim(),long=desc.length>700,paras=desc?desc.split(/\n\s*\n/).map(x=>`<p>${esc(x.trim()).replace(/\n/g,"<br>")}</p>`).join(""):'<p class="mute">No description yet.</p>';
const gal=`<div class="gal"><div class="main">${wait?'<div class="skel" style="width:100%;height:100%"></div>':src?`<img class="${D.fade?"fade":""}" src="${esc(src)}" alt="${esc(t)}${v?" – "+esc(v.name):""}">`:'<span class="mute">No image</span>'}</div>${imgs.length>1?`<div class="th2">${imgs.map((x,i)=>`<button type="button" data-f="g${i}" class="${x==src?"on":""}" aria-label="Show image ${i+1}" onclick="pdpImg(${i})"><img src="${esc(x)}" alt=""></button>`).join("")}</div>`:""}</div>`;
const vb=vs.length?`<div class="opt"><b>Option<span>${v?esc(v.name):""}</span></b><div class="opts">${vs.map((x,i)=>{const out=left(p,x)<=0,m=Number(x.priceModifier)||0,dot=x.colorHex?`<i class="dt" style="background:${esc(x.colorHex)}"></i>`:x.imageUrl?`<img class="dt" src="${esc(x.imageUrl)}" alt="">`:`<i class="dt">${esc(x.name[0]||"?")}</i>`;
return `<button type="button" class="vsw" data-f="v${i}" aria-pressed="${x.id==D.vid}" ${out?"disabled":""} onclick="pdpV(${i})">${dot}${esc(x.name)}${m?` <small>${m>0?"+":"−"}${peso(Math.abs(m))}</small>`:""}</button>`}).join("")}</div></div>`:"";
const diff=sizes.length>1&&new Set(sizes.map(z=>listUnit(p,D.vid,z))).size>1;
const sb=sizes.length?`<div class="opt" id="szb"><b>Size<span>${esc(D.size)}</span></b><div class="opts${D.err?" err":""}" role="group" aria-label="Size">${sizes.map((x,i)=>`<button type="button" data-f="s${i}" aria-pressed="${x==D.size}" onclick="pdpS(${i})">${esc(x)}${diff?`<small style="display:block;font-weight:600;opacity:.75">${peso(unit(p,D.vid,x))}</small>`:""}</button>`).join("")}</div>${D.err?'<p class="ferr" role="alert">Please select a size</p>':""}</div>`:"";
return gal+`<div class="pdi">${p.cat?`<small class="mute">${esc(p.cat)}</small>`:""}<h1>${esc(t)}</h1><div class="pdp-price${saleOf(p)?" saleprice":""}">${peso(price)}${was?`<s class="oldprice">${peso(was)}</s>`:""}${saleOf(p)?`<span class="salepill">-${saleOf(p)}%</span>`:""}</div><p class="stk${lf<=0?" no":""}">${lf<=0?"Out of stock":lf<=5?"Only "+lf+" left":"In stock"}</p>${vb}${sb}
<div class="opt"><b>Quantity</b><span class="qt"><button type="button" class="g" data-f="q-" aria-label="Decrease quantity" onclick="pdpQ(-1)">−</button><b>${D.qty}</b><button type="button" class="g" data-f="q+" aria-label="Increase quantity" onclick="pdpQ(1)">+</button></span></div>
<button type="button" class="add" ${lf<=0?"disabled":""} onclick="pdpAdd(this)" style="width:100%;margin-top:20px;padding:14px">${lf<=0?"Sold out":"Add to cart · "+peso(price*D.qty)}</button>
<div class="pdd"><h3>About this product</h3><div class="${long&&!D.more?"clamp":""}">${paras}</div>${long?`<button type="button" class="more" data-f="more" onclick="pdpMore()">${D.more?"Show less":"Read more"}</button>`:""}</div></div>`}
