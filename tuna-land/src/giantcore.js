// 거인 만남의 속: 공격의 차례, 예고, 부딪힘, 빛나는 자리, 하트, 봇의 손. 그림도 소리도 없다(giants.js가 이어받아 자세와 장면을 입힌다).
// 브라우저 없이 항해(sailcore.js Voyage)와 함께 통째로 돌려 볼 수 있다(tests/giants.mjs). 게임 난수는 Math.random, 시간은 dt뿐이다.
//
// 흐름: enter(나타난다) → attack(예고가 있는 공격 한두 가지) → weak(빛나는 자리를 한 바퀴 두르면 하트, 놓치면 attack) → heart(웃는다)
//       → 하트를 다 모으면 friend(친구가 되는 장면) → leave(또는 부르는 쪽이 맡으면 stay). 시계가 다 되면 bye(손을 흔든다). 하트는 다음 항해로 이어진다.
// 공격은 제너레이터 하나다: 읽는 차례가 곧 일어나는 차례이고, 한 프레임에 한 번 이어진다.
import { CAMERA } from './config.js';
import { SEA, BOAT, HARPOON } from './config/sail.js';
import { FIGHT, RING, GIANTS } from './config/giants.js';
import { wrap, clamp, inPoly, steerBoat, botStick } from './sailcore.js';

export const DOWN = CAMERA.yaw; // 화면 아래쪽(카메라가 있는 쪽)의 방향
const TAU = Math.PI * 2;
const R = () => Math.random();
const between = (a, b) => a + R() * (b - a);
const sin = Math.sin;
const cos = Math.cos;
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const dirTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const slew = (from, to, most) => wrap(from + clamp(wrap(to - from), -most, most));

// 배를 몸 밖으로 밀어낸다. 쏟게 하지는 않는다: 큰 거인 곁을 스치는 것은 벌이 아니다
export function pushOut(b, solids, dt) {
  for (const o of solids) {
    const dx = b.x - o.x;
    const dz = b.z - o.z;
    const d = Math.hypot(dx, dz) || 0.01;
    const gap = o.r + BOAT.r - d;
    if (gap <= 0) continue;
    const k = Math.min(gap, FIGHT.bump * dt);
    b.x += (dx / d) * k;
    b.z += (dz / d) * k;
    const into = -(b.vx * dx + b.vz * dz) / d;
    if (into > 0) {
      b.vx += (dx / d) * into;
      b.vz += (dz / d) * into;
    }
  }
}

// 큰 몸이 배 곁에 자리를 잡는다. 화면 위쪽에서 배를 내려다보는 자리를 좋아한다: 얼굴이 보이고, 좁은 화면에서도 몸이 옆으로 잘리지 않는다.
// 배를 가로지르지 않고 둘레를 따라 돈다. 자리는 바다 한가운데를 지킨다
export function sidle(c, s, near, v, dt) {
  const b = s.boat;
  const d = far(c, b);
  const at = dirTo(b, c);
  const wide = clamp((s.v.halfW - 5) / 8, 0.4, 1.15);
  const off = wrap(at - DOWN - Math.PI);
  const side = Math.abs(off) - wide;
  if (d <= near && side <= 0) return;
  const to = at - Math.sign(off) * clamp(side, 0, 0.6);
  const r = Math.max(Math.min(d, near), near * 0.8);
  const x = b.x + sin(to) * r - c.x;
  const z = b.z + cos(to) * r - c.z;
  const gap = Math.hypot(x, z) || 1;
  const k = (Math.min(v, gap * 1.4) * dt) / gap;
  const B = SEA.box;
  c.x = clamp(c.x + x * k, B.x0 + 13, B.x1 - 13);
  c.z = clamp(c.z + z * k, B.z0 + 13, B.z1 - 12);
}

export class Fight {
  // s: 항해가 내주는 손잡이 { v(Voyage), boat, tells, spill, push, slow, nearMiss, befriend }
  constructor(s, key) {
    this.s = s;
    this.key = key;
    this.N = GIANTS[key];
    this.name = this.N.name;
    this.state = 'enter';
    this.t = 0;
    this.dt = 0;
    this.hearts = s.v.hearts;
    this.need = s.v.heartNeed;
    this.c = { x: 0, z: 0 };
    this.spot = null; // 지금 둘러야 할 자리 { x, z, r }
    this.lit = new Uint8Array(RING.n);
    this.miss = 0;
    this.full = 0;
    this.timeup = false;
    this.queue = [];
    this.act = null;
    this.rest = 0;
    this.kind = ''; // 틈의 모양
    this.solids = []; // 배가 지나가지 못하는 몸 { x, z, r }
    this.hitBy = {}; // 무엇에 자주 맞았나(끝의 한 줄 귀띔)
  }

  // 일어난 일. giants.js가 받아 그린다
  on() {}

