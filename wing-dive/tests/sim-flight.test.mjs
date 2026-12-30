import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Flight } from '../src/sim/flight.js';
import { G, STEP } from '../src/sim/aero.js';
import { SITES, World } from '../src/sim/world.js';
import { bindRelief, decode, Relief } from '../src/sim/dem.js';
import { reliefFile } from '../src/sim/biomes.js';
import { TREE, HOUSE, CRAG, installContacts, settlement } from '../src/sim/settlement.js';

const close = (value, expected, tolerance = 1e-6) =>
  assert.ok(Math.abs(value - expected) <= tolerance, `${value} outside ${expected} ± ${tolerance}`);
const openSky = (yaw = 0, y = 2700) => ({ exit: { x: 0, y, z: 0, yaw }, height: () => -3000 });
function fly(seconds, world = openSky(), options) {
  const f = new Flight(world, options);
  assert.ok(f.start());
  f.update(seconds);
  return f;
}
function site(theme) {
  const url = new URL('../assets/' + reliefFile(theme), import.meta.url);
  const { dem, shade } = decode(gunzipSync(readFileSync(url)), theme);
  const w = bindRelief(new World(theme), new Relief(dem));
  installContacts(w, settlement(w, shade).features);
  return w;
}

test('the pilot stays on the lip until a single jump, then falls under gravity', () => {
  const f = new Flight(openSky());
  f.update(2, 1, -1);
  assert.equal(f.phase, 'ready');
  assert.equal(f.time, 0);
  close(f.y, 2701);
  assert.equal(f.deploy(), false);
  assert.equal(f.start(), true);
  assert.equal(f.start(), false);
  assert.equal(f.phase, 'exit');
  assert.ok(f.vz < -4);
  f.update(0.2);
  close(f.vy, 0.52 - 0.2 * G, 0.05);
  assert.ok(f.z < -0.9);
  assert.equal(f.deploy(), false);
  f.update(0.65);
  assert.equal(f.phase, 'flight');
  close(f.phaseTime, 0);
  assert.deepEqual(
    f.popEvents().map((e) => e.type),
    ['exit', 'flight'],
  );
  assert.equal(f.popEvents().length, 0);
});

test('neutral short exit stays in the range of an observed BASE flight', () => {
  // Stöckl et al., Fig. 8, doi:10.32098/mltj.02.2020.10. The 45-degree
  // reference relates displacement to height lost, not instantaneous pitch.
  const f = fly(7);
  while (f.distance < f.world.exit.y - f.y && f.time < 12) f.update(STEP);
  close(f.time, 9.2, 0.55);
  close(f.distance, 186, 16);
  close(f.v * 3.6, 157, 10);
  assert.ok(f.pitch > f.path);
  assert.ok(f.vy < 0);
  f.update(29);
  close(f.glide, 2.8, 0.15);
  close(f.g, 1, 0.08);
  const high = fly(38, openSky(0, 3200));
  const low = fly(38, openSky(0, 1000));
  assert.ok(high.v > low.v + 3);
  close(high.glide, low.glide, 0.08);
});

test('fixed steps give identical trajectories at uneven frame rates', () => {
  const track = (fps) => {
    const f = fly(0);
    for (const [duration, x, y] of [
      [13, 0, 0],
      [2, 0.7, -0.4],
      [1, -0.4, 0.55],
      [4, 0, 0],
    ]) {
      for (let frame = 0; frame < duration * fps; frame++) f.update(1 / fps, x, y);
    }
    return [f.x, f.y, f.z, f.time, f.yaw, f.path, f.v, f.rollRate, f.distance];
  };
  const reference = track(120);
  for (const fps of [24, 30, 60, 90, 144]) assert.deepEqual(track(fps), reference);
});

test('bank rotates lift, carries momentum, and can turn all the way back', () => {
  const left = fly(23),
    right = fly(23);
  left.update(6, -1);
  right.update(6, 1);
  assert.ok(right.vz > 15 && right.x > 100 && right.bank > 1);
  close(left.x, -right.x);
  close(left.vz, right.vz);
  close(left.yaw, -right.yaw);
  right.update(7, 1);
  assert.ok(right.yaw > Math.PI * 2 && right.vz < 0);
  right.update(0.1);
  assert.ok(right.bank > 0.3);
  right.update(0.55);
  assert.ok(Math.abs(right.bank) < 0.08);
  const east = fly(15, openSky(Math.PI / 2));
  const south = fly(15, openSky(Math.PI));
  close(east.z, 0);
  close(south.x, 0);
  close(east.x, south.z);
});

