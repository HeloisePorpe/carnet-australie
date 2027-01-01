/* Hors ligne : la coquille de l'appli et les dessins sont gardés dans deux caches séparés,
   pour qu'une mise à jour de l'appli ne retélécharge pas les dessins. */
const SHELL = 'coquille-v10', IMGS = 'dessins-v1';
const FILES = ['./', './index.html', './styles.css', './app.js', './store.js', './stamp.js', './map.js', './pdf.js', './badges.js', './data.js', './danger.js', './regions.js', './postale.js', './lieux.js', './lieux-data.js', './choisir.js', './manifest.webmanifest',
  './fonts/fraunces.woff2', './fonts/fraunces-i.woff2', './fonts/worksans.woff2', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== SHELL && k !== IMGS && /^(coquille|dessins)-/.test(k)) await caches.delete(k);
  const c = await caches.open(IMGS); for (const r of await c.keys()) if (/\/col2?\//.test(r.url)) await c.delete(r); // anciens dessins en couleurs
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'maj') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/(img|col3)\//.test(u.pathname)) {
    e.respondWith(caches.open(IMGS).then(async c => {
      const hit = await c.match(e.request.url); if (hit) return hit;
      const r = await fetch(e.request); if (r.ok) c.put(e.request.url, r.clone()); return r;
    }));
    return;
  }
  e.respondWith(caches.open(SHELL).then(async c => {
    const hit = await c.match(e.request.mode === 'navigate' ? './index.html' : e.request, { ignoreSearch: true });
    return hit || fetch(e.request);
  }));
});
