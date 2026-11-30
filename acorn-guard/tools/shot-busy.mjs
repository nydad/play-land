// Screenshots of a busy wave on the phone tier, with the damage numbers, ★N labels and world tags in view.
//
//   npx vite build --outDir <dist>
//   node tools/shot-busy.mjs <dist> [--stage=20] [--out=<dir>] [--seconds=6] [--gpu=real|stub]
//
// The shipped good bot plays the practice stage up to twelve seconds before its busiest ten seconds (steps found with
// tools/bench-peaks.mjs), then the page runs on its own and a screenshot is taken in portrait (390x844, DPR 3) and
// landscape (740x360, DPR 3). A few towers are given extra bought stars first, so the ★N labels (shown past five stars) are on screen.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const flags = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const at = a.indexOf('='); return [a.slice(2, at < 0 ? undefined : at), at < 0 ? 'true' : a.slice(at + 1)]; }));
const [dist] = args.filter(a => !a.startsWith('--'));
if (!dist) throw Error('Usage: shot-busy.mjs <dist> [--stage=20] [--out=<dir>]');
const stage = Number(flags.stage ?? 20), seconds = Number(flags.seconds ?? 6), port = Number(flags.port ?? 5812);
const SEEK = { 3: 5918, 5: 4734, 8: 3836, 14: 4157, 20: 3912 };
const game = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(flags.out ?? resolve(game, 'tools/out/shots'));
await mkdir(out, { recursive: true });
const executablePath = process.env.AG_CHROMIUM || '/opt/pw-browsers/chromium';
const url = 'http://127.0.0.1:' + port;
const server = spawn('npx', ['--no-install', 'vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--outDir', resolve(dist)],
  { cwd: game, stdio: 'ignore', detached: true });
const kill = () => { try { process.kill(-server.pid, 'SIGKILL'); } catch {} };
let browser;
try {
  for (let i = 0; !await fetch(url).then(r => r.ok, () => false); i++) { if (i > 150) throw Error('Preview failed to start'); await wait(200); }
  browser = await chromium.launch({ executablePath, headless: true, args: ['--ignore-gpu-blocklist'] });
  for (const [name, width, height] of [['portrait', 390, 844], ['landscape', 740, 360]]) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { window.__THREE_DEVTOOLS__ = new EventTarget(); __THREE_DEVTOOLS__.addEventListener('observe', ({ detail }) => { if (detail.isWebGLRenderer) window.benchRenderer = detail; }); });
    await page.goto(url + '/?bot=good&chapter=' + stage + '&seed=3');
    await page.waitForFunction(() => window.benchRenderer && window.acornDock?.state()?.t > 0, null, { timeout: 120000 });
    await page.evaluate(async ({ ch, index }) => {
      const dock = window.acornDock;
      const { createBot } = await import(performance.getEntriesByType('resource').find(e => /\/bot-[\w-]+\.js$/.test(e.name)).name);
      await dock.jump(ch);
      const sim = dock.sim, bot = createBot(sim, { skill: 'good' });
      for (let i = 0; i < index - 360; i++) { bot.tick(1 / 30); sim.step(1 / 30); sim.drainEvents(); }
      await dock.bot(false);
      // The barn cannot fall while the picture is made; a few towers carry six to eight bought stars.
      sim.state.barn.hp = sim.state.barn.maxHp = 1e9;
      sim.state.towers.slice(0, 5).forEach((t, i) => { t.starUps = Array.from({ length: 6 + i % 3 }, () => ({})); });
    }, { ch: stage, index: SEEK[stage] });
    // Stand the hero in the open (no tower sheet over the field, which in landscape covers most of it) among the crowd.
    await page.evaluate(() => {
      const s = window.acornDock.state(), at = s.towers[0];
      const near = (x, z) => s.plots.some(p => Math.hypot(p.padX - x, p.padZ - z) < 3.2 || Math.hypot(p.x - x, p.z - z) < 4);
      for (const [dx, dz] of [[5, 0], [-5, 0], [0, 5], [0, -5], [7, 3], [-7, -3], [3, 8], [-3, -8]])
        if (!near(at.x + dx, at.z + dz)) { s.hero.x = at.x + dx; s.hero.z = at.z + dz; break; }
    });
    await wait(seconds * 1000);
    // Hold the first frame that shows a damage number (and so the star labels beside it): the view stops drawing, so the canvas keeps that frame
    // while the HUD stays live on top.
    const held = await page.evaluate(() => new Promise(resolve => {
      const view = window.acornDock.view, until = performance.now() + 20000;
      const look = () => {
        const labels = view.numberLabels();
        if (labels.some(l => l.style !== 'star' && l.alpha > 0.7 && l.y > 80 && l.y < innerHeight - 80) || performance.now() > until) { view.render = () => {}; resolve(labels.length); }
        else requestAnimationFrame(look);
      };
      look();
    }));
    await wait(1500);
    const info = await page.evaluate(() => {
      const s = window.acornDock.state(), labels = window.acornDock.view.numberLabels();
      return { t: s.t, animals: s.enemies.length, towers: s.towers.length, labels: labels.map(l => l.text + '@' + Math.round(l.x) + ',' + Math.round(l.y)),
        rung: JSON.parse(localStorage.getItem('acorn-guard-tier-3-mobile') ?? 'null'), dpr: window.benchRenderer.getPixelRatio() };
    });
    console.log(name, JSON.stringify({ held, ...info }));
    await page.screenshot({ path: resolve(out, name + '-stage' + stage + '.png'), timeout: 60000 });
    if (errors.length) throw Error(errors.join('\n'));
    await ctx.close();
  }
} finally { await browser?.close().catch(() => {}); kill(); }
