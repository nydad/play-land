// Look at a chapter as a player sees it (not a test): serve dist/ (or AG_DIST), let the bot play the
// practice board of one chapter on a portrait phone page and take a few screenshots.
//   node tools/chapter-shots.mjs <chapter> [outDir] [skill=good] [speed=6]
import { mkdir } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { preview } from 'vite';
import { withBrowser } from '../scripts/browser.mjs';
import { machineState } from '../scripts/monitor.mjs';

const chapter = Number(process.argv[2] || 2), out = process.argv[3] || 'tests/out';
const skill = process.argv[4] || 'good', speed = Number(process.argv[5] || 6);
const state = await machineState();
if (state !== 'OK') throw new Error('Deferred: resmon state ' + state);
await mkdir(out, { recursive: true });
const server = await preview({ ...(process.env.AG_DIST && { build: { outDir: process.env.AG_DIST } }),
  preview: { host: '127.0.0.1', port: 0, open: false }, logLevel: 'error' });
const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
const errors = [];
try {
  await withBrowser({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }, async browser => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    page.on('pageerror', error => errors.push('pageerror: ' + (error.stack || error.message)));
    page.on('console', msg => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
    await page.goto(`${origin}/?bot=${skill}&nosave&speed=${speed}&seed=7&chapter=${chapter}`);
    await page.waitForFunction(() => window.acornDock?.state()?.wave?.latest > 0, null, { timeout: 60000 });
    let waited = 0;
    for (const s of [12, 30, 55, 80]) {
      await delay((s - waited) * 1000); waited = s;
      await page.screenshot({ path: `${out}/ch${chapter}-${s}s.png`, timeout: 30000 });
      console.log(`${s}s`, JSON.stringify(await page.evaluate(() => {
        const s = window.acornDock.state();
        return { chapter: s.chapter, wave: s.wave?.latest, phase: s.phase, money: Math.round(s.money), barn: s.barn?.hp,
          enemies: s.enemies.length, heroLv: s.hero.level, logs: s.logs?.length ?? 0,
          towers: s.towers.map(t => `${t.branchId ?? t.type}:${t.level}${t.traits?.length ? '+' + t.traits.length : ''}`).join(' '),
          buttons: [...document.querySelectorAll('#ui button')].filter(b => b.offsetParent && /꿀단지|나팔|폭격|통나무/.test(b.textContent + (b.getAttribute('aria-label') || ''))).map(b => (b.getAttribute('aria-label') || b.textContent).slice(0, 14)) };
      })));
    }
    await page.close();
  });
} finally {
  server.httpServer.closeAllConnections();
  await server.close();
}
for (const line of errors) console.log(line);
console.log(errors.length ? `FAILED with ${errors.length} error(s)` : 'done');
