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
//
// 3.8.0 버섯 개울 and 2부 act 1: the same placement places the 여울 (shallows) bands of a zone whose ground is `shallows` (place by kind: the
// candidates are the resin's, the pick differs). Endless (brook): one band per story road's group, none on the trunk, at the candidate nearest a
// THAW_STREAM crossing within PREFER m, else the group's middle candidate; a pick within ZONE.shallows.gap m of an earlier band gives way to the
// next candidate out from it (no salt, no draw). Story: each open head's crossing of the stream (data/spring/layout.js; validate-data checks the
// constraints, so nothing is searched here). A band is ZONE.shallows.width m of every road through its point (stretches, width/2 each side).
import { ZONE } from '../data/zones.js';
import { builtZoneAt, zoneAt, overlapAt } from '../data/forest-year.js';
import { ENDLESS_MAP, LOGICAL, SITE_BASE, FOREST, forestLayout, plotFrom, seedK } from '../data/endless-forest.js';
import { SPRING_MAPS, THAW_STREAM, SLOTS, HEAD_ROAD, dealOf, dealAt, movesOf, MOVES } from '../data/spring/layout.js';
import { routes, coverage, mix, reachOf, sampleRoute, mergeAt, NOMINAL_REACH, COVERED } from './world.js';
import { growing, forestWave } from './forest.js';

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
// Where a polyline of points crosses the thaw stream: [{ x, z, d }] (d: metres along it), in order.
function streamCrossings(points) {
  const out = [];
  for (let i = 1, along = 0; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i], rx = bx - ax, rz = bz - az, len = Math.hypot(rx, rz);
    for (const line of THAW_STREAM) for (let j = 1; j < line.length; j++) {
      const [cx, cz] = line[j - 1], sx = line[j][0] - cx, sz = line[j][1] - cz, den = rx * sz - rz * sx;
      if (Math.abs(den) < 1e-12) continue;
      const t = ((cx - ax) * sz - (cz - az) * sx) / den, u = ((cx - ax) * rz - (cz - az) * rx) / den;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) out.push({ x: ax + rx * t, z: az + rz * t, d: along + t * len });
    }
    along += len;
  }
  return out.sort((a, b) => a.d - b.d);
}
// A brook band prefers a candidate this close to a crossing (m): the candidates' 0.5 m spacing with room for the stream's width.
const PREFER = 2;
let CROSSINGS = null;
const crossings = () => CROSSINGS ??= ROADS.flatMap(route => streamCrossings(route.points));
// The bands' stretches on every road of `list` (route objects): Map(road id → frozen [d0, d1, ...]).
function bandsOn(list, spots, r) {
  const byPath = new Map();
  for (const route of list) {
    const all = [];
    for (const s of spots) all.push(...stretches(route, s.x, s.z, r));
    if (all.length) byPath.set(route.id, Object.freeze(all));
  }
  return byPath;
}
// The spots of zone z for this seed: { kind, zone, spots: [{ x, z, group, road, d }], byPath: Map(road id → [d0, d1, ...]), missing: [group] }.
// 3.8.0: by the zone's kind (ZONE.endless[id].kind). Resin plays exactly as 3.7.0 (tests/_fixtures/resin-spots-370.json); a shallows spot also
// says whether it lies on the stream (`stream`: the view draws a puddle where it does not).
// 3.9.0 꽃밭: a flower zone's bushes are placed as resin spots are (one per story road's group, no trunk), by their own salt (ZONE.salt.flowerSpots),
// and their table adds `bushes` (bushesOn) and each bush's first release (`beats`, flowerBeat).
// 4.0.0 셋째 해: `kind` may be another zone's (the ground an overlapping zone keeps, forest-year.js overlapAt), placed on this zone's boards as its
// own zone places it (trunk and all), and `half` keeps half of it (halve).
function place(seed, z, kind = ZONE.endless[z.id].kind, half = false) {
  const row = Object.values(ZONE.endless).find(r => r.kind === kind), shallows = kind === 'shallows', flower = kind === 'flower', rules = shallows ? ZONE.shallows : ZONE.place;
  const { reach, gap, mouthGap, doorGap } = rules, r = shallows ? ZONE.shallows.width / 2 : flower ? ZONE.flower.r : ZONE.resin.r, list = boards(seed, z.first);
  const order = row.trunk ? SPOT_GROUPS : STORY_ROADS;
  const sites = ENDLESS_MAP.plots.filter(p => list.every(b => works(p, b)));
  const groups = new Map(order.map(g => [g, []]));
  for (const pt of points()) {
    if (!groups.has(pt.group)) continue;
    if (!list.every(b => b.open.some(id => walks(ROUTES.get(pt.road), pt.d, id)))) continue;
    if (!far(pt.x, pt.z, MOUTHS, mouthGap) || !far(pt.x, pt.z, DOORS, doorGap)) continue;
    if (!sites.some(p => (p.x - pt.x) ** 2 + (p.z - pt.z) ** 2 <= reach * reach)) continue;
    groups.get(pt.group).push(pt);
  }
  let spots = [];
  const missing = [];
  order.forEach((group, j) => {
    const cands = groups.get(group), n = cands.length;
    if (!n) { missing.push(group); return; }
    // Resin: a roll of the seed and the zone, then on round the group. Shallows: the candidate nearest a crossing within PREFER m, else the
    // middle one, then out from it (before, after, ...).
    let at, tries, near = Infinity;
    if (shallows) {
      at = Math.floor(n / 2);
      cands.forEach((pt, i) => { for (const x of crossings()) { const d2 = (x.x - pt.x) ** 2 + (x.z - pt.z) ** 2; if (d2 <= PREFER * PREFER && d2 < near) { near = d2; at = i; } } });
      tries = Array.from({ length: 2 * n }, (_, t) => at + (t % 2 ? -1 : 1) * Math.ceil(t / 2)).filter(i => i >= 0 && i < n);
    } else {
      at = Math.floor(mix(seed, (z.year * 5 + z.index) * 8 + j, flower ? ZONE.salt.flowerSpots : ZONE.salt.spots) * n);
      tries = Array.from({ length: n }, (_, t) => (at + t) % n);
    }
    for (const i of tries) {
      const pt = cands[i];
      if (!far(pt.x, pt.z, spots.map(s => [s.x, s.z]), gap)) continue;
      spots.push(Object.freeze(shallows ? { x: pt.x, z: pt.z, group, road: pt.road, d: pt.d, stream: i === at && near < Infinity } :
        { x: pt.x, z: pt.z, group, road: pt.road, d: pt.d }));
      return;
    }
    missing.push(group);
  });
  if (half) spots = halve(seed, z, spots, order.length);
  if (flower) return Object.freeze({ kind, zone: z, spots: Object.freeze(spots), byPath: bandsOn(ROADS, spots, r), missing: Object.freeze(missing),
    bushes: bushesOn(ROADS, spots, r), beats: beatsOf(seed, (z.year * 5 + z.index) * 8, spots.length) });
  return Object.freeze({ kind, zone: z, spots: Object.freeze(spots), byPath: bandsOn(ROADS, spots, r), missing: Object.freeze(missing) });
}
// 4.0.0 셋째 해: an overlapping zone's half table keeps ceil(n / 2) of its spots (n: the kind's usual count, its groups), each drawn from those left
// by mix(seedK(seed, the zone's first wave), j, ZONE.salt.overlap), kept in their groups' order. Pure in (seed, zone).
function halve(seed, z, spots, n) {
  const left = spots.map((_, i) => i), keep = [];
  for (let j = 0; j < Math.min(Math.ceil(n / 2), spots.length); j++) keep.push(left.splice(Math.floor(mix(seedK(seed, z.first), j, ZONE.salt.overlap) * left.length), 1)[0]);
  return keep.sort((a, b) => a - b).map(i => spots[i]);
}
// 3.9.0 꽃밭: every bush's stretches on every road of `list`, with its index: Map(road id → frozen [d0, d1, i, ...]) (sim/enemies.js bushOf).
function bushesOn(list, spots, r) {
  const out = new Map();
  for (const route of list) {
    const all = [];
    spots.forEach((s, i) => { const d = stretches(route, s.x, s.z, r); for (let k = 0; k < d.length; k += 2) all.push(d[k], d[k + 1], i); });
    if (all.length) out.set(route.id, Object.freeze(all));
  }
  return out;
}
// The first release of each of n bushes (s into the beat): mix(seed, base + i, flowerBeat) of a beat.
const beatsOf = (seed, base, n) => Object.freeze(Array.from({ length: n }, (_, i) => mix(seed, base + i, ZONE.salt.flowerBeat) * ZONE.flower.beat));
const memo = new Map();
// The kind of ground an overlapping zone keeps half of at endless wave k (forest-year.js overlapAt: k289-312 'resin', k313-336 'flower', ...), or null.
const overlapKind = k => ZONE.endless[overlapAt(k)]?.kind ?? null;
// The resin of endless wave k for this seed: the zone's table, or null when the zone has no resin ground (below wave 25, an unbuilt zone, winter).
// 4.0.0 셋째 해: from year 3 꽃밭 keeps half of 솔숲's resin (a half table of its own, placed on 꽃밭's boards).
export function resinSpots(seed, k) {
  const z = builtZoneAt(k), half = overlapKind(k) === 'resin';
  if (!z || (ZONE.endless[z.id]?.kind !== 'resin' && !half)) return null;
  const key = seed + ':' + z.year + ':' + z.index;
  let table = memo.get(key);
  if (!table) {
    if (memo.size > 64) memo.clear();
    memo.set(key, table = place(seed, z, 'resin', half));
  }
  return table;
}
// The resin of the board on show (c.forestK; none outside the growing endless forest), kept on c for the tick.
export function resinAt(c) {
  // 3.9.0 솔숲: a 2부 stage whose row has `zone: 'resin'` (storyResin), kept on c as the endless table is; the endless branch below is 3.7.0's.
  if (c.rules?.deal && c.s.mode === 'story') {
    const zone = c.data.CHAPTERS[c.s.chapter - 1]?.zone;
    if (zone === 'gathering') return gatheringPart(c, 1);
    if (zone !== 'resin') return null;
    const key = 's' + c.s.chapter;
    if (c.resinK !== key) { c.resinK = key; c.resinTable = storyResin(c.validatingSeed ?? c.s.run.seed, c.s.chapter); }
    return c.resinTable;
  }
  if (!growing(c) || c.forestK == null) return null;
  if (c.resinK !== c.forestK) { c.resinK = c.forestK; c.resinTable = resinSpots(c.s.run.seed, c.forestK); }
  return c.resinTable;
}
// 3.8.0 the 여울 of endless wave k for this seed (a brook zone's table, as resinSpots), or null outside a shallows zone.
export function brookSpots(seed, k) {
  const z = builtZoneAt(k);
  if (!z || ZONE.endless[z.id]?.kind !== 'shallows') return null;
  const key = 'b' + seed + ':' + z.year + ':' + z.index;
  let table = memo.get(key);
  if (!table) {
    if (memo.size > 64) memo.clear();
    memo.set(key, table = place(seed, z));
  }
  return table;
}
// 3.8.0 the 여울 of 2부 stage `stage` for this run seed (act 1's rows say `zone: 'shallows'`, the caller checks): one band on each open head's
// crossing of the stream, centred on it, on that head's own road. The same table for the same deal.
const springRoutes = {}, storyMemo = new Map();
export function storyShallows(runSeed, stage) {
  const deal = dealOf(runSeed, stage), key = deal.order + ':' + stage + ':' + deal.openPaths.join(',');
  let table = storyMemo.get(key);
  if (table) return table;
  const all = springRoutes[deal.order] ??= routes(SPRING_MAPS[deal.order]), w = ZONE.shallows.width / 2, spots = [], byPath = new Map();
  const slotOf = Object.fromEntries(Object.entries(deal.heads).map(([slot, id]) => [id, slot]));
  for (const id of deal.openPaths) {
    const route = all.get(id), x = route && streamCrossings(route.points)[0];
    if (!x) continue;
    spots.push(Object.freeze({ x: x.x, z: x.z, group: slotOf[id] ?? id, road: id, d: x.d, stream: true }));
    byPath.set(id, Object.freeze([Math.max(0, x.d - w), Math.min(route.length, x.d + w)]));
  }
  if (storyMemo.size > 64) storyMemo.clear();
  storyMemo.set(key, table = Object.freeze({ kind: 'shallows', zone: null, spots: Object.freeze(spots), byPath, missing: Object.freeze([]) }));
  return table;
}
// 3.8.0 the 여울 the run plays now (a 2부 stage whose row has `zone: 'shallows'`, or the endless board on show in a shallows zone once its first
// wave has started), kept on c for the tick: null anywhere else. A forest change that stopped waiting (forest.js, FOREST.maxWait) shows the brook's
// board with the wave before it still out: those animals walk on as they did, so nothing before k97 moves (M2-build §7).
export function shallowsAt(c) {
  const s = c.s;
  if (c.rules?.deal && s.mode === 'story') {
    const zone = c.data.CHAPTERS[s.chapter - 1]?.zone;
    if (zone === 'gathering') return gatheringPart(c, 0);
    if (zone !== 'shallows') return null;
    const key = 's' + s.chapter;
    if (c.shallowsK !== key) { c.shallowsK = key; c.shallowsTable = storyShallows(c.validatingSeed ?? s.run.seed, s.chapter); }
    return c.shallowsTable;
  }
  if (!growing(c) || c.forestK == null || zoneAt(forestWave(s.wave.latest))?.first !== zoneAt(c.forestK)?.first) return null;
  if (c.shallowsK !== c.forestK) { c.shallowsK = c.forestK; c.shallowsTable = brookSpots(s.run.seed, c.forestK); }
  return c.shallowsTable;
}
// 3.9.0 봄숲: a 2부 stage's ground table, by its row's `zone` (the view's tableOf and the sim ask through this one map): 여울 (act 1), 송진 (act 2,
// track a fills storyResin), 꽃 (act 3, track b fills storyFlowers). Each is pure in (run seed, stage), memoised, frozen, or null for none.
// 3.9.0 솔숲: the 송진 of 2부 stage `stage` (act 2's rows say `zone: 'resin'`, the caller checks): spot j (j: slot index 0-3) on slot j's dealt head
// at 30-70% of its own stretch (mouth to where it first shares the road to the door with another open head), the point a mix() roll of the run
// seed, the stage and j (ZONE.salt.resinStory); its stretches on every open head within resin.r m, as an endless zone's. Pure and memoised by deal.
export function storyResin(runSeed, stage) {
  const deal = dealOf(runSeed, stage), key = 'r' + deal.order + ':' + stage + ':' + (runSeed >>> 0) + ':' + deal.openPaths.join(',');
  let table = storyMemo.get(key);
  if (table) return table;
  const all = springRoutes[deal.order] ??= routes(SPRING_MAPS[deal.order]), open = deal.openPaths.map(id => all.get(id)).filter(Boolean), spots = [];
  SLOTS.forEach((slot, j) => {
    const route = all.get(deal.heads[slot]);
    if (!route) return;
    const d = (0.3 + 0.4 * mix(runSeed, stage * 8 + j, ZONE.salt.resinStory)) * mergeAt(all, route.id, deal.openPaths), { x, z } = sampleRoute(route, d, {});
    spots.push(Object.freeze({ x, z, group: slot, road: route.id, d }));
  });
  if (storyMemo.size > 64) storyMemo.clear();
  storyMemo.set(key, table = Object.freeze({ kind: 'resin', zone: null, spots: Object.freeze(spots), byPath: bandsOn(open, spots, ZONE.resin.r), missing: Object.freeze([]) }));
  return table;
}
// 3.9.0 꽃밭 (2부 act 3): one bush on each open head, on the head's own stretch (mouth to where it first shares the road with another open head),
// at 0.3 + 0.4 × mix(runSeed, stage*8 + j, flowerStory) of it (j: the head's opening slot, N E W S). Pure in (run seed, stage), memoised, frozen.
export function storyFlowers(runSeed, stage) {
  const key = 'f' + (runSeed >>> 0) + ':' + stage;
  let table = storyMemo.get(key);
  if (table) return table;
  const deal = dealOf(runSeed, stage), all = springRoutes[deal.order] ??= routes(SPRING_MAPS[deal.order]), spots = [], at = {};
  SLOTS.forEach((slot, j) => {
    const id = deal.heads[slot], route = id && all.get(id);
    if (!route || !deal.openPaths.includes(id)) return;
    const own = mergeAt(all, id, deal.openPaths);
    const d = own * (0.3 + 0.4 * mix(runSeed, stage * 8 + j, ZONE.salt.flowerStory));
    sampleRoute(route, d, at);
    spots.push(Object.freeze({ x: at.x, z: at.z, group: slot, road: id, d, own }));
  });
  const list = deal.openPaths.map(id => all.get(id)), r = ZONE.flower.r;
  if (storyMemo.size > 64) storyMemo.clear();
  storyMemo.set(key, table = Object.freeze({ kind: 'flower', zone: null, spots: Object.freeze(spots), byPath: bandsOn(list, spots, r),
    missing: Object.freeze([]), bushes: bushesOn(list, spots, r), beats: beatsOf(runSeed, stage * 8, spots.length) }));
  return table;
}
// 3.9.0 the bushes of endless wave k for this seed (a flower zone's table, as resinSpots), or null outside a built 꽃밭. 4.0.0 셋째 해: from year 3
// 풍차 언덕 keeps half of 꽃밭's bushes (a half table placed on its own boards).
export function flowerSpots(seed, k) {
  const z = builtZoneAt(k), half = overlapKind(k) === 'flower';
  if (!z || (ZONE.endless[z.id]?.kind !== 'flower' && !half)) return null;
  const key = 'f' + seed + ':' + z.year + ':' + z.index;
  let table = memo.get(key);
  if (!table) {
    if (memo.size > 64) memo.clear();
    memo.set(key, table = place(seed, z, 'flower', half));
  }
  return table;
}
// 3.9.0 the bushes the run plays now (a 2부 stage whose row says zone 'flower', or the endless board on show in a 꽃밭 zone once its first wave has
// started, as shallowsAt), kept on c for the tick: null anywhere else, so nothing before k49 moves.
export function flowerAt(c) {
  const s = c.s;
  if (c.rules?.deal && s.mode === 'story') {
    const zone = c.data.CHAPTERS[s.chapter - 1]?.zone;
    if (zone === 'gathering') return gatheringPart(c, 2);
    if (zone !== 'flower') return null;
    const seed = c.validatingSeed ?? s.run.seed, key = 's' + seed + ':' + s.chapter;  // a new run on the same stage deals anew
    if (c.flowerK !== key) { c.flowerK = key; c.flowerTable = storyFlowers(seed, s.chapter); }
    return c.flowerTable;
  }
  if (!growing(c) || c.forestK == null || zoneAt(forestWave(s.wave.latest))?.first !== zoneAt(c.forestK)?.first) return null;
  if (c.flowerK !== c.forestK) { c.flowerK = c.forestK; c.flowerTable = flowerSpots(s.run.seed, c.forestK); }
  return c.flowerTable;
}
// The bush whose stretch body e stands in (its index in the table), or -1. O(1): at most a few triples on its road.
export function bushOf(table, e) {
  const list = table.bushes.get(e.pathId);
  if (!list) return -1;
  for (let i = 0; i < list.length; i += 3) if (e.d >= list[i] && e.d <= list[i + 1]) return list[i + 2];
  return -1;
}
// 4.0.0 봄 잔치 전날 (2부 stage 16, M4-build §3.a.5): the gathering ground, one part of each earlier act's ground, each kept to one road that never
// moves on the stage (data/spring/layout.js MOVES): the 여울 on road N's head (NW, NWb: both cross the stream) at its crossing, as storyShallows; the
// 송진 on road W's head at 0.3 + 0.4 × mix(runSeed, stage*8 + 1, ZONE.salt.gather) of its own stretch (mouth to where it first shares the road with
// another open head), as storyResin; a 꽃 bush on whichever of roads E and S the stage's move leaves (movesOf) at 0.3 + 0.4 × mix(.., stage*8 + 2, ..)
// of its own, as storyFlowers. The resin's and the bush's stretches are on every head open on any board of the stage (dealAt), so a body on a
// moved road walks them as the board does. {kind: 'gathering', parts: [shallows, resin, flower]}: pure in (run seed, stage), memoised, frozen.
const roadHead = (heads, road) => SLOTS.map(slot => heads[slot]).find(id => id && HEAD_ROAD[id] === road) ?? null;
export function storyGathering(runSeed, stage) {
  const key = 'g' + (runSeed >>> 0) + ':' + stage;
  let table = storyMemo.get(key);
  if (table) return table;
  const deal = dealOf(runSeed, stage), all = springRoutes[deal.order] ??= routes(SPRING_MAPS[deal.order]), at = {};
  const boardsOf = [deal, ...movesOf(runSeed, stage).map((_, i) => dealAt(runSeed, stage, MOVES[stage][i]))];
  const list = [...new Set(boardsOf.flatMap(b => b.openPaths))].map(id => all.get(id)).filter(Boolean);
  const moved = new Set(movesOf(runSeed, stage).map(m => m.road)), still = ['E', 'S'].find(road => !moved.has(road) && roadHead(deal.heads, road));
  const slotOf = id => SLOTS.find(slot => deal.heads[slot] === id);
  // A spot on head `id` at 0.3-0.7 of its own stretch (j: the part's index, the roll's).
  const own = (id, j) => {
    const stretch = mergeAt(all, id, deal.openPaths), d = stretch * (0.3 + 0.4 * mix(runSeed, stage * 8 + j, ZONE.salt.gather));
    sampleRoute(all.get(id), d, at);
    return Object.freeze({ x: at.x, z: at.z, group: slotOf(id), road: id, d, own: stretch });
  };
  const n = roadHead(deal.heads, 'N'), wHead = roadHead(deal.heads, 'W'), w = ZONE.shallows.width / 2;
  const x = n && streamCrossings(all.get(n).points)[0], band = [], bandPaths = new Map();
  if (x) {
    band.push(Object.freeze({ x: x.x, z: x.z, group: slotOf(n), road: n, d: x.d, stream: true }));
    bandPaths.set(n, Object.freeze([Math.max(0, x.d - w), Math.min(all.get(n).length, x.d + w)]));
  }
  const resin = wHead ? [own(wHead, 1)] : [], bush = still ? [own(roadHead(deal.heads, still), 2)] : [], r = ZONE.flower.r;
  const parts = Object.freeze([
    Object.freeze({ kind: 'shallows', zone: null, spots: Object.freeze(band), byPath: bandPaths, missing: Object.freeze([]) }),
    Object.freeze({ kind: 'resin', zone: null, spots: Object.freeze(resin), byPath: bandsOn(list, resin, ZONE.resin.r), missing: Object.freeze([]) }),
    Object.freeze({ kind: 'flower', zone: null, spots: Object.freeze(bush), byPath: bandsOn(list, bush, r), missing: Object.freeze([]),
      bushes: bushesOn(list, bush, r), beats: beatsOf(runSeed, stage * 8, bush.length) })]);
  if (storyMemo.size > 64) storyMemo.clear();
  storyMemo.set(key, table = Object.freeze({ kind: 'gathering', zone: null, parts }));
  return table;
}
// Part i (0 여울, 1 송진, 2 꽃) of the gathering ground the run plays, kept on c (a new run on the same stage deals anew).
function gatheringPart(c, i) {
  const s = c.s, seed = c.validatingSeed ?? s.run.seed, key = 'g' + seed + ':' + s.chapter;
  if (c.gatherK !== key) { c.gatherK = key; c.gatherTable = storyGathering(seed, s.chapter); }
  return c.gatherTable.parts[i];
}
// 4.0.0: 풍차 언덕 has no spots (its ground is its burrow moves: data/spring/layout.js MOVES).
export const STORY_ZONES = Object.freeze({ shallows: storyShallows, resin: storyResin, flower: storyFlowers, windmill: () => null, gathering: storyGathering });
// Is the point d m along road `pathId` in resin? `table` is resinAt's, read once a tick.
export function resinOn(table, pathId, d) {
  const list = table?.byPath.get(pathId);
  if (!list) return false;
  for (let i = 0; i < list.length; i += 2) if (d >= list[i] && d <= list[i + 1]) return true;
  return false;
}
// Does body e stand in resin (a flyer is the caller's to leave out)?
export const inResin = (table, e) => resinOn(table, e.pathId, e.d);
// 3.8.0 does body e walk a 여울 band? Never a flyer, a hare in the air, a hidden body (a burrowed mole, a diving 수달 대장), a slick toad or a
// leader other than the 수달 대장 (M2-build §9). O(1): the same per-road stretches as the resin's.
export const inShallows = (table, e) => !!table && !e.flying && !e.airborne && !e.hidden && !e.slick && (!e.boss || e.type === 'otterking') &&
  resinOn(table, e.pathId, e.d);
// Is the point (x, z) inside a spot (a fire's centre, a crowd's centre)?
export function resinHere(table, x, z) {
  if (!table) return false;
  const r2 = ZONE.resin.r ** 2;
  for (const s of table.spots) if ((s.x - x) ** 2 + (s.z - z) ** 2 <= r2) return true;
  return false;
}
