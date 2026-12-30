import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { SITES, World } from '../src/sim/world.js';
import { Flight } from '../src/sim/flight.js';
import { N, SIDE, Relief, bindRelief, decode } from '../src/sim/dem.js';
import { settlement, installContacts } from '../src/sim/settlement.js';

const light = [];
const worlds = SITES.map(({ theme }) => {
  const path = new URL('../assets/relief-' + theme + '.bin', import.meta.url);
  const { dem, shade } = decode(gunzipSync(readFileSync(path)), theme);
  light.push(shade);
  return bindRelief(new World(theme), new Relief(dem));
});

test('the highest resolution survey matches source elevations and shared tile seams across all sites', () => {
  const tolerance = 1 / 64; // nearest 1/32 metre
  for (const w of worlds) {
    const source = new World(w.theme);
    const { dem, leaves } = w.relief;
    for (const tile of leaves) {
      // Interior samples must be freshly baked from this version of
      // the terrain. Coarser neighbours constrain the boundary samples.
      const { x, z, step, offset } = tile;
      const h = source.ground(x + 11 * step, -z - 17 * step);
      const baked = dem[offset + 11 + 17 * SIDE];
      assert.ok(Math.abs(h - baked) <= tolerance, 'Rebake ' + w.site.name + ' tile ' + tile.id);
      const edge = (u, v) => {
        const query = w.ground(x + u * step, -z - v * step);
        return Math.abs(dem[offset + u + v * SIDE] - query) <= tolerance;
      };
      for (let k = 0; k <= N; k++) {
        assert.ok(edge(k, 0) && edge(k, N) && edge(0, k) && edge(N, k));
      }
    }
  }
});

test('all eight exits support the pilot before the sheer initial drop', () => {
  assert.equal(worlds.length, 8);
  assert.equal(new Set(SITES.map((s) => s.name)).size, worlds.length);
  assert.equal(new World(-1).theme, 0);
  for (const w of worlds) {
    const { exit, lz } = w;
    assert.equal(exit.y, w.site.altitude);
    assert.equal(exit.y - lz.y, w.site.drop);
    assert.ok(w.site.drop > 1100 && -lz.z > 2700);
    for (let x = -1.25; x <= 1.25; x += 0.25) {
      for (let z = 0; z <= 2; z += 0.25) assert.equal(w.ground(x, z), exit.y);
    }
    assert.ok(exit.y - w.height(0, -1) > 8);
    assert.ok(exit.y - w.height(0, -13) > 100);
    assert.ok(exit.y - w.height(0, -32) > 170);
  }
});

test('the landing meadow is dry, level and has a long, low-gradient final approach', () => {
  for (const w of worlds) {
    const { x, y, z, r } = w.lz;
    assert.ok(y > w.water);
    for (let dx = -r; dx <= r; dx += 5) {
      for (let dz = -r; dz <= r; dz += 5) {
        if (dx * dx + dz * dz > r * r) continue;
        assert.equal(w.ground(x + dx, z + dz), y);
        assert.equal(w.wet(x + dx, z + dz), false);
      }
    }
    for (let dx = -150; dx <= 150; dx += 25) {
      for (let dz = 0; dz <= 675; dz += 25) {
        assert.ok(Math.abs(w.height(x + dx, z + dz) - y) < 15);
        assert.equal(w.wet(x + dx, z + dz), false);
      }
    }
  }
});

test('an open horizon beyond the escarpment, steep lateral faces and water over a solid lakebed', () => {
  for (const w of worlds) {
    let cliffs = 0,
      wet = 0;
    for (let n = 0; n <= 4500; n += 80)
      for (let x = -1500; x < 1500; x += 56) {
        const h = w.height(x, -n);
        if (w.wet(x, -n)) {
          assert.equal(h, w.water);
          assert.ok(w.ground(x, -n) < w.water);
          wet++;
        }
        if (Math.abs(w.height(x + 10, -n) - h) > 50) cliffs++;
      }
    assert.ok(cliffs >= 30);
    assert.ok(wet > 35);
    if (w.theme === 2 || w.theme === 5) assert.ok(wet >= 600);
    // The skyline in the forward ±15° cone sits below launch altitude.
    for (let n = 3200; n <= 12288; n += 64)
      for (let x = -n * 0.27; x < n * 0.27; x += 73) {
        assert.ok(w.height(x, -n) < w.exit.y - 350, w.site.name);
      }
  }
});

test('wind is continuous, deterministic and sheltered at ground level', () => {
  const out = {};
  for (const w of worlds) {
    const { x, y, z } = w.lz;
    for (let t = 0; t <= 90; t += 3) {
      assert.equal(w.wind(x, y, z, t, out), out);
      assert.ok(Math.hypot(out.x, out.y, out.z) < 0.25);
      w.wind(x, y + 410, z, t, out);
      assert.deepEqual(out, w.wind(x, y + 410, z, t));
      const next = w.wind(x + 0.1, y + 410, z + 0.1, t + 0.01);
      assert.ok(Math.hypot(next.x - out.x, next.y - out.y, next.z - out.z) < 0.01);
      assert.ok(Math.hypot(out.x, out.y, out.z) < 1.5);
      assert.ok(Math.abs(out.y) < 0.15);
    }
  }
});

// Two manually flyable alternatives on each massif. Each record holds
// seconds to first bank, interval between opposite two-second banks,
// bank control and final two-second correction at 43 s. All are stick
// inputs without any position or altitude tracking.
const excursions = [
  [
    [18, 8, -0.4, 0.26],
    [18, 11, 0.46, -0.19],
  ],
  [
    [14, 7, -0.36, 0.32],
    [20, 7, 0.4, -0.08],
  ],
  [
    [12, 5, -0.34, 0.05],
    [15, 11, 0.36, -0.23],
  ],
  [
    [10, 3, -0.48, 0.15],
    [14, 10, 0.37, -0.26],
  ],
  [
    [22, 6, -0.48, 0.23],
    [10, 3, 0.48, -0.11],
  ],
  [
    [9, 5, -0.5, 0.37],
    [12, 11, 0.4, -0.18],
  ],
  [
    [20, 7, -0.4, 0.04],
    [14, 4, 0.46, -0.31],
  ],
  [
    [14, 7, -0.4, 0.25],
    [23, 7, 0.4, -0.03],
  ],
];

test('two free-flight lines per site skim distinct rock faces and land clear of buildings and trees', () => {
  for (const world of worlds) {
    installContacts(world, settlement(world, light[world.theme]).features);
    for (const [start, hold, x, correction] of excursions[world.theme]) {
      const f = new Flight(world);
      f.start();
      let gap = Infinity,
        east = 0;
      for (let quarter = 0; quarter < 540 && !f.landing && !f.impact; quarter++) {
        const t = quarter * 0.25 - start;
        const control = t < 0 ? 0 : t < 2 ? x : t < 2 + hold ? 0 : t < 4 + hold ? -x : 0;
        f.update(0.25, quarter >= 172 && quarter < 180 ? correction : control);
        if (f.time > 8 && f.time < 41 && f.clearance < gap) {
          gap = f.clearance;
          east = f.x;
        }
      }
      const id = world.site.name + ' / ' + x;
      assert.equal(f.impact, null, id);
      assert.ok(f.landing?.onTarget, id + ' landing error ' + f.landing?.error);
      assert.ok(gap > 1 && gap < 28, id + ' clearance ' + gap);
      assert.ok(east * Math.sign(x) > 38, id + ' side ' + east);
    }
  }
});
