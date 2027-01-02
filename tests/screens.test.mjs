// Every screen and pop-up, with awkward data (long names, big numbers, empty lists), at 320 to 1280 px, upright and
// sideways, light and dark, with and without a notch. Uses layout-check.mjs (layout-checker skill).
//   node tests/screens.test.mjs [group 1-7] [picture folder]     no group = all, side by side
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { fileURLToPath } from 'url';
import { start } from './devserver.mjs'; import { tour } from './layout-check.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const GROUPS = 7, group = Number(process.argv[2]) || 0, out = process.argv[3] || '/tmp/pp-shots';
if (!group) {
  const codes = await Promise.all(Array.from({ length: GROUPS }, (_, i) => new Promise(ok => { const p = spawn(process.execPath, [fileURLToPath(import.meta.url), String(i + 1), out]); let t = ''; p.stdout.on('data', d => t += d); p.stderr.on('data', d => t += d); p.on('close', c => { console.log('--- group ' + (i + 1) + '\n' + t.trim()); ok(c); }); })));
  const bad = codes.filter(Boolean).length; console.log(bad ? 'screens test: ' + bad + ' of ' + GROUPS + ' groups FAILED' : 'screens test: all groups passed'); process.exit(bad ? 1 : 0);
}
const s = await start(), browser = await chromium.launch();
const A = (p, f, a) => p.evaluate(f, a);
const seed = () => { const A = window.__presentpulse, y = new Date().getFullYear(), now = Date.now(), day = n => new Date(now + n * 864e5).toISOString().slice(0, 10);
  A.S.prefs.theme = 'light'; const me = A.S.members[0].person;
  [['Leslie', 1], ['Maximiliana-Alexandrina-Rosewo'], ['Grandma Margaret'], ['Benjamin', 0, 1], ['Uncle Christopher'], ['Jo']].forEach(([name, app, kid], i) => A.change('person', { id: 'px' + i, name, emoji: i === 1 ? '🎅' : '', app: !!app, kid: !!kid }));
  const g = o => A.change('gift', Object.assign({ for: ['px2'], status: 'list', type: 'xmas', year: y, photos: [], later: false, by: A.S.me, created: now }, o));
  g({ id: 'g0', name: 'North Face Jacket with a really long name that goes on and on and does not stop', for: ['px1'], cost: 1234.5, status: 'bought', store: 'Sport Chek West Edmonton Mall', returnBy: day(5), link: 'https://example.com/a', remDate: day(40), remTitle: 'Warranty ends', note: 'Size large, blue' });
  g({ id: 'g1', name: 'Supercalifragilisticexpialidocious', cost: 12999.99, status: 'wrapped', type: 'santa' });
  g({ id: 'g2', name: 'Family trip', for: ['px0', 'px1', 'px2', 'px3', 'px4'], cost: 4321.55, status: 'bought' });
  g({ id: 'g3', name: 'Ring', for: ['px0'], cost: 900, secretFor: 'px0', secretMode: 'decoy', decoy: 'Last year’s calendar', status: 'bought' });
  g({ id: 'g4', name: 'Socks', for: ['px4'], cost: 5, status: 'bought', returnBy: day(9), returned: false });
  g({ id: 'g5', name: 'A lump of coal', for: [me], fake: true, by: 'someone' }); g({ id: 'g6', name: 'Mug', for: ['px5'], cost: 12, status: 'bought', returned: true });
  g({ id: 'gl', name: 'Telescope with a long name for next year or the one after', for: ['px3'], cost: 1300, later: true });
  g({ id: 'go', name: 'Old idea nobody ever got around to buying', for: ['px3'], cost: 2000.25, year: y - 1 });
  const w = o => A.change('wish', Object.assign({ photos: [], by: A.S.me }, o));
  w({ id: 'w1', name: 'Bluetooth speaker with a long product name that keeps going', for: 'px1', cost: 1259.99, link: 'https://example.com/x', store: 'Best Buy Polo Park', note: 'The blue one please, not the green one, thank you' });
  w({ id: 'w2', name: 'Skates', for: me, cost: 80 }); w({ id: 'w3', name: 'Book', for: 'px2', cost: 20, claimedBy: A.S.me }); A.render(); };
