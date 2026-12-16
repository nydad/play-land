// 슝달이의 움직임. 한 번에 dt초씩 나아간다(보통 1/60초). 그리는 쪽과 소리는 events를 보고 반응한다.
// input: { du: 끈 만큼 옆으로(미터), axis: 키보드 -1~1, uAbs: 봇이 정한 목표 자리, flip: 이번 틱에 톡 눌렀나 }
import {
  BUCKET, EDGE, FEVER_BOOST, G, PAD_BOOST, PAD_KICK, PAD_TIME, PLAYER, SPEED_CAP, SURF_INFO, ZONE, targetSpeed,
} from './constants.js';

const GOLD_CAP = SPEED_CAP + 4;
import { rampHeight, rampLipSlope } from './course.js';
import { clamp } from './rng.js';

const TAU = Math.PI * 2;
const near = [];

export class Rider {
  // opts: { hearts, magnet(반경 더하기), feverTime, startBoost, finishMode }
  constructor(course, opts = {}) {
    this.c = course;
    this.opts = { hearts: 3, magnet: 0, feverTime: 4, startBoost: 0, ...opts };
    this.maxHearts = this.opts.hearts;
    this.hearts = this.opts.hearts;
    this.t = 0;
    this.events = [];
    this.taken = new Uint8Array(course.shells.length + course.fish.length + course.pearls.length);
    this.broken = new Set(); // 부순 장애물 id
    this.shells = 0;
    this.pearls = [];
    this.flipsTotal = 0;
    this.crashes = 0;
    this.combo = 0;
    this.comboT = 0;
    this.respawnAt(course.checkpoints[0] ?? { s: 4, u: 0 });
    this.state = 'ready'; // ready → ride → (crash|fall) → ride … → flying(결승 점프) → done | dead
    this.boostT = this.opts.startBoost;
    this.finishMult = 0;
    this.cpIndex = 0;
  }
  respawnAt(cp) {
    this.s = cp.s;
    this.u = cp.u;
    this.uTarget = cp.u;
    this.vU = 0;
    this.y = this.c.groundAt(this.s, this.u) ?? this.c.elevAt(this.s);
    this.vy = 0;
    this.v = this.c.base * 0.85;
    this.air = false;
    this.airT = 0;
    this.flipAngle = 0;
    this.flipTarget = 0;
    this.boostT = 0;
    this.hold = false;
    this.feverT = 0;
    this.ghostT = 0;
    this.lean = 0;
    this.downT = 0;
    this.surf = this.c.surf[Math.floor(this.s)];
  }
  emit(type, extra) { this.events.push({ type, s: this.s, u: this.u, y: this.y, ...extra }); }
  get progress() { return clamp(this.s / (this.c.finish?.lip ?? this.c.length), 0, 1); }
  get grounded() { return !this.air; }
  get riding() { return this.state === 'ride' || this.state === 'flying'; }

  start() {
    if (this.state !== 'ready') return;
    this.state = 'ride';
    if (this.opts.startBoost > 0) {
      this.boostT = this.opts.startBoost;
      this.v += PAD_KICK * 0.7;
      this.emit('boost', { start: true });
    }
  }

