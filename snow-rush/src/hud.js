import { RIDERS, MIN_BOOST, canTrick } from './race.js';
import { clamp, smooth, timeText, TAU, rng, km } from './course.js';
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
function edgeColor(gold) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 288;
  const g = canvas.getContext('2d'),
    v = g.createRadialGradient(144, 144, 63, 144, 144, 202);
  v.addColorStop(0, '#17a6ff00');
  v.addColorStop(0.55, gold ? '#ffe4000f' : '#00bfff08');
  v.addColorStop(1, gold ? '#ffac04d9' : '#26e6ffac');
  g.fillStyle = v;
  g.fillRect(0, 0, 288, 288);
  return canvas;
}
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
    const r = rng(712);
    this.streaks = Array.from({ length: 125 }, (_, i) => ({ a: r() * TAU, k: r(), p: r(), bright: i % 4 === 0 }));
    this.snow = Array.from({ length: 130 }, (_, i) => ({ x: r() * 2 - 1, y: r() * 1.8 - 0.88, z: r(), size: r() }));
    this.confetti = Array.from({ length: 132 }, (_, i) => ({
      side: i % 2,
      delay: r() * 0.42,
      x: 0.23 + r() * 0.71,
      lift: 1.52 + r() * 1.49,
      turn: r() * TAU,
      spin: (r() - 0.5) * 20,
      size: 0.004 + r() * 0.007,
      color: ['#ffb400', '#33dfff', '#ffffff', '#ffe514', '#fa343a'][i % 5],
    }));
    this.flash = [];
    this.turbo = 0;
    this.glow = [edgeColor(false), edgeColor(true)];
    this.clear();
  }
  clear() {
    this.lastRank = -1;
    this.launchT = 0;
    this.setAiming(false);
    $('split').hidden = true;
    this.splitUntil = -100;
    this.lastHint = null;
    this.drift = 0;
    this.until = -4;
    this.priority = -1;
    this.flash.length = 0;
    this.turbo = 0;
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
    if (visible) {
      const c = this.game.race.course;
      say(
        $('launch-city'),
        (this.game.cup ? '컵 ' + (this.game.cup.entry.round + 1) + '/3 · ' : '') + c.data.name + '  /  ' + km(c.length),
      );
    }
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
        this.flash.push({ age: 0, x: 0.5 + (e.x - r.me.x) * 0.027 });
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
      case 'sector':
        if (e.style === 'finish') this.message(r, 'FINAL RUN', '마지막 구간', 3);
        else if (['ridge', 'ice', 'bridge', 'village', 'roofs', 'market', 'avenue', 'harbor'].includes(e.style))
          this.message(r, e.name, '', 1, '#fff');
        break;
      case 'finish':
        this.message(r, 'FINISH!', timeText(e.time), 7);
        break;
    }
  }
  update(r, dt, events) {
    this.setAiming(r.aiming);
    if (r.aiming) return this.launch(r, dt);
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
    const p = r.me,
      g = this.g,
      w = this.w,
      h = this.h,
      now = r.time;
    if (!w || !h) return;
    g.clearRect(0, 0, w, h);
    const v = clamp(p.v / 56),
      speed = p.boostEase,
      gold = p.rushEase;
    const motion = this.game.settings.motion ? 1 : 0.15;
    const intensity = clamp(0.11 + speed * 0.73 + smooth((v - 0.44) * 2) * 0.26 + r.warp * 0.54) * motion;
    const cx = w * (0.5 - 0.045 * p.carve),
      cy = h * (0.417 + 0.055 * (p.air > 0));
    this.drift += dt * (0.065 + 0.78 * v);
    for (let i = 0; i < this.snow.length; i++) {
      const m = this.snow[i],
        u = (m.z + this.drift * (0.73 + m.size * 0.39)) % 1;
      let a = 1 / (1.22 - u);
      let x = cx + (m.x + 0.16 * Math.sin(now * 0.31 + m.y * 6)) * 0.56 * w * a;
      let y = cy + (m.y + 0.28 * Math.sin(now * 0.83 + m.x * 5)) * h * 0.63 * a;
      if (x < 0 || x > w || y < 0 || y > h || (y > h * 0.78 && m.size < 0.8)) continue;
      g.fillStyle = 'rgba(255,255,255,' + clamp(u * 4) * clamp((1 - u) * 8) * 0.83 + ')';
      let sz = 0.51 + m.size * h * 0.00096 * a;
      g.beginPath();
      g.ellipse(x, y, sz * (0.91 + v * u * 1.6), sz * 0.72, Math.atan2(y - cy, x - cx), 0, TAU);
      g.fill();
    }
    if (r.me.bump > 0.05 && motion > 0.2) {
      const side = -r.me.bumpSide;
      g.save();
      const k = Math.min(w, h) * 0.14;
      g.translate(w * 0.5 + side * k * 0.53, h * 0.627);
      for (let j = 0; j < 11; j++) {
        const b = (j / 11) * TAU + now * 1.36,
          dist = k * (1.28 - p.bump * 0.64);
        g.save();
        g.translate(Math.cos(b) * dist, Math.sin(b) * dist * 0.71);
        g.rotate(b);
        g.scale(k * 0.115 * p.bump, k * 0.115 * p.bump);
        g.fillStyle = j % 2 ? '#ffbe18' : '#fff';
        g.beginPath();
        g.moveTo(-2, 0);
        g.lineTo(-0.08, 0.35);
        g.lineTo(0.5, 1.45);
        g.lineTo(0.76, 0.21);
        g.lineTo(2.6, 0);
        g.lineTo(0.5, -0.31);
        g.lineTo(0.18, -1);
        g.lineTo(-0.08, -0.35);
        g.fill();
        g.restore();
      }
      g.restore();
    }
    if (v > 0.46 && intensity > 0.053) {
      const len = this.streaks.length;
      g.lineCap = 'round';
      for (let i = 0; i < len; i++) {
        const m = this.streaks[i],
          u = (m.p + this.drift * (1.91 + m.k * 0.84)) % 1;
        const k = m.a,
          dx = Math.cos(k) * w * 0.7,
          dy = Math.sin(k) * h * 0.7;
        const rad = 0.49 + u * 0.62;
        const x = cx + dx * rad,
          y = cy + dy * rad;
        if (x > w * 1.3 || x < -w * 0.3 || y < -h * 0.3 || y > h * 1.3) continue;
        const dist = (0.023 + 0.14 * m.k + 0.073 * speed + 0.082 * gold) * (0.76 + v * 0.38) * rad;
        g.lineWidth = 0.42 + m.k * h * 0.00203;
        g.globalAlpha = intensity * (m.bright ? 0.91 : 0.41) * Math.sin(Math.PI * u);
        g.strokeStyle = m.bright && speed > 0.4 ? (p.rush ? '#ffcb08' : '#32efff') : '#fff';
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - dx * dist, y - dy * dist);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    if (speed > 0.04 || r.warp > 0.05) {
      g.globalAlpha = clamp(0.7 * speed + r.warp) * motion;
      g.drawImage(this.glow[p.rush ? 1 : 0], 0, 0, w, h);
      g.globalAlpha = 1;
    }
    for (const f of this.flash) {
      f.age += dt;
      const a = f.age / 0.31;
      if (a >= 1) continue;
      g.globalAlpha = clamp(1 - a) * 0.94;
      for (let i = 0; i < 11; i += 2) {
        const phi = (i * TAU) / 11,
          rad = (0.068 + a * 0.117) * Math.min(w * 1.1, h),
          sz = (1 - a) * h * 0.0058;
        const x = f.x * w + Math.cos(phi) * rad,
          y = 0.626 * h + Math.sin(phi) * rad * 0.74;
        g.fillStyle = i % 2 ? '#ffcd03' : '#fff793';
        g.beginPath();
        g.moveTo(x - sz, y);
        g.lineTo(x, y - sz * 1.8);
        g.lineTo(x + sz, y);
        g.lineTo(x, y + sz * 1.8);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    if (this.flash.length) this.flash = this.flash.filter((a) => a.age < 0.31);
    if (r.finishPlace === 1 && this.game.settings.motion && r.finishTime < 1.75) {
      const size = Math.min(w * 1.2, h);
      for (const piece of this.confetti) {
        const t = r.finishTime - piece.delay;
        if (t <= 0) continue;
        const x = (piece.side ? 1 - piece.x * t : piece.x * t) * w;
        const y = (0.81 - piece.lift * t + 1.73 * t * t) * h;
        if (y < 0 || y > h) continue;
        const a = piece.turn + piece.spin * t,
          b = piece.size * size;
        const d = Math.max(0.1, Math.abs(Math.cos(a * 1.19)));
        g.globalAlpha = clamp(1.85 - t) * 0.95;
        g.fillStyle = piece.color;
        const c = Math.cos(a),
          s = Math.sin(a);
        g.setTransform(c, s, -s, c, x, y);
        g.fillRect(-b * 0.5, -b * d, b, 2 * b * d);
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
    }
  }
}
