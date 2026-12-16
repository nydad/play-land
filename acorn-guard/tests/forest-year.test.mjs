// 3.7.0 숲의 한 해 (docs/SEQUEL.md F10): the endless forest's year (data/forest-year.js), a pure function of the endless wave k. From k25 a wheel
// of five zones of 24 waves each (솔숲, 꽃밭, 풍차 언덕, 버섯 개울, 겨울숲), 120 waves a year; waves 1-24 have no zone. A built zone other than 겨울숲
// seats its master (data/endless-leaders.js withMasters) and brings its season guest (data/forest-guests.js, sim/visitors.js visitOf).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { YEAR, BUILT, REFUND, WINTER_OMENS, YEAR_TEXT, ZONE_TEXT, ZONE_PALETTES, zoneAt, builtZoneAt, isBuilt, isFestival, yearsKept, winterOmen,
  builtStartAhead } from '../src/data/forest-year.js';
import { FOREST, epochOf } from '../src/data/endless-forest.js';
import { CRATE, DT, ENDLESS, PAD } from '../src/data/constants.js';
import { OMEN_FX, OMENS } from '../src/data/omens.js';
import { LOOKS } from '../src/data/winter.js';
import { createSim } from '../src/sim/index.js';
import { omenFx } from '../src/sim/omen.js';
import { startWave, waveSpec, seatsOf, firstGlobal, waveCount } from '../src/sim/waves.js';
import { WAVES } from '../src/data/waves.js';
import { ENEMIES } from '../src/data/enemies.js';
import { VISITORS, VISIT_SALT } from '../src/data/visitors.js';
import { MASTERS, withMasters, lapLineup, isSeat } from '../src/data/endless-leaders.js';
import { SEASON_GUESTS, SEASON_CHANCE, seasonAt } from '../src/data/forest-guests.js';
import { visitOf } from '../src/sim/visitors.js';
import { enemyHp } from '../src/sim/enemies.js';
import { mix } from '../src/data/mix.js';
import { padCommand } from '../src/sim/towers.js';
import { crates } from '../src/sim/economy.js';
import { restore } from '../src/sim/checkpoint.js';
import { snowing } from '../src/view/weather.js';
import { paletteOf } from '../src/audio/music.js';

const OFF = ENDLESS.offset;
// The sim's private context in the endless forest (createSim's practice hook), its latest wave endless wave k and the next one k + 1.
const SIMS = new WeakMap();
function forest(k, seed = 1) {
  let c = null;
  const sim = createSim({ seed, mode: 'endless', practice: true }, ctx => { c = ctx; });
  SIMS.set(c, sim);
  Object.assign(c.s.wave, { latest: OFF + k, latestIndex: k - 1, next: OFF + k + 1 });
  c.s.endless.current = c.s.endless.wave = k;
  c.events.length = 0;
  return c;
}
const of = (c, type) => c.events.filter(e => e.type === type);

const zone = (id, index, year, first, local, epoch) => ({ id, index, year, first, local, epoch });

test('3.7.0 zoneAt: no zone below k25, then 24 waves a zone in the wheel\'s order, four epochs of six waves each, 120 waves a year', () => {
  const TABLE = [
    [-3, null], [0, null], [1, null], [24, null],
    [25, zone('pine', 0, 1, 25, 0, 0)], [30, zone('pine', 0, 1, 25, 5, 0)], [31, zone('pine', 0, 1, 25, 6, 1)],
    [37, zone('pine', 0, 1, 25, 12, 2)], [43, zone('pine', 0, 1, 25, 18, 3)], [48, zone('pine', 0, 1, 25, 23, 3)],
    [49, zone('flower', 1, 1, 49, 0, 0)], [72, zone('flower', 1, 1, 49, 23, 3)],
    [73, zone('windmill', 2, 1, 73, 0, 0)], [96, zone('windmill', 2, 1, 73, 23, 3)],
    [97, zone('brook', 3, 1, 97, 0, 0)], [120, zone('brook', 3, 1, 97, 23, 3)],
    [121, zone('winter', 4, 1, 121, 0, 0)], [126, zone('winter', 4, 1, 121, 5, 0)], [127, zone('winter', 4, 1, 121, 6, 1)],
    [133, zone('winter', 4, 1, 121, 12, 2)], [139, zone('winter', 4, 1, 121, 18, 3)], [144, zone('winter', 4, 1, 121, 23, 3)],
    [145, zone('pine', 0, 2, 145, 0, 0)], [168, zone('pine', 0, 2, 145, 23, 3)], [169, zone('flower', 1, 2, 169, 0, 0)],
    [241, zone('winter', 4, 2, 241, 0, 0)], [264, zone('winter', 4, 2, 241, 23, 3)],
    [265, zone('pine', 0, 3, 265, 0, 0)], [400, zone('pine', 0, 4, 385, 15, 2)],
  ];
  for (const [k, want] of TABLE) assert.deepEqual(zoneAt(k), want, `k${k}`);
  // Wave by wave: a zone runs its 24 waves, then the next one in the wheel begins, and the wheel's turn starts a year. A zone's epoch is the
  // forest's own (data/endless-forest.js epochOf: one board each) counted from the zone's first wave, so a zone shows the boards of
  // first, first+6, first+12 and first+18.
  assert.equal(YEAR.from, FOREST.from);
  let last = null;
  for (let k = YEAR.from; k <= YEAR.from + 3 * YEAR.length; k++) {
    const z = zoneAt(k);
    assert.equal(z.id, YEAR.zones[z.index], `k${k}`);
    assert.equal(z.first + z.local, k, `k${k}`);
    assert.equal(epochOf(k), epochOf(z.first) + z.epoch, `k${k}`);
    if (last && z.local) assert.deepEqual({ ...z, local: z.local - 1, epoch: 0 }, { ...last, epoch: 0 }, `k${k}`);
    if (last && !z.local) {
      assert.equal(z.index, (last.index + 1) % YEAR.zones.length, `k${k}`);
      assert.equal(z.year, last.year + (z.index === 0 ? 1 : 0), `k${k}`);
    }
    assert.equal(zoneAt(k), z, 'the same answer every time');
    last = z;
  }
});

