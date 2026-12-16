// 3.4.0 자라는 끝없는 숲 (the owner: "끝없는 숲모드에서 맵 모양이 바뀌었으면해 길도 늘어나고", "끝없는숲 모드에서는 숲모양 변형을 좀 주고
// 주기적으로 구멍 위치도"): the endless forest's own board and its layout, a pure function of (run seed, endless wave) (data/endless-forest.js,
// sim/forest.js). Waves 1-24 keep the story forest (the recorded 3.4.0 state stream); from wave 25 the forest changes every six waves, on a clear field, with a breather.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Worker } from 'node:worker_threads';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { navigator } from '../src/sim/bot-nav.js';
import { waveSpec, groupCount } from '../src/sim/waves.js';
import { initWorld, startPoint } from '../src/sim/world.js';
import { spawn, queueReinforcements } from '../src/sim/enemies.js';
import { resetForest, shiftForest, liveSite } from '../src/sim/forest.js';
import { hit, payload } from '../src/sim/combat.js';
import { refresh } from '../src/sim/perks.js';
import { MAP } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { ENEMIES } from '../src/data/enemies.js';
import { ENDLESS, DT, PAD } from '../src/data/constants.js';
import { ENDLESS_MAP, FOREST, LOGICAL, SITE_BASE, RESTING, CLEARINGS, forestLayout, forestChange, changesAt, changeKind, seedK, groveOn } from '../src/data/endless-forest.js';
import { checkEndlessForest } from '../tools/validate-data.mjs';
import { driver, projection } from './_fixtures/endless-driver.mjs';

const OFF = ENDLESS.offset;
const fixture = name => JSON.parse(readFileSync(new URL('./_fixtures/endless-330-' + name + '.json', import.meta.url), 'utf8'));
const GOLDEN = JSON.parse(readFileSync(new URL('./_fixtures/endless-340-golden.json', import.meta.url), 'utf8'));
const STORY = MAP.paths.map(p => p.id).join();
const NEW = ['NE', 'SW', 'NW', 'SE'];
// The k37 start (a 3.3.0 save) moved on to the start of endless wave k, as the k100 fixture was made (tests/_fixtures, record330).
function movedTo(save, k) {
  const out = structuredClone(save), cp = out.checkpoints.wave;
  Object.assign(cp.wave, { latest: OFF + k - 1, latestIndex: k - 2, next: OFF + k });
  cp.waveStart = { called: false, bonus: 0 }; cp.skippedCountdown = 0;
  cp.endless = { current: k - 1, wave: k - 1 }; out.run.endlessBest = Math.max(out.run.endlessBest, k - 1);
  cp.tick += (k - 37) * 3600; cp.t = cp.tick * DT;
  return out;
}
// Play a save with the golden's scripted player, calling `each(sim, events)` after every step until it returns true (or `limit` ticks pass).
function play(save, each, { limit = 300000, easy = false } = {}) {
  const sim = createSim({ save: structuredClone(save), manualUpgrade: true }), drive = driver(sim);
  sim.drainEvents();
  if (easy) sim.cmd({ type: 'difficulty', value: 'easy' });
  for (let i = 0; i < limit; i++) {
    drive(); sim.step(DT);
    if (each(sim, sim.drainEvents())) return sim;
  }
  return sim;
}

