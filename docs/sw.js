// Guarda la app completa en el dispositivo para abrirla sin conexión.
const CACHE='acordes-ca765fb2ce';
const FILES=['./','manifest.webmanifest','icono-180.png','icono-192.png','icono-512.png'];
const FONT='https://fonts.googleapis.com/css2?family=Familjen+Grotesk:wght@500;600;700&display=swap';
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})));
  try{ // La letra es opcional: sin ella se usa la del sistema.
    const r=await fetch(FONT,{mode:'cors'}),css=await r.clone().text();
    await c.put(FONT,r);
    await c.addAll([...new Set([...css.matchAll(/url\((https:[^)]+)\)/g)].map(m=>m[1]))]);
  }catch{}
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('acordes-')&&k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    const hit=await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreVary:true});
    return hit||fetch(e.request);
  })());
});
