// play land site check. Serves ../site-dist (npm run site) under /play-land/ on port 5303 and checks, in
// headless Chromium: the hub and its cards, the manifest and its icons, the root service worker on
// localhost, the hub and its games with the network cut after one online visit, a server error and a
// missing file, the retirement of Acorn Guard v2.0's own worker (with no reload loop), the back-to-hub
// buttons in every game (and Tuna Land's menu on a landscape phone) and none in the
// standalone Acorn Guard build, the install steps per phone, and that no page logs an error.
// Usage (from hub/): npm run site && npm test
//   PORT=5303           the server's port
//   STANDALONE=<dir>    a standalone Acorn Guard build to check (default: one is built into a temp folder)
//   AG_CHROMIUM=<path>  a Chromium to use instead of Playwright's own
import { wingAssets } from '../scripts/wing-assets.mjs';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { launch } from '../scripts/browser.mjs';
import { startServer } from './serve.mjs';

const root = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const dist = path.join(root, 'site-dist');
const port = Number(process.env.PORT) || 5303;
const BASE = '/play-land/';
const packageVersion = game => JSON.parse(readFileSync(path.join(root, game, 'package.json'), 'utf8')).version;
// The versions the site was built with (sw.js's first line): each game's package.json version, unless PLAY_LAND_KEEP
// kept a live game as it is (deploy-pages.sh --web-only).
const builtHeader = existsSync(path.join(dist, 'sw.js')) ? readFileSync(path.join(dist, 'sw.js'), 'utf8').split('\n')[0] : '';
const versionOf = game => builtHeader.match(new RegExp(` · ${game} ([0-9][^ ]*) `))?.[1];
// Independently check the public list and its order, including builds made from a larger live site.
const SITE_GAMES = [...builtHeader.matchAll(/ · ([a-z][a-z0-9-]*) [0-9]+\.[^ ]*(?= )/g)].map(m => m[1]);
const OWN_GAMES = ['tuna-land', 'wing-dive', 'acorn-guard'];
const UNLISTED = ['ghost-slugger', 'k-ipsi', 'yuga'];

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
// Polls fn until it returns something truthy (pages may be navigating in between).
async function poll(fn, timeout = 30000) {
  const end = Date.now() + timeout;
  for (;;) {
    try { const value = await fn(); if (value) return value; } catch { /* navigating */ }
    if (Date.now() > end) return null;
    await delay(250);
  }
}

// --- the standalone Acorn Guard build, for the "no hub button there" check
let standalone = process.env.STANDALONE ? path.resolve(process.env.STANDALONE) : null;
let temp = null;
if (!existsSync(path.join(dist, 'index.html'))) {
  console.error('No site-dist/: run npm run site first.');
  process.exit(1);
}
if (!standalone) {
  temp = mkdtempSync(path.join(os.tmpdir(), 'play-land-standalone-'));
  standalone = temp;
  console.log('Building the standalone Acorn Guard into ' + temp);
  const vite = path.join(root, 'acorn-guard', 'node_modules', 'vite', 'bin', 'vite.js');
  const env = { ...process.env };
  delete env.PLAY_LAND_SITE;
  const run = spawnSync(process.execPath, [vite, 'build', '--outDir', temp, '--emptyOutDir', '--logLevel', 'warn'],
    { cwd: path.join(root, 'acorn-guard'), stdio: 'inherit', env });
  if (run.status !== 0) { console.error('Standalone build failed'); process.exit(1); }
}

const site = await startServer({ port, mounts: { [BASE]: dist, '/standalone/': standalone } });
const base = site.origin + BASE;
const browser = await launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

const errors = [];
const IGNORED = [/AudioContext encountered an error from the audio device/];
const PHONES = {
  android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
};
async function context(name, { fonts = true, userAgent, ignore = [] } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: 'reduce', ...(userAgent && { userAgent }) });
  // Tuna Land asks Google Fonts for its font: an empty stylesheet (its fallback font), never the internet.
  if (fonts) await ctx.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, route => route.fulfill({ status: 200, contentType: 'text/css', body: '' }));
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
const stored = page => page.evaluate(async () => (await caches.has('play-land-v1'))
  ? (await (await caches.open('play-land-v1')).keys()).map(r => new URL(r.url).pathname + new URL(r.url).search) : []);
