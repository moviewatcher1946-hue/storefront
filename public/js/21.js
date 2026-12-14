addEventListener("hashchange",()=>{if(location.hash=="#admin")AD.fx=1;draw(1)});addEventListener("keydown",e=>{if(e.key=="/"&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();$("q").focus()}});
$("cookie").hidden=P.ck!==null&&P.ck!==undefined;
$("app").innerHTML='<div class="skel"></div>';
load().catch(()=>{}).finally(()=>{render(1);if(!P.toured)tour()});
