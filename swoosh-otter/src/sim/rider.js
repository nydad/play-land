// 썰매 탄 한 명(슝달이도, 맞수들도 같은 몸). 한 번에 dt초씩 나아간다(보통 1/60초).
// input: { du: 끈 만큼 옆으로(미터), axis: 키보드 -1~1, uAbs: 봇이 정한 목표 자리, tap: 이번 틱에 톡 눌렀나 }
// 땅에서 톡 = 깡충(울타리·통나무를 넘는다), 높이 날 때 톡 = 공중제비(다 돌고 내리면 슝!)
// 땅이 발밑에서 꺼지면(언덕 끝, 지붕 끝) 저절로 난다. 물·골목에 빠지면 건너편에서 다시 나온다.
import {
  FLIP_BOOST, G_AIR, GOLD_CAP, OBST, PAD_BOOST, PAD_KICK, PAD_TIME, PLAYER, SPEED_CAP, SURF_INFO, ZONE,
} from './constants.js';
import { clamp } from './rng.js';

const TAU = Math.PI * 2;
const G_STICK = 44; // 땅에 붙어 있으려는 힘: 이보다 땅이 빨리 꺼지면 뜬다
const HOP_V = 5.4;
const STEP_UP = 0.55; // 이만큼까지는 턱을 올라탄다
const R = PLAYER.radius;
const near = [];

export const moverU = (o, t) => o.u + o.mover.amp * Math.sin((t * TAU) / o.mover.period + o.mover.phase);

// 기준 속도(평지·눈 기준)에 내리막·바닥을 더한 목표 속도
export function targetSpeed(base, surf, grade) {
  return base * SURF_INFO[surf].speed + clamp((grade - 0.12) * 24, -5, 7);
}

const SNAP_KEYS = ['s', 'u', 'y', 'v', 'vU', 'vy', 'air', 'airT', 'uTarget', 'flipAngle', 'flipTarget', 'state', 'downT', 'ghostT',
  'boostT', 'hopCool', 'padHold', 'lastPad', 't', 'surf', 'onBlock', 'crashes', 'falls', 'pads', 'flipsTotal', 'lean', 'hoverT', 'finishT', 'mult', 'combo', 'comboT'];

export class Rider {
  // opts: { id, magnet, startBoost, padPower, flipPower, pace, collect(조개를 줍나) , broken(같이 쓰는 부서진 것 목록) }
  constructor(course, opts = {}) {
    this.c = course;
    this.opts = { magnet: 0, startBoost: 0, padPower: 1, flipPower: 1, pace: 1, collect: true, ...opts };
    this.id = this.opts.id ?? 0;
    this.t = 0;
    this.events = [];
    this.dry = false;
    this.taken = this.opts.collect ? new Uint8Array(course.shells.length) : null;
    this.broken = this.opts.broken || new Set();
    this.shells = 0;
    this.flipsTotal = 0;
    this.crashes = 0;
    this.falls = 0;
    this.pads = 0;
    this.combo = 0;
    this.comboT = 0;
    this.paceMul = 1; // 경주가 정한다(뒤처진 맞수는 조금 빠르게)
    this.draft = 0; // 앞 사람 바로 뒤(바람막이)
    this.finishT = 0;
    this.mult = 0;
    this.place = 0;
    const st = course.start || { s: 4, u: 0 };
    this.placeAt(st.s, this.opts.u ?? st.u ?? 0);
    this.v = 0;
    this.state = 'ready'; // ready → ride ⇄ (crash | fall) → done
  }
  placeAt(s, u) {
    this.s = s;
    this.u = u;
    this.uTarget = u;
    this.vU = 0;
    this.y = this.c.groundAt(s, u);
    this.vy = 0;
    this.air = false;
    this.airT = 0;
    this.hoverT = 0;
    this.flipAngle = 0;
    this.flipTarget = 0;
    this.boostT = 0;
    this.hopCool = 0;
    this.ghostT = 0;
    this.downT = 0;
    this.padHold = false;
    this.lastPad = null;
    this.lean = 0;
    this.surf = this.c.surfAt(s, u);
    this.onBlock = this.c.hitBlock;
  }
  emit(type, extra) {
    if (this.dry) return;
    this.events.push({ type, s: this.s, u: this.u, y: this.y, rider: this, ...extra });
  }
  get progress() { return clamp(this.s / (this.c.finish?.line ?? this.c.length), 0, 1); }
  get riding() { return this.state === 'ride'; }
  get finished() { return this.finishT > 0; }
  get height() { return this.y - this.c.groundAt(this.s, this.u); }

