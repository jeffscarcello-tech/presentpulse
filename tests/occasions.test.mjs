// Occasions (t28): an old phone's Christmas list updates safely, then birthdays, own occasions and bringing people over,
// on two phones, against the real Worker code.   node tests/occasions.test.mjs [picture folder]
// LIVE=old app.json (the version before occasions); taken from git when not given.
import { createRequire } from 'module'; import { execSync } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path';
import { start } from './devserver.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL:', m); } };
const out = process.argv[2] || path.join(os.tmpdir(), 'pp-occ'); fs.mkdirSync(out, { recursive: true });
const old = process.env.LIVE || path.join(out, 'old.json'); if (!process.env.LIVE) fs.writeFileSync(old, execSync('git show 4c65ae8:live/app.json', { maxBuffer: 1e8 }));
const NEW = new URL('../claude/app-source/dist/app.json', import.meta.url).pathname;
for (const width of [390, 1280]) {
  const s = await start({ appFile: old }), b = await chromium.launch(), errs = [];
  const mk = async () => { const c = await b.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' }); await c.addInitScript(() => localStorage.setItem('pp.welcome', '1')); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(6000); return p; };
  const J = await mk(), L = await mk(), sync = p => p.evaluate(() => window.__presentpulse.sync()), Y = new Date().getFullYear();
  const shot = (p, n) => p.waitForTimeout(250).then(() => p.screenshot({ path: path.join(out, `${n}-${width}.png`) }));
  const tap = (p, a, id) => p.click(`[data-act="${a}"]${id != null ? `[data-id="${id}"]` : ''}`), chips = p => p.$$eval('#gtop [data-act=fperson]', e => e.map(x => x.textContent.trim().replace(/^.\s/, '')));
  const md = n => { const d = new Date(); d.setDate(d.getDate() + n); return [String(d.getMonth() + 1), String(d.getDate()), d.getFullYear()]; };

  // --- the version before, with a real-looking Christmas list
  await J.goto(s.base); await J.fill('#wName', 'Jeff'); await J.click('text=Start our gift list'); await J.waitForSelector('#nav:not([hidden])');
  await J.evaluate(y => { const A = window.__presentpulse; [['pe', 'Emma'], ['pg', 'Grandma'], ['pb', 'Ben']].forEach(([id, name]) => A.change('person', { id, name, emoji: '', app: false }));
    A.change('gift', { id: 'gs', name: 'Lego castle', for: ['pe'], cost: 80, type: 'santa', status: 'bought', year: y - 1, photos: [], receipt: [], later: false });
    A.change('gift', { id: 'gx', name: 'Book', for: ['pg'], cost: 20, type: 'xmas', status: 'wrapped', year: y - 1, photos: [], receipt: [], later: false });
    A.S.ui.year = y - 1; A.render(); }, Y); await sync(J);
  const code = await J.evaluate(async () => (await (await fetch('/api/family/invite', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-PP-Key': window.__presentpulse.S.key }, body: '{}' })).json()).code);
  await L.goto(s.base + '/j/' + code); await L.waitForSelector('#jName'); await L.fill('#jName', 'Leslie'); await L.click('#joinBox >> text=Join'); await L.waitForSelector('#nav:not([hidden])'); await sync(L); await sync(J);
  const before = await J.evaluate(y => JSON.stringify([window.__presentpulse.S.gifts, window.__presentpulse.totals(y)]), Y - 1);

  // --- Jeff updates, Leslie is still on the old version
  await s.install(NEW); await J.reload(); await J.waitForSelector('#nav:not([hidden])');
  ok(before === await J.evaluate(y => JSON.stringify([window.__presentpulse.S.gifts, window.__presentpulse.totals(y)]), Y - 1), 'Christmas gifts and totals are the same after the update');
  ok((await J.textContent('#yearbtn')).includes(String(Y - 1)) && await J.isVisible('.gift:has-text("Lego castle")'), 'still on the same Christmas, gifts showing');
  ok((await chips(J)).length === 6, 'everyone is still on Christmas: ' + await chips(J));
  await shot(J, '01-christmas');
  await J.click('text=+ Birthdays & more'); await shot(J, '02-occasions');
  await tap(J, 'occnew', 'occbday'); ok(await J.inputValue('#oName') === 'Birthdays', 'Birthdays is filled in'); await shot(J, '03-birthdays'); await tap(J, 'osave');
  ok(await J.$$eval('.pick.on', e => e.length) === 0, 'nobody is moved to Birthdays by itself'); await shot(J, '04-pick-empty');
  await tap(J, 'optog', 'pe'); await tap(J, 'optog', 'pg'); await tap(J, 'opday', 'pe');
  const [m, d] = md(9); await J.selectOption('.dayf [aria-label=Month]', m); await J.selectOption('.dayf [aria-label=Day]', d); await J.fill('.dayf input', String(md(9)[2] - 9));
  await tap(J, 'opday', 'pg'); const g2 = md(60); await J.selectOption('.dayf [aria-label=Month]', g2[0]); await J.selectOption('.dayf [aria-label=Day]', g2[1]);
  await J.fill('#opName', 'Coach Kim'); await tap(J, 'opnew'); await shot(J, '05-pick');
  await tap(J, 'opsave');
  ok((await chips(J)).join() === 'Everyone,Coach Kim,Emma,Grandma' || (await chips(J)).length === 4, 'Birthdays has its own three people: ' + await chips(J));
  ok(await J.textContent('#yearbtn') === Y + ' ▾', 'birthdays open on this year');
  ok(/In 9 sleeps: Emma/.test(await J.textContent('#xmas')), 'countdown to the next birthday: ' + await J.textContent('#xmas'));
  ok(await J.isVisible('.banner.occb:has-text("Emma’s birthday is in 9 sleeps")'), 'told there is no gift yet'); await shot(J, '06-birthday-gifts');
  await tap(J, 'occ', 'xmas'); ok((await chips(J)).length === 6 && !(await chips(J)).some(c => /Coach/.test(c)), 'Christmas people did not change, Coach Kim is not on it');
  ok((await J.textContent('#yearbtn')).includes(String(Y - 1)), 'Christmas went back to its own year');

  // gift from the reminder, secret kept
  await tap(J, 'nudgeAdd'); await J.fill('#eName', 'Roller skates'); await J.fill('#eCost', '90'); ok(await J.inputValue('#eOcc') === 'occbday' && !(await J.$('[data-act=etype]')), 'the gift form is on Birthdays, without Santa and stocking');
  await shot(J, '07-gift'); await tap(J, 'esave');
  ok(await J.isVisible('.gift:has-text("Roller skates")') && !(await J.isVisible('.gift:has-text("Lego castle")')) && !(await J.$('.banner.occb')), 'birthday list shows only birthday gifts, reminder gone');
  ok(await J.evaluate(() => { const A = window.__presentpulse, t = A.totals(A.S.ui.year); return t.spent === 90 && t.n === 1; }), 'birthday totals are separate');
  // someone not on Birthdays yet, picked in the gift form, is added
  const les = await J.evaluate(() => Object.values(window.__presentpulse.S.people).find(p => p.name === 'Leslie').id);
  await J.click('#fab'); await J.click('#eFor .chip.on').catch(() => {}); await tap(J, 'emoreppl'); await J.fill('#eName', 'Necklace'); await J.click(`#eFor [data-id="${les}"]`);
  ok(await J.isVisible('text=Leslie will be added to Birthdays too') && await J.isVisible('text=Keep it secret from Leslie'), 'says Leslie joins Birthdays, secret offered'); await J.fill('#eDecoy', 'A potato'); await tap(J, 'esave');
  ok((await chips(J)).includes('Leslie') || (await chips(J)).some(c => /Leslie/.test(c)), 'Leslie is on Birthdays now');

  // old phone keeps working and shows nothing odd
  await sync(J); await sync(L); await L.click('[data-tab=wishes]'); ok(await L.$$eval('.gift.wish', e => e.length) === 0, 'the version before shows no odd wishes'); await L.click('[data-tab=people]'); ok(!(await L.innerText('#app')).includes('Necklace'), 'secret stays secret on the version before');
  await L.evaluate(() => { const A = window.__presentpulse; A.change('person', Object.assign({}, A.S.people.pe, { emoji: '🦊' })); }); await sync(L);   // an edit there must not lose the birthday
  await L.reload(); await L.waitForSelector('#nav:not([hidden])'); await sync(L); await sync(J);
  ok(await J.evaluate(() => { const p = window.__presentpulse.S.people.pe; return p.emoji === '🦊' && p.occ.occbday === 1 && p.days.occbday.m > 0; }), 'editing a person on the old version keeps their birthday');
  await tap(L, 'tab').catch(() => {}); await L.click('[data-tab=gifts]'); ok(await L.isVisible('.occ:has-text("Birthdays")'), 'Leslie gets Birthdays after updating');
  await tap(L, 'occ', 'occbday'); ok(await L.isVisible('.gift:has-text("A potato")') && !(await L.innerText('#app')).includes('Necklace'), 'the fake shows on Leslie’s birthday list, not the real one');
  await tap(L, 'occ', 'xmas'); ok(!(await L.innerText('#app')).includes('A potato'), 'the fake is not on the Christmas list');

  // People: dates, next first
  await J.click('[data-tab=people]'); const who = await J.$$eval('.person .gname', e => e.map(x => x.textContent.trim())); ok(who[0] === 'Emma', 'next birthday first: ' + who); ok(/turns 9/.test(await J.textContent('.person:has-text("Emma")')), 'says turns 9'); await shot(J, '08-birthday-people');
  // the person form
  await J.click('.person:has-text("Grandma") [data-act=editperson]'); ok(await J.$$eval('[data-act=pocc].on', e => e.length) === 2, 'the person form shows both occasions'); await shot(J, '09-person'); await tap(J, 'close');
  // own occasion, everyone from Birthdays in one tap, no date
  await tap(J, 'occlist'); await tap(J, 'occnew', ''); await J.fill('#oName', 'Hockey wind-up'); await tap(J, 'owhen', 'one'); await tap(J, 'oemoji', '🏒'); await tap(J, 'ocolor', 'blue'); await shot(J, '10-own'); await tap(J, 'osave');
  ok(await J.isVisible('text=Add all 4 from Birthdays'), 'offers everyone from Birthdays'); await tap(J, 'opfrom', 'occbday'); await tap(J, 'optog', 'pg'); await tap(J, 'opsave');
  ok(await J.$$eval('.person', e => e.length) === 3, 'three picked for the new occasion'); await shot(J, '11-own-people');
  await J.click('[data-tab=gifts]'); await shot(J, '12-own-empty');
  // graduation and the rest
  for (const id of ['occgrad', 'occeaster', 'occanniv']) { await tap(J, 'occlist'); await tap(J, 'occnew', id); await tap(J, 'osave'); await J.click('.pick:has-text("Ben") [data-act=optog]'); await tap(J, 'opsave'); }
  ok(await J.$$eval('.occ', e => e.length) === 6, 'six occasions'); ok(await J.evaluate(() => { const b = document.querySelector('#occs').getBoundingClientRect(), t = document.querySelector('.occ.on').getBoundingClientRect(); return t.left >= b.left - 1 && t.right <= b.right + 1 && document.documentElement.scrollWidth <= innerWidth; }), 'the picked tab is in view and the page does not slide'); await shot(J, '13-six');
  const x0 = await J.evaluate(() => { const b = document.querySelector('#occs'); b.scrollLeft = 40; const v = b.scrollLeft; window.__presentpulse.render(); return [v, document.querySelector('#occs').scrollLeft]; }); ok(x0[0] === x0[1], 'a sync does not move the row of tabs: ' + x0);
  // remove and bring back
  await tap(J, 'occ', 'occbday'); await tap(J, 'occlist'); await tap(J, 'occedit', 'occbday'); await tap(J, 'ooff'); await tap(J, 'ooff'); ok(!(await J.$('.occ[data-id=occbday]')), 'Birthdays removed'); ok(await J.evaluate(() => window.__presentpulse.S.ui.occ === 'xmas'), 'back on Christmas');
  await tap(J, 'occlist'); await tap(J, 'occnew', 'occbday'); ok(await J.isVisible('.gift:has-text("Roller skates")'), 'bringing it back brings its gifts back');
  // off one list only
  await tap(J, 'occ', 'xmas'); await J.click('[data-tab=people]'); await tap(J, 'occppl'); await tap(J, 'optog', 'pb'); await tap(J, 'opsave'); ok(!(await J.isVisible('.person:has-text("Ben")')) && await J.evaluate(() => window.__presentpulse.S.people.pb.occ.occgrad === 1 && !window.__presentpulse.S.people.pb.deleted), 'Ben is off Christmas but still on Graduation');
  // search reaches other occasions; Later shows days
  await J.click('[data-tab=gifts]'); await J.click('#qbtn'); await J.fill('#sq', 'skates'); ok(await J.isVisible('#sres >> text=On your other occasions') && await J.isVisible('#sres .occt:has-text("Birthdays")'), 'search finds gifts from other occasions'); await shot(J, '14-search'); await tap(J, 'qdone'); await tap(J, 'qclear');
  await J.click('[data-tab=later]'); ok(await J.isVisible('.gift:has-text("Emma") >> text=sleeps'), 'Coming up shows the birthday'); await shot(J, '15-later');
  // move a Christmas gift over
  await J.click('[data-tab=gifts]'); await J.click('.gift:has-text("Lego castle")'); await J.selectOption('#eOcc', 'occbday'); await tap(J, 'esave'); ok(await J.evaluate(() => window.__presentpulse.S.ui.occ === 'occbday' && window.__presentpulse.S.gifts.gs.type === 'occbday'), 'a gift can move to another occasion');
  await J.evaluate(() => { window.__presentpulse.S.ui.year = new Date().getFullYear(); window.__presentpulse.S.prefs.theme = 'dark'; window.__presentpulse.render(); }); await shot(J, '16-dark');
  await sync(J); ok(await J.evaluate(() => Object.keys(window.__presentpulse.S.queue).length === 0), 'everything reached the server');
  const dates = await J.evaluate(() => { const A = window.__presentpulse; return [A.easterOf(2027), A.easterOf(2028), A.RULES.occmum(2027), A.RULES.occdad(2027), A.hanukkahOf(2026), A.hanukkahOf(2027)]; });
  ok(dates.join() === '2027-03-28,2028-04-16,2027-05-09,2027-06-20,2026-12-04,2027-12-24', 'moving dates: ' + dates);
  // --- t29: the Easter Bunny and a kid login
  await J.evaluate(() => { const A = window.__presentpulse; A.S.prefs.theme = 'light'; A.render(); }); await tap(J, 'occlist');
  if (await J.isVisible('[data-act=occnew][data-id=occeaster]')) { await tap(J, 'occnew', 'occeaster'); await tap(J, 'osave'); await tap(J, 'optog', 'pe'); await tap(J, 'opsave'); } else await tap(J, 'occgo', 'occeaster');
  await J.click('#fab'); await J.fill('#eName', 'Chocolate eggs'); ok(await J.isVisible('.lbl:has-text("Kind of gift")'), 'Easter asks the kind of gift'); await tap(J, 'enokid', '1');
  ok(await J.inputValue('#eName') === 'Chocolate eggs' && await J.isVisible('text=Kid logins never see this gift'), 'Easter Bunny picked, name kept'); await shot(J, '17-bunny'); await tap(J, 'esave');
  ok(/🐰/.test(await J.textContent('.gift:has-text("Chocolate eggs") .gname')), 'the bunny shows on the list'); await shot(J, '18-bunny-list');
  await J.click('#fab'); await J.fill('#eName', 'Skipping rope'); await tap(J, 'esave'); await sync(J);
  const kc = await J.evaluate(async () => (await (await fetch('/api/family/invite', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-PP-Key': window.__presentpulse.S.key }, body: '{"kid":true}' })).json()).code);
  const K = await mk(); await K.goto(s.base + '/j/' + kc); await K.waitForSelector('#jName'); await K.fill('#jName', 'Sophie'); await K.click('#joinBox >> text=Join'); await K.waitForSelector('#nav:not([hidden])'); await sync(K);
  const kidHas = () => K.evaluate(() => JSON.stringify(window.__presentpulse.S));
  ok(!/Chocolate eggs|noKid|"santa"/.test(await kidHas()) && /Skipping rope/.test(await kidHas()), 'the kid phone holds the plain Easter gift and nothing of the Bunny one');
  await tap(K, 'occ', 'occeaster'); ok(!/Chocolate|Bunny|🐰/.test(await K.innerText('#app')) && await K.isVisible('.gift:has-text("Skipping rope")'), 'nothing about the Bunny on the kid screen'); await shot(K, '19-kid');
  await K.click('#fab'); ok(!await K.isVisible('[data-act=enokid]') && !/Bunny|Santa/.test(await K.innerText('#sheetBody')), 'a kid is not shown the choice'); await tap(K, 'close');
  await sync(J); await J.click('.gift:has-text("Chocolate eggs")'); await J.selectOption('#eOcc', 'xmas'); ok(await J.isVisible('.seg.type .on:has-text("Santa")'), 'moved to Christmas it becomes a Santa gift');
  await J.selectOption('#eOcc', 'occbday'); ok(await J.isVisible('[data-act=enokid].on:has-text("Hide from kids")'), 'on birthdays it stays hidden'); await shot(J, '20-hide-birthday'); await tap(J, 'esave'); await sync(J); await sync(K);
  ok(!/Chocolate eggs/.test(await kidHas()), 'still hidden after moving');
  await J.click('.gift:has-text("Chocolate eggs")'); await tap(J, 'enokid', ''); await tap(J, 'esave'); await sync(J); await sync(K); ok(/Chocolate eggs/.test(await kidHas()), 'un-hiding shows it');
  await J.click('.gift:has-text("Chocolate eggs")'); await tap(J, 'enokid', '1'); await tap(J, 'esave'); await sync(J); await sync(K); ok(!/Chocolate eggs/.test(await kidHas()), 'hiding it again takes it off the kid phone');
  ok(!errs.length, 'no errors: ' + errs.join(' | ')); await b.close(); await s.close();
}
console.log(`occasions tests: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
