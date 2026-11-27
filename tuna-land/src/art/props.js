// 캠프와 눈밭 소품: 통나무, 판매 벤치, 참치 간판, 자물쇠 문, 눈 전나무, 얼음 절벽, 눈 식물, 눈 둔덕.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PAL } from './palette.js';
import { mergeStatic, ProxyLayer } from './merge.js';
import { aside } from '../fx.js';

const _c = new THREE.Color();
const _c2 = new THREE.Color();
const _v = new THREE.Vector3();

// 정점 색 칠하기: fn(p, n) → [색, 밝기]
function vcolor(geo, fn) {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const col = new Float32Array(pos.count * 3);
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    n.fromBufferAttribute(nrm, i);
    const [c, k = 1] = fn(p, n, i);
    _c.set(c).multiplyScalar(k);
    col[i * 3] = _c.r;
    col[i * 3 + 1] = _c.g;
    col[i * 3 + 2] = _c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

function mixHex(a, b, k) {
  return _c2.set(a).lerp(new THREE.Color(b), k).getHex();
}

const vmat = (opts = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...opts });

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

// ───────────── 통나무(울타리) ─────────────
const LOG = { r: 0.27, h: 1.15 };

function logTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  // 왼쪽: 나이테 윗면
  const cx = 64;
  const cy = 64;
  g.fillStyle = PAL.logTop;
  g.fillRect(0, 0, 128, 128);
  for (let r = 60; r > 4; r -= 9) {
    g.strokeStyle = `rgba(176,140,116,${0.3 + (60 - r) / 320})`;
    g.lineWidth = 2.2;
    g.beginPath();
    g.ellipse(cx + (60 - r) * 0.05, cy, r, r * 0.97, 0, 0, Math.PI * 2);
    g.stroke();
  }
  g.fillStyle = 'rgba(160,122,98,0.5)';
  g.beginPath();
  g.arc(cx + 3, cy, 4, 0, Math.PI * 2);
  g.fill();
  // 껍질 테두리
  g.strokeStyle = PAL.logSideDark;
  g.lineWidth = 7;
  g.beginPath();
  g.arc(cx, cy, 61, 0, Math.PI * 2);
  g.stroke();
  // 오른쪽: 옆면 세로결
  const r = rng(9);
  g.fillStyle = PAL.logSide;
  g.fillRect(128, 0, 128, 128);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(150,96,74,0.16)' : 'rgba(255,220,190,0.14)';
    const x = 128 + r() * 128;
    g.fillRect(x, 0, 1 + r() * 3, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function logGeometry() {
  const R = LOG.r;
  const h = LOG.h;
  const pts = [
    [0, 0],
    [R * 1.02, 0],
    [R, h - 0.07],
    [R - 0.012, h - 0.025],
    [R - 0.04, h - 0.002],
    [R - 0.06, h],
    [0, h],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(pts, 18);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (y > h - 0.003) uv.setXY(i, 0.25 + (x / R) * 0.24, 0.5 + (z / R) * 0.48);
    else uv.setXY(i, 0.5 + (Math.atan2(x, z) / Math.PI + 1) * 0.25, y / h);
  }
  geo.computeVertexNormals();
  return geo;
}

let LOG_MAT = null;
export function logMaterial() {
  if (!LOG_MAT) LOG_MAT = new THREE.MeshStandardMaterial({ map: logTexture(), roughness: 0.82 });
  return LOG_MAT;
}

// ───────────── 판매 벤치 ─────────────
// 판자 셋·다리·버팀대·앞치마 판을 정점 색으로 칠해 한 덩어리로 굽는다: 벤치 하나가 그리기 한 번 + 그림자 한 번이다
// (재질 셋이면 여섯 번). 재질은 모든 벤치(판매대 둘, 식당 창구)가 함께 쓴다
let BENCH_MAT = null;
export function makeBench(len = 3.3) {
  if (!BENCH_MAT) BENCH_MAT = vmat({ roughness: 0.75 });
  const g = new THREE.Group();
  const top = PAL.wood;
  const top2 = mixHex(PAL.wood, PAL.woodLight, 0.35);
  const dark = PAL.woodDark;
  const parts = [];
  const add = (geo, x, y, z, color) => {
    geo.translate(x, y, z);
    parts.push(vcolor(geo, () => [color, 1]));
  };
  for (let i = 0; i < 3; i++) add(new RoundedBoxGeometry(len, 0.11, 0.3, 2, 0.035), 0, 0.86, -0.33 + i * 0.33, i % 2 ? top2 : top);
  for (const x of [-len / 2 + 0.22, len / 2 - 0.22]) {
    for (const z of [-0.36, 0.36]) add(new RoundedBoxGeometry(0.13, 0.82, 0.13, 2, 0.03), x, 0.41, z, dark);
    add(new RoundedBoxGeometry(0.1, 0.1, 0.84, 2, 0.03), x, 0.3, 0, dark);
  }
  add(new RoundedBoxGeometry(len - 0.2, 0.14, 0.06, 2, 0.02), 0, 0.76, 0.47, dark);
  const body = new THREE.Mesh(mergeVC(parts), BENCH_MAT);
  body.castShadow = body.receiveShadow = true;
  g.add(body);
  const anchor = new THREE.Group();
  anchor.position.set(0, 0.915, 0);
  g.add(anchor);
  return { root: g, anchor };
}

// ───────────── 참치 간판(울타리에 거는 나무판) ─────────────
export function makeFishSign(tunaGeo, tunaMat) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#c99468', roughness: 0.75 });
  const dark = new THREE.MeshStandardMaterial({ color: PAL.woodDark, roughness: 0.8 });
  const board = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.95, 0.1, 3, 0.05), wood);
  board.position.y = 1.55;
  board.castShadow = true;
  g.add(board);
  const frame = new THREE.Mesh(new RoundedBoxGeometry(1.84, 1.08, 0.06, 3, 0.04), dark);
  frame.position.set(0, 1.55, -0.04);
  g.add(frame);
  for (const x of [-0.7, 0.7]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.6, 10), dark);
    post.position.set(x, 0.8, -0.08);
    post.castShadow = true;
    g.add(post);
  }
  const fish = new THREE.Mesh(tunaGeo, tunaMat);
  fish.scale.setScalar(1.35);
  fish.rotation.set(0, Math.PI / 2, 0.08);
  fish.position.set(0.05, 1.56, 0.1);
  fish.castShadow = true;
  g.add(fish);
  return mergeStatic(g, (o) => o === fish);
}

