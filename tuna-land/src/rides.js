// 참치랜드의 놀이기구. 모는 동안은 game.setPilot이 걷기·화면·안내를 이쪽에 넘긴다(한 손가락, 스틱 하나).
//
//   RailRide      길(Path) 위를 달리는 몸: 스틱으로 옆·위아래로 비껴 별 등을 줍는다. 친구들이 태워다 주는 이동 셋과 마지막 비행이 같이 쓴다
//   SpoutShow     놀이기구 1 고래 물기둥 · SwingShow 2 문어 회전그네 · TrainShow 3 산갈치 하늘열차
//                 손님만 타고 혼자 돌기도 하고(step), 플레이어가 타면 스틱을 받는다
//   WindUp·Draw·Reveal  짓는 놀이: 그네 태엽 감기, 눈밭에 궤도 그리기, 궤도가 솟는 장면
//   Sequence      위의 것들을 차례로 잇는 조종(pilot)
//   Park          공원 전체: 짓기, 글자, 손님, 발판, 동전, 저장할 궤도
//
// 못 타거나 실패하는 일은 없다. 별 등은 많이 주울수록 기분만 좋다. 그림의 난수는 quiet 안에서, 시간은 dt로만 센다.
import * as THREE from 'three';
import { DECK_Y, landSdf } from './config.js';
import { aside, ease, nearView, quiet } from './fx.js';
import { NavGrid } from './navgrid.js';
import { MOOD, M_FOG, M_FOGR } from './render/shade.js';
import { seaHeight } from './render/sea.js';
import { Drawer, Path, STATION, TRACK, buildTrack, frameAt, makeFrame, packLine } from './track.js';
import { BULB, Bulbs, CAR, Coins, Groove, KITS, Kit, LETTERS, Lanterns, PARK, RidePads, SEAT_R, TONE, TRAY, kitMesh, letterKit, makeColumn, makeFarLand, makeHoops, makeTrack, makeTrain, makeTube } from './art/park.js';
import * as GIANTS from './art/standin.js';

const DEG = Math.PI / 180;
const _v = new THREE.Vector3();
const _w = new THREE.Vector3();
const _e = new THREE.Euler();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-dt * rate));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const smooth = (x) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};

// 별 등을 주울 때의 음: 오음계로 차례차례 오른다
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
// 별 등을 이만큼 주우면 '신나요!'
const HAPPY = 0.7;
// 놀이기구 화면의 안개[시작, 끝]
const FOG = [42, 124];
// 발판에 이만큼 서 있으면 탄다
const STAND = 0.6;

const RIDE = [
  { pad: [-11.9, 26.5], exit: [-10.4, 26.5], tone: TONE.coral, name: '고래 물기둥', line: '물기둥을 타고 둘러봐요' },
  { pad: [3.0, 28.4], exit: [3.4, 28.6], tone: TONE.mint, name: '문어 회전그네', line: '위아래로 별 등을 주워요' },
  { pad: [2.5, 32.6], exit: [2.5, 32.4], tone: TONE.violet, name: '산갈치 하늘열차', line: '몸을 기울여 별 등을 주워요' },
];

// 물기둥 위에서 보이는 네 자리. 눈길이 잠깐 머물면 그날 일을 떠올린다
const MEMORY = [
  { x: 1.7, y: 1.5, z: -6.8, text: '첫 참치를 잡은 자리', tone: '#ffd35e' },
  { x: 21, y: 1.5, z: -5, text: '처음 연 시장', tone: '#ff9a6e' },
  { x: -32, y: 2.5, z: -3, text: '왕관을 받은 섬', tone: '#c9a2ff' },
  { x: -8, y: 0.5, z: -58, text: '친구를 만난 바다', tone: '#7df0e0' },
];

// 사람(플레이어든 손님이든)을 자리에 놓는다
function put(who, p, yaw, pitch = 0, roll = 0) {
  who.root.position.copy(p);
  who.root.rotation.set(pitch, yaw, roll, 'YXZ');
}

// 화면 스틱 → 월드 방향
const worldStick = (g, iv, out) => out.set(g.camRight.x * iv.x + g.camForward.x * iv.y, 0, g.camRight.z * iv.x + g.camForward.z * iv.y);

const portrait = (g) => g.camera.aspect < 0.8;

// ───────────── 조종 묶음 ─────────────
// 조각마다 { start?, drive(dt, t, iv), camera(dt), goal?, over }. 하나가 끝나면(over) 다음으로 넘어간다
export class Sequence {
  constructor(park, steps, onDone = null) {
    this.park = park;
    this.g = park.g;
    this.steps = steps;
    this.i = -1;
    this.onDone = onDone;
    this.quiet = true;
    this.auto = false;
    // 품은 짐은 타는 동안 내려 둔다(높이 쌓인 지폐가 풍경을 가린다)
    const bag = this.g.player.avatar.carry;
    bag.matrix.makeScale(0.001, 0.001, 0.001);
    bag.matrixWorldNeedsUpdate = true;
    this.next();
  }

  get cur() {
    return this.steps[this.i];
  }

  next() {
    this.i++;
    if (this.cur && this.cur.start) this.cur.start();
  }

  // 봇이 켜져 있으면 이번 프레임은 놀이기구가 제 손으로 스틱을 움직인다
  bot() {
    this.auto = true;
  }

  drive(dt, t, iv) {
    const g = this.g;
    const P = g.player;
    if (P.sled) P.sled.visible = false;
    if (P.rope) P.rope.visible = false;
    if (this.auto) iv = (this.cur.pick && this.cur.pick()) || { x: 0, y: 0 };
    this.auto = false;
    this.cur.drive(dt, t, iv);
    P.x = P.root.position.x;
    P.z = P.root.position.z;
    P.yaw = P.root.rotation.y;
    P.vx = P.vz = P.speed = 0;
    while (this.cur && this.cur.over) this.next();
    if (!this.cur) this.end();
  }

  camera(dt) {
    const c = this.cur;
    const shot = c && c.camera(dt);
    this.park.view(shot && shot.eye);
    return shot;
  }

  goal(t, dt) {
    const c = this.cur;
    const ui = this.g.ui;
    const line = c && c.goal ? c.goal() : null;
    const text = line ? line[0] : '';
    // 처음 몇 초는 큰 띠로 알려 준다
    ui.setGoal(text, 0, 0, text, !!(line && line[2]));
    ui.setGoalProgress(line ? line[1] : null);
  }

  end() {
    const P = this.g.player;
    P.root.rotation.set(0, P.yaw, 0, 'XYZ');
    P.root.position.y = DECK_Y;
    P.armLean.apply(0);
    if (this.g.pilot === this) this.g.setPilot(null);
    if (this.onDone) this.onDone();
  }
}

// 지금 자리에서 to까지 폴짝 뛴다
class Hop {
  constructor(park, to, { dur = 0.7, high = 1.6, zoom = 1.15 } = {}) {
    this.park = park;
    this.to = to;
    this.dur = dur;
    this.high = high;
    this.zoom = zoom;
  }

  start() {
    this.t = 0;
    this.from = this.park.g.player.root.position.clone();
    this.park.g.audio.pop();
  }

  drive(dt) {
    const P = this.park.g.player;
    this.t += dt;
    const k = Math.min(1, this.t / this.dur);
    _v.set(this.to[0], this.to[2] ?? DECK_Y, this.to[1]);
    const yaw = Math.atan2(_v.x - this.from.x, _v.z - this.from.z);
    _v.lerpVectors(this.from, _v, k);
    _v.y += this.high * 4 * k * (1 - k);
    put(P, _v, yaw);
    P.avatar.update(dt, 0, k < 1 ? 'up' : false);
    this.over = k >= 1;
  }

  camera() {
    const p = this.park.g.player.root.position;
    return { x: p.x, z: p.z, zoom: this.zoom };
  }
}

// ───────────── 길 위를 달리는 몸 ─────────────
// o: { path, speed(수 또는 (s, ride) → 수), side(옆으로 비낄 수 있는 폭, 수 또는 (s) → 수), lift([아래, 위]), stars([[k, 옆, 위]…]),
//      seatView(true면 스틱 좌우 = 몸의 좌우), place(ride, dt, t), seat(ride, out), camera(ride, dt), cues([[k, fn]…]), text, onStar }
// 읽는 값: s·k(0~1)·p(비낀 뒤의 자리)·d(앞)·r(오른쪽)·yaw·pitch·roll·v·side·up·got
export class RailRide {
  constructor(park, o) {
    this.park = park;
    this.g = park.g;
    this.o = o;
    this.path = o.path;
    this.p = new THREE.Vector3();
    this.d = new THREE.Vector3(0, 0, 1);
    this.r = new THREE.Vector3(-1, 0, 0);
    this.seat = new THREE.Vector3();
    this.s = this.t = this.side = this.up = this.vs = this.vu = this.roll = this.got = 0;
    this.v = this.speedAt();
    this.cue = 0;
    this.over = false;
  }

  start() {
    const f = { x: 0, y: 0, z: 0 };
    const h = { x: 0, y: 0, z: 0 };
    this.stars = (this.o.stars || []).map(([k, side, up = 0]) => {
      this.path.at(k * this.path.length, f);
      this.path.dir(k * this.path.length, h, 1.2);
      const l = Math.hypot(h.x, h.z) || 1;
      return { x: f.x - (h.z / l) * side, y: f.y + up, z: f.z + (h.x / l) * side, side, up, s: k * this.path.length };
    });
    this.park.lanterns.set(this.stars);
    this.step(0, 0);
  }

  get k() {
    return this.s / this.path.length;
  }

  get pitch() {
    return Math.asin(clamp(this.d.y, -1, 1));
  }

  speedAt() {
    return typeof this.o.speed === 'function' ? this.o.speed(this.s, this) : this.o.speed;
  }

  sideAt() {
    const w = this.o.side || 0;
    return typeof w === 'function' ? w(this.s) : w;
  }

  // 봇의 손: 다음 별 등 쪽으로 비낀다
  pick() {
    const next = this.stars.find((l) => l.s > this.s + 1);
    if (!next) return null;
    const x = clamp((next.side - this.side) * 1.2, -1, 1);
    const y = clamp((next.up - this.up) * 1.2, -1, 1);
    if (this.o.seatView) return { x, y };
    return { x: this.r.x * this.g.camRight.x * x + this.r.z * this.g.camRight.z * x, y: this.r.x * this.g.camForward.x * x + this.r.z * this.g.camForward.z * x };
  }

  drive(dt, t, iv) {
    this.t += dt;
    let x = iv.x;
    if (!this.o.seatView) x = worldStick(this.g, iv, _v).dot(this.r);
    const lift = this.o.lift || [0, 0];
    this.vs = damp(this.vs, x * 5.2, 5, dt);
    this.vu = damp(this.vu, lift[1] > lift[0] ? iv.y * 4 : 0, 5, dt);
    const lim = this.sideAt();
    this.side = clamp(this.side + this.vs * dt, -lim, lim);
    this.up = clamp(this.up + this.vu * dt, lift[0], lift[1]);
    this.v = damp(this.v, this.speedAt(), 3, dt);
    this.s = Math.min(this.path.length, this.s + this.v * dt);
    this.step(dt, t);
    const cues = this.o.cues || [];
    while (this.cue < cues.length && this.k >= cues[this.cue][0]) cues[this.cue++][1](this);
    const got = this.park.lanterns.touch(this.seat.x, this.seat.y + 0.8, this.seat.z, 1.7);
    if (got) this.park.star(got, this.got++);
    if (this.s >= this.path.length - 1e-3) {
      this.over = true;
      if (this.stars.length) this.park.cheers(this.got, this.stars.length, this.seat);
      this.park.lanterns.clear();
    }
  }

  step(dt, t) {
    this.path.at(this.s, this.p);
    this.path.dir(this.s, this.d, this.o.ease ?? 1.2);
    const l = Math.hypot(this.d.x, this.d.z) || 1;
    this.r.set(-this.d.z / l, 0, this.d.x / l);
    this.p.addScaledVector(this.r, this.side);
    this.p.y += this.up;
    this.yaw = Math.atan2(this.d.x, this.d.z);
    // 굽이와 스틱 쪽으로 몸이 기운다
    this.roll = damp(this.roll, clamp(this.path.bend(this.s, 1.6) * -1.6 + this.vs * 0.055, -0.42, 0.42), 4, dt || 1);
    this.o.place(this, dt, t);
    this.o.seat(this, this.seat);
    put(this.g.player, this.seat, this.yaw, -this.pitch * 0.45, this.roll * 0.6);
    this.g.player.avatar.update(dt, 0, Math.abs(this.d.y) > 0.35 ? 'up' : false);
  }

