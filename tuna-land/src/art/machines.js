// 설비 모델: 노란 레일·기둥·갈고리, 레이저 링 스테이션, 파란 로봇팔, 그물 윈치, 발자국 발판.
// 움직이는 관절은 이름 붙은 Group으로 돌려준다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PAL } from './palette.js';
import { mergeStatic, mergePBR } from './merge.js';
import { sendPrefix, inView, inCamera, boundsOf, instancedDepth, aside } from '../fx.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.1, ...o });
const M = {};
function mats() {
  if (M.ready) return M;
  M.rail = std(PAL.rail, { roughness: 0.38, metalness: 0.25 });
  M.railDark = std(PAL.railDark, { roughness: 0.45, metalness: 0.3 });
  M.steel = std(PAL.steel, { roughness: 0.22, metalness: 0.85 });
  M.steelDark = std(PAL.steelDark, { roughness: 0.35, metalness: 0.7 });
  M.navy = std('#2b3442', { roughness: 0.45, metalness: 0.4 });
  M.blue = std(PAL.armBlue, { roughness: 0.32, metalness: 0.2 });
  M.blueDark = std(PAL.armBlueDark, { roughness: 0.38, metalness: 0.25 });
  M.post = std(PAL.laserPost, { roughness: 0.3, metalness: 0.2 });
  M.cap = new THREE.MeshStandardMaterial({ color: PAL.laserCap, emissive: '#7fd4ff', emissiveIntensity: 0.9, roughness: 0.2 });
  M.bead = std(PAL.laserBead, { roughness: 0.18, metalness: 0.4 });
  M.wood = std('#b98561', { roughness: 0.75, metalness: 0 });
  M.woodDark = std('#855642', { roughness: 0.8, metalness: 0 });
  M.gold = std('#e0b44a', { roughness: 0.3, metalness: 0.8 });
  M.rope = std(PAL.rope, { roughness: 0.9, metalness: 0 });
  M.hoop = std('#e6cf9f', { roughness: 0.6, metalness: 0 });
  M.ready = true;
  return M;
}

const shadowy = (m) => {
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

// ───────────── 레일 ─────────────
export function makeRailPost(height) {
  const m = mats();
  const g = new THREE.Group();
  const pole = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, height, 12), m.rail));
  pole.position.y = height / 2;
  g.add(pole);
  const foot = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.12, 14), m.railDark));
  foot.position.y = 0.06;
  g.add(foot);
  const cap = shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), m.railDark));
  cap.position.y = height;
  g.add(cap);
  return mergeStatic(g);
}

export function makeRailBeam(a, b, r = 0.07) {
  const m = mats();
  const len = a.distanceTo(b);
  const g = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), m.rail));
  g.position.copy(a).lerp(b, 0.5);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3().subVectors(b, a).normalize());
  return g;
}

// 레일에 매달려 미끄러지는 집게 갈고리. 레일마다 여러 개를 돌려 쓰므로 모양은 한 번만 굽고 메시만 새로 만든다
// (금빛 물결처럼 레일이 꽉 차는 때마다 갈고리 수만큼 GPU 버퍼가 늘지 않게)
let HOOK = null;
export function makeHook() {
  if (!HOOK) HOOK = buildHook();
  const g = new THREE.Group();
  const parts = [];
  for (const src of HOOK.children) {
    if (!src.isMesh) continue;
    const mesh = new THREE.Mesh(src.geometry, src.material);
    mesh.castShadow = src.castShadow;
    mesh.receiveShadow = src.receiveShadow;
    mesh.position.copy(src.position);
    mesh.quaternion.copy(src.quaternion);
    mesh.scale.copy(src.scale);
    g.add(mesh);
    parts.push(mesh);
  }
  // 집게 자리(빈 그룹): 룩데브가 여기에 참치를 매단다
  const clawRoot = new THREE.Group();
  clawRoot.position.copy(HOOK.userData.claw.position);
  g.add(clawRoot);
  g.userData.claw = clawRoot;
  if (HOOK_BATCH) HOOK_BATCH.add(g, parts);
  return g;
}

