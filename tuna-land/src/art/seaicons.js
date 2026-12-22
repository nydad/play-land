// 바다에서 고르는 것의 표: 둥근 판 위에 도톰한 그림 하나. 폰에서 40칸 떨어져 봐도 읽히게 꼴은 크고 색은 둘셋만 쓴다.
// 판은 +z를 본다(반지름 0.8). 카메라 쪽으로 돌리고 눕히는 일은 셰이더가 한다(toy.js iconTurn).
import * as THREE from 'three';
import { ball, cyl, chamfer, slab, turn, tube, mix, smooth } from './toy.js';

const WHITE = '#fffaf0';
const CREAM = '#ffe9c4';
const GOLD = '#ffc53a';
const STEEL = '#e4eef6';
const STEEL_DARK = '#8fa6bd';
const WOOD = '#b8703f';
const RED = '#e2503f';
const NAVY = '#26406e';
const ICE = '#bdeeff';
const ROPE = '#f3dfae';
const ROPE_DARK = '#c79a55';

// 그림이 놓이는 판 앞면의 높이
const FACE = 0.1;

// 작살 하나: 가운데가 0, 촉이 위. 판 위에 비스듬히 놓는다
function harpoon(k, x, y, rot, s = 1) {
  const m = new THREE.Matrix4().makeRotationZ(rot).setPosition(x, y, FACE + 0.1);
  m.scale(new THREE.Vector3(s, s, s));
  k.with({ after: m }, () => {
    k.add(cyl(0.05, 0.05, 0.8, 7), WOOD, { at: [0, -0.12, 0] });
    k.add(slab([[0, 0.34], [0.2, -0.02], [0.07, 0.03], [0.07, -0.08], [-0.07, -0.08], [-0.07, 0.03], [-0.2, -0.02]], 0.12, 0.03, 1), STEEL, { at: [0, 0.28, 0], rough: 0.3 });
    k.add(cyl(0.075, 0.075, 0.1, 8), RED, { at: [0, 0.13, 0] });
    k.add(new THREE.TorusGeometry(0.08, 0.03, 5, 10), GOLD, { at: [0, -0.55, 0] });
  });
}
// 더하기표
const plus = (k, x, y, color) => {
  k.add(chamfer(0.46, 0.16, 0.14, 0.03), color, { at: [x, y, FACE + 0.12] });
  k.add(chamfer(0.16, 0.46, 0.14, 0.03), color, { at: [x, y, FACE + 0.12] });
};
// 밧줄 고리(그물)
const loop = (k, r, tubeR, color, z = FACE + 0.07, n = 18) => k.add(new THREE.TorusGeometry(r, tubeR, 6, n), (p) => (Math.sin(Math.atan2(p.y, p.x) * 12) > 0 ? color : ROPE_DARK), { at: [0, 0, z] });

