// 6단계 「참치 페스티벌」의 그림(코드 이름 fest, src/festival.js가 부른다).
//   연회 상(긴 상·의자·자리 접시·촛대, 귀빈 의자는 금빛) · 코스 차림대(쟁반 셋 ①②③) · 상마다 코스 간판('2코스 모둠 7/12')
//   불꽃 무대(동쪽 눈밭의 두 탑 + 썰매 길 위 아치 + 큰 왕관) · 왕의 길 돌등(인스턴스: 몸 + 불) · 통구이 무대 꼬치틀(해체쇼 무대 위)
//   통구이 선반 · 통구이 접시(물건 층) · 만국기 줄(축제 고리 꾸밈) · 뼈 국 그릇 · 금화 더미 · 몰이배(끝 연출) · 패드 그림
// 움직이지 않는 부품은 정점 색으로 칠해 한 덩어리로 굽는다(설비 하나 = 그리기 한 번 + 그림자 한 번). 원점 = 바닥 높이의 발자국 가운데.
// three는 물체·재질·기하를 만들 때 Math.random으로 uuid를 짓는다: 부르는 쪽(src/festival.js)이 quiet 안에서 부른다(fx.js)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CAMERA, DECK_Y } from '../config.js';
import { PAL } from './palette.js';
import { vcolor, mergeVC, propMaterial, mixHex } from './props.js';
import { mergeStatic, mergePBR } from './merge.js';
import { aside } from '../fx.js';
import { merge } from './geo.js';
import { DISH_H } from './dishes.js';
import { crownMesh, makeSardineBoat } from './kingdom.js';
import { makeCanvas, canvasTexture, FONT } from '../textures.js';

const HALF = DISH_H / 2;
const UP = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _t = new THREE.Vector3();
const _c = new THREE.Color();

// 코스 셋의 색(차림대 쟁반·자리 그림·딱지): 1 모둠 초록 · 2 고래 스테이크 짙은 붉은 · 3 통구이 금빛 갈색
export const COURSE_COLORS = ['#58b38a', '#a84a4a', '#e0962f'];
export const COURSE_NAMES = ['모둠', '고래 스테이크', '통구이'];

// ───────────── 공용 재질·조각 ─────────────
let VMAT = null;
const vmat = () => VMAT || (VMAT = propMaterial({ roughness: 0.78 }));
const MAT = {};
function mats() {
  if (MAT.ready) return MAT;
  const std = (color, rough = 0.7, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
  MAT.gold = std('#f2c14e', 0.32, 0.75);
  MAT.goldDark = std('#c9971f', 0.4, 0.7);
  MAT.goldRope = std('#f4c95a', 0.45, 0.55);
  MAT.wood = std(PAL.wood, 0.8);
  MAT.woodDark = std(PAL.woodDark, 0.85);
  MAT.white = std('#fbfbf6', 0.6);
  MAT.lamp = new THREE.MeshStandardMaterial({ color: '#fff2b8', emissive: '#ffc94a', emissiveIntensity: 1.5, roughness: 0.4 });
  MAT.flame = new THREE.MeshStandardMaterial({ color: '#ffb347', emissive: '#ff7a1a', emissiveIntensity: 1.8, roughness: 0.6, transparent: true, opacity: 0.92 });
  MAT.flameCore = new THREE.MeshStandardMaterial({ color: '#fff1a8', emissive: '#ffd24a', emissiveIntensity: 2.2, roughness: 0.6 });
  MAT.iron = std('#4a4f5a', 0.5, 0.6);
  MAT.flag = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75, side: THREE.DoubleSide });
  MAT.coin = std('#ffd34d', 0.3, 0.8, { emissive: '#8a5a00', emissiveIntensity: 0.25 });
  MAT.glow = new THREE.MeshBasicMaterial({ color: '#ffe7a0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  MAT.ready = true;
  return MAT;
}

function put(parts, geo, color) {
  if (geo.index) geo = geo.toNonIndexed();
  for (const name of Object.keys(geo.attributes)) if (name !== 'position' && name !== 'normal') geo.deleteAttribute(name);
  parts.push(vcolor(geo, typeof color === 'function' ? color : () => [color, 1]));
  return geo;
}

function body(parts, { shadow = true, mat = vmat() } = {}) {
  const m = new THREE.Mesh(mergeVC(parts), mat);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

function rod(a, b, r0, r1 = r0, seg = 8) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()));
  g.translate(a.x, a.y, a.z);
  return g;
}

