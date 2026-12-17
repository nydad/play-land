// 모양들: 눈 덮인 몽실 나무, 전나무, 바위, 헛간, 울타리, 트랙터, 호박, 짚더미, 눈사람, 이글루, 수정, 집…
// 그리고 썰매 탄 친구들(수달·펭귄·여우·곰·토끼). 모두 작은 도형을 꼭짓점 색으로 칠해 합친다.
// 모델은 { base, glow, ice, spin } 기하 묶음: base는 빛을 받는 몸, glow는 스스로 빛나는 곳, ice는 비치는 얼음.
// 기준: 앞은 -z, 오른쪽은 +x, 바닥은 y = 0.
import * as THREE from 'three';
import { B, blob, C, CAP, D, groundShade, I, K, L, merge, O, paint, part, place, S, snowCover, T } from './kit.js';

const model = ({ base = [], glow = [], ice = [], spin = null, spinAt = null }) => ({
  base: base.length ? merge(base) : null,
  glow: glow.length ? merge(glow) : null,
  ice: ice.length ? merge(ice) : null,
  spin: spin ? merge(spin) : null,
  spinAt,
});
const SNOW = '#ffffff';
const UNDER = '#aab8d6';
const BARK = '#5b3f2e';
const WOOD = '#9a6a43';
const WOOD_D = '#6e4a2f';

function rnd(seed) {
  let a = seed * 9301 + 49297;
  return () => ((a = (a * 9301 + 49297) % 233280) / 233280);
}

// ── 나무: 굵은 줄기·가지 위에 눈뭉치가 소복
function puffyTree(seed, far = false) {
  const r = rnd(seed);
  const base = [];
  const lean = (r() - 0.5) * 0.12;
  base.push(part(C(0.17, 0.3, 2.8, 9), BARK, { y: 1.4, rz: lean, top: '#6c4c36', from: 0, to: 2.8 }));
  base.push(part(C(0.12, 0.17, 1.4, 8), BARK, { x: Math.sin(lean) * -2.7, y: 3.3, rz: lean * 2 }));
  for (let k = 0; k < (far ? 0 : 5); k++) {
    const a = (k / 5) * Math.PI * 2 + r();
    const len = 1.1 + r() * 0.6;
    const y = 1.9 + r() * 1.3;
    base.push(part(C(0.05, 0.1, len, 6), BARK, { x: Math.cos(a) * len * 0.4, y: y + len * 0.25, z: Math.sin(a) * len * 0.4, rz: -Math.cos(a) * 1.0, rx: Math.sin(a) * 1.0 }));
  }
  // 눈뭉치 덩이
  const puffs = [[0, 3.7, 0, 1.45]];
  const n = 6 + Math.floor(r() * 3);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + r() * 0.5;
    const d = 1.0 + r() * 0.55;
    puffs.push([Math.cos(a) * d, 2.8 + r() * 1.1, Math.sin(a) * d, 0.75 + r() * 0.45]);
  }
  puffs.push([(r() - 0.5) * 0.6, 4.75 + r() * 0.3, (r() - 0.5) * 0.6, 0.85 + r() * 0.2]);
  puffs.forEach(([x, y, z, rad], k) => {
    if (far && k > 5) return;
    const g = place(blob(rad * (far && k === 0 ? 1.15 : 1), { detail: far || (k > 1 && k < puffs.length - 1) ? 1 : 2, amp: 0.2, freq: 2.6, seed: seed * 7 + k, sy: 0.82 }), { x, y, z });
    paint(g, '#f6f9ff');
    snowCover(g, { snow: '#ffffff', under: '#93a6c8', t0: -0.2, t1: 0.5 });
    base.push(g);
  });
  return model({ base });
}
function pineTree(seed) {
  const r = rnd(seed);
  const base = [part(C(0.16, 0.24, 1.4, 8), BARK, { y: 0.7 })];
  const tiers = 4;
  for (let k = 0; k < tiers; k++) {
    const t = k / (tiers - 1);
    const rad = 2.0 - t * 1.3 + r() * 0.15;
    const y = 1.1 + k * 1.35;
    const h = 2.2 - t * 0.5;
    const g = part(K(rad, h, 10), '#2f5b4b', { y: y + h / 2, ry: r() * 3, top: '#3e7560', from: y, to: y + h });
    base.push(g);
    // 가지 위 눈 덮개(조금 작고 위로)
    const cap = part(K(rad * 0.94, h * 0.62, 10), SNOW, { y: y + h * 0.62, ry: r() * 3 });
    snowCover(cap, { snow: '#ffffff', under: '#9fb3d4', t0: -0.4, t1: 0.3 });
    base.push(cap);
  }
  base.push(part(blob(0.35, { detail: 1, seed }), SNOW, { y: 1.1 + tiers * 1.35 + 0.2 }));
  return model({ base });
}
function rock(seed, big = false) {
  const g = blob(1, { detail: 1, amp: 0.35, freq: 1.3, seed: seed * 3 });
  g.scale(big ? 2.0 : 1.15, big ? 1.4 : 0.85, big ? 1.8 : 1.05);
  g.translate(0, big ? 0.9 : 0.45, 0);
  g.computeVertexNormals();
  paint(g, '#878d99', { jitter: 0.16, seed });
  snowCover(g, { snow: '#ffffff', t0: 0.45, t1: 0.75 });
  return model({ base: [g] });
}
function cliff(seed) {
  const r = rnd(seed);
  const base = [];
  for (let k = 0; k < 4; k++) {
    const g = blob(1, { detail: 1, amp: 0.4, freq: 1.2, seed: seed * 5 + k });
    const sx = 2.2 + r() * 2, sy = 2.5 + r() * 3.5, sz = 2 + r() * 1.5;
    g.scale(sx, sy, sz);
    g.translate((r() - 0.5) * 4, sy * 0.7, (r() - 0.5) * 3);
    g.computeVertexNormals();
    paint(g, '#7a8190', { jitter: 0.2, seed: seed + k });
    snowCover(g, { snow: '#ffffff', t0: 0.4, t1: 0.7 });
    base.push(g);
  }
  return model({ base });
}

