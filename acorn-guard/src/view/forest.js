// 3.4.0 자라는 끝없는 숲, drawn (the owner: "끝없는 숲모드에서 맵 모양이 바뀌었으면해 길도 늘어나고", "끝없는숲 모드에서는 숲모양 변형을
// 좀 주고 주기적으로 구멍 위치도"). The endless board's part of the terrain: the reveal fronts of its eighteen lane slots, its four clearings
// (dark floor, gate and band trees while shut; their own decor once open), the pool of eight burrows (one per logical road, in the level-2 twin
// look of 3.3.0's endless), the low brush groves, the saplings on abandoned spurs, the story decor that steps aside for a new road, and the
// mole mounds of the dig cue. Everything follows the layout of the wave the sim shows (sim.forestK, else derived from the state), a pure
// function of the run's seed: a reset puts it there at once, a change of k animates there. View only: nothing here reaches the sim.
import { CLEARINGS, GROVES, LOGICAL, ENDLESS_MAP, SITE_BASE, FOREST, forestLayout, groveOn, siteOf, extraMove, clearingAt } from '../data/endless-forest.js';
import { YEAR } from '../data/forest-year.js';
import { ENDLESS } from '../data/constants.js';
import { MAP } from '../data/map.js';
import { BURROW_GROWTH } from '../data/burrows.js';
import { MOUTH_CLEAR } from '../data/burrow-looks.js';
import { ROAD_TINTS } from '../data/road-cues.js';
import { sampleRoute } from '../sim/world.js';
import { springLayout, boardOfPaths, dealAt } from '../data/spring/layout.js';

// A lane front past every texel (g runs 0 at a road's burrow to 1 at the barn door): terrain.js makeGround reads four per slot.
export const SHUT = 1.02;
// Seconds: the dig front from the new mouth to where its road joins the others, the grass closing an abandoned spur, a clearing opening (its
// band trees sink, its floor brightens), and the beat between a burrow collapsing and its new mouth bursting open (audio: 'burrow', 'surface').
export const TIMES = Object.freeze({ dig: 1.2, close: 2, open: 1.5, erupt: 0.55 });
// The clearings' own decor (its own LCG, not map.js's 0xacc047, so the story's scatter is untouched): pines in 솔숲, flowers in 꽃밭, scrub
// by the mill in 풍차, mushroom rings in 버섯. [kind, count, scale min, scale spread].
export const CLEARING_DECOR = Object.freeze({
  northEast: [['pine', 14, 0.8, 0.45], ['rock', 5, 0.75, 0.4], ['bush', 4, 0.8, 0.3], ['leafPile', 3, 0.8, 0.3]],
  southWest: [['flowers', 18, 0.8, 0.35], ['bush', 5, 0.8, 0.3], ['fence', 3, 0.85, 0.1], ['rock', 2, 0.7, 0.3]],
  northWest: [['bush', 5, 0.8, 0.3], ['rock', 4, 0.75, 0.35], ['leafPile', 4, 0.8, 0.3], ['fence', 3, 0.85, 0.1], ['stump', 2, 0.8, 0.3]],
  southEast: [['ring', 3, 1, 0.2], ['mushroom', 6, 0.8, 0.3], ['leafPile', 2, 0.8, 0.3]],
});
const DECOR_SEED = 0x5eed4, BAND_SEED = 0xba4d5, GROVE_SEED = 0x6f0e5;
const SAPLINGS = 40, MOUNDS = 3, SAPLING_STEP = 2.4;
// The phases a full panel covers the field in (the card pick, a briefing, a stage's end).
const BEHIND = new Set(['perk', 'chapterIntro', 'chapterClear']);
const STORY = new Set(MAP.paths.map(p => p.id));
const TREES = ['mapleOrange', 'mapleRed', 'mapleYellow', 'pine'];
const WOOD = /^(maple|pine|hut|windmill|bigMushroom|bunting)/;
// map.js roomForProp's footprint: a tree, a hut or a mill needs 1.6 m a unit of scale, low planting 0.7.
const spaceOf = (kind, s) => (WOOD.test(kind) ? 1.6 : 0.7) * s;
function lcg(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const inside = (x, z, [x0, z0, x1, z1], inset = 0) => x >= x0 + inset && x <= x1 - inset && z >= z0 + inset && z <= z1 - inset;
function nearPoints(points, x, z, r) {
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i], dx = bx - ax, dz = bz - az, dd = dx * dx + dz * dz || 1;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / dd));
    if ((x - ax - dx * u) ** 2 + (z - az - dz * u) ** 2 < r * r) return true;
  }
  return false;
}
const MOUTHS = new Map(ENDLESS_MAP.burrows.map(b => [b.pathId, b]));
const ROAD_INDEX = new Map(LOGICAL.map((r, i) => [r.id, i]));
// Has `site` been dug by wave k (it is, or was, its road's burrow)? Only then does an abandoned spur get saplings. A road starts at its opening
// site and moves once every 4 epochs from `first`; one full turn of its sites is enough to look at.
// 4.0.0 풍차 언덕: an extra burrow move (endless-forest.js extraMove) digs a site for three waves too: the last two years' 풍차 언덕 zones are looked at.
const WINDMILL = YEAR.from + YEAR.zones.indexOf('windmill') * YEAR.zoneLength;
export function dugBy(seed, site, k) {
  const ri = ROAD_INDEX.get(SITE_BASE[site]), r = LOGICAL[ri];
  if (!r || r.opens > k) return false;
  if (siteOf(seed, ri, r.opens) === site) return true;
  for (let m = 0; m <= r.sites.length; m++) {
    const wave = (r.first + 4 * m) * FOREST.period + 1;
    if (wave > k) break;
    if (wave >= r.opens && siteOf(seed, ri, wave) === site) return true;
  }
  const last = WINDMILL + Math.floor(Math.max(0, k - WINDMILL) / YEAR.length) * YEAR.length;
  for (let first = last; first >= Math.max(WINDMILL, last - YEAR.length); first -= YEAR.length)
    for (let kx = first + 3; kx < first + YEAR.zoneLength && kx <= k; kx += FOREST.period) if (extraMove(seed, kx)?.to === site) return true;
  return false;
}
// The endless wave a state shows when no sim handle says so (tools that drive the view with a bare state): the next wave's layout once its
// change has happened, else the latest one's.
export function stateForestK(s) {
  const next = s.wave?.next;
  if (next == null) return 1;
  const k = Math.max(1, next - ENDLESS.offset), open = forestLayout(s.run.seed, k).open;
  return open.length === s.openPaths.length && open.every((id, i) => id === s.openPaths[i]) ? k : Math.max(1, k - 1);
}