  start(center) {
    const B = SEA.box;
    this.c.x = clamp(center.x, B.x0 + 14, B.x1 - 14);
    this.c.z = clamp(center.z, B.z0 + 14, B.z1 - 13);
    this.on('state', 'enter');
  }

  go(state) {
    this.state = state;
    this.t = 0;
    if (state === 'attack') {
      this.queue = this.plan().attacks.slice();
      this.rest = FIGHT.first;
    }
    this.on('state', state);
  }

  plan() {
    return this.N.plan[Math.min(this.hearts, this.N.plan.length - 1)];
  }

  update(dt) {
    this.dt = dt;
    this.t += dt;
    if (this.timeup && (this.state === 'enter' || this.state === 'attack' || this.state === 'weak')) {
      this.drop();
      this.go('bye');
    }
    this[this.state](dt);
    this.move(dt);
    if (this.state !== 'friend' && this.state !== 'stay' && this.state !== 'leave') this.block(dt);
  }

  // 하던 공격을 거둔다
  drop() {
    this.act = null;
    this.spot = null;
    this.s.tells.clear();
  }

  enter() {
    if (this.t > this.N.enter) this.go(this.hearts >= this.need ? 'friend' : 'attack');
  }

  attack(dt) {
    if (this.full >= FIGHT.full) return this.open(true);
    if (!this.act) {
      if ((this.rest -= dt) > 0) return;
      const name = this.queue.shift();
      if (!name) return this.open(false);
      this.act = this[name]();
      this.on('attack', name);
    }
    if (!this.act.next().done) return;
    this.act = null;
    // 마지막 공격 뒤에는 쉬지 않고 바로 틈이 난다
    this.rest = this.queue.length ? FIGHT.gap : 0;
  }

  // 틈을 연다. fed: 배가 불러서
  open(fed) {
    this.drop();
    this.full = 0;
    this.kind = this.plan().weak;
    this.window = this.N.window[Math.min(this.hearts, this.N.window.length - 1)] + FIGHT.more * this.miss;
    this.state = 'weak';
    this.t = 0;
    this.spot = this.expose();
    this.on('weak', { kind: this.kind, fed });
  }

  weak() {
    if (this.act && this.act.next().done) this.act = null;
    if (this.state !== 'weak') return;
    if (this.sweep()) {
      this.win();
      this.on('ringed', this.won);
    } else if (this.t > this.window) {
      this.miss++;
      this.on('miss');
      this.drop();
      this.go('attack');
    }
  }

  // 배가 지난 쪽의 점을 켠다. 한 바퀴가 다 켜졌으면 true
  sweep() {
    const S = this.spot;
    const b = this.s.boat;
    if (!S || far(S, b) > S.r + RING.far) return false;
    const i = Math.floor(((dirTo(S, b) + TAU) / TAU) * RING.n) % RING.n;
    for (const d of [-1, 0, 1]) this.lit[(i + d + RING.n) % RING.n] = 1;
    let n = 0;
    for (const v of this.lit) n += v;
    return n >= RING.need;
  }

  onLoop(poly) {
    const S = this.spot;
    if (this.state !== 'weak' || !S || !inPoly(poly, S.x, S.z, 0.5)) return false;
    this.win();
    return true;
  }

  win() {
    const S = this.spot;
    this.won = { x: S.x, z: S.z, r: S.r };
    this.hearts++;
    this.miss = 0;
    this.full = 0;
    this.lit.fill(0);
    this.drop();
    this.go('heart');
  }

  heart() {
    if (this.t > FIGHT.heart) this.go(this.hearts >= this.need ? 'friend' : 'attack');
  }

  // 친구가 되는 장면이 끝났다. 부르는 쪽이 이어받으면(친구를 타고 돌아간다) 곁에서 기다린다
  friend() {
    if (this.t > this.N.ending) this.go(this.s.befriend(this.key) ? 'stay' : 'leave');
  }

  stay() {}

  bye() {}

  leave() {}

  // ── 몸 ──
  // 숨을 고르는 동안 배 곁에 자리를 잡는다
  approach(dt, near, v) {
    sidle(this.c, this.s, near, v, dt);
  }

  move() {}

  block(dt) {
    const b = this.s.boat;
    pushOut(b, this.solids, dt);
    const d = far(this.c, b);
    if (d > FIGHT.leash) {
      const k = (Math.min(6, (d - FIGHT.leash) * 1.6) * dt) / d;
      b.x += (this.c.x - b.x) * k;
      b.z += (this.c.z - b.z) * k;
    }
  }

  // 배 밑에 몸이 있으면 그 위로 올라탄다(배를 들어 올릴 높이)
  lift() {
    return 0;
  }

