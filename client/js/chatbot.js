/* ===== School assistant chatbot (talks to /api/chat) ===== */
(()=>{const w=document.createElement('div');w.id='cb';w.innerHTML=`<button id="cbB" title="Ask the school assistant">💬</button>
<div id="cbP" hidden><div id="cbH"><b>Sunrise Valley Assistant</b><button id="cbX" aria-label="Close">✕</button></div>
<div id="cbL"></div><div id="cbF"><input id="cbI" placeholder="Ask about fees, timetable, holidays…"><button id="cbS">Send</button></div></div>`;
document.body.appendChild(w);const H=[],L=w.querySelector('#cbL'),I=w.querySelector('#cbI');
const add=(r,t)=>{const d=document.createElement('div');d.className='m '+r;d.textContent=t;L.appendChild(d);L.scrollTop=L.scrollHeight;return d};
const ctx=()=>{const u=typeof TU!=='undefined'&&TU?{role:'teacher',name:TU.n}:typeof SU!=='undefined'&&SU?{role:sr,name:SU.n,cls:SU.c,id:SU.id}:{role:'visitor'};return u};
async function send(){const q=I.value.trim();if(!q)return;I.value='';add('u',q);H.push({role:'user',content:q});const t=add('a','…');
 try{const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:H.slice(-12),user:ctx()})});const j=await r.json();t.textContent=j.reply||'Sorry, something went wrong.';H.push({role:'assistant',content:t.textContent})}
 catch(e){t.textContent='The assistant is offline right now.'}}
w.querySelector('#cbB').onclick=()=>{const p=w.querySelector('#cbP');p.hidden=!p.hidden;if(!p.hidden){if(!L.children.length)add('a','Hi! I can help with admissions, fees, timetables, holidays, events, exams and attendance. What would you like to know?');I.focus()}};
w.querySelector('#cbX').onclick=()=>w.querySelector('#cbP').hidden=true;w.querySelector('#cbS').onclick=send;I.onkeydown=e=>{if(e.key=='Enter')send()}})();
