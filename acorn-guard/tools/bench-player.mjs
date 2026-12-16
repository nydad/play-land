// Frame benchmark without a bot in the frame loop: a scripted player runs the game on the production build.
//
//   npx vite build --outDir <dist>            (or the committed dist)
//   node tools/bench-player.mjs <dist> <label> [--devices=phone,desktop] [--stages=3,5,8,14,20]
//        [--reps=3] [--seed=3] [--seconds=10] [--gpu=stub|real] [--overview] [--profile] [--trace[=inv]] [--dom] [--css=<ablation css>] [--eval=<js run in the page before sampling>] [--params=<query>] [--out=<dir>]
//        [--throttle=4] [--tier=<rung the device remembers from its last session>] [--early] [--save=<checkpoint.json>]
// --tier plants that remembered rung before the page loads; --early samples from the moment the throttle goes on (not 12 simulated seconds
// later) so the first seconds of a session, where the start rung matters, are in the numbers. summary.rungLog is [seconds since throttle, rung] per change.
//
// Setup: the shipped good bot plays the practice stage at 30 steps per second up to twelve seconds before the
// busiest ten seconds of that stage (SEEK below, found with tools/bench-peaks.mjs). The bot is then removed.
// The scripted player (HUMAN below) owns the run from there: it walks the hero between tower sites, buys the
// upgrade nearest to the hero, builds on empty sites when it can afford it, picks the first perk card, uses the
// three skills when they are ready and nothing else. It issues the same sim commands as the HUD's buttons and moves
// through `ui.move`, the object the joystick and the keys write. Twelve simulated seconds run through the shipping
// animation loop, then ten wall-clock seconds are sampled.
//
// --save (3.7.0 M0, docs/SEQUEL.md §8 phone performance): any saved run instead of a practice stage. The save (a checkpoint as the game
// stores it: sim.save(), e.g. tests/_fixtures/endless-360-k130.json or an endless-econ --saveAt file) is put in localStorage under the game's
// key for its mode before the page's scripts run, and the title's 이어 하기 continues it, as a player would (a story save written at a stage's
// opening, as the admin jump writes one, continues on the stage briefing and then the opening card offer: the bench taps 확인하고 시작 and
// picks the first card). There is no SEEK and no bot:
// the scripted player takes over at once and the window starts twelve simulated seconds later. The camera holds one pose whatever the hero
// does: the default play zoom (1) centred on the barn, the pose the follow camera takes for a hero standing still on the barn (view/camera.js
// update: same width, pitch and tall-screen offset, no lead and no shake), so the same save frames the same ground on every build. The page has
// no AudioContext, so the click that continues the run starts no sound (a ?bot page is never clicked and stays silent too). The cell is named
// after the save's wave (k130 for an endless save, s5 for a story one); --stages is ignored.
//
// The phone is 390x844 at DPR 3 with touch and CDP CPU throttling at 4x; the desktop is 1720x907 at DPR 1.
// Frame times are intervals between presentations (the rAF timestamp of each view render). `js` is the main-thread
// time from the start of a frame's work to the end of the view render call; it does not include GPU work and is the
// part of a frame the CPU throttle slows. On a machine without a GPU WebGL runs on SwiftShader, which shares the
// cores with the page, so the interval then also contains software rasterisation (the output says which renderer).
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { CHROMIUM, GAME, SEEK, observeThree, parseArgs, servePreview } from './bench-common.mjs';
import { ENDLESS } from '../src/data/constants.js';

