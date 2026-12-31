// npm run test:web runs the full suite with the raster worker. For a shorter
// GPU check pass -- --engine=webgl. WING_BROWSER=webkit uses Playwright WebKit.
// AG_CHROMIUM and WEBKIT may point at installed browser executables.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';
import { startServer } from '../../hub/tests/serve.mjs';

const name = process.env.WING_BROWSER || (process.argv.includes('--webkit') ? 'webkit' : 'chromium');
const renderer =
  process.argv.find((arg) => arg.startsWith('--engine='))?.slice(9) || process.env.WING_ENGINE || 'cpu';
const gpu = renderer === 'webgl' || renderer === 'gpu';
assert.ok(['chromium', 'webkit'].includes(name), 'Unknown browser ' + name);
assert.ok(gpu || ['auto', 'worker', 'cpu', 'local'].includes(renderer), 'Unknown engine ' + renderer);
const engine = gpu ? 'gpu' : renderer === 'worker' ? 'cpu' : renderer;
const root = fileURLToPath(new URL('../artifacts/web/', import.meta.url));
const site = await startServer({ port: 0, mounts: { '/game/': root } });
const url = 'http://127.0.0.1:' + site.server.address().port + '/game/?engine=' + engine;
const phone = { width: 390, height: 844 };
const landscape = { width: 568, height: 320 };
const errors = [];

const state = (page, mode) => page.locator('#game[data-state="' + mode + '"]').waitFor();
const phase = (page, phase) => page.locator('#hud[data-phase="' + phase + '"]').waitFor();
const view = (page, view) => page.locator('#hud[data-view="' + view + '"]').waitFor();
const panel = (page, kind) => page.locator('#panel[data-kind="' + kind + '"]').waitFor();
const pressed = (page, selector) => page.locator(selector).getAttribute('aria-pressed');
const log = (message) => console.log('OK', name, engine, message);

async function resize(page, size) {
  await page.setViewportSize(size);
  await page.waitForFunction(({ width, height }) => innerWidth === width && innerHeight === height, size);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}

// A visible button can still be clipped or covered by another control.
async function fits(page, targets) {
  const bad = await page.evaluate((targets) => {
    const errors = [];
    const placed = [];
    for (const [selector, min] of Object.entries(targets)) {
      const element = document.querySelector(selector);
      const r = element?.getBoundingClientRect();
      if (
        !r ||
        r.left < -1 ||
        r.top < -1 ||
        r.bottom > innerHeight + 1 ||
        r.right > innerWidth + 1 ||
        Math.min(r.width, r.height) < min ||
        !element.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
      ) {
        errors.push([selector, r?.toJSON()]);
        continue;
      }
      for (const [name, b] of placed) {
        const width = Math.min(r.right, b.right) - Math.max(r.left, b.left);
        const height = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top);
        if (width > 1 && height > 1) errors.push([selector, 'overlaps', name, width, height]);
      }
      placed.push([selector, r]);
    }
    return errors;
  }, targets);
  assert.deepEqual(
    bad,
    [],
    'Unreachable controls at ' + JSON.stringify(page.viewportSize()) + ': ' + JSON.stringify(bad),
  );
}

async function title(page) {
  await state(page, 'title');
  await page.evaluate(async () => {
    await document.fonts.ready;
    await document.querySelector('#cover img').decode();
  });
  await fits(page, {
    '#choose': 44,
    '#play': 42,
    '#lines': 42,
    '#dive-in': 42,
    '#kits': 36,
    '#journal': 36,
    '#help': 36,
    '#sound': 36,
    '#settings': 36,
    '#views [data-view=first]': 30,
    '#views [data-view=quarter]': 30,
  });
}

