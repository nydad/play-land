// Look at the upgrade roulette as a player sees it (not a test): serve dist/ (or AG_DIST), let the bot
// play at 3x on a portrait phone page and take screenshots of the wheel spinning, landed and the trait cards.
//   node tools/roulette-shots.mjs [outDir]
import { mkdir } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { preview } from 'vite';
import { withBrowser } from '../scripts/browser.mjs';
import { machineState } from '../scripts/monitor.mjs';

const out = process.argv[2] || 'tests/out';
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
    const shot = name => page.screenshot({ path: `${out}/roulette-${name}.png`, timeout: 30000 });
    await page.goto(origin + '/?bot=good&nosave&speed=3&seed=11');
    await page.waitForFunction(() => window.acornDock?.state()?.wave?.latest > 0, null, { timeout: 60000 });
    // Hold trait offers open so the cards can be seen: swallow the bot's pickTrait while __hold is set.
    await page.evaluate(() => {
      const sim = window.acornDock.sim, cmd = sim.cmd.bind(sim);
      window.__hold = true;
      sim.cmd = c => (c.type === 'pickTrait' && window.__hold ? { ok: false, reason: 'held' } : cmd(c));
    });
    const seen = { spin: 0, normal: 0, trait: 0, jackpot: 0 };
    const until = Date.now() + 170000;
    const look = () => page.evaluate(() => {
      const o = document.querySelector('.ag-roll');
      return o && !o.hidden ? { grade: o.dataset.grade || '', cards: o.querySelectorAll('.ag-roll-panel .ag-trait-card').length,
        text: o.querySelector('.ag-roll-panel')?.innerText.replace(/\s+/g, ' ') } : null;
    });
    while (Date.now() < until && !(seen.spin >= 1 && seen.normal >= 1 && seen.trait >= 1)) {
      const o = await look();
      if (o && !o.grade && seen.spin < 2) { await delay(260); await shot(`spin-${++seen.spin}`); }
      else if (o?.grade && seen[o.grade] < 1) {
        await delay(520);
        await shot(`${o.grade}-${++seen[o.grade]}`);
        console.log(o.grade, JSON.stringify(await look()));
        if (o.grade === 'trait') { await delay(300); await page.evaluate(() => { window.__hold = false; }); }
      }
      await delay(50);
    }
    await page.evaluate(() => { window.__hold = false; });
    // The jackpot is rare (3 %): dress the next landed wheel up by hand to see its styling.
    const end = Date.now() + 40000;
    while (Date.now() < end && !seen.jackpot) {
      const o = await look();
      if (o?.grade) {
        await page.evaluate(() => {
          const r = document.querySelector('.ag-roll'); r.dataset.grade = 'jackpot';
          r.querySelector('.ag-roll-cheer').textContent = '대박!';
        });
        await delay(250); await shot('jackpot-look'); seen.jackpot = 1;
      }
      await delay(50);
    }
    await delay(2500);
    await shot('after');
    console.log('seen', JSON.stringify(seen), 'state', JSON.stringify(await page.evaluate(() => {
      const s = window.acornDock.state();
      return { wave: s.wave?.latest, towers: s.towers.map(t => `${t.type}:${t.level}${t.traits?.length ? '+' + t.traits.length : ''}`).join(' ') };
    })));
    await page.close();
  });
} finally {
  server.httpServer.closeAllConnections();
  await server.close();
}
for (const line of errors) console.log(line);
console.log(errors.length ? `FAILED with ${errors.length} error(s)` : 'done');
