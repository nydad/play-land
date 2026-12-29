// Whole-run production test. Use only visible controls, elapsed time and
// browser storage. There is no debug clock or engine access in this test.
const { tab, testBrowser, assert } = require('./browser.cjs');

async function run() {
  const [target = 'web', dims = '390x844', preset = 'auto'] = process.argv.slice(2);
  const browser = await testBrowser();
  const [width, height] = dims.split('x').map(Number);
  const site = /^https?:/.test(target);
  const offline = target === 'offline';
  try {
    const { page, press, check, shot, waitRace, traffic } = await tab(browser, {
      debug: false,
      touch: true,
      width,
      height,
      dpr: 2,
      offline,
      url: site ? target : undefined,
    });
    const name = 'smoke-' + (site ? 'site' : target) + '-' + dims;
    const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('snowRush.save.v1')));
    const get = (selector) => page.locator(selector).textContent();
    const pause = (ms) => page.waitForTimeout(ms);
    page.setDefaultTimeout(32000);
    assert.equal(await page.evaluate(() => typeof window.engine), 'undefined', 'production build required');
    if (site) assert.ok(await page.locator('.hub-back').isVisible());
    await shot(name + '-home');
    if (preset !== 'auto') {
      await press('#settings');
      await press('[data-opt="' + preset + '"]');
      await press('#ok');
    }
    const t0 = Date.now();
    await press('#play');
    await waitRace();
    const mode = await page.locator('#game').getAttribute('data-render');
    console.log('Loaded', target, dims, mode, Date.now() - t0 + 'ms');
    await page.waitForFunction(() => document.querySelector('#counter').textContent === '1');
    await press('#turbo');
    await page.waitForFunction(() => +document.querySelector('#kmh').textContent > 50);
    console.log('Launch', await get('#counter'), await get('#kmh'));
    await press('#jump');
    await pause(112);
    await press('#jump');
    await pause(830);
    await press('#right');
    await press('#turbo');
    await shot(name + '-race');
    await press('#pause');
    await page.waitForSelector('#panel.paused');
    const clock = await get('#clock');
    await pause(500);
    assert.equal(await get('#clock'), clock);
    await press('#resume');
    await page.waitForFunction((old) => document.querySelector('#clock').textContent !== old, clock);
    // Do not fast-forward. Even a software-rendered browser should finish.
    await page.waitForSelector('#panel.results', { timeout: 240000 });
    const result = await save();
    assert.ok(result.best[0].time > 25 && result.best[0].time < 130);
    assert.ok(result.stars[0] & 1);
    assert.ok(result.best[0].route.length > 4000);
    assert.equal(result.best[0].splits.length, 9);
    console.log('Finish', result.best[0].time, 's', result.best[0].speed, 'km/h', result.best[0].place, '/6');
    await pause(530);
    await shot(name + '-results');
    await press('#replay');
    await page.waitForSelector('#review');
    await press('#replay-rate');
    assert.equal(await get('#replay-rate'), '0.5×');
    await press('#replay-toggle');
    await page.locator('#seek').focus();
    await page.keyboard.press('ArrowRight');
    await pause(480);
    assert.ok(+(await page.locator('#seek').inputValue()) >= 2.9);
    await shot(name + '-replay');
    await press('#replay-close');
    await press('#retry');
    await waitRace();
    await press('#pause');
    await press('#home');
    if (offline) assert.deepEqual(traffic, ['SnowRush.html']);
    await page.reload();
    assert.deepEqual(await save(), result);
    await press('#choose');
    await page.waitForSelector('#daily');
    await pause(380);
    await shot(name + '-choose');
    check();
    console.log('OK production race, pause, replay, retry, persistence and event entry');
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
