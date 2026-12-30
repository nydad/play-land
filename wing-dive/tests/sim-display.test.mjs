import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Triangle, Vector3 } from 'three';
import { World } from '../src/sim/world.js';
import { STEP } from '../src/sim/aero.js';
import { Flight } from '../src/sim/flight.js';
import { Relief, decode, bindRelief } from '../src/sim/dem.js';
import { reliefFile } from '../src/sim/biomes.js';
import { triangle } from '../src/sim/proximity.js';
import { rng } from '../src/math.js';
import { buildTerrain } from '../src/sim/mesh.js';
import { waterSurface, bufferSize } from '../src/sim/renderer.js';
import { Trace } from '../src/sim/session.js';

function world(id = 0) {
  const { dem, shade } = decode(gunzipSync(readFileSync(new URL('../assets/' + reliefFile(id), import.meta.url))), id);
  return { w: bindRelief(new World(id), new Relief(dem)), shade };
}

test('high-density camera buffers are identical in both orientations and fixed across refresh rates', () => {
  for (const [width, height, dpr, expected] of [
    [390, 844, 3, [1170, 2532]],
    [412, 915, 2.625, [1082, 2402]],
    [360, 800, 2, [720, 1600]],
    [810, 1180, 1.5, [1215, 1770]],
    [1280, 720, 1, [1280, 720]],
  ]) {
    assert.deepEqual(bufferSize(width, height, dpr), expected);
    assert.deepEqual(bufferSize(height, width, dpr), expected.slice().reverse());
  }
  const [x, y] = bufferSize(1440, 3200, 3);
  assert.ok(x * y <= 3136440);
});

test('water surfaces cover every and only potentially wet survey patch on every site', () => {
  for (let id = 0; id < 8; id++) {
    const { w, shade } = world(id);
    const { patches } = buildTerrain(w.relief, shade);
    const surface = waterSurface(patches, w.water);
    assert.ok(surface);
    const xyz = surface.attributes.position;
    let n = 0;
    for (const p of patches) {
      if (p.y - p.ry >= w.water) continue;
      assert.equal(xyz.getX(n), p.x - p.rx);
      assert.equal(xyz.getX(n + 3), p.x + p.rx);
      assert.equal(xyz.getZ(n), p.z + p.rz);
      assert.equal(xyz.getZ(n + 3), p.z - p.rz);
      for (let v = 0; v < 4; v++) assert.equal(xyz.getY(n + v), w.water);
      n += 4;
    }
    assert.equal(n, xyz.count);
    assert.ok(n < patches.length * 4);
    surface.dispose();
  }
});

test('interpolated cameras stay on the simulated path while frames straddle physical ticks', () => {
  const { w } = world();
  const f = new Flight(w);
  const ref = new Flight(w);
  f.start();
  ref.start();
  f.update(11);
  ref.update(11);
  const at = f.time;
  let elapsed = 0;
  for (let i = 0; i < 150; i++) {
    const dt = [0.016, 0.0169, 0.0166, 1 / 90, 1 / 120, 1 / 144, 0.001][i % 7];
    elapsed += dt;
    f.update(dt);
    const pose = f.display();
    assert.ok(f.time - pose.time >= -1e-8 && f.time - pose.time <= STEP + 1e-8);
    assert.ok(Math.abs(at + elapsed - STEP - pose.time) < 1e-8);
    assert.ok(Math.abs(pose.clearance - (pose.y - w.height(pose.x, pose.z))) < 1e-8);
    assert.equal(pose.world, f.world);
  }
  ref.update(elapsed);
  for (const k of ['x', 'y', 'z', 'time', 'clearance', 'bank', 'yaw', 'minClearance', 'nearDistance'])
    assert.equal(f[k], ref[k]);
  assert.ok(f.deploy());
  assert.equal(f.display(), f);
  f.update(400);
  assert.ok(f.impact || f.landing);
  assert.equal(f.display(), f);
});

test('closest point matches an independent triangle solver including corners, edges and steep walls', () => {
  const random = rng(1687),
    q = {};
  const t = new Triangle(),
    pos = new Vector3(),
    out = new Vector3();
  for (let i = 0; i < 3200; i++) {
    const s = (i % 2 ? 1 : -1) * 0.25 * 2 ** (i % 9),
      a = (random() - 0.5) * 80,
      b = (random() - 0.5) * 60;
    const x = s * (random() * 2 - 0.5),
      y = (random() - 0.5) * 64,
      z = s * (random() * 2 - 0.5);
    q.best = Infinity;
    triangle(q, x, y, z, s, a, b);
    t.a.set(0, 0, 0);
    t.b.set(s, a, 0);
    t.c.set(0, b, s);
    t.closestPointToPoint(pos.set(x, y, z), out);
    assert.ok(Math.abs(q.best - out.distanceToSquared(pos)) < 1e-6);
    assert.ok(Math.abs(q.east + x - out.x) < 1e-7);
    assert.ok(Math.abs(q.north + z - out.z) < 1e-7);
  }
});

test('a side pass over the cliff is distinct from altitude AGL and reproducible in replay', () => {
  const { w } = world();
  const f = new Flight(w);
  const trace = new Trace();
  f.start();
  f.update(6);
  assert.ok(f.terrainSide < -0.7);
  assert.ok(f.clearance > 95 && f.terrainDistance < 7);
  f.update(4);
  assert.ok(f.terrainSide > 0.7);
  assert.ok(f.clearance > 35 && f.terrainDistance < 3);
  trace.push(f, true);
  const replay = trace.sample(f.time, {});
  assert.ok(Math.abs(replay.terrainDistance - f.terrainDistance) < 1e-5);
  assert.ok(Math.abs(replay.terrainSide - f.terrainSide) < 1e-5);
  f.update(46);
  const dist = f.nearDistance;
  assert.ok(dist > 250 && dist < 325);
  assert.ok(f.closestTime > 9.95 && f.closestTime < 10.15);
  assert.ok(f.closestDistance > 1.75 && f.closestDistance < 2.35);
  f.update(70);
  assert.ok(f.landing);
  assert.equal(f.nearDistance, dist);
});
