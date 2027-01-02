'use strict';
/* PresentPulse: gift tracker (Christmas, birthdays and more) shared between two phones. */
const APP = { build: '__BUILD__', name: 'PresentPulse', support: 'presentpulse@shotpulse.app' };
const LS = 'pp.v1';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const thisYear = () => new Date().getFullYear();
const TYPES = { xmas: { e: '🎁', n: 'Christmas' }, santa: { e: '🎅', n: 'Santa' }, stocking: { e: '🧦', n: 'Stocking' } };
const STATUS = { bought: { n: 'Bought', s: 'Bought' }, list: { n: 'On the list', s: 'To buy' }, wrapped: { n: 'Wrapped', s: 'Wrapped' } };   // shown in this order
const SORTS = [['new', 'Newest first'], ['old', 'Oldest first'], ['high', 'Price: high to low'], ['low', 'Price: low to high'], ['name', 'Name A to Z'], ['person', 'Person'], ['status', 'Status']];
const DECOYS = ['A lump of coal', 'Dirty socks', 'One used sock', 'A potato', 'Fruitcake from 1987', 'An empty box', 'A pet rock', 'Expired coupons', 'Belly button lint', 'Half a sandwich', 'A very ugly sweater', 'Socks with holes', 'A rubber band ball', 'A single mitten', 'Last year’s calendar', 'A bag of sand', 'A broken umbrella', 'Half-used toothpaste', 'An IOU', 'A twig', 'A participation trophy', 'A box of air', 'Cold leftovers', 'A wet noodle', 'Reindeer droppings', 'A re-gifted candle'];
const FAKES = id => id === 'xmas' ? DECOYS : DECOYS.filter(x => !/coal|Reindeer|Fruitcake/.test(x));   // the Christmas jokes stay at Christmas
const fakeFor = d => { const L = FAKES(occOf(d)); return L[Math.floor(Math.random() * L.length)]; };
const EMOJIS = ['', '🎅', '🤶', '🧑‍🎄', '🧝', '🧝‍♀️', '⛄', '☃️', '🦌', '🐻‍❄️', '🐧', '🧸', '🎄', '⭐', '🍪', '🍭', '🎀', '🔔', '🐶', '🐱', '👶', '👧', '👦', '👩', '👨', '👵', '👴', '🦊', '🦄', '🐰', '⚽', '🏒', '🎮', '🎨', '🎸', '📚'];
const OLD_GOLD = '#c98a12', GOLD = '#946000', colOf = c => c === OLD_GOLD ? GOLD : c;   // white letters could not be read on the first gold
const COLORS = ['#b3202a', '#1e6b3c', GOLD, '#2b5d9b', '#7b3fa0', '#c2185b', '#00796b', '#6d4c41'];

/* ---------- state ---------- */
const blank = () => ({ key: '', me: '', hh: null, members: [], seq: 0, gifts: {}, people: {}, wishes: {}, queue: {}, photoQ: {}, ui: { tab: 'gifts', occ: 'xmas', year: thisYear(), person: '', status: 'all', q: '', carryOff: {} }, prefs: { snow: true, theme: 'auto', lastFor: [] } });
let S = blank();
try { const t = JSON.parse(localStorage.getItem(LS) || 'null'); if (t) S = Object.assign(blank(), t, { ui: Object.assign(blank().ui, t.ui), prefs: Object.assign(blank().prefs, t.prefs) }); } catch (e) {}
const save = () => { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) { toast('Phone storage is full'); } };
const isKid = () => { const m = S.members.find(x => x.id === S.me); return !!(m && m.kid); };   // kid login: never shown Santa or stocking (the server leaves those gifts out too)
const myPerson = () => { const m = S.members.find(x => x.id === S.me); return m ? m.person : ''; };
const memberName = id => { const m = S.members.find(x => x.id === id); return m ? m.name : 'Someone'; };
const ordOf = p => (typeof p.order === 'number' && isFinite(p.order) ? p.order : 1e9);
const people = () => Object.values(S.people).filter(p => !p.deleted).sort((a, b) => ordOf(a) - ordOf(b) || (b.id === myPerson()) - (a.id === myPerson()) || (!!b.member || !!b.app) - (!!a.member || !!a.app) || a.name.localeCompare(b.name));
const personName = id => (S.people[id] && !S.people[id].deleted) ? S.people[id].name : 'Someone';
const gifts = () => Object.values(S.gifts).filter(g => !g.deleted && !g.gone);
const appPerson = p => p && (p.member || p.app);
const boxOf = kind => kind === 'gift' ? S.gifts : kind === 'wish' ? S.wishes : kind === 'person' ? S.people : null;
const wishes = () => Object.values(S.wishes).filter(w => !w.deleted);
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const addDays = (iso, n) => { const d = new Date((iso || today()) + 'T12:00'); d.setDate(d.getDate() + n); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const daysUntil = iso => Math.round((new Date(iso + 'T12:00') - new Date(today() + 'T12:00')) / 864e5);
const isUrl = s => /^https?:\/\/\S+\.\S+/i.test(String(s || '').trim());

/* ---------- small UI helpers ---------- */
function money(n) { n = Number(n) || 0; return '$' + n.toLocaleString('en-CA', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
let toastT;
function toast(msg, act) {
  const t = $('#toast'); t.innerHTML = esc(msg) + (act ? ` <button class="tbtn" id="toastAct">${esc(act.label)}</button>` : ''); t.classList.add('on');
  if (act) $('#toastAct').onclick = () => { t.classList.remove('on'); act.fn(); };
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), act ? 5000 : 2600);
}
function avatar(p, size = 34) {
  if (!p) return `<span class="av" style="width:${size}px;height:${size}px">?</span>`;
  if (p.photo) return `<img class="av avp" data-ph="${esc(p.photo)}" alt="" style="width:${size}px;height:${size}px">`;
  if (p.look) { const svg = lookSVG(p.look, 'head'); if (svg) return `<span class="av avl" style="width:${size}px;height:${size}px">${svg}</span>`; }
  let h = 0; for (const c of p.id) h = (h * 31 + c.charCodeAt(0)) | 0;
  const col = colOf(p.color) || COLORS[Math.abs(h) % COLORS.length];
  return `<span class="av" style="width:${size}px;height:${size}px;background:${p.emoji ? 'var(--chip)' : col};font-size:${Math.round(size * (p.emoji ? .6 : .45))}px">${p.emoji ? p.emoji : esc((p.name || '?').slice(0, 1).toUpperCase())}</span>`;
}
function xmasLine() {
  const n = new Date(), y = n.getMonth() === 11 && n.getDate() > 25 ? n.getFullYear() + 1 : n.getFullYear();
  const days = Math.round((new Date(y, 11, 25) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5);
  if (days === 0) return 'Merry Christmas! 🎄';
  if (days === 1) return 'Christmas Eve! 1 sleep to go 🦌';
  return days + ' sleeps till Christmas';
}

/* ---------- photos (kept on the phone in IndexedDB, copied to the family list) ---------- */
const IDB = {
  db: null,
  open() { return this.db || (this.db = new Promise((ok, no) => { const r = indexedDB.open('presentpulse', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); })); },
  async run(mode, fn) { const db = await this.open(); return new Promise((ok, no) => { const tx = db.transaction('photos', mode); const req = fn(tx.objectStore('photos')); tx.oncomplete = () => ok(req && req.result); tx.onerror = () => no(tx.error); }); },
  get(id) { return this.run('readonly', s => s.get(id)); },
  put(id, v) { return this.run('readwrite', s => s.put(v, id)); },
  del(id) { return this.run('readwrite', s => s.delete(id)); },
  keys() { return this.run('readonly', s => s.getAllKeys()); }
};
const photoMem = {};
async function photoData(id) {
  if (photoMem[id]) return photoMem[id];
  let d = await IDB.get(id).catch(() => null);
  if (!d && S.key && navigator.onLine) {
    try {
      const r = await fetch('/api/photo/' + id, { headers: { 'X-PP-Key': S.key } });
      if (r.ok) { const b = await r.blob(); d = await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(b); }); IDB.put(id, d).catch(() => {}); }
    } catch (e) {}
  }
  if (d) photoMem[id] = d;
  return d;
}
function hydratePhotos(root = document) {
  $$('img[data-ph]', root).forEach(async img => { if (img.dataset.done) return; img.dataset.done = '1'; const d = await photoData(img.dataset.ph); if (d) img.src = d; else img.classList.add('missing'); });
}
function shrink(file, max, q) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      let w = im.naturalWidth, h = im.naturalHeight; const k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); URL.revokeObjectURL(url);
      let d = c.toDataURL('image/jpeg', q); for (let qq = q - .12; d.length > 430000 && qq > .2; qq -= .12) d = c.toDataURL('image/jpeg', qq);
      ok(d);
    };
    im.onerror = () => { URL.revokeObjectURL(url); no(new Error('not an image')); };
    im.src = url;
  });
}
function squarePhoto(file) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const s = Math.min(im.naturalWidth, im.naturalHeight), c = document.createElement('canvas'); c.width = c.height = 320;
      c.getContext('2d').drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, 0, 0, 320, 320); URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', .8));
    };
    im.onerror = () => { URL.revokeObjectURL(url); no(new Error('not an image')); };
    im.src = url;
  });
}
async function addPhotoFiles(files, receipt) {
  const out = [];
  for (const f of files) {
    try { const d = await shrink(f, receipt ? 1600 : 1100, receipt ? .7 : .72); const id = 'f' + uid(); await IDB.put(id, d); photoMem[id] = d; out.push(id); } catch (e) { toast('That file is not a picture'); }
  }
  return out;
}
async function uploadPhotos() {
  for (const id of Object.keys(S.photoQ)) {
    const d = await photoData(id);
    if (!d) { delete S.photoQ[id]; continue; }
    const r = await api('/api/photo', { id, gift: S.photoQ[id], data: d });
    if (r.ok || r.error === 'bad_photo' || r.error === 'photo_too_big') delete S.photoQ[id];
  }
}

/* ---------- server ---------- */
async function api(path, body) {
  const r = await fetch(path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'X-PP-Key': S.key || '' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
  let j = null; try { j = await r.json(); } catch (e) {}
  if (r.status === 401) { const e = new Error('signed_out'); e.code = 401; throw e; }
  if (!j) throw new Error('server_' + r.status);
  return j;
}

/* ---------- sync: each gift and person is one record; newest change wins ---------- */
let syncing = false, syncAgain = false, syncTimer = 0, failN = 0, net = 'idle', fullResync = false;
function setNet(n) { net = n; const el = $('#pill'); if (el) { el.className = 'pill ' + n; el.textContent = pillText(); } }
function pillText() {
  const w = Object.keys(S.queue).length + Object.keys(S.photoQ).length;
  if (net === 'signedout') return 'Signed out';
  if (net === 'offline') return w ? w + ' waiting' : 'No signal';
  if (net === 'error') return w ? w + ' waiting' : 'Retrying';
  if (w) return 'Saving…';
  return 'Live';
}
function change(kind, rec) {
  rec.updated = Math.max(Date.now(), (Number(rec.updated) || 0) + 1);
  boxOf(kind)[rec.id] = rec;
  S.queue[rec.id] = kind; save(); setNet(net); soon();
}
function soon(ms = 250) { clearTimeout(syncTimer); syncTimer = setTimeout(sync, ms); }
function schedule() { clearTimeout(syncTimer); if (!S.key || document.hidden || net === 'signedout') return; syncTimer = setTimeout(sync, failN ? 60000 : 10000); }
function applyRow(r) {
  const box = boxOf(r.kind); if (!box) return false;
  const d = r.data, loc = box[r.id];
  if (d.gone) { if (!loc) return false; delete box[r.id]; delete S.queue[r.id]; return true; }
  if (loc && S.queue[r.id] && Number(loc.updated) > Number(d.updated)) return false;
  if (loc && JSON.stringify(loc) === JSON.stringify(d)) return false;
  box[r.id] = d; return true;
}
async function sync() {
  if (!S.key) return;
  if (syncing) { syncAgain = true; return; }
  syncing = true; let changed = false;
  try {
    if (Object.keys(S.photoQ).length) await uploadPhotos();
    if (fullResync) { S.seq = 0; fullResync = false; }
    for (let round = 0; round < 12; round++) {
      const ids = Object.keys(S.queue).slice(0, 150);
      const changes = ids.map(id => ({ id, kind: S.queue[id], data: (boxOf(S.queue[id]) || {})[id] })).filter(c => c.data);
      const sent = {}; changes.forEach(c => { sent[c.id] = c.data.updated; });
      ids.forEach(id => { if (!sent[id]) delete S.queue[id]; });
      const res = await api('/api/sync', { since: S.seq, changes });
      if (!res.ok) throw new Error(res.error || 'sync');
      for (const id in sent) { const box = boxOf(S.queue[id]) || {}; if (box[id] && box[id].updated === sent[id]) delete S.queue[id]; }
      if ((res.rejected || []).length) { res.rejected.forEach(id => delete S.queue[id]); fullResync = true; }
      for (const r of res.rows) if (applyRow(r)) changed = true;
      S.seq = res.seq;
      if (JSON.stringify(S.members) !== JSON.stringify(res.members) || JSON.stringify(S.hh) !== JSON.stringify(res.hh)) { S.members = res.members; S.hh = res.hh; changed = true; }
      if (!res.more && !Object.keys(S.queue).length) break;
    }
    failN = 0; setNet('live');
  } catch (e) {
    if (e.code === 401) { setNet('signedout'); toast('This phone was signed out of the family list'); }
    else { failN++; setNet(navigator.onLine ? 'error' : 'offline'); }
  } finally {
    syncing = false; save();
    if (changed) render();
    else setNet(net);
    if (syncAgain) { syncAgain = false; soon(50); } else schedule();
  }
}

/* ---------- money math ---------- */
function yearGifts(y, id = S.ui.occ || 'xmas') { return gifts().filter(g => !g.later && Number(g.year) === Number(y) && occOf(g) === id); }
function totals(y) {
  const by = {}; let spent = 0, planned = 0, n = 0;
  for (const g of yearGifts(y)) {
    const f = (g.for || []).length ? g.for : ['_none'];
    n++;
    if (g.fake) { f.forEach(p => { (by[p] = by[p] || { spent: 0, planned: 0, n: 0 }).n++; }); continue; }
    if (g.returned) { n--; continue; }
    const c = Number(g.cost) || 0, share = c / f.length, bought = g.status !== 'list';
    planned += c; if (bought) spent += c;
    f.forEach(p => { const t = by[p] = by[p] || { spent: 0, planned: 0, n: 0 }; t.n++; t.planned += share; if (bought) t.spent += share; });
  }
  return { by, spent, planned, n };
}
function years() {
  const s = new Set([thisYear(), Number(S.ui.year)]); gifts().forEach(g => { if (g.year && occOf(g) === (S.ui.occ || 'xmas')) s.add(Number(g.year)); });
  return [...s].sort((a, b) => b - a);
}
function carryList(y) { return gifts().filter(g => !g.later && !g.fake && g.status === 'list' && Number(g.year) < Number(y) && occOf(g) === (S.ui.occ || 'xmas')); }
const carryKey = y => (S.ui.occ === 'xmas' ? '' : S.ui.occ) + y;

/* ---------- rendering ---------- */
function render() {
  document.documentElement.dataset.theme = S.prefs.theme;
  document.body.classList.toggle('snow', !!S.prefs.snow);
  checkOcc(); paintOcc(); const ox = $('#occs') ? $('#occs').scrollLeft : 0;
  if (!S.key) { $('#app').innerHTML = welcomeView(); $('#nav').hidden = true; $('#fab').hidden = true; $('#top').hidden = true; fitTop(); return; }
  $('#top').hidden = false; $('#nav').hidden = false;
  $('#famname').textContent = S.hh ? S.hh.name : 'PresentPulse';
  $('#yearbtn').textContent = S.ui.year + ' ▾';
  $('#xmas').textContent = occLine(curOcc());
  setNet(net);
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === S.ui.tab));
  if (S.ui.tab !== 'people' && S.ui.reorder) S.ui.reorder = false;
  $('#fab').hidden = S.ui.tab === 'settings' || !!S.ui.reorder;
  const v = { gifts: giftsView, wishes: wishesView, people: peopleView, later: laterView, settings: settingsView }[S.ui.tab] || giftsView;
  $('#app').innerHTML = v(); occScroll(ox);
  hydratePhotos($('#app'));
  const sr = $('#sheet').dataset.key === 'search' && $('#sres'); if (sr) { sr.innerHTML = searchResults(); hydratePhotos(sr); }   // a tap or a sync while searching
  fitTop();
}

