import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Race, START_TIME } from '../src/race.js';
import { saveLine, readLine, ROUTE_VERSION, readRecord } from '../src/ghost.js';
import { run } from './drive.mjs';

test('personal best poses interpolate at 20 Hz and fade when they overlap the live rider', () => {
  const r = new Race(2),
    points = [];
  r.update(START_TIME, 0);
  while (!r.done) {
    const p = r.me;
    points.push({ s: p.s, x: p.x, y: p.y + p.onRamp, t: r.time });
    if (points.length % 40 === 6) r.inputJump();
    if (p.air > 0.12 && !p.trick) r.inputJump();
    r.update(0.05, Math.sin(r.time * 3) * 0.72);
    r.popEvents();
  }
  const route = saveLine(r.tape),
    record = { time: r.me.finish, route };
  assert.ok(route.length < 50000);
  const ghost = readLine(record, r.course.length);
  assert.ok(ghost);
  for (const p of points.slice(1)) {
    const g = ghost.sample(p.t, p);
    assert.ok(Math.abs(g.s - p.s) < 0.03);
    assert.ok(Math.abs(g.x - p.x) < 0.002);
    assert.ok(Math.abs(g.y - p.y) < 0.002);
    assert.equal(g.alpha, 0);
  }
  assert.equal(ghost.sample(-1, r.me), null);
  assert.equal(ghost.sample(record.time + 0.001, r.me), null);
  const behind = { x: points[80].x, s: points[80].s - 10 };
  assert.equal(ghost.sample(4, behind).alpha, 1);
  assert.equal(ghost.sample(0, r.me), null);
});

test('a best line never affects placement, AI, pickups or collisions', () => {
  for (let id = 0; id < 3; id++) {
    const { r } = run(id, 3);
    const a = new Race(id, 82),
      b = new Race(id, 82);
    b.ghost = readLine({ route: saveLine(r.tape), time: r.me.finish }, r.course.length);
    assert.ok(b.ghost);
    for (let n = 0; n < 700 && !a.done; n++) {
      const axis = Math.sin(n * 0.2) * 0.3;
      for (const race of [a, b]) {
        if (n % 8 === 3) race.inputJump();
        if (n % 13 === 2) race.inputBoost();
        race.update(0.11, axis);
      }
      assert.equal(a.place, b.place);
    }
    assert.deepEqual(a.riders, b.riders);
    assert.deepEqual(a.stats, b.stats);
    assert.deepEqual(a.splits, b.splits);
    assert.deepEqual(a.tape, b.tape);
  }
});
test('bad or mismatched ghost data is ignored', () => {
  const { r } = run(0, 2),
    route = saveLine(r.tape);
  const time = r.me.finish,
    len = r.course.length;
  assert.ok(readLine({ time, route }, len));
  for (const data of [
    null,
    undefined,
    12,
    [],
    {},
    '',
    route.slice(130),
    route + '-',
    route + 'a'.repeat(60000),
    '/'.repeat(route.length),
  ]) {
    assert.equal(readLine({ time, route: data }, len), undefined);
  }
  assert.equal(readLine({ time, route }, 2300), undefined);
  assert.equal(readLine({ time: 5, route }, len), undefined);
  assert.equal(readLine(null, len), undefined);
});

test('retire only obsolete city poses on old saves, keep times, splits and mountain ghosts', () => {
  for (const id of [0, 3, 8, 11]) {
    const r = new Race(id);
    r.update(START_TIME + 130, 0);
    assert.ok(r.done);
    const pb = { time: r.me.finish, speed: 219, place: r.finishPlace, splits: r.splits, route: saveLine(r.tape) };
    assert.ok(readLine(pb, r.course.length));
    const load = (b) => readRecord(JSON.parse(JSON.stringify(b)), id);
    const old = load(pb);
    assert.equal(old.time, pb.time);
    assert.deepEqual(old.splits, pb.splits);
    assert.equal(!!old.route, !r.course.city);
    assert.equal(!!load(old).route, !r.course.city);
    const current = { ...pb, layout: ROUTE_VERSION };
    assert.deepEqual(load(load(current)), current);
  }
});
