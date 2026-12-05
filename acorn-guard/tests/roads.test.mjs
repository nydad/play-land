// 3.3.0 길 섞기: from stage 4 a wave may leave its burrows in another order than the authored table (src/sim/roads.js, data/roads.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { practiceSim } from '../src/game/practice.js';
import { WAVES, frontShare, validFrontShare } from '../src/data/waves.js';
import { ENEMIES } from '../src/data/enemies.js';
import { ROAD_SHUFFLE, namesRoad } from '../src/data/roads.js';
import { WAVE } from '../src/data/constants.js';
import { STAGE_WAVES } from '../src/data/late.js';
import { firstGlobal, groupCount, plannedGroups, scheduledGroups, surgeLane, waveSpec } from '../src/sim/waves.js';
import { options } from '../src/sim/towers.js';
import { shuffledWave } from '../src/sim/roads.js';

const clone = value => JSON.parse(JSON.stringify(value));
const COMPASS = ['N', 'E', 'W', 'S'];
// A context to ask the derived shuffle of (it reads the chapter, the seed, the mode and the wave table only).
const contexts = [];
function late(chapter, seed, mode = 'story') {
  contexts[0] ??= (createSim({ seed: 1, practice: true }, c => { contexts[0] = c; }), contexts[0]);
  const c = contexts[0];
  c.s.chapter = chapter; c.s.run.seed = seed; c.s.mode = mode; c.s.openPaths = [...COMPASS];
  return c;
}
const spec = (stage, local, seed) => { const c = late(stage, seed); return waveSpec(c, firstGlobal(c) + local); };
const layout = wave => wave.groups.map(g => g.path).join('');
const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);

test('the shuffle is derived: the same seed and wave give the same roads in a fresh sim, another seed gives other roads, the run stream is untouched', () => {
  let other = null;
  createSim({ seed: 1, practice: true }, c => { other = c; });
  for (const [stage, local] of [[4, 2], [9, 3], [14, 4], [20, 1]]) {
    const a = late(stage, 7), rng = a.rng, first = layout(spec(stage, local, 7));
    other.s.chapter = stage; other.s.run.seed = 7; other.s.openPaths = [...COMPASS];
    assert.equal(layout(waveSpec(other, firstGlobal(other) + local)), first, 'stage ' + stage + ' wave ' + (local + 1));
    assert.equal(layout(spec(stage, local, 7)), first, 'asked twice');
    assert.equal(a.rng, rng, 'nothing is drawn from the run stream');
    const layouts = new Set(SEEDS.map(seed => layout(spec(stage, local, seed))));
    assert.ok(layouts.size >= 3, 'stage ' + stage + ' wave ' + (local + 1) + ' has ' + layouts.size + ' layouts over ' + SEEDS.length + ' seeds');
  }
});

test('about half of the waves of stages 4-20 keep the authored roads; stages 1-3 and the endless forest are never shuffled', () => {
  let total = 0, changed = 0;
  const byStage = new Array(21).fill(0);
  for (const seed of SEEDS) for (let stage = 4; stage <= 20; stage++) for (let local = 0; local < STAGE_WAVES; local++) {
    total++;
    const wave = spec(stage, local, seed);
    if (wave !== WAVES[stage - 1][local]) { changed++; byStage[stage]++; assert.ok(wave.swapped.length >= 1, 'a shuffled spec names its swapped roads'); }
    else assert.equal(wave.swapped, undefined);
  }
  const share = changed / total;
  assert.ok(share > 0.45 && share < 0.56, 'changed ' + share.toFixed(3) + ' of ' + total + ' waves');
  for (let stage = 5; stage <= 20; stage++) assert.ok(byStage[stage] > 0, 'stage ' + stage + ' sees swaps');
  for (const seed of SEEDS.slice(0, 8)) for (let stage = 1; stage <= 3; stage++) for (let local = 0; local < STAGE_WAVES; local++)
    assert.equal(spec(stage, local, seed), WAVES[stage - 1][local], 'stage ' + stage);
  // The endless forest keeps its own spec (never a copy with swapped roads).
  const endless = late(8, 3, 'endless');
  endless.s.chapter = 8;
  const w = waveSpec(endless, 60);
  assert.equal(w.swapped, undefined);
});

