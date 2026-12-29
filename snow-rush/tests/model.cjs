const fs = require('node:fs');
const { chromium, options } = require('./browser.cjs');
(async () => {
  const b = await chromium.launch(options);
  try {
    const p = await b.newPage();
    p.on('pageerror', (e) => console.error(e));
    p.on('console', (m) => console.log(m.type(), m.text().slice(0, 1400)));
    await p.setContent('<body></body>');
    await p.evaluate(
      (data) => (window.packed = { 'peak.webp': 'data:image/webp;base64,' + data }),
      fs.readFileSync('assets/peak.webp').toString('base64')
    );
    await p.addScriptTag({
      content: (await require('esbuild').build({ bundle: true, entryPoints: ['tests/model.js'], write: false }))
        .outputFiles[0].text,
    });
    await p.evaluate(() => window.go());
    for (let [i, a, y] of [
      [1, 0, 2.32],
      [2, 2.8, 1.27],
      [3, 1.3, 1.6],
      [4, -1, 1.5],
    ]) {
      const data = await p.evaluate(([a, y]) => window.shot(a, y), [a, y]);
      fs.writeFileSync('artifacts/model-' + i + '.png', Buffer.from(data.split(',')[1], 'base64'));
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