  // ── 간식 ──
  // 뱃머리 앞에 있으면 던져 준다. mouth: 받아먹는 자리
  target(b) {
    if (this.state !== 'attack' || !this.solids.length) return null;
    const M = this.mouth();
    const near = Math.min(...this.solids.map((o) => far(o, b) - o.r));
    if (near > FIGHT.feed || Math.abs(wrap(dirTo(b, M) - b.h)) > HARPOON.cone) return null;
    return {
      ...M,
      hit: () => {
        if (this.state !== 'attack') return;
        this.full = Math.min(FIGHT.full, this.full + FIGHT.snack);
        this.on('snack', this.full / FIGHT.full);
      },
    };
  }

  mouth() {
    return { x: this.c.x, y: 1.6, z: this.c.z };
  }

  // ── 공격의 공통 ──
  // 예고가 다 찼을 때: 배가 안에 있으면 쏟고, 아슬아슬하게 비켰으면 칭찬한다
  strike(tell, what, from = tell) {
    const b = this.s.boat;
    if (tell.hits(b.x, b.z, BOAT.r * 0.8)) {
      this.hitBy[what] = (this.hitBy[what] || 0) + 1;
      if (this.s.spill(from.x, from.z)) this.on('struck', what);
      return true;
    }
    if (tell.hits(b.x, b.z, BOAT.r + 0.7)) this.s.nearMiss();
    return false;
  }

  *wait(sec) {
    for (let t = 0; t < sec; t += this.dt) yield;
  }

  // 배가 sec초 뒤에 있을 자리
  ahead(sec) {
    const b = this.s.boat;
    return { x: b.x + b.vx * sec, z: b.z + b.vz * sec };
  }

  // ── 봇 ──
  // t초 뒤에 (x, z)가 위험한가
  danger(x, z, t) {
    for (const T of this.s.tells.list) {
      const rest = T.dur - T.t;
      if (rest > -0.05 && Math.abs(t - rest) < 0.16 && T.hits(x, z, BOAT.r + 0.35)) return true;
    }
    return false;
  }

  // 봇이 갈 방향(월드, 길이 1). 하고 싶은 쪽에서 시작해 조금씩 틀며 앞일을 셈해 보고, 다치지 않는 가장 가까운 쪽을 고른다
  dodge(b) {
    const v = this.s.v;
    const w = botStick(v);
    const want = Math.atan2(w.x, w.z);
    let best = want;
    let low = Infinity;
    for (let i = 0; i < 17; i++) {
      const off = Math.ceil(i / 2) * (i % 2 ? 1 : -1) * 0.38;
      const cost = this.foresee(b, want + off) + Math.abs(off) * 0.5;
      if (cost < low) {
        low = cost;
        best = want + off;
      }
      if (low <= 0) break;
    }
    return { x: sin(best), z: cos(best) };
  }

  foresee(b, h) {
    const q = { ...b };
    const v = this.s.v;
    const o = { v: v.topSpeed(), turn: v.turnRate() };
    let cost = 0;
    for (let t = 0; t < 1.9; t += 0.08) {
      steerBoat(q, h, 1, 0.08, o);
      if (this.danger(q.x, q.z, t)) cost += 12;
      if (t < 0.7) for (const s of this.solids) if (far(s, q) < s.r + BOAT.r - 0.1) cost += 0.25;
    }
    return cost;
  }
}

// ───────────── 달님이 ─────────────
// 비스듬히 누워 있다가 꼬리를 배 쪽으로 돌려 내려친다. 너무 세게 쳐서 물구나무를 서면 그 꼬리가, 하품하고 졸면 그 머리가 빛난다
export class Whale extends Fight {
  constructor(s, key = 'whale') {
    super(s, key);
    this.yaw = DOWN; // 머리가 보는 쪽
    this.aim = DOWN;
    this.pose = 'lie';
  }

  start(center) {
    super.start(center);
    const b = this.s.boat;
    const side = wrap(dirTo(this.c, b) - DOWN) < 0 ? -1 : 1;
    this.yaw = this.aim = DOWN + side * this.N.lie;
  }

  go(state) {
    if (state === 'attack' || state === 'heart' || state === 'bye') this.pose = 'lie';
    super.go(state);
  }

  mouth() {
    const m = this.N.yawn.mouth;
    return { x: this.c.x + sin(this.yaw) * m, y: 1.4, z: this.c.z + cos(this.yaw) * m };
  }

  move(dt) {
    const calm = this.state === 'attack' && !this.act;
    if (calm) {
      this.approach(dt, this.N.near, this.N.swim);
      // 숨을 고를 때는 얼굴과 꼬리가 다 보이게 비스듬히 돌아온다
      this.aim = DOWN + (wrap(this.yaw - DOWN) < 0 ? -1 : 1) * this.N.lie;
    }
    this.yaw = slew(this.yaw, this.aim, this.N.turn * dt * (calm ? 0.4 : 1));
    const { x, z } = this.c;
    const s = sin(this.yaw);
    const c = cos(this.yaw);
    if (this.pose === 'stand') this.solids = [{ x, z, r: this.N.stand.solid }];
    else if (this.pose === 'doze') this.solids = [{ x, z, r: this.N.doze.solid }];
    else this.solids = [[-2.4, 1.3], [0, 2.3], [2.6, 2.9], [5.2, 2.8]].map(([k, r]) => ({ x: x + s * k, z: z + c * k, r }));
  }

