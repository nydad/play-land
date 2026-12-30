import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { World, SITES } from '../src/sim/world.js';
import { Relief, bindRelief, decode, N, SIDE, AREA, CELLS } from '../src/sim/dem.js';
import { Flight } from '../src/sim/flight.js';
import { FlightCamera } from '../src/sim/camera.js';
import { eyeAt, solve } from '../src/sim/aviator-pose.js';
import { reliefFile } from '../src/sim/biomes.js';
import { TileMesh, buildTerrain, layouts, distance, visible } from '../src/sim/mesh.js';
import { installContacts, TREE, HOUSE, CRAG } from '../src/sim/settlement.js';

function scene(theme) {
  const path = new URL('../assets/' + reliefFile(theme), import.meta.url);
  const { dem, shade } = decode(gunzipSync(readFileSync(path)), theme);
  const world = bindRelief(new World(theme), new Relief(dem));
  const { patches, xyz } = buildTerrain(world.relief, shade);
  return { world, shade, xyz, mesh: new TileMesh(patches), camera: new FlightCamera() };
}

test('each level of terrain detail covers its tile once and shares every boundary vertex', () => {
  for (const indices of layouts) {
    assert.equal(indices.length % 3, 0);
    let area = 0;
    const edges = new Map();
    const edge = (a, b) => {
      const tag = Math.min(a, b) * AREA + Math.max(a, b);
      edges.set(tag, (edges.get(tag) || 0) + 1);
    };
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i],
        b = indices[i + 1],
        c = indices[i + 2];
      assert.ok(Math.max(a, b, c) < AREA);
      const x = a % SIDE,
        y = Math.floor(a / SIDE);
      const twice = ((b % SIDE) - x) * (Math.floor(c / SIDE) - y) - ((c % SIDE) - x) * (Math.floor(b / SIDE) - y);
      assert.ok(twice > 0, 'inverted or collapsed face');
      area += twice;
      edge(a, b);
      edge(b, c);
      edge(c, a);
    }
    assert.equal(area, 2 * N * N);
    let outline = 0;
    for (const [tag, uses] of edges) {
      const a = Math.floor(tag / AREA),
        b = tag % AREA;
      const across = b - a === 1 && (a < N || a >= N * SIDE);
      const along = b - a === SIDE && (a % SIDE === 0 || a % SIDE === N);
      if (across || along) outline++;
      assert.equal(uses, across || along ? 1 : 2);
    }
    assert.equal(outline, 4 * N);
  }
});

// Inspect omitted boxes against the current, unpadded frustum. Fully visible
// vertices must never disappear at the edges when reusing an index buffer.
function checkEdges({ mesh, xyz }, c) {
  for (let i = 0; i < mesh.patches.length; i++) {
    if (mesh.keys[i] !== -1) continue;
    const p = mesh.patches[i],
      dx = p.x - c.x,
      dy = p.y - c.y,
      dz = p.z - c.z;
    if (distance(p, dx, dy, dz) >= 6650 || !visible(p, c, dx, dy, dz, 0)) continue;
    for (let j = 3 * p.offset; j < 3 * (p.offset + AREA); j += 3) {
      const x = xyz[j] - c.x,
        y = xyz[j + 1] - c.y,
        z = xyz[j + 2] - c.z;
      const depth = c.fx * x + c.fy * y + c.fz * z;
      if (depth <= 0.16) continue;
      const right = x * c.rx + y * c.ry + z * c.rz;
      const up = x * c.ux + y * c.uy + z * c.uz;
      if (Math.abs(right) < depth * c.hw && Math.abs(up) < depth * c.hh) {
        assert.fail(`visible vertex ${j / 3} of omitted patch ${i} at ${c.aspect}:1`);
      }
    }
  }
}

function follow({ world, camera }, f, aspect, first, look, dt = 0, motion = true) {
  const eye = eyeAt(f, solve(f, f.time, {}), {});
  const c = camera.follow(world, f, eye, dt, aspect, first, look, f.time, motion);
  assert.ok(Number.isFinite(c.x + c.y + c.z + c.fov));
  assert.ok(c.y >= world.height(c.x, c.z), 'lens below relief');
  assert.ok(c.hw > 0 && c.hh > 0 && Math.abs(c.hw / c.hh - aspect) < 1e-9);
  assert.ok(Math.abs(Math.hypot(c.fx, c.fy, c.fz) - 1) < 1e-9);
  assert.ok(Math.abs(c.fx * c.rx + c.fy * c.ry + c.fz * c.rz) < 1e-9);
  assert.ok(Math.abs(c.ux * c.rx + c.uy * c.ry + c.uz * c.rz) < 1e-9);
  return c;
}

function draw(s, c) {
  const { mesh } = s,
    w = c.hw,
    h = c.hh;
  const changed = mesh.refresh(c);
  assert.equal(c.hw, w);
  assert.equal(c.hh, h);
  assert.ok(mesh.used >= 0 && mesh.used % 3 === 0);
  assert.ok(mesh.used <= mesh.indices.length && mesh.used / 3 <= 352 * 1024);
  const length = mesh.order.reduce((n, p) => n + layouts[p.key].length, 0);
  assert.equal(mesh.used, length);
  if (changed) {
    for (let i = 0; i < mesh.used; i += 4093) assert.ok(mesh.indices[i] < CELLS);
  }
  checkEdges(s, c);
  return mesh.used / 3;
}

