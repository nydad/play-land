// Drive the same update, camera, sound, HUD, and save loop that runs in a
// match. Skip drawing between observations, never teleport the rider.
const { tab, testBrowser, assert } = require('./browser.cjs');
const quality = process.argv[2] || 'low';
const sync = process.argv.includes('--sync');
const mobile = process.env.BROWSER !== 'webkit';
const tag = 'downhill-' + (process.env.BROWSER || 'chromium') + '-' + quality + (sync ? '-sync' : '');
(async () => {
  const browser = await testBrowser();
  try {
    const {
      page: p,
      press,
      check,
      shot,
      waitRace,
    } = await tab(browser, { width: 390, height: 844, touch: true, forceSync: sync });
    const snap = (n) => shot(tag + '-' + n);
    const preview = async (n) =>
      p.evaluate(async (n) => {
        const e = engine,
          v = e.view,
          r = e.race,
          d = v.draw;
        v.draw = () => {};
        try {
          for (let i = 0; i < n; i++) e.frame(1 / 60);
        } finally {
          v.draw = d;
        }
        v.draw();
        await v.settled?.();
        const a = r.me;
        return {
          charge: r.charge,
          s: a.s,
          score: r.score,
          v: a.v,
          depth: e.forward(),
          axis: e.axis(),
          air: a.air,
          flight: a.flight,
          boost: a.boost,
          power: r.sling.power,
          turn: a.turn,
          kind: a.kind,
        };
      }, n);
    await p.evaluate((q) => {
      engine.settings.quality = q;
      engine.settings.mute = true;
      engine.save();
    }, quality);
    await press('#how');
    assert.ok((await p.locator('#panel-title').textContent()).includes('다운힐'));
    await press('#ok');
    await press('#routebook');
    assert.equal(await p.locator('[data-slope]').count(), 8);
    assert.equal(await p.locator('[data-slope] .cranes .gold').count(), 0);
    await press('#back');
    await press('#play');
    await waitRace();
    assert.deepEqual(
      await p.evaluate(() => [engine.mode, engine.race.descent, engine.race.village.theme, !!engine.view.ready]),
      [quality, true, 0, true],
    );
    assert.ok(await p.locator('#game.descent #sling').isVisible());
    for (const id of ['rank', 'radar', 'flock', 'progress', 'clock', 'guide', 'callout', 'load-course', 'downhill'])
      assert.ok(!(await p.locator('#' + id).isVisible()), id + ' should be hidden');
    assert.ok(await p.locator('#effects').isVisible(), 'sling layer at launch');
    await snap('sling');
    await p.mouse.move(195, 385);
    await p.mouse.down();
    await p.mouse.move(195, 719, { steps: 4 });
    assert.ok((await preview(2)).power > 0.97);
    await snap('aim');
    await p.mouse.up();
    const a = await preview(82);
    assert.ok(a.s > 35 && a.v > 30 && a.score > 0 && !a.air, a.kind);
    assert.ok(await p.locator('#downhill').isVisible());
    assert.equal(await p.locator('#effects').isVisible(), quality === 'high', 'one color buffer in lightweight mode');
    if (mobile) {
      const channel = await p.context().newCDPSession(p);
      const send = (type, ...touchPoints) => channel.send('Input.dispatchTouchEvent', { type, touchPoints });
      const point = async (id, selector) => {
        const b = await p.locator(selector).boundingBox();
        return { id, x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) };
      };
      const origin = await point(1, '#joystick');
      const stick = { ...origin, x: origin.x + 20, y: origin.y - 41 };
      const tap2 = async (selector) => {
        const action = await point(2, selector);
        await send('touchStart', stick, action);
        await send('touchEnd', action);
      };
      await send('touchStart', origin);
      await send('touchMove', stick);
      const b = await preview(3);
      assert.ok(b.axis > 0.25 && b.depth < -0.7);
      await tap2('#jump');
      assert.equal((await preview(9)).flight, 'jump');
      await tap2('#jump');
      const c = await preview(3);
      assert.ok(c.flight === 'kick' && c.turn > 0);
      await tap2('#turbo');
      const d = await preview(3);
      assert.ok(d.boost > 0 && d.charge < c.charge && d.v > c.v);
      await snap('kick');
      await send('touchEnd', stick);
      const e = await preview(1);
      assert.equal(e.axis, 0);
      assert.equal(e.depth, 0);
    } else {
      await press('#jump');
      assert.equal((await preview(7)).flight, 'jump');
      await press('#jump');
      assert.equal((await preview(3)).flight, 'kick');
      await press('#turbo');
      assert.ok((await preview(2)).boost > 0);
    }
    await press('#pause');
    await press('#pause-help');
    await press('#ok');
    await press('#resume');
    await p.keyboard.down('ArrowLeft');
    await p.keyboard.down('w');
    const dir = await preview(3);
    assert.equal(dir.axis, -1);
    assert.equal(dir.depth, -1);
    await p.keyboard.up('ArrowLeft');
    await p.keyboard.up('w');
    await p.setViewportSize({ width: 844, height: 390 });
    await preview(8);
    await snap('wide');
    await press('#pause');
    await press('#restart');
    await waitRace();
    await p.setViewportSize({ width: 390, height: 844 });
    assert.equal(await p.evaluate(() => engine.race.time), 0);
    console.log('ok', tag, 'pull, joystick, acceleration, kick, boost, keyboard, help, rotation, restart');
    for (let id = 0; id < 8; id++) {
      if (id !== 0) {
        await press('#next-run');
        await waitRace();
      }
      assert.equal(await p.evaluate(() => engine.race.village.theme), id);
      assert.ok(await p.locator('#sling').isVisible());
      await press('#release');
      const run = await p.evaluate(async () => {
        const e = engine,
          v = e.view,
          j = e.race,
          d = v.draw;
        v.draw = () => {};
        const p = j.me,
          town = j.village;
        let count = 0,
          prev = p.s;
        try {
          while (e.state === 'race' && count++ < 3600) {
            const q = town.cranes.find((q) => q.s >= p.s);
            const x =
              q && q.s - p.s < 112
                ? Math.max(
                    -1,
                    Math.min(1, (q.x - town.center(q.s) - p.x + town.center(p.s)) * 0.22 - p.lateral * 0.017),
                  )
                : 0;
            e.frame(1 / 30, x);
            if (!(p.s >= prev - 0.01 && Number.isFinite(j.lens.pitch))) throw Error('invalid rider ' + p.s);
            prev = p.s;
          }
        } finally {
          v.draw = d;
        }
        v.draw();
        await v.settled?.();
        return [e.state, j.cranes, j.transfers, j.score, j.time, e.runs.routes[town.theme].runs];
      });
      assert.equal(run[0], 'results');
      assert.equal(run[1], 7);
      assert.ok(run[2] > 17 && run[3] > 2500 && run[4] > 30 && run[4] < 90);
      assert.equal(run[5], 1);
      assert.equal(await p.locator('#panel.summit .cranes .gold').count(), 3);
      assert.equal(await p.locator('#crane-track .gold').count(), 3);
      if (id === 0 || id === 7) await snap('end' + id);
      console.log('ok', tag, id, run.slice(1, 5));
    }
    await press('#home');
    await p.reload();
    await press('#routebook');
    assert.equal(await p.locator('[data-slope] .cranes .gold').count(), 24);
    assert.equal(await p.locator('[data-slope="7"].selected').count(), 1);
    await snap('collected');
    await press('#back');
    await press('#locker');
    assert.equal(await p.locator('.suit:disabled,.trail:disabled').count(), 0);
    await press('[data-suit="3"]');
    await press('[data-trail="5"]');
    await press('#back');
    await p.reload();
    assert.deepEqual(
      await p.evaluate(() => [
        engine.kit,
        engine.trail,
        engine.stars.some(Boolean),
        engine.album.keeps.some((k) => k.cranes),
      ]),
      [3, 5, false, false],
    );
    await press('#routebook');
    await press('[data-slope="3"]');
    await waitRace();
    await press('#release');
    const before = await preview(31);
    if (quality === 'high') {
      await p.evaluate(() => engine.view.gl.getContext().getExtension('WEBGL_lose_context').loseContext());
      await p.waitForSelector('#game[data-render=low][data-state=paused]');
      await press('#resume');
    } else if (await p.evaluate(() => !!engine.view.worker)) {
      await p.evaluate(() => engine.view.worker.onerror(new Event('error')));
      await p.waitForFunction(() => !engine.view.worker && engine.view.ready);
    }
    const after = await preview(0);
    assert.ok(!(await p.locator('#effects').isVisible()), 'low mode restored after renderer loss');
    assert.equal(before.s, after.s);
    assert.equal(before.score, after.score);
    assert.ok((await preview(26)).s > after.s);
    await press('#pause');
    await press('#home');
    await press('#play');
    await waitRace();
    assert.equal(await p.evaluate(() => engine.race.village.theme), 3);
    check();
    console.log('ok', tag, '3 cranes on all 8 routes, gear, persistence, independent saves, fallback and resume');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
