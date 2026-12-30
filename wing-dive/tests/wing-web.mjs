// Browser-level coverage of the real input handlers and end-of-flight flow.
// The debug build provides the simulation clock so tests can advance through
// a long run without waiting 70 seconds or altering browser time.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium, webkit } from 'playwright';
import { startServer } from '../../hub/tests/serve.mjs';

const root = fileURLToPath(new URL('../artifacts/web/', import.meta.url));
const site = await startServer({ port: 0, mounts: { '/game/': root } });
const url = 'http://127.0.0.1:' + site.server.address().port + '/game/';
const tested = process.argv.includes('--webkit') ? webkit : chromium;
const options =
  tested === webkit
    ? { executablePath: process.env.WEBKIT }
    : { executablePath: process.env.AG_CHROMIUM, args: ['--enable-unsafe-swiftshader'] };
const errors = [];
const pilot = (
  await build({
    stdin: {
      resolveDir: fileURLToPath(new URL('.', import.meta.url)),
      contents: "import {driveWing} from './wing-drive.mjs'; window.driveWing=driveWing",
    },
    bundle: true,
    write: false,
  })
).outputFiles[0].text;
let browser;
try {
  browser = await tested.launch(options);
  for (const touch of [true, false]) {
    const p = await browser.newPage({
      hasTouch: touch,
      isMobile: touch,
      viewport: touch ? { width: 390, height: 844 } : { width: 1200, height: 720 },
    });
    p.setDefaultTimeout(16000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 240));
    });
    const el = (id) => p.locator('#' + id);
    const click = (id) => (touch ? el(id).tap() : el(id).click());
    const state = (name) => p.waitForFunction((state) => window.engine?.state === state, name);
    const key = (k) => p.keyboard.press(k);
    await p.goto(url);
    await state('menu');
    await p.evaluate(() => {
      engine.freeze = true;
    });
    await p.addScriptTag({ content: pilot });
    const expectView = async (v) => {
      await p.evaluate(() => engine.render(0));
      assert.equal(await el('hud').getAttribute('data-view'), v);
      assert.equal(await el('helmet').isVisible(), v === 'first');
      if (v === 'first') assert.equal(await p.locator('#helmet .v-suit').count(), 2);
    };
    const checkNotice = async () => {
      const r = await el('toast').boundingBox();
      assert.ok(r && r.y > 0 && r.x + r.width <= p.viewportSize().width);
      for (const id of ['camera', 'pause', 'strip', 'distance', 'score']) {
        const b = await el(id).boundingBox();
        assert.ok(b.x + b.width <= r.x || b.y + b.height <= r.y || r.y + r.height <= b.y, 'toast overlaps ' + id);
      }
    };
    await click('settings');
    assert.equal(await p.locator('#panel [data-view]').count(), 3);
    await p.locator('[data-opt="low"]').click();
    await p.locator('[data-response="quick"]').click();
    await click('ok');
    await click('choose');
    assert.equal(await p.locator('[data-track]:enabled').count(), 8);
    await p.locator('[data-track="0"]').click();
    await click('kits');
    assert.equal(await p.locator('[data-kit]:enabled').count(), 6);
    await p.locator('[data-kit="5"]').click();
    await click('ok');
    await click('play');
    await state('flying');
    assert.equal(await el('velocity').textContent(), '169');
    assert.deepEqual(await p.evaluate(() => [engine.profile.kit, engine.j.response]), [5, 'quick']);
    if (touch && tested === chromium) {
      const client = await p.context().newCDPSession(p);
      const fire = (type, points) =>
        client.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints: points });
      const position = async (id, n) => {
        const a = await el(id).boundingBox();
        return { x: a.x + a.width / 2, y: a.y + a.height / 2, id: n };
      };
      let stick = await position('stick', 1);
      const boost = await position('boost', 2),
        roll = await position('roll', 3);
      await fire('Start', [stick]);
      stick = { ...stick, x: stick.x - 32, y: stick.y - 24 };
      await fire('Move', [stick]);
      await fire('Start', [stick, boost]);
      await fire('Start', [stick, boost, roll]);
      await p.waitForFunction(() => engine.j.rolling > 0 && engine.j.me.boost > 0);
      const [x, y, dir] = await p.evaluate(() => {
        const c = engine.controls.sample();
        return [c.x, c.y, engine.j.sign];
      });
      assert.ok(x < -0.6 && y > 0.44 && dir === -1);
      await fire('End', []);
      await p.waitForFunction(() => engine.controls.padId === null && engine.controls.presses.size === 0);
      assert.deepEqual(await p.evaluate(() => [engine.controls.sample().x, engine.controls.y]), [0, 0]);
      console.log('OK simultaneous steering, boost, directional roll and release');
      await p.setViewportSize({ width: 844, height: 390 });
      await p.waitForFunction(() => engine.w === 844);
      await click('camera');
      await expectView('first');
      await checkNotice();
      await key('3');
      await expectView('chase');
      assert.equal(await p.evaluate(() => engine.j.me.s), 0);
      await p.setViewportSize({ width: 390, height: 844 });
      await p.waitForFunction(() => engine.w === 390);
    }
    if (!touch) {
      await p.mouse.move(592, 344);
      await p.mouse.down();
      const pad = await el('stick').boundingBox();
      assert.ok(Math.abs(pad.x + pad.width / 2 - 592) < 1 && Math.abs(pad.y + pad.height / 2 - 344) < 1);
      await p.mouse.move(654, 306);
      assert.ok(await p.evaluate(() => engine.controls.sample().x > 0.49 && engine.controls.y > 0.35));
      await p.mouse.up();
      await click('camera');
      await key('Space');
      assert.ok(await p.evaluate(() => engine.opt.first && engine.j.rolling > 0));
      await key('Shift');
      assert.ok(await p.evaluate(() => engine.j.me.boost > 0));
      await key('c');
      await expectView('quarter');
      await key('c');
      await expectView('chase');
      for (const [num, mode] of [
        ['2', 'quarter'],
        ['1', 'first'],
        ['3', 'chase'],
      ]) {
        await key(num);
        await expectView(mode);
        await checkNotice();
      }
      console.log('OK drag origin, Space after camera click, keyboard boost and camera');
    }
    await click('pause');
    await state('paused');
    if (touch) {
      await p.locator('#panel [data-view="first"]').click();
      await click('resume');
      await expectView('first');
      // Exercise both render paths without relying on the host frame rate.
      assert.equal(await p.locator('#helmet .v-arm:visible').count(), 2);
      await p.evaluate(async () => {
        const v = engine.view;
        await v.settled();
        v.budget.level = 3;
        for (let i = 0; i < 6; i++) v.adaptive(48);
      });
      await p.waitForFunction(async () => {
        const v = engine.view;
        engine.render(0);
        await v.settled();
        return !!v.gloves;
      });
      await expectView('first');
      assert.equal(await p.locator('#helmet .v-arm:visible').count(), 0);
      assert.equal(await p.locator('#helmet .v-rim:visible').count(), 2);
      assert.equal(await p.evaluate(() => engine.j.me.s), 0);
      console.log('OK adaptive first-person rendering and no double-painted arms');
      for (const mode of ['quarter', 'chase']) {
        await click('camera');
        await expectView(mode);
        await checkNotice();
      }
      await click('pause');
    }
    await p.locator('#panel #settings').click();
    await p.locator('#panel [data-view="quarter"]').click();
    await p.locator('[data-response="fine"]').click();
    await p.locator('[data-switch="invert"]').click();
    await click('ok');
    await click('resume');
    await state('flying');
    assert.equal(await p.evaluate(() => engine.j.response), 'fine');
    await expectView('quarter');
    console.log('OK first-person, quarter and chase cameras, direct selection and pause settings');
    await p.keyboard.down('w');
    assert.equal(await p.evaluate(() => engine.controls.sample().y), -1);
    await p.evaluate(() => window.dispatchEvent(new Event('blur')));
    await state('paused');
    await p.keyboard.up('w');
    await click('retry');
    await state('flying');
    assert.ok(
      await p.evaluate(
        () => engine.controls.sample().y === 0 && engine.j.charge === 0.55 && !engine.j.rolling && engine.j.time === 0,
      ),
    );
    console.log('OK live sensitivity, inverted lift, blur pause and input reset');
    // Advance only by the public axes. Render at real milestones to exercise
    // the score panel, camera, audio events and record writes.
    const finish = await p.evaluate(async () => {
      const m = engine,
        j = m.j,
        dt = 1 / 30;
      for (let n = 0; n < 3150 && m.state === 'flying'; n++) {
        const done = j.done;
        if (!done) {
          j.update(dt, ...driveWing(j, true, true, true));
          m.track.sample(j);
        } else j.update(dt);
        if (n % 245 === 0 || (!done && j.done) || j.finishTime >= 1.52) m.render(dt);
        else m.lens.advance(j, dt, m.w, m.h, m.opt, j.popEvents());
      }
      await m.view.settled?.();
      return [m.state, j.passed, j.crashes, j.bestCombo, m.profile.best[0].runs, m.summary?.stored];
    });
    assert.deepEqual(finish, ['finished', 23, 0, 23, 1, true]);
    assert.ok(await p.locator('#panel .result-score').isVisible());
    await click('retry');
    await state('flying');
    assert.equal(await el('score').textContent(), '0');
    assert.ok(await p.evaluate(() => !!engine.track.speed));
    await click('pause');
    await click('home');
    await state('menu');
    await p.reload();
    await state('menu');
    assert.deepEqual(await p.evaluate(() => [engine.profile.kit, engine.profile.best[0].runs, engine.opt.response]), [
      5,
      1,
      'fine',
    ]);
    assert.ok(await p.evaluate(() => engine.opt.quarter && !engine.opt.first));
    await click('records');
    assert.equal(await p.locator('.map .rank').count(), 1);
    assert.equal(await p.locator('[data-track]:enabled').count(), 8);
    await p.locator('[data-track="7"]').click();
    await click('launch');
    await state('flying');
    assert.ok(await p.evaluate(() => engine.j.world.theme === 7 && engine.track.speed === null));
    await p.waitForFunction(() => engine.j.me.s > 10);
    await click('pause');
    await click('home');
    console.log(
      'OK',
      tested.name(),
      touch ? 'mobile' : 'desktop',
      'complete flight, ghost, restart, saved settings and course change',
    );
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await site.close();
}
