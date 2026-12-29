import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveContacts } from '../src/contact.js';
import { obstacle, resolveObstacles, sweep } from '../src/obstacles.js';
import { STEP } from '../src/recording.js';

const tub = (id, x, s, v = 40, vx = 0) => ({
  id,
  x,
  s,
  v,
  vx,
  finish: Infinity,
  y: 0,
  onRamp: 0,
  air: 0,
  boost: 0,
  rush: false,
});
const track = { width: () => 8.71, bank: () => 0, dy: () => -0.17 };
const start = (...riders) => ({
  riders,
  course: track,
  me: riders[0],
  time: 0,
  stats: { bumps: 0, edges: 0, hits: 0 },
  charge: 0.37,
  combo: 6,
  events: [],
  event(type, data) {
    this.events.push({ type, ...data });
  },
});
function step(r) {
  r.time += STEP;
  for (const p of r.riders) {
    p.s += p.v * STEP;
    p.x = Math.max(-8, Math.min(8, p.x + p.vx * STEP));
    p.vx *= 0.92;
  }
  resolveContacts(r, STEP);
}
const gap = (a, b) => Math.hypot(a.x - b.x, a.s - b.s);
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' differs from ' + b);

test('round tub rims exchange normal momentum, slide tangentially and do not charge a crash', () => {
  for (const side of [1, -1]) {
    const a = tub(0, -0.85 * side, 10, 45, 8 * side);
    const b = tub(1, 0.85 * side, 10, 41, -8 * side);
    const r = start(a, b);
    resolveContacts(r, STEP);
    assert.ok(a.vx * side < 0 && b.vx * side > 0);
    assert.ok(a.v < 45 && b.v > 41);
    close(a.vx + b.vx, 0);
    close(a.v + b.v, 86);
    close(a.x + b.x, 0);
    close(gap(a, b), 1.78);
    assert.equal(a.bumpSide, -side);
    assert.equal(b.bumpSide, side);
    assert.ok(a.bump > 0 && a.bump <= 1 && a.bump === b.bump);
    assert.deepEqual(r.stats, { bumps: 1, hits: 0, edges: 0 });
    assert.equal(r.charge, 0.37);
    assert.equal(r.combo, 6);
    assert.deepEqual(r.events, [{ type: 'bump', side: -side, strength: a.bump, rush: false }]);
    for (let n = 0; n < 50; n++) step(r);
    assert.equal(a.bump, 0);
    assert.equal(b.bump, 0);
    assert.equal(r.events.length, 1);
  }
});

test('diagonal contact uses a circle, not the larger corners of its bounding box', () => {
  const a = tub(0, 0, 10, 45, 0),
    b = tub(1, 1.45, 11.45, 38);
  const r = start(a, b);
  resolveContacts(r, STEP);
  assert.equal(r.stats.bumps, 0);
  b.s = 11.08;
  b.x = 1.08;
  resolveContacts(r, STEP);
  assert.equal(r.stats.bumps, 1);
  assert.ok(a.v < 45 && b.v > 38);
  assert.ok(a.vx < 0 && b.vx > 0);
  close(a.v + b.v, 83);
  assert.equal(a.s, 10);
  assert.equal(b.s, 11.08);
});

test('boosted tubs still recoil but keep more momentum during overtakes', () => {
  const states = [0, 1, 2].map((power) => {
    const a = tub(0, 0, 10, 61),
      b = tub(1, 0, 11.79, 33);
    a.boost = power ? 1.6 : 0;
    a.rush = power === 2;
    const r = start(a, b);
    resolveContacts(r, STEP);
    assert.equal(r.events[0].rush, a.rush);
    assert.ok(a.v < 61 && b.v > 33 && a.vx * b.vx < 0);
    assert.equal(a.boost, power ? 1.6 : 0);
    return [a.v, b.v, Math.abs(b.vx)];
  });
  for (let k = 0; k < 3; k++) assert.ok(states[0][k] < states[1][k] && states[1][k] < states[2][k]);
});