  camera(dt) {
    return this.o.camera(this, dt);
  }

  goal() {
    return [this.o.text, this.stars.length ? this.got / this.stars.length : this.k, this.t < 4];
  }
}

// 몸이 지나온 자리를 적어 두었다가 뒤로 length만큼 고르게 나눠 준다(산갈치의 긴 몸이 지나온 길에 눕는다)
class Trail {
  constructor(n, length) {
    this.n = n;
    this.length = length;
    this.out = new Float32Array(n * 3);
    this.log = [];
  }

  reset(points) {
    this.log = points;
  }

  push(p) {
    const L = this.log[0];
    if (L && Math.hypot(p.x - L[0], p.y - L[1], p.z - L[2]) < 0.12) return;
    this.log.unshift([p.x, p.y, p.z]);
    if (this.log.length > 260) this.log.length = 260;
  }

  // 머리 p부터 꼬리까지
  fill(p) {
    const gap = this.length / (this.n - 1);
    let prev = [p.x, p.y, p.z];
    let j = 0;
    let left = 0;
    this.out.set(prev, 0);
    for (let i = 1; i < this.n; i++) {
      let need = gap;
      while (j < this.log.length) {
        const q = this.log[j];
        const d = Math.hypot(q[0] - prev[0], q[1] - prev[1], q[2] - prev[2]);
        if (d >= need) {
          const k = need / d;
          prev = [prev[0] + (q[0] - prev[0]) * k, prev[1] + (q[1] - prev[1]) * k, prev[2] + (q[2] - prev[2]) * k];
          left = 0;
          break;
        }
        need -= d;
        prev = q;
        j++;
        left = need;
      }
      // 지나온 길이 모자라면 꼬리를 겹쳐 둔다
      if (left && j >= this.log.length) prev = [prev[0], prev[1] - 0.001, prev[2] + 0.001];
      this.out.set(prev, i * 3);
    }
    return this.out;
  }
}

// ───────────── 문어 걸음 ─────────────
// 다리 여덟이 빈 땅만 골라 짚는다: 몸이 나아가 발이 뒤로 처지면, 이웃 다리가 서 있을 때만 한 걸음 크게 내딛는다
class Walker {
  constructor(park, octopus) {
    this.park = park;
    this.g = park.g;
    this.o = octopus;
    this.nav = new NavGrid(this.g, { late: false });
    this.nav.rebuild();
    this.feet = Array.from({ length: 8 }, (_, i) => ({ a: (i / 8) * Math.PI * 2 + 0.39, p: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), k: 1, tip: new THREE.Vector3(), mid: new THREE.Vector3(), base: new THREE.Vector3() }));
    this.v = new THREE.Vector3();
    this.steps = 0;
    this.set = false;
  }

  // 발을 디딜 수 있는가. 바다는 물속 바닥을, 울타리 밖 눈밭은 그대로 짚는다
  free(x, z) {
    if (landSdf(x, z) > 0.2) return true;
    if (this.g.inUnion(x, z) && !(z < 14.8 ? this.nav.walk[this.nav.idx(x, z)] : this.g.walkable(x, z, 0.4))) return false;
    for (const a of this.park.people()) if ((a.root.position.x - x) ** 2 + (a.root.position.z - z) ** 2 < 0.42) return false;
    return true;
  }

  ground(x, z, out) {
    let best = null;
    for (const r of [0, 0.5, 1, 1.6, 2.3]) {
      for (let i = 0; i < (r ? 10 : 1); i++) {
        const a = (i / 10) * Math.PI * 2;
        const px = x + Math.cos(a) * r;
        const pz = z + Math.sin(a) * r;
        if (this.free(px, pz)) {
          best = [px, pz];
          break;
        }
      }
      if (best) break;
    }
    const [px, pz] = best || [x, z];
    return out.set(px, landSdf(px, pz) > 0.2 ? -0.7 : this.park.ground(px, pz) + 0.05, pz);
  }

  update(dt, x, y, z, yaw, vx, vz) {
    const root = this.o.root;
    root.position.set(x, y, z);
    root.rotation.set(0, yaw, 0);
    root.updateMatrixWorld();
    const F = this.feet;
    const reach = 3.5;
    const rest = (f) => _w.set(x + Math.sin(f.a + yaw) * reach + vx * 0.42, 0, z + Math.cos(f.a + yaw) * reach + vz * 0.42);
    if (!this.set) {
      this.set = true;
      for (const f of F) {
        rest(f);
        this.ground(_w.x, _w.z, f.p);
        f.to.copy(f.p);
      }
    }
    const busy = F.filter((f) => f.k < 1).length;
    let far = null;
    let fd = 1.35;
    F.forEach((f, i) => {
      if (f.k < 1 || F[(i + 1) % 8].k < 1 || F[(i + 7) % 8].k < 1) return;
      rest(f);
      const d = Math.hypot(f.p.x - _w.x, f.p.z - _w.z);
      if (d > fd) {
        fd = d;
        far = f;
      }
    });
    if (far && busy < 4) {
      rest(far);
      far.from.copy(far.p);
      this.ground(_w.x, _w.z, far.to);
      far.k = 0;
    }
    F.forEach((f, i) => {
      if (f.k < 1) {
        f.k = Math.min(1, f.k + dt / 0.36);
        const k = smooth(f.k);
        f.p.lerpVectors(f.from, f.to, k);
        f.p.y += Math.sin(k * Math.PI) * 1.7;
        if (f.k >= 1) this.land(f);
      }
      f.tip.copy(f.p);
      root.worldToLocal(f.tip);
      const out = Math.hypot(f.tip.x, f.tip.z) || 1;
      f.base.set((f.tip.x / out) * 0.95, 0.7, (f.tip.z / out) * 0.95);
      f.mid.set((f.tip.x / out) * (out * 0.62 + 0.5), 1.5 + Math.sin(Math.min(1, f.k) * Math.PI) * 0.8, (f.tip.z / out) * (out * 0.62 + 0.5));
      this.o.arm(i, { base: f.base, mid: f.mid, tip: f.tip });
    });
  }

  // 쿵. 발마다 음이 달라 걸음이 북소리가 된다
  land(f) {
    const g = this.g;
    const i = this.steps++;
    if (f.p.y < 0) g.splash(f.p.x, f.p.z, 0.9);
    else {
      quiet(() => g.particles.emit(f.p, { count: 7, colors: ['#ffffff', '#dfe8f6'], speed: 1.8, up: 1.6, size: 0.09, life: 0.5, floor: DECK_Y }));
      g.ripples.spawn(f.p.x, f.p.z, 1.1, 0.5, DECK_Y + 0.06);
    }
    if (!g.reduceMotion) g.shake = Math.max(g.shake || 0, 0.16);
    quiet(() => g.audio.tone({ freq: [98, 131, 110, 147][i % 4], type: 'sine', dur: 0.2, gain: 0.2 * g.audio.near(f.p.x, f.p.z), slide: -40 }));
  }
}

// ───────────── 놀이기구 ─────────────
// 한 번 도는 일: 타기(0.8초, 하나씩 폴짝) → 돌기 → 내리기. 자리마다 사람 하나. lead면 첫 자리가 플레이어이고 스틱을 받는다
class Show {
  constructor(park, n) {
    this.park = park;
    this.g = park.g;
    this.n = n;
    this.on = false;
    this.riders = [];
    this.at = new THREE.Vector3();
  }

  // 플레이어와 같이 타는 손님 수
  get friends() {
    return this.seats - 1;
  }

  begin(riders, lead) {
    this.on = true;
    this.over = false;
    this.lead = lead;
    this.t = 0;
    this.clock = 0;
    this.phase = 'board';
    this.got = 0;
    this.stars = [];
    this.riders = riders.map((who, i) => ({ who, seat: i, k: 0, wait: i * 0.12, from: who.root.position.clone(), yaw: 0, pitch: 0, roll: 0 }));
    this.setup();
    this.park.lanternsFor(this);
  }

  step(dt, t, iv) {
    this.clock += dt;
    if (this.phase === 'board') {
      let all = true;
      for (const r of this.riders) {
        r.k = clamp((this.clock - r.wait) / 0.65, 0, 1);
        if (r.k < 1) all = false;
      }
      this.rest(dt, t);
      if (all) this.phase = 'run';
    } else if (this.phase === 'run') {
      this.t += dt;
      if (this.run(dt, t, iv)) {
        this.phase = 'leave';
        this.clock = 0;
        for (const r of this.riders) r.from.copy(this.park.home(r.who, this.n));
        this.park.rode(this);
      }
    } else {
      let all = true;
      for (const r of this.riders) {
        r.k = 1 - clamp((this.clock - r.wait) / 0.65, 0, 1);
        if (r.k > 0) all = false;
      }
      this.rest(dt, t);
      if (all) {
        this.on = false;
        this.over = true;
        for (const r of this.riders) this.park.back(r.who, r.from);
      }
    }
    for (const r of this.riders) {
      this.seat(r.seat, this.at, r);
      const k = smooth(r.k);
      if (r.k < 1) {
        const yaw = Math.atan2(this.at.x - r.from.x, this.at.z - r.from.z);
        this.at.lerpVectors(r.from, this.at, k);
        this.at.y += 5.2 * k * (1 - k);
        put(r.who, this.at, r.yaw * k + yaw * (1 - k));
      } else put(r.who, this.at, r.yaw, r.pitch, r.roll);
      const A = r.who.avatar || r.who;
      A.update(dt, 0, this.phase === 'run' && this.arms(r) ? 'up' : false);
    }
    if (this.lead && this.phase === 'run') {
      const p = this.riders[0].who.root.position;
      const got = this.park.lanterns.touch(p.x, p.y + 0.8, p.z, 1.5);
      if (got) {
        this.park.star(got, this.got++);
        this.took(got);
      }
    }
  }

  setup() {}
  took() {}
  arms() {
    return false;
  }

  // 조종(pilot) 조각으로 쓸 때
  drive(dt, t, iv) {
    this.step(dt, t, iv);
  }

  start() {
    this.begin([this.g.player, ...this.park.queue(this.n, this.friends)], true);
  }

  camera(dt) {
    if (this.phase === 'board' && this.clock < 0.5) {
      const p = this.g.player.root.position;
      return { x: p.x, z: p.z, zoom: 1.2 };
    }
    return this.shot(dt);
  }

  goal() {
    return this.phase === 'run' ? [RIDE[this.n - 1].line, this.stars.length ? this.got / this.stars.length : null, this.t < 4] : null;
  }
}

// ── 1 고래 물기둥 ──
const SPOUT = { top: 13.5, gather: 1.8, rise: 5.2, stay: 15, stayNpc: 7, fall: 4, turn: 70 * DEG };
// 오르는 결: 두 번 장난스럽게 꺼졌다 솟는다 [시각, 높이 비율]
const RISE = [[0, 0], [1.5, 0.36], [2.2, 0.27], [3.4, 0.68], [4.0, 0.58], [5.2, 1]];
class SpoutShow extends Show {
  constructor(park) {
    super(park, 1);
    this.seats = 5;
    this.h = 0;
    this.yaw = Math.PI;
    this.eye = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.base = new THREE.Vector3();
    this.drops = 0;
    // 화면 자리: 튜브에서 뒤로·위로·옆으로, 내려다보는 각. 가로 화면은 플레이어를 왼쪽 아래에 두어 가운데가 풍경이다
    this.cams = {
      wide: { back: 6.8, up: 4.2, side: 1.7, tilt: -15 * DEG, fov: 46 },
      tall: { back: 8.2, up: 5.2, side: 0, tilt: -15 * DEG, fov: 62 },
    };
  }

