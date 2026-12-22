// 항해의 속: 배의 움직임, 그물 줄, 작살, 장애물, 문, 시계, 값, 봇. 그림도 소리도 없다(sail.js가 on()으로 듣고 그린다).
// 그래서 브라우저 없이 통째로 돌려 볼 수 있다(tests/sail.mjs). 게임 난수는 Math.random, 시간은 dt뿐이다.
//
// 흐름: dock(올라탄다) → out(물길) → hunt(사냥) → [giant 거인 | reveal 섬이 눈을 뜬다] → home(두 부표 사이로) → pay(내린다) → end
//       깊은 항해는 hunt ↔ dive(소용돌이로 내려간다)를 시계가 다 될 때까지 되풀이하고 home으로 간다
import { SEA, BOAT, ROPE, HARPOON, FISH, SCHOOL, MIX, BONUS, CHAIN, SPILL, HAZARD, GATE, GIFTS, GIFT, PICKS, PICK, CLOCK, BAIT, HEARTS, GIANT, FRIEND, PAY, DEEP, GRAND } from './config/sail.js';
import { Schools, wrap, clamp } from './seafish.js';

export { wrap, clamp };
const R = () => Math.random();
const between = (a, b) => a + R() * (b - a);

// ───────────── 다각형 ─────────────
// 점은 { x, z }. 줄의 한 자리에서 배까지 이어진 길이 그대로 다각형이다
export function polyArea(p) {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j].x * p[i].z - p[i].x * p[j].z;
  return Math.abs(a) / 2;
}

// 안에 있거나 가장자리에서 margin 안이면 true
export function inPoly(p, x, z, margin = 0) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i];
    const b = p[j];
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) c = !c;
    if (margin > 0) {
      const ex = b.x - a.x;
      const ez = b.z - a.z;
      const t = clamp(((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez || 1), 0, 1);
      const dx = a.x + ex * t - x;
      const dz = a.z + ez * t - z;
      if (dx * dx + dz * dz <= margin * margin) return true;
    }
  }
  return c;
}

export function centerOf(p) {
  let x = 0;
  let z = 0;
  for (const q of p) {
    x += q.x;
    z += q.z;
  }
  return { x: x / p.length, z: z / p.length };
}

// ───────────── 그물 줄 ─────────────
// 점마다 s(여기까지의 길이)와 a(그때까지 돈 각)를 적는다. 줄은 배의 길이라 꼬이거나 걸리지 않는다
export class Rope {
  constructor() {
    this.p = [];
    this.s = 0;
    this.len = ROPE.len;
  }

  clear() {
    this.p.length = 0;
  }

  // 배가 (x, z)로 왔다. a: 풀어 놓은(한 바퀴를 넘으면 계속 커지는) 뱃머리 각
  move(x, z, a) {
    const p = this.p;
    if (this.x !== undefined) this.s += Math.hypot(x - this.x, z - this.z);
    this.x = x;
    this.z = z;
    this.a = a;
    const l = p[p.length - 1];
    if (!l || this.s - l.s >= ROPE.step) p.push({ x, z, s: this.s, a });
    let k = 0;
    while (k < p.length && this.s - p[k].s > this.len) k++;
    if (k) p.splice(0, k);
  }

  // 뱃머리 (x, z)에서 reach 안에 있고 묶을 수 있는 가장 오래된 점의 번호(가장 큰 동그라미가 된다). 없으면 -1
  closable(x, z, reach) {
    const p = this.p;
    for (let i = 0; i < p.length; i++) {
      if (this.s - p[i].s < ROPE.back) return -1;
      if ((p[i].x - x) ** 2 + (p[i].z - z) ** 2 <= reach * reach && polyArea(this.poly(i, x, z)) >= ROPE.area) return i;
    }
    return -1;
  }

  // 충분히 돌아온 뒤, 뱃머리 앞쪽에서 가장 가까운 묶을 자리(묶기 도움과 점선)
  help(x, z, h) {
    const H = ROPE.help;
    const p = this.p;
    let best = -1;
    let bd = H.dist;
    for (let i = 0; i < p.length; i++) {
      if (this.s - p[i].s < ROPE.back) break;
      if (Math.abs(this.a - p[i].a) < H.turn) continue;
      const dx = p[i].x - x;
      const dz = p[i].z - z;
      const d = Math.hypot(dx, dz);
      if (d < bd && Math.abs(wrap(Math.atan2(dx, dz) - h)) < H.cone) {
        bd = d;
        best = i;
      }
    }
    return best;
  }

  poly(i, x, z) {
    const out = this.p.slice(i);
    out.push({ x: this.x, z: this.z }, { x, z });
    return out;
  }
}

// ───────────── 배 ─────────────
export function makeBoatState(x, z, h) {
  return { x, z, h, a: h, v: 0, vx: 0, vz: 0, w: 0, acc: 0, safe: 0, spin: 0, off: 0, px: 0, pz: 0 };
}

// want: 바라는 방향(없으면 null), gas: 0~1, o: { v, turn }
export function steerBoat(b, want, gas, dt, o) {
  const turning = want !== null && gas > 0;
  const goal = turning ? clamp(wrap(want - b.h) * 9, -o.turn, o.turn) : 0;
  b.w += (goal - b.w) * (1 - Math.exp(-dt * 24));
  b.h = wrap(b.h + b.w * dt);
  b.a += b.w * dt;
  const top = o.v * gas * (1 - BOAT.drag * Math.min(1, Math.abs(b.w) / o.turn));
  const before = b.v;
  b.v += clamp(top - b.v, -BOAT.brake * dt, BOAT.acc * (o.boost || 1) * dt);
  b.acc = dt > 0 ? (b.v - before) / dt : 0;
  // 속도는 뱃머리를 조금 늦게 따라온다: 돌 때 배가 바깥으로 미끄러진다
  const g = 1 - Math.exp(-BOAT.grip * dt);
  b.vx += (Math.sin(b.h) * b.v - b.vx) * g;
  b.vz += (Math.cos(b.h) * b.v - b.vz) * g;
  // 밀린 몫(부딪힘·물살)은 따로 두고 잦아든다
  const k = Math.exp(-dt * 4.5);
  b.px *= k;
  b.pz *= k;
  b.x += (b.vx + b.px) * dt;
  b.z += (b.vz + b.pz) * dt;
}