const DRAW = {
  // 작살 하나 더
  more(k) {
    harpoon(k, -0.14, 0.03, 0.3, 1.24);
    plus(k, 0.32, -0.22, '#ffe27a');
  },
  // 빠른 작살
  rapid(k) {
    harpoon(k, 0.12, 0.06, -0.6, 1.14);
    for (const [x, y] of [[-0.4, 0.12], [-0.24, -0.16], [-0.06, -0.42]]) k.add(chamfer(0.34, 0.085, 0.09, 0.02), WHITE, { at: [x, y, FACE + 0.05], rot: [0, 0, 0.97] });
  },
  // 모래시계
  sand(k) {
    const z = FACE + 0.16;
    k.add(turn([[0.2, -0.36], [0.27, -0.3], [0.26, -0.18], [0.07, 0], [0.26, 0.18], [0.27, 0.3], [0.2, 0.36]], 12), (p) => (p.y < -0.1 || (p.y > 0.04 && p.y < 0.2) ? GOLD : '#e9f8ff'), { at: [0, 0, z], rough: 0.25 });
    for (const s of [-1, 1]) k.add(cyl(0.33, 0.33, 0.11, 12), WOOD, { at: [0, s * 0.42, z] });
    for (const s of [-1, 1]) k.add(cyl(0.035, 0.035, 0.8, 6), WOOD, { at: [s * 0.29, 0, z + 0.02] });
  },
  // 긴 그물: 둥글게 사린 밧줄과 찌
  net(k) {
    loop(k, 0.43, 0.085, ROPE, FACE + 0.06, 22);
    loop(k, 0.25, 0.08, ROPE, FACE + 0.12, 16);
    k.add(tube([[0.42, -0.1, FACE + 0.08], [0.5, -0.32, FACE + 0.1], [0.3, -0.5, FACE + 0.14]], 0.07, 6, 6), ROPE);
    k.add(ball(0.13, 9, 6), (p) => (p.y > -0.5 ? WHITE : RED), { at: [0.24, -0.5, FACE + 0.18] });
  },
  // 빠른 배
  swift(k) {
    const z = FACE + 0.08;
    k.add(slab([[-0.3, -0.12], [0.5, -0.12], [0.44, -0.24, 0.26, -0.38], [-0.16, -0.38]], 0.16, 0.03, 4), (p) => (p.y > -0.2 ? CREAM : RED), { at: [0.03, 0, z] });
    k.add(slab([[0.02, 0.5], [0.46, -0.06], [0.02, -0.06]], 0.1, 0.03, 2), WHITE, { at: [0.05, 0, z] });
    k.add(slab([[0, 0.4], [0, -0.06], [-0.26, -0.06]], 0.1, 0.03, 2), GOLD, { at: [0, 0, z] });
    for (const [y, l] of [[0.18, 0.26], [-0.02, 0.2], [-0.26, 0.24]]) k.add(chamfer(l, 0.075, 0.08, 0.02), WHITE, { at: [-0.5, y, FACE + 0.04] });
  },
  // 번개 그물
  bolt(k) {
    loop(k, 0.47, 0.075, ROPE, FACE + 0.05, 22);
    k.add(slab([[0.12, 0.5], [-0.28, -0.08], [-0.04, -0.08], [-0.14, -0.5], [0.28, 0.12], [0.04, 0.12]], 0.16, 0.03, 1), '#ffd92e', { at: [0, 0, FACE + 0.12], glow: 0.25 });
  },
  // 미끼 통: 통에서 물고기가 고개를 내민다
  bait(k) {
    const z = FACE + 0.16;
    k.add(turn([[0.2, -0.44], [0.25, -0.44], [0.34, 0.02], [0.36, 0.06], [0.3, 0.06]], 12), (p) => (Math.abs(p.y + 0.22) < 0.09 ? WHITE : '#4b8fd6'), { at: [0, 0, z], scale: [1, 1, 0.75] });
    k.add(ball(0.2, 10, 8), (p, n) => (n.x < -0.25 ? '#f4f8fc' : '#5b86c4'), { at: [-0.02, 0.2, z], rot: [0, 0, 0.35], scale: [0.72, 1.35, 0.7] });
    k.add(ball(0.05, 7, 5), NAVY, { at: [-0.1, 0.32, z + 0.13] });
    k.add(slab([[0, 0], [0.2, 0.16], [0.16, 0], [0.2, -0.16]], 0.06, 0.02, 1), '#ffd23a', { at: [0.18, 0.18, z], rot: [0, 0, 0.9] });
  },
  // 얼음 방패
  shield(k) {
    k.add(slab([[-0.42, 0.42], [0, 0.54, 0.42, 0.42], [0.46, -0.14, 0, -0.52], [-0.46, -0.14, -0.42, 0.42]], 0.12, 0.05, 6), (p) => mix('#6cc6f2', ICE, smooth(-0.5, 0.5, p.y)), { at: [0, 0, FACE + 0.07], rough: 0.2 });
    for (let i = 0; i < 3; i++) k.add(chamfer(0.56, 0.075, 0.09, 0.02), WHITE, { at: [0, 0.04, FACE + 0.17], rot: [0, 0, (i * Math.PI) / 3 + Math.PI / 2], glow: 0.15 });
  },
  // 쌍작살
  twin(k) {
    harpoon(k, -0.2, 0, 0.16, 1);
    harpoon(k, 0.2, 0, -0.16, 1);
  },
  // 잰 키: 배 모는 키
  helm(k) {
    const z = FACE + 0.1;
    k.add(new THREE.TorusGeometry(0.32, 0.07, 6, 20), WOOD, { at: [0, 0, z] });
    for (let i = 0; i < 4; i++) k.add(cyl(0.042, 0.042, 1.04, 6), CREAM, { at: [0, 0, z], rot: [0, 0, (i * Math.PI) / 4 + 0.2] });
    k.add(cyl(0.12, 0.14, 0.14, 10), GOLD, { at: [0, 0, z + 0.04], rot: [Math.PI / 2, 0, 0] });
  },
  // 얼음 뱃머리: 얼음을 가르는 쇠 코
  prow(k) {
    const z = FACE + 0.1;
    k.add(slab([[-0.08, 0.5], [0.34, -0.4], [0, -0.26], [-0.5, -0.4]], 0.2, 0.05, 2), (p) => (p.x > -0.06 ? STEEL : STEEL_DARK), { at: [0.04, 0.02, z], rough: 0.3 });
    for (const [x, y, s, r] of [[-0.46, 0.26, 0.24, 0.3], [0.42, 0.3, 0.28, -0.4], [0.54, -0.06, 0.18, 0.2], [-0.56, -0.06, 0.16, 0.7]]) k.add(chamfer(s, s, 0.16, 0.05), ICE, { at: [x, y, FACE + 0.06], rot: [0, 0, r], rough: 0.2 });
  },
  // 물살 돛: 줄무늬 돛
  sail(k) {
    const z = FACE + 0.08;
    k.add(cyl(0.05, 0.05, 1.08, 7), WOOD, { at: [-0.26, 0, z] });
    for (let i = 0; i < 5; i++) {
      const y0 = -0.34 + i * 0.165;
      const w = (y) => 0.66 * Math.sqrt(1 - ((y + 0.34) / 0.88) ** 2);
      k.add(slab([[-0.22, y0], [-0.22 + w(y0), y0], [-0.22 + w(y0 + 0.165), y0 + 0.165], [-0.22, y0 + 0.165]], 0.1, 0.012, 1), i % 2 ? WHITE : RED, { at: [0.02, 0, z + 0.02] });
    }
  },
};

// 표 판(테 + 바탕)과 고른 그림들을 모은다. 그림은 keys 차례대로 종류 1, 2, …이고 이름이 묶음(tag)이다
// 바탕은 인스턴스 색으로 물든다(mod 3). gold: 오래 남는 것은 금테. size: 판의 크기 배수
export function addMedal(kit, keys, { gold = false, size = 1 } = {}) {
  const from = kit.parts.length;
  kit.with({ mod: 1 }, () => {
    kit.add(new THREE.TorusGeometry(0.76, 0.09, 6, 26), gold ? GOLD : WHITE, { rough: 0.35, glow: 0.12 });
    kit.add(cyl(0.76, 0.76, 0.12, 26), WHITE, { rot: [Math.PI / 2, 0, 0], mod: 3, glow: 0.2 });
    keys.forEach((key, i) => kit.with({ id: i + 1, tag: key }, () => DRAW[key](kit)));
  });
  for (const p of kit.parts.slice(from)) p.geo.scale(size, size, size);
  return kit;
}