test('the layout is a pure function of the seed and the endless wave: the story four through 24, then a change every six waves', () => {
  for (let k = 1; k <= 24; k++) assert.equal(forestLayout(1, k).open.join(), STORY);
  const changes = [];
  for (let k = 1; k <= 400; k++) if (changesAt(k)) changes.push(k);
  // 4.0.0 풍차 언덕: and three waves into each of its boards (extraAt: k76-94 of year 1, 196-214, 316-334; tests/windmill.test.mjs).
  const extras = [76, 82, 88, 94, 196, 202, 208, 214, 316, 322, 328, 334];
  assert.deepEqual(changes, [...Array.from({ length: 63 }, (_, j) => 25 + 6 * j), ...extras].sort((a, b) => a - b));
  assert.deepEqual([25, 49, 73, 97].map(changeKind), ['open', 'open', 'open', 'open']);
  assert.deepEqual([31, 37, 43, 55, 121].map(changeKind), ['move', 'move', 'move', 'move', 'move']);
  assert.equal(changeKind(26), null);
  // Seed 1's forest at each change (the lead's prototype, seeds 1-50 and waves up to 400, made the same).
  const trace = [];
  for (let k = 25; k <= 121; k += 6) trace.push(k + ' ' + forestLayout(1, k).open.join(','));
  assert.deepEqual(trace, [
    '25 N,E,W,S,NE', '31 Nx,E,W,S,NE', '37 Nx,Es,W,S,NE', '43 Nx,Es,W,S,NEb', '49 Nx,Es,W,S,NEb,SWb', '55 Nn,Es,W,Ss,NEb,SWb',
    '61 Nn,En,W,Ss,NEb,SW', '67 Nn,En,Ws,Ss,NE,SW', '73 Nn,En,Ws,Ss,NE,SW,NWb', '79 N,En,Ws,S,NE,SW,NWb', '85 N,E,Ws,S,NE,SWb,NWb',
    '91 N,E,W,S,NEb,SWb,NWb', '97 N,E,W,S,NEb,SWb,NWb,SEb', '103 Nx,E,W,Ss,NEb,SWb,NWb,SEb', '109 Nx,Es,W,Ss,NEb,SW,NWb,SEb',
    '115 Nx,Es,Ws,Ss,NE,SW,NWb,SEb', '121 Nx,Es,Ws,Ss,NE,SW,NW,SE']);
  assert.deepEqual(forestChange(1, 43), { k: 43, kind: 'move', moved: [4], opened: null, from: ['NE'], to: ['NEb'] });
  assert.deepEqual(forestChange(1, 25), { k: 25, kind: 'open', moved: [], opened: 4, from: [], to: ['NE'] });
  // Between changes the layout holds; every logical road digs one of its own sites.
  for (const seed of [1, 7, 99, 0xffffffff]) for (let k = 2; k <= 200; k++) {
    const before = forestLayout(seed, k - 1).open.join(), now = forestLayout(seed, k);
    if (!changesAt(k)) assert.equal(now.open.join(), before, seed + '/' + k);
    now.bases.forEach((id, i) => assert.equal(SITE_BASE[now.open[i]], id));
  }
  // The wave folds into the seed with its high bits: the counter runs to 2^40 and the layout there is the same on every call.
  const far = 2 ** 40;
  assert.ok(Number.isInteger(seedK(1, far)) && seedK(1, far) >= 0 && seedK(1, far) < 2 ** 32);
  assert.notEqual(seedK(1, far), seedK(1, far + 2 ** 32));
  assert.notEqual(seedK(1, far), seedK(1, 0));
  assert.deepEqual(forestLayout(1, far), forestLayout(1, far));
  assert.equal(forestLayout(1, far).open.length, 8);
  // The groves stay down through 24 (3.3.0's look) and reshuffle by epoch after.
  for (let i = 0; i < 7; i++) assert.equal(groveOn(1, 24, i), false);
  assert.ok([25, 31, 37, 43, 97, 103, 109].some(k => groveOn(1, k, 0) !== groveOn(1, 25, 0)));
});

// Recorded at 3.4.0: waves 1-24 matched, live to live, the same tree without the endless forest (the forest changes nothing before wave 25).
// 3.3.0's stream (276668e) differs only by the 3.4.0 tower roster, its cards and the balance pass, none of them the forest's.
test('waves 1-24 of the endless forest play exactly as recorded at 3.4.0 (seeds 1-5, the recorded state-hash stream)', async () => {
  const runs = await Promise.all(GOLDEN.runs.map(({ seed }) => new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./_fixtures/endless-golden-worker.mjs', import.meta.url), { workerData: { seed } });
    worker.once('message', resolve); worker.once('error', reject);
  })));
  assert.equal(GOLDEN.recordedAt, '3.4.0');
  for (const [i, run] of runs.entries()) {
    const was = GOLDEN.runs[i];
    // The marks first, so a break names the first ten seconds that differ.
    assert.deepEqual(run.marks, was.marks, 'seed ' + was.seed + ' marks');
    assert.deepEqual(run, was, 'seed ' + was.seed);
  }
});

