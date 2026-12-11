// Service worker for the Studio app only. Network first: pages are always fetched fresh so updates show at once,
// and the copy saved on the device is used only when there is no connection.
// Other apps on this site live in sub-folders (and may keep their own offline copies): they are left completely alone.
const C = 'hippo-v5';
const BASE = new URL('./', self.location).pathname;
const FILES = ['index.html', 'supabase.js', 'manifest.webmanifest', 'airports.txt', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => {}))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('hippo-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(BASE)) return;
  const name = u.pathname.slice(BASE.length);
  if (name.includes('/') || name === 'version.json' || name === 'sw.js') return; // another app's folder, or a file that must never be stored
  const page = e.request.mode === 'navigate' || name === '' || name.endsWith('.html');
  e.respondWith(fetch(e.request, page ? { cache: 'no-store' } : {})
    .then(r => { if (r.ok) { const copy = r.clone(); caches.open(C).then(c => c.put(page ? new Request(BASE + (name || 'index.html')) : e.request, copy)).catch(() => {}); } return r; })
    .catch(() => caches.open(C).then(c => c.match(page ? BASE + (name || 'index.html') : e.request, { ignoreSearch: true })).then(r => r || (page ? caches.open(C).then(c => c.match(BASE + 'index.html')) : null)).then(r => r || Response.error())));
});