test('3.7.0 the built zones: 솔숲, 버섯 개울 (3.8.0) and 겨울숲 play their rules, the other two as 3.6.0; the festival opens every year from the second', () => {
  // 3.8.0 봄숲: 버섯 개울 (k97-120 of each year) is the third built zone. 3.9.0: 꽃밭 (k49-72) the fourth. 4.0.0: 풍차 언덕 (k73-96) the fifth, so
  // every zone of the wheel is built.
  assert.deepEqual(BUILT, ['pine', 'flower', 'windmill', 'brook', 'winter']);
  assert.deepEqual(YEAR.zones.filter(isBuilt), [...YEAR.zones]);
  for (let k = -5; k < YEAR.from; k++) { assert.equal(zoneAt(k), null, `k${k}`); assert.equal(builtZoneAt(k), null, `k${k}`); }
  for (let k = YEAR.from; k <= 1000; k++) {
    const z = zoneAt(k);
    assert.equal(builtZoneAt(k), isBuilt(z.id) ? z : null, `k${k}`);
    assert.equal(isFestival(k), z.year > 1 && z.id === 'pine' && z.local === 0, `k${k}`);
    assert.equal(yearsKept(k), z.year - 1, `k${k}`);
  }
  assert.deepEqual([25, 48, 121, 144, 145, 168, 241, 265].map(k => builtZoneAt(k)?.id), ['pine', 'pine', 'winter', 'winter', 'pine', 'pine', 'winter', 'pine']);
  assert.deepEqual([49, 72, 73, 169, 193].map(k => builtZoneAt(k)?.id ?? null), ['flower', 'flower', 'windmill', 'flower', 'windmill']);
  assert.deepEqual([96, 97, 120, 216, 217, 240].map(k => builtZoneAt(k)?.id ?? null), ['windmill', 'brook', 'brook', 'windmill', 'brook', 'brook']);
  assert.deepEqual([144, 145, 264, 265].map(yearsKept), [0, 1, 1, 2]);
  // The forecast's lookahead: the first wave of a built zone within two waves.
  assert.deepEqual([22, 23, 24, 25, 26, 118, 119, 143, 239].map(k => builtStartAhead(k)),
    [null, { id: 'pine', k: 25, in: 2 }, { id: 'pine', k: 25, in: 1 }, { id: 'pine', k: 25, in: 0 }, null, null, { id: 'winter', k: 121, in: 2 },
      { id: 'pine', k: 145, in: 2 }, { id: 'winter', k: 241, in: 2 }]);
  assert.deepEqual([94, 95, 97, 215].map(k => builtStartAhead(k)), [null, { id: 'brook', k: 97, in: 2 }, { id: 'brook', k: 97, in: 0 }, { id: 'brook', k: 217, in: 2 }]);
  // 4.0.0: 풍차 언덕's first wave (k73, 193) is a built zone's now.
  assert.deepEqual([70, 71, 73, 191].map(k => builtStartAhead(k)), [null, { id: 'windmill', k: 73, in: 2 }, { id: 'windmill', k: 73, in: 0 }, { id: 'windmill', k: 193, in: 2 }]);
  // One look and one music palette for each built zone, in the shapes the mood and the score read (4.0.0: 풍차 언덕's too).
  assert.deepEqual(Object.keys(ZONE_PALETTES).sort(), [...BUILT].sort());
  const fields = new Set(Object.values(LOOKS).flatMap(Object.keys));
  for (const [id, p] of Object.entries(ZONE_PALETTES)) {
    for (const key of Object.keys(p.look)) assert.ok(fields.has(key), id + '.' + key);
    if (isBuilt(id)) assert.equal(paletteOf(8, id), p.music);
  }
  assert.deepEqual([paletteOf(8), paletteOf(8, null), paletteOf(3), paletteOf(5)], [1, 1, 0, 1], 'no zone and the story as 3.6.0');
  assert.equal(paletteOf(8, 'windmill'), 2, '4.0.0 풍차 언덕 plays 솔숲\'s harp (no new score: the M4 brief §1.5 item 4)');
  assert.equal(paletteOf(8, 'flower'), 0, '3.9.0 꽃밭 plays the meadow\'s marimba');
  assert.equal(paletteOf(8, 'brook'), 6, '버섯 개울 plays the spring tune');
});

