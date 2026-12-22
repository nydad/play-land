// 바다의 이야기 장면 둘과 함께 다니는 친구들.
//   IslandScene 첫 항해: 사냥하는 내내 곁을 맴돌던 눈 덮인 섬이 눈을 뜬다. 잃을 수 없다
//   TheftScene 첫 폭풍 항해: 바위인 줄 알았던 다리들이 꿈틀대고, 문어가 왕관을 가져다 쓴다. 잃을 수 없다
//   Companions 친구가 된 거인의 힘이 바다에서 보이는 모습
import * as THREE from 'three';
import { SEA } from './config/sail.js';
import { DOWN, pushOut, sidle } from './giantcore.js';
import { wrap, clamp, botStick } from './sailcore.js';
import { MARK, rnd, spread } from './render/ropefx.js';
import { seaHeight } from './render/sea.js';
import { staged, model, prepare, smooth, mix, track, setCrown, crownSpot, C } from './giantstage.js';
import { aside } from './fx.js';

const TAU = Math.PI * 2;
const { sin, cos } = Math;
const _v = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _e = new THREE.Euler();
const ease = (dt, k) => 1 - Math.exp(-dt * k);

// 싸우지 않는 장면의 바탕. 하트도 약한 자리도 없다
class Still {
  constructor(s, key) {
    this.s = s;
    this.key = key;
    this.state = 'lurk';
    this.t = 0;
    this.dt = 0;
    this.hearts = 0;
    this.spot = null;
    this.solids = [];
    this.c = { x: 0, z: 0 };
  }

  on() {}

  go(state) {
    this.state = state;
    this.t = 0;
  }

  update(dt) {
    this.dt = dt;
    this.t += dt;
  }

  // 사냥하는 동안: 아직 나서지 않는다
  lurk(dt) {
    this.dt = dt;
    this.t += dt;
  }

  onLoop() {
    return false;
  }

  target() {
    return null;
  }

  dodge() {
    return botStick(this.s.v);
  }

  lift() {
    return 0;
  }
}

// ───────────── 섬이 눈을 뜬다 ─────────────
const ISLE = { near: 14, v: 2.6, end: 8.6 };
export class IslandScene extends staged(Still) {
  static prepare(S) {
    prepare(S, 'whale');
  }

  constructor(S, key) {
    super(S, key, 'whale');
    this.c = { x: SEA.lane.x + 17, z: SEA.lane.start - 21 };
    this.yaw = DOWN - 0.95;
    this.P = { tail: -0.25, mouth: 0, chin: 0, spout: 0, breath: 0, arch: 0, fin: 0, turn: 0 };
    this.isle = 1;
    this.art.setIsland(1);
    for (let i = 0; i < 3; i++) this.art.setIce(i, 1);
    S.v.isle = this.c;
  }

  // 배가 멀어지면 슬금슬금 따라온다. 떼는 섬을 비켜 다닌다
  lurk(dt) {
    super.lurk(dt);
    const S = this.S;
    const b = S.boat;
    this.creep(dt, ISLE.near, ISLE.v);
    pushOut(b, this.solids, dt);
    for (const s of S.v.fish.list) {
      const d = Math.hypot(s.x - this.c.x, s.z - this.c.z) || 1;
      if (d > 8.5) continue;
      const k = ((8.5 - d) * 1.2 * dt) / d;
      s.x += (s.x - this.c.x) * k;
      s.z += (s.z - this.c.z) * k;
    }
    // 섬이 코를 곤다
    if (this.t > 7 && this.once(7 + 5.5 * Math.floor((this.t - 7) / 5.5)) && Math.hypot(b.x - this.c.x, b.z - this.c.z) < 16) {
      this.snore = this.t;
      S.pop(this.c.x, 4.6, this.c.z, '<span>쿨…</span>', 't0', 1.5);
      S.sound.whale(-34, 84, 1.3);
    }
    this.draw(dt);
  }

  creep(dt, near, v) {
    const b = this.S.boat;
    const dx = b.x - this.c.x;
    const dz = b.z - this.c.z;
    const d = Math.hypot(dx, dz) || 1;
    if (d > near) {
      const k = (Math.min(v, (d - near) * 0.9) * dt) / d;
      this.c.x += dx * k;
      this.c.z += dz * k;
      // 너무 뒤처지면 화면 밖에서 앞질러 온다
      if (d > 27) {
        this.c.x = b.x + sin(DOWN + Math.PI + 0.5) * 22;
        this.c.z = Math.max(SEA.box.z0 + 4, b.z + cos(DOWN + Math.PI + 0.5) * 22);
      }
    }
    this.body();
  }

