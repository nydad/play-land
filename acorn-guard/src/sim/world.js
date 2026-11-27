import { FOOTPRINT } from '../data/constants.js';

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
  constructor() { this.buckets = new Map(); this.active = []; }
  key(x, z) { return Math.floor(x / 4) * 65536 + Math.floor(z / 4); }
  clear() {
    for (const bucket of this.active) bucket.length = 0;
    this.active.length = 0;
  }
  add(item) {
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
  near(x, z, r, out) {
    out.length = 0;
    const rr = r * r, right = Math.floor((x + r) / 4), bottom = Math.floor((z + r) / 4);
    for (let i = Math.floor((x - r) / 4); i <= right; i++) {
      for (let j = Math.floor((z - r) / 4); j <= bottom; j++) {
        const bucket = this.buckets.get(i * 65536 + j);
        if (bucket) for (const e of bucket) {
          if ((e.x - x) ** 2 + (e.z - z) ** 2 <= rr) out.push(e);
        }
      }
    }
    return out;
  }
}

export function routes(map) {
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
    result.set(path.id, { segments, length, air: path.air });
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
  e.yaw = s.yaw;
}
export function coverage(route, x, z, r = 5.5) {
  let sum = 0;
  for (const s of route.segments) {
    const dx = x - s.x, dz = z - s.z, along = dx * s.dx + dz * s.dz;
    const half2 = r*r - (dx * s.dz - dz * s.dx) ** 2;
    if (half2 <= 0) continue;
    const half = Math.sqrt(half2);
    sum += Math.max(0, Math.min(s.end - s.start, along + half) - Math.max(0, along - half));
  }
  return sum;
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
export function startPoint(c) {
  const map = c.data.MAP;
  if (c.s.chapter === 1) return map.heroStart;
  const path = map.paths.find(p => p.id === c.data.CHAPTERS[c.s.chapter-1].newPaths[0]);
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
  c.foot = { ...FOOTPRINT, ...c.data.MAP.footprint };
  c.grid = new Grid();
  c.coinGrid = new Grid();
  c.targets = []; c.area = []; c.effects = []; c.neighbors = []; c.coinsNear = []; c.chainIds = [];
  c.enemyById = new Map(); c.towerById = new Map(); c.plotById = new Map(); c.waveById = new Map();
}
