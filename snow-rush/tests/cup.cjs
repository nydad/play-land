// Use the visible controls for each action. Run the regular fixed-step
// physics between them to exercise cup retries and cross-page storage.
const { tab, testBrowser, assert } = require('./browser.cjs');
async function run() {
  const browser = await testBrowser();
  try {
    const [dims = '390x844', cup = '1'] = process.argv.slice(2);
    const [width, height] = dims.split('x').map(Number);
    const { page, press, check, waitRace, shot } = await tab(browser, { width, height, touch: true });
    const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('snowRush.save.v1')));
    const area = +cup;
    const courses = [
      [3, 4, 5],
      [6, 7, 8],
      [9, 10, 11],
      [0, 1, 2],
    ][area];
    const start = async () => {
      await page.evaluate(() => {
        engine.settings.quality = 'low';
        engine.settings.mute = true;
      });
      await press('#choose');
      await press('[data-area="' + area + '"]');
      await page.waitForTimeout(275);
      await shot('cup-' + dims + '-' + area + '-choose');
      await press('#cup-start');
    };
    const play = async (i) => {
      await waitRace();
      const st = await page.evaluate(() => [engine.race.id, engine.cup.entry.round, engine.race.aiming]);
      assert.deepEqual(st, [courses[i], i, true]);
      await press('#release');
      await page.evaluate(() => {
        const g = engine,
          r = g.race;
        if (r.aiming) throw Error('Still aiming');
        for (let t = 0; !r.done && t < 220; t++) {
          r.update(0.5, 0);
          r.popEvents();
        }
        if (!r.done) throw Error('Did not finish');
        r.update(1.71, 0);
        g.frame(1 / 60);
      });
      await page.waitForSelector('#panel.results');
      await page.locator('.cup-score').waitFor({ state: 'visible' });
      await page.waitForTimeout(420);
      await shot('cup-' + dims + '-' + area + '-' + i);
      const result = await save(),
        score = result.cups[area];
      assert.equal(score.round, (i + 1) % 3);
      assert.equal(
        score.points.reduce((x, y) => x + y, 0),
        37 * score.round,
      );
      if (i === 2) assert.ok(score.best >= 1 && score.best <= 6);
      assert.ok(result.best[courses[i]].time > 20);
      const sum = await page.locator('.cup-score').innerText();
      console.log('Round', i + 1, score.points.join('/'), sum.split('\n').join(' '));
      const r = await page.locator('#next').boundingBox();
      assert.ok(
        r && r.x >= 0 && r.y >= 0 && r.x + r.width <= width + 1 && r.y + r.height <= height + 1,
        'next round action should fit viewport',
      );
    };
    await start();
    await play(0);
    await press('#retry');
    await play(0);
    const first = await save();
    await page.reload();
    assert.deepEqual((await save()).cups, first.cups);
    await start();
    await play(1);
    await press('#next');
    await play(2);
    await press('#next');
    await page.waitForSelector('#cup-start');
    await page.waitForTimeout(350);
    await shot('cup-' + dims + '-' + area + '-return');
    check();
    console.log('OK three rounds, retry, reload, cumulative score, best and exit', dims, area);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