  // 한숨: 물결 고리가 퍼진다. 두 틈 가운데 하나는 늘 배 가까이에 있다
  *sigh() {
    const N = this.N.sigh;
    const b = this.s.boat;
    const side = R() < 0.5 ? -1 : 1;
    const a = dirTo(this.c, b) + side * between(...N.off);
    const T = this.s.tells.add({ kind: 'ring', x: this.c.x, z: this.c.z, r: N.r0, w: N.w, gaps: [[a, N.gap], [a + Math.PI, N.gap]], dur: N.tell, linger: (N.r1 - N.r0) / N.v });
    this.wave = T;
    while (!T.done) yield;
    this.on('sigh');
    let met = false;
    while (T.r < N.r1) {
      T.r += N.v * this.dt;
      if (!met && T.r > far(this.c, b) - 0.3) {
        met = true;
        if (T.hits(b.x, b.z, 0.5)) {
          const d = dirTo(this.c, b);
          this.hitBy.sigh = (this.hitBy.sigh || 0) + 1;
          this.s.push(sin(d) * N.push, cos(d) * N.push);
          this.on('pushed');
        } else if (far(this.c, b) < N.r1 - 1) this.on('through');
      }
      yield;
    }
    this.wave = null;
  }

  // 꼬리: 몸을 돌려 꼬리를 배 위로 가져와 내려친다. 카메라 쪽으로는 돌리지 않는다(얼굴이 가려진다)
  *tail() {
    const N = this.N.tail;
    const p = this.ahead(N.lead);
    let off = wrap(dirTo(this.c, p) - DOWN);
    // 화면 앞으로 곧장 치면 얼굴이 안 보이고, 뒤로 곧장 치면 큰 몸이 예고를 가린다
    off = (off < 0 ? -1 : 1) * clamp(Math.abs(off), N.side, N.back);
    const a = DOWN + off;
    this.aim = wrap(a + Math.PI);
    this.pose = 'raise';
    const T = this.s.tells.add({ kind: 'strip', x: this.c.x + sin(a) * N.mid, z: this.c.z + cos(a) * N.mid, w: N.w, l: N.l, rot: a, dur: N.tell });
    this.slap = T;
    while (!T.done) yield;
    const b = this.s.boat;
    // 가운데 줄에서 옆으로 튕겨 나간다
    const along = (b.x - this.c.x) * sin(a) + (b.z - this.c.z) * cos(a);
    this.strike(T, 'tail', { x: this.c.x + sin(a) * along, z: this.c.z + cos(a) * along });
    this.pose = 'slap';
    this.on('slap', { x: this.c.x + sin(a) * 6.8, z: this.c.z + cos(a) * 6.8 });
    yield* this.wait(0.55);
    this.pose = 'lie';
  }

  // 하품: 물이 입으로 빨려 든다. 원이 다 차면 입을 다문다
  *yawn() {
    const N = this.N.yawn;
    const b = this.s.boat;
    this.aim = DOWN + clamp(wrap(dirTo(this.c, b) - DOWN), -1.9, 1.9);
    this.pose = 'yawn';
    yield* this.wait(N.tell);
    this.aim = this.yaw;
    const M = this.mouth();
    const T = this.s.tells.add({ kind: 'disc', x: M.x, z: M.z, r: N.r, dur: N.sec });
    this.gulp = T;
    this.on('inhale', M);
    const pull = (o, v) => {
      const d = far(o, M);
      if (d > N.reach || d < 0.6) return;
      const k = (v * clamp((N.reach - d) / 3, 0, 1) * this.dt) / d;
      o.x += (M.x - o.x) * k;
      o.z += (M.z - o.z) * k;
    };
    while (!T.done) {
      pull(b, N.pull);
      for (const s of this.s.v.fish.list) {
        pull(s, N.pull * 0.6);
        for (const f of s.fish) pull(f, N.pull * 0.6);
      }
      yield;
    }
    this.gulp = null;
    this.pose = 'lie';
    if (this.strike(T, 'yawn', this.c)) {
      const d = dirTo(this.c, b);
      this.s.push(sin(d) * N.push, cos(d) * N.push);
      this.on('sneeze', M);
    } else this.on('chomp', M);
    yield* this.wait(0.5);
  }

  expose() {
    this.pose = this.kind;
    if (this.kind === 'doze') this.aim = DOWN;
    return { x: this.c.x, z: this.c.z, r: this.N[this.kind].r };
  }

