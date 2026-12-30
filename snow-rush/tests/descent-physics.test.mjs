import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DescentWorld } from '../src/descent-world.js';
import { Descent } from '../src/descent-physics.js';

const worlds = Array.from({ length: 8 }, (_, i) => new DescentWorld(i));
const dt = 1 / 120;
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} differs from ${b}`);

function runUntil(j, reached, max = 600) {
  for (let i = 0; i < max && !reached(); i++) j.update(dt);
  assert.ok(reached(), `theme ${j.village.theme}, station ${j.me.s}, expected ${reached}`);
}

test('drawing the sling previews the real landing on three starting routes, without advancing play', () => {
  for (const v of worlds) {
    for (const power of [0.1, 0.5, 1]) {
      const routes = new Set();
      for (const direction of [-1, 0, 1]) {
        const j = new Descent(v),
          p = j.me;
        assert.equal(j.prediction, null);
        j.aim(power, direction);
        const q = { ...j.prediction };
        j.inputBoost();
        j.inputJump();
        j.update(0.25);
        assert.ok(p.s < 0);
        assert.equal(j.charge, 0.7);
        assert.equal(j.time, 0);
        assert.equal(j.score, 0);
        assert.equal(j.transfers, 0);
        assert.deepEqual(j.popEvents(), []);
        assert.ok(q.houseId > 0);
        routes.add(q.houseId);
        j.release(power, direction);
        j.release(0, 0);
        assert.deepEqual(j.popEvents(), [{ type: 'go', perfect: power >= 0.9 }]);
        assert.equal(j.prediction.houseId, q.houseId);
        runUntil(j, () => !p.air);
        assert.equal(p.houseId, q.houseId);
        near(p.s, q.s);
        near(p.x, q.x);
        near(p.y, q.y);
        near(j.time, q.t);
        assert.equal(j.prediction, null);
        if (p.kind === 'sail' || p.kind === 'awning') {
          runUntil(j, () => p.air > 0, 15);
          assert.equal(p.flight, 'bounce');
          assert.ok(p.vy > 7);
        }
      }
      assert.equal(routes.size, 3);
    }
  }
});

test('gravity and automatic transfers carry a neutral run through the entire town on every map', () => {
  const surfaces = new Set(),
    launches = new Set();
  for (const v of worlds) {
    const j = new Descent(v),
      p = j.me,
      seen = new Set();
    j.release(1);
    const initialHeight = p.y;
    let contacts = 0,
      finish = 0,
      earned = 0;
    for (let n = 0; n < 11000 && !j.done; n++) {
      const s = p.s;
      j.update(dt);
      assert.ok(p.s > s);
      assert.equal(p.z, -p.s);
      const floor = v.surface(p.x, p.z);
      assert.ok(p.y >= floor - 1e-5);
      if (!p.air) {
        near(p.y, floor);
        const h = v.houseAt(p.x, p.z);
        assert.equal(p.houseId, h?.id ?? null);
        assert.equal(p.kind, h?.kind ?? 'street');
        if (h) contacts++;
      }
      for (const e of j.popEvents()) {
        if (e.type === 'launch') launches.add(e.kind);
        if (e.type === 'roof') {
          assert.equal(seen.has(e.id), false);
          seen.add(e.id);
          surfaces.add(e.kind);
          assert.equal(v.houses[e.id].kind, e.kind);
          assert.equal(e.perfect, false);
          assert.equal(e.points, 80 + Math.min(9, e.combo - 1) * 10);
          earned += e.points;
        }
        if (e.type === 'crane') earned += 750;
        if (e.type === 'spark') earned += 25;
        if (e.type === 'finish') finish++;
      }
    }
    assert.equal(finish, 1);
    assert.ok(j.done && p.winner);
    assert.equal(j.progress, 1);
    assert.ok(initialHeight - p.y > 300);
    assert.ok(contacts > 1800);
    assert.ok(j.transfers >= 26);
    assert.equal(j.transfers, seen.size);
    assert.equal(j.score, earned);
    assert.ok(j.bestCombo >= 6);
    assert.ok(j.sparks >= 30);
    assert.ok(j.airTime > 13 && j.airTime < j.time * 0.8);
    assert.ok(j.time > 42 && j.time < 85);
    assert.ok(j.topSpeed >= 35 && j.topSpeed < 45);
    const time = j.time;
    for (let i = 0; i < 16; i++) {
      j.inputJump();
      j.inputBoost();
      j.update(0.125, 1, -1);
    }
    near(j.finishTime, 2);
    assert.equal(j.time, time);
    assert.equal(p.finish, time);
    assert.equal(j.score, earned);
    assert.equal(p.kind, 'street');
    assert.ok(p.v < 0.3);
    assert.deepEqual(j.popEvents(), []);
  }
  assert.deepEqual(
    surfaces,
    new Set(['roof', 'terrace', 'sail', 'awning', 'arch', 'bridge', 'glass', 'train', 'ramp']),
  );
  assert.deepEqual(launches, new Set(['ramp', 'bounce', 'vault']));
});

test('all 24 paper cranes can be reached on real trajectories with the stick alone', () => {
  for (const v of worlds) {
    const j = new Descent(v),
      p = j.me;
    j.release(1);
    assert.equal(v.cranes.length, 3);
    const collected = [];
    for (let n = 0; n < 12000 && !j.done; n++) {
      // Aim for a visible side route, then let go of the stick on exit.
      const q = v.cranes.find((q) => q.s >= p.s);
      const offset = q && q.x - v.center(q.s) - (p.x - v.center(p.s));
      const axis = q && q.s - p.s < 112 ? Math.max(-1, Math.min(1, offset * 0.22 - p.lateral * 0.017)) : 0;
      // Use the 120 Hz solver directly when a new input is issued every
      // tick, omitting only the renderer's ahead-of-time landing marker.
      j.step(axis, 0);
      for (const e of j.popEvents()) if (e.type === 'crane') collected.push(e.id);
    }
    assert.deepEqual(
      collected,
      v.cranes.map((q) => q.id),
      `route ${v.theme}`,
    );
    assert.equal(j.cranes, 7);
    assert.ok(v.cranes.every((q) => j.taken[q.id]));
    assert.equal(
      j.taken.reduce((s, t) => s + t, 0),
      j.sparks + 3,
    );
    assert.ok(j.done);
  }
});

test('manual gap jump, midair trick, precision landing and boost all have distinct rewards', () => {
  const j = new Descent(worlds[0]),
    p = j.me;
  j.release(1);
  runUntil(j, () => p.s >= 56);
  const score = j.score,
    charge = j.charge,
    speed = p.v;
  j.popEvents();
  assert.equal(p.kind, 'roof');
  j.inputJump();
  j.update(21 * dt);
  assert.ok(p.air && p.kickReady);
  assert.equal(p.flight, 'jump');
  const first = j.prediction.s;
  j.inputJump();
  j.update(dt);
  assert.equal(p.flight, 'kick');
  assert.equal(p.kickReady, false);
  assert.ok(j.prediction.s > first + 3);
  const landing = { ...j.prediction };
  j.inputJump();
  j.update(9 * dt);
  assert.ok(p.spin > 0);
  assert.equal(j.score, score);
  runUntil(j, () => !p.air);
  near(p.s, landing.s);
  const events = j.popEvents();
  const roof = events.find((e) => e.type === 'roof');
  assert.equal(events.filter((e) => e.type === 'jump').length, 2);
  assert.equal(events.filter((e) => e.type === 'trick').length, 1);
  assert.ok(roof.perfect && roof.transfer);
  assert.equal(j.perfects, 1);
  assert.equal(j.tricks, 1);
  assert.equal(j.score, score + roof.points + 180);
  assert.ok(j.charge > charge && p.v > speed);
  assert.equal(p.spin, 0);
  const before = j.charge;
  j.inputBoost();
  j.inputBoost();
  near(j.charge, before - 0.35);
  assert.ok(p.boost > 0);
  assert.equal(j.popEvents().length, 1);
  runUntil(j, () => !p.boost);
  assert.ok(j.topSpeed > 45);
  j.charge = 0.1;
  j.popEvents();
  j.inputBoost();
  assert.equal(p.boost, 0);
  assert.deepEqual(j.popEvents(), [{ type: 'low' }]);
});

test('continuous steering and tuck change flight, with identical physics at different frame rates', () => {
  function play(hz, axis, depth) {
    const j = new Descent(worlds[4]);
    j.release(0.78);
    for (let i = 0; i < hz * 4; i++) {
      if (i === hz) j.inputBoost();
      if (i === 2 * hz) j.inputJump();
      j.update(1 / hz, axis, depth);
    }
    return j;
  }
  const baseline = play(120, 0.27, -0.5);
  for (const hz of [15, 24, 30, 60, 90, 144]) {
    const j = play(hz, 0.27, -0.5);
    assert.deepEqual(j.me, baseline.me);
    assert.equal(j.charge, baseline.charge);
    assert.deepEqual(j.events, baseline.events);
    assert.equal(j.score, baseline.score);
  }
  const glide = play(30, 0.27, 1);
  assert.ok(glide.me.s < baseline.me.s - 5);
  const offset = (axis) => {
    const j = new Descent(worlds[0]);
    j.release(0.9);
    j.update(0.25, axis);
    j.update(0.25, axis);
    return j.me.x;
  };
  assert.ok(offset(1) > offset(0.5) + 1 && offset(0.5) > offset(0) + 1);
  near(offset(-1), -offset(1));
});

test('hard cuts, boosted jumps and wall glances stay above solid surfaces and preserve forward travel', () => {
  let impacts = 0,
    returns = 0;
  for (const v of worlds) {
    for (const jump of [false, true]) {
      const j = new Descent(v),
        p = j.me;
      j.release(1);
      for (let n = 0; n < 13000 && !j.done; n++) {
        if (jump && n % 97 === 0) j.inputJump();
        if (jump && n % 102 === 0) j.inputBoost();
        const s = p.s,
          x = p.x,
          y = p.y;
        j.step(jump ? Math.sin(1.23 * j.time) : n % 600 < 300 ? -1 : 1, jump || n % 290 >= 70 ? -1 : 1);
        assert.ok(p.s > s);
        assert.ok(p.v >= 15 && p.v <= 53);
        assert.ok(Math.abs(p.x - x) < 0.9 && Math.abs(p.y - y) < 0.65);
        assert.ok(Math.abs(p.x - v.center(p.s)) <= v.width(p.s));
        assert.ok(p.y >= v.surface(p.x, p.z) - 1e-5);
        assert.ok(Number.isFinite(p.pitch + p.roll + p.yaw));
        for (const e of j.popEvents()) {
          if (e.type === 'return') returns++;
          if (e.type === 'bump') {
            assert.ok(Math.abs(e.side) === 1 && e.strength > 0 && e.strength <= 1);
            impacts++;
          }
        }
      }
      assert.ok(j.done);
    }
  }
  assert.ok(impacts > 10 && returns > 10);
});

test('chaining boosts and tricks makes a faster, higher-scoring line than passive riding', () => {
  const totals = [0, 0];
  for (const v of worlds) {
    const [passive, active] = [new Descent(v), new Descent(v)];
    for (const [i, j] of [passive, active].entries()) {
      j.release(1);
      for (let n = 0; !j.done && n < 12000; n++) {
        if (i) {
          if (n % 138 === 0) j.inputBoost();
          if (n % 433 === 97 || n % 433 === 122) j.inputJump();
        }
        j.step(0, -i);
      }
      assert.ok(j.done);
      totals[i] += j.score;
    }
    assert.ok(active.events.some((e) => e.type === 'boost' && e.rush));
    assert.ok(active.tricks >= 5 && active.perfects >= 2);
    assert.ok(active.time < passive.time * 0.85);
    assert.ok(active.topSpeed >= 50);
  }
  assert.ok(totals[1] > totals[0]);
});