const { flags, positional: [dist, label] } = parseArgs(process.argv.slice(2));
if (!dist || !label) throw Error('Usage: bench-player.mjs <dist> <label> [--devices=phone,desktop] [--stages=3,5,8,14,20] [--reps=3]');
const devices = (flags.devices ?? 'phone,desktop').split(',');
// --save: the saved run, its mode's storage key (game/save.js) and its cell name. 3.8.0 봄숲: a 2부 save (run.campaign 'spring') has its own key
// and cell (spring-s<N>); its 이어 하기 is the title's initial button, the story's sits behind '지난 이야기 · 겨울 곳간'.
const saved = flags.save ? (() => {
  const text = readFileSync(resolve(flags.save), 'utf8'), save = JSON.parse(text), cp = save.checkpoints?.wave ?? save.checkpoints?.chapter;
  if (!cp) throw Error(flags.save + ' is not a saved run');
  const endless = cp.mode === 'endless', spring = save.run?.campaign === 'spring';
  return { text, file: basename(flags.save), key: endless ? 'acorn-guard-endless-v1' : spring ? 'acorn-guard-spring-v1' : 'acorn-guard-save-v1', endless,
    spring, next: cp.wave.next, cell: endless ? 'k' + (cp.wave.next - ENDLESS.offset) : (spring ? 'spring-s' : 's') + cp.chapter };
})() : null;
const stages = saved ? [saved.cell] : (flags.stages ?? '3,5,8,14,20').split(',').map(Number);
const reps = Number(flags.reps ?? 3), seed = Number(flags.seed ?? 3), seconds = Number(flags.seconds ?? 10);
const out = resolve(flags.out ?? resolve(GAME, 'tools/out/player-pass'), label);
const gpuMode = flags.gpu ?? 'stub';
const throttle = Number(flags.throttle ?? 4);
const port = Number(flags.port ?? 5800);
if (!saved) for (const ch of stages) if (!SEEK[ch]?.[seed]) throw Error('No seek index for stage ' + ch + ' seed ' + seed + '; run tools/bench-peaks.mjs');

const quantiles = (values, ps = [.5, .95, .99]) => {
  const sorted = values.toSorted((a, b) => a - b);
  return ps.map(p => +sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * p) - 1)]?.toFixed(2));
};

// Runs in the page. `dock` is the practice dock (window.acornDock).
function HUMAN(dock) {
  const sim = dock.sim, s = sim.state, ui = dock.ui, move = ui.move;
  const BESIDE = 1.55;
  // The benchmark measures frames, not survival: the barn cannot fall, so a lost stage never freezes the window.
  s.barn.hp = s.barn.maxHp = 1e9;
  let lastX = s.hero.x, lastZ = s.hero.z, lastAt = performance.now(), detour = 0, detourX = 0, detourZ = 0, patrol = 0;
  const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const spot = p => {
    const dx = p.padX - p.x, dz = p.padZ - p.z, d = Math.hypot(dx, dz) || 1;
    return { x: p.x + dx / d * BESIDE, z: p.z + dz / d * BESIDE };
  };
  function walkTo(goal) {
    const h = s.hero, dx = goal.x - h.x, dz = goal.z - h.z, d = Math.hypot(dx, dz);
    const now = performance.now();
    if (now - lastAt > 700) {
      // A wall or a tower in the way: step sideways for a moment, like a thumb correcting.
      if (d > 0.5 && Math.hypot(h.x - lastX, h.z - lastZ) < 0.25) { detour = now + 500; detourX = -dz / d; detourZ = dx / d; if (Math.random() < .5) { detourX *= -1; detourZ *= -1; } }
      lastX = h.x; lastZ = h.z; lastAt = now;
    }
    if (now < detour) { move.x = detourX; move.z = detourZ; return; }
    if (d < 0.35) { move.x = move.z = 0; return; }
    move.x = dx / d; move.z = dz / d;
  }
  function tick() {
    if (s.phase === 'chapterIntro') { sim.cmd({ type: 'skipIntro' }); return; }
    if (s.phase === 'perk') { const o = s.perks.offer; if (o) sim.cmd({ type: 'pickPerk', offerId: o.id, index: 0 }); move.x = move.z = 0; return; }
    if (s.phase === 'chapterClear' || s.phase === 'victory' || s.phase === 'lost') { move.x = move.z = 0; return; }
    const h = s.hero;
    // Skills when ready and a crowd is there.
    if (s.enemies.length > 20) {
      if (h.ultReady) sim.cmd({ type: 'ult' });
      else if (!h.honeyCd) sim.cmd({ type: 'honey' });
    }
    // The pad the hero stands at: buy what is affordable there.
    const here = s.plots.find(p => p.id === h.padPlotId);
    if (here) {
      const t = s.towers.find(o => o.id === here.towerId);
      if (!t) {
        const o = sim.buildOptions(here.id).filter(o => o.affordable && o.covers && !o.locked && o.kind === 'attack')
          .sort((a, b) => (b.fit ?? 0) - (a.fit ?? 0))[0];
        if (o) sim.cmd({ type: 'build', plotId: here.id, family: o.family });
      } else if (t.level === 3 && !t.branch) sim.cmd({ type: 'branch', plotId: here.id, branch: 'A' });
      else sim.cmd({ type: 'upgrade', plotId: here.id });
    }
    // Where next: the nearest site where the next purchase is affordable, else keep patrolling the towers.
    let goal = null, best = Infinity;
    for (const p of s.plots) {
      if (!p.open) continue;
      const t = s.towers.find(o => o.id === p.towerId);
      let ok;
      if (!t) ok = s.money >= 150 && s.towers.length < 40;
      else if (t.level >= 5) { const info = sim.towerInfo(t.id); ok = info.starDue > 0 && info.starDue <= s.money; }
      else { const info = sim.towerInfo(t.id); ok = info.nextCost - p.paid <= s.money; }
      if (ok) { const d = near(h, p); if (d < best) { best = d; goal = spot(p); } }
    }
    if (!goal) {
      const towers = s.towers;
      if (towers.length) {
        const t = towers[patrol % towers.length], p = s.plots.find(o => o.id === t.plotId) ?? t;
        goal = p.padX === undefined ? { x: p.x, z: p.z } : spot(p);
        if (near(h, goal) < 0.6) patrol++;
      }
    }
    if (goal) walkTo(goal); else move.x = move.z = 0;
  }
  const timer = setInterval(tick, 150);
  return () => { clearInterval(timer); move.x = move.z = 0; };
}


