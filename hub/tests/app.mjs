// play land Android app check, without an emulator. Opens app-dist/ (npm run app) the way the app's WebView does:
// at https://localhost/, every request answered from that folder like Capacitor's local server (a path whose
// last part has no '.' gets the hub's index.html), and window.Capacitor.isNativePlatform() true before any page
// script, as the app's bridge sets it. Checks the files (no apk/, no service worker, no og.jpg), the hub (cards
// link each game's index.html, the install section hidden), the three games from local files with their saves in
// localStorage, '← play land' and the back button's JavaScript (ESCAPE_JS and HUB_JS from MainActivity.java),
// Tuna Land's share link, no service worker (also without the bridge), and that no page logs an error.
// Usage (from hub/): npm run app && npm run test:app      (AG_CHROMIUM=<path> for a preinstalled Chromium)
// No server: Playwright answers the requests itself.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { launch } from '../scripts/browser.mjs';

const hub = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const dist = path.join(hub, 'app-dist');
const APP = 'https://localhost/';
const PUBLIC_TUNA = 'https://nydad.github.io/play-land/tuna-land/';
const TYPES = {
  '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
  '.woff2': 'font/woff2', '.txt': 'text/plain',
};

const filesUnder = (dir, prefix = '') => readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory()
  ? filesUnder(path.join(dir, entry.name), prefix + entry.name + '/') : [prefix + entry.name]);

let fails = 0;
function check(name, ok, detail = '') {
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail === '' ? '' : ' — ' + detail}`);
}
async function section(name, run) {
  console.log(`\n# ${name}`);
  try { await run(); }
  catch (error) { check(`${name}: ran to the end`, false, error.message.split('\n')[0]); }
}

if (!existsSync(path.join(dist, 'index.html'))) {
  console.error('No app-dist/: run npm run app first.');
  process.exit(1);
}
// The back button's JavaScript, as the app runs it.
const activity = readFileSync(path.join(hub, 'android/app/src/main/java/io/github/nydad/playland/MainActivity.java'), 'utf8');
const javaString = name => {
  const found = activity.match(new RegExp(`static final String ${name} =\\s*("(?:[^"\\\\]|\\\\.)*");`));
  if (!found) throw new Error(`MainActivity.java: no ${name}`);
  return JSON.parse(found[1]);
};
const ESCAPE_JS = javaString('ESCAPE_JS');
const HUB_JS = javaString('HUB_JS');

// Capacitor's WebViewLocalServer: '/' and any path whose last segment has no '.' (html5mode) answer with
// the start page; other paths are files from the web folder, or 404.
async function localServer(route) {
  const url = new URL(route.request().url());
  let file = decodeURIComponent(url.pathname);
  if (file === '/' || !(file.split('/').filter(Boolean).pop() ?? '').includes('.')) file = '/index.html';
  const full = path.join(dist, file);
  const body = full.startsWith(dist + path.sep) ? await readFile(full).catch(() => null) : null;
  if (!body) return route.fulfill({ status: 404, body: '' });
  return route.fulfill({ status: 200, contentType: TYPES[path.extname(full)] || 'application/octet-stream', body });
}

const browser = await launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
const IGNORED = [/AudioContext encountered an error from the audio device/];
async function context(name, { bridge = true, ignore = [] } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: 'reduce' });
  if (bridge) await ctx.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true }; });
  await ctx.route(/^https:\/\/localhost\//, localServer);
  // Tuna Land asks Google Fonts for its font: an empty stylesheet (its fallback font), never the internet.
  await ctx.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, route => route.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  ctx.on('page', page => {
    page.setDefaultTimeout(60000);
    page.on('pageerror', error => errors.push(`${name} [pageerror] ${error.message}`));
    page.on('console', message => {
      if (message.type() === 'error' && ![...IGNORED, ...ignore].some(rule => rule.test(message.text())))
        errors.push(`${name} [console] ${message.text()} (${message.location().url})`);
    });
  });
  return ctx;
}
const workers = page => page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).map(r => r.scope));
// 3.8.0: 2부 (봄숲 이야기) is the title's big button; 1부's 새로 시작 and 이어 하기 sit behind '지난 이야기 · 겨울 곳간'.
const acornWinter = page => page.getByRole('button', { name: /^지난 이야기 · 겨울 곳간/ });
const acornTitle = page => acornWinter(page).waitFor({ timeout: 180000 });
const acornKept = async page => {
  await acornTitle(page);
  const kept = (await acornWinter(page).textContent()).includes('이어 하기');
  await acornWinter(page).click();
  await page.getByRole('button', { name: /^이어 하기/ }).waitFor({ timeout: 180000 });
  return kept;
};
const tunaReady = page => page.waitForFunction(() => document.getElementById('btn-start')?.disabled === false, null, { timeout: 180000 });
const hubButton = page => page.getByRole('button', { name: '← play land' });
const swooshTitle = page => page.waitForFunction(() => window.__swoosh?.state === 'title', null, { timeout: 180000 });
// The back button pressed once (the game's Escape key), or twice within 1.5 s (back to the hub).
const backOnce = page => page.evaluate(ESCAPE_JS);
async function backTwice(page) {
  await page.evaluate(HUB_JS);
  await page.waitForURL(APP, { timeout: 30000 });
}
const onHub = async page => page.url() === APP && (await page.title()) === 'play land';
async function openGame(page, name, url) {
  await page.getByRole('link', { name: `${name} 플레이` }).click();
  await page.waitForURL(url);
}

