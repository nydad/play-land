// 3.8.0 봄숲 이야기: the two boards of 2부 and the heads each stage deals (SEQUEL F2, F3). Both boards are ENDLESS_MAP with only the `chapter` of each
// row changed (and the south-east wood left out), so every `p.chapter <= s.chapter` test of the sim reads them as it reads the story map. Which board
// a run plays (`orderOf`, campaigns.js) and which head of each logical road a stage opens (`dealOf`) are pure functions of the run's stored seed and
// the stage: nothing about the deal is saved.
//
// A leaf of the data layer (map.js, endless-forest.js and mix.js only): the sim (sim/forest.js), the view, the UI and the tools all deal through it.
// The tables marked "written by" are rewritten by tools/validate-data.mjs; the spring-deal test recounts them.
import { MAP } from '../map.js';
import { ENDLESS_MAP, CLEARINGS } from '../endless-forest.js';
import { mix } from '../mix.js';

// 4.0.0 풍차 언덕: `move`, the road a stage's first burrow move takes (movesOf).
export const SPRING_SALT = Object.freeze({ order: 0xc2b3, deal: 0xc1d1, move: 0xd7e3 });
// The south-east wood (버섯 숲 of the endless forest) is not on a 2부 board.
const GONE = new Set(['SE', 'SEb', 'T1', 'T2', 'southEast']);
// The woods by the stage that opens them: 솔숲 5, 꽃밭 9, 풍차 언덕 13.
const WOOD_HEADS = { Nn: 5, NE: 5, NEb: 5, Ws: 9, SW: 9, SWb: 9, Ss: 9, NW: 13, NWb: 13 };
const WOOD_REGIONS = { northEast: 5, southWest: 9, northWest: 13 };
const WOOD_PLOT = id => /^G\d$/.test(id) ? 5 : /^R\d$/.test(id) ? 9 : /^P\d$/.test(id) ? 13 : null;
// `we` opens the west before the east: the east bundle (its three heads and 1부's seven stage-2 sites) takes 3, the west (W and B1, W3) takes 2.
const WE_SWAP = { 2: 3, 3: 2 };

// head → its logical road (the road whose slot of the wave data its animals walk).
export const HEAD_ROAD = Object.freeze({ N: 'N', Nx: 'N', Nn: 'N', NW: 'N', NWb: 'N', E: 'E', Es: 'E', En: 'E', NE: 'E', NEb: 'E',
  W: 'W', Ws: 'W', SW: 'W', SWb: 'W', S: 'S', Ss: 'S' });
// The opening order: wave data is written in opening slots (slot N opens at stage 1, E at 2, W at 3, S at 4); slot → logical road per board.
export const SLOTS = Object.freeze(['N', 'E', 'W', 'S']);
export const SLOT_ROAD = Object.freeze({ ew: Object.freeze({ N: 'N', E: 'E', W: 'W', S: 'S' }), we: Object.freeze({ N: 'N', E: 'W', W: 'E', S: 'S' }) });
// The candidate heads of each logical road per act (SEQUEL F2). M2 writes act 1; 3.9.0 adds 솔숲 (2) and 꽃밭 (3); 4.0.0 풍차 언덕 (4) adds the
// windmill wood's NW and NWb to the north road (the length rule keeps only the far heads of each road: tools/spring-legal.mjs).
export const ACT_HEADS = Object.freeze({ 1: Object.freeze({ N: ['N', 'Nx'], E: ['E', 'Es', 'En'], W: ['W'], S: ['S'] }),
  2: Object.freeze({ N: ['N', 'Nx', 'Nn'], E: ['E', 'Es', 'En', 'NE', 'NEb'], W: ['W'], S: ['S'] }),
  3: Object.freeze({ N: ['N', 'Nx', 'Nn'], E: ['E', 'Es', 'En', 'NE', 'NEb'], W: ['W', 'Ws', 'SW', 'SWb'], S: ['S', 'Ss'] }),
  4: Object.freeze({ N: ['N', 'Nx', 'Nn', 'NW', 'NWb'], E: ['E', 'Es', 'En', 'NE', 'NEb'], W: ['W', 'Ws', 'SW', 'SWb'], S: ['S', 'Ss'] }) });
// 3.9.0: the heads of the act's own wood (validate-data's condition 4: a legal deal of acts 2-4 opens at least one of them).
export const ACT_NEW_HEADS = Object.freeze({ 2: Object.freeze(['Nn', 'NE', 'NEb']), 3: Object.freeze(['Ws', 'Ss', 'SW', 'SWb']), 4: Object.freeze(['NW', 'NWb']) });
export const ACT_FIRST = Object.freeze({ 1: 1, 2: 5, 3: 9, 4: 13 });
// The median head length (m, mouth to barn door) per act and logical road; two heads give the mean of the pair. Written by validate-data --spring-legal.
export const ACT_MEDIAN = Object.freeze({ 1: Object.freeze({ N: 95.65, E: 111.9, W: 106.4, S: 130.9 }),
  2: Object.freeze({ N: 92.4, E: 106.4, W: 106.4, S: 130.9 }),
  3: Object.freeze({ N: 92.4, E: 106.4, W: 119.15, S: 136.9 }),
  4: Object.freeze({ N: 99.4, E: 106.4, W: 119.15, S: 136.9 }) });
// Where a head's mouth is, in words for the briefing's deal line (the map is north-up, so these read the same from any camera).
export const HEAD_WORD = Object.freeze({ N: '원래 자리', E: '원래 자리', W: '원래 자리', S: '원래 자리', Nx: '서쪽 끝', Es: '남쪽 끝', En: '북쪽 끝',
  Nn: '숲 안쪽', NE: '솔숲 위쪽', NEb: '솔숲 옆쪽', Ws: '꽃밭 끝', SW: '꽃밭 안쪽', SWb: '꽃밭 서쪽', Ss: '꽃밭 동쪽', NW: '풍차 아래', NWb: '풍차 옆' });
export const actOfStage = stage => stage <= 4 ? 1 : stage <= 8 ? 2 : stage <= 12 ? 3 : 4;

