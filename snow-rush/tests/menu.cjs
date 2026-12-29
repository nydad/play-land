const fs = require('node:fs');
const { chromium, options } = require('./browser.cjs');
(async () => {
  const b = await chromium.launch(options);
  try {
    const p = await b.newPage();
    p.on('console', (m) => console.log(m.text().slice(0, 250)));
    p.on('pageerror', (err) => console.error(err));
    await p.setContent(fs.readFileSync('dist/SnowRush.html', 'utf8'));
    await p.evaluate(() => document.fonts.ready);
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
      [1280, 720],
      [844, 390],
      [768, 1024],
      [360, 640],
      [2560, 1080],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(130);
      await p.screenshot({ path: 'artifacts/home-' + width + '-' + height + '.png', animations: 'disabled' });
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
