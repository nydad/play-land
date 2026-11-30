// Vite supplies the complete list of content-hashed chunks and images for this build.
const BUILD = 'dev';
const ASSETS = [];
const CACHE = 'acorn-guard-' + BUILD;
const CORE = ['./', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png',
  './apple-touch-icon.png', './logo.webp', './jua.woff2', ...ASSETS];
const PAGE = new URL('./', self.location).href;
const immutable = new Set(ASSETS.map(path => new URL(path, self.location).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE.map(url => new Request(url,{cache:'reload'})))));
});
self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([
    self.registration.navigationPreload?.enable(),
    caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('acorn-guard-') && key !== CACHE).map(key => caches.delete(key)))),
  ]).then(() => self.clients.claim()));
});

function refresh(event, key, network) {
  event.waitUntil(network.then(async response => {
    if (!response.ok || response.redirected) return;
    const copy=response.clone(), cache=await caches.open(CACHE), etag=response.headers.get('etag');
    if (!etag || (await cache.match(key))?.headers.get('etag')!==etag) await cache.put(key,copy);
  }).catch(()=>{}));
}
self.addEventListener('fetch', event => {
  const request=event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (immutable.has(request.url)) {
    event.respondWith(caches.match(request).then(hit => hit || fetch(request)));
    return;
  }
  const nav=request.mode==='navigate', key=nav ? PAGE : request;
  const network=nav && event.preloadResponse ? event.preloadResponse.then(r=>r || fetch(request)) : fetch(request);
  refresh(event,key,network);
  if (!nav) {
    event.respondWith(caches.match(key).then(hit=>hit || network));
    return;
  }
  const answer=network.then(r=>r.ok ? r : caches.match(key).then(hit=>hit || r));
  const late=new Promise(resolve=>setTimeout(resolve,4000)).then(()=>caches.match(key));
  event.respondWith(Promise.race([answer.catch(()=>caches.match(key)),late]).then(r=>r || answer));
});
