/* limited sale banner. The countdown uses the server's clock: the offset is taken from the shop data on each load (V.clockOff).
   One timer runs for the page's life and is never started twice; it stops when the page is left. */
(function(){
  if(window.__saleTimer)return;
  const left=()=>{const s=V.sale;if(!s||!s.endsAt)return 0;return Math.max(0,Date.parse(s.endsAt)-(Date.now()+(V.clockOff||0)))};
  const pad=x=>String(x).padStart(2,"0");
  function show(){
    const s=V.sale,ms=left();
    let b=document.getElementById("saleban");
    if(!s||ms<=0){
      if(b)b.remove();if(window.__saleSeen){window.__saleSeen=null;if(typeof draw=='function')draw()}
      /* the sale ended on the server: fetch the shop again once, which also starts a repeating sale */
      if(s&&!s.__done){s.__done=1;load().then(()=>draw()).catch(()=>{})}
      return;
    }
    if(!b){
      b=document.createElement("div");b.id="saleban";b.setAttribute("role","status");b.className="saleban";
      document.body.prepend(b);
    }
    const t=Math.floor(ms/1000),dd=Math.floor(t/86400),clock=(dd>0?dd+"d ":"")+pad(Math.floor(t%86400/3600))+":"+pad(Math.floor(t%3600/60))+":"+pad(t%60);
    const txt=(s.message||((s.label||"Limited sale")+" · "+(s.pct||s.percentOff)+"% off selected items"))+(s.showCountdown===false?"":" · "+(s.countdownLabel||"ends in")+" ");
    if(b.__t!==txt){b.textContent="";const sp=document.createElement("span");sp.textContent=txt;const c=document.createElement("b");b.append(sp,c);b.__t=txt;b.__c=c}
    b.__c.textContent=clock;b.__c.style.display=s.showCountdown===false?"none":"";if(s.color)b.style.background=s.color;else b.style.background="";
    document.querySelectorAll("[data-salecd]").forEach(e=>{e.textContent=clock});
    /* when a sale starts or ends the shop prices change, so redraw once */
    const key=s.endsAt+"|"+s.label;if(window.__saleSeen!==key){const first=window.__saleSeen===undefined;window.__saleSeen=key;if(!first&&typeof draw=="function")draw()}
  }
  show();
  window.__saleTimer=setInterval(show,1000);
  /* re-measure the server clock every 5 minutes (midpoint of the round trip), so a long-open page never drifts. One timer, cleared with the page. */
  async function sync(){if(!V.sale)return;try{const t0=Date.now(),r=await fetch("/api/time",{cache:"no-store"}),j=await r.json(),t1=Date.now();if(j&&j.now)V.clockOff=j.now-(t0+t1)/2}catch(e){}}
  if(!window.__clockTimer){window.__clockTimer=setInterval(sync,300000);addEventListener("visibilitychange",()=>{if(!document.hidden)sync()})}
  addEventListener("pagehide",()=>{clearInterval(window.__saleTimer);window.__saleTimer=0;clearInterval(window.__clockTimer);window.__clockTimer=0});
  show();
})();
