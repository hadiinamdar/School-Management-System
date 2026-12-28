const K=require('../data/knowledge.json');
const coming=day=>K.events.filter(e=>e[0]>=day);
const facts=(s,user,day)=>{const D=s&&s.DB;let t=`School: ${K.school}. Classes ${K.classes.join(', ')}, divisions A and B. Days ${K.days.join(', ')}; periods start ${K.periods.join(', ')}.
Subjects: ${K.subjects.join(', ')}. Exams: ${K.exams}. Grade scale: ${K.grades}. Fees can be paid by UPI to ${K.upi}.
Holidays (MM-DD): ${Object.entries(K.holidays).map(([d,n])=>d+' '+n).join('; ')}.
Upcoming events: ${coming(day).map(e=>e.join(' – ')).join('; ')}. Today is ${day}.
Attendance: teachers mark it once every school day; parents get an absence alert; monthly and yearly reports are in the portals.
Login: teachers use their staff ID and password; students/parents sign in with class, roll number and private key. Never give out passwords or keys; the school office provides them.`;
 if(D){t+=`\nLatest notices: ${D.notices.filter(n=>n.pub||(user&&n.por)).slice(0,5).map(n=>n.t+': '+n.b).join(' | ')}.\nTeachers: ${D.teachers.map(x=>x.n+' ('+x.a.map(a=>a[0]).join('/')+')').join(', ')}.`;
  if(user&&user.cls)t+=`\nThe user is the student or parent of ${user.name}, class ${user.cls}. Today's diary for that class: ${D.diary.filter(d=>d.c==user.cls).slice(0,6).map(d=>d.s+': '+d.t).join(' | ')||'none'}.`}
 return t};
/* w matches whole words that start with the keyword, so "marked" in an attendance question no longer means exam marks */
function faq(q,day){q=q.toLowerCase();const has=(...w)=>new RegExp('\\b('+w.join('|')+')').test(q);
 if(has('attendance','absent','absence'))return 'Attendance is marked by teachers every school day. If a student is absent, an absence alert is prepared for the parent. Monthly and yearly reports are in the portals.';
 if(has('fee','pay','upi'))return `Fees can be paid by UPI to ${K.upi}. Parents can see dues, pay and download receipts under Student / Parent → Documents & fees.`;
 if(has('holiday','leave','vacation'))return 'School holidays: '+Object.entries(K.holidays).map(([d,n])=>`${n} (${d})`).join(', ')+'.';
 if(has('event','function','exhibition'))return 'Upcoming: '+coming(day).map(e=>`${e[1]} on ${e[0]}`).join('; ')+'.';
 if(has('exam','test','grade','mark'))return `Exams follow ${K.exams}. Grades: ${K.grades}.`;
 if(has('time','period','schedule','timetable'))return `Classes run ${K.days.join('–')} with periods at ${K.periods.join(', ')}. Your class timetable is in the Student portal (downloadable as CSV).`;
 if(has('admission','apply','enrol'))return 'Admissions are open on the Public website – fill in the application form and track its status there with your Application ID.';
 if(has('login','log in','password','sign in','key'))return 'Teachers sign in with their staff ID and password. Students and parents use class, roll number and the private key from the class teacher. I cannot give out passwords or keys – please ask the school office.';
 return 'I can help with fees, holidays, events, exams & grades, timetables, admissions, attendance and logins. Could you rephrase your question?'}
module.exports=async(b,{s,user,env,day})=>{const msgs=(Array.isArray(b.messages)?b.messages:[]).filter(m=>m&&typeof m.content=='string'&&m.content&&['user','assistant'].includes(m.role)).slice(-12).map(m=>({role:m.role,content:m.content.slice(0,2000)})),last=(msgs[msgs.length-1]||{}).content||'';
 while(msgs.length&&msgs[0].role!='user')msgs.shift();
 if(!env.ANTHROPIC_API_KEY||!msgs.length)return{reply:faq(last,day),source:'faq'};
 try{const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':env.ANTHROPIC_API_KEY,'anthropic-version':'2023-06-01'},
  body:JSON.stringify({model:env.CLAUDE_MODEL||'claude-sonnet-5-5',max_tokens:600,system:'You are the friendly help-desk assistant of Sunrise Valley Public School. Answer briefly using only these facts; if unsure, suggest contacting the school office.\n'+facts(s,user,day),messages:msgs})});
  const j=await r.json(),a=(j.content||[]).map(c=>c.text||'').join('');return{reply:a||faq(last,day),source:a?'ai':'faq'}}
 catch(e){return{reply:faq(last,day),source:'faq'}}};