  body() {
    const s = sin(this.yaw);
    const c = cos(this.yaw);
    this.solids = [[-3, 1.4], [0, 2.3], [2.8, 2.6], [5.2, 2.2]].map(([k, r]) => ({ x: this.c.x + s * k, z: this.c.z + c * k, r }));
  }

  start() {
    this.go('wake');
    const S = this.S;
    const b = S.boat;
    // 화면 밖에 있었으면 위쪽 끝에서 헤엄쳐 들어온다
    if (Math.hypot(b.x - this.c.x, b.z - this.c.z) > 15) {
      this.c.x = b.x - sin(DOWN) * 21;
      this.c.z = b.z - cos(DOWN) * 21;
    }
    S.sound.rumble(1.8);
    S.jolt(0.35);
    S.say('어? 섬이 움직여요', 1.8);
    S.v.isle = null;
  }

  update(dt) {
    super.update(dt);
    if (this.state !== 'wake') return;
    const S = this.S;
    const b = S.boat;
    const T = this.t;
    // 보는 동안 배는 천천히 흐르고, 고래는 배가 잘 보이는 자리로 온다
    if (T < 7.7) S.slow(0.36, 0.15);
    sidle(this.c, S, 10, T < 2.4 ? 9 : 3, dt);
    this.body();
    pushOut(b, this.solids, dt);
    if (T < 2.4 && rnd() < 0.35) S.ring(this.c.x + spread(-5, 5), this.c.z + spread(-4, 4), 2, 0.8);
    if (this.once(1.3)) {
      this.feel('open', 14);
      S.freeze(0.12, 0.05);
      S.sound.tone({ freq: 660, type: 'triangle', dur: 0.14, gain: 0.14, slide: 330 });
    }
    if (this.once(2.1)) {
      S.say('섬이 아니었어요!', 2.2);
      this.burst(this.c.x, this.c.z, 2);
      S.sound.whale(80, 140, 1.4);
      this.shed(26);
    }
    if (this.once(3.7)) S.sound.whale(60, 100, 1.6);
    if (this.once(5.2)) {
      const m = this.nose();
      S.sound.whale(280, 230, 0.4);
      S.pop(m.x, 5, m.z, '<span>에취!</span>', 't2', 1.2);
      this.burst(m.x, m.z, 1.6);
      S.fishRain(18, ['tuna', 'sardine', 'sardine']);
      S.freeze(0.08, 0.04);
    }
    if (this.once(5.9)) S.say('재채기에 물고기가 쏟아져요!', 2.2);
    if (this.once(7.7)) {
      // 꼬리 물결이 배를 집 쪽으로 민다
      this.burst(this.c.x - sin(this.yaw) * 6.5, this.c.z - cos(this.yaw) * 6.5, 2.2);
      for (const k of [1, 1.6, 2.3]) S.ring(this.c.x, this.c.z, 7 * k, 0.8 + k * 0.4);
      S.push(sin(DOWN) * 16, 16);
      S.say('꼬리 물결을 타고 가요', 2.2);
    }
    if (T > ISLE.end) this.go('leave');
  }

  // 등에서 눈이 쏟아진다
  shed(n) {
    for (let i = 0; i < n; i++) {
      this.art.at(spread(-3, 3), 2.6, spread(-5, 5), _v).applyMatrix4(this.root.matrixWorld);
      this.S.kit.drops.add(_v.x, Math.max(1, _v.y), _v.z, spread(-2.4, 2.4), spread(1, 4), spread(-2.4, 2.4), spread(0.12, 0.34), 1.2, '#ffffff', 9);
    }
  }

  nose() {
    return { x: this.c.x + sin(this.yaw) * 7.6, z: this.c.z + cos(this.yaw) * 7.6 };
  }

