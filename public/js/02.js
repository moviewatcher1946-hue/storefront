function fetchGeo(paths){const todo=paths.filter(p=>!G.lists[p]);if(!todo.length)return;
Promise.all(todo.map(p=>G.lists[p]=api("/geo"+p).then(d=>{G.data[p]=d}).catch(()=>{G.data[p]=[]}))).then(()=>draw())}
function setA(o){P.addr={...P.addr,...o};save();draw()}
function setManual(v){P.addrManual=!!v;save();draw()}
/* after the customer stops typing for 1.3 s, the text goes to /api/address/parse, which only reformats words that were typed */
function faType(v){FA.txt=v;FA.seq++;clearTimeout(FA.t);FA.msg='';if(v.trim().length>=5)FA.t=setTimeout(faParse,1300)}
const faKeep=fn=>{const f=document.activeElement&&document.activeElement.id,t=f&&document.getElementById(f),pos=t&&t.selectionStart;fn();if(f){const n=document.getElementById(f);if(n&&n!==t){n.focus({preventScroll:true});try{n.setSelectionRange(pos,pos)}catch(e){}}}};
async function faParse(){const txt=FA.txt,my=FA.seq;FA.msg="Lumix is reading your location…";faKeep(draw);
try{const j=await api("/address/parse",{method:"POST",body:{text:txt}});if(my!=FA.seq)return;
const a={...P.addr};if(j.street)a.street=j.street;if(j.barangay){a.brgy=j.barangay;delete a.brgyAuto}if(j.postal_code)a.zip=j.postal_code;
if(j.municipality){const t=AR().towns.find(x=>x.name===j.municipality);if(t){a.city=t.name;a.region=AR().region;a.prov=AR().province}}
P.addr=a;save();
FA.msg=j.municipality&&j.barangay?"Got it. Check the address below. Tap Change location manually to edit it.":j.municipality?"Found "+j.municipality+", but not your barangay. Add it in your text, or tap Change location manually.":"We could not find your municipality. Add the town, e.g. Pakas, Victoria, or tap Change location manually.";
faKeep(draw)}
catch(e){if(my!=FA.seq)return;FA.msg="Couldn’t read that just now. Try again, or tap Change location manually.";faKeep(draw)}}
const IC={plus:"M12 5v14M5 12h14",check:"M5 12l5 5 10-10",x:"M6 6l12 12M18 6L6 18",trash:"M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",dl:"M12 4v11m0 0l-4-4m4 4l4-4M5 20h14",heart:"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z",cam:"M4 8h3l1.6-2.4h6.8L17 8h3v11H4zM12 16.5a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6z",chev:"M9 6l6 6-6 6",home:"M3 11l9-8 9 8v10H3zM9 21v-7h6v7",grid:"M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",bag:"M6 7h12l1 13H5zM9 7a3 3 0 0 1 6 0",rec:"M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",pin:"M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",set:"M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6",chat:"M4 5h16v11h-8l-5 4v-4H4z"};
const ic=n=>n==="lumix"?lumixMark():`<svg viewBox="0 0 24 24"><path d="${IC[n]}"/></svg>`;
let lastN=0;
function theme(){const h=location.hash.slice(1),A=isA(),s=V.set;for(const k in s.col)document.documentElement.style.setProperty(k,s.col[k]);
const nm=esc(s.name||"Likha: Youth Craft");$("brand").textContent=s.name||"Likha: Youth Craft";$("brand").style.display=s.logoWide?"none":"";
$("lg").innerHTML=s.logoWide?`<img class="wide" src="${esc(s.logoWide)}" alt="${nm}">`:s.logo?`<img src="${esc(s.logo)}" alt="">`:"";document.body.classList.toggle("hl",!!(s.logoWide||s.logo));
function fav(u){const L=document.querySelector('link[rel=icon]');if(!u){L.href="data:,";return}const i=new Image();i.onload=()=>{const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),k=Math.min(64/i.width,64/i.height),w=i.width*k,h=i.height*k;x.drawImage(i,(64-w)/2,(64-h)/2,w,h);L.href=c.toDataURL("image/png")};i.onerror=()=>{L.href=u};i.src=u}
fav(s.logo);
const n=P.cart.reduce((a,c)=>a+c.n,0),bump=n>lastN;lastN=n;const lc=s.logoClear||s.logo;
const it=(k,i,l)=>`<a href="#${k}" class="${h.split("/")[0]==k?"on":""}" title="${l}" aria-label="${l}"${h.split("/")[0]==k?' aria-current="page"':""}>${ic(i)}<em>${l}</em>${k=="cart"&&n?`<span class="bd${bump?" bump":""}">${n}</span>`:""}</a>`;
$("rail").innerHTML=`<div class="lg">${lc?`<img src="${esc(lc)}" alt="">`:""}</div>${it("","home","Home")}${it("loc","pin","Location")}${it("cart","bag","Cart")}${it("orders","rec","Orders")}${it("support","chat","Support")}${A?it("admin","set","Admin"):""}`;
$("ad").style.display=A?"":"none";
$("foot").innerHTML=(lc?`<img src="${esc(lc)}" alt="">`:"")+"<b>"+nm+"</b>"+esc(s.footer)+"<div style='margin-top:8px'><a onclick=\"go('terms')\">Terms and Conditions</a> &nbsp;·&nbsp; <a onclick=\"go('privacy')\">Privacy Policy</a></div>";
$("uname").textContent=P.user?P.user.name:"";$("ub").innerHTML=P.user?`<span class="av">${esc(P.user.name[0].toUpperCase())}</span><span>Sign out</span>`:"Sign in";$("ub").style.cssText=P.user?"display:flex;align-items:center;gap:8px":"background:var(--terra);color:var(--ink);padding:9px 16px;border-radius:8px";
document.title=s.name||"Likha: Youth Craft"}
