// 5.0.0 다섯 판의 소품과 언덕 받침, 빈 터의 돌 홈 (docs/V5-DIRECTION.md E10, E11). 모두 art/geo.js의 점토 한 재질이라 terrain.js가 다른 소품과 한 묶음으로 그린다.
// 각진 덩어리와 가는 줄기뿐이다: 동글동글한 것은 이 판에 없다. 색은 경치 몫(shading.js AG_SCENERY)이 한 단 눌러 준다.
import * as THREE from 'three';
import { bake, box, cyl, group, piece, rod, sweep, TAU } from '../art/geo.js';
import { HILL } from '../data/constants.js';

const cache = new Map(), wave = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
// 깎은 덩어리: 정이십면체를 눌러 흔들고 면마다 결을 따로 둔다.
function lump(p, color, x, y, z, rx, ry, rz, seed = 1, detail = 0, rough = 0.16) {
  const g = new THREE.IcosahedronGeometry(1, detail), pos = g.attributes.position, seen = new Map();
  for (let i = 0; i < pos.count; i++) {
    const key = [pos.getX(i), pos.getY(i), pos.getZ(i)].map(v => v.toFixed(3)).join();
    if (!seen.has(key)) seen.set(key, 1 + rough * (wave(seen.size + seed * 13, 2) * 2 - 1));
    const k = seen.get(key);
    pos.setXYZ(i, pos.getX(i) * k * rx, pos.getY(i) * k * ry, pos.getZ(i) * k * rz);
  }
  g.computeVertexNormals();
  // 잎 덩이는 빛이 둥글게 돈다: 같은 자리의 면 셋을 하나로 고른다. 돌(detail 0)은 각이 선다.
  if (detail) {
    const n = g.attributes.normal, sum = new Map(), id = i => [pos.getX(i), pos.getY(i), pos.getZ(i)].map(v => v.toFixed(3)).join();
    for (let i = 0; i < pos.count; i++) { const k = id(i), s = sum.get(k) ?? new THREE.Vector3(); sum.set(k, s.add(new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i)))); }
    for (let i = 0; i < pos.count; i++) { const s = sum.get(id(i)), l = s.length() || 1; n.setXYZ(i, s.x / l, s.y / l, s.z / l); }
  }
  return piece(p, g, color, x, y, z);
}
// 5.2.0 잎 덩이: 뭉치가 튀어나오고 사이가 어둡다. 위는 밝고 밑은 그늘이다. 매끈한 공이 아니다.
const CLUMPS = Array.from({ length: 13 }, (_, i) => { const y = 1 - (i + 0.5) * 2 / 13, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [r * Math.cos(a), y, r * Math.sin(a)]; });
function leafy(p, color, x, y, z, rx, ry, rz, seed = 1, detail = 2) {
  const g = new THREE.IcosahedronGeometry(1, detail), pos = g.attributes.position, tone = new Float32Array(pos.count * 3), base = new THREE.Color(color), c = Math.cos(seed * 1.7), s = Math.sin(seed * 1.7);
  g.deleteAttribute('uv');
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), v = pos.getY(i), w = pos.getZ(i), a = u * c - w * s, b = u * s + w * c;
    let near = 9; for (const q of CLUMPS) near = Math.min(near, Math.hypot(a - q[0], v - q[1], b - q[2]));
    const bump = Math.max(0, 1 - near / 0.56), k = 0.82 + 0.34 * bump + 0.06 * Math.sin(a * 17 + b * 11) * Math.sin(v * 13), light = (0.62 + 0.46 * bump) * (0.8 + 0.34 * Math.max(0, v + 0.3));
    pos.setXYZ(i, u * k * rx, v * k * ry * (v < 0 ? 0.8 : 1), w * k * rz); tone.set([base.r * light, base.g * light, base.b * light], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(tone, 3));
  g.computeVertexNormals();
  const n = g.attributes.normal, sum = new Map(), id = i => [pos.getX(i), pos.getY(i), pos.getZ(i)].map(q => q.toFixed(3)).join();
  for (let i = 0; i < pos.count; i++) { const k = id(i), t = sum.get(k) ?? [0, 0, 0]; t[0] += n.getX(i); t[1] += n.getY(i); t[2] += n.getZ(i); sum.set(k, t); }
  for (let i = 0; i < pos.count; i++) { const t = sum.get(id(i)), l = Math.hypot(...t) || 1; n.setXYZ(i, t[0] / l, t[1] / l, t[2] / l); }
  return piece(p, g, null, x, y, z);
}
function cone(p, color, y, r, h, seg, turn, lean = 0) {
  const g = new THREE.ConeGeometry(r, h, seg, 1, true).toNonIndexed(), pos = g.attributes.position;
  // 끝자락이 들쭉날쭉하고 처진다.
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0) {
    const a = Math.round(Math.atan2(pos.getZ(i), pos.getX(i)) * seg / TAU), k = a % 2 ? 1 : 0.78;
    pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) - (a % 2 ? 0.12 : 0) * r, pos.getZ(i) * k);
  }
  g.computeVertexNormals();
  const m = piece(p, g, color, 0, y, 0);
  m.rotation.set(lean, turn, 0);
  return m;
}
const BUILD = {
  // 단풍: 갈라진 줄기에 납작한 잎 덩이가 층층이 걸린다.
  v5maple(p, v) {
    const bark = '#6b4a35', tones = [['#c4642c', '#a84a26', '#d98a3c'], ['#b9502a', '#8f3b26', '#cf7434'], ['#c99a45', '#a97a32', '#dcb45c']][v];
    sweep(p, bark, [[0, 0, 0, 0.3, 0.27], [0.06, 0.6, 0.02, 0.18, 0.17], [-0.05, 1.3, -0.05, 0.13, 0.12], [0.1, 2.1, 0, 0.06, 0.06]], 7);
    for (const [a, r, y] of [[0.4, 0.75, 1.75], [2.6, 0.8, 1.6], [4.6, 0.6, 1.95]]) rod(p, bark, [0, 1.05, 0], [r * Math.cos(a), y, r * Math.sin(a)], 0.08, 0.04, 5);
    for (const [i, [x, y, z, r]] of [[-0.62, 1.86, 0.28, 0.82], [0.66, 1.72, 0.3, 0.76], [0.1, 1.95, -0.6, 0.78], [0.05, 2.52, 0, 0.84], [-0.35, 2.3, 0.45, 0.55]].entries())
      leafy(p, tones[i % 3], x, y, z, r * 1.06, r * 0.74, r * 0.98, v * 9 + i);
  },
  v5fir(p, v) {
    rod(p, '#4d3a2e', [0, 0, 0], [0, 1.1, 0], 0.13, 0.1, 6);
    for (let i = 0; i < 4; i++) cone(p, ['#46613f', '#50704a', '#45604a', '#5a7a50'][i], 0.95 + i * 0.5, 0.92 - i * 0.2, 0.95 - i * 0.08, 9, i * 0.5 + v, 0.03 * (i % 2 ? 1 : -1));
  },
  // 바람에 휜 솔: 줄기가 동쪽으로 눕고 잎은 한쪽에만 붙는다.
  v5wind(p, v) {
    const bend = 0.8 + 0.25 * v;
    sweep(p, '#6a4f3f', [[0, 0, 0, 0.24, 0.21], [0.08, 0.7, 0, 0.16, 0.15], [0.42 * bend, 1.5, 0.04, 0.12, 0.11], [1.05 * bend, 2.12, 0.05, 0.06, 0.05]], 6);
    for (const [i, [x, y, z, r]] of [[1.3 * bend, 2.2, 0, 0.72], [0.8 * bend, 1.95, 0.32, 0.56], [0.72 * bend, 2.35, -0.25, 0.52], [1.75 * bend, 2.02, -0.08, 0.42]].entries()) {
      const m = lump(p, ['#66704a', '#59633f', '#737b52', '#5f6945'][i], x, y, z, r * 1.25, r * 0.36, r * 0.8, v * 7 + i, 1, 0.2);
      m.rotation.z = -0.24;
    }
    rod(p, '#6a4f3f', [0.16, 1.02, 0], [-0.32, 1.42, 0.14], 0.05, 0.02, 5);
  },
  // 물에 죽은 나무: 껍질이 벗겨진 흰 줄기.
  v5dead(p, v) {
    const pale = '#eef0e2', h = 2.5 + 0.5 * v, lean = 0.22 * (v - 1);
    sweep(p, pale, [[0, 0, 0, 0.21, 0.19], [lean * 0.3, h * 0.35, 0.03, 0.13, 0.12], [lean * 0.8, h * 0.75, -0.04, 0.08, 0.075], [lean * 1.3, h, 0, 0.02, 0.02]], 6);
    for (let i = 0; i < 5; i++) {
      const y = h * (0.42 + 0.11 * i), a = i * 2.4 + v, r = 0.85 - 0.12 * i;
      const tip = [lean * y / h + r * Math.cos(a), y + 0.42, r * Math.sin(a) * 0.7];
      rod(p, i % 2 ? pale : '#d3d8c8', [lean * y / h, y, 0], tip, 0.05, 0.022, 5);
      if (i < 3) rod(p, pale, [(lean * y / h + tip[0]) / 2, y + 0.21, tip[2] / 2], [tip[0] * 0.75, y + 0.72, tip[2] * 0.2 + 0.18], 0.025, 0.01, 4);
    }
  },
  v5snag(p, v) {
    const pale = v === 1 ? '#c9cdbd' : '#e2e5d6';
    sweep(p, pale, [[0, 0, 0, 0.26, 0.23], [0.05, 0.6, 0, 0.18, 0.17], [0.12 * (v - 1), 1.25 + 0.2 * v, 0, 0.13, 0.12]], 6);
    for (let i = 0; i < 3; i++) rod(p, pale, [0.12 * (v - 1) + 0.07 * Math.cos(i * 2.1), 1.1, 0.07 * Math.sin(i * 2.1)], [0.12 * (v - 1) + 0.12 * Math.cos(i * 2.1), 1.5 + 0.22 * i, 0.12 * Math.sin(i * 2.1)], 0.06, 0.012, 4);
    rod(p, pale, [0, 0.62, 0], [0.55, 0.95, 0.16], 0.05, 0.02, 5);
  },
  v5tall(p, v) {
    const h = 4 + 0.5 * v;
    rod(p, '#3f3a3e', [0, 0, 0], [0, h * 0.6, 0], 0.15, 0.08, 6);
    for (let i = 0; i < 5; i++) cone(p, ['#35525a', '#2f4a54', '#3c5c63', '#345060', '#44666b'][i], h * (0.36 + 0.145 * i), 0.98 - 0.165 * i, h * (0.27 - 0.018 * i), 9, i * 0.6 + v, 0);
  },
  // 탄 나무: 숯 줄기에 부러진 가지, 안쪽만 아직 붉다.
  v5burnt(p, v) {
    const coal = '#3a2c2d', h = 2.3 + 0.35 * v;
    sweep(p, coal, [[0, 0, 0, 0.26, 0.23], [0.06, 0.8, 0.02, 0.17, 0.15], [-0.08, 1.7, 0, 0.11, 0.1], [0.05, h, -0.04, 0.03, 0.03]], 6);
    for (const [i, [a, y, r]] of [[0.5, 1.15, 0.62], [2.7, 1.5, 0.55], [4.4, 0.95, 0.5]].entries()) rod(p, i ? coal : '#4b3634', [0, y, 0], [r * Math.cos(a), y + 0.4, r * Math.sin(a)], 0.07, 0.018, 5);
    box(p, '#c9502a', 0.09, 0.62, 0.17, 0.05, 0.42, 0.04).rotation.z = 0.12;
  },
  v5bush(p, v) { for (let i = 0; i < 3; i++) leafy(p, ['#7d7636', '#8c7a3a', '#6c6b36'][(i + v) % 3], 0.36 * Math.cos(i * 2.2 + v), 0.24 + 0.05 * i, 0.32 * Math.sin(i * 2.2 + v), 0.44, 0.35, 0.4, i + v * 5, 1); },
  v5rock(p, v) {
    lump(p, '#8d8f8c', 0, 0.2, 0, 0.58, 0.4, 0.46, v + 3, 0, 0.24).rotation.y = v;
    lump(p, '#7a7c7c', 0.5, 0.1, 0.2, 0.28, 0.2, 0.24, v + 8, 0, 0.24);
  },
  // 능선의 판석: 결을 따라 기운 돌판 셋.
  v5slab(p, v) {
    for (let i = 0; i < 3; i++) { const m = box(p, ['#8b8078', '#9a8d80', '#7b726e'][i], i * 0.34 - 0.3, 0.3 + 0.12 * i, 0.12 * i - 0.1, 0.2, 0.9 + 0.35 * i, 0.72 - 0.12 * i); m.rotation.set(0.12 * v, 0.2, -0.42); }
  },
  v5tuft(p, v) {
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + v, r = 0.05 + 0.09 * (i % 3); rod(p, i % 2 ? '#a8965c' : '#8f8450', [r * Math.cos(a), 0, r * Math.sin(a)], [r * 2.6 * Math.cos(a) + 0.06, 0.34 + 0.08 * (i % 3), r * 2.6 * Math.sin(a)], 0.028, 0.004, 3); }
  },
  v5litter(p, v) {
    for (let i = 0; i < 11; i++) { const a = i * 2.4 + v, r = 0.62 * Math.sqrt(i / 11), m = box(p, ['#b5642f', '#94492a', '#c58c40'][i % 3], r * Math.cos(a), 0.03 + 0.012 * (i % 4), r * Math.sin(a) * 0.8, 0.2, 0.012, 0.13); m.rotation.set(0.25 * Math.sin(i), a * 2, 0.2 * Math.cos(i * 3)); }
  },
  v5stump(p, v) {
    cyl(p, '#5f4838', 0, 0.22, 0, 0.27, 0.36, 0.44, 8); cyl(p, '#b08d62', 0, 0.445, 0, 0.24, 0.26, 0.02, 8);
    for (let i = 0; i < 3; i++) rod(p, '#5f4838', [0.2 * Math.cos(i * 2.1 + v), 0.1, 0.2 * Math.sin(i * 2.1 + v)], [0.52 * Math.cos(i * 2.1 + v), 0.01, 0.52 * Math.sin(i * 2.1 + v)], 0.09, 0.04, 5);
  },
  v5reed(p, v) {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + v, r = 0.32 * Math.sqrt(i / 9), h = 0.8 + 0.5 * wave(i, v + 1), x = r * Math.cos(a), z = r * Math.sin(a), lean = 0.12 * Math.cos(a) + 0.08;
      rod(p, i % 3 ? '#9aa377' : '#7f8b66', [x, 0, z], [x + lean, h, z], 0.022, 0.012, 3);
      if (i % 3 === 0) rod(p, '#6a4a36', [x + lean, h - 0.04, z], [x + lean * 1.2, h + 0.22, z], 0.045, 0.04, 5);
    }
  },
  v5log(p, v) {
    const m = group(p, 0, 0.2, 0); m.rotation.y = 0.5 * v;
    rod(m, '#6f7668', [-0.85, 0, 0], [0.85, 0.06, 0], 0.2, 0.16, 7); rod(m, '#6f7668', [0.2, 0.1, 0], [0.42, 0.5, 0.1], 0.05, 0.03, 5);
    lump(m, '#5f7a55', -0.2, 0.15, 0.03, 0.4, 0.09, 0.15, v, 0, 0.2);
  },
  v5stake(p, v) {
    for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.3, h = 0.72 + 0.16 * ((i + v) % 3); rod(p, i === v ? '#4a3734' : '#5b4238', [x, 0, 0.05 * i], [x + 0.1 * (i - 1), h, 0.05 * i + 0.1], 0.075, 0.065, 5); rod(p, '#33272a', [x + 0.1 * (i - 1), h, 0.05 * i + 0.1], [x + 0.13 * (i - 1), h + 0.2, 0.05 * i + 0.13], 0.062, 0.005, 5); }
  },
  v5pale(p, v) {
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.3, h = 0.95 + 0.14 * ((i * 2 + v) % 3); rod(p, (i + v) % 3 ? '#94725f' : '#a68370', [x, 0, 0], [x, h, 0], 0.13, 0.12, 6); rod(p, '#5a403a', [x, h, 0], [x, h + 0.24, 0], 0.12, 0.01, 6); }
    box(p, '#6e5446', 0, 0.62, 0.13, 1.24, 0.1, 0.07);
  },
  // 멧돼지가 떨군 부러진 엄니.
  v5tusk(p) {
    sweep(p, '#e8dcc0', [[-0.55, 0.1, 0, 0.17, 0.17], [-0.2, 0.12, 0.05, 0.15, 0.15], [0.2, 0.3, 0.06, 0.11, 0.11], [0.45, 0.62, 0, 0.03, 0.03]], 8);
    cyl(p, '#8a6a52', -0.6, 0.1, 0, 0.15, 0.19, 0.12, 7).rotation.z = 1.4;
  },
  v5brazier(p) {
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3; rod(p, '#3c3636', [0.34 * Math.cos(a), 0, 0.34 * Math.sin(a)], [-0.1 * Math.cos(a), 0.8, -0.1 * Math.sin(a)], 0.045, 0.04, 5); }
    cyl(p, '#4b4442', 0, 0.8, 0, 0.36, 0.2, 0.24, 9); cyl(p, '#e0672c', 0, 0.92, 0, 0.3, 0.3, 0.03, 9);
  },
  v5char(p, v) {
    lump(p, '#33292c', 0, 0.06, 0, 0.6, 0.12, 0.46, v + 4, 0, 0.2);
    for (let i = 0; i < 4; i++) { const a = i * 1.6 + v; rod(p, i ? '#2f2528' : '#5a3a34', [0.42 * Math.cos(a), 0.06, 0.34 * Math.sin(a)], [-0.2 * Math.cos(a), 0.2 + 0.05 * i, -0.16 * Math.sin(a)], 0.06, 0.05, 5); }
    lump(p, '#d2562a', 0.05, 0.13, 0.02, 0.13, 0.05, 0.11, v, 0, 0.1);
  },
};
export const isV5Prop = kind => kind in BUILD;
export function makeV5Prop(kind, variant = 0) {
  const v = ((Math.floor(variant) % 3) + 3) % 3, key = kind + v;
  let root = cache.get(key);
  if (!root) { const p = group(); BUILD[kind](p, v); cache.set(key, root = bake(p)); }
  return root.clone();
}
// 고지: 마른 돌담으로 두른 흙단. 옛 언덕의 붉은 깃발과 연두 케이크는 없다. 단 하나의 표지는 북쪽 모서리의 이정표 막대다.
export function makeV5Hill(tone) {
  const key = 'hill' + tone;
  let root = cache.get(key);
  if (root) return root.clone();
  const p = group(), top = HILL.top, stone = ['#83807a', '#96928a', '#726f6c', '#8b857b'];
  cyl(p, tone, 0, 0.05, 0, HILL.rim + 0.25, HILL.foot, 0.1, 18);
  cyl(p, '#6d6354', 0, top * 0.48, 0, 1.3, 1.46, top * 0.96, 16);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 13; i++) {
    const a = (i + (row % 2) * 0.5) * TAU / 13, r = 1.53 - row * 0.075, h = top / 3.1;
    const m = box(p, stone[(i * 3 + row * 5) % 4], r * Math.cos(a), h * (row + 0.5) + 0.02, r * Math.sin(a), 0.24, h * 0.94, 0.64 + 0.1 * wave(i, row));
    m.rotation.y = -a + 0.08 * (wave(i, row + 4) - 0.5);
  }
  cyl(p, tone, 0, top - 0.02, 0, 1.24, 1.3, 0.05, 16);
  rod(p, '#5a4434', [-1.05, top * 0.6, -0.95], [-1.05, top + 0.95, -0.95], 0.055, 0.04, 6);
  cache.set(key, root = bake(p));
  return root.clone();
}
// 빈 터: 판마다 다르다 (5.2.0). 다져진 자리의 크기와 둥근 테는 같아서 어디서나 터로 읽힌다. 다른 점토와 한 묶음이라 터 열다섯이 한 번에 그려진다.
//   1 풀에 묻힌 둥근 돌과 낙엽, 2 벼랑의 판석, 3 진흙 위의 널마루, 4 통나무 토막과 서리, 5 그을린 말뚝과 재
const RIM = 0.95;
const SOCKETS = {
  1(p) {
    cyl(p, '#6a5a45', 0, 0.015, 0, 0.8, 0.88, 0.03, 20); cyl(p, '#7a6850', 0, 0.035, 0, 0.55, 0.62, 0.02, 14);
    for (let i = 0; i < 9; i++) { const a = i * TAU / 9, m = box(p, ['#a09c92', '#837f78', '#b0aa9c'][i % 3], RIM * Math.cos(a), 0.06, RIM * Math.sin(a), 0.27, 0.14 + 0.03 * (i % 2), 0.55); m.rotation.set(0.05 * Math.sin(i * 3), -a + 0.06 * Math.sin(i * 5), 0.05); }
    for (let i = 0; i < 6; i++) { const a = i * 1.9 + 0.4, m = box(p, ['#b5642f', '#8a4426', '#b98838'][i % 3], (0.7 + 0.45 * wave(i)) * Math.cos(a), 0.07 + 0.09 * (i % 2), (0.7 + 0.45 * wave(i)) * Math.sin(a), 0.17, 0.014, 0.12); m.rotation.y = a * 2; }
  },
  2(p) {
    cyl(p, '#776a58', 0, 0.015, 0, 0.82, 0.9, 0.03, 18);
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) * TAU / 6, m = box(p, ['#9a8f86', '#b0a396', '#857b76'][i % 3], 1.0 * Math.cos(a), 0.05, 1.0 * Math.sin(a), 0.4, 0.09 + 0.05 * (i % 2), 0.92); m.rotation.set(0.04 * Math.sin(i * 4), -a, -0.07); }
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.5; box(p, '#8b7f76', 0.36 * Math.cos(a), 0.035, 0.36 * Math.sin(a), 0.4, 0.03, 0.4).rotation.y = -a + 0.3; }
  },
  3(p) {
    cyl(p, '#3b352c', 0, 0.012, 0, 0.92, 1.04, 0.024, 18);
    for (let i = 0; i < 6; i++) { const z = (i - 2.5) * 0.29, w = 1.72 * Math.sqrt(Math.max(0.2, 1 - (z / 1.05) ** 2)); box(p, ['#8c7f66', '#76694f', '#9a8d72'][i % 3], 0.03 * Math.sin(i * 5), 0.035, z, w, 0.05, 0.25).rotation.y = 0.03 * Math.sin(i * 7); }
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8, h = 0.26 + 0.16 * wave(i, 3); rod(p, i % 2 ? '#6f6350' : '#83765c', [RIM * Math.cos(a), 0, RIM * Math.sin(a)], [1.0 * Math.cos(a), h, 1.0 * Math.sin(a)], 0.09, 0.075, 6); }
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8, b = (i + 1.5) * TAU / 8; rod(p, '#b09a6c', [0.99 * Math.cos(a), 0.17, 0.99 * Math.sin(a)], [0.99 * Math.cos(b), 0.17, 0.99 * Math.sin(b)], 0.022, 0.022, 4); }
  },
  4(p) {
    cyl(p, '#4d4a4c', 0, 0.015, 0, 0.82, 0.9, 0.03, 18);
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8, x = RIM * Math.cos(a), z = RIM * Math.sin(a), tx = -Math.sin(a) * 0.36, tz = Math.cos(a) * 0.36;
      rod(p, i % 2 ? '#6b5a50' : '#7c6a5c', [x - tx, 0.09, z - tz], [x + tx, 0.09, z + tz], 0.11, 0.1, 7); box(p, '#c3d2e2', x, 0.195, z, 0.13, 0.03, 0.46 + 0.16 * wave(i)).rotation.y = -a;
      cyl(p, '#b99b76', x + tx * 1.02, 0.09, z + tz * 1.02, 0.075, 0.075, 0.02, 7).rotation.set(Math.PI / 2, 0, -a, 'YXZ');
    }
  },
  5(p) {
    cyl(p, '#5a4844', 0, 0.015, 0, 0.84, 0.94, 0.03, 18); cyl(p, '#6e5a53', 0, 0.034, 0, 0.5, 0.6, 0.02, 12);
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10, h = 0.2 + 0.2 * wave(i, 6), m = box(p, ['#b3a096', '#8c7a74', '#c9b6a6'][i % 3], RIM * Math.cos(a), h / 2, RIM * Math.sin(a), 0.22, h, 0.42); m.rotation.set(0, -a + 0.1 * Math.sin(i * 5), -0.1); if (i % 3 === 0) box(p, '#e0672c', 0.83 * Math.cos(a), 0.05, 0.83 * Math.sin(a), 0.05, 0.03, 0.24).rotation.y = -a; }
  },
};
export function makeSocket(stage = 1) {
  const key = 'socket' + stage;
  if (cache.has(key)) return cache.get(key).clone();
  const p = group();
  (SOCKETS[stage] ?? SOCKETS[1])(p);
  const root = bake(p);
  cache.set(key, root);
  return root.clone();
}
