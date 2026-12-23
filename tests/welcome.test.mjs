// First-time welcome card: each phone kind sees its own Home Screen steps, first time only, invite codes survive,
// nobody on a list or on a sign-back link sees it. node tests/welcome.test.mjs   (360, 390, 1280 px, light and dark)
import { createRequire } from 'module';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { start } from './devserver.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const shots = path.join(here, 'shots'); fs.mkdirSync(shots, { recursive: true });
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL:', m); } };
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const AND = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const s = await start(); const browser = await chromium.launch(); const all = [];
const mk = async (width, { ua, dark, home } = {}) => {
  const ctx = await browser.newContext({ viewport: { width, height: width < 600 ? 780 : 900 }, extraHTTPHeaders: { 'x-test-ip': '10.0.0.' + (all.length + 1) }, colorScheme: dark ? 'dark' : 'light', ...(ua ? { userAgent: ua } : {}) });
  if (home) await ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await ctx.addInitScript(() => { window.asked = []; const real = navigator.storage.persist.bind(navigator.storage); navigator.storage.persist = () => { window.asked.push('persist'); return real(); }; });
  const page = await ctx.newPage(); page.errs = []; all.push(page);
  page.on('pageerror', e => page.errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errs.push(m.text()); });
  return page;
};
const title = p => p.textContent('#wlTitle').catch(() => null);
const shown = p => p.evaluate(() => document.querySelector('#wl').classList.contains('on'));
const fits = async (p, label) => { const r = await p.evaluate(() => { const w = document.querySelector('#wl'), W = document.documentElement.clientWidth, out = [];
  if (w.scrollWidth > w.clientWidth) out.push('sideways');
  for (const e of w.querySelectorAll('*')) { const b = e.getBoundingClientRect(); if (b.width && (b.right > W + .5 || b.left < -.5)) out.push('off screen ' + e.tagName + ' ' + e.textContent.slice(0, 20)); }
  for (const b of w.querySelectorAll('button')) if (b.getBoundingClientRect().height < 44) out.push('small button'); return out; }); ok(!r.length, label + ' fits: ' + r.join(', ')); };
const invite = async (J, name) => { await J.click('[data-tab=settings]'); await J.click('[data-act=invite]'); await J.fill('#iName', name); await J.click('text=Make an invite'); await J.waitForSelector('.bigcode'); const l = await J.getAttribute('[data-act=copy]', 'data-id'); await J.click('[data-act=close]'); return l; };

