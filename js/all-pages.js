(function () {
  const page = document.body && document.body.dataset.page;
  if (page && page !== "home") {
    const backBtn = document.querySelector(".back-home");
    if (backBtn) {
      backBtn.addEventListener("click", (e) => {
        if (window.history.length > 1 && document.referrer && document.referrer.startsWith(window.location.origin)) {
          e.preventDefault();
          window.history.back();
        }
      });
    }
  }
  if (page === "home") {
    (function () {
const $=s=>document.querySelector(s);
const names="AutoCAD,Revit,Grasshopper,Rhino,Trimble,Tekla,iLogic,CATIA,SolidWorks,ANSYS,Lumion,V-Ray,SketchUp,Fusion 360,Civil 3D,MATLAB".split(",");
const m=names.map(n=>"<span>"+n+"</span>").join("<span>✦</span>");
const MAIL="roshani@roshani.net";
const PN="AUTODESK,DASSAULT SYSTÈMES,TRIMBLE,RHINOCEROS,CATIA,LUMION,CHAOS V-RAY,ANSYS,ADOBE,MICROSOFT,UNITY,PTC,ESRI,SOFTTECH,COREL,SKETCHUP,TEKLA".split(",");
const fill=(id,a)=>{const h=a.map(n=>'<span>'+n+'</span><i>✦</i>').join("");$(id).innerHTML=h+h};
fill("#pm1",PN);fill("#pm2",names);
// loader
let c=0;const cnt=$("#cnt");
const returnParams=new URLSearchParams(location.search);
const returnTarget=returnParams.get("return");
if(returnParams.has("skipLoader")){
  cnt.textContent="100";
  $("#loader").classList.add("done","skip");
  document.body.classList.add("go");
  history.replaceState(null,"",location.pathname+location.hash);
}else{
  const t=setInterval(()=>{c+=Math.ceil(Math.random()*7);if(c>=100){c=100;clearInterval(t);setTimeout(()=>{$("#loader").classList.add("done");document.body.classList.add("go")},250)}cnt.textContent=c;const lb=$("#ldbar");if(lb)lb.style.width=c+"%"},45);
}

const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");e.target.querySelectorAll("[data-n]").forEach(el=>{const to=+el.dataset.n,t0=performance.now();(function f(t){const p=Math.min((t-t0)/1600,1);{const v=Math.round(to*(1-Math.pow(1-p,3)));el.textContent=to>=10000?v.toLocaleString("en-IN"):v}if(p<1)requestAnimationFrame(f)})(t0)});io.unobserve(e.target)}}),{threshold:.15});
document.querySelectorAll(".rv").forEach(e=>io.observe(e));

const pin=$("#pin"),hole=$("#hole"),track=$("#track"),bar=$("#bar");
let cur=0;
function frame(){
  const r=pin.getBoundingClientRect(),h=innerHeight,w=innerWidth;
  const tgt=Math.min(Math.max(-r.top/(r.height-h),0),1);
  cur+=(tgt-cur)*.1;
  const hp=Math.min(cur/.2,1),R=Math.pow(hp,2)*Math.hypot(w,h)*.55;
  hole.style.clipPath="circle("+R+"px at 50% 50%)";
  const hp2=Math.max((cur-.18)/.82,0);
  const dist=track.scrollWidth-w;
  track.style.transform="translate3d("+(w*(1-Math.min(cur/.2,1))-hp2*dist)+"px,0,0)";
  bar.style.width=(hp2*100)+"%";
  requestAnimationFrame(frame)
}
frame();
if(returnTarget==="portals"){
  requestAnimationFrame(()=>$("#portals").scrollIntoView({block:"start"}));
}else if(returnTarget&&returnTarget.indexOf("tool-")===0){
  const card=document.getElementById(returnTarget);
  if(card){
    requestAnimationFrame(()=>{
      const w=innerWidth,dist=Math.max(track.scrollWidth-w,1);
      const distance=Math.max(0,card.offsetLeft+card.offsetWidth/2-w/2);
      const targetCur=.18+.82*Math.min(distance/dist,1);
      const range=Math.max(pin.offsetHeight-innerHeight,0);
      const pinTop=pin.getBoundingClientRect().top+scrollY;
      cur=targetCur;
      scrollTo(0,pinTop+targetCur*range);
    });
  }
}

(function(){
const hero=$("#top"),rd=$("#rd"),ring=$("#ring");
let tx=0,ty=0,x=0,y=0,r=0,last=-1e5,down=false;
hero.addEventListener("pointermove",e=>{const b=hero.getBoundingClientRect();tx=e.clientX-b.left;ty=e.clientY-b.top;last=performance.now()});
hero.addEventListener("pointerdown",()=>down=true);
addEventListener("pointerup",()=>down=false);
function f(t){
 requestAnimationFrame(f);
 const w=hero.clientWidth,h=hero.clientHeight;
 if(hero.getBoundingClientRect().bottom<0)return;
 if(t-last>2500){tx=w*(.5+.3*Math.cos(t/1400));ty=h*(.45+.2*Math.sin(t/900))}
 x+=(tx-x)*.12;y+=(ty-y)*.12;
 const base=Math.max(120,Math.min(w,h)*.2),tr=document.body.classList.contains("go")?(down?Math.hypot(w,h):base):0;
 r+=(tr-r)*.08;
 rd.style.setProperty("--x",x+"px");rd.style.setProperty("--y",y+"px");rd.style.setProperty("--r",r+"px");
 ring.style.width=ring.style.height=(2*r)+"px";ring.style.transform="translate("+(x-r)+"px,"+(y-r)+"px)";
}
requestAnimationFrame(f);
})();

const TQ=[["Highly experienced teachers who connect every design to our day to day life, so we understand it better.","HUNAID DHANKOT"],["Excellent teaching staff. Goes directly to practical concepts and helps us understand them thoroughly.","OM K PATEL"],["Capable faculty, a friendly environment and full flexibility on time and course duration.","DWIJ TRIVEDI"],["Excellent communication, teaching adapted to each student. Highly recommended.","VISHVA PATEL"]];
const th=TQ.map((q,i)=>'<div class="q2 '+"abc"[i%3]+'"><span>'+q[0]+'</span><b>'+q[1]+'</b></div>').join("");
$("#tq").innerHTML=th+th+th+th;
document.querySelectorAll(".mailto").forEach(a=>a.href="mailto:"+MAIL+"?subject="+encodeURIComponent("Hi Roshani Technologies")+"&body="+encodeURIComponent("Hi, I would like to know more about your courses."));

const team=[
 {n:"Dipak Shah",r:"Director",i:"DS",c:"c1",im:"assets/team/dipak-shah.png",b:"Dipak O. Shah is a Director of Roshani Technologies, India’s oldest Autodesk-authorized training center, teaching since 1988.",f:["Author of a book on AutoCAD in Gujarati","B.E. (Production), gold medalist, chartered engineer","25,000+ engineers placed across industries"],e:"roshani@roshani.net",p:"9375805150"},
 {n:"Jagruti Shah",r:"Director · Business Head",i:"JS",c:"c2",im:"assets/team/jagruti-shah.png",b:"Jagruti D. Shah is a Director and the Business Head of Roshani Technologies.",f:["Director of Roshani Technologies Pvt. Ltd.","Business Head"],e:"jagruti@roshani.net",p:"9426348388"},
 {n:"Roshani Parikh",r:"Chief Architect",i:"RP",c:"c3",im:"assets/team/roshani-parikh.png",b:"Roshani Parikh is the Chief Architect of Roshani Technologies and a member of its managing committee.",f:["Chief Architect","Part of the managing committee"],e:"roshani@roshani.net",p:"9375805150"},
 {n:"Ujala Shah",r:"Technical Director",i:"US",c:"c4",im:"assets/team/ujala-shah.png",b:"Ujala D. Shah is the Technical Director of Roshani Technologies, with a background in mechanical engineering and digital prototyping.",f:["B.E. Mechanical","Expert in digital prototyping","Technical Director"],e:"ujala@roshani.net",p:"9501409159"},
 {n:"Nachiket D. Shah",r:"CEO",i:"NS",c:"c5",im:"assets/team/nachiket-shah.png",b:"Nachiket D. Shah is the CEO of Roshani Technologies, a product designer and BIM consultant.",f:["Chief Executive Officer","Product designer","BIM consultant"],e:"nachiket@roshani.net",p:"9408788205"}
];
const teamImage=t=>'<span class="ini">'+t.i+'</span><img src="'+t.im+'" alt="'+t.n+'">';
const teamGrid=$("#team-grid");
if(teamGrid){
 let currentTeam=0;
 teamGrid.innerHTML=team.map((t,k)=>'<div class="tc '+t.c+'" data-team="'+k+'" tabindex="0" role="button" aria-label="View '+t.n+' details"><div class="ph">'+teamImage(t)+'<span class="pls">+</span></div><div><h4>'+t.n+'</h4><p>'+t.r+'</p></div></div>').join("");
 const modal=$("#team-modal"),modalBody=$("#team-modal-body");
 let openTimer,closeTimer;
 teamGrid.querySelectorAll("[data-team]").forEach(card=>{
  card.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"){clearTimeout(openTimer);clearTimeout(closeTimer);openTimer=setTimeout(()=>showTeam(+card.dataset.team),130)}});
  card.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse"){clearTimeout(openTimer);closeTimer=setTimeout(()=>{if(modal.matches(":hover"))return;closeTeam()},250)}});
 });
 function showTeam(k){
  currentTeam=(k+team.length)%team.length;
  const t=team[currentTeam];
  modalBody.innerHTML='<div class="team-modal-card" role="dialog" aria-modal="true" aria-label="'+t.n+' profile"><div class="team-photo '+t.c+'">'+teamImage(t)+'</div><div class="team-info"><button class="close-team" type="button" aria-label="Close">x</button><span class="role">'+t.r.toUpperCase()+'</span><h3>'+t.n+'</h3><p>'+t.b+'</p><ul>'+t.f.map(x=>"<li>"+x+"</li>").join("")+'</ul><div class="team-actions"><a href="mailto:'+t.e+'">Email</a><a href="tel:+91'+t.p+'">Call</a><button type="button" data-team-step="-1">←</button><button type="button" data-team-step="1">→</button></div></div></div>';
  modal.classList.add("on");modal.setAttribute("aria-hidden","false");
 }
 function closeTeam(){modal.classList.remove("on");modal.setAttribute("aria-hidden","true")}
 teamGrid.addEventListener("click",e=>{const card=e.target.closest("[data-team]");if(card)showTeam(+card.dataset.team)});
 teamGrid.addEventListener("keydown",e=>{const card=e.target.closest("[data-team]");if(card&&(e.key==="Enter"||e.key===" ")){e.preventDefault();showTeam(+card.dataset.team)}});
 modal.addEventListener("click",e=>{
  if(e.target===modal||e.target.closest(".close-team")){closeTeam();return}
  const step=e.target.closest("[data-team-step]");
  if(step)showTeam(currentTeam+(+step.dataset.teamStep));
 });
 modal.addEventListener("pointerenter",e=>{
  if(e.pointerType==="mouse")clearTimeout(closeTimer);
 });
 modal.addEventListener("pointerleave",e=>{
  if(e.pointerType==="mouse")closeTimer=setTimeout(closeTeam,250);
 });
 addEventListener("keydown",e=>{if(e.key==="Escape")closeTeam()});
}

const mf=$("#mf");mf.innerHTML=mf.textContent.trim().split(/\s+/).map(w=>"<span>"+w+"</span>").join(" ");
const ws=[...mf.children];
function lit(){const y=innerHeight*.68;ws.forEach(w=>w.classList.toggle("lit",w.getBoundingClientRect().top<y))}
addEventListener("scroll",lit,{passive:true});lit();
const pns=[...document.querySelectorAll(".pn")];
pns.forEach(p=>{const on=()=>pns.forEach(q=>q.classList.toggle("on",q===p));p.addEventListener("click",on);p.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"&&innerWidth>700)on()})});
    })();
  }
})();
