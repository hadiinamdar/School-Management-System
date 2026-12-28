/* Cloudflare version of the server. Same rules as the Node version (server/core.js).
   One Durable Object keeps the school database, so IDs stay unique and data survives restarts. */
import core from '../server/core.js';
const PART = 400000; // a stored value may be at most 2 MB, so the data is kept in parts

export class School {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env;
    this.store = { state: null, save: () => this.save() };
    ctx.blockConcurrencyWhile(async () => {
      const n = await ctx.storage.get('parts'); if (!n) return;
      let s = ''; for (let i = 0; i < n; i++) s += await ctx.storage.get('p' + i);
      this.store.state = JSON.parse(s);
    });
  }
  async save() {
    const s = JSON.stringify(this.store.state), n = Math.ceil(s.length / PART), put = { parts: n };
    for (let i = 0; i < n; i++) put['p' + i] = s.slice(i * PART, (i + 1) * PART);
    await this.ctx.storage.put(put); // all parts are written together or not at all
  }
  async fetch(q) {
    const u = new URL(q.url); let body = {};
    if (q.method != 'GET') { const t = await q.text(); if (t.length > 2e6) return Response.json({ error: 'Too large' }, { status: 413 }); try { body = JSON.parse(t || '{}') } catch (e) { return Response.json({ error: 'Bad request' }, { status: 400 }) } }
    const r = await core.handle({ method: q.method, path: u.pathname.replace(/^\/api/, ''), query: Object.fromEntries(u.searchParams), body, token: (q.headers.get('authorization') || '').replace(/^Bearer /, ''), ip: q.headers.get('cf-connecting-ip') || '-', env: this.env, store: this.store });
    if (this.store.state && this.store.state.out.length && !(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 500);
    return Response.json(r.json, { status: r.status, headers: { 'cache-control': 'no-store' } });
  }
  async alarm() { if (await core.pump(this.store, this.env)) await this.ctx.storage.setAlarm(Date.now() + 1000) }
}
export default {
  fetch(q, env) {
    if (new URL(q.url).pathname.startsWith('/api/')) return env.SCHOOL.get(env.SCHOOL.idFromName('main')).fetch(q);
    return env.ASSETS.fetch(q);
  }
};