// ───────────── 자물쇠 문(확장 자리) ─────────────
export function makeGate(width = 3.2) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#d8a878', roughness: 0.75 });
  const dark = new THREE.MeshStandardMaterial({ color: PAL.woodDark, roughness: 0.8 });
  const logM = logMaterial();
  for (const x of [-width / 2, width / 2]) {
    const post = new THREE.Mesh(logGeometry(), logM);
    post.scale.set(1.25, 1.55, 1.25);
    post.position.x = x;
    post.castShadow = true;
    g.add(post);
  }
  const beam = new THREE.Mesh(new RoundedBoxGeometry(width + 0.7, 0.26, 0.3, 3, 0.08), wood);
  beam.position.y = 1.85;
  beam.castShadow = true;
  g.add(beam);
  // 문짝 두 장(가로 판자 + 대각 버팀)
  for (const s of [-1, 1]) {
    const door = new THREE.Group();
    door.position.set((s * width) / 4, 0, 0);
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(new RoundedBoxGeometry(width / 2 - 0.1, 0.24, 0.08, 2, 0.03), i % 2 ? wood : dark);
      p.position.set(0, 0.35 + i * 0.32, 0);
      p.castShadow = true;
      door.add(p);
    }
    const br = new THREE.Mesh(new RoundedBoxGeometry(0.12, 1.2, 0.06, 2, 0.02), dark);
    br.position.set(0, 0.82, 0.06);
    br.rotation.z = s * 0.95;
    door.add(br);
    g.add(door);
  }
  // 자물쇠
  const lock = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.36, 0.16, 3, 0.06), new THREE.MeshStandardMaterial({ color: '#5e6b7a', roughness: 0.35, metalness: 0.7 }));
  lock.add(body);
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 8, 18, Math.PI), new THREE.MeshStandardMaterial({ color: '#aeb8c4', roughness: 0.25, metalness: 0.9 }));
  shackle.position.y = 0.18;
  lock.add(shackle);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10), new THREE.MeshBasicMaterial({ color: '#1d232b' }));
  hole.rotation.x = Math.PI / 2;
  hole.position.set(0, -0.03, 0.085);
  lock.add(hole);
  lock.position.set(0, 0.95, 0.12);
  lock.userData.dynamic = true;
  g.add(lock);
  g.userData.lock = lock;
  return mergeStatic(g);
}

