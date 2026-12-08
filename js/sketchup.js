const $=i=>document.getElementById(i),s=$("h"),j=a=>a.map(p=>p.join(",")).join(" ");
function draw(){const h=+s.value,w=170,d=120,k=.866,P=[300,330],R=[P[0]+w*k,P[1]-w*.5],L=[P[0]-d*k,P[1]-d*.5],B=[R[0]-d*k,R[1]-d*.5],u=p=>[p[0],p[1]-h];
$("fo").setAttribute("points",j([P,R,B,L]));$("fr").setAttribute("points",j([P,R,u(R),u(P)]));$("fl").setAttribute("points",j([P,L,u(L),u(P)]));$("ft").setAttribute("points",j([u(P),u(R),u(B),u(L)]));
$("lb").setAttribute("x",(u(P)[0]));$("lb").setAttribute("y",u(B)[1]-18);$("lb").textContent=h+" mm";}
s.oninput=draw;draw();
