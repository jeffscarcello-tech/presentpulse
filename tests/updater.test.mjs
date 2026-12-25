// The updater keeps the test and live sites apart. Real updater code, fake GitHub, SQLite stand-in.   node tests/updater.test.mjs
import fs from 'fs'; import { makeD1 } from './devserver.mjs';
const code = fs.readFileSync(new URL('../claude/workers/updater.txt', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../test/app.json', import.meta.url), 'utf8'), build = JSON.parse(app).build;
const W = (await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))).default;
let files = {}, bad = 0; const say = (ok, n) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + n); };
globalThis.fetch = async u => { const p = new URL(u).pathname.split('/').slice(4).join('/'); return p in files ? new Response(files[p]) : new Response('', { status: 404 }); };
const env = { TEST_DB: makeD1(), LIVE_DB: makeD1() };
const tick = async () => { let w; await W.scheduled({}, env, { waitUntil: p => { w = p; } }); await w; return (await (await W.fetch(new Request('https://u.dev/'), env, {})).json()).sites; };
const text = db => { const cur = JSON.parse(db.raw.prepare("SELECT v FROM appmeta WHERE k = 'cur'").get().v); return db.raw.prepare('SELECT d FROM apppart WHERE ver = ? ORDER BY i').all(cur.ver).map(r => r.d).join(''); };
files = { 'test/app.json': app, 'test/build.txt': build + '\n' }; let s = await tick();
say(s.test.installed === build && s.live.installed === null && s.live.lastCheck.r === 'nothing_to_install', 'no live folder: only the test site installs');
const next = app.split(build).join('pp-next-t99'); files = { 'test/app.json': next, 'test/build.txt': 'pp-next-t99', 'live/app.json': app, 'live/build.txt': build }; s = await tick();
say(s.test.installed === 'pp-next-t99' && s.live.installed === build, 'each site gets its own build');
say(text(env.TEST_DB) === next && text(env.LIVE_DB) === app, 'both stored copies match their files');
s = await tick(); say(s.test.lastCheck.r === 'up_to_date' && s.live.lastCheck.r === 'up_to_date', 'nothing is installed twice');
console.log(bad ? bad + ' FAILED' : 'updater tests: all passed'); process.exit(bad ? 1 : 0);
