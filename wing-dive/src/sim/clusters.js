import { behindRidge } from './horizon.js';
import { distance, visible } from './mesh.js';
import { TREE, HOUSE, CRAG } from './settlement.js';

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
  const cuts = new Uint32Array(49);
  let tail = items.length;
  for (let i = 0; i <= 48; i++) {
    const q = i / 48,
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
    // Billboard sides can tip toward the camera by up to 24% of tree
    // height. Include the width for the almost-vertical sightline.
    if (fade && type === TREE) b.extra = Math.max(b.extra || 0, 0.24 * s.h, s.w);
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
    b.hidden = false;
  }
  return groups;
}

// Rock clumps at the take-off ledge are dense. Test individual rocks
// against a padded frustum when we repack, not on every frame. Retain the
// original group ranges and member order (depth ties are order dependent).
// Precompute normalized cone planes once per rock repack. A rock fits
// inside a sphere with radius max(width,height/2,depth) plus its maximum
// horizontal shear. The extra padding covers motion between repacks.
// An 11 m margin covers about ten frames at 65 m/s. Recheck the cone
// immediately on head turns and keep all previous instances in order.
const DRIFT = 11;
function cone(c, p) {
  for (let i = 0; i < 16; i += 4) {
    const side = i < 8,
      k = i % 8 ? 1 : -1;
    const scale = side ? c.hw : c.hh;
    const x = c.fx * scale + k * (side ? c.rx : c.ux);
    const y = c.fy * scale + k * (side ? c.ry : c.uy);
    const z = c.fz * scale + k * (side ? c.rz : c.uz);
    const w = 1 / Math.sqrt(x * x + y * y + z * z);
    p[i] = x * w;
    p[i + 1] = y * w;
    p[i + 2] = z * w;
    p[i + 3] = DRIFT + 0.1 - (c.x * x + c.y * y + c.z * z) * w;
  }
}
function clipRocks(data, groups, planes, target, ids, geo) {
  let first = Infinity,
    last = 0,
    n = 0;
  for (const g of groups)
    if (g.seen) {
      const stop = (g.base + g.count) * 8;
      for (let i = g.base * 8; i < stop; i += 8) {
        const x = data[i],
          y = data[i + 1] + data[i + 3] * 0.5,
          z = data[i + 2];
        const radius = Math.max(data[i + 3] * 0.5, data[i + 4], data[i + 5]) + 0.225 * data[i + 4];
        if (
          x * planes[0] + y * planes[1] + z * planes[2] + planes[3] < -radius ||
          x * planes[4] + y * planes[5] + z * planes[6] + planes[7] < -radius ||
          x * planes[8] + y * planes[9] + z * planes[10] + planes[11] < -radius ||
          x * planes[12] + y * planes[13] + z * planes[14] + planes[15] < -radius
        )
          continue;
        if (ids[n] !== i) {
          ids[n] = i;
          first = Math.min(first, n);
          last = n + 1;
          for (let j = 0; j < 8; j++) target.array[n * 8 + j] = data[i + j];
        }
        n++;
      }
    }
  geo.instanceCount = n;
  if (last) write(target, 8 * first, 8 * last);
}
function write(buffer, from, to) {
  buffer.clearUpdateRanges();
  buffer.addUpdateRange(from, to - from);
  buffer.needsUpdate = true;
}

