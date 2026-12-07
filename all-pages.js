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
// glow follows pointer

// reveals + counters
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");e.target.querySelectorAll("[data-n]").forEach(el=>{const to=+el.dataset.n,t0=performance.now();(function f(t){const p=Math.min((t-t0)/1600,1);{const v=Math.round(to*(1-Math.pow(1-p,3)));el.textContent=to>=10000?v.toLocaleString("en-IN"):v}if(p<1)requestAnimationFrame(f)})(t0)});io.unobserve(e.target)}}),{threshold:.15});
document.querySelectorAll(".rv").forEach(e=>io.observe(e));
// hole + horizontal flow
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
// hero: blueprint -> render lens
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
// testimonials + mail
const TQ=[["Highly experienced teachers who connect every design to our day to day life, so we understand it better.","HUNAID DHANKOT"],["Excellent teaching staff. Goes directly to practical concepts and helps us understand them thoroughly.","OM K PATEL"],["Capable faculty, a friendly environment and full flexibility on time and course duration.","DWIJ TRIVEDI"],["Excellent communication, teaching adapted to each student. Highly recommended.","VISHVA PATEL"]];
const th=TQ.map((q,i)=>'<div class="q2 '+"abc"[i%3]+'"><span>'+q[0]+'</span><b>'+q[1]+'</b></div>').join("");
$("#tq").innerHTML=th+th+th+th;
document.querySelectorAll(".mailto").forEach(a=>a.href="mailto:"+MAIL+"?subject="+encodeURIComponent("Hi Roshani Technologies")+"&body="+encodeURIComponent("Hi, I would like to know more about your courses."));
// managing committee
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
// manifesto words + path accordion
const mf=$("#mf");mf.innerHTML=mf.textContent.trim().split(/\s+/).map(w=>"<span>"+w+"</span>").join(" ");
const ws=[...mf.children];
function lit(){const y=innerHeight*.68;ws.forEach(w=>w.classList.toggle("lit",w.getBoundingClientRect().top<y))}
addEventListener("scroll",lit,{passive:true});lit();
const pns=[...document.querySelectorAll(".pn")];
pns.forEach(p=>{const on=()=>pns.forEach(q=>q.classList.toggle("on",q===p));p.addEventListener("click",on);p.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"&&innerWidth>700)on()})});
    })();
  }
  if (page === "autocad") {
    (function () {
const $=s=>document.querySelector(s),NS="http://www.w3.org/2000/svg";
const cm=["LINE","OFFSET","TRIM","DIMLINEAR","PLOT"];let ci=0,cc=0,del=false;
function ty(){const w=cm[ci];cc+=del?-1:1;$("#ty").textContent=w.slice(0,cc);let t=del?40:110;if(!del&&cc===w.length){del=true;t=1200}else if(del&&cc===0){del=false;ci=(ci+1)%cm.length;t=300}setTimeout(ty,t)}
if(matchMedia("(prefers-reduced-motion:reduce)").matches)$("#ty").textContent="LINE";else ty();
const bd=$("#bd"),sh=$("#sh"),pv=$("#pv");let tool="LINE",a=null,pe=null;
const pt=e=>{const r=bd.getBoundingClientRect();return[Math.round((e.clientX-r.left)/r.width*800/20)*20,Math.round((e.clientY-r.top)/r.height*400/20)*20]};
function shape(t,p,q,cls){const e=document.createElementNS(NS,t==="LINE"?"line":t==="CIRCLE"?"circle":"rect");
 if(t==="LINE"){e.setAttribute("x1",p[0]);e.setAttribute("y1",p[1]);e.setAttribute("x2",q[0]);e.setAttribute("y2",q[1])}
 else if(t==="CIRCLE"){e.setAttribute("cx",p[0]);e.setAttribute("cy",p[1]);e.setAttribute("r",Math.hypot(q[0]-p[0],q[1]-p[1]))}
 else{e.setAttribute("x",Math.min(p[0],q[0]));e.setAttribute("y",Math.min(p[1],q[1]));e.setAttribute("width",Math.abs(q[0]-p[0]));e.setAttribute("height",Math.abs(q[1]-p[1]))}
 if(cls)e.setAttribute("class",cls);return e}
const msg=()=>$("#st").textContent="Command: "+tool+". "+(a?"Specify "+(tool==="CIRCLE"?"radius":"next point")+".":"Specify first point.");
bd.addEventListener("pointerdown",e=>{a=pt(e);bd.setPointerCapture(e.pointerId);msg()});
bd.addEventListener("pointermove",e=>{if(!a)return;pv.replaceChildren(shape(tool,a,pt(e)))});
bd.addEventListener("pointerup",e=>{if(!a)return;const b=pt(e);pv.replaceChildren();if(a[0]!==b[0]||a[1]!==b[1])sh.appendChild(shape(tool,a,b,"s"));a=null;msg()});
document.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{tool=b.dataset.t;document.querySelectorAll("[data-t]").forEach(x=>x.setAttribute("aria-pressed",x===b));msg()});
$("#un").onclick=()=>sh.lastChild&&sh.lastChild.remove();$("#cx").onclick=()=>sh.replaceChildren();
    })();
  }
  if (page === "revit") {
    (function () {
const $=s=>document.querySelector(s);let n=1,v="3d",prev=0;
const W=160,D=120,FH=34,cx=230,cy=430,p=(x,y,z)=>[cx+(x-y)*.866,cy+(x+y)*.5-z].map(Math.round).join(",");
const poly=(a,f,s)=>`<polygon points="${a.map(q=>p(...q)).join(" ")}" fill="${f}" ${s||""}/>`;
function floor(i,last){const z0=i*FH,z1=z0+FH-3;let g=poly([[0,D,z0],[W,D,z0],[W,D,z1],[0,D,z1]],"#0b3534")+poly([[W,0,z0],[W,D,z0],[W,D,z1],[W,0,z1]],"#124a48");
 for(let k=0;k<4;k++){const x=14+k*36;g+=poly([[x,D,z0+10],[x+22,D,z0+10],[x+22,D,z0+25],[x,D,z0+25]],"#ffc933")}
 for(let k=0;k<3;k++){const y=14+k*34;g+=poly([[W,y,z0+10],[W,y+22,z0+10],[W,y+22,z0+25],[W,y,z0+25]],"#ffd96a")}
 g+=poly([[0,0,z1],[W,0,z1],[W,D,z1],[0,D,z1]],"#f6f8f7","stroke='#0b3534' stroke-width='2'");
 return `<g${last?' class="fl"':""}>${g}</g>`}
function draw(){const o=$("#vw");$("#fo").textContent=n;$("#fr").value=n;
 if(v==="3d"){let s="";for(let i=0;i<n;i++)s+=floor(i,i===n-1&&n>prev);o.innerHTML=`<svg viewBox="0 0 460 600" role="img" aria-label="${n} floor building model">${s}</svg>`}
 else if(v==="plan"){o.innerHTML=`<svg viewBox="0 0 400 320" role="img" aria-label="Floor plan"><rect x="30" y="30" width="340" height="260" fill="#f6f8f7" stroke="#0b3534" stroke-width="6"/><path d="M143 30V290M257 30V290M30 160H370" stroke="#0b3534" stroke-width="3" fill="none"/><path d="M110 160a30 30 0 0 0 30-30M257 100a30 30 0 0 1 30 30" stroke="#0b3534" fill="none"/><path d="M60 30H120M180 30H240M290 30H350" stroke="#ffc933" stroke-width="8"/><text x="200" y="312" text-anchor="middle" font-family="Instrument Sans" font-size="15" fill="#4c6b69">Typical level · repeated ${n} time${n>1?"s":""}</text></svg>`}
 else{const r=[["Levels",n],["Height (m)",(n*3.4).toFixed(1)],["Floor area (m²)",n*320],["Windows",n*7],["Doors",n*2+1]];o.innerHTML=`<table style="max-width:420px"><caption style="text-align:left;font:800 22px Syne;padding-bottom:10px">Building schedule</caption>${r.map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td></tr>`).join("")}</table>`}
 document.querySelectorAll(".tabs button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.v===v));prev=n}
document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>{v=b.dataset.v;draw()});
$("#fr").oninput=e=>{n=+e.target.value;draw()};
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){document.querySelectorAll(".steps section").forEach(s=>s.classList.toggle("on",s===e.target));n=+e.target.dataset.f;v=e.target.dataset.v;draw()}}),{rootMargin:"-45% 0px -45% 0px"});
document.querySelectorAll(".steps section").forEach(s=>io.observe(s));
draw();
    })();
  }
  if (page === "grasshopper") {
    (function () {
const cv=document.getElementById("cv"),x=cv.getContext("2d"),$=id=>document.getElementById(id),rm=matchMedia("(prefers-reduced-motion:reduce)").matches;
let W,H,dpr,mx=null,my=null;
function size(){dpr=Math.min(devicePixelRatio||1,2);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*dpr;cv.height=H*dpr;x.setTransform(dpr,0,0,dpr,0,0)}
addEventListener("resize",size);size();
const hero=document.querySelector(".hero");
hero.addEventListener("pointermove",e=>{const r=cv.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top});
hero.addEventListener("pointerleave",()=>{mx=null});
["n","f","t"].forEach(k=>$(k).oninput=()=>{$(k+"o").textContent=$(k).value;if(rm)frame(0)});
function frame(ts){const N=+$("n").value,F=+$("f").value,T=+$("t").value/10,cell=W/N,rows=Math.ceil(H/cell)+1,s=ts/1000;
 const ax=mx??(W*.6+Math.cos(s*.7)*W*.25),ay=mx!==null?my:(H*.45+Math.sin(s*.9)*H*.22);
 x.clearRect(0,0,W,H);x.lineCap="round";
 for(let r=0;r<rows;r++)for(let c=0;c<N;c++){const px=(c+.5)*cell,py=(r+.5)*cell,dx=ax-px,dy=ay-py,d=Math.hypot(dx,dy),k=Math.max(0,1-d/F),ang=Math.atan2(dy,dx)+T*k*Math.PI,len=cell*(.12+.78*k);
  x.strokeStyle=`rgba(157,255,92,${.14+.86*k})`;x.lineWidth=1.2+k*3.2;x.beginPath();x.moveTo(px-Math.cos(ang)*len/2,py-Math.sin(ang)*len/2);x.lineTo(px+Math.cos(ang)*len/2,py+Math.sin(ang)*len/2);x.stroke()}
 if(!rm)requestAnimationFrame(frame)}
if(rm){mx=W*.6;my=H*.45}frame(0);
    })();
  }
  if (page === "rhino") {
    (function () {
const NS="http://www.w3.org/2000/svg",rm=matchMedia("(prefers-reduced-motion:reduce)").matches;
const A=[[60,430],[300,110],[640,520],[940,160]],B=[[60,520],[330,330],[660,560],[940,430]];
const cur=(P,t)=>`M${P[0]} C${P[1]} ${P[2]} ${P[3]}`.replace(/,/g," ");
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function path(P){return `M${P[0][0]} ${P[0][1]}C${P[1][0]} ${P[1][1]} ${P[2][0]} ${P[2][1]} ${P[3][0]} ${P[3][1]}`}
function mid(P,t){return P.map((p,i)=>lerp(A0[i],B0[i],t))}
let A0=A.map(p=>[...p]),B0=B.map(p=>[...p]),ge=null,idle=!rm,t0=performance.now();
const lo=document.getElementById("lo");
function hero(){const s=(performance.now()-t0)/1000,off=(i,k)=>idle?[Math.sin(s*.8+i+k)*28,Math.cos(s*.6+i*2+k)*24]:[0,0];
 const a=A0.map((p,i)=>i&&i<3?[p[0]+off(i,0)[0],p[1]+off(i,0)[1]]:p),b=B0.map((p,i)=>i&&i<3?[p[0]+off(i,3)[0],p[1]+off(i,3)[1]]:p);
 let h="",N=34;for(let k=0;k<=N;k++){const t=k/N,P=a.map((p,i)=>lerp(p,b[i],t)),l=Math.round(8+t*70);h+=`<path d="${path(P)}" fill="none" stroke="hsl(255 90% ${60-t*35}%)" stroke-width="${k%N===0?3.5:1.6}" opacity="${k%N===0?1:.75}"/>`}
 [a,b].forEach(P=>{h+=`<polyline points="${P.map(q=>q.join(",")).join(" ")}" fill="none" stroke="#141414" stroke-dasharray="5 6" opacity=".35"/>`});
 [[a,"A"],[b,"B"]].forEach(([P,k])=>P.forEach((q,i)=>{h+=`<circle cx="${q[0]}" cy="${q[1]}" r="13" fill="#5b2cff" stroke="#fff" stroke-width="3" data-k="${k}" data-i="${i}" style="cursor:grab"/>`}));
 lo.innerHTML=h;if(idle)requestAnimationFrame(hero)}
function svgPt(e){const r=lo.getBoundingClientRect(),vb=lo.viewBox.baseVal,sc=Math.max(r.width/vb.width,r.height/vb.height),ox=(r.width-vb.width*sc)/2,oy=(r.height-vb.height*sc)/2;return[(e.clientX-r.left-ox)/sc,(e.clientY-r.top-oy)/sc]}
lo.addEventListener("pointerdown",e=>{const c=e.target.closest("circle");if(!c)return;ge={k:c.dataset.k,i:+c.dataset.i};idle=false;lo.setPointerCapture(e.pointerId);hero()});
lo.addEventListener("pointermove",e=>{if(!ge)return;const p=svgPt(e);(ge.k==="A"?A0:B0)[ge.i]=[Math.max(0,Math.min(1000,p[0])),Math.max(0,Math.min(600,p[1]))];hero()});
lo.addEventListener("pointerup",()=>{ge=null});
hero();
function mini(id,m){const s=document.querySelector("#"+id+" svg"),a=[[20,190],[120,40],[280,230],[380,70]],b=[[20,240],[130,150],[290,250],[380,190]];let h="";
 if(m===1){h=`<path d="${path(a)}" fill="none" stroke="#141414" stroke-width="4"/><polyline points="${a.map(q=>q.join(",")).join(" ")}" fill="none" stroke="#141414" stroke-dasharray="4 5" opacity=".4"/>`+a.map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="7" fill="#5b2cff"/>`).join("")}
 else if(m===2){for(let k=0;k<=16;k++){const t=k/16;h+=`<path d="${path(a.map((p,i)=>lerp(p,b[i],t)))}" fill="none" stroke="#5b2cff" stroke-width="1.4" opacity="${.35+t*.65}"/>`}h+=`<path d="${path(a)}" fill="none" stroke="#141414" stroke-width="3"/><path d="${path(b)}" fill="none" stroke="#141414" stroke-width="3"/>`}
 else{const th=a.map(p=>[p[0],p[1]+22]),bb=b.map(p=>[p[0],p[1]+22]);h=`<defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8f6bff"/><stop offset="1" stop-color="#2a0f9e"/></linearGradient></defs><path d="${path(bb)}L${b[3][0]} ${b[3][1]} ${path([...b].reverse()).replace("M","L")}Z" fill="#141414"/><path d="${path(a)}L${b[3][0]} ${b[3][1]} ${path([...b].reverse()).replace("M","L")}Z" fill="url(#sg)"/>`}
 s.innerHTML=h}
