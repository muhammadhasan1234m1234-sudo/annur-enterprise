// লাইফ ক্লক + পরিবারের পয়েন্ট — service worker (sw.js)
// pwa/service-worker.js-এর মতোই কাজ: network-first, অর্থাৎ আগে ইন্টারনেট
// থেকে নতুনটা আনে, ইন্টারনেট না থাকলে আগের সেভ করা কপি দেখায়।
// ভিডিও / range অনুরোধে হাত দেয় না, যাতে ভিডিও আটকে না যায়।
// আগের sw.js-এর notification-এ টিপ দিলে অ্যাপ খোলার কাজটাও রাখা হয়েছে।
const CACHE = 'annur-pwa-v118';
self.addEventListener('install', e => { self.skipWaiting() });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())) });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.headers.has('range')) return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || url.pathname.includes('/videos/') || url.pathname.endsWith('.mp4')) return;
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone();
    if (r.ok) { caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {}) }
    return r;
  }).catch(() => caches.match(e.request)));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => {
    if (cs.length) return cs[0].focus();
    return self.clients.openWindow('./');
  }));
});
