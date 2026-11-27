import { createSim } from './sim/index.js';
import { createBot } from './sim/bot.js';
import { createView } from './view/index.js';
import { createUI } from './ui/index.js';
import { records } from './ui/share.js';
import { createAudio } from './audio/index.js';
import { practiceSim } from './game/practice.js';
import { createSaveStore } from './game/save.js';

function bounded(raw, fallback, min, max) {
  const n = raw == null || raw === '' ? NaN : Number(raw);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}
function skillOf(raw) { return ['good', 'normal', 'lazy'].includes(raw) ? raw : 'good'; }

function boot() {
  const params = new URLSearchParams(location.search);
  const botRun = params.has('bot');
  const disableSaving = botRun || params.has('nosave') || params.has('chapter');
  const chapter = Math.trunc(bounded(params.get('chapter'), 1, 1, 5));
  const testSpeed = bounded(params.get('speed'), 1, 0.05, 60);
  const seed = () => bounded(params.get('seed'), crypto.getRandomValues(new Uint32Array(1))[0], 0, 0xffffffff) >>> 0;
  const canvas = document.getElementById('game');
  const audio = createAudio();
  let sim = null, view = null, bot = null, settings, paused = false, onTitle = true;
  let speed = testSpeed, dockTouched = false, last = performance.now(), hintAt = 0;
  let botSkill = botRun ? skillOf(params.get('bot')) : null;

  function quality() {
    return params.has('fixed') && settings.quality === 'auto' ? 'high' : settings.quality;
  }
  function soundSettings() {
    const active = !paused && !onTitle;
    audio.setSettings({ sound: settings.sound && active, music: settings.music && active });
  }
  const ui = createUI(document.getElementById('ui'), {
    onCommand(command) { if (sim && !paused && !onTitle) sim.cmd(command); },
    onMenu: menu,
    onOverview(on) { view?.setOverview(on); },
    onSettings(value) {
      settings = value;
      view?.setSettings({ ...value, quality: quality() });
      soundSettings();
    },
    getSim: () => sim,
    canSaveRun: state => !disableSaving && !state.run.practice && !saves.readOnly,
    worldToScreen: (x, y, z) => view.worldToScreen(x, y, z),
  });
  ui.setLogo('./logo.webp');
  const saves = createSaveStore({
    disabled: disableSaving,
    toast: message => queueMicrotask(() => ui.toast(message)),
  });
  const unlock = () => { void audio.unlock(); };
  window.addEventListener('pointerdown', unlock, { capture: true, once: true });
  window.addEventListener('keydown', unlock, { capture: true, once: true });
  // A touch activates audio on release in browsers with strict gesture policies.
  window.addEventListener('click', unlock, { capture: true, once: true });
  document.addEventListener('click', e => { if (e.target.closest('button')) audio.ui('click'); }, true);

  function initView() {
    if (!view) {
      view = createView(canvas, {
        mobile: matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) <= 600,
        reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
        quality: quality(), noFx: params.has('nofx'), dpr: bounded(params.get('dpr'), undefined, 0.25, 4),
      });
      view.setSettings({ ...settings, quality: quality() });
    }
    return view;
  }
  function title() {
    onTitle = true;
    paused = false;
    sim = bot = null;
    document.body.classList.remove('quick-resume');
    soundSettings();
    const saved = saves.read();
    const cp = saved?.checkpoints.wave ?? saved?.checkpoints.chapter;
    const bests = records();
    const endlessUnlocked = Object.values(bests).some(group => Object.values(group).some(row => row.total !== null));
    ui.showTitle({ hasSave: !!cp, saveInfo: cp ? {
      chapter: cp.chapter, waveIndex: cp.wave.latestIndex + 1, difficulty: saved.state.difficulty,
    } : null, endlessUnlocked });
  }
  function deliver() {
    const events = sim.drainEvents();
    view.handle(events);
    ui.handle(events);
    audio.handle(events, sim.state);
    saves.persist(sim, events);
  }
  function enter(next) {
    sim = next;
    if (dockTouched || botSkill || speed !== 1) sim.state.run.practice = true;
    dockTouched = false;
    bot = botSkill ? createBot(sim, { skill: botSkill }) : null;
    paused = onTitle = false;
    document.body.classList.remove('quick-resume');
    ui.hideTitle();
    ui.setPaused(false);
    initView().init(sim.state);
    soundSettings();
    deliver();
    last = performance.now();
    hintAt = 0;
    if (sim.state.run.practice) ui.toast('연습 판이에요');
    if (document.hidden) pause(true, true);
  }
  function fresh(difficulty = 'normal', mode = 'story', fromChapter) {
    const options = { seed: seed(), difficulty, mode, practice: botRun || dockTouched || speed !== 1 };
    enter(fromChapter ? practiceSim(fromChapter, options) : createSim(options));
  }
  function pause(on, quick = false) {
    if (onTitle || paused === on) return;
    paused = on;
    document.body.classList.toggle('quick-resume', on && quick);
    ui.setPaused(on);
    sim.setMove(0, 0);
    last = performance.now();
    soundSettings();
  }
  function menu(message) {
    switch (message.action) {
      case 'newGame': fresh(message.difficulty, 'story', params.has('chapter') ? chapter : undefined); break;
      case 'continue': {
        const saved = saves.read();
        if (saved) enter(saved);
        else fresh();
        break;
      }
      case 'endless': fresh(sim?.state.difficulty, 'endless'); break;
      case 'restart': fresh(sim.state.difficulty, sim.state.mode, params.has('chapter') ? chapter : undefined); break;
      case 'pause': pause(true); break;
      case 'resume': pause(false); break;
      case 'title': title(); break;
      // The UI shares in the original click handler to retain transient activation.
    }
  }
  window.addEventListener('blur', () => pause(true, true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true, true); });
  window.addEventListener('resize', () => view?.resize(canvas.clientWidth, canvas.clientHeight));
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    crash(new Error('WebGL context lost'));
  });

  function practice() {
    if (sim) sim.state.run.practice = true;
    else dockTouched = true;
  }
  const dock = {
    get sim() { practice(); return sim; },
    get view() { practice(); return initView(); },
    get ui() { practice(); return ui; },
    jump(n) {
      practice();
      fresh(sim?.state.difficulty, 'story', Math.trunc(bounded(n, 1, 1, 5)));
    },
    speed(n) { practice(); speed = bounded(n, speed, 0.05, 60); return speed; },
    bot(on, skill) {
      practice();
      botSkill = on ? skillOf(skill) : null;
      bot = sim && on ? createBot(sim, { skill: botSkill }) : null;
      sim?.setMove(0, 0);
    },
    state() { practice(); return sim?.state ?? null; },
  };
  Object.defineProperty(window, 'acornDock', { get() { practice(); return dock; } });

  function frame(now) {
    if (failed) return;
    try {
      const realDt = Math.max(0, Math.min(0.25, (now - last) / 1000));
      last = now;
      if (sim && !onTitle) {
        const dt = paused ? 0 : realDt * view.timeScale() * speed;
        if (!paused) {
          if (!bot) sim.setMove(ui.move.x, ui.move.z);
          // step() caps each call at 250 ms. Keep the controller on the same clock at high test speeds.
          let remaining = dt;
          do {
            const slice = Math.min(bot ? 1 / 30 : 0.25, remaining);
            bot?.tick(slice);
            sim.step(slice);
            remaining -= slice;
          } while (remaining > 1e-9);
        }
        deliver();
        if (now >= hintAt) { view.setRecommend(sim.recommendPlotId()); hintAt = now + 200; }
        view.update(sim.state, dt, realDt);
        ui.update(sim.state, realDt);
        audio.update(sim.state, realDt);
        view.render();
      }
      requestAnimationFrame(frame);
    } catch (error) { crash(error); }
  }
  title();
  if (botRun || params.has('chapter')) fresh('normal', 'story', params.has('chapter') ? chapter : undefined);
  requestAnimationFrame(frame);
}

let failed = false;
function crash(error) {
  if (failed) return;
  failed = true;
  console.error(error?.stack ?? error);
  const dialog = document.getElementById('crash');
  dialog.showModal();
  document.getElementById('reload').onclick = () => location.reload();
}
window.addEventListener('error', event => { if (event.error) crash(event.error); });
window.addEventListener('unhandledrejection', event => crash(event.reason));
try { boot(); } catch (error) { crash(error); }
