// 3.2.2 browser layout check: after 이어가기 from a real star purchase the note "다시 모으는 중 N" stands right under the wallet, in the flow of
// the counters' column, at 12 px or more in dark text on paper, and nothing covers it (3.2.0 left it 170-290 px from the wallet on a phone and over
// the buff chips at 740x360). The save comes from a real purchase of the bot (the sim has no layout), the page loads it through 이어 하기.
//   node tests/wallet-note.mjs                     (starts vite preview of dist/: run `npx vite build` first)
//   AG_ORIGIN=http://127.0.0.1:5721 node tests/wallet-note.mjs   (an already running dev server)
// tests/smoke.mjs runs checkWalletNote() too. Needs AG_CHROMIUM (the Chromium path) where playwright has no browser of its own.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';

const VIEWPORTS = [[390, 844], [360, 780], [320, 568], [375, 667], [568, 320], [740, 360], [768, 1024], [1280, 720]];
const SAVE_KEY = 'acorn-guard-save-v1';

// A real mid-wave star purchase by the bot, saved as the game saves it (the debt is prepaidIncome - income of the wave checkpoint).
export function purchaseSave({ seed = 7, min = 100, max = 400 } = {}) {
  const opts = { seed, manualUpgrade: true, holdIntro: true, nearTowers: true, autoBuild: false };
  const sim = createSim(opts), bot = createBot(sim, { seed, skill: 'normal' });
  sim.cmd({ type: 'autoBuild', on: false });
  for (let i = 0; i < 30000; i++) {
    bot.tick(0.1); sim.step(0.1);
    for (const e of sim.drainEvents()) {
      if (e.type !== 'starRoll' || sim.state.phase !== 'wave') continue;
      const cp = sim.save().checkpoints.wave, debt = cp.prepaidIncome - cp.income;
      if (debt >= min && debt <= max) return { json: JSON.stringify(sim.save()), debt, wallet: cp.money };
    }
  }
  throw Error('the bot made no such purchase');
}

const rect = box => ({ left: box.x, top: box.y, right: box.x + box.width, bottom: box.y + box.height });
const meet = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

// Measure the note on `page` (a run resumed from a purchase save) and assert where it is.
export async function measureNote(page, label) {
  return page.evaluate(() => {
    const box = el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
    const visible = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[hidden]'); };
    const note = document.querySelector('.ag-owed');
    const rest = {};
    for (const [name, sel] of [['wallet', '.ag-wallet'], ['level', '.ag-level'], ['barn', '.ag-barn-pill'], ['tools', '.ag-tools'], ['map', '.ag-map-control']]) rest[name] = box(document.querySelector(sel));
    // Every other box the note must stay clear of: the chips of the counters' column and what the forecast band shows.
    const others = [...document.querySelectorAll('.ag-buffs .ag-chip, .ag-omens .ag-chip, .ag-combo, .ag-fever, .ag-band .ag-wave-row, .ag-band .ag-notice-slot > *, .ag-band .ag-boss, .ag-band .ag-leaders')]
      .filter(visible).map(el => ({ name: el.className.toString().split(' ').slice(0, 2).join('.'), ...box(el) }));
    // Hit test with every pointer enabled, so a box lying over the note is found (the HUD itself lets taps through).
    const style = document.createElement('style');
    style.textContent = '#ui * { pointer-events: auto !important; }';
    document.head.append(style);
    const r = note.getBoundingClientRect(), topmost = [];
    for (const [fx, fy] of [[.5, .5], [.1, .2], [.9, .2], [.1, .8], [.9, .8]]) {
      const hit = document.elementsFromPoint(r.x + r.width * fx, r.y + r.height * fy)[0];
      topmost.push(hit === note || note.contains(hit));
    }
    style.remove();
    const cs = getComputedStyle(note);
    return { shown: !note.hidden && visible(note), text: note.textContent, note: box(note), rest, others, topmost,
      font: parseFloat(cs.fontSize), color: cs.color, bg: cs.backgroundColor, position: cs.position, vw: innerWidth, vh: innerHeight };
  });
}
function luminance(css) {
  const [r, g, b] = css.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  return .2126 * r + .7152 * g + .0722 * b;
}
export function assertNote(m, label) {
  const at = label + ': ';
  assert.ok(m.shown, at + 'the note shows');
  assert.match(m.text, /^다시 모으는 중 \d/, at + m.text);
  assert.ok(m.font >= 12, at + 'font ' + m.font);
  const note = rect(m.note), wallet = rect(m.rest.wallet);
  assert.ok(note.left >= 0 && note.right <= m.vw && note.top >= 0 && note.bottom <= m.vh, at + 'inside the screen');
  // Right under the wallet: below it, on its left edge, close (3.2.0: 170-290 px away; the level chip's row may sit between on a phone).
  assert.ok(note.top >= wallet.bottom - 1, at + 'below the wallet');
  assert.ok(Math.abs(note.left - wallet.left) <= 8, at + 'on the wallet\'s left edge ' + note.left + ' vs ' + wallet.left);
  assert.ok(note.top - wallet.bottom <= 40, at + 'close to the wallet: ' + (note.top - wallet.bottom) + ' px');
  // Never over the barn pill, the level chip, the tools, the map button, the buff and omen chips or the forecast.
  for (const name of ['level', 'barn', 'tools', 'map']) assert.ok(!meet(note, rect(m.rest[name])), at + 'clear of the ' + name);
  for (const other of m.others) assert.ok(!meet(note, rect(other)), at + 'clear of ' + other.name + ' ' + JSON.stringify(other));
  assert.ok(m.topmost.every(Boolean), at + 'nothing covers it ' + m.topmost);
  // Dark text on paper.
  assert.ok(luminance(m.color) < .12, at + 'dark text ' + m.color);
  assert.ok(luminance(m.bg) > .85, at + 'paper ' + m.bg);
}

