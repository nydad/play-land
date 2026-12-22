// 바다에 뜨는 것들(거인 빼고): 참치호 · 부두와 눈더미 · 고르는 문 · 상자 부표 · 유빙 · 해파리 · 소용돌이 · 얼음 아치 · 바다 소품.
// 물건마다 한 덩어리(정점 색)로 합쳐 그리기 한 번이고, 여럿은 인스턴스다. 물에 닿는 둘레 거품과 그늘은 render/seafx.js의 WaterMarks가 맡는다:
// 항해가 만든 marks를 건네면 모두 한 번에 그리고, 건네지 않으면 스스로 하나를 짓는다.
// make*는 모두 quiet()/aside()(fx.js) 안에서 부른다(uuid 난수). 앞은 +z, 배의 왼쪽이 +x, 물 높이가 y 0이다.
import * as THREE from 'three';
import { CAMERA, DECK_Y } from '../config.js';
import { FONT, makeCanvas } from '../textures.js';
import { sendPrefix } from '../fx.js';
import { seaHeight } from '../render/sea.js';
import { WaterMarks, MARK, seaColors } from '../render/seafx.js';
import { MOOD_PARS } from '../render/shade.js';
import { addMedal } from './seaicons.js';
import { Kit, showTags, jointMaterial, instMaterial, chunkMaterial, toyTime, FLAG, SAIL, EYE, chamfer, tube, ball, cyl, turn, slab, cloth, mix, smooth, clamp01, backOut, lcg } from './toy.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const TAU = Math.PI * 2;

const free = (...list) => {
  for (const m of list) {
    m.removeFromParent();
    m.geometry.dispose();
    m.dispose?.();
  }
};

// ═════════════ 참치호 ═════════════
// 참치를 닮은 통통한 배. 뱃머리는 둥근 참치 머리(큰 눈·웃는 입·볼), 고물의 초승달 꼬리가 방향타, 옆 지느러미는 물을 젓는다.
const HULL = { z0: -1.12, z1: 1.38, deck: 0.22 };
const HEAD = 0.72; // 이 뒤가 갑판, 앞이 머리
// 자리(0 고물 → 1 코끝)마다 반너비, 가장 불룩한 높이(뒤는 뱃전), 용골 높이, 머리 지붕 높이
const BEAM = [[0, 0.43], [0.12, 0.55], [0.3, 0.65], [0.5, 0.67], [0.68, 0.63], [0.8, 0.55], [0.9, 0.42], [0.96, 0.27], [0.988, 0.14], [1, 0]];
const SHEER = [[0, 0.58], [0.2, 0.48], [0.42, 0.45], [0.62, 0.48], [0.8, 0.54], [0.92, 0.52], [1, 0.46]];
const KEEL = [[0, -0.12], [0.2, -0.2], [0.7, -0.2], [0.88, -0.1], [1, 0.1]];
const CROWN = [[0.7, 0.24], [0.8, 0.27], [0.9, 0.23], [0.96, 0.15], [0.988, 0.08], [1, 0]];
function table(t, u) {
  for (let i = 1; i < t.length; i++) {
    if (u > t[i][0]) continue;
    const [a, y0] = t[i - 1];
    const [b, y1] = t[i];
    const k = clamp01((u - a) / (b - a));
    // 이웃 기울기로 부드럽게 잇는다(에르미트)
    const [am, ym] = t[Math.max(0, i - 2)];
    const [bp, yp] = t[Math.min(t.length - 1, i + 1)];
    const m0 = ((y1 - ym) / (b - am)) * (b - a);
    const m1 = ((yp - y0) / (bp - a)) * (b - a);
    const k2 = k * k;
    const k3 = k2 * k;
    return y0 * (2 * k3 - 3 * k2 + 1) + m0 * (k3 - 2 * k2 + k) + y1 * (-2 * k3 + 3 * k2) + m1 * (k3 - k2);
  }
  return t[t.length - 1][1];
}
// 겉면의 한 점: u 고물→코끝, y 높이. 아래로 갈수록 좁고, 턱 밑은 뒤로 물러난다
function hullPoint(u, y, side, grow = 0) {
  const K = table(KEEL, u);
  const S = table(SHEER, u);
  const t = clamp01((y - K) / (S - K));
  const b = Math.max(0, table(BEAM, u)) * Math.pow(1 - Math.pow(1 - t, 2.3), 0.62) * (0.92 + 0.08 * t);
  const z = HULL.z0 + (HULL.z1 - HULL.z0) * u - smooth(0.6, 1, u) * Math.pow(1 - t, 1.7) * 0.42;
  return [side * (b + (b > 0.001 ? grow : 0)), y, z + grow * smooth(0.9, 1, u)];
}
// 빨간 등과 크림 배를 가르는 금. 머리에서는 가장 불룩한 줄까지 올라가 아래턱이 통째로 크림색이다
const bandY = (u) => 0.21 + (table(SHEER, u) - 0.21) * smooth(0.6, HEAD + 0.02, u);
// 머리 지붕의 한 점: a 0 왼쪽 턱(+x) → π 오른쪽 턱
const domePoint = (u, a, grow = 0) => [Math.cos(a) * (Math.max(0, table(BEAM, u)) + grow), table(SHEER, u) + (Math.max(0, table(CROWN, u)) + grow) * Math.sin(a), hullPoint(u, 9, 1)[2] + grow * smooth(0.9, 1, u)];
// 웃는 입: 내려다보는 화면에서 보이게 턱 위쪽에 있다. 볼에서 높고 코앞에서 낮다
const mouthA = (u) => 0.42 + 0.26 * smooth(0.95, 0.8, u) + 0.16 * smooth(0.84, 0.76, u);

// 높이 줄 사이를 잇는 띠. rows(u) → [높이, …]
function hullStrip(us, rows, side, grow = 0) {
  const pos = [];
  const nrm = [];
  const idx = [];
  const n = rows(0).length;
  const P = (u, y) => new THREE.Vector3(...hullPoint(clamp01(u), y, 1, grow));
  for (const u of us) {
    for (const y of rows(u)) {
      const p = P(u, y);
      // 겉면 식의 차분으로 법선을 낸다: 색이 갈리는 금에서도 결이 이어진다
      const nn = P(u, y + 0.012).sub(P(u, y - 0.012)).cross(P(u + 0.012, y).sub(P(u - 0.012, y))).normalize();
      nn.x = Math.abs(nn.x);
      if (u > 0.985) nn.set(u === 1 ? 0 : 0.4, nn.y * 0.5, 1).normalize();
      pos.push(p.x * side, p.y, p.z);
      nrm.push(nn.x * side, nn.y, nn.z);
    }
  }
  for (let i = 0; i < us.length - 1; i++) {
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j;
      const b = a + n;
      if (side > 0) idx.push(a, a + 1, b, b, a + 1, b + 1);
      else idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setIndex(idx);
  return g;
}
// 격자 판: at(i, j) → [x, y, z]. 앞면은 i × j 방향
function sheet(nu, nv, at) {
  const pos = [];
  const idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) pos.push(...at(i, j));
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j;
      const b = a + nv + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const RED = '#ee4f3a';
const RED_DEEP = '#a8322b';
const CREAM = '#fff3da';
const WOOD = '#e0a469';
const WOOD_LIGHT = '#f2c892';
const WOOD_DARK = '#8d5534';
const GOLD = '#ffc53a';
const YELLOW = '#ffd23f';
const STEEL_DARK = '#7d92a8';
const TEAL = '#27adb5';
const NAVY = '#1f2f4f';
const ROPE = '#f3dda6';
const ROPE_DARK = '#c08f4c';
const GLOW = '#ffc866';

// 관절 번호(toy.js)
const J = { wheel: 1, reel: 2, tail: 3, finR: 4, finL: 5 };
const LAUNCH = { y: 0.93, z: 0.8 };

function hullParts(k) {
  const US = [0, 0.09, 0.2, 0.34, 0.5, 0.64, HEAD, 0.8, 0.87, 0.925, 0.965, 0.988, 1];
  for (const side of [-1, 1]) {
    k.add(hullStrip(US, (u) => [table(KEEL, u) + 0.004, 0.06], side), RED_DEEP, { rough: 0.5 });
    k.add(hullStrip(US, (u) => [0.06, (0.06 + bandY(u)) / 2, bandY(u)], side), CREAM, { rough: 0.45 });
    k.add(hullStrip(US, (u) => [bandY(u), table(SHEER, u)], side), RED, { rough: 0.45 });
  }
  // 고물 판
  const y0 = table(KEEL, 0);
  const y1 = table(SHEER, 0);
  k.add(sheet(6, 1, (i, j) => {
    const y = y0 + (y1 - y0) * (i / 6);
    return [hullPoint(0, y, j ? 1 : -1)[0], y, HULL.z0];
  }), (p) => (p.y > 0.2 ? RED : p.y > 0.05 ? CREAM : RED_DEEP), { rough: 0.45 });
  // 머리 지붕: 옆면이 그대로 둥글게 넘어간다(뱃전 턱이 없어야 얼굴로 읽힌다). 입 아래 턱은 크림, 위는 빨강
  const HU = [HEAD, 0.76, 0.82, 0.88, 0.93, 0.965, 0.988, 1];
  const NH = HU.length - 1;
  k.add(sheet(NH, 8, (i, j) => domePoint(HU[i], Math.PI - mouthA(HU[i]) - (Math.PI - 2 * mouthA(HU[i])) * (j / 8))), RED, { rough: 0.45 });
  k.add(sheet(NH, 2, (i, j) => domePoint(HU[i], mouthA(HU[i]) * (1 - j / 2))), CREAM, { rough: 0.45 });
  k.add(sheet(NH, 2, (i, j) => domePoint(HU[i], Math.PI - mouthA(HU[i]) * (j / 2))), CREAM, { rough: 0.45 });
  // 머리 뒤판(갑판에서 보이는 칸막이)과 그 위 테
  const bx = table(BEAM, HEAD);
  const sy = table(SHEER, HEAD);
  const cr = table(CROWN, HEAD);
  const hz = hullPoint(HEAD, 9, 1)[2];
  k.add(sheet(8, 1, (i, j) => {
    const a = Math.PI * (i / 8);
    return [Math.cos(a) * (bx - 0.04), j ? sy + cr * Math.sin(a) : HULL.deck, hz + 0.004];
  }), WOOD_DARK);
  const arch = [];
  for (let i = 0; i <= 6; i++) arch.push([Math.cos((Math.PI * i) / 6) * bx, sy + cr * Math.sin((Math.PI * i) / 6), hz]);
  k.add(tube(arch, 0.05, 12, 5), CREAM, { rough: 0.5 });
  // 뱃전: 통통한 크림색 관이 머리 뒤에서 고물을 돌아 반대쪽까지
  const rim = [HEAD, 0.55, 0.38, 0.2, 0.07].map((u) => hullPoint(u, table(SHEER, u), 1));
  k.add(tube([...rim, [0.22, y1 + 0.02, HULL.z0 - 0.03], [-0.22, y1 + 0.02, HULL.z0 - 0.03], ...rim.map(([x, y, z]) => [-x, y, z]).reverse()], 0.074, 22, 6), CREAM, { rough: 0.5 });
}

function deckParts(k) {
  // 안쪽 벽
  const IN = [0.02, 0.16, 0.34, 0.54, HEAD];
  for (const side of [-1, 1]) {
    const g = hullStrip(IN, (u) => [HULL.deck - 0.04, table(SHEER, u)], side, -0.05);
    const n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), 0.3, -n.getZ(i));
    const a = g.index.array;
    for (let i = 0; i < a.length; i += 3) [a[i + 1], a[i + 2]] = [a[i + 2], a[i + 1]];
    k.add(g, WOOD);
  }
  // 갑판 널: 배 꼴대로 끝을 자른다
  const PL = 7;
  const w = 1.18 / PL;
  const zb = hullPoint(HEAD, 9, 1)[2];
  for (let i = 0; i < PL; i++) {
    const x = (i - (PL - 1) / 2) * w;
    let ua = 0;
    while (ua < 0.5 && table(BEAM, ua) * 0.9 < Math.abs(x) + w * 0.4) ua += 0.02;
    const za = HULL.z0 + 0.05 + ua * (HULL.z1 - HULL.z0);
    k.add(new THREE.PlaneGeometry(w - 0.016, zb - za).rotateX(-Math.PI / 2), i % 2 ? WOOD : WOOD_LIGHT, { at: [x, HULL.deck, (za + zb) / 2] });
  }
  // 널 틈으로 보이는 어두운 바닥
  k.add(sheet(6, 1, (i, j) => {
    const u = (HEAD * i) / 6;
    return [(j ? 1 : -1) * table(BEAM, u) * 0.86, HULL.deck - 0.012, HULL.z0 + 0.03 + u * (HULL.z1 - HULL.z0)];
  }), WOOD_DARK);
}

