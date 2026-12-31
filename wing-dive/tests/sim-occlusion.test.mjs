import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { Relief, decode, bindRelief } from '../src/sim/dem.js';
import { World } from '../src/sim/world.js';
import { buildTerrain } from '../src/sim/mesh.js';
import { ridgeBounds, behindRidge } from '../src/sim/horizon.js';
import { clusters } from '../src/sim/clusters.js';
import { settlement, TREE, HOUSE } from '../src/sim/settlement.js';

// The original DEM sampler is independent of the conservative WebGL grid.
// Each bundled object must stay behind relief even after a camera translation.
test('hidden houses and tilted trees stay behind a ridge throughout camera reuse', () => {
  let hidden = 0,
    checked = 0;
  for (const id of [0, 3]) {
    const bytes = gunzipSync(readFileSync(new URL('../assets/relief-' + id + '.bin', import.meta.url)));
    const { dem, shade } = decode(bytes, id);
    const world = bindRelief(new World(id), new Relief(dem));
    const { patches, xyz } = buildTerrain(world.relief, shade);
    const grid = ridgeBounds(patches, xyz);
    const { features } = settlement(world, shade);
    for (const type of [TREE, HOUSE]) {
      const rows = clusters(
        features.filter((p) => p.type === type),
        type,
        true,
      );
      for (const [x, drop, z] of [
        [5, 390, -652],
        [7, 458, -836],
        [8, 526, -1022],
      ]) {
        const c = { x, y: world.exit.y - drop, z };
        for (const g of rows) {
          if (!behindRidge(grid, c, g, g.x - x, g.y - c.y, g.z - z)) continue;
          hidden++;
          const h = g.ry + (g.extra || 0),
            r = Math.max(g.rx, g.rz) + (g.extra || 0);
          for (const move of [-3, 3]) {
            const ox = x + move,
              oy = c.y + move,
              oz = z - move;
            for (let k = 0; k < 8; k++) {
              const dx = g.x - ox + (k & 1 ? r : -r);
              const dy = g.y - oy + (k & 2 ? h : -h);
              const dz = g.z - oz + (k & 4 ? r : -r);
              let above = false,
                blocked = false;
              for (let t = 1 / 32; t <= 0.5; t *= 2) {
                const px = ox + dx * t,
                  pz = oz + dz * t;
                if (Math.abs(px) > 512 || pz > -384 || pz < -2048) continue;
                if (oy + dy * t > world.relief.ground(px, pz)) above = true;
                else if (above) blocked = true;
              }
              assert.ok(blocked, 'visible group corner');
              checked++;
            }
          }
        }
      }
    }
  }
  assert.ok(hidden > 100 && checked === 16 * hidden);
});