test('the change waits for a clear field: forestHold, no call, then forestShift with a 25 s (opening) or 17 s (move) countdown', () => {
  const holds = [], shifts = [];
  let holdAt = null, held = 0;
  const sim = play(fixture('k24-countdown'), (sim, events) => {
    const s = sim.state;
    for (const e of events) {
      if (e.type === 'forestHold') { holds.push(e); holdAt = s.t; assert.equal(s.wave.nextIn, null); }
      if (e.type === 'forestShift') {
        shifts.push({ ...e, waited: s.t - holdAt, alive: s.enemies.length, nextIn: s.wave.nextIn, open: s.openPaths.join() });
        holdAt = null;
      }
    }
    if (holdAt !== null) {
      held++;
      assert.equal(s.wave.nextIn, null);
      assert.equal(s.wave.canCall, false);
      if (held % 300 === 0) assert.equal(sim.cmd({ type: 'callWave' }).ok, false, 'no call during the hold');
    }
    return s.wave.latest - OFF >= 32;
  });
  assert.notEqual(sim.state.phase, 'lost');
  assert.deepEqual(holds.map(e => [e.k, e.kind]), [[25, 'open'], [31, 'move']], 'one hold per change');
  const [open, move] = shifts;
  assert.deepEqual([open.k, open.kind, open.road, open.clearing, open.opened, open.closed, open.plots, open.alive, open.nextIn],
    [25, 'open', 'NE', 'northEast', ['NE'], [], ['G1', 'G2', 'G3', 'G4', 'G5'], 0, 25]);
  assert.equal(open.open, forestLayout(1, 25).open.join());
  assert.deepEqual([move.k, move.kind, move.road, move.moved, move.opened, move.closed, move.alive, move.nextIn], [31, 'move', null, ['N'], ['Nx'], ['N'], 0, 17]);
  for (const e of shifts) assert.ok(e.waited > 0 && e.waited < FOREST.maxWait, 'held ' + e.waited.toFixed(2) + ' s');
  assert.equal(sim.forestK, 32);
});

test('the hold gives up after 60 s: the forest changes with an animal still out, and the countdown keeps its breather', () => {
  let holdTick = null, shift = null, decoy = null;
  play(fixture('k24-countdown'), (sim, events) => {
    const s = sim.state;
    if (events.some(e => e.type === 'forestHold')) {
      holdTick = Math.round(s.t / DT);
      // One animal that neither dies nor walks: the field never clears.
      decoy = s.enemies.at(-1);
      decoy.hp = decoy.maxHp = 1e15; decoy.frozen = 1e9;
    }
    const e = events.find(e => e.type === 'forestShift');
    if (e) shift = { ...e, tick: Math.round(s.t / DT), alive: s.enemies.includes(decoy), nextIn: s.wave.nextIn, open: s.openPaths.join() };
    return !!shift;
  }, { limit: 60000 });
  assert.ok(holdTick !== null && shift, 'held and shifted');
  assert.equal(shift.tick - holdTick, Math.round(FOREST.maxWait / DT));
  assert.deepEqual([shift.k, shift.kind, shift.alive, shift.nextIn, shift.open], [25, 'open', true, 25, forestLayout(1, 25).open.join()]);
});

test('files spill onto the new roads in the designed shares; leaders and crowned packs keep their road; a road opens with its scouts only', () => {
  let c;
  createSim({ seed: 1, mode: 'endless', practice: true }, x => { c = x; });
  // Head shares of the replayed story files by logical road (escorts left out), seeds 1, 7 and 99 (the design's table, within 3 points).
  const want = { '25-48': { NE: 15 }, '49-72': { NE: 16, SW: 9 }, '73-96': { NE: 11, SW: 11, NW: 10 }, '97-192': { NE: 11, SW: 10, NW: 9, SE: 8 } };
  for (const [span, shares] of Object.entries(want)) {
    const [a, b] = span.split('-').map(Number), heads = {};
    let all = 0, rows = 0, maxRows = 0, waves = 0;
    for (const seed of [1, 7, 99]) {
      c.s.run.seed = seed;
      for (let k = a; k <= b; k++) {
        const roads = new Set();
        for (const g of waveSpec(c, OFF + k).groups) {
          const base = SITE_BASE[g.path];
          assert.ok(forestLayout(seed, k).open.includes(g.path), g.path + ' is dug at ' + k);
          if ((ENEMIES[g.enemy].boss || g.pack) && !g.escort) assert.ok(!NEW.includes(base), g.enemy + ' keeps its road at ' + k);
          if (g.escort) continue;
          const n = groupCount(c, g, null, c.s.chapter, null);
          heads[base] = (heads[base] ?? 0) + n; all += n; roads.add(base);
        }
        rows += roads.size; maxRows = Math.max(maxRows, roads.size); waves++;
      }
    }
    for (const [road, share] of Object.entries(shares)) {
      const got = 100 * heads[road] / all;
      assert.ok(Math.abs(got - share) <= 3, span + ' ' + road + ' ' + got.toFixed(1) + '% (designed ' + share + '%)');
    }
    assert.ok(rows / waves <= 7 && maxRows <= 8, span + ' rows ' + (rows / waves).toFixed(2) + ' max ' + maxRows);
  }
  // Wave 25: the new road brings only its scout pair (3 ants, 2 crows); the four story roads carry the replayed files.
  c.s.run.seed = 1;
  const first = waveSpec(c, OFF + 25).groups, scouts = first.filter(g => g.path === 'NE');
  assert.deepEqual(scouts.map(g => [g.enemy, g.count, g.hpScale, g.escort]), [['ant', 3, 1, 'ground'], ['crow', 2, 0.6, 'air']]);
  assert.deepEqual([...new Set(first.filter(g => !g.escort).map(g => g.path))].sort(), ['E', 'N', 'S', 'W']);
  // Through wave 24 the waves are 3.3.0's (the four story mouths' escorts, no spill).
  assert.ok(waveSpec(c, OFF + 24).groups.every(g => MAP.paths.some(p => p.id === g.path)));
});