// ───────────── 값과 강화 ─────────────
// rate: 캠프의 1분 매출. first: 새 친구를 데려온 항해
export function payFor(kg, rate = 0, first = false) {
  const B = Math.max(PAY.floor, rate || 0);
  return Math.max(PAY.least, Math.round(B * clamp(kg / PAY.per, PAY.min, PAY.max) + (first ? PAY.friend * B : 0)));
}

export function bonusOf(n) {
  return BONUS.find((b) => n >= b.n) || { k: 1, tier: 0, text: '' };
}

// 돌아오는 길에 띄울 두 강화(다 갖췄으면 빈 배열). 두고 간 것은 다음다음에 다시 나온다
export function nextPicks(ups = {}) {
  const lv = (id) => ups[id] || 0;
  const taken = Object.keys(PICKS).reduce((n, id) => n + lv(id), 0);
  const left = (list) => list.filter((id) => lv(id) === 0);
  if (taken === 0) return ['twin', 'reel'];
  if (taken === 1) return ['rudder', 'prow'];
  if (taken === 2) return [...left(['twin', 'reel']), 'sail'].slice(0, 2);
  const first = left(['rudder', 'prow', 'twin', 'reel', 'sail']);
  const second = Object.keys(PICKS).filter((id) => lv(id) > 0 && lv(id) < PICKS[id].max);
  return [...first, ...second].slice(0, 2);
}

// 문 두 개: 하나는 작살 쪽, 하나는 그물·배 쪽
export function nextGifts(run, first = false) {
  if (first) return ['quick', 'rope'];
  const pick = (side) => {
    const list = Object.keys(GIFTS).filter((id) => GIFTS[id].side === side && (run[id] || 0) < GIFTS[id].max);
    return list.length ? list[Math.floor(R() * list.length)] : null;
  };
  return [pick(0), pick(1)].filter(Boolean);
}

export const deepNeed = (d) => Math.round(DEEP.need * DEEP.grow ** (d - 1));
export const deepTime = (d) => Math.max(DEEP.time[2], DEEP.time[0] - DEEP.time[1] * (d - 1));
export const twistOf = (d) => DEEP.twists[(d - 1) % DEEP.twists.length];

// ───────────── 항해 ─────────────
export class Voyage {
  // o: { sea, voyage, hearts, friends, ups, bait(거인을 부르는 마릿수), deep, halfW(화면에 보이는 반폭),
  //   scene: 거인 대신 이야기 장면('reveal' 섬이 눈을 뜬다 · 'theft' 문어가 왕관을 가져간다). 안 적으면 첫 항해만 'reveal' }
  // on(name, data): 일어난 일을 듣는다
  constructor(o = {}, on = () => {}) {
    this.sea = o.sea || 1;
    this.voyage = o.voyage || 1;
    this.deep = !!o.deep;
    this.friends = o.friends || 0;
    this.ups = { ...o.ups };
    this.hearts = (o.hearts && o.hearts[this.sea - 1]) || 0;
    this.on = on;
    const D = SEA.dock;
    this.boat = makeBoatState(D.x, D.z, Math.PI);
    this.rope = new Rope();
    this.halfW = o.halfW || 14;
    this.fish = new Schools(this, o.halfW);
    this.run = {}; // 이번 항해에서 지난 문
    this.state = 'dock';
    this.st = 0;
    this.t = 0;
    this.huntT = 0;
    this.clock = this.deep ? DEEP.clock : CLOCK.hunt;
    this.kg = 0;
    this.gauge = 0;
    // 지난 항해에서 반쯤 채운 먹이 막대가 이어진다
    this.scene = this.deep || this.hearts ? null : o.scene !== undefined ? o.scene : this.voyage === 1 && this.sea === 1 ? 'reveal' : null;
    this.need = this.deep || this.hearts >= HEARTS[this.sea] ? 0 : this.scene ? CLOCK.scene.fish : BAIT[this.sea];
    this.gauge = this.scene ? 0 : Math.min(this.need * 0.8, (o.bait && o.bait[this.sea - 1]) || 0);
    this.loops = 0;
    this.biggest = 0;
    this.chain = 0;
    this.chainT = 0;
    this.air = []; // 배로 날아오는 물고기 { f, t, dur, kg }
    this.shots = []; // 날아가는 작살 { f, t, dur, x, z }
    this.shotT = 0.4;
    this.floats = []; // 쏟아서 떠 있는 물고기 { x, z, vx, vz, t, kg }
    this.floes = [];
    this.jellies = [];
    this.whirls = [];
    this.jellyT = 4;
    this.whirlT = 6;
    this.gates = null;
    this.gateN = 0;
    this.gateAt = GATE.at[0];
    this.picks = null;
    this.depth = 1;
    this.depthKg = 0;
    this.pit = null;
    this.slowT = 0;
    this.slowK = 1;
    this.rushT = 0;
    this.guardT = 0;
    this.southT = 0;
    this.assist = null; // 묶을 수 있는 자리 { i, poly, n }
    this.poor = 0; // 거푸 헛돈 횟수
    this.lost = 0;
    // 첫 항해의 가르침: 1 첫 떼가 기다린다, 0 끝났다
    this.teach = this.voyage === 1 && !this.deep ? 1 : 0;
    this.teachT = 0;
    this.revealed = false;
    this.fight = null;
    this.isle = null; // 떼가 피해 나타날 큰 것 { x, z }
    // 개장의 밤: 물길 없이 그 자리(o.at)에서 바로 황금 떼를 만난다
    this.grand = !!o.grand;
    if (this.grand) {
      const at = o.at || SEA.center;
      this.boat = makeBoatState(clamp(at.x, SEA.box.x0 + 6, SEA.box.x1 - 6), clamp(at.z, SEA.box.z0 + 8, SEA.box.z1 - 1), Math.PI);
      this.scene = null;
      this.need = GRAND.fish;
      this.gauge = 0;
      this.clock = GRAND.clock;
      this.teach = 0;
      this.fullT = 0;
      this.state = 'hunt';
      this.fish.add('shine', this.boat.x + 1.5, this.boat.z - 7.5);
      this.fish.add('shine', this.boat.x + 11, this.boat.z - 12);
    }
  }

  go(state) {
    this.state = state;
    this.st = 0;
    this.on('state', state);
  }

  get playing() {
    return this.state === 'hunt' || this.state === 'giant';
  }