function faceParts(k) {
  for (const s of [-1, 1]) {
    // 눈: 이마 옆으로 불룩 솟아 위에서 봐도 앞에서 봐도 보인다. 눈길은 앞과 위
    const c = [s * 0.35, 0.74, 0.98];
    const d = new THREE.Vector3(s * 0.3, 0.6, 0.74).normalize();
    k.with({ id: EYE }, () => {
      k.add(ball(0.2, 12, 7), '#ffffff', { at: c, rough: 0.25, glow: 0.14 });
      k.add(ball(0.13, 10, 6), NAVY, { at: [c[0] + d.x * 0.1, c[1] + d.y * 0.1, c[2] + d.z * 0.1], rough: 0.2 });
      k.add(ball(0.05, 6, 4), '#ffffff', { at: [c[0] + d.x * 0.19 - 0.035, c[1] + d.y * 0.19 + 0.055, c[2] + d.z * 0.19], glow: 0.7 });
    });
    // 눈꺼풀: 뒤를 덮는 빨간 반구. 고물 쪽에서 봐도 흰 공이 아니라 앞을 보는 눈이다
    k.add(new THREE.SphereGeometry(0.222, 12, 3, 0, TAU, 0, 1.32), RED, { at: c, rot: [-1.86, 0, s * 0.1], rough: 0.45 });
    // 볼
    const u = 0.79;
    k.add(ball(0.1, 7, 4), '#ffa79b', { at: domePoint(u, s > 0 ? 0.36 : Math.PI - 0.36, -0.055), scale: [0.85, 0.75, 1] });
    // 옆 지느러미
    k.add(sideFin(s), (p) => mix(YELLOW, '#ff9a3c', smooth(0.8, 1.15, Math.abs(p.x))), { at: [s * 0.6, 0.3, 0.12], id: s > 0 ? J.finL : J.finR, rough: 0.5 });
  }
  // 입: 볼에서 코앞을 돌아 반대쪽 볼까지
  const pts = [0.77, 0.81, 0.86, 0.91, 0.95, 0.98].map((u) => domePoint(u, mouthA(u), 0.004));
  const nose = [0, table(SHEER, 1) + 0.01, HULL.z1 + 0.012];
  k.add(tube([...pts, nose, ...pts.map(([x, y, z]) => [-x, y, z]).reverse()], 0.03, 18, 4), '#5c1a1e');
}
// 물을 젓는 지느러미(s = 1은 +x, 배의 왼쪽). 오른쪽은 면을 다시 엮어 거울상으로 만든다
function sideFin(s) {
  const pts = [[0, 0.12], [0.34, 0.14, 0.58, -0.24], [0.28, -0.17, 0, -0.15]].map((p) => p.map((v, i) => (i % 2 ? v : v * s)));
  return slab(s > 0 ? pts : [pts[0], [pts[0][0], -0.15], [pts[2][0], pts[2][1], pts[1][2], pts[1][3]], [pts[1][0], pts[1][1], 0, 0.12]], 0.05, 0.02, 3).rotateX(-Math.PI / 2);
}

// 방향타 = 초승달 꼬리. 내려다보는 화면에서 꼬리로 읽히게 눕혀 달고 끝을 들었다(좌우로 저으면 그대로 물고기다).
// 단계마다 커지고 끝이 금빛이 된다
function tailParts(k) {
  [1, 1.28, 1.55].forEach((s, lv) => k.with({ tag: `tail${lv}`, id: J.tail, rough: 0.45 }, () => {
    const y = 0.34;
    const z = HULL.z0 - 0.02;
    const g = slab([[-0.075, 0], [-0.09, 0.14, -0.44, 0.4], [-0.34, 0.5], [-0.16, 0.3, 0, 0.3], [0.16, 0.3, 0.34, 0.5], [0.44, 0.4], [0.09, 0.14, 0.075, 0]], 0.07, 0.022, 3);
    g.scale(s, s, 1).rotateX(-Math.PI / 2 - 0.5);
    k.add(g, (p) => (Math.abs(p.x) > 0.27 * s ? (lv ? GOLD : CREAM) : RED), { at: [0, y, z - 0.06] });
    k.add(chamfer(0.17, 0.2, 0.14, 0.03), lv ? GOLD : CREAM, { at: [0, y, z - 0.05], rough: 0.4 });
  }));
}

// 밧줄 얼레: 사려 감은 밧줄이 고리 고리 보인다. 단계마다 굵어진다
const REEL = { y: 0.5, z: -0.93 };
function reelParts(k) {
  [[0.15, 0.5], [0.205, 0.56], [0.26, 0.62]].forEach(([r, w], lv) => k.with({ tag: `reel${lv}` }, () => {
    const y = REEL.y + lv * 0.05;
    const prof = [[0.05, -w / 2 + 0.05]];
    const turns = 4 + lv;
    for (let i = 0; i < turns; i++) {
      const a = -w / 2 + 0.06 + (i / turns) * (w - 0.12);
      const s = (w - 0.12) / turns;
      prof.push([r * 0.86, a], [r, a + s * 0.5]);
    }
    prof.push([r * 0.86, w / 2 - 0.06], [0.05, w / 2 - 0.05]);
    // 밧줄 결: 빗금
    k.add(turn(prof, 9), (p) => (Math.sin(Math.atan2(p.z, p.y) * 5 + p.x * 40) > 0 ? ROPE : ROPE_DARK), { rot: [0, 0, Math.PI / 2], at: [0, y, REEL.z], id: J.reel, rough: 0.9 });
    for (const s of [-1, 1]) {
      k.add(cyl(r + 0.055, r + 0.055, 0.045, 12), lv ? GOLD : RED, { rot: [0, 0, Math.PI / 2], at: [(s * w) / 2, y, REEL.z], id: J.reel, rough: 0.4 });
      k.add(new THREE.BoxGeometry(0.05, 0.1, r * 1.7), CREAM, { at: [s * (w / 2 + 0.026), y, REEL.z], id: J.reel });
      k.add(new THREE.BoxGeometry(0.07, y - HULL.deck + 0.04, 0.12), WOOD_DARK, { at: [s * (w / 2 + 0.07), (y + HULL.deck) / 2, REEL.z] });
    }
  }));
}

const WHEEL = { y: 0.86, z: -0.03 };
function wheelParts(k) {
  k.add(turn([[0.12, 0], [0.12, 0.05], [0.06, 0.1], [0.06, 0.58]], 7), WOOD_DARK, { at: [0, HULL.deck, WHEEL.z + 0.06] });
  const tilt = 0.42;
  const m = new THREE.Matrix4().makeRotationX(tilt).setPosition(0, WHEEL.y, WHEEL.z);
  k.with({ id: J.wheel, after: m }, () => {
    k.add(new THREE.TorusGeometry(0.21, 0.036, 5, 14), WOOD_DARK, { rough: 0.45 });
    for (let i = 0; i < 4; i++) k.add(cyl(0.02, 0.02, 0.6, 5), GOLD, { rot: [0, 0, (i * Math.PI) / 4], rough: 0.4 });
    k.add(ball(0.065, 6, 4), GOLD, { rough: 0.3 });
  });
  return new THREE.Vector3(0, -Math.sin(tilt), Math.cos(tilt));
}

const MAST = { z: -0.68, x: -0.4 };
const LAMP = [0.68, 1.36, -0.62];
function mastParts(k) {
  // 깃대(오른쪽 고물)와 세모 깃발. 돛을 달면 더 높은 돛대가 된다
  const mast = (h) => {
    k.add(cyl(0.032, 0.045, h, 7), WOOD, { at: [MAST.x, HULL.deck + h / 2, MAST.z] });
    k.add(ball(0.06, 8, 6), GOLD, { at: [MAST.x, HULL.deck + h + 0.03, MAST.z], rough: 0.3 });
    const y = HULL.deck + h - 0.17;
    // 줄무늬는 줄마다 따로 짓는다(정점 색이 번지지 않게)
    for (let i = 0; i < 4; i++) {
      const f = cloth((u, v) => [0, (v - 0.5) * 0.34 * (1 - ((i + u) / 4) * 0.88), (-(i + u) / 4) * 0.7], 2, 1);
      k.add(f, i % 2 ? CREAM : RED, { at: [MAST.x, y, MAST.z - 0.04], id: FLAG, mod: (p) => (MAST.z - 0.04 - p.z) / 0.7, rough: 0.8 });
    }
  };
  k.with({ tag: 'pole' }, () => mast(1.72));
  k.with({ tag: 'sail' }, () => {
    mast(2.3);
    // 줄무늬 돛: 활대를 오른쪽 바깥으로 돌려 두어 왕을 가리지 않고, 멀어지는 배의 뒤에서도 돛 넓이가 보인다
    const swing = new THREE.Matrix4().makeRotationY(0.95).setPosition(MAST.x, 0, MAST.z).multiply(new THREE.Matrix4().makeTranslation(-MAST.x, 0, -MAST.z));
    const far = (p) => clamp01(Math.hypot(p.x - MAST.x, p.z - MAST.z) / 0.95);
    const z0 = MAST.z - 0.03;
    const at = (u, v) => [MAST.x - 0.05 - 0.16 * u - 0.10 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI * 0.9), 1.02 + v * (0.98 - 0.26 * u) + 0.02 * u, z0 - u * (0.98 - 0.3 * v)];
    for (let i = 0; i < 6; i++) k.add(cloth((u, v) => at(u, (i + v) / 6), 4, 1), i % 2 ? CREAM : RED, { id: SAIL, mod: far, rough: 0.85, after: swing });
    k.add(cyl(0.028, 0.028, 1.12, 6), WOOD_DARK, { at: [MAST.x - 0.12, 0.99, z0 - 0.5], rot: [Math.PI / 2 - 0.02, 0, -0.17], after: swing });
    k.add(cyl(0.024, 0.024, 0.8, 6), WOOD_DARK, { at: [MAST.x - 0.1, 1.9, z0 - 0.34], rot: [Math.PI / 2 - 0.36, 0, -0.17], after: swing });
  });
  // 등불: 왼쪽 고물에서 휘어 나온 대 끝에 매달린다
  const [lx, ly, lz] = LAMP;
  k.add(tube([[0.5, 0.3, lz], [0.52, 1.1, lz], [0.56, 1.66, lz], [lx, 1.72, lz], [lx, ly + 0.2, lz]], 0.03, 10, 4), NAVY);
  k.add(turn([[0.02, 0.2], [0.1, 0.16], [0.13, 0.12], [0.12, 0.11]].map(([r, y]) => [r, y]).reverse(), 8), NAVY, { at: [lx, ly, lz] });
  k.add(ball(0.13, 9, 6), GLOW, { at: [lx, ly, lz], scale: [1, 1.12, 1], glow: 1.9 });
  k.add(cyl(0.1, 0.085, 0.05, 8), NAVY, { at: [lx, ly - 0.14, lz] });
}