test('3.3.0 endless saves load on the grown board: 37 rows, the layout of their wave, forestRestored once, and they replay identically', () => {
  for (const [name, k, open] of [['k1-build', 1, 23], ['k24-countdown', 24, 23], ['k37-start', 37, 28], ['k100-start', 100, 37], ['legacy21', 24, 23]]) {
    const save = fixture(name), sim = createSim({ save: structuredClone(save) }), s = sim.state, events = sim.drainEvents();
    const was = save.checkpoints.wave ?? save.checkpoints.chapter;
    assert.equal(s.plots.length, 37, name);
    assert.deepEqual(s.plots.map(p => p.id), ENDLESS_MAP.plots.map(p => p.id), name);
    assert.equal(s.plots.filter(p => p.open).length, open, name);
    assert.deepEqual(s.openPaths, forestLayout(save.run.seed, k).open, name);
    assert.deepEqual(s.towers.map(t => t.plotId).sort(), was.towers.map(t => t.plotId).sort(), name + ' towers keep their sites');
    const restored = events.filter(e => e.type === 'forestRestored');
    assert.deepEqual(restored, k >= 25 ? [{ type: 'forestRestored', k, openPaths: forestLayout(save.run.seed, k).open }] : [], name);
    // A re-save reloads to the same save, with no second forestRestored.
    const again = sim.save(), back = createSim({ save: structuredClone(again) });
    assert.equal(back.drainEvents().filter(e => e.type === 'forestRestored').length, 0, name);
    assert.deepEqual(back.save(), again, name);
    for (const cp of Object.values(again.checkpoints)) if (cp) assert.equal(cp.plots.length, 37, name);
  }
  // Two loads of the k37 save (the 3.3.0 file and its 3.4.0 re-save) replay identically through the change at 43 (3.4.2's endlessRise ends the
  // fixture's frozen board before wave 50; to 3.4.1 it saw 43, 49 and 55).
  const k37 = fixture('k37-start'), resaved = createSim({ save: structuredClone(k37) }).save();
  const replay = save => {
    let hash = '', ticks = 0;
    const shifts = [];
    play(save, (sim, events) => {
      for (const e of events) if (e.type === 'forestShift') shifts.push(e.k);
      if (++ticks % 60 === 0) hash = createHash('sha256').update(hash + projection(sim, 1e9)).digest('hex');
      return sim.state.wave.latest - OFF >= 47 || sim.state.phase === 'lost';
    }, { easy: true });
    return { hash, shifts };
  };
  const a = replay(k37), b = replay(resaved);
  assert.deepEqual(a.shifts, [43]);
  assert.equal(a.hash, b.hash);
});

test('a clearing site holds a tower only once its clearing is open; the countdown before an opening validates with its breather', () => {
  const k24 = createSim({ save: fixture('k24-countdown') }).save();
  const onG1 = save => {
    const out = structuredClone(save), cp = out.checkpoints.wave, t = cp.towers[0];
    cp.plots.find(p => p.id === t.plotId).towerId = null;
    cp.plots.find(p => p.id === 'G1').towerId = t.id; t.plotId = 'G1';
    return out;
  };
  // 3.4.0 review: judged by the furthest wave the run has reached, not the checkpoint's own. The k24 fixture was saved during wave 24 (best 24):
  // the change before wave 25 happens then, so its wave-24 checkpoint may hold a G1 tower (built in the countdown after the change and settled
  // there by a spin); a run that has not reached wave 24 may not.
  assert.equal(k24.run.endlessBest, 24);
  assert.equal(createSim({ save: onG1(k24) }).state.towers.filter(t => t.plotId === 'G1').length, 1);
  const before = onG1(k24);
  before.run.endlessBest = 23;
  assert.throws(() => createSim({ save: before }), /badSave/, 'G1 before wave 24 was reached');
  // The wave-25 start (after the change), saved by play.
  let start = null;
  play(fixture('k24-countdown'), (sim, events) => {
    if (events.some(e => e.type === 'checkpoint' && e.kind === 'wave') && sim.state.wave.latest === OFF + 25) start = sim.save();
    return !!start;
  });
  assert.ok(start, 'wave 25 started');
  const moved = createSim({ save: onG1(start) });
  assert.equal(moved.state.towers.find(t => t.plotId === 'G1')?.id, start.checkpoints.wave.towers[0].id, 'G1 holds a tower from wave 25');
  // A countdown checkpoint before wave 25 may hold 25 s (5 + the opening's 20); before wave 24 only the chapter's 5.
  const countdown = structuredClone(start);
  Object.assign(countdown.checkpoints.wave, { waveStart: null, countdownLeft: 25, skippedCountdown: 0 });
  const sim = createSim({ save: countdown });
  assert.deepEqual([sim.state.wave.nextIn, sim.state.openPaths.join(), sim.forestK], [25, forestLayout(1, 25).open.join(), 25]);
  assert.equal(sim.drainEvents().filter(e => e.type === 'forestHold').length, 0);
  const early = structuredClone(k24);
  early.checkpoints.wave.countdownLeft = 25;
  assert.throws(() => createSim({ save: early }), /badSave/);
});

