import { readFile, writeFile } from 'node:fs/promises';
import { makeIcons } from './make-icons.mjs';
import { withBrowser } from './browser.mjs';

async function source(name) {
  try { return 'data:image/png;base64,' + (await readFile('art-src/brand/' + name + '.png')).toString('base64'); }
  catch (e) { if (e.code !== 'ENOENT') throw e; console.log('Missing brand source:', name); return null; }
}
const logo = await source('logo');
const art = await source('keyart');
// 4.0.0 도토리 수비대 2: the '2' badge is stamped on the trimmed logo in Jua (the banner art stays as drawn).
const jua = 'data:font/woff2;base64,' + (await readFile('public/jua.woff2')).toString('base64');
await withBrowser({}, async browser => {
  if (process.argv.includes('--icons')) await makeIcons(browser);
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  let trimmed;
  if (logo) {
    trimmed = await page.evaluate(async ([url, font]) => {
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
      const face = new FontFace('JuaBadge', 'url(' + font + ')');
      document.fonts.add(await face.load());
      // Right of '대', between the tail and the pinecone (≈ (1062, 328), r 54 on the 1120 × 550 logo).
      const r = 0.048 * canvas.width, cx = 0.948 * canvas.width, cy = 0.596 * canvas.height;
      ctx.save();
      ctx.shadowColor = '#552e1e80';
      ctx.shadowBlur = 0.12 * r;
      ctx.shadowOffsetY = 0.06 * r;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = '#8a4b2a';
      ctx.fill();
      ctx.restore();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#fff3d6';
      ctx.beginPath();
      ctx.arc(cx, cy, r - 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = Math.round(1.6 * r) + 'px JuaBadge';
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#5a2e18';
      ctx.fillStyle = '#fff3d6';
      const m = ctx.measureText('2');
      const y = cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
      ctx.strokeText('2', cx, y);
      ctx.fillText('2', cx, y);
      return canvas.toDataURL('image/webp', 0.95);
    }, [logo, jua]);
    await writeFile('public/logo.webp', Buffer.from(trimmed.split(',')[1], 'base64'));
  }
  if (art) {
    await page.setContent('<style>*{margin:0}#art{width:1200px;height:630px;object-fit:cover}#brand{position:absolute;left:26px;top:38px;width:475px;filter:drop-shadow(0 5px 5px #552e1e65)}</style>' +
      '<img id="art" src="' + art + '">' + (trimmed ? '<img id="brand" src="' + trimmed + '">' : ''));
    await page.evaluate(() => Promise.all(Array.from(document.images, img => img.decode())));
    await page.screenshot({ path: 'public/og.jpg', type: 'jpeg', quality: 92 });
  }
});