  setup() {
    // 처음 눈길은 우리 캠프 쪽
    const W = PARK.whale;
    this.yaw = Math.atan2(2 - W[0], -2 - W[1]);
    this.turn = 0;
    this.bob = this.vb = 0;
    this.gaze = MEMORY.map((m) => ({ ...m, k: 0, seen: false }));
    this.stars = this.lead ? this.gaze : [];
    this.said = null;
    if (this.lead) this.park.beams(this.gaze);
  }

  heightAt(T) {
    const { gather, rise, fall } = SPOUT;
    const stay = this.lead ? SPOUT.stay : SPOUT.stayNpc;
    const H = SPOUT.top - this.base.y;
    if (T < gather) return 0.12 + 0.12 * Math.sin(T * 16) * (T / gather);
    T -= gather;
    if (T < rise) {
      let i = 1;
      while (RISE[i][0] < T) i++;
      const [t0, a] = RISE[i - 1];
      const [t1, b] = RISE[i];
      return H * lerp(a, b, smooth((T - t0) / (t1 - t0)));
    }
    T -= rise;
    if (T < stay) return H;
    T -= stay;
    // 떨어지다 물 위 1.5에서 한 번 받쳐 준다
    if (T < fall * 0.62) return lerp(H, 1.5, ease.inOutCubic(T / (fall * 0.62)));
    return lerp(1.5, 0, smooth((T - fall * 0.62) / (fall * 0.38)));
  }

  rest(dt, t) {
    this.place(dt, t, 0);
  }

  run(dt, t, iv) {
    const total = SPOUT.gather + SPOUT.rise + (this.lead ? SPOUT.stay : SPOUT.stayNpc) + SPOUT.fall;
    const top = this.t > SPOUT.gather + SPOUT.rise * 0.7 && this.t < total - SPOUT.fall;
    const g = this.g;
    // 좌우 = 둘러보기, 위아래 = 물기둥 튕기기. 놓고 있으면 아주 천천히 흐른다
    const want = iv && this.t > 0.6 ? -iv.x * SPOUT.turn : 0;
    this.turn = damp(this.turn, want || (top ? 3.5 * DEG : 0), 4, dt);
    this.yaw = wrap(this.yaw + this.turn * dt);
    this.vb += ((top && iv ? iv.y * 1.1 : 0) - this.bob) * 26 * dt - this.vb * 4.5 * dt;
    this.bob += this.vb * dt;
    const was = this.h;
    const h = this.heightAt(this.t) + (top ? this.bob + Math.sin(t * 1.7) * 0.12 : 0);
    this.place(dt, t, h);
    if (was <= 0.6 && h > 0.6) {
      g.splash(this.base.x, this.base.z, 1.5);
      quiet(() => g.audio.noise({ dur: 2.6, gain: 0.16, freq: 500, to: 2400, q: 0.6, attack: 0.4 }));
    }
    if (h > 1) this.spray(dt);
    if (this.lead) this.gazing(dt, top);
    if (this.t < total) return false;
    g.splash(this.base.x, this.base.z, 1.8);
    if (this.lead) this.park.beams(null);
    return true;
  }

  place(dt, t, h) {
    const P = this.park;
    const W = P.giants.whale;
    W.root.updateMatrixWorld();
    this.base.copy(W.spots.blow).applyMatrix4(W.root.matrixWorld);
    this.h = h;
    P.column.mesh.position.copy(this.base);
    P.column.set(h);
    P.tube.position.set(this.base.x, this.base.y + h + 0.3, this.base.z);
    P.tube.rotation.set(Math.sin(t * 2.1) * 0.03 * Math.min(1, h), this.yaw, Math.cos(t * 1.7) * 0.03 * Math.min(1, h));
  }

  seat(i, out, r) {
    // 플레이어가 맨 앞에서 등을 보이고 친구들은 양옆으로 벌려 앉는다. 뒤는 비워 둔다(화면이 그 너머를 본다)
    const a = this.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 50 * DEG;
    const T = this.park.tube.position;
    out.set(T.x + Math.sin(a) * SEAT_R, T.y - 0.12, T.z + Math.cos(a) * SEAT_R);
    r.yaw = a;
  }

  arms(r) {
    const T = this.t - SPOUT.gather;
    return (T > 0 && T < SPOUT.rise) || r.seat % 3 === 1;
  }

  spray(dt) {
    this.drops += dt * 34;
    const g = this.g;
    if (!nearView(this.base.x, this.base.y + this.h, this.base.z, 4)) this.drops = 0;
    quiet(() => {
      for (; this.drops >= 1; this.drops--) {
        const a = Math.random() * Math.PI * 2;
        _v.set(this.base.x + Math.cos(a) * 1.7, this.base.y + this.h - 0.1, this.base.z + Math.sin(a) * 1.7);
        g.particles.emit(_v, { count: 1, colors: ['#ffffff', '#c9f4ff', '#8fe2f4'], speed: 1.3, up: 2.6, size: 0.12, life: 1.1, gravity: -10, floor: 0 });
      }
    });
  }

  // 네 자리 가운데 하나에 눈길이 0.5초 머물면 떠올린다
  gazing(dt, top) {
    const g = this.g;
    if (this.said) {
      this.said.left -= dt;
      _v.set(this.said.x, this.said.y + 3.2, this.said.z);
      g.ui.bubble('sail-memory', _v, this.said.text);
      if (this.said.left <= 0) this.said = null;
    }
    if (!top) return;
    for (const m of this.gaze) {
      if (m.seen) continue;
      const a = Math.abs(wrap(Math.atan2(m.x - this.eye.x, m.z - this.eye.z) - this.yaw));
      m.k = clamp(m.k + (a < 8 * DEG ? dt : -dt), 0, 0.5);
      if (m.k < 0.5) continue;
      m.seen = true;
      this.said = { ...m, left: 2.8 };
      this.park.lightBeam(this.gaze.indexOf(m));
      this.park.star(m, this.got++);
    }
  }

  // 봇은 못 본 자리로 고개를 돌린다
  pick() {
    const m = this.gaze && this.gaze.find((q) => !q.seen);
    if (!m) return null;
    return { x: clamp(-wrap(Math.atan2(m.x - this.eye.x, m.z - this.eye.z) - this.yaw) * 3, -1, 1), y: 0 };
  }

  shot() {
    const T = this.park.tube.position;
    const C = this.cams[portrait(this.g) ? 'tall' : 'wide'];
    const dx = Math.sin(this.yaw);
    const dz = Math.cos(this.yaw);
    // 타고 오르는 동안 화면이 물기둥 뒤로 물러나 있다가 꼭대기에서 제자리에 앉는다
    const near = smooth((this.t - SPOUT.gather) / SPOUT.rise);
    const b = C.back + (1 - near) * 2.4;
    this.eye.set(T.x - dx * b - dz * C.side, T.y + C.up + (1 - near) * 1.2, T.z - dz * b + dx * C.side);
    this.look.set(this.eye.x + dx * 20, this.eye.y + Math.tan(C.tilt) * 20, this.eye.z + dz * 20);
    const still = this.g.reduceMotion && this.h < SPOUT.top - this.base.y - 1.5;
    // 동작 줄이기: 오르내리는 화면 대신 내려다보는 자리에서 지켜보고, 꼭대기에서만 둘러본다
    if (still) return { x: this.base.x + 2, z: this.base.z, y: 3, zoom: 1.5 };
    return { x: this.base.x, y: this.base.y, z: this.base.z, zoom: 1.5, eye: this.eye, look: this.look, fov: C.fov };
  }

  goal() {
    return this.phase === 'run' ? [RIDE[0].line, this.got / 4, this.t > SPOUT.gather + SPOUT.rise && this.got < 2] : null;
  }
}

// ── 2 문어 회전그네 ──
const SWING = { time: 15, timeNpc: 11, spin: 1.55, r: 3.7, wide: 1.1, stars: 10 };
class SwingShow extends Show {
  constructor(park) {
    super(park, 2);
    this.seats = 6;
    this.a = 0;
    this.w = 0;
    this.y = 1;
    this.vy = 0;
    this.kick = 0;
    this.eye = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.tips = Array.from({ length: 8 }, () => ({ base: new THREE.Vector3(), mid: new THREE.Vector3(), tip: new THREE.Vector3() }));
  }

  setup() {
    this.y = 1;
    this.vy = 0;
    if (!this.lead) return;
    const [cx, cz] = PARK.swing;
    // 별 등은 바깥 고리에 높이를 달리해 떠 있다
    this.stars = Array.from({ length: SWING.stars }, (_, i) => {
      const a = (i / SWING.stars) * Math.PI * 2 + 0.3;
      const r = SWING.r + SWING.wide + 0.15;
      return { x: cx + Math.sin(a) * r, y: DECK_Y + 2.3 + 1.6 * Math.sin(i * 2.4), z: cz + Math.cos(a) * r, a };
    });
  }

  rest(dt, t) {
    this.w = damp(this.w, 0, 3, dt);
    this.y = damp(this.y, 0.9, 3, dt);
    this.pose(dt, t, 0);
  }

  run(dt, t, iv) {
    const T = this.lead ? SWING.time : SWING.timeNpc;
    const k = Math.min(1, this.t / 2.5, (T - this.t) / 2.2);
    this.w = damp(this.w, SWING.spin * smooth(k) + this.kick, 2, dt);
    this.kick = Math.max(0, this.kick - dt * 0.5);
    this.a = wrap(this.a + this.w * dt);
    if (iv) {
      this.vy = damp(this.vy, iv.y * 4.6, 5, dt);
      this.y = clamp(this.y + this.vy * dt, 0.9, 5.2);
    } else this.y = damp(this.y, 2.4 + Math.sin(t * 1.9) * 1.1, 3, dt);
    if (this.t > T - 1.6) this.y = damp(this.y, 0.9, 4, dt);
    this.pose(dt, t, smooth(k));
    return this.t >= T;
  }

  took() {
    this.kick = Math.min(0.9, this.kick + 0.35);
  }

  pose(dt, t, k) {
    const O = this.park.giants.octopus;
    const [cx, cz] = PARK.swing;
    // 얼굴이 늘 플레이어의 팔을 본다: 몸은 돌고 팔은 몸을 기준으로 놓는다
    O.root.position.set(cx, DECK_Y + 0.34, cz);
    O.root.rotation.set(0, this.a, 0);
    const sway = Math.abs(this.w) / SWING.spin;
    for (let i = 0; i < 8; i++) {
      const A = this.tips[i];
      const a = (i / 8) * Math.PI * 2;
      const c = Math.sin(a);
      const q = Math.cos(a);
      const y = i === 0 ? this.y : lerp(0.9, 2.5 + Math.sin(t * 2.1 + i * 1.7) * 1.35, k);
      const r = SWING.r + SWING.wide * sway;
      A.base.set(c * 1.0, 0.8, q * 1.0);
      A.mid.set(c * 2.3, Math.max(1.9, y + 1.5), q * 2.3);
      A.tip.set(c * r, y, q * r);
      O.arm(i, A);
    }
    O.setHead({ y: 1.7 + Math.abs(Math.sin(t * 2.6)) * 0.16 * k, squash: Math.sin(t * 5.2) * 0.25 * k, tilt: Math.sin(t * 2.6) * 0.09 * k });
    O.eyes.mood(k > 0.4 ? 'happy' : 'open');
    O.root.updateMatrixWorld();
  }

  seat(i, out, r) {
    const O = this.park.giants.octopus;
    const n = i * (i > 3 ? -1 : 1) + (i > 3 ? 3 : 0); // 0, 1, 2, 3, -1, -2 → 플레이어 곁부터 채운다
    out.copy(this.tips[(n + 8) % 8].tip).applyMatrix4(O.root.matrixWorld);
    out.y -= 0.36;
    r.yaw = this.a + (((n + 8) % 8) / 8) * Math.PI * 2 + Math.PI / 2;
    r.roll = -0.18 * (this.w / SWING.spin);
  }

  arms(r) {
    return this.w > 1.1 && (r.seat !== 0 || this.vy > 1.5);
  }

  pick() {
    const next = this.stars.filter((l) => !l.got).sort((p, q) => ((p.a - this.a + 12.57) % 6.283) - ((q.a - this.a + 12.57) % 6.283))[0];
    return next ? { x: 0, y: clamp(next.y - DECK_Y - 0.6 - this.y, -1, 1) } : null;
  }