  step(dt, input = {}) {
    this.t += dt;
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0;
    if (this.state === 'ready' || this.state === 'done' || this.state === 'dead') {
      if (this.state === 'done') this.stepDone(dt);
      return;
    }
    if (this.state === 'crash' || this.state === 'fall') return this.stepDown(dt);

    const c = this.c;
    // ── 옆으로
    const hw = c.widthAt(this.s) / 2;
    if (input.uAbs !== undefined) this.uTarget = input.uAbs;
    this.uTarget += (input.du || 0) + (input.axis || 0) * 12 * dt;
    this.uTarget = clamp(this.uTarget, -hw - 1.2, hw + 1.2);
    const surf = c.surf[Math.floor(this.s)];
    this.surf = surf;
    const grip = this.air ? 0.06 : SURF_INFO[surf].grip;
    const want = clamp((this.uTarget - this.u) * 9, -PLAYER.latMax, PLAYER.latMax);
    const rate = this.air ? 1.2 : 2.6 + 28 * grip * grip;
    this.vU += (want - this.vU) * Math.min(1, rate * dt);
    if (!this.air) {
      // 굽은 길에서는 바깥으로 밀리고, 골짜기 벽은 가운데로 민다
      const k = c.k[Math.floor(this.s)];
      this.vU -= this.v * this.v * k * 0.3 * dt * (1.4 - grip);
      this.uTarget -= this.v * this.v * k * 0.3 * dt * (1.4 - grip) * 0.6;
      const bs = c.bankSlope(this.s, this.u);
      if (bs) this.vU -= bs * G * 0.35 * dt;
    }
    this.lean += (clamp(this.vU / 9, -1, 1) - this.lean) * Math.min(1, 10 * dt);

    // ── 앞으로
    const i = Math.floor(this.s);
    const grade = c.e[i + 1] - c.e[i];
    let vt = targetSpeed(c.base, surf, c.cliff[i] ? 0 : grade);
    if (this.boostT > 0) { this.boostT -= dt; vt += PAD_BOOST; }
    if (this.feverT > 0) {
      this.feverT -= dt;
      vt += FEVER_BOOST;
      if (this.feverT <= 0) this.emit('feverEnd');
    }
    if (this.ghostT > 0) this.ghostT -= dt;
    const runup = c.zone[i] === ZONE.RUNUP;
    if (!runup) this.hold = false;
    if (!this.air) {
      // 결승 도움닫기에서 패드를 밟은 뒤로는 속도가 줄지도 늘지도 않는다(밟은 패드 수만큼 멀리 난다)
      if (this.hold) {
        const vb = targetSpeed(c.base, surf, grade);
        if (this.v < vb) this.v += (vb - this.v) * 0.95 * dt;
      } else this.v += (vt - this.v) * (this.v < vt ? 0.95 : 0.6) * dt;
    }
    this.v = clamp(this.v, 4, Math.min(PLAYER.vMax, targetSpeed(c.base, surf, 0) + (runup || this.state === 'flying' ? GOLD_CAP : SPEED_CAP + 2)));

    const s0 = this.s, u0 = this.u, y0 = this.y;
    let s1 = s0 + this.v * dt;
    let u1 = u0 + this.vU * dt;

    // 벽: 막고 조금 느려진다
    const hw1 = c.widthAt(s1) / 2;
    const i1 = Math.floor(s1);
    for (const side of [-1, 1]) {
      const edge = side < 0 ? c.edgeL[i1] : c.edgeR[i1];
      const lim = hw1 - PLAYER.halfWidth;
      if (edge === EDGE.WALL && side * u1 > lim && !c.hole[i1]) {
        u1 = side * lim;
        if (side * this.vU > 3) this.emit('wall', { side, hit: Math.abs(this.vU) });
        if (side * this.vU > 0) this.vU *= -0.25;
        this.uTarget = clamp(this.uTarget, -lim, lim);
        if (!this.air) this.v *= 1 - 0.5 * dt;
      }
    }

    if (!this.air) {
      let g = c.groundAt(s1, u1);
      // 옆으로 높은 턱(점프대 옆면)에 막힌다
      if (g !== null && g > y0 + PLAYER.stepUp) {
        const gSame = c.groundAt(s1, u0);
        if (gSame !== null && gSame <= y0 + PLAYER.stepUp) {
          u1 = u0;
          this.vU = 0;
          this.uTarget = u0;
          g = gSame;
        }
      }
      const tol = Math.max(0.12, this.v * dt * 0.45);
      if (g === null || g < y0 - tol) {
        // 땅이 끝났다: 날기 시작
        this.air = true;
        this.airT = 0;
        this.vy = this.vyGround ?? 0;
        const r = this.lastRamp;
        if (r && s1 >= r.s0 + r.len - 0.5) {
          this.vy = Math.max(this.vy, this.v * rampLipSlope(r));
          this.emit('jump', { ramp: true, finale: !!r.finale });
          if (r.finale) this.state = 'flying';
        } else this.emit('jump', { ramp: false, gap: g === null });
        this.flipAngle = 0;
        this.flipTarget = 0;
      } else {
        this.vyGround = (g - y0) / dt;
        this.y = g;
        const r = c.rampAt(s1, u1);
        this.lastRamp = r || (this.lastRamp && s1 < this.lastRamp.s0 + this.lastRamp.len + 1 ? this.lastRamp : null);
      }
    }
    if (this.air) {
      this.airT += dt;
      this.vy -= G * dt;
      this.y += this.vy * dt;
      if (input.flip) this.flipTarget += TAU;
      if (this.flipAngle < this.flipTarget) {
        const before = Math.floor(this.flipAngle / TAU + 1e-6);
        this.flipAngle = Math.min(this.flipTarget, this.flipAngle + (TAU / PLAYER.flipTime) * dt);
        if (Math.floor(this.flipAngle / TAU + 1e-6) > before) this.emit('flipDone', { n: Math.floor(this.flipAngle / TAU + 1e-6) });
      }
      const g = c.groundAt(s1, u1);
      if (g !== null && this.y <= g && this.vy <= 0) {
        if (g - this.y <= 0.7) this.land(g, s1, u1);
        // 너무 낮으면 벽면에 닿은 것: 그대로 떨어진다
      }
      // 물에 닿거나, 바닥 아래로 한참 떨어졌으면 끝
      const floor = c.below[Math.floor(s1)];
      if (this.air && this.y < Math.max(floor + 0.05, c.elevAt(s1) - 7)) {
        this.s = s1;
        this.u = u1;
        return this.fall(floor);
      }
    }
    this.s = s1;
    this.u = u1;
    if (!this.riding) return;

    this.collide(s0, u0);
    if (!this.riding) return;
    this.pickups(s0);
    // 체크포인트
    const cps = c.checkpoints;
    while (this.cpIndex + 1 < cps.length && this.s >= cps[this.cpIndex + 1].s) {
      this.cpIndex++;
      this.emit('checkpoint', { index: this.cpIndex });
    }
    // 끝없는 비탈의 끝
    if (!c.finish && this.s >= c.length - 30) this.finishRun(1);
  }