  paint(dt) {
    const T = this.state === 'lurk' ? 0 : this.t;
    const t = this.now;
    const W = this.state === 'leave';
    this.isle = W ? 0 : 1 - smooth(1.9, 3.1, T);
    const P = this.P;
    const snore = this.state === 'lurk' && this.snore ? track(this.t - this.snore, [[0, 0], [0.5, 0.5], [1.2, 0]]) : 0;
    const want = W
      ? { tail: 0.75 + 0.3 * sin(t * 7), mouth: 0.1, spout: 0, breath: 0, fin: 0.4, arch: 0 }
      : {
          tail: track(T, [[0, -0.25], [3, 0.15], [6.6, 0.2], [7.4, 1], [7.7, -0.1], [8.4, 0.5]]),
          mouth: track(T, [[3.4, 0], [4.1, 1], [4.9, 1], [5.15, 0.2], [5.3, 0.8], [6, 0.1]]),
          breath: track(T, [[3.4, 0], [4.9, 1], [5.2, 0]]) + snore,
          spout: T > 5.15 && T < 6.4 ? 2.2 : snore * 0.5,
          arch: track(T, [[3.4, 0], [4.9, -0.5], [5.3, 0.3], [6, 0]]),
          fin: 0.1,
        };
    const e = ease(dt, T > 7.4 && T < 8 ? 24 : 9);
    for (const k in want) P[k] += (want[k] - P[k]) * e;
    this.art.setIsland(this.isle);
    if (T > 1.25 && this.felt) this.feel(T < 3.3 ? 'surprised' : T < 5.1 && !W ? 'asleep' : 'happy');
    const y = W ? track(T, [[1.2, 0], [3.2, -8.5]]) : 0;
    this.root.position.set(this.c.x, y, this.c.z);
    this.root.rotation.set(0, this.yaw, 0);
    this.art.foam.visible = y > -1;
    this.art.setPose(P);
  }

  marks() {}

  // 눈을 뜨는 순간에는 얼굴로 다가간다
  frame() {
    const s = sin(this.yaw);
    const c = cos(this.yaw);
    return [[this.c.x + s * 5.5, this.c.z + c * 5.5, 2, 2.4], [this.c.x - s * 5.8, this.c.z - c * 5.8, 2, 1.6]];
  }

  camera() {
    const o = super.camera();
    const k = track(this.t, [[0.5, 0], [1.2, 1], [2, 1], [2.9, 0]]);
    if (this.state !== 'wake' || k <= 0) return o;
    // 보는 쪽 눈의 자리
    const f = this.art.at(2.6, 1, 5, _v).applyMatrix4(this.root.matrixWorld);
    return { ...o, x: mix(o.x, f.x, k), z: mix(o.z, f.z, k), zoom: mix(o.zoom, 0.82, k), rate: 5, zoomRate: 4 };
  }

  labelAt() {
    return { x: this.c.x, y: 5, z: this.c.z };
  }
}

// ───────────── 왕관을 가져가는 문어 ─────────────
// 다리가 뒤집어쓴 바위 껍질: 울퉁불퉁한 뿔에 눈이 얹혔다
function rockShells(scene) {
  return aside(() => {
    const g = new THREE.ConeGeometry(1.15, 3.9, 7, 5).toNonIndexed();
    const p = g.attributes.position;
    const col = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    // 같은 자리의 꼭짓점은 같은 만큼 밀려야 틈이 없다
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const n = 1 + 0.22 * sin(x * 7.1 + y * 3.7) * cos(z * 6.3 - y * 2.9);
      p.setXYZ(i, x * n + 0.12 * sin(y * 2.3), y, z * n);
    }
    for (let i = 0; i < p.count; i += 3) {
      const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
      c.set(y > 0.75 ? '#f4f9ff' : i % 2 ? '#8792b0' : '#9aa5c2');
      for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 6);
    m.frustumCulled = false;
    m.count = 0;
    scene.add(m);
    return m;
  });
}

const THEFT = { crack: 2.1, ring: 5.4, back: 8, take: 5.1, wear: 6.2, end: 10.4 };
export class TheftScene extends staged(Still) {
  static prepare(S) {
    prepare(S, 'octo');
  }

  constructor(S, key) {
    super(S, key, 'octo');
    this.H = { y: -10, squash: 1, tilt: 0, lean: 0, turn: DOWN };
    this.crown = this.art.crown;
    this.crown.visible = false;
    this.root.visible = false;
    this.rocks = rockShells(this.g.scene);
  }

  dispose() {
    super.dispose();
    this.rocks.removeFromParent();
    this.rocks.geometry.dispose();
    this.rocks.material.dispose();
    this.rocks.dispose();
  }

