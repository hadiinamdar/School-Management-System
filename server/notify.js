/* Delivers WhatsApp messages (Meta WhatsApp Cloud API) and email (Resend API) when keys are set in .env.
   Messages wait in state.out and are sent a few at a time. Without keys nothing is queued, and the log says "not sent". */
const on = env => ({ WhatsApp: !!(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_ID), Email: !!(env.RESEND_API_KEY && env.EMAIL_FROM) });
/* sample people have made-up numbers that may belong to strangers, so they are never contacted */
const isDemo = r => /@(example\.com|[\w.-]+\.example)$/i.test(r.em || '');

function queue(state, env, msg, people) {
  const ok = on(env); msg.st = { sent: 0, failed: 0, wait: 0, demo: 0, off: msg.ch.filter(c => !ok[c]) };
  people.forEach(r => msg.ch.forEach(c => {
    if (!ok[c]) return;
    if (isDemo(r)) return void msg.st.demo++;
    if (c == 'WhatsApp' ? !/^\d{10}$/.test(r.ph || '') : !r.em) return;
    state.out.push({ m: msg.id, c, to: c == 'WhatsApp' ? r.ph : r.em, sub: msg.type, tx: r.tx || msg.text }); msg.st.wait++;
  }));
}
async function deliver(env, j) {
  const post = (url, key, body) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key }, body: JSON.stringify(body) });
  if (j.c == 'Email') return (await post((env.RESEND_URL || 'https://api.resend.com') + '/emails', env.RESEND_API_KEY, { from: env.EMAIL_FROM, to: [j.to], subject: j.sub, text: j.tx })).ok;
  const text = j.tx.replace(/\s+/g, ' ');
  return (await post(`${env.WHATSAPP_URL || 'https://graph.facebook.com/' + (env.WHATSAPP_API_VERSION || 'v23.0')}/${env.WHATSAPP_PHONE_ID}/messages`, env.WHATSAPP_TOKEN, {
    messaging_product: 'whatsapp', to: '91' + j.to,
    ...(env.WHATSAPP_TEMPLATE ? { type: 'template', template: { name: env.WHATSAPP_TEMPLATE, language: { code: env.WHATSAPP_TEMPLATE_LANG || 'en' }, components: [{ type: 'body', parameters: [{ type: 'text', text }] }] } } : { type: 'text', text: { body: text } })
  })).ok;
}
/* sends up to max waiting messages; returns true while more are waiting */
async function pump(state, env, save, max = 20) {
  const batch = state.out.splice(0, max); if (!batch.length) return false;
  const res = await Promise.all(batch.map(j => deliver(env, j).catch(() => false)));
  batch.forEach((j, i) => { const m = state.DB.msgs.find(x => x.id == j.m); if (m) { m.st.wait--; m.st[res[i] ? 'sent' : 'failed']++ } });
  await save(); return state.out.length > 0;
}
module.exports = { queue, pump };