async function ready(page) {
  await page.locator('#game[data-state=ready] #jump, #game[data-state=fault] #panel').waitFor({ timeout: 90000 });
  if (await page.locator('#game[data-state=fault]').count())
    assert.fail('Flight loading failed at ' + (await page.locator('#stage').textContent()) + ': ' + errors.join(' '));
  await fits(page, { '#jump': 44, '#section': 40, '#guide': 39, '#camera': 36, '#pause': 36 });
  assert.equal(await page.locator('#edge-name').textContent(), await page.locator('#summit').textContent());
  assert.equal(await page.evaluate(() => sim.flight.time), 0);
  const active = await page.evaluate(() => sim.stage.engine);
  if (gpu) assert.equal(active, 'webgl', 'WebGL smoke test used a fallback');
  if (renderer === 'worker' || (renderer === 'cpu' && name === 'chromium')) assert.equal(active, 'worker');
  if (renderer === 'local') assert.equal(active, 'local');
  log('ready at the selected summit using ' + active);
}

async function sceneSize(page) {
  await page.waitForFunction(() => {
    const c = document.querySelector('#scene');
    return c.width > 100 && c.height > 100 && Math.abs(c.width / c.height - innerWidth / innerHeight) < 0.01;
  });
}

// Cancel within the same browser task. This works even if the relief is
// already in the HTTP cache. Intercepting requests breaks blob workers on WebKit.
async function cancelLoading(page) {
  const states = await page.evaluate(() => {
    const game = document.querySelector('#game');
    document.querySelector('#play').click();
    const before = game.dataset.state;
    document.querySelector('#cancel').click();
    return [before, game.dataset.state, sim.flight];
  });
  assert.deepEqual(states, ['loading', 'title', null]);
  log('cancel a pending terrain load');
}

async function desktop(page) {
  const click = (selector) => page.locator(selector).click();
  const key = (code) => page.keyboard.press(code);
  await title(page);
  if (await page.locator('#expand').isVisible()) {
    await key('f');
    await page.waitForFunction(() => !!(document.fullscreenElement || document.webkitFullscreenElement));
    await key('f');
    await page.waitForFunction(() => !(document.fullscreenElement || document.webkitFullscreenElement));
    log('F enters and leaves fullscreen');
  }
  await cancelLoading(page);
  await click('#help');
  await panel(page, 'help');
  assert.ok((await page.locator('.lesson').count()) >= 5);
  await key('Escape');
  await click('#choose');
  assert.equal(await page.locator('[data-site]:enabled').count(), 8);
  const summit = await page.locator('[data-site="3"] b').textContent();
  await click('[data-site="3"]');
  await click('#kits');
  assert.equal(await page.locator('[data-kit]:enabled').count(), 6);
  await click('[data-kit="4"]');
  await click('#ok');
  await click('#settings');
  await click('[data-key=music]');
  await click('[data-gain="0.65"]');
  await click('#ok');
  await click('#views [data-view=first]');
  await click('#play');
  await ready(page);
  await view(page, 'first');
  await sceneSize(page);
  await key('Space');
  await state(page, 'flying');
  await phase(page, 'flight');
  await audio(page);
  await key('c');
  await view(page, 'quarter');
  await key('h');
  assert.ok(await page.locator('#speedInfo').isHidden());
  await key('h');
  assert.ok(await page.locator('#speedInfo').isVisible());
  await page.mouse.move(350, 224);
  await page.mouse.down();
  const stick = await page.locator('#stick').boundingBox();
  assert.ok(Math.abs(stick.x + stick.width / 2 - 350) < 1 && Math.abs(stick.y + stick.height / 2 - 224) < 1);
  await page.mouse.move(401, 190);
  await page.waitForFunction(() => sim.input.x > 0.35 && sim.input.y < -0.2);
  await page.mouse.up();
  await page.mouse.wheel(0, 235);
  await page.waitForFunction(() => sim.input.look.zoom > 1);
  await key('1');
  await view(page, 'first');
  assert.equal(await page.evaluate(() => sim.input.look.zoom), 1);
  await key('2');
  await view(page, 'quarter');
  await page.keyboard.down('w');
  await page.waitForFunction(() => sim.input.y < -0.25);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await panel(page, 'pause');
  await page.keyboard.up('w');
  assert.deepEqual(await page.evaluate(() => [sim.input.x, sim.input.y, sim.sound.active]), [0, 0, false]);
  await page.waitForFunction(() => !sim.sound.player || sim.sound.player.paused);
  const frozen = await page.evaluate(() => sim.flight.time);
  await click('#panel [data-action=help]');
  await panel(page, 'help');
  await click('#ok');
  await click('#panel [data-action=settings]');
  await click('[data-key=reverse]');
  await click('#ok');
  await panel(page, 'pause');
  await click('#panel [data-view=first]');
  assert.equal(await page.evaluate(() => sim.flight.time), frozen);
  await click('#resume');
  await view(page, 'first');
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => sim.input.y > 0.25 && sim.sound.active);
  await page.keyboard.up('ArrowUp');
  await key('r');
  log('keyboard, mouse, HUD, blur pause, pause settings, inverted steering and restart');
  await finish(page, false);
  await replay(page);
  await click('#retry');
  await state(page, 'flying');
  await finish(page, true);
  await click('#home');
  await page.reload();
  await title(page);
  assert.equal(await page.locator('#summit').textContent(), summit);
  assert.equal(await pressed(page, '#views [data-view=first]'), 'true');
  await click('#kits');
  assert.equal(await pressed(page, '[data-kit="4"]'), 'true');
  await click('#ok');
  await click('#settings');
  assert.equal(await pressed(page, '[data-gain="0.65"]'), 'true');
  assert.equal(await page.locator('[data-key=reverse]').getAttribute('aria-checked'), 'true');
  await click('#ok');
  await click('#journal');
  const counts = await page.locator('#panel .stats strong').allTextContents();
  assert.deepEqual(counts.slice(0, 2), ['2', '1'], 'Replays and retries must not double-count jumps');
  assert.equal(await page.locator('#panel tbody tr').count(), 8);
  log('site, kit, camera, settings and log survive a reload');
}

