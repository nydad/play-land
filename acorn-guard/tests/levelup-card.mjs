// 6.0.0 browser check: a card sheet that opens while the level-up's burst still plays (view/level-up.css hides it for 0.3 s) must come out of hiding. It stayed
// hidden once, for the game held still behind the sheet and the burst with it: nothing was left to press. Opened 0, 100 and 250 ms after the burst
// begins, by the card's button and by the command a swept horde's gift uses, on a real level-up (the hero is one animal short of it).
//   AG_CHROMIUM=/path/to/chrome node tests/levelup-card.mjs        (starts its own dev server on AG_PORT, 5741 by default)
// Not in tests/run.mjs: it needs a browser (docs/TESTING.md).
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { withBrowser } from '../scripts/browser.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), port = Number(process.env.AG_PORT ?? 5741);
const server = await createServer({ root, logLevel: 'error', server: { port, strictPort: true, hmr: false },
  plugins: [{ name: 'see-the-sim', transform: (code, id) => id.endsWith('/src/main.js') ? code.replace('  const dock = {', '  Object.defineProperty(window,"__sim",{get:()=>sim});\n  const dock = {') : undefined }] });
await server.listen();
try {
  await withBrowser({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] }, async browser => {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage();
    await page.goto(`http://localhost:${port}/?chapter=3&seed=5`);
    await page.waitForFunction(() => window.__sim?.state);
    await page.waitForTimeout(1500);
    await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.includes('확인하고 시작'))?.click());
    await page.evaluate(() => { __sim.cmd({ type: 'skipIntro' }); __sim.cmd({ type: 'callWave' }); });
    await page.waitForFunction(() => __sim.state.phase === 'wave' && __sim.state.enemies.length > 5, null, { timeout: 60000 });
    for (const [how, ms] of [['tap', 0], ['tap', 100], ['tap', 250], ['gift', 0], ['gift', 100], ['gift', 250]]) {
      await page.evaluate(([how, ms]) => new Promise((done, fail) => {
        const s = __sim.state, field = document.querySelector('#game'), end = performance.now() + 45000;
        let from = 0;
        s.hero.xp = s.hero.xpNext - 0.001;
        (function look() {
          const now = performance.now();
          if (!from && field.hasAttribute('data-level-burst')) from = now;
          if (from && now - from >= ms) {
            if (how === 'tap') document.querySelector('.ag-card-wait')?.click();
            if (s.phase !== 'perk') __sim.cmd({ type: 'openPerks' });
            return done();
          }
          if (now > end) return fail(Error('no level-up'));
          requestAnimationFrame(look);
        })();
      }), [how, ms]);
      const at = await page.evaluate(() => __sim.state.t);
      await page.locator('.ag-perk-card').first().tap({ timeout: 8000 });
      await page.waitForFunction(t => __sim.state.phase === 'wave' && __sim.state.t > t, at, { timeout: 8000 });
      console.log(`ok ${how} ${ms} ms after the level-up: the card opens, is taken, and the field goes on`);
    }
  });
} finally { await server.close(); }
assert.ok(true);
