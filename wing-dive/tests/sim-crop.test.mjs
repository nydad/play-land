import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { AREA, CELLS, Relief, decode } from '../src/sim/dem.js';
import { reliefFile } from '../src/sim/biomes.js';
import { TileMesh, buildTerrain } from '../src/sim/mesh.js';
import { World } from '../src/sim/world.js';
import { axes } from '../src/flight/spatial.js';

// Encode the ordered triple exactly. Every triangle belongs to a single survey.
const id = (v, i) => (v[i] * AREA + (v[i + 1] % AREA)) * AREA + (v[i + 2] % AREA);

test('WebGL sections preserve visible triangles and survey seams when moving or reusing buffers', () => {
  const data = gunzipSync(readFileSync(new URL('../assets/' + reliefFile(0), import.meta.url)));
  const { dem, shade } = decode(data, 0);
  const { xyz, patches } = buildTerrain(new Relief(dem), shade);
  const full = new TileMesh(patches);
  const clipped = new TileMesh(patches, xyz);
  const visible = new Uint8Array(CELLS);
  const { exit, lz } = new World(0);
  let removed = 0,
    reused = 0;
  for (const [x, y, z, pitch] of [
    [exit.x, exit.y + 1.6, exit.z + 0.1, -1.18],
    [4, exit.y - 44, exit.z - 23, -0.95],
    [-28, exit.y - 382, -648, -0.48],
    [lz.x - 22, lz.y + 12, lz.z + 45, -0.35],
  ]) {
    for (const [hw, hh, yaw, bank] of [
      [0.47, 1, 0, 0],
      [1.6, 0.78, -1.7, 0.31],
      [2.45, 0.69, 2.31, -0.52],
    ]) {
      for (const dx of [0, 2.8]) {
        const c = axes(yaw + dx * 0.006, pitch, bank, { x: x + dx, y: y + dx, z: z - dx, hw, hh });
        full.refresh(c);
        if (!clipped.refresh(c)) reused++;
        assert.deepEqual(clipped.keys, full.keys);
        assert.ok(clipped.used <= full.used);
        removed += full.used - clipped.used;
        const kept = new Set();
        for (let i = 0; i < clipped.used; i += 3) kept.add(id(clipped.indices, i));
        assert.equal(kept.size * 3, clipped.used, 'duplicate triangle');
        for (let i = 0; i < visible.length; i++) {
          const a = xyz[3 * i] - c.x,
            b = xyz[3 * i + 1] - c.y,
            d = xyz[3 * i + 2] - c.z;
          const depth = a * c.fx + b * c.fy + d * c.fz;
          visible[i] =
            depth > 0 &&
            Math.abs(a * c.rx + b * c.ry + d * c.rz) < hw * depth &&
            Math.abs(a * c.ux + b * c.uy + d * c.uz) < hh * depth;
        }
        const v = full.indices;
        for (let i = 0; i < full.used; i += 3) {
          if (!kept.delete(id(v, i)) && (visible[v[i]] || visible[v[i + 1]] || visible[v[i + 2]])) {
            assert.fail('visible triangle missing from the clipped index buffer');
          }
        }
        assert.equal(kept.size, 0, 'unknown or reversed triangle');
      }
    }
  }
  assert.ok(removed > 0);
  assert.ok(reused > 0);
});