  danger(x, z, t) {
    if (super.danger(x, z, t)) return true;
    const W = this.wave;
    if (W) {
      // 퍼지는 물결이 그때 어디에 있을까
      const r = W.r + this.N.sigh.v * Math.max(0, t - Math.max(0, W.dur - W.t));
      const now = W.r;
      W.r = r;
      const hit = r < this.N.sigh.r1 && W.hits(x, z, 0.9);
      W.r = now;
      if (hit) return true;
    }
    return !!this.gulp && Math.hypot(x - this.gulp.x, z - this.gulp.z) < 5.5;
  }
}

// ───────────── 먹돌이 ─────────────
// 다리로 물을 내려친다. 마지막에 친 다리가 물 위에 뻗어 어질어질하면 그 가운데가 빛난다. 셋째 하트는 도는 다리보다 앞서 머리를 한 바퀴
export class Octo extends Fight {
  constructor(s, key = 'octo') {
    super(s, key);
    this.slams = []; // { i 다리, a 방향, tell, t, hit }
    this.arm = null; // 물 위에 뻗은 다리
    this.puddles = []; // { x, z, r, t }
    this.hand = null; // 도는 다리 { a 지금 각, side }
  }

  go(state) {
    if (state !== 'heart') this.arm = null;
    this.hand = null;
    if (state !== 'attack') this.slams = [];
    super.go(state);
  }

  move(dt) {
    if (this.state === 'attack' && !this.act) this.approach(dt, this.N.near, this.N.swim);
    // 왕관을 돌려줄 때는 배 곁까지 바짝 온다
    else if (this.state === 'heart' || this.state === 'friend') this.approach(dt, this.N.near, this.N.swim * 1.8);
    this.solids = [{ x: this.c.x, z: this.c.z, r: this.N.solid }];
    const N = this.N.ink;
    const b = this.s.boat;
    this.puddles = this.puddles.filter((p) => (p.t += dt) < N.sec);
    for (const p of this.puddles) {
      const inside = far(p, b) < p.r + 0.2;
      if (inside) {
        this.s.slow(N.slow, 0.15);
        // 먹물에 줄이 녹는다. 들어설 때 한 번 알린다
        if (!p.in) this.on('inked', p);
        this.s.v.rope.clear();
      }
      p.in = inside;
    }
  }

  // 방향 a를 내려칠 다리: 가장 가까운 자리의 놀고 있는 다리
  armFor(a) {
    let best = 0;
    let low = 9;
    for (let i = 0; i < 8; i++) {
      if (this.slams.some((q) => q.i === i)) continue;
      const d = Math.abs(wrap(((i + 0.5) / 8) * TAU + DOWN - a));
      if (d < low) {
        low = d;
        best = i;
      }
    }
    return best;
  }

  *slam() {
    yield* this.beat([dirTo(this.c, this.ahead(this.N.slam.lead))]);
  }

  *fan() {
    const F = this.N.fan;
    const a = dirTo(this.c, this.ahead(this.N.slam.lead));
    const side = R() < 0.5 ? -1 : 1;
    yield* this.beat([a - side * F.wide, a + side * F.wide, a]);
  }

  *beat(dirs) {
    const N = this.N.slam;
    this.slams = [];
    for (const [j, a] of dirs.entries()) this.slams.push({ i: this.armFor(a), a, t: -j * this.N.fan.gap, tell: null, hit: false });
    while (this.slams.some((q) => !q.hit)) {
      for (const q of this.slams) {
        q.t += this.dt;
        if (q.t < 0 || q.hit) continue;
        if (!q.tell) q.tell = this.s.tells.add({ kind: 'strip', x: this.c.x + sin(q.a) * N.mid, z: this.c.z + cos(q.a) * N.mid, w: N.w, l: N.l, rot: q.a, dur: N.tell });
        if (!q.tell.done) continue;
        q.hit = true;
        const b = this.s.boat;
        const along = clamp((b.x - this.c.x) * sin(q.a) + (b.z - this.c.z) * cos(q.a), 2, 8.6);
        this.strike(q.tell, 'arm', { x: this.c.x + sin(q.a) * along, z: this.c.z + cos(q.a) * along });
        this.on('smack', q);
      }
      yield;
    }
    this.arm = this.slams[this.slams.length - 1];
    yield* this.wait(this.queue.length ? 0.5 : 0.1);
    if (this.queue.length) this.arm = null;
  }

  // 먹물: 배가 갈 길에 세 덩이. 쏟게 하지는 않고 느려지고 줄이 녹는다
  *ink() {
    const N = this.N.ink;
    const list = N.lead.map((t) => {
      const p = this.ahead(t);
      return this.s.tells.add({ kind: 'disc', x: p.x + between(-0.6, 0.6), z: p.z + between(-0.6, 0.6), r: N.r, dur: N.tell });
    });
    this.blobs = list;
    this.on('spit', list);
    while (!list[0].done) yield;
    this.blobs = null;
    for (const q of list) this.puddles.push({ x: q.x, z: q.z, r: N.r, t: 0, in: false });
    this.on('splat', list);
    yield* this.wait(0.35);
  }

