// Layout test: every screen and popup at small phone widths (375 and 390 px).
// Fails if the page can slide sideways, anything runs off the screen, a button sticks out of its box,
// text is cut off without "...", or a typing box is under 16 px (iPhone then zooms in and the page wobbles).
// node tests/layout.test.mjs
import { createRequire } from 'module';
import { start } from './devserver.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
let checks = 0, fails = 0;
const s = await start(); const b = await chromium.launch();
const CHECK = () => {
  const W = document.documentElement.clientWidth, out = [];
  if (document.documentElement.scrollWidth > W) out.push('PAGE scrollWidth ' + document.documentElement.scrollWidth + ' > ' + W);
  const clipped = el => { for (let a = el.parentElement; a && a !== document.documentElement && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o !== 'visible') { const r = a.getBoundingClientRect(); if (r.left >= -.5 && r.right <= W + .5) return a; } } return null; };
  const name = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '') + ' "' + (e.textContent || '').trim().slice(0, 30) + '"';
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('svg')) continue;
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.position === 'fixed' && e.id === 'toast') continue;
    if (r.right > W + .5 || r.left < -.5) { const c = clipped(e); if (!c) out.push('OFF ' + name(e) + ` [${Math.round(r.left)}..${Math.round(r.right)}]`); }
    // text cut off inside its own box (not on purpose with an ellipsis)
    if (cs.overflowX === 'hidden' && cs.textOverflow !== 'ellipsis' && e.scrollWidth > e.clientWidth + 1 && e.children.length === 0) out.push('CUT ' + name(e));
  }
  // children sticking out of their own parent card/button (overlap)
  for (const e of document.querySelectorAll('.btn, .chip, .lktile, .lkword, button, .inp')) {
    const r = e.getBoundingClientRect(); if (!r.width) continue;
    const p = e.parentElement.getBoundingClientRect();
    if (getComputedStyle(e.parentElement).overflowX === 'visible' && (r.right > p.right + 1 || r.left < p.left - 1) && !e.closest('.chips.scroll')) out.push('STICKS OUT ' + name(e) + ' of ' + name(e.parentElement).slice(0, 60));
  }
  for (const i of document.querySelectorAll('input,textarea,select')) if (parseFloat(getComputedStyle(i).fontSize) < 16 && i.type !== 'file' && i.type !== 'checkbox') out.push('SMALL INPUT (iPhone zooms) ' + name(i));
  return [...new Set(out)];
};
for (const width of [375, 390]) {
  const p = await b.newPage({ viewport: { width, height: 812 } });
  p.on('pageerror', e => { fails++; console.log('  FAIL page error', e.message); });
  await p.addInitScript(() => localStorage.setItem('pp.welcome', '1'));
  await p.goto(s.base + '/'); await p.fill('#wName', 'Jeff'); await p.click('text=Start our gift list'); await p.waitForSelector('#nav:not([hidden])');
  await p.evaluate(() => { const A = window.__presentpulse; const y = new Date().getFullYear();
    const ids = ['Leslie', 'Emily', 'Grandma Margaret', 'Benjamin', 'Uncle Christopher'].map((n, i) => { const id = 'px' + i; A.change('person', { id, name: n, emoji: i === 1 ? '🎅' : '', app: i === 0 }); return id; });
    const L = { g: 'girl', skin: '#f6cfae', hair: 'long', hairC: '#6e4429', eye: '#5a3a1a', glasses: 'round', height: 'tall', top: 'sweater', topC: '#e53935', bot: 'skirt', botC: '#2f5fb3', extra: 'santa', freckles: true };
    A.change('person', Object.assign({}, A.S.people.px2, { look: L }));
    const now = Date.now();
    [['North Face Jacket with a really long name that goes on and on', ids[1], 80, 'bought'], ['Minnow Net', ids[1], 35, 'list'], ['Lego Castle', ids[2], 1299.99, 'wrapped'], ['Socks', ids[4], 5, 'list']].forEach(([n, f, c, st], i) =>
      A.change('gift', { id: 'g' + i, name: n, for: [f], cost: c, status: st, type: 'xmas', year: y, store: i === 0 ? 'Sport Chek West Edmonton Mall' : '', returnBy: i === 0 ? new Date(now + 5 * 864e5).toISOString().slice(0, 10) : '', boughtAt: '', photos: [], later: false, by: A.S.me, updated: now }));
    A.change('gift', { id: 'gl', name: 'Telescope for next year', for: [ids[3]], cost: 300, status: 'list', year: y, later: true, photos: [], updated: now });
    A.change('gift', { id: 'gold', name: 'Old unbought idea', for: [ids[3]], cost: 20, status: 'list', year: y - 1, photos: [], updated: now });
    A.change('wish', { id: 'w1', name: 'Bluetooth speaker with a long product name', for: ids[1], cost: 59.99, link: 'https://example.com/x', updated: now });
    A.render(); });
  const shots = [];
  const look = async (label) => { await p.waitForTimeout(260); const r = await p.evaluate(CHECK); checks++; if (r.length) { fails++; console.log(`  FAIL [${width}] ${label}:\n   ` + r.join('\n   ')); } };
  const close = () => p.evaluate(() => window.__presentpulse.closeSheet());
  for (const t of ['gifts', 'wishes', 'people', 'later', 'settings']) { await p.click(`[data-tab=${t}]`); await p.waitForTimeout(150); await look('tab ' + t); }
  // scrolled to the bottom, the last card (with its Bought/Wrapped label) must sit fully above the big + button
  for (const t of ['gifts', 'wishes', 'people', 'later']) { await p.click(`[data-tab=${t}]`); await p.waitForTimeout(150); await p.evaluate(() => window.scrollTo(0, 1e6)); await p.waitForTimeout(120);
    const r = await p.evaluate(() => { const f = document.querySelector('#fab'); const cs = [...document.querySelectorAll('#app .gift, #app .person')]; const c = cs[cs.length - 1]; if (!c || !f || f.hidden) return 'no card or button';
      const a = c.getBoundingClientRect(), b = f.getBoundingClientRect(); return a.bottom > b.top - 4 && a.right > b.left ? `last card bottom ${Math.round(a.bottom)} under + top ${Math.round(b.top)}` : ''; });
    checks++; if (r) { fails++; console.log(`  FAIL [${width}] tab ${t} bottom: ${r}`); } }
  await p.click('[data-tab=people]'); await p.click('[data-act=reorder]'); await look('people reorder'); await p.screenshot({ path: '/tmp/lk/reorder.png' }).catch(() => {}); await p.click('[data-act=reorder]');
  await p.click('[data-tab=gifts]'); await p.click('.chip:has-text("Emily")').catch(() => {}); await look('gifts filtered Emily');
  await p.click('.chip:has-text("Everyone")').catch(() => {});
  await p.click('#qbtn'); await p.keyboard.type('lego'); await look('search screen'); await p.click('#sheet >> text=Show on my list'); await look('gifts with a search'); await p.click('[data-act=qclear]');
  await p.click('#fab'); await look('add gift'); await p.click('[data-act=emore]'); await look('add gift more');
  await p.evaluate(() => document.querySelector('.form').scrollTop = 9999); await look('add gift more bottom'); await close();
  await p.click('.gift:has-text("North Face")'); await look('edit bought gift'); await p.evaluate(() => document.querySelector('.form').scrollTop = 600); await look('edit bought gift mid'); await close();
  await p.click('#yearbtn'); await look('year picker'); await close();
  await p.click('[data-tab=people]'); await p.click('.person:has-text("Grandma") [data-act=editperson]'); await look('person editor'); await p.click('[data-act=lkopen]'); await look('look builder');
  await p.evaluate(() => document.querySelector('#lkForm').scrollTop = 500); await look('look builder mid'); await p.evaluate(() => document.querySelector('#lkForm').scrollTop = 9999); await look('look builder end'); await close();
  await p.click('[data-tab=wishes]'); await p.click('#fab'); await look('add wish'); await close();
  await p.click('[data-tab=settings]'); await p.click('[data-act=invite]'); await look('invite'); await close();
  await p.click('[data-act=device]'); await p.waitForTimeout(500); await look('device'); await close();
  await p.click('[data-tab=gifts]'); const rb = await p.$('[data-act=returns]'); if (rb) { await rb.click(); await look('returns'); await close(); }
  const cb = await p.$('[data-act=carry]'); if (cb) { await cb.click(); await look('carry'); await close(); }
  await p.close();
}
await b.close(); await s.close();
console.log(`layout tests: ${checks - fails} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
