const fs = require('node:fs');
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const chrome =
  process.env.CHROME ||
  process.env.AG_CHROMIUM ||
  (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
const options = { executablePath: chrome, args: ['--enable-unsafe-swiftshader'] };
fs.mkdirSync('artifacts', { recursive: true });

async function installDriver(page) {
  const bundler = require('esbuild');
  const { outputFiles } = await bundler.build({
    stdin: { contents: "import {drive} from './tests/drive.mjs';window.drive=drive;", resolveDir: process.cwd() },
    bundle: true,
    write: false,
    define: { 'import.meta.url': '""', 'process.argv': '["","test"]' },
  });
  await page.addScriptTag({ content: outputFiles[0].text });
}

// Use an isolated HTTP origin so reloads really round-trip localStorage.
// Requests never leave this browser (covers the split build and the embedded one).
async function tab(
  browser,
  {
    width = 1280,
    height = 720,
    touch = false,
    offline = false,
    debug = true,
    forceSync = false,
    url = 'http://snow.local/',
    dpr = 1,
    locale = 'ko-KR',
  } = {},
) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: dpr,
    hasTouch: touch,
    isMobile: touch,
    locale,
  });
  page.setDefaultTimeout(28000);
  const issues = [],
    traffic = [];
  page.on('pageerror', (e) => {
    issues.push(e);
    console.error(e);
  });
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('Missing ')) {
      issues.push(m.text());
      console.log(m.text());
    }
  });
  page.on('response', (r) => {
    if (r.status() >= 400) issues.push([r.status(), r.url().slice(0, 60)]);
  });
  if (url === 'http://snow.local/')
    await page.route('http://snow.local/**', (route) => {
      const rel = new URL(route.request().url()).pathname.slice(1) || (offline ? 'SnowRush.html' : 'index.html');
      if (!/^(assets\/)?[\w.-]+$/.test(rel) || !fs.existsSync(path.join(process.env.PLAY_BUILD_DIR || 'dist', rel)))
        return route.abort();
      traffic.push(rel);
      return route.fulfill({ path: path.join(process.env.PLAY_BUILD_DIR || 'dist', rel) });
    });
  if (debug)
    await page.addInitScript((sync) => {
      window.freezeGame = true;
      window.forceSync = sync;
    }, forceSync);
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  if (debug) assert.ok(await page.evaluate(() => !!window.engine), 'Run node scripts/build.mjs --debug first');
  const check = () => assert.deepEqual(issues, []);
  const press = (selector) => page.locator(selector)[touch ? 'tap' : 'click']();
  const waitRace = () => page.waitForSelector('#game[data-state="race"]', { timeout: 65000 });
  async function shot(name) {
    await page.evaluate(async () => {
      await window.engine?.view?.settled?.();
      if (window.engine?.view?.worker)
        await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
    });
    await page.screenshot({ path: 'artifacts/' + name + '.jpg', type: 'jpeg', quality: 94, timeout: 25000 });
  }
  return { page, check, press, waitRace, shot, traffic, issues };
}
const testBrowser = () =>
  process.env.BROWSER === 'webkit' ? webkit.launch({ executablePath: process.env.WEBKIT }) : chromium.launch(options);
module.exports = { tab, options, chromium, assert, installDriver, testBrowser };
