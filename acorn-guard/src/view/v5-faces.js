// 5.0.0 다섯 판의 얼굴 (docs/V5-DIRECTION.md E10, E11): 땅과 길과 테두리의 색, 해의 자리, 날씨, 나무의 종류, 명물의 자리, 소품을 뭉쳐 놓는 법.
// 자료와 셈뿐이다 (three 없음). 색을 땅에 칠하는 것은 terrain.js, 하늘은 mood.js, 날씨는 v5-air.js, 모형은 v5-props.js다.
// data/v5/maps.js의 decor는 읽지 않는다: 화면이 제 소품을 여기서 놓는다. 그래서 울타리와 점박이 버섯은 v5 판에 아예 없다.
import { V5_MAPS } from '../data/v5/maps.js';
import { MOUTH_CLEAR } from '../data/burrow-looks.js';
import { mix } from '../data/mix.js';

const freeze = Object.freeze;
// 색은 표의 값보다 밝다: 화면 끝의 톤이 눌러 E10의 색으로 떨어지고, 땅의 밝기는 30에서 45 사이에 든다.
export const FACES = freeze([
  { // 1 갈림목: 해가 낮다. 둥근 단풍, 낙엽
    ground: '#868850', road: '#a5835f', rim: '#9a5a30', kind: 1, count: 90,
    trees: ['v5maple', 'v5maple', 'v5maple', 'v5fir'], brush: ['v5bush', 'v5litter', 'v5tuft', 'v5rock', 'v5stump'], tint: 0xffffff,
    line: { crowns: ['#a9582c', '#8f4526', '#b8803a', '#7c3a2a'], pines: 0.14, bare: 0, pine: ['#5a6a34', '#6f7d3c'], trunk: '#6a4630', ridge: '#8a7a3c', tall: 1 },
    sun: { from: [-32, 17, 9], shadow: 1 }, grass: [1.05, 0.8, 0.6], landmark: [11, -5], size: 1.7 },
  { // 2 능선: 맑고 메마르다. 바람에 휜 솔, 바위, 한쪽으로 흐르는 먼지
    ground: '#7d6f55', road: '#a58a6c', rim: '#5c5a66', kind: 2, count: 60,
    trees: ['v5wind'], brush: ['v5rock', 'v5slab', 'v5tuft', 'v5tuft'], tint: 0xffffff,
    line: { crowns: ['#5d5a63', '#6d6564', '#57525f'], pines: 0.75, bare: 0, pine: ['#4c5140', '#5b5d47'], trunk: '#5b4a3e', ridge: '#6f6a6c', tall: 0.9 },
    sun: { from: [-22, 27, -7], shadow: 1 }, grass: [1.7, 1.02, 0.9], landmark: [-13, -5], size: 1.6 },
  { // 3 늪길: 해가 없다시피 하다. 죽은 흰 줄기, 갈대, 검은 웅덩이, 낮은 안개
    ground: '#4b5f52', road: '#6d5f52', rim: '#5f7369', kind: 3, count: 80,
    trees: ['v5dead', 'v5dead', 'v5snag'], brush: ['v5reed', 'v5reed', 'v5reed', 'v5rock', 'v5log'], tint: 0xffffff,
    line: { crowns: ['#5b6f64', '#66796e'], pines: 0.1, bare: 0.72, pine: ['#4c6157', '#586d62'], trunk: '#8d9a90', ridge: '#566a60', tall: 1.15 },
    sun: { from: [-9, 36, 9], shadow: 0.42 }, grass: [0.8, 0.72, 1.3], landmark: [8, -9], size: 2.4 },
  { // 4 솔밭: 푸른 저녁. 키 큰 솔만 빽빽하다
    ground: '#4b5f68', road: '#85848f', rim: '#1d2b3c', kind: 4, count: 130,
    trees: ['v5tall', 'v5tall', 'v5tall', 'v5fir'], brush: ['v5fir', 'v5rock', 'v5tuft', 'v5stump'], tint: 0xffffff,
    line: { crowns: ['#24364a'], pines: 1, bare: 0, pine: ['#22364a', '#2c4358'], trunk: '#2c3240', ridge: '#25384a', tall: 1.7 },
    sun: { from: [24, 27, -6], shadow: 0.8 }, grass: [0.8, 0.8, 2.6], landmark: [6, -19], size: 1.8 },
  { // 5 마지막 곳간: 불씨 밤. 탄 줄기와 말뚝, 오르는 불티
    ground: '#75635a', road: '#b08368', rim: '#3a1f28', kind: 5, count: 80,
    trees: ['v5burnt', 'v5burnt', 'v5snag'], brush: ['v5stake', 'v5stake', 'v5char', 'v5rock', 'v5char'], tint: 0xffffff,
    line: { crowns: ['#3d2329', '#4a2a2a'], pines: 0.12, bare: 0.62, pine: ['#33222a', '#3f2a2e'], trunk: '#2c2024', ridge: '#40262b', tall: 1.2 },
    sun: { from: [-30, 15, -4], shadow: 1 }, grass: [1.1, 0.42, 0.62], landmark: [-10, -26], size: 2.2 },
].map(freeze));

