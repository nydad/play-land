import { FlightWorld } from './world.js';
import { Flight } from './physics.js';
import { Chase } from './lens.js';
import { regions } from './regions.js';
import { HUD } from './hud.js';
import { FlightSound } from './sound.js';
import { Controls } from './controls.js';
import { icon, icons } from './icons.js';
import { RidgeView } from './webgl.js';
import { WingLite } from './light.js';
import { setView, views, nextView, viewOf, viewLabel } from './views.js';
import { Track, profile, storeProfile } from './record.js';
import { Panels } from './panels.js';
import { rng, clamp } from '../math.js';
import { MenuCadence, handheld } from '../quality.js';

const $ = (id) => document.getElementById(id);
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

class Game {
  constructor() {
    icons(document);
    this.host = $('game');
    this.state = 'menu';
    this.cadence = new MenuCadence();
    this.serial = 0;
    this.last = 0;
    this.preferLite = false;
    this.el = $('viewport');
    this.profile = profile(!matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.opt = this.profile.opt;
    this.title = $('title');
    this.sound = new FlightSound();
    this.hud = new HUD(this.opt);
    this.panels = new Panels(this.profile, (name, n) => this.action(name, n));
    this.controls = new Controls(
      this.opt,
      () => this.state === 'flying',
      (name, n) => this.action(name, n),
    );
    for (const id of [
      'sound',
      'full',
      'settings',
      'prev',
      'next',
      'play',
      'kits',
      'choose',
      'records',
      'tips',
      'pause',
      'camera',
      'cancel',
    ]) {
      $(id).addEventListener('click', (e) => {
        // Don't let a prior mouse click turn the next roll into an extra
        // camera change. A keyboard user can still Tab to the camera.
        if (e.detail > 0) e.currentTarget.blur();
        this.action(id);
      });
    }
    window.addEventListener('resize', () => this.resize());
    window.visualViewport?.addEventListener('resize', () => this.resize());
    window.addEventListener('blur', () => this.blur(false));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.blur(true);
    });
    window.addEventListener('pagehide', () => this.blur(true));
    window.addEventListener('pageshow', () => this.resize());
    document.addEventListener('fullscreenchange', () => this.fullIcon());
    this.host.classList.toggle('touch', handheld());
    this.snow();
    this.fullIcon();
    this.updateMenu(false);
    this.resize();
    this.tick = this.tick.bind(this);
    this.id = requestAnimationFrame(this.tick);
  }
  snow() {
    const r = rng(317);
    for (let i = 0; i < 25; i++) {
      const a = document.createElement('i'),
        p = a.style;
      const x = r() * 0.84 - 0.24,
        y = r() * 1.35 - 0.18;
      const dx = (x - 0.62) * 0.44,
        dy = (y - 0.46) * 0.44;
      p.setProperty('--sx', x * 100 + 'vw');
      p.setProperty('--sy', y * 100 + 'vh');
      p.setProperty('--ex', (x + dx) * 100 + 'vw');
      p.setProperty('--ey', (y + dy) * 100 + 'vh');
      p.setProperty('--rot', Math.atan2(dy, dx * 1.5) + 'rad');
      p.setProperty('--alpha', (0.1 + r() * 0.58).toFixed(2));
      p.cssText +=
        ';width:' +
        Math.round(4 + r() ** 2 * 34) +
        'px;height:' +
        (1 + 2 * r()) +
        'px;animation-duration:' +
        (0.88 + r() * 2) +
        's;animation-delay:-' +
        r() * 5 +
        's';
      $('motes').append(a);
    }
  }
  fullIcon() {
    $('full').hidden = !document.fullscreenEnabled;
    $('full').innerHTML = icon(document.fullscreenElement ? 'collapse' : 'expand');
    $('full').setAttribute('aria-label', document.fullscreenElement ? '전체 화면 종료' : '전체 화면');
  }
  toast(message, duration = 1600) {
    const t = $('toast');
    t.textContent = message;
    t.classList.add('on');
    clearTimeout(this.toastId);
    this.toastId = setTimeout(() => t.classList.remove('on'), duration);
  }
  updateMenu(save = true) {
    const { opt, course } = this.profile;
    if (save) storeProfile(this.profile);
    this.host.classList.toggle('reduced', !opt.motion);
    this.sound.toggle(opt.sound, opt.music, opt.effects);
    this.hud.config();
    $('sound').innerHTML = icon(opt.sound ? 'sound' : 'muted');
    $('sound').setAttribute('aria-label', opt.sound ? '음소거' : '소리 켜기');
    $('course-name').textContent = regions[course].title;
    $('course-no').textContent = regions[course].number + ' / 08';
  }
  show(state) {
    this.state = state;
    this.host.dataset.state = state;
    const loading = state === 'loading';
    const inTitle = state === 'menu' || loading || state === 'fault';
    this.title.hidden = !inTitle || (loading && this.j?.started);
    this.host.classList.toggle('switching', !!(loading && this.j?.started));
    this.title.inert = loading || !!this.panels.current;
    $('preflight').hidden = !loading;
    $('hud').hidden = inTitle || state === 'finished';
    $('hud').inert = state !== 'flying';
    if (state !== 'flying') {
      this.controls.reset();
      clearTimeout(this.toastId);
      $('toast').classList.remove('on');
    }
  }
  blur(background) {
    this.controls.reset();
    if (this.state === 'flying' && !this.j.done) this.pause();
    else if (background && (this.state === 'loading' || this.state === 'paused')) this.sound.pause();
    else if (background) this.sound.stop();
    this.last = 0;
  }
  resize() {
    this.w = this.host.clientWidth || innerWidth;
    this.h = this.host.clientHeight || innerHeight;
    if (this.view) {
      this.view.resize();
      this.view.budget.reset();
      if (this.state === 'paused' || this.state === 'finished') this.render(0, false);
    }
    this.last = 0;
  }
  action(id, n) {
    const menu = this.state === 'menu',
      fly = this.state === 'flying',
      pause = this.state === 'paused';
    const p = this.panels;
    if (this.state === 'loading') {
      if (id === 'cancel' || id === 'back') this.home();
      return;
    }
    if (id === 'back' || id === 'close' || id === 'ok') {
      if (p.view === 'pause') this.resume();
      else if (p.view === 'finish' || p.view === 'fault') this.home();
      else if (p.view) p.pop();
      else if (fly) this.pause();
      return;
    }
    if (id === 'enter') {
      if (menu && !p.view) id = 'play';
      else if (p.view === 'pause') id = 'resume';
      else if (p.view === 'finish') id = 'retry';
      else if (p.view === 'records' || p.view === 'choose') id = 'launch';
      else return;
    }
    switch (id) {
      case 'next':
      case 'prev':
        if (!menu || p.current) return;
        this.profile.course = (this.profile.course + (id === 'next' ? 1 : regions.length - 1)) % regions.length;
        this.updateMenu();
        break;
      case 'course': {
        this.profile.course = n;
        this.updateMenu();
        if (p.view === 'records') {
          p.update();
          p.panel.querySelector('[data-track="' + n + '"]')?.focus({ preventScroll: true });
        } else p.pop();
        break;
      }
      case 'kit':
        this.profile.kit = n;
        this.updateMenu();
        p.panel
          .querySelectorAll('[data-kit]')
          .forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.kit === n)));
        break;
      case 'records':
      case 'choose':
      case 'settings':
      case 'tips':
      case 'kits':
        p.open(id);
        break;
      case 'toggle': {
        if (typeof this.opt[n] !== 'boolean') break;
        this.opt[n] = !this.opt[n];
        if ((n === 'music' || n === 'effects') && this.opt[n]) this.opt.sound = true;
        if (n === 'assist' && this.j) this.j.assist = this.opt.assist;
        for (const b of p.panel.querySelectorAll('[data-switch]'))
          b.setAttribute('aria-checked', String(this.opt[b.dataset.switch]));
        this.updateMenu();
        break;
      }
      case 'response':
        if (['fine', 'normal', 'quick'].includes(n)) {
          this.opt.response = n;
          if (this.j) this.j.response = n;
          this.updateMenu();
          p.panel
            .querySelectorAll('[data-response]')
            .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.response === n)));
        }
        break;
      case 'quality':
        if (['auto', 'low', 'high'].includes(n)) {
          this.opt.quality = n;
          this.preferLite = false;
          this.updateMenu();
          p.panel
            .querySelectorAll('[data-opt]')
            .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.opt === n)));
        }
        break;
      case 'sound':
      case 'mute':
        this.opt.sound = !this.opt.sound;
        this.updateMenu();
        if (fly) this.toast(this.opt.sound ? '소리 켜짐' : '음소거');
        break;
      case 'full':
        (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(
          () => this.toast('전체 화면을 사용할 수 없습니다'),
        );
        break;
      case 'view':
        if (!views.includes(n)) return;
        setView(this.opt, n);
        this.updateMenu();
        p.panel
          .querySelectorAll('[data-view]')
          .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === n)));
        break;
      case 'camera':
      case 'first':
      case 'quarter':
      case 'chase': {
        if (!fly || this.j.done) return;
        const v = id === 'camera' ? nextView(viewOf(this.opt)) : id;
        setView(this.opt, v);
        storeProfile(this.profile);
        this.toast(viewLabel(v), 760);
        break;
      }
      case 'boost':
        if (fly) this.j.boost();
        break;
      case 'left':
      case 'right':
      case 'roll':
        if (fly)
          this.j.roll(
            id === 'left' ? -1 : id === 'right' ? 1 : this.controls.touch.x || this.controls.x || this.j.me.bank || 1,
          );
        break;
      case 'pause':
        if (fly) this.pause();
        break;
      case 'continue':
      case 'resume':
        if (pause && p.view === 'pause') this.resume();
        break;
      case 'retry':
        if (this.j && (!p.view || p.view === 'pause' || p.view === 'finish')) this.play();
        break;
      case 'home':
        this.home();
        break;
      case 'advance':
        this.profile.course = (this.profile.course + 1) % regions.length;
        this.updateMenu();
        this.play();
        break;
      case 'play':
      case 'launch':
        this.play();
        break;
    }
  }
  home() {
    this.serial++;
    this.panels.close();
    this.sound.stop();
    this.drop();
    this.j = this.track = this.lens = this.f = null;
    this.host.classList.remove('ended');
    this.show('menu');
    this.updateMenu();
    this.last = 0;
  }
  drop() {
    const v = this.view;
    this.view = null;
    v?.dispose();
    this.el.replaceChildren();
    delete this.host.dataset.graphics;
  }
  async play() {
    this.panels.close();
    document.activeElement?.blur();
    this.controls.reset();
    const { course, kit } = this.profile;
    this.sound.unlock();
    const reusable =
      this.view && this.view.world.theme === course && this.view.kit === kit && this.quality === this.opt.quality;
    const world = reusable ? this.view.world : new FlightWorld(course);
    this.j = new Flight(world, this.opt);
    this.lens = new Chase();
    this.track = new Track(world, this.profile.best[course]);
    this.hud.reset(this.j, kit);
    this.summary = null;
    if (!reusable) {
      this.sound.prepare(course).catch(() => {});
      await this.build();
      return;
    }
    this.launch();
  }
  launch() {
    this.j.start();
    this.view.budget.reset();
    this.last = 0;
    this.show('flying');
    // Initialize the live HUD before the first animation callback. The
    // previous run's score and speed must never flash on a quick restart.
    const f = (this.f = this.lens.advance(this.j, 0, this.w, this.h, this.opt, []));
    this.hud.draw(f, this.j, this.track, [], this.w, this.h, this.view.gloves);
    this.sound.start();
    if (document.hidden) this.pause();
  }
  async build(force = '', resume = false) {
    const index = ++this.serial;
    const ready = () => index === this.serial;
    const set = (v) => {
      if (ready()) $('bar').style.transform = 'scaleX(' + v + ')';
    };
    const opt = { ...this.opt };
    // Keep the last flight frame during a quality change. A successful
    // replacement fades in without reloading the menu or moving the pilot.
    const curtain = this.freezeView(resume);
    this.drop();
    if (curtain) this.el.appendChild(curtain);
    this.quality = opt.quality;
    this.show('loading');
    set(0.08);
    const choices =
      force === 'sync'
        ? ['sync']
        : force === 'soft' || opt.quality === 'low' || (this.preferLite && opt.quality === 'auto')
          ? ['soft']
          : ['webgl', 'soft'];
    let trouble;
    for (const mode of choices) {
      if (!ready()) return;
      const canvas = document.createElement('canvas');
      canvas.id = 'scene';
      this.el.replaceChildren(canvas, ...(curtain ? [curtain] : []));
      let view;
      try {
        const Renderer = mode === 'webgl' ? RidgeView : WingLite;
        view = await Renderer.create(
          canvas,
          this.j.world,
          this.profile.kit,
          opt,
          set,
          (current) => this.lost(current),
          mode !== 'sync',
        );
        if (!ready()) {
          view.dispose();
          return;
        }
        this.view = view;
        this.level = -1;
        this.host.dataset.graphics = view.gl ? 'webgl' : view.worker ? 'worker' : 'software';
        this.view.budget.menuCapped = this.cadence.capped;
        this.render(0, false);
        await view.settled?.();
        if (!ready()) return;
        set(1);
        await nextFrame();
        if (!ready()) return;
        curtain?.remove();
        if (resume) {
          this.show('flying');
          this.last = 0;
          if (document.hidden) this.pause();
          else if (this.sound.mode === 'paused') this.sound.resume();
          else if (!this.j.done) this.sound.start();
        } else this.launch();
        return;
      } catch (e) {
        trouble = e;
        if (view) {
          if (this.view === view) this.view = null;
          view.dispose();
        }
        if (!ready()) return;
        if (__TEST__ && mode !== 'webgl') console.warn(e);
      }
    }
    if (!ready()) return;
    if (__TEST__) console.error(trouble);
    this.drop();
    this.sound.stop();
    this.show('fault');
    this.panels.open('fault');
  }
  freezeView(resume) {
    const v = this.view;
    if (!resume || !v || !this.f) return null;
    try {
      if (v.gl) {
        if (v.gl.getContext().isContextLost()) return null;
        v.draw(this.f);
      }
      const capture = document.createElement('canvas');
      capture.width = v.w;
      capture.height = v.h;
      capture.getContext('2d', { alpha: false }).drawImage(v.canvas, 0, 0, v.w, v.h);
      return capture;
    } catch {
      return null;
    }
  }
  lost(view) {
    if (this.view !== view) return;
    if (this.state === 'finished') {
      this.drop();
      return;
    }
    if (this.state === 'paused') {
      this.drop();
      return;
    }
    this.sound.pause();
    if (view.gl && this.quality === 'auto') this.preferLite = true;
    if (view.gl || view.worker) this.build(view.gl ? 'soft' : 'sync', this.j.started);
    else {
      this.drop();
      this.sound.stop();
      this.show('fault');
      this.panels.open('fault');
    }
  }
  pause() {
    if (this.state !== 'flying' || this.j.done) return;
    this.show('paused');
    this.sound.pause();
    this.panels.open('pause', this.j);
  }
  resume() {
    if (this.state !== 'paused') return;
    this.panels.close();
    document.activeElement?.blur();
    this.last = 0;
    if (!this.view || this.quality !== this.opt.quality) {
      this.build('', true);
      return;
    }
    this.view.budget.reset();
    this.show('flying');
    this.sound.resume();
  }
  render(dt, running = true) {
    const v = this.view,
      j = this.j;
    if (!v || !j) return;
    const events = running ? j.popEvents() : [];
    const f = (this.f = this.lens.advance(j, dt, this.w, this.h, this.opt, events));
    f.ghost = this.opt.line ? this.track.ghost(j) : null;
    v.draw(f);
    if (!running) return;
    this.hud.draw(f, j, this.track, events, this.w, this.h, v.gloves);
    this.sound.frame(f, j, events);
    if (j.done && !this.summary) this.summary = this.track.finish(this.profile, j);
    if (j.finishTime >= 1.52) {
      this.show('finished');
      this.sound.pause();
      this.panels.open('finish', j, this.summary);
    }
  }
  tick(time) {
    this.id = requestAnimationFrame(this.tick);
    const ms = this.last ? time - this.last : 0;
    this.last = time;
    if (this.state === 'menu') {
      this.cadence.sample(ms);
      return;
    }
    if (document.hidden) return;
    if (this.state === 'paused' && this.panels.view === 'pause') this.controls.gamepad(true);
    if (this.state !== 'flying') return;
    if (__TEST__ && this.freeze) return;
    const controls = this.controls.sample();
    if (this.state !== 'flying') return;
    const dt = clamp(ms * 0.001, 0, 0.11);
    const j = this.j;
    if (!j.done) {
      j.update(dt, controls.x, controls.y);
      this.track.sample(j);
    } else j.update(dt);
    try {
      this.render(dt);
      if (this.state === 'flying') {
        const fallback = this.view.adaptive(ms);
        const level = this.view.budget.level;
        if (level !== this.level) this.host.classList.toggle('economy', level >= 2);
        this.level = level;
        if (fallback) this.lost(this.view);
      }
    } catch (error) {
      if (__TEST__) console.error(error);
      this.lost(this.view);
    }
  }
}

const game = new Game();
if (__TEST__) window.engine = game;
if (__SITE__ && isSecureContext && 'serviceWorker' in navigator) {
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
