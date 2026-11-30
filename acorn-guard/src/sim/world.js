import { FOOTPRINT, HIGH_GROUND, NOMINAL_ENEMY_RADIUS } from '../data/constants.js';

export const MAX_ID = 2 ** 40;
export const MAX_MONEY = 1e12;

export function newId(c) {
  let id;
  do {
    id = c.nextId;
    c.nextId = id === MAX_ID ? 1 : id + 1;
  } while (c.towerById.has(id) || c.savedOffer?.id === id || c.s.perks.offer?.id === id);
  return id;
}

export function addMoney(state, amount) {
  state.money = Math.min(MAX_MONEY, state.money + amount);
}

// A durable star purchase can carry a later wallet back to an earlier wave.
// Count replayed income up to that wallet's watermark before paying fresh earnings.
export function earnMoney(c,amount) {
  const income=c.income??0, prepaid=Math.max(0,(c.prepaidIncome??0)-income);
  c.income=Math.min(Number.MAX_SAFE_INTEGER,income+amount);
  addMoney(c.s,Math.max(0,amount-prepaid));
}

export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
export const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
export const dec = (seconds, dt) => seconds <= dt + 1e-9 ? 0 : seconds - dt;
export const clone = value => structuredClone(value);
export function random(c) {
  let n = c.rng = (c.rng + 0x6d2b79f5) >>> 0;
  n = Math.imul(n ^ (n >>> 15), n | 1);
  n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
  return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
}

// Reuse bucket storage and caller-owned query buffers. Each point occupies exactly one cell.
export class Grid {
  constructor() { this.buckets = new Map(); this.active = []; this.maxSize = 0; }
  key(x, z) { return Math.floor(x / 4) * 65536 + Math.floor(z / 4); }
  clear() {
    for (const bucket of this.active) bucket.length = 0;
    this.active.length = 0;
    this.maxSize = 0;
  }
  add(item) {
    this.maxSize = Math.max(this.maxSize, item.size ?? 0);
    const key = this.key(item.x, item.z);
    let bucket = this.buckets.get(key);
    if (!bucket) this.buckets.set(key, bucket = []);
    if (!bucket.length) this.active.push(bucket);
    bucket.push(item);
  }
  moved(item, oldX, oldZ) {
    const key = this.key(oldX, oldZ);
    if (key === this.key(item.x, item.z)) return;
    this.remove(item,oldX,oldZ);
    this.add(item);
  }
  remove(item,x=item.x,z=item.z) {
    const bucket = this.buckets.get(this.key(x,z));
    const index = bucket?.indexOf(item) ?? -1;
    if (index >= 0) bucket.splice(index, 1);
  }
  // limit/accept bound a scan (e.g. a ladybug's neighbours): stop after `limit` accepted bodies.
  near(x, z, r, out, limit = Infinity, accept = null) {
    out.length = 0;
    // Bodies live in their center cell, including elites. Coins have zero radius.
    const span = r + this.maxSize, right = Math.floor((x + span) / 4), bottom = Math.floor((z + span) / 4);
    for (let i = Math.floor((x - span) / 4); i <= right; i++) {
      for (let j = Math.floor((z - span) / 4); j <= bottom; j++) {
        const bucket = this.buckets.get(i * 65536 + j);
        if (bucket) for (const e of bucket) {
          if ((e.x - x) ** 2 + (e.z - z) ** 2 <= (r + (e.size ?? 0)) ** 2 && (!accept || accept(e))) {
            out.push(e);
            if (out.length >= limit) return out;
          }
        }
      }
    }
    return out;
  }
}

