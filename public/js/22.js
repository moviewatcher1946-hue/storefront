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
      if(b)b.remove();
      /* the sale ended on the server: fetch the shop again once, which also starts a repeating sale */
      if(s&&!s.__done){s.__done=1;load().then(()=>draw()).catch(()=>{})}
      return;
    }
    if(!b){
      b=document.createElement("div");b.id="saleban";b.setAttribute("role","status");
      b.style.cssText="position:sticky;top:0;z-index:50;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;padding:8px 14px;background:var(--plum);color:#fff;font-size:14px";
      document.body.prepend(b);
    }
    const t=Math.floor(ms/1000);
    b.textContent="";
    const txt=document.createElement("span");txt.textContent=(s.label||"Limited sale")+" · "+s.percentOff+"% off selected items · ends in ";
    const c=document.createElement("b");c.textContent=Math.floor(t/3600)+":"+pad(Math.floor(t%3600/60))+":"+pad(t%60);
    b.append(txt,c);
  }
  window.__saleTimer=setInterval(show,1000);
  addEventListener("pagehide",()=>{clearInterval(window.__saleTimer);window.__saleTimer=0});
  show();
})();