  start() {
    this.go('rise');
    const b = this.S.boat;
    this.o = { x: b.x, z: b.z };
    this.c = { x: b.x - sin(DOWN) * THEFT.back, z: b.z - cos(DOWN) * THEFT.back };
    this.S.say('바위가 솟아올라요', 2);
    this.S.sound.rumble(1.6);
  }

  update(dt) {
    super.update(dt);
    if (this.state !== 'rise') return;
    const S = this.S;
    const T = this.t;
    // 다리에 둘러싸인 물은 잔잔히 맴돈다: 배는 천천히만 간다
    S.slow(0.4, 0.15);
    const b = S.boat;
    const k = ease(dt, 0.9);
    this.o.x += (b.x - this.o.x) * k;
    this.o.z += (b.z - this.o.z) * k;
    this.c.x += (this.o.x - sin(DOWN) * THEFT.back - this.c.x) * k;
    this.c.z += (this.o.z - cos(DOWN) * THEFT.back - this.c.z) * k;
    for (let i = 0; i < 6; i++) {
      if (!this.once(0.12 + i * 0.13)) continue;
      const p = this.pillar(i);
      this.burst(p.x, p.z, 0.9);
    }
    if (this.once(1.5)) S.say('바위가 꿈틀거려요?', 1.7);
    for (let i = 0; i < 6; i++) if (this.once(this.crackAt(i))) this.crack(i);
    if (this.once(3)) {
      this.burst(this.c.x, this.c.z, 2.2);
      S.sound.bloop(5, 150);
    }
    if (this.once(3.7)) S.say('반짝이는 걸 좋아하나 봐요', 1.9);
    if (this.once(THEFT.take)) {
      setCrown(this.g, true);
      this.g.scene.add(this.crown);
      this.crown.visible = true;
      S.sound.tone({ freq: 700, type: 'triangle', dur: 0.2, gain: 0.16, slide: 500 });
      S.freeze(0.1, 0.05);
      S.lightRing(b.x, b.z, 3.4, '#ffd257');
    }
    if (this.once(THEFT.wear)) {
      this.wear();
      S.say('문어가 왕관을 썼어요!', 2.4);
      S.sound.bell();
      S.sound.bloop(6, 240);
    }
    if (this.once(8.4)) S.say('마음에 쏙 드나 봐요', 1.8);
    if (this.once(9.7)) {
      S.push(sin(DOWN) * 26, 26);
      S.fx.splash(b.x, b.z, 1.6);
      S.sound.near();
      S.say('집 쪽으로 밀어 줬어요', 2.2);
    }
    if (T > THEFT.end) this.go('leave');
  }

  // 도중에 떠나도 왕관은 문어의 머리에 있다(하늘에 걸린 채 남지 않게)
  go(state) {
    if (state === 'leave') this.wear();
    super.go(state);
  }

  wear() {
    this.art.crownSlot.add(this.crown);
    this.crown.position.set(0, 0, 0);
    this.crown.quaternion.identity();
    this.crown.scale.setScalar(1);
  }

  crackAt(i) {
    return THEFT.crack + ((i * 5) % 6) * 0.11;
  }

  // 껍질이 깨지고 다리가 드러난다
  crack(i) {
    const p = this.pillar(i);
    for (let k = 0; k < 11; k++) {
      const a = rnd() * TAU;
      const v = spread(1.5, 4);
      this.S.kit.drops.add(p.x + sin(a) * 0.7, spread(0.5, 2.8), p.z + cos(a) * 0.7, sin(a) * v, spread(2, 5), cos(a) * v, spread(0.16, 0.36), 0.9, k % 3 ? '#7d89a6' : '#ffffff');
    }
    this.S.sound.crack();
    this.S.sound.bloop(1, 150 + i * 30);
    this.S.jolt(0.12);
  }

  shells(T) {
    const R = this.rocks;
    R.count = 0;
    for (let i = 0; i < 6; i++) {
      const left = this.crackAt(i) - T;
      if (left <= 0) continue;
      const p = this.pillar(i);
      const up = smooth(0.1 + i * 0.13, 0.7 + i * 0.13, T);
      // 깨지기 직전에 부르르 떤다
      const shake = left < 0.6 ? 0.09 * sin(T * 60 + i) : 0;
      _m.makeRotationFromEuler(_e.set(shake, i * 1.9, shake * 0.7)).setPosition(p.x, mix(-3, 1.35, up), p.z);
      R.setMatrixAt(R.count++, _m);
    }
    R.visible = R.count > 0;
    R.instanceMatrix.needsUpdate = true;
  }

