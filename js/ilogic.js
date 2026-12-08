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
