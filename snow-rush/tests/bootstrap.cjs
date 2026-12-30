// The GPU may go away before the first frame, for example when switching
// tabs mid-load. Never start the race clock or strand a player at 90%.
const { tab, testBrowser, assert } = require('./browser.cjs');
async function run() {
  const browser = await testBrowser();
  try {
    const { page, press, waitRace, check } = await tab(browser, { width: 712, height: 400, touch: true });
    await page.evaluate(() => {
      const e = engine;
      e.settings.mute = true;
      e.settings.quality = 'high';
      const progress = e.loadProgress.bind(e);
      e.loadProgress = (value) => {
        progress(value);
        if (value >= 0.9 && !window.evicted && e.view?.gl) {
          window.evicted = true;
          e.view.gl.getContext().getExtension('WEBGL_lose_context').loseContext();
        }
      };
    });
    await press('#choose');
    await press('#launch');
    await waitRace();
    assert.deepEqual(
      await page.evaluate(() => [
        window.evicted,
        engine.state,
        engine.mode,
        engine.race.aiming,
        engine.race.tape.ticks,
      ]),
      [true, 'race', 'low', true, 0],
    );
    await press('#release');
    await page.evaluate(() => engine.frame(1 / 60));
    assert.ok(await page.evaluate(() => engine.race.started && engine.race.me.v > 30));
    await press('#pause');
    await press('#home');
    await page.evaluate(() => {
      engine.settings.quality = 'auto';
    });
    await press('#choose');
    await press('#launch');
    await waitRace();
    assert.equal(await page.evaluate(() => engine.mode), 'low');
    check();
    console.log('OK GPU loss at 90% load falls back without consuming the slingshot launch');
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
