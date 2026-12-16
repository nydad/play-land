// 3.8.0 봄숲 1막 · 눈 녹는 개울 (M2-build §3.a.4, track (a)): act 1's rows. Frozen, no crown, no burrow growth and no road outside the stage's slots;
// every field of §3.2's row list on all 16 rows; the composition bands of stages 2-4; one new thing a wave; the leader curve; 5 + 6 + 6 + 6 waves.
// The otter's model keeps the phone budget (≤ 300 vertices, one material).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS } from '../src/data/chapters.js';
import { ENEMIES } from '../src/data/enemies.js';
import { SLOTS } from '../src/data/spring/layout.js';
import { SPRING_CHAPTERS, SPRING_GIFTS } from '../src/data/spring/chapters.js';
import { SPRING_WAVES } from '../src/data/spring/waves.js';
import { SPRING_TUNING } from '../src/data/spring/tuning.js';
import { ACT1, BANDS, composition, bandErrors } from '../src/data/spring/acts/act1.js';
import { checkNewness } from '../tools/spring-data.mjs';
import { leaderCurve, checkBars, checkCodex, CURVE } from '../tools/spring-act1.mjs';
import { makeEnemyGeometry } from '../src/art/enemies.js';

const ACT = [1, 2, 3, 4];
const deepFrozen = (v, at = 'row') => {
  if (v === null || typeof v !== 'object') return;
  assert.ok(Object.isFrozen(v), at + ' is frozen');
  for (const [k, x] of Object.entries(v)) deepFrozen(x, at + '.' + k);
};

test('3.8.0 act 1: every row is frozen, and no group wears a crown, grows a burrow or walks a road outside its stage\'s slots', () => {
  for (const st of ACT) {
    deepFrozen(SPRING_CHAPTERS[st - 1], 'stage ' + st);
    deepFrozen(SPRING_WAVES[st - 1], 'stage ' + st + ' waves');
    const open = SLOTS.slice(0, Math.min(st, 4));
    SPRING_WAVES[st - 1].forEach((w, i) => {
      for (const g of w.groups) {
        const at = 'stage ' + st + ' wave ' + (i + 1) + ' ' + g.enemy;
        assert.ok(!g.escort && !g.elite, at + ': no escort, no crown');
        assert.ok(open.includes(g.path), at + ' walks ' + g.path + ', not one of ' + open.join(','));
        assert.ok(ENEMIES[g.enemy], at + ' is a species');
      }
      // No 1부 tip (they name 1부 roads); act 1's own tips name none.
      if (w.tip) assert.ok(!/북쪽|동쪽|서쪽|남쪽/u.test(w.tip), 'stage ' + st + ' wave ' + (i + 1) + ': its tip names no road');
    });
  }
  // The act-1 tables are act1.js's, copied as they are.
  assert.deepEqual(SPRING_WAVES.slice(0, 4), ACT1.waves);
});

