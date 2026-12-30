const { tab, testBrowser, assert } = require('./browser.cjs');
const { installDriver } = require('./browser.cjs');
async function run() {
  const [quality = 'low', dims = '390x844', course = '3', wear = '1'] = process.argv.slice(2);
  const [width, height] = dims.split('x').map(Number);
  const browser = await testBrowser();
  try {
    const { page: p, press, shot, check, waitRace } = await tab(browser, { width, height, touch: width < 950 });
    await p.evaluate(
      ([q, c, k]) => {
        engine.course = +c;
        engine.kit = +k;
        engine.stars = engine.stars.map((_, i) => Number(i === 1));
        engine.settings.quality = q;
      },
      [quality, course, wear],
    );
    const snap = async (tag) => shot('review-' + quality + '-' + course + '-' + dims + '-' + tag);
    const evaluate = (expr) => p.evaluate('engine.' + expr);
    await press('#choose');
    await press('#launch');
    await waitRace();
    await snap('start');
    await press('#release');
    assert.equal(await evaluate('race.aiming'), false);
    await installDriver(p);
    console.log(
      'run',
      await p.evaluate(() => {
        const r = engine.race;
        while (!r.done && r.time < 180) {
          const x = drive(r);
          if (r.charge === 1 && !r.me.boost) r.inputBoost();
          r.update(1 / 60, x);
          r.popEvents();
        }
        r.update(1.68, 0);
        engine.frame(0.016);
        return [r.me.finish, r.finishPlace, r.stats.tricks, r.tape.marks.length, r.tape.index.length];
      }),
    );
    assert.equal(await evaluate('mode'), quality);
    const save = await p.evaluate(() => localStorage.getItem('snowRush.save.v1'));
    await p.waitForTimeout(1120);
    await snap('results');
    await press('#replay');
    await p.waitForSelector('#game[data-state=replay]');
    await press('#replay-rate');
    assert.equal(await evaluate('playback.rate'), 0.5);
    await p.evaluate(() => engine.playback.update(0.1, 16.6));
    assert.ok(Math.abs((await evaluate('playback.track.position')) - 0.05) < 0.001);
    await press('#replay-toggle');
    assert.equal(await evaluate('playback.playing'), false);
    for (const [tag, s] of [
      ['speed', 2.2],
      ['flip', 4.97],
      ['ridge', 12.6],
      ['air', 17.6],
    ]) {
      await p.locator('#seek').evaluate((el, s) => {
        el.value = String(s);
        el.dispatchEvent(new Event('input'));
      }, s);
      await p.waitForFunction(() => engine.playback.request == null);
      assert.ok(Math.abs((await evaluate('playback.track.position')) - s) < 0.02);
      await snap(tag);
      if (quality === 'high') {
        for (const angle of ['front', 'sky']) {
          await press('#replay-camera');
          await snap(tag + '-' + angle);
        }
        await press('#replay-camera');
      }
    }
    await p.keyboard.press('ArrowLeft');
    assert.ok(Math.abs((await evaluate('playback.track.position')) - 14.6) < 0.02);
    await p.evaluate(() => {
      engine.playback.seek(0);
      engine.playback.setRunning(true);
      engine.playback.update(100, 16.6);
    });
    assert.equal(await evaluate('playback.track.ended'), true);
    assert.equal(await evaluate('playback.playing'), false);
    assert.equal(await evaluate('playback.track.race.me.finish'), await evaluate('race.me.finish'));
    await press('#replay-toggle');
    assert.equal(await evaluate('playback.playing'), true);
    await p.keyboard.press('Escape');
    assert.equal(await evaluate('state'), 'results');
    assert.equal(await p.evaluate(() => localStorage.getItem('snowRush.save.v1')), save);
    await press('#retry');
    await waitRace();
    await snap('retry');
    assert.ok(await evaluate('race.aiming && !engine.race.started && !engine.race.tape.ticks'));
    assert.ok(await evaluate('race.me.s === 0'));
    check();
    console.log('OK replay, frame seeking, slow motion, record integrity and reset', quality, dims);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
