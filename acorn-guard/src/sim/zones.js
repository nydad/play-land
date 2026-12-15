// 3.7.0 숲의 한 해 · 솔숲 (docs/SEQUEL.md F4): the 송진 spots of a built zone whose ground is resin (data/zones.js ZONE.endless). A pure function
// of the run seed and the zone (its year and place in the wheel), memoised: nothing is saved, so a load, a retry and the view derive the same
// spots, and they hold for the zone's 24 waves. The sim reads them through the board on show (c.forestK), so they come and go with the forest's
// change at the zone's first wave, when the field is clear.
//
// Placement (pure, over the endless board's catalogue, ENDLESS_MAP): road points every STEP m that are
//   (a) on a road open on all four of the zone's boards (its waves first + 6e, e = 0..3: the forest changes only there),
//   (b) within place.reach m of a tower site open and not resting on all four (a road of the board covers COVERED m of its nominal circle),
//   (c) place.mouthGap m from every burrow mouth of the catalogue and place.doorGap m from the barn door the roads end at.
// Each point counts once (on the first road of the catalogue that walks it) and falls in a group: the trunk all four story roads share, else
// the first story road (N, E, W, S) that walks it, else the story road its head merges into (MERGE). A group's pick is a mix() roll of the
// seed, the zone and the group; a pick within place.gap m of an earlier spot gives way to the next point (wrapping round). A group with no
// point gets no spot (tools/validate-data.mjs reports it).
//
// Lookup: every spot's stretches [d0, d1] within resin.r m, per road id (at most one stretch a spot), so inResin scans at most five pairs.
// Leaf of the sim (reads world.js and forest.js only): enemies.js, combat.js and the view read it.
import { ZONE } from '../data/zones.js';
import { builtZoneAt } from '../data/forest-year.js';
import { ENDLESS_MAP, LOGICAL, SITE_BASE, FOREST, forestLayout, plotFrom } from '../data/endless-forest.js';
import { routes, coverage, mix, reachOf, sampleRoute, NOMINAL_REACH, COVERED } from './world.js';
import { growing } from './forest.js';

