import { project } from '../flight/spatial.js';
import { clamp } from '../math.js';
import { icon } from './icons.js';
export const $ = (name) => document.getElementById(name);
export const comma = (value) => Math.round(value).toLocaleString('en-US');
export const two = (x) => String(x).padStart(2, '0');
export const duration = (time) => two(Math.floor(time / 60)) + ':' + two(Math.floor(time % 60));
export const km = (d) => (d >= 1000 ? (d / 1000).toFixed(2) + ' km' : Math.round(d) + ' m');
export const degree = (a) => ((((a * 180) / Math.PI) % 360) + 360) % 360;
const visible = (el, on) => {
  if (el.hidden === on) el.hidden = !on;
};
const set = (name, v) => {
  const el = $(name),
    s = String(v);
  if (el.textContent !== s) el.textContent = s;
};
function rotary(el, degs) {
  el.style.transform = 'rotate(' + degs.toFixed(1) + 'deg)';
}
const text = {
  exit: '',
  flight: '',
  stall: '실속  ·  스틱을 중립으로',
  recover: '기류 회복',
  deploy: '낙하산 전개',
  canopy: '좌우로 착지 지점 조정',
  crash: '',
  landed: '',
};
export class Instruments {
  constructor() {
    this.p = {};
    this.time = 0;
    this.message = '';
    this.stamp = 0;
    this.stalled = false;
  }
  notify(msg, seconds = 1.7, type = '') {
    const node = $('beacon');
    node.hidden = !msg;
    node.textContent = msg;
    node.className = type;
    this.message = msg;
    this.time = msg ? seconds : 0;
  }
  reset(w, opt, mode, input) {
    this.notify('');
    this.stamp = 0;
    this.flareTip = false;
    this.lastChance = false;
    this.mid = false;
    this.stalled = false;
    this.lastPhase = '';
    $('hud').dataset.phase = mode === 'ready' ? 'ready' : 'exit';
    $('hud').classList.remove('low');
    this.world = w;
    this.cadence = 0;
    this.sync(opt);
    $('takeoff').hidden = mode !== 'ready';
    $('deploy').hidden = true;
    this.markerVisible = false;
    $('aim').hidden = true;
    $('way').hidden = true;
    $('tape').hidden = mode !== 'replay';
    $('edge-name').textContent = w.site.name;
    $('edge-alt').textContent = comma(w.site.altitude) + ' m';
    const wind = w.wind(0, w.exit.y, -174, 0);
    $('edge-wind').innerHTML = icon('wind') + Math.hypot(wind.x, wind.z).toFixed(1) + ' m/s';
    const d = input.touched ? '왼쪽 스틱' : '방향키';
    $('launch-tip').textContent = d + (opt.reverse ? ' 아래로 급강하 · 위로 상승' : ' 위로 급강하 · 아래로 상승');
    const back = mode === 'replay';
    $('pause').innerHTML = icon(back ? 'close' : 'pause');
    $('pause').setAttribute('aria-label', back ? '리플레이 닫기' : '일시정지');
    set('velocity', 0);
    set('timer', '00:00');
    set('clearance', 1);
    set('sink', '0');
    set('msl', comma(w.exit.y));
    set('glide', '–');
    $('meter').textContent = '';
  }
  sync(opt) {
    $('hud').dataset.view = opt.first ? 'first' : 'quarter';
    $('hud').classList.toggle('clean', !opt.hud);
    $('camera').setAttribute('aria-label', opt.first ? '쿼터뷰로 전환' : '1인칭으로 전환');
    $('camera').innerHTML = icon(opt.first ? 'perspective' : 'pilot');
    $('toggle').setAttribute('aria-pressed', String(opt.hud));
    $('meter').hidden = !opt.fps;
  }
  event(e) {
    if (e.type === 'deploy' && e.auto) this.notify('낙하산 자동 전개', 1.85);
    else if (text[e.type])
      this.notify(text[e.type], e.type === 'canopy' ? 2.8 : 1.75, e.type === 'stall' ? 'warn' : '');
  }
  update(f, c, opt, dt, metrics, mode, now) {
    const replay = mode === 'replay',
      ready = f.phase === 'ready';
    const lz = this.world.lz;
    if (this.time > 0 && (this.time -= dt) <= 0) $('beacon').hidden = true;
    if (ready) return;
    if (!replay && f.phase === 'flight' && f.clearance > 10 && f.y - lz.y < 260 && !this.lastChance) {
      this.lastChance = true;
      this.notify(
        opt.autoDeploy ? '평지에서 낙하산 자동 전개' : '낙하산을 전개하세요',
        2.7,
        opt.autoDeploy ? '' : 'warn',
      );
    }
    if (!replay && f.phase === 'canopy' && f.clearance < 12 && !this.flareTip) {
      this.flareTip = true;
      this.notify(opt.reverse ? '위로 밀어 감속' : '아래로 당겨 감속', 2.4, 'calm');
    }
    if (f.phase !== this.lastPhase) {
      $('hud').dataset.phase = f.phase;
      $('deploy').hidden = replay || f.phase !== 'flight';
      this.lastPhase = f.phase;
    }
    if (now - this.stamp > 63 || this.stamp === 0) {
      $('deploy').classList.toggle('now', !opt.autoDeploy && f.y - lz.y < 225);
      this.stamp = now;
      if (!opt.hud) return;
      const height = Math.max(0, f.clearance);
      set('velocity', Math.round(f.v * 3.6));
      set('clearance', height < 10 ? height.toFixed(1) : comma(height));
      set('sink', Math.abs(f.vertical).toFixed(1));
      $('vsi').classList.toggle('up', f.vertical < -0.2);
      set('glide', f.vertical > 0.8 ? Math.min(f.glide, 99).toFixed(1) : '–');
      set('msl', comma(f.y));
      set('timer', duration(f.time));
      $('hud').classList.toggle('low', height < 20);
      const heading = degree(f.yaw);
      set('bearing', String(Math.round(heading) % 360).padStart(3, '0') + '°');
      $('ticks').style.transform = 'translate3d(' + ((-heading % 30) * 2 - 13) + 'px,0,0)';
    }
    if (!opt.hud || !c) return;
    // The optional ground reference is projected onto the actual LZ when
    // approaching the valley. Looking away leaves only a bearing indicator.
    const show = f.opening > 0.35 || f.y - lz.y < 315;
    if (!show) {
      if (this.markerVisible) {
        visible($('aim'), false);
        visible($('way'), false);
        this.markerVisible = false;
      }
      return;
    }
    this.markerVisible = true;
    const p = project(c, lz.x, lz.y + 2, lz.z, innerWidth, innerHeight, this.p);
    const target =
      p.d > 2 && p.x > 38 && p.x < innerWidth - 38 && p.y > 89 && p.y < innerHeight - 36 && f.clearance > 13;
    const range = Math.hypot(lz.x - f.x, lz.z - f.z);
    visible($('aim'), target);
    if (target) {
      $('aim').style.transform = 'translate3d(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px,0)';
      set('range', km(range));
    }
    const way = !target && range > 35 && f.clearance > 10;
    visible($('way'), way);
    if (way) {
      const el = $('way');
      const str = km(range);
      if (el.lastElementChild.textContent !== str) el.lastElementChild.textContent = str;
      rotary(el.firstElementChild, degree(Math.atan2(lz.x - f.x, f.z - lz.z) - c.yaw));
    }
  }
  stats(metrics, now) {
    if ($('meter').hidden || now - this.cadence < 500) return;
    this.cadence = now;
    const stat = metrics.summary();
    if (stat.count > 5) set('meter', stat.hz.toFixed(1) + ' FPS · P95 ' + stat.p95.toFixed(1) + ' ms');
  }
}
