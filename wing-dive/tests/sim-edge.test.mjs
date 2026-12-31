import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { bindRelief, decode, Relief } from '../src/sim/dem.js';
import { Flight } from '../src/sim/flight.js';
import { World, SITES } from '../src/sim/world.js';
import { Trace, siteLog, logFlight } from '../src/sim/session.js';
import { BankCue, routes } from '../src/sim/carve.js';
import { ghostDistance, recordGhost, loadGhost } from '../src/sim/ghost.js';
import { Recovery } from '../src/sim/recovery.js';
import { axis, thumbAxes, Input } from '../src/sim/input.js';
import { installContacts, settlement, HOUSE } from '../src/sim/settlement.js';
import { nearSpans, sweepSpans } from '../src/sim/vaults.js';
import { marks, count, storeMarks, personal, observeLine, goal, accuracy } from '../src/sim/challenges.js';
import { inWindow, forecast } from '../src/sim/approach.js';
import { guideAt, nextMove, approaches, smokeBank, smokePoints } from '../src/sim/formation.js';
import { record } from '../scripts/guide.mjs';
import { Spindrift } from '../src/sim/spindrift.js';

const assets = (id) => gunzipSync(readFileSync(new URL('../assets/relief-' + id + '.bin', import.meta.url)));
const worlds = [];
function map(id) {
  if (worlds[id]) return worlds[id];
  const { dem, shade, guide } = decode(assets(id), id);
  const w = bindRelief(new World(id), new Relief(dem));
  w.guide = guide;
  installContacts(w, settlement(w, shade).features);
  return (worlds[id] = w);
}
const close = (a, b, e = 0.001) => assert.ok(Math.abs(a - b) < e, a + ' vs ' + b);
function from(id, options = {}) {
  const f = new Flight(map(id), options);
  f.start();
  f._line = f._lineStart = f._latest = f._edge = 0;
  return f;
}

test('a ray, a helmet and a wingtip hit the arch at the rendered deck, face, crown and pier', () => {
  const w = map(0),
    [b] = w.spans,
    { x, y, z } = b,
    dy = b.top;
  const sweep = (from, to, r) => {
    const hit = { t: 2 };
    sweepSpans(w.spanHulls, ...from, ...to, r, hit);
    if (hit.t <= 1) close(Math.hypot(hit.nx, hit.ny, hit.nz), 1);
    return hit;
  };
  // At this particular oblique coordinate a zero-radius cast used to
  // tunnel through the deck due to cancellation in the edge discriminant.
  const rx = -107.888536053;
  const hit = sweep([rx, 2217, z], [rx, 2127, z], 0);
  close(2217 - 90 * hit.t, y + dy);
  close(hit.ny, 1);
  const under = sweep([x, y - 40, z], [x, y + 18, z], 0.19);
  close(y - 40 + 58 * under.t, y - 0.19, 0.002);
  assert.ok(under.ny < -0.99);
  for (const offset of [0, 81, -81]) {
    const u = x + offset;
    assert.equal(sweep([u, y - 8, z + 60], [u, y - 8, z - 60], 0.255).t, 2);
  }
  for (const u of [x + 40.5, x - 40.5]) {
    const impact = sweep([u, y - 90, z + 30], [u, y - 90, z - 30], 0.115);
    close(impact.t, (30 - b.depth / 2 - 0.115) / 60);
    assert.equal(impact.kind, 'bridge');
    assert.equal(impact.nz, 1);
  }
  const probe = { x, y: y - 3, n: -z, best: 1024 };
  nearSpans(w.spanHulls, probe);
  close(Math.sqrt(probe.best), 3, 0.01);
  const canopy = from(0);
  canopy.update(1.2);
  canopy.deploy();
  canopy.update(160);
  assert.equal(canopy.impact.part, 'canopy');
  assert.equal(canopy.impact.kind, 'bridge');
  assert.equal(canopy.passes, 0);
});