async function audio(page) {
  // Some Linux WebKit builds have no MP3 codec or output device.
  const support = await page.evaluate(() => ({
    audio: !!(window.AudioContext || window.webkitAudioContext),
    mp3: !!document.createElement('audio').canPlayType('audio/mpeg'),
  }));
  if (support.audio) {
    await page.waitForFunction(
      () => sim.sound.active && sim.sound.ctx?.state === 'running' && sim.sound.air.gain.value > 0,
    );
    if (support.mp3) await page.waitForFunction(() => sim.sound.player?.currentTime > 0 && !sim.sound.player.paused);
  }
  await page.keyboard.press('m');
  assert.deepEqual(await page.evaluate(() => [sim.sound.sound, sim.sound.music]), [false, true]);
  if (support.audio) await page.waitForFunction(() => sim.sound.effects.gain.value < 0.01);
  await page.keyboard.press('m');
  if (support.audio) await page.waitForFunction(() => sim.sound.effects.gain.value > 0.95);
  assert.equal(await pressed(page, '#sound'), 'true');
  log('independent effects and music ' + JSON.stringify(support));
}

// Advance the real aerodynamic model, collision tests and recording. Leave
// results, audio events and local storage writes to the game's next frame.
async function finish(page, dive) {
  const outcome = await page.evaluate((dive) => {
    const f = sim.flight;
    const phases = new Set();
    for (let i = 0; i < 135 * 30 && !f.landing && !f.impact; i++) {
      f.update(1 / 30, 0, dive ? -1 : 0);
      sim.trace.push(f);
      phases.add(f.phase);
    }
    if (f.landing || f.impact) f.update(2);
    return { phases: [...phases], landed: f.landing?.onTarget, impact: f.impact?.kind };
  }, dive);
  if (dive) assert.ok(outcome.impact, JSON.stringify(outcome));
  else {
    assert.ok(outcome.landed, JSON.stringify(outcome));
    assert.ok(outcome.phases.includes('opening') && outcome.phases.includes('canopy'));
  }
  await panel(page, 'results');
  assert.ok(await page.locator(dive ? '#panel .incident' : '#panel .landing').isVisible());
  assert.ok(await page.locator('#map').isVisible());
  log(dive ? 'dive into terrain and collision report' : 'automatic deployment, landing and flight report');
}