function storyChapter(order, chapter) { return order === 'we' ? WE_SWAP[chapter] ?? chapter : chapter; }
function headChapter(order, p) { return WOOD_HEADS[p.id] ?? storyChapter(order, p.chapter); }
const inRect = (x, z, [x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1;

// forestGates' rule (map.js, not exported and not edited: SEQUEL §10 risk 2): split the shared edges at rectangle corners; each gate takes the
// later of the two regions it separates, one gate per 6 m of shared edge. A test holds gatesFor(MAP.regions) equal to MAP.barricades.
export function gatesFor(regions) {
  const first = (x, z) => regions.find(r => x >= r.rect[0] && x <= r.rect[2] && z >= r.rect[1] && z <= r.rect[3])?.chapter;
  const cuts = axis => [...new Set(regions.flatMap(({ rect }) => [rect[axis], rect[axis + 2]]))].sort((a, b) => a - b);
  const xs = cuts(0), zs = cuts(1), gates = [];
  function edge(x, z, dx, dz, length) {
    const a = first(x - dz * 0.1, z + dx * 0.1), b = first(x + dz * 0.1, z - dx * 0.1);
    if (!a || !b || a === b) return;
    const count = Math.ceil(length / 6);
    for (let i = 0; i < count; i++) {
      const shift = length * ((i + 0.5) / count - 0.5);
      gates.push({ chapter: Math.max(a, b), x: x + dx * shift, z: z + dz * shift, len: length / count, yaw: dx ? 0 : Math.PI / 2 });
    }
  }
  for (const x of xs) for (let j = 1; j < zs.length; j++) edge(x, (zs[j - 1] + zs[j]) / 2, 0, 1, zs[j] - zs[j - 1]);
  for (const z of zs) for (let i = 1; i < xs.length; i++) edge((xs[i - 1] + xs[i]) / 2, z, 1, 0, xs[i] - xs[i - 1]);
  return gates;
}

function deepFreeze(v) {
  if (v && typeof v === 'object' && !Object.isFrozen(v)) { Object.freeze(v); for (const k of Object.keys(v)) deepFreeze(v[k]); }
  return v;
}
// One board: ENDLESS_MAP's shared parts by reference (footprint, barn, hero start, decor, bounds), its chapter-bearing rows cloned.
function board(order) {
  const paths = ENDLESS_MAP.paths.filter(p => !GONE.has(p.id)).map(({ from, ...p }) => ({ ...p, chapter: headChapter(order, p) }));
  const chapterOf = new Map(paths.map(p => [p.id, p.chapter]));
  const story = MAP.regions.map(r => ({ ...r, chapter: storyChapter(order, r.chapter) }));
  const woods = CLEARINGS.filter(c => !GONE.has(c.id)).map(c => ({ ...c, chapter: WOOD_REGIONS[c.id] }));
  const regions = [...story, ...woods];
  const plots = ENDLESS_MAP.plots.filter(p => !GONE.has(p.id)).map(({ from, ...p }) => ({ ...p, chapter: WOOD_PLOT(p.id) ?? storyChapter(order, p.chapter) }));
  // A crate spot keeps the region it was drawn for (map.js draws eight per story region), with that region's 2부 chapter: on `ew` exactly 1부's.
  // (The first region containing a spot would hand stage 1 five of the east forest's spots, where region 1's rectangle overlaps it.)
  const crateSpots = MAP.crateSpots.filter(spot => regions.some(g => inRect(spot.x, spot.z, g.rect)))
    .map(spot => ({ ...spot, chapter: storyChapter(order, spot.chapter) }));
  const burrows = ENDLESS_MAP.burrows.filter(b => !GONE.has(b.pathId)).map(b => ({ ...b, chapter: chapterOf.get(b.pathId) }));
  // Only the new rows are frozen (shallowly): their points, rects and pads are MAP's own arrays, which this file must not freeze.
  const rows = list => Object.freeze(list.map(row => Object.freeze(row)));
  return Object.freeze({ ...ENDLESS_MAP, order, paths: rows(paths), regions: rows(regions), plots: rows(plots), crateSpots: rows(crateSpots),
    burrows: rows(burrows), barricades: rows(gatesFor(story)) });
}
export const SPRING_MAPS = Object.freeze({ ew: board('ew'), we: board('we') });
// Is this map a forest board (the endless forest or a 2부 board)? The view draws every one of them with view/forest.js.
export const forestBoard = map => map === ENDLESS_MAP || map === SPRING_MAPS.ew || map === SPRING_MAPS.we;
// The stage a 1부 row's `chapter` (a story region's, a decor prop's, a gate's) opens at on `map`: swapped on `we`, itself on every other board
// (the view's shared props and ground follow the board shown).
export const boardChapter = (map, chapter) => map.order ? storyChapter(map.order, chapter) : chapter;
// The regions open at `stage` on a 2부 board (the story's by stage, the woods from theirs): the sim handle's openRegions in 2부, so the camera, the
// minimap and the bot's walk grid frame the ground the hero may walk, not the whole forest board. Memoised: the camera re-frames on identity.
const opened = new Map();
export function springRegions(map, stage) {
  const key = map.order + ':' + stage;
  if (!opened.has(key)) opened.set(key, Object.freeze(map.regions.filter(r => r.chapter <= stage)));
  return opened.get(key);
}

// ---- Reach (the nominal Lv1 reach, 6.25 m from a tower's spot to a road's line: every family's Lv1 reach is at least this). ----
export const DEAL_REACH = 6.25;
function lineDistance(x, z, points) {
  let best = Infinity;
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i], dx = bx - ax, dz = bz - az, dd = dx * dx + dz * dz || 1;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / dd));
    best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u));
  }
  return best;
}
const reaches = (plot, points) => lineDistance(plot.x, plot.z, points) <= DEAL_REACH + 1e-9;
export const headLength = points => points.slice(1).reduce((n, [x, z], i) => n + Math.hypot(x - points[i][0], z - points[i][1]), 0);
const STORY_ROAD = new Map(MAP.paths.map(p => [p.id, p]));
// The logical roads a stage has open on a board (its slots so far, through the opening order).
export const openRoads = (order, stage) => SLOTS.slice(0, Math.min(stage, 4)).map(slot => SLOT_ROAD[order][slot]);
// The plots that rest under `heads` (slot → head) at `stage`: open before this stage, reached by 1부's road of the same logical roads (1부 put a road
// in their reach), and out of reach of every dealt head now. validate-data's condition 5 counts them; the bot, the grey sites and mayRest read them.
// 3.9.0: a wood's own plots (솔숲 G, 꽃밭 R) rest from the stage their wood opens when no dealt head reaches them (no 1부 road ever did); act 1
// has no wood plot open, so its lists are unchanged.
export function restingOf(order, stage, heads) {
  const map = SPRING_MAPS[order], roads = openRoads(order, stage);
  const story = roads.map(id => STORY_ROAD.get(id).points), open = Object.values(heads).map(id => map.paths.find(p => p.id === id).points);
  return map.plots.filter(p => (WOOD_PLOT(p.id) ? p.chapter <= stage : p.chapter < stage && story.some(points => reaches(p, points)))
    && !open.some(points => reaches(p, points))).map(p => p.id);
}
// Newly opened sites at `stage` that 1부 reaches and no dealt head does (validate-data's condition 2: a legal deal leaves none).
export function unreachedOf(order, stage, heads) {
  const map = SPRING_MAPS[order], roads = openRoads(order, stage);
  const story = roads.map(id => STORY_ROAD.get(id).points), open = Object.values(heads).map(id => map.paths.find(p => p.id === id).points);
  return map.plots.filter(p => p.chapter === stage && story.some(points => reaches(p, points)) && !open.some(points => reaches(p, points))).map(p => p.id);
}

