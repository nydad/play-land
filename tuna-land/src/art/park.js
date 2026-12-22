// 4단계 공원에 쓰는 그림: 부두 · 왕관 등대 · 참치 깃발 묶음 · 오색 삼각기 줄 · 불꽃 무대 · 돌등 · 풍선 아치 · 고깔모자, 놀이기구 패드 그림.
// 움직이지 않는 부품은 정점 색으로 칠해 한 덩어리로 합친다(그리기 한 번). 바닥 높이(DECK_Y)는 부르는 쪽이 root를 놓을 때 정한다
// (부두와 돌등만 월드 좌표로 짓는다). three의 uuid가 Math.random을 쓰므로 부르는 쪽(src/land.js)이 quiet 안에서 짓는다(fx.js).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CAMERA, DECK_Y } from '../config.js';
import { PAL } from './palette.js';
import { vcolor, mergeVC, propMaterial, mixHex } from './props.js';
import { mergeStatic } from './merge.js';
import { paint, merge } from './geo.js';
import { crownMesh } from './kingdom.js';
import { makeCanvas, canvasTexture } from '../textures.js';

const UP = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _t = new THREE.Vector3();
const _c = new THREE.Color();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// 깃발 바탕 파랑, 짙은 남색, 금빛 왕관, 붉은 띠, 흰 참치
const FLAG_COL = { blue: '#2f62b8', navy: '#1d3566', gold: '#f2c14e', red: '#d9564c', white: '#fff8ea' };

// 생김새 흔들림(게임 난수와 따로)
let vs = 0x51ed2701;
const vr = () => {
  vs = (Math.imul(vs, 1664525) + 1013904223) >>> 0;
  return vs / 4294967296;
};

// ───────────── 재질과 조각 ─────────────
const MAT = {};
function mats() {
  if (MAT.ready) return MAT;
  MAT.v = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.02 });
  MAT.vShiny = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.45 });
  MAT.lamp = new THREE.MeshStandardMaterial({ color: '#fff0b8', emissive: '#ffcf5a', emissiveIntensity: 1.3, roughness: 0.3 });
  MAT.ready = true;
  return MAT;
}

// 조각 하나: 기하를 칠하고(정점 색) 자리·돌림·크기를 굽는다
function part(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  paint(geo, { color });
  _m.compose(_t.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
  geo.applyMatrix4(_m);
  return geo;
}
const box = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const cyl = (r0, r1, h, seg = 12) => new THREE.CylinderGeometry(r0, r1, h, seg);
const ball = (r, w = 10, h = 8) => new THREE.SphereGeometry(r, w, h);
// 조각들을 한 메시로(재질 하나, 그림자)
function solid(parts, mat = mats().v, { cast = true, recv = true } = {}) {
  const m = new THREE.Mesh(merge(parts), mat);
  m.castShadow = cast;
  m.receiveShadow = recv;
  return m;
}

// 정점 색 조각을 목록에 더한다(색 하나 또는 (자리, 법선) → [색, 밝기])
function put(parts, geo, color) {
  if (geo.index) geo = geo.toNonIndexed();
  for (const name of Object.keys(geo.attributes)) if (name !== 'position' && name !== 'normal') geo.deleteAttribute(name);
  parts.push(vcolor(geo, typeof color === 'function' ? color : () => [color, 1]));
  return geo;
}

let VMAT = null;
const vmat = () => VMAT || (VMAT = propMaterial({ roughness: 0.78 }));
function rod(a, b, r0, r1 = r0, seg = 8) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()));
  g.translate(a.x, a.y, a.z);
  return g;
}

const rbox = (w, h, d, x, y, z, r = 0.02) => {
  const g = new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
  g.translate(x, y, z);
  return g;
};

