import { CHAPTERS } from './data/chapters.js';
import { rulesOf } from './data/campaigns.js';
import { createSim } from './sim/index.js';
import { createUI } from './ui/index.js';
import { createShell } from './ui/v5/shell.js';
import { setFormArt } from './ui/v5/glyphs.js';
import { formIcon } from './ui/form-icons.js';
setFormArt(id => formIcon(id, { bare: true }));
import { makeMvpBook, records, paceOf, springRecords, endlessOpen } from './ui/share.js';
import { createAudio } from './audio/index.js';
import { practiceSim } from './game/practice.js';
import { createSaveStore, slotOf, springSlot } from './game/save.js';
import { DT, ENDLESS } from './data/constants.js';
import { PLAY_LAND, HUB_URL, TRIAL, registerSiteWorker } from './site.js';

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
  const disableSaving = TRIAL || botRun || params.has('nosave') || params.has('chapter');
  const chapter = Math.trunc(bounded(params.get('chapter'), 1, 1, CHAPTERS.length));
  const testSpeed = bounded(params.get('speed'), 1, 0.05, 60);
  // The trial keeps one seed, so a second try meets the same stage.
  const seed = () => TRIAL === 'hoard' ? 1 : bounded(params.get('seed'), crypto.getRandomValues(new Uint32Array(1))[0], 0, 0xffffffff) >>> 0;
  const canvas = document.getElementById('game');
  const cover = document.getElementById('loading');
  const controls = document.getElementById('ui');
  const audio = createAudio();
  const mvp = makeMvpBook();
  let sim = null, view = null, bot = null, settings, paused = false, onTitle = true;
  let startRequest = 0, tried = false;
  let speed = testSpeed, dockTouched = false, last = performance.now();
  let raf=0, nextDraw=0, lastVsync=last, worstVsync=0, redraw=true, held=false;
  let viewModule, botModule, createView, createBot, warmed=false, entering=false;
  let botSkill = botRun ? skillOf(params.get('bot')) : null;
  const loadView=()=>viewModule??=import('./view/index.js').then(m=>{createView=m.createView;},
    error=>{viewModule=null;throw error;});
  const loadBot=()=>botModule??=import('./sim/bot.js').then(m=>{createBot=m.createBot;});

  function quality() {
    return params.has('fixed') && settings.quality === 'auto' ? 'high' : settings.quality;
  }
  function soundSettings() {
    const active = !paused && !onTitle;
    audio.setSettings({ sound: settings.sound, music: settings.music && active });
  }
  const front = createUI(document.getElementById('ui'), {
    // 3.2.1 the admin acorns come from the settings sheet over a paused game.
    onCommand(command) { if (sim && (!paused || command.type === 'adminMoney') && !onTitle && !entering) return sim.cmd(command); },
    onMenu: menu,
    onCrateResult: result => { if (!paused && !onTitle) audio.ui('reward-' + result); },
    // 3.6.0 review: the field's burst for a big crate or a 777 waits for the slot's reels (view.slotLanded).
    onSlotLand: tier => { if (!paused && !onTitle) view?.slotLanded(tier); },
    onOverview(on) { view?.setOverview(on);redraw=true; },
    onRecommend(id) { view?.setRecommend(id); },
    onBuildPreview(plotId,range,...ward) { view?.setBuildPreview(plotId,range,...ward); },
    onTrayShift(px) { view?.setSideShift(px); },
    onSettings(value) {
      settings = value;
      view?.setSettings({ ...value, quality: quality() });
      redraw=true;
      soundSettings();
    },
    getSim: () => sim,
    getEndlessSave: endlessSaveInfo,
    mvp,
    worldToScreen: (x, y, z) => view.worldToScreen(x, y, z),
    onHome: TRIAL === 'hoard' ? undefined : () => title(),
  });
  // 5.0.0: the v5 screens in front of the old HUD (ui/v5/shell.js). `ui` answers for whichever of the two is up.
  const ui = createShell(front, document.getElementById('ui'), {
    settings: front.settings, onSetting: front.setting, disabled: disableSaving && TRIAL !== 'v5',
    onCommand(command) { if (sim && !paused && !onTitle && !entering) return sim.cmd(command); },
    onMenu: menu, getSim: () => sim, isBot: () => !!bot,
    worldToScreen: (x, y, z) => view?.worldToScreen(x, y, z),
    onPreview(card) { if (view?.setPlan) view.setPlan(card); else view?.setBuildPreview(card?.plotId ?? null, card?.range ?? 0, card?.family ?? null); redraw = true; },
    onSideShift(px) { view?.setSideShift(px); },
    onSound(name) { if (settings.sound) Promise.resolve(audio.unlock()).then(() => audio.ui(name)); },
    onOverview(on) { view?.setOverview(on, sim?.state.openPaths ?? null); redraw = true; },
  });
  if (TRIAL !== 'v5') ui.setLogo('./logo.webp'); // the v5 trial has no old title
  const saves = createSaveStore({
    disabled: disableSaving,
    titleVisible: () => onTitle && !entering && cover.hidden && screen()==='title',
    presentNotice: ui.presentTitleNotice,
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
  const screen = () => ui.active ? ui.screen : overlay.hidden ? '' : overlay.dataset.screen;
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
        logRumble: audio.logRumble,
        // 5.0.0: the stick the director's camera always gives way to (view/director.js). The view words nothing: the screens do (ui/v5/moments.js).
        thumb: () => ui.move,
        // 3.6.0 손맛 한 방: what a thrown log made while it was in the air, which the view took out of the batches (deliver), as it lands.
        // The HUD lets go of the leaders it kept in their places for the landing (ui land: boss-hud.js LEADER_HOLD).
        onLand: events => { if (!sim) return; ui.land(events); if (!paused) audio.handle(events, sim.state, true); },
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
  // 3.8.0 봄숲: 2부's slot on the title (game/save.js springSlot).
  const springSaveInfo = () => springSlot(saves.readEntry('spring'));
  function titleData() {
    const saved = saves.readEntry();
    const cp = saved?.checkpoint;
    const forest = endlessSaveInfo();
    const bests = records();
    // Whoever beat the old eight-stage story keeps the forest (3.0.9: it now opens after stage 20); 3.8.0: or the whole of 2부 (share.js).
    const endlessUnlocked = endlessOpen(bests, springRecords());
    return { hasSave: !!cp, saveInfo: cp ? {
      chapter: saved.sim.state.chapter,
      waveIndex: cp.cleared ? 0 : cp.wave.latestIndex + 1, difficulty: saved.sim.state.difficulty,
    } : null, endless: { unlocked: endlessUnlocked || !!forest, save: forest },
      spring: springSaveInfo(), winterDone: Object.values(bests).some(row => row.total !== null) };
  }
  // to: '' the 5.0.0 title, 'stages' its stage list, 'past' the old campaigns' title.
  function title(to = '') {
    startRequest++;
    entering=false;cover.hidden=true;controls.inert=false;
    saves.setRunning(false);
    onTitle = true;
    paused = false;
    sim = bot = null;
    document.body.classList.remove('quick-resume');
    soundSettings();
    if (to === 'past') ui.showPast(titleData()); else ui.showTitle(titleData(), to || undefined);
  }
  function deliver() {
    const events = sim.drainEvents();
    if (!events.length) return false;
    // The view first: it keeps back what a thrown log's landing waits for (view/hand-feel.js) and plays it, with the HUD and the audio, then (onLand).
    view.handle(events);
    ui.handle(events);
    if (!paused) audio.handle(events, sim.state);
    if (!ui.active) saves.persist(sim, events, mvp.archive);
    return true;
  }
  async function enter(next,request,v5=false) {
    entering=true;
    sim = next;
    // 3.4.0: the endless forest has a board of its own (sim.map); the first time it is shown the view paints its lanes, so the cover stays up.
    if (!warmed || view?.needsBoard(next.map)) {
      cover.hidden=false;controls.inert=true;
      // Give the loading status a paint before terrain and rigs take the main thread.
      await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
      if (request!==startRequest) return;
      if (!warmed) await loadView();
    }
    if (botSkill && !createBot) await loadBot();
    if (request!==startRequest) return;
    if (dockTouched || botSkill || speed !== 1) sim.state.run.practice = true;
    dockTouched = false;
    bot = botSkill ? createBot(sim, { skill: botSkill }) : null;
    if (bot) sim.cmd({type:'autoBuild',on:false});
    paused = onTitle = false;
    if (v5) saves.setRunning(false); else saves.setRunning(!sim.state.run.practice, slotOf(sim.state));
    document.body.classList.remove('quick-resume');
    // 4.0.0 봄 잔치: whether the endless forest is open as the run starts (the 2부 festival's last card says whether this run opened it).
    ui.hideTitle({ v5, endlessOpen: endlessOpen(records(), springRecords()) });
    ui.setPaused(false);
    initView();
    soundSettings();
    deliver();
    // 5.2.0: the barn stands as the workshop left it, and the sign beside it says how far this stage was held.
    if (v5) view.setYard({ step: ui.v5.growth.barn, best: ui.v5.growth.climb(sim.state.stage5) });
    view.init(sim.state, sim);
    if (!warmed) {
      await view.warmup();
      if (request!==startRequest) return;
      warmed=true;
    }
    entering=false;cover.hidden=true;controls.inert=false;
    redraw=true;held=false;
    last = performance.now();
    if (sim.state.run.practice && !v5) ui.toast('연습 판이에요');
    if (document.hidden) pause(true, true);
  }
  // v2.1.1: one difficulty again (보통); the start screen no longer offers a choice. A save from v2.1.0 keeps the
  // difficulty it was started on until it ends; a new run or 처음부터 plays 보통.
  // 3.8.0: `slot` is 'story', 'endless' or 'spring' (game/save.js): 2부 is a story run of the spring campaign, always at 보통.
  function fresh(slot, fromChapter) {
    const request=++startRequest, mode = slot === 'endless' ? 'endless' : 'story';
    // holdIntro: a chapter starts when the player confirms its briefing; a bot runs unattended.
    const options = { seed: seed(), runId: newRunId(), difficulty: 'normal', mode, campaign: TRIAL === 'hoard' ? 'hoard' : slot === 'spring' ? 'spring' : 'winter', manualUpgrade: true, nearTowers: true, autoBuild: false, holdIntro: !botSkill,
      practice: params.has('chapter') || botRun || dockTouched || speed !== 1 };
    const next = !TRIAL && slot === 'story' && fromChapter ? practiceSim(fromChapter, options) : createSim(options);
    // The trial's rules are read once: every later try starts at once.
    if (TRIAL && tried) next.cmd({ type: 'skipIntro' });
    tried = true;
    return enter(next, request);
  }
  // 5.0.0: one stage of the v5 campaign, one run. What is kept is the stage's medals (ui/v5/progress.js), never the run.
  // message (ui/v5/index.js launch): vary a changed board (0 the first one), night the moon's step (0 by day), same the seed of the run before (a loss is tried again on the
  // same board), resume sim.retryPoint().data (from a page that was thrown away: with its seed). The sim reads what it knows of these.
  let v5Seed = 0;
  function startV5(stage, { vary = 0, night = 0, same = false, resume = null, seed: kept = null } = {}) {
    const request = ++startRequest, n = Math.trunc(bounded(stage, 1, 1, 5));
    if (kept !== null) v5Seed = kept; else if (!same) v5Seed = seed();
    let next;
    try { next = createSim({ campaign: 'v5', stage: n, seed: v5Seed, runId: newRunId(), difficulty: 'normal', manualUpgrade: true, nearTowers: true, autoBuild: false, holdIntro: !botSkill,
      ...(vary && { vary }), ...(night && { night }), ...(resume && { resume }),
      // 5.2.0: what the workshop has made and what he wears (ui/v5/growth.js). A run picked up again keeps its own.
      kit: ui.v5.growth.kit(),
      // 5.1.0: whoever has never taken a 비법 is dealt the same first three (sim/v5-grow.js FIRST_THREE).
      ...(!ui.v5.progress.wasTold('secret') && { first: true }), practice: botRun || dockTouched || speed !== 1 }); }
    // A kept run this version cannot read: back to the stages.
    catch (error) { if (kept === null) throw error; title('stages'); return; }
    return enter(next, request, true);
  }
  // 3.2.2 관리자 모드 (owner: "admin 모드에 stage를 숫자를 넣어서 그만큼 넘어가는 것도 만들어줘"): a new story run that opens at `stage`
  // on that stage's practice board (the towers, cards and acorns a good run has by then, as ?chapter=N shows), but saved like any run and
  // counted as helped (run.assisted). It replaces the run that was playing.
  async function jumpTo(stage) {
    // 3.8.0: the admin's jump is 1부's (its stages: the winter rules).
    if (!Number.isInteger(stage) || stage < 1 || stage > rulesOf({ mode: 'story' }).built) return;
    const request = ++startRequest;
    if (!(disableSaving || dockTouched || botSkill || speed !== 1)) {
      await saves.readForStart('story');
      if (request !== startRequest) return;
    }
    const options = { seed: seed(), runId: newRunId(), difficulty: 'normal', mode: 'story', manualUpgrade: true, nearTowers: true, autoBuild: false, holdIntro: !botSkill };
    let next;
    if (stage === 1) next = createSim(options);
    else {
      const save = practiceSim(stage, options).save();
      save.run = { ...save.run, practice: false, assisted: true };
      next = createSim({ ...options, save });
    }
    next.state.run.assisted = true;
    await enter(next, request);
  }
  // 3.7.0 숲의 한 해 관리자 판: the deep forest at endless wave 130 (겨울숲), a copy of tests/_fixtures/endless-360-k130.json fetched only when asked, so
  // neither the page's scripts nor the offline cache carry it (vite.config.js, hub/build.mjs). It takes the endless slot like a resumed run (the
  // screen asked first when a run was there), marked run.admin: game/save.js writes no record for it and the HUD tells no new best.
  async function adminBoard() {
    const request = ++startRequest;
    if (!(disableSaving || dockTouched || botSkill || speed !== 1)) {
      await saves.readForStart('endless');
      if (request !== startRequest) return;
    }
    let board;
    // The board is its own chunk: offline, before it was ever fetched, it cannot load, and the admin is told so.
    try { board = (await import('./game/admin-boards/endless-k130.json')).default; } catch { ui.toast('연결되면 열 수 있어요'); return; }
    if (request !== startRequest) return;
    const save = structuredClone(board);
    save.run = { ...save.run, admin: true };
    await enter(createSim({ save, runId: newRunId(), manualUpgrade: true, holdIntro: !botSkill, nearTowers: true, autoBuild: false }), request);
  }
  async function startRun(mode, resume = false) {
    const request = ++startRequest;
    if (resume || !(disableSaving || dockTouched || botSkill || speed !== 1)) {
      const entry = await saves.readForStart(mode, resume ? newRunId() : undefined);
      if (request !== startRequest) return;
      if (resume) {
        // 3.8.0: a 2부 save a later update wrote waits on the title.
        if (entry?.newer) title();
        else if (entry) {
          if (mode !== 'endless') mvp.load(entry);
          await enter(entry.sim,request);
        } else if (entry === null) title();
        return;
      }
    }
    await fresh(mode, params.has('chapter') ? chapter : undefined);
  }
  function pause(on, quick = false) {
    if (onTitle || paused === on || (on && (ui.waiting || sim?.state.phase === 'victory'))) return;
    document.body.classList.toggle('quick-resume', on && quick);
    ui.setPaused(on);
    paused = on;
    redraw=true;
    sim.setMove(0, 0);
    last = performance.now();
    soundSettings();
    if (paused) audio.hush();
  }
  function menu(message) {
    switch (message.action) {
      case 'newGame': void startRun('story', false); break;
      case 'continue': void startRun('story', true); break;
      case 'endless': void startRun('endless', message.resume); break;
      case 'spring': void startRun('spring', !!message.resume); break;
      case 'v5': void startV5(message.stage, message); break;
      case 'past': if (!TRIAL) title('past'); break;
      case 'restart': void startRun(sim ? slotOf(sim.state) : 'story', false); break;
      case 'jump': if (!TRIAL) void jumpTo(message.stage); break;
      case 'adminBoard': if (!TRIAL) void adminBoard(); break;
      case 'replayFinale': if (sim?.state.phase === 'victory') view?.replayFinale?.(); break;
      case 'pause': pause(true); break;
      case 'resume': pause(false); break;
      case 'title': if (TRIAL === 'hoard') void fresh('story'); else title(message.to); break;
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
    if (onTitle && (e.key === null || ['acorn-guard-save-v1','acorn-guard-endless-v1','acorn-guard-records-v1','acorn-guard-spring-v1',
      'acorn-guard-records-spring-v1'].includes(e.key)))
      ui.updateTitle(titleData());
  });
  window.addEventListener('blur', () => pause(true, true));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);raf=0;pause(true,true);
    } else {
      last=lastVsync=performance.now();nextDraw=worstVsync=0;redraw=true;
      if (!raf && !failed) raf=requestAnimationFrame(frame);
    }
  });
  window.addEventListener('resize', () => {view?.resize(canvas.clientWidth, canvas.clientHeight);redraw=true;});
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
    get view() { practice(); return createView ? initView() : null; },
    get ui() { practice(); return ui; },
    jump(n) {
      practice();
      return fresh('story', Math.trunc(bounded(n, 1, 1, CHAPTERS.length)));
    },
    v5(n) { practice(); return startV5(n); },
    speed(n) { practice(); speed = bounded(n, speed, 0.05, 60); return speed; },
    async bot(on, skill) {
      practice();
      botSkill = on ? skillOf(skill) : null;
      if (on && !createBot) await loadBot();
      bot = sim && botSkill ? createBot(sim, { skill: botSkill }) : null;
      sim?.cmd({type:'autoBuild',on:false});
      sim?.setMove(0, 0);
    },
    state() { practice(); return sim?.state ?? null; },
  };
  Object.defineProperty(window, 'acornDock', { get() { practice(); return dock; } });

  function frame(now) {
    raf=0;
    if (failed || document.hidden) return;
    raf=requestAnimationFrame(frame);
    // Use a clock deadline so both 90 and 120 Hz displays average 60 presentations.
    worstVsync=Math.max(worstVsync,now-lastVsync);lastVsync=now;
    if (now+0.5<nextDraw) return;
    // A display above 60 Hz still averages 60 presentations; graphics that cannot hold 60 Hz present a steady 30 (view paceHz).
    const interval=1000/(view?.paceHz?.() ?? 60);
    nextDraw+=(1+Math.floor((now+.5-nextDraw)/interval))*interval;
    const frameTime=Math.max(interval,worstVsync)/1000;worstVsync=0;
    try {
      const realDt = Math.max(0, Math.min(0.25, (now - last) / 1000));
      last = now;
      if (sim && !onTitle && !entering && (!botSkill || bot)) {
        ui.measure?.();
        // The player's play speed (settings.pace, 2 only in admin mode) multiplies the test speed; only the latter marks practice.
        const pace = paceOf(settings);
        // 5.0.0: the sheet's quarter speed and a moment's slow motion do not multiply; the slower of the two runs.
        const slow = ui.active ? Math.min(view.timeScale(), ui.timeScale(realDt)) : view.timeScale();
        let dt = paused ? 0 : realDt * slow * speed * pace;
        // A bot playing at real speed has the same recovery budget as a player.
        // Explicit accelerated practice still advances the requested test clock.
        if (speed===1) dt=Math.min(dt,(Math.ceil(2*pace)+1)*DT);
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
        const events=deliver();
        const still=paused || screen()==='perk' || screen()==='risk' || screen()==='draft' || (briefing && !view.introAnimating());
        const draw=!still || !held || redraw || events;
        if (draw) view.update(sim.state,still?0:dt,still?0:realDt,still?0:frameTime,sim.fields);
        ui.update(sim.state, realDt, draw);
        if (!paused) audio.update(sim.state, realDt);
        if (draw) view.render();
        held=still;redraw=false;
      }
      saves.retry();
    } catch (error) { crash(error); }
  }
  if (TRIAL !== 'hoard') title();
  // Fetch the optional view after the title has had a paint; create the GPU context on entry.
  requestAnimationFrame(()=>setTimeout(()=>loadView().catch(()=>{}),0));
  // 3.8.0: ?campaign=spring starts a 2부 bot run (not saved, as every bot run).
  // 5.0.0: ?campaign=v5&stage=n opens a v5 stage straight away, on the dev server or for a bot.
  if (TRIAL === 'hoard') void fresh('story');
  else if (params.get('campaign') === 'v5' && (botRun || import.meta.env?.DEV)) void startV5(params.get('stage'));
  else if (botRun || params.has('chapter')) void fresh(botRun && params.get('campaign') === 'spring' ? 'spring' : 'story', params.has('chapter') ? chapter : undefined);
  if (!document.hidden) raf=requestAnimationFrame(frame);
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
if (!TRIAL && 'serviceWorker' in navigator && !globalThis.Capacitor?.isNativePlatform?.()) {
  if (PLAY_LAND) window.addEventListener('load', () => registerSiteWorker());
  else if (location.protocol === 'https:') window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
