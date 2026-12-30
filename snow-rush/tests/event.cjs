const { tab, testBrowser, assert, installDriver } = require('./browser.cjs');
(async () => {
  const browser = await testBrowser();
  try {
    const [mode = 'low', dims = '390x844'] = process.argv.slice(2);
    const [width, height] = dims.split('x').map(Number);
    const { page: p, press, shot, check, waitRace } = await tab(browser, { width, height, touch: true });
    p.setDefaultTimeout(38000);
    const capture = (tag) => shot('daily-' + mode + '-' + dims + '-' + tag);
    await installDriver(p);
    await p.evaluate((q) => {
      engine.settings.quality = q;
      engine.settings.mute = true;
    }, mode);
    await press('#choose');
    await press('#daily');
    await p.waitForTimeout(380);
    await capture('pick');
    await press('#launch');
    await waitRace();
    await press('#release');
    const key = await p.evaluate(() => engine.race.course.key);
    assert.notEqual(key.split('-')[1], '0');
    assert.equal(await p.evaluate(() => engine.race.course.day === engine.dayTask.day), true);
    await p.evaluate(() => {
      const e = engine,
        r = e.race;
      if (r.aiming) throw Error('START did not release the sled');
      while (r.time < 4) {
        const x = drive(r);
        r.update(1 / 60, x);
        let es = r.popEvents();
        if (r.time > 3.5) e.view.update(1 / 60, es);
      }
      e.frame(1 / 60, 0);
    });
    await capture('play');
    await p.evaluate(() => {
      const e = engine,
        r = e.race;
      while (!r.done && r.time < 180) {
        r.update(1 / 60, drive(r));
        r.popEvents();
      }
      r.update(1.68, 0);
      e.frame(0.02, 0);
    });
    await p.waitForSelector('#panel.results .daily-result');
    assert.equal(await p.evaluate(() => engine.best.filter(Boolean).length), 0);
    assert.deepEqual(await p.evaluate(() => engine.stars), Array(12).fill(0));
    const pb = await p.evaluate(() => engine.daily.best.time);
    await p.waitForTimeout(380);
    await capture('results');
    await press('#replay');
    await p.evaluate(() => engine.playback.seek(8.3));
    assert.equal(await p.evaluate(() => engine.playback.track.race.course.key), key);
    await press('#replay-close');
    await press('#retry');
    await waitRace();
    assert.ok(await p.evaluate(() => engine.race.aiming && !!engine.race.ghost));
    await press('#release');
    await p.evaluate(() => engine.frame(1 / 60));
    assert.equal(await p.evaluate(() => engine.race.course.key), key);
    await press('#pause');
    await press('#home');
    await p.reload();
    assert.equal(await p.evaluate(() => engine.daily.best.time), pb);
    assert.equal(await p.evaluate(() => engine.course), 3);
    await press('#choose');
    await press('#daily');
    assert.ok(await p.locator('#daily b').isVisible());
    await p.waitForTimeout(380);
    await capture('record');
    await press('#back');
    await press('#choose');
    await press('#launch');
    await waitRace();
    assert.equal(await p.evaluate(() => engine.race.course.key), '3-0');
    assert.equal(await p.evaluate(() => engine.view.course.key), '3-0');
    check();
    console.log('OK daily layout, race, recap, replay, retry, reload, route isolation', mode, dims, pb);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
