// Server tests: run the real Worker code (claude/workers/loader.txt) against an SQLite stand-in.
// node tests/server.test.mjs
import { start } from './devserver.mjs';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL:', m); } };
const s = await start();
const call = async (path, body, key, ip) => { const r = await fetch(s.base + path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'X-PP-Key': key || '', 'X-Test-Ip': ip || '10.0.0.1' }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, j: await r.json().catch(() => null), r }; };

// health and pages
let h = await call('/api/health'); ok(h.j.ok && h.j.build === 'pp-dec09-t1' && h.j.loader, 'health build');
let p = await fetch(s.base + '/'); const et = p.headers.get('etag'); ok(p.status === 200 && (await p.text()).includes('PresentPulse'), 'home page');
ok(p.headers.get('x-frame-options') === 'DENY', 'no framing');
p = await fetch(s.base + '/', { headers: { 'If-None-Match': et } }); ok(p.status === 304, 'etag 304');
p = await fetch(s.base + '/j/ABC234'); ok(p.status === 200, '/j/ link page');
for (const u of ['/sw.js', '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png']) { p = await fetch(s.base + u); ok(p.status === 200, u); }
ok((await (await fetch(s.base + '/sw.js')).text()).includes("presentpulse-pp-dec09-t1"), 'sw cache name = build');

// not signed in
ok((await call('/api/sync', { since: 0 })).status === 401, 'sync needs key');

// Jeff starts
const c1 = await call('/api/family/create', { name: 'Jeff' });
ok(c1.j.ok && c1.j.key && c1.j.members.length === 1, 'create family');
const J = c1.j.key, jeffId = c1.j.me, jeffPerson = c1.j.members[0].person;
// Jeff adds Leslie as a person (uses the app) and a kid
let r = await call('/api/sync', { since: 0, changes: [
  { id: 'pLes', kind: 'person', data: { id: 'pLes', name: 'Leslie', app: true, updated: 1000 } },
  { id: 'pEmma', kind: 'person', data: { id: 'pEmma', name: 'Emma', updated: 1000 } },
] }, J);
ok(r.j.ok && r.j.rows.length === 3, 'people synced (me + 2)');
// gifts: one for Emma (normal), one for Leslie decoy, one for Leslie hidden, one shared Emma+Leslie not secret
const base = { year: 2026, type: 'xmas', status: 'list', photos: [], receipt: [] };
r = await call('/api/photo', { id: 'fph1', gift: 'gSlip', data: 'data:image/jpeg;base64,' + Buffer.from('fakejpeg').toString('base64') }, J);
ok(r.j.ok, 'photo upload');
r = await call('/api/sync', { since: 0, changes: [
  { id: 'gLego', kind: 'gift', data: { ...base, id: 'gLego', name: 'Lego', for: ['pEmma'], cost: 80, updated: 2000 } },
  { id: 'gSlip', kind: 'gift', data: { ...base, id: 'gSlip', name: 'Slippers', for: ['pLes'], cost: 60, store: 'Costco', note: 'size 8', photos: ['fph1'], secretFor: 'pLes', secretMode: 'decoy', decoy: 'Coal', updated: 2000 } },
  { id: 'gSun', kind: 'gift', data: { ...base, id: 'gSun', name: 'Sunglasses', for: ['pLes'], cost: 150, secretFor: 'pLes', secretMode: 'hide', updated: 2000 } },
  { id: 'gBoth', kind: 'gift', data: { ...base, id: 'gBoth', name: 'Board game', for: ['pEmma', 'pLes'], cost: 40, updated: 2000 } },
] }, J);
ok(r.j.ok && r.j.rows.filter(x => x.kind === 'gift').length === 4, 'Jeff sees his 4 gifts');
ok(r.j.rows.find(x => x.id === 'gSlip').data.name === 'Slippers', 'Jeff sees real slippers');
ok(r.j.rows.find(x => x.id === 'gSlip').data.by === jeffId, 'giver recorded by server');