export function batches(groups, type, data, buffer, geo, ridge) {
  const range = type === TREE ? 3240 : type === HOUSE ? 5200 : 2620;
  const ids = type === CRAG ? new Int32Array(data.length / 8).fill(-1) : null;
  let previous = null;
  const expanded = {};
  const planes = ids ? new Float64Array(16) : null;
  if (!ids)
    for (const g of groups) {
      g.block = data.subarray(g.base * 8, (g.base + g.count) * 8);
      g.drawn = 0;
      g.offset = -1;
    }
  const eye = { x: Infinity, y: 0, z: 0 };
  const occlude = !!ridge && type !== CRAG;
  return (c) => {
    let change = false;
    const test = occlude && c.z >= -1900 && c.z <= -240;
    // Unlike angular culling, this test does not depend on view direction.
    // A 6 m safety pad covers every translation below this threshold.
    const moved = test && (c.x - eye.x) ** 2 + (c.y - eye.y) ** 2 + (c.z - eye.z) ** 2 >= 28;
    if (moved) {
      eye.x = c.x;
      eye.y = c.y;
      eye.z = c.z;
    }
    for (const g of groups) {
      const x = g.x - c.x,
        y = g.y - c.y,
        z = g.z - c.z;
      const d = distance(g, x, y, z);
      let use = d < range && visible(g, c, x, y, z, 28);
      if (moved) g.hidden = use && d >= 64 && behindRidge(ridge, c, g, x, y, z);
      if (test && g.hidden) use = false;
      if (use !== g.seen) {
        g.seen = use;
        change = true;
      }
    }
    // During reuse, camera translation stays inside the motion padding.
    // The tree cutoff includes 50 m beyond the 1,690 m fade start.
    if (!change && previous) {
      if (type === HOUSE) return;
      const d = (c.x - previous.x) ** 2 + (c.y - previous.y) ** 2 + (c.z - previous.z) ** 2;
      if (type === TREE ? d < 2401 : d < DRIFT * DRIFT && contains(expanded, c)) return;
    }
    previous ??= {};
    previous.x = c.x;
    previous.y = c.y;
    previous.z = c.z;
    if (ids) {
      Object.assign(expanded, c);
      expanded.hw += 0.036 * (1 + c.hw * c.hw) + c.hh * 0.015;
      expanded.hh += 0.036 * (1 + c.hh * c.hh) + c.hw * 0.015;
      cone(expanded, planes);
      clipRocks(data, groups, planes, buffer, ids, geo);
      return;
    }
    // Visible prefixes that still occupy the same slots are already in
    // GPU memory. Cover all other edits with a single bufferSubData range.
    let n = 0,
      first = Infinity,
      last = 0;
    for (const g of groups)
      if (g.seen) {
        let count = g.count;
        if (g.cuts) {
          const d = distance(g, g.x - c.x, g.y - c.y, g.z - c.z);
          count = g.cuts[Math.max(0, Math.min(48, Math.floor((d - 1740) / 31.25)))];
        }
        if (!count) {
          g.drawn = 0;
          continue;
        }
        if (g.offset !== n || count > g.drawn) {
          const skip = g.offset === n ? g.drawn : 0;
          first = Math.min(first, n + skip * 8);
          last = n + count * 8;
          if (!skip && count === g.count) buffer.array.set(g.block, n);
          else if (count - skip > 40) buffer.array.set(g.block.subarray(skip * 8, count * 8), n + skip * 8);
          else for (let i = 8 * skip; i < 8 * count; i++) buffer.array[n + i] = g.block[i];
        }
        g.offset = n;
        g.drawn = count;
        n += count * 8;
      } else g.drawn = 0;
    geo.instanceCount = n >> 3;
    if (last) write(buffer, first, last);
  };
}

// The old cone includes a motion margin along all four planes. Keep it
// until one of the four current corner rays no longer fits in its cone.
function contains(p, c) {
  for (let i = 0; i < 4; i++) {
    const x = c.fx + (i & 1 ? 1 : -1) * c.hw * c.rx + (i & 2 ? 1 : -1) * c.hh * c.ux;
    const y = c.fy + (i & 1 ? 1 : -1) * c.hw * c.ry + (i & 2 ? 1 : -1) * c.hh * c.uy;
    const z = c.fz + (i & 1 ? 1 : -1) * c.hw * c.rz + (i & 2 ? 1 : -1) * c.hh * c.uz;
    const d = x * p.fx + y * p.fy + z * p.fz;
    if (Math.abs(x * p.rx + y * p.ry + z * p.rz) > p.hw * d || Math.abs(x * p.ux + y * p.uy + z * p.uz) > p.hh * d)
      return false;
  }
  return true;
}
