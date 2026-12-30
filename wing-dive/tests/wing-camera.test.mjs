import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rng, lerp } from '../src/math.js';
import { FlightWorld } from '../src/flight/world.js';
import { Flight } from '../src/flight/physics.js';
import { Chase, project } from '../src/flight/lens.js';
import { cursor } from '../src/flight/aim.js';
import { driveWing } from './wing-drive.mjs';

const screens = [
  [390, 844],
  [854, 390],
  [1280, 720],
  [3440, 1440],
];
const orbit = { quarter: true, motion: true };
const chase = { quarter: false, first: false, motion: true };

function airborne(theme = 0) {
  const j = new Flight(new FlightWorld(theme));
  j.start();
  for (let i = 0; i < 214; i++) j.update(1 / 60);
  return j;
}

function frame(c, j, w, h, config = orbit, dt = 1 / 60) {
  return c.advance(j, dt, w, h, config, j.popEvents());
}

function intersects(w, p, c) {
  const start = Math.min(p.s, -c.z),
    end = Math.max(p.s, -c.z);
  for (let n = 1; n <= 6; n++) {
    const u = n / 6;
    const x = lerp(p.x, c.x, u),
      y = lerp(p.y, c.y, u),
      s = lerp(p.s, -c.z, u);
    if (w.ground(x, s) > y) return 'terrain';
    if (Math.abs(w.center(s) - x) > w.bound(s)) return 'outer wall';
    for (const b of w.spans) {
      if (b.s - b.d / 2 > end) break;
      if (b.s + b.d / 2 < start || Math.abs(b.s - s) > b.d * 0.5) continue;
      if (y >= w.underside(b, x) && y <= w.crown(b, x)) return b.kind;
    }
    for (const b of w.solids) {
      if (b.s - b.d / 2 > end) break;
      if (b.s + b.d / 2 < start || y > b.y) continue;
      const dx = ((x - b.x) * 2) / b.w,
        dz = ((s - b.s) * 2) / b.d;
      if (b.kind === 'spire' ? dx * dx + dz * dz < w.spireScale(b, y) ** 2 : Math.max(Math.abs(dx), Math.abs(dz)) < 1)
        return b.kind;
    }
  }
  return null;
}

test('a high diagonal view frames the athlete below and left of the flight path on phones and desktops', () => {
  for (const [w, h] of screens) {
    const j = airborne(),
      p = j.me,
      c = new Chase();
    const { cam, pilot } = frame(c, j, w, h);
    const body = project(cam, p.x, p.y, -p.s, w, h);
    const aim = cursor(cam, j.ahead(), w, h);
    const gate = j.world.gates[j.nextGate];
    const next = project(cam, gate.x, gate.y, -gate.s, w, h);
    assert.ok(cam.quarter && !cam.first && !pilot.head);
    assert.ok(cam.x > p.x + 1 && cam.y > p.y + 4 && cam.z > -p.s + 1);
    assert.ok(body.x > w * 0.28 && body.x < w * 0.41);
    assert.ok(body.y > h * 0.59 && body.y < h * 0.72);
    assert.ok(aim.x > w * 0.52 && aim.x < w * 0.8 && aim.y > h * 0.2 && aim.y < h * 0.46 && aim.d > 0);
    assert.ok(next.x > body.x && next.x < w && next.y > 0 && next.y < body.y);
    assert.equal(intersects(j.world, p, cam), null);
  }
});