// ───────────── 부두 ─────────────
// 판자(인스턴스) · 북쪽 돌 끝단(인스턴스) · 말뚝 · 계선주 · 낮은 밧줄 난간(동쪽만 고를 수 있게). rect는 걷는 바닥(월드 좌표).
// opts: west/east 난간을 그을지, bollards 계선주 x 목록(북쪽 끝 z0 + 0.12). userData.bollards: 계선주 자리
export function makePier({ x0, x1, z0, z1 }, { west = false, east = true, bollards = [], eastTo = null } = {}) {
  const M = mats();
  const g = new THREE.Group();
  const n = Math.max(1, Math.round((x1 - x0) / 0.36));
  const depth = z1 - z0 + 0.1;
  const plankMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82 });
  const planks = new THREE.InstancedMesh(new RoundedBoxGeometry((x1 - x0) / n - 0.035, 0.08, depth, 1, 0.025), plankMat, n);
  const tones = ['#b98b60', '#ad7f56', '#c39467', '#a77750'];
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * ((x1 - x0) / n);
    _q.setFromEuler(_e.set((vr() - 0.5) * 0.008, (vr() - 0.5) * 0.01, (vr() - 0.5) * 0.008));
    _m.compose(_t.set(x, DECK_Y - 0.03 + (vr() - 0.5) * 0.004, z0 + depth / 2 - 0.1 + (vr() - 0.5) * 0.04), _q, _s.set(1, 1, 1));
    planks.setMatrixAt(i, _m);
    planks.setColorAt(i, _c.set(tones[Math.floor(vr() * tones.length)]));
  }
  planks.instanceMatrix.needsUpdate = true;
  planks.instanceColor.needsUpdate = true;
  planks.receiveShadow = true;
  g.add(planks);
  const parts = [];
  // 북쪽 돌 끝단
  const sn = Math.round((x1 - x0) / 0.8);
  for (let i = 0; i < sn; i++) parts.push(part(box((x1 - x0) / sn - 0.04, 0.26, 0.34, 0.04), ['#c3c8d2', '#b4bac6', '#9ea6b4'][i % 3], x0 + (i + 0.5) * ((x1 - x0) / sn), DECK_Y - 0.08, z0 - 0.09));
  // 판자 밑 가로대
  for (const z of [z0 + 0.3, z1 - 0.3]) parts.push(part(box(x1 - x0, 0.12, 0.18, 0.03), PAL.woodDark, (x0 + x1) / 2, DECK_Y - 0.1, z));
  // 물속 말뚝
  const np = Math.max(1, Math.round((x1 - x0) / 1.6));
  for (let i = 0; i <= np; i++) parts.push(part(cyl(0.12, 0.14, 2.4, 8), PAL.woodDark, x0 + 0.12 + (i * (x1 - x0 - 0.24)) / np, DECK_Y - 1.28, z0 - 0.2));
  const nz = Math.max(1, Math.round((z1 - z0) / 1.4));
  for (let i = 1; i < nz; i++) {
    const z = z0 - 0.2 + (i * (z1 - z0)) / nz;
    if (west) parts.push(part(cyl(0.12, 0.14, 2.4, 8), PAL.woodDark, x0 - 0.08, DECK_Y - 1.28, z));
    parts.push(part(cyl(0.12, 0.14, 2.4, 8), PAL.woodDark, x1 + 0.08, DECK_Y - 1.28, z));
  }
  // 계선주와 방현재
  const bl = [];
  for (let i = 0; i < bollards.length; i++) {
    const x = bollards[i];
    const z = z0 + 0.12;
    parts.push(part(cyl(0.12, 0.15, 0.3, 10), PAL.bollard, x, DECK_Y + 0.15, z));
    parts.push(part(ball(0.16, 10, 6), PAL.bollard, x, DECK_Y + 0.28, z, 0, 0, 0, 1, 0.7, 1));
    bl.push([x, z]);
    if (i < bollards.length - 1) parts.push(part(new THREE.TorusGeometry(0.2, 0.075, 8, 14), PAL.tyre, (x + bollards[i + 1]) / 2, DECK_Y - 0.28, z0 - 0.3));
  }
  // 밧줄 난간(낮은 말뚝 + 두 줄)
  const rail = (x, za, zb) => {
    const m = Math.max(1, Math.round(Math.abs(zb - za) / 1.4));
    const zs = [];
    for (let i = 0; i <= m; i++) zs.push(za + ((zb - za) * i) / m);
    for (const z of zs) {
      parts.push(part(cyl(0.06, 0.07, 0.95, 8), PAL.woodDark, x, DECK_Y + 0.27, z));
      parts.push(part(ball(0.075, 8, 6), PAL.woodDark, x, DECK_Y + 0.76, z));
    }
    for (const y of [0.4, 0.64]) for (let i = 0; i < zs.length - 1; i++) parts.push(part(cyl(0.018, 0.018, Math.abs(zs[i + 1] - zs[i]), 5), PAL.rope, x, DECK_Y + y - 0.025, (zs[i] + zs[i + 1]) / 2, Math.PI / 2));
  };
  if (west) rail(x0 + 0.08, z1 - 0.15, z0 + 0.25);
  if (east) rail(x1 - 0.08, z1 - 0.15, eastTo === null ? z0 + 0.25 : eastTo);
  g.add(solid(parts, M.v));
  g.userData.bollards = bl;
  return g;
}