const box = (w, h, d, x, y, z, r = 0.02) => {
  const g = new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
  g.translate(x, y, z);
  return g;
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ───────────── 통구이 접시(물건 층) ─────────────
// 흰 타원 접시 위에 껍질이 갈색으로 그을린 대왕 참치 통구이 한 토막, 레몬 반달과 파 한 줌. 높이는 다른 요리와 같은 DISH_H(쌓는 칸이 같다),
// 원점은 밑면 가운데(pools.js KINDS6 약속: festival.js가 registerKindArt로 건다).
// 코스 강화 Lv.3이면 접시 테가 금빛, Lv.5면 살 위에 금박(setRoastLook: 같은 기하의 정점 색만 다시 칠한다 → 모든 통구이가 한 번에 바뀐다)
const RP = { w: 0.84, d: 0.58, h: 0.05 };
const RP_TOP = -HALF + RP.h;
const ROAST_SLAB = { w: 0.5, h: 0.11, d: 0.3 };
let ROAST = null;
const ROAST_STYLE = { rim: false, leaf: false };
const roastParts = [];
function roastColor(part) {
  return (p, n) => {
    const st = ROAST_STYLE;
    if (part === 'plate') {
      const e = Math.max(Math.abs(p.x) / (RP.w / 2), Math.abs(p.z) / (RP.d / 2));
      if (e > 0.86) return [st.rim ? '#f2c14e' : '#2f5d8a', 1];
      return [n.y > 0.5 ? '#fbf8f2' : '#e6e0d6', 1];
    }
    if (part === 'slab') {
      if (n.y > 0.5) {
        // 윗면: 석쇠 자국(어두운 줄)과 기름 윤기, 금박이면 가운데에 금 조각
        if (st.leaf && Math.hypot(p.x - 0.04, p.z + 0.02) < 0.07) return ['#ffe27a', 1.15];
        const grill = Math.abs(Math.sin((p.x + p.z * 0.6) * 38)) > 0.86;
        return [grill ? '#5a2c14' : mixHex('#b4622a', '#d88a44', 0.5 + 0.5 * Math.sin(p.x * 13)), 1];
      }
      return [n.y < -0.5 ? '#6a3518' : mixHex('#e4b49a', '#a3502a', Math.max(0, p.y - RP_TOP) / ROAST_SLAB.h), 1];
    }
    if (part === 'lemon') return [n.y > 0.3 ? '#fff4a8' : '#f2d23a', 1];
    return ['#4f9a3c', 1];
  };
}
function paintRoast(geo) {
  const col = geo.attributes.color;
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  let i = 0;
  for (const { part, count } of roastParts) {
    const fn = roastColor(part);
    for (let k = 0; k < count; k++, i++) {
      // 기하는 밑면 원점(쌓는 곳 윗면에 얹는다: pools.js KINDS6 약속)이라 칠하는 셈은 가운데 원점으로 돌려 본다
      p.fromBufferAttribute(pos, i);
      p.y -= HALF;
      n.fromBufferAttribute(nrm, i);
      const [c, b = 1] = fn(p, n);
      _c.set(c).multiplyScalar(b);
      col.setXYZ(i, _c.r, _c.g, _c.b);
    }
  }
  col.needsUpdate = true;
}
export function roastAssets() {
  if (ROAST) return ROAST;
  const parts = [];
  roastParts.length = 0;
  const add = (part, geo) => {
    const g = put(parts, geo, roastColor(part));
    roastParts.push({ part, count: g.attributes.position.count });
  };
  const plate = new THREE.CylinderGeometry(0.5, 0.46, RP.h, 22, 1);
  plate.scale(RP.w, 1, RP.d);
  plate.translate(0, -HALF + RP.h / 2, 0);
  add('plate', plate);
  const slab = new RoundedBoxGeometry(ROAST_SLAB.w, ROAST_SLAB.h, ROAST_SLAB.d, 2, 0.045);
  slab.translate(-0.04, RP_TOP + ROAST_SLAB.h / 2, 0.01);
  add('slab', slab);
  const lemon = new THREE.CylinderGeometry(0.06, 0.06, 0.05, 8, 1, false, 0, Math.PI);
  lemon.rotateZ(Math.PI / 2);
  lemon.translate(0.29, RP_TOP + 0.025, -0.08);
  add('lemon', lemon);
  for (const [x, z] of [[0.27, 0.1], [0.32, 0.05], [0.25, 0.14]]) {
    const herb = new THREE.ConeGeometry(0.035, 0.08, 5);
    herb.translate(x, RP_TOP + 0.04, z);
    add('herb', herb);
  }
  const geo = mergeVC(parts);
  geo.translate(0, HALF, 0);
  geo.computeBoundingSphere();
  ROAST = {
    geo,
    mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.04 }),
    goldMat: new THREE.MeshStandardMaterial({ vertexColors: true, color: '#ffd56a', roughness: 0.3, metalness: 0.3, emissive: '#5a3a00', emissiveIntensity: 0.3 }),
    cap: 160,
    goldCap: 80,
  };
  return ROAST;
}
// 코스 강화 겉모양(Lv.3 금테 · Lv.5 금박). 바뀐 것이 있으면 true
export function setRoastLook({ rim = false, leaf = false } = {}) {
  if (ROAST_STYLE.rim === !!rim && ROAST_STYLE.leaf === !!leaf) return false;
  ROAST_STYLE.rim = !!rim;
  ROAST_STYLE.leaf = !!leaf;
  if (ROAST) paintRoast(ROAST.geo);
  return true;
}

