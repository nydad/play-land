import { BankCue } from './carve.js';
import { ghostDistance } from './ghost.js';
import { approaches, nextMove } from './formation.js';
import { forecast, inWindow } from './approach.js';
import { goal, TARGET, count, personal, nextSpan, passes } from './challenges.js';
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
export function badges(id, mask, details = true, complete = false) {
  const n = passes(id);
  const labels = ['아치 ' + n + '회', '근접 ' + goal(id) + ' m', '착륙 ' + TARGET + ' m'];
  return (
    '<div class="ribbons' +
    (details ? '' : ' tiny') +
    (complete ? ' ace' : '') +
    '" aria-label="도전 ' +
    count(mask) +
    ' / 3">' +
    ['vault', 'skim', 'precision']
      .map(
        (name, i) =>
          '<div class="' +
          (mask & (1 << i) ? 'won' : '') +
          '"><i>' +
          icon(name) +
          '</i>' +
          (details ? labels[i] : '') +
          '</div>',
      )
      .join('') +
    '</div>'
  );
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
    this.gatePoint = {};
    this.prediction = {};
    this.projected = {};
    this.fp = {};
    this.movement = {};
    this.bankCue = new BankCue();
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
    const record = personal(w.theme);
    this.lastBest = record.speed;
    this.flareTip = false;
    this.lastChance = false;
    this.stalled = false;
    this.lastPhase = '';
    $('hud').dataset.phase = mode === 'ready' ? 'ready' : 'exit';
    $('hud').classList.remove('low');
    this.world = w;
    this.cadence = 0;
    this.input = input;
    this.sync(opt);
    $('takeoff').hidden = !!this.run || mode !== 'ready';
    $('deploy').hidden = true;
    this.markerVisible = false;
    this.readyToOpen = false;
    this.bankCue.reset();
    this.stickHelp = '';
    $('nudge').hidden = $('split').hidden = true;
    this.lastZ = null;
    this.redoUntil = 0;
    this.redoTime = null;
    this.nextForecast = -1;
    this.hasForecast = false;
    this.pullPrompt = false;
    const ready = mode === 'ready';
    for (const n of ['another', 'nav-gate', 'fpm', 'guide-stick', 'pace', 'proximity', 'prediction', 'drift'])
      $(n).hidden = true;
    $('guide').hidden = !!this.run || !ready || !w.guide;
    $('ghost').hidden = !ready || !this.best;
    $('section').hidden = !w.spans?.length;
    $('goals').hidden = !ready || !opt.challenges;
    if (ready) {
      $('arch-best').hidden = !record.speed;
      if (record.speed) set('arch-best', '최고 ' + Math.round(this.lastBest * 3.6) + ' km/h');
      $('goals').innerHTML = badges(w.theme, record.mask, true, record.perfect);
    }
    $('skim-limit').textContent = ' / ' + goal(w.theme) + ' m';
    $('aim').hidden = true;
    $('way').hidden = true;
    $('tape').hidden = mode !== 'replay';
    $('edge-name').textContent = w.site.name;
    $('edge-alt').textContent = comma(w.site.altitude) + ' m';
    const wind = w.wind(0, w.exit.y, -174, 0);
    $('edge-wind').innerHTML = icon('wind') + Math.hypot(wind.x, wind.z).toFixed(1) + ' m/s';
    const back = mode === 'replay';
    $('pause').innerHTML = icon(back ? 'close' : 'pause');
    $('pause').setAttribute('aria-label', back ? '리플레이 닫기' : '일시정지');
    set('velocity', 0);
    set('timer', '00:00');
    set('clearance', 1);
    $('surface').hidden = true;
    $('height-readout').firstElementChild.hidden = false;
    set('sink', '0');
    set('msl', comma(w.exit.y));
    set('glide', '–');
    $('meter').textContent = '';
  }
  showTrack(best, chasing) {
    this.best = best;
    this.chasing = !!best && chasing;
    $('ghost').setAttribute('aria-pressed', String(this.chasing));
    $('ghost').hidden = !best || $('guide').hidden;
    $('split').hidden = true;
    if (best) set('ghost-name', '내 기록 · ' + km(best.near));
  }
  sync(opt) {
    $('hud').dataset.view = opt.first ? 'first' : 'quarter';
    $('hud').classList.toggle('clean', !opt.hud);
    $('camera').setAttribute('aria-label', opt.first ? '쿼터뷰로 전환' : '1인칭으로 전환');
    $('camera').innerHTML = icon(opt.first ? 'perspective' : 'pilot');
    $('toggle').setAttribute('aria-pressed', String(opt.hud));
    $('meter').hidden = !opt.fps;
    $('guide').setAttribute('aria-pressed', String(opt.guide && !this.chasing));
    set('wingman', opt.guide || this.chasing ? '선도 비행' : '단독 비행');
    if (this.input) {
      $('goals').hidden = !opt.challenges;
      const device = this.input.touched ? '왼쪽 스틱' : '방향키';
      const tip =
        $('launch-actions').classList.contains('approach') && this.world ? this.world.site.name + ' ·' : device;
      set('launch-tip', tip + (opt.reverse ? ' 아래로 급강하 · 위로 상승' : ' 위로 급강하 · 아래로 상승'));
    }
    this.stickHelp = null;
    if (!opt.hud || !opt.challenges)
      for (const n of [
        'another',
        'nav-gate',
        'fpm',
        'guide-stick',
        'proximity',
        'prediction',
        'drift',
        'nudge',
        'split',
      ])
        $(n).hidden = true;
  }
  event(e, opt) {
    if (e.type === 'pass' && opt?.challenges && opt.hud) {
      const part = e.total > 1 ? ' ' + e.passes + ' / ' + e.total : '';
      const pb = this.lastBest > 0 && e.speed >= this.lastBest + 0.28 ? '  ·  최고 기록' : '';
      this.notify('아치 통과' + part + '  ·  ' + Math.round(e.speed * 3.6) + ' km/h' + pb, 2, 'pass');
    } else if (e.type === 'goal' && opt?.hud && !(this.time > 0 && this.message?.startsWith('아치 통과')))
      this.notify('근접 비행 ' + e.length + ' m 달성', 1.65, 'pass');
    else if (e.type === 'record' && opt?.hud && this.time <= 0) this.notify('근접 비행 개인 기록 돌파', 1.5, 'pass');
    else if (e.type === 'line' && opt?.hud && this.time <= 0 && e.gap)
      this.notify((e.side < 0 ? '왼쪽' : '오른쪽') + ' 근접 비행  ·  ' + e.gap.toFixed(1) + ' m', 1.35, 'calm');
    else if (e.type === 'line' && opt?.hud && this.time <= 0 && e.length >= 95)
      this.notify('연속 근접 비행  ' + Math.round(e.length) + ' m', 1.25, 'calm');
    else if (e.type === 'deploy' && e.auto) this.notify('낙하산 자동 전개', 1.85);
    else if (text[e.type])
      this.notify(text[e.type], e.type === 'canopy' ? 2.8 : 1.75, e.type === 'stall' ? 'warn' : '');
  }
  update(f, c, opt, dt, metrics, mode, now) {
    const replay = mode === 'replay',
      ready = f.phase === 'ready';
    const lz = this.world.lz;
    if (this.time > 0 && (this.time -= dt) <= 0) $('beacon').hidden = true;
    if (ready || (this.run && mode === 'ready')) return;
    visible($('pace'), mode === 'flying' && f.phase === 'canopy' && f.clearance > 24);
    if (this.run) {
      if (!replay && c && opt.hud) this.section(f, c, opt, now);
    } else if (opt.hud && opt.challenges && mode !== 'benchmark' && c) this.challenge(f, c, opt, replay, now);
    if (!replay && f.phase === 'flight' && f.clearance > 10 && f.y - lz.y < 260 && !this.lastChance) {
      this.lastChance = true;
      this.readyToOpen = !!f.passes && f.clearance > 160 && f.vertical < 23 && (opt.guide || this.chasing);
      this.notify(
        opt.autoDeploy ? '평지에서 낙하산 자동 전개' : this.readyToOpen ? '낙하산 전개 준비' : '낙하산을 전개하세요',
        2.7,
        opt.autoDeploy ? '' : 'warn',
      );
    }
    if (
      !replay &&
      !this.pullPrompt &&
      !opt.autoDeploy &&
      f.phase === 'flight' &&
      (opt.guide || this.chasing) &&
      opt.hud &&
      (inWindow(f) || (this.readyToOpen && (f.clearance < 108 || f.vertical > 25)))
    ) {
      this.pullPrompt = true;
      this.notify('지금 낙하산 전개', 1.25, 'pass');
    }
    if (!replay && f.phase === 'canopy' && f.clearance < 12 && !this.flareTip) {
      this.flareTip = true;
      this.notify(opt.reverse ? '위로 밀어 감속' : '아래로 당겨 감속', 2.4, 'calm');
    }
    if (f.phase !== this.lastPhase) {
      $('hud').dataset.phase = f.phase;
      $('deploy').hidden = !!this.run || replay || f.phase !== 'flight';
      this.lastPhase = f.phase;
    }
    if (now - this.stamp > 63 || this.stamp === 0) {
      $('deploy').classList.toggle(
        'now',
        !opt.autoDeploy && (this.pullPrompt || f.y - lz.y < (this.readyToOpen ? 110 : 225)),
      );
      this.stamp = now;
      if (!opt.hud) return;
      // The cavern floor is solid geometry far above the valley floor.
      // When a nearby surface is in range show the shortest measured gap,
      // not the hundreds of metres of empty space below the rock.
      const gap = this.run?.line.id === 'mesa' && f.terrainDistance < 32;
      visible($('surface'), gap);
      visible($('height-readout').firstElementChild, !gap);
      const height = Math.max(0, gap ? f.terrainDistance : f.clearance);
      set('velocity', Math.round(f.v * 3.6));
      set('clearance', height < 10 || gap ? height.toFixed(1) : comma(height));
      set('sink', Math.abs(f.vertical).toFixed(1));
      $('vsi').classList.toggle('up', f.vertical < -0.2);
      set('glide', f.vertical > 0.8 ? Math.min(f.glide, 99).toFixed(1) : '–');
      set('msl', comma(f.y));
      set('timer', duration(Math.max(0, f.time - (this.run?.line.start || 0))));
      $('hud').classList.toggle('low', height < 20);
      const heading = degree(f.yaw);
      set('bearing', String(Math.round(heading) % 360).padStart(3, '0') + '°');
      $('ticks').style.transform = 'translate3d(' + ((-heading % 30) * 2 - 13) + 'px,0,0)';
    }
    if (!opt.hud || !c || this.run) return;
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
  approach(f, c) {
    const out = this.prediction;
    if (f.time >= this.nextForecast) {
      this.nextForecast = f.time + 0.14;
      this.hasForecast = forecast(f, out);
      if (this.hasForecast) {
        const near = out.error <= TARGET;
        $('drift').classList.toggle('inside', near);
        $('prediction').classList.toggle('inside', near);
        set('miss', Math.round(out.error) + ' m');
      }
    }
    visible($('drift'), this.hasForecast);
    if (!this.hasForecast) {
      visible($('prediction'), false);
      return;
    }
    const p = project(c, out.x, out.y + 0.4, out.z, innerWidth, innerHeight, this.projected);
    const on = p.d > 1 && p.x > 12 && p.x < innerWidth - 12 && p.y > 70 && p.y < innerHeight - 35;
    visible($('prediction'), on);
    if (on) $('prediction').style.transform = 'translate3d(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px,0)';
  }
  challenge(f, c, opt, replay, now) {
    if (!replay && f.phase === 'canopy' && f.phaseTime > 0.35) this.approach(f, c);
    else {
      visible($('prediction'), false);
      visible($('drift'), false);
    }
    const flying = f.phase === 'flight' && f.time > 2;
    // A high crossing is always a valid way to fly. Offer a brief, optional
    // second attempt from the run-in, with the same energy and wind as before.
    if (!replay && flying && this.lastZ !== null && f.z < this.lastZ && this.lastZ - f.z < 18) {
      for (const arch of f.world.spans ?? []) {
        const back = arch.z - arch.depth * 0.5 - 2;
        if (
          this.lastZ <= back ||
          f.z > back ||
          f.passMask & (1 << arch.id) ||
          f.y < arch.y ||
          Math.abs(f.x - arch.x) > arch.half + 20
        )
          continue;
        this.redoTime = clamp(approaches[f.world.theme][arch.id][0] - 3, f.time - 9, f.time - 5);
        this.redoUntil = f.time + 3.6;
      }
    }
    this.lastZ = f.z;
    const again = flying && !replay && f.time < this.redoUntil;
    visible($('another'), again);
    if (again)
      $('another').lastElementChild.style.transform = 'scaleX(' + ((this.redoUntil - f.time) / 3.6).toFixed(3) + ')';
    const b = flying ? nextSpan(f) : null;
    const dist = b ? f.z - b.z : Infinity;
    const show = flying && !replay && dist < 465 && dist > 75;
    const marker = $('nav-gate');
    if (show) {
      const p = project(c, b.x, b.y - 15, b.z, innerWidth, innerHeight, this.gatePoint);
      const visibleNow = p.d > 5 && p.x > 30 && p.x < innerWidth - 30 && p.y > 95 && p.y < innerHeight - 80;
      visible(marker, visibleNow);
      if (visibleNow) {
        marker.style.transform = 'translate3d(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px,0)';
        marker.style.opacity = String(clamp((dist - 75) / 80));
        if (this.stamp === 0 || now - this.stamp > 63) set('arch-dist', Math.round(dist / 5) * 5 + ' m');
      }
    } else visible(marker, false);
    const steer = flying && dist < 395 && dist > 9 && !replay;
    if (steer) {
      const step = dist / Math.max(0.01, -f.vz);
      const p = project(c, f.x + f.vx * step, f.y + f.vy * step, b.z, innerWidth, innerHeight, this.fp);
      const on = p.d > 3 && p.x > 15 && p.x < innerWidth - 15 && p.y > 58 && p.y < innerHeight - 55;
      visible($('fpm'), on);
      if (on) $('fpm').style.transform = 'translate3d(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px,0)';
    } else visible($('fpm'), false);
    const showNear = flying && !replay;
    visible($('proximity'), showNear);
    if (showNear && (!this.stamp || now - this.stamp > 63)) {
      const near = f.terrainDistance <= 10;
      $('proximity').classList.toggle('active', near);
      const ratio = clamp(f.nearDistance / goal(f.world.theme));
      $('proximity').classList.toggle('complete', ratio >= 1);
      $('gap-bar').firstElementChild.style.transform = 'scaleX(' + ratio.toFixed(3) + ')';
      const side = f.terrainSide < -0.62 ? '← ' : f.terrainSide > 0.62 ? '→ ' : '';
      set('slip-tag', near ? side + f.terrainDistance.toFixed(1) + ' m' : '근접');
      set('skimmed', Math.floor(f.nearDistance));
      visible($('split'), this.chasing);
      if (this.chasing) {
        const diff = Math.round(f.nearDistance - ghostDistance(this.best, f.time));
        set('difference', (diff > 0 ? '+' : '') + diff + ' m');
        $('split').classList.toggle('ahead', diff >= 0);
      }
    }
    // Only show these on the actual approach. Once the player banks away,
    // a fixed timing would tell them to dive at the side of a cliff.
    let advice = '',
      remain = 0;
    if (!replay && flying && opt.guide && !this.chasing && f.world.guide && Math.abs(f.yaw) < 0.35) {
      const cue = nextMove(f.world, f.time, this.movement);
      if (cue && Math.abs(f.x - cue.x) < 28 && Math.abs(f.y - cue.y) < 32 && Math.abs(f.z - cue.z) < 25) {
        advice = cue.action;
        remain = cue.remaining;
      } else if (!cue) {
        advice = this.bankCue.update(f, this.input);
        remain = this.bankCue.remaining;
      }
    }
    this.stickAdvice(advice, remain, opt);
  }
  section(f, c, opt, now) {
    const r = this.run,
      line = r.line,
      n = -f.z;
    this.stickAdvice(r.advice, r.remaining, opt);
    const dive = line.id === 'mesa';
    const refresh = !this.stamp || now - this.stamp > 63;
    // Project a small distance tag onto the relevant face. It disappears
    // before contact so the opening and both wingtips stay unobstructed.
    let visibleGate = false;
    if ((line.id === 'towers' || dive) && !r.done) {
      const west = n > 2106;
      const east = dive ? -14 : west ? -33 : -0.5;
      const height = dive ? 1576 : west ? 1199 : 1299;
      const d = dive ? 1320 : west ? 2304 : 2029;
      const dist = d - n;
      if (dist > 42) {
        const p = project(c, east, height, -d, innerWidth, innerHeight, this.gatePoint);
        visibleGate = p.d > 5 && p.x > 42 && p.x < innerWidth - 42 && p.y > 145 && p.y < innerHeight - 35;
        if (visibleGate) {
          const tag = $('nav-gate');
          tag.style.transform = 'translate3d(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px,0)';
          tag.style.opacity = String(clamp((dist - 42) / 40));
          if (refresh) set('arch-dist', Math.round(dist / 5) * 5 + ' m');
        }
      }
    }
    visible($('nav-gate'), visibleGate);
    if (!refresh) return;
    const track = $('line-course');
    const m = (length) => Math.floor(length) + '/' + line.goal + ' m';
    set('line-count-a', dive ? Math.floor(r.peak) + ' km/h' : m(r.right));
    set('line-count-b', dive ? (r.left ? '통과' : r.right ? '진입' : '대기') : m(r.left));
    $('line-count-a').parentElement.classList.toggle('hit', !!r.markA);
    $('line-count-b').parentElement.classList.toggle('hit', !!r.markB);
    const near = !dive && f.terrainDistance <= 10 && !r.done;
    const range = $('line-range');
    const dir = f.terrainSide > 0.58 ? '오른쪽 ' : f.terrainSide < -0.58 ? '왼쪽 ' : '';
    range.classList.toggle('close', near);
    set(
      'line-range',
      near ? dir + f.terrainDistance.toFixed(1) + ' m' : Math.max(0, Math.round(line.finish - n)) + ' m 남음',
    );
    track.firstElementChild.style.transform =
      'scaleX(' + clamp((n - r.entry) / (line.finish - r.entry)).toFixed(3) + ')';
  }
  stickAdvice(advice, remain, opt) {
    if (advice !== this.stickHelp) {
      this.stickHelp = advice;
      $('guide-stick').hidden = !advice;
      const side = advice === 'left' || advice === 'right';
      $('nudge').hidden = !side;
      if (side) $('nudge').dataset.side = advice;
      const touch = this.input?.analog ?? this.input?.touched;
      const hint = {
        ready: '급강하 준비',
        up: '끝까지 밀기',
        down: '끝까지 당기기',
        release: '놓기',
        bank: this.run ? '선회 준비' : touch ? '스틱 절반만' : '짧게 선회',
        left: touch ? '왼쪽 절반만' : '왼쪽 짧게',
        right: touch ? '오른쪽 절반만' : '오른쪽 짧게',
      };
      if (advice) {
        $('guide-stick').dataset.action =
          opt.reverse && ['down', 'up'].includes(advice) ? (advice === 'up' ? 'down' : 'up') : advice;
        set('move-advice', hint[$('guide-stick').dataset.action]);
      }
    }
    if (advice) $('cue-time').style.transform = 'scaleX(' + remain.toFixed(3) + ')';
  }
  stats(metrics, now) {
    if ($('meter').hidden || now - this.cadence < 500) return;
    this.cadence = now;
    const stat = metrics.summary();
    if (stat.count > 5) set('meter', stat.hz.toFixed(1) + ' FPS · P95 ' + stat.p95.toFixed(1) + ' ms');
  }
}
