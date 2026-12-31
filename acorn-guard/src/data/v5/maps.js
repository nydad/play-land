// 5.0.0 다섯 판의 맵 (docs/V5.md §3). 지금 MAP.bounds 안에 있고 곳간도 제자리(0, 0)다. 판마다 길과 터와 이음이 다르다.
// late: 처음엔 닫혀 있다가 판의 물건이 여는 길이다 (stages.js set). 길 목록에는 처음부터 있고 s.openPaths에 들어가야 쓰인다. 터: [id, x, z, 고지]. 이음은 이웃 터 짝이고 9m 안이다. 길 id(N E W S)는 굴이 난 쪽이다. 검사: tests/v5-data.test.mjs.
import { MAP } from '../map.js';
import { MOUTH_CLEAR } from '../burrow-looks.js';
import { mix } from '../mix.js';

const doors = MAP.barn.doors;
const SPEC = [
  { // 1 갈림목: 한 길, 굽이가 둘. 첫 굽이의 울타리가 뚫리면 N2로 질러온다.
    hero: [3.4, -10.4],
    roads: { N: [[-17, -26], [8, -26], [8, -17], [-9, -17], [-9, -8], [0, -8], doors.N],
      N2: [[-17, -26], [8, -26], [8, -17], [8, -9.6], [0, -9.6], doors.N] }, late: ['N2'],
    plots: [['A', -11, -22], ['B', -5.5, -21.5], ['C', 0, -21.5], ['D', 4.6, -21.5], ['E', 4, -13.5], ['F', -1, -12.5], ['G', -5.6, -12.5], ['H', 4, -6.8],
      ['I', -4.6, -4.8], ['J', -12.2, -8.6], ['P', 11.6, -21.5, 1], ['Q', -12.6, -12.5, 1]],
    links: ['A-B', 'B-C', 'C-D', 'D-P', 'D-E', 'E-F', 'F-G', 'G-Q', 'E-H', 'G-I', 'I-J'] },
  { // 2 두 갈래 능선: 두 길이 가운데서 스쳐 간다. O는 바위가 굴러간 빈자리다.
    hero: [3.2, -7.2],
    roads: { W: [[-21, -13], [-21, -26], [-9, -26], [-9, -16], [0, -16], [0, -10], [-8, -10], [-8, 0], doors.W],
      E: [[22, -13], [22, -26], [10, -26], [10, -16], [0, -16], [0, -10], [8, -10], [8, 0], doors.E] },
    plots: [['A', -17, -21.5], ['B', -13, -21.5], ['C', -15.4, -17.8], ['D', -5.4, -20], ['M', -3.6, -12.5], ['N', 3.8, -13], ['F', 6.2, -20], ['G', 13.8, -21.5], ['H', 18, -21.5],
      ['K', 4.3, -6], ['L', -3.8, -5.8], ['O', 0, -7.2], ['P', 0.4, -21.3, 1], ['Q', 10.8, -13.6, 1]],
    links: ['A-B', 'B-C', 'B-D', 'D-M', 'D-P', 'M-N', 'M-L', 'N-F', 'N-K', 'F-G', 'G-H', 'G-Q', 'O-L', 'O-K', 'O-M'] },
  { // 3 안개 늪길: 길이 길다. 다섯째 웨이브에 흙더미에서 굴(E2)이 난다.
    hero: [-1.5, -10.5],
    roads: { E: [[22, -29], [22, -21], [8, -21], [8, -29], [-8, -29], [-8, -19], [-20, -19], [-20, -9], [-6, -9], [-6, 0], doors.W],
      E2: [[-16, -23.6], [-16, -19], [-20, -19], [-20, -9], [-6, -9], [-6, 0], doors.W] }, late: ['E2'],
    plots: [['A', 18, -25], ['B', 12, -25], ['C', 13, -17.3], ['D', 4, -24.6], ['E', -3.6, -25], ['F', -5.2, -21.4], ['G', -12, -23], ['H', -16, -14], ['I', -10.6, -14.4],
      ['J', -15.6, -5.2], ['K', -9.6, -4.8], ['L', -3.2, -6.6], ['P', 0, -23.2, 1]],
    links: ['A-B', 'B-C', 'B-D', 'D-E', 'E-F', 'E-G', 'F-P', 'F-I', 'G-I', 'H-I', 'H-J', 'J-K', 'K-L'] },
  { // 4 검은 솔밭: 세 길. 다 막을 돈은 없다.
    hero: [-3.4, -7.4],
    roads: { N: [[0, -30], [9, -30], [9, -24], [-7, -24], [-7, -15], [0, -15], doors.N], E: [[23, -27], [23, -17], [11, -17], [11, -9], [18, -9], [18, 0], doors.E],
      W: [[-22, -28], [-22, -18], [-13, -18], [-13, -9], [-20, -9], [-20, 0], doors.W] },
    plots: [['A', 4.6, -27], ['B', 1, -19.5], ['C', -3.5, -19.5], ['D', -4, -11.5], ['E', 17, -21], ['F', 15.6, -13], ['G', 14, -4.6], ['H', 10, -4.4], ['I', -17.5, -22.2],
      ['J', -17, -13.5], ['K', -15.6, -4.8], ['L', -11.4, -5.6], ['M', -10.2, -12.8], ['P', -10.4, -20.8, 1], ['Q', 5.4, -12, 1]],
    links: ['A-B', 'B-C', 'C-D', 'C-P', 'P-I', 'D-M', 'M-J', 'M-L', 'I-J', 'J-K', 'K-L', 'E-F', 'F-G', 'G-H', 'H-Q'] },
  { // 5 마지막 곳간: 배운 것 전부. 두 우두머리가 다른 길로 온다. R은 통나무 더미가 비운 자리다.
    hero: [-3.6, -8],
    roads: { N: [[23, -27], [23, -17], [14, -17], [14, -27], [4, -27], [4, -12], [0, -12], doors.N],
      W: [[-21, 9.5], [-10, 9.5], [-10, 3], [-21, 3], [-21, -8], [-11, -8], [-11, -12], [0, -12], doors.N],
      S: [[22, -9], [22, 9], [14, 9], [14, -7], [7, -7], [7, 0], doors.E] },
    plots: [['A', 17.9, -21.9], ['B', 9.2, -22.6], ['C', 9, -15.8], ['D', -0.2, -19], ['E', -4, -15.6], ['F', 3.9, -8.2], ['G', -15.6, 5.9], ['H', -16.4, -2.8], ['I', -16, -11.5],
      ['J', -6.6, -7.8], ['K', -12.4, -3.2], ['L', 18, 3], ['M', 18, -5], ['O', 10.5, -2.6], ['R', -0.2, -14.6], ['P', 9.6, -11.2, 1]],
    links: ['A-B', 'B-C', 'C-P', 'P-F', 'D-E', 'E-J', 'J-K', 'K-H', 'H-G', 'H-I', 'L-M', 'M-O', 'O-F', 'R-D', 'R-E'] },
];
const reach2 = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = dx * dx + dz * dz, t = len ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / len)) : 0;
  return (x - a[0] - t * dx) ** 2 + (z - a[1] - t * dz) ** 2;
};
export const roadGap = (map, x, z) => Math.sqrt(Math.min(...map.paths.flatMap(p => p.points.slice(1).map((b, i) => reach2(x, z, p.points[i], b)))));
const TREES = ['pine', 'pine', 'mapleRed', 'mapleOrange', 'pine', 'mapleYellow'], BRUSH = ['bush', 'rock', 'leafPile', 'mushroom', 'rock', 'fence'];
// 나무와 덤불: 길, 터, 굴, 곳간을 비켜 흩뿌린다. 씨앗이 판 번호라 늘 같다.
function decorOf(map, stage) {
  const { minX, maxX, minZ, maxZ } = map.bounds, list = [];
  const at = (i, k) => mix(5000 + stage, i, k);
  for (let i = 0; i < 1500 && list.length < 210; i++) {
    const x = minX + 0.6 + at(i, 1) * (maxX - minX - 1.2), z = minZ + 0.6 + at(i, 2) * (maxZ - minZ - 1.2);
    const edge = Math.min(x - minX, maxX - x, z - minZ, maxZ - z) < 4, tree = edge ? at(i, 3) < 0.85 : at(i, 3) < 0.35;
    const s = 0.75 + at(i, 4) * 0.5, space = (tree ? 1.5 : 0.7) * s;
    if (roadGap(map, x, z) < 1.2 + space || Math.hypot(x, z) < 4.4 + space || Math.hypot(x - map.heroStart[0], z - map.heroStart[1]) < space + 1) continue;
    if (map.plots.some(p => Math.hypot(p.x - x, p.z - z) < 1.3 + space || Math.hypot(p.pad[0] - x, p.pad[1] - z) < 0.9 + space)) continue;
    if (map.burrows.some(b => Math.hypot(b.x - x, b.z - z) < MOUTH_CLEAR.decor + space) || list.some(d => Math.hypot(d.x - x, d.z - z) < space * 0.8 + d.s * 0.7)) continue;
    const kinds = tree ? TREES : BRUSH;
    list.push({ kind: kinds[Math.floor(at(i, 5) * kinds.length)], x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, yaw: Math.round(at(i, 6) * 628) / 100, s: Math.round(s * 100) / 100, chapter: 1 });
  }
  return list;
}
// 터마다 발판 한 점: 길과 다른 터에서 가장 먼 쪽 2.2m. 화면은 안 그리지만 봇과 옛 코드가 읽는다.
function padOf(map, p, others) {
  let best = null, score = -Infinity;
  for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8, x = p[1] + 2.2 * Math.cos(a), z = p[2] + 2.2 * Math.sin(a);
    const gap = Math.min(roadGap(map, x, z) + 1, Math.hypot(x, z) - 3.6, ...others.filter(o => o !== p).map(o => Math.hypot(o[1] - x, o[2] - z) - 0.4));
    if (gap > score) { score = gap; best = [Math.round(x * 100) / 100, Math.round(z * 100) / 100]; }
  }
  return best;
}
function build(spec, i) {
  const b = MAP.bounds;
  const map = { bounds: b, footprint: MAP.footprint, barn: MAP.barn, heroStart: spec.hero, regions: [{ chapter: 1, rect: [b.minX, b.minZ, b.maxX, b.maxZ] }],
    paths: Object.entries(spec.roads).map(([id, points]) => ({ id, chapter: 1, air: false, points })), barricades: [], crateSpots: [], lateRoads: Object.freeze([...spec.late ?? []]),
    links: spec.links.map(pair => Object.freeze(pair.split('-'))) };
  // 굴: 늦게 열리는 길도 제 굴이 있으면 처음부터 적어 둔다 (late). 남의 굴에서 갈라지는 길은 굴이 없다.
  const mouths = map.paths.filter((p, i) => !map.paths.slice(0, i).some(q => q.points[0][0] === p.points[0][0] && q.points[0][1] === p.points[0][1]));
  map.burrows = mouths.map(({ id, points: [[x, z], [nx, nz]] }) => ({ ...(map.lateRoads.includes(id) && { late: true }), pathId: id, chapter: 1, x, z, yaw: Math.atan2(nx - x, nz - z), spawnD: 0, entryPointIndex: 0, s: 1.6 }));
  map.plots = spec.plots.map(p => ({ id: p[0], chapter: 1, x: p[1], z: p[2], pad: padOf(map, p, spec.plots), high: !!p[3] }));
  map.decor = decorOf(map, i + 1);
  return Object.freeze(map);
}
export const V5_MAPS = Object.freeze(SPEC.map(build));
