// 3.4.0 자라는 끝없는 숲. The owner: "끝없는 숲모드에서 맵 모양이 바뀌었으면해 길도 늘어나고" and "끝없는숲 모드에서는 숲모양 변형을
// 좀 주고 주기적으로 구멍 위치도". The endless forest gets a board of its own: the story map (map.js, untouched) plus four clearings beyond
// its edges that open at endless waves 25, 49, 73 and 97, eighteen road rows (each logical road has two or three burrow sites) and fourteen
// tower sites in the clearings. Which site of each road is dug, and which clearings are open, is a pure function of the run's seed and the
// endless wave k (forestLayout below): nothing about the forest is saved, so a reload, a retry and the forecast all agree without a new field.
// Waves 1-24 play the 3.3.0 forest exactly: the four story burrows, the story regions, the 23 story sites.
//
// A leaf of the data layer (it reads map.js, mix.js and forest-year.js only): the sim (sim/forest.js, waves.js, checkpoint.js), the view and the UI
// read it.
//
// 4.0.0 풍차 언덕: inside a built 풍차 언덕 zone the forest also changes three waves after each of its boards (extraAt): one road's burrow moves to a far
// site of its own for three waves, and the zone's next board puts it back. Still a pure function of (seed, k), and changesAt still of k alone.
import { MAP } from './map.js';
import { mix } from './mix.js';
import { zoneAt, isBuilt } from './forest-year.js';

// The endless board reaches 12 m further north and 12 m further south than the story map's (x -24..25, z -32..12).
export const ENDLESS_BOUNDS = Object.freeze({ minX: -24, maxX: 25, minZ: -44, maxZ: 24 });
// The four clearings, in the order they open (endless wave `from`). They are regions like the story's (walkable ground, where a tower body and
// its pad may stand), chapter 5 so the endless stage (8) counts them, and `from` the wave they open at. The story regions have no `from` (1).
export const CLEARINGS = Object.freeze([
  Object.freeze({ id: 'northEast', chapter: 5, rect: Object.freeze([-11, -44, 25, -32]), from: 25 }),
  Object.freeze({ id: 'southWest', chapter: 5, rect: Object.freeze([-24, 12, 10, 24]), from: 49 }),
  Object.freeze({ id: 'northWest', chapter: 5, rect: Object.freeze([-24, -44, -11, -32]), from: 73 }),
  Object.freeze({ id: 'southEast', chapter: 5, rect: Object.freeze([10, 12, 25, 24]), from: 97 }),
]);

// The logical roads, in the order the forest lists them (s.openPaths follows it, so N, E, W, S come first in MAP.paths order). `opens`: the
// endless wave the road first sends animals; `sites`: its burrow sites (the first is where it starts); `first`: the epoch (6 waves each, from
// wave 1) of its first move. A road moves at `first`, then every 4 epochs (24 waves); no move epoch is 4, 8, 12 or 16, so an opening never
// shares a wave with a move.
export const LOGICAL = Object.freeze([
  { id: 'N', opens: 1, sites: ['N', 'Nx', 'Nn'], first: 5 },
  { id: 'E', opens: 1, sites: ['E', 'Es', 'En'], first: 6 },
  { id: 'W', opens: 1, sites: ['W', 'Ws'], first: 11 },
  { id: 'S', opens: 1, sites: ['S', 'Ss'], first: 9 },
  { id: 'NE', opens: 25, sites: ['NE', 'NEb'], first: 7 },
  { id: 'SW', opens: 49, sites: ['SW', 'SWb'], first: 10 },
  { id: 'NW', opens: 73, sites: ['NW', 'NWb'], first: 20 },
  { id: 'SE', opens: 97, sites: ['SE', 'SEb'], first: 20 },
].map(r => Object.freeze({ ...r, sites: Object.freeze(r.sites) })));
// The site → its logical road (Nx and Nn are the north road's other burrows). road-cues.js names and tints every site through it.
export const SITE_BASE = Object.freeze(Object.fromEntries(LOGICAL.flatMap(r => r.sites.map(id => [id, r.id]))));
// The new roads a story road's own animals may spill onto (endlessSpec): the two clearings beside its side of the barn.
export const NEIGHBOURS = Object.freeze({ N: Object.freeze(['NW', 'NE']), E: Object.freeze(['NE', 'SE']),
  S: Object.freeze(['SE', 'SW']), W: Object.freeze(['SW', 'NW']) });