test('a shuffled wave swaps one pair or two pairs of roads, never rotates, and keeps every group, its place and its numbers', () => {
  let singles = 0, doubles = 0;
  for (const seed of SEEDS) for (let stage = 4; stage <= 20; stage++) for (let local = 0; local < STAGE_WAVES; local++) {
    const wave = spec(stage, local, seed), authored = WAVES[stage - 1][local];
    if (wave === authored) continue;
    const name = 'seed ' + seed + ' stage ' + stage + ' wave ' + (local + 1);
    assert.equal(wave.groups.length, authored.groups.length, name);
    const mapping = {};
    wave.groups.forEach((g, i) => {
      const was = authored.groups[i], { path, ...rest } = g, { path: wasPath, ...wasRest } = was;
      assert.deepEqual(rest, wasRest, name + ' group ' + i + ' only moves');
      if (ENEMIES[g.enemy].boss || g.escort) return assert.equal(path, wasPath, name + ' a leader and a burrow escort stay');
      assert.ok(!(wasPath in mapping) || mapping[wasPath] === path, name + ' one destination per road');
      mapping[wasPath] = path;
    });
    // The moved roads form swaps: a road goes where the road it replaced came from.
    const moved = Object.keys(mapping).filter(id => mapping[id] !== id);
    for (const id of moved) assert.ok(!(mapping[id] in mapping) || mapping[mapping[id]] === id, name + ' is a swap');
    assert.ok(moved.length >= 1 && moved.length <= 4, name);
    if (moved.length > 2) doubles++; else singles++;
    // A leader's road never takes part, and a tip that names a road is never changed.
    for (const g of authored.groups) if (ENEMIES[g.enemy].boss) assert.ok(!moved.includes(g.path), name + ' leader road');
    assert.ok(!namesRoad(authored.tip), name + ' tip');
    // The announced roads come from the wave that is played: a swapped road is one that now carries another burrow's animals.
    for (const id of wave.swapped) assert.ok(wave.groups.some((g, i) => g.path === id && authored.groups[i].path !== id), name + ' ' + id);
    // The multiset of rosters is the authored one: the same bodies on the same roads' worth of files.
    assert.deepEqual(wave.groups.map(g => g.enemy + g.count), authored.groups.map(g => g.enemy + g.count), name);
  }
  assert.ok(singles > 0 && doubles > 0 && singles > doubles, 'mostly one swap, sometimes two: ' + singles + ' / ' + doubles);
});

test('a shuffled wave keeps the front-share rule its layout has, so a shuffle never piles a wave onto one front', () => {
  let checked = 0;
  for (const seed of SEEDS) for (let stage = 4; stage <= 20; stage++) for (let local = 0; local < STAGE_WAVES; local++) {
    const wave = spec(stage, local, seed);
    if (wave === WAVES[stage - 1][local]) continue;
    const share = frontShare(wave.groups, stage, local);
    assert.ok(validFrontShare(share, wave.firstHeavy), 'seed ' + seed + ' stage ' + stage + ' wave ' + (local + 1) + ' share ' + share.toFixed(3));
    checked++;
  }
  assert.ok(checked > 1000, checked + '');
  // The pricing matches the validator's: an authored wave is inside the window already.
  for (let stage = 4; stage <= 20; stage++) WAVES[stage - 1].forEach((wave, local) =>
    assert.ok(validFrontShare(frontShare(wave.groups, stage, local), wave.firstHeavy), 'authored stage ' + stage + ' wave ' + (local + 1)));
});

test('a lesson whose tip names a road keeps the authored roads, whatever the seed', () => {
  const named = [];
  WAVES.forEach((list, i) => { if (i >= 3) list.forEach((wave, local) => { if (namesRoad(wave.tip)) named.push([i + 1, local]); }); });
  assert.ok(named.length >= 10, named.length + '');
  for (const [stage, local] of named) for (const seed of SEEDS.slice(0, 10)) assert.equal(spec(stage, local, seed), WAVES[stage - 1][local]);
  assert.ok(namesRoad('남쪽에서 장수풍뎅이가 와요') && namesRoad('곰이 북문으로 와요') && !namesRoad('무당벌레는 곁에 있는 친구를 치료해요') && !namesRoad(undefined));
});

// A sim waiting in the countdown before wave `local` (0-based) of `stage`, as a save of the build before could not have made it: the roads are the shuffle's.
// `c` is a context for the same stage and seed that reads the same derived roads (a loaded sim keeps its own out of reach).
function before(stage, local, seed, edit = () => {}) {
  const first = WAVES.slice(0, stage - 1).reduce((n, list) => n + list.length, 0);
  const save = clone(practiceSim(stage, { seed }).save()), cp = save.checkpoints.wave;
  Object.assign(cp.wave, { latest: first + local, latestIndex: local - 1, next: first + local + 1, nextMod: null, nextChampions: [] });
  edit(cp);
  cp.waveStart = { called: false, bonus: 0 };
  delete cp.buildLeft;
  const sim = createSim({ save: clone(save) });
  return { sim, c: late(stage, seed), save, index: first + local + 1 };
}
const seedWhere = (stage, local, want) => SEEDS.find(seed => (spec(stage, local, seed) !== WAVES[stage - 1][local]) === want);

