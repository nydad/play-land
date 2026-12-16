// 3.8.0 봄숲 아기 다람쥐 (M2-build §3.b, sim/events.js): when a squirrel comes (2부 stages 2-4, the endless forest from k28), where it sits, the
// toad and the pouch leaving the run's stream as it was, the stage-2 card paid once a run, and s.event living only while a squirrel waits.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { nextChapter, startWave, firstGlobal, waveSpec, groupCount } from '../src/sim/waves.js';
import { applyForest, headScale } from '../src/sim/forest.js';
import { walkable } from '../src/sim/world.js';
import { baseBounty } from '../src/sim/economy.js';
import { eventWave, endlessEventAt, storyEventWave, eventSpots, eventSpot } from '../src/sim/events.js';
import { EVENT } from '../src/data/events.js';
import { DT, ENDLESS } from '../src/data/constants.js';
import { ENEMIES, TRANSFORMS } from '../src/data/enemies.js';
import { zoneAt } from '../src/data/forest-year.js';
import { forestLayout } from '../src/data/endless-forest.js';
import { SPRING_LEGAL, dealOf } from '../src/data/spring/layout.js';
import { SPRING_CHAPTERS } from '../src/data/spring/chapters.js';
import { SPRING_WAVES } from '../src/data/spring/waves.js';
import { orderOf } from '../src/data/campaigns.js';

const OFF = ENDLESS.offset, E = EVENT.squirrel;
const SAVE_OPTIONS = { runId: 'aa00000000000007', manualUpgrade: true, holdIntro: true, nearTowers: true, autoBuild: false };
const plain = v => JSON.parse(JSON.stringify(v));
// A 2부 run at the opening of `stage` (practice, so the context is handed over), as tests/spring-deal.test.mjs makes it.
function springAt(seed, stage) {
  let c = null;
  const sim = createSim({ seed, campaign: 'spring', practice: true }, x => { c = x; });
  for (let st = 2; st <= stage; st++) { c.s.stats.chapterTimes.push(60); nextChapter(c); }
  return { sim, c };
}
// The run as if the stage's waves before `wave` (1-based) were played, then that wave started (its checkpoint, its squirrel).
function startAt(sim, c, wave, before = () => {}) {
  const w = c.s.wave, first = firstGlobal(c);
  w.latestIndex = wave - 2; w.latest = first + wave - 2; w.next = first + wave - 1;
  before(c);
  sim.drainEvents();
  startWave(c, false);
  return first + wave - 1;
}
// An endless run with endless wave k started (the forest shows its board first, as startWave does).
function endlessAt(seed, k) {
  let c = null;
  const sim = createSim({ seed, mode: 'endless', practice: true }, x => { c = x; });
  const w = c.s.wave;
  w.latest = OFF + k - 1; w.latestIndex = k - 2; w.next = OFF + k;
  c.s.endless.current = c.s.endless.wave = k - 1;
  sim.drainEvents();
  startWave(c, false);
  return { sim, c };
}
// The stage's event wave of this run, from the chapter row.
const storyWave = (c, stage = c.s.chapter) => storyEventWave(c.s.run.seed, stage, SPRING_CHAPTERS[stage - 1], SPRING_WAVES[stage - 1].length);
// Steps until an event of `type` comes (or `limit` ticks), returning it and every event met.
function stepUntil(sim, type, limit) {
  const seen = [];
  for (let i = 0; i < limit; i++) {
    sim.step(DT);
    for (const e of sim.drainEvents()) { seen.push(e); if (e.type === type) return { e, seen }; }
  }
  return { e: null, seen };
}
// The hero stands on the squirrel, and one tick passes.
function reach(sim) {
  const s = sim.state;
  s.hero.x = s.event.x; s.hero.z = s.event.z;
  sim.step(DT);
  return sim.drainEvents();
}
const same = a => b => a.x === b.x && a.z === b.z && a.path === b.path;
const slotsOf = (c, index) => {
  const sch = c.schedules.get(c.waveById.get(index));
  return [...sch.mouths.values()].flatMap(m => m.slots).concat(sch.leaders).map(x => [x.enemy, x.path, x.at, !!x.elite]);
};
// The distance from (x, z) to a road's centre line, from its points (not the sim's segments).
function lineGap(road, x, z) {
  let best = Infinity;
  for (let i = 1; i < road.points.length; i++) {
    const [ax, az] = road.points[i - 1], [bx, bz] = road.points[i], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz;
    const u = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
    best = Math.min(best, Math.hypot(ax + dx * u - x, az + dz * u - z));
  }
  return best;
}
// Every rule of a spot: the hero can stand there, it is off the open sites and every other open road, and beside its own road's first stretch.
function obeys(c, open, spot, what) {
  assert.ok(walkable(c, spot.x, spot.z), what + ' walkable');
  for (const p of c.s.plots) if (p.open) assert.ok(Math.hypot(p.x - spot.x, p.z - spot.z) >= E.towerGap - 1e-9, what + ' site ' + p.id);
  const own = c.paths.get(spot.path);
  assert.ok(open.includes(spot.path) && !own.air, what + ' own road');
  for (const id of open) if (id !== spot.path && !c.paths.get(id).air) assert.ok(lineGap(c.paths.get(id), spot.x, spot.z) > E.roadGap, what + ' road ' + id);
  assert.ok(lineGap(own, spot.x, spot.z) <= Math.max(...E.side) + 1e-9, what + ' beside its road');
  const [mx, mz] = own.points[0];
  assert.ok(Math.hypot(spot.x - mx, spot.z - mz) <= E.from[1] + Math.max(...E.side) + 1e-9, what + ' near the mouth');
}

