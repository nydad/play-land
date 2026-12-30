// Requires an isolated debug build (see tests/browser.cjs). Exercise the two
// CPU paths, including loss of the transferred surface in the middle of play.
const { tab, testBrowser, assert } = require('./browser.cjs');

async function displayed(page) {
  const pixels = await page.evaluate(async () => {
    const v = engine.view;
    await v.settled();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    // Read the canvas shown to the player. The HUD is a separate layer.
    const c = document.createElement('canvas');
    c.width = 40;
    c.height = 24;
    const g = c.getContext('2d');
    g.drawImage(document.getElementById('world'), 0, 0, c.width, c.height);
    const sample = g.getImageData(0, 0, c.width, c.height);
    return Array.from(new Uint32Array(sample.data.buffer));
  });
  assert.ok(new Set(pixels).size > 120, 'the streets, roofs and sky reached the display');
  return pixels;
}

async function scenario(browser, forceSync) {
  const { page, press, waitRace, check, shot } = await tab(browser, {
    width: 390,
    height: 844,
    touch: true,
    forceSync,
  });
  try {
    const theme = forceSync ? 1 : 0;
    await page.evaluate((theme) => {
      engine.settings.mute = true;
      engine.settings.quality = 'low';
      engine.album.theme = theme;
    }, theme);
    await press('#villages');
    await press(`[data-village="${theme}"]`);
    await waitRace();
    const start = await page.evaluate(() => {
      const { race: j, view: v } = engine;
      const { left, right, rider } = v.slingProjection();
      const p = v.project(j.me.x, j.me.y, j.me.z);
      return {
        low: engine.mode === 'low' && v.ready && j.aiming,
        theme: v.theme,
        worker: !!v.worker,
        main: !!v.painter,
        projection: left.x < rider.x && rider.x < right.x && rider.y === p.y && p.k > 0 && p.visible,
        width: v.w,
        height: v.h,
      };
    });
    assert.equal(start.theme, theme);
    assert.ok(start.low && start.projection && start.height > start.width);
    assert.notEqual(start.worker, start.main);
    if (forceSync) assert.ok(start.main);
    else if (process.env.BROWSER !== 'webkit' && (await page.evaluate(() => navigator.hardwareConcurrency > 1)))
      assert.ok(start.worker);
    await displayed(page);
    if (process.env.VILLAGE_SHOTS) await shot('litejourney/launch-' + theme);
    const rescued = await page.evaluate(async () => {
      const { race: j, view: v } = engine;
      j.release(1, 0);
      // Request frames faster than the worker can accept. The newest state
      // should always be presented once the queue settles.
      for (let n = 0; n < 76 && !j.found[0]; n++) engine.frame(1 / 30);
      for (let n = 0; n < 6; n++) engine.frame(1 / 30);
      await v.settled();
      return j.found[0] && j.companions[0].free && !v.busy && !v.dirty;
    });
    assert.ok(rescued, 'a full launch reaches the first friend');
    if (process.env.VILLAGE_SHOTS) await shot('litejourney/rescue-' + theme);
    const before = await displayed(page);
    await page.evaluate(() => {
      engine.race.lens.turn(Math.PI * 0.74, 0.3);
      for (let i = 0; i < 10; i++) engine.frame(1 / 30);
    });
    const after = await displayed(page);
    assert.ok(
      after.filter((color, i) => before[i] !== color).length > before.length * 0.6,
      'turning exposes a new side of the scene',
    );
    await page.setViewportSize({ width: 844, height: 390 });
    await page.evaluate(() => {
      engine.resize();
      engine.frame(1 / 60);
    });
    assert.ok(await page.evaluate(() => engine.view.w > engine.view.h && engine.race.lens.w > engine.race.lens.h));
    await displayed(page);
    if (process.env.VILLAGE_SHOTS) await shot('litejourney/rotate-' + theme);
    // Position the rider beside an actual secret perch, then ease onto it.
    // A collection event starts the short flight away from the roof.
    const spot = await page.evaluate(() => {
      const { race: j, view: v } = engine;
      const q = j.treasures[0];
      const x = q.x + 1.84,
        z = q.z + 1.99;
      const p = j.me;
      Object.assign(p, {
        x,
        y: j.village.surface(x, z),
        z,
        houseId: q.houseId,
        air: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        v: 0,
        yaw: 0,
      });
      j.tilt(true);
      j.lens.turn(0);
      j.lens.facing = j.lens.yaw = j.lens.dragPitch = 0;
      j.lens.tick(j, 0);
      v.update(0, []);
      v.draw();
      const eye = v.project(q.x, q.y + 1.1, q.z);
      return eye.visible && !q.found;
    });
    assert.ok(spot);
    if (process.env.VILLAGE_SHOTS) await shot('litejourney/crane-' + theme);
    const landed = await page.evaluate(async () => {
      const { race: j, view: v } = engine;
      const q = j.treasures[0];
      j.me.x = q.x;
      j.me.z = q.z;
      j.me.y = q.y;
      engine.frame(1 / 30);
      await v.settled();
      return q.found && q.age < 0.85;
    });
    assert.ok(landed, 'landing on the secret roof wakes the paper crane');
    await page.evaluate(() => {
      for (let k = 0; k < 12; k++) engine.frame(1 / 12);
    });
    await displayed(page);
    assert.ok(await page.evaluate(() => engine.race.treasures[0].age >= 0.85));
    if (start.worker) {
      const recovered = await page.evaluate(async () => {
        const { race: j, view: v } = engine;
        const previous = v.canvas;
        engine.frame(1 / 60);
        const settled = v.settled();
        v.worker.dispatchEvent(new ErrorEvent('error', { cancelable: true }));
        await settled;
        return (
          !v.worker &&
          v.ready &&
          !!v.painter &&
          v.canvas !== previous &&
          v.canvas === document.getElementById('world') &&
          v.race === j &&
          j.found[0]
        );
      });
      assert.ok(recovered, 'loss of a worker resumes play on the main thread');
      await displayed(page);
    }
    const stages = forceSync ? [4, 6] : [2, 3, 5, 7];
    for (const id of stages) {
      const started = await page.evaluate(async (id) => {
        await engine.adventureStart(id, true);
        engine.frame(1 / 60);
        const { view: v, race: j } = engine;
        return v.theme === id && v.ready && j.aiming && j.village.theme === id && j.treasures.length === 3;
      }, id);
      assert.ok(started, 'starting village ' + id);
      await displayed(page);
      if (process.env.VILLAGE_SHOTS) await shot('litejourney/world-' + id);
      const found = await page.evaluate(async () => {
        const { race: j, view: v } = engine;
        j.release(1, 0);
        for (let n = 0; n < 23 && !j.found[0]; n++) engine.frame(0.1);
        await v.settled();
        return j.found[0] && j.companions[0].free && !v.busy;
      });
      assert.ok(found, 'saving the first chick in village ' + id);
    }
    check();
    console.log(
      'OK village',
      start.worker ? 'worker + recovery' : 'synchronous',
      'launch, rescue, camera, rotation, crane, villages',
      [theme, ...stages].join(','),
    );
  } finally {
    await page.close();
  }
}

async function run() {
  const browser = await testBrowser();
  try {
    await scenario(browser, false);
    await scenario(browser, true);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
