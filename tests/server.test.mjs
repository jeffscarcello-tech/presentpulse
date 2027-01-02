// Server tests: run the real Worker code (claude/workers/loader.txt) against an SQLite stand-in.
// node tests/server.test.mjs
import { start } from './devserver.mjs';
import fs from 'fs';
const BUILD = JSON.parse(fs.readFileSync(new URL('../claude/app-source/version.json', import.meta.url))).build;
// pretend store websites for the pasted-link tests
const realFetch = globalThis.fetch;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
globalThis.fetch = async (u, o) => {
  const url = new URL(typeof u === 'string' ? u : u.url);
  if (url.hostname === 'www.toyshop.ca' && url.pathname.startsWith('/img')) return new Response(PNG, { headers: { 'content-type': 'image/png' } });
  if (url.hostname === 'www.toyshop.ca') return new Response(`<html><head><title>ignored</title><meta property="og:site_name" content="Toy Shop"><meta property="og:image" content="/img/lego.png"><script type="application/ld+json">{"@type":"Product","name":"LEGO Castle &amp; Knights","offers":{"@type":"Offer","price":"129.99","priceCurrency":"CAD"}}</script></head></html>`, { headers: { 'content-type': 'text/html; charset=utf-8' } });
  if (url.hostname === 'shop.meta.com') return new Response(`<meta name="twitter:title" content="Cozy Slippers"><meta property="product:price:amount" content="49.50">`, { headers: { 'content-type': 'text/html' } });
  const ua = (o && o.headers && o.headers['User-Agent']) || '';
  if (url.hostname === 'm.media-amazon.com') return new Response(PNG, { headers: { 'content-type': 'application/octet-stream' } });
  if (url.hostname === 'a.co') { const r = await globalThis.fetch('https://www.amazon.ca/dp/B0TUMBLER', o); Object.defineProperty(r, 'url', { value: 'https://www.amazon.ca/dp/B0TUMBLER' }); return r; }   // fetch follows redirects
  if (url.hostname === 'www.amazon.ca' && url.pathname === '/dp/B0TUMBLER') {
    if (/iPhone/.test(ua)) return new Response('<html><head><title>Amazon.ca</title></head><body><form action="/errors/validateCaptcha">Enter the characters you see below</form></body></html>', { status: 503, headers: { 'content-type': 'text/html' } });
    return new Response(`<html><head><title>Amazon.ca: KoolStone Rock Tumbler : Toys &amp; Games</title></head><body><span id="productTitle" class="a-size-large">   KoolStone C1 Pro Max: Brushless Rock Tumbler   </span><div id="corePriceDisplay_desktop_feature_div"><span class="a-price"><span class="a-offscreen">$109.99</span></span></div><img alt="x" src="data:image/gif;base64,R0lGOD" data-old-hires="https://m.media-amazon.com/images/I/71abc._AC_SL1500_.jpg" id="landingImage" data-a-dynamic-image="{&quot;https://m.media-amazon.com/images/I/71abc._AC_SX300_.jpg&quot;:[300,300]}"></body></html>`, { headers: { 'content-type': 'text/html' } });
  }
  if (url.hostname === 'www.amazon.ca' && url.pathname === '/gp/aw/d/B0MOBILE') return new Response(`<html><head><title>Amazon.ca: Cozy Mitts : Clothing</title></head><body><div id="corePrice_mobile_feature_div"><span class="a-price"><span class="a-offscreen">$1,056.99</span></span></div><script>var x={"colorImages":{"initial":[{"hiRes":"https://m.media-amazon.com/images/I/81mitt._AC_SL1500_.jpg"}]}}</script></body></html>`, { headers: { 'content-type': 'text/html' } });
  if (url.hostname === 'www.quarkshoes.com' && url.pathname.startsWith('/img')) return new Response(PNG, { headers: { 'content-type': 'image/jpg' } });
  if (url.hostname === 'www.quarkshoes.com') return new Response(`<html><head><meta property="og:title" content="Quark Winter Boot"><meta property="og:site_name" content="Quark Shoes"></head><body><div itemscope itemtype="https://schema.org/Product"><span itemprop="price" content="111.99">$111.99</span><meta itemprop="priceCurrency" content="CAD"><img itemprop="image" src="/img/boot.png"></div></body></html>`, { headers: { 'content-type': 'text/html' } });
  if (url.hostname === 'blocked.example.com') return new Response('no', { status: 503, headers: { 'content-type': 'text/html' } });
  return realFetch(u, o);
};
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL:', m); } };
const s = await start();
const call = async (path, body, key, ip) => { const r = await fetch(s.base + path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'X-PP-Key': key || '', 'X-Test-Ip': ip || '10.0.0.1' }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, j: await r.json().catch(() => null), r }; };

