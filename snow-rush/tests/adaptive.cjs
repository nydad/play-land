// Force a mobile WebGL path on the test GPU. Only the incoming frame
// intervals are simulated: the renderers, slingshot, UI and recovery are real.
const { tab, testBrowser, assert } = require('./browser.cjs');

async function run() {
  const browser = await testBrowser();
  try {
    const { page, check, press, waitRace } = await tab(browser, { touch: true, width: 390, height: 844 });
    await page.evaluate(() => {
      engine.has3d = true;
      engine.settings.mute = true;
      window.tick = (ms) => engine.runFrame(ms);
      window.where = () => {
        const r = engine.race;
        return [r.time, r.me.s, r.tape.ticks, r.place, r.charge, r.course.key];
      };
    });
    await press('#choose');
    await press('#launch');
    await waitRace();
    const at = await page.evaluate(() => {
      if (!engine.view.gl || !engine.automatic) throw Error('Expected automatic WebGL');
      if (engine.view.gl.info.memory.textures < 10) throw Error('Scene textures were not uploaded');
      for (let i = 0; i < 5; i++) tick(180);
      const before = where();
      if (engine.mode !== 'high') throw Error('Premature fallback');
      tick(180);
      return before;
    });
    await page.waitForSelector('#game[data-state="race"][data-render="low"]');
    assert.deepEqual(await page.evaluate(() => where()), at);
    assert.equal(at[2], 0);
    assert.ok(await page.evaluate(() => engine.race.aiming));
    await page.mouse.move(195, 340);
    await page.mouse.down();
    await page.mouse.move(195, 610);
    await page.mouse.up();
    await page.evaluate(() => {
      const r = engine.race;
      if (r.aiming || r.sling.power < 0.99) throw Error('Full pull did not release the sled');
      engine.frame(1 / 60);
    });
    assert.ok(await page.evaluate(() => engine.race.me.v > 48));
    await press('#pause');
    await press('#restart');
    await waitRace();
    assert.equal(await page.evaluate(() => engine.mode), 'low');
    assert.ok(await page.evaluate(() => engine.race.aiming && !engine.race.tape.ticks));
    check();
    console.log('OK overload detection, slingshot preservation, perfect launch and warm retry');
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
