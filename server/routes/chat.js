const K=require('../data/knowledge.json'),store=require('../store');
const facts=user=>{const s=store.load(),D=s&&s.DB;let t=`School: ${K.school}. Classes ${K.classes.join(', ')}, divisions A and B. Days ${K.days.join(', ')}; periods start ${K.periods.join(', ')}.
Subjects: ${K.subjects.join(', ')}. Exams: ${K.exams}. Grade scale: ${K.grades}. Fees can be paid by UPI to ${K.upi}.
Holidays (MM-DD): ${Object.entries(K.holidays).map(([d,n])=>d+' '+n).join('; ')}.
Upcoming events: ${K.events.map(e=>e.join(' – ')).join('; ')}.
Demo logins: teachers t1–t5 with password demo123; students/parents sign in with class, roll number and access key.`;
 if(D){t+=`\nLatest notices: ${D.notices.slice(0,5).map(n=>n.t+': '+n.b).join(' | ')}.\nTeachers: ${D.teachers.map(x=>x.n+' ('+x.a.map(a=>a[0]).join('/')+')').join(', ')}.`;
  if(user&&user.cls)t+=`\nThe user is ${user.role} of ${user.name}, class ${user.cls}. Today's diary for that class: ${D.diary.filter(d=>d.c==user.cls).slice(0,6).map(d=>d.s+': '+d.t).join(' | ')||'none'}.`}
 return t};
function faq(q){q=q.toLowerCase();const has=(...w)=>w.some(x=>q.includes(x));
 if(has('fee','pay','upi'))return `Fees can be paid by UPI to ${K.upi}. Parents can see dues, pay and download receipts under Student / Parent → Documents & fees.`;
 if(has('holiday','leave','vacation'))return 'School holidays: '+Object.entries(K.holidays).map(([d,n])=>`${n} (${d})`).join(', ')+'.';
 if(has('event','function','exhibition'))return 'Upcoming: '+K.events.map(e=>`${e[1]} on ${e[0]}`).join('; ')+'.';
 if(has('exam','test','grade','mark'))return `Exams follow ${K.exams}. Grades: ${K.grades}.`;
 if(has('time','period','schedule','timetable'))return `Classes run ${K.days.join('–')} with periods at ${K.periods.join(', ')}. Your class timetable is in the Student portal (downloadable as CSV).`;
 if(has('admission','apply','enrol'))return 'Admissions are open on the Public website – fill in the application form and the office will update you by WhatsApp and email.';
 if(has('login','password','sign in'))return 'Teachers: IDs t1–t5, password demo123. Students/parents: class, roll number and the access key from the school office.';
 if(has('attendance','absent'))return 'Attendance is marked daily by teachers; parents get an absence alert automatically. Monthly and yearly reports are in the portals.';
 return 'I can help with fees, holidays, events, exams & grades, timetables, admissions, attendance and logins. Could you rephrase your question?'}
module.exports=async(q,s)=>{const msgs=(q.body.messages||[]).filter(m=>m&&m.content).slice(-12),last=(msgs[msgs.length-1]||{}).content||'';
 if(!process.env.ANTHROPIC_API_KEY)return s.json({reply:faq(last),source:'faq'});
 try{const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':process.env.ANTHROPIC_API_KEY,'anthropic-version':'2023-06-01'},
  body:JSON.stringify({model:process.env.CLAUDE_MODEL||'claude-sonnet-5-5',max_tokens:600,system:'You are the friendly help-desk assistant of Sunrise Valley Public School. Answer briefly using only these facts; if unsure, suggest contacting the school office.\n'+facts(q.body.user),messages:msgs})});
  const j=await r.json();s.json({reply:(j.content||[]).map(c=>c.text||'').join('')||faq(last),source:'ai'})}
 catch(e){s.json({reply:faq(last),source:'faq'})}};
