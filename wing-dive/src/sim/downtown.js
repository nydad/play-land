// Street grid below City Crest. Broad avenues run through several groups
// of setback towers and into the central park. Each occupied floor plate,
// roof and mechanical penthouse is an opaque, collidable part of the city.
import { rng } from '../math.js';

const landmarks = [
  // Easting, northing, half-width, depth, roof elevation ASL, façade, taper
  [-55, 1978, 24, 26, 1291, 11, 1],
  [24, 2056, 18, 27, 1345, 9, 2],
  [-56, 2146, 20, 24, 1329, 8, 2],
  [-41, 2234, 22, 23, 1181, 10, 1],
  [14, 2250, 10, 23, 1336, 11, 2],
  [-55, 2330, 16, 26, 1232, 9, 1],
  [42, 2440, 17, 24, 1192, 10, 1],
  [-57, 2472, 15, 23, 1213, 9, 2],
  [36, 2538, 23, 24, 1138, 11, 1],
  [-13, 2638, 31, 25, 1012, 8, 1],
];
export function downtown(world, features, paths, add, house) {
  const r = rng(92912),
    blocks = [],
    existing = features.length;
  function tower(x, n, w, d, roof, tile, taper = 0) {
    const z = -n;
    let y = world.ground(x, z);
    for (let i = -1; i < 2; i += 2) for (let j = -1; j < 2; j += 2) y = Math.min(y, world.ground(x + i * w, z + j * d));
    y -= 3;
    const h = roof - y;
    if (h < 10 || y < world.water - 2) return;
    blocks.push({ x, n, w, d });
    add(house, x, y, z, w, h, d, tile);
    if (taper) {
      const mid = 2.8 + 5 * r();
      add(house, x, roof - 0.15, z, w * 0.48, mid, d * 0.56, 1);
      if (taper > 1) {
        // Perimeter podium and penthouse, including the facing service axis.
        add(house, x, roof + mid - 0.16, z, w * 0.32, 2.8, d * 0.33, tile);
        add(house, x + (x > 0 ? w : -w), y, z, w * 0.23, h * 0.68, d * 0.86, tile === 11 ? 8 : 11);
      }
    }
    paths.push([x - w - 5, z - d - 6, x + w + 5, z - d - 6, 9], [x - w - 5, z + d + 6, x - w - 5, z - d - 6, 9]);
  }
  for (const m of landmarks) tower(...m);
  for (let i = -5; i <= 5; i++) {
    const x = 61 * i - 14;
    for (let j = 0; j < 12; j++) {
      const n = 1982 + j * 68;
      if (Math.abs(i) <= 1 || r() < 0.19) continue;
      const h = world.ground(x, -n) + 30 + r() ** 1.5 * (281 - 12 * j);
      tower(x, n, 17 + r() * 7, 18 + r() * 7, h, 8 + Math.floor(r() * 4), r() < 0.47 ? 1 : 0);
    }
  }
  for (let j = 0; j < 12; j++) {
    const n = 1951 + j * 68;
    paths.push([-366, -n, 352, -n, 11.6]);
  }
  for (let i = -5; i < 5; i++) {
    const x = 61 * i + 16.5;
    paths.push([x, -1951, x, -2699, 10]);
  }
  // Keep avenue sightlines and entrances clear. Fold in the new skyline
  // after all random draws for the mountains and city perimeter.
  let end = 0;
  for (let i = 0; i < features.length; i++) {
    const s = features[i];
    if (i < existing && s.y < world.lz.y + 80 && s.z < -1925 && s.z > -2770 && Math.abs(s.x) < 365) {
      if (blocks.some((k) => Math.abs(k.x - s.x) < k.w + s.w + 2 && Math.abs(k.n + s.z) < k.d + s.d + 2)) continue;
    }
    features[end++] = s;
  }
  features.length = end;
}
