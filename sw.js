// Service worker: funciona sin conexión; red primero para recibir siempre la última versión.
const CACHE = 'tabhero-v3';
const ASSETS = ['./', 'index.html', 'css/styles.css', 'js/app.js', 'js/data.js', 'js/audio.js', 'js/highway.js', 'js/diagram.js', 'js/chords.js', 'js/patterns.js', 'js/songs.js', 'js/views.js', 'js/tips.js', 'icon.svg', 'manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