  // 지금 배의 힘
  topSpeed() {
    let v = BOAT.v * (1 + GIFT.fast * (this.run.fast || 0));
    if (this.rushT > 0) v *= PICK.sail;
    if (this.slowT > 0) v *= this.slowK;
    return v;
  }

  turnRate() {
    return (BOAT.turn + PICK.rudder * (this.ups.rudder || 0)) * (1 + GIFT.fastTurn * (this.run.fast || 0));
  }

  ropeLen() {
    return ROPE.len + ROPE.more * ((this.ups.reel || 0) + (this.run.rope || 0)) + (this.friends >= 3 ? FRIEND.rope : 0);
  }

  targets() {
    return Math.min(GIFT.targets, 1 + (this.ups.twin || 0) + (this.run.more || 0));
  }

  // 한 걸음. sx, sz: 조이스틱을 월드 방향으로 옮긴 값(길이 0~1)
  step(dt, sx = 0, sz = 0) {
    if (this.state === 'end' || dt <= 0) return;
    this.t += dt;
    this.st += dt;
    const b = this.boat;
    b.safe = Math.max(0, b.safe - dt);
    b.spin = Math.max(0, b.spin - dt);
    b.off = Math.max(0, b.off - dt);
    this.slowT = Math.max(0, this.slowT - dt);
    this.rushT = Math.max(0, this.rushT - dt);
    this.guardT = Math.max(0, this.guardT - dt);
    if (this.chainT > 0 && (this.chainT -= dt) <= 0) this.breakChain();
    this[this.state](dt, sx, sz);
    this.landAir(dt);
  }

  // ── 부두와 물길 ──
  dock() {
    if (this.st < 0.45) return;
    this.go('out');
    // 첫 떼는 물길이 끝나는 곳 바로 앞에서 기다린다: 나가자마자 작살이 닿는다
    const L = SEA.lane;
    if (this.teach) this.fish.add('sardine', L.x + 1.6, L.start - 6.4, { still: true });
    else this.fish.add(MIX[this.deep ? 3 : this.sea][0], L.x + between(-1.5, 2.5), L.start - 6.5);
    this.fish.add('tuna', L.x + 8, L.start - 15);
  }

  out(dt, sx, sz) {
    const b = this.boat;
    const L = SEA.lane;
    // 물길을 따라 저절로 나가고, 조이스틱은 살짝만 비튼다
    const tx = L.x + clamp(sx, -1, 1) * 1.6;
    const want = Math.atan2(tx - b.x, -5) + clamp(wrap(Math.atan2(sx, sz) - Math.PI), -0.5, 0.5) * 0.25 * Math.hypot(sx, sz);
    this.move(want, 1, dt, { v: BOAT.outV, turn: BOAT.turn, boost: 0.55 });
    this.harpoon(dt);
    this.fish.step(dt, b, this.rope);
    if (b.z < L.start) this.go('hunt');
  }

  // ── 사냥 ──
  hunt(dt, sx, sz) {
    this.sailing(dt, sx, sz);
    this.fish.keep(this.deep || !this.teach ? SCHOOL.keep : 1, dt);
    if (this.teach) {
      this.teachT += dt;
      // 첫 동그라미를 기다리는 동안 시계가 선다. 너무 오래면 떼를 풀어 주고 그냥 흐른다(섬은 어떤 손에도 눈을 뜬다)
      if (this.teachT < CLOCK.teach) return;
      this.teach = 0;
      for (const s of this.fish.list) s.still = false;
    }
    this.huntT += dt;
    this.clock -= dt;
    if (this.grand) return this.parade(dt);
    this.hazards(dt);
    this.gate(dt);
    if (this.deep) this.abyss(dt);
    else if (this.meet()) return;
    if (this.clock <= 0 || (!this.deep && this.t > CLOCK.cap - 12)) {
      this.clock = Math.max(0, this.clock);
      this.goHome('time');
      return;
    }
    // 물살을 거슬러 남쪽으로 계속 밀면 일찍 돌아간다. 동그라미를 그리다 스친 것은 세지 않는다
    // 이야기 장면이 기다리는 항해는 스틱으로 접지 않는다(메뉴로는 돌아갈 수 있다)
    const down = !this.scene && this.boat.z > SEA.box.z1 - 1 && sz > 0.75 && Math.cos(this.boat.h) > 0.75;
    this.southT = down ? this.southT + dt : 0;
    if (this.southT > 1.4) this.goHome('early');
  }

  // 개장의 밤: 황금 떼를 다 둘렀거나 때가 되면 한 번 알리고, 조금 뒤에 끝난다
  parade(dt) {
    if (!this.fullT && this.gauge < this.need && this.clock > 0) return;
    if (!this.fullT) this.on('parade');
    this.fullT += dt;
    if (this.fullT >= GRAND.after) this.on('paraded');
  }

  // 막대가 다 차면 그 바다의 거인이 온다. 이야기 장면은 덜 잡아도 때가 되면 온다
  meet() {
    if (this.scene) {
      const W = CLOCK.scene;
      if (this.huntT < W.least || (this.gauge < this.need && this.huntT < W.sec)) return false;
      this.dropGates();
      this.floes.length = this.jellies.length = this.whirls.length = 0;
      this.revealed = true;
      this.go('reveal');
      return true;
    }
    if (!this.need || this.gauge < this.need || this.huntT < 4) return false;
    this.dropGates();
    this.floes.length = this.jellies.length = this.whirls.length = 0;
    // 늦게 만났으면 시계가 짧다: 항해는 늘 170초 안에 끝난다
    this.clock = this.clockFull = Math.min(CLOCK.giant[this.sea], CLOCK.cap - CLOCK.finale - this.t);
    this.go('giant');
    return true;
  }

  // 배를 몰고 줄을 끌고 작살을 던지는, 손이 닿는 모든 상태의 바탕
  sailing(dt, sx, sz) {
    const b = this.boat;
    const m = Math.hypot(sx, sz);
    let want = m > 0.02 ? Math.atan2(sx, sz) : null;
    const gas = Math.min(1, m / BOAT.full);
    const had = this.assist;
    this.assist = this.findAssist();
    // 거의 다 돌고도 묶지 못하고 지나쳤다
    if (had && !this.assist) this.poor++;
    if (want !== null && this.assist && this.assist.n > 0) {
      const p = this.rope.p[this.assist.i];
      want += wrap(Math.atan2(p.x - b.x, p.z - b.z) - want) * ROPE.help.k;
    }
    this.move(want, gas, dt, { v: this.topSpeed(), turn: this.turnRate(), boost: this.rushT > 0 ? 2 : 1 });
    this.current(dt);
    this.closeRope();
    this.harpoon(dt);
    this.fish.step(dt, b, this.rope);
    this.touch();
    this.pickFloats(dt);
  }

