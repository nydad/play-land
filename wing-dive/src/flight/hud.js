import { Visor } from './visor.js';
import { nextView, viewOf, viewLabel } from './views.js';
import { cue } from './effects.js';
import { cursor } from './aim.js';
import { clamp } from '../math.js';
import { meters, points } from './record.js';

const $ = (id) => document.getElementById(id);
const put = (el, text) => {
  if (el._text !== text) {
    el._text = text;
    el.textContent = text;
  }
};
const hide = (el, hidden) => {
  if (el.hidden !== hidden) el.hidden = hidden;
};
const toggle = (el, name, on) => {
  const key = '_' + name;
  if (el[key] === on) return;
  el.classList.toggle(name, on);
  el[key] = on;
};
const arc = (el, turn) => {
  const val = Math.round(clamp(turn) * 180);
  if (el._val === val) return;
  el._val = val;
  el.style.setProperty('--arc', val * 2 + 'deg');
};
const crash = {
  arch: '아치 충돌',
  spire: '암벽 충돌',
  tower: '빌딩 충돌',
  bridge: '다리 충돌',
  steel: '다리 충돌',
  ground: '지면 충돌',
  ridge: '절벽 충돌',
  water: '수면 충돌',
};
const pos = (x, y) => 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
export class HUD {
  constructor(opt) {
    this.opt = opt;
    this.prev = {};
    for (const key of [
      'hud',
      'target',
      'direction',
      'velocity',
      'total',
      'passed',
      'gate',
      'combo',
      'points',
      'score',
      'camera',
      'clearance',
      'distance',
      'plane',
      'boost',
      'roll',
      'stick',
      'chain',
      'impact',
      'feedback',
      'award',
      'helmet',
    ]) {
      this[key] = $(key);
    }
    this.delta = $('ghost-delta');
    this.track = $('track-fill');
    this.warning = $('ground-warning');
    this.stage = $('game');
    this.visor = new Visor(this.helmet);
  }
  reset(j, kit = 0) {
    this.kit = kit;
    this.frameNo = 0;
    this.stamp = 0;
    this.priority = 0;
    this.ends = 0;
    this.nextText = null;
    this.smallEnds = 0;
    this.splitEnd = 0;
    this.scoreNum = -1;
    this.place = {};
    this.learn = 0;
    this.impact.style.opacity = 0;
    this.angle = null;
    this.award.style.opacity = this.feedback.style.opacity = 0;
    this.delta.hidden = this.warning.hidden = true;
    put(this.total, '/ ' + j.world.gates.length);
    $('marks').innerHTML = j.world.gates
      .filter((q) => q.bonus)
      .map((q) => '<i style="left:' + ((q.s * 100) / j.world.length).toFixed(2) + '%"></i>')
      .join('');
    this.config();
    toggle(this.hud, 'learn', true);
    $('game').classList.remove('ended');
  }
  config() {
    put($('stick-top'), this.opt.invert ? '급강하' : '상승');
    put($('stick-bottom'), this.opt.invert ? '상승' : '급강하');
    const a = document.querySelector('.key-guide');
    a.children[0].lastChild.data = this.opt.invert ? '급강하' : '상승';
    a.children[1].lastChild.data = this.opt.invert ? '상승' : '급강하';
  }
  pulse(duration) {
    if (this.opt.haptic && this.stage.classList.contains('touch')) navigator.vibrate?.(duration);
  }
  info(t, label, pts = 0, style = '', priority = 2, duration = 0.85) {
    if (priority < this.priority && t < this.ends - 0.23) {
      this.sub(t, label + (pts ? '  +' + pts : ''));
      return;
    }
    this.priority = priority;
    this.award.innerHTML = '<span>' + label + '</span>' + (pts ? '+' + points(pts) : '');
    this.award.className = style;
    this.ends = t + duration;
    this.stamp = t;
  }
  sub(t, label, hold = 0.51) {
    this.smallEnds = t + hold;
    put(this.feedback, label);
  }
  event(e, f, j, track) {
    const t = f.time;
    switch (e.type) {
      case 'boost':
        this.pulse(13);
        break;
      case 'gate':
        this.info(
          t,
          (e.bonus ? '골드 ' : e.low ? '분기 ' : '') + (e.perfect ? '퍼펙트' : '통과'),
          e.points,
          e.bonus ? 'gold' : '',
          3,
        );
        if (e.bonus || e.perfect) this.pulse(9);
        if (this.opt.line && Number.isFinite(track.split)) {
          this.splitEnd = t + 1.22;
          put(this.delta, (track.split > 0 ? '+' : '−') + Math.abs(track.split).toFixed(2) + ' s');
          toggle(this.delta, 'fast', track.split <= 0);
        }
        break;
      case 'miss':
        if (!j.recovering && !j.me.grace) this.sub(t, '링 놓침', 0.45);
        break;
      case 'knife':
        this.info(t, '나이프 에지', e.points, 'gold', 5, 1.05);
        this.pulse(16);
        break;
      case 'trick':
        this.info(t, '배럴 롤', e.points, 'trick', 4);
        break;
      case 'thread':
        this.info(t, j.world.spans[e.id]?.kind === 'arch' ? '아치 통과' : '다리 통과', e.points, '', 2);
        break;
      case 'swoop':
        this.info(t, '급상승', e.points, 'gold', 3);
        break;
      case 'near':
        if (t > this.ends && e.points >= 8) this.sub(t, '근접 비행  +' + e.points, 0.33);
        break;
      case 'graze':
        this.sub(t, '스침', 0.38);
        this.pulse(21);
        break;
      case 'crash':
        this.info(t, crash[e.wet ? 'water' : e.kind] || '충돌', 0, 'impact', 10, 0.69);
        this.smallEnds = t;
        this.pulse([28, 29, 43]);
        break;
      case 'recover':
        this.sub(t, '자세 회복', 0.53);
        break;
      case 'finish':
        this.info(t, j.crashes === 0 ? '무충돌 완주' : '완주', e.points, 'gold', 11, 1.55);
        toggle(this.hud, 'learn', false);
        $('game').classList.add('ended');
        break;
    }
  }
  draw(f, j, track, events, w, h, raster = false) {
    const t = f.time,
      p = j.me;
    for (const e of events) this.event(e, f, j, track);
    const helped = j.time < 5.2 && !j.done;
    toggle(this.hud, 'learn', helped);
    const v = viewOf(f.cam);
    if (this.angle !== v) {
      this.angle = this.hud.dataset.view = v;
      this.helmet.hidden = !f.cam.first;
      this.camera.setAttribute('aria-label', '현재 ' + viewLabel(v) + ' · ' + viewLabel(nextView(v)) + ' 전환');
    }
    toggle(this.helmet, 'raster', raster);
    if (f.cam.first && !raster) this.visor.draw(f, this.kit);
    toggle(this.hud, 'hit', !!j.recovering);
    if (this.scoreNum !== j.score) {
      put(this.score, points(j.score));
      this.scoreNum = j.score;
    }
    put(this.passed, j.passed);
    put(this.combo, j.combo > 1 ? j.combo + '×' : '');
    put(this.velocity, Math.round(p.v * 3.6));
    put(this.clearance, Math.max(0, p.clearance | 0));
    const close = j.near < 10 && !j.recovering && !j.done;
    toggle(this.hud, 'low', close);
    put(this.chain, close && j.skim > 16 ? '근접  ' + Math.round(j.skim / 5) * 5 + ' m' : '');
    put(this.distance, meters(j.world.length - p.s));
    arc(this.boost, j.charge);
    arc(this.roll, 1 - p.rollWait / 1.36);
    toggle(this.boost, 'ready', j.charge >= 0.35 && !j.recovering);
    toggle(this.boost, 'lit', p.boost > 0);
    toggle(this.roll, 'cooling', p.rollWait > 0 || p.grace > 0 || !!j.recovering);
    this.track.style.transform = 'scaleX(' + j.progress.toFixed(4) + ')';
    this.plane.style.transform = 'translate3d(' + (j.progress * 100).toFixed(2) + '%,-50%,0)';
    hide(this.delta, t >= this.splitEnd || !this.opt.line);
    if (this.ends > 0) {
      const remaining = this.ends - t;
      this.award.style.opacity = clamp(remaining * 5.8);
      if (remaining <= 0) this.ends = 0;
      const k = (this.opt.motion ? 1 : 0) * Math.max(0, 1 - (t - this.stamp) * 4.3);
      this.award.style.transform =
        'translate(-50%,' + (k * 10).toFixed(1) + 'px) scale(' + (1 + k * 0.21).toFixed(2) + ')';
    }
    if (this.smallEnds > 0) {
      this.feedback.style.opacity = clamp((this.smallEnds - t) * 7.6);
      if (this.smallEnds < t) this.smallEnds = 0;
    }
    const warning = f.blink * 0.57 + f.bump * 0.19;
    if (warning || this.opaque) {
      this.opaque = warning;
      this.impact.style.opacity = this.opt.motion ? warning : warning * 0.23;
    }
    const aiming = this.opt.cursor && !j.done && !j.recovering;
    hide(this.target, !aiming);
    let danger = false;
    if (aiming) {
      const q = cursor(f.cam, j.ahead(0.4), w, h, this.place);
      this.target.style.transform = pos(q.x, q.y);
      toggle(this.target, 'danger', !!q.danger);
      danger = q.danger && ['ground', 'water'].includes(q.kind) && p.pitch < -0.18;
    }
    hide(this.warning, !danger);
    const mark = cue(f, j.world, w, h);
    hide(this.direction, !mark);
    if (mark) {
      this.direction.style.transform = pos(mark.x, mark.y) + ' rotate(' + mark.dir + 'rad)';
      this.direction.style.color = mark.gold ? '#ffce42' : '#78faff';
    }
  }
}