// ───────────── 눈 덮인 전나무 ─────────────
export function pineGeometry(seed = 1, tiers = 4) {
  const r = rng(seed);
  const parts = [];
  const trunk = new THREE.CylinderGeometry(0.14, 0.2, 0.7, 10);
  trunk.translate(0, 0.35, 0);
  vcolor(trunk, () => [PAL.trunk, 1]);
  parts.push(trunk);
  let y = 0.45;
  let rad = 1.05 + r() * 0.15;
  const lobes = 6 + Math.floor(r() * 2);
  for (let t = 0; t < tiers; t++) {
    const hgt = 1.0 - t * 0.08;
    // 치마 한 겹: 위는 눈, 아래는 푸른 가지. 가장자리는 눈이 늘어진 둥근 꽃잎 모양.
    const prof = [
      [0.02, y - 0.05],
      [rad * 0.6, y - 0.02],
      [rad * 0.94, y + 0.02],
      [rad, y + 0.07],
      [rad * 0.97, y + 0.13],
      [rad * 0.84, y + 0.2],
      [rad * 0.62, y + hgt * 0.46],
      [rad * 0.36, y + hgt * 0.75],
      [rad * 0.14, y + hgt * 0.94],
      [0.0, y + hgt],
    ].map(([a, b]) => new THREE.Vector2(a, b));
    const sk = new THREE.LatheGeometry(prof, 44);
    const pos = sk.attributes.position;
    const ph = r() * 6;
    for (let i = 0; i < pos.count; i++) {
      _v.fromBufferAttribute(pos, i);
      const a = Math.atan2(_v.x, _v.z);
      const rr = Math.hypot(_v.x, _v.z);
      const edge = Math.min(1, rr / rad);
      // 꽃잎: 끝은 둥글고 사이는 쏙 들어간다
      const lobe = Math.pow(Math.abs(Math.sin(a * lobes * 0.5 + ph)), 0.55);
      const k = 1 + 0.17 * (lobe - 0.62) * edge * edge;
      const droop = edge > 0.6 ? lobe * 0.1 * ((edge - 0.6) / 0.4) : 0;
      pos.setXYZ(i, _v.x * k, _v.y - droop, _v.z * k);
    }
    sk.computeVertexNormals();
    vcolor(sk, (p, n) => {
      const top = n.y > 0.2;
      const edge = Math.hypot(p.x, p.z) / rad;
      if (!top) return [edge > 0.86 ? '#6a92bd' : PAL.pineDark, 1];
      if (edge > 0.95) return ['#93b0d4', 1];
      return [mixHex(PAL.snow, '#b3c6e0', THREE.MathUtils.smoothstep(edge, 0.3, 0.95) * 0.9), 1];
    });
    parts.push(sk);
    y += hgt * 0.6;
    rad *= 0.72;
  }
  const geo = mergeVC(parts);
  return geo;
}

