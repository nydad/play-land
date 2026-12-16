// 4.0.0 풍차 언덕: 2부's burrow moves (data/spring/layout.js MOVES, movesOf, dealAt; sim/forest.js moveBurrow). A move is a pure function of the run's
// seed and stage, always a legal board of the stage whose moved mouth shifts at least 12 m; the sim holds the countdown for it as for the endless
// forest's change, and a save between moves finds its board again from its open heads (checkpoint.js boardWaveOf).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { nextChapter, firstGlobal } from '../src/sim/waves.js';
import { DT } from '../src/data/constants.js';
import { ENDLESS_MAP } from '../src/data/endless-forest.js';
import { MOVES, MOVE_GAP, SPRING_LEGAL, SLOTS, HEAD_ROAD, movesOf, movesFrom, dealOf, dealAt, boardOfPaths, lastBoard, slotOnStage } from '../src/data/spring/layout.js';
import { SPRING_CHAPTERS } from '../src/data/spring/chapters.js';
import { storyEventWave } from '../src/sim/events.js';
import { SPRING_WAVES } from '../src/data/spring/waves.js';

const SAVE_OPTIONS = { runId: 'aa00000000000016', manualUpgrade: true, holdIntro: false, nearTowers: true, autoBuild: false };
const MOUTH = new Map(ENDLESS_MAP.burrows.map(b => [b.pathId, b]));
const gap = (a, b) => Math.hypot(MOUTH.get(a).x - MOUTH.get(b).x, MOUTH.get(a).z - MOUTH.get(b).z);
const json = v => JSON.parse(JSON.stringify(v));
function springAt(seed, stage) {
  let c = null;
  const sim = createSim({ seed, campaign: 'spring', practice: true }, x => { c = x; });
  for (let st = 2; st <= stage; st++) { c.s.stats.chapterTimes.push(60); nextChapter(c); }
  // A practice run that cannot lose and can build everything: these tests watch the board, not the balance.
  c.s.money = 400000; c.s.barn.maxHp = c.s.barn.hp = 1e9;
  return { sim, c };
}
const local = (c, s) => s.wave.latest - firstGlobal(c) + 1;
// The good bot plays until `until` says stop (or the stage ends); `on` sees each step's events.
function play(sim, c, stage, until, on = () => {}) {
  const s = sim.state, bot = createBot(sim, { skill: 'good' });
  for (let i = 0; i < 60 * 1500 && s.chapter === stage && s.phase !== 'chapterClear' && s.phase !== 'gameOver'; i++) {
    if (s.phase === 'chapterIntro') sim.cmd({ type: 'skipIntro' });
    bot.tick?.(DT); sim.step(DT);
    const events = sim.drainEvents();
    on(events);
    if (until(events)) return true;
  }
  return false;
}
const projection = sim => {
  const s = sim.state;
  return JSON.stringify([s.phase, s.t, s.money, s.barn.hp, s.wave.latest, s.wave.next, s.openPaths, s.hero.x, s.hero.z, s.stats.kills,
    s.enemies.map(e => [e.id, e.type, e.pathId, Math.round(e.hp), Math.round(e.x * 100), Math.round(e.z * 100)]), s.towers.map(t => [t.id, t.plotId, t.level])]);
};
function hashes(sim, ticks) {
  const out = [];
  let h = '';
  for (let i = 1; i <= ticks; i++) {
    sim.step(DT);
    if (i % 60 === 0) out.push(h = createHash('sha256').update(h + projection(sim)).digest('hex').slice(0, 16));
  }
  return out;
}

test('4.0.0 the burrow-move waves: one before wave 4 of 13, waves 3 and 5 of 14 and 15, wave 3 of 16; none before', () => {
  assert.deepEqual(json(MOVES), { 13: [4], 14: [3, 5], 15: [3, 5], 16: [3] });
  for (let st = 1; st <= 16; st++) {
    assert.deepEqual(SPRING_CHAPTERS[st - 1].moves ?? [], [...(MOVES[st] ?? [])], 'row ' + st);
    if (!MOVES[st]) { assert.deepEqual(movesOf(1, st), []); assert.equal(dealAt(1, st, 6), dealOf(1, st)); }
  }
});

test('4.0.0 movesOf is pure and memoised, and is movesFrom on the stage\'s deal', () => {
  for (const seed of [1, 2, 7, 1234567]) for (const st of [13, 14, 15, 16]) {
    const moves = movesOf(seed, st), deal = dealOf(seed, st);
    assert.equal(movesOf(seed, st), moves, 'the same object');
    assert.ok(Object.isFrozen(moves) && moves.every(Object.isFrozen));
    const first = moves[0].road;
    assert.deepEqual(json(movesFrom(deal.order, st, deal.heads, first)), json(moves));
    // dealAt and boardOfPaths agree: the board of each wave, and the board named by its open heads.
    for (let w = 1; w <= SPRING_WAVES[st - 1].length; w++) {
      const board = dealAt(seed, st, w), step = moves.filter(m => m.wave <= w).length;
      assert.equal(board, dealAt(seed, st, w), 'memoised');
      assert.equal(board.heads, step ? moves[step - 1].heads : deal.heads);
      // (A second move that takes the first road back opens the deal's heads again: boardOfPaths names the latest such board, the same heads.)
      const named = boardOfPaths(seed, st, [...board.openPaths]);
      assert.equal(named.heads, board.heads);
      assert.equal(named, moves.findLast(m => m.heads === board.heads) ? dealAt(seed, st, moves.findLast(m => m.heads === board.heads).wave) : board);
    }
    assert.equal(lastBoard(seed, st), dealAt(seed, st, Infinity));
  }
});