async function replay(page) {
  const click = (selector) => page.locator(selector).click();
  const expected = await page.evaluate(() => sim.flight.closestTime);
  assert.ok(expected > 2.49);
  await click('#closest');
  await state(page, 'replay');
  assert.equal(await page.locator('#rate').textContent(), '0.5×');
  await page.waitForFunction((time) => sim.cursor >= time - 1.705, expected);
  await click('#pause');
  await panel(page, 'results');
  await click('#replay');
  await state(page, 'replay');
  await click('#transport');
  await page.waitForFunction(() => !sim.playing && !sim.sound.active);
  await page.waitForFunction(() => !sim.stage.busy && !sim.stage.pending && !sim.changed());
  const idleFrames = await page.evaluate(async () => {
    const start = sim.stage.received;
    for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame);
    return sim.stage.received - start;
  });
  assert.equal(idleFrames, 0, 'a paused, stationary replay must not keep redrawing the scene');
  await click('#rate');
  assert.equal(await page.locator('#rate').textContent(), '0.5×');
  const seek = page.locator('#seek');
  const duration = Number(await seek.getAttribute('max'));
  assert.ok(duration > 50);
  // The range input serializes 94.60 as "94.6". Playwright requires
  // the supplied string to match the normalized DOM value exactly.
  const scrub = (seconds) => seek.fill(String(Math.round(seconds * 100) / 100));
  await scrub(duration * 0.4);
  await phase(page, 'flight');
  await page.waitForFunction(() => Number(document.querySelector('#velocity').textContent) > 80);
  await scrub(duration - 3);
  await phase(page, 'canopy');
  assert.ok(await page.locator('#deploy').isHidden());
  await click('#camera');
  await view(page, 'quarter');
  await click('#camera');
  await view(page, 'first');
  const cursor = Number(await seek.inputValue());
  await click('#transport');
  await page.waitForFunction((value) => Number(document.querySelector('#seek').value) > value, cursor);
  await click('#pause');
  await panel(page, 'results');
  log('replay transport, speed, seek, canopy frames and camera changes');
}

// Playwright has no multi-finger API on WebKit. Use native touch events on
// Chromium and exercise the same two independent Pointer IDs on WebKit.
async function steerAndLook(page) {
  const client = name === 'chromium' ? await page.context().newCDPSession(page) : null;
  let active = [];
  async function gesture(type, ...points) {
    if (client) {
      await client.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints: points });
    } else {
      const targets = type === 'Start' ? points.slice(-1) : type === 'End' ? active : points;
      await page.evaluate(
        ({ type, targets }) => {
          for (const { id, x, y } of targets) {
            document.querySelector('#hud').dispatchEvent(
              new PointerEvent(type, {
                pointerType: 'touch',
                pointerId: id,
                clientX: x,
                clientY: y,
                bubbles: true,
                cancelable: true,
              }),
            );
          }
        },
        { type: { Start: 'pointerdown', Move: 'pointermove', End: 'pointerup' }[type], targets },
      );
    }
    active = points;
  }
  const pad = await page.locator('#stick').boundingBox();
  const left = { x: pad.x + pad.width / 2, y: pad.y + pad.height / 2, id: 1 };
  const right = { x: phone.width * 0.72, y: phone.height * 0.43, id: 2 };
  await gesture('Start', left);
  await gesture('Start', left, right);
  const aim = { ...right, x: right.x + 52, y: right.y - 40 };
  await gesture('Move', { ...left, x: left.x - 16, y: left.y - 12 }, aim);
  await page.waitForFunction(
    () => sim.input.x < -0.1 && sim.input.y < -0.09 && sim.input.look.x > 0.16 && sim.input.look.y > 0.1,
  );
  const delicate = await page.evaluate(() => Math.hypot(sim.input.x, sim.input.y));
  assert.ok(delicate > 0.15 && delicate < 0.6, 'The inner half of the stick needs fine control');
  await gesture('Move', { ...left, x: left.x - 48, y: left.y - 36 }, aim);
  await page.waitForFunction(() => sim.input.x < -0.63 && sim.input.y < -0.42 && sim.flight.bank < -0.01);
  await gesture('End');
  await page.waitForFunction(
    () => sim.input.x === 0 && sim.input.y === 0 && Math.hypot(sim.input.look.x, sim.input.look.y) < 0.03,
  );
  assert.equal(await page.locator('#stick.press').count(), 0);
  await client?.detach();
  log('simultaneous analog stick and free look with recentering');
}