// ───────────── 왕관 등대 ─────────────
// 흰 탑에 파란 띠 둘, 등 방 위에 금빛 왕관(뾰족 다섯과 보석), 꼭대기에 참치 깃발. 빛줄기 둘이 돈다(beam.rotation.y).
// setGold(k): 0 → 1로 탑·띠가 금빛으로. crownGlow(k): 0 → 1로 빛줄기가 금빛으로 짙어진다
export function makeCrownLighthouse() {
  const M = mats();
  const root = new THREE.Group();
  const C = FLAG_COL;
  const h = 2.6;
  const r0 = 0.42;
  const r1 = 0.3;
  const towerMat = new THREE.MeshStandardMaterial({ color: '#f7f4ee', roughness: 0.6 });
  const bandMat = new THREE.MeshStandardMaterial({ color: C.blue, roughness: 0.55 });
  const base = new THREE.Mesh(merge([part(cyl(0.62, 0.7, 0.3, 16), '#c3c8d2', 0, 0.15, 0), part(box(0.24, 0.4, 0.06, 0.02), C.navy, 0, 0.52, r0 - 0.02), part(cyl(0.5, 0.5, 0.08, 16), '#24324a', 0, 0.3 + h + 0.04, 0), part(new THREE.TorusGeometry(0.47, 0.02, 5, 20), '#24324a', 0, 0.3 + h + 0.28, 0, Math.PI / 2)]), M.v);
  base.castShadow = true;
  root.add(base);
  const tower = new THREE.Mesh(cyl(r1, r0, h, 18), towerMat);
  tower.position.y = 0.3 + h / 2;
  tower.castShadow = true;
  root.add(tower);
  const rAt = (y) => r0 + ((r1 - r0) * (y - 0.3)) / h + 0.012;
  const bands = new THREE.Mesh(merge([0.95, 1.95].map((y) => part(cyl(rAt(y + 0.18), rAt(y - 0.18), 0.36, 18), '#ffffff', 0, y, 0))), bandMat);
  root.add(bands);
  const lampRoom = new THREE.Mesh(cyl(0.24, 0.24, 0.42, 12), M.lamp);
  lampRoom.position.y = 0.3 + h + 0.29;
  root.add(lampRoom);
  // 왕관: 금빛 고리 위 뾰족 다섯, 끝마다 구슬, 고리에 붉고 푸른 보석
  const cy = 0.3 + h + 0.55;
  const crownParts = [part(cyl(0.32, 0.3, 0.16, 20), C.gold, 0, cy, 0)];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const x = Math.cos(a) * 0.27;
    const z = Math.sin(a) * 0.27;
    crownParts.push(part(new THREE.ConeGeometry(0.08, 0.3, 6), C.gold, x, cy + 0.22, z));
    crownParts.push(part(ball(0.04, 8, 6), '#fff1b0', x, cy + 0.39, z));
    crownParts.push(part(ball(0.045, 8, 6), i % 2 ? '#d9364c' : '#2f62b8', Math.cos(a + 0.63) * 0.315, cy, Math.sin(a + 0.63) * 0.315));
  }
  crownParts.push(part(cyl(0.02, 0.02, 0.7, 6), '#f4efe6', 0, cy + 0.45, 0));
  const crown = solid(crownParts, M.vShiny);
  root.add(crown);
  const flag = flagCloth(0.5, 0.33);
  flag.position.set(0.02, cy + 0.8, 0);
  root.add(flag);
  const beam = new THREE.Group();
  beam.position.y = 0.3 + h + 0.29;
  const bm = new THREE.MeshBasicMaterial({ color: '#fff2b0', transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  bm.forceSinglePass = true;
  const bg = new THREE.PlaneGeometry(3.4, 0.34);
  bg.translate(1.7, 0, 0);
  for (const a of [0, Math.PI]) {
    const p = new THREE.Mesh(bg, bm);
    p.rotation.y = a;
    p.renderOrder = 3;
    beam.add(p);
  }
  root.add(beam);
  const white = new THREE.Color('#f7f4ee');
  const gold = new THREE.Color('#f2c14e');
  const blue = new THREE.Color(C.blue);
  const goldDark = new THREE.Color('#c9962e');
  const setGold = (k) => {
    towerMat.color.copy(white).lerp(gold, k);
    towerMat.metalness = 0.4 * k;
    towerMat.roughness = 0.6 - 0.3 * k;
    bandMat.color.copy(blue).lerp(goldDark, k);
  };
  const crownGlow = (k) => {
    bm.color.set(k > 0 ? '#ffd45a' : '#fff2b0');
    bm.opacity = 0.28 + 0.14 * k;
    M.lamp.emissiveIntensity = 1.3 + 0.6 * k;
  };
  return { root, beam, crown, flag, setGold, crownGlow };
}

// ───────────── 참치 깃발 ─────────────
// 파란 바탕에 흰 참치, 왼쪽 위에 금빛 왕관, 아래 붉은 띠. 깃발 묶음과 등대가 같이 쓴다
let FLAG_TEX = null;
function tunaFlagTexture() {
  if (FLAG_TEX) return FLAG_TEX;
  const [c, g] = makeCanvas(128, 84);
  const C = FLAG_COL;
  g.fillStyle = C.blue;
  g.fillRect(0, 0, 128, 84);
  g.fillStyle = C.red;
  g.fillRect(0, 68, 128, 16);
  g.fillStyle = C.white;
  g.fillRect(0, 64, 128, 4);
  // 흰 참치(오른쪽을 본다)
  g.beginPath();
  g.ellipse(70, 38, 30, 13, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(40, 38);
  g.lineTo(24, 25);
  g.lineTo(28, 38);
  g.lineTo(24, 51);
  g.closePath();
  g.fill();
  g.fillStyle = C.blue;
  g.beginPath();
  g.arc(88, 34, 3, 0, 7);
  g.fill();
  // 금빛 왕관(왼쪽 위)
  g.fillStyle = C.gold;
  g.beginPath();
  g.moveTo(8, 26);
  g.lineTo(8, 10);
  g.lineTo(15, 18);
  g.lineTo(21, 6);
  g.lineTo(27, 18);
  g.lineTo(34, 10);
  g.lineTo(34, 26);
  g.closePath();
  g.fill();
  FLAG_TEX = canvasTexture(c);
  return FLAG_TEX;
}

// 깃발 묶음: 장대(인스턴스)와 천(인스턴스, 프레임마다 조금 펄럭인다) 두 층(그리기 둘).
// add(x, y, z, h, s): 바닥 높이 y에서 h 높이 장대, 천 크기 s배. 천은 늘 화면 쪽(남동쪽)으로 날린다
export class FlagSet {
  constructor(scene, cap = 64) {
    const M = mats();
    this.cap = cap;
    this.n = 0;
    this.items = [];
    const pole = merge([part(cyl(0.03, 0.04, 1, 6), '#f4efe6', 0, 0.5, 0), part(ball(0.06, 8, 6), FLAG_COL.gold, 0, 1.03, 0)]);
    this.poles = new THREE.InstancedMesh(pole, M.vShiny, cap);
    this.poles.count = 0;
    this.poles.castShadow = true;
    const cloth = new THREE.PlaneGeometry(0.6, 0.4, 3, 1);
    cloth.translate(0.3, -0.2, 0);
    this.clothMat = new THREE.MeshStandardMaterial({ map: tunaFlagTexture(), side: THREE.DoubleSide, roughness: 0.85 });
    this.cloths = new THREE.InstancedMesh(cloth, this.clothMat, cap);
    this.cloths.count = 0;
    this.cloths.castShadow = true;
    this.poles.frustumCulled = false;
    this.cloths.frustumCulled = false;
    scene.add(this.poles, this.cloths);
  }

  add(x, y, z, h = 1.4, s = 1) {
    if (this.n >= this.cap) return -1;
    const i = this.n++;
    this.items.push({ x, y, z, h, s, ph: vr() * 6.28, k: 1 });
    _m.compose(_t.set(x, y, z), _q.identity(), _s.set(1, h, 1));
    this.poles.setMatrixAt(i, _m);
    this.poles.count = this.n;
    this.poles.instanceMatrix.needsUpdate = true;
    this.cloths.count = this.n;
    this.place(i, 0);
    return i;
  }

  // 튀어나오기(0 → 1) 크기
  pop(i, k) {
    const it = this.items[i];
    if (!it) return;
    it.k = k;
    _m.compose(_t.set(it.x, it.y, it.z), _q.identity(), _s.set(Math.max(0.01, k), it.h * Math.max(0.01, k), Math.max(0.01, k)));
    this.poles.setMatrixAt(i, _m);
    this.poles.instanceMatrix.needsUpdate = true;
  }

  place(i, t) {
    const it = this.items[i];
    const a = -0.6 + Math.sin(t * 2.1 + it.ph) * 0.22;
    _m.compose(_t.set(it.x, it.y + (it.h - 0.04) * it.k, it.z), _q.setFromEuler(_e.set(0, a, Math.sin(t * 3.3 + it.ph) * 0.05)), _s.set(it.s * it.k, it.s * it.k, it.s * it.k));
    this.cloths.setMatrixAt(i, _m);
  }

  update(t) {
    for (let i = 0; i < this.n; i++) this.place(i, t);
    this.cloths.instanceMatrix.needsUpdate = true;
  }
}

// 등대에 다는 깃발 한 장(부모를 따라 움직인다). 장대 꼭대기 (0, 0, 0)에서 +x로 날린다
function flagCloth(w = 0.7, h = 0.46) {
  const geo = new THREE.PlaneGeometry(w, h, 3, 1);
  geo.translate(w / 2, -h / 2, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tunaFlagTexture(), side: THREE.DoubleSide, roughness: 0.85 }));
  m.castShadow = true;
  return m;
}