// ---- Written by tools/validate-data.mjs --spring-legal --write (do not edit by hand). ----
// SPRING_LEGAL[order][stage]: the legal combinations (slot → head) in the tool's order. Stage 1 is always N alone (the learning stage).
export const SPRING_LEGAL = deepFreeze({
  ew: {
    1: [{ N: 'N' }],
    2: [{ N: 'N', E: 'E' }, { N: 'N', E: 'Es' }, { N: 'Nx', E: 'E' }, { N: 'Nx', E: 'Es' }],
    3: [{ N: 'N', E: 'E', W: 'W' }, { N: 'N', E: 'Es', W: 'W' }, { N: 'N', E: 'En', W: 'W' }, { N: 'Nx', E: 'E', W: 'W' }, { N: 'Nx', E: 'Es', W: 'W' }, { N: 'Nx', E: 'En', W: 'W' }],
    4: [{ N: 'N', E: 'E', W: 'W', S: 'S' }, { N: 'N', E: 'Es', W: 'W', S: 'S' }, { N: 'N', E: 'En', W: 'W', S: 'S' }, { N: 'Nx', E: 'E', W: 'W', S: 'S' }, { N: 'Nx', E: 'Es', W: 'W', S: 'S' }, { N: 'Nx', E: 'En', W: 'W', S: 'S' }],
    5: [{ N: 'N', E: 'NE', W: 'W', S: 'S' }, { N: 'N', E: 'NEb', W: 'W', S: 'S' }, { N: 'Nx', E: 'NE', W: 'W', S: 'S' }, { N: 'Nx', E: 'NEb', W: 'W', S: 'S' }, { N: 'Nn', E: 'E', W: 'W', S: 'S' }, { N: 'Nn', E: 'Es', W: 'W', S: 'S' }, { N: 'Nn', E: 'En', W: 'W', S: 'S' }, { N: 'Nn', E: 'NE', W: 'W', S: 'S' }, { N: 'Nn', E: 'NEb', W: 'W', S: 'S' }],
    6: [{ N: 'N', E: 'NE', W: 'W', S: 'S' }, { N: 'N', E: 'NEb', W: 'W', S: 'S' }, { N: 'Nx', E: 'NE', W: 'W', S: 'S' }, { N: 'Nx', E: 'NEb', W: 'W', S: 'S' }, { N: 'Nn', E: 'E', W: 'W', S: 'S' }, { N: 'Nn', E: 'Es', W: 'W', S: 'S' }, { N: 'Nn', E: 'En', W: 'W', S: 'S' }, { N: 'Nn', E: 'NE', W: 'W', S: 'S' }, { N: 'Nn', E: 'NEb', W: 'W', S: 'S' }],
    7: [{ N: 'N', E: 'NE', W: 'W', S: 'S' }, { N: 'N', E: 'NEb', W: 'W', S: 'S' }, { N: 'Nx', E: 'NE', W: 'W', S: 'S' }, { N: 'Nx', E: 'NEb', W: 'W', S: 'S' }, { N: 'Nn', E: 'E', W: 'W', S: 'S' }, { N: 'Nn', E: 'Es', W: 'W', S: 'S' }, { N: 'Nn', E: 'En', W: 'W', S: 'S' }, { N: 'Nn', E: 'NE', W: 'W', S: 'S' }, { N: 'Nn', E: 'NEb', W: 'W', S: 'S' }],
    8: [{ N: 'N', E: 'NE', W: 'W', S: 'S' }, { N: 'N', E: 'NEb', W: 'W', S: 'S' }, { N: 'Nx', E: 'NE', W: 'W', S: 'S' }, { N: 'Nx', E: 'NEb', W: 'W', S: 'S' }, { N: 'Nn', E: 'E', W: 'W', S: 'S' }, { N: 'Nn', E: 'Es', W: 'W', S: 'S' }, { N: 'Nn', E: 'En', W: 'W', S: 'S' }, { N: 'Nn', E: 'NE', W: 'W', S: 'S' }, { N: 'Nn', E: 'NEb', W: 'W', S: 'S' }],
    9: [{ N: 'N', E: 'NE', W: 'W', S: 'Ss' }, { N: 'N', E: 'NE', W: 'Ws', S: 'S' }, { N: 'N', E: 'NE', W: 'Ws', S: 'Ss' }, { N: 'N', E: 'NE', W: 'SW', S: 'S' }, { N: 'N', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'N', E: 'NE', W: 'SWb', S: 'S' }, { N: 'N', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'N', E: 'NEb', W: 'W', S: 'Ss' }, { N: 'N', E: 'NEb', W: 'Ws', S: 'S' }, { N: 'N', E: 'NEb', W: 'Ws', S: 'Ss' }, { N: 'N', E: 'NEb', W: 'SW', S: 'S' }, { N: 'N', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'N', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'N', E: 'NEb', W: 'SWb', S: 'Ss' }, { N: 'Nx', E: 'NE', W: 'W', S: 'Ss' }, { N: 'Nx', E: 'NE', W: 'Ws', S: 'S' }, { N: 'Nx', E: 'NE', W: 'Ws', S: 'Ss' }, { N: 'Nx', E: 'NE', W: 'SW', S: 'S' }, { N: 'Nx', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'Nx', E: 'NE', W: 'SWb', S: 'S' }, { N: 'Nx', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'Nx', E: 'NEb', W: 'W', S: 'Ss' }, { N: 'Nx', E: 'NEb', W: 'Ws', S: 'S' }, { N: 'Nx', E: 'NEb', W: 'Ws', S: 'Ss' }, { N: 'Nx', E: 'NEb', W: 'SW', S: 'S' }, { N: 'Nx', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'Nx', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'Nx', E: 'NEb', W: 'SWb', S: 'Ss' }, { N: 'Nn', E: 'NE', W: 'W', S: 'Ss' }, { N: 'Nn', E: 'NE', W: 'Ws', S: 'S' }, { N: 'Nn', E: 'NE', W: 'Ws', S: 'Ss' }, { N: 'Nn', E: 'NE', W: 'SW', S: 'S' }, { N: 'Nn', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'Nn', E: 'NE', W: 'SWb', S: 'S' }, { N: 'Nn', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'Nn', E: 'NEb', W: 'W', S: 'Ss' }, { N: 'Nn', E: 'NEb', W: 'Ws', S: 'S' }, { N: 'Nn', E: 'NEb', W: 'Ws', S: 'Ss' }, { N: 'Nn', E: 'NEb', W: 'SW', S: 'S' }, { N: 'Nn', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'Nn', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'Nn', E: 'NEb', W: 'SWb', S: 'Ss' }],
    10: [{ N: 'N', E: 'NE', W: 'W', S: 'Ss' }, { N: 'N', E: 'NE', W: 'Ws', S: 'S' }, { N: 'N', E: 'NE', W: 'Ws', S: 'Ss' }, { N: 'N', E: 'NE', W: 'SW', S: 'S' }, { N: 'N', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'N', E: 'NE', W: 'SWb', S: 'S' }, { N: 'N', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'N', E: 'NEb', W: 'W', S: 'Ss' }, { N: 'N', E: 'NEb', W: 'Ws', S: 'S' }, { N: 'N', E: 'NEb', W: 'Ws', S: 'Ss' }, { N: 'N', E: 'NEb', W: 'SW', S: 'S' }, { N: 'N', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'N', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'N', E: 'NEb', W: 'SWb', S: 'Ss' }, { N: 'Nx', E: 'NE', W: 'W', S: 'Ss' }, { N: 'Nx', E: 'NE', W: 'Ws', S: 'S' }, { N: 'Nx', E: 'NE', W: 'Ws', S: 'Ss' }, { N: 'Nx', E: 'NE', W: 'SW', S: 'S' }, { N: 'Nx', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'Nx', E: 'NE', W: 'SWb', S: 'S' }, { N: 'Nx', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'Nx', E: 'NEb', W: 'W', S: 'Ss' }, { N: 'Nx', E: 'NEb', W: 'Ws', S: 'S' }, { N: 'Nx', E: 'NEb', W: 'Ws', S: 'Ss' }, { N: 'Nx', E: 'NEb', W: 'SW', S: 'S' }, { N: 'Nx', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'Nx', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'Nx', E: 'NEb', W: 'SWb', S: 'Ss' }, { N: 'Nn', E: 'NE', W: 'W', S: 'Ss' }, { N: 'Nn', E: 'NE', W: 'Ws', S: 'S' }, { N: 'Nn', E: 'NE', W: 'Ws', S: 'Ss' }, { N: 'Nn', E: 'NE', W: 'SW', S: 'S' }, { N: 'Nn', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'Nn', E: 'NE', W: 'SWb', S: 'S' }, { N: 'Nn', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'Nn', E: 'NEb', W: 'W', S: 'Ss' }, { N: 'Nn', E: 'NEb', W: 'Ws', S: 'S' }, { N: 'Nn', E: 'NEb', W: 'Ws', S: 'Ss' }, { N: 'Nn', E: 'NEb', W: 'SW', S: 'S' }, { N: 'Nn', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'Nn', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'Nn', E: 'NEb', W: 'SWb', S: 'Ss' }],
    11: [{ N: 'N', E: 'NE', W: 'W', S: 'Ss' }, { N: 'N', E: 'NE', W: 'Ws', S: 'S' }, { N: 'N', E: 'NE', W: 'Ws', S: 'Ss' }, { N: 'N', E: 'NE', W: 'SW', S: 'S' }, { N: 'N', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'N', E: 'NE', W: 'SWb', S: 'S' }, { N: 'N', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'N', E: 'NEb', W: 'W', S: 'Ss' }, { N: 'N', E: 'NEb', W: 'Ws', S: 'S' }, { N: 'N', E: 'NEb', W: 'Ws', S: 'Ss' }, { N: 'N', E: 'NEb', W: 'SW', S: 'S' }, { N: 'N', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'N', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'N', E: 'NEb', W: 'SWb', S: 'Ss' }, { N: 'Nx', E: 'NE', W: 'W', S: 'Ss' }, { N: 'Nx', E: 'NE', W: 'Ws', S: 'S' }, { N: 'Nx', E: 'NE', W: 'Ws', S: 'Ss' }, { N: 'Nx', E: 'NE', W: 'SW', S: 'S' }, { N: 'Nx', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'Nx', E: 'NE', W: 'SWb', S: 'S' }, { N: 'Nx', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'Nx', E: 'NEb', W: 'W', S: 'Ss' }, { N: 'Nx', E: 'NEb', W: 'Ws', S: 'S' }, { N: 'Nx', E: 'NEb', W: 'Ws', S: 'Ss' }, { N: 'Nx', E: 'NEb', W: 'SW', S: 'S' }, { N: 'Nx', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'Nx', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'Nx', E: 'NEb', W: 'SWb', S: 'Ss' }, { N: 'Nn', E: 'NE', W: 'W', S: 'Ss' }, { N: 'Nn', E: 'NE', W: 'Ws', S: 'S' }, { N: 'Nn', E: 'NE', W: 'Ws', S: 'Ss' }, { N: 'Nn', E: 'NE', W: 'SW', S: 'S' }, { N: 'Nn', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'Nn', E: 'NE', W: 'SWb', S: 'S' }, { N: 'Nn', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'Nn', E: 'NEb', W: 'W', S: 'Ss' }, { N: 'Nn', E: 'NEb', W: 'Ws', S: 'S' }, { N: 'Nn', E: 'NEb', W: 'Ws', S: 'Ss' }, { N: 'Nn', E: 'NEb', W: 'SW', S: 'S' }, { N: 'Nn', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'Nn', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'Nn', E: 'NEb', W: 'SWb', S: 'Ss' }],
    12: [{ N: 'N', E: 'NE', W: 'W', S: 'Ss' }, { N: 'N', E: 'NE', W: 'Ws', S: 'S' }, { N: 'N', E: 'NE', W: 'Ws', S: 'Ss' }, { N: 'N', E: 'NE', W: 'SW', S: 'S' }, { N: 'N', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'N', E: 'NE', W: 'SWb', S: 'S' }, { N: 'N', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'N', E: 'NEb', W: 'W', S: 'Ss' }, { N: 'N', E: 'NEb', W: 'Ws', S: 'S' }, { N: 'N', E: 'NEb', W: 'Ws', S: 'Ss' }, { N: 'N', E: 'NEb', W: 'SW', S: 'S' }, { N: 'N', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'N', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'N', E: 'NEb', W: 'SWb', S: 'Ss' }, { N: 'Nx', E: 'NE', W: 'W', S: 'Ss' }, { N: 'Nx', E: 'NE', W: 'Ws', S: 'S' }, { N: 'Nx', E: 'NE', W: 'Ws', S: 'Ss' }, { N: 'Nx', E: 'NE', W: 'SW', S: 'S' }, { N: 'Nx', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'Nx', E: 'NE', W: 'SWb', S: 'S' }, { N: 'Nx', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'Nx', E: 'NEb', W: 'W', S: 'Ss' }, { N: 'Nx', E: 'NEb', W: 'Ws', S: 'S' }, { N: 'Nx', E: 'NEb', W: 'Ws', S: 'Ss' }, { N: 'Nx', E: 'NEb', W: 'SW', S: 'S' }, { N: 'Nx', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'Nx', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'Nx', E: 'NEb', W: 'SWb', S: 'Ss' }, { N: 'Nn', E: 'NE', W: 'W', S: 'Ss' }, { N: 'Nn', E: 'NE', W: 'Ws', S: 'S' }, { N: 'Nn', E: 'NE', W: 'Ws', S: 'Ss' }, { N: 'Nn', E: 'NE', W: 'SW', S: 'S' }, { N: 'Nn', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'Nn', E: 'NE', W: 'SWb', S: 'S' }, { N: 'Nn', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'Nn', E: 'NEb', W: 'W', S: 'Ss' }, { N: 'Nn', E: 'NEb', W: 'Ws', S: 'S' }, { N: 'Nn', E: 'NEb', W: 'Ws', S: 'Ss' }, { N: 'Nn', E: 'NEb', W: 'SW', S: 'S' }, { N: 'Nn', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'Nn', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'Nn', E: 'NEb', W: 'SWb', S: 'Ss' }],
    13: [{ N: 'NW', E: 'NE', W: 'SW', S: 'S' }, { N: 'NW', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'NW', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'NW', E: 'NEb', W: 'SW', S: 'S' }, { N: 'NW', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'NW', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'NW', E: 'NEb', W: 'SWb', S: 'Ss' }, { N: 'NWb', E: 'NE', W: 'SW', S: 'S' }, { N: 'NWb', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'NWb', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'NWb', E: 'NEb', W: 'SW', S: 'S' }, { N: 'NWb', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'NWb', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'NWb', E: 'NEb', W: 'SWb', S: 'Ss' }],
    14: [{ N: 'NW', E: 'NE', W: 'SW', S: 'S' }, { N: 'NW', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'NW', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'NW', E: 'NEb', W: 'SW', S: 'S' }, { N: 'NW', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'NW', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'NW', E: 'NEb', W: 'SWb', S: 'Ss' }, { N: 'NWb', E: 'NE', W: 'SW', S: 'S' }, { N: 'NWb', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'NWb', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'NWb', E: 'NEb', W: 'SW', S: 'S' }, { N: 'NWb', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'NWb', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'NWb', E: 'NEb', W: 'SWb', S: 'Ss' }],
    15: [{ N: 'NW', E: 'NE', W: 'SW', S: 'S' }, { N: 'NW', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'NW', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'NW', E: 'NEb', W: 'SW', S: 'S' }, { N: 'NW', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'NW', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'NW', E: 'NEb', W: 'SWb', S: 'Ss' }, { N: 'NWb', E: 'NE', W: 'SW', S: 'S' }, { N: 'NWb', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'NWb', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'NWb', E: 'NEb', W: 'SW', S: 'S' }, { N: 'NWb', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'NWb', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'NWb', E: 'NEb', W: 'SWb', S: 'Ss' }],
    16: [{ N: 'NW', E: 'NE', W: 'SW', S: 'S' }, { N: 'NW', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'NW', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'NW', E: 'NEb', W: 'SW', S: 'S' }, { N: 'NW', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'NW', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'NW', E: 'NEb', W: 'SWb', S: 'Ss' }, { N: 'NWb', E: 'NE', W: 'SW', S: 'S' }, { N: 'NWb', E: 'NE', W: 'SW', S: 'Ss' }, { N: 'NWb', E: 'NE', W: 'SWb', S: 'Ss' }, { N: 'NWb', E: 'NEb', W: 'SW', S: 'S' }, { N: 'NWb', E: 'NEb', W: 'SW', S: 'Ss' }, { N: 'NWb', E: 'NEb', W: 'SWb', S: 'S' }, { N: 'NWb', E: 'NEb', W: 'SWb', S: 'Ss' }],
  },
  we: {
    1: [{ N: 'N' }],
    2: [{ N: 'N', E: 'W' }, { N: 'Nx', E: 'W' }],
    3: [{ N: 'N', E: 'W', W: 'E' }, { N: 'N', E: 'W', W: 'Es' }, { N: 'Nx', E: 'W', W: 'E' }, { N: 'Nx', E: 'W', W: 'Es' }],
    4: [{ N: 'N', E: 'W', W: 'E', S: 'S' }, { N: 'N', E: 'W', W: 'Es', S: 'S' }, { N: 'N', E: 'W', W: 'En', S: 'S' }, { N: 'Nx', E: 'W', W: 'E', S: 'S' }, { N: 'Nx', E: 'W', W: 'Es', S: 'S' }, { N: 'Nx', E: 'W', W: 'En', S: 'S' }],
    5: [{ N: 'N', E: 'W', W: 'NE', S: 'S' }, { N: 'N', E: 'W', W: 'NEb', S: 'S' }, { N: 'Nx', E: 'W', W: 'NE', S: 'S' }, { N: 'Nx', E: 'W', W: 'NEb', S: 'S' }, { N: 'Nn', E: 'W', W: 'E', S: 'S' }, { N: 'Nn', E: 'W', W: 'Es', S: 'S' }, { N: 'Nn', E: 'W', W: 'En', S: 'S' }, { N: 'Nn', E: 'W', W: 'NE', S: 'S' }, { N: 'Nn', E: 'W', W: 'NEb', S: 'S' }],
    6: [{ N: 'N', E: 'W', W: 'NE', S: 'S' }, { N: 'N', E: 'W', W: 'NEb', S: 'S' }, { N: 'Nx', E: 'W', W: 'NE', S: 'S' }, { N: 'Nx', E: 'W', W: 'NEb', S: 'S' }, { N: 'Nn', E: 'W', W: 'E', S: 'S' }, { N: 'Nn', E: 'W', W: 'Es', S: 'S' }, { N: 'Nn', E: 'W', W: 'En', S: 'S' }, { N: 'Nn', E: 'W', W: 'NE', S: 'S' }, { N: 'Nn', E: 'W', W: 'NEb', S: 'S' }],
    7: [{ N: 'N', E: 'W', W: 'NE', S: 'S' }, { N: 'N', E: 'W', W: 'NEb', S: 'S' }, { N: 'Nx', E: 'W', W: 'NE', S: 'S' }, { N: 'Nx', E: 'W', W: 'NEb', S: 'S' }, { N: 'Nn', E: 'W', W: 'E', S: 'S' }, { N: 'Nn', E: 'W', W: 'Es', S: 'S' }, { N: 'Nn', E: 'W', W: 'En', S: 'S' }, { N: 'Nn', E: 'W', W: 'NE', S: 'S' }, { N: 'Nn', E: 'W', W: 'NEb', S: 'S' }],
    8: [{ N: 'N', E: 'W', W: 'NE', S: 'S' }, { N: 'N', E: 'W', W: 'NEb', S: 'S' }, { N: 'Nx', E: 'W', W: 'NE', S: 'S' }, { N: 'Nx', E: 'W', W: 'NEb', S: 'S' }, { N: 'Nn', E: 'W', W: 'E', S: 'S' }, { N: 'Nn', E: 'W', W: 'Es', S: 'S' }, { N: 'Nn', E: 'W', W: 'En', S: 'S' }, { N: 'Nn', E: 'W', W: 'NE', S: 'S' }, { N: 'Nn', E: 'W', W: 'NEb', S: 'S' }],
    9: [{ N: 'N', E: 'W', W: 'NE', S: 'Ss' }, { N: 'N', E: 'W', W: 'NEb', S: 'Ss' }, { N: 'N', E: 'Ws', W: 'NE', S: 'S' }, { N: 'N', E: 'Ws', W: 'NE', S: 'Ss' }, { N: 'N', E: 'Ws', W: 'NEb', S: 'S' }, { N: 'N', E: 'Ws', W: 'NEb', S: 'Ss' }, { N: 'N', E: 'SW', W: 'NE', S: 'S' }, { N: 'N', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'N', E: 'SW', W: 'NEb', S: 'S' }, { N: 'N', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'N', E: 'SWb', W: 'NE', S: 'S' }, { N: 'N', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'N', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'N', E: 'SWb', W: 'NEb', S: 'Ss' }, { N: 'Nx', E: 'W', W: 'NE', S: 'Ss' }, { N: 'Nx', E: 'W', W: 'NEb', S: 'Ss' }, { N: 'Nx', E: 'Ws', W: 'NE', S: 'S' }, { N: 'Nx', E: 'Ws', W: 'NE', S: 'Ss' }, { N: 'Nx', E: 'Ws', W: 'NEb', S: 'S' }, { N: 'Nx', E: 'Ws', W: 'NEb', S: 'Ss' }, { N: 'Nx', E: 'SW', W: 'NE', S: 'S' }, { N: 'Nx', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'Nx', E: 'SW', W: 'NEb', S: 'S' }, { N: 'Nx', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'Nx', E: 'SWb', W: 'NE', S: 'S' }, { N: 'Nx', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'Nx', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'Nx', E: 'SWb', W: 'NEb', S: 'Ss' }, { N: 'Nn', E: 'W', W: 'NE', S: 'Ss' }, { N: 'Nn', E: 'W', W: 'NEb', S: 'Ss' }, { N: 'Nn', E: 'Ws', W: 'NE', S: 'S' }, { N: 'Nn', E: 'Ws', W: 'NE', S: 'Ss' }, { N: 'Nn', E: 'Ws', W: 'NEb', S: 'S' }, { N: 'Nn', E: 'Ws', W: 'NEb', S: 'Ss' }, { N: 'Nn', E: 'SW', W: 'NE', S: 'S' }, { N: 'Nn', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'Nn', E: 'SW', W: 'NEb', S: 'S' }, { N: 'Nn', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'Nn', E: 'SWb', W: 'NE', S: 'S' }, { N: 'Nn', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'Nn', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'Nn', E: 'SWb', W: 'NEb', S: 'Ss' }],
    10: [{ N: 'N', E: 'W', W: 'NE', S: 'Ss' }, { N: 'N', E: 'W', W: 'NEb', S: 'Ss' }, { N: 'N', E: 'Ws', W: 'NE', S: 'S' }, { N: 'N', E: 'Ws', W: 'NE', S: 'Ss' }, { N: 'N', E: 'Ws', W: 'NEb', S: 'S' }, { N: 'N', E: 'Ws', W: 'NEb', S: 'Ss' }, { N: 'N', E: 'SW', W: 'NE', S: 'S' }, { N: 'N', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'N', E: 'SW', W: 'NEb', S: 'S' }, { N: 'N', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'N', E: 'SWb', W: 'NE', S: 'S' }, { N: 'N', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'N', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'N', E: 'SWb', W: 'NEb', S: 'Ss' }, { N: 'Nx', E: 'W', W: 'NE', S: 'Ss' }, { N: 'Nx', E: 'W', W: 'NEb', S: 'Ss' }, { N: 'Nx', E: 'Ws', W: 'NE', S: 'S' }, { N: 'Nx', E: 'Ws', W: 'NE', S: 'Ss' }, { N: 'Nx', E: 'Ws', W: 'NEb', S: 'S' }, { N: 'Nx', E: 'Ws', W: 'NEb', S: 'Ss' }, { N: 'Nx', E: 'SW', W: 'NE', S: 'S' }, { N: 'Nx', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'Nx', E: 'SW', W: 'NEb', S: 'S' }, { N: 'Nx', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'Nx', E: 'SWb', W: 'NE', S: 'S' }, { N: 'Nx', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'Nx', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'Nx', E: 'SWb', W: 'NEb', S: 'Ss' }, { N: 'Nn', E: 'W', W: 'NE', S: 'Ss' }, { N: 'Nn', E: 'W', W: 'NEb', S: 'Ss' }, { N: 'Nn', E: 'Ws', W: 'NE', S: 'S' }, { N: 'Nn', E: 'Ws', W: 'NE', S: 'Ss' }, { N: 'Nn', E: 'Ws', W: 'NEb', S: 'S' }, { N: 'Nn', E: 'Ws', W: 'NEb', S: 'Ss' }, { N: 'Nn', E: 'SW', W: 'NE', S: 'S' }, { N: 'Nn', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'Nn', E: 'SW', W: 'NEb', S: 'S' }, { N: 'Nn', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'Nn', E: 'SWb', W: 'NE', S: 'S' }, { N: 'Nn', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'Nn', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'Nn', E: 'SWb', W: 'NEb', S: 'Ss' }],
    11: [{ N: 'N', E: 'W', W: 'NE', S: 'Ss' }, { N: 'N', E: 'W', W: 'NEb', S: 'Ss' }, { N: 'N', E: 'Ws', W: 'NE', S: 'S' }, { N: 'N', E: 'Ws', W: 'NE', S: 'Ss' }, { N: 'N', E: 'Ws', W: 'NEb', S: 'S' }, { N: 'N', E: 'Ws', W: 'NEb', S: 'Ss' }, { N: 'N', E: 'SW', W: 'NE', S: 'S' }, { N: 'N', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'N', E: 'SW', W: 'NEb', S: 'S' }, { N: 'N', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'N', E: 'SWb', W: 'NE', S: 'S' }, { N: 'N', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'N', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'N', E: 'SWb', W: 'NEb', S: 'Ss' }, { N: 'Nx', E: 'W', W: 'NE', S: 'Ss' }, { N: 'Nx', E: 'W', W: 'NEb', S: 'Ss' }, { N: 'Nx', E: 'Ws', W: 'NE', S: 'S' }, { N: 'Nx', E: 'Ws', W: 'NE', S: 'Ss' }, { N: 'Nx', E: 'Ws', W: 'NEb', S: 'S' }, { N: 'Nx', E: 'Ws', W: 'NEb', S: 'Ss' }, { N: 'Nx', E: 'SW', W: 'NE', S: 'S' }, { N: 'Nx', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'Nx', E: 'SW', W: 'NEb', S: 'S' }, { N: 'Nx', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'Nx', E: 'SWb', W: 'NE', S: 'S' }, { N: 'Nx', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'Nx', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'Nx', E: 'SWb', W: 'NEb', S: 'Ss' }, { N: 'Nn', E: 'W', W: 'NE', S: 'Ss' }, { N: 'Nn', E: 'W', W: 'NEb', S: 'Ss' }, { N: 'Nn', E: 'Ws', W: 'NE', S: 'S' }, { N: 'Nn', E: 'Ws', W: 'NE', S: 'Ss' }, { N: 'Nn', E: 'Ws', W: 'NEb', S: 'S' }, { N: 'Nn', E: 'Ws', W: 'NEb', S: 'Ss' }, { N: 'Nn', E: 'SW', W: 'NE', S: 'S' }, { N: 'Nn', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'Nn', E: 'SW', W: 'NEb', S: 'S' }, { N: 'Nn', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'Nn', E: 'SWb', W: 'NE', S: 'S' }, { N: 'Nn', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'Nn', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'Nn', E: 'SWb', W: 'NEb', S: 'Ss' }],
    12: [{ N: 'N', E: 'W', W: 'NE', S: 'Ss' }, { N: 'N', E: 'W', W: 'NEb', S: 'Ss' }, { N: 'N', E: 'Ws', W: 'NE', S: 'S' }, { N: 'N', E: 'Ws', W: 'NE', S: 'Ss' }, { N: 'N', E: 'Ws', W: 'NEb', S: 'S' }, { N: 'N', E: 'Ws', W: 'NEb', S: 'Ss' }, { N: 'N', E: 'SW', W: 'NE', S: 'S' }, { N: 'N', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'N', E: 'SW', W: 'NEb', S: 'S' }, { N: 'N', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'N', E: 'SWb', W: 'NE', S: 'S' }, { N: 'N', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'N', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'N', E: 'SWb', W: 'NEb', S: 'Ss' }, { N: 'Nx', E: 'W', W: 'NE', S: 'Ss' }, { N: 'Nx', E: 'W', W: 'NEb', S: 'Ss' }, { N: 'Nx', E: 'Ws', W: 'NE', S: 'S' }, { N: 'Nx', E: 'Ws', W: 'NE', S: 'Ss' }, { N: 'Nx', E: 'Ws', W: 'NEb', S: 'S' }, { N: 'Nx', E: 'Ws', W: 'NEb', S: 'Ss' }, { N: 'Nx', E: 'SW', W: 'NE', S: 'S' }, { N: 'Nx', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'Nx', E: 'SW', W: 'NEb', S: 'S' }, { N: 'Nx', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'Nx', E: 'SWb', W: 'NE', S: 'S' }, { N: 'Nx', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'Nx', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'Nx', E: 'SWb', W: 'NEb', S: 'Ss' }, { N: 'Nn', E: 'W', W: 'NE', S: 'Ss' }, { N: 'Nn', E: 'W', W: 'NEb', S: 'Ss' }, { N: 'Nn', E: 'Ws', W: 'NE', S: 'S' }, { N: 'Nn', E: 'Ws', W: 'NE', S: 'Ss' }, { N: 'Nn', E: 'Ws', W: 'NEb', S: 'S' }, { N: 'Nn', E: 'Ws', W: 'NEb', S: 'Ss' }, { N: 'Nn', E: 'SW', W: 'NE', S: 'S' }, { N: 'Nn', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'Nn', E: 'SW', W: 'NEb', S: 'S' }, { N: 'Nn', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'Nn', E: 'SWb', W: 'NE', S: 'S' }, { N: 'Nn', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'Nn', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'Nn', E: 'SWb', W: 'NEb', S: 'Ss' }],
    13: [{ N: 'NW', E: 'SW', W: 'NE', S: 'S' }, { N: 'NW', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'NW', E: 'SW', W: 'NEb', S: 'S' }, { N: 'NW', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'NW', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'NW', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'NW', E: 'SWb', W: 'NEb', S: 'Ss' }, { N: 'NWb', E: 'SW', W: 'NE', S: 'S' }, { N: 'NWb', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'NWb', E: 'SW', W: 'NEb', S: 'S' }, { N: 'NWb', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'NWb', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'NWb', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'NWb', E: 'SWb', W: 'NEb', S: 'Ss' }],
    14: [{ N: 'NW', E: 'SW', W: 'NE', S: 'S' }, { N: 'NW', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'NW', E: 'SW', W: 'NEb', S: 'S' }, { N: 'NW', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'NW', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'NW', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'NW', E: 'SWb', W: 'NEb', S: 'Ss' }, { N: 'NWb', E: 'SW', W: 'NE', S: 'S' }, { N: 'NWb', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'NWb', E: 'SW', W: 'NEb', S: 'S' }, { N: 'NWb', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'NWb', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'NWb', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'NWb', E: 'SWb', W: 'NEb', S: 'Ss' }],
    15: [{ N: 'NW', E: 'SW', W: 'NE', S: 'S' }, { N: 'NW', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'NW', E: 'SW', W: 'NEb', S: 'S' }, { N: 'NW', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'NW', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'NW', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'NW', E: 'SWb', W: 'NEb', S: 'Ss' }, { N: 'NWb', E: 'SW', W: 'NE', S: 'S' }, { N: 'NWb', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'NWb', E: 'SW', W: 'NEb', S: 'S' }, { N: 'NWb', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'NWb', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'NWb', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'NWb', E: 'SWb', W: 'NEb', S: 'Ss' }],
    16: [{ N: 'NW', E: 'SW', W: 'NE', S: 'S' }, { N: 'NW', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'NW', E: 'SW', W: 'NEb', S: 'S' }, { N: 'NW', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'NW', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'NW', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'NW', E: 'SWb', W: 'NEb', S: 'Ss' }, { N: 'NWb', E: 'SW', W: 'NE', S: 'S' }, { N: 'NWb', E: 'SW', W: 'NE', S: 'Ss' }, { N: 'NWb', E: 'SW', W: 'NEb', S: 'S' }, { N: 'NWb', E: 'SW', W: 'NEb', S: 'Ss' }, { N: 'NWb', E: 'SWb', W: 'NE', S: 'Ss' }, { N: 'NWb', E: 'SWb', W: 'NEb', S: 'S' }, { N: 'NWb', E: 'SWb', W: 'NEb', S: 'Ss' }],
  },
});
// SPRING_RESTING[order][stage]: the sites that rest under some legal combination (mayRest's list in 2부).
export const SPRING_RESTING = deepFreeze({
  ew: { 1: [], 2: [], 3: ['C1'], 4: [], 5: ['G1', 'G4', 'G5'], 6: ['G1', 'G4', 'G5'], 7: ['G1', 'G4', 'G5'], 8: ['G1', 'G4', 'G5'], 9: ['G5', 'R2', 'R3', 'R4', 'R5'], 10: ['G5', 'R2', 'R3', 'R4', 'R5'], 11: ['G5', 'R2', 'R3', 'R4', 'R5'], 12: ['G5', 'R2', 'R3', 'R4', 'R5'], 13: ['G5', 'R3'], 14: ['G5', 'R3'], 15: ['G5', 'R3'], 16: ['G5', 'R3'] },
  we: { 1: [], 2: [], 3: [], 4: [], 5: ['G1', 'G4', 'G5'], 6: ['G1', 'G4', 'G5'], 7: ['G1', 'G4', 'G5'], 8: ['G1', 'G4', 'G5'], 9: ['G5', 'R2', 'R3', 'R4', 'R5'], 10: ['G5', 'R2', 'R3', 'R4', 'R5'], 11: ['G5', 'R2', 'R3', 'R4', 'R5'], 12: ['G5', 'R2', 'R3', 'R4', 'R5'], 13: ['G5', 'R3'], 14: ['G5', 'R3'], 15: ['G5', 'R3'], 16: ['G5', 'R3'] },
});

