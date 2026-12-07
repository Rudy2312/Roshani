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