// installHookBatch가 갈고리 그리기 묶음을 심는다. 갈고리 Group과 메시는 uuid 난수 차례를 지키도록 각각 짓는다.
// Group과 숨긴 메시는 자리·흔들림·크기를 맡고 재질별 InstancedMesh 둘이 보이는 갈고리를 한꺼번에 그린다.
// 묶음이 없으면 메시가 직접 그린다.
let HOOK_BATCH = null;
export class HookBatch {
  constructor(scene, cap = 64) {
    this.scene = scene;
    this.cap = cap;
    this.hooks = [];
    this.layers = [];
  }

  // 인스턴스 층은 첫 갈고리를 넣을 때 aside(fx.js) 안에서 짓는다. 갈고리 모양(HOOK)은 부르는 쪽에서 지은 메시·기하·재질을 쓴다.
  // 갈고리를 여기서 먼저 지으면 uuid에 쓰는 1단계 게임 난수 차례가 달라진다.
  build() {
    this.layers = HOOK.children
      .filter((o) => o.isMesh)
      .map((src) => {
        // 재질은 사본: 보통 메시(로봇팔·레이저 받침)와 같이 쓰면 three가 프로그램을 번갈아 다시 고른다
        const mesh = new THREE.InstancedMesh(src.geometry, src.material.clone(), this.cap);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        mesh.castShadow = src.castShadow;
        mesh.receiveShadow = src.receiveShadow;
        mesh.customDepthMaterial = instancedDepth();
        mesh.frustumCulled = false;
        mesh.count = 0;
        mesh.visible = false;
        this.scene.add(mesh);
        return { mesh, sphere: boundsOf(src.geometry) };
      });
  }

  add(hook, parts) {
    if (!this.layers.length) aside(() => this.build());
    for (const m of parts) m.visible = false;
    this.hooks.push({ hook, parts });
  }

  // 장면에 붙어 있고 조상까지 다 보이는 갈고리만(빈 갈고리는 장면에서 떼어 둔다: hoist.js freeHooks)
  live(o) {
    for (; o; o = o.parent) {
      if (!o.visible) return false;
      if (o === this.scene) return true;
    }
    return false;
  }

  // Game.render가 장면 행렬을 갱신한 뒤 부른다: 메시의 matrixWorld(숨겨도 갱신된다)를 그대로 인스턴스 행렬로
  update() {
    const L = this.layers;
    const n = this.n || (this.n = []);
    for (let i = 0; i < L.length; i++) n[i] = 0;
    for (const { hook, parts } of this.hooks) {
      if (!this.live(hook)) continue;
      for (let i = 0; i < L.length; i++) {
        const m = parts[i].matrixWorld;
        if (n[i] >= this.cap || !inView(m, L[i].sphere)) continue;
        L[i].mesh.setMatrixAt(n[i]++, m);
      }
    }
    for (let i = 0; i < L.length; i++) {
      const mesh = L[i].mesh;
      mesh.count = n[i];
      mesh.visible = n[i] > 0;
      sendPrefix(mesh.instanceMatrix, n[i]);
    }
  }
}

// 게임이 부팅 때 한 번: 이 뒤로 짓는 갈고리는 묶음이 그린다
export function installHookBatch(scene) {
  HOOK_BATCH = new HookBatch(scene);
  return HOOK_BATCH;
}

function buildHook() {
  const m = mats();
  const g = new THREE.Group();
  const trolley = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.16, 0.18, 2, 0.04), m.navy));
  g.add(trolley);
  const rod = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6), m.steelDark));
  rod.position.y = -0.28;
  g.add(rod);
  const clawRoot = new THREE.Group();
  clawRoot.position.y = -0.5;
  g.add(clawRoot);
  for (const s of [-1, 1]) {
    const claw = shadowy(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 12, Math.PI * 0.9), m.steelDark));
    claw.rotation.set(0, Math.PI / 2, s > 0 ? -0.2 : Math.PI + 0.2);
    claw.position.set(0, -0.06, s * 0.05);
    clawRoot.add(claw);
  }
  g.userData.claw = clawRoot;
  return mergeStatic(g);
}

