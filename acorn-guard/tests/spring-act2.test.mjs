// 3.9.0 솔숲 (2부 act 2, stages 5-8): its waves through the shared builder and within their bands, the swallow from stage 5 wave 3, the 독수리
// 대장's visit at stage 7 and its stage-8 finale that leaves the feather, and the 송진 spots on the dealt heads (sim/zones.js storyResin).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ACT2, LEADERS, specOf } from '../src/data/spring/acts/act2.js';
import { stageWaves, bandErrors } from '../src/data/spring/acts/build.js';
import { SPRING_CHAPTERS } from '../src/data/spring/chapters.js';
import { SPRING_WAVES } from '../src/data/spring/waves.js';
import { SPRING_TUNING } from '../src/data/spring/tuning.js';
import { SPRING_MAPS, SLOTS, dealOf } from '../src/data/spring/layout.js';
import { CAMPAIGNS } from '../src/data/campaigns.js';
import { BARS, leavesGear } from '../src/data/bars.js';
import { ENEMIES } from '../src/data/enemies.js';
import { ZONE } from '../src/data/zones.js';
import { ENDLESS_MAP } from '../src/data/endless-forest.js';
import { SPRING_TEXT } from '../src/data/text.js';
import { routes, mergeAt, sampleRoute, mix } from '../src/sim/world.js';
import { storyResin, resinAt, resinSpots } from '../src/sim/zones.js';

const STAGES = [5, 6, 7, 8];
const has = (wave, id) => wave.groups.some(g => g.enemy === id);

test('3.9.0 솔숲: stages 5-8 are the builder\'s, within their bands, and the shipped tables', () => {
  for (const st of STAGES) {
    const waves = stageWaves(specOf(st), st);
    assert.deepEqual(bandErrors(specOf(st), st, waves), [], 'stage ' + st);
    assert.equal(JSON.stringify(waves), JSON.stringify(ACT2.waves[st - 5]), 'stage ' + st + ' is ACT2');
    assert.equal(JSON.stringify(SPRING_WAVES[st - 1]), JSON.stringify(ACT2.waves[st - 5]), 'stage ' + st + ' ships');
    assert.equal(SPRING_CHAPTERS[st - 1].zone, 'resin');
  }
  // The swallow comes in at stage 5's third wave (SPEC.friendFrom) and stays; its debut is told there.
  const five = SPRING_WAVES[4];
  assert.ok(!has(five[0], 'swallow') && !has(five[1], 'swallow') && has(five[2], 'swallow'));
  assert.deepEqual([...SPRING_CHAPTERS[4].newEnemies], ['swallow']);
  for (const st of [6, 7, 8]) assert.ok(SPRING_WAVES[st - 1].every(w => has(w, 'swallow')), 'stage ' + st);
  // Act 2's guests: the bat from 6, the worm from 7, both at 8.
  assert.ok(SPRING_WAVES[5].some(w => has(w, 'bat')) && SPRING_WAVES[6].some(w => has(w, 'worm')));
  assert.ok(SPRING_WAVES[7].every(w => has(w, 'bat') && has(w, 'worm')));
  assert.ok(SPRING_TEXT.act2 && SPRING_TEXT.act2.split(' · ').every(p => (p.match(/[가-힣0-9]/g) ?? []).length <= 16));
});