test('3.7.0 the winter leaders keep their seats: seeds 1-5, endless waves 49-144 seat them where 3.6.0 did', () => {
  // Recorded from 3.6.0 (3befe60): every group of k49-144 that holds a winter leader, as k:group:leader:seat. The lineup is a function of the lap,
  // so every seed gives the same.
  const WAS = ('54:0:frostfox:boar 66:0:owl:crowking 70:0:hedgeking:moleking 78:1:antking:moleking 82:0:frostfox:moleking 86:0:owl:crowking ' +
    '90:0:hedgeking:boar 93:0:antking:kingbeetle 112:0:hedgeking:moleking 114:0:owl:crowking 126:0:antking:boar 126:1:frostfox:moleking ' +
    '132:1:hedgeking:kingbeetle 134:0:owl:crowking 138:2:owl:crowking 141:0:antking:kingbeetle').split(' ');
  const WINTER = ['owl', 'antking', 'frostfox', 'hedgeking'];
  for (let seed = 1; seed <= 5; seed++) {
    const c = forest(48, seed), now = [];
    for (let k = 49; k <= 144; k++) for (const [i, g] of waveSpec(c, OFF + k).groups.entries()) if (WINTER.includes(g.enemy)) now.push(`${k}:${i}:${g.enemy}:${g.seat ?? ''}`);
    assert.deepEqual(now, WAS, 'seed ' + seed);
  }
});

test('3.7.0 the masters: 독수리 대장 takes only the crow king\'s replayed seats inside 솔숲, exactly k36, 38, 42 and 162 in years 1-2', () => {
  // 3.8.0 봄숲: 수달 대장 is 버섯 개울's master (data/endless-leaders.js), on its replayed ground seats, one master a wave. 3.9.0: 꽃사마귀 여왕
  // 꽃밭's, by the same rule.
  // 4.0.0: 큰뿔 사슴 풍차 언덕's, by the same rule.
  assert.deepEqual(MASTERS, { pine: 'eagle', flower: 'mantis', windmill: 'stag', brook: 'otterking' });
  const { species, first } = seatsOf(WAVES, 8), LAP = 48;
  // The seats each wave plays against 3.6.0's lineup (lapLineup): a seat differs only where a master sits, and then it is a seat the replay kept
  // (not one a winter leader took) of the master's kind (flying for the eagle: the crow king's; on foot for the otter king: never the king beetle's),
  // in its zone's wave, and the wave's first such seat (3.8.0: one master a wave). The lineup is the lap's, so every seed agrees.
  for (let seed = 1; seed <= 5; seed++) {
    const c = forest(24, seed), eagles = [], otters = [], mantises = [], stags = [];
    for (let k = 1; k <= (seed === 1 ? 720 : 264); k++) {
      const lap = Math.floor((k - 1) / LAP), local = (k - 1) % LAP, was = lapLineup(species, lap), zone = builtZoneAt(k)?.id;
      const played = waveSpec(c, OFF + k).groups.filter(g => isSeat(g.enemy));
      assert.equal(played.length, (first[local + 1] ?? species.length) - first[local], `k${k}`);
      let taken = false;
      played.forEach((g, i) => {
        const n = first[local] + i, kept = was[n] === species[n];
        const master = !taken && kept && (zone === 'pine' ? species[n] === 'crowking' :
          ['brook', 'flower', 'windmill'].includes(zone) && species[n] !== 'kingbeetle' && !ENEMIES[species[n]].traits.includes('flying')) ? MASTERS[zone] : null;
        assert.equal(g.enemy, master ?? was[n], `seed ${seed} k${k} seat ${n}`);
        if (!master) return;
        taken = true;
        (master === 'eagle' ? eagles : master === 'mantis' ? mantises : master === 'stag' ? stags : otters).push(k);
        // The seat's health and bounty (seated): the eagle's health is the crow king's, so its scale stays the seat's; the otter king's is the seat's
        // by its scale.
        assert.equal(g.seat, species[n]);
        if (master === 'eagle') assert.equal(g.hpScale ?? 1, 1);
        else assert.ok(Math.abs(g.hpScale - ENEMIES[species[n]].hp / ENEMIES[master].hp) < 1e-9, `k${k} ${g.hpScale}`);
      });
    }
    assert.deepEqual(eagles.filter(k => k <= 264), [36, 38, 42, 162], 'seed ' + seed);
    assert.deepEqual(otters.filter(k => k <= 264), [102, 108, 118, 222], 'seed ' + seed);
    assert.deepEqual(mantises.filter(k => k <= 264), [60, 64, 174, 178, 186], 'seed ' + seed);
    assert.deepEqual(stags.filter(k => k <= 264), [78, 90, 208], 'seed ' + seed);
    if (seed === 1) assert.deepEqual(eagles.filter(k => k > 264), [276, 282, 402, 516], 'later years: the pine zones of years 3-5');
  }
  // withMasters alone: no ground seat, no king beetle, no winter leader's seat, nothing outside a built zone other than 겨울숲 (k121-144 is winter).
  const one = (seat, k) => withMasters([seat], [seat], 0, () => k)[0];
  assert.deepEqual(['crowking', 'boar', 'moleking', 'kingbeetle'].map(id => one(id, 36)), ['eagle', 'boar', 'moleking', 'kingbeetle']);
  assert.deepEqual([24, 25, 48, 49, 121, 144, 145, 168, 169].map(k => one('crowking', k)),
    ['crowking', 'eagle', 'eagle', 'crowking', 'crowking', 'crowking', 'eagle', 'eagle', 'crowking']);
  assert.deepEqual(withMasters(['owl'], ['crowking'], 1, () => 36), ['owl'], 'a winter leader\'s seat stays its');
  // 3.8.0: 버섯 개울's otter king takes a ground seat (never the king beetle's, never a flyer's), and only the first a wave.
  assert.deepEqual(['crowking', 'boar', 'moleking', 'kingbeetle'].map(id => one(id, 102)), ['crowking', 'otterking', 'otterking', 'kingbeetle']);
  assert.deepEqual([96, 97, 120, 121, 217].map(k => one('boar', k)), ['stag', 'otterking', 'otterking', 'boar', 'otterking']);
  assert.deepEqual(withMasters(['boar', 'moleking'], ['boar', 'moleking'], 4, () => 222), ['otterking', 'moleking'], 'one master a wave');
  assert.deepEqual(withMasters(['crowking', 'crowking'], ['crowking', 'crowking'], 0, () => 36), ['eagle', 'crowking'], 'in 솔숲 too');
  // 3.9.0: 꽃밭's 꽃사마귀 여왕 the same way as the otter king.
  assert.deepEqual(['crowking', 'boar', 'moleking', 'kingbeetle'].map(id => one(id, 60)), ['crowking', 'mantis', 'mantis', 'kingbeetle']);
  assert.deepEqual([48, 49, 72, 73, 169].map(k => one('moleking', k)), ['moleking', 'mantis', 'mantis', 'stag', 'mantis']);
  // 4.0.0: 풍차 언덕's 큰뿔 사슴 the same way (k73-96, 193-216, ...).
  assert.deepEqual(['crowking', 'boar', 'moleking', 'kingbeetle'].map(id => one(id, 78)), ['crowking', 'stag', 'stag', 'kingbeetle']);
  assert.deepEqual([72, 73, 96, 97, 193, 216, 217].map(k => one('boar', k)), ['mantis', 'stag', 'stag', 'otterking', 'stag', 'stag', 'otterking']);
  assert.ok(ENEMIES.stag.master && ENEMIES.stag.boss && !ENEMIES.stag.traits.includes('flying'));
  assert.ok(ENEMIES.eagle.master && ENEMIES.eagle.traits.includes('flying') && ENEMIES.eagle.hp === ENEMIES.crowking.hp);
});