  // 팔에 붙은 화면: 컵 너머로 문어 얼굴이 보이고 그 뒤로 공원이 돈다
  shot() {
    const [cx, cz] = PARK.swing;
    const up = portrait(this.g);
    const view = { x: cx, z: cz, y: 1.6, zoom: 1.05 };
    if (this.g.reduceMotion) return view;
    // 등 기둥과 글자판 머리 위로 도는 높이: 아래로 돌면 기둥이 얼굴 앞을 가로지른다
    const r = 9.3;
    const a = this.a - 0.2;
    const y = this.y - 2;
    this.eye.set(cx + Math.sin(a) * r, DECK_Y + 6.5 + y * 0.25, cz + Math.cos(a) * r);
    this.look.set(cx - Math.sin(a) * 2.4, DECK_Y + 1.7 + y * 0.42, cz - Math.cos(a) * 2.4);
    return { ...view, eye: this.eye, look: this.look, fov: up ? 66 : 52, roll: -0.05 * (this.w / SWING.spin) };
  }
}

// ── 3 산갈치 하늘열차 ──
const TRAIN = { start: 2.3, time: 17, slow: 0.72, fast: 1.45, len: 165, lean: 1.15, stars: 12 };
// 레일 위 자리마다 눈이 설 수 있는 가장 높은 높이. 위층 레일의 받침관 아래 한 뼘을 비우고, 앞뒤 네 걸음까지 미리 낮춘다
function headroom({ p, n, ds }) {
  const free = new Float32Array(n).fill(9);
  const reach = Math.ceil(4 / ds);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const up = p[j * 3 + 1] - p[i * 3 + 1];
      if (up < 1.5 || up > 6 || Math.hypot(p[j * 3] - p[i * 3], p[j * 3 + 2] - p[i * 3 + 2]) > 2.2) continue;
      for (let k = -reach; k <= reach; k++) {
        const q = (i + k + n) % n;
        free[q] = Math.min(free[q], Math.max(1.9, up - 1.1));
      }
    }
  }
  return free;
}

class TrainShow extends Show {
  constructor(park) {
    super(park, 3);
    this.seats = 4;
    this.s = TRAIN.start;
    this.v = 0;
    this.f = makeFrame();
    this.f2 = makeFrame();
    this.eye = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.cars = Array.from({ length: CAR.n }, () => ({ m: new THREE.Matrix4(), p: new THREE.Vector3() }));
    this.lean = this.vl = this.boost = 0;
  }

  // 마지막 칸은 비운다: 화면이 그 위에 앉는다
  get friends() {
    return 2;
  }

  setup() {
    this.s = TRAIN.start;
    this.v = 0;
    this.boost = 0;
    const T = this.park.rail;
    this.laps = this.lead ? Math.max(1, Math.round(TRAIN.len / T.path.length)) : 1;
    // 짧은 궤도든 긴 궤도든 스무 초 안팎에 돌아온다
    this.pace = clamp((this.laps * T.path.length) / TRAIN.time, 7, 11);
    let y = 0;
    for (let i = 0; i < T.path.n; i++) y += T.path.p[i * 3 + 1] / T.path.n;
    this.mean = y;
    if (!this.lead) return;
    this.roof = headroom(T.path);
    // 별 등은 레일 왼쪽·오른쪽에 세 개씩 줄지어 뜬다
    this.stars = Array.from({ length: TRAIN.stars }, (_, i) => {
      const s = 9 + ((T.path.length - 16) * i) / (TRAIN.stars - 1);
      const f = frameAt(T, s, this.f2);
      const side = Math.floor(i / 2) % 2 ? 1 : -1;
      return { x: f.p.x + f.r.x * side * 1.35 + f.u.x * 1.5, y: f.p.y + f.r.y * side * 1.35 + f.u.y * 1.5, z: f.p.z + f.r.z * side * 1.35 + f.u.z * 1.5, s, side };
    });
  }

  rest(dt) {
    this.lean = damp(this.lean, 0, 5, dt);
    this.place();
  }

  run(dt, t, iv) {
    const T = this.park.rail;
    const end = this.laps * T.path.length + TRAIN.start;
    const y = frameAt(T, this.s, this.f2).p.y;
    this.boost = Math.max(0, this.boost - dt * 0.7);
    // 내리막에서 빨라지고 오르막에서 느려진다. 마지막에는 역에 살포시 선다
    let want = clamp(this.pace + (this.mean - y) * 2.1, this.pace * TRAIN.slow, this.pace * TRAIN.fast) + this.boost;
    want = Math.min(want, 2 + this.t * 5, Math.sqrt(Math.max(0, end - this.s) * 8) + 0.35);
    this.v = damp(this.v, want, 2.6, dt);
    this.s = Math.min(end, this.s + this.v * dt);
    this.vl = damp(this.vl, (iv ? iv.x : Math.sin(t * 2) * 0.4) * TRAIN.lean, 7, dt);
    this.lean = this.vl;
    this.place();
    this.click(dt);
    return this.s >= end - 0.02;
  }

  took() {
    this.boost = Math.min(4, this.boost + 1.3);
  }

  // 레일 이음매를 넘는 소리: 빠를수록 잦다
  click(dt) {
    this.tick = (this.tick || 0) + this.v * dt;
    if (this.tick < 1.5) return;
    this.tick = 0;
    const p = this.f.p;
    quiet(() => this.g.audio.noise({ dur: 0.05, gain: 0.05 * this.g.audio.near(p.x, p.z), freq: 1500 + this.v * 120, q: 3 }));
  }

  place() {
    const T = this.park.rail;
    if (!T) return;
    this.cars.forEach((c, i) => {
      const f = frameAt(T, this.s - i * CAR.gap, i ? this.f2 : this.f);
      c.p.set(f.p.x, f.p.y, f.p.z);
      // 판의 x는 앞의 왼쪽이다(앞 +z, 위 +y인 오른손 틀)
      c.m.set(-f.r.x, f.u.x, f.d.x, f.p.x, -f.r.y, f.u.y, f.d.y, f.p.y, -f.r.z, f.u.z, f.d.z, f.p.z, 0, 0, 0, 1);
      if (i) this.park.train.body.setMatrixAt(i - 1, c.m);
    });
    const H = this.park.train.head;
    H.matrixAutoUpdate = false;
    H.matrix.copy(this.cars[0].m);
    H.matrixWorldNeedsUpdate = true;
    this.park.train.body.instanceMatrix.needsUpdate = true;
  }

  seat(i, out, r) {
    const c = this.cars[i];
    const lean = i ? this.lean * 0.6 : this.lean;
    out.set(-lean * 0.34, CAR.seatY, -0.12).applyMatrix4(c.m);
    _e.setFromRotationMatrix(c.m, 'YXZ');
    r.yaw = _e.y;
    r.pitch = _e.x;
    r.roll = _e.z + lean * 0.42;
  }

  arms() {
    return this.f.d.y < -0.12;
  }

  pick() {
    const L = this.park.rail.path.length;
    const s = this.s % L;
    const next = this.stars.find((l) => !l.got && l.s > s);
    return next && next.s - s < 5 ? { x: next.side, y: 0 } : null;
  }

  shot(dt) {
    const f = this.f;
    const up = portrait(this.g);
    if (this.g.reduceMotion) {
      // 동작 줄이기: 눈밭 가의 세 자리에 멈춰 서서 열차를 눈으로 좇는다
      const L = this.park.rail.path.length;
      const V = [[-8, 9, 58], [28, 8, 50], [9, 11, 60]][Math.floor(((this.s % L) / L) * 3) % 3];
      this.eye.set(...V);
      this.look.set(f.p.x, f.p.y, f.p.z);
      return { x: f.p.x, z: f.p.z, zoom: 1.3, eye: this.eye, look: this.look, fov: up ? 60 : 44 };
    }
    // 눈은 뒤따르는 빈 칸 위를 같은 레일로 따라온다. 오른쪽 어깨 너머로 보아 앞 칸의 플레이어가 친구 등에 가리지 않는다
    const T = this.park.rail;
    const at = this.s - (up ? 6.4 : 5.7);
    const c = frameAt(T, at, this.f2);
    const side = up ? 0.7 : 1.1;
    const n = this.roof.length;
    // 위로 다른 레일이 지나는 자리에서는 고개를 숙인다
    this.duck = damp(this.duck ?? 4, Math.min(up ? 4 : 3.7, this.roof[((Math.round(at / T.path.ds) % n) + n) % n]), 6, dt);
    _v.set(c.p.x - c.d.z * side, c.p.y + this.duck, c.p.z + c.d.x * side);
    // 앞길과 맨 앞 칸 사이를 본다: 굽이에서도 플레이어가 화면을 벗어나지 않는다
    const b = frameAt(T, this.s + 6, this.f2);
    _w.set(lerp(f.p.x, b.p.x, 0.5), lerp(f.p.y, b.p.y, 0.5) + 0.9, lerp(f.p.z, b.p.z, 0.5));
    const k = this.t < 0.1 ? 1 : 1 - Math.exp(-dt * 7);
    this.eye.lerp(_v, k);
    this.look.lerp(_w, k);
    this.bank = damp(this.bank || 0, clamp(-f.bank * 0.42, -12 * DEG, 12 * DEG), 4, dt);
    return { x: f.p.x, z: f.p.z, zoom: 1.2, eye: this.eye, look: this.look, fov: (up ? 64 : 52) + clamp(this.v - 9, 0, 5) * 1.6, roll: this.bank };
  }
}

// ───────────── 짓는 놀이 ─────────────
// 그네 태엽 감기: 스틱을 빙글빙글 세 바퀴. 가만히 있어도 6초면 다 감긴다
class WindUp {
  constructor(park) {
    this.park = park;
    this.g = park.g;
  }

  start() {
    this.t = this.sum = this.k = 0;
    this.last = null;
    this.beat = 0;
    this.tips = this.park.shows[1].tips;
  }

  pick() {
    return { x: Math.sin(this.t * 6), y: Math.cos(this.t * 6) };
  }

  drive(dt, t, iv) {
    const g = this.g;
    this.t += dt;
    const mag = Math.hypot(iv.x, iv.y);
    const a = Math.atan2(iv.x, iv.y);
    if (mag > 0.4 && this.last !== null) this.sum += Math.min(0.6, Math.abs(wrap(a - this.last)));
    this.last = mag > 0.4 ? a : null;
    this.k = clamp(this.sum / (Math.PI * 6) + this.t / 6, 0, 1);
    const k = this.k;
    // 팔이 몸에 감기며 머리가 눌린다
    const O = this.park.giants.octopus;
    const [cx, cz] = PARK.swing;
    O.root.position.set(cx, DECK_Y + 0.34, cz);
    O.root.rotation.set(0, Math.sin(t * 9) * 0.03 * k, 0);
    for (let i = 0; i < 8; i++) {
      const A = this.tips[i];
      const p = (i / 8) * Math.PI * 2;
      const q = p - k * 2.6;
      const r = lerp(SWING.r, 1.9, k);
      A.base.set(Math.sin(p), 0.8, Math.cos(p));
      A.mid.set(Math.sin(p - k * 1.3) * 2.4, 1.6 + k * 0.5, Math.cos(p - k * 1.3) * 2.4);
      A.tip.set(Math.sin(q) * r, 0.7 + k * 1.0, Math.cos(q) * r);
      O.arm(i, A);
    }
    O.setHead({ y: 1.7 - k * 0.35, squash: k * 1.1 + Math.sin(t * 22) * 0.06 * k, tilt: 0 });
    O.eyes.mood(k > 0.5 ? 'dizzy' : 'open');
    if (Math.floor(k * 12) > this.beat) {
      this.beat = Math.floor(k * 12);
      quiet(() => g.audio.tone({ freq: 220 * 2 ** (SCALE[Math.min(12, this.beat)] / 12), type: 'square', dur: 0.07, gain: 0.05, lp: 1500 }));
    }
    const P = g.player;
    P.root.rotation.set(0, Math.atan2(cx - P.root.position.x, cz - P.root.position.z), 0, 'YXZ');
    P.avatar.update(dt, 0, k > 0.7 ? 'up' : false);
    if (k < 1) return;
    this.over = true;
    this.park.shows[1].kick = 2.2;
    g.audio.whoosh(cx, cz);
    this.park.burst(_v.set(cx, 4, cz), 40);
    if (!g.reduceMotion) g.shake = 0.5;
  }