const sumB = t => `<b${t.length > 8 ? ' class="long"' : ''}>${t}</b>`;   // big totals get smaller digits so they stay in their box
function fitTop() {   // the header is fixed (sticky headers come out blurry on iPhone); leave room for it
  const h = $('#top'); document.body.style.paddingTop = h && !h.hidden ? h.offsetHeight + 'px' : '0px';
}
addEventListener('resize', fitTop);
if (window.ResizeObserver) new ResizeObserver(fitTop).observe($('#top'), { box: 'border-box' });   // the bar can change height without a resize
addEventListener('orientationchange', () => setTimeout(fitTop, 300));
function welcomeView() {
  const code = (location.pathname.match(/^\/j\/([A-Za-z0-9]+)/) || [])[1] || '';
  return `<div class="welcome">
    <div class="wlogo"><img src="/icon.svg?v=${APP.build}" alt="" width="96" height="96"></div>
    <h1>PresentPulse</h1>
    <p class="tag">Every gift, sorted. Together.</p>
    <div class="card">
      <h2>New here?</h2>
      <label class="lbl" for="wName">Your first name</label>
      <input id="wName" autocapitalize="words" class="inp" maxlength="30" autocomplete="given-name" placeholder="e.g. Jeff">
      <button class="btn primary big" data-act="create">🎁 Start our gift list</button>
    </div>
    <div class="card">
      <h2>Got a code?</h2>
      <p class="muted">Your partner can show you a code or QR in their app.</p>
      ${homeApp() ? '<p class="muted small">Signed out, or used PresentPulse in Safari before? This Home Screen app needs its own sign-in. Ask someone on your list for a code (Settings, Invite someone, then your name), type it here and tap your name. Everything comes back.</p>' : ''}
      <input id="wCode" class="inp code" maxlength="8" autocapitalize="characters" autocomplete="off" placeholder="ABC123" value="${esc(code.toUpperCase())}">
      <button class="btn green big" data-act="peek">Join the family list</button>
      <div id="joinBox"></div>
    </div>
  </div>`;
}

