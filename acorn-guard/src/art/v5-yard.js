// 5.2.0 남는 것의 모습 (docs/V5-GROWTH.md §2.2, §3): 공방에서 만든 만큼 커지는 곳간의 다섯 단계와, 더 버티기의 기록이 걸리는 팻말.
//   dressBarn(root, house, step)   v5-faces.js buildBarnV5가 부른다. 1 울타리, 2 화분과 등, 3 다락, 4 풍향계, 5 금빛 지붕 장식. 앞의 것은 남는다.
//                                  움직이는 것의 이름을 돌려준다 { vane }.
//   makeClimbSign(n)               10, 15, 20, 25를 넘긴 곳간 옆의 팻말. 넘길 때마다 크고 튼튼해진다. update({ t, pop })
// 길은 북, 동, 서에서 온다 (data/v5/maps.js). 남쪽 마당과 네 모퉁이만 쓴다. 곳간은 판에서 .82배로 선다.
import { TAU, FORGE, MAT, sides, group, joint, bake, seatOnGround } from './geo.js';
import { instance, pack } from './rig.js';
import { C, lift, block, beam, drum, pole, plate, limb, band, shard, spun } from './evolved-kit.js';

const I = FORGE.iron, S = FORGE.stone, GILT = '#e2b252', GILT_DARK = '#a9772f';
export const BARN_STEP_MAX = 5, SIGN_STEPS = Object.freeze([10, 15, 20, 25]);
const wave = n => { const v = Math.sin(n * 91.7 + 12.3) * 43758.5453; return v - Math.floor(v); };

