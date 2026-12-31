// 5.0.0 판의 물건 (docs/V5-DIRECTION.md B, I): 울타리, 바위, 흙더미, 소나무 둘, 통나무 더미. 상태는 sim의 s.set이 정한다.
// 모형은 art/v5-sets.js의 makeSetPiece(kind)와 makeLandmark(stage)다. 한 모형이 제 상태를 모두 안다: 흔들리고 구르고 쓰러지는 것은 모형이 하고,
// 여기는 자리와 상태와 흐른 시간과 구른 거리만 알려 주고 먼지와 바닥 표시를 얹는다.
import { landmarkSpot } from './v5-faces.js';

// 판마다 물건이 서는 자리와 비워 둘 둘레 (소품이 비켜 선다: v5-faces.js dress). 소나무는 밑동의 자리다.
export const SET_SPOTS = Object.freeze([null, [{ x: 8, z: -15.4, r: 3.4 }], [{ x: 0, z: -7.2, r: 3.4 }], [{ x: -16, z: -23.6, r: 3.6 }], [{ x: 20, z: -20, r: 3 }, { x: -14.9, z: -20.1, r: 3 }], [{ x: -0.2, z: -14.6, r: 3.4 }]].map(v => v && Object.freeze(v)));
// 4판의 소나무: 모형의 뿌리는 막을 길의 한가운데고, 나무는 그 뒤 3m에 섰다가 길을 가로질러 눕는다.
const PINES = Object.freeze({ E: { x: 20, z: -17, yaw: 0 }, W: { x: -17, z: -18, yaw: -Math.PI / 4 } });
const BACK = 3, FALL = 0.95, SETTLED = 2.4;
// 상태가 바뀌고도 이만큼은 모형이 움직인다 (초). 늘 숨 쉬는 상태는 여기 없다.
const ALIVE = new Set(['ready', 'rolling', 'stir', 'crack', 'open', 'choose', 'creak']);

// 판 내내 닫힌 터 (plot.shut)의 모습: 밤에 무너진 터, 바뀐 판에서 나무가 쓰러진 터. 모르는 까닭은 쓰러진 나무로 보인다. 판의 물건이 깔고 앉은 터(SET_KINDS)는 그 물건이 보여 준다.
export const SHUT_LOOK = Object.freeze({ night: 'ruin', vary: 'windfall' });
export const SET_KINDS = new Set(['fence', 'rock', 'mound', 'pines', 'pile']);

