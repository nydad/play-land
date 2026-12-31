import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Flight } from '../src/sim/flight.js';
import { FlightCamera } from '../src/sim/camera.js';
import { Input } from '../src/sim/input.js';
import { Trace } from '../src/sim/session.js';
import { eyeAt, solve } from '../src/sim/aviator-pose.js';
import { canopyAt } from '../src/sim/aviator-canopy-frame.js';
import { World } from '../src/sim/world.js';
import { reliefFile } from '../src/sim/biomes.js';
import { Relief, bindRelief, decode } from '../src/sim/dem.js';
import { installContacts, settlement, TREE, HOUSE, CRAG } from '../src/sim/settlement.js';

function site(theme) {
  const path = new URL('../assets/' + reliefFile(theme), import.meta.url);
  const { dem, shade } = decode(gunzipSync(readFileSync(path)), theme);
  const w = bindRelief(new World(theme), new Relief(dem));
  installContacts(w, settlement(w, shade).features);
  return w;
}

const w = site(0);
// Use objects actually supplied to the renderer and the collision grid.
const targets = [
  ['tree', w.contacts.sites.find((s) => s.type === TREE && s.h > 10 && Math.abs(s.x) < 200)],
  ['building', w.contacts.sites.find((s) => s.type === HOUSE && s.roof > 1 && s.w > 4.6 && s.h > 7)],
  ['rock', w.contacts.sites.find((s) => s.type === CRAG && s.h > 6 && s.w > 3)],
];
const close = (x, y, eps = 1e-6) =>
  assert.ok(Math.abs(x - y) <= eps, x + ' differs from ' + y + ' by more than ' + eps);
const inside = ({ x, y, z }, r, out = {}) => w.sweep(x, y, z, x, y, z, r, out);

function fly(world = w, exit = world.exit) {
  // Relocate the exit for drop tests without altering any scene geometry.
  const f = new Flight(Object.assign(Object.create(world), { exit }));
  assert.ok(f.start());
  return f;
}

test('falling pilots hit real crowns, roofs and outcrops at the same substep under frame jitter', () => {
  for (const [kind, s] of targets) {
    assert.ok(s, kind);
    const exit = { x: s.x + (s.type === HOUSE ? s.w * 0.55 : 0), y: s.y + s.h + 19, z: s.z + 11.2, yaw: 0 };
    const a = fly(w, exit),
      b = fly(w, exit);
    const cadence = [1 / 144, 1 / 24, 1 / 37, 1 / 90, 1 / 60];
    for (let i = 0; i < 480 && a.time < 3 && !a.impact && !a.landing; i++) a.update(cadence[i % cadence.length]);
    for (let i = 0; i < 360 && !b.impact; i++) b.update(1 / 120);
    assert.equal(a.impact?.kind, kind);
    assert.deepEqual(a.impact, b.impact);
    assert.equal(a.time, b.time);
    const { nx, ny, nz, speed, t } = a.impact;
    assert.ok(t >= 0 && t <= 1 && speed > 15 && a.clearance > 2);
    close(Math.hypot(nx, ny, nz), 1);
    const crashes = a.popEvents().filter((e) => e.type === 'crash');
    assert.equal(crashes.length, 1);
    assert.equal(crashes[0].kind, kind);
    a.update(2, 1, -1);
    assert.equal(a.time, b.time);
    assert.equal(a.popEvents().length, 0);
  }
});

test('both gable slopes take contact at their visible height, including at the eaves', () => {
  const [, s] = targets.find(([kind]) => kind === 'building');
  const top = s.y + s.h;
  for (const k of [-0.99, -0.25, 0.25, 0.99]) {
    const x = s.x + k * s.w,
      hit = {};
    const roof = top - Math.abs(k) * s.roof;
    assert.ok(!w.sweep(x, top + 5, s.z, x, roof + 0.02, s.z, 0, hit));
    assert.ok(w.sweep(x, top + 5, s.z, x, top - 5, s.z, 0, hit));
    assert.equal(hit.kind, 'building');
    close(top + 5 - 10 * hit.t, roof);
    close(hit.nx / hit.ny, (Math.sign(k) * s.roof) / s.w);
  }
});

test('open sea never arms automatic deployment and never counts as a safe landing', () => {
  const coast = site(2);
  for (const deployed of [false, true]) {
    const f = fly(coast, { x: 1000, y: coast.water + 131, z: -2900, yaw: 0 });
    f.update(2.2);
    if (deployed) assert.ok(f.deploy());
    f.update(45);
    assert.equal(f.impact?.kind, 'water');
    assert.equal(f.landing, null);
    assert.ok(coast.wet(f.x, f.z));
    close(f.impact.ny, 1);
    close(f.y - coast.water, deployed ? 1 : 0.345, 0.001);
    close(f.opening, Number(deployed));
    const deployments = f.popEvents().filter((e) => e.type === 'deploy');
    assert.equal(deployments.length, Number(deployed));
    if (deployed) assert.equal(deployments[0].auto, false);
  }
});

