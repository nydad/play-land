// 5.0.0 판의 물건 (docs/V5-DIRECTION.md B, I): 울타리, 바위, 흙더미, 소나무 둘, 통나무 더미. 상태는 sim의 s.set이 정하고 여기는 움직임만 그린다.
// 모형은 art/v5-sets.js의 makeSetPiece(kind, state)와 makeLandmark(stage)가 준다. 아직 없으면 여기 소박한 것이 대신 선다.
import * as THREE from 'three';
import { bake, box, cyl, group, rod } from '../art/geo.js';
import { landmarkSpot } from './v5-faces.js';
import { makeV5Prop } from './v5-props.js';

// 판마다 물건이 서는 자리와 비워 둘 둘레 (소품이 비켜 선다: v5-faces.js dress).
export const SET_SPOTS = Object.freeze([null, [{ x: 8, z: -15.4, r: 2.4 }], [{ x: 0, z: -7.2, r: 2.2 }], [{ x: -16, z: -23.6, r: 2.6 }], [{ x: 20, z: -19.6, r: 1.6 }, { x: -17, z: -20.6, r: 1.6 }], [{ x: -0.2, z: -14.6, r: 2.2 }]].map(v => v && Object.freeze(v)));
// 4판의 소나무: 길가에 서 있다가 길을 가로질러 눕는다. 뿌리, 쓰러지는 쪽(길 위의 점).
const PINES = Object.freeze({ E: { x: 20, z: -20.2, tx: 20.2, tz: -14.6 }, W: { x: -17.4, z: -21.2, tx: -17, tz: -15.6 } });
const FALL = 0.95, ROCK = 1.25, LOGS = 5;
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;

// ---- 소박한 대역 ----
const spare = new Map();
function standin(kind, state) {
  // (바위와 소나무와 통나무는 상태가 달라도 한 모형이다. 구운 소품을 두 번 구우면 두 번 커진다.)
  const key = ['rock', 'pines', 'pile', 'log'].includes(kind) ? kind : kind + '/' + state;
  let root = spare.get(key);
  if (!root) {
    root = group();
    if (kind === 'fence') {
      const down = state === 'broken', lean = { crack: 0.08, hit1: 0.2, hit2: 0.42 }[state] ?? 0;
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 0.52, tilt = down ? 1.35 : lean * (1 + 0.5 * Math.sin(i * 2.7)), h = 1.35 + 0.12 * Math.sin(i * 1.9);
        if (down && i % 3 === 1) continue;
        rod(root, i % 2 ? '#7d5c42' : '#8d6b4c', [x, 0, 0], [x + 0.12 * Math.sin(i * 3) * (down ? 5 : 1), h * Math.cos(tilt), h * Math.sin(tilt)], 0.15, 0.12, 6);
      }
      if (!down) for (const y of [0.45, 0.95]) box(root, '#6a4b36', 0, y, y * Math.sin(lean), 3.7, 0.16, 0.12).rotation.z = state === 'whole' ? 0.02 : 0.07;
    } else if (kind === 'rock') {
      const m = makeV5Prop('v5rock', 0); m.scale.set(2.25, 3.2, 2.7); root.add(m);
    } else if (kind === 'mound') {
      const open = state === 'open', k = { still: 0.5, stir: 0.75, crack: 1 }[state] ?? 1.1;
      cyl(root, '#5b4636', 0, 0.3 * k, 0, 0.75 * k, 1.75 * k, 0.6 * k, 9);
      for (let i = 0; i < 7; i++) box(root, i % 2 ? '#6b5341' : '#4d3a2e', 1.45 * k * Math.cos(i * 0.9), 0.15, 1.3 * k * Math.sin(i * 0.9), 0.4, 0.3, 0.35).rotation.y = i;
      if (open) cyl(root, '#120d0c', 0, 0.62 * k, 0.1, 0.62, 0.7, 0.03, 12);
    } else if (kind === 'pines') {
      const m = makeV5Prop('v5tall', 2); m.scale.set(1.35, 1.35, 1.35); root.add(m);
    } else if (kind === 'pile') {
      for (let i = 0; i < 6; i++) { const row = i < 3 ? 0 : i < 5 ? 1 : 2, n = i - [0, 3, 5][row]; rod(root, i % 2 ? '#7a5a42' : '#8a6a4c', [-1.5, 0.3 + row * 0.5, (n - (2 - row) / 2) * 0.62], [1.5, 0.3 + row * 0.5, (n - (2 - row) / 2) * 0.62], 0.31, 0.29, 8); }
      for (const x of [-0.9, 0.9]) box(root, '#c9b083', x, 0.75, 0, 0.08, 1.45, 1.62);
    } else rod(root, '#8a6a4c', [-1.5, 0, 0], [1.5, 0, 0], 0.31, 0.29, 8);
    bake(root);
    spare.set(key, root);
  }
  return { root: root.clone(), parts: {}, update: null };
}
function plainMark(stage) {
  const root = group(), stone = ['#8d8a83', '#77756f'];
  for (let i = 0; i < 6; i++) box(root, stone[i % 2], 0.06 * Math.sin(i * 2), 0.32 + i * 0.6, 0, 1.3 - i * 0.12, 0.58, 1.2 - i * 0.12).rotation.y = i * 0.3;
  if (stage === 4) for (const x of [-1.5, 1.45]) box(root, stone[1], x, 1.3, 0.2, 0.7, 2.6, 0.5).rotation.z = 0.06 * Math.sign(x);
  return { root: bake(root), parts: {}, update: null };
}