function giftCard(g, tag) {
  const t = TYPES[g.type] || TYPES.xmas, mine = g.by === S.me;
  const forTxt = (g.for || []).map(personName).join(', ') || 'No one yet';
  const ph = (g.photos || [])[0];
  const thumb = ph ? `<img class="thumb" data-ph="${esc(ph)}" alt="">` : `<span class="thumb te">${t.e}</span>`;
  let secret = '';
  if (g.fake) secret = `<span class="tagx sh">🤫 top secret</span>`;
  else if (g.secretFor && mine) secret = `<span class="tagx sh">🤫 ${esc(personName(g.secretFor))} sees ${g.secretMode === 'hide' ? 'nothing' : '“' + esc(g.decoy || 'A lump of coal') + '”'}</span>`;
  let rem = g.remDate ? `<span class="tagx">📅 ${esc(g.remTitle || 'Reminder')} ${esc(fmtDate(g.remDate))}</span>` : '';
  if (g.returned) rem += `<span class="tagx">↩ Returned</span>`;
  else if (g.returnBy && !g.kept) { const dd = daysUntil(g.returnBy); rem += `<span class="tagx ${dd <= 7 ? 'due' : ''}">↩ Return by ${esc(fmtDate(g.returnBy))}${dd >= 0 && dd <= 14 ? ' (' + (dd === 0 ? 'today' : dd + 'd') + ')' : dd < 0 ? ' (passed)' : ''}</span>`; }
  if (tag === true) rem = occTag(g) + rem;
  if (g.link && !g.fake) rem += `<a class="tagx lnk" href="${esc(g.link)}" target="_blank" rel="noopener" data-act="link">🔗 Link</a>`;
  return `<div class="gift s-${g.status}${g.returned ? ' returned' : ''}" data-act="open" data-id="${g.id}">
    ${thumb}
    <div class="gmain"><div class="gname">${t !== TYPES.xmas ? `<span title="${t.n}">${t.e}</span> ` : g.noKid ? `<span title="Hidden from kids">${occOf(g) === 'occeaster' ? '🐰' : '🙈'}</span> ` : ''}${esc(g.name || 'Gift')}</div>
      <div class="gsub"><span class="favs">${(g.for || []).slice(0, 4).map(id => avatar(S.people[id], 18)).join('')}</span>for ${esc(forTxt)}${g.store ? ' · ' + esc(g.store) : ''}</div>
      ${secret || rem ? `<div class="gtags">${secret}${rem}</div>` : ''}</div>
    <div class="gright">${g.fake ? '' : priceHtml(g)}
      ${g.fake ? '' : `<button class="st ${g.status}" data-act="cycle" data-id="${g.id}">${STATUS[g.status] ? STATUS[g.status].s : 'To buy'}</button>`}</div>
  </div>`;
}
/* a gift for several people: on one person's list show their share, otherwise the full price with the share under it */
const addedAt = g => Number(g.created) || Number(g.updated) || 0;
function sortGifts(list, how) {
  const ord = { bought: 0, list: 1, wrapped: 2 }, share = g => { const c = Number(g.cost) || 0, n = (g.for || []).length; return S.ui.person && n > 1 ? c / n : c; };
  const byName = (a, b) => String(a.name || '').localeCompare(String(b.name || ''));
  const f = {
    new: (a, b) => addedAt(b) - addedAt(a), old: (a, b) => addedAt(a) - addedAt(b),
    high: (a, b) => share(b) - share(a) || byName(a, b), low: (a, b) => share(a) - share(b) || byName(a, b),
    name: byName, status: (a, b) => (ord[a.status] - ord[b.status]) || addedAt(b) - addedAt(a),
    person: (a, b) => personName((a.for || [])[0]).localeCompare(personName((b.for || [])[0])) || byName(a, b)
  }[how] || ((a, b) => addedAt(b) - addedAt(a));
  return list.sort(f);
}
function priceHtml(g) {
  const c = Number(g.cost) || 0, n = (g.for || []).length;
  if (!c) return '<div class="price"></div>';
  if (n > 1 && S.ui.tab === 'gifts' && S.ui.person && g.for.includes(S.ui.person)) return `<div class="price">${money(c / n)}</div><div class="pshare">of ${money(c)} ÷ ${n}</div>`;
  if (n > 1) return `<div class="price">${money(c)}</div><div class="pshare">${money(c / n)} each</div>`;
  return `<div class="price">${money(c)}</div>`;
}
function fmtDate(d) { try { return new Date(d + 'T12:00').toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' }); } catch (e) { return d; } }

function searchGifts(list, q) {
  q = String(q || '').trim().toLowerCase();
  return q ? list.filter(g => [g.name, g.store, g.note, ...(g.for || []).map(personName)].join(' ').toLowerCase().includes(q)) : list;
}
/* Gift search has its own full-height screen (like the gift form). Typing there only changes the results inside that screen,
   so the page under it never changes height and iPhone has no reason to scroll. (t19/t20 kept the box on the page; iPhone
   still jumped, and forcing the scroll back in t20 made it worse.) Search covers every gift this year, for everyone. */
function searchSheet() {
  openSheet(`<div class="sh-head"><button class="icon" data-act="qdone" aria-label="Close">✕</button><h2>Search gifts</h2><span></span></div>
  <div class="sbar"><input id="sq" class="inp" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Name, person, store or note" value="${esc(S.ui.q)}"></div>
  <div class="form" id="sres">${searchResults()}</div>
  <div class="sh-foot"><button class="btn primary big" data-act="qdone">Show on my list</button></div>`, 'full', 'search');
}
function searchResults() {
  const q = S.ui.q.trim();
  if (!q) return `<p class="muted center pad">Type a gift, a person, a store or a word from a note.</p>`;
  const L = sortGifts(searchGifts(yearGifts(S.ui.year), q), S.ui.sort || 'new');
  const other = sortGifts(searchGifts(gifts().filter(g => !g.later && occOf(g) !== S.ui.occ), q), 'new').slice(0, 40);   // did we already get one for another occasion?
  const more = other.length ? `<h2 class="h">On your other occasions</h2><div class="list">${other.map(g => giftCard(g, true)).join('')}</div>` : '';
  return L.length ? `<p class="muted small pad">${L.length} gift${L.length === 1 ? '' : 's'} in ${esc(S.ui.year)}</p><div class="list">${L.map(g => giftCard(g)).join('')}</div>` + more : more || `<div class="empty"><div class="big">🔍</div>Nothing matches.</div>`;
}
function giftsView() {
  const P = giftsParts();
  return `${occBar()}<div id="gtop">${P.top}</div>
  <div class="search"><span class="qwrap"><button id="qbtn" class="inp qbtn${S.ui.q ? ' has' : ''}" data-act="search">🔍 ${S.ui.q ? esc(S.ui.q) : 'Search gifts'}</button>${S.ui.q ? `<button class="qclear" data-act="qclear" aria-label="Clear search">✕</button>` : ''}</span><label class="sortbox"><span>Sort</span><select id="sort" class="inp" aria-label="Sort gifts">${SORTS.map(([k, n]) => `<option value="${k}" ${(S.ui.sort || 'new') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
  <div class="list" id="glist">${P.list}</div>`;
}
function giftsParts() {
  const y = S.ui.year, T = totals(y);
  let list = yearGifts(y);
  if (S.ui.person) list = list.filter(g => (g.for || []).includes(S.ui.person));
  if (S.ui.status !== 'all') list = list.filter(g => g.status === S.ui.status);
  list = searchGifts(list, S.ui.q);
  sortGifts(list, S.ui.sort || 'new');
  const pt = S.ui.person ? (T.by[S.ui.person] || { spent: 0, planned: 0, n: 0 }) : { spent: T.spent, planned: T.planned, n: T.n };
  const carry = carryList(y), showCarry = carry.length && !S.ui.carryOff[carryKey(y)] && Number(y) >= thisYear();
  const others = S.members.filter(m => m.id !== S.me).length;
  const here = occPeople(S.ui.occ, y);
  const top = `
  ${!others && !S.ui.inviteOff && !isKid() ? `<div class="banner gold"><b>💌 Invite your partner</b><span>Share the list so you both see gifts update live.</span><div class="row"><button class="btn primary" data-act="invite">Invite</button><button class="btn ghost" data-act="inviteOff">Later</button></div></div>` : ''}
  ${returnsBanner()}
  ${nudgeBanner()}
  ${showCarry ? `<div class="banner"><b>${carry.length} gift${carry.length > 1 ? 's' : ''} from past years never got bought</b><span>Bring them onto the ${y} list?</span><div class="row"><button class="btn green" data-act="carry">Pick gifts</button><button class="btn ghost" data-act="carryOff">No thanks</button></div></div>` : ''}
  <div class="sum">
    <div>${sumB(money(pt.spent))}<span>spent</span></div>
    <div>${sumB(money(Math.max(0, pt.planned - pt.spent)))}<span>still to buy</span></div>
    <div><b>${pt.n}</b><span>gift${pt.n === 1 ? '' : 's'}</span></div>
  </div>
  <div class="chips wrap">
    <button class="chip ${!S.ui.person ? 'on' : ''}" data-act="fperson" data-id="">Everyone</button>
    ${here.map(p => `<button class="chip ${S.ui.person === p.id ? 'on' : ''}" data-act="fperson" data-id="${p.id}">${avatar(p, 22)} ${esc(p.name)}</button>`).join('')}
    <button class="chip add" data-act="${!isKid() && people().some(p => !inOcc(p, S.ui.occ)) ? 'occppl' : 'newperson'}">+ Person</button>
  </div>
  <div class="seg">
    ${[['all', 'All'], ['bought', 'Bought'], ['list', 'To buy'], ['wrapped', 'Wrapped']].map(([k, n]) => `<button class="${S.ui.status === k ? 'on' : ''}" data-act="fstatus" data-id="${k}">${n}</button>`).join('')}
  </div>`;
  return { top, list: list.length ? list.map(g => giftCard(g)).join('') : emptyGifts() };
}
function dueReturns() { return gifts().filter(g => g.returnBy && !g.kept && !g.returned && !g.fake && daysUntil(g.returnBy) <= 14 && daysUntil(g.returnBy) >= -3).sort((a, b) => a.returnBy.localeCompare(b.returnBy)); }
function returnsBanner() {
  const L = dueReturns(); if (!L.length) return '';
  const g = L[0], dd = daysUntil(g.returnBy);
  return `<div class="banner red"><b>↩ ${L.length === 1 ? 'Return coming up' : L.length + ' returns coming up'}</b><span>${esc(g.name)}: return by ${esc(fmtDate(g.returnBy))}${dd === 0 ? ' (today!)' : dd < 0 ? ' (date passed)' : ' (' + dd + ' day' + (dd === 1 ? '' : 's') + ')'}${L.length > 1 ? ' and ' + (L.length - 1) + ' more' : ''}</span><div class="row"><button class="btn primary" data-act="returns">See returns</button></div></div>`;
}
function returnsSheet() {
  const L = dueReturns();
  if (!L.length) return closeSheet();
  openSheet(`<div class="sh-head"><button class="icon" data-act="close" aria-label="Close">✕</button><h2>Returns coming up</h2><span></span></div>
  <div class="form">${L.map(g => { const dd = daysUntil(g.returnBy); return `<div class="card"><b>${esc(g.name)}</b><span class="muted small">for ${esc((g.for || []).map(personName).join(', ') || 'no one yet')}${g.store ? ' · ' + esc(g.store) : ''} · return by ${esc(fmtDate(g.returnBy))} ${dd === 0 ? '(today)' : dd < 0 ? '(passed)' : '(' + dd + ' days)'}</span>
    <div class="row"><button class="btn green small" data-act="rkeep" data-id="${g.id}">Keeping it</button><button class="btn ghost small" data-act="rdone" data-id="${g.id}">Returned it</button><button class="btn ghost small" data-act="rcal" data-id="${g.id}">📅 Calendar</button></div></div>`; }).join('')}</div>`);
}
function emptyGifts() {
  if (S.ui.q || S.ui.status !== 'all') return `<div class="empty"><div class="big">🔍</div>Nothing matches.</div>`;
  const o = curOcc();
  if (o.id !== 'xmas' && !isKid() && !occPeople(o.id).length) return `<button class="empty tapadd" data-act="occppl"><span class="big">${esc(o.emoji)}</span><b>Nobody on ${esc(o.name)} yet</b><span>Tap to pick the people. You can bring over anyone you already have.</span></button>`;
  return `<button class="empty tapadd" data-act="addgift"><span class="big">${o.id === 'xmas' ? '🎁' : esc(o.emoji)}</span><b>No gifts yet${S.ui.person ? ' for ' + esc(personName(S.ui.person)) : ''}</b><span>Tap the present or the big <b>+</b> to add one. Just a name is enough.</span></button>`;
}

function peopleView() {
  const y = S.ui.year, T = totals(y), o = curOcc(), each = o.when === 'each', ps = occPeople(o.id, y), many = occs().length > 1 && !isKid();
  if (each) ps.sort((a, b) => (nextDay(o, a) || '9').localeCompare(nextDay(o, b) || '9'));   // next one first
  return `${occBar()}<div class="sum"><div>${sumB(money(T.spent))}<span>spent in ${y}</span></div><div>${sumB(money(T.planned))}<span>planned total</span></div><div><b>${T.n}</b><span>gifts</span></div></div>
  <div class="ptools"><p class="muted small pad">${S.ui.reorder ? 'Tap the arrows to move people up or down. Everyone sees the same order.' : each ? 'The next one is at the top. Tap ✏️ to change a date.' : 'A gift for several people is split evenly between them.'}</p>
  ${ps.length > 1 && !each ? `<button class="btn small ${S.ui.reorder ? 'green' : 'ghost'}" data-act="reorder">${S.ui.reorder ? '✓ Done' : '↕ Reorder'}</button>` : ''}</div>
  <div class="list">${ps.map((p, i) => {
    if (S.ui.reorder) return `<div class="person reord">${avatar(p, 44)}<div class="gmain"><div class="gname">${esc(p.name)}</div></div>
      <button class="icon mv" data-act="pmove" data-id="${p.id}" data-dir="-1" aria-label="Move ${esc(p.name)} up" ${i === 0 ? 'disabled' : ''}>▲</button><button class="icon mv" data-act="pmove" data-id="${p.id}" data-dir="1" aria-label="Move ${esc(p.name)} down" ${i === ps.length - 1 ? 'disabled' : ''}>▼</button></div>`;
    const t = T.by[p.id] || { spent: 0, planned: 0, n: 0 }, pct = t.planned ? Math.round(100 * t.spent / t.planned) : 0;
    return `<div class="person" data-act="fpersonGo" data-id="${p.id}">${avatar(p, 44)}
      <div class="gmain"><div class="gname">${esc(p.name)}${p.id === myPerson() ? ' <span class="muted small">(you)</span>' : ''}${p.kid ? '<span class="kidtag">Kid</span>' : ''}</div>
      <div class="gsub">${t.n} gift${t.n === 1 ? '' : 's'} · ${money(t.spent)} spent of ${money(t.planned)}</div>
      ${each ? whenLine(o, p) : ''}
      <div class="bar"><i style="width:${pct}%"></i></div></div>
      <button class="icon" data-act="editperson" data-id="${p.id}" aria-label="Edit ${esc(p.name)}">✏️</button></div>`;
  }).join('')}</div>
  ${T.by._none ? `<p class="muted small pad">${T.by._none.n} gift(s) not for anyone yet: ${money(T.by._none.planned)}</p>` : ''}
  ${!ps.length && o.id !== 'xmas' ? `<button class="empty tapadd" data-act="${isKid() ? 'newperson' : 'occppl'}"><span class="big">${esc(o.emoji)}</span><b>Nobody on ${esc(o.name)} yet</b><span>Tap to pick the people. You can bring over anyone you already have.</span></button>` : ''}
  ${many ? `<button class="btn ghost wide" data-act="occppl">👪 Choose who’s on ${esc(o.name)}</button>` : ''}
  <button class="btn ghost wide" data-act="newperson">+ Add a ${many ? 'new ' : ''}person</button>`;
}
function whenLine(o, p) {
  const d = nextDay(o, p); if (!d) return '<div class="gsub">No date yet</div>';
  const n = daysUntil(d), note = dayNote(o, p, d); return `<div class="gsub"><b class="${n <= 21 ? 'soon' : ''}">${esc(shortDay(d))}</b> · ${sleeps(n)}${note ? ' · ' + note : ''}</div>`;
}

function laterView() {
  const L = gifts().filter(g => g.later).sort((a, b) => b.updated - a.updated);
  const rem = [];
  gifts().forEach(g => { if (g.remDate && g.remDate >= today()) rem.push({ g, date: g.remDate, title: g.remTitle || 'Reminder', e: '📅' }); if (g.returnBy && !g.kept && !g.returned && g.returnBy >= addDays(today(), -3)) rem.push({ g, date: g.returnBy, title: 'Return by', e: '↩' }); });
  occs().forEach(o => upcoming(o, 90).forEach(u => rem.push({ o, date: u.date, title: o.when === 'each' ? nameList(u.people.map(p => p.name)) : o.name, e: o.emoji })));
  const many = occs().length > 1;
  rem.sort((a, b) => a.date.localeCompare(b.date)); rem.length = Math.min(rem.length, 15);
  return `<h2 class="h">💡 Saved for later</h2>
  <p class="muted small pad">Ideas for another time. Tap “Add to ${many ? 'list' : S.ui.year}” when it is time to buy.</p>
  ${L.length ? `<button class="btn ghost wide addidea" data-act="addlater">💡 Add an idea for later</button>` : ''}
  <div class="list">${L.length ? L.map(g => `<div class="gift" data-act="open" data-id="${g.id}">${(g.photos || [])[0] ? `<img class="thumb" data-ph="${esc(g.photos[0])}" alt="">` : `<span class="thumb te">💡</span>`}
     <div class="gmain"><div class="gname">${esc(g.name)}</div><div class="gsub">for ${esc((g.for || []).map(personName).join(', ') || 'anyone')}${g.cost && !g.fake ? ' · ' + money(g.cost) : ''}</div>${many ? `<div class="gtags">${occTag(g)}</div>` : ''}</div>
     ${g.fake ? '' : `<button class="btn small green" data-act="unlater" data-id="${g.id}">Add to ${many ? 'list' : S.ui.year}</button>`}</div>`).join('') : `<button class="empty tapadd" data-act="addlater"><span class="big">💡</span><b>No saved ideas yet</b><span>Tap the light bulb to jot one down for later, or tap <b>Save for later</b> in any gift.</span></button>`}</div>
  <h2 class="h">📅 Coming up</h2>
  <div class="list">${rem.length ? rem.map(x => x.o ? `<div class="gift" data-act="occgo" data-id="${esc(x.o.id)}"><span class="thumb te">${esc(x.e)}</span><div class="gmain"><div class="gname">${esc(x.title)}</div><div class="gsub">${esc(fmtDate(x.date))} · ${x.o.when === 'each' ? esc(x.o.name) + ' · ' : ''}${sleeps(daysUntil(x.date))}</div></div></div>` : `<div class="gift" data-act="open" data-id="${x.g.id}"><span class="thumb te">${x.e}</span><div class="gmain"><div class="gname">${esc(x.title)}</div><div class="gsub">${esc(fmtDate(x.date))} · ${esc(x.g.name)}</div></div></div>`).join('') : `<div class="empty small">Warranty dates, event days and return-by dates show here.</div>`}</div>`;
}

function settingsView() {
  return `<h2 class="h">👪 Family list</h2>
  <div class="card">
    <div class="rowx"><div><b>${esc(S.hh ? S.hh.name : '')}</b><div class="muted small">On the app: ${S.members.map(m => esc(m.name) + (m.id === S.me ? ' (you)' : '')).join(', ')}</div></div>${isKid() ? '' : '<button class="btn small ghost" data-act="renamefam">Rename</button>'}</div>
    ${isKid() ? '<p class="muted small">You have a kid login. Grown-ups can invite people.</p>' : `<button class="btn primary wide" data-act="invite">💌 Invite someone</button>`}
    <button class="btn ghost wide" data-act="device">📱 Use on another phone or computer</button>
  </div>
  ${isKid() ? '' : `<h2 class="h">🎉 Occasions</h2>
  <div class="card"><div class="muted small">${occs().map(o => esc(o.emoji + ' ' + o.name)).join(', ')}</div><button class="btn ghost wide" data-act="occlist">Add or change occasions</button></div>`}
  <h2 class="h">✨ Look</h2>
  <div class="card">
    <div class="seg">${[['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(([k, n]) => `<button class="${S.prefs.theme === k ? 'on' : ''}" data-act="theme" data-id="${k}">${n}</button>`).join('')}</div>
  </div>
  <h2 class="h">💾 Backup</h2>
  <div class="card">
    <p class="muted small">Everything is already saved online for your family. A backup file is extra peace of mind.</p>
    <button class="btn ghost wide" data-act="backup">Save a backup file</button>
    <button class="btn ghost wide" data-act="restore">Restore from a backup file</button>
    <input type="file" id="restoreFile" accept=".json,application/json" hidden>
    <div class="muted small" id="storage">Storage used: checking…</div>
  </div>
  <h2 class="h">🛠️ App</h2>
  <div class="card">
    <div class="rowx"><span>Version</span><b id="ver">${APP.build}</b></div>
    <button class="btn ghost wide" data-act="update">Check for updates</button>
    <button class="btn ghost wide" data-act="welcome">Show the welcome card</button>
    <button class="btn ghost wide" data-act="report">Report a problem</button>
    <p class="muted small">Your gifts are stored in your family list on PresentPulse’s server and on your phones. Secret gifts are never sent to the person they are hidden from. Nothing is shared with anyone else.</p>
  </div>
  <button class="btn ghost wide danger" data-act="signout">Sign out on this phone</button>
  <p class="muted small center">Made with 🎄 for Jeff and Leslie</p>`;
}

/* ---------- sheets ---------- */
/* key: the same form drawn again (after a tap inside it) keeps its scroll place instead of jumping to the top */
function openSheet(html, cls = '', key = '') {
  const sh = $('#sheet'), same = key && sh.classList.contains('on') && sh.dataset.key === key;
  const old = same ? $('#sheetBody .form') : null, y = old ? old.scrollTop : 0;
  if (!sh.classList.contains('on')) $('#toast').classList.remove('on');   // an old message must not cover a new form
  sh.className = 'sheet on ' + cls; sh.dataset.key = key; $('#sheetBody').innerHTML = html; document.body.classList.add('noscroll');
  if (same) { const f = $('#sheetBody .form'); if (f) f.scrollTop = y; }
  hydratePhotos(sh); const f = $('[autofocus]', sh); if (!same && f && matchMedia('(pointer:fine)').matches) f.focus({ preventScroll: true });
}
function closeSheet() { $('#sheet').className = 'sheet'; $('#sheet').dataset.key = ''; $('#sheetBody').innerHTML = ''; document.body.classList.remove('noscroll'); E = null; W = null; LB = null; O = null; OP = null; }

/* gift editor */
let E = null, W = null;

/* ---------- wish lists ---------- */
function wishesView() {
  const me = myPerson(), f = S.ui.wperson || '';
  let L = wishes(); if (f) L = L.filter(w => w.for === f);
  const open = L.filter(w => !w.claimedBy || w.for === me), taken = L.filter(w => w.claimedBy && w.for !== me);
  const sorter = (a, b) => personName(a.for).localeCompare(personName(b.for)) || (b.updated - a.updated);
  open.sort(sorter); taken.sort(sorter);
  return `<h2 class="h">🌟 Wish lists</h2>
  <p class="muted small pad">Everyone adds what they would love. Wishes work for every occasion. Tap <b>Add to gifts</b> to put one on your gift list. The person who wished never sees that it was picked.</p>
  <div class="chips wrap">
    <button class="chip ${!f ? 'on' : ''}" data-act="wfilter" data-id="">Everyone</button>
    ${people().map(p => `<button class="chip ${f === p.id ? 'on' : ''}" data-act="wfilter" data-id="${p.id}">${avatar(p, 22)} ${esc(p.name)}</button>`).join('')}
  </div>
  <div class="list">${open.length ? open.map(wishCard).join('') : `<button class="empty tapadd" data-act="addwish"><span class="big">🌟</span><span>No wishes yet${f ? ' for ' + esc(personName(f)) : ''}. Tap the star or the big <b>+</b> to add one. A store link fills in the rest.</span></button>`}</div>
  ${taken.length ? `<h2 class="h">✓ Already on a gift list</h2><div class="list">${taken.map(wishCard).join('')}</div>` : ''}`;
}
function wishCard(w) {
  const me = myPerson(), mine = w.for === me, ph = (w.photos || [])[0];
  const thumb = ph ? `<img class="thumb" data-ph="${esc(ph)}" alt="">` : `<span class="thumb te">🌟</span>`;
  const right = mine ? '' : w.claimedBy ? `<span class="tagx ok">✓ ${w.claimedBy === S.me ? 'You have it' : esc(memberName(w.claimedBy)) + ' has it'}</span>` : `<button class="btn small green" data-act="wmove" data-id="${w.id}">🎁 Add to gifts</button>`;
  return `<div class="gift wish ${w.claimedBy && !mine ? 'taken' : ''}" data-act="wopen" data-id="${w.id}">${thumb}
    <div class="gmain"><div class="gname">${esc(w.name)}</div><div class="gsub">${mine ? 'Your wish' : esc(personName(w.for)) + ' wishes'}${w.cost ? ' · ' + money(w.cost) : ''}${w.store ? ' · ' + esc(w.store) : ''}</div>
    ${w.link || w.note ? `<div class="gtags">${w.link ? `<a class="tagx lnk" href="${esc(w.link)}" target="_blank" rel="noopener" data-act="link">🔗 Link</a>` : ''}${w.note ? `<span class="tagx">${esc(w.note.slice(0, 40))}${w.note.length > 40 ? '…' : ''}</span>` : ''}</div>` : ''}</div>
    <div class="gright">${right}</div></div>`;
}
function editWish(id) {
  const w = id ? S.wishes[id] : null;
  const d = w ? JSON.parse(JSON.stringify(w)) : { id: 'w' + uid(), name: '', for: S.ui.wperson || myPerson(), link: '', cost: '', store: '', note: '', photos: [] };
  d.photos = d.photos || [];
  W = { isNew: !w, d }; drawWish();
}
function drawWish() {
  const d = W.d, me = myPerson();
  openSheet(`<div class="sh-head"><button class="icon" data-act="close" aria-label="Close">✕</button><h2>${W.isNew ? 'Add a wish' : 'Wish'}</h2><span></span></div>
  <div class="form">
    <input id="wiName" autocapitalize="words" class="inp bigtxt" maxlength="120" placeholder="What would they love?" value="${esc(d.name)}" autofocus enterkeyhint="done">
    ${linkRow(d)}
    <div class="lbl">Whose wish?</div>
    <div class="chips wrap">${people().map(p => `<button class="chip ${d.for === p.id ? 'on' : ''}" data-act="wfor" data-id="${p.id}">${avatar(p, 22)} ${esc(p.name)}${p.id === me ? ' (me)' : ''}</button>`).join('')}</div>
    <div class="two"><div><label class="lbl" for="wCost">About how much</label><div class="money"><span>$</span><input id="wCost" class="inp" inputmode="decimal" placeholder="0.00" value="${d.cost === '' || d.cost == null ? '' : esc(d.cost)}"></div></div>
      <div><label class="lbl" for="wStore">Where</label><input id="wStore" class="inp" maxlength="80" placeholder="Store" value="${esc(d.store || '')}"></div></div>
    <label class="lbl" for="wNote">Size, colour, notes</label><textarea id="wNote" class="inp" rows="2" maxlength="600">${esc(d.note || '')}</textarea>
    <div class="lbl">Photos</div>
    <div class="photos">${photoThumbs(d.photos, 'photos')}<label class="addph">📷<span>Add</span><input type="file" accept="image/*" multiple hidden data-ph="photos"></label></div>
  </div>
  <div class="sh-foot"><button class="btn primary big" data-act="wsave">${W.isNew ? 'Add to wish list' : 'Save'}</button>
    <div class="row">
      ${!W.isNew && d.for !== me && !d.claimedBy ? `<button class="btn green" data-act="wmove" data-id="${d.id}">🎁 Add to gifts</button>` : ''}
      ${!W.isNew && d.claimedBy === S.me ? `<button class="btn ghost" data-act="wunclaim">Not getting it after all</button>` : ''}
      ${W.isNew ? '' : `<button class="btn ghost danger" data-act="wdelete">Delete wish</button>`}
    </div>
    ${!W.isNew && d.by ? `<div class="muted small center">Added by ${esc(memberName(d.by))}</div>` : ''}</div>`, 'editor', 'wish:' + W.d.id);
}
function readWish() {
  const d = W.d, v = id => { const el = $('#' + id); return el ? el.value : ''; };
  d.name = v('wiName').trim(); d.link = v('eLink').trim(); d.store = v('wStore').trim(); d.note = v('wNote').trim();
  const c = v('wCost').replace(/[^0-9.,]/g, '').replace(',', '.'); d.cost = c === '' ? '' : Math.round(parseFloat(c) * 100) / 100; if (isNaN(d.cost)) d.cost = '';
}
function saveWish() {
  readWish(); const d = W.d;
  if (!d.name) { toast('What is the wish? Type a name or paste a link'); return; }
  if (!d.for) { toast('Pick whose wish it is'); return; }
  if (!d.by) d.by = S.me; if (!d.created) d.created = Date.now();
  (d.photos || []).forEach(id => { if (!S.wishes[d.id] || !(S.wishes[d.id].photos || []).includes(id)) S.photoQ[id] = d.id; });
  const wasNew = W.isNew; change('wish', d); closeSheet(); render(); toast(wasNew ? 'Added to the wish list 🌟' : 'Saved');
}
async function moveWish(id) {
  const w = S.wishes[id]; if (!w) return;
  const photos = [];
  for (const pid of w.photos || []) { const data = await photoData(pid); if (data) { const nid = 'f' + uid(); await IDB.put(nid, data); photoMem[nid] = data; photos.push(nid); } }
  W = null;
  editGift(null, { name: w.name, for: [w.for], cost: w.cost === '' || w.cost == null ? '' : w.cost, store: w.store || '', link: w.link || '', note: w.note || '', photos, year: Number(S.ui.year), later: false, status: 'list' });
  E.fromWish = id;
  E.more = !!(w.store || w.note);
  drawEditor();
}
function secretTarget(forIds) {
  const me = myPerson();
  return forIds.map(id => S.people[id]).find(p => p && !p.deleted && p.id !== me && appPerson(p)) || null;
}
function editGift(id, preset) {
  const g = id ? S.gifts[id] : null;
  if (g && g.fake) return showDecoy(g);
  const d = g ? JSON.parse(JSON.stringify(g)) : Object.assign({ id: 'g' + uid(), name: '', for: S.ui.person ? [S.ui.person] : (S.prefs.lastFor || []).filter(x => S.people[x] && !S.people[x].deleted && inOcc(S.people[x], S.ui.occ)), cost: '', type: S.ui.occ, status: 'bought', photos: [], receipt: [], store: '', note: '', remDate: '', remTitle: '', year: Number(S.ui.year), later: false, secretMode: 'decoy', decoy: fakeFor({ type: S.ui.occ }) }, preset || {});
  d.photos = d.photos || []; d.receipt = d.receipt || [];
  if (!d.secretMode) d.secretMode = d.secretFor ? 'decoy' : 'decoy';
  if (g && !g.secretFor) d.secretMode = secretTarget(d.for || []) ? 'none' : 'decoy';
  if (g && g.secretFor) d.secretMode = g.secretMode || 'decoy';
  if (!d.decoy) d.decoy = fakeFor(d);
  moveKind(d, d.type);
  if (!g) { const t = secretTarget(d.for || []); if (t && t.kid) d.secretMode = 'hide'; }
  E = { isNew: !g, d, more: !!(g && (g.store || g.note || g.remDate || (g.receipt || []).length)) };
  drawEditor();
}
function drawEditor() {
  const d = E.d, st = secretTarget(d.for), oid = occOf(d), ol = occs(), all = people();
  if (!ol.some(o => o.id === oid)) ol.push(occBy(oid));
  const near = E.allPpl ? all : all.filter(p => inOcc(p, oid) || d.for.includes(p.id)), rest = all.length - near.length, joins = d.for.map(x => S.people[x]).filter(p => p && !p.deleted && !inOcc(p, oid));
  openSheet(`
  <div class="sh-head"><button class="icon" data-act="close" aria-label="Close">✕</button><h2>${E.isNew ? (d.later ? 'Idea for later 💡' : 'Add a gift') : 'Edit gift'}</h2><span></span></div>
  <div class="form">
    <input id="eName" autocapitalize="words" class="inp bigtxt" maxlength="120" placeholder="What's the gift?" value="${esc(d.name)}" autofocus enterkeyhint="done">
    ${linkRow(d)}
    <div class="two">
      <div><label class="lbl" for="eCost">Cost</label><div class="money"><span>$</span><input id="eCost" class="inp" inputmode="decimal" placeholder="0.00" value="${d.cost === '' || d.cost == null ? '' : esc(d.cost)}"></div>
        ${d.for.length > 1 ? `<div class="muted small" id="eSplit"></div>` : ''}</div>
      <div><div class="lbl">Status</div><div class="seg v">${Object.keys(STATUS).map(k => `<button class="${d.status === k ? 'on' : ''}" data-act="estatus" data-id="${k}">${STATUS[k].n}</button>`).join('')}</div></div>
    </div>
    ${ol.length > 1 ? `<label class="lbl" for="eOcc">Occasion</label><select id="eOcc" class="inp">${ol.map(o => `<option value="${esc(o.id)}" ${o.id === oid ? 'selected' : ''}>${esc(o.emoji)} ${esc(o.name)}</option>`).join('')}</select>` : ''}
    ${isKid() || oid !== 'xmas' ? '' : `<div class="lbl">Kind of gift</div>
    <div class="seg type">${Object.keys(TYPES).map(k => `<button class="${d.type === k ? 'on' : ''}" data-act="etype" data-id="${k}">${TYPES[k].e} ${TYPES[k].n}</button>`).join('')}</div>`}
    ${kidPick(d, oid)}
    <div class="lbl">For</div>
    <div class="chips wrap" id="eFor">${near.map(p => `<button class="chip ${d.for.includes(p.id) ? 'on' : ''}" data-act="efor" data-id="${p.id}">${avatar(p, 22)} ${esc(p.name)}</button>`).join('')}${rest > 0 ? `<button class="chip add" data-act="emoreppl">${near.length ? rest + ' more…' : 'Pick from ' + rest + ' people'}</button>` : ''}<button class="chip add" data-act="eaddperson">+ Person</button></div>
    ${joins.length ? `<p class="muted small pad">${esc(nameList(joins.map(p => p.name)))} will be added to ${esc(occBy(oid).name)} too.</p>` : ''}
    <div class="lbl">Photos</div>
    <div class="photos" id="ePhotos">${photoThumbs(d.photos, 'photos')}<label class="addph">📷<span>Add</span><input type="file" accept="image/*" multiple hidden data-ph="photos"></label></div>
    ${d.status !== 'list' ? returnRow(d) : ''}
    ${st ? secretBox(st) : ''}
    <button class="more" data-act="emore">${E.more ? '▾ Fewer details' : '▸ More: store, receipt, note, reminder, year'}</button>
    <div id="eMore" ${E.more ? '' : 'hidden'}>
      <label class="lbl" for="eStore">Where from</label><input id="eStore" autocapitalize="words" class="inp" maxlength="80" placeholder="Store or website" value="${esc(d.store)}">
      <div class="lbl">Receipt</div>
      <div class="photos" id="eReceipt">${photoThumbs(d.receipt, 'receipt')}<label class="addph">🧾<span>Add</span><input type="file" accept="image/*" multiple hidden data-ph="receipt"></label></div>
      <label class="lbl" for="eNote">Note</label><textarea id="eNote" class="inp" rows="3" maxlength="1000" placeholder="Size, colour, link, gift receipt…">${esc(d.note)}</textarea>
      <div class="lbl">Reminder (warranty, event day, return by…)</div>
      <div class="two"><input id="eRemTitle" class="inp" maxlength="80" placeholder="e.g. Warranty" aria-label="Reminder for" value="${esc(d.remTitle)}"><input id="eRemDate" class="inp" type="date" aria-label="Reminder date" value="${esc(d.remDate)}"></div>
      <div class="row even"><button class="btn ghost small" data-act="ecal">📅 My calendar</button><button class="btn ghost small" data-act="egcal">Google Calendar</button></div>
      <label class="lbl" for="eYear">${oid === 'xmas' ? 'Christmas year' : 'Year'}</label><select id="eYear" class="inp">${[...new Set([...years(), thisYear() + 1, Number(d.year) || thisYear()])].sort((a, b) => b - a).map(y => `<option ${Number(d.year) === y ? 'selected' : ''}>${y}</option>`).join('')}</select>
    </div>
  </div>
  <div class="sh-foot">
    <button class="btn primary big" data-act="esave">${E.isNew ? (d.later ? '💡 Save for later' : 'Save gift') : 'Save'}</button>
    <div class="row">
      ${E.isNew ? `<button class="btn ghost" data-act="esaveadd">Save + add another</button>` : ''}
      <button class="btn ghost" data-act="elater">${d.later ? (E.isNew ? occBy(oid).emoji + ' Put on the ' + yearFor(oid) + ' list' : occBy(oid).emoji + ' Back to ' + yearFor(oid)) : '💡 Save for later'}</button>
      ${E.isNew ? '' : `<button class="btn ghost danger" data-act="edelete">Delete</button>`}
    </div>
    ${!E.isNew && E.d.by ? `<div class="muted small center">Added by ${esc(memberName(E.d.by))}</div>` : ''}
  </div>`, 'editor', 'gift:' + E.d.id);
  splitLine();
}
function secretBox(p) {
  const d = E.d;
  return `<div class="secret"><div class="lbl">🤫 Keep it secret from ${esc(p.name)}?</div>
    <div class="seg">${[['decoy', 'Show a fake'], ['hide', 'Hide it'], ['none', 'Not secret']].map(([k, n]) => `<button class="${d.secretMode === k ? 'on' : ''}" data-act="esecret" data-id="${k}">${n}</button>`).join('')}</div>
    ${d.secretMode === 'decoy' ? `<div class="decoy"><span>${esc(p.name)} will see:</span><div class="row"><input id="eDecoy" class="inp" maxlength="80" value="${esc(d.decoy)}"><button class="btn ghost small" data-act="ereroll" aria-label="Another fake">🎲</button></div></div>` : ''}
    ${d.secretMode === 'hide' ? `<div class="muted small">${esc(p.name)} won't see this gift at all, and it isn't in ${esc(p.name)}'s totals.</div>` : ''}
  </div>`;
}
function photoThumbs(ids, which) { return ids.map(id => `<span class="ph"><img data-ph="${esc(id)}" alt="" data-act="viewph" data-id="${esc(id)}"><button data-act="ephdel" data-id="${esc(id)}" data-w="${which}" aria-label="Remove photo">✕</button></span>`).join(''); }
function readEditor() {
  const d = E.d, v = id => { const el = $('#' + id); return el ? el.value : undefined; };
  d.name = (v('eName') || '').trim();
  const c = (v('eCost') || '').replace(/[^0-9.,]/g, '').replace(',', '.'); d.cost = c === '' ? '' : Math.round(parseFloat(c) * 100) / 100; if (isNaN(d.cost)) d.cost = '';
  if ($('#eLink')) d.link = v('eLink').trim();
  if ($('#eReturn')) d.returnBy = v('eReturn');
  if ($('#eStore')) { d.store = v('eStore').trim(); d.note = v('eNote').trim(); d.remTitle = v('eRemTitle').trim(); d.remDate = v('eRemDate'); d.year = Number(v('eYear')) || d.year; }
  if ($('#eDecoy')) d.decoy = v('eDecoy').trim() || DECOYS[0];
}
function linkRow(d) {
  return `<div class="linkrow"><input id="eLink" class="inp" type="url" inputmode="url" maxlength="2000" placeholder="🔗 Store link (optional)" value="${esc(d.link || '')}"><button class="btn ghost small" data-act="eunfurl" aria-label="Fill in from link">Fill in</button></div><div class="muted small" id="eLinkMsg">${d.link ? '' : 'Paste a link and it fills in the name, price and picture.'}</div>`;
}
function returnRow(d) {
  const base = d.boughtAt || today();
  return `<div class="retbox"><div class="lbl">↩ Return by (optional)</div>
    <input id="eReturn" class="inp" type="date" value="${esc(d.returnBy || '')}" aria-label="Return by date">
    <div class="retdays">${[14, 30, 90].map(n => `<button class="btn ghost" data-act="eret" data-id="${n}">${n} days</button>`).join('')}</div>
    ${d.returnBy ? `<div class="row even"><button class="btn ghost small" data-act="eretcal">📅 Calendar</button>${d.kept ? '<span class="muted small">Marked as keeping it</span>' : `<button class="btn ghost small" data-act="eretclear">No return date</button>`}</div>` : `<div class="muted small">Days counted from ${esc(fmtDate(base))}. You get a reminder banner 2 weeks before.</div>`}</div>`;
}
let unfurlSeq = 0;
async function unfurlInto(target, url) {
  url = String(url || '').trim(); if (!isUrl(url)) { toast('That does not look like a link'); return; }
  const msg = $('#eLinkMsg'), my = ++unfurlSeq; if (msg) msg.textContent = 'Looking up the link…';
  let r = null; try { r = await api('/api/unfurl', { url }); } catch (e) {}
  if (my !== unfurlSeq || !target || (target !== E && target !== W)) return;
  const d = target.d;
  if (!r || !r.ok) { if ($('#eLinkMsg')) $('#eLinkMsg').textContent = navigator.onLine ? 'Could not read that link. The link is saved; fill in the rest yourself.' : 'Filling in from a link needs a connection.'; return; }
  readForm(target);
  const got = [];
  if (r.name && !d.name) { d.name = r.name; got.push('name'); }
  if (r.price && (d.cost === '' || d.cost == null)) { d.cost = r.price; got.push('price' + (r.currency && r.currency !== 'CAD' ? ' (' + r.currency + ')' : '')); }
  if (r.store && !d.store) { d.store = r.store; got.push('store'); }
  if (r.image && !(d.photos || []).length) {
    try { const blob = await (await fetch(r.image)).blob(); const ids = await addPhotoFiles([blob], false); d.photos = [...(d.photos || []), ...ids]; if (ids.length) got.push('photo'); } catch (e) {}
  }
  d.link = r.url || url;
  if (target === E) drawEditor(); else drawWish();
  const m = $('#eLinkMsg'); if (m) m.textContent = got.length ? 'Filled in ' + got.join(', ') + ' from ' + (r.store || 'the link') + '. Check it looks right.' : 'That store did not share details. The link is saved; fill in the rest yourself.';
}
function readForm(target) { if (target === E) readEditor(); else readWish(); }
function splitLine() { const el = $('#eSplit'); if (!el) return; const c = parseFloat(($('#eCost').value || '').replace(',', '.')) || 0; el.textContent = c ? `${money(c / E.d.for.length)} each for ${E.d.for.length} people` : `Split evenly between ${E.d.for.length} people`; }
function saveGift(again) {
  readEditor(); const d = E.d;
  if (!d.name) { toast('Give the gift a name first'); $('#eName').focus(); return; }
  const st = secretTarget(d.for);
  if (st && d.secretMode !== 'none') { d.secretFor = st.id; } else { d.secretFor = ''; }
  if (!d.created) d.created = Date.now();
  if (!d.by) d.by = S.me;
  [...d.photos, ...d.receipt].forEach(id => { if (!S.gifts[d.id] || ![...(S.gifts[d.id].photos || []), ...(S.gifts[d.id].receipt || [])].includes(id)) S.photoQ[id] = d.id; });
  S.prefs.lastFor = d.for.slice();
  if (d.status !== 'list' && !d.boughtAt) d.boughtAt = today();
  const wasNew = E.isNew, fromWish = E.fromWish, oid = occOf(d);
  d.for.forEach(x => { const p = S.people[x]; if (p && !p.deleted && !inOcc(p, oid)) change('person', setIn(p, oid, true)); });   // picked from another occasion: on this one too
  change('gift', d);
  if (fromWish && S.wishes[fromWish]) { change('wish', Object.assign({}, S.wishes[fromWish], { claimedBy: S.me, claimedGift: d.id })); }
  if (!d.later && oid !== S.ui.occ && occs().some(o => o.id === oid)) setOcc(oid);
  if (!d.later && oid === S.ui.occ && Number(d.year) !== Number(S.ui.year)) S.ui.year = Number(d.year);
  render();
  if (again) { const keep = { for: d.for.slice(), type: d.type, status: d.status, year: d.year, later: !!d.later }; if (d.noKid) keep.noKid = 1; editGift(null, keep); toast('Saved 🎁 Add the next one'); }
  else { closeSheet(); toast(fromWish ? 'On the gift list 🎁 (they won\u2019t know)' : wasNew ? (d.later ? 'Saved for later 💡' : 'Gift saved 🎁') : 'Saved'); }
}
function showDecoy(g) {
  openSheet(`<div class="sh-head"><button class="icon" data-act="close" aria-label="Close">✕</button><h2>Top secret 🤫</h2><span></span></div>
  <div class="form center"><div class="decoybig">${TYPES[g.type] ? TYPES[g.type].e : '🎁'}</div><h2>${esc(g.name)}</h2>
  <p>for ${esc((g.for || []).map(personName).join(', '))}</p>
  <p class="muted">Only ${esc(memberName(g.by))} can see or change this one. No peeking! ${occOf(g) === 'xmas' ? '🎅' : '🙈'}</p></div>
  <div class="sh-foot"><button class="btn primary big" data-act="close">OK, I won't peek</button></div>`);
}

/* person editor */
let P = null;
function editPerson(id, fromEditor) {
  const p = id ? S.people[id] : null;
  P = { isNew: !p, fromEditor, d: p ? JSON.parse(JSON.stringify(p)) : { id: 'p' + uid(), name: '', emoji: '', app: false } };
  const o = fromEditor && E ? occOf(E.d) : S.ui.occ; if (!p && o !== 'xmas') P.d.occ = { xmas: 0, [o]: 1 };   // a new person starts only where you added them
  drawPerson();
}
function drawPerson() {
  const d = P.d;
  openSheet(`<div class="sh-head"><button class="icon" data-act="${P.fromEditor ? 'pback' : 'close'}" aria-label="Close">✕</button><h2>${P.isNew ? 'Add a person' : 'Edit person'}</h2><span></span></div>
  <div class="form">
    <label class="lbl" for="pName">Name</label><input id="pName" autocapitalize="words" class="inp bigtxt" maxlength="30" placeholder="e.g. Emma" value="${esc(d.name)}" autofocus>
    ${personOccs(d)}
    ${occs().length > 1 && !isKid() ? '<div class="lbl">Picture</div>' : ''}<div class="avpick">${avatar(d, 96)}<div class="avbtns">
      <button class="btn primary small" data-act="lkopen">🎨 ${d.look ? 'Change cartoon look' : 'Make a cartoon look'}</button>
      <label class="btn ghost small">📷 Use a photo<input type="file" accept="image/*" hidden data-ph="avatar"></label>
      ${d.photo ? `<button class="btn ghost small" data-act="pnophoto">Remove photo</button>` : ''}</div></div>
    <div class="lbl">Or pick a face</div>
    <div class="emojis">${EMOJIS.map(e => `<button class="${!d.photo && !d.look && d.emoji === e ? 'on' : ''}" data-act="pemoji" data-id="${e}" aria-label="${e || 'First letter'}">${e || avatar(Object.assign({}, d, { emoji: '', photo: '' }), 30)}</button>`).join('')}</div>
    <div class="lbl">Colour</div>
    <div class="colors">${COLORS.map(c => `<button class="${colOf(d.color || '') === c ? 'on' : ''}" data-act="pcolor" data-id="${c}" style="background:${c}" aria-label="Colour"></button>`).join('')}</div>
    ${d.member ? `<p class="muted small">${esc(d.name)} uses PresentPulse.</p>` : `<div class="rowx"><span>Uses PresentPulse<br><span class="muted small">Lets you keep gifts secret from them</span></span><button class="toggle ${d.app ? 'on' : ''}" data-act="papp" aria-pressed="${!!d.app}" aria-label="Uses PresentPulse"><i></i></button></div>`}
  </div>
  <div class="sh-foot"><button class="btn primary big" data-act="psave">Save</button>
  ${!P.isNew && !d.member && d.id !== myPerson() ? `<button class="btn ghost danger wide" data-act="pdelete">Remove ${esc(d.name)}${occs().length > 1 ? ' from everything' : ''}</button>` : ''}</div>`, '', 'person:' + P.d.id);
}
/* cartoon look builder ("My look") */
let LB = null;
function openLook() { LB = { l: lookClean(P.d.look) || lookRandom() }; drawLook(true); }
function drawLook(first) {
  const l = LB.l;
  const tiles = (k, list, pic) => `<div class="lktiles">${list.map(([v, t]) => `<button class="lktile ${l[k] === v ? 'on' : ''}" data-act="lkset" data-k="${k}" data-id="${v}" aria-label="${t}">${pic ? pic(v) : ''}<span>${t}</span></button>`).join('')}</div>`;
  const words = (k, list) => `<div class="lkwords">${list.map(([v, t]) => `<button class="lkword ${l[k] === v ? 'on' : ''}" data-act="lkset" data-k="${k}" data-id="${v}">${t}</button>`).join('')}</div>`;
  const dots = (k, list, lbl) => `<div class="lkdots">${list.map((c, i) => `<button class="lkdot ${l[k] === c ? 'on' : ''}" data-act="lkset" data-k="${k}" data-id="${c}" style="background:${c}" aria-label="${lbl} ${i + 1}"></button>`).join('')}</div>`;
  const bar = h => `<span class="lkbar" style="height:${h}px"></span>`;
  openSheet(`<div class="sh-head"><button class="icon" data-act="lkcancel" aria-label="Close">✕</button><h2>My look</h2><span></span></div>
  <div class="lkstage"><div class="lkfig">${lookSVG(l, 'body')}</div><div class="lkside"><div class="lkface">${lookSVG(l, 'head')}</div><button class="lkrand" data-act="lkrand">🎲 Random</button></div></div>
  <div class="form lkform" id="lkForm">
    <div class="lbl">Who is it?</div>${words('sp', [['human', '🙂 Person'], ['dog', '🐶 Dog'], ['cat', '🐱 Cat']])}
    ${l.sp !== 'human' ? petForm(l, tiles, words, dots, bar) : `
    <div class="lbl">Girl or boy?</div>${words('g', [['girl', 'Girl'], ['boy', 'Boy']])}
    <div class="lbl">Skin tone</div>${dots('skin', LOOK.skins, 'Skin tone')}
    <div class="lbl">Hair style</div>${tiles('hair', LOOK.hairs, v => lookHairTile(l, v))}
    <div class="lbl">Hair colour</div>${dots('hairC', LOOK.hairCols, 'Hair colour')}
    <div class="lbl">Eye colour</div>${dots('eye', LOOK.eyes, 'Eye colour')}
    <div class="lbl">Glasses</div>${tiles('glasses', LOOK.glasses, v => lookSVG(Object.assign({}, l, { glasses: v, extra: 'none' }), 'head'))}
    <div class="lbl">Height</div>${tiles('height', LOOK.heights, v => bar({ short: 26, average: 36, tall: 46 }[v]))}
    <div class="lbl">Top</div>${words('top', LOOK.topTypes)}${dots('topC', LOOK.tops, 'Top colour')}
    <div class="lbl">Bottoms</div>${words('bot', LOOK.botTypes)}${dots('botC', LOOK.bottoms, 'Bottoms colour')}
    <div class="lbl">Extras</div>${tiles('extra', LOOK.extras, v => lookSVG(Object.assign({}, l, { extra: v }), 'head'))}
    <div class="rowx"><span>Freckles</span><button class="toggle ${l.freckles ? 'on' : ''}" data-act="lkfreck" aria-label="Freckles"><i></i></button></div>`}
  </div>
  <div class="sh-foot lkfoot"><button class="btn ghost big" data-act="lkcancel">Cancel</button><button class="btn primary big" data-act="lksave">Save ✓</button></div>`, 'looksheet', 'look:' + P.d.id);
}
function petForm(l, tiles, words, dots, bar) {
  const dog = l.sp === 'dog', pic = ch => v => lookSVG(Object.assign({}, l, ch(v)), 'head');
  return `<div class="lbl">Ears</div>${tiles('ears', dog ? PET.dogEars : PET.catEars, pic(v => ({ ears: v, extra: 'none' })))}
    <div class="lbl">Fur colour</div>${dots('fur', PET.furs, 'Fur colour')}
    <div class="lbl">Markings</div>${tiles('mark', dog ? PET.dogMarks : PET.catMarks, pic(v => ({ mark: v, extra: 'none' })))}
    ${['spots', 'patch'].includes(l.mark) ? `<div class="lbl">Marking colour</div>${dots('fur2', PET.furs, 'Marking colour')}` : ''}
    <div class="lbl">Eye colour</div>${dots('eye', dog ? PET.dogEyes : PET.catEyes, 'Eye colour').replace('background:odd', 'background:linear-gradient(90deg,#f2c12e 50%,#4aa3f0 50%)')}
    <div class="lbl">Nose</div>${dots('nose', PET.noses, 'Nose colour')}
    <div class="lbl">Size</div>${tiles('size', PET.sizes, v => bar({ small: 26, medium: 36, big: 46 }[v]))}
    <div class="lbl">Collar</div>${dots('collar', PET.collars, 'Collar').replace('background:none', 'background:repeating-linear-gradient(45deg,#fff 0 5px,#e9e1d4 5px 10px)')}
    <div class="lbl">Extras</div>${tiles('extra', PET.extras, pic(v => ({ extra: v })))}`;
}
function savePerson() {
  const d = P.d; d.name = $('#pName').value.trim();
  if (!d.name) { toast('Add a name'); return; }
  if (d.days) Object.keys(d.days).forEach(k => { if (!validDay(d.days[k])) d.days[k] = null; });
  change('person', d);
  if (P.fromEditor && E) { E.d.for.push(d.id); const keep = E; P = null; E = keep; drawEditor(); render(); return; }
  P = null; closeSheet(); render(); toast('Saved');
}

/* invites */
let INVKID = false;
async function invite(forDevice) {
  let pid = '', name = ''; if (!forDevice) INVKID = false;
  if (!forDevice) {
    const cands = people().filter(p => !p.member && p.id !== myPerson());
    const back = S.members.filter(m => m.id !== S.me);
    openSheet(`<div class="sh-head"><button class="icon" data-act="close" aria-label="Close">✕</button><h2>Invite someone</h2><span></span></div>
      <div class="form">${back.length ? `<div class="lbl">Signed out? Sign them back in</div>
      <div class="chips wrap">${back.map(m => `<button class="chip" data-act="signBack" data-id="${m.id}">🔑 ${esc(m.name)}</button>`).join('')}</div>
      <p class="muted small">Makes a code that puts them back on their own login, with everything they had.</p><div class="lbl">Invite someone new</div>` : ''}
      <p>Who are you inviting? They get their own login on their phone and see the shared list.</p>
      ${cands.length ? `<div class="chips wrap">${cands.map(p => `<button class="chip" data-act="invitePerson" data-id="${p.id}">${avatar(p, 22)} ${esc(p.name)}</button>`).join('')}</div><div class="lbl">Or someone new</div>` : ''}
      <input id="iName" autocapitalize="words" class="inp bigtxt" maxlength="30" placeholder="e.g. Leslie">
      <div class="rowx kidrow"><span>🧒 This is a kid<br><span class="muted small">Their app never shows gifts from Santa or the Easter Bunny, or stocking gifts. They can still keep their own gifts secret.</span></span><button class="toggle ${INVKID ? 'on' : ''}" data-act="ikid" aria-pressed="${INVKID}" aria-label="This is a kid"><i></i></button></div></div>
      <div class="sh-foot"><button class="btn primary big" data-act="inviteGo">Make an invite</button></div>`);
    return;
  }
  return showInvite('', '', true);
}
async function inviteFor(pid, name) {
  if (!pid) {
    if (!name) { toast('Type their name'); return; }
    const p = { id: 'p' + uid(), name, emoji: '', app: true }; change('person', p); pid = p.id;
    await sync();
  } else { const p = S.people[pid]; if (p && !p.app) change('person', Object.assign({}, p, { app: true })); await sync(); }
  showInvite(pid, personName(pid), false, INVKID);
}
async function signBack(mid) {
  const m = S.members.find(x => x.id === mid); if (!m) return;
  return showInvite('', m.name, false, !!m.kid, m.id);
}
async function showInvite(pid, name, device, kid, backId) {
  openSheet(`<div class="sh-head"><button class="icon" data-act="close" aria-label="Close">✕</button><h2>${device ? 'Another device' : backId ? 'Sign ' + esc(name) + ' back in' : 'Invite ' + esc(name)}</h2><span></span></div><div class="form center"><p>Making a code…</p></div>`);
  let r; try { r = await api('/api/family/invite', kid ? { kid: true } : {}); } catch (e) { r = null; }
  if (!r || !r.ok) { $('#sheetBody .form').innerHTML = '<p>Making an invite needs a connection. Try again in a moment.</p>'; return; }
  if (kid && !r.kid) { $('#sheetBody .form').innerHTML = '<p>Kid invites need the newer server. It is waiting to be installed. Try again after that.</p>'; return; }
  const link = location.origin + '/j/' + r.code + (pid ? '?p=' + pid : backId ? '?m=' + backId : '');
  let qr = ''; try { qr = QR.svg(link, 220); } catch (e) {}
  $('#sheetBody').innerHTML = `<div class="sh-head"><button class="icon" data-act="close" aria-label="Close">✕</button><h2>${device ? 'Use on another device' : backId ? 'Sign ' + esc(name) + ' back in' : 'Invite ' + esc(name)}</h2><span></span></div>
  <div class="form center">
    ${kid && !device && !backId ? `<p class="kidnote">🧒 Kid login: ${esc(name)} won't see gifts from Santa or the Easter Bunny, or stocking gifts.</p>` : ''}
    <p>${device ? 'On the other phone or computer, open PresentPulse and tap <b>Got a code?</b>, or scan this.' : backId ? `On ${esc(name)}'s phone, open PresentPulse from the <b>Home Screen icon</b>, type this code under <b>Got a code?</b>, then tap <b>${esc(name)}</b>.` : `Have ${esc(name)} scan this with the phone camera, or send the link.`}</p>
    <div class="qr">${qr}</div>
    <div class="bigcode">${r.code}</div>
    <p class="muted small">Works once, for 7 days. On iPhone, if PresentPulse is on the Home Screen, open it there and type the code.</p>
    <div class="row"><button class="btn green" data-act="share" data-id="${esc(link)}">Send link</button><button class="btn ghost" data-act="copy" data-id="${esc(link)}">Copy link</button></div>
  </div>`;
  $('#sheetBody').dataset.code = r.code;
}

/* joining and starting */
async function createFamily() {
  const name = $('#wName').value.trim(); if (!name) { toast('Type your first name'); $('#wName').focus(); return; }
  try {
    const r = await api('/api/family/create', { name });
    if (!r.ok) { toast(r.error === 'slow_down' ? 'Too many tries. Wait a bit.' : 'Could not start. Try again.'); return; }
    signedIn(r);
    toast('Welcome, ' + name + '! 🎄');
  } catch (e) { toast('Starting needs a connection'); }
}
let JOIN = null;
const iosBrowser = () => /iP(hone|ad|od)/.test(navigator.userAgent) && !(matchMedia('(display-mode: standalone)').matches || navigator.standalone);
const homeApp = () => !!(matchMedia('(display-mode: standalone)').matches || navigator.standalone);
async function peek() {
  const code = $('#wCode').value.trim().toUpperCase(); if (code.length < 4) { toast('Type the code'); return; }
  try {
    const r = await api('/api/family/peek?code=' + encodeURIComponent(code));
    if (!r.ok) { toast(r.error === 'code_not_found' ? 'That code did not work. Ask for a new one.' : 'Could not check the code'); return; }
    const qs = new URLSearchParams(location.search), pre = qs.get('p') || '', preM = qs.get('m') || '';
    JOIN = { code, r };
    $('#joinBox').innerHTML = `<p><b>${esc(r.family)}</b>. Who are you?</p>
      ${r.members.length ? `<div class="lbl">Already on PresentPulse? Tap your name to sign back in</div>
      <div class="chips wrap">${r.members.map(m => `<button class="chip ${m.id === preM ? 'on' : ''}" data-act="joinAs" data-member="${m.id}">🔑 ${esc(m.name)}</button>`).join('')}</div>` : ''}
      ${r.members.length && !r.people.length ? '' : `<div class="lbl">${r.members.length ? 'New to PresentPulse?' : 'Pick your name'}</div>`}
      ${r.people.length ? `<div class="chips wrap">${r.people.map(p => `<button class="chip ${p.id === pre ? 'on' : ''}" data-act="joinAs" data-person="${p.id}" data-name="${esc(p.name)}">${esc(p.name)}</button>`).join('')}</div>` : ''}
      <input id="jName" autocapitalize="words" class="inp" maxlength="30" placeholder="${r.members.length ? 'New? Type your first name' : 'Or type your first name'}">
      <button class="btn primary big" data-act="join">Join</button>
      ${iosBrowser() ? '<p class="muted small">On iPhone, if PresentPulse is on your Home Screen, open it from there and type the code. Signing in here in Safari does not sign in the Home Screen app.</p>' : ''}`;
    if (pre) { const p = r.people.find(x => x.id === pre); if (p) { $('#jName').value = p.name; JOIN.person = pre; } }
  } catch (e) { toast('Joining needs a connection'); }
}
async function join() {
  if (!JOIN) return;
  const body = { code: JOIN.code };
  if (JOIN.member) body.member = JOIN.member;
  else {
    body.name = $('#jName').value.trim(); if (JOIN.person) body.person = JOIN.person; if (!body.name) { toast('Pick or type your name'); return; }
    const twin = !JOIN.person && JOIN.r.members.find(m => m.name.trim().toLowerCase() === body.name.toLowerCase());
    if (twin) { delete body.name; body.member = twin.id; }
  }
  try {
    const r = await api('/api/family/join', body);
    if (!r.ok) { toast({ code_not_found: 'That code expired. Ask for a new one.', family_full: 'This family list is full' }[r.error] || 'Could not join'); return; }
    signedIn(r); toast('You are in! 🎄');
  } catch (e) { toast('Joining needs a connection'); }
}
function signedIn(r) {
  const prefs = S.prefs; S = blank(); S.prefs = prefs;
  S.key = r.key; S.me = r.me; S.hh = r.hh; S.members = r.members; save();
  if (location.pathname !== '/') history.replaceState(null, '', '/');
  render(); sync();
}

/* ---------- first-time welcome card (first-time-welcome-card skill) ----------
   Browser: how to put the app on the Home Screen, then Get started. Home Screen icon: straight to Get started. */
let welcomeOn = false;
const WL_KEY = 'pp.welcome';
const WL_LINK = location.pathname.match(/^\/j\/([A-Za-z0-9]{4,12})/), WL_CODE = WL_LINK ? WL_LINK[1].toUpperCase() : '';   // read before anything clears the address
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);   // an iPad says it is a Mac
const isAndroid = /Android/.test(navigator.userAgent);
const wlSeen = () => { try { return !!localStorage.getItem(WL_KEY); } catch (e) { return false; } };
const wlDone = () => { try { localStorage.setItem(WL_KEY, '1'); } catch (e) {} };
const signBackLink = () => !!WL_CODE && new URLSearchParams(location.search).has('m');   // someone coming back, not someone new
function wlCover(on) {   // nothing behind the card can be tapped, typed in or scrolled
  ['#top', '#updbar', '#app', '#fab', '#nav', '#sheet'].forEach(q => { $(q).inert = on; });
  document.body.classList.toggle('noscroll', on);
}
function showWelcome(start) {
  welcomeOn = true;
  const w = $('#wl'), first = !start && !homeApp(), pc = !isIOS && !isAndroid, code = S.key ? '' : WL_CODE;
  const iosSteps = '<li>Tap <b>Share</b> (the square with an arrow). Can’t see it? Tap <b>•••</b> first.</li><li>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</li>';
  const andSteps = '<li>Tap the browser menu (<b>⋮</b>).</li><li>Tap <b>Add to Home screen</b> or <b>Install app</b>.</li>';
  const pcSteps = `<li>On your phone, open <b class="wl-host">${esc(location.host)}</b>. On an iPhone, use Safari.</li><li><b>iPhone:</b> tap <b>Share</b> (the square with an arrow), then <b>Add to Home Screen</b>. Can’t see Share? Tap <b>•••</b> first.</li><li><b>Android:</b> tap the browser menu (<b>⋮</b>), then <b>Add to Home screen</b> or <b>Install app</b>.</li>`;
  const body = first
    ? `<div class="card"><h2 class="wl-title" id="wlTitle" tabindex="-1">First, put it on your ${pc ? 'phone' : 'Home Screen'}</h2>
      <ol>${pc ? pcSteps : isIOS ? iosSteps : andSteps}<li>Open PresentPulse from its new icon${pc ? ' on your phone' : ''}.</li></ol>
      ${code ? `<p class="wl-note">Your code is <b class="wl-code">${esc(code)}</b> Write it down. In the new icon, type it under <b>Got a code?</b>, tap <b>Join the family list</b>, then tap your name and <b>Join</b>. It works once, so use it there.</p>` : ''}
      ${isIOS ? '<p class="wl-note">No “Add to Home Screen”? Open this page in Safari.</p>' : ''}</div>
      <button class="btn primary big" data-act="wlhere">${pc ? 'Use it on this computer' : 'Use it here instead'}</button>`
    : `<div class="card"><h2 class="wl-title" id="wlTitle" tabindex="-1">Get started</h2>
      <ol><li><b>New here?</b> Type your first name and tap <b>Start our gift list</b>.<br><b>Got a code?</b> Type it in, tap <b>Join the family list</b>, then tap your name and <b>Join</b>.</li>
      <li>Tap the big <b>+</b> to add a gift and pick who it’s for.</li>
      ${isKid() ? '' : '<li>It opens on Christmas. Tap <b>+ Birthdays &amp; more</b> to add other occasions.</li>'}
      ${isKid() ? '' : '<li>To share your list, open <b>Settings</b> and tap <b>Invite someone</b>.</li>'}
      <li>Gift for someone on the list with you? <b>Show a fake</b> or <b>Hide it</b> keeps it secret.</li></ol></div>
      <button class="btn primary big" data-act="wlgo">Get started</button>`;
  w.innerHTML = `<div class="wl-box"><div class="wl-head"><img src="/icon.svg?v=${APP.build}" alt="" width="84" height="84"><h1>PresentPulse</h1><p>Every gift, sorted. Together.</p></div>${body}</div>`;
  w.classList.toggle('home', homeApp()); w.classList.add('on'); wlCover(true); w.scrollTop = 0; $('#wlTitle').focus({ preventScroll: true });
}
function closeWelcome() {
  wlDone(); welcomeOn = false; const w = $('#wl'); w.classList.remove('on'); w.innerHTML = ''; wlCover(false); afterWelcome();
}
function afterWelcome() { if (WL_CODE && !S.key) setTimeout(peek, 50); }   // an invite link looks up its code once the card is gone

/* ---------- backup ---------- */
async function backup() {
  const ph = {}; for (const g of [...gifts(), ...wishes(), ...people().map(p => ({ photos: p.photo ? [p.photo] : [] }))]) for (const id of [...(g.photos || []), ...(g.receipt || [])]) { const d = await photoData(id); if (d) ph[id] = d; }
  const data = { app: 'presentpulse', build: APP.build, saved: new Date().toISOString(), family: S.hh, gifts: Object.values(S.gifts).filter(g => !g.fake), people: Object.values(S.people), wishes: Object.values(S.wishes), photos: ph };
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' }), name = 'PresentPulse-backup-' + new Date().toISOString().slice(0, 10) + '.json';
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  toast('Backup saved');
}
async function restore(file) {
  try {
    const d = JSON.parse(await file.text());
    if (d.app !== 'presentpulse') { toast('That is not a PresentPulse backup'); return; }
    let n = 0;
    for (const [id, v] of Object.entries(d.photos || {})) { await IDB.put(id, v); photoMem[id] = v; }
    for (const p of d.people || []) if (!S.people[p.id] || S.people[p.id].updated < p.updated) { change('person', p); if (p.photo && d.photos && d.photos[p.photo]) S.photoQ[p.photo] = p.id; n++; }
    for (const w of d.wishes || []) if (!S.wishes[w.id] || S.wishes[w.id].updated < w.updated) { change('wish', w); (w.photos || []).forEach(id => { if (d.photos && d.photos[id]) S.photoQ[id] = w.id; }); n++; }
    for (const g of d.gifts || []) if (!S.gifts[g.id] || S.gifts[g.id].updated < g.updated) { if (S.gifts[g.id] && S.gifts[g.id].fake) continue; change('gift', g); [...(g.photos || []), ...(g.receipt || [])].forEach(id => { if (d.photos && d.photos[id]) S.photoQ[id] = g.id; }); n++; }
    save(); render(); toast(n ? `Restored ${n} item${n > 1 ? 's' : ''}` : 'Everything was already here');
  } catch (e) { toast('Could not read that file'); }
}
async function storageLine() {
  const el = $('#storage'); if (!el) return;
  try { const e = await navigator.storage.estimate(); el.textContent = `Storage used: ${(e.usage / 1048576).toFixed(1)} MB · ${gifts().length} gifts, ${people().length} people`; } catch (e) { el.textContent = `${gifts().length} gifts, ${people().length} people`; }
}

/* ---------- updates (server decides; see pwa-update-check) ---------- */
async function liveBuild() { const r = await fetch('/api/health?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('server'); return WhatsNew.now((await r.json()).build); }
async function applyUpdate(build) {
  save(); S.updTo = { build, at: Date.now() }; save();
  try { const reg = await navigator.serviceWorker.getRegistration(); if (reg) await Promise.race([reg.update(), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
  try { for (const k of await caches.keys()) await caches.delete(k); } catch (e) {}
  location.reload();
}
async function checkUpdates() {
  if (!navigator.onLine) { toast('Check for updates needs a connection'); return; }
  try { const b = await liveBuild(); if (!b || b === APP.build) toast('You have the latest version (' + APP.build + ')'); else { toast('Updating to ' + b + '…'); applyUpdate(b); } }
  catch (e) { toast('Could not check right now'); }
}
let lastQuiet = 0;
async function quietUpdateCheck() {
  if (!navigator.onLine || Date.now() - lastQuiet < 8000) return; lastQuiet = Date.now();
  try {
    const b = await liveBuild(); if (!b || b === APP.build) return;
    if (S.updTo && S.updTo.build === b && Date.now() - S.updTo.at < 120000 && !S.updTo.retried) { S.updTo.retried = true; save(); applyUpdate(b); return; }
    if (S.updSeen === b) return; const news = await WhatsNew.get(b); if (S.updSeen === b) return; S.updSeen = b; save();
    const bn = $('#updbar'); bn.innerHTML = `<span>A new version is ready${news.length ? '' : ' (' + esc(b) + ')'}</span> <button class="btn small primary" id="updNow">Update now</button>`; WhatsNew.banner(bn, bn.firstElementChild, news); bn.hidden = false;
    $('#updNow').onclick = () => applyUpdate(b);
  } catch (e) {}
}
function afterUpdateNote() {
  const told = WhatsNew.after(() => welcomeOn);
  if (S.updTo && S.updTo.build === APP.build) { if (!told) toast('Updated to ' + APP.build + ' 🎉'); delete S.updTo; save(); }
  else if (S.updTo && Date.now() - S.updTo.at > 120000) { delete S.updTo; save(); }
}

/* ---------- report a problem ---------- */
function report() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const lines = ['What happened?', '', '', 'What did you expect?', '', '', '---', 'Build: ' + APP.build, 'Device: ' + (navigator.userAgentData && navigator.userAgentData.platform || navigator.platform || ''),
    'Opened as: ' + (standalone ? 'Home Screen app' : 'browser'), 'Screen: ' + screen.width + 'x' + screen.height + ', window ' + innerWidth + 'x' + innerHeight,
    'Page: ' + S.ui.tab + ' ' + S.ui.occ.slice(0, 8) + ' ' + S.ui.year, 'Online: ' + navigator.onLine + ', sync: ' + net, 'Gifts: ' + gifts().length + ', people: ' + people().length + ', waiting: ' + Object.keys(S.queue).length,
    'Time: ' + new Date().toString(), 'Browser: ' + navigator.userAgent];
  location.href = 'mailto:' + APP.support + '?subject=' + encodeURIComponent('PresentPulse problem (' + APP.build + ')') + '&body=' + encodeURIComponent(lines.join('\n'));
  setTimeout(() => toast('If no email opened, write to ' + APP.support), 1200);
}

/* ---------- calendar ---------- */
function calUrl(google, g, which) {
  const d = g || (readEditor(), E.d);
  const date = which === 'return' ? d.returnBy : d.remDate;
  if (!date) { toast('Pick a date first'); return null; }
  const t = which === 'return' ? 'Return by: ' + (d.name || 'gift') + (d.store ? ' (' + d.store + ')' : '') : (d.remTitle || 'Reminder') + ': ' + (d.name || 'gift');
  const n = [d.name && 'Gift: ' + d.name, d.for.length && 'For: ' + d.for.map(personName).join(', '), d.store && 'From: ' + d.store, d.note].filter(Boolean).join('\n');
  if (google) { const a = date.replace(/-/g, ''), b = new Date(Date.parse(date + 'T12:00Z') + 864e5).toISOString().slice(0, 10).replace(/-/g, ''); return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(t)}&dates=${a}/${b}&details=${encodeURIComponent(n)}`; }
  return `/api/ics?t=${encodeURIComponent(t)}&d=${encodeURIComponent(date)}&n=${encodeURIComponent(n.slice(0, 500))}`;
}

/* ---------- events ---------- */
let delArm = 0;
document.addEventListener('click', async ev => {
  const el = ev.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, id = el.dataset.id;
  if (el.tagName === 'IMG' && a !== 'viewph') return;
  if (a === 'link') { ev.stopPropagation(); return; }   // let the link open
  if (occTap(a, id, el)) return;
  const openCal = u => { if (u) { const w = window.open(u, '_blank'); if (!w) location.href = u; } };
  switch (a) {
    case 'create': return createFamily();
    case 'peek': return peek();
    case 'joinAs': JOIN.member = el.dataset.member || ''; JOIN.person = el.dataset.person || ''; $$('[data-act=joinAs]').forEach(b => b.classList.toggle('on', b === el)); if (el.dataset.name) $('#jName').value = el.dataset.name; if (JOIN.member) return join(); return;
    case 'join': return join();
    case 'tab': S.ui.tab = el.dataset.tab; save(); render(); scrollTo(0, 0); return;
    case 'fperson': S.ui.person = id; save(); render(); return;
    case 'fpersonGo': if (ev.target.closest('[data-act=editperson]')) return; S.ui.person = id; S.ui.tab = 'gifts'; save(); render(); scrollTo(0, 0); return;
    case 'fstatus': S.ui.status = id; save(); render(); return;
    case 'open': if (ev.target.closest('[data-act=cycle],[data-act=unlater]')) return; if ($('#sheet').dataset.key === 'search') render(); return editGift(id);
    case 'cycle': {
      ev.stopPropagation(); const g = S.gifts[id]; if (!g || g.fake) return;
      const prev = g.status, next = { list: 'bought', bought: 'wrapped', wrapped: 'list' }[g.status] || 'bought';
      change('gift', Object.assign({}, g, { status: next }, next !== 'list' && !g.boughtAt ? { boughtAt: today() } : {})); render();
      toast(`${g.name}: ${STATUS[next].n}`, { label: 'Undo', fn: () => { change('gift', Object.assign({}, S.gifts[id], { status: prev })); render(); } });
      return;
    }
    case 'unlater': { ev.stopPropagation(); const g = S.gifts[id], o = occBy(occOf(g)), y = yearFor(o.id); change('gift', Object.assign({}, g, { later: false, year: y })); render(); toast(`Added to ${o.name} ${y} ${o.emoji}`); return; }
    case 'newperson': return editPerson(null, false);
    case 'editperson': ev.stopPropagation(); return editPerson(id, false);
    case 'close': return closeSheet();
    case 'search': { searchSheet(); const i = $('#sq'); if (i) { i.focus({ preventScroll: true }); const n = i.value.length; try { i.setSelectionRange(n, n); } catch (e) {} } return; }
    case 'qdone': closeSheet(); render(); return;
    case 'qclear': S.ui.q = ''; save(); render(); return;
    case 'year': return openSheet(`<div class="sh-head"><button class="icon" data-act="close" aria-label="Close">✕</button><h2>${S.ui.occ === 'xmas' ? 'Which Christmas?' : esc(curOcc().name) + ': which year?'}</h2><span></span></div><div class="form">${[...new Set([...years(), thisYear() + 1])].sort((a, b) => b - a).map(y => { const t = totals(y); return `<button class="yearrow ${y === Number(S.ui.year) ? 'on' : ''}" data-act="pickyear" data-id="${y}"><b>${y}</b><span>${t.n} gifts · ${money(t.spent)} spent</span></button>`; }).join('')}</div>`);
    case 'pickyear': S.ui.year = Number(id); save(); closeSheet(); render(); return;
    case 'carry': {
      const L = carryList(S.ui.year);
      return openSheet(`<div class="sh-head"><button class="icon" data-act="close" aria-label="Close">✕</button><h2>Bring to ${S.ui.year}</h2><span></span></div>
      <div class="form">${L.map(g => `<label class="checkrow"><input type="checkbox" checked value="${g.id}"><span><b>${esc(g.name)}</b><br><span class="muted small">${g.year} · for ${esc((g.for || []).map(personName).join(', '))}${g.cost ? ' · ' + money(g.cost) : ''}</span></span></label>`).join('')}</div>
      <div class="sh-foot"><button class="btn primary big" data-act="carryGo">Bring them over</button></div>`);
    }
    case 'carryGo': { let n = 0; $$('.checkrow input:checked').forEach(c => { const g = S.gifts[c.value]; if (g) { change('gift', Object.assign({}, g, { year: Number(S.ui.year) })); n++; } }); closeSheet(); render(); toast(`${n} gift${n === 1 ? '' : 's'} brought to ${S.ui.year}`); return; }
    case 'carryOff': S.ui.carryOff[carryKey(S.ui.year)] = 1; save(); render(); return;
    case 'inviteOff': S.ui.inviteOff = 1; save(); render(); return;
    case 'invite': return invite(false);
    case 'device': return invite(true);
    case 'invitePerson': return inviteFor(id, '');
    case 'signBack': return signBack(id);
    case 'ikid': INVKID = !INVKID; el.classList.toggle('on', INVKID); el.setAttribute('aria-pressed', INVKID); return;
    case 'inviteGo': return inviteFor('', $('#iName').value.trim());
    case 'share': try { await navigator.share({ title: 'PresentPulse', text: 'Join our gift list on PresentPulse 🎁', url: id }); } catch (e) { if (e.name !== 'AbortError') { await navigator.clipboard.writeText(id).catch(() => {}); toast('Link copied'); } } return;
    case 'copy': try { await navigator.clipboard.writeText(id); toast('Link copied'); } catch (e) { toast(id); } return;
    /* editor */
    case 'efor': { readEditor(); E.d.for = E.d.for.includes(id) ? E.d.for.filter(x => x !== id) : [...E.d.for, id];
      const t = secretTarget(E.d.for); if (E.isNew && !E.secretTouched && t) E.d.secretMode = t.kid ? 'hide' : 'decoy';   // gifts for a kid are hidden from them unless you choose otherwise
      return drawEditor(); }
    case 'eaddperson': readEditor(); return editPerson(null, true);
    case 'estatus': readEditor(); E.d.status = id; return drawEditor();
    case 'enokid': readEditor(); if (id) E.d.noKid = 1; else delete E.d.noKid; return drawEditor();
    case 'etype': readEditor(); E.d.type = id; return drawEditor();
    case 'esecret': readEditor(); E.d.secretMode = id; E.secretTouched = true; return drawEditor();
    case 'ereroll': { readEditor(); let n; do { n = fakeFor(E.d); } while (n === E.d.decoy); E.d.decoy = n; return drawEditor(); }
    case 'emore': readEditor(); E.more = !E.more; return drawEditor();
    case 'ephdel': readEditor(); E.d[el.dataset.w] = E.d[el.dataset.w].filter(x => x !== id); return drawEditor();
    case 'viewph': { const d = await photoData(id); if (d) { const w = window.open(); if (w) { w.document.write(`<title>Photo</title><body style="margin:0;background:#000"><img src="${d}" style="width:100%;height:auto">`); } } return; }
    case 'esave': return saveGift(false);
    case 'esaveadd': return saveGift(true);
    case 'elater': { readEditor(); if (!E.d.name) { toast('Give the gift a name first'); return; } E.d.later = !E.d.later; if (!E.d.later) E.d.year = yearFor(occOf(E.d)); const was = E.d.later; saveGift(false); toast(was ? 'Saved for later 💡' : `Back on the ${S.ui.year} list`); return; }
    case 'edelete': {
      if (Date.now() - delArm > 3000) { delArm = Date.now(); el.textContent = 'Tap again to delete'; return; }
      const g = S.gifts[E.d.id]; closeSheet(); if (!g) return;
      change('gift', Object.assign({}, g, { deleted: true })); render();
      toast('Gift deleted', { label: 'Undo', fn: () => { change('gift', Object.assign({}, S.gifts[g.id], { deleted: false })); render(); } });
      return;
    }
    case 'ecal': return openCal(calUrl(false));
    case 'eretcal': readEditor(); return openCal(calUrl(false, E.d, 'return'));
    case 'eret': { readEditor(); E.d.returnBy = addDays(E.d.boughtAt || today(), Number(id)); E.d.kept = false; return drawEditor(); }
    case 'eretclear': readEditor(); E.d.returnBy = ''; return drawEditor();
    case 'eunfurl': { const t = E || W; if (!t) return; return unfurlInto(t, $('#eLink').value); }
    case 'returns': return returnsSheet();
    case 'rkeep': { const g = S.gifts[id]; if (g) { change('gift', Object.assign({}, g, { kept: true })); render(); toast('Keeping it 👍'); } return returnsSheet(); }
    case 'rdone': { const g = S.gifts[id]; if (g) { change('gift', Object.assign({}, g, { returned: true })); render(); toast('Marked returned. It no longer counts in totals.', { label: 'Undo', fn: () => { change('gift', Object.assign({}, S.gifts[id], { returned: false })); render(); } }); } return returnsSheet(); }
    case 'rcal': return openCal(calUrl(false, S.gifts[id], 'return'));
    case 'addgift': return editGift(null);
    case 'addwish': return editWish(null);
    case 'reorder': S.ui.reorder = !S.ui.reorder; save(); render(); return;
    case 'pmove': {
      const ps = people(), sh = occPeople(S.ui.occ, S.ui.year), k = sh.findIndex(p => p.id === id), to = sh[k + Number(el.dataset.dir)];   // swap with the one shown next to it
      const i = ps.findIndex(p => p.id === id), j = to ? ps.findIndex(p => p.id === to.id) : -1; if (i < 0 || j < 0) return;
      [ps[i], ps[j]] = [ps[j], ps[i]];
      ps.forEach((p, k) => { if (p.order !== k) change('person', Object.assign({}, p, { order: k })); });
      render(); return;
    }
    case 'addlater': return editGift(null, { later: true, status: 'list' });
    case 'wfilter': S.ui.wperson = id; save(); render(); return;
    case 'wopen': if (ev.target.closest('[data-act=wmove],[data-act=link]')) return; return editWish(id);
    case 'wfor': readWish(); W.d.for = id; return drawWish();
    case 'wsave': return saveWish();
    case 'wmove': ev.stopPropagation(); return moveWish(id);
    case 'wunclaim': { const w = S.wishes[W.d.id]; if (w) change('wish', Object.assign({}, w, { claimedBy: '', claimedGift: '' })); closeSheet(); render(); toast('Back on the open wish list'); return; }
    case 'wdelete': {
      if (Date.now() - delArm > 3000) { delArm = Date.now(); el.textContent = 'Tap again to delete'; return; }
      const w = S.wishes[W.d.id]; closeSheet(); if (w) { change('wish', Object.assign({}, w, { deleted: true })); render(); toast('Wish deleted', { label: 'Undo', fn: () => { change('wish', Object.assign({}, S.wishes[w.id], { deleted: false })); render(); } }); }
      return;
    }
    case 'egcal': { const u = calUrl(true); if (u) window.open(u, '_blank'); return; }
    /* person */
    case 'pemoji': P.d.name = $('#pName').value; P.d.emoji = id; P.d.photo = ''; P.d.look = null; return drawPerson();
    case 'pcolor': P.d.name = $('#pName').value; P.d.color = id; P.d.emoji = ''; P.d.photo = ''; P.d.look = null; return drawPerson();
    case 'lkopen': P.d.name = $('#pName').value; return openLook();
    case 'lkset': { const k = el.dataset.k; if (!LB || !(k in LB.l)) return;
      if (k === 'sp') { if (id === LB.l.sp) return; LB.keep = LB.keep || {}; LB.keep[LB.l.sp] = LB.l; LB.l = LB.keep[id] || (id === 'human' ? lookRandom() : petRandom(id)); return drawLook(); }
      LB.l[k] = id; if (k === 'g' && !(id === 'boy' ? LOOK.boyHair : LOOK.girlHair).includes(LB.l.hair)) LB.l.hair = id === 'boy' ? 'short' : 'long'; return drawLook(); }
    case 'lkfreck': if (LB) { LB.l.freckles = !LB.l.freckles; drawLook(); } return;
    case 'lkrand': if (LB) { LB.l = LB.l.sp === 'human' ? lookRandom(LB.l.g) : petRandom(LB.l.sp); drawLook(); } return;
    case 'lksave': if (LB && P) { P.d.look = lookClean(LB.l); P.d.photo = ''; P.d.emoji = ''; } LB = null; return drawPerson();
    case 'lkcancel': LB = null; return P ? drawPerson() : closeSheet();
    case 'pnophoto': P.d.name = $('#pName').value; P.d.photo = ''; return drawPerson();
    case 'papp': P.d.name = $('#pName').value; P.d.app = !P.d.app; return drawPerson();
    case 'psave': return savePerson();
    case 'pback': { const keep = E; P = null; E = keep; return E ? drawEditor() : closeSheet(); }
    case 'pdelete': {
      if (Date.now() - delArm > 3000) { delArm = Date.now(); el.textContent = 'Tap again to remove'; return; }
      change('person', Object.assign({}, P.d, { deleted: true })); if (S.ui.person === P.d.id) S.ui.person = ''; P = null; closeSheet(); render(); toast('Removed'); return;
    }
    /* settings */
    case 'snow': S.prefs.snow = !S.prefs.snow; save(); render(); return;
    case 'theme': S.prefs.theme = id; save(); render(); return;
    case 'backup': return backup();
    case 'restore': return $('#restoreFile').click();
    case 'update': return checkUpdates();
    case 'report': return report();
    case 'welcome': return showWelcome();
    case 'wlhere': return showWelcome(true);
    case 'wlgo': return closeWelcome();
    case 'renamefam': {
      return openSheet(`<div class="sh-head"><button class="icon" data-act="close" aria-label="Close">✕</button><h2>Family list name</h2><span></span></div><div class="form"><input id="fName" class="inp bigtxt" maxlength="40" value="${esc(S.hh ? S.hh.name : '')}" autofocus></div><div class="sh-foot"><button class="btn primary big" data-act="renameGo">Save</button></div>`);
    }
    case 'renameGo': { const n = $('#fName').value.trim(); if (!n) return; try { const r = await api('/api/family/rename', { family: n }); if (r.ok) { S.hh = r.hh; save(); closeSheet(); render(); } } catch (e) { toast('Renaming needs a connection'); } return; }
    case 'signout': {
      if (Date.now() - delArm > 3000) { delArm = Date.now(); el.textContent = 'Tap again to sign out'; return; }
      if (Object.keys(S.queue).length) await sync();
      try { await api('/api/family/leave', {}); } catch (e) {}
      const prefs = S.prefs; S = blank(); S.prefs = prefs; save(); render(); return;
    }
  }
});
document.addEventListener('input', ev => {
  if (ev.target.id === 'sq') { S.ui.q = ev.target.value; save(); const r = $('#sres'); if (r) { r.innerHTML = searchResults(); hydratePhotos(r); } }
  if (ev.target.id === 'eCost') splitLine();
});
document.addEventListener('keydown', ev => { if (ev.target.id === 'sq' && ev.key === 'Enter') { ev.preventDefault(); ev.target.blur(); } });   // keyboard Search key: just put the keyboard away
document.addEventListener('change', ev => { if (ev.target.id === 'sort') { S.ui.sort = ev.target.value; save(); render(); }
  if (ev.target.id === 'eOcc' && E) { readEditor(); const was = occOf(E.d); moveKind(E.d, ev.target.value); E.allPpl = false; if (E.isNew && occOf(E.d) !== was) E.d.year = yearFor(occOf(E.d)); drawEditor(); } });
/* pasting a link (into the name or link box) fills in the gift or wish */
document.addEventListener('paste', ev => {
  const t = ev.target; if (!['eName', 'wiName', 'eLink'].includes(t.id)) return;
  const txt = (ev.clipboardData && ev.clipboardData.getData('text')) || '';
  const m = txt.match(/https?:\/\/\S+/i); if (!m || (t.id !== 'eLink' && !isUrl(txt))) return;
  ev.preventDefault();
  const target = E || W; if (!target) return;
  if (t.id !== 'eLink') t.value = '';
  readForm(target); target.d.link = m[0];
  $('#eLink').value = m[0];
  unfurlInto(target, m[0]);
});
document.addEventListener('change', async ev => {
  const t = ev.target;
  if (t.dataset && t.dataset.ph === 'avatar' && P) {
    P.d.name = $('#pName').value;
    try { const d = await squarePhoto(t.files[0]); const pid = 'f' + uid(); await IDB.put(pid, d); photoMem[pid] = d; S.photoQ[pid] = P.d.id; P.d.photo = pid; } catch (e) { toast('That file is not a picture'); }
    return drawPerson();
  }
  if (t.dataset && t.dataset.ph && W) { readWish(); const ids = await addPhotoFiles([...t.files], false); W.d.photos.push(...ids); drawWish(); return; }
  if (t.dataset && t.dataset.ph && E) { readEditor(); const ids = await addPhotoFiles([...t.files], t.dataset.ph === 'receipt'); E.d[t.dataset.ph].push(...ids); if (t.dataset.ph === 'receipt') E.more = true; drawEditor(); }
  if (t.id === 'restoreFile' && t.files[0]) restore(t.files[0]);
});
document.addEventListener('keydown', ev => {
  if (ev.key === 'Enter' && ev.target.id === 'eName') { ev.preventDefault(); ev.target.blur(); }
  if (ev.key === 'Enter' && ev.target.id === 'wName') createFamily();
  if (ev.key === 'Enter' && ev.target.id === 'wCode') peek();
  if (ev.key === 'Enter' && ev.target.id === 'opName') { ev.preventDefault(); occTap('opnew'); }
  if (ev.key === 'Enter' && ev.target.id === 'oName') { ev.preventDefault(); ev.target.blur(); }
  if (ev.key === 'Escape' && $('#sheet').classList.contains('on')) closeSheet();
});
$('#sheet').addEventListener('click', ev => { if (ev.target.id === 'sheet') closeSheet(); });
$('#fab').onclick = () => S.ui.tab === 'wishes' ? editWish(null) : S.ui.tab === 'later' ? editGift(null, { later: true, status: 'list' }) : editGift(null);
$('#yearbtn').dataset.act = 'year';
document.addEventListener('visibilitychange', () => { if (!document.hidden) { soon(100); setTimeout(quietUpdateCheck, 400); } else { clearTimeout(syncTimer); save(); } });
addEventListener('online', () => { failN = 0; soon(100); quietUpdateCheck(); });
addEventListener('offline', () => setNet('offline'));
addEventListener('pagehide', save);
new MutationObserver(() => { if ($('#storage')) storageLine(); }).observe($('#app'), { childList: true });

/* ---------- start ---------- */
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => setTimeout(quietUpdateCheck, 500));
}
const jm = location.pathname.match(/^\/j\/([A-Za-z0-9]+)/);
if (jm && S.key) { history.replaceState(null, '', '/'); toast('This phone is already on a family list'); }
render();
if (S.key) wlDone();   // already on a list: never new, even after signing out
if (!S.key && !wlSeen() && !signBackLink()) showWelcome(); else afterWelcome();
if (S.key) sync();
// ask the browser to keep our storage (so the sign-in key is not cleared to save space)
if (S.key && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
afterUpdateNote();
setTimeout(quietUpdateCheck, 2500);
window.__presentpulse = { get S() { return S; }, set S(v) { S = v; }, sync, render, totals, editGift, editWish, change, dueReturns, occs, upcoming, nextDay, easterOf, hanukkahOf, RULES, APP, QR, IDB, closeSheet };
