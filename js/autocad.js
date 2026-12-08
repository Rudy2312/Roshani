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
