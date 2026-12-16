// 3.8.0 봄숲: the deal (data/spring/layout.js). The written tables are a fresh count, a seed deals the same legal board every time, the dealt waves
// walk only open heads, and a stage's board is the same after a save and a load, whatever seed the loader passes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { nextChapter, waveSpec, firstGlobal } from '../src/sim/waves.js';
import { CAMPAIGNS, orderOf } from '../src/data/campaigns.js';
import { MAP } from '../src/data/map.js';
import { ROAD_SIDES } from '../src/data/road-cues.js';
import { SPRING_LEGAL, SPRING_RESTING, ACT_MEDIAN, SPRING_MAPS, SLOTS, gatesFor, dealOf, dealAt, dealtWave } from '../src/data/spring/layout.js';
import { SPRING_WAVES } from '../src/data/spring/waves.js';
import { countLegal, BUILT_STAGES } from '../tools/spring-legal.mjs';
import { chapterBrief } from '../src/ui/briefing.js';

const plain = v => JSON.parse(JSON.stringify(v));
// A 2부 run and its sim context (practice, so preparePractice hands the context over), advanced to `stage` by the stage opening itself.
function springAt(seed, stage) {
  let c = null;
  const sim = createSim({ seed, campaign: 'spring', practice: true }, x => { c = x; });
  for (let st = 2; st <= stage; st++) { c.s.stats.chapterTimes.push(60); nextChapter(c); }
  return { sim, c };
}
const boardOf = sim => ({ plots: sim.state.plots.filter(p => p.open).map(p => p.id), paths: [...sim.state.openPaths],
  regions: sim.openRegions.map(r => r.id ?? JSON.stringify(r.rect)) });
const seedOn = order => { for (let seed = 1; ; seed++) if (orderOf(seed) === order) return seed; };
// game/save.js's load (no seed) and main.js jumpTo's (a fresh seed).
const SAVE_OPTIONS = { runId: 'aa00000000000007', manualUpgrade: true, holdIntro: true, nearTowers: true, autoBuild: false };

test('3.8.0 the written legal lists, resting sites and act medians equal a fresh count, and gatesFor rebuilds 1부\'s gates', () => {
  const count = countLegal();
  assert.deepEqual(plain(SPRING_LEGAL), count.legal);
  assert.deepEqual(plain(SPRING_RESTING), count.resting);
  assert.deepEqual(plain(ACT_MEDIAN), count.medians);
  assert.deepEqual(plain(gatesFor(MAP.regions)), plain(MAP.barricades));
  for (const order of ['ew', 'we']) for (const st of BUILT_STAGES) assert.ok(SPRING_LEGAL[order][st].length >= 1, order + ' ' + st);
});

test('3.8.0 seeds 1-200 deal a legal board on stages 1-4, the same one on a second call, and no stage past the built ones', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const order = orderOf(seed);
    for (const st of BUILT_STAGES) {
      const deal = dealOf(seed, st);
      assert.equal(deal.order, order);
      assert.ok(SPRING_LEGAL[order][st].some(heads => JSON.stringify(heads) === JSON.stringify(deal.heads)), seed + ' ' + st);
      assert.deepEqual(plain(dealOf(seed, st)), plain(deal));
      assert.deepEqual(deal.openPaths, SLOTS.filter(slot => deal.heads[slot]).map(slot => deal.heads[slot]));
    }
    assert.throws(() => dealOf(seed, BUILT_STAGES.length + 1), /noDeal/);
  }
});