const straight = { x: 0, y: 0, zoom: 1 };
const wide = 32 / 9;
const views = [
  [wide, true, straight],
  [wide, false, straight],
  [wide, true, { x: 1.2, y: 1.45, zoom: 1 }],
  [wide, true, { x: -1.2, y: -1.45, zoom: 1 }],
  [wide, false, { x: -3.14, y: 0.05, zoom: 2.5 }],
  [wide, false, { x: 3.14, y: -1.5, zoom: 0.7 }],
  [9 / 19.5, false, { x: 0.58, y: 1.5, zoom: 2.5 }],
  [19.5 / 9, true, straight],
  [9 / 16, true, straight],
  [16 / 9, false, straight],
];

test('the terrain index budget holds from the cliff to the opposite slope, including 32:9', (t) => {
  let count = 0,
    peak = 0;
  for (const { theme } of SITES) {
    const sceneData = scene(theme),
      { world } = sceneData;
    const visit = (f) => {
      for (const [aspect, first, look] of views) {
        const c = follow(sceneData, f, aspect, first, look);
        peak = Math.max(peak, draw(sceneData, c));
        count++;
      }
    };
    const f = new Flight(world);
    visit(f);
    f.start();
    for (const seconds of [0.3, 0.9, 2, 5, 9, 20, 40]) {
      f.update(seconds - f.time);
      visit(f);
    }
    while (f.phase === 'flight' && f.time < 100) f.update(0.25);
    assert.equal(f.phase, 'opening');
    f.update(1.25);
    visit(f);
    f.update(3.5);
    visit(f);
    f.update(45);
    visit(f);
    assert.equal(f.phase, 'landed');

    // Free flight from across the valley, facing the summit. A separate
    // launch height prevents the test from steering around the real peaks.
    const reverse = new Flight({
      exit: { x: 0, y: world.exit.y + 720, z: -1220, yaw: Math.PI },
      height: () => world.lz.y - 500,
    });
    reverse.start();
    reverse.update(10);
    reverse.update(6, 0, -1);
    assert.ok(reverse.v > 60 && reverse.vz > 0);
    visit(reverse);
    reverse.update(1.3, 1, 0.8);
    assert.ok(reverse.bank > 1);
    visit(reverse);
    // Low passes in the high-detail region and a complete panoramic orbit.
    for (let i = 0; i < 24; i++) {
      const angle = (i * Math.PI) / 12;
      const x = 12 * Math.sin(angle),
        z = -26 - 11 * Math.cos(angle);
      const pass = { ...reverse, x, z, y: world.height(x, z) + 32, yaw: angle, bank: 1.18 * Math.sin(3 * angle) };
      const c = follow(
        sceneData,
        pass,
        wide,
        i % 2 === 0,
        { x: 0, y: 0.62 * Math.sin(angle), zoom: 0.7 + i / 14 },
        1 / 60,
        i % 5 !== 0,
      );
      peak = Math.max(peak, draw(sceneData, c));
      count++;
    }
  }
  t.diagnostic(`${count} flight views, peak ${peak} / ${352 * 1024} terrain triangles`);
});

test('small panoramic turns retain the loaded terrain at both ultrawide edges', () => {
  const s = scene(0),
    f = new Flight(s.world);
  f.start();
  for (const time of [0.9, 8, 20]) {
    f.update(time - f.time);
    for (const n of [-19, -16, -11, -7, -3, 3, 6, 9, 12, 16, 20]) {
      const x = n * 0.157,
        y = 0.63 * Math.sin(n * 0.95);
      for (const side of [-1, 1]) {
        const ref = follow(s, f, wide, false, { x, y, zoom: 0.7 });
        draw(s, ref);
        assert.equal(s.mesh.refresh(ref), false);
        const pan = follow(s, f, wide, false, { x: x + side * 0.023, y, zoom: 0.7 }, 1 / 60);
        draw(s, pan);
      }
    }
  }
});

test('the chase camera retracts before a tree, roof or rock can block the pilot', () => {
  const s = scene(0);
  const f = new Flight(s.world);
  f.start();
  f.update(46);
  f.deploy();
  f.update(6);
  assert.equal(f.phase, 'canopy');
  const look = { x: 2.08, y: 0.25, zoom: 2.5 };
  const free = follow(s, f, wide, false, look);
  const { x, y, z } = free;
  const arm = s.camera.arm;
  const hit = {};
  assert.ok(arm > 20);
  for (const type of [TREE, HOUSE, CRAG]) {
    installContacts(s.world, [
      {
        type,
        x: f.x + 0.82 * (x - f.x),
        y: y - 4,
        z: f.z + 0.82 * (z - f.z),
        w: 1.8,
        h: 8,
        d: 1.8,
        roof: 1,
        tile: 0,
      },
    ]);
    const c = follow(s, f, wide, false, look, 1 / 60);
    assert.ok(s.camera.arm < 0.82 * arm);
    assert.equal(s.world.sweep(c.x, c.y, c.z, c.x, c.y, c.z, 0.08, hit), false);
    assert.equal(s.world.sweep(f.x, f.y + 2.54, f.z, c.x, c.y, c.z, 0.08, hit), false);
    // Restore the clear view before testing the next kind of obstruction.
    installContacts(s.world, []);
    follow(s, f, wide, false, look);
    assert.equal(s.camera.arm, arm);
  }
});