  camera() {
    const [cx, cz] = PARK.swing;
    return { x: cx - 0.8, z: cz + 1, zoom: 1.0 };
  }

  goal() {
    return ['스틱을 빙글빙글 돌려요', this.k, true];
  }
}

// 눈밭에 그리기: 은비가 미끄러지고 스틱이 방향을 정한다. 지나간 홈이 그대로 궤도가 된다
const HOOPS = [[14, 40.4, 0.35], [22.5, 45, -0.2], [11.5, 48.4, 1.4], [-3.4, 47.6, 1.9], [-5.6, 40.6, 0.1]];
class Draw {
  constructor(park) {
    this.park = park;
    this.g = park.g;
    this.p = new THREE.Vector3();
  }

  start() {
    const P = this.park;
    this.d = new Drawer();
    this.sound = 0;
    P.groove.clear();
    this.hoops = HOOPS.map(([x, z, ry], i) => ({ x, z, ry, i, got: 0, halo: P.bulbs.add({ x, y: DECK_Y + 2.86, z, r: 0.22, c: '#ffd76a', mode: BULB.halo }) }));
    P.hoops.visible = true;
    this.hoopT = 0;
  }

  // 봇은 아직 못 지난 고리로 간다
  pick() {
    const h = this.hoops.find((q) => !q.got);
    if (!h) return null;
    const dx = h.x - this.d.x;
    const dz = h.z - this.d.z;
    const l = Math.hypot(dx, dz) || 1;
    return { x: (dx * this.g.camRight.x + dz * this.g.camRight.z) / l, y: (dx * this.g.camForward.x + dz * this.g.camForward.z) / l };
  }

  drive(dt, t, iv) {
    const { park, g, d } = this;
    worldStick(g, iv, _v);
    const px = d.x;
    const pz = d.z;
    d.step(dt, _v.x, _v.z);
    park.groove.push(d.x, d.z);
    const y = park.ground(d.x, d.z);
    this.p.set(d.x, y + 0.45 + Math.abs(Math.sin(t * 7)) * 0.05, d.z);
    park.ribbonAt(this.p, dt, t);
    // 옆으로 갈라지는 눈보라
    const vx = (d.x - px) / Math.max(dt, 1e-3);
    const vz = (d.z - pz) / Math.max(dt, 1e-3);
    quiet(() => {
      for (const s of [-1, 1]) {
        _v.set(d.x + Math.cos(d.h) * s * 0.6, y + 0.15, d.z - Math.sin(d.h) * s * 0.6);
        _w.set(Math.cos(d.h) * s * 0.55 + vx * 0.05, 0, -Math.sin(d.h) * s * 0.55 + vz * 0.05);
        g.particles.emit(_v, { count: 1, colors: ['#ffffff', '#e8f1fc', '#cfe0f5'], speed: 2.2, up: 2.4, spread: 0.3, size: 0.17, life: 0.6, gravity: -8, floor: y, dir: _w });
      }
    });
    this.sound -= dt;
    if (this.sound <= 0) {
      this.sound = 0.22;
      quiet(() => g.audio.noise({ dur: 0.3, gain: 0.05, freq: 2600, q: 0.7, type: 'highpass', attack: 0.08 }));
    }
    for (const h of this.hoops) {
      if (h.got || Math.hypot(h.x - d.x, h.z - d.z) > 1.7) continue;
      h.got = 1e-6;
      d.hill();
      park.star({ x: h.x, y: DECK_Y + 1.6, z: h.z }, this.hoops.filter((q) => q.got).length * 2 - 2);
      g.ui.floatText(_v.set(h.x, DECK_Y + 3, h.z), '언덕!', 'up', true);
    }
    this.place(dt, t);
    park.seatOnRibbon(0.14, g.player, dt, 0);
    if (!d.done) return;
    this.over = true;
    for (const h of this.hoops) park.bulbs.drop(h.halo);
    park.hoops.visible = false;
    park.setTrack(packLine(d.pts, d.hills), true);
  }

  // 지난 고리는 떠오르며 사라진다
  place(dt, t) {
    this.hoopT += dt;
    this.hoops.forEach((h) => {
      if (h.got) h.got += dt;
      const k = Math.min(1, h.got / 0.5);
      const s = Math.max(0.001, Math.min(1, ease.outBack(Math.min(1, this.hoopT * 2.4 - h.i * 0.25 > 0 ? this.hoopT * 2.4 - h.i * 0.25 : 0))) * (1 - k));
      const y = this.park.ground(h.x, h.z) + k * 1.6;
      this.park.hoops.setMatrixAt(h.i, _m.compose(_v.set(h.x, y, h.z), _q.setFromEuler(_e.set(0, h.ry, Math.sin(t * 2 + h.i) * 0.04, 'YXZ')), _w.setScalar(s)));
      this.park.bulbs.move(h.halo, h.x, y + 2.86, h.z, 0.24 * s);
    });
    this.park.hoops.instanceMatrix.needsUpdate = true;
  }

  camera() {
    const { x, z, h } = this.d;
    return { x: x + Math.sin(h) * 2.2, z: z + Math.cos(h) * 2.2, zoom: 1.22, rate: 3.5 };
  }

  goal() {
    return ['눈 위에 길을 그려요', this.d.left / TRACK.time, true];
  }
}

// 그린 홈을 따라 궤도가 착착 솟고 열차가 놓인다
class Reveal {
  constructor(park) {
    this.park = park;
    this.g = park.g;
    this.f = makeFrame();
  }

  start() {
    this.t = 0;
    this.lamp = 0;
    this.note = 0;
    this.dur = clamp(this.park.rail.path.length / 40, 2, 3.4);
    // 승강장으로 내려선다
    this.from = this.g.player.root.position.clone();
  }

  drive(dt, t) {
    const { park, g } = this;
    this.t += dt;
    const k = Math.min(1, this.t / this.dur);
    const T = park.rail;
    park.track3.reveal(k);
    frameAt(T, k * T.path.length, this.f);
    const lamps = park.trackLamps;
    while (this.lamp < lamps.length && lamps[this.lamp].s <= k * T.path.length) park.bulbs.setOn(lamps[this.lamp++].i, 1);
    if (Math.floor(k * 24) > this.note) {
      this.note = Math.floor(k * 24);
      const p = this.f.p;
      quiet(() => {
        g.audio.tone({ freq: 392 * 2 ** (SCALE[Math.floor(this.note / 2)] / 12), type: 'triangle', dur: 0.09, gain: 0.07 });
        g.particles.emit(_v.set(p.x, p.y, p.z), { count: 3, colors: ['#ffffff', '#ffe27a', '#bfe9ff'], speed: 1.6, up: 2, size: 0.1, life: 0.6 });
      });
    }
    park.groove.fade(1 - smooth((this.t - this.dur * 0.6) / 1.2));
    const j = Math.min(1, this.t / 0.7);
    const [ex, ez] = RIDE[2].exit;
    _v.set(ex, DECK_Y, ez);
    _v.lerpVectors(this.from, _v, j);
    _v.y += 6 * j * (1 - j);
    put(g.player, _v, 0);
    g.player.avatar.update(dt, 0, j < 1 ? 'up' : false);
    park.ribbonIdle(dt, t);
    if (this.t < this.dur + 0.5) return;
    this.over = true;
    park.popTrain();
  }

  camera() {
    const p = this.f.p;
    const k = smooth((this.t - this.dur) / 0.5);
    return { x: lerp(lerp(p.x, 8.5, 0.5), STATION.x, k), z: lerp(lerp(p.z, 43, 0.5), STATION.z, k), zoom: lerp(1.7, 1.3, k), rate: 3 };
  }

  goal() {
    return ['궤도가 솟아올라요', this.t / this.dur];
  }
}

// ───────────── 공원 ─────────────
// opts: { ground(x, z) → 땅 높이, onBuilt(n), onRide(n, { got, total }) }
export class Park {
  constructor(game, { ground = () => DECK_Y, onBuilt = null, onRide = null, onTicket = null } = {}) {
    this.g = game;
    this.ground = ground;
    this.onBuilt = onBuilt;
    this.onRide = onRide;
    this.onTicket = onTicket;
    this.friends = 0;
    this.lettersOn = 0;
    this.line = null;
    this.rail = null;
    this.track3 = null;
    this.trackLamps = [];
    this.giants = {};
    this.shows = [];
    this.crowd = [];
    this.waits = [12, 18, 24];
    this.stand = [0, 0, 0];
    this.armed = [true, true, true];
    this.kits = [];
    this.world = null;
    // 지금 사람을 태워 나르는 친구의 번호(0 없음). 그동안 그 친구의 몸은 조종 쪽이 움직이고, 놀이기구는 쉰다
    this.mover = 0;
    this.shadowTick = 0;
    game.drawHooks.push(() => this.beforeDraw());
  }

  // ── 짓기 ──
  // 처음 부를 때 한 번만 만든다: 공원이 없는 판은 아무것도 짓지 않는다
  prepare() {
    if (this.world) return;
    const g = this.g;
    aside(() => {
      const w = (this.world = new THREE.Group());
      g.scene.add(w);
      this.bulbs = new Bulbs(w);
      this.lanterns = new Lanterns(w, this.bulbs);
      this.ridePads = new RidePads(w);
      this.trays = PARK.booths.map(([x, z], i) => {
        const a = [-0.35, 0.1, 0.15][i];
        return [x + Math.sin(a) * TRAY[2], DECK_Y + TRAY[1], z + Math.cos(a) * TRAY[2]];
      });
      this.coins = new Coins(w, this.trays);
      this.signs = PARK.letters.map(() => null);
      this.makeBeams(w);
    });
    this.setLetters(this.lettersOn);
  }

  // n번째 친구까지의 구역을 연다. animate면 새 구역이 하나씩 튀어나온다
  open(n, animate = false) {
    if (n <= 0) return;
    this.prepare();
    const g = this.g;
    for (let i = this.friends + 1; i <= Math.min(3, n); i++) {
      if (i === 1) {
        aside(() => g.camp.addArea('park', { ...PARK.rect, plaza: PARK.plaza }, animate, null, 'park'));
        for (const R of [PARK.rect, PARK.jetty]) g.walkRects.push([R.x0, R.x1, R.z0, R.z1]);
      }
      const kit = aside(() => KITS[i - 1]());
      this.kits.push(kit);
      this.wire(kit, animate ? 0.9 : 0);
      if (animate) aside(() => this.rise(kit));
      this.friends = i;
      this.giant(i);
      aside(() => this.furnish(i));
      this.gather(i, animate);
      if (this.onBuilt) this.onBuilt(i, animate);
    }
    if (!animate) aside(() => this.bake());
  }

  // 조각 모음의 전구·등불·막는 자리를 세운다
  wire(kit, delay) {
    const g = this.g;
    const ids = kit.bulbs.map((b) => this.bulbs.add({ ...b, y: b.y + DECK_Y, on: delay ? 0 : b.on }));
    if (delay) {
      ids.forEach((id, i) => g.after(delay + (i / ids.length) * 1.4, () => this.bulbs.setOn(id, kit.bulbs[i].on ?? 1)));
    }
    for (const l of kit.lamps) g.mood.addLamp({ ...l, y: l.y + DECK_Y });
    for (const b of kit.blocks) g.obstacles.push(b);
  }

  // 자리(place)마다 한 덩어리씩 튀어나온 뒤 한 메시로 굳는다
  rise(kit) {
    const parts = kit.parts();
    let left = parts.length;
    parts.forEach((p, i) => {
      const m = kitMesh(p);
      m.position.set(p.origin[0], DECK_Y, p.origin[1]);
      m.scale.setScalar(0.01);
      this.world.add(m);
      this.g.tweens.animate(0.55, (k) => m.scale.setScalar(Math.max(0.01, k)), {
        delay: i * 0.075,
        ease: ease.outBack,
        onDone: () => {
          m.userData.done = true;
          if (--left) return;
          aside(() => this.bake());
          for (const q of kit.risen) {
            q.removeFromParent();
            q.geometry.dispose();
            q.material.dispose();
          }
        },
      });
      (kit.risen || (kit.risen = [])).push(m);
    });
  }