// ---- 1 울타리 ----
// 앞마당의 두 활과 뒤 모퉁이의 둘. 가운데 문은 비워 둔다. 말뚝은 짧고 굵고 끝을 깎았다.
const RUNS = [[0.42, 1.16], [-1.16, -0.42], [2.08, 2.7], [-2.7, -2.08]], FENCE = 4.62;
function fence(root) {
  RUNS.forEach(([from, to], k) => {
    const n = Math.round((to - from) * FENCE / 0.62), at = i => from + (to - from) * i / n, spot = (a, y, r = FENCE) => [r * Math.sin(a), y, r * Math.cos(a)];
    for (let i = 0; i <= n; i++) {
      const id = k * 17 + i, a = at(i), end = i === 0 || i === n, h = (end ? 1.24 : 0.86) + 0.1 * wave(id), g = spun(root, FENCE * Math.sin(a), 0, FENCE * Math.cos(a), a, 0, 0.05 * (wave(id + 5) - 0.5));
      if (end) { block(g, C.oakDark, 0, h / 2 - 0.05, 0, 0.3, h + 0.1, 0.3, { bevel: 0.05, top: [0.94, 0.94] }); drum(g, C.oak, 0, h - 0.02, 0, [[0.24, 0], [0.22, 0.08], [0.02, 0.26]], 6); }
      else plate(g, id % 3 ? '#a98662' : '#94734f', [[-0.13, -0.05], [0.13, -0.05], [0.13, h - 0.12], [0, h + 0.08], [-0.13, h - 0.12]], 0.1, { bevel: 0.02 });
    }
    for (const y of [0.3, 0.66]) for (let i = 0; i < n; i += 2) { const j = Math.min(n, i + 2); beam(root, C.oakDark, spot(at(i), y, FENCE - 0.09), spot(at(j), y, FENCE - 0.09), 0.1, 0.08); }
  });
}
// ---- 2 화분과 등 ----
const PETALS = ['#d8a13a', '#c4602e', '#e7d9b4'];
function pot(root, x, z, k, seed) {
  const g = group(root, x, 0, z); g.scale.setScalar(k);
  drum(g, '#8a5140', 0, 0, 0, [[0.24, 0], [0.36, 0.42], [0.42, 0.42, '#a76a52'], [0.42, 0.54, '#a76a52'], [0.34, 0.54, '#a76a52'], [0.32, 0.46, '#3a2a22']], 9);
  for (let i = 0; i < 6; i++) limb(spun(g, 0, 0.46, 0, i * TAU / 6 + seed), i % 2 ? '#5c6b36' : '#4b5c30', [[0, 0, 0.04, 0.06, 0.03], [0, 0.26, 0.24, 0.12, 0.03], [0, 0.24, 0.46, 0.02, 0.02]], 4);
  for (let i = 0; i < 7; i++) {
    const t = i * 2.39996 + seed, r = i ? 0.26 : 0, h = 0.92 + 0.16 * wave(i + seed * 9), f = spun(g, r * Math.sin(t), h, r * Math.cos(t), t, 0.45 * (i ? 1 : 0));
    pole(g, '#4b5c30', [0.4 * r * Math.sin(t), 0.44, 0.4 * r * Math.cos(t)], [r * Math.sin(t), h, r * Math.cos(t)], 0.022, 0.018, 4);
    const c = PETALS[(i + Math.round(seed)) % 3];
    drum(f, c, 0, -0.02, 0, [[0.05, 0], [0.17, 0.05, c], [0.13, 0.08, lift(c, 1.15)], [0.06, 0.07, '#6b3a20'], [0, 0.11, '#6b3a20']], 7);
  }
}
function lampPost(root, x, z, yaw) {
  const g = spun(root, x, 0, z, yaw);
  drum(g, C.stoneDark, 0, 0, 0, [[0.3, 0], [0.26, 0.16, C.stone], [0.14, 0.2, C.stoneLight]], 7, { mat: S });
  limb(g, C.ironDark, [[0, 0.1, 0, 0.085, 0.085], [0, 1.9, 0, 0.065, 0.065], [0, 2.3, 0.1, 0.055, 0.055], [0, 2.38, 0.36, 0.05, 0.05], [0, 2.24, 0.5, 0.03, 0.03]], 5, [1, 0, 0], I);
  drum(g, C.ironDark, 0, 2.0, 0.5, [[0.26, 0], [0.22, 0.08], [0.03, 0.28]], 6, { mat: I, foot: true }); drum(g, C.ironDark, 0, 1.56, 0.5, [[0.13, 0], [0.19, 0.06], [0.15, 0.08]], 6, { mat: I, foot: true });
  drum(g, '#ffce7a', 0, 1.62, 0.5, [[0.12, 0], [0.16, 0.16], [0.13, 0.38]], 6, { mat: MAT.amber });
}
function garden(root) {
  for (const s of sides) { pot(root, s * 1.16, 3.72, 1.02, s + 1); pot(root, s * 1.86, 5.0, 0.8, s + 3.3); lampPost(root, s * 1.34, 4.92, s * 0.5); }
}
// ---- 3 다락 ----
// 남쪽 지붕에서 나온 박공집: 불 켜진 창, 도르래와 매단 자루.
function loft(house) {
  const g = group(house, 0, 4.72, 1.72), wall = '#8a6448', dark = '#4f2925', shake = ['#6b3329', '#743d2e', '#5a2b26'];
  // 벽과 창틀.
  plate(group(g, 0, 0, 1.36), wall, [[-0.92, -0.62], [0.92, -0.62], [0.92, 0.72], [0, 1.52], [-0.92, 0.72]], 0.16, { bevel: 0.03 });
  for (const s of sides) block(g, C.oakDark, s * 0.86, 0.04, 1.44, 0.2, 1.34, 0.24, { bevel: 0.035 });
  for (let i = 0; i < 4; i++) block(g, i % 2 ? lift(wall, 0.86) : lift(wall, 1.08), 0, -0.48 + i * 0.32, 1.45, 1.6, 0.27, 0.05, { bevel: 0.015 });
  block(g, '#2a1c1a', 0, 0.24, 1.47, 0.84, 1.0, 0.08, { bevel: 0.01 }); block(g, '#ffc875', 0, 0.24, 1.5, 0.7, 0.86, 0.06, { mat: MAT.amber, bevel: 0.01 });
  block(g, C.oakDark, 0, 0.24, 1.56, 0.07, 0.9, 0.05); block(g, C.oakDark, 0, 0.28, 1.56, 0.74, 0.07, 0.05); block(g, C.oak, 0, -0.32, 1.58, 1.06, 0.12, 0.26, { bevel: 0.03 });
  for (const s of sides) block(spun(g, s * 0.62, 0.24, 1.6, -s * 0.55), '#7b3f30', 0, 0, 0, 0.36, 0.96, 0.07, { bevel: 0.02 });
  // 지붕: 양쪽 세 줄의 널.
  for (const s of sides) for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) {
    const u = k / 3, x = s * (1.2 - 1.06 * u), y = 0.52 + 1.06 * u, b = block(g, shake[(i + k) % 3], x, y, 1.42 - i * 0.62, 0.5, 0.11, 0.6, { bevel: 0.03, worn: 1.2 });
    b.rotation.z = -s * 0.78;
  }
  beam(g, dark, [0, 1.66, 1.82], [0, 1.66, -0.6], 0.2, 0.16);
  // 도르래 들보와 도토리 자루.
  beam(g, C.oak, [0, 1.3, 1.2], [0, 1.3, 2.5], 0.18, 0.2); drum(spun(g, 0, 1.12, 2.3, 0, 0, Math.PI / 2), C.iron, 0, -0.06, 0, [[0.16, 0], [0.12, 0.06], [0.16, 0.12]], 8, { mat: I });
  pole(g, C.rope, [0, 1.1, 2.44], [0, 0.14, 2.44], 0.028, 0.028, 4);
  drum(g, '#a08456', 0, -0.5, 2.44, [[0.12, 0], [0.26, 0.12], [0.24, 0.36], [0.08, 0.52], [0.13, 0.64, '#b3986a']], 8);
}
// ---- 4 풍향계 ----
// 꼭대기 등집 위에서 돈다. 꼬리를 세운 다람쥐와 화살.
function weathervane(house) {
  pole(house, C.ironDark, [0, 8.1, 0], [0, 10.1, 0], 0.07, 0.045, 6, I); drum(house, C.brass, 0, 8.72, 0, [[0.08, 0], [0.17, 0.1], [0.08, 0.2]], 7, { mat: I });
  for (let i = 0; i < 4; i++) { const t = i * TAU / 4 + TAU / 8; beam(house, C.ironDark, [0, 9.02, 0], [0.62 * Math.sin(t), 9.02, 0.62 * Math.cos(t)], 0.05, 0.05, { mat: I }); drum(house, C.brass, 0.62 * Math.sin(t), 8.96, 0.62 * Math.cos(t), [[0.05, 0], [0.09, 0.06], [0.05, 0.12]], 5, { mat: I }); }
  const v = joint(house, 'vane', 0, 9.5, 0), m = { mat: I, bevel: 0.02 };
  beam(v, C.brass, [-1.16, 0, 0], [1.2, 0, 0], 0.07, 0.07, { mat: I });
  plate(group(v, 1.2, 0, 0), GILT, [[0, -0.22], [0.52, 0], [0, 0.22], [0.1, 0]], 0.08, m); plate(group(v, -1.16, 0, 0), GILT, [[-0.34, -0.26], [0.08, -0.05], [0.08, 0.05], [-0.34, 0.26], [-0.2, 0]], 0.08, m);
  // 다람쥐: 몸, 머리, 세운 꼬리.
  plate(group(v, 0, 0.04, 0), GILT, [[-0.36, 0], [0.4, 0], [0.42, 0.12], [0.28, 0.2], [0.32, 0.42], [0.5, 0.46], [0.58, 0.58], [0.44, 0.74], [0.38, 0.9], [0.3, 0.74], [0.14, 0.6], [0.0, 0.42], [-0.1, 0.5], [-0.06, 0.8], [-0.2, 1.06], [-0.46, 1.1], [-0.58, 0.9], [-0.44, 0.84], [-0.4, 0.62], [-0.44, 0.3]], 0.1, m);
}
// ---- 5 금빛 지붕 장식 ----
const HIPS = [[3.34, 3.86], [2.78, 4.72], [2.2, 5.42], [1.62, 6.0], [1.08, 6.58], [0.58, 7.14]];
function gild(house) {
  for (let i = 0; i < 4; i++) {
    const g = spun(house, 0, 0, 0, i * TAU / 4 + TAU / 8);
    for (let k = 0; k < 5; k++) { const [r0, y0] = HIPS[k], [r1, y1] = HIPS[k + 1]; beam(g, k % 2 ? GILT : lift(GILT, 0.93), [0, y0 + 0.24, r0 + 0.1], [0, y1 + 0.24, r1 + 0.1], 0.2, 0.12, { mat: I, bevel: 0.035 }); drum(g, GILT_DARK, 0, y0 + 0.2, r0 + 0.1, [[0.18, 0], [0.16, 0.12], [0, 0.24]], 6, { mat: I }); }
    // 처마 끝의 금 도토리.
    drum(g, GILT_DARK, 0, 3.5, 3.86, [[0.0, 0], [0.15, 0.1], [0.19, 0.28]], 8, { mat: I }); drum(g, GILT, 0, 3.76, 3.86, [[0.24, 0], [0.2, 0.12], [0.03, 0.22]], 8, { mat: I });
  }
  // 처마를 두른 금띠와 지붕 결의 못.
  for (let i = 0; i < 28; i++) { const t = i * TAU / 28, g = spun(house, 0, 0, 0, t); plate(spun(g, 0, 3.66, 3.44, 0, -0.35), i % 2 ? GILT : GILT_DARK, [[-0.36, 0.1], [0.36, 0.1], [0.36, -0.06], [0, -0.3], [-0.36, -0.06]], 0.07, { mat: I, bevel: 0.015 }); }
  band(house, GILT, 0, 7.16, 0, 0.7, 0.1, 8, { mat: I, tall: 1.5, turn: TAU / 16 });
  drum(house, GILT, 0, 7.72, 0, [[0.7, 0], [0.66, 0.1], [0.34, 0.36], [0.12, 0.6]], 8, { mat: I });
}
export function dressBarn(root, house, step) {
  if (step >= 1) fence(root);
  if (step >= 2) garden(root);
  if (step >= 3) loft(house);
  if (step >= 4) weathervane(house);
  if (step >= 5) gild(house);
  return step >= 4 ? { vane: 'vane' } : {};
}

