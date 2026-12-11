const r=require('express').Router(),store=require('../store');
const need=(q,s)=>{if(!store.load())return s.status(404).json({error:'No state yet – open the app once to seed it'});return null};
r.get('/state',(q,s)=>s.json(store.load()||{}));
r.put('/state',(q,s)=>{if(!q.body||!q.body.DB)return s.status(400).json({error:'DB missing'});store.save(q.body);s.json({ok:true})});
r.post('/state/beacon',(q,s)=>{if(q.body&&q.body.DB)store.save(q.body);s.end()});
r.post('/state/reset',(q,s)=>{store.reset();s.json({ok:true})});
/* auth – same rules as the portals (teacher id t1–t5 / demo123; student class + roll + key) */
r.post('/auth/teacher',(q,s)=>{if(need(q,s))return;const t=store.load().DB.teachers.find(x=>x.id==String(q.body.id||'').trim().toLowerCase());
  if(!t||q.body.password!='demo123')return s.status(401).json({error:'Invalid ID or password'});s.json({id:t.id,name:t.n})});
r.post('/auth/student',(q,s)=>{if(need(q,s))return;const st=store.load().DB.stu.find(x=>x.c==+q.body.cls&&x.r==+q.body.roll);
  if(!st||st.key!=String(q.body.key||'').trim())return s.status(401).json({error:'Class, roll number or key is wrong'});s.json({id:st.id,name:st.n,cls:st.c})});
/* read-only REST resources */
const col=k=>(q,s)=>{if(need(q,s))return;s.json(store.load().DB[k])};
r.get('/teachers',col('teachers'));r.get('/notices',col('notices'));r.get('/diary',col('diary'));r.get('/messages',col('msgs'));r.get('/timetable',col('tt'));
r.get('/students',(q,s)=>{if(need(q,s))return;let L=store.load().DB.stu;if(q.query.cls)L=L.filter(x=>x.c==+q.query.cls);s.json(L.map(({key,...x})=>x))});
r.get('/students/:id',(q,s)=>{if(need(q,s))return;const st=store.load().DB.stu.find(x=>x.id==q.params.id);if(!st)return s.sendStatus(404);const{key,...x}=st;s.json({...x,exams:store.load().EXM[st.id]})});
r.post('/chat',require('./chat'));
module.exports=r;
