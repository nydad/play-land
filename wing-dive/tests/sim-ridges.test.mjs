import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { SITES, World } from '../src/sim/world.js';
import { reliefFile } from '../src/sim/biomes.js';
import { Relief, bindRelief, decode } from '../src/sim/dem.js';
import { settlement, installContacts } from '../src/sim/settlement.js';
import { Flight } from '../src/sim/flight.js';

// Two short opposing banks. Neutral, left and right runs share the
// approach, then continue hands-off through automatic deployment.
function fly(world, side) {
  const f = new Flight(world);
  f.start();
  f.update(35);
  const faces = [];
  let nearest = Infinity,
    north = 0;
  for (let i = 0; i < 25 * 8 && !f.impact; i++) {
    const bank = i < 6 ? side : i >= 32 && i < 38 ? -side : 0;
    f.update(0.125, bank * 0.375);
    if (-f.z < 1490 || -f.z > 2400) continue;
    // The vertical altimeter alone cannot see a cliff beside the wing.
    if (f.terrainDistance < nearest) {
      nearest = f.terrainDistance;
      north = -f.z;
    }
    if (f.terrainDistance < 24 && Math.abs(f.terrainSide) > 0.65) {
      const face = f.terrainSide > 0 ? 'R' : 'L';
      if (faces.at(-1) !== face) faces.push(face);
    }
  }
  f.update(90);
  const id = world.site.name + ' / ' + side;
  assert.ok(f.landing?.onTarget, id + ' missed landing');
  assert.ok(nearest > 1 && nearest < (side ? 10 : 24), id + ' gap ' + nearest);
  if (!side) assert.ok(nearest > 12 && faces.length >= 2, id + ' lost an open passage');
  return { north, faces: faces.join('') };
}

test('lower ridges reward either bank at distinct rock faces and keep a clear central approach', () => {
  const patterns = new Set();
  for (const { theme } of SITES) {
    const path = new URL('../assets/' + reliefFile(theme), import.meta.url);
    const { dem, shade } = decode(gunzipSync(readFileSync(path)), theme);
    const world = bindRelief(new World(theme), new Relief(dem));
    installContacts(world, settlement(world, shade).features);
    patterns.add(fly(world, 0).faces);
    const left = fly(world, -1),
      right = fly(world, 1);
    assert.ok(Math.abs(left.north - right.north) > 150, world.site.name);
  }
  assert.ok(patterns.size >= 4, 'Expected different sequences of left and right faces');
});