  // 지금까지 선 것을 메시 하나로(그리기 한 번)
  bake() {
    const all = new Kit();
    for (const k of this.kits) all.geos.push(...k.geos.map((g) => g.clone()));
    if (!all.geos.length) return;
    const m = kitMesh(all);
    m.position.y = DECK_Y;
    if (this.solid) {
      this.solid.removeFromParent();
      this.solid.geometry.dispose();
      this.solid.material.dispose();
    }
    this.solid = m;
    this.world.add(m);
  }

  // 구역마다 놀이기구의 몸
  furnish(i) {
    if (i === 1) {
      this.column = makeColumn();
      this.tube = makeTube();
      this.farLand = makeFarLand();
      this.world.add(this.column.mesh, this.tube, this.farLand);
      this.shows[0] = new SpoutShow(this);
      this.shows[0].rest(0, 0);
    } else if (i === 2) {
      this.giants.octopus.setSeats(this.mover !== 2);
      this.shows[1] = new SwingShow(this);
    } else {
      this.groove = new Groove(this.world, this.ground);
      this.hoops = makeHoops(this.world);
      this.train = makeTrain(this.world);
      this.train.head.visible = this.train.body.visible = false;
      this.shows[2] = new TrainShow(this);
      if (this.line) this.setTrack(this.line, false);
    }
    const [x, z] = RIDE[i - 1].pad;
    this.ridePads.set(i - 1, x, DECK_Y + (i === 1 ? 0.13 : 0.05), z, 0, RIDE[i - 1].tone);
  }

  // 거인 친구를 부른다(1 고래, 2 문어, 3 산갈치). 놀이기구와 이동이 같은 몸을 쓴다
  giant(i) {
    const key = ['whale', 'octopus', 'ribbon'][i - 1];
    if (this.giants[key]) return this.giants[key];
    const G = quiet(() => [GIANTS.makeMotherWhale, GIANTS.makeOctopus, GIANTS.makeRibbon][i - 1]());
    this.giants[key] = G;
    this.g.scene.add(G.root);
    if (i === 1) {
      G.root.position.set(PARK.whale[0], 0, PARK.whale[1]);
      G.root.updateMatrixWorld();
    }
    if (i === 3) this.trail = new Trail(48, G.length || 18);
    return G;
  }

  // ── 글자 ──
  // 앞에서부터 n자에 불이 들어온다
  setLetters(n, animate = false) {
    const from = this.lettersOn;
    this.lettersOn = clamp(n, 0, LETTERS.length);
    if (!this.world) return;
    const g = this.g;
    PARK.letters.forEach(([x, z], i) => {
      const lit = i < this.lettersOn;
      const S = this.signs[i];
      if (S && S.lit === lit) return;
      const kit = aside(() => letterKit(i, lit));
      if (S) for (const id of S.ids) this.bulbs.drop(id);
      for (const off of (S && S.off) || []) off();
      if (!S) for (const b of kit.blocks) g.obstacles.push({ x: b.x + x, z: b.z + z, r: b.r });
      const ids = kit.bulbs.map((b) => this.bulbs.add({ ...b, x: b.x + x, y: b.y + DECK_Y, z: b.z + z, on: animate && lit ? 0 : b.on }));
      const off = kit.lamps.map((l) => g.mood.addLamp({ ...l, x: l.x + x, y: l.y + DECK_Y, z: l.z + z }));
      this.signs[i] = { lit, ids, off, kit, x, z };
      if (animate && lit && i >= from) ids.forEach((id, k) => g.after(0.25 + k * 0.012, () => this.bulbs.setOn(id, 1)));
    });
    aside(() => {
      const all = new Kit();
      for (const S of this.signs) all.geos.push(...S.kit.geos.map((q) => q.clone().translate(S.x, 0, S.z)));
      const m = kitMesh(all);
      m.position.y = DECK_Y;
      if (this.signMesh) {
        this.signMesh.removeFromParent();
        this.signMesh.geometry.dispose();
        this.signMesh.material.dispose();
      }
      this.signMesh = m;
      this.world.add(m);
    });
    if (!animate) return;
    const [x, z] = PARK.letters[Math.max(0, this.lettersOn - 1)];
    this.burst(_v.set(x, DECK_Y + 3.4, z), 30);
    quiet(() => g.audio.sparkleNotes());
  }

  // ── 궤도 ──
  get track() {
    return this.line;
  }

  set track(line) {
    this.setTrack(line, false);
  }

  // line: 저장한 정수 배열(track.js packLine). animate면 보이지 않는 채로 짓고 Reveal이 드러낸다
  setTrack(line, animate) {
    this.line = line;
    if (!this.world || this.friends < 3) return;
    const T = buildTrack(line);
    this.rail = T;
    if (this.track3) this.track3.dispose();
    for (const l of this.trackLamps) this.bulbs.drop(l.i);
    this.track3 = aside(() => makeTrack(T, this.ground));
    this.world.add(this.track3.mesh);
    this.track3.reveal(animate ? 0 : 1);
    this.trackLamps = this.track3.lamps.map((l) => ({ s: l.s, i: this.bulbs.add({ ...l, on: animate ? 0 : 1 }) }));
    if (!animate) this.popTrain(false);
  }

  popTrain(animate = true) {
    const { head, body } = this.train;
    head.visible = body.visible = true;
    this.shows[2].s = TRAIN.start;
    this.shows[2].place();
    if (!animate) return;
    this.burst(_v.set(STATION.x, 2.2, STATION.z), 34);
    this.g.audio.unlock(1);
  }

  // ── 손님 ──
  // 놀이기구 앞에 줄 선 사람과 노점 앞에서 구경하는 사람. 기존 인파 묶음을 나눠 써서 그리기가 늘지 않는다
  gather(i, animate) {
    const spots = [
      [[-8.4, 25.4, -1.5], [-8.1, 26.8, -1.6], [-8.7, 28.0, -1.9], [-7.3, 26.2, -1.5], [-7.0, 27.4, -1.7], [-6.8, 21.0, 2.6], [-6.2, 20.4, -2.6], [-3.6, 24.6, 0.4]],
      [[2.2, 27.0, 2.2], [1.6, 26.0, 1.8], [4.4, 28.6, 3.0], [5.6, 28.4, 3.1], [1.4, 24.8, 1.6], [12.2, 20.4, 1.4], [12.2, 24.0, 1.5], [12.3, 27.0, 1.5]],
      [[0.6, 33.0, 0.2], [1.3, 32.4, 0.1], [4.0, 32.8, -0.1], [4.8, 33.2, -0.1], [0.2, 31.8, 2.6], [12.0, 30.6, 1.3], [-3.2, 31.6, 2.2], [7.8, 33.4, 0.2]],
    ][i - 1];
    quiet(() => {
      spots.forEach(([x, z, yaw], k) => {
        const a = this.g.people.makeCrowd(Math.random);
        if (!a) return;
        const p = new THREE.Vector3(x, DECK_Y, z);
        put(a, p, yaw);
        this.g.scene.add(a.root);
        const c = { a, home: p, yaw, near: i, line: k < 5, t: Math.random() * 6, riding: false };
        if (animate) {
          a.root.scale.setScalar(0.01);
          this.g.tweens.animate(0.4, (q) => a.root.scale.setScalar(Math.max(0.01, q)), { delay: 1 + k * 0.12, ease: ease.outBack });
        }
        this.crowd.push(c);
      });
    });
  }

  // 지금 화면에 사는 모든 사람(문어 발이 밟지 않게)
  *people() {
    const B = this.g.people.batches;
    for (const k in B) for (const a of B[k].actors) if (a.visible) yield a;
  }

  queue(n, count) {
    const out = this.crowd.filter((c) => c.near === n && c.line && !c.riding).slice(0, count);
    for (const c of out) c.riding = true;
    return out.map((c) => c.a);
  }

  // 내릴 자리
  home(who, n) {
    if (who === this.g.player) return _v.set(RIDE[n - 1].exit[0], DECK_Y + (n === 1 ? 0.09 : 0), RIDE[n - 1].exit[1]);
    return _v.copy(this.crowd.find((c) => c.a === who).home);
  }

  back(who) {
    const c = this.crowd.find((q) => q.a === who);
    if (!c) return;
    c.riding = false;
    put(who, c.home, c.yaw);
  }

  // 둘레 사람들이 손을 흔든다
  wave(x, z, r) {
    for (const a of this.people()) if ((a.root.position.x - x) ** 2 + (a.root.position.z - z) ** 2 < r * r) a.cheer(1.1);
  }

  // ── 별 등과 기쁨 ──
  lanternsFor(show) {
    if (!show.lead) return;
    if (show.n === 1) this.lanterns.clear();
    else {
      this.lanterns.set(show.stars);
      show.stars = this.lanterns.items.map((l, i) => Object.assign(l, { a: show.stars[i].a, s: show.stars[i].s, side: show.stars[i].side }));
    }
  }

  star(at, i) {
    const g = this.g;
    quiet(() => {
      const f = 523.25 * 2 ** (SCALE[Math.min(i, SCALE.length - 1)] / 12);
      g.audio.tone({ freq: f, type: 'triangle', dur: 0.3, gain: 0.13 });
      g.audio.tone({ freq: f * 2, type: 'sine', dur: 0.45, gain: 0.05, delay: 0.05 });
      // 눈높이 화면에서는 조각이 코앞을 지나니 작고 적게
      const eye = g.eye && g.eye.k > 0.5;
      g.particles.emit(_v.set(at.x, at.y, at.z), { count: eye ? 6 : 10, colors: ['#ffe27a', '#fff6d0', '#ffb52e'], speed: 2.4, up: 2.4, size: eye ? 0.055 : 0.12, life: 0.7, gravity: -3 });
    });
    g.buzz(12);
  }

  burst(p, n) {
    quiet(() => this.g.particles.emit(p, { count: n, colors: ['#ff6a5e', '#ffd152', '#63d6ff', '#86ffa8', '#ff94c2', '#ffffff'], speed: 4, up: 5, size: 0.13, life: 1.5, gravity: -5, drag: 1.2, floor: DECK_Y }));
  }

  cheers(got, total, p) {
    if (!total || got / total < HAPPY) return false;
    const g = this.g;
    this.burst(_w.set(p.x, p.y + 2, p.z), 44);
    g.ui.floatText(_v.set(p.x, p.y + 2.4, p.z), '신나요!', 'up gold', true);
    quiet(() => g.audio.crowd(1));
    this.wave(p.x, p.z, 9);
    return true;
  }

  // 한 바퀴 끝났다: 매표소에 동전이 튄다
  rode(show) {
    const n = show.n;
    this.coins.pop(n - 1, show.lead ? 7 : 4);
    const T = this.trays[n - 1];
    this.g.audio.coin(T[0], T[2]);
    if (this.onTicket) this.onTicket(n);
    this.waits[n - 1] = quiet(() => 25 + Math.random() * 15);
    if (!show.lead) return;
    this.lanterns.clear();
    // 방금 내린 발판은 한 번 벗어나야 다시 탄다
    this.armed[n - 1] = false;
    this.cheers(show.got, show.stars.length, this.g.player.root.position);
    if (this.onRide) this.onRide(n, { got: show.got, total: show.stars.length });
  }

