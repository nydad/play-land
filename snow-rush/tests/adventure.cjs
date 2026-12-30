// Play the shipped adventure loop using ordinary controls and a deterministic
// wall clock. The only acceleration is to skip rendering between samples.
const { tab, testBrowser, assert } = require('./browser.cjs');
const esbuild = require('esbuild');
const build = () =>
  esbuild.build({
    stdin: {
      contents: "import {driveJourney} from './tests/village-drive.mjs'; window.driveJourney=driveJourney;",
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
  });

async function run() {
  const browser = await testBrowser();
  const quality = process.argv[2] || 'low';
  const snaps = !!process.env.VILLAGE_SHOTS;
  const road = (await build()).outputFiles[0].text;
  try {
    const { page: p, press, waitRace, shot, check } = await tab(browser, { width: 390, height: 844, touch: true });
    const snap = async (name) => {
      if (snaps) await shot('adventure/run-' + quality + '-' + name);
    };
    const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('snowRush.save.v1')));
    const advance = (turns, drive = false) =>
      p.evaluate(
        async ({ turns, drive }) => {
          const e = engine,
            r = e.race,
            dt = 1 / 24;
          const view = e.view,
            draw = view.draw;
          view.draw = () => {};
          const event = e.audio.update,
            notes = [];
          e.audio.update = (dt, j, events) => {
            notes.push(...events.map((q) => q.type));
          };
          for (let i = 0; i < turns && e.state === 'race'; i++) {
            if (drive && !r.done) {
              const target = drive === 'cranes' ? r.treasures.find((q) => !q.found) : null;
              const [dx, dz] = driveJourney(r, dt, false, target);
              const c = Math.cos(r.lens.yaw),
                s = Math.sin(r.lens.yaw);
              e.gamepadAxis = dx * c + dz * s;
              e.gamepadDepth = dz * c - dx * s;
            }
            e.frame(dt);
            if (!Number.isFinite(r.me.x) || !Number.isFinite(r.lens.eye.y)) throw Error('bad integration');
          }
          view.draw = draw;
          e.audio.update = event;
          e.gamepadAxis = e.gamepadDepth = 0;
          view.draw();
          await view.settled?.();
          return {
            notes,
            state: e.state,
            done: r.done,
            found: r.order,
            house: r.me.houseId,
            goal: r.village.goal.houseId,
            yaw: r.lens.yaw,
            air: r.me.air,
            mode: e.mode,
            theme: r.village.theme,
          };
        },
        { turns, drive },
      );
    await p.evaluate((q) => {
      engine.settings.quality = q;
      engine.save();
    }, quality);
    await press('#how');
    assert.ok(await p.locator('#panel.help').isVisible());
    await press('#ok');
    await press('#villages');
    assert.equal(await p.locator('[data-village]').count(), 8);
    await snap('album');
    await press('#back');
    await press('#villages');
    await press('[data-village="0"]');
    await waitRace();
    assert.ok(await p.locator('#game.adventure').isVisible());
    for (const selector of ['#speed', '#clock', '#rank', '#progress', '#callout', '#guide', '#load-course'])
      assert.equal(await p.locator(selector).isVisible(), false);
    await press('#release');
    const started = await advance(81);
    assert.equal(started.mode, quality);
    assert.deepEqual(started.found, [0]);
    assert.ok(started.notes.includes('rescue') && started.notes.includes('roof'));
    assert.equal(started.air, 0);
    await p.evaluate(async () => {
      const a = engine.audio;
      await Promise.all([a.ready, a.scoreReady]);
      if (!a.clips.wishes || a.bgm?.buffer !== a.clips.wishes) throw Error('Missing adventure score');
    });
    await press('#radar');
    assert.equal(await p.locator('[data-crane]').count(), 3);
    assert.equal(await p.locator('[data-aim]').count(), 3);
    await snap('map');
    await press('[data-crane="0"]');
    await advance(18);
    await press('#pause');
    await press('#pause-help');
    await press('#ok');
    await press('#home');
    assert.ok((await read()).album.keeps[0].saved === 1);
    await p.reload();
    await p.addScriptTag({ content: road });
    assert.equal(await p.locator('#villages').getAttribute('aria-label'), '마을 탐험 이어하기');
    await press('#villages');
    await press('[data-village="0"]');
    await waitRace();
    assert.ok(!(await p.locator('#sling').isVisible()));
    assert.equal(await p.locator('#flock button.safe').count(), 1);
    for (let i = 0; i < 8; i++) {
      if (i > 0) {
        await press('#next-village');
        await waitRace();
        await p.setViewportSize(i % 2 ? { width: 844, height: 390 } : { width: 390, height: 844 });
        await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        await advance(1);
        await snap(i + '-aim');
        await press('#release');
        assert.deepEqual((await advance(70)).found, [0]);
      }
      assert.equal(await p.evaluate(() => engine.race.village.theme), i);
      const goal = await advance(4200, 'cranes');
      assert.equal(goal.mode, quality);
      assert.ok(goal.done, 'home in village ' + i);
      assert.equal(goal.state, 'results');
      assert.equal(goal.goal, goal.house);
      assert.equal(goal.found.length, 3);
      assert.equal(goal.notes.filter((e) => e === 'finish').length, 1);
      assert.ok(goal.notes.includes('jump') && goal.notes.includes('land'));
      await p.waitForSelector('#panel.welcome');
      const k = (await read()).album.keeps[i];
      assert.deepEqual([k.complete, k.saved, k.roof, k.cranes], [true, 0, null, 7]);
      if (i === 0 || i === 7) await snap('family-' + i);
      console.log('OK adventure', quality, i, 'family home, cranes saved, next village');
    }
    await press('#next-village');
    await p.waitForSelector('#panel.villages');
    assert.equal(await p.locator('.town-card .cranes i.gold').count(), 24);
    assert.equal(await p.locator('.town-card .baby-row .safe').count(), 24);
    await snap('complete');
    await press('#back');
    await press('#locker');
    assert.equal(await p.locator('.suit:disabled').count(), 0);
    assert.equal(await p.locator('.trail:disabled').count(), 0);
    await press('[data-suit="3"]');
    await press('[data-trail="5"]');
    await press('#back');
    await p.reload();
    assert.deepEqual(await p.evaluate(() => [engine.kit, engine.trail, engine.stars.some(Boolean)]), [3, 5, false]);
    await press('#choose');
    await press('#launch');
    await waitRace();
    assert.equal(await p.evaluate(() => !!engine.race.village), false);
    await press('#pause');
    await press('#home');
    await press('#villages');
    await press('[data-village="0"]');
    await waitRace();
    assert.equal(await p.evaluate(() => !!engine.race.village), true);
    assert.equal(await p.locator('#flock button.safe').count(), 0);
    await press('#pause');
    await press('#restart');
    await waitRace();
    assert.equal(await p.evaluate(() => engine.view.race === engine.race), true);
    await press('#release');
    await advance(84);
    assert.equal((await read()).album.keeps[0].saved, 1);
    if (quality === 'high' && browser.browserType().name() === 'chromium') {
      const getState = () =>
        p.evaluate(() => {
          const j = engine.race;
          return [j.time, j.found, j.order, j.me.x, j.me.z, j.me.houseId, j.charge, j.me.v];
        });
      const before = await getState();
      await p.evaluate(() => engine.view.gl.getContext().getExtension('WEBGL_lose_context').loseContext());
      await p.waitForSelector('#game[data-render=low][data-state=paused]');
      assert.deepEqual(await getState(), before);
      await press('#resume');
      await waitRace();
      assert.deepEqual((await advance(6)).found, [0]);
      console.log('OK WebGL eviction preserves the journey');
    }
    await press('#pause');
    await press('#restart');
    await waitRace();
    assert.deepEqual((await read()).album.keeps[0], { saved: 0, roof: null, complete: true, cranes: 7 });
    assert.ok(await p.locator('#sling').isVisible());
    check();
    console.log('OK checkpoint, gear without race records, mode switch, retry, soundtrack');
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
