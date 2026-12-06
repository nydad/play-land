// 3.4.0 자라는 끝없는 숲 (the owner: "끝없는 숲모드에서 맵 모양이 바뀌었으면해 길도 늘어나고", "끝없는숲 모드에서는 숲모양 변형을 좀 주고
// 주기적으로 구멍 위치도"): the endless forest's own board and its layout, a pure function of (run seed, endless wave) (data/endless-forest.js,
// sim/forest.js). Waves 1-24 replay 3.3.0's state stream; from wave 25 the forest changes every six waves, on a clear field, with a breather.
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
import { spawn } from '../src/sim/enemies.js';
import { hit, payload } from '../src/sim/combat.js';
import { refresh } from '../src/sim/perks.js';
import { MAP } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { ENEMIES } from '../src/data/enemies.js';
import { ENDLESS, DT, PAD } from '../src/data/constants.js';
import { ENDLESS_MAP, FOREST, LOGICAL, SITE_BASE, RESTING, forestLayout, forestChange, changesAt, changeKind, seedK, groveOn } from '../src/data/endless-forest.js';
import { checkEndlessForest } from '../tools/validate-data.mjs';
import { driver, projection } from './_fixtures/endless-driver.mjs';

const OFF = ENDLESS.offset;
const fixture = name => JSON.parse(readFileSync(new URL('./_fixtures/endless-330-' + name + '.json', import.meta.url), 'utf8'));
const GOLDEN = fixture('golden');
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
  assert.deepEqual(changes, Array.from({ length: 63 }, (_, j) => 25 + 6 * j));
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

test('waves 1-24 of the endless forest play exactly as 3.3.0 did (seeds 1-5, the recorded state-hash stream)', async () => {
  const runs = await Promise.all(GOLDEN.runs.map(({ seed }) => new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./_fixtures/endless-golden-worker.mjs', import.meta.url), { workerData: { seed } });
    worker.once('message', resolve); worker.once('error', reject);
  })));
  assert.equal(GOLDEN.recordedAt, '276668e');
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
  // Two loads of the k37 save (the 3.3.0 file and its 3.4.0 re-save) replay identically through three changes (43, 49, 55).
  const k37 = fixture('k37-start'), resaved = createSim({ save: structuredClone(k37) }).save();
  const replay = save => {
    let hash = '', ticks = 0;
    const shifts = [];
    play(save, (sim, events) => {
      for (const e of events) if (e.type === 'forestShift') shifts.push(e.k);
      if (++ticks % 60 === 0) hash = createHash('sha256').update(hash + projection(sim, 1e9)).digest('hex');
      return sim.state.wave.latest - OFF >= 55 || sim.state.phase === 'lost';
    }, { easy: true });
    return { hash, shifts };
  };
  const a = replay(k37), b = replay(resaved);
  assert.deepEqual(a.shifts, [43, 49, 55]);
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
  assert.throws(() => createSim({ save: onG1(k24) }), /badSave/, 'G1 before wave 25');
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

test('a tower on a resting site sells for every acorn (info.idle); on a covered site for the usual share; the bot takes it back when short', () => {
  // The hero stands on a site's pad (the sim's own pad check arms it) before a pad command.
  const onPad = (sim, id) => {
    const s = sim.state, p = s.plots.find(q => q.id === id);
    Object.assign(s.hero, { x: p.padX, z: p.padZ }); sim.setMove(0, 0);
    for (let i = 0; i < 30; i++) sim.step(DT);
    assert.equal(s.hero.padPlotId, id);
  };
  const build = (sim, id) => {
    onPad(sim, id);
    assert.equal(sim.cmd({ type: 'build', plotId: id, family: 'sling' }).ok, true, id);
    return sim.state.towers.find(t => t.plotId === id);
  };
  const sell = (sim, t) => {
    onPad(sim, t.plotId);
    const before = sim.state.money;
    assert.equal(sim.cmd({ type: 'sell', plotId: t.plotId }).ok, true);
    return sim.state.money - before;
  };
  // Seed 1 at wave 43: the north-east road digs NEb, which G4 does not reach (G5 does).
  const k43 = createSim({ save: movedTo(fixture('k37-start'), 43), manualUpgrade: true });
  assert.ok(k43.state.openPaths.includes('NEb'));
  const g4 = build(k43, 'G4'), g5 = build(k43, 'G5');
  assert.equal(k43.towerInfo(g4.id).idle, true);
  assert.equal(k43.towerInfo(g4.id).sellValue, g4.invested);
  assert.equal(k43.towerInfo(g5.id).idle, undefined);
  assert.equal(sell(k43, g4), g4.invested);
  assert.equal(sell(k43, g5), Math.floor(g5.invested * PAD.refund));
  // Wave 37 digs NE: G4 is covered there.
  const k37 = createSim({ save: fixture('k37-start'), manualUpgrade: true }), t = build(k37, 'G4');
  assert.equal(k37.towerInfo(t.id).idle, undefined);
  assert.equal(sell(k37, t), Math.floor(t.invested * PAD.refund));
  // Off the grown forest nothing rests.
  assert.ok(RESTING.every(id => !MAP.plots.some(p => p.id === id)));
  // The bot, short of acorns, walks to the resting tower and sells it.
  const short = createSim({ save: fixture('k37-start'), manualUpgrade: true }), idle = build(short, 'G5');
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

test('checkEndlessForest passes on the board and catches a site on a road, a site opened too soon, a cut road and a short board', () => {
  assert.deepEqual(checkEndlessForest(ENDLESS_MAP, { seeds: 5, waves: 130 }), []);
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