  // i번째 다리가 솟는 자리(월드)
  pillar(i) {
    const a = DOWN + Math.PI + ((i + 0.5) / 6) * TAU;
    return { x: this.o.x + sin(a) * THEFT.ring, z: this.o.z + cos(a) * THEFT.ring, a };
  }

  paint(dt) {
    const T = this.t;
    const t = this.now;
    const A = this.art;
    const { x, z } = this.c;
    const b = this.S.boat;
    this.root.position.set(x, 0, z);
    if (this.state === 'leave') {
      A.poses.rest(-1, 4);
      A.poses.wave(1, t);
      const y = track(T, [[1.4, 0], [3.3, -9.5]]);
      this.root.position.y = Math.min(0, y * 0.5);
      A.setHead(Object.assign(this.H, { y, lean: 0.12 * sin(t * 4), tilt: 0 }));
      this.feel('happy');
      return;
    }
    this.shells(T);
    const down = smooth(6.3, 7.1, T);
    // 다리 여섯: 바위 껍질을 깨고 나와 꿈틀거리고, 왕관을 쓴 뒤에는 제자리로 돌아간다
    if (down < 1) {
      for (let i = 0; i < 6; i++) {
        const p = this.pillar(i);
        // 껍질이 깨지는 순간 쑥 나온다
        const alive = smooth(0, 0.4, T - this.crackAt(i));
        const up = smooth(0, 0.22, T - this.crackAt(i)) * (1 - down);
        const px = p.x - x;
        const pz = p.z - z;
        const sway = alive * sin(t * 4 + i * 1.7) * 0.5;
        const inn = 0.5 * alive;
        A.arm(i, {
          base: new THREE.Vector3(px, -1.4, pz),
          mid: new THREE.Vector3(px + cos(p.a) * sway * 0.4, mix(-1.6, 1.3, up), pz - sin(p.a) * sway * 0.4),
          tip: new THREE.Vector3(px - sin(p.a) * inn + cos(p.a) * sway, mix(-2, 3.4, up), pz - cos(p.a) * inn - sin(p.a) * sway),
          curl: alive * 0.9,
          roll: 0,
          life: alive * 0.6,
          glow: 0,
          ease: alive > 0 ? 22 : 0,
        });
      }
    } else {
      for (let i = 0; i < 6; i++) A.poses.rest(i, 4);
    }
    // 나머지 둘은 머리와 함께 떠오른다
    if (T > 3) for (const i of [6, 7]) A.poses.rest(i, 5);
    else for (const i of [6, 7]) A.arm(i, { base: _v.set(0, -7, 0).clone(), mid: new THREE.Vector3(0.6, -8, 0), tip: new THREE.Vector3(1.2, -9, 0), curl: 0, roll: 0, life: 0, glow: 0, ease: 0 });
    const head = { y: track(T, [[2.7, -10], [3.6, 0.6], [4, 0]]), squash: 1, tilt: -0.16, lean: 0, turn: DOWN };
    // 앞다리 하나가 왕관을 집어 제 머리에 얹는다
    const to = crownSpot(this.g, _v);
    const reach = track(T, [[4.1, 0], [THEFT.take, 1], [THEFT.wear, 1], [6.8, 0]]);
    if (reach > 0) {
      const k = smooth(THEFT.take + 0.05, THEFT.wear, T);
      A.crownSlot.updateWorldMatrix(true, false);
      const slot = A.crownSlot.getWorldPosition(new THREE.Vector3());
      const p = to.lerp(slot, k);
      p.y += 1.6 * sin(k * Math.PI);
      if (T >= THEFT.take && T < THEFT.wear) {
        this.crown.position.copy(p);
        this.crown.rotation.set(0.3 * sin(k * 6), k * 5, 0);
        this.crown.scale.setScalar(mix(0.42, 1, smooth(0.2, 1, k)));
      }
      A.poses.reach(6, p.x - x, p.y + 0.25, p.z - z, reach, 16);
    }
    let mood = T < 4 ? 'open' : T < THEFT.wear ? 'surprised' : 'happy';
    if (T > 3.5 && T < 5) head.tilt = 0.3;
    if (T > THEFT.wear + 0.3 && T < 9.2) {
      // 물에 비친 제 모습을 이리저리 본다
      const q = T - THEFT.wear;
      Object.assign(head, { tilt: -0.2, lean: 0.24 * sin(q * 2.6), turn: DOWN + 0.45 * sin(q * 1.7), squash: 1 + 0.05 * sin(q * 9) });
      if (rnd() < 0.18) {
        A.crownSlot.getWorldPosition(_v);
        this.S.kit.drops.add(_v.x + spread(-0.9, 0.9), _v.y + spread(0, 1), _v.z + 0.6, 0, spread(0.3, 1), 0, spread(0.05, 0.11), 0.7, '#ffe27a', 0);
      }
    }
    if (T > 9.2) {
      // 배 뒤를 톡 친다
      const k = track(T, [[9.2, 0], [9.6, 1], [10.2, 0]]);
      A.poses.reach(6, b.x - x, 0.7, b.z - z - 1.2, k, 16);
      mood = 'happy';
    }
    const e = ease(dt, 8);
    for (const k in head) this.H[k] += (head[k] - this.H[k]) * (T < 0.1 ? 1 : e);
    A.setHead(this.H);
    this.feel(mood);
    // 눈은 왕관을 본다
    if (T > 3.4 && T < THEFT.wear) crownSpot(this.g, this.eye);
  }

