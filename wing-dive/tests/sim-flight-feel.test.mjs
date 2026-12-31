import assert from 'node:assert/strict';
import test from 'node:test';
import { FlightCamera } from '../src/sim/camera.js';
import { Soundscape } from '../src/sim/audio.js';
import { solve, eyeAt } from '../src/sim/aviator-pose.js';
import { installContacts } from '../src/sim/settlement.js';

const world = { height: () => 0 };
const pilot = {
  phase: 'flight',
  time: 22,
  phaseTime: 20,
  x: 0,
  y: 135,
  z: -18,
  v: 50,
  vx: 0,
  vy: -16,
  vz: -47,
  airPath: -0.33,
  path: -0.328,
  pitch: -0.18,
  yaw: 0,
  bank: 0,
  rollRate: 0,
  g: 1,
  tuck: 0,
  flare: 0,
  opening: 0,
  clearance: 135,
  terrainDistance: 32,
  terrainSide: 0,
};

function frame(cam, f, first, dt = 0, motion = true, aspect = 16 / 9, site = world) {
  const eye = eyeAt(f, solve(f, f.time, {}), {});
  return { ...cam.follow(site, f, eye, dt, aspect, first, {}, f.time, motion) };
}

test('the lens opens at speed near a cliff even high above the floor and eases out independently of refresh rate', () => {
  for (const first of [true, false]) {
    for (const aspect of [16 / 9, 9 / 19.5]) {
      const cam = new FlightCamera();
      const high = frame(cam, pilot, first, 0, true, aspect);
      const rock = Object.freeze({ ...pilot, terrainDistance: 1.5, terrainSide: -1 });
      const start = frame(cam, rock, first, 1 / 60, true, aspect);
      const skim = frame(cam, rock, first, 0, true, aspect);
      const dive = frame(cam, { ...pilot, tuck: 0.9 }, first, 0, true, aspect);
      assert.ok(start.fov > high.fov && start.fov - high.fov < 0.9);
      assert.ok(skim.fov > high.fov + 5 && skim.fov < 107);
      assert.ok(dive.fov > high.fov + 2.5);
      const linger = frame(cam, pilot, first, 1 / 60, true, aspect);
      assert.ok(linger.fov > high.fov && linger.fov < dive.fov);
      const off = frame(cam, rock, first, 0, false, aspect);
      assert.equal(off.fov, frame(cam, pilot, first, 0, false, aspect).fov);
      const slow = frame(cam, { ...rock, v: 12 }, first, 0, true, aspect);
      assert.equal(slow.fov, frame(cam, { ...pilot, v: 12 }, first, 0, true, aspect).fov);
      const end = [];
      for (const hz of [30, 60, 120, 144]) {
        frame(cam, pilot, first, 0, true, aspect);
        for (let i = 0; i < hz / 2; i++) frame(cam, rock, first, 1 / hz, true, aspect);
        for (let i = 0; i < hz / 2; i++) frame(cam, pilot, first, 1 / hz, true, aspect);
        end.push(cam.frame.fov);
      }
      assert.ok(Math.max(...end) - Math.min(...end) < 1e-7);
    }
  }
});

test('motion off removes proximity shake and applies free-look angles without scaling', () => {
  for (const first of [true, false]) {
    const cam = new FlightCamera();
    const f = { ...pilot, bank: 0.31, terrainDistance: 2 };
    const base = frame(cam, f, first, 0, false);
    const eye = eyeAt(f, solve(f, f.time, {}), {});
    const look = { x: 0.31, y: -0.14 };
    for (let i = 0; i < 120; i++) {
      f.terrainDistance = i % 2 ? 1.1 : 32;
      const c = cam.follow(world, f, eye, 1 / 60, 16 / 9, first, look, i / 60, false);
      assert.equal(c.bank, base.bank);
      assert.equal(c.fov, base.fov);
      assert.equal(c.yaw, base.yaw + look.x);
      assert.equal(c.pitch, base.pitch + look.y);
    }
  }
});

