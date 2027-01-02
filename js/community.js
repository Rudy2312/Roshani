// ---- Central mock config (final point validation must happen on the backend) ----
const CFG={welcome:200,ask:10,answer:5,accepted:25,upvote:2,quizDone:5,quizCorrect:2};
const US={u1:{n:'Anita Desai',b:['Expert','Mentor'],p:2840,bio:'CAD trainer. Loves teaching drafting basics.'},u2:{n:'Ravi Menon',b:['Helper'],p:2310,bio:'Site engineer, 12 years in the field.'},u3:{n:'Sana Qureshi',b:['Quiz Ace'],p:1980,bio:'Studying mechanical engineering.'},u4:{n:'Kiran Patel',b:['Helper'],p:1420,bio:'Fabrication shop owner.'},u5:{n:'Meera Shah',b:[],p:960,bio:'New to 3D modelling.'}};
const CATS=['CAD','Safety','Fabrication','Courses','Account'];
const SEEDQ=[{id:1,t:'How do I set units in a new drawing?',body:'I keep getting inches when I need millimetres.',cat:'CAD',tags:['units','setup'],au:'u5',v:8,solved:true,ans:[{id:1,au:'u1',body:'Open the units panel in drawing settings and pick millimetres before you start.',v:12,acc:true}]},
{id:2,t:'What PPE is required in a welding bay?',body:'Looking for the minimum checklist for new trainees.',cat:'Safety',tags:['ppe','welding'],au:'u3',v:15,solved:false,ans:[{id:2,au:'u2',body:'Helmet, gloves, flame-resistant jacket and closed boots at a minimum.',v:6,acc:false}]},
{id:3,t:'Best way to cut thin sheet without warping?',body:'0.8 mm steel keeps bending near the cut.',cat:'Fabrication',tags:['sheet','cutting'],au:'u4',v:4,solved:false,ans:[]},
{id:4,t:'Can I pay for a course with points?',body:'Wondering how course discounts work.',cat:'Courses',tags:['points'],au:'u5',v:2,solved:false,ans:[]}];
const FAQ=[{c:'Account',q:'How do I earn points?',a:'Ask, answer, get votes and finish quizzes. Welcome points arrive once at sign-up.',off:1,rel:'How do I redeem rewards?'},{c:'Account',q:'How do I redeem rewards?',a:'Open the Rewards store and confirm a redemption. In this prototype it is a demo only.',off:1,rel:'How do I earn points?'},{c:'Courses',q:'Are course discounts stackable?',a:'One discount per enrolment. Final rules will be set by Roshani.',off:1,rel:'How do I redeem rewards?'},{c:'Safety',q:'Who reviews safety answers?',a:'Moderators check flagged safety posts; verified answers get a badge.',off:0,rel:'How do I earn points?'}];
const QZ={CAD:{Easy:[['Which unit is metric?',['Inch','Millimetre','Foot'],1,'The millimetre is a metric unit.'],['What organises drawing objects?',['Layers','Fonts','Macros'],0,'Layers group objects.'],['Which view looks from above?',['Plan','Elevation','Section'],0,'A plan view looks down from above.']],Medium:[['A section view shows…',['Only the exterior','A cut through the object','A 3D render'],1,'Sections cut through to reveal the inside.'],['At scale 1:50, 1 drawn unit equals…',['5 real units','50 real units','500 real units'],1,'1:50 means 50 real units per drawn unit.'],['Which tool repeats objects in a pattern?',['Array','Trim','Offset'],0,'Array copies objects in rows, columns or circles.']],Hard:[['Fit H7/g6 is a…',['Clearance fit','Interference fit','Press fit'],0,'H7/g6 is a close sliding clearance fit.'],['Which constraint keeps lines at 90°?',['Parallel','Perpendicular','Tangent'],1,'Perpendicular constrains lines at right angles.'],['Parametric models store…',['Only pixels','Dimension-driven relationships','Printer settings'],1,'Features update when parameters change.']]},
Safety:{Easy:[['Which PPE protects eyes while grinding?',['Gloves','Goggles','Apron'],1,'Goggles or a face shield protect the eyes.'],['First action in a small fire?',['Raise the alarm','Ignore it','Open windows'],0,'Alert others first.'],['Safe lifting uses…',['Your back','Your legs','One hand'],1,'Lift with your legs.']],Medium:[['A green safety sign means…',['Danger','Safe condition or exit','Mandatory action'],1,'Green signs show safe conditions.'],['Hot work usually needs a…',['Permit','Radio','Break'],0,'A hot work permit is required.'],['The 1-in-4 rule applies to…',['Ladders','Forklifts','Welding'],0,'Place the base 1 unit out per 4 up.']],Hard:[['Lock-out/tag-out is used to…',['Isolate energy sources','Label tools','Log visitors'],0,'It prevents unexpected energising.'],['Noise above 85 dB(A) over 8 h needs…',['Nothing','Hearing protection','Evacuation'],1,'Hearing protection and monitoring apply.'],['Which extinguisher suits live electrics?',['Water','CO₂','Foam'],1,'CO₂ is non-conductive.']]},
Business:{Easy:[['An invoice is…',['A request for payment','A contract','A plan'],0,'It asks the customer to pay.'],['A quote is…',['A price offer','A receipt','A drawing'],0,'It states a price before work.'],['Profit equals…',['Revenue minus costs','Revenue plus costs','Costs only'],0,'Profit = revenue − costs.']],Medium:[['A 20% margin on ₹1000 is…',['₹200','₹20','₹800'],0,'20% of 1000 is 200.'],['Net 30 means payment is due in…',['30 days','30 hours','30 weeks'],0,'Within 30 days.'],['Fixed costs…',['Change with output','Stay constant','Are always zero'],1,'They stay constant in the short run.']],Hard:[['Break-even occurs when…',['Revenue equals total cost','Profit is maximal','Sales are zero'],0,'Revenue exactly covers total costs.'],['Working capital is…',['Current assets minus current liabilities','Total assets','Profit'],0,'It measures short-term liquidity.'],['Gross margin does not subtract…',['Cost of goods sold','Operating expenses','Nothing'],1,'It is revenue minus COGS only.']]}};
const RW=[['Coupons','🏷️','10% shop coupon',300,12],['Coupons','🎟️','Free shipping code',150,30],['Courses','🎓','Course discount 15%',800,8],['Courses','📚','1 month learning access',1200,0],['Merchandise','☕','Roshani mug',500,20],['Merchandise','🧢','Roshani cap',700,6],['Events','🎤','Member workshop seat',1000,10],['Events','⭐','Early access pass',400,50]];
// ---- storage, accounts and helpers (all simulated; final validation belongs on a backend) ----
const K='roshani-community-demo-v1',clone=o=>JSON.parse(JSON.stringify(o)),RW0=RW.map(r=>[r[3],r[4]]),FAQ0=clone(FAQ),DIFF={Easy:40,Medium:30,Hard:20};
const isObj=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const fresh=()=>({v:1,accts:{},cur:null,nid:100,qs:clone(SEEDQ),rw:clone(RW0),faq:clone(FAQ0),mock:{},mev:{},qzOff:{},cfg:{...CFG},reports:[{id:1,t:'q',ref:2,by:'u5',why:'Spam',st:'Open'},{id:2,t:'a',ref:2,by:'u3',why:'Off-topic',st:'Open'}]});
const NUMS=o=>isObj(o)&&Object.values(o).every(Number.isFinite);
function normAcct(a,id){if(!isObj(a)||typeof a.email!=='string'||typeof a.name!=='string')return null;const A_=(x,f)=>Array.isArray(x)?x.filter(f):[];return{id,email:a.email,name:a.name.slice(0,40),sus:!!a.sus,pts:Number.isFinite(a.pts)?a.pts:0,tx:A_(a.tx,t=>t&&typeof t.w==='string'&&Number.isFinite(t.n)),welcomed:!!a.welcomed,bm:isObj(a.bm)?a.bm:{},vote:isObj(a.vote)?a.vote:{},red:A_(a.red,r=>r&&typeof r.n==='string'&&Number.isFinite(r.c)),hist:A_(a.hist,h=>h&&typeof h.c==='string'&&QZ[h.c]&&Number.isFinite(h.ok)&&Number.isFinite(h.n)&&Number.isFinite(h.p)),ev:isObj(a.ev)?a.ev:{}}}
function load(){const D=fresh();try{const d=JSON.parse(localStorage.getItem(K));if(!isObj(d)||d.v!==1)return D;
const okA=a=>a&&Number.isFinite(a.id)&&Number.isFinite(a.v)&&typeof a.body==='string'&&typeof a.au==='string';
if(Array.isArray(d.qs))D.qs=d.qs.filter(q=>q&&Number.isFinite(q.id)&&typeof q.t==='string'&&typeof q.body==='string'&&typeof q.au==='string'&&Array.isArray(q.tags)&&Array.isArray(q.ans)&&Number.isFinite(q.v)).map(q=>({...q,ans:q.ans.filter(okA)}));
if(Array.isArray(d.faq))D.faq=d.faq.filter(f=>f&&typeof f.q==='string'&&typeof f.a==='string'&&typeof f.c==='string');
if(Array.isArray(d.rw)&&d.rw.length===RW.length&&d.rw.every(x=>Array.isArray(x)&&x.length==2&&x.every(Number.isFinite)))D.rw=d.rw;
if(Array.isArray(d.reports))D.reports=d.reports.filter(r=>r&&Number.isFinite(r.id)&&typeof r.why==='string');
if(NUMS(d.mock))D.mock=d.mock;if(isObj(d.mev))D.mev=d.mev;if(isObj(d.qzOff))D.qzOff=d.qzOff;
if(isObj(d.cfg))for(const k in CFG)if(Number.isFinite(d.cfg[k])&&d.cfg[k]>=0)D.cfg[k]=d.cfg[k];
if(isObj(d.accts))for(const id in d.accts){const a=normAcct(d.accts[id],id);if(a)D.accts[id]=a}
D.nid=Math.max(100,Number.isFinite(d.nid)?d.nid:100);D.cur=D.accts[d.cur]&&!D.accts[d.cur].sus?d.cur:null}catch(e){}return D}
let DB=load();
function apply(){Object.assign(CFG,DB.cfg);RW.forEach((r,i)=>{r[3]=DB.rw[i][0];r[4]=DB.rw[i][1]});FAQ.length=0;FAQ.push(...DB.faq)}
function save(){DB.cfg={...CFG};DB.rw=RW.map(r=>[r[3],r[4]]);DB.faq=FAQ.slice();try{localStorage.setItem(K,JSON.stringify(DB))}catch(e){}}
const GUEST={pts:0,tx:[],welcomed:false,bm:{},vote:{},red:[],hist:[],ev:{}},acct=()=>DB.accts[DB.cur]||GUEST;
const S={view:'',qf:'latest',qs:'',qc:'',lb:'weekly',adm:'Overview',faqc:'',faqs:'',fb:{},get user(){return DB.cur?DB.accts[DB.cur].name:null}};
['pts','tx','welcomed','bm','vote','red','hist'].forEach(k=>Object.defineProperty(S,k,{get:()=>acct()[k],set:v=>{if(DB.cur)acct()[k]=v}}));
Object.defineProperty(S,'qs_',{get:()=>DB.qs});
const $=s=>document.querySelector(s),isMe=id=>!!DB.cur&&id===DB.cur,vq=()=>S.qs_.filter(q=>!q.hidden);
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nmr=id=>DB.accts[id]?DB.accts[id].name:US[id]?US[id].n:'Unknown',nm=id=>esc(nmr(id));
const fmt=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0'),mailOK=e=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const find=(t,id)=>t=='q'?S.qs_.find(q=>q.id==id):S.qs_.flatMap(q=>q.ans).find(a=>a.id==id);
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',3000)}
let LF=null,CB=null;
function modal(h){const m=$('#modal');if(h){if(!m.innerHTML)LF=document.activeElement;m.innerHTML=`<div class="mod" onclick="if(event.target==this)modal()"><div class="card" role="dialog" aria-modal="true" aria-labelledby="mt">${h}</div></div>`;const f=m.querySelector('input,select,textarea,button');f&&f.focus()}else{m.innerHTML='';LF&&LF.focus&&LF.focus();LF=null}}
document.addEventListener('keydown',e=>{const m=$('#modal');if(!m.innerHTML)return;if(e.key=='Escape')return modal();if(e.key=='Tab'){const f=[...m.querySelectorAll('input,select,textarea,button')].filter(x=>!x.disabled);if(!f.length)return;const a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement==a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement==z){e.preventDefault();a.focus()}}});
function conf(msg,fn){CB=fn;modal(`<h3 id="mt">Please confirm</h3><p>${msg}</p><div class="row"><button class="btn p" onclick="const f=CB;CB=null;modal();f&&f()">Confirm</button><button class="btn" onclick="modal()">Cancel</button></div>`)}
// credit() awards points to an account or mock member once per event key
function credit(id,n,why,key){const a=DB.accts[id];if(!a&&!US[id])return false;if(key){const ev=a?a.ev:DB.mev,k=a?key:id+'|'+key;if(ev[k])return false;ev[k]=1}if(a){a.pts+=n;a.tx.unshift({w:why,n,d:new Date().toLocaleDateString()})}else DB.mock[id]=(DB.mock[id]||0)+n;return true}
function need(){if(S.user)return false;modal(`<h3 id="mt">Account required</h3><p class="mut">Guests can read and browse. Create a free demo account to ask, answer, vote, bookmark, play quizzes and earn points.</p><div class="row"><button class="btn p" onclick="authForm('reg')">Create account</button><button class="btn" onclick="authForm('in')">Sign in</button><button class="btn" onclick="modal()">Not now</button></div>`);return true}
function authForm(m){const r=m=='reg';modal(`<h3 id="mt">${r?'Create demo account':'Sign in (demo)'}</h3><p class="mut">Simulated account stored only in this browser. No real account is created.</p><form onsubmit="event.preventDefault();auth(${r})" novalidate>${r?'<label>Name<input id="an" autocomplete="name" maxlength="40" required></label>':''}<label>Email<input id="ae" type="email" autocomplete="email" required></label><p id="er" class="bad" role="alert"></p><div class="row"><button class="btn p">${r?'Create account':'Sign in'}</button><button type="button" class="btn" onclick="modal()">Cancel</button></div></form>`)}
function auth(r){const n=r?$('#an').value.trim():'',e=$('#ae').value.trim().toLowerCase(),er=(t,f)=>{$('#er').textContent=t;f.setAttribute('aria-invalid','true');f.focus()};
if(r&&n.length<2)return er('Enter a name with at least 2 characters.',$('#an'));if(!mailOK(e))return er('Enter a valid email address.',$('#ae'));
const ex=Object.values(DB.accts).find(a=>a.email===e);
if(r){if(ex)return er('This email already has a demo account. Sign in instead.',$('#ae'));const id='m'+(DB.nid++);DB.accts[id]={id,email:e,name:n,sus:false,pts:0,tx:[],welcomed:false,bm:{},vote:{},red:[],hist:[],ev:{}};DB.cur=id;DB.accts[id].welcomed=true;credit(id,CFG.welcome,'Welcome bonus (demo)','welcome');toast('Account created · +'+CFG.welcome+' demo welcome points')}
else{if(!ex)return er('No demo account with this email. Create one first.',$('#ae'));if(ex.sus)return er('This demo account is suspended.',$('#ae'));DB.cur=ex.id;toast('Signed in (demo). No welcome bonus on sign-in.')}
modal();go()}
function out(){zPause&&Z&&zPause();Z=null;DB.cur=null;toast('Signed out');go()}
const chips=(a,cur,fn)=>`<div class="row" role="group">${a.map(x=>`<button class="pill ${cur===x?'on':''}" aria-pressed="${cur===x}" onclick="${fn}('${x}')">${x||'All'}</button>`).join('')}</div>`;
function typed(key,id,v){S[key]=v;clearTimeout(typed.t);typed.t=setTimeout(()=>{go();const i=$('#'+id);if(i){i.focus();i.setSelectionRange(1e3,1e3)}},250)}
const ferr=(m,id)=>{const e=$('#fe');if(e)e.textContent=m;const f=id&&$('#'+id);if(f){f.setAttribute('aria-invalid','true');f.focus()}};
const A={tok:null,
async vote(t,id,d){
  if(API.authState!=='member')return toast('Please sign in to vote.');
  const targetType=t==='q'?'question':'answer';
  try{
    const res=await fetch('/api/community',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'vote',targetType,targetId:Number(id),value:Number(d)})});
    const data=await res.json().catch(()=>({}));
    if(res.status===401){API.authState='guest';renderAcct();return toast('Please sign in to vote.');}
    if(!res.ok)return toast(data.error||'Could not record vote.');
    const curQid=location.hash.startsWith('#question-')?location.hash.slice(10):id;
    apiLoadQuestionDetail(curQid);apiLoadSession();
  }catch(e){toast('Network error while voting.');}
},
async bm(id){
  if(API.authState!=='member')return toast('Please sign in to bookmark questions.');
  const q=API.detail[id]||S.qs_.find(x=>x.id==id);
  const nextAction=(q&&q.bookmarked)?'unbookmark':'bookmark';
  try{
    const res=await fetch('/api/community',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:nextAction,questionId:Number(id)})});
    const data=await res.json().catch(()=>({}));
    if(res.status===401){API.authState='guest';renderAcct();return toast('Please sign in to bookmark.');}
    if(!res.ok)return toast(data.error||'Could not update bookmark.');
    toast(nextAction==='bookmark'?'Bookmarked':'Bookmark removed');
    apiLoadQuestionDetail(id);
  }catch(e){toast('Network error while updating bookmark.');}
},
async accept(qid,aid){
  if(API.authState!=='member')return toast('Please sign in to accept an answer.');
  try{
    const res=await fetch('/api/community',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'accept',questionId:Number(qid),answerId:aid===null?null:Number(aid)})});
    const data=await res.json().catch(()=>({}));
    if(res.status===401){API.authState='guest';renderAcct();return toast('Please sign in again.');}
    if(!res.ok)return toast(data.error||'Could not update accepted answer.');
    toast(aid===null?'Accepted answer removed':'Answer accepted');
    apiLoadQuestionDetail(qid);apiLoadSession();
  }catch(e){toast('Network error while updating accepted answer.');}
},
sim(qid){const q=S.qs_.find(x=>x.id==qid);if(!q||!isMe(q.au))return;q.ans.push({id:DB.nid++,au:'u2',body:'Demo reply: check the settings panel first, then try again. (Simulated)',v:0,acc:false});toast('Simulated reply added from Ravi Menon');go()},
async answer(qid){
  if(API.authState!=='member')return ferr('Please sign in to post an answer.');
  if(API.ansPending)return;
  const b=$('#ab').value.trim();if(b.length<2)return ferr('Write at least 2 characters.','ab');
  const sig=JSON.stringify({qid:Number(qid),b});
  if(!API.ansReqId||API.ansSig!==sig){API.ansReqId=(crypto.randomUUID?crypto.randomUUID():('req-'+Date.now()+'-'+Math.random().toString(36).slice(2,10)));API.ansSig=sig;}
  API.ansPending=true;const btn=document.querySelector('#app form button.p');if(btn){btn.disabled=true;btn.textContent='Posting…';}
  try{
    const res=await fetch('/api/community',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'answer',questionId:Number(qid),content:b,clientRequestId:API.ansReqId})});
    const data=await res.json().catch(()=>({}));
    if(res.status===401){API.authState='guest';renderAcct();return ferr('Your session expired. Please sign in again.');}
    if(!res.ok)return ferr(data.error||`Could not post answer (HTTP ${res.status})`);
    API.ansReqId=null;API.ansSig=null;toast('Answer posted');
    apiLoadQuestionDetail(qid);apiLoadSession();
  }catch(e){ferr('Network error while posting answer. Please retry.');}
  finally{API.ansPending=false;if(btn){btn.disabled=false;btn.textContent='Post answer';}}
},
async ask(){
  if(API.authState!=='member')return ferr('Please sign in to post a question.');
  if(API.askPending)return;
  const t=$('#qt').value.trim(),b=$('#qb').value.trim(),cat=$('#qc').value,tags=$('#qg').value.split(',').map(s=>s.trim()).filter(Boolean).slice(0,5);
  if(t.length<5)return ferr('Title needs at least 5 characters.','qt');
  if(b.length<10)return ferr('Details need at least 10 characters.','qb');
  const sig=JSON.stringify({t,b,cat,tags});
  if(!API.askReqId||API.askSig!==sig){API.askReqId=(crypto.randomUUID?crypto.randomUUID():('req-'+Date.now()+'-'+Math.random().toString(36).slice(2,10)));API.askSig=sig;}
  API.askPending=true;const btn=document.querySelector('#app form button.p');if(btn){btn.disabled=true;btn.textContent='Posting…';}
  try{
    const res=await fetch('/api/community',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'ask',title:t,description:b,category:cat,tags,clientRequestId:API.askReqId})});
    const data=await res.json().catch(()=>({}));
    if(res.status===401){API.authState='guest';renderAcct();return ferr('Your session expired. Please sign in again.');}
    if(!res.ok)return ferr(data.error||`Could not post question (HTTP ${res.status})`);
    API.askReqId=null;API.askSig=null;toast('Question posted');
    apiLoadQuestions(0);apiLoadSession();
    if(data.question&&data.question.id)location.hash='question-'+data.question.id;else location.hash='questions';
  }catch(e){ferr('Network error while posting question. Please retry.');}
  finally{API.askPending=false;if(btn){btn.disabled=false;btn.textContent='Post question';}}
},
report(t,id){if(need())return;if(DB.reports.some(r=>r.t==t&&r.ref==id&&r.by==DB.cur&&r.st=='Open'))return toast('You already reported this.');modal(`<h3 id="mt">Report content</h3><label>Reason<select id="rr"><option>Spam</option><option>Off-topic</option><option>Abusive</option></select></label><div class="row"><button class="btn p" onclick="A.sendRep('${t}',${id})">Send report</button><button class="btn" onclick="modal()">Cancel</button></div>`)},
sendRep(t,id){DB.reports.unshift({id:DB.nid++,t,ref:id,by:DB.cur,why:$('#rr').value,st:'Open'});modal();toast('Report sent to demo moderators')},
redeem(i){if(need())return;const r=RW[i];if(r[4]<=0)return toast('This reward is out of stock.');if(S.pts<r[3])return toast('You need '+(r[3]-S.pts)+' more points.');A.tok=DB.cur+':'+i+':'+r[3]+':'+Date.now();modal(`<h3 id="mt">Confirm redemption (demo)</h3><p>${r[2]} for <b>${r[3]} points</b>. Balance after: ${S.pts-r[3]}.</p><p class="mut">Demonstration only. No coupon or item is issued.</p><div class="row"><button class="btn p" onclick="A.doRed(${i},A.tok)">Confirm</button><button class="btn" onclick="modal()">Cancel</button></div>`)},
doRed(i,tok){modal();if(!tok||tok!==A.tok||!DB.cur||tok.split(':')[0]!==DB.cur)return;A.tok=null;const r=RW[i];if(+tok.split(':')[2]!==r[3])return toast('The price changed. Please try again.');if(r[4]<=0)return toast('Sorry, this reward just went out of stock.');if(S.pts<r[3])return toast('Not enough points.');r[4]--;S.pts-=r[3];S.tx.unshift({w:'Redeemed (demo): '+r[2],n:-r[3],d:new Date().toLocaleDateString()});S.red.unshift({n:r[2],c:r[3],t:new Date().toLocaleString()});toast('Redeemed (demo). '+r[4]+' left.');go()},
faqF(i,v){S.fb[i]=v;toast('Thanks for the feedback');go()},
hideQ(id){const q=find('q',id);if(q){q.hidden=!q.hidden;toast(q.hidden?'Question hidden (mock)':'Question visible (mock)');go()}},
delQ(id){conf('Delete this question and its answers? (mock)',()=>{DB.qs=DB.qs.filter(q=>q.id!=id);toast('Deleted (mock)');go()})},
delA(qid,aid){conf('Delete this answer? (mock)',()=>{const q=find('q',qid);if(!q)return;q.ans=q.ans.filter(a=>a.id!=aid);if(!q.ans.some(a=>a.acc))q.solved=false;toast('Deleted (mock)');go()})},
faqAdd(){const q=$('#fq').value.trim(),a=$('#fa').value.trim();if(q.length<5||a.length<5)return toast('Enter a question and answer (5+ characters).');FAQ.push({c:$('#fc').value,q,a,off:$('#fo').checked?1:0,rel:''});toast('FAQ added (mock)');go()},
faqTog(i){FAQ[i].off=FAQ[i].off?0:1;go()},faqDel(i){conf('Delete this FAQ? (mock)',()=>{FAQ.splice(i,1);go()})},
qzTog(k){DB.qzOff[k]=!DB.qzOff[k];go()},
rwSave(i){const c=+$('#rc'+i).value,s=+$('#rs'+i).value;if(!Number.isInteger(c)||c<0||!Number.isInteger(s)||s<0)return toast('Use whole numbers of 0 or more.');RW[i][3]=c;RW[i][4]=s;toast('Reward updated (mock)');go()},
grant(id){credit(id,50,'Admin adjustment (demo)');toast('+50 demo points granted');go()},
sus(id){const a=DB.accts[id];a.sus=!a.sus;if(a.sus&&DB.cur==id)DB.cur=null;go()},
repAct(id,act){const r=DB.reports.find(x=>x.id==id);if(!r)return;if(act=='hide'){if(r.t=='q'){const q=find('q',r.ref);if(q)q.hidden=true}else S.qs_.forEach(q=>q.ans=q.ans.filter(a=>a.id!=r.ref))}r.st=act=='dismiss'?'Dismissed':'Resolved';go()},
cfgSave(){const n={};for(const k in CFG){const v=+$('#cf_'+k).value;if(!Number.isInteger(v)||v<0)return toast('Use whole numbers of 0 or more.');n[k]=v}Object.assign(CFG,n);toast('Point values updated (mock)');go()},
reset(){try{localStorage.removeItem(K)}catch(e){}Z=null;DB=fresh();apply();location.hash='home';go();toast('Demo data reset')}};
// ---- leaderboard helpers ----
const earned=a=>a.tx.filter(t=>t.n>0).reduce((s,t)=>s+t.n,0);
const BASE={weekly:{u3:340,u1:290,u2:210,u4:120,u5:40},monthly:{u1:1120,u3:990,u2:870,u4:640,u5:300},all:{u1:2840,u2:2310,u3:1980,u4:1420,u5:960}};
const lbList=p=>[...Object.keys(BASE[p]).map(id=>[id,BASE[p][id]+(DB.mock[id]||0)]),...Object.values(DB.accts).map(a=>[a.id,earned(a)])].sort((a,b)=>b[1]-a[1]);
function badges(id){const a=DB.accts[id];if(!a)return US[id]?US[id].b:[];const mine=S.qs_.flatMap(q=>q.ans.filter(x=>x.au==id));return[a.welcomed&&'Welcome',a.hist.length&&'Quiz taker',mine.some(x=>x.acc)&&'Helper',S.qs_.some(q=>q.au==id)&&'Asker'].filter(Boolean)}
function usr(id){const a=DB.accts[id];if(a)return{n:a.name,bio:'Simulated demo member.',p:a.pts};const u=US[id];return u&&{n:u.n,bio:u.bio,p:u.p+(DB.mock[id]||0)}}
// ---- quiz ----
let Z=null,ZT=null;
async function apiLoadQuizzes(){
  const reqId=++API.qzReqId;
  API.qzLoading=true;API.qzError=null;go();
  try{
    const res=await fetch('/api/community?resource=quizzes');
    const data=await res.json().catch(()=>({}));
    if(reqId!==API.qzReqId)return;
    if(!res.ok)throw new Error(data.error||`HTTP ${res.status}`);
    API.quizzes=Array.isArray(data.quizzes)?data.quizzes:[];
    API.qzLoading=false;go();
  }catch(e){if(reqId!==API.qzReqId)return;API.qzLoading=false;API.qzError=e.message||'Failed to load quizzes';go();}
}
async function apiLoadQuizAttempts(){
  if(API.authState!=='member'){API.attempts=[];API.attLoading=false;API.attError=null;return;}
  const reqId=++API.attReqId;
  API.attLoading=true;API.attError=null;go();
  try{
    const res=await fetch('/api/community?resource=quiz_attempts',{credentials:'same-origin'});
    if(reqId!==API.attReqId)return;
    if(res.status===401){API.authState='guest';API.me=null;API.attempts=[];API.attError=null;API.attLoading=false;renderAcct();go();return;}
    const data=await res.json().catch(()=>({}));
    if(!res.ok)throw new Error(data.error||`HTTP ${res.status}`);
    API.attempts=Array.isArray(data.attempts)?data.attempts:[];
    API.attLoading=false;API.attError=null;go();
  }catch(e){
    if(reqId!==API.attReqId)return;
    API.attLoading=false;API.attError=e.message||'Failed to load quiz history';go();
  }
}
function zStartQuiz(quizId,timed){
  if(API.authState!=='member')return toast('Please sign in to take a quiz.');
  const qz=API.quizzes.find(x=>x.id==quizId);if(!qz)return toast('Quiz not found.');
  if(API.attempts.some(a=>a.quiz_id==quizId))return toast('You have already completed this quiz.');
  clearInterval(ZT);ZT=null;
  const qs=(qz.community_quiz_questions||[]).slice().sort((a,b)=>(a.sort_order||0)-(b.sort_order||0));
  if(!qs.length)return toast('This quiz has no questions.');
  Z={id:qz.id,c:qz.title||qz.category,d:qz.difficulty,timed,qs,i:0,sel:[],left:qs.length*(DIFF[qz.difficulty]||30),done:false};go();
}
function zStart(c,d,timed){return zStartQuiz(c,timed)}
function zPause(){if(ZT){clearInterval(ZT);ZT=null;Z.left=Math.max(0,Math.ceil((Z.dl-Date.now())/1000))}}
function zRun(){if(!Z||Z.done||!Z.timed||ZT)return;Z.dl=Date.now()+Z.left*1000;ZT=setInterval(()=>{const l=Math.max(0,Math.ceil((Z.dl-Date.now())/1000)),e=$('#tm');Z.left=l;if(e)e.textContent=fmt(l);if(l<=0){clearInterval(ZT);ZT=null;toast('Time’s up. Quiz submitted.');zFin();go()}},250)}
async function zFin(){
  if(!Z||Z.done||API.qzSubmitting)return;
  clearInterval(ZT);ZT=null;API.qzSubmitting=true;
  const answers={};
  Z.qs.forEach((q,i)=>{if(Z.sel[i]!==undefined)answers[String(q.id)]=Number(Z.sel[i]);});
  try{
    const res=await fetch('/api/community',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'quiz_submit',quizId:Number(Z.id),answers})});
    const data=await res.json().catch(()=>({}));
    if(res.status===401){API.authState='guest';renderAcct();Z=null;toast('Please sign in to submit.');go();return;}
    if(!res.ok){toast(data.error||'Could not submit quiz.');API.qzSubmitting=false;return;}
    Z.done=true;Z.ok=Number(data.score)||0;Z.total=Number(data.total_questions)||Z.qs.length;Z.p=Number(data.points_awarded)||0;Z.balance=data.balance;
    go();
    await apiLoadSession();
  }catch(e){toast('Network error while submitting quiz.');}
  finally{API.qzSubmitting=false;}
}
function zSubmit(){const u=Z.qs.length-Z.sel.filter(x=>x!==undefined).length;if(!u){zFin();return go()}modal(`<h3 id="mt">Submit with unanswered questions?</h3><p>${u} question${u>1?'s are':' is'} unanswered and will count as incorrect.</p><div class="row"><button class="btn p" onclick="modal();zFin();go()">Submit anyway</button><button class="btn" onclick="modal()">Keep answering</button></div>`)}
const hRow=h=>`${esc(h.c)} (${esc(h.d)}) ${h.ok}/${h.n} · +${h.p} pts · ${esc(h.t||'')}`;
const qRow=q=>`<div class="card q"><div class="vt"><b>${q.v}</b><span class="mut">votes</span></div><div class="sp"><h3><a href="#question-${q.id}">${esc(q.t)}</a></h3><div class="mut">${q.cat} · ${nm(q.au)} · ${q.ans.length} answers ${q.solved?'<span class="ok">✓ Solved</span>':''}</div><div>${q.tags.map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div></div></div>`;
function Home(){return`<div class="card"><h1>Learn · Share · Earn</h1><p class="mut">Ask questions, share what you know and earn points you can redeem for rewards.</p><form class="row" onsubmit="event.preventDefault();S.qs=this.s.value;location.hash='questions'"><input name="s" class="sp" placeholder="Search discussions" aria-label="Search discussions" style="margin:0"><button class="btn p">Search</button></form><div class="row" style="margin-top:12px"><a class="btn p" href="#ask">Ask a question</a><a class="btn" href="#quizzes">Play a quiz</a>${S.user?'':'<button class="btn" onclick="authForm(\'reg\')">Join and get 200 points</button>'}</div></div>
<div class="grid" style="margin-top:14px"><div class="card"><div class="stat">${S.qs_.length}</div>Questions</div><div class="card"><div class="stat">${S.qs_.reduce((a,q)=>a+q.ans.length,0)}</div>Answers</div><div class="card"><div class="stat">${Object.keys(US).length+Object.keys(DB.accts).length}</div>Members</div></div>
<div class="two"><div><h2>Popular questions</h2><div class="grid" style="grid-template-columns:1fr">${[...vq()].sort((a,b)=>b.v-a.v).slice(0,3).map(qRow).join('')}</div><h2>Latest discussions</h2><div class="grid" style="grid-template-columns:1fr">${vq().slice(0,3).map(qRow).join('')}</div></div>
<div><h2>Trending categories</h2><div class="card">${CATS.map(c=>`<a class="tag" href="#questions" onclick="S.qc='${c}'">${c}</a>`).join('')}</div><h2>Top contributors</h2><div class="card">${API.lbLoading?'<span class="mut">Loading…</span>':API.lbError?'<span class="bad">Unavailable</span>':(API.leaderboard.entries||[]).slice(0,3).map(e=>`<div class="row"><span class="sp">${esc(e.name)}</span><b>${e.points}</b></div>`).join('')||'<span class="mut">No contributors yet.</span>'}</div><h2>Featured quiz</h2><div class="card"><b>Weekly challenge: Safety</b><p class="mut">Three questions, earn points.</p><a class="btn" href="#quizzes">Open Quiz Arena</a></div><h2>Rewards</h2><div class="card">${API.rwLoading?'<span class="mut">Loading…</span>':API.rwError?'<span class="bad">Unavailable</span>':(API.rewards||[]).slice(0,3).map(r=>`<div class="row"><span class="sp">${esc(r.title)}</span><b>${r.point_cost}</b></div>`).join('')||'<span class="mut">No rewards yet.</span>'}<a href="#rewards" class="btn sm">Browse rewards</a></div></div></div>`}
function Qs(){const s=S.qs.toLowerCase(),f=S.qf;let l=S.qs_.filter(q=>!q.hidden&&(!S.qc||q.cat==S.qc)&&(q.t+' '+q.body+' '+q.tags.join(' ')).toLowerCase().includes(s));
if(f=='popular')l=[...l].sort((a,b)=>b.v-a.v);if(f=='unanswered')l=l.filter(q=>!q.ans.length);if(f=='solved')l=l.filter(q=>q.solved);if(f=='saved')l=l.filter(q=>S.bm[q.id]);
const bodyHtml=API.qLoading?'<div class="card mut">Loading questions…</div>':API.qError?`<div class="card bad"><b>Could not load questions</b><p class="mut">${esc(API.qError)}</p><button class="btn sm" onclick="apiLoadQuestions(API.qOffset)">Retry</button></div>`:l.map(qRow).join('')||'<div class="card"><b>No matching questions</b><p class="mut">'+(f=='saved'&&!S.user?'Sign in to save questions.':'Try another filter, or be the first to ask.')+'</p></div>';
return`<div class="row"><h1 class="sp">Questions</h1><a class="btn p" href="#ask">Ask a question</a></div><input id="sq" type="search" placeholder="Search questions" aria-label="Search questions" value="${esc(S.qs)}" oninput="typed('qs','sq',this.value)">${chips(['latest','popular','unanswered','solved','saved'],f,'(x=>{S.qf=x;go()})')}<div style="height:8px"></div>${chips(['',...CATS],S.qc,'(x=>{S.qc=x;go()})')}<div class="grid" style="grid-template-columns:1fr;margin-top:14px" aria-live="polite">${bodyHtml}</div>`}
function QD(id){
if(API.dLoading)return`<a href="#questions" class="mut">← All questions</a><div class="card mut" style="margin-top:8px">Loading question…</div>`;
if(API.dError)return`<a href="#questions" class="mut">← All questions</a><div class="card bad" style="margin-top:8px"><b>Could not load question</b><p class="mut">${esc(API.dError)}</p><button class="btn sm" onclick="apiLoadQuestionDetail('${esc(id)}')">Retry</button></div>`;
const q=API.detail[id]||S.qs_.find(x=>x.id==id);if(!q||API.dNotFound)return`<div class="card"><h3>Question not found</h3><a href="#questions">Back to questions</a></div>`;
const vt=(t,o)=>{const v=Number(o.myVote)||0;return`<div class="vt"><button id="v${t}${o.id}u" aria-label="Upvote" aria-pressed="${v==1}" onclick="A.vote('${t}',${o.id},1)">▲</button><b aria-label="${o.v} votes">${o.v}</b><button id="v${t}${o.id}d" aria-label="Downvote" aria-pressed="${v==-1}" onclick="A.vote('${t}',${o.id},-1)">▼</button></div>`};
const isAuthMember=API.authState==='member'&&API.me;
const isAuthor=isAuthMember&&API.me.userId===q.au;
const isAdm=isAuthMember&&API.me.role==='admin';
return`<a href="#questions" class="mut">← All questions</a>${q.hidden?'<div class="card bad" style="margin-top:8px">Hidden by moderators (demo).</div>':''}<div class="card q" style="margin-top:8px">${vt('q',q)}<div class="sp"><h1>${esc(q.t)}</h1><p>${esc(q.body)}</p><div>${q.tags.map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div><div class="row"><span class="mut">${q.cat} · asked by <a href="#profile-${q.au}">${nm(q.au)}</a></span><span class="sp"></span><button class="btn sm" onclick="A.bm(${q.id})" aria-pressed="${!!q.bookmarked}">${q.bookmarked?'★ Saved':'☆ Bookmark'}</button><button class="btn sm" onclick="A.report('q',${q.id})">Report</button></div></div></div>
<h2>${q.ans.length} answers</h2>${q.ans.map(a=>`<div class="card q" style="margin-bottom:10px">${vt('a',a)}<div class="sp">${a.acc?'<div class="ok">✓ Accepted answer</div>':''}<p>${esc(a.body)}</p><div class="row"><a class="mut" href="#profile-${a.au}">${nm(a.au)}</a><span class="sp"></span>${(isAuthor||isAdm)&&a.au!==q.au?(!a.acc?`<button class="btn sm" onclick="A.accept(${q.id},${a.id})">Accept answer</button>`:`<button class="btn sm" onclick="A.accept(${q.id},null)">Unaccept</button>`):''}<button class="btn sm" onclick="A.report('a',${a.id})">Report</button></div></div></div>`).join('')||'<div class="card mut">No answers yet. Share what you know.</div>'}
${isMe(q.au)?`<p><button class="btn sm" onclick="A.sim(${q.id})">Simulate a reply from another member (demo)</button></p>`:''}<h2>Your answer</h2><form class="card" novalidate onsubmit="event.preventDefault();A.answer(${q.id})"><textarea id="ab" rows="4" aria-label="Your answer" placeholder="Write a clear answer"></textarea><p id="fe" class="bad" role="alert"></p><button class="btn p">Post answer (+${CFG.answer})</button></form>`}
function Ask(){return`<h1>Ask a question</h1><form class="card" novalidate onsubmit="event.preventDefault();A.ask()"><label>Title<input id="qt" maxlength="120" required placeholder="Be specific"></label><label>Details<textarea id="qb" rows="5" required></textarea></label><label>Category<select id="qc">${CATS.map(c=>`<option>${c}</option>`).join('')}</select></label><label>Tags (comma separated, up to 5)<input id="qg"></label><p id="fe" class="bad" role="alert"></p><button class="btn p">Post question (+${CFG.ask})</button></form>`}
function Faq(){const l=FAQ.map((f,i)=>({...f,i})).filter(f=>(!S.faqc||f.c==S.faqc)&&(f.q+' '+f.a).toLowerCase().includes(S.faqs.toLowerCase()));
return`<h1>Knowledge base</h1><p class="mut" style="margin:4px 0 14px">Find quick answers on courses, tools, and Community guidelines.</p><input id="sf" type="search" placeholder="Search FAQs" aria-label="Search FAQs" value="${esc(S.faqs)}" oninput="typed('faqs','sf',this.value)">${chips(['',...CATS],S.faqc,'(x=>{S.faqc=x;go()})')}<div class="faq-list">${l.map(f=>`<details class="faq-item"><summary><span class="faq-q">${esc(f.q)} ${f.off?'<span class="ok">✓ Official</span>':''}</span><span class="faq-ico" aria-hidden="true">+</span></summary><div class="faq-body"><p>${esc(f.a)}</p>${f.rel?`<div class="mut">Related: ${esc(f.rel)}</div>`:''}<div class="faq-fb">Helpful? <button class="btn sm" onclick="A.faqF(${f.i},1)">Yes</button><button class="btn sm" onclick="A.faqF(${f.i},0)">No</button><span>${S.fb[f.i]===1?'You found this helpful':S.fb[f.i]===0?'You marked this not helpful':''}</span></div></div></details>`).join('')||'<div class="card mut">No FAQs match. Try another search or category.</div>'}</div>`}
function Quiz(){
if(Z&&!Z.done){const n=Z.qs.length,q=Z.qs[Z.i],ans=Z.sel.filter(x=>x!==undefined).length;const opts=q.community_quiz_options||[];
return`<div class="card"><div class="row"><b>${esc(Z.c)} · ${esc(Z.d)}</b><span class="sp"></span>${Z.timed?`<span>Time left <b id="tm">${fmt(Z.left)}</b></span>`:'<span class="mut">Untimed</span>'}</div><div class="bg" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${ans}" aria-label="Questions answered" style="margin:10px 0"><b style="width:${ans/n*100}%"></b></div><p class="mut">Question ${Z.i+1} of ${n} · ${ans} answered</p><div class="dots">${Z.qs.map((_,j)=>`<button id="d${j}" aria-label="Question ${j+1}${Z.sel[j]!==undefined?', answered':', unanswered'}" ${j==Z.i?'aria-current="true"':''} class="${Z.sel[j]!==undefined?'a':''} ${j==Z.i?'c':''}" onclick="Z.i=${j};go()">${j+1}</button>`).join('')}</div><h3 id="zq">${esc(q.prompt)}</h3><div role="group" aria-labelledby="zq">${opts.map(o=>`<button class="pill opt ${Z.sel[Z.i]===o.id?'on':''}" aria-pressed="${Z.sel[Z.i]===o.id}" onclick="Z.sel[Z.i]=${o.id};go()">${esc(o.label)}</button>`).join('')}</div><div class="row"><button id="zb" class="btn" ${Z.i?'':'disabled'} onclick="Z.i--;go()">Back</button><span class="sp"></span>${Z.i<n-1?'<button id="zn" class="btn" onclick="Z.i++;go()">Next</button>':''}<button class="btn p" ${API.qzSubmitting?'disabled':''} onclick="zSubmit()">${API.qzSubmitting?'Submitting…':'Submit quiz'}</button></div></div>`}
if(Z&&Z.done)return`<div class="card"><h1>Quiz complete</h1><p>Score: <b>${Z.ok}/${Z.total||Z.qs.length}</b> · Earned: <b class="ok">+${Z.p} pts</b>${Z.balance!==undefined?` · Balance: <b>${Z.balance} pts</b>`:''}</p><button class="btn p" onclick="Z=null;go()">Back to Quiz Arena</button></div>`;
if(API.qzLoading)return`<h1>Quiz Arena</h1><div class="card mut">Loading quizzes…</div>`;
if(API.qzError)return`<h1>Quiz Arena</h1><div class="card bad"><b>Could not load quizzes</b><p class="mut">${esc(API.qzError)}</p><button class="btn sm" onclick="apiLoadQuizzes()">Retry</button></div>`;
const quizLocked=API.authState==='loading'||API.authState==='error'||(API.authState==='member'&&(API.attLoading||Boolean(API.attError)));
const attBanner=API.authState==='member'&&API.attLoading?`<div class="card mut" style="margin-bottom:12px">Checking your quiz history…</div>`:API.authState==='member'&&API.attError?`<div class="card bad" style="margin-bottom:12px"><b>Could not load quiz history</b><p class="mut">${esc(API.attError)}</p><button class="btn sm" onclick="apiLoadQuizAttempts()">Retry</button></div>`:'';
const cards=API.quizzes.map(qz=>{const att=API.attempts.find(a=>a.quiz_id==qz.id);return`<div class="card"><h3>${esc(qz.title)}</h3><p class="mut">${esc(qz.category)} · ${esc(qz.difficulty)} · ${qz.questionCount||0} questions</p>${att?`<p class="ok">Completed: ${att.score}/${att.total_questions} (+${att.points_awarded} pts)</p>`:`<div class="row"><button class="btn p sm" ${quizLocked?'disabled':''} onclick="zStartQuiz(${qz.id},true)">Timed</button><button class="btn sm" ${quizLocked?'disabled':''} onclick="zStartQuiz(${qz.id},false)">Untimed</button></div>`}</div>`;}).join('')||'<div class="card mut">No quizzes available right now.</div>';
return`<h1>Quiz Arena</h1><p class="mut">Test your skills and earn points.</p>${attBanner}<div class="grid">${cards}</div>`}
const lvl=p=>p>=2000?['Expert',2000]:p>=800?['Contributor',2000]:p>=200?['Learner',800]:['Newcomer',200];
function Pts(){const l=lvl(S.pts);return`<h1>Points and achievements</h1>${S.user?`<div class="card"><div class="stat">${S.pts} points</div><p>Level: <b>${l[0]}</b></p><div class="bg" role="progressbar" aria-valuemin="0" aria-valuemax="${l[1]}" aria-valuenow="${Math.min(S.pts,l[1])}" aria-label="Progress to next level"><b style="width:${Math.min(100,S.pts/l[1]*100)}%"></b></div><p class="mut">${Math.max(0,l[1]-S.pts)} points to the next level</p><div>${badges(DB.cur).map(b=>`<span class="tag">${b}</span>`).join('')}</div></div><h2>History (simulated)</h2><div class="card wrap"><table><tr><th scope="col">Activity</th><th scope="col">Date</th><th scope="col">Points</th></tr>${S.tx.map(t=>`<tr><td>${esc(t.w)}</td><td>${esc(t.d||'')}</td><td class="${t.n>0?'ok':'bad'}">${t.n>0?'+':''}${t.n}</td></tr>`).join('')}</table></div>`:'<div class="card"><p>Create a demo account to get 200 welcome points.</p><button class="btn p" onclick="authForm(\'reg\')">Create account</button></div>'}`}
function Rewards(){
const isMem=API.authState==='member'&&API.me;
const bal=isMem?Number(API.me.balance)||0:0;
const hdr=`<div class="row"><h1 class="sp">Rewards store</h1>${isMem?`<span class="stat">${bal} pts</span>`:'<a class="btn sm p" href="/login">Sign in to redeem</a>'}</div>`;
const banner=API.rwLastResult?`<div class="card ok" style="margin-bottom:12px"><b>Redeemed!</b> Reference: <code>${esc(API.rwLastResult.reference_code||'')}</code>${API.rwLastResult.balance!==undefined?` · New balance: <b>${Number(API.rwLastResult.balance)||0} pts</b>`:''}</div>`:'';
let catalog='';
if(API.rwLoading)catalog='<div class="card mut">Loading rewards…</div>';
else if(API.rwError)catalog=`<div class="card bad"><b>Could not load rewards</b><p class="mut">${esc(API.rwError)}</p><button class="btn sm" onclick="apiLoadRewards()">Retry</button></div>`;
else if(!API.rewards.length)catalog='<div class="card mut">No rewards available right now.</div>';
else catalog=`<div class="grid">${API.rewards.map(r=>{const stk=Number(r.stock)||0,cost=Number(r.point_cost)||0,busy=API.rwRedeemingId!==null,dis=!isMem||stk<=0||busy||bal<cost;return`<div class="card"><h3>${esc(r.title)}</h3><p class="mut">${esc(r.description||'')}</p><div class="row"><b>${cost} pts</b><span class="sp"></span><span class="${stk>0?'ok':'bad'}">${stk>0?stk+' left':'Out of stock'}</span></div><button class="btn p" style="margin-top:8px" ${dis?'disabled':''} onclick="apiRedeemReward(${r.id})">${API.rwRedeemingId===r.id?'Redeeming…':'Redeem'}</button></div>`;}).join('')}</div>`;
let hist='';
if(isMem){
  if(API.redLoading)hist='<h2>Redemption history</h2><div class="card mut">Loading redemption history…</div>';
  else if(API.redError)hist=`<h2>Redemption history</h2><div class="card bad"><b>Could not load redemption history</b><p class="mut">${esc(API.redError)}</p><button class="btn sm" onclick="apiLoadRedemptions()">Retry</button></div>`;
  else hist=`<h2>Redemption history</h2><div class="card">${API.redemptions.map(x=>`<div class="row" style="padding:4px 0"><span class="sp">${esc((x.community_rewards&&x.community_rewards.title)||'Reward #'+x.reward_id)} · ${Number(x.points_spent)||0} pts · <b>${esc(x.status||'issued')}</b></span><code>${esc(x.reference_code||'')}</code></div>`).join('')||'<span class="mut">Nothing redeemed yet.</span>'}</div>`;
}
return hdr+banner+catalog+hist;}
function Lb(){
const myId=API.authState==='member'&&API.me?API.me.userId:null;
const entries=Array.isArray(API.leaderboard&&API.leaderboard.entries)?API.leaderboard.entries:[];
const tabs=chips(['weekly','monthly','all'],S.lb,'(x=>{apiLoadLeaderboard(x)})');
if(API.lbLoading)return`<h1>Leaderboard</h1><p class="mut">Community rankings based on verified contributions.</p>${tabs}<div class="card mut" style="margin-top:12px">Loading leaderboard…</div>`;
if(API.lbError)return`<h1>Leaderboard</h1><p class="mut">Community rankings based on verified contributions.</p>${tabs}<div class="card bad" style="margin-top:12px"><b>Could not load leaderboard</b><p class="mut">${esc(API.lbError)}</p><button class="btn sm" onclick="apiLoadLeaderboard(S.lb)">Retry</button></div>`;
const rows=entries.map(x=>{const me=myId&&x.userId===myId;return`<tr${me?' style="font-weight:800"':''}><td>${x.rank}</td><td>${esc(x.name)}${me?' (you)':''}</td><td><b>${x.points}</b></td></tr>`;}).join('');
return`<h1>Leaderboard</h1><p class="mut">Community rankings based on verified contributions.</p>${tabs}<div class="card wrap" style="margin-top:12px">${rows?`<table><tr><th scope="col">Rank</th><th scope="col">Member</th><th scope="col">Points</th></tr>${rows}</table>`:'<p class="mut">No qualifying contributions for this period yet.</p>'}</div>`}
function Prof(id){const u=usr(id);if(!u)return'<div class="card">Member not found.</div>';const me=isMe(id),mine=vq().filter(q=>q.au==id),as=S.qs_.flatMap(q=>q.ans.filter(a=>a.au==id));
return`<div class="card row"><div class="img" style="width:80px;margin:0" aria-hidden="true">👤</div><div><h1>${esc(u.n)}${me?' (you)':''}</h1><p class="mut">${esc(u.bio)}</p><b>${u.p} points</b> · ${lvl(u.p)[0]}</div></div><div class="grid" style="margin-top:14px"><div class="card"><b>${mine.length}</b> questions</div><div class="card"><b>${as.length}</b> answers</div><div class="card"><b>${as.filter(a=>a.acc).length}</b> accepted</div></div><h2>Badges</h2><div class="card">${badges(id).map(b=>`<span class="tag">${b}</span>`).join('')||'<span class="mut">No badges yet.</span>'}</div>${me?`<h2>Quiz history</h2><div class="card">${S.hist.map(h=>`<div>${hRow(h)}</div>`).join('')||'<span class="mut">None yet.</span>'}</div><h2>Redemptions (demo)</h2><div class="card">${S.red.map(r=>`<div>${esc(r.n)} · ${r.c} pts · ${esc(r.t)}</div>`).join('')||'<span class="mut">None yet.</span>'}</div>`:''}<h2>Questions</h2><div class="grid" style="grid-template-columns:1fr">${mine.map(qRow).join('')||'<div class="card mut">No questions yet.</div>'}</div>`}
// ---- admin (mock) ----
const ATABS=['Overview','Questions','Answers','FAQs','Quizzes','Rewards','Members','Reports','Points'];
const tb=(h,r)=>r.length?`<div class="wrap"><table><tr>${h.map(x=>`<th scope="col">${x}</th>`).join('')}</tr>${r.map(c=>`<tr>${c.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`:'<p class="mut">Nothing here yet.</p>';
const bt=(l,f)=>`<button class="btn sm" onclick="${f}">${l}</button>`;
function Admin(){const t=S.adm,ac=Object.values(DB.accts);let c='';
if(t=='Overview')c=`<div class="grid">${[['Questions',S.qs_.length],['Answers',S.qs_.reduce((a,q)=>a+q.ans.length,0)],['Members',ac.length+5],['Open reports',DB.reports.filter(r=>r.st=='Open').length],['Points awarded',ac.flatMap(a=>a.tx).filter(x=>x.n>0).reduce((a,x)=>a+x.n,0)],['Redemptions',ac.reduce((a,x)=>a+x.red.length,0)]].map(s=>`<div class="card"><div class="stat">${s[1]}</div>${s[0]}</div>`).join('')}</div><p><button class="btn" onclick="conf('Reset all demo data stored in this browser?',A.reset)">Reset demo data</button></p>`;
if(t=='Questions')c=tb(['Question','Author','Status','Actions'],S.qs_.map(q=>[esc(q.t),nm(q.au),q.hidden?'Hidden':q.solved?'Solved':'Open',bt(q.hidden?'Show':'Hide',`A.hideQ(${q.id})`)+' '+bt('Delete',`A.delQ(${q.id})`)]));
if(t=='Answers')c=tb(['Answer','Question','Author','Votes','Actions'],S.qs_.flatMap(q=>q.ans.map(a=>[esc(a.body.slice(0,60)),esc(q.t),nm(a.au),a.v+(a.acc?' ✓':''),bt('Delete',`A.delA(${q.id},${a.id})`)])));
if(t=='FAQs')c=`<div class="card" style="margin-bottom:12px"><label>Question<input id="fq"></label><label>Answer<textarea id="fa" rows="2"></textarea></label><label>Category<select id="fc">${CATS.map(x=>`<option>${x}</option>`).join('')}</select></label><label><input id="fo" type="checkbox" style="width:auto"> Official answer</label> <button class="btn p" onclick="A.faqAdd()">Add FAQ</button></div>`+tb(['Question','Category','Official','Actions'],FAQ.map((f,i)=>[esc(f.q),esc(f.c),f.off?'Yes':'No',bt(f.off?'Unmark':'Mark official',`A.faqTog(${i})`)+' '+bt('Delete',`A.faqDel(${i})`)]));
if(t=='Quizzes')c=tb(['Category','Difficulty','Questions','Status','Actions'],Object.keys(QZ).flatMap(k=>Object.keys(DIFF).map(d=>[k,d,QZ[k][d].length,DB.qzOff[k+'|'+d]?'Disabled':'Enabled',bt(DB.qzOff[k+'|'+d]?'Enable':'Disable',`A.qzTog('${k}|${d}')`)])));
if(t=='Rewards')c=tb(['Reward','Points','Stock','Actions'],RW.map((r,i)=>[r[2],`<input id="rc${i}" type="number" min="0" value="${r[3]}" aria-label="Points for ${r[2]}" style="width:90px;margin:0">`,`<input id="rs${i}" type="number" min="0" value="${r[4]}" aria-label="Stock for ${r[2]}" style="width:80px;margin:0">`,bt('Save',`A.rwSave(${i})`)]));
if(t=='Members')c=tb(['Member','Email','Points','Status','Actions'],[...ac.map(a=>[esc(a.name),esc(a.email),a.pts,a.sus?'Suspended':'Active',bt('Grant +50',`A.grant('${a.id}')`)+' '+bt(a.sus?'Reactivate':'Suspend',`A.sus('${a.id}')`)]),...Object.keys(US).map(id=>[nm(id),'(demo member)',usr(id).p,'Active','—'])]);
if(t=='Reports')c=tb(['Type','Content','By','Reason','Status','Actions'],DB.reports.map(r=>{const o=find(r.t,r.ref);return[r.t=='q'?'Question':'Answer',o?esc((o.t||o.body).slice(0,50)):'(deleted)',nm(r.by),esc(r.why),r.st,r.st=='Open'?bt('Hide content',`A.repAct(${r.id},'hide')`)+' '+bt('Resolve',`A.repAct(${r.id},'ok')`)+' '+bt('Dismiss',`A.repAct(${r.id},'dismiss')`):'—']}));
if(t=='Points')c=`<div class="card" style="margin-bottom:12px"><h3>Point values (mock)</h3><div class="grid">${Object.keys(CFG).map(k=>`<label>${k}<input id="cf_${k}" type="number" min="0" value="${CFG[k]}"></label>`).join('')}</div><button class="btn p" onclick="A.cfgSave()">Save point values</button></div><h3>Recent transactions</h3>`+tb(['Member','Activity','Points'],ac.flatMap(a=>a.tx.map(x=>[esc(a.name),esc(x.w),x.n])).slice(0,15));
return`<h1>Admin dashboard (mock)</h1><p class="mut">Mock data only. Not connected to roles or permissions.</p>${chips(ATABS,t,'(x=>{S.adm=x;go()})')}<div class="card" style="margin-top:12px">${c}</div>`}
// ---- router ----
const NAV=[['home','Home'],['questions','Questions'],['faq','FAQ'],['quizzes','Quizzes'],['leaderboard','Leaderboard'],['rewards','Rewards'],['dashboard','My points'],['admin','Admin (mock)']];
const API={qLoading:false,qError:null,qReqId:0,qOffset:0,dLoading:false,dError:null,dNotFound:false,dReqId:0,detail:{},authState:'loading',me:null,qzLoading:false,qzError:null,qzReqId:0,quizzes:[],attLoading:false,attError:null,attReqId:0,attempts:[],qzSubmitting:false,lbLoading:false,lbError:null,lbReqId:0,leaderboard:{period:'all',entries:[]},rwLoading:false,rwError:null,rwReqId:0,rewards:[],redLoading:false,redError:null,redReqId:0,redemptions:[],rwRedeemingId:null,rwPendingReq:null,rwLastResult:null};
async function apiLoadRewards(){
  const reqId=++API.rwReqId;
  API.rwLoading=true;API.rwError=null;go();
  try{
    const res=await fetch('/api/community?resource=rewards');
    const data=await res.json().catch(()=>({}));
    if(reqId!==API.rwReqId)return;
    if(!res.ok)throw new Error(data.error||`HTTP ${res.status}`);
    API.rewards=Array.isArray(data.rewards)?data.rewards:[];
    API.rwLoading=false;API.rwError=null;go();
  }catch(e){
    if(reqId!==API.rwReqId)return;
    API.rwLoading=false;API.rwError=e.message||'Failed to load rewards';go();
  }
}
async function apiLoadRedemptions(){
  if(API.authState!=='member'){API.redemptions=[];API.redLoading=false;API.redError=null;return;}
  const reqId=++API.redReqId;
  API.redLoading=true;API.redError=null;go();
  try{
    const res=await fetch('/api/community?resource=redemptions',{credentials:'same-origin'});
    if(reqId!==API.redReqId)return;
    if(res.status===401){API.authState='guest';API.me=null;API.redemptions=[];API.redError=null;API.redLoading=false;renderAcct();go();return;}
    const data=await res.json().catch(()=>({}));
    if(!res.ok)throw new Error(data.error||`HTTP ${res.status}`);
    API.redemptions=Array.isArray(data.redemptions)?data.redemptions:[];
    API.redLoading=false;API.redError=null;go();
  }catch(e){
    if(reqId!==API.redReqId)return;
    API.redLoading=false;API.redError=e.message||'Failed to load redemption history';go();
  }
}
async function apiRedeemReward(rewardId){
  if(API.authState!=='member')return toast('Please sign in to redeem rewards.');
  if(API.rwRedeemingId!==null)return;
  const rid=Number(rewardId);
  const clientRequestId=(API.rwPendingReq&&API.rwPendingReq.rewardId===rid)?API.rwPendingReq.clientRequestId:('rwd-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10));
  API.rwPendingReq={rewardId:rid,clientRequestId};
  API.rwRedeemingId=rid;go();
  try{
    const res=await fetch('/api/community',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'redeem',rewardId:rid,clientRequestId})});
    const data=await res.json().catch(()=>({}));
    if(res.status===401){API.rwPendingReq=null;API.authState='guest';API.me=null;API.rwRedeemingId=null;renderAcct();toast('Please sign in to redeem rewards.');go();return;}
    if(!res.ok){if(res.status<500)API.rwPendingReq=null;toast(data.error||'Could not redeem reward.');API.rwRedeemingId=null;go();return;}
    API.rwPendingReq=null;
    API.rwLastResult={rewardId:rid,reference_code:data.reference_code,balance:data.balance};
    toast('Reward redeemed! Ref: '+esc(data.reference_code||''));
    await Promise.all([apiLoadSession(),apiLoadRewards()]);
    API.rwRedeemingId=null;go();
  }catch(e){
    API.rwRedeemingId=null;toast('Network error while redeeming reward.');go();
  }
}
async function apiLoadLeaderboard(period){
  const p=['weekly','monthly','all'].includes(period)?period:(S.lb||'all');
  S.lb=p;
  const reqId=++API.lbReqId;
  API.lbLoading=true;API.lbError=null;go();
  try{
    const res=await fetch('/api/community?resource=leaderboard&period='+encodeURIComponent(p));
    const data=await res.json().catch(()=>({}));
    if(reqId!==API.lbReqId)return;
    if(!res.ok)throw new Error(data.error||`HTTP ${res.status}`);
    API.leaderboard={period:data.period||p,entries:Array.isArray(data.entries)?data.entries:[]};
    API.lbLoading=false;API.lbError=null;go();
  }catch(e){
    if(reqId!==API.lbReqId)return;
    API.lbLoading=false;API.lbError=e.message||'Failed to load leaderboard';go();
  }
}
async function apiLoadSession(){
  API.authState='loading';renderAcct();
  try{
    const res=await fetch('/api/community?resource=me',{credentials:'same-origin'});
    if(res.status===401){API.authState='guest';API.me=null;API.attempts=[];API.attError=null;API.attLoading=false;API.redemptions=[];API.redError=null;API.redLoading=false;renderAcct();go();return;}
    const data=await res.json().catch(()=>({}));
    if(!res.ok)throw new Error(data.error||`HTTP ${res.status}`);
    API.authState='member';API.me=data;renderAcct();
    await Promise.all([apiLoadQuizAttempts(),apiLoadRedemptions()]);
  }catch(e){
    API.authState='error';API.me=null;API.attempts=[];API.attError=null;API.attLoading=false;API.redemptions=[];API.redError=null;API.redLoading=false;renderAcct();go();
  }
}
function renderAcct(){
  const el=document.getElementById('acct');if(!el)return;
  if(API.authState==='loading'){el.innerHTML='<span class="mut">Checking session…</span>';return;}
  if(API.authState==='error'){el.innerHTML='<span class="bad" style="font-size:13px">Session unavailable</span> <button class="btn sm" onclick="apiLoadSession()">Retry</button>';return;}
  if(API.authState==='member'&&API.me){el.innerHTML=`<span class="tag">${esc(API.me.name||'Member')}</span> <span class="tag">${Number(API.me.balance)||0} pts</span>`;return;}
  el.innerHTML='<a class="btn sm p" href="/login">Sign in</a>';
}
function mapApiQuestion(r){return{id:r.id,au:r.author_id,t:r.title||'',body:r.description||'',cat:r.category||'General',tags:Array.isArray(r.tags)?r.tags:[],v:Number(r.voteScore)||0,myVote:Number(r.myVote)||0,bookmarked:Boolean(r.bookmarked),ans:[],solved:Boolean(r.accepted_answer_id),accepted_answer_id:r.accepted_answer_id,ts:r.created_at?new Date(r.created_at).getTime():Date.now(),hidden:r.status==='hidden'}}
function mapApiAnswer(a){return{id:a.id,au:a.author_id,body:a.content||'',v:Number(a.voteScore)||0,myVote:Number(a.myVote)||0,acc:Boolean(a.is_accepted),ts:a.created_at?new Date(a.created_at).getTime():Date.now()}}
async function apiLoadQuestions(offset=0){
  const reqId=++API.qReqId;API.qLoading=true;API.qError=null;API.qOffset=offset;go();
  try{
    const res=await fetch(`/api/community?resource=questions&limit=20&offset=${offset}`);
    const data=await res.json().catch(()=>({}));
    if(reqId!==API.qReqId)return;
    if(!res.ok)throw new Error(data.error||`HTTP ${res.status}`);
    S.qs_=(Array.isArray(data.questions)?data.questions:[]).map(mapApiQuestion);
    API.qLoading=false;go();
  }catch(e){
    if(reqId!==API.qReqId)return;
    API.qLoading=false;API.qError=e.message||'Failed to load questions';S.qs_=[];go();
  }
}
async function apiLoadQuestionDetail(id){
  const reqId=++API.dReqId;API.dLoading=true;API.dError=null;API.dNotFound=false;go();
  try{
    const res=await fetch(`/api/community?resource=question&id=${encodeURIComponent(id)}`);
    const data=await res.json().catch(()=>({}));
    if(reqId!==API.dReqId)return;
    if(res.status===404){API.dLoading=false;API.dNotFound=true;delete API.detail[id];go();return;}
    if(!res.ok)throw new Error(data.error||`HTTP ${res.status}`);
    const q=mapApiQuestion(data.question||{});
    q.ans=(Array.isArray(data.answers)?data.answers:[]).map(mapApiAnswer);
    API.detail[id]=q;API.dLoading=false;go();
  }catch(e){
    if(reqId!==API.dReqId)return;
    API.dLoading=false;API.dError=e.message||'Failed to load question';go();
  }
}
function go(){const h=(location.hash||'#home').slice(1),i=h.indexOf('-'),k=i<0?h:h.slice(0,i),id=i<0?'':h.slice(i+1);
if(k=='question'&&id&&!API.detail[id]&&!API.dLoading&&!API.dError&&!API.dNotFound){apiLoadQuestionDetail(id);return;}
if(k!='quizzes'&&Z){if(Z.done)Z=null;else zPause()}S.view=k;
const V={home:Home,questions:Qs,question:()=>QD(id),ask:Ask,faq:Faq,quizzes:Quiz,leaderboard:Lb,rewards:Rewards,profile:()=>Prof(id),dashboard:Pts,admin:Admin}[k]||Home;
$('#nav').innerHTML=NAV.map(n=>`<a href="#${n[0]}" class="${n[0]==k?'on':''}" ${n[0]==k?'aria-current="page"':''}>${n[1]}</a>`).join('');
renderAcct();
const ae=document.activeElement&&document.activeElement.id,sy=scrollY,same=go.k==h;let html;try{html=V()}catch(e){console.error(e);html='<div class="card"><h3>Something went wrong</h3><p class="mut">Try another page, or reset demo data in Admin.</p></div>'}
$('#app').innerHTML=html;if(k=='quizzes'&&Z&&!Z.done)zRun();
if(same){scrollTo(0,sy);const f=ae&&$('#'+ae);if(f&&!$('#modal').innerHTML)f.focus()}else{scrollTo(0,0);if(go.k!==undefined)$('#app').focus()}go.k=h;save()}
addEventListener('hashchange',()=>{API.dNotFound=false;API.dError=null;go()});apply();apiLoadSession();apiLoadQuestions(0);apiLoadQuizzes();apiLoadLeaderboard('all');apiLoadRewards();