  snapshot(out = {}) {
    for (const k of SNAP_KEYS) out[k] = this[k];
    return out;
  }
  restore(snap) {
    for (const k of SNAP_KEYS) this[k] = snap[k];
  }

  // 출발(perfect: 출발 신호에 딱 맞춰 눌렀다)
  go(perfect = false) {
    if (this.state !== 'ready') return;
    this.state = 'ride';
    this.v = this.c.base * 0.55;
    const extra = this.opts.startBoost || 0;
    if (perfect || extra > 0) {
      this.v += perfect ? PAD_KICK : PAD_KICK * 0.5;
      this.boostT = (perfect ? 1.1 : 0) + extra;
      this.emit('boost', { perfect });
    }
  }

  step(dt, input = {}) {
    this.t += dt;
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0;
    switch (this.state) {
      case 'ready': return;
      case 'done': return this.stepDone(dt);
      case 'crash': return this.stepCrash(dt);
      case 'fall': return this.stepFall(dt);
      default: return this.stepRide(dt, input);
    }
  }

  stepRide(dt, input) {
    const c = this.c;
    const surfInfo = SURF_INFO[this.surf];
    // ── 옆으로: 목표 자리를 손가락이 정하고, 썰매는 바닥이 미끄러운 만큼 늦게 따라간다
    const W = c.halfWidth(this.s);
    if (input.uAbs !== undefined) this.uTarget = input.uAbs;
    this.uTarget += (input.du || 0) + (input.axis || 0) * 15 * dt;
    this.uTarget = clamp(this.uTarget, -W - 0.4, W + 0.4);
    const grip = this.air ? 0.1 : surfInfo.grip;
    const want = clamp((this.uTarget - this.u) * 7, -PLAYER.latMax, PLAYER.latMax);
    const rate = this.air ? 1.6 : 2.4 + 22 * grip * grip;
    this.vU += (want - this.vU) * Math.min(1, rate * dt);
    if (!this.air) {
      // 반파이프 벽·둔덕은 가운데로 밀고, 굽은 길은 바깥으로 민다
      if (!this.onBlock) {
        const side = c.sideSlope(this.s, this.u);
        this.vU -= side * 11 * dt;
      }
      const k = c.k[Math.floor(this.s)];
      this.vU -= this.v * this.v * k * 0.22 * dt * (1.4 - grip);
    }
    this.lean += (clamp(this.vU / 10, -1, 1) - this.lean) * Math.min(1, 9 * dt);

    // ── 앞으로
    const i = Math.min(c.n - 2, Math.floor(this.s));
    const grade = c.cliff[i] ? 0.12 : c.e[i] - c.e[i + 1];
    const base = c.base * (this.opts.pace || 1) * this.paceMul;
    let vt = targetSpeed(base, this.surf, grade) - Math.abs(this.vU) * 0.08 + this.draft * 2.4;
    if (this.boostT > 0) { this.boostT -= dt; vt += PAD_BOOST; }
    if (this.ghostT > 0) this.ghostT -= dt;
    if (this.hopCool > 0) this.hopCool -= dt;
    const runup = c.zone[i] === ZONE.RUNUP;
    if (!runup) this.padHold = false;
    if (!this.air) {
      if (this.padHold) {
        // 결승 도움닫기: 패드를 밟은 뒤로는 속도가 줄지 않는다(밟은 패드 수만큼 멀리 난다)
        const vb = targetSpeed(base, this.surf, grade);
        if (this.v < vb) this.v += (vb - this.v) * 0.9 * dt;
      } else this.v += (vt - this.v) * (this.v < vt ? 0.9 : 0.55) * dt;
    }
    const cap = targetSpeed(base, this.surf, 0.12) + (runup || this.s > (c.finish?.line ?? Infinity) ? GOLD_CAP : SPEED_CAP);
    this.v = clamp(this.v, 3, Math.min(PLAYER.vMax, cap));

    // ── 톡: 땅에서는 깡충, 높이 날 때는 공중제비
    if (input.tap) {
      if (!this.air && this.hopCool <= 0) {
        this.air = true;
        this.vy = Math.max(this.vy, 0) + HOP_V;
        this.airT = 0;
        this.hoverT = 0;
        this.hopCool = 0.3;
        this.emit('hop');
      } else if (this.air && this.flipTarget - this.flipAngle < TAU * 0.6 && this.height > 0.9) {
        this.flipTarget += TAU;
        this.emit('flip');
      }
    }

    // ── 움직이기
    const s0 = this.s;
    let s1 = s0 + this.v * dt;
    let u1 = this.u + this.vU * dt;
    const lim = W + 1.2;
    if (u1 > lim || u1 < -lim) {
      const side = Math.sign(u1);
      u1 = side * lim;
      if (side * this.vU > 4) this.emit('wall', { side });
      if (side * this.vU > 0) this.vU *= -0.25;
      this.uTarget = clamp(this.uTarget, -lim + 0.5, lim - 0.5);
    }
    let g1 = c.groundAt(s1, u1);
    let blk = c.hitBlock;
    if (!this.air) {
      // 걸음이 크면(봇의 굵은 미리보기) 가파른 점프대 끝도 한 걸음에 턱보다 높이 오른다:
      // 가운데를 재 봐서 반씩 매끈하게 오르면 턱이 아니라 비탈이다
      let slope = false;
      if (g1 > this.y + STEP_UP && g1 < this.y + STEP_UP * 2) {
        const gm = c.groundAt((s0 + s1) / 2, (this.u + u1) / 2);
        slope = gm - this.y <= STEP_UP && g1 - gm <= STEP_UP;
      }
      if (!slope && g1 > this.y + STEP_UP) {
        // 턱: 옆으로 막혔나(옆만 움직여 본다), 앞이 막혔나
        const gl = c.groundAt(s0, u1);
        if (gl > this.y + STEP_UP) {
          u1 = this.u;
          this.vU *= -0.3;
          g1 = c.groundAt(s1, u1);
          blk = c.hitBlock;
        }
        if (g1 > this.y + STEP_UP) return g1 > this.y + 2.5 ? this.fallIn('alley') : this.crash('wall');
      }
      const yb = this.y + this.vy * dt - 0.5 * G_STICK * dt * dt;
      if (g1 < yb - 0.03) {
        this.air = true;
        this.airT = 0;
        this.hoverT = 0;
        this.vy -= G_STICK * dt * 0.5;
        this.y = yb;
        this.emit('jump', { vy: this.vy, ramp: !!blk || this.vy > 3 });
      } else {
        // 턱(블록 가장자리)은 기울기가 아니다: 올라서도 위로 튀지 않는다
        const d = g1 - this.y;
        if (d > this.v * dt * 0.9) this.vy = Math.min(Math.max(this.vy, 0), this.v * 0.3);
        else this.vy = clamp(d / dt, -this.v * 1.2, this.v * 0.7);
        this.y = g1;
      }
    } else {
      this.airT += dt;
      this.vy -= G_AIR * dt;
      this.y += this.vy * dt;
      if (this.flipAngle < this.flipTarget) this.flipAngle = Math.min(this.flipTarget, this.flipAngle + (TAU / PLAYER.flipTime) * dt);
      if (this.y <= g1) {
        // 내려오다 높은 블록 옆면에 부딪힘
        if (g1 - this.y > 2.5) return this.fallIn(c.hazardKind(s1, u1) === 'water' ? 'water' : 'alley');
        if (g1 - this.y > STEP_UP + 0.4 && this.vy < 0 && blk && g1 - this.y > -this.vy * dt + 0.6) return this.crash('wall');
        this.s = s1;
        this.u = u1;
        this.land(g1);
        if (this.state !== 'ride') return;
      }
    }
    this.s = s1;
    this.u = u1;
    if (!this.air) {
      this.onBlock = blk;
      this.surf = blk ? blk.surf : c.surf[Math.min(c.n - 1, Math.floor(s1))];
    }

    // ── 물·골목에 빠졌나
    const lv = c.hazardLevel(s1, u1);
    if (lv > -Infinity && this.y < lv + 0.06) return this.fallIn(c.hazardKind(s1, u1));

    this.hitThings(s0);
    if (this.state !== 'ride') return;
    this.checkFinish();
  }

