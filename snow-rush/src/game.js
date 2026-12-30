import { addIcons, wordmark, icon } from './art.js';
import { COURSE, clamp } from './course.js';
import { Controller } from './launch.js';
import { loadCups, scoreRound, cupCourse } from './tour.js';
import { Race } from './race.js';
import { readLine, saveLine, readRecord, ROUTE_VERSION } from './ghost.js';
import { dailySave, currentDay, settleDaily } from './daily.js';
import { award, wardrobe, totalStars } from './progression.js';
import { validTrail } from './trails.js';
import { MenuCadence } from './quality.js';
import { RaceView, automaticContext } from './renderer.js';
import { createJourney, follow, aimAt, loadAlbum } from './village-party.js';
import { Descent } from './descent-physics.js';
import { DescentWorld } from './descent-world.js';
import { DescentLens } from './descent-lens.js';
import { DescentView } from './descent-view.js';
import { DescentLite } from './descent-lite.js';
import { DescentUI } from './descent-ui.js';
import { loadRuns } from './descent-records.js';
import { VillageView } from './village-view.js';
import { VillageLite } from './village-lite.js';
import { VillageUI } from './village-ui.js';
import { LiteView } from './lite.js';
import { Playback } from './playback.js';
import { Panels } from './panels.js';
import { AudioSystem } from './audio.js';
import { HUD, MenuSnow } from './hud.js';

const $ = (id) => document.getElementById(id);
const game = $('game'),
  storage = 'snowRush.save.v1';
