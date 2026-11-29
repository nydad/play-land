import { createSim } from './sim/index.js';
import { createBot } from './sim/bot.js';
import { createView } from './view/index.js';
import { createUI } from './ui/index.js';
import { makeMvpBook, records, PACES, DIFFICULTIES } from './ui/share.js';
import { createAudio } from './audio/index.js';
import { practiceSim } from './game/practice.js';
import { createSaveStore } from './game/save.js';
import { ENDLESS } from './data/constants.js';
import { PLAY_LAND, HUB_URL, registerSiteWorker } from './site.js';

function bounded(raw, fallback, min, max) {
  const n = raw == null || raw === '' ? NaN : Number(raw);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}
function skillOf(raw) { return ['good', 'normal', 'lazy'].includes(raw) ? raw : 'good'; }
function newRunId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), byte => byte.toString(16).padStart(2, '0')).join('');
}

function boot() {
  const params = new URLSearchParams(location.search);
  const botRun = params.has('bot');
  const disableSaving = botRun || params.has('nosave') || params.has('chapter');
  const chapter = Math.trunc(bounded(params.get('chapter'), 1, 1, 5));
  const testSpeed = bounded(params.get('speed'), 1, 0.05, 60);
  const seed = () => bounded(params.get('seed'), crypto.getRandomValues(new Uint32Array(1))[0], 0, 0xffffffff) >>> 0;
  const canvas = document.getElementById('game');
  const audio = createAudio();
  const mvp = makeMvpBook();
  let sim = null, view = null, bot = null, settings, paused = false, onTitle = true;
  let startRequest = 0;
  let speed = testSpeed, dockTouched = false, last = performance.now(), hintAt = 0;
  let botSkill = botRun ? skillOf(params.get('bot')) : null;

  function quality() {
    return params.has('fixed') && settings.quality === 'auto' ? 'high' : settings.quality;
  }
  function soundSettings() {
    const active = !paused && !onTitle;
    audio.setSettings({ sound: settings.sound, music: settings.music && active });
  }
  const ui = createUI(document.getElementById('ui'), {
    onCommand(command) { if (sim && !paused && !onTitle) return sim.cmd(command); },
    onMenu: menu,
    onCrateResult: result => { if (!paused && !onTitle) audio.ui('reward-' + result); },
    onOverview(on) { view?.setOverview(on); },
    onBuildPreview(plotId,range) { view?.setBuildPreview(plotId,range); },
    onSettings(value) {
      settings = value;
      view?.setSettings({ ...value, quality: quality() });
      soundSettings();
    },
    getSim: () => sim,
    getEndlessSave: endlessSaveInfo,
    mvp,
    worldToScreen: (x, y, z) => view.worldToScreen(x, y, z),
  });
  ui.setLogo('./logo.webp');
  const saves = createSaveStore({
    disabled: disableSaving,
    toast: message => queueMicrotask(() => ui.toast(message)),
    onStorageFailure: () => queueMicrotask(ui.storageFailed),
    onChange: () => { if (onTitle) ui.updateTitle(titleData()); },
  });
  const unlock = () => { void audio.unlock(); };
  window.addEventListener('pointerdown', unlock, { capture: true, once: true });
  window.addEventListener('keydown', unlock, { capture: true, once: true });
  // A touch activates audio on release in browsers with strict gesture policies.
  window.addEventListener('click', unlock, { capture: true, once: true });
  const overlay = document.querySelector('.ag-overlay');
  const screen = () => overlay.hidden ? '' : overlay.dataset.screen;
  const presses = new WeakMap();
  document.addEventListener('click', e => {
    if (e.target.closest?.('button')) presses.set(e, screen());
  }, true);
  document.addEventListener('click', e => {
    if (!presses.has(e) || !settings.sound) return;
    const before = presses.get(e), after = screen();
    const closing = !after || (before && (after === 'pause' || after === 'title'));
    const sound = before === after ? 'click' : closing ? 'close' : 'open';
    Promise.resolve(audio.unlock()).then(() => audio.ui(sound));
  });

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
  function endlessSaveInfo() {
    const entry = saves.readEntry('endless');
    return entry ? { wave: entry.checkpoint.wave.next - ENDLESS.offset, difficulty: entry.sim.state.difficulty } : null;
  }
  function titleData() {
    const saved = saves.readEntry();
    const cp = saved?.checkpoint;
    const forest = endlessSaveInfo();
    const bests = records();
    const endlessUnlocked = Object.values(bests).some(row => row.total !== null);
    return { hasSave: !!cp, saveInfo: cp ? {
      chapter: cp.cleared ? cp.cleared + 1 : cp.chapter,
      waveIndex: cp.cleared ? 0 : cp.wave.latestIndex + 1, difficulty: saved.sim.state.difficulty,
    } : null, endless: { unlocked: endlessUnlocked || !!forest, save: forest } };
  }
  function title() {
    startRequest++;
    saves.setRunning(false);
    onTitle = true;
    paused = false;
    sim = bot = null;
    document.body.classList.remove('quick-resume');
    soundSettings();
    ui.showTitle(titleData());
  }
  function deliver() {
    const events = sim.drainEvents();
    view.handle(events);
    ui.handle(events);
    if (!paused) audio.handle(events, sim.state);
    saves.persist(sim, events, mvp.archive);
  }
  function enter(next) {
    sim = next;
    if (dockTouched || botSkill || speed !== 1) sim.state.run.practice = true;
    dockTouched = false;
    bot = botSkill ? createBot(sim, { skill: botSkill }) : null;
    paused = onTitle = false;
    saves.setRunning(!sim.state.run.practice, sim.state.mode);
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
  // v2.1: the start screen's difficulty (쉬움·보통·어려움); anything else plays 보통.
  const levelOf = raw => DIFFICULTIES.includes(raw) ? raw : 'normal';
  function fresh(mode, fromChapter, difficulty) {
    startRequest++;
    // holdIntro: a chapter starts when the player confirms its briefing; a bot runs unattended.
    const options = { seed: seed(), runId: newRunId(), difficulty: levelOf(difficulty), mode, manualUpgrade: true, holdIntro: !botSkill,
      practice: params.has('chapter') || botRun || dockTouched || speed !== 1 };
    enter(mode === 'story' && fromChapter ? practiceSim(fromChapter, options) : createSim(options));
  }
  async function startRun(mode, resume = false, difficulty) {
    const request = ++startRequest;
    if (resume || !(disableSaving || dockTouched || botSkill || speed !== 1)) {
      const entry = await saves.readForStart(mode, resume ? newRunId() : undefined);
      if (request !== startRequest) return;
      if (resume) {
        if (entry) {
          if (mode === 'story') mvp.load(entry);
          enter(entry.sim);
        } else if (entry === null) title();
        return;
      }
    }
    fresh(mode, params.has('chapter') ? chapter : undefined, difficulty);
  }
  function pause(on, quick = false) {
    if (onTitle || paused === on || (on && sim?.state.phase === 'victory')) return;
    document.body.classList.toggle('quick-resume', on && quick);
    ui.setPaused(on);
    paused = on;
    sim.setMove(0, 0);
    last = performance.now();
    soundSettings();
    if (paused) audio.hush();
  }
  function menu(message) {
    switch (message.action) {
      case 'newGame': void startRun('story', false, message.difficulty); break;
      case 'continue': void startRun('story', true); break;
      case 'endless': void startRun('endless', message.resume, message.difficulty); break;
      // 처음부터 keeps the difficulty the run started on.
      case 'restart': void startRun(sim?.state.mode ?? 'story', false, sim?.state.run.startDifficulty); break;
      case 'replayFinale': if (sim?.state.phase === 'victory') view?.replayFinale?.(); break;
      case 'pause': pause(true); break;
      case 'resume': pause(false); break;
      case 'title': title(); break;
      case 'hub': if (PLAY_LAND) void backToHub(); break;
      // The UI shares in the original click handler to retain transient activation.
    }
  }
  // play land: like 제목 화면 (the run stays saved at its last checkpoint), then the hub once the save is written.
  async function backToHub() {
    title();
    await Promise.race([saves.flush(), new Promise(resolve => setTimeout(resolve, 1500))]);
    location.assign(HUB_URL);
  }
  window.addEventListener('storage', e => {
    if (onTitle && (e.key === null || ['acorn-guard-save-v1','acorn-guard-endless-v1','acorn-guard-records-v1'].includes(e.key)))
      ui.updateTitle(titleData());
  });
  window.addEventListener('blur', () => pause(true, true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true, true); });
  window.addEventListener('resize', () => view?.resize(canvas.clientWidth, canvas.clientHeight));
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    crash(new Error('WebGL context lost'));
  });

  function practice() {
    if (sim) {
      if (!sim.state.run.practice) saves.setRunning(false);
      sim.state.run.practice = true;
    }
    else dockTouched = true;
  }
  const dock = {
    get sim() { practice(); return sim; },
    get view() { practice(); return initView(); },
    get ui() { practice(); return ui; },
    jump(n) {
      practice();
      fresh('story', Math.trunc(bounded(n, 1, 1, 5)));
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
        // v2.1: the player's play speed (settings.pace) multiplies the test speed; only the latter marks practice.
        const pace = PACES.includes(settings.pace) ? settings.pace : 1;
        const dt = paused ? 0 : realDt * view.timeScale() * speed * pace;
        // While the player reads the chapter briefing the run clock rests (chapter times and records).
        const briefing = !bot && sim.state.phase === 'chapterIntro';
        if (!paused && !briefing) {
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
        if (!paused) audio.update(sim.state, realDt);
        view.render();
      }
      saves.retry();
      requestAnimationFrame(frame);
    } catch (error) { crash(error); }
  }
  title();
  if (botRun || params.has('chapter')) fresh('story', params.has('chapter') ? chapter : undefined);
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
// Installed from the browser ("앱 설치"), the game also starts offline (public/sw.js). Not in the Android
// app (its files are on the phone) or on http test servers. On the play land site the hub's worker does it.
if ('serviceWorker' in navigator && !globalThis.Capacitor?.isNativePlatform?.()) {
  if (PLAY_LAND) window.addEventListener('load', () => registerSiteWorker());
  else if (location.protocol === 'https:') window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
