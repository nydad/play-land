import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DescentWorld } from '../src/descent-world.js';
import { Descent } from '../src/descent-physics.js';
import { DescentLens } from '../src/descent-lens.js';
import { loadRuns, recordRun, digits, distance } from '../src/descent-records.js';
import { canEquip } from '../src/progression.js';
import { validTrail } from '../src/trails.js';

const routes = Array.from({ length: 8 }, (_, i) => new DescentWorld(i));
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} != ${b}`);

test('eight continuous descents have unique skylines, junctions and three alternate crane paths', () => {
  const signatures = new Set();
  const openings = new Set();
  for (const v of routes) {
    const id = v.theme;
    assert.ok(v.length > 1800 && v.length < 2200);
    assert.ok(v.goal.y < -340);
    near(v.surface(v.start.x, v.start.z), v.start.y);
    near(v.surface(v.goal.x, v.goal.z), v.goal.y);
    assert.equal(v.houses[0].id, v.start.houseId);
    signatures.add(v.sections.map((s) => s.name).join(','));
    openings.add(
      v.houses
        .filter((h) => h.a < 164 && h.lane)
        .map((h) => h.kind)
        .join(','),
    );
    assert.ok(v.houses.length >= 65);
    const kinds = new Set(v.houses.map((h) => h.kind));
    assert.ok(kinds.has('roof') && kinds.has('ramp') && kinds.size >= 7, 'varied structures ' + id);
    for (let s = 1; s <= v.length; s++) {
      const delta = v.ground(v.center(s), -s) - v.ground(v.center(s - 1), 1 - s);
      assert.ok(delta < -0.06 && delta > -0.4, 'continuous downhill ' + id + ' / ' + s);
    }
    assert.deepEqual(
      v.cranes.map((q) => q.index),
      [0, 1, 2],
    );
    for (const q of v.cranes) {
      assert.ok(Math.abs(q.x - v.center(q.s)) > 6);
      assert.equal(v.houses[q.houseId].lane, '*');
    }
    let prev = -Infinity;
    for (const q of v.pickups) {
      assert.ok(q.s >= prev);
      prev = q.s;
      assert.equal(v.houseAt(q.x, q.z)?.id, q.houseId);
      const gap = q.y - v.surface(q.x, q.z);
      assert.ok(gap > 1 && gap < 2);
    }
  }
  assert.equal(signatures.size, 8);
  assert.equal(openings.size, 8);
});

test('every edge stays above ground and adjacent deck footprints never overlap', () => {
  for (const v of routes) {
    for (const h of v.houses) {
      for (let s = h.a; s <= h.b; s += 0.5) {
        const c = v.deckX(h, s);
        assert.ok(Math.abs(c - v.center(s)) + h.w * 0.5 <= v.width(s));
        for (const x of [c - h.w * 0.5, c, c + h.w * 0.5]) {
          assert.ok(v.deckY(h, x, s) >= v.ground(x, -s));
          near(v.surface(x, -s), v.deckY(h, x, s));
        }
        for (const other of v.near(s)) {
          if (other.id >= h.id || s < other.a || s > other.b) continue;
          const gap = Math.abs(v.deckX(other, s) - c) - (other.w + h.w) * 0.5;
          assert.ok(gap > 0.45, 'insufficient gap at deck ' + h.id);
        }
      }
    }
  }
});

test('lens keeps the rider in view through changes of elevation, turns, boosts and hard landings', () => {
  for (const world of routes) {
    const j = new Descent(world);
    const motion = world.theme % 3 !== 2;
    const lens = new DescentLens(j, 390, 844, motion);
    j.aim(1);
    lens.tick(j, 1 / 30);
    const sling = lens.slingProjection(j);
    assert.ok(sling.left.x < sling.rider.x && sling.right.x > sling.rider.x);
    j.release(1);
    const r = j.me;
    let before = lens.pitch;
    for (let frame = 0; frame < 6000 && !j.done; frame++) {
      if (frame === 120) lens.resize(844, 390);
      if (frame === 650) lens.resize(320, 568);
      if (frame % 117 === 0) j.inputBoost();
      if (frame % 102 === 30 || frame % 102 === 46) j.inputJump();
      const dt = frame % 3 === 0 ? 1 / 60 : 1 / 30;
      j.update(dt, Math.sin(j.time * 1.5), -1);
      lens.tick(j, dt, j.popEvents());
      const rider = lens.project(r.x, r.y + 0.89, r.z);
      assert.ok(rider.visible && rider.y > lens.h * 0.48 && rider.y < lens.h * 0.78);
      assert.ok(rider.x > lens.w * 0.32 && rider.x < lens.w * 0.68);
      assert.ok(Math.abs(before - lens.pitch) < dt * 1.54, 'pitch spike ' + world.theme + ' at ' + r.s);
      assert.ok(lens.pitch < 1 && Math.abs(lens.roll) < 0.11);
      if (!motion) assert.equal(lens.roll, 0);
      before = lens.pitch;
      const focus = lens.project(lens.target.x, lens.target.y, lens.target.z);
      near(focus.x, lens.w * 0.5);
      near(focus.y, lens.h * 0.5);
    }
    assert.equal(j.done, true);
  }
});

test('score, fastest time and cranes persist independently without overwriting rescue or race progress', () => {
  const b = loadRuns({ theme: -1, routes: [{ time: Infinity, score: 1e11, runs: -1, combo: 0.3, cranes: 8 }] });
  assert.deepEqual(b, loadRuns());
  for (const village of routes) {
    const theme = village.theme;
    const save = (score, time, bestCombo, cranes) => recordRun(b, { village, score, time, bestCombo, cranes });
    assert.equal(save(1001, 66, 3, 2).first, true);
    const result = save(2901, 80, 1, 5);
    assert.ok(!result.first && result.score && !result.fast && result.reward);
    assert.equal(result.newCranes, 5);
    const fast = save(2001, 53.99, 10, 3);
    assert.ok(!fast.score && fast.fast && !fast.reward);
    assert.deepEqual(b.routes[theme], { score: 2901, time: 53.99, combo: 10, cranes: 7, runs: 3 });
    if (theme < 3) assert.ok(canEquip(theme + 1, 0, null, b));
    else assert.equal(validTrail(theme - 2, 0, null, b), theme - 2);
  }
  assert.deepEqual(loadRuns(JSON.parse(JSON.stringify(b))), b);
  assert.equal(digits(12345), '12,345');
  assert.equal(distance(1818), '1.82 km');
  assert.ok(!canEquip(1, 0, null, loadRuns()));
  assert.equal(validTrail(5, 0, null, loadRuns()), 0);
});