// ───────────── 오색 삼각기 줄 ─────────────
// 점들(로컬)을 잇는 줄에 n장. 한 덩어리(정점 색)
export function makeBunting(points, n = 12) {
  const cols = [FLAG_COL.red, FLAG_COL.gold, FLAG_COL.blue, '#5aa850', '#ffffff'];
  const parts = [];
  const segs = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const a = new THREE.Vector3(...points[i]);
    const b = new THREE.Vector3(...points[i + 1]);
    const len = a.distanceTo(b);
    segs.push([a, b, len]);
    total += len;
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3().subVectors(b, a).normalize());
    const geo = cyl(0.012, 0.012, len, 4);
    paint(geo, { color: '#f4efe6' });
    _m.compose(mid, q, _s.set(1, 1, 1));
    geo.applyMatrix4(_m);
    parts.push(geo);
  }
  for (let k = 0; k < n; k++) {
    let d = ((k + 0.5) / n) * total;
    let i = 0;
    while (i < segs.length - 1 && d > segs[i][2]) {
      d -= segs[i][2];
      i++;
    }
    const [a, b, len] = segs[i];
    const p = a.clone().lerp(b, Math.min(1, d / len));
    const sh = new THREE.Shape();
    sh.moveTo(-0.09, 0);
    sh.lineTo(0.09, 0);
    sh.lineTo(0, -0.2);
    sh.closePath();
    const geo = new THREE.ShapeGeometry(sh, 1);
    paint(geo, { color: cols[k % cols.length] });
    geo.translate(p.x, p.y, p.z);
    parts.push(geo);
  }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 });
  const m = new THREE.Mesh(merge(parts), mat);
  return m;
}