// ───────────── 레이저 링 스테이션 ─────────────
// 기둥 두 개 사이에 파란 구슬 고리. 참치가 고리를 지나가면 레이저가 썬다.
export const LASER_RING_Y = 1.25;
export function makeLaserStation() {
  const m = mats();
  const g = new THREE.Group();
  const posts = [];
  for (const s of [-1, 1]) {
    const post = new THREE.Group();
    post.position.x = s * 1.05;
    const col = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.1, 14), m.post));
    col.position.y = 1.05;
    post.add(col);
    const base = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.16, 0.42, 2, 0.05), m.navy));
    base.position.y = 0.08;
    post.add(base);
    const cap = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.3, 0.3, 3, 0.08), m.cap);
    cap.position.y = 2.2;
    post.add(cap);
    // 고리를 잡는 팔
    const arm = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 8), m.post));
    arm.rotation.z = Math.PI / 2;
    arm.position.set(-s * 0.18, LASER_RING_Y, 0);
    post.add(arm);
    g.add(post);
    posts.push(post);
  }
  // 구슬 고리
  const n = 30;
  const R = 0.78;
  const beads = [];
  const beadGeo = new THREE.SphereGeometry(0.085, 10, 8);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const b = beadGeo.clone();
    b.translate(Math.cos(a) * R, 0, Math.sin(a) * R);
    beads.push(b);
  }
  const ring = shadowy(new THREE.Mesh(mergeGeometries(beads), m.bead));
  ring.position.y = LASER_RING_Y;
  g.add(ring);
  const wire = new THREE.Mesh(new THREE.TorusGeometry(R, 0.02, 6, 48), m.steelDark);
  wire.rotation.x = Math.PI / 2;
  wire.position.y = LASER_RING_Y;
  g.add(wire);
  // 레이저 막(자를 때만 번쩍)
  const sheetMat = new THREE.MeshBasicMaterial({ color: '#d8a8ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const sheet = new THREE.Mesh(new THREE.CircleGeometry(R - 0.06, 40), sheetMat);
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.y = LASER_RING_Y;
  g.add(sheet);
  const beamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.1, 6), beamMat);
  beam.rotation.z = Math.PI / 2;
  beam.position.y = LASER_RING_Y;
  g.add(beam);
  const glowMat = new THREE.MeshBasicMaterial({ color: '#b78bff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.1, 8), glowMat);
  glow.rotation.z = Math.PI / 2;
  glow.position.y = LASER_RING_Y;
  g.add(glow);
  const caps = posts.map((p) => p.children[2]);
  mergeStatic(g, (o) => o === ring || o === sheet || o === beam || o === glow);
  return { root: g, ring, sheet, beam, glow, posts, caps };
}

// ───────────── 로봇팔 ─────────────
// 기둥(회전) → 어깨 → 위팔(L1) → 팔꿈치 → 아래팔(L2) → 손목 → 집게 셋
export const ARM = { base: 1.9, L1: 2.3, L2: 2.0, claw: 0.55 };
export function makeRobotArm() {
  const m = mats();
  const root = new THREE.Group();
  const plate = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.18, 24), m.navy));
  plate.position.y = 0.09;
  root.add(plate);
  const yaw = new THREE.Group();
  root.add(yaw);
  const col = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, ARM.base, 20), m.blue));
  col.position.y = ARM.base / 2;
  yaw.add(col);
  const band = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.14, 20), m.blueDark));
  band.position.y = 0.35;
  yaw.add(band);
  const shoulder = new THREE.Group();
  shoulder.position.y = ARM.base;
  yaw.add(shoulder);
  const hub = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.62, 18), m.blueDark));
  hub.rotation.z = Math.PI / 2;
  shoulder.add(hub);
  const upper = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.34, ARM.L1, 0.34, 3, 0.1), m.blue));
  upper.position.y = ARM.L1 / 2;
  shoulder.add(upper);
  const elbow = new THREE.Group();
  elbow.position.y = ARM.L1;
  shoulder.add(elbow);
  const ehub = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.5, 16), m.blueDark));
  ehub.rotation.z = Math.PI / 2;
  elbow.add(ehub);
  const fore = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.26, ARM.L2, 0.26, 3, 0.08), m.blue));
  fore.position.y = ARM.L2 / 2;
  elbow.add(fore);
  const wrist = new THREE.Group();
  wrist.position.y = ARM.L2;
  elbow.add(wrist);
  const whub = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.22, 14), m.navy));
  whub.position.y = 0.08;
  wrist.add(whub);
  const claws = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const c = new THREE.Group();
    c.rotation.y = a;
    const finger = new THREE.Group();
    finger.position.set(0, 0.16, 0.12);
    const seg1 = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.32, 0.07, 2, 0.025), m.steel));
    seg1.position.y = 0.16;
    finger.add(seg1);
    const seg2 = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.24, 0.06, 2, 0.02), m.steel));
    seg2.position.set(0, 0.38, -0.05);
    seg2.rotation.x = -0.6;
    finger.add(seg2);
    // 같은 재질과 그림자를 쓰는 손가락 마디 둘을 한 덩어리로 그린다. uuid 난수 차례를 지키도록 마디는 1단계 해금 때
    // 게임 난수로 짓고, 합치기만 aside(fx.js) 안에서 한다. 손가락 Group은 그대로 돌아간다(robotarm.js).
    // 쌍집게의 금빛 재질은 손가락 아래 메시를 돌며 바꾼다.
    aside(() => mergeStatic(finger, undefined, { exact: true }));
    c.add(finger);
    wrist.add(c);
    claws.push(finger);
  }
  return { root, yaw, shoulder, elbow, wrist, claws };
}

