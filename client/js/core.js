const $=s=>document.querySelector(s),E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const T=m=>{const d=document.createElement('div');d.textContent=m;$('#t').appendChild(d);setTimeout(()=>d.remove(),2600)};
const SUB=['Maths','Science','English','Hindi','Social'],CL=[5,6,7,8],DY=['Mon','Tue','Wed','Thu','Fri'],PT=['9:00','9:45','10:30','11:30','12:15','1:00'],TODAY=new Date().toISOString().slice(0,10);
let sd=11;const rn=n=>(sd=(sd*9301+49297)%233280)/233280*n|0;
const F=["Aarav","Vivaan","Ananya","Diya","Isha","Rohan","Meera","Kabir","Saanvi","Arjun","Riya","Neel","Tara","Yash","Priya"],LN=["Patil","Deshmukh","Sharma","Kulkarni","Jadhav","Shinde","Verma","Joshi","Pawar","More"];
/* ===== shared database used by Teacher and Student/Parent portals ===== */
const DB={teachers:[{id:'t1',n:'Mr. R. Patil',a:[['Maths',[5,6,7,8]]],coord:1},{id:'t2',n:'Ms. N. Joshi',a:[['English',[5,6,7,8]],['Hindi',[5,6]]]},{id:'t3',n:'Mrs. S. Deshmukh',a:[['Science',[5,6,7,8]]]},{id:'t4',n:'Mr. K. Shinde',a:[['Hindi',[7,8]],['Social',[5,6]]]},{id:'t5',n:'Mrs. P. Verma',a:[['Social',[7,8]]]}],
stu:[],tt:{},diary:[],act:{},notices:[{t:'Parent–teacher meeting',b:'Saturday 10 AM – 1 PM in classrooms.',d:TODAY},{t:'Unit test schedule',b:'Unit Test 2 starts next Monday.',d:TODAY}]};
CL.forEach(c=>{DB.tt[c]=DY.map((_,d)=>PT.map((_,p)=>SUB[(d+p+c)%5]));for(let r=1;r<=15;r++){const id='C'+c+'-'+String(r).padStart(2,'0');DB.stu.push({id,n:F[rn(15)]+' '+LN[rn(10)],c,r,key:String(2000+(c*131+r*17)%7000),att:Array.from({length:20},()=>rn(12)?'P':rn(2)?'A':'L'),mk:Object.fromEntries(SUB.map(s=>[s,35+rn(65)]))});DB.act[id]=[{d:TODAY,t:'Joined Science club'}]}});
DB.stu.forEach(s=>s.sc=s.r<=8?'A':'B'); /* divisions: roll 1–8 = A, 9–15 = B */
DB.diary=[{c:5,s:'Maths',d:TODAY,t:'Exercise 4.2 questions 1–10',by:'Mr. R. Patil'},{c:5,s:'English',d:TODAY,t:'Write a paragraph on My Favourite Festival',by:'Ms. N. Joshi'},{c:6,s:'Science',d:TODAY,t:'Draw and label the human heart',by:'Mrs. S. Deshmukh'}];
const tf=(c,s)=>DB.teachers.find(t=>t.a.some(a=>a[0]==s&&a[1].includes(c))),pct=a=>Math.round(a.filter(x=>x!='A').length/a.length*100),avg=m=>Math.round(SUB.reduce((a,s)=>a+m[s],0)/5),gr=p=>p>=90?'A+':p>=75?'A':p>=60?'B':p>=40?'C':'F';
const mo=(t,b,f='')=>{const o=document.createElement('div');o.className='ov';o.onclick=e=>{if(e.target==o)o.remove()};o.innerHTML=`<div class="cd"><h3 style="margin:0 0 8px">${t}</h3>${b}<div class="bar" style="justify-content:flex-end;margin:14px 0 0"><button class="x gh" onclick="this.closest('.ov').remove()">Close</button>${f}</div></div>`;document.body.appendChild(o)};
const tbl=(h,r)=>`<div class="tw"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${r.map(x=>`<tr>${x.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')||'<tr><td colspan="9" class="mu">No records.</td></tr>'}</table></div>`;
const ttGrid=(cell)=>`<div class="tw"><table><tr><th>Period</th>${DY.map(d=>`<th>${d}</th>`).join('')}</tr>${PT.map((t,p)=>`<tr><td><b>P${p+1}</b> <span class="mu">${t}</span></td>${DY.map((_,d)=>`<td class="tt">${cell(d,p)}</td>`).join('')}</tr>`+(p==2?`<tr><td colspan="6" class="br">☕ Break 11:15 – 11:30</td></tr>`:'')).join('')}</table></div>`;
const dots=a=>`<div class="dots">${a.map(x=>`<i class="${x}" title="${x}">${x}</i>`).join('')}</div>`;
/* ===== shell ===== */
let V='pub';const fr={};
function show(v){if(v=='th'){const r=document.documentElement;r.dataset.theme=(r.dataset.theme=='dark'||(!r.dataset.theme&&matchMedia('(prefers-color-scheme:dark)').matches))?'light':'dark';return}V=v;document.querySelectorAll('#sw button[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v==v));const w=$('#vw');w.style.overflow=(v=='pub'||v=='adm')?'hidden':'auto';
if(v=='pub'||v=='adm'){w.innerHTML='';const f=fr[v]||(fr[v]=Object.assign(document.createElement('iframe'),{srcdoc:v=='pub'?PUB:ADM,title:v}));w.appendChild(f)}else{w.innerHTML=v=='tch'?tView():sView()}}
document.querySelectorAll('#sw button[data-v]').forEach(b=>b.onclick=()=>show(b.dataset.v));
const go=()=>show(V);
