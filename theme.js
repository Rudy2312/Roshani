/* Light / dark theme for the student and faculty portals. */
(function(){
  var KEY="rt-portal-theme",b=document.body,mq=window.matchMedia&&matchMedia("(prefers-color-scheme: light)");
  function saved(){try{return localStorage.getItem(KEY)}catch(e){return null}}
  function apply(t){b.setAttribute("data-theme",t);var btn=document.getElementById("rt-theme");
    if(btn){btn.setAttribute("aria-pressed",t==="light"?"true":"false");btn.setAttribute("aria-label",t==="light"?"Switch to dark mode":"Switch to light mode");btn.title=btn.getAttribute("aria-label")}}
  apply(saved()||(mq&&mq.matches?"light":"dark"));
  document.addEventListener("DOMContentLoaded",function(){
    var btn=document.createElement("button");btn.id="rt-theme";btn.type="button";
    btn.innerHTML='<svg class="i-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.9 1.9M16.8 16.8l1.9 1.9M18.7 5.3l-1.9 1.9M7.2 16.8l-1.9 1.9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><svg class="i-moon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a8.6 8.6 0 1 0 11.1 11.1z"/></svg>';
    btn.addEventListener("click",function(){var t=b.getAttribute("data-theme")==="light"?"dark":"light";apply(t);try{localStorage.setItem(KEY,t)}catch(e){}});
    b.appendChild(btn);apply(b.getAttribute("data-theme"));
  });
})();