async function mobile(page) {
  const tap = (selector) => page.locator(selector).tap();
  await title(page);
  await resize(page, { width: 320, height: 568 });
  await title(page);
  await resize(page, landscape);
  await title(page);
  await tap('#views [data-view=quarter]');
  await tap('#play');
  await ready(page);
  await view(page, 'quarter');
  await sceneSize(page);
  await tap('#pause');
  await panel(page, 'pause');
  assert.equal(await page.locator('#retry').count(), 0);
  await tap('#resume');
  await state(page, 'ready');
  await tap('#jump');
  await phase(page, 'flight');
  await fits(page, { '#camera': 36, '#pause': 36, '#deploy': 65, '#stick': 90 });
  await resize(page, phone);
  await sceneSize(page);
  await fits(page, { '#camera': 36, '#pause': 36, '#deploy': 65, '#stick': 90 });
  await steerAndLook(page);
  await tap('#camera');
  await view(page, 'first');
  await tap('#deploy');
  await phase(page, 'opening');
  await phase(page, 'canopy');
  await tap('#pause');
  await panel(page, 'pause');
  await tap('#home');
  await state(page, 'title');
  log('phone layout, rotating in flight, touch launch, manual deployment, pause and return');
}

async function quickStart(page) {
  await title(page);
  const tap = (selector) => page.locator(selector).tap();
  await tap('#play');
  await ready(page);
  await tap('#guide');
  assert.equal(await pressed(page, '#guide'), 'false');
  await tap('#guide');
  assert.equal(await pressed(page, '#guide'), 'true');
  assert.equal(await page.locator('#goals .ribbons>div').count(), 3);
  await tap('#section');
  await phase(page, 'flight');
  const starting = await page.evaluate(() => [
    sim.flight.time,
    sim.flight.z - sim.flight.world.spans[0].z,
    sim.section,
  ]);
  assert.ok(
    starting[0] > 18 && starting[0] < 22 && starting[1] > 270 && starting[1] < 356 && starting[2],
    JSON.stringify(starting),
  );
  await tap('#pause');
  await panel(page, 'pause');
  await tap('#rewind');
  await phase(page, 'flight');
  const restored = await page.evaluate(() => sim.flight.time);
  assert.ok(restored < starting[0] - 3 && restored > starting[0] - 10);
  await page.keyboard.press('r');
  await page.waitForFunction(() => sim.flight.time > 18);
  await page.keyboard.press('z');
  await page.waitForFunction(() => sim.flight.time < 17);
  await page.keyboard.press('r');
  await page.waitForFunction(() => sim.flight.time > 18);
  await page.evaluate(() => {
    const a = sim,
      f = a.flight;
    while (f.z > f.world.spans[0].z + 1 && f.time < 31) {
      f.update(1 / 60);
      a.trace.push(f);
      a.recovery.capture(f);
    }
    a.render(f, 1 / 60);
  });
  await tap('#another');
  await page.waitForFunction(() => sim.flight.time < 23 && sim.recovery.count === 1);
  assert.ok(await page.locator('#another').isHidden());
  await page.keyboard.press('r');
  // Skip quiet stretches by advancing the actual contacts and sensors.
  await page.evaluate(() => {
    const a = sim,
      f = a.flight;
    while (!f.impact && f.time < 45) {
      f.update(1 / 60, 0, -1);
      a.trace.push(f);
      a.recovery.capture(f);
    }
    if (!f.impact) throw Error('Expected a dive into the valley');
    f.update(1);
  });
  await panel(page, 'results');
  await tap('#rewind');
  await phase(page, 'flight');
  await page.waitForFunction(() => !sim.flight.impact && !sim.trace.impact && sim.recovery.count === 1);
  await page.keyboard.press('r');
  await page.waitForFunction(() => sim.recovery.count === 0 && sim.flight.time > 18);
  await phase(page, 'flight');
  const pass = await page.evaluate(() => {
    const a = sim,
      f = a.flight;
    while (!f.impact && f.time < 28.1) {
      f.update(1 / 60, 0, f.time < 24 ? 0 : f.time < 26.2 ? -1 : f.time < 27.7 ? 1 : 0);
      a.trace.push(f);
      a.recovery.capture(f);
      a.events();
    }
    return [f.passes, f.passTime, f.passSpeed];
  });
  assert.ok(pass[0] === 1 && pass[2] > 46, JSON.stringify(pass));
  await page.locator('#proximity').waitFor();
  await page.evaluate(() => {
    const a = sim,
      f = a.flight;
    while (!f.impact && f.phase !== 'canopy' && f.time < 90) {
      f.update(1 / 30);
      a.trace.push(f);
      a.recovery.capture(f);
      a.events();
    }
  });
  await phase(page, 'canopy');
  await page.locator('#drift').waitFor();
  await tap('#pace');
  assert.equal(await pressed(page, '#pace'), 'true');
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => !sim.fast);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.press('t');
  assert.equal(await pressed(page, '#pace'), 'true');
  await page.evaluate(() => {
    const f = sim.flight;
    while (!f.impact && f.clearance > 23 && f.time < 135) {
      f.update(1 / 30);
      sim.trace.push(f);
    }
  });
  await page.waitForFunction(() => !sim.fast && document.querySelector('#pace').hidden);
  await page.evaluate(() => {
    const f = sim.flight;
    while (!f.landing && !f.impact && f.time < 135) {
      f.update(1 / 30);
      sim.trace.push(f);
    }
    f.update(2);
  });
  await panel(page, 'results');
  await page.locator('#pursue').waitFor();
  assert.ok(await page.evaluate(() => sim.savedTrack?.saved && sim.savedTrack.near === sim.flight.nearDistance));
  await tap('#crossing');
  await state(page, 'replay');
  assert.equal(await page.locator('#rate').textContent(), '0.5×');
  assert.ok(Math.abs((await page.evaluate(() => sim.cursor)) - pass[1]) < 2.1);
  await tap('#pause');
  await panel(page, 'results');
  await tap('#replay');
  await state(page, 'replay');
  await tap('#transport');
  await page.locator('#seek').fill('25.1');
  await page.waitForFunction(() => sim.cursor > 25 && !sim.playing);
  await fits(page, { '#take-controls': 40, '#rate': 35, '#seek': 31, '#transport': 35 });
  await tap('#take-controls');
  await phase(page, 'flight');
  assert.ok(
    await page.evaluate(
      () =>
        sim.mode === 'flying' &&
        !sim.counted &&
        sim.flight.time >= 24.7 &&
        sim.flight.time < 27 &&
        sim.flight.passes === 0 &&
        !sim.flight.landing &&
        sim.trace.duration < 27,
    ),
  );
  await page.evaluate(() => {
    const f = sim.flight;
    while (!f.impact && !f.landing && f.time < 150) {
      f.update(1 / 30, 0, f.time < 26.2 ? -1 : f.time < 27.7 ? 1 : 0);
      sim.trace.push(f);
      sim.recovery.capture(f);
      sim.events();
    }
    f.update(2);
  });
  await panel(page, 'results');
  await tap('#next-site');
  await ready(page);
  assert.equal(await page.evaluate(() => sim.flight.world.theme), 1);
  log('guided section, overflight, crash recovery, canopy prediction, fast forward, pass replay and next site');
  await page.goto(url + '&arch=bellua');
  await ready(page);
  assert.match(await page.locator('#arch-best').innerText(), /최고 .*km\/h/);
  await tap('#ghost');
  assert.equal(await pressed(page, '#guide'), 'false');
  assert.equal(await pressed(page, '#ghost'), 'true');
  assert.ok(await page.evaluate(() => sim.chasing && sim.personalTrack?.saved));
  await tap('#guide');
  assert.equal(await pressed(page, '#guide'), 'true');
  assert.equal(await pressed(page, '#ghost'), 'false');
  await tap('#ghost');
  await tap('#section');
  await phase(page, 'flight');
  await page.locator('#split').waitFor();
  assert.match(await page.locator('#difference').innerText(), /[0-9] m/);
  await tap('#pause');
  await tap('[data-action=settings]');
  await tap('[data-key=track]');
  await tap('#ok');
  await tap('#resume');
  await page.waitForFunction(() => !sim.chasing && document.getElementById('split').hidden);
  await page.goto(url + '&arch=akane');
  await ready(page);
  assert.equal(await page.evaluate(() => sim.flight.world.theme), 6);
  await fits(page, { '#section': 40, '#jump': 40, '#guide': 36 });
  await page.keyboard.press('Enter');
  await phase(page, 'flight');
  assert.ok(await page.evaluate(() => sim.section && sim.flight.time > 7 && sim.flight.time < 14));
  await tap('#pause');
  await tap('#home');
  await title(page);
  await page.goto(url + '&arch=unknown');
  await title(page);
  await tap('#dive-in');
  await phase(page, 'flight');
  assert.ok(await page.evaluate(() => sim.section && sim.flight.time > 7 && sim.flight.time < 14));
  await tap('#pause');
  await tap('#home');
  log('saved speed, manual links to approaches and the title shortcut');
}

