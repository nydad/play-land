// 파란 로봇팔: 기둥 회전 + 어깨·팔꿈치 2관절 역기구학으로 바다의 참치를 집어 레일 갈고리에 건다.
import * as THREE from 'three';
import { DECK_Y, ECON, CAMERA, landSdf } from './config.js';
import { makeRobotArm, ARM } from './art/machines.js';
import { TUNA_HANG } from './art/tunaProxy.js';
import { ease } from './fx.js';

const CLAW_TIP = 0.6;
const _v = new THREE.Vector3();
const _t = new THREE.Vector3();
const HANG_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, CAMERA.yaw, -Math.PI / 2, 'YXZ'));

function angleDiff(a, b) {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}

export class RobotArm {
  constructor(game, line, animate = true) {
    this.game = game;
    this.line = line;
    this.hoist = line.hoist;
    const { pos, out } = line.arm;
    this.x = pos[0];
    this.z = pos[1];
    this.out = out;
    this.m = makeRobotArm();
    this.root = this.m.root;
    this.root.position.set(this.x, DECK_Y, this.z);
    game.scene.add(this.root);
    game.obstacles.push({ x: this.x, z: this.z, r: 0.75 });
    const [hx, hz] = line.rail.start;
    this.hook = new THREE.Vector3(hx, DECK_Y + 3.0, hz);
    this.rest = new THREE.Vector3(this.x + Math.sin(out) * 2.2, DECK_Y + 3.4, this.z + Math.cos(out) * 2.2);
    this.tip = this.rest.clone();
    this.from = new THREE.Vector3();
    this.to = new THREE.Vector3();
    this.state = 'rest';
    this.t = animate ? 1.2 : 0.4;
    this.k = 0;
    this.speed = 1;
    this.turbo = false;
    this.twin = false;
    this.fish = null;
    this.mesh = null;
    this.open = 1;
    this.yaw = out;
    this.solve(this.tip);
    if (animate) game.popIn(this.root);
  }

  setTurbo(on) {
    this.turbo = on;
    this.speed = (this.turbo ? ECON.turboMult : 1) * (this.twin ? ECON.twinMult : 1);
  }

  // 쌍집게(2단계 업그레이드): 더 빨라지고 집게가 금빛이 된다(이 팔의 집게만 따로 재질을 바꾼다)
  setTwin(on) {
    this.twin = on;
    this.setTurbo(this.turbo);
    if (!on || this.goldClaw) return;
    this.goldClaw = new THREE.MeshStandardMaterial({ color: '#f2b632', roughness: 0.32, metalness: 0.6, emissive: '#5a3a00', emissiveIntensity: 0.25 });
    for (const f of this.m.claws) f.traverse((o) => o.isMesh && (o.material = this.goldClaw));
  }

  // 집게 끝이 target에 오도록 관절을 푼다(집게는 늘 아래를 향함)
  solve(target) {
    const m = this.m;
    const dx = target.x - this.x;
    const dz = target.z - this.z;
    const want = Math.atan2(dx, dz);
    this.yaw += angleDiff(this.yaw, want) * 0.35;
    const r = Math.max(0.4, Math.hypot(dx, dz));
    const h = target.y + CLAW_TIP - (DECK_Y + ARM.base);
    let D = Math.hypot(r, h);
    D = Math.max(Math.abs(ARM.L1 - ARM.L2) + 0.05, Math.min(D, ARM.L1 + ARM.L2 - 0.02));
    const phi = Math.atan2(r, h);
    const alpha = Math.acos(THREE.MathUtils.clamp((ARM.L1 * ARM.L1 + D * D - ARM.L2 * ARM.L2) / (2 * ARM.L1 * D), -1, 1));
    const beta = Math.acos(THREE.MathUtils.clamp((ARM.L1 * ARM.L1 + ARM.L2 * ARM.L2 - D * D) / (2 * ARM.L1 * ARM.L2), -1, 1));
    const t1 = phi - alpha;
    const t2 = Math.PI - beta;
    m.yaw.rotation.y = this.yaw;
    m.shoulder.rotation.x = t1;
    m.elbow.rotation.x = t2;
    m.wrist.rotation.x = Math.PI - t1 - t2;
    for (const f of m.claws) f.rotation.x = -0.12 + this.open * 0.5;
  }

