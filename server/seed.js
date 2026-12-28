/* Builds the one shared school database (demo data), and upgrades an older db.json to it.
   Before, this data was generated in the browser, separately for Admin and for the portals. */
const { randomInt } = require('crypto'), K = require('./data/knowledge.json');
const SUB = K.subjects, CL = K.classes, VERSION = 2;
const FN = ['Aarav', 'Vivaan', 'Ananya', 'Diya', 'Isha', 'Rohan', 'Meera', 'Kabir', 'Saanvi', 'Arjun', 'Riya', 'Neel', 'Tara', 'Yash', 'Priya'];
const LN = ['Patil', 'Deshmukh', 'Sharma', 'Kulkarni', 'Jadhav', 'Shinde', 'Verma', 'Joshi', 'Pawar', 'More'];
const hs = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h };
const rng = s => n => (s = (s * 9301 + 49297) % 233280) / 233280 * n | 0;
const newKey = () => String(randomInt(100000, 1000000));
const newId = p => p + Date.now().toString(36) + randomInt(1e6).toString(36);

/* No teacher has two classes in the same period. */
const tt = o => Object.fromEntries(Object.entries(o).map(([c, d]) => [c, d.map(x => x.split(' '))]));
const TIMETABLE = tt({
  5: ['Science Social Maths Hindi English Social', 'Hindi Maths Science Social English Social', 'Science English Maths Hindi Social Science', 'Maths Social Science English Maths English', 'Maths Science Social Hindi Science Maths'],
  6: ['Social Maths English Science Social Hindi', 'Maths Science Social Hindi Science English', 'Maths Social English Science Maths Hindi', 'English Science Social Maths Science Maths', 'Social Hindi English Science Maths Social'],
  7: ['Maths English Science Hindi Maths Social', 'Science Hindi English Maths Social Science', 'Hindi Science Social Maths English Hindi', 'Science English Maths Social Hindi Social', 'Social Hindi Science Maths English Social'],
  8: ['English Science Hindi Maths Social Science', 'Hindi English Maths Science Hindi Social', 'English Maths Science Hindi Social Maths', 'Social Maths English Science Social Hindi', 'English Maths Social Hindi Social Science']
});
const teacherFor = (teachers, c, s) => teachers.find(t => t.a.some(a => a[0] == s && a[1].includes(+c)));
/* first clash found, as text, or '' */
function clash(teachers, table) {
  for (let d = 0; d < 5; d++) for (let p = 0; p < 6; p++) {
    const seen = {};
    for (const c of CL) {
      const t = teacherFor(teachers, c, table[c][d][p]);
      if (!t) continue;
      if (seen[t.id]) return `${t.n} already teaches Class ${seen[t.id]} in ${K.days[d]} period ${p + 1}`;
      seen[t.id] = c;
    }
  }
  return '';
}

const TEACHERS = [
  { id: 't1', n: 'Mr. R. Patil', a: [['Maths', [5, 6, 7, 8]]], coord: 1 },
  { id: 't2', n: 'Ms. N. Joshi', a: [['English', [5, 6, 7, 8]], ['Hindi', [5, 6]]] },
  { id: 't3', n: 'Mrs. S. Deshmukh', a: [['Science', [5, 6, 7, 8]]] },
  { id: 't4', n: 'Mr. K. Shinde', a: [['Hindi', [7, 8]], ['Social', [5, 6]]] },
  { id: 't5', n: 'Mrs. P. Verma', a: [['Social', [7, 8]]] }
].map((t, i) => ({ ...t, ph: '97' + String(20000000 + i * 1111111), em: t.id + '@sunrisevalley.example' }));

const makeExams = s => Object.fromEntries(SUB.map(b => {
  const q = k => Math.max(.15, Math.min(1, s.mk[b] / 100 + ((hs(s.id + b + k) % 21) - 10) / 100)), r = (m, k) => Math.round(m * q(k));
  return [b, { fa: [1, 2, 3, 4].map(k => r(20, k)), s1: [r(80, 5), r(20, 6)], s2: [r(80, 7), r(20, 8)] }];
}));
const overall = e => Math.round((e.fa.reduce((a, x) => a + x, 0) + e.s1[0] + e.s1[1] + e.s2[0] + e.s2[1]) / 280 * 100);