  land(g) {
    const c = this.c;
    const slope = clamp((c.groundAt(this.s + 0.6, this.u) - g) / 0.6, -1, 0.6);
    const vg = slope * this.v;
    const impact = Math.max(0, vg - this.vy);
    const pending = this.flipTarget - this.flipAngle;
    const airT = this.airT;
    this.y = g;
    this.air = false;
    this.vy = vg;
    this.airT = 0;
    if (pending > PLAYER.flipSafe) {
      this.flipAngle = this.flipTarget = 0;
      return this.crash('flip');
    }
    const flips = Math.round(this.flipTarget / TAU);
    this.flipAngle = this.flipTarget = 0;
    if (flips > 0) {
      this.flipsTotal += flips;
      this.v += FLIP_BOOST * flips * (this.opts.flipPower || 1);
      this.boostT = Math.max(this.boostT, 0.45 * flips);
      if (this.taken && !this.dry) this.shells += 5 * flips;
    }
    // 아주 세게 떨어지면 조금 느려진다
    if (impact > 14) this.v *= 0.9;
    this.emit('land', { impact, flips, airT });
    // 결승 점프 착지
    const f = c.finish;
    if (f && this.s > f.lip && !this.mult) this.finale();
  }

  finale() {
    const f = this.c.finish;
    let m = 1;
    for (let k = 0; k < f.zones.length; k++) if (this.s >= f.zones[k]) m = k + 2;
    this.mult = m;
    this.state = 'done';
    this.emit('finale', { mult: m });
  }

