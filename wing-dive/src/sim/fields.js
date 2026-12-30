import { rng, clamp } from '../math.js';
import { TREE, HOUSE, CRAG } from './settlement.js';
// Elevation-independent local light and ground detail. 2 m per texel.
// RGBA channels: shadow strength, road coverage, cultivation, forest cover.
export const W = 2048,
  H = 3072,
  LEFT = -2048,
  SOUTH = 256;
export function orthophoto(world, objects, paths, info) {
  const map = new Uint8Array(W * H * 4);
  const seeded = rng(1997 + world.theme);
  const ref = world.lz;
  const agric = ![1, 4, 7].includes(world.theme);
  if (agric) {
    const origin = Math.round((SOUTH - ref.z) / 2);
    const tilt = (seeded() - 0.5) * 1.12;
    for (let i = 0; i < 21; i++) {
      let y = origin - 265 + i * 53;
      let lo = 360;
      while (lo < 1720) {
        const w = 22 + ((80 * seeded()) | 0);
        const strength = 55 + ((200 * seeded()) | 0);
        if (seeded() > 0.23) {
          for (let v = y; v < y + 51; v++) {
            const start = lo + Math.round(tilt * (v - origin));
            for (let u = start; u < start + w - 2; u++) {
              if (u > 0 && u < W && v > 0 && v < H) map[(v * W + u) * 4 + 2] = strength - ((u & 3) === 1 ? 19 : 0);
            }
          }
        }
        lo += w;
      }
    }
  }
  function disc(x, z, r, offset, intensity) {
    const a = (x - LEFT) * 0.5,
      b = (SOUTH - z) * 0.5;
    const lo = Math.max(0, Math.ceil(a - r)),
      hi = Math.min(W - 1, (a + r) | 0);
    const first = Math.max(0, Math.ceil(b - r)),
      last = Math.min(H - 1, (b + r) | 0);
    const inv = 1 / (r * r);
    for (let v = first; v <= last; v++) {
      const dv = (v - b) * (v - b);
      for (let u = lo; u <= hi; u++) {
        const p = (v * W + u) * 4 + offset;
        const f = 1 - ((u - a) * (u - a) + dv) * inv;
        if (f > 0) map[p] = Math.max(map[p], Math.min(1, 2.5 * f) * intensity);
      }
    }
  }
  function road(x, z, a, b, r) {
    const k = Math.ceil(Math.hypot(a - x, b - z) / 1.42);
    for (let i = 0; i < k; i++) {
      const t = i / k;
      disc(x + t * (a - x), z + t * (b - z), r * 0.34, 1, 236);
    }
  }
  for (const p of paths) road(...p);
  // A pair of winding service roads link the villages in the lower basin.
  for (let side = -1; side <= 1; side += 2) {
    let lastX, lastZ;
    for (let z = ref.z + 990; z > ref.z - 2560; z -= 10) {
      const x =
        ref.x +
        side * (283 + 97 * Math.cos(0.0048 * z + side) + 43 * Math.sin(z * 0.007) + 18 * Math.sin(z * 0.012 + side));
      const y = world.ground(x, z);
      if (y < world.water + 2 || y > ref.y + 115) {
        lastX = null;
        continue;
      }
      if (lastX != null) road(lastX, lastZ, x, z, side === 1 ? 7.1 : 5.6);
      lastX = x;
      lastZ = z;
    }
  }
  const [sx, sy, sz] = info.sun;
  for (const s of objects) {
    const tree = s.type === TREE,
      house = s.type === HOUSE;
    const q = s.h / sy;
    const radius = Math.max(1, tree ? s.w * 0.58 : house ? Math.max(s.w, s.d) * 0.65 : s.w * 0.51);
    const steps = tree ? 5 : house ? Math.max(4, Math.ceil((q / radius) * 0.7)) : 3;
    // Incident direction is identical to the sun on the fabric.
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      const r = radius * (tree && s.tile < 4 ? 1.17 - 0.63 * t : 1);
      disc(s.x - sx * t * q, s.z - sz * t * q, r, 0, house ? 219 : 183);
    }
    if (tree) disc(s.x, s.z, 1.3 + radius * 2.19, 3, 137);
    if (house) disc(s.x, s.z, radius + 0.6, 1, 156);
  }
  return map;
}
