// Run after a debug build. Chromium suppresses click on a second contact,
// so independent locator.tap() calls cannot cover this interaction.
const { tab, chromium, options, assert } = require('./browser.cjs');

async function scenario(browser, width, height) {
  const { page, press, waitRace, check } = await tab(browser, { width, height, touch: true });
  try {
    const session = await page.context().newCDPSession(page);
    const send = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
    const center = async (selector, id) => {
      const box = await page.locator(selector).boundingBox();
      assert.ok(box, selector + ' is visible');
      return { id, x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
    };
    const frames = (count) =>
      page.evaluate((n) => {
        for (let i = 0; i < n; i++) engine.frame(1 / 30);
      }, count);
    await page.evaluate(() => {
      engine.settings.mute = true;
      engine.settings.quality = 'low';
    });
    await press('#villages');
    await press('[data-village="0"]');
    await waitRace();
    await press('#release');
    await frames(75);
    assert.ok(await page.evaluate(() => engine.race.found[0] && !engine.race.me.air));

    const origin = await center('#joystick', 1);
    const stick = { ...origin, y: origin.y - 46 };
    async function steer() {
      await send('touchStart', origin);
      await send('touchMove', stick);
      await frames(3);
      assert.ok(await page.evaluate(() => engine.control.depth < -0.9 && engine.race.me.v > 1));
    }
    async function secondThumb(selector, slideOff = false) {
      const point = await center(selector, 2);
      await send('touchStart', stick, point);
      if (slideOff) {
        point.y += 82;
        await send('touchMove', stick, point);
      }
      // touchEnd takes the changed contact, leaving the joystick active.
      await send('touchEnd', point);
    }

    await steer();
    await secondThumb('#jump');
    await frames(2);
    assert.ok(await page.evaluate(() => engine.race.me.air > 0 && engine.race.me.vy > 0));
    await secondThumb('#turbo');
    await frames(1);
    assert.ok(await page.evaluate(() => engine.race.me.boost > 0 && engine.race.charge < 1));
    await secondThumb('[data-friend="2"]');
    assert.ok(
      await page.evaluate(
        () => engine.race.tracking === 2 && engine.race.lens.lookAt === engine.race.village.friends[2],
      ),
      'a second thumb can center the camera on the mint scarf',
    );
    await secondThumb('#radar', true);
    assert.ok(
      await page.evaluate(() => engine.state === 'race' && engine.control.depth < -0.9 && !engine.pointerKeys.size),
      'sliding off a button cancels its tap without dropping the stick',
    );
    await secondThumb('#radar');
    assert.ok(
      await page.evaluate(
        () => engine.state === 'paused' && !engine.control.stick && !!document.querySelector('#map-close'),
      ),
    );
    await send('touchEnd', stick);
    await press('#map-close');
    await waitRace();
    await steer();
    await secondThumb('#pause');
    assert.ok(
      await page.evaluate(
        () => engine.state === 'paused' && !engine.control.stick && !!document.querySelector('#resume'),
      ),
    );
    await send('touchEnd', stick);
    await press('#resume');
    await waitRace();
    assert.ok(await page.evaluate(() => !engine.keys.size && engine.control.depth === 0 && engine.axis() === 0));
    check();
    console.log('OK', width, height, 'simultaneous steering, jump, boost, portrait, map and pause');
  } finally {
    await page.close();
  }
}

async function run() {
  const browser = await chromium.launch(options);
  try {
    await scenario(browser, 390, 844);
    await scenario(browser, 844, 390);
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