test('3.7.0 철 손님: in 솔숲 a squad comes in 55% of the waves and the 제비 joins the pick at weight 3, paid out of the wave; elsewhere 35% and no 제비', () => {
  // 3.8.0 봄숲: 버섯 개울 is a built zone too: its squads come as 솔숲's, with the 수달 at weight 3 in the 제비's place. 3.9.0: 꽃밭's with the 도롱뇽.
  // 4.0.0: 풍차 언덕's 거북, a heavy body: 0.9 s between two.
  assert.deepEqual(SEASON_GUESTS, { pine: { species: 'swallow', weight: 3, size: [6, 12], interval: 0.6 },
    brook: { species: 'otter', weight: 3, size: [6, 12], interval: 0.6 }, flower: { species: 'salamander', weight: 3, size: [6, 12], interval: 0.6 },
    windmill: { species: 'turtle', weight: 3, size: [6, 12], interval: 0.9 } });
  assert.equal(SEASON_CHANCE, 0.55);
  assert.ok(ENEMIES.swallow.spring && !('swallow' in VISITORS.species), 'a spring row, not a 1부 visitor');
  assert.ok(ENEMIES.otter.spring && !('otter' in VISITORS.species), 'a spring row, not a 1부 visitor');
  // The pick's weights as visitOf has them (data/visitors.js: a forest visitor weighs VISITORS.fresh in its first epoch, else 1).
  const weightOf = (id, k) => ['swallow', 'otter', 'salamander', 'turtle'].includes(id) ? 3 : k - VISITORS.species[id].endless < FOREST.period ? VISITORS.fresh : 1;
  const tally = { pine: { eligible: 0, squads: 0, swallows: 0, expected: 0 }, other: { eligible: 0, squads: 0, swallows: 0 },
    brook: { eligible: 0, squads: 0, otters: 0, expected: 0 }, flower: { eligible: 0, squads: 0, salamanders: 0, expected: 0 },
    windmill: { eligible: 0, squads: 0, turtles: 0, expected: 0 } };
  for (let seed = 1; seed <= 100; seed++) {
    const c = forest(24, seed);
    for (let k = 25; k <= 264; k++) {
      const index = OFF + k, wave = waveSpec(c, index);
      if (wave.crunch) continue;
      const season = seasonAt(k), pine = season === 'pine', t = tally[season ?? 'other'], visit = visitOf(c, index, wave);
      assert.equal(season, ['pine', 'flower', 'windmill', 'brook'].includes(builtZoneAt(k)?.id) ? builtZoneAt(k).id : null, `k${k}`);
      t.eligible++;
      // The same hash decides as before; only the line moves.
      if (mix(seed, index, VISIT_SALT.wave) >= (season ? SEASON_CHANCE : VISITORS.endlessChance)) { assert.equal(visit, null); continue; }
      if (!visit) continue;
      t.squads++;
      if (visit.enemy === 'otter') { t.otters++; assert.equal(season, 'brook', `seed ${seed} k${k}: a 수달 only in 버섯 개울`); continue; }
      if (visit.enemy === 'salamander') { t.salamanders++; assert.equal(season, 'flower', `seed ${seed} k${k}: a 도롱뇽 only in 꽃밭`); continue; }
      if (visit.enemy === 'turtle') { t.turtles++; assert.equal(season, 'windmill', `seed ${seed} k${k}: a 거북 only in 풍차 언덕`);
        assert.ok(visit.count >= 6 && visit.count <= 12 && visit.interval === 0.9); continue; }
      if (visit.enemy !== 'swallow') continue;
      t.swallows++;
      assert.ok(pine, `seed ${seed} k${k}: a 제비 only in 솔숲`);
      assert.ok(visit.count >= 6 && visit.count <= 12 && visit.interval === 0.6);
      // Its health is the wave's: its bodies at their wave health, once each, taken out of the ordinary animals' share (keep).
      const hp = visit.count * enemyHp(c, 'swallow', visit.path, index, false, null, 1);
      assert.ok(Math.abs(visit.hp / hp - 1) < 1e-9 && visit.keep > 0.5 && visit.keep < 1);
    }
    // The 제비's expected share of 솔숲's squads: its weight over the pool's at each wave.
    for (let k = 25; k <= 264; k++) {
      const season = seasonAt(k);
      if (!season) continue;
      const visit = visitOf(c, OFF + k);
      if (!visit) continue;
      const pool = [...Object.keys(VISITORS.species).filter(id => VISITORS.species[id].endless <= k), SEASON_GUESTS[season].species];
      tally[season].expected += 3 / pool.reduce((sum, id) => sum + weightOf(id, k), 0);
    }
  }
  const { pine, other, brook, flower, windmill } = tally, share = t => t.squads / t.eligible;
  assert.ok(Math.abs(share(pine) - 0.55) <= 0.03, '솔숲: a squad in ' + share(pine).toFixed(3));
  assert.ok(Math.abs(share(brook) - 0.55) <= 0.04, '버섯 개울: a squad in ' + share(brook).toFixed(3));
  assert.ok(Math.abs(brook.otters / brook.squads - brook.expected / brook.squads) < 0.04,
    `the 수달 in ${(brook.otters / brook.squads).toFixed(3)} of 버섯 개울's squads, its weight says ${(brook.expected / brook.squads).toFixed(3)}`);
  assert.ok(Math.abs(share(flower) - 0.55) <= 0.04, '꽃밭: a squad in ' + share(flower).toFixed(3));
  assert.ok(Math.abs(flower.salamanders / flower.squads - flower.expected / flower.squads) < 0.04,
    `the 도롱뇽 in ${(flower.salamanders / flower.squads).toFixed(3)} of 꽃밭's squads, its weight says ${(flower.expected / flower.squads).toFixed(3)}`);
  assert.ok(Math.abs(share(windmill) - 0.55) <= 0.04, '풍차 언덕: a squad in ' + share(windmill).toFixed(3));
  assert.ok(Math.abs(windmill.turtles / windmill.squads - windmill.expected / windmill.squads) < 0.04,
    `the 거북 in ${(windmill.turtles / windmill.squads).toFixed(3)} of 풍차 언덕's squads, its weight says ${(windmill.expected / windmill.squads).toFixed(3)}`);
  assert.ok(Math.abs(share(other) - 0.35) <= 0.03, 'elsewhere: a squad in ' + share(other).toFixed(3));
  assert.equal(other.swallows, 0);
  assert.ok(Math.abs(pine.swallows / pine.squads - pine.expected / pine.squads) < 0.03,
    `the 제비 in ${(pine.swallows / pine.squads).toFixed(3)} of 솔숲's squads, its weight says ${(pine.expected / pine.squads).toFixed(3)}`);
  // The story never reads it: its waves numbered like 솔숲's (global waves 73-96) bring only 1부 visitors.
  let story = null, numbered = 0;
  createSim({ seed: 1, practice: true }, ctx => { story = ctx; });
  for (let chapter = 6; chapter <= 20; chapter++) for (let seed = 1; seed <= 24; seed++) {
    Object.assign(story.s, { chapter, mode: 'story' }); story.s.run.seed = seed;
    for (let index = firstGlobal(story), last = index + waveCount(story); index < last; index++) {
      if (!seasonAt(index - OFF)) continue;
      numbered++;
      const visit = visitOf(story, index);
      assert.ok(!visit || visit.enemy in VISITORS.species, `stage ${chapter} wave ${index}: ${visit?.enemy}`);
    }
  }
  assert.ok(numbered > 200, numbered + ' story waves');
});

