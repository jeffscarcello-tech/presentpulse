// Browser test: two phones (Jeff and Leslie), each its own browser storage, against the real Worker code.
// node tests/browser.test.mjs [width]   (runs 390 and 1280 by default)
import { createRequire } from 'module';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { start } from './devserver.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const shots = path.join(here, 'shots'); fs.mkdirSync(shots, { recursive: true });
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL:', m); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const realFetch = globalThis.fetch;
const IMG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
globalThis.fetch = async (u, o) => {   // pretend store websites (the Worker fetches these when a link is pasted)
  const url = new URL(typeof u === 'string' ? u : u.url);
  if (url.hostname === 'www.toyshop.ca' && url.pathname.startsWith('/img')) return new Response(IMG, { headers: { 'content-type': 'image/png' } });
  if (url.hostname === 'www.toyshop.ca') return new Response(`<title>x</title><meta property="og:site_name" content="Toy Shop"><meta property="og:image" content="/img/lego.png"><script type="application/ld+json">{"@type":"Product","name":"Knight Fortress &amp; Dragons","offers":{"price":"129.99","priceCurrency":"CAD"}}</script>`, { headers: { 'content-type': 'text/html' } });
  if (url.hostname === 'shop.meta.com') return new Response(`<meta name="twitter:title" content="Cozy Slippers"><meta property="product:price:amount" content="49.50">`, { headers: { 'content-type': 'text/html' } });
  return realFetch(u, o);
};
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP4z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==', 'base64');

