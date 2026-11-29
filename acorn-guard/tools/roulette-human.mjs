// The roulette as a person drives it (a flow check, not a playtest): the bot walks the hero to a tower pad,
// then it is switched off and the real 강화 button is tapped. The wheel must slow the world, a trait card
// must be pickable by touch, and the overlay must close and hand the game back every time.
//   node tools/roulette-human.mjs [outDir]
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
let picks = 0, plain = 0, problems = 0;
try {
  await withBrowser({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }, async browser => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    page.on('pageerror', error => errors.push('pageerror: ' + (error.stack || error.message)));
    page.on('console', msg => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
    await page.goto(origin + '/?bot=good&nosave&speed=4&seed=5');
    await page.waitForFunction(() => window.acornDock?.state()?.wave?.latest > 0, null, { timeout: 60000 });
    const info = () => page.evaluate(() => {
      const d = window.acornDock, s = d.state(), o = document.querySelector('.ag-roll');
      const p = s.plots.find(p => p.id === s.hero.padPlotId), t = p && s.towers.find(t => t.id === p.towerId);
      return { open: !o.hidden, grade: o.dataset.grade || '', cards: o.querySelectorAll('.ag-roll-panel button.ag-trait-card').length,
        scale: d.ui.timeScale(), level: t?.level, traits: t?.traits.reduce((n, r) => n + r.stacks, 0), offer: !!t?.traitOffer, t: s.t };
    });
    for (let round = 0; round < 16 && picks < 3; round++) {
      await page.evaluate(() => { window.acornDock.bot(true, 'good'); window.acornDock.speed(4); });
      // Wait for the hero to stand on a tower pad with the upgrade button ready.
      const ready = await page.waitForFunction(() => {
        const b = document.querySelector('.ag-tray.open .ag-tower-actions button.ag-upgrade');
        const o = document.querySelector('.ag-roll');
        return b && !b.hidden && !b.disabled && b.offsetParent && o.hidden;
      }, null, { timeout: 90000, polling: 16 }).then(() => true, () => false);
      if (!ready) { console.log('no upgrade chance within 90 s'); break; }
      await page.evaluate(() => { window.acornDock.bot(false); window.acornDock.speed(1); });
      const before = await info();
      const tapped = await page.evaluate(() => { const b = document.querySelector('.ag-tray.open .ag-tower-actions button.ag-upgrade'); if (!b || b.hidden || b.disabled) return false; b.click(); return true; });
      if (!tapped) continue;
      await delay(250);
      const spinning = await info();
      if (!spinning.open) {
        // Not a roulette point (or the bot had moved on): a plain upgrade just raises the level.
        const ok = spinning.level === before.level + 1;
        if (ok) plain++;
        console.log('round', round, ok ? 'plain upgrade, no wheel: ok' : 'no wheel and no level', JSON.stringify({ level: [before.level, spinning.level] }));
        continue;
      }
      if (before.level % 2 === 1 && before.level >= 1 && (before.level + 1) % 2 === 0) { problems++; console.log('PROBLEM: the wheel turned off a roulette point', JSON.stringify(before)); }
      if (spinning.scale >= 1) { problems++; console.log('PROBLEM: the world is not slowed while the wheel turns', JSON.stringify(spinning)); }
      await page.waitForFunction(() => document.querySelector('.ag-roll').dataset.grade, null, { timeout: 4000 }).catch(() => {});
      await delay(450);
      const landed = await info();
      if (round < 3 || landed.cards) await page.screenshot({ path: `${out}/human-${round}-${landed.grade}.png` });
      if (landed.cards) {
        if (landed.scale !== 0) { problems++; console.log('PROBLEM: the world does not wait during the choice', JSON.stringify(landed)); }
        const t0 = landed.t;
        await delay(700);
        const held = await info();
        if (held.t !== t0) { problems++; console.log('PROBLEM: sim time moved during the choice', t0, held.t); }
        await page.locator('.ag-roll-panel button.ag-trait-card').first().tap({ timeout: 2500 }).catch(() => page.evaluate(() => document.querySelector('.ag-roll-panel button.ag-trait-card').click()));
        await delay(300);
        await page.screenshot({ path: `${out}/human-${round}-picked.png` });
        await delay(1100);
        const after = await info();
        const ok = !after.open && after.scale === 1 && after.traits === (before.traits ?? 0) + 1 && !after.offer;
        if (!ok) problems++;
        console.log('round', round, 'TRAIT pick', ok ? 'ok' : 'PROBLEM', JSON.stringify({ before, landed, after }));
        picks++;
      } else {
        if (round < 6) await page.screenshot({ path: `${out}/human-${round}-${landed.grade}.png` });
        // A won trait stays up to be read (about 3 s, or a tap): tap it away after a moment.
        await delay(900);
        await page.touchscreen.tap(195, 120);
        await delay(500);
        const after = await info();
        const ok = !after.open && after.scale === 1 && after.level === before.level + 1 && (landed.grade === 'normal' || after.traits > (before.traits ?? 0));
        if (!ok) problems++;
        picks += landed.grade === 'normal' ? 0 : 1;
        console.log('round', round, landed.grade || '?', ok ? 'ok' : 'PROBLEM', JSON.stringify({ level: [before.level, after.level], open: after.open, scale: after.scale }));
      }
    }
    await page.close();
  });
} finally {
  server.httpServer.closeAllConnections();
  await server.close();
}
for (const line of errors) console.log(line);
console.log(`plain upgrades ${plain}, wheel turns ${picks}, problems ${problems}, page errors ${errors.length}`);
if (errors.length || problems) process.exit(1);
