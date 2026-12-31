import { nearSpans } from './vaults.js';
import { N, SIDE } from './dem.js';
import { clamp } from '../math.js';

// Sample the shortest 3D distance from the pilot centre to the actual
// terrain triangles. A signed vertical AGL alone misses vertical cliffs.
// Run independently of the 120 Hz contact tests; this never steers the wing.
const LIMIT = 32;
const RADIUS = 10;
const INTERVAL = 5; // 24 Hz, approximately 2 m at trim
const cache = new WeakMap();

function ranges(relief) {
  let table = cache.get(relief);
  if (table) return table;
  table = new Float32Array(relief.leaves.length * 32);
  for (const p of relief.leaves) {
    let i = p.id * 32;
    for (let b = 0; b < N; b += 8)
      for (let a = 0; a < N; a += 8) {
        let min = Infinity,
          max = -Infinity;
        let k = p.offset + b * SIDE + a;
        for (let z = 0; z <= 8; z++, k += SIDE)
          for (let x = 0; x <= 8; x++) {
            const y = relief.dem[k + x];
            min = Math.min(min, y);
            max = Math.max(max, y);
          }
        table[i++] = min;
        table[i++] = max;
      }
  }
  cache.set(relief, table);
  return table;
}
function reduce(q, x, y, n) {
  const d = x * x + y * y + n * n;
  if (d < q.best) {
    q.best = d;
    q.east = -x;
    q.north = -n;
  }
}
function edge(q, x, y, n, dx, dy, dn) {
  const t = clamp((x * dx + y * dy + n * dn) / (dx * dx + dy * dy + dn * dn));
  reduce(q, x - t * dx, y - t * dy, n - t * dn);
}
// The two triangles of a cell use opposite signed steps from their
// right-angle corners. Use orthogonal projection inside the face and the
// closest of the three edge segments outside it.
export function triangle(q, x, y, n, s, a, b) {
  const u = a / s,
    v = b / s;
  const h = (y - x * u - n * v) / (1 + u * u + v * v);
  const i = (x + h * u) / s,
    j = (n + h * v) / s;
  if (i >= 0 && j >= 0 && i + j <= 1) {
    reduce(q, -h * u, h, -h * v);
    return;
  }
  if (j < 0) edge(q, x, y, n, s, a, 0);
  if (i < 0) edge(q, x, y, n, 0, b, s);
  if (i + j > 1) edge(q, x - s, y - a, n, -s, b - a, s);
}

function scan(node, q) {
  if (node.c) {
    const dx = node.x - q.x,
      dn = node.z - q.n;
    const first = (dx <= 0 ? 1 : 0) + (dn <= 0 ? 2 : 0);
    scan(node.c[first], q);
    if (dx * dx < q.best) scan(node.c[first ^ 1], q);
    if (dn * dn < q.best) scan(node.c[first ^ 2], q);
    if (dx * dx + dn * dn < q.best) scan(node.c[first ^ 3], q);
    return;
  }
  const s = node.step;
  const x = q.x - node.x,
    n = q.n - node.z,
    y = q.y;
  const dem = q.dem,
    t = q.table;
  const k = node.id * 32;
  const extent = 8 * s;
  const r = Math.sqrt(q.best);
  const i0 = Math.max(0, Math.floor((x - r) / extent)),
    i1 = Math.min(3, Math.floor((x + r) / extent));
  const j0 = Math.max(0, Math.floor((n - r) / extent)),
    j1 = Math.min(3, Math.floor((n + r) / extent));
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const a = k + (j * 4 + i) * 2;
      const dx = Math.max(i * extent - x, x - (i + 1) * extent, 0);
      const dn = Math.max(j * extent - n, n - (j + 1) * extent, 0);
      const dy = Math.max(t[a] - y, y - t[a + 1], 0);
      if (dx * dx + dn * dn + dy * dy >= q.best) continue;
      for (let row = j * 8; row < j * 8 + 8; row++) {
        const v = n - row * s,
          b = Math.max(-v, v - s, 0),
          z2 = b * b;
        if (z2 >= q.best) continue;
        let m = node.offset + row * SIDE + 8 * i;
        for (let col = i * 8; col < i * 8 + 8; col++, m++) {
          const u = x - col * s,
            w = Math.max(-u, u - s, 0),
            d = w * w + z2;
          if (d >= q.best) continue;
          const h0 = dem[m],
            h1 = dem[m + 1],
            h2 = dem[m + SIDE],
            h3 = dem[m + SIDE + 1];
          const by = Math.max(Math.min(h0, h1, h2, h3) - y, y - Math.max(h0, h1, h2, h3), 0);
          if (d + by * by >= q.best) continue;
          triangle(q, u, y - h0, v, s, h1 - h0, h2 - h0);
          triangle(q, u - s, y - h3, v - s, -s, h2 - h3, h1 - h3);
        }
      }
    }
}