// 얼음 뱃머리: 턱에 두른 쇠 쟁기. 입과 눈은 가리지 않고 위에서 보면 코앞에 은빛 세모가 나온다
function prowParts(k) {
  const y = 0.36;
  const at = (u, h, g) => hullPoint(u, h, 1, g);
  const [ax, , az] = at(0.76, y, 0.03);
  const [bx, , bz] = at(0.78, 0.02, 0.03);
  const tip = [0, 0.27, HULL.z1 + 0.36];
  const low = [0, -0.12, HULL.z1 - 0.12];
  const top = [0, 0.4, HULL.z1 + 0.02];
  const tri = [];
  for (const s of [-1, 1]) {
    const A = [s * ax, y + 0.06, az];
    const B = [s * bx, 0.0, bz];
    const M = [s * 0.4, y + 0.05, HULL.z1 - 0.14];
    const face = (...f) => (s > 0 ? tri.push(...f.flat()) : tri.push(...f[0], ...f[2], ...f[1]));
    face(A, B, M);
    face(M, B, tip);
    face(B, low, tip);
    face(M, tip, top);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3));
  g.computeVertexNormals();
  k.with({ tag: 'prow', rough: 0.3 }, () => {
    k.add(g, (p, n) => (n.y > 0.5 ? '#ffffff' : n.y > -0.1 ? '#c3d6e6' : '#8fa8bf'));
    // 날 등
    k.add(tube([top, [0, 0.36, HULL.z1 + 0.2], tip, [0, 0.05, HULL.z1 + 0.14], low], 0.035, 8, 4), '#ffffff');
  });
}

// 작살 발사대: 돌아가는 받침, 통통한 청록 포신, 큰 촉. 작살(종류 1)은 쏘면 숨는다
function launcherGeometry() {
  const k = new Kit();
  k.add(cyl(0.05, 0.16, 0.22, 8), STEEL_DARK, { at: [0, -0.03, 0], rough: 0.35 });
  for (const s of [-1, 1]) k.add(chamfer(0.04, 0.2, 0.13, 0.012), GOLD, { at: [s * 0.1, 0.07, 0], rough: 0.35 });
  k.add(turn([[0.045, -0.28], [0.1, -0.24], [0.105, -0.1], [0.085, 0.06], [0.082, 0.22], [0.105, 0.24], [0.105, 0.3], [0.05, 0.3]], 8), (p) => (p.z > 0.21 ? GOLD : p.z < -0.2 ? CREAM : TEAL), { rot: [Math.PI / 2, 0, 0], at: [0, 0.13, 0], rough: 0.35 });
  k.with({ id: 1 }, () => {
    k.add(cyl(0.028, 0.028, 0.34, 5, true), WOOD_DARK, { rot: [Math.PI / 2, 0, 0], at: [0, 0.13, 0.36] });
    k.add(slab([[0, 0.26], [0.13, 0], [0.045, 0.03], [-0.045, 0.03], [-0.13, 0]], 0.05, 0.018, 1), '#f4fbff', { rot: [Math.PI / 2, 0, 0], at: [0, 0.13, 0.48], rough: 0.25, glow: 0.1 });
  });
  return k.build();
}

// 장난감 참치: 갑판에 쌓이는 것
function toyTuna() {
  const k = new Kit();
  k.add(ball(0.5, 6, 5), (p, n) => (n.y < -0.2 ? '#f4f8fd' : n.y < 0.2 ? '#a9c4e6' : '#355c9f'), { scale: [0.27, 0.32, 0.8], rough: 0.3 });
  k.add(slab([[0, 0.03], [0.15, 0.2], [0.09, 0], [0.15, -0.2], [0, -0.03]], 0.035, 0, 1).rotateY(Math.PI / 2), '#29406f', { at: [0, 0, -0.37] });
  k.add(slab([[0.05, 0], [0.12, 0.12], [-0.08, 0.0]], 0.02, 0, 1).rotateY(Math.PI / 2), YELLOW, { at: [0, 0.13, -0.05] });
  for (const s of [-1, 1]) k.add(new THREE.TetrahedronGeometry(0.06), '#10182c', { at: [s * 0.095, 0.045, 0.26] });
  return k.build();
}
// 갑판에 쌓이는 자리. 여섯 번에 걸쳐 는다(셋씩)
const PILE_STEP = 3;
const PILE = [];
{
  const r = lcg(31);
  const rows = [[0.24, 5], [0.38, 4], [0.52, 4], [0.65, 3], [0.77, 2]];
  for (const [y, n] of rows) {
    for (let i = 0; i < n; i++) {
      const across = PILE.length % 2 ? 1 : -1;
      const z = 0.44 + (r() - 0.5) * 0.14 + ((i % 2) - 0.5) * 0.2;
      const x = n > 1 ? ((i / (n - 1)) * 2 - 1) * (0.36 - (y - 0.24) * 0.36) : 0;
      PILE.push({ x, y: y + 0.06, z, ry: Math.PI / 2 * across + (r() - 0.5) * 1.1, rx: (r() - 0.5) * 0.35, rz: (r() - 0.5) * 0.7 + Math.PI / 2 * (r() < 0.6 ? 0.8 : 0), s: 0.62 + r() * 0.1 });
    }
  }
}

// marks: 물가 자국(render/seafx.js WaterMarks). 건네면 배 둘레의 거품과 그늘이 배를 따라다닌다
export function makeBoat({ marks = null } = {}) {
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  const kit = new Kit();
  hullParts(kit);
  deckParts(kit);
  faceParts(kit);
  tailParts(kit);
  reelParts(kit);
  const wheelAxis = wheelParts(kit);
  mastParts(kit);
  prowParts(kit);
  const geo = kit.build();
  const M = jointMaterial();
  const U = M.uniforms;
  U.uEye.value.set(0.72, 0, 0);
  const joint = (j, x, y, z, ax, ay, az) => {
    U.uPiv.value[j].set(x, y, z, 0);
    U.uAxis.value[j].set(ax, ay, az);
  };
  joint(J.wheel, 0, WHEEL.y, WHEEL.z, wheelAxis.x, wheelAxis.y, wheelAxis.z);
  joint(J.reel, 0, REEL.y, REEL.z, 1, 0, 0);
  joint(J.tail, 0, 0.36, HULL.z0 - 0.04, 0, 1, 0);
  joint(J.finR, -0.6, 0.3, 0.12, 0, 0, 1);
  joint(J.finL, 0.6, 0.3, 0.12, 0, 0, 1);
  const hull = new THREE.Mesh(geo, M.mat);
  hull.customDepthMaterial = M.depth;
  hull.castShadow = hull.receiveShadow = true;
  root.add(hull);

  // 발사대: 보이지 않는 두 관절을 움직이면 인스턴스 하나로 그린다
  const lg = launcherGeometry();
  const lfx = new THREE.InstancedBufferAttribute(new Float32Array([1, 0, 0, 0, 1, 0, 0, 0]), 4).setUsage(THREE.DynamicDrawUsage);
  lg.setAttribute('iFx', lfx);
  lg.setAttribute('iTint', new THREE.InstancedBufferAttribute(new Float32Array(6).fill(1), 3));
  const guns = new THREE.InstancedMesh(lg, instMaterial(), 2);
  guns.frustumCulled = false;
  guns.count = 1;
  root.add(guns);
  const launchers = [0, 1].map(() => {
    const o = new THREE.Object3D();
    o.position.set(0, LAUNCH.y, LAUNCH.z);
    o.userData = { kick: 0, load: 1 };
    root.add(o);
    return o;
  });

  const fish = new THREE.InstancedMesh(toyTuna(), instMaterial(), PILE.length);
  fish.geometry.setAttribute('iFx', new THREE.InstancedBufferAttribute(new Float32Array(PILE.length * 4), 4));
  fish.geometry.setAttribute('iTint', new THREE.InstancedBufferAttribute(new Float32Array(PILE.length * 3).fill(1), 3));
  fish.frustumCulled = false;
  fish.count = 0;
  fish.visible = false;
  root.add(fish);
  const grown = new Float32Array(PILE.length);

  const S = { steer: 0, speed: 0, wind: 0.3, reel: 0 };
  const up = { twin: false, reel: 0, rudder: 0, prow: false, sail: false };
  let want = 0;
  let air = 0;
  let blink = 2.4;
  let wheel = 0;
  // 자리만 알려 주는 빈 물체. 키·얼레가 도는 것은 set({ steer, reel })이 맡는다
  const spot = (x, y, z) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    root.add(o);
    return o;
  };
  const lamp = spot(...LAMP);
  const parts = { hull, guns, fish, launcher: launchers[0], launcher2: launchers[1], lantern: lamp, wheel: spot(0, WHEEL.y, WHEEL.z), reel: spot(0, REEL.y, REEL.z) };
  const foam = marks ? marks.slot(MARK.foam, { rx: 0.6, rz: 1.24 }) : null;

  const boat = {
    root,
    parts,
    launcher: launchers[0],
    launcher2: launchers[1],
    // 등불 자리: 월드로 옮겨 mood.addLamp에 쓴다
    lamp,
    // 배 좌표(root 기준). 왕이 서는 곳, 뱃머리 끝, 밧줄이 풀려 나가는 고물
    deck: new THREE.Vector3(0, HULL.deck, -0.4),
    bow: new THREE.Vector3(0, 0.3, HULL.z1),
    stern: new THREE.Vector3(0, 0.42, HULL.z0 - 0.5),
    pile: new THREE.Vector3(0, 0.6, 0.44),
    // 지금 달린 것으로 세는 삼각형(참치가 가득할 때)
    tris: 0,
    // 번쩍임 0~1: 아슬아슬하게 피했을 때·안전한 동안
    flash: 0,

    // 프레임마다 바뀌는 것만 준다: steer -1~1(키·꼬리. h가 느는 쪽 = 왼쪽으로 꺾는 것이 +), speed 0~1(지느러미·깃발), reel 밧줄이 풀리는 빠르기, wind 0~1
    set(o) {
      Object.assign(S, o);
    },
    // 배를 물에 태운다: 뱃머리·고물·양옆의 물 높이로 기운다. h 앞 = (sin h, cos h), lean 안쪽으로 기움(+ 오른쪽), lift 뱃머리 들림(라디안)
    ride(x, z, h, lean = 0, lift = 0, dip = 0) {
      const s = Math.sin(h);
      const c = Math.cos(h);
      const f = seaHeight(x + s * 1.1, z + c * 1.1);
      const b = seaHeight(x - s * 1.1, z - c * 1.1);
      const r = seaHeight(x - c * 0.6, z + s * 0.6);
      const l = seaHeight(x + c * 0.6, z - s * 0.6);
      root.position.set(x, (f + b + r + l) / 4 - dip, z);
      root.rotation.set(-Math.atan2(f - b, 2.2) - lift, h, Math.atan2(l - r, 1.2) + lean);
      air = Math.max(0, -dip);
      if (foam) Object.assign(foam, { x: x + s * 0.06, z: z + c * 0.06, rot: h });
    },
    // 발사대 i를 배 기준 각으로 돌린다(0 = 앞, h와 같은 쪽이 +)
    aim(i, a) {
      launchers[i].rotation.y = a;
    },
    // 쏜다: 뒤로 튀고 작살이 사라졌다가 back초 뒤 다시 걸린다
    fire(i = 0, back = 0.3) {
      launchers[i].userData.kick = 1;
      launchers[i].userData.load = -back;
    },
    // 작살 끝의 월드 자리
    muzzle(i, out) {
      return launchers[i].localToWorld(out.set(0, 0.13, 0.6));
    },
    setUpgrade(o) {
      Object.assign(up, o);
      const lv = (v) => Math.max(0, Math.min(2, Math.round(Number(v) || 0)));
      const on = [`tail${lv(up.rudder)}`, `reel${lv(up.reel)}`, up.sail ? 'sail' : 'pole'];
      if (up.prow) on.push('prow');
      U.uPiv.value[J.reel].y = REEL.y + lv(up.reel) * 0.05;
      const n = up.twin ? 2 : 1;
      guns.count = n;
      launchers.forEach((l, i) => {
        l.position.x = n === 2 ? (i ? 0.23 : -0.23) : 0;
        l.visible = i < n;
      });
      boat.tris = showTags(geo, on) + (n * lg.index.count + PILE.length * fish.geometry.index.count) / 3;
    },
    // 0~1: 갑판의 참치 더미. 여섯 번에 걸쳐 는다
    setPile(k) {
      want = Math.min(PILE.length, Math.ceil(clamp01(k) * 6 - 1e-6) * PILE_STEP);
    },
    update(dt, t) {
      toyTime(t);
      // 물에서 떠오르면 뱃전의 거품이 걷힌다
      if (foam) foam.k = root.visible ? clamp01(1 - air * 1.3) : 0;
      const P = U.uPiv.value;
      const T = U.uToy.value;
      T.x = t;
      const e = 1 - Math.exp(-dt * 9);
      wheel += (S.steer - wheel) * e;
      P[J.wheel].w = -wheel * 2.6;
      P[J.tail].w = -wheel * 0.62 + Math.sin(t * (3 + S.speed * 7)) * (0.05 + 0.1 * S.speed);
      P[J.reel].w += S.reel * dt * 9;
      // 지느러미: 빠르면 뒤로 붙고, 꺾을 때는 안쪽이 물을 짚는다
      const flap = Math.sin(t * 3.1) * 0.12;
      P[J.finL].w = -0.18 + flap + 0.3 * S.speed - 0.35 * Math.max(0, wheel);
      P[J.finR].w = 0.18 - flap - 0.3 * S.speed - 0.35 * Math.min(0, wheel);
      T.w = Math.min(1, S.wind + S.speed * 0.7);
      T.z = boat.flash;
      blink -= dt;
      if (blink < 0) blink = 2.6 + ((t * 7.3) % 2.4);
      T.y = blink < 0.14 ? Math.max(0.1, Math.abs(blink - 0.07) / 0.07) : 1;
      for (let i = 0; i < guns.count; i++) {
        const l = launchers[i];
        const d = l.userData;
        d.kick = Math.max(0, d.kick - dt * 5);
        d.load = Math.min(1, d.load + dt * (d.load < 0 ? 1 : 7));
        // 쏘는 순간 뒤로 밀리고 납작해진다
        const kk = d.kick * d.kick;
        const a = l.rotation.y;
        _m.compose(_p.set(l.position.x - Math.sin(a) * kk * 0.14, l.position.y, l.position.z - Math.cos(a) * kk * 0.14), _q.setFromEuler(_e.set(-kk * 0.22, a, 0)), _s.set(1 + kk * 0.12, 1, 1 - kk * 0.2));
        guns.setMatrixAt(i, _m);
        lfx.setX(i, d.load > 0 ? 1 : 2);
      }
      guns.instanceMatrix.needsUpdate = true;
      lfx.needsUpdate = true;
      let n = 0;
      let moving = false;
      for (let i = 0; i < PILE.length; i++) {
        const goal = i < want ? 1 : 0;
        if (grown[i] !== goal) {
          // 하나씩 차례로 통통 얹힌다
          const ready = goal ? i === 0 || grown[i - 1] > 0.35 : true;
          if (ready) grown[i] = goal ? Math.min(1, grown[i] + dt * 5) : Math.max(0, grown[i] - dt * 6);
          moving = true;
        }
        if (grown[i] <= 0) continue;
        const f = PILE[i];
        const g = backOut(grown[i]);
        _m.compose(_p.set(f.x, f.y + (1 - grown[i]) * 0.5, f.z), _q.setFromEuler(_e.set(f.rx, f.ry, f.rz)), _s.setScalar(f.s * g));
        fish.setMatrixAt(n++, _m);
      }
      if (moving || fish.count !== n) sendPrefix(fish.instanceMatrix, n);
      fish.count = n;
      fish.visible = n > 0;
    },
    dispose() {
      if (foam) marks.drop(foam);
      free(hull, guns, fish);
      M.mat.dispose();
      M.depth.dispose();
      root.removeFromParent();
    },
  };
  boat.setUpgrade({});
  return boat;
}

