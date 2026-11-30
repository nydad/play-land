// Frame benchmark without a bot in the frame loop: a scripted player runs the game on the production build.
//
//   npx vite build --outDir <dist>            (or the committed dist)
//   node tools/bench-player.mjs <dist> <label> [--devices=phone,desktop] [--stages=3,5,8,14,20]
//        [--reps=3] [--seed=3] [--seconds=10] [--gpu=stub|real] [--overview] [--profile] [--trace[=inv]] [--dom] [--css=<ablation css>] [--eval=<js run in the page before sampling>] [--params=<query>] [--out=<dir>]
//        [--throttle=4] [--tier=<rung the device remembers from its last session>] [--early]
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
// The phone is 390x844 at DPR 3 with touch and CDP CPU throttling at 4x; the desktop is 1720x907 at DPR 1.
// Frame times are intervals between presentations (the rAF timestamp of each view render). `js` is the main-thread
// time from the start of a frame's work to the end of the view render call; it does not include GPU work and is the
// part of a frame the CPU throttle slows. On a machine without a GPU WebGL runs on SwiftShader, which shares the
// cores with the page, so the interval then also contains software rasterisation (the output says which renderer).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const flags = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => {
  const at = a.indexOf('='), k = at < 0 ? a.slice(2) : a.slice(2, at);
  return [k, at < 0 ? 'true' : a.slice(at + 1)];
}));
const [dist, label] = args.filter(a => !a.startsWith('--'));
if (!dist || !label) throw Error('Usage: bench-player.mjs <dist> <label> [--devices=phone,desktop] [--stages=3,5,8,14,20] [--reps=3]');
const devices = (flags.devices ?? 'phone,desktop').split(',');
const stages = (flags.stages ?? '3,5,8,14,20').split(',').map(Number);
const reps = Number(flags.reps ?? 3), seed = Number(flags.seed ?? 3), seconds = Number(flags.seconds ?? 10);
const game = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(flags.out ?? resolve(game, 'tools/out/player-pass'), label);
const gpuMode = flags.gpu ?? 'stub';
const throttle = Number(flags.throttle ?? 4);
const executablePath = process.env.AG_CHROMIUM || '/opt/pw-browsers/chromium';
const port = Number(flags.port ?? 5800), url = 'http://127.0.0.1:' + port;
// Step index (1/30 s each) of the bot's seek per stage and seed, from `node tools/bench-peaks.mjs <stages> <seed>`.
const SEEK = { 3: { 3:5918 }, 5: { 3:4734 }, 8: { 3:3836 }, 14: { 3:4157 }, 20: { 3:3912 } };
for (const ch of stages) if (!SEEK[ch]?.[seed]) throw Error('No seek index for stage ' + ch + ' seed ' + seed + '; run tools/bench-peaks.mjs');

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
      else if (!h.rallyCd && h.rallyT <= 0) sim.cmd({ type: 'rally' });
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

function kill(child) { try { if (child?.pid) process.kill(-child.pid, 'SIGKILL'); } catch { /* gone */ } }
let server, browser;
const summaries = [];
try {
  if (await fetch(url).then(() => true, () => false)) throw Error('Port ' + port + ' is in use; pass --port=');
  await mkdir(out, { recursive: true });
  server = spawn('npx', ['--no-install', 'vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--outDir', resolve(dist)],
    { cwd: game, stdio: 'ignore', detached: true });
  for (let i = 0; !await fetch(url).then(r => r.ok, () => false); i++) {
    if (i > 150 || server.exitCode !== null) throw Error('Preview failed to start');
    await wait(200);
  }
  browser = await chromium.launch({ executablePath, headless: true, args: ['--ignore-gpu-blocklist'] });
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
      // Ablation for finding where the main thread goes: --css='#fx2d{display:none}' injects a style sheet.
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
      await page.addInitScript(() => {
        window.__THREE_DEVTOOLS__ = new EventTarget();
        __THREE_DEVTOOLS__.addEventListener('observe', ({ detail }) => { if (detail.isWebGLRenderer) window.benchRenderer = detail; if (detail.isScene) (window.benchScenes ??= []).push(detail); });
        window.longEntries = [];
        new PerformanceObserver(list => longEntries.push(...list.getEntries().map(e => [e.startTime, e.duration])))
          .observe({ type: 'longtask', buffered: true });
      });
      const query = '?bot=good&chapter=' + ch + '&seed=' + seed + (flags.params ? '&' + flags.params : '');
      await page.goto(url + '/' + query);
      await page.waitForFunction(() => window.benchRenderer && window.acornDock?.state()?.t > 0, null, { timeout: 120000 });
      const setup = await page.evaluate(async ({ ch, index, overview }) => {
        const dock = window.acornDock, renderer = window.benchRenderer, gl = renderer.getContext();
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        const gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown';
        const { createBot } = await import(performance.getEntriesByType('resource').find(e => /\/bot-[\w-]+\.js$/.test(e.name)).name);
        await dock.jump(ch);
        const sim = dock.sim, bot = createBot(sim, { skill: 'good' });
        for (let i = 0; i < index - 360; i++) { bot.tick(1 / 30); sim.step(1 / 30); sim.drainEvents(); }
        await dock.bot(false);
        const s = sim.state, start = s.t + 12, view = dock.view, ui = dock.ui;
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
      }, { ch, index: SEEK[ch][seed], overview: !!flags.overview });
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
        end: { t: window.acornDock.state().t, money: window.acornDock.state().money, towers: window.acornDock.state().towers.length } }), [t0, t1]);
      // An --eval script may leave window.benchReport() behind; its value is printed after the window.
      const report = await page.evaluate(() => window.benchReport?.());
      if (report !== undefined) console.log('report ' + JSON.stringify(report));
      await page.evaluate(() => window.stopHuman?.());
      const r = data.rows;
      if (errors.length) throw Error(key + ' ' + errors.join('\n'));
      if (r.length < 2 || r.at(-1).t === r[0].t) throw Error('Missing live frames ' + key + ' (' + data.phase + ')');
      const gaps = r.slice(1).map((f, i) => f.wall - r[i].wall);
      const summary = { key, device, gpuMode, stage: ch, rep: rep + 1, gpu: setup.gpu.replace(/ANGLE \(|\)$/g, '').slice(0, 60), frames: r.length, wallMs: +(t1 - t0).toFixed(0),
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
  kill(server);
}