export class SetPieces {
  constructor({ assets, batches, terrain, fx, feel, warm }) {
    Object.assign(this, { assets, batches, terrain, fx, feel, warm });
    this.pieces = [];
    this.mark = this.spot = null;
    this.kind = this.state = this.side = null;
    this.age = this.dist = this.shake = 0;
    this.roll = { x: 0, z: 0, live: false, dust: 0 };
    this.param = {};
  }
  clear() {
    for (const p of this.pieces) this.batches.remove(p.rec);
    if (this.mark) this.batches.remove(this.mark.rec);
    this.pieces.length = 0;
    this.mark = null;
    this.kind = this.state = this.side = null;
    this.dist = this.shake = 0;
    this.roll.live = false;
  }
  reset(s, stage) {
    this.clear();
    this.stage = stage;
    // 5판의 명물은 곳간을 두른 말뚝담과 화로이고, 타는 건초가 같은 모형 안에서 그 자리에 있다.
    const spot = landmarkSpot(this.terrain.map, stage), rig = this.assets.rig('makeLandmark', stage), at = stage === 5 ? s.barn : spot;
    rig.root.position.set(at.x, 0, at.z);
    rig.root.rotation.y = rig.yaw ?? 0;
    this.mark = { rig, spot, smoke: rig.parts?.smoke ?? null, rec: this.batches.attach(rig, 'prop/landmark/' + stage) };
    if (s.set) this.set(s.set, true);
  }
  stand(at) {
    const key = 'set5/' + this.kind, rec = this.warm?.take(key) ?? this.batches.attach(this.assets.rig('makeSetPiece', this.kind), key), root = rec.rig.root;
    root.position.set(at.x, this.terrain.height(at.x, at.z), at.z);
    root.rotation.y = at.yaw ?? 0;
    const piece = { rig: rec.rig, rec, at, still: false };
    this.pieces.push(piece);
    return piece;
  }
  // sim의 s.set을 그대로 받는다. quiet: 되살린 판이라 흔들림 없이 그 모습으로 선다.
  set(row, quiet = false) {
    if (this.kind === row.kind && this.state === row.state && this.side === (row.side ?? null)) return false;
    if (this.kind !== row.kind) { for (const p of this.pieces) this.batches.remove(p.rec); this.pieces.length = 0; }
    this.kind = row.kind; this.state = row.state; this.side = row.side ?? null;
    this.age = quiet ? 99 : 0;
    if (!this.pieces.length) {
      if (row.kind === 'pines') for (const side of ['E', 'W']) this.stand(PINES[side]).side = side;
      else this.stand(this.place(row));
    }
    const own = this.pieces.find(p => p.side === this.side) ?? this.pieces[0];
    this.spot = own.at;
    for (const p of this.pieces) p.still = false;
    if (row.state === 'rolling') { this.dist = 0; Object.assign(this.roll, { live: true, x: this.spot.x, z: this.spot.z, dust: 0 }); }
    else if (this.roll.live) {
      this.roll.live = false;
      const r = this.roll;
      if (!quiet) { this.fx.burst('dust', r.x, 0.3, r.z, 14, 0xb79a76, 2.4, true); if (row.kind === 'pile') this.fx.burst('plank', r.x, 0.4, r.z, 6, 0x8a6a4c, 2.2, true); }
    }
    return true;
  }
  // 울타리는 옛길 어귀에 서서 그 길을 막아선다 (뒤에서 받고 파편은 앞으로 튄다). 바위는 북쪽으로, 더미는 남쪽으로 구른다.
  place(row) {
    const x = row.x ?? SET_SPOTS[this.stage][0].x, z = row.z ?? SET_SPOTS[this.stage][0].z;
    if (row.kind === 'rock') return { x, z, yaw: Math.PI };
    if (row.kind !== 'fence') return { x, z, yaw: 0 };
    // 옛길이 (x, z)에서 꺾여 나가는 쪽으로 1.6m 들어간 자리.
    const road = this.terrain.routes.get(this.terrain.lateRoads?.[0])?.points ?? [], i = road.findIndex(p => Math.hypot(p[0] - x, p[1] - z) < 0.6), a = road[i], b = road[i + 1];
    if (!a || !b) return { x, z: z + 1.6, yaw: 0 };
    const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / n, uz = (b[1] - a[1]) / n;
    return { x: a[0] + ux * 1.6, z: a[1] + uz * 1.6, yaw: Math.atan2(ux, uz) };
  }
  // win: 이긴 뒤 흐른 초 (명물이 답한다), 아니면 -1.
  update(s, dt, clock, win = -1) {
    const fx = this.fx, p = this.param, motion = this.feel.motion, was = this.age;
    this.age += dt;
    p.t = clock; p.win = win >= 0 ? win : undefined;
    if (this.mark) {
      const { rig, spot, rec, smoke } = this.mark;
      rig.update(p);
      this.batches.sync(rec);
      // 봉화대의 실연기, 그루터기의 실오라기.
      if (smoke && this.stage <= 2) {
        const x = spot.x + smoke.position.x, y = smoke.position.y, z = spot.z + smoke.position.z, tall = this.stage === 2 ? 1 : 0.6;
        for (let i = 0; i < 4; i++) { const u = (clock * 0.16 + i / 4) % 1; fx.cloud(x + 2.6 * u * u * tall + 0.15 * Math.sin(clock + i), y + 3.2 * u * tall, z, (0.16 + 0.5 * u) * tall, 0xb9a694, Math.min(1, u * 8) * 0.4 * (1 - u) * tall); }
      }
    }
    if (!this.kind) return;
    if (this.roll.live) this.rolling(s.set?.roll, dt);
    p.age = this.age; p.dist = this.dist; p.shake = this.shake * motion;
    for (const piece of this.pieces) {
      const mine = piece.side === undefined || piece.side === this.side;
      p.state = mine || this.state === 'choose' ? this.state : 'standing';
      const alive = this.age < SETTLED || ALIVE.has(p.state) || p.shake > 0;
      if (!alive && piece.still) continue;
      piece.rig.update(p);
      this.batches.sync(piece.rec);
      piece.still = !alive;
      if (this.state === 'choose') { const a = piece.at; fx.mark(a.x - BACK * Math.sin(a.yaw), 0.07, a.z - BACK * Math.cos(a.yaw), 1.2 + 0.05 * Math.sin(clock * 3) * motion, 0xffcf6e, 0.7, 0.92); }
    }
    const at = this.spot;
    // 나무가 땅에 닿는 순간: 눕는 길이를 따라 먼지가 인다.
    if (this.state === 'felled' && was < FALL && this.age >= FALL) {
      for (let i = 0; i < 5; i++) { const k = -1.8 + i * 1.5; fx.burst('dust', at.x + k * Math.sin(at.yaw), 0.2, at.z + k * Math.cos(at.yaw), 6, 0x9aa0a4, 1.9, true); }
      this.feel.bump(0.36);
    }
    if (this.kind === 'mound' && ALIVE.has(this.state) && dt > 0 && Math.floor(clock * 1.6) !== Math.floor((clock - dt) * 1.6)) fx.burst('dust', at.x, 0.5, at.z, this.state === 'stir' ? 1 : 3, 0x9a7b5d, 1.2);
    // 굴릴 수 있다: 밑동을 도는 놋쇠 한 줄.
    if (this.state === 'ready') fx.mark(at.x, 0.07, at.z, (this.kind === 'pile' ? 2.15 : 1.95) + 0.05 * Math.sin(clock * 3) * motion, 0xffcf6e, 0.6 + 0.2 * Math.sin(clock * 3), 0.94);
  }
  // 구른 거리만 잰다: 모형이 제 자리에서 앞으로 굴려 보낸다.
  rolling(roll, dt) {
    const r = this.roll, x = roll?.x ?? r.x, z = roll?.z ?? r.z, step = Math.hypot(x - r.x, z - r.z);
    this.dist += step;
    r.x = x; r.z = z;
    if (dt > 0 && step > 0 && (r.dust -= dt) <= 0) {
      const y = this.terrain.height(x, z), sin = Math.sin(this.spot.yaw), cos = Math.cos(this.spot.yaw);
      r.dust = 0.05;
      this.fx.particle('dust', x - 1.2 * sin + (Math.random() - 0.5) * 1.6, y + 0.15, z - 1.2 * cos, (Math.random() - 0.5) * 1.4, 0.6, (Math.random() - 0.5) * 1.4, 0xb79a76, 0.42, 0.7, -0.6);
    }
  }
}