// Runs in the page (--save): the main camera keeps the barn pose (see the header). The follow camera sets its pose and then calls
// updateMatrixWorld, and so does the renderer before it draws: this camera's own updateMatrixWorld puts the pose back first.
function PIN_CAMERA(barn) {
  const renderer = window.benchRenderer, render = renderer.render;
  renderer.render = function (scene, camera) {
    if (camera?.isPerspectiveCamera && !camera.benchPinned) {
      camera.benchPinned = true;
      window.benchCamera = camera;
      // CameraFollow sets rotation (-pitch, 0, roll) in YXZ order.
      const pitch = -camera.rotation.x, update = camera.updateMatrixWorld;
      camera.updateMatrixWorld = function (force) {
        const a = this.aspect, halfFov = Math.tan(this.fov * Math.PI / 360);
        const width = a < 1 ? 15 : Math.max(22, a * 16), distance = width / (2 * halfFov * a);
        const z = barn.z - (a < 1 ? 1 : 0);
        this.position.set(barn.x, distance * Math.sin(pitch), z + distance * Math.cos(pitch));
        this.rotation.order = 'YXZ';
        this.rotation.set(-pitch, 0, 0);
        return update.call(this, force);
      };
    }
    return render.call(this, scene, camera);
  };
}

// Diagnostic (--dom): counts DOM and style writes by operation and target during the window.
function COUNT_DOM() {
  const counts = window.domCounts = new Map();
  const tag = n => { const el = n?.nodeType === 1 ? n : n?.parentElement; return el ? el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.split(' ')[0] : '') : '?'; };
  const bump = (op, node) => { if (!window.collect) return; const k = op + ' @ ' + tag(node); counts.set(k, (counts.get(k) || 0) + 1); };
  const wrap = (proto, name, op) => {
    const d = Object.getOwnPropertyDescriptor(proto, name); if (!d) return;
    if (d.value) proto[name] = function (...a) { bump(op || name, this); return d.value.apply(this, a); };
    if (d.set) Object.defineProperty(proto, name, { ...d, set(v) { bump(op || name, this); return d.set.call(this, v); } });
  };
  const css = CSSStyleDeclaration.prototype;
  for (const name of Object.getOwnPropertyNames(css)) { if (name === 'setProperty') { const o = css.setProperty; css.setProperty = function (n, ...a) { if (window.collect) { const k = 'style.setProperty(' + n + ') @ ' + tag(this.__el); counts.set(k, (counts.get(k) || 0) + 1); } return o.call(this, n, ...a); }; } else if (name !== 'cssText' && name !== 'length' && name !== 'parentRule' && name !== 'getPropertyValue' && name !== 'removeProperty' && name !== 'item' && name !== 'getPropertyPriority') { const d = Object.getOwnPropertyDescriptor(css, name); if (d?.set) Object.defineProperty(css, name, { ...d, set(v) { if (window.collect) { const k = 'style.' + name + ' set'; counts.set(k, (counts.get(k) || 0) + 1); } return d.set.call(this, v); } }); } }
  const style = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'style') ?? Object.getOwnPropertyDescriptor(Element.prototype, 'style');
  if (style?.get) Object.defineProperty(HTMLElement.prototype, 'style', { ...style, get() { const s = style.get.call(this); try { Object.defineProperty(s, '__el', { value: this, configurable: true }); } catch {} return s; } });
  for (const n of ['setAttribute', 'removeAttribute', 'toggleAttribute']) wrap(Element.prototype, n);
  for (const n of ['add', 'remove', 'toggle', 'replace']) { const o = DOMTokenList.prototype[n]; DOMTokenList.prototype[n] = function (...a) { if (window.collect) { const k = 'classList.' + n + ' (' + a[0] + ')'; counts.set(k, (counts.get(k) || 0) + 1); } return o.apply(this, a); }; }
  for (const n of ['textContent', 'innerHTML']) { wrap(Node.prototype, n); wrap(Element.prototype, n); }
  for (const n of ['data', 'nodeValue']) { wrap(CharacterData.prototype, n); }
  for (const n of ['appendChild', 'insertBefore', 'removeChild', 'replaceChild']) wrap(Node.prototype, n);
  for (const n of ['append', 'prepend', 'replaceChildren', 'remove', 'before', 'after']) { wrap(Element.prototype, n); }
  for (const n of ['hidden', 'title', 'id', 'className', 'src', 'value', 'disabled']) { wrap(HTMLElement.prototype, n); }
  for (const n of ['getBoundingClientRect', 'getClientRects']) wrap(Element.prototype, n, 'READ ' + n);
  for (const n of ['offsetWidth', 'offsetHeight', 'offsetTop', 'offsetLeft', 'clientWidth', 'clientHeight', 'scrollHeight', 'scrollTop']) { const d = Object.getOwnPropertyDescriptor(HTMLElement.prototype, n) ?? Object.getOwnPropertyDescriptor(Element.prototype, n); if (d?.get) Object.defineProperty(d === Object.getOwnPropertyDescriptor(HTMLElement.prototype, n) ? HTMLElement.prototype : Element.prototype, n, { ...d, get() { bump('READ ' + n, this); return d.get.call(this); } }); }
  const gcs = window.getComputedStyle; window.getComputedStyle = function (...a) { bump('READ getComputedStyle', a[0]); return gcs.apply(this, a); };
  const anim = Element.prototype.animate; Element.prototype.animate = function (...a) { bump('animate', this); return anim.apply(this, a); };
}