// ---- The deal (pure, memoised by (runSeed, stage)). ----
const MOUTH = new Map(ENDLESS_MAP.burrows.map(b => [b.pathId, b]));
const moved = (a, b) => Math.hypot(MOUTH.get(a).x - MOUTH.get(b).x, MOUTH.get(a).z - MOUTH.get(b).z) > 12;
const deals = new Map();
// The board stage `stage` of run seed `runSeed` plays: {order, heads: slot → head, openPaths: [head…] in slot order, resting: [plotId…]}.
// SEQUEL F3's "different board" skip: a combination that opens no new road and moves no open road's mouth more than 12 m is passed over for
// the next one (wrapping); none qualifying keeps the drawn one. Every act-1 stage opens a road, so it never fires before M3's acts.
// Throws for a stage this build has no legal list for, so nothing deals an unbuilt stage by accident.
export function dealOf(runSeed, stage) {
  const key = (runSeed >>> 0) + ':' + stage;
  let deal = deals.get(key);
  if (deal) return deal;
  const order = mix(runSeed, 0, SPRING_SALT.order) < 0.5 ? 'ew' : 'we', legal = SPRING_LEGAL[order][stage];
  if (!legal?.length) throw Error('noDeal');
  const prev = stage > 1 ? dealOf(runSeed, stage - 1) : null;
  const differs = combo => !prev || Object.keys(combo).some(slot => !prev.heads[slot] || moved(prev.heads[slot], combo[slot]));
  const drawn = Math.floor(mix(runSeed, stage, SPRING_SALT.deal) * legal.length);
  let pick = drawn;
  for (let i = 0; i < legal.length; i++) if (differs(legal[(drawn + i) % legal.length])) { pick = (drawn + i) % legal.length; break; }
  const heads = legal[pick];
  deal = Object.freeze({ order, heads, openPaths: Object.freeze(SLOTS.filter(slot => heads[slot]).map(slot => heads[slot])),
    resting: Object.freeze(restingOf(order, stage, heads)) });
  deals.set(key, deal);
  return deal;
}
// ---- 4.0.0 풍차 언덕: burrow moves (pure, memoised by (runSeed, stage)). ----
// MOVES[stage]: the local waves (1-based) before which one open road's burrow moves to its other site. A move happens between waves only: the sim
// holds the countdown until the field is clear (sim/forest.js, as the endless forest's change), and the forecast tells it one wave ahead.
export const MOVES = Object.freeze({ 13: Object.freeze([4]), 14: Object.freeze([3, 5]), 15: Object.freeze([3, 5]), 16: Object.freeze([3]) });
// The two sites of each road that can move: of act 4's legal heads only the east road's (NE, NEb: 13.0 m apart) and the south road's (S, Ss:
// exactly 12.0 m) mouths are 12 m or more apart (NW-NWb 8.1 m, SW-SWb 7.0 m), so only those two roads move.
const TOGGLE = Object.freeze({ NE: 'NEb', NEb: 'NE', S: 'Ss', Ss: 'S' });
export const MOVE_GAP = 12;
const mouthGap = (a, b) => Math.hypot(MOUTH.get(a).x - MOUTH.get(b).x, MOUTH.get(a).z - MOUTH.get(b).z);
export const sameList = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => v === b[i]);
// A move of logical road `road` from `heads` (slot → head) at `stage`, or null: its head toggles to the road's other site, the mouth shifts at least
// MOVE_GAP m (S-Ss is exactly 12.0: compared with a hair's slack), and the new heads are a legal deal of the stage (the written list, whose own
// object is returned, so a move board's heads are frozen and shared).
function moveOf(order, stage, heads, road) {
  const slot = SLOTS.find(sl => heads[sl] && HEAD_ROAD[heads[sl]] === road), to = slot ? TOGGLE[heads[slot]] : null;
  if (!to || mouthGap(heads[slot], to) < MOVE_GAP - 1e-6) return null;
  const next = SPRING_LEGAL[order][stage]?.find(h => SLOTS.every(sl => h[sl] === (sl === slot ? to : heads[sl])));
  return next ? { road, from: heads[slot], to, heads: next } : null;
}
// The moves of a stage from the deal `heads` on board `order`, the first trying road `first` ('E' or 'S'): [{wave, road, from, to, heads}] in wave
// order, each `heads` the board from that wave on. The first takes `first`, the other road when that toggle is not legal; a second takes the road
// the first did not, or toggles the first back. Throws when no move is legal (validate-data runs every legal deal and both first roads).
export function movesFrom(order, stage, heads, first) {
  const out = [], other = road => road === 'E' ? 'S' : 'E';
  for (const wave of MOVES[stage] ?? []) {
    const done = out[0]?.road, tries = done ? [other(done), done] : [first, other(first)];
    const step = tries.map(road => moveOf(order, stage, heads, road)).find(Boolean);
    if (!step) throw Error('noMove');
    heads = step.heads;
    out.push(Object.freeze({ wave, ...step }));
  }
  return Object.freeze(out);
}
const movesMemo = new Map();
// The burrow moves of stage `stage` of run seed `runSeed` (movesFrom on its deal; the first road by mix(runSeed, stage, SPRING_SALT.move)).
// [] for a stage without MOVES.
export function movesOf(runSeed, stage) {
  const key = (runSeed >>> 0) + ':' + stage;
  let out = movesMemo.get(key);
  if (!out) {
    const deal = MOVES[stage] ? dealOf(runSeed, stage) : null;
    out = deal ? movesFrom(deal.order, stage, deal.heads, mix(runSeed, stage, SPRING_SALT.move) < 0.5 ? 'E' : 'S') : Object.freeze([]);
    movesMemo.set(key, out);
  }
  return out;
}
// How many of the stage's moves have happened by local wave `wave` (1-based).
const stepAt = (runSeed, stage, wave) => movesOf(runSeed, stage).filter(m => m.wave <= wave).length;
const boards = new Map();
// The board live in local wave `wave` (1-based) of a stage: dealOf's with every move of a wave up to it applied ({order, heads, openPaths, resting,
// step}, `step` the moves applied). dealOf's own object before the first move and on a stage without moves. Memoised, frozen.
export function dealAt(runSeed, stage, wave = 1) {
  const step = MOVES[stage] ? stepAt(runSeed, stage, wave) : 0;
  if (!step) return dealOf(runSeed, stage);
  const key = (runSeed >>> 0) + ':' + stage + ':' + step;
  let board = boards.get(key);
  if (!board) {
    const order = dealOf(runSeed, stage).order, heads = movesOf(runSeed, stage)[step - 1].heads;
    board = Object.freeze({ order, heads, openPaths: Object.freeze(SLOTS.filter(slot => heads[slot]).map(slot => heads[slot])),
      resting: Object.freeze(restingOf(order, stage, heads)), step });
    boards.set(key, board);
  }
  return board;
}
// The board of a stage whose open heads are `openPaths` (a state's s.openPaths): the latest of its boards that opens exactly them, else its first.
// The UI derives the live board from the state with it (the sim keeps c.springWave; nothing about a move is saved). A second move that takes the
// first road back opens the deal's heads again: that names the later board, with the same heads, so the same resting sites and levels.
export function boardOfPaths(runSeed, stage, openPaths) {
  const moves = MOVES[stage] ? movesOf(runSeed, stage) : [];
  for (let i = moves.length; i > 0; i--) {
    const board = dealAt(runSeed, stage, moves[i - 1].wave);
    if (sameList(board.openPaths, openPaths)) return board;
  }
  return dealOf(runSeed, stage);
}
// The last board of a stage (the one its finale is played on: what the next stage's deal line and new roads compare with).
export const lastBoard = (runSeed, stage) => dealAt(runSeed, stage, Infinity);

