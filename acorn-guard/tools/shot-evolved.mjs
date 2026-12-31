// Contact sheets of the evolved towers: node tools/shot-evolved.mjs <out.png> '<json options>' (options: tools/evolved-sheet.js).
// mode 'lit' (default) is the game's dusk; mode 'black' with cell 48 is the silhouette test. No server: the page is bundled in memory.
import { build } from 'esbuild';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = dirname(fileURLToPath(import.meta.url));
const { outputFiles: [bundle] } = await build({ entryPoints: [join(here, 'evolved-sheet.js')], bundle: true, write: false, format: 'iife', logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], ...(process.env.AG_CHROMIUM && { executablePath: process.env.AG_CHROMIUM }) });
try {
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('page error', e.message));
  await page.setContent('<body></body>');
  await page.addScriptTag({ content: bundle.text });
  for (let i = 2; i + 1 < process.argv.length; i += 2) {
    const options = JSON.parse(process.argv[i + 1]);
    console.log(process.argv[i], await page.evaluate(o => window.sheet(o), options));
    if (options.mode === 'black') console.log((await page.evaluate(o => window.overlaps(o.cell, o.cols), options)).join('\n'));
    const canvas = page.locator('canvas'), size = await canvas.evaluate(c => [c.width, c.height]);
    await page.setViewportSize({ width: size[0], height: size[1] });
    await canvas.screenshot({ path: process.argv[i] });
  }
} finally { await browser.close(); }
