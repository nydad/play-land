import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Race } from '../src/race.js';
import { Course, COURSE } from '../src/course.js';
import { Replay } from '../src/replay.js';
import { challenge, currentDay, dailySave, settleDaily, progress } from '../src/daily.js';
import { drive } from './drive.mjs';

test('the daily switches at Korean midnight and repeats award no extra days', () => {
  const d = currentDay(Date.UTC(2026, 0, 31, 14, 59, 59));
  assert.equal(currentDay(Date.UTC(2026, 0, 31, 15)), d + 1);
  assert.equal(challenge(d).date, '1월 31일');
  assert.equal(challenge(d + 1).date, '2월 1일');
  const win = { done: true, place: 1, stats: { roofs: 8, tricks: 8, rushes: 12, sparks: 210, pads: 10 } };
  const fail = { done: true, place: 6, stats: { roofs: 0, tricks: 0, rushes: 0, sparks: 1, pads: 0 } };
  let save = dailySave();
  for (const [day, r, streak] of [
    [d, fail, 0],
    [d, win, 1],
    [d, win, 1],
    [d, fail, 1],
    [d + 1, fail, 1],
    [d + 1, win, 2],
    [d + 3, win, 1],
  ]) {
    save = settleDaily(save, challenge(day), r, { time: 45 });
    assert.equal(save.streak, streak);
    assert.equal(save.day, day);
    assert.equal(save.best.time, 45);
  }
  assert.equal(dailySave(save, d + 4).day, 0);
  assert.equal(dailySave(save, d + 3).day, d + 3);
  assert.deepEqual(dailySave({ streak: -7, last: null, day: 'today' }), dailySave());
});
test('the daily rotates through twelve courses and five missions per course', () => {
  const keys = COURSE.map(() => new Set());
  for (let day = 20816; day < 20876; day++) {
    const task = challenge(day);
    assert.equal(task.id, day % 12);
    assert.equal(task.name, COURSE[task.id].name);
    assert.equal(task.goal, challenge(day + 60).goal);
    keys[task.id].add(task.key);
  }
  for (const { id, city } of COURSE) {
    assert.deepEqual(keys[id], new Set(['place', 'sparks', 'pads', 'rushes', city ? 'roofs' : 'tricks']));
  }
});
test('366 daily layouts are stable, stay inside the track and leave a passable lane', () => {
  for (let day = 20700; day < 21066; day++) {
    const task = challenge(day),
      c = new Course(task.id, day);
    assert.deepEqual(c.items, new Course(task.id, day).items);
    assert.notDeepEqual(c.items, new Course(task.id).items);
    for (const o of c.items) assert.ok(Math.abs(o.x) < c.width(o.s) - 1);
    for (const [s] of c.data.events) {
      const hazards = c.items.filter((o) => o.s === s && ['rock', 'fence'].includes(o.type));
      const max = Math.floor(c.width(s) - 0.91);
      let space = 0;
      for (let x = -max; x <= max; x++) if (hazards.every((o) => Math.abs(x - o.x) > o.width / 2 + 0.6)) space++;
      assert.ok(space >= 2, 'No safe lane on ' + day + ' at ' + s);
    }
  }
});
test('all sixty course and mission combinations can be completed and replayed', () => {
  for (let day = 20816; day < 20876; day++) {
    const task = challenge(day),
      r = new Race(task.id, task.day, true, task.day);
    r.release(1, 0);
    for (let i = 0; !r.done && i < 4000; i++) {
      const x = drive(r, 3, task.key === 'rushes');
      r.update(1 / 30, x);
      r.popEvents();
    }
    assert.ok(r.done);
    assert.ok(progress(task, r).pass, task.goal + ' · ' + day);
    const review = new Replay(r);
    review.seek(review.duration * 0.48);
    review.update(100);
    assert.equal(review.race.course.key, r.course.key);
    assert.deepEqual(review.race.course.items, r.course.items);
    assert.equal(review.race.me.finish, r.me.finish);
  }
});
