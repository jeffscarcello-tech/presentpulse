// Search test: typing in the gift search must not move the page or the box (Jeff 2026-12-15: "screen moves until I can't see what I type").
// Checks at 390 and 1280 px: the same box stays focused, keeps every letter, stays at the same spot on screen,
// and a background redraw (sync) while typing does not drop the box or the keyboard.
// node tests/search.test.mjs
import { createRequire } from 'module';
import { start } from './devserver.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
let checks = 0, fails = 0;
const ok = (c, m) => { checks++; if (!c) { fails++; console.log('  FAIL', m); } };
const s = await start(); const b = await chromium.launch();
for (const [width, height] of [[390, 760], [1280, 800]]) {
  const p = await b.newPage({ viewport: { width, height } });
  p.on('pageerror', e => { fails++; console.log('  FAIL page error', e.message); });
  await p.goto(s.base + '/'); await p.fill('#wName', 'Jeff'); await p.click('text=Start our gift list'); await p.waitForSelector('#nav:not([hidden])');
  await p.evaluate(() => { const A = window.__presentpulse, y = new Date().getFullYear(), now = Date.now();
    A.change('person', { id: 'pl', name: 'Leslie', app: false });
    for (let i = 0; i < 30; i++) A.change('gift', { id: 'g' + i, name: (i % 5 ? 'Sweater ' : 'Lego set ') + i, for: ['pl'], cost: 10 + i, status: 'bought', type: 'xmas', year: y, photos: [], later: false, by: A.S.me, created: now - i, updated: now });
    A.render(); });
  // put the search box near the top of the screen, as you would after scrolling
  await p.evaluate(() => { const q = document.querySelector('#q'); scrollTo(0, scrollY + q.getBoundingClientRect().top - 120); });
  await p.click('#q');
  const box = () => p.evaluate(() => { const q = document.querySelector('#q'); return { top: Math.round(q.getBoundingClientRect().top), focus: document.activeElement === q, v: q.value, mark: q.dataset.mark || '' }; });
  await p.evaluate(() => document.querySelector('#q').dataset.mark = 'same');
  const start0 = await box();
  let moved = 0;
  for (const ch of 'lego') { await p.keyboard.type(ch, { delay: 30 }); const r = await box(); if (Math.abs(r.top - start0.top) > 1) moved++; }
  let r = await box();
  ok(r.v === 'lego', `[${width}] typed value is "${r.v}"`);
  ok(r.focus, `[${width}] box still focused`);
  ok(r.mark === 'same', `[${width}] box was not rebuilt while typing`);
  ok(moved === 0, `[${width}] box moved on ${moved} of 4 letters (start top ${start0.top}, now ${r.top})`);
  ok(await p.locator('#glist .gift').count() === 6, `[${width}] 6 Lego results`);
  // background redraw while typing (sync every 10 s) keeps the box and the letters
  await p.evaluate(() => window.__presentpulse.render());
  r = await box(); ok(r.focus && r.mark === 'same' && Math.abs(r.top - start0.top) <= 1, `[${width}] background redraw kept the box in place`);
  await p.keyboard.type(' 1'); r = await box(); ok(r.v === 'lego 1' && Math.abs(r.top - start0.top) <= 1, `[${width}] more typing after redraw ("${r.v}", top ${r.top})`);
  // backspace everything: all gifts come back, box still there
  for (let i = 0; i < 6; i++) await p.keyboard.press('Backspace');
  r = await box(); ok(r.v === '' && r.focus && Math.abs(r.top - start0.top) <= 1, `[${width}] cleared, box in place`);
  ok(await p.locator('#glist .gift').count() === 30, `[${width}] all 30 back`);
  await p.screenshot({ path: `/tmp/search-${width}.png` }).catch(() => {});
  // leaving the box: a normal redraw works again
  await p.click('[data-tab=people]'); await p.click('[data-tab=gifts]'); ok(await p.locator('#q').count() === 1, `[${width}] gifts tab draws normally after`);
  await p.close();
}
await b.close(); await s.stop?.();
console.log(`search: ${checks - fails}/${checks} checks passed`); process.exit(fails ? 1 : 0);
