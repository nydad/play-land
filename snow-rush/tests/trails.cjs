// Regression coverage for persistence, the wake shader, a WebGL-free worker
// and the two headlines competing for limited space on 320-pixel screens.
const { tab, testBrowser, assert } = require('./browser.cjs');
async function run(mode) {
  const browser = await testBrowser();
  try {
    const { page, press, waitRace, check, shot } = await tab(browser, { width: 320, height: 568, touch: true });
    await page.evaluate((mode) => {
      engine.settings.quality = mode;
      engine.settings.mute = true;
      engine.stars.fill(0);
      engine.stars.splice(0, 4, 31, 31, 31, 30);
      engine.badgeCount();
    }, mode);
    await press('#locker');
    assert.equal(await page.locator('.trail:disabled').count(), 4);
    await page.waitForTimeout(310);
    await shot('locker-locked-' + mode);
    await press('#back');
    await page.evaluate(() => {
      engine.stars.fill(31);
      engine.badgeCount();
    });
    await press('#locker');
    assert.equal(await page.locator('.trail:disabled').count(), 0);
    await press('[data-trail="4"]');
    assert.equal(await page.locator('.trail[aria-pressed="true"]').getAttribute('data-trail'), '4');
    await shot('locker-equipped-' + mode);
    await press('#done-locker');
    await page.reload();
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.evaluate(() => engine.trail), 4);
    await press('#choose');
    await press('#launch');
    await waitRace();
    const inspect = await page.evaluate(async () => {
      const e = engine;
      let draws = 0;
      const draw = e.view.draw.bind(e.view);
      e.view.draw = () => {
        draws++;
        draw();
      };
      e.idleFrames = 54;
      const t = e.hud.launchT;
      for (let i = 0; i < 30; i++) e.runFrame(17);
      if (draws || e.race.tape.ticks || e.hud.launchT === t) throw Error('Idle scene not held');
      e.resize();
      e.runFrame(17);
      if (!draws) throw Error('No redraw on resize');
      e.control.start(88, 160, 230);
      e.control.drag({ pointerId: 88, clientX: 160, clientY: 510 });
      e.runFrame(17);
      e.control.end(88);
      e.runFrame(36);
      await e.view.settled?.();
      return [e.mode, e.race.sling.power, e.race.trail, e.race.started, document.querySelector('#counter').textContent];
    });
    assert.deepEqual(inspect, [mode, 1, 4, true, 'PERFECT!']);
    const frame = await page.evaluate(() => {
      const span = document.querySelector('#counter span');
      const anim = span.getAnimations()[0];
      let min = Infinity,
        max = -Infinity;
      if (anim) {
        anim.pause();
        for (let i = 0; i <= 620; i += 10) {
          anim.currentTime = i;
          const box = span.getBoundingClientRect();
          min = Math.min(min, box.left);
          max = Math.max(max, box.right);
        }
        anim.currentTime = 130;
      }
      return [min, max];
    });
    assert.ok(frame[0] >= 0 && frame[1] <= 320 && frame[1] > frame[0], JSON.stringify(frame));
    await shot('perfect-' + mode);
    const palette = await page.evaluate(async () => {
      const e = engine;
      e.hud.message(e.race, 'BUMP!');
      if (document.querySelector('#counter').textContent) throw Error('Launch caption covers contact');
      e.race.charge = 0.8;
      e.race.inputBoost();
      for (let i = 0; i < 7; i++) e.frame(1 / 24);
      await e.view.settled?.();
      return e.view.wake?.ribbons?.palette?.name;
    });
    if (mode === 'high') assert.equal(palette, '별빛');
    await shot('wake-' + mode);
    check();
    console.log('OK', mode, 'unlocks, persistence, idle, launch bounds', frame, 'caption hand-off, boost');
  } finally {
    await browser.close();
  }
}
run(process.argv[2] || 'low').catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