// ═════════════ 부두와 눈더미 ═════════════
// 부두: x -10..-8, z -11.6..-8(월드 좌표 그대로). 끝의 두 등불, 서쪽 물가의 알림판(가장 깊이 간 기록), 배를 숨긴 눈더미.
export const PIER = { x0: -10, x1: -8, z0: -11.6, z1: -8 };
const HEAP = { x: -8.9, z: -6.6, rx: 2.0, rz: 1.55, h: 1.5 };
const SNOW = '#f4f8ff';
const SNOW_SHADE = '#bcd2ee';

// 걸린 등불 하나(대·갓·유리). 배의 등불과 같은 꼴이다
function lantern(k, x, y, z, s = 1, glow = 1.9) {
  k.add(turn([[0.13, -0.02], [0.14, 0.02], [0.08, 0.09], [0.02, 0.12]], 8), NAVY, { at: [x, y + 0.12 * s, z], scale: s });
  k.add(ball(0.14, 9, 6), GLOW, { at: [x, y, z], scale: [s, s * 1.1, s], glow });
  k.add(cyl(0.1, 0.08, 0.05, 8), NAVY, { at: [x, y - 0.15 * s, z], scale: s });
}

function pierGeometry() {
  const k = new Kit();
  const top = DECK_Y;
  const n = 12;
  const d = (PIER.z1 - PIER.z0) / n;
  const r = lcg(12);
  const cx = (PIER.x0 + PIER.x1) / 2;
  const TONES = [WOOD, WOOD_LIGHT, '#cf9058', '#e8b77e'];
  // order: 물가(0)에서 끝(1)으로 하나씩 돋는다
  const order = (z) => clamp01((PIER.z1 - z) / (PIER.z1 - PIER.z0)) * 0.98;
  const put = (geo, color, o) => k.add(geo, color, { ...o, chunk: [o.at[0], o.at[1], o.at[2], order(o.at[2])] });
  for (let i = 0; i < n; i++) {
    const z = PIER.z1 - (i + 0.5) * d;
    put(chamfer(2.08 + r() * 0.1, 0.1, d - 0.03, 0.025), TONES[Math.floor(r() * 4)], { at: [cx + (r() - 0.5) * 0.04, top - 0.05 + (r() - 0.5) * 0.012, z], rot: [0, (r() - 0.5) * 0.03, 0] });
  }
  for (const x of [PIER.x0 + 0.25, PIER.x1 - 0.25]) put(chamfer(0.16, 0.16, 3.5, 0.03), WOOD_DARK, { at: [x, top - 0.18, (PIER.z0 + PIER.z1) / 2] });
  // 말뚝: 눈 모자를 썼다
  const Z = [PIER.z1 - 0.25, PIER.z1 - 1.8];
  for (const x of [PIER.x0 - 0.02, PIER.x1 + 0.02]) {
    for (const z of Z) {
      put(cyl(0.13, 0.15, 2.6, 9), WOOD_DARK, { at: [x, top - 0.75, z] });
      put(ball(0.16, 9, 5), SNOW, { at: [x, top + 0.56, z], scale: [1, 0.6, 1] });
      put(new THREE.TorusGeometry(0.145, 0.035, 5, 10).rotateX(Math.PI / 2), ROPE, { at: [x, top + 0.36, z] });
    }
  }
  // 끝 두 모서리의 등불 기둥
  const lamps = [];
  for (const [x, s] of [[PIER.x0 - 0.02, -1], [PIER.x1 + 0.02, 1]]) {
    const z = PIER.z0 + 0.12;
    put(cyl(0.09, 0.14, 3.6, 8), WOOD_DARK, { at: [x, top - 0.05, z] });
    put(cyl(0.1, 0.1, 0.12, 8), RED, { at: [x, top + 1.3, z] });
    put(ball(0.13, 8, 5), SNOW, { at: [x, top + 1.78, z], scale: [1, 0.6, 1] });
    const o = { at: [0, 0, 0], chunk: [x, top + 1.4, z, order(z)] };
    k.add(tube([[x, top + 1.62, z], [x + s * 0.22, top + 1.72, z], [x + s * 0.38, top + 1.6, z]], 0.035, 6, 5), NAVY, o);
    k.with({ chunk: o.chunk }, () => lantern(k, x + s * 0.38, top + 1.36, z, 1.3));
    lamps.push({ x: x + s * 0.38, y: top + 1.36, z });
  }
  // 밧줄 난간(양옆)과 끝의 방현재
  for (const x of [PIER.x0 - 0.02, PIER.x1 + 0.02]) {
    const zs = [...Z, PIER.z0 + 0.12];
    for (let i = 0; i < 2; i++) {
      const a = zs[i];
      const b = zs[i + 1];
      const m = (a + b) / 2;
      k.add(tube([[x, top + 0.4, a], [x, top + 0.24, a + (b - a) * 0.25], [x, top + 0.18, m], [x, top + 0.24, a + (b - a) * 0.75], [x, top + 0.4, b]], 0.032, 8, 5), ROPE, { chunk: [x, top + 0.2, m, order(m)] });
    }
  }
  for (const x of [cx - 0.55, cx + 0.55]) put(new THREE.TorusGeometry(0.19, 0.075, 6, 12), '#33343c', { at: [x, top - 0.24, PIER.z0 - 0.02] });
  return { geo: k.build(), lamps };
}

// 알림판: 크림 판에 큰 숫자. 화면 쪽을 본다
const BOARD = { x: -10.95, z: -8.35, w: 1.75, h: 1.1 };
function boardGeometry(k) {
  const y = DECK_Y;
  const c = [BOARD.x, y + 1.35, BOARD.z];
  const o = { chunk: [c[0], y, c[2], 0.15] };
  const yaw = CAMERA.yaw;
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(c[0], c[1], c[2]);
  k.with({ ...o, after: m }, () => {
    for (const x of [-0.62, 0.62]) k.add(cyl(0.07, 0.09, 1.9, 7), WOOD_DARK, { at: [x, -0.55, -0.08] });
    k.add(chamfer(BOARD.w + 0.2, BOARD.h + 0.2, 0.1, 0.03), WOOD_DARK);
    k.add(chamfer(BOARD.w + 0.42, 0.14, 0.24, 0.04), WOOD, { at: [0, BOARD.h / 2 + 0.14, 0] });
    k.add(ball(0.5, 12, 5), SNOW, { at: [0, BOARD.h / 2 + 0.2, 0], scale: [2.0, 0.26, 0.34] });
    k.add(new THREE.OctahedronGeometry(0.09), GOLD, { at: [0, BOARD.h / 2 + 0.14, 0.13], scale: [1, 1, 0.5], glow: 0.2 });
  });
  return m;
}