let server, browser;
const summaries = [];
try {
  await mkdir(out, { recursive: true });
  server = await servePreview(dist, port);
  const url = server.url;
  browser = await chromium.launch({ executablePath: CHROMIUM, headless: true, args: ['--ignore-gpu-blocklist'] });
  for (const device of devices) for (const ch of stages) for (let rep = 0; rep < reps; rep++) {
    const phone = device === 'phone', key = device + '-' + ch + '-r' + (rep + 1);
    const ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1720, height: 907 },
      deviceScaleFactor: phone ? 3 : 1, isMobile: phone, hasTouch: phone });
    try {
      const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
      // Init scripts bypass the page's content security policy, which forbids new Function.
      await page.addInitScript({ content: 'window.makeHuman = ' + HUMAN.toString() });
      if (saved) await page.addInitScript({ content: 'window.pinCamera = ' + PIN_CAMERA.toString() });
      // Without a GPU, WebGL runs on a software rasteriser that shares the cores and costs ~150 ms a frame, so the
      // default stubs the draw calls (counters in renderer.info still count them): the interval is then bound by the
      // main thread alone. --gpu=real keeps the draws.
      if (gpuMode === 'stub') await page.addInitScript(() => {
        const nop = () => {};
        for (const proto of [WebGL2RenderingContext.prototype, WebGLRenderingContext.prototype])
          for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) if (proto[name]) proto[name] = nop;
        for (const proto of [WebGL2RenderingContext.prototype, WebGLRenderingContext.prototype]) {
          const get = proto.getExtension;
          proto.getExtension = function (name) {
            const ext = get.call(this, name);
            if (ext && name === 'WEBGL_multi_draw') for (const k of Object.keys(Object.getPrototypeOf(ext))) if (/^multiDraw/.test(k)) ext[k] = nop;
            return ext;
          };
        }
      });
      // Ablation for finding where the main thread goes: --css='#ui{display:none}' injects a style sheet.
      if (flags.css) await page.addInitScript({ content: 'document.addEventListener("DOMContentLoaded",()=>{const s=document.createElement("style");s.textContent=' + JSON.stringify(flags.css) + ';document.head.append(s);})' });
      if (flags.dom) await page.addInitScript({ content: '(' + COUNT_DOM.toString() + ')()' });
      // Rung changes the automatic graphics wrote to storage, timed from the moment the throttle goes on (window.throttledAt).
      await page.addInitScript(({ tier }) => {
        window.rungLog = [];
        const set = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k, v) {
          if (String(k).startsWith('acorn-guard-tier-3-')) { try { window.rungLog.push([+(((performance.now() - (window.throttledAt ?? performance.now())) / 1000).toFixed(2)), JSON.parse(v).rung]); } catch {} }
          return set.call(this, k, v);
        };
        if (tier !== undefined) set.call(localStorage, 'acorn-guard-tier-3-' + (matchMedia('(pointer: coarse)').matches ? 'mobile' : 'desktop'), JSON.stringify({ rung: tier, at: Date.now() }));
      }, { tier: flags.tier === undefined ? undefined : Number(flags.tier) });
      await page.addInitScript(observeThree);
      if (saved) await page.addInitScript(({ key, text }) => {
        localStorage.setItem(key, text);
        window.AudioContext = window.webkitAudioContext = undefined;
      }, { key: saved.key, text: saved.text });
      await page.addInitScript(() => {
        window.longEntries = [];
        new PerformanceObserver(list => longEntries.push(...list.getEntries().map(e => [e.startTime, e.duration])))
          .observe({ type: 'longtask', buffered: true });
      });
      if (saved) {
        // The title's 이어 하기 for the save's mode (ui/screens.js: the forest's in its box, the story's the initial button).
        await page.goto(url + '/' + (flags.params ? '?' + flags.params : ''));
        if (!saved.endless && !saved.spring) await page.locator('.ag-overlay[data-screen="title"] .ag-panel > button')
          .filter({ hasText: /^지난 이야기 · 겨울 곳간/ }).click({ timeout: 120000 });
        await page.locator(saved.endless ? 'button[aria-label^="끝없는 숲 이어 하기"]' : '.ag-overlay[data-screen="' + (saved.spring ? 'title' : 'winter') +
          '"] button[data-initial]').click({ timeout: 120000 });
        // The run is on once its clock moves (a loaded run starts at its checkpoint's time). Two screens hold the clock until the player
        // answers, and the bench answers as the player would before it waits again: a story save written at a stage's opening (the admin
        // jump's, or one kept while the briefing was up) continues on the stage briefing (holdIntro, clock at 0), and the bench taps its
        // 확인하고 시작; the stage's opening card offer follows, and the bench picks the first card, as the scripted player does.
        const held = () => page.waitForFunction(() => {
          const s = window.acornDock?.state();
          if (!window.benchRenderer || !s) return false;
          if (s.phase === 'chapterIntro') return 'intro';
          if (s.phase === 'perk' && s.perks.offer) return 'perk';
          window.benchFrom ??= s.t;
          return s.t > window.benchFrom + 0.5 && 'running';
        }, null, { timeout: 120000 }).then(handle => handle.jsonValue());
        for (let answered = 0, on; (on = await held()) !== 'running'; answered++) {
          if (answered >= 6) throw Error(key + ': the save still waits on ' + on + ' after ' + answered + ' answers');
          if (on === 'intro') await page.locator('.ag-overlay[data-screen="intro"] button[data-initial]').click({ timeout: 30000 });
          else await page.evaluate(() => { const sim = window.acornDock.sim, offer = sim.state.perks.offer; if (offer) sim.cmd({ type: 'pickPerk', offerId: offer.id, index: 0 }); });
          await page.evaluate(() => { window.benchFrom = undefined; });
        }
        // The saved wave replays from its countdown (or has just started again).
        const wave = await page.evaluate(() => { const w = window.acornDock.state().wave; return { next: w.next, latest: w.latest }; });
        if (wave.next !== saved.next && wave.latest !== saved.next) throw Error(key + ' continued at wave ' + wave.next + ', not the saved ' + saved.next);
      } else {
        const query = '?bot=good&chapter=' + ch + '&seed=' + seed + (flags.params ? '&' + flags.params : '');
        await page.goto(url + '/' + query);
        await page.waitForFunction(() => window.benchRenderer && window.acornDock?.state()?.t > 0, null, { timeout: 120000 });
      }
      const setup = await page.evaluate(async ({ ch, index, overview, pin }) => {
        const dock = window.acornDock, renderer = window.benchRenderer, gl = renderer.getContext();
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        const gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown';
        let sim;
        if (index === null) sim = dock.sim;
        else {
          const { createBot } = await import(performance.getEntriesByType('resource').find(e => /\/bot-[\w-]+\.js$/.test(e.name)).name);
          await dock.jump(ch);
          sim = dock.sim;
          const bot = createBot(sim, { skill: 'good' });
          for (let i = 0; i < index - 360; i++) { bot.tick(1 / 30); sim.step(1 / 30); sim.drainEvents(); }
          await dock.bot(false);
        }
        const s = sim.state, start = s.t + 12, view = dock.view, ui = dock.ui;
        if (pin) window.pinCamera({ x: s.barn.x, z: s.barn.z });
        if (overview) dock.ui.move && document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Tab', bubbles: true }));
        const rows = [], work = {};
        const wrap = (obj, name, id, first) => {
          const original = obj[name];
          obj[name] = function (...a) {
            const t = performance.now();
            if (first) work.t0 = t;
            const value = original.apply(this, a);
            work[id] = (work[id] || 0) + performance.now() - t;
            return value;
          };
        };
        wrap(ui, 'measure', 'measure', true);
        wrap(view, 'update', 'update'); wrap(ui, 'update', 'ui'); wrap(sim, 'step', 'sim');
        renderer.info.autoReset = false;
        const render = view.render;
        view.render = function () {
          renderer.info.reset();
          const t = performance.now();
          render.call(this);
          const end = performance.now(), { calls, triangles } = renderer.info.render;
          if (window.collect) rows.push({ wall: document.timeline.currentTime, js: end - (work.t0 ?? t), render: end - t, update: work.update || 0,
            ui: (work.ui || 0) + (work.measure || 0), sim: work.sim || 0, calls, triangles, animals: s.enemies.length, t: s.t, wave: s.wave.latest });
          work.update = work.ui = work.sim = work.measure = 0;
        };
        window.rows = rows;
        window.stopHuman = window.makeHuman(dock);
        return { start, gpu, multidraw: !!gl.getExtension('WEBGL_multi_draw'), towers: s.towers.length, money: s.money, wave: s.wave.latest };
      }, { ch, index: saved ? null : SEEK[ch][seed], overview: !!flags.overview, pin: !!saved });
      if (flags.eval) console.log(JSON.stringify(await page.evaluate(code => (0, eval)(code), flags.eval)));
      if (phone) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
      await page.evaluate(() => { window.throttledAt = performance.now(); });
      if (flags.early) await page.evaluate(() => { window.collect = true; });
      if (flags.profile) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); }
      if (!flags.early) await page.waitForFunction(start => window.acornDock.state().t >= start, setup.start, { polling: 100, timeout: 180000 });
      const heap0 = await cdp.send('Runtime.getHeapUsage');
      if (flags.profile) await cdp.send('Profiler.start');
      if (flags.trace) await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'v8', ...(flags.trace === 'inv' ? ['disabled-by-default-devtools.timeline.invalidationTracking'] : [])] });
      const t0 = await page.evaluate(() => { window.collect = true; return performance.now(); });
      await wait(seconds * 1000);
      const t1 = await page.evaluate(() => { window.collect = false; return performance.now(); });
      if (flags.trace) await writeFile(resolve(out, key + '.trace.json'), await browser.stopTracing());
      const profile = flags.profile && (await cdp.send('Profiler.stop')).profile;
      const heap1 = await cdp.send('Runtime.getHeapUsage');
      const domCounts = flags.dom ? await page.evaluate(() => [...window.domCounts].sort((a, b) => b[1] - a[1]).slice(0, 60)) : null;
      if (domCounts) await writeFile(resolve(out, key + '.dom.json'), JSON.stringify(domCounts, null, 1));
      const data = await page.evaluate(([a, b]) => ({ rows, rungLog: window.rungLog, long: longEntries.filter(([t, d]) => t >= a && t < b && d > 50),
        rung: (() => { try { return JSON.parse(localStorage.getItem('acorn-guard-tier-3-' + (matchMedia('(pointer: coarse)').matches ? 'mobile' : 'desktop')))?.rung; } catch { return null; } })(),
        dpr: benchRenderer.getPixelRatio(), shadow: benchRenderer.shadowMap.enabled, phase: window.acornDock.state().phase,
        end: { t: window.acornDock.state().t, money: window.acornDock.state().money, towers: window.acornDock.state().towers.length },
        camera: window.benchCamera && ['x', 'y', 'z'].map(k => +window.benchCamera.position[k].toFixed(2)) }), [t0, t1]);
      // An --eval script may leave window.benchReport() behind; its value is printed after the window.
      const report = await page.evaluate(() => window.benchReport?.());
      if (report !== undefined) console.log('report ' + JSON.stringify(report));
      await page.evaluate(() => window.stopHuman?.());
      const r = data.rows;
      if (errors.length) throw Error(key + ' ' + errors.join('\n'));
      if (r.length < 2 || r.at(-1).t === r[0].t) throw Error('Missing live frames ' + key + ' (' + data.phase + ')');
      if (saved && !data.camera) throw Error(key + ': the camera was never pinned');
      const gaps = r.slice(1).map((f, i) => f.wall - r[i].wall);
      const summary = { key, device, gpuMode, stage: ch, ...(saved && { save: saved.file, camera: data.camera }), rep: rep + 1, gpu: setup.gpu.replace(/ANGLE \(|\)$/g, '').slice(0, 60), frames: r.length, wallMs: +(t1 - t0).toFixed(0),
        interval: quantiles(gaps), over33: +(gaps.filter(g => g > 33.5).length / gaps.length).toFixed(3), long: data.long.length,
        longMax: Math.max(0, ...data.long.map(l => l[1])) | 0, heapMiB: +((heap1.usedSize - heap0.usedSize) / 1048576).toFixed(1),
        rung: data.rung, rungLog: data.rungLog, dpr: data.dpr, shadow: data.shadow, peak: Math.max(...r.map(f => f.animals)), towers: data.end.towers, phase: data.phase,
        ...Object.fromEntries(['animals', 'calls', 'triangles', 'js', 'update', 'render', 'ui', 'sim'].map(k => [k, quantiles(r.map(f => f[k]))])) };
      summaries.push(summary);
      if (profile) await writeFile(resolve(out, key + '.cpuprofile'), JSON.stringify(profile));
      await writeFile(resolve(out, key + '.json'), JSON.stringify({ summary, ...data }));
      console.log(JSON.stringify(summary));
    } finally { await ctx.close(); }
  }
  await writeFile(resolve(out, 'summary.json'), JSON.stringify(summaries, null, 1));
  // Median over repetitions of each percentile, with the spread of p95.
  const groups = Map.groupBy(summaries, s => s.device + '-' + s.stage);
  console.log('\ncell | interval p50/p95/p99 (median of reps) | p95 range | js p50/p95/p99 | long tasks | calls | animals peak | frames');
  for (const [k, g] of groups) {
    const med = f => quantiles(g.map(f), [.5])[0];
    const p95 = g.map(s => s.interval[1]).sort((a, b) => a - b);
    console.log([k, [0, 1, 2].map(i => med(s => s.interval[i])).join('/'), p95[0] + '-' + p95.at(-1),
      [0, 1, 2].map(i => med(s => s.js[i])).join('/'), g.map(s => s.long).join(','), med(s => s.calls[0]), Math.max(...g.map(s => s.peak)), g.map(s => s.frames).join(',')].join(' | '));
  }
} finally {
  await browser?.close().catch(() => {});
  server?.stop();
}
