// 모양들: 슝달이(수달), 썰매, 장애물, 줍는 것, 풍경. 모두 작은 기본 도형을 꼭짓점 색으로 칠해 합친다.
// 모델 하나는 { base, glow, ice } 기하 묶음이다: base는 빛을 받는 몸, glow는 스스로 빛나는 곳, ice는 비치는 얼음.
// 기준: 앞은 -z, 오른쪽은 +x, 바닥은 y = 0.
import * as THREE from 'three';
import { merge, part } from './util.js';

const S = (r = 1, w = 12, h = 9) => new THREE.SphereGeometry(r, w, h);
const C = (rt, rb, h, n = 10) => new THREE.CylinderGeometry(rt, rb, h, n);
const K = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const B = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const T = (r, t, a = 8, b = 16) => new THREE.TorusGeometry(r, t, a, b);
const D = (r, d = 0) => new THREE.DodecahedronGeometry(r, d);
const I = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const O = (r, d = 0) => new THREE.OctahedronGeometry(r, d);

const model = ({ base = [], glow = [], ice = [] }) => ({
  base: base.length ? merge(base) : null,
  glow: glow.length ? merge(glow) : null,
  ice: ice.length ? merge(ice) : null,
});

// ── 슝달이: 배를 깔고 머리부터 미끄러지는 수달. 빨간 목도리 끝자락은 따로(바람에 날린다)
export const OTTER = {
  fur: '#8a5636',
  dark: '#5e3a24',
  cream: '#f3dcc0',
  scarf: '#ff4b4b',
};
export function otterModel() {
  const f = OTTER.fur, d = OTTER.dark, c = OTTER.cream;
  const base = [
    // 몸통: 길쭉한 콩
    part(S(0.5, 16, 12), f, { y: 0.36, z: 0.05, sx: 0.62, sy: 0.5, sz: 1.25, top: '#9b6643', from: 0.2, to: 0.6 }),
    // 엉덩이와 뒷발(물갈퀴)
    part(S(0.3, 12, 9), f, { y: 0.32, z: 0.48, sx: 1, sy: 0.85, sz: 1 }),
    part(S(0.12, 8, 6), d, { x: -0.22, y: 0.2, z: 0.78, sx: 1.2, sy: 0.45, sz: 1.6 }),
    part(S(0.12, 8, 6), d, { x: 0.22, y: 0.2, z: 0.78, sx: 1.2, sy: 0.45, sz: 1.6 }),
    // 꼬리: 납작하고 끝이 가늘다
    part(K(0.16, 0.85, 10), f, { y: 0.3, z: 1.12, rx: Math.PI / 2, sx: 1.25, sz: 0.55 }),
    // 머리
    part(S(0.3, 16, 12), f, { y: 0.56, z: -0.6, sx: 1.08, sy: 0.95, sz: 1 }),
    // 볼과 주둥이(크림색)
    part(S(0.17, 12, 9), c, { x: -0.09, y: 0.49, z: -0.84, sx: 1, sy: 0.8, sz: 0.9 }),
    part(S(0.17, 12, 9), c, { x: 0.09, y: 0.49, z: -0.84, sx: 1, sy: 0.8, sz: 0.9 }),
    part(S(0.13, 10, 8), c, { y: 0.44, z: -0.8, sx: 1.4, sy: 0.7, sz: 1 }),
    // 코
    part(S(0.065, 10, 8), '#2a1a14', { y: 0.57, z: -0.98, sx: 1.4, sy: 0.9, sz: 0.8 }),
    // 눈(검은 콩 + 흰 반짝)
    part(S(0.05, 10, 8), '#1b120e', { x: -0.13, y: 0.67, z: -0.84 }),
    part(S(0.05, 10, 8), '#1b120e', { x: 0.13, y: 0.67, z: -0.84 }),
    part(S(0.018, 6, 5), '#ffffff', { x: -0.115, y: 0.69, z: -0.885 }),
    part(S(0.018, 6, 5), '#ffffff', { x: 0.145, y: 0.69, z: -0.885 }),
    // 귀
    part(S(0.075, 8, 6), d, { x: -0.25, y: 0.75, z: -0.5, sz: 0.6 }),
    part(S(0.075, 8, 6), d, { x: 0.25, y: 0.75, z: -0.5, sz: 0.6 }),
    // 앞발: 썰매 앞을 꼭 잡았다
    part(S(0.1, 10, 8), d, { x: -0.3, y: 0.26, z: -0.86, sx: 1, sy: 0.7, sz: 1.3 }),
    part(S(0.1, 10, 8), d, { x: 0.3, y: 0.26, z: -0.86, sx: 1, sy: 0.7, sz: 1.3 }),
    part(C(0.07, 0.08, 0.42, 8), f, { x: -0.3, y: 0.3, z: -0.66, rx: Math.PI / 2 + 0.25 }),
    part(C(0.07, 0.08, 0.42, 8), f, { x: 0.3, y: 0.3, z: -0.66, rx: Math.PI / 2 + 0.25 }),
    // 목도리(목에 감긴 부분)
    part(T(0.27, 0.09, 8, 18), OTTER.scarf, { y: 0.5, z: -0.38, sy: 0.9, top: '#ff7a6a', from: 0.4, to: 0.6 }),
    // 수염
    part(B(0.24, 0.012, 0.012), '#3b2a20', { x: -0.2, y: 0.49, z: -0.9, rz: 0.15, ry: -0.2 }),
    part(B(0.24, 0.012, 0.012), '#3b2a20', { x: 0.2, y: 0.49, z: -0.9, rz: -0.15, ry: 0.2 }),
  ];
  return model({ base });
}
// 목도리 끝자락: 목 뒤에서 뒤로 나부끼는 띠(꼭짓점을 매 틱 흔든다)
export function scarfTail() {
  const g = new THREE.PlaneGeometry(0.2, 0.9, 1, 6);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0, 0.45);
  const col = new Float32Array(g.attributes.position.count * 3);
  const a = new THREE.Color(OTTER.scarf), b = new THREE.Color('#ffd23f');
  for (let i = 0; i < g.attributes.position.count; i++) {
    const z = g.attributes.position.getZ(i);
    const t = Math.floor(z / 0.18) % 2 === 1 ? b : a; // 줄무늬
    col.set([t.r, t.g, t.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// ── 썰매(꾸미기). y: 수달이 올라앉는 높이
export const SLEDS = [
  { id: 'belly', name: '맨배', price: 0, line: '썰매 없이 배로 슝!' },
  { id: 'sack', name: '비료 포대', price: 400, line: '동네 언덕의 전설' },
  { id: 'basin', name: '빨간 대야', price: 900, line: '빙글빙글 잘 돌아요' },
  { id: 'wood', name: '나무 썰매', price: 1500, line: '할아버지가 만든 썰매' },
  { id: 'donut', name: '도넛 튜브', price: 2400, line: '말랑말랑 분홍 튜브' },
  { id: 'leaf', name: '연잎', price: 3400, line: '호수에서 주운 큰 잎' },
  { id: 'tray', name: '은쟁반', price: 4600, line: '반짝반짝 빠른 쟁반' },
  { id: 'melon', name: '수박 썰매', price: 6000, line: '여름을 기다리며' },
  { id: 'clam', name: '황금 조개', pearls: 30, line: '진주 30개를 모으면' },
  { id: 'aurora', name: '오로라 보드', pearls: 60, line: '진주 60개, 모두 모으면' },
];
export function sledModel(id) {
  switch (id) {
    case 'sack': return { y: 0.12, ...model({ base: [
      part(B(0.95, 0.12, 1.75), '#f3f1e6', { y: 0.06, jitter: 0.06 }),
      part(B(0.97, 0.125, 0.3), '#3fa35a', { y: 0.065, z: -0.2 }),
      part(B(0.97, 0.125, 0.08), '#e0c040', { y: 0.065, z: 0.05 }),
      part(S(0.12, 8, 6), '#e7e3d2', { x: -0.45, y: 0.08, z: 0.85, sy: 0.5 }),
      part(S(0.12, 8, 6), '#e7e3d2', { x: 0.45, y: 0.08, z: 0.85, sy: 0.5 }),
    ] }) };
    case 'basin': return { y: 0.2, ...model({ base: [
      part(C(0.78, 0.6, 0.22, 20), '#ff3d3d', { y: 0.11, sz: 1.25, top: '#ff7066', from: 0, to: 0.22 }),
      part(T(0.76, 0.05, 6, 24), '#d92b2b', { y: 0.22, rx: Math.PI / 2, sy: 1.25 }),
    ] }) };
    case 'wood': return { y: 0.3, ...model({ base: [
      part(B(0.9, 0.07, 1.6), '#c7854b', { y: 0.27, jitter: 0.08 }),
      part(B(0.08, 0.06, 1.7), '#8c5a2e', { x: -0.38, y: 0.32 }),
      part(B(0.08, 0.06, 1.7), '#8c5a2e', { x: 0.38, y: 0.32 }),
      part(B(0.06, 0.22, 0.06), '#8c5a2e', { x: -0.38, y: 0.13, z: -0.55 }),
      part(B(0.06, 0.22, 0.06), '#8c5a2e', { x: 0.38, y: 0.13, z: -0.55 }),
      part(B(0.06, 0.22, 0.06), '#8c5a2e', { x: -0.38, y: 0.13, z: 0.55 }),
      part(B(0.06, 0.22, 0.06), '#8c5a2e', { x: 0.38, y: 0.13, z: 0.55 }),
      part(B(0.07, 0.05, 1.9), '#6a6f78', { x: -0.38, y: 0.025, z: -0.05 }),
      part(B(0.07, 0.05, 1.9), '#6a6f78', { x: 0.38, y: 0.025, z: -0.05 }),
      part(new THREE.TorusGeometry(0.16, 0.035, 6, 10, Math.PI), '#6a6f78', { x: -0.38, y: 0.17, z: -1.0, ry: Math.PI / 2 }),
      part(new THREE.TorusGeometry(0.16, 0.035, 6, 10, Math.PI), '#6a6f78', { x: 0.38, y: 0.17, z: -1.0, ry: Math.PI / 2 }),
    ] }) };
    case 'donut': {
      const base = [part(T(0.6, 0.3, 12, 24), '#ff8fc7', { y: 0.3, rx: Math.PI / 2, top: '#ffb3d9', from: 0.3, to: 0.6 })];
      const cols = ['#ffffff', '#ffe14d', '#59d0ff', '#7cff8f'];
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * Math.PI * 2;
        base.push(part(B(0.12, 0.03, 0.03), cols[k % 4], { x: Math.cos(a) * 0.6, y: 0.58, z: Math.sin(a) * 0.6, ry: a * 2.3 }));
      }
      return { y: 0.42, ...model({ base }) };
    }
    case 'leaf': return { y: 0.08, ...model({ base: [
      part(C(0.95, 0.95, 0.06, 18), '#4fbf5a', { y: 0.04, sz: 1.2, top: '#7fdc79', from: 0.0, to: 0.08 }),
      part(B(0.04, 0.07, 1.9), '#3a9a47', { y: 0.07 }),
      part(B(1.4, 0.07, 0.03), '#3a9a47', { y: 0.07, ry: 0.6 }),
      part(B(1.4, 0.07, 0.03), '#3a9a47', { y: 0.07, ry: -0.6 }),
    ] }) };
    case 'tray': return { y: 0.08, ...model({ base: [
      part(C(0.85, 0.8, 0.06, 24), '#dfe6ef', { y: 0.03, sz: 1.2, top: '#ffffff', from: 0, to: 0.06 }),
      part(T(0.85, 0.04, 6, 28), '#b9c4d2', { y: 0.07, rx: Math.PI / 2, sy: 1.2 }),
    ] }) };
    case 'melon': return { y: 0.22, ...model({ base: [
      part(new THREE.SphereGeometry(0.75, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#2f9a46', { y: 0.32, sz: 1.3, sy: 0.42, top: '#5cc25e', from: 0, to: 0.3 }),
      part(C(0.72, 0.72, 0.04, 22), '#ff5a6a', { y: 0.31, sz: 1.3 }),
      ...Array.from({ length: 9 }, (_, k) => part(S(0.035, 6, 4), '#1d1d1d', { x: Math.cos(k * 2.1) * 0.45, y: 0.335, z: Math.sin(k * 2.1) * 0.6, sy: 0.5 })),
    ] }) };
    case 'clam': {
      const base = [];
      for (let k = 0; k < 9; k++) {
        const a = -0.95 + (k / 8) * 1.9;
        base.push(part(C(0.07, 0.14, 1.5, 6), k % 2 ? '#ffd257' : '#ffb931', { x: Math.sin(a) * 0.38, y: 0.1, z: 0.05 + (1 - Math.cos(a)) * 0.3, rx: Math.PI / 2, ry: -a * 0.55, sx: 1.6, sz: 0.55 }));
      }
      base.push(part(B(0.5, 0.12, 0.22), '#e09a1a', { y: 0.08, z: 0.8 }));
      return { y: 0.2, ...model({ base, glow: [part(S(0.08, 8, 6), '#ffffff', { y: 0.2, z: -0.7 })] }) };
    }
    case 'aurora': return { y: 0.12, ...model({
      base: [part(B(0.82, 0.08, 1.9), '#1f2f6b', { y: 0.06 })],
      glow: [
        part(B(0.84, 0.03, 1.5), '#45ffc1', { y: 0.11, z: -0.15, top: '#9b6bff', from: 0.1, to: 0.12 }),
        part(B(0.86, 0.04, 0.12), '#ffffff', { y: 0.1, z: 0.9 }),
        part(B(0.86, 0.04, 0.12), '#ff7af0', { y: 0.1, z: -0.92 }),
      ],
    }) };
    default: return { y: 0.0, base: null, glow: null, ice: null }; // 맨배
  }
}

// ── 장애물(시뮬레이션 OBST와 같은 크기)
export function obstacleModel(kind, opts = {}) {
  switch (kind) {
    case 'tree': return model({ base: [
      part(C(0.18, 0.24, 1.2, 7), '#7a4e2d', { y: 0.6 }),
      part(K(1.25, 2.2, 8), '#2f7d57', { y: 2.0, flat: true, jitter: 0.1 }),
      part(K(1.0, 1.9, 8), '#358a60', { y: 3.3, flat: true, jitter: 0.1 }),
      part(K(0.72, 1.7, 8), '#3d9768', { y: 4.6, flat: true, jitter: 0.1 }),
      part(K(0.92, 0.5, 8), '#ffffff', { y: 2.75, flat: true }),
      part(K(0.7, 0.45, 8), '#ffffff', { y: 3.95, flat: true }),
      part(K(0.42, 0.6, 8), '#ffffff', { y: 5.3, flat: true }),
    ] });
    case 'rock': return model({ base: [
      part(D(1.05), '#7f8aa0', { y: 0.55, sy: 0.7, sz: 0.9, flat: true, jitter: 0.14 }),
      part(D(0.8), '#ffffff', { y: 0.92, sy: 0.4, sz: 0.85, flat: true, jitter: 0.05 }),
    ] });
    case 'snowman': return model({ base: [
      part(S(0.72, 14, 10), '#ffffff', { y: 0.62 }),
      part(S(0.52, 14, 10), '#ffffff', { y: 1.42 }),
      part(S(0.38, 14, 10), '#ffffff', { y: 1.98 }),
      part(K(0.08, 0.42, 8), '#ff8a1f', { y: 1.98, z: -0.5, rx: -Math.PI / 2 }),
      part(S(0.05), '#222222', { x: -0.14, y: 2.1, z: -0.33 }),
      part(S(0.05), '#222222', { x: 0.14, y: 2.1, z: -0.33 }),
      part(S(0.06), '#222222', { y: 1.55, z: -0.5 }),
      part(S(0.06), '#222222', { y: 1.3, z: -0.52 }),
      part(C(0.03, 0.03, 0.9, 5), '#6b4425', { x: -0.7, y: 1.6, rz: 1.0 }),
      part(C(0.03, 0.03, 0.9, 5), '#6b4425', { x: 0.7, y: 1.6, rz: -1.0 }),
      part(C(0.3, 0.32, 0.36, 12), '#3b4cc0', { y: 2.36 }),
      part(C(0.45, 0.45, 0.05, 14), '#3b4cc0', { y: 2.2 }),
      part(T(0.4, 0.07, 6, 16), '#ff4b4b', { y: 1.72, rx: Math.PI / 2 }),
    ] });
    case 'log': return model({ base: [
      part(C(0.42, 0.42, 5.0, 12), '#8b5a32', { y: 0.42, rz: Math.PI / 2, jitter: 0.06 }),
      part(C(0.36, 0.36, 5.02, 12), '#e2b98a', { y: 0.42, rz: Math.PI / 2, sx: 0.999 }),
      part(B(4.6, 0.14, 0.5), '#ffffff', { y: 0.86 }),
    ] });
    case 'crate': return model({ base: [
      part(B(1.5, 1.5, 1.5), '#c98c4f', { y: 0.75, jitter: 0.06 }),
      part(B(1.56, 0.16, 1.56), '#8f5a2c', { y: 0.12 }),
      part(B(1.56, 0.16, 1.56), '#8f5a2c', { y: 1.38 }),
      part(B(1.4, 0.12, 0.12), '#8f5a2c', { y: 0.75, z: -0.77, rz: 0.78 }),
      part(B(1.52, 0.1, 1.52), '#ffffff', { y: 1.52 }),
    ] });
    case 'hay': return model({ base: [
      part(C(0.75, 0.75, 1.8, 14), '#f0c74a', { y: 0.75, rz: Math.PI / 2, jitter: 0.12 }),
      part(T(0.75, 0.04, 5, 16), '#b8862a', { x: -0.45, y: 0.75, ry: Math.PI / 2 }),
      part(T(0.75, 0.04, 5, 16), '#b8862a', { x: 0.45, y: 0.75, ry: Math.PI / 2 }),
    ] });
    case 'hut': return model({ base: [
      part(B(3.2, 2.2, 2.8), '#b86b3c', { y: 1.1, jitter: 0.05 }),
      part(K(2.6, 1.6, 4), '#8c3b2a', { y: 3.0, ry: Math.PI / 4, sx: 1.05, sz: 0.95, flat: true }),
      part(K(2.62, 0.5, 4), '#ffffff', { y: 3.6, ry: Math.PI / 4, flat: true }),
      part(B(0.8, 1.3, 0.08), '#5b3522', { y: 0.65, z: -1.42 }),
    ], glow: [part(B(0.6, 0.5, 0.06), '#ffd27a', { x: 1.0, y: 1.4, z: -1.42 })] });
    case 'hole': return model({ base: [
      part(C(1.3, 1.3, 0.04, 20), '#173f66', { y: 0.01, top: '#1f5d8f', from: 0, to: 0.04 }),
      part(T(1.32, 0.12, 6, 22), '#e8f7ff', { y: 0.04, rx: Math.PI / 2, sy: 1, jitter: 0.05 }),
    ] });
    case 'iceblock': return model({ ice: [
      part(B(1.8, 1.6, 1.6), '#9fe3ff', { y: 0.8, flat: true }),
    ], base: [part(B(1.82, 0.18, 1.62), '#ffffff', { y: 1.62 })] });
    case 'chimney': return model({ base: [
      part(B(1.3, 2.4, 1.3), '#b5523a', { y: 1.2, jitter: 0.08 }),
      part(B(1.5, 0.25, 1.5), '#7b3526', { y: 2.45 }),
      part(B(1.52, 0.14, 1.52), '#ffffff', { y: 2.62 }),
    ] });
    case 'tank': return model({ base: [
      part(C(1.3, 1.3, 2.2, 14), '#8fa7b8', { y: 1.9, jitter: 0.05 }),
      part(K(1.4, 0.7, 14), '#5d7686', { y: 3.35 }),
      part(C(0.1, 0.1, 0.9, 6), '#4b5965', { x: -0.9, y: 0.45, z: -0.9 }),
      part(C(0.1, 0.1, 0.9, 6), '#4b5965', { x: 0.9, y: 0.45, z: -0.9 }),
      part(C(0.1, 0.1, 0.9, 6), '#4b5965', { x: -0.9, y: 0.45, z: 0.9 }),
      part(C(0.1, 0.1, 0.9, 6), '#4b5965', { x: 0.9, y: 0.45, z: 0.9 }),
    ] });
    case 'vent': return model({ base: [
      part(C(0.32, 0.36, 1.1, 10), '#a0a9b4', { y: 0.55 }),
      part(C(0.45, 0.42, 0.22, 10), '#6d7782', { y: 1.18 }),
    ] });
    case 'pile': return model({ base: [
      part(S(1.0, 12, 8), '#ffffff', { y: 0.1, sy: 0.95, sz: 0.9, jitter: 0.05 }),
      part(S(0.6, 10, 8), '#f2f7ff', { x: 0.4, y: 0.5, z: 0.2 }),
    ] });
    case 'crystal': return model({ ice: [
      part(O(0.7), '#7fe8ff', { y: 1.4, sy: 2.0, flat: true }),
      part(O(0.45), '#c79bff', { x: 0.45, y: 0.8, rz: -0.4, sy: 1.8, flat: true }),
      part(O(0.4), '#8fffd9', { x: -0.45, y: 0.7, rz: 0.5, sy: 1.6, flat: true }),
    ], glow: [part(O(0.3), '#e8fbff', { y: 1.4, sy: 2.0 })] });
    case 'lantern': return model({ base: [
      part(C(0.08, 0.1, 2.6, 6), '#3a3346', { y: 1.3 }),
      part(B(0.5, 0.08, 0.5), '#3a3346', { y: 2.62 }),
      part(K(0.38, 0.35, 4), '#3a3346', { y: 3.3, ry: Math.PI / 4 }),
    ], glow: [part(B(0.36, 0.5, 0.36), '#ffcf6b', { y: 2.9 })] });
    case 'snowball': return model({ base: [
      part(I(1.15, 1), '#ffffff', { y: 1.15, flat: true, jitter: 0.08 }),
      part(D(0.25), '#8a7a6a', { x: 0.7, y: 1.6, z: -0.6, flat: true }),
      part(C(0.05, 0.05, 0.8, 5), '#6b4425', { x: -0.6, y: 1.9, z: 0.3, rz: 0.8 }),
    ] });
    case 'fence': return model({ base: [
      ...[-1.8, -0.6, 0.6, 1.8].map((x) => part(B(0.18, 1.2, 0.18), '#9b6a3e', { x, y: 0.6 })),
      part(B(4.0, 0.16, 0.12), '#c08a52', { y: 0.95 }),
      part(B(4.0, 0.16, 0.12), '#c08a52', { y: 0.5 }),
      part(B(4.0, 0.08, 0.2), '#ffffff', { y: 1.07 }),
    ] });
    case 'divider': {
      // 길이(2l)에 맞춰 늘인다: 단위 길이 모델을 sz로 늘이므로 무늬는 넣지 않는다
      return model({ base: [
        part(B(1.1, 1.9, 1), '#e4eefc', { y: 0.95, top: '#ffffff', from: 0, to: 1.9 }),
        part(B(1.2, 0.22, 1), '#ff6b5a', { y: 1.95 }),
      ] });
    }
    default: return model({ base: [part(B(1, 1, 1), '#ff00ff', { y: 0.5 })] });
  }
}

// ── 줍는 것
// 조개: 부채꼴 가리비(위로 서서 빙글)
export function shellModel() {
  const base = [];
  for (let k = 0; k < 7; k++) {
    const a = -0.9 + (k / 6) * 1.8;
    base.push(part(C(0.04, 0.1, 0.62, 6), k % 2 ? '#ffb38a' : '#ff9c73', { x: Math.sin(a) * 0.22, y: 0.36 + Math.cos(a) * 0.04, rz: -a * 0.9, sz: 0.4 }));
  }
  base.push(part(B(0.2, 0.12, 0.06), '#f27a55', { y: 0.06 }));
  return model({ base, glow: [part(S(0.06, 8, 6), '#fff4e0', { y: 0.52, z: -0.05 })] });
}
export function fishModel() {
  return model({ base: [
    part(S(0.42, 14, 10), '#3aa6ff', { sx: 0.45, sy: 0.7, sz: 1.2, top: '#9bdcff', from: -0.2, to: 0.3 }),
    part(K(0.32, 0.45, 4), '#ff8a3d', { z: 0.62, rx: Math.PI / 2, sx: 0.3 }),
    part(K(0.14, 0.3, 4), '#ff8a3d', { y: 0.3, z: 0.05, sx: 0.3 }),
    part(S(0.06, 8, 6), '#ffffff', { x: -0.13, y: 0.08, z: -0.3 }),
    part(S(0.06, 8, 6), '#ffffff', { x: 0.13, y: 0.08, z: -0.3 }),
    part(S(0.035, 8, 6), '#111111', { x: -0.16, y: 0.09, z: -0.32 }),
    part(S(0.035, 8, 6), '#111111', { x: 0.16, y: 0.09, z: -0.32 }),
  ] });
}
export function pearlModel() {
  return model({
    base: [part(S(0.42, 20, 14), '#f7f2ff', { top: '#ffffff', from: -0.4, to: 0.4 })],
    glow: [part(T(0.7, 0.05, 6, 28), '#ffe9a8', {})],
  });
}

// ── 풍경(길 밖). 키가 커서 멀리서도 보인다
export function decorModel(kind) {
  switch (kind) {
    case 'pine': return obstacleModel('tree');
    case 'pineS': return model({ base: [
      part(C(0.12, 0.16, 0.8, 6), '#7a4e2d', { y: 0.4 }),
      part(K(0.9, 1.6, 7), '#2b7350', { y: 1.4, flat: true, jitter: 0.1 }),
      part(K(0.6, 1.3, 7), '#33845c', { y: 2.3, flat: true, jitter: 0.1 }),
      part(K(0.55, 0.35, 7), '#ffffff', { y: 2.0, flat: true }),
      part(K(0.3, 0.5, 7), '#ffffff', { y: 3.0, flat: true }),
    ] });
    case 'mound': return model({ base: [part(S(2.2, 12, 8), '#f4f8ff', { y: -0.6, sy: 0.55, jitter: 0.04 })] });
    case 'boulder': return obstacleModel('rock');
    case 'cabin': return model({ base: [
      part(B(4.2, 2.8, 3.6), '#a85f34', { y: 1.4, jitter: 0.06 }),
      part(K(3.4, 2.0, 4), '#7c3324', { y: 3.8, ry: Math.PI / 4, sz: 0.9, flat: true }),
      part(K(3.42, 0.6, 4), '#ffffff', { y: 4.6, ry: Math.PI / 4, sz: 0.9, flat: true }),
      part(B(0.7, 1.6, 0.7), '#6d6d6d', { x: 1.0, y: 4.4 }),
    ], glow: [
      part(B(0.8, 0.7, 0.06), '#ffd27a', { x: -1.0, y: 1.6, z: -1.82 }),
      part(B(0.8, 0.7, 0.06), '#ffd27a', { x: 1.0, y: 1.6, z: -1.82 }),
    ] });
    case 'flag': return model({ base: [
      part(C(0.06, 0.06, 2.6, 6), '#e8e8e8', { y: 1.3 }),
      part(B(0.05, 0.6, 0.9), '#ff4b4b', { y: 2.3, z: 0.45 }),
    ] });
    case 'fishHut': return model({ base: [
      part(B(2.0, 1.8, 2.0), '#3f7fd0', { y: 0.9, jitter: 0.06 }),
      part(K(1.65, 0.9, 4), '#ff5a4f', { y: 2.25, ry: Math.PI / 4, flat: true }),
      part(B(0.6, 1.1, 0.06), '#24508a', { y: 0.55, z: -1.02 }),
    ] });
    case 'floe': return model({ base: [part(C(2.4, 2.6, 0.5, 7), '#eaf8ff', { y: 0.0, flat: true, jitter: 0.08 })] });
    case 'house': return model({ base: [
      part(B(6, 6, 6), '#e9c9a0', { y: 3, jitter: 0.08 }),
      part(K(4.6, 2.6, 4), '#b84c34', { y: 7.3, ry: Math.PI / 4, flat: true }),
      part(K(4.62, 0.8, 4), '#ffffff', { y: 8.1, ry: Math.PI / 4, flat: true }),
      part(B(0.9, 2.2, 0.9), '#9c4433', { x: 1.6, y: 8.2 }),
    ], glow: [
      part(B(1.0, 1.2, 0.06), '#ffcf6e', { x: -1.6, y: 4.0, z: -3.03 }),
      part(B(1.0, 1.2, 0.06), '#ffcf6e', { x: 1.6, y: 4.0, z: -3.03 }),
      part(B(1.0, 1.2, 0.06), '#ffcf6e', { x: -1.6, y: 1.6, z: -3.03 }),
    ] });
    case 'spire': return model({ base: [
      part(B(4, 12, 4), '#efe3cf', { y: 6, jitter: 0.05 }),
      part(K(3.2, 7, 4), '#5c6fb3', { y: 15.5, ry: Math.PI / 4, flat: true }),
      part(C(0.08, 0.08, 1.6, 4), '#ffd23f', { y: 19.6 }),
    ], glow: [part(C(0.9, 0.9, 0.1, 16), '#fff3c4', { y: 9.5, z: -2.03, rx: Math.PI / 2 })] });
    case 'lamp': return obstacleModel('lantern');
    case 'crystalBig': return model({ ice: [
      part(O(1.6), '#7fe8ff', { y: 3.2, sy: 2.2, flat: true }),
      part(O(1.1), '#c79bff', { x: 1.3, y: 1.8, rz: -0.5, sy: 1.9, flat: true }),
      part(O(0.9), '#8fffd9', { x: -1.2, y: 1.4, rz: 0.5, sy: 1.6, flat: true }),
    ], glow: [part(O(0.6), '#e8fbff', { y: 3.2, sy: 2.2 })] });
    case 'snowPine': return model({ base: [
      part(C(0.14, 0.2, 1.0, 6), '#6a4a3a', { y: 0.5 }),
      part(K(1.1, 2.4, 7), '#e9f1ff', { y: 1.9, flat: true, jitter: 0.06 }),
      part(K(0.75, 1.9, 7), '#f6faff', { y: 3.2, flat: true, jitter: 0.06 }),
    ] });
    default: return model({ base: [part(B(1, 1, 1), '#ff00ff', { y: 0.5 })] });
  }
}

// 결승 문(아치): 길 폭 w에 맞춘다
export function archModel(w) {
  const hw = w / 2 + 0.6;
  return model({ base: [
    part(C(0.35, 0.4, 6.5, 10), '#ff5a4f', { x: -hw, y: 3.25, top: '#ff8a6a', from: 0, to: 6.5 }),
    part(C(0.35, 0.4, 6.5, 10), '#3aa6ff', { x: hw, y: 3.25, top: '#7ccaff', from: 0, to: 6.5 }),
    part(S(0.55, 12, 9), '#ffd23f', { x: -hw, y: 6.7 }),
    part(S(0.55, 12, 9), '#ffd23f', { x: hw, y: 6.7 }),
  ] });
}