  checkFinish() {
    const f = this.c.finish;
    if (!f) return;
    if (!this.finishT && this.s >= f.line) {
      this.finishT = this.t;
      this.emit('line');
    }
    // 점프대를 놓치고 착지 칸 끝까지 갔다
    if (!this.mult && this.s > f.zones[f.zones.length - 1] + 30 && !this.air) this.finale();
  }

  hitThings(s0) {
    const c = this.c;
    // 장애물
    for (const o of c.near('obstacles', this.s - 3, this.s + 3, near)) {
      if (this.broken.has(o.id)) continue;
      const ou = o.mover ? moverU(o, this.t) : o.u;
      const ds = this.s - o.s, du = this.u - ou;
      const rs = o.l + R, ru = o.r + R;
      if (ds > rs || ds < -rs - (this.s - s0) || du > ru || du < -ru) continue;
      if (o.round && (ds * ds) / (rs * rs) + (du * du) / (ru * ru) > 1) continue;
      const def = OBST[o.kind] || o;
      if (this.y - o.y > o.h * (def.jump ? 0.6 : 0.9)) continue;
      if (def.soft) {
        if (!this.dry) this.broken.add(o.id);
        this.v *= 0.82;
        this.emit('soft', { kind: o.kind, o });
        continue;
      }
      if (this.ghostT > 0) continue;
      return this.crash('hit', o);
    }
    // 가속 패드
    if (!this.air) {
      for (const p of c.near('pads', this.s - 2, this.s + 2, near)) {
        if (p === this.lastPad) continue;
        if (Math.abs(this.s - p.s) > p.len / 2 + 0.3 || Math.abs(this.u - p.u) > p.hw + 0.2) continue;
        this.lastPad = p;
        this.pads++;
        this.v += PAD_KICK * (this.opts.padPower || 1) * (p.gold ? 0.8 : 1);
        this.boostT = Math.max(this.boostT, PAD_TIME);
        if (c.zone[Math.floor(this.s)] === ZONE.RUNUP || p.gold) this.padHold = true;
        this.emit('pad', { gold: !!p.gold, p });
      }
    }
    // 조개
    if (this.taken && !this.dry) {
      const rr = PLAYER.pick + (this.opts.magnet || 0);
      for (const p of c.near('pickups', this.s - rr, this.s + rr, near)) {
        if (this.taken[p.id]) continue;
        const ds = p.s - this.s, du = p.u - this.u, dy = (p.y - this.y - 0.5) * 0.75;
        if (ds * ds + du * du + dy * dy > rr * rr) continue;
        this.taken[p.id] = 1;
        this.shells++;
        this.combo++;
        this.comboT = 1.2;
        this.emit('shell', { p, combo: this.combo });
      }
    }
  }