function mergeVC(parts) {
  const fixed = parts.map((g) => {
    const ng = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(ng.attributes)) if (!['position', 'normal', 'color'].includes(k)) ng.deleteAttribute(k);
    return ng;
  });
  let n = 0;
  for (const g of fixed) n += g.attributes.position.count;
  const P = new Float32Array(n * 3);
  const N = new Float32Array(n * 3);
  const C = new Float32Array(n * 3);
  let o = 0;
  for (const g of fixed) {
    P.set(g.attributes.position.array, o * 3);
    N.set(g.attributes.normal.array, o * 3);
    C.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  out.setAttribute('color', new THREE.BufferAttribute(C, 3));
  out.computeBoundingSphere();
  return out;
}

// ───────────── 얼음 절벽(바다·해안의 큰 바위) ─────────────
export function iceGeometry(seed = 1, blocks = 3) {
  const r = rng(seed);
  const parts = [];
  for (let b = 0; b < blocks; b++) {
    const w = 1.6 + r() * 1.6;
    const h = 0.9 + r() * 1.3;
    const d = 1.4 + r() * 1.4;
    const g = new RoundedBoxGeometry(w, h, d, 3, 0.28);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      _v.fromBufferAttribute(pos, i);
      const k = 1 + (Math.sin(_v.x * 3.1 + b) * Math.sin(_v.z * 2.7 + b * 2) * 0.06);
      pos.setXYZ(i, _v.x * k, _v.y, _v.z * k);
    }
    g.computeVertexNormals();
    g.rotateY(r() * 1.2);
    g.translate((r() - 0.5) * 2.4, h / 2 - 0.25, (r() - 0.5) * 2.0);
    vcolor(g, (p, n) => {
      if (n.y > 0.6) return [mixHex(PAL.snow, '#d2deee', 0.3), 1];
      const t = THREE.MathUtils.clamp((p.y + 0.3) / 2.4, 0, 1);
      return [mixHex('#6c93c2', '#a5c4e2', t), 1];
    });
    parts.push(g);
  }
  return mergeVC(parts);
}

// ───────────── 눈 식물(용설란 모양) ─────────────
export function plantGeometry(seed = 1, leaves = 9) {
  const r = rng(seed);
  const parts = [];
  const shape = new THREE.Shape();
  shape.moveTo(-0.09, 0);
  shape.quadraticCurveTo(-0.08, 0.35, 0, 0.62);
  shape.quadraticCurveTo(0.08, 0.35, 0.09, 0);
  shape.closePath();
  for (let i = 0; i < leaves; i++) {
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false, curveSegments: 5 });
    g.translate(0, 0, -0.015);
    const tilt = 0.35 + r() * 0.55;
    g.rotateX(-tilt);
    g.rotateY((i / leaves) * Math.PI * 2 + r() * 0.3);
    const s = 0.8 + r() * 0.5;
    g.scale(s, s, s);
    vcolor(g, (p) => [mixHex('#88afd4', PAL.snow, THREE.MathUtils.smoothstep(p.y, 0.15, 0.5)), 1]);
    parts.push(g);
  }
  return mergeVC(parts);
}

// ───────────── 눈 둔덕 ─────────────
export function moundGeometry(seed = 1) {
  const r = rng(seed);
  const g = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    _v.fromBufferAttribute(pos, i);
    const k = 1 + Math.sin(Math.atan2(_v.x, _v.z) * 3 + r() * 0.1) * 0.08;
    pos.setXYZ(i, _v.x * k * (1.2 + r() * 0.02), _v.y * 0.45, _v.z * k);
  }
  g.computeVertexNormals();
  vcolor(g, (p) => [mixHex(PAL.snowShade, PAL.snow, THREE.MathUtils.smoothstep(p.y, 0.0, 0.3)), 1]);
  return g;
}

export const propMaterial = vmat;
export { vcolor, mergeVC, mixHex };