test('an oblique MAX RUSH strike cannot create extra kinetic energy', () => {
  const a = tub(0, 0, 20, 0, -9),
    b = tub(1, 1.1, 18.8, 73, 0.55);
  b.rush = true;
  const r = start(a, b);
  const energy = () => a.v ** 2 + a.vx ** 2 + 1.62 * (b.v ** 2 + b.vx ** 2);
  const before = energy();
  resolveContacts(r, STEP);
  assert.ok(energy() <= before + 1e-7);
  assert.equal(r.events.length, 1);
  assert.equal(r.events[0].rush, true);
  assert.ok(a.v > 0 && b.v < 73);
});

test('a wall cannot add energy to a departing boosted tub', () => {
  for (const side of [-1, 1]) {
    const a = tub(0, 8 * side, 12, 35, 12 * side);
    const b = tub(1, 6.5 * side, 12, 35, -18 * side);
    b.rush = true;
    const kinetic = () => a.vx ** 2 + 1.62 * b.vx ** 2;
    const before = kinetic();
    resolveContacts(start(a, b), STEP);
    assert.equal(a.vx, 0);
    assert.ok(kinetic() <= before + 1e-8);
  }
});

test('a side shove shares a travel budget with full-speed steering and a corner slide', () => {
  for (const side of [-1, 1])
    for (const sliding of [false, true]) {
      const a = tub(0, 8 * side, 12, 36);
      const b = tub(1, 7 * side, 12, 36, -26 * side);
      if (sliding) Object.assign(b, { slideAt: 0, slideDir: -side });
      const oldX = b.x - STEP * b.vx + side * (sliding ? 0.105 : 0);
      resolveContacts(start(a, b), STEP);
      assert.ok(Math.abs(b.x - oldX) < 0.45);
      assert.ok(gap(a, b) > 1.1);
    }
});

test('a 270 km/h launch cannot tunnel through another tub, even against either wall', () => {
  for (const wall of [-8, 0, 8])
    for (const speed of [0, 15, 32])
      for (const startGap of [3, 3.22, 3.44, 3.66]) {
        const a = tub(0, wall, 0, 75),
          b = tub(1, wall, startGap, speed);
        a.rush = true;
        const r = start(a, b);
        for (let n = 0; n < 48; n++) {
          const x = a.x,
            s = a.s,
            v = a.v;
          step(r);
          assert.ok(a.s >= s && a.v >= 0 && a.v <= 75 && b.v <= 75);
          assert.ok(Math.abs(a.v - v) <= 10.00001);
          assert.ok(Math.abs(a.x - x) < 0.48);
          assert.ok(Math.abs(a.x) <= 8.000001 && Math.abs(b.x) <= 8.000001);
          assert.ok(gap(a, b) > 1.45, 'deep overlap on a high-speed pass');
        }
        assert.ok(a.s > b.s);
        assert.equal(r.stats.bumps, 1);
        assert.equal(r.events.length, 1);
        assert.ok(b.v > speed);
      }
});

test('a jump, ramp, or rooftop can clear a sled and equal-height airborne riders still bump', () => {
  for (const high of [{ air: 0.3, y: 1.2 }, { onRamp: 1.2 }, { deck: 5 }, { deck: 3, air: 0.5, y: 1.7 }]) {
    const a = tub(0, 0, 12, 42),
      b = tub(1, 0.45, 13, 41);
    Object.assign(a, high);
    const r = start(a, b);
    const original = structuredClone(r.riders);
    resolveContacts(r, STEP);
    assert.deepEqual(r.riders, original);
    assert.equal(r.events.length, 0);
    Object.assign(b, high);
    resolveContacts(r, STEP);
    assert.equal(r.events.length, 1);
  }
  const r = start(tub(0, 0, 12), tub(1, 1.3, 12));
  r.course = { ...track, bank: () => 0.12 };
  r.riders[1].y = 0.62;
  resolveContacts(r, STEP);
  assert.equal(r.stats.bumps, 0);
  r.riders[1].y = 0.22;
  resolveContacts(r, STEP);
  assert.equal(r.stats.bumps, 1);
});