// 눈더미: 볼록한 더미를 보로노이 칸으로 미리 갈라 둔다. 붙어 있을 때는 이음매가 없고, 벌어지면 푸른 얼음 속살이 금으로 보인다
function heapHeight(x, z) {
  const r2 = (x / HEAP.rx) ** 2 + (z / HEAP.rz) ** 2;
  const base = HEAP.h * Math.pow(Math.max(0, 1 - r2), 0.62);
  return base * (1 + 0.07 * Math.sin(x * 2.3 + 1) * Math.cos(z * 2.9)) + 0.05 * Math.sin(x * 5 + z * 3) * Math.min(1, base * 2);
}
function heapGeometry() {
  const k = new Kit();
  const r = lcg(9);
  const seeds = [[0.05, 0.05]];
  for (const [n, q] of [[5, 0.45], [10, 0.84]]) for (let i = 0; i < n; i++) {
    const a = ((i + 0.3 * r()) / n) * TAU + q * 3;
    seeds.push([Math.cos(a) * HEAP.rx * q * (0.92 + 0.16 * r()), Math.sin(a) * HEAP.rz * q * (0.92 + 0.16 * r())]);
  }
  const edge = [];
  for (let i = 0; i < 28; i++) edge.push([Math.cos((i / 28) * TAU) * HEAP.rx * 0.995, Math.sin((i / 28) * TAU) * HEAP.rz * 0.995]);
  const N = (x, z) => new THREE.Vector3(heapHeight(x - 0.05, z) - heapHeight(x + 0.05, z), 0.1, heapHeight(x, z - 0.05) - heapHeight(x, z + 0.05)).normalize();
  for (const [sx, sz] of seeds) {
    // 이웃 씨앗과의 가운데 선으로 자른다
    let poly = edge;
    for (const [ox, oz] of seeds) {
      if (ox === sx && oz === sz) continue;
      const nx = ox - sx;
      const nz = oz - sz;
      const lim = nx * ((ox + sx) / 2) + nz * ((oz + sz) / 2);
      const out = [];
      poly.forEach((p, i) => {
        const q = poly[(i + 1) % poly.length];
        const dp = p[0] * nx + p[1] * nz - lim;
        const dq = q[0] * nx + q[1] * nz - lim;
        if (dp <= 0) out.push(p);
        if (dp * dq < 0) out.push([p[0] + ((q[0] - p[0]) * dp) / (dp - dq), p[1] + ((q[1] - p[1]) * dp) / (dp - dq)]);
      });
      poly = out;
    }
    if (poly.length < 3) continue;
    const m = poly.length;
    const cx = poly.reduce((a, p) => a + p[0], 0) / m;
    const cz = poly.reduce((a, p) => a + p[1], 0) / m;
    const chunk = [cx, heapHeight(cx, cz) * 0.5, cz, r()];
    const topPos = [cx, heapHeight(cx, cz), cz];
    const topNrm = [...N(cx, cz)];
    const topIdx = [];
    for (const t of [0.5, 1]) for (const [x, z] of poly) {
      const px = cx + (x - cx) * t;
      const pz = cz + (z - cz) * t;
      topPos.push(px, heapHeight(px, pz), pz);
      topNrm.push(...N(px, pz));
    }
    const wall = [];
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % m;
      topIdx.push(0, 1 + j, 1 + i, 1 + i, 1 + j, 1 + m + i, 1 + j, 1 + m + j, 1 + m + i);
      const [ax, az] = poly[i];
      const [bx, bz] = poly[j];
      const ay = heapHeight(ax, az);
      const by = heapHeight(bx, bz);
      if (ay + by > 0.02) wall.push(ax, ay, az, bx, by, bz, ax, -0.2, az, bx, by, bz, bx, -0.2, bz, ax, -0.2, az);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(topPos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(topNrm, 3));
    g.setIndex(topIdx);
    k.add(g, (p) => mix(SNOW_SHADE, SNOW, smooth(-0.1, 0.8, p.y)), { chunk, rough: 0.95 });
    const w = new THREE.BufferGeometry();
    w.setAttribute('position', new THREE.Float32BufferAttribute(wall, 3));
    w.computeVertexNormals();
    k.add(w, (p) => mix('#4f9fdc', '#a9dcfa', smooth(0, 1.2, p.y)), { chunk, rough: 0.4 });
  }
  // 무엇이 묻혀 있는지 살짝: 눈 위로 삐죽 나온 깃대와 빨간 깃발
  const hint = { chunk: [-0.7, 1.4, 0.2, 0.5], tag: 'hint' };
  k.add(cyl(0.035, 0.035, 1.1, 6), WOOD, { ...hint, at: [-0.7, 1.55, 0.2], rot: [0, 0, 0.14] });
  k.add(ball(0.07, 8, 5), GOLD, { ...hint, at: [-0.78, 2.12, 0.2] });
  for (let i = 0; i < 4; i++) k.add(cloth((u, v) => [-0.74 + ((i + u) / 4) * 0.62, 1.93 + (v - 0.5) * 0.32 * (1 - ((i + u) / 4) * 0.88) + 0.03 * Math.sin((i + u) * 1.5), 0.2], 1, 1), i % 2 ? CREAM : RED, hint);
  return k.build();
}

export function makePierSet() {
  const root = new THREE.Group();
  const P = chunkMaterial();
  const H = chunkMaterial();
  const built = pierGeometry();
  const bk = new Kit();
  const boardM = boardGeometry(bk);
  // 부두와 알림판 틀은 한 덩어리
  const both = joinSurf([built.geo, bk.build()]);
  const pier = new THREE.Mesh(both, P.mat);
  pier.customDepthMaterial = P.depth;
  pier.castShadow = pier.receiveShadow = true;
  pier.frustumCulled = false;
  const [canvas, g] = makeCanvas(280, 176);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
  boardM.decompose(face.position, face.quaternion, face.scale);
  face.translateZ(0.058);
  root.add(pier, face);

  const heap = new THREE.Mesh(heapGeometry(), H.mat);
  heap.customDepthMaterial = H.depth;
  heap.castShadow = heap.receiveShadow = true;
  heap.frustumCulled = false;
  heap.position.set(HEAP.x, DECK_Y - 0.03, HEAP.z);
  root.add(heap);

  const set = {
    root,
    pier,
    heap,
    // 등불 자리 둘(월드). mood.addLamp에 쓴다
    lamps: built.lamps,
    // 알림판 글: 위 작은 줄과 큰 줄
    setBoard(title, value) {
      const W = canvas.width;
      const h = canvas.height;
      g.fillStyle = '#fff3d8';
      g.fillRect(0, 0, W, h);
      g.fillStyle = '#ffe2ad';
      g.fillRect(0, h - 26, W, 26);
      g.strokeStyle = '#5cb8d8';
      g.lineWidth = 7;
      g.lineCap = 'round';
      g.beginPath();
      for (let x = -10; x <= W + 10; x += 10) g.lineTo(x, h - 24 + Math.sin(x * 0.12) * 5);
      g.stroke();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#7a4a2c';
      g.font = `34px ${FONT}`;
      g.fillText(title, W / 2, 34, W - 24);
      g.fillStyle = '#22335c';
      g.font = `82px ${FONT}`;
      g.fillText(value, W / 2, 98, W - 28);
      tex.needsUpdate = true;
    },
    // 0 온전 → 0.3 금이 벌어지며 들썩 → 1 다 튀어 사라짐
    burst(k) {
      H.uniforms.uChunk.value.x = clamp01(k);
      heap.visible = k < 1;
      heap.castShadow = k < 0.5;
    },
    // 0 → 1 판자가 물가에서부터 하나씩 돋는다
    grow(k) {
      P.uniforms.uChunk.value.y = clamp01(k);
      pier.visible = k > 0;
      face.visible = k > 0.35;
    },
    // 눈 위의 깃대(배가 묻혀 있다는 귀띔)
    setHint(on) {
      showTags(heap.geometry, on ? ['hint'] : []);
    },
    // 스스로 움직이는 것이 없다(burst·grow가 자리를 정한다). 다른 묶음과 같은 꼴을 지킨다
    update() {},
    dispose() {
      free(pier, face, heap);
      tex.dispose();
      for (const m of [P.mat, P.depth, H.mat, H.depth, face.material]) m.dispose();
      root.removeFromParent();
    },
  };
  set.setBoard('가장 깊은 바다', '아직이에요');
  return set;
}
// 모으개가 낸 기하 둘을 잇는다(속성 구성이 같다)
function joinSurf(list) {
  const out = new THREE.BufferGeometry();
  for (const key of Object.keys(list[0].attributes)) {
    const size = list[0].attributes[key].itemSize;
    const all = list.map((g) => g.attributes[key].array);
    const a = new Float32Array(all.reduce((n, x) => n + x.length, 0));
    let o = 0;
    for (const x of all) {
      a.set(x, o);
      o += x.length;
    }
    out.setAttribute(key, new THREE.BufferAttribute(a, size));
  }
  const idx = [];
  let o = 0;
  for (const g of list) {
    for (const i of g.index.array) idx.push(i + o);
    o += g.attributes.position.count;
  }
  out.setIndex(idx);
  out.computeBoundingSphere();
  return out;
}

// ═════════════ 물에 뜬 여럿(인스턴스 하나) ═════════════
// items[i]: { x, z, s, rot, k, kind }. 자리를 바로 옮겨도 되고 place·show를 써도 된다. k 0 → 1: 물속에서 솟아 자리 잡는다
class Floaters {
  // marks: 함께 쓰는 물가 자국. mark(kind) → { kind, r(반지름 배수), color } 또는 null. 하나에 여럿이면 배열
  constructor(geo, n, { marks = null, sea = null, mark = null, sink = 1.4, sway = 0.6, icon = 0 } = {}) {
    this.root = new THREE.Group();
    this.fx = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.tint = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iFx', this.fx);
    geo.setAttribute('iTint', this.tint);
    this.mesh = new THREE.InstancedMesh(geo, instMaterial(), n);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.root.add(this.mesh);
    this.own = mark && !marks ? new WaterMarks(n * 2, { sea }) : null;
    if (this.own) this.root.add(this.own.mesh);
    this.marks = marks || this.own;
    this.mark = mark;
    this.o = { sink, sway, icon };
    this.color = new THREE.Color();
    const r = lcg(n * 31 + 7);
    this.items = Array.from({ length: n }, () => ({ x: 0, z: 0, y: 0, s: 1, rot: 0, k: 0, kind: 1, phase: r(), color: '#ffffff', slots: [] }));
  }

  place(i, x, z, s = 1, rot = 0, kind = null) {
    const it = this.items[i];
    Object.assign(it, { x, z, s, rot, k: 1 });
    if (kind !== null) it.kind = kind;
    return it;
  }

  show(i, k) {
    this.items[i].k = k;
  }

  // 모두 거둔다. 그 뒤로 update를 부르지 않아도 화면과 물가 자국에 남지 않는다
  hide() {
    for (const it of this.items) {
      it.k = 0;
      this.trace(it, false);
    }
    this.mesh.visible = false;
    if (this.own) this.own.mesh.visible = false;
  }

  update(dt, t) {
    toyTime(t);
    let n = 0;
    for (const it of this.items) {
      const on = it.k > 0.002;
      this.trace(it, on);
      if (!on) continue;
      const h = seaHeight(it.x, it.z);
      const gx = (seaHeight(it.x + 0.7, it.z) - seaHeight(it.x - 0.7, it.z)) / 1.4;
      const gz = (seaHeight(it.x, it.z + 0.7) - seaHeight(it.x, it.z - 0.7)) / 1.4;
      const w = this.o.sway;
      const e = backOut(it.k);
      it.y = h - (1 - e) * this.o.sink * it.s;
      // 물결을 타고 까닥인다(물결이 잔잔해도 저 혼자 조금)
      _q.setFromEuler(_e.set((gz + 0.04 * Math.sin(t * 1.3 + it.phase * 6.3)) * w, 0, (-gx + 0.04 * Math.sin(t * 1.1 + it.phase * 9.1)) * w));
      _q.multiply(_q2.setFromAxisAngle(_up, it.rot));
      _m.compose(_p.set(it.x, it.y, it.z), _q, _s.setScalar(it.s * (0.55 + 0.45 * Math.min(1.1, e))));
      this.mesh.setMatrixAt(n, _m);
      this.fx.setXYZW(n, it.kind, this.o.icon ? CAMERA.yaw - it.rot : 0, it.phase * (this.o.icon ? TAU : 1), this.o.icon);
      this.color.set(it.color);
      this.tint.setXYZ(n, this.color.r, this.color.g, this.color.b);
      n++;
    }
    this.mesh.count = n;
    this.mesh.visible = n > 0;
    sendPrefix(this.mesh.instanceMatrix, n);
    sendPrefix(this.fx, n);
    sendPrefix(this.tint, n);
    if (this.own) this.own.update(dt, t);
  }