  crash(cause, o) {
    this.state = 'crash';
    this.downT = PLAYER.crashTime;
    this.crashes++;
    this.v = Math.max(3, this.v * 0.35);
    this.air = false;
    this.flipAngle = this.flipTarget = 0;
    this.boostT = 0;
    this.padHold = false;
    const away = o ? Math.sign(this.u - o.u) || 1 : 0;
    this.vU = away * 4;
    this.y = this.c.groundAt(this.s, this.u);
    this.vy = 0;
    this.emit('crash', { cause, kind: o?.kind });
  }
  stepCrash(dt) {
    const c = this.c;
    this.downT -= dt;
    this.v = Math.max(2, this.v - 7 * dt);
    this.vU *= 1 - 3 * dt;
    let s1 = this.s + this.v * dt;
    const u1 = clamp(this.u + this.vU * dt, -c.halfWidth(this.s) - 1, c.halfWidth(this.s) + 1);
    // 넘어진 채로 장애물을 뚫지 않는다
    for (const o of c.near('obstacles', s1 - 3, s1 + 3, near)) {
      if (this.broken.has(o.id) || (OBST[o.kind] || o).soft) continue;
      const ou = o.mover ? moverU(o, this.t) : o.u;
      if (Math.abs(s1 - o.s) < o.l + R && Math.abs(u1 - ou) < o.r + R) { s1 = this.s; this.v = 2; }
    }
    const g = c.groundAt(s1, u1);
    if (g > this.y + STEP_UP) s1 = this.s;
    this.s = s1;
    this.u = u1;
    this.y = c.groundAt(this.s, this.u);
    const lv = c.hazardLevel(this.s, this.u);
    if (this.y < lv + 0.06) return this.fallIn(c.hazardKind(this.s, this.u));
    if (this.downT <= 0) {
      // 아직 앞이 막혀 있으면(벽 앞) 앞쪽 안전한 곳으로
      if (c.groundAt(this.s + 1, this.u) > this.y + STEP_UP) return this.fallIn('alley');
      this.state = 'ride';
      this.ghostT = PLAYER.ghostTime;
      this.uTarget = this.u;
      this.emit('up');
    }
  }

  fallIn(kind) {
    this.state = 'fall';
    this.downT = PLAYER.fallTime;
    this.falls++;
    this.boostT = 0;
    this.padHold = false;
    this.flipAngle = this.flipTarget = 0;
    this.emit('fall', { cause: kind === 'water' ? 'splash' : 'alley', level: this.c.hazardLevel(this.s, this.u) });
  }
  stepFall(dt) {
    this.downT -= dt;
    // 그림을 위해 조금 더 떨어진다
    this.vy -= G_AIR * dt;
    this.y += Math.max(-8, this.vy) * dt;
    this.s += this.v * 0.25 * dt;
    if (this.downT > 0) return;
    const spot = safeSpot(this.c, this.s, this.u);
    this.placeAt(spot.s, spot.u);
    this.v = this.c.base * 0.8;
    this.state = 'ride';
    this.ghostT = PLAYER.ghostTime;
    this.emit('respawn');
  }

  stepDone(dt) {
    const c = this.c;
    this.v = Math.max(0, this.v - 9 * dt);
    this.vU *= 1 - 3 * dt;
    if (this.v <= 0) return;
    this.s = Math.min(c.length - 2, this.s + this.v * dt);
    this.u = clamp(this.u + this.vU * dt, -c.halfWidth(this.s), c.halfWidth(this.s));
    const g = c.groundAt(this.s, this.u);
    if (this.air || this.y > g + 0.05) {
      this.vy -= G_AIR * dt;
      this.y += this.vy * dt;
      if (this.y <= g) { this.y = g; this.air = false; this.vy = 0; }
    } else this.y = g;
    if (this.flipAngle < this.flipTarget) this.flipAngle = Math.min(this.flipTarget, this.flipAngle + (TAU / PLAYER.flipTime) * dt);
  }
}

// 빠진 자리 앞쪽에서 다시 나올 안전한 곳: 물·골목·장애물이 없고 앞으로도 몇 미터 괜찮은 곳
export function safeSpot(c, s, u) {
  const ok = (s1, u1) => {
    for (const d of [0, 3, 6, 9]) {
      const g = c.groundAt(s1 + d, u1);
      if (c.hazardLevel(s1 + d, u1) > g - 0.05) return false;
    }
    for (const o of c.near('obstacles', s1 - 2, s1 + 12, near)) {
      if (o.mover) continue;
      if (Math.abs(o.u - u1) < o.r + 1.5 && o.s > s1 - o.l - 2 && o.s < s1 + 12) return false;
    }
    return true;
  };
  for (let ds = 3; ds < 120; ds += 1) {
    const s1 = s + ds;
    const W = c.halfWidth(s1) - 1.5;
    for (const cand of [u, u * 0.5, 0, -4, 4, -8, 8, -12, 12]) {
      const u1 = clamp(cand, -W, W);
      if (ok(s1, u1)) return { s: s1, u: u1 };
    }
  }
  return { s: s + 10, u: 0 };
}
