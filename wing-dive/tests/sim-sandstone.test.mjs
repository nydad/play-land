import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { BIOMES, reliefFile } from '../src/sim/biomes.js';
import { buildBridges } from '../src/sim/bridge-art.js';
import { bindRelief, decode, Relief } from '../src/sim/dem.js';
import { H, W } from '../src/sim/fields.js';
import { Flight } from '../src/sim/flight.js';
import { hasTunnel, insideTunnel } from '../src/sim/sandstone.js';
import { installContacts, settlement } from '../src/sim/settlement.js';
import { World } from '../src/sim/world.js';

const raw = gunzipSync(readFileSync(new URL('../assets/' + reliefFile(1), import.meta.url)));
const { dem, shade } = decode(raw, 1);
const world = bindRelief(new World(1), new Relief(dem));
world.slot = true;
installContacts(world, settlement(world, shade).features);

test('the tunnel belongs only to the optional Copper Mesa flight', () => {
  for (const { id: theme } of BIOMES) {
    assert.equal(hasTunnel({ theme }), false);
    assert.equal(hasTunnel({ theme, slot: true }), theme === 1);
  }
  const regular = bindRelief(new World(1), world.relief);
  installContacts(regular, world.contacts.sites);
  const f = new Flight(regular);
  f.start();
  f.update(40);
  assert.ok(!f.impact && -f.z > 1515);
});

test('both renderers receive the closed, consistently wound contact surface at Float32 precision', () => {
  const models = buildBridges({ world, info: BIOMES[1], photo: new Uint8Array(W * H * 4) });
  assert.equal(models.length, world.spans.length + 1);
  const { vertices, indices } = models.at(-1);
  const { faces } = world.sandstone;
  assert.equal(indices.length, faces.length * 3);
  assert.ok(vertices.every(Number.isFinite));
  const points = new Map();
  const edges = new Set();
  let next = 0;
  for (const { a, b, c } of faces) {
    for (const p of [a, b, c]) {
      const index = 9 * indices[next++];
      for (let i = 0; i < 3; i++) assert.equal(vertices[index + i], p[i]);
      if (!points.has(p)) points.set(p, points.size);
    }
    for (const [p, q] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const from = points.get(p),
        to = points.get(q);
      if (!edges.delete(to + ':' + from)) {
        const edge = from + ':' + to;
        assert.ok(!edges.has(edge));
        edges.add(edge);
      }
    }
  }
  assert.equal(edges.size, 0);
});

test('scoring planes and camera sweeps agree with the walls, including across tessellation diagonals', () => {
  for (const [n, y] of [
    [1313.5, 1582],
    [1340, 1556],
    [1377, 1530],
    [1440, 1513],
    [1442.62, 1513],
  ]) {
    assert.ok(insideTunnel(-14, y - 12, n) && insideTunnel(-14, y + 12, n));
    const q = { x: -14, y, n, best: Infinity };
    world.sandstone.nearest(q);
    assert.ok(q.best > 9 ** 2 && q.best < 17 ** 2);
    const embedded = {};
    assert.equal(world.sweep(-14, y, -n, -14, y, -n, 0.22, {}), false);
    assert.ok(world.sweep(12, y, -n, 12, y, -n, 0.22, embedded));
    assert.equal(embedded.t, 0);
    for (const [dx, dy] of [
      [32, 0],
      [-32, 0],
      [0, 32],
      [0, -32],
    ]) {
      const ray = {},
        camera = {};
      const args = [-14, y, -n, -14 + dx, y + dy, -n];
      assert.ok(world.sweep(...args, 0, ray));
      assert.ok(world.sweep(...args, 0.22, camera));
      assert.equal(camera.kind, 'rock');
      assert.ok(camera.t < ray.t && camera.t > 0);
      assert.ok(Math.abs(Math.hypot(camera.nx, camera.ny, camera.nz) - 1) < 1e-8);
      assert.ok(camera.nx * dx + camera.ny * dy < 0);
      const open = (t) => insideTunnel(-14 + dx * t, y + dy * t, n);
      assert.ok(open(ray.t - 1e-5) && !open(ray.t + 1e-5));
    }
  }
  assert.ok(!insideTunnel(-14, 1586, 1309) && !insideTunnel(-14, 1512, 1471));
});

test('a dive and pull clear the lip, missed entry and wing contact hit actual sandstone', () => {
  const dive = (bank) => {
    const f = new Flight(world);
    f.start();
    f.update(31.35);
    f.update(0.85, bank, -1);
    f.update(35.27 - f.time, 0, -1);
    f.update(37.37 - f.time, 0, 1);
    f.update(39.5 - f.time);
    return f;
  };
  const clean = dive(0);
  assert.ok(!clean.impact && -clean.z > 1515);
  const clip = dive(1);
  assert.equal(clip.impact.kind, 'rock');
  assert.equal(clip.impact.part, 'right');
  assert.ok(-clip.z > 1340 && -clip.z < 1440);
  const missed = new Flight(world);
  missed.start();
  missed.update(40);
  assert.equal(missed.impact.kind, 'rock');
  assert.ok(-missed.z < 1340);
});
