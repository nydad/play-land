// 시뮬레이션용 봇. 앞을 내다보고(동적 계획법) 옆 자리를 고른다. 공중에서는 남은 시간을 보고 공중제비를 돈다.
// skill: 1이면 '잘하는 사람', 낮을수록 늦게 보고, 덜 정확하고, 가끔 딴짓한다(사람 흉내).
// tests/sim.mjs(스테이지가 깨지는지, 사람 흉내 봇의 성공률)와 게임의 '데모 화면'이 쓴다.
import { EDGE, G, OBST, PLAYER, SURF_INFO } from './constants.js';
import { makeRng } from './rng.js';

const DU = 0.3;
const DS = 1.5;
const tmp = [];
const tmpRamps = [];

export class Bot {
  constructor(rider, { skill = 1, seed = 1, pearls = true, flips = true } = {}) {
    this.r = rider;
    this.c = rider.c;
    this.skill = skill;
    this.rng = makeRng(seed);
    this.pearls = pearls;
    this.flips = flips;
    this.plan = null;
    this.timer = 0;
    this.target = 0;
    this.noise = 0;
    this.daze = 0;
    this.flipWant = 0;
    this.prevAir = false;
  }
  get horizon() { return this.skill >= 1 ? 48 : 14 + 20 * this.skill; }
  get replan() { return this.skill >= 1 ? 0.05 : 0.1 + (1 - this.skill) * 0.15; }