// occasions (t28): birthdays with dates, a long name of your own, and enough of them to fill the row of tabs
const seedOcc = () => { const A = window.__presentpulse, t = Date.now(), at = n => { const d = new Date(t + n * 864e5); return { m: d.getMonth() + 1, d: d.getDate(), y: 1950 }; };
  [['occbday', 'Birthdays', '🎂', 'purple', 'each'], ['occown', 'Grandparents’ anniversar', '💞', 'gold', 'one'], ['occgrad', 'Graduation', '🎓', 'blue', 'none'], ['occeaster', 'Easter', '🐣', 'teal', 'one']].forEach(([id, name, emoji, color, when], i) => A.change('wish', { id, name, emoji, color, when, occasion: 1, deleted: true, created: t + i, photos: [] }));
  ['px1', 'px2', 'px3'].forEach((id, i) => A.change('person', Object.assign({}, A.S.people[id], { occ: { occbday: 1, occown: 1 }, days: { occbday: i === 2 ? null : at(4) } })));
  A.change('gift', { id: 'gb', name: 'Birthday gift with quite a long name for this small card', for: ['px3'], cost: 1234.5, status: 'bought', type: 'occbday', year: new Date().getFullYear(), photos: [], later: false }); A.change('gift', { id: 'ge', name: 'Chocolate eggs', for: ['px3'], cost: 9, status: 'bought', type: 'occeaster', noKid: 1, year: new Date().getFullYear(), photos: [], later: false }); A.change('gift', { id: 'gbl', name: 'Roller skates', for: ['px3'], cost: 99, status: 'list', type: 'occown', year: 2027, photos: [], later: true }); A.S.ui.occ = 'occbday'; A.S.ui.occAt = new Date().getFullYear(); A.render(); };
const signedIn = data => async () => {
  const c = await browser.newContext({ viewport: { width: 393, height: 852 } }), p = await c.newPage(); await p.addInitScript(() => localStorage.setItem('pp.welcome', '1'));
  await p.goto(s.base + '/'); await p.fill('#wName', data ? 'Jeff' : 'Bartholomew-Christopherson-Lee'); await p.click('text=Start our gift list'); await p.waitForSelector('#nav:not([hidden])');
  if (data) { await A(p, seed); if (data === 'occ') await A(p, seedOcc); await A(p, () => window.__presentpulse.sync()); } await p.waitForTimeout(3200); return p; };