test('3.7.0 겨울숲\'s omens: one an epoch, drawn from the seed, never the last one again, only in a built winter zone and never below k121', () => {
  assert.equal(WINTER_OMENS.salt, 0xd2c1);
  // The first year's winter leaves out the dark, the wind and the fog (the deep forest's gate; forest-year.js says why).
  assert.deepEqual(WINTER_OMENS.firstYearSkip, ['night', 'gale', 'skyfog']);
  assert.deepEqual([121, 127, 133, 139].map(k => winterOmen(1, k)), ['swarmnight', 'meltroad', 'harvest', 'hoarfrost'], 'seed 1\'s first winter');
  for (const id of WINTER_OMENS.ids) assert.ok(OMENS[id] && OMEN_FX[id], id);
  const seen = new Set();
  for (let seed = 1; seed <= 60; seed++) {
    let last = null;
    for (let k = 1; k <= 520; k++) {
      const id = winterOmen(seed, k), z = builtZoneAt(k);
      assert.equal(id !== null, z?.id === 'winter', `seed ${seed} k${k}`);
      if (k < 121) assert.equal(id, null);
      if (!id) { if (z?.id !== 'winter') last = null; continue; }
      assert.ok(WINTER_OMENS.ids.includes(id));
      if (z.year === 1) assert.ok(!WINTER_OMENS.firstYearSkip.includes(id), `seed ${seed} k${k}: not in the first year`);
      assert.equal(winterOmen(seed, k), id, 'the same answer every time');
      if (z.local % 6) assert.equal(id, winterOmen(seed, k - 1), 'one omen an epoch');
      else if (z.epoch > 0) assert.notEqual(id, last, `seed ${seed} k${k}: never the previous epoch's`);
      last = id; seen.add(id);
    }
  }
  assert.deepEqual([...seen].sort(), [...WINTER_OMENS.ids].sort(), 'every omen comes up');
  // The sim's rules read it: an animal's own wave (a global index) or, with none, the wave being played; the story and the rest of the forest read nothing.
  const c = forest(130);
  for (const k of [120, 121, 127, 133, 144, 145, 241]) {
    const id = winterOmen(1, k);
    assert.equal(omenFx(c, OFF + k), id ? OMEN_FX[id] : null, `k${k}`);
    c.s.wave.latestIndex = k - 1;
    assert.equal(omenFx(c), id ? OMEN_FX[id] : null, `k${k} now`);
  }
  let story = null;
  createSim({ seed: 1, mode: 'story', practice: true }, ctx => { story = ctx; });
  assert.equal(omenFx(story, OFF + 130), null);
});

