// 3.9.0 봄숲: the act builder (src/data/spring/acts/build.js) and the stage rows of acts 2-3. Fed act 1's own tables (copied here from acts/act1.js,
// which is frozen from 3.8.0), the builder makes act 1's stages 2-4 byte for byte, so 솔숲 and 꽃밭 are built by act 1's rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ACT1, MIX, BANDS } from '../src/data/spring/acts/act1.js';
import { stageWaves, stageRow, bandErrors } from '../src/data/spring/acts/build.js';
import { SPRING_CHAPTERS } from '../src/data/spring/chapters.js';
import { SPRING_WAVES } from '../src/data/spring/waves.js';
import { SPRING_GARRISONS } from '../src/data/spring/garrisons.js';
import { SPRING_LEGAL, SPRING_RESTING, MOVES } from '../src/data/spring/layout.js';
import { CAMPAIGNS } from '../src/data/campaigns.js';
import { ENEMIES } from '../src/data/enemies.js';

const GUESTS = { 2: w => w >= 2 ? ['treeFrog'] : [], 3: w => w >= 2 ? ['treeFrog', 'hare'] : ['treeFrog'], 4: () => ['treeFrog', 'hare'] };
const ACT1_SPEC = { friend: 'otter', guests: (stage, w) => GUESTS[stage](w), mix: MIX, bands: BANDS, squads: [4],
  leaders: { 2: { finale: [['crowking', 'E', 23]] }, 3: { finale: [['moleking', 'W', 2]], visit: [4, 'otterking', 'W', 27.27] }, 4: { finale: [['otterking', 'S', 3.5]] } },
  tips: Object.fromEntries(ACT1.waves.flatMap((waves, i) => waves.map((w, j) => [(i + 1) + '-' + (j + 1), w.tip]).filter(([, tip]) => tip))) };

test('3.9.0 the act builder makes act 1\'s stages 2-4 from act 1\'s tables, byte for byte', () => {
  for (const stage of [2, 3, 4]) {
    const waves = stageWaves(ACT1_SPEC, stage);
    assert.equal(JSON.stringify(waves), JSON.stringify(ACT1.waves[stage - 1]), 'stage ' + stage);
    assert.deepEqual(bandErrors(ACT1_SPEC, stage, waves), []);
  }
});

test('3.9.0 stages 5-12 are acts 2 and 3: their words, ground, gear and a legal deal on both boards', () => {
  assert.equal(CAMPAIGNS.spring.built, 16);
  const names = ['솔숲 입구', '송진 냄새', '높은 소나무', '독수리 둥지', '꽃밭 길', '나비 언덕', '꽃잎 바람', '사마귀 정원'];
  for (let st = 5; st <= 12; st++) {
    const row = SPRING_CHAPTERS[st - 1];
    assert.equal(row.id, st);
    assert.equal(row.name, names[st - 5]);
    assert.equal(row.zone, st <= 8 ? 'resin' : 'flower');
    assert.equal(row.gear, st === 8 ? 'feather' : st === 12 ? 'basket' : undefined);
    assert.deepEqual(row.newPaths, [], 'every slot is open from stage 5');
    assert.ok(row.intro && row.clear && !row.intro.includes('다음 업데이트'), 'stage ' + st + ' has its own words');
    assert.ok(SPRING_WAVES[st - 1].length >= 5, 'stage ' + st + ' waves');
    const last = SPRING_WAVES[st - 1].at(-1);
    assert.ok(last.groups.some(g => ENEMIES[g.enemy].boss && g.enemy === row.boss), 'stage ' + st + ' finale leader is its row\'s boss');
    for (const order of ['ew', 'we']) {
      assert.ok(SPRING_LEGAL[order][st].length >= 1, order + ' ' + st);
      assert.ok(Array.isArray(SPRING_RESTING[order][st]));
      assert.ok(Array.isArray(SPRING_GARRISONS[order][st] ?? []));
    }
  }
  // 4.0.0: act 4 (acts/act4.js) names 13-16, on 풍차 언덕's ground (13-15) and the gathering (16), each with its burrow moves.
  const act4 = ['풍차 언덕', '굴 많은 비탈', '큰뿔 고개', '봄 잔치 전날'];
  for (let st = 13; st <= 16; st++) {
    const row = SPRING_CHAPTERS[st - 1];
    assert.equal(row.id, st);
    assert.equal(row.name, act4[st - 13]);
    assert.equal(row.zone, st <= 15 ? 'windmill' : 'gathering');
    assert.deepEqual(row.moves, [...MOVES[st]]);
    assert.ok(row.intro && row.clear && !row.intro.includes('다음 업데이트'), 'stage ' + st + ' has its own words');
    for (const order of ['ew', 'we']) assert.ok(SPRING_LEGAL[order][st].length >= 1, order + ' ' + st);
  }
});

test('3.9.0 an empty act spec gives the stand-in stage itself (the plumbing\'s stub)', () => {
  const row = stageRow({}, 5, { name: 'x' });
  assert.equal(row.name, 'x');
  assert.equal(row.id, 5);
  assert.ok(Object.isFrozen(SPRING_CHAPTERS[4]));
});
