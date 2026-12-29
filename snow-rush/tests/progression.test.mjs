import { test } from 'node:test';
import assert from 'node:assert/strict';
import { award, goals, KITS, totalStars, wardrobe } from '../src/progression.js';

const race = { id: 0, done: true, finishPlace: 3, me: { finish: 41.7 }, stats: { tricks: 2, hits: 0, edges: 0 } };
test('stars accumulate independently without double awards or overwritten records', () => {
  const initial = [0, 0, 0];
  const first = award(race, initial);
  assert.deepEqual(initial, [0, 0, 0]);
  assert.deepEqual(first.badges, [17, 0, 0]);
  assert.equal(first.count, 2);
  assert.deepEqual(first.outfits, [KITS[1]]);
  const again = award(race, first.badges);
  assert.equal(again.count, 2);
  assert.equal(again.gained, 0);
  assert.equal(again.outfits.length, 0);
  const speed = award(
    { ...race, finishPlace: 1, me: { finish: 36.9402 }, stats: { tricks: 3, hits: 1, edges: 0 } },
    again.badges
  );
  assert.deepEqual(speed.badges, [31, 0, 0]);
  assert.equal(speed.gained, 14);
  const harder = award({ ...race, id: 1, stats: { tricks: 4, hits: 0, edges: 1 } }, speed.badges);
  assert.deepEqual(harder.badges, [31, 9, 0]);
  assert.deepEqual(harder.outfits, [KITS[2]]);
  assert.equal(goals(2).length, 5);
});
test('untrusted storage cannot equip a locked suit or pass invalid masks', () => {
  assert.deepEqual(wardrobe({ kit: 3, stars: [31, -2, 34] }), { kit: 0, stars: [31, 0, 0] });
  assert.deepEqual(wardrobe(null), { kit: 0, stars: [0, 0, 0] });
  assert.equal(wardrobe({ kit: 1, stars: [1] }).kit, 1);
  assert.equal(wardrobe({ kit: 3, stars: [31, 31, 3] }).kit, 3);
  assert.equal(totalStars([31, 31, 31]), 15);
});

test('the timer and the star award use the same displayed hundredths', () => {
  for (const [i, goal] of [37, 48, 56].entries()) {
    assert.ok(goals(i)[3].pass({ me: { finish: goal + 0.008 } }));
    assert.ok(!goals(i)[3].pass({ me: { finish: goal + 0.01 } }));
  }
});