// 3.9.0: the opening slot a dealt head walks (`heads`: a deal's slot → head), or null. 2부 grows its burrows by slot (data/burrows.js grownAt,
// burrowLevel read with it): the twin lanes, the briefing's growth line and the burrow's look.
export const slotOfHead = (heads, id) => SLOTS.find(slot => heads[slot] === id) ?? null;
// 4.0.0: the opening slot head `id` walks on any board of stage `stage` (its deal or a board after one of its burrow moves: a move keeps the slot),
// or null. The burrow readers (ui/world.js, ui/forecast.js, ui/briefing.js, view/roads.js, view/index.js) ask with it, so a moved burrow keeps its level.
export function slotOnStage(runSeed, stage, id) {
  const slot = slotOfHead(dealOf(runSeed, stage).heads, id);
  if (slot || !MOVES[stage]) return slot;
  return SLOTS.find(sl => movesOf(runSeed, stage).some(m => m.to === id && m.heads[sl] === id)) ?? null;
}
// The heads open at any stage up to `stage` (the abandoned spurs that get saplings: view/forest.js). 4.0.0: every board of the earlier stages, and
// of this one the first `step + 1` (its moves so far).
export function dugOf(runSeed, stage, step = 0) {
  const out = new Set();
  for (let st = 1; st <= stage; st++) {
    for (const id of dealOf(runSeed, st).openPaths) out.add(id);
    for (const m of MOVES[st] ? movesOf(runSeed, st).slice(0, st < stage ? Infinity : step) : []) out.add(m.to);
  }
  return out;
}

