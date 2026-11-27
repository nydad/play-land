// 5단계 「참치 나라」 그림(src/nation.js가 짓는다): 나라 깃발(인스턴스 깃발 묶음), 새 부두, 왕관 등대, 통조림 공장 덧붙임(굴뚝·컨베이어·간판),
// 참치 어선 2·3호, 여객선, 바다 건너 손님 배, 고래 마당(천막·고기 깔판·고래 화덕·고래 망루·큰 밧줄·고래 수레), 물건 셋(캔 상자·고래고기·고래 스테이크),
// 끝 꾸밈(만선기 줄), 패드 그림·말풍선 그림, 마을 사람 옷.
// 정적인 부품은 정점 색으로 칠해 한 덩어리로 합친다(그리기 한 번). 움직이는 것(깃발 천·배·불빛)만 따로 둔다.
// 바닥 높이(DECK_Y)는 부르는 쪽이 root를 놓을 때 정한다(부두만 월드 좌표로 짓는다). 배는 물 높이 = y 0.
// 이 파일의 짓는 일은 늘 quiet 안에서 불린다(src/nation.js): three의 uuid 난수가 1~3단계 판의 난수 차례를 밀지 않게.
// 생김새 흔들림은 이 파일의 작은 LCG(vr)로만(게임 난수를 쓰지 않는다)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { DECK_Y } from '../config.js';
import { PAL } from './palette.js';
import { STEAK_H } from './items.js';
import { FONT, makeCanvas, canvasTexture, roundRect } from '../textures.js';
import { paint, merge, dropInside } from './geo.js';
import { look, SKINS } from './survivor.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _t = new THREE.Vector3();
const _c = new THREE.Color();

// 나라 색: 깃발 바탕 파랑, 짙은 남색, 금빛 왕관, 붉은 띠, 흰 참치
const NATION_COL = { blue: '#2f62b8', navy: '#1d3566', gold: '#f2c14e', goldDark: '#b98a2a', red: '#d9564c', white: '#fff8ea', sky: '#8fc6ee' };

// 생김새 흔들림(게임 난수와 따로)
let vs = 0x51ed2701;
const vr = () => {
  vs = (Math.imul(vs, 1664525) + 1013904223) >>> 0;
  return vs / 4294967296;
};

// ───────────── 재질(처음 부를 때 한 벌) ─────────────
const MAT = {};
function mats() {
  if (MAT.ready) return MAT;
  MAT.v = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.02 });
  MAT.vShiny = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.45 });
  MAT.glow = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ff9a3c', emissiveIntensity: 1.2, roughness: 0.4 });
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
// 얇은 막대·띠는 둥근 모서리가 화면에서 픽셀 안이라 각진 상자로 짓는다(둥근 상자의 삼각형 108 대신 12).
// 빈 기하를 먼저 지어 둥근 상자처럼 uuid 난수를 두 번 쓴다: 뒤따라 짓는 장식의 난수 차례가 밀리지 않게.
const bar = (w, h, d) => {
  void new THREE.BufferGeometry();
  return new THREE.BoxGeometry(w, h, d);
};
const cyl = (r0, r1, h, seg = 12) => new THREE.CylinderGeometry(r0, r1, h, seg);
const ball = (r, w = 10, h = 8) => new THREE.SphereGeometry(r, w, h);
// 조각들을 한 메시로(재질 하나, 그림자)
function solid(parts, mat = mats().v, { cast = true, recv = true } = {}) {
  const m = new THREE.Mesh(merge(parts), mat);
  m.castShadow = cast;
  m.receiveShadow = recv;
  return m;
}

