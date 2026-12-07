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