export async function checkWalletNote(browser, origin, { shots = null } = {}) {
  const small = purchaseSave(), large = purchaseSave({ min: 1000, max: 2500 });
  const { debt, wallet } = small;
  assert.ok(debt >= 100 && large.debt >= 1000);
  const results = [];
  // A small debt on every screen; a four-digit one (the widest note a wave leaves) on the narrow and the short ones.
  const runs = [...VIEWPORTS.map(v => [small, v, '']), ...[[320, 568], [360, 780], [568, 320], [740, 360]].map(v => [large, v, '-large'])];
  for (const [{ json }, [w, h], tag] of runs) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800, isMobile: w < 800 });
    await context.addInitScript(([key, blob]) => { if (!localStorage.getItem('__seeded')) { localStorage.setItem(key, blob); localStorage.setItem('__seeded', '1'); } }, [SAVE_KEY, json]);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.stack || error.message));
    await page.goto(origin);
    // 3.8.0 봄숲: the story's 이어 하기 sits behind '지난 이야기 · 겨울 곳간'.
    await page.getByRole('button', { name: /^지난 이야기 · 겨울 곳간/ }).click();
    await page.getByRole('button', { name: /^이어 하기/ }).click();
    await page.waitForFunction(() => window.acornDock?.state() && !document.querySelector('.ag-owed')?.hidden, null, { timeout: 60000 });
    // The star the player bought plays its strip once more over the field after a resume (a few seconds); measure once it has gone.
    await page.waitForFunction(() => { const reel = document.querySelector('.ag-star-reel'); return !reel || reel.hidden; }, null, { timeout: 30000 });
    await page.waitForTimeout(800);
    const label = w + 'x' + h + tag;
    const m = await measureNote(page, label);
    assertNote(m, label);
    results.push({ label, text: m.text, note: m.note, wallet: m.rest.wallet });
    if (shots) await page.screenshot({ path: shots + '/wallet-note-' + label + '.png', clip: { x: 0, y: 0, width: Math.min(w, 520), height: Math.min(h, 440) } });
    assert.deepEqual(errors, [], label + ' page errors');
    await context.close();
  }
  return { debt, wallet, results };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { withBrowser } = await import('../scripts/browser.mjs');
  let server = null, origin = process.env.AG_ORIGIN;
  if (!origin) {
    const { preview } = await import('vite');
    server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false }, logLevel: 'error' });
    origin = 'http://127.0.0.1:' + server.httpServer.address().port;
  }
  await mkdir('tests/out', { recursive: true });
  try {
    await withBrowser({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }, async browser => {
      const out = await checkWalletNote(browser, origin, { shots: process.env.AG_SHOTS || 'tests/out' });
      for (const r of out.results) console.log(r.label, r.text, JSON.stringify(r.note), 'wallet', JSON.stringify(r.wallet));
    });
    console.log('Wallet note layout passed.');
  } finally {
    if (server) { server.httpServer.closeAllConnections(); await server.close(); }
  }
}