test('3.8.0 every legal act-1 board: each dealt group walks an open head, and every open head gets animals in its stage', () => {
  for (const order of ['ew', 'we']) for (const st of BUILT_STAGES) for (const heads of SPRING_LEGAL[order][st]) {
    const open = SLOTS.filter(slot => heads[slot]).map(slot => heads[slot]), walked = new Set();
    for (const wave of SPRING_WAVES[st - 1]) {
      const dealt = dealtWave(wave, heads);
      assert.equal(dealtWave(wave, heads), dealt, 'memoised');
      for (const g of dealt.groups) { assert.ok(open.includes(g.path), order + ' ' + st + ' ' + g.path); walked.add(g.path); }
    }
    assert.deepEqual([...walked].sort(), [...open].sort(), order + ' ' + st + ' ' + JSON.stringify(heads));
  }
  // The live run plays the same: its open paths are its deal's, and a wave's spec is one object (the schedules match groups by identity). 4.0.0:
  // a wave after a burrow move walks the board of its own wave (layout.js dealAt).
  for (const seed of [seedOn('ew'), seedOn('we')]) for (const st of BUILT_STAGES) {
    const { sim, c } = springAt(seed, st), first = firstGlobal(c);
    assert.deepEqual(sim.state.openPaths, [...dealOf(seed, st).openPaths]);
    for (let i = 0; i < SPRING_WAVES[st - 1].length; i++) {
      const spec = waveSpec(c, first + i), open = dealAt(seed, st, i + 1).openPaths;
      assert.equal(waveSpec(c, first + i), spec);
      for (const g of spec.groups) assert.ok(open.includes(g.path), seed + ' ' + st + ' wave ' + (i + 1) + ' ' + g.path);
    }
  }
});

test('3.8.0 a stage opens the same board after a save and a load; the pine wood stays shut through act 1', () => {
  for (const seed of [seedOn('ew'), seedOn('we')]) for (const st of BUILT_STAGES) {
    const { sim } = springAt(seed, st), before = boardOf(sim);
    const loaded = createSim({ save: JSON.parse(JSON.stringify(sim.save())), ...SAVE_OPTIONS });
    assert.equal(loaded.state.chapter, st);
    assert.equal(loaded.map, SPRING_MAPS[orderOf(seed)]);
    assert.deepEqual(boardOf(loaded), before, seed + ' ' + st);
    // 3.9.0: the pine wood opens with stage 5 (솔숲), the flower wood with 9 (꽃밭); never before.
    assert.equal(before.regions.includes('northEast'), st >= 5, 'the pine wood is open from stage 5 only');
    assert.equal(before.regions.includes('southWest'), st >= 9, 'the flower wood is open from stage 9 only');
    if (st < 5) assert.ok(!before.plots.some(id => /^G\d$/.test(id)) && !before.paths.some(id => ['Nn', 'NE', 'NEb'].includes(id)));
    if (st < 9) assert.ok(!before.plots.some(id => /^R\d$/.test(id)) && !before.paths.some(id => ['Ws', 'SW', 'SWb', 'Ss'].includes(id)));
  }
});

test('3.8.0 a we save loads on we with the save\'s options and with jumpTo\'s fresh seed', () => {
  const we = seedOn('we'), ew = seedOn('ew');
  const { sim } = springAt(we, 3), save = JSON.parse(JSON.stringify(sim.save()));
  for (const options of [SAVE_OPTIONS, { ...SAVE_OPTIONS, seed: ew, difficulty: 'normal', mode: 'story' }]) {
    const loaded = createSim({ save: structuredClone(save), ...options });
    assert.equal(loaded.map, SPRING_MAPS.we);
    assert.equal(loaded.state.run.seed, we);
    assert.equal(loaded.state.run.campaign, 'spring');
    assert.equal(loaded.rules, CAMPAIGNS.spring);
    assert.deepEqual(boardOf(loaded), boardOf(sim));
  }
});

test('3.8.0 on a we board, stage 2 opens the west road: the chapter start and the briefing name its head', () => {
  const seed = seedOn('we'), { sim, c } = springAt(seed, 1);
  sim.drainEvents();
  c.s.stats.chapterTimes.push(60); nextChapter(c);
  const start = sim.drainEvents().find(e => e.type === 'chapterStart');
  const head = dealOf(seed, 2).heads.E;
  assert.equal(head, 'W');
  assert.deepEqual(start.newPaths, [head]);
  const brief = chapterBrief(sim.state);
  assert.deepEqual(brief.roads.filter(r => r.isNew).map(r => r.id), [head]);
  assert.ok(brief.dealLine.includes(ROAD_SIDES.W), brief.dealLine);
});

test('3.8.0 orderOf splits seeds 1-1000 within 45-55% each way', () => {
  let ew = 0;
  for (let seed = 1; seed <= 1000; seed++) if (orderOf(seed) === 'ew') ew++;
  assert.ok(ew >= 450 && ew <= 550, String(ew));
});
