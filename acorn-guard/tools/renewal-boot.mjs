// Renewal boot check (not a playtest): serve dist/ with vite preview, open the game in one GPU headless
// Chromium at portrait phone size, start a run, press the forest machine's button once, and fail on
// any page error or console error. Screenshots land in tests/out/renewal-*.png.
//   npx vite build && node tools/renewal-boot.mjs
import { mkdir } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { preview } from 'vite';
import { withBrowser } from '../scripts/browser.mjs';
import { machineState } from '../scripts/monitor.mjs';

const state = await machineState();
if (state !== 'OK') throw new Error('Boot check deferred: resmon state ' + state);
await mkdir('tests/out', { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false }, logLevel: 'error' });
const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
const errors = [];
try {
  // GPU only: a SwiftShader fallback is what froze this machine before (see the global resource rules).
  await withBrowser({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }, async browser => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    page.on('pageerror', error => errors.push('pageerror: ' + (error.stack || error.message)));
    page.on('console', msg => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
    const shot = name => page.screenshot({ path: `tests/out/renewal-${name}.png`, timeout: 30000 });
    await page.goto(origin + '/?nosave');
    await delay(2500);
    await shot('1-title');
    const start = page.locator('button:visible').filter({ hasText: /시작|새로|놀아|지켜/ }).first();
    if (await start.count()) { await start.click(); await delay(2500); }
    else errors.push('note: no start button found on the title screen');
    await shot('2-run');
    const spin = page.locator('.fm-spin:visible').first();
    if (await spin.count()) { await spin.click(); await delay(2500); }
    else errors.push('note: forest machine button (.fm-spin) not visible after start');
    await shot('3-spin');
    const dock = await page.evaluate(() => {
      try {
        const s = window.acornDock?.state?.();
        return s ? { phase: s.phase ?? s.run?.phase, wave: s.wave ?? s.run?.wave, keys: Object.keys(s).slice(0, 20) } : null;
      } catch (error) { return { error: String(error) }; }
    });
    console.log('dock state:', JSON.stringify(dock));
    await delay(4000);
    await shot('4-later');
    await page.close();
  });
} finally {
  server.httpServer.closeAllConnections();
  await server.close();
}
const real = errors.filter(line => !line.startsWith('note:'));
for (const line of errors) console.log(line);
if (real.length) { console.error(`Boot check FAILED with ${real.length} error(s).`); process.exit(1); }
console.log('Boot check passed.');
