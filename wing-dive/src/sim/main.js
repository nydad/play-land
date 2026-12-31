import { LINES, Section } from './section.js';
import {
  lineNames,
  openLines,
  openLineReport,
  openLinePause,
  prepareBrief,
  recordLine,
  checkMarks,
} from './line-ui.js';
import { loadGhost, recordGhost } from './ghost.js';
import { Recovery } from './recovery.js';
import { observeLine, storeMarks } from './challenges.js';
import { Flight } from './flight.js';
import { STEP } from './aero.js';
import { ViewCheck, WARMUP_MS, SAMPLE_MS } from './check.js';
import { Stage } from './stage.js';
import { Input } from './input.js';
import { Panel } from './panels.js';
import { icons, icon } from './icons.js';
import { SITES } from './world.js';
import { Soundscape } from './audio.js';
import { BIOMES, source } from './biomes.js';
import { $, comma, duration, Instruments } from './instruments.js';
import { Trace, loadPreferences, storePreferences, logFlight, siteLog } from './session.js';
import { clamp } from '../math.js';

const root = $('game');
const active = ['ready', 'flying', 'replay', 'benchmark'];
const buttons = ['choose', 'kits', 'help', 'settings', 'journal'];
const phases = ['ready', 'exit', 'flight', 'opening', 'canopy', 'landed', 'crashed'];
const rates = [1, 0.5, 0.25, 2];
const noop = () => {};
// Share a particular approach without starting a timed dive before a tap.
const links = ['bellua', 'copper', 'solvik', 'city', 'luma', 'coral', 'akane', 'nordal'];