test('3.7.0 snow stops only in 솔숲 (3.8.0: and 버섯 개울, 3.9.0: and 꽃밭, 4.0.0: and 풍차 언덕); the other zones keep 3.6.0\'s', () => {
  const at = k => snowing({ mode: 'endless', chapter: 8, endless: { current: k } });
  for (let k = 0; k <= 300; k++) assert.equal(at(k), !['pine', 'flower', 'windmill', 'brook'].includes(builtZoneAt(k)?.id), `k${k}`);
  assert.deepEqual([24, 25, 48, 49, 72, 73, 121, 145, 168, 169].map(at), [true, false, false, false, false, false, true, false, false, false]);
  assert.deepEqual([96, 97, 120, 121, 217].map(at), [false, false, false, true, false], '버섯 개울 has petals, not snow');
  assert.equal(snowing({ mode: 'endless', chapter: 1 }), true, 'a state with no endless record snows as before');
  assert.equal(snowing({ mode: 'story', chapter: 1 }), false);
});

test('3.7.0 the refund window: in the countdown before a built zone, three towers sell for all they took, the fourth for 70%', () => {
  const c = forest(24), s = c.s;
  s.money = 1e6;
  const plots = s.plots.filter(p => p.open && p.towerId == null).slice(0, 5);
  const sell = p => { s.hero.padPlotId = p.id; const before = s.money; assert.equal(padCommand(c, { type: 'sell', plotId: p.id }), undefined); return s.money - before; };
  const build = p => { s.hero.padPlotId = p.id; assert.equal(padCommand(c, { type: 'build', plotId: p.id, family: 'sling' }), undefined);
    const t = s.towers.find(q => q.plotId === p.id); t.buildT = 99; return t; };
  const cost = t => t.invested + c.plotById.get(t.plotId).paid, part = t => Math.floor(cost(t) * Math.round(100 * PAD.refund) / 100);
  const towers = plots.map(build);
  s.phase = 'countdown';
  // The countdown's checkpoint, with the five towers standing (a retry or a reload goes back to it).
  c.checkpoint(s.wave.next);
  assert.equal(builtZoneAt(s.wave.next - OFF).local, 0);
  assert.equal(REFUND.sells, 3);
  // The tray's price says it while the window is open (towerInfo sellValue); a wave pays the usual 70%.
  const info = t => SIMS.get(c).towerInfo(t.id).sellValue;
  assert.equal(info(towers[0]), cost(towers[0]));
  s.phase = 'wave';
  assert.equal(info(towers[0]), part(towers[0]));
  s.phase = 'countdown';
  const got = towers.slice(0, 4).map(t => sell(c.plotById.get(t.plotId)));
  assert.deepEqual(got, [cost(towers[0]), cost(towers[1]), cost(towers[2]), part(towers[3])]);
  assert.equal(info(towers[4]), part(towers[4]), 'the window is spent');
  assert.ok(part(towers[3]) < cost(towers[3]));
  // A retry (or a reload) puts the towers back but not the window: its checkpoint may already hold the window's sales (settleBoard), so a
  // restored countdown counts it as spent (the count is runtime only).
  restore(c, c.cp.wave, 'retry');
  s.phase = 'countdown';
  assert.equal(s.towers.length, 5, 'the towers stand again');
  assert.equal(info(s.towers.find(q => q.plotId === plots[0].id)), part(towers[0]));
  assert.equal(sell(plots[4]), part(towers[4]));
  assert.equal(sell(plots[0]), part(towers[0]));
  // The countdown before k26, inside the zone, pays the usual rate.
  const d = forest(25), t = (d.s.money = 1e6, (() => { const p = d.s.plots.find(q => q.open && q.towerId == null); d.s.hero.padPlotId = p.id;
    padCommand(d, { type: 'build', plotId: p.id, family: 'sling' }); return d.s.towers.find(q => q.plotId === p.id); })());
  d.s.phase = 'countdown';
  const before = d.s.money; padCommand(d, { type: 'sell', plotId: t.plotId });
  assert.equal(d.s.money - before, Math.floor((t.invested + d.plotById.get(t.plotId).paid) * Math.round(100 * PAD.refund) / 100));
  assert.equal(c.zoneSells.n, Infinity, 'the counter lives on the context, not in the state');
  assert.ok(!('zoneSells' in s));
});