// The schedule and its knobs.
//   from        the first wave the forest changes at (the 솔숲 opening); `period` waves later the next change, and so on.
//   salt        the mix() salts: a new road's starting site, a three-site road's step, a file's spill roll and side, a grove's toggle; 4.0.0
//               reserves `extra`, the road an extra burrow move of the 풍차 언덕 zone takes (track b).
//   spill       the chance an ordinary file of a story road walks out of a new road instead, by how many new roads are open (0-4).
//   breather    seconds the countdown before a changed wave gets on top of the chapter's (a move, an opening): time to look at the new map.
//   maxWait     seconds the change waits for the field to clear after the last spawn before it happens anyway (sim/index.js).
//   warnAhead   how many waves ahead the forecast tells of a change (forestAhead).
//   escortPhase the stagger phase of a new road's escort pair (the story roads use BURROW_GROWTH.stage), so pairs leave burrows apart.
export const FOREST = Object.freeze({
  from: 25, period: 6,
  salt: Object.freeze({ site: 0x51e5, step: 0x57e9, spill: 0x5b11, side: 0x5b12, grove: 0x5b13, extra: 0x5b14 }),
  spill: Object.freeze([0, 0.15, 0.25, 0.32, 0.38]),
  breather: Object.freeze({ move: 12, open: 20 }),
  maxWait: 60, warnAhead: 2,
  escortPhase: Object.freeze({ NE: 7, SW: 5, NW: 6, SE: 7 }),
});

// The road catalogue. P.X is MAP's road X. Every site is a new head joined to an exact suffix of a story road (the same corner coordinates
// to the door), so sharedRun (sim/world.js) merges it into the 50.4 m trunk the four story roads share. `chapter` is the base road's (N 1,
// E 2, W 3, S 4) or 5 for the new roads: every row is at most 8, so startPoint still puts the hero at (-6,-18). `from`: the first wave its
// mouth's ground is open (a site in a clearing waits for it; the schedule never digs it sooner: validate-data checks).
const P = Object.fromEntries(MAP.paths.map(p => [p.id, p]));
const head = (id, base, from, points) => Object.freeze({ id, chapter: P[base]?.chapter ?? 5, air: false, from, points: Object.freeze(points) });
const story = id => P[id];
export const ROADS = Object.freeze([
  story('N'),
  head('Nx', 'N', 1, [[-22.5, -19.5], ...P.N.points]),
  head('Nn', 'N', 25, [[-8, -40], ...P.N.points.slice(3)]),
  story('E'),
  head('Es', 'E', 1, [[23.5, 7], [23.5, -5], ...P.E.points]),
  head('En', 'E', 1, [[23.5, -24], [23.5, -13], ...P.E.points.slice(1)]),
  story('W'),
  head('Ws', 'W', 49, [[-19, 21], ...P.W.points]),
  story('S'),
  head('Ss', 'S', 49, [[7.5, 20], ...P.S.points]),
  head('NE', 'NE', 25, [[16, -42], [16, -36], [8, -36], [8, -31], ...P.E.points.slice(5)]),
  head('NEb', 'NE', 25, [[23, -31], [8, -31], ...P.E.points.slice(5)]),
  head('SW', 'SW', 49, [[-2, 22.5], [-2, 14], [-9, 14], [-12, 14], ...P.W.points.slice(1)]),
  head('SWb', 'SW', 49, [[-9, 22.5], [-9, 14], [-12, 14], ...P.W.points.slice(1)]),
  head('NW', 'NW', 73, [[-21, -42], [-21, -38], [-21, -23], ...P.N.points.slice(1)]),
  head('NWb', 'NW', 73, [[-14, -38], [-21, -38], [-21, -23], ...P.N.points.slice(1)]),
  head('SE', 'SE', 97, [[23, 22.5], [23, 15.5], [13, 15.5], ...P.S.points.slice(1)]),
  head('SEb', 'SE', 97, [[13, 22.5], [13, 15.5], ...P.S.points.slice(1)]),
]);
// The first wave a site's mouth can be dug (1 for the story roads and the heads that stand on story ground).
export const siteFrom = id => ROADS.find(r => r.id === id)?.from ?? 1;
// Every site's mouth (its road's first point, where its burrow stands).
const MOUTH = new Map(ROADS.map(r => [r.id, r.points[0]]));