  land(g, s1, u1) {
    this.air = false;
    this.y = g;
    const impact = -this.vy;
    this.vy = 0;
    this.vyGround = 0;
    const off = this.flipTarget - this.flipAngle; // 남은 회전
    const into = this.flipAngle - Math.max(0, this.flipTarget - TAU); // 마지막 바퀴에서 돈 양
    let flips = Math.floor(this.flipAngle / TAU + 1e-6);
    let bad = false;
    if (off > 1e-3) {
      if (off <= PLAYER.flipSafe) flips = Math.round(this.flipTarget / TAU); // 아슬아슬하게 봐준다
      else if (into > PLAYER.flipSafe) bad = true;
    }
    this.flipAngle = 0;
    this.flipTarget = 0;
    if (this.state === 'flying') {
      const zone = this.c.finish.zones.find((z) => s1 >= z.s0 && s1 < z.s1) || this.c.finish.zones.at(-1);
      const mult = bad ? 1 : (s1 < this.c.finish.zones[0].s0 ? 1 : zone.mult);
      this.flipsTotal += bad ? 0 : flips;
      if (!bad && flips) this.shells += flips * 10;
      this.emit('land', { impact, flips: bad ? 0 : flips, bad, finale: true, mult });
      return this.finishRun(mult, bad);
    }
    if (bad && this.ghostT <= 0 && this.feverT <= 0) {
      this.emit('land', { impact, bad: true });
      return this.crash('flip');
    }
    if (flips > 0) {
      this.flipsTotal += flips;
      this.boostT = Math.max(this.boostT, 0.5 + 0.45 * flips);
      this.v = Math.min(PLAYER.vMax, this.v + 2.5 * flips);
      this.shells += flips * 3;
    }
    this.emit('land', { impact, flips, bad: false, air: this.airT });
  }

