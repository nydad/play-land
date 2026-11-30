// Retired worker, published as acorn-guard/sw.js on the play land site (build.mjs copies it there).
// Acorn Guard v2.0 registered its own offline worker for /play-land/acorn-guard/ (cache 'acorn-guard-v2').
// The site now has one worker at its root (../sw.js). On the next update check this copy replaces the old
// worker: it deletes the old caches, removes its own registration and reloads the game pages it controls
// once, so they come back under the root worker. It has no fetch handler: requests go to the network.
//
// No reload loop: it never claims a page, so it only reloads pages the old worker controlled, and once it
// has unregistered, no page loads under it again. A page that registers this file itself (an old copy of
// the v2.0 page) is not reloaded; this copy just removes itself again.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('acorn-guard-')).map(key => caches.delete(key)));
    await self.registration.unregister();
    const pages = await self.clients.matchAll({ type: 'window' });
    await Promise.all(pages.map(client => Promise.resolve().then(() => client.navigate(client.url)).catch(() => null)));
  })());
});