export function initProximity(f) {
  const relief = f.world.relief;
  f.terrainDistance = LIMIT;
  f.terrainSide = 0;
  f.closestDistance = Infinity;
  f.closestTime = 0;
  f.wallTime = f._wallStart = f._wallTime = f._wallSide = f._wallUntil = 0;
  f.wallGap = f._wallGap = Infinity;
  f.nearDistance = 0;
  f._proximity = relief?.leaves ? { dem: relief.dem, table: ranges(relief), wait: 0, valid: false } : null;
}

export function sampleProximity(f) {
  const q = f._proximity;
  if (!q || f.time < 2.5 || f.phase !== 'flight') return;
  if (q.wait-- > 0) return;
  q.wait = INTERVAL - 1;
  const prev = f.terrainDistance;
  q.x = f.x;
  q.y = f.y;
  q.n = -f.z;
  q.east = q.north = 0;
  q.best = LIMIT * LIMIT;
  scan(f.world.relief.root, q);
  if (f.y - f.world.water < Math.sqrt(q.best)) {
    q.best = Math.max(0, f.y - f.world.water) ** 2;
    q.east = q.north = 0;
  }
  if (f.world.spanHulls) nearSpans(f.world.spanHulls, q);
  if (f.world.sandstone) f.world.sandstone.nearest(q);
  if (f.world.theme === 3) f.world.contacts?.nearTower(q);
  const d = (f.terrainDistance = Math.sqrt(q.best));
  f.terrainSide = clamp((q.east * Math.cos(f.yaw) - q.north * Math.sin(f.yaw)) / Math.max(d, 0.1), -1, 1);
  // A short grazing pass is easy to miss in the cockpit. Keep its
  // closest frame separately, as an early dive often wins the overall
  // minimum. Ignore the short gap inside the arch and one-frame contacts.
  if (f.passes === f.world.spans?.length && f.passes && f.time > f.passTime + 1.8) {
    if (d <= RADIUS && Math.abs(f.terrainSide) > 0.58) {
      if (!f._wallStart) f._wallStart = f.time;
      if (d < f._wallGap) {
        f._wallSide = f.terrainSide;
        f._wallGap = d;
        f._wallTime = f.time;
      }
      f._wallUntil = f.time + 0.21;
    }
    if (f._wallStart && f.time > f._wallUntil) {
      if (f._wallUntil - f._wallStart >= 0.39 && f._wallGap < f.wallGap) {
        f.wallTime = f._wallTime;
        f.wallGap = f._wallGap;
        f._event('line', { gap: f.wallGap, side: f._wallSide });
      }
      f._wallStart = 0;
      f._wallGap = Infinity;
    }
  }
  if (d < LIMIT && d < f.closestDistance) {
    f.closestDistance = d;
    f.closestTime = f.time;
  }
  if (q.valid && Math.min(d, prev) < RADIUS) {
    const inside = Math.max(d, prev) <= RADIUS ? 1 : (RADIUS - Math.min(d, prev)) / Math.abs(d - prev);
    f.nearDistance += (f.distance - q.distance) * inside;
  }
  q.valid = true;
  q.distance = f.distance;
}