  collide(sPrev, uPrev = this.u) {
    const c = this.c;
    const list = c.near('obstacles', Math.min(sPrev, this.s) - 3, this.s + 3, near);
    const groundHere = this.air ? (c.groundAt(this.s, this.u, false) ?? this.y - 10) : this.y;
    for (const o of list) {
      if (this.broken.has(o.id)) continue;
      const ou = o.mover ? o.u + o.mover.amp * Math.sin((this.t * Math.PI * 2) / o.mover.period + o.mover.phase) : o.u;
      // 이번 틱에 지나간 구간과 겹치는지(겹친 구간에서 가장 가까웠던 옆 자리로 본다)
      const lo = o.s - o.l - PLAYER.halfLength, hi = o.s + o.l + PLAYER.halfLength;
      if (this.s < lo || sPrev > hi) continue;
      const ds = this.s - sPrev;
      const uA = ds > 1e-6 ? uPrev + (this.u - uPrev) * clamp((lo - sPrev) / ds, 0, 1) : this.u;
      const uB = ds > 1e-6 ? uPrev + (this.u - uPrev) * clamp((hi - sPrev) / ds, 0, 1) : this.u;
      const du = (uA - ou) * (uB - ou) <= 0 ? 0 : Math.min(Math.abs(uA - ou), Math.abs(uB - ou));
      if (du > o.r + PLAYER.halfWidth) continue;
      if (o.hole) {
        if (this.air || this.ghostT > 0) continue;
        this.emit('hole', { id: o.id });
        this.air = true;
        this.vy = -2;
        return this.fall(this.y - 0.8, 'splash');
      }
      if (this.y - groundHere >= o.h - 0.15) continue; // 위로 넘었다
      if (this.ghostT > 0) continue;
      if (this.feverT > 0 && o.kind !== 'divider') {
        this.broken.add(o.id);
        this.shells += 2;
        this.emit('smash', { id: o.id, kind: o.kind });
        continue;
      }
      if (o.soft) {
        this.broken.add(o.id);
        this.v *= 0.58;
        this.boostT = 0;
        this.emit('soft', { id: o.id, kind: o.kind });
        continue;
      }
      this.emit('hit', { id: o.id, kind: o.kind });
      return this.crash('hit');
    }
    // 가속 패드
    if (!this.air) for (const p of c.near('pads', this.s - 2, this.s + 2, near)) {
      if (Math.abs(this.u - p.u) <= p.hw + 0.2 && Math.abs(this.s - p.s) <= p.len / 2 + 0.3 && this.lastPad !== p) {
        this.lastPad = p;
        // 패드는 겹쳐 밟을수록 빨라지지만 기준 속도 + 18을 넘지 않는다(결승 배수 칸이 이 범위로 짜여 있다)
        const vt0 = targetSpeed(c.base, this.surf, 0);
        this.v = Math.min(PLAYER.vMax, vt0 + (p.gold ? GOLD_CAP : SPEED_CAP), Math.max(this.v, vt0) + PAD_KICK);
        this.boostT = PAD_TIME;
        if (c.zone[Math.floor(this.s)] === ZONE.RUNUP) this.hold = true;
        this.emit('pad', { gold: !!p.gold });
      }
    }
  }

