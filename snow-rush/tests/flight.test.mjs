import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Race, canTrick } from '../src/race.js';
import { resolveContacts } from '../src/contact.js';
import { predictLanding } from '../src/flight.js';
import { COURSE } from '../src/course.js';
import { STEP } from '../src/recording.js';

function solo(id, s, x, speed = 44) {
  const race = new Race(id, 0, false),
    p = race.me,
    c = race.course;
  race.riders = [p];
  race.started = true;
  race.time = 1;
  // Isolate the flight arc from item acceleration and other competitors.
  c.items = [];
  const deck = c.deck(s, x);
  Object.assign(p, {
    s,
    x,
    v: speed,
    deck,
    onRamp: c.ramp(s, x),
    ridingRoof: deck > 1.15,
    boost: speed > 61 ? 2 : 0,
    rush: speed > 61,
  });
  return race;
}

function tick(r, axis = 0) {
  r.time += STEP;
  r.tickRider(r.me, axis, STEP);
}

test('neutral take-off hits the next roof at cruising and overdrive speeds on every city route', () => {
  const mark = {};
  for (const { id, city } of COURSE) {
    if (!city) continue;
    const c = new Race(id, 0, false).course;
    for (const lip of c.ramps)
      for (const speed of [30, 40, 55, 75]) {
        const r = solo(id, lip.s - 0.05, lip.x, speed),
          p = r.me;
        const msg = 'course ' + id + ' at ' + lip.s + ' m, ' + speed + ' m/s';
        const launchRoof = c.roof(lip.s);
        const target = c.roofs.find((roof) => roof.a > lip.s);
        assert.equal(predictLanding(c, p, mark), null);
        tick(r);
        assert.ok(canTrick(p), msg);
        const state = { ...p };
        assert.equal(predictLanding(c, p, mark), mark);
        assert.deepEqual(p, state, 'the preview cannot alter the recorded trajectory');
        let ticks = 0;
        while (p.air && ticks < 300) {
          tick(r);
          ticks++;
        }
        assert.equal(p.air, 0, msg);
        assert.equal(c.roof(p.s)?.idx, target.idx, msg);
        assert.equal(p.deck, c.deck(p.s, p.x), msg);
        assert.equal(r.stats.roofs, 1, msg);
        assert.equal(r.stats.transfers, launchRoof ? 1 : 0, msg);
        assert.ok(Math.abs(mark.s - p.s) < 0.85, msg);
        assert.ok(Math.abs(mark.x - p.x) < 0.12, msg);
        assert.ok(Math.abs(mark.t - ticks * STEP) < 0.016, msg);
        assert.equal(mark.deck, c.deck(mark.s, mark.x));
        assert.equal(mark.onRamp, c.ramp(mark.s, mark.x));
      }
  }
});

test('the same alley approach glides along the eave or jumps onto its pitched tiles', () => {
  const r = solo(3, 115, 4.3),
    p = r.me,
    c = r.course;
  p.vx = -18;
  for (let i = 0; i < 85; i++) {
    const oldX = p.x;
    tick(r, -1);
    assert.ok(p.x > c.roof(p.s).hi && Math.abs(oldX - p.x) < 0.25);
    assert.equal(p.deck + p.y, 0);
  }
  assert.ok(p.v > 38);
  assert.equal(r.stats.edges, 1);
  r.inputJump();
  tick(r);
  assert.ok(p.air && p.guide !== null);
  for (let i = 0; i < 180 && p.air; i++) tick(r);
  assert.equal(r.stats.roofs, 1);
  assert.equal(r.stats.transfers, 0);
  assert.ok(p.deck > 3 && p.deck < c.roof(p.s).h);
  const events = r.popEvents().map((e) => e.type);
  assert.deepEqual(events.slice(-2), ['roof', 'land']);
});

test('air steering can override launch guidance and choose the lower lane', () => {
  const r = solo(3, 66.9, -0.83, 47),
    p = r.me;
  tick(r);
  const high = predictLanding(r.course, p);
  assert.ok(high.deck > 1);
  for (let n = 0; n < 240 && p.air; n++) tick(r, 1);
  assert.equal(p.air, 0);
  assert.equal(p.deck, 0);
  assert.equal(r.stats.roofs, 0);
  assert.ok(p.x > high.x + 6);
  assert.equal(r.stats.returns, 0);
});

test('a rider can drop off an eave, but a shove from below cannot ride up its side', () => {
  const r = solo(3, 130, 2.8),
    p = r.me,
    c = r.course;
  const opponent = new Race(3, 0, false).riders[1];
  const surface = p.deck;
  Object.assign(opponent, { s: p.s, x: 1.5, v: 44, vx: 12, deck: c.deck(p.s, 1.5) });
  r.riders.push(opponent);
  resolveContacts(r, STEP);
  assert.ok(p.x > c.roof(p.s).hi && p.air);
  assert.equal(p.y, surface);
  assert.equal(r.stats.drops, 1);
  for (let n = 0; n < 140 && p.air; n++) tick(r, 0.6);
  assert.equal(p.deck, 0);
  assert.equal(r.stats.returns, 1);
  assert.deepEqual(
    r
      .popEvents()
      .map((e) => e.type)
      .filter((k) => ['return', 'land'].includes(k)),
    ['return', 'land'],
  );
  const edge = c.roof(p.s).hi;
  Object.assign(p, { x: edge + 0.03, vx: 0 });
  Object.assign(opponent, { s: p.s, x: p.x + 1.2, vx: -15, deck: 0 });
  resolveContacts(r, STEP);
  assert.ok(p.x > edge);
  assert.equal(p.deck + p.y, 0);
});

test('repeating a trick on the same roof never counts as another crossing', () => {
  const r = solo(3, 115, 0);
  r.inputJump();
  tick(r);
  for (let i = 0; i < 160 && r.me.air; i++) tick(r);
  assert.ok(r.me.deck > 3);
  assert.equal(r.stats.roofs, 0);
  assert.equal(r.stats.transfers, 0);
  assert.equal(r.stats.returns, 0);
});
