const { tab, testBrowser, assert } = require('./browser.cjs');
const advance = (p, n = 1) =>
  p.evaluate(async (n) => {
    for (let i = 0; i < n; i++) engine.frame(1 / 60);
    await engine.view.settled?.();
    if (engine.race.aiming) engine.hud.update(engine.race, 0, []);
  }, n);
async function go() {
  const b = await testBrowser();
  try {
    for (const cfg of process.argv.slice(2)) {
      const [dims, mode = 'low', stage = '3', type = 'touch'] = cfg.split('-'),
        [width, height] = dims.split('x').map(Number);
      const touch = type === 'touch';
      const { page: p, press, waitRace, shot, check } = await tab(b, { width, height, touch });
      const name = 'sling-' + cfg + '-';
      const read = () =>
        p.evaluate(() => {
          const { mode, control, race: r } = engine;
          return {
            mode,
            id: r.id,
            aim: r.aiming,
            t: r.time,
            power: r.sling.power,
            dir: r.sling.direction,
            x: r.me.x,
            s: r.me.s,
            v: r.me.v,
            control: control.axis,
          };
        });
      await shot(name + 'menu');
      await p.evaluate(
        ([mode, id]) => {
          engine.settings.quality = mode;
          engine.course = Number(id);
        },
        [mode, stage],
      );
      await press('#choose');
      await press('#launch');
      await waitRace();
      await advance(p);
      let state = await read();
      assert.equal(state.aim, true);
      assert.equal(state.mode, mode);
      assert.equal(+stage, state.id);
      await shot(name + 'ready');
      const input = p.mouse;
      await input.move(width * 0.5, height * 0.49);
      await input.down();
      await input.move(width * 0.434, height * 0.81, { steps: 4 });
      await advance(p);
      await shot(name + 'pull');
      state = await read();
      console.log(name, state);
      assert.equal(state.power, 1);
      assert.equal(state.s, -4.2);
      assert.ok(state.dir > 0);
      await input.up();
      await advance(p);
      state = await read();
      assert.equal(state.aim, false);
      assert.ok(state.v > 48);
      await p.evaluate(() => engine.race.update(1.05, 0));
      await advance(p);
      if (touch) {
        const base = await p.locator('#joystick').boundingBox();
        await input.move(base.x + base.width * 0.5, base.y + base.height * 0.5);
        await input.down();
        await input.move(base.x + base.width * 0.67, base.y + base.height * 0.475, { steps: 3 });
        await advance(p);
        state = await read();
        assert.ok(state.control > 0.22 && state.control < 0.73);
        await p.touchscreen.tap(
          ...(await p.locator('#jump').evaluate((e) => {
            const b = e.getBoundingClientRect();
            return [b.x + b.width * 0.5, b.y + b.height * 0.5];
          })),
        );
        await advance(p);
        assert.ok(await p.evaluate(() => engine.race.me.air > 0));
        await shot(name + 'steer');
        await input.up();
        assert.equal((await read()).control, 0);
        await press('#turbo');
        await advance(p);
      } else await shot(name + 'steer');
      await press('#pause');
      await press('#home');
      await press('#choose');
      await p.waitForTimeout(370);
      await shot(name + 'choose');
      check();
      await p.close();
      console.log('OK', name);
    }
  } finally {
    await b.close();
  }
}
go().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