test('the packed formation for each site is exactly the validated free flight with all three objectives', () => {
  for (const { theme: id } of SITES) {
    const bytes = assets(id);
    const odd = new Uint8Array(bytes.byteLength + 3);
    odd.set(bytes, 1);
    const raw = decode(odd.subarray(1, 1 + bytes.byteLength), id);
    const { data, f } = record(id, raw);
    assert.deepEqual(raw.guide, data);
    assert.equal(marks(f), 7);
    assert.equal(f.passes, id === 6 ? 2 : 1);
    assert.equal(f.popEvents().filter((e) => e.type === 'pass').length, f.passes);
    assert.ok(f.bestPass >= f.passSpeed && f.passSpeed > 44);
    assert.ok(f.landing.error < 2);
    const g = from(id);
    g.update(7);
    assert.equal(guideAt(data, g, false, {}), null);
    const other = guideAt(data, g, true, {});
    assert.ok(other && other.opacity > 0.9);
    const smoke = smokeBank();
    assert.ok(smokePoints(data, other, smoke) > 0);
    assert.ok(smoke.every((p) => Number.isFinite(p.alpha + p.x + p.y + p.z)));
    g.update(130);
    assert.equal(g.passes, 0);
    assert.equal(marks(g), 0);
    assert.ok(g.landing?.onTarget);
  }
});

test('full vertical travel is attainable at every sensitivity and the two axes are continuous and bounded', () => {
  for (const sensitivity of [0.65, 1, 1.35]) {
    const out = {};
    let last = 0;
    for (let i = 0; i <= 200; i++) {
      const x = i / 200;
      assert.ok(axis(x, sensitivity) >= last);
      last = axis(x, sensitivity);
      thumbAxes(out, 0.13 * x, x, { sensitivity, assist: true });
      assert.ok(out.a ** 2 + out.b ** 2 <= 1 + 1e-12);
      if (x > 0.88) assert.ok(out.b > 0.98 && out.a < 0.01);
    }
    for (const sign of [-1, 1]) {
      thumbAxes(out, sign * 0.07, -sign, { sensitivity, assist: true });
      assert.ok(out.b * sign < -0.99);
      close(out.a, 0);
      thumbAxes(out, sign * 0.07, -sign, { sensitivity, assist: false });
      assert.ok(out.a * sign > 0.06);
    }
    const c = Object.assign(Object.create(Input.prototype), {
      keys: new Set(['KeyW']),
      options: { sensitivity },
      holdX: 0,
      holdY: 0,
      dx: 0,
      dy: 0,
      a: 0,
      b: 0,
      yaw: 0,
      pitch: 0,
      look: { x: 0, y: 0 },
      thumb: { style: {} },
      stick: { classList: { add() {}, remove() {} } },
    });
    for (let i = 0; i < 61; i++) c.poll(1 / 60);
    close(c.y, -1);
    c.keys.clear();
    c.poll(1 / 60);
    close(c.y, 0);
  }
});

test('approach hints work from a real quick start with mobile input drift and retain enough glide to land', () => {
  for (const { theme: id } of SITES) {
    for (const [sensitivity, delay, y, travel] of [
      [1, 0.25, 0.8, 0.17],
      [1.35, 0.25, 1, 0.32],
      [0.65, 0.16, 0.92, 0.11],
    ]) {
      const f = from(id),
        w = f.world,
        b = w.spans[0],
        opt = { assist: true, sensitivity },
        sample = {},
        input = {};
      while (f.z > b.z + 355 && f.time < 36) f.update(1 / 12);
      assert.ok(f.z - b.z > 347 && f.z - b.z <= 355);
      for (const [d, p, r] of approaches[id]) {
        assert.equal(nextMove(w, d - 0.42, sample).action, 'ready');
        assert.equal(nextMove(w, d, sample).action, 'up');
        assert.equal(nextMove(w, p, sample).action, 'down');
        assert.equal(nextMove(w, r, sample).action, 'release');
        assert.equal(nextMove(w, r + 1, sample), null);
        f.update(d + delay - f.time);
        while (f.time < r + delay && !f.impact) {
          const t = f.time - delay;
          const deflect =
            t < p ? -Math.min(1, Math.max(0, (t - d) / travel)) : -1 + 2 * Math.min(1, (t - p) / travel);
          thumbAxes(input, 0.09, y * deflect, opt);
          f.update(1 / 60, input.a, input.b);
        }
      }
      f.update(120);
      const info = id + ' @ ' + sensitivity;
      assert.equal(f.passes, approaches[id].length, info);
      assert.equal(f.impact, null, info);
      assert.ok(f.landing?.onTarget, info);
      const deploy = f.popEvents().find((e) => e.type === 'deploy');
      assert.ok(deploy.auto && deploy.altitude >= 86 && deploy.altitude <= 170.01);
    }
  }
});

