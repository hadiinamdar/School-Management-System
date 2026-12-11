/* ===== v2 additions: shared services ===== */
const pad=n=>String(n).padStart(2,'0'),dIso=(y,m,d)=>y+'-'+pad(m)+'-'+pad(d),dIm=(y,m)=>new Date(y,m,0).getDate(),hs=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h};
const MN=['January','February','March','April','May','June','July','August','September','October','November','December'];
const HOLD={'01-01':'New Year','01-14':'Makar Sankranti','01-26':'Republic Day','03-04':'Holi','04-14':'Dr Ambedkar Jayanti','05-01':'Maharashtra Day','08-15':'Independence Day','09-14':'Ganesh Chaturthi','10-02':'Gandhi Jayanti','10-20':'Dussehra','11-01':'Kannada Rajyotsava','11-08':'Diwali (Lakshmi Pujan)','11-24':'Guru Nanak Jayanti','12-25':'Christmas'};
const holName=i=>HOLD[i.slice(5)]||'',wdy=i=>new Date(i+'T00:00:00Z').getUTCDay(),dayT=i=>{const w=wdy(i);return(w==0||w==6)?'W':holName(i)?'H':''};
const attOn=(s,i)=>{const t=dayT(i);if(t)return t;if(i>TODAY||i<'2025-06-01')return '';if(i==TODAY)return s.att[19];const h=hs(s.id+i)%100;return h<92?'P':h<97?'A':'L'};
DB.msgs=[];
DB.stu.forEach(s=>{s.pn=s.n.split(' ')[1]+' (Parent)';s.ph='98'+String(10000000+hs(s.id)%89999999);s.em=s.n.split(' ')[0].toLowerCase()+s.r+'.parent@example.com'});
DB.teachers.forEach((t,i)=>{t.ph='97'+String(20000000+i*1111111);t.em=t.id+'@sunrisevalley.example'});
function sendMsg(type,list,text,ch){DB.msgs.unshift({t:new Date().toLocaleString('en-IN'),type,text,ch:ch||['WhatsApp','Email'],n:list.length,list:list.slice(0,300).map(x=>({n:x.n,ph:x.ph,em:x.em,tx:x.tx}))})}
const MU='style="color:var(--mu);font-size:12px"';
function msgLog(){return DB.msgs.length?DB.msgs.map(m=>{const r=m.list[0]||{},tx=(r.tx||m.text).replace('{n}',(r.n||'').split(' ')[0]);return `<div class="cd" style="margin-bottom:10px"><b>${E(m.type)}</b> <span class="pl">${m.t}</span><p style="margin:6px 0">${E(tx)}</p><span ${MU}>Sent to ${m.n} recipient(s) via ${m.ch.join(' + ')} · first: ${E(r.n||'')} (${r.ph||''}, ${E(r.em||'')})</span><div class="bar" style="margin:8px 0 0">${r.ph?`<a href="https://wa.me/91${r.ph}?text=${encodeURIComponent(tx)}" target="_blank" rel="noopener"><button class="x sm ok">Open WhatsApp message</button></a>`:''}<a href="mailto:${r.em||''}?subject=${encodeURIComponent(m.type)}&body=${encodeURIComponent(tx)}"><button class="x sm gh">Open email</button></a></div></div>`}).join(''):'<div class="cd" '+MU+'>No messages sent yet. Post a diary entry, mark an absence or publish a notice.</div>'}
function greetCard(g,n){return `<div style="background:linear-gradient(135deg,${g.c1},${g.c2});color:#fff;border-radius:16px;padding:22px;text-align:center;font-family:Georgia,serif"><div style="font-size:42px">${g.em}</div><h3 style="margin:6px 0;color:#fff">${E(g.ti.replace('{name}',n))}</h3><p style="font-family:system-ui;opacity:.95;margin:0 0 10px">${E(g.msg)}</p><small style="opacity:.85">— ${E(g.sg)}</small></div>`}
const BF={st:{},nm:{},docs:{},newApps:[],subs:[],lv:{},auto:true,bd:[{n:'Aarav Patil',k:'Student · Class 5',ty:'s'},{n:'Isha Kulkarni',k:'Student · Class 3',ty:'s'},{n:'Mrs. S. Deshmukh',k:'Teacher · Science',ty:'t'}],gr:{
'Birthday':{ti:'Happy Birthday, {name}! 🎂',msg:'Wishing you a day full of joy, laughter and success. Your school family is proud of you!',em:'🎂',c1:'#D6A84F',c2:'#2457A7',sg:'Principal & Staff, Sunrise Valley Public School'},
'Sports achievement':{ti:'Congratulations, {name}! 🏆',msg:'Your outstanding performance in sports has made the whole school proud. Keep going for gold!',em:'🏆',c1:'#2f8f5b',c2:'#142B4A',sg:'Sports Department, Sunrise Valley Public School'},
'Annual Day':{ti:'Well done, {name}! 🎭',msg:'Thank you for a brilliant performance at our Annual Day celebration.',em:'🎭',c1:'#a8527a',c2:'#142B4A',sg:'Principal, Sunrise Valley Public School'},
'Custom':{ti:'Dear {name} ✨',msg:'Write your own message here.',em:'✨',c1:'#7a5ac8',c2:'#142B4A',sg:'Sunrise Valley Public School'}}};
Object.assign(window,{D:DB,BF,TTX:{CL,DY,PT,SUB,tf},sendMsg,msgLog,greetCard,hs,holName,dayT});
/* exams: Karnataka/Bengaluru board pattern – FA1-FA4 (20 each), SA1 & SA2 (Theory 80 + Practical 20) */
const EXL=['FA1','FA2','FA3','FA4','SA1','SA2'],EXM={};
DB.stu.forEach(s=>{EXM[s.id]={};SUB.forEach(b=>{const q=k=>Math.max(.15,Math.min(1,s.mk[b]/100+((hs(s.id+b+k)%21)-10)/100));EXM[s.id][b]={fa:[1,2,3,4].map(k=>Math.round(20*q(k))),s1:[Math.round(80*q(5)),Math.round(20*q(6))],s2:[Math.round(80*q(7)),Math.round(20*q(8))]}})});
const GS=p=>p>=90?'A+':p>=80?'A':p>=70?'B+':p>=60?'B':p>=50?'C+':p>=40?'C':p>=35?'D':'E',GC=g=>g[0]=='A'?'P':g=='D'?'L':g=='E'?'A':'';
const ovr=(s,b)=>{const e=EXM[s.id][b];return Math.round((e.fa.reduce((a,x)=>a+x,0)+e.s1[0]+e.s1[1]+e.s2[0]+e.s2[1])/280*100)};
const exPct=(s,b,x)=>{const e=EXM[s.id][b];return x=='Overall'?ovr(s,b):x[0]=='F'?Math.round(e.fa[+x[2]-1]/20*100):(x=='SA1'?e.s1:e.s2).reduce((a,y)=>a+y,0)};
const exRead=(s,b,ex,cp)=>{const e=EXM[s.id][b];if(ex[0]=='F')return[e.fa[+ex[2]-1],20];const a=ex=='SA1'?e.s1:e.s2;return cp=='Theory'?[a[0],80]:cp=='Practical'?[a[1],20]:[a[0]+a[1],100]};
const gradeKey=()=>'<p class="mu">Grade scale: A+ 90–100 · A 80–89 · B+ 70–79 · B 60–69 · C+ 50–59 · C 40–49 · D 35–39 · E below 35</p>';
let tex={ex:'FA1',cp:'Total',g:'Overall'};
function exWrite(id,b,v){const s=DB.stu.find(x=>x.id==id);if(!can(s.c))return T('Not your class');const e=EXM[id][b],{ex,cp}=tex;v=+v||0;if(ex[0]=='F')e.fa[+ex[2]-1]=Math.max(0,Math.min(20,v));else{const a=ex=='SA1'?e.s1:e.s2;if(cp=='Theory')a[0]=Math.max(0,Math.min(80,v));else if(cp=='Practical')a[1]=Math.max(0,Math.min(20,v))}s.mk[b]=ovr(s,b);T('Marks saved');go()}
