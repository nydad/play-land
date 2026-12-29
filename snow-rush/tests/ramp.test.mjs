import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSE, rampY } from '../src/course.js';
import { Race } from '../src/race.js';
import { STEP } from '../src/recording.js';

function approach(id, remaining, speed, offset = 0) {
  const r = new Race(id, 0, false);
  r.started = true;
  r.time = 2;
  const c = r.course,
    p = r.me,
    ramp = c.ramps[0];
  const s = ramp.s - remaining,
    x = ramp.x + offset;
  Object.assign(p, {
    x,
    s,
    v: speed,
    deck: c.deck(s, x),
    onRamp: c.ramp(s, x),
    boost: speed > 61 ? 2 : 0,
    rush: speed > 61,
  });
  return { r, p, c, ramp };
}

const height = (p) => p.deck + p.y + p.onRamp;
const tick = (r, axis = 0) => {
  r.time += STEP;
  r.tickRider(r.me, axis, STEP);
};

test('jumping partway up a kicker starts from the actual slope on alpine and roof courses', () => {
  for (const id of [0, 3, 9, 10, 11]) {
    const { r, p } = approach(id, 4.4, 56);
    const h = height(p);
    assert.ok(p.onRamp > 0.72 && p.onRamp < 0.82);
    r.inputJump();
    tick(r);
    assert.ok(p.air > 0 && p.vy > 14);
    assert.ok(height(p) > h && height(p) - h < 0.14);
    assert.equal(p.deck + p.onRamp, 0);
    assert.equal(r.stats.jumps, 1);
  }
});

test('all routes launch at the lip once at both cruising and maximum speed', () => {
  for (let id = 0; id < COURSE.length; id++) {
    for (const speed of [29, 75]) {
      const { r, p, ramp, c } = approach(id, 11, speed);
      const top = c.deck(ramp.s, ramp.x) + rampY(1);
      for (let n = 0; n < 70 && !p.air; n++) {
        const h = height(p);
        tick(r);
        assert.ok(Math.abs(height(p) - h) < 0.33, 'course ' + id);
      }
      assert.ok(p.air > 0 && p.y >= top && p.y < top + 0.15);
      assert.ok(p.s >= ramp.s && p.s < ramp.s + 0.63);
      assert.equal(r.popEvents().filter((e) => e.type === 'launch').length, 1);
    }
  }
});

test('a descending tub lands on the ramp before it can sink into the deck', () => {
  for (const id of [0, 2, 4, 7, 11]) {
    const { r, p, c, ramp } = approach(id, 2.35, 45);
    const start = height(p);
    Object.assign(p, { deck: 0, onRamp: 0, y: start + 0.12, vy: -10, air: 0.62, hang: 0.87 });
    tick(r);
    assert.equal(p.air, 0);
    assert.equal(p.deck, c.deck(p.s, p.x));
    assert.equal(p.onRamp, c.ramp(p.s, p.x));
    assert.ok(height(p) >= start && height(p) < start + 0.18);
    let count = 0;
    while (p.s < ramp.s && count++ < 12) tick(r);
    assert.ok(p.air > 0 && p.vy > 12);
    const events = r.popEvents().map((e) => e.type);
    assert.equal(events.filter((e) => e === 'land').length, 1);
    assert.equal(events.filter((e) => e === 'launch').length, 1);
  }
});

test('late side entry slides along the kicker without an instant vertical lift', () => {
  for (const id of [0, 9]) {
    for (const side of [-1, 1]) {
      const { r, p, ramp } = approach(id, 0.7, 48);
      const edge = ramp.width / 2;
      p.x = ramp.x + side * (edge + 0.01);
      p.vx = -side * 17;
      p.onRamp = 0;
      const h = height(p);
      tick(r, -side);
      assert.ok((p.x - ramp.x) * side > edge);
      assert.ok(Math.abs(height(p) - h) < 0.1);
      assert.equal(p.air, 0);
      for (let i = 0; i < 7; i++) tick(r, -side);
      assert.ok(p.s > ramp.s);
      assert.equal(r.stats.jumps, 0);
    }
  }
});

test('a sideways jump above the incline can cross it and stay airborne', () => {
  const { r, p, ramp } = approach(3, 1.92, 47);
  const y = p.deck + 2.2;
  Object.assign(p, { x: ramp.x + ramp.width / 2 + 0.015, vx: -15, y, deck: 0, onRamp: 0, air: 0.45, vy: -1 });
  tick(r, -1);
  assert.ok(p.x < ramp.x + ramp.width / 2 && p.vx < 0);
  assert.ok(p.air > 0.45 && p.y < y && p.y > y - 0.03);
});

test('a glancing hit on a vent starts the fall over the ledge in the same tick', () => {
  const r = new Race(7, 29 * 83, false, 20829);
  r.time = 3.5;
  r.started = true;
  const p = r.me;
  Object.assign(p, {
    s: 192.926,
    x: -2.3368,
    v: 20,
    vx: -15.726,
    deck: 4.4,
    slideAt: 0,
    slideDir: -1,
    stun: 0.3033,
    hit: 0.6833,
  });
  r.tickRider(p, 0.2177, STEP);
  assert.ok(p.x < r.course.roof(p.s).lo);
  assert.equal(p.deck, 0);
  assert.ok(p.air > 0);
  assert.equal(p.y, 4.4);
  assert.equal(r.stats.drops, 1);
});
