// 맞수(그리고 시험용 자동 조종). 0.1~0.25초마다 옆 자리 후보 여럿을 실제 물리로 1초쯤 굴려 보고
// 부딪히지 않고 멀리 가는(패드·조개는 덤) 자리를 고른다. skill이 낮으면 늦게 보고, 손이 떨리고, 가끔 딴짓한다.
import { G_AIR, OBST, PLAYER } from './constants.js';
import { moverU } from './rider.js';
import { clamp, makeRng } from './rng.js';

const TAU = Math.PI * 2;
const near = [];
const DT = 1 / 20;
const STEPS = 22;

export class Bot {
  constructor(rider, { skill = 1, seed = 1, flips = 1, pads = 1, shells = false } = {}) {
    this.r = rider;
    this.c = rider.c;
    this.skill = skill;
    this.rng = makeRng(seed);
    this.flipLove = flips;
    this.padLove = pads;
    this.shellLove = shells ? 1 : 0;
    this.goal = rider.u;
    this.target = rider.u;
    this.timer = 0;
    this.noise = 0;
    this.daze = 0;
    this.snap = {};
    this.seen = new Set();
    this.flipWant = 0;
    this.prevAir = false;
    this.hopSlack = 0;
  }
  get human() { return this.skill < 1; }

  input(dt) {
    const r = this.r;
    const out = { uAbs: this.target, tap: false };
    if (r.state !== 'ride') {
      this.goal = this.target = r.u;
      this.noise = 0;
      this.prevAir = false;
      return out;
    }
    const k = 1 - this.skill;
    this.timer -= dt;
    if (this.daze > 0) this.daze -= dt;
    else if (this.human && this.rng.chance(dt * k * 0.3)) this.daze = this.rng.range(0.15, 0.45);
    if (this.timer <= 0 && this.daze <= 0) {
      this.timer = 0.1 + k * 0.18;
      this.goal = this.decide();
      this.hopSlack = this.human ? this.rng.range(-0.06, 0.06) * k : 0;
    }
    if (this.human) {
      const sigma = k * 0.9, tc = 0.7;
      this.noise += (-this.noise / tc) * dt + sigma * Math.sqrt((2 * dt) / tc) * (this.rng.next() + this.rng.next() + this.rng.next() - 1.5) * 2;
      const tau = 0.05 + k * 0.25;
      this.target += (this.goal - this.target) * Math.min(1, dt / tau);
    } else this.target = this.goal;
    out.uAbs = this.target + this.noise;
    if (!r.air) out.tap = this.hopRule(r, this.hopSlack);
    else {
      if (!this.prevAir) this.flipWant = this.skill >= 1 ? 9 : this.rng.next() < this.flipLove ? this.rng.int(1, 1 + Math.round(this.skill * 2)) : 0;
      if (this.flipWant > 0 && r.height > 1.0) {
        const left = this.airLeft();
        const pending = r.flipTarget - r.flipAngle;
        const need = pending / (TAU / PLAYER.flipTime) + PLAYER.flipTime;
        const margin = this.skill >= 1 ? 0.22 : 0.05 + k * this.rng.range(-0.3, 0.15);
        if (left > need + margin) {
          out.tap = true;
          this.flipWant--;
        }
      }
    }
    this.prevAir = r.air;
    return out;
  }

  // 깡충: 넘을 수 있는 장애물(울타리·통나무·관)이 바로 앞이면 꼭대기에서 넘도록 톡
  hopRule(r, slack = 0) {
    if (r.air || r.hopCool > 0) return false;
    for (const o of this.c.near('obstacles', r.s, r.s + r.v * 0.5 + 2, near)) {
      const def = OBST[o.kind];
      if (!def.jump || r.broken.has(o.id)) continue;
      if (Math.abs(o.u - r.u) > o.r + 0.7) continue;
      const tt = (o.s - o.l - r.s) / Math.max(4, r.v);
      if (tt > 0.17 + slack && tt < 0.3 + slack) return true;
    }
    return false;
  }