test('a real forest catches a canopy edge while the harness and canopy centre miss', () => {
  const f = fly();
  // Bank around the viaduct on the new approach into the woods.
  f.update(1.8);
  assert.ok(f.deploy());
  f.update(3);
  f.update(1, -0.05);
  f.update(2);
  f.update(1, 0.05);
  for (let i = 0; i < 120 * 30 && !f.landing && !f.impact; i++) f.update(1 / 30);
  assert.equal(f.impact?.part, 'canopy');
  assert.equal(f.impact.kind, 'tree');
  assert.ok(f.clearance > 2);
  assert.ok(!inside(f, 0.41));
  assert.ok(!inside(canopyAt(f, 0, {}), 1.15));
  const hit = {};
  assert.ok([-0.8, 0.8].some((offset) => inside(canopyAt(f, offset, {}), 1.152, hit)));
  assert.equal(hit.kind, 'tree');
});

test('switching from helmet to chase retracts the camera before it enters the scenery', () => {
  const f = fly();
  f.update(12);
  const free = Object.assign(Object.create(w), { sweep: undefined });
  const look = { x: -0.7, y: 1.37, zoom: 1 };
  const eye = (f) => eyeAt(f, solve(f, f.time, {}), {});
  for (const aspect of [9 / 19.5, 32 / 9]) {
    const cam = new FlightCamera(),
      freeCam = new FlightCamera();
    const ref = freeCam.follow(free, f, eye(f), 0, aspect, false, look, f.time, true);
    const dx = ref.x - f.x,
      dy = ref.y - f.y,
      dz = ref.z - f.z;
    for (const [kind, s] of targets) {
      // Translate the pilot so the unrestricted endpoint would lie inside this object.
      const p = { ...f, x: s.x - dx, y: s.y + s.h * 0.85 - dy, z: s.z - dz };
      const lens = eye(p),
        hit = {};
      const endpoint = freeCam.follow(free, p, lens, 0, aspect, false, look, p.time, true);
      assert.ok(inside(endpoint, 0.07, hit));
      assert.equal(hit.kind, kind);
      const fp = cam.follow(w, p, lens, 1 / 60, aspect, true, look, p.time, false);
      for (const axis of ['x', 'y', 'z']) close(fp[axis], lens[axis]);
      const tp = cam.follow(w, p, lens, 1 / 60, aspect, false, look, p.time, true);
      assert.ok(cam.arm < freeCam.arm - 0.25);
      assert.ok(!inside(tp, 0.07));
      assert.ok(tp.y > w.height(tp.x, tp.z));
      assert.ok(!w.sweep(p.x, p.y, p.z, tp.x, tp.y, tp.z, 0.07, hit));
    }
  }
});

// Run the actual input curves and held-key timing. No global DOM state.
function controls() {
  const c = Object.create(Input.prototype);
  const stick = { style: { removeProperty() {} }, classList: { remove() {}, add() {} } };
  Object.assign(c, {
    keys: new Set(),
    look: {},
    options: { sensitivity: 1, reverse: false, assist: true },
    mode: () => 'flying',
    stick,
    thumb: { style: {} },
  });
  c.reset();
  return c;
}
const key = (c, code, down) => c.key({ code, target: { matches: () => false } }, down);

test('thumb control has a dead zone and a circular limit, releasing restores neutral', () => {
  const c = controls();
  Object.assign(c, { cx: 100, cy: 150, radius: 50, left: 5 });
  c.move({ pointerId: 5, clientX: 101, clientY: 149 });
  c.poll(1 / 60);
  close(c.x, 0);
  close(c.y, 0);
  c.move({ pointerId: 5, clientX: 160, clientY: 70 });
  c.poll(1 / 60);
  close(c.x, 0.6);
  close(c.y, -0.8);
  c.options.reverse = true;
  c.poll(1 / 60);
  close(c.x, 0.6);
  close(c.y, 0.8);
  c.release({ pointerId: 5 });
  c.poll(1 / 60);
  close(c.x, 0);
  close(c.y, 0);
});

test('a keyboard nudge banks gently, a sustained press changes heading, releasing levels the wings', () => {
  for (const [frames, lo, hi, turn] of [
    [6, 4, 15, 1],
    [30, 24, 48, 6],
    [60, 50, 79, 20],
  ]) {
    const c = controls(),
      f = fly();
    f.update(12);
    let peak = 0;
    key(c, 'KeyD', true);
    for (let i = 0; i < 180; i++) {
      if (i === frames) key(c, 'KeyD', false);
      c.poll(1 / 60);
      f.update(1 / 60, c.x, c.y);
      peak = Math.max(peak, (f.bank * 180) / Math.PI);
    }
    assert.ok(peak > lo && peak < hi);
    assert.ok((f.yaw * 180) / Math.PI > turn * 0.3 && (f.yaw * 180) / Math.PI < turn);
    assert.ok(Math.abs(f.bank) < 0.005);
  }
});