const STEP = 0.5, EPOCHS = 4;
export const STORY_ROADS = Object.freeze(['N', 'E', 'W', 'S']);
// The groups a zone picks in, in roll order (j): the four story roads, then the trunk.
export const SPOT_GROUPS = Object.freeze([...STORY_ROADS, 'trunk']);
const ROUTES = routes(ENDLESS_MAP), ROADS = [...ROUTES.values()];
// Is the point d m along road P on road id too (P itself, or the stretch to the door they share)?
const walks = (P, d, id) => id === P.id || (P.shared.has(id) && d >= P.length - P.shared.get(id) - 1e-6);
// The story road each logical road merges into: the one it shares the longest stretch with (a tie: the first in story order, so NE, which
// meets E and S where they meet, is E's). Derived once from the head table; tests/zones.test.mjs asserts it.
export const MERGE = Object.freeze(Object.fromEntries(LOGICAL.map(r => {
  if (STORY_ROADS.includes(r.id)) return [r.id, r.id];
  const head = ROUTES.get(r.sites[0]);
  let best = null, run = 0;
  for (const id of STORY_ROADS) if ((head.shared.get(id) ?? 0) > run + 1e-6) { best = id; run = head.shared.get(id); }
  return [r.id, best];
})));
const MOUTHS = ENDLESS_MAP.burrows.map(b => [b.x, b.z]);
// The barn door the roads end at (every road of the board walks to the same one).
const DOORS = [...new Set(ROADS.map(r => r.points.at(-1).join(',')))].map(key => key.split(',').map(Number));
const far = (x, z, points, gap) => points.every(([px, pz]) => (x - px) ** 2 + (z - pz) ** 2 >= gap * gap);
// Every point of the catalogue once, with its group: [{ road, d, x, z, group }] in catalogue order. Seed-free, so built once.
let POINTS = null;
function points() {
  if (POINTS) return POINTS;
  POINTS = [];
  const at = {};
  for (const P of ROADS) for (let i = 0, d = 0; d <= P.length + 1e-9; d = ++i * STEP) {
    // A point belongs to the first road of the catalogue that walks it.
    if (ROADS.find(Q => walks(P, d, Q.id)) !== P) continue;
    const { x, z } = sampleRoute(P, d, at), story = STORY_ROADS.filter(id => walks(P, d, id));
    POINTS.push({ road: P.id, d, x, z, group: story.length === STORY_ROADS.length ? 'trunk' : story[0] ?? MERGE[SITE_BASE[P.id]] });
  }
  return POINTS;
}
// The boards of a zone: the open road sites and tower sites of each epoch.
function boards(seed, first) {
  const out = [];
  for (let e = 0; e < EPOCHS; e++) {
    const k = first + FOREST.period * e;
    out.push({ open: forestLayout(seed, k).open, plots: ENDLESS_MAP.plots.filter(p => plotFrom(p) <= k) });
  }
  return out;
}
// A site works on a board: open there, and some open road crosses COVERED m of its nominal circle (sim/forest.js idleAt's nominal test).
const works = (p, b) => b.plots.includes(p) && b.open.some(id => coverage(ROUTES.get(id), p.x, p.z, NOMINAL_REACH * reachOf(p)) >= COVERED);
// The stretches of road `route` within r m of (x, z), merged where two segments meet: [d0, d1, ...].
function stretches(route, x, z, r) {
  const out = [];
  for (const s of route.segments) {
    const dx = x - s.x, dz = z - s.z, along = dx * s.dx + dz * s.dz, half2 = r * r - (dx * s.dz - dz * s.dx) ** 2;
    if (half2 <= 0) continue;
    const half = Math.sqrt(half2), d0 = s.start + Math.max(0, along - half), d1 = s.start + Math.min(s.end - s.start, along + half);
    if (d1 <= d0) continue;
    if (out.length && d0 - out[out.length - 1] <= 1e-6) out[out.length - 1] = Math.max(out[out.length - 1], d1);
    else out.push(d0, d1);
  }
  return out;
}
// The spots of zone z for this seed: { kind, zone, spots: [{ x, z, group, road, d }], byPath: Map(road id → [d0, d1, ...]), missing: [group] }.
function place(seed, z) {
  const { reach, gap, mouthGap, doorGap } = ZONE.place, r = ZONE.resin.r, list = boards(seed, z.first);
  const sites = ENDLESS_MAP.plots.filter(p => list.every(b => works(p, b)));
  const groups = new Map(SPOT_GROUPS.map(g => [g, []]));
  for (const pt of points()) {
    if (!list.every(b => b.open.some(id => walks(ROUTES.get(pt.road), pt.d, id)))) continue;
    if (!far(pt.x, pt.z, MOUTHS, mouthGap) || !far(pt.x, pt.z, DOORS, doorGap)) continue;
    if (!sites.some(p => (p.x - pt.x) ** 2 + (p.z - pt.z) ** 2 <= reach * reach)) continue;
    groups.get(pt.group).push(pt);
  }
  const spots = [], missing = [];
  SPOT_GROUPS.forEach((group, j) => {
    const cands = groups.get(group), n = cands.length;
    if (!n) { missing.push(group); return; }
    const at = Math.floor(mix(seed, (z.year * 5 + z.index) * 8 + j, ZONE.salt.spots) * n);
    for (let t = 0; t < n; t++) {
      const pt = cands[(at + t) % n];
      if (!far(pt.x, pt.z, spots.map(s => [s.x, s.z]), gap)) continue;
      spots.push(Object.freeze({ x: pt.x, z: pt.z, group, road: pt.road, d: pt.d }));
      return;
    }
    missing.push(group);
  });
  const byPath = new Map();
  for (const route of ROADS) {
    const all = [];
    for (const s of spots) all.push(...stretches(route, s.x, s.z, r));
    if (all.length) byPath.set(route.id, Object.freeze(all));
  }
  return Object.freeze({ kind: ZONE.endless[z.id].kind, zone: z, spots: Object.freeze(spots), byPath, missing: Object.freeze(missing) });
}
const memo = new Map();
// The resin of endless wave k for this seed: the zone's table, or null when the zone has no resin ground (below wave 25, an unbuilt zone, winter).
export function resinSpots(seed, k) {
  const z = builtZoneAt(k);
  if (!z || ZONE.endless[z.id]?.kind !== 'resin') return null;
  const key = seed + ':' + z.year + ':' + z.index;
  let table = memo.get(key);
  if (!table) {
    if (memo.size > 64) memo.clear();
    memo.set(key, table = place(seed, z));
  }
  return table;
}
// The resin of the board on show (c.forestK; none outside the growing endless forest), kept on c for the tick.
export function resinAt(c) {
  if (!growing(c) || c.forestK == null) return null;
  if (c.resinK !== c.forestK) { c.resinK = c.forestK; c.resinTable = resinSpots(c.s.run.seed, c.forestK); }
  return c.resinTable;
}
// Is the point d m along road `pathId` in resin? `table` is resinAt's, read once a tick.
export function resinOn(table, pathId, d) {
  const list = table?.byPath.get(pathId);
  if (!list) return false;
  for (let i = 0; i < list.length; i += 2) if (d >= list[i] && d <= list[i + 1]) return true;
  return false;
}
// Does body e stand in resin (a flyer is the caller's to leave out)?
export const inResin = (table, e) => resinOn(table, e.pathId, e.d);
// Is the point (x, z) inside a spot (a fire's centre, a crowd's centre)?
export function resinHere(table, x, z) {
  if (!table) return false;
  const r2 = ZONE.resin.r ** 2;
  for (const s of table.spots) if ((s.x - x) ** 2 + (s.z - z) ** 2 <= r2) return true;
  return false;
}