const shut = async p => { await A(p, () => { const w = document.querySelector('#wl.on [data-act=wlhere]'); if (w) w.click(); const g = document.querySelector('#wl.on [data-act=wlgo]'); if (g) g.click(); window.__presentpulse.closeSheet(); document.querySelector('#toast').classList.remove('on'); const S = window.__presentpulse.S; S.ui.person = ''; S.ui.q = ''; S.ui.status = 'all'; S.ui.reorder = false; }); };
const act = (p, sel) => A(p, sel => { const e = document.querySelector(sel); if (!e) throw new Error('no ' + sel); e.click(); }, sel);
const tab = t => async p => { await shut(p); await act(p, `#nav [data-tab=${t}]`); };
const then = (t, ...sels) => async p => { await tab(t)(p); for (const x of sels) { await act(p, x); await p.waitForTimeout(120); } };
const gift = (id, ...sels) => async p => { await tab('gifts')(p); await A(p, id => window.__presentpulse.editGift(id), id); for (const x of sels) { await act(p, x); await p.waitForTimeout(80); } };
const toast = (msg, btn) => async p => { await tab('gifts')(p); await A(p, ([m, b]) => { const t = document.querySelector('#toast'); t.textContent = m; if (b) { const x = document.createElement('button'); x.className = 'tbtn'; x.textContent = b; t.append(' ', x); } t.classList.add('on'); }, [msg, btn]); };
const S = (name, go) => ({ name, go });
const sets = {
  1: [true, [S('Gifts', tab('gifts')), S('Gifts one person', then('gifts', '[data-act=fperson][data-id=px0]')), S('Gifts search on', async p => { await tab('gifts')(p); await A(p, () => { window.__presentpulse.S.ui.q = 'a very long search for a gift'; window.__presentpulse.render(); }); }),
    S('Wishes', tab('wishes')), S('People', tab('people')), S('People reorder', then('people', '[data-act=reorder]')), S('Later', tab('later')), S('Settings', tab('settings'))]],
  2: [true, [S('Add gift', then('gifts', '#fab')), S('Add gift more', then('gifts', '#fab', '[data-act=emore]')), S('Edit gift', gift('g0')), S('Edit secret gift', gift('g3')), S('Edit shared gift', gift('g2')), S('Edit later idea', gift('gl')), S('Add later idea', then('later', '#fab')), S('Top secret', gift('g5'))]],
  3: [true, [S('Search', then('gifts', '#qbtn')), S('Search results', async p => { await then('gifts', '#qbtn')(p); await p.fill('#sq', 'a'); }), S('Years', then('gifts', '#yearbtn')), S('Returns', then('gifts', '[data-act=returns]')), S('Bring forward', then('gifts', '[data-act=carry]')),
    S('Add wish', then('wishes', '#fab')), S('Edit wish', then('wishes', '[data-act=wopen][data-id=w1]')), S('Edit picked wish', then('wishes', '[data-act=wopen][data-id=w3]'))]],
  4: [true, [S('Add person', then('people', '[data-act=newperson]')), S('Edit person', then('people', '[data-act=editperson][data-id=px1]')), S('Look person', then('people', '[data-act=editperson][data-id=px2]', '[data-act=lkopen]')), S('Look dog', then('people', '[data-act=editperson][data-id=px2]', '[data-act=lkopen]', '[data-act=lkset][data-id=dog]')),
    S('Invite', then('settings', '[data-act=invite]')), S('Invite code', then('settings', '[data-act=invite]', '[data-act=invitePerson][data-id=px1]')), S('Other device', then('settings', '[data-act=device]')), S('Rename list', then('settings', '[data-act=renamefam]'))]],
  6: ['occ', [S('Birthday gifts', tab('gifts')), S('Birthday people', tab('people')), S('Occasions later', tab('later')), S('Occasions settings', tab('settings')), S('Occasions', then('gifts', '[data-act=occlist]')), S('New occasion', then('gifts', '[data-act=occlist]', '[data-act=occnew][data-id=""]')), S('Own occasion same day', then('gifts', '[data-act=occlist]', '[data-act=occedit][data-id=occown]')), S('Change Easter', then('gifts', '[data-act=occlist]', '[data-act=occedit][data-id=occeaster]'))]],
  7: ['occ', [S('Change Christmas', then('gifts', '[data-act=occlist]', '[data-act=occedit][data-id=xmas]')), S('Who is on it', then('people', '[data-act=occppl]')), S('Who is on it, a date open', then('people', '[data-act=occppl]', '[data-act=opday][data-id=px1]')), S('Birthday gift form', gift('gb')), S('Easter Bunny gift form', gift('ge')), S('Birthday gift form, everyone', gift('gb', '[data-act=emoreppl]')), S('Person with occasions', then('people', '[data-act=editperson][data-id=px1]')), S('Search other occasions', async p => { await then('gifts', '#qbtn')(p); await p.fill('#sq', 'a'); }),
    S('Nobody yet', async p => { await tab('gifts')(p); await A(p, () => { document.querySelector('[data-act=occ][data-id=occgrad]').click(); }); })]],
  5: [false, [S('Empty gifts', tab('gifts')), S('Empty wishes', tab('wishes')), S('Empty people', tab('people')), S('Empty later', tab('later')), S('Settings long name', tab('settings')), S('Toast long', toast('Marked returned. It no longer counts in totals.', 'Undo')), S('Toast short', toast('This phone was signed out of the family list')),
    S('Update bar', async p => { await tab('gifts')(p); await A(p, () => { const b = document.querySelector('#updbar'); b.innerHTML = 'A new version is ready (pp-dec25-t25) <button class="btn small primary" id="updNow">Update now</button>'; b.hidden = false; }); }),
    S('Welcome card', async p => { await tab('settings')(p); await A(p, () => { document.querySelector('#updbar').hidden = true; }); await act(p, '[data-act=welcome]'); }), S('Get started card', then('settings', '[data-act=welcome]', '[data-act=wlhere]')),
    S('Signed out', async p => { await tab('settings')(p); await A(p, () => { window.__k = window.__presentpulse.S.key; window.__presentpulse.S.key = ''; window.__presentpulse.render(); }); })]]
};
const [data, screens] = sets[group];
const r = await tour({ browser, open: signedIn(data), screens, dialog: '#sheet,#wl', out: out + '/' + group,
  setTheme: (p, t) => A(p, t => { window.__presentpulse.S.prefs.theme = t; document.documentElement.dataset.theme = t; }, t), rowsIgnore: '.linkrow,.pickr',   // a wide link box with a small Fill in button, and a name with a small date button, on purpose
  allow: [/a very long search|"🔍 a very/,   // your own search words end in dots, and the ✕ sits inside that box
    /in the box .*input#(wStore|eName)/,   // a long store or gift name you typed; the box scrolls
    /^covered: .* by ("Marked returned|"This phone was signed|"Undo)/] });
// a message lets taps through to what is under it (only its Undo button takes them), and goes away when a form opens
let extra = 0; if (group === 5) { const p = await signedIn(true)(); await toast('Gift saved', 'Undo')(p); await p.waitForTimeout(300);
  const t = await A(p, () => { const m = document.querySelector('#toast'), at = e => { const b = e.getBoundingClientRect(); return document.elementFromPoint(b.left + 6, b.top + b.height / 2); }; return [!m.contains(at(m)), at(m.querySelector('.tbtn')) === m.querySelector('.tbtn')]; });
  await act(p, '#fab'); const gone = await A(p, () => !document.querySelector('#toast').classList.contains('on'));
  [[t[0], 'taps go through a message'], [t[1], 'Undo can be tapped'], [gone, 'opening a form hides the message']].forEach(([ok, n]) => { if (!ok) { extra++; console.log('FAIL ' + n); } }); }
await browser.close(); await s.close(); process.exit(extra || r.list.length || r.errors.length ? 1 : 0);
