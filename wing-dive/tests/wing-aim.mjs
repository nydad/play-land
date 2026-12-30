// Run with node --test tests/wing-aim.mjs. This pilot aims at what the camera
// sees. It never reads flight angles, speed, future gate locations or an ideal
// line to steer. Only the scene visibility check touches collision geometry.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Chase, project } from '../src/flight/lens.js';
import { cursor } from '../src/flight/aim.js';
import { Flight } from '../src/flight/physics.js';
import { FlightWorld } from '../src/flight/world.js';
import { rng, clamp, lerp } from '../src/math.js';

const maps = Array.from({ length: 8 }, (_, i) => new FlightWorld(i));

// Estimate whether the centre of a ring is visible from this camera. Avoid
// targeting a ring obscured by a span, bank or tower in the foreground.
function blocked(world, cam, gate) {
  const start = -cam.z;
  const depth = gate.s - start;
  if (depth <= 0) return true;
  for (const b of world.solids) {
    if (b.s + b.d * 0.5 < start || b.s - b.d * 0.5 > gate.s) continue;
    for (const r of [-0.85, -0.45, 0, 0.45, 0.85]) {
      const t = (b.s + r * b.d * 0.5 - start) / depth;
      if (t < 0 || t > 1) continue;
      const x = lerp(cam.x, gate.x, t),
        y = lerp(cam.y, gate.y, t);
      if (y > b.y) continue;
      const dx = (2 * (x - b.x)) / b.w;
      if (b.kind === 'tower' ? Math.abs(dx) < 1 : dx * dx + r * r < world.spireScale(b, y) ** 2) return true;
    }
  }
  for (const b of world.spans) {
    if (b.s + b.d * 0.5 < start || b.s - b.d * 0.5 > gate.s) continue;
    for (const r of [-1, 0, 1]) {
      const t = (b.s + r * b.d * 0.5 - start) / depth;
      if (t < 0 || t > 1) continue;
      const x = lerp(cam.x, gate.x, t),
        y = lerp(cam.y, gate.y, t);
      if (y >= world.underside(b, x) && y <= world.crown(b, x)) return true;
    }
  }
  for (let i = 8; i < depth; i += 12) {
    const t = i / depth;
    if (lerp(cam.y, gate.y, t) < world.ground(lerp(cam.x, gate.x, t), start + i)) return true;
  }
  return false;
}

function fly(world, profile) {
  const { width, height, fps, keys, lag, interval, noise, tolerance, first, seed } = profile;
  const flight = new Flight(world),
    camera = new Chase(),
    rand = rng(seed + world.theme * 317);
  const config = { first, quarter: profile.quarter, motion: true };
  let x = 0,
    y = 0,
    release = 0,
    watch = 0,
    lastX = 0,
    lastY = 0;
  let sample = 0,
    visible = 0,
    hidden = 0,
    flips = 0,
    aim = 0;
  const queue = [];
  function pick(g, cam) {
    const p = project(cam, g.x, g.y, -g.s, width, height);
    p.bonus = g.bonus;
    p.hidden = blocked(world, cam, g);
    p.scale = g.r / Math.max(0.05, p.d);
    return p;
  }
  flight.start();
  for (let n = 0; n < 160 * fps && !flight.done; n++) {
    const now = n / fps;
    if (now >= release) x = y = 0;
    while (queue.length && queue[0].at <= now) {
      const item = queue.shift();
      x = item.x;
      y = item.y;
      release = now + item.duration;
      if (item.boost) flight.boost();
    }
    flight.update(1 / fps, x, y);
    const { cam } = camera.advance(flight, 1 / fps, width, height, config, flight.popEvents());
    if (now < watch || flight.recovering) continue;
    const gate = world.gates[flight.nextGate];
    if (!gate) continue;
    watch = now + interval * (0.76 + 0.48 * rand());
    const point = cursor(cam, flight.ahead(0.4), width, height);
    const unit = height * cam.focal;
    sample++;
    if (point.d > 0.1 && point.x >= 0 && point.x <= width && point.y >= 0 && point.y <= height) aim++;

    // Choose a line of sight at the fork. A gold ring is smaller, so
    // respond to it a little earlier. Release just before crossing.
    let target = pick(gate, cam);
    if (gate.low) {
      const alt = pick(gate.low, cam);
      const dist = (q) => Math.hypot(q.x - point.x, q.y - point.y);
      if (target.hidden || (!alt.hidden && dist(alt) < dist(target))) target = alt;
    }
    const radius = target.scale * unit;
    const onScreen =
      target.d > 1 &&
      target.x + radius > 0 &&
      target.x - radius < width &&
      target.y + radius > 0 &&
      target.y - radius < height;
    const steer = target.scale > 0.072 * (target.bonus ? 0.72 : 1) && target.scale < 0.46;
    if (steer) {
      if (!onScreen || target.hidden) {
        hidden++;
        continue;
      }
      visible++;
    }
    const dx = (target.x - point.x) / unit;
    const dy = (point.y - target.y) / unit;
    const deflect = (d) => {
      const err = d + noise * (rand() * 2 - 1);
      if (Math.abs(err) < tolerance) return 0;
      return keys ? Math.sign(err) : clamp(err * 5, -1, 1);
    };
    let tx = steer ? deflect(dx) : 0,
      ty = steer ? deflect(dy) : 0;
    if (!keys) {
      const norm = Math.max(1, Math.hypot(tx, ty));
      tx /= norm;
      ty /= norm;
    }
    if (tx * lastX < 0) flips++;
    if (ty * lastY < 0) flips++;
    lastX = tx;
    lastY = ty;
    // Keyboard taps are discrete and can overlap. The circular thumbstick
    // stays where it is until a subsequent measurement issues a new value.
    const duration = keys ? lerp(0.1, interval, clamp(Math.max(Math.abs(dx), Math.abs(dy)) * 5)) : Infinity;
    queue.push({ at: now + lag, duration, x: tx, y: ty, boost: now > 5 && rand() < 0.2 && flight.charge > 0.48 });
  }
  assert.ok(flight.done, 'pilot finished course ' + world.theme);
  return {
    gateRate: flight.passed / world.gates.length,
    crashes: flight.crashes,
    gold: flight.bonuses,
    score: flight.score,
    visibility: visible / (visible + hidden),
    reticle: aim / sample,
    reversals: flips / visible,
  };
}