// ───────────── 불꽃 무대(큰 왕관) ─────────────
// 남·북 두 탑(무대 판 + 붉은 천 + 금 기둥)과 그 사이 길(너비 gap) 위를 건너는 아치, 아치 한가운데 큰 왕관. 탑 윗면 네 귀퉁이가 불꽃 쏘는 자리(launch, 무대 기준). crown: 왕관 묶음(빛날 때 halo)
const FIRE = { tower: [2.0, 1.5], h: 1.2, archY: 4.3, crownR: 0.95 };
export function makeFireStage(gap = 1.8) {
  const root = new THREE.Group();
  const parts = [];
  const [tw, td] = FIRE.tower;
  const H = FIRE.h;
  const zc = gap / 2 + td / 2;
  const launch = [];
  for (const sz of [-1, 1]) {
    const z = sz * zc;
    // 무대 판(나무) + 붉은 천 두름 + 금 테
    put(parts, rbox(tw, H, td, 0, H / 2, z, 0.05), (p, n) => {
      if (n.y > 0.6) return [mixHex('#c9935e', '#b98552', 0.5 + 0.5 * Math.sin(p.x * 22)), 1];
      if (p.y > H - 0.14) return ['#f2c14e', 1];
      return [mixHex('#c0303f', '#9a2230', 0.5 + 0.5 * Math.sin(p.x * 18 + p.z * 18)), 1];
    });
    // 계단(서쪽)
    for (let i = 0; i < 3; i++) put(parts, rbox(0.3, (H * (i + 1)) / 4, td * 0.6, -tw / 2 - 0.15 - (2 - i) * 0.3, (H * (i + 1)) / 8, z, 0.02), PAL.woodDark);
    // 금 기둥 둘(아치를 받친다)
    for (const sx of [-1, 1]) {
      const x = sx * (tw / 2 - 0.15);
      put(parts, rod(V(x, H, z - sz * 0.35), V(x, FIRE.archY, z - sz * 0.35), 0.08, 0.07, 10), '#e2b13c');
      put(parts, new THREE.SphereGeometry(0.11, 10, 8).translate(x, FIRE.archY + 0.05, z - sz * 0.35), '#fff3c0');
    }
    // 불꽃 통(탑 동쪽 귀퉁이 둘)
    for (const sx of [-1, 1]) {
      const x = sx * (tw / 2 - 0.25);
      const lz = z + sz * (td / 2 - 0.25);
      put(parts, new THREE.CylinderGeometry(0.1, 0.12, 0.42, 10).translate(x, H + 0.21, lz), (p) => [p.y > H + 0.36 ? '#2a2d33' : '#3f6fb5', 1]);
      launch.push(V(x, H + 0.45, lz));
    }
  }
  // 아치 가로대(두 겹) + 늘어뜨린 붉은 천
  const zA = -(zc - 0.35);
  const zB = zc - 0.35;
  for (const sx of [-1, 1]) {
    const x = sx * (tw / 2 - 0.15);
    put(parts, rod(V(x, FIRE.archY, zA), V(x, FIRE.archY, zB), 0.07, 0.07, 10), '#e2b13c');
  }
  put(parts, rbox(tw - 0.2, 0.42, 0.04, 0, FIRE.archY - 0.25, zA + 0.02, 0.01), '#c0303f');
  put(parts, rbox(tw - 0.2, 0.42, 0.04, 0, FIRE.archY - 0.25, zB - 0.02, 0.01), '#c0303f');
  put(parts, rbox(tw, 0.12, zB - zA + 0.2, 0, FIRE.archY + 0.06, 0, 0.04), '#f2c14e');
  const base = new THREE.Mesh(mergeVC(parts), vmat());
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);
  // 큰 왕관(아치 한가운데 위)
  const crown = new THREE.Group();
  const c = crownMesh(FIRE.crownR, FIRE.crownR * 0.75);
  mergeStatic(c, undefined, { exact: true });
  crown.add(c);
  // 왕관 뒤 빛무리: 가운데가 밝고 가장자리로 사라지는 둥근 빛(덧셈 섞기, 빛을 새로 두지 않는다)
  const [hc, hg] = makeCanvas(128, 128);
  const grad = hg.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,240,180,0.9)');
  grad.addColorStop(0.35, 'rgba(255,214,110,0.45)');
  grad.addColorStop(1, 'rgba(255,200,90,0)');
  hg.fillStyle = grad;
  hg.fillRect(0, 0, 128, 128);
  const haloMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  haloMat.map = canvasTexture(hc);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), haloMat);
  halo.position.y = FIRE.crownR * 0.9;
  halo.rotation.set(-CAMERA.pitch * 0.85, CAMERA.yaw, 0, 'YXZ');
  halo.renderOrder = 3;
  crown.add(halo);
  crown.position.set(0, FIRE.archY + 0.12, 0);
  crown.userData.halo = halo;
  root.add(crown);
  return { root, crown, spin: c, halo, launch };
}