async function challenges(page) {
  await title(page);
  const tap = (id) => page.locator('#' + id).tap();
  await tap('lines');
  const cards = page.locator('.line-tile');
  assert.equal(await cards.count(), 3);
  await page.evaluate(() =>
    Promise.all(Array.from(document.querySelectorAll('.line-tile img'), (el) => el.decode())),
  );
  await tap('close');
  await page.evaluate(() => {
    sim.opt.site = 1;
    sim.opt.sound = false;
    sim.showOptions();
  });
  await page.goto(url + '&line=mesa');
  await state(page, 'ready');
  await fits(page, { '#line-start': 44, '#line-back': 36, '#camera': 36, '#pause': 36 });
  assert.equal(await page.locator('#jump').isVisible(), false);
  await tap('camera');
  await tap('line-start');
  await state(page, 'flying');
  const clear = await page.evaluate(() => {
    const a = sim;
    a.action('space');
    a.action('rewind');
    a.action('deploy');
    return [!!a.flight.world.sandstone, a.flight.phase, a.flight.world.theme, a.opt.site, !!a.view.guide];
  });
  assert.deepEqual(clear, [true, 'flight', 1, 1, false]);
  await tap('pause');
  await panel(page, 'pause');
  await tap('resume');
  await page.keyboard.press('r');
  const complete = await page.evaluate(() => {
    const a = sim,
      f = a.flight,
      run = a.run,
      dt = 1 / 120;
    cancelAnimationFrame(a.frameId);
    a.frameId = 0;
    const render = a.render;
    a.render = () => {};
    // Exercise the full display loop with a known precision dive.
    while (!run.done && f.time < 45) {
      const t = f.time - run.line.start + 1e-7;
      a.input.y = t >= 1.65 && t < 5.9 ? -1 : t >= 5.9 && t < 7.9 ? 1 : 0;
      a.flyLine(f, dt);
    }
    a.render = render;
    a.flyLine(f, 0.6);
    return [run.won, run.tight, run.peak >= 220, run.boreGap <= 4, !!a.flight.landing, !!a.flight.impact];
  });
  assert.deepEqual(complete, [true, true, true, true, false, false]);
  await panel(page, 'results');
  await fits(page, { '#retry': 40, '#panel [data-line]': 40, '#pick-line': 36, '#replay': 36, '#home': 36 });
  assert.equal(await page.locator('#line-result').getAttribute('data-win'), 'true');
  await tap('replay');
  await state(page, 'replay');
  assert.equal(await page.locator('#take-controls').isVisible(), false);
  assert.equal(await page.locator('#seek').evaluate((el) => Math.round(+el.min * 10)), 295);
  await tap('pause');
  await tap('retry');
  await state(page, 'flying');
  await tap('line-reset');
  assert.equal(await page.evaluate(() => sim.flight.time < 31 && !!sim.flight.world.sandstone), true);
  await tap('pause');
  await tap('home');
  await title(page);
  await tap('play');
  await ready(page);
  assert.equal(
    await page.evaluate(() => !sim.flight.world.sandstone && sim.flight.world.theme === 1 && !sim.run),
    true,
  );
  await tap('pause');
  await tap('home');
  await page.goto(url);
  await tap('lines');
  assert.equal(await page.locator('[data-line=mesa] .gold').count(), 1);
  await page.locator('button[data-line=knife]').tap();
  await state(page, 'ready');
  assert.equal(await page.evaluate(() => sim.opt.site === 1 && sim.flight.world.theme === 0), true);
  await resize(page, landscape);
  await fits(page, { '#line-start': 44, '#line-back': 36, '#camera': 36, '#pause': 36 });
  await tap('line-start');
  await panel(page, 'results');
  assert.equal(await page.locator('#line-result').getAttribute('data-win'), 'false');
  await fits(page, { '#retry': 40, '#pick-line': 40 });
  await tap('pick-line');
  await panel(page, 'lines');
  log(
    'precision dive, replay origin, instant retry, isolated terrain, persisted medal and untouched canyon collision',
  );
}