// The fourteen new tower sites, [id, x, z, padX, padZ, from] (from: the wave their clearing opens). Checked in scratch (v34e/lead/plotcheck.mjs)
// and by validate-data's checkEndlessForest: at least 6 m from every mouth of the catalogue and 2.6 m from every road, pads 2-3 m from a road,
// tower and pad inside the ground open at `from`. G4, G5, R3 and R5 cover only one of their road's sites by the nominal 5.5 m reach (the
// candidates to rest while the other is dug); every other new site and every story site is covered in every layout. 3.4.0 review: a tower
// there rests (쉬는 초소) only when its own reach misses every open road too (sim/forest.js idleAt), which leaves G5's short reaches.
const NEW_PLOTS = [
  ['G1', 4.5, -33.25, 2.25, -33.25, 25],
  ['G2', -4.5, -29.5, -2.25, -29.5, 25],
  ['G3', 12.5, -27.75, 14.75, -27.75, 25],
  ['G4', 19.25, -36.75, 21.5, -36.75, 25],
  ['G5', 17, -27.5, 19.25, -27.5, 25],
  ['R1', -15.5, 12, -15.5, 9.75, 49],
  ['R2', -5.5, 17.25, -5.5, 19.5, 49],
  ['R3', 4, 14.5, 4, 12.25, 49],
  ['R4', -15.5, 15.75, -15.5, 18, 49],
  ['R5', -5, 10.75, -2.75, 10.75, 49],
  ['P1', -17.75, -27.5, -15.5, -27.5, 73],
  ['P2', -17.75, -31.5, -15.5, -31.5, 73],
  ['T1', 18, 19, 18, 21.25, 97],
  ['T2', 16.5, 12, 18.75, 12, 97],
].map(([id, x, z, padX, padZ, from]) => Object.freeze({ id, chapter: 5, x, z, pad: Object.freeze([padX, padZ]), high: false, from }));
// A site's opening wave: the story sites (no `from`) are open from wave 1.
export const plotFrom = p => p.from ?? 1;
// The sites that may rest in some layout (above; validate-data's checkEndlessForest finds exactly these by the nominal reach over seeds 1-50,
// waves up to 300). The bot builds on every other site first.
export const RESTING = Object.freeze(['G4', 'G5', 'R3', 'R5']);

// Low brush (view only: the hero walks through it, so walkable ground and coverage do not change), [x, z, r]. Grove i stands in an epoch when
// its ground is open and the epoch's roll says so (groveOn), so the brush reshuffles at every change.
export const GROVES = Object.freeze([[-2, -41, 2.5], [8, -41, 2.5], [21.5, -41.5, 2], [2.5, 18.5, 2], [-12, -33.5, 1.6], [-3.5, 7, 1.6], [-14, 21.5, 1.6]]
  .map(g => Object.freeze(g)));