// 판 번호. 바뀐 판(vary)과 밤은 제 맵 물건을 새로 만들 수 있으므로 길의 생김새로도 찾는다.
const named = new WeakMap();
const roadsOf = map => map?.paths?.map(p => p.points.map(q => q.join()).join(';')).join('|');
export function stageOfMap(map, stage5) {
  if (!map?.links) return 0;
  if (stage5 >= 1 && stage5 <= 5) named.set(map, stage5);
  let n = named.get(map) ?? V5_MAPS.indexOf(map) + 1;
  if (!n) { const own = roadsOf(map); n = V5_MAPS.findIndex(m => roadsOf(m) === own) + 1; if (!n) { const first = own.split('|')[0]; n = V5_MAPS.findIndex(m => roadsOf(m).split('|')[0] === first) + 1 || 1; } }
  named.set(map, n);
  return n;
}
export const faceOf = map => { const n = stageOfMap(map); return n ? FACES[n - 1] : null; };

const reach = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = dx * dx + dz * dz, t = len ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / len)) : 0;
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
};
export function roadGap(map, x, z) {
  let best = Infinity;
  for (const p of map.paths) for (let i = 1; i < p.points.length; i++) best = Math.min(best, reach(x, z, p.points[i - 1], p.points[i]));
  return best;
}
const siteGap = (map, x, z) => Math.min(Infinity, ...map.plots.map(p => Math.hypot(p.x - x, p.z - z)));
// 명물이 설 자리: 적어 둔 자리에서 가장 가까운, 길과 터와 굴을 비킨 곳. 맵이 바뀌면 저절로 비켜 선다.
export function landmarkSpot(map, stage) {
  const face = FACES[stage - 1], [x0, z0] = face.landmark, b = map.bounds, r = face.size;
  for (let d = 0; d < 9; d += 0.5) for (let k = 0; k < (d ? 16 : 1); k++) {
    const a = k * Math.PI / 8 + d, x = x0 + d * Math.cos(a), z = z0 + d * Math.sin(a);
    if (x < b.minX + 1.5 || x > b.maxX - 1.5 || z < b.minZ + 1.5 || z > b.maxZ - 1.5 || Math.hypot(x, z) < 5 + r) continue;
    // 키가 크므로 뒤(북쪽)의 길도 안 가리게 잰다.
    if (roadGap(map, x, z) < 1.5 + r || roadGap(map, x, z - 2.4) < 1.3 || siteGap(map, x, z) < 2 + r * 0.7 || siteGap(map, x, z - 2.4) < 1.6) continue;
    if (map.burrows.some(m => Math.hypot(m.x - x, m.z - z) < MOUTH_CLEAR.decor + r)) continue;
    return { x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 };
  }
  return { x: x0, z: z0 };
}

// 소품: 셋에서 일곱씩 뭉치고 사이를 비운다. 큰 것은 테두리에 모이고, 길과 터의 앞(남쪽)에 서서 그 뒤를 가리지 않는다.
const TALL = freeze({ v5maple: 3.1, v5fir: 2.4, v5wind: 2.6, v5dead: 3, v5snag: 1.6, v5tall: 4.4, v5burnt: 2.8 });
const WIDE = freeze({ v5maple: 1.25, v5fir: 0.85, v5wind: 1.2, v5dead: 0.7, v5snag: 0.5, v5tall: 0.9, v5burnt: 0.6, v5bush: 0.6, v5rock: 0.55, v5slab: 0.8, v5log: 0.8, v5stump: 0.45, v5litter: 0.6,
  v5tuft: 0.35, v5reed: 0.4, v5stake: 0.4, v5char: 0.55, v5pale: 0.6, v5brazier: 0.4 });
