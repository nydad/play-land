// 잡은 참치를 꼬리로 매달아 레이저 링까지 나르는 노란 머리 위 레일.
import * as THREE from 'three';
import { DECK_Y, ECON, CAMERA } from './config.js';
import { TUNA_HANG } from './art/tunaProxy.js';
import { makeRailPost, makeRailBeam, makeHook } from './art/machines.js';
import { ease } from './fx.js';

const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();

export class Hoist {
  constructor(game, cfg) {
    this.game = game;
    this.tub = null;
    const { start, end, height } = cfg;
    this.a = new THREE.Vector3(start[0], DECK_Y + height, start[1]);
    this.b = new THREE.Vector3(end[0], DECK_Y + height, end[1]);
    this.len = this.a.distanceTo(this.b);
    this.items = [];
    // 빈 갈고리는 버리지 않고 다시 쓴다(참치마다 새로 만들면 GPU 버퍼가 끝없이 샌다)
    this.freeHooks = [];
    this.pending = 0;
    this.capacity = ECON.hoistCapacity;
    this.spacing = 1.3;
    // 옆구리가 카메라를 보게 머리를 아래로 매단다(진자 흔들림은 레일 방향 기준)
    this.hangQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, CAMERA.yaw, -Math.PI / 2, 'YXZ'));
    this.dir = new THREE.Vector3().subVectors(this.b, this.a).normalize();
    this.swingAxis = new THREE.Vector3(this.dir.z, 0, -this.dir.x);
    this.build(cfg);
  }

  build(cfg) {
    const s = this.game.scene;
    const dir = this.dir;
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    const ext0 = this.a.clone().addScaledVector(dir, -0.45);
    const ext1 = this.b.clone().addScaledVector(dir, 0.45);
    s.add(makeRailBeam(ext0, ext1, 0.075));
    // 기둥: 레일 양 끝 옆으로 비켜 세우고 가로대로 잇는다(매달린 참치와 안 부딪히게)
    const posts = cfg.posts || [
      [ext0, cfg.postSide ?? 1],
      [ext1, cfg.postSide ?? 1],
    ];
    for (const [p, sgn] of posts) {
      const off = side.clone().multiplyScalar(0.9 * sgn);
      const base = new THREE.Vector3(p.x + off.x, DECK_Y, p.z + off.z);
      const post = makeRailPost(this.a.y - DECK_Y + 0.25);
      post.position.copy(base);
      s.add(post);
      s.add(makeRailBeam(new THREE.Vector3(base.x, this.a.y + 0.12, base.z), new THREE.Vector3(p.x, this.a.y + 0.12, p.z), 0.06));
      this.game.obstacles.push({ x: base.x, z: base.z, r: 0.3 });
    }
  }

  get count() {
    return this.items.length;
  }

  canAccept() {
    return this.items.length + this.pending < this.capacity;
  }

  reserve() {
    this.pending++;
  }

  cancel() {
    this.pending = Math.max(0, this.pending - 1);
  }

  hangLength(fish) {
    return 0.5 + TUNA_HANG * fish.userData.scale;
  }

  add(fish, reserved = true) {
    if (reserved) this.pending = Math.max(0, this.pending - 1);
    this.game.scene.attach(fish);
    const trolley = this.freeHooks.pop() || makeHook();
    trolley.scale.setScalar(1);
    trolley.rotation.set(0, 0, 0);
    trolley.position.copy(this.a);
    this.game.scene.add(trolley);
    this.items.push({ fish, trolley, s: 0, lift: 0, from: fish.position.clone(), fromQ: fish.quaternion.clone(), swing: 0.5, swingV: 0, vel: 0 });
  }

  update(dt, t) {
    // 얼음 통에 참치가 있으면 하나씩 끌어 올린다
    if (this.tub && this.tub.count > 0 && this.canAccept() && (!this.items.length || this.items[this.items.length - 1].s > 0.2)) {
      this.add(this.tub.takeFish(), false);
    }
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      const L = this.hangLength(it.fish);
      const tail = it.fish.userData.tail;
      if (it.lift < 1) {
        it.lift = Math.min(1, it.lift + dt / 0.6);
        const k = ease.inOutCubic(it.lift);
        _v.copy(this.a);
        _v.y -= L;
        it.fish.position.lerpVectors(it.from, _v, k);
        it.fish.position.y += Math.sin(it.lift * Math.PI) * 0.6;
        it.fish.quaternion.slerpQuaternions(it.fromQ, this.hangQuat, k);
        tail.rotation.y = Math.sin(t * 26) * 0.55;
        it.trolley.position.copy(this.a);
        continue;
      }
      const maxS = i === 0 ? 1 : Math.max(0, this.items[i - 1].s - this.spacing / this.len);
      const prev = it.s;
      if (it.s < maxS) it.s = Math.min(maxS, it.s + (dt * 2.3) / this.len);
      const vel = ((it.s - prev) * this.len) / Math.max(dt, 1e-4);
      const acc = Math.max(-25, Math.min(25, (vel - it.vel) / Math.max(dt, 1e-4)));
      it.vel = vel;
      // 진자: 출발·정지할 때 흔들린다
      it.swingV += (-it.swing * 7.5 - (acc / L) * 0.55) * dt;
      it.swingV *= Math.exp(-1.6 * dt);
      it.swing += it.swingV * dt;
      it.trolley.position.lerpVectors(this.a, this.b, it.s);
      const sw = it.swing;
      it.fish.position.set(it.trolley.position.x - this.dir.x * Math.sin(sw) * L, it.trolley.position.y - Math.cos(sw) * L, it.trolley.position.z - this.dir.z * Math.sin(sw) * L);
      _q.setFromAxisAngle(this.swingAxis, sw);
      it.fish.quaternion.multiplyQuaternions(_q, this.hangQuat);
      it.trolley.rotation.set(0, 0, 0);
      it.trolley.quaternion.premultiply(_q.setFromAxisAngle(this.swingAxis, sw * 0.6));
      tail.rotation.y = Math.sin(t * 3 + i) * 0.18;
    }
  }

  frontReady() {
    const f = this.items[0];
    return !!f && f.lift >= 1 && f.s >= 0.999 && Math.abs(f.swing) < 0.35;
  }

  takeFront() {
    const it = this.items.shift();
    const tr = it.trolley;
    // 빈 갈고리는 출발점으로 돌아가며 사라진다
    const from = tr.position.clone();
    this.game.tweens.animate(0.7, (k) => {
      tr.position.lerpVectors(from, this.a, k);
      tr.scale.setScalar(1 - k * 0.9);
    }, {
      ease: ease.inOutCubic,
      onDone: () => {
        this.game.scene.remove(tr);
        this.freeHooks.push(tr);
      },
    });
    return it.fish;
  }
}