  expose() {
    if (this.kind === 'spin') {
      this.act = this.spin();
      return { x: this.c.x, z: this.c.z, r: this.N.spin.r };
    }
    // 배가 불러 틈이 났으면 가까운 다리를 스르르 뻗는다
    if (!this.arm) {
      const a = dirTo(this.c, this.s.boat);
      this.slams = [];
      this.arm = { i: this.armFor(a), a, hit: true };
    }
    const N = this.N.slam;
    return { x: this.c.x + sin(this.arm.a) * N.spot, z: this.c.z + cos(this.arm.a) * N.spot, r: N.r };
  }

  // 빙글빙글: 배가 다가오는 동안은 등 뒤에서 기다리다가, 배가 도는 쪽으로 따라온다
  *spin() {
    const N = this.N.spin;
    const b = this.s.boat;
    const H = (this.hand = { a: 0, side: 1, k: 0, turn: 0 });
    let wait = 0;
    let met = false;
    for (;;) {
      const at = dirTo(this.c, b);
      const d = far(this.c, b);
      H.k = Math.min(1, H.k + this.dt / N.tell);
      if (!met) {
        H.side = b.vx * cos(at) - b.vz * sin(at) >= 0 ? 1 : -1;
        const a = wrap(at - H.side * N.back);
        H.a = H.k < 0.2 ? a : slew(H.a, a, N.v * this.dt);
        if (H.k >= 1 && d < N.l) {
          met = true;
          this.on('spin', H);
        }
      } else {
        H.a = wrap(H.a + H.side * N.v * this.dt);
        H.turn += N.v * this.dt;
        wait -= this.dt;
        const off = wrap(at - H.a) * H.side;
        if (d < N.l + 0.5 && Math.abs(off) * d < N.w + BOAT.r && wait <= 0) {
          // 도는 쪽으로 쭉 밀어 준다: 맞아도 한 바퀴에 가까워진다
          wait = 0.8;
          const h = at + H.side * (Math.PI / 2 - 0.25);
          this.s.push(sin(h) * N.shove, cos(h) * N.shove);
          this.on('shoved');
        }
      }
      yield;
    }
  }

  lift(x, z) {
    const A = this.state === 'weak' && this.kind === 'arm' ? this.arm : null;
    if (!A) return 0;
    const dx = x - this.c.x;
    const dz = z - this.c.z;
    const along = dx * sin(A.a) + dz * cos(A.a);
    const side = dx * cos(A.a) - dz * sin(A.a);
    if (along < 1 || along > 9.5) return 0;
    return Math.exp(-((side / 1.05) ** 2)) * 0.95 * clamp((9.5 - along) / 1.5, 0, 1);
  }
}

// ───────────── 은비 ─────────────
// 머리가 지나간 길을 몸이 그대로 따라온다(trail). 물 위를 튀며 스치고, 배를 둘러싸다가 제 몸이 엉켜 매듭이 된다
const STEP = 0.3;
const TRAIL = 64;

export class Ribbon extends Fight {
  constructor(s, key = 'ribbon') {
    super(s, key);
    this.head = { x: 0, y: 0, z: 0, h: 0 };
    this.trail = []; // 머리부터 꼬리 쪽으로 { x, y, z }
    this.body = 'swim'; // swim 헤엄 · knot 매듭 · curl 똬리
  }

  start(center) {
    super.start(center);
    // 배 밑을 지나 앞으로 나온다: 배 뒤쪽 먼 곳에서 시작한다
    const b = this.s.boat;
    const a = dirTo(this.c, b);
    this.lay(b.x + sin(a) * 9, -1.6, b.z + cos(a) * 9, a + Math.PI);
  }

  go(state) {
    this.body = state === 'heart' ? this.body : 'swim';
    super.go(state);
  }

  // 머리를 (x, y, z)에 놓고 h쪽을 보게 몸을 곧게 편다
  lay(x, y, z, h) {
    Object.assign(this.head, { x, y, z, h });
    this.trail = Array.from({ length: TRAIL }, (_, i) => ({ x: x - sin(h) * i * STEP, y, z: z - cos(h) * i * STEP }));
  }

  lead(x, y, z) {
    const H = this.head;
    const T = this.trail;
    if (Math.hypot(x - H.x, z - H.z) > 1e-4) H.h = Math.atan2(x - H.x, z - H.z);
    H.x = x;
    H.y = y;
    H.z = z;
    // 한 프레임에 여러 칸을 가도 점 사이는 고르다
    for (let g = 0; g < 8; g++) {
      const f = T[0];
      const d = Math.hypot(x - f.x, y - f.y, z - f.z);
      if (d < STEP) break;
      const k = STEP / d;
      T.unshift({ x: f.x + (x - f.x) * k, y: f.y + (y - f.y) * k, z: f.z + (z - f.z) * k });
    }
    if (T.length > TRAIL) T.length = TRAIL;
  }