  clawWorld(out) {
    this.m.wrist.updateWorldMatrix(true, false);
    return this.m.wrist.localToWorld(out.set(0, CLAW_TIP, 0));
  }

  moveTo(target, dur) {
    this.from.copy(this.tip);
    this.to.copy(target);
    this.k = 0;
    this.dur = dur;
  }

  step(dt) {
    this.k = Math.min(1, this.k + (dt * this.speed) / this.dur);
    const e = ease.inOutCubic(this.k);
    this.tip.lerpVectors(this.from, this.to, e);
    // 수평으로 옮길 때는 살짝 들어 올린다
    this.tip.y += Math.sin(this.k * Math.PI) * 0.7 * (this.from.distanceTo(this.to) > 2 ? 1 : 0);
    return this.k >= 1;
  }

  update(dt, t) {
    const g = this.game;
    switch (this.state) {
      case 'rest':
        this.t -= dt * this.speed;
        this.tip.lerp(this.rest, Math.min(1, dt * 3));
        if (this.t <= 0 && this.hoist.canAccept()) {
          const a = this.out + (Math.random() - 0.5) * 1.0;
          const d = 3.0 + Math.random() * 0.5;
          const px = this.x + Math.sin(a) * d;
          const pz = this.z + Math.cos(a) * d;
          if (landSdf(px, pz) < 1.2) {
            this.t = 0.15;
            break;
          }
          const f = g.school.reserve(px, pz);
          if (!f) {
            this.t = 0.5;
            break;
          }
          this.fish = f;
          this.hoist.reserve();
          this.moveTo(_t.set(px, DECK_Y + 1.9, pz), 0.7);
          this.state = 'aim';
        }
        break;
      case 'aim':
        this.open += (1 - this.open) * Math.min(1, dt * 8);
        if (this.step(dt) && (g.school.arrived(this.fish) || this.k >= 1)) {
          this.wait = (this.wait || 0) + dt;
          if (g.school.arrived(this.fish) || this.wait > 1.6) {
            this.wait = 0;
            this.moveTo(_t.set(this.fish.tx, 0.05, this.fish.tz), 0.32);
            this.state = 'dip';
          }
        }
        break;
      case 'dip': {
        const f = this.fish;
        f.x += (f.tx - f.x) * Math.min(1, dt * 8);
        f.z += (f.tz - f.z) * Math.min(1, dt * 8);
        if (this.step(dt)) {
          g.splash(f.x, f.z, 1.1);
          this.mesh = g.school.take(f);
          this.fish = null;
          this.moveTo(_t.set(this.tip.x, DECK_Y + 2.8, this.tip.z), 0.45);
          this.state = 'lift';
        }
        break;
      }
      case 'lift':
        this.open += (0 - this.open) * Math.min(1, dt * 12);
        if (this.step(dt)) {
          this.moveTo(this.hook, 0.9);
          this.state = 'swing';
        }
        break;
      case 'swing':
        if (this.step(dt)) {
          this.hoist.add(this.mesh);
          g.onCatch(this.mesh);
          this.mesh = null;
          this.state = 'back';
          this.moveTo(this.rest, 0.7);
        }
        break;
      case 'back':
        this.open += (1 - this.open) * Math.min(1, dt * 8);
        if (this.step(dt)) {
          this.state = 'rest';
          this.t = ECON.craneRest;
        }
        break;
      default:
        break;
    }
    this.solve(this.tip);
    if (this.mesh) {
      // 꼬리를 집고 머리를 아래로 늘어뜨린다
      this.clawWorld(_v);
      const L = TUNA_HANG * this.mesh.userData.scale + 0.15;
      this.mesh.position.set(_v.x, _v.y - L, _v.z);
      this.mesh.quaternion.copy(HANG_Q);
      this.mesh.rotateX(Math.sin(t * 9) * 0.12);
      this.mesh.userData.tail.rotation.y = Math.sin(t * 26) * 0.5;
    }
  }
}
