// 슝달이를 탄 사람(Rider) 상태에 맞춰 놓고 움직인다: 기울기, 공중제비, 넘어짐, 목도리, 그림자.
import * as THREE from 'three';
import { otterModel, scarfTail, sledModel } from './models.js';
import { dotTexture } from './util.js';

export class Hero {
  constructor(scene, sledId = 'belly') {
    this.root = new THREE.Group(); // 자리와 방향(길 방향)
    this.tilt = new THREE.Group(); // 앞뒤·옆 기울기, 공중제비
    this.body = new THREE.Group(); // 찌그러짐(착지)
    this.root.add(this.tilt);
    this.tilt.add(this.body);
    scene.add(this.root);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.mat = mat;
    this.glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    const otter = otterModel();
    this.otter = new THREE.Mesh(otter.base, mat);
    this.body.add(this.otter);
    // 목도리 끝자락
    this.scarfGeo = scarfTail();
    this.scarfBase = this.scarfGeo.attributes.position.array.slice();
    this.scarf = new THREE.Mesh(this.scarfGeo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    this.scarf.position.set(0.1, 0.55, -0.3);
    this.body.add(this.scarf);
    this.sled = new THREE.Group();
    this.body.add(this.sled);
    this.setSled(sledId);
    // 발밑 그림자(동그란 얼룩)
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.4), new THREE.MeshBasicMaterial({ map: dotTexture(), color: '#1c2a4a', transparent: true, opacity: 0.35, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.renderOrder = 1;
    scene.add(this.shadow);
    this.t = 0;
    this.squash = 0;
    this.blink = 0;
    this.pos = new THREE.Vector3();
    this.flash = 0;
  }

  setSled(id) {
    this.sledId = id;
    this.sled.clear();
    const m = sledModel(id);
    if (m.base) this.sled.add(new THREE.Mesh(m.base, this.mat));
    if (m.glow) this.sled.add(new THREE.Mesh(m.glow, this.glowMat));
    this.otter.position.y = m.y;
    this.scarf.position.y = 0.55 + m.y;
  }

  // 착지할 때 찌그러진다
  bump(k = 1) { this.squash = Math.min(1, this.squash + 0.5 * k); }

  update(dt, rider, c) {
    this.t += dt;
    const s = rider.s, u = rider.u;
    const h = c.headingAt(s);
    const p = c.toWorld(s, u, rider.y);
    this.pos.set(p[0], p[1], p[2]);
    this.root.position.copy(this.pos);
    this.root.rotation.set(0, -h, 0);
    // 앞뒤 기울기: 바닥 기울기(점프대 포함) 또는 날아가는 방향
    let pitch;
    if (rider.air) pitch = Math.atan2(rider.vy, Math.max(4, rider.v)) * 0.6;
    else {
      const g0 = c.groundAt(s - 0.6, u) ?? rider.y, g1 = c.groundAt(s + 0.6, u) ?? rider.y;
      pitch = Math.atan2(g1 - g0, 1.2);
    }
    this.pitch = this.pitch === undefined ? pitch : this.pitch + (pitch - this.pitch) * Math.min(1, dt * 12);
    let roll = -rider.lean * 0.42;
    let flip = -rider.flipAngle;
    let yawWob = 0;
    // 넘어짐: 빙글빙글 구른다
    if (rider.state === 'crash') {
      const k = 1 - rider.downT / 1.05;
      flip = 0;
      roll = Math.sin(k * 10) * 0.9 * (1 - k);
      yawWob = k * Math.PI * 3;
      this.tilt.position.y = 0.4 + Math.sin(k * Math.PI) * 1.2;
    } else this.tilt.position.y = 0.4;
    if (rider.state === 'fall') roll = Math.sin(this.t * 14) * 0.3;
    this.tilt.rotation.set(this.pitch + flip, yawWob, roll, 'YXZ');
    // 공중제비는 몸 가운데(바닥에서 0.4미터)를 축으로
    this.body.position.y = -0.4;
    // 착지 찌그러짐
    this.squash = Math.max(0, this.squash - dt * 4);
    const sq = Math.sin(this.squash * Math.PI) * 0.22;
    this.body.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.3);
    // 유령(다시 출발한 뒤 깜빡임)
    const ghost = rider.ghostT > 0 && Math.floor(this.t * 14) % 2 === 0;
    this.root.visible = !ghost && rider.state !== 'dead';
    // 목도리: 속도만큼 뒤로 흩날린다
    const pos = this.scarfGeo.attributes.position;
    const v = rider.v;
    for (let k = 0; k < pos.count; k++) {
      const bz = this.scarfBase[k * 3 + 2], bx = this.scarfBase[k * 3];
      const t = bz / 0.9;
      const wave = Math.sin(this.t * (8 + v * 0.4) - t * 5) * t * (0.08 + v * 0.006);
      pos.setXYZ(k, bx + wave * 0.5, this.scarfBase[k * 3 + 1] + wave + t * 0.05 * (1 - Math.min(1, v / 30)) * -1, bz);
    }
    pos.needsUpdate = true;
    this.scarf.rotation.set(-0.12 - Math.min(0.25, v * 0.006), 0.15, 0);
    // 그림자: 바로 아래 땅에, 높을수록 작고 옅게
    const g = c.groundAt(s, u);
    if (g !== null && rider.state !== 'dead') {
      const hgt = Math.max(0, rider.y - g);
      this.shadow.visible = true;
      this.shadow.position.set(p[0], g + 0.05, p[2]);
      this.shadow.rotation.set(-Math.PI / 2, 0, -h);
      const sc = Math.max(0.35, 1 - hgt * 0.08);
      this.shadow.scale.set(sc, sc, 1);
      this.shadow.material.opacity = 0.35 * sc;
    } else this.shadow.visible = false;
  }

  dispose(scene) {
    scene.remove(this.root);
    scene.remove(this.shadow);
  }
}
