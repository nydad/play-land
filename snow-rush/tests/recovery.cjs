// Exercise both renderers for a saved best. Evict the WebGL context during
// active play, exactly as a device might after switching back to the browser.
const { tab, options, chromium, assert } = require('./browser.cjs');
const { installDriver } = require('./browser.cjs');
(async () => {
  const browser = await chromium.launch(options);
  try {
    const { page: p, check, press, waitRace, shot } = await tab(browser, { width: 938, height: 528, touch: true });
    await installDriver(p);
    await p.evaluate(() => {
      engine.settings.quality = 'high';
      engine.settings.mute = true;
    });
    await press('#choose');
    await press('#launch');
    await waitRace();
    await press('#release');
    await p.evaluate(() => {
      const r = engine.race;
      if (r.aiming) throw Error('START did not launch');
      while (!r.done && r.time < 180) {
        r.update(1 / 60, drive(r, 3));
        r.popEvents();
      }
      r.update(0.85, 0);
      engine.frame(1 / 60);
    });
    await shot('recovery-victory');
    const [saved, seconds] = await p.evaluate(() => {
      engine.race.update(0.85, 0);
      engine.frame(1 / 60);
      const { route, time } = engine.best[3];
      return [route.length, time];
    });
    // The line is stored at 20 samples/second, 16 base64 characters each.
    assert.ok(saved > 0 && Math.abs(saved - seconds * 320) < 32);
    await press('#retry');
    await waitRace();
    await press('#release');
    await p.evaluate(() => {
      const r = engine.race;
      if (r.aiming) throw Error('Retry launch blocked');
      if (!r.ghost) throw Error('Best line missing');
      window.tryAt = (time) => {
        while (r.time < time) {
          r.update(1 / 60, 0);
          r.popEvents();
        }
        engine.frame(1 / 60, 0);
      };
    });
    for (const time of [0.6, 1, 1.6, 2.4]) {
      await p.evaluate((t) => tryAt(t), time);
      await shot('recovery-ghost-' + time);
    }
    const prior = await p.evaluate(() => {
      const r = engine.race,
        gl = engine.view.gl.getContext();
      if (!engine.view.ghost || !r.shadow) throw Error('No 3D ghost');
      gl.getExtension('WEBGL_lose_context').loseContext();
      return [r.time, r.me.s, r.charge, r.place, r.tape.ticks];
    });
    await p.waitForSelector('#game[data-render="low"][data-state="paused"]', { timeout: 32000 });
    assert.deepEqual(
      await p.evaluate(() => {
        const r = engine.race;
        return [r.time, r.me.s, r.charge, r.place, r.tape.ticks];
      }),
      prior,
    );
    await press('#resume');
    await p.evaluate(() => tryAt(2.85));
    await shot('recovery-low');
    await p.evaluate(() => {
      engine.race.update(150, 0);
      engine.frame(1 / 60);
    });
    await p.waitForSelector('#panel.results');
    await press('#replay');
    await p.waitForSelector('#game[data-state=replay]');
    await p.evaluate(() => engine.playback.seek(6.8));
    await press('#replay-close');
    await press('#home');
    await p.reload();
    assert.equal(await p.evaluate(() => engine.best[3].route.length), saved);
    await press('#settings');
    await press('[data-opt="low"]');
    await press('#ok');
    await press('#choose');
    await press('#launch');
    await waitRace();
    await press('#release');
    await p.evaluate(() => {
      engine.race.update(2.4, 0);
      engine.race.popEvents();
      engine.frame(0.016, 0);
    });
    assert.equal(await p.evaluate(() => engine.race.riders.length), 6);
    assert.ok(await p.evaluate(() => engine.race.shadow?.alpha > 0.3));
    await shot('recovery-low-reload');
    await press('#pause');
    await press('#pause-settings');
    await press('[data-opt="off"]');
    await press('#ok');
    await press('#restart');
    await waitRace();
    assert.ok(await p.evaluate(() => !engine.race.ghost));
    check();
    console.log('OK high → low recovery, current race and personal best preserved, ghost toggles on retry');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