test('a manually timed keyboard dive skims below 10 m, clears the slope and lands across refresh rates', (t) => {
  let baseline;
  for (const hz of [120, 24, 60, 144]) {
    const f = fly(),
      c = controls(),
      trace = new Trace();
    f.update(17);
    key(c, 'KeyW', true);
    let metres = 0,
      nearest = Infinity,
      kmh,
      sample;
    for (let i = 0; i < hz * 16; i++) {
      if (i === Math.ceil(2.5 * hz)) {
        key(c, 'KeyW', false);
        key(c, 'KeyS', true);
      }
      if (i === Math.ceil(3.3 * hz)) key(c, 'KeyS', false);
      c.poll(1 / hz);
      f.update(1 / hz, c.x, c.y);
      trace.push(f);
      if (f.clearance < 10) metres += f.horizontal / hz;
      if (f.clearance < nearest) {
        nearest = f.clearance;
        kmh = f.v * 3.6;
        sample = { time: f.time, x: f.x, y: f.y, z: f.z };
      }
    }
    assert.equal(f.phase, 'flight');
    assert.ok(f.minClearance > 1 && f.minClearance < 8);
    assert.ok(kmh > 165 && kmh < 210 && metres > 100);
    const replay = trace.sample(sample.time, {});
    assert.equal(replay.phase, 'flight');
    for (const axis of ['x', 'y', 'z']) close(replay[axis], sample[axis], 0.01);
    close(replay.y - w.height(replay.x, replay.z), nearest, 0.02);
    f.update(90);
    assert.equal(f.phase, 'landed');
    assert.ok(f.popEvents().some((e) => e.type === 'deploy' && e.auto));
    baseline ??= f;
    close(f.minClearance, baseline.minClearance, 1);
    close(f.time, baseline.time, 0.2);
    assert.ok(Math.hypot(f.x - baseline.x, f.z - baseline.z) < 2);
    t.diagnostic(
      hz +
        ' Hz: ' +
        metres.toFixed(0) +
        ' m below 10 m, ' +
        f.minClearance.toFixed(2) +
        ' m minimum at ' +
        kmh.toFixed(0) +
        ' km/h',
    );
  }
});

test('touch counter-steering recovers course, enabling a low pass and a braked canopy landing', () => {
  const f = fly(),
    c = controls();
  Object.assign(c, { cx: 120, cy: 180, radius: 45, left: 7 });
  const hold = (seconds, x = 0, y = 0) => {
    c.move({ pointerId: 7, clientX: c.cx + x * c.radius, clientY: c.cy + y * c.radius });
    c.poll(1 / 60);
    f.update(seconds, c.x, c.y);
  };
  f.update(12);
  const yaw = f.yaw;
  hold(0.5, 0.75);
  assert.ok(f.bank > 0.66);
  hold(0.75);
  assert.ok(f.yaw - yaw > 0.07);
  hold(0.5, -0.75);
  assert.ok(f.bank < -0.66);
  hold(3.25);
  close(f.yaw, yaw, 0.01);
  hold(2.5, 0, -0.78);
  hold(0.8, 0, 1);
  assert.ok(f.clearance < 10 && f.phase === 'flight');
  hold(49.7);
  assert.equal(f.phase, 'canopy');
  assert.ok(f.minClearance > 1 && f.minClearance < 10);
  const approach = f.yaw;
  hold(1.5, 0.25);
  // Low arch runs now delay automatic deployment. Start the landing
  // flare at the measured height instead of a fixed wall clock instant.
  assert.equal(f.passes, 1);
  while (f.clearance > 6 && f.time < 100 && f.phase === 'canopy') hold(0.25);
  assert.ok(f.yaw > approach + 0.05 && f.yaw < approach + 0.2);
  assert.ok(f.clearance > 3 && f.clearance < 9);
  hold(5, 0, 1);
  assert.ok(f.landing?.onTarget);
  assert.ok(f.landing.vertical < 4.5);
});

test('modified key releases and reset cannot leave steering or pitch latched', () => {
  const c = controls();
  for (const flag of ['ctrlKey', 'metaKey', 'altKey']) {
    key(c, 'KeyD', true);
    key(c, 'ArrowUp', true);
    c.poll(1 / 60);
    assert.ok(c.x > 0 && c.y < 0);
    for (const code of ['KeyD', 'ArrowUp']) c.key({ code, [flag]: true }, false);
    c.poll(1 / 60);
    close(c.x, 0);
    close(c.y, 0);
  }
  key(c, 'KeyW', true);
  c.reset();
  c.poll(1 / 60);
  close(c.y, 0);
});

test('a deep stall remains visible to the flight report after a real slope impact', () => {
  const f = fly();
  f.update(10);
  f.update(18, 0, 1);
  const events = f.popEvents();
  const stall = events.find((e) => e.type === 'stall'),
    crash = events.find((e) => e.type === 'crash');
  assert.equal(f.impact?.kind, 'ground');
  assert.ok(stall && crash && stall.time < crash.time);
  assert.equal(crash.stalled, true);
  assert.equal(f.impact.stalled, true);
});
