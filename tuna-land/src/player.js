// 플레이어: 파란 파카에 빨간 비니를 쓴 캠프 주인.
// 스테이크는 품에 탑으로 안고(썰매를 사면 썰매에 싣고 끈다), 돈은 품이 비어 있을 때 돈 탑으로 안는다.
import * as THREE from 'three';
import { DECK_Y, ECON, LAYOUT, CAMERA, inZone } from './config.js';
import { Stack, layouts } from './stack.js';
import { STEAK_H, BILL } from './art/items.js';
import { makeSled } from './art/props.js';
import { makeRope } from './models.js';

const _p = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
// 탑이 카메라 방향에서 이 각도(라디안) 안으로 들어오면 옆으로 돌려 든다
const SIDE_FROM = 1.62;
// 품에 안는 돈다발 수의 끝. 더 높으면 주인공이 돈 탑에 가려 보이지 않는다
const CASH_SHOWN = 8;

// 빈 썰매 타기(game.fun): 빈손으로 곧게 달리면 썰매에 폴짝 올라 미끄러지고, 오래 달리면 눈보라가 금빛이 된다.
// 손맛으로 고른 값이라 여기 모아 둔다(초, m, 라디안)
const RIDE = {
  after: 0.35, // 스틱을 거의 끝까지 밀고 곧게 달린 시간
  straight: 0.7, // 이만큼 꺾으면 곧은 달리기를 처음부터 센다
  ahead: 0.6, // 올라타려면 이만큼 달릴 앞길이 비어 있어야 한다. 짧으면 오르자마자 내려 깜빡임으로 보인다
  k1: 1.2, // 걸음 배율. goldAt초를 타면 k2
  k2: 1.35,
  goldAt: 1.5,
  cheer: 20, // 금빛에 두 팔을 드는 것은 이만큼 쉬었다가
  slow: 0.3, // 이만큼 뒤에 일터에 닿으면 걷는 빠르기로 줄인다: 서려던 칸에 걸을 때처럼 선다
  off: 2.1, // 달리던 쪽에서 스틱을 이보다 꺾으면 내린다
  grace: 0.15, // 손을 떼거나 부딪혀 멈춰도 이만큼은 버틴다(손가락을 고쳐 대는 틈)
  rest: 0.4, // 내린 뒤 다시 오르기까지
  blend: 0.22, // 오르내리는 시간
  hop: 0.4, // 오르내릴 때 폴짝 뛰는 높이
  up: 0.25, // 썰매 바닥 높이
  lean: -0.2, // 뒤로 젖히는 몸
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// 쌓은 탑이 움직임에 한 박자 늦게 따라오며 휘청이게 하는 스프링(탑 전체를 비스듬히 민다)
export class Lean {
  constructor(group) {
    this.group = group;
    this.base = group.position.clone();
    group.matrixAutoUpdate = false;
    this.x = 0;
    this.z = 0;
    this.vx = 0;
    this.vz = 0;
    this.phi = 0; // 받침을 몸 둘레로 돌린 각(0 = 정면, ± = 옆구리)
    this.push = 0; // 옆으로 돌렸을 때 몸에서 더 떼는 비율(탑과 몸이 겹치지 않게)
    this.apply(0);
  }

  // tx, tz: 목표 기울기(높이 1당 밀리는 거리)
  update(dt, tx, tz, bob = 0) {
    const k = 60;
    const c = 9;
    this.vx += ((tx - this.x) * k - this.vx * c) * dt;
    this.vz += ((tz - this.z) * k - this.vz * c) * dt;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.apply(bob);
  }

  apply(bob) {
    const b = this.base;
    const c = Math.cos(this.phi);
    const s = Math.sin(this.phi);
    const r = 1 + this.push * Math.min(1, Math.abs(this.phi) / 1.2);
    // x' = x + sx·y, z' = z + sz·y (층은 수평을 유지한 채 위로 갈수록 밀린다).
    // phi만큼 몸 둘레로 돌린 자리에 놓되, 기울기는 몸 기준 방향 그대로 둔다.
    this.group.matrix.set(c, this.x, s, (b.x * c + b.z * s) * r, 0, 1, 0, b.y + bob, -s, this.z, c, (-b.x * s + b.z * c) * r, 0, 0, 0, 1);
    this.group.matrixWorldNeedsUpdate = true;
  }
}

export class Player {
  constructor(game) {
    this.game = game;
    this.avatar = game.people.makePlayer();
    this.root = this.avatar.root;
    this.x = LAYOUT.playerStart[0];
    this.z = LAYOUT.playerStart[1];
    this.root.position.set(this.x, DECK_Y, this.z);
    game.scene.add(this.root);
    this.carry = new Stack(game, this.avatar.carry, layouts.tower(STEAK_H), ECON.carry);
    // 품은 칸으로 센다(ECON.core.carry.slots가 빈 표라 모든 종류가 1칸). 섞어 싣기(mixed)는 화물 썰매·쾌속 썰매를 사면 켜진다(game.applyUnlock).
    this.carry.slots = ECON.core.carry.slots;
    this.armLean = new Lean(this.avatar.carry);
    this.armLean.push = 0.3;
    this.vx = 0;
    this.vz = 0;
    this.yaw = Math.PI;
    this.prevYaw = Math.PI;
    this.speedMult = 1;
    this.radius = 0.38;
    this.faceT = 0;
    this.faceYaw = 0;
    this.dustT = 0;
    this.speed = 0;
    this.sled = null;
    this.sledLean = null;
    this.rope = null;
    // 돈 탑: 품이 비어 있을 때 가진 돈만큼 안고 다닌다(돈이 눈에 보이게)
    this.cash = new Stack(game, this.avatar.carry, (i) => [Math.sin(i * 5.3) * 0.012, i * BILL.h * 1.02 - STEAK_H / 2 + BILL.h / 2, -0.14, 0, (i % 2 ? 0.08 : -0.06) + Math.sin(i * 7.1) * 0.04, 0], 24);
    this.cashT = 0;
    this.side = 1;
    // 썰매 타기: 탔나, 탄 시간, 걸음 배율(1 = 걷기), 몸이 썰매에 오른 정도(0~1), 곧게 달린 시간과 그 방향, 멈춘 시간
    this.rideOn = false;
    this.rideT = 0;
    this.rideK = 1;
    this.ridePose = 0;
    this.runT = 0;
    this.runYaw = 0;
    this.lostT = 0;
    this.plumeT = 0;
    this.cheerT = 0;
  }

  // 카메라를 마주 보고 걸으면 품에 든 탑이 캐릭터를 통째로 가린다.
  // 그럴 때는 탑을 옆구리 쪽으로 돌려 들어, 화면에서 탑이 캐릭터 옆에 서게 한다.
  carryAngle() {
    const rel = Math.atan2(Math.sin(CAMERA.yaw - this.yaw), Math.cos(CAMERA.yaw - this.yaw)); // 0 = 카메라를 정면으로 본다
    const a = Math.abs(rel);
    if (a >= SIDE_FROM) return 0;
    // 어느 쪽 옆구리로 돌릴지: 가까운 쪽, 한번 정하면 반대쪽으로 꽤 돌 때까지 유지한다
    if (a > 0.45) this.side = rel >= 0 ? 1 : -1;
    return rel - this.side * SIDE_FROM;
  }

  // 스테이크가 품에 있나(썰매에 실었으면 품은 빈다)
  get armsFull() {
    return !this.sled && this.carry.count > 0;
  }

  syncCash(dt) {
    const g = this.game;
    const target = this.armsFull || g.money <= 0 ? 0 : Math.min(CASH_SHOWN, Math.ceil(g.money / 50));
    this.cashT -= dt;
    if (this.cashT > 0) return;
    if (this.cash.count < target) {
      const b = g.pools.cash(0);
      this.avatar.carry.add(b);
      b.position.set(0, this.cash.count * BILL.h + 0.5, -0.14);
      b.scale.setScalar(0.3);
      this.cash.add(b, { dur: 0.14, arc: 0.1 });
      this.cashT = 0.025;
    } else if (this.cash.count > target) {
      g.pools.release(this.cash.take());
      this.cashT = this.armsFull ? 0.008 : 0.025;
    }
  }

  setCapacity(n) {
    this.carry.capacity = n;
  }

  // 썰매(운반 업그레이드): 뒤에 끌고 다니며 스테이크 탑을 싣는다
  // size: 0 썰매, 1 대형 썰매(true), 2 화물 썰매
  setSled(size) {
    const g = this.game;
    const lv = size === true ? 1 : size === false ? 0 : size;
    const big = lv >= 1;
    const fresh = !this.sled;
    if (this.sled) this.sled.removeFromParent();
    this.sled = makeSled(lv);
    this.sledDist = lv >= 2 ? 2.0 : big ? 1.75 : 1.45;
    this.sledLen = lv >= 2 ? 2.25 : big ? 1.7 : 1.15;
    // 탈 때 썰매 가운데가 발 뒤로 물러나는 거리: 긴 썰매의 앞머리가 앞의 설비를 뚫지 않게 앞쪽에 선다
    this.standDist = lv >= 2 ? 0.6 : big ? 0.4 : 0.2;
    if (fresh) this.sledPos = new THREE.Vector3(this.x - Math.sin(this.yaw) * this.sledDist, DECK_Y, this.z - Math.cos(this.yaw) * this.sledDist);
    this.sled.position.copy(this.sledPos);
    g.scene.add(this.sled);
    const anchor = this.sled.userData.anchor;
    anchor.position.set(0, 0.245 + STEAK_H / 2, big ? 0 : -0.02);
    this.sledLean = new Lean(anchor);
    // 화물 썰매는 탑 셋, 큰 썰매는 두 개(앞뒤), 작은 썰매는 하나. 쾌속 썰매(3단계)는 탑 셋을 더 높이
    this.carry.layout =
      lv >= 2
        ? layouts.towers(1, 3, 0, 0.62, STEAK_H, Math.ceil(Math.max(ECON.carryBag3, this.carry.capacity) / 3), Math.PI)
        : big
          ? layouts.towers(1, 2, 0, 0.8, STEAK_H, Math.ceil(ECON.carryBag2 / 2), Math.PI)
          : layouts.tower(STEAK_H);
    this.carry.reparent(anchor);
    if (!this.rope) {
      this.rope = makeRope('#e6d3a1', 0.022);
      g.scene.add(this.rope);
    }
    g.popIn(this.sled);
  }

  setBoots() {
    this.boots = true;
    // 쾌속 썰매(3단계)를 먼저 산 판(불러온 순서 등)이면 그 배율도 곱한다. 없으면 털장화 배율만 쓴다.
    this.speedMult = this.dogSpeed ? ECON.bootsMult * this.dogSpeed : ECON.bootsMult;
  }

  // 3단계 쾌속 썰매: 털장화와 곱해 더 빨리 달린다
  setDogSpeed() {
    this.dogSpeed = ECON.kingdom.dogSpeed;
    this.speedMult = (this.boots ? ECON.bootsMult : 1) * this.dogSpeed;
  }

  faceTo(x, z) {
    this.faceYaw = Math.atan2(x - this.x, z - this.z);
    this.faceT = 0.3;
  }

  // 썰매를 끄는 거리: 탈 때는 줄어서 썰매가 발밑까지 딸려 온다
  get pull() {
    return this.sledDist + (this.standDist - this.sledDist) * this.ridePose;
  }

  // 썰매는 수레처럼 끌려온다: 플레이어와의 거리를 유지하며 플레이어 쪽을 본다.
  // 설비나 탑을 뚫고 지나가지 않게 플레이어처럼 장애물에 막힌다(막히면 줄이 잠깐 늘어난다).
  updateSled(snap = false) {
    if (!this.sled) return;
    if (snap) {
      this.rideOn = false;
      this.rideK = 1;
      this.runT = 0;
      this.setRidePose(0);
    }
    const s = this.sledPos;
    let dx = this.x - s.x;
    let dz = this.z - s.z;
    let d = Math.hypot(dx, dz);
    if (snap || d < 1e-3 || d > this.sledDist * 2.6) {
      dx = Math.sin(this.yaw);
      dz = Math.cos(this.yaw);
      d = 1;
      snap = true;
    }
    dx /= d;
    dz /= d;
    let tx = this.x - dx * this.pull;
    let tz = this.z - dz * this.pull;
    if (!snap) [tx, tz] = this.game.collide(s.x, s.z, tx, tz, 0.4);
    else if (!this.game.walkable(tx, tz, 0.4)) {
      // 바로 뒤가 막혔으면(울타리 밖, 설비 속) 빈 쪽을 찾아 놓는다
      const a0 = Math.atan2(-dx, -dz);
      for (let i = 1; i < 8; i++) {
        const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 4);
        const cx = this.x + Math.sin(a) * this.sledDist;
        const cz = this.z + Math.cos(a) * this.sledDist;
        if (this.game.walkable(cx, cz, 0.4)) {
          tx = cx;
          tz = cz;
          break;
        }
      }
    }
    s.set(tx, DECK_Y, tz);
    this.sled.position.copy(s);
    let fx = this.x - tx;
    let fz = this.z - tz;
    const fl = Math.hypot(fx, fz) || 1;
    fx /= fl;
    fz /= fl;
    this.sled.rotation.y = Math.atan2(fx, fz);
    if (snap) this.game.life.sledAt = null;
    else this.game.life.sled(s, this.sled.rotation.y);
    // 허리에서 썰매 앞머리까지 끈
    _a.set(this.x - Math.sin(this.yaw) * 0.26, DECK_Y + 0.55, this.z - Math.cos(this.yaw) * 0.26);
    _b.set(s.x + fx * (this.sledLen / 2 + 0.06), DECK_Y + 0.3, s.z + fz * (this.sledLen / 2 + 0.06));
    this.rope.userData.span(_a, _b);
    this.rope.visible = this.ridePose < 0.5;
  }

  // 썰매가 제자리에서 따라오나. 설비에 걸려 처졌을 때 타면 허공에 뜬다
  sledClose() {
    return Math.hypot(this.x - this.sledPos.x, this.z - this.sledPos.z) < this.pull + 0.15;
  }

  // 앞길이 비었나: 몸이 지나갈 수 있고 멈춰 설 일터가 없다. 지금 선 칸도 센다: 칸에 막 들어선 발이 폴짝 뛰지 않고, 나갈 때는 칸을 벗어나며 오른다
  roadClear(dx, dz) {
    const g = this.game;
    const spots = g.rideSpots();
    for (let d = 0.4; d <= RIDE.ahead * this.speed; d += 0.4) {
      const x = this.x + dx * d;
      const z = this.z + dz * d;
      if (!g.walkable(x, z, 0.4) || spots.some((s) => inZone(s, x, z))) return false;
    }
    return true;
  }

  // 일터(집고 놓는 칸, 돈다발, 발판, 뜬 패드)에 섰거나 곧 닿나. 끝만 보면 칸 너머를 보고 칸 안에서 도로 빨라지니 가운데도 본다
  nearSpot() {
    const spots = this.game.rideSpots();
    for (let k = 0; k <= 1; k += 0.5) {
      const x = this.x + this.vx * RIDE.slow * k;
      const z = this.z + this.vz * RIDE.slow * k;
      if (spots.some((s) => inZone(s, x, z))) return true;
    }
    return false;
  }

  // 몸이 썰매에 오른 정도(0~1). 고래 줄다리기도 몸을 젖히니(whale.js setLean) 내려 있을 때는 건드리지 않는다
  setRidePose(k) {
    if (!k && !this.ridePose) return;
    this.ridePose = k;
    if (!this.game.reduceMotion) this.avatar.lean = RIDE.lean * k;
  }

  // 썰매 타기: 오르고 내리는 때와 걸음 배율(rideK). dx, dz: 스틱 방향, mag: 스틱 세기
  updateRide(dt, dx, dz, mag) {
    const g = this.game;
    const R = RIDE;
    // 곧게 달린 시간: 기준 방향이 스틱을 천천히 따라간다
    const off = wrap(Math.atan2(dx, dz) - this.runYaw);
    if (mag < 0.8 || Math.abs(off) > R.straight) {
      this.runYaw += off;
      this.runT = 0;
    } else {
      this.runYaw += off * Math.min(1, dt * 3);
      this.runT += dt;
    }
    if (this.rideOn) {
      this.lostT = this.speed > 2 ? 0 : this.lostT + dt;
      const turn = mag > 0.05 ? wrap(Math.atan2(dx, dz) - Math.atan2(this.vx, this.vz)) : 0;
      if (this.carry.count > 0 || !this.sledClose() || this.lostT > R.grace || Math.abs(turn) > R.off) {
        this.rideOn = false;
        this.runT = R.after - R.rest;
      }
    } else if (this.runT > R.after && this.speed > 3 && this.carry.count === 0 && this.sledClose() && this.roadClear(dx, dz)) {
      this.rideOn = true;
      this.rideT = this.lostT = 0;
      // 빈손 길마다 나는 소리라 던지는 소리(whoosh)보다 여리게
      g.audio.noise({ dur: 0.35, gain: 0.07, freq: 900, to: 2600, q: 0.7 });
    }
    // 시원하게 달린 시간만 센다: 일터 곁에서 줄이거나 멈춰 선 동안에는 금빛이 되지 않는다
    const free = this.rideOn && !this.lostT && !this.nearSpot();
    const was = this.rideT > R.goldAt;
    if (free) this.rideT += dt;
    const gold = this.rideT > R.goldAt;
    const k = !free ? 1 : gold ? R.k2 : R.k1;
    this.rideK += (k - this.rideK) * (1 - Math.exp(-dt * (k < this.rideK ? 10 : 5)));
    this.setRidePose(THREE.MathUtils.clamp(this.ridePose + (this.rideOn ? dt : -dt) / R.blend, 0, 1));
    // 금빛이 되는 순간 두 팔을 번쩍 든다. 물리지 않게 가끔만
    this.cheerT -= dt;
    if (gold && !was && this.cheerT <= 0) {
      this.cheerT = R.cheer;
      this.avatar.play('yes', 1.5);
      g.audio.sparkle();
    }
    // 썰매 꽁무니에서 이는 눈보라(썰매를 가리지 않게 뒤에서)
    this.plumeT -= dt;
    if (this.rideOn && !this.lostT && this.plumeT <= 0) {
      this.plumeT = 0.09;
      const s = this.sledPos;
      const yaw = this.sled.rotation.y;
      const back = this.sledLen / 2 + 0.15;
      g.juice.puffs(s.x - Math.sin(yaw) * back, DECK_Y, s.z - Math.cos(yaw) * back, { n: 3, r: 0.22, size: 0.3, out: 0.5, up: 0.6, a: 1, color: gold ? '#ffc62e' : '#ffffff' });
    }
  }

  update(dt, t, iv) {
    const g = this.game;
    const fwd = g.camForward;
    const right = g.camRight;
    let dx = right.x * iv.x + fwd.x * iv.y;
    let dz = right.z * iv.x + fwd.z * iv.y;
    const mag = Math.min(1, Math.hypot(dx, dz));
    if (mag > 0.001) {
      const l = Math.hypot(dx, dz);
      dx /= l;
      dz /= l;
    }
    if (g.fun && this.sled) this.updateRide(dt, dx, dz, mag);
    // 다리 얼음길 같은 빠른 길(game.laneMult): 털장화·쾌속 썰매(speedMult)와 곱한다. 썰매 타기(rideK)와는 큰 쪽만 쓴다
    const speed = ECON.playerSpeed * this.speedMult * Math.max(g.laneMult ? g.laneMult(this.x, this.z) : 1, this.rideK) * mag;
    const k = 1 - Math.exp(-dt * 16);
    this.vx += (dx * speed - this.vx) * k;
    this.vz += (dz * speed - this.vz) * k;
    const [rx, rz] = g.collide(this.x, this.z, this.x + this.vx * dt, this.z + this.vz * dt, this.radius);
    const actual = Math.hypot(rx - this.x, rz - this.z) / Math.max(dt, 1e-4);
    // 실제로 움직인 속도(플레이어 기준 앞·옆)
    const mvx = (rx - this.x) / Math.max(dt, 1e-4);
    const mvz = (rz - this.z) / Math.max(dt, 1e-4);
    this.x = rx;
    this.z = rz;
    this.speed = mag > 0.05 ? actual : 0;
    // 썰매에 오르내릴 때는 폴짝 뛴다
    const up = this.ridePose;
    this.root.position.set(this.x, DECK_Y + RIDE.up * up + (g.reduceMotion ? 0 : RIDE.hop * 4 * up * (1 - up)), this.z);
    let targetYaw = this.yaw;
    if (mag > 0.05) targetYaw = Math.atan2(dx, dz);
    else if (this.faceT > 0) targetYaw = this.faceYaw;
    this.faceT -= dt;
    this.yaw += Math.atan2(Math.sin(targetYaw - this.yaw), Math.cos(targetYaw - this.yaw)) * Math.min(1, dt * 14);
    this.root.rotation.y = this.yaw;
    const yawRate = Math.atan2(Math.sin(this.yaw - this.prevYaw), Math.cos(this.yaw - this.prevYaw)) / Math.max(dt, 1e-4);
    this.prevYaw = this.yaw;
    this.syncCash(dt);
    const holding = this.armsFull || this.cash.count > 0;
    const stride = Math.floor(this.avatar.phase / Math.PI);
    this.avatar.update(dt, this.speed * (1 - up), holding);
    // 발이 눈에 닿을 때마다 사각
    if (this.speed > 1.5 && Math.floor(this.avatar.phase / Math.PI) !== stride) g.audio.step();
    // 탑은 한 박자 늦게 따라온다: 달리면 뒤로 눕고, 멈추면 앞으로 출렁, 돌면 바깥으로 쏠린다
    const sy = Math.sin(this.yaw);
    const cy = Math.cos(this.yaw);
    const fwdV = mvx * sy + mvz * cy;
    const bob = Math.abs(Math.sin(this.avatar.phase)) * 0.035 * Math.min(1, this.speed / 2);
    const phi = holding ? this.carryAngle() : 0;
    this.armLean.phi += Math.atan2(Math.sin(phi - this.armLean.phi), Math.cos(phi - this.armLean.phi)) * Math.min(1, dt * 9);
    this.armLean.update(dt, THREE.MathUtils.clamp(-yawRate * 0.012, -0.12, 0.12), THREE.MathUtils.clamp(-fwdV * 0.018, -0.12, 0.12), bob);
    if (this.sled) {
      this.updateSled();
      // 썰매 기준 속도로 기울인다
      const sr = this.sled.rotation.y;
      const sf = mvx * Math.sin(sr) + mvz * Math.cos(sr);
      const sideV = mvx * Math.cos(sr) - mvz * Math.sin(sr);
      this.sledLean.update(dt, THREE.MathUtils.clamp(-sideV * 0.03, -0.1, 0.1), THREE.MathUtils.clamp(-sf * 0.016, -0.1, 0.1));
    }
    if (this.speed > 3) {
      this.dustT -= dt;
      if (this.dustT <= 0) {
        this.dustT = this.speedMult > 1 ? 0.07 : 0.12;
        _p.set(this.x - dx * 0.3, DECK_Y + 0.05, this.z - dz * 0.3);
        g.particles.emit(_p, { count: 1, colors: ['#f6dccb', '#ffffff'], speed: 0.3, up: 0.5, gravity: 0.5, size: 0.12, life: 0.45 });
      }
    }
    if (this.carry.full) {
      if (this.sled) _p.set(this.sledPos.x, DECK_Y + 0.9 + Math.min(this.carry.count, 10) * STEAK_H, this.sledPos.z);
      else _p.set(this.x, DECK_Y + 1.25 + this.carry.count * STEAK_H, this.z);
      g.ui.bubble('max', _p, '가득!', 'max');
    }
  }
}
