# Genera la carpeta docs/ (versión instalable y sin conexión) a partir de index.html.
# Uso: python armar.py
import hashlib, json
from pathlib import Path
from PIL import Image, ImageDraw

aqui = Path(__file__).parent
sitio = aqui / 'docs'
sitio.mkdir(exist_ok=True)

# Icono: diagrama de Do mayor sobre rojo
def icono(n):
    k = 4
    im = Image.new('RGB', (180 * k, 180 * k), '#c92a20')
    d = ImageDraw.Draw(im)
    r = lambda *a: [v * k for v in a]
    d.rectangle(r(40, 38, 140, 146), fill='#3a2019')
    for y in (74, 110, 146):
        d.line(r(40, y, 140, y), fill='#b9a7a0', width=2 * k)
    for i in range(6):
        d.line(r(40 + i * 20, 38, 40 + i * 20, 146), fill='#e8dedb', width=2 * k)
    d.rounded_rectangle(r(36, 31, 144, 40), 2 * k, fill='white')
    for x, y, c in ((120, 56, '#ff5a4a'), (80, 92, 'white'), (60, 128, '#ff5a4a')):
        d.ellipse(r(x - 13, y - 13, x + 13, y + 13), fill=c)
    im.resize((n, n), Image.LANCZOS).save(sitio / f'icono-{n}.png')

for n in (180, 192, 512):
    icono(n)

(sitio / 'manifest.webmanifest').write_text(json.dumps({
    'name': 'Acordes de guitarra', 'short_name': 'Acordes', 'lang': 'es', 'start_url': './', 'scope': './',
    'display': 'standalone', 'background_color': '#c92a20', 'theme_color': '#c92a20',
    'icons': [{'src': f'icono-{n}.png', 'sizes': f'{n}x{n}', 'type': 'image/png'} for n in (192, 512)],
}, ensure_ascii=False, indent=1), encoding='utf8')

html = (aqui / 'index.html').read_text(encoding='utf8')
assert html.count('</head>') == 1 and html.count('</body>') == 1
html = html.replace('</head>', '''<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icono-180.png">
<link rel="icon" href="icono-192.png">
</head>''').replace('</body>', '''<script>
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
</script>
</body>''')
(sitio / 'index.html').write_text(html, encoding='utf8', newline='\n')

SW = r'''// Guarda la app completa en el dispositivo para abrirla sin conexión.
const CACHE='acordes-__V__';
const FILES=['./','manifest.webmanifest','icono-180.png','icono-192.png','icono-512.png'];
const FONT='__FONT__';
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
'''
import re
font = re.search(r'href="(https://fonts\.googleapis[^"]+)"', html)[1]
version = hashlib.sha256((html + SW).encode() + (sitio / 'icono-512.png').read_bytes()).hexdigest()[:10]
(sitio / 'sw.js').write_text(SW.replace('__V__', version).replace('__FONT__', font), encoding='utf8', newline='\n')
print('Listo: docs/ versión', version)
