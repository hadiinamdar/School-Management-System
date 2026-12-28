const $=s=>document.querySelector(s),E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const T=m=>{const d=document.createElement('div');d.textContent=m;$('#t').appendChild(d);setTimeout(()=>d.remove(),2600)};
const SUB=['Maths','Science','English','Hindi','Social'],CL=[5,6,7,8],DY=['Mon','Tue','Wed','Thu','Fri'],PT=['9:00','9:45','10:30','11:30','12:15','1:00'],_d=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});
let TODAY=_d(); /* school date in India; replaced by the server date on every load */
/* ===== data for the open portal; filled by sync.js from the server ===== */
const DB={teachers:[],stu:[],tt:{},diary:[],act:{},notices:[],msgs:[],ap:[],en:[],py:[],events:[]};
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const tf=(c,s)=>DB.teachers.find(t=>t.a.some(a=>a[0]==s&&a[1].includes(c))),pct=a=>Math.round(a.filter(x=>x!='A').length/a.length*100),avg=m=>Math.round(SUB.reduce((a,s)=>a+m[s],0)/5),gr=p=>GS(p); /* one grade scale everywhere (services.js) */
/* redraw while typing in a search box, keeping the cursor where it was */
const typing=(el,draw)=>{const p=el.selectionStart;draw();const n=$('.bar input');if(n){n.focus();n.setSelectionRange(p,p)}};
const mo=(t,b,f='')=>{const o=document.createElement('div');o.className='ov';o.onclick=e=>{if(e.target==o)o.remove()};o.innerHTML=`<div class="cd"><h3 style="margin:0 0 8px">${t}</h3>${b}<div class="bar" style="justify-content:flex-end;margin:14px 0 0"><button class="x gh" onclick="this.closest('.ov').remove()">Close</button>${f}</div></div>`;document.body.appendChild(o)};
const tbl=(h,r)=>`<div class="tw"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${r.map(x=>`<tr>${x.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')||'<tr><td colspan="9" class="mu">No records.</td></tr>'}</table></div>`;
const ttGrid=(cell)=>`<div class="tw"><table><tr><th>Period</th>${DY.map(d=>`<th>${d}</th>`).join('')}</tr>${PT.map((t,p)=>`<tr><td><b>P${p+1}</b> <span class="mu">${t}</span></td>${DY.map((_,d)=>`<td class="tt">${cell(d,p)}</td>`).join('')}</tr>`+(p==2?`<tr><td colspan="6" class="br">☕ Break 11:15 – 11:30</td></tr>`:'')).join('')}</table></div>`;
const dots=a=>`<div class="dots">${a.map(x=>`<i class="${x}" title="${x}">${x}</i>`).join('')}</div>`;
/* ===== shell ===== */
let V='pub';const fr={};
function render(v){const w=$('#vw');w.style.overflow=(v=='pub'||v=='adm')?'hidden':'auto';
if(v=='pub'||v=='adm'){const f=fr[v]=Object.assign(document.createElement('iframe'),{srcdoc:v=='pub'?PUB:ADM,title:v});f.onload=()=>applyTheme();w.replaceChildren(f)}else w.innerHTML=v=='tch'?tView():sView()}
let turn=0;
async function show(v){const me=++turn;V=v;document.querySelectorAll('#sw button[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v==v));
await flush();try{await loadState(v)}catch(e){if(me==turn)$('#vw').innerHTML=`<div class="lgn"><div class="cd">${E(e.message)}<br><br><button class="x" onclick="show(V)">Try again</button></div></div>`;return}if(me==turn)render(v)}
document.querySelectorAll('#sw button[data-v]').forEach(b=>b.onclick=()=>show(b.dataset.v));
const go=()=>render(V);