test('3.8.0 the squirrel\'s story waves: stage 2 wave 3; stage 3 in {3, 5} and stage 4 in {2, 3, 5} on seeds 1-500, never a debut, the visit or the last', () => {
  const seen = { 3: new Set(), 4: new Set() };
  for (let seed = 1; seed <= 500; seed++) {
    assert.equal(storyEventWave(seed, 1, SPRING_CHAPTERS[0], SPRING_WAVES[0].length), null, 'stage 1 never');
    assert.equal(storyEventWave(seed, 2, SPRING_CHAPTERS[1], SPRING_WAVES[1].length), 3);
    for (const st of [3, 4]) {
      const row = SPRING_CHAPTERS[st - 1], wave = storyEventWave(seed, st, row, SPRING_WAVES[st - 1].length);
      assert.ok((st === 3 ? [3, 5] : [2, 3, 5]).includes(wave), seed + ' stage ' + st + ': ' + wave);
      assert.ok(!(row.debut ?? []).includes(wave) && wave !== row.visit && wave < SPRING_WAVES[st - 1].length);
      seen[st].add(wave);
    }
  }
  // Act 1 leaves stage 4 all three (no debut there); the draw reaches each of them.
  assert.deepEqual([...seen[4]].sort(), [2, 3, 5]);
  // The live run asks the same: one wave of the stage, the drawn one; 1부 never.
  for (const seed of [1, 2, 3]) for (const st of [1, 2, 3, 4]) {
    const { c } = springAt(seed, st), first = firstGlobal(c), at = storyWave(c);
    for (let i = 0; i < SPRING_WAVES[st - 1].length; i++) assert.equal(eventWave(c, first + i), i + 1 === at, seed + ' ' + st + ' w' + (i + 1));
  }
  let winter = null;
  createSim({ seed: 1, practice: true }, x => { winter = x; });
  for (let index = 1; index <= 30; index++) assert.equal(eventWave(winter, index), false);
});

