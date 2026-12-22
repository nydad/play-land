// 거인 만남의 공평함 검사. 브라우저 없이 항해와 거인의 속(sailcore.js·giantcore.js)을 통째로 돌린다: node tests/giants.mjs
// - 어떤 공격도 어느 자리에서든, 0.5초 늦게 알아채고 한 방향으로만 밀어도 비킬 수 있다
// - 틈은 가장 먼 자리에서 시작해도 시간 안에 한 바퀴를 두를 만큼 길다
// - 떨리는 손(0.25초 늦고 각이 흔들린다)은 평균 한두 항해에 친구가 되고, 봇은 어떤 씨앗에서도 세 항해 안에 된다
// - 어떤 손이든 항해는 170초 안에 끝나고, 간식만 던져도 틈은 온다
import { SEA, HEARTS, CLOCK, GIANT } from '../src/config/sail.js';
import { FIGHT, GIANTS } from '../src/config/giants.js';
import { Voyage, botStick, makeBoatState, clamp } from '../src/sailcore.js';
import { Whale, Octo, Ribbon } from '../src/giantcore.js';
import { Tells } from '../src/render/ropefx.js';

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail !== '' ? ` — ${detail}` : ''}`);
};
const seeded = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const CORE = { whale: Whale, octo: Octo, ribbon: Ribbon };
const DT = 1 / 60;

// sail.js가 하는 일 가운데 셈만 한다: 거인을 불러내고, 예고를 흘리고, 물러나면 치운다
class Table {
  constructor(o) {
    this.ev = [];
    this.tells = new Tells(null);
    this.v = new Voyage(o, (name, d) => this.hear(name, d));
    this.boat = this.v.boat;
  }

  hear(name, d) {
    if (!this.v) return;
    this.ev.push([this.v.t, name, d]);
    if (name === 'state' && d === 'giant') this.meet(GIANT[this.v.sea]);
    if (name === 'bye') this.v.fight.timeup = true;
  }

  meet(key) {
    const b = this.boat;
    const F = (this.fight = this.v.fight = new CORE[key](this, key));
    F.on = (name, d) => this.ev.push([this.v.t, name, d]);
    F.start({ x: b.x + Math.sin(b.h) * 10, z: b.z + Math.cos(b.h) * 10 });
  }

  spill(x, z) {
    return this.v.spill(x, z);
  }

  push(x, z) {
    this.boat.px += x;
    this.boat.pz += z;
  }

  slow(k, sec) {
    this.v.slowK = k;
    this.v.slowT = Math.max(this.v.slowT, sec);
  }

  befriend() {
    return false;
  }

  nearMiss() {
    this.ev.push([this.v.t, 'nearMiss']);
  }

  // blind: 예고를 보지 않고 빛나는 자리와 물고기만 쫓는 손
  want() {
    const F = this.v.fight;
    return F && !this.blind ? F.dodge(this.boat) : botStick(this.v);
  }

  step(s) {
    const v = this.v;
    v.step(DT, s.x, s.z);
    const F = v.fight;
    if (F) {
      if (v.state === 'giant') F.update(DT);
      else {
        v.fight = null;
        this.tells.clear();
      }
    }
    this.tells.update(DT);
    if (!Number.isFinite(v.boat.x + v.boat.z + v.kg + v.clock)) throw new Error(`값이 깨졌다: ${v.state} ${v.t}`);
  }

  count(name) {
    return this.ev.filter((e) => e[1] === name).length;
  }
}

// 0.25초 늦고, 엄지가 천천히 흘러 각이 흔들리는 손
function shaky(seed, lag = 15, wob = 0.3) {
  const own = seeded(seed * 31 + 7);
  const mem = [];
  let ou = 0;
  return (q) => {
    const g = Math.sqrt(-2 * Math.log(own() + 1e-9)) * Math.cos(6.2832 * own());
    ou += (-ou / 0.45) * DT + wob * Math.sqrt((2 * DT) / 0.45) * g;
    const k = Math.hypot(q.x, q.z);
    const a = Math.atan2(q.x, q.z) + ou;
    mem.push({ x: Math.sin(a) * k, z: Math.cos(a) * k });
    return mem[Math.max(0, mem.length - 1 - lag)];
  };
}

function withSeed(seed, fn) {
  const save = Math.random;
  Math.random = seeded(seed * 7919);
  try {
    return fn();
  } finally {
    Math.random = save;
  }
}

function voyage(seed, o, hand = (q) => q) {
  return withSeed(seed, () => {
    const T = new Table(o);
    T.blind = !!hand.blind;
    while (T.v.state !== 'end' && T.v.t < 400) T.step(hand(T.want(), T));
    return T;
  });
}

// 친구가 될 때까지 되풀이한다. 하트와 먹이는 이어진다. 홀수 씨앗은 세로 화면(좁은 바다), 짝수는 가로 화면이다
function befriend(seed, sea, hand, friends = 0) {
  const hearts = [0, 0, 0];
  const bait = [0, 0, 0];
  const out = { n: 0, runs: [], got: [] };
  while (hearts[sea - 1] < HEARTS[sea] && out.n < 8) {
    out.n++;
    const T = voyage(seed * 10 + out.n, { sea, voyage: 3 + out.n, hearts, bait, friends, halfW: seed % 2 ? 7 : 14, ups: { twin: 1, reel: friends > 0 ? 1 : 0 } }, hand(seed * 10 + out.n));
    if (T.fight) out.got.push(T.fight.hearts - hearts[sea - 1]);
    if (T.fight) hearts[sea - 1] = T.fight.hearts;
    bait[sea - 1] = T.v.baitLeft();
    out.runs.push(T);
  }
  return out;
}

export { Table, reach, voyage, befriend, shaky, seeded, withSeed, DT, CORE };

if (process.argv[1] === new URL(import.meta.url).pathname) main();

function main() {
  // ───── 비킬 수 있다 ─────
  // 배를 거인 둘레의 여러 자리에 여러 빠르기로 놓고 공격 하나를 받는다. 0.5초는 하던 대로 가다가, 열일곱 방향 가운데 하나로만 민다
  const ATTACKS = { whale: ['sigh', 'tail', 'yawn'], octo: ['slam', 'fan', 'ink'], ribbon: ['skip', 'wrap'] };
  for (const [key, list] of Object.entries(ATTACKS)) {
    for (const name of list) {
      let bad = [];
      let n = 0;
      let still = 0;
      for (let seed = 1; seed <= 30; seed++) {
        const rnd = seeded(seed * 977);
        const at = { a: rnd() * 6.283, d: 4.2 + rnd() * 9, h: rnd() * 6.283, v: [0, 4, 8][seed % 3] };
        const one = (push) => withSeed(seed, () => strike(key, name, at, push));
        n++;
        const hits = [null, ...Array.from({ length: 16 }, (_, i) => (i / 16) * 6.283)].map((h) => one(h));
        if (hits.every(Boolean)) bad.push(seed);
        if (hits.filter((q) => !q).length < 4) still++;
      }
      check(`${GIANTS[key].name} · ${name}: 늦게 알아채도 비킬 길이 있다`, bad.length === 0, bad.length ? `막힌 자리 ${bad.join()}` : `${n}자리, 길이 넷도 안 되는 자리 ${still}`);
    }
  }
  // ───── 틈이 넉넉하다 ─────
  // 물살이 되미는 끝(가장 먼 자리)에서 등을 돌리고 있다가 빛나는 자리로 간다
  for (const [key, G] of Object.entries(GIANTS)) {
    G.plan.forEach((p, hearts) => {
      const times = { 봇: [], '떨리는 손': [] };
      for (let seed = 1; seed <= 24; seed++) {
        times.봇.push(reach(key, hearts, seed, (q) => q));
        times['떨리는 손'].push(reach(key, hearts, seed, shaky(seed)));
      }
      const worst = Math.max(...times.봇);
      const slow = times['떨리는 손'].filter((t) => t > G.window[hearts] + (p.weak === 'chase' ? G.chase.sec : 0)).length;
      check(`${G.name} · 하트 ${hearts + 1}(${p.weak}): 가장 먼 자리에서도 한 바퀴를 두른다`, worst < G.window[hearts] + (p.weak === 'chase' ? G.chase.sec : 0) && slow <= 5, `봇은 늦어도 ${worst.toFixed(1)}초, 떨리는 손은 24번에 ${slow}번 놓침`);
    });
  }

  // ───── 친구가 될 때까지 ─────
  const SEEDS = Array.from({ length: 10 }, (_, i) => i + 1);
  const HANDS = {
    봇: () => (q) => q,
    '떨리는 손': (s) => shaky(s),
    '예고를 안 보는 손': (s) => Object.assign(shaky(s, 15, 0.35), { blind: true }),
  };
  let longest = 0;
  for (const [hand, make] of Object.entries(HANDS)) {
    for (const sea of [1, 2, 3]) {
      const all = SEEDS.map((seed) => befriend(seed, sea, make));
      const most = Math.max(...all.map((r) => r.n));
      const mean = all.reduce((a, r) => a + r.n, 0) / all.length;
      longest = Math.max(longest, ...all.flatMap((r) => r.runs.map((T) => T.v.t)));
      const met = all.flatMap((r) => r.runs).filter((T) => T.fight);
      const hits = met.reduce((a, T) => a + T.count('struck') + T.count('hug') + T.count('pushed') + T.count('inked'), 0) / met.length;
      check(`${GIANTS[GIANT[sea]].name}: ${hand}은 ${hand === '봇' ? '세 항해 안에' : '평균 두 항해 안에'} 친구가 된다`, all.every((r) => r.n < 8) && (hand === '봇' ? most <= 3 : mean <= 2), `평균 ${mean.toFixed(1)}번 · 많아도 ${most}번 · 만남마다 ${hits.toFixed(1)}번 맞음`);
    }
  }
  // 아무것도 안 하거나 한쪽으로만 미는 손, 거인을 늦게 만난 항해
  for (const hand of [() => ({ x: 0, z: 0 }), () => ({ x: 0, z: -1 }), () => ({ x: 1, z: 0.2 }), shaky(3, 40, 1.2)]) {
    for (const sea of [1, 2, 3]) {
      for (const bait of [0, 99]) longest = Math.max(longest, voyage(sea * 7 + bait, { sea, voyage: 4, bait: [bait, bait, bait] }, hand).v.t);
    }
  }
  check('어떤 손이든 거인을 만난 항해도 170초 안에 끝난다', longest <= CLOCK.cap, `가장 긴 항해 ${longest.toFixed(0)}초`);

  // ───── 간식 ─────
  {
    const T = set('octo');
    const F = T.fight;
    F.queue = ['slam'];
    F.full = FIGHT.full - FIGHT.snack;
    F.solids = [{ x: F.c.x, z: F.c.z, r: 2 }];
    Object.assign(T.boat, { x: F.c.x, z: F.c.z + 6, h: Math.PI });
    const treat = F.target(T.boat);
    if (treat) treat.hit();
    withSeed(1, () => T.step({ x: 0, z: 0 }));
    check('간식으로 배가 부르면 바로 틈이 난다', treat && F.state === 'weak' && F.full === 0);
    check('빛나는 동안에는 간식을 던지지 않는다', F.target(T.boat) === null);
  }

  // ───── 빛나는 점은 꺼지지 않는다 ─────
  {
    const T = set('whale');
    const F = T.fight;
    F.open(false);
    const S = F.spot;
    for (let a = 0; a < Math.PI; a += 0.05) {
      Object.assign(T.boat, { x: S.x + Math.sin(a) * 3.4, z: S.z + Math.cos(a) * 3.4 });
      F.sweep();
    }
    const half = F.lit.reduce((n, q) => n + q, 0);
    F.go('attack');
    F.open(false);
    check('반 바퀴는 다음 틈에 이어진다', half >= 12 && half < 17 && F.lit.reduce((n, q) => n + q, 0) === half, `점 ${half}개`);
    check('놓치면 다음 틈이 길어진다', ((F.miss = 2), F.open(false), F.window) === GIANTS.whale.window[0] + FIGHT.more * 2);
  }
  report();
}

// 틈이 열릴 때 배가 leash 끝에 있다. 하트를 얻을 때까지의 초
function reach(key, hearts, seed, hand) {
  return withSeed(seed, () => {
    const rnd = seeded(seed * 331);
    const T = set(key, hearts);
    const F = T.fight;
    const a = rnd() * 6.283;
    const h = a + (rnd() - 0.5) * 1.6;
    Object.assign(T.boat, makeBoatState(clamp(F.c.x + Math.sin(a) * FIGHT.leash, SEA.box.x0 + 4, SEA.box.x1 - 4), clamp(F.c.z + Math.cos(a) * FIGHT.leash, SEA.box.z0 + 4, SEA.box.z1 - 3), h));
    if (key === 'ribbon') F.lay(F.c.x, 0.2, F.c.z, rnd() * 6.283);
    F.open(false);
    let t = 0;
    for (; t < 20 && F.hearts === hearts && F.state === 'weak'; t += DT) T.step(hand(T.want()));
    return F.hearts > hearts ? t : 99;
  });
}

// 거인과 마주 선 판. 물고기는 끼어들지 않는다
function set(key, hearts = 0) {
  const sea = { whale: 1, octo: 2, ribbon: 3 }[key];
  const T = new Table({ sea, voyage: 5, hearts: [0, 0, 0].map((_, i) => (i === sea - 1 ? hearts : 0)) });
  const v = T.v;
  v.state = 'giant';
  v.clock = v.clockFull = 90;
  v.fish.keep = () => {};
  Object.assign(T.boat, makeBoatState(4, -50, 0));
  T.meet(key);
  T.fight.state = 'attack';
  return T;
}

function strike(key, name, at, push) {
  const T = set(key);
  const F = T.fight;
  Object.assign(T.boat, makeBoatState(4, -50, at.h), { v: at.v, vx: Math.sin(at.h) * at.v, vz: Math.cos(at.h) * at.v });
  F.c = { x: 4 - Math.sin(at.a) * at.d, z: -50 - Math.cos(at.a) * at.d };
  F.queue = [name];
  F.rest = 0;
  F.move(0);
  F.block(1);
  const go = { x: Math.sin(at.h), z: Math.cos(at.h) };
  const k = at.v / 8;
  for (let t = 0; t < 12 && F.state === 'attack'; t += DT) {
    const s = t < 0.5 ? { x: go.x * k, z: go.z * k } : push === null ? { x: 0, z: 0 } : { x: Math.sin(push), z: Math.cos(push) };
    T.step(s);
    if (T.count('struck') || T.count('inked') || T.count('hug') || T.count('pushed')) return true;
  }
  return false;
}

function report() {
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} 통과${failed.length ? ` — 실패: ${failed.map((f) => f.name).join(' / ')}` : ''}`);
  process.exit(failed.length ? 1 : 0);
}