  // 물가 자국을 물건에 맞춘다. 안 보이면 자리를 돌려준다
  trace(it, on) {
    if (!this.mark) return;
    if (!on) {
      for (const s of it.slots) this.marks.drop(s);
      it.slots.length = 0;
      return;
    }
    const list = this.mark(it);
    list.forEach((m, i) => {
      const s = it.slots[i] || (it.slots[i] = this.marks.slot(m.kind));
      const c = Math.cos(it.rot);
      const v = Math.sin(it.rot);
      const ox = (m.x || 0) * it.s;
      const oz = (m.z || 0) * it.s;
      s.x = it.x + c * ox + v * oz;
      s.z = it.z - v * ox + c * oz;
      s.rx = m.r * it.s;
      s.rz = (m.rz ?? m.r) * it.s;
      s.rot = it.rot;
      s.seed = it.phase;
      s.k = Math.max(0, it.k * 1.6 - 0.6) * (m.a ?? 1);
      if (m.color) s.color = m.color;
    });
  }

  dispose() {
    for (const it of this.items) this.trace(it, false);
    free(this.mesh);
    if (this.own) this.own.dispose();
    this.root.removeFromParent();
  }
}
const _q2 = new THREE.Quaternion();
const _up = new THREE.Vector3(0, 1, 0);

// ═════════════ 고르는 문과 상자 부표 ═════════════
export const GATE_ICONS = ['more', 'rapid', 'net', 'swift', 'bolt', 'bait', 'shield', 'sand'];
export const PICK_ICONS = ['twin', 'net', 'helm', 'prow', 'sail'];
// 판 색: 작살 쪽은 불빛 주황, 그물 쪽은 청록, 나머지는 저마다. 두 문의 색이 갈려야 눈에 띈다
export const ICON_COLORS = { more: '#ff7446', rapid: '#ff9a2e', twin: '#ff7446', net: '#19a7b0', bolt: '#2b7fe0', swift: '#1f9ce8', bait: '#3fae5e', shield: '#4866d8', sand: '#8a63e0', helm: '#1f9ce8', prow: '#4866d8', sail: '#19a7b0' };
// 하나에 그림 하나를 고른다. 지금 쓰는 그림의 조각만 그리니 그림이 여덟이어도 삼각형이 늘지 않는다
function setIcon(F, it, keys, icon) {
  const kind = keys.indexOf(icon) + 1;
  it.color = ICON_COLORS[icon];
  if (it.kind === kind && F.shown) return;
  it.kind = kind;
  F.shown = F.items.map((o) => keys[o.kind - 1]);
  showTags(F.mesh.geometry, F.shown);
}
const GATE = { half: 1.9, post: 2.7, icon: 4.05 };

function gateGeometry() {
  const k = new Kit();
  for (const s of [-1, 1]) {
    const x = s * GATE.half;
    // 부표 도넛
    k.add(new THREE.TorusGeometry(0.36, 0.17, 7, 16).rotateX(Math.PI / 2), (p) => (Math.floor(((Math.atan2(p.z, p.x - x) + Math.PI) / TAU) * 8 + 0.01) % 2 ? '#ffffff' : RED), { at: [x, 0.06, 0], rough: 0.5 });
    // 줄무늬 기둥: 판과 같은 색으로 물든다
    for (let i = 0; i < 5; i++) k.add(cyl(0.12, 0.12, GATE.post / 5, 9, true), '#ffffff', { at: [x, 0.1 + (i + 0.5) * (GATE.post / 5), 0], mod: i % 2 ? 2 : 0, rough: 0.5 });
    // 기둥 꼭대기의 큰 등불
    k.add(cyl(0.2, 0.15, 0.08, 9), NAVY, { at: [x, GATE.post + 0.13, 0] });
    k.add(ball(0.29, 11, 8), '#ffe6b0', { at: [x, GATE.post + 0.42, 0], scale: [1, 0.95, 1], glow: 1.35 });
    k.add(turn([[0.24, 0], [0.25, 0.04], [0.1, 0.14], [0.02, 0.22]], 9), GOLD, { at: [x, GATE.post + 0.62, 0], rough: 0.35 });
  }
  // 들보: 물든 활 모양 + 그 밑에 달린 작은 등불들
  const arc = [];
  for (let i = 0; i <= 6; i++) arc.push([(-1 + i / 3) * GATE.half, GATE.post + 0.05 + Math.sin((i / 6) * Math.PI) * 0.5, 0]);
  k.add(tube(arc, 0.1, 14, 6), '#ffffff', { mod: 2, rough: 0.5 });
  for (const u of [-0.62, -0.3, 0.3, 0.62]) {
    const y = GATE.post + 0.05 + Math.sin(((u + 1) / 2) * Math.PI) * 0.5;
    k.add(cyl(0.012, 0.012, 0.2, 4), NAVY, { at: [u * GATE.half, y - 0.16, 0] });
    k.add(ball(0.12, 7, 5), '#ffd98a', { at: [u * GATE.half, y - 0.33, 0], glow: 1.6 });
  }
  addMedal(k, GATE_ICONS, { size: 1.12 });
  return k.build();
}

// 문 한 쌍. set(i, { x, z, yaw, icon, k }): k 0 → 1로 물에서 솟고, 1 → 0으로 가라앉는다. icon은 GATE_ICONS의 이름
export function makeGates({ marks = null, sea = null } = {}) {
  const foam = [-1, 1].map((s) => ({ kind: MARK.foam, r: 0.52, x: s * GATE.half }));
  const light = { kind: MARK.glow, r: 2.1, rz: 1.5, a: 0.5 };
  const F = new Floaters(gateGeometry(), 2, { marks, sea, sink: 5, sway: 0.25, icon: GATE.icon, mark: (it) => [...foam, { ...light, color: it.glow }] });
  const c = new THREE.Color();
  F.set = (i, { x, z, yaw = 0, icon = GATE_ICONS[0], k = 1 }) => {
    const it = F.place(i, x, z, 1, yaw);
    setIcon(F, it, GATE_ICONS, icon);
    c.set(it.color);
    it.glow = [c.r, c.g, c.b];
    it.k = k;
  };
  // 배가 지나야 하는 안쪽 반너비
  F.half = GATE.half - 0.36;
  return F;
}

function crateGeometry() {
  const k = new Kit();
  // 빨강·하양 구명 고리
  k.add(new THREE.TorusGeometry(0.62, 0.21, 8, 20).rotateX(Math.PI / 2), (p) => (Math.floor(((Math.atan2(p.z, p.x) + Math.PI) / TAU) * 8 + 0.01) % 2 ? '#ffffff' : RED), { at: [0, 0.08, 0], rough: 0.5 });
  // 상자: 널 셋씩 두른 몸, 짙은 모서리, 반짝이는 속
  k.add(chamfer(0.88, 0.66, 0.88, 0.03), WOOD, { at: [0, 0.5, 0] });
  for (const y of [0.36, 0.6]) k.add(new THREE.BoxGeometry(0.9, 0.022, 0.9), WOOD_DARK, { at: [0, y, 0] });
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(chamfer(0.12, 0.72, 0.12, 0.02), WOOD_DARK, { at: [x * 0.42, 0.51, z * 0.42] });
  k.add(chamfer(0.76, 0.05, 0.76, 0.01), '#ffe08a', { at: [0, 0.83, 0], glow: 1.1 });
  for (const [x, z, w, d] of [[0, 0.44, 0.98, 0.1], [0, -0.44, 0.98, 0.1], [0.44, 0, 0.1, 0.98], [-0.44, 0, 0.1, 0.98]]) k.add(chamfer(w, 0.1, d, 0.02), WOOD_LIGHT, { at: [x, 0.86, z] });
  addMedal(k, PICK_ICONS, { gold: true, size: 1.05 });
  return k.build();
}
// 돌아오는 길의 상자 부표 둘. set(i, { x, z, icon, k }). icon은 PICK_ICONS의 이름
export function makeCrateBuoys({ marks = null, sea = null } = {}) {
  const list = [{ kind: MARK.foam, r: 0.86 }, { kind: MARK.glow, r: 1.6, a: 0.55, color: [1, 0.72, 0.28] }];
  const F = new Floaters(crateGeometry(), 2, { marks, sea, sink: 3, sway: 0.5, icon: 2.25, mark: () => list });
  F.set = (i, { x, z, icon = PICK_ICONS[0], k = 1 }) => {
    const it = F.place(i, x, z, 1, CAMERA.yaw + 0.5);
    setIcon(F, it, PICK_ICONS, icon);
    it.k = k;
  };
  return F;
}