async function run(width) {
  console.log(`--- ${width}px`);
  const s = await start();
  const browser = await chromium.launch();
  const mk = async (card) => {
    const ctx = await browser.newContext({ viewport: { width, height: width < 600 ? 844 : 900 }, serviceWorkers: 'allow' });
    if (!card) await ctx.addInitScript(() => localStorage.setItem('pp.welcome', '1'));   // no welcome card (see welcome.test.mjs)
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    return { ctx, page, errs };
  };
  const jeff = await mk(true), les = await mk();
  const J = jeff.page, L = les.page;
  const syncNow = p => p.evaluate(() => window.__presentpulse.sync());
  const giftNames = p => p.$$eval('.list .gift .gname', els => els.map(e => e.textContent.trim()));

  // Jeff starts a list
  await J.goto(s.base + '/');
  await J.click('[data-act=wlhere]'); await J.click('[data-act=wlgo]');   // first time: through the welcome card
  ok(await J.isVisible('text=Start our gift list'), 'welcome screen');
  await J.fill('#wName', 'Jeff'); await J.click('text=Start our gift list');
  await J.waitForSelector('#nav:not([hidden])');
  ok((await J.textContent('#ver').catch(() => null)) === null, 'on gifts tab');
  ok(await J.isVisible('text=Invite your partner'), 'invite banner');
  await J.click('.empty.tapadd[data-act=addgift]');
  await J.waitForSelector('#eName').then(() => ok(true, 'tapping the big present opens Add a gift'), () => ok(false, 'tapping the big present opens Add a gift'));
  await J.click('[data-act=close]');
  const hdr = await J.evaluate(() => { const h = document.querySelector('#top'), b = h.getBoundingClientRect(), m = document.querySelector('#app').getBoundingClientRect(); return { pos: getComputedStyle(h).position, hb: b.bottom, mt: m.top }; });
  ok(hdr.pos === 'fixed', 'top bar is fixed, not sticky (sharp on iPhone)');
  ok(await J.evaluate(() => [...document.querySelectorAll('#top *')].every(e => getComputedStyle(e).animationName === 'none')), 'nothing moves inside the top bar');
  ok(await J.evaluate(() => [...document.styleSheets].every(ss => [...ss.cssRules].every(r => !/position:\s*sticky/.test(r.cssText)))), 'no sticky positioning anywhere');
  ok(hdr.mt >= hdr.hb - 1, 'content starts below the top bar: ' + JSON.stringify(hdr));
  ok(await J.evaluate(() => { const h = document.querySelector('#top'), cs = getComputedStyle(h);
    return cs.backgroundImage === 'none' && cs.boxShadow === 'none' && getComputedStyle(h, '::after').content === 'none' && !h.querySelector('.flakes'); }), 'top bar is one solid colour, nothing see-through');
  // invite Leslie
  await J.click('.banner [data-act=invite]');
  await J.fill('#iName', 'Leslie'); await J.click('text=Make an invite');
  await J.waitForSelector('.bigcode');
  const code = (await J.textContent('.bigcode')).trim();
  ok(/^[A-Z2-9]{6}$/.test(code), 'invite code shown');
  ok(await J.isVisible('.qr svg'), 'QR shown');
  const link = await J.getAttribute('[data-act=copy]', 'data-id');
  ok(link.includes('/j/' + code + '?p='), 'invite link has code and person');
  await J.screenshot({ path: path.join(shots, `invite-${width}.png`) });
  await J.click('[data-act=close]');

  // Leslie opens the link
  await L.goto(link);
  await L.waitForSelector('#jName');
  ok((await L.inputValue('#jName')) === 'Leslie', 'name filled from link');
  await L.click('#joinBox >> text=Join');
  await L.waitForSelector('#nav:not([hidden])');
  ok(!(await L.isVisible('text=Invite your partner')), 'no invite banner once partner joined');

  // Jeff adds gifts quickly
  await syncNow(J);
  await J.click('#fab');
  await J.fill('#eName', 'Slippers');
  await J.click('#eFor >> text=Leslie');
  await J.fill('#eCost', '60');
  ok(await J.isVisible('text=Keep it secret from Leslie'), 'secret box appears for Leslie');
  await J.fill('#eDecoy', 'Coal');
  await J.setInputFiles('#ePhotos input[type=file]', { name: 'a.png', mimeType: 'image/png', buffer: PNG });
  await J.waitForSelector('#ePhotos .ph img');
  await J.screenshot({ path: path.join(shots, `editor-${width}.png`) });
  await J.click('text=Save + add another');
  await J.waitForSelector('#eName');
  ok((await J.inputValue('#eName')) === '', 'form cleared for next gift');
  await J.fill('#eName', 'Lego castle');
  await J.click('#eFor >> text=Leslie');   // unselect Leslie (kept from last gift)
  await J.click('[data-act=eaddperson]');
  await J.fill('#pName', 'Emma'); await J.click('text=Save');
  await J.waitForSelector('#eName');
  ok(await J.isVisible('#eFor .chip.on >> text=Emma'), 'new person selected in editor');
  await J.fill('#eCost', '80');
  await J.click('[data-act=etype][data-id=santa]');
  await J.click('[data-act=estatus][data-id=list]');   // new gifts start as Bought; this one is still to buy
  await J.click('[data-act=esave]');
  // a shared gift for Emma + Leslie, not secret
  await J.click('#fab'); await J.fill('#eName', 'Board game');
  ok(await J.isVisible('#eFor .chip.on >> text=Emma'), 'last person pre-selected');
  for (const n of ['Emma', 'Leslie']) if (!(await J.isVisible(`#eFor .chip.on >> text=${n}`))) await J.click(`#eFor >> text=${n}`);
  await J.fill('#eCost', '40');
  ok((await J.textContent('#eSplit')).includes('$20 each'), 'split shown in editor');
  await J.click('[data-act=esecret][data-id=none]');
  await J.click('[data-act=estatus][data-id=list]');
  await J.click('[data-act=esave]');
  await J.waitForTimeout(200);
  let names = await giftNames(J);
  ok(names.some(n => n.includes('Slippers')) && names.some(n => n.includes('Lego castle')) && names.some(n => n.includes('Board game')), 'Jeff list has 3 gifts');
  ok(await J.isVisible('text=Leslie sees “Coal”'), 'Jeff sees what Leslie sees');
  await syncNow(J);
  ok((await J.textContent('#pill')).includes('Live'), 'pill Live after sync');
  await J.screenshot({ path: path.join(shots, `gifts-jeff-${width}.png`) });

  // Leslie sees updates without reload
  await syncNow(L); await L.waitForTimeout(200);
  names = await giftNames(L);
  ok(names.some(n => n.includes('Coal')), 'Leslie sees Coal');
  ok(!names.some(n => n.includes('Slippers')), 'Leslie does not see Slippers');
  ok(!(await L.content()).includes('Slippers'), 'Slippers nowhere on Leslie page');
  ok(names.some(n => n.includes('Lego castle')) && names.some(n => n.includes('Board game')), 'Leslie sees other gifts');
  await L.click('.gift:has-text("Coal")');
  ok(await L.isVisible('text=No peeking'), 'decoy opens read-only');
  await L.click('text=OK, I won');
  await L.screenshot({ path: path.join(shots, `gifts-leslie-${width}.png`) });

  // Leslie goes offline, adds a secret gift for Jeff
  await les.ctx.setOffline(true);
  await L.evaluate(() => dispatchEvent(new Event('offline')));
  await L.click('#fab'); await L.fill('#eName', 'Watch');
  await L.click('#eFor >> text=Jeff'); await L.fill('#eCost', '300');
  ok(await L.isVisible('text=Keep it secret from Jeff'), 'Leslie secret box for Jeff');
  await L.fill('#eDecoy', 'Dirty socks');
  await L.click('[data-act=esave]');
  await L.evaluate(() => window.__presentpulse.sync());
  ok(/waiting/.test(await L.textContent('#pill')), 'offline pill shows waiting');
  await les.ctx.setOffline(false);
  await L.evaluate(() => dispatchEvent(new Event('online')));
  await L.waitForFunction(() => /Live/.test(document.querySelector('#pill').textContent), null, { timeout: 8000 });
  ok(true, 'back online, Live');
  // Jeff gets it within the normal 10 s check (no reload)
  await J.waitForFunction(() => [...document.querySelectorAll('.gname')].some(e => e.textContent.includes('Dirty socks')), null, { timeout: 15000 }).then(() => ok(true, 'Jeff sees Dirty socks by himself'), () => ok(false, 'Jeff sees Dirty socks by himself'));
  ok(!(await J.content()).includes('Watch'), 'Watch hidden from Jeff');

  // status cycle + totals
  await J.click('.gift:has-text("Lego castle") [data-act=cycle]');
  ok((await J.textContent('.gift:has-text("Lego castle") [data-act=cycle]')).includes('Bought'), 'tap status: bought');
  await J.click('[data-tab=people]');
  const emma = await J.textContent('.person:has-text("Emma") .gsub');
  ok(emma.includes('$100 spent of $120') || emma.includes('$80 spent of $100'), 'Emma totals with split: ' + emma);
  const lesT = await J.textContent('.person:has-text("Leslie") .gsub');
  ok(lesT.includes('of $80'), 'Leslie planned = 60 + 20: ' + lesT);
  await J.screenshot({ path: path.join(shots, `people-${width}.png`) });

  // Leslie's totals never include the hidden real price
  await syncNow(L); await L.click('[data-tab=people]');
  const lesView = await L.textContent('.person:has-text("Leslie") .gsub');
  ok(lesView.includes('of $20'), 'Leslie sees only $20 (shared board game) for herself: ' + lesView);

  // save for later + carry forward
  await J.click('[data-tab=gifts]');
  await J.click('.gift:has-text("Board game")');
  await J.click('text=Save for later');
  await J.click('[data-tab=later]');
  ok(await J.isVisible('.gift:has-text("Board game")'), 'Board game in Later');
  await J.click('.gift:has-text("Board game") [data-act=unlater]');
  ok(!(await J.isVisible('.gift:has-text("Board game")')), 'back to this year');
  await J.evaluate(() => { const pp = window.__presentpulse; pp.change('gift', { id: 'gOld1', name: 'Puzzle from last year', for: [], cost: 15, type: 'xmas', status: 'list', year: new Date().getFullYear() - 1, photos: [], receipt: [] }); pp.render(); });
  await J.click('[data-tab=gifts]');
  ok(await J.isVisible('text=never got bought'), 'carry banner');
  await J.click('text=Pick gifts'); await J.click('text=Bring them over');
  ok(await J.isVisible('.gift:has-text("Puzzle from last year")'), 'old gift brought over');

  // reminder + calendar link
  await J.click('.gift:has-text("Lego castle")');
  await J.click('[data-act=emore]');
  await J.fill('#eRemTitle', 'Return by'); await J.fill('#eRemDate', '2027-01-15');
  const icsReq = jeff.ctx.waitForEvent('request', { predicate: r => r.url().includes('/api/ics?'), timeout: 5000 }).catch(() => null);
  await J.click('[data-act=ecal]');
  const rq = await icsReq;
  ok(rq && rq.url().includes('d=2027-01-15') && rq.url().includes('Return%20by'), 'calendar file opens');
  if (rq) { const rs = await rq.response().catch(() => null); ok(!rs || rs.status() === 200, 'calendar file served'); }
  for (const pg of jeff.ctx.pages()) if (pg !== J) await pg.close();
  await J.click('[data-act=esave]');
  await J.click('[data-tab=later]');
  ok(await J.isVisible('text=Return by'), 'reminder listed in Coming up');

  // photo reaches the other Jeff screen? (photo upload queue empties)
  await syncNow(J);
  ok(await J.evaluate(() => Object.keys(window.__presentpulse.S.photoQ).length === 0), 'photo uploaded');

  // delete + undo
  await J.click('[data-tab=gifts]');
  await J.click('.gift:has-text("Puzzle")'); await J.click('[data-act=edelete]'); await J.click('[data-act=edelete]');
  ok(!(await J.isVisible('.gift:has-text("Puzzle")')), 'deleted');
  await J.click('#toastAct');
  ok(await J.isVisible('.gift:has-text("Puzzle")'), 'undo delete');

  // ===== v2: wish lists, pasted links, return-by =====
  await L.click('[data-tab=wishes]');
  ok(await L.isVisible('text=No wishes yet'), 'empty wish list');
  await L.click('#fab');
  await L.waitForSelector('#wiName');
  await L.focus('#wiName');
  await L.evaluate(() => { const dt = new DataTransfer(); dt.setData('text/plain', 'https://www.toyshop.ca/lego-castle?ref=x'); document.querySelector('#wiName').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); });
  await L.waitForFunction(() => document.querySelector('#wiName') && document.querySelector('#wiName').value.includes('Knight Fortress'), null, { timeout: 8000 }).then(() => ok(true, 'paste link fills wish name'), () => ok(false, 'paste link fills wish name'));
  ok((await L.inputValue('#wCost')) === '129.99', 'paste link fills price');
  ok((await L.inputValue('#wStore')) === 'Toy Shop', 'paste link fills store');
  ok(await L.isVisible('.photos .ph img'), 'paste link adds picture');
  ok((await L.inputValue('#eLink')).includes('toyshop.ca'), 'link kept');
  ok(await L.isVisible('.chip.on:has-text("Leslie")'), 'wish defaults to me');
  await L.screenshot({ path: path.join(shots, `wish-editor-${width}.png`) });
  await L.click('[data-act=wsave]');
  ok(await L.isVisible('.gift.wish:has-text("Knight Fortress")'), 'wish listed');
  await syncNow(L); await syncNow(J);
  await J.click('[data-tab=wishes]');
  ok(await J.isVisible('.gift.wish:has-text("Knight Fortress") >> text=Add to gifts'), 'Jeff sees Leslie wish with Add to gifts');
  await J.click('.gift.wish:has-text("Knight Fortress") [data-act=wmove]');
  await J.waitForSelector('#eName');
  ok((await J.inputValue('#eName')).includes('Knight Fortress &'), 'wish moved into gift editor');
  ok((await J.inputValue('#eCost')) === '129.99', 'price carried over');
  ok(await J.isVisible('#eFor .chip.on >> text=Leslie'), 'for Leslie');
  ok(await J.isVisible('text=Keep it secret from Leslie'), 'secret offered for wish gift');
  await J.waitForSelector('#ePhotos .ph img');
  await J.click('[data-act=esave]');
  ok(await J.isVisible('.gift.wish:has-text("Knight Fortress") >> text=You have it'), 'wish marked as taken for Jeff');
  await J.screenshot({ path: path.join(shots, `wishes-jeff-${width}.png`) });
  await syncNow(J); await syncNow(L); await L.waitForTimeout(200);
  ok(await L.isVisible('.gift.wish:has-text("Knight Fortress")'), 'Leslie still sees her wish');
  ok(!/has it|You have it|Already on a gift list/.test(await L.innerText('#app')), 'Leslie cannot tell it was taken');
  await L.click('[data-tab=gifts]');
  ok(!(await giftNames(L)).some(n => n.includes('Knight Fortress')), 'the real gift stays hidden from Leslie');
  // paste link into a gift with the Fill in button
  await J.click('[data-tab=gifts]');
  await J.click('#fab');
  await J.fill('#eLink', 'https://shop.meta.com/cozy');
  await J.click('[data-act=eunfurl]');
  await J.waitForFunction(() => document.querySelector('#eName') && document.querySelector('#eName').value === 'Cozy Slippers', null, { timeout: 8000 }).then(() => ok(true, 'Fill in button fills gift'), () => ok(false, 'Fill in button fills gift'));
  ok((await J.inputValue('#eCost')) === '49.5', 'gift price from link');
  await J.click('[data-act=close]');
  // return-by alert
  await J.click('.gift:has-text("Lego castle")');
  ok(await J.isVisible('text=Return by (optional)'), 'return box shows for bought gift');
  ok(await J.evaluate(() => { const r = [...document.querySelectorAll('.retdays .btn')].map(e => e.getBoundingClientRect()); const d = document.querySelector('#eReturn').getBoundingClientRect();
    return r.length === 3 && r.every(x => Math.abs(x.top - r[0].top) < 1 && Math.abs(x.height - r[0].height) < 1 && Math.abs(x.width - r[0].width) < 1) && d.height >= 46; }), 'return-by buttons line up (same size, same row)');
  await J.click('[data-act=eret][data-id="14"]');
  ok((await J.inputValue('#eReturn')) !== '', 'return date set by 14d');
  await J.click('[data-act=esave]');
  ok(await J.isVisible('text=Return coming up'), 'return banner');
  ok(await J.isVisible('.gift:has-text("Lego castle") >> text=Return by'), 'return tag on card');
  await J.screenshot({ path: path.join(shots, `returns-${width}.png`) });
  await J.click('[data-act=returns]');
  await J.click('[data-act=rkeep]');
  ok(!(await J.isVisible('text=Return coming up')), 'keeping it clears the banner');

  // ===== v3: avatars =====
  await J.click('[data-tab=people]');
  await J.click('.person:has-text("Emma") [data-act=editperson]');
  await J.setInputFiles('input[data-ph=avatar]', { name: 'emma.png', mimeType: 'image/png', buffer: PNG });
  await J.waitForSelector('.avpick img.avp');
  await J.click('[data-act=psave]');
  await J.waitForSelector('.person:has-text("Emma") img.avp');
  ok(await J.isVisible('.person:has-text("Emma") img.avp'), 'Emma photo avatar on People');
  await J.click('.person:has-text("Jeff") [data-act=editperson]');
  await J.click('[data-act=pemoji][data-id="🎅"]');
  await J.click('[data-act=psave]');
  ok((await J.textContent('.person:has-text("Jeff") .av')).includes('🎅'), 'Jeff emoji avatar');
  await J.screenshot({ path: path.join(shots, `avatars-${width}.png`) });
  await syncNow(J); await syncNow(L);
  await L.click('[data-tab=people]');
  await L.waitForFunction(() => { const i = document.querySelector('.person img.avp'); return i && i.src.startsWith('data:image'); }, null, { timeout: 8000 }).then(() => ok(true, 'Leslie sees Emma photo avatar'), () => ok(false, 'Leslie sees Emma photo avatar'));
  await L.click('[data-tab=gifts]');
  ok(await L.isVisible('.gift .favs img.avp'), 'avatar on gift cards');

  // ===== v6: cartoon looks ("My look", like DingSquad) =====
  await J.click('[data-tab=people]');
  await J.click('.person:has-text("Leslie") [data-act=editperson]');
  await J.click('[data-act=lkopen]');
  await J.waitForSelector('.looksheet .lkstage .lkbody');
  ok(await J.locator('.lktile[data-k=hair]').count() === 22, '22 hair styles');
  ok(await J.locator('.lktile[data-k=hair] svg').count() === 22, 'hair tiles have pictures');
  for (const t of ['Santa hat', 'Elf hat', 'Antlers', 'Headphones']) ok(await J.isVisible(`.lktile[data-k=extra]:has-text("${t}")`), 'extra ' + t);
  ok(await J.isVisible('.lkword[data-id=sweater]'), 'Christmas sweater top');
  ok(await J.locator('.lkdot[data-k=hairC]').count() === 15 && await J.locator('.lkdot[data-k=skin]').count() === 8, '15 hair colours, 8 skin tones');
  await J.click('[data-act=lkset][data-k=g][data-id=girl]');
  await J.click('[data-act=lkset][data-k=hair][data-id=ponytail]');
  await J.click('[data-act=lkset][data-k=extra][data-id=santa]');
  await J.click('[data-act=lkset][data-k=top][data-id=sweater]');
  await J.click('[data-act=lkset][data-k=height][data-id=tall]');
  await J.click('[data-act=lkfreck]');
  ok(await J.evaluate(() => document.querySelector('#lkForm').scrollTop > 0), 'builder keeps its scroll place after a tap');
  await J.screenshot({ path: path.join(shots, `look-builder-${width}.png`) });
  const before = await J.innerHTML('.lkstage .lkfig');
  await J.click('[data-act=lkrand]');
  ok((await J.innerHTML('.lkstage .lkfig')) !== before, 'Random changes the look');
  await J.click('[data-act=lkcancel]');
  ok(await J.isVisible('[data-act=psave]') && !(await J.isVisible('.avpick .avl')), 'Cancel goes back with no change');
  await J.click('[data-act=lkopen]');
  await J.click('[data-act=lkset][data-k=hair][data-id=bun]');
  await J.click('[data-act=lkset][data-k=extra][data-id=elf]');
  await J.click('[data-act=lksave]');
  await J.waitForSelector('.avpick .av.avl svg');
  await J.click('[data-act=psave]');
  await J.waitForSelector('.person:has-text("Leslie") .av.avl svg');
  ok(true, 'Leslie cartoon avatar on People');
  await J.screenshot({ path: path.join(shots, `looks-${width}.png`) });
  await syncNow(J); await syncNow(L);
  await L.click('[data-tab=people]');
  await L.waitForSelector('.person:has-text("Leslie") .av.avl svg', { timeout: 8000 }).then(() => ok(true, 'look syncs to the other phone'), () => ok(false, 'look syncs to the other phone'));
  // bad look values from another phone are ignored, not drawn
  ok(await L.evaluate(() => !lookSVG({ hair: '"><script>', skin: 'red;x', topC: 'url(x)' }).includes('script') && !lookSVG({ skin: 'red;x' }).includes('red;x')), 'unknown look values are cleaned');
  await L.click('[data-tab=gifts]');

  // ===== t9: light bulb on Later adds an idea for later =====
  await J.click('[data-tab=later]');
  await J.click('[data-act=addlater]');
  await J.waitForSelector('#eName');
  ok((await J.textContent('.sh-head h2')).includes('later'), 'light bulb opens Idea for later');
  await J.fill('#eName', 'Kayak for summer');
  await J.click('[data-act=esave]');
  await J.waitForSelector('.list .gift:has-text("Kayak for summer")').then(() => ok(true, 'idea saved on Later'), () => ok(false, 'idea saved on Later'));
  ok(await J.evaluate(() => Object.values(window.__presentpulse.S.gifts).some(g => g.name === 'Kayak for summer' && g.later)), 'idea is marked later');
  await J.click('#fab'); await J.waitForSelector('#eName');
  ok((await J.textContent('.sh-head h2')).includes('later'), '+ on Later tab also adds an idea for later');
  await J.click('[data-act=close]');

  // ===== t10: shared gift shows each person's share =====
  await J.evaluate(() => { const A = window.__presentpulse, ids = Object.values(A.S.people).filter(p => !p.deleted).slice(0, 3).map(p => p.id);
    A.change('gift', { id: 'gshoes', name: 'Running shoes', for: ids, cost: 180, status: 'list', type: 'xmas', year: Number(A.S.ui.year), photos: [], receipt: [], later: false, by: A.S.me, updated: Date.now() }); A.render(); });
  await J.click('[data-tab=gifts]');
  ok((await J.innerText('.gift:has-text("Running shoes") .gright')).includes('$60 each'), 'shared gift shows $60 each on Everyone');
  const firstId = await J.evaluate(() => window.__presentpulse.S.gifts.gshoes.for[0]);
  await J.click(`[data-act=fperson][data-id="${firstId}"]`);
  ok((await J.textContent('.gift:has-text("Running shoes") .price')).trim() === '$60', 'one person sees their $60 share');
  ok((await J.innerText('.gift:has-text("Running shoes") .pshare')).includes('of $180'), 'and the full price under it');
  await J.click('[data-act=fperson][data-id=""]');

  // ===== t11: tapping inside the gift form keeps your place =====
  await J.click('#fab'); await J.waitForSelector('#eName');
  await J.click('[data-act=emore]');
  await J.evaluate(() => { document.querySelector('#sheetBody .form').scrollTop = 300; });
  const y0 = await J.evaluate(() => document.querySelector('#sheetBody .form').scrollTop);
  await J.click('[data-act=etype][data-id=santa]');
  const y1 = await J.evaluate(() => document.querySelector('#sheetBody .form').scrollTop);
  ok(y0 > 100 && Math.abs(y1 - y0) < 2, `gift form keeps its scroll place after a tap (${y0} -> ${y1})`);
  await J.click('[data-act=close]');
  await J.click('#fab'); await J.waitForSelector('#eName');
  ok(await J.evaluate(() => document.querySelector('#sheetBody .form').scrollTop === 0), 'a new form still starts at the top');
  await J.click('[data-act=close]');

  // ===== t12: reorder people =====
  await J.click('[data-tab=people]');
  const namesJ = () => J.$$eval('.list .person .gname', els => els.map(e => e.childNodes[0].textContent.trim()));
  const before2 = await namesJ();
  await J.click('[data-act=reorder]');
  await J.click(`[data-act=pmove][data-dir="1"] >> nth=0`);
  const after2 = await namesJ();
  ok(after2[0] === before2[1] && after2[1] === before2[0], 'moving the first person down swaps them: ' + after2.slice(0, 2).join(','));
  await J.click('[data-act=reorder]');
  ok(!(await J.isVisible('[data-act=pmove]')), 'Done leaves reorder mode');
  await J.click('[data-tab=gifts]');
  const chipNames = await J.$$eval('[data-act=fperson][data-id]:not([data-id=""])', els => els.map(e => e.lastChild.textContent.trim()));
  ok(chipNames[0] === after2[0], 'gift page chips follow the new order: ' + chipNames.slice(0, 3).join(',') + ' vs ' + after2.slice(0, 3).join(','));
  await syncNow(J); await syncNow(L);
  await L.click('[data-tab=people]');
  await L.waitForFunction(n => document.querySelector('.list .person .gname') && document.querySelector('.list .person .gname').childNodes[0].textContent.trim() === n, after2[0], { timeout: 8000 })
    .then(() => ok(true, 'new order syncs to the other phone'), () => ok(false, 'new order syncs to the other phone'));
  await L.click('[data-tab=gifts]');

  // ===== t13: sorting, status order =====
  await J.click('[data-tab=gifts]');
  const giftObjs = () => J.evaluate(() => { const A = window.__presentpulse; return [...document.querySelectorAll('.list .gift')].map(e => A.S.gifts[e.dataset.id]); });
  let gl = await giftObjs();
  ok(gl.every((g, i) => !i || (Number(gl[i - 1].created) || Number(gl[i - 1].updated)) >= (Number(g.created) || Number(g.updated))), 'newest gifts at the top by default');
  await J.selectOption('#sort', 'high'); gl = await giftObjs();
  ok(gl.every((g, i) => !i || (Number(gl[i - 1].cost) || 0) >= (Number(g.cost) || 0)), 'sort by price high to low');
  await J.selectOption('#sort', 'low'); gl = await giftObjs();
  ok(gl.every((g, i) => !i || (Number(gl[i - 1].cost) || 0) <= (Number(g.cost) || 0)), 'sort by price low to high');
  await J.selectOption('#sort', 'name'); gl = await giftObjs();
  ok(gl.every((g, i) => !i || String(gl[i - 1].name).localeCompare(String(g.name)) <= 0), 'sort by name');
  await J.selectOption('#sort', 'new');
  ok((await J.$$eval('.seg [data-act=fstatus]', els => els.map(e => e.textContent.trim()))).join(',') === 'All,Bought,To buy,Wrapped', 'filter order: Bought, To buy, Wrapped');
  await J.click('#fab'); await J.waitForSelector('#eName');
  ok((await J.$$eval('[data-act=estatus]', els => els.map(e => e.textContent.trim()))).join(',') === 'Bought,On the list,Wrapped', 'status order in the form: Bought, On the list, Wrapped');
  ok((await J.textContent('[data-act=estatus].on')).trim() === 'Bought', 'a new gift starts as Bought');
  ok(await J.evaluate(() => { const i = document.querySelector('#eLink'); const c = document.createElement('canvas').getContext('2d'); const cs = getComputedStyle(i); c.font = cs.fontSize + ' ' + cs.fontFamily; return c.measureText(i.placeholder).width <= i.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); }), 'store link hint fits in its box');
  await J.click('[data-act=close]');

  // ===== t15: kid login =====
  await J.click('[data-tab=settings]'); await J.click('[data-act=invite]');
  await J.fill('#iName', 'Sophie'); await J.click('[data-act=ikid]');
  await J.click('text=Make an invite'); await J.waitForSelector('.bigcode');
  ok(await J.isVisible('.kidnote'), 'kid invite says it is a kid login');
  const kidLink = await J.getAttribute('[data-act=copy]', 'data-id');
  await J.click('[data-act=close]');
  const kid = await mk(), K = kid.page;
  await K.goto(kidLink); await K.waitForSelector('#jName');
  await K.click('#joinBox >> text=Join'); await K.waitForSelector('#nav:not([hidden])');
  // Jeff adds a Santa gift and a stocking gift for Sophie, and a normal one
  await J.evaluate(() => { const A = window.__presentpulse, kp = Object.values(A.S.people).find(p => p.name === 'Sophie').id, y = Number(A.S.ui.year), t = Date.now();
    A.change('gift', { id: 'gks', name: 'Scooter', for: [kp], type: 'santa', cost: 99, status: 'bought', year: y, photos: [], receipt: [], updated: t, created: t });
    A.change('gift', { id: 'gkt', name: 'Chocolate orange', for: [kp], type: 'stocking', cost: 5, status: 'bought', year: y, photos: [], receipt: [], updated: t, created: t });
    A.change('gift', { id: 'gkx', name: 'Family puzzle', for: [kp, A.S.people[Object.keys(A.S.people)[0]].id], type: 'xmas', cost: 30, status: 'list', year: y, photos: [], receipt: [], updated: t, created: t }); });
  await syncNow(J); await syncNow(K); await K.waitForTimeout(300);
  for (const t of ['gifts', 'wishes', 'people', 'later', 'settings']) {
    await K.click(`[data-tab=${t}]`);
    const txt = await K.innerText('body');
    ok(!/santa|stocking|scooter|chocolate orange/i.test(txt), `kid ${t} page never mentions Santa or stocking`);
  }
  ok(!/Scooter|Chocolate orange|"santa"|"stocking"/.test(await K.evaluate(() => JSON.stringify(window.__presentpulse.S.gifts))), 'kid phone does not even store Santa gifts');
  await K.click('[data-tab=gifts]');
  ok(await K.isVisible('.gift:has-text("Family puzzle")'), 'kid sees normal gifts');
  await K.click('#fab'); await K.waitForSelector('#eName');
  ok(!(await K.isVisible('text=Kind of gift')) && !/santa|stocking/i.test(await K.innerText('#sheetBody')), 'kid gift form has no Santa or stocking choice');
  await K.fill('#eName', 'Mug for Dad');
  await K.click('#eFor >> text=Jeff');
  ok(await K.isVisible('text=Keep it secret from Jeff'), 'kid can keep a gift secret');
  await K.click('[data-act=esecret][data-id=hide]');
  await K.click('[data-act=esave]');
  await syncNow(K); await syncNow(J); await J.waitForTimeout(200);
  ok(!(await J.evaluate(() => JSON.stringify(window.__presentpulse.S.gifts))).includes('Mug for Dad'), 'Jeff never sees the kid secret gift');
  await K.click('[data-tab=settings]');
  ok(!(await K.isVisible('[data-act=invite]')), 'kid cannot invite people');
  await K.screenshot({ path: path.join(shots, `kid-settings-${width}.png`) });
  ok(kid.errs.length === 0, 'no errors on kid page: ' + kid.errs.join(' | '));
  // a grown-up's new gift for a kid starts hidden from them
  await J.click('[data-tab=gifts]'); await J.click('#fab'); await J.waitForSelector('#eName');
  await J.click('#eFor >> text=Sophie');
  ok(await J.isVisible('[data-act=esecret][data-id=hide].on'), 'gift for a kid starts as Hide it');
  await J.click('[data-act=close]');
  await kid.ctx.close();

  // ===== t16: dog and cat looks =====
  await J.click('[data-tab=people]');
  await J.click('[data-act=newperson]'); await J.fill('#pName', 'Rex');
  await J.click('[data-act=lkopen]'); await J.waitForSelector('.lkstage');
  await J.click('[data-act=lkset][data-k=sp][data-id=dog]');
  ok(await J.locator('.lktile[data-k=ears]').count() === 4 && await J.isVisible('.lktile[data-k=mark]:has-text("Eye patch")'), 'dog options: ears and markings');
  ok(!(await J.isVisible('text=Hair style')), 'no hair styles for a dog');
  await J.click('[data-act=lkset][data-k=ears][data-id=floppy]');
  await J.click('[data-act=lkset][data-k=extra][data-id=bandana]');
  await J.click('[data-act=lkrand]');
  ok(await J.isVisible('.lktile[data-k=ears]'), 'Random keeps it a dog');
  await J.click('[data-act=lkset][data-k=sp][data-id=cat]');
  ok(await J.isVisible('.lktile[data-k=mark]:has-text("Tabby")') && await J.isVisible('.lktile[data-k=ears]:has-text("Tufted")'), 'cat options: tabby, tufted ears');
  await J.screenshot({ path: path.join(shots, `look-cat-${width}.png`) });
  await J.click('[data-act=lkset][data-k=sp][data-id=dog]');
  await J.click('[data-act=lksave]'); await J.click('[data-act=psave]');
  await J.waitForSelector('.person:has-text("Rex") .av.avl svg');
  ok(await J.evaluate(() => Object.values(window.__presentpulse.S.people).find(p => p.name === 'Rex').look.sp === 'dog'), 'Rex saved as a dog');
  await J.screenshot({ path: path.join(shots, `pets-${width}.png`) });

  // ===== t17: names picker sits under Kind of gift =====
  await J.click('[data-tab=gifts]'); await J.click('#fab'); await J.waitForSelector('#eFor');
  ok(await J.evaluate(() => { const k = [...document.querySelectorAll('#sheetBody .lbl')].find(e => e.textContent.trim() === 'Kind of gift'), f = document.querySelector('#eFor'), c = document.querySelector('#eCost');
    return k && (k.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING) && (c.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING); }), 'names are under Kind of gift (after cost and status)');
  ok(await J.getAttribute('#eName', 'autocapitalize') === 'words', 'gift name box capitalises each word');
  await J.click('[data-act=close]');

  // settings: version, update check
  await J.click('[data-tab=settings]');
  ok((await J.textContent('#ver')).trim() === JSON.parse(fs.readFileSync(path.join(here, '../claude/app-source/version.json'), 'utf8')).build, 'version shown matches build');
  await J.screenshot({ path: path.join(shots, `settings-${width}.png`) });
  // pretend the server has a newer build: update banner
  await J.route('**/api/health*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, build: 'pp-newer' }) }));
  await J.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await J.waitForSelector('#updbar:not([hidden])', { timeout: 4000 }).then(() => ok(true, 'update banner'), () => ok(false, 'update banner'));
  await J.unroute('**/api/health*');

  // reload keeps everything (offline copy)
  await J.reload(); await J.waitForSelector('#nav:not([hidden])');
  await J.click('[data-tab=gifts]');
  ok((await giftNames(J)).length >= 4, 'data kept after reload');

  // dark mode screenshot
  await L.click('[data-tab=settings]'); await L.click('[data-act=theme][data-id=dark]'); await L.click('[data-tab=gifts]');
  await L.screenshot({ path: path.join(shots, `dark-${width}.png`) });

  ok(jeff.errs.length === 0, 'no errors on Jeff page: ' + jeff.errs.join(' | '));
  ok(les.errs.length === 0, 'no errors on Leslie page: ' + les.errs.join(' | '));
  await browser.close(); await s.close();
}
const widths = process.argv[2] ? [Number(process.argv[2])] : [390, 1280];
for (const w of widths) await run(w);
console.log(`browser tests: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