// ───────────── 연회 상 ─────────────
// 남북으로 긴 상(길이 len, 폭 TABLE.w, 높이 TABLE.h): 흰 식탁보가 옆으로 드리우고 가운데에 금빛 띠, 띠 위에 촛대·꽃 그릇.
// 의자는 양쪽(서 −x · 동 +x)에 n개씩(seatGap 간격): 손님은 상을 보고 앉는다. vip: 금빛 의자(붉은 방석·높은 등받이)로 짓는 자리 번호
// (자리 번호: 서쪽 북→남 0..n−1, 동쪽 북→남 n..2n−1). 돌려주는 seats[i] = { x, z, side(−1 서 · 1 동), vip } (상 기준), setting: 자리 접시 자리
const TABLE = { w: 0.98, h: 0.74, seatDx: 0.8, seatGap: 0.78 };
export function makeBanquetTable(len, n, vip = [], { gap = TABLE.seatGap, gold = false } = {}) {
  const root = new THREE.Group();
  const parts = [];
  const { w, h } = TABLE;
  const runner = gold ? '#f2c14e' : '#b8303e';
  const runnerEdge = gold ? '#fff3c0' : '#f2c14e';
  // 상판 + 식탁보(가장자리가 조금 처진다)
  put(parts, box(w, 0.06, len, 0, h - 0.03, 0, 0.02), '#f7f2e8');
  put(parts, box(w + 0.08, 0.36, len + 0.08, 0, h - 0.2, 0, 0.03), (p, n2) => {
    if (n2.y > 0.5) return ['#fbf7ee', 1];
    // 아래 끝단 금빛 술
    if (p.y < h - 0.34) return ['#e8b84c', 1];
    return [mixHex('#f4eee2', '#e2d8c6', 0.5 + 0.5 * Math.sin(p.x * 30 + p.z * 30)), 1];
  });
  // 가운데 띠(붉은 바탕 + 금 테)
  put(parts, box(gold ? w : 0.34, 0.012, len - 0.1, 0, h + 0.006, 0, 0.004), (p) => [Math.abs(p.x) > (gold ? w / 2 - 0.06 : 0.14) ? runnerEdge : runner, 1]);
  // 다리(식탁보 밑으로 보이는 낮은 끝)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(parts, box(0.08, h - 0.36, 0.08, sx * (w / 2 - 0.08), (h - 0.36) / 2, sz * (len / 2 - 0.1)), PAL.woodDark);
  // 촛대와 꽃 그릇(띠 위, 1.5 간격)
  const k = Math.max(1, Math.round(len / 1.5));
  for (let i = 0; i < k; i++) {
    const z = -len / 2 + (len * (i + 0.5)) / k;
    if (i % 2 === 0) {
      put(parts, new THREE.CylinderGeometry(0.06, 0.08, 0.04, 10).translate(0, h + 0.03, z), '#d9a53a');
      put(parts, new THREE.CylinderGeometry(0.018, 0.018, 0.26, 6).translate(0, h + 0.17, z), '#d9a53a');
      put(parts, new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8).translate(0, h + 0.36, z), '#fff8ec');
    } else {
      put(parts, new THREE.CylinderGeometry(0.1, 0.07, 0.07, 12).translate(0, h + 0.045, z), '#2f5d8a');
      for (let j = 0; j < 5; j++) {
        const a = (j / 5) * Math.PI * 2;
        put(parts, new THREE.SphereGeometry(0.045, 6, 5).translate(Math.cos(a) * 0.06, h + 0.11, z + Math.sin(a) * 0.06), j % 2 ? '#ff8fb1' : '#ffd34d');
      }
    }
  }
  // 의자
  const seats = [];
  const n2 = Math.max(1, n);
  for (let side = 0; side < 2; side++) {
    const sx = side === 0 ? -1 : 1;
    for (let i = 0; i < n2; i++) {
      const idx = side * n2 + i;
      const z = -len / 2 + gap * 0.5 + i * gap + (len - gap * n2) / 2;
      const x = sx * TABLE.seatDx;
      const isVip = vip.includes(idx);
      const frame = isVip ? '#e2b13c' : PAL.woodDark;
      const cushion = isVip ? '#b8303e' : '#d9564c';
      put(parts, box(0.42, 0.06, 0.42, x, 0.44, z, 0.02), frame);
      put(parts, box(0.38, 0.05, 0.38, x, 0.49, z, 0.02), cushion);
      for (const lx of [-0.17, 0.17]) for (const lz of [-0.17, 0.17]) put(parts, box(0.05, 0.42, 0.05, x + lx, 0.21, z + lz, 0.01), frame);
      // 등받이(상 반대쪽)
      const bh = isVip ? 0.78 : 0.5;
      put(parts, box(0.06, bh, 0.4, x + sx * 0.19, 0.47 + bh / 2, z, 0.02), frame);
      if (isVip) put(parts, new THREE.SphereGeometry(0.05, 8, 6).translate(x + sx * 0.19, 0.47 + bh + 0.05, z), '#fff3c0');
      seats.push({ x, z, side: sx, vip: isVip, setting: [sx * (w / 2 - 0.2), z] });
    }
  }
  root.add(body(parts));
  return { root, seats, top: h };
}