// ───────────── 나라 깃발 ─────────────
// 파란 바탕에 흰 참치, 왼쪽 위에 금빛 왕관, 아래 붉은 띠. 깃발 묶음·배·등대가 같이 쓴다
let FLAG_TEX = null;
function nationFlagTexture() {
  if (FLAG_TEX) return FLAG_TEX;
  const [c, g] = makeCanvas(128, 84);
  const C = NATION_COL;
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

// 깃발 묶음: 장대(인스턴스)와 천(인스턴스, 프레임마다 조금 펄럭인다) 두 층. 시장 지붕·등급 표식·끝 꾸밈이 같이 쓴다(그리기 둘).
// add(x, y, z, h, s): 바닥 높이 y에서 h 높이 장대, 천 크기 s배. 천은 늘 화면 쪽(남동쪽)으로 날린다
export class FlagSet {
  constructor(scene, cap = 64) {
    const M = mats();
    this.cap = cap;
    this.n = 0;
    this.items = [];
    const pole = merge([part(cyl(0.03, 0.04, 1, 6), '#f4efe6', 0, 0.5, 0), part(ball(0.06, 8, 6), NATION_COL.gold, 0, 1.03, 0)]);
    this.poles = new THREE.InstancedMesh(pole, M.vShiny, cap);
    this.poles.count = 0;
    this.poles.castShadow = true;
    const cloth = new THREE.PlaneGeometry(0.6, 0.4, 3, 1);
    cloth.translate(0.3, -0.2, 0);
    this.clothMat = new THREE.MeshStandardMaterial({ map: nationFlagTexture(), side: THREE.DoubleSide, roughness: 0.85 });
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

// 배·등대에 다는 깃발 한 장(부모를 따라 움직인다). 장대 꼭대기 (0, 0, 0)에서 +x로 날린다
export function flagCloth(w = 0.7, h = 0.46) {
  const geo = new THREE.PlaneGeometry(w, h, 3, 1);
  geo.translate(w / 2, -h / 2, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: nationFlagTexture(), side: THREE.DoubleSide, roughness: 0.85 }));
  m.castShadow = true;
  return m;
}

// ───────────── 물건 셋(아이템 층) ─────────────
// 두께는 스테이크와 같다(STEAK_H): 품·썰매·일꾼의 탑 배치를 그대로 쓴다. 윗면 그림은 텍스처 왼쪽 80%, 옆면은 오른쪽 20%(상자와 같은 방식)
const TOPF = 0.8;
function slabGeometry(w, h, d, r = 0.03) {
  const geo = new RoundedBoxGeometry(w, h, d, 1, r).toNonIndexed();
  for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i += 3) {
    let ny = 0;
    for (let j = i; j < i + 3; j++) ny += nrm.getY(j);
    const top = ny / 3 > 0.55;
    for (let j = i; j < i + 3; j++) {
      if (top) {
        uv[j * 2] = Math.min(TOPF - 0.004, Math.max(0.002, (pos.getX(j) / w + 0.5) * TOPF));
        uv[j * 2 + 1] = Math.min(0.998, Math.max(0.002, 0.5 - pos.getZ(j) / d));
      } else {
        uv[j * 2] = TOPF + (1 - TOPF) / 2;
        uv[j * 2 + 1] = Math.min(0.99, Math.max(0.01, (pos.getY(j) + h / 2) / h));
      }
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.computeBoundingSphere();
  return geo;
}

// 캔 상자: 붉은 종이 상자 뚜껑에 참치캔 여섯(은빛 동그라미에 파란 딱지)과 '참치' 띠. 황금 상자는 금빛 종이
function canboxTexture(gold) {
  const W = 256;
  const [c, g] = makeCanvas(W, W);
  const top = W * TOPF;
  g.fillStyle = gold ? '#f3c14e' : '#d9564c';
  g.fillRect(0, 0, W, W);
  g.fillStyle = gold ? '#b98320' : '#a8382f';
  g.fillRect(0, 0, top, 8);
  g.fillRect(0, W - 8, top, 8);
  g.fillRect(0, 0, 8, W);
  g.fillRect(top - 8, 0, 8, W);
  // 캔 여섯(3 × 2)
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 2; j++) {
      const x = 34 + i * 70;
      const y = 62 + j * 96;
      g.fillStyle = '#c9d2de';
      g.beginPath();
      g.arc(x, y, 30, 0, 7);
      g.fill();
      g.fillStyle = '#eef2f6';
      g.beginPath();
      g.arc(x, y, 24, 0, 7);
      g.fill();
      g.strokeStyle = '#9aa6b6';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(x, y, 18, 0, 7);
      g.stroke();
      g.fillStyle = gold ? '#c8463c' : '#2f62b8';
      g.beginPath();
      g.arc(x + 9, y - 9, 5, 0, 7);
      g.fill();
    }
  }
  // 옆면: 파란 띠에 흰 줄
  g.fillStyle = gold ? '#c8463c' : '#2f62b8';
  g.fillRect(top, W * 0.25, W - top, W * 0.5);
  g.fillStyle = '#fff8ea';
  g.fillRect(top, W * 0.47, W - top, 6);
  return canvasTexture(c);
}

let CANBOX = null;
export function canboxAssets() {
  if (CANBOX) return CANBOX;
  CANBOX = {
    geo: slabGeometry(0.8, STEAK_H, 0.58),
    mat: new THREE.MeshStandardMaterial({ map: canboxTexture(false), roughness: 0.7 }),
    goldMat: new THREE.MeshStandardMaterial({ map: canboxTexture(true), roughness: 0.4, metalness: 0.2, emissive: '#5a3a00', emissiveIntensity: 0.25 }),
    cap: 120,
    goldCap: 40,
  };
  return CANBOX;
}

// 고래고기: 네모난 붉은 덩어리(아이 눈높이: 피 없이 고기 블록), 흰 결 몇 줄
function meatTexture() {
  const W = 256;
  const [c, g] = makeCanvas(W, W);
  const top = W * TOPF;
  g.fillStyle = '#c8414a';
  g.fillRect(0, 0, W, W);
  g.fillStyle = '#d95a60';
  roundRect(g, 12, 12, top - 24, W - 24, 26);
  g.fill();
  g.strokeStyle = 'rgba(255,240,236,0.85)';
  g.lineWidth = 7;
  for (let k = 0; k < 4; k++) {
    g.beginPath();
    g.moveTo(22, 40 + k * 56);
    g.bezierCurveTo(top * 0.35, 22 + k * 56, top * 0.6, 70 + k * 56, top - 22, 46 + k * 56);
    g.stroke();
  }
  g.fillStyle = '#9e2f37';
  g.fillRect(top, 0, W - top, W);
  g.fillStyle = 'rgba(255,240,236,0.5)';
  g.fillRect(top, W * 0.4, W - top, 6);
  return canvasTexture(c);
}

