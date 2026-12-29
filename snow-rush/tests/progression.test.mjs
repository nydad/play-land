import { test } from 'node:test';
import assert from 'node:assert/strict';
import { award, goals, KITS, MAX_STARS, totalStars, wardrobe } from '../src/progression.js';
import { TRAILS, validTrail } from '../src/trails.js';
import { MAP_ORDER } from '../src/course.js';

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
    again.badges,
  );
  assert.deepEqual(speed.badges, [31, 0, 0]);
  assert.equal(speed.gained, 14);
  const harder = award({ ...race, id: 1, stats: { tricks: 4, hits: 0, edges: 1 } }, speed.badges);
  assert.deepEqual(harder.badges, [31, 9, 0]);
  assert.deepEqual(harder.outfits, [KITS[2]]);
  assert.equal(goals(2).length, 5);
});
test('untrusted storage cannot equip a locked suit or pass invalid masks', () => {
  assert.deepEqual(wardrobe({ kit: 3, stars: [31, -2, 34] }), { kit: 0, stars: [31, ...Array(11).fill(0)] });
  assert.deepEqual(wardrobe(null), { kit: 0, stars: Array(12).fill(0) });
  assert.equal(wardrobe({ kit: 1, stars: [1] }).kit, 1);
  assert.equal(wardrobe({ kit: 3, stars: [31, 31, 3] }).kit, 3);
  assert.equal(totalStars([31, 31, 31]), 15);
});

test('the timer and the star award use the same displayed hundredths', () => {
  for (const [i, goal] of [37, 48, 56, 40, 44, 50, 42, 46, 54, 40, 48, 61].entries()) {
    assert.ok(goals(i)[3].pass({ me: { finish: goal + 0.008 } }));
    assert.ok(!goals(i)[3].pass({ me: { finish: goal + 0.01 } }));
  }
});
test('legacy medals and outfits survive the new menu order, with space for sixty stars', () => {
  assert.deepEqual(MAP_ORDER, [3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2]);
  const saved = wardrobe({ kit: 3, stars: [31, 31, 31] });
  assert.deepEqual(saved, { kit: 3, stars: [31, 31, 31, ...Array(9).fill(0)] });
  assert.equal(KITS.length, 4);
  let badges = saved.stars;
  for (const [i, roofs] of [3, 5, 7, 3, 5, 7, 3, 5, 7].entries()) {
    const id = 3 + i;
    const stats = { roofs, tricks: id > 9 ? roofs : 0, hits: 0, edges: 0 };
    const task = goals(id)[2];
    assert.equal(task.label, (id < 10 ? '지붕 환승 ' : '트릭 ') + roofs + '회');
    assert.equal(task.pass({ stats: { roofs: roofs - 1, tricks: id < 10 ? 15 : roofs - 1 } }), false);
    const result = award({ ...race, id, finishPlace: 1, me: { finish: 39 }, stats }, badges);
    assert.equal(result.gained, 31);
    badges = result.badges;
  }
  assert.equal(totalStars(badges), 60);
  assert.equal(MAX_STARS, 60);
  assert.deepEqual(wardrobe({ ...saved, stars: [...badges, 31] }).stars, badges);
});

test('unlock each new boost palette once and validate a saved selection against actual stars', () => {
  assert.deepEqual(
    TRAILS.map((t) => t.need),
    [0, 20, 32, 45, 60],
  );
  for (const id of [-1, 1, '1', -0.5, null, undefined, 3, 4, 5]) assert.equal(validTrail(id, 0), 0);
  assert.equal(validTrail(5, 60), 0);
  for (const [i, t] of TRAILS.entries()) {
    if (!i) continue;
    assert.equal(validTrail(i, t.need - 1), 0);
    const stars = Array.from({ length: 12 }, (_, idx) => (1 << Math.max(0, Math.min(5, t.need - 1 - idx * 5))) - 1);
    const next = {
      ...race,
      id: Math.floor((t.need - 1) / 5),
      finishPlace: 1,
      me: { finish: 24 },
      stats: { roofs: 8, tricks: 8, hits: 0, edges: 0 },
    };
    const result = award(next, stars);
    assert.equal(result.trail, t);
    assert.equal(award(next, result.badges).trail, undefined);
    assert.equal(validTrail(i, t.need), i);
  }
});