// ───────────── 그물 윈치 ─────────────
function spikedRoller(len, r) {
  const m = mats();
  const g = new THREE.Group();
  const cyl = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 22), m.steel));
  cyl.rotation.z = Math.PI / 2;
  g.add(cyl);
  const spikes = [];
  const cone = new THREE.ConeGeometry(0.05, 0.11, 6);
  for (let i = 0; i < 7; i++) {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + (i % 2) * 0.39;
      const c = cone.clone();
      c.translate(0, r + 0.04, 0);
      c.rotateX(a);
      c.translate(-len / 2 + 0.18 + i * ((len - 0.36) / 6), 0, 0);
      spikes.push(c);
    }
  }
  g.add(shadowy(new THREE.Mesh(mergeGeometries(spikes), m.steel)));
  for (const x of [-len / 2 + 0.06, len / 2 - 0.06, 0]) {
    const band = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(r + 0.025, r + 0.025, 0.07, 22), m.gold));
    band.rotation.z = Math.PI / 2;
    band.position.x = x;
    g.add(band);
  }
  mergeStatic(g);
  g.userData.dynamic = true;
  return g;
}

function gearGeometry(R, teeth, thick) {
  const s = new THREE.Shape();
  const inner = R * 0.82;
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const a1 = a0 + (Math.PI * 2) / teeth;
    const p = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
    const pts = [p(a0, inner), p(a0 + (a1 - a0) * 0.2, R), p(a0 + (a1 - a0) * 0.5, R), p(a0 + (a1 - a0) * 0.7, inner)];
    if (i === 0) s.moveTo(...pts[0]);
    for (const q of pts) s.lineTo(...q);
  }
  s.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, R * 0.25, 0, Math.PI * 2, true);
  s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
  g.translate(0, 0, -thick / 2);
  return g;
}

function ropeTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = PAL.rope;
  g.fillRect(0, 0, 64, 64);
  for (let i = -64; i < 128; i += 10) {
    g.strokeStyle = 'rgba(150,120,70,0.55)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 32, 64);
    g.stroke();
    g.strokeStyle = 'rgba(255,248,225,0.6)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(i + 4, 0);
    g.lineTo(i + 36, 64);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

let ROPE_TEX = null;
function ropeMaterial(repeat = [4, 1]) {
  if (!ROPE_TEX) ROPE_TEX = ropeTexture();
  const t = ROPE_TEX.clone();
  t.needsUpdate = true;
  t.repeat.set(...repeat);
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
}

// 그물 주머니 텍스처(흰 밧줄 격자, 알파)
function netTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256);
  g.strokeStyle = '#fbf6ea';
  g.lineWidth = 9;
  for (let i = 0; i <= 256; i += 32) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, 256);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i);
    g.lineTo(256, i);
    g.stroke();
  }
  g.fillStyle = '#e9dcc0';
  for (let x = 0; x <= 256; x += 32) for (let y = 0; y <= 256; y += 32) g.fillRect(x - 6, y - 6, 12, 12);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 2);
  t.anisotropy = 4;
  return t;
}