test('lift trades height for speed and a sustained flare can separate and recover', () => {
  const f = fly(20);
  let energy = G * f.y + f.v * f.v * 0.5;
  let climbed = false;
  for (let i = 0; i < 120 * 12; i++) {
    f.update(STEP, 0, i < 120 * 6 ? -1 : i < 120 * 10 ? 1 : 0);
    const next = G * f.y + f.v * f.v * 0.5;
    assert.ok(next <= energy, 'unpowered glide in still air cannot add energy');
    energy = next;
    if (f.vy > 3) climbed = true;
  }
  assert.ok(climbed);
  assert.ok(f.maxSpeed > 65 && f.v < 45);
  const stall = fly(25);
  stall.update(4, 0, 1);
  assert.equal(stall.stalled, true);
  assert.ok(stall.separation > 0.85);
  stall.update(7, 0, 1);
  assert.equal(stall.stalled, true);
  stall.update(2, 0, -0.25);
  assert.equal(stall.stalled, false);
  assert.deepEqual(
    stall.popEvents().map((e) => e.type),
    ['exit', 'flight', 'stall', 'recover'],
  );
});

test('wind changes ground track while distant terrain and LZ do not steer the suit', () => {
  const sky = openSky();
  sky.wind = (_x, _y, _z, t, out) => {
    out.x = t < 10 ? 0 : 4;
  };
  const a = fly(30, sky);
  assert.ok(a.x > 45);
  close(a.v, Math.hypot(a.vx - 4, a.vy, a.vz));
  const b = fly(30, {
    ...sky,
    lz: { x: -400, y: 0, z: 800, r: 100 },
    height: (x, z) => 800 + Math.cos(0.01 * z) * 100,
  });
  assert.deepEqual([a.x, a.y, a.z, a.bank, a.yaw], [b.x, b.y, b.z, b.bank, b.yaw]);
});

test('manual opening is continuous, responds to speed, and retains steering', () => {
  const slow = fly(20),
    fast = fly(20);
  slow.update(9, 0, 0.5);
  fast.update(9, 0, -1);
  function open(f) {
    const y = f.y,
      v = f.v;
    assert.equal(f.deploy(), true);
    assert.equal(f.deploy(), false);
    assert.equal(f.phase, 'opening');
    assert.equal(f.v, v);
    let peak = 0;
    for (let i = 0; i < 280; i++) {
      const last = f.opening;
      f.update(STEP);
      assert.ok(f.opening >= last && f.opening - last < 0.01);
      peak = Math.max(peak, f.g);
    }
    assert.equal(f.opening, 1);
    assert.equal(f.phase, 'canopy');
    assert.deepEqual(
      f
        .popEvents()
        .slice(-2)
        .map((e) => e.type),
      ['deploy', 'canopy'],
    );
    return { loss: y - f.y, peak };
  }
  const normal = open(slow),
    hard = open(fast);
  assert.ok(hard.loss > normal.loss + 55 && hard.peak > normal.peak + 1);
  fast.update(6, 1);
  assert.ok(fast.yaw > 1.5 && fast.bank > 0.5 && fast.v < 20);
});

test('automatic opening is inhibited over high ledges and sloping terrain', () => {
  for (const [base, slope] of [
    [2150, 0],
    [0, 0.5],
  ]) {
    const w = { ...openSky(), height: (x) => base + slope * x, lz: { x: 0, y: 0, z: 0, r: 100 } };
    const f = fly(190, w);
    assert.equal(f.phase, 'crashed');
    assert.ok(!f.popEvents().some((e) => e.type === 'deploy'));
  }
  const w = { ...openSky(), height: () => 0, lz: { x: 0, y: 0, z: 0, r: 120 } };
  const f = fly(200, w, { autoDeploy: false });
  assert.equal(f.phase, 'crashed');
  assert.equal(f.opening, 0);
});

