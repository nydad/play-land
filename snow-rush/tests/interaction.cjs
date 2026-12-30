const { tab, options, chromium, assert } = require('./browser.cjs');
const waitPanel = (page, name) => page.waitForSelector('#panel.' + name);
async function release(p, press) {
  assert.ok(await p.evaluate(() => engine.race.aiming && !engine.race.tape.ticks));
  await press('#release');
  await p.evaluate(() => engine.frame(1 / 60));
  assert.ok(await p.evaluate(() => !engine.race.aiming && engine.race.started && engine.race.me.v > 30));
}
const fast = (page, seconds = 0, axis = 0) =>
  page.evaluate(
    async ([seconds, axis]) => {
      const e = engine,
        r = e.race;
      r.update(seconds, axis);
      e.frame(1 / 60);
      await e.view.settled?.();
    },
    [seconds, axis],
  );
// A manually triggered jump has a different airtime over an alley,
// tiles and a moving pack. Check the trick both in flight and on contact.
async function finishTrick(p) {
  await p.evaluate(() => {
    const r = engine.race;
    if (!r.me.trick || !r.me.air) throw Error('Missing airborne trick');
    for (let i = 0; i < 110 && r.me.air; i++) r.update(1 / 60, 0);
    if (r.me.air) throw Error('Missing landing');
    engine.frame(1 / 60);
  });
}
const testAudio = (p, course) =>
  p
    .evaluate(async (course) => {
      const a = engine.audio;
      await Promise.all([a.ready, a.scoreReady]);
      return [
        a.ctx?.state,
        a.bgm?.buffer === a.clips[['sparkle', 'bonjour', 'seaside'][course % 3]],
        Object.keys(a.clips).sort(),
      ];
    }, course)
    .then((a) => {
      const music = ['sparkle', 'bonjour', 'seaside'][course % 3];
      assert.deepEqual(a, ['running', true, ['boost', 'hit', 'wind', 'carve', 'land', music].sort()]);
    });

