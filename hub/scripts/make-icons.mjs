// Draws the play land PNG icons from icon.svg with headless Chromium (Playwright).
// Usage (from hub/): npm run icons
//   icon-192.png, icon-512.png            the rounded tile as drawn ('any')
//   icon-maskable-192/512.png, apple-touch-icon.png
//                                         a square full-bleed tile, the emblem shrunk into the safe zone
//                                         (Android crops maskable icons to a circle or squircle, iOS rounds
//                                         the corners of the Apple icon itself)
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';

const hub = fileURLToPath(new URL('..', import.meta.url));

// [file, size, emblem scale, square tile]. A maskable icon keeps its art inside the middle 80 %.
const ICONS = [
  ['icon-512.png', 512, 1, false],
  ['icon-192.png', 192, 1, false],
  ['icon-maskable-512.png', 512, 0.78, true],
  ['icon-maskable-192.png', 192, 0.78, true],
  ['apple-touch-icon.png', 180, 0.88, true],
];

const svg = await readFile(hub + 'icon.svg', 'utf8');
const browser = await launch();
try {
  const page = await browser.newPage();
  for (const [file, size, scale, square] of ICONS) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent('<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>' + svg);
    await page.evaluate(([scale, square]) => {
      if (square) document.getElementById('tile-shape').setAttribute('rx', '0');
      if (scale !== 1) document.getElementById('art').setAttribute('transform', `translate(256 256) scale(${scale}) translate(-256 -256)`);
    }, [scale, square]);
    await page.screenshot({ path: hub + file, omitBackground: !square });
    console.log(file, size + 'px');
  }
} finally {
  await browser.close();
}
