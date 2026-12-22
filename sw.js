// play land 4.0.0 · acorn-guard 4.0.0 · tuna-land 5.0.0 · ghost-slugger 7.1.0 · k-ipsi 2.0.0 · boom 1.0.0 · build b7d63df7eefa (hub/build.mjs)
// play land: one service worker for the hub and the games (scope ./, the site root).
// Pages are network first, so a new deploy reaches players at once; offline, after 4 s without an answer, or when
// the server answers with an error, the last copy opens. The site's other files come from the cache and are
// refreshed behind it. Installing stores the hub and every game, so after one online visit the installed app opens
// every game offline. A file that fails to download does not stop the install: later page loads fetch what is missing.
// Tuna Land's font (Google Fonts) is stored as it is fetched; offline with no copy the game uses its fallback.
const CACHE = 'play-land-v1';
// The site's files, filled in by build.mjs. A page is stored under its folder ('./acorn-guard/').
const PRECACHE = ["./","./apple-touch-icon.png","./hub.css?v=c5882dd1b0aa","./hub.js?v=6479999cefbd","./icon-192.png","./icon-512.png","./icon-maskable-192.png","./icon-maskable-512.png","./icon.svg","./manifest.webmanifest","./acorn-guard/","./acorn-guard/apple-touch-icon.png","./acorn-guard/icon-192.png","./acorn-guard/icon-512.png","./acorn-guard/icon.svg","./acorn-guard/Jua-OFL.txt","./acorn-guard/jua.woff2","./acorn-guard/logo.webp","./acorn-guard/manifest.webmanifest","./boom/","./boom/card.webp","./ghost-slugger/","./ghost-slugger/card.webp","./ghost-slugger/icon-16.png","./ghost-slugger/icon-180.png","./ghost-slugger/icon-192.png","./ghost-slugger/icon-32.png","./ghost-slugger/icon-512.png","./ghost-slugger/icon-mask-512.png","./ghost-slugger/manifest.webmanifest","./k-ipsi/","./k-ipsi/card.webp","./k-ipsi/game-321b7ea81228.css","./k-ipsi/game-7683678483a0.js","./tuna-land/","./tuna-land/apple-touch-icon.png","./tuna-land/icon-192.png","./tuna-land/icon-512.png","./tuna-land/icon.svg","./tuna-land/logo.webp","./tuna-land/manifest.webmanifest","./acorn-guard/assets/bot-BFJfNBPS.js","./acorn-guard/assets/index-BGz-XcS8.js","./acorn-guard/assets/index-ZGGBKpJX.css","./acorn-guard/assets/jua-hud-dGeJcCQt.woff2","./acorn-guard/assets/post-BB_aHe04.js","./acorn-guard/assets/three-jwp9scBv.js","./acorn-guard/assets/title-forest-C1V6Vemt.webp","./acorn-guard/assets/view-B1GmvU3f.js","./acorn-guard/assets/view-CV-nDu6J.css","./ghost-slugger/assets/altar.8f9c6bfc.webp","./ghost-slugger/assets/arcade.598f6772.webp","./ghost-slugger/assets/ballpark.8c8987b8.webp","./ghost-slugger/assets/bridge.00e789b0.webp","./ghost-slugger/assets/cages.7169bf8e.webp","./ghost-slugger/assets/dawn_city_jk.0c32b0aa.png","./ghost-slugger/assets/dawn_city.a7de3434.webp","./ghost-slugger/assets/dawn_gangsoe_jk.cf37953a.png","./ghost-slugger/assets/dawn_gangsoe.14cf1e8a.webp","./ghost-slugger/assets/dawn_jk.66fd57f6.png","./ghost-slugger/assets/dawn_sori_jk.fea29166.png","./ghost-slugger/assets/dawn_sori.668f0871.webp","./ghost-slugger/assets/dawn.8fa98dcb.webp","./ghost-slugger/assets/detour0.84daaab3.webp","./ghost-slugger/assets/east0.a13e7784.webp","./ghost-slugger/assets/east1.feaa9155.webp","./ghost-slugger/assets/east2.a33e69e1.webp","./ghost-slugger/assets/east3.26ff9587.webp","./ghost-slugger/assets/entries.de4b2e5d.png","./ghost-slugger/assets/face_bulgasari_map.05dfd151.png","./ghost-slugger/assets/face_bulgasari.f92b36a6.png","./ghost-slugger/assets/face_chasa_map.8e6dde70.png","./ghost-slugger/assets/face_chasa.b37a47a7.png","./ghost-slugger/assets/face_danbi_hud.34c0590c.png","./ghost-slugger/assets/face_danbi.6515a445.png","./ghost-slugger/assets/face_dueok_map.09e0fdc6.png","./ghost-slugger/assets/face_dueok.ecab6942.png","./ghost-slugger/assets/face_gangsoe_hud.a555e7f2.png","./ghost-slugger/assets/face_gangsoe.12b707fb.png","./ghost-slugger/assets/face_geumgang_map.b460e9d5.png","./ghost-slugger/assets/face_geumgang.600eaccf.png","./ghost-slugger/assets/face_heukbeom_map.e311f577.png","./ghost-slugger/assets/face_heukbeom.0ace099a.png","./ghost-slugger/assets/face_jangseung_map.5eef4bad.png","./ghost-slugger/assets/face_jangseung.e3990e79.png","./ghost-slugger/assets/face_oksajang_map.48017c51.png","./ghost-slugger/assets/face_oksajang.b461b59c.png","./ghost-slugger/assets/face_sori_hud.2b4d0b47.png","./ghost-slugger/assets/face_sori.7bff092f.png","./ghost-slugger/assets/face_taejin_hud.d28488a1.png","./ghost-slugger/assets/face_taejin.26f5b8ab.png","./ghost-slugger/assets/face_wolha_map.b968bf38.png","./ghost-slugger/assets/face_wolha.0889fe05.png","./ghost-slugger/assets/font_l.8314cfc9.png","./ghost-slugger/assets/font_m.d2372f9c.png","./ghost-slugger/assets/font_s.61fcd963.png","./ghost-slugger/assets/font_xl.885706e1.png","./ghost-slugger/assets/forest.253e1b4e.webp","./ghost-slugger/assets/logo_bar.ba266f42.png","./ghost-slugger/assets/logo_k0.bfa2f79e.png","./ghost-slugger/assets/logo_k1.ed279595.png","./ghost-slugger/assets/logo_k2.d338c547.png","./ghost-slugger/assets/logo_k3.17bf8b63.png","./ghost-slugger/assets/logo_k4.21a22a4d.png","./ghost-slugger/assets/logo_k5.44cc92f8.png","./ghost-slugger/assets/logo_s.fe7e3a35.png","./ghost-slugger/assets/logo_seal.05233858.png","./ghost-slugger/assets/logo.a52a9044.png","./ghost-slugger/assets/market.cf824a96.webp","./ghost-slugger/assets/name_danbi.222ca6b5.png","./ghost-slugger/assets/name_gangsoe.ffdc1008.png","./ghost-slugger/assets/name_sori.1ca4e919.png","./ghost-slugger/assets/name_taejin.fb9e76bc.png","./ghost-slugger/assets/nightmap.83f42c2e.webp","./ghost-slugger/assets/north0.5aa31454.webp","./ghost-slugger/assets/north1.2b98c26d.webp","./ghost-slugger/assets/north2.5289eb64.webp","./ghost-slugger/assets/north3.20262a65.webp","./ghost-slugger/assets/palace.3ce87e19.webp","./ghost-slugger/assets/poster.3e47fd81.webp","./ghost-slugger/assets/road0.9f436e2a.webp","./ghost-slugger/assets/road1.32f6e134.webp","./ghost-slugger/assets/roof.94a6fc6f.webp","./ghost-slugger/assets/sideways1.20499a58.webp","./ghost-slugger/assets/sideways2.7b4aa4fe.webp","./ghost-slugger/assets/sideways3.ba8896c7.webp","./ghost-slugger/assets/south0.6e6dbb20.webp","./ghost-slugger/assets/south1.a6512e20.webp","./ghost-slugger/assets/south2.7c112caa.webp","./ghost-slugger/assets/south3.ea38f23a.webp","./ghost-slugger/assets/sprites.f61f42ad.png","./ghost-slugger/assets/station.e66e3aef.webp","./ghost-slugger/assets/steps0.8935809f.webp","./ghost-slugger/assets/steps1.bb172b0c.webp","./ghost-slugger/assets/steps10.ed5d5c26.webp","./ghost-slugger/assets/steps11.77cc7d00.webp","./ghost-slugger/assets/steps12.51a83bc0.webp","./ghost-slugger/assets/steps2.524a303c.webp","./ghost-slugger/assets/steps3.031922da.webp","./ghost-slugger/assets/steps4.7abac846.webp","./ghost-slugger/assets/steps5.9bd260d9.webp","./ghost-slugger/assets/steps6.0f61f60c.webp","./ghost-slugger/assets/steps7.7b758c79.webp","./ghost-slugger/assets/steps8.c3e4ce76.webp","./ghost-slugger/assets/steps9.a35d5095.webp","./ghost-slugger/assets/storm0.d7ecc799.webp","./ghost-slugger/assets/storm1.c3df2d3b.webp","./ghost-slugger/assets/storm2.d331d7dd.webp","./ghost-slugger/assets/storm3.596f6b55.webp","./ghost-slugger/assets/story_ball.cf91ce03.webp","./ghost-slugger/assets/story_gangsoe_jk.6f93f68f.png","./ghost-slugger/assets/story_gangsoe.f92c1716.webp","./ghost-slugger/assets/story_gate.5c34ef1b.webp","./ghost-slugger/assets/story_homer_jk.6f182a93.png","./ghost-slugger/assets/story_homer.2a968d49.webp","./ghost-slugger/assets/story_jin_jk.24fd3903.png","./ghost-slugger/assets/story_jin.060da81a.webp","./ghost-slugger/assets/story_king_jk.af5a7d40.png","./ghost-slugger/assets/story_king_solo.6d073e21.webp","./ghost-slugger/assets/story_king.d104f1a2.webp","./ghost-slugger/assets/story_radio.f7935c34.webp","./ghost-slugger/assets/story_sori_jk.6ff224d3.png","./ghost-slugger/assets/story_sori.3e9d5fdd.webp","./ghost-slugger/assets/switchback1.4253d99c.webp","./ghost-slugger/assets/switchback3.9d0a6b79.webp","./ghost-slugger/assets/temple.ca3d65fc.webp","./ghost-slugger/assets/theend.2242c014.png","./ghost-slugger/assets/vista0.3d6e50b7.webp","./ghost-slugger/assets/vista1.d05b0d82.webp","./ghost-slugger/assets/vista2.a2adcdb6.webp","./ghost-slugger/assets/vista3.5125f181.webp","./ghost-slugger/assets/vista4.341c702f.webp","./ghost-slugger/assets/vista5.60175399.webp","./ghost-slugger/assets/warning.a77ec427.png","./k-ipsi/assets/after-8180ae358e82.webp","./k-ipsi/assets/buddy-5b007b9768fe.webp","./k-ipsi/assets/buddy2-d1fa887ed58d.webp","./k-ipsi/assets/buddy3-c13a490ef0ee.webp","./k-ipsi/assets/campus-ff23b40be19f.webp","./k-ipsi/assets/cards-0ea4fb343a72.webp","./k-ipsi/assets/cheer-3a89b9593259.webp","./k-ipsi/assets/crush-468f979e701a.webp","./k-ipsi/assets/daily-567037ca7199.webp","./k-ipsi/assets/dream-fe45d6ca8c60.webp","./k-ipsi/assets/family-34ce93ca7eb3.webp","./k-ipsi/assets/focus-805a0e071d08.webp","./k-ipsi/assets/Galmuri11-Bold-8643094f395a.woff2","./k-ipsi/assets/Galmuri11-f467d1b10e6b.woff2","./k-ipsi/assets/giggle-fc55b1ec0fdf.webp","./k-ipsi/assets/grown-8ac180a4274a.webp","./k-ipsi/assets/home-1afbe3548868.webp","./k-ipsi/assets/homefocus-039bb299a6ab.webp","./k-ipsi/assets/house-99f2ac6ceb63.webp","./k-ipsi/assets/icons-766f640486da.webp","./k-ipsi/assets/kids-6c2a5af27775.webp","./k-ipsi/assets/LICENSE.txt","./k-ipsi/assets/mini-boy1-1a4ef0095e13.webp","./k-ipsi/assets/mini-boy2-6f5e43523bd8.webp","./k-ipsi/assets/mini-boy3-aab4ce895cd7.webp","./k-ipsi/assets/mini-boy4-93079bad6a63.webp","./k-ipsi/assets/mini-girl1-f3c4bd6e42f0.webp","./k-ipsi/assets/mini-girl2-27a8900a2315.webp","./k-ipsi/assets/mini-girl3-21c1abdd15cd.webp","./k-ipsi/assets/mini-girl4-fec93bbe05d9.webp","./k-ipsi/assets/mini-parents-e0fb18d90caa.webp","./k-ipsi/assets/mini-parents2-4f594fdb197b.webp","./k-ipsi/assets/momdad1-f1311838de03.webp","./k-ipsi/assets/momdad2-446cf22bfed3.webp","./k-ipsi/assets/momdad3-4a6ceecbed79.webp","./k-ipsi/assets/momdad4-cb8a2e8390a4.webp","./k-ipsi/assets/momdad5-2f7b9f44f870.webp","./k-ipsi/assets/moments-78206bab8743.webp","./k-ipsi/assets/moments2-5ede8045c0fd.webp","./k-ipsi/assets/moments3-8041a5d45f9b.webp","./k-ipsi/assets/moments4-465b8cc25a3a.webp","./k-ipsi/assets/outing-b338e3091cf0.webp","./k-ipsi/assets/people1-b2f8004543a9.webp","./k-ipsi/assets/people2-72afb74fcb20.webp","./k-ipsi/assets/people3-32a6090795d4.webp","./k-ipsi/assets/phone-914201c3ed15.webp","./k-ipsi/assets/places-7261f466a0d5.webp","./k-ipsi/assets/proud-411bc7861ca4.webp","./k-ipsi/assets/quiet-6610ba5224cb.webp","./k-ipsi/assets/regions-e16c356ed4ec.webp","./k-ipsi/assets/rooms-00da70097cc5.webp","./k-ipsi/assets/season-1844766ff086.webp","./k-ipsi/assets/sleepy-eaa3e027a75d.webp","./k-ipsi/assets/startled-767ebb6f3881.webp","./k-ipsi/assets/sulky-ffd2a6b632d5.webp","./k-ipsi/assets/teachers-305b890cb91b.webp","./k-ipsi/assets/title-2a3689451461.webp","./k-ipsi/assets/town-154518140464.webp","./k-ipsi/assets/uneasy-767f6172037d.webp","./k-ipsi/assets/works-3300973b9c97.webp","./k-ipsi/assets/years-cea221209de3.webp"];
const SCOPE = new URL('./', self.location).href;
const APK = new URL('./apk/', self.location).href;
const FONTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const TIMEOUT = 4000;
const TOP_UP_EVERY = 60000;

// Downloads the files into the cache one by one. One that fails (a 404, a dropped connection) is skipped and its
// old copy, if any, stays: one bad file never costs the whole offline copy. A redirected answer is not stored
// (served for a page it would fail).
function store(paths) {
  return caches.open(CACHE).then(cache => Promise.all(paths.map(path => fetch(new Request(path, { cache: 'no-cache' }))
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
