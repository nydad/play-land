// 6.0.0 THREAT (docs/V6.md): the acorn curve, the hordes, the two-threat waves and the leaders' bite. How hard it all is belongs to tools/v6-gates.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { practiceSim } from '../src/game/practice.js';
import { routes } from '../src/sim/world.js';
import { ENEMIES } from '../src/data/enemies.js';
import { MAP } from '../src/data/map.js';
import { namesRoad } from '../src/data/roads.js';
import { STAR, WAVE } from '../src/data/constants.js';
import { TOWERS, TOWER_ORDER, levelCost, efficiencyTable } from '../src/data/towers.js';
import { CAMPAIGNS } from '../src/data/campaigns.js';
import { V6, atStage, priceOf, tablesOf } from '../src/data/v6/index.js';
import { SHAPE, horde } from '../src/data/v6/waves.js';

const wavesOf = id => tablesOf(V6, id, CAMPAIGNS[id].data).WAVES;
// A stage 1 run whose first wave is `groups`, on the shipped curves otherwise.
const field = (groups, more = {}) => createSim({ seed: 7, holdIntro: true, manualUpgrade: true, data: { V6: { overlay: { winter: { 1: { 1: { replace: groups } } }, spring: {} }, ...more } } });
const until = (sim, seconds, done) => { const seen = []; for (let t = 0; t < seconds; t += 0.1) { sim.step(0.1); for (const e of sim.drainEvents()) seen.push(e); if (done(seen)) break; } return seen; };

test('G1 an acorn buys about the same at every level, and a little less with every star', () => {
  const { levelCost: costs, levelPower, starCost, starGrowth, starRoll } = V6.curve;
  const byLevel = [[], [], [], [], []];   // the branches differ (that is branches.js's); the price curve answers for the average family
  for (const family of TOWER_ORDER) {
    const cum = [1, 2, 3, 4, 5].map(l => { let n = 0; for (let k = 1; k <= l; k++) n += priceOf(V6, family, k); return n; });
    const old = [1, 2, 3, 4, 5].map(l => { let n = 0; for (let k = 1; k <= l; k++) n += levelCost(family, k); return n; });
    for (const row of efficiencyTable(family)) {
      byLevel[row.level - 1].push(row.ratio * levelPower[row.level - 1] * (old[row.level - 1] / cum[row.level - 1]) * (cum[0] / old[0]));
    }
    // What a star adds for an acorn (its growth and an ordinary roll), against the tower's own average.
    let held = cum[4]; const worths = [];
    for (let n = 0; n < STAR.max; n++) {
      const cost = priceOf(V6, family, 5) * STAR.priceMul[n] * atStage(starCost, n + 1), gain = starGrowth * (1 + 0.1 * starRoll) - 1, worth = gain / (cost / held);
      held += cost; worths.push(worth);
    }
    assert.ok(worths[0] > worths[1] && worths[1] > worths[2] && worths.slice(2).every(w => w < worths[1]), `${family}: ${worths.map(w => w.toFixed(2))}`);
    assert.ok(worths[4] < 0.5, `${family}: the fifth star is a wish, not a bargain`);
  }
  const mean = byLevel.map(list => list.reduce((n, v) => n + v, 0) / list.length);
  assert.ok(mean.every(v => v > 0.9 && v < 1.1), mean.map(v => v.toFixed(2)).join(' '));
  assert.ok(costs.every(k => k > 0) && starGrowth > 1);
});