test('touchdown ring predicts the neutral game canopy without affecting the live trajectory', () => {
  for (const { theme: id } of SITES) {
    const f = from(id, { autoDeploy: false }),
      ring = {};
    for (const [d, p, r] of approaches[id]) {
      f.update(d + 0.25 - f.time);
      f.update(p - d, 0, -1);
      f.update(r - p, 0, 1);
    }
    assert.ok(!forecast(f, ring));
    for (let i = 0; i < 1000 && !f.impact && !inWindow(f); i++) f.update(0.1);
    assert.ok(inWindow(f), 'manual reminder ' + id);
    f.update(0.25);
    f.deploy();
    f.update(3.4);
    const wind = { ...f.wind },
      test = [f.vx, f.vy, f.vz, f.yaw, f.rollRate, f.time];
    assert.ok(forecast(f, ring));
    assert.deepEqual(f.wind, wind);
    assert.deepEqual([f.vx, f.vy, f.vz, f.yaw, f.rollRate, f.time], test);
    f.update(65);
    assert.ok(f.landing?.onTarget);
    close(f.landing.error, ring.error, 3);
    assert.ok(Math.hypot(f.x - ring.x, f.z - ring.z) < 3);
  }
});

test('rewind restores contact rays, proximity sensors and the flight state, leaving no stale pass in a branch', () => {
  const f = from(0),
    trace = new Trace(),
    rec = new Recovery();
  const step = (y = 0) => {
    f.update(1 / 60, 0, y);
    observeLine(f);
    rec.capture(f);
    trace.push(f);
  };
  const input = () => (f.time >= 23.99 && f.time < 26.19 ? -1 : f.time >= 26.19 && f.time < 27.69 ? 1 : 0);
  for (let i = 0; i < 31 * 60; i++) step(input());
  assert.equal(f.passes, 1);
  const a = [f.x, f.y, f.z, f.time, f.v, f.passTime, f.nearDistance, f.closestDistance, f.maxSpeed];
  assert.equal(trace.sample(f.passTime - 0.04).passes, 0);
  assert.equal(trace.sample(f.passTime + 0.04).passes, 1);
  assert.ok(rec.buffer.length <= 1 + 31 * 4);
  const back = rec.restore(f, trace);
  assert.ok(back > 5.9 && back < 8.99);
  assert.equal(f.passMask, 0);
  assert.equal(f.passes, 0);
  assert.equal(trace.sample(31).passes, 0);
  assert.equal(f.time, trace.duration);
  while (f.time < 30.999 && !f.impact) step(input());
  assert.deepEqual([f.x, f.y, f.z, f.time, f.v, f.passTime, f.nearDistance, f.closestDistance, f.maxSpeed], a);
  assert.ok(rec.restore(f, trace) > 5);
  assert.ok(rec.restore(f, trace) > 5);
  f.update(132);
  assert.equal(f.passes, 0);
  assert.ok(f.landing?.onTarget);
  trace.push(f, true);
  assert.equal(trace.sample(trace.duration).passes, 0);
  assert.equal(rec.find(f), -1);
});