  // 지금 날고 있으면 땅에 닿기까지 남은 시간
  airLeft() {
    const r = this.r, c = this.c;
    let s = r.s, y = r.y, vy = r.vy;
    const dt = 1 / 60;
    for (let k = 0; k < 360; k++) {
      vy -= G_AIR * dt;
      y += vy * dt;
      s += r.v * dt;
      if (y <= c.groundAt(s, r.u)) return k * dt;
    }
    return 6;
  }

  decide() {
    const r = this.r, c = this.c;
    const W = c.halfWidth(r.s + r.v * 0.5);
    const cands = [r.u, this.goal, 0];
    const step = this.skill >= 1 ? 1.5 : 2.2;
    for (let u = -W + 0.9; u <= W - 0.9 + 1e-6; u += step) cands.push(u);
    let best = this.goal, bestScore = -Infinity, second = best, secondScore = -Infinity;
    for (let i = 0; i < cands.length; i++) {
      const u = clamp(cands[i], -W - 0.3, W + 0.3);
      let sc = this.rollout(u);
      if (i === 1) sc += 0.6; // 하던 대로(덜 흔들리게)
      if (sc > bestScore) { second = best; secondScore = bestScore; bestScore = sc; best = u; } else if (sc > secondScore) { secondScore = sc; second = u; }
    }
    // 사람은 가끔 둘째로 좋은 길을 고른다
    if (this.human && secondScore > bestScore - 8 && this.rng.chance((1 - this.skill) * 0.25)) return second;
    return best;
  }

  rollout(uT) {
    const r = this.r, c = this.c;
    r.snapshot(this.snap);
    r.dry = true;
    const s0 = r.s, cr0 = r.crashes, fa0 = r.falls, pd0 = r.pads;
    let shells = 0;
    if (this.shellLove) this.seen.clear();
    let k = 0;
    for (; k < STEPS; k++) {
      if (r.state !== 'ride') break;
      r.step(DT, { uAbs: uT, tap: this.hopRule(r) });
      if (this.shellLove && r.taken) {
        for (const p of c.near('pickups', r.s - 1.4, r.s + 1.4, near)) {
          if (r.taken[p.id] || this.seen.has(p.id)) continue;
          const ds = p.s - r.s, du = p.u - r.u, dy = p.y - r.y - 0.5;
          if (ds * ds + du * du + dy * dy * 0.5 < 2.2) { this.seen.add(p.id); shells++; }
        }
      }
    }
    let score = r.s - s0;
    if (r.crashes > cr0) score -= 40 + (STEPS - k) * 2;
    if (r.falls > fa0) score -= 45 + (STEPS - k) * 2;
    // 결승 도움닫기에서는 패드(금빛 패드까지)가 배수를 가른다
    const fin = c.finish && s0 > c.finish.runup - 20 && s0 < c.finish.lip;
    score += (r.pads - pd0) * (fin ? 20 : 5) * this.padLove;
    score += shells * 1.2 * this.shellLove;
    // 가장자리·둔덕은 조금 피하고, 많이 꺾는 것도 조금 손해
    const W = c.halfWidth(r.s);
    score -= Math.max(0, Math.abs(r.u) - W + 2) * 0.6 + Math.abs(uT - this.snap.u) * 0.04;
    r.restore(this.snap);
    r.dry = false;
    return score;
  }
}

// 시험용: 한 판을 경주 없이(혼자) 끝까지 굴린다
export function soloRun(course, RiderClass, { skill = 1, seed = 1, rider = {}, maxT = 300 } = {}) {
  const rd = new RiderClass(course, rider);
  const bot = new Bot(rd, { skill, seed, shells: true });
  rd.go(false);
  const dt = 1 / 60;
  const log = [];
  let t = 0;
  while (t < maxT && rd.state !== 'done') {
    rd.step(dt, bot.input(dt));
    for (const e of rd.events) if (e.type === 'crash' || e.type === 'fall') log.push({ type: e.type, cause: e.cause, kind: e.kind, s: Math.round(e.s), u: +e.u.toFixed(1) });
    rd.events.length = 0;
    t += dt;
  }
  return { done: rd.state === 'done', time: t, lineT: rd.finishT, s: rd.s, shells: rd.shells, total: course.shells.length, crashes: rd.crashes, falls: rd.falls, mult: rd.mult, flips: rd.flipsTotal, pads: rd.pads, log };
}
export { moverU };