let MEAT = null;
export function whalemeatAssets() {
  if (MEAT) return MEAT;
  MEAT = { geo: slabGeometry(0.5, STEAK_H, 0.5, 0.06), mat: new THREE.MeshStandardMaterial({ map: meatTexture(), roughness: 0.55 }), cap: 220, goldCap: 8 };
  return MEAT;
}

// 고래 스테이크: 흰 접시(테) 위 두툼한 구운 고기(석쇠 자국), 초록 잎 하나. 모양(강화): up(Lv.1) 윤기 나는 양념색 · rim(Lv.3) 금테 · leaf(Lv.5) 금박
const STEAK_LOOK = { up: false, rim: false, leaf: false };
function steakGeometry(st, gold = false) {
  const plate = gold ? '#f6d777' : '#f7f4ee';
  const rim = gold || st.rim ? NATION_COL.gold : '#d9dde6';
  const meat = gold ? '#e9b24a' : st.up ? '#7a2a22' : '#8e3b2c';
  const sear = gold ? '#b98320' : st.up ? '#3f130f' : '#5a231a';
  // 접시 속에 묻힌 테(도넛) 밑 띠는 어느 쪽에서도 안 보여 뺀다
  const y0 = -STEAK_H / 2;
  const inPlate = (p) => p.y > y0 + 1e-6 && p.y < y0 + 0.06 - 1e-6 && Math.hypot(p.x, p.z) < 0.34 + (p.y - y0) - 1e-6;
  const parts = [
    part(cyl(0.4, 0.34, 0.06, 20), plate, 0, -STEAK_H / 2 + 0.03, 0),
    dropInside(part(new THREE.TorusGeometry(0.37, 0.025, 6, 22), rim, 0, -STEAK_H / 2 + 0.065, 0, Math.PI / 2), inPlate),
    part(box(0.48, 0.12, 0.34, 0.05), meat, -0.02, -STEAK_H / 2 + 0.12, 0.0, 0, 0.25),
  ];
  // 석쇠 자국 셋(살 위에 얇은 막대)
  for (let i = -1; i <= 1; i++) parts.push(part(bar(0.05, 0.012, 0.32), sear, -0.02 + i * 0.13, -STEAK_H / 2 + 0.183, 0, 0, 0.25 + 0.6));
  parts.push(part(ball(0.07, 8, 6), gold ? '#f2c14e' : '#5aa850', 0.24, -STEAK_H / 2 + 0.11, -0.16, 0, 0, 0, 1, 0.5, 1));
  if (st.up && !gold) parts.push(part(bar(0.3, 0.01, 0.06), '#c1442f', -0.02, -STEAK_H / 2 + 0.186, 0.02, 0, 0.25));
  if (st.leaf && !gold) parts.push(part(bar(0.12, 0.012, 0.1), NATION_COL.gold, 0.06, -STEAK_H / 2 + 0.19, -0.03, 0, 0.7));
  const geo = merge(parts);
  geo.computeBoundingSphere();
  return geo;
}

let STEAK = null;
export function whalesteakAssets() {
  if (STEAK) return STEAK;
  STEAK = {
    geo: steakGeometry(STEAK_LOOK),
    goldGeo: steakGeometry(STEAK_LOOK, true),
    mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.02 }),
    goldMat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.3, emissive: '#5a3a00', emissiveIntensity: 0.25 }),
    cap: 160,
    goldCap: 30,
  };
  return STEAK;
}

// 고래 강화 단계의 모양(Lv.1 색 · Lv.3 금테 · Lv.5 금박)을 고친다. 바뀐 게 있으면 새 기하(부르는 쪽이 층 메시에 끼운다)
export function styleWhalesteak(lv) {
  const next = { up: lv >= 1, rim: lv >= 3, leaf: lv >= 5 };
  if (next.up === STEAK_LOOK.up && next.rim === STEAK_LOOK.rim && next.leaf === STEAK_LOOK.leaf) return null;
  Object.assign(STEAK_LOOK, next);
  return steakGeometry(STEAK_LOOK);
}