  // ── 물기둥에서 보이는 네 줄기 빛 ──
  makeBeams(w) {
    const g = new THREE.CylinderGeometry(0.35, 1.5, 26, 14, 1, true);
    g.translate(0, 13, 0);
    this.beamMesh = new THREE.InstancedMesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        vertexShader: 'varying float vY; varying vec3 vC; varying float vR; void main() { vY = uv.y; vC = instanceColor; vec4 p = instanceMatrix * vec4(position, 1.0); vec3 n = normalize(mat3(modelViewMatrix) * normal); vec4 mv = modelViewMatrix * p; vR = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'varying float vY; varying vec3 vC; varying float vR; void main() { float a = pow(1.0 - vY, 1.6) * vR * vR; gl_FragColor = vec4(vC * a, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
      }),
      MEMORY.length,
    );
    this.beamMesh.frustumCulled = false;
    this.beamMesh.renderOrder = 6;
    this.beamMesh.visible = false;
    MEMORY.forEach((m, i) => {
      this.beamMesh.setMatrixAt(i, _m.makeTranslation(m.x, m.y - 1.5, m.z));
      this.beamMesh.setColorAt(i, new THREE.Color(m.tone).multiplyScalar(0.5));
    });
    w.add(this.beamMesh);
  }

  beams(list) {
    this.beamMesh.visible = !!list;
    for (const i of this.beamBulbs || []) this.bulbs.drop(i);
    this.beamBulbs = list ? list.map((m) => this.bulbs.add({ x: m.x, y: m.y + 1.4, z: m.z, r: 0.5, c: m.tone, mode: BULB.halo })) : null;
    if (list) MEMORY.forEach((m, i) => this.beamMesh.setColorAt(i, new THREE.Color(m.tone).multiplyScalar(0.5)));
    this.beamMesh.instanceColor.needsUpdate = true;
  }

  lightBeam(i) {
    this.beamMesh.setColorAt(i, new THREE.Color(MEMORY[i].tone).multiplyScalar(1.7));
    this.beamMesh.instanceColor.needsUpdate = true;
    this.bulbs.move(this.beamBulbs[i], MEMORY[i].x, MEMORY[i].y + 1.4, MEMORY[i].z, 1.3);
  }

  // ── 산갈치의 몸 ──
  ribbonAt(p, dt, t) {
    this.trail.push(p);
    const R = this.giants.ribbon;
    R.setPath(this.trail.fill(p), this.trail.n);
    R.update(dt, t);
  }

  // 몸 길이 s(0 머리~1 꼬리)의 등에 사람을 앉힌다
  seatOnRibbon(s, who, dt, roll) {
    const R = this.giants.ribbon;
    R.at(s, _v, _w);
    _v.y += 0.62;
    put(who, _v, Math.atan2(_w.x, _w.z), -Math.asin(clamp(_w.y, -1, 1)) * 0.5, roll);
    (who.avatar || who).update(dt, 0, false);
  }

  // 할 일이 없으면 눈밭 남동쪽 하늘을 느리게 돈다
  ribbonIdle(dt, t) {
    this.loop = (this.loop || 0) + dt * 0.36;
    const a = this.loop;
    _v.set(17 + Math.sin(a) * 9, 11 + Math.sin(a * 2) * 1.4, 53 + Math.cos(a) * 5);
    const L = this.trail.log[0];
    // 멀리 있었으면 그 자리에서 날아 돌아간다
    if (L) {
      const d = Math.hypot(_v.x - L[0], _v.y - L[1], _v.z - L[2]);
      const step = Math.min(1, (9 * dt) / Math.max(0.01, d));
      _v.set(lerp(L[0], _v.x, step), lerp(L[1], _v.y, step), lerp(L[2], _v.z, step));
    }
    this.ribbonAt(_w.copy(_v), dt, t);
  }

  // ── 타기 ──
  busy() {
    return !!this.g.pilot;
  }

  // 타는 동안 알림 배너는 줄에서 기다렸다가 내린 뒤에 뜬다(ui.js가 modArr의 모듈에서 읽는다)
  get alertHold() {
    return this.g.pilot instanceof Sequence;
  }

  // n번 놀이기구를 탄다(1 물기둥, 2 회전그네, 3 하늘열차)
  ride(n, onDone = null) {
    const S = this.shows[n - 1];
    if (!S || this.busy() || (n === 3 && !this.rail)) return false;
    // 손님만 태우고 돌던 중이면 그 자리에서 내려 준다
    if (S.on) this.clear(S);
    this.g.setPilot(new Sequence(this, [S], onDone));
    return true;
  }

  clear(S) {
    for (const r of S.riders) this.back(r.who);
    S.on = false;
  }

  // n번째 친구가 태워 와 새 놀이기구를 짓고 첫 바퀴까지 저절로 돈다. onDone: 땅에 다시 섰을 때
  ferry(n, onDone = null) {
    if (this.busy()) return false;
    this.prepare();
    this.giant(n);
    this.mover = n;
    const steps = [null, this.ferry1, this.ferry2, this.ferry3][n].call(this);
    this.g.setPilot(new Sequence(this, [...steps, this.lazyShow(n)], onDone));
    return true;
  }

  // 놀이기구는 가는 길에 지어진다: 차례가 됐을 때 찾아 쓴다
  lazyShow(n) {
    const park = this;
    return {
      start() {
        this.show = park.shows[n - 1];
        park.mover = 0;
        if (this.show.on) park.clear(this.show);
        this.show.start();
      },
      drive(dt, t, iv) {
        this.show.drive(dt, t, iv);
      },
      camera(dt) {
        return this.show.camera(dt);
      },
      goal() {
        return this.show.goal();
      },
      pick() {
        return this.show.pick();
      },
      get over() {
        return !!this.show && this.show.over;
      },
    };
  }

  // 고래 등: 북쪽 바다에서 서쪽 해안을 돌아 왕국 다리를 뛰어넘는다
  ferry1() {
    const W = this.giants.whale;
    const flat = new Path([[4, 0, -38], [-3, 0, -29], [-13, 0, -21.5], [-18, 0, -13], [-17.4, 0, -1.2], [-18.2, 0, 11], [-18.4, 0, 19], [-17.5, 0, 26.5]]);
    // 뛰어오르는 높이: 다리(z -1.6) 위에서 8. 뛰기 앞에는 잠깐 물속으로 웅크린다
    const jump = (z) => {
      const u = (z + 0.8) / 12.4;
      if (Math.abs(u) < 1) return 8 * (1 - u * u);
      return z < 0 ? -0.9 * Math.exp(-((z + 16) ** 2) / 8) : -0.7 * Math.exp(-((z - 14.4) ** 2) / 6);
    };
    const pts = [];
    const q = { x: 0, y: 0, z: 0 };
    for (let s = 0; s <= flat.length; s += 1.2) {
      flat.at(s, q);
      pts.push([q.x, jump(q.z), q.z]);
    }
    pts.push([-17.5, 0, 26.5]);
    const path = new Path(pts);
    let wet = true;
    const rail = new RailRide(this, {
      path,
      text: '고래 등에서 별 등을 주워요',
      // 솟을 때는 빠르고 다리 위에서는 떠 있는 듯 느리다. 나루 앞에서 스르르 선다
      speed: (s, r) => Math.min(7.2 + (r && r.p.y > 1 ? 1.6 - r.p.y * 0.55 : 0), 1.2 + (path.length - s) * 0.9),
      side: (s) => 3 - 1.4 * smooth((s - 26) / 8) * (1 - smooth((s - 66) / 6)),
      ease: 2.2,
      stars: [[0.08, -2], [0.15, -2.4], [0.22, 1.6], [0.29, 2.2], [0.46, 0, 0.6], [0.53, 0, 0.6], [0.6, 0, 0.6], [0.74, 1.8], [0.81, 2], [0.88, -1.4]].map(([k, side, up = 0]) => [k, side, up + 4.4]),
      cues: [
        [0.5, () => this.wave(-17, -1.6, 8)],
        [0.66, () => this.open(1, true)],
      ],
      place: (r, dt, t) => {
        const y = r.p.y + seaHeight(r.p.x, r.p.z);
        W.root.position.set(r.p.x, y, r.p.z);
        W.root.rotation.set(-r.pitch * 0.9, r.yaw, r.roll * 0.7, 'YXZ');
        W.setPose({ tail: r.pitch * 0.8, chin: 0 });
        W.eyes.mood('happy');
        W.update(dt, t);
        W.root.updateMatrixWorld();
        const inWater = r.p.y < 1.2;
        if (inWater !== wet) {
          wet = inWater;
          this.g.splash(r.p.x + r.d.x * 4, r.p.z + r.d.z * 4, 2.2);
          this.g.splash(r.p.x - r.d.x * 3, r.p.z - r.d.z * 3, 1.6);
          if (!this.g.reduceMotion) this.g.shake = 0.5;
          quiet(() => this.g.audio.noise({ dur: 0.9, gain: 0.2, freq: 900, to: 300, q: 0.5, type: 'lowpass' }));
        }
        if (wet && dt) this.wake(r.p, r.d, dt);
      },
      seat: (r, out) => out.copy(W.spots.back).applyMatrix4(W.root.matrixWorld),
      // 뛰어오르면 화면도 따라 떠오르며 물러난다
      camera: (r) => {
        const up = Math.max(0, r.p.y);
        return { x: r.p.x + r.d.x * 1.2, y: DECK_Y + 1.6 + up * 0.9, z: r.p.z + r.d.z * 1.2, zoom: 1.3 + up * 0.035, rate: 6 };
      },
    });
    const land = new Hop(this, [-11.4, 26.5, DECK_Y + 0.1], { dur: 0.85, high: 1.4 });
    return [rail, land, new Pause(this, 1.6, { x: -7, z: 23.5, zoom: 1.45 }, '참치랜드가 문을 열어요')];
  }

  wake(p, d, dt) {
    this.foam = (this.foam || 0) + dt;
    if (this.foam < 0.16) return;
    this.foam = 0;
    for (const s of [-1, 1]) this.g.ripples.spawn(p.x - d.z * s * 2.6 + d.x * 2, p.z + d.x * s * 2.6 + d.z * 2, 1.5, 1.0);
  }

  // 문어 머리 위: 여덟 다리로 캠프를 성큼성큼 넘는다
  ferry2() {
    const O = this.giants.octopus;
    O.setSeats(false);
    const [cx, cz] = PARK.swing;
    const path = new Path([[-15, 1.6, -13.5], [-10, 4.2, -9.5], [-5, 4.6, -4.5], [-2.4, 4.6, 2], [-1.6, 4.6, 8.6], [-1.4, 4.6, 14.4], [1.6, 4.2, 19.4], [cx, 2.4, cz]]);
    const walk = new Walker(this, O);
    const v = new THREE.Vector3();
    const last = new THREE.Vector3();
    const rail = new RailRide(this, {
      path,
      text: '문어 머리에서 별 등을 주워요',
      speed: (s) => Math.min(4.3, 1.4 + (path.length - s) * 0.8),
      side: (s) => 2 * (1 - smooth((s - path.length * 0.8) / 5)),
      stars: [[0.12, 1.4], [0.2, -1.4], [0.3, -1.6], [0.38, 1.2], [0.47, 1.5], [0.56, -1.2], [0.65, -1.5], [0.74, 0.8]].map(([k, side]) => [k, side, 4.3]),
      cues: [[0.72, () => this.open(2, true)]],
      place: (r, dt, t) => {
        if (dt) v.subVectors(r.p, last).divideScalar(Math.max(dt, 1e-3));
        last.copy(r.p);
        const y = r.p.y + Math.sin(t * 5.2) * 0.14;
        walk.update(dt, r.p.x, y, r.p.z, damp(O.root.rotation.y, r.yaw, 3, dt || 1), dt ? v.x : 0, dt ? v.z : 0);
        O.setHead({ y: 1.7 + Math.sin(t * 5.2 + 0.8) * 0.12, squash: Math.sin(t * 5.2) * 0.18, tilt: r.vs * 0.03 });
        O.eyes.mood('happy');
        O.root.updateMatrixWorld();
        this.greet(r.p, dt);
      },
      seat: (r, out) => O.crownSlot.getWorldPosition(out),
      camera: (r) => ({ x: r.p.x + r.d.x * 1.5, y: DECK_Y + 3.4, z: r.p.z + r.d.z * 1.5, zoom: 1.34, rate: 5 }),
    });
    // 무대에 내려앉으며 컵을 든다
    const sit = new Settle(this, () => O.setSeats(true));
    return [rail, sit, new WindUp(this)];
  }

  // 지나가는 길의 사람들이 올려다보며 환호한다
  greet(p, dt) {
    this.hail = (this.hail || 0) - dt;
    if (this.hail > 0) return;
    this.hail = 0.5;
    this.wave(p.x, p.z, 6.5);
  }

  // 산갈치 등: 캠프 위로 무지개처럼 넘어와 눈밭에 내려앉고, 그대로 길을 그린다
  ferry3() {
    const R = this.giant(3);
    const S = STATION;
    const path = new Path([[4, 1.2, -36], [1.5, 4.5, -28], [-0.5, 10.5, -17], [-1.5, 14, -4], [-2.5, 14, 8], [-5.5, 10.5, 20], [-8.6, 5.6, 29.5], [-7.6, 2.0, 35.4], [-3, 1.0, S.z], [S.x, 1.0, S.z]]);
    const f = { x: 0, y: 0, z: 0 };
    const tail = [];
    for (let i = 0; i < 60; i++) tail.push([4 + i * 0.1, 0.6 - i * 0.05, -36 - i * 0.34]);
    this.trail.reset(tail);
    path.at(0, f);
    const rail = new RailRide(this, {
      path,
      text: '은비를 타고 별 등을 주워요',
      speed: (s) => (s < 12 ? 7 : 11.5),
      side: (s) => 2.2 * (1 - smooth((s - path.length * 0.84) / 6)),
      ease: 2,
      stars: [[0.2, 1], [0.27, 1.8], [0.34, 1.4], [0.42, -1], [0.49, -1.8], [0.56, -1.4], [0.64, 1], [0.7, 1.6]].map(([k, side]) => [k, side, 1.4]),
      cues: [[0.55, () => this.open(3, true)]],
      place: (r, dt, t) => {
        this.ribbonAt(r.p, dt, t);
        if (dt) this.sparkle(r.p, dt);
        this.greet(_w.set(r.p.x, 0, r.p.z), dt);
      },
      seat: (r, out) => {
        R.at(0.14, out);
        out.y += 0.62;
        return out;
      },
      // 높이 뜬 만큼 화면도 올라가 캠프가 발아래로 멀어진다
      camera: (r) => ({ x: r.p.x + r.d.x * 1.5, y: DECK_Y + 1.2 + r.p.y * 0.9, z: r.p.z + r.d.z * 1.5, zoom: 1.4, rate: 5 }),
    });
    return [rail, new Draw(this), new Reveal(this)];
  }

  sparkle(p, dt) {
    this.glint = (this.glint || 0) + dt * 30;
    quiet(() => {
      for (; this.glint >= 1; this.glint--) this.g.particles.emit(p, { count: 1, colors: ['#bfffe9', '#ffe2f2', '#ffffff'], speed: 0.8, up: 0.4, spread: 3, size: 0.1, life: 1.1, gravity: -1.2 });
    });
  }

  // ── 눈높이 화면 ──
  // 놀이기구 화면은 지평선까지 보인다: 안개를 멀리 밀고, 멀리 보이지 않는 표식은 잠깐 내린다(그리기 수를 캠프 화면만큼 지킨다)
  view(on) {
    const g = this.g;
    if (!!on === !!this.viewOn) return;
    this.viewOn = !!on;
    if (on) {
      this.hidden = [];
      const hide = (o) => {
        if (o && o.visible) {
          o.visible = false;
          this.hidden.push(o);
        }
      };
      for (const p of g.pads) hide(p.mesh);
      if (g.foodFlags) for (const o of [g.foodFlags.pole, g.foodFlags.banner]) hide(o);
      hide(this.ridePads.mesh);
      // 높이 떠오르면 캠프의 인파가 한꺼번에 들어온다. 멀어서 콩알만 한 줄은 셋 중 하나만 남긴다
      const { crowd, crowdFlap } = g.people.batches;
      [...crowd.actors, ...crowdFlap.actors].forEach((a, i) => {
        if (i % 3 && a.root.position.z < 12) hide(a);
      });
      this.farLand.visible = true;
      if (g.post) g.post.ao.enabled = false;
    } else this.unhide();
  }

  unhide() {
    for (const o of this.hidden || []) o.visible = true;
    this.hidden = null;
    this.farLand.visible = false;
    const g = this.g;
    if (g.post) g.post.ao.enabled = true;
    if (!g.lowGeo) g.renderer.shadowMap.autoUpdate = true;
  }

  beforeDraw() {
    const g = this.g;
    const k = g.eye ? g.eye.k : 0;
    if (!this.world || !k) {
      // 안개 색을 분위기의 제 색으로 되돌린다
      if (this.hazy) g.mood.dirty = true;
      this.hazy = false;
      return;
    }
    this.hazy = true;
    // 바다와 벌판의 끝은 안개에 완전히 녹인다. 하늘 돔도 그만큼 내려 앉혀 지평선의 빛띠가 안개 바로 위에서 시작하게 한다
    // (돔의 지평선은 눈높이인데 바다는 백 걸음 앞에서 끝나, 그대로 두면 그 사이에 검푸른 띠가 뜬다)
    MOOD[M_FOGR] = lerp(MOOD[M_FOGR], FOG[0], k);
    MOOD[M_FOGR + 1] = lerp(MOOD[M_FOGR + 1], FOG[1], k);
    const c = g.mood.cur;
    const sky = g.world.skyDome.mesh;
    const haze = sky.material.uniforms.uFogC.value;
    // 안개 색도 지평선의 하늘빛 쪽으로 옮긴다: 먼 산이 밝은 하늘 앞에 겹겹이 선다
    haze.setRGB(...c.fog.map((v, i) => lerp(v, c.low[i], 0.45 * k)));
    MOOD[M_FOG] = haze.r;
    MOOD[M_FOG + 1] = haze.g;
    MOOD[M_FOG + 2] = haze.b;
    MOOD[M_FOG + 3] = lerp(c.fogM[0], 1, k);
    sky.position.y -= (g.camera.position.y / FOG[1]) * 180 * 0.82 * k;
    sky.updateMatrixWorld();
    if (!this.viewOn || g.lowGeo) return;
    g.renderer.shadowMap.autoUpdate = false;
    // 온 캠프가 보이는 물기둥 위에서는 그림자를 세 프레임에 한 번, 나머지는 두 프레임에 한 번 그린다
    this.shadowTick = (this.shadowTick + 1) % (this.shows[0].on ? 3 : 2);
    g.renderer.shadowMap.needsUpdate = this.shadowTick === 1;
  }

  // ── 매 프레임 ──
  update(dt, t) {
    if (!this.world) return;
    const g = this.g;
    if (!g.pilot && this.viewOn) this.view(false);
    this.coins.update(dt);
    this.lanterns.update(dt, t, g.camera.position);
    this.rest(dt, t);
    this.steer(dt);
    this.shows.forEach((S, i) => {
      if (!S || this.mover === i + 1 || (g.pilot && S.lead && S.on)) return;
      if (S.on) S.step(dt, t, null);
      else {
        this.waits[i] -= dt;
        if (this.waits[i] <= 0 && (i < 2 || this.rail) && !g.pilot) {
          const riders = this.queue(i + 1, S.seats - 1);
          if (riders.length) S.begin(riders, false);
          this.waits[i] = quiet(() => 25 + Math.random() * 15);
        } else if (i < 2 || this.rail) S.rest(dt, t);
      }
    });
    const near = nearView(3, 2, 26, 24);
    for (const c of this.crowd) {
      if (c.riding || !near) continue;
      c.t -= dt;
      if (c.t <= 0) {
        quiet(() => (c.t = 5 + Math.random() * 8));
        c.a.cheer(0.9);
      }
      c.a.update(dt, 0, false);
    }
  }

  // 놀이기구가 쉬는 동안의 거인들
  rest(dt, t) {
    const { whale, octopus, ribbon } = this.giants;
    if (whale && this.mover !== 1) {
      whale.root.position.set(PARK.whale[0], seaHeight(...PARK.whale) * 1.5, PARK.whale[1]);
      whale.root.rotation.set(Math.sin(t * 0.8) * 0.012, 0, Math.sin(t * 0.6) * 0.02, 'YXZ');
      whale.setPose({ tail: 0, chin: this.shows[0].on ? 0.3 : 0 });
      whale.update(dt, t);
    }
    if (octopus) octopus.update(dt, t);
    if (ribbon && this.mover !== 3) this.ribbonIdle(dt, t);
    if (this.tube) this.tube.visible = this.mover !== 1;
  }

  // 발판: 올라서서 잠깐 기다리면 탄다. 내린 자리에서 바로 다시 타지 않게 한 번 벗어나야 한다
  steer(dt) {
    const g = this.g;
    RIDE.forEach((R, i) => {
      if (!this.shows[i]) return;
      const ready = i < 2 || !!this.rail;
      this.padK = this.padK || [0, 0, 0];
      this.padK[i] = damp(this.padK[i], ready && !g.pilot ? 1 : 0, 6, dt);
      this.ridePads.size(i, 1.02 * this.padK[i]);
      const on = !g.pilot && ready && Math.hypot(g.player.x - R.pad[0], g.player.z - R.pad[1]) < 0.95;
      if (!on) {
        this.armed[i] = !g.pilot || this.armed[i];
        this.stand[i] = 0;
      } else if (this.armed[i]) this.stand[i] += dt;
      this.ridePads.charge(i, clamp(this.stand[i] / STAND, 0, 1));
      if (this.stand[i] < STAND) return;
      this.stand[i] = 0;
      this.armed[i] = false;
      this.ride(i + 1);
    });
  }

  // 걷는 화면이 공원 남쪽 끝까지 따라가게 한다(game.updateCamera가 modArr의 모듈에 묻는다)
  cameraBounds(cb) {
    if (this.friends) cb.z1 = Math.max(cb.z1, PARK.rect.z1 - 2);
  }

  // 열린 놀이기구의 발판(안내 화살표가 쓴다)
  pads() {
    return RIDE.filter((_, i) => this.shows[i] && (i < 2 || this.rail)).map((R, i) => ({ n: i + 1, x: R.pad[0], z: R.pad[1], r: 0.95, name: R.name }));
  }
}

