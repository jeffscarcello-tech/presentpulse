// Search test: typing in the gift search must not move anything (Jeff 2026-12-15: "screen moves until I can't see what I type").
// Since t21 search has its own full-height screen: typing changes only the results inside it, never the page under it.
// Checks at 390 and 1280 px, long and short lists: same box keeps focus and every letter, box and page do not move,
// the page height does not change, a background redraw (sync) changes nothing, results are right, Show on my list and clear work.
// node tests/search.test.mjs
import { createRequire } from 'module';
import { start } from './devserver.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
let checks = 0, fails = 0;
const ok = (c, m) => { checks++; if (!c) { fails++; console.log('  FAIL', m); } };
const s = await start(); const b = await chromium.launch();
for (const [width, height, N] of [[390, 760, 30], [1280, 800, 30], [390, 760, 3]]) {
  const T = `[${width} px, ${N} gifts]`;
  const p = await b.newPage({ viewport: { width, height }, hasTouch: width < 700 });
  p.on('pageerror', e => { fails++; console.log('  FAIL page error', e.message); });
  await p.addInitScript(() => localStorage.setItem('pp.welcome', '1'));
  await p.goto(s.base + '/'); await p.fill('#wName', 'Jeff'); await p.click('text=Start our gift list'); await p.waitForSelector('#nav:not([hidden])');
  await p.evaluate((N) => { const A = window.__presentpulse, y = new Date().getFullYear(), now = Date.now();
    A.change('person', { id: 'pl', name: 'Leslie', app: false });
    for (let i = 0; i < N; i++) A.change('gift', { id: 'g' + i, name: (i % 5 ? 'Sweater ' : 'Lego set ') + i, for: ['pl'], cost: 10 + i, status: 'bought', type: 'xmas', year: y, photos: [], later: false, by: A.S.me, created: now - i, updated: now });
    A.render(); }, N);
  await p.evaluate(() => { const q = document.querySelector('#qbtn'); scrollTo(0, scrollY + q.getBoundingClientRect().top - 200); });
  await p.waitForTimeout(300);   // the welcome toast
  await p.click('#qbtn'); await p.waitForSelector('#sq'); await p.waitForTimeout(100);
  const st = () => p.evaluate(() => { const q = document.querySelector('#sq'); return { top: Math.round(q.getBoundingClientRect().top), focus: document.activeElement === q, v: q.value, mark: q.dataset.mark || '', y: Math.round(scrollY), h: document.documentElement.scrollHeight, app: document.querySelector('#app').innerHTML.length }; });
  await p.evaluate(() => document.querySelector('#sq').dataset.mark = 'same');
  const a = await st();
  ok(a.focus, `${T} search box has the keyboard (focus) as soon as it opens`);
  ok(a.top < height * 0.25, `${T} search box is near the top of the screen, away from the keyboard (top ${a.top})`);
  let moved = 0;
  for (const ch of 'lego') { await p.keyboard.type(ch, { delay: 30 }); await p.waitForTimeout(80); const r = await st(); if (r.top !== a.top || r.y !== a.y || r.h !== a.h || r.app !== a.app) { moved++; if (moved === 1) console.log("   moved", JSON.stringify(a), JSON.stringify(r)); } }
  let r = await st();
  ok(r.v === 'lego' && r.focus && r.mark === 'same', `${T} same box, focused, typed "${r.v}"`);
  ok(moved === 0, `${T} nothing moved while typing (box, page scroll, page height, page under it) (moved on ${moved} of 4 letters)`);
  ok(await p.locator('#sres .gift').count() === Math.ceil(N / 5), `${T} Lego results`);
  await p.evaluate(() => window.__presentpulse.render());   // sync while typing
  r = await st(); ok(r.focus && r.mark === 'same' && r.top === a.top && r.v === 'lego', `${T} background redraw kept the box, the letters and the spot`);
  await p.keyboard.type('zz'); ok(await p.locator('#sres .empty').count() === 1, `${T} Nothing matches`);
  for (let i = 0; i < 2; i++) await p.keyboard.press('Backspace');
  await p.click('#sheet [data-act=qdone] >> text=Show on my list');
  ok(await p.locator('#sq').count() === 0, `${T} search screen closed`);
  ok(await p.locator('#glist .gift').count() === Math.ceil(N / 5), `${T} my list shows only the matches`);
  ok((await p.textContent('#qbtn')).includes('lego'), `${T} the box on the list shows the search`);
  await p.screenshot({ path: `/tmp/search-${width}-${N}.png` }).catch(() => {});
  await p.click('[data-act=qclear]'); ok(await p.locator('#glist .gift').count() === N, `${T} ✕ clears it, all ${N} back`);
  // tap a result: opens that gift, the list under it is already filtered
  await p.click('#qbtn'); await p.keyboard.type('sweater 1'); await p.click('#sres .gift >> nth=0');
  ok(await p.locator('#sheet.on #sq').count() === 0 && await p.locator('#sheet.on').count() === 1, `${T} tapping a result opens the gift`);
  await p.evaluate(() => window.__presentpulse.closeSheet());
  ok(await p.locator('#glist .gift').count() >= 1 && (await p.textContent('#qbtn')).includes('sweater 1'), `${T} list filtered after closing the gift`);
  await p.close();
}
await b.close(); await s.stop?.();
console.log(`search: ${checks - fails}/${checks} checks passed`); process.exit(fails ? 1 : 0);