const LOW = freeze(new Set(['v5tuft', 'v5litter']));
export function dress(map, stage, avoid = []) {
  const face = FACES[stage - 1], { minX, maxX, minZ, maxZ } = map.bounds, out = [], at = (i, k) => mix(7100 + stage, i, k);
  const spot = landmarkSpot(map, stage), keep = [{ ...spot, r: face.size + 1 }, { x: map.heroStart[0], z: map.heroStart[1], r: 1.6 }, ...avoid];
  const fits = (kind, x, z, s) => {
    const r = WIDE[kind] * s, tall = (TALL[kind] ?? 0) * s, behind = tall * 0.72;
    if (x < minX + 0.4 || x > maxX - 0.4 || z < minZ + 0.4 || z > maxZ - 0.4) return false;
    if (Math.hypot(x, z) < 4.7 + r || Math.hypot(x, z - behind) < 3.9) return false;
    if (roadGap(map, x, z) < 1.35 + r) return false;
    for (let d = 1.2; d <= behind; d += 1.1) if (roadGap(map, x, z - d) < 1.15 || siteGap(map, x, z - d) < 1.5) return false;
    // 터 3.5m 안에는 키 큰 것이 없다. 풀포기는 놓는다.
    if (siteGap(map, x, z) < (tall ? 3.5 : LOW.has(kind) ? 1.7 : 2.3) + r * 0.5) return false;
    if (map.burrows.some(b => Math.hypot(b.x - x, b.z - z) < MOUTH_CLEAR.decor + r) || keep.some(k => Math.hypot(k.x - x, k.z - z) < k.r + r)) return false;
    return !out.some(d => Math.hypot(d.x - x, d.z - z) < (WIDE[d.kind] * d.s + r) * 0.72);
  };
  const put = (kind, x, z, i, big = 1) => {
    const s = (0.82 + 0.42 * at(i, 7)) * big;
    if (!fits(kind, x, z, s)) return false;
    out.push({ kind, variant: Math.floor(at(i, 8) * 3), x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, yaw: Math.round(at(i, 9) * 628) / 100, s: Math.round(s * 100) / 100, chapter: 1 });
    return true;
  };
  const pick = (list, v) => list[Math.floor(v * list.length) % list.length];
  // 5판: 곳간을 두른 말뚝담 (길이 드나드는 데는 비운다)과 앞의 화로 둘 (불은 v5-air.js).
  if (stage === 5) {
    for (let i = 0; i < 22; i++) {
      const a = i * Math.PI / 11 + 0.14, x = 4.75 * Math.sin(a), z = 4.35 * Math.cos(a) - 0.2;
      if (roadGap(map, x, z) < 1.75 || siteGap(map, x, z) < 1.6 || Math.cos(a) > 0.8) continue;
      out.push({ kind: 'v5pale', variant: i % 3, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, yaw: a, s: 1, chapter: 1 });
    }
    for (const side of [-1, 1]) out.push({ kind: 'v5brazier', variant: 0, x: side * 3.55, z: 1.7, yaw: side * 0.4, s: 1, chapter: 1 });
  }
  // 1. 테두리의 숲: 판 가장자리 다섯 미터 안을 따라 뭉친다.
  const hearts = [];
  let n = 0;
  for (let i = 0; i < 260 && out.length < face.count * 0.6; i++) {
    const side = Math.floor(at(i, 1) * 4), u = at(i, 2), inset = 0.8 + 4.2 * at(i, 3) ** 1.5;
    const cx = side < 2 ? minX + u * (maxX - minX) : side === 2 ? minX + inset : maxX - inset, cz = side >= 2 ? minZ + u * (maxZ - minZ) : side === 0 ? minZ + inset : maxZ - inset;
    if (hearts.some(h => Math.hypot(h[0] - cx, h[1] - cz) < 3.4)) continue;
    const want = 3 + Math.floor(at(i, 4) * 5), before = out.length;
    for (let j = 0; j < want * 3 && out.length - before < want; j++) {
      const id = 1000 + i * 40 + j, a = at(id, 5) * Math.PI * 2, d = 0.4 + 2.3 * Math.sqrt(at(id, 6));
      put(j < want ? pick(face.trees, at(id, 1)) : pick(face.brush, at(id, 1)), cx + d * Math.cos(a) * 1.25, cz + d * Math.sin(a), id);
    }
    if (out.length > before) hearts.push([cx, cz]);
  }
  // 2. 안쪽의 무리: 길과 터에서 먼 빈 곳에 큰 것 하나둘과 작은 것 몇. 무리 사이는 5m 넘게 비운다.
  for (let i = 0; i < 700 && out.length < face.count; i++) {
    const cx = minX + 3 + at(i, 21) * (maxX - minX - 6), cz = minZ + 3 + at(i, 22) * (maxZ - minZ - 6);
    if (roadGap(map, cx, cz) < 2.3 || siteGap(map, cx, cz) < 2.8 || hearts.some(h => Math.hypot(h[0] - cx, h[1] - cz) < 5.2)) continue;
    const want = 3 + Math.floor(at(i, 23) * 5), before = out.length;
    for (let j = 0; j < want * 3 && out.length - before < want; j++) {
      const id = 20000 + i * 40 + j, a = at(id, 5) * Math.PI * 2, d = j ? 0.5 + 1.5 * Math.sqrt(at(id, 6)) : 0;
      put(j < 2 ? pick(face.trees, at(id, 1)) : pick(face.brush, at(id, 1)), cx + d * Math.cos(a), cz + d * Math.sin(a), id, j ? 0.92 : 1.05);
    }
    if (out.length > before) { hearts.push([cx, cz]); n++; }
  }
  return out;
}