  marks(M) {
    if (this.state !== 'rise') return;
    if (this.t > 1.4 && this.t < 3.4) M.put(MARK.glow, this.c.x, this.c.z, { r: 4.6, a: 0.65 * smooth(1.4, 2.4, this.t), c: C.shade });
  }

  frame() {
    const { x, z } = this.c;
    return [[x, z, this.t > 2.4 ? 6.6 : 1, 3], [this.o.x, this.o.z, 0, this.t < 6.4 ? 5.6 : 3]];
  }

  labelAt() {
    return { x: this.c.x, y: 8, z: this.c.z };
  }
}

// ───────────── 함께 다니는 친구들 ─────────────
// 아기 고래는 늘 배 곁에서 헤엄치다가 배를 막아 줄 때 뛰어오른다. 문어 다리는 동그라미가 묶이면 솟아 물고기를 던져 넣고,
// 은비는 그물 줄의 끝을 물고 따라온다
export class Companions {
  constructor(S) {
    this.S = S;
    const n = S.v.friends;
    this.baby = model(S, 'baby');
    const b = S.boat;
    this.at = { x: b.x + 2, z: b.z, h: b.h };
    this.baby.root.scale.setScalar(0.62);
    this.hopT = -1;
    if (n >= 2) this.octo = model(S, 'octo');
    if (n >= 3) {
      this.fish = model(S, 'ribbon');
      this.fish.eyes.mood('happy');
      this.head = { x: b.x, z: b.z + 6, h: Math.PI };
      this.deep = -2;
      this.fish.follow(this.head.x, -0.5, this.head.z, true, new THREE.Vector3(0, 0, 1));
    }
    this.armT = 9;
  }

  // 막아 준다: 배 앞으로 폴짝 뛴다
  guard(x, z) {
    this.hopT = 0;
    this.hit = { x, z };
  }

  // 동그라미가 묶였다: 다리 셋이 둘레에 솟는다
  help(x, z, r) {
    if (!this.octo) return;
    this.armT = 0;
    this.loop = { x, z, r: Math.min(4, r + 0.8) };
  }

  update(dt, t) {
    const S = this.S;
    const v = S.v;
    const b = S.boat;
    const on = v.playing || v.state === 'reveal' || v.state === 'out' || v.state === 'home';
    // 아기 고래
    const A = this.at;
    const B = this.baby;
    B.root.visible = on && !(v.fight && v.fight.baby);
    if (B.root.visible) {
      const side = 2.5;
      const gx = b.x - sin(b.h) * 1.4 + cos(b.h) * side;
      const gz = b.z - cos(b.h) * 1.4 - sin(b.h) * side;
      const e = ease(dt, 3.4);
      const dx = (gx - A.x) * e;
      const dz = (gz - A.z) * e;
      A.x += dx;
      A.z += dz;
      if (Math.hypot(dx, dz) > dt * 0.8) A.h += wrap(Math.atan2(dx, dz) - A.h) * ease(dt, 5);
      let y = -0.18 + 0.12 * sin(t * 2.1);
      let pitch = 0.1 * sin(t * 2.1 + 1);
      if (this.hopT >= 0) {
        this.hopT += dt;
        const u = this.hopT / 0.9;
        if (u < 1) {
          y = 2.6 * 4 * u * (1 - u) - 0.2;
          pitch = -0.7 * cos(u * Math.PI);
          A.x += (this.hit.x - A.x) * ease(dt, 4) * (1 - u);
          A.z += (this.hit.z - A.z) * ease(dt, 4) * (1 - u);
        } else {
          this.hopT = -1;
          S.fx.splash(A.x, A.z, 1.4);
        }
      }
      B.root.position.set(A.x, seaHeight(A.x, A.z) + y, A.z);
      B.root.rotation.set(pitch, A.h, 0, 'YXZ');
      B.tail.rotation.x = 0.4 * sin(t * (4 + b.v * 0.6));
    }
    if (this.octo) this.arms(dt, t);
    if (this.fish) this.ribbon(dt, t, on && v.state !== 'home');
  }