test('opening too low, touching water or turning hard into touchdown ends the flight', () => {
  for (const reason of ['late', 'water', 'turn', 'dive']) {
    const f = fly(22);
    const floor = f.y - (reason === 'late' ? 16 : 95);
    f.world.height = () => floor;
    if (reason === 'water') f.world.water = floor;
    f.deploy();
    f.update(30, +(reason === 'turn'), -(reason === 'dive'));
    assert.equal(f.phase, 'crashed', reason);
    assert.equal(f.impact.kind, reason === 'water' ? 'water' : 'ground');
    assert.equal(f.start(), false);
    const pose = [f.x, f.y, f.z, f.time];
    const age = f.phaseTime;
    f.update(0.5, 1, -1);
    close(f.phaseTime, age + 0.5);
    assert.deepEqual([f.x, f.y, f.z, f.time], pose);
    assert.equal(f.popEvents().filter((e) => e.type === 'crash').length, 1);
  }
});

test('a wingtip can clip a tree, thin roof or rock while the centre misses', () => {
  for (const [type, kind] of [
    [TREE, 'tree'],
    [HOUSE, 'building'],
    [CRAG, 'rock'],
  ]) {
    const f = fly(20);
    installContacts(f.world, [{ type, x: 0.83, y: f.y - 5, z: f.z - 2, w: 0.12, h: 10, d: 0.1, tile: 0, roof: 0.6 }]);
    f.update(0.3);
    assert.equal(f.phase, 'crashed');
    assert.equal(f.impact.kind, kind);
    assert.equal(f.impact.part, 'right');
    assert.ok(f.impact.t > 0 && f.impact.t < 1);
    close(Math.hypot(f.impact.nx, f.impact.ny, f.impact.nz), 1);
  }
});

test('the open canopy has a swept span independent of the pilot', () => {
  const f = fly(20);
  f.deploy();
  f.update(10);
  installContacts(f.world, [{ type: CRAG, x: 2.95, y: f.y + 4, z: f.z - 2, w: 0.55, h: 3, d: 0.7 }]);
  f.update(0.3);
  assert.equal(f.impact.part, 'canopy');
  assert.equal(f.impact.kind, 'rock');
});

test('a narrow ridge between both endpoints and the midpoint catches a fast dive', () => {
  const f = fly(22);
  f.update(4, 0, -1);
  // The ridge peak is one grid line. Raise just that vertex so even
  // the midpoint of a single 120 Hz step passes clear of the ridge.
  const step = 0.25;
  f.world.relief = { tile: () => ({ step }) };
  const peak = Math.floor((f.z - 0.8) / step) * step;
  const height = f.y;
  f.world.height = (_x, z) => height + 0.05 - 300 * Math.abs(peak - z);
  f.update(STEP * 6);
  assert.equal(f.phase, 'crashed');
  assert.equal(f.impact.kind, 'ground');
  assert.ok(f.impact.t >= 0 && f.impact.t <= 1);
});

test('neutral flight lands at every baked site, with a rewarding lower line and timed brake', () => {
  for (const { theme, name } of SITES) {
    const w = site(theme);
    const f = fly(130, w);
    assert.equal(f.phase, 'landed', name);
    assert.equal(f.landing.onTarget, true, name);
    assert.ok(f.landing.error > 5, name);
    close(f.clearance, 1, 0.002);
    const events = f.popEvents();
    const open = events.find((e) => e.type === 'deploy');
    assert.ok(open.auto && open.altitude > 169 && open.altitude <= 170, name);
    assert.ok(f.minClearance > 10 && f.airTime > 50, name);
    assert.deepEqual(
      events.map((e) => e.type),
      ['exit', 'flight', 'deploy', 'canopy', 'landed'],
    );
    const skill = fly(17, w);
    skill.update(2, 0, -1);
    skill.update(1, 0, 1);
    while (skill.time < 130 && !skill.landing && !skill.impact) {
      skill.update(1 / 60, 0, +(skill.phase === 'canopy' && skill.clearance < 4));
    }
    assert.equal(skill.phase, 'landed', name);
    assert.ok(skill.minClearance < f.minClearance - 5, name);
    assert.ok(skill.landing.vertical < f.landing.vertical - 2, name);
  }
});