test('an imminent landing makes room gradually without an early impulse, pop or score', () => {
  for (const ramp of [false, true]) {
    const a = tub(0, 0, 20),
      b = tub(1, 0, 20);
    Object.assign(a, { air: 0.5, y: ramp ? 1.73 : 0.93, vy: ramp ? 1 : -15 });
    const r = start(a, b);
    if (ramp) {
      r.course = { ...track, ramp: (s) => 0.8 + (s - 20) * 0.4 };
      b.onRamp = 0.8;
    }
    for (let n = 0; n < 6; n++) {
      const h = a.y - b.onRamp,
        oldX = a.x;
      resolveContacts(r, STEP);
      assert.ok(Math.abs(a.x - oldX) <= 0.25);
      close(a.y - b.onRamp, h);
      close(a.vy, ramp ? 1 : -15);
      if (h >= 0.72) {
        assert.equal(r.events.length, 0);
        close(a.vx, 0);
        close(b.vx, 0);
        close(a.v, 40);
        close(b.v, 40);
      }
      if (h < 0.43) assert.ok(gap(a, b) > 1.16);
      a.y += a.vy * STEP;
      a.s += a.v * STEP;
      b.s += b.v * STEP;
      if (ramp) b.onRamp = r.course.ramp(b.s);
      r.time += STEP;
    }
    assert.equal(r.events.length, 1);
  }
});

test('a descending rider already clearing a slower tub keeps the original flight path', () => {
  const a = tub(0, 0, 20.5, 75),
    b = tub(1, 0, 20, 10);
  Object.assign(a, { air: 0.72, y: 0.96, vy: -15 });
  const r = start(a, b);
  const before = structuredClone(r.riders);
  resolveContacts(r, STEP);
  assert.deepEqual(r.riders, before);
  assert.equal(r.events.length, 0);
});

test('a rushing tub can pass a rival sliding along either end of a fence', () => {
  for (const side of [-1, 1]) {
    const fence = obstacle({ s: 519, x: 0.535 * side, width: 8, type: 'fence' }, false);
    const a = tub(0, -2.27 * side, 515.27, 75, 5 * side);
    const b = tub(1, -1.93 * side, 517.904, 20, -18.8 * side);
    Object.assign(a, { deck: 0, slideAt: -1, hazard: 0, rush: true });
    Object.assign(b, { deck: 0, slideAt: 0, slideDir: -side, hazard: 0 });
    const r = start(a, b);
    r.course = { ...track, items: [fence], obstacles: [fence], deck: () => 0 };
    r.impact = () => assert.fail('unexpected additional impact');
    for (let n = 0; n < 12; n++) {
      resolveContacts(r, STEP);
      assert.ok(gap(a, b) > 1.4);
      for (const p of r.riders) {
        const x = p.x,
          s = p.s;
        p.x += p.vx * STEP;
        p.s += p.v * STEP;
        p.vx *= 0.95;
        resolveObstacles(r, p, s, x, 0, STEP);
        assert.ok(p.s >= s);
      }
      r.time += STEP;
    }
    assert.ok(a.s > b.s && a.v > 55);
    assert.equal(r.stats.bumps, 1);
  }
});

