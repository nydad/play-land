// 플레이어: 파란 파카에 빨간 비니를 쓴 캠프 주인.
// 스테이크는 품에 탑으로 안고(썰매를 사면 썰매에 싣고 끈다), 돈은 품이 비어 있을 때 돈 탑으로 안는다.
import * as THREE from 'three';
import { DECK_Y, ECON, LAYOUT, CAMERA } from './config.js';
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

  // 썰매는 수레처럼 끌려온다: 플레이어와의 거리를 유지하며 플레이어 쪽을 본다.
  // 설비나 탑을 뚫고 지나가지 않게 플레이어처럼 장애물에 막힌다(막히면 줄이 잠깐 늘어난다).
  updateSled(snap = false) {
    if (!this.sled) return;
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
    let tx = this.x - dx * this.sledDist;
    let tz = this.z - dz * this.sledDist;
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
  }

  update(dt, t, iv) {
    const g = this.game;
    const fwd = g.camForward;
    const right = g.camRight;
    let dx = right.x * iv.x + fwd.x * iv.y;
    let dz = right.z * iv.x + fwd.z * iv.y;
    const mag = Math.min(1, Math.hypot(dx, dz));
    // 다리 얼음길 같은 빠른 길(game.laneMult): 털장화·쾌속 썰매(speedMult)와 곱한다
    const speed = ECON.playerSpeed * this.speedMult * (g.laneMult ? g.laneMult(this.x, this.z) : 1) * mag;
    if (mag > 0.001) {
      const l = Math.hypot(dx, dz);
      dx /= l;
      dz /= l;
    }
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
    this.root.position.set(this.x, DECK_Y, this.z);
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
    this.avatar.update(dt, this.speed, holding);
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
