// 모양 도우미: 꼭짓점 색 칠하기, 합치기, 몽글한 덩어리, 눈 덮기(위를 향한 면을 하얗게), 바닥 그늘.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const tmp = new THREE.Color();
const tmp2 = new THREE.Color();

function hash3(x, y, z) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
}

// 한 색(또는 아래→위 두 색)을 꼭짓점 색으로
// (색은 제자리에 칠한다: 인덱스 기하도 그대로 둔다. 매끈한 덩어리의 빛이 깨지지 않게)
export function paint(geo, color, { top = null, from = 0, to = 1, jitter = 0, seed = 1 } = {}) {
  const g = geo;
  const pos = g.attributes.position;
  const n = pos.count;
  const col = new Float32Array(n * 3);
  const a = new THREE.Color(color);
  const b = top ? new THREE.Color(top) : null;
  let r = seed * 9301 + 49297;
  for (let i = 0; i < n; i++) {
    tmp.copy(a);
    if (b) tmp.lerp(b, Math.min(1, Math.max(0, (pos.getY(i) - from) / (to - from || 1))));
    if (jitter) {
      if (i % 3 === 0) r = (r * 9301 + 49297) % 233280;
      tmp.multiplyScalar(1 + (r / 233280 - 0.5) * jitter);
    }
    col[i * 3] = tmp.r;
    col[i * 3 + 1] = tmp.g;
    col[i * 3 + 2] = tmp.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Sc = new THREE.Vector3();
// 놓고 돌리고 늘린 다음 칠한다
export function part(geo, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, ...opts } = {}) {
  const g = geo.clone();
  M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), Sc.set(sx, sy, sz));
  g.applyMatrix4(M);
  return paint(g, color, opts);
}
export function place(geo, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  const g = geo.clone();
  M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), Sc.set(sx, sy, sz));
  g.applyMatrix4(M);
  return g;
}

export function merge(list) {
  const clean = list.filter(Boolean).map((g) => {
    const out = g.index ? g.toNonIndexed() : g;
    for (const name of Object.keys(out.attributes)) if (!['position', 'normal', 'color'].includes(name)) out.deleteAttribute(name);
    if (!out.attributes.color) paint(out, '#ffffff');
    return out;
  });
  const m = mergeGeometries(clean, false);
  m.computeBoundingSphere();
  m.computeBoundingBox();
  return m;
}

// 몽글한 덩어리(눈 뭉치, 구름, 나무 위 눈): 공을 잡음으로 울퉁불퉁하게, 매끈한 빛
export function blob(r, { detail = 2, amp = 0.18, freq = 2.2, seed = 1, sy = 1 } = {}) {
  let g = new THREE.IcosahedronGeometry(r, detail);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    V.fromBufferAttribute(p, i);
    const n = V.clone().normalize();
    const k = 1 + amp * (noise3(n.x * freq + seed, n.y * freq + seed * 2.1, n.z * freq - seed) + 0.5 * noise3(n.x * freq * 2.3, n.y * freq * 2.3 + seed, n.z * freq * 2.3));
    p.setXYZ(i, V.x * k, V.y * k * sy, V.z * k);
  }
  g.computeVertexNormals();
  return g;
}

// 위를 향한 면은 눈(하양), 아래는 그늘색: 꼭짓점 색을 다시 칠한다
export function snowCover(g, { snow = '#ffffff', under = null, t0 = 0.35, t1 = 0.7, amount = 1 } = {}) {
  const n = g.attributes.normal, c = g.attributes.color;
  const s = new THREE.Color(snow);
  const u = under ? new THREE.Color(under) : null;
  for (let i = 0; i < n.count; i++) {
    const ny = n.getY(i);
    tmp.fromBufferAttribute(c, i);
    if (u && ny < 0) tmp.lerp(u, Math.min(1, -ny) * 0.6);
    const k = Math.min(1, Math.max(0, (ny - t0) / (t1 - t0))) * amount;
    tmp.lerp(s, k);
    c.setXYZ(i, tmp.r, tmp.g, tmp.b);
  }
  return g;
}
// 아래쪽을 어둡게(땅에 닿은 곳 그늘) — y가 lo보다 낮을수록
export function groundShade(g, { lo = 0, hi = 0.6, k = 0.35, tint = '#7f8fb0' } = {}) {
  const p = g.attributes.position, c = g.attributes.color;
  tmp2.set(tint);
  for (let i = 0; i < p.count; i++) {
    const t = 1 - Math.min(1, Math.max(0, (p.getY(i) - lo) / (hi - lo)));
    if (t <= 0) continue;
    tmp.fromBufferAttribute(c, i);
    tmp.lerp(tmp.clone().multiply(tmp2), t * k * 2);
    c.setXYZ(i, tmp.r, tmp.g, tmp.b);
  }
  return g;
}

export const S = (r = 1, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
export const C = (rt, rb, h, n = 12) => new THREE.CylinderGeometry(rt, rb, h, n);
export const K = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n);
export const B = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const T = (r, t, a = 8, b = 18, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, a, b, arc);
export const D = (r, d = 0) => new THREE.DodecahedronGeometry(r, d);
export const I = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
export const O = (r, d = 0) => new THREE.OctahedronGeometry(r, d);
export const L = (pts, n = 20) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
export const CAP = (r, len, a = 6, b = 10) => new THREE.CapsuleGeometry(r, len, a, b);
export { noise3 };
