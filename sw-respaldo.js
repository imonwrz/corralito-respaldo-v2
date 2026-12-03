/* Corralito respaldo · trabajador sin internet: guarda la app en el celular la primera vez */
const VERSION = 'corralito-respaldo-v2-2026-12-02d';
const ARCHIVOS = [
  './', './index.html', './estilos.css', './respaldo.webmanifest',
  './js/herramientas.js', './js/iconos.js', './js/rancho-ejemplo.js', './js/asistentes.js', './js/app.js',
  './fuente/AtkinsonHyperlegible-Regular.ttf', './fuente/AtkinsonHyperlegible-Bold.ttf',
  './iconos/favicon.svg', './iconos/icon-192.png', './iconos/icon-512.png',
  './iconos/icon-maskable-512.png', './iconos/apple-touch-icon.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('corralito-respaldo-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        if (res && res.ok) { const copia = res.clone(); caches.open(VERSION).then(c => c.put(req, copia)); }
        return res;
      }).catch(() => req.mode === 'navigate' ? caches.match('./index.html') : Response.error());
    })
  );
});