  // 매 틱 rider.step에 줄 input을 만든다
  input(dt) {
    const r = this.r;
    const out = { uAbs: undefined, flip: false };
    if (!r.riding) return out;
    this.timer -= dt;
    const human = this.skill < 1;
    if (this.daze > 0) this.daze -= dt;
    else if (human && this.rng.chance(dt * (1 - this.skill) * 0.5)) this.daze = this.rng.range(0.2, 0.5);
    if (this.timer <= 0 && this.daze <= 0) {
      this.timer = this.replan;
      this.plan = this.makePlan();
    }
    if (human) {
      // 손이 조금씩 흔들린다(천천히 변하는 잡음)
      const sigma = (1 - this.skill) * 1.1, tc = 0.6;
      this.noise += (-this.noise / tc) * dt + sigma * Math.sqrt((2 * dt) / tc) * (this.rng.next() + this.rng.next() + this.rng.next() - 1.5) * 2;
    }
    if (this.plan && this.daze <= 0) {
      const want = this.track() + this.noise;
      // 사람은 본 다음 손이 움직이기까지 늦다
      const tau = human ? 0.06 + (1 - this.skill) * 0.3 : 0;
      this.target = tau > 0 ? this.target + (want - this.target) * Math.min(1, dt / tau) : want;
    }
    out.uAbs = this.target;
    // 공중제비: 남은 공중 시간이 한 바퀴보다 넉넉하면 톡
    if (r.air && this.flips) {
      if (!this.prevAir) this.flipWant = this.skill >= 1 ? 9 : this.rng.int(0, 1 + Math.round(this.skill * 2));
      const left = this.airLeft();
      const pending = r.flipTarget - r.flipAngle;
      const need = pending / ((Math.PI * 2) / PLAYER.flipTime) + PLAYER.flipTime;
      const margin = this.skill >= 1 ? 0.05 : 0.02 + (1 - this.skill) * this.rng.range(-0.25, 0.2);
      if (this.flipWant > 0 && left > need + margin) {
        out.flip = true;
        this.flipWant--;
      }
    }
    this.prevAir = r.air;
    return out;
  }
  // 옆 움직임을 rider와 같은 식으로 0.6초 앞까지 굴려 보고, 계획한 길을 가장 잘 따라가는 목표 자리를 고른다
  // (미끄러운 얼음에서는 늦게 따라오므로 미리 꺾고, 벽 끝에서 모퉁이를 깎지 않는다)
  track() {
    const r = this.r;
    const grip = r.air ? 0.06 : SURF_INFO[r.surf].grip;
    const rate = r.air ? 1.2 : 2.6 + 28 * grip * grip;
    const dt = 1 / 30;
    const base = this.planAt(r.s + r.v * 0.15);
    const c = this.c;
    const hazards = c.near('obstacles', r.s - 2, r.s + r.v * 0.4 + 3, tmp)
      .filter((o) => !o.soft && !r.broken.has(o.id) && !this.flyover(o.s, o));
    let best = base, bestCost = Infinity;
    for (let d = -4; d <= 4.001; d += 0.4) {
      const uT = base + d;
      let u = r.u, vU = r.vU, cost = 0;
      for (let k = 1; k <= 12; k++) {
        const want = Math.max(-PLAYER.latMax, Math.min(PLAYER.latMax, (uT - u) * 9));
        vU += (want - vU) * Math.min(1, rate * dt);
        u += vU * dt;
        const sk = r.s + r.v * k * dt;
        const e = u - this.planAt(sk);
        cost += e * e * (k <= 6 ? 2 : 1);
        if (r.air || r.ghostT > k * dt) continue;
        for (const o of hazards) {
          if (Math.abs(sk - o.s) > o.l + PLAYER.halfLength + 0.25) continue;
          const ou = o.mover ? o.u + o.mover.amp * Math.sin(((r.t + k * dt) * Math.PI * 2) / o.mover.period + o.mover.phase) : o.u;
          if (Math.abs(u - ou) < o.r + PLAYER.halfWidth + 0.2) cost += 1e5 / k;
        }
      }
      if (cost < bestCost) { bestCost = cost; best = uT; }
    }
    return best;
  }
  // 지금 날고 있으면 땅에 닿을 때까지 남은 시간
  airLeft() {
    const r = this.r, c = this.c;
    let s = r.s, y = r.y, vy = r.vy;
    const dt = 1 / 60;
    for (let k = 0; k < 300; k++) {
      vy -= G * dt;
      y += vy * dt;
      s += r.v * dt;
      const g = c.groundAt(s, r.u);
      if (g !== null && y <= g && vy <= 0) return k * dt;
      if (y < c.below[Math.min(c.n - 1, Math.floor(s))]) return k * dt;
    }
    return 5;
  }
  planAt(s) {
    const p = this.plan;
    if (!p) return this.r.u;
    const k = Math.max(0, Math.min(p.us.length - 1, (s - p.s0) / DS));
    const a = Math.floor(k), b = Math.min(p.us.length - 1, a + 1);
    return p.us[a] + (p.us[b] - p.us[a]) * (k - a);
  }

