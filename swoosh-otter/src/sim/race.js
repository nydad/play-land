// 한 판의 경주: 슝달이와 맞수 넷이 같은 코스를 같이 탄다(끝없는 비탈은 혼자 + 뒤쫓는 눈사태).
// 출발 신호(3·2·1·출발!)에 딱 맞춰 누르면 출발 부스트. 바로 뒤에 붙으면 바람막이로 빨라지고, 옆으로 부딪히면 밀린다.
// 맞수는 너무 앞서면 조금 늦추고 너무 처지면 조금 서두른다(끝까지 겨루게).
import { PAD_KICK } from './constants.js';
import { Bot } from './bot.js';
import { Rider } from './rider.js';
import { clamp, makeRng } from './rng.js';

export const RIVALS = [
  { id: 'peng', name: '펭펭', kind: 'penguin', sled: '#ff6b5e' },
  { id: 'fox', name: '여울', kind: 'fox', sled: '#7cd86a' },
  { id: 'bear', name: '곰실', kind: 'bear', sled: '#ffcf3d' },
  { id: 'bun', name: '토롱', kind: 'rabbit', sled: '#c48cff' },
];
const LANES = [-6.5, -3.2, 3.2, 6.5];
const PERFECT = 0.32;

export class Race {
  constructor(course, { player = {}, rivals = null, endless = false, autopilot = 0, seed = 1 } = {}) {
    this.c = course;
    this.endless = endless;
    this.rng = makeRng(seed);
    this.broken = new Set();
    this.player = new Rider(course, { ...player, id: 0, u: 0, broken: this.broken });
    this.player.info = { id: 'otter', name: '슝달', kind: 'otter' };
    this.riders = [this.player];
    this.bots = new Map();
    if (rivals) {
      const lanes = [...LANES].sort(() => this.rng.next() - 0.5);
      RIVALS.forEach((rv, k) => {
        const rd = new Rider(course, { id: k + 1, u: lanes[k], collect: false, broken: this.broken, pace: rivals.pace[k] });
        rd.info = rv;
        this.riders.push(rd);
        this.bots.set(rd, new Bot(rd, { skill: rivals.skill[k], seed: seed * 31 + k * 7, flips: 0.35 + 0.15 * k, pads: 1 }));
      });
    }
    if (autopilot) this.bots.set(this.player, new Bot(this.player, { skill: autopilot, seed: seed + 99, shells: true }));
    this.state = 'countdown';
    this.count = 3.5;
    this.t = 0;
    this.raceT = 0;
    this.events = [];
    this.order = [];
    this.early = false;
    this.perfect = false;
    this.lateWindow = 0;
    this.bumpCool = 0;
    this.avalanche = endless ? { s: -46, v: 0 } : null;
    this.caught = false;
  }

  // 지금 등수(골인했으면 골인 순서)
  placeOf(rd) {
    if (rd.raceFinish) return this.order.indexOf(rd) + 1;
    let p = this.order.length + 1;
    for (const o of this.riders) if (o !== rd && !o.raceFinish && o.s > rd.s) p++;
    return p;
  }
  get place() { return this.placeOf(this.player); }
  standings() {
    return [...this.riders].sort((a, b) => {
      if (a.raceFinish && b.raceFinish) return a.raceFinish - b.raceFinish;
      if (a.raceFinish) return -1;
      if (b.raceFinish) return 1;
      return b.s - a.s;
    });
  }
  get done() { return this.player.state === 'done' || this.caught; }