mini("f1",1);mini("f2",2);mini("f3",3);
    })();
  }
  if (page === "sketchup") {
    (function () {
const $=i=>document.getElementById(i),s=$("h"),j=a=>a.map(p=>p.join(",")).join(" ");
function draw(){const h=+s.value,w=170,d=120,k=.866,P=[300,330],R=[P[0]+w*k,P[1]-w*.5],L=[P[0]-d*k,P[1]-d*.5],B=[R[0]-d*k,R[1]-d*.5],u=p=>[p[0],p[1]-h];
$("fo").setAttribute("points",j([P,R,B,L]));$("fr").setAttribute("points",j([P,R,u(R),u(P)]));$("fl").setAttribute("points",j([P,L,u(L),u(P)]));$("ft").setAttribute("points",j([u(P),u(R),u(B),u(L)]));
$("lb").setAttribute("x",(u(P)[0]));$("lb").setAttribute("y",u(B)[1]-18);$("lb").textContent=h+" mm";}
s.oninput=draw;draw();
    })();
  }
  if (page === "ilogic") {
    (function () {
const $=i=>document.getElementById(i),NS="http://www.w3.org/2000/svg";
const L=["roshani@cad:~$ inventor --open plate.ipt","Loading parameters ........ ok","Loading iLogic rules ...... ok","Rule PlateRules: ready","Waiting for input"];
const bt=$("boot");let i=0;function boot(){bt.innerHTML=L.slice(0,i+1).map(t=>"<b>&gt;</b> "+t).join("<br>");if(i<L.length-1){i++;setTimeout(boot,matchMedia("(prefers-reduced-motion:reduce)").matches?0:550)}}boot();
function el(t,a){const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);return e}
function draw(){const w=+$("w").value,h=+$("hh").value,n=Math.max(1,Math.floor(w/40)),g=$("g");$("ow").textContent=w+" mm";$("oh").textContent=h+" mm";
const S=1.7,pw=w*S,ph=h*S,x=(520-pw)/2,y=(300-ph)/2-6;g.replaceChildren(el("rect",{class:"o",x,y,width:pw,height:ph,rx:10}));
for(let k=0;k<n;k++)g.appendChild(el("circle",{class:"h",cx:x+pw*(k+1)/(n+1),cy:y+ph/2,r:9}));
g.appendChild(el("path",{class:"dm",d:`M${x} ${y+ph+18}H${x+pw}M${x} ${y+ph+12}V${y+ph+24}M${x+pw} ${y+ph+12}V${y+ph+24}`}));
const t=el("text",{x:x+pw/2,y:y+ph+38,"text-anchor":"middle"});t.textContent=w;g.appendChild(t);
$("rule").innerHTML=`<span class="c">' Rule: PlateRules</span>\n<span class="k">Width</span> = <span class="n">${w}</span> mm\n<span class="k">Height</span> = <span class="n">${h}</span> mm\n\n<span class="k">Holes</span> = <span class="k">Floor</span>(Width / 40)\n<span class="c">' -> </span><span class="n">${n}</span> <span class="c">hole${n>1?"s":""}</span>\n\n<span class="k">If</span> Width &gt; 200 <span class="k">Then</span>\n  Thickness = <span class="n">${w>200?12:8}</span> mm\n<span class="k">Else</span>\n  Thickness = <span class="n">8</span> mm\n<span class="k">End If</span>`}
$("w").oninput=$("hh").oninput=draw;draw();
    })();
  }
  if (page === "catia") {
    (function () {
const svg=document.getElementById("wg"),N=16,NS="http://www.w3.org/2000/svg";
const P="M0 0C40 -34 150 -34 240 -4C150 14 40 16 0 0Z";
function draw(){const sw=+document.getElementById("sw").value,tp=+document.getElementById("tp").value/100;
document.getElementById("a").textContent=sw+"°";document.getElementById("b").textContent=Math.round(tp*100)+"%";svg.replaceChildren();
for(let i=0;i<N;i++){const p=document.createElementNS(NS,"path"),s=1-tp*i/N;
p.setAttribute("d",P);p.setAttribute("transform",`translate(${50+i*sw} ${330-i*17}) scale(${s})`);p.setAttribute("fill",i===0?"#ff6a1322":"none");p.setAttribute("stroke",i===0?"#ff6a13":"#e8edf7");p.setAttribute("stroke-opacity",(1-i/N*.7).toFixed(2));p.setAttribute("stroke-width",i===0?2.4:1.3);svg.appendChild(p)}}
document.getElementById("sw").oninput=document.getElementById("tp").oninput=draw;draw();
    })();
  }
  if (page === "student") {
    (function () {
const $=s=>document.querySelector(s);
const DK=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const tk=()=>{const k=DK[new Date().getDay()];return k==="Sun"?"Mon":k};
const MODS=["Interface and project setup","Walls, floors and roofs","Doors, windows and stairs","Views and sheets","Schedules and tags","Families and parameters","Worksharing","Rendering and output"];
const C=[
 {n:"Revit, Nav Nirman",k:"Autodesk Revit BIM",ins:"Rohan Desai",dur:"6 months",bg:"var(--lime)",fg:"var(--ink)",m:["Interface and project setup","Walls, floors and roofs","Doors, windows and stairs","Views and sheets","Schedules and tags","Families and parameters","Worksharing","Rendering and output"],d:6,desc:"Build a complete architectural, structural and MEP model, then document it on sheets."},
 {n:"AutoCAD 2D & 3D",k:"Autodesk AutoCAD",ins:"Ujala Shah",dur:"3 months",bg:"var(--cream)",fg:"var(--ink)",m:["Drawing and editing tools","Layers and properties","Dimensions and annotation","Blocks and attributes","Layouts and plotting","3D solids and surfaces"],d:6,desc:"2D drafting and 3D modelling to industry drawing standards."},
 {n:"Rhino + Grasshopper",k:"Computational design",ins:"Meera Joshi",dur:"4 months",bg:"var(--blue)",fg:"#fff",m:["Rhino interface and curves","Surface modelling","Grasshopper basics","Lists and data trees","Attractor patterns","Fabrication output"],d:2,desc:"Freeform modelling and algorithmic design for architecture and product."}];
C.forEach(c=>c.done=c.m.map((_,i)=>i<c.d));
const pr=c=>Math.round(c.done.filter(Boolean).length/c.m.length*100);
const A=[
 {c:0,t:"Villa floor plan sheet",desc:"Model the villa from the given sketch and issue a printable A1 floor plan sheet with tags and dimensions.",due:"Fri 4 Dec",st:"pending"},
 {c:2,t:"Attractor pattern facade",desc:"Create a facade panel pattern driven by two attractor points. Submit the .gh file and a screenshot PDF.",due:"Tue 8 Dec",st:"pending"},
 {c:0,t:"Schedules for door and window",desc:"Build door and window schedules filtered by level.",due:"Mon 30 Nov",st:"submitted",file:"schedules.pdf"},
 {c:1,t:"Section drawing of a staircase",desc:"Draw a dimensioned section of a dog-leg staircase.",due:"Fri 20 Nov",st:"graded",m:"18/20",fb:"Clean linework. Dimension the riser height next time."},
 {c:1,t:"Plot-ready layout",desc:"Set up two layouts with viewports and a title block.",due:"Fri 13 Nov",st:"graded",m:"19/20",fb:"Excellent viewport scaling."},
 {c:2,t:"Chair surface model",desc:"Model a chair using network surfaces.",due:"Mon 9 Nov",st:"graded",m:"14/20",fb:"Edges don’t meet cleanly. Rebuild the seat with fewer curves."}];
const P=[
 {t:"Community library design",c:0,desc:"Design a two-storey library in Revit with structure and MEP coordination.",st:"In progress",p:60,rev:"Massing looks good. Add the structural grid before the next review.",files:["massing-v2.png"]},
 {t:"Parametric pavilion",c:2,desc:"Design a small pavilion with a Grasshopper-driven roof.",st:"Not started",p:0,rev:"",files:[]},
 {t:"Residential bungalow set",c:1,desc:"Full 2D drawing set for a 3-bedroom bungalow.",st:"Completed",p:100,rev:"Complete set, well organised. Grade: A.",files:["bungalow-set.zip"]}];
const SCH={Mon:[["7:00","AutoCAD revision","Ujala Shah","Lecture","Lab 1"],["5:30","Revit lab","Rohan Desai","Practical","Lab 2"]],
Tue:[["8:00","Rhino surface modelling","Meera Joshi","Lecture","Lab 1"],["6:00","Grasshopper basics","Meera Joshi","Practical","Lab 3"]],
Wed:[["7:30","Revit families","Rohan Desai","Lecture","Lab 2"],["12:00","Doubt clearing","Ujala Shah","Lecture","Room 4"],["6:30","Grasshopper data trees","Meera Joshi","Practical","Lab 3"]],
Thu:[["8:00","Revit sheets","Rohan Desai","Practical","Lab 2"]],
Fri:[["7:30","Rhino curves","Meera Joshi","Lecture","Lab 1"],["5:00","Portfolio review","Rohan Desai","Lecture","Room 4"]],
Sat:[["10:00","Autodesk exam practice","Ujala Shah","Practical","Lab 2"]]};
const MON=["Jul","Aug","Sep","Oct","Nov","Dec"],ME=[58,64,69,72,78,81],AV=[60,62,64,66,67,68];
const SUBJ=[["Revit",82],["AutoCAD",91],["Rhino + Grasshopper",64]];
const QZ=[["Revit walls quiz",0,"9/10","10 Nov"],["AutoCAD blocks quiz",1,"8/10","3 Nov"],["Grasshopper lists quiz",2,"6/10","24 Nov"],["Revit views quiz",0,"9/10","26 Nov"]];
const FEED=[[0,"Rohan Desai","Aarav models quickly and checks his work. Next step: learn to organise families so the project stays light."],[1,"Ujala Shah","Strong drafting discipline. Ready for the final examination."],[2,"Meera Joshi","Good ideas, but practise data trees daily. Come to the Saturday doubt session."]];
const ATT={sub:[["Revit",94],["AutoCAD",90],["Rhino + Grasshopper",91]]};
const NOVST={10:"A",19:"A",14:"L",26:"L"};
const nov=[];for(let d=1;d<=30;d++){const w=new Date(2026,10,d).getDay();nov.push([d,w===0?"O":(NOVST[d]||"P")])}
const EX=[["Revit mid-module test",0,"Mon 7 Dec","7:30","Lab 2","Written + model"],["Grasshopper practical test",2,"Fri 11 Dec","6:30","Lab 3","Practical"],["Autodesk Certified User mock",0,"Wed 16 Dec","10:00","Lab 2","Online"]];
const INT=[["Revit",36,40],["AutoCAD",44,50],["Rhino + Grasshopper",28,40]],PRA=[["Revit lab",42,50],["AutoCAD lab",47,50],["Grasshopper lab",null,50]];
const PAY=[["12 Jun 2026",12000,"UPI","RC-2041"],["12 Aug 2026",12000,"Bank transfer","RC-2188"],["12 Oct 2026",12000,"Cash","RC-2310"]],DUE=[["10 Dec 2026",6000],["10 Jan 2027",6000]],FEE=48000;
const MT=[["Lecture notes","Revit families notes.pdf","2.4 MB"],["Lecture notes","AutoCAD layouts notes.pdf","1.6 MB"],["PDF documents","BIM standards overview.pdf","3.2 MB"],["Software tutorials","Revit sheets walkthrough","Video · 24 min"],["Software tutorials","Grasshopper data trees","Video · 31 min"],["Practice exercises","Staircase drawing set.zip","5 MB"],["Practice exercises","Rhino surface drills.3dm","12 MB"],["Reference materials","Keyboard shortcuts cheat sheet.pdf","0.9 MB"],["Reference materials","Drawing symbol reference.pdf","1.1 MB"]];
const NW=[{c:"Exam",t:"Revit mid-module test on Monday",b:"Monday 7 Dec, 7:30 AM in Lab 2. Syllabus: modules 1 to 5.",d:"Today",r:0},{c:"Assignment",t:"Villa floor plan sheet due Friday",b:"Upload your PDF before 11:59 PM on Friday 4 Dec.",d:"Today",r:0},{c:"Schedule",t:"Saturday class moved to 11 AM",b:"This Saturday’s exam practice starts at 11 AM because of a faculty meeting.",d:"Yesterday",r:0},{c:"Payment",t:"Instalment due on 10 December",b:"Your next instalment of ₹6,000 is due on 10 Dec 2026.",d:"28 Nov",r:1},{c:"Institute",t:"Institute closed on 25 December",b:"Classes resume on Monday 28 December.",d:"26 Nov",r:1},{c:"Class",t:"New Revit family library added",b:"Rohan sir has added a family library to your study materials.",d:"22 Nov",r:1}];
const ACT=["Submitted Schedules for door and window","Scored 9/10 in Revit views quiz","Completed Revit lesson: Schedules and tags","Downloaded Revit families notes.pdf","Attended Revit lab on Monday"];
const INS=[["Rohan Desai","Revit instructor","Mon to Sat, 7 AM to 7 PM","rohan@roshani.net"],["Ujala Shah","AutoCAD instructor, Technical Director","Mon to Sat, 7 AM to 6 PM","ujala@roshani.net"],["Meera Joshi","Rhino and Grasshopper instructor","Mon to Sat, 8 AM to 8 PM","meera@roshani.net"]];
const DOUBTS=[{c:"Revit, Nav Nirman",q:"How do I make a parameter that changes door width and height together?",a:"Use a formula parameter in the family. I’ll demo it in Wednesday’s class.",by:"Rohan Desai"}];
const S={p:"home",cd:null,ct:"syl",af:"All",dt:tk(),mf:"All",nf:"All",photo:null};
const PG=[["home","⌂","Dashboard"],["courses","▦","My courses"],["analytics","↗","Performance"],["attendance","✓","Attendance"],["assign","✎","Assignments"],["projects","◈","Projects"],["timetable","◷","Timetable"],["exams","✦","Exams & results"],["fees","₹","Fees & payments"],["materials","❏","Study materials"],["news","!","Announcements"],["profile","☺","Profile"],["talk","✉","Communication"]];
let tT;const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(tT);tT=setTimeout(()=>t.classList.remove("on"),2800)};
const bar=p=>`<div class="bar"><i data-w="${p}"></i></div>`;
const ring=(v,l)=>`<div class="ringw"><svg viewBox="0 0 120 120" fill="none" stroke-width="12" stroke-linecap="round"><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg" cx="60" cy="60" r="52" data-v="${v}"/></svg><span class="v">${l||v+"%"}</span></div>`;
const chips=(list,key,cur)=>`<div class="chips" role="group">${list.map(x=>`<button class="chip" data-set="${key}:${x}" aria-pressed="${x===cur}">${x}</button>`).join("")}</div>`;
const sess=(a,live)=>a.map((s,i)=>`<div class="ses${live&&i===0?" now":""}"><time>${s[0]}</time><div><b>${s[1]}</b><small>${s[2]} · ${s[4]}</small></div><em class="tag ${s[3]==="Practical"?"k":""}">${s[3]}</em></div>`).join("");
const pend=()=>A.filter(a=>a.st==="pending").length;
const att=()=>{const x=nov.filter(d=>d[1]!=="O"),p=x.filter(d=>d[1]==="P").length;return[Math.round(p/x.length*100),p,x.filter(d=>d[1]==="A").length,x.filter(d=>d[1]==="L").length]};
const perf=()=>ME[ME.length-1];
const paid=()=>PAY.reduce((s,p)=>s+p[1],0);
const inr=n=>"₹"+n.toLocaleString("en-IN");
const dl=t=>`data-t="${t}"`;
function chart(){const W=600,H=230,x=i=>40+i*(520/(MON.length-1)),y=v=>200-(v-40)*(170/60);
 const pth=a=>a.map((v,i)=>(i?"L":"M")+x(i)+" "+y(v)).join(" ");
 return `<svg class="chart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Your score by month compared with batch average">${[40,60,80,100].map(v=>`<line x1="40" x2="560" y1="${y(v)}" y2="${y(v)}" stroke="#ffffff14"/><text x="8" y="${y(v)+4}">${v}</text>`).join("")}<path d="${pth(AV)}" fill="none" stroke="#8d91a3" stroke-width="3" stroke-dasharray="6 6"/><path d="${pth(ME)}" fill="none" stroke="#d7ff3a" stroke-width="5" stroke-linecap="round"/>${ME.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="5.5" fill="#d7ff3a"/><text x="${x(i)}" y="${y(v)-12}" text-anchor="middle" style="fill:#f4f5f8">${v}</text>`).join("")}${MON.map((m,i)=>`<text x="${x(i)}" y="222" text-anchor="middle">${m}</text>`).join("")}</svg><div class="leg"><span><i style="background:#d7ff3a"></i>You</span><span><i style="background:#8d91a3"></i>Batch average</span></div>`}
const stB=s=>({pending:["Pending","y"],submitted:["Submitted","b"],graded:["Graded","g"]}[s]);
const V={
home(){const a=att(),t=tk();return `<div class="bento in-v">
<div class="t lime hero c12"><div><h2 class="d">Hi, Aarav.</h2><p>You have ${pend()} pending assignments and ${SCH[t].length} classes on ${t}. Your next test is the Revit mid-module test on Monday.</p></div><button class="pill" data-go="assign">Open assignments</button><div class="orb"></div></div>
<div class="t blue c3 st"><span>Enrolled courses</span><div class="d"><span class="cn" data-n="${C.length}">0</span></div></div>
<div class="t cream c3 st"><span>Overall performance</span><div class="d"><span class="cn" data-n="${perf()}">0</span>%</div></div>
<div class="t dk c3 st"><span>Attendance</span><div class="d"><span class="cn" data-n="${a[0]}">0</span>%</div></div>
<div class="t dk c3 st"><span>Pending assignments</span><div class="d" style="color:var(--lime)"><span class="cn" data-n="${pend()}">0</span></div></div>
<div class="t dk c7"><h3>Your courses</h3>${C.map((c,i)=>`<button style="width:100%;text-align:left" data-course="${i}"><div class="row2"><span>${c.n}</span><small>${pr(c)}%</small></div>${bar(pr(c))}</button>`).join("")}</div>
<div class="t cream c5"><h3>Upcoming classes · ${t}</h3>${sess(SCH[t],1)}</div>
<div class="t dk c6"><h3>Recent announcements</h3>${NW.slice(0,3).map(n=>`<div class="item" style="background:var(--ink3)"><div class="hd"><h4>${n.t}</h4><em class="tag">${n.c}</em></div><small>${n.d}</small></div>`).join("")}<button class="pill l s" data-go="news">All announcements</button></div>
<div class="t cream c6"><h3>Recent activity</h3>${ACT.map(x=>`<div class="kv"><b style="text-align:left;font-weight:600">${x}</b></div>`).join("")}</div></div>`},
courses(){if(S.cd===null)return `<div class="in-v"><h2 class="pg">My courses</h2><div class="grid3">${C.map((c,i)=>`<div class="cc" style="background:${c.bg};color:${c.fg}"><div><h4>${c.n}</h4><div style="font-weight:600">${c.k}</div><small style="opacity:.75">${c.ins} · ${c.dur}</small></div><div><div class="bar" style="background:#00000026"><i data-w="${pr(c)}" style="background:${c.fg==="#fff"?"var(--lime)":"var(--ink)"}"></i></div><button class="pill" data-course="${i}" style="background:${c.fg==="#fff"?"var(--lime)":"var(--ink)"};color:${c.fg==="#fff"?"var(--ink)":"var(--lime)"}">Open course · ${pr(c)}%</button></div></div>`).join("")}</div></div>`;
 const c=C[S.cd],tabs={syl:"Syllabus",vid:"Video lectures",nts:"Notes and PDFs"};
 const body=S.ct==="syl"?c.m.map((m,i)=>`<button class="mod${c.done[i]?" on":""}" data-mod="${i}" aria-pressed="${c.done[i]}"><span class="ck${c.done[i]?" on":""}">${c.done[i]?"✓":""}</span><b>Module ${i+1}: ${m}</b></button>`).join(""):
 S.ct==="vid"?c.m.map((m,i)=>`<div class="mod"><span class="tag k">${25+i*3} min</span><b>${m}</b><button class="pill l s" data-t="Playing: ${m}">Play</button></div>`).join(""):
 c.m.map(m=>`<div class="mod"><span class="tag">PDF</span><b>${m} notes</b><button class="pill l s" ${dl("Download starts once files are connected")}>Download</button></div>`).join("");
 return `<div class="in-v"><button class="pill c s back" data-cd="x">← All courses</button><h2 class="pg">${c.n}</h2><div class="bento"><div class="t cream c4"><h3>Course details</h3><p style="margin:0 0 10px;line-height:1.45">${c.desc}</p><div class="kv"><span>Instructor</span><b>${c.ins}</b></div><div class="kv"><span>Duration</span><b>${c.dur}</b></div><div class="kv"><span>Progress</span><b>${pr(c)}%</b></div>${bar(pr(c))}</div><div class="t dk c8">${chips(Object.values(tabs),"ctl",tabs[S.ct])}${body}</div></div></div>`},
analytics(){const f=FEED;return `<div class="in-v"><h2 class="pg">Performance</h2><div class="bento">
<div class="t dk c8"><h3>Performance over time</h3>${chart()}</div>
<div class="t blue c4"><h3>Overall performance</h3>${ring(perf())}<p style="text-align:center;margin:14px 0 0;font-weight:600">${perf()-AV[5]} points above batch average</p></div>
<div class="t cream c6"><h3>Subject-wise performance</h3>${SUBJ.map(s=>`<div class="row2"><span>${s[0]}</span><small>${s[1]}%</small></div>${bar(s[1])}`).join("")}</div>
<div class="t dk c6"><h3>Assignment marks</h3>${A.filter(a=>a.st==="graded").map(a=>`<div class="ses k"><div><b>${a.t}</b><small>${C[a.c].n}</small></div><em class="tag g">${a.m}</em></div>`).join("")}</div>
<div class="t cream c6"><h3>Test and quiz scores</h3>${QZ.map(q=>`<div class="ses"><div><b>${q[0]}</b><small>${q[3]}</small></div><em class="tag k">${q[2]}</em></div>`).join("")}</div>
<div class="t dk c6"><h3>Instructor feedback</h3>${f.map(x=>`<div class="item" style="background:var(--ink3)"><small>${C[x[0]].n} · ${x[1]}</small><p style="color:var(--tx)">${x[2]}</p></div>`).join("")}</div>
<div class="t lime c12"><h3>Progress reports</h3><div style="display:flex;gap:10px;flex-wrap:wrap">${["October 2026","November 2026","Mid-term 2026"].map(r=>`<button class="pill s" ${dl("Report download starts once files are connected")}>${r} report</button>`).join("")}</div></div></div></div>`},
attendance(){const a=att(),x=nov.filter(d=>d[1]!=="O").slice().reverse().slice(0,8),nm={P:"Present",A:"Absent",L:"Leave"},cl={P:"g",A:"r",L:"y"};return `<div class="in-v"><h2 class="pg">Attendance</h2><div class="bento">
<div class="t blue c4"><h3>Overall attendance</h3>${ring(a[0])}</div>
<div class="t cream c8"><h3>Subject-wise attendance</h3>${ATT.sub.map(s=>`<div class="row2"><span>${s[0]}</span><small>${s[1]}%</small></div>${bar(s[1])}`).join("")}<div class="kv"><span>Monthly report · November</span><b>${a[1]} present · ${a[2]} absent · ${a[3]} leave</b></div><button class="pill s" style="margin-top:12px" ${dl("Report download starts once files are connected")}>Download monthly report</button></div>
<div class="t dk c7"><h3>Daily records · November 2026</h3><div class="cal">${DK.map(d=>`<span class="h">${d}</span>`).join("")}${nov.map(d=>`<span class="${d[1]}" title="${nm[d[1]]||"No class"}">${d[0]}</span>`).join("")}</div><div class="leg"><span><i style="background:#d7ff3a"></i>Present</span><span><i style="background:#ff5a3d"></i>Absent</span><span><i style="background:#ffd23a"></i>Leave</span></div></div>
<div class="t cream c5"><h3>Attendance history</h3>${x.map(d=>`<div class="ses"><time>${d[0]} Nov</time><div><b>${nm[d[1]]}</b></div><em class="tag ${cl[d[1]]}">${d[1]}</em></div>`).join("")}</div></div></div>`},
assign(){const f=S.af,l=A.map((a,i)=>[a,i]).filter(x=>f==="All"||x[0].st===f.toLowerCase());
 return `<div class="in-v"><h2 class="pg">Assignments</h2><p class="sub">${pend()} pending. Upload PDF, DOCX or ZIP files up to 25 MB.</p>${chips(["All","Pending","Submitted","Graded"],"af",f)}<div style="max-width:880px">${l.length?l.map(([a,i])=>{const b=stB(a.st);return `<div class="item cr"><div class="hd"><div><h4>${a.t}</h4><small>${C[a.c].n} · Due ${a.due}</small></div><em class="tag ${b[1]}">${b[0]}</em></div><p>${a.desc}</p>${a.st==="pending"?`<label class="pill s up">Upload file<input type="file" accept=".pdf,.docx,.zip" data-up="${i}"></label>`:""}${a.st==="submitted"?`<div class="fb">Submitted file: <b>${a.file}</b>. Waiting for instructor review.</div>`:""}${a.st==="graded"?`<div class="fb"><b>Marks: ${a.m}</b><br>${a.fb}</div>`:""}</div>`}).join(""):`<p style="color:var(--mute)">Nothing here yet.</p>`}</div></div>`},
projects(){const hist=P.filter(p=>p.st==="Completed"),tg={"Not started":"","In progress":"b","Completed":"g"};return `<div class="in-v"><h2 class="pg">Projects</h2><div class="grid3">${P.map((p,i)=>`<div class="item cr" style="padding:24px;margin:0"><div class="hd"><h4 style="font-size:20px">${p.t}</h4><em class="tag ${tg[p.st]}">${p.st}</em></div><small>${C[p.c].n}</small><p>${p.desc}</p><div class="row2" style="margin-top:14px"><span>Progress</span><small>${p.p}%</small></div>${bar(p.p)}${p.rev?`<div class="fb"><b>Instructor review</b><br>${p.rev}</div>`:""}${p.files.length?`<div class="fb"><b>Files</b><br>${p.files.join("<br>")}</div>`:""}${p.st!=="Completed"?`<label class="pill s up">Upload files or images<input type="file" accept=".pdf,.zip,image/*" multiple data-pf="${i}"></label>`:""}</div>`).join("")}</div><div class="t dk" style="margin-top:14px"><h3>Project history</h3>${hist.map(p=>`<div class="ses k"><div><b>${p.t}</b><small>${C[p.c].n}</small></div><em class="tag g">Completed</em></div>`).join("")}</div></div>`},
timetable(){const d=S.dt;return `<div class="in-v"><h2 class="pg">Timetable</h2>${chips(Object.keys(SCH),"dt",d)}<div class="bento"><div class="t cream c6"><h3>${d} schedule</h3>${sess(SCH[d],0)}</div><div class="t dk c6"><h3>Weekly timetable</h3>${Object.keys(SCH).map(k=>`<div class="kv"><span>${k}</span><b>${SCH[k].map(s=>s[0]+" "+s[1]).join("<br>")}</b></div>`).join("")}</div><div class="t lime c12"><h3>Practical sessions this week</h3>${Object.keys(SCH).flatMap(k=>SCH[k].filter(s=>s[3]==="Practical").map(s=>`<div class="ses"><time>${k}</time><div><b>${s[1]}</b><small>${s[0]} · ${s[4]} · ${s[2]}</small></div><em class="tag k">Practical</em></div>`)).join("")}</div></div></div>`},
exams(){const sc=(n,m,x)=>`<div class="ses k"><div><b>${n}</b></div>${m===null?`<em class="tag">Pending</em>`:`<em class="tag g">${m}/${x}</em>`}</div>`;return `<div class="in-v"><h2 class="pg">Exams and results</h2><div class="bento">
<div class="t lime c7"><h3>Upcoming tests and exam schedule</h3>${EX.map(e=>`<div class="ses"><time style="min-width:92px;font-size:17px">${e[2]}</time><div><b>${e[0]}</b><small>${e[3]} · ${e[4]} · ${e[5]}</small></div></div>`).join("")}</div>
<div class="t blue c5"><h3>Final result</h3><div class="ses"><div><b>AutoCAD 2D & 3D</b><small>Final examination</small></div><em class="tag g">88/100 · A</em></div><div class="ses"><div><b>Revit</b><small>Final exam after course ends</small></div><em class="tag">Pending</em></div><button class="pill l s" style="margin-top:8px" ${dl("Result report download starts once files are connected")}>Download result report</button></div>
<div class="t dk c6"><h3>Internal assessment marks</h3>${INT.map(r=>sc(r[0],r[1],r[2])).join("")}</div>
<div class="t dk c6"><h3>Practical examination marks</h3>${PRA.map(r=>sc(r[0],r[1],r[2])).join("")}</div></div></div>`},
fees(){const p=paid(),r=FEE-p;return `<div class="in-v"><h2 class="pg">Fees and payments</h2><div class="bento">
<div class="t blue c4"><h3>Fees paid</h3>${ring(Math.round(p/FEE*100))}</div>
<div class="t cream c8"><h3>Summary</h3><div class="kv"><span>Total course fees</span><b>${inr(FEE)}</b></div><div class="kv"><span>Paid amount</span><b>${inr(p)}</b></div><div class="kv"><span>Remaining balance</span><b>${inr(r)}</b></div><button class="pill s" style="margin-top:14px" data-t="Online payment will open once the payment gateway is connected">Pay ${inr(DUE[0][1])} now</button></div>
<div class="t dk c7"><h3>Payment history and receipts</h3>${PAY.map(x=>`<div class="ses k"><div><b>${inr(x[1])} · ${x[2]}</b><small>${x[0]} · ${x[3]}</small></div><button class="pill l s" ${dl("Receipt download starts once files are connected")}>Receipt</button></div>`).join("")}</div>
<div class="t lime c5"><h3>Upcoming payment dates</h3>${DUE.map(x=>`<div class="ses"><div><b>${x[0]}</b></div><em class="tag k">${inr(x[1])}</em></div>`).join("")}</div></div></div>`},
materials(){const f=S.mf,l=MT.filter(m=>f==="All"||m[0]===f);return `<div class="in-v"><h2 class="pg">Study materials</h2>${chips(["All","Lecture notes","PDF documents","Software tutorials","Practice exercises","Reference materials"],"mf",f)}<div style="max-width:880px">${l.map(m=>`<div class="item" style="display:flex;align-items:center;gap:14px;margin-bottom:8px"><em class="tag g">${m[0]}</em><div style="flex:1"><b>${m[1]}</b><br><small>${m[2]}</small></div><button class="pill l s" ${dl("Download starts once files are connected")}>Download</button></div>`).join("")}</div></div>`},
news(){const f=S.nf,l=NW.map((n,i)=>[n,i]).filter(x=>f==="All"||x[0].c===f),u=NW.filter(n=>!n.r).length;return `<div class="in-v"><h2 class="pg">Announcements</h2><p class="sub">${u} unread. Select an announcement to mark it as read.</p>${chips(["All","Institute","Class","Assignment","Exam","Schedule","Payment"],"nf",f)}<div style="max-width:880px">${l.map(([n,i])=>`<button class="item${n.r?"":" un"}" data-read="${i}"><div class="hd"><h4>${n.t}</h4><em class="tag">${n.c}</em></div><p style="color:var(--tx)">${n.b}</p><small>${n.d}</small></button>`).join("")}</div></div>`},
profile(){return `<div class="in-v"><h2 class="pg">Profile</h2><div class="bento">
<div class="t blue c4" style="text-align:center"><span class="av" style="width:130px;height:130px;font-size:48px;margin:6px auto 16px;background:var(--ink)">${S.photo?`<img src="${S.photo}" alt="Your profile photo">`:"AP"}</span><h3 style="font-size:22px;margin:0">Aarav Patel</h3><p style="margin:4px 0 16px">RT-26-0412</p><label class="pill l s up" style="margin:0">Change photo<input type="file" accept="image/*" id="ph"></label></div>
<div class="t cream c8"><h3>Personal and academic details</h3>${[["Full name","Aarav Patel"],["Student ID","RT-26-0412"],["Date of birth","14 Mar 2004"],["Phone","+91 98765 43210"],["Email","aarav.patel@example.com"],["Address","Alkapuri, Vadodara 390007"],["Enrolled courses",C.map(c=>c.n).join(", ")],["Batch","Morning batch, 2026"],["Joined","12 Jun 2026"]].map(r=>`<div class="kv"><span>${r[0]}</span><b>${r[1]}</b></div>`).join("")}</div>
<div class="t dk c12"><h3>Password management</h3><div class="gr2" style="max-width:760px"><div><label for="pw0">Current password</label><input class="in" id="pw0" type="password" autocomplete="current-password"></div><div></div><div><label for="pw1">New password (8+ characters)</label><input class="in" id="pw1" type="password" autocomplete="new-password"></div><div><label for="pw2">Confirm new password</label><input class="in" id="pw2" type="password" autocomplete="new-password"></div></div><div class="err" id="pwe" role="alert" style="color:#ff8a73"></div><button class="pill l" data-act="pw">Update password</button></div></div></div>`},
talk(){return `<div class="in-v"><h2 class="pg">Communication</h2><div class="bento">
<div class="t cream c6"><h3>Contact your instructors</h3>${INS.map(i=>`<div class="item" style="background:#fff;color:var(--ink)"><h4>${i[0]}</h4><small>${i[1]}<br>${i[2]}</small><div style="display:flex;gap:8px;margin-top:12px"><a class="pill s" href="mailto:${i[3]}">Email</a></div></div>`).join("")}</div>
<div class="t dk c6"><h3>Ask a doubt</h3><label for="dc">Course</label><select class="in" id="dc">${C.map(c=>`<option>${c.n}</option>`).join("")}</select><label for="dq">Your question</label><textarea class="in" id="dq" placeholder="Describe the problem and where you are stuck"></textarea><div class="err" id="de" role="alert" style="color:#ff8a73"></div><button class="pill l" data-act="doubt">Send doubt</button></div>
<div class="t dk c6"><h3>Your doubts and instructor feedback</h3>${DOUBTS.map(d=>`<div class="item" style="background:var(--ink3)"><small>${d.c}</small><h4>${d.q}</h4>${d.a?`<div class="fb"><b>${d.by}</b><br>${d.a}</div>`:`<em class="tag y" style="margin-top:10px;display:inline-block">Waiting for reply</em>`}</div>`).join("")}</div>
<div class="t lime c6"><h3>Student support and important contacts</h3><div class="kv"><span>Phone</span><b>93758 05150<br>94087 88205</b></div><div class="kv"><span>Email</span><b>roshani@roshani.net</b></div><div class="kv"><span>Visit</span><b>Technology Park-Roshani, Near Karelibaug Water Tank, Vadodara 390018</b></div><div class="kv"><span>Open</span><b>7 AM to 10 PM, Monday to Saturday</b></div></div></div></div>`}
};
function render(){
 const nav=PG.map(n=>`<button class="nv" data-go="${n[0]}" ${n[0]===S.p?'aria-current="page"':""}><b>${n[1]}</b>${n[2]}</button>`).join("");
 $("#nav").innerHTML=nav;$("#mnav").innerHTML=nav;
 $("#view").innerHTML=V[S.p]();
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  document.querySelectorAll("[data-w]").forEach(e=>e.style.width=e.dataset.w+"%");
  document.querySelectorAll(".fg").forEach(e=>e.style.strokeDashoffset=327*(1-e.dataset.v/100));
  document.querySelectorAll(".cn").forEach(e=>{const n=+e.dataset.n,t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/1200);e.textContent=Math.round(n*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f)})(t0)})}));
}
function go(p){S.p=p;S.cd=S.cd;$("#menu").hidden=true;try{history.replaceState(null,"","#"+p)}catch(e){}render();window.scrollTo(0,0)}
document.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;const d=b.dataset;
 if(d.go)go(d.go);
 else if(d.menu!==undefined)$("#menu").hidden=!$("#menu").hidden;
 else if(d.set){const[k,v]=d.set.split(":");if(k==="ctl")S.ct={"Syllabus":"syl","Video lectures":"vid","Notes and PDFs":"nts"}[v];else S[k]=v;render()}
 else if(d.course!==undefined){S.cd=+d.course;S.ct="syl";go("courses")}
 else if(d.cd){S.cd=null;render()}
 else if(d.mod!==undefined){const c=C[S.cd],i=+d.mod;c.done[i]=!c.done[i];render();if(c.done[i])toast("Lesson marked as complete")}
 else if(d.read!==undefined){NW[+d.read].r=1;render()}
 else if(d.t)toast(d.t);
 else if(d.act==="pw"){const a=$("#pw0").value,n=$("#pw1").value,c=$("#pw2").value,m=$("#pwe");
  if(!a||!n||!c)m.textContent="Fill in all three password fields.";else if(n.length<8)m.textContent="New password must be at least 8 characters.";else if(n!==c)m.textContent="New password and confirmation don’t match.";else{m.textContent="";["pw0","pw1","pw2"].forEach(x=>$("#"+x).value="");toast("Password updated")}}
 else if(d.act==="doubt"){const q=$("#dq").value.trim();if(q.length<10){$("#de").textContent="Describe your doubt in at least 10 characters.";return}DOUBTS.unshift({c:$("#dc").value,q,a:"",by:""});render();toast("Doubt sent. Your instructor will reply here.")}
});
document.addEventListener("change",e=>{const t=e.target,f=t.files&&t.files[0];if(!f)return;
 if(t.dataset.up!==undefined){if(!/\.(pdf|docx|zip)$/i.test(f.name)){toast("Only PDF, DOCX or ZIP files can be uploaded");t.value="";return}
  if(f.size>25*1048576){toast("File is larger than 25 MB");t.value="";return}
  const a=A[+t.dataset.up];a.st="submitted";a.file=f.name;render();toast("Assignment submitted")}
 else if(t.dataset.pf!==undefined){const p=P[+t.dataset.pf];[...t.files].forEach(x=>p.files.push(x.name));if(p.st==="Not started"){p.st="In progress";p.p=10}render();toast(t.files.length+" file(s) added to the project")}
 else if(t.id==="ph"){if(!f.type.startsWith("image/")){toast("Choose an image file");return}const r=new FileReader();r.onload=()=>{S.photo=r.result;$("#av").innerHTML=`<img src="${r.result}" alt="">`;render();toast("Profile photo updated")};r.readAsDataURL(f)}
});
$("#go").onclick=()=>{const i=$("#sid").value.trim(),p=$("#spw").value;if(!i||!p){$("#err").textContent="Enter your student ID and password.";return}if(i.toUpperCase()!=="RT-26-0412"||p!=="demo@123"){$("#err").textContent="Wrong ID or password. Tap “Use demo login” below.";return}
 $("#err").textContent="";$("#login").hidden=true;$("#app").hidden=false;$("#mi").textContent=i.toUpperCase();
 const h=location.hash.slice(1);S.p=PG.some(x=>x[0]===h)?h:"home";render()};
$("#demo").onclick=()=>{$("#sid").value="RT-26-0412";$("#spw").value="demo@123";$("#go").click()};
["sid","spw"].forEach(id=>$("#"+id).addEventListener("keydown",e=>{if(e.key==="Enter")$("#go").click()}));
$("#out").onclick=()=>{$("#app").hidden=true;$("#login").hidden=false;$("#spw").value=""};
addEventListener("hashchange",()=>{const h=location.hash.slice(1);if(!$("#app").hidden&&PG.some(x=>x[0]===h)&&h!==S.p){S.p=h;render()}});
if(!matchMedia("(prefers-reduced-motion:reduce)").matches)addEventListener("pointermove",e=>{const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;document.querySelectorAll(".lv .orb").forEach(o=>{const k=+o.dataset.k;o.style.transform=`translate(${x*k*2}px,${y*k*2}px)`})});
    })();
  }
  if (page === "faculty") {
    (function () {
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const DK=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],TODAY="Wed 2 Dec",CS=["Revit","AutoCAD","Rhino + GH"];
const tk=()=>{const k=DK[new Date().getDay()];return k==="Sun"?"Mon":k};
const fd=v=>v?new Date(v+"T00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"}):"";
const C=[
 {n:"Revit, Nav Nirman",dur:"6 months",room:"Lab 2",d:6,bg:"var(--lime)",fg:"var(--ink)",desc:"Architectural, structural and MEP modelling with documentation on sheets.",m:["Interface and project setup","Walls, floors and roofs","Doors, windows and stairs","Views and sheets","Schedules and tags","Families and parameters","Worksharing","Rendering and output"]},
 {n:"AutoCAD 2D & 3D",dur:"3 months",room:"Lab 1",d:6,bg:"var(--cream)",fg:"var(--ink)",desc:"2D drafting and 3D modelling to industry drawing standards.",m:["Drawing and editing tools","Layers and properties","Dimensions and annotation","Blocks and attributes","Layouts and plotting","3D solids and surfaces"]},
 {n:"Rhino + Grasshopper",dur:"4 months",room:"Lab 3",d:2,bg:"var(--blue)",fg:"#fff",desc:"Freeform modelling and algorithmic design for architecture and product.",m:["Rhino interface and curves","Surface modelling","Grasshopper basics","Lists and data trees","Attractor patterns","Fabrication output"]}];
C.forEach(c=>c.done=c.m.map((_,i)=>i<c.d));
const prog=c=>Math.round(C[c].done.filter(Boolean).length/C[c].m.length*100);
const ST=[["Aarav Patel",[0,1,2],92,81],["Diya Mehta",[0,1],96,88],["Kabir Shah",[0,2],74,58],["Isha Trivedi",[0,1],89,76],["Neel Joshi",[0],81,69],["Sana Khan",[0,2],94,85],["Yash Parmar",[1,2],68,54],["Meera Rao",[0,1,2],90,79],["Harsh Vyas",[1],87,72],["Pooja Desai",[2],93,83],["Rahul Nair",[0,2],77,61],["Tanvi Bhatt",[1],98,91]].map((s,i)=>({n:s[0],id:"RT-26-04"+(12+i),c:s[1],att:s[2],perf:s[3],ph:"+91 98"+(70000+i*1731)+" "+(10000+i*3917),em:s[0].toLowerCase().replace(" ",".")+"@example.com"}));
const hist=s=>[-14,-10,-7,-4,-2,0].map(x=>Math.max(35,Math.min(98,s.perf+x)));
const MON=["Jul","Aug","Sep","Oct","Nov","Dec"];
const inC=c=>ST.map((_,i)=>i).filter(i=>ST[i].c.includes(c));
const avg=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):0;
const SCH={Mon:[["7:00","AutoCAD revision",1,"Lecture","Lab 1"],["5:30","Revit lab",0,"Practical","Lab 2"]],Tue:[["8:00","Rhino surface modelling",2,"Lecture","Lab 1"],["6:00","Grasshopper basics",2,"Practical","Lab 3"]],Wed:[["7:30","Revit families",0,"Lecture","Lab 2"],["12:00","Doubt clearing",1,"Lecture","Room 4"],["6:30","Grasshopper data trees",2,"Practical","Lab 3"]],Thu:[["8:00","Revit sheets",0,"Practical","Lab 2"]],Fri:[["7:30","Rhino curves",2,"Lecture","Lab 1"],["5:00","Portfolio review",0,"Lecture","Room 4"]],Sat:[["10:00","Autodesk exam practice",0,"Practical","Lab 2"]]};
const ROOM={"Lab 1":"30 seats · AutoCAD, Rhino","Lab 2":"28 seats · Revit, Navisworks","Lab 3":"24 seats · Rhino, Grasshopper","Room 4":"40 seats · Projector, whiteboard"};
const AS=[{c:0,t:"Villa floor plan sheet",desc:"Model the villa from the sketch and issue an A1 floor plan sheet with tags and dimensions.",due:"Fri 4 Dec",ref:["villa-sketch.pdf"]},{c:2,t:"Attractor pattern facade",desc:"Create a facade pattern driven by two attractor points. Submit the .gh file and a PDF screenshot.",due:"Tue 8 Dec",ref:[]},{c:1,t:"Staircase section drawing",desc:"Draw a dimensioned section of a dog-leg staircase.",due:"Fri 20 Nov",ref:["stair-ref.zip"]}];
AS.forEach((a,ai)=>{a.subs={};inC(a.c).forEach((si,k)=>{const q=(k+ai)%3;a.subs[si]=q===0?{st:"submitted",f:ST[si].n.split(" ")[0].toLowerCase()+"-"+(ai+1)+".pdf"}:q===1?{st:"graded",f:"work.pdf",m:12+(si%8),fb:"Good work. Keep layers tidy."}:{st:"pending"}})});
const PJ=[{t:"Community library design",c:0,to:"All students",desc:"Two-storey library in Revit with structure and MEP coordination.",due:"Fri 18 Dec",p:60,st:"In progress",cm:["Add the structural grid before review."]},{t:"Parametric pavilion",c:2,to:"All students",desc:"Small pavilion with a Grasshopper-driven roof.",due:"Fri 8 Jan",p:100,st:"Submitted",cm:[]},{t:"Bungalow drawing set",c:1,to:"All students",desc:"Full 2D drawing set for a 3-bedroom bungalow.",due:"Fri 27 Nov",p:100,st:"Approved",cm:["Complete set, well organised."]}];
const CATS=["Notes (PDF)","Presentation","Software tutorial","Practical exercise","Reference document"];
const MT=[{c:0,cat:CATS[0],topic:"Families and parameters",f:"families-notes.pdf"},{c:0,cat:CATS[2],topic:"Sheets and views",f:"sheets-walkthrough.mp4"},{c:1,cat:CATS[3],topic:"Layouts and plotting",f:"layout-drills.zip"},{c:2,cat:CATS[1],topic:"Data trees",f:"data-trees.pptx"},{c:2,cat:CATS[4],topic:"Component reference",f:"gh-components.pdf"}];
const EX=[{t:"Revit mid-module test",c:0,type:"Test",date:"Mon 7 Dec",max:40,marks:null,pub:false},{t:"AutoCAD final practical",c:1,type:"Practical",date:"Sat 28 Nov",max:50,marks:null,pub:true},{t:"Grasshopper lists quiz",c:2,type:"Quiz",date:"Tue 24 Nov",max:10,marks:null,pub:false}];
EX[1].marks={};inC(1).forEach(i=>EX[1].marks[i]=Math.round(30+ST[i].perf*.2));EX[2].marks={};inC(2).forEach(i=>EX[2].marks[i]=Math.round(ST[i].perf/12));
const ATH=[];C.forEach((_,c)=>["Mon 30 Nov","Tue 1 Dec"].forEach((d,di)=>{const m={};inC(c).forEach(i=>m[i]=ST[i].att<80&&di===0?"A":(i%7===3&&di===1?"L":"P"));ATH.push({c,date:d,m,lock:true,req:false})}));
const AN=[{c:"Exam",t:"Revit mid-module test on Monday",b:"7 Dec, 7:30 AM, Lab 2. Modules 1 to 5.",d:"Today"},{c:"Schedule",t:"Saturday class moved to 11 AM",b:"Because of a faculty meeting.",d:"Yesterday"}];
const MSG=[];
const DB=[{s:0,c:0,q:"How do I make door width and height change together?",a:""},{s:2,c:2,q:"My data tree has extra empty branches. How do I clean it?",a:""}];
const FAC=[["Ujala Shah","Technical Director","ujala@roshani.net","94087 88205"],["Meera Joshi","Rhino and Grasshopper","meera@roshani.net","93758 05150"],["Nachiket D. Shah","CEO","roshani@roshani.net","93758 05150"]];
const S={p:"home",cd:null,ct:"Syllabus",sf:"All",sd:null,ac:0,am:{},ae:null,ao:null,dt:tk(),te:null,mf:"All",xe:null,xr:null,ai:0,mt:"all",photo:null};
const PG=[["home","⌂","Dashboard"],["courses","▦","My courses"],["students","☺","Students"],["attendance","✓","Attendance"],["assign","✎","Assignments"],["projects","◈","Projects"],["materials","❏","Study materials"],["timetable","◷","Timetable"],["exams","✦","Exams and results"],["analytics","↗","Performance"],["talk","✉","Communication"],["profile","⚙","Profile"]];
let tT;const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(tT);tT=setTimeout(()=>t.classList.remove("on"),2800)};
const bar=p=>`<div class="bar"><i data-w="${p}"></i></div>`;
const ring=v=>`<div class="ringw"><svg viewBox="0 0 120 120" fill="none" stroke-width="12" stroke-linecap="round"><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg" cx="60" cy="60" r="52" data-v="${v}"/></svg><span class="v">${v}%</span></div>`;
const chips=(l,k,cur)=>`<div class="chips">${l.map(x=>`<button class="chip" data-set="${k}:${x}" aria-pressed="${x===cur}">${x}</button>`).join("")}</div>`;
const copts=(sel)=>C.map((c,i)=>`<option value="${i}"${i==sel?" selected":""}>${c.n}</option>`).join("");
const pendEval=()=>AS.reduce((n,a)=>n+Object.values(a.subs).filter(x=>x.st==="submitted").length,0);
const attAvg=c=>avg(inC(c).map(i=>ST[i].att));
const cnt=m=>{const v=Object.values(m);return[v.filter(x=>x==="P").length,v.filter(x=>x==="A").length,v.filter(x=>x==="L").length]};
function chart(a,b){const W=600,H=230,x=i=>40+i*(520/5),y=v=>200-(v-40)*(170/60),p=s=>s.map((v,i)=>(i?"L":"M")+x(i)+" "+y(v)).join(" ");
 return `<svg class="chart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Score by month">${[40,60,80,100].map(v=>`<line x1="40" x2="560" y1="${y(v)}" y2="${y(v)}" stroke="#ffffff14"/><text x="8" y="${y(v)+4}">${v}</text>`).join("")}<path d="${p(b)}" fill="none" stroke="#8d91a3" stroke-width="3" stroke-dasharray="6 6"/><path d="${p(a)}" fill="none" stroke="#d7ff3a" stroke-width="5" stroke-linecap="round"/>${a.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="5.5" fill="#d7ff3a"/><text x="${x(i)}" y="${y(v)-12}" text-anchor="middle" style="fill:#f4f5f8">${v}</text>`).join("")}${MON.map((m,i)=>`<text x="${x(i)}" y="222" text-anchor="middle">${m}</text>`).join("")}</svg><div class="leg"><span><i style="background:#d7ff3a"></i>Student</span><span><i style="background:#8d91a3"></i>Class average</span></div>`}
const sess=(day,live,edit)=>SCH[day].map((s,i)=>`<div class="ses${live&&i===0?" now":""}"><time>${s[0]}</time><div><b>${s[1]}</b><small>${CS[s[2]]} · ${s[4]} · ${ROOM[s[4]]}</small></div><em class="tag ${s[3]==="Practical"?"k":""}">${s[3]}</em>${edit?(S.te===day+":"+i?`<input class="in" style="width:110px;min-height:42px;margin:0;background:#fff;color:var(--ink)" id="tt" value="${s[0]}" aria-label="New time"><button class="pill s" data-ts="1">Save</button>`:`<button class="pill s" data-te="${day}:${i}">Change time</button>`):""}</div>`).join("");
const V={
home(){const t=tk(),pe=pendEval(),un=!ATH.some(r=>r.date===TODAY);return `<div class="bento in-v">
<div class="t lime hero c12"><div><h2 class="d">Hi, Rohan.</h2><p>${SCH[t].length} classes on ${t} and ${pe} submissions waiting for your marks.${un?" Attendance isn’t marked yet today.":""}</p></div><button class="pill" data-go="attendance">Mark attendance</button><div class="orb"></div></div>
<div class="t blue c3 st"><span>Assigned students</span><div class="d"><span class="cn" data-n="${ST.length}">0</span></div></div>
<div class="t cream c3 st"><span>Assigned courses</span><div class="d"><span class="cn" data-n="${C.length}">0</span></div></div>
<div class="t dk c3 st"><span>Today’s classes</span><div class="d"><span class="cn" data-n="${SCH[t].length}">0</span></div></div>
<div class="t dk c3 st"><span>To evaluate</span><div class="d" style="color:var(--lime)"><span class="cn" data-n="${pe}">0</span></div></div>
<div class="t cream c6"><h3>Upcoming lectures · ${t}</h3>${sess(t,1)}</div>
<div class="t dk c6"><h3>Attendance overview</h3>${C.map((c,i)=>`<div class="row2"><span>${c.n}</span><small>${attAvg(i)}%</small></div>${bar(attAvg(i))}`).join("")}</div>
<div class="t dk c6"><h3>Recent announcements</h3>${AN.slice(0,3).map(n=>`<div class="item k"><div class="hd"><h4>${esc(n.t)}</h4><em class="tag">${n.c}</em></div><small>${n.d}</small></div>`).join("")}<button class="pill l s" data-go="talk">Post announcement</button></div>
<div class="t cream c6"><h3>Course progress</h3>${C.map((c,i)=>`<div class="row2"><span>${c.n}</span><small>${prog(i)}%</small></div>${bar(prog(i))}`).join("")}</div></div>`},
courses(){if(S.cd===null)return `<div class="in-v"><h2 class="pg">My courses</h2><div class="grid3">${C.map((c,i)=>`<div class="cc" style="background:${c.bg};color:${c.fg}"><div><h4>${c.n}</h4><div style="font-weight:600">${c.dur} · ${c.room}</div><small style="opacity:.75">${inC(i).length} students enrolled</small></div><div><div class="bar" style="background:#00000026"><i data-w="${prog(i)}" style="background:${c.fg==="#fff"?"var(--lime)":"var(--ink)"}"></i></div><button class="pill" data-course="${i}" style="background:${c.fg==="#fff"?"var(--lime)":"var(--ink)"};color:${c.fg==="#fff"?"var(--ink)":"var(--lime)"}">Open · ${prog(i)}% taught</button></div></div>`).join("")}</div></div>`;
 const i=S.cd,c=C[i],tb=["Syllabus","Enrolled students","Materials"];
 const body=S.ct==="Syllabus"?c.m.map((m,k)=>`<button class="mod${c.done[k]?" on":""}" data-mod="${k}" aria-pressed="${c.done[k]}"><span class="ck${c.done[k]?" on":""}">${c.done[k]?"✓":""}</span><b>Module ${k+1}: ${m}</b></button>`).join("")+`<p class="sub" style="margin:10px 0 0">Tick a module once you have taught it. Progress updates for you and your students.</p>`:
 S.ct==="Enrolled students"?inC(i).map(s=>`<button class="mod" data-stu="${s}"><b>${ST[s].n}</b><em class="tag">${ST[s].att}% attendance</em><em class="tag g">${ST[s].perf}% score</em></button>`).join(""):
 (MT.filter(m=>m.c===i).map(m=>`<div class="mod"><em class="tag">${m.cat}</em><b>${esc(m.topic)}<br><small style="color:var(--mute)">${esc(m.f)}</small></b></div>`).join("")||`<p style="color:var(--mute)">No material yet.</p>`)+`<button class="pill l s" data-go="materials">Upload material</button>`;
 return `<div class="in-v"><button class="pill c s back" data-cd="x">← All courses</button><h2 class="pg">${c.n}</h2><div class="bento"><div class="t cream c4"><h3>Course details</h3><p style="margin:0 0 10px;line-height:1.45">${c.desc}</p><div class="kv"><span>Duration</span><b>${c.dur}</b></div><div class="kv"><span>Classroom</span><b>${c.room}</b></div><div class="kv"><span>Enrolled</span><b>${inC(i).length} students</b></div><div class="kv"><span>Progress</span><b>${prog(i)}%</b></div>${bar(prog(i))}</div><div class="t dk c8">${chips(tb,"ct",S.ct)}${body}</div></div></div>`},
students(){if(S.sd!==null){const s=ST[S.sd],h=hist(s),cl=MON.map((_,k)=>avg(ST.map(x=>hist(x)[k])));return `<div class="in-v"><button class="pill c s back" data-sd="x">← All students</button><h2 class="pg">${s.n}</h2><div class="bento">
<div class="t cream c4"><h3>Profile and contact</h3><div class="kv"><span>Student ID</span><b>${s.id}</b></div><div class="kv"><span>Phone</span><b><a href="tel:${s.ph.replace(/ /g,"")}">${s.ph}</a></b></div><div class="kv"><span>Email</span><b><a href="mailto:${s.em}">${s.em}</a></b></div><div class="kv"><span>Courses</span><b>${s.c.map(x=>CS[x]).join(", ")}</b></div><button class="pill s" style="margin-top:12px" data-msgto="${S.sd}">Message student</button></div>
<div class="t blue c4"><h3>Performance</h3>${ring(s.perf)}</div><div class="t dk c4"><h3>Attendance</h3>${ring(s.att)}</div>
<div class="t dk c7"><h3>Progress history</h3>${chart(h,cl)}</div>
<div class="t cream c5"><h3>Attendance records</h3>${ATH.filter(r=>r.m[S.sd]).map(r=>`<div class="ses"><time style="min-width:90px;font-size:16px">${r.date}</time><div><b>${CS[r.c]}</b></div><em class="tag ${{P:"g",A:"r",L:"y"}[r.m[S.sd]]}">${{P:"Present",A:"Absent",L:"Leave"}[r.m[S.sd]]}</em></div>`).join("")}</div></div></div>`}
 const f=S.sf,l=ST.map((s,i)=>i).filter(i=>f==="All"||ST[i].c.includes(CS.indexOf(f)));
 return `<div class="in-v"><h2 class="pg">Students</h2>${chips(["All",...CS],"sf",f)}<div style="max-width:900px">${l.map(i=>`<button class="item" data-stu="${i}" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap"><div style="flex:1;min-width:160px"><b>${ST[i].n}</b><br><small>${ST[i].id} · ${ST[i].c.map(x=>CS[x]).join(", ")}</small></div>${ST[i].perf<65||ST[i].att<80?`<em class="tag r">Needs support</em>`:""}<em class="tag">${ST[i].att}% attendance</em><em class="tag g">${ST[i].perf}% score</em></button>`).join("")}</div></div>`},
attendance(){const c=S.ac,ids=inC(c),ed=S.ae!==null,m=S.am,[p,a,l]=cnt(m),done=ATH.some(r=>r.c===c&&r.date===TODAY)&&!ed;
 const recs=ATH.map((r,i)=>[r,i]).filter(x=>x[0].c===c).reverse(),tot=cnt(Object.assign({},...[]));
 const agg=[0,0,0];ATH.filter(r=>r.c===c).forEach(r=>{const k=cnt(r.m);agg[0]+=k[0];agg[1]+=k[1];agg[2]+=k[2]});const T=agg[0]+agg[1]+agg[2]||1;
 return `<div class="in-v"><h2 class="pg">Attendance</h2>${chips(CS,"ac",CS[c])}<div class="bento">
