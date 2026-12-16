import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { preview } from 'vite';
import { withBrowser } from '../scripts/browser.mjs';
import { machineState } from '../scripts/monitor.mjs';
import { checkWalletNote } from './wallet-note.mjs';

const state = await machineState();
if (state !== 'OK') throw new Error('Smoke deferred: resmon state ' + state);
await mkdir('tests/out', { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false }, logLevel: 'error' });
const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
async function exercise(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.stack || error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  const clean = () => assert.deepEqual(errors, [], 'Browser errors: ' + errors.join('\n'));
  const shot = name => page.screenshot({ path: 'tests/out/' + name + '.png', timeout: 30000 });
  async function sample() {
    return page.evaluate(() => {
      const s = window.acornDock.state();
      return { t: s.t, chapter: s.chapter, wave: s.wave.latest, kills: s.stats.kills, towers: s.towers.length, phase: s.phase };
    });
  }

  await page.goto(origin + '/?bot=good&nosave&speed=6&seed=7');
  clean();
  await page.waitForFunction(() => window.acornDock?.state()?.wave.latest > 0);
  const start = performance.now(), first = await sample();
  assert.equal(first.chapter, 1);
  let last;
  for (const seconds of [10, 60, 120]) {
    await delay(Math.max(0, start + seconds * 1000 - performance.now()));
    await shot('bot-' + seconds + 's');
    last = await sample();
    console.log(seconds + 's', last);
    clean();
  }
  assert.ok(last.wave > first.wave && last.kills > 0 && last.towers > 0, 'Bot did not progress: ' + JSON.stringify(last));
  assert.equal(await page.evaluate(() => localStorage.getItem('acorn-guard-save-v1')), null);

  await page.goto(origin);
  // 3.8.0 봄숲: 2부 is the title's big button; 1부's 새로 시작 and 이어 하기 sit behind '지난 이야기 · 겨울 곳간'.
  const winter = () => page.getByRole('button', { name: /^지난 이야기 · 겨울 곳간/ });
  await winter().waitFor();
  await page.locator('.ag-logo-img').waitFor({ state: 'visible' });
  await shot('title-portrait');
  await page.setViewportSize({ width: 1366, height: 768 });
  await shot('title-landscape');

  await winter().click();
  await page.getByRole('button', { name: '새로 시작' }).click();
  await page.waitForFunction(() => localStorage.getItem('acorn-guard-save-v1'));
  await page.reload();
  await winter().click();
  await page.getByRole('button', { name: /^이어 하기/ }).click();
  // Continue reads the save asynchronously; wait for the restored run before sampling it.
  await page.waitForFunction(() => window.acornDock.state()?.gen > 0, null, { timeout: 30000 });
  const resumed = await sample();
  assert.equal(resumed.chapter, 1);
  assert.ok(await page.evaluate(() => window.acornDock.state().gen > 0), 'Continue must restore the checkpoint');

  // v1.2 presentation: the honey button sits beside the ult, and the pause menu explains
  // defence cards ("내 카드") and the tower × threat counter chart ("상성표").
  if (await page.evaluate(() => Number.isFinite(window.acornDock.state().hero.honeyCd)))
    await page.locator('.ag-honey').waitFor({ state: 'attached' });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /^내 카드/ }).click();
  await page.locator('.ag-cards').waitFor();
  await page.getByRole('button', { name: '돌아가기' }).click();
  await page.getByRole('button', { name: /^하는 법/ }).click();
  await page.getByRole('button', { name: '상성표' }).click();
  await page.locator('.ag-counter-table').waitFor();
  await shot('counter-chart');
  await page.getByRole('button', { name: '돌아가기' }).click();
  await page.getByRole('button', { name: '계속하기' }).click();
  clean();

  // 3.0.7: the HUD's 초소 설명 (H) stops the run and lists the towers and their pairings; Esc picks the run up again.
  // A continued save waits on its stage briefing, where H does nothing; its button starts the stage.
  const screen = () => page.evaluate(() => document.querySelector('.ag-overlay').dataset.screen);
  if (await screen() === 'intro') {
    await page.keyboard.press('h');
    assert.equal(await screen(), 'intro', 'the guide must not open over a briefing');
    await page.getByRole('button', { name: '확인하고 시작' }).click();
  }
  await page.keyboard.press('h');
  await page.locator('.ag-towers .ag-synergy').first().waitFor();
  const frozen = (await sample()).t;
  await delay(700);
  assert.equal((await sample()).t, frozen, 'the tower guide must pause the run');
  await shot('tower-guide');
  await page.keyboard.press('Escape');
  await page.waitForFunction(t => window.acornDock.state().t > t, frozen);
  clean();

  // 3.0.7: everyone plays at 1×. The HUD's speed button and G belong to admin mode (password 0512); a wrong password
  // says so, the right one shows the button, and 끄기 hides it again. (The HUD is covered while settings are open, so
  // the button is read by its hidden attribute, not by what Playwright can see.)
  const savedPace = () => page.evaluate(() => JSON.parse(localStorage.getItem('acorn-guard-settings-v1') || '{}').pace ?? 1);
  const speedHidden = () => page.evaluate(() => document.querySelector('.ag-speed').hidden);
  const word = page.getByLabel('관리자 비밀번호');
  assert.equal(await speedHidden(), true, 'no speed button without admin mode');
  await page.keyboard.press('g');
  assert.equal(await savedPace(), 1, 'G must not speed the run up without admin mode');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '설정', exact: true }).click();
  await word.fill('1234');
  await page.getByRole('button', { name: '켜기', exact: true }).click();
  await page.getByText('비밀번호가 달라요').waitFor();
  assert.equal(await speedHidden(), true, 'a wrong password must not turn admin mode on');
  await word.fill('0512');
  await word.press('Enter');
  await page.getByRole('button', { name: '끄기', exact: true }).waitFor();
  assert.equal(await speedHidden(), false, 'admin mode shows the speed button');
  await page.getByRole('button', { name: '끄기', exact: true }).click();
  await page.getByLabel('관리자 비밀번호').waitFor();
  assert.equal(await speedHidden(), true, '끄기 hides the speed button again');
  assert.equal(await savedPace(), 1);
  await page.getByRole('button', { name: '돌아가기' }).click();
  await page.getByRole('button', { name: '계속하기' }).click();
  clean();

  await page.evaluate(() => {
    window.acornDock.jump(5);
    window.acornDock.bot(true, 'good');
  });
  await delay(60000);
  assert.equal((await sample()).chapter, 5);
  await shot('chapter-5-landscape');
  clean();
}

let started = false;
async function run(flags) {
  await withBrowser({ args: flags }, async browser => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const renderer = await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) throw new Error('WebGL 2 unavailable');
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const id = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return id;
    });
    console.log('Renderer:', renderer);
    started = true;
    await exercise(page);
    await page.close();
    // 3.2.2: after 이어가기 from a real purchase the wallet's note stands under the wallet on every screen size (tests/wallet-note.mjs).
    const note = await checkWalletNote(browser, origin, { shots: 'tests/out' });
    console.log('wallet note', note.results.length + ' layouts');
  });
}
try {
  try { await run(['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']); }
  catch (error) {
    if (started) throw error;
    console.warn('GPU initialization failed:', error.message);
    await run(['--use-angle=swiftshader', '--enable-unsafe-swiftshader']);
  }
  console.log('Smoke passed.');
} finally {
  server.httpServer.closeAllConnections();
  await server.close();
}