// ═════════════ 유빙 · 얼음 아치 ═════════════
// 모서리를 깎은 얼음 판 위에 도톰한 눈. 종류마다 둘레가 다르다. 물에 잠긴 밑동은 물가 자국(MARK.ice)이 하늘빛으로 비춘다
const ICE_TOP = '#d9f6ff';
const ICE_SIDE = '#7fd0f2';
const ICE_LOW = '#3d9fd8';
function ring(n, r, y, f) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const q = f(a) * r;
    out.push([Math.cos(a) * q, y, Math.sin(a) * q]);
  }
  return out;
}
// 같은 수의 점을 가진 둘레들을 아래에서 위로 잇고 꼭대기를 덮는다
function stack(rings, cap = true) {
  const pos = [];
  const n = rings[0].length;
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      pos.push(...rings[r][i], ...rings[r + 1][i], ...rings[r][j], ...rings[r][j], ...rings[r + 1][i], ...rings[r + 1][j]);
    }
  }
  if (cap) {
    const top = rings[rings.length - 1];
    const c = [0, 1, 2].map((a) => top.reduce((s, p) => s + p[a], 0) / n);
    for (let i = 0; i < n; i++) pos.push(...c, ...top[(i + 1) % n], ...top[i]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
const iceColor = (p, n) => (n.y > 0.75 ? ICE_TOP : mix(ICE_LOW, n.y > 0.25 ? '#c4eeff' : ICE_SIDE, smooth(-0.35, 0.4, p.y)));
// 눈 덮개: 둥근 옆과 볼록한 윗면(부드러운 법선)
function snowCap(n, r, y, f, h = 0.16) {
  const pos = [];
  const idx = [];
  const R = [[1, 0], [1.02, h * 0.45], [0.93, h * 0.85], [0.6, h * 1.12], [0, h * 1.2]];
  R.forEach(([q, dy]) => ring(n, r * q, y + dy, f).forEach((p) => pos.push(...p)));
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i;
    const b = j * n + ((i + 1) % n);
    idx.push(a, a + n, b, b, a + n, b + n);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const snowColor = (p, n) => mix(SNOW_SHADE, SNOW, smooth(-0.1, 0.65, n.y));
// 얼음 결정 하나: 육각 기둥 끝이 뾰족하다. 눈 곁의 작은 것은 후처리 그늘(ao)에 잿빛이 되므로 조금 스스로 빛난다
function shard(k, x, y, z, r, h, tilt, turnY, glow = 0) {
  const f = (a) => 1 + 0.12 * Math.sin(a * 3 + x * 9);
  k.add(stack([ring(6, r, 0, f), ring(6, r * 0.86, h * 0.68, f), ring(6, 0.012, h, f)], false), (p, n) => mix('#7fd0f5', n.x + n.y > 0.1 ? '#ffffff' : '#bfeeff', smooth(y, y + h, p.y) * 0.75 + 0.25), { at: [x, y, z], rot: [tilt * Math.cos(turnY), turnY, tilt * Math.sin(turnY)], flat: true, rough: 0.15, glow });
}
function floeGeometry() {
  const k = new Kit();
  const r = lcg(41);
  for (let v = 1; v <= 3; v++) {
    const n = 7 + v;
    const jag = Array.from({ length: n }, () => 0.84 + r() * 0.3);
    const f = (a) => {
      const i = ((a / TAU) * n + n * 2) % n;
      const j = Math.floor(i);
      return jag[j % n] + (jag[(j + 1) % n] - jag[j % n]) * (i - j);
    };
    k.with({ id: v, rough: 0.18 }, () => {
      k.add(stack([ring(n, 0.86, -0.55, f), ring(n, 1.1, -0.1, f), ring(n, 1.08, 0.05, f), ring(n, 0.98, 0.24, f), ring(n, 0.88, 0.32, f)]), iceColor);
      k.add(snowCap(n * 2, 0.86, 0.29, f, 0.17), snowColor, { rough: 0.95 });
      // 얹힌 것: 결정 무리 · 작은 눈덩이 · 비스듬한 얼음판
      if (v === 1) {
        shard(k, 0.26, 0.36, -0.22, 0.22, 0.95, 0.16, 0.4, 0.42);
        shard(k, 0.54, 0.32, 0.04, 0.15, 0.6, 0.4, 5.4, 0.42);
        shard(k, -0.04, 0.34, -0.42, 0.15, 0.62, 0.35, 2.4, 0.42);
      } else if (v === 2) {
        k.add(snowCap(12, 0.36, 0.42, () => 1, 0.24), snowColor, { at: [-0.3, 0, 0.2], rough: 0.95 });
      } else {
        k.add(chamfer(0.72, 0.3, 0.44, 0.07), '#b4eaff', { at: [0.2, 0.52, -0.18], rot: [0.12, 0.5, -0.26], glow: 0.25 });
        k.add(ball(0.32, 10, 5), snowColor, { at: [0.2, 0.68, -0.18], rot: [0.12, 0.5, -0.26], scale: [1.05, 0.28, 0.62], rough: 0.95 });
      }
    });
  }
  return k.build();
}
// 유빙 n개. 반지름은 s(1.0~1.6). 종류(1~3)는 처음에 고르게 나눠 둔다
export function makeFloes(n = 6, { marks = null, sea = null } = {}) {
  const list = [{ kind: MARK.ice, r: 1.02 }];
  const F = new Floaters(floeGeometry(), n, { marks, sea, sink: 1.2, sway: 0.7, mark: () => list });
  F.items.forEach((it, i) => (it.kind = 1 + (i % 3)));
  return F;
}

// 얼음 아치: 배가 밑으로 지나간다(안쪽 너비 약 4.6, 높이 약 3.4)
export function makeIceArch({ marks = null, sea = null } = {}) {
  const k = new Kit();
  const r = lcg(88);
  const N = 13;
  const M = 7;
  const rings = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI;
    const w = 0.62 + 0.85 * Math.pow(Math.abs(Math.cos(a)), 2.2) + r() * 0.14;
    const cx = Math.cos(a) * 3.3;
    const cy = Math.sin(a) * 4.1 - 0.5;
    const pts = [];
    for (let j = 0; j < M; j++) {
      const b = (j / M) * TAU + 0.3;
      const q = w * (0.86 + r() * 0.26);
      // 단면: 길을 따라 도는 원. 바깥쪽으로 조금 두껍다
      const ox = Math.cos(b) * q * 1.12;
      pts.push([cx + Math.cos(a) * ox, cy + Math.sin(a) * ox, Math.sin(b) * q * 1.05]);
    }
    rings.push(pts);
  }
  k.with({ rough: 0.18 }, () => {
    k.add(stack(rings, false), (p, n) => (n.y > 0.55 ? SNOW : mix(ICE_LOW, n.y > -0.1 ? '#b8ebff' : '#74c8f0', smooth(-0.4, 2.6, p.y))));
    // 꼭대기에 쌓인 눈과 매달린 고드름
    const cap = [];
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * (0.22 + (0.56 * i) / 8);
      cap.push([Math.cos(a) * 3.95, Math.sin(a) * 4.78 - 0.5, 0]);
    }
    k.add(tube(cap, 0.46, 12, 8), snowColor, { scale: [1, 1, 1.5], rough: 0.95 });
    for (const s of [0.3, 0.42, 0.55, 0.66, 0.74]) {
      const a = Math.PI * s;
      k.add(new THREE.ConeGeometry(0.12, 0.55 + r() * 0.5, 5), '#d5f5ff', { at: [Math.cos(a) * 2.62, Math.sin(a) * 3.3 - 0.62, (r() - 0.5) * 0.5], rot: [Math.PI, 0, 0], flat: true });
    }
    for (const s of [-1, 1]) {
      shard(k, s * 4.4, -0.1, 0.7, 0.4, 1.5, 0.25, s > 0 ? 0.4 : 2.6);
      shard(k, s * 2.7, -0.1, 1.0, 0.3, 0.9, 0.3, s > 0 ? 1.8 : 1.2);
    }
  });
  const list = [-1, 1].map((s) => ({ kind: MARK.ice, r: 1.55, rz: 1.35, x: s * 3.45 }));
  const F = new Floaters(k.build(), 1, { marks, sea, sink: 5, sway: 0, mark: () => list });
  // 배가 지나는 안쪽 반너비
  F.half = 2.1;
  return F;
}

// ═════════════ 해파리 ═════════════
// 졸린 얼굴의 둥근 갓이 숨 쉬듯 오므라든다. 빛 웅덩이와 촉수는 물가 자국(MARK.jelly)이 그린다
// 종류마다 몸 색과 물에 번지는 빛. 꼴은 하나고 색만 물들인다(정점 색의 빨강이 흰 정도: toy.js mod 4)
const JELLY = [['#ff8fd0', [1.0, 0.42, 0.78]], ['#9a8cff', [0.55, 0.48, 1.0]], ['#5fdcff', [0.3, 0.85, 1.0]]];
const PALE = '#c8c8c8';
function jellyGeometry() {
  const k = new Kit();
  k.with({ mod: 4, rough: 0.25 }, () => {
    k.add(turn([[0.44, 0.02], [0.52, 0.06], [0.56, 0.16], [0.53, 0.3], [0.42, 0.45], [0.24, 0.55], [0, 0.59]], 16), (p) => mix(PALE, '#000000', smooth(0.02, 0.34, p.y)), { glow: (p) => 0.75 - 0.35 * smooth(0.1, 0.5, p.y) });
    // 갓 가장자리의 구슬
    for (let j = 0; j < 9; j++) {
      const a = (j / 9) * TAU;
      k.add(ball(0.085, 6, 4), '#ffffff', { at: [Math.cos(a) * 0.5, 0.06, Math.sin(a) * 0.5], glow: 0.7 });
    }
    // 점무늬와 얼굴: 얼굴은 +z(화면 쪽)의 갓 어깨에 있어 내려다봐도 보인다
    for (const [x, y, z, r] of [[-0.2, 0.5, -0.24, 0.1], [0.12, 0.53, -0.26, 0.07], [0.32, 0.42, -0.1, 0.06]]) k.add(ball(r, 7, 4), PALE, { at: [x, y, z], scale: [1, 0.5, 1], glow: 0.9 });
    const face = (x, v) => [x, 0.43 - v, 0.415 + v * 0.55 - x * x * 0.9];
    for (const s of [-1, 1]) {
      k.add(tube([-1, 0, 1].map((u) => face(s * 0.18 + u * 0.075, u ? 0 : 0.05)), 0.028, 4, 4), '#2c1a56', { mod: 4.5 });
      k.add(ball(0.07, 6, 4), '#ff6fa6', { at: face(s * 0.32, 0.09), scale: [1, 0.6, 0.6], glow: 0.3, mod: 4.5 });
    }
    k.add(tube([-1, 0, 1].map((u) => face(u * 0.05, u ? 0.07 : 0.1)), 0.02, 4, 4), '#2c1a56', { mod: 4.5 });
  });
  return k.build();
}
export function makeJellies(n = 6, { marks = null, sea = null } = {}) {
  const F = new Floaters(jellyGeometry(), n, { marks, sea, sink: 1.0, sway: 0.8, mark: (it) => [{ kind: MARK.jelly, r: 1.05, color: JELLY[it.kind - 1][1] }] });
  F.items.forEach((it, i) => {
    it.kind = 1 + (i % 3);
    it.color = JELLY[i % 3][0];
    it.rot = CAMERA.yaw;
  });
  // 얼굴이 늘 화면 쪽을 보게 돌린 채 둔다
  const place = F.place.bind(F);
  F.place = (i, x, z, s = 1, rot = 0, kind = null) => {
    const it = place(i, x, z, s, CAMERA.yaw + rot, kind);
    it.color = JELLY[it.kind - 1][0];
    return it;
  };
  return F;
}

// ═════════════ 소용돌이 ═════════════
// 바다 면은 깊이를 쓰지 않으니, 그 위에 진짜로 파인 깔때기를 그리면 물이 움푹해 보인다. 거품 줄이 안으로 감겨 든다
const WHIRL_VS = /* glsl */ `
attribute float aTurn;
varying vec2 vQ;
varying vec3 vWp;
void main() {
  vQ = vec2(length(position.xz), aTurn);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWp = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const WHIRL_FS = /* glsl */ `
uniform vec3 uDeep;
uniform vec3 uMid;
uniform vec3 uShallow;
uniform vec3 uFoam;
uniform sampler2D uPat;
uniform float uTime;
uniform float uK;
varying vec2 vQ;
varying vec3 vWp;
#ifndef saturate
#ifndef saturate
#define saturate(a) clamp(a, 0.0, 1.0)
#endif
#endif
${MOOD_PARS}
void main() {
  float r = vQ.x;
  // 안쪽일수록 빨리 돈다
  float an = vQ.y + 1.25 * log(max(r, 0.04)) * 2.2 + uTime * 1.5;
  float turn1 = an / 6.28318;
  vec4 p = texture2D(uPat, vec2(turn1 * 1.0, r * 0.30 + uTime * 0.05));
  vec4 q = texture2D(uPat, vec2(turn1 * 2.0 + 0.3, r * 0.55 + uTime * 0.11));
  // 감겨 드는 거품 줄기 셋
  float arm = sin(an * 3.0 + (p.b - 0.5) * 3.4);
  float band = smoothstep(0.42 - 0.2 * (1.0 - r), 0.92, arm);
  float lace = smoothstep(0.34, 0.08, q.a) * 0.8;
  float foam = saturate(band * (0.62 + 0.5 * q.b) + lace * smoothstep(-0.2, 0.6, arm) * 0.7);
  foam = max(foam, (1.0 - smoothstep(0.0, 0.05, abs(r - 0.90 + (p.b - 0.5) * 0.34))) * smoothstep(0.38, 0.6, q.b));
  float deep = smoothstep(0.62, 0.08, r);
  vec3 col = mix(mix(uMid, uShallow, 0.35 * smoothstep(0.3, 0.8, r)), uDeep * 0.55, deep);
  col = mix(col, uFoam, foam * (1.0 - 0.55 * deep) * 0.95);
  // 밖으로는 바다에 녹는다. 녹는 자리도 거품을 따라 들쭉날쭉하다
  float out1 = 1.0 - smoothstep(0.74, 1.0, r + (p.b - 0.5) * 0.18);
  float al = saturate(out1 * mix(0.75, 1.0, deep) + foam * out1) * uK;
  gl_FragColor = vec4(moodFog(col), al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function makeWhirl({ sea = null } = {}) {
  const RINGS = [0.02, 0.07, 0.14, 0.24, 0.38, 0.56, 0.78, 1];
  const SEG = 30;
  const pos = [];
  const idx = [];
  // 깔때기: 가운데로 갈수록 가파르다
  const ang = [];
  for (const r of RINGS) for (let i = 0; i <= SEG; i++) {
    pos.push(Math.cos((i / SEG) * TAU) * r, 0.03 - 0.46 * Math.pow(1 - r, 3.2), Math.sin((i / SEG) * TAU) * r);
    // 각을 정점에 적어 둔다: 셰이더에서 atan으로 구하면 한 바퀴 이음매에서 무늬가 끊긴다
    ang.push((i / SEG) * TAU);
  }
  for (let j = 0; j < RINGS.length - 1; j++) for (let i = 0; i < SEG; i++) {
    const a = j * (SEG + 1) + i;
    const b = a + SEG + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aTurn', new THREE.Float32BufferAttribute(ang, 1));
  geo.setIndex(idx);
  const u = { ...seaColors(sea), uTime: { value: 0 }, uK: { value: 0 } };
  const root = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: WHIRL_VS, fragmentShader: WHIRL_FS, uniforms: u }));
  root.renderOrder = 3;
  root.visible = false;
  return {
    root,
    // r: 바깥 반지름, k 0~1 보임(커지며 나타난다)
    set({ x, z, r = 3.4, k = 1 }) {
      const s = r * (0.35 + 0.65 * k);
      root.position.set(x, 0, z);
      root.scale.set(s, r, s);
      u.uK.value = clamp01(k * 1.4);
      root.visible = k > 0.002;
    },
    update(dt, t) {
      if (!root.visible) return;
      u.uTime.value = t;
      root.position.y = seaHeight(root.position.x, root.position.z);
    },
    hide() {
      root.visible = false;
    },
    dispose() {
      root.removeFromParent();
      geo.dispose();
      root.material.dispose();
    },
  };
}

// ═════════════ 바다 소품 ═════════════
// 바다마다 두 가지. 종류 1·2: 햇살 바다 해초 뗏목·줄무늬 부표 / 폭풍 바다 가라앉은 돛대·바위 바늘 / 별 바다 별빛 얼음·종이 등불
const PROPS = {
  sunny: {
    build(k) {
      const r = lcg(3);
      k.with({ id: 1, mod: 5 }, () => {
        for (let i = 0; i < 13; i++) {
          const a = (i / 13) * TAU + r() * 0.3;
          const l = 0.75 + r() * 0.55;
          const g = cloth((u, v) => [u * l, 0.13 + 0.05 * Math.sin(u * 5 + i) * u + 0.05 * (i % 3), (v - 0.5) * (0.12 + 0.3 * Math.sin(Math.min(1, u * 1.05) * Math.PI)) + 0.14 * Math.sin(u * 3 + i)], 4, 1);
          k.add(g, i % 3 ? (i % 2 ? '#8fae34' : '#6f9427') : '#b7c94a', { rot: [0, a, 0], rough: 0.35 });
        }
        for (const [x, z, s] of [[0.1, 0.12, 1.2], [-0.36, 0.22, 0.9], [0.4, -0.3, 1], [-0.16, -0.42, 0.85], [0.62, 0.3, 0.8]]) k.add(ball(0.13, 8, 6), '#f0b93a', { at: [x, 0.16, z], scale: s, rough: 0.25 });
        // 놀러 온 불가사리
        const star = [];
        for (let i = 0; i < 10; i++) star.push([Math.cos((i / 10) * TAU) * (i % 2 ? 0.12 : 0.3), Math.sin((i / 10) * TAU) * (i % 2 ? 0.12 : 0.3)]);
        k.add(slab(star, 0.06, 0.03, 1), '#ff8052', { at: [-0.12, 0.3, 0.1], rot: [-Math.PI / 2 + 0.2, 0, 0.3], rough: 0.6 });
      });
      k.with({ id: 2 }, () => {
        k.add(turn([[0.2, -0.35], [0.55, -0.12], [0.6, 0.08], [0.56, 0.2], [0.45, 0.26]], 14), (p) => (p.y > 0.12 ? '#ffffff' : RED), { rough: 0.45 });
        const cone = [[0.42, 0.25], [0.35, 0.55], [0.28, 0.85], [0.21, 1.15], [0.15, 1.42]];
        for (let i = 0; i < 4; i++) k.add(turn([cone[i], cone[i + 1]], 12), i % 2 ? '#ffffff' : RED, { rough: 0.45 });
        k.add(cyl(0.21, 0.21, 0.07, 10), NAVY, { at: [0, 1.45, 0] });
        k.add(ball(0.17, 9, 6), GLOW, { at: [0, 1.62, 0], glow: 1.5 });
        for (let i = 0; i < 3; i++) k.add(cyl(0.022, 0.022, 0.36, 4), NAVY, { at: [Math.cos(i * 2.09) * 0.19, 1.62, Math.sin(i * 2.09) * 0.19] });
        k.add(new THREE.ConeGeometry(0.25, 0.18, 10), NAVY, { at: [0, 1.87, 0] });
      });
    },
    mark: { 1: [{ kind: MARK.foam, r: 0.95, a: 0.55 }], 2: [{ kind: MARK.foam, r: 0.62 }] },
  },
  storm: {
    build(k) {
      // 가라앉은 배의 돛대: 기울고 부러졌는데 돛 조각이 아직 펄럭인다
      const m = new THREE.Matrix4().makeRotationZ(0.36);
      k.with({ id: 1, after: m }, () => {
        k.add(cyl(0.13, 0.2, 4.6, 9), (p) => (p.y > 2.3 ? '#d29a68' : '#8d5f43'), { at: [0, 1.2, 0] });
        for (const [x, z, h] of [[0.05, 0.03, 0.42], [-0.06, -0.02, 0.3]]) k.add(new THREE.ConeGeometry(0.075, h, 5), '#d8a878', { at: [x, 3.5 + h * 0.4, z], flat: true });
        k.add(cyl(0.085, 0.095, 2.9, 7), '#d29a68', { at: [0.15, 2.35, 0.12], rot: [0, 0, Math.PI / 2 - 0.12] });
        // 망루
        k.add(turn([[0.22, 0], [0.42, 0.02], [0.47, 0.36], [0.42, 0.36], [0.36, 0.08]], 10), (p) => (p.y > 3.0 ? '#f0bd86' : '#c08a5a'), { at: [0, 2.8, 0] });
        const rag = (y0, y1, x0, x1, c) => k.add(cloth((u, v) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v * (0.72 + 0.28 * Math.sin(u * 9 + 1)), 0.2 + 0.16 * Math.sin(u * 4 + v * 2)], 4, 2), c, { rough: 0.9 });
        rag(2.26, 0.85, -1.15, -0.62, '#fff6e2');
        rag(2.28, 1.0, -0.62, -0.12, '#ff6a55');
        rag(2.3, 1.3, 0.2, 0.68, '#fff6e2');
        rag(2.3, 0.9, 0.68, 1.3, '#ff6a55');
        // 아직 꺼지지 않은 등불: 어두운 바다에서 멀리서도 보인다
        k.add(cyl(0.015, 0.015, 0.3, 4), NAVY, { at: [1.5, 2.36, 0.12] });
        lantern(k, 1.5, 2.05, 0.12, 1.25, 1.7);
        k.add(tube([[-1.1, 2.25, 0.1], [-0.9, 1.2, 0.3], [-0.5, 0.2, 0.4]], 0.03, 8, 4), ROPE_DARK);
        k.add(tube([[0.1, 3.0, 0], [1.0, 1.4, 0.1], [1.7, -0.2, 0.2]], 0.03, 8, 4), ROPE_DARK);
      });
      // 바위 바늘 셋
      k.with({ id: 2 }, () => {
        const r = lcg(17);
        for (const [x, z, w, h, t] of [[0, 0, 0.95, 3.7, 0.08], [0.95, 0.35, 0.62, 2.1, -0.16], [-0.75, 0.5, 0.55, 1.5, 0.22]]) {
          const jag = Array.from({ length: 7 }, () => 0.78 + r() * 0.44);
          const f = (a) => jag[Math.round((a / TAU) * 7) % 7];
          const R = [[1.12, -0.5], [1, 0.05], [0.82, 0.24 * h], [0.6, 0.5 * h], [0.4, 0.76 * h], [0.17, h]].map(([q, y], i) => ring(7, w * q, y, f).map(([px, py, pz]) => [px + py * t + (i % 2) * 0.05, py, pz + py * 0.05]));
          k.add(stack(R), (p, n) => (n.y > 0.5 || p.y > h * 0.7 ? '#ffffff' : p.y < 0.3 ? '#5b7ba0' : mix('#7f93cc', n.x < 0 ? '#d5def8' : '#a7b6e4', smooth(0, h, p.y))), { at: [x, 0, z], rough: 0.7 });
        }
      });
    },
    mark: { 1: [{ kind: MARK.foam, r: 0.5, x: 0.05 }, { kind: MARK.glow, r: 1.7, x: -0.2, z: 0.4, color: [1, 0.62, 0.26], a: 0.6 }], 2: [{ kind: MARK.foam, r: 1.5, rz: 1.25, x: 0.1, z: 0.2 }] },
  },
  aurora: {
    build(k) {
      k.with({ id: 1 }, () => {
        k.add(snowCap(14, 0.92, -0.08, (a) => 1 + 0.1 * Math.sin(a * 3), 0.26), snowColor, { rough: 0.95 });
        for (const [x, z, r, h, t, y] of [[0, 0, 0.34, 1.9, 0.05, 0], [0.42, 0.12, 0.22, 1.2, 0.34, 0.2], [-0.4, 0.2, 0.24, 1.35, 0.3, 2.9], [0.05, 0.46, 0.18, 0.8, 0.42, 4.6], [-0.1, -0.42, 0.2, 1.0, 0.36, 1.6]]) shard(k, x, 0.02, z, r, h, t, y, 0.42);
      });
      k.with({ id: 2 }, () => {
        // 물에 띄운 종이 등불: 꽃받침 위의 네모 등
        for (let i = 0; i < 8; i++) k.add(ball(0.2, 7, 4), i % 2 ? '#ffb3cf' : '#ffd9e6', { at: [0.42, 0, 0], rot: [0, 0, 0.35], scale: [1.25, 0.3, 0.75], after: new THREE.Matrix4().makeRotationY((i / 8) * TAU).setPosition(0, 0.07, 0) });
        k.add(turn([[0.2, 0.1], [0.27, 0.2], [0.29, 0.44], [0.23, 0.62]], 8), '#ffdf9e', { glow: 1.3 });
        k.add(new THREE.TorusGeometry(0.235, 0.03, 5, 8).rotateX(Math.PI / 2), RED, { at: [0, 0.62, 0] });
        k.add(new THREE.TorusGeometry(0.21, 0.03, 5, 8).rotateX(Math.PI / 2), RED, { at: [0, 0.11, 0] });
      });
    },
    mark: { 1: [{ kind: MARK.ice, r: 0.95 }], 2: [{ kind: MARK.glow, r: 1.5, color: [1, 0.6, 0.26], a: 0.8 }, { kind: MARK.foam, r: 0.5, a: 0.5 }] },
  },
};
// 바다 이름('sunny' | 'storm' | 'aurora')의 소품 n개. place(i, x, z, s, rot, 종류 1·2)
export function makeSeaProps(name, n = 10, { marks = null, sea = null } = {}) {
  const P = PROPS[name];
  const k = new Kit();
  P.build(k);
  const F = new Floaters(k.build(), n, { marks, sea, sink: 3.5, sway: name === 'storm' ? 0.12 : 0.9, mark: (it) => P.mark[it.kind] });
  F.items.forEach((it, i) => (it.kind = 1 + (i % 2)));
  return F;
}