async function webgl(page) {
  await title(page);
  await page.locator('#play').click();
  await ready(page);
  await sceneSize(page);
  // SwiftShader may spend seconds per frame. Use one actual frame per
  // milestone, submitting controls before the next animation callback.
  const frames = await page.evaluate(async () => {
    const click = (id) => document.getElementById(id).click();
    const hud = document.getElementById('hud');
    const gl = document.getElementById('scene').getContext('webgl2');
    const capture = async (seconds) => {
      sim.flight.update(seconds);
      await new Promise(requestAnimationFrame);
      // Read back in the same frame: the renderer discards the back buffer.
      const pixel = new Uint8Array(4);
      gl.readPixels(gl.drawingBufferWidth >> 1, gl.drawingBufferHeight >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return [hud.dataset.phase, hud.dataset.view, pixel[0] + pixel[1] + pixel[2] > 0, gl.getError()];
    };
    click('jump');
    const launch = await capture(1);
    click('camera');
    click('deploy');
    const opening = await capture(0.8);
    click('camera');
    const canopy = await capture(2);
    click('pause');
    return [launch, opening, canopy];
  });
  assert.deepEqual(frames, [
    ['flight', 'quarter', true, 0],
    ['opening', 'first', true, 0],
    ['canopy', 'quarter', true, 0],
  ]);
  await panel(page, 'pause');
  log('WebGL launch, both views, canopy deployment and pause');
}

let browser;
try {
  browser =
    name === 'webkit'
      ? await webkit.launch({ executablePath: process.env.WEBKIT })
      : await chromium.launch({ executablePath: process.env.AG_CHROMIUM, args: ['--enable-unsafe-swiftshader'] });
  for (const run of gpu ? [webgl] : [challenges, desktop, mobile, quickStart]) {
    const touch = run === mobile || run === quickStart || run === challenges;
    const viewport = gpu ? { width: 480, height: 320 } : touch ? phone : { width: 960, height: 600 };
    const page = await browser.newPage({ viewport, isMobile: touch, hasTouch: touch });
    page.setDefaultTimeout(30000);
    page.on('pageerror', (error) => errors.push(error.stack || error.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 300) + ' ' + m.location().url.slice(0, 120));
    });
    page.on('response', (response) => {
      if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
    });
    try {
      await page.goto(url);
      await page.waitForFunction(() => !!window.sim);
      await run(page);
      assert.deepEqual(errors, []);
    } catch (e) {
      console.error(
        run.name,
        errors,
        await page
          .evaluate(() => ({
            mode: document.querySelector('#game')?.dataset.state,
            phase: window.sim?.flight?.phase,
            progress: document.querySelector('#percent')?.textContent,
            renderer: window.sim?.stage?.engine,
            hud: document.querySelector('#hud')?.dataset.phase,
            panel: window.sim?.panel?.kind,
            time: window.sim?.flight?.time,
          }))
          .catch(() => null),
      );
      throw e;
    } finally {
      await page.close();
    }
  }
} finally {
  await browser?.close();
  await site.close();
}