export class SetPieces {
  constructor({ assets, batches, terrain, fx, feel }) {
    Object.assign(this, { assets, batches, terrain, fx, feel });
    this.pieces = [];
    this.logs = [];
    this.mark = null;
    this.kind = this.state = this.side = null;
    this.age = 0;
    this.roll = { x: 0, z: 0, turn: 0, yaw: 0, live: false };
    this.param = {};
  }
  clear() {
    for (const p of this.pieces) this.batches.remove(p.rec);
    for (const l of this.logs) this.batches.remove(l);
    if (this.mark) this.batches.remove(this.mark.rec);
    this.pieces.length = this.logs.length = 0;
    this.mark = null;
    this.kind = this.state = this.side = null;
    this.roll.live = false;
  }
  reset(s, stage) {
    this.clear();
    this.stage = stage;
    const spot = landmarkSpot(this.terrain.map, stage), rig = this.assets.optional('makeLandmark', stage) ?? plainMark(stage);
    rig.root.position.set(spot.x, 0, spot.z);
    this.mark = { rig, spot, rec: this.batches.attach(rig, 'prop/landmark/' + stage) };
    if (s.set) this.set(s.set, true);
  }
  // 물건 하나를 상태에 맞는 모형으로 세운다. wrap은 구르고 쓰러지는 축이다.
  stand(state, at, lift = 0) {
    const rig = this.assets.optional('makeSetPiece', this.kind, state) ?? standin(this.kind, state), wrap = new THREE.Group();
    wrap.add(rig.root);
    rig.root.position.y -= lift;
    wrap.position.set(at.x, this.terrain.height(at.x, at.z) + lift, at.z);
    wrap.rotation.y = at.yaw ?? 0;
    const piece = { rig, wrap, at, lift, rec: this.batches.attach({ root: wrap, parts: rig.parts }, 'set/' + this.kind + '/' + state) };
    this.pieces.push(piece);
    return piece;
  }
  // sim의 s.set을 그대로 받는다. quiet: 되살린 판이라 흔들림 없이 그 모습으로 선다.
  set(row, quiet = false) {
    if (this.kind === row.kind && this.state === row.state && this.side === (row.side ?? null)) return false;
    const was = this.state;
    this.kind = row.kind; this.state = row.state; this.side = row.side ?? null;
    this.age = quiet ? 99 : 0;
    this.spot = this.place(row);
    if (row.kind === 'pines') {
      if (!this.pieces.length) for (const side of ['E', 'W']) { const at = PINES[side], p = this.stand('standing', { x: at.x, z: at.z }); p.side = side; p.axis = new THREE.Vector3(at.tz - at.z, 0, -(at.tx - at.x)).normalize(); p.angle = 0.13; p.home = at; }
      return true;
    }
    if (row.state === 'gone') {
      for (const p of this.pieces) this.batches.remove(p.rec);
      this.pieces.length = 0;
      if (quiet || !this.roll.live) this.stopRoll(quiet);
      return true;
    }
    if (row.state === 'rolling') { this.startRoll(row); return true; }
    if (was && this.pieces.length && (row.kind === 'rock' || row.kind === 'pile')) return true; // 잠김과 풀림은 같은 모형이다
    for (const p of this.pieces) this.batches.remove(p.rec);
    this.pieces.length = 0;
    this.stand(row.state, this.spot);
    return true;
  }
  // 울타리는 첫 굽이가 아니라 굽이 너머 옛길 어귀에 서고 그 길을 막아선다.
  place(row) {
    const x = row.x ?? SET_SPOTS[this.stage][0].x, z = row.z ?? SET_SPOTS[this.stage][0].z;
    if (row.kind !== 'fence') return { x, z };
    const road = this.terrain.routes.get(this.terrain.lateRoads?.[0])?.points, a = road?.[0], b = road?.[1];
    if (!a || !b) return Math.hypot(x - 8, z + 17) < 0.6 ? { x: 8, z: -15.4 } : { x, z };
    const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / n, uz = (b[1] - a[1]) / n;
    return { x: a[0] + ux * 1.6, z: a[1] + uz * 1.6, yaw: Math.atan2(ux, uz) };
  }
  startRoll(row) {
    const r = this.roll;
    r.live = true; r.turn = 0; r.x = this.spot.x; r.z = this.spot.z; r.dust = 0; r.yaw = null;
    for (const p of this.pieces) this.batches.remove(p.rec);
    this.pieces.length = 0;
    if (row.kind === 'rock') this.stand('rolling', this.spot, ROCK * 0.62);
    else {
      this.kind = 'log';
      for (let i = 0; i < LOGS; i++) { const p = this.stand('rolling', this.spot, 0.3); p.lag = i; this.logs.push(p.rec); }
      this.kind = row.kind;
    }
  }
  stopRoll(quiet) {
    const r = this.roll;
    if (r.live && !quiet) { this.fx.burst('dust', r.x, 0.3, r.z, 14, 0xb79a76, 2.4, true); this.fx.burst('plank', r.x, 0.4, r.z, 6, 0x8a6a4c, 2.2, true); }
    r.live = false;
    for (const p of this.pieces) this.batches.remove(p.rec);
    this.pieces.length = this.logs.length = 0;
  }
  // win: 이긴 뒤 흐른 초 (명물이 답한다), 아니면 -1.
  update(s, dt, clock, win = -1) {
    const fx = this.fx, p = this.param, motion = this.feel.motion;
    this.age += dt;
    p.t = clock; p.dt = dt; p.state = this.state; p.side = this.side; p.age = this.age; p.motion = motion; p.win = win;
    if (this.mark) {
      const { rig, spot, rec } = this.mark;
      if (rig.update) rig.update(p);
      else if (win >= 0) rig.root.rotation.z = 0.05 * Math.sin(win * 9) * Math.max(0, 1 - win / 1.4) * motion;
      if (rig.update || (win >= 0 && win < 1.6)) this.batches.sync(rec);
      if (this.stage === 2) for (let i = 0; i < 4; i++) { const u = (clock * 0.16 + i / 4) % 1; fx.cloud(spot.x + 2.6 * u * u + 0.15 * Math.sin(clock + i), 5 + 3.2 * u, spot.z, 0.16 + 0.5 * u, 0xb9a694, Math.min(1, u * 8) * 0.4 * (1 - u)); }
    }
    if (!this.kind) return;
    const at = this.spot;
    if (this.kind === 'pines') this.pines(dt, clock);
    else if (this.state === 'rolling') this.rolling(s.set?.roll, dt);
    else for (const piece of this.pieces) {
      const w = piece.wrap;
      let shake = 0;
      if (this.kind === 'fence' && this.age < 0.5 && this.state !== 'whole') shake = 0.16 * (1 - this.age / 0.5) * Math.sin(this.age * 60);
      if (this.kind === 'mound' && (this.state === 'stir' || this.state === 'crack')) shake = 0.03 * Math.sin(clock * 31) * (0.5 + 0.5 * Math.sin(clock * 1.7));
      w.rotation.x = shake * motion;
      w.position.x = at.x + (this.kind === 'mound' ? shake * 0.6 * motion : 0);
      if (piece.rig.update || shake || piece.moved) { piece.rig.update?.(p); this.batches.sync(piece.rec); }
      piece.moved = !!shake;
      if (this.kind === 'mound' && shake && dt > 0 && Math.floor(clock * 1.6) !== Math.floor((clock - dt) * 1.6)) fx.burst('dust', at.x, 0.5, at.z, 3, 0x9a7b5d, 1.2);
    }
    // 굴릴 수 있다: 밑동을 도는 놋쇠 한 줄.
    if (this.state === 'ready') fx.mark(at.x, 0.07, at.z, (this.kind === 'pile' ? 2.05 : 1.75) + 0.05 * Math.sin(clock * 3) * motion, 0xffcf6e, 0.6 + 0.2 * Math.sin(clock * 3), 0.93);
  }
  rolling(roll, dt) {
    const r = this.roll;
    if (!r.live) return;
    const nx = roll?.x ?? r.x, nz = roll?.z ?? r.z, dx = nx - r.x, dz = nz - r.z, step = Math.hypot(dx, dz);
    if (step > 1e-4) { r.yaw = Math.atan2(dx, dz); r.turn += step / (this.kind === 'pile' ? 0.3 : ROCK * 0.62); }
    r.x = nx; r.z = nz;
    const yaw = r.yaw ?? 0, g = this.terrain.height(nx, nz);
    for (const p of this.pieces) {
      const lag = p.lag ?? 0, back = lag * 0.75, hop = 0.1 * Math.abs(Math.sin(r.turn * 0.7 + lag * 1.7)) * this.feel.motion;
      p.wrap.position.set(nx - back * Math.sin(yaw) + (p.lag === undefined ? 0 : 0.22 * Math.sin(lag * 2.4)) * Math.cos(yaw), g + p.lift + hop, nz - back * Math.cos(yaw));
      p.wrap.rotation.set(r.turn + lag * 0.8, yaw + (p.lag === undefined ? 0 : 0.14 * Math.sin(lag * 3.1)), 0, 'YXZ');
      this.batches.sync(p.rec);
    }
    if ((r.dust -= dt) <= 0) {
      r.dust = 0.05;
      this.fx.particle('dust', nx - 0.9 * Math.sin(yaw), g + 0.15, nz - 0.9 * Math.cos(yaw), (Math.random() - 0.5) * 1.4, 0.6, (Math.random() - 0.5) * 1.4, 0xb79a76, 0.42, 0.7, -0.6);
      this.fx.mark(nx, g + 0.05, nz, 1.5, 0x2a1a14, 0.5, 0);
    }
  }
  pines(dt, clock) {
    const motion = this.feel.motion;
    for (const p of this.pieces) {
      const mine = this.side === p.side, felled = mine && (this.state === 'felled' || this.state === 'creak'), gone = mine && this.state === 'cleared';
      const u = clamp(this.age / FALL), before = p.angle;
      if (felled) {
        // 버티다 넘어가고, 땅에 닿아 한 번 튄다.
        const down = u ** 3, bounce = this.age > FALL ? 0.1 * Math.exp(-(this.age - FALL) * 7) * Math.abs(Math.sin((this.age - FALL) * 13)) : 0;
        p.angle = this.state === 'creak' ? 1.5 + 0.02 * Math.sin(clock * 24) * motion : 0.13 + 1.37 * down - bounce;
        if (this.state === 'felled' && before < 1.4 && p.angle >= 1.4) { const a = p.home; for (let i = 1; i <= 4; i++) { const k = i / 4.4; this.fx.burst('dust', a.x + (a.tx - a.x) * k, 0.2, a.z + (a.tz - a.z) * k, 6, 0x9aa0a4, 1.9, true); } this.feel.bump(0.3); }
      } else if (gone) p.wrap.position.y = -1.6 * clamp(this.age / 1.1) ** 2;
      else p.angle = 0.13 + (this.state === 'choose' ? 0.025 * Math.sin(clock * 5 + (mine ? 1 : 0)) * motion : 0);
      if (p.angle !== before || gone) {
        p.wrap.quaternion.setFromAxisAngle(p.axis, p.angle);
        if (gone && this.age > 1.1) p.wrap.visible = false;
        this.batches.sync(p.rec);
      } else if (p.drawn === undefined) { p.wrap.quaternion.setFromAxisAngle(p.axis, p.angle); this.batches.sync(p.rec); }
      p.drawn = true;
      if (this.state === 'choose') this.fx.mark(p.home.x, 0.07, p.home.z, 1.1 + 0.05 * Math.sin(clock * 3), 0xffcf6e, 0.7, 0.9);
    }
  }
}
