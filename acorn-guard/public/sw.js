// Offline play for the installed web app. The page (index.html holds the whole game) is network first,
// so a new deploy reaches players at once; offline, or after 4 s without an answer, the last copy plays.
// Icons, logo and font are served from the cache and refreshed behind it.
const CACHE = 'acorn-guard-v2.1.1';
const CORE = ['./', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png',
  './apple-touch-icon.png', './logo.webp', './jua.woff2'];
const PAGE = new URL('./', self.location).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith('acorn-guard-') && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

function fresh(request) {
  return fetch(request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(request.mode === 'navigate' ? PAGE : request, copy));
    }
    return response;
  });
}
function page(request) {
  const network = fresh(request);
  const late = new Promise(resolve => setTimeout(resolve, 4000)).then(() => caches.match(PAGE));
  return Promise.race([network.catch(() => caches.match(PAGE)), late.then(hit => hit || network)])
    .then(response => response || network);
}
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') { event.respondWith(page(request)); return; }
  event.respondWith(caches.match(request).then(hit => {
    const network = fresh(request);
    if (hit) { network.catch(() => {}); return hit; }
    return network;
  }));
});
