// Service Worker SILAB OS JAE (offline-first, cache robusto)
const CACHE_NAME = 'silab-jae-v7';
const APP_SHELL = [
  './SILAB_OS_JAE.html',
  './manifest.json',
  './libs/xlsx.full.min.js',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/logo_encinas.jpg'
];
function isCacheableResponse(resp) {
  return !!resp && resp.ok && resp.status === 200 && (resp.type === 'basic' || resp.type === 'cors');
}
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then(async (cache) => {
    await Promise.all(APP_SHELL.map(async (url) => {
      try {
        const req = new Request(url, { cache: 'reload' });
        const resp = await fetch(req);
        if (isCacheableResponse(resp)) await cache.put(req, resp.clone());
      } catch (_) {}
    }));
  }));
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const req = event.request;
  const url = new URL(req.url);
  const isSameOrigin = url.origin === self.location.origin;
  event.respondWith((async () => {
    const cached = await caches.match(req);
    try {
      const resp = await fetch(req);
      if (isSameOrigin && isCacheableResponse(resp)) {
        const copy = resp.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(req, copy)).catch(() => {});
      }
      return resp;
    } catch (_) {
      if (cached) return cached;
      if (req.mode === 'navigate') {
        const shell = await caches.match('./SILAB_OS_JAE.html');
        if (shell) return shell;
      }
      throw _;
    }
  })());
});