async function desktop(browser) {
  const { page: p, press, waitRace, check, shot, traffic } = await tab(browser);
  const key = (code) => p.keyboard.press(code);
  const val = (expr) => p.evaluate('engine.' + expr);
  await key('m');
  assert.equal(await val('settings.mute'), true);
  await press('#audio');
  assert.equal(await val('settings.mute'), false);
  await press('#settings');
  await press('[data-opt="low"]');
  await press('[data-opt="false"]');
  await p.locator('#val-music').focus();
  await key('End');
  await key('ArrowLeft');
  await key('Escape');
  assert.equal(await val('settings.music'), 99);
  await p.reload();
  assert.equal(await val('settings.quality'), 'low');
  assert.equal(await val('settings.motion'), false);
  await press('#choose');
  assert.equal(await val('panels.choice'), 3);
  await key('ArrowRight');
  assert.equal(await val('panels.choice'), 4);
  await key('ArrowDown');
  assert.equal(await val('panels.choice'), 7);
  await key('ArrowLeft');
  await key('ArrowUp');
  assert.equal(await val('panels.choice'), 3);
  await key('Enter');
  await waitRace();
  await testAudio(p, 3);
  assert.ok(await val('view.worker!=null'));
  await p.keyboard.down('Space');
  await p.waitForTimeout(860);
  await fast(p);
  assert.equal(await val('race.sling.power'), 1);
  assert.equal(await val('race.me.s'), -4.2);
  await p.keyboard.up('Space');
  await fast(p);
  assert.ok((await val('race.me.v')) > 48);
  await fast(p, 0.66);
  const initialX = await val('race.me.x');
  await p.keyboard.down('a');
  await p.evaluate(() => {
    for (let i = 0; i < 6; i++) engine.frame(1 / 60);
  });
  await p.keyboard.up('a');
  assert.ok((await val('race.me.x')) < initialX - 0.4);
  await key('Space');
  await fast(p, 0.14);
  await key('Space');
  await finishTrick(p);
  assert.equal(await val('race.stats.tricks'), 1);
  await p.mouse.move(523, 289);
  await p.mouse.down();
  await p.mouse.move(665, 287);
  assert.equal(await val('axis()'), 1);
  await p.mouse.up();
  assert.equal(await val('axis()'), 0);
  await p.mouse.click(640, 360, { button: 'right' });
  assert.equal(await val('race.stats.boosts'), 1);
  await key('Escape');
  await waitPanel(p, 'paused');
  await press('#pause-help');
  await waitPanel(p, 'help');
  await key('Escape');
  await press('#pause-settings');
  await press('[data-opt="true"]');
  await press('#ok');
  await key('Escape');
  assert.equal(await val('state'), 'race');
  assert.equal(await val('settings.motion'), true);
  await key('r');
  await waitRace();
  assert.ok(await val('race.aiming && engine.race.me.s === 0'));
  await p.evaluate(() => window.dispatchEvent(new Event('blur')));
  await waitPanel(p, 'paused');
  await press('#resume');
  assert.equal(await val('state'), 'race');
  await release(p, press);
  await fast(p, 110);
  await waitPanel(p, 'results');
  await p.waitForTimeout(1160);
  await shot('ui-result');
  assert.ok((await val('best[3].time')) > 30);
  assert.ok((await val('stars[3]')) & 1);
  assert.equal(await val('reward.outfits[0].need'), 1);
  const pb = await val('best[3].time');
  await press('#prize');
  await press('[data-suit="1"]');
  await shot('ui-gear');
  assert.equal(await val('kit'), 1);
  await press('#done-locker');
  await waitPanel(p, 'results');
  await press('#home');
  assert.equal(await val('state'), 'menu');
  await p.reload();
  assert.equal(await val('best[3].time'), pb);
  assert.equal(await val('kit'), 1);
  await press('#choose');
  await shot('ui-courses');
  await press('[data-area="1"]');
  assert.equal(await val('panels.choice'), 6);
  await press('[data-area="2"]');
  assert.equal(await val('panels.choice'), 9);
  await press('[data-num="10"]');
  assert.equal(await val('panels.choice'), 10);
  await press('[data-num="9"]');
  await press('[data-area="3"]');
  assert.equal(await val('panels.choice'), 0);
  await press('[data-area="0"]');
  await press('[data-num="3"]');
  await press('#launch');
  await waitRace();
  await release(p, press);
  assert.equal(await val('view.kit'), 1);
  assert.ok(traffic.includes('assets/riders-1.webp'));
  await fast(p, 10);
  await shot('ui-rider');
  await fast(p, 94);
  await waitPanel(p, 'results');
  for (const course of [4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2]) {
    await press('#next');
    await waitRace();
    assert.equal(await val('race.id'), course);
    await testAudio(p, course);
    await release(p, press);
    await fast(p, 165);
    await waitPanel(p, 'results');
  }
  await press('#next');
  await waitPanel(p, 'courses');
  assert.equal(await val('panels.choice'), 2);
  await key('Escape');
  await press('#locker');
  await shot('ui-awards');
  await key('Escape');
  check();
  assert.equal(await val('best.filter(Boolean).length'), 12);
  console.log('OK desktop slingshot, audio on all twelve courses, PB, outfit, pause, next and persistence');
  await p.close();
}
async function touch(browser, forceSync = false) {
  const {
    page: p,
    press,
    waitRace,
    check,
    shot,
    traffic,
  } = await tab(browser, { width: 390, height: 844, touch: true, offline: true, forceSync, dpr: 2 });
  if (forceSync)
    await p.evaluate(() => {
      delete CanvasRenderingContext2D.prototype.roundRect;
    });
  await p.evaluate(() => (engine.settings.quality = 'low'));
  await press('#choose');
  await press('#launch');
  await waitRace();
  assert.equal(await p.evaluate(() => !!engine.view.worker), !forceSync);
  await testAudio(p, 3);
  await shot(forceSync ? 'ui-sync' : 'ui-start');
  const client = await p.context().newCDPSession(p);
  const point = async (id, n) => {
    const b = await p.locator('#' + id).boundingBox();
    return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2), id: n };
  };
  const send = (type, ...touchPoints) =>
    client.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints });
  await send('Start', { id: 0, x: 195, y: 342 });
  await send('Move', { id: 0, x: 195, y: 570 });
  assert.equal(await p.evaluate(() => engine.race.sling.power), 1);
  await send('End');
  await fast(p, 0.66);
  assert.ok(await p.evaluate(() => engine.race.me.v > 27));
  const center = await point('joystick', 0),
    jump = await point('jump', 1);
  const initial = await p.evaluate(() => ({ x: engine.race.me.x, deck: engine.race.me.deck }));
  const radius = (await p.locator('#joystick').boundingBox()).width * 0.335;
  const left = { ...center, x: Math.round(center.x - radius) };
  await send('Start', center);
  await send('Move', { ...center, x: Math.round(center.x - radius * 0.5) });
  assert.ok(await p.evaluate(() => engine.axis() < -0.25 && engine.axis() > -0.65));
  await send('Move', left);
  await send('Start', left, jump);
  assert.equal(await p.evaluate(() => engine.axis()), -1);
  await p.evaluate(() => {
    for (let n = 0; n < 8; n++) engine.frame(1 / 60);
  });
  assert.ok(await p.evaluate(({ x, deck }) => engine.race.me.x < x - 0.4 && engine.race.me.y > deck + 0.6, initial));
  await send('End');
  assert.equal(await p.evaluate(() => engine.axis()), 0);
  await press('#jump');
  await finishTrick(p);
  assert.equal(await p.evaluate(() => engine.race.stats.tricks), 1);
  await send('Start', { x: 134, y: 371, id: 1 });
  await send('Move', { x: 206, y: 286, id: 1 });
  assert.equal(await p.evaluate(() => engine.axis()), 1);
  await send('End');
  await fast(p, 0.06);
  assert.equal(await p.evaluate(() => engine.race.stats.jumps), 2);
  await press('#turbo');
  assert.equal(await p.evaluate(() => engine.race.stats.boosts), 1);
  await press('#pause');
  await press('#restart');
  await waitRace();
  await release(p, press);
  await fast(p, 4.02);
  await press('#pause');
  await press('#home');
  await press('#how');
  await press('#back');
  assert.deepEqual(traffic, ['SnowRush.html']);
  check();
  console.log(
    'OK multitouch steer + jump, flip, swipe, pause, ' +
      (forceSync ? 'single-thread' : 'offscreen') +
      ' offline play',
  );
  await p.close();
}
async function layout(browser) {
  const { page: p, press, shot, check } = await tab(browser, { width: 390, height: 844, touch: true });
  await p.evaluate(() => {
    engine.stars = engine.stars.map((_, i) => [31, 25, 17][i % 3]);
    engine.kit = 1;
    engine.badgeCount();
  });
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [768, 1024],
    [1366, 768],
    [568, 320],
    [1024, 768],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(100);
    let prefix = 'ui-' + width + 'x' + height + '-';
    await shot(prefix + 'home');
    const a = await p.locator('#play').boundingBox();
    assert.ok(a.x >= 0 && a.x + a.width <= width && a.y + a.height <= height, 'Play button outside viewport');
    for (const menu of ['locker', 'choose', 'how', 'settings']) {
      await press('#' + menu);
      await p.waitForTimeout(330);
      if (menu !== 'how' || height < 600) await shot(prefix + menu);
      const o = await p.evaluate(() => {
        const dialog = document.getElementById('dialog');
        const overflow = [...document.querySelectorAll('#panel button')]
          .filter((b) => b.clientWidth && b.scrollWidth > b.clientWidth + 4)
          .map((b) => b.id || b.textContent.slice(0, 6));
        return { x: dialog.scrollWidth - dialog.clientWidth, y: dialog.scrollHeight - dialog.clientHeight, overflow };
      });
      assert.equal(o.x, 0, width + ' x ' + height + ' ' + menu + ' overflow');
      if (o.y > 0 || o.overflow.length) console.log(width, height, menu, o);
      await press('#back');
    }
  }
  check();
  console.log('OK responsive layout');
  await p.close();
}
(async () => {
  const browser = await chromium.launch(options);
  try {
    const tests = process.argv.slice(2);
    if (!tests.length || tests.includes('desktop')) await desktop(browser);
    if (!tests.length || tests.includes('touch')) await touch(browser);
    if (!tests.length || tests.includes('sync')) await touch(browser, true);
    if (!tests.length || tests.includes('layout')) await layout(browser);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