// 짧은 쉼: 화면이 새로 선 것을 비춘다
class Pause {
  constructor(park, dur, shot, text) {
    Object.assign(this, { park, dur, shot, text, t: 0 });
  }

  drive(dt) {
    this.t += dt;
    this.park.g.player.avatar.update(dt, 0, 'up');
    this.over = this.t >= this.dur;
  }

  camera() {
    return this.shot;
  }

  goal() {
    return [this.text, null];
  }
}

// 문어가 무대에 앉고 플레이어는 앞으로 내려선다
class Settle {
  constructor(park, onSit) {
    this.park = park;
    this.onSit = onSit;
  }

  start() {
    this.t = 0;
    const O = this.park.giants.octopus;
    this.from = O.root.position.clone();
    this.yaw = O.root.rotation.y;
    this.man = this.park.g.player.root.position.clone();
    this.arms = Array.from({ length: 8 }, (_, i) => O.armPoint(i, 1, new THREE.Vector3()));
  }

  drive(dt) {
    const O = this.park.giants.octopus;
    this.t += dt;
    const k = smooth(this.t / 1.1);
    const [cx, cz] = PARK.swing;
    O.root.position.lerpVectors(this.from, _v.set(cx, DECK_Y + 0.34, cz), k);
    O.root.rotation.y = lerp(this.yaw, 0, k);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      _w.set(Math.sin(a) * SWING.r, 0.7, Math.cos(a) * SWING.r);
      const tip = this.arms[i].clone().lerp(_w, k);
      O.arm(i, { base: _w.set(Math.sin(a), 0.8, Math.cos(a)).clone(), mid: _w.set(Math.sin(a) * 2.4, 1.6 + Math.sin(k * Math.PI), Math.cos(a) * 2.4).clone(), tip });
    }
    O.setHead({ y: 1.7, squash: Math.sin(k * Math.PI) * 0.8, tilt: 0 });
    const P = this.park.g.player;
    const [ex, ez] = RIDE[1].exit;
    _v.set(ex, DECK_Y, ez);
    _v.lerpVectors(this.man, _v, k);
    _v.y += Math.sin(k * Math.PI) * 1.6;
    put(P, _v, Math.atan2(ex - this.man.x, ez - this.man.z));
    P.avatar.update(dt, 0, k < 1 ? 'up' : false);
    if (k < 1) return;
    this.over = true;
    this.onSit();
  }

  camera() {
    return { x: PARK.swing[0] - 1, z: PARK.swing[1] + 0.5, zoom: 1.15 };
  }

  goal() {
    return ['문어가 자리를 잡아요', null];
  }
}
