/* ===== v2 additions: shared services ===== */
const pad=n=>String(n).padStart(2,'0'),dIso=(y,m,d)=>y+'-'+pad(m)+'-'+pad(d),dIm=(y,m)=>new Date(y,m,0).getDate(),hs=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h};
const MN=['January','February','March','April','May','June','July','August','September','October','November','December'];
const HOLD={'01-01':'New Year','01-14':'Makar Sankranti','01-26':'Republic Day','03-04':'Holi','04-14':'Dr Ambedkar Jayanti','05-01':'Maharashtra Day','08-15':'Independence Day','09-14':'Ganesh Chaturthi','10-02':'Gandhi Jayanti','10-20':'Dussehra','11-01':'Kannada Rajyotsava','11-08':'Diwali (Lakshmi Pujan)','11-24':'Guru Nanak Jayanti','12-25':'Christmas'};
/* would this subject put a teacher in two classes at once? returns the reason, or '' */
const clashIn=(c,d,p,sub)=>{const t=tf(c,sub),o=t&&CL.find(x=>x!=c&&tf(x,DB.tt[x][d][p])==t);return o?`${t.n} already teaches Class ${o} in this period`:''};
const holName=i=>HOLD[i.slice(5)]||'',wdy=i=>new Date(i+'T00:00:00Z').getUTCDay(),dayT=i=>{const w=wdy(i);return(w==0||w==6)?'W':holName(i)?'H':''};
const attOn=(s,i)=>{const t=dayT(i);if(t)return t;if(s.ad&&s.ad[i])return s.ad[i];if(i>=TODAY||i<'2025-06-01')return '';const h=hs(s.id+i)%100;return h<92?'P':h<97?'A':'L'};
/* attendance for today, shared by Admin, teachers and parents */
const closedToday=()=>{const t=dayT(TODAY);return t=='H'?holName(TODAY):t=='W'?'weekend':''};
const todayMark=s=>(s.ad&&s.ad[TODAY])||'P';
const markAtt=(s,x)=>{s.ad=s.ad||{};s.ad[TODAY]=x;s.att[19]=x};
/* "Mrs. S. Deshmukh" keeps the full name, "Aarav Patil" becomes "Aarav" */
const callName=n=>/^(Mr|Mrs|Ms|Dr)\./.test(n)?n:n.split(' ')[0];
const ADDR='Main Road, Kalamb, Maharashtra';
const MU='style="color:var(--mu);font-size:12px"';
function msgLog(){return DB.msgs.length?DB.msgs.map(m=>{const r=m.list[0]||{},tx=(r.tx||m.text).replace('{n}',(r.n||'').split(' ')[0]);return `<div class="cd" style="margin-bottom:10px"><b>${E(m.type)}</b> <span class="pl">${m.t}</span><p style="margin:6px 0">${E(tx)}</p><span ${MU}>${E(msgState(m))} · first contact: ${E(r.n||'')} (${E(r.ph||'')}, ${E(r.em||'')})</span><div class="bar" style="margin:8px 0 0">${r.ph?`<a href="https://wa.me/91${encodeURIComponent(r.ph)}?text=${encodeURIComponent(tx)}" target="_blank" rel="noopener"><button class="x sm ok">Open WhatsApp message</button></a>`:''}<a href="mailto:${encodeURIComponent(r.em||'')}?subject=${encodeURIComponent(m.type)}&body=${encodeURIComponent(tx)}"><button class="x sm gh">Open email</button></a></div></div>`}).join(''):'<div class="cd" '+MU+'>No messages yet. Post a diary entry, mark an absence or publish a notice.</div>'}
function greetCard(g,n){return `<div style="background:linear-gradient(135deg,${g.c1},${g.c2});color:#fff;border-radius:16px;padding:22px;text-align:center;font-family:Georgia,serif"><div style="font-size:42px">${g.em}</div><h3 style="margin:6px 0;color:#fff">${E(g.ti.replace('{name}',n))}</h3><p style="font-family:system-ui;opacity:.95;margin:0 0 10px">${E(g.msg)}</p><small style="opacity:.85">— ${E(g.sg)}</small></div>`}
const BF={},EXM={};
Object.assign(window,{D:DB,BF,EXM,TTX:{CL,DY,PT,SUB,tf},sendMsg:(...a)=>sendMsg(...a),msgLog,greetCard,hs,holName,dayT,today:()=>TODAY,closedToday,todayMark,markAtt,attOn,callName,uid,pct,ADDR,ovr:(...a)=>ovr(...a),GS:p=>GS(p),clashIn,api:(...a)=>api(...a),payFee:(...a)=>payFee(...a),login:(...a)=>login(...a),logout:(...a)=>logout(...a),refresh:()=>refresh()});
/* exams: Karnataka/Bengaluru board pattern – FA1-FA4 (20 each), SA1 & SA2 (Theory 80 + Practical 20) */
const EXL=['FA1','FA2','FA3','FA4','SA1','SA2'];
const GS=p=>p>=90?'A+':p>=80?'A':p>=70?'B+':p>=60?'B':p>=50?'C+':p>=40?'C':p>=35?'D':'E',GC=g=>g[0]=='A'?'P':g=='D'?'L':g=='E'?'A':'';
const ovr=(s,b)=>{const e=EXM[s.id][b];return Math.round((e.fa.reduce((a,x)=>a+x,0)+e.s1[0]+e.s1[1]+e.s2[0]+e.s2[1])/280*100)};
const exPct=(s,b,x)=>{const e=EXM[s.id][b];return x=='Overall'?ovr(s,b):x[0]=='F'?Math.round(e.fa[+x[2]-1]/20*100):(x=='SA1'?e.s1:e.s2).reduce((a,y)=>a+y,0)};
const exRead=(s,b,ex,cp)=>{const e=EXM[s.id][b];if(ex[0]=='F')return[e.fa[+ex[2]-1],20];const a=ex=='SA1'?e.s1:e.s2;return cp=='Theory'?[a[0],80]:cp=='Practical'?[a[1],20]:[a[0]+a[1],100]};
const gradeKey=()=>'<p class="mu">Grade scale: A+ 90–100 · A 80–89 · B+ 70–79 · B 60–69 · C+ 50–59 · C 40–49 · D 35–39 · E below 35</p>';
let tex={ex:'FA1',cp:'Total',g:'Overall'};
function exWrite(id,b,v){const s=DB.stu.find(x=>x.id==id);if(!can(s.c,b))return T('Not your class or subject');const e=EXM[id][b],{ex,cp}=tex;v=+v||0;if(ex[0]=='F')e.fa[+ex[2]-1]=Math.max(0,Math.min(20,v));else{const a=ex=='SA1'?e.s1:e.s2;if(cp=='Theory')a[0]=Math.max(0,Math.min(80,v));else if(cp=='Practical')a[1]=Math.max(0,Math.min(20,v))}s.mk[b]=ovr(s,b);T('Marks saved');go()}
