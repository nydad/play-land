// 3.9.0 꽃밭 (2부 act 3, stages 9-12): its waves through the shared builder and within their bands, the salamander from stage 9 wave 3, the guests,
// the 꽃사마귀 여왕's visit at stage 11 and its stage-12 finale that leaves the basket, the bots' orders off the resting sites, and the act's words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ACT3, LEADERS, GARRISONS, specOf } from '../src/data/spring/acts/act3.js';
import { stageWaves, bandErrors } from '../src/data/spring/acts/build.js';
import { SPRING_CHAPTERS } from '../src/data/spring/chapters.js';
import { SPRING_WAVES } from '../src/data/spring/waves.js';
import { SPRING_TUNING } from '../src/data/spring/tuning.js';
import { SPRING_RESTING } from '../src/data/spring/layout.js';
import { BARS, leavesGear } from '../src/data/bars.js';
import { ENEMIES } from '../src/data/enemies.js';
import { BOSS_GIMMICK, ENEMY_COUNTERS, ENEMY_INTRO, MANTIS_TEXT, SPRING_TEXT } from '../src/data/text.js';
import { GEAR_LOOKS } from '../src/ui/hero-looks.js';
import { ZONE_TEXT } from '../src/data/forest-year.js';

const STAGES = [9, 10, 11, 12];
const has = (wave, id) => wave.groups.some(g => g.enemy === id);
// The 해요체 lines' parts ('·') are 16 syllables at most (hangul and digits).
const short = line => line.split(' · ').every(p => (p.match(/[가-힣0-9]/g) ?? []).length <= 16);

test('3.9.0 꽃밭: stages 9-12 are the builder\'s, within their bands, and the shipped tables', () => {
  for (const st of STAGES) {
    const waves = stageWaves(specOf(st), st);
    assert.deepEqual(bandErrors(specOf(st), st, waves), [], 'stage ' + st);
    assert.equal(JSON.stringify(waves), JSON.stringify(ACT3.waves[st - 9]), 'stage ' + st + ' is ACT3');
    assert.equal(JSON.stringify(SPRING_WAVES[st - 1]), JSON.stringify(ACT3.waves[st - 9]), 'stage ' + st + ' ships');
    assert.equal(SPRING_CHAPTERS[st - 1].zone, 'flower');
    assert.ok(Object.isFrozen(SPRING_WAVES[st - 1]));
  }
  // The salamander comes in at stage 9's third wave (SPEC.friendFrom) and stays; its debut is told there.
  const nine = SPRING_WAVES[8];
  assert.ok(!has(nine[0], 'salamander') && !has(nine[1], 'salamander') && has(nine[2], 'salamander'));
  assert.deepEqual([...SPRING_CHAPTERS[8].newEnemies], ['salamander']);
  for (const st of [10, 11, 12]) assert.ok(SPRING_WAVES[st - 1].every(w => has(w, 'salamander')), 'stage ' + st);
  // Act 3's guests: none at 9, the dung beetle at 10, the skunk at 11 (each from wave 2), both at 12.
  assert.ok(!nine.some(w => has(w, 'dungBeetle') || has(w, 'skunk')));
  assert.ok(!has(SPRING_WAVES[9][0], 'dungBeetle') && SPRING_WAVES[9].slice(1).every(w => has(w, 'dungBeetle')));
  assert.ok(!has(SPRING_WAVES[10][0], 'skunk') && SPRING_WAVES[10].slice(1).every(w => has(w, 'skunk')));
  assert.ok(SPRING_WAVES[11].every(w => has(w, 'dungBeetle') && has(w, 'skunk')));
  // The burrows' growth escorts ride with every stage's finale (the crowned beetle guard).
  for (const st of STAGES) assert.ok(SPRING_WAVES[st - 1].at(-1).groups.some(g => g.escort), 'stage ' + st + ' escorts');
});

