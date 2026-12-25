// A phone with an older version open gets the "new version" banner, and Update now really loads the new one.
//   node tests/update.test.mjs
import fs from 'fs'; import { createRequire } from 'module'; import { fileURLToPath } from 'url'; import { start } from './devserver.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const dist = fileURLToPath(new URL('../claude/app-source/dist/app.json', import.meta.url)), txt = fs.readFileSync(dist, 'utf8'), build = JSON.parse(txt).build;
const old = '/tmp/pp-old-app.json'; fs.writeFileSync(old, txt.split(build).join('pp-old-t0'));
let fails = 0; const say = (ok, n) => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + n); };
const b = await chromium.launch();
for (const [w, h] of [[390, 844], [1280, 800]]) {
  const s = await start({ appFile: old }), c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); p.on('pageerror', e => say(false, 'page error ' + e.message));
  await p.addInitScript(() => localStorage.setItem('pp.welcome', '1'));
  await p.goto(s.base + '/'); await p.fill('#wName', 'Jeff'); await p.click('text=Start our gift list'); await p.click('#nav [data-tab=settings]');
  say(await p.textContent('#ver') === 'pp-old-t0', w + ': starts on the old version');
  await p.evaluate(() => navigator.serviceWorker.ready); await s.install(dist); await p.reload();
  await p.waitForSelector('#updNow', { timeout: 15000 }).catch(() => {});
  if (await p.$('#updNow')) { await p.click('#updNow'); await p.waitForFunction(v => document.querySelector('#ver') && document.querySelector('#ver').textContent === v, build, { timeout: 20000 }).catch(() => {}); }
  say(await p.textContent('#ver') === build, w + ': on ' + build + ' afterwards'); say(await p.isVisible('#nav'), w + ': still signed in');
  await c.close(); await s.close();
}
await b.close(); console.log(fails ? fails + ' FAILED' : 'update tests: all passed'); process.exit(fails ? 1 : 0);