  // 옆 자리(DU 간격) × 앞(DS 간격) 격자에서 비용이 가장 적은 길
  makePlan() {
    const r = this.r, c = this.c;
    const s0 = r.s;
    const steps = Math.ceil(this.horizon / DS);
    const umax = 9;
    const nu = Math.round((umax * 2) / DU) + 1;
    const uOf = (j) => -umax + j * DU;
    const v = Math.max(8, r.v);
    // 계획은 실제로 꺾을 수 있는 것보다 느긋하게(따라가는 데 걸리는 시간이 있다)
    const latMax = (this.skill >= 1 ? 8.5 : 5 + 3 * this.skill) * (0.55 + 0.45 * SURF_INFO[r.surf].grip);
    const reach = Math.max(1, Math.floor((latMax * (DS / v)) / DU));
    const INF = 1e9;
    let cost = new Float64Array(nu).fill(INF);
    const back = [];
    const j0 = Math.round((Math.max(-umax, Math.min(umax, r.u)) + umax) / DU);
    cost[j0] = 0;
    const airUntil = r.air ? s0 + r.v * this.airLeft() : -1;
    const cell = new Float64Array(nu);
    for (let k = 1; k <= steps; k++) {
      const s = s0 + k * DS;
      const t = r.t + (s - s0) / v;
      this.cellCosts(s, t, cell, uOf, nu);
      const next = new Float64Array(nu).fill(INF);
      const from = new Int16Array(nu).fill(-1);
      const inAir = s <= airUntil || c.hole[Math.floor(s)] || c.hole[Math.floor(s - DS)];
      const rr = inAir ? 0 : reach;
      for (let j = 0; j < nu; j++) {
        if (cell[j] >= INF) continue;
        let best = INF, bi = -1;
        for (let q = Math.max(0, j - rr); q <= Math.min(nu - 1, j + rr); q++) {
          const v2 = cost[q] + Math.abs(q - j) * 0.02;
          if (v2 < best) { best = v2; bi = q; }
        }
        if (bi >= 0) {
          next[j] = best + cell[j];
          from[j] = bi;
        }
      }
      // 점프대 옆면: 점프대 위 칸은 점프대 시작에서 올라온 길만
      back.push(from);
      cost = next;
    }
    let bj = -1, bv = 1e9;
    for (let j = 0; j < nu; j++) if (cost[j] < bv) { bv = cost[j]; bj = j; }
    const us = new Float32Array(steps + 1);
    if (bj < 0) {
      us.fill(r.u);
      return { s0, us, stuck: true };
    }
    for (let k = steps; k >= 1; k--) {
      us[k] = uOf(bj);
      bj = back[k - 1][bj];
      if (bj < 0) bj = j0;
    }
    us[0] = r.u;
    return { s0, us, stuck: bv >= 1e8 };
  }