class Simulator {
  constructor() {
    this.opt = loadPreferences();
    this.sound = new Soundscape();
    this.sound.configure(this.opt);
    this.trace = new Trace();
    this.ghosts = new Map();
    this.recovery = new Recovery();
    this.panel = new Panel(this.opt);
    this.hud = new Instruments();
    this.stage = new Stage((e) => this.offline(e));
    this.input = new Input(
      root,
      this.opt,
      () => (this.panel.kind ? 'modal' : this.mode),
      (action) => this.action(action),
    );
    this.view = { guide: this.opt.guide, first: this.opt.first, motion: this.opt.motion, look: this.input.look };
    this.stateId = 0;
    this.time = 0;
    this.previous = 0;
    this.paused = null;
    this.frame = this.frame.bind(this);
    this.progress = this.progress.bind(this);
    this.listen();
    const query = new URLSearchParams(location.search);
    const line = LINES.find((l) => l.id === query.get('line'));
    const linked = line ? -1 : links.indexOf(query.get('arch'));
    if (linked >= 0) this.opt.site = linked;
    this.title();
    if (line) this.prepare(false, true, false, line);
    else if (linked >= 0) {
      this.approachSite = linked;
      this.prepare(false, true);
    }
  }
  listen() {
    icons(root);
    $('expand').hidden = !document.fullscreenEnabled && !document.webkitFullscreenEnabled;
    root.addEventListener('click', (e) => {
      const target = e.target.closest('button');
      if (!target) {
        if (e.target === $('panel')) this.action('escape');
        return;
      }
      if (target.disabled || target.closest('[hidden]')) return;
      const d = target.dataset;
      if (d.line) {
        const line = LINES.find((l) => l.id === d.line);
        if (line) this.prepare(false, false, false, line);
        return;
      }
      if (d.site !== undefined) {
        this.opt.site = Number(d.site);
        this.showOptions();
        this.closePanel();
        return;
      }
      if (d.kit !== undefined) {
        this.opt.kit = Number(d.kit);
        this.showOptions();
        this.panel.open('kits', this);
        return;
      }
      if (d.view !== undefined) {
        this.camera(d.view === 'first');
        return;
      }
      if (d.key) {
        if (d.key === 'track') this.chase(!this.chasing);
        else {
          this.opt[d.key] = !this.opt[d.key];
          this.showOptions();
        }
        this.sound.unlock();
        this.panel.open('settings', this);
        return;
      }
      if (d.gain !== undefined) {
        this.opt.sensitivity = Number(d.gain);
        this.showOptions();
        this.panel.open('settings', this);
        return;
      }
      this.action(d.action || target.id);
    });
    const seek = $('seek');
    seek.addEventListener('input', () => {
      this.cursor = clamp(Number(seek.value), this.trace.times[0], this.trace.duration);
      this.stage.reset();
      this.hud.stamp = 0;
      this.paintReplay(0);
    });
    seek.addEventListener('pointerdown', () => {
      this.seeking = true;
      this.sound.setActive(false);
    });
    const endSeek = () => {
      if (this.seeking) {
        this.seeking = false;
        this.sound.setActive(this.playing && this.mode === 'replay');
      }
    };
    addEventListener('pointerup', endSeek);
    addEventListener('pointercancel', endSeek);
    addEventListener('resize', () => {
      if (this.mode === 'benchmark' && (innerWidth !== this.stage.w || innerHeight !== this.stage.h))
        this.cancelTest();
      this.stage.resize();
      this.previous = 0;
      this.dirty = true;
    });
    const suspend = () => {
      if (this.mode === 'benchmark') this.cancelTest();
      if (this.mode === 'flying') this.pause();
      if (this.mode === 'replay') this.transport(false);
      this.input.reset();
      this.previous = 0;
    };
    addEventListener('blur', suspend);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) suspend();
      this.previous = 0;
    });
    addEventListener('pagehide', suspend);
    addEventListener('fullscreenchange', () => {
      $('expand').innerHTML = icon(document.fullscreenElement ? 'collapse' : 'expand');
    });
    addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || !this.panel.kind) return;
      const list = this.panel.el.querySelectorAll('button:not(:disabled)');
      if (!list.length) return;
      const a = list[0],
        b = list[list.length - 1];
      if (!this.panel.el.contains(document.activeElement)) {
        e.preventDefault();
        a.focus();
      } else if (e.shiftKey && document.activeElement === a) {
        e.preventDefault();
        b.focus();
      } else if (!e.shiftKey && document.activeElement === b) {
        e.preventDefault();
        a.focus();
      }
    });
  }
  chase(on) {
    this.chasing = !!on && !!this.personalTrack;
    this.stage.setTrack(this.chasing ? this.personalTrack.course : null);
    this.hud.showTrack(this.personalTrack, this.chasing);
    this.showOptions();
  }
  showOptions() {
    this.dirty = true;
    const o = this.opt;
    this.sound.configure(this.run ? { ...o, site: this.run.line.site } : o);
    this.view.guide = !this.run && (o.guide || this.chasing);
    this.view.first = o.first;
    this.view.motion = o.motion;
    storePreferences(o);
    this.hud.sync(o);
    const s = SITES[o.site];
    $('origin').textContent = s.origin;
    $('summit').textContent = s.name;
    $('altitude').textContent = comma(s.altitude);
    $('thumbnail').style.backgroundImage = 'url("' + source(BIOMES[o.site].preview) + '")';
    for (const el of root.querySelectorAll('[data-view]:not(#hud)')) {
      el.setAttribute('aria-pressed', String(el.dataset.view === (o.first ? 'first' : 'quarter')));
    }
    $('sound').innerHTML = icon(o.sound ? 'sound' : 'muted');
    $('sound').setAttribute('aria-pressed', String(o.sound));
    if (this.flight) {
      this.flight.assist = o.assist;
      this.flight.autoDeploy = !this.run && o.autoDeploy;
    }
  }
  setMode(mode) {
    this.pace(false);
    this.mode = mode;
    root.dataset.state = mode;
    $('title').hidden = mode !== 'title' && mode !== 'loading' && mode !== 'fault';
    $('title').inert = mode === 'loading' || mode === 'fault';
    $('loading').hidden = mode !== 'loading';
    $('hud').hidden = !active.includes(mode);
    this.previous = 0;
    this.dirty = true;
    this.input.reset();
    this.sound.setActive(mode === 'flying' || mode === 'replay' || mode === 'benchmark');
    if (active.includes(mode) && !this.frameId) this.frameId = requestAnimationFrame(this.frame);
  }
  title() {
    this.run = this.hud.run = null;
    delete root.dataset.line;
    this.approachSite = null;
    this.chasing = false;
    this.savedTrack = this.personalTrack = null;
    this.hud.showTrack(null, false);
    this.stateId++;
    if (this.mode === 'loading' || this.mode === 'fault') this.stage.dispose();
    this.panel.close();
    this.setMode('title');
    this.flight = null;
    this.recovery.reset();
    this.replayFrame = null;
    this.check = null;
    this.paused = null;
    this.record = null;
    this.trace.reset();
    this.showOptions();
  }
  async prepare(benchmark = false, fromLink = false, diveIn = false, line = null) {
    if (this.mode === 'loading') return;
    if (!fromLink) this.sound.unlock();
    this.panel.close();
    this.setMode('loading');
    const id = ++this.stateId;
    this.run = this.hud.run = line ? new Section(line) : null;
    if (line) root.dataset.line = line.id;
    else delete root.dataset.line;
    const o = line ? { ...this.opt, site: line.site, slot: line.id === 'mesa', autoDeploy: false } : this.opt;
    $('launch-actions').classList.toggle('approach', this.approachSite === o.site && !benchmark);
    this.sound.configure(o);
    this.progress(3, '장비 준비 중');
    $('place').textContent = line ? lineNames[line.id].title : SITES[o.site].name;
    try {
      // Let the loading panel paint before the first synchronous GPU probe.
      if (!this.stage.engine) {
        await new Promise((done) => requestAnimationFrame(() => setTimeout(done, 0)));
        if (id !== this.stateId) return;
      }
      const world = await this.stage.load(o, this.progress);
      if (id !== this.stateId || !world) return;
      if (!line && !this.ghosts.has(o.site)) this.ghosts.set(o.site, loadGhost(o.site));
      this.personalTrack = line ? null : this.ghosts.get(o.site);
      this.chasing = false;
      this.savedTrack = null;
      this.stage.setTrack(null);
      this.view.guide = !line && o.guide;
      this.hud.showTrack(this.personalTrack, false);
      this.flight = new Flight(world, o);
      this.section = false;
      this.trace.reset();
      this.time = 0;
      this.stage.reset();
      if (line) {
        this.run.enter(this.flight);
        this.time = this.flight.time;
        prepareBrief(line, this.input);
      }
      await this.stage.prime(this.flight, this.view);
      if (id !== this.stateId) return;
      this.progress(100, '이륙 준비 완료');
      if (benchmark) {
        this.check = new ViewCheck(world, o);
        this.beginPass();
        return;
      }
      this.setMode('ready');
      this.hud.reset(world, o, this.mode, this.input);
      this.stage.resetMetrics();
      if (diveIn && !document.hidden && world.spans?.length) this.start(true);
    } catch (e) {
      if (id === this.stateId) this.offline(e);
    }
  }
  beginPass() {
    const check = this.check;
    this.flight = check.start();
    this.time = this.flight.time;
    this.view.first = check.first;
    this.stage.reset();
    this.sound.reset();
    this.setMode('benchmark');
    this.hud.reset(this.flight.world, { ...this.opt, first: check.first }, 'benchmark', this.input);
    $('sample-bar').value = 0;
    $('sample-label').textContent = (check.first ? '1인칭' : '쿼터뷰') + ' · 준비 중';
  }
  cancelTest() {
    this.title();
    this.panel.open('settings', this);
  }
  checkFrame(now, dt) {
    const group = this.check;
    if (group.tick(now, this.stage.received)) {
      if (group.rows.length === 1) {
        this.beginPass();
        return;
      }
      this.view.first = this.opt.first;
      this.setMode('scores');
      this.panel.open('scores', this);
      return;
    }
    this.time = group.flight.time;
    if (group.elapsedMs >= WARMUP_MS) {
      const progress = (group.elapsedMs - WARMUP_MS) / SAMPLE_MS;
      const s =
        (group.first ? '1인칭 · 1 / 2' : '쿼터뷰 · 2 / 2') +
        ' · ' +
        Math.ceil(((1 - progress) * SAMPLE_MS) / 1000) +
        '초';
      if ($('sample-label').textContent !== s) $('sample-label').textContent = s;
      $('sample-bar').value = progress;
    }
    this.render(group.flight, dt);
  }
  progress(n, stage) {
    $('progress').value = n;
    $('stage').textContent = stage;
    $('percent').textContent = n + '%';
  }
  offline(error) {
    if (__TEST__) console.error(error);
    this.stateId++;
    this.setMode('fault');
    this.stage.dispose();
    this.panel.open('fault', this);
  }
  start(section = false) {
    if (this.mode !== 'ready') return;
    this.sound.unlock();
    this.trace.reset();
    this.time = 0;
    this.setMode('flying');
    const f = this.flight;
    if (this.run) {
      this.time = f.time;
      this.hold = 0;
      this.lineReport = null;
      this.replayFrame = null;
      this.recovery.reset();
      this.trace.push(f, true);
      this.sound.reset();
      this.hud.reset(f.world, this.opt, this.mode, this.input);
      this.stage.resetMetrics();
      return;
    }
    f.start();
    this.savedTrack = null;
    this.record = null;
    this.awards = null;
    this.counted = false;
    this.recovery.reset();
    f.previousNear = siteLog(this.opt.site).near;
    f._line = f._lineStart = f._latest = f._edge = 0;
    f._reached = f._record = false;
    this.recovery.capture(f);
    this.trace.push(f, true);
    this.section = section;
    // Let a returning player take the controls eight seconds before the
    // canyon. Simulate the full run-in, so the state, replay, banking, wind
    // and branch history are identical to a real hands-off exit.
    if (section) {
      f.popEvents();
      const gate = f.world.spans[0];
      while (f.z > gate.z + 355 && f.time < 36 && !f.impact) {
        f.update(1 / 12);
        this.trace.push(f);
        observeLine(f);
        this.recovery.capture(f);
      }
      this.time = f.time;
      this.sound.reset();
      f.popEvents();
    }
    this.hud.reset(f.world, this.opt, this.mode, this.input);
    this.events();
    this.stage.resetMetrics();
  }
  flyLine(f, dt) {
    const run = this.run;
    if (!run.done) {
      run.step(f, dt, this.input);
      this.trace.push(f, run.done);
      for (const event of f.popEvents()) this.sound.event(event);
      checkMarks(run, this.sound);
      if (run.done) {
        this.lineReport = recordLine(run);
        if (run.won) this.sound.event({ type: 'record' });
      }
    } else this.hold += dt;
    // Hold the exact final pose for one beat before the instant retry.
    if (this.hold < 0.52) this.render(f, dt);
    else this.results();
  }
  events() {
    if (this.flight.phase === 'flight') observeLine(this.flight);
    for (const e of this.flight.popEvents()) {
      if ((e.type === 'line' || e.type === 'record' || e.type === 'goal') && !this.opt.challenges) continue;
      this.sound.event(e);
      this.hud.event(e, this.opt);
    }
  }
  pace(enable) {
    this.fast = !!enable;
    $('pace').setAttribute('aria-pressed', String(this.fast));
    $('factor').textContent = this.fast ? '1×' : '3×';
  }
  rewind(when, replay = false) {
    const f = this.flight;
    const completed = !!f.landing;
    const elapsed = this.recovery.restore(f, this.trace, when, replay);
    if (!elapsed) return;
    if (replay) {
      this.playing = this.seeking = false;
      this.replayFrame = this.savedTrack = null;
      // Trying another finish after an earlier touchdown is a new jump.
      // Rewinding a collision is still a continuation, as in the report.
      if (completed) {
        this.counted = false;
        f.previousNear = siteLog(this.opt.site).near;
        f._record = false;
      }
    }
    this.panel.close();
    this.record = null;
    this.awards = null;
    this.paused = null;
    this.stage.reset();
    this.time = f.time;
    this.setMode('flying');
    this.sound.unlock();
    this.sound.reset();
    this.hud.reset(f.world, this.opt, this.mode, this.input);
    this.hud.notify(replay ? '직접 조종' : Math.round(elapsed) + '초 전으로', 0.85, 'calm');
    this.render(f, 0);
  }
  retry() {
    if (!this.flight || !this.stage.world) return;
    this.panel.close();
    this.paused = null;
    this.flight = new Flight(this.stage.world, this.opt);
    this.stage.reset();
    if (this.run) {
      this.flight.autoDeploy = false;
      this.run = this.hud.run = new Section(this.run.line);
      this.run.enter(this.flight);
      this.setMode('ready');
      return this.start();
    }
    this.personalTrack = this.ghosts.get(this.opt.site);
    this.chase(this.chasing);
    this.setMode('ready');
    this.start(this.section ?? false);
  }
  camera(first) {
    const before = this.opt.first;
    this.opt.first = first;
    this.showOptions();
    if (first === before) return;
    this.input.yaw = this.input.pitch = this.input.look.x = this.input.look.y = 0;
    this.input.look.zoom = 1;
    this.stage.reset();
    this.dirty = true;
    if (this.mode === 'title') return;
    if (this.mode === 'paused') {
      this.render(this.flight, 0);
      return;
    }
    this.hud.notify(first ? '1인칭' : '쿼터뷰', 1.1);
  }
  pause() {
    if (this.mode !== 'flying' && this.mode !== 'ready') return;
    this.paused = this.mode;
    this.setMode('paused');
    if (this.run) openLinePause(this);
    else this.panel.open('pause', this);
  }
  resume() {
    if (this.mode !== 'paused') return;
    this.panel.close();
    this.sound.unlock();
    this.setMode(this.paused || 'flying');
    this.paused = null;
    this.hud.reset(this.flight.world, this.opt, this.mode, this.input);
    this.stage.resetMetrics();
  }
  closePanel() {
    if (!this.panel.kind) return;
    if (this.panel.kind === 'pause') this.resume();
    else if (['scores', 'results', 'fault'].includes(this.panel.kind)) this.title();
    else if (this.mode === 'paused') this.panel.open('pause', this);
    else this.panel.close();
  }
  finish() {
    this.trace.push(this.flight, true);
    // Keep replaying the opponent from this run. Promote a new best on
    // the next jump, even when durable browser storage is unavailable.
    const id = this.flight.world.theme;
    this.savedTrack = recordGhost(this.flight, this.trace, this.ghosts.get(id));
    if (this.savedTrack) this.ghosts.set(id, this.savedTrack);
    this.record = logFlight(this.opt.site, this.flight, this.counted);
    this.counted = true;
    this.awards = storeMarks(this.flight);
    this.results();
  }
  results() {
    this.setMode('results');
    if (this.run) openLineReport(this);
    else this.panel.open('results', this);
  }
  replay(highlight = false) {
    if (!this.trace.length || !this.flight) return;
    this.panel.close();
    this.stage.reset();
    this.sound.unlock();
    this.setMode('replay');
    this.replayFrame = { world: this.flight.world, wind: {} };
    this.hud.reset(this.flight.world, this.opt, this.mode, this.input);
    this.rate = highlight ? 0.5 : 1;
    const moment =
      highlight === 'pass'
        ? this.flight.passTime
        : highlight === 'side'
          ? this.flight.wallTime
          : this.flight.closestTime;
    const begin = this.trace.times[0];
    this.cursor = highlight ? Math.max(begin, moment - 1.7) : begin;
    this.seeking = false;
    $('rate').textContent = this.rate + '×';
    $('duration').textContent = duration(this.trace.duration - begin);
    $('seek').min = begin;
    $('seek').max = this.trace.duration;
    $('seek').value = this.cursor;
    this.transport(true);
    this.paintReplay(0);
  }
  transport(play) {
    if (this.mode !== 'replay') return;
    if (play && this.cursor >= this.trace.duration - 0.001) {
      this.cursor = this.trace.times[0];
      this.stage.reset();
    }
    if (play) this.stage.resetMetrics();
    this.playing = play;
    this.sound.setActive(play);
    $('transport').innerHTML = icon(play ? 'pause' : 'play');
    $('transport').setAttribute('aria-label', play ? '일시정지' : '계속 재생');
  }
  paintReplay(dt) {
    const old = this.replayFrame.passes;
    const p = this.trace.sample(this.cursor, this.replayFrame);
    if (this.playing && dt > 0 && p.passes > old) this.sound.event({ type: 'pass', side: p.terrainSide });
    $('seek').value = String(this.cursor);
    const control = $('take-controls');
    const enabled =
      !this.run && (p.phase === 'flight' || p.phase === 'canopy') && this.recovery.at(this.flight, this.cursor) >= 0;
    if (control.disabled === enabled) control.disabled = !enabled;
    const label = $('seek-time'),
      value = duration(this.cursor - this.trace.times[0]);
    if (label.textContent !== value) label.textContent = value;
    this.time = this.cursor;
    this.render(p, dt);
    if (this.cursor >= this.trace.duration && this.playing) this.transport(false);
  }
  expand() {
    const screen = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement)
      (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch(noop);
    else (screen.requestFullscreen || screen.webkitRequestFullscreen)?.call(screen)?.catch(noop);
  }
  action(command) {
    const mode = this.mode;
    if (mode === 'benchmark') {
      if (['stop', 'pause', 'escape'].includes(command)) this.cancelTest();
      return;
    }
    if (command === 'bench' && (mode === 'title' || mode === 'scores')) return this.prepare(true);
    if (command === 'expand') return this.expand();
    if (command === 'close' || command === 'ok' || (command === 'escape' && this.panel.kind))
      return this.closePanel();
    if (command === 'home' || command === 'cancel') return this.title();
    if (command === 'lines') {
      if (this.mode !== 'title') this.title();
      return openLines(this.panel);
    }
    if (this.run) {
      if (command === 'line-start' && mode === 'ready') return this.start();
      if (command === 'again' && mode === 'fault') return this.prepare(false, false, false, this.run.line);
      if (
        [
          'rewind',
          'guide',
          'ghost',
          'take-controls',
          'pace',
          'deploy',
          'section',
          'another',
          'next-site',
          'settings',
          'help',
          'bench',
          'pursue',
        ].includes(command)
      )
        return;
      if ((command === 'enter' || command === 'space') && mode === 'flying') return;
    }
    if (command === 'next-site' && mode === 'results' && this.flight.landing) {
      this.opt.site = (this.flight.world.theme + 1) % SITES.length;
      this.showOptions();
      return this.prepare();
    }
    if (command === 'dive-in' && mode === 'title') return this.prepare(false, false, true);
    if (command === 'again' || command === 'play') return this.prepare();
    if (command === 'resume') return this.resume();
    if (command === 'section' && mode === 'ready') return this.start(true);
    if ((command === 'space' || command === 'enter') && mode === 'ready' && this.approachSite === this.opt.site)
      return this.start(true);
    if (command === 'another' && mode === 'flying' && !this.panel.kind && !$('another').hidden)
      return this.rewind(this.hud.redoTime);
    if (
      command === 'rewind' &&
      ['paused', 'flying', 'results'].includes(mode) &&
      !['settings', 'help'].includes(this.panel.kind) &&
      this.flight
    )
      return this.rewind();
    if (command === 'pursue' && mode === 'results' && this.flight?.landing && this.ghosts.get(this.opt.site)) {
      this.chasing = true;
      return this.retry();
    }
    if (command === 'ghost' && mode === 'ready' && this.personalTrack) return this.chase(!this.chasing);
    if (command === 'guide' && mode === 'ready') {
      if (this.chasing) {
        this.opt.guide = true;
        return this.chase(false);
      }
      this.opt.guide = !this.opt.guide;
      this.showOptions();
      return;
    }
    if (command === 'pace' && mode === 'flying' && this.flight.phase === 'canopy' && this.flight.clearance > 24) {
      this.pace(!this.fast);
      return;
    }
    if (
      command === 'retry' &&
      ['flying', 'results', 'paused', 'replay'].includes(mode) &&
      !['settings', 'help'].includes(this.panel.kind)
    )
      return this.retry();
    if (buttons.includes(command) && (mode === 'title' || mode === 'paused')) return this.panel.open(command, this);
    if (command === 'replay' && mode === 'results') return this.replay();
    if (command === 'closest' && mode === 'results') return this.replay(true);
    if (command === 'crossing' && mode === 'results') return this.replay('pass');
    if (command === 'brush' && mode === 'results' && this.flight.wallTime) return this.replay('side');
    if (this.panel.kind && command !== 'pause') return;
    if (command === 'sound' || command === 'mute') {
      this.opt.sound = !this.opt.sound;
      this.showOptions();
      this.sound.unlock();
      if (active.includes(mode)) this.hud.notify(this.opt.sound ? '효과음 켜짐' : '효과음 꺼짐');
      return;
    }
    if (['camera', 'quarter', 'first'].includes(command))
      return this.camera(command === 'first' || (command === 'camera' && !this.opt.first));
    if (command === 'toggle' || command === 'hud') {
      this.opt.hud = !this.opt.hud;
      this.showOptions();
      return;
    }
    if (mode === 'paused' && command === 'pause' && this.panel.kind === 'pause') return this.resume();
    if (command === 'pause' || command === 'escape') {
      if (mode === 'loading') this.title();
      if (mode === 'replay') this.results();
      else this.pause();
      return;
    }
    if (command === 'take-controls' && mode === 'replay' && !$('take-controls').disabled)
      return this.rewind(this.cursor, true);
    if (command === 'transport' || (command === 'space' && mode === 'replay')) return this.transport(!this.playing);
    if (command === 'rate') {
      this.rate = rates[(rates.indexOf(this.rate) + 1) % rates.length];
      $('rate').textContent = this.rate + '×';
      return;
    }
    if (command === 'enter' || command === 'space' || command === 'jump' || command === 'deploy') {
      if (mode === 'title') return this.prepare();
      if (mode === 'ready') return this.start();
      if (mode === 'flying' && command !== 'enter' && this.flight.deploy()) {
        this.events();
        this.trace.push(this.flight, true);
      }
    }
  }
  // A paused replay can still be inspected, scrubbed and rotated. Suspend
  // GPU submissions only while its inputs and camera are actually still.
  changed() {
    const { x, y, zoom } = this.view.look;
    return this.dirty || this.hud.time > 0 || this.lastX !== x || this.lastY !== y || this.lastZoom !== zoom;
  }
  render(f, dt) {
    const now = performance.now();
    const t = this.opt.motion ? this.time : 0;
    const pose =
      this.mode === 'flying'
        ? f.display()
        : this.mode === 'benchmark'
          ? f.display(this.check.elapsedMs / (STEP * 1000) - this.check.steps)
          : f;
    const camera = this.stage.draw(pose, dt, this.view, t);
    this.hud.update(f, camera, this.opt, dt, this.stage.clock, this.mode, now);
    this.hud.stats(this.stage.clock, now);
    if (this.mode === 'flying' || this.mode === 'benchmark' || (this.mode === 'replay' && this.playing))
      this.sound.update(f, dt, this.view.first);
    this.lastX = this.view.look.x;
    this.lastY = this.view.look.y;
    this.lastZoom = this.view.look.zoom;
    this.dirty = false;
  }
  frame(now) {
    this.frameId = 0;
    if (!active.includes(this.mode) || !this.flight) return;
    const dt = this.previous ? clamp((now - this.previous) * 0.001, 0, 0.15) : 0;
    this.previous = now;
    const f = this.flight;
    this.input.poll(dt);
    this.time += dt;
    if (this.mode === 'flying' && this.run) this.flyLine(f, dt);
    else if (this.mode === 'flying') {
      if (this.fast && (f.phase !== 'canopy' || f.clearance <= 24 || this.input.x || this.input.y)) this.pace(false);
      // Fast forward the clock, preserving every aerodynamic and contact
      // substep as well as the original replay timestamps. Restore real time
      // on the first stick input and on the final approach.
      const repeats = this.fast ? 3 : 1;
      for (let i = 0; i < repeats; i++) {
        f.update(dt, this.input.x, this.input.y);
        this.trace.push(f);
        this.events();
        this.recovery.capture(f);
        if (i > 0) this.time += dt;
        if (this.fast && f.clearance <= 24) {
          this.pace(false);
          break;
        }
      }
      this.render(f, dt);
      if ((f.landing && f.phaseTime >= 1.94) || (f.impact && f.phaseTime >= 0.65)) this.finish();
    } else if (this.mode === 'benchmark') {
      this.checkFrame(now, dt);
    } else if (this.mode === 'replay') {
      if (this.playing && !this.seeking) {
        this.cursor = Math.min(this.trace.duration, this.cursor + dt * this.rate);
        this.paintReplay(dt);
      } else if (this.changed()) this.paintReplay(dt);
    } else if ((!this.run && this.opt.motion) || this.changed()) this.render(f, dt);
    if (active.includes(this.mode) && !this.frameId) this.frameId = requestAnimationFrame(this.frame);
  }
}
const app = new Simulator();
if (__TEST__) {
  window.sim = app;
  window.debugPhase = phases;
}
if (__SITE__ && 'serviceWorker' in navigator) {
  window.addEventListener(
    'load',
    () => {
      const register = () => navigator.serviceWorker.register('../sw.js').catch(noop);
      if ('requestIdleCallback' in window) window.requestIdleCallback(register, { timeout: 3000 });
      else setTimeout(register, 500);
    },
    { once: true },
  );
}