test('camera changes preserve aim and pilot pose, helmet priority and reduced-motion cuts', () => {
  const j = airborne(),
    c = new Chase();
  const eye = frame(c, j, 390, 844, chase).cam;
  const p = { ...j.me };
  let prev = cursor(eye, j.ahead(), 390, 844);
  assert.ok(!eye.quarter && !eye.first);
  for (const config of [orbit, chase]) {
    let last = eye.qMix;
    for (let i = 0; i < 51; i++) {
      const { cam } = frame(c, j, 390, 844, config);
      const aim = cursor(cam, j.ahead(), 390, 844);
      assert.equal(cam.quarter, config.quarter);
      assert.ok(config.quarter ? cam.qMix >= last : cam.qMix <= last);
      assert.ok(Math.abs(cam.qMix - last) < 0.2);
      assert.ok(Math.hypot(prev.x - aim.x, prev.y - aim.y) < 42);
      assert.equal(intersects(j.world, p, cam), null);
      prev = aim;
      last = cam.qMix;
    }
    assert.equal(last, +config.quarter);
  }
  const helmet = frame(c, j, 390, 844, { ...orbit, first: true });
  assert.ok(helmet.pilot.head && helmet.cam.first && !helmet.cam.quarter);
  const overhead = frame(c, j, 390, 844, { ...orbit, motion: false });
  assert.equal(overhead.cam.qMix, 1);
  assert.ok(!overhead.pilot.head);
  assert.equal(frame(c, j, 390, 844, { ...chase, motion: false }).cam.qMix, 0);
  assert.deepEqual(j.me, p);
});

test('a nearby roof, wall or rock draws the quarter camera in, then releases it smoothly', () => {
  for (const kind of ['bridge', 'arch', 'tower', 'spire', 'cliff']) {
    const j = airborne(),
      p = j.me,
      w = j.world,
      c = new Chase();
    const { cam } = frame(c, j, 1280, 720);
    const open = cam.distance;
    const x = lerp(p.x, cam.x, 0.77),
      s = lerp(p.s, -cam.z, 0.77),
      y = lerp(p.y, cam.y, 0.77);
    const ground = w.ground.bind(w);
    w.spans = [];
    w.solids = [];
    if (kind === 'tower' || kind === 'spire') {
      w.solids = [{ id: 0, kind, s, x, y: y + 8, h: 13, w: 3, d: 3 }];
    } else if (kind === 'cliff') {
      w.ground = (a, b) => (a > x - 1 ? y + 8 : ground(a, b));
    } else {
      w.spans = [{ id: 0, kind, s, x, y, h: 9, d: 10, w: 32, u: 4, extent: 75 }];
    }
    assert.ok(intersects(w, p, cam), kind);
    frame(c, j, 1280, 720);
    assert.equal(intersects(w, p, cam), null, kind);
    const compressed = cam.distance;
    assert.ok(compressed < open * 0.9 && compressed > 0, kind);
    w.spans = [];
    w.solids = [];
    w.ground = ground;
    frame(c, j, 1280, 720);
    assert.ok(cam.distance > compressed && cam.distance < open);
    for (let n = 0; n < 40; n++) frame(c, j, 1280, 720);
    assert.ok(cam.distance > open * 0.99);
  }
});

test('quarter sightline stays clear through the low route and hard banks on each course', () => {
  let frames = 0,
    compressed = 0,
    swaps = 0;
  for (let theme = 0; theme < 8; theme++) {
    for (const scripted of [true, false]) {
      const world = new FlightWorld(theme),
        j = new Flight(world),
        c = new Chase();
      const rand = rng(71 + theme * 177);
      j.start();
      let x = 0,
        y = 0;
      for (let i = 0; i < 30 * 152 && !j.done; i++) {
        if (scripted) [x, y] = driveWing(j, true, true, true);
        else if (i % 13 === 0) {
          x = rand() > 0.3 ? 1 : -1;
          y = rand() * 1.5 - 0.6;
          if (rand() < 0.45) j.boost();
          if (rand() < 0.25) j.roll(x);
        }
        j.update(1 / 30, x, y);
        const [width, height] = screens[+!scripted];
        const camera = scripted && i % 90 < 12 ? chase : orbit;
        const { cam } = frame(c, j, width, height, camera, 1 / 30);
        if (!cam.qMix) continue;
        if (cam.qMix < 1) swaps++;
        if (cam.arm < 0.98) compressed++;
        const obstruction = intersects(world, j.me, cam);
        if (obstruction) assert.fail('Camera in ' + obstruction + ' on ' + theme + ' at ' + j.me.s.toFixed(2));
        frames++;
      }
      assert.ok(j.done);
      if (scripted) assert.equal(j.crashes, 0);
    }
  }
  assert.ok(frames > 18000 && swaps > 500 && compressed > 100);
});
