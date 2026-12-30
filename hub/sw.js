// play land: one service worker for the hub and the games (scope ./, the site root).
// Pages are network first, so a new deploy reaches players at once; offline, after 4 s without an answer, or when
// the server answers with an error, the last copy opens. The site's other files come from the cache and are
// refreshed behind it. Installing stores the hub and every game, so after one online visit the installed app opens
// every game offline. A file that fails to download does not stop the install: later page loads fetch what is missing.
// Tuna Land's font (Google Fonts) is stored as it is fetched; offline with no copy the game uses its fallback.
const CACHE = 'play-land-v1';
// The site's files, filled in by build.mjs. A page is stored under its folder ('./acorn-guard/').
const PRECACHE = ['./'];
const SCOPE = new URL('./', self.location).href;
// Direct links to unlisted games stay independent of the hub's offline cache.
const GAME_DIRS = new Set(PRECACHE.filter(p => p !== './' && p.endsWith('/')).map(p => p.slice(2, -1)));
const FONTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const TIMEOUT = 4000;
const TOP_UP_EVERY = 60000;

// Downloads files into the cache in the background. One that fails (a 404, a dropped connection) is skipped and its
// old copy, if any, stays: one bad file never costs the whole offline copy. A redirected answer is not stored
// (served for a page it would fail). Keep this background batch below
// interactive requests when someone starts a race during first installation.
function store(paths) {
  return caches.open(CACHE).then(cache => Promise.all(paths.map(path => fetch(new Request(path, { cache: 'no-cache', priority: 'low' }))
    .then(response => response.ok && !response.redirected ? cache.put(path, response) : null)
    .catch(() => null))));
}
// After an install that missed some files: fetches the listed files the cache still lacks (at most once a minute).
let toppedUp = 0;
function topUp() {
  if (Date.now() - toppedUp < TOP_UP_EVERY) return Promise.resolve();
  toppedUp = Date.now();
  return caches.open(CACHE)
    .then(cache => Promise.all(PRECACHE.map(path => cache.match(path).then(hit => hit ? null : path))))
    .then(missing => store(missing.filter(Boolean)))
    .catch(() => {});
}
// Drops stored copies of this site's files that the list no longer has (an old hub.css?v=…), but only when every
// listed file is stored: after an install that missed some, the last working copy stays.
async function tidy() {
  const cache = await caches.open(CACHE);
  const listed = new Set(PRECACHE.map(path => new URL(path, SCOPE).href));
  const requests = await cache.keys();
  const have = new Set(requests.map(request => request.url));
  if ([...listed].some(url => !have.has(url))) return;
  await Promise.all(requests.filter(request => request.url.startsWith(SCOPE) && !listed.has(request.url))
    .map(request => cache.delete(request)));
}

self.addEventListener('install', event => {
  // An open game may still request its old view or bot chunk. Retire those URLs in activate,
  // after the previous worker's clients have closed.
  event.waitUntil(store(PRECACHE));
});
self.addEventListener('activate', event => {
  if (self.registration.navigationPreload) event.waitUntil(self.registration.navigationPreload.enable());
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith('play-land-') && key !== CACHE).map(key => caches.delete(key))))
    .then(tidy)
    .catch(() => {})
    .then(() => self.clients.claim()));
});

// Fetches and stores a copy of a good answer. The copy is taken before the page reads the body.
const cacheable = response => response.status === 200 || response.type === 'opaque';
function fetchAndStore(request, key, preload, accept = cacheable) {
  const network = preload ? preload.then(r => r || fetch(request)) : fetch(request);
  const stored = network.then(response => {
    if (!accept(response)) return;
    const copy = response.clone();
    return caches.open(CACHE).then(async cache => {
      const etag=response.headers.get('etag');
      if (!etag || (await cache.match(key))?.headers.get('etag')!==etag) await cache.put(key, copy);
      else copy.body?.cancel().catch(() => {});
    });
  }).catch(() => {});
  return [network, stored];
}

// One copy per page whatever the query: '…/acorn-guard/?nosave' opens the stored '…/acorn-guard/'.
function page(event, url) {
  const key = url.origin + url.pathname.replace(/index\.html$/, '');
  const [network, stored] = fetchAndStore(event.request, key, event.preloadResponse);
  event.waitUntil(stored.then(topUp));
  const cached = () => caches.match(key);
  // A server error (the host is down) opens the stored copy too, when there is one. Redirects pass through.
  const answer = network.then(response => response.ok || response.type === 'opaqueredirect' ? response
    : cached().then(hit => hit || response));
  const late = new Promise(resolve => setTimeout(resolve, TIMEOUT)).then(cached);
  return Promise.race([answer.catch(cached), late.then(hit => hit || answer)]).then(response => response || answer);
}

function file(event) {
  // A change to an Acorn Guard chunk changes its URL. Install has already fetched these files.
  if (event.request.url.startsWith(SCOPE + 'acorn-guard/assets/')) {
    return caches.open(CACHE).then(async cache=>{
      const hit=await cache.match(event.request);
      if (hit) return hit;
      const [network, stored] = fetchAndStore(event.request, event.request, null, response => response.ok);
      event.waitUntil(stored);
      return network;
    });
  }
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

// HTMLAudioElement streams MP3s as single byte ranges, even on first play.
// An already stored full response can serve those requests while offline.
// Keep partial responses out of the cache and leave all other games alone.
async function flightMusic(request, range) {
  const hit = await caches.match(request.url);
  if (!hit || hit.status !== 200) return fetch(request);
  const media = await hit.blob();
  const n = media.size;
  const start = range[1] ? Number(range[1]) : Math.max(0, n - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(n - 1, Number(range[2])) : n - 1;
  if (start > end || start >= n) {
    return new Response(null, {status: 416, headers: {'Content-Range': 'bytes */' + n}});
  }
  return new Response(media.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes',
      'Content-Length': String(end - start + 1),
      'Content-Range': 'bytes ' + start + '-' + end + '/' + n,
    },
  });
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.headers.has('range')) {
    if (url.href.startsWith(SCOPE + 'snow-rush/assets/wing-') && url.pathname.endsWith('.mp3')) {
      const range = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get('range'));
      if (range && (range[1] || range[2])) event.respondWith(flightMusic(request, range));
    }
    return;
  }
  if (url.origin === self.location.origin) {
    if (!url.href.startsWith(SCOPE) || url.pathname.endsWith('/sw.js')) return;
    const path = url.pathname.slice(new URL(SCOPE).pathname.length);
    if (path.includes('/') && !GAME_DIRS.has(path.split('/')[0])) return;
    event.respondWith(request.mode === 'navigate' ? page(event, url) : file(event));
  } else if (FONTS.includes(url.hostname)) event.respondWith(font(event, url));
});
