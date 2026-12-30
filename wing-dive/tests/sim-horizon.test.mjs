import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { Relief, decode } from '../src/sim/dem.js';
import { reliefFile } from '../src/sim/biomes.js';
import { TileMesh, buildTerrain } from '../src/sim/mesh.js';
import { World } from '../src/sim/world.js';
import { axes } from '../src/flight/spatial.js';

test('discarded terrain blocks stay behind the continuous ridge after a cached camera move', () => {
  const data = gunzipSync(readFileSync(new URL('../assets/' + reliefFile(0), import.meta.url)));
  const { dem, shade } = decode(data, 0);
  const grid = new Relief(dem);
  const { xyz, patches } = buildTerrain(grid, shade);
  const full = new TileMesh(patches, xyz);
  const cut = new TileMesh(patches, xyz, { occlusion: true });
  const cpu = new TileMesh(patches, xyz, { orderOnly: true, occlusion: true });
  const start = new World(0).exit;
  let checks = 0;
  for (const [east, drop, north] of [
    [5, 390, 652],
    [7, 458, 836],
    [8, 526, 1022],
  ]) {
    for (const off of [0, 2.98]) {
      const c = axes(0.15 + 0.005 * off, -0.43, 0.3, {
        x: east + off,
        y: start.y - drop - off,
        z: -north + off,
        hw: 1.7,
        hh: 0.8,
      });
      full.refresh(c);
      cpu.refresh(c);
      const rebuilt = cut.refresh(c);
      if (off) assert.equal(rebuilt, false);
      assert.deepEqual(cut.keys, full.keys);
      assert.ok(cut.used < full.used);
      for (let i = 0; i < patches.length; i++) {
        const p = full.patches[i];
        if (full.keys[i] < 0) continue;
        assert.equal(cpu.patches[i].mask, p.mask);
        let dropped = p.mask & ~cut.patches[i].mask;
        while (dropped) {
          const j = 31 - Math.clz32(dropped & -dropped);
          dropped &= dropped - 1;
          const r = p.rx / 4;
          const x = p.x + ((j & 3) * 2 - 3) * r;
          const z = p.z - ((j >> 2) * 2 - 3) * r;
          // Independently intersect the eight extreme rays with the source DEM.
          for (let k = 0; k < 8; k++) {
            const dx = x + (k & 1 ? r : -r) - c.x;
            const dz = z + (k & 2 ? r : -r) - c.z;
            const dy = p.y + p.boxes[j * 2 + (k >> 2)] - c.y;
            let above = false,
              blocked = false;
            for (let t = 1 / 32; t <= 0.5; t *= 2) {
              const a = c.x + dx * t,
                b = c.z + dz * t;
              if (Math.abs(a) > 512 || b > -384 || b < -2048) continue;
              if (c.y + dy * t > grid.ground(a, b)) above = true;
              else if (above) {
                blocked = true;
                break;
              }
            }
            if (!blocked) assert.fail('missing DEM intercept for a removed block corner');
            checks++;
          }
        }
      }
    }
  }
  assert.ok(checks > 1000);
});