<div class="t dk c7"><h3>${ed?"Editing "+ATH[S.ae].date:"Mark attendance · "+TODAY+" 2026"}</h3>${done?`<p class="sub" style="margin:0">Today’s attendance for ${CS[c]} is already saved. See history to request an edit.</p>`:ids.map(i=>`<div class="ses k"><div><b>${ST[i].n}</b></div><div class="tg" role="group" aria-label="${ST[i].n}">${["P","A","L"].map(x=>`<button class="${x}" data-m="${i}:${x}" aria-pressed="${m[i]===x}" aria-label="${{P:"Present",A:"Absent",L:"Leave"}[x]}">${x}</button>`).join("")}</div></div>`).join("")+`<div class="bar2"><span>${p} present · ${a} absent · ${l} leave · ${ids.length-p-a-l} unmarked</span><span><button class="pill s" style="background:transparent;color:var(--ink)" data-all>All present</button><button class="pill s" data-save>${ed?"Save changes":"Save attendance"}</button></span></div>`}</div>
<div class="t cream c5"><h3>Monthly report · ${CS[c]}</h3><div class="kv"><span>Attendance rate</span><b>${Math.round(agg[0]/T*100)}%</b></div><div class="kv"><span>Present</span><b>${agg[0]}</b></div><div class="kv"><span>Absent</span><b>${agg[1]}</b></div><div class="kv"><span>Leave</span><b>${agg[2]}</b></div><button class="pill s" style="margin-top:12px" data-t="Report download starts once files are connected">Download report</button></div>
<div class="t dk c12"><h3>Attendance history · ${CS[c]}</h3>${recs.map(([r,i])=>{const k=cnt(r.m);return `<div class="ses k"><time style="min-width:100px;font-size:17px">${r.date}</time><div><b>${k[0]} present · ${k[1]} absent · ${k[2]} leave</b><small>${r.lock?(r.req?"Edit permission requested":"Locked"):"Unlocked by admin"}</small></div>${r.lock?(r.req?`<em class="tag y">Waiting for admin</em>`:`<button class="pill s" data-rq="${i}">Request edit</button>`):`<button class="pill l s" data-ed="${i}">Edit record</button>`}</div>`}).join("")}</div></div></div>`},
assign(){const ao=S.ao;return `<div class="in-v"><h2 class="pg">Assignments</h2><div class="bento">
<div class="t cream c5"><h3>Create assignment</h3><label for="na-c">Course</label><select class="in" id="na-c">${copts()}</select><label for="na-t">Title</label><input class="in" id="na-t"><label for="na-desc">Description</label><textarea class="in" id="na-desc"></textarea><label for="na-d">Submission deadline</label><input class="in" id="na-d" type="date"><label for="na-f">Reference file (optional)</label><input class="in" id="na-f" type="file"><div class="err" id="nae" role="alert"></div><button class="pill" data-act="newA">Create and notify students</button></div>
<div class="t dk c7"><h3>Student submissions · ${pendEval()} to evaluate</h3>${AS.map((a,i)=>{const v=Object.values(a.subs),n=x=>v.filter(y=>y.st===x).length;return `<div class="item k"><div class="hd"><div><h4>${esc(a.t)}</h4><small>${CS[a.c]} · Due ${a.due}</small></div><button class="pill l s" data-ao="${i}">${ao===i?"Close":"Open"}</button></div><p>${esc(a.desc)}</p><small>${a.ref.length?"Reference: "+a.ref.map(esc).join(", ")+" · ":""}${n("submitted")} to evaluate · ${n("graded")} graded · ${n("pending")} not submitted</small>${ao===i?Object.keys(a.subs).map(si=>{const s=a.subs[si];return `<div class="ses" style="margin-top:8px"><div><b>${ST[si].n}</b><small>${s.st==="pending"?"Not submitted yet":esc(s.f)}</small></div>${s.st==="pending"?`<em class="tag y">Pending</em>`:`<input class="in mk" id="mk_${i}_${si}" type="number" min="0" max="20" placeholder="/20" value="${s.m??""}" aria-label="Marks for ${ST[si].n}"><input class="in" style="flex:2;min-width:160px;margin:0;min-height:42px" id="fb_${i}_${si}" placeholder="Feedback" value="${esc(s.fb||"")}" aria-label="Feedback"><button class="pill s" data-ev="${i}:${si}">${s.st==="graded"?"Update":"Save marks"}</button>`}</div>`}).join(""):""}</div>`}).join("")}</div></div></div>`},
projects(){return `<div class="in-v"><h2 class="pg">Projects</h2><div class="bento">
<div class="t cream c5"><h3>Create and assign project</h3><label for="pj-t">Title</label><input class="in" id="pj-t"><label for="pj-c">Course</label><select class="in" id="pj-c">${copts()}</select><label for="pj-to">Assign to</label><select class="in" id="pj-to"><option>All students in course</option>${ST.map(s=>`<option>${s.n}</option>`).join("")}</select><label for="pj-d">Deadline</label><input class="in" id="pj-d" type="date"><label for="pj-desc">Description</label><textarea class="in" id="pj-desc"></textarea><div class="err" id="pje" role="alert"></div><button class="pill" data-act="newP">Create project</button></div>
<div class="t dk c7"><h3>Track, review and approve</h3>${PJ.map((p,i)=>`<div class="item k"><div class="hd"><div><h4>${esc(p.t)}</h4><small>${CS[p.c]} · ${esc(p.to)} · Due ${p.due}</small></div><em class="tag ${{"Approved":"g","Submitted":"b","In progress":"y","Changes requested":"r"}[p.st]||""}">${p.st}</em></div><p>${esc(p.desc)}</p><div class="row2" style="margin-top:12px"><span>Progress</span><small>${p.p}%</small></div>${p.st==="Approved"?bar(p.p):`<input type="range" min="0" max="100" step="5" value="${p.p}" data-pp="${i}" aria-label="Progress of ${esc(p.t)}">`}${p.cm.map(x=>`<div class="fb">${esc(x)}</div>`).join("")}${p.st==="Submitted"||p.st==="Changes requested"?`<textarea class="in" id="pc_${i}" placeholder="Comments and feedback" style="margin-top:12px;min-height:70px"></textarea><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="pill l s" data-pa="${i}:ok">Approve project</button><button class="pill s" style="background:var(--ink)" data-pa="${i}:chg">Request changes</button></div>`:""}</div>`).join("")}</div></div></div>`},
materials(){const f=S.mf,L=MT.map((m,i)=>[m,i]).filter(x=>f==="All"||CS[x[0].c]===f);return `<div class="in-v"><h2 class="pg">Study materials</h2><div class="bento">
<div class="t cream c5"><h3>Upload material</h3><label for="nm-c">Course</label><select class="in" id="nm-c">${copts()}</select><label for="nm-k">Type</label><select class="in" id="nm-k">${CATS.map(x=>`<option>${x}</option>`).join("")}</select><label for="nm-t">Topic</label><input class="in" id="nm-t" placeholder="e.g. Families and parameters"><label for="nm-f">File</label><input class="in" id="nm-f" type="file"><div class="err" id="nme" role="alert"></div><button class="pill" data-act="newM">Upload and share</button></div>
<div class="t dk c7"><h3>Organised by course and type</h3>${chips(["All",...CS],"mf",f)}${C.map((c,ci)=>{const g=L.filter(x=>x[0].c===ci);return g.length?`<h4 style="margin:14px 0 8px">${c.n}</h4>`+CATS.map(k=>{const q=g.filter(x=>x[0].cat===k);return q.length?q.map(([m,i])=>`<div class="ses k"><em class="tag g">${k}</em><div><b>${esc(m.topic)}</b><small>${esc(m.f)}</small></div><button class="pill s" data-del="${i}">Remove</button></div>`).join(""):""}).join(""):""}).join("")}</div></div></div>`},
timetable(){const d=S.dt;return `<div class="in-v"><h2 class="pg">Timetable and classes</h2><div class="chips">${Object.keys(SCH).map(x=>`<button class="chip" data-set="dt:${x}" aria-pressed="${x===d}">${x}</button>`).join("")}</div><div class="bento"><div class="t cream c7"><h3>${d} classes</h3>${sess(d,0,1)}</div><div class="t dk c5"><h3>Classroom details</h3>${Object.keys(ROOM).map(r=>`<div class="kv"><span>${r}</span><b>${ROOM[r]}</b></div>`).join("")}</div><div class="t lime c12"><h3>Weekly teaching timetable</h3>${Object.keys(SCH).map(k=>`<div class="kv" style="border-color:#00000020"><span style="color:#333">${k}</span><b>${SCH[k].map(s=>s[0]+" "+s[1]+" ("+s[3]+")").join("<br>")}</b></div>`).join("")}</div></div></div>`},
exams(){const xe=S.xe,xr=S.xr;return `<div class="in-v"><h2 class="pg">Exams and results</h2><div class="bento">
<div class="t cream c5"><h3>Create test, quiz or practical</h3><label for="x-t">Title</label><input class="in" id="x-t"><label for="x-c">Course</label><select class="in" id="x-c">${copts()}</select><label for="x-k">Type</label><select class="in" id="x-k"><option>Test</option><option>Quiz</option><option>Practical</option></select><label for="x-d">Date</label><input class="in" id="x-d" type="date"><label for="x-m">Maximum marks</label><input class="in" id="x-m" type="number" min="1" value="40"><div class="err" id="xe" role="alert"></div><button class="pill" data-act="newX">Schedule exam</button></div>
<div class="t dk c7"><h3>Schedule, marks and results</h3>${EX.map((x,i)=>{const ids=inC(x.c),mk=x.marks,vals=mk?Object.values(mk):[];return `<div class="item k"><div class="hd"><div><h4>${esc(x.t)}</h4><small>${x.type} · ${CS[x.c]} · ${x.date} · ${x.max} marks</small></div><em class="tag ${x.pub?"g":mk?"y":""}">${x.pub?"Published":mk?"Marks entered":"Scheduled"}</em></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="pill l s" data-xe="${i}">${xe===i?"Close":x.type==="Practical"?"Evaluate practical":"Enter marks"}</button>${mk&&!x.pub?`<button class="pill s" style="background:var(--ink)" data-xp="${i}">Publish results</button>`:""}${mk?`<button class="pill s" style="background:var(--ink)" data-xr="${i}">Performance report</button>`:""}</div>${xe===i?ids.map(s=>`<div class="ses" style="margin-top:8px"><div><b>${ST[s].n}</b></div><input class="in mk" id="xm_${s}" type="number" min="0" max="${x.max}" value="${mk&&mk[s]!=null?mk[s]:""}" aria-label="Marks for ${ST[s].n}"></div>`).join("")+`<div class="err" id="xme" role="alert"></div><button class="pill l s" style="margin-top:10px" data-xs="${i}">Save marks</button>`:""}${xr===i&&vals.length?`<div class="fb"><b>Report</b><br>Average ${(vals.reduce((a,b)=>a+b,0)/vals.length).toFixed(1)}/${x.max} · Highest ${Math.max(...vals)} · Lowest ${Math.min(...vals)} · Pass rate ${Math.round(vals.filter(v=>v>=x.max*.4).length/vals.length*100)}%<br><button class="pill l s" style="margin-top:10px" data-t="Report download starts once files are connected">Download report</button></div>`:""}</div>`}).join("")}</div></div></div>`},
analytics(){const s=ST[S.ai],h=hist(s),cl=MON.map((_,k)=>avg(ST.map(x=>hist(x)[k]))),need=ST.map((x,i)=>[x,i]).filter(([x])=>x.perf<65||x.att<80);
 return `<div class="in-v"><h2 class="pg">Performance analytics</h2><div class="bento">
