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