  move(want, gas, dt, o) {
    const b = this.boat;
    if (b.off > 0) steerBoat(b, null, 0, dt, o);
    else steerBoat(b, want, gas, dt, o);
    this.rope.len = this.ropeLen();
    this.rope.move(b.x, b.z, b.a);
  }

  // 상자 끝의 물살. 벽처럼 막지 않고 되민다
  current(dt) {
    const b = this.boat;
    const B = SEA.box;
    const e = SEA.edge;
    const f = (d) => SEA.push * clamp(d / e, 0, 1.6);
    b.x += (f(B.x0 + e - b.x) - f(b.x - (B.x1 - e))) * dt;
    b.z += (f(B.z0 + e - b.z) - f(b.z - (B.z1 - 2))) * dt;
    if (this.twist === 'current') b.x += 1.6 * dt;
  }

  bowPoint() {
    const b = this.boat;
    return { x: b.x + Math.sin(b.h) * BOAT.bow, z: b.z + Math.cos(b.h) * BOAT.bow };
  }

  // 묶을 수 있는 자리가 가까우면 그때 잡힐 마릿수까지 센다(점선·빛·숫자·묶기 도움)
  findAssist() {
    const b = this.boat;
    const q = this.bowPoint();
    const i = this.rope.help(q.x, q.z, b.h);
    if (i < 0) return null;
    const poly = this.rope.poly(i, q.x, q.z);
    if (polyArea(poly) < ROPE.area) return null;
    let n = 0;
    for (const f of this.fish.all()) if (inPoly(poly, f.x, f.z, ROPE.margin)) n++;
    // 거인의 빛나는 자리가 들어 있어도 도와준다
    const spot = this.fight && this.fight.spot;
    return { i, poly, n, spot: !!spot && inPoly(poly, spot.x, spot.z, 0.2) };
  }

  closeRope() {
    const q = this.bowPoint();
    const i = this.rope.closable(q.x, q.z, this.friends >= 2 ? ROPE.closeFriend : this.poor >= 2 ? ROPE.closePoor : ROPE.close);
    if (i < 0) return;
    const poly = this.rope.poly(i, q.x, q.z);
    this.loop(poly, polyArea(poly));
    this.cut();
  }

  // 줄을 걷는다. 묶을 자리는 줄의 점을 가리키므로 함께 비운다
  cut() {
    this.rope.clear();
    this.assist = null;
  }

