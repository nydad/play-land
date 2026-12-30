import { ridgeBounds, ridgeMask } from './horizon.js';
import { N, SIDE, CELLS } from './dem.js';

// Keep the complete boundary of each survey in every index level. Coarser
// patches have the exact same outline and never expose a hole at a join.
export const layouts = [];
for (let step = 1; step <= 16; step *= 2) {
  const tris = [];
  const point = (x, y) => y * SIDE + x;
  function cell(x, y) {
    const a = point(x, y),
      b = a + step,
      c = a + step * SIDE,
      d = c + step;
    if (step === 1 || (x && y && x + step !== N && y + step !== N)) {
      tris.push(a, b, c, c, b, d);
      return;
    }
    const mid = point(x + (step >> 1), y + (step >> 1));
    function edge(p, q, incr, exact) {
      if (!exact) {
        tris.push(p, q, mid);
        return;
      }
      for (let i = 0; i < step; i++, p += incr) tris.push(p, p + incr, mid);
    }
    edge(a, b, 1, y === 0);
    edge(b, d, SIDE, x + step === N);
    edge(d, c, -1, y + step === N);
    edge(c, a, -SIDE, x === 0);
  }
  for (let y = 0; y < N; y += step) for (let x = 0; x < N; x += step) cell(x, y);
  layouts.push(Uint16Array.from(tris));
}
// Baked heights agree across survey edges but normal and shadow samples use
// a step specific to each survey. The coarse edge controls their interpolants.
function stitch(relief, attrs) {
  const byScale = [...relief.leaves].sort((a, b) => b.step - a.step);
  for (const p of byScale) {
    const s = p.step,
      r = p.size * 0.5;
    for (let e = 0; e < 4; e++) {
      const nx = e === 0 ? -1 : e === 1 ? 1 : 0,
        nz = e === 2 ? -1 : e === 3 ? 1 : 0;
      const adj = relief.tile(p.x + r + nx * (r + 0.001), p.z + r + nz * (r + 0.001));
      if (adj.step <= s) continue;
      const i0 = e === 1 ? N : 0,
        j0 = e === 3 ? N : 0;
      const step = nx ? SIDE : 1;
      let out = (p.offset + i0 + j0 * SIDE) * 4;
      let x = (p.x + i0 * s - adj.x) / adj.step,
        z = (p.z + j0 * s - adj.z) / adj.step;
      let at = nx ? z : x;
      const origin = adj.offset + (nx ? x : z * SIDE);
      for (let i = 0; i <= N; i++, at += s / adj.step, out += 4 * step) {
        const lo = Math.floor(at),
          t = at - lo;
        const a = 4 * (origin + lo * step),
          b = 4 * (origin + Math.ceil(at) * step);
        for (let c = 0; c < 4; c++) attrs[out + c] = Math.round((1 - t) * attrs[a + c] + t * attrs[b + c]);
      }
    }
  }
}

export function buildTerrain(relief, shade) {
  const { leaves, dem } = relief;
  const xyz = new Float32Array(CELLS * 3);
  // Normals, visibility, ambient occlusion. Normal.z here is positive toward South.
  const attrs = new Int8Array(CELLS * 4);
  const patches = [];
  for (const tile of leaves) {
    let top = -1e9,
      bottom = 1e9;
    const s = tile.step;
    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        let p = tile.offset + j * SIDE + i;
        const x = tile.x + s * i,
          n = tile.z + s * j;
        const y = dem[p];
        xyz[p * 3] = x;
        xyz[p * 3 + 1] = y;
        xyz[p * 3 + 2] = -n;
        top = Math.max(top, y);
        bottom = Math.min(bottom, y);
        const a = i ? dem[p - 1] : relief.ground(x - s, -n);
        const b = i < N ? dem[p + 1] : relief.ground(x + s, -n);
        const c = j ? dem[p - SIDE] : relief.ground(x, s - n);
        const d = j < N ? dem[p + SIDE] : relief.ground(x, -n - s);
        const dx = a - b,
          dz = d - c,
          k = 127 / Math.sqrt(dx * dx + dz * dz + 4 * s * s);
        attrs[p * 4] = Math.round(dx * k);
        attrs[p * 4 + 1] = Math.round(s * 2 * k);
        attrs[p * 4 + 2] = Math.round(dz * k);
        attrs[p * 4 + 3] = Math.round((((shade[p] >> 3) / 31) * 0.75 + 0.25) * (1 - (shade[p] & 7) * 0.062) * 127);
      }
    }
    const r = tile.size * 0.5;
    patches.push({
      offset: tile.offset,
      x: tile.x + r,
      y: (top + bottom) * 0.5,
      z: -tile.z - r,
      rx: r,
      ry: (top - bottom) * 0.5,
      rz: r,
      step: s,
    });
  }
  stitch(relief, attrs);
  return { xyz, attrs, patches };
}

