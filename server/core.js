/* All server rules in one place: who may sign in, see, and change what.
   Used by server.js (Node) and worker/index.js (Cloudflare).
   store = { state, save() }  ·  handle() returns { status, json } */
const { randomBytes, createHash, timingSafeEqual } = require('crypto');
const OPS = require('../client/js/ops.js'), K = require('./data/knowledge.json'), chat = require('./routes/chat');
const { build, clash, newId, VERSION } = require('./seed'), notify = require('./notify');
const TZ = 'Asia/Kolkata', SESSION_H = 12, CLS = ['Nursery', 'UKG', ...Array.from({ length: 8 }, (_, i) => 'Class ' + (i + 1))];
const DOCS = ['Birth certificate', 'Previous marksheet', 'Leaving certificate', 'Photograph', 'Parent ID'];
const EMAIL = /^[^\s@"'<>`]+@[^\s@"'<>`]+\.[a-z0-9-]{2,}$/i;

class Stop extends Error { constructor(status, error) { super(error); this.status = status } }
const stop = (s, e) => { throw new Stop(s, e) };
const today = env => env.SCHOOL_TODAY || new Date().toLocaleDateString('en-CA', { timeZone: TZ });
const now = () => new Date().toLocaleString('en-IN', { timeZone: TZ });
const wd = i => new Date(i + 'T00:00:00Z').getUTCDay();
const closed = i => wd(i) == 0 || wd(i) == 6 ? 'weekend' : K.holidays[i.slice(5)] || '';
const sha = s => createHash('sha256').update(String(s)).digest(), eq = (a, b) => timingSafeEqual(sha(a), sha(b));
const txt = (v, max, name) => { v = String(v == null ? '' : v).trim(); if (!v && name) stop(400, name + ' is required'); if (v.length > max) stop(400, (name || 'Text') + ' is too long'); return v };

/* ---------- start-up and day change ---------- */
function prepare(store, env) {
  const t = today(env); let s = store.state, ch = false;
  if (!s || s.v != VERSION) { s = store.state = build(t, s); ch = true }
  if (s.day != t) {
    let n = 0; if (s.day < t) for (const d = new Date(s.day + 'T00:00:00Z'); ;) { d.setUTCDate(d.getUTCDate() + 1); const i = d.toISOString().slice(0, 10); if (i > t || n > 19) break; if (!closed(i)) n++ }
    if (n) s.DB.stu.forEach(x => x.att = [...x.att, ...Array(n).fill('P')].slice(-20));
    s.day = t; ch = true;
  }
  return ch;
}

/* ---------- sign-in ---------- */
const tries = new Map();
function limit(key, max, mins) {
  const n = Date.now(), e = tries.get(key);
  if (!e || e.t < n) { if (tries.size > 5000) tries.clear(); tries.set(key, { c: 1, t: n + mins * 6e4 }); return }
  if (++e.c > max) stop(429, 'Too many tries. Please wait ' + mins + ' minutes.');
}
function login(kind, b, s, env, ip) {
  let user, id = String(kind == 'student' ? b.cls + '/' + b.roll : b.id || '').trim().toLowerCase(), key = 'login:' + kind + ':' + ip + ':' + id;
  limit(key, 8, 10);
  if (kind == 'admin') {
    const pw = { admin: env.ADMIN_PASSWORD || 'demo123', teacher: env.ADMIN_TEACHER_PASSWORD || 'demo123' };
    if (Object.hasOwn(pw, id) && eq(b.password || '', pw[id])) user = id == 'admin' ? { role: 'admin', id, name: 'Demo Admin' } : { role: 'marker', id: 'marker', name: 'Demo Teacher' };
  } else if (kind == 'teacher') {
    const t = s.DB.teachers.find(x => x.id == id);
    if (t && eq(b.password || '', env.TEACHER_PASSWORD || 'demo123')) user = { role: 'teacher', id: t.id, name: t.n };
  } else if (kind == 'student') {
    const x = s.DB.stu.find(x => x.key && x.c == +b.cls && x.r == +b.roll);
    if (x && eq(String(b.key || '').trim(), x.key)) user = { role: 'student', id: x.id, name: x.n, cls: x.c };
  }
  if (!user) stop(401, kind == 'student' ? 'Class, roll number or private key is incorrect' : 'Invalid ID or password');
  tries.delete(key);
  const token = randomBytes(24).toString('hex'), t = Date.now();
  Object.keys(s.sess).forEach(k => { if (s.sess[k].x < t) delete s.sess[k] });
  s.sess[sha(token).toString('hex')] = { u: user, x: t + SESSION_H * 36e5 };
  return { token, user };
}
const who = (s, token) => { if (!token) return null; const e = s.sess[sha(token).toString('hex')]; return e && e.x > Date.now() ? e.u : null };

/* ---------- what each person can see ---------- */
const base = (s, env) => ({ today: today(env), DB: { events: K.events.map(e => [...e]) } });
const pick = (o, ...drop) => { const x = { ...o }; drop.forEach(k => delete x[k]); return x };
const names = s => s.DB.teachers.map(t => pick(t, 'ph', 'em'));
const taught = t => new Set(t.a.flatMap(a => a[1])), teaches = (t, c, b) => t.a.some(a => a[0] == b && a[1].includes(+c));
function publicView(s, env) {
  const v = base(s, env);
  v.DB.notices = s.DB.notices.filter(n => n.pub).map(n => ({ id: n.id, cat: n.cat, t: n.t, b: n.b, p: n.p, d: n.d }));
  v.BF = { gr: { Birthday: s.BF.gr.Birthday }, bd: s.BF.bd }; v.EXM = {}; return v;
}
function view(s, u, env) {
  const v = base(s, env), D = s.DB; v.user = u;
  if (u.role == 'admin') { Object.assign(v.DB, D); v.EXM = s.EXM; v.BF = s.BF; return v }
  if (u.role == 'marker') {
    Object.assign(v.DB, { teachers: names(s), stu: D.stu.map(x => pick(x, 'key', 'd', 'ph', 'em', 'pa')), tt: D.tt, notices: D.notices.filter(n => n.por), diary: [], act: {}, msgs: [], ap: [], en: [], py: [] });
    v.EXM = s.EXM; v.BF = { lv: {}, subs: [], bd: [], gr: s.BF.gr, pol: s.BF.pol }; return v;
  }
  if (u.role == 'teacher') {
    const t = D.teachers.find(x => x.id == u.id), C = taught(t), stu = D.stu.filter(x => C.has(x.c)), mine = o => Object.fromEntries(stu.map(x => [x.id, o[x.id]]).filter(x => x[1]));
    Object.assign(v.DB, { teachers: names(s), stu: stu.map(x => pick(x, 'd', 'ph', 'em', 'pa')), tt: D.tt, diary: D.diary.filter(d => C.has(d.c)), act: mine(D.act), notices: D.notices.filter(n => n.por), msgs: D.msgs.filter(m => m.by == u.id) });
    v.EXM = mine(s.EXM); v.BF = { subs: s.BF.subs.filter(x => x.to == t.n) }; return v;
  }
  const x = D.stu.find(x => x.id == u.id) || stop(401, 'Please sign in again');
  Object.assign(v.DB, { teachers: names(s), stu: [pick(x, 'key')], tt: { [x.c]: D.tt[x.c] }, diary: D.diary.filter(d => d.c == x.c), act: { [x.id]: D.act[x.id] }, notices: D.notices.filter(n => n.por), py: D.py.filter(p => p.s == x.id), msgs: [] });
  v.EXM = { [x.id]: s.EXM[x.id] }; v.BF = {}; return v;
}

/* ---------- what each person can change ---------- */
const mark = (v, max) => typeof v == 'number' && v >= 0 && v <= max, isAtt = v => ['P', 'A', 'L'].includes(v);
function check(s, u, op, day) {
  if (!op || !Array.isArray(op.p) || !['set', 'add', 'del'].includes(op.o)) stop(400, 'Bad change');
  const p = op.p.map(String), [a, b, c, d, e] = p, no = () => stop(403, 'You are not allowed to change this');
  if (op.o == 'add' && (!op.v || typeof op.v != 'object' || !/^[\w-]{1,40}$/.test(op.v.id))) stop(400, 'Bad record');
  const st = a == 'DB' && b == 'stu' && c ? s.DB.stu.find(x => '#' + x.id == c) : a == 'EXM' ? s.DB.stu.find(x => x.id == b) : null;
  /* value rules, for everyone */
  if (st && a == 'DB' && d == 'ad') {
    if (p.length != 5 || e != day) stop(403, 'Attendance can be marked only for today');
    if (closed(day)) stop(403, 'School is closed today (' + closed(day) + ')');
    if (op.o == 'set' && !isAtt(op.v)) stop(400, 'Bad attendance mark');
  }
  if (st && a == 'DB' && d == 'att' && !(op.o == 'set' && p.length == 4 && Array.isArray(op.v) && op.v.length == 20 && op.v.every(isAtt))) stop(400, 'Bad attendance');
  if (st && a == 'DB' && d == 'mk' && !(op.o == 'set' && p.length == 5 && mark(op.v, 100))) stop(400, 'Marks must be 0–100');
  if (st && a == 'EXM' && p.length > 2) {
    const ok = op.o == 'set' && p.length == 4 && Array.isArray(op.v) && (d == 'fa' ? op.v.length == 4 && op.v.every(x => mark(x, 20)) : ['s1', 's2'].includes(d) && op.v.length == 2 && mark(op.v[0], 80) && mark(op.v[1], 20));
    if (!ok) stop(400, 'Marks are outside the allowed range');
  }
  if (a == 'DB' && b == 'tt' && !(op.o == 'set' && p.length == 4 && Array.isArray(op.v) && op.v.length == 6 && op.v.every(x => K.subjects.includes(x)))) stop(400, 'Choose one of the listed subjects');
  if (u.role == 'admin') {
    if (a == 'DB' && ['stu', 'notices', 'diary', 'act', 'tt', 'ap', 'en'].includes(b) && p.length >= (op.o == 'add' ? 2 : 3)) { if (d == 'd' && b == 'stu') no(); return }
    if (a == 'EXM' && p.length >= 2) return;
    if (a == 'BF' && ['gr', 'auto', 'subs', 'lv', 'pol'].includes(b)) return;
    no();
  }
  if (u.role == 'marker') { if (st && a == 'DB' && (d == 'ad' || d == 'att' || (d == 'mk' && !s.EXM[st.id]))) return; no() }
  if (u.role != 'teacher') no();
  const t = s.DB.teachers.find(x => x.id == u.id), C = taught(t);
  if (st && a == 'DB' && C.has(st.c)) { if (d == 'ad' || d == 'att') return; if (d == 'mk' && teaches(t, st.c, e)) return }
  if (st && a == 'EXM' && p.length == 4 && teaches(t, st.c, c)) return;
  if (a == 'DB' && b == 'act' && op.o == 'set' && p.length == 3 && Array.isArray(op.v)) { const x = s.DB.stu.find(x => x.id == c); if (x && C.has(x.c)) return }
  if (a == 'DB' && b == 'diary') { if (op.o == 'add' && p.length == 2 && op.v.by == t.n && teaches(t, op.v.c, op.v.s)) return; if (op.o == 'del' && p.length == 3 && s.DB.diary.some(x => '#' + x.id == c && x.by == t.n)) return }
  if (a == 'DB' && b == 'notices' && op.o == 'add' && p.length == 2 && !op.v.pub) return;
  if (a == 'DB' && b == 'tt' && t.coord) return;
  no();
}
function patch(store, u, ops, day) {
  if (!Array.isArray(ops) || ops.length > 5000) stop(400, 'Bad change list');
  ops.forEach(op => check(store.state, u, op, day));
  const T = store.state.DB.tt, copy = ops.some(o => o.p[1] == 'tt') && JSON.parse(JSON.stringify(T));
  if (copy) { const c = { DB: { tt: copy } }; ops.filter(o => o.p[1] == 'tt').forEach(o => OPS.apply(c, o)); const x = clash(store.state.DB.teachers, copy); if (x) stop(409, x) }
  let done = 0; ops.forEach(op => { if (OPS.apply(store.state, op)) done++ }); return done;
}

/* ---------- messages to parents and teachers ---------- */
const addMsg = (s, env, m, people) => {
  const msg = { id: newId('m'), t: now(), n: people.length, ...m, list: people.slice(0, 3).map(r => ({ n: r.n, ph: r.ph, em: r.em, tx: r.tx })) };
  notify.queue(s, env, msg, people); s.DB.msgs.unshift(msg); s.DB.msgs.splice(200); return msg;
};
function message(s, u, b, env) {
  const D = s.DB, type = txt(b.type, 80, 'Type'), text = txt(b.text, 1500), t = u.role == 'teacher' && D.teachers.find(x => x.id == u.id);
  const ch = ['WhatsApp', 'Email'].filter(c => !Array.isArray(b.ch) || b.ch.includes(c)); if (!ch.length) stop(400, 'Choose a channel');
  const parent = (x, tx) => ({ id: x.id, n: x.pa, ph: x.ph, em: x.em, tx: (tx || text).replace('{n}', x.n.split(' ')[0]) });
  if (u.role == 'student') {
    if (!['Scorecard', 'Payment receipt', 'Bonafide'].includes(type)) stop(403, 'Not allowed'); limit('doc:' + u.id, 20, 60);
    const x = D.stu.find(x => x.id == u.id);
    return addMsg(s, env, { type, ch, by: u.id, text }, [parent(x, `Dear Parent, the ${type.toLowerCase()} you asked for (${x.n}, Class ${x.c}) can be downloaded from the parent portal → Documents. – ${K.school}`)]);
  }
  let to = [];
  if (type == 'Absence alert') {
    const day = today(env); if (closed(day)) stop(403, 'School is closed today (' + closed(day) + ')');
    const told = new Set(D.msgs.filter(m => m.type == type && m.day == day).flatMap(m => m.ids));
    to = (b.to || []).map(i => D.stu.find(x => x.id == i)).filter(x => x && x.ad[day] == 'A' && !told.has(x.id) && (!t || taught(t).has(x.c)));
    if (!to.length) return { none: 1 };
    return addMsg(s, env, { type, ch, by: u.id, text, day, ids: to.map(x => x.id) }, to.map(x => parent(x)));
  }
  if (u.role == 'marker') stop(403, 'Not allowed');
  (Array.isArray(b.to) ? b.to : []).slice(0, 2000).forEach(r => {
    const id = typeof r == 'string' ? r : r && r.id, tx = r && r.tx ? txt(r.tx, 1500) : '';
    if (id == 'parents') return to.push(...D.stu.map(x => parent(x))); if (id == 'teachers') return to.push(...D.teachers.map(x => ({ n: x.n, ph: x.ph, em: x.em })));
    const x = D.stu.find(x => x.id == id); if (x && (!t || taught(t).has(x.c))) return to.push(parent(x, tx));
    const q = D.teachers.find(x => x.id == id); if (q) return to.push({ n: q.n, ph: q.ph, em: q.em, tx });
    if (u.role == 'admin' && r && r.n) to.push({ n: txt(r.n, 80), ph: txt(r.ph, 15), em: txt(r.em, 120), tx });
  });
  if (!to.length) stop(400, 'No one to send to');
  return addMsg(s, env, { type, ch, by: u.id, text }, to);
}

/* ---------- public forms ---------- */
const ageOn = (dob, on) => +on.slice(0, 4) - +dob.slice(0, 4) - (dob.slice(5) > on.slice(5) ? 1 : 0);
function application(s, b, env) {
  const n = txt(b.name, 80, 'Student name'), dob = txt(b.dob, 10, 'Date of birth'), cls = String(b.cls), t = today(env);
  if (!/^\d{4}-\d\d-\d\d$/.test(dob) || isNaN(Date.parse(dob)) || dob >= t) stop(400, 'Date of birth must be in the past');
  if (!CLS.includes(cls)) stop(400, 'Choose a class');
  const min = cls == 'Nursery' ? 3 : cls == 'UKG' ? 5 : 6; if (ageOn(dob, '2026-03-31') < min) stop(400, `${cls} needs age ${min}+ on 31 March 2026`);
  const ph = String(b.ph || '').trim(), em = String(b.em || '').trim();
  if (!/^\d{10}$/.test(ph)) stop(400, 'Enter a 10-digit number'); if (!EMAIL.test(em)) stop(400, 'Enter a valid email');
  const num = Math.max(200, ...s.DB.ap.map(a => +a.id.split('-').pop() || 0)) + 1, m = /^Class (\d)$/.exec(cls);
  const a = { id: 'BFIS-2026-' + num, n, c: m ? +m[1] : cls, p: txt(b.par, 80, 'Parent name'), ph, em, dob, gen: ['Female', 'Male', 'Other'].includes(b.gen) ? b.gen : '', prev: txt(b.prev, 120), ad: txt(b.ad, 300), s: 'Submitted', v: 0, rm: [], docs: [], hist: [], d: t };
  const tx = `Dear ${a.p}, we have received the admission application ${a.id} for ${n}. Track it anytime on our website. – ${K.school}`;
  a.hist.push({ t: now(), tx }); s.DB.ap.unshift(a); addMsg(s, env, { type: 'Admission update', ch: ['WhatsApp', 'Email'], by: 'system', text: tx }, [{ n: a.p, ph, em, tx }]);
  return { id: a.id };
}
const track = a => ({ id: a.id, n: a.n.split(' ').map((x, i) => i ? x[0] + '.' : x).join(' '), s: a.s, docs: a.docs.map(d => ({ type: d.type, name: d.name, ok: d.ok })), hist: a.hist.map(h => ({ t: h.t, tx: h.tx.replaceAll(a.n, a.n.split(' ')[0]) })) });

/* ---------- routes ---------- */
async function handle({ method, path, query = {}, body, token, ip = '-', env, store }) {
  try {
    let dirty = false; if (prepare(store, env)) await store.save(); const s = store.state, u = who(s, token), D = s.DB, b = body && typeof body == 'object' ? body : {}, r = method + ' ' + path, day = today(env);
    const need = (...roles) => { if (!u) stop(401, 'Please sign in'); if (roles.length && !roles.includes(u.role)) stop(403, 'You are not allowed to do this') };
    const ok = async json => { if (dirty) await store.save(); return { status: 200, json } }, saved = json => { dirty = true; return ok(json) };
    const p = path.split('/').filter(Boolean);
    if (r == 'GET /public') return ok(publicView(s, env));
    if (p[0] == 'auth' && method == 'POST' && ['admin', 'teacher', 'student'].includes(p[1])) return saved(login(p[1], b, s, env, ip));
    if (r == 'POST /logout') { if (u) delete s.sess[sha(token).toString('hex')]; return saved({ ok: true }) }
    if (r == 'GET /state') { need(); return ok(view(s, u, env)) }
    if (r == 'PATCH /state') { need('admin', 'marker', 'teacher'); return saved({ ok: true, done: patch(store, u, b.ops, day) }) }
    if (r == 'POST /state/reset') { need('admin'); store.state = build(day); await store.save(); return { status: 200, json: { ok: true } } }
    if (r == 'POST /messages') { need(); return saved(message(s, u, b, env)) }
    if (r == 'POST /payments') {
      need('admin'); const x = D.stu.find(x => x.id == b.id) || stop(404, 'Student not found'), a = Number(b.amount);
      if (!Number.isInteger(a) || a < 1 || a > x.d) stop(400, 'Enter an amount between 1 and ' + x.d); if (!['Cash', 'UPI', 'Cheque', 'Card'].includes(b.mode)) stop(400, 'Choose a payment mode');
      x.d -= a; const no = 'RC-' + (Math.max(1000, ...D.py.map(q => +q.r.slice(3))) + 1), rec = { id: no, r: no, s: x.id, a, m: b.mode, d: day, t: 'School fee' }; D.py.push(rec);
      const tx = `Dear ${x.pa}, we received ₹${a} (${b.mode}) towards ${x.n}'s fees. Receipt ${no}, date ${day}. Balance due: ₹${x.d}. Download the receipt anytime from the parent portal → Documents. – ${K.school}`;
      addMsg(s, env, { type: 'Payment receipt', ch: ['WhatsApp', 'Email'], by: u.id, text: tx }, [{ n: x.pa, ph: x.ph, em: x.em, tx }]); return saved({ ...rec, due: x.d });
    }
    if (r == 'POST /applications') { limit('app:' + ip, 30, 10); return saved(application(s, b, env)) }
    if (r == 'POST /enquiries') {
      limit('enq:' + ip, 30, 10); const e = txt(b.email, 120, 'Email'); if (!EMAIL.test(e)) stop(400, 'Enter a valid email');
      D.en.unshift({ id: newId('e'), n: txt(b.name, 80, 'Name'), e, m: txt(b.message, 1500, 'Message'), s: 'New', as: '', fu: '', d: day }); return saved({ ok: true });
    }
    if (p[0] == 'track' && p[1]) {
      limit('track:' + ip, 120, 10); const a = D.ap.find(a => a.id == decodeURIComponent(p[1]).toUpperCase()) || stop(404, 'No application found with that ID.');
      if (method == 'GET' && p.length == 2) return ok(track(a));
      if (method == 'POST' && p[2] == 'docs') { if (a.s != 'Approved') stop(403, 'Document upload opens once your application is approved'); if (!DOCS.includes(b.type)) stop(400, 'Choose a document type'); if (a.docs.length >= 15) stop(400, 'Too many documents'); a.docs.push({ id: newId('d'), type: b.type, name: txt(b.name, 120, 'File name'), ok: 0 }); return saved(track(a)) }
    }
    if (r == 'POST /chat') { limit('chat:' + ip, 60, 10); const st = u && u.role == 'student' ? D.stu.find(x => x.id == u.id) : null; return ok(await chat(b, { s, user: st && { cls: st.c, name: st.n.split(' ')[0] }, env, day })) }
    if (method == 'GET' && ['teachers', 'notices', 'diary', 'messages', 'timetable', 'students'].includes(p[0])) {
      need(); const v = view(s, u, env); if (p[0] != 'students') return ok(v.DB[{ messages: 'msgs', timetable: 'tt' }[p[0]] || p[0]]);
      const L = v.DB.stu.map(x => pick(x, 'key')); if (!p[1]) return ok(query.cls ? L.filter(x => x.c == +query.cls) : L);
      const x = L.find(x => x.id == p[1]) || stop(404, 'Student not found'); return ok({ ...x, exams: v.EXM[x.id] });
    }
    return { status: 404, json: { error: 'Not found' } };
  } catch (e) { if (e instanceof Stop) return { status: e.status, json: { error: e.message } }; console.error(e); return { status: 500, json: { error: 'Something went wrong' } } }
}
module.exports = { handle, pump: (store, env) => store.state && store.state.out ? notify.pump(store.state, env, () => store.save()) : false };