// invite Leslie
const inv = await call('/api/family/invite', {}, J);
ok(inv.j.ok && /^[A-HJ-NP-Z2-9]{6}$/.test(inv.j.code), 'invite code format');
const pk = await call('/api/family/peek?code=' + inv.j.code);
ok(pk.j.ok && pk.j.people.some(x => x.id === 'pLes') && !pk.j.people.some(x => x.id === jeffPerson), 'peek lists unclaimed people');
const jn = await call('/api/family/join', { code: inv.j.code, name: 'Leslie', person: 'pLes' });
ok(jn.j.ok && jn.j.members.length === 2 && jn.j.members[1].person === 'pLes', 'Leslie joins as pLes');
const L = jn.j.key, lesId = jn.j.me;
ok((await call('/api/family/join', { code: inv.j.code, name: 'X' })).status === 404, 'invite works once');

// Leslie pulls
r = await call('/api/sync', { since: 0 }, L);
const lg = Object.fromEntries(r.j.rows.map(x => [x.id, x.data]));
ok(lg.gLego && lg.gLego.name === 'Lego', 'Leslie sees Lego');
ok(lg.gSlip && lg.gSlip.fake && lg.gSlip.name === 'Coal', 'Leslie sees Coal instead of slippers');
ok(!JSON.stringify(lg.gSlip).includes('Slippers') && !JSON.stringify(lg.gSlip).includes('Costco') && lg.gSlip.cost === undefined && !lg.gSlip.photos, 'decoy leaks nothing');
ok(lg.gSun && lg.gSun.gone && !JSON.stringify(lg.gSun).includes('Sunglasses'), 'hidden gift not sent');
ok(!JSON.stringify(r.j.rows).match(/Slippers|Sunglasses|Costco|size 8/), 'no secret text anywhere in Leslie sync');
ok(lg.gBoth && lg.gBoth.name === 'Board game', 'non-secret shared gift visible');
ok(lg.pLes && lg.pLes.member === lesId, 'Leslie person linked to her');
// Leslie cannot read the secret photo or overwrite the secret gift
ok((await fetch(s.base + '/api/photo/fph1', { headers: { 'X-PP-Key': L } })).status === 404, 'secret photo blocked for Leslie');
ok((await fetch(s.base + '/api/photo/fph1', { headers: { 'X-PP-Key': J } })).status === 200, 'Jeff can load photo');
r = await call('/api/sync', { since: r.j.seq, changes: [{ id: 'gSlip', kind: 'gift', data: { id: 'gSlip', name: 'hacked', for: [], updated: 99999 } }] }, L);
ok(r.j.rejected.includes('gSlip'), 'Leslie edit of secret gift rejected');
r = await call('/api/sync', { since: 0 }, J);
ok(r.j.rows.find(x => x.id === 'gSlip').data.name === 'Slippers', 'secret gift unchanged');

// Leslie adds her own secret gift for Jeff
r = await call('/api/sync', { since: 0, changes: [{ id: 'gWatch', kind: 'gift', data: { ...base, id: 'gWatch', name: 'Watch', for: [jeffPerson], cost: 300, secretFor: jeffPerson, secretMode: 'decoy', decoy: 'Dirty socks', updated: 3000 } }] }, L);
ok(r.j.rows.find(x => x.id === 'gWatch').data.name === 'Watch', 'Leslie sees her real gift');
r = await call('/api/sync', { since: 0 }, J);
ok(r.j.rows.find(x => x.id === 'gWatch').data.name === 'Dirty socks', 'Jeff sees Dirty socks');