  // 한 줄(s)의 칸마다 비용: 부딪히면 무한, 조개·진주·패드는 상(음수)
  cellCosts(s, t, out, uOf, nu) {
    const c = this.c, r = this.r;
    const INF = 1e9;
    const i = Math.min(c.n - 2, Math.floor(s));
    const hw = c.widthAt(s) / 2;
    const hole = c.hole[i];
    // 구멍 바로 앞(가장자리)에서는 점프대 위나 구멍 건너편까지 날 수 있는 자리만
    let lipOk = null;
    if (!hole && c.hole[Math.min(c.n - 2, i + 1)] || (!hole && c.hole[Math.min(c.n - 2, i + 2)])) {
      const ramp = c.near('ramps', s - 12, s + 2, tmp).find((q) => q.s0 + q.len >= s - 2 && q.s0 <= s);
      if (ramp && ramp.hw < hw - 0.2) lipOk = ramp;
    }
    for (let j = 0; j < nu; j++) {
      const u = uOf(j);
      let v = Math.abs(u) * 0.004;
      const edge = u < 0 ? c.edgeL[i] : c.edgeR[i];
      const lim = edge === EDGE.WALL ? hw - PLAYER.halfWidth : hw - 0.15;
      if (!hole && Math.abs(u) > lim) { out[j] = INF; continue; }
      if (hole && Math.abs(u) > hw + 3) { out[j] = INF; continue; }
      if (lipOk && Math.abs(u - lipOk.u) > lipOk.hw - 0.5) { out[j] = INF; continue; }
      // 점프대 옆면으로 들어갈 수 없다: 점프대 위 칸은 점프대 가운데로 들어오도록 약간의 값
      const ramp = c.rampAt(s, u);
      if (ramp && s - ramp.s0 > 1.2) {
        const back = c.rampAt(s - DS, u);
        if (back !== ramp) { out[j] = INF; continue; }
      }
      out[j] = v;
    }
    // 장애물
    for (const o of c.near('obstacles', s - 4, s + 4, tmp)) {
      if (r.broken.has(o.id)) continue;
      const def = OBST[o.kind] || o;
      if (Math.abs(s - o.s) > o.l + PLAYER.halfLength + DS * 0.5 + 0.35) continue;
      // 공중으로 넘는 통나무(낮은 것)는 점프대에서 날 때만 넘는다: 바닥 길에서는 막힌다
      if (this.flyover(s, o)) continue;
      // 움직이는 것은 지나가는 동안 쓸고 가는 폭 전체를 막는다
      let lo = o.u, hi = o.u;
      if (o.mover) {
        const v = Math.max(8, r.v);
        const span = (o.l + PLAYER.halfLength + DS) / v;
        for (let q = -1; q <= 1; q += 0.25) {
          const ou = o.u + o.mover.amp * Math.sin(((t + q * span) * Math.PI * 2) / o.mover.period + o.mover.phase);
          lo = Math.min(lo, ou);
          hi = Math.max(hi, ou);
        }
      }
      const grip = SURF_INFO[c.surf[i]].grip;
      const reachR = o.r + PLAYER.halfWidth + 0.35 + (1 - grip) * 0.35 + (o.mover ? 0.4 : 0);
      const cost = o.soft ? 6 : INF;
      for (let j = 0; j < nu; j++) {
        const u = uOf(j);
        if (u > lo - reachR && u < hi + reachR) out[j] = Math.min(INF, out[j] + cost);
      }
      void def;
    }
    // 줍는 것들
    const nS = c.shells.length, nF = c.fish.length;
    for (const p of c.near('pickups', s - 3, s + 3, tmp)) {
      if (r.taken[p.id]) continue;
      // 진주는 앞뒤 3미터를 평평하게 상을 줘서 계획이 그 자리에 머물게 한다(뾰족하게 찍고 오면 못 따라간다)
      const isPearl = p.id >= nS + nF;
      if (Math.abs(p.s - s) > (isPearl ? 3 : DS / 2)) continue;
      const kind = p.id < nS ? 1 : p.id < nS + nF ? 4 : this.pearls ? 25 : 0;
      for (let j = 0; j < nu; j++) {
        const d = Math.abs(uOf(j) - p.u);
        if (d < 1.0) out[j] -= kind * (1 - d);
      }
    }
    for (const p of c.near('pads', s - 2, s + 2, tmp)) {
      if (Math.abs(p.s - s) > p.len / 2 + DS / 2) continue;
      // 가운데를 노린다(가장자리를 겨누면 조금만 늦어도 놓친다)
      const aim = Math.max(0.3, p.hw - 0.45);
      for (let j = 0; j < nu; j++) if (Math.abs(uOf(j) - p.u) < aim) out[j] -= c.finish && s > c.finish.lip - 120 ? 6 : 0.6;
    }
  }
  // 점프대에서 날아 이 장애물을 위로 넘을 수 있나(통나무)
  flyover(s, o) {
    if (o.h > 1) return false;
    const ramps = this.c.near('ramps', o.s - 40, o.s, tmpRamps);
    return ramps.some((q) => q.s0 + q.len <= o.s && o.s - (q.s0 + q.len) < 40 && q.hw >= o.r - 0.5);
  }
}

// 한 판을 봇으로 끝까지(또는 maxT초까지) 돌린다
export function runBot(course, RiderClass, { skill = 1, seed = 1, rider = {}, maxT = 400, pearls = true } = {}) {
  const rd = new RiderClass(course, rider);
  const bot = new Bot(rd, { skill, seed, pearls });
  rd.start();
  const dt = 1 / 60;
  const log = { crashes: [], flips: 0 };
  let t = 0;
  while (t < maxT && rd.state !== 'done' && rd.state !== 'dead') {
    rd.step(dt, bot.input(dt));
    for (const e of rd.events) {
      if (e.type === 'crash' || e.type === 'fall') log.crashes.push({ type: e.type, cause: e.cause, s: Math.round(e.s), u: +e.u.toFixed(1) });
    }
    rd.events.length = 0;
    t += dt;
  }
  return {
    done: rd.state === 'done', dead: rd.state === 'dead', time: t, s: rd.s, shells: rd.shells, pearls: rd.pearls.length,
    crashes: rd.crashes, mult: rd.finishMult, flips: rd.flipsTotal, log, totalShells: course.shells.length,
  };
}
