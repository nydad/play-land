import { RIDERS, MIN_BOOST, canTrick } from './race.js';
import { clamp, timeText, TAU, rng } from './course.js';
import { RideEffects } from './ride-effects.js';
import { icon } from './art.js';
import { slingArt } from './launch.js';
import { progress } from './daily.js';
const $ = (id) => document.getElementById(id);
const say = (e, s) => {
  if (e.textContent !== s) e.textContent = s;
};
const restart = (el, cls) => {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
};
const keys = (...list) => list.map((v) => '<kbd>' + v + '</kbd>').join('');
const stamp = (txt) => '<div>' + txt + '</div>';
const tricks = ['', '360°', 'BACKFLIP', 'CORK 360°'];

// Title particles and a separate low-overdraw HUD layer work with either renderer.
export class MenuSnow {
  constructor() {
    this.canvas = $('flakes');
    this.g = this.canvas.getContext('2d');
    const r = rng(887);
    this.motes = Array.from({ length: 116 }, (_, i) => ({ x: r(), y: r(), k: r(), p: r() * TAU, near: i % 13 === 0 }));
    this.last = -2;
  }
  resize() {
    const factor = Math.min(devicePixelRatio, 1.5);
    this.w = this.canvas.width = Math.floor(this.canvas.clientWidth * factor);
    this.h = this.canvas.height = Math.floor(this.canvas.clientHeight * factor);
    this.last = -2;
  }
  draw(t, motion) {
    if (!this.w || Math.abs(t - this.last) < 0.033) return;
    if (!motion && this.last === 0) return;
    this.last = t;
    const g = this.g,
      w = this.w,
      h = this.h;
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < this.motes.length; i++) {
      const a = this.motes[i],
        k = 0.21 + 0.79 * a.k;
      let x = ((a.x + t * 0.044 * k + 0.007 * Math.sin(t + a.p)) % 1) * w;
      let y = ((a.y + t * 0.062 * k) % 1) * h;
      const radius = (a.near ? 4.8 : 1.85) * k * clamp(h / 760, 0.78, 1.88);
      const alpha = (0.35 + 0.23 * Math.sin(1.56 * t + a.p)) * (a.near ? 0.71 : 1);
      g.fillStyle = 'rgba(240,254,255,' + alpha + ')';
      g.beginPath();
      g.ellipse(x, y, radius * 1.44, radius * 0.79, 0.72, 0, TAU);
      g.fill();
    }
  }
}
export class HUD {
  constructor(game) {
    this.game = game;
    this.layer = $('effects');
    this.g = this.layer.getContext('2d');
    this.weather = new RideEffects();
    this.clear();
  }
  clear() {
    this.lastRank = -1;
    $('hud').classList.remove('maxrush');
    $('callout-text').textContent = '';
    $('callout-sub').textContent = '';
    $('jump').classList.remove('ready', 'spent');
    $('turbo').classList.remove('dry');
    this.launchT = 0;
    this.setAiming(false);
    $('split').hidden = true;
    this.splitUntil = -100;
    this.lastHint = null;
    this.weather.reset();
    this.until = -4;
    this.priority = -1;
    this.sprayTime = 0;
    this.passed = 0;
    this.lastStart = false;
    $('counter').innerHTML = '';
    $('guide').innerHTML = '';
    $('callout').className = '';
    $('dots').innerHTML = RIDERS.slice(1)
      .map((o) => '<b style="background:#' + o.scarf.toString(16).padStart(6, '0') + '"></b>')
      .join('');
    this.dots = Array.from($('dots').children);
    $('boost-key').textContent = 'SHIFT';
  }
  resize() {
    const budget = this.game.mode === 'low' ? (this.game.touch ? 214000 : 336000) : this.game.touch ? 725000 : 1180000;
    const rate = Math.min(devicePixelRatio || 1, 1.26, Math.sqrt(budget / (innerWidth * innerHeight)));
    this.w = this.layer.width = Math.floor(this.layer.clientWidth * rate);
    this.h = this.layer.height = Math.floor(this.layer.clientHeight * rate);
    this.lastHint = null;
    this.railWidth = $('marker').parentNode.clientWidth || 1;
  }
  setAiming(visible) {
    if (this.aiming === visible) return;
    this.aiming = visible;
    $('hud').classList.toggle('aiming', visible);
    $('sling').hidden = !visible;
  }
  launch(r, dt) {
    this.launchT += dt;
    const force = r.sling.power,
      held = !!this.game.control.pull;
    const touch = this.game.touch;
    $('sling').classList.toggle('tension', held);
    $('sling').classList.toggle('max', force >= 0.9);
    say($('pull-key'), touch ? '누르고 있어도 충전돼요' : 'SPACE 길게 눌러 충전');
    say($('pull-force'), Math.round(force * 100) + '%');
    say($('pull-how'), held ? (force >= 0.9 ? '지금 놓으세요!' : '당길수록 더 멀리!') : '아래로 당겼다 놓기');
    $('pull-fill').style.transform = 'scaleX(' + force + ')';
    this.effects(r, dt);
    slingArt(this.g, this.game.view, r, this.w, this.h, this.game.settings.motion ? this.launchT : 0);
  }
  guide(r) {
    const touch = this.game.touch,
      p = r.me,
      city = r.course.city;
    let code = '';
    if (r.time < 0) code = r.time < -0.86 ? 'start' : 'power';
    else if (!r.done) {
      // The city starter is wide enough for a neutral launch. Steer for
      // the kicker, then teach the extra input while the trick is possible.
      if (canTrick(p) && p.hang > 0.88 && !r.stats.tricks) code = 'trick';
      else if (city && !p.air && p.s < r.course.ramps[0].s && !r.stats.jumps) code = 'kicker';
      else if (!city && r.time < 4.7 && !touch) code = 'keys';
      else if (!city && p.s < 104 && touch) code = 'steer';
      else if (!city && p.s > 115 && p.s < 175 && r.stats.jumps === 0) code = 'ramp';
      else if (!r.stats.rushes && r.charge >= 1 && !p.boost && r.time > 4.8 && r.time < 16) code = 'max';
      else if (!r.stats.boosts && r.charge >= 0.62 && r.time > 5.4 && r.time < 10) code = 'charge';
      else if (p.drafting && innerWidth > 630 && !touch) code = 'draft';
    }
    if (code === this.lastHint) return;
    this.lastHint = code;
    let html = '';
    const speed = touch ? '부스트' : keys('SHIFT');
    if (code === 'keys' || (code === 'start' && !touch)) {
      html =
        stamp(keys(icon('left'), icon('right')) + ' 방향') +
        stamp(keys('SPACE') + ' 점프') +
        stamp(keys('SHIFT') + ' 부스트');
    } else if (code === 'start' || code === 'steer') html = stamp('왼쪽 스틱으로 방향 전환');
    if (code === 'power') html = stamp(speed + '<strong>지금 눌러 출발 부스트!</strong>');
    if (code === 'kicker')
      html = stamp((touch ? '스틱으로' : keys(icon('left'), icon('right'))) + ' <strong>점프대</strong> 조준');
    if (code === 'trick') html = stamp(touch ? '공중에서 <strong>트릭</strong> 누르기' : keys('SPACE') + ' 공중 트릭');
    if (code === 'ramp') html = stamp('<strong>주황 점프대</strong> 자동 점프');
    if (code === 'max') html = stamp(speed + ' <strong>MAX RUSH</strong> 270 km/h');
    if (code === 'charge') html = stamp(speed + '<strong> 부스트 사용 가능</strong>');
    if (code === 'draft') html = stamp('<strong>슬립스트림</strong> 부스트 충전 중');
    $('guide').innerHTML = html;
  }
  message(r, headline, sub = '', priority = 1, color = '', route = '') {
    // Leave the approach to the next jump clear. The scenery, pickups
    // and speed meter already give immediate feedback for small bonuses.
    if (priority <= 2 && (r.me.air || this.until + 1.12 > r.time)) return;
    if (this.until > r.time && priority < this.priority) return;
    if (!route && this.until > r.time + 0.21 && priority === this.priority) return;
    // Keep one headline on screen even during the launch.
    if (r.time < 0.79 && $('counter').firstChild) $('counter').replaceChildren();
    this.until = r.time + 0.78;
    this.priority = priority;
    if (route) $('callout').dataset.route = route;
    else $('callout').removeAttribute('data-route');
    $('callout-text').textContent = headline;
    $('callout-text').style.color = color;
    $('callout-sub').textContent = sub;
    restart($('callout'), 'animate');
  }
  landing(r, route, land) {
    const street = route.type === 'return';
    const label = street ? '도로 복귀' : route.transfer ? '지붕 환승' : '지붕 착지';
    const count = route.transfer ? r.stats.transfers : route.count;
    const bonus = Math.round(100 * (route.charge + (land?.charge || 0)));
    const reward = (land?.trick ? tricks[land.trick] + ' · ' : '') + '부스트 +' + bonus + '%';
    this.message(r, label + (count > 1 ? ' ×' + count : ''), reward, 6, '', street ? 'street' : 'roof');
  }
  count(name, start = false) {
    $('counter').className = start ? 'go' : '';
    $('counter').innerHTML = '<span>' + name + '</span>';
  }
  event(r, e) {
    switch (e.type) {
      case 'light':
        this.count(e.n);
        break;
      case 'go':
        this.count(e.perfect ? 'PERFECT!' : 'GO!', true);
        break;
      case 'spark':
        this.weather.flash.push({ age: 0, x: 0.5 + (e.x - r.me.x) * 0.027 });
        if (e.combo > 0 && e.combo % 20 === 0) this.message(r, '×' + e.combo, '연속 획득', 1);
        break;
      case 'boost':
        if (e.rush) this.message(r, 'MAX RUSH!', '최고 속도 270 km/h', 5, '#ffeb24');
        else this.message(r, 'BOOST!', Math.round(r.me.v * 3.6) + ' km/h', 3, '#61f9ff');
        break;
      case 'pad':
        if (!r.course.city || r.stats.pads === 1) this.message(r, 'RUSH!', '가속 패드', 2, '#73faff');
        break;
      case 'land':
        if (e.bonus) this.message(r, tricks[e.trick], '부스트 +' + Math.round(e.charge * 100) + '%', 5);
        break;
      case 'low':
        this.message(r, '충전 중', '번개를 더 모으세요', 3, '#ffffff');
        break;
      case 'split': {
        const best = this.game.recordToBeat()?.splits?.[e.next - 1];
        if (!Number.isFinite(best)) break;
        const gap = e.time - best,
          el = $('split');
        el.textContent = (gap > 0 ? '+' : gap < 0 ? '−' : '±') + Math.abs(gap).toFixed(2) + '초';
        el.classList.toggle('slower', gap > 0.005);
        el.hidden = false;
        this.splitUntil = r.time + 2.15;
        break;
      }
      case 'finish':
        this.message(r, 'FINISH!', timeText(e.time), 7);
        break;
    }
  }
  update(r, dt, events) {
    this.setAiming(r.aiming);
    if (r.descent) this.game.runUI.update(r, dt, events);
    else if (r.village) this.game.quest.update(r, dt, events);
    if (r.aiming) return this.launch(r, dt);
    if (r.village) return this.effects(r, dt);
    const p = r.me,
      v = clamp(p.v / 75),
      active = !!(p.boost || p.burst);
    if (this.lastRank !== r.place) {
      this.lastRank = r.place;
      say($('position'), String(r.place));
      restart($('position'), 'pop');
    }
    say($('clock'), timeText(Math.max(0, Math.min(r.time, p.finish))));
    say($('kmh'), String(Math.round(p.v * 3.6)));
    $('speed-band').firstElementChild.style.transform = 'scaleX(' + v + ')';
    $('speed').classList.toggle('active', active);
    $('progressbar').style.transform = 'scaleX(' + r.progress + ')';
    $('marker').style.transform = 'translate3d(' + r.progress * this.railWidth + 'px,0,0) translate(-50%,-50%)';
    const task = this.game.dayTask,
      mission = $('run-task');
    mission.hidden = !task || r.done;
    if (task && !r.done) {
      const meter = progress(task, r);
      mission.classList.toggle('done', meter.pass);
      say(mission, r.time < 0 ? task.goal : meter.text);
    }
    const pb = $('pb-marker');
    pb.hidden = !r.shadow;
    if (r.shadow)
      pb.style.transform =
        'translate3d(' +
        clamp(r.shadow.s / r.course.length) * this.railWidth +
        'px,0,0) translate(-50%,-50%) rotate(45deg)';
    for (let n = 0; n < 5; n++)
      this.dots[n].style.transform =
        'translate3d(' + clamp(r.riders[n + 1].s / r.course.length) * this.railWidth + 'px,0,0) translate(-50%,-50%)';
    $('boostbar').firstElementChild.style.transform = 'scaleX(' + r.charge + ')';
    $('charge').classList.toggle('full', r.charge >= 1);
    $('hud').classList.toggle('maxrush', p.rush);
    $('duration').style.transform = 'scaleX(' + (p.boost ? p.boost / p.boostLength : 0) + ')';
    say($('boost-name'), p.rush ? 'MAX RUSH' : r.charge >= 1 ? 'MAX' : 'BOOST');
    $('charge').classList.toggle('dry', r.charge < MIN_BOOST);
    $('turbo').classList.toggle('dry', r.charge < MIN_BOOST && r.time >= 0);
    $('charge').classList.toggle('active', !!p.boost);
    if (this.game.touch) {
      const jump = $('jump');
      jump.classList.toggle('ready', canTrick(p));
      say(jump.querySelector('b'), p.air ? '트릭' : '점프');
    }
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      if (e.type === 'roof' || e.type === 'return') {
        // A single landing can also complete a trick. Smooth downhill
        // returns don't generate a land event, but still earn their reward.
        const land = events[i + 1]?.type === 'land' ? events[++i] : null;
        this.landing(r, e, land);
      } else this.event(r, e);
    }
    if ((r.time > this.splitUntil || r.done) && !$('split').hidden) $('split').hidden = true;
    this.guide(r);
    this.effects(r, dt);
  }
  effects(r, dt) {
    // The lightweight downhill renderer composites particles into the
    // moving landscape. Only the sling needs this separate canvas.
    if (r.descent && !r.aiming && this.game.mode === 'low') return;
    if (!this.w || !this.h) return;
    this.g.clearRect(0, 0, this.w, this.h);
    this.weather.draw(this.g, this.w, this.h, r, dt, this.game.settings.motion);
  }
}