// newest change wins; old change ignored
let seqJ = r.j.seq;
r = await call('/api/sync', { since: seqJ, changes: [{ id: 'gLego', kind: 'gift', data: { ...base, id: 'gLego', name: 'Lego', for: ['pEmma'], cost: 80, status: 'bought', updated: 5000 } }] }, J);
r = await call('/api/sync', { since: 0, changes: [{ id: 'gLego', kind: 'gift', data: { ...base, id: 'gLego', name: 'Lego OLD', for: ['pEmma'], cost: 80, updated: 4000 } }] }, L);
ok(r.j.rows.find(x => x.id === 'gLego').data.status === 'bought' && r.j.rows.find(x => x.id === 'gLego').data.name === 'Lego', 'newest wins');
// incremental: only new rows
const before = r.j.seq;
r = await call('/api/sync', { since: before }, L); ok(r.j.rows.length === 0, 'nothing new since seq');
// switching a visible gift to hidden makes it vanish for Leslie
await call('/api/sync', { since: 0, changes: [{ id: 'gBoth', kind: 'gift', data: { ...base, id: 'gBoth', name: 'Board game', for: ['pEmma', 'pLes'], cost: 40, secretFor: 'pLes', secretMode: 'hide', updated: 6000 } }] }, J);
r = await call('/api/sync', { since: before }, L); ok(r.j.rows.length === 1 && r.j.rows[0].data.gone, 'newly hidden gift removed from Leslie');

// another device for Jeff
const inv2 = await call('/api/family/invite', {}, J);
const jn2 = await call('/api/family/join', { code: inv2.j.code, member: jeffId });
ok(jn2.j.ok && jn2.j.me === jeffId && jn2.j.members.length === 2, 'Jeff second device');
r = await call('/api/sync', { since: 0 }, jn2.j.key); ok(r.j.rows.find(x => x.id === 'gSlip').data.name === 'Slippers', 'second device sees secrets');

// deleting a gift deletes its photos
await call('/api/sync', { since: 0, changes: [{ id: 'gSlip', kind: 'gift', data: { id: 'gSlip', deleted: true, photos: [], updated: 7000 } }] }, J);
ok((await fetch(s.base + '/api/photo/fph1', { headers: { 'X-PP-Key': J } })).status === 404, 'photo deleted with gift');

// leave
await call('/api/family/leave', {}, jn2.j.key);
ok((await call('/api/sync', { since: 0 }, jn2.j.key)).status === 401, 'signed out device');

// calendar file
p = await fetch(s.base + '/api/ics?t=' + encodeURIComponent('Warranty ends, TV') + '&d=2027-12-01&n=Costco');
const ic = await p.text(); ok(p.headers.get('content-type').startsWith('text/calendar') && ic.includes('DTSTART;VALUE=DATE:20271201') && ic.includes('DTEND;VALUE=DATE:20271202') && ic.includes('Warranty ends\\, TV'), 'ics file');
ok((await call('/api/ics?t=x&d=bad')).status === 400, 'ics bad date');

// limits
let last; for (let i = 0; i < 12; i++) last = await call('/api/family/create', { name: 'Spam' + i }, '', '10.9.9.9');
ok(last.status === 429, 'create rate limited');
ok((await call('/api/photo', { id: 'big', gift: 'x', data: 'data:image/jpeg;base64,' + 'A'.repeat(460000) }, J)).j.error === 'photo_too_big', 'photo size cap');
ok((await call('/api/sync', { since: 0, changes: [{ id: 'gHuge', kind: 'gift', data: { id: 'gHuge', note: 'x'.repeat(13000), updated: 1 } }] }, J)).j.rejected.includes('gHuge'), 'record size cap');

// admin
for (let i = 0; i < 5; i++) await fetch(s.base + '/admin/upload', { method: 'POST', headers: { 'X-Admin': 'nope', 'X-Test-Ip': '10.5.5.5' }, body: '{}' });
p = await fetch(s.base + '/admin/upload', { method: 'POST', headers: { 'X-Admin': 'test-admin-pw', 'X-Test-Ip': '10.5.5.5' }, body: '{}' }); ok(p.status === 429, 'admin lockout after 5 wrong');
p = await fetch(s.base + '/admin/upload', { method: 'POST', headers: { 'X-Admin': 'test-admin-pw', 'X-Test-Ip': '10.5.5.6' }, body: JSON.stringify({ app: 'other', html: 'x'.repeat(2000), sw: 'x', build: 'b1', manifest: '{}', icon_svg: 'x', i192: 'x', i512: 'x', apple: 'x' }) });
ok((await p.json()).error === 'wrong_app', 'other app file refused');

await s.close();
console.log(`server tests: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