test('3.8.0 the squirrel\'s endless waves: k = 28 + 12j up to k300 but k100, the windmill\'s pushed one on (76 -> 77, 88 -> 89), never a group move, a bear or a multiple of 25', () => {
  const expected = new Set();
  for (let k = EVENT.endless.first; k <= 300; k += EVENT.endless.every) {
    if (k % 25 === 0) continue;
    const zone = zoneAt(k);
    expected.add(zone?.id === 'windmill' && [3, 15].includes(k - zone.first) ? k + 1 : k);
  }
  let ctx = null;
  createSim({ seed: 1, mode: 'endless', practice: true }, x => { ctx = x; });
  for (let k = 1; k <= 300; k++) {
    assert.equal(endlessEventAt(k), expected.has(k), 'k' + k);
    assert.equal(eventWave(ctx, OFF + k), expected.has(k), 'eventWave k' + k);
    if (!expected.has(k)) continue;
    assert.ok(k % 6 !== 1 && k % 48 !== 0 && k % 25 !== 0, 'k' + k);
  }
  for (let k = 1; k <= 27; k++) assert.equal(endlessEventAt(k), false, 'no squirrel in k1-27');
  for (const [from, to] of [[76, 77], [88, 89], [196, 197], [208, 209]]) assert.ok(!endlessEventAt(from) && endlessEventAt(to), from + ' -> ' + to);
  assert.equal(endlessEventAt(100), false);
  assert.ok([28, 40, 52, 64, 112].every(endlessEventAt));
});

test('3.8.0 the squirrel\'s spot: the same seed sits it on the same spot, and every candidate keeps the rules on every legal act-1 board', () => {
  // Every legal combination of stages 1-4, each on a seed that deals it.
  for (const order of ['ew', 'we']) for (let st = 1; st <= 4; st++) for (const heads of SPRING_LEGAL[order][st]) {
    let seed = 1;
    while (seed < 20000 && (orderOf(seed) !== order || JSON.stringify(dealOf(seed, st).heads) !== JSON.stringify(heads))) seed++;
    assert.ok(seed < 20000, 'a seed deals ' + order + ' ' + st + ' ' + JSON.stringify(heads));
    const { c } = springAt(seed, st), first = firstGlobal(c), open = [...dealOf(seed, st).openPaths], what = order + ' ' + st + ' ' + JSON.stringify(heads);
    const spots = eventSpots(c, first + 2);
    assert.ok(spots.length > 0, what + ' has a spot');
    for (const spot of spots) obeys(c, open, spot, what);
    assert.ok(spots.some(same(eventSpot(c, first + 2))));
  }
  // The same seed, the same spot, in two runs.
  for (const seed of [1, 2, 7]) {
    const a = springAt(seed, 2), b = springAt(seed, 2), index = firstGlobal(a.c) + 2;
    assert.deepEqual(eventSpot(a.c, index), eventSpot(b.c, index));
  }
  // The endless boards of k28-300 on seeds 1-20.
  let c = null;
  createSim({ seed: 1, mode: 'endless', practice: true }, x => { c = x; });
  const ks = [];
  for (let k = 28; k <= 300; k++) if (endlessEventAt(k)) ks.push(k);
  const first = {};
  for (let seed = 1; seed <= 20; seed++) {
    c.s.run.seed = seed; c.forestK = null; c.openRegions = null;
    for (const k of ks) {
      applyForest(c, k);
      const open = forestLayout(seed, k).open, spots = eventSpots(c, OFF + k), spot = eventSpot(c, OFF + k);
      assert.ok(spots.length > 0, 'seed ' + seed + ' k' + k + ' has a spot');
      for (const s of spots) obeys(c, open, s, 'seed ' + seed + ' k' + k);
      assert.ok(spots.some(same(spot)));
      if (seed <= 2) first[seed + ':' + k] = plain(spot);
    }
  }
  for (const seed of [1, 2]) for (const k of [28, 40]) {
    const { c: d } = endlessAt(seed, k);
    assert.deepEqual(plain({ x: d.s.event.x, z: d.s.event.z }), { x: first[seed + ':' + k].x, z: first[seed + ':' + k].z }, 'a run puts it there');
  }
});