  // (tx, tz) 쪽으로 틀며 나아간다
  swim(tx, tz, v, turn, y = 0.25) {
    const H = this.head;
    const h = slew(H.h, Math.atan2(tx - H.x, tz - H.z), turn * this.dt);
    const k = v * this.dt;
    this.lead(H.x + sin(h) * k, H.y + (y - H.y) * Math.min(1, this.dt * 4), H.z + cos(h) * k);
  }

  move() {
    const b = this.s.boat;
    const N = this.N.roam;
    const roam = this.state === 'enter' || (this.state === 'attack' && !this.act);
    if (roam) {
      // 배 둘레를 넓게 돈다
      const a = dirTo(b, this.head) + 0.7;
      this.swim(b.x + sin(a) * N.r, b.z + cos(a) * N.r, N.v, N.turn);
    }
    if (this.state !== 'weak' && this.state !== 'heart') {
      this.c.x += (clamp(b.x, -20, 40) - this.c.x) * Math.min(1, this.dt * 1.5);
      this.c.z += (clamp(b.z, -60, -44) - this.c.z) * Math.min(1, this.dt * 1.5);
    }
    const S = this.spot;
    this.solids = S && this.body !== 'swim' ? [{ x: S.x, z: S.z, r: this.N[this.body].solid }] : [];
  }

  mouth() {
    return { x: this.head.x, y: 0.8, z: this.head.z };
  }

  // 띠 몸에는 딱딱한 자리가 없다: 머리가 가까우면 던져 준다
  target(b) {
    if (this.state !== 'attack' || this.head.y < -0.5) return null;
    const keep = this.solids;
    this.solids = [{ x: this.head.x, z: this.head.z, r: 0.5 }];
    const T = super.target(b);
    this.solids = keep;
    return T;
  }

  // 물수제비: 화면 위아래로 뻗은 길을 네 번 튀며 지난다. 튀어 오른 자리 밑은 비어 있다
  *skip() {
    const N = this.N.skip;
    const p = this.ahead(N.lead);
    const up = R() < 0.5;
    const h = wrap(DOWN + (up ? Math.PI : 0) + between(-N.tilt, N.tilt));
    const s = sin(h);
    const c = cos(h);
    const from = -N.l / 2 - 3;
    const T = this.s.tells.add({ kind: 'lane', x: p.x, z: p.z, w: N.w, l: N.l, rot: h, n: N.n, dur: N.tell });
    this.on('dive');
    // 예고 동안 물속으로 길 끝에 가 있는다
    const H = this.head;
    while (!T.done) {
      this.lead(H.x + sin(H.h) * 7 * this.dt, H.y + (-2.6 - H.y) * Math.min(1, this.dt * 5), H.z + cos(H.h) * 7 * this.dt);
      yield;
    }
    this.lay(p.x + s * from, -2, p.z + c * from, h);
    this.on('skip');
    const cell = N.l / N.n;
    const high = (k) => {
      // 칸 가운데마다 물에 닿는다
      const q = (k + N.l / 2) / cell;
      const wave = Math.abs(cos(q * Math.PI)) * N.h + 0.1;
      return k < -N.l / 2 ? -2 + (wave + 2) * clamp((k - from) / 3, 0, 1) : k > N.l / 2 ? wave - (k - N.l / 2) * 1.1 : wave;
    };
    const b = this.s.boat;
    let met = false;
    let last = -1;
    for (let k = from; k < N.l / 2 + 5; k += N.v * this.dt) {
      this.lead(p.x + s * k, high(k), p.z + c * k);
      const cellAt = Math.floor((k + N.l / 2) / cell - 0.5);
      if (cellAt !== last && cellAt >= 0 && cellAt < N.n) this.on('touch', { x: p.x + s * k, z: p.z + c * k });
      last = cellAt;
      const along = (b.x - p.x) * s + (b.z - p.z) * c;
      const side = Math.abs((b.x - p.x) * c - (b.z - p.z) * s);
      if (!met && k >= along - 0.5 && k < along + 3) {
        met = true;
        if (side < N.w / 2 + BOAT.r * 0.7) {
          if (high(along) < 1.5) {
            this.hitBy.skip = (this.hitBy.skip || 0) + 1;
            if (this.s.spill(p.x + s * along + c * (side || 0.1), p.z + c * along - s * (side || 0.1))) this.on('struck', 'skip');
          } else {
            this.s.nearMiss();
            this.on('under');
          }
        } else if (side < N.w / 2 + BOAT.r + 0.7) this.s.nearMiss();
      }
      yield;
    }
    for (let t = 0; t < 0.7; t += this.dt) {
      this.lead(H.x + s * N.v * 0.6 * this.dt, H.y + (0.2 - H.y) * Math.min(1, this.dt * 5), H.z + c * N.v * 0.6 * this.dt);
      yield;
    }
  }