const practiced = { lag: 0.09, interval: 0.2, noise: 0.012, tolerance: 0.05, seed: 57 };
const casual = { lag: 0.16, interval: 0.3, noise: 0.023, tolerance: 0.06, seed: 813 };
const devices = [
  { width: 390, height: 844, fps: 30 },
  { width: 854, height: 390, fps: 60 },
  { width: 1280, height: 720, fps: 60, keys: true },
  { width: 3840, height: 2160, fps: 144, keys: true },
  { width: 3440, height: 1440, fps: 90, keys: true, first: true },
  { width: 360, height: 800, fps: 45, first: true },
  { width: 390, height: 844, fps: 30, quarter: true },
  { width: 854, height: 390, fps: 60, quarter: true },
  { width: 1920, height: 1080, fps: 90, keys: true, quarter: true },
];

test('projected reticle matches impending impacts exactly and stays stable across viewport sizes', () => {
  for (const { width, height, first, quarter } of devices) {
    const j = new Flight(maps[0], { assist: false }),
      c = new Chase();
    j.start();
    let cam;
    for (let n = 0; n < 106; n++) {
      j.update(1 / 60, 0, -1);
      cam = c.advance(j, 1 / 60, width, height, { first, quarter, motion: true }, j.popEvents()).cam;
    }
    const q = j.ahead(0.4);
    const mark = cursor(cam, q, width, height);
    const impact = project(cam, q.x, q.y, -q.s, width, height);
    assert.ok(mark.danger && mark.kind === 'ground');
    assert.equal(mark.x, impact.x);
    assert.equal(mark.y, impact.y);
    assert.equal(mark.d, impact.d);
    assert.equal(cursor(cam, { ...q, danger: false, kind: null }, width, height, mark), mark);
    assert.equal(mark.kind, null);
    assert.ok(!mark.danger);
    if (!quarter) assert.ok(Math.abs(mark.y - height * 0.5) < Math.abs(impact.y - height * 0.5));
  }
});

test('steering reacts within 70 ms and repeated short taps change direction without snapping', () => {
  for (const { fps, keys } of devices) {
    const j = new Flight(maps[0]);
    j.start();
    for (let n = 0; n < fps * 3; n++) j.update(1 / fps);
    const input = keys ? 1 : 0.67;
    const tap = (seconds, x) => {
      for (let n = 0; n < Math.ceil(seconds * fps); n++) j.update(1 / fps, x);
    };
    tap(0.06, input);
    assert.ok(j.me.yaw > 0.018 && j.me.bank > 0.15);
    tap(0.12, input);
    const speed = j.me.vx;
    j.update(1 / fps, -input);
    assert.ok(j.me.vx > 0 && speed > 6);
    tap(0.22, -input);
    assert.ok(j.me.vx < -4 && j.me.bank < -0.3);
  }
});

test('projected steering across all courses, two reaction profiles, portrait, landscape, ultrawide and 4K', () => {
  const summary = [];
  for (const device of devices)
    for (const level of [practiced, casual]) {
      const runs = maps.map((w) => fly(w, { ...device, ...level }));
      const mean = (key) => runs.reduce((acc, row) => acc + row[key], 0) / runs.length;
      const pct = (key) => (100 * mean(key)).toFixed(1) + '%';
      const { width, height, keys, fps, first } = device;
      const label =
        (keys ? 'keys' : 'stick') +
        ' ' +
        width +
        'x' +
        height +
        ' ' +
        fps +
        'Hz' +
        (first ? ' helmet' : device.quarter ? ' quarter' : '');
      const slow = level === casual;
      summary.push({
        device: label,
        lag: level.lag * 1000,
        ring: pct('gateRate'),
        gold: mean('gold').toFixed(2),
        crashes: mean('crashes').toFixed(2),
        score: Math.round(mean('score')),
        visible: pct('visibility'),
        reticle: pct('reticle'),
        reversal: pct('reversals'),
      });
      assert.ok(mean('gateRate') > (slow ? 0.74 : 0.86), label + ' gate rate');
      assert.ok(mean('crashes') < (slow ? 2.5 : 1.5), label + ' crashes');
      assert.ok(mean('visibility') > 0.955 && mean('reticle') > 0.98, label + ' visibility');
      assert.ok(mean('reversals') < (keys ? 0.59 : 0.24), label + ' repeated overcorrections');
      assert.ok(Math.min(...runs.map((r) => r.gateRate)) > 0.5, label + ' complete course');
    }
  console.table(summary);
});
