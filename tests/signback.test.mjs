// Sign-back-in test: Leslie's phone loses its saved sign-in (or she opens the Home Screen app, which has its own storage).
// Jeff makes a sign-back code from Invite someone; a fresh phone types it and taps her name; she is the same Leslie again.
// node tests/signback.test.mjs [width]   (runs 390 and 1280 by default)
import { createRequire } from 'module';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { start } from './devserver.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const shots = path.join(here, 'shots'); fs.mkdirSync(shots, { recursive: true });
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL:', m); } };

async function run(width) {
  console.log(`--- ${width}px`);
  const s = await start();
  const browser = await chromium.launch();
  const mk = async (ua) => {
    const ctx = await browser.newContext({ viewport: { width, height: width < 600 ? 844 : 900 }, ...(ua ? { userAgent: ua } : {}) });
    await ctx.addInitScript(() => localStorage.setItem('pp.welcome', '1'));   // no welcome card (see welcome.test.mjs)
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    return { ctx, page, errs };
  };
  const st = p => p.evaluate(() => { const S = window.__presentpulse.S; return { me: S.me, key: S.key, members: S.members }; });
  const jeff = await mk(), les = await mk(); const J = jeff.page, L = les.page;
  await J.goto(s.base + '/'); await J.fill('#wName', 'Jeff'); await J.click('text=Start our gift list'); await J.waitForSelector('#nav:not([hidden])');
  await J.click('.banner [data-act=invite]'); await J.fill('#iName', 'Leslie'); await J.click('text=Make an invite'); await J.waitForSelector('.bigcode');
  const link = await J.getAttribute('[data-act=copy]', 'data-id'); await J.click('[data-act=close]');
  await L.goto(link); await L.waitForSelector('#jName'); await L.click('#joinBox >> text=Join'); await L.waitForSelector('#nav:not([hidden])');
  const lesMe = (await st(L)).me;
  ok(!!lesMe, 'Leslie joined');
  await J.evaluate(() => window.__presentpulse.sync()); await J.waitForTimeout(300);

  // Jeff: Invite someone shows Leslie under "sign back in"
  await J.click('[data-tab=settings]'); await J.click('[data-act=invite]');
  ok(await J.isVisible('text=Signed out? Sign them back in'), 'invite sheet offers sign back in');
  ok(await J.isVisible('[data-act=signBack]:has-text("Leslie")'), 'Leslie listed to sign back in');
  ok(!(await J.isVisible('[data-act=signBack]:has-text("Jeff")')), 'not yourself');
  await J.waitForTimeout(600); await J.screenshot({ path: path.join(shots, `signback-invite-${width}.png`) });
  await J.click('[data-act=signBack]:has-text("Leslie")'); await J.waitForSelector('.bigcode');
  const code = (await J.textContent('.bigcode')).trim();
  ok(/^[A-Z2-9]{6}$/.test(code), 'sign-back code shown');
  ok(await J.isVisible('h2:has-text("Sign Leslie back in")'), 'sheet title says sign back in');
  ok(await J.isVisible('text=Home Screen icon'), 'tells her to use the Home Screen icon');
  const blink = await J.getAttribute('[data-act=copy]', 'data-id');
  ok(blink.includes('?m=' + lesMe), 'sign-back link names her login');
  await J.waitForTimeout(600); await J.screenshot({ path: path.join(shots, `signback-code-${width}.png`) });
  await J.click('[data-act=close]');

  // A fresh phone (her Home Screen app) types the code
  const fresh = await mk(); const F = fresh.page;
  await F.goto(s.base + '/'); await F.fill('#wCode', code); await F.click('text=Join the family list');
  await F.waitForSelector('#joinBox [data-act=joinAs][data-member]');
  ok(await F.isVisible('text=Already on PresentPulse? Tap your name to sign back in'), 'join screen leads with sign back in');
  ok(await F.isVisible('#joinBox [data-member]:has-text("Leslie")'), 'Leslie chip shown');
  ok(!(await F.isVisible('text=(another device)')), 'old "another device" wording gone');
  await F.evaluate(() => document.querySelector("#joinBox").scrollIntoView()); await F.screenshot({ path: path.join(shots, `signback-join-${width}.png`) });
  await F.click('#joinBox [data-member]:has-text("Leslie")'); await F.waitForSelector('#nav:not([hidden])');
  const f = await st(F);
  ok(f.me === lesMe, 'signed back in as the same Leslie');
  ok(f.members.length === 2, 'still two people on the app, no twin');
  ok(!!(await st(L)).key, 'her old phone stays signed in too');

  // Typing her name instead of tapping it also signs her back in (no second Leslie)
  await J.click('[data-tab=settings]'); await J.click('[data-act=device]'); await J.waitForSelector('.bigcode');
  const code2 = (await J.textContent('.bigcode')).trim(); await J.click('[data-act=close]');
  const t = await mk(); const T = t.page;
  await T.goto(s.base + '/'); await T.fill('#wCode', code2); await T.click('text=Join the family list'); await T.waitForSelector('#jName');
  await T.fill('#jName', 'leslie'); await T.click('#joinBox >> text=Join'); await T.waitForSelector('#nav:not([hidden])');
  const tt = await st(T);
  ok(tt.me === lesMe && tt.members.length === 2, 'typing her name signs her back in, no twin');

  // iPhone Safari (not the Home Screen app) gets the warning on the join screen
  const ios = await mk('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'); const I = ios.page;
  await J.click('[data-tab=settings]'); await J.click('[data-act=device]'); await J.waitForSelector('.bigcode');
  const code3 = (await J.textContent('.bigcode')).trim(); await J.click('[data-act=close]');
  await I.goto(s.base + '/'); await I.fill('#wCode', code3); await I.click('text=Join the family list'); await I.waitForSelector('#jName');
  ok(await I.isVisible('text=does not sign in the Home Screen app'), 'iPhone Safari warns about the Home Screen app');
  ok(!(await F.isVisible('text=does not sign in the Home Screen app')), 'no warning on desktop');

  const nooverflow = async p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  ok(await nooverflow(I), 'join screen no sideways overflow');
  for (const x of [jeff, les, fresh, t, ios]) ok(x.errs.length === 0, 'no page errors: ' + x.errs.join(' | '));
  await browser.close(); await s.close();
}
const widths = process.argv[2] ? [Number(process.argv[2])] : [390, 1280];
for (const w of widths) await run(w);
console.log(`signback tests: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