test('crash and recovery count as one jump, achievements require landing and the perfect set requires a single flight', (t) => {
  const prev = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const records = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k) => records.get(k) ?? null, setItem: (k, v) => records.set(k, v) },
  });
  t.after(() => {
    if (prev) Object.defineProperty(globalThis, 'localStorage', prev);
    else delete globalThis.localStorage;
  });
  const f = from(0);
  f.passes = 1;
  f.bestPass = 47;
  f.passSpeed = 47;
  f.nearDistance = goal(0) + 10;
  f.impact = { kind: 'rock' };
  logFlight(0, f);
  assert.equal(storeMarks(f).added, 0);
  assert.equal(personal(0).mask, 0);
  f.impact = null;
  f.landing = { error: 30, vertical: 3.5 };
  logFlight(0, f, true);
  assert.equal(storeMarks(f).added, 3);
  assert.equal(siteLog(0).jumps, 1);
  assert.equal(siteLog(0).landings, 1);
  f.nearDistance = 0;
  f.passes = 0;
  f.landing.error = 25;
  f.landing.vertical = 4.5;
  assert.ok(accuracy(f));
  assert.equal(storeMarks(f).added, 4);
  assert.equal(count(personal(0).mask), 3);
  assert.equal(personal(0).perfect, false);
  f.passes = 1;
  f.nearDistance = goal(0);
  storeMarks(f);
  assert.ok(personal(0).perfect);
  assert.equal(personal(0).speed, 47);
  assert.equal(personal(1).mask, 0);
});

test('city rooftop and side gaps use the exact collidable floor plates', () => {
  const w = map(3);
  const tower = w.contacts.sites.find((o) => o.type === HOUSE && o.z === -2146 && o.x === -56 && o.h > 250);
  assert.ok(tower);
  const { x, y, z, h, w: half } = tower;
  for (const side of [-1, 1]) {
    const q = { best: 1024, x: x + side * (half + 4), n: -z, y: y + h - 24 };
    w.contacts.nearTower(q);
    close(Math.sqrt(q.best), 4);
    close(q.east, -side * 4);
    const hit = {};
    assert.ok(w.sweep(q.x, q.y, z, x, q.y, z, 0.2, hit));
    assert.equal(hit.kind, 'building');
    close(hit.t, (4 - 0.2) / (half + 4));
  }
  const roof = { best: 1024, x: x + half * 0.85, n: -z, y: y + h + 5 };
  w.contacts.nearTower(roof);
  close(Math.sqrt(roof.best), 5);
});

test('drifting flecks use reproducible world positions and disappear when motion is disabled', () => {
  const f = from(7);
  f.update(31);
  const cam = { x: f.x, y: f.y, z: f.z, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: -1, focal: 0.56 };
  const field = new Spindrift(7);
  const n = field.sample(f, cam, f.time, 390, 844);
  assert.ok(n >= 7 && n <= field.points.length);
  const first = field.points.slice(0, n);
  assert.ok(Array.from(first).every(Number.isFinite));
  assert.equal(field.sample(f, cam, 0, 390, 844), 0);
  field.sample(f, cam, f.time + 2, 390, 844);
  field.sample(f, cam, f.time, 390, 844);
  assert.deepEqual(field.points.slice(0, n), first);
});