const workers = page => page.evaluate(async () => ({
  scopes: (await navigator.serviceWorker.getRegistrations()).map(r => r.scope),
  caches: await caches.keys(),
  controller: navigator.serviceWorker.controller?.scriptURL ?? null,
}));
const byRoot = async page => (await workers(page)).controller === base + 'sw.js';
const imagesLoaded = page => page.waitForFunction(() => [...document.images].every(img => img.complete && img.naturalWidth > 0), null, { timeout: 30000 });
// 3.8.0: 2부 (봄숲 이야기) is the title's big button; 1부's 새로 시작 and 이어 하기 sit behind '지난 이야기 · 겨울 곳간'.
const acornWinter = page => page.getByRole('button', { name: /^지난 이야기 · 겨울 곳간/ });
const acornTitle = page => acornWinter(page).waitFor({ timeout: 180000 });
const tunaReady = page => page.waitForFunction(() => document.getElementById('btn-start')?.disabled === false, null, { timeout: 180000 });
const hubButton = page => page.getByRole('button', { name: '← play land' });
async function wingSite(page, index) {
  await page.locator('#choose').click();
  await imagesLoaded(page);
  const button = page.locator(`[data-site="${index}"]`);
  const site = {
    name: await button.locator('b').textContent(),
    altitude: await button.locator('em').textContent(),
    available: await page.locator('[data-site]:enabled').count(),
  };
  await button.click();
  return site;
}
// Check the selected summit against the takeoff screen after the renderer's first frame.
async function wingReady(page, { name, altitude }, view) {
  await page.locator('#play').click();
  await page.locator('#game[data-state="ready"] #jump, #panel[data-kind="fault"]').waitFor();
  if (await page.locator('#game[data-state="fault"]').isVisible())
    throw Error(`${name}: ${await page.locator('#panel-title').textContent()} (${await page.locator('#stage').textContent()})`);
  check(`${name}: ready at the cliff in ${view} view`, await page.locator('#scene').isVisible()
    && await page.locator('#edge-name').textContent() === name && await page.locator('#edge-alt').textContent() === altitude
    && await page.locator(`#hud[data-view="${view}"] #jump`).isVisible());
}

