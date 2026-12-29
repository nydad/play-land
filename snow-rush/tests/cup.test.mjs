import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Race } from '../src/race.js';
import { Replay } from '../src/replay.js';
import { STEP } from '../src/recording.js';
import { readLine, saveLine } from '../src/ghost.js';
import { loadCups, scoreRound, cupCourse, rankAtFinish, SCORE } from '../src/tour.js';
import { MAP_ORDER, Course } from '../src/course.js';
import { drive } from './drive.mjs';
test('cup leg retries never accumulate twice, results persist and ties are broken by final sprint', () => {
  const cups = loadCups();
  assert.equal(cups.length, 4);
  assert.deepEqual(
    Array.from({ length: 12 }, (_, i) => cupCourse(Math.floor(i / 3), i % 3)),
    MAP_ORDER,
  );
  const win = { finishOrder: [0, 1, 2, 3, 4, 5] },
    place = { finishOrder: [1, 0, 3, 2, 4, 5] };
  const leg1 = scoreRound(cups[1], win);
  assert.deepEqual(leg1.next.points, SCORE);
  assert.deepEqual(cups[1].points, [0, 0, 0, 0, 0, 0]);
  const leg2 = scoreRound(leg1.next, place);
  assert.equal(leg2.result.points, 21);
  assert.equal(leg2.result.place, 2);
  assert.equal(leg2.result.round, 2);
  assert.deepEqual(leg2, scoreRound(leg1.next, place));
  cups[1] = leg2.next;
  assert.deepEqual(loadCups(JSON.parse(JSON.stringify(cups))), cups);
  const end = scoreRound(cups[1], win);
  assert.equal(end.result.round, 3);
  assert.equal(end.result.points, 33);
  assert.equal(end.result.place, 1);
  assert.equal(end.next.best, 1);
  assert.equal(end.next.round, 0);
  assert.equal(loadCups([{ round: 2, best: 0, points: [2, 4, 7, 2, 82, 3] }])[0].round, 0);
  assert.equal(loadCups([{ round: 2, best: 8, points: null }])[0].best, 0);
});
test('the elastic pull holds the clock, changes launch power and preserves the release vector', () => {
  const pass = (pressure, aim) => {
    const r = new Race(3, 125);
    r.aim(pressure, aim);
    r.update(4.21, 0);
    r.inputBoost();
    r.inputJump();
    assert.equal(r.tape.ticks, 0);
    assert.equal(r.tape.presses.length, 0);
    assert.equal(r.me.s, -4.2 * pressure);
    assert.equal(r.me.x, -1.4 * aim);
    r.release(pressure, aim);
    r.step(STEP, 0);
    const copy = new Replay(r);
    copy.seek(copy.duration);
    assert.deepEqual(r.riders, copy.race.riders);
    assert.equal(r.popEvents().find((e) => e.type === 'go').perfect, pressure >= 0.9);
    return r;
  };
  const l = pass(1, -1),
    r = pass(1, 1),
    slow = pass(0.2, 0);
  assert.ok(l.me.vx < 0 && r.me.vx > 0);
  assert.ok(r.me.v > 2 * slow.me.v);
  assert.ok(r.me.v * 3.6 > 180);
});
test('a street launch reaches the first roof and crosses to the next before the runout', () => {
  const race = new Race(3);
  race.release(1, 0);
  const p = race.me,
    c = race.course;
  assert.equal(p.deck, 0);
  const seen = [];
  for (let i = 0; i < 1300 && p.s <= c.roofs[1].b + 5; i++) {
    race.step(STEP, drive(race));
    if (!p.air) assert.ok(Math.abs(p.deck - c.deck(p.s, p.x)) < 0.001);
    for (const event of race.popEvents()) {
      if (event.type === 'roof') seen.push(event.transfer ? 'transfer' : 'roof');
      if (event.type === 'return') seen.push('street');
    }
  }
  assert.deepEqual(seen, ['roof', 'transfer', 'street']);
  assert.equal(race.stats.roofs, 2);
  assert.equal(race.stats.transfers, 1);
  assert.equal(race.stats.returns, 1);
  assert.ok(race.stats.airtime > 1.5);
  assert.equal(p.deck, 0);
});
test('each full pull run has a valid ghost and a seekable replay that resolves the same finish order', () => {
  for (const id of MAP_ORDER) {
    const r = new Race(id, 14);
    r.release(1, -0.26);
    for (let frame = 0; frame < 3200 && !r.done; frame++) {
      r.update(1 / 30, drive(r));
      r.popEvents();
    }
    assert.ok(r.done);
    assert.equal(r.finishOrder.indexOf(0) + 1, r.finishPlace);
    assert.ok(readLine({ time: r.me.finish, route: saveLine(r.tape) }, r.course.length));
    assert.equal(r.finishOrder.length, 6);
    assert.equal(new Set(r.finishOrder).size, 6);
    const replay = new Replay(r);
    replay.seek(22);
    replay.seek(0.1);
    replay.seek(2);
    replay.update(120);
    assert.deepEqual(replay.race.riders, r.riders);
    assert.deepEqual(replay.race.stats, r.stats);
    assert.deepEqual(replay.race.finishOrder, r.finishOrder);
    assert.equal(replay.start, 0);
  }
});
test('the start, rooftop line and ground at every gap share one continuous coordinate system', () => {
  const keys = new Set();
  for (const i of MAP_ORDER) {
    const c = new Course(i);
    keys.add(c.data.sky);
    if (!c.city) continue;
    assert.equal(c.deck(0, 2.8), 0);
    for (const r of c.roofs) {
      const x = (r.lo + r.hi) / 2;
      // The curb behind a row of shops must never become a thin trap.
      assert.ok(Math.max(-r.lo, r.hi) > c.width(r.a) - 0.71);
      assert.equal(c.deck(r.b + 1, x), 0);
      if (r.up) assert.equal(c.deck(r.a, x), 0);
      assert.ok(Math.abs(c.deck((r.a + r.b) / 2, x) - r.h) < 0.01);
    }
    for (const o of c.items)
      if (o.type !== 'spark') {
        const r = c.roof(o.s);
        if (!r) continue;
        if (o.street) {
          assert.ok(o.x + o.width * 0.5 < r.lo || o.x - o.width * 0.5 > r.hi, 'street lane on ' + i + '/' + o.s);
          assert.equal(c.deck(o.s, o.x), 0);
          continue;
        }
        assert.ok(
          o.x - o.width * 0.5 >= r.lo - 0.001 && o.x + o.width * 0.5 <= r.hi + 0.001,
          'width at ' + i + '/' + o.s,
        );
      }
  }
  assert.equal(keys.size, 12);
  assert.deepEqual(
    rankAtFinish([
      { id: 0, finish: 1, s: 21 },
      { id: 1, finish: Infinity, s: 18 },
      { id: 2, finish: Infinity, s: 19 },
    ]),
    [0, 2, 1],
  );
});
