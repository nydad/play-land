import { readFile, writeFile } from 'node:fs/promises';
import { makeIcons } from './make-icons.mjs';
import { withBrowser } from './browser.mjs';

async function source(name) {
  try { return 'data:image/png;base64,' + (await readFile('art-src/brand/' + name + '.png')).toString('base64'); }
  catch (e) { if (e.code !== 'ENOENT') throw e; console.log('Missing brand source:', name); return null; }
}
const logo = await source('logo');
const art = await source('keyart');
await withBrowser({}, async browser => {
  if (process.argv.includes('--icons')) await makeIcons(browser);
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  let trimmed;
  if (logo) {
    trimmed = await page.evaluate(async url => {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0);
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let left = canvas.width, top = canvas.height, right = -1, bottom = -1;
      for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
        if (data[(y * canvas.width + x) * 4 + 3] < 16) continue;
        left = Math.min(left, x); right = Math.max(right, x);
        top = Math.min(top, y); bottom = Math.max(bottom, y);
      }
      if (right < left) throw new Error('Empty logo');
      const w = right - left + 1, h = bottom - top + 1;
      canvas.width = Math.min(1120, w);
      canvas.height = Math.round(h * canvas.width / w);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(image, left, top, w, h, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/webp', 0.95);
    }, logo);
    await writeFile('public/logo.webp', Buffer.from(trimmed.split(',')[1], 'base64'));
  }
  if (art) {
    await page.setContent('<style>*{margin:0}#art{width:1200px;height:630px;object-fit:cover}#brand{position:absolute;left:26px;top:38px;width:475px;filter:drop-shadow(0 5px 5px #552e1e65)}</style>' +
      '<img id="art" src="' + art + '">' + (trimmed ? '<img id="brand" src="' + trimmed + '">' : ''));
    await page.evaluate(() => Promise.all(Array.from(document.images, img => img.decode())));
    await page.screenshot({ path: 'public/og.jpg', type: 'jpeg', quality: 92 });
  }
});