// ───────────── 돌등 ─────────────
// 낮은 돌등(받침 · 기둥 · 불집 · 지붕, 키 0.62) points[i] = [x, z, dy?, k?]. 몸은 인스턴스 하나, 불은 따로(켜진 등만 scale 1)
export function makeStoneLanterns(points) {
  const parts = [];
  put(parts, rbox(0.3, 0.06, 0.3, 0, 0.03, 0, 0.02), '#9aa3b2');
  put(parts, new THREE.CylinderGeometry(0.06, 0.08, 0.26, 8).translate(0, 0.19, 0), '#a9b1bf');
  put(parts, rbox(0.24, 0.04, 0.24, 0, 0.34, 0, 0.01), '#9aa3b2');
  for (const [x, z] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) put(parts, rbox(0.04, 0.16, 0.04, x, 0.44, z, 0.01), '#a9b1bf');
  put(parts, new THREE.ConeGeometry(0.22, 0.14, 4).rotateY(Math.PI / 4).translate(0, 0.59, 0), (p, n) => [n.y > 0.4 ? PAL.snow : '#8a93a3', 1]);
  const bodyMesh = new THREE.InstancedMesh(mergeVC(parts), vmat(), points.length);
  const light = new THREE.InstancedMesh(new THREE.BoxGeometry(0.15, 0.13, 0.15), new THREE.MeshStandardMaterial({ color: '#fff2b8', emissive: '#ffc94a', emissiveIntensity: 1.5, roughness: 0.4 }), points.length);
  // 점 [x, z, 높이 dy(난간 위면 그만큼 올린다), 크기 k]
  points.forEach(([x, z, dy = 0, k = 1], i) => {
    _m.compose(_t.set(x, DECK_Y + dy, z), _q.identity(), _s.set(k, k, k));
    bodyMesh.setMatrixAt(i, _m);
    _m.compose(_t.set(x, DECK_Y + dy + 0.44 * k, z), _q.identity(), _s.set(0.001, 0.001, 0.001));
    light.setMatrixAt(i, _m);
  });
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  const root = new THREE.Group();
  root.add(bodyMesh, light);
  return {
    root,
    light,
    // i번째 등의 불 크기(0 꺼짐 ~ 1)
    setLit(i, k) {
      const [x, z, dy = 0, sc = 1] = points[i];
      const s = Math.max(0.001, k) * sc;
      _m.compose(_t.set(x, DECK_Y + dy + 0.44 * sc, z), _q.identity(), _s.set(s, s, s));
      light.setMatrixAt(i, _m);
      light.instanceMatrix.needsUpdate = true;
    },
  };
}

