// ইলেকট্রনিক্স সাথী — offline service worker
// শুধু নিজের cache (electronics-sathi- দিয়ে শুরু) ছোঁয়; অন্য অ্যাপের cache মোছে না।
const PREFIX = 'electronics-sathi-';
const CACHE = 'electronics-sathi-cache-v1';
const PAGE = 'electronics-sathi.html';
const ASSETS = [
  'electronics-sathi.html',
  'electronics-sathi-manifest.webmanifest',
  'electronics-sathi-logo.png',
  'electronics-sathi-icon-192.png',
  'electronics-sathi-icon-512.png'
];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c =>
    Promise.all(ASSETS.map(a => c.add(a).catch(() => {})))
  ));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(
        ks.filter(k => k.startsWith(PREFIX) && k !== CACHE)
          .map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname.split('/').pop();
  if (!ASSETS.includes(path)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const r = await fetch(e.request);
      if (r && r.ok) cache.put(path, r.clone()).catch(() => {});
      return r;
    } catch (err) {
      const hit = await cache.match(path) || await cache.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      if (e.request.mode === 'navigate') {
        const shell = await cache.match(PAGE);
        if (shell) return shell;
      }
      throw err;
    }
  })());
});
