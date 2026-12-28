/* ===== Backend sync =====
   Each portal signs in on the server and receives only the data that person may see.
   Edits are sent as small changes, so two people can work at the same time. */
const SES = (() => { try { return JSON.parse(sessionStorage.getItem('sv_ses')) || {} } catch (e) { return {} } })();
window.SES = SES;
const keepSes = () => { try { sessionStorage.setItem('sv_ses', JSON.stringify(SES)) } catch (e) {} };
const cp = x => JSON.parse(JSON.stringify(x));
async function api(method, path, body, role = CTX) {
  const h = { 'Content-Type': 'application/json' }; if (SES[role]) h.Authorization = 'Bearer ' + SES[role].token;
  let r, j = {};
  try { r = await fetch('/api' + path, { method, headers: h, body: body && JSON.stringify(body), keepalive: method == 'PATCH' && JSON.stringify(body).length < 6e4 }) } catch (e) { throw Object.assign(new Error('Cannot reach the school server. Check your connection.'), { status: 0 }) }
  try { j = await r.json() } catch (e) {}
  if (!r.ok) throw Object.assign(new Error(j.error || 'Something went wrong'), { status: r.status });
  return j;
}
let CTX = null, BASE = null; // whose data is loaded, and its last saved copy
const snapNow = () => { const { msgs, py, events, ...d } = DB; return cp({ DB: d, EXM, BF }) }; // msgs and py are written only by the server
const fill = (o, v) => { Object.keys(o).forEach(k => delete o[k]); Object.assign(o, v || {}) };
const EMPTY = { teachers: [], stu: [], tt: {}, diary: [], act: {}, notices: [], msgs: [], ap: [], en: [], py: [], events: [] };

async function loadState(role) {
  const keep = role && role == CTX ? BASE : null;
  let s; const go = r => api('GET', r ? '/state' : '/public', undefined, r);
  try { s = await go(SES[role] ? role : null) }
  catch (e) { if (e.status != 401) throw e; delete SES[role]; keepSes(); s = await go(null) }
  const late = keep ? OPS.diff(keep, snapNow()) : []; // edits made while loading are kept
  fill(DB, { ...EMPTY, ...s.DB }); fill(EXM, s.EXM); fill(BF, s.BF); TODAY = s.today;
  CTX = SES[role] ? role : null; BASE = CTX ? snapNow() : null;
  late.forEach(o => OPS.apply({ DB, EXM, BF }, o));
  const me = SES[role] && SES[role].user;
  if (role == 'tch') TU = me ? DB.teachers.find(t => t.id == me.id) || null : null;
  if (role == 'stu') SU = me ? DB.stu.find(x => x.id == me.id) || null : null;
}
let chain = Promise.resolve();
const flush = () => chain = chain.then(async () => {
  if (!CTX || CTX == 'stu' || !BASE) return;
  const n = snapNow(), ops = OPS.diff(BASE, n); if (!ops.length) return;
  const role = CTX;
  try { await api('PATCH', '/state', { ops }, role); BASE = n }
  catch (e) {
    if (!e.status) return; // offline: tried again on the next tick
    T('Not saved: ' + e.message); BASE = null; CTX = null; await loadState(role); render(V);
  }
});
const refresh = async () => { await flush(); await loadState(CTX) };
setInterval(flush, 1500); addEventListener('pagehide', flush);

async function login(role, kind, data) {
  try { SES[role] = await api('POST', '/auth/' + kind, data, null); keepSes() } catch (e) { T(e.message); return false }
  await show(V); return true;
}
async function logout(role) { await flush(); try { await api('POST', '/logout', {}, role) } catch (e) {} delete SES[role]; keepSes(); await show(V) }

/* Creates a message on the server, which delivers it when WhatsApp / email is connected. Returns the saved message. */
async function sendMsg(type, list, text, ch) {
  await flush();
  try {
    const m = await api('POST', '/messages', { type, text, ch, to: list.map(x => typeof x == 'string' ? x : x.id ? { id: x.id, tx: x.tx } : { n: x.n, ph: x.ph, em: x.em, tx: x.tx }) });
    if (m.none) return m;
    DB.msgs.unshift(m); T(msgState(m)); return m;
  } catch (e) { T('Message not created: ' + e.message); return null }
}
function msgState(m) {
  const s = m.st || {}, a = [];
  if (s.sent) a.push(s.sent + ' sent'); if (s.wait) a.push(s.wait + ' being sent'); if (s.failed) a.push(s.failed + ' failed'); if (s.demo) a.push(s.demo + ' skipped (sample contacts)');
  if ((s.off || []).length) a.push((s.off.join(' and ')) + ' not connected – not sent automatically');
  return `Message for ${m.n} contact(s): ` + (a.join(' · ') || 'no valid phone or email');
}
async function payFee(id, amount, mode) { await flush(); const r = await api('POST', '/payments', { id, amount, mode }); await refresh(); return r }
