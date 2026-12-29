// Render the game's live title artwork and SVG as the hub's 2:1 banner.
const { tab, options, chromium, assert } = require('./browser.cjs');
const fs = require('node:fs');
(async () => {
  const browser = await chromium.launch(options);
  try {
    const { page: p } = await tab(browser, { width: 1120, height: 560, debug: false, dpr: 1 });
    await p.addStyleTag({
      content: `
    #options,.home-buttons,.hub-back{display:none}
    .art{background-size:cover;background-position:50% 35%}
    .home-content{width:47%;left:3.5%;top:49.5%}
    #logo{margin:0;transform:rotate(-2deg)}
   `,
    });
    await p.evaluate(() => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res))));
    const src = await p.screenshot({ type: 'png', animations: 'disabled' });
    const images = await p.evaluate(
      async (data) => {
        const img = new Image();
        img.src = data;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = 1120;
        c.height = 560;
        c.getContext('2d').drawImage(img, 0, 0);
        return [c.toDataURL('image/webp', 0.939), c.toDataURL('image/jpeg', 0.935)];
      },
      'data:image/png;base64,' + src.toString('base64')
    );
    for (const [i, f] of ['card.webp', 'og.jpg'].entries()) {
      assert.ok(images[i].startsWith('data:image/'));
      fs.writeFileSync(f, Buffer.from(images[i].split(',')[1], 'base64'));
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
