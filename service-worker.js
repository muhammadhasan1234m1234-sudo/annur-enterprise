const CACHE='annur-pwa-v118';
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||e.request.headers.has('range'))return;
 const url=new URL(e.request.url);
 if(url.origin!==location.origin||url.pathname.includes('/videos/')||url.pathname.endsWith('.mp4'))return;
 e.respondWith(fetch(e.request).then(r=>{
   const copy=r.clone();
   if(r.ok){caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{})}
   return r;
 }).catch(()=>caches.match(e.request)));
});