test('3.8.0 the refund window opens in the countdowns before 버섯 개울 too (k96 and k216): three towers sell for all they took, the fourth for 70%', () => {
  for (const k of [96, 216]) {
    const c = forest(k), s = c.s;
    s.money = 1e6;
    const plots = s.plots.filter(p => p.open && p.towerId == null).slice(0, 4);
    const towers = plots.map(p => { s.hero.padPlotId = p.id; assert.equal(padCommand(c, { type: 'build', plotId: p.id, family: 'sling' }), undefined);
      const t = s.towers.find(q => q.plotId === p.id); t.buildT = 99; return t; });
    const cost = t => t.invested + c.plotById.get(t.plotId).paid, part = t => Math.floor(cost(t) * Math.round(100 * PAD.refund) / 100);
    s.phase = 'countdown';
    c.checkpoint(s.wave.next);
    assert.deepEqual([builtZoneAt(s.wave.next - OFF).id, builtZoneAt(s.wave.next - OFF).local], ['brook', 0], `k${k + 1}`);
    const got = towers.map(t => { s.hero.padPlotId = t.plotId; const before = s.money; padCommand(c, { type: 'sell', plotId: t.plotId }); return s.money - before; });
    assert.deepEqual(got, [cost(towers[0]), cost(towers[1]), cost(towers[2]), part(towers[3])], `k${k}`);
  }
});

test('3.7.0 the 숲지기 festival: k145\'s start drops one forced 777 crate by the barn, twice as long, and spends the pity; a retry does not drop it again', () => {
  const c = forest(144), s = c.s;
  s.slotPity = { jackpotIn: 4 };
  startWave(c, false);
  const types = c.events.map(e => e.type);
  assert.deepEqual(types.slice(0, 4), ['checkpoint', 'zoneEnter', 'crateDrop', 'festival'], 'right after the checkpoint');
  assert.deepEqual(of(c, 'zoneEnter'), [{ type: 'zoneEnter', zone: 'pine', year: 2 }]);
  assert.deepEqual(of(c, 'festival'), [{ type: 'festival', year: 1 }]);
  assert.equal(s.crates.length, 1);
  const q = s.crates[0], door = c.data.MAP.barn.doors.S;
  assert.deepEqual([q.force, q.ttl], ['jackpot', 2 * CRATE.ttl]);
  const near = c.data.MAP.crateSpots.reduce((b, p) => (p.x - door[0]) ** 2 + (p.z - door[1]) ** 2 < (b.x - door[0]) ** 2 + (b.z - door[1]) ** 2 ? p : b);
  assert.deepEqual([q.x, q.z], [near.x, near.z], 'the spot nearest the front door, in sight of the camera');
  assert.deepEqual([q.x, q.z], [-1, 5]);
  // Opened: a 777, and the pity is spent.
  Object.assign(s.hero, { x: q.x, z: q.z });
  c.events.length = 0;
  for (let i = 0; s.crates.length && i < 1000; i++) crates(c);
  assert.equal(of(c, 'crateRoll')[0]?.tier, 'jackpot');
  assert.equal(s.slotPity.jackpotIn, 0);
  // A retry (or a reload) goes back to before the wave's start (the crate with it) and the start drops none: only k145's first start does, as
  // a milestone's gift (perks.js grantGift), since a settled sale may have kept the first one's buffs in the checkpoint.
  restore(c, c.cp.wave, 'retry');
  assert.equal(s.crates.length, 0);
  c.events.length = 0;
  startWave(c, false);
  assert.deepEqual(of(c, 'zoneEnter'), [{ type: 'zoneEnter', zone: 'pine', year: 2 }], 'the band says the zone again');
  assert.equal(of(c, 'festival').length, 0);
  assert.equal(s.crates.length, 0);
  // The other starts: a zone's first wave says so (winter k121, pine k25; 3.9.0: flower k49), no festival before k145 or between.
  for (const [k, zone] of [[24, { zone: 'pine', year: 1 }], [120, { zone: 'winter', year: 1 }], [25, null], [48, { zone: 'flower', year: 1 }], [49, null],
    [145, null], [264, { zone: 'pine', year: 3 }]]) {
    const d = forest(k);
    startWave(d, false);
    assert.deepEqual(of(d, 'zoneEnter').map(({ zone, year }) => ({ zone, year })), zone ? [zone] : [], `k${k + 1}`);
    assert.equal(of(d, 'festival').length, k + 1 === 265 ? 1 : 0, `k${k + 1}`);
  }
  // The call sits right after the checkpoint in startWave (one line).
  const waves = readFileSync(new URL('../src/sim/waves.js', import.meta.url), 'utf8');
  assert.match(waves, /c\.checkpoint\(index\);\n.*\n  yearStart\(c,index\);/);
});

