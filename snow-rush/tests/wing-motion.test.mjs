import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FlightWorld } from '../src/flight/world.js';
import { Flight } from '../src/flight/physics.js';
import { Chase } from '../src/flight/lens.js';
import { Plume } from '../src/flight/effects.js';
import { driveWing } from './wing-drive.mjs';

function fly(response) {
  const j = new Flight(new FlightWorld(0), { response });
  j.start();
  for (let i = 0; i < 210; i++) j.update(1 / 60);
  return j;
}

test('visible wrists, trails and the swept contact model follow both sides of a bank and a roll', () => {
  const j = fly(),
    c = new Chase(),
    plume = new Plume();
  const config = { motion: true, first: false };
  for (let n = 0; n < 450; n++) {
    const step = 1 / 60;
    j.update(step, ...driveWing(j, true, true, true));
    const f = c.advance(j, step, 844, 390, config, j.popEvents());
    assert.equal(j.crashes, 0);
    plume.emit(f);
    const p = j.me;
    for (const [i, k, side] of [
      [0, 'left', -1],
      [1, 'right', 1],
    ]) {
      const q = f.pilot[k];
      const trail = plume.lines[i][0];
      assert.equal(q.x, trail.x);
      assert.equal(q.y, trail.y);
      assert.equal(q.z, trail.z);
      // Wind can flex each binding by up to 2.57 cm on boost.
      const delta = Math.hypot(
        q.x - p.x - p.rootX - side * p.tipX,
        q.y - p.y - p.rootY + side * p.tipY,
        q.z + p.s + p.rootS - side * p.tipZ,
      );
      assert.ok(delta < 0.026);
      assert.ok(Math.abs(q.x - p.x) < p.rx && Math.abs(q.y - p.y) < p.ry && Math.abs(q.z + p.s) < p.rs);
    }
  }
  assert.ok(j.rolls >= 2);
  j.crash('tower');
  const f = c.advance(j, 1 / 60, 844, 390, config, j.popEvents());
  plume.emit(f);
  assert.ok(f.recover && f.dash === 0 && f.wave === 0 && plume.lines.every((a) => !a.length));
});

test('stick response changes small movements without changing the forecast or full deflection authority', () => {
  const axes = ['fine', 'normal', 'quick'].map(fly);
  const k = 1 / 120;
  for (const f of axes) {
    f.update(k, 0.32, 0.11);
    const point = f.ahead(0.1);
    for (let n = 0; n < 12; n++) f.update(k, 0.32, 0.11);
    assert.ok(Math.hypot(point.x - f.me.x, point.s - f.me.s, point.y - f.me.y) < 0.18);
  }
  assert.ok(axes[0].me.bank < axes[1].me.bank && axes[1].me.bank < axes[2].me.bank);
  for (const f of axes) {
    for (let i = 0; i < 80; i++) f.update(k, 1, 0);
    assert.ok(f.turn > 0.981);
  }
});

test('a crash stops all velocity and distinguishes a water impact from a dry impact', () => {
  for (const theme of [0, 3]) {
    const w = new FlightWorld(theme),
      j = new Flight(w, { assist: false });
    j.start();
    const p = j.me;
    p.s = 400;
    p.x = w.river(p.s)?.x ?? w.center(p.s);
    p.y = w.ground(p.x, p.s) + 1;
    p.clearance = 1;
    p.pitch = -0.88;
    p.v = 92;
    j.update(0.08, 0, -1);
    const e = j.popEvents().find((e) => e.type === 'crash');
    assert.equal(e?.wet, theme === 0);
    assert.deepEqual([p.v, p.vx, p.vy, p.vs], [0, 0, 0, 0]);
    const s = p.s;
    j.update(0.15);
    assert.equal(p.s, s);
    assert.ok(j.recovering && !j.boost() && !j.roll(1));
    j.update(0.25);
    assert.ok(!j.recovering && p.v > 0 && p.s > s);
  }
});