for (const width of [360, 390, 1280]) for (const dark of [false, true]) {
  const tag = `${width}${dark ? '-dark' : ''}`; console.log('---', tag);
  const kinds = width < 600 ? [['iphone', { ua: IOS }, /Scroll down and tap Add to Home Screen/, 'First, put it on your Home Screen'], ['android', { ua: AND }, /Install app/, 'First, put it on your Home Screen']] : [['computer', {}, /On your phone, open 127\.0\.0\.1/, 'First, put it on your phone']];
  for (const [kind, o, re, want] of kinds) {
    const p = await mk(width, { ...o, dark }); await p.goto(s.base + '/');
    ok(await title(p) === want, `${tag} ${kind} title`); const txt = await p.innerText('#wl');
    ok(re.test(txt), `${tag} ${kind} steps`);
    if (kind === 'iphone') ok(!/Install app/.test(txt) && /Open this page in Safari/.test(txt), `${tag} iPhone steps only`);
    if (kind === 'android') ok(!/Safari|Share/.test(txt), `${tag} Android steps only`);
    if (kind === 'computer') ok(/iPhone:/.test(txt) && /Android:/.test(txt), 'computer has both phones');
    await fits(p, `${tag} ${kind}`); await p.waitForTimeout(150); await p.screenshot({ path: path.join(shots, `welcome-${kind}-${tag}.png`) });
    ok(await p.evaluate(() => document.querySelector('#app').inert && document.querySelector('#wl').getBoundingClientRect().height === innerHeight), 'covers the screen behind');
    await p.reload(); ok(await title(p) === want, `${tag} ${kind} shows again after a reload`);
    await p.click('[data-act=wlhere]'); ok(await title(p) === 'Get started', 'then Get started');
    await p.reload(); ok(await title(p) === want, 'not used up by "use it here"'); await p.click('[data-act=wlhere]');
    await fits(p, `${tag} ${kind} start`); await p.screenshot({ path: path.join(shots, `welcome-start-${kind}-${tag}.png`) });
    ok(await p.evaluate(() => !window.asked.length), 'nothing asked for while the card is up');
    await p.click('[data-act=wlgo]'); ok(!(await shown(p)), 'closed'); ok(await p.isVisible('text=Start our gift list'), 'on to the sign-in screen');
    await p.reload(); await p.waitForTimeout(100); ok(!(await shown(p)), `${tag} ${kind} never comes back`);
    // follow the card's own words
    await p.fill('#wName', 'Jeff'); await p.click('text=Start our gift list'); await p.waitForSelector('#nav:not([hidden])');
    await p.click('#fab'); ok(await p.isVisible('#eName') && await p.isVisible('.lbl:text-is("For")'), '+ adds a gift with a For'); await p.click('[data-act=close]');
    await p.click('[data-tab=settings]'); ok(await p.isVisible('text=Invite someone'), 'Settings has Invite someone');
    // the way back
    await p.click('[data-act=welcome]'); ok(await title(p) === want, 'Settings shows the card again'); await p.click('[data-act=wlhere]'); await p.click('[data-act=wlgo]');
    ok(await p.isVisible('#ver') && await p.evaluate(() => !document.querySelector('#app').inert && !document.body.classList.contains('noscroll')), 'back on Settings, working');
    await p.evaluate(() => localStorage.removeItem('pp.welcome')); await p.reload(); await p.waitForTimeout(100); ok(!(await shown(p)), 'someone on a list never sees it');
    await p.click('[data-tab=settings]'); await p.click('[data-act=signout]'); await p.click('[data-act=signout]'); await p.waitForSelector('#wName'); await p.reload(); await p.waitForTimeout(100); ok(!(await shown(p)), 'nor after signing out');
  }
  // Home Screen icon
  const h = await mk(width, { ua: width < 600 ? IOS : undefined, dark, home: true }); await h.goto(s.base + '/');
  ok(await title(h) === 'Get started', `${tag} Home Screen goes straight to Get started`); await fits(h, `${tag} home`);
  await h.screenshot({ path: path.join(shots, `welcome-home-${tag}.png`) });
}

// invite links
const J = await mk(390, {}); await J.goto(s.base + '/'); await J.click('[data-act=wlhere]'); await J.click('[data-act=wlgo]');
await J.fill('#wName', 'Jeff'); await J.click('text=Start our gift list'); await J.waitForSelector('#nav:not([hidden])');
const link = await invite(J, 'Leslie'), code = /\/j\/(\w+)/.exec(link)[1];
const L = await mk(390, { ua: IOS }); await L.goto(link);
ok((await L.textContent('.wl-code')).trim() === code, 'invite code on the card'); await fits(L, 'invite'); await L.screenshot({ path: path.join(shots, 'welcome-invite-390.png'), fullPage: true });
await L.waitForTimeout(300); ok(!(await L.isVisible('.toast.on')) && (await L.textContent('#joinBox')) === '', 'code not looked up behind the card');
const H = await mk(390, { ua: IOS, home: true }); await H.goto(s.base + '/'); await H.click('[data-act=wlgo]');   // the icon: own storage, type the code
await H.fill('#wCode', code); await H.click('text=Join the family list'); await H.waitForSelector('#jName'); await H.click('#joinBox [data-act=joinAs]:has-text("Leslie")'); await H.click('#joinBox >> text=Join'); await H.waitForSelector('#nav:not([hidden])');
ok(await H.evaluate(() => window.__presentpulse.S.members.length === 2), 'Leslie joins from the icon with the code on the card');
const link2 = await invite(J, 'Emma'); const M = await mk(390, { ua: IOS }); await M.goto(link2); await M.click('[data-act=wlhere]'); await M.click('[data-act=wlgo]');
await M.waitForSelector('#jName'); ok(await M.inputValue('#jName') === 'Emma', 'using it here: the invite carries on by itself');
await J.click('[data-tab=settings]'); await J.click('[data-act=invite]'); await J.click('[data-act=signBack]:has-text("Leslie")'); await J.waitForSelector('.bigcode');
const back = await J.getAttribute('[data-act=copy]', 'data-id'); await J.click('[data-act=close]');
const B = await mk(390, { ua: IOS }); await B.goto(back); await B.waitForSelector('#jName'); ok(!(await shown(B)), 'sign-back link: no card');
for (const p of all) ok(!p.errs.length, 'no page errors: ' + p.errs.join(' | '));
await browser.close(); await s.close();
console.log(`welcome tests: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