// ───────────── 썰매(운반 업그레이드) ─────────────
// size: 0 썰매, 1 대형 썰매(true도 1로 받는다), 2 화물 썰매(더 길고 넓고, 옆 난간과 남색 날)
export function makeSled(size = 0) {
  const lv = size === true ? 1 : size === false ? 0 : size;
  const big = lv >= 1;
  const cargo = lv >= 2;
  const g = new THREE.Group();
  const len = cargo ? 2.25 : big ? 1.7 : 1.15;
  const half = cargo ? 0.38 : 0.3;
  const wood = new THREE.MeshStandardMaterial({ color: '#dcab7c', roughness: 0.7 });
  const red = new THREE.MeshStandardMaterial({ color: cargo ? '#3e5f96' : '#c2584a', roughness: 0.5, metalness: 0.1 });
  for (const x of [-half, half]) {
    const path = new THREE.CurvePath();
    path.add(new THREE.LineCurve3(new THREE.Vector3(x, 0.04, -len / 2), new THREE.Vector3(x, 0.04, len / 2 - 0.12)));
    path.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, 0.04, len / 2 - 0.12), new THREE.Vector3(x, 0.04, len / 2 + 0.12), new THREE.Vector3(x, 0.3, len / 2 + 0.06)));
    const runner = new THREE.Mesh(new THREE.TubeGeometry(path, 24, 0.035, 6, false), red);
    runner.castShadow = true;
    g.add(runner);
    for (const z of [-len / 2 + 0.15, len / 2 - 0.25]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 6), red);
      strut.position.set(x, 0.12, z);
      g.add(strut);
    }
  }
  const n = cargo ? 8 : big ? 6 : 4;
  for (let i = 0; i < n; i++) {
    const slat = new THREE.Mesh(new RoundedBoxGeometry(half * 2 + 0.18, 0.05, (len - 0.2) / n - 0.03, 2, 0.015), wood);
    slat.position.set(0, 0.22, -len / 2 + 0.12 + (i + 0.5) * ((len - 0.2) / n));
    slat.castShadow = true;
    slat.receiveShadow = true;
    g.add(slat);
  }
  if (cargo) {
    // 화물 썰매: 양옆 낮은 난간과 금빛 모서리 장식(짐이 많아도 미끄러지지 않을 것처럼)
    const brass = new THREE.MeshStandardMaterial({ color: '#e0b04a', roughness: 0.35, metalness: 0.6 });
    for (const x of [-half - 0.06, half + 0.06]) {
      const rail = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.05, len - 0.3, 2, 0.015), red);
      rail.position.set(x, 0.42, -0.05);
      rail.castShadow = true;
      g.add(rail);
      for (const z of [-len / 2 + 0.2, 0, len / 2 - 0.35]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.2, 6), red);
        post.position.set(x, 0.32, z);
        g.add(post);
      }
      for (const z of [-len / 2 + 0.2, len / 2 - 0.35]) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), brass);
        cap.position.set(x, 0.45, z);
        g.add(cap);
      }
    }
  }
  mergeStatic(g);
  const anchor = new THREE.Group();
  anchor.position.set(0, 0.3, 0);
  g.add(anchor);
  g.userData.anchor = anchor;
  return g;
}

// ───────────── 홍보 깃발(긴 장대 + 삼각 깃발 두 장) ─────────────
// 깃발 그리기 층(installPennantLayers)에서 장대·구슬·천(인스턴스 색)을 한 층씩 그린다. 장대·구슬·천 둘의 메시는
// uuid 난수 차례를 지키고 위치와 움직임을 맡도록 각각 짓는다. 천은 game.js가 프레임마다 돌린다.
// 깃발 층이 없으면 메시가 직접 그린다.
const PENNANT = { scene: null, pole: null, ball: null, flag: null };
export function installPennantLayers(scene) {
  PENNANT.scene = scene;
  PENNANT.pole = PENNANT.ball = PENNANT.flag = null;
  return {
    update() {
      if (PENNANT.pole) {
        PENNANT.pole.update();
        PENNANT.ball.update();
        PENNANT.flag.update();
      }
    },
  };
}