test('3.9.0 꽃밭: the leaders, the 꽃사마귀 여왕\'s visit at stage 11 wave 4 (breaks at 2/3) and its stage-12 finale that leaves the basket', () => {
  const leaders = st => SPRING_WAVES[st - 1].at(-1).groups.filter(g => ENEMIES[g.enemy].boss && !g.escort).map(g => g.enemy).sort();
  assert.deepEqual(leaders(9), ['antking', 'boar']);
  assert.deepEqual(leaders(10), ['hedgeking']);
  assert.deepEqual(leaders(11), ['crowking', 'kingbeetle']);
  assert.deepEqual(leaders(12), ['mantis']);
  assert.deepEqual(BARS.mantis, { lines: [2 / 3, 1 / 3], crate: true, story: { visitLines: [2 / 3] } });
  const eleven = SPRING_WAVES[10], visit = eleven[3].groups.filter(g => g.enemy === 'mantis');
  assert.equal(visit.length, 1, 'one queen in stage 11 wave 4');
  assert.ok(!eleven.some((w, i) => i !== 3 && has(w, 'mantis')), 'a visit, not a finale');
  assert.equal(SPRING_CHAPTERS[10].visit, 4);
  assert.equal(SPRING_TUNING.returnBossHp[10], LEADERS.visit.hp);
  const twelve = SPRING_CHAPTERS[11];
  assert.equal(twelve.boss, 'mantis');
  assert.equal(twelve.gear, 'basket');
  assert.ok(leavesGear(twelve, { boss: true, enemy: 'mantis' }));
  assert.ok(!leavesGear(SPRING_CHAPTERS[10], { boss: true, enemy: 'mantis' }), 'the visit leaves nothing');
  // The leaders' numbers reach the shipped tuning (spring/tuning.js applyLeaders).
  for (const st of STAGES) {
    assert.equal(SPRING_TUNING.bossHpMul[st - 1], LEADERS.bossHpMul[st]);
    assert.deepEqual({ ...SPRING_TUNING.finaleBossSpeed[st] }, { ...LEADERS.finaleBossSpeed[st] });
  }
  assert.equal(SPRING_TUNING.finaleHpByBoss[9].boar, LEADERS.finaleHpByBoss[9].boar);
});

test('3.9.0 꽃밭: the bots\' orders stand on sites that never rest in act 3, the same on both boards', () => {
  for (const order of ['ew', 'we']) for (const st of STAGES) {
    const orders = GARRISONS[order][st];
    assert.ok(orders.length >= 1, order + ' ' + st);
    for (const [id] of orders) assert.ok(!SPRING_RESTING[order][st].includes(id), order + ' ' + st + ' ' + id + ' can rest');
  }
});

test('3.9.0 꽃밭: the act\'s words (the card, the zone, the codex, the queen\'s lines, the basket) are short 해요체', () => {
  assert.equal(SPRING_TEXT.act3, '꽃밭에 꽃이 피었어요 · 배고픈 친구들이 꽃 앞에서 줄을 서요');
  assert.equal(ZONE_TEXT.flower.enter, '꽃밭에 들어왔어요! · 꽃 앞에서 친구들이 줄을 서요');
  assert.equal(SPRING_TEXT.advice[9](), '꽃 앞에서 친구들이 줄을 서요 · 한꺼번에 나올 때 대포로!');
  assert.equal(SPRING_CHAPTERS[11].clear, '꽃사마귀 여왕이 꽃 바구니를 건네줬어요.');
  const a = ENEMIES.mantis.ability;
  const lines = [SPRING_TEXT.act3, ZONE_TEXT.flower.enter, ZONE_TEXT.flower.rule, ENEMY_INTRO.salamander, ENEMY_INTRO.mantis, BOSS_GIMMICK.mantis(a),
    ENEMIES.salamander.counter, ENEMIES.mantis.counter, ...MANTIS_TEXT.stop(a), ...MANTIS_TEXT.petals(a), ...MANTIS_TEXT.stuck(a), MANTIS_TEXT.exit,
    GEAR_LOOKS.basket.toast];
  for (const line of lines) {
    assert.ok(typeof line === 'string' && line.length, String(line));
    assert.ok(short(line), line);
  }
  // The briefing's wave tips: two sentences at most, each a 해요체 one.
  const tips = STAGES.flatMap(st => SPRING_WAVES[st - 1].map(w => w.tip).filter(Boolean));
  assert.equal(tips.length, 9);
  for (const tip of tips) {
    const parts = tip.split(/(?<=[.!])\s+| · /).map(p => p.replace(/[.!]$/, ''));
    assert.ok(parts.length <= 2 && parts.every(p => p.endsWith('요')), tip);
  }
  assert.equal(ENEMIES.mantis.counter, '허수아비가 여왕의 멈춤을 대신 맞아요 · 둘이면 더 든든해요');
  assert.deepEqual(ENEMY_COUNTERS.salamander, ['fountain', 'cannon', 'trap']);
  assert.ok(ENEMY_COUNTERS.mantis.includes('scarecrow'));
});
