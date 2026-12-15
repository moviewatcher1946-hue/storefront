/* admin only: move the home banner's parts like a canva layout. Double right-click the banner or tiles to start editing; drag; Done or Escape to finish. Positions are saved in settings.heroLay and shown to every shopper. */
const HE={on:0,rc:0,drag:null,suppress:0};
const heroLay=()=>(V.set&&V.set.heroLay)||{};
function heroEls(){const h=document.querySelector(".home .hero");if(!h)return[];const out=[],hc=h.querySelector(".hc"),bn=h.querySelector(".bn");if(hc)out.push(["hc",hc]);if(bn)out.push(["bn",bn]);document.querySelectorAll(".home .tiles .tl").forEach((t,i)=>{if(i<3)out.push(["t"+i,t])});return out}
function heroBar(){let b=document.getElementById("hebar");if(!b){b=document.createElement("div");b.id="hebar";b.setAttribute("role","toolbar");b.setAttribute("aria-label","Banner editing");b.innerHTML='<span>Editing banner: drag to move</span><button type="button" class="g" onclick="heroReset()">Reset layout</button><button type="button" onclick="heroDone()">Done</button>';document.body.appendChild(b)}return b}
function applyHeroLay(){const L=heroLay();for(const [k,el] of heroEls()){const p=L[k]||{x:0,y:0};el.dataset.lk=k;el.style.transform=p.x||p.y?`translate(${p.x}px,${p.y}px)`:"";el.classList.toggle("hed",!!HE.on)}
if(HE.on)heroBar();else{const b=document.getElementById("hebar");if(b)b.remove()}}
function heroDone(){HE.on=0;applyHeroLay()}
function heroReset(){V.set.heroLay={};ss();applyHeroLay();toast("Banner layout reset")}
/* the page re-draws often, so put the saved positions back after every draw */
if(typeof MutationObserver=="function")new MutationObserver(()=>applyHeroLay()).observe($("app"),{childList:true});
/* double right-click (two right-clicks within half a second) on the banner or tiles, admins only */
document.addEventListener("contextmenu",e=>{if(!isA()||!e.target.closest||!e.target.closest(".home .hero,.home .tiles"))return;e.preventDefault();const t=Date.now();if(t-HE.rc<500){HE.rc=0;HE.on=!HE.on;applyHeroLay();if(HE.on)toast("Drag the banner parts. Double right-click or Done to finish.")}else HE.rc=t});
addEventListener("keydown",e=>{if(e.key=="Escape"&&HE.on)heroDone()});
document.addEventListener("pointerdown",e=>{if(!HE.on||e.button!==0)return;const el=e.target.closest("[data-lk]");if(!el)return;HE.suppress=0;const p=heroLay()[el.dataset.lk]||{x:0,y:0};HE.drag={el,k:el.dataset.lk,sx:e.clientX,sy:e.clientY,ox:p.x||0,oy:p.y||0,x:p.x||0,y:p.y||0,moved:0}});
addEventListener("pointermove",e=>{const d=HE.drag;if(!d)return;const dx=e.clientX-d.sx,dy=e.clientY-d.sy;if(!d.moved&&Math.hypot(dx,dy)<5)return;d.moved=1;d.x=Math.max(-400,Math.min(400,Math.round(d.ox+dx)));d.y=Math.max(-300,Math.min(300,Math.round(d.oy+dy)));d.el.style.transform=`translate(${d.x}px,${d.y}px)`;e.preventDefault()},{passive:false});
function heroUp(){const d=HE.drag;if(!d)return;HE.drag=null;if(!d.moved)return;HE.suppress=1;V.set.heroLay={...heroLay(),[d.k]:{x:d.x,y:d.y}};ss()}
addEventListener("pointerup",heroUp);addEventListener("pointercancel",heroUp);
/* a drag should not also count as a click on a button or link */
document.addEventListener("click",e=>{if(HE.suppress){HE.suppress=0;e.preventDefault();e.stopPropagation()}},true);