// 3.8.0 봄숲: a 2부 board (data/spring/layout.js) is a forest board too. Its layout source is springLayout(seed, stage) in forestLayout's shape: the
// stage's dealt heads, the woods open by the stage (솔숲 5, 꽃밭 9, 풍차 13; 버섯 숲 never), the heads dealt so far for the saplings, no groves.
// A stage change comes with the terrain's reset (the dealt board at once) and its story reveal of the new roads (view/index.js chapterStart).
export class ForestView {
  constructor(terrain, board) {
    this.terrain = terrain;
    this.board = board;
    this.routes = board.routes;
    this.spring = !!board.map.order;
    this.woods = new Map(board.map.regions.filter(r => r.id).map(r => [r.id, r.chapter]));
    this.seed = 0;
    this.k = null;
    this.layout = null;
    // The clearings shown open (by index into CLEARINGS): those of the wave shown, and 3.4.0 review: any the sim keeps open because it holds a
    // tower (sim.openRegions: a retry to a wave before the clearing's opening keeps every bought tower), so such a tower never stands in the dark.
    this.shown = new Set();
    this.clock = 0;
    this.closeClock = 0;
    this.held = false;
    this.timeline = [];
    this.digs = [];
    this.closes = [];
    this.opening = [];
    this.live = new Set();
    this.sample = {};
    // The roads on the ground (open, or closing and not yet grass): the meadow (ambient.js) keeps its clumps off them. pavedVersion also
    // moves when a clearing has finished opening (its clumps come up then).
    this.paved = new Set();
    this.pavedVersion = 0;
    const add = (d, v = 0) => terrain.prop({ ...d, forest: true }, v, board.props);
    let variant = 0;
    const vary = () => (terrain.batches.portable ? 0 : variant++ % 3);
    // The burrow pool: two level-2 mounds a logical road, carried from site to site (story level 2 placement, terrain.js storyBurrow).
    this.pool = LOGICAL.map(r => ({ road: r.id, site: null, mounds: [-1, 1].map(() => add({ kind: 'grownBurrow', x: 0, z: 0 })) }));
    // Gates: 6 m barricades on every edge a clearing shares with ground open before it (forestGates' rule, map.js).
    this.gates = CLEARINGS.map(c => this.gatesOf(c).map(g => add({ kind: 'barricade', ...g })));
    // Band trees: the forest a shut clearing still is, clear of the catalogue's mouths so the dig cue shows.
    const band = lcg(BAND_SEED);
    this.band = CLEARINGS.map(c => this.bandSpots(c, band).map(d => add(d, vary())));
    // The clearings' own decor.
    const decor = lcg(DECOR_SEED), placed = [];
    this.decor = CLEARINGS.map(c => this.decorSpots(c, decor, placed).map(d => add(d, vary())));
    // Groves of low brush (GROVES), reshuffled every epoch by groveOn.
    const grove = lcg(GROVE_SEED);
    this.groves = GROVES.map(([x, z, r]) => this.groveSpots(x, z, r, grove).map(d => add(d, vary())));
    this.saplings = Array.from({ length: SAPLINGS }, (_, i) => ({ key: null, p: add({ kind: 'sapling', x: 0, z: 0 }, i % 3) }));
    this.mounds = Array.from({ length: MOUNDS }, () => ({ site: null, p: add({ kind: 'moleMound', x: 0, z: 0 }) }));
    // The story decor that stands in a new road's way: the sites whose pavement (map.js decor clearance) or mouth (MOUTH_CLEAR.decor) it is
    // too close to. It steps aside while one of them is dug and grows back when it closes.
    const heads = [...this.routes.values()].filter(r => !STORY.has(r.id));
    this.fade = [];
    for (const p of terrain.shared) {
      const d = p.d;
      if (d.kind === 'barricade') continue;
      const space = spaceOf(d.kind, d.s ?? 1), sites = [];
      for (const r of heads) {
        const m = MOUTHS.get(r.id);
        if (Math.hypot(d.x - m.x, d.z - m.z) < MOUTH_CLEAR.decor + space || nearPoints(r.points, d.x, d.z, 1.1 + Math.max(1.22, space)))
          sites.push(r.id);
      }
      if (sites.length) this.fade.push({ p, sites });
    }
    this.clearOpen = terrain.ground.uniforms.clearOpen.value;
  }
  gatesOf(c) {
    const [x0, z0, x1, z1] = c.rect, gates = [];
    const before = (x, z) => inside(x, z, [MAP.bounds.minX, MAP.bounds.minZ, MAP.bounds.maxX, MAP.bounds.maxZ])
      || CLEARINGS.some(o => o.from < c.from && inside(x, z, o.rect));
    for (const [ax, az, bx, bz, ox, oz] of [[x0, z0, x1, z0, 0, -1], [x0, z1, x1, z1, 0, 1], [x0, z0, x0, z1, -1, 0], [x1, z0, x1, z1, 1, 0]]) {
      const length = Math.hypot(bx - ax, bz - az), count = Math.ceil(length / 6), along = ax !== bx;
      for (let i = 0; i < count; i++) {
        const u = (i + 0.5) / count, x = ax + (bx - ax) * u, z = az + (bz - az) * u;
        if (!before(x + ox * 0.1, z + oz * 0.1)) continue;
        gates.push({ x, z, yaw: along ? 0 : Math.PI / 2, sx: length / count / 6 });
      }
    }
    return gates;
  }
  bandSpots(c, random) {
    const [x0, z0, x1, z1] = c.rect, spots = [], step = 3.1;
    for (let z = z0 + 1.6; z < z1 - 0.6; z += step)
      for (let x = x0 + 1.4; x < x1 - 0.6; x += step) {
        const px = x + (random() - 0.5) * 1.8, pz = z + (random() - 0.5) * 1.8, s = 0.85 + random() * 0.45, kind = TREES[Math.floor(random() * 4)];
        const yaw = random() * Math.PI * 2;
        if (!inside(px, pz, c.rect, 1.1) || [...MOUTHS.values()].some(m => Math.hypot(px - m.x, pz - m.z) < 2.9)) continue;
        spots.push({ kind: c.id === 'northEast' && random() < 0.5 ? 'pine' : kind, x: px, z: pz, s, yaw });
      }
    return spots;
  }
  roomFor(x, z, space, c, placed) {
    if (!inside(x, z, c.rect, Math.max(0.8, space * 0.6))) return false;
    for (const r of this.routes.values()) if (nearPoints(r.points, x, z, 1.1 + Math.max(1.22, space))) return false;
    for (const m of MOUTHS.values()) if (Math.hypot(x - m.x, z - m.z) < MOUTH_CLEAR.decor + space) return false;
    const pad = Math.max(1.22, space);
    for (const p of ENDLESS_MAP.plots)
      if (Math.hypot(x - p.x, z - p.z) < MAP.footprint.tower + pad || Math.hypot(x - p.pad[0], z - p.pad[1]) < MAP.footprint.padRadius + pad) return false;
    for (const [gx, gz, gr] of GROVES) if (Math.hypot(x - gx, z - gz) < gr + space) return false;
    return !placed.some(p => Math.hypot(x - p.x, z - p.z) < space + 0.5 * p.s);
  }
  decorSpots(c, random, placed) {
    const out = [];
    const put = (kind, x, z, s, yaw) => {
      if (!this.roomFor(x, z, spaceOf(kind, s), c, placed)) return false;
      const d = { kind, x, z, s, yaw };
      placed.push(d);
      out.push(d);
      return true;
    };
    const [x0, z0, x1, z1] = c.rect;
    for (const [kind, count, low, spread] of CLEARING_DECOR[c.id]) {
      for (let i = 0, n = 0; i < count * 80 && n < count; i++) {
        const x = x0 + random() * (x1 - x0), z = z0 + random() * (z1 - z0), s = low + random() * spread, yaw = random() * Math.PI * 2;
        if (kind !== 'ring') { if (put(kind, x, z, s, yaw)) n++; continue; }
        // A fairy ring: a big cap with five small ones around it (map.js's south run).
        if (!put('bigMushroom', x, z, s, yaw)) continue;
        n++;
        for (let j = 0; j < 5; j++) {
          const a = yaw + j * Math.PI * 2 / 5;
          put('mushroom', x + 2.2 * Math.cos(a), z + 2.2 * Math.sin(a), 0.85, a);
        }
      }
    }
    return out;
  }
  groveSpots(x, z, r, random) {
    const out = [], kinds = ['bush', 'bush', 'leafPile', 'flowers', 'bush'];
    for (let i = 0; i < kinds.length; i++) {
      const a = i * 2.39996 + random() * 0.6, d = Math.sqrt((i + 0.5) / kinds.length) * r * 0.8;
      const px = x + d * Math.cos(a), pz = z + d * Math.sin(a);
      if ([...this.routes.values()].some(route => nearPoints(route.points, px, pz, 2.2))) continue;
      out.push({ kind: kinds[i], x: px, z: pz, s: 0.8 + random() * 0.35, yaw: random() * Math.PI * 2 });
    }
    return out;
  }
  // The wave the board should show (3.8.0: the stage, on a 2부 board). 4.0.0 풍차 언덕: on a 2부 board, the stage plus an eighth for each of its burrow
  // moves made (the sim's springWave; without a sim, the board the state's open heads name: layout.js boardOfPaths), so a move plays as the endless
  // forest's change does; opensOn reads the stage in it.
  kOf(s) {
    if (!this.spring) return this.terrain.source?.forestK ?? stateForestK(s);
    const wave = this.terrain.source?.springWave, board = wave ? dealAt(s.run.seed, s.chapter, wave) : boardOfPaths(s.run.seed, s.chapter, s.openPaths);
    return s.chapter + (board.step ?? 0) / 8;
  }
  layoutOf(k) {
    return this.spring ? springLayout(this.seed, Math.floor(k), Math.round((k % 1) * 8)) : forestLayout(this.seed, k);
  }
  // The g from which slot `id` shows on a board whose open sites are `open`: 0 when it is open (all of it), else the start of the stretch it
  // shares with an open road (the trunk the open roads walk), SHUT when none.
  visOf(id, open) {
    if (open.has(id)) return 0;
    const route = this.routes.get(id);
    let best = 0;
    for (const o of open) best = Math.max(best, route.shared.get(o) ?? 0);
    return best > 0 ? 1 - best / route.length : SHUT;
  }
  // The open road that shows the most of slot `id` (the one whose dig or abandonment moves its front).
  causeOf(id, open) {
    const route = this.routes.get(id);
    let best = 0, cause = id;
    for (const o of open) if ((route.shared.get(o) ?? 0) > best) { best = route.shared.get(o); cause = o; }
    return cause;
  }
  setFront(route, g) {
    if (g <= 0) this.terrain.ground.front(route.slot, SHUT);
    else this.terrain.ground.front(route.slot, -1, SHUT, SHUT, g);
  }
  clearingOpen(c) {
    return this.shown.has(CLEARINGS.indexOf(c));
  }
  // Is clearing c open on the board of wave k (its wave, or the sim keeps it open under a tower)?
  opensOn(c, k) {
    if (this.spring) return (this.woods.get(c.id) ?? Infinity) <= k;
    return c.from <= k || !!this.terrain.source?.openRegions?.includes(c);
  }
  // Is (x, z) in a clearing still shut? (world-life keeps its perches and critters out of the band forest.)
  closedAt(x, z) {
    const c = clearingAt(x, z);
    return !!c && !this.clearingOpen(c);
  }
  // Story decor hidden by the open sites.
  hidden(open) {
    const out = new Set();
    for (const f of this.fade) if (f.sites.some(id => open.has(id))) out.add(f.p);
    return out;
  }
  // The saplings' spots on a board: along every abandoned spur (a site dug before and shut now, from its mouth to where it meets an open road),
  // every SAPLING_STEP m, a little off its middle line, clear of open pavement, open mouths and tower sites.
  saplingSpots(layout) {
    const open = new Set(layout.open), spots = [], v = this.sample;
    const openRoutes = layout.open.map(id => this.routes.get(id));
    for (const route of this.routes.values()) {
      if (open.has(route.id) || !(layout.dug ? layout.dug.has(route.id) : dugBy(this.seed, route.id, layout.k))) continue;
      const g = this.visOf(route.id, open), end = route.length * Math.min(1, g) - 1.1;
      for (let d = 1.4, i = 0; d < end && spots.length < SAPLINGS; d += SAPLING_STEP, i++) {
        sampleRoute(route, d, v);
        const off = (i % 2 ? 0.45 : -0.45), x = v.x + Math.cos(v.yaw) * off, z = v.z - Math.sin(v.yaw) * off;
        if (openRoutes.some(r => nearPoints(r.points, x, z, 2.1))) continue;
        if (layout.open.some(id => { const m = MOUTHS.get(id); return Math.hypot(x - m.x, z - m.z) < 2.6; })) continue;
        if (ENDLESS_MAP.plots.some(p => Math.hypot(x - p.x, z - p.z) < 1.7 || Math.hypot(x - p.pad[0], z - p.pad[1]) < 1.2)) continue;
        if (spots.some(o => Math.hypot(o.x - x, o.z - z) < 1.3)) continue;
        spots.push({ key: route.id + ':' + i, x, z, yaw: d * 1.7, s: 0.8 + 0.3 * ((i * 7 + route.slot) % 5) / 4, at: d / route.length });
      }
    }
    return spots;
  }
  placeRig(rig, site) {
    const m = MOUTHS.get(site), dx = Math.sin(m.yaw), dz = Math.cos(m.yaw), s = (m.s ?? 1) * 1.18;
    rig.site = site;
    rig.mounds.forEach((p, i) => {
      const side = (i ? 1 : -1) * BURROW_GROWTH.laneOffset, root = p.record.rig.root;
      p.d.x = m.x + dz * side - dx * 0.455 * s;
      p.d.z = m.z - dx * side - dz * 0.455 * s;
      p.d.yaw = m.yaw;
      p.scale.set(0.72 * s, s, s);
      root.position.set(p.d.x, 0, p.d.z);
      root.rotation.y = m.yaw;
      root.scale.copy(p.scale);
    });
  }
  placeSapling(slot, spot) {
    const p = slot.p, root = p.record.rig.root;
    slot.key = spot.key;
    p.d.x = spot.x;
    p.d.z = spot.z;
    p.scale.setScalar(spot.s);
    root.position.set(spot.x, 0, spot.z);
    root.rotation.y = spot.yaw;
    root.scale.copy(p.scale);
  }
  // Put the board in the layout of the wave the state shows, at once (a new run, a load, a retry, a board swap).
  reset(s) {
    this.seed = s.run.seed;
    this.timeline.length = this.digs.length = this.closes.length = this.opening.length = 0;
    this.clock = this.closeClock = 0;
    this.held = false;
    this.closing = null;
    this.k = this.kOf(s);
    this.apply(this.layoutOf(this.k));
    for (const m of this.mounds) { m.site = null; this.terrain.place(m.p, false); }
  }
  pave(ids) {
    this.paved = new Set(ids);
    this.pavedVersion++;
  }
  apply(layout) {
    const t = this.terrain, open = new Set(layout.open);
    this.layout = layout;
    this.pave(layout.open);
    for (const route of this.routes.values()) this.setFront(route, this.visOf(route.id, open));
    this.shown.clear();
    CLEARINGS.forEach((c, i) => {
      const on = this.opensOn(c, layout.k);
      if (on) this.shown.add(i);
      this.clearOpen.setComponent(i, on ? 1 : 0);
      for (const p of this.gates[i]) t.place(p, !on);
      for (const p of this.band[i]) t.place(p, !on);
      for (const p of this.decor[i]) t.place(p, on);
    });
    LOGICAL.forEach((r, ri) => {
      const at = layout.bases.indexOf(r.id), rig = this.pool[ri];
      if (at >= 0) this.placeRig(rig, layout.open[at]);
      for (const p of rig.mounds) t.place(p, at >= 0);
    });
    this.groves.forEach((props, i) => { for (const p of props) t.place(p, this.grove(layout.k, i)); });
    const hide = this.hidden(open);
    for (const { p } of this.fade) if (hide.has(p)) t.place(p, false);
    const spots = this.saplingSpots(layout);
    this.saplings.forEach((slot, i) => {
      if (i < spots.length) this.placeSapling(slot, spots[i]);
      else slot.key = null;
      t.place(slot.p, i < spots.length);
    });
    t.version++;
  }
  // Run `fn` `at` s from now (on the closing clock when `closing`: it only runs while no animal walks a road that closed).
  later(at, fn, closing = false) {
    this.timeline.push({ at: (closing ? this.closeClock : this.clock) + at, fn, closing });
  }
  // The board moves from the layout it shows to wave k's.
  change(s, k) {
    this.finish();
    const t = this.terrain, fx = t.fx, before = this.layout, after = this.layoutOf(k);
    const O0 = new Set(before.open), O1 = new Set(after.open);
    this.k = k;
    this.layout = after;
    this.closing = new Set(before.open.filter(id => !O1.has(id)));
    this.pave([...O0, ...O1]);
    // The camera's look at the first new mouth (view/index.js).
    this.terrain.onForestChange?.(after.open.filter(id => !O0.has(id)));
    // The fronts: a slot shows more (a dig, from the new burrow toward the barn) or less (grass, from the old burrow toward the join). Each
    // runs along the road that causes it, in metres to the barn door, so a front that crosses from one slot's texels to another's runs on.
    const groups = (list, cause, member) => {
      let g = list.find(x => x.cause === cause);
      if (!g) list.push(g = { cause, members: [], hi: 0, lo: Infinity, t: 0 });
      g.members.push(member);
      g.hi = Math.max(g.hi, member.hi);
      g.lo = Math.min(g.lo, member.lo);
    };
    for (const [id, route] of this.routes) {
      const from = this.visOf(id, O0), to = this.visOf(id, O1), len = route.length;
      if (from === to) continue;
      if (to < from) groups(this.digs, O1.has(id) ? id : this.causeOf(id, O1), { route, from, to, lo: len * (1 - Math.min(1, from)), hi: len * (1 - to) });
      else groups(this.closes, O0.has(id) ? id : this.causeOf(id, O0), { route, from, to, lo: len * (1 - Math.min(1, to)), hi: len * (1 - from) });
    }
    // The clearing that opens: its gate falls, its band trees sink, its floor brightens, its own decor grows in behind them.
    CLEARINGS.forEach((c, i) => {
      if (!this.opensOn(c, k) || this.shown.has(i)) return;
      this.shown.add(i);
      this.opening.push({ i, t: 0 });
      for (const p of this.gates[i]) {
        t.animate(p, 'gone');
        fx.burst('plank', p.d.x, 0.55, p.d.z, 10, 0xab7040, 2.5);
        fx.burst('leaf', p.d.x, 0.7, p.d.z, 9, 0xe59232, 3);
      }
      this.band[i].forEach((p, j) => t.animate(p, 'sink', 0.05 + 0.35 * ((j * 37) % 11) / 11));
      this.decor[i].forEach((p, j) => t.animate(p, 'born', 0.9 + 0.9 * ((j * 53) % 17) / 17));
    });
    // The burrows: a road that opens bursts out of the ground; one that moves collapses at the old site and bursts open at the new one.
    LOGICAL.forEach((r, ri) => {
      const rig = this.pool[ri], was = before.bases.indexOf(r.id), now = after.bases.indexOf(r.id);
      if (now < 0) return;
      const site = after.open[now];
      if (was >= 0 && before.open[was] === site) return;
      if (was >= 0) {
        this.collapse(before.open[was]);
        for (const p of rig.mounds) t.animate(p, 'gone');
      }
      this.later(was >= 0 ? TIMES.erupt : 0.3, () => {
        this.placeRig(rig, site);
        for (const p of rig.mounds) t.animate(p, 'born');
        this.erupt(site);
      });
    });
    // Groves reshuffle with the epoch.
    this.groves.forEach((props, i) => {
      const on = this.grove(k, i);
      if (on === this.grove(before.k, i)) return;
      props.forEach((p, j) => t.animate(p, on ? 'born' : 'gone', on ? 0.4 + 0.08 * j : 0.05 * j));
    });
    // Story decor steps aside as a dig reaches it, and grows back once a spur has closed.
    const hide0 = this.hidden(O0), hide1 = this.hidden(O1);
    for (const { p } of this.fade) {
      if (hide1.has(p) && !hide0.has(p)) t.animate(p, 'gone', 0.25);
      else if (hide0.has(p) && !hide1.has(p)) this.later(TIMES.close + 0.2, () => t.animate(p, 'born'), true);
    }
    // Saplings: the ones on a spur dug again go, new ones rise behind the closing grass.
    const spots = this.saplingSpots(after), keys = new Set(spots.map(x => x.key));
    for (const slot of this.saplings) if (slot.key && !keys.has(slot.key)) { slot.key = null; t.animate(slot.p, 'gone'); }
    const kept = new Set(this.saplings.map(x => x.key));
    let free = 0;
    for (const spot of spots) {
      if (kept.has(spot.key)) continue;
      while (free < this.saplings.length && (this.saplings[free].key || this.busy(this.saplings[free].p))) free++;
      if (free >= this.saplings.length) break;
      const slot = this.saplings[free++];
      slot.key = spot.key;
      this.later(TIMES.close * Math.min(1, 0.35 + spot.at) + 0.3, () => { this.placeSapling(slot, spot); t.animate(slot.p, 'born'); }, true);
    }
    t.version++;
  }
  // Is grove i up at wave k (never on a 2부 board)?
  grove(k, i) {
    return !this.spring && groveOn(this.seed, k, i);
  }
  busy(p) {
    return p.record.rig.root.visible || p.wait || p.born || p.gone || p.sink;
  }
  collapse(site) {
    const m = MOUTHS.get(site), fx = this.terrain.fx;
    const x = m.x - Math.sin(m.yaw) * 0.6, z = m.z - Math.cos(m.yaw) * 0.6;
    fx.burst('dust', x, 0.4, z, 12, 0xb89670, 2.4, true);
    fx.burst('leaf', x, 0.8, z, 5, 0x8a6a48, 2, true);
    fx.ring(x, z, 2.6, 0x6d5547, 0.6, 0.7);
  }
  erupt(site) {
    const m = MOUTHS.get(site), fx = this.terrain.fx, tint = ROAD_TINTS[site] ?? 0xf6aa3d;
    const x = m.x - Math.sin(m.yaw) * 0.6, z = m.z - Math.cos(m.yaw) * 0.6;
    fx.burst('dust', x, 0.5, z, 14, 0xd2b48a, 3.2, true);
    fx.burst('leaf', x, 1.1, z, 8, tint, 3.2, true);
    fx.burst('star', x, 1.6, z, 5, tint, 2.2, true);
    fx.ring(x, z, 3.4, tint, 0.7, 0.86);
  }
  // Finish whatever change is still playing (a second change in a row: a jump, a load), so the next starts from a settled board.
  finish() {
    if (!this.timeline.length && !this.digs.length && !this.closes.length && !this.opening.length) return;
    this.timeline.sort((a, b) => a.closing - b.closing || a.at - b.at);
    for (const e of this.timeline) e.fn();
    this.timeline.length = this.digs.length = this.closes.length = this.opening.length = 0;
    this.apply(this.layout);
  }
  // The dig cue (roads.js): mole mounds at the mouths about to be dug.
  cue(sites) {
    const t = this.terrain;
    for (const m of this.mounds) if (m.site && !sites.includes(m.site)) { m.site = null; t.animate(m.p, 'gone'); }
    for (const site of sites) {
      if (this.mounds.some(m => m.site === site)) continue;
      const m = this.mounds.find(x => !x.site && !this.busy(x.p));
      if (!m) break;
      const mouth = MOUTHS.get(site), p = m.p, root = p.record.rig.root;
      m.site = site;
      p.d.x = mouth.x - Math.sin(mouth.yaw) * 0.5;
      p.d.z = mouth.z - Math.cos(mouth.yaw) * 0.5;
      root.position.set(p.d.x, 0, p.d.z);
      root.rotation.y = mouth.yaw;
      t.animate(p, 'born');
    }
  }
  update(s, dt) {
    // The change the sim made plays once the field is in sight: a wave that changes the forest often ends on a card pick, which covers it.
    const k = this.kOf(s);
    if (k !== this.k && this.layout && !BEHIND.has(s.phase)) this.change(s, k);
    this.clock += dt;
    // A road that closed keeps its pavement while an animal still walks it (the hold's fallback lets a change happen with animals out).
    this.live.clear();
    for (const e of s.enemies) if (e.hp > 0) this.live.add(e.pathId);
    this.held = [...this.closing ?? []].some(id => this.live.has(id));
    if (!this.held) this.closeClock += dt;
    for (let i = 0; i < this.timeline.length; i++) {
      const e = this.timeline[i];
      if (e.at > (e.closing ? this.closeClock : this.clock)) continue;
      this.timeline.splice(i--, 1);
      e.fn();
    }
    const fx = this.terrain.fx;
    for (let i = 0; i < this.digs.length; i++) {
      const g = this.digs[i];
      g.t += dt;
      const u = Math.min(1, g.t / TIMES.dig), D = g.hi - (g.hi - g.lo) * u;
      for (const m of g.members) {
        const len = m.route.length;
        this.terrain.ground.front(m.route.slot, -1, m.to, 1 - Math.max(D, m.lo) / len, m.from);
      }
      // Dirt flies at the front as it runs.
      const cause = this.routes.get(g.cause);
      if (u < 1 && fx.room(false) > 12 && Math.floor(g.t / 0.09) !== Math.floor((g.t - dt) / 0.09)) {
        sampleRoute(cause, Math.max(0, cause.length - D), this.sample);
        fx.burst('dust', this.sample.x, 0.3, this.sample.z, 2, 0xc9a77c, 1.6);
      }
      if (u === 1) {
        for (const m of g.members) this.setFront(m.route, m.to);
        this.digs.splice(i--, 1);
      }
    }
    for (let i = 0; i < this.closes.length; i++) {
      const g = this.closes[i];
      if (!this.held) g.t += dt;
      const u = Math.min(1, g.t / TIMES.close), C = g.hi - (g.hi - g.lo) * u;
      for (const m of g.members) {
        const len = m.route.length, a = 1 - Math.min(m.hi, Math.max(m.lo, C)) / len;
        this.terrain.ground.front(m.route.slot, -1, SHUT, SHUT, a);
      }
      if (u === 1) {
        for (const m of g.members) this.setFront(m.route, m.to);
        this.closes.splice(i--, 1);
      }
    }
    for (let i = 0; i < this.opening.length; i++) {
      const o = this.opening[i];
      o.t += dt;
      const u = Math.min(1, o.t / TIMES.open);
      this.clearOpen.setComponent(o.i, u * u * (3 - 2 * u));
      if (u === 1) {
        this.opening.splice(i--, 1);
        this.pavedVersion++;
      }
    }
    if (!this.timeline.length && !this.closes.length) this.closing = null;
    if (this.layout && !this.closes.length && this.paved.size > this.layout.open.length) this.pave(this.layout.open);
  }
}