  // 동그라미가 묶였다
  loop(poly, area) {
    const got = [];
    const c = centerOf(poly);
    const near = this.friends >= 2 ? ROPE.grab : ROPE.margin;
    for (const f of this.fish.all()) if (inPoly(poly, f.x, f.z, near)) got.push(f);
    const jelly = this.jellies.filter((j) => inPoly(poly, j.x, j.z, 0.2));
    const heart = this.fight ? this.fight.onLoop(poly, area) : false;
    const n = got.length;
    this.poor = heart || n >= 3 ? 0 : this.poor + 1;
    const spoiled = jelly.length > 0 && n > 0;
    const bonus = spoiled ? { k: 1, tier: n >= 5 ? 1 : 0, text: '' } : bonusOf(n);
    if (n >= CHAIN.min) {
      this.chain = this.chainT > 0 ? Math.min(CHAIN.max + 1, this.chain + 1) : 1;
      this.chainT = CHAIN.sec;
    }
    const k = bonus.k * (1 + CHAIN.step * Math.max(0, this.chain - 1) * (n >= CHAIN.min ? 1 : 0));
    // 물고기는 가까운 것부터 하나씩 배로 뛰어오른다
    const b = this.boat;
    got.sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z));
    const gap = Math.min(0.045, 0.7 / Math.max(1, n));
    let kg = 0;
    got.forEach((f, j) => {
      const w = FISH[f.k].kg * k;
      kg += w;
      this.fish.take(f);
      this.air.push({ f, x: f.x, z: f.z, t: -0.1 - j * gap, dur: 0.55 + R() * 0.12, kg: w, loop: true });
    });
    for (const j of jelly) {
      this.jellies.splice(this.jellies.indexOf(j), 1);
      if (!n) kg += this.gain(HAZARD.jelly.kg);
    }
    if (this.run.bolt) this.boltNet(poly);
    if (n) {
      this.loops++;
      this.biggest = Math.max(this.biggest, n);
      if (this.ups.sail) this.rushT = PICK.sailSec;
    }
    const teach = this.teach > 0 && n > 0;
    if (teach) this.teach = 0;
    this.on('loop', { poly, area, x: c.x, z: c.z, n, kg: Math.round(kg), bonus, chain: this.chain, heart, jelly, spoiled, teach });
  }

  // 번개 그물: 줄 밖 3칸 안의 물고기도 두 번 맞은 셈이 된다
  boltNet(poly) {
    for (const f of this.fish.all()) if (inPoly(poly, f.x, f.z, ROPE.bolt)) this.hit(f, 2, 0);
  }

  breakChain() {
    this.chain = 0;
    this.chainT = 0;
    this.on('chain', 0);
  }

  // ── 작살 ──
  // 뱃머리 앞에만 나간다. 옆으로 나가면 제 동그라미 안의 물고기를 먹어 버린다
  harpoon(dt) {
    const b = this.boat;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.t += dt;
      if (s.t < s.dur) continue;
      this.shots.splice(i, 1);
      if (s.snack) s.snack.hit();
      else if (!s.f.gone) this.hit(s.f, 1, s.dur);
      this.on(s.snack ? 'snack' : 'hit', s);
    }
    this.shotT -= dt;
    if (this.shotT > 0 || b.off > 0) return;
    // 거인이 뱃머리 앞에 있으면 작살 대신 간식을 던진다
    const T = this.fight && this.fight.target ? this.fight.target(b) : null;
    if (T) {
      this.shotT = HARPOON.every;
      const d = Math.hypot(T.x - b.x, T.z - b.z);
      const s = { snack: T, x: T.x, z: T.z, y: T.y || 0.8, t: 0, dur: 0.18 + d / 20 };
      this.shots.push(s);
      this.on('throw', s);
      return;
    }
    const list = [];
    for (const f of this.fish.all()) {
      if (f.aim > 0 || (f.s.still && f.s.hits >= 3)) continue;
      const dx = f.x - b.x;
      const dz = f.z - b.z;
      const d = Math.hypot(dx, dz);
      if (d > HARPOON.range) continue;
      const a = Math.abs(wrap(Math.atan2(dx, dz) - b.h));
      if (a < HARPOON.cone) list.push({ f, d, k: d + HARPOON.bias * a - (this.last === f ? 1.5 : 0) });
    }
    if (!list.length) return;
    list.sort((p, q) => p.k - q.k);
    this.shotT = HARPOON.every * GIFT.quick ** (this.run.quick || 0);
    for (const { f, d } of list.slice(0, this.targets())) {
      const s = { f, x: f.x, z: f.z, t: 0, dur: d / HARPOON.v };
      f.aim = 1;
      if (f.s.still) f.s.hits = (f.s.hits || 0) + 1;
      this.last = f;
      this.shots.push(s);
      this.on('throw', s);
    }
  }

  hit(f, n) {
    f.aim = 0;
    f.hurt = 1;
    f.hp -= n;
    if (f.hp > 0) return;
    this.fish.take(f);
    this.air.push({ f, x: f.x, z: f.z, t: 0, dur: HARPOON.pull, kg: FISH[f.k].kg });
    if (this.chainT > 0) this.chainT = Math.min(CHAIN.sec, this.chainT + CHAIN.harpoon);
  }

  gain(kg) {
    this.kg += kg;
    this.depthKg += kg;
    return kg;
  }

  // 배에 내려앉는 순간 무게가 는다
  landAir(dt) {
    for (let i = this.air.length - 1; i >= 0; i--) {
      const a = this.air[i];
      a.t += dt;
      if (a.t < a.dur) continue;
      this.air.splice(i, 1);
      this.gain(a.kg);
      if (!a.back) this.gauge = Math.min(this.need, this.gauge + 1);
      this.on('deck', a);
    }
  }

  // 날치는 줄 앞을 가로지르며 몸으로 받는다
  touch() {
    const b = this.boat;
    for (const f of this.fish.all()) {
      if (f.k !== 'flyer' || Math.hypot(f.x - b.x, f.z - b.z) > FISH.flyer.touch) continue;
      this.fish.take(f);
      this.air.push({ f, x: f.x, z: f.z, t: 0, dur: 0.24, kg: FISH.flyer.kg });
      if (this.chainT > 0) this.chainT = Math.min(CHAIN.sec, this.chainT + CHAIN.harpoon / 2);
      this.on('touch', f);
    }
  }

  // ── 쏟음 ──
  // (fx, fz)에서 부딪혔다. 막아 주는 것이 있으면 튕기기만 한다. 쏟았으면 true
  spill(fx, fz) {
    const b = this.boat;
    if (b.safe > 0 || this.state === 'home' || this.state === 'reveal') return false;
    const dx = b.x - fx;
    const dz = b.z - fz;
    const d = Math.hypot(dx, dz) || 1;
    b.px += (dx / d) * SPILL.kick;
    b.pz += (dz / d) * SPILL.kick;
    b.safe = SPILL.safe;
    if (this.friends >= 1 && this.guardT <= 0) {
      this.guardT = FRIEND.guardEvery;
      this.on('guard', { by: 'friend', x: fx, z: fz });
      return false;
    }
    if (this.run.guard) {
      this.run.guard--;
      this.on('guard', { by: 'ice', x: fx, z: fz });
      return false;
    }
    b.spin = SPILL.spin;
    b.off = SPILL.off;
    b.v *= 0.3;
    this.cut();
    this.breakChain();
    if (this.deep) this.clock -= DEEP.spill;
    const kg = Math.min(SPILL.max, this.kg * SPILL.share);
    this.kg -= kg;
    this.depthKg = Math.max(0, this.depthKg - kg);
    const n = kg < 1 ? 0 : Math.min(SPILL.n, Math.max(3, Math.round(kg / 6)));
    const a0 = R() * 6.28;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * Math.PI * 2;
      const v = between(3.2, 5);
      this.floats.push({ x: b.x, z: b.z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, t: 0, kg: kg / n, ph: R() * 6 });
    }
    this.on('spill', { kg, n, x: b.x, z: b.z });
    return true;
  }

  pickFloats(dt) {
    const b = this.boat;
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.t += dt;
      const k = Math.exp(-dt * 2.2);
      f.vx *= k;
      f.vz *= k;
      f.x += f.vx * dt;
      f.z += f.vz * dt;
      const near = f.t > 0.7 && Math.hypot(f.x - b.x, f.z - b.z) < SPILL.reach;
      if (near) {
        this.air.push({ f: { k: 'tuna', x: f.x, z: f.z, ph: f.ph }, x: f.x, z: f.z, t: 0, dur: 0.28, kg: f.kg, back: true });
        this.on('again', f);
      } else if (f.t > SPILL.sec) this.lost += f.kg;
      if (near || f.t > SPILL.sec) this.floats.splice(i, 1);
    }
  }

  // ── 장애물 ──
  get twist() {
    return this.deep ? twistOf(this.depth) : '';
  }

  hazards(dt) {
    const b = this.boat;
    const tw = this.twist;
    const floe = this.deep ? tw === 'floe' : this.sea === 1;
    const jelly = this.deep ? tw === 'jelly' : this.sea === 2;
    const whirl = this.deep ? tw === 'whirl' : this.sea === 3;
    const far = (o, pad = 0) => Math.hypot(o.x - b.x, o.z - b.z) > HAZARD.reach + pad;
    const H = HAZARD;
    // 얼음 덩어리: 부딪히면 멈칫할 뿐이다. 얼음 뱃머리가 있으면 깨지며 정어리가 나온다
    this.floes = this.floes.filter((f) => !far(f, 6));
    if (floe && this.huntT > 2 && this.floes.length < (this.deep ? H.floe.n[1] : H.floe.n[0] + (this.floes.odd || 0))) {
      const p = this.fish.spot(12, 21, 1.5);
      if (p) this.floes.push({ x: p.x, z: p.z, r: between(...H.floe.r), h: R() * 6.28, vx: between(-1, 1) * H.floe.v, vz: between(-1, 1) * H.floe.v, wob: 0 });
    }
    for (let i = this.floes.length - 1; i >= 0; i--) {
      const f = this.floes[i];
      f.x += f.vx * dt;
      f.z += f.vz * dt;
      f.wob = Math.max(0, f.wob - dt);
      const dx = b.x - f.x;
      const dz = b.z - f.z;
      const d = Math.hypot(dx, dz) || 1;
      const gap = f.r + BOAT.r - d;
      if (gap <= 0) continue;
      if (this.ups.prow) {
        this.floes.splice(i, 1);
        for (let k = 0; k < H.floe.fish; k++) this.air.push({ f: { k: 'sardine', x: f.x, z: f.z, ph: k }, x: f.x, z: f.z, t: -k * 0.06, dur: 0.5, kg: FISH.sardine.kg });
        this.on('crack', f);
        continue;
      }
      b.x += (dx / d) * gap;
      b.z += (dz / d) * gap;
      const into = -(b.vx * dx + b.vz * dz) / d;
      if (into > 2.5 && f.wob <= 0) {
        b.px += (dx / d) * into * 0.7;
        b.pz += (dz / d) * into * 0.7;
        b.v *= 0.35;
        f.wob = 0.6;
        f.vx -= (dx / d) * 0.8;
        f.vz -= (dz / d) * 0.8;
        this.on('bump', { x: f.x + (dx / d) * f.r, z: f.z + (dz / d) * f.r, floe: f });
      }
    }
    // 해파리: 셋씩 떠다닌다. 닿으면 쏟고, 동그라미에 섞이면 보너스가 사라진다
    this.jellies = this.jellies.filter((j) => !far(j, 4));
    this.jellyT -= dt;
    if (jelly && this.jellyT <= 0) {
      this.jellyT = H.jelly.every / (this.deep ? 1 + this.depth * 0.06 : 1);
      const p = this.fish.spot(11, 18, 0.5);
      if (p) for (let k = 0; k < H.jelly.n; k++) this.jellies.push({ x: p.x + Math.sin(k * 2.1) * H.jelly.gap, z: p.z + Math.cos(k * 2.1) * H.jelly.gap, ph: R() * 6, vx: between(-1, 1) * H.jelly.v, vz: between(-1, 1) * H.jelly.v });
    }
    for (const j of this.jellies) {
      j.x += j.vx * dt;
      j.z += j.vz * dt;
      const d = Math.hypot(j.x - b.x, j.z - b.z) - H.jelly.r - BOAT.r;
      // 닿을 듯 지나쳤다
      if (d < 0.5) j.close = true;
      else if (d > 1 && j.close) {
        j.close = false;
        if (b.v > 4) this.on('near', j);
      }
      if (d < 0 && b.safe <= 0) {
        // 한 번 놀란 해파리는 가라앉는다(같은 무리에 거푸 걸리지 않게)
        this.spill(j.x, j.z);
        j.gone = true;
        this.on('zap', j);
      }
    }
    this.jellies = this.jellies.filter((j) => !j.gone);
    // 소용돌이: 끌어당긴다. 가장자리를 타면 던져 주고, 한가운데는 쏟는다
    this.whirls = this.whirls.filter((w) => (w.t += dt) < 14 && !far(w, 6));
    this.whirlT -= dt;
    if (whirl && this.whirlT <= 0 && !this.gates) {
      this.whirlT = H.whirl.every;
      const p = this.fish.spot(12, 18, 2);
      if (p) this.whirls.push({ x: p.x, z: p.z, r: H.whirl.r, t: 0, rideT: 0 });
    }
    for (const w of this.whirls) {
      const dx = b.x - w.x;
      const dz = b.z - w.z;
      const d = Math.hypot(dx, dz) || 1;
      if (d < H.whirl.core + 0.3) {
        this.spill(w.x, w.z);
        continue;
      }
      if (d > w.r + 0.6) {
        w.rideT = 0;
        continue;
      }
      b.x -= (dx / d) * H.whirl.pull * dt;
      b.z -= (dz / d) * H.whirl.pull * dt;
      w.rideT += dt;
      if (w.rideT > 0.55) {
        w.rideT = -2;
        b.px += Math.sin(b.h) * (H.whirl.fling - b.v);
        b.pz += Math.cos(b.h) * (H.whirl.fling - b.v);
        this.on('fling', w);
      }
    }
  }

  // ── 문 ──
  gate(dt) {
    const b = this.boat;
    const G = this.gates;
    if (!G) {
      if (this.gateAt === undefined || this.huntT < this.gateAt || (!this.deep && this.clock < 5)) return;
      const ids = this.gifts || (this.gifts = nextGifts(this.run, this.voyage === 1 && this.gateN === 0));
      // 화면 위쪽 13칸 앞. 바다 끝이 가까우면 가운데 쪽으로 돌린다
      let a = Math.PI - 0.35;
      if (b.z - GATE.ahead < SEA.box.z0 + 3) a = Math.atan2(SEA.center.x - b.x, SEA.center.z - b.z);
      a = this.clearWay(a);
      const dx = Math.sin(a);
      const dz = Math.cos(a);
      const x = b.x + dx * GATE.ahead;
      const z = b.z + dz * GATE.ahead;
      const off = ids.length > 1 ? GATE.apart / 2 : 0;
      this.gates = { t: 0, h: a, dx, dz, list: ids.map((id, i) => ({ id, x: x + (i ? -1 : 1) * dz * off, z: z - (i ? -1 : 1) * dx * off, took: 0 })) };
      this.on('gates', this.gates);
      return;
    }
    G.t += dt;
    if (G.took) {
      if (G.t > G.took + 0.8) this.gates = null;
      return;
    }
    for (const q of G.list) {
      q.x -= G.dx * GATE.drift * dt;
      q.z -= G.dz * GATE.drift * dt;
      const ex = b.x - q.x;
      const ez = b.z - q.z;
      const along = ex * G.dx + ez * G.dz;
      const side = Math.abs(ex * G.dz - ez * G.dx);
      if (Math.abs(along) > 0.8 || side > GATE.half) continue;
      q.took = 1;
      G.took = G.t;
      this.gift(q.id);
      this.gifts = null;
      this.gateN++;
      this.gateAt = this.deep ? undefined : GATE.at[this.gateN];
      this.on('gift', q);
      return;
    }
    // 놓치면 조금 뒤에 같은 둘이 다시 온다
    if (G.t > GATE.sec) {
      this.gates = null;
      this.gateAt = this.huntT + GATE.again;
      this.on('gates', null);
    }
  }

  // 얼음·해파리·소용돌이 위에 문이 서지 않게: 바라는 방향에서 조금씩 틀어 보며 가장 트인 쪽을 고른다
  clearWay(a) {
    const b = this.boat;
    let best = a;
    let room = -1;
    for (const turn of [0, 0.4, -0.4, 0.75, -0.75]) {
      const x = b.x + Math.sin(a + turn) * GATE.ahead;
      const z = b.z + Math.cos(a + turn) * GATE.ahead;
      let free = 5;
      for (const o of [...this.floes, ...this.jellies, ...this.whirls]) free = Math.min(free, Math.hypot(o.x - x, o.z - z) - (o.r || HAZARD.jelly.r));
      if (free > room + 0.01) {
        room = free;
        best = a + turn;
      }
    }
    return best;
  }

  dropGates() {
    if (this.gates && !this.gates.took) this.on('gates', null);
    this.gates = null;
  }

  gift(id) {
    this.run[id] = (this.run[id] || 0) + 1;
    if (id === 'glass') this.clock += GIFT.glass;
  }

  // ── 깊은 항해 ──
  abyss(dt) {
    const b = this.boat;
    const P = this.pit;
    if (!P) {
      if (this.depthKg < deepNeed(this.depth)) return;
      const s = this.fish.spot(DEEP.pit.ahead - 2, DEEP.pit.ahead + 2, 2) || { x: SEA.center.x, z: SEA.center.z };
      this.pit = { x: s.x, z: s.z, t: 0 };
      this.on('pit', this.pit);
      return;
    }
    P.t += dt;
    const dx = P.x - b.x;
    const dz = P.z - b.z;
    const d = Math.hypot(dx, dz) || 1;
    if (d < DEEP.pit.reach) {
      b.x += (dx / d) * DEEP.pit.pull * dt;
      b.z += (dz / d) * DEEP.pit.pull * dt;
    }
    if (d < DEEP.pit.r) this.go('dive');
  }

  dive(dt) {
    const b = this.boat;
    const P = this.pit;
    // 한가운데로 빨려 들며 빙글 돈다
    const k = 1 - Math.exp(-dt * 6);
    b.x += (P.x - b.x) * k;
    b.z += (P.z - b.z) * k;
    b.h = wrap(b.h + dt * 11);
    b.a = b.h;
    b.v = b.vx = b.vz = b.px = b.pz = b.w = 0;
    if (this.st < DEEP.dive) return;
    // 넘친 무게는 다음 깊이로 이어진다
    this.depthKg = Math.max(0, this.depthKg - deepNeed(this.depth));
    this.clock += deepTime(this.depth);
    this.depth++;
    this.pit = null;
    this.cut();
    this.rope.x = undefined;
    this.fish.clear();
    this.floes.length = this.jellies.length = this.whirls.length = this.floats.length = 0;
    b.safe = 1.2;
    b.h = Math.PI - 0.35;
    b.a = b.h;
    this.jellyT = 2;
    this.whirlT = 3;
    this.gifts = null;
    this.gateAt = nextGifts(this.run).length ? this.huntT + 0.6 : undefined;
    this.go('hunt');
    this.on('depth', this.depth);
  }

  // ── 거인 ──
  giant(dt, sx, sz) {
    const F = this.fight;
    this.sailing(dt, sx, sz);
    this.fish.keep(SCHOOL.keepFight, dt);
    const over = F && (F.state === 'friend' || F.state === 'heart' || F.state === 'stay');
    if (!over) this.clock = Math.max(0, this.clock - dt);
    if (F && (F.state === 'friend' || F.state === 'stay')) {
      if (!this.won) {
        this.won = true;
        this.on('friend', GIANT[this.sea]);
      }
      return;
    }
    if (F && F.state === 'leave') {
      this.goHome('giant');
      return;
    }
    if (this.clock > 0 && this.t < CLOCK.cap - 8) return;
    // 시간이 다 됐다: 거인이 손을 흔들고 잠길 틈을 준다
    if (!this.byeT) this.on('bye', this.sea);
    this.byeT = (this.byeT || 0) + dt;
    if (!F || this.byeT > 2.2) this.goHome('giant');
  }

  // 이야기 장면. 끝은 sail.js가 goHome으로 알린다. 오래 걸려도 저절로 끝난다
  reveal(dt, sx, sz) {
    this.sailing(dt, sx, sz);
    if (this.st > CLOCK.scene.max) this.goHome('reveal');
  }

  // ── 집으로 ──
  goHome(why) {
    if (this.state === 'home') return;
    this.why = why;
    this.breakChain();
    this.dropGates();
    this.pit = null;
    const b = this.boat;
    const L = SEA.lane;
    const d = Math.hypot(b.x - L.x, b.z - SEA.dock.z);
    this.homeV = clamp(d / (CLOCK.home - 0.4), BOAT.homeV, BOAT.homeMax);
    const ids = nextPicks(this.ups);
    const off = ids.length > 1 ? PICK.apart / 2 : 0;
    // 화면에서 왼쪽에 보이는 부표가 첫째다(내려올 때도 화면의 왼쪽은 서쪽이다)
    this.picks = this.deep ? null : { list: ids.map((id, i) => ({ id, x: L.x + (i ? off : -off), z: L.pick, took: 0 })), done: !ids.length };
    this.cut();
    b.off = b.spin = 0;
    this.go('home');
    this.on('home', { why, picks: this.picks });
  }

  home(dt, sx) {
    const b = this.boat;
    const L = SEA.lane;
    const D = SEA.dock;
    // 물길 6칸 폭 안에서 좌우로만 움직인다
    this.side = clamp((this.side || 0) + sx * dt * 7, -L.half, L.half);
    if (b.z > L.pick + 1) this.side *= Math.exp(-dt * 5);
    const far = b.z < L.pick - 9;
    const tx = L.x + this.side * (far ? 0.4 : 1);
    const look = far ? clamp(Math.abs(b.x - L.x) * 0.55, 6, 22) : 4.5;
    const left = D.z - b.z;
    const slow = clamp((left + 1.2) / 9, 0.16, 1);
    const want = Math.atan2(tx - b.x, Math.max(0.6, Math.min(look, left + 2)));
    steerBoat(b, want, 1, dt, { v: this.homeV * slow, turn: 5.5, boost: 2.2 });
    if (b.z > L.pick - 14 && !far) b.x += clamp(tx - b.x, -1, 1) * dt * 3;
    // 돌아오는 배는 부딪히지 않는다: 얼음과 해파리가 뱃머리에서 비켜 준다
    for (const o of [...this.floes, ...this.jellies]) {
      const dx = o.x - b.x;
      const dz = o.z - b.z;
      const d = Math.hypot(dx, dz) || 1;
      const near = (o.r || HAZARD.jelly.r) + 2.2 - d;
      if (near <= 0) continue;
      o.x += (dx / d) * near;
      o.z += (dz / d) * near;
    }
    this.rope.move(b.x, b.z, b.a);
    this.rope.p.length = 0;
    const P = this.picks;
    if (P && !P.done && b.z >= L.pick - 0.3) {
      // 가까운 쪽을 지나간 것으로 친다: 빈손으로 돌아오지 않는다
      const q = P.list.reduce((m, c) => (Math.abs(c.x - b.x) < Math.abs(m.x - b.x) ? c : m));
      q.took = 1;
      P.done = true;
      P.at = this.st;
      this.ups[q.id] = (this.ups[q.id] || 0) + 1;
      this.on('pick', q);
    }
    if (left < 0.35 || this.st > CLOCK.home + 4) {
      while (this.air.length) this.landAir(1);
      this.go('pay');
    }
  }

  // 배가 제자리에 서며 북쪽을 본다. 잡은 것은 캠프로 날아간다(sail.js)
  pay(dt) {
    const b = this.boat;
    const D = SEA.dock;
    const k = 1 - Math.exp(-dt * 5);
    b.x += (D.x - b.x) * k;
    b.z += (D.z - b.z) * k;
    b.w = clamp(wrap(Math.PI - b.h) * 5, -4.5, 4.5);
    b.h = wrap(b.h + b.w * dt);
    b.a = b.h;
    b.v *= Math.exp(-dt * 6);
    b.vx = b.vz = b.px = b.pz = 0;
    if (this.st > CLOCK.pay) this.go('end');
  }

  // 화면의 막대: 먹이(다 차면 거인) 또는 깊은 항해의 이번 깊이. 바라는 것이 없으면 0
  barNeed() {
    return this.deep ? deepNeed(this.depth) : this.need;
  }

  barNow() {
    return this.deep ? this.depthKg : this.gauge;
  }

  get heartNeed() {
    return HEARTS[this.sea];
  }

  // 다음 항해로 이어지는 먹이 막대: 친구가 됐으면 비고, 아니면 절반이 남는다
  baitLeft() {
    return this.won ? 0 : Math.round(this.gauge / 2);
  }
}