test('3.9.0 솔숲: the 독수리 대장 visits stage 7 at wave 4 and breaks at 2/3; it is stage 8\'s finale and leaves the feather', () => {
  assert.deepEqual([...BARS.eagle.story.visitLines], [2 / 3]);
  assert.deepEqual([...BARS.eagle.lines], [2 / 3, 1 / 3]);
  const seven = SPRING_WAVES[6], visit = seven[3].groups.filter(g => g.enemy === 'eagle');
  assert.equal(visit.length, 1, 'one eagle in stage 7 wave 4');
  assert.ok(seven.length > 4 && !has(seven.at(-1), 'eagle'), 'a visit, not the finale');
  assert.ok(!seven.some((w, i) => i !== 3 && has(w, 'eagle')));
  assert.equal(SPRING_TUNING.returnBossHp[6], LEADERS.visit.hp);
  const eight = SPRING_CHAPTERS[7], last = SPRING_WAVES[7].at(-1);
  assert.equal(eight.boss, 'eagle');
  assert.equal(eight.gear, 'feather');
  assert.ok(last.groups.some(g => g.enemy === 'eagle' && ENEMIES[g.enemy].boss));
  assert.ok(leavesGear(eight, { boss: true, enemy: 'eagle' }));
  assert.ok(!leavesGear(SPRING_CHAPTERS[6], { boss: true, enemy: 'eagle' }), 'the visit leaves nothing');
  assert.ok(!leavesGear(eight, { boss: true, enemy: 'eagle', decoy: true }));
});

test('3.9.0 솔숲: one 송진 spot on each dealt head at 30-70% of its own stretch, memoised, frozen and the seed\'s alone', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 400; seed++) for (const stage of STAGES) {
    const deal = dealOf(seed, stage), table = storyResin(seed, stage), all = routes(SPRING_MAPS[deal.order]);
    assert.equal(storyResin(seed, stage), table, 'memoised');
    assert.ok(Object.isFrozen(table) && Object.isFrozen(table.spots) && table.spots.every(Object.isFrozen));
    assert.equal(table.kind, 'resin');
    assert.deepEqual(table.spots.map(s => s.group), SLOTS.filter(slot => deal.heads[slot]), 'one spot a dealt slot');
    for (const [j, slot] of SLOTS.entries()) {
      const spot = table.spots.find(s => s.group === slot), head = deal.heads[slot], stretch = mergeAt(all, head, deal.openPaths);
      assert.equal(spot.road, head);
      assert.equal(spot.d, (0.3 + 0.4 * mix(seed, stage * 8 + j, ZONE.salt.resinStory)) * stretch, 'seed ' + seed + ' stage ' + stage + ' ' + slot);
      assert.ok(spot.d >= 0.3 * stretch && spot.d <= 0.7 * stretch);
      const at = sampleRoute(all.get(head), spot.d, {});
      assert.ok(Math.hypot(at.x - spot.x, at.z - spot.z) < 1e-9);
    }
    assert.ok([...table.byPath.keys()].every(id => deal.openPaths.includes(id)), 'bands only on open roads');
    seen.add(table.spots.map(s => s.x.toFixed(2)).join());
  }
  assert.ok(seen.size > 1000, 'the seed moves the spots (' + seen.size + ')');
});

test('3.9.0 솔숲: resinAt reads a resin row of 2부 only; act 1 and 1부 have none, endless keeps 3.7.0\'s', () => {
  const spring = (seed, chapter) => ({ s: { mode: 'story', chapter, run: { seed } }, rules: CAMPAIGNS.spring, data: CAMPAIGNS.spring.data });
  for (const st of STAGES) assert.equal(resinAt(spring(9, st)), storyResin(9, st));
  for (const st of [1, 2, 3, 4, 9]) assert.equal(resinAt(spring(9, st)), null, 'stage ' + st);
  // The table follows the stage on the same c.
  const c = spring(4, 5);
  assert.equal(resinAt(c), storyResin(4, 5));
  c.s.chapter = 6;
  assert.equal(resinAt(c), storyResin(4, 6));
  // A validating seed (tools) wins over the run's.
  assert.equal(resinAt({ ...spring(4, 7), validatingSeed: 11 }), storyResin(11, 7));
  assert.equal(resinAt({ s: { mode: 'story', chapter: 5, run: { seed: 9 } }, rules: CAMPAIGNS.winter, data: CAMPAIGNS.winter.data }), null);
  assert.equal(resinAt({ s: { mode: 'endless', run: { seed: 3 } }, rules: CAMPAIGNS.winter, data: { MAP: ENDLESS_MAP }, forestK: 30 }), resinSpots(3, 30));
});