export function makeNetWinch() {
  const m = mats();
  const root = new THREE.Group();
  // 받침: 둥근 나무 상자 + 테두리
  const frame = shadowy(new THREE.Mesh(new RoundedBoxGeometry(3.0, 0.34, 1.6, 3, 0.1), m.wood));
  frame.position.y = 0.17;
  root.add(frame);
  const lip = shadowy(new THREE.Mesh(new RoundedBoxGeometry(3.12, 0.12, 1.72, 2, 0.05), m.woodDark));
  lip.position.y = 0.36;
  root.add(lip);
  const tray = shadowy(new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.1, 1.3, 2, 0.04), std('#8f6249', { roughness: 0.85 })));
  tray.position.set(-0.3, 0.42, 0);
  root.add(tray);
  // 가시 롤러 둘
  const rollers = [];
  for (const z of [-0.34, 0.34]) {
    const r = spikedRoller(1.95, 0.25);
    r.position.set(-0.3, 0.72, z);
    root.add(r);
    rollers.push(r);
  }
  // 롤러 받침 기둥
  for (const x of [-1.32, 0.72]) {
    for (const z of [-0.34, 0.34]) {
      const s = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.5, 0.14, 2, 0.03), m.woodDark));
      s.position.set(x, 0.55, z);
      root.add(s);
    }
  }
  // 밧줄 드럼 + 옆 판
  const drum = new THREE.Group();
  drum.position.set(1.12, 0.78, 0);
  const core = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.7, 26), ropeMaterial([6, 2])));
  core.rotation.z = Math.PI / 2;
  drum.add(core);
  for (let i = 0; i < 6; i++) {
    const coil = shadowy(new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.055, 8, 28), m.rope));
    coil.rotation.y = Math.PI / 2;
    coil.position.x = -0.29 + i * 0.116;
    drum.add(coil);
  }
  for (const x of [-0.4, 0.4]) {
    const flange = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.06, 26), m.woodDark));
    flange.rotation.z = Math.PI / 2;
    flange.position.x = x;
    drum.add(flange);
  }
  root.add(drum);
  for (const z of [-0.62, 0.62]) {
    const s = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.66, 0.16, 2, 0.04), m.woodDark));
    s.position.set(1.12, 0.6, z * 0.75);
    root.add(s);
  }
  // 톱니(옆)
  const gear = shadowy(new THREE.Mesh(gearGeometry(0.62, 14, 0.12), m.steel));
  gear.rotation.y = Math.PI / 2;
  const gearG = new THREE.Group();
  gearG.position.set(1.62, 0.78, 0);
  gearG.add(gear);
  const nut = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.2, 6), m.navy));
  nut.rotation.z = Math.PI / 2;
  gearG.add(nut);
  root.add(gearG);
  mergeStatic(drum);
  mergeStatic(gearG);
  drum.userData.dynamic = true;
  gearG.userData.dynamic = true;
  mergeStatic(root);
  // 나무 받침·쟁반, 롤러, 드럼, 톱니처럼 색·거칠기만 다른 부품은 mergePBR로 부위별로 합쳐 본 장면과 그림자에서 각각 6번 그린다.
  // 그리기용 덩어리는 따로 도는 난수 안에서 짓는다.
  aside(() => {
    for (const grp of [root, ...rollers, drum, gearG]) mergePBR(grp);
  });
  return { root, rollers, drum, gear: gearG };
}

// 그물: 대나무 테 + 묶음 + 흰 밧줄 주머니
export function makeNetHoop(R = 1.3) {
  const m = mats();
  const g = new THREE.Group();
  const hoop = shadowy(new THREE.Mesh(new THREE.TorusGeometry(R, 0.075, 10, 56), m.hoop));
  hoop.rotation.x = Math.PI / 2;
  g.add(hoop);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 6, 12), m.rope);
    tie.position.set(Math.cos(a) * R, 0, Math.sin(a) * R);
    tie.rotation.y = -a;
    g.add(tie);
  }
  const bagMat = new THREE.MeshStandardMaterial({ map: netTexture(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 });
  const bag = new THREE.Mesh(new THREE.SphereGeometry(R * 0.98, 28, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), bagMat);
  bag.scale.y = 0.75;
  bag.castShadow = true;
  g.add(bag);
  mergeStatic(g, (o) => o === bag);
  return { root: g, bag };
}