test('3.7.0 the wheel\'s words: 해요체, each part at most 16 syllables, the strings of the brief', () => {
  assert.deepEqual(ZONE_TEXT.pine, { name: '솔숲', enter: '솔숲에 들어왔어요! · 송진에선 느려지고 불이 오래 타요', chip: '송진', rule: '송진 자리에선 동물이 느려져요 · 그 위의 불은 두 배 오래 타요' });
  assert.deepEqual(ZONE_TEXT.winter, { name: '겨울숲', enter: '겨울숲에 들어왔어요! · 겨울 징조가 돌아왔어요' });
  assert.equal(YEAR_TEXT.calendar(5), '다음 숲까지 5웨이브');
  assert.equal(YEAR_TEXT.forecast(2, '솔숲'), '숲 변화 · 2웨이브 뒤 · 솔숲');
  assert.equal(YEAR_TEXT.refund, '숲이 바뀌기 전이에요 · 초소 셋까지 제값에 팔아요');
  assert.equal(YEAR_TEXT.festival(1), '숲지기 1년 잔치! 황금 보급이에요 · 빛기둥으로 달려가요');
  assert.equal(YEAR_TEXT.notice, '끝없는 숲에 계절이 돌아요 · 지나온 숲의 선물을 받았어요');
  assert.equal(YEAR_TEXT.record(1, '솔숲'), '1년째 · 솔숲');
  assert.equal(YEAR_TEXT.sign(2), '숲지기 2년');
  const syllables = part => (part.match(/[가-힣0-9]/g) ?? []).length;
  const lines = [...Object.values(ZONE_TEXT).flatMap(z => Object.values(z)), YEAR_TEXT.calendar(24), YEAR_TEXT.forecast(2, '겨울숲'), YEAR_TEXT.refund,
    YEAR_TEXT.festival(1), YEAR_TEXT.notice, YEAR_TEXT.record(1, '겨울숲'), YEAR_TEXT.sign(1)];
  for (const line of lines) for (const part of line.split('·')) assert.ok(syllables(part) <= 16, part);
  for (const line of [ZONE_TEXT.pine.enter, ZONE_TEXT.pine.rule, ZONE_TEXT.winter.enter, YEAR_TEXT.refund, YEAR_TEXT.festival(1), YEAR_TEXT.notice])
    assert.match(line, /(요|요!)$/, line);
});

test('3.7.0 the barn\'s sign: from k145 a plank on the roof says the years kept, painted again only when the count changes; none before it or off the forest', async () => {
  const THREE = await import('three');
  const { BarnSign, SIGN } = await import('../src/view/barn-sign.js');
  // A canvas whose pen records the words it writes (every other call is a no-op, every style is kept).
  const said = [], pen = new Proxy({}, { get: (t, k) => k === 'fillText' ? text => said.push(text) : k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
  const scene = new THREE.Scene(), sign = new BarnSign(scene, () => ({ width: 0, height: 0, getContext: () => pen }));
  const at = (k, mode = 'endless') => ({ mode, endless: { current: k }, barn: { x: 2, z: -1 } });
  sign.update(at(144));
  assert.equal(scene.children.length, 0, 'nothing is made before the first festival');
  sign.update(at(145));
  const [plank] = scene.children;
  assert.ok(plank.visible);
  assert.deepEqual(plank.position.toArray(), [2, SIGN.y, -1 + SIGN.z], 'on the barn, on its roof\'s south slope');
  assert.deepEqual(said, ['숲지기 1년']);
  sign.update(at(150));
  assert.equal(said.length, 1, 'the same count is not painted again');
  sign.update(at(265));
  assert.deepEqual(said, ['숲지기 1년', '숲지기 2년']);
  sign.update(at(30, 'story'));
  assert.equal(plank.visible, false, 'the story has no sign');
  sign.dispose();
  assert.equal(scene.children.length, 0);
  // One block in view/index.js: made with the scene, updated with the village, freed with it.
  const view = readFileSync(new URL('../src/view/index.js', import.meta.url), 'utf8');
  assert.match(view, /const barnSign = new BarnSign\(stage\.scene\);/);
  assert.match(view, /village\.update\(s, dt, clock, camera\.overview\);\n    barnSign\.update\(s\);/);
  assert.match(view, /village\.clear\(\);\n      barnSign\.dispose\(\);/);
});