// v2.2 (playtest: "Y자가 이런의미가 아닌데"): the roads merge before the barn. Two ground roads that meet walk
// the same whole segments from the junction to the barn door: the length of that common last stretch (0 when they
// never meet, the road's own length for the road itself). Points are compared exactly: a road joins another at one
// of its corners (tools/validate-data.mjs).
export function sharedRun(a, b) {
  let i = a.length - 1, j = b.length - 1, length = 0;
  const same = (p, q) => p[0] === q[0] && p[1] === q[1];
  if (i < 0 || j < 0 || !same(a[i], b[j])) return 0;
  for (; i > 0 && j > 0 && same(a[i-1], b[j-1]); i--, j--) length += Math.hypot(a[i][0]-a[i-1][0], a[i][1]-a[i-1][1]);
  return length;
}
// Where a road's own branch ends: the route distance at which it meets another of the `open` roads (its length if
// it meets none). Everything past it is shared road. `routes` maps id → { length, shared } (routes() or the view's).
export function mergeAt(routes, id, open) {
  const route = routes.get(id);
  let shared = 0;
  for (const other of open) if (other !== id) shared = Math.max(shared, route.shared.get(other) ?? 0);
  return route.length - shared;
}
// v2.2 (playtest: "Y자가 이런의미가 아닌데"): the roads merge before the barn, so the open ground roads form a tree of
// legs: each road's own branch, from its burrow to where it meets another open road, and every stretch two or more
// roads share after that, listed once (by the first of its roads in `open` order). A leg { route, roads, from, to,
// head } runs over route distances [from, to] of `route`; `head`: a shared leg that starts where own branches end.
// Cached per route map and open set.
const legMemo = new WeakMap();
export function roadLegs(routes, open) {
  const memo = legMemo.get(routes);
  if (memo && memo.open.length === open.length && memo.open.every((id, i) => id === open[i])) return memo.legs;
  const ids = open.filter(id => routes.get(id) && !routes.get(id).air), legs = [];
  for (const id of ids) {
    const route = routes.get(id);
    let leg = null;
    for (let i = 1; i < route.points.length; i++) {
      const from = route.lengths[i - 1], to = route.lengths[i], before = route.length - from;
      // The roads that walk this segment: those that share at least the way left from its start. The set only grows
      // toward the barn, and once an earlier road walks it, that road lists the rest of the way.
      const roads = ids.filter(o => o === id || (route.shared.get(o) ?? 0) >= before - 1e-6);
      if (roads[0] !== id) break;
      if (leg && leg.roads.length === roads.length) leg.to = to;
      else legs.push(leg = { route, roads, from, to, head: !!leg && leg.roads.length === 1 });
    }
  }
  legMemo.set(routes, { open: [...open], legs });
  return legs;
}
export function routes(map) {
  const result = new Map();
  for (const path of map.paths) {
    const segments = [], lengths = [0];
    let length = 0;
    for (let i = 1; i < path.points.length; i++) {
      const [x,z] = path.points[i-1], [tx,tz] = path.points[i];
      const len = Math.hypot(tx - x, tz - z);
      lengths.push(length + len);
      if (!len) continue;
      segments.push({ x, z, dx: (tx-x)/len, dz: (tz-z)/len, start: length, end: length + len, yaw: Math.atan2(tx-x,tz-z) });
      length += len;
    }
    // shared: other road id → the length of the last stretch both walk (sharedRun). Flyers keep to their own lanes.
    const shared = new Map();
    for (const other of map.paths) if (other !== path && !path.air && !other.air) {
      const run = sharedRun(path.points, other.points);
      if (run > 0) shared.set(other.id, run);
    }
    result.set(path.id, { ...path, segments, lengths, length, shared });
  }
  return result;
}
export function position(e, route, memory) {
  let i = memory.segment;
  while (i && e.d < route.segments[i].start) i--;
  while (i + 1 < route.segments.length && e.d >= route.segments[i].end) i++;
  const s = route.segments[i];
  memory.segment = i;
  e.x = s.x + s.dx * (e.d - s.start);
  e.z = s.z + s.dz * (e.d - s.start);
  if (memory.lateral) {
    // Blend the road normals for half a meter at corners so the flyers turn smoothly.
    const along = e.d - s.start, left = s.end - e.d;
    const turn = Math.min(0.5, (s.end - s.start) / 2);
    const neighbor = along < turn ? route.segments[i-1] : left < turn ? route.segments[i+1] : null;
    const mix = neighbor ? (1 - Math.min(along,left) / turn) / 2 : 0;
    e.x += memory.lateral * (s.dz + mix * ((neighbor?.dz ?? s.dz) - s.dz));
    e.z -= memory.lateral * (s.dx + mix * ((neighbor?.dx ?? s.dx) - s.dx));
  }
  e.yaw = s.yaw;
}
export function rankOpening(plots, lanes, families, measure) {
  let best=null, bestLength=0, bestMiddle=0;
  for (const p of plots) {
    let length=0;
    for (const family of families) {
      const placement=measure(p,family);
      if (placement.lanes.length) length=Math.max(length,placement.unique);
    }
    let middle=Infinity;
    if (length<COVERED) continue;
    for (const route of lanes) if (!route.air) middle=Math.min(middle,Math.abs(laneSpot(route,p)-route.length/2));
    if (length>bestLength+1e-6 || (Math.abs(length-bestLength)<=1e-6 && middle<bestMiddle-1e-6)) {
      best=p; bestLength=length; bestMiddle=middle;
    }
  }
  return best;
}
// Route distance of the lane point nearest to (x, z).
function laneSpot(route,{x,z}) {
  let best=Number.MAX_VALUE, at=0;
  for (const seg of route.segments) {
    const t=Math.max(0,Math.min(seg.end-seg.start,(x-seg.x)*seg.dx+(z-seg.z)*seg.dz));
    const d=(seg.x+seg.dx*t-x)**2+(seg.z+seg.dz*t-z)**2;
    if (d<best) { best=d; at=seg.start+t; }
  }
  return at;
}
// A typical Lv1 circle, and the road length inside a circle that counts as covering the road.
export const NOMINAL_REACH = 5.5, COVERED = 2;
// v2.2: `end` counts only the road before that route distance (a road's own branch: mergeAt).
export function coverage(route, x, z, r = NOMINAL_REACH, end = Infinity) {
  let sum = 0;
  for (const s of route.segments) {
    if (s.start >= end) break;
    const dx = x - s.x, dz = z - s.z, along = dx * s.dx + dz * s.dz;
    const half2 = r*r - (dx * s.dz - dz * s.dx) ** 2;
    if (half2 <= 0) continue;
    const half = Math.sqrt(half2);
    sum += Math.max(0, Math.min(s.end - s.start, along + half, end - s.start) - Math.max(0, along - half));
  }
  return sum;
}
// A representative animal can enter range by its body radius, including the mortar's inner boundary.
export function lengthInRange(path,p,b,end=Infinity) {
  if (!path || !b.range || (path.air && !b.air)) return 0;
  const outer=coverage(path,p.x,p.z,b.range+NOMINAL_ENEMY_RADIUS,end);
  const inner=b.minRange-NOMINAL_ENEMY_RADIUS;
  return inner>0 ? outer-coverage(path,p.x,p.z,inner,end) : outer;
}
// Preserve each road's targeting length while charging shared pavement only to its first road.
export function measurePlacement(geometry,open,p,b) {
  const lanes=[], branches=[], shared=[];
  let best=null, length=0, unique=0;
  const earlier=[];
  for (const id of open) {
    const path=geometry.get(id);
    if (!path) continue;
    const total=lengthInRange(path,p,b);
    // Only the prefix before the first join with an earlier route adds new pavement.
    unique+=earlier.length ? lengthInRange(path,p,b,mergeAt(geometry,id,earlier)) : total;
    earlier.push(id);
    if (total<COVERED) continue;
    lanes.push(id);
    if (total>length) { length=total; best=id; }
    const merge=mergeAt(geometry,id,open);
    const own=merge===path.length ? total : lengthInRange(path,p,b,merge);
    if (own>1e-6) branches.push(id);
    if (total-own>1e-6) shared.push(id);
  }
  return Object.freeze({lanes:Object.freeze(lanes),branches:Object.freeze(branches),shared:Object.freeze(shared),best,length,unique});
}
// v2.1: what stands on high ground reaches HIGH_GROUND.range times as far.
export const reachOf = plot => plot?.high ? HIGH_GROUND.range : 1;
export function coversLane(route, plot, family) {
  if (family.family === 'tree') return true;
  const base = family.levels[0];
  // Fountain pulse radius and the leaf trap's reach are stored as range.
  if (route.air && !family.air) return false;
  const radius = (base.range ?? 0) * reachOf(plot);
  return coverage(route, plot.x, plot.z, radius + NOMINAL_ENEMY_RADIUS) >= COVERED;
}
function within(x, z, rect, margin) {
  return x >= rect[0]+margin && z >= rect[1]+margin && x <= rect[2]-margin && z <= rect[3]-margin;
}
function openAt(rects, ch, x, z, margin) {
  for (const item of rects) if (item.chapter <= ch && within(x,z,item.rect,margin)) return true;
  return false;
}
export function walkable(c, x, z) {
  const map = c.data.MAP, ch = c.s.chapter, r = c.foot.hero;
  // Test the union before shrinking it: adjacent regions can share walkable boundaries.
  if (!openAt(map.regions,ch,x-r,z,0) || !openAt(map.regions,ch,x+r,z,0)
    || !openAt(map.regions,ch,x,z-r,0) || !openAt(map.regions,ch,x,z+r,0)) return false;
  if ((x-map.barn.x)**2 + (z-map.barn.z)**2 < (r + c.foot.barn)**2) return false;
  if (openAt(map.water,ch,x,z,-r) && !openAt(map.bridges,ch,x,z,r)) {
    // The deck ends meet dry land; only the sides of the crossing constrain the footprint.
    let crossing = false;
    for (const b of map.bridges) if (b.chapter <= ch && x >= b.rect[0]-r && x <= b.rect[2]+r &&
      z >= b.rect[1]+r && z <= b.rect[3]-r) crossing = true;
    if (!crossing) return false;
  }
  for (const t of c.s.towers) if ((x-t.x)**2 + (z-t.z)**2 < (r+c.foot.tower)**2) return false;
  return true;
}
// v2: at a chapter change the hero waits at the barn door facing the new road. v2.2: every road ends at one door now,
// so the hero waits where the new road joins the roads already open (one stand there guards both); in a chapter
// without a new road, where all the open roads have met. A road that joins none keeps the door rule.
export function startPoint(c, chapter = c.s.chapter) {
  const map = c.data.MAP;
  if (chapter === 1) return map.heroStart;
  const ground = map.paths.filter(p => !p.air), id = c.data.CHAPTERS[chapter-1].newPaths[0];
  const path = map.paths.find(p => p.id === id);
  // The corner `run` m before a road's end (sharedRun sums whole segments from the end, in this order).
  const corner = (p, run) => {
    let i = p.points.length - 1;
    for (let left = run; left > 1e-9 && i > 0; i--) left -= Math.hypot(p.points[i][0]-p.points[i-1][0], p.points[i][1]-p.points[i-1][1]);
    return p.points[i];
  };
  if (path && !path.air) {
    const run = Math.max(0, ...ground.filter(p => p.chapter < chapter).map(p => sharedRun(path.points, p.points)));
    if (run > 0) return corner(path, run);
  } else if (!path) {
    const open = ground.filter(p => p.chapter <= chapter);
    const run = open.length > 1 ? Math.min(...open.slice(1).map(p => sharedRun(open[0].points, p.points))) : 0;
    if (run > 0) return corner(open[0], run);
  }
  const [tx,tz] = path?.points.at(-1) ?? map.heroStart;
  let best = map.heroStart, score = Number.MAX_VALUE;
  for (const door of Object.values(map.barn.doors)) {
    const d = (door[0]-tx)**2 + (door[1]-tz)**2;
    if (d < score) { best = door; score = d; }
  }
  return best;
}
export function initWorld(c) {
  c.paths = routes(c.data.MAP);
  c.mouthIds = new Set(c.data.MAP.burrows.map(b=>b.pathId));
  c.foot = { ...FOOTPRINT, ...c.data.MAP.footprint };
  c.grid = new Grid();
  c.coinGrid = new Grid();
  c.targets = []; c.area = []; c.effects = []; c.neighbors = []; c.coinsNear = []; c.chainIds = [];
  c.enemyById = new Map(); c.towerById = new Map(); c.plotById = new Map(); c.waveById = new Map();
}
