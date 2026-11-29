// v3 boot-and-flow check (not a playtest): serve dist/, open the game in one GPU headless Chromium at
// portrait phone size, take the title, then let the good bot play chapter 1 at 6x for about 45 s and
// fail on any page or console error. Screenshots land in tests/out/v3-*.png.
//   npx vite build && node tools/v3-check.mjs
import { mkdir } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { preview } from 'vite';
import { withBrowser } from '../scripts/browser.mjs';
import { machineState } from '../scripts/monitor.mjs';

const state = await machineState();
if (state !== 'OK') throw new Error('Check deferred: resmon state ' + state);
await mkdir('tests/out', { recursive: true });
const server = await preview({ ...(process.env.AG_DIST && { build: { outDir: process.env.AG_DIST } }),
  preview: { host: '127.0.0.1', port: 0, open: false }, logLevel: 'error' });
const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
const errors = [];
try {
  await withBrowser({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }, async browser => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    page.on('pageerror', error => errors.push('pageerror: ' + (error.stack || error.message)));
    page.on('console', msg => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
    const shot = name => page.screenshot({ path: `tests/out/v3-${name}.png`, timeout: 30000 });
    await page.goto(origin + '/?nosave');
    await delay(2500);
    await shot('1-title');
    await page.goto(origin + '/?bot=good&nosave&speed=6&seed=7');
    await page.waitForFunction(() => window.acornDock?.state()?.wave?.latest > 0, null, { timeout: 60000 });
    for (const [n, s] of [[2, 8], [3, 20], [4, 40]]) {
      await delay(s * 1000 - (n === 2 ? 0 : (n === 3 ? 8000 : 20000)));
      await shot(`${n}-bot-${s}s`);
      const info = await page.evaluate(() => {
        const s = window.acornDock.state();
        return { chapter: s.chapter, wave: s.wave?.latest, phase: s.phase, money: Math.round(s.money), barn: s.barn?.hp,
          towers: s.towers.map(t => `${t.type}:${t.level}${t.traits?.length ? '+' + t.traits.length : ''}`).join(' '),
          road: s.road ? `${Math.round(s.road.spawnD)}..${Math.round(s.road.endD)}` : null };
      });
      console.log(`${s}s`, JSON.stringify(info));
    }
    await page.close();
  });
} finally {
  server.httpServer.closeAllConnections();
  await server.close();
}
for (const line of errors) console.log(line);
if (errors.length) { console.error(`v3 check FAILED with ${errors.length} error(s).`); process.exit(1); }
console.log('v3 check passed.');