// health and pages
let h = await call('/api/health'); ok(h.j.ok && h.j.build === BUILD && h.j.loader, 'health build');
let p = await fetch(s.base + '/'); const et = p.headers.get('etag'); ok(p.status === 200 && (await p.text()).includes('PresentPulse'), 'home page');
ok(p.headers.get('x-frame-options') === 'DENY', 'no framing');
p = await fetch(s.base + '/', { headers: { 'If-None-Match': et } }); ok(p.status === 304, 'etag 304');
p = await fetch(s.base + '/j/ABC234'); ok(p.status === 200, '/j/ link page');
for (const u of ['/sw.js', '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png']) { p = await fetch(s.base + u); ok(p.status === 200, u); }
ok((await (await fetch(s.base + '/sw.js')).text()).includes("presentpulse-" + BUILD), 'sw cache name = build');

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

// wish lists: Leslie wishes, Jeff takes it; Leslie never learns
r = await call('/api/sync', { since: 0, changes: [{ id: 'wBoots', kind: 'wish', data: { id: 'wBoots', name: 'Winter boots', for: 'pLes', cost: 120, updated: 8000 } }] }, L);
ok(r.j.rows.find(x => x.id === 'wBoots').data.by === lesId, 'wish saved with author');
r = await call('/api/sync', { since: 0 }, J);
ok(r.j.rows.find(x => x.id === 'wBoots').data.name === 'Winter boots', 'Jeff sees Leslie wish');
await call('/api/sync', { since: 0, changes: [{ id: 'wBoots', kind: 'wish', data: { id: 'wBoots', name: 'Winter boots', for: 'pLes', cost: 120, claimedBy: jeffId, claimedGift: 'gBoots', updated: 8100 } }] }, J);
r = await call('/api/sync', { since: 0 }, J);
ok(r.j.rows.find(x => x.id === 'wBoots').data.claimedBy === jeffId, 'Jeff sees his claim');
r = await call('/api/sync', { since: 0 }, L);
const lw = r.j.rows.find(x => x.id === 'wBoots').data;
ok(lw && !lw.claimedBy && !lw.claimedGift, 'Leslie does not see the claim');
await call('/api/sync', { since: 0, changes: [{ id: 'wBoots', kind: 'wish', data: { ...lw, note: 'size 8', updated: 8200 } }] }, L);
r = await call('/api/sync', { since: 0 }, J);
const jw = r.j.rows.find(x => x.id === 'wBoots').data;
ok(jw.note === 'size 8' && jw.claimedBy === jeffId, 'Leslie edit keeps Jeff claim');
await call('/api/sync', { since: 0, changes: [{ id: 'wHat', kind: 'wish', data: { id: 'wHat', name: 'Hat', for: 'pEmma', claimedBy: jeffId, updated: 8300 } }] }, L);
r = await call('/api/sync', { since: 0 }, J);
ok(!r.j.rows.find(x => x.id === 'wHat').data.claimedBy, 'cannot claim for someone else');