// ---- 팻말 ----
// 숫자는 판에 새긴 놋쇠다. 글꼴도 그림판도 없다: 한 그물에 든다.
const DIGIT = {
  0: [[[-0.24, 0.1], [-0.12, 0], [0.12, 0], [0.24, 0.1], [0.24, 0.9], [0.12, 1], [-0.12, 1], [-0.24, 0.9]], [[-0.07, 0.2], [-0.07, 0.8], [0.07, 0.8], [0.07, 0.2]]],
  1: [[[-0.08, 0], [0.1, 0], [0.1, 1], [-0.04, 1], [-0.22, 0.82], [-0.22, 0.66], [-0.08, 0.74]]],
  2: [[[-0.25, 0], [0.25, 0], [0.25, 0.17], [0, 0.17], [0.25, 0.52], [0.25, 0.88], [0.13, 1], [-0.13, 1], [-0.25, 0.88], [-0.25, 0.68], [-0.08, 0.68], [-0.08, 0.83], [0.08, 0.83], [0.08, 0.56], [-0.25, 0.14]]],
  5: [[[-0.25, 0.12], [-0.13, 0], [0.13, 0], [0.25, 0.12], [0.25, 0.52], [0.13, 0.64], [-0.08, 0.64], [-0.08, 0.83], [0.22, 0.83], [0.22, 1], [-0.25, 1], [-0.25, 0.48], [0.05, 0.48], [0.08, 0.44], [0.08, 0.2], [0.05, 0.16], [-0.05, 0.16], [-0.09, 0.2], [-0.09, 0.28], [-0.25, 0.28]]],
};
function number(p, n, y, z, size, c) {
  const text = String(n);
  [...text].forEach((d, i) => { const g = group(p, (i - (text.length - 1) / 2) * 0.62 * size, y, z), [outline, ...holes] = DIGIT[d]; g.scale.set(size, size, 1); plate(g, c, outline, 0.1, { bevel: 0.018, mat: I, holes }); });
}
function board(p, w, h, y, planks, c, d = 0.14) { for (let i = 0; i < planks; i++) block(p, lift(c, 0.9 + 0.2 * wave(i + w * 3)), 0.03 * (wave(i + 2) - 0.5), y - h / 2 + (i + 0.5) * h / planks, 0, w * (1 - 0.04 * wave(i)), h / planks - 0.03, d, { bevel: 0.03 }); }
const SIGNS = {
  // 막 박은 말뚝에 널 하나.
  10(g) { beam(g, C.oakDark, [0, -0.1, -0.08], [0.05, 1.7, -0.08], 0.2, 0.18); const b = spun(g, 0, 1.52, 0, 0, 0, 0.05); board(b, 1.6, 0.92, 0, 3, '#7d5b41'); number(b, 10, -0.35, 0.1, 0.7, '#f1e2c0'); },
  // 쇠를 두르고 깃발을 달았다.
  15(g) {
    for (const s of sides) beam(g, C.oakDark, [s * 0.66, -0.1, -0.1], [s * 0.62, 2.1, -0.1], 0.2, 0.2); board(g, 1.8, 1.06, 1.56, 3, '#6f4d38'); for (const y of [1.12, 2.0]) block(g, C.iron, 0, y, 0.03, 1.9, 0.12, 0.18, { mat: I });
    number(g, 15, 1.18, 0.12, 0.76, '#f3d894'); pole(g, C.oakDark, [0.62, 2, -0.1], [0.62, 3.0, -0.1], 0.05, 0.04, 5); plate(group(g, 0.62, 2.98, -0.1), '#a3423a', [[0, 0], [0.86, -0.2], [0, -0.42]], 0.04, { bevel: 0.01 });
  },
  // 돌 받침과 등 둘.
  20(g) {
    for (const s of sides) { block(g, C.stoneDark, s * 0.92, 0.2, -0.05, 0.56, 0.5, 0.56, { mat: S, bevel: 0.07 }); block(g, C.oak, s * 0.92, 1.4, -0.05, 0.26, 2.3, 0.26, { bevel: 0.05 }); drum(g, C.ironDark, s * 0.92, 2.94, -0.05, [[0.24, 0], [0.18, 0.08], [0.02, 0.26]], 6, { mat: I, foot: true }); drum(g, '#ffce7a', s * 0.92, 2.58, -0.05, [[0.13, 0], [0.17, 0.16], [0.14, 0.36]], 6, { mat: MAT.amber }); }
    board(g, 1.9, 1.2, 1.62, 3, '#64432f'); for (const y of [1.08, 2.18]) block(g, C.brass, 0, y, 0.03, 1.98, 0.12, 0.2, { mat: I }); number(g, 20, 1.22, 0.13, 0.84, '#f5cf7c');
  },
  // 금테와 부러진 엄니, 꼭대기의 금 도토리.
  25(g) {
    for (const s of sides) { block(g, C.stone, s * 1.0, 0.26, -0.05, 0.66, 0.62, 0.62, { mat: S, bevel: 0.08 }); block(g, C.oakDark, s * 1.0, 1.6, -0.05, 0.3, 2.6, 0.3, { bevel: 0.05 }); drum(g, GILT, s * 1.0, 2.9, -0.05, [[0.2, 0], [0.24, 0.1], [0.02, 0.36]], 7, { mat: I }); limb(g, C.bone, [[s * 1.1, 2.0, 0.08, 0.13, 0.13], [s * 1.5, 2.12, 0.16, 0.11, 0.11], [s * 1.78, 2.44, 0.2, 0.07, 0.07], [s * 1.8, 2.8, 0.18, 0.01, 0.01]], 5); }
    board(g, 2.06, 1.36, 1.7, 3, '#5d3a2c'); for (const y of [1.04, 2.36]) block(g, GILT, 0, y, 0.03, 2.2, 0.14, 0.22, { mat: I }); for (const s of sides) block(g, GILT, s * 1.02, 1.7, 0.05, 0.12, 1.3, 0.2, { mat: I });
    number(g, 25, 1.24, 0.13, 0.96, '#ffd98a'); drum(g, GILT_DARK, 0, 2.5, 0, [[0, 0], [0.2, 0.12], [0.26, 0.34]], 8, { mat: I }); drum(g, GILT, 0, 2.82, 0, [[0.33, 0], [0.26, 0.16], [0.05, 0.28], [0.04, 0.42]], 8, { mat: I });
  },
};
export function makeClimbSign(n) {
  if (!Object.hasOwn(SIGNS, n)) throw new RangeError('No sign for wave ' + n);
  const { root, parts } = instance('v5sign:' + n, () => { const root = group(), body = joint(root, 'body'); SIGNS[n](body); bake(root, true); seatOnGround(body); pack(root); return { root, parts: { body } }; });
  // pop: 새 팻말이 박히고 지난 초. 위에서 내려와 한 번 떨고 선다.
  return { root, parts, update({ t = 0, pop = 9 } = {}) {
    const k = Math.min(1, pop / 0.26); parts.body.position.y = 2.4 * (1 - k) ** 2; parts.body.rotation.x = -0.24;   // 위에서 보는 눈에 판이 보이게 뒤로 눕힌다
    parts.body.rotation.z = pop > 0.26 && pop < 1.2 ? 0.09 * Math.exp(-(pop - 0.26) * 5) * Math.sin((pop - 0.26) * 26) : 0.006 * Math.sin(t * 1.1 + n);
  } };
}