test('3.8.0 the toad on an event wave: its draws are taken, the run stream after startWave and the other animals are as with the squirrel off', () => {
  let held = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const on = springAt(seed, 2), off = springAt(seed, 2);
    const index = startAt(on.sim, on.c, 3), same = startAt(off.sim, off.c, 3, c => { c.rules = { ...c.rules, events: false }; });
    assert.equal(index, same);
    assert.ok(on.c.s.event && !('event' in off.c.s), 'seed ' + seed);
    assert.equal(on.c.rng, off.c.rng, 'seed ' + seed + ': the stream after startWave');
    const a = slotsOf(on.c, index), b = slotsOf(off.c, index);
    assert.ok(!a.some(x => x[0] === 'toad'), 'no toad with the squirrel');
    if (b.some(x => x[0] === 'toad')) held++;
    assert.deepEqual(a, b.filter(x => x[0] !== 'toad'), 'seed ' + seed);
  }
  assert.ok(held >= 5, 'the toad would have come on ' + held + ' of 40');
  // The endless forest: no toad on its event waves, toads around them.
  let near = 0;
  for (let seed = 1; seed <= 20; seed++) for (const k of [27, 28, 29, 39, 40, 41]) {
    const { c } = endlessAt(seed, k), toad = slotsOf(c, OFF + k).some(x => x[0] === 'toad');
    if (endlessEventAt(k)) assert.ok(!toad, 'seed ' + seed + ' k' + k);
    else if (toad) near++;
  }
  assert.ok(near > 0);
});

test('3.8.0 the pouch falls on its own stream: the run stream after a rescue is the stream of the same run with no pouch, and the pouch is the formula', () => {
  let paid = 0;
  for (const seed of [1, 2, 3, 4, 5]) {
    for (const st of [3, 4]) {
      const a = springAt(seed, st), b = springAt(seed, st), at = storyWave(a.c);
      if (!at) continue;
      const index = startAt(a.sim, a.c, at); startAt(b.sim, b.c, at);
      assert.ok(a.c.s.event && b.c.s.event);
      b.c.s.hero.x = b.c.s.event.x; b.c.s.hero.z = b.c.s.event.z; delete b.c.s.event;
      const events = reach(a.sim); b.sim.step(DT); b.sim.drainEvents();
      const saved = events.find(e => e.type === 'eventSaved');
      assert.equal(saved?.reward, 'pouch', 'seed ' + seed + ' stage ' + st);
      assert.equal(a.c.rng, b.c.rng, 'the stream after the rescue');
      // The formula: half the wave's planned income, its ordinary bodies at coin value 1 times their head's scale; the acorns that fell are it.
      let planned = 0;
      for (const g of waveSpec(a.c, index).groups) {
        if (ENEMIES[g.enemy].boss) continue;
        const into = TRANSFORMS[g.enemy];
        planned += groupCount(a.c, g, undefined) * headScale(a.c, g.path) *
          (baseBounty(a.c, g.enemy, index, !!g.elite, 1) + (into ? ENEMIES[g.enemy].ability.children * baseBounty(a.c, into, index, false, 1) : 0));
      }
      assert.equal(saved.amount, Math.round(E.pouch * planned));
      assert.ok(saved.amount > 0);
      assert.equal(events.filter(e => e.type === 'coinSpawn').reduce((n, e) => n + e.value, 0), saved.amount, 'the acorns that fell');
      // A while later the two runs still draw alike.
      for (let i = 0; i < 90; i++) { a.sim.step(DT); b.sim.step(DT); }
      assert.equal(a.c.rng, b.c.rng, 'the stream 90 ticks on');
      paid++;
    }
  }
  assert.ok(paid >= 8);
  // The endless forest pays a pouch too, at its wave's income.
  const { sim, c } = endlessAt(1, 28), saved = reach(sim).find(e => e.type === 'eventSaved');
  assert.equal(saved.reward, 'pouch');
  assert.ok(saved.amount > 0 && 'event' in c.s === false);
});