test('the forecast, the schedule and the first spawns all see the shuffled roads', () => {
  const stage = 4, local = 2, seed = seedWhere(stage, local, true);
  assert.ok(seed, 'a seed that shuffles stage 4 wave 3');
  const { sim, c, index } = before(stage, local, seed);
  const wave = waveSpec(c, index), authored = WAVES[stage - 1][local];
  assert.notEqual(wave, authored);
  // The forecast rows: one per road of the played wave, with its animals, and the moved roads marked.
  const rows = sim.state.wave.preview, pairs = new Set();
  for (const g of wave.groups) pairs.add(g.path + '/' + g.enemy);
  const told = new Set(rows.flatMap(row => row.enemies.map(id => row.pathId + '/' + id)));
  assert.deepEqual([...told].sort(), [...pairs].sort());
  assert.deepEqual(rows.filter(r => r.moved).map(r => r.pathId).sort(), [...wave.swapped].sort());
  for (const row of rows) if (!row.moved) assert.ok(!('moved' in row));
  assert.notDeepEqual([...told].sort(), [...new Set(authored.groups.map(g => g.path + '/' + g.enemy))].sort(), 'the forecast is not the authored layout');
  // The schedule the damage forecast and the spawner both read: the same roads.
  const { schedule } = scheduledGroups(c, wave.groups, local, null, null, []);
  assert.deepEqual([...new Set(schedule.map(slot => slot.path + '/' + slot.enemy))].sort(), [...pairs].sort());
  // The animals that leave the burrows: every body comes out of a road the forecast named for its species (an ambush or the toad are the surprise).
  const seen = [];
  for (let t = 0; t < 40 && seen.length < 30; t += 0.25) {
    if (sim.state.phase === 'perk') break;
    sim.step(0.25);
    for (const e of sim.drainEvents()) if (e.type === 'spawn' && e.origin === 'scheduled') seen.push(e.pathId + '/' + e.enemy);
  }
  assert.ok(seen.length > 5, seen.length + ' bodies');
  for (const p of seen) assert.ok(told.has(p), p + ' is told');
});

test('the damage forecast prices the wave on the roads it will be played on', () => {
  const stage = 4, local = 2, seed = seedWhere(stage, local, true);
  const { c, index } = before(stage, local, seed);
  c.s.wave = { latest: index - 1, next: index, nextMod: null, nextChampions: [], nextSurge: null, preview: [], total: STAGE_WAVES, running: [] };
  c.s.unlocked = ['sling', 'cannon'];
  c.damageForecast = null; c.revision++;
  options(c, 'N3');
  const wave = waveSpec(c, index);
  assert.ok(c.damageForecast, 'the forecast was priced');
  assert.deepEqual([...new Set(c.damageForecast.groups.map(g => g.route.id + '/' + g.type))].sort(),
    [...new Set(wave.groups.map(g => g.path + '/' + g.enemy))].sort());
});

test('a reload in the middle of a stage replays the same roads, the same forecast and the same spawns', () => {
  const spawns = (sim, until = 90) => {
    const out = [];
    for (let t = 0; t < until && out.length < 25; t += 0.25) {
      if (sim.state.phase === 'perk') break;
      sim.step(0.25);
      for (const e of sim.drainEvents()) if (e.type === 'spawn') out.push(e.pathId + '/' + e.enemy + '/' + e.origin);
    }
    return out;
  };
  for (const [stage, local] of [[4, 2], [4, 4]]) {
    const seed = seedWhere(stage, local, true);
    assert.ok(seed, 'stage ' + stage + ' wave ' + (local + 1));
    const a = before(stage, local, seed), told = clone(a.sim.state.wave.preview);
    assert.ok(told.some(r => r.moved));
    // The same save loaded twice tells and plays the same.
    const twin = createSim({ save: clone(a.save) });
    assert.deepEqual(clone(twin.state.wave.preview), told);
    const first = spawns(a.sim);
    assert.ok(first.length > 5);
    assert.deepEqual(spawns(twin), first);
    // After the wave has started, its checkpoint reloads into the same forecast and the same roads for the animals.
    const reloaded = createSim({ save: clone(a.sim.save()) });
    assert.equal(reloaded.state.wave.next, a.index);
    assert.deepEqual(clone(reloaded.state.wave.preview), told);
    assert.deepEqual(spawns(reloaded), first);
  }
});