test('3.8.0 act 1: every field of §3.2\'s row list is on all 16 rows, with act 1\'s values', () => {
  assert.equal(SPRING_CHAPTERS.length, 16);
  assert.equal(SPRING_WAVES.length, 16);
  const always = ['id', 'name', 'intro', 'clear', 'newPaths', 'newEnemies', 'boss', 'bosses', 'spotlight', 'unlock', 'tour', 'buildTime', 'countdown', 'debut'];
  SPRING_CHAPTERS.forEach((row, i) => {
    for (const key of always) assert.ok(key in row, 'stage ' + (i + 1) + ' has ' + key);
    assert.ok(Array.isArray(row.unlock) && Array.isArray(row.newPaths) && Array.isArray(row.newEnemies) && Array.isArray(row.debut), 'stage ' + (i + 1) + ' lists');
    // No omen, weather or twist in 2부 (omens off).
    for (const key of ['omen', 'weather', 'twist']) assert.ok(!(key in row), 'stage ' + (i + 1) + ' has no ' + key);
    assert.equal(row.buildTime, i === 0 ? 0 : [5, 9, 13].includes(i + 1) ? 18 : 12, 'stage ' + (i + 1) + ' buildTime');
    assert.equal(row.countdown, i === 0 ? 6 : 5, 'stage ' + (i + 1) + ' countdown');
    assert.deepEqual(row.newPaths, i < 4 ? [SLOTS[i]] : [], 'stage ' + (i + 1) + ' opens one slot (act 1)');
    if (i) assert.deepEqual(row.unlock, [], 'stage ' + (i + 1) + ' unlocks nothing');
  });
  const [one, two, three, four] = SPRING_CHAPTERS;
  assert.deepEqual(one.unlock, CHAPTERS[0].unlock, 'stage 1 unlocks 1부 stage 1\'s families');
  assert.deepEqual([one.startMoney, one.starter, one.tour.paths], [720, ['sling', 'shroom'], ['N']]);
  assert.equal(one.intro, '개울가 북쪽 길에 첫 굴이 열렸어요. 빈 터에서 카드를 눌러 첫 초소를 지어요.');
  assert.equal(one.clear, '개울가가 조용해졌어요. 다음엔 어느 쪽 굴이 열릴까요?');
  assert.deepEqual(SPRING_CHAPTERS.slice(0, 4).map(r => r.name), ['눈 녹는 아침', '개울 건너', '징검다리', '수달 바위']);
  assert.deepEqual(SPRING_CHAPTERS.slice(0, 4).map(r => r.newEnemies), [['otter'], ['treeFrog'], ['hare'], ['otterking']]);
  assert.deepEqual(SPRING_CHAPTERS.slice(0, 4).map(r => r.debut), [[3], [2], [2], []]);
  assert.deepEqual(SPRING_CHAPTERS.slice(0, 4).map(r => r.zone), ['shallows', 'shallows', 'shallows', 'shallows']);
  assert.deepEqual(SPRING_CHAPTERS.slice(0, 4).map(r => r.boss), ['boar', 'crowking', 'moleking', 'otterking']);
  assert.deepEqual([two.barnBites, three.visit, four.gear], [{ crow: 3.5, crowking: 30 }, 4, 'boots']);
  assert.ok(!('visit' in one) && !('visit' in two) && !('visit' in four) && !('gear' in three));
  for (const st of [2, 3, 4]) assert.equal(SPRING_CHAPTERS[st - 1].gift, SPRING_GIFTS[st], 'stage ' + st + '\'s gift is the tool\'s');
  // Stage 3's visit is the 수달 대장 on its visit wave, and stage 4's finale is the 수달 대장 alone.
  assert.ok(SPRING_WAVES[2][three.visit - 1].groups.some(g => g.enemy === 'otterking'));
  assert.deepEqual(SPRING_WAVES[3].at(-1).groups.filter(g => ENEMIES[g.enemy].boss).map(g => g.enemy), ['otterking']);
});

test('3.8.0 act 1: stages 2-4 keep the composition bands (1부 species ≤ 70%, the otter 10-18% of health and ≥ 6% of bodies, guests 8-15%)', () => {
  for (const st of [2, 3, 4]) {
    assert.deepEqual(bandErrors(st, SPRING_WAVES[st - 1]), [], 'stage ' + st);
    const c = composition(st, SPRING_WAVES[st - 1]);
    assert.ok(c.keep <= BANDS.keep && c.friend >= BANDS.friend[0] && c.friend <= BANDS.friend[1] && c.friendBodies >= BANDS.friendBodies &&
      c.guests >= BANDS.guests[0] && c.guests <= BANDS.guests[1], 'stage ' + st + ' ' + JSON.stringify(c));
  }
});

test('3.8.0 act 1: one new thing a wave (a new species, the visit, the event or the finale)', () => {
  assert.deepEqual(checkNewness(), []);
});

test('3.8.0 act 1: the leader curve holds and each leader sits in gate 5\'s band (stage 4 ÷ 3 ≤ 8, never below 0.75 × the stage before)', () => {
  const curve = leaderCurve();
  curve.forEach((r, i) => { if (i) assert.ok(r.total >= CURVE.floor * curve[i - 1].total, 'stage ' + r.st + ': ' + Math.round(r.total)); });
  assert.ok(curve[3].total <= CURVE.top * curve[2].total);
  // Only stage 3 has a visit; its health to the break is its bar's first line (a third of its full bar).
  assert.deepEqual(curve.map(r => r.visit > 0), [false, false, true, false]);
  assert.deepEqual(checkBars(), []);
  assert.equal(SPRING_TUNING.finaleBossSpeed[4].otterking, 0.6);
  assert.deepEqual(checkCodex(), []);
});

test('3.8.0 act 1: stage 1 has 5 waves and every other stage 6, 23 in the act; the otter model keeps the phone budget', () => {
  assert.deepEqual(SPRING_WAVES.slice(0, 4).map(w => w.length), [5, 6, 6, 6]);
  assert.equal(SPRING_WAVES.slice(0, 4).reduce((n, w) => n + w.length, 0), 23);
  const otter = makeEnemyGeometry('otter');
  assert.ok(otter.geometry.attributes.position.count <= 300, 'the otter has ' + otter.geometry.attributes.position.count + ' vertices');
  assert.ok(!Array.isArray(otter.material), 'one material');
});
