/* ---------- occasions (t28): Christmas plus birthdays, Easter, graduations or anything you name ----------
   No server change was needed, and older copies of the app skip all of this safely:
   - An occasion is a record {occasion:1, name, emoji, color, when, date, off} kept in the wish box with deleted:true,
     so an older app and the server never show it as a wish. `off` means removed; its gifts are kept and it can come back.
   - A gift's occasion is its `type`: xmas, santa or stocking = Christmas, anything else = the occasion's id.
     The server passes `type` on with a fake gift, so a fake birthday gift lands on the birthday list too.
   - Who is on an occasion is on the person: person.occ[id] = 1 or 0, person.days[id] = {m, d, y?}.
     Nothing set means: on Christmas, not on the others. So every person from before stays on Christmas only. */
const OCOL = { red: ['#b3202a', '#8e1520', '#ff7a82'], purple: ['#7b3fa0', '#5a2a78', '#d3a6f0'], blue: ['#2b5d9b', '#1d4373', '#8fbcf0'], pink: ['#c2185b', '#8f0f42', '#ff8fba'], teal: ['#00796b', '#00564c', '#5fd0c2'], green: ['#1e6b3c', '#134a29', '#6fd39a'], gold: ['#946000', '#6b4500', '#f0c05a'] };
const PRESETS = [
  { id: 'occbday', name: 'Birthdays', emoji: '🎂', color: 'purple', when: 'each' },
  { id: 'occanniv', name: 'Anniversaries', emoji: '💞', color: 'pink', when: 'each' },
  { id: 'occgrad', name: 'Graduation', emoji: '🎓', color: 'blue', when: 'one' },
  { id: 'occeaster', name: 'Easter', emoji: '🐣', color: 'teal', when: 'one', rule: 1 },
  { id: 'occval', name: 'Valentine’s Day', emoji: '❤️', color: 'pink', when: 'one', rule: 1 },
  { id: 'occmum', name: 'Mother’s Day', emoji: '💐', color: 'pink', when: 'one', rule: 1 },
  { id: 'occdad', name: 'Father’s Day', emoji: '👔', color: 'blue', when: 'one', rule: 1 },
  { id: 'occhan', name: 'Hanukkah', emoji: '🕎', color: 'blue', when: 'one', rule: 1 },
  { id: 'occwed', name: 'Weddings', emoji: '💍', color: 'gold', when: 'none' },
  { id: 'occbaby', name: 'New baby', emoji: '🍼', color: 'teal', when: 'none' },
  { id: 'occteach', name: 'Teacher gifts', emoji: '🍎', color: 'green', when: 'none' }
];
const OCCEMOJI = ['🎉', '🎂', '🎈', '🎓', '💞', '❤️', '💍', '💐', '🐣', '🐰', '🍼', '🍎', '🕎', '🪔', '🌙', '🧧', '🦃', '🎃', '☘️', '👔', '🏠', '✈️', '⚽', '🏒', '⛪', '🙏', '🏆', '⭐'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const XMAS = { id: 'xmas', name: 'Christmas', emoji: '🎄', color: 'red', when: 'xmas' };
const occRec = id => S.wishes[id === 'xmas' ? 'occxmas' : id];
const validDay = v => !!(v && v.m >= 1 && v.m <= 12 && v.d >= 1 && v.d <= new Date(2024, v.m, 0).getDate());
function occClean(r) {   // records come from other phones: use only what makes sense
  return { id: r.id, name: String(r.name || 'Occasion').slice(0, 24), emoji: String(r.emoji || '🎉').slice(0, 12), color: OCOL[r.color] ? r.color : 'purple', when: ['each', 'one', 'none'].includes(r.when) ? r.when : 'none', date: validDay(r.date) ? r.date : null, created: Number(r.created) || 0 };
}
function occAll() { return Object.values(S.wishes).filter(w => w.occasion && w.id !== 'occxmas').sort((a, b) => (Number(a.created) || 0) - (Number(b.created) || 0) || String(a.id).localeCompare(String(b.id))); }
function occs() { const x = occRec('xmas'), L = occAll().filter(r => !r.off).map(occClean); return !x || !x.off || !L.length ? [XMAS, ...L] : L; }
function occBy(id) { if (id === 'xmas') return XMAS; const r = S.wishes[id]; return r && r.occasion ? occClean(r) : { id, name: 'Another occasion', emoji: '🎁', color: 'purple', when: 'none', gone: true }; }
const curOcc = () => occBy(S.ui.occ || 'xmas');
const occOf = g => { const t = g && g.type; return !t || TYPES[t] ? 'xmas' : t; };
/* Gifts kids must never see (the server, L5, never sends them to a kid login): at Christmas that is the type santa or
   stocking, anywhere else it is noKid:1, such as from the Easter Bunny. Moving a gift to another occasion keeps it hidden. */
function moveKind(d, type) {
  const hid = !!d.noKid || d.type === 'santa' || d.type === 'stocking'; delete d.noKid;
  d.type = type; if (!hid) return;
  if (occOf(d) !== 'xmas') d.noKid = 1; else if (type !== 'stocking') d.type = 'santa';
}
function kidPick(d, oid) {
  if (isKid() || oid === 'xmas' || !(oid === 'occeaster' || d.noKid || S.members.some(m => m.kid))) return '';
  const o = occBy(oid), two = oid === 'occeaster' ? [o.emoji + ' ' + esc(o.name), '🐰 Easter Bunny'] : ['Kids can see it', 'Hide from kids'];
  return `<div class="lbl">${oid === 'occeaster' ? 'Kind of gift' : 'Kid logins'}</div><div class="seg">${two.map((n, i) => `<button class="${!!d.noKid === !!i ? 'on' : ''}" data-act="enokid" data-id="${i ? 1 : ''}">${n}</button>`).join('')}</div>${d.noKid ? '<p class="muted small pad">Kid logins never see this gift.</p>' : ''}`;
}
const typeFor = id => id;   // xmas's plain type has the same name as its id
const inOcc = (p, id) => p && p.occ && id in p.occ ? !!p.occ[id] : id === 'xmas';
const setIn = (p, id, on) => Object.assign({}, p, { occ: Object.assign({}, p.occ, { [id]: on ? 1 : 0 }) });
const dayOf = (p, id) => { const v = p && p.days && p.days[id]; return validDay(v) ? v : null; };
/* people on an occasion, plus anyone who still has a gift there that year (so no gift is ever out of reach) */
function occPeople(id, y) {
  const has = new Set(); if (y) yearGifts(y, id).forEach(g => (g.for || []).forEach(f => has.add(f)));
  return people().filter(p => inOcc(p, id) || has.has(p.id));
}
const possessive = n => n + (/s$/i.test(n) ? '’' : '’s');

/* ---------- dates ---------- */
const isoDay = (y, m, d) => y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
function easterOf(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return isoDay(y, Math.floor(n / 31), n % 31 + 1); }
const nthSunday = (y, m, n) => isoDay(y, m, 1 + (7 - new Date(y, m - 1, 1).getDay()) % 7 + 7 * (n - 1));
function hanukkahOf(y) {   // the evening it starts: the day before 25 Kislev
  try { const f = new Intl.DateTimeFormat('en-u-ca-hebrew', { month: 'long', day: 'numeric' }); for (let i = 0; i < 50; i++) { const d = new Date(y, 10, 20 + i, 12), t = f.format(d); if (/Kislev/.test(t) && /\b25\b/.test(t)) { d.setDate(d.getDate() - 1); return isoDay(d.getFullYear(), d.getMonth() + 1, d.getDate()); } } } catch (e) {}
  return '';
}
const RULES = { occeaster: easterOf, occval: y => isoDay(y, 2, 14), occmum: y => nthSunday(y, 5, 2), occdad: y => nthSunday(y, 6, 3), occhan: hanukkahOf };
const inYear = (v, y) => isoDay(y, v.m, Math.min(v.d, new Date(y, v.m, 0).getDate()));   // Feb 29 is Feb 28 in other years
function nextOf(fn) { const t = today(), y = thisYear(); for (const k of [y, y + 1]) { const d = fn(k); if (d && d >= t) return d; } return ''; }
function nextDay(o, p) {
  if (o.when === 'each') { const v = dayOf(p, o.id); return v ? nextOf(y => inYear(v, y)) : ''; }
  if (o.when !== 'one') return '';
  return RULES[o.id] ? nextOf(RULES[o.id]) : o.date ? nextOf(y => inYear(o.date, y)) : '';
}
const counted = id => id === 'occbday' || id === 'occanniv';   // these can say "turns 9" or "12 years"
function dayNote(o, p, iso) { const v = dayOf(p, o.id), n = v && v.y && counted(o.id) ? Number(iso.slice(0, 4)) - v.y : 0; return n > 0 && n < 130 ? (o.id === 'occbday' ? 'turns ' + n : n + ' year' + (n === 1 ? '' : 's')) : ''; }
const sleeps = n => n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + n + ' sleeps';
const shortDay = iso => { const [, m, d] = iso.split('-').map(Number); return MONTHS[m - 1] + ' ' + d; };
const nameList = L => L.length < 3 ? L.join(' and ') : L.slice(0, 2).join(', ') + ' and ' + (L.length - 2) + ' more';
/* the next day(s) of an occasion: [{date, people}] with everyone who shares a day together */
function upcoming(o, within) {
  const out = {}, add = (date, p) => { if (date && daysUntil(date) <= within) (out[date] = out[date] || []).push(p); };
  if (o.when === 'each') occPeople(o.id).forEach(p => add(nextDay(o, p), p));
  else if (o.when === 'one') { const d = nextDay(o); if (d && daysUntil(d) <= within) out[d] = occPeople(o.id); }
  return Object.keys(out).sort().map(date => ({ o, date, people: out[date] }));
}
function occLine(o) {
  if (o.id === 'xmas') return xmasLine();
  const u = upcoming(o, 400)[0];
  if (!u) return o.when === 'each' && occPeople(o.id).length ? 'Add their dates in People' : '';
  const n = daysUntil(u.date);
  if (o.when === 'each') return n === 0 ? `${nameList(u.people.map(p => p.name))}: today! ${o.emoji}` : `${sleeps(n).replace(/^./, c => c.toUpperCase())}: ${nameList(u.people.map(p => p.name))}`;
  return n === 0 ? `${o.name} is today! ${o.emoji}` : n === 1 ? `1 sleep till ${o.name}` : `${n} sleeps till ${o.name}`;
}

/* ---------- switching ---------- */
function yearFor(id) { if (id === S.ui.occ) return Number(S.ui.year); const r = (S.ui.oy || {})[id]; return r && (id === 'xmas' || r.at === thisYear()) ? Number(r.y) : thisYear(); }
function setOcc(id) {
  if (id === S.ui.occ) return;
  const y = yearFor(id); S.ui.oy = S.ui.oy || {}; S.ui.oy[S.ui.occ || 'xmas'] = { y: Number(S.ui.year), at: S.ui.occAt || thisYear() };
  S.ui.occ = id; S.ui.year = y; S.ui.occAt = thisYear(); S.ui.status = 'all'; S.ui.q = ''; S.ui.reorder = false;
  if (S.ui.person && !occPeople(id, y).some(p => p.id === S.ui.person)) S.ui.person = '';
}
function checkOcc() {   // the occasion on screen may have been removed on another phone, or the year may have turned
  const L = occs(); if (!L.some(o => o.id === (S.ui.occ || 'xmas'))) setOcc(L[0].id);
  if (S.ui.occ !== 'xmas' && S.ui.occAt !== thisYear()) { S.ui.year = thisYear(); S.ui.occAt = thisYear(); }
}
function paintOcc() {
  const o = curOcc(), c = OCOL[o.color], r = document.documentElement.style;
  r.setProperty('--acc', c[0]); r.setProperty('--acc2', c[1]); r.setProperty('--accl', c[2]);
  $('#occico').textContent = S.key ? o.emoji : '🎁'; const m = $('meta[name=theme-color]'); if (m) m.content = S.key ? c[0] : '#b3202a';
}
function occBar() {
  const L = occs(), kid = isKid(); if (kid && L.length < 2) return '';
  return `<div class="occbar"><div class="occs" id="occs">${L.map(o => `<button class="occ ${o.id === S.ui.occ ? 'on' : ''}" data-act="occ" data-id="${esc(o.id)}" aria-pressed="${o.id === S.ui.occ}"><span>${esc(o.emoji)}</span>${esc(o.name)}</button>`).join('')}</div>${kid ? '' : `<button class="occadd${L.length < 2 ? ' wide' : ''}" data-act="occlist" aria-label="Add or change occasions">${L.length < 2 ? '+ Birthdays &amp; more' : '+'}</button>`}</div>`;
}
let occShown = '';
function occScroll(x) {   // keep the row where it was; after a switch bring the picked tab into view
  const b = $('#occs'); if (!b) return; b.scrollLeft = x || 0;
  if (occShown !== S.ui.occ || !x) { const t = $('.occ.on', b); if (t) { const l = t.offsetLeft - b.offsetLeft; if (l < b.scrollLeft || l + t.offsetWidth > b.scrollLeft + b.clientWidth) b.scrollLeft = l - (b.clientWidth - t.offsetWidth) / 2; } }
  occShown = S.ui.occ;
}
const occTag = g => { const o = occBy(occOf(g)); return `<span class="tagx occt">${esc(o.emoji)} ${esc(o.name)}${g.later ? '' : ' ' + esc(g.year)}</span>`; };

/* ---------- "no gift yet" reminder ---------- */
function gotOne(pid, id, y) { return gifts().some(g => !g.later && !g.returned && occOf(g) === id && (g.for || []).includes(pid) && (Number(g.year) === y || (Number(g.year) === y - 1 && Date.now() - addedAt(g) < 120 * 864e5))); }
function nudge() {
  const me = myPerson(); let best = null;
  for (const o of occs()) for (const u of upcoming(o, 21)) {
    const y = Number(u.date.slice(0, 4)), L = u.people.filter(p => p.id !== me && !gotOne(p.id, o.id, y) && !(S.ui.nudgeOff || {})[o.id + p.id + y]);
    if (L.length && (!best || u.date < best.date)) best = { o, date: u.date, people: L, y };
  }
  return best;
}
function nudgeBanner() {
  const u = nudge(); if (!u) return '';
  const n = nameList(u.people.map(p => p.name)), w = sleeps(daysUntil(u.date));
  const head = u.o.when === 'each' ? (u.o.id === 'occbday' ? `${u.people.length === 1 ? possessive(n) + ' birthday' : 'Birthdays for ' + n}` : `${u.o.name}: ${n}`) : u.o.name;
  return `<div class="banner occb"><b>${esc(u.o.emoji)} ${esc(head)} ${u.people.length > 1 && u.o.id === 'occbday' ? 'are' : 'is'} ${w}</b><span>${u.o.when === 'each' ? 'No gift on the list yet.' : 'No gift yet for ' + esc(n) + '.'}</span><div class="row"><button class="btn primary" data-act="nudgeAdd">Add a gift</button><button class="btn ghost" data-act="nudgeOff">Not this time</button></div></div>`;
}

/* ---------- the Occasions pop-up ---------- */
const shHead = (t, act = 'close', label = 'Close', sign = '✕') => `<div class="sh-head"><button class="icon" data-act="${act}" aria-label="${label}">${sign}</button><h2>${t}</h2><span></span></div>`;
const whoCount = id => { const n = occPeople(id).length; return n === 1 ? '1 person' : n + ' people'; };
function occSheet() {
  const L = occs(), on = new Set(L.map(o => o.id)), back = occAll().filter(r => r.off && !PRESETS.some(p => p.id === r.id)).map(occClean);
  const more = [...(on.has('xmas') ? [] : [XMAS]), ...PRESETS.filter(p => !on.has(p.id)).map(p => { const r = S.wishes[p.id]; return r && r.occasion ? occClean(r) : p; }), ...back];
  openSheet(`${shHead('Occasions')}<div class="form"><div class="lbl">Your occasions</div>
    ${L.map(o => `<div class="occline"><button class="occgo" data-act="occgo" data-id="${esc(o.id)}"><span class="oe" style="background:${OCOL[o.color][0]}">${esc(o.emoji)}</span><span class="gmain"><b>${esc(o.name)}</b><span class="muted small">${whoCount(o.id)}${nextDay(o) ? ' · ' + shortDay(nextDay(o)) : ''}</span></span></button><button class="icon" data-act="occedit" data-id="${esc(o.id)}" aria-label="Change ${esc(o.name)}">✏️</button></div>`).join('')}
    <div class="lbl">Add another</div>
    <div class="occtiles">${more.map(o => `<button class="occtile" data-act="occnew" data-id="${esc(o.id)}"><span>${esc(o.emoji)}</span>${esc(o.name)}</button>`).join('')}<button class="occtile own" data-act="occnew" data-id=""><span>✨</span>Make your own</button></div></div>`, '', 'occs');
}

/* ---------- change one occasion ---------- */
let O = null;
function editOcc(id, isNew) {
  const r = id && S.wishes[id], p = PRESETS.find(x => x.id === id);
  const d = r && r.occasion ? JSON.parse(JSON.stringify(r)) : Object.assign({ id: 'occ' + uid(), name: '', emoji: '🎉', color: 'purple', when: 'each' }, p || {});
  delete d.rule; O = { isNew, d }; drawOcc();
}
function readOcc() { if ($('#oName')) O.d.name = $('#oName').value.trim(); const f = $('[data-day=occ]'); if (f) O.d.date = readDay(f); }
function drawOcc() {
  const d = O.d, rule = RULES[d.id];
  openSheet(`${shHead(O.isNew ? 'New occasion' : 'Change occasion', 'occlist', 'Back', '‹')}<div class="form">
    <label class="lbl" for="oName">Name</label><input id="oName" autocapitalize="words" class="inp bigtxt" maxlength="24" placeholder="e.g. Graduation" value="${esc(d.name)}" autofocus enterkeyhint="done">
    <div class="lbl">When is it?</div>
    ${rule ? `<p class="occrule">${esc(d.emoji)} Next one: <b>${esc(fmtDate(nextDay(occClean(d))))}</b>. The date is filled in every year.</p>` : `<div class="seg">${[['each', 'Own days'], ['one', 'Same day'], ['none', 'No date']].map(([k, n]) => `<button class="${d.when === k ? 'on' : ''}" data-act="owhen" data-id="${k}">${n}</button>`).join('')}</div>
    ${d.when === 'one' ? dayFields('occ', d.date) + '<p class="muted small pad">The same day for everyone, every year. Leave it empty if you don’t know yet.</p>' : `<p class="muted small pad">${d.when === 'each' ? 'Like birthdays: each person has their own date, and you are told when one is coming up.' : 'Just a list, with no countdown.'}</p>`}`}
    <div class="lbl">Picture</div>
    <div class="emojis">${[...new Set([d.emoji, ...OCCEMOJI])].map(e => `<button class="${d.emoji === e ? 'on' : ''}" data-act="oemoji" data-id="${esc(e)}" aria-label="Picture ${esc(e)}">${esc(e)}</button>`).join('')}</div>
    <div class="lbl">Colour</div>
    <div class="colors">${Object.keys(OCOL).map(c => `<button class="${d.color === c ? 'on' : ''}" data-act="ocolor" data-id="${c}" style="background:${OCOL[c][0]}" aria-label="${c}"></button>`).join('')}</div>
    ${O.isNew ? '' : `<button class="btn ghost wide occwho" data-act="occppl" data-id="${esc(d.id)}">👪 Choose who’s on it (${whoCount(d.id)})</button>`}
  </div><div class="sh-foot"><button class="btn primary big" data-act="osave">${O.isNew ? 'Next: pick the people' : 'Save'}</button>
  ${O.isNew ? '' : `<button class="btn ghost danger wide" data-act="ooff">Remove this occasion</button>`}</div>`, '', 'occ:' + d.id);
}
function saveOccRec(d) { if (!d.created) d.created = Date.now(); change('wish', Object.assign({}, d, { occasion: 1, deleted: true, for: '', photos: [] })); }
function saveOcc() {
  readOcc(); const d = O.d, isNew = O.isNew; if (!d.name) { toast('Give it a name first'); return; }
  d.off = false; saveOccRec(d); O = null;
  if (isNew) { setOcc(d.id); if (!['gifts', 'people'].includes(S.ui.tab)) S.ui.tab = 'gifts'; save(); render(); scrollTo(0, 0); return pickPeople(d.id, true); }
  closeSheet(); render(); toast('Saved');
}
function offOcc(id) {
  const o = occBy(id), n = gifts().filter(g => occOf(g) === id).length;
  saveOccRec(Object.assign({}, id === 'xmas' ? { id: 'occxmas', name: 'Christmas' } : S.wishes[id], { off: true }));
  closeSheet(); render();
  toast(`${o.name} removed.${n ? ' Its gifts are kept.' : ''}`, { label: 'Undo', fn: () => { onOcc(id); render(); } });
}
function onOcc(id) { saveOccRec(Object.assign({}, id === 'xmas' ? { id: 'occxmas', name: 'Christmas' } : S.wishes[id], { off: false })); }

/* ---------- month, day and (if it counts years) year ---------- */
function dayFields(key, v, withYear) {
  v = v || {};
  return `<div class="dayf${withYear ? ' y3' : ''}" data-day="${esc(key)}"><select class="inp" aria-label="Month"><option value="">Month</option>${MONTHS.map((m, i) => `<option value="${i + 1}" ${v.m === i + 1 ? 'selected' : ''}>${m}</option>`).join('')}</select><select class="inp" aria-label="Day"><option value="">Day</option>${Array.from({ length: 31 }, (_, i) => `<option ${v.d === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select>${withYear ? `<input class="inp" inputmode="numeric" maxlength="4" aria-label="Year, if you know it" placeholder="Year" value="${v.y || ''}">` : ''}</div>`;
}
function readDay(f) { const [m, d] = $$('select', f).map(x => Number(x.value)), i = $('input', f), y = i ? Number(i.value) : 0; if (!m && !d) return null; const v = { m, d }; if (y >= 1900 && y <= thisYear()) v.y = y; return v; }

/* ---------- who is on it ---------- */
let OP = null;
function pickPeople(id, fresh) {
  OP = { id, fresh, sel: {}, days: {}, add: [], open: '' };
  people().forEach(p => { OP.sel[p.id] = inOcc(p, id); OP.days[p.id] = dayOf(p, id); }); drawPick();
}
function drawPick() {
  const o = occBy(OP.id), each = o.when === 'each', all = [...people(), ...OP.add], n = all.filter(p => OP.sel[p.id]).length;
  const from = occs().filter(x => x.id !== o.id).map(x => ({ x, L: people().filter(p => inOcc(p, x.id) && !OP.sel[p.id]) })).filter(f => f.L.length);
  const stuck = new Set(); yearGifts(yearFor(o.id), o.id).forEach(g => (g.for || []).forEach(f => stuck.add(f)));
  openSheet(`${shHead(`Who’s on ${esc(o.name)}?`)}<div class="form">
    <p class="muted small pad">Tap the people you buy for. Your other occasions stay as they are.</p>
    ${from.length ? `<div class="chips wrap">${from.map(f => `<button class="chip add" data-act="opfrom" data-id="${esc(f.x.id)}">${esc(f.x.emoji)} Add all ${f.L.length} from ${esc(f.x.name)}</button>`).join('')}</div>` : ''}
    <div class="picks">${all.map(p => { const on = OP.sel[p.id], v = OP.days[p.id], ok = validDay(v); return `<div class="pick ${on ? 'on' : ''}"><div class="pickr"><button class="pickb" data-act="optog" data-id="${esc(p.id)}" aria-pressed="${!!on}"><span class="tick">${on ? '✓' : ''}</span>${avatar(p, 34)}<span class="gmain"><b>${esc(p.name)}</b>${!on && stuck.has(p.id) ? '<span class="muted small">Has a gift here, so still shows</span>' : ''}</span></button>${each && on ? `<button class="btn ghost small" data-act="opday" data-id="${esc(p.id)}" aria-expanded="${OP.open === p.id}">${OP.open === p.id ? 'Done' : ok ? shortDay(isoDay(2024, v.m, v.d)) : '+ Date'}</button>` : ''}</div>${each && on && OP.open === p.id ? dayFields('p:' + p.id, v, counted(o.id)) + (counted(o.id) ? `<p class="muted small pad">The year is optional. It shows ${o.id === 'occbday' ? 'how old they turn' : 'how many years'}.</p>` : '') : ''}</div>`; }).join('')}</div>
    <div class="linkrow oprow"><input id="opName" autocapitalize="words" class="inp" maxlength="30" placeholder="Someone new" aria-label="Someone new" enterkeyhint="done"><button class="btn ghost small" data-act="opnew">Add</button></div>
  </div><div class="sh-foot"><button class="btn primary big" data-act="opsave">${n ? `Save ${n} ${n === 1 ? 'person' : 'people'}` : 'Save'}</button></div>`, '', 'pick:' + OP.id);
}
function opNew() { const i = $('#opName'), name = i.value.trim(); if (!name) { i.focus(); return false; }
  const same = people().concat(OP.add).find(p => p.name.trim().toLowerCase() === name.toLowerCase());
  if (same) { OP.sel[same.id] = true; drawPick(); toast(same.name + ' was already here, so they are ticked'); return true; }
  const p = { id: 'p' + uid(), name, emoji: '', app: false }; OP.add.push(p); OP.sel[p.id] = true; drawPick(); const f = $('#sheetBody .form'); f.scrollTop = f.scrollHeight; return true; }
function savePick() {
  if ($('#opName').value.trim()) opNew();   // a name typed but not added yet still counts
  const o = occBy(OP.id), each = o.when === 'each';
  OP.add.filter(p => OP.sel[p.id]).forEach(p => { if (o.id !== 'xmas') p.occ = { xmas: 0, [o.id]: 1 }; if (each && validDay(OP.days[p.id])) p.days = { [o.id]: OP.days[p.id] }; change('person', p); });
  people().forEach(p => { if (!(p.id in OP.days)) return; let q = p; if (inOcc(p, o.id) !== !!OP.sel[p.id]) q = setIn(q, o.id, OP.sel[p.id]);
    const v = validDay(OP.days[p.id]) ? OP.days[p.id] : null; if (each && OP.sel[p.id] && JSON.stringify(v) !== JSON.stringify(dayOf(p, o.id))) q = Object.assign({}, q, { days: Object.assign({}, q.days, { [o.id]: v }) });
    if (q !== p) change('person', q); });
  const n = occPeople(o.id).length, miss = each ? occPeople(o.id).filter(p => !dayOf(p, o.id)).length : 0;
  OP = null; if (S.ui.person && !occPeople(S.ui.occ, S.ui.year).some(p => p.id === S.ui.person)) S.ui.person = '';
  closeSheet(); render(); toast(miss && miss < n ? `Saved. ${miss} still need${miss === 1 ? 's' : ''} a date` : `${n} ${n === 1 ? 'person' : 'people'} on ${o.name}`);
}

/* ---------- on a person: which occasions, and their dates ---------- */
function personOccs(d) {
  const L = occs(); if (L.length < 2 || isKid()) return '';
  return `<div class="lbl">On which occasions?</div><div class="chips wrap">${L.map(o => `<button class="chip ${inOcc(d, o.id) ? 'on' : ''}" data-act="pocc" data-id="${esc(o.id)}" aria-pressed="${inOcc(d, o.id)}">${esc(o.emoji)} ${esc(o.name)}</button>`).join('')}</div>
    ${L.filter(o => o.when === 'each' && inOcc(d, o.id)).map(o => `<div class="lbl">${esc(o.emoji)} ${o.id === 'occbday' ? 'Birthday' : o.id === 'occanniv' ? 'Anniversary' : 'Date for ' + esc(o.name)}</div>${dayFields('o:' + o.id, (d.days || {})[o.id], counted(o.id))}`).join('')}`;
}
document.addEventListener('input', dayTyped); document.addEventListener('change', dayTyped);
function dayTyped(ev) {
  const f = ev.target.closest && ev.target.closest('.dayf'); if (!f) return; const k = f.dataset.day, v = readDay(f);
  if (k.startsWith('p:') && OP) OP.days[k.slice(2)] = v;
  else if (k.startsWith('o:') && P) P.d.days = Object.assign({}, P.d.days, { [k.slice(2)]: v });
}

/* every tap that belongs to occasions; true = handled */
function occTap(a, id, el) {
  switch (a) {
    case 'occ': setOcc(id); save(); render(); scrollTo(0, 0); return true;
    case 'occgo': setOcc(id); if (!['gifts', 'people'].includes(S.ui.tab)) S.ui.tab = 'gifts'; save(); closeSheet(); render(); scrollTo(0, 0); return true;
    case 'occlist': O = null; occSheet(); return true;
    case 'occnew': { const r = id && occRec(id); if (id === 'xmas' || (r && r.off)) { onOcc(id); setOcc(id); save(); closeSheet(); render(); toast(occBy(id).name + ' is back, with everything on it'); return true; } editOcc(id, true); return true; }
    case 'occedit': if (id === 'xmas') { const more = occs().length > 1; openSheet(`${shHead('🎄 Christmas', 'occlist', 'Back', '‹')}<div class="form"><button class="btn primary big occwho" data-act="occppl" data-id="xmas">👪 Choose who’s on it (${whoCount('xmas')})</button><p class="muted small pad">Christmas keeps its Santa and stocking gifts.</p></div>${more ? '<div class="sh-foot"><button class="btn ghost danger wide" data-act="ooff">Remove this occasion</button></div>' : ''}`, '', 'occ:xmas'); O = { d: { id: 'xmas' } }; return true; } editOcc(id, false); return true;
    case 'owhen': readOcc(); O.d.when = id; drawOcc(); return true;
    case 'oemoji': readOcc(); O.d.emoji = id; drawOcc(); return true;
    case 'ocolor': readOcc(); O.d.color = id; drawOcc(); return true;
    case 'osave': saveOcc(); return true;
    case 'ooff': if (Date.now() - delArm > 3000) { delArm = Date.now(); el.textContent = 'Tap again to remove. Gifts are kept.'; return true; } offOcc(O.d.id); return true;
    case 'occppl': if (O && O.d.name) { readOcc(); if (O.d.name) saveOccRec(O.d); } O = null; pickPeople(id || S.ui.occ); return true;
    case 'optog': OP.sel[id] = !OP.sel[id]; if (!OP.sel[id] && OP.open === id) OP.open = ''; drawPick(); return true;
    case 'opday': OP.open = OP.open === id ? '' : id; drawPick(); return true;
    case 'opfrom': people().forEach(p => { if (inOcc(p, id)) OP.sel[p.id] = true; }); drawPick(); return true;
    case 'opnew': if (opNew()) { const i = $('#opName'); if (i) i.focus({ preventScroll: true }); } return true;
    case 'opsave': savePick(); return true;
    case 'pocc': P.d.name = $('#pName').value; P.d = setIn(P.d, id, !inOcc(P.d, id)); drawPerson(); return true;
    case 'nudgeAdd': { const u = nudge(); if (!u) return true; setOcc(u.o.id); S.ui.year = u.y; save(); render(); editGift(null, { for: u.people.length === 1 || u.o.when === 'each' ? [u.people[0].id] : [], status: 'bought' }); return true; }
    case 'nudgeOff': { const u = nudge(); if (u) { S.ui.nudgeOff = S.ui.nudgeOff || {}; u.people.forEach(p => { S.ui.nudgeOff[u.o.id + p.id + u.y] = 1; }); save(); render(); } return true; }
    case 'emoreppl': readEditor(); E.allPpl = true; drawEditor(); return true;
  }
  return false;
}