  // 둘러싸기: 배가 물고기에게 하던 일을 배에게 한다. 뒤에서 들어와 앞이 마지막에 닫힌다
  *wrap() {
    const N = this.N.wrap;
    const b = this.s.boat;
    const H = this.head;
    const side = R() < 0.5 ? -1 : 1;
    const o = { x: b.x, z: b.z };
    const T = this.s.tells.add({ kind: 'ring', x: o.x, z: o.z, r: N.r0, w: 0.9, gaps: [[b.h, 1.9]], dur: N.tell });
    this.on('dive');
    const track = () => {
      const k = Math.min(1, this.dt * 4);
      o.x += (b.x - o.x) * k;
      o.z += (b.z - o.z) * k;
    };
    while (!T.done) {
      this.lead(H.x + sin(H.h) * 7 * this.dt, H.y + (-2.6 - H.y) * Math.min(1, this.dt * 5), H.z + cos(H.h) * 7 * this.dt);
      track();
      T.x = o.x;
      T.z = o.z;
      T.gaps[0][0] = b.h;
      yield;
    }
    let a = b.h + Math.PI;
    let r = N.r0;
    // 닿는 순간의 접선으로 들어온다
    const h = a + side * (Math.PI / 2);
    this.lay(o.x + sin(a) * r, -1.2, o.z + cos(a) * r, h);
    this.on('wrap');
    this.held = o;
    let out = false;
    for (let t = 0; t < N.sec && !out; t += this.dt) {
      if (t < N.track) track();
      r = N.r0 + (N.r1 - N.r0) * (t / N.sec);
      a += (side * N.v * this.dt) / r;
      this.lead(o.x + sin(a) * r, H.y + (0.25 - H.y) * Math.min(1, this.dt * 6), o.z + cos(a) * r);
      this.fence();
      out = t > N.track * 0.6 && far(o, b) > r + 1.1;
      yield;
    }
    this.held = null;
    this.knot = { x: o.x, z: o.z };
    if (out) this.on('slipped');
    else {
      this.hitBy.wrap = (this.hitBy.wrap || 0) + 1;
      if (this.s.spill(o.x + 0.1, o.z)) this.on('hug', o);
      yield* this.wait(0.5);
    }
  }

  // 띠 몸은 넘을 수 없다: 닿으면 있던 쪽으로 되밀린다
  fence() {
    const b = this.s.boat;
    const w = this.N.wrap.body + BOAT.r;
    let low = w;
    let p = null;
    for (const q of this.trail) {
      if (q.y < -0.6) continue;
      const d = far(q, b);
      if (d < low) {
        low = d;
        p = q;
      }
    }
    if (!p) return;
    const k = Math.min(w - low, FIGHT.bump * this.dt) / (low || 1);
    b.x += (b.x - p.x) * k;
    b.z += (b.z - p.z) * k;
  }

  expose() {
    if (this.kind === 'chase') {
      this.act = this.chase();
      return (this.live = { x: this.head.x, z: this.head.z, r: this.N.chase.r });
    }
    this.body = 'knot';
    const p = this.knot || { x: this.head.x, z: this.head.z };
    this.knot = null;
    return { x: p.x, z: p.z, r: this.N.knot.r };
  }

  // 꼬리잡기: 배를 쫓아오며 안쪽으로 질러 온다. 그래서 동그랗게 돌면 제 발로 줄 안에 들어온다
  *chase() {
    const N = this.N.chase;
    const b = this.s.boat;
    const S = this.live;
    this.window += N.sec;
    let rest = 0;
    let wait = 1;
    for (let t = 0; t < N.sec; t += this.dt) {
      rest -= this.dt;
      wait -= this.dt;
      // 너무 멀면 서둘러 따라온다
      const d = far(this.head, b);
      const v = rest > 0 ? 0.4 : N.v + clamp(d - 9, 0, 5);
      this.swim(b.x, b.z, v, N.turn);
      S.x = this.head.x;
      S.z = this.head.z;
      if (d < N.touch && wait <= 0) {
        wait = N.wait;
        rest = 0.7;
        const a = dirTo(this.head, b);
        this.s.push(sin(a) * N.shove, cos(a) * N.shove);
        this.on('tag');
      }
      yield;
    }
    this.body = 'curl';
    S.r = this.N.curl.r;
    this.on('curl');
  }

  lift(x, z) {
    if (this.state !== 'weak' || this.body !== 'swim') return 0;
    let low = 9;
    for (const q of this.trail) low = Math.min(low, Math.hypot(q.x - x, q.z - z));
    return Math.exp(-((low / 0.95) ** 2)) * 1.15;
  }

  danger(x, z, t) {
    if (super.danger(x, z, t)) return true;
    const o = this.held;
    // 둘러싸이는 동안에는 바깥으로 나가고 싶다. 몸은 넘지 못한다
    if (!o) return false;
    if (this.trail.some((q) => q.y > -0.6 && Math.hypot(q.x - x, q.z - z) < 1.5)) return true;
    return t > 1.2 && Math.hypot(x - o.x, z - o.z) < 5;
  }
}
