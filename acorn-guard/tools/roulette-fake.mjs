// Show the three roulette results on demand (not a test): stop the bot on a pad with a tower and feed the
// UI made-up upgradeRoll events, so the normal and jackpot looks can be seen without waiting for luck.
//   node tools/roulette-fake.mjs [outDir]
import { mkdir } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { preview } from 'vite';
import { withBrowser } from '../scripts/browser.mjs';
import { machineState } from '../scripts/monitor.mjs';

const out = process.argv[2] || 'tests/out';
if (await machineState() !== 'OK') throw new Error('Deferred: resmon not OK');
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
    const shot = name => page.screenshot({ path: `${out}/fake-${name}.png`, timeout: 30000 });
    await page.goto(origin + '/?bot=good&nosave&speed=3&seed=11');
    await page.waitForFunction(() => {
      const s = window.acornDock?.state();
      const p = s?.plots.find(p => p.id === s.hero.padPlotId);
      return s?.wave?.latest > 0 && p?.towerId != null && s.towers.find(t => t.id === p.towerId)?.type === 'sling';
    }, null, { timeout: 120000, polling: 30 });
    const fire = (grade, extra) => page.evaluate(([grade, extra]) => {
      const d = window.acornDock; d.bot(false);
      const s = d.state(), p = s.plots.find(p => p.id === s.hero.padPlotId), t = s.towers.find(t => t.id === p.towerId);
      d.ui.handle([{ type: 'upgradeRoll', deferred: true, plotId: p.id, towerId: t.id, level: t.level + 1, grade,
        symbols: grade === 'normal' ? 'up' : grade, pity: 1, guaranteeIn: 4, offer: null, granted: [], refund: 0, ...extra }]);
    }, [grade, extra]);
    await fire('normal', {});
    await delay(450); await shot('1-spinning');
    await delay(1300); await shot('2-normal');
    await delay(2200);
    await fire('jackpot', { granted: [{ id: 'slingRate', name: '재빠른 장전', desc: '', stacks: 1 }, { id: 'slingRange', name: '긴 고무줄', desc: '', stacks: 1 }] });
    await delay(1900); await shot('3-jackpot');
    await page.mouse.click(195, 300);
    await delay(700); await shot('4-closed');
    console.log(JSON.stringify(await page.evaluate(() => ({ overlayHidden: document.querySelector('.ag-roll').hidden, scale: window.acornDock.ui.timeScale() }))));
    await page.close();
  });
} finally {
  server.httpServer.closeAllConnections();
  await server.close();
}
for (const line of errors) console.log(line);
console.log(errors.length ? `FAILED with ${errors.length} error(s)` : 'done');