test('rivals squeezing through a rock and a rail yield without passing through one another', () => {
  const a = tub(0, 1.17, 981.6, 20, -16.7),
    b = tub(1, -0.64, 981.55, 38, -11.7);
  Object.assign(a, { deck: 0, slideAt: 0, slideDir: -1, hazard: 0, rimMask: 2 });
  Object.assign(b, { deck: 0, slideAt: -1, slideDir: 0, hazard: 0 });
  const r = start(a, b);
  const obstacles = [
    obstacle({ s: 984, x: 3.8, width: 5.1, type: 'rock' }, false),
    obstacle({ s: 984, x: -4.1, width: 5.7, type: 'fence' }, false),
  ];
  r.course = { ...track, items: obstacles, obstacles, deck: () => 0 };
  r.impact = (p) => (p.v *= 0.7);
  for (let n = 0; n < 150 && a.s < 988; n++) {
    for (const p of r.riders) {
      const x = p.x,
        s = p.s;
      p.v += STEP * 24;
      p.vx *= 0.92;
      p.s += p.v * STEP;
      p.x += p.vx * STEP;
      resolveObstacles(r, p, s, x, 0, STEP);
      assert.ok(p.s >= s);
    }
    resolveContacts(r, STEP);
    assert.ok(gap(a, b) > 1.16);
    for (const p of r.riders) for (const o of obstacles) assert.notEqual(sweep(o, p.x - o.x, p.s - o.s, 0, 0, 0), 0);
    r.time += STEP;
  }
  assert.ok(a.s > 987 && b.s > 987);
});

test('a sustained push triggers a single event until the pair separates and cooldown expires', () => {
  const a = tub(0, 0, 12),
    b = tub(1, 1.6, 12),
    r = start(a, b);
  const press = () => {
    a.x = 0;
    b.x = 1.67;
    a.vx = 5;
    b.vx = -5;
    r.time += STEP;
    resolveContacts(r, STEP);
  };
  press();
  b.x = 4;
  resolveContacts(r, STEP);
  for (let n = 0; n < 160; n++) press();
  assert.equal(r.stats.bumps, 1);
  assert.equal(a.bump, 0);
  b.x = 4;
  resolveContacts(r, STEP);
  press();
  assert.equal(r.stats.bumps, 2);
  assert.equal(r.events.length, 2);
});

test('all six sleds escape a congested wall without teleporting or duplicating impact events', () => {
  for (const x of [-8, 0, 8]) {
    const r = start(...Array.from({ length: 6 }, (_, id) => tub(id, x, 12)));
    for (let n = 0; n < 165; n++) {
      const old = r.riders.map((p) => p.x);
      step(r);
      for (const p of r.riders) {
        assert.ok(Math.abs(p.x) <= 8.000001);
        assert.ok(Math.abs(old[p.id] - p.x) <= 0.250001);
      }
    }
    for (const a of r.riders) for (const b of r.riders) if (a !== b) assert.ok(gap(a, b) > 1.74);
    assert.ok(r.events.length <= 5);
  }
});

test('rivals collide with each other, while ghosts, finishers and countdown do not participate', () => {
  const r = start(tub(0, 0, 12), tub(1, 4, 11, 45), tub(2, 4, 12.5, 38));
  r.riders.push({ ...tub(0, 0.2, 12), ghost: true }, { ...tub(3, 0.4, 12), finish: 22 });
  const original = structuredClone(r.riders);
  r.time = -1;
  resolveContacts(r, STEP);
  assert.deepEqual(r.riders, original);
  r.time = 1;
  resolveContacts(r, STEP);
  assert.ok(r.riders[1].v < 45 && r.riders[2].v > 38);
  assert.equal(r.events.length, 0);
  assert.deepEqual(r.riders[0], original[0]);
  assert.deepEqual(r.riders.slice(3), original.slice(3));
});

test('fixed-tick contact and its pair cooldown survive frame-rate changes and replay checkpoint copies', () => {
  function drive(fps) {
    const r = start(tub(0, 0, 10, 52), tub(1, 0, 43, 37), tub(2, 2, 48, 35));
    let ticks = 0;
    for (let frame = 1; frame <= fps * 3; frame++) {
      while (ticks < Math.floor(frame / (fps * STEP) + 1e-9)) {
        step(r);
        ticks++;
        if (ticks === 270) r.riders = r.riders.map((p) => ({ ...p }));
        r.me = r.riders[0];
      }
    }
    assert.ok(r.stats.bumps > 0);
    return [r.riders, r.events, r.stats];
  }
  const base = drive(60);
  for (const fps of [24, 30, 90, 144]) assert.deepEqual(drive(fps), base);
});