export function visible(p, c, x, y, z, pad = 12) {
  // Exact support radius of the axis aligned box along each frustum plane.
  // A small border lets the same index buffer survive several camera frames.
  const d = x * c.fx + y * c.fy + z * c.fz;
  const a = x * c.rx + y * c.ry + z * c.rz;
  const b = x * c.ux + y * c.uy + z * c.uz;
  const abs = Math.abs,
    w = c.hw,
    h = c.hh,
    rx = p.rx,
    ry = p.ry,
    rz = p.rz;
  return (
    d + abs(c.fx) * rx + abs(c.fy) * ry + abs(c.fz) * rz >= -pad &&
    a + d * w + abs(c.rx + w * c.fx) * rx + abs(c.ry + w * c.fy) * ry + abs(c.rz + w * c.fz) * rz >= -pad &&
    -a + d * w + abs(c.rx - w * c.fx) * rx + abs(c.ry - w * c.fy) * ry + abs(c.rz - w * c.fz) * rz >= -pad &&
    b + d * h + abs(c.ux + h * c.fx) * rx + abs(c.uy + h * c.fy) * ry + abs(c.uz + h * c.fz) * rz >= -pad &&
    -b + d * h + abs(c.ux - h * c.fx) * rx + abs(c.uy - h * c.fy) * ry + abs(c.uz - h * c.fz) * rz >= -pad
  );
}
export function distance(p, x, y, z) {
  const a = Math.max(0, Math.abs(x) - p.rx),
    b = Math.max(0, Math.abs(y) - p.ry),
    d = Math.max(0, Math.abs(z) - p.rz);
  return Math.sqrt(a * a + b * b + d * d);
}
// Preserve the physical mesh, including every triangle on a survey edge.
// Group the exact indices into smaller regions for conservative clipping.
// Steps 1, 2, 4 and 8 divide an eight-cell block exactly. Leave step 16 whole.
export const LEVELS = layouts.map((source, k) => {
  const count = k === 4 ? 1 : 4;
  const bins = Array.from({ length: count * count }, () => []);
  const region = N / count;
  for (let i = 0; i < source.length; i += 3) {
    const a = source[i],
      b = source[i + 1],
      c = source[i + 2];
    const x = Math.min(a % SIDE, b % SIDE, c % SIDE),
      y = Math.floor(Math.min(a, b, c) / SIDE);
    const j = Math.floor(y / region) * count + Math.floor(x / region);
    bins[j].push(a, b, c);
  }
  const layout = new Uint16Array(source.length);
  const offsets = [0];
  for (const indices of bins) {
    layout.set(indices, offsets[offsets.length - 1]);
    offsets.push(offsets[offsets.length - 1] + indices.length);
  }
  return { layout, offsets };
});
// Include shared edges in every box. Rows run toward -Z.
function sections(p, xyz) {
  const bounds = new Float32Array(32);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      let lo = Infinity,
        hi = -Infinity;
      let offset = p.offset + 8 * (i + j * SIDE);
      for (let v = 0; v <= 8; v++, offset += SIDE)
        for (let u = 0; u <= 8; u++) {
          const y = xyz[3 * (offset + u) + 1];
          lo = Math.min(lo, y);
          hi = Math.max(hi, y);
        }
      const k = (i + j * 4) * 2;
      bounds[k] = lo - p.y;
      bounds[k + 1] = hi - p.y;
    }
  return bounds;
}
// Reuse the original angular padding and the full 17 m patch border.
// Each plane stores its normal and the support multipliers for a square
// horizontal footprint and an arbitrary vertical interval.
function frustum(v, c) {
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz } = c;
  const w = c.hw + 0.034 * (1 + c.hw * c.hw) + 0.036 * c.hh + 0.018;
  const h = c.hh + 0.034 * (1 + c.hh * c.hh) + 0.036 * c.hw + 0.018;
  plane(v, 0, fx, fy, fz);
  plane(v, 5, w * fx + rx, w * fy + ry, w * fz + rz);
  plane(v, 10, w * fx - rx, w * fy - ry, w * fz - rz);
  plane(v, 15, h * fx + ux, h * fy + uy, h * fz + uz);
  plane(v, 20, h * fx - ux, h * fy - uy, h * fz - uz);
}
function plane(v, i, x, y, z) {
  v[i] = x;
  v[i + 1] = y;
  v[i + 2] = z;
  v[i + 3] = Math.abs(x) + Math.abs(z);
  v[i + 4] = Math.abs(y);
  // Buffer reuse permits at most sqrt(28) metres of translation.
  v[25 + i / 5] = 5.5 * Math.sqrt(x * x + y * y + z * z) + 0.25;
}
function test(v, x, y, z, r, h, pad) {
  let edge = 0;
  for (let i = 0; i < 25; i += 5) {
    const delta = x * v[i] + y * v[i + 1] + z * v[i + 2] + pad;
    const radius = r * v[i + 3] + h * v[i + 4];
    if (delta < -radius) return -1;
    if (delta < radius) edge |= 1 << (i / 5);
  }
  return edge;
}
// Test just the planes crossing a patch. For each row, choose the
// supporting top or bottom once and reject blocks in groups of four.
function crop(mask, v, p, x, y, z) {
  let result = 65535;
  const r = p.rx * 0.25,
    boxes = p.boxes;
  for (let i = 0; mask; i++, mask >>= 1)
    if (mask & 1) {
      const j = i * 5;
      const a = x * v[j] + y * v[j + 1] + z * v[j + 2] + r * v[j + 3] + v[i + 25];
      const u = r * v[j],
        w = -r * v[j + 2],
        c = v[j + 1];
      let q = a - 3 * (u + w);
      for (let k = 0; k < 16; k += 4, q += 2 * w) {
        const m = k * 2 + (c > 0 ? 1 : 0);
        let bits = 0;
        if (q + boxes[m] * c < 0) bits = 1;
        if (q + 2 * u + boxes[m + 2] * c < 0) bits |= 2;
        if (q + 4 * u + boxes[m + 4] * c < 0) bits |= 4;
        if (q + 6 * u + boxes[m + 6] * c < 0) bits |= 8;
        result &= ~(bits << k);
      }
    }
  return result;
}
// All WebGL calls use the same contiguous index array. Cache only the
// current detail level per tile; the already prepared views below are
// rebased once, even when the camera keeps panning past a tile boundary.
function cache(p) {
  if (p.cache === p.key) return;
  const { layout, offsets } = LEVELS[p.key];
  const data = (p.ids = new Uint32Array(layout.length));
  for (let i = 0; i < layout.length; i++) data[i] = layout[i] + p.offset;
  p.cache = p.key;
  p.parts = offsets.length > 2 ? new Array(16) : null;
  if (p.parts) for (let i = 0; i < 16; i++) p.parts[i] = data.subarray(offsets[i], offsets[i + 1]);
}
// Check all four current corner rays against the five cached planes.
function contained(v, c) {
  for (let i = 0; i < 25; i += 5) {
    const a = v[i],
      b = v[i + 1],
      z = v[i + 2];
    const f = a * c.fx + b * c.fy + z * c.fz;
    const r = a * c.rx + b * c.ry + z * c.rz;
    const u = a * c.ux + b * c.uy + z * c.uz;
    if (f <= c.hw * Math.abs(r) + c.hh * Math.abs(u)) return false;
  }
  return true;
}
const hold = [0, 89, 195, 392, 737];
const nearest = (a, b) => a.d - b.d;
export class TileMesh {
  constructor(patches, xyz = null, { orderOnly = false, occlusion = false } = {}) {
    this.patches = patches;
    this.order = [];
    this.used = 0;
    this.keys = new Int8Array(patches.length).fill(-1);
    // The software rasterizer has permanent, tile-relative index arrays in WASM.
    this.indices = orderOnly ? null : new Uint32Array(3 * 352 * 1024);
    this.planes = new Float64Array(30);
    this.crop = !!xyz;
    if (xyz)
      this.patches = patches.map((p) => ({
        offset: p.offset,
        x: p.x,
        y: p.y,
        z: p.z,
        rx: p.rx,
        ry: p.ry,
        rz: p.rz,
        step: p.step,
        v: p.v,
        boxes: sections(p, xyz),
        cache: -1,
        ids: null,
        parts: null,
        d: 0,
        key: -1,
        mask: 0,
        next: 0,
      }));
    // A software rasterizer may skip subpixel triangles. Only the opaque
    // hardware terrain can serve as a continuous occluder.
    this.ridge = xyz && occlusion && !orderOnly ? ridgeBounds(this.patches, xyz) : null;
  }
  refresh(c) {
    let changed = false;
    const { keys, patches, order, indices, planes } = this;
    if (this.cx !== undefined) {
      const d = (c.x - this.cx) ** 2 + (c.y - this.cy) ** 2 + (c.z - this.cz) ** 2;
      const a = c.fx * this.fx + c.fy * this.fy + c.fz * this.fz;
      const b = c.ux * this.ux + c.uy * this.uy + c.uz * this.uz;
      if (
        d < 28 &&
        a > 0.9997 &&
        b > 0.9997 &&
        c.hw <= this.hw + 0.01 &&
        c.hh <= this.hh + 0.01 &&
        c.hw >= this.hw - 0.06 &&
        c.hh >= this.hh - 0.06 &&
        contained(planes, c)
      )
        return false;
    }
    this.cx = c.x;
    this.cy = c.y;
    this.cz = c.z;
    this.fx = c.fx;
    this.fy = c.fy;
    this.fz = c.fz;
    this.ux = c.ux;
    this.uy = c.uy;
    this.uz = c.uz;
    this.hw = c.hw;
    this.hh = c.hh;
    frustum(planes, c);
    const ridge = c.z <= -240 && c.z >= -1700 ? this.ridge : null;
    let count = 0;
    for (let i = 0; i < patches.length; i++) {
      const p = patches[i],
        x = p.x - c.x,
        y = p.y - c.y,
        z = p.z - c.z;
      const d = distance(p, x, y, z);
      let k = -1;
      const edge = d < 6665 ? test(planes, x, y, z, p.rx, p.ry, 17) : -1;
      if (edge >= 0) {
        const scale = d / p.step;
        k = scale < 82 ? 0 : scale < 177 ? 1 : scale < 356 ? 2 : scale < 670 ? 3 : 4;
        if (d > 1200) k = Math.max(k, d > 3700 ? 3 : d > 2150 ? 2 : 1);
        if (keys[i] >= 0 && k === keys[i] + 1 && scale < hold[k] && d < 1340) k = keys[i];
        p.key = k;
        p.d = d;
        order[count++] = p;
        if (this.crop) {
          let mask = edge && k !== 4 ? crop(edge, planes, p, x, y, z) : 65535;
          if (ridge) mask = ridgeMask(mask, ridge, c, p, x, y, z);
          // Keeping a previously visible block is safe until the next upload.
          // A newly visible block has to be submitted immediately.
          if (mask & ~p.mask) changed = true;
          p.next = mask;
        }
      }
      // Drop unreachable high-detail caches after flying past their LOD range.
      if (k < 0 && p.cache >= 0 && p.cache < 4 && d > p.step * hold[p.cache + 1] + 32) {
        p.ids = null;
        p.parts = null;
        p.cache = -1;
      }
      if (keys[i] !== k) {
        keys[i] = k;
        changed = true;
      }
    }
    order.length = count;
    if (!changed) return false;
    order.sort(nearest);
    if (!indices) {
      if (this.crop) for (const p of order) p.mask = p.next;
      return true;
    }
    let size = 0;
    for (const p of order) {
      if (this.crop) {
        if (!p.next) {
          p.mask = 0;
          continue;
        }
        p.mask = p.next;
        cache(p);
        if (p.mask === 65535) {
          indices.set(p.ids, size);
          size += p.ids.length;
        } else
          for (let bits = p.mask; bits; bits &= bits - 1) {
            const ids = p.parts[31 - Math.clz32(bits & -bits)];
            indices.set(ids, size);
            size += ids.length;
          }
      } else {
        const src = layouts[p.key];
        if (size + src.length > indices.length) throw Error('Terrain index capacity exceeded');
        for (let j = 0; j < src.length; j++) indices[size++] = p.offset + src[j];
      }
    }
    this.used = size;
    return true;
  }
}
