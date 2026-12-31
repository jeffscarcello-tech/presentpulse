// Runs the real loader.txt Worker in Node with an SQLite stand-in for D1. Used by the tests.
import './no-news.mjs';
import fs from 'fs'; import path from 'path'; import http from 'http'; import { fileURLToPath } from 'url';
import { DatabaseSync } from 'node:sqlite';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');

class Stmt {
  constructor(db, sql, args = []) { this.db = db; this.sql = sql; this.args = args; }
  bind(...a) { return new Stmt(this.db, this.sql, a.map(v => typeof v === 'boolean' ? (v ? 1 : 0) : v)); }
  _p() { const o = {}; this.args.forEach((v, i) => { o[String(i + 1)] = v; }); return o; }
  _named() { return /\?\d/.test(this.sql); }
  _sql() { return this.sql.replace(/\?(\d+)/g, ':p$1'); }
  _params() { const o = {}; this.args.forEach((v, i) => { o['p' + (i + 1)] = v; }); return o; }
  _exec(kind) {
    const st = this.db.prepare(this._sql());
    const params = this._params();
    if (kind === 'run') { const r = /returning/i.test(this.sql) ? st.all(params) : st.run(params); return { success: true, results: Array.isArray(r) ? r : [] }; }
    return st.all(params);
  }
  async run() { return this._exec('run'); }
  async all() { return { results: this._exec('all').map(r => ({ ...r })) }; }
  async first(col) { const r = this._exec('all')[0]; if (!r) return null; return col ? r[col] : { ...r }; }
}
export function makeD1(file = ':memory:') {
  const db = new DatabaseSync(file);
  return { prepare: sql => new Stmt(db, sql), batch: async sts => { const out = []; db.exec('BEGIN'); try { for (const s of sts) out.push(await s.run()); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } return out; }, raw: db };
}
export async function loadWorker() {
  const code = fs.readFileSync(path.join(root, 'claude/workers/loader.txt'), 'utf8');
  return (await import('data:text/javascript;base64,' + Buffer.from(code + '\n//' + Date.now()).toString('base64'))).default;
}
export async function start({ port = 0, appFile = path.join(root, 'claude/app-source/dist/app.json') } = {}) {
  const worker = await loadWorker();
  const env = { DB: makeD1(), ADMIN_PASSWORD: 'test-admin-pw' };
  const call = async (req) => worker.fetch(req, env, { waitUntil() {} });
  const server = http.createServer(async (rq, rs) => {
    const chunks = []; for await (const c of rq) chunks.push(c);
    const headers = new Headers(); for (const [k, v] of Object.entries(rq.headers)) headers.set(k, Array.isArray(v) ? v.join(',') : v);
    if (!headers.get('CF-Connecting-IP')) headers.set('CF-Connecting-IP', rq.headers['x-test-ip'] || '127.0.0.1');
    const req = new Request('http://localhost' + rq.url, { method: rq.method, headers, body: ['GET', 'HEAD'].includes(rq.method) ? undefined : Buffer.concat(chunks) });
    const res = await call(req);
    const h = {}; res.headers.forEach((v, k) => { h[k] = v; });
    rs.writeHead(res.status, h); rs.end(Buffer.from(await res.arrayBuffer()));
  });
  await new Promise(ok => server.listen(port, '127.0.0.1', ok));
  const base = 'http://127.0.0.1:' + server.address().port;
  const install = async (file) => { const r = await call(new Request('http://x/admin/upload', { method: 'POST', headers: { 'X-Admin': 'test-admin-pw' }, body: fs.readFileSync(file, 'utf8') })); return r.json(); };
  if (appFile) { const r = await install(appFile); if (!r.ok) throw new Error('install failed ' + JSON.stringify(r)); }
  return { base, env, call, install, close: () => new Promise(ok => { server.closeAllConnections?.(); server.close(ok); }) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const s = await start({ port: Number(process.argv[2]) || 8787 }); console.log('PresentPulse test server on', s.base); }