test('the hero starts at the trunk corner (-6, -18) at wave 1 and after a reload at wave 200', () => {
  let c;
  createSim({ seed: 1, mode: 'endless', practice: true }, x => { c = x; });
  assert.equal(c.data.MAP, ENDLESS_MAP);
  assert.deepEqual(startPoint(c), [-6, -18]);
  const far = createSim({ save: movedTo(fixture('k37-start'), 200) }), s = far.state;
  assert.deepEqual([s.hero.x, s.hero.z], [-6, -18]);
  assert.deepEqual(s.openPaths, forestLayout(1, 200).open);
  assert.equal(s.plots.filter(p => p.open).length, 37);
});

test('a tower that reaches no open road rests (info.idle) and sells for every acorn; one that reaches any does not; the bot takes it back when short', () => {
  // The hero stands on a site's pad (the sim's own pad check arms it) before a pad command.
  const onPad = (sim, id) => {
    const s = sim.state, p = s.plots.find(q => q.id === id);
    Object.assign(s.hero, { x: p.padX, z: p.padZ }); sim.setMove(0, 0);
    for (let i = 0; i < 30; i++) sim.step(DT);
    assert.equal(s.hero.padPlotId, id);
  };
  const build = (sim, id, family = 'sling') => {
    onPad(sim, id);
    assert.equal(sim.cmd({ type: 'build', plotId: id, family }).ok, true, id + ' ' + family);
    return sim.state.towers.find(t => t.plotId === id);
  };
  const sell = (sim, t) => {
    onPad(sim, t.plotId);
    const before = sim.state.money;
    assert.equal(sim.cmd({ type: 'sell', plotId: t.plotId }).ok, true);
    return sim.state.money - before;
  };
  // 3.4.0 review: seed 1 at wave 43 digs NEb. G4's nominal 5.5 m circle misses it, but a Lv1 sling's own reach (7.59 m) does not: it shoots NEb's
  // animals, so it is no resting tower and sells for the usual share (the nominal circle alone called it idle and paid it back in full).
  const k43 = createSim({ save: movedTo(fixture('k37-start'), 43), manualUpgrade: true });
  assert.ok(k43.state.openPaths.includes('NEb'));
  const g4 = build(k43, 'G4');
  assert.equal(k43.towerInfo(g4.id).idle, undefined);
  assert.ok(k43.towerInfo(g4.id).placement.lanes.includes('NEb'));
  assert.equal(sell(k43, g4), Math.floor(g4.invested * PAD.refund));
  // No card rests on G4 (every family's Lv1 reaches a site of each road it could rest from); the build sheet's note stays off.
  assert.ok(k43.buildOptions('G4').every(o => !o.rests));
  // Wave 37 digs NE, 7.2 m from G5 at its nearest. A Lv1 leaf trap (5.75 m) there reaches no open road: it rests and sells for every acorn. A
  // Lv1 cannon (6.9 m plus a body) only grazes NE, less than COVERED of it, and still hits what passes: it does not rest.
  const k37 = createSim({ save: fixture('k37-start'), manualUpgrade: true });
  assert.ok(k37.state.openPaths.includes('NE'));
  const rests = new Map(k37.buildOptions('G5').map(o => [o.family, !!o.rests]));
  assert.deepEqual([...rests].filter(([, r]) => r).map(([f]) => f).sort(), ['dandelion', 'fountain', 'shroom', 'trap'], 'the short reaches rest; a scarecrow (a guard) never does');
  const trap = build(k37, 'G5', 'trap');
  assert.equal(k37.towerInfo(trap.id).idle, true);
  assert.equal(k37.towerInfo(trap.id).sellValue, trap.invested);
  assert.ok(k37.todo().includes('쉬는 초소는 제값에 팔 수 있어요'));
  assert.equal(sell(k37, trap), trap.invested);
  const cannon = build(k37, 'G5', 'cannon'), info = k37.towerInfo(cannon.id);
  assert.equal(info.idle, undefined);
  assert.ok(info.placement.lanes.length === 0 && info.expectedDps > 0, 'it covers no road by the panel\'s measure, yet is forecast to hit');
  assert.equal(sell(k37, cannon), Math.floor(cannon.invested * PAD.refund));
  // Off the grown forest nothing rests.
  assert.ok(RESTING.every(id => !MAP.plots.some(p => p.id === id)));
  // The bot, short of acorns, walks to the resting tower and sells it.
  const short = createSim({ save: fixture('k37-start'), manualUpgrade: true }), idle = build(short, 'G5', 'trap');
  assert.equal(short.towerInfo(idle.id).idle, true);
  short.state.money = 0;
  const bot = createBot(short, { skill: 'good' });
  let sold = null;
  for (let i = 0; i < 60 * 60 && !sold; i++) {
    bot.tick(DT); short.step(DT);
    sold = short.drainEvents().find(e => e.type === 'sell') ?? null;
  }
  assert.deepEqual(sold && [sold.plotId, sold.refund], ['G5', idle.invested]);
});