  step(dt, input = {}) {
    this.t += dt;
    if (this.state === 'countdown') {
      const before = this.count;
      this.count -= dt;
      for (const n of [3, 2, 1]) if (before > n && this.count <= n) this.events.push({ type: 'count', n });
      // '1'을 보고 너무 일찍 누르면 부스트 없음, 출발 직전(또는 직후 PERFECT초 안)에 누르면 부스트
      if (input.tap && this.count <= 1) {
        if (this.count > PERFECT) this.early = true;
        else if (!this.early) this.perfect = true;
      }
      if (this.count <= 0) this.go();
      return;
    }
    this.raceT += dt;
    if (this.lateWindow > 0) {
      this.lateWindow -= dt;
      if (input.tap && !this.early && !this.perfect) {
        this.perfect = true;
        this.lateWindow = 0;
        const p = this.player;
        p.v += PAD_KICK;
        p.boostT = Math.max(p.boostT, 1.1);
        p.emit('boost', { perfect: true });
        input = { ...input, tap: false };
      }
    }
    if (this.bumpCool > 0) this.bumpCool -= dt;
    this.assist(dt);
    for (const rd of this.riders) {
      if (rd.goDelay > 0) {
        rd.goDelay -= dt;
        if (rd.goDelay <= 0) rd.go(rd.goPerfect);
        continue;
      }
      const bot = this.bots.get(rd);
      rd.step(dt, bot ? bot.input(dt) : input);
      if (rd.finishT && !rd.raceFinish) {
        rd.raceFinish = this.raceT;
        this.order.push(rd);
        rd.place = this.order.length;
      }
    }
    this.collide();
    if (this.avalanche) this.stepAvalanche(dt);
  }

  go() {
    this.state = 'race';
    this.events.push({ type: 'go' });
    for (const rd of this.riders) {
      if (rd === this.player && !this.bots.has(rd)) {
        rd.go(this.perfect && !this.early);
        if (!this.perfect) this.lateWindow = PERFECT;
      } else {
        // 맞수도 출발 반응이 제각각
        rd.goDelay = this.rng.range(0.02, 0.35);
        rd.goPerfect = this.rng.chance(0.35);
      }
    }
  }

  // 바람막이와 따라잡기
  assist(dt) {
    const p = this.player;
    for (const a of this.riders) {
      let want = 0;
      if (a.state === 'ride' && !a.air) {
        for (const b of this.riders) {
          if (b === a || b.state !== 'ride') continue;
          const ds = b.s - a.s;
          if (ds > 1.4 && ds < 11 && Math.abs(b.u - a.u) < 1.4) want = 1;
        }
      }
      a.draft += (want - a.draft) * Math.min(1, 3 * dt);
      if (a === p || this.bots.has(a) === false) continue;
      if (p.raceFinish || a.raceFinish || this.endless) { a.paceMul = 1; continue; }
      const gap = a.s - p.s;
      const want2 = 1 + clamp(-gap * 0.0022, -0.07, 0.09);
      a.paceMul += (want2 - a.paceMul) * Math.min(1, dt);
    }
  }

  // 옆으로 부딪히면 서로 밀고, 뒤에서 박으면 앞사람 속도로
  collide() {
    const rs = this.riders;
    for (let i = 0; i < rs.length; i++) {
      const a = rs[i];
      if (a.state !== 'ride' || a.ghostT > 0) continue;
      for (let j = i + 1; j < rs.length; j++) {
        const b = rs[j];
        if (b.state !== 'ride' || b.ghostT > 0) continue;
        const ds = b.s - a.s, du = b.u - a.u;
        if (Math.abs(ds) > 1.15 || Math.abs(du) > 1.0 || Math.abs(b.y - a.y) > 0.9) continue;
        const dir = du >= 0 ? 1 : -1;
        const push = (1.0 - Math.abs(du)) * 0.5;
        a.u -= dir * push;
        b.u += dir * push;
        a.vU -= dir * 2.6;
        b.vU += dir * 2.6;
        a.uTarget -= dir * push;
        b.uTarget += dir * push;
        if (Math.abs(ds) > 0.45) {
          const rear = ds > 0 ? a : b, front = ds > 0 ? b : a;
          if (rear.v > front.v) { rear.v = front.v - 0.3; front.v += 0.5; }
        }
        if ((a === this.player || b === this.player) && this.bumpCool <= 0) {
          this.bumpCool = 0.4;
          const o = a === this.player ? b : a;
          this.player.emit('bump', { other: o });
        }
      }
    }
  }

  // 끝없는 비탈: 눈사태가 점점 빨리 따라온다
  stepAvalanche(dt) {
    const av = this.avalanche, p = this.player;
    av.v = this.c.base * (0.86 + Math.min(0.42, this.raceT * 0.0032));
    av.s += av.v * dt;
    // 너무 멀어지면 끌려온다(긴장이 풀리지 않게)
    if (p.s - av.s > 120) av.s = p.s - 120;
    if (!this.caught && av.s >= p.s && p.state !== 'ready') {
      this.caught = true;
      p.state = 'done';
      p.emit('caught');
    }
  }
}