test('an optional half-stick turn reaches the side of the terrain and lands at all eight sites', () => {
  for (const { theme: id } of SITES) {
    const f = from(id),
      input = { left: null, x: 0, y: 0 };
    const cue = new BankCue(),
      r = routes[id],
      labels = new Set();
    for (const [d, p, end] of approaches[id]) {
      f.update(d + 0.25 - f.time);
      f.update(p - d, 0, -1);
      f.update(end - p, 0, 1);
    }
    f.update(r.mark - 1.9 - f.time);
    const skipped = new BankCue();
    assert.equal(f.passes, approaches[id].length);
    let press = Infinity,
      release = Infinity,
      wall = Infinity;
    const dt = 1 / 60;
    while (f.time < r.tgt + 2 && !f.impact && !f.landing) {
      const label = cue.update(f, input);
      if (label) labels.add(label);
      if (label === (r.side < 0 ? 'left' : 'right')) press = Math.min(press, f.time + 0.25);
      if (label === 'release') release = Math.min(release, f.time + 0.25);
      const held = f.time + 1e-7 >= press && f.time + 1e-7 < release;
      input.left = held ? 99 : null;
      thumbAxes(input, held ? r.side * 0.5 * Math.min(1, (f.time + dt - press) / 0.12) : 0, 0, {
        assist: true,
        sensitivity: 1,
      });
      input.x = input.a;
      assert.equal(skipped.update(f, { ...input, y: 1 }), '');
      f.update(dt, input.x);
      if (Math.abs(f.time - r.tgt) < 2 && Math.abs(f.terrainSide) > 0.58) wall = Math.min(wall, f.terrainDistance);
    }
    assert.deepEqual([...labels], ['bank', r.side < 0 ? 'left' : 'right', 'release'], String(id));
    assert.ok(wall < 10 && wall > 1.5, id + ' wall ' + wall);
    f.update(120);
    assert.ok(f.wallGap <= wall + 0.1 && f.wallTime > f.passTime, 'site ' + id + ' gap ' + f.wallGap);
    assert.ok(f.popEvents().some((e) => e.type === 'line' && e.gap === f.wallGap));
    assert.equal(f.impact, null, 'site ' + id);
    assert.ok(f.landing?.onTarget, 'site ' + id);
  }
});

test('best proximity reference stores the player path and time-matched distance, even after branching', (t) => {
  const prev = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const records = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k) => records.get(k) ?? null, setItem: (k, v) => records.set(k, v) },
  });
  t.after(() => {
    if (prev) Object.defineProperty(globalThis, 'localStorage', prev);
    else delete globalThis.localStorage;
  });
  const f = from(6),
    trace = new Trace(),
    rec = new Recovery();
  trace.push(f, true);
  for (const [d, p, end] of approaches[6]) {
    while (f.time < end + 0.25 && !f.impact) {
      const at = f.time - 0.25;
      f.update(1 / 30, 0, at < d ? 0 : at < p ? -1 : 1);
      trace.push(f);
      rec.capture(f);
    }
  }
  assert.equal(recordGhost(f, trace, null), null);
  while (f.time < 41 && !f.impact) {
    f.update(1 / 30);
    trace.push(f);
    rec.capture(f);
  }
  assert.ok(rec.restore(f, trace) > 4);
  while (f.time < 150 && !f.impact && !f.landing) {
    f.update(1 / 24);
    trace.push(f);
  }
  trace.push(f, true);
  assert.ok(f.landing && f.nearDistance > 0);
  const first = recordGhost(f, trace, null);
  assert.ok(first?.saved);
  const best = loadGhost(6);
  assert.deepEqual(best, first);
  assert.equal(loadGhost(5), null);
  assert.equal(recordGhost(f, trace, best), null);
  assert.equal(recordGhost(f, trace, { near: best.near + 5 }), null);
  close(ghostDistance(best, -6), 0);
  close(ghostDistance(best, 200), f.nearDistance, 0.006);
  for (const sec of [4, 17, 32, 45, 50]) {
    const p = trace.sample(sec),
      old = guideAt(best.course, p, true, {});
    const expected = trace.sample(sec + 0.48);
    assert.ok(old);
    for (const field of ['x', 'y', 'z']) close(old[field], expected[field], 0.09);
    close(ghostDistance(best, sec), p.nearDistance, 0.006);
  }
  const key = [...records.keys()][0];
  records.set(key, JSON.stringify({ near: first.near, data: 'INVALID!' }));
  assert.equal(loadGhost(6), null);
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw Error('unavailable');
    },
  });
  assert.equal(recordGhost(f, trace, null)?.saved, false);
  assert.equal(loadGhost(6), null);
});

