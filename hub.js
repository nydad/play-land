// play land hub: the install section and the site's one service worker (sw.js).
const $ = id => document.getElementById(id);
const native = !!globalThis.Capacitor?.isNativePlatform?.();
const standalone = () => ['standalone', 'fullscreen', 'minimal-ui'].some(mode => matchMedia(`(display-mode: ${mode})`).matches)
  || navigator.standalone === true;
const section = $('install'), button = $('install-button'), status = $('installed');
let offer = null;

function say(text) {
  status.textContent = text;
  status.hidden = false;
}
function installedNow() {
  offer = null;
  button.hidden = true;
  say('설치했어요! 홈 화면의 play land 아이콘으로 열어요.');
}

if (native) section.hidden = true; // the Android app: already installed
else if (standalone()) {
  // Opened from the home screen: nothing left to install.
  $('install-lead').hidden = true;
  section.querySelector('.ways').hidden = true;
  say('설치한 앱으로 열었어요.');
} else {
  // The way for the phone in hand: the iPhone steps on iPhone and iPad (iPadOS says Macintosh, with touch), the
  // APK on Android. A computer shows both.
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  section.querySelector('.ways .iphone').hidden = /Android/.test(ua);
  section.querySelector('.ways .apk').hidden = ios;
}

// Chrome and Samsung Internet offer the install prompt when the site is installable; the button shows it.
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  if (native || standalone()) return;
  offer = event;
  button.hidden = false;
});
button.addEventListener('click', async () => {
  const shown = offer;
  if (!shown) return;
  offer = null;
  button.hidden = true;
  shown.prompt();
  const choice = await shown.userChoice.catch(() => null);
  if (choice?.outcome === 'accepted') installedNow();
});
window.addEventListener('appinstalled', installedNow);

// One worker for the hub and both games (scope ./). On https, and on localhost for the site tests;
// never inside the Android app, whose files are on the phone.
const secure = location.protocol === 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
if ('serviceWorker' in navigator && secure && !native) {
  const register = () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
    // Acorn Guard v2.0 put its own worker at ./acorn-guard/. The site serves a retiring copy there
    // (acorn-guard-sw.js): an update check lets it delete the old caches and step aside for this one.
    const old = new URL('./acorn-guard/', location.href).href;
    navigator.serviceWorker.getRegistrations()
      .then(list => Promise.all(list.filter(r => r.scope === old).map(r => r.update())))
      .catch(() => {});
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register);
}
