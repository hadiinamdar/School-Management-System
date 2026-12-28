/* Express adapter: every rule lives in ../core.js */
const r = require('express').Router(), store = require('../store'), { handle, pump } = require('../core');
let busy = false;
const send = async () => { if (busy) return; busy = true; try { while (await pump(store, process.env)); } finally { busy = false } };
r.use(async (q, s) => {
  const { status, json } = await handle({ method: q.method, path: q.path, query: q.query, body: q.body, token: (q.headers.authorization || '').replace(/^Bearer /, ''), ip: q.ip, env: process.env, store });
  s.set('Cache-Control', 'no-store').status(status).json(json); send();
});
setTimeout(send, 1000);
module.exports = r;
