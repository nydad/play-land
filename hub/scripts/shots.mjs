// Screenshots of the built hub (../site-dist) at phone and desktop sizes, light and dark.
// Usage (from hub/): npm run shots -- <folder>     (PORT=5303 by default)
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../tests/serve.mjs';
import { launch } from './browser.mjs';

const out = process.argv[2];
if (!out) {
  console.error('Usage: node scripts/shots.mjs <folder>');
  process.exit(1);
}
mkdirSync(out, { recursive: true });
const dist = path.resolve(fileURLToPath(new URL('../../site-dist', import.meta.url)));
const site = await startServer({ port: Number(process.env.PORT) || 5303, mounts: { '/play-land/': dist } });
const browser = await launch();
try {
  for (const [width, height] of [[360, 740], [1280, 800]]) {
    for (const colorScheme of ['light', 'dark']) {
      const page = await browser.newPage({ viewport: { width, height }, colorScheme, deviceScaleFactor: width < 600 ? 2 : 1 });
      await page.goto(site.origin + '/play-land/');
      await page.waitForFunction(() => [...document.images].every(img => img.complete && img.naturalWidth > 0));
      // decoding="async" pictures can still be blank in the first paint: wait until they are decoded and drawn.
      await page.evaluate(() => Promise.all([...document.images].map(img => img.decode().catch(() => {}))));
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      for (const full of [false, true]) {
        const file = path.join(out, `hub-${width}x${height}-${colorScheme}${full ? '-full' : ''}.png`);
        await page.screenshot({ path: file, fullPage: full });
        console.log(file);
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
  await site.close();
}