<div class="t dk c8"><h3>Individual student performance</h3><label for="as">Student</label><select class="in" id="as">${ST.map((x,i)=>`<option value="${i}"${i===S.ai?" selected":""}>${x.n}</option>`).join("")}</select>${chart(h,cl)}</div>
<div class="t blue c4"><h3>${s.n}</h3>${ring(s.perf)}<p style="text-align:center;font-weight:600;margin:12px 0 0">Attendance ${s.att}%</p></div>
<div class="t cream c6"><h3>Course-wise performance</h3>${C.map((c,i)=>{const v=avg(inC(i).map(x=>ST[x].perf));return `<div class="row2"><span>${c.n}</span><small>${v}% average</small></div>${bar(v)}`}).join("")}</div>
<div class="t dk c6"><h3>Assignment completion rate</h3>${AS.map(a=>{const v=Object.values(a.subs),r=Math.round(v.filter(x=>x.st!=="pending").length/v.length*100);return `<div class="row2"><span>${esc(a.t)}</span><small>${r}%</small></div>${bar(r)}`}).join("")}</div>
<div class="t cream c6"><h3>Average test scores</h3>${EX.filter(x=>x.marks).map(x=>{const v=Object.values(x.marks);return `<div class="ses"><div><b>${esc(x.t)}</b><small>${CS[x.c]}</small></div><em class="tag k">${(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1)}/${x.max}</em></div>`}).join("")||"<p>No marks entered yet.</p>"}</div>
<div class="t dk c6"><h3>Attendance analysis</h3>${C.map((c,i)=>`<div class="row2"><span>${c.n}</span><small>${attAvg(i)}%</small></div>${bar(attAvg(i))}`).join("")}</div>
<div class="t lime c12"><h3>Students who need additional support</h3>${need.map(([x,i])=>`<div class="ses"><div><b>${x.n}</b><small>${[x.perf<65?"Score "+x.perf+"%":"",x.att<80?"Attendance "+x.att+"%":""].filter(Boolean).join(" · ")}</small></div><button class="pill s" data-msgto="${i}">Message</button></div>`).join("")}</div></div></div>`},
talk(){const mt=S.mt;return `<div class="in-v"><h2 class="pg">Communication</h2><div class="bento">
<div class="t cream c6"><h3>Send message to students</h3><label for="mg-t">To</label><select class="in" id="mg-t"><option value="all">All my students</option>${C.map((c,i)=>`<option value="c${i}">${c.n} students</option>`).join("")}${ST.map((x,i)=>`<option value="s${i}"${mt==="s"+i?" selected":""}>${x.n}</option>`).join("")}</select><label for="mg-b">Message</label><textarea class="in" id="mg-b"></textarea><div class="err" id="mge" role="alert"></div><button class="pill" data-act="msg">Send message</button>${MSG.map(m=>`<div class="fb"><b>To ${esc(m.to)}</b> · ${m.w}<br>${esc(m.t)}</div>`).join("")}</div>
<div class="t dk c6"><h3>Post class announcement</h3><label for="an-c">Category</label><select class="in" id="an-c"><option>Class</option><option>Exam</option><option>Schedule</option><option>Assignment</option></select><label for="an-t">Title</label><input class="in" id="an-t"><label for="an-b">Details</label><textarea class="in" id="an-b" style="min-height:80px"></textarea><div class="err" id="ane" role="alert"></div><button class="pill l" data-act="ann">Post announcement</button></div>
<div class="t dk c6"><h3>Assignment reminders</h3>${AS.map((a,i)=>{const n=Object.values(a.subs).filter(x=>x.st==="pending").length;return n?`<div class="ses k"><div><b>${esc(a.t)}</b><small>${n} not submitted · Due ${a.due}</small></div><button class="pill l s" data-rem="${i}">Send reminder</button></div>`:""}).join("")}<h3 style="margin-top:18px">Posted announcements</h3>${AN.map(n=>`<div class="item k"><div class="hd"><h4>${esc(n.t)}</h4><em class="tag">${n.c}</em></div><p>${esc(n.b)}</p></div>`).join("")}</div>
<div class="t cream c6"><h3>Student doubts</h3>${DB.map((d,i)=>`<div class="item" style="background:#fff;color:var(--ink)"><small>${ST[d.s].n} · ${CS[d.c]}</small><h4>${esc(d.q)}</h4>${d.a?`<div class="fb"><b>Your reply</b><br>${esc(d.a)}</div>`:`<textarea class="in" id="dr_${i}" placeholder="Write your reply" style="margin-top:10px;min-height:70px"></textarea><button class="pill s" data-reply="${i}">Send reply</button>`}</div>`).join("")}</div>
<div class="t lime c12"><h3>Contact other faculty</h3><div class="grid3" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))">${FAC.map(f=>`<div class="ses" style="display:block"><b>${f[0]}</b><small>${f[1]}</small><div style="display:flex;gap:8px;margin-top:10px"><a class="pill s" href="mailto:${f[2]}">Email</a><a class="pill s" href="tel:${f[3].replace(/ /g,"")}">Call</a></div></div>`).join("")}</div></div></div></div>`},
profile(){return `<div class="in-v"><h2 class="pg">Faculty profile</h2><div class="bento">
<div class="t blue c4" style="text-align:center"><span class="av" style="width:130px;height:130px;font-size:48px;margin:6px auto 16px;background:var(--ink);color:var(--lime)">${S.photo?`<img src="${S.photo}" alt="Your profile photo">`:"RD"}</span><h3 style="font-size:22px;margin:0">Rohan Desai</h3><p style="margin:4px 0 16px">FC-014 · Senior Trainer</p><label class="pill l s up" style="margin:0">Change photo<input type="file" accept="image/*" id="ph"></label></div>
<div class="t cream c8"><h3>Details</h3>${[["Full name","Rohan Desai"],["Phone","+91 98250 11223"],["Email","rohan@roshani.net"],["Qualification","B.E. Civil, M.Arch (Computational Design), Autodesk Certified Professional: Revit"],["Specialization","BIM and parametric design"],["Teaching experience","11 years"],["Assigned subjects","Revit, AutoCAD 2D & 3D, Rhino + Grasshopper"],["Joined Roshani","June 2015"]].map(r=>`<div class="kv"><span>${r[0]}</span><b>${r[1]}</b></div>`).join("")}</div>
<div class="t dk c12"><h3>Change password</h3><div class="gr2" style="max-width:760px"><div class="w" style="max-width:370px"><label for="pw0">Current password</label><input class="in" id="pw0" type="password" autocomplete="current-password"></div><div><label for="pw1">New password (8+ characters)</label><input class="in" id="pw1" type="password" autocomplete="new-password"></div><div><label for="pw2">Confirm new password</label><input class="in" id="pw2" type="password" autocomplete="new-password"></div></div><div class="err" id="pwe" role="alert"></div><button class="pill l" data-act="pw">Update password</button></div></div></div>`}
};
function render(){
 const nav=PG.map(n=>`<button class="nv" data-go="${n[0]}" ${n[0]===S.p?'aria-current="page"':""}><b>${n[1]}</b>${n[2]}</button>`).join("");
 $("#nav").innerHTML=nav;$("#mnav").innerHTML=nav;$("#view").innerHTML=V[S.p]();
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  document.querySelectorAll("[data-w]").forEach(e=>e.style.width=e.dataset.w+"%");
  document.querySelectorAll(".fg").forEach(e=>e.style.strokeDashoffset=327*(1-e.dataset.v/100));
  document.querySelectorAll(".cn").forEach(e=>{const n=+e.dataset.n,t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/1100);e.textContent=Math.round(n*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f)})(t0)})}));
}
function go(p){S.p=p;$("#menu").hidden=true;try{history.replaceState(null,"","#"+p)}catch(e){}render();window.scrollTo(0,0)}
const val=id=>($("#"+id).value||"").trim();
document.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;const d=b.dataset;
 if(d.go)go(d.go);
 else if(d.menu!==undefined)$("#menu").hidden=!$("#menu").hidden;
 else if(d.set){const k=d.set.split(":")[0],v=d.set.slice(k.length+1);if(k==="ac"){S.ac=CS.indexOf(v);S.am={};S.ae=null}else S[k]=v;if(k==="sf")S.sd=null;render()}
 else if(d.course!==undefined){S.cd=+d.course;S.ct="Syllabus";render()}
 else if(d.cd){S.cd=null;render()}
 else if(d.mod!==undefined){const c=C[S.cd];c.done[+d.mod]=!c.done[+d.mod];render()}
 else if(d.stu!==undefined){S.sd=+d.stu;S.p="students";go("students")}
 else if(d.sd){S.sd=null;render()}
 else if(d.m){const[i,v]=d.m.split(":");S.am[i]=S.am[i]===v?undefined:v;if(!S.am[i])delete S.am[i];render()}
 else if(d.all!==undefined){inC(S.ac).forEach(i=>S.am[i]="P");render()}
 else if(d.save!==undefined){const ids=inC(S.ac);if(ids.some(i=>!S.am[i])){toast("Mark every student before saving");return}
  if(S.ae!==null){ATH[S.ae].m={...S.am};ATH[S.ae].lock=true;ATH[S.ae].req=false;S.ae=null;toast("Attendance record updated")}else{ATH.push({c:S.ac,date:TODAY,m:{...S.am},lock:true,req:false});toast("Attendance saved for "+CS[S.ac])}S.am={};render()}
 else if(d.rq!==undefined){const r=ATH[+d.rq];r.req=true;render();toast("Edit request sent to admin");setTimeout(()=>{r.lock=false;r.req=false;if(S.p==="attendance")render();toast("Admin approved: "+r.date+" is unlocked")},2500)}
 else if(d.ed!==undefined){const r=ATH[+d.ed];S.ae=+d.ed;S.ac=r.c;S.am={...r.m};render();window.scrollTo(0,0)}
 else if(d.ao!==undefined){S.ao=S.ao===+d.ao?null:+d.ao;render()}
 else if(d.ev){const[a,s]=d.ev.split(":"),m=$("#mk_"+a+"_"+s).value;if(m===""||+m<0||+m>20){toast("Enter marks between 0 and 20");return}Object.assign(AS[a].subs[s],{st:"graded",m:+m,fb:val("fb_"+a+"_"+s)});render();toast("Marks saved for "+ST[s].n)}
 else if(d.pa){const[i,x]=d.pa.split(":"),c=val("pc_"+i),p=PJ[i];if(x==="chg"&&!c){toast("Add a comment explaining the changes");return}if(c)p.cm.push(c);p.st=x==="ok"?"Approved":"Changes requested";if(x==="ok")p.p=100;render();toast(x==="ok"?"Project approved":"Changes requested")}
 else if(d.del!==undefined){MT.splice(+d.del,1);render()}
 else if(d.te){S.te=d.te;render()}
 else if(d.ts){const[k,i]=S.te.split(":"),v=val("tt");if(!v){toast("Enter a time");return}SCH[k][+i][0]=v;S.te=null;render();toast("Class time updated")}
 else if(d.xe!==undefined){S.xe=S.xe===+d.xe?null:+d.xe;render()}
 else if(d.xs!==undefined){const x=EX[+d.xs],ids=inC(x.c),m={};for(const s of ids){const v=$("#xm_"+s).value;if(v===""||+v<0||+v>x.max){$("#xme").textContent="Enter marks from 0 to "+x.max+" for every student.";return}m[s]=+v}x.marks=m;S.xe=null;render();toast("Marks saved")}
 else if(d.xp!==undefined){EX[+d.xp].pub=true;render();toast("Results published to students")}
 else if(d.xr!==undefined){S.xr=+d.xr;render()}
 else if(d.rem!==undefined){const a=AS[+d.rem];MSG.unshift({to:CS[a.c]+" students",t:"Reminder: "+a.t+" is due "+a.due,w:"Just now"});render();toast("Reminder sent to students who haven’t submitted")}
 else if(d.reply!==undefined){const i=+d.reply,r=val("dr_"+i);if(r.length<5){toast("Write a reply first");return}DB[i].a=r;render();toast("Reply sent to "+ST[DB[i].s].n)}
 else if(d.msgto!==undefined){S.mt="s"+d.msgto;go("talk")}
 else if(d.t)toast(d.t);
 else if(d.act)act(d.act);
});
function act(a){
 if(a==="newA"){const t=val("na-t"),ds=val("na-desc"),dd=val("na-d");if(t.length<3||ds.length<5||!dd){$("#nae").textContent="Add a title, a description and a deadline.";return}
  const c=+$("#na-c").value,f=$("#na-f").files[0],n={c,t,desc:ds,due:fd(dd),ref:f?[f.name]:[],subs:{}};inC(c).forEach(i=>n.subs[i]={st:"pending"});AS.unshift(n);S.ao=null;render();toast("Assignment created. Students can see it now.")}
 if(a==="newP"){const t=val("pj-t"),ds=val("pj-desc"),dd=val("pj-d");if(t.length<3||ds.length<5||!dd){$("#pje").textContent="Add a title, a description and a deadline.";return}
  PJ.unshift({t,c:+$("#pj-c").value,to:$("#pj-to").value.replace("All students in course","All students"),desc:ds,due:fd(dd),p:0,st:"In progress",cm:[]});render();toast("Project created and assigned")}
 if(a==="newM"){const t=val("nm-t"),f=$("#nm-f").files[0];if(t.length<3||!f){$("#nme").textContent="Add a topic and choose a file.";return}
  MT.unshift({c:+$("#nm-c").value,cat:$("#nm-k").value,topic:t,f:f.name});render();toast("Material shared with the course")}
 if(a==="newX"){const t=val("x-t"),dd=val("x-d"),m=+$("#x-m").value;if(t.length<3||!dd||m<1){$("#xe").textContent="Add a title, a date and maximum marks.";return}
  EX.unshift({t,c:+$("#x-c").value,type:$("#x-k").value,date:fd(dd),max:m,marks:null,pub:false});S.xe=null;render();toast("Exam scheduled")}
 if(a==="msg"){const b=val("mg-b"),to=$("#mg-t");if(b.length<5){$("#mge").textContent="Write a message of at least 5 characters.";return}
  MSG.unshift({to:to.options[to.selectedIndex].text,t:b,w:"Just now"});S.mt="all";render();toast("Message sent")}
 if(a==="ann"){const t=val("an-t"),b=val("an-b");if(t.length<3||b.length<5){$("#ane").textContent="Add a title and details.";return}
  AN.unshift({c:$("#an-c").value,t,b,d:"Today"});render();toast("Announcement posted")}
 if(a==="pw"){const x=val("pw0"),n=$("#pw1").value,c=$("#pw2").value,m=$("#pwe");
  if(!x||!n||!c)m.textContent="Fill in all three password fields.";else if(n.length<8)m.textContent="New password must be at least 8 characters.";else if(n!==c)m.textContent="New password and confirmation don’t match.";else{m.textContent="";["pw0","pw1","pw2"].forEach(i=>$("#"+i).value="");toast("Password updated")}}
}
document.addEventListener("change",e=>{const t=e.target;
 if(t.dataset.pp!==undefined){const p=PJ[+t.dataset.pp];p.p=+t.value;if(p.p===100&&p.st==="In progress")p.st="Submitted";render()}
 else if(t.id==="as"){S.ai=+t.value;render()}
 else if(t.id==="ph"&&t.files[0]){const f=t.files[0];if(!f.type.startsWith("image/")){toast("Choose an image file");return}const r=new FileReader();r.onload=()=>{S.photo=r.result;$("#av").innerHTML=`<img src="${r.result}" alt="">`;render();toast("Profile photo updated")};r.readAsDataURL(f)}
});
$("#go").onclick=()=>{const i=$("#sid").value.trim(),p=$("#spw").value;if(!i||!p){$("#err").textContent="Enter your faculty ID and password.";return}
 if(i.toUpperCase()!=="FC-014"||p!=="faculty@123"){$("#err").textContent="Wrong ID or password. Tap “Use demo login” below.";return}
 $("#err").textContent="";$("#login").hidden=true;$("#app").hidden=false;const h=location.hash.slice(1);S.p=PG.some(x=>x[0]===h)?h:"home";render()};
$("#demo").onclick=()=>{$("#sid").value="FC-014";$("#spw").value="faculty@123";$("#go").click()};
["sid","spw"].forEach(id=>$("#"+id).addEventListener("keydown",e=>{if(e.key==="Enter")$("#go").click()}));
$("#out").onclick=()=>{$("#app").hidden=true;$("#login").hidden=false;$("#spw").value=""};
addEventListener("hashchange",()=>{const h=location.hash.slice(1);if(!$("#app").hidden&&PG.some(x=>x[0]===h)&&h!==S.p){S.p=h;render()}});
if(!matchMedia("(prefers-reduced-motion:reduce)").matches)addEventListener("pointermove",e=>{const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;document.querySelectorAll(".lv .orb").forEach(o=>{const k=+o.dataset.k;o.style.transform=`translate(${x*k*2}px,${y*k*2}px)`})});
    })();
  }
})();

// pause tool-card illustrations while off screen
(function(){
  const vs=document.querySelectorAll(".sw .vis");
  if(!vs.length||!("IntersectionObserver" in window))return;
  const o=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle("off",!e.isIntersecting)),{rootMargin:"0px"});
  vs.forEach(v=>{v.classList.add("off");o.observe(v)});
})();