try {
  await section('app files', async () => {
    const files = filesUnder(dist);
    for (const file of ['index.html', 'hub.js', 'hub.css', 'icon.svg', 'acorn-guard/index.html', 'acorn-guard/jua.woff2',
      'acorn-guard/logo.webp', 'tuna-land/index.html', 'tuna-land/logo.webp', 'swoosh-otter/index.html', 'swoosh-otter/logo.webp'])
      check(`app-dist/${file}`, files.includes(file));
    check('no apk/, no service worker, no .nojekyll, no og.jpg',
      !files.some(file => file.startsWith('apk/') || file.endsWith('sw.js') || file === '.nojekyll' || file.endsWith('og.jpg')),
      files.filter(file => /^apk\/|sw\.js$|^\.nojekyll$|og\.jpg$/.test(file)).join());
    const html = readFileSync(path.join(dist, 'index.html'), 'utf8');
    check('hub page: the install section starts hidden', /<section id="install" class="install" hidden/.test(html));
    check('hub page: no {{token}} left', !/\{\{\w+\}\}/.test(html));
    check('귀문타자 is site only: no ghost-slugger/ folder, no card (the APK is not rebuilt with it yet)',
      !files.some(file => file.startsWith('ghost-slugger/')) && !html.includes('ghost-slugger'));
  });

  const ctx = await context('app');
  const page = await ctx.newPage();

  await section('hub', async () => {
    await page.goto(APP);
    check("the start page is the hub, titled 'play land'", await onHub(page));
    await page.waitForFunction(() => [...document.images].every(img => img.complete && img.naturalWidth > 0));
    const links = await page.$$eval('.game a.play', list => list.map(a => a.href));
    check('플레이 links each game\'s index.html', links.join() === `${APP}acorn-guard/index.html,${APP}tuna-land/index.html,${APP}swoosh-otter/index.html`, links.join());
    check('the install section is hidden', !await page.locator('#install').isVisible());
    check('no service worker', (await workers(page)).length === 0);
  });

  await section('도토리 수비대', async () => {
    await page.goto(APP);
    await openGame(page, '도토리 수비대 2', `${APP}acorn-guard/index.html`);
    await acornTitle(page);
    check('opens from local files: title screen with ← play land', await hubButton(page).isVisible());
    await acornWinter(page).click();
    await page.getByRole('button', { name: '새로 시작' }).click();
    check('a new run saves to localStorage', !!await page.waitForFunction(() => localStorage.getItem('acorn-guard-save-v1'), null, { timeout: 60000 }));
    await backOnce(page);
    await page.getByRole('button', { name: '계속하기' }).waitFor();
    check('back once: the pause menu, with ← play land', await hubButton(page).isVisible());
    await backTwice(page);
    check('back twice: the hub', await onHub(page));
    await openGame(page, '도토리 수비대 2', `${APP}acorn-guard/index.html`);
    check('the run is kept: 이어 하기', await acornKept(page));
    await page.getByRole('button', { name: /^이어 하기/ }).click();
    await delay(2000);
    await backTwice(page);
    check('back twice during play (no menu open): the hub', await onHub(page));
    await openGame(page, '도토리 수비대 2', `${APP}acorn-guard/index.html`);
    check('still 이어 하기', await acornKept(page));
    check('no service worker', (await workers(page)).length === 0);
  });

  await section('참치랜드', async () => {
    await page.goto(APP);
    await openGame(page, '참치랜드', `${APP}tuna-land/index.html`);
    await tunaReady(page);
    check('opens from local files: start screen with ← play land', await page.locator('#start .hub-back').isVisible());
    await backTwice(page);
    check('back twice on the start screen: the hub', await onHub(page));
    await openGame(page, '참치랜드', `${APP}tuna-land/index.html`);
    await tunaReady(page);
    check('no camp was started', (await page.textContent('#btn-start')) === '캠프 열기');
    await page.click('#btn-start');
    await page.waitForFunction(() => !document.body.classList.contains('prestart'));
    await delay(1500);
    await backOnce(page);
    await page.locator('#menu').waitFor({ state: 'visible' });
    check('back once: the menu, with ← play land', await page.locator('#menu .hub-back').isVisible());
    await backTwice(page);
    check('back twice: the hub', await onHub(page));
    await openGame(page, '참치랜드', `${APP}tuna-land/index.html`);
    await tunaReady(page);
    const start = await page.textContent('#btn-start');
    check('the camp is kept in localStorage: 이어서 장사하기', start.includes('이어서') && !!await page.evaluate(() => localStorage.getItem('tuna-camp-save-v1')), start);
    check('no service worker', (await workers(page)).length === 0);
    // 기록 자랑하기 from the first stage card, as tuna-land/tests/pages.mjs does it (clipboard instead of the share sheet).
    await page.click('#btn-start');
    await page.waitForFunction(() => window.tunaDock?.game?.started);
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.__copied = text; } }, configurable: true });
      window.tunaDock.game.stats.festTime = 780;
      window.tunaDock.game.showStageCardFor(1);
    });
    await page.locator('#finale .share-btn').click();
    await page.waitForFunction(() => window.__copied);
    const link = (await page.evaluate(() => window.__copied)).split('\n')[1] || '';
    check('기록 자랑하기 links the public site, not https://localhost', link.startsWith(PUBLIC_TUNA + '#r='), link.slice(0, 70));
  });

  await section('슝달 썰매', async () => {
    await page.goto(APP);
    await openGame(page, '슝달 썰매', `${APP}swoosh-otter/index.html`);
    await swooshTitle(page);
    check('opens from local files: title screen with ← play land', await page.locator('#title .hub-back').isVisible());
    await page.click('#btn-play');
    await page.locator('#hud').waitFor({ state: 'visible' });
    await page.keyboard.down('ArrowRight');
    await delay(400);
    await page.keyboard.up('ArrowRight');
    await page.waitForFunction(() => window.__swoosh.run?.rider.state === 'ride');
    await backOnce(page);
    await page.locator('#pause').waitFor({ state: 'visible' });
    check('back once: the pause menu, with ← play land', await page.locator('#pause .hub-back').isVisible());
    await backTwice(page);
    check('back twice: the hub', await onHub(page));
    await openGame(page, '슝달 썰매', `${APP}swoosh-otter/index.html`);
    await swooshTitle(page);
    check('the save is kept in localStorage', (await page.evaluate(() => JSON.parse(localStorage.getItem('swoosh-otter-save-v1') || 'null')))?.plays === 1);
    check('no service worker', (await workers(page)).length === 0);
  });
  await ctx.close();

  // If the bridge ever failed to load, the app copy still has no worker to register and the install section stays hidden.
  await section('without the bridge', async () => {
    const ctx = await context('no-bridge', { bridge: false, ignore: [/bad HTTP response code \(404\) was received when fetching the script/] });
    const page = await ctx.newPage();
    await page.goto(APP);
    check('the install section is still hidden', !await page.locator('#install').isVisible());
    await page.goto(`${APP}acorn-guard/index.html?nosave`);
    await acornTitle(page);
    await page.goto(`${APP}tuna-land/index.html?nosave`);
    await tunaReady(page);
    await page.goto(`${APP}swoosh-otter/index.html`);
    await swooshTitle(page);
    await delay(1000);
    check('no page could register a service worker', (await workers(page)).length === 0);
    await ctx.close();
  });

  check('no page logged an error', errors.length === 0, errors.slice(0, 8).join(' | '));
} catch (error) {
  check('app check ran to the end', false, error.stack || error.message);
} finally {
  await browser.close();
}
console.log(fails ? `\nFAIL ${fails}` : '\nPASS');
process.exitCode = fails ? 1 : 0;