// ───────────── 봇 ─────────────
// 무리를 골라 반지름 3의 동그라미에 접선으로 들어가 한 바퀴 돈다. 돌려주는 것은 월드 방향(길이 0~1)
export function botStick(v) {
  const b = v.boat;
  const dir = (h, m = 1) => ({ x: Math.sin(h) * m, z: Math.cos(h) * m });
  if (v.state === 'home') return { x: v.picks && v.picks.list.length > 1 ? -1 : 0, z: 0 };
  if (v.state === 'out') return dir(Math.PI);
  if (!v.playing && v.state !== 'reveal') return { x: 0, z: 0 };
  if (v.pit) return dir(Math.atan2(v.pit.x - b.x, v.pit.z - b.z));
  let want = null;
  const B = v.botMind || (v.botMind = { s: null, side: 1 });
  const G = v.gates;
  if (G && !G.took && !v.fight) {
    const order = ['rope', 'quick', 'more', 'fast', 'bolt', 'glass', 'lure', 'guard'];
    const q = G.list.slice().sort((p, c) => order.indexOf(p.id) - order.indexOf(c.id))[0];
    if (Math.hypot(q.x - b.x, q.z - b.z) < 16) want = Math.atan2(q.x - b.x, q.z - b.z);
  }
  const spot = v.fight && v.fight.spot;
  if (want === null && spot) want = orbit(b, spot.x, spot.z, Math.max(3.05, spot.r + 1.5), B, spot);
  if (want === null) {
    const list = v.fish.list;
    if (!list.includes(B.s) || !B.s.fish.length) {
      B.s = null;
      let best = 1e9;
      for (const s of list) {
        if (s.k === 'flyer') continue;
        const d = Math.hypot(s.x - b.x, s.z - b.z) - s.fish.length * FISH[s.k].kg * 0.05;
        if (d < best) {
          best = d;
          B.s = s;
        }
      }
      B.on = null;
    }
    if (!B.s) return dir(Math.atan2(SEA.center.x - b.x, SEA.center.z - b.z));
    const c = centerOf(B.s.fish);
    want = orbit(b, c.x, c.z, 3.05, B, B.s);
  }
  // 닿으면 곤란한 것은 비켜 간다
  for (const o of [...v.floes, ...v.jellies, ...v.whirls]) {
    const dx = o.x - b.x;
    const dz = o.z - b.z;
    const d = Math.hypot(dx, dz);
    const need = (o.r || HAZARD.jelly.r) + BOAT.r + 1.3;
    if (d > need + 1.8) continue;
    const off = wrap(Math.atan2(dx, dz) - want);
    if (Math.abs(off) < 0.95) want += (off > 0 ? -1 : 1) * (0.95 - Math.abs(off)) * clamp((need + 1.8 - d) / 1.8, 0, 1);
  }
  return dir(want);
}

// (cx, cz)를 반지름 r로 도는 방향
function orbit(b, cx, cz, r, B, key) {
  const dx = cx - b.x;
  const dz = cz - b.z;
  const d = Math.hypot(dx, dz);
  const to = Math.atan2(dx, dz);
  if (B.on !== key) {
    B.on = key;
    B.side = wrap(to - b.h) >= 0 ? 1 : -1;
  }
  if (d > r * 1.9) return to - B.side * Math.asin(Math.min(0.95, r / d));
  return to - B.side * (Math.PI / 2 + clamp((r - d) * 0.55, -0.7, 0.7));
}