// ───────────── 통조림 공장(포장대에 덧붙인다) ─────────────
// 포장대 root(본체 가운데 바닥) 기준: 북서쪽 굴뚝(붉은 벽돌에 흰 띠, 꼭대기에서 연기), 본체 위 '통조림' 간판, 본체 동쪽에서 선반으로 가는 짧은 컨베이어,
// 본체 지붕의 캔 모양 탑. 포장대 막는 자리(본체 + 선반) 안에만 선다
export function makeCanneryKit() {
  const M = mats();
  const root = new THREE.Group();
  const C = NATION_COL;
  const parts = [
    // 굴뚝(본체 북서쪽 모서리)
    part(cyl(0.2, 0.26, 2.2, 12), '#b5523f', -1.0, 1.1 + 0.9, -0.7),
    part(cyl(0.215, 0.215, 0.16, 12), '#fff3e6', -1.0, 2.6, -0.7),
    part(cyl(0.23, 0.23, 0.12, 12), '#3a3f4a', -1.0, 3.06, -0.7),
    // 지붕 캔 탑(큰 참치캔 하나: 은빛 몸통에 파란 딱지)
    part(cyl(0.3, 0.3, 0.34, 16), '#c9d2de', -0.2, 1.17, -0.35),
    part(cyl(0.305, 0.305, 0.18, 16), C.blue, -0.2, 1.17, -0.35),
    part(cyl(0.27, 0.27, 0.02, 16), '#eef2f6', -0.2, 1.35, -0.35),
    // 컨베이어: 본체 동쪽 벽 → 선반(로컬 x 0.35 → 0.55)
    part(box(0.5, 0.06, 0.5, 0.02), '#3a3f4a', 0.45, 0.82, -0.35),
    part(box(0.52, 0.08, 0.08, 0.02), C.gold, 0.45, 0.86, -0.08),
    part(box(0.52, 0.08, 0.08, 0.02), C.gold, 0.45, 0.86, -0.62),
  ];
  for (const x of [0.28, 0.45, 0.62]) parts.push(part(cyl(0.035, 0.035, 0.46, 8), '#9aa6b6', x, 0.86, -0.35, Math.PI / 2));
  root.add(solid(parts, M.vShiny));
  // 간판: 본체 앞(남쪽) 위 '통조림'(붉은 바탕)
  const [c, g] = makeCanvas(256, 80);
  g.fillStyle = C.red;
  roundRect(g, 4, 4, 248, 72, 18);
  g.fill();
  g.strokeStyle = '#fff8ea';
  g.lineWidth = 5;
  roundRect(g, 12, 12, 232, 56, 12);
  g.stroke();
  const tex = canvasTexture(c);
  const draw = () => {
    g.fillStyle = C.red;
    roundRect(g, 16, 16, 224, 48, 10);
    g.fill();
    g.fillStyle = '#fff8ea';
    g.font = `44px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('통조림', 128, 42);
    tex.needsUpdate = true;
  };
  draw();
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.38), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
  sign.position.set(-0.45, 1.18, 0.2);
  root.add(sign);
  const smokeTop = new THREE.Object3D();
  smokeTop.position.set(-1.0, 3.2, -0.7);
  root.add(smokeTop);
  return { root, smokeTop, redraw: draw };
}

// ───────────── 새 부두 ─────────────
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
// 흰 탑에 파란 띠 둘(나라 색), 등 방 위에 금빛 왕관(뾰족 다섯과 보석), 꼭대기에 나라 깃발. 빛줄기 둘이 돈다(beam.rotation.y).
// setGold(k): 0 → 1로 탑·띠가 금빛으로(끝 꾸밈 셋째 칸 '등대 금빛'). crownGlow(k): 왕관 등대 빛(해금)으로 빛줄기가 금빛으로 짙어진다
export function makeCrownLighthouse() {
  const M = mats();
  const root = new THREE.Group();
  const C = NATION_COL;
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

// ───────────── 배 ─────────────
// 문 연출의 첫 배(참치 어선)는 이물이 짧고 높으며 배 밑은 파랑, 뱃전은 흰색이다. 조타실과 고물의 A자 감개 틀, 돛대의 나라 깃발을 단다. 짐칸(hold)에 참치를 얹는다.
// 길이 4.2, 이물은 로컬 -x. root는 물 높이
export function makeFleetBoat() {
  const M = mats();
  const root = new THREE.Group();
  const C = NATION_COL;
  const parts = [
    part(box(4.0, 0.7, 1.5, 0.2), C.blue, 0, -0.1, 0),
    part(new THREE.ConeGeometry(0.75, 1.0, 4, 1), C.blue, -2.25, -0.08, 0, 0, Math.PI / 4, Math.PI / 2, 1, 1, 0.7),
    part(box(4.05, 0.12, 1.56, 0.04), C.white, 0, 0.28, 0),
    part(box(4.0, 0.06, 1.4, 0.02), '#c9b79c', 0, 0.36, 0),
    // 짐칸 테
    part(box(1.7, 0.18, 1.1, 0.03), PAL.woodDark, -0.6, 0.45, 0),
    // 조타실
    part(box(1.0, 0.8, 1.1, 0.06), C.white, 1.1, 0.8, 0),
    part(box(1.02, 0.18, 1.12, 0.02), '#24324a', 1.1, 0.98, 0),
    part(box(1.15, 0.08, 1.25, 0.03), C.red, 1.1, 1.24, 0),
    // A자 기둥(고물)
    part(cyl(0.05, 0.05, 1.5, 6), C.gold, 1.85, 1.05, 0.5, 0.25),
    part(cyl(0.05, 0.05, 1.5, 6), C.gold, 1.85, 1.05, -0.5, -0.25),
    part(cyl(0.045, 0.045, 0.7, 6), C.gold, 1.85, 1.75, 0, Math.PI / 2),
    // 돛대
    part(cyl(0.04, 0.05, 1.8, 6), '#3a4558', -1.6, 1.2, 0),
    // 구명 튜브
    part(new THREE.TorusGeometry(0.13, 0.045, 6, 12), C.red, 1.1, 0.75, 0.57),
  ];
  // 짐칸의 참치 셋(정적: 실은 참치)
  for (let i = 0; i < 3; i++) parts.push(part(new THREE.CapsuleGeometry(0.13, 0.6, 3, 8), '#3b5a86', -0.6 + (i - 1) * 0.12, 0.6 + i * 0.05, (i - 1) * 0.3, 0, 0.2 * (i - 1), Math.PI / 2));
  root.add(solid(parts, M.v));
  const flag = flagCloth(0.55, 0.36);
  flag.position.set(-1.58, 2.08, 0);
  root.add(flag);
  const hold = new THREE.Object3D();
  hold.position.set(-0.6, 0.75, 0);
  root.add(hold);
  const funnelTop = new THREE.Object3D();
  funnelTop.position.set(1.1, 1.5, 0);
  root.add(funnelTop);
  // 끝 꾸밈 '만선기': 돛대 → 이물 · 돛대 → 고물로 오색 삼각기 줄(처음엔 숨김)
  const bunt = makeBunting([[-2.3, 0.5, 0], [-1.6, 2.0, 0], [1.85, 1.75, 0]], 9);
  bunt.visible = false;
  root.add(bunt);
  return { root, hold, flag, funnelTop, bunt };
}

// 바다 건너 손님 배는 남색 배 밑에 금띠를 두르고 돛대 셋에 큰 나라 깃발과 만선기 줄을 단다. kind에 따라 배 밑 색이 조금 다르다.
// 짐칸(bed)은 가운데 갑판. 길이 7.8, 이물은 로컬 -x
export function makeFlagship(kind = 0) {
  const M = mats();
  const root = new THREE.Group();
  const C = NATION_COL;
  const hull = ['#1d3566', '#2a4f8f', '#3b2f6e'][kind % 3];
  const parts = [
    part(box(7.4, 0.9, 2.3, 0.3), hull, 0, -0.05, 0),
    part(new THREE.ConeGeometry(1.15, 1.4, 4, 1), hull, -3.9, -0.02, 0, 0, Math.PI / 4, Math.PI / 2, 1, 1, 0.68),
    part(box(7.45, 0.12, 2.36, 0.04), C.gold, 0, 0.42, 0),
    part(box(7.3, 0.06, 2.1, 0.02), '#c9b79c', 0, 0.5, 0),
    part(box(1.9, 0.9, 2.0, 0.08), '#f7f4ee', 2.6, 0.95, 0),
    part(box(2.0, 0.1, 2.1, 0.03), C.red, 2.6, 1.44, 0),
    part(box(2.6, 0.16, 1.8, 0.03), PAL.woodDark, -0.8, 0.6, 0),
  ];
  for (const x of [-2.6, -0.6, 1.4]) parts.push(part(cyl(0.05, 0.06, 2.6, 6), '#3a4558', x, 1.8, 0));
  root.add(solid(parts, M.v));
  const flags = [];
  for (const x of [-2.6, -0.6, 1.4]) {
    const f = flagCloth(0.8, 0.52);
    f.position.set(x + 0.02, 3.08, 0);
    root.add(f);
    flags.push(f);
  }
  const bunt = makeBunting([[-4.4, 0.6, 0], [-2.6, 3.0, 0], [-0.6, 3.0, 0], [1.4, 3.0, 0], [3.6, 1.2, 0]], 18);
  root.add(bunt);
  const bed = new THREE.Group();
  bed.position.set(-0.8, 0.72 + STEAK_H / 2, 0);
  root.add(bed);
  const funnelTop = new THREE.Object3D();
  funnelTop.position.set(2.6, 1.8, 0);
  root.add(funnelTop);
  return { root, bed, flags, bunt, funnelTop };
}

// 오색 삼각기 줄: 점들(로컬)을 잇는 줄에 n장. 한 덩어리(정점 색)
export function makeBunting(points, n = 12) {
  const cols = [NATION_COL.red, NATION_COL.gold, NATION_COL.blue, '#5aa850', '#ffffff'];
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

// ───────────── 고래 마당 ─────────────
// 천막: 기둥 넷에 하늘·흰 줄무늬 지붕(고기 깔판 위). w × d, root는 가운데 바닥
export function makeWhaleTent(w = 2.4, d = 2.0) {
  const M = mats();
  const parts = [];
  const hh = 2.4;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(part(cyl(0.05, 0.06, hh, 8), PAL.woodDark, (sx * w) / 2, hh / 2, (sz * d) / 2));
  // 지붕: 줄무늬 띠 여섯(박공 두 쪽)
  const n = 6;
  for (let i = 0; i < n; i++) {
    const col = i % 2 ? '#ffffff' : '#6fa9e0';
    const x = -w / 2 + ((i + 0.5) * w) / n;
    for (const sz of [-1, 1]) parts.push(part(box(w / n + 0.01, 0.05, d / 2 + 0.3, 0.01), col, x, hh + 0.28, (sz * (d / 2 + 0.3)) / 2, sz * -0.5));
  }
  parts.push(part(cyl(0.05, 0.05, w + 0.2, 6), NATION_COL.gold, 0, hh + 0.55, 0, 0, 0, Math.PI / 2));
  const g = new THREE.Group();
  g.add(solid(parts, M.v));
  return g;
}

// 고기 깔판: 낮은 나무 깔판(고래고기 더미가 얹힌다). anchor: 더미 자리(깔판 윗면)
export function makeMeatPallet(w = 2.3, d = 1.7) {
  const M = mats();
  const parts = [];
  for (let i = 0; i < 5; i++) parts.push(part(box(w, 0.05, d / 5 - 0.04, 0.01), PAL.wood, 0, 0.13, -d / 2 + ((i + 0.5) * d) / 5));
  for (const x of [-w / 2 + 0.15, 0, w / 2 - 0.15]) parts.push(part(box(0.14, 0.1, d, 0.02), PAL.woodDark, x, 0.05, 0));
  const root = new THREE.Group();
  root.add(solid(parts, M.v));
  const anchor = new THREE.Group();
  anchor.position.y = 0.16 + STEAK_H / 2;
  root.add(anchor);
  return { root, anchor };
}

// 고래 화덕: 돌 화덕(둥근 아궁이가 남쪽을 본다, 안에 붉은 불), 벽돌 굴뚝, 앞 쟁반(고기 넣는 곳, 서쪽)과 내는 선반(동쪽), 철판 뚜껑.
// root는 화덕 가운데 바닥. tray·shelf: 고기·스테이크를 얹는 자리(로컬), mouth: 불빛(setFire(k)로 밝기), lid: 굽는 동안 들썩이는 뚜껑, chimneyTop: 연기
export function makeWhaleOven() {
  const M = mats();
  const root = new THREE.Group();
  const parts = [
    part(box(1.7, 0.18, 1.2, 0.04), '#8a8f9c', 0, 0.09, 0),
    part(box(1.5, 0.95, 1.05, 0.18), '#b9a58d', 0, 0.62, 0),
    part(box(1.56, 0.12, 1.1, 0.04), '#8d6a4e', 0, 1.12, 0),
    // 둥근 아궁이 테(남쪽)
    part(new THREE.TorusGeometry(0.3, 0.07, 8, 16, Math.PI), '#6b5242', 0, 0.42, 0.53),
    part(box(0.74, 0.08, 0.1, 0.02), '#6b5242', 0, 0.42, 0.53),
    // 굴뚝(북동쪽)
    part(box(0.36, 1.4, 0.36, 0.04), '#b5523f', 0.5, 1.8, -0.3),
    part(box(0.42, 0.12, 0.42, 0.03), '#3a3f4a', 0.5, 2.54, -0.3),
    // 쟁반 받침(서쪽 앞)과 선반(동쪽 앞)
    part(box(0.7, 0.55, 0.6, 0.04), PAL.woodDark, -1.15, 0.28, 0.35),
    part(box(0.74, 0.05, 0.64, 0.02), '#c9b79c', -1.15, 0.58, 0.35),
    part(box(0.7, 0.55, 0.6, 0.04), PAL.woodDark, 1.15, 0.28, 0.35),
    part(box(0.74, 0.05, 0.64, 0.02), '#e8e2d6', 1.15, 0.58, 0.35),
  ];
  root.add(solid(parts, M.v));
  // 아궁이 불(따로: 밝기가 바뀐다)
  const fireMat = MAT.glow.clone();
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.27, 16, 0, Math.PI), fireMat);
  mouth.position.set(0, 0.42, 0.535);
  root.add(mouth);
  // 철판 뚜껑(굽는 동안 들썩)
  const lid = solid([part(box(0.9, 0.06, 0.7, 0.02), '#3a3f4a', 0, 0, 0), part(cyl(0.05, 0.05, 0.1, 8), NATION_COL.gold, 0, 0.07, 0)], M.vShiny);
  lid.position.set(0, 1.21, 0);
  root.add(lid);
  const tray = new THREE.Group();
  tray.position.set(-1.15, 0.61 + STEAK_H / 2, 0.35);
  root.add(tray);
  const shelf = new THREE.Group();
  shelf.position.set(1.15, 0.61 + STEAK_H / 2, 0.35);
  root.add(shelf);
  const chimneyTop = new THREE.Object3D();
  chimneyTop.position.set(0.5, 2.7, -0.3);
  root.add(chimneyTop);
  const setFire = (k) => {
    fireMat.emissiveIntensity = 0.5 + 1.4 * k;
  };
  setFire(0);
  return { root, tray, shelf, mouth, lid, chimneyTop, setFire };
}

// 고래 망루: 나무 다리 넷 위 작은 망대(지붕·나라 깃발), 망원경. root는 바닥 가운데
export function makeWhaleTower() {
  const M = mats();
  const parts = [];
  const h = 2.6;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(part(cyl(0.06, 0.08, h, 6), PAL.woodDark, sx * 0.42, h / 2, sz * 0.42, sz * 0.06, 0, -sx * 0.06));
  parts.push(part(box(1.2, 0.1, 1.2, 0.02), PAL.wood, 0, h, 0));
  for (const s of [-1, 1]) {
    parts.push(part(box(1.2, 0.35, 0.06, 0.02), PAL.wood, 0, h + 0.22, s * 0.57));
    parts.push(part(box(0.06, 0.35, 1.2, 0.02), PAL.wood, s * 0.57, h + 0.22, 0));
  }
  parts.push(part(new THREE.ConeGeometry(0.95, 0.6, 4), NATION_COL.red, 0, h + 1.15, 0, 0, Math.PI / 4));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(part(cyl(0.035, 0.035, 0.8, 5), PAL.woodDark, sx * 0.5, h + 0.45, sz * 0.5));
  // 망원경(북서쪽 바다를 본다)
  parts.push(part(cyl(0.05, 0.08, 0.55, 8), NATION_COL.gold, -0.35, h + 0.5, -0.35, 0.9, 0.78, 0));
  const g = new THREE.Group();
  g.add(solid(parts, M.v));
  const flag = flagCloth(0.5, 0.33);
  flag.position.set(0.02, h + 1.75, 0);
  const pole = solid([part(cyl(0.025, 0.025, 0.5, 5), '#f4efe6', 0, h + 1.5, 0)], M.v);
  g.add(pole, flag);
  return g;
}

// 고래 수레: 두 바퀴 손수레(나무 짐칸, 붉은 손잡이, 나라 깃발). bed: 스테이크를 얹는 자리. 앞(손잡이)이 로컬 -z
export function makeWhaleCart() {
  const M = mats();
  const parts = [
    part(box(0.9, 0.08, 0.7, 0.02), PAL.wood, 0, 0.42, 0),
    part(box(0.9, 0.18, 0.05, 0.02), PAL.woodDark, 0, 0.53, 0.33),
    part(box(0.9, 0.18, 0.05, 0.02), PAL.woodDark, 0, 0.53, -0.33),
    part(box(0.05, 0.18, 0.7, 0.02), PAL.woodDark, 0.43, 0.53, 0),
    part(box(0.05, 0.18, 0.7, 0.02), PAL.woodDark, -0.43, 0.53, 0),
    part(cyl(0.025, 0.025, 1.0, 6), NATION_COL.red, 0.25, 0.5, -0.75, Math.PI / 2 - 0.25),
    part(cyl(0.025, 0.025, 1.0, 6), NATION_COL.red, -0.25, 0.5, -0.75, Math.PI / 2 - 0.25),
    part(cyl(0.025, 0.025, 0.5, 6), NATION_COL.red, 0, 0.62, -1.22, 0, 0, Math.PI / 2),
    part(cyl(0.024, 0.024, 0.8, 5), '#f4efe6', 0.4, 0.85, 0.3),
  ];
  for (const s of [-1, 1]) parts.push(part(cyl(0.26, 0.26, 0.06, 14), '#5a3a26', s * 0.5, 0.26, 0.05, 0, 0, Math.PI / 2), part(cyl(0.06, 0.06, 0.08, 8), NATION_COL.gold, s * 0.52, 0.26, 0.05, 0, 0, Math.PI / 2));
  const root = new THREE.Group();
  root.add(solid(parts, M.v));
  const flag = flagCloth(0.34, 0.22);
  flag.position.set(0.41, 1.24, 0.3);
  root.add(flag);
  const bed = new THREE.Group();
  bed.position.set(0, 0.46 + STEAK_H / 2, 0);
  root.add(bed);
  return { root, bed };
}

// '참치 마을' 간판 판(시장 아치 위에 거는 판): 파란 판에 흰 글씨와 금 테. 동서 양쪽에서 읽힌다
export function makeTownSign(width = 2.3) {
  const [c, g] = makeCanvas(512, 128);
  const tex = canvasTexture(c);
  const draw = () => {
    g.clearRect(0, 0, 512, 128);
    g.fillStyle = NATION_COL.gold;
    roundRect(g, 4, 4, 504, 120, 26);
    g.fill();
    g.fillStyle = NATION_COL.blue;
    roundRect(g, 14, 14, 484, 100, 20);
    g.fill();
    g.fillStyle = '#fff8ea';
    g.font = `68px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('참치 마을', 256, 68);
    tex.needsUpdate = true;
  };
  draw();
  const root = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 });
  for (const s of [-1, 1]) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(width, width / 4), mat);
    sign.position.set(s * 0.1, 0, 0);
    sign.rotation.y = s < 0 ? -Math.PI / 2 : Math.PI / 2;
    root.add(sign);
  }
  root.userData.redraw = draw;
  return root;
}