function portalStudents() {
  const rn = rng(11), out = [];
  CL.forEach(c => {
    for (let r = 1; r <= 15; r++) out.push({
      id: 'C' + c + '-' + String(r).padStart(2, '0'), n: FN[rn(15)] + ' ' + LN[rn(10)], c, r, sc: r <= 8 ? 'A' : 'B',
      att: Array.from({ length: 20 }, () => rn(12) ? 'P' : rn(2) ? 'A' : 'L'), mk: Object.fromEntries(SUB.map(s => [s, 35 + rn(65)]))
    });
  });
  return out;
}
/* the 500 sample students and 20 applications the Admin page used to invent for itself */
function adminLists() {
  const rn = rng(3), F = FN.slice(0, 12), ST = ['Submitted', 'Under Review', 'Shortlisted', 'Approved', 'Rejected', 'Waitlisted'];
  const stu = Array.from({ length: 500 }, (_, i) => ({ id: 'S' + (1001 + i), n: F[rn(12)] + ' ' + LN[rn(10)], c: 1 + rn(10), sc: 'ABC'[rn(3)], a: 75 + rn(25), d: rn(3) ? 0 : 2500 * (1 + rn(4)), ph: '98' + String(10000000 + rn(89999999)), pa: LN[rn(10)] + ' (Father)', mk: { Maths: 30 + rn(70), Science: 30 + rn(70), English: 30 + rn(70) } }));
  const ap = Array.from({ length: 20 }, (_, i) => ({ id: 'BFIS-2026-' + (101 + i), n: F[rn(12)] + ' ' + LN[rn(10)], c: 1 + rn(8), p: LN[rn(10)] + ' Sr.', ph: '97' + String(10000000 + rn(89999999)), s: ST[rn(6)], v: 0, rm: [], docs: [], hist: [] }));
  ap.forEach(a => a.em = a.p.split(' ')[0].toLowerCase() + '@example.com');
  ['Submitted', 'Under Review', 'Approved'].forEach((x, i) => ap[i].s = x);
  Object.assign(stu[0], { n: 'Aarav Patil', c: 5, bdt: 1 }); Object.assign(stu[1], { n: 'Isha Kulkarni', c: 3, bdt: 1 });
  return { stu, ap };
}

const GREETINGS = {
  'Birthday': { ti: 'Happy Birthday, {name}! 🎂', msg: 'Wishing you a day full of joy, laughter and success. Your school family is proud of you!', em: '🎂', c1: '#D6A84F', c2: '#2457A7', sg: 'Principal & Staff, Sunrise Valley Public School' },
  'Sports achievement': { ti: 'Congratulations, {name}! 🏆', msg: 'Your outstanding performance in sports has made the whole school proud. Keep going for gold!', em: '🏆', c1: '#2f8f5b', c2: '#142B4A', sg: 'Sports Department, Sunrise Valley Public School' },
  'Annual Day': { ti: 'Well done, {name}! 🎭', msg: 'Thank you for a brilliant performance at our Annual Day celebration.', em: '🎭', c1: '#a8527a', c2: '#142B4A', sg: 'Principal, Sunrise Valley Public School' },
  'Custom': { ti: 'Dear {name} ✨', msg: 'Write your own message here.', em: '✨', c1: '#7a5ac8', c2: '#142B4A', sg: 'Sunrise Valley Public School' }
};