// ───────────── 꽃가루 아치 ─────────────
// 풍선을 이은 둥근 문. w: 너비(z 방향), h: 높이. 원점 = 바닥 가운데
export function makeConfettiArch(w = 3.6, h = 2.7) {
  const root = new THREE.Group();
  const parts = [];
  const cols = ['#ff5d8f', '#ffd84a', '#5fd1ff', '#7dff9a', '#c58ae6', '#ffffff'];
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI;
    const z = -Math.cos(a) * (w / 2);
    const y = Math.sin(a) * h;
    const b = new THREE.SphereGeometry(0.17, 10, 8);
    b.translate(0, y + 0.1, z);
    put(parts, b, cols[i % cols.length]);
  }
  const arch = new THREE.Mesh(mergeVC(parts), propMaterial({ roughness: 0.35 }));
  arch.castShadow = true;
  root.add(arch);
  return root;
}

// ───────────── 고깔모자(손님 머리 위, 인스턴스 한 묶음) ─────────────
export function makeHatLayer(cap) {
  const geo = new THREE.ConeGeometry(0.11, 0.3, 10);
  geo.translate(0, 0.15, 0);
  const cols = ['#ff5d8f', '#ffd84a', '#5fd1ff', '#7dff9a', '#c58ae6'];
  const parts = [];
  put(parts, geo, '#ffffff');
  const mesh = new THREE.InstancedMesh(mergeVC(parts), new THREE.MeshStandardMaterial({ roughness: 0.5, vertexColors: true }), cap);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
  const c = new THREE.Color();
  for (let i = 0; i < cap; i++) mesh.setColorAt(i, c.set(cols[i % cols.length]));
  return mesh;
}

