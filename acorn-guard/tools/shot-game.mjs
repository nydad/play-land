import { spawn, spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const output = join(root, 'tools', 'out');
const url = 'http://localhost:5182';
const status = JSON.parse((await readFile('E:/workspace/resmon/logs/status.json', 'utf8')).replace(/^\uFEFF/, ''));
if (status.state !== 'OK') throw new Error('Resource monitor: ' + status.state);
if (await fetch(url, { signal: AbortSignal.timeout(800) }).then(() => true, () => false))
  throw new Error('Port 5182 is already in use');
await mkdir(output, { recursive: true });
const temp = await mkdtemp(join(output, 'game-vite-'));
const config = join(temp, 'vite.config.mjs');
let server, browserServer, browser;
function stopTree(child) {
  if (child?.pid && child.exitCode === null && child.signalCode === null)
    spawnSync('taskkill', ['/T', '/F', '/PID', String(child.pid)], { windowsHide: true, stdio: 'ignore' });
}
async function capture(page, name) {
  const sample = await page.evaluate(() => {
    window.freezeCapture();
    return {
      simSeconds: Math.round(window.acornDock.state().t),
      stats: document.querySelector('#view-stats')?.textContent,
      peakCalls: window.shotPeak,
    };
  });
  try {
    const path = join(output, 'game-' + name + '.png');
    await page.screenshot({ path, timeout: 45000 });
    console.log(path, sample);
  } finally {
    await page.evaluate(() => window.resumeCapture());
  }
}
async function captureCombat(page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    const dock = window.acornDock, view = dock.view;
    dock.speed(4);
    const todo = new Set(['lightning', 'explosion', 'mirror']);
    const handle = view.handle, render = view.render;
    let events = [], blast = null;
    function visible(x, y, z) {
      const p = view.worldToScreen(x, y, z);
      return p.onScreen && p.x > 25 && p.x < innerWidth - 25 && p.y > innerHeight * 0.18 && p.y < innerHeight * 0.83;
    }
    function visibleSegment(a, b) {
      return visible(...a) && visible(...b) && Math.hypot(a[0] - b[0], a[2] - b[2]) > 1.3;
    }
    view.handle = batch => { events = batch; handle(batch); };
    view.render = () => {
      render();
      let effect;
      const state = dock.state();
      if (blast && state.t - blast.time >= 0.12) {
        if (visible(blast.x, 0.3, blast.z)) effect = 'explosion';
        blast = null;
      }
      for (const e of events) {
        if (e.type === 'explode' && todo.has('explosion') && !blast && visible(e.x, 0.3, e.z))
          blast = { x: e.x, z: e.z, time: state.t };
        if (e.type === 'chain' && todo.has('lightning') && e.points.some((p,i) => i && visibleSegment(e.points[i-1], p)))
          effect = 'lightning';
      }
      if (todo.has('mirror') && state.towers.some(t => t.beams.some(b => {
        const e = state.enemies.find(e => e.id === b.targetId);
        return e && visibleSegment([t.x, 2, t.z], [e.x, e.y + e.size, e.z]);
      }))) effect = 'mirror';
      if (effect) {
        if (effect === 'explosion') blast = null;
        todo.delete(effect);
        window.shotEffect = effect;
        window.freezeCapture();
      }
    };
  });
  const until = Date.now() + 90000;
  const seen = [];
  while (seen.length < 3 && Date.now() < until) {
    const found = await page.waitForFunction(() => window.shotEffect, undefined,
      { polling: 100, timeout: Math.max(1, until - Date.now()) }).catch(e => { if (e.name !== 'TimeoutError') throw e; });
    if (!found) break;
    const name = await page.evaluate(() => { const n = window.shotEffect; window.shotEffect = null; return n; });
    await capture(page, 'portrait-' + name);
    seen.push(name);
  }
  console.log('Chapter 5 portrait effects captured:', seen);
}
async function captureReadability(page, chapter) {
  await page.evaluate(async chapter => {
    const dock = window.acornDock, view = dock.view, sim = dock.sim, state = sim.state;
    const ctx = document.querySelector('#fx2d').getContext('2d');
    const fillText = ctx.fillText.bind(ctx), labels = [];
    ctx.fillText = (label, ...args) => {
      const m = ctx.getTransform(), ratio = ctx.canvas.height / innerHeight;
      if (/\d\.\d/.test(label)) throw new Error('Fractional combat label: ' + label);
      if (m.e / ratio > 20 && m.e / ratio < innerWidth - 20 && m.f / ratio > innerHeight * 0.3 &&
          m.f / ratio < innerHeight * 0.85 && ctx.globalAlpha > 0.65) labels.push(label);
      return fillText(label, ...args);
    };
    let route = [];
    if (chapter === 5) {
      // Stand on the north side of the large cap by the southern lane.
      const { navigator } = await import('/src/sim/bot-nav.js');
      route = navigator(state).route(state.hero, { x: 9.5, z: 43.5 });
      if (!route.length) throw new Error('Mushroom viewpoint is unreachable');
    }
    let events = [];
    const handle = view.handle, render = view.render;
    view.handle = batch => { events = batch; handle(batch); };
    view.render = () => {
      labels.length = 0;
      render();
      if (chapter === 5) {
        const move = dock.ui.move, h = state.hero;
        while (route.length && Math.hypot(route[0].x - h.x, route[0].z - h.z) < 0.35) route.shift();
        move.x = route.length ? (route[0].x - h.x) / 4.5 : 0;
        move.z = route.length ? (route[0].z - h.z) / 4.5 : 0;
        if (state.perks.offer) sim.cmd({ type: 'pickPerk', offerId: state.perks.offer.id, index: 0 });
        if (route.length) return;
      }
      if (state.phase !== 'wave' && state.phase !== 'countdown') return;
      const event = events.find(e => {
        if (chapter === 5 ? e.type !== 'explode' : e.type !== 'hit') return false;
        const p = view.worldToScreen(e.x, e.y ?? 0.45, e.z);
        return p.onScreen && p.x > 24 && p.x < innerWidth - 24 && p.y > innerHeight * 0.30 && p.y < innerHeight * 0.83 &&
          (chapter === 5 || (e.dmg > 0 && e.dmg < 1) || state.t > 110);
      });
      if (event && labels.length) {
        window.shotEvidence = { event: event.type, damage: event.dmg, labels: [...labels], hero: [state.hero.x, state.hero.z] };
        window.freezeCapture();
      }
    };
  }, chapter);
  await page.waitForFunction(() => window.shotEvidence, undefined, { polling: 100, timeout: 120000 });
  console.log('Readability frame', await page.evaluate(() => window.shotEvidence));
  await capture(page, chapter === 5 ? 'portrait-explosion' : 'portrait-hit');
}
process.once('exit', () => { stopTree(browserServer?.process()); stopTree(server); });
process.once('SIGINT', () => process.exit(130));
process.once('SIGTERM', () => process.exit(143));
try {
  // Keep Vite's temporary dependencies in the capture directory on this shared checkout.
  await writeFile(config, `import project from ${JSON.stringify(pathToFileURL(join(root, 'vite.config.js')).href)};
export default { ...project, cacheDir: ${JSON.stringify(join(temp, 'cache'))}, server: { hmr: false, watch: null }, optimizeDeps: { entries: ['index.html'] } };`);
  server = spawn('cmd.exe', ['/d', '/c', 'npx.cmd', '--no-install', 'vite', '--port', '5182', '--strictPort',
    '--configLoader', 'native', '--config', config], { cwd: root, windowsHide: true, stdio: 'inherit' });
  let ready = false;
  for (let i = 0; i < 80; i++) {
    if (server.exitCode !== null) throw new Error('Vite exited with ' + server.exitCode);
    ready = await fetch(url, { signal: AbortSignal.timeout(700) }).then(r => r.ok, () => false);
    if (ready) break;
    await delay(200);
  }
  if (!ready) throw new Error('Vite startup timed out');
  browserServer = await chromium.launchServer({ headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  browser = await chromium.connect(browserServer.wsEndpoint());
  const readability = process.argv.includes('--readability');
  const scenes = readability ? [
    ['portrait', 390, 844, 'bot=good&nosave&speed=4&seed=7', []],
    ['chapter5', 390, 844, 'chapter=5&nosave&speed=3&seed=7', []],
  ] : [
    ['portrait', 390, 844, 'bot=good&nosave&speed=4&seed=7', [20, 60]],
    ['landscape', 1366, 768, 'bot=good&nosave&speed=4&seed=7', [20, 60]],
    ['chapter5', 1366, 768, 'chapter=5&bot=good&nosave&stats', [30]],
  ];
  for (const [label, width, height, query, times] of scenes) {
    if (process.argv.includes('--phone-review') && label === 'landscape') continue;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    // Hold the presented frame while Chromium takes the screenshot. The counters,
    // camera projection, damage canvas and HUD then all refer to the same frame.
    await page.addInitScript(() => {
      const next = requestAnimationFrame.bind(window), held = [];
      let frozen = false;
      window.requestAnimationFrame = fn => next(time => { if (frozen) held.push(fn); else fn(time); });
      window.freezeCapture = () => { frozen = true; };
      window.resumeCapture = () => {
        frozen = false;
        for (const fn of held.splice(0)) next(fn);
      };
    });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(url + '/?' + query, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.acornDock?.state()?.t > 0, undefined, { timeout: 60000 });
    if (readability) await captureReadability(page, label === 'chapter5' ? 5 : 1);
    if (!readability && label === 'chapter5') await page.evaluate(() => {
      window.shotPeak = 0;
      const el = document.querySelector('#view-stats');
      const record = () => { window.shotPeak = Math.max(window.shotPeak, Number(el.textContent.match(/\d+/)?.[0])); };
      new MutationObserver(record).observe(el, { childList: true });
      record();
    });
    const start = Date.now();
    for (const time of times) {
      await delay(Math.max(0, time * 1000 - Date.now() + start));
      if (errors.length) throw new Error(errors.join('\n'));
      await capture(page, label + '-' + time + 's');
      if (label === 'portrait' && time === 20) {
        const hit = await page.waitForFunction(() => {
          const dock = window.acornDock, s = dock.state();
          return s.enemies.some(e => {
            if (e.hitT > 0.065) return false;
            const p = dock.view.worldToScreen(e.x, e.y + 0.7, e.z);
            return p.onScreen && p.x > 30 && p.x < innerWidth - 30 && p.y > innerHeight * 0.48 && p.y < innerHeight * 0.8;
          });
        }, undefined, { timeout: 18000 }).catch(e => { if (e.name !== 'TimeoutError') throw e; });
        if (hit) await capture(page, 'portrait-hit');
      }
    }
    if (!readability && label === 'chapter5') {
      await page.keyboard.press('Tab');
      await delay(1600);
      await capture(page, 'chapter5-overview');
      await page.keyboard.press('Tab');
      await delay(1800);
      await captureCombat(page);
    }
    if (errors.length) throw new Error(errors.join('\n'));
    await page.close();
  }
} finally {
  try {
    stopTree(browserServer?.process());
    await browserServer?.close();
  }
  finally {
    stopTree(browserServer?.process());
    stopTree(server);
    await rm(temp, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
  }
}