$('logo').innerHTML = wordmark();
addIcons();
function readSave() {
  const defaults = {
    ...wardrobe(),
    cups: loadCups(),
    album: loadAlbum(),
    runs: loadRuns(),
    cup: null,
    cupResult: null,
    trail: 0,
    daily: dailySave(),
    best: COURSE.map(() => null),
    course: 3,
    settings: {
      ghost: true,
      music: 68,
      sfx: 83,
      mute: false,
      motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
      quality: 'auto',
    },
  };
  try {
    const o = JSON.parse(localStorage.getItem(storage));
    if (o?.settings) {
      defaults.album = loadAlbum(o.album);
      defaults.runs = loadRuns(o.runs);
      Object.assign(defaults, wardrobe({ ...o, album: defaults.album, runs: defaults.runs }));
      defaults.cups = loadCups(o.cups);
      defaults.trail = validTrail(o.trail, totalStars(defaults.stars), defaults.album, defaults.runs);
      const s = o.settings;
      for (const k of ['music', 'sfx']) if (Number.isFinite(s[k])) defaults.settings[k] = clamp(s[k], 0, 100);
      for (const k of ['motion', 'mute', 'ghost']) if (typeof s[k] === 'boolean') defaults.settings[k] = s[k];
      if (['high', 'low', 'auto'].includes(s.quality)) defaults.settings.quality = s.quality;
      if (o.edition === 2 && Number.isInteger(o.course) && COURSE[o.course]) defaults.course = o.course;
      if (Array.isArray(o.best)) defaults.best = defaults.best.map((_, i) => readRecord(o.best[i], i));
      defaults.daily = dailySave(o.daily);
      if (defaults.daily.day === currentDay() && (o.edition === 2 || defaults.daily.day % COURSE.length < 3))
        defaults.daily.best = readRecord(o.daily.best, defaults.daily.day % COURSE.length);
    }
  } catch {
    /* In-memory scores also work in browsers with private storage. */
  }
  return defaults;
}
class Game {
  constructor() {
    Object.assign(this, readSave());
    this.touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0;
    this.keys = new Set();
    this.gamepadAxis = 0;
    this.gamepadButtons = [];
    this.state = 'menu';
    this.view = null;
    this.mode = null;
    this.race = null;
    this.attempt = 0;
    this.cadence = new MenuCadence();
    this.snow = new MenuSnow();
    this.audio = new AudioSystem(this.settings);
    this.control = new Controller(this);
    this.hud = new HUD(this);
    this.panels = new Panels(this);
    this.quest = new VillageUI(this);
    this.runUI = new DescentUI(this);
    this.playback = new Playback(this);
    this.pointerKeys = new Map();
    this.drag = null;
    this.bind();
    this.home(true);
    this.step = this.step.bind(this);
    this.last = 0;
    requestAnimationFrame(this.step);
  }
  recordToBeat() {
    return this.dayTask ? (this.daily.day === this.dayTask.day ? this.daily.best : null) : this.best[this.course];
  }
  save() {
    try {
      localStorage.setItem(
        storage,
        JSON.stringify({
          edition: 2,
          album: this.album,
          runs: this.runs,
          cups: this.cups,
          daily: this.daily,
          best: this.best,
          course: this.dayTask ? this.normalCourse : this.course,
          settings: this.settings,
          kit: this.kit,
          trail: this.trail,
          stars: this.stars,
        }),
      );
    } catch {
      /* Local storage is optional. */
    }
  }
  modeUI() {
    this.idleFrames = this.idleHUD = 0;
    game.classList.toggle('touch', this.touch);
    game.dataset.state = this.state;
    game.classList.toggle('adventure', !!(this.adventure || this.descent));
    game.classList.toggle('descent', !!this.descent);
    $('downhill').hidden = !this.descent;
    $('radar').hidden = $('flock').hidden = !this.adventure;
    $('jump').setAttribute(
      'aria-label',
      this.adventure || this.descent ? '점프 또는 한 번 더 뛰기' : '점프 또는 공중 트릭',
    );
    $('world').setAttribute(
      'aria-label',
      this.descent ? '지붕 다운힐' : this.adventure ? '지붕 모험' : '대야 썰매 레이스',
    );
    game.dataset.render = this.mode || 'auto';
    $('options').hidden = this.state !== 'menu' || !!this.panels.open;
    $('menu').hidden = this.state !== 'menu';
    $('hud').hidden = !['race', 'paused', 'replay'].includes(this.state);
    $('review').hidden = this.state !== 'replay';
    $('world').hidden = this.state === 'menu';
    $('load').hidden = this.state !== 'loading';
    $('world').style.display = this.state === 'menu' ? 'none' : 'block';
    this.soundIcon();
  }
  toast(text) {
    clearTimeout(this.toastTimer);
    $('toast').textContent = text;
    $('toast').classList.add('show');
    this.toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2050);
  }
  resize() {
    this.idleFrames = this.idleHUD = 0;
    if (this.control.pull) this.control.reset();
    this.control.center();
    this.snow.resize();
    if (this.state !== 'menu') {
      this.hud.resize();
      if (this.view && this.state !== 'loading') {
        if (this.race?.village) {
          this.race.lens.resize(innerWidth, innerHeight);
          this.race.lens.tick(this.race, 0);
          this.quest.resize();
        }
        this.view.resize();
        if (this.state !== 'race' || this.race?.village) {
          this.view.update(0, []);
          this.view.draw();
          if (this.playback.active) this.playback.sync(0);
          if (this.race?.village) this.hud.update(this.race, 0, []);
        }
      }
    }
  }
  cupStart(area) {
    if (!Number.isInteger(area) || !this.cups[area]) return;
    this.dayTask = null;
    this.cup = { area, entry: this.cups[area] };
    this.course = cupCourse(area, this.cup.entry.round);
    this.save();
    this.start();
  }
  cupNext() {
    if (!this.cup || !this.cupResult || this.cupResult.round >= 3) return;
    this.cupStart(this.cup.area);
  }
  downhill(theme = this.runs.theme) {
    if (this.state === 'loading') return;
    this.runs.theme = theme;
    this.descent = true;
    this.adventure = false;
    this.save();
    return this.start();
  }
  adventureStart(theme = this.album.theme, fresh = false) {
    if (this.state === 'loading') return;
    this.album.theme = theme;
    if (fresh) {
      const keep = this.album.keeps[theme];
      keep.saved = 0;
      keep.roof = null;
    }
    this.adventure = true;
    this.descent = false;
    this.save();
    return this.start(fresh);
  }
  async start(fresh = false) {
    if (this.state === 'loading') return;
    this.clearKeys();
    this.audio.unlock();
    this.audio.click();
    this.audio.stop();
    this.audio.armed = false;
    this.audio.prepare(
      this.descent ? this.runs.theme : this.adventure ? this.album.theme : this.course,
      this.adventure || this.descent,
    );
    this.panels.close();
    document.activeElement?.blur?.();
    this.state = 'loading';
    this.loadProgress(0.055);
    this.modeUI();
    const day = this.dayTask?.day || 0;
    if (this.descent) {
      const r = (this.race = new Descent(new DescentWorld(this.runs.theme)));
      r.seconds = 0;
      r.kit = this.kit;
      r.trail = this.trail;
      r.warp = 0;
      r.lens = new DescentLens(r, innerWidth, innerHeight, this.settings.motion);
      this.runUI.begin(r);
    } else if (this.adventure) {
      this.race = createJourney(this.album, this, fresh);
      this.quest.begin(this.race);
    } else {
      this.race = new Race(this.course, day || (this.attempt++ * 83) % 26234, true, day);
      this.race.kit = this.kit;
      this.race.trail = this.trail;
      this.race.aim();
      this.cupResult = null;
      if (this.settings.ghost) this.race.ghost = readLine(this.recordToBeat(), this.race.course.length);
    }
    $('load-course').textContent =
      this.adventure || this.descent
        ? ''
        : (day ? '오늘의 레이스 · ' : this.cup ? '컵 ' + (this.cup.entry.round + 1) + '/3 · ' : '') +
          COURSE[this.course].name;
    this.hud.clear();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    let mode = this.settings.quality;
    this.automatic = mode === 'auto';
    if (this.automatic) {
      if (this.mode === 'high' && this.view?.software) this.has3d = false;
      mode = this.has3d === false ? 'low' : 'high';
    }
    try {
      await this.setView(mode);
    } catch (e) {
      console.warn('Graphics mode unavailable', e);
      if (mode === 'high') {
        this.has3d = false;
        try {
          await this.setView('low');
          if (!this.adventure && !this.descent) this.toast('경량 모드로 전환했습니다');
        } catch {
          this.home();
          this.toast('게임 파일을 다시 열어 주세요');
          return;
        }
      } else {
        this.home();
        this.toast('코스를 불러오지 못했습니다');
        return;
      }
    }
    this.audio.mode('race');
    this.state = 'race';
    this.modeUI();
    this.hud.resize();
    this.hud.update(this.race, 0, []);
    this.last = performance.now();
    if (document.hidden) this.pause();
  }
  loadProgress(value) {
    $('load-bar').style.transform = 'scaleX(' + value + ')';
  }
  async setView(type) {
    const View = this.descent
      ? type === 'high'
        ? DescentView
        : DescentLite
      : this.adventure
        ? type === 'high'
          ? VillageView
          : VillageLite
        : type === 'high'
          ? RaceView
          : LiteView;
    const reuse = this.mode === type && this.view?.constructor === View;
    if (!reuse) {
      if (this.view) {
        this.view.clear();
        const gl = this.view.gl;
        if (gl) {
          gl.dispose();
          if (!gl.getContext().isContextLost()) gl.forceContextLoss();
        }
      }
      // Context types cannot be mixed on a single canvas.
      const old = $('world'),
        canvas = old.cloneNode(false);
      canvas.style.transform = '';
      canvas.removeAttribute('height');
      canvas.removeAttribute('width');
      old.replaceWith(canvas);
      this.view = null;
      let context = null;
      if (type === 'high' && this.automatic && this.has3d == null) {
        context = automaticContext(canvas);
        this.has3d = !!context;
        if (!context) return this.setView('low');
      }
      if (type === 'high')
        canvas.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          if (this.mode === 'high' && canvas === $('world')) this.fallback();
        });
      this.view = new View(canvas, this.settings, context);
      this.mode = type;
    }
    if (this.race.village) {
      this.race.lens.resize(innerWidth, innerHeight);
      this.race.lens.tick(this.race, 0);
    }
    this.view.resize();
    this.loadProgress(0.12);
    if (
      reuse &&
      this.view.ready &&
      (this.race.village
        ? this.view.theme === this.race.village.theme
        : this.view.course?.key === this.race.course.key) &&
      (type === 'high'
        ? !this.view.touch || this.view.high === (this.settings.quality === 'high')
        : this.view.kit === this.race.kit) &&
      this.view.reset
    )
      this.view.reset(this.race);
    else await this.view.init(this.race, (value) => this.loadProgress(value));
    await this.view.settled?.();
    if (type === 'high' && this.view.gl.getContext().isContextLost()) throw Error('WebGL context unavailable');
    this.view.budget.menuCapped = this.cadence.capped;
    this.loadProgress(1);
  }
  async fallback(countdown = false) {
    this.has3d = false;
    if (this.state === 'loading') return;
    if (this.state === 'menu') {
      this.mode = null;
      return;
    }
    // Suspend input during recovery. The old rider, tape and clock stay
    // intact even when the browser evicts the GPU while a tab is hidden.
    if (this.state === 'replay') this.playback.close();
    const finished = this.state === 'results',
      coasting = this.race.done;
    this.panels.close();
    this.clearKeys();
    this.audio.mode('paused');
    this.state = 'loading';
    this.loadProgress(0.055);
    this.modeUI();
    try {
      await this.setView('low');
    } catch {
      this.home();
      this.toast('게임 파일을 다시 열어 주세요');
      return;
    }
    this.state = finished ? 'results' : coasting || countdown ? 'race' : 'paused';
    this.modeUI();
    this.hud.resize();
    if (finished) {
      this.panels.results(this.isRecord);
      this.audio.mode('results');
    } else {
      this.hud.update(this.race, 0, []);
      if (coasting || countdown) {
        this.last = performance.now();
        this.audio.mode('race');
      } else this.panels.pause();
    }
    if (!this.adventure && !this.descent) this.toast('경량 모드로 전환했습니다');
    if (document.hidden) this.pause();
  }
  home(first = false) {
    this.descent = false;
    this.adventure = false;
    this.cup = this.cupResult = null;
    if (this.dayTask) {
      this.course = this.normalCourse;
      this.dayTask = null;
    }
    this.clearKeys();
    this.audio.mode('menu');
    this.panels.close();
    this.state = 'menu';
    this.modeUI();
    this.quest.menu();
    this.badgeCount();
    this.resize();
    if (!first) this.audio.click(false);
    this.race = null;
    this.snow.draw(0, this.settings.motion);
  }
  badgeCount() {
    const n = totalStars(this.stars);
    $('trophy-count').hidden = !n;
    $('trophy-count').textContent = n;
  }
  pause() {
    if (this.state === 'replay') {
      this.playback.setRunning(false);
      return;
    }
    if (this.state !== 'race' || this.race.done) return;
    this.state = 'paused';
    this.modeUI();
    this.clearKeys();
    this.panels.pause();
    this.audio.mode('paused');
  }
  resume() {
    if (this.state !== 'paused') return;
    this.panels.close();
    this.clearKeys();
    this.state = 'race';
    this.modeUI();
    this.audio.mode('race');
    this.audio.click();
    this.last = performance.now();
    document.activeElement?.blur?.();
  }
  finish() {
    this.state = 'results';
    this.modeUI();
    this.clearKeys();
    this.audio.mode('results');
    if (this.descent) return this.runUI.finish();
    if (this.adventure) return this.quest.finish();
    const p = this.race.me;
    const saved = this.recordToBeat();
    this.previousBest = saved || null;
    const record = !saved || saved.time > p.finish;
    const result = record
      ? {
          time: p.finish,
          place: this.race.finishPlace,
          speed: Math.round(this.race.stats.maxSpeed),
          splits: this.race.splits.slice(),
          layout: ROUTE_VERSION,
          route: saveLine(this.race.tape),
        }
      : saved;
    if (this.dayTask) {
      this.daily = settleDaily(this.daily, this.dayTask, this.race, result);
      this.reward = { outfits: [], gained: 0 };
    } else {
      this.reward = award(this.race, this.stars);
      this.stars = this.reward.badges;
      this.best[this.course] = result;
      if (this.cup) {
        // A retry replaces this leg. It must never award the points twice.
        const { area, entry } = this.cup;
        const turn = scoreRound(entry, this.race);
        this.cupResult = turn.result;
        const old = this.cups[area].best;
        if (old) turn.next.best = Math.min(old, turn.next.best || 6);
        this.cups[area] = turn.next;
      }
    }
    this.save();
    this.badgeCount();
    this.panels.results(record);
  }
  soundIcon() {
    const b = $('audio'),
      mute = this.settings.mute;
    b.innerHTML = icon(mute ? 'mute' : 'audio');
    b.setAttribute('aria-label', mute ? '소리 켜기' : '소리 끄기');
    b.setAttribute('aria-pressed', String(!mute));
  }
  mute() {
    this.settings.mute = !this.settings.mute;
    if (!this.settings.mute && this.state !== 'menu') {
      this.audio.prepare(
        this.descent ? this.runs.theme : this.adventure ? this.album.theme : this.course,
        this.adventure || this.descent,
      );
      this.audio.startMusic();
    }
    this.soundIcon();
    this.audio.setLevels();
    this.save();
  }
  clearKeys() {
    this.control.reset();
    this.keys.clear();
    this.pointerKeys.clear();
    this.drag = null;
    this.gamepadAxis = this.gamepadDepth = this.gamepadCamera = 0;
    for (const b of $('mobile-buttons').querySelectorAll('button')) b.classList.remove('held');
  }
  axis() {
    let result = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) result--;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) result++;
    if (this.drag && !this.adventure)
      result = clamp((this.drag.x - this.drag.start) / Math.min(80, innerWidth * 0.115), -1, 1);
    if (this.control.stick) return this.control.axis;
    return result || this.gamepadAxis || 0;
  }
  forward() {
    if (this.control.stick) return this.control.depth;
    const down = (a, b) => Number(this.keys.has(a) || this.keys.has(b));
    return down('ArrowDown', 'KeyS') - down('ArrowUp', 'KeyW') || this.gamepadDepth || 0;
  }
  walk(dt) {
    const j = this.race,
      l = j.lens,
      down = (...codes) => +codes.some((k) => this.keys.has(k));
    const turn = down('KeyE') - down('KeyQ') + (this.gamepadCamera || 0);
    if (turn && !j.aiming) l.turn(turn * dt * 2.92);
    let x = this.axis(),
      z = this.forward();
    l.intent(Math.abs(x) + Math.abs(z) > 0.08 || !!this.drag || !!turn);
    const c = Math.cos(l.yaw),
      s = Math.sin(l.yaw);
    j.update(dt, c * x - s * z, s * x + c * z);
  }
  bind() {
    const key = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (this.state === 'replay' && e.code !== 'KeyF' && e.code !== 'KeyM') {
        if (!e.repeat || e.code.startsWith('Arrow')) this.playback.key(e);
        return;
      }
      if (e.target.tagName === 'INPUT' && (e.code.startsWith('Arrow') || e.code === 'Space')) return;
      if (e.repeat && e.code !== 'ArrowLeft' && e.code !== 'ArrowRight') {
        if (e.code === 'Space') e.preventDefault();
        return;
      }
      if (this.panels.open) {
        if (this.panels.open === 'courses' && e.code === 'KeyC') {
          e.preventDefault();
          $('cup-start')?.click();
          return;
        }
        if (e.code === 'Tab') {
          this.panels.trap(e);
          return;
        }
        if (e.code === 'Escape' || (e.code === 'KeyP' && this.panels.open === 'paused')) {
          this.panels.dismiss();
          e.preventDefault();
          return;
        }
        if ((e.code === 'Enter' || e.code === 'Space') && !e.target.closest('button,a')) {
          e.preventDefault();
          this.panels.enter();
        }
        if (['courses', 'locker'].includes(this.panels.open) && (e.code === 'ArrowUp' || e.code === 'ArrowDown')) {
          this.panels.switchCourseTab(e.code === 'ArrowUp' ? -1 : 1);
          e.preventDefault();
          return;
        }
        if (this.panels.open === 'courses' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
          this.panels.moveCourse(e.code === 'ArrowLeft' ? -1 : 1);
          $('panel').focus();
          e.preventDefault();
        }
        return;
      }
      if (e.code === 'KeyM') this.mute();
      if (e.code === 'KeyF' && !$('fullscreen').hidden) this.fullscreen();
      if (this.state === 'menu') {
        if ((e.code === 'Enter' || e.code === 'Space') && !e.target.closest('button,a')) {
          e.preventDefault();
          this.downhill();
        }
        return;
      }
      if (this.state !== 'race') return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(e.code))
        e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      if (this.race.aiming && this.control.isKey(e.code)) {
        e.preventDefault();
        this.control.start(e.code);
        return;
      }
      if ((this.adventure || this.descent) && ['KeyQ', 'KeyE', 'KeyW', 'KeyS', 'ArrowUp', 'ArrowDown'].includes(e.code))
        return;
      if (this.adventure && e.code === 'KeyC') {
        if (!this.race.aiming) aimAt(this.race);
        return;
      }
      if (this.adventure && e.code === 'Tab') {
        e.preventDefault();
        this.quest.chart();
        return;
      }
      if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) this.race.inputJump();
      else if (['ShiftLeft', 'ShiftRight', 'KeyX', 'ArrowDown'].includes(e.code)) this.race.inputBoost();
      else if (['Escape', 'KeyP'].includes(e.code)) this.pause();
      else if (e.code === 'KeyR') {
        if (this.adventure) this.adventureStart(this.album.theme, true);
        else this.start();
      }
    };
    window.addEventListener('keydown', (e) => {
      this.audio.unlock();
      key(e);
    });
    window.addEventListener('keyup', (e) => {
      this.control.end(e.code);
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.clearKeys();
      this.pause();
    });
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.clearKeys();
        this.pause();
      } else this.last = performance.now();
      this.audio.setLevels();
    });
    window.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener(
      'pointerdown',
      (e) => {
        this.audio.unlock();
        if (!this.touch && e.pointerType === 'touch') {
          this.touch = true;
          game.classList.add('touch');
          this.hud.lastHint = null;
        }
      },
      { capture: true },
    );
    $('play').onclick = () => this.downhill();
    $('villages').onclick = () => this.quest.choose();
    $('routebook').onclick = () => this.runUI.choose();
    $('radar').onclick = () => this.quest.chart();
    $('choose').onclick = () => this.panels.showCourses();
    $('how').onclick = () => this.panels.help();
    $('locker').onclick = () => this.panels.locker();
    $('audio').onclick = () => {
      this.mute();
      this.audio.click();
    };
    $('pause').onclick = () => this.pause();
    $('settings').onclick = () => this.panels.setup();
    $('fullscreen').hidden = !(document.fullscreenEnabled || document.webkitFullscreenEnabled);
    $('fullscreen').onclick = () => this.fullscreen();
    const change = () => {
      const full = !!(document.fullscreenElement || document.webkitFullscreenElement);
      $('fullscreen').innerHTML = icon(full ? 'shrink' : 'expand');
      $('fullscreen').setAttribute('aria-label', full ? '전체 화면 종료' : '전체 화면');
      this.resize();
    };
    document.addEventListener('fullscreenchange', change);
    document.addEventListener('webkitfullscreenchange', change);
    const down = (id) => {
      if (this.state !== 'race') return;
      this.keys.add(id);
      if (id === 'jump') this.race.inputJump();
      if (id === 'turbo') this.race.inputBoost();
    };
    for (const id of ['jump', 'turbo']) {
      const btn = $(id);
      btn.addEventListener('pointerdown', (e) => {
        if (this.state !== 'race') return;
        e.preventDefault();
        btn.setPointerCapture(e.pointerId);
        btn.classList.add('held');
        this.pointerKeys.set(e.pointerId, id);
        down(id);
      });
      btn.addEventListener('click', (e) => {
        if (e.detail === 0) {
          down(id);
          this.keys.delete(id);
        }
      });
    }
    game.addEventListener('pointerdown', (e) => {
      if (this.state !== 'race' || e.target.closest('button,#joystick') || this.drag) return;
      if (this.race.aiming) {
        if (this.control.pull || e.button !== 0) return;
        e.preventDefault();
        game.setPointerCapture(e.pointerId);
        this.control.start(e.pointerId, e.clientX, e.clientY);
        return;
      }
      if (e.button !== 0 && e.button !== 2) return;
      e.preventDefault();
      if (e.button === 2) {
        this.race.inputBoost();
        return;
      }
      game.setPointerCapture(e.pointerId);
      this.drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        start: e.clientX,
        startY: e.clientY,
        t: performance.now(),
        went: false,
      };
    });
    game.addEventListener('pointermove', (e) => {
      this.control.drag(e);
      const p = this.drag;
      if (!p || p.id !== e.pointerId) return;
      if (this.adventure) {
        if (!p.went && Math.hypot(e.clientX - p.start, e.clientY - p.start) < 5) return;
        p.went = true;
        this.race.lens.turn(
          ((p.x - e.clientX) * 3.38) / Math.min(860, innerWidth),
          ((p.y - e.clientY) * 1.43) / innerHeight,
        );
        p.x = e.clientX;
        p.y = e.clientY;
        return;
      }
      p.x = e.clientX;
      p.y = e.clientY;
      if (p.startY - p.y > 50 && !p.went) {
        p.went = true;
        this.race.inputJump();
      }
    });
    // Mobile browsers only dispatch a click on the primary touch. Keep
    // the stick down with one thumb and tap the map with the other.
    const secondary = new Map();
    game.addEventListener('pointerdown', (e) => {
      if (this.state !== 'race' || e.pointerType !== 'touch' || e.isPrimary) return;
      const b = e.target.closest('#flock button,#radar,#pause');
      if (b && !b.disabled) secondary.set(e.pointerId, b);
    });
    const up = (e) => {
      const button = secondary.get(e.pointerId);
      if (button) {
        secondary.delete(e.pointerId);
        if (
          e.type === 'pointerup' &&
          this.state === 'race' &&
          button.contains(document.elementFromPoint(e.clientX, e.clientY))
        )
          button.click();
        return;
      }
      if (this.control.pull?.id === e.pointerId) {
        if (e.type === 'pointerup') this.control.drag(e);
        this.control.end(e.pointerId, e.type === 'pointerup');
        return;
      }
      const id = this.pointerKeys.get(e.pointerId);
      if (id) {
        this.pointerKeys.delete(e.pointerId);
        if (![...this.pointerKeys.values()].includes(id)) {
          this.keys.delete(id);
          $(id).classList.remove('held');
        }
      }
      const d = this.drag;
      if (d && d.id === e.pointerId) {
        if (
          e.type === 'pointerup' &&
          Math.abs(d.start - d.x) < 14 &&
          Math.abs(d.y - d.startY) < 14 &&
          performance.now() - d.t < 240 &&
          !d.went &&
          this.state === 'race'
        )
          this.race.inputJump();
        this.drag = null;
      }
    };
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) window.addEventListener(event, up);
  }
  async fullscreen() {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement)
        await (document.exitFullscreen?.() || document.webkitExitFullscreen?.());
      else await (game.requestFullscreen?.() || game.webkitRequestFullscreen?.());
    } catch {
      this.toast('이 브라우저에서는 전체 화면을 지원하지 않습니다');
    }
  }
  gamepad() {
    if (!navigator.getGamepads) return;
    let pad;
    try {
      pad = Array.from(navigator.getGamepads()).find(Boolean);
    } catch {
      return;
    }
    if (!pad) {
      this.control.end('pad', false);
      this.gamepadAxis = this.gamepadDepth = this.gamepadCamera = 0;
      return;
    }
    const pressed = pad.buttons.map((b) => b.pressed);
    const trigger = (i) => pressed[i] && !this.gamepadButtons[i];
    this.gamepadAxis = pressed[14] ? -1 : pressed[15] ? 1 : Math.abs(pad.axes[0]) > 0.16 ? pad.axes[0] : 0;
    this.gamepadDepth = pressed[12] ? -1 : pressed[13] ? 1 : Math.abs(pad.axes[1]) > 0.16 ? pad.axes[1] : 0;
    this.gamepadCamera = Math.abs(pad.axes[2]) > 0.18 ? pad.axes[2] : 0;
    if (this.panels.open) {
      if (trigger(1)) this.panels.dismiss();
      else if (trigger(3) && this.panels.open === 'courses') $('cup-start')?.click();
      else if (trigger(0) || trigger(9)) this.panels.enter();
      else if (this.panels.open === 'courses' && (trigger(14) || trigger(15)))
        this.panels.moveCourse(trigger(14) ? -1 : 1);
      else if (['courses', 'locker'].includes(this.panels.open) && [12, 13, 4, 5].some(trigger))
        this.panels.switchCourseTab(trigger(12) || trigger(4) ? -1 : 1);
    } else if (this.state === 'menu') {
      if (trigger(0) || trigger(9)) this.downhill();
      if (trigger(2)) this.panels.showCourses();
    } else if (this.state === 'replay') {
      const video = this.playback;
      if (trigger(1)) video.close();
      else if (trigger(0) || trigger(9)) video.toggle();
      else if (trigger(2)) video.camera();
      else if (trigger(3)) video.changeRate();
      else if (trigger(14) || trigger(15)) video.skip(trigger(14) ? -3 : 3);
    } else if (this.state === 'race') {
      if (this.race.aiming) {
        if (trigger(0)) this.control.start('pad');
        if (!pressed[0]) this.control.end('pad');
      } else if (trigger(0)) this.race.inputJump();
      if (trigger(7) || trigger(2)) this.race.inputBoost();
      if (this.adventure && trigger(3)) aimAt(this.race);
      if (trigger(9)) this.pause();
    }
    this.gamepadButtons = pressed;
  }
  frame(dt, axis = this.axis()) {
    const r = this.race;
    this.control.update();
    if (r.descent) r.update(dt, axis, this.forward());
    else if (r.village) this.walk(dt);
    else r.update(dt, axis);
    const events = r.popEvents();
    if (r.descent) {
      r.seconds += dt;
      r.lens.motion = this.settings.motion;
      r.lens.tick(r, dt, events);
    } else if (r.village) {
      follow(r, dt, events);
      r.lens.motion = this.settings.motion;
      r.lens.tick(r, dt);
      this.quest.remember(r, events);
    }
    this.audio.update(dt, r, events);
    this.view.update(dt, events);
    this.view.draw();
    this.hud.update(r, dt, events);
    if (r.finishTime > (this.adventure ? 2.35 : 1.68) && this.state === 'race') this.finish();
  }
  step(now) {
    requestAnimationFrame(this.step);
    const ms = Math.max(0, now - this.last);
    this.last = now;
    if (document.hidden) return;
    if (__TEST__ && window.freezeGame) return;
    this.gamepad();
    if (this.state === 'replay') {
      this.playback.update(clamp(ms / 1000, 0, 0.12), ms);
      return;
    }
    if (this.state === 'menu' && !this.panels.open) {
      this.cadence.sample(ms);
      this.snow.draw(this.settings.motion ? now / 1000 : 0, this.settings.motion);
    }
    if (this.state === 'race') this.runFrame(ms);
  }
  runFrame(ms) {
    // During aim, world time is frozen. Collect enough frames for adaptive
    // quality to settle, then leave the last scene on the compositor. Only
    // the transparent overlay (moving snow and hint) needs another paint.
    const r = this.race;
    if (r.aiming && !this.control.pull && !r.sling.power && !r.sling.direction) {
      if (++this.idleFrames > 54) {
        this.idleHUD += ms;
        if (this.settings.motion && this.idleHUD >= 32) {
          this.hud.launch(r, Math.min(this.idleHUD / 1000, 0.12));
          this.idleHUD = 0;
        }
        return;
      }
    } else this.idleFrames = this.idleHUD = 0;
    this.view.adaptive(ms);
    if (this.mode === 'high' && this.automatic && this.view.budget.unplayable) {
      // When even minimum 3D detail is slow, remember the lighter renderer
      // for retries. Only interrupt a moving rider if the GPU is stalling
      // continuously. During the countdown, keep all the remaining time.
      this.has3d = false;
      const early = this.race.aiming || this.race.time < -0.9;
      if (!this.race.done && (early || this.view.budget.crawl >= 6)) {
        this.fallback(early);
        return;
      }
    }
    this.frame(clamp(ms / 1000, 0, 0.12));
  }
}
const engine = new Game();
if (__TEST__) window.engine = engine;

// Opening /snow-rush/ directly also installs the hub's shared offline cache.
if (__SITE__ && window.isSecureContext && 'serviceWorker' in navigator) {
  window.addEventListener(
    'load',
    () => {
      const register = () => navigator.serviceWorker.register('../sw.js').catch(() => {});
      if ('requestIdleCallback' in window) window.requestIdleCallback(register, { timeout: 3000 });
      else setTimeout(register, 500);
    },
    { once: true },
  );
}