// A wave as it is played on a board: every group's `path` (an opening slot) becomes that slot's dealt head. Memoised on the input wave, then by
// the heads, so the same input gives the same frozen object every time (sim/waves.js scheduledGroups matches groups by identity, the damage
// forecast caches rows by group). The input row is never changed.
const dealt = new WeakMap();
export function dealtWave(wave, heads) {
  if (!wave) return wave;
  let byHeads = dealt.get(wave);
  if (!byHeads) dealt.set(wave, byHeads = new Map());
  const key = SLOTS.map(slot => heads[slot] ?? '-').join('/');
  let out = byHeads.get(key);
  if (!out) {
    out = Object.freeze({ ...wave, groups: Object.freeze(wave.groups.map(g => Object.freeze({ ...g, path: heads[g.path] ?? g.path }))) });
    byHeads.set(key, out);
  }
  return out;
}

// The ForestView layout of a stage (view/forest.js), in forestLayout's shape: `k` the stage, `open` the dealt heads, `bases` their logical roads,
// `clearings` the woods open by the stage, `dug` every head dealt so far. 4.0.0: `step`, the stage's moves made (its board after them).
export function springLayout(runSeed, stage, step = 0) {
  const moves = MOVES[stage] ? movesOf(runSeed, stage) : [], deal = step > 0 && moves.length ? dealAt(runSeed, stage, moves[Math.min(step, moves.length) - 1].wave)
    : dealOf(runSeed, stage), map = SPRING_MAPS[deal.order];
  return { k: stage, epoch: 0, open: [...deal.openPaths], bases: deal.openPaths.map(id => HEAD_ROAD[id]), resting: deal.resting,
    clearings: map.regions.filter(r => r.id && r.chapter <= stage).map(r => r.id), dug: dugOf(runSeed, stage, deal.step ?? 0) };
}

