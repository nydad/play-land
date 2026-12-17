// 썰매 탄 친구들(슝달이와 맞수 넷)의 모습: 길 방향·기울기를 따라 눕고, 옆으로 갈 땐 몸을 기울이고,
// 하늘에선 팔을 휘젓고 공중제비를 돌고, 넘어지면 데굴, 물에 빠지면 풍덩.
import * as THREE from 'three';
import { critterModel, rivalSled, sledModel } from './models.js';
import { dotTexture } from './tex.js';

const UP = new THREE.Vector3(0, 1, 0);
const P = [0, 0, 0];
const tmpV = new THREE.Vector3(), tmpF = new THREE.Vector3(), tmpR = new THREE.Vector3(), tmpU = new THREE.Vector3();
const basis = new THREE.Matrix4();
const qA = new THREE.Quaternion(), qB = new THREE.Quaternion();

export class RiderView {
  constructor(scene, mats, kind, sled, sledColor) {
    this.mats = mats;
    this.root = new THREE.Group();
    this.tilt = new THREE.Group(); // 땅 기울기
    this.body = new THREE.Group(); // 몸짓(기울기, 공중제비)
    this.root.add(this.tilt);
    this.tilt.add(this.body);
    scene.add(this.root);
    this.kind = kind;
    this.setSled(sled, sledColor);
    const cm = critterModel(kind);
    this.critter = new THREE.Group();
    const bm = new THREE.Mesh(cm.body, mats.char);
    bm.castShadow = true;
    this.critter.add(bm);
    this.arms = [-1, 1].map((side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * cm.shoulder[0], cm.shoulder[1], cm.shoulder[2]);
      const a = new THREE.Mesh(cm.arm, mats.char);
      a.castShadow = true;
      pivot.add(a);
      this.critter.add(pivot);
      return pivot;
    });
    if (cm.flap) {
      this.flap = new THREE.Group();
      this.flap.position.set(...cm.flapAt);
      const fm = new THREE.Mesh(cm.flap, mats.char);
      fm.castShadow = true;
      this.flap.add(fm);
      this.critter.add(this.flap);
    }
    this.body.add(this.critter);
    // 발밑 그림자(공중에서 어디 내릴지 보이게)
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), mats.blob);
    this.blob.rotation.x = -Math.PI / 2;
    this.blob.renderOrder = 2;
    scene.add(this.blob);
    this.pos = new THREE.Vector3();
    this.fwd = new THREE.Vector3(0, 0, -1);
    this.right = new THREE.Vector3(1, 0, 0);
    this.yaw = 0;
    this.pitch = 0;
    this.roll = 0;
    this.spin = 0;
    this.t = Math.random() * 10;
    this.flail = 0;
    this.squash = 1;
    this.sink = 0;
  }
  setSled(id, color) {
    if (this.sledMesh) {
      this.body.remove(this.sledMesh);
    }
    const m = color ? rivalSled(color) : sledModel(id);
    const g = new THREE.Group();
    const base = new THREE.Mesh(m.base, this.mats.char);
    base.castShadow = true;
    g.add(base);
    if (m.glow) g.add(new THREE.Mesh(m.glow, this.mats.glow));
    this.sledMesh = g;
    this.sledY = m.y;
    this.body.add(g);
    if (this.critter) this.critter.position.y = this.sledY;
    this.sledId = id;
  }
  dispose(scene) {
    scene.remove(this.root);
    scene.remove(this.blob);
  }

  update(dt, rd, c, t) {
    this.t += dt;
    const s = rd.s, u = rd.u;
    c.toWorld(s, u, rd.y, P);
    let y = P[1];
    // 빠지면 가라앉는다
    if (rd.state === 'fall') this.sink = Math.min(1.6, this.sink + dt * 2.2);
    else this.sink = Math.max(0, this.sink - dt * 6);
    this.pos.set(P[0], y - (rd.state === 'fall' ? 0 : 0), P[2]);
    this.root.position.copy(this.pos);
    // 앞 방향: 길 방향 + 옆으로 가는 만큼
    const h = c.headingAt(s);
    const v = Math.max(3, rd.v);
    const yaw = -h - Math.atan2(rd.vU, v) * 0.9;
    this.yaw += (yaw - this.yaw) * Math.min(1, dt * 10);
    // 땅 기울기(앞뒤·옆)
    const ground = rd.air || rd.state === 'fall' ? null : rd;
    let pitch = 0, roll = 0;
    if (ground) {
      const g0 = c.groundAt(s - 0.7, u), g1 = c.groundAt(s + 0.7, u);
      pitch = Math.atan2(g0 - g1, 1.4);
      const l0 = c.groundAt(s, u - 0.6), l1 = c.groundAt(s, u + 0.6);
      roll = Math.atan2(l1 - l0, 1.2);
      if (Math.abs(g0 - g1) > 1.2) pitch = 0;
      if (Math.abs(l1 - l0) > 1.0) roll = 0;
    } else if (rd.air) {
      // 날 땐 코를 조금 들었다가 내려온다
      pitch = Math.max(-0.35, Math.min(0.5, -Math.atan2(rd.vy, v) * 0.6));
    }
    this.pitch += (pitch - this.pitch) * Math.min(1, dt * 12);
    this.roll += (roll - this.roll) * Math.min(1, dt * 12);
    this.root.rotation.set(0, this.yaw, 0);
    this.tilt.rotation.set(-this.pitch, 0, this.roll);
    // 몸짓
    const lean = rd.lean || 0;
    let flip = 0, tumble = 0;
    if (rd.state === 'ride' && rd.air && rd.flipTarget > 0) flip = rd.flipAngle;
    if (rd.state === 'crash') this.spin += dt * 9; else this.spin = 0;
    if (rd.state === 'crash') tumble = this.spin;
    this.body.rotation.set(flip + (rd.state === 'crash' ? Math.sin(tumble) * 0.6 : 0), rd.state === 'crash' ? tumble : 0, -lean * 0.42, 'YXZ');
    // 착지하면 찌그러졌다 펴진다
    this.squash += (1 - this.squash) * Math.min(1, dt * 10);
    this.body.scale.set(1 + (1 - this.squash) * 0.6, this.squash, 1 + (1 - this.squash) * 0.6);
    this.body.position.y = rd.state === 'fall' ? -this.sink : 0;
    // 몸통 흔들기, 팔
    const air = rd.air || rd.state === 'crash';
    this.flail += ((air ? 1 : 0) - this.flail) * Math.min(1, dt * 6);
    const bob = Math.sin(this.t * 9) * 0.03 * Math.min(1, v / 15);
    this.critter.position.y = this.sledY + (rd.air ? 0.06 : bob);
    this.critter.rotation.x = -0.08 - Math.min(0.25, Math.max(0, rd.v - c.base) * 0.02);
    if (this.flap) {
      // 빠를수록 목도리가 뒤로 날린다
      const k = Math.min(1, v / 22);
      this.flap.rotation.set(-0.9 + k * 0.75 + Math.sin(this.t * 23) * 0.12 * k, Math.sin(this.t * 7) * 0.25, Math.sin(this.t * 17) * 0.15);
    }
    const [aL, aR] = this.arms;
    const f = this.flail;
    const wave = Math.sin(this.t * 16);
    // 땅: 팔로 눈을 짚듯 옆으로 / 날 때: 위로 휘휘
    aL.rotation.set(-0.35 + f * (2.3 + wave * 0.5), 0, -0.3 - f * 0.4 - Math.max(0, -lean) * 0.5);
    aR.rotation.set(-0.35 + f * (2.3 - wave * 0.5), 0, 0.3 + f * 0.4 + Math.max(0, lean) * 0.5);
    if (rd.state === 'done' && !rd.air) {
      // 골인: 만세
      aL.rotation.set(-2.9 + Math.sin(this.t * 10) * 0.25, 0, -0.3);
      aR.rotation.set(-2.9 - Math.sin(this.t * 10) * 0.25, 0, 0.3);
    }
    // 그림자 원반: 땅에 붙여서
    const gy = c.groundAt(s, u);
    const hgt = Math.max(0, rd.y - gy);
    c.toWorld(s, u, gy + 0.05, P);
    this.blob.position.set(P[0], P[1], P[2]);
    const k = Math.max(0.35, 1 - hgt * 0.06);
    this.blob.scale.setScalar(k * (rd.air ? 1.1 : 0.9));
    this.blob.material = this.mats.blob;
    this.blob.visible = rd.state !== 'fall' && gy > -1e8;
    // 다시 일어난 뒤 깜빡깜빡(부딪혀도 괜찮은 시간)
    this.root.visible = !(rd.ghostT > 0 && Math.floor(rd.ghostT * 12) % 2 === 0) && this.sink < 1.5;
    // 앞·오른쪽(카메라·효과가 쓴다)
    this.fwd.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
  }
  landed(impact) {
    this.squash = Math.max(0.62, 1 - Math.min(0.38, impact * 0.025));
  }
}

export function riderMaterials() {
  const blobTex = dotTexture();
  return {
    char: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    blob: new THREE.MeshBasicMaterial({ map: blobTex, color: '#3a4a78', transparent: true, opacity: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
  };
}
void UP; void tmpV; void tmpF; void tmpR; void tmpU; void basis; void qA; void qB;
