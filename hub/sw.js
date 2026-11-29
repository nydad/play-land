// play land: one service worker for the hub and both games (scope ./, the site root).
// Pages are network first, so a new deploy reaches players at once; offline, or after 4 s without an answer,
// the last copy opens. The site's other files come from the cache and are refreshed behind it. Installing
// stores the hub and both games, so after one online visit the installed app opens every game offline.
// Tuna Land's font (Google Fonts) is stored as it is fetched; offline with no copy the game uses its fallback.
const CACHE = 'play-land-v1';
// The site's files, filled in by build.mjs. A page is stored under its folder ('./acorn-guard/').
const PRECACHE = ['./'];
const SCOPE = new URL('./', self.location).href;
const APK = new URL('./apk/', self.location).href;
const FONTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const TIMEOUT = 4000;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll(PRECACHE.map(path => new Request(path, { cache: 'no-cache' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith('play-land-') && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

// Fetches and stores a copy of a good answer. The copy is taken before the page reads the body.
function fetchAndStore(request, key) {
  const network = fetch(request);
  const stored = network.then(response => {
    if (response.status !== 200 && response.type !== 'opaque') return;
    const copy = response.clone();
    return caches.open(CACHE).then(cache => cache.put(key, copy));
  }).catch(() => {});
  return [network, stored];
}

// One copy per page whatever the query: '…/acorn-guard/?nosave' opens the stored '…/acorn-guard/'.
function page(event, url) {
  const key = url.origin + url.pathname.replace(/index\.html$/, '');
  const [network, stored] = fetchAndStore(event.request, key);
  event.waitUntil(stored);
  const cached = () => caches.match(key);
  const late = new Promise(resolve => setTimeout(resolve, TIMEOUT)).then(cached);
  return Promise.race([network.catch(cached), late.then(hit => hit || network)]).then(response => response || network);
}

function file(event) {
  const [network, stored] = fetchAndStore(event.request, event.request);
  event.waitUntil(stored);
  return caches.match(event.request).then(hit => hit || network);
}

// Offline with no stored stylesheet: an empty one, so the game keeps its fallback font without an error.
function font(event, url) {
  const [network, stored] = fetchAndStore(event.request, event.request);
  event.waitUntil(stored);
  return caches.match(event.request).then(hit => hit || network.catch(error => {
    if (url.hostname === 'fonts.googleapis.com') return new Response('', { headers: { 'Content-Type': 'text/css' } });
    throw error;
  }));
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    // Only this site; never a worker script or an APK download.
    if (!url.href.startsWith(SCOPE) || url.href.startsWith(APK) || url.pathname.endsWith('/sw.js')) return;
    event.respondWith(request.mode === 'navigate' ? page(event, url) : file(event));
  } else if (FONTS.includes(url.hostname)) event.respondWith(font(event, url));
});