test('3.8.0 the stage-2 squirrel brings one card a run: it passes the save checks, and a retry or a reload pays the pouch instead', () => {
  for (const seed of [1, 4]) {
    const { sim, c } = springAt(seed, 2), s = c.s;
    s.run.practice = false;
    startAt(sim, c, 3);
    const pending = s.perks.pending;
    const card = reach(sim).find(e => e.type === 'eventSaved');
    assert.equal(card.reward, 'card');
    assert.equal(s.perks.pending, pending + 1);
    assert.equal(s.perks.found, 2);
    for (const key of ['wave', 'chapter']) assert.equal(c.cp[key].perks.found, 2, key + ' retry point');
    // Save and load: the checks pass, the card waits, and the replayed squirrel brings acorns.
    const loaded = createSim({ save: plain(sim.save()), ...SAVE_OPTIONS });
    assert.equal(loaded.state.perks.pending, pending + 1);
    assert.equal(loaded.state.perks.found, 2);
    assert.ok(!('event' in loaded.state));
    assert.ok(stepUntil(loaded, 'eventStart', 3000).e, 'the squirrel comes again');
    assert.equal(reach(loaded).find(e => e.type === 'eventSaved').reward, 'pouch');
    assert.equal(loaded.state.perks.pending, pending + 1, 'no second card after a reload');
    // Lose the wave and retry it: the same.
    s.barn.hp = 0;
    stepUntil(sim, 'lost', 10);
    assert.equal(s.phase, 'lost');
    assert.ok(sim.cmd({ type: 'retry', from: 'wave' }).ok);
    assert.ok(!('event' in s));
    assert.ok(stepUntil(sim, 'eventStart', 3000).e, 'the retried wave brings it again');
    assert.equal(reach(sim).find(e => e.type === 'eventSaved').reward, 'pouch');
    assert.equal(s.perks.pending, pending + 1, 'no second card after a retry');
    // From the stage's start (the chapter retry point) too.
    s.barn.hp = 0;
    stepUntil(sim, 'lost', 10);
    assert.ok(sim.cmd({ type: 'retry', from: 'chapter' }).ok);
    assert.equal(s.perks.found, 2);
    assert.equal(s.perks.pending, pending + 1);
  }
});

test('3.8.0 a rescue mends the barn by EVENT.squirrel.barn up to its maximum', () => {
  for (const [missing, healed] of [[10, E.barn], [2, 2], [0, 0]]) {
    const { sim, c } = springAt(2, 4), s = c.s;
    startAt(sim, c, storyWave(c));
    s.barn.hp = s.barn.maxHp - missing;
    const saved = reach(sim).find(e => e.type === 'eventSaved');
    assert.equal(saved.barn, healed);
    assert.equal(s.barn.hp, s.barn.maxHp - missing + healed);
    assert.ok(s.barn.hp <= s.barn.maxHp);
  }
});

test('3.8.0 s.event lives only while a squirrel waits: none at the start, on a plain wave, after a rescue or after it walks home', () => {
  const { sim, c } = springAt(1, 2), s = c.s;
  assert.ok(!('event' in s));
  startAt(sim, c, 2);
  assert.ok(!('event' in s), 'wave 2 has none');
  startAt(sim, c, 3);
  assert.deepEqual(Object.keys(s.event).sort(), ['kind', 'until', 'wave', 'x', 'z']);
  assert.equal(s.event.until, E.stay);
  reach(sim);
  assert.ok(!('event' in s), 'gone once home');
  // Nobody comes: it waits EVENT.squirrel.stay s, then walks home with no penalty.
  const run = springAt(1, 2);
  startAt(run.sim, run.c, 3);
  run.c.s.hero.x = 0; run.c.s.hero.z = 0;
  const money = run.c.s.money, found = run.c.s.perks.found;
  const ticks = Math.round(E.stay / DT);
  const early = stepUntil(run.sim, 'eventLost', ticks - 2);
  assert.equal(early.e, null, 'it waits its time');
  const lost = stepUntil(run.sim, 'eventLost', 5);
  assert.ok(lost.e);
  assert.ok(!('event' in run.c.s));
  assert.equal(run.c.s.perks.found, found);
  assert.ok(run.c.s.money >= money);
  // The endless forest: none on k1-27, and one at k28 once started.
  for (const k of [1, 12, 24, 27]) assert.ok(!('event' in endlessAt(1, k).c.s), 'k' + k);
  assert.equal(endlessAt(1, 28).c.s.event.kind, 'squirrel');
});
