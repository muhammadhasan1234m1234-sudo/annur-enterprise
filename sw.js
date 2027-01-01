// Annur Enterprise মূল সাইট + পাবলিক লাইফ ক্লক — service worker (sw.js)
// এই ফাইলটাই একমাত্র root-scope worker (হোমপেজের start_url './')।
// বাকি অ্যাপগুলো নিজের পাতার scope-এ নিজের worker register করে, লড়াই হয় না।
// শুধু নিজের দুই অ্যাপের ফাইল cache করে; অন্য অ্যাপের পাতা/ফাইলে হাত দেয় না।
// ব্যক্তিগত পাতা (পরিবারের পয়েন্ট, আন-নূর একাডেমি) কখনো cache করে না।
// activate-এ শুধু নিজের prefix-এর পুরোনো cache মোছে, অন্য অ্যাপেরটা নয়।
// ব্যতিক্রম: পুরোনো ভাগ করা 'annur-pwa-' cache একবার মোছা হয়, কারণ তাতে
// ব্যক্তিগত পাতার কপি জমে থাকতে পারে; পরের অনলাইন খোলায় নিজের কপি আবার তৈরি হবে।
const LEGACY_PREFIX = 'annur-pwa-';
const PRIVATE_PAGES = ['poribarer-point.html', 'an-nur-academy.html', 'an-nur-receipt.html'];
const APPS = [
  {
    prefix: 'annur-main-',
    cache: 'annur-main-v1',
    page: 'index.html',
    assets: [
      'index.html',
      'annur-enterprise-manifest.webmanifest',
      'annur-enterprise-icon-192.png',
      'annur-enterprise-icon-512.png',
      'annur-enterprise-icon-maskable-192.png',
      'annur-enterprise-icon-maskable-512.png',
      'annur-enterprise-apple-touch-icon.png',
      'annur-enterprise-logo-final.png'
    ]
  },
  {
    prefix: 'life-clock-',
    cache: 'life-clock-v1',
    page: 'life-clock.html',
    assets: [
      'life-clock.html',
      'life-clock-manifest.webmanifest',
      'life-clock-icon-192.png',
      'life-clock-icon-512.png',
      'life-clock-logo-chosen.png'
    ]
  }
];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(Promise.all(APPS.map(app =>
    caches.open(app.cache).then(c =>
      Promise.all(app.assets.map(a => c.add(a).catch(() => {})))
    )
  )));
});
self.addEventListener('activate', e => {
  const keep = APPS.map(a => a.cache);
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(
        ks.filter(k =>
          k.startsWith(LEGACY_PREFIX) ||
          (APPS.some(a => k.startsWith(a.prefix)) && !keep.includes(k))
        ).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.headers.has('range')) return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname.endsWith('/') ? 'index.html' : url.pathname.split('/').pop();
  if (PRIVATE_PAGES.includes(path)) return; // ব্যক্তিগত পাতা: কখনো cache নয়
  const app = APPS.find(a => a.assets.includes(path));
  if (!app) return; // অন্য অ্যাপের ফাইল: নিজের worker-এর কাজ, এখানে হাত নয়
  e.respondWith((async () => {
    const cache = await caches.open(app.cache);
    try {
      const r = await fetch(e.request);
      if (r && r.ok) cache.put(path, r.clone()).catch(() => {});
      return r;
    } catch (err) {
      const hit = await cache.match(path) ||
        await cache.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      if (e.request.mode === 'navigate') {
        const shell = await cache.match(app.page);
        if (shell) return shell;
      }
      throw err;
    }
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => {
    if (cs.length) return cs[0].focus();
    return self.clients.openWindow('./');
  }));
});
