import { FOOTPRINT, HIGH_GROUND, NOMINAL_ENEMY_RADIUS } from '../data/constants.js';

export const MAX_ID = 2 ** 40;
export const MAX_MONEY = 1e12;

export function newId(c) {
  let id;
  do {
    id = c.nextId;
    c.nextId = id === MAX_ID ? 1 : id + 1;
  } while (c.towerById.has(id) || c.savedOffer?.id === id || c.s.perks.offer?.id === id ||
    c.s.towers.some(t=>t.traitOffer?.offerId===id));
  return id;
}

export function addMoney(state, amount) {
  state.money = Math.min(MAX_MONEY, state.money + amount);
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

// v4: nothing grows. Every road runs whole from its burrow (spawnD 0) to the barn door. `open` says whether
// `stage` has opened it (every road when no stage is given, as in endless); `trunkD` is the distance along
// it where the trunk it shares with the other roads begins (its whole length when it shares none);
// `burrow` is true for a road that has a burrow on the map (every road of the game map).
export function routes(map, stage) {
  const result = new Map();
  for (const path of map.paths) {
    const segments = [];
    let length = 0;
    for (let i = 1; i < path.points.length; i++) {
      const [x,z] = path.points[i-1], [tx,tz] = path.points[i];
      const len = Math.hypot(tx - x, tz - z);
      if (!len) continue;
      segments.push({ x, z, dx: (tx-x)/len, dz: (tz-z)/len, start: length, end: length + len, yaw: Math.atan2(tx-x,tz-z) });
      length += len;
    }
    result.set(path.id, { id: path.id, segments, length, spawnD: 0, trunkD: path.trunkD ?? length,
      open: stage == null || (path.chapter ?? 1) <= stage,
      burrow: !!map.burrows?.some(b => b.pathId === path.id), air: path.air });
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
// Optionally collect continuous distance intervals, merging adjacent segments at corners.
export function coverage(route, x, z, r = 5.5, spans) {
  let sum = 0;
  for (const s of route.segments) {
    const dx = x - s.x, dz = z - s.z, along = dx * s.dx + dz * s.dz;
    const half2 = r*r - (dx * s.dz - dz * s.dx) ** 2;
    if (half2 <= 0) continue;
    const half = Math.sqrt(half2);
    const lo=Math.max(s.start,s.start+along-half), hi=Math.min(s.end,s.start+along+half);
    if (hi<=lo) continue;
    sum+=hi-lo;
    if (spans) {
      const last=spans.at(-1);
      if (last && lo<=last[1]+1e-8) last[1]=hi;
      else spans.push([lo,hi]);
    }
  }
  return sum;
}
// v2.1: what stands on high ground reaches HIGH_GROUND.range times as far.
export const reachOf = plot => plot?.high ? HIGH_GROUND.range : 1;
export function coversLane(route, plot, family, spans) {
  if (family.family === 'tree') return true;
  const base = family.levels[0];
  // A lantern slows flying enemies too. Fountain pulse radius is stored as range.
  if (route.air && !family.air && !base.detect) return false;
  const radius = (base.detect ?? base.range) * reachOf(plot);
  return coverage(route, plot.x, plot.z, radius + NOMINAL_ENEMY_RADIUS, spans) >= 2;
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
export function startPoint(c, chapter = c.s.chapter) {
  const map = c.data.MAP;
  if (chapter === 1) return map.heroStart;
  const entry = map.burrows?.find(b => b.chapter === chapter);
  const id = entry?.pathId ?? c.data.CHAPTERS[chapter-1]?.newPaths[0];
  return map.barn.doors[id] ?? map.barn.doors.N ?? map.heroStart;
}
export function initWorld(c) {
  c.paths = routes(c.data.MAP);
  c.foot = { ...FOOTPRINT, ...c.data.MAP.footprint };
  c.grid = new Grid();
  c.coinGrid = new Grid();
  c.targets = []; c.area = []; c.effects = []; c.neighbors = []; c.coinsNear = []; c.chainIds = [];
  c.enemyById = new Map(); c.towerById = new Map(); c.plotById = new Map(); c.waveById = new Map();
}
