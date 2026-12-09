/* PresentPulse service worker. A new cache name every build. */
const CACHE = 'presentpulse-__BUILD__';
const CORE = ['/', '/manifest.webmanifest', '/icon.svg?v=__BUILD__', '/apple-touch-icon.png?v=__BUILD__', '/icon-192.png?v=__BUILD__'];
async function fill() { const c = await caches.open(CACHE); await Promise.all(CORE.map(u => fetch(u, { cache: 'no-store' }).then(r => r.ok && c.put(u, r)).catch(() => {}))); }
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(fill()); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  const c = await caches.open(CACHE); if (!(await c.match('/'))) await fill();   // refill if "Update now" cleared it mid-install
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/admin')) return;
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put('/', cp)); } return res; }).catch(async () => (await caches.match('/')) || Response.error()));
    return;
  }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok && u.pathname !== '/sw.js') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })));
});
