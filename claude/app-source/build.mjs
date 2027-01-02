// PresentPulse build: node build.mjs [BASE app.json]
// Inlines src/ into one app file (app.json) for the updater. Icons come from src/assets/*.png,
// or, if missing, are copied out of the previous bundle (BASE, default ../../test/app.json).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { whatsNew } from './whatsnew.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const src = f => fs.readFileSync(path.join(here, 'src', f), 'utf8');
const ver = JSON.parse(fs.readFileSync(path.join(here, 'version.json'), 'utf8'));
if (!/^[A-Za-z0-9._-]{3,40}$/.test(ver.build)) throw new Error('bad build name');
if (/'/.test(ver.label || '')) throw new Error('no apostrophes in the label');
const basePath = process.argv[2] || path.join(here, '..', '..', 'test', 'app.json');
const base = fs.existsSync(basePath) ? JSON.parse(fs.readFileSync(basePath, 'utf8')) : {};
const png = (name, key) => { const p = path.join(here, 'src', 'assets', name); if (fs.existsSync(p)) return fs.readFileSync(p).toString('base64'); if (base[key]) return base[key]; throw new Error('missing ' + name); };
const B = ver.build;
const news = whatsNew(here, B, 'pp.lastbuild');   // the lines at Update now (news.json)
const js = src('qr.js') + '\n' + src('look.js') + '\n' + src('occasions.js') + '\n' + src('app.js');
let html = src('index.html').split('__CSS__').join(src('app.css')).split('__JS__').join(js.replace(/<\/script/gi, '<\\/script'));
html = html.split('__BUILD__').join(B).replace('</head>', () => news.head + '</head>');
const sw = src('sw.js').split('__BUILD__').join(B) + news.sw;
const manifest = src('manifest.json').split('__BUILD__').join(B);
const out = { app: 'presentpulse', build: B, label: ver.label || '', html, sw, manifest, icon_svg: src('icon.svg'), i192: png('icon-192.png', 'i192'), i512: png('icon-512.png', 'i512'), apple: png('apple-touch-icon.png', 'apple'), files: {} };
const dist = path.join(here, 'dist'); fs.mkdirSync(dist, { recursive: true });
// plain ASCII: the updater cuts the file into 50,000-character parts, and an emoji split across two parts fails the install
const text = JSON.stringify(out).replace(/[\u007f-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
if (JSON.stringify(JSON.parse(text)) !== JSON.stringify(out)) throw new Error('ascii copy differs');
fs.writeFileSync(path.join(dist, 'app.json'), text);
fs.writeFileSync(path.join(dist, 'build.txt'), B + '\n');
fs.writeFileSync(path.join(dist, 'index.html'), html);
fs.writeFileSync(path.join(dist, 'sw.js'), sw);
console.log('built', B, Math.round(JSON.stringify(out).length / 1024) + ' KB');