test('taking control of a finished replay preserves the selected physical state and replaces the future', () => {
  const f = from(6),
    trace = new Trace(),
    rec = new Recovery();
  const step = () => {
    f.update(1 / 30);
    rec.capture(f);
    trace.push(f);
    f.popEvents();
  };
  rec.capture(f);
  trace.push(f, true);
  while (f.time < 150 && !f.impact && !f.landing) step();
  assert.ok(f.landing);
  const landedTime = f.time;
  const touchdown = { ...f.landing };
  const score = f.nearDistance;
  assert.equal(rec.find(f), -1);
  assert.equal(rec.at(f, -1), -1);
  assert.equal(rec.at(f, NaN), -1);
  assert.equal(rec.at(f, f.airTime + 1.3), -1);
  assert.equal(rec.at(f, f.time + 1), -1);
  assert.ok(rec.at(f, f.time - 2) > 0);
  const when = 12.13;
  const oldTime = trace.duration;
  const at = rec.at(f, when);
  assert.ok(at > 0);
  const t = rec.buffer[at].state.time;
  assert.ok(t <= when && t > when - 0.26);
  assert.ok(rec.restore(f, trace, when, true) > 30);
  assert.ok(!f.landing && !f.impact && f.phase === 'flight');
  assert.equal(trace.duration, t);
  assert.equal(rec.at(f, oldTime), -1);
  assert.equal(trace.sample(oldTime).phase, 'flight');
  while (f.time < 150 && !f.landing && !f.impact) step();
  assert.deepEqual(touchdown, f.landing);
  assert.equal(landedTime, f.time);
  assert.equal(score, f.nearDistance);
  // Cover wraparound independently of any particular map's descent time.
  const duration = f.time;
  f.landing = null;
  f.phase = 'flight';
  for (let i = 0; i < 920; i++) {
    f.time = duration + 0.25 * i;
    rec.capture(f);
  }
  assert.equal(rec.buffer.length, 720);
  assert.equal(rec.at(f, duration + 1), -1);
  assert.ok(rec.at(f, f.time - 47.6) > 0);
});

test('a bank on each side of Bellua earns the proximity goal, or skip the first and keep the right turn', () => {
  for (const [skip, sensitivity, hz] of [
    [false, 0.65, 60],
    [false, 1, 60],
    [true, 1, 60],
    [false, 1.35, 30],
    [false, 1.35, 120],
  ]) {
    const f = from(0);
    const [[d, p, end]] = approaches[0];
    f.update(d + 0.25);
    f.update(p - d, 0, -1);
    f.update(end - p, 0, 1);
    f.update(33 - f.time);
    const c = { touched: true, options: { assist: true, sensitivity }, left: null, x: 0, y: 0 },
      cue = new BankCue(),
      turns = [];
    const dt = 1 / hz;
    let previous = '',
      target = 0,
      change = Infinity,
      axis = 0,
      travel = 0,
      left = 32,
      right = 32;
    while (f.time < 53 && !f.impact) {
      const label = cue.update(f, c);
      if (previous !== label) {
        if (label === 'left' || label === 'right' || label === 'release') {
          turns.push(label);
          if (label !== 'left' || !skip) {
            target = label === 'left' ? -0.5 : label === 'right' ? 0.5 : 0;
            change = f.time + 0.25;
          }
        }
        previous = label;
      }
      if (f.time + 1e-7 >= change) {
        axis = target;
        travel = 0;
        change = Infinity;
      }
      travel += dt;
      c.left = axis ? 77 : null;
      thumbAxes(c, axis * Math.min(1, travel / 0.12), 0, c.options);
      c.x = c.a;
      f.update(dt, c.x);
      if (f.time > 40 && f.time < 44 && f.terrainSide < -0.58) left = Math.min(left, f.terrainDistance);
      if (f.time > 48 && f.terrainSide > 0.58) right = Math.min(right, f.terrainDistance);
    }
    assert.deepEqual(turns, skip ? ['left', 'right', 'release'] : ['left', 'release', 'right', 'release']);
    if (!skip) assert.ok(left < 10 && left > 1.5, 'left gap ' + left);
    assert.ok(right < 10 && right > 1.5, 'right gap ' + right);
    f.update(120);
    assert.ok(f.landing?.onTarget && f.passes === 1);
    if (!skip) assert.ok(f.nearDistance >= goal(0), 'expected both sides to reach 420 m, reached ' + f.nearDistance);
  }
});
