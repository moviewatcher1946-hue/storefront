/* admin only: move the front page's parts like canva. Double right-click anywhere on the front page to start editing; drag; Done or Escape to finish. Positions are saved in settings.heroLay and shown to every shopper. */
const HE={on:0,rc:0,drag:null,suppress:0};
const heroLay=()=>(V.set&&V.set.heroLay)||{};
/* every movable part, by key. Missing parts (no banner picture, no tile photo, no sale) are simply skipped. */
function heroEls(){const out=[],q=s=>document.querySelector(s),all=s=>document.querySelectorAll(s);
 const add=(k,el)=>{if(el)out.push([k,el])};
 add("hc",q(".home .hero .hc"));add("bn",q(".home .hero .bn"));
 all(".home .tiles .tl").forEach((t,i)=>{if(i<3){add("t"+i,t);add("ti"+i,t.querySelector(":scope>img"))}});
 add("side",q(".home > .side"));add("notice",q("#sbanner"));
 /* whole sections: sale, picks, deals, all products. Each is wrapped in a .blk element with data-blk. */
 all(".blk[data-blk]").forEach(b=>add("bl-"+b.dataset.blk,b));
 return out}
function heroBar(){let b=document.getElementById("hebar");if(!b){b=document.createElement("div");b.id="hebar";b.setAttribute("role","toolbar");b.setAttribute("aria-label","Front page editing");b.innerHTML='<span>Editing the front page: drag any part or section to move it</span><button type="button" class="g" onclick="heroReset()">Reset layout</button><button type="button" onclick="heroDone()">Done</button>';document.body.appendChild(b)}return b}
function applyHeroLay(){const L=heroLay();for(const [k,el] of heroEls()){const p=L[k]||{x:0,y:0};el.dataset.lk=k;el.style.transform=p.x||p.y?`translate(${p.x}px,${p.y}px)`:"";el.classList.toggle("hed",!!HE.on)}
if(HE.on)heroBar();else{const b=document.getElementById("hebar");if(b)b.remove()}}
function heroDone(){HE.on=0;applyHeroLay()}
function heroReset(){V.set.heroLay={};ss();applyHeroLay();toast("Front page layout reset")}
/* the page re-draws often, so put the saved positions back after every draw */
if(typeof MutationObserver=="function")new MutationObserver(()=>applyHeroLay()).observe($("app"),{childList:true});
/* double right-click (two right-clicks within half a second) anywhere on the front page, admins only */
document.addEventListener("contextmenu",e=>{if(!isA()||!e.target.closest||!e.target.closest("#app")||!document.querySelector(".home"))return;e.preventDefault();const t=Date.now();if(t-HE.rc<500){HE.rc=0;HE.on=!HE.on;applyHeroLay();if(HE.on)toast("Drag any part of the front page. Double right-click or Done to finish.")}else HE.rc=t});
addEventListener("keydown",e=>{if(e.key=="Escape"&&HE.on)heroDone()});
document.addEventListener("pointerdown",e=>{if(!HE.on||e.button!==0)return;const el=e.target.closest("[data-lk]");if(!el)return;HE.suppress=0;const p=heroLay()[el.dataset.lk]||{x:0,y:0};HE.drag={el,k:el.dataset.lk,sx:e.clientX,sy:e.clientY,ox:p.x||0,oy:p.y||0,x:p.x||0,y:p.y||0,moved:0}});
addEventListener("pointermove",e=>{const d=HE.drag;if(!d)return;const dx=e.clientX-d.sx,dy=e.clientY-d.sy;if(!d.moved&&Math.hypot(dx,dy)<5)return;d.moved=1;d.x=Math.max(-600,Math.min(600,Math.round(d.ox+dx)));d.y=Math.max(-400,Math.min(400,Math.round(d.oy+dy)));d.el.style.transform=`translate(${d.x}px,${d.y}px)`;e.preventDefault()},{passive:false});
function heroUp(){const d=HE.drag;if(!d)return;HE.drag=null;if(!d.moved)return;HE.suppress=1;V.set.heroLay={...heroLay(),[d.k]:{x:d.x,y:d.y}};ss()}
addEventListener("pointerup",heroUp);addEventListener("pointercancel",heroUp);
/* a drag should not also count as a click on a button or link */
document.addEventListener("click",e=>{if(HE.suppress){HE.suppress=0;e.preventDefault();e.stopPropagation()}},true);