// ───────────── 패드 그림(textures.js registerIcon: 가운데 0,0 · ±50 · 흰 선) ─────────────
export const PARK_ICONS = {
  // 문어: 둥근 머리와 말린 다리 넷
  octo: (g, kit) => {
    g.beginPath();
    g.ellipse(0, -12, 24, 26, 0, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 9;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 7, 8);
      g.quadraticCurveTo(s * 8, 32, s * 20, 38);
      g.stroke();
      g.beginPath();
      g.moveTo(s * 17, 4);
      g.quadraticCurveTo(s * 26, 24, s * 42, 20);
      g.stroke();
    }
    if (kit && kit.dark) {
      g.fillStyle = kit.dark;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(s * 9, -10, 4, 0, Math.PI * 2);
        g.fill();
      }
    }
  },
  // 산갈치: 물결치는 긴 몸과 머리 위 볏
  ribbon: (g, kit) => {
    g.lineWidth = 14;
    g.beginPath();
    g.moveTo(-42, 22);
    g.bezierCurveTo(-22, -26, -8, 44, 14, 6);
    g.quadraticCurveTo(20, -6, 28, -10);
    g.stroke();
    g.beginPath();
    g.ellipse(32, -12, 13, 10, -0.4, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 6;
    for (const [x, y] of [[14, -38], [28, -42]]) {
      g.beginPath();
      g.moveTo(26, -20);
      g.lineTo(x, y);
      g.stroke();
    }
    if (kit && kit.dark) {
      g.fillStyle = kit.dark;
      g.beginPath();
      g.arc(36, -14, 3.5, 0, Math.PI * 2);
      g.fill();
    }
  },
};
