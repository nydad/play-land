const fs = require('node:fs');
const { chromium, options } = require('./browser.cjs');
(async () => {
  const browser = await chromium.launch(options);
  try {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.error(e));
    page.on('console', (m) => console.log(m.type(), m.text().slice(0, 500)));
    await page.setContent('<body></body>');
    await page.evaluate(
      (data) => (window.packed = { 'peak.webp': 'data:image/webp;base64,' + data }),
      fs.readFileSync('assets/peak.webp').toString('base64')
    );
    await page.addScriptTag({
      content: (await require('esbuild').build({ bundle: true, entryPoints: ['tests/bake.js'], write: false }))
        .outputFiles[0].text,
    });
    await page.evaluate(() => window.bake());
    fs.mkdirSync('artifacts/bake', { recursive: true });
    const write = (name, data) =>
      fs.writeFileSync('artifacts/bake/' + name + '.webp', Buffer.from(data.split(',')[1], 'base64'));
    for (let k = 0; k < 4; k++) {
      await page.evaluate((k) => window.suit(k), k);
      for (let i = 0; i < 10; i++) await page.evaluate((r) => window.row(r), i);
      write(k ? 'riders-' + k : 'riders', await page.evaluate(() => window.atlas()));
      console.log('Saved rider set', k);
    }
    write('outfits', await page.evaluate(() => window.cards()));
    write('rocks', await page.evaluate(() => window.rocks()));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