test('G3 every stage brings at least two hordes, from stage 1 wave 3 on, on open roads; its lines never name a road the run may move', () => {
  for (const [campaign, stages] of [['winter', 20], ['spring', 16]]) {
    const waves = wavesOf(campaign);
    for (let stage = 1; stage <= stages; stage++) {
      const massed = waves[stage - 1].map((w, i) => ({ i: i + 1, w, n: w.groups.filter(g => g.horde).reduce((n, g) => n + g.count, 0) }))
        // (wild: winter 3-2, the wave's own crows come as one small flock that sits down in the first tree, data/v6/wild/places.js. No mass.)
        .filter(r => r.n && !(campaign === 'winter' && stage === 3 && r.i === 2 && r.n <= 20));
      assert.ok(massed.length >= 2, `${campaign} ${stage}`);
      assert.ok(stage < 6 ? massed[0].i === 3 : massed[0].i <= 4, `${campaign} ${stage}: the first horde comes in wave 3, later on as the stage's shape says (a storm is quiet until its fourth)`);
      for (const { w, n } of massed) {
        // (A mass of big bodies, wave 5 from stage 2 on, is fewer heads and a longer file: docs/V6.md section 13.)
        const small = w.groups.every(g => !g.horde || ['ant', 'mouse'].includes(g.enemy));
        assert.ok(n >= (small ? 60 : 14) && n <= (stage < 6 ? 190 : 460), `${campaign} ${stage}: ${n}`);
        for (const g of w.groups.filter(h => h.horde)) {
          assert.ok(g.delay > V6.horde.warn && g.interval * (g.count - 1) <= (['ant', 'mouse'].includes(g.enemy) ? 4 : 6.7));
          assert.ok('NEWS'.includes(g.path) && ['N', 'E', 'W', 'S'].indexOf(g.path) < Math.min(4, stage), `${campaign} ${stage} ${g.path}`);
        }
      }
      for (const [local, over] of Object.entries(V6.overlay[campaign][stage])) {
        assert.ok(local >= 1 && local <= waves[stage - 1].length);
        if (campaign === 'spring' || stage >= 6) assert.ok(!namesRoad(over.tip), `${campaign} ${stage}-${local}`);
      }
    }
  }
});

test('G2 from stage 2 on a wave sends two different threats down two roads at once, and the forecast says so', () => {
  for (const [campaign, stages] of [['winter', 20], ['spring', 16]]) {
    const waves = wavesOf(campaign);
    for (let stage = 2; stage <= stages; stage++) {
      const twins = waves[stage - 1].map(w => w.groups.filter(g => g.twin)).filter(list => new Set(list.map(g => g.path)).size >= 2);
      if (stage < 6 || ['hidden', 'twins'].includes(SHAPE[campaign][stage - 6])) assert.ok(twins.length, `${campaign} ${stage}`);
      for (const list of twins) { const by = {}; for (const g of list) (by[g.path] ??= new Set()).add(g.enemy); assert.ok(new Set(Object.values(by).map(set => [...set].sort().join())).size >= 2); }
    }
  }
  const sim = practiceSim(2, { seed: 4, skill: 'good' });
  sim.cmd({ type: 'skipIntro' });
  sim.step(0.1); sim.cmd({ type: 'callWave' });
  const seen = until(sim, 8, list => list.some(e => e.type === 'waveStart'));
  assert.ok(seen.some(e => e.type === 'waveStart'));
  const rows = sim.state.wave.preview;
  assert.deepEqual(rows.filter(r => r.twin).map(r => r.pathId).sort(), ['E', 'N']);
});

test('G3 a horde is announced, leaves its burrow as one crowd and never fills the field past its limit', () => {
  const sim = field([horde('ant', 'N', 150, { span: 3, delay: 8 })]);
  sim.cmd({ type: 'skipIntro' });
  let most = 0, out = null, all = null;
  const seen = [];
  for (let t = 0; t < 60 && !seen.some(e => e.type === 'hordeSwept'); t += 0.1) {
    sim.step(0.1); most = Math.max(most, sim.state.enemies.length);
    for (const e of sim.drainEvents()) { seen.push(e); if (e.type === 'hordeStart') out = sim.state.t; }
    if (out !== null && all === null && sim.state.hordes[0].spawned === 150) all = sim.state.t;
  }
  const warned = seen.find(e => e.type === 'hordeWarn');
  assert.ok(warned && Math.abs(warned.in - V6.horde.warn) < 0.1 && warned.count === 150);
  assert.ok(all - out < 3.5, `the crowd needs ${(all - out).toFixed(1)} s to come out`);
  assert.ok(most <= WAVE.fieldLimit);
  const swept = seen.find(e => e.type === 'hordeSwept');
  assert.equal(swept.killed + swept.leaked, 150);
  assert.equal(swept.clean, false);   // nobody built anything
  assert.ok(sim.state.barn.hp < 50, 'an unanswered horde empties half a barn');
});

test('G2 a leader bites by the health it has left: a beaten one a scratch, a fresh one more than 4.0.0 had it', () => {
  const rule = V6.threat.bossBite, bites = {};
  for (const left of [1, 0.5, 0.02]) {
    const sim = field([{ enemy: 'boar', path: 'N', count: 1, interval: 0, delay: 0, elite: false }], { stagger: null });
    sim.cmd({ type: 'skipIntro' });
    until(sim, 5, () => sim.state.enemies.length);
    const boar = sim.state.enemies[0];
    boar.hp = boar.maxHp * left; boar.d = routes(sim.map).get('N').length - 0.02;
    bites[left] = until(sim, 5, list => list.some(e => e.type === 'bossLeak')).find(e => e.type === 'bossLeak')?.bite;
  }
  const base = ENEMIES.boar.bite, want = left => base * (rule.min + (rule.max - rule.min) * left ** rule.power);
  for (const left of [1, 0.5, 0.02]) assert.ok(Math.abs(bites[left] - want(left)) < 0.5, `${left}: ${bites[left]}`);
  assert.ok(bites[1] > base && bites[0.02] < base * 0.25);
});