function pennantLayers(pole, ball, flags) {
  const P = PENNANT;
  if (!P.pole) {
    aside(() => {
      P.pole = new ProxyLayer(P.scene, pole.geometry, pole.material, 8, { cast: pole.castShadow, receive: pole.receiveShadow });
      P.ball = new ProxyLayer(P.scene, ball.geometry, ball.material, 8, { cast: ball.castShadow, receive: ball.receiveShadow });
      P.flag = new ProxyLayer(P.scene, flags[0].geometry, flags[0].material, 16, { cast: flags[0].castShadow, receive: flags[0].receiveShadow, color: true });
    });
  }
  P.pole.add(pole);
  P.ball.add(ball);
  for (const f of flags) P.flag.add(f);
}

export function makePennant(colors = ['#d9564c', '#e6c462']) {
  const g = new THREE.Group();
  // 기하, 재질, 메시를 짓는 차례가 uuid 난수 차례다.
  const poleGeo = new THREE.CylinderGeometry(0.05, 0.06, 3.4, 8);
  const poleMat = new THREE.MeshStandardMaterial({ color: '#f4efe6', roughness: 0.5 });
  const pole = new THREE.Mesh(poleGeo, poleMat);
  pole.position.y = 1.7;
  pole.castShadow = true;
  g.add(pole);
  const ballGeo = new THREE.SphereGeometry(0.1, 10, 8);
  const ballMat = new THREE.MeshStandardMaterial({ color: '#e6c462', roughness: 0.3, metalness: 0.6 });
  const ball = new THREE.Mesh(ballGeo, ballMat);
  ball.position.y = 3.45;
  g.add(ball);
  const flags = [];
  colors.forEach((c, i) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(1.15, -0.28);
    s.lineTo(0, -0.56);
    s.closePath();
    const f = new THREE.Mesh(new THREE.ShapeGeometry(s, 4), new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, side: THREE.DoubleSide }));
    f.position.set(0.04, 3.25 - i * 0.7, 0);
    f.castShadow = true;
    g.add(f);
    flags.push(f);
  });
  g.userData.flags = flags;
  mergeStatic(g, (o) => flags.includes(o));
  if (PENNANT.scene) {
    const merged = (mat) => g.children.find((o) => o.isMesh && o.material === mat);
    pennantLayers(merged(poleMat), merged(ballMat), flags);
  }
  return g;
}

// ───────────── 전구 줄(울타리 위) ─────────────
// 축제 전구 줄: 울타리 통나무 위에 걸쳐 놓은 전선에 알전구가 달려 있다(허공에 떠 있지 않게).
// runs: [[ax, az], [bx, bz]] 구간들. 통나무 세 개마다 한 번씩 걸치며 살짝 처진다.
export function makeLightString(runs, height = 1.5) {
  const g = new THREE.Group();
  const cols = ['#ff5d5d', '#ffd84a', '#5fd1ff', '#7dff9a', '#ff8fe0'];
  const bulbGeo = new THREE.SphereGeometry(0.085, 10, 8);
  const mats = cols.map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.6, roughness: 0.3 }));
  const wireMat = new THREE.MeshStandardMaterial({ color: '#3b2b22', roughness: 0.8 });
  let k = 0;
  for (const [[ax, az], [bx, bz]] of runs) {
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.4) continue;
    const spans = Math.max(1, Math.round(len / 1.47));
    const N = spans * 6;
    const pts = [];
    for (let j = 0; j <= N; j++) {
      const t = j / N;
      const f = (t * spans) % 1;
      pts.push(new THREE.Vector3(ax + (bx - ax) * t, height - Math.sin(f * Math.PI) * 0.1, az + (bz - az) * t));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, N * 2, 0.018, 5), wireMat);
    wire.castShadow = true;
    g.add(wire);
    const n = Math.max(2, Math.round(len / 0.49));
    for (let j = 0; j <= n; j++) {
      const pt = curve.getPoint(j / n);
      const bulb = new THREE.Mesh(bulbGeo, mats[k++ % mats.length]);
      bulb.position.set(pt.x, pt.y - 0.075, pt.z);
      g.add(bulb);
    }
  }
  g.userData.mats = mats;
  return mergeStatic(g);
}
