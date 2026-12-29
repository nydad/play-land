const fs = require('node:fs');
const { chromium, options } = require('./browser.cjs');
(async () => {
  const [id = '0', quality = 'high', dims = '1280x720', samples = '0,120,220,515,745,1090,1425,1680', timing = '0'] =
    process.argv.slice(2);
  const [width, height] = dims.split('x').map(Number);
  const browser = await chromium.launch(options);
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    page.on('pageerror', (e) => console.log('error', e));
    page.on('console', (m) => {
      if (!m.text().includes('ReadPixels')) console.log(m.type(), m.text().slice(0, 3000));
    });
    let img = {};
    for (let f of [
      'firs',
      [
        'peak',
        'sunset',
        'night',
        'seoul',
        'paris',
        'busan',
        'moscow',
        'london',
        'newyork',
        'sydney',
        'fuji',
        'himalaya',
      ][id],
    ])
      img[f + '.webp'] = 'data:image/webp;base64,' + fs.readFileSync('assets/' + f + '.webp').toString('base64');
    await page.setContent(
      '<!doctype html><style>@font-face{font-family:Race;font-style:italic;font-weight:800;src:url(data:font/woff2;base64,' +
        fs.readFileSync('assets/racing.woff2').toString('base64') +
        ')}body{margin:0}</style>',
    );
    await page.evaluate((arg) => (window.packed = arg), img);
    await page.addScriptTag({
      content: (await require('esbuild').build({ entryPoints: ['tests/scene.js'], bundle: true, write: false }))
        .outputFiles[0].text,
    });
    await page.evaluate(([id, q]) => window.launch(Number(id), q), [id, quality]);
    for (const key of samples.split(',')) {
      const [s, preset] = key.split('_');
      const options =
        {
          intro: { time: -3.29 },
          aim: { time: -0.001 },
          boost: { boost: 1, boostEase: 1, v: 57.9 },
          jump: { air: 0.5, hang: 1.3, y: 4, v: 45, vy: 1.5, spin: 3.5 },
          left: { x: -6, carve: -1, vx: -10 },
          right: { x: 6, carve: 1, vx: 10 },
        }[preset] || {};
      const data = await page.evaluate(([s, o]) => window.testFrame(s, o), [Number(s), options]);
      fs.writeFileSync('artifacts/' + id + '-' + dims + '-' + key + '.jpg', Buffer.from(data.split(',')[1], 'base64'));
    }
    if (+timing) console.log(await page.evaluate((n) => window.bench(n), +timing));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