// ---- The thaw stream (SEQUEL F2, F4): one polyline (or up to three) in world metres across the story ground. (a) owns the points after P. ----
// validate-data --stream checks it crosses every act-1 head once, 30-70% along the head's own stretch, 6 m clear of its mouth and of the barn
// door, the open heads' crossings 10 m apart, and a site within 4.5 m of every crossing.
export const THAW_STREAM = deepFreeze([
  // The north brook: down from the north edge across the north road (N and Nx share the crossing).
  [[-10.5, -31.5], [-9.5, -27.5], [-9.5, -23], [-10, -20.5]],
  // The east brook: across En's own stretch, round its corner, across the east road (E and Es share it), then south across the south road.
  [[22, -15.5], [23.5, -15], [24.5, -13], [24.5, -11.2], [23, -11.1], [21, -11.1], [19.5, -11.3], [19, -8], [16.5, -5], [13, 1], [11, 0.5]],
  // The west brook: in from the west edge across the west road.
  [[-24, -7], [-21, -7.25], [-19, -7.5]],
]);
// The site that answers each head's crossing (the nearest open, non-resting site within 4.5 m; En has none, its nearest is listed). Written by
// validate-data --stream --write.
export const CROSSING_PLOT = Object.freeze({ N: 'N1', Nx: 'N1', E: 'C3', Es: 'C3', En: 'E1', W: 'W3', S: 'S2' });