// 자리 접시(코스가 놓이는 받침 접시): 모든 자리를 인스턴스 하나로. 코스 강화 Lv.3이면 테가 금빛(setRim)
export function makeSettings(points) {
  const geo = merge([new THREE.CylinderGeometry(0.26, 0.24, 0.02, 20, 1)]);
  const mat = new THREE.MeshStandardMaterial({ color: '#fbf8f2', roughness: 0.35, metalness: 0.05 });
  const rimGeo = new THREE.TorusGeometry(0.25, 0.012, 4, 24).rotateX(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({ color: '#2f5d8a', roughness: 0.4, metalness: 0.2 });
  const plates = new THREE.InstancedMesh(geo, mat, points.length);
  const rims = new THREE.InstancedMesh(rimGeo, rimMat, points.length);
  points.forEach(([x, y, z], i) => {
    _m.compose(_t.set(x, y + 0.01, z), _q.identity(), _s.set(1, 1, 1));
    plates.setMatrixAt(i, _m);
    _m.compose(_t.set(x, y + 0.022, z), _q.identity(), _s.set(1, 1, 1));
    rims.setMatrixAt(i, _m);
  });
  plates.receiveShadow = true;
  const root = new THREE.Group();
  root.add(plates, rims);
  return {
    root,
    setRim(gold) {
      rimMat.color.set(gold ? '#f2c14e' : '#2f5d8a');
      rimMat.metalness = gold ? 0.7 : 0.2;
      rimMat.emissive = new THREE.Color(gold ? '#6a4a00' : '#000000');
      rimMat.emissiveIntensity = gold ? 0.3 : 0;
    },
  };
}

// 뼈 국 그릇: 자리 접시 곁에(코스 강화 Lv.2부터 보인다). 인스턴스 하나
export function makeSoupBowls(points) {
  const parts = [];
  const prof = [
    [0.0, 0.0],
    [0.06, 0.0],
    [0.09, 0.03],
    [0.1, 0.09],
    [0.092, 0.095],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const bowl = new THREE.LatheGeometry(prof, 14);
  put(parts, bowl, (p, n) => [n.y > 0.6 && p.y > 0.05 ? '#3a1c18' : '#8a2a22', 1]);
  const soup = new THREE.CylinderGeometry(0.085, 0.085, 0.01, 14).translate(0, 0.08, 0);
  put(parts, soup, (p) => [Math.hypot(p.x - 0.02, p.z) < 0.03 ? '#8fd06a' : '#e8c89a', 1]);
  const geo = mergeVC(parts);
  const mesh = new THREE.InstancedMesh(geo, vmat(), points.length);
  points.forEach(([x, y, z], i) => {
    _m.compose(_t.set(x, y, z), _q.identity(), _s.set(1, 1, 1));
    mesh.setMatrixAt(i, _m);
  });
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}

// ───────────── 상 간판(상 하나가 한 코스를 함께 먹는다: 큰 글씨 '고래 스테이크', 아래 '3코스 · 2/8') ─────────────
// 기둥 위 판(캔버스 글씨). draw({ title, sub, color, k }): 글이 바뀔 때만 다시 그린다(부르는 쪽이 같은 글이면 부르지 않는다).
// k: 아래 막대(기다림이 남은 몫, 0~1, 없으면 그리지 않는다). 원점 = 기둥 밑, 판은 화면을 본다.
// 판(2.7 × 1.18)은 폭 390px 폰 화면에서 요리 이름이 약 14px로 읽히는 크기다.
const TABLE_SIGN = { w: 2.7, h: 1.18 };
export function makeTableSign(h = 2.2) {
  const root = new THREE.Group();
  const parts = [];
  const bh = TABLE_SIGN.h;
  put(parts, box(0.08, h - bh / 2 + 0.05, 0.08, 0, (h - bh / 2 + 0.05) / 2, 0), PAL.woodDark);
  put(parts, new THREE.SphereGeometry(0.07, 8, 6).translate(0, h + bh / 2 + 0.06, 0), '#f2c14e');
  root.add(body(parts));
  const W = 384;
  const H = 168;
  const [c, g] = makeCanvas(W, H);
  const tex = canvasTexture(c);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(TABLE_SIGN.w, bh), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, side: THREE.DoubleSide }));
  board.position.y = h;
  board.rotation.set(-CAMERA.pitch * 0.35, CAMERA.yaw, 0, 'YXZ');
  board.renderOrder = 3;
  root.add(board);
  const draw = ({ title = '', sub = '', color = '#7a1f2a', k = null } = {}) => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(30,22,40,0.86)';
    g.beginPath();
    g.roundRect ? g.roundRect(4, 4, W - 8, H - 8, 22) : g.rect(4, 4, W - 8, H - 8);
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = color;
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#fff6dc';
    g.font = `bold 62px ${FONT}`;
    g.fillText(title, W / 2, sub ? 58 : H / 2 - 4, W - 30);
    if (sub) {
      g.font = `bold 44px ${FONT}`;
      g.fillStyle = '#ffe08a';
      g.fillText(sub, W / 2, 118, W - 30);
    }
    if (k !== null) {
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.fillRect(28, 146, W - 56, 9);
      g.fillStyle = k < 0.3 ? '#ff8a6a' : color;
      g.fillRect(28, 146, (W - 56) * Math.max(0, Math.min(1, k)), 9);
    }
    tex.needsUpdate = true;
  };
  return { root, board, draw };
}
// ───────────── 연회 차림대 ─────────────
// 둥근 상(지름 1.2, 높이 0.8) 위에 쟁반 셋(코스 색 테 + 번호), 가운데 금빛 종. 뒤(동쪽)에 '코스' 간판 기둥.
// trays[k]: 코스 k의 요리가 쌓이는 자리(쟁반 윗면). 쟁반이 작아 요리는 0.55배로 앉는다(부르는 쪽 Stack 앵커 배율)
export const STATION = { r: 0.62, h: 0.8, tray: 0.27, scale: 0.55 };
export function makeCourseStation() {
  const root = new THREE.Group();
  const parts = [];
  const { r, h } = STATION;
  put(parts, new THREE.CylinderGeometry(r, r * 0.92, 0.06, 28).translate(0, h - 0.03, 0), '#f7f2e8');
  put(parts, new THREE.CylinderGeometry(r + 0.04, r + 0.04, 0.3, 28, 1, true).translate(0, h - 0.18, 0), (p) => [p.y < h - 0.3 ? '#e8b84c' : '#b8303e', 1]);
  put(parts, new THREE.CylinderGeometry(0.12, 0.2, h - 0.3, 10).translate(0, (h - 0.3) / 2, 0), PAL.woodDark);
  put(parts, new THREE.CylinderGeometry(0.38, 0.42, 0.06, 16).translate(0, 0.03, 0), PAL.woodDark);
  const trays = [];
  const at = [[-0.27, -0.2], [0.27, -0.2], [0, 0.27]];
  for (let k = 0; k < at.length; k++) {
    const [x, z] = at[k];
    put(parts, new THREE.CylinderGeometry(STATION.tray, STATION.tray, 0.03, 18).translate(x, h + 0.015, z), (p) => [Math.hypot(p.x - x, p.z - z) > STATION.tray - 0.04 ? COURSE_COLORS[k] : '#fffaf0', 1]);
    const a = new THREE.Group();
    a.position.set(x, h + 0.03, z);
    a.scale.setScalar(STATION.scale);
    root.add(a);
    trays.push(a);
  }
  // 종
  put(parts, new THREE.SphereGeometry(0.07, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, h + 0.03, 0), '#f2c14e');
  put(parts, new THREE.SphereGeometry(0.018, 6, 5).translate(0, h + 0.11, 0), '#f2c14e');
  root.add(body(parts));
  // 간판 기둥(동쪽 뒤): 기둥 + 판(번호 셋)
  const sp = [];
  put(sp, box(0.08, 1.9, 0.08, r + 0.15, 0.95, 0), PAL.woodDark);
  put(sp, box(0.06, 0.06, 0.06, r + 0.15, 1.93, 0), '#f2c14e');
  root.add(body(sp));
  const [c, g] = makeCanvas(256, 96);
  g.fillStyle = '#7a1f2a';
  g.fillRect(0, 0, 256, 96);
  g.strokeStyle = '#f2c14e';
  g.lineWidth = 8;
  g.strokeRect(4, 4, 248, 88);
  g.font = `bold 34px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fff3c0';
  g.fillText('연회 차림대', 128, 30);
  for (let k = 0; k < COURSE_COLORS.length; k++) {
    const x = 128 + (k - 1) * 56;
    g.fillStyle = COURSE_COLORS[k];
    g.beginPath();
    g.arc(x, 68, 16, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff';
    g.font = `bold 22px ${FONT}`;
    g.fillText(String(k + 1), x, 69);
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.38), new THREE.MeshStandardMaterial({ map: canvasTexture(c), roughness: 0.8, side: THREE.DoubleSide }));
  sign.position.set(r + 0.15, 1.62, 0);
  sign.rotation.y = CAMERA.yaw;
  sign.castShadow = true;
  root.add(sign);
  return { root, trays };
}

// ───────────── 불꽃 무대(큰 왕관) ─────────────
// 동쪽 눈밭에 선 두 탑(남·북, 무대 판 + 붉은 천 + 금 기둥)과 그 사이 썰매 길(z 가운데) 위를 건너는 아치, 아치 한가운데 큰 왕관.
// 아치 밑으로 썰매·행진이 지난다(gap). 탑 윗면 네 귀퉁이가 불꽃 쏘는 자리(launch, 무대 기준). crown: 왕관 묶음(빛날 때 halo)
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
    put(parts, box(tw, H, td, 0, H / 2, z, 0.05), (p, n) => {
      if (n.y > 0.6) return [mixHex('#c9935e', '#b98552', 0.5 + 0.5 * Math.sin(p.x * 22)), 1];
      if (p.y > H - 0.14) return ['#f2c14e', 1];
      return [mixHex('#c0303f', '#9a2230', 0.5 + 0.5 * Math.sin(p.x * 18 + p.z * 18)), 1];
    });
    // 계단(서쪽)
    for (let i = 0; i < 3; i++) put(parts, box(0.3, (H * (i + 1)) / 4, td * 0.6, -tw / 2 - 0.15 - (2 - i) * 0.3, (H * (i + 1)) / 8, z, 0.02), PAL.woodDark);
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
  put(parts, box(tw - 0.2, 0.42, 0.04, 0, FIRE.archY - 0.25, zA + 0.02, 0.01), '#c0303f');
  put(parts, box(tw - 0.2, 0.42, 0.04, 0, FIRE.archY - 0.25, zB - 0.02, 0.01), '#c0303f');
  put(parts, box(tw, 0.12, zB - zA + 0.2, 0, FIRE.archY + 0.06, 0, 0.04), '#f2c14e');
  root.add(body(parts));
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
  const haloMat = mats().glow.clone();
  haloMat.map = canvasTexture(hc);
  haloMat.color.set('#ffffff');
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

// ───────────── 왕의 길 돌등 ─────────────
// 낮은 돌등(받침 · 기둥 · 불집 · 지붕, 키 0.62) points[i] = [x, z, dy?, k?]. 몸은 인스턴스 하나, 불은 따로(켜진 등만 scale 1)
export function makeStoneLanterns(points) {
  const parts = [];
  put(parts, box(0.3, 0.06, 0.3, 0, 0.03, 0, 0.02), '#9aa3b2');
  put(parts, new THREE.CylinderGeometry(0.06, 0.08, 0.26, 8).translate(0, 0.19, 0), '#a9b1bf');
  put(parts, box(0.24, 0.04, 0.24, 0, 0.34, 0, 0.01), '#9aa3b2');
  for (const [x, z] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) put(parts, box(0.04, 0.16, 0.04, x, 0.44, z, 0.01), '#a9b1bf');
  put(parts, new THREE.ConeGeometry(0.22, 0.14, 4).rotateY(Math.PI / 4).translate(0, 0.59, 0), (p, n) => [n.y > 0.4 ? PAL.snow : '#8a93a3', 1]);
  const bodyMesh = new THREE.InstancedMesh(mergeVC(parts), vmat(), points.length);
  const light = new THREE.InstancedMesh(new THREE.BoxGeometry(0.15, 0.13, 0.15), mats().lamp, points.length);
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

// ───────────── 통구이 꼬치틀(해체쇼 무대 위) ─────────────
// 무대 동·서 끝의 쇠 A자 받침 둘과 그 사이 꼬치(spit: x축으로 돈다, 꿴 참치는 부르는 쪽이 붙인다), 밑에 돌 화덕과 장작·불꽃(flames: 깜빡인다).
// spitY: 꼬치 높이(무대 윗면 기준), 원점 = 무대 윗면 가운데
export const ROAST_RIG = { half: 1.45, spitY: 1.05 };
export function makeRoastRig() {
  const root = new THREE.Group();
  const m = mats();
  const parts = [];
  const { half, spitY } = ROAST_RIG;
  for (const sx of [-1, 1]) {
    const x = sx * half;
    for (const sz of [-1, 1]) put(parts, rod(V(x, 0, sz * 0.45), V(x, spitY + 0.08, 0), 0.04, 0.035, 6), '#3f434c');
    put(parts, new THREE.TorusGeometry(0.07, 0.02, 6, 12).rotateY(Math.PI / 2).translate(x, spitY, 0), '#2a2d33');
  }
  // 돌 화덕(타원 돌 고리) + 숯
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    put(parts, new THREE.DodecahedronGeometry(0.13, 0).translate(Math.cos(a) * 1.15, 0.08, Math.sin(a) * 0.42), (p, nn) => [nn.y > 0.5 ? '#c9ced8' : '#7d8594', 1]);
  }
  put(parts, new THREE.CylinderGeometry(1.0, 1.05, 0.06, 20).scale(1, 1, 0.36).translate(0, 0.03, 0), (p) => [Math.sin(p.x * 9 + p.z * 13) > 0.3 ? '#ff7a1a' : '#3a2018', 1]);
  for (const [x, a] of [[-0.5, 0.4], [0.05, -0.3], [0.55, 0.2]]) put(parts, rod(V(x - 0.3, 0.08, -0.18 * Math.sign(a)), V(x + 0.3, 0.12, 0.18 * Math.sign(a)), 0.06, 0.06, 7), PAL.logSide);
  root.add(body(parts));
  // 불꽃(움직인다): 바깥 불꽃 다섯과 속 불꽃 다섯을 인스턴스 둘로(그리기 둘). setFlames(t, on)이 깜빡인다
  const outer = new THREE.InstancedMesh(new THREE.ConeGeometry(0.16, 0.5, 7), m.flame, 5);
  const inner = new THREE.InstancedMesh(new THREE.ConeGeometry(0.08, 0.3, 6), m.flameCore, 5);
  const fl = [];
  for (let i = 0; i < 5; i++) fl.push({ x: -0.8 + i * 0.4, z: i % 2 ? 0.08 : -0.08, base: 0.85 + (i % 3) * 0.15 });
  const setFlames = (t, on) => {
    fl.forEach((f, i) => {
      const s = on ? f.base * (0.85 + Math.sin(t * 13 + f.base * 9) * 0.12) : f.base * 0.35;
      const sy = s * (on ? 1.1 + Math.sin(t * 17 + f.base) * 0.2 : 0.6);
      _m.compose(_t.set(f.x, 0.3 * sy, f.z), _q.identity(), _s.set(s, sy, s));
      outer.setMatrixAt(i, _m);
      _m.compose(_t.set(f.x, 0.25 * sy, f.z), _q.identity(), _s.set(s, sy, s));
      inner.setMatrixAt(i, _m);
    });
    outer.instanceMatrix.needsUpdate = true;
    inner.instanceMatrix.needsUpdate = true;
  };
  setFlames(0, false);
  root.add(outer, inner);
  const spit = new THREE.Group();
  spit.position.y = spitY;
  spit.userData.dynamic = true;
  const rodMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, half * 2 + 0.4, 6).rotateZ(Math.PI / 2), m.iron);
  spit.add(rodMesh);
  // 손잡이(동쪽 끝 크랭크)
  const crank = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.04), m.iron);
  crank.position.set(half + 0.22, -0.12, 0);
  spit.add(crank);
  // 같은 쇠 재질인 꼬챙이와 손잡이를 한 덩어리로 합쳐 돌린다(합치기는 따로 도는 난수 안에서)
  aside(() => mergeStatic(spit, () => false, { exact: true }));
  root.add(spit);
  return { root, spit, setFlames };
}

// 통구이 선반(부두 위): 낮은 나무 선반 + 보온 등 줄. anchor: 접시가 쌓이는 자리(선반 윗면)
export function makeRoastShelf(w = 1.2, d = 0.8) {
  const root = new THREE.Group();
  const parts = [];
  put(parts, box(w, 0.06, d, 0, 0.62, 0, 0.02), '#d8b98a');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(parts, box(0.06, 0.6, 0.06, sx * (w / 2 - 0.05), 0.3, sz * (d / 2 - 0.05)), PAL.woodDark);
  put(parts, box(w, 0.05, d, 0, 0.18, 0, 0.02), PAL.wood);
  // 뒤(북쪽) 보온 등 기둥과 가로대
  for (const sx of [-1, 1]) put(parts, box(0.05, 0.75, 0.05, sx * (w / 2 - 0.05), 1.0, -d / 2 + 0.05), PAL.woodDark);
  put(parts, box(w, 0.05, 0.08, 0, 1.36, -d / 2 + 0.05), PAL.woodDark);
  root.add(body(parts));
  // 보온 등 셋(한 덩어리)
  const lamps = [];
  for (let i = 0; i < 3; i++) lamps.push(new THREE.ConeGeometry(0.09, 0.1, 8, 1, true).rotateX(Math.PI).translate(-w / 3 + (i * w) / 3, 1.28, -d / 2 + 0.06));
  root.add(new THREE.Mesh(merge(lamps), mats().lamp));
  const anchor = new THREE.Group();
  anchor.position.y = 0.65;
  root.add(anchor);
  return { root, anchor };
}

// ───────────── 만국기 줄 ─────────────
// segments: [[[ax, az], [bx, bz]], …] 구간마다 처진 밧줄과 세모 깃발(오방색 + 금빛). y: 줄 높이(local이면 그대로, 아니면 DECK_Y 위),
// poles: 구간 끝마다 기둥을 세운다. 깃발은 인스턴스 하나(색은 인스턴스 색), 밧줄은 합친 관
const FLAG_COLORS = ['#d9564c', '#f2c14e', '#3f7fd0', '#58b38a', '#f4f1ea', '#ee9cb4'];
export function makeFlagLine(segments, { y = 2.4, sag = 0.3, size = 0.26, gap = 0.42, poles = false, local = false, knobs = false } = {}) {
  const root = new THREE.Group();
  const base = local ? 0 : DECK_Y;
  const ropes = [];
  const flags = [];
  const poleParts = [];
  for (const [[ax, az], [bx, bz]] of segments) {
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.2) continue;
    const N = Math.max(4, Math.round(len * 3));
    const pts = [];
    for (let j = 0; j <= N; j++) {
      const t = j / N;
      pts.push(new THREE.Vector3(ax + (bx - ax) * t, base + y - Math.sin(t * Math.PI) * sag, az + (bz - az) * t));
    }
    ropes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N, 0.014, 4));
    const n = Math.max(1, Math.floor(len / gap));
    const yaw = Math.atan2(-(bz - az), bx - ax);
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n;
      flags.push({ x: ax + (bx - ax) * t, y: base + y - Math.sin(t * Math.PI) * sag, z: az + (bz - az) * t, yaw, c: FLAG_COLORS[(flags.length * 5 + j) % FLAG_COLORS.length] });
    }
    if (poles) {
      for (const [px, pz] of [[ax, az], [bx, bz]]) {
        put(poleParts, rod(V(px, base, pz), V(px, base + y + 0.12, pz), 0.04, 0.035, 6), PAL.woodDark);
        if (knobs) put(poleParts, new THREE.SphereGeometry(0.07, 8, 6).translate(px, base + y + 0.18, pz), '#f2c14e');
      }
    }
  }
  // 밧줄(금빛 관)과 기둥은 정점 색 한 덩어리(그리기 한 번)
  for (const r of ropes) put(poleParts, r, '#e8b84c');
  if (poleParts.length) root.add(body(poleParts, { shadow: false }));
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0, -1.2, 0], 3));
  tri.computeVertexNormals();
  const im = new THREE.InstancedMesh(tri, mats().flag, Math.max(1, flags.length));
  flags.forEach((f, i) => {
    _q.setFromAxisAngle(UP, f.yaw);
    _m.compose(_t.set(f.x, f.y, f.z), _q, _s.set(size, size, size));
    im.setMatrixAt(i, _m);
    im.setColorAt(i, _c.set(f.c));
  });
  im.count = flags.length;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = true;
  root.add(im);
  return { root, flags: im, n: flags.length };
}

// ───────────── 금화 더미(연회 상 끝) ─────────────
// 금화 cap개를 낮은 원뿔 더미로 쌓아 둔다(인스턴스 하나). setCount(n)로 보이는 수만 바꾼다
export function makeCoinHeap(cap = 48) {
  const geo = new THREE.CylinderGeometry(0.075, 0.075, 0.025, 12);
  const im = new THREE.InstancedMesh(geo, mats().coin, cap);
  let k = 0;
  for (let layer = 0; k < cap; layer++) {
    const ring = Math.max(1, 9 - layer * 2);
    const r = Math.max(0, 0.22 - layer * 0.05);
    for (let j = 0; j < ring && k < cap; j++, k++) {
      const a = (j / ring) * Math.PI * 2 + layer * 0.7;
      _q.setFromEuler(new THREE.Euler(Math.sin(k * 2.3) * 0.25, 0, Math.cos(k * 1.7) * 0.25));
      _m.compose(_t.set(Math.cos(a) * r, 0.0125 + layer * 0.022, Math.sin(a) * r), _q, _s.set(1, 1, 1));
      im.setMatrixAt(k, _m);
    }
  }
  im.count = 0;
  im.castShadow = true;
  return { mesh: im, cap, setCount: (n) => (im.count = Math.max(0, Math.min(cap, Math.floor(n)))) };
}

// ───────────── 몰이배(참치 몰이배) ─────────────
// 정어리 배에 붉은·금빛 깃발 둘을 더 단 작은 배. +x 이물, root = 수면 가운데
export function makeHerderBoat() {
  const boat = makeSardineBoat();
  // 색만 다른 부품을 재질별로 합쳐 그리기 수를 줄인다(합치기는 따로 도는 난수 안에서)
  aside(() => mergePBR(boat));
  const root = new THREE.Group();
  root.add(boat);
  const line = makeFlagLine([[[-1.0, 0], [0.45, 0]]], { y: 1.6, sag: 0.25, size: 0.18, local: true });
  root.add(line.root);
  return root;
}

// ───────────── 패드 그림(registerIcon: 흰 그림, −50~50) ─────────────
function crownGlyph(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.beginPath();
  g.moveTo(-34, 18);
  g.lineTo(-38, -16);
  g.lineTo(-18, 0);
  g.lineTo(0, -26);
  g.lineTo(18, 0);
  g.lineTo(38, -16);
  g.lineTo(34, 18);
  g.closePath();
  g.fill();
  g.restore();
}
function plateGlyph(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.beginPath();
  g.ellipse(0, 10, 40, 12, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(-4, 0, 24, 12, 0, Math.PI, 0);
  g.fill();
  g.restore();
}
function tunaGlyph(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.beginPath();
  g.ellipse(0, 0, 34, 14, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(30, 0);
  g.lineTo(48, -14);
  g.lineTo(48, 14);
  g.closePath();
  g.fill();
  g.restore();
}
function numberDots(g, n, y) {
  for (let i = 0; i < n; i++) {
    g.beginPath();
    g.arc(-24 + i * 16, y, 6, 0, Math.PI * 2);
    g.fill();
  }
}
export const FEST_ICONS = {
  festgate: (g) => {
    crownGlyph(g, 0, -14, 0.8);
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(-40, 40);
    g.lineTo(-40, 8);
    g.moveTo(40, 40);
    g.lineTo(40, 8);
    g.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.fillRect(Math.cos(a) * 44 - 3, -30 + Math.sin(a) * 16 - 3, 6, 6);
    }
  },
  roaststage: (g) => {
    tunaGlyph(g, -4, -6, 0.9);
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(-46, -6);
    g.lineTo(46, -6);
    g.stroke();
    for (const x of [-20, 0, 20]) {
      g.beginPath();
      g.moveTo(x - 8, 40);
      g.quadraticCurveTo(x, 14, x + 8, 40);
      g.fill();
    }
  },
  tasting: (g) => {
    crownGlyph(g, 0, -22, 0.7);
    plateGlyph(g, 0, 22, 0.8);
    numberDots(g, 3, 46);
  },
  roastmaster: (g) => {
    g.beginPath();
    g.arc(-14, -20, 12, 0, Math.PI * 2);
    g.fill();
    g.fillRect(-26, -40, 24, 10);
    g.fillRect(-26, -6, 24, 36);
    tunaGlyph(g, 18, 18, 0.55);
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, 4);
    g.lineTo(30, -18);
    g.stroke();
  },
  banquet: (g) => {
    crownGlyph(g, 0, -28, 0.6);
    g.fillRect(-46, 6, 92, 10);
    for (const x of [-32, -11, 11, 32]) plateGlyph(g, x, -4, 0.28);
    for (let i = 0; i < 6; i++) g.fillRect(-40 + i * 16, 22, 8, 18);
  },
  coursem: (g) => {
    plateGlyph(g, 0, 8, 0.9);
    numberDots(g, 3, -30);
  },
};

// 말풍선 그림(ui.js ICON 칸): 통구이 접시, 코스(번호 셋)
export const FEST_SVG = {
  roast:
    '<svg viewBox="0 0 28 20" width="27" height="19" aria-hidden="true"><ellipse cx="14" cy="14" rx="12.5" ry="5" fill="#fbf8f2" stroke="#2f5d8a" stroke-width="1.2"/><rect x="6" y="6.5" width="13" height="7" rx="3" fill="#b4622a" stroke="#5a2c14" stroke-width="1"/><path d="M8 8l3 4M11.5 7.5l3 4M15 7.5l3 4" stroke="#5a2c14" stroke-width="1"/><path d="M21 11.5a3 3 0 0 1 4 0z" fill="#f2d23a"/></svg>',
  course:
    '<svg viewBox="0 0 26 16" width="25" height="15" aria-hidden="true"><circle cx="4.5" cy="8" r="4" fill="#58b38a"/><circle cx="12.5" cy="8" r="4" fill="#a84a4a"/><circle cx="20.5" cy="8" r="4" fill="#e0962f"/><g fill="#fff" font-size="5.5" font-weight="bold" text-anchor="middle" font-family="sans-serif"><text x="4.5" y="10">1</text><text x="12.5" y="10">2</text><text x="20.5" y="10">3</text></g></svg>',
};
// 코스 번호 동그라미 하나(말풍선 안 '①'): k 0~2
export function courseDot(k, text = String(k + 1)) {
  return `<i class="fest-dot" style="--c:${COURSE_COLORS[k]}">${text}</i>`;
}