test('bank response leads the turn, respects motion settings and has a steady helmet pivot', () => {
  for (const first of [true, false]) {
    const cam = new FlightCamera();
    const roll = { ...pilot, bank: 0.58, rollRate: 1.5, terrainDistance: 3 };
    const straight = frame(cam, { ...roll, bank: 0, rollRate: 0 }, first);
    const start = frame(cam, roll, first, 1 / 60);
    const full = frame(cam, roll, first);
    assert.ok(start.bank > 0 && start.bank < full.bank && full.bank < roll.bank);
    assert.ok(full.yaw > straight.yaw + 0.02);
    const quiet = frame(cam, roll, first, 0, false);
    assert.ok(Math.abs(quiet.bank) < Math.abs(full.bank));
    if (first) {
      const eye = eyeAt(roll, solve(roll, roll.time, {}), {});
      for (const k of ['x', 'y', 'z']) assert.equal(full[k], eye[k]);
    }
  }
  const sweep = (state) => solve({ ...pilot, ...state }, 22, {}).sweep;
  assert.ok(sweep({}) < 0.3);
  assert.ok(sweep({ tuck: 0.88 }) > 0.95);
  assert.ok(sweep({ tuck: 0.44, flare: 0.5 }) > 0.95);
  assert.equal(sweep({ phase: 'opening', phaseTime: 0.126, tuck: 1 }), 0);
});

test('the chase lens follows the pilot under a low vault without being yanked through the suit', () => {
  const site = { theme: 0, water: 0, height: () => 0 };
  installContacts(site, []);
  const b = site.spans[0];
  const path = -Math.atan(0.35);
  for (const aspect of [16 / 9, 9 / 19.5]) {
    const cam = new FlightCamera();
    let previous;
    for (let i = 0; i < 86; i++) {
      const d = 36 - (i * 47) / 60;
      const f = {
        ...pilot,
        x: b.x,
        z: b.z + b.depth * 0.5 + d,
        y: b.y - 0.54 + d * 0.35,
        vy: -47 * 0.35,
        terrainDistance: Math.min(32, Math.hypot(Math.max(0, d), 0.54 - d * 0.35)),
        path,
      };
      const lens = frame(cam, f, false, 1 / 60, true, aspect, site);
      assert.ok(cam.arm > 3);
      if (previous) assert.ok(Math.abs(cam.arm - previous) < 0.1);
      previous = cam.arm;
      assert.equal(site.sweep(f.x, f.y, f.z, lens.x, lens.y, lens.z, 0.15, {}), false);
    }
  }
});

test('pass reflections follow the opening, latch and record cues coalesce, and silent or inactive runs skip cues', () => {
  const s = new Soundscape(),
    shots = [];
  s.burst = (...args) => shots.push(args);
  s.ctx = { currentTime: 1 };
  s.noise = {};
  s.event({ type: 'pass' });
  assert.equal(shots.length, 0);
  s.active = true;
  s.event({ type: 'pass', side: -1 });
  assert.ok(shots.some((x) => x[7] < -0.5 && x[8] < 0.03));
  assert.ok(shots.some((x) => x[7] > 0.5 && x[8] > 0.03));
  assert.ok(shots.every((x) => x[1] > x[2] && x[5] < x[6]));
  shots.length = 0;
  s.event({ type: 'line' });
  const clicks = shots.length;
  assert.ok(clicks > 0);
  s.event({ type: 'line' });
  assert.equal(shots.length, clicks);
  s.event({ type: 'record' });
  const best = shots.length;
  assert.ok(best > clicks);
  s.ctx.currentTime++;
  s.event({ type: 'record' });
  assert.equal(shots.length, best);
  s.sound = false;
  for (const type of ['pass', 'line', 'record']) s.event({ type });
  assert.equal(shots.length, best);
  s.reset();
  s.sound = true;
  s.event({ type: 'record' });
  assert.equal(shots.length, 2 * best);
  s.dispose();
});

test('wall returns on both sides build up in the sandstone bore and clear again beyond it', async () => {
  const { sandstone } = await import('../src/sim/sandstone.js');
  const s = new Soundscape();
  const frame = { x: -14, y: 1520, z: -1400, yaw: 0, world: { height: () => 990 } };
  s.scan(frame);
  assert.equal(s.enclosed, 0);
  frame.world.sandstone = sandstone();
  s.scan(frame);
  assert.equal(s.enclosed, 1);
  assert.ok(s.left > 0.5 && s.right > 0.5);
  frame.z = -1515;
  s.scan(frame);
  assert.equal(s.enclosed + s.left + s.right, 0);
  s.dispose();
});
