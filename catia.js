const svg=document.getElementById("wg"),N=16,NS="http://www.w3.org/2000/svg";
const P="M0 0C40 -34 150 -34 240 -4C150 14 40 16 0 0Z";
function draw(){const sw=+document.getElementById("sw").value,tp=+document.getElementById("tp").value/100;
document.getElementById("a").textContent=sw+"°";document.getElementById("b").textContent=Math.round(tp*100)+"%";svg.replaceChildren();
for(let i=0;i<N;i++){const p=document.createElementNS(NS,"path"),s=1-tp*i/N;
p.setAttribute("d",P);p.setAttribute("transform",`translate(${50+i*sw} ${330-i*17}) scale(${s})`);p.setAttribute("fill",i===0?"#ff6a1322":"none");p.setAttribute("stroke",i===0?"#ff6a13":"#e8edf7");p.setAttribute("stroke-opacity",(1-i/N*.7).toFixed(2));p.setAttribute("stroke-width",i===0?2.4:1.3);svg.appendChild(p)}}
document.getElementById("sw").oninput=document.getElementById("tp").oninput=draw;draw();