function snowman() {
  const base = [
    part(blob(0.62, { seed: 3, amp: 0.06 }), SNOW, { y: 0.55 }),
    part(blob(0.46, { seed: 4, amp: 0.05 }), SNOW, { y: 1.32 }),
    part(blob(0.34, { seed: 5, amp: 0.04 }), SNOW, { y: 1.92 }),
    part(K(0.06, 0.32, 8), '#ff8a1f', { y: 1.92, z: -0.44, rx: -Math.PI / 2 }),
    part(S(0.045, 8, 6), '#1b1b22', { x: -0.12, y: 2.02, z: -0.29 }),
    part(S(0.045, 8, 6), '#1b1b22', { x: 0.12, y: 2.02, z: -0.29 }),
    part(T(0.36, 0.08, 8, 16), '#e8463f', { y: 1.66, rx: Math.PI / 2 }),
    part(B(0.16, 0.5, 0.05), '#e8463f', { x: 0.22, y: 1.45, z: -0.34, rz: 0.2 }),
    part(C(0.28, 0.3, 0.06, 14), '#2a2d3a', { y: 2.2 }),
    part(C(0.2, 0.2, 0.34, 14), '#2a2d3a', { y: 2.38 }),
    part(S(0.05, 6, 5), '#2a2d3a', { y: 1.36, z: -0.45 }),
    part(S(0.05, 6, 5), '#2a2d3a', { y: 1.18, z: -0.44 }),
  ];
  snowCover(base[0], { under: UNDER, t0: -1, t1: -0.5 });
  return model({ base });
}
function pumpkin(seed = 1) {
  const g = S(0.55, 18, 12);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const a = Math.atan2(v.z, v.x);
    const k = 1 - 0.07 * Math.abs(Math.sin(a * 4));
    p.setXYZ(i, v.x * k, v.y * 0.72, v.z * k);
  }
  g.computeVertexNormals();
  g.translate(0, 0.4, 0);
  const base = [paint(g, '#ff8a1c', { top: '#ffa53a', from: 0, to: 0.8, seed })];
  base.push(part(C(0.05, 0.07, 0.22, 6), '#4c6b2a', { y: 0.86, rz: 0.2 }));
  base.push(part(blob(0.22, { seed, amp: 0.1 }), SNOW, { y: 0.78, sy: 0.35 }));
  return model({ base });
}
function hay() {
  const g = C(0.6, 0.6, 2.0, 16);
  g.rotateZ(Math.PI / 2);
  g.translate(0, 0.6, 0);
  const base = [paint(g, '#d9b04f', { jitter: 0.12 })];
  for (const x of [-1.01, 1.01]) base.push(part(C(0.45, 0.45, 0.02, 14), '#c49a3a', { x, y: 0.6, rz: Math.PI / 2 }));
  base.push(part(blob(0.5, { seed: 2, amp: 0.15 }), SNOW, { y: 1.1, sx: 1.9, sy: 0.3, sz: 0.9 }));
  return model({ base });
}
function scarecrow() {
  return model({ base: [
    part(C(0.06, 0.07, 2.3, 6), WOOD_D, { y: 1.15 }),
    part(B(1.7, 0.08, 0.08), WOOD_D, { y: 1.55 }),
    part(B(0.75, 0.8, 0.35), '#4e7fc4', { y: 1.35, jitter: 0.1 }),
    part(B(0.8, 0.1, 0.36), '#c43c3c', { y: 1.7 }),
    part(S(0.26, 12, 9), '#e3cfa1', { y: 2.0 }),
    part(C(0.55, 0.55, 0.04, 14), '#d9b04f', { y: 2.15 }),
    part(K(0.26, 0.35, 12), '#d9b04f', { y: 2.33 }),
    part(S(0.03, 6, 5), '#222', { x: -0.08, y: 2.04, z: -0.24 }),
    part(S(0.03, 6, 5), '#222', { x: 0.08, y: 2.04, z: -0.24 }),
    part(K(0.08, 0.2, 6), '#d9b04f', { x: -0.85, y: 1.55, rz: Math.PI / 2 }),
    part(K(0.08, 0.2, 6), '#d9b04f', { x: 0.85, y: 1.55, rz: -Math.PI / 2 }),
  ] });
}
// 울타리 한 칸(옆으로 4m)
function fence(len = 4) {
  const base = [];
  for (const x of [-len / 2 + 0.1, 0, len / 2 - 0.1]) {
    base.push(part(B(0.16, 1.15, 0.16), WOOD_D, { x, y: 0.57, jitter: 0.1 }));
    base.push(part(blob(0.13, { seed: x * 10 + 3, amp: 0.1 }), SNOW, { x, y: 1.17, sy: 0.6 }));
  }
  for (const y of [0.45, 0.85]) {
    base.push(part(B(len, 0.13, 0.07), WOOD, { y, jitter: 0.12 }));
    base.push(part(B(len, 0.05, 0.1), SNOW, { y: y + 0.09 }));
  }
  return model({ base });
}
function log() {
  const g = C(0.38, 0.4, 4.8, 12);
  g.rotateZ(Math.PI / 2);
  g.translate(0, 0.38, 0);
  return model({ base: [paint(g, '#6b4a33', { jitter: 0.15 }), part(B(4.6, 0.08, 0.4), SNOW, { y: 0.76 })] });
}
function tractor() {
  const blue = '#2d63c8', dark = '#1f2430';
  const base = [
    part(B(1.4, 0.7, 3.2), blue, { y: 0.95, z: 0.1 }),
    part(B(1.2, 0.75, 1.7), blue, { y: 1.45, z: -0.7, top: '#3d79e0', from: 1.1, to: 1.8 }),
    part(B(1.3, 0.12, 1.8), '#3d79e0', { y: 1.86, z: -0.7 }),
    part(B(1.5, 0.1, 1.5), blue, { y: 2.62, z: 0.75 }),
    part(blob(0.6, { seed: 8, amp: 0.1 }), SNOW, { y: 2.72, z: 0.75, sx: 1.25, sy: 0.22, sz: 1.25 }),
    part(B(0.1, 1.3, 0.1), dark, { x: -0.68, y: 1.95, z: 0.05 }),
    part(B(0.1, 1.3, 0.1), dark, { x: 0.68, y: 1.95, z: 0.05 }),
    part(B(0.1, 1.3, 0.1), dark, { x: -0.68, y: 1.95, z: 1.45 }),
    part(B(0.1, 1.3, 0.1), dark, { x: 0.68, y: 1.95, z: 1.45 }),
    part(C(0.07, 0.07, 0.8, 8), '#333', { x: 0.4, y: 2.15, z: -1.2 }),
    part(B(1.3, 0.25, 0.15), '#cfd6e0', { y: 1.0, z: -1.55 }),
  ];
  for (const x of [-0.95, 0.95]) {
    base.push(part(C(0.78, 0.78, 0.55, 16), dark, { x, y: 0.78, z: 0.85, rz: Math.PI / 2 }));
    base.push(part(C(0.4, 0.4, 0.57, 12), '#3d79e0', { x, y: 0.78, z: 0.85, rz: Math.PI / 2 }));
    base.push(part(C(0.45, 0.45, 0.4, 14), dark, { x: x * 0.85, y: 0.45, z: -1.1, rz: Math.PI / 2 }));
  }
  const ice = [part(B(1.35, 0.95, 1.3), '#a9d6ff', { y: 2.05, z: 0.75 })];
  const glow = [part(S(0.1, 8, 6), '#fff3c4', { x: -0.45, y: 1.3, z: -1.56 }), part(S(0.1, 8, 6), '#fff3c4', { x: 0.45, y: 1.3, z: -1.56 })];
  return model({ base, ice, glow });
}
function igloo() {
  const g = new THREE.SphereGeometry(2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c1 = new THREE.Color('#ffffff'), c2 = new THREE.Color('#cfdcf0'), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i));
    const row = Math.floor(y / 0.42);
    const line = Math.abs(((y / 0.42) % 1) - 0.5) > 0.42 || Math.abs((((a / (Math.PI * 2)) * 14 + row * 0.5) % 1) - 0.5) > 0.45;
    t.copy(line ? c2 : c1);
    col.set([t.r, t.g, t.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const tunnel = new THREE.CylinderGeometry(0.75, 0.75, 1.4, 12, 1, false, 0, Math.PI);
  tunnel.rotateZ(Math.PI / 2);
  tunnel.rotateY(Math.PI / 2);
  return model({ base: [g, paint(place(tunnel, { y: 0, z: -2.0 }), '#f4f8ff'), part(B(0.9, 0.9, 0.1), '#2b3550', { y: 0.4, z: -2.72 })] });
}
function crate(hut = false) {
  if (!hut) return model({ base: [part(B(1.2, 1.2, 1.2), WOOD, { y: 0.6, jitter: 0.15 }), part(B(1.25, 0.1, 1.25), WOOD_D, { y: 1.15 }), part(B(1.1, 0.12, 1.1), SNOW, { y: 1.25 })] });
  // 얼음 낚시 오두막
  const roofL = part(B(1.6, 0.1, 2.5), '#c9473f', { x: -0.62, y: 2.25, rz: 0.55 });
  const roofR = part(B(1.6, 0.1, 2.5), '#c9473f', { x: 0.62, y: 2.25, rz: -0.55 });
  return model({ base: [
    part(B(2.2, 1.9, 2.2), '#8a5a36', { y: 0.95, jitter: 0.1 }),
    part(B(2.3, 0.6, 0.02), '#7a4c2c', { y: 2.2, z: 1.1 }),
    roofL, roofR,
    part(B(1.7, 0.18, 2.55), SNOW, { x: -0.6, y: 2.36, rz: 0.55 }),
    part(B(1.7, 0.18, 2.55), SNOW, { x: 0.6, y: 2.36, rz: -0.55 }),
    part(B(0.7, 1.3, 0.05), '#5a3a22', { y: 0.65, z: -1.12 }),
  ], glow: [part(B(0.45, 0.4, 0.05), '#ffd27a', { x: 0.6, y: 1.3, z: -1.12 })] });
}
function chimney() {
  return model({ base: [
    part(B(1.0, 2.0, 1.0), '#a8483d', { y: 1.0, jitter: 0.12 }),
    part(B(1.15, 0.2, 1.15), '#7d342c', { y: 2.0 }),
    part(blob(0.5, { seed: 4, amp: 0.1 }), SNOW, { y: 2.13, sx: 1.1, sy: 0.3, sz: 1.1 }),
  ] });
}
function vent() {
  return model({ base: [
    part(C(0.32, 0.36, 0.9, 12), '#9aa3ad', { y: 0.45 }),
    part(C(0.5, 0.2, 0.25, 12), '#b5bec8', { y: 1.0 }),
    part(blob(0.4, { seed: 2, amp: 0.1 }), SNOW, { y: 1.14, sy: 0.25 }),
  ] });
}
function pipe() {
  const g = C(0.22, 0.22, 5.0, 12);
  g.rotateZ(Math.PI / 2);
  g.translate(0, 0.45, 0);
  return model({ base: [
    paint(g, '#8f969e'),
    part(B(0.2, 0.45, 0.4), '#6b7179', { x: -2, y: 0.22 }),
    part(B(0.2, 0.45, 0.4), '#6b7179', { x: 2, y: 0.22 }),
    part(C(0.3, 0.3, 0.12, 12), '#6b7179', { x: 0, y: 0.45, rz: Math.PI / 2 }),
    part(B(4.8, 0.06, 0.2), SNOW, { y: 0.69 }),
  ] });
}
function crystal(seed = 1) {
  const r = rnd(seed);
  const glow = [];
  const cols = ['#5fe6ff', '#8fb6ff', '#c88cff'];
  for (let k = 0; k < 4; k++) {
    const h = 1.5 + r() * 1.4;
    glow.push(part(O(0.4, 0), cols[k % 3], { x: (r() - 0.5) * 0.8, y: h * 0.5, z: (r() - 0.5) * 0.8, sy: h / 0.8, rz: (r() - 0.5) * 0.6, rx: (r() - 0.5) * 0.6, top: '#ffffff', from: 0, to: h * 1.4 }));
  }
  const base = [part(blob(0.6, { detail: 1, seed, amp: 0.3 }), '#4a5270', { y: 0.15, sy: 0.5 })];
  return model({ base, ice: glow });
}
function lantern(post = false) {
  const h = post ? 2.2 : 2.9;
  return model({
    base: [
      part(C(0.08, 0.1, h, 8), '#3b2e2a', { y: h / 2 }),
      part(B(0.36, 0.06, 0.36), '#3b2e2a', { y: h + 0.02 }),
      part(K(0.3, 0.25, 4), '#3b2e2a', { y: h + 0.5, ry: Math.PI / 4 }),
      part(blob(0.18, { seed: 3, amp: 0.1 }), SNOW, { y: h + 0.62, sy: 0.4 }),
    ],
    glow: [part(B(0.26, 0.34, 0.26), '#ffcf6b', { y: h + 0.22 })],
  });
}
function snowball() {
  const g = blob(1.1, { detail: 2, amp: 0.08, seed: 6 });
  g.translate(0, 1.1, 0);
  paint(g, SNOW);
  snowCover(g, { under: UNDER, t0: -1, t1: -0.3 });
  return model({ base: [g] });
}
function sign() {
  return model({ base: [part(C(0.06, 0.07, 1.8, 6), WOOD_D, { y: 0.9 }), part(B(1.1, 0.6, 0.08), WOOD, { y: 1.6 }), part(B(1.1, 0.1, 0.16), SNOW, { y: 1.95 })] });
}

// ── 볼거리(장식)
function barn(w = 14, l = 18, door = 6.4, open = true) {
  const blue = '#3567b5', trim = '#f4f6fb', H = 4.6, roofH = 3.2;
  const base = [];
  const wallX = (x0, x1, z) => base.push(part(B(x1 - x0, H, 0.3), blue, { x: (x0 + x1) / 2, y: H / 2, z, jitter: 0.05 }));
  for (const z of [-l / 2, l / 2]) {
    if (open) {
      wallX(-w / 2, -door / 2, z);
      wallX(door / 2, w / 2, z);
      base.push(part(B(door, H - 3.6, 0.3), blue, { y: 3.6 + (H - 3.6) / 2, z }));
      base.push(part(B(door + 0.3, 0.25, 0.35), trim, { y: 3.6, z }));
    } else wallX(-w / 2, w / 2, z);
    // 박공(세모 벽)
    const tri = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, roofH)]);
    const tg = new THREE.ExtrudeGeometry(tri, { depth: 0.3, bevelEnabled: false });
    base.push(paint(place(tg, { y: H, z: z - 0.15 }), blue));
    // 하얀 X 문짝(열린 문은 옆으로 젖혀 둔다)
    for (const side of [-1, 1]) {
      const dx = open ? side * (door / 2 + 1.6) : side * door / 4;
      const dz = open ? z + Math.sign(z) * 0.25 : z + Math.sign(z) * 0.2;
      base.push(part(B(door / 2 - 0.1, 3.4, 0.12), '#2f5ca5', { x: dx, y: 1.75, z: dz }));
      const dw = door / 2 - 0.3;
      const ang = Math.atan2(3.1, dw);
      const diag = Math.hypot(dw, 3.1);
      base.push(part(B(diag, 0.16, 0.14), trim, { x: dx, y: 1.75, z: dz + Math.sign(z) * 0.05, rz: ang }));
      base.push(part(B(diag, 0.16, 0.14), trim, { x: dx, y: 1.75, z: dz + Math.sign(z) * 0.05, rz: -ang }));
      base.push(part(B(door / 2 - 0.1, 0.16, 0.14), trim, { x: dx, y: 3.38, z: dz + Math.sign(z) * 0.05 }));
      base.push(part(B(door / 2 - 0.1, 0.16, 0.14), trim, { x: dx, y: 0.12, z: dz + Math.sign(z) * 0.05 }));
    }
    // 위 창(다락)
    base.push(part(B(1.2, 1.2, 0.1), trim, { y: H + 1.2, z: z + Math.sign(z) * 0.18 }));
    base.push(part(B(0.95, 0.95, 0.1), '#243a63', { y: H + 1.2, z: z + Math.sign(z) * 0.22 }));
  }
  for (const x of [-w / 2, w / 2]) {
    base.push(part(B(0.3, H, l), blue, { x, y: H / 2, jitter: 0.05 }));
    base.push(part(B(0.35, 0.25, l), trim, { x, y: H - 0.1 }));
    for (const z of [-l / 2, l / 2]) base.push(part(B(0.4, H, 0.4), trim, { x, y: H / 2, z }));
  }
  // 지붕: 두 판 + 두꺼운 눈
  const slope = Math.atan2(roofH, w / 2);
  const run = Math.hypot(w / 2, roofH) + 0.6;
  for (const side of [-1, 1]) {
    base.push(part(B(run, 0.22, l + 1.2), '#5b6478', { x: side * (w / 4), y: H + roofH / 2 + 0.05, rz: -side * slope }));
    const snow = part(B(run, 0.45, l + 1.3), SNOW, { x: side * (w / 4) - side * 0.12 * Math.sin(slope), y: H + roofH / 2 + 0.37, rz: -side * slope });
    base.push(snow);
    for (let k = 0; k < 7; k++) base.push(part(blob(0.5, { seed: k + side * 9, amp: 0.2 }), SNOW, { x: side * (w / 2 + 0.2), y: H + 0.15, z: -l / 2 + (k + 0.5) * (l / 7), sx: 0.9, sy: 0.6, sz: 1.6 }));
  }
  groundShade(base[0], {});
  const glow = open ? [part(B(0.5, 0.35, 0.3), '#ffd98a', { y: H + 0.9, z: 0 })] : [];
  return model({ base, glow });
}
function silo() {
  return model({ base: [
    part(C(2, 2, 9, 20), '#9aa7b8', { y: 4.5, jitter: 0.04 }),
    ...[1.5, 3.5, 5.5, 7.5].map((y) => part(T(2.02, 0.06, 6, 24), '#7d8a9b', { y, rx: Math.PI / 2 })),
    part(new THREE.SphereGeometry(2.05, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), SNOW, { y: 9 }),
  ] });
}
function waterTower() {
  const base = [];
  for (const [x, z] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) base.push(part(B(0.25, 7, 0.25), WOOD_D, { x: x * 0.9, y: 3.5, z: z * 0.9, rx: z * 0.03, rz: -x * 0.03 }));
  base.push(part(B(3.0, 0.2, 0.2), WOOD_D, { y: 3, z: -1.3 }), part(B(3.0, 0.2, 0.2), WOOD_D, { y: 3, z: 1.3 }));
  base.push(part(C(2, 2, 3, 18), '#8a5a36', { y: 8.5, jitter: 0.08 }));
  base.push(part(K(2.3, 1.6, 18), '#6a7080', { y: 10.8 }));
  base.push(part(K(2.1, 1.3, 18), SNOW, { y: 11.0 }));
  return model({ base });
}
function windmill() {
  const base = [];
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) base.push(part(B(0.18, 11, 0.18), '#d8dce4', { x: x * 1.1, y: 5.5, z: z * 1.1, rx: z * 0.08, rz: -x * 0.08 }));
  for (const y of [2.5, 5, 7.5]) base.push(part(B(2.1, 0.12, 0.12), '#c7ccd6', { y, z: -1.0 }), part(B(2.1, 0.12, 0.12), '#c7ccd6', { y, z: 1.0 }));
  base.push(part(B(0.9, 0.7, 1.6), '#c94f43', { y: 11.2, z: 0.2 }));
  const spin = [];
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    spin.push(part(B(0.32, 2.4, 0.05), k % 3 === 0 ? '#c94f43' : '#eef1f6', { x: Math.cos(a) * 1.4, y: Math.sin(a) * 1.4, rz: a - Math.PI / 2 }));
  }
  spin.push(part(T(2.6, 0.06, 6, 30), '#c7ccd6', {}));
  return model({ base, spin, spinAt: [0, 11.2, -0.75] });
}
function house(w = 8, l = 10, h = 6, style = 0, roof = true) {
  const walls = ['#c9a27c', '#b5564a', '#d8cdb8', '#8fa7b8'];
  const base = [part(B(w, h, l), walls[style % 4], { y: h / 2, jitter: 0.04 })];
  if (roof) {
    const rh = Math.min(w, l) * 0.35;
    const slope = Math.atan2(rh, w / 2), run = Math.hypot(w / 2, rh) + 0.5;
    for (const side of [-1, 1]) {
      base.push(part(B(run, 0.2, l + 0.8), '#6b3f37', { x: side * w / 4, y: h + rh / 2, rz: -side * slope }));
      base.push(part(B(run, 0.35, l + 0.9), SNOW, { x: side * w / 4 - side * 0.1, y: h + rh / 2 + 0.25, rz: -side * slope }));
    }
    for (const z of [-l / 2, l / 2]) {
      const tri = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rh)]);
      base.push(paint(place(new THREE.ExtrudeGeometry(tri, { depth: 0.2, bevelEnabled: false }), { y: h, z: z - 0.1 }), walls[style % 4]));
    }
    base.push(part(B(0.8, 1.6, 0.8), '#7d342c', { x: w * 0.2, y: h + rh * 0.8, z: l * 0.2 }));
  }
  const glow = [];
  const r = rnd(style * 7 + w);
  for (const z of [-l / 2 - 0.02, l / 2 + 0.02]) for (let f = 0; f < Math.floor(h / 3); f++) for (let c = 0; c < Math.floor(w / 2.6); c++) {
    const x = -w / 2 + 1.3 + c * 2.6;
    const lit = r() < 0.45;
    (lit ? glow : base).push(part(B(0.9, 1.2, 0.06), lit ? '#ffcf7a' : '#3a4a60', { x, y: 1.6 + f * 3, z }));
  }
  return model({ base, glow });
}
function cabin() {
  const m = house(6, 7, 3.2, 0);
  const logs = [];
  for (let k = 0; k < 6; k++) logs.push(part(C(0.18, 0.18, 6.3, 8), '#7a4e30', { y: 0.25 + k * 0.52, z: -3.5, rz: Math.PI / 2 }));
  return { ...m, base: merge([m.base, ...logs]) };
}
function boat() {
  return model({ base: [
    part(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#c9473f', { y: 0.55, sx: 0.9, sy: 0.55, sz: 2.2 }),
    part(B(1.6, 0.08, 3.8), WOOD, { y: 0.55 }),
    part(blob(0.6, { seed: 3, amp: 0.2 }), SNOW, { y: 0.62, sx: 1.2, sy: 0.3, sz: 2.6 }),
  ] });
}
function boathouse() {
  const m = house(6, 8, 3, 0);
  const posts = [];
  for (const x of [-2.6, 2.6]) for (const z of [-3.5, 0, 3.5]) posts.push(part(C(0.15, 0.15, 3, 6), WOOD_D, { x, y: -1, z }));
  return { ...m, base: merge([m.base, ...posts]) };
}
function fishFlag() {
  return model({ base: [part(C(0.03, 0.03, 1.6, 5), '#333', { y: 0.8 }), part(B(0.5, 0.32, 0.02), '#ff6b3d', { x: 0.25, y: 1.45 })] });
}
function reeds() {
  const r = rnd(5);
  const base = [];
  for (let k = 0; k < 14; k++) base.push(part(C(0.02, 0.04, 1.2 + r(), 4), '#9a7a4a', { x: (r() - 0.5) * 1.6, y: 0.6, z: (r() - 0.5) * 1.6, rx: (r() - 0.5) * 0.4, rz: (r() - 0.5) * 0.4 }));
  return model({ base });
}
function crystalBig() {
  const m = crystal(9);
  m.ice.scale(3, 3, 3);
  m.base.scale(3, 3, 3);
  return m;
}
function lanternArch() {
  const base = [part(C(0.15, 0.18, 5, 8), '#4a2e2a', { x: -3, y: 2.5 }), part(C(0.15, 0.18, 5, 8), '#4a2e2a', { x: 3, y: 2.5 }), part(B(6.8, 0.3, 0.3), '#c9473f', { y: 5 }), part(B(7, 0.2, 0.5), SNOW, { y: 5.25 })];
  const glow = [];
  for (let k = 0; k < 5; k++) glow.push(part(S(0.25, 10, 8), k % 2 ? '#ff7a6a' : '#ffcf6b', { x: -2.4 + k * 1.2, y: 4.4, sy: 1.2 }));
  return model({ base, glow });
}
function tower() {
  const m = house(5, 5, 14, 2, false);
  const top = [part(K(3.8, 4.5, 4), '#5b6478', { y: 16.2, ry: Math.PI / 4 }), part(K(3.6, 3.5, 4), SNOW, { y: 16.4, ry: Math.PI / 4 }), part(C(1.1, 1.1, 0.12, 20), '#f4efe2', { y: 11.5, z: -2.56, rx: Math.PI / 2 })];
  return { ...m, base: merge([m.base, ...top]) };
}
function flag(color = '#ff5a4f') {
  return model({ base: [part(C(0.05, 0.05, 3.2, 6), '#e8ecf4', { y: 1.6 }), part(B(0.9, 0.6, 0.03), color, { x: 0.45, y: 2.85 })] });
}
function gate(w, kind) {
  const base = [];
  const H = 5.2;
  for (const x of [-w - 1.2, w + 1.2]) {
    base.push(part(C(0.35, 0.42, H, 10), kind === 'finish' ? '#3b4a6b' : WOOD_D, { x, y: H / 2 }));
    base.push(part(blob(0.45, { seed: x, amp: 0.15 }), SNOW, { x, y: H + 0.1, sy: 0.5 }));
  }
  base.push(part(B(2 * w + 3.2, 0.4, 0.5), kind === 'finish' ? '#3b4a6b' : WOOD_D, { y: H - 0.3 }));
  base.push(part(B(2 * w + 3.3, 0.25, 0.6), SNOW, { y: H }));
  return model({ base });
}
function rail() {
  return fence(4);
}

// 이름 → 모델(같은 이름은 한 번만 만든다)
const cache = new Map();
export function propModel(kind, variant = 0) {
  const key = `${kind}:${variant}`;
  if (cache.has(key)) return cache.get(key);
  let m;
  switch (kind) {
    case 'tree': m = puffyTree(variant + 1); break;
    case 'treeFar': m = puffyTree(variant + 1, true); break;
    case 'pine': m = pineTree(variant + 1); break;
    case 'rock': m = rock(variant + 1); break;
    case 'boulder': m = rock(variant + 11, true); break;
    case 'cliff': m = cliff(variant + 1); break;
    case 'snowman': m = snowman(); break;
    case 'pumpkin': m = pumpkin(variant + 1); break;
    case 'hay': m = hay(); break;
    case 'scarecrow': case 'scarecrowBig': m = scarecrow(); break;
    case 'fence': m = fence(4); break;
    case 'rail': m = rail(); break;
    case 'log': m = log(); break;
    case 'tractor': m = tractor(); break;
    case 'igloo': m = igloo(); break;
    case 'crate': m = crate(false); break;
    case 'hut': m = crate(true); break;
    case 'chimney': m = chimney(); break;
    case 'vent': m = vent(); break;
    case 'pipe': m = pipe(); break;
    case 'crystal': m = crystal(variant + 1); break;
    case 'crystalBig': m = crystalBig(); break;
    case 'lantern': m = lantern(false); break;
    case 'post': m = lantern(true); break;
    case 'snowball': m = snowball(); break;
    case 'sign': m = sign(); break;
    case 'barnBig': m = barn(10, 14, 5, false); break;
    case 'silo': m = silo(); break;
    case 'waterTower': m = waterTower(); break;
    case 'windmill': m = windmill(); break;
    case 'cabin': m = cabin(); break;
    case 'boathouse': m = boathouse(); break;
    case 'boat': m = boat(); break;
    case 'fishFlag': m = fishFlag(); break;
    case 'reeds': m = reeds(); break;
    case 'lanternArch': m = lanternArch(); break;
    case 'tower': m = tower(); break;
    case 'flag': m = flag(['#ff5a4f', '#ffcf3a', '#3d9bff', '#5be3a4'][variant % 4]); break;
    case 'house': m = house(8, 10, 6, variant); break;
    default: m = null;
  }
  cache.set(key, m);
  return m;
}
// 크기가 제각각인 것(헛간 통과, 출발·결승 문)은 따로 만든다
export function customModel(p) {
  switch (p.kind) {
    case 'barn': return barn(p.w, p.l, p.door, true);
    case 'startGate': return gate(p.w, 'start');
    case 'finishGate': return gate(p.w, 'finish');
    case 'house': return house(p.w, p.l, Math.max(4, p.h ?? 8), p.style ?? 0, true);
    default: return null;
  }
}

// ── 조개(줍는 것): 부채꼴 가리비
export function shellModel() {
  // 금화(가운데 조개 무늬가 돋을새김): 세워서 빙글빙글 돈다
  const base = [part(C(0.42, 0.42, 0.1, 22), '#f0a51c', { y: 0.42, rx: Math.PI / 2 })];
  for (const side of [-1, 1]) {
    base.push(part(C(0.34, 0.34, 0.03, 22), '#ffc93a', { y: 0.42, z: side * 0.05, rx: Math.PI / 2 }));
    for (let k = 0; k < 5; k++) {
      const a = -0.75 + (k / 4) * 1.5;
      base.push(part(B(0.05, 0.3, 0.03), '#ffe68a', { x: Math.sin(a) * 0.1, y: 0.36 + Math.cos(a) * 0.1, z: side * 0.07, rz: -a }));
    }
    base.push(part(B(0.14, 0.05, 0.03), '#ffe68a', { y: 0.24, z: side * 0.07 }));
  }
  return model({ base });
}

// ── 썰매(꾸미기). y: 앉는 높이
export const SLEDS = [
  { id: 'belly', name: '파랑 원반', price: 0, line: '가볍고 잘 도는 기본 원반', color: '#2f8cff' },
  { id: 'sack', name: '비료 포대', price: 400, line: '동네 언덕의 전설' },
  { id: 'basin', name: '빨간 대야', price: 900, line: '빙글빙글 잘 돌아요' },
  { id: 'wood', name: '나무 썰매', price: 1500, line: '할아버지가 만든 썰매' },
  { id: 'donut', name: '도넛 튜브', price: 2400, line: '말랑말랑 분홍 튜브' },
  { id: 'leaf', name: '연잎', price: 3400, line: '호수에서 주운 큰 잎' },
  { id: 'tray', name: '은쟁반', price: 4600, line: '반짝반짝 빠른 쟁반' },
  { id: 'melon', name: '수박 썰매', price: 6000, line: '여름을 기다리며' },
  { id: 'clam', name: '황금 조개', stars: 30, line: '별 30개를 모으면' },
  { id: 'aurora', name: '오로라 보드', stars: 55, line: '별 55개를 모으면' },
];
function saucer(color, rim = null) {
  const g = L([[0, 0.05], [0.5, 0.02], [0.7, 0.05], [0.8, 0.14], [0.79, 0.22], [0.72, 0.24], [0.66, 0.16], [0.4, 0.11], [0, 0.11]], 28);
  const c = new THREE.Color(color);
  const base = [paint(g, color, { top: `#${c.clone().lerp(new THREE.Color('#ffffff'), 0.25).getHexString()}`, from: 0.05, to: 0.22 })];
  base.push(part(T(0.76, 0.035, 6, 28), rim || color, { y: 0.225, rx: Math.PI / 2 }));
  // 손잡이
  for (const x of [-0.62, 0.62]) base.push(part(T(0.09, 0.025, 5, 10, Math.PI), '#20242c', { x, y: 0.23, z: -0.05, ry: Math.PI / 2 }));
  return model({ base });
}
export function sledModel(id) {
  switch (id) {
    case 'sack': return { y: 0.1, ...model({ base: [
      part(B(1.1, 0.12, 1.5), '#f3f1e6', { y: 0.06, jitter: 0.05 }),
      part(B(1.12, 0.125, 0.3), '#3fa35a', { y: 0.065, z: -0.2 }),
      part(B(1.12, 0.125, 0.08), '#e0c040', { y: 0.065, z: 0.05 }),
    ] }) };
    case 'basin': return { y: 0.12, ...model({ base: [
      part(L([[0, 0.02], [0.55, 0.02], [0.72, 0.32], [0.78, 0.34], [0.7, 0.36], [0.62, 0.12], [0, 0.1]], 24), '#ff3d3d', { top: '#ff7066', from: 0, to: 0.35 }),
    ] }) };
    case 'wood': return { y: 0.32, ...model({ base: [
      part(B(0.9, 0.07, 1.5), '#c7854b', { y: 0.3, jitter: 0.08 }),
      part(B(0.08, 0.06, 1.6), '#8c5a2e', { x: -0.38, y: 0.35 }),
      part(B(0.08, 0.06, 1.6), '#8c5a2e', { x: 0.38, y: 0.35 }),
      ...[[-0.38, -0.5], [0.38, -0.5], [-0.38, 0.5], [0.38, 0.5]].map(([x, z]) => part(B(0.06, 0.25, 0.06), '#8c5a2e', { x, y: 0.14, z })),
      part(B(0.07, 0.05, 1.8), '#6a6f78', { x: -0.38, y: 0.025 }),
      part(B(0.07, 0.05, 1.8), '#6a6f78', { x: 0.38, y: 0.025 }),
      part(T(0.16, 0.035, 6, 10, Math.PI), '#6a6f78', { x: -0.38, y: 0.17, z: -0.9, ry: Math.PI / 2 }),
      part(T(0.16, 0.035, 6, 10, Math.PI), '#6a6f78', { x: 0.38, y: 0.17, z: -0.9, ry: Math.PI / 2 }),
    ] }) };
    case 'donut': return { y: 0.34, ...model({ base: [part(T(0.58, 0.28, 14, 26), '#ff8fc7', { y: 0.28, rx: Math.PI / 2, top: '#ffb3d9', from: 0.2, to: 0.56 }),
      ...Array.from({ length: 18 }, (_, k) => {
        const a = (k / 18) * Math.PI * 2;
        return part(B(0.12, 0.03, 0.03), ['#ffffff', '#ffe14d', '#59d0ff', '#7cff8f'][k % 4], { x: Math.cos(a) * 0.58, y: 0.56, z: Math.sin(a) * 0.58, ry: a * 2.3 });
      })] }) };
    case 'leaf': return { y: 0.08, ...model({ base: [
      part(C(0.95, 0.95, 0.06, 18), '#4fbf5a', { y: 0.04, sz: 1.15, top: '#7fdc79', from: 0.0, to: 0.08 }),
      part(B(0.04, 0.07, 1.9), '#3a9a47', { y: 0.07 }),
      part(B(1.4, 0.07, 0.03), '#3a9a47', { y: 0.07, ry: 0.6 }),
      part(B(1.4, 0.07, 0.03), '#3a9a47', { y: 0.07, ry: -0.6 }),
    ] }) };
    case 'tray': return { y: 0.08, ...model({ base: [
      part(C(0.85, 0.8, 0.06, 26), '#dfe6ef', { y: 0.03, top: '#ffffff', from: 0, to: 0.06 }),
      part(T(0.85, 0.04, 6, 28), '#b9c4d2', { y: 0.07, rx: Math.PI / 2 }),
    ] }) };
    case 'melon': return { y: 0.2, ...model({ base: [
      part(new THREE.SphereGeometry(0.78, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#2f9a46', { y: 0.3, sy: 0.38, top: '#5cc25e', from: 0, to: 0.3 }),
      part(C(0.75, 0.75, 0.04, 22), '#ff5a6a', { y: 0.29 }),
      ...Array.from({ length: 9 }, (_, k) => part(S(0.035, 6, 4), '#1d1d1d', { x: Math.cos(k * 2.1) * 0.45, y: 0.315, z: Math.sin(k * 2.1) * 0.5, sy: 0.5 })),
    ] }) };
    case 'clam': {
      const base = [];
      for (let k = 0; k < 9; k++) {
        const a = -1.1 + (k / 8) * 2.2;
        base.push(part(C(0.08, 0.16, 1.4, 6), k % 2 ? '#ffd257' : '#ffb931', { x: Math.sin(a) * 0.4, y: 0.1, z: 0.1 - Math.cos(a) * 0.1, rx: Math.PI / 2, ry: -a * 0.6, sx: 1.6, sz: 0.5 }));
      }
      return { y: 0.18, ...model({ base, glow: [part(S(0.08, 8, 6), '#ffffff', { y: 0.2, z: -0.65 })] }) };
    }
    case 'aurora': return { y: 0.12, ...model({
      base: [part(C(0.82, 0.78, 0.08, 28), '#1f2f6b', { y: 0.05 })],
      glow: [part(T(0.8, 0.04, 6, 30), '#45ffc1', { y: 0.1, rx: Math.PI / 2 }), part(C(0.5, 0.5, 0.02, 20), '#9b6bff', { y: 0.1 })],
    }) };
    default: return { y: 0.1, ...saucer(SLEDS[0].color, '#1f6fe0') };
  }
}
export function rivalSled(color) { return { y: 0.1, ...saucer(color) }; }

// ── 썰매 탄 친구들(앉은 자세). body + 팔 두 개(어깨가 원점, 흔든다)
const CRITTERS = {
  otter: { fur: '#9a5d34', light: '#f6e2c6', dark: '#6a3d22', ears: 'small', scarf: '#ff3b3b', tail: 'otter', nose: '#2a1a14', goggles: true, whiskers: true },
  penguin: { fur: '#23283a', light: '#f7f8fb', dark: '#15182a', ears: 'none', beak: '#ffa21f', hat: '#3d9bff', tail: 'none' },
  fox: { fur: '#f07b2c', light: '#fff3e6', dark: '#3a2418', ears: 'pointy', scarf: '#2fbf71', tail: 'fox', nose: '#2a1a14' },
  bear: { fur: '#5f4436', light: '#d9bfa0', dark: '#3e2b22', ears: 'round', hat: '#ffcf3a', tail: 'none', nose: '#2a1a14' },
  rabbit: { fur: '#f2eef5', light: '#ffffff', dark: '#ff9fbf', ears: 'long', scarf: '#9b6bff', tail: 'bun', nose: '#ff7a9a' },
};
export function critterModel(kind) {
  const c = CRITTERS[kind] || CRITTERS.otter;
  const base = [];
  // 몸통(배가 앞)
  base.push(part(S(0.38, 16, 12), c.fur, { y: 0.52, z: 0.05, sx: 1.0, sy: 1.1, sz: 0.92 }));
  base.push(part(S(0.3, 14, 10), c.light, { y: 0.5, z: -0.14, sx: 0.88, sy: 1.0, sz: 0.62 }));
  // 다리: 앞으로 뻗었다
  for (const x of [-0.17, 0.17]) {
    base.push(part(CAP(0.1, 0.3, 4, 8), c.fur, { x, y: 0.26, z: -0.32, rx: Math.PI / 2 - 0.15 }));
    base.push(part(S(0.12, 10, 8), kind === 'penguin' ? c.beak : c.dark, { x, y: 0.24, z: -0.58, sx: 1, sy: 0.7, sz: 1.35 }));
  }
  // 머리
  const hy = 1.05;
  base.push(part(S(0.34, 18, 14), c.fur, { y: hy, sx: 1.05, sy: 0.98 }));
  if (kind === 'penguin') {
    base.push(part(S(0.27, 14, 10), c.light, { y: hy - 0.05, z: -0.14, sx: 1.05, sy: 0.9, sz: 0.7 }));
    base.push(part(K(0.08, 0.22, 8), c.beak, { y: hy - 0.04, z: -0.4, rx: -Math.PI / 2 }));
  } else {
    base.push(part(S(0.15, 12, 9), c.light, { y: hy - 0.08, z: -0.27, sx: 1.25, sy: 0.85, sz: kind === 'fox' ? 1.4 : 1 }));
    base.push(part(S(0.055, 10, 8), c.nose, { y: hy - 0.02, z: kind === 'fox' ? -0.5 : -0.41, sx: 1.3 }));
  }
  for (const x of [-0.13, 0.13]) {
    base.push(part(S(0.055, 10, 8), '#15121a', { x, y: hy + 0.06, z: -0.28 }));
    base.push(part(S(0.02, 6, 5), '#ffffff', { x: x + 0.02, y: hy + 0.085, z: -0.325 }));
    base.push(part(S(0.05, 8, 6), '#ff9aa8', { x: x * 1.75, y: hy - 0.06, z: -0.22, sz: 0.4 }));
  }
  // 귀
  if (c.ears === 'round') for (const x of [-0.24, 0.24]) base.push(part(S(0.1, 10, 8), c.dark, { x, y: hy + 0.28, z: 0.02, sz: 0.6 }));
  if (c.ears === 'small') for (const x of [-0.31, 0.31]) base.push(part(S(0.07, 10, 8), c.dark, { x, y: hy + 0.14, z: 0.04, sz: 0.55 }));
  if (c.whiskers) for (const side of [-1, 1]) for (const k of [0, 1]) {
    base.push(part(C(0.008, 0.008, 0.26, 4), '#ffffff', { x: side * 0.24, y: hy - 0.07 + k * 0.05, z: -0.33, rz: side * (Math.PI / 2 - 0.15 + k * 0.25) }));
  }
  if (c.goggles) {
    // 이마 위 비행 고글(뒤에서도 보이는 띠)
    base.push(part(T(0.33, 0.035, 6, 24), '#3a2a20', { y: hy + 0.2, rx: Math.PI / 2 + 0.35, sx: 1.06 }));
    for (const x of [-0.12, 0.12]) {
      base.push(part(T(0.085, 0.03, 6, 14), '#c9a24a', { x, y: hy + 0.32, z: -0.2, rx: -0.85 }));
      base.push(part(C(0.07, 0.07, 0.03, 12), '#6fd3ff', { x, y: hy + 0.32, z: -0.2, rx: -0.85 + Math.PI / 2 }));
    }
  }
  if (c.ears === 'pointy') for (const x of [-0.19, 0.19]) {
    base.push(part(K(0.12, 0.32, 8), c.fur, { x, y: hy + 0.36, z: 0.02, rz: -x * 0.9, sz: 0.55 }));
    base.push(part(K(0.06, 0.12, 6), c.dark, { x: x * 1.18, y: hy + 0.48, z: 0.01, rz: -x * 0.9, sz: 0.55 }));
  }
  if (c.ears === 'long') for (const x of [-0.12, 0.12]) {
    base.push(part(CAP(0.075, 0.42, 4, 8), c.fur, { x, y: hy + 0.48, z: 0.04, rz: -x * 0.7, sz: 0.6 }));
    base.push(part(CAP(0.04, 0.34, 4, 8), c.dark, { x: x * 1.05, y: hy + 0.48, z: -0.0, rz: -x * 0.7, sz: 0.4 }));
  }
  // 모자·목도리
  if (c.hat) {
    base.push(part(new THREE.SphereGeometry(0.33, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), c.hat, { y: hy + 0.1, sx: 1.08, sy: 0.95 }));
    base.push(part(T(0.32, 0.06, 6, 18), '#ffffff', { y: hy + 0.11, rx: Math.PI / 2 }));
    base.push(part(S(0.09, 8, 6), '#ffffff', { y: hy + 0.44 }));
  }
  let flap = null;
  if (c.scarf) {
    base.push(part(T(0.26, 0.085, 8, 20), c.scarf, { y: 0.8, rx: Math.PI / 2 }));
    // 목도리 끝(바람에 펄럭인다: 목 뒤가 원점, 뒤(+z)로 뻗는다)
    flap = merge([
      part(B(0.15, 0.05, 0.34), c.scarf, { z: 0.17 }),
      part(B(0.15, 0.05, 0.3), c.scarf, { x: 0.05, z: 0.45, ry: 0.12 }),
      part(B(0.16, 0.055, 0.05), '#ffffff', { x: 0.07, z: 0.6, ry: 0.12 }),
    ]);
  }
  // 꼬리
  if (c.tail === 'otter') base.push(part(K(0.13, 0.75, 10), c.fur, { y: 0.17, z: 0.62, rx: Math.PI / 2, sx: 1.35, sz: 0.5 }));
  if (c.tail === 'fox') {
    base.push(part(S(0.2, 12, 9), c.fur, { x: 0.2, y: 0.3, z: 0.55, sz: 2.0, ry: -0.5 }));
    base.push(part(S(0.13, 10, 8), c.light, { x: 0.42, y: 0.35, z: 0.86, sz: 1.4, ry: -0.5 }));
  }
  if (c.tail === 'bun') base.push(part(S(0.12, 10, 8), '#ffffff', { y: 0.32, z: 0.42 }));
  const arm = () => merge([
    part(CAP(0.085, 0.36, 4, 8), kind === 'penguin' ? c.fur : c.fur, { y: -0.22, sz: kind === 'penguin' ? 0.45 : 1 }),
    part(S(0.095, 10, 8), kind === 'penguin' ? c.fur : c.dark, { y: -0.45 }),
  ]);
  return { body: merge(base), arm: arm(), shoulder: [0.31, 0.8, -0.02], flap, flapAt: [0.1, 0.8, 0.24] };
}