// 3.4.0 review: settleBoard copies the board a Lv5 spin, a star or a sale leaves into both retry points, and the endless chapter point is wave 1.
// A tower on a clearing site therefore lands in a checkpoint from before its clearing opened: the save must still load, and a retry to wave 1
// must leave the hero a way to that tower (its clearing stays ground, the view shows it open).
test('a clearing tower settled into both retry points by a star: the save loads, and a retry to wave 1 keeps its clearing open ground', () => {
  const sim = createSim({ save: fixture('k37-start'), manualUpgrade: true }), s = sim.state;
  const onPad = id => {
    const p = s.plots.find(q => q.id === id);
    Object.assign(s.hero, { x: p.padX, z: p.padZ }); sim.setMove(0, 0);
    for (let i = 0; i < 30; i++) sim.step(DT);
    assert.equal(s.hero.padPlotId, id);
  };
  s.money += 1e6;
  onPad('G1');
  assert.equal(sim.cmd({ type: 'build', plotId: 'G1', family: 'trap' }).ok, true);
  const g1 = s.towers.find(t => t.plotId === 'G1');
  // Before any spin the chapter point does not hold it yet, and the save loads (as it did).
  assert.ok(!sim.save().checkpoints.chapter.towers.some(t => t.plotId === 'G1'));
  // A star on N3 (a Lv5 sling) settles the whole board into both retry points.
  onPad('N3');
  assert.deepEqual(sim.cmd({ type: 'upgrade', plotId: 'N3' }), { ok: true });
  const save = sim.save(), chapter = save.checkpoints.chapter;
  assert.equal(chapter.wave.next - OFF, 1);
  assert.ok(chapter.towers.some(t => t.id === g1.id && t.plotId === 'G1'), 'the chapter point (wave 1) holds the G1 tower');
  const again = createSim({ save: structuredClone(save) }), a = again.state;
  assert.equal(a.towers.find(t => t.plotId === 'G1')?.id, g1.id, 'the save loads with the G1 tower');
  // 처음부터 다시: wave 1's board, the story four roads, with the north-east clearing open ground under the tower.
  a.phase = 'lost';
  assert.deepEqual(again.cmd({ type: 'retry', from: 'chapter' }), { ok: true });
  assert.deepEqual([again.forestK, a.openPaths.join()], [1, STORY]);
  const g1Plot = a.plots.find(p => p.id === 'G1');
  assert.ok(g1Plot.open && g1Plot.towerId === g1.id);
  assert.ok(a.plots.filter(p => p.id !== 'G1' && /^[GRPT]\d$/.test(p.id)).every(p => !p.open), 'the other clearing sites wait for their waves');
  const northEast = CLEARINGS.find(c => c.id === 'northEast');
  assert.ok(again.openRegions.includes(northEast));
  assert.ok(CLEARINGS.filter(c => c !== northEast).every(c => !again.openRegions.includes(c)));
  const nav = navigator(a, ENDLESS_MAP, again), end = nav.route(a.hero, { x: g1Plot.padX, z: g1Plot.padZ }).at(-1);
  assert.ok(Math.hypot(end.x - g1Plot.padX, end.z - g1Plot.padZ) < 0.5, 'the hero can walk to the G1 pad');
  // No open road comes within a leaf trap's reach of G1 at wave 1 (the east road passes 8 m off): it rests and sells for every acorn it took.
  const back = again.towerInfo(g1.id);
  assert.deepEqual([back.idle, back.sellValue], [true, g1.invested]);
  // The retried board saves and loads again, and a sale there leaves the clearing open (the hero may be standing in it) until the run moves on.
  assert.doesNotThrow(() => createSim({ save: again.save() }));
  assert.equal(a.phase, 'chapterIntro');
  again.cmd({ type: 'skipIntro' });
  Object.assign(a.hero, { x: g1Plot.padX, z: g1Plot.padZ }); again.setMove(0, 0);
  for (let i = 0; i < 30; i++) again.step(DT);
  assert.deepEqual([a.phase, a.hero.padPlotId], ['build', 'G1']);
  assert.deepEqual(again.cmd({ type: 'sell', plotId: 'G1' }), { ok: true });
  assert.ok(again.openRegions.includes(northEast));
  // On to wave 2 (a new layout is applied): the empty G1 site waits for wave 25 again, but its clearing stays ground under the hero's feet.
  assert.deepEqual(again.cmd({ type: 'ready' }), { ok: true });
  for (let i = 0; i < 60 * 240 && a.wave.latest < OFF + 2; i++) { a.barn.hp = a.barn.maxHp; again.step(DT); again.drainEvents(); }
  assert.deepEqual([again.forestK, g1Plot.open, again.openRegions.includes(northEast)], [2, false, true]);
});