test('4.0.0 seeds 1-50: every move is a legal board of its stage, toggles one road\'s head, and moves its mouth 12 m or more', () => {
  for (let seed = 1; seed <= 50; seed++) for (const st of [13, 14, 15, 16]) {
    const deal = dealOf(seed, st), moves = movesOf(seed, st);
    assert.deepEqual(moves.map(m => m.wave), [...MOVES[st]], seed + ' ' + st);
    let heads = deal.heads;
    for (const m of moves) {
      assert.ok(SPRING_LEGAL[deal.order][st].includes(m.heads), seed + ' ' + st + ' wave ' + m.wave + ': a written legal board');
      const changed = SLOTS.filter(slot => heads[slot] !== m.heads[slot]);
      assert.equal(changed.length, 1, 'one road moves');
      assert.deepEqual([heads[changed[0]], m.heads[changed[0]]], [m.from, m.to]);
      assert.equal(HEAD_ROAD[m.from], m.road);
      assert.equal(HEAD_ROAD[m.to], m.road);
      assert.ok(gap(m.from, m.to) >= MOVE_GAP - 1e-6, seed + ' ' + st + ': ' + m.from + '-' + m.to + ' ' + gap(m.from, m.to).toFixed(2));
      assert.equal(slotOnStage(seed, st, m.to), changed[0], 'a moved head keeps its slot');
      heads = m.heads;
    }
    // A move wave is never the stage's event wave (sim/events.js).
    assert.ok(!MOVES[st].includes(storyEventWave(seed, st, SPRING_CHAPTERS[st - 1], SPRING_WAVES[st - 1].length)));
  }
});

test('4.0.0 a good bot\'s stage 13 (seed 1): the board changes once, after a hold, before wave 4, and wave 4 walks the new head', () => {
  const { sim, c } = springAt(1, 13), s = sim.state, [move] = movesOf(1, 13);
  assert.deepEqual(s.openPaths, [...dealOf(1, 13).openPaths]);
  assert.equal(sim.springWave, 1);
  const changes = [];
  let held = false, last = s.openPaths.join('/'), shift = null, forecast = null;
  play(sim, c, 13, () => false, events => {
    for (const e of events) {
      if (e.type === 'forestHold') { assert.deepEqual([e.k, e.kind, e.spring], [4, 'move', true]); held = true; }
      if (e.type === 'forestShift') shift = e;
    }
    if (s.wave.forestNext && !forecast) forecast = { ...s.wave.forestNext, latest: local(c, s) };
    const now = s.openPaths.join('/');
    if (now !== last) { changes.push({ latest: local(c, s), held, now, springWave: sim.springWave }); last = now; }
  });
  assert.equal(s.phase, 'chapterClear', 'the stage is cleared');
  assert.equal(changes.length, 1, JSON.stringify(changes));
  assert.deepEqual(changes[0], { latest: 3, held: true, now: dealAt(1, 13, 4).openPaths.join('/'), springWave: 4 });
  assert.deepEqual([shift.k, shift.kind, shift.spring, shift.road, shift.from, shift.to], [4, 'move', true, move.road, move.from, move.to]);
  assert.deepEqual([forecast.k, forecast.in, forecast.kind, forecast.to, forecast.latest], [4, 0, 'move', [move.to], 3], 'told one wave ahead');
});

test('4.0.0 a save at wave 4 of stage 14 (between its moves) loads on the moved board, springWave 3, and replays the same', () => {
  const seed = 3, { sim, c } = springAt(seed, 14);
  let save = null;
  play(sim, c, 14, events => {
    if (!events.some(e => e.type === 'checkpoint')) return false;
    const cp = sim.save().checkpoints.wave;
    if (cp?.wave.next !== firstGlobal(c) + 3) return false;
    save = json(sim.save());
    return true;
  });
  assert.ok(save, 'a checkpoint at wave 4 of stage 14');
  assert.equal(sim.springWave, 3, 'the live run is on the board of the move before wave 3');
  assert.deepEqual(save.checkpoints.wave.openPaths, [...dealAt(seed, 14, 3).openPaths]);
  const a = createSim({ save: structuredClone(save), ...SAVE_OPTIONS }), b = createSim({ save: json(a.save()), ...SAVE_OPTIONS });
  assert.equal(a.springWave, 3);
  assert.deepEqual(a.state.openPaths, [...dealAt(seed, 14, 3).openPaths]);
  const ha = hashes(a, 900), hb = hashes(b, 900);
  assert.deepEqual(hb, ha);
});