try {
  await section('site files', async () => {
    for (const game of OWN_GAMES) {
      const html = readFileSync(path.join(dist, game, 'index.html'), 'utf8');
      check(`${game} page: the hub's manifest, iPhone icon and name`, html.includes('rel="manifest" href="../manifest.webmanifest"')
        && html.includes('rel="apple-touch-icon" href="../apple-touch-icon.png"') && html.includes('name="apple-mobile-web-app-title" content="play land"'));
    }
    check('acorn-guard/sw.js is the retiring copy (hub/acorn-guard-sw.js)', readFileSync(path.join(dist, 'acorn-guard', 'sw.js'), 'utf8')
      === readFileSync(path.join(root, 'hub', 'acorn-guard-sw.js'), 'utf8'));
    const sw = readFileSync(path.join(dist, 'sw.js'), 'utf8');
    check("sw.js: cache play-land-v1 and the site's file list", /const CACHE = 'play-land-v1';/.test(sw) && /const PRECACHE = \["\.\/",/.test(sw));
    check('sw.js: a build hash of the stored files on its first line', /^\/\/ play land .* · build [0-9a-f]{12} /.test(sw));
    check('the worker lists exactly three public games in order', SITE_GAMES.join() === OWN_GAMES.join(), SITE_GAMES.join());
    for (const game of OWN_GAMES) {
      const built = !process.env.PLAY_LAND_KEEP || game === (process.env.PLAY_LAND_GAME || 'wing-dive');
      const planned = built ? packageVersion(game) : readFileSync(path.join(process.env.PLAY_LAND_KEEP, 'sw.js'), 'utf8')
        .split('\n')[0].match(new RegExp(` · ${game} ([0-9][^ ]*) `))?.[1];
      check(`sw.js: ${game} at its ${built ? 'package' : 'live'} version`, planned && versionOf(game) === planned, builtHeader);
    }
    const hubPage = readFileSync(path.join(dist, 'index.html'), 'utf8');
    const linked = ['hub.css', 'hub.js'].map(name => hubPage.match(new RegExp(`"\\./(${name.replace('.', '\\.')}\\?v=[0-9a-f]{12})"`))?.[1]);
    check('the hub links hub.css and hub.js by content (?v=), and the worker stores those addresses',
      linked.every(url => url && sw.includes(`"./${url}"`)) && !/"\.\/hub\.(css|js)"/.test(sw), linked.join());
    check('.nojekyll', existsSync(path.join(dist, '.nojekyll')));
    const listed = JSON.parse(sw.match(/^const PRECACHE = (.*);$/m)[1]);
    const diveFiles = listed.filter(url => url.startsWith('./wing-dive/'));
    const divePage = readFileSync(path.join(dist, 'wing-dive', 'index.html'), 'utf8');
    const diveLinks = [...divePage.matchAll(/(?:src|href)="((?:game|ui)-[0-9a-f]{12}\.(?:js|css))"/g)].map(m => m[1]);
    const required = ['', 'card.webp', ...diveLinks, ...wingAssets(dist)].map(file => './wing-dive/' + file);
    if (!process.env.PLAY_LAND_KEEP || process.env.PLAY_LAND_GAME === 'wing-dive') {
      check('all eight terrain and lead pilot files use content hashes',
        diveFiles.filter(url => /\/relief-\d-[0-9a-f]{12}\.bin$/.test(url)).length === 8);
    }
    const missing = required.filter(file => !diveFiles.includes(file));
    const extra = diveFiles.filter(file => !required.includes(file));
    check('윙다이브 stores only the site build, terrain, suits, sound and licenses',
      divePage.includes('class="hub-back" href="../"') && diveLinks.length === 2 && !missing.length && !extra.length
      && !existsSync(path.join(dist, 'wing-dive', 'WingDive.html')), JSON.stringify({ missing, extra }));
    const manifest = readFileSync(path.join(dist, 'manifest.webmanifest'), 'utf8');
    check('unlisted games stay out of hub cards and metadata', !/고스트 슬러거|학부모 1회차|육아 1회차|ghost-slugger|k-ipsi|yuga|snow-rush|스노우 러시/.test(hubPage + manifest));
    check('offline list contains only hub files and the three listed games', listed.every(entry => {
      const file = entry.slice(2);
      return entry.startsWith('./') && (!file.includes('/') || OWN_GAMES.includes(file.split('/')[0]));
    }));
    const dirs = readdirSync(dist, {withFileTypes: true}).filter(entry => entry.isDirectory()).map(entry => entry.name);
    const direct = process.env.PLAY_LAND_KEEP && UNLISTED.includes(process.env.PLAY_LAND_GAME) ? [process.env.PLAY_LAND_GAME] : [];
    check('no extra game directories packaged', dirs.filter(d => d !== 'apk').sort().join() === [...OWN_GAMES, ...direct].sort().join(), dirs.join());
    for (const game of direct) {
      check('explicit direct-link deployment includes its own files', ['index.html', 'card.webp', 'assets'].every(file =>
        existsSync(path.join(dist, game, file))) && (game !== 'yuga' || existsSync(path.join(dist, game, 'scenes.html'))));
    }
  });

  const ctx = await context('main');
  const page = await ctx.newPage();

  await section('hub', async () => {
    const res = await page.goto(base);
    check('the hub answers 200 at /play-land/', res.status() === 200, String(res.status()));
    check("the page is titled 'play land'", (await page.title()) === 'play land');
    await imagesLoaded(page);
    const cards = await page.$$eval('.game', list => list.map(card => ({
      name: card.querySelector('h2')?.firstChild?.textContent.trim(),
      en: card.querySelector('h2 .en')?.textContent ?? null,
      line: card.querySelector('.line')?.textContent,
      version: card.querySelector('.version')?.textContent,
      play: card.querySelector('a.play')?.href,
      playText: card.querySelector('a.play')?.textContent,
      image: card.querySelector('.banner img')?.naturalWidth,
    })));
    check('three playable cards only', cards.length === OWN_GAMES.length, JSON.stringify(cards.map(c => c.name)));
    const want = [
      ['참치랜드', 'tuna-land'], ['윙다이브', 'wing-dive'], ['도토리 수비대 2', 'acorn-guard'],
    ];
    want.forEach(([name, game], i) => {
      const card = cards[i] || {};
      check(`${name} card: name, one line, version v${versionOf(game)}, thumbnail`,
        card.name === name && !!card.line && card.version === 'v' + versionOf(game) && card.image > 0, JSON.stringify(card));
      check(`${name} card: 플레이 goes to ./${game}/`, card.play === base + game + '/' && card.playText === '플레이', card.play);
    });
    check('윙다이브 card: English name and simulation category', cards[1]?.en === 'WING DIVE'
      && await page.locator('.wing-dive .meta span').first().textContent() === '3D 윙슈트 시뮬레이션');
    const banner = await page.$eval('.wing-dive .banner', el => {
      const img = el.querySelector('img').getBoundingClientRect(); // inside the banner's bottom border
      return { w: el.clientWidth, h: el.clientHeight, iw: img.width, ih: img.height };
    });
    check('윙다이브 card: its key art fills the banner', Math.abs(banner.w / banner.h - 2) < 0.05
      && Math.abs(banner.iw - banner.w) < 1 && Math.abs(banner.ih - banner.h) < 1, JSON.stringify(banner));
    const install = await page.evaluate(() => ({
      section: document.getElementById('install').checkVisibility(),
      button: !document.getElementById('install-button').checkVisibility(),
      iphone: document.querySelector('.ways .iphone')?.textContent,
      apk: document.querySelector('.ways .apk a')?.href,
      shown: [...document.querySelectorAll('.ways li')].filter(li => li.checkVisibility()).map(li => li.className),
      offline: document.querySelector('.install .offline')?.textContent,
    }));
    check('install section: no 앱 설치 button without an install prompt', install.section && install.button, JSON.stringify(install));
    check('install section: iPhone hint, APK link, offline note (a computer shows both ways)',
      /공유/.test(install.iphone) && /홈 화면에 추가/.test(install.iphone) && install.apk === base + 'apk/play-land.apk' && !!install.offline
      && install.shown.join() === 'iphone,apk', install.shown.join());
    if (existsSync(path.join(dist, 'apk', 'play-land.apk'))) {
      const size = await page.textContent('.ways .apk .size');
      const res = await page.request.head(base + 'apk/play-land.apk');
      check('the APK in the build: its size on the hub, the link answers 200', /^\d+(\.\d)?MB$/.test(size) && res.status() === 200, `${size} ${res.status()}`);
    } else check('no APK in the build: the link has no size', (await page.textContent('.ways .apk .size')) === '');
    // every card keeps its 플레이 button whole at any width (720-723 px once cut the third card's off)
    const cut = [];
    for (const width of [320, 360, 390, 600, 719, 720, 721, 722, 723, 724, 800, 1000, 1024, 1179, 1180, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const bad = await page.$$eval('.game', list => list.filter((card, index) => {
        const box = card.getBoundingClientRect(), play = card.querySelector('a.play').getBoundingClientRect();
        const columns = innerWidth >= 1180 ? 3 : innerWidth >= 720 ? 2 : 1;
        const prev = list[index - 1]?.getBoundingClientRect();
        const ordered = !prev || (index % columns === 0 ? box.top > prev.bottom : box.left > prev.right && box.top === prev.top);
        return !ordered || box.left < 0 || box.right > innerWidth || play.bottom > box.bottom - 2 || play.right > box.right - 2;
      }).map(card => card.className));
      if (bad.length) cut.push(`${width}: ${bad.join(', ')}`);
    }
    await page.setViewportSize({ width: 360, height: 740 });
    check('cards keep their order and whole 플레이 button from 320 to 1440 px', !cut.length, cut.join(' | '));
  });

  await section('manifest and icons', async () => {
    const url = await page.$eval('link[rel="manifest"]', link => link.href);
    const manifest = await page.evaluate(async href => {
      const res = await fetch(href);
      return { type: res.headers.get('content-type'), json: await res.json() };
    }, url);
    const m = manifest.json;
    check('manifest: name and short_name play land, display standalone',
      m.name === 'play land' && m.short_name === 'play land' && m.display === 'standalone', JSON.stringify({ name: m.name, short_name: m.short_name, display: m.display }));
    check('manifest: start_url, scope and id are the hub', [m.start_url, m.scope, m.id].every(u => new URL(u, url).href === base));
    check('manifest: theme and background colours', /^#[0-9a-f]{6}$/i.test(m.theme_color) && /^#[0-9a-f]{6}$/i.test(m.background_color));
    const icons = [];
    for (const purpose of ['any', 'maskable']) for (const size of [192, 512]) {
      const icon = m.icons.find(i => i.purpose === purpose && i.sizes === `${size}x${size}`);
      icons.push({ purpose, size, src: icon && new URL(icon.src, url).href });
    }
    const touch = await page.$eval('link[rel="apple-touch-icon"]', link => link.href);
    icons.push({ purpose: 'apple-touch-icon', size: 180, src: touch });
    for (const icon of icons) {
      const got = icon.src && await page.evaluate(async src => {
        const img = new Image();
        img.src = src;
        await img.decode();
        return [img.naturalWidth, img.naturalHeight];
      }, icon.src).catch(() => null);
      check(`icon ${icon.purpose} ${icon.size}: loads at ${icon.size}×${icon.size}`, !!got && got[0] === icon.size && got[1] === icon.size, `${icon.src} ${got}`);
    }
  });

  await section('root service worker', async () => {
    const scope = await page.evaluate(() => navigator.serviceWorker.ready.then(r => r.scope));
    check('the root worker registers on localhost, scope /play-land/', scope === base, scope);
    check('the root worker controls the hub', !!await poll(() => byRoot(page)));
    const state = await workers(page);
    check('caches: only play-land-v1', state.caches.length === 1 && state.caches[0] === 'play-land-v1', state.caches.join());
    const have = await stored(page);
    const hubFiles = (await page.$$eval('link[rel="stylesheet"], script[src]', list => list.map(n => n.href || n.src)))
      .map(url => new URL(url).pathname + new URL(url).search);
    const need = ['', 'manifest.webmanifest', 'icon-192.png', 'acorn-guard/', 'acorn-guard/jua.woff2', 'acorn-guard/logo.webp',
      'tuna-land/', 'tuna-land/logo.webp', 'wing-dive/', 'wing-dive/card.webp']
      .map(p => BASE + p).concat(hubFiles);
    check('installing stored the hub (its hub.css?v= and hub.js?v=) and every game', hubFiles.length === 2
      && need.every(p => have.includes(p)), need.filter(p => !have.includes(p)).join());
    const sw = readFileSync(path.join(dist, 'sw.js'), 'utf8');
    check('no unlisted game files stored', !have.some(p => UNLISTED.some(name => p.startsWith(BASE + name + '/'))));
    const diveListed = JSON.parse(sw.match(/^const PRECACHE = (.*);$/m)[1]).filter(v => v.startsWith('./wing-dive/'));
    check('installing stored every listed 윙다이브 file', diveListed.length > 0 && diveListed.every(v => have.includes(BASE + v.slice(2))));
    check('nothing stored from apk/, no worker script, no og.jpg', !have.some(p => p.startsWith(BASE + 'apk/') || p.endsWith('/sw.js') || p.endsWith('og.jpg')));
  });

  // The games were never opened online: the install's copies alone must be enough.
  await section('network cut after one online visit', async () => {
    site.down = true;
    await ctx.setOffline(true);
    try {
      await page.goto(base);
      await imagesLoaded(page);
      check('hub opens offline with its cards', (await page.locator('.game').count()) === SITE_GAMES.length);
      await page.goto(base + 'acorn-guard/');
      await acornTitle(page);
      const acorn = await page.evaluate(async () => {
        await document.fonts.ready;
        return { logo: document.querySelector('.ag-logo-img')?.naturalWidth > 0, font: document.fonts.check('20px Jua') };
      });
      check('도토리 수비대 opens offline (title, logo, font)', acorn.logo && acorn.font, JSON.stringify(acorn));
      await page.goto(base + 'tuna-land/');
      await tunaReady(page);
      check('참치랜드 opens offline (start button, logo)', await page.evaluate(() => document.body.classList.contains('has-logo')));
      await page.goto(base);
      await page.locator('.wing-dive .play').click();
      await page.waitForURL(base + 'wing-dive/');
      const first = await wingSite(page, 1);
      check('eight jump sites and their previews open offline', first.available === 8);
      await page.locator('#kits').click();
      await imagesLoaded(page);
      check('six wingsuits are immediately wearable offline', await page.locator('[data-kit]:enabled').count() === 6);
      await page.locator('[data-kit="2"]').click();
      await page.locator('#ok').click();
      await page.locator('#title #settings').click();
      await page.locator('[data-key="music"]').click();
      await page.locator('[data-gain="0.65"]').click();
      await page.locator('#ok').click();
      await page.locator('#views [data-view="first"]').click();
      check('title offers helmet and quarter views', await page.locator('#views [data-view="first"][aria-pressed=true]').isVisible()
        && await page.locator('#views [data-view="quarter"][aria-pressed=false]').isVisible());
      await wingReady(page, first, 'first');
      await page.locator('#jump').click();
      await page.locator('#game[data-state="flying"] #hud[data-phase="flight"] #deploy').waitFor();
      await page.waitForFunction(() => Number(document.querySelector('#velocity').textContent) > 60);
      check('the pilot accelerates and clears the cliff offline', await page.locator('#velocity').isVisible()
        && Number((await page.locator('#clearance').textContent()).replace(/,/g, '')) > 10);
      await page.locator('#camera').click();
      await page.locator('#hud[data-view="quarter"] #deploy').click();
      await page.locator('#hud[data-phase="opening"]').waitFor();
      await page.locator('#hud[data-phase="canopy"]').waitFor();
      check('quarter view follows the deployed parachute', await page.locator('#hud[data-view="quarter"]').isVisible()
        && await page.locator('#deploy').isHidden());
      await page.locator('#pause').click();
      await page.locator('#panel [data-view="first"]').click();
      check('pause shows the flight path and lets the pilot switch views',
        await page.locator('#game[data-state="paused"] #map').isVisible()
        && await page.locator('#panel [data-view="first"][aria-pressed=true]').isVisible());
      await page.locator('#resume').click();
      await page.locator('#game[data-state="flying"] #hud[data-phase="canopy"][data-view="first"]').waitFor();
      await page.locator('#pause').click();
      await page.locator('#home').click();
      await page.locator('#game[data-state="title"] #play').waitFor();
      const reload = await page.reload();
      check('offline reload restores the summit and view', reload?.fromServiceWorker()
        && await page.locator('#summit').textContent() === first.name
        && await page.locator('#views [data-view="first"][aria-pressed=true]').isVisible());
      await page.locator('#kits').click();
      check('윙다이브 remembers the chosen wingsuit offline', await page.locator('[data-kit="2"][aria-pressed=true]').isVisible());
      await page.locator('#ok').click();
      await page.locator('#title #settings').click();
      check('flight sensitivity and music survive a reload', await page.locator('[data-gain="0.65"][aria-pressed=true]').isVisible()
        && await page.locator('[data-key="music"][aria-checked=true]').isVisible());
      await page.locator('#ok').click();
      const next = await wingSite(page, 3);
      await wingReady(page, next, 'first');
      await page.locator('#jump').click();
      await page.locator('#hud[data-phase="flight"] #deploy').waitFor();
      const stick = await page.locator('#stick').boundingBox();
      const x = stick.x + stick.width / 2, y = stick.y + stick.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + stick.width / 3, y);
      const moved = await page.locator('#thumb').boundingBox();
      await page.mouse.up();
      const released = await page.locator('#thumb').boundingBox();
      check('the stick moves and recenters in free flight on a second site', first.name !== next.name
        && moved.x + moved.width / 2 > x + 5 && Math.abs(released.x + released.width / 2 - x) < 1);
      const range = await page.evaluate(async () => {
        const r = await fetch('assets/wing-redshift.mp3', {headers: {Range: 'bytes=24-51'}});
        return [r.status, r.headers.get('content-range'), (await r.arrayBuffer()).byteLength];
      });
      check('offline soundtrack supports seeking', range[0] === 206 && range[1]?.startsWith('bytes 24-51/') && range[2] === 28, JSON.stringify(range));
      await page.locator('#pause').click();
      await page.locator('#home').click();
      await page.locator('.hub-back').click();
      await page.waitForURL(base);
      check('윙다이브 returns from flight to the hub', await page.locator('.wing-dive .play').isVisible());
    } finally {
      site.down = false;
      await ctx.setOffline(false);
    }
  });

  // Online, but the host answers with an error (GitHub Pages down): the stored copy opens instead of the error.
  await section('server error after one online visit', async () => {
    site.override(BASE, { status: 503, body: 'Service Unavailable' });
    try {
      const res = await page.goto(base);
      await imagesLoaded(page);
      check('a 503 for the hub opens the stored hub', res.status() === 200 && (await page.locator('.game').count()) === SITE_GAMES.length, String(res.status()));
    } finally {
      site.clearOverrides();
    }
  });

  await section('도토리 수비대: back to the hub', async () => {
    await page.goto(base);
    await page.getByRole('link', { name: '도토리 수비대 2 플레이' }).click();
    await page.waitForURL(base + 'acorn-guard/');
    await acornTitle(page);
    check('served by the root worker, no worker of its own', await byRoot(page) && !(await workers(page)).scopes.includes(base + 'acorn-guard/'));
    check('title screen: ← play land', await hubButton(page).isVisible());
    await hubButton(page).click();
    await page.waitForURL(base);
    await page.getByRole('link', { name: '도토리 수비대 2 플레이' }).click();
    await acornTitle(page);
    await acornWinter(page).click();
    await page.getByRole('button', { name: '새로 시작' }).click();
    await page.waitForFunction(() => localStorage.getItem('acorn-guard-save-v1'), null, { timeout: 180000 });
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: '계속하기' }).waitFor();
    check('pause menu: ← play land', await hubButton(page).isVisible());
    await hubButton(page).click();
    await page.waitForURL(base);
    check('← play land opens the hub', (await page.title()) === 'play land');
    await page.getByRole('link', { name: '도토리 수비대 2 플레이' }).click();
    await acornTitle(page);
    const kept = (await acornWinter(page).textContent()).includes('이어 하기');
    await acornWinter(page).click();
    await page.getByRole('button', { name: /^이어 하기/ }).waitFor({ timeout: 180000 });
    check('the run is kept: 이어 하기', kept);
  });

  await section('참치랜드: back to the hub', async () => {
    await page.goto(base);
    await page.getByRole('link', { name: '참치랜드 플레이' }).click();
    await page.waitForURL(base + 'tuna-land/');
    await tunaReady(page);
    check('served by the root worker', await byRoot(page));
    check('start screen: ← play land', await page.locator('#start .hub-back').isVisible());
    await page.locator('#start .hub-back').click();
    await page.waitForURL(base);
    await page.getByRole('link', { name: '참치랜드 플레이' }).click();
    await tunaReady(page);
    check('leaving from the start screen does not start a camp', (await page.textContent('#btn-start')) === '캠프 열기');
    await page.click('#btn-start');
    await page.waitForFunction(() => !document.body.classList.contains('prestart'));
    await delay(1500);
    await page.click('#btn-menu');
    await page.locator('#menu').waitFor({ state: 'visible' });
    check('menu: ← play land', await page.locator('#menu .hub-back').isVisible()
      && (await page.locator('#menu .hub-back').textContent()) === '← play land');
    // A landscape phone: the menu still fits without scrolling (tuna-land/src/css/menu.css aims at 844×390).
    await page.setViewportSize({ width: 844, height: 390 });
    // Software WebGL can spend seconds on a single frame after rotating a phone.
    await page.waitForFunction(() => innerWidth === 844 && innerHeight === 390, null, { timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    // Chromium can report the new viewport before it paints the landscape card.
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    const menuFit = () => page.evaluate(() => {
      const card = document.querySelector('#menu .card'), back = card.querySelector('.hub-back').getBoundingClientRect();
      const title = document.getElementById('menu-title').getBoundingClientRect();
      const fit = { scroll: card.scrollHeight, client: card.clientHeight, back: back.bottom <= innerHeight && back.top >= 0,
        clear: back.right < title.left || back.bottom < title.top || back.top > title.bottom };
      return { ...fit, ok: fit.scroll <= fit.client + 1 && fit.back && fit.clear };
    });
    // The rotated layout can take a few frames to settle under a software renderer.
    const fit = await poll(async () => { const f = await menuFit(); return f.ok && f; }, 120000) || await menuFit();
    check('menu on a landscape phone (844×390): fits without scrolling, ← play land beside the title', fit.ok, JSON.stringify(fit));
    await page.setViewportSize({ width: 360, height: 740 });
    await delay(500);
    await page.locator('#menu .hub-back').click();
    await page.waitForURL(base);
    check('← play land opens the hub', (await page.title()) === 'play land');
    await page.getByRole('link', { name: '참치랜드 플레이' }).click();
    await tunaReady(page);
    const start = await page.textContent('#btn-start');
    check('the camp is kept: 이어서 장사하기', start.includes('이어서'), start);
  });

  // Release the running Tuna Land WebGL tab before testing a clean installation.
  // Otherwise software rendering is shared between two unrelated game loops.
  await ctx.close();

  await section('윙다이브: direct link on a fresh device', async () => {
    const direct = await context('wing-direct');
    try {
      const tab = await direct.newPage();
      await tab.goto(base + 'wing-dive/');
      const ready = await poll(() => byRoot(tab));
      const w = await workers(tab);
      check('윙다이브 registers the hub worker from its own URL', ready && w.scopes.length === 1 && w.scopes[0] === base, JSON.stringify(w));
      site.down = true;
      await direct.setOffline(true);
      const reply = await tab.reload();
      const summit = await wingSite(tab, 7);
      await tab.locator('#views [data-view="quarter"]').click();
      await wingReady(tab, summit, 'quarter');
      const wind = await tab.locator('#edge-wind').textContent();
      if (await tab.locator('#guide').count())
        check('offline terrain includes the matching lead pilot', await tab.locator('#guide').isVisible());
      check('direct link shows the last site and wind entirely offline', reply?.fromServiceWorker()
        && /\d+(\.\d+)? m\/s/.test(wind), wind);
    } finally {
      site.down = false;
      await direct.close();
    }
  });

  await section('install section', async () => {
    // Chrome's install prompt, stood in for by an event with the same shape.
    let ctx = await context('install-prompt');
    let page = await ctx.newPage();
    await page.goto(base);
    await page.evaluate(() => {
      const offer = new Event('beforeinstallprompt', { cancelable: true });
      offer.prompt = () => { window.prompted = true; return Promise.resolve(); };
      offer.userChoice = Promise.resolve({ outcome: 'accepted', platform: 'web' });
      window.dispatchEvent(offer);
    });
    const button = page.getByRole('button', { name: '앱 설치' });
    check('an install prompt shows the 앱 설치 button', await button.isVisible());
    await button.click();
    await page.locator('#installed').waitFor({ state: 'visible' });
    check('앱 설치 opens the prompt, then says it is installed', await page.evaluate(() => window.prompted)
      && /설치했어요/.test(await page.textContent('#installed')) && !await button.isVisible());
    await ctx.close();

    // Opened from the home screen (display-mode: standalone).
    ctx = await context('install-standalone');
    await ctx.addInitScript(() => {
      const real = window.matchMedia.bind(window);
      window.matchMedia = query => /display-mode:\s*standalone/.test(query)
        ? { matches: true, media: query, addEventListener() {}, removeEventListener() {} } : real(query);
    });
    page = await ctx.newPage();
    await page.goto(base);
    await page.evaluate(() => window.dispatchEvent(new Event('beforeinstallprompt', { cancelable: true })));
    check('installed app: no 앱 설치 button or install steps, says it is installed',
      !await page.getByRole('button', { name: '앱 설치' }).isVisible() && !await page.locator('.ways').isVisible()
      && /설치한 앱/.test(await page.textContent('#installed')));
    await ctx.close();

    // The way for the phone in hand: no iPhone steps on Android, no APK on an iPhone.
    for (const [phone, want] of [['android', 'apk'], ['iphone', 'iphone']]) {
      ctx = await context('install-' + phone, { userAgent: PHONES[phone] });
      page = await ctx.newPage();
      await page.goto(base);
      const shown = await page.$$eval('.ways li', list => list.filter(li => li.checkVisibility()).map(li => li.className));
      check(`${phone}: only the ${want === 'apk' ? 'APK link' : 'iPhone steps'} in the install section`, shown.join() === want, shown.join());
      await ctx.close();
    }

    // Inside the Android app (Capacitor): no install section, no service worker anywhere.
    ctx = await context('android-app');
    await ctx.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true }; });
    page = await ctx.newPage();
    await page.goto(base);
    check('Android app: the install section is hidden', !await page.locator('#install').isVisible());
    await page.goto(base + 'acorn-guard/');
    await acornTitle(page);
    await page.goto(base + 'tuna-land/');
    await tunaReady(page);
    await delay(1000);
    check('Android app: neither the hub nor the games register a worker', (await workers(page)).scopes.length === 0);
    await ctx.close();
  });

  // --- Acorn Guard v2.0's own worker (cache acorn-guard-v2, scope acorn-guard/) meets the new site.
  const OLD_PAGE = '<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><title>도토리 수비대 v2.0</title>'
    + '<p>v2.0</p><script>navigator.serviceWorker.register("./sw.js")</script>';
  const OLD_SW = `const CACHE = 'acorn-guard-v2';
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./'])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put('./', copy)); return r; })
    .catch(() => caches.match('./')));
});`;
  async function oldSite(page, cache) {
    site.override(BASE + 'acorn-guard/', { body: OLD_PAGE, type: 'text/html; charset=utf-8', cache });
    site.override(BASE + 'acorn-guard/sw.js', { body: OLD_SW, type: 'text/javascript' });
    await page.goto(base + 'acorn-guard/');
    const ready = await poll(async () => { const s = await workers(page); return s.controller && s.caches.includes('acorn-guard-v2') && s; });
    site.clearOverrides();
    if (!ready) throw new Error('the old worker did not install');
    return ready;
  }
  const retired = page => poll(async () => {
    const s = await workers(page);
    // unregister() finishes before the retiring worker navigates its clients.
    // Start the quiet interval only once this page has lost that controller.
    return !s.scopes.includes(base + 'acorn-guard/') && !s.controller?.startsWith(base + 'acorn-guard/')
      && !s.caches.some(name => name.startsWith('acorn-guard-')) && s;
  }, 40000);
  function countLoads(page) {
    const loads = [];
    page.on('framenavigated', frame => { if (frame === page.mainFrame()) loads.push(frame.url()); });
    return loads;
  }
  async function noLoop(name, loads) {
    const before = loads.length;
    await delay(5000);
    check(`${name}: at most one reload, then quiet (no loop)`, loads.length === before && loads.length <= 2, `${loads.length} loads`);
  }

  await section('retiring v2.0: straight into the game', async () => {
    const ctx = await context('retire-game', { fonts: false });
    const page = await ctx.newPage();
    await oldSite(page);
    const loads = countLoads(page);
    await page.goto(base + 'acorn-guard/');
    const after = await retired(page);
    check('old registration gone, acorn-guard-v2 deleted', !!after, JSON.stringify(after));
    check('the game comes back under the root worker', !!await poll(() => byRoot(page), 40000));
    await noLoop('game', loads);
    await acornTitle(page);
    await ctx.close();
  });

  await section('retiring v2.0: an old page still fresh in the HTTP cache', async () => {
    const ctx = await context('retire-stale', { fonts: false });
    const page = await ctx.newPage();
    await oldSite(page, 'max-age=600');
    await page.goto('about:blank');
    const loads = countLoads(page);
    await page.goto(base + 'acorn-guard/');
    const after = await retired(page);
    check('old registration gone, acorn-guard-v2 deleted', !!after, JSON.stringify(after));
    await noLoop('stale page', loads);
    await ctx.close();
  });

  await section('retiring v2.0: through the hub', async () => {
    const ctx = await context('retire-hub', { fonts: false });
    const page = await ctx.newPage();
    await oldSite(page);
    const loads = countLoads(page);
    await page.goto(base);
    const after = await retired(page);
    check('the hub retires the old worker before the game is opened', !!after, JSON.stringify(after));
    await noLoop('hub', loads);
    await page.getByRole('link', { name: '도토리 수비대 2 플레이' }).click();
    await acornTitle(page);
    check('the game opens under the root worker', !!await poll(() => byRoot(page), 40000));
    await ctx.close();
  });

  // A deploy with one file missing (or a connection dropped on the way): the worker still installs with the rest,
  // and a later page load fetches the missing file.
  await section('one missing file does not stop the install', async () => {
    const ctx = await context('missing-file');
    const page = await ctx.newPage();
    const missing = BASE + 'tuna-land/icon.svg';
    site.override(missing, { status: 404, body: 'not found' });
    try {
      await page.goto(base);
      check('the root worker installs and takes the hub anyway', !!await poll(() => byRoot(page)));
      const have = await stored(page);
      check('the hub and the games are stored, the missing file is not',
        [BASE, ...OWN_GAMES.map(game => BASE + game + '/')].every(p => have.includes(p)) && !have.includes(missing), `${have.length} files`);
    } finally {
      site.clearOverrides();
    }
    await page.reload();
    check('the next page load fetches the missing file', !!await poll(async () => (await stored(page)).includes(missing), 20000));
    await ctx.close();
  });

  await section('standalone 도토리 수비대 build: no hub button, its own worker only on https', async () => {
    const ctx = await context('standalone', { fonts: false });
    const page = await ctx.newPage();
    await page.goto(site.origin + '/standalone/?nosave');
    await acornTitle(page);
    check('title screen: no ← play land', (await hubButton(page).count()) === 0);
    await acornWinter(page).click();
    await page.getByRole('button', { name: '새로 시작' }).click();
    await delay(1500);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: '계속하기' }).waitFor();
    check('pause menu: no ← play land (제목 화면 is there)', (await hubButton(page).count()) === 0
      && (await page.getByRole('button', { name: '제목 화면' }).count()) === 1);
    check('no service worker on http', (await workers(page)).scopes.length === 0);
    const html = readFileSync(path.join(standalone, 'index.html'), 'utf8');
    check('standalone page keeps its own manifest link', html.includes('href="./manifest.webmanifest"'));
    await ctx.close();
  });

  check('no page logged an error', errors.length === 0, errors.slice(0, 8).join(' | '));
} catch (error) {
  check('site check ran to the end', false, error.stack || error.message);
} finally {
  await browser.close();
  await site.close();
  if (temp) rmSync(temp, { recursive: true, force: true });
}
console.log(fails ? `\nFAIL ${fails}` : '\nPASS');
process.exitCode = fails ? 1 : 0;