// 3.4.0 review: the hold's fallback (60 s) can change the forest with a leader still walking a site that closes. It walks on to the barn, but what
// it calls (a summons, a flank, the queen's call, a transform's litter) leaves its road's open site, never the filled-in burrow.
test('after the hold\'s fallback, reinforcements queued on a closed site leave from its road\'s open site', () => {
  let c;
  createSim({ seed: 1, mode: 'endless', practice: true }, x => { c = x; });
  // Seed 1, wave 61: the east road moves Es -> En, the south-west road SWb -> SW.
  const change = forestChange(1, 61);
  assert.deepEqual([change.from, change.to], [['Es', 'SWb'], ['En', 'SW']]);
  resetForest(c, 60);
  const row = { globalIndex: OFF + 60 };
  c.waveById.set(row.globalIndex, row); c.s.wave.running.push(row);
  const chain = id => { const out = []; for (let g = row.reinforcements.get(id)?.head; g; g = g.next) out.push(g.count); return out; };
  // At wave 60 Es and SWb are open: a call on Es stays there, one named for SW (still shut) leaves SWb.
  queueReinforcements(c, row.globalIndex, 'mole', 'Es', 4);
  queueReinforcements(c, row.globalIndex, 'ant', 'SW', 3);
  assert.deepEqual([...row.reinforcements.keys()], ['Es', 'SWb']);
  shiftForest(c, 61);
  // The change closed both: their queues now leave En and SW.
  assert.deepEqual([liveSite(c, 'Es'), liveSite(c, 'SWb'), liveSite(c, 'En')], ['En', 'SW', 'En']);
  assert.deepEqual([...row.reinforcements.keys()], ['En', 'SW']);
  assert.deepEqual([chain('En'), chain('SW')], [[4], [3]]);
  // A leader still walking Es calls more: they queue behind them at En.
  queueReinforcements(c, row.globalIndex, 'mole', 'Es', 2);
  assert.ok(!row.reinforcements.has('Es'));
  assert.deepEqual(chain('En'), [4, 2]);
  // Off the grown forest nothing is mapped.
  let story;
  createSim({ seed: 1, practice: true }, x => { story = x; });
  assert.equal(liveSite(story, 'Es'), 'Es');
});

test('the walk grid follows the clearings: the hero reaches a north-east pad only once its clearing is open', () => {
  for (const [name, reach] of [['k24-countdown', false], ['k37-start', true]]) {
    const sim = createSim({ save: fixture(name) }), s = sim.state, nav = navigator(s, ENDLESS_MAP, sim);
    const g1 = s.plots.find(p => p.id === 'G1'), end = nav.route(s.hero, { x: g1.padX, z: g1.padZ }).at(-1);
    assert.equal(Math.hypot(end.x - g1.padX, end.z - g1.padZ) < 0.5, reach, name);
    if (!reach) assert.ok(end.z >= MAP.bounds.minZ, 'the route stops at the story edge');
  }
});

