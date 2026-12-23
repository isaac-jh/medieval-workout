// App shell only. API responses hold personal data and are never cached.
const CACHE = 'shell-v1';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/manifest.webmanifest', '/icon-192.png'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api')) return;
  const save = (key, res) => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(key, copy))); }
    return res;
  };
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then((res) => save('/', res)).catch(() => caches.match('/')));
  } else if (url.pathname.startsWith('/assets/')) { // content-hashed, so a cached copy is always right
    e.respondWith(caches.match(e.request).then((hit) => hit ?? fetch(e.request).then((res) => save(e.request, res))));
  } else {
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request).then((hit) => hit ?? Response.error())));
  }
});
