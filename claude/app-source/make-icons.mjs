// Draws the PNG icons from src/icon.svg with the browser (run once when the logo changes).
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const svg = fs.readFileSync(path.join(here, 'src/icon.svg'), 'utf8');
const b = await chromium.launch(); const p = await b.newPage();
fs.mkdirSync(path.join(here, 'src/assets'), { recursive: true });
for (const [n, s, full] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180, true]]) {
  await p.setViewportSize({ width: s, height: s });
  const inner = full ? svg.replace('rx="112"', 'rx="0"') : svg;
  await p.setContent(`<style>html,body{margin:0;background:transparent}</style>${inner.replace('<svg ', `<svg width="${s}" height="${s}" `)}`);
  await p.screenshot({ path: path.join(here, 'src/assets', n), omitBackground: !full });
}
await b.close(); console.log('icons done');