test('the 개미왕 call in the eight-road forest reaches its own road and the next three; four roads or fewer, every one', () => {
  const ones = Array(CHAPTERS.length).fill(1);
  function arena(open) {
    const c = { data: { MAP: ENDLESS_MAP, WAVES, CHAPTERS, TUNING: { ...TUNING, chapterHpMul: ones, bossHpMul: ones, coinMul: ones, speedMul: ones } },
      foot: MAP.footprint, rng: 1, nextId: 1, tick: 0, revision: 0, seen: new Set(), mob: new WeakMap(), coinMem: new WeakMap(), shotMem: new WeakMap(),
      towerMem: new WeakMap(), events: [], deaths: [], killWindow: [], lastMultiKillTick: null, heroCooldown: 0, pickT: 0, streak: 0, autoCarry: 0,
      emit(type, fields) { this.events.push({ type, ...fields }); }, phase() {} };
    c.s = { t: 0, chapter: 8, mode: 'endless', difficulty: 'normal', run: { seenElite: false, seed: 1 }, money: 0, wave: { latest: 1, hpMul: 1, running: [] },
      fever: { gauge: 0, t: 0 }, crates: [], hero: { x: 0, z: 12, level: 1, xp: 0, ult: 0, casting: 0, throwT: 0 }, perks: { owned: [] }, bosses: [],
      barn: { hp: 100, maxHp: 100, x: 0, z: 0 }, towers: [], projectiles: [], coins: [], enemies: [], openPaths: open, traps: [], logs: [], pools: [],
      stats: { dmgDealt: 0, kills: 0, leaks: 0, combo: 0, bestCombo: 0, stolen: 0, collected: 0, autoCollected: 0, chapterStats: { kills: 0, dmgDealt: 0, collected: 0 } } };
    initWorld(c); refresh(c); c.waveById.set(1, { alive: 0, mod: null, globalIndex: 1 });
    return c;
  }
  const queued = (c, path) => { let n = 0; for (let g = c.waveById.get(1).reinforcements?.get(path)?.head; g; g = g.next) if (g.type === 'ant') n += g.count; return n; };
  const call = (open, road) => {
    const c = arena(open), e = spawn(c, 'antking', road, 1, false, 20), a = ENEMIES.antking.ability;
    e.hp = e.maxHp * a.callAt + 1;
    hit(c, e, payload(c, 'hero', 'hero', null, 1000, 'blast', true, 'hero'), e.x, e.z);
    const called = c.events.find(x => x.type === 'queenCall');
    assert.deepEqual(called.pathIds.map(id => queued(c, id)), called.pathIds.map(() => a.callCount));
    assert.ok(open.filter(id => !called.pathIds.includes(id)).every(id => queued(c, id) === 0));
    return called.pathIds;
  };
  const eight = forestLayout(1, 100).open;
  assert.deepEqual(eight, ['N', 'E', 'W', 'S', 'NEb', 'SWb', 'NWb', 'SEb']);
  assert.deepEqual(call(eight, 'S'), ['S', 'NEb', 'SWb', 'NWb']);
  assert.deepEqual(call(eight, 'SEb'), ['SEb', 'N', 'E', 'W']);
  assert.deepEqual(call(forestLayout(1, 30).open, 'E'), ['E', 'W', 'S', 'NE']);
  assert.deepEqual(call(['N', 'E', 'W', 'S'], 'W'), ['N', 'E', 'W', 'S']);
});

test('checkEndlessForest catches a site on a road, a site opened too soon, a cut road and a short board', () => {
  // The real board passes at full scale (seeds 1-50, waves 1-300) in data.test's validateData; here each broken board is checked at a small scale.
  const moved = (edit) => {
    const board = { ...ENDLESS_MAP, plots: ENDLESS_MAP.plots.map(p => ({ ...p })), paths: ENDLESS_MAP.paths.map(r => ({ ...r })) };
    edit(board);
    return checkEndlessForest(board, { seeds: 2, waves: 60 });
  };
  assert.ok(moved(b => { const p = b.plots.find(q => q.id === 'G1'); p.x = 8; p.z = -34; }).some(e => /site G1 (road|mouth) clearance/.test(e)));
  assert.ok(moved(b => { b.plots.find(q => q.id === 'T1').from = 25; }).some(e => /site T1 outside the ground open at wave 25/.test(e)));
  assert.ok(moved(b => { const r = b.paths.find(q => q.id === 'NEb'); r.points = [[23, -31], [8, -31], [7.5, -20]]; }).some(e => /road NEb/.test(e)));
  assert.ok(moved(b => { b.plots = b.plots.slice(0, 36); }).some(e => /37 site rows/.test(e)));
  assert.equal(LOGICAL.length, 8);
});