test('checkpoints from 3.2.5 validate: a crown plan made against the authored layout loads, one past every layout does not', () => {
  // A surge wave whose crowned file has more bodies in the authored layout than in the played one (the lane moved with the roads).
  let found = null;
  for (let stage = 9; stage <= 20 && !found; stage++) for (let local = 1; local < 5 && !found; local++) for (const seed of SEEDS) {
    const authored = WAVES[stage - 1][local], wave = spec(stage, local, seed), c = late(stage, seed);
    if (wave === authored || authored.tip || authored.groups.some(g => ENEMIES[g.enemy].boss)) continue;
    const index = firstGlobal(c) + local, laneA = surgeLane(c, index, authored.groups, seed), laneB = surgeLane(c, index, wave.groups, seed);
    if (laneA === laneB) continue;
    const gi = authored.groups.findIndex((g, i) => !g.elite && !g.escort && !g.pack && ENEMIES[g.enemy].hp > 0 && g.enemy === 'mouse' &&
      groupCount(c, g, 'surge', stage, laneA) > groupCount(c, wave.groups[i], 'surge', stage, laneB));
    if (gi < 0) continue;
    found = { stage, local, seed, gi, authoredCount: groupCount(c, authored.groups[gi], 'surge', stage, laneA), playedCount: groupCount(c, wave.groups[gi], 'surge', stage, laneB) };
    break;
  }
  assert.ok(found, 'a surge wave that moves its lane');
  const { stage, local, seed, gi, authoredCount, playedCount } = found;
  const base = before(stage, local, seed, cp => { Object.assign(cp.wave, { nextMod: 'surge', nextChampions: [[gi, authoredCount - 1]] }); });
  assert.ok(base.sim.state.wave.nextChampions.length === 1 && authoredCount > playedCount);
  // One past the larger count is what no layout has: rejected.
  const past = (n) => () => before(stage, local, seed, cp => { Object.assign(cp.wave, { nextMod: 'surge', nextChampions: [[gi, n]] }); });
  assert.throws(past(authoredCount), /badSave/);
  assert.doesNotThrow(past(playedCount - 1));
});

test('a plan the live game makes for a shuffled wave saves and loads again', () => {
  for (const [stage, local, seed] of [[4, 3, 1], [4, 4, 2], [9, 2, 1], [9, 4, 3]]) {
    const { sim, index } = before(stage, local, seed, cp => { delete cp.wave.nextChampions; });
    // Play until the wave starts: the checkpoint taken there holds the plan (and the surge lane's counts) of the wave about to be played.
    for (let t = 0; t < 60 && sim.state.wave.latest < index; t += 0.25) sim.step(0.25);
    assert.equal(sim.state.wave.latest, index, 'stage ' + stage + ' wave ' + (local + 1) + ' started');
    const loaded = createSim({ save: clone(sim.save()) });
    assert.equal(loaded.state.wave.next, index);
    assert.ok(Array.isArray(loaded.state.wave.nextChampions));
    assert.equal(loaded.state.wave.nextMod ?? null, sim.checkpoints.wave.wave.nextMod ?? null);
  }
});

test('the lane advice (a tower fit, an upgrade need) reads the wave on the field and the announced one as played and the rest of the stage as authored', () => {
  const stage = 4, seed = seedWhere(4, 3, true);
  const { c, index } = before(stage, 2, seed);
  c.s.wave = { latest: index - 1, next: index, nextMod: null, nextChampions: [], nextSurge: null, preview: [], total: STAGE_WAVES, running: [] };
  // Next is wave index+0 (local 2); local 3 is later.
  const next = plannedGroups(c, index), later = plannedGroups(c, index + 1);
  assert.equal(next, waveSpec(c, index).groups);
  assert.equal(later, WAVES[stage - 1][3].groups, 'a later wave is not told yet');
});

test('shuffledWave leaves a forest with fewer than four roads and every non-story mode alone', () => {
  const c = late(10, 5);
  const wave = WAVES[9][2];
  assert.equal(shuffledWave(c, wave, { mode: 'endless', chapter: 10, seed: 5, index: 60, local: 2 }), wave);
  assert.equal(shuffledWave(c, wave, { mode: 'story', chapter: 3, seed: 5, index: 20, local: 2 }), wave);
  const sparse = { paths: new Map(COMPASS.slice(0, 2).map(id => [id, { id, chapter: 1, air: false }])) };
  for (let seed = 1; seed < 30; seed++) assert.equal(shuffledWave(sparse, wave, { mode: 'story', chapter: 10, seed, index: 60, local: 2 }), wave);
  assert.equal(shuffledWave(c, undefined, { chapter: 10, seed: 1, index: 1, local: 0 }), undefined);
  assert.equal(WAVE.surgeFrom <= 10, true);
});