// ───────────── 마을 사람 옷 ─────────────
// 참치 마을 손님: 나라 색(파랑·흰·붉은·노랑) 저고리풍 코트에 흰·남색·금빛 모자
export function townLook(r = Math.random) {
  const pick = (a) => a[Math.floor(r() * a.length)];
  return look({ coat: pick(['#2f62b8', '#f2f0ea', '#d9564c', '#f2c94c', '#4f8fd6', '#e98a7a']), hat: pick(['#f4f1ea', '#1d3566', '#f2c14e']), pants: pick(PAL.crowdPants), skin: pick(SKINS) });
}

// ───────────── 패드 그림(100칸, 흰 선) ─────────────
const crown = (g, x, y, s = 1) => {
  g.beginPath();
  g.moveTo(x - 22 * s, y + 10 * s);
  g.lineTo(x - 22 * s, y - 12 * s);
  g.lineTo(x - 11 * s, y - 2 * s);
  g.lineTo(x, y - 18 * s);
  g.lineTo(x + 11 * s, y - 2 * s);
  g.lineTo(x + 22 * s, y - 12 * s);
  g.lineTo(x + 22 * s, y + 10 * s);
  g.closePath();
  g.fill();
};
const hull = (g, x, y, s = 1) => {
  g.beginPath();
  g.moveTo(x - 34 * s, y - 6 * s);
  g.lineTo(x + 34 * s, y - 6 * s);
  g.lineTo(x + 24 * s, y + 12 * s);
  g.lineTo(x - 26 * s, y + 12 * s);
  g.closePath();
  g.fill();
};
const flagIcon = (g, x, y, s = 1) => {
  g.fillRect(x - 2 * s, y - 30 * s, 4 * s, 42 * s);
  g.beginPath();
  g.moveTo(x + 2 * s, y - 30 * s);
  g.lineTo(x + 30 * s, y - 22 * s);
  g.lineTo(x + 2 * s, y - 12 * s);
  g.closePath();
  g.fill();
};
const can = (g, x, y, s = 1) => {
  g.fillRect(x - 12 * s, y - 10 * s, 24 * s, 20 * s);
  g.beginPath();
  g.ellipse(x, y - 10 * s, 12 * s, 5 * s, 0, 0, 7);
  g.fill();
};
const meat = (g, x, y, s = 1) => {
  g.beginPath();
  g.rect(x - 14 * s, y - 14 * s, 28 * s, 28 * s);
  g.fill();
};
const whale = (g, x, y, s = 1) => {
  g.beginPath();
  g.ellipse(x - 4 * s, y, 30 * s, 16 * s, 0, 0, 7);
  g.fill();
  g.beginPath();
  g.moveTo(x + 22 * s, y - 4 * s);
  g.lineTo(x + 40 * s, y - 18 * s);
  g.lineTo(x + 38 * s, y + 6 * s);
  g.closePath();
  g.fill();
};
export const NATION_ICONS = {
  nationgate: (g) => {
    flagIcon(g, -10, 10, 1.3);
    crown(g, -2, -36, 0.7);
  },
  fleet: (g) => {
    hull(g, -16, 10, 0.55);
    hull(g, 18, 10, 0.55);
    hull(g, 0, 30, 0.6);
    flagIcon(g, -16, -2, 0.5);
    flagIcon(g, 18, -2, 0.5);
  },
  whalecook: (g) => {
    g.beginPath();
    g.arc(0, -16, 14, 0, 7);
    g.fill();
    g.fillRect(-20, 2, 40, 28);
    g.beginPath();
    g.ellipse(0, -32, 18, 9, 0, 0, 7);
    g.fill();
  },
  whalecart: (g) => {
    g.fillRect(-30, -10, 46, 18);
    g.beginPath();
    g.arc(-12, 18, 10, 0, 7);
    g.fill();
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(16, -2);
    g.lineTo(38, -18);
    g.stroke();
  },
  whalewatch: (g) => {
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(-16, 36);
    g.lineTo(-10, -10);
    g.moveTo(16, 36);
    g.lineTo(10, -10);
    g.stroke();
    g.fillRect(-20, -14, 40, 8);
    g.beginPath();
    g.moveTo(-24, -14);
    g.lineTo(0, -38);
    g.lineTo(24, -14);
    g.closePath();
    g.fill();
  },
  nationday: (g) => {
    crown(g, 0, -20, 1.1);
    g.fillRect(-26, 4, 52, 8);
    flagIcon(g, -30, 34, 0.6);
    flagIcon(g, 22, 34, 0.6);
  },
  whalem: (g) => {
    g.beginPath();
    g.ellipse(0, 10, 36, 12, 0, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(23,50,77,0.85)';
    g.beginPath();
    g.ellipse(-2, 4, 22, 10, 0, 0, 7);
    g.fill();
  },
  canbox: (g) => {
    can(g, -14, 4, 1);
    can(g, 14, 4, 1);
  },
  whalemeat: (g) => meat(g, 0, 0, 1.4),
  whalesteak: (g) => whale(g, -4, 0, 1),
};

// 말풍선 그림(작은 svg)
export const NATION_SVG = {
  canbox: '<svg viewBox="0 0 26 20" width="25" height="19" aria-hidden="true"><rect x="2" y="5" width="22" height="13" rx="2" fill="#d9564c" stroke="#8a2a22" stroke-width="1"/><circle cx="8" cy="11.5" r="3.6" fill="#e8edf3" stroke="#8d99aa" stroke-width=".8"/><circle cx="18" cy="11.5" r="3.6" fill="#e8edf3" stroke="#8d99aa" stroke-width=".8"/><rect x="2" y="3" width="22" height="3" rx="1" fill="#2f62b8"/></svg>',
  whalemeat: '<svg viewBox="0 0 22 20" width="21" height="19" aria-hidden="true"><rect x="3" y="4" width="16" height="13" rx="3" fill="#d95a60" stroke="#8a2a30" stroke-width="1.1"/><path d="M5 8c4-1.6 8 1.6 12 0M5 12.5c4-1.6 8 1.6 12 0" stroke="#fff0ec" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>',
  whalesteak: '<svg viewBox="0 0 26 20" width="25" height="19" aria-hidden="true"><ellipse cx="13" cy="14" rx="11.5" ry="4.6" fill="#f7f4ee" stroke="#c0c6d2" stroke-width="1"/><rect x="5" y="6.5" width="14" height="7" rx="3" fill="#8e3b2c" stroke="#4a1d16" stroke-width="1"/><path d="M8 7v6M12 7v6M16 7v6" stroke="#4a1d16" stroke-width="1.1"/><circle cx="20.5" cy="9.5" r="2.2" fill="#5aa850"/></svg>',
};
