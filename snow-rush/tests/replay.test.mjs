import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Replay } from '../src/replay.js';
import { run } from './drive.mjs';

function compare(a, b) {
  for (const key of [
    'splits',
    'started',
    'time',
    'finishTime',
    'finishPlace',
    'riders',
    'stats',
    'place',
    'highCombo',
    'charge',
    'warp',
    'shake',
  ])
    assert.deepEqual(a[key], b[key], key);
  assert.deepEqual(a.course.items, b.course.items);
}
for (let course = 0; course < 3; course++)
  test('replay reproduces race, seeks and slow motion on course ' + course, () => {
    const { r } = run(course, 3, course * 51 + 4);
    r.kit = course + 1;
    r.update(1.695, -0.531);
    const play = new Replay(r);
    assert.equal(play.race.kit, r.kit);
    assert.ok(play.tape.marks.length >= 4);
    assert.ok(!play.ended);
    while (!play.ended) play.update(0.5 / 60);
    compare(play.race, r);
    const tick = Math.floor(play.tick * 0.63);
    play.go(tick);
    const pos = JSON.stringify([play.race.me, play.race.stats, play.race.riders, play.race.charge]);
    play.seek(-12);
    assert.equal(play.position, 0);
    for (let i = 0; i < tick - play.start; i++) play.update(1 / 120);
    assert.equal(JSON.stringify([play.race.me, play.race.stats, play.race.riders, play.race.charge]), pos);
    for (let n of [0.1, 0.9, 0.22, 0.49, 0.97, 0.345, 0, 1]) play.seek(n * play.duration);
    compare(play.race, r);
    assert.equal(play.position, play.duration);
    play.seek(11);
    while (!play.ended) play.update(0.033 * 1.5);
    compare(play.race, r);
  });
