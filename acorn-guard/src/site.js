// The play land site (GitHub Pages): ../hub/build.mjs builds this game with PLAY_LAND_SITE=1 into the
// site's acorn-guard/ folder. There one service worker at the hub (../sw.js) serves the hub and both games,
// and the title and pause screens offer a way back to the hub. The standalone build (Firebase, APK) keeps
// its own worker (public/sw.js) and has no hub.
export const PLAY_LAND = typeof __PLAY_LAND__ === 'boolean' && __PLAY_LAND__;
export const HUB_URL = '../';
// The private one-stage trial (data/hoard.js): a build of its own (TRIAL=hoard, vite.config.js), or ?trial=hoard on the dev server. It opens straight
// on the stage, saves nothing and installs no worker; no other build can reach it.
export const TRIAL = (typeof __TRIAL__ === 'boolean' && __TRIAL__) || (!!import.meta.env?.DEV && new URLSearchParams(location.search).get('trial') === 'hoard');

// On https, and on localhost for the site tests; never inside the Android app (main.js checks that).
export function registerSiteWorker() {
  const sw = navigator.serviceWorker;
  if (location.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return;
  sw.register(HUB_URL + 'sw.js').catch(() => {});
  // v2.0 installed its own worker for this folder. The site now serves a retiring copy at ./sw.js
  // (hub/acorn-guard-sw.js): an update check lets it delete the old caches and step aside for the hub's.
  sw.getRegistration('./').then(old => {
    if (old?.scope === new URL('./', location.href).href) return old.update();
  }).catch(() => {});
}
