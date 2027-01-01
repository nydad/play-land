// play land 4.0.0 · tuna-land 5.0.0 · wing-dive 2.3.0 · acorn-guard 5.2.0 · build 3b94c872a903 (hub/build.mjs)
// play land: one service worker for the hub and the games (scope ./, the site root).
// Pages are network first, so a new deploy reaches players at once; offline, after 4 s without an answer, or when
// the server answers with an error, the last copy opens. The site's other files come from the cache and are
// refreshed behind it. Installing stores the hub and every game, so after one online visit the installed app opens
// every game offline. A file that fails to download does not stop the install: later page loads fetch what is missing.
// Tuna Land's font (Google Fonts) is stored as it is fetched; offline with no copy the game uses its fallback.
const CACHE = 'play-land-v1';
// The site's files, filled in by build.mjs. A page is stored under its folder ('./acorn-guard/').
const PRECACHE = ["./","./apple-touch-icon.png","./hub.css?v=717be3c652da","./hub.js?v=6479999cefbd","./icon-192.png","./icon-512.png","./icon-maskable-192.png","./icon-maskable-512.png","./icon.svg","./manifest.webmanifest","./acorn-guard/","./acorn-guard/apple-touch-icon.png","./acorn-guard/Hahmlet-OFL.txt","./acorn-guard/IBMPlexSansKR-OFL.txt","./acorn-guard/icon-192.png","./acorn-guard/icon-512.png","./acorn-guard/icon.svg","./acorn-guard/Jua-OFL.txt","./acorn-guard/jua.woff2","./acorn-guard/logo.webp","./acorn-guard/manifest.webmanifest","./tuna-land/","./tuna-land/apple-touch-icon.png","./tuna-land/icon-192.png","./tuna-land/icon-512.png","./tuna-land/icon.svg","./tuna-land/logo.webp","./tuna-land/manifest.webmanifest","./wing-dive/","./wing-dive/card.webp","./wing-dive/game-fc1323b32d95.js","./wing-dive/LICENSES.txt","./wing-dive/ui-5de670dc63cf.css","./acorn-guard/assets/barn-BC5oOFku.webp","./acorn-guard/assets/bot-BZPjC6ZF.js","./acorn-guard/assets/faces-CXOzoGKg.webp","./acorn-guard/assets/hero-96n4m27D.webp","./acorn-guard/assets/hero-DiIVymqw.webp","./acorn-guard/assets/index-GIRfRr-3.css","./acorn-guard/assets/index-tMjHvL4W.js","./acorn-guard/assets/items-BlKrdKY4.webp","./acorn-guard/assets/jua-hud-dGeJcCQt.woff2","./acorn-guard/assets/post-CATGQPry.js","./acorn-guard/assets/stage-1-CS1uAnfY.webp","./acorn-guard/assets/stage-1-locked-COeK4Ozz.webp","./acorn-guard/assets/stage-2-CNy3kD09.webp","./acorn-guard/assets/stage-2-locked-CsgZ58X5.webp","./acorn-guard/assets/stage-3-CCLtZc2y.webp","./acorn-guard/assets/stage-3-locked-BtXz9oOg.webp","./acorn-guard/assets/stage-4-DkwuyvIU.webp","./acorn-guard/assets/stage-4-locked-9HflvlEz.webp","./acorn-guard/assets/stage-5-CxiUILgY.webp","./acorn-guard/assets/stage-5-locked-Dn2YTjmP.webp","./acorn-guard/assets/text-500-DK1wyVEN.woff2","./acorn-guard/assets/text-700-DJsvEWuF.woff2","./acorn-guard/assets/three-BgE30wbL.js","./acorn-guard/assets/title-700-Cfj1juYM.woff2","./acorn-guard/assets/title-forest-C1V6Vemt.webp","./acorn-guard/assets/view-CV-nDu6J.css","./acorn-guard/assets/view-jryot5lL.js","./wing-dive/assets/anton.woff2","./wing-dive/assets/debris.webp","./wing-dive/assets/exit-tall.webp","./wing-dive/assets/exit-wide.webp","./wing-dive/assets/himalaya.webp","./wing-dive/assets/icon.svg","./wing-dive/assets/kr-e720c6277e85.otf","./wing-dive/assets/line-knife-da7d087ad3b8.webp","./wing-dive/assets/line-mesa-30c54b2343ec.webp","./wing-dive/assets/line-towers-df462cb105b1.webp","./wing-dive/assets/newyork.webp","./wing-dive/assets/night.webp","./wing-dive/assets/numbers.woff2","./wing-dive/assets/pasture.webp","./wing-dive/assets/peak.webp","./wing-dive/assets/relief-0-fcda2f4fc99b.bin","./wing-dive/assets/relief-1-793b3020afec.bin","./wing-dive/assets/relief-2-088ce2c38171.bin","./wing-dive/assets/relief-3-91b2610040c3.bin","./wing-dive/assets/relief-4-72e62909a05f.bin","./wing-dive/assets/relief-5-d721860938b5.bin","./wing-dive/assets/relief-6-2b8fd3370f9e.bin","./wing-dive/assets/relief-7-aa6c6216dca3.bin","./wing-dive/assets/strata.webp","./wing-dive/assets/sydney.webp","./wing-dive/assets/wing-canyon.webp","./wing-dive/assets/wing-fjord.webp","./wing-dive/assets/wing-maple.webp","./wing-dive/assets/wing-pilot-base-0.webp","./wing-dive/assets/wing-pilot-base-1.webp","./wing-dive/assets/wing-pilot-base-2.webp","./wing-dive/assets/wing-pilot-base-3.webp","./wing-dive/assets/wing-pilot-base-4.webp","./wing-dive/assets/wing-pilot-base-5.webp","./wing-dive/assets/wing-pilot-flight-0.webp","./wing-dive/assets/wing-pilot-flight-1.webp","./wing-dive/assets/wing-pilot-flight-2.webp","./wing-dive/assets/wing-pilot-flight-3.webp","./wing-dive/assets/wing-pilot-flight-4.webp","./wing-dive/assets/wing-pilot-flight-5.webp","./wing-dive/assets/wing-pilot-kit-0.webp","./wing-dive/assets/wing-pilot-kit-1.webp","./wing-dive/assets/wing-pilot-kit-2.webp","./wing-dive/assets/wing-pilot-kit-3.webp","./wing-dive/assets/wing-pilot-kit-4.webp","./wing-dive/assets/wing-pilot-kit-5.webp","./wing-dive/assets/wing-polarlight.mp3","./wing-dive/assets/wing-redshift.mp3","./wing-dive/assets/wing-site-0-43c5dd05131e.webp","./wing-dive/assets/wing-site-1-8dd90af2768a.webp","./wing-dive/assets/wing-site-2-fe0ce7094d46.webp","./wing-dive/assets/wing-site-3-4796257061ce.webp","./wing-dive/assets/wing-site-4-3b6dd0a9e873.webp","./wing-dive/assets/wing-site-5-e7343f8aac7b.webp","./wing-dive/assets/wing-site-6-3e2d42a04230.webp","./wing-dive/assets/wing-site-7-6367a0fe258f.webp","./wing-dive/assets/wing-slipstream.mp3","./wing-dive/assets/wing-terrain-forest.webp","./wing-dive/assets/wing-terrain-granite.webp","./wing-dive/assets/wing-terrain-town.webp"];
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
    if (url.href.startsWith(SCOPE + 'wing-dive/assets/wing-') && url.pathname.endsWith('.mp3')) {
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