  arms(dt, t) {
    const O = this.octo;
    this.armT += dt;
    const T = this.armT;
    const show = T < 1.5;
    if (show !== O.root.visible) O.root.visible = show;
    if (!show) return;
    const L = this.loop;
    O.root.position.set(L.x, 0, L.z);
    O.crown.visible = false;
    O.setHead({ y: -14, squash: 1, tilt: 0, lean: 0, turn: DOWN });
    const k = track(T, [[0, 0], [0.35, 1], [0.85, 1], [1.4, 0]]);
    const toss = smooth(0.35, 0.7, T);
    for (let i = 0; i < 8; i++) {
      const a = DOWN + Math.PI / 3 + (i / 3) * TAU;
      const up = i < 3 ? k : 0;
      const x = sin(a) * (L.r + 0.5);
      const z = cos(a) * (L.r + 0.5);
      const inn = mix(0.4, 2.2, toss);
      O.arm(i, {
        base: new THREE.Vector3(x, -2, z),
        mid: new THREE.Vector3(x + sin(a) * 0.3, mix(-2.4, 1.5, up), z + cos(a) * 0.3),
        tip: new THREE.Vector3(x - sin(a) * inn, mix(-3, 3, up), z - cos(a) * inn),
        curl: 0.8 - toss,
        roll: 0,
        life: 0.2,
        glow: 0,
        ease: T < dt * 1.5 ? 0 : 18,
      });
    }
    O.update(dt, t);
  }

  ribbon(dt, t, on) {
    const F = this.fish;
    F.root.visible = on;
    if (!on) return;
    const R = this.S.v.rope;
    const b = this.S.boat;
    const p = R.p.length > 12 ? R.p[0] : { x: b.x - sin(b.h) * 8, z: b.z - cos(b.h) * 8 };
    const H = this.head;
    const d = Math.max(0, Math.hypot(p.x - H.x, p.z - H.z) - 2);
    const h = H.h + clamp(wrap(Math.atan2(p.x - H.x, p.z - H.z) - H.h), -2.6 * dt, 2.6 * dt);
    const v = clamp(d * 1.6, 3, 12) * dt;
    H.h = h;
    H.x += sin(h) * v;
    H.z += cos(h) * v;
    F.root.position.set(0, 0, 0);
    F.glow = 0.9;
    // 배 곁을 지날 때는 물속으로 잠긴다: 큰 몸이 배와 떼를 가리지 않게
    let close = 99;
    for (let i = 0; i < 8; i++) close = Math.min(close, Math.hypot(H.x - sin(h) * i * 2.2 - b.x, H.z - cos(h) * i * 2.2 - b.z));
    this.deep += ((close < 6.5 ? -2.1 : -0.35) - this.deep) * ease(dt, 3);
    F.follow(H.x, seaHeight(H.x, H.z) + this.deep, H.z);
    F.update(dt, t);
  }

  marks(M) {
    const A = this.at;
    if (this.baby.root.visible && this.hopT < 0) M.put(MARK.ripple, A.x, A.z, { r: 1.25, w: 0.8, k: 0.82 + 0.05 * sin(this.S.t * 3), a: 0.75, c: C.foam, s: 0.4 });
  }

  dispose() {
    for (const m of [this.baby, this.octo, this.fish]) if (m) m.root.visible = false;
    this.baby.root.scale.setScalar(1);
    if (this.octo) this.octo.crown.visible = true;
  }
}
