const C='hifzsathi-v3',Q='hifzsathi-quran-v2';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['hifzsathi.html','hifzsathi-manifest.webmanifest','hifz-sathi-logo.png','hifz-sathi-logo.webp']).catch(()=>{})))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('hifzsathi-')&&k!==C&&k!==Q).map(k=>caches.delete(k)))).then(()=>clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  const isQuran=url.hostname==='api.alquran.cloud'&&url.pathname.includes('/quran/');
  const own=/\/(hifzsathi\.html|hifzsathi-manifest\.webmanifest|hifz-sathi-logo\.(png|webp))$/.test(url.pathname);
  if(!isQuran&&!own)return; // অন্য অ্যাপের পাতা/ফাইলে হাত দেবে না
  e.respondWith((async()=>{
    const cache=await caches.open(isQuran?Q:C);
    try{
      const r=await fetch(e.request);
      if(r&&r.ok)cache.put(e.request,r.clone()).catch(()=>{});
      return r;
    }catch(err){
      const hit=await cache.match(e.request)||await caches.match(e.request);
      if(hit)return hit;
      if(e.request.mode==='navigate'){const shell=await caches.match('hifzsathi.html');if(shell)return shell}
      throw err;
    }
  })());
});
