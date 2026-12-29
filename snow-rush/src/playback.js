import { Replay } from './replay.js';
import { STEP } from './recording.js';
import { icon } from './art.js';
import { COURSE, clamp, timeText } from './course.js';
const $ = (id) => document.getElementById(id);
const short = (t) => timeText(t).slice(0, 5);
const angles = ['추적', '정면', '공중'];
const rates = [1, 0.5, 0.25, 1.5, 2];

// The result race remains untouched. Returning to the podium is a UI
// transition and can never save a replay time or award a second prize.
export class Playback {
  constructor(game) {
    this.game = game;
    $('replay-close').onclick = () => this.close();
    $('replay-toggle').onclick = () => this.toggle();
    $('replay-rate').onclick = () => this.changeRate();
    $('replay-camera').onclick = () => this.camera();
    const seek = $('seek');
    seek.oninput = () => {
      if (!this.track) return;
      this.request = +seek.value;
      if (this.raf == null)
        this.raf = requestAnimationFrame(() => {
          this.raf = null;
          if (this.track) this.seek(this.request);
          this.request = null;
        });
    };
  }
  begin() {
    const g = this.game;
    if (g.state !== 'results') return;
    this.track = new Replay(g.race);
    g.panels.close();
    g.clearKeys();
    g.state = 'replay';
    this.angle = 0;
    this.rate = 1;
    this.request = null;
    this.view = g.view;
    this.view.replayAngle = 0;
    g.modeUI();
    g.hud.resize();
    g.hud.flash.length = 0;
    g.hud.drift = 0;
    $('angle').textContent = angles[0];
    $('replay-camera').hidden = g.mode !== 'high';
    $('replay-rate').textContent = '1×';
    $('replay-course').textContent = COURSE[g.race.id].name;
    const t = this.track;
    $('seek').max = String(t.duration);
    $('replay-marks').innerHTML = t.tape.marks
      .map(
        (m) => '<i class="' + m.kind + '" style="left:' + (((m.tick - t.start) * STEP) / t.duration) * 100 + '%"></i>'
      )
      .join('');
    this.seek(0);
    this.setRunning(true);
    g.audio.click();
    document.activeElement?.blur?.();
  }
  get active() {
    return !!this.track;
  }
  close() {
    if (!this.track) return;
    if (this.raf != null) cancelAnimationFrame(this.raf);
    this.raf = null;
    this.request = null;
    this.track = null;
    this.playing = false;
    const g = this.game;
    g.state = 'results';
    g.view.replayAngle = 0;
    g.modeUI();
    g.view.reset(g.race, true);
    this.view = null;
    g.audio.mode('results');
    g.panels.results(g.isRecord);
  }
  setRunning(yes) {
    this.playing = yes;
    this.game.last = performance.now();
    this.game.audio.mode(yes ? 'race' : 'paused');
    $('replay-toggle').innerHTML = icon(yes ? 'pause' : this.track.ended ? 'reload' : 'play');
    $('replay-toggle').setAttribute('aria-label', yes ? '일시 정지' : this.track.ended ? '처음부터 재생' : '재생');
  }
  toggle() {
    if (this.track.ended) this.seek(0);
    this.setRunning(!this.playing);
  }
  changeRate() {
    this.rate = rates[(rates.indexOf(this.rate) + 1) % rates.length];
    $('replay-rate').textContent = this.rate + '×';
  }
  camera() {
    if (this.game.mode !== 'high') return;
    this.angle = this.view.replayAngle = (this.angle + 1) % angles.length;
    $('angle').textContent = angles[this.angle];
    this.view.update(0, []);
    this.view.draw();
    this.sync(0);
  }
  seek(seconds) {
    const t = this.track;
    t.seek(seconds);
    this.view.reset(t.race, true);
    this.game.hud.flash.length = 0;
    this.game.hud.drift = t.position * 0.36;
    this.sync(0);
    this.game.last = performance.now();
    if (!this.playing || t.ended) this.setRunning(false);
  }
  skip(seconds) {
    this.seek(this.track.position + seconds);
  }
  key(e) {
    if (e.code === 'Escape') this.close();
    else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') this.skip(e.code === 'ArrowLeft' ? -3 : 3);
    else if (e.code === 'KeyC') this.camera();
    else if (e.code === 'KeyV') this.changeRate();
    else if (e.code === 'Space' || e.code === 'KeyP' || (e.code === 'Enter' && e.target.tagName !== 'BUTTON'))
      this.toggle();
    else return;
    e.preventDefault();
  }
  sync(dt) {
    const t = this.track,
      r = t.race;
    $('seek').value = String(t.position);
    $('seek').parentElement.style.setProperty('--pc', clamp(t.position / t.duration) * 100 + '%');
    $('replay-clock').textContent = short(t.position) + ' / ' + short(t.duration);
    $('replay-kmh').textContent = Math.round(r.me.v * 3.6) + ' km/h';
    this.game.hud.effects(r, dt);
  }
  update(dt, ms) {
    const t = this.track;
    if (!t || !this.playing || this.request != null) return;
    this.view.adaptive(ms);
    const delta = dt * this.rate;
    const events = t.update(delta);
    this.game.audio.update(delta, t.race, events);
    this.view.update(delta, events);
    this.view.draw();
    this.sync(delta);
    if (t.ended) this.setRunning(false);
  }
}