// pasted store link
r = await call('/api/unfurl', { url: 'https://www.toyshop.ca/lego-castle' }, J);
ok(r.j.ok && r.j.name === 'LEGO Castle & Knights' && r.j.price === 129.99 && r.j.store === 'Toy Shop' && r.j.currency === 'CAD', 'link fills name, price, store: ' + JSON.stringify({ ...r.j, image: !!r.j.image }));
ok(/^data:image\/png;base64,/.test(r.j.image || ''), 'link brings the picture');
r = await call('/api/unfurl', { url: 'https://shop.meta.com/x' }, J);
ok(r.j.name === 'Cozy Slippers' && r.j.price === 49.5 && r.j.store === 'meta.com', 'meta tags read');
r = await call('/api/unfurl', { url: 'https://blocked.example.com/x' }, J);
ok(r.j.ok && r.j.partial && r.j.store === 'blocked.example.com', 'blocked store: partial, keeps link');
// Amazon: blocks the phone fetch, desktop page has price + picture in the page itself (no meta tags); a.co short link
r = await call('/api/unfurl', { url: 'https://a.co/d/07JBsLFH' }, J);
ok(r.j.ok && r.j.name === 'KoolStone C1 Pro Max: Brushless Rock Tumbler' && r.j.price === 109.99 && r.j.currency === 'CAD' && r.j.store === 'amazon.ca' && r.j.url === 'https://www.amazon.ca/dp/B0TUMBLER', 'amazon name, price, store: ' + JSON.stringify({ ...r.j, image: !!r.j.image }));
ok(/^data:image\/png;base64,/.test(r.j.image || ''), 'amazon picture (sniffed type)');
r = await call('/api/unfurl', { url: 'https://www.amazon.ca/gp/aw/d/B0MOBILE?th=1' }, J);
ok(r.j.name === 'Cozy Mitts' && r.j.price === 1056.99 && /^data:image\//.test(r.j.image || ''), 'amazon phone page: title cleaned, price, hiRes picture: ' + JSON.stringify({ ...r.j, image: !!r.j.image }));
// Google ad link goes to the store in adurl; microdata price and picture
r = await call('/api/unfurl', { url: 'https://www.google.com/aclk?sa=L&ai=x&adurl=https://www.quarkshoes.com/boot?gad_source%3D1' }, J);
ok(r.j.name === 'Quark Winter Boot' && r.j.price === 111.99 && r.j.store === 'Quark Shoes' && r.j.url.startsWith('https://www.quarkshoes.com/') && /^data:image\/jpeg/.test(r.j.image || ''), 'google ad link + microdata: ' + JSON.stringify({ ...r.j, image: !!r.j.image }));
for (const bad of ['http://localhost/x', 'http://192.168.1.1/', 'ftp://x.com/a', 'https://user:pw@x.com/', 'javascript:alert(1)', 'http://intranet/']) {
  r = await call('/api/unfurl', { url: bad }, J); ok(r.j.error === 'bad_link', 'refused ' + bad);
}
ok((await call('/api/unfurl', { url: 'https://www.toyshop.ca/' })).status === 401, 'unfurl needs sign in');

// ===== L3: kid logins =====
{
  const ki = await call('/api/family/invite', { kid: true }, J);
  ok(ki.j.ok && ki.j.kid === true, 'grown-up makes a kid invite');
  const kp = await call('/api/family/peek?code=' + ki.j.code, null, '', '10.9.0.1');
  ok(kp.j.ok && kp.j.kid === true && kp.j.members.length === 0, 'kid code lists no grown-up logins to pick');
  ok((await call('/api/family/join', { code: ki.j.code, member: jeffId }, '', '10.9.0.1')).status === 404, 'kid code cannot sign in as a grown-up');
  const kj = await call('/api/family/join', { code: ki.j.code, name: 'Emily' }, '', '10.9.0.1');
  ok(kj.j.ok && kj.j.members.find(m => m.id === kj.j.me).kid === true, 'kid joined, marked kid');
  const K = kj.j.key, kidId = kj.j.me, kidPerson = kj.j.members.find(m => m.id === kidId).person;
  const y = 2026, now = Date.now();
  await call('/api/sync', { since: 0, changes: [
    { id: 'gSanta', kind: 'gift', data: { name: 'Bike from Santa', for: [kidPerson], type: 'santa', cost: 300, year: y, updated: now } },
    { id: 'gSock', kind: 'gift', data: { name: 'Candy cane', for: [kidPerson], type: 'stocking', cost: 3, year: y, updated: now } },
    { id: 'gSantaJ', kind: 'gift', data: { name: 'Santa gift for Leslie', for: ['pLes'], type: 'santa', cost: 50, year: y, updated: now } },
    { id: 'gPlain', kind: 'gift', data: { name: 'Board game for everyone', for: [kidPerson, 'pLes'], type: 'xmas', cost: 40, year: y, updated: now } }
  ] }, J);
  let kr = await call('/api/sync', { since: 0 }, K);
  const raw = JSON.stringify(kr.j.rows);
  ok(!/Bike from Santa|Candy cane|Santa gift for Leslie|"santa"|"stocking"/.test(raw), 'kid gets no Santa or stocking gifts at all (not even names or types)');
  ok(kr.j.rows.some(x => x.id === 'gPlain' && x.data.name === 'Board game for everyone'), 'kid gets normal gifts');
  ok(kr.j.rows.filter(x => ['gSanta', 'gSock', 'gSantaJ'].includes(x.id)).every(x => x.data.gone), 'Santa gifts arrive only as gone');
  // a gift that becomes a Santa gift later disappears from the kid
  await call('/api/sync', { since: 0, changes: [{ id: 'gPlain', kind: 'gift', data: { name: 'Board game for everyone', for: [kidPerson, 'pLes'], type: 'santa', cost: 40, year: y, updated: now + 10 } }] }, J);
  kr = await call('/api/sync', { since: kr.j.seq }, K);
  ok(kr.j.rows.some(x => x.id === 'gPlain' && x.data.gone), 'gift turned into a Santa gift is removed from the kid');
  // kid cannot change or overwrite Santa gifts, cannot make one
  r = await call('/api/sync', { since: 0, changes: [{ id: 'gSanta', kind: 'gift', data: { name: 'hack', type: 'xmas', updated: now + 999999 } }, { id: 'gKid1', kind: 'gift', data: { name: 'Mug for Mom', for: [jeffPerson], type: 'santa', secretFor: jeffPerson, secretMode: 'hide', updated: now + 20 } }] }, K);
  ok(r.j.rejected.includes('gSanta'), 'kid cannot overwrite a Santa gift');
  const jr = await call('/api/sync', { since: 0 }, J);
  ok(jr.j.rows.find(x => x.id === 'gSanta').data.name === 'Bike from Santa', 'Santa gift unchanged');
  ok(jr.j.rows.find(x => x.id === 'gKid1').data.gone && !JSON.stringify(jr.j.rows).includes('Mug for Mom'), 'kid gift kept secret from Jeff (hidden)');
  // kid secret works for others
  const lr = await call('/api/sync', { since: 0 }, L);
  ok(lr.j.rows.find(x => x.id === 'gKid1') && lr.j.rows.find(x => x.id === 'gKid1').data.type === 'xmas', 'kid gift saved as a normal gift (type forced to xmas)');
  // kid cannot mark themselves a grown-up
  await call('/api/sync', { since: 0, changes: [{ id: kidPerson, kind: 'person', data: { name: 'Emily', kid: false, updated: now + 30 } }] }, K);
  const pr = (await call('/api/sync', { since: 0 }, J)).j.rows.find(x => x.id === kidPerson);
  ok(pr && pr.data.kid === true, 'kid flag cannot be removed from the phone');
  await call('/api/sync', { since: 0, changes: [{ id: 'pNotKid', kind: 'person', data: { name: 'Fake', kid: true, updated: now } }] }, J);
  ok(!(await call('/api/sync', { since: 0 }, J)).j.rows.find(x => x.id === 'pNotKid').data.kid, 'kid flag cannot be set from a phone');
  // kid invite codes: only for the kid's own other device
  const kdev = await call('/api/family/invite', {}, K);
  ok(kdev.j.ok && kdev.j.kid === true, 'kid can make a code for their own other device');
  const kpk = await call('/api/family/peek?code=' + kdev.j.code, null, '', '10.9.0.2');
  ok(kpk.j.members.length === 1 && kpk.j.members[0].id === kidId && kpk.j.people.length === 0, 'kid device code only shows the kid');
  ok((await call('/api/family/join', { code: kdev.j.code, name: 'Sneaky' }, '', '10.9.0.2')).status === 404, 'kid code cannot add a new person');
  ok((await call('/api/family/join', { code: kdev.j.code, member: kidId }, '', '10.9.0.2')).j.ok, 'kid signs in on a second device');
  // photo on a Santa gift is hidden from the kid
  await call('/api/photo', { id: 'phSanta', gift: 'gSanta', data: 'data:image/png;base64,' + PNG.toString('base64') }, J);
  ok((await call('/api/photo/phSanta', null, K)).status === 404 && (await call('/api/photo/phSanta', null, J)).status === 200, 'Santa gift photo hidden from kid');
  // L5: noKid hides a gift from kids on any occasion (Easter Bunny)
  const n5 = Date.now() + 50, bun = (o = {}) => ({ name: 'Chocolate eggs', for: [kidPerson], type: 'occeaster', cost: 9, year: y, photos: ['phBun1'], updated: n5, noKid: 1, ...o }), kidRow = async id => (await call('/api/sync', { since: 0 }, K)).j.rows.find(x => x.id === id);
  await call('/api/photo', { id: 'phBun1', gift: 'gBun', data: 'data:image/png;base64,AAAA' }, J);
  await call('/api/sync', { since: 0, changes: [{ id: 'gBun', kind: 'gift', data: bun() }, { id: 'gEas', kind: 'gift', data: bun({ name: 'Skipping rope', noKid: undefined, photos: [] }) }] }, J);
  let kraw = JSON.stringify((await call('/api/sync', { since: 0 }, K)).j);
  ok((await kidRow('gBun')).data.gone && !/Chocolate eggs|noKid/.test(kraw), 'kid never receives an Easter Bunny gift'); ok(/Skipping rope/.test(kraw), 'kid still gets a plain Easter gift');
  ok((await call('/api/photo/phBun1', null, K)).status === 404 && (await call('/api/photo/phBun1', null, J)).status === 200, 'its photo is hidden from the kid');
  const lb = (await call('/api/sync', { since: 0 }, L)).j.rows.find(x => x.id === 'gBun'); ok(lb && lb.data.noKid && lb.data.name === 'Chocolate eggs', 'the other grown-up sees it');
  const kb = await call('/api/sync', { since: 0, changes: [{ id: 'gBun', kind: 'gift', data: bun({ name: 'hack', noKid: 0, updated: n5 + 99 }) }, { id: 'gKidE', kind: 'gift', data: { name: 'Painted egg', for: ['pLes'], type: 'occeaster', noKid: 1, year: y, updated: n5 } }] }, K);
  ok(kb.j.rejected.includes('gBun'), 'kid cannot overwrite it'); ok((await kidRow('gKidE')).data.name === 'Painted egg', 'a kid cannot hide their own gift from themselves');
  await call('/api/sync', { since: 0, changes: [{ id: 'gEas', kind: 'gift', data: bun({ name: 'Skipping rope', photos: [], updated: n5 + 5 }) }] }, J); ok((await kidRow('gEas')).data.gone, 'a gift marked later disappears from the kid');
  ok((await call('/api/health')).j.loader === 'L5', 'loader L5');
}

// admin
for (let i = 0; i < 5; i++) await fetch(s.base + '/admin/upload', { method: 'POST', headers: { 'X-Admin': 'nope', 'X-Test-Ip': '10.5.5.5' }, body: '{}' });
p = await fetch(s.base + '/admin/upload', { method: 'POST', headers: { 'X-Admin': 'test-admin-pw', 'X-Test-Ip': '10.5.5.5' }, body: '{}' }); ok(p.status === 429, 'admin lockout after 5 wrong');
p = await fetch(s.base + '/admin/upload', { method: 'POST', headers: { 'X-Admin': 'test-admin-pw', 'X-Test-Ip': '10.5.5.6' }, body: JSON.stringify({ app: 'other', html: 'x'.repeat(2000), sw: 'x', build: 'b1', manifest: '{}', icon_svg: 'x', i192: 'x', i512: 'x', apple: 'x' }) });
ok((await p.json()).error === 'wrong_app', 'other app file refused');

await s.close();
console.log(`server tests: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
