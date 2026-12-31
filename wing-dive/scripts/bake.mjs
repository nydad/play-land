// Deterministic terrain compiler. Relight a site offline, not on every phone.
// node scripts/bake.mjs [site numbers]; all coordinates in metres.
import { record, withGuide } from './guide.mjs';
import { gzipSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { World, SITES } from '../src/sim/world.js';
import { BIOMES, reliefFile } from '../src/sim/biomes.js';
import { Relief, SIDE, N, AREA, CELLS, decode } from '../src/sim/dem.js';
import { clamp, smooth } from '../src/math.js';

const encode = (v) => Math.round(v * 32) / 32;
const at = (tile, i, j) => tile.offset + i + j * SIDE;

function bake(id) {
  const world = new World(id);
  const sun = BIOMES[id].sun;
  const dem = new Float32Array(CELLS),
    grid = new Relief(dem);
  const start = performance.now();
  // Fill coarse patches first. A finer edge is constrained to the parent's
  // straight edge. The same heights are used in the flight collision mesh.
  for (const t of [...grid.leaves].sort((a, b) => b.size - a.size)) {
    for (let j = 0; j < SIDE; j++) {
      const n = t.z + j * t.step;
      for (let i = 0; i < SIDE; i++) {
        const x = t.x + i * t.step;
        let y = world.ground(x, -n);
        if (!i || !j || i === N || j === N) {
          const nx = i === 0 ? -0.001 : i === N ? 0.001 : 0,
            nz = j === 0 ? -0.001 : j === N ? 0.001 : 0;
          const adj = grid.tile(x + nx, n + nz);
          if (adj.size > t.size) {
            const a = (x - adj.x) / adj.step,
              b = (n - adj.z) / adj.step;
            if (a >= 0 && a <= N && b >= 0 && b <= N) {
              const lo = at(adj, Math.floor(a), Math.floor(b)),
                hi = at(adj, Math.ceil(a), Math.ceil(b));
              const f = a + b - Math.floor(a) - Math.floor(b);
              y = dem[lo] + (dem[hi] - dem[lo]) * f;
            }
          }
        }
        dem[at(t, i, j)] = encode(y);
      }
    }
  }
  const stamp = performance.now();
  const raw = new Uint8Array(CELLS * 3 + 8 + grid.leaves.length * 4);
  raw.set([0x57, 2, id]);
  const anchors = new DataView(raw.buffer, 8 + 3 * CELLS);
  for (const t of grid.leaves) anchors.setFloat32(t.id * 4, dem[t.offset], true);
  for (let i = 0; i < CELLS; i++) {
    let p = i % AREA,
      pre = dem[i];
    if (p !== 0) {
      if (p < SIDE) pre = dem[i - 1];
      else if (p % SIDE === 0) pre = dem[i - SIDE];
      else pre = dem[i - 1] + dem[i - SIDE] - dem[i - 1 - SIDE];
    }
    const delta = Math.round((dem[i] - pre) * 32);
    raw[8 + i] = delta & 255;
    raw[8 + CELLS + i] = (delta >> 8) & 255;
  }
  raw[4] = world.lz.y & 255;
  raw[5] = world.lz.y >> 8;
  // Sun visibility and sky exposure. Samples follow the terrain horizon all
  // the way out of the active basin. Pack 5 bits light + 3 bits occlusion.
  const k = 1 / Math.hypot(sun[0], sun[2]),
    dx = sun[0] * k,
    dn = -sun[2] * k,
    dy = sun[1] * k;
  for (const t of grid.leaves) {
    for (let j = 0; j < SIDE; j++) {
      const n = t.z + j * t.step;
      for (let i = 0; i < SIDE; i++) {
        const x = t.x + i * t.step;
        const index = at(t, i, j),
          y = dem[index];
        let light = 1;
        for (let d = t.step * 0.95; d < 2800;) {
          const obstacle = grid.ground(x + dx * d, -n - dn * d);
          const r = 0.09 + d * 0.009 + Math.min(2.5, t.step * 0.28);
          light = Math.min(light, 0.5 + (0.5 * (y + d * dy - obstacle)) / r);
          if (light <= 0) break;
          d += Math.max(t.step, Math.min(37, d * 0.16));
        }
        let ao = 0;
        for (let dist = Math.max(2, t.step * 1.2); dist <= 180; dist *= 4.15) {
          const h1 = grid.ground(x + dist, -n),
            h2 = grid.ground(x - dist, -n);
          const h3 = grid.ground(x, -n + dist),
            h4 = grid.ground(x, -n - dist);
          ao += 0.48 * clamp(((h1 + h2 + h3 + h4 - 4 * y) / dist) * 0.4);
        }
        raw[8 + CELLS * 2 + index] = (Math.round(smooth(light) * 31) << 3) + Math.round(clamp(ao) * 7);
      }
    }
  }
  const check = decode(raw, id);
  for (let i = 0; i < CELLS; i++)
    if (dem[i] !== check.dem[i]) throw Error('Bad predictor at ' + i + ' ' + dem[i] + ' vs ' + check.dem[i]);
  const { data } = record(id, check);
  const gzip = gzipSync(withGuide(raw, data), { level: 9 });
  writeFileSync('assets/' + reliefFile(id), gzip);
  console.log(
    'Site',
    id,
    world.site.name,
    (gzip.length / 1024).toFixed(1) + ' KiB',
    Math.round(stamp - start) + 'ms height',
    Math.round(performance.now() - stamp) + 'ms light',
  );
}
for (const id of process.argv.length > 2 ? process.argv.slice(2).map(Number) : SITES.map((s) => s.theme)) bake(id);