// ───────────── 발자국 발판 ─────────────
function footprintTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = PAL.button;
  g.fillRect(0, 0, 128, 128);
  const grad = g.createRadialGradient(64, 54, 10, 64, 64, 80);
  grad.addColorStop(0, 'rgba(255,255,255,0.18)');
  grad.addColorStop(1, 'rgba(0,0,0,0.06)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = PAL.buttonDark;
  const foot = (x, y, flip) => {
    g.save();
    g.translate(x, y);
    g.rotate(flip ? 0.18 : -0.18);
    g.beginPath();
    g.ellipse(0, 0, 11, 17, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(0, 25, 9, 9, 0, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.arc(-7 + i * 7, -22 - (i === 1 ? 2 : 0), 3.5, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  };
  foot(46, 58, false);
  foot(82, 50, true);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeFootButton() {
  const g = new THREE.Group();
  const line = new THREE.Mesh(new RoundedBoxGeometry(1.62, 0.06, 1.62, 3, 0.2), new THREE.MeshBasicMaterial({ color: '#2a2d33' }));
  line.position.y = 0.03;
  g.add(line);
  const rim = shadowy(new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.12, 1.5, 3, 0.18), std(PAL.buttonRim, { roughness: 0.6, metalness: 0 })));
  rim.position.y = 0.07;
  g.add(rim);
  const topMat = new THREE.MeshStandardMaterial({ map: footprintTexture(), roughness: 0.45, emissive: '#000000' });
  const side = std(PAL.buttonDark, { roughness: 0.5, metalness: 0 });
  // 상자의 면 묶음 여섯(+x, -x, +y, -y, +z, -z) 가운데 윗면(+y)만 발자국 재질이다. 묶음마다 따로 그리면 발판 하나가 본 장면 6번·
  // 그림자 6번이라, 옆면 다섯을 한 묶음으로 모아 두 번씩만 그린다(삼각형·재질은 그대로)
  const topGeo = regroup(new RoundedBoxGeometry(1.14, 0.22, 1.14, 3, 0.09), [0, 0, 1, 0, 0, 0]);
  const top = shadowy(new THREE.Mesh(topGeo, [side, topMat]));
  top.position.y = 0.2;
  g.add(top);
  g.userData.top = top;
  g.userData.topMat = topMat;
  mergeStatic(g, (o) => o === top);
  if (BUTTON_BATCH) BUTTON_BATCH.add(g);
  return g;
}

// installButtonBatch가 발자국 발판 그리기 묶음을 심는다. 발판은 uuid 난수 차례를 지키도록 각각 지어 자리·눌림·크기를 맡긴다.
// 테두리 선·테·윗판의 세 층이 발판을 한꺼번에 그린다. 층은 HookBatch와 같이 aside 안에서 짓는다.
// 눌린 발판의 윗판만 발판마다 다른 발광 재질을 써 제 메시가 그린다.
// 묶음이 없으면 메시가 직접 그린다.
let BUTTON_BATCH = null;
const btnParts = (btn) => {
  const top = btn.userData.top;
  let line = null;
  let rim = null;
  for (const o of btn.children) {
    if (!o.isMesh || o === top) continue;
    if (o.material.isMeshBasicMaterial) line = o;
    else rim = o;
  }
  return [line, rim, top];
};
export class ButtonBatch {
  constructor(scene, cap = 24) {
    this.scene = scene;
    this.cap = cap;
    this.btns = [];
    this.layers = [];
  }

  // 첫 발판의 기하·재질(모든 발판이 같다)로 층 셋. 재질은 사본(HookBatch와 같은 까닭), 윗판 발자국 재질은 안 눌린 값(emissive 0)
  build(parts) {
    this.layers = parts.map((src) => {
      const mat = Array.isArray(src.material) ? src.material.map((m) => m.clone()) : src.material.clone();
      if (Array.isArray(mat)) for (const m of mat) if (m.emissive) m.emissive.setRGB(0, 0, 0);
      const mesh = new THREE.InstancedMesh(src.geometry, mat, this.cap);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.castShadow = src.castShadow;
      mesh.receiveShadow = src.receiveShadow;
      mesh.customDepthMaterial = instancedDepth();
      // 묶음째 거르기: 프레임마다 인스턴스 경계 구를 다시 재서 본 장면은 카메라 절두체로, 그림자는 fx.js cullShadows로.
      // 그림자만 화면에 닿는 발판뿐이면 본 장면에서는 묶음을 그리지 않는다
      mesh.frustumCulled = true;
      mesh.count = 0;
      mesh.visible = false;
      this.scene.add(mesh);
      // 그림자를 드리우지 않는 층(테두리 선)은 화면 안 발판만, 드리우는 층은 그림자가 화면에 닿는 발판까지
      return { mesh, sphere: boundsOf(src.geometry), test: src.castShadow ? inView : inCamera };
    });
  }

  add(btn) {
    const parts = btnParts(btn);
    if (parts.some((p) => !p)) return;
    if (!this.layers.length) aside(() => this.build(parts));
    for (const m of parts) m.visible = false;
    this.btns.push({ btn, parts, mat: btn.userData.topMat });
  }

  live(o) {
    for (; o; o = o.parent) {
      if (!o.visible) return false;
      if (o === this.scene) return true;
    }
    return false;
  }

  // Game.render가 장면 행렬을 갱신한 뒤 부른다(숨긴 메시의 matrixWorld도 갱신된다)
  update() {
    const L = this.layers;
    const n = this.n || (this.n = []);
    for (let i = 0; i < L.length; i++) n[i] = 0;
    for (const b of this.btns) {
      const top = b.parts[2];
      // 눌려 빛나는 윗판은 제 재질로(대리 메시를 보인다)
      const e = b.mat.emissive;
      top.visible = e.r !== 0 || e.g !== 0 || e.b !== 0;
      if (!this.live(b.btn)) continue;
      for (let i = 0; i < L.length; i++) {
        if (i === 2 && top.visible) continue;
        const m = b.parts[i].matrixWorld;
        if (n[i] >= this.cap || !L[i].test(m, L[i].sphere)) continue;
        L[i].mesh.setMatrixAt(n[i]++, m);
      }
    }
    for (let i = 0; i < L.length; i++) {
      const mesh = L[i].mesh;
      mesh.count = n[i];
      mesh.visible = n[i] > 0;
      if (n[i] > 0) mesh.computeBoundingSphere();
      sendPrefix(mesh.instanceMatrix, n[i]);
    }
  }
}

// 게임이 부팅 때 한 번: 이 뒤로 짓는 발판은 묶음이 그린다
export function installButtonBatch(scene) {
  BUTTON_BATCH = new ButtonBatch(scene);
  return BUTTON_BATCH;
}

// 기하의 면 묶음을 재질 칸 번호(mats[묶음 번호]) 순서로 다시 모은다: 같은 재질의 면이 이어지면 three가 한 번에 그린다.
// 묶음의 start·count는 색인 기하면 색인 칸, 색인 없는 기하(RoundedBoxGeometry)면 정점 칸이다: 그 칸들을 묶음 순서로 옮겨 적는다
function regroup(geo, mats) {
  const groups = geo.groups.map((gr, i) => ({ ...gr, m: mats[i] }));
  const order = [...new Set(mats)].sort((a, b) => a - b);
  const arrays = geo.index ? [[geo.index.array, 1]] : Object.values(geo.attributes).map((a) => [a.array, a.itemSize]);
  const outs = arrays.map(([arr]) => new arr.constructor(arr.length));
  geo.clearGroups();
  let w = 0;
  for (const m of order) {
    const start = w;
    for (const gr of groups) {
      if (gr.m !== m) continue;
      arrays.forEach(([arr, k], j) => outs[j].set(arr.subarray(gr.start * k, (gr.start + gr.count) * k), w * k));
      w += gr.count;
    }
    geo.addGroup(start, w - start, m);
  }
  arrays.forEach(([arr], j) => arr.set(outs[j]));
  return geo;
}

export function pressFootButton(btn, pressed, dt, t) {
  const top = btn.userData.top;
  const target = pressed ? 0.13 : 0.2;
  top.position.y += (target - top.position.y) * Math.min(1, dt * 14);
  btn.userData.topMat.emissive.setRGB(pressed ? 0.22 + Math.sin(t * 8) * 0.07 : 0, pressed ? 0.15 : 0, 0);
}
