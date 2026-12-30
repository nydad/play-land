import { distance, visible } from './mesh.js';
import { TREE, HOUSE } from './settlement.js';

// Preserve instancing across the entire world. Only copy the opaque groups
// that changed visibility. Sorted members give contiguous, aligned subranges.
// The WebGL tree shader already fades instances by this per-tree rank.
// Keep a small margin around the wrap seam and each rejection threshold.
function rank(s) {
  const a = Math.fround(s.x) * 0.119 + Math.fround(s.z) * 0.913;
  const u = a - Math.floor(a);
  return u > 0.997 ? 0 : u;
}
function cuts(items) {
  items.sort((a, b) => rank(a) - rank(b));
  const cuts = new Uint32Array(13);
  let tail = items.length;
  for (let i = 0; i <= 12; i++) {
    const q = i / 12,
      limit = 1 - q * q * (3 - 2 * q) + 0.003;
    while (tail && rank(items[tail - 1]) > limit) tail--;
    cuts[i] = tail;
  }
  return cuts;
}
export function clusters(items, type, fade = false) {
  const grid = new Map(),
    size = type === TREE ? 168 : 200;
  for (const s of items) {
    const k = Math.floor(s.x / size) + 65536 * Math.floor(-s.z / size);
    let b = grid.get(k);
    if (!b) {
      b = { members: [], x0: 1e6, x1: -1e6, y0: 1e6, y1: -1e6, z0: 1e6, z1: -1e6 };
      grid.set(k, b);
    }
    b.members.push(s);
    b.x0 = Math.min(b.x0, s.x - s.w);
    b.x1 = Math.max(b.x1, s.x + s.w);
    b.y0 = Math.min(b.y0, s.y);
    b.y1 = Math.max(b.y1, s.y + s.h);
    b.z0 = Math.min(b.z0, s.z - s.d);
    b.z1 = Math.max(b.z1, s.z + s.d);
  }
  const groups = [...grid.values()];
  groups.sort((a, b) => b.z0 - a.z0);
  let i = 0;
  for (const b of groups) {
    b.x = 0.5 * (b.x0 + b.x1);
    b.y = 0.5 * (b.y0 + b.y1);
    b.z = 0.5 * (b.z0 + b.z1);
    b.rx = b.x1 - b.x;
    b.ry = b.y1 - b.y;
    b.rz = b.z1 - b.z;
    b.base = i;
    if (type === TREE) {
      if (fade) b.cuts = cuts(b.members);
      else b.members.sort((a, b) => b.h - a.h);
    }
    for (const s of b.members) items[i++] = s;
    b.count = b.members.length;
    b.members = null;
    b.seen = false;
  }
  return groups;
}

export function batches(groups, type, data, buffer, geo) {
  const range = type === TREE ? 3240 : type === HOUSE ? 5200 : 2620;
  let vl = -1,
    cx = 0,
    cy = 0,
    cz = 0;
  return (c) => {
    let change = false;
    for (const g of groups) {
      const x = g.x - c.x,
        y = g.y - c.y,
        z = g.z - c.z;
      const use = distance(g, x, y, z) < range && visible(g, c, x, y, z, 28);
      if (use !== g.seen) {
        g.seen = use;
        change = true;
      }
    }
    // The spatial bound at packing time takes an extra 50 metres. Camera
    // translation stays inside the bound until the next group change or repack.
    if (!change && vl >= 0 && (type !== TREE || (c.x - cx) ** 2 + (c.y - cy) ** 2 + (c.z - cz) ** 2 < 2401)) return;
    cx = c.x;
    cy = c.y;
    cz = c.z;
    let n = 0;
    for (const g of groups)
      if (g.seen) {
        const base = g.base * 8;
        let count = g.count;
        if (g.cuts) {
          const d = distance(g, g.x - cx, g.y - cy, g.z - cz);
          count = g.cuts[Math.max(0, Math.min(12, Math.floor((d - 1740) / 125)))];
        }
        const stop = base + count * 8;
        for (let i = base; i < stop; i++) buffer.array[n++] = data[i];
      }
    geo.instanceCount = n >> 3;
    if (n) {
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0, n);
      buffer.needsUpdate = true;
    }
    vl = n;
  };
}