/* old = contents of a version-1 db.json, or nothing for a fresh school */
function build(today, old) {
  const O = (old && old.DB) || {}, OB = (old && old.BF) || {}, A = adminLists();
  /* Classes 5–8: the 15 portal students come first, then the Admin students, 500 in total */
  const portal = (O.stu || portalStudents()).map(s => {
    const h = hs(s.id);
    return { id: s.id, n: s.n, c: s.c, r: s.r, sc: s.sc, att: s.att, mk: s.mk, d: h % 3 ? 0 : 2500 * (1 + h % 4), pa: s.pn || s.n.split(' ')[1] + ' (Parent)', ph: s.ph || '98' + String(10000000 + h % 89999999), em: s.em || s.n.split(' ')[0].toLowerCase() + s.r + '.parent@example.com', old: 1 };
  });
  const drop = new Set();
  CL.forEach(c => A.stu.filter((s, i) => s.c == c && i > 1).slice(-15).forEach(s => drop.add(s.id)));
  const next = Object.fromEntries(CL.map(c => [c, 1 + Math.max(...portal.filter(s => s.c == c).map(s => s.r))]));
  const rest = A.stu.filter(s => !drop.has(s.id)).map(({ a, ...s }) => {
    const h = hs(s.id);
    return { ...s, ...(CL.includes(s.c) ? { r: next[s.c]++ } : {}), em: s.pa.split(' ')[0].toLowerCase() + s.id.toLowerCase() + '@example.com', mk: { ...s.mk, Hindi: 30 + h % 70, Social: 30 + (h >> 7) % 70 }, att: Array.from({ length: 20 }, (_, i) => { const x = hs(s.id + 'a' + i) % 100; return x < a ? 'P' : x < a + (100 - a) * .4 ? 'L' : 'A' }) };
  });
  const EXM = {}, act = {}, py = [], used = new Set();
  const stu = [...portal, ...rest].map(({ old: was, ...s }) => {
    if (CL.includes(s.c)) {
      do s.key = newKey(); while (used.has(s.key)); used.add(s.key);
      EXM[s.id] = (was && old && old.EXM && old.EXM[s.id]) || makeExams(s);
      SUB.forEach(b => s.mk[b] = overall(EXM[s.id][b]));
      [['2026-06-08', 'Term 1 tuition fee', 'UPI'], ['2026-09-10', 'Term 2 tuition fee', 'Online']].forEach(([d, t, m]) => py.push({ s: s.id, a: 24000, m, d, t }));
    }
    act[s.id] = (O.act && O.act[s.id]) || [{ d: today, t: 'Joined Science club' }];
    return { ...s, ad: {} };
  });
  py.push({ s: 'S1003', a: 7500, m: 'UPI', d: '2026-11-02', t: 'Tuition fee' }, { s: 'S1010', a: 5000, m: 'Cash', d: '2026-11-05', t: 'Tuition fee' });
  py.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0).forEach((p, i) => { p.id = p.r = 'RC-' + (1001 + i) });

  const ap = A.ap; ap.forEach(a => { if (OB.st && OB.st[a.id]) a.s = OB.st[a.id]; if (OB.nm && OB.nm[a.id]) a.n = OB.nm[a.id] });
  const pend = Object.fromEntries((OB.newApps || []).map(a => [a.id, a]));
  new Set([...Object.keys(OB.nm || {}), ...Object.keys(pend)]).forEach(id => {
    if (ap.some(a => a.id == id)) return; const x = pend[id] || {};
    ap.unshift({ id, n: x.n || OB.nm[id], c: x.c || '', p: x.p || '', ph: x.ph || '', em: '', s: (OB.st || {})[id] || 'Submitted', v: 0, rm: [], docs: [], hist: [] });
  });
  ap.forEach(a => a.docs = ((OB.docs || {})[a.id] || []).map(d => ({ id: newId('d'), type: d.type, name: d.name, ok: d.ok })));

  /* pub = on the public website, por = in the student and teacher portals */
  const N = (cat, t, b, p, pub = 1) => ({ id: newId('n'), cat, t, b, p, d: today, pub, por: 1 });
  const notices = [
    ...(O.notices || []).filter(n => !['Parent–teacher meeting', 'Unit test schedule'].includes(n.t)).map(n => ({ id: newId('n'), cat: 'General', t: n.t, b: n.b, p: 0, d: n.d, pub: 0, por: 1 })),
    N('Admission', 'Admissions open for 2026–27', 'Apply online below. Last date 31 Jan.', 1), N('Holiday', 'Winter break', 'School closes 24 Dec and reopens 2 Jan.', 0),
    N('Exam', 'Term exam timetable', 'Term II exams begin 10 Mar. Timetable on notice board.', 0), N('Meeting', 'Parent–teacher meeting', 'Saturday, 10 AM – 1 PM in classrooms.', 0),
    N('Result', 'Unit test results', 'Results available through class teachers.', 0), N('Exam', 'Unit test schedule', 'Unit Test 2 starts next Monday.', 0, 0)];
  const diary = (O.diary || [{ c: 5, s: 'Maths', d: today, t: 'Exercise 4.2 questions 1–10', by: 'Mr. R. Patil' }, { c: 5, s: 'English', d: today, t: 'Write a paragraph on My Favourite Festival', by: 'Ms. N. Joshi' }, { c: 6, s: 'Science', d: today, t: 'Draw and label the human heart', by: 'Mrs. S. Deshmukh' }]).map(d => ({ id: newId('h'), ...d }));
  const teachers = TEACHERS, table = O.tt && !clash(teachers, O.tt) ? O.tt : TIMETABLE;
  return {
    v: VERSION, day: today, sess: {}, out: [], EXM,
    DB: { teachers, stu, tt: JSON.parse(JSON.stringify(table)), diary, act, notices, ap, py, msgs: [],
      en: [{ id: 'e1', n: 'R. Kale', e: '', m: 'Transport from Kalamb?', s: 'New', as: '', fu: '', d: today }, { id: 'e2', n: 'S. Bhosale', e: '', m: 'Class 3 fee structure?', s: 'New', as: '', fu: '', d: today }] },
    BF: { auto: OB.auto !== false, lv: OB.lv || {}, subs: (OB.subs || []).map(x => ({ id: newId('u'), ...x })), pol: { cl: 2, sl: 1 }, gr: OB.gr || GREETINGS, bd: OB.bd || [{ n: 'Aarav Patil', k: 'Student · Class 5', ty: 's' }, { n: 'Isha Kulkarni', k: 'Student · Class 3', ty: 's' }, { n: 'Mrs. S. Deshmukh', k: 'Teacher · Science', ty: 't' }] }
  };
}
module.exports = { build, clash, teacherFor, newId, VERSION };