const inRect = (x, z, [x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
// The clearing a point stands in (null on story ground; the story map's own rectangles win where they overlap).
export const clearingAt = (x, z) => MAP.regions.some(r => inRect(x, z, r.rect)) ? null : CLEARINGS.find(c => inRect(x, z, c.rect)) ?? null;

const burrowOf = ({ id, chapter, points: [[x, z], [nx, nz]] }) => Object.freeze({
  pathId: id, chapter, x, z, yaw: Math.atan2(nx - x, nz - z), spawnD: 0, entryPointIndex: 0, s: 1.6 });
// The endless board. It shares MAP's footprint, barn, hero start, gates, decor and crate spots (the crate spots stand on story ground, farther
// than MOUTH_CLEAR.crate from every mouth of the catalogue, so the crate draws of waves 1-24 are 3.3.0's), and MAP's own road, burrow and region
// objects for the story rows. 37 site rows: no legacy board size (21, 24, 30) nor the story's 23.
export const ENDLESS_MAP = Object.freeze({
  ...MAP,
  bounds: ENDLESS_BOUNDS,
  regions: Object.freeze([...MAP.regions, ...CLEARINGS]),
  paths: ROADS,
  burrows: Object.freeze(ROADS.map(r => MAP.burrows.find(b => b.pathId === r.id) ?? burrowOf(r))),
  plots: Object.freeze([...MAP.plots, ...NEW_PLOTS]),
});

// ---- The layout: a pure function of (run seed, endless wave k). ----

// The wave's own seed. mix() keeps 32 bits of its index (index >>> 0), so the wave is folded into the seed instead, high bits included (the
// endless counter runs to 2^40).
export const seedK = (seed, k) => (seed ^ Math.imul(k >>> 0, 0x9e3779b1) ^ Math.imul(Math.floor(k / 2 ** 32), 0x85ebca6b)) >>> 0;
// The 6-wave epoch of wave k (waves 1-6 are epoch 0, 25-30 epoch 4).
export const epochOf = k => Math.floor((Math.max(1, k) - 1) / FOREST.period);
const movesBy = (r, e) => e < r.first ? 0 : Math.floor((e - r.first) / 4) + 1;
// Where logical road ri starts: its first site for a story road, a seeded one for a new road.
export const baseOf = (seed, ri) => {
  const r = LOGICAL[ri];
  return r.opens > 1 ? Math.floor(mix(seed, ri, FOREST.salt.site) * r.sites.length) : 0;
};
// How far a move steps along a road's sites: 1, or 1-2 (seeded) on a three-site road.
const stepOf = (seed, ri) => LOGICAL[ri].sites.length === 3 ? 1 + Math.floor(mix(seed, ri, FOREST.salt.step) * 2) : 1;
// The site logical road ri digs at wave k.
export function siteOf(seed, ri, k) {
  const r = LOGICAL[ri];
  return r.sites[(baseOf(seed, ri) + movesBy(r, epochOf(k)) * stepOf(seed, ri)) % r.sites.length];
}
// 4.0.0 풍차 언덕 (the M4 brief §3.b 2): the extra burrow moves. Inside a built 풍차 언덕 zone, three waves into each of its boards (k ≡ 4 mod 6:
// k76, 82, 88, 94 of year 1, k196-214 of year 2, k316-334 of year 3), one open road's burrow moves to another of its sites whose mouth stands at
// least `gap` m from its own, for that wave and the next two (`waves`, all in the same epoch); the zone's next board (a regular change, k ≡ 1 mod 6)
// puts it back. Seed-free, like changesAt: it reads only k and the wheel.
export const EXTRA_MOVE = Object.freeze({ gap: 12, waves: 3 });
export const extraAt = k => k >= FOREST.from && (k - 1) % FOREST.period === 3 && zoneAt(k)?.id === 'windmill' && isBuilt('windmill');
// The extra move of wave kx ({ ri, from, to }: the logical road, its regular site, the site it moves to), or null when kx is no extra wave. The
// candidates are the roads open at kx, in LOGICAL order, that have a site at least EXTRA_MOVE.gap m (S-Ss is exactly 12) from the regular one's
// mouth (the first such after it in the road's own order); mix(seedK(seed, kx), 0, FOREST.salt.extra) picks one. Every story road has a far site
// from each of its own (N-Nn 21.7 m, Nx-Nn 25.1, E-Es 12.3, E-En 19.2, W-Ws 14, S-Ss 12; validate-data checks a candidate at every extra wave).
export function extraMove(seed, kx) {
  if (!extraAt(kx)) return null;
  const cands = [];
  LOGICAL.forEach((r, ri) => {
    if (r.opens > kx) return;
    const from = siteOf(seed, ri, kx), at = r.sites.indexOf(from), [x, z] = MOUTH.get(from);
    for (let n = 1; n < r.sites.length; n++) {
      const to = r.sites[(at + n) % r.sites.length], [tx, tz] = MOUTH.get(to);
      if (siteFrom(to) <= kx && Math.hypot(tx - x, tz - z) >= EXTRA_MOVE.gap - 1e-6) { cands.push({ ri, from, to }); return; }
    }
  });
  return cands.length ? cands[Math.floor(mix(seedK(seed, kx), 0, FOREST.salt.extra) * cands.length)] : null;
}
// The forest at wave k: `open` the dug site of every road open by k, in LOGICAL order (['N','E','W','S'] through wave 24: MAP.paths' order),
// `bases` their logical ids, `clearings` the open clearings' ids. 4.0.0: with an extra move (extraMove) of this wave or one of the two before it.
export function forestLayout(seed, k) {
  const open = [], bases = [];
  LOGICAL.forEach((r, ri) => { if (r.opens <= k) { open.push(siteOf(seed, ri, k)); bases.push(r.id); } });
  const into = (k - 1) % FOREST.period - 3, extra = into >= 0 && into < EXTRA_MOVE.waves ? extraMove(seed, k - into) : null;
  if (extra) open[bases.indexOf(LOGICAL[extra.ri].id)] = extra.to;
  return { k, epoch: epochOf(k), open, bases, clearings: CLEARINGS.filter(c => c.from <= k).map(c => c.id) };
}
// Does the layout change at wave k (an opening or a move)? It does not depend on the seed: exactly at k = 25 + 6j, and 4.0.0 at every extraAt k.
export function changesAt(k) {
  if (extraAt(k)) return true;
  if (k < FOREST.from || (k - 1) % FOREST.period) return false;
  const e = epochOf(k);
  return LOGICAL.some(r => r.opens === k || (r.opens < k && e >= r.first && (e - r.first) % 4 === 0));
}
// The kind of the change at wave k ('open' when a road opens, 'move' when only burrows move), or null. Seed-independent like changesAt.
export const changeKind = k => !changesAt(k) ? null : LOGICAL.some(r => r.opens === k) ? 'open' : 'move';
// What changes at wave k: { k, kind: 'open'|'move', moved: [ri…], opened: ri|null, from: [site…], to: [site…] } (from/to: the moved roads'
// old and new sites; for an opening, `to` is the new road's site), or null. 4.0.0: the layouts of k - 1 and k, extra moves and all.
export function forestChange(seed, k) {
  if (!changesAt(k)) return null;
  const moved = [], from = [], to = [], was = forestLayout(seed, k - 1), now = forestLayout(seed, k);
  let opened = null;
  LOGICAL.forEach((r, ri) => {
    if (r.opens > k) return;
    const after = now.open[now.bases.indexOf(r.id)];
    if (r.opens === k) { opened = ri; to.push(after); return; }
    const before = was.open[was.bases.indexOf(r.id)];
    if (before !== after) { moved.push(ri); from.push(before); to.push(after); }
  });
  return { k, kind: opened === null ? 'move' : 'open', moved, opened, from, to };
}
// The forecast's view of the forest: the next change at or within FOREST.warnAhead waves of wave `next` (`in` 0 is the wave about to be
// played: the change happens before it, once the field is clear), or null.
export function forestAhead(seed, next) {
  if (next == null) return null;
  for (let k = Math.max(next, FOREST.from); k <= next + FOREST.warnAhead; k++) {
    const change = forestChange(seed, k);
    if (change) return { ...change, in: k - next };
  }
  return null;
}
// The clearing (or story ground) a grove stands in, and from which wave it may show.
const GROVE_FROM = GROVES.map(([x, z]) => clearingAt(x, z)?.from ?? 1);
// Is grove i up at wave k? Only from the first change (waves 1-24 look as in 3.3.0), only on open ground, and by the epoch's roll.
export function groveOn(seed, k, i) {
  if (k < FOREST.from || GROVE_FROM[i] > k) return false;
  return mix(seedK(seed, epochOf(k)), i, FOREST.salt.grove) < 0.5;
}