  pickups(sPrev) {
    const c = this.c;
    const list = c.near('pickups', Math.min(sPrev, this.s) - 4, this.s + 4, near);
    const r0 = PLAYER.radius + this.opts.magnet;
    const nS = c.shells.length, nF = c.fish.length;
    const yMid = this.y + 0.5;
    for (const p of list) {
      if (this.taken[p.id]) continue;
      const kind = p.id < nS ? 'shell' : p.id < nS + nF ? 'fish' : 'pearl';
      const r = kind === 'pearl' ? 1.3 : r0;
      // 이번 틱의 이동 구간 위에서 가장 가까운 점
      const ds = p.s < sPrev ? sPrev - p.s : p.s > this.s ? p.s - this.s : 0;
      const du = this.u - p.u, dy = yMid - p.y;
      if (ds * ds + du * du + dy * dy > r * r) continue;
      this.taken[p.id] = 1;
      if (kind === 'shell') {
        this.shells += 1;
        this.combo++;
        this.comboT = 0.9;
        this.emit('shell', { id: p.id, combo: this.combo, at: p });
      } else if (kind === 'fish') {
        this.feverT = this.opts.feverTime;
        this.boostT = Math.max(this.boostT, 0.6);
        this.emit('fever', { id: p.id, at: p });
      } else {
        this.pearls.push(p.id - nS - nF);
        this.emit('pearl', { id: p.id, index: p.id - nS - nF, at: p });
      }
    }
  }

  crash(cause) {
    this.state = 'crash';
    this.crashes++;
    this.downT = PLAYER.crashTime;
    this.combo = 0;
    this.feverT = 0;
    this.boostT = 0;
    this.emit('crash', { cause });
  }
  fall(floor, cause = 'fall') {
    this.state = 'fall';
    this.crashes++;
    this.downT = PLAYER.fallTime;
    this.floor = floor;
    this.combo = 0;
    this.feverT = 0;
    this.boostT = 0;
    this.emit('fall', { cause: this.c.below[Math.floor(this.s)] > this.c.elevAt(this.s) - 3 || cause === 'splash' ? 'splash' : 'fall' });
  }
  stepDown(dt) {
    this.downT -= dt;
    if (this.state === 'fall') {
      this.v *= 1 - 1.5 * dt;
      this.s += this.v * dt * 0.6;
      this.vy -= G * dt;
      this.y = Math.max(this.floor - 1.2, this.y + this.vy * dt);
    } else {
      this.v *= 1 - 4 * dt;
      this.s += this.v * dt;
    }
    if (this.downT > 0) return;
    this.hearts--;
    this.emit('heart', { hearts: this.hearts });
    if (this.hearts <= 0) {
      this.state = 'dead';
      this.emit('dead');
      return;
    }
    const cp = this.c.checkpoints[this.cpIndex] ?? { s: 4, u: 0 };
    this.respawnAt(cp);
    this.ghostT = PLAYER.ghostTime;
    this.state = 'ride';
    this.emit('respawn');
  }

  // 하트를 다 쓴 뒤 이어 타기(조개를 내고): 마지막 체크포인트에서 하트 하나로
  revive(hearts = 1) {
    if (this.state !== 'dead') return false;
    this.hearts = hearts;
    const cp = this.c.checkpoints[this.cpIndex] ?? { s: 4, u: 0 };
    this.respawnAt(cp);
    this.ghostT = PLAYER.ghostTime;
    this.state = 'ride';
    this.emit('respawn', { revive: true });
    return true;
  }

  finishRun(mult, bad = false) {
    this.state = 'done';
    this.finishMult = mult;
    this.emit('finish', { mult, bad });
  }
  // 도착한 뒤: 미끄러지며 멈춘다
  stepDone(dt) {
    const c = this.c;
    this.v *= 1 - 1.2 * dt;
    if (this.s < c.length - 8) this.s += this.v * dt;
    this.u *= 1 - 2 * dt;
    if (this.air) {
      this.vy -= G * dt;
      this.y += this.vy * dt;
      const g = c.groundAt(this.s, this.u);
      if (g !== null && this.y <= g) { this.y = g; this.air = false; }
    } else this.y = c.groundAt(this.s, this.u) ?? this.y;
  }
}

// 결승에서 받는 조개: 모은 조개 × 배수
export const stageReward = (rider) => rider.shells * Math.max(1, rider.finishMult);
export { BUCKET };