test('G2 the bear bites like the others and the stage goes on, unless the barn is empty', () => {
  for (const [left, lost] of [[0.1, false], [1, true]]) {
    const sim = field([{ enemy: 'bear', path: 'N', count: 1, interval: 0, delay: 0, elite: false }], { stagger: null });   // (a wounded leader would stop, dazed, first: v6-stagger.test.mjs)
    sim.cmd({ type: 'skipIntro' });
    until(sim, 5, () => sim.state.enemies.length);
    const bear = sim.state.enemies[0];
    bear.hp = bear.maxHp * left; bear.d = routes(sim.map).get('N').length - 0.02;
    const leak = until(sim, 5, list => list.some(e => e.type === 'bossLeak')).find(e => e.type === 'bossLeak');
    assert.equal(leak.lost, lost);
    assert.equal(sim.state.phase === 'lost', lost);
  }
});

test('G1 the rehearsed boards of the new rules: open sites, known families, and a table of held acorns that only rises', () => {
  const { garrisons, adapt, rehearse } = V6.curve, opens = new Map(MAP.plots.map(p => [p.id, p.chapter])), used = new Set();
  garrisons.forEach((row, i) => row.orders.forEach(([site, family, key]) => {
    assert.ok(opens.get(site) <= i + 1, `${site} is closed in stage ${i + 1}`);
    assert.ok(!used.has(site)); used.add(site);
    assert.ok(TOWERS[family].branches[key]);
  }));
  assert.equal(used.size, MAP.plots.length);
  assert.ok(rehearse > 0);
  assert.equal(adapt.expected.length, 22);
  for (let st = 3; st <= 21; st++) assert.ok(adapt.expected[st] > adapt.expected[st - 1]);
  const sim = practiceSim(4, { seed: 2, skill: 'good' }), held = sim.state.towers.reduce((n, t) => n + t.invested, 0) + sim.state.money;
  assert.ok(sim.state.towers.length >= 10, `${sim.state.towers.length} towers`);
  assert.ok(Math.abs(held / adapt.expected[4] - 1) < 0.15, `${held}`);
});

test('the overlay never touches the tables of an old run', () => {
  const old = CAMPAIGNS.winter.data;
  assert.notEqual(old.WAVES, wavesOf('winter'));
  assert.ok(old.WAVES.flat().every(w => w.groups.every(g => !g.horde && !g.twin)));
});

test('G1 the more towers stand, the dearer the next one, and only the next one; the card, the till and the swap agree', () => {
  const { crowd } = V6.curve, base = priceOf(V6, 'cannon', 1);
  assert.equal(priceOf(V6, 'cannon', 1, crowd.from), base);
  for (let n = crowd.from; n < 28; n++) assert.ok(priceOf(V6, 'cannon', 1, n + 1) >= priceOf(V6, 'cannon', 1, n) && priceOf(V6, 'cannon', 1, n) <= base * crowd.max);
  for (let level = 2; level <= 5; level++) assert.equal(priceOf(V6, 'cannon', level, 20), priceOf(V6, 'cannon', level));
  assert.equal(priceOf(null, 'cannon', 1, 20), levelCost('cannon', 1));
  const { same } = V6.curve;   // and a family's fourth tower makes every purchase of that family dearer
  for (let level = 1; level <= 5; level++) { assert.equal(priceOf(V6, 'hive', level, 0, same.from), priceOf(V6, 'hive', level)); assert.ok(priceOf(V6, 'hive', level, 0, same.from + 1) > priceOf(V6, 'hive', level)); }
  const sim = practiceSim(5, { seed: 4, skill: 'good' }), s = sim.state, free = s.plots.find(p => p.open && !p.towerId);
  const card = sim.buildOptions(free.id).find(o => o.family === 'cannon');
  assert.ok(s.towers.length > crowd.from && card.cost === priceOf(V6, 'cannon', 1, s.towers.length, 1 + s.towers.filter(t => t.type === 'cannon').length) && card.cost === sim.priceOf('cannon', 1));
});
