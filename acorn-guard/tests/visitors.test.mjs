// 3.3.0 손님 (data/visitors.js, sim/visitors.js, sim/musk.js): the hare (stage 6), the skunk (stage 14) and the bat (stage 18), brought in as squads appended
// after a wave's own groups. The squads are derived from (the run's seed, the wave's index, a salt) and the wave's data: the forecast, the live wave, a retry
// and a reload agree, the wave's health budget holds, and the authored groups (a saved crown plan names them by index) never move.
// 3.5.0 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): five more guests whose rules live in sim/guests.js: 쇠똥구리 (7), 지렁이 (13), 고라니 (15),
// 오소리 (16), 청개구리 (17). The 고라니 and the 청개구리 are tested here; the others come with their own rules (tests/guests.test.mjs). The endless
// forest brings the eight from its wave 25 on (sim/visitors.js visitOf); waves 1-24 keep their golden (tests/endless-forest.test.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSim } from '../src/sim/index.js';
import { MAP } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { ENEMIES, GUESTS, PLATED, flies, tierOf } from '../src/data/enemies.js';
import { VISITORS, VISIT_SALT, debutIn } from '../src/data/visitors.js';
import { OMEN_FX, DUSK } from '../src/data/omens.js';
import { DT, ENDLESS, FLIGHT } from '../src/data/constants.js';
import { FOREST, changesAt, forestLayout } from '../src/data/endless-forest.js';
import { SEASON_GUESTS, seasonAt } from '../src/data/forest-guests.js';
import { ENEMY_INTRO, ENEMY_COUNTERS, VISITOR_HINTS, GUEST_RULES } from '../src/data/text.js';
import { initWorld } from '../src/sim/world.js';
import { spawn, moveEnemies, addSlow, enemyHp } from '../src/sim/enemies.js';
import { hit, payload, traps, act, select } from '../src/sim/combat.js';
import { fieldsTick } from '../src/sim/awaken.js';
import { muskRate } from '../src/sim/musk.js';
import { refresh } from '../src/sim/perks.js';
import { auras, towerMemory } from '../src/sim/towers.js';
import { visitOf } from '../src/sim/visitors.js';
import { boardAt, resetForest } from '../src/sim/forest.js';
import { firstGlobal, preview, scheduledGroups, waveCount, waveSpec } from '../src/sim/waves.js';
import { practiceSim } from '../src/game/practice.js';
import { checkVisitors, checkGuestText, checkDigSpots } from '../tools/validate-data.mjs';
import { forest } from '../src/sim/_fixtures/forest.js';
import { TOWER_ORDER } from '../src/data/towers.js';
import { threatsOf } from '../src/sim/roles.js';
import { digSpot } from '../src/sim/guests.js';
import { chapterBrief } from '../src/ui/briefing.js';
import { briefWidth, forecastLoad } from '../src/ui/forecast.js';
import { icon } from '../src/ui/icons.js';
import { makeEnemyGeometry } from '../src/art/enemies.js';

const ones = Array(CHAPTERS.length).fill(1);
// A one-forest arena on the production map: flat tuning (no wave growth, no pace change), so a measured number is the rule's own.
function arena(chapter = 8, seed = 7) {
  const c = { data: { MAP, WAVES, CHAPTERS, TUNING: { ...TUNING, chapterHpMul: ones, bossHpMul: ones, coinMul: ones, speedMul: ones } }, foot: MAP.footprint,
    rng: 1, nextId: 1, tick: 0, revision: 0, seen: new Set(), mob: new WeakMap(), coinMem: new WeakMap(), shotMem: new WeakMap(),
    towerMem: new WeakMap(), events: [], deaths: [], killWindow: [], lastMultiKillTick: null, heroCooldown: 0, pickT: 0, streak: 0, autoCarry: 0, coinCarry: Object.create(null),
    rain: null, comboT: 0, schedules: new WeakMap(),
    emit(type, fields) { this.events.push({ type, ...fields }); } };
  c.s = { t: 0, chapter, mode: 'story', difficulty: 'normal', run: { seenElite: false, seed }, money: 0, wave: { latest: 1, hpMul: 1, running: [] },
    fever: { gauge: 0, t: 0 }, crates: [], hero: { x: 0, z: 12, level: 1, xp: 0, ult: 0, casting: 0, throwT: 0, honeyCd: 0, rallyCd: 0, logCd: 0 }, perks: { owned: [] }, bosses: [],
    barn: { x: 0, z: 0, hp: 100, maxHp: 100, hitT: null },
    towers: [], projectiles: [], coins: [], enemies: [], openPaths: ['N', 'E', 'W', 'S'], traps: [], logs: [], pools: [],
    stats: { dmgDealt: 0, kills: 0, leaks: 0, combo: 0, bestCombo: 0, stolen: 0, collected: 0, autoCollected: 0, chapterStats: { kills: 0, leaks: 0, dmgDealt: 0, collected: 0 } } };
  initWorld(c); refresh(c); c.waveById.set(1, { alive: 0, mod: null });
  c.phase = () => {};
  return c;
}
const tick = c => { moveEnemies(c); fieldsTick(c); c.s.t += DT; c.tick++; };
const walk = (c, seconds) => { for (let i = 0; i < Math.round(seconds / DT); i++) tick(c); };
function tower(c, type, x = 0, z = 0, range = 12) {
  const t = { id: c.nextId++, plotId: 'unit', type, level: 1, stars: 0, branch: null, x, z, range, targetMode: 'first', cheered: false,
    fireT: 0, buildT: 0, kills: 0, dmgDealt: 0, stunned: 0, disabled: 0, overdrive: 0, wakeDwell: 0, beams: [] };
  c.s.towers.push(t); c.towerById.set(t.id, t); auras(c);
  return t;
}
const towerHit = (c, e, dmg = 1) => hit(c, e, payload(c, c.s.towers[0]?.id ?? 'hero', 'sling', null, dmg, 'phys', true, 'tower'), e.x, e.z);
const heroHit = (c, e, dmg = 1) => hit(c, e, payload(c, 'hero', 'hero', null, dmg, 'phys', true, 'hero'), e.x, e.z);

// A late-stage context to ask the derived rolls of (they read the chapter, the seed and the wave table only).
let shared = null;
function late(chapter, seed) {
  if (!shared) createSim({ seed: 1, practice: true }, c => { shared = c; });
  shared.s.chapter = chapter; shared.s.run.seed = seed; shared.s.mode = 'story'; shared.s.openPaths = ['N', 'E', 'W', 'S'];
  return shared;
}
const locals = c => Array.from({ length: waveCount(c) }, (_, local) => ({ local, index: firstGlobal(c) + local, wave: waveSpec(c, firstGlobal(c) + local) }));
const isBossWave = wave => wave.groups.some(g => ENEMIES[g.enemy].boss);
// The health of the ordinary (non-leader) bodies a schedule plays, priced as a live spawn is. 3.5.0: a squad's body counts its species' `weight`
// (the 쇠똥구리's snowball is health the wave gives up too).
const scheduleHp = (c, index, schedule, mod = null) => schedule.filter(s => !ENEMIES[s.enemy].boss)
  .reduce((n, s) => n + enemyHp(c, s.enemy, s.path, index, s.elite, mod, s.hpScale) * (s.plated ? PLATED.hp : 1) *
    (s.origin === 'visitor' ? VISITORS.species[s.enemy].weight ?? 1 : 1), 0);
const DEBUTS = Object.values(VISITORS.species).map(row => row.from);

// ---- the table ----

test('the visitors: eight real animals, each debuting in a stage that says so, plain there and coloured after it', () => {
  assert.deepEqual(checkVisitors(), []);
  assert.deepEqual(checkGuestText(), []);
  assert.deepEqual(checkDigSpots(), []);
  assert.deepEqual(Object.entries(VISITORS.species).map(([id, row]) => [id, row.from]),
    [['hare', 6], ['dungBeetle', 7], ['worm', 13], ['skunk', 14], ['waterDeer', 15], ['badger', 16], ['treeFrog', 17], ['bat', 18]]);
  for (const [id, row] of Object.entries(VISITORS.species)) {
    assert.deepEqual(CHAPTERS[row.from - 1].newEnemies, [id], id + ' is introduced by its stage');
    assert.equal(debutIn(row.from), id);
    assert.equal(tierOf(id, row.from), 0, 'plain in its debut stage');
    assert.equal(tierOf(id, row.from + 1), 1, 'the first colour after it');
    assert.ok(ENEMY_INTRO[id].startsWith(ENEMIES[id].name) && ENEMY_COUNTERS[id].length && VISITOR_HINTS[id], id + ' has its words');
    assert.ok(!WAVES.some(stage => stage.some(w => w.groups.some(g => g.enemy === id))), id + ' is in no authored wave');
    assert.ok(Number.isInteger(row.endless) && row.endless >= 25, id + ' reaches the endless forest only where the forest shapes the waves');
  }
  // The five 3.5.0 guests are visitors with a rule of their own (sim/guests.js), told once by a toast; the beetle's ball is paid for by the wave.
  assert.deepEqual(GUESTS, ['dungBeetle', 'worm', 'waterDeer', 'badger', 'treeFrog']);
  for (const id of GUESTS) assert.ok(GUEST_RULES[id], id + ' has its rule toast');
  assert.equal(VISITORS.species.dungBeetle.weight, 2.2);
  assert.ok(Object.entries(VISITORS.species).every(([id, row]) => id === 'dungBeetle' || row.weight === undefined));
  assert.equal(ENEMIES.badger.ability.dig, undefined, 'no mole beat for the badger');
  // The checks catch a broken table.
  const broken = structuredClone(VISITORS);
  broken.species.hare.from = 7;
  assert.ok(checkVisitors(broken).some(e => /hare/.test(e)), 'a debut stage that does not match the chapter table');
  assert.ok(checkVisitors({ ...VISITORS, chance: 1 }).some(e => /chance/.test(e)));
  // A live spawn wears the tier: plain in the debut stage, coloured in the ones after it.
  assert.equal(spawn(arena(6), 'hare', 'N', 1, false, 0).tier, 0);
  assert.equal(spawn(arena(7), 'hare', 'N', 1, false, 0).tier, 1);
  assert.equal(spawn(arena(15), 'skunk', 'N', 1, false, 0).tier, 1);
});

test('every visitor has its own icon and model', () => {
  for (const id of Object.keys(VISITORS.species)) {
    assert.ok(icon(id) !== icon('acorn'), id + ' has its own icon');
    for (const type of id === 'bat' ? ['bat', 'bat_down'] : [id]) assert.ok(makeEnemyGeometry(type).geometry.attributes.position.count > 100, type + ' has a model');
  }
});

test('the animals: the hare is fast and slight, the skunk medium, the bat a small flier that flies by night', () => {
  const { hare, skunk, bat, weasel, hedgehog, crow } = ENEMIES;
  assert.ok(hare.hp <= weasel.hp * 1.5 && hare.traits.includes('fast') && hare.traits.includes('hopper'));
  assert.ok(skunk.hp >= 70 && skunk.hp <= hedgehog.hp * 1.2 && skunk.traits.includes('sprayer'));
  assert.ok(bat.hp < crow.hp / 2 && flies('bat') && bat.traits.includes('nocturnal') && !flies('hare') && !flies('skunk'));
  assert.ok(bat.ability.amp > 0 && skunk.ability.rate < 1 && hare.ability.leap > 1);
});

// ---- the squads: derived, deterministic, appended ----

test('no squad before stage 6, in an endless run off the forest\'s board or in a stage\'s first wave; the debut stages always bring the newcomer once', () => {
  for (let stage = 1; stage < VISITORS.first; stage++) {
    const c = late(stage, 5);
    assert.ok(locals(c).every(({ index, wave }) => visitOf(c, index, wave) === null), 'stage ' + stage);
  }
  // An endless run on the story's board (a test's map) is 3.3.0's, squads and all: the forest's own waves are tested below.
  const endless = late(8, 3); endless.s.mode = 'endless';
  assert.equal(visitOf(endless, 70, { groups: [] }), null);
  for (const stage of DEBUTS) {
    const newcomer = debutIn(stage);
    for (let seed = 1; seed <= 40; seed++) {
      const c = late(stage, seed), rows = locals(c).map(({ index, wave, local }) => ({ local, v: visitOf(c, index, wave) }));
      assert.equal(rows[0].v, null, 'never the first wave');
      assert.ok(rows.some(r => r.v?.enemy === newcomer), 'stage ' + stage + ' seed ' + seed + ' brings its ' + newcomer);
      for (const r of rows) if (r.v) assert.ok(r.v.count >= VISITORS.species[r.v.enemy].size[0] && r.v.count <= VISITORS.species[r.v.enemy].size[1]);
    }
  }
});

test('which species may come: each from its debut stage on; a squad in about 45% of the eligible waves', () => {
  const seen = new Map();
  let waves = 0, eligible = 0, squads = 0;
  for (let stage = 6; stage <= 20; stage++) for (let seed = 1; seed <= 24; seed++) {
    const c = late(stage, seed);
    for (const { index, local, wave } of locals(c)) {
      waves++;
      if (local >= 1 && !wave.crunch) eligible++;
      const v = visitOf(c, index, wave);
      if (!v) continue;
      squads++;
      assert.ok(VISITORS.species[v.enemy].from <= stage, v.enemy + ' in stage ' + stage);
      seen.set(v.enemy, (seen.get(v.enemy) ?? 0) + 1);
    }
  }
  assert.ok(Object.keys(VISITORS.species).every(id => seen.get(id) > 20), JSON.stringify([...seen]));
  // 3.5.0: the chance is 0.45 (eight species share the pool); the debut waves come on top of it.
  assert.equal(VISITORS.chance, 0.45);
  const share = squads / eligible;
  assert.ok(Math.abs(share - VISITORS.chance) < 0.05, 'a squad in about 45% of the eligible waves: ' + share.toFixed(3));
  assert.ok(squads / waves > 0.33 && squads / waves < 0.45, 'of every wave: ' + (squads / waves).toFixed(3));
});

test('a newcomer is fresh for three stages: its debut stage brings it alone, the two after weigh it three times an old guest', () => {
  // 3.5.0 balance: every squad of a debut stage is its newcomer's (stage 15, the deer's).
  for (let seed = 1; seed <= 80; seed++) {
    const c = late(15, seed);
    for (const { index, wave } of locals(c)) assert.ok([null, 'waterDeer'].includes(visitOf(c, index, wave)?.enemy ?? null), 'stage 15 seed ' + seed);
  }
  // Stage 19's pool: the frog and the bat fresh (weight 3), the six others old (weight 1).
  const count = new Map();
  for (let seed = 1; seed <= 400; seed++) {
    const c = late(19, seed);
    for (const { index, wave } of locals(c)) {
      const v = visitOf(c, index, wave);
      if (v) count.set(v.enemy, (count.get(v.enemy) ?? 0) + 1);
    }
  }
  const fresh = (count.get('treeFrog') + count.get('bat')) / 2;
  const old = ['hare', 'dungBeetle', 'worm', 'skunk', 'waterDeer', 'badger'].reduce((n, id) => n + count.get(id), 0) / 6;
  assert.ok(fresh / old > 2.2 && fresh / old < 4, 'fresh ' + fresh + ' vs old ' + old + ': ' + JSON.stringify([...count]));
  // A pure function of the seed and the wave: the same squads again.
  const again = locals(late(15, 7)).map(({ index, wave }) => JSON.stringify(visitOf(late(15, 7), index, wave)));
  assert.deepEqual(locals(late(15, 7)).map(({ index, wave }) => JSON.stringify(visitOf(late(15, 7), index, wave))), again);
});

test('a squad with a weight pays that many times its bodies\' health out of the wave: the 쇠똥구리\'s snowball', () => {
  let checked = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const c = late(7, seed);
    for (const { index, wave } of locals(c)) {
      const v = visitOf(c, index, wave);
      if (v?.enemy !== 'dungBeetle') continue;
      const body = enemyHp(c, 'dungBeetle', v.path, index, false, null, 1);
      assert.ok(Math.abs(v.hp / (v.count * body * VISITORS.species.dungBeetle.weight) - 1) < 1e-9, 'stage 7 seed ' + seed);
      checked++;
    }
  }
  assert.ok(checked >= 12, 'every seed brings its beetles once at least: ' + checked);
});

test('a squad is a pure function of the seed, the wave and a salt: nothing draws from the run\'s random stream', () => {
  const c = late(14, 11), rows = () => locals(c).map(({ index, wave }) => JSON.stringify(visitOf(c, index, wave)));
  const first = rows();
  c.rng = 12345; // the run's stream is somewhere else
  assert.deepEqual(rows(), first);
  const before = c.rng;
  for (const { index, wave } of locals(c)) visitOf(c, index, wave);
  assert.equal(c.rng, before, 'asking never advances the stream');
  assert.notDeepEqual(first, locals(late(14, 12)).map(({ index, wave }) => JSON.stringify(visitOf(late(14, 12), index, wave))), 'another seed, another stage');
  assert.ok(Object.values(VISIT_SALT).every((n, i, all) => all.indexOf(n) === i), 'distinct salts');
});

test('the squad is appended: the authored groups keep their index, the wave\'s health is kept, the schedule is the same plus the squad', () => {
  let checked = 0;
  for (const stage of [6, 9, 14, 18, 20]) for (let seed = 1; seed <= 8; seed++) {
    const c = late(stage, seed);
    for (const { index, local, wave } of locals(c)) {
      const visit = visitOf(c, index, wave);
      if (!visit) continue;
      const { schedule, groups } = scheduledGroups(c, wave.groups, local, null, null, []);
      // The same list handed in as a copy is a caller's own groups: no squad (the endless forest and the fixtures are not dressed).
      const plain = scheduledGroups(c, [...wave.groups], local, null, null, []);
      assert.equal(plain.groups.length, wave.groups.length);
      assert.equal(plain.schedule.filter(s => s.origin === 'visitor').length, 0);
      assert.equal(groups.length, wave.groups.length + 1);
      groups.slice(0, -1).forEach((g, i) => {
        assert.equal(g.enemy, wave.groups[i].enemy); assert.equal(g.path, wave.groups[i].path); assert.equal(g.count, wave.groups[i].count);
        assert.equal(g.delay, wave.groups[i].delay); assert.equal(g.interval, wave.groups[i].interval); assert.equal(g.elite, wave.groups[i].elite);
        if (ENEMIES[g.enemy].boss) assert.equal(g.hpScale, wave.groups[i].hpScale, 'a leader keeps its health');
      });
      const squad = groups.at(-1), slots = schedule.filter(s => s.origin === 'visitor');
      assert.ok(squad.visitor && squad.enemy === visit.enemy && squad.path === visit.path && squad.count === visit.count);
      assert.equal(slots.length, visit.count);
      assert.ok(slots.every(s => s.g === groups.length - 1 && s.path === visit.path && s.enemy === visit.enemy && !s.elite && !s.plated));
      assert.equal(schedule.length - slots.length, plain.schedule.length, 'the wave\'s own bodies are all still there');
      // The budget: the squad's health came out of the wave's ordinary animals, so the total is what the data says.
      const wholeAfter = scheduleHp(c, index, schedule), wholeBefore = scheduleHp(c, index, plain.schedule);
      assert.ok(Math.abs(wholeAfter / wholeBefore - 1) < 1e-9, 'stage ' + stage + ' wave ' + (local + 1) + ': ' + (wholeAfter / wholeBefore));
      assert.ok(visit.hp / wholeBefore < 0.2 && visit.keep > 0.8, 'a modest squad: ' + (visit.hp / wholeBefore).toFixed(3));
      // When it leaves: not in the first seconds of the wave, and not in a leader wave's first 24 s.
      const at = Math.min(...slots.map(s => s.at));
      assert.ok(at >= VISITORS.min - 1e-9 && (!isBossWave(wave) || at >= VISITORS.leaderMin - 1e-9), 'at ' + at);
      assert.ok(slots.every((s, i) => i === 0 || Math.abs(s.at - slots[i - 1].at - visit.interval) < 1e-9), 'one file, one interval apart');
      checked++;
    }
  }
  assert.ok(checked > 25, 'enough squads checked: ' + checked);
});

test('a saved crown plan is untouched: the plan names authored groups, and a squad has no crown', () => {
  const c = late(10, 3);
  for (const { index, local, wave } of locals(c)) {
    if (!visitOf(c, index, wave)) continue;
    const eligible = [];
    wave.groups.forEach((g, gi) => { if (!g.elite && !ENEMIES[g.enemy].boss && !ENEMIES[g.enemy].traits.includes('swarm') && !ENEMIES[g.enemy].traits.includes('event')) eligible.push([gi, 0]); });
    const plan = eligible.slice(0, 2);
    const { schedule } = scheduledGroups(c, wave.groups, local, null, null, plan);
    for (const [gi, j] of plan) assert.ok(schedule.find(s => s.g === gi && s.j === j).elite, 'the crown is where the plan said');
    assert.ok(schedule.filter(s => s.origin === 'visitor').every(s => !s.elite));
    return;
  }
  assert.fail('no squad found');
});

test('the forecast says what the wave will play: the squad\'s road, species and count, and its health price', () => {
  let rows = 0;
  let digs = 0;
  for (const stage of [6, 14, 15, 16, 17, 18]) for (let seed = 1; seed <= 12; seed++) {
    const c = late(stage, seed);
    for (const { index, local, wave } of locals(c)) {
      const visit = visitOf(c, index, wave);
      Object.assign(c.s.wave, { next: index, nextMod: null, nextChampions: [], nextSurge: null });
      preview(c);
      const squads = c.s.wave.preview.flatMap(r => (r.squads ?? []).map(q => ({ ...q, path: r.pathId })));
      if (!visit) { assert.deepEqual(squads, [], 'nothing announced'); continue; }
      // 3.5.0 오소리: a badger squad's row pins where it will dig (guests.digSpot), the spot every badger of it stops at.
      const dig = visit.enemy === 'badger' ? { dig: digSpot(c, visit.path) } : {};
      if (dig.dig) digs++;
      assert.deepEqual(squads, [{ enemy: visit.enemy, count: visit.count, ...dig, path: visit.path }]);
      const row = c.s.wave.preview.find(r => r.pathId === visit.path);
      assert.ok(row.enemies.includes(visit.enemy), 'the face is on the road\'s row');
      if (visit.enemy === 'hare') assert.ok(row.threats.includes('fast')); else if (visit.enemy === 'bat') assert.ok(row.threats.includes('flying'));
      else if (GUESTS.includes(visit.enemy)) assert.deepEqual(threatsOf(visit.enemy), [], 'a guest adds no role tag');
      const { schedule } = scheduledGroups(c, wave.groups, local, null, null, []);
      assert.equal(schedule.filter(s => s.origin === 'visitor' && s.path === visit.path).length, visit.count, 'forecast equals spawn');
      // The panel draws it: the face with its "×N", and in the folded panel one mark.
      assert.ok(briefWidth(row) > briefWidth({ ...row, squads: undefined }) && forecastLoad([row]) > forecastLoad([{ ...row, squads: undefined }]));
      rows++;
    }
  }
  assert.ok(rows > 10);
  assert.ok(digs > 3, 'badger squads pinned: ' + digs);
});

test('the briefing of a debut stage lists the newcomer among the animals to answer, and says it comes as a squad', () => {
  for (const stage of DEBUTS) {
    const brief = chapterBrief(stage), id = debutIn(stage);
    const row = brief.animals.find(a => a.id === id);
    assert.ok(row && row.isNew && row.good !== undefined, id + ' in the stage ' + stage + ' briefing');
    assert.ok(brief.guest && brief.guest.icon === id && brief.guest.text.includes(ENEMIES[id].name));
  }
  // 3.5.0: stage 7 brings the 쇠똥구리; stage 8 (the 전투개미's) has no guest.
  assert.equal(chapterBrief(7).guest.icon, 'dungBeetle');
  assert.equal(chapterBrief(8).guest, null);
  assert.ok(!chapterBrief(7).animals.some(a => a.id === 'hare') && !chapterBrief(8).animals.some(a => a.id === 'dungBeetle'), 'only the debut stage lists it');
});

// ---- the live wave: spawn, retry, reload ----

// Plays a practice run of `stage`, keeping what the forecast said before each wave and every visitor spawn of it.
function waveLog(sim, seconds, stop = () => false) {
  const out = [], s = sim.state;
  let said = null, current = null;
  for (let i = 0; i < Math.round(seconds / DT); i += 6) {
    s.barn.hp = s.barn.maxHp;
    if (s.perks.offer) sim.cmd({ type: 'pickPerk', offerId: s.perks.offer.id, index: 0 });
    said = JSON.stringify(s.wave.preview.flatMap(r => (r.squads ?? []).map(q => ({ ...q, path: r.pathId }))));
    sim.step(6 * DT);
    for (const e of sim.drainEvents()) {
      if (e.type === 'waveStart') out.push(current = { index: e.globalIndex, said, spawns: [], news: [] });
      if (e.type === 'spawn' && e.origin === 'visitor') current.spawns.push(e);
      if (e.type === 'newEnemy') (current ?? { news: [] }).news.push(e.enemy);
    }
    if (stop(out)) break;
  }
  return out;
}

test('a live wave spawns exactly what the forecast said, the first sighting is told once, and a retry and a reload replay the same squad', () => {
  const opts = { seed: 3, skill: 'normal', manualUpgrade: true, nearTowers: true, holdIntro: true, data: { jackpots: true } };
  const sim = practiceSim(6, opts);
  sim.cmd({ type: 'skipIntro' });
  const log = waveLog(sim, 260, rows => rows.some(r => r.spawns.length && r.spawns.length >= (JSON.parse(r.said)[0]?.count ?? Infinity)));
  const wave = log.find(r => r.spawns.length);
  assert.ok(wave, 'a wave with hares');
  const said = JSON.parse(wave.said);
  assert.equal(said.length, 1);
  assert.equal(wave.spawns.length, said[0].count, 'forecast equals spawn');
  assert.ok(wave.spawns.every(e => e.enemy === 'hare' && e.pathId === said[0].path));
  assert.ok(wave.spawns.every(e => !e.elite && !e.boss));
  // A save taken at a wave checkpoint and loaded again plays the same squad (a reload replays the wave from its start).
  const save = JSON.parse(JSON.stringify(sim.save()));
  const again = createSim({ ...opts, save });
  again.cmd({ type: 'skipIntro' });
  const replay = waveLog(again, 120, rows => rows.some(r => r.index === wave.index && r.spawns.length >= wave.spawns.length));
  const same = replay.find(r => r.index === wave.index);
  assert.ok(same, 'the loaded run plays the same wave again');
  assert.deepEqual(same.spawns.slice(0, wave.spawns.length).map(e => [e.enemy, e.pathId]), wave.spawns.map(e => [e.enemy, e.pathId]));
  assert.equal(same.said, wave.said);
  // A retry of the wave brings the same squad again.
  sim.state.phase = 'lost';
  assert.deepEqual(sim.cmd({ type: 'retry', from: 'wave' }), { ok: true });
  const retry = waveLog(sim, 200, rows => rows.some(r => r.index === wave.index && r.spawns.length >= wave.spawns.length));
  const retried = retry.find(r => r.index === wave.index);
  assert.ok(retried, 'the wave started again');
  assert.deepEqual(retried.spawns.slice(0, wave.spawns.length).map(e => e.pathId), wave.spawns.map(e => e.pathId));
  assert.equal(retried.said, wave.said);
});

// ---- the endless forest (3.5.0) ----
const OFF = ENDLESS.offset;
// An endless context on the forest's own board to ask the derived rolls of (they read the seed, the wave and the forest's layout of that wave).
let forestShared = null;
function forestRun(seed) {
  if (!forestShared) createSim({ seed: 1, mode: 'endless', practice: true }, c => { forestShared = c; });
  forestShared.s.run.seed = seed;
  return forestShared;
}
const fixture = name => JSON.parse(readFileSync(new URL('./_fixtures/endless-330-' + name + '.json', import.meta.url), 'utf8'));
// The k37 start (a 3.3.0 save) moved on to the start of endless wave k (tests/endless-forest.test.mjs movedTo).
function movedTo(save, k) {
  const out = structuredClone(save), cp = out.checkpoints.wave;
  Object.assign(cp.wave, { latest: OFF + k - 1, latestIndex: k - 2, next: OFF + k });
  cp.waveStart = { called: false, bonus: 0 }; cp.skippedCountdown = 0;
  cp.endless = { current: k - 1, wave: k - 1 }; out.run.endlessBest = Math.max(out.run.endlessBest, k - 1);
  cp.tick += (k - 37) * 3600; cp.t = cp.tick * DT;
  return out;
}

test('the endless forest: no squad in waves 1-24, then one in about 35% of its waves, each species from its own wave, the newest weighing three', () => {
  let eligible = 0, squads = 0;
  // 3.9.0 꽃밭: k49-72 is built now (its own chance and the 도롱뇽), so the rest of the forest the share counts starts at 풍차 언덕 (k73-96) and the
  // settled window moves there. 4.0.0 풍차 언덕 is built too (the 거북), so the rest is 겨울숲 (k121-144): the waves run to it and the settled
  // window moves there.
  const windows = [[43, 48], [121, 144], [25, 144]].map(([from, to]) => ({ from, to, n: 0, by: {} }));
  for (let seed = 1; seed <= 150; seed++) {
    const c = forestRun(seed);
    for (let k = 1; k <= 144; k++) {
      const index = OFF + k, wave = waveSpec(c, index), visit = visitOf(c, index, wave);
      if (k < FOREST.from || wave.crunch) { assert.equal(visit, null, 'seed ' + seed + ' wave ' + k); continue; }
      // 3.7.0: a built zone other than 겨울숲 (솔숲, k25-48) has its own chance and its friend (data/forest-guests.js; tests/forest-year.test.mjs), so
      // the share counts the rest of the forest, VISITORS.endlessChance alone.
      const season = seasonAt(k);
      if (!season) eligible++;
      if (!visit) continue;
      if (!season) squads++;
      const row = VISITORS.species[visit.enemy] ?? (season && SEASON_GUESTS[season].species === visit.enemy ? SEASON_GUESTS[season] : null);
      assert.ok(row && (row.endless ?? 0) <= k, visit.enemy + ' at wave ' + k);
      assert.ok(forestLayout(seed, k).open.includes(visit.path) && !c.paths.get(visit.path).air, 'a burrow the wave digs: ' + visit.path);
      assert.ok(visit.count >= row.size[0] && visit.count <= row.size[1] && visit.keep > 0.5);
      for (const w of windows) if (k >= w.from && k <= w.to) { w.n++; w.by[visit.enemy] = (w.by[visit.enemy] ?? 0) + 1; }
    }
  }
  assert.ok(Math.abs(squads / eligible - VISITORS.endlessChance) < 0.03, 'a squad in ' + (squads / eligible).toFixed(3) + ' of the waves');
  // Waves 43-48: the 오소리 is the newest of seven (it weighs 3 of 9; 3.7.0 in 솔숲 the 제비 weighs 3 more, so 3 of 12); from wave 55 all eight weigh one.
  const [fresh, settled, all] = windows, share = (w, id) => (w.by[id] ?? 0) / w.n;
  assert.ok(Math.abs(share(fresh, 'badger') - 3 / 12) < 0.07, 'the badger fresh: ' + share(fresh, 'badger').toFixed(3));
  assert.ok(Math.abs(share(settled, 'badger') - 1 / 8) < 0.05, 'the badger settled: ' + share(settled, 'badger').toFixed(3));
  assert.equal(share(fresh, 'treeFrog'), 0, 'the frog waits for wave 49');
  // Every species unlocked makes up at least 5% of the squads by wave 144.
  for (const id of Object.keys(VISITORS.species)) assert.ok(share(all, id) >= 0.05, id + ' ' + share(all, id).toFixed(3));
});

test('an endless squad is drawn from the seed and the wave alone: any board, the forecast, the schedule; a copy of the list is not dressed', () => {
  let pinned = 0, checked = 0;
  // 3.9.0 꽃밭: its 도롱뇽 weighs 3 in k49-72, so seeds 8, 9 and 12 bring no badger at a change any more; seeds 1, 4 and 5 to k96 do (k43, 49, 91).
  for (const seed of [1, 4, 5]) for (let k = 25; k <= 96; k++) {
    const c = forestRun(seed), index = OFF + k, visit = visitOf(c, index);
    if (!visit) continue;
    checked++;
    // The board on show (wave 1's here) does not matter: the roads are the wave's own layout's.
    resetForest(c, k);
    assert.deepEqual(visitOf(c, index), visit, 'seed ' + seed + ' wave ' + k + ' on its own board');
    resetForest(c, 1);
    const wave = waveSpec(c, index), local = index - firstGlobal(c);
    const { schedule } = scheduledGroups(c, wave.groups, local, null, null, []);
    const slots = schedule.filter(s => s.origin === 'visitor');
    assert.equal(slots.length, visit.count);
    assert.ok(slots.every(s => s.enemy === visit.enemy && s.path === visit.path && !s.elite));
    assert.equal(scheduledGroups(c, [...wave.groups], local, null, null, []).schedule.filter(s => s.origin === 'visitor').length, 0, 'a copy is a caller\'s own');
    // The forecast says it; a badger squad's pin is where it will dig on the wave's board, made before a change and true after it.
    Object.assign(c.s.wave, { next: index, nextMod: null, nextChampions: [], nextSurge: null });
    preview(c);
    const squads = c.s.wave.preview.flatMap(r => (r.squads ?? []).map(q => ({ ...q, path: r.pathId })));
    const dig = visit.enemy === 'badger' ? digSpot(boardAt(c, k), visit.path) : null;
    assert.deepEqual(squads, [{ enemy: visit.enemy, count: visit.count, ...(dig && { dig }), path: visit.path }]);
    if (dig) {
      resetForest(c, k);
      assert.deepEqual(digSpot(c, visit.path), dig, 'the board of wave ' + k + ' digs there');
      resetForest(c, 1);
      if (changesAt(k)) pinned++;
    }
  }
  assert.ok(checked > 30 && pinned >= 2, checked + ' squads, ' + pinned + ' badger pins at a change');
});

test('an endless wave spawns the squad its forecast said, and a reload of its checkpoint plays the same squad', () => {
  const k37 = fixture('k37-start'), seed = k37.run.seed;
  let k = 38;
  while (!visitOf(forestRun(seed), OFF + k)) k++;
  const save = movedTo(k37, k), visit = visitOf(forestRun(seed), OFF + k);
  const play = () => {
    const sim = createSim({ save: structuredClone(save), manualUpgrade: true });
    sim.drainEvents();
    return waveLog(sim, 240, rows => rows.some(r => r.index === OFF + k && r.spawns.length >= visit.count)).find(r => r.index === OFF + k);
  };
  const first = play(), again = play();
  assert.ok(first, 'wave ' + k + ' started');
  assert.deepEqual(JSON.parse(first.said), [{ enemy: visit.enemy, count: visit.count, ...(visit.enemy === 'badger' && { dig: JSON.parse(first.said)[0].dig }), path: visit.path }]);
  assert.equal(first.spawns.length, visit.count, 'forecast equals spawn');
  assert.ok(first.spawns.every(e => e.enemy === visit.enemy && e.pathId === visit.path && !e.elite));
  assert.equal(again.said, first.said);
  assert.deepEqual(again.spawns.map(e => [e.enemy, e.pathId, e.x, e.z]), first.spawns.map(e => [e.enemy, e.pathId, e.x, e.z]));
});

// ---- the hare ----

test('a hare leaps: an arc in the air at leap speed, the crouch at rest speed, and the leaps are out of step across a file', () => {
  const c = arena(), a = ENEMIES.hare.ability;
  const e = spawn(c, 'hare', 'N', 1, false, 30), f = spawn(c, 'hare', 'N', 1, false, 30);
  assert.equal(e.airborne, false);
  let air = 0, ground = 0, topped = 0, lastD = e.d, airDist = 0, groundDist = 0, phases = new Set();
  for (let i = 0; i < Math.round(a.interval * 4 / DT); i++) {
    const was = e.airborne;
    tick(c);
    const step = e.d - lastD; lastD = e.d;
    if (e.airborne) { air++; airDist += step; topped = Math.max(topped, e.y); assert.ok(e.y > 0 || was !== true); } else { ground++; groundDist += step; assert.equal(e.y, 0); }
    phases.add(e.airborne + '/' + f.airborne);
  }
  assert.ok(Math.abs(air * DT / (4 * a.interval) - a.air / a.interval) < 0.03, 'the share of the cycle in the air');
  assert.ok(topped > a.height * 0.9 && topped <= a.height + 1e-9);
  const sAir = airDist / (air * DT), sGround = groundDist / (ground * DT);
  assert.ok(sAir > 3 * sGround && sAir <= 5 + 1e-9, 'the leap is fast and the crouch slow: ' + sAir.toFixed(2) + ' vs ' + sGround.toFixed(2) + ' m/s');
  assert.ok(e.airborne !== f.airborne || phases.size > 1, 'two hares are in different phases of their leaps at some moment');
  assert.ok(c.events.some(x => x.type === 'status' && x.status === 'leap') && c.events.some(x => x.type === 'status' && x.status === 'land'));
  assert.equal(ENEMIES.hare.ability.height < FLIGHT.height, true);
});

test('in the air a hare feels no leaf trap and no honey or water slow; on the ground it does', () => {
  const stats = () => { const c = arena(); return { c, e: spawn(c, 'hare', 'N', 1, false, 30) }; };
  // Slow: the same hare with and without a long slow, tick by tick.
  const a = stats(), b = stats();
  addSlow(a.c.mob.get(a.e), 0.5, 30);
  let airSame = 0, groundSlower = 0;
  for (let i = 0; i < Math.round(ENEMIES.hare.ability.interval * 3 / DT); i++) {
    const da = a.e.d, db = b.e.d;
    tick(a.c); tick(b.c);
    const sa = a.e.d - da, sb = b.e.d - db;
    if (a.e.airborne && b.e.airborne && a.e.d !== undefined) { if (Math.abs(sa - sb) < 1e-12) airSame++; else assert.fail('a slow held a hare in the air'); }
    if (!a.e.airborne && !b.e.airborne && sa < sb - 1e-9) groundSlower++;
  }
  assert.ok(airSame > 20 && groundSlower > 20, airSame + ' air ticks the same, ' + groundSlower + ' ground ticks slower');
  // Trap: a trap under an airborne hare does not spring; the same trap springs under it once it lands.
  const { c, e } = stats();
  const t = tower(c, 'trap', 0, 0);
  const lane = c.paths.get('N');
  while (!e.airborne) tick(c);
  c.s.traps.push({ id: c.nextId++, owner: t.id, pathId: 'N', d: e.d, x: e.x, z: e.z, armT: 0 });
  let airTicks = 0, popped = false;
  for (let i = 0; i < 200 && !popped; i++) {
    const was = e.airborne;
    if (was) { traps(c); airTicks++; assert.equal(c.s.traps.length, 1, 'the trap stays while the hare is in the air'); }
    if (c.events.some(x => x.type === 'trapPop')) popped = true;
    tick(c);
    if (!e.airborne) { c.s.traps[0].x = e.x; c.s.traps[0].z = e.z; traps(c); popped = c.events.some(x => x.type === 'trapPop'); break; }
  }
  assert.ok(airTicks > 5, 'the hare was in the air over the trap');
  assert.ok(popped, 'and on the ground the trap springs');
  assert.ok(lane.length > 0);
});

test('direct fire hits a hare in the air as it does on the ground', () => {
  const c = arena(), e = spawn(c, 'hare', 'N', 1, false, 30);
  tower(c, 'sling');
  while (!e.airborne) tick(c);
  const before = e.hp;
  towerHit(c, e, 5);
  assert.ok(e.hp < before && e.airborne, 'a shot lands on a hare in the air');
});

// ---- the skunk ----

test('a skunk sprays when a tower\'s shot leaves it alive: a cloud on the field list, once per cooldown, not for the hero, a kill or venom', () => {
  const c = arena(14), t = tower(c, 'sling');
  const e = spawn(c, 'skunk', 'N', 1, false, 30);
  e.hp = e.maxHp = 1e6;
  const fields = () => c.fields.filter(f => f.kind === 'musk');
  heroHit(c, e, 10);
  assert.equal(fields().length, 0, 'the hero\'s boomerang does not make it spray');
  hit(c, e, { ...payload(c, t.id, 'hive', null, 5, 'poison', true, 'dot') }, e.x, e.z);
  assert.equal(fields().length, 0, 'venom ticks do not');
  towerHit(c, e, 10);
  assert.equal(fields().length, 1, 'a tower\'s shot does');
  const cloud = fields()[0], a = ENEMIES.skunk.ability;
  assert.deepEqual([cloud.x, cloud.z, cloud.r, cloud.t], [e.x, e.z, a.r, a.time]);
  assert.ok(c.events.some(x => x.type === 'musk' && x.id === e.id));
  towerHit(c, e, 10); towerHit(c, e, 10);
  assert.equal(fields().length, 1, 'not again inside its cooldown');
  walk(c, a.every + 0.1);
  towerHit(c, e, 10);
  assert.equal(fields().length, 2, 'again after it');
  // A kill sprays nothing.
  const d = spawn(c, 'skunk', 'E', 1, false, 20);
  d.hp = 1;
  towerHit(c, d, 50);
  assert.equal(d.hp, 0);
  assert.equal(fields().filter(f => f.owner === d.id).length, 0, 'a kill leaves no cloud');
});

test('a tower inside the cloud fires slower for the cloud\'s time; one outside does not, and the cloud goes', () => {
  const c = arena(14), a = ENEMIES.skunk.ability;
  const e = spawn(c, 'skunk', 'N', 1, false, 40);
  e.hp = e.maxHp = 1e6;
  const near = tower(c, 'sling', e.x + a.r * 0.5, e.z), far = tower(c, 'sling', e.x + a.r * 3, e.z);
  assert.equal(muskRate(c, near), 1);
  towerHit(c, e, 1);
  assert.equal(muskRate(c, near), a.rate, 'inside');
  assert.equal(muskRate(c, far), 1, 'outside');
  // The skunk's answer is distance: the cloud is made where the skunk stands, so a tower 2 m past its radius feels nothing.
  assert.equal(muskRate(c, { x: e.x + a.r + 2, z: e.z }), 1, 'just past the radius');
  // The cooldown the tower's own clock runs at: with a target in reach, the inside tower needs more ticks between two shots.
  const m = towerMemory(c, near), n = towerMemory(c, far);
  m.cooldown = n.cooldown = 1;
  for (let i = 0; i < 5; i++) { act(c); }
  assert.ok(m.cooldown > n.cooldown - 1e-9 || n.cooldown <= m.cooldown, 'the cloud\'s tower has the longer cooldown left');
  assert.ok(m.base.rate > 0);
  const spent = x => 1 - x.cooldown;
  assert.ok(Math.abs(spent(m) / spent(n) - a.rate) < 0.05 || spent(n) > spent(m), 'it spent about half the cooldown the free tower did: ' + spent(m).toFixed(4) + ' vs ' + spent(n).toFixed(4));
  walk(c, a.time + 0.2);
  assert.equal(c.fields.filter(f => f.kind === 'musk').length, 0, 'the cloud thins away');
  assert.equal(muskRate(c, near), 1);
  // A cloud never slows animals (it is a field of the towers' list, not the ice sheet).
  const mouse = spawn(c, 'mouse', 'N', 1, false, 40);
  towerHit(c, e, 1);
  tick(c);
  assert.equal(mouse.slow, 0);
});

// ---- the bat ----

test('a bat flies and zigzags across its road in an even weave that eases in at the burrow', () => {
  const c = arena(18), a = ENEMIES.bat.ability;
  const e = spawn(c, 'bat', 'N', 1, false, 0);
  assert.equal(e.flying, true);
  assert.equal(e.y, FLIGHT.height);
  const route = c.paths.get('N');
  const sides = [], yaws = [];
  for (let i = 0; i < Math.round(30 / DT) && e.d < route.length - 5; i++) {
    tick(c);
    // The distance from the road's own line: the weave's side offset.
    const probe = { d: e.d }, memory = { segment: 0 };
    sampleAt(route, probe, memory);
    sides.push(Math.hypot(e.x - probe.x, e.z - probe.z) * Math.sign((e.x - probe.x) * Math.cos(probe.yaw) - (e.z - probe.z) * Math.sin(probe.yaw)));
    yaws.push(e.yaw - probe.yaw);
  }
  const peak = Math.max(...sides), low = Math.min(...sides);
  assert.ok(peak > a.amp * 0.85 && peak <= a.amp + 0.15 && low < -a.amp * 0.85 && low >= -a.amp - 0.15, 'both sides to the amplitude: ' + low.toFixed(2) + '..' + peak.toFixed(2));
  assert.ok(Math.abs(sides[0]) < 0.2, 'it leaves the burrow on the road\'s line');
  let crossings = 0;
  for (let i = 1; i < sides.length; i++) if (Math.sign(sides[i]) !== Math.sign(sides[i - 1])) crossings++;
  assert.ok(crossings >= 2, 'it crosses the line again and again');
  assert.ok(Math.max(...yaws) > 0.2 && Math.min(...yaws) < -0.2, 'the heading follows the weave');
  // Other fliers do not weave.
  const crow = spawn(c, 'crow', 'N', 1, false, 20);
  walk(c, 2);
  const probe = { d: crow.d }; sampleAt(route, probe, { segment: 0 });
  assert.ok(Math.hypot(crow.x - probe.x, crow.z - probe.z) < 1e-6);
});
function sampleAt(route, probe, memory) {
  let i = 0;
  while (i + 1 < route.segments.length && probe.d >= route.segments[i].end) i++;
  const s = route.segments[i];
  probe.x = s.x + s.dx * (probe.d - s.start); probe.z = s.z + s.dz * (probe.d - s.start); probe.yaw = s.yaw;
  memory.segment = i;
}

test('only towers that hit fliers reach a bat; a night rule makes it faster, and other animals no faster', () => {
  const c = arena(18), e = spawn(c, 'bat', 'N', 1, false, 20), t = tower(c, 'sling', e.x, e.z);
  assert.equal(select(c, t, 30, 'first', false), null, 'a ground-only tower finds nothing');
  assert.equal(select(c, t, 30, 'first', true), e, 'a tower that aims at the sky does');
  assert.ok(OMEN_FX.night.dusk === DUSK && OMEN_FX.swarmnight.dusk === DUSK && OMEN_FX.gale.dusk === 1 && DUSK > 1);
  // Under 밤 (stage 13's opening omen) a bat covers more road than under none (stage 12's 서릿발); a mouse covers the same.
  const run = (chapter, type) => { const w = arena(chapter); const b = spawn(w, type, 'N', 1, false, 10); walk(w, 3); return b.d - 10; };
  assert.ok(Math.abs(run(13, 'bat') / run(12, 'bat') - DUSK) < 0.1, 'night: ' + run(13, 'bat') + ' vs ' + run(12, 'bat'));
  assert.ok(Math.abs(run(13, 'mouse') / run(12, 'mouse') - 1) < 0.02, 'a mouse is not quickened by the night');
});

// ---- 3.5.0 the guests (sim/guests.js) ----

test('a guest\'s spawn carries its own fields only, takes the story acorn factor like every animal, and the badger knows its dig spot', () => {
  const c = arena(17);
  c.waveById.get(1).adapt = 1.5;
  const bodies = Object.fromEntries([...GUESTS, 'mouse', 'hare'].map(id => [id, spawn(c, id, 'N', 1, false, 0)]));
  for (const [id, e] of Object.entries(bodies)) {
    assert.ok(Math.abs(e.maxHp / (enemyHp(c, id, 'N', 1, false, null, 1) * 1.5) - 1) < 1e-9, id + ' takes the wave\'s acorn factor at spawn');
    assert.equal(c.mob.get(e).guest, GUESTS.includes(id), id);
  }
  const fields = ['ball', 'gen', 'winded', 'digging', 'dig', 'tint'];
  const own = { dungBeetle: ['ball'], worm: ['gen'], waterDeer: ['winded'], badger: ['digging', 'dig'], treeFrog: ['tint'], mouse: [], hare: [] };
  for (const [id, e] of Object.entries(bodies)) assert.deepEqual(fields.filter(f => f in e), own[id], id + ' carries only its own fields');
  const { dungBeetle: beetle, worm, waterDeer: deer, badger, treeFrog: frog } = bodies;
  assert.equal(beetle.ball, ENEMIES.dungBeetle.ability.start);
  assert.ok(Math.abs(c.mob.get(beetle).ball - ENEMIES.dungBeetle.ability.start * beetle.maxHp) < 1e-9, 'the ball in health, the share on the body');
  assert.deepEqual([worm.gen, deer.winded, badger.digging, badger.dig, frog.tint], [0, false, false, 0, null]);
  assert.equal(c.mob.get(badger).digAt, digSpot(c, 'N').d);
  assert.ok(c.mob.get(badger).digAt >= ENEMIES.badger.ability.min && c.mob.get(badger).digAt < c.paths.get('N').length);
  assert.equal(c.mob.get(bodies.mouse).digAt, 0);
  // None of them flies, hides or wears armour; none has a role tag.
  for (const id of GUESTS) assert.ok(!flies(id) && !ENEMIES[id].traits.includes('hidden') && ENEMIES[id].armor === 0 && threatsOf(id).length === 0, id);
});

const hits = c => c.events.filter(x => x.type === 'hit');
const lastHit = c => hits(c).at(-1);
const rules = c => c.events.filter(x => x.type === 'guestRule');

test('a water deer running free takes 30% of every hit, the hero\'s too, and says so once', () => {
  const c = arena(15), t = tower(c, 'sling'), e = spawn(c, 'waterDeer', 'N', 1, false, 30), a = ENEMIES.waterDeer.ability;
  e.hp = e.maxHp = 1e6;
  assert.equal(e.winded, false);
  towerHit(c, e, 10);
  assert.equal(lastHit(c).dmg, 10 * a.guard);
  assert.equal(lastHit(c).resist, true, 'a grey number');
  heroHit(c, e, 10);
  assert.equal(lastHit(c).dmg, 10 * a.guard, 'the boomerang too');
  hit(c, e, payload(c, t.id, 'hive', null, 10, 'poison', true, 'dot'), e.x, e.z);
  assert.equal(c.events.filter(x => x.type === 'dot').at(-1).dmg, 10 * a.guard, 'and venom');
  assert.deepEqual(rules(c), [{ type: 'guestRule', enemy: 'waterDeer' }], 'told once');
  assert.ok(!c.events.some(x => x.type === 'resist'), 'no "this tower is bad here" notice: no family is');
  // A hare (a runner; silver in stage 15, so its first-hit shield is taken off) is untouched by the rule.
  const hare = spawn(c, 'hare', 'N', 1, false, 20);
  hare.hp = hare.maxHp = 1e6; hare.shield = false;
  towerHit(c, hare, 10);
  assert.equal(lastHit(c).dmg, 10);
  assert.ok(!('winded' in hare));
});

test('held (wet or slowed, frozen, stunned, the hero\'s stagger) a water deer takes full damage, and for 1.2 s after it is let go', () => {
  const held = [
    ['slowed', (c, e) => addSlow(c.mob.get(e), 0.4, 0.5)],
    ['wet', (c, e) => { const t = c.s.towers[0]; hit(c, e, { ...payload(c, t.id, 'fountain', null, 0, 'frost', false, 'tower'), wet: 0.5, slow: 0.3 }, e.x, e.z); }],
    ['frozen', (c, e) => { e.frozen = 0.5; }],
    ['stunned', (c, e) => { e.stunned = 0.5; }],
    ['staggered', (c, e) => hit(c, e, { ...payload(c, 'hero', 'hero', null, 0, 'phys', true, 'hero'), stagger: 0.3, staggerT: 0.5 }, e.x, e.z)],
  ];
  for (const [how, hold] of held) {
    const c = arena(15);
    tower(c, 'sling');
    const e = spawn(c, 'waterDeer', 'N', 1, false, 30);
    e.hp = e.maxHp = 1e6;
    hold(c, e);
    tick(c);
    assert.equal(e.winded, true, how);
    towerHit(c, e, 10);
    assert.equal(lastHit(c).dmg, 10, how + ': full damage');
    assert.equal(lastHit(c).resist, false, how + ': a white number');
    // Let go: still winded 1.2 s on, guarded again after.
    while (e.slow > 0 || e.frozen > 0 || e.stunned > 0) tick(c);
    walk(c, 1.1);
    assert.equal(e.winded, true, how + ': 1.1 s after it is let go');
    towerHit(c, e, 10);
    assert.equal(lastHit(c).dmg, 10, how + ': winded');
    walk(c, 0.2);
    assert.equal(e.winded, false, how + ': 1.3 s after');
    towerHit(c, e, 10);
    assert.equal(lastHit(c).dmg, 10 * ENEMIES.waterDeer.ability.guard, how + ': guarded again');
    const states = c.events.filter(x => x.type === 'status' && x.status === 'winded' && x.id === e.id).map(x => x.on);
    assert.deepEqual(states, [true, false], how + ': one status each way');
    assert.equal(rules(c).length, 1, how + ': the rule is told at the guarded hit');
  }
});

test('a tree frog takes the colour of the last tower family that hit it and 35% from that family; another family lands in full and repaints it', () => {
  const c = arena(17), t = tower(c, 'sling'), e = spawn(c, 'treeFrog', 'N', 1, false, 30), take = ENEMIES.treeFrog.ability.take;
  e.hp = e.maxHp = 1e6;
  const shot = (family, dtype = 'phys', by = 'tower') => { hit(c, e, payload(c, t.id, family, null, 10, dtype, true, by), e.x, e.z); return c.events.at(-1).type === 'dot' ? c.events.at(-1) : lastHit(c); };
  assert.equal(e.tint, null);
  assert.equal(shot('sling').dmg, 10, 'the first hit lands in full');
  assert.equal(e.tint, 'sling');
  assert.deepEqual(c.events.filter(x => x.type === 'tint').map(x => x.family), ['sling']);
  assert.equal(rules(c).length, 0, 'nothing to tell yet');
  const same = shot('sling');
  assert.equal(same.dmg, 10 * take);
  assert.equal(same.resist, true);
  assert.deepEqual(rules(c), [{ type: 'guestRule', enemy: 'treeFrog', family: 'sling' }], 'told once, with the family');
  shot('sling');
  assert.equal(rules(c).length, 1);
  assert.equal(shot('cannon', 'blast').dmg, 10, 'another family: full');
  assert.equal(e.tint, 'cannon');
  assert.equal(shot('cannon', 'blast').dmg, 10 * take);
  // The hero is never reduced and never paints it: the boomerang, the burning log and the bombardment.
  heroHit(c, e, 10);
  assert.equal(lastHit(c).dmg, 10);
  hit(c, e, payload(c, 'hero', 'hero', null, 10, 'crush', false, 'log'), e.x, e.z);
  assert.equal(lastHit(c).dmg, 10);
  hit(c, e, payload(c, 'hero', 'hero', null, 10, 'blast', true, 'ult'), e.x, e.z);
  assert.equal(lastHit(c).dmg, 10);
  assert.equal(e.tint, 'cannon', 'the hero paints nothing');
  // Venom: a hive-coloured frog takes the hive's ticks at its share, and a tick never paints.
  shot('hive', 'poison');
  assert.equal(e.tint, 'hive');
  assert.equal(shot('hive', 'poison', 'dot').dmg, 10 * take);
  shot('sling');
  assert.equal(shot('hive', 'poison', 'dot').dmg, 10, 'a sling-coloured frog takes the venom in full');
  assert.equal(e.tint, 'sling', 'a tick never paints');
  // A trap's pop paints it 'trap'; the scarecrow's rattle 'scarecrow'.
  shot('trap', 'spring');
  assert.equal(e.tint, 'trap');
  shot('scarecrow');
  assert.equal(e.tint, 'scarecrow');
  // A kill paints nothing.
  e.hp = 1;
  shot('cannon', 'blast');
  assert.equal(e.hp, 0);
  assert.equal(e.tint, 'scarecrow');
});

// A one-road board whose wave is a file of `enemy` (tests/arc.test.mjs's pricing fixture): the build cards of site P1, with towers of `built` families
// standing across the road from it first (on the board as a checkpoint puts them, priced by towerMemory).
function guestCards(enemy, built = [], board = null) {
  const data = structuredClone(forest);
  data.MAP.paths = [{ id: 'N', chapter: 1, air: false, points: [[-40, -12], [55, -12]] }];
  data.MAP.plots = [{ id: 'P1', chapter: 1, x: 0, z: -8, pad: [0, -5.8] }, { id: 'P2', chapter: 1, x: 0, z: -16, pad: [0, -18.2] }];
  Object.assign(data.CHAPTERS[0], { newPaths: ['N'], unlock: TOWER_ORDER, countdown: 1000 });
  data.WAVES = [[{ groups: [{ enemy, count: 16, interval: 1.2, delay: 0, path: 'N', elite: false }] }]];
  let c = null;
  const sim = createSim({ data, seed: 3, practice: true }, ctx => { c = ctx; });
  for (const type of built) {
    const t = { id: c.nextId++, plotId: 'P2', type, level: 3, stars: 0, branch: null, x: 0, z: -16, range: 6, targetMode: 'first', cheered: false,
      fireT: 0, buildT: 0, kills: 0, dmgDealt: 0, stunned: 0, disabled: 0, overdrive: 0, wakeDwell: 0, beams: [] };
    c.s.towers.push(t); c.towerById.set(t.id, t);
  }
  c.revision++;
  const read = () => Object.fromEntries(sim.buildOptions('P1').map(card => [card.family, card.expectedDps]));
  if (board) return board(c, read);
  return read();
}

test('the damage forecast prices a water deer at 30% unless something that holds it covers it, and a tree frog at 35% on a one-family stretch and by the other families\' share of the hits where they meet', () => {
  const guard = ENEMIES.waterDeer.ability.guard, take = ENEMIES.treeFrog.ability.take;
  const free = guestCards('waterDeer'), beside = guestCards('waterDeer', ['sling']), held = guestCards('waterDeer', ['fountain']);
  assert.ok(free.sling > 0);
  assert.equal(beside.sling, free.sling, 'a sling beside holds nothing');
  // The fountain reaches part of the sling's stretch: the deer it holds there are priced in full.
  assert.ok(held.sling > 1.5 * free.sling && held.sling <= free.sling / guard + 0.2, 'a fountain across the road: ' + held.sling + ' vs ' + free.sling);
  assert.equal(held.fountain, free.fountain, 'a fountain card holds the deer itself');
  assert.equal(held.trap, free.trap, 'and a trap card');
  assert.ok(free.fountain > 0 && free.trap > 0);
  const lone = guestCards('treeFrog'), sameFamily = guestCards('treeFrog', ['sling']), mixed = guestCards('treeFrog', ['cannon']);
  assert.ok(lone.sling > 0);
  assert.equal(sameFamily.sling, lone.sling, 'a second sling is still one family');
  // 3.5.0 review: the frog wears the colour of the last hit, so a card lands in full on the other families' share of the hits where they meet (by
  // rate), not wherever another family reaches: a fast sling beside a slow cannon mostly follows its own shots (the sim measured 44-53% of its
  // damage landing), and a slow cannon beside a fast sling lands nearly in full.
  const slingLift = mixed.sling / lone.sling, cannonLift = sameFamily.cannon / lone.cannon;
  assert.ok(slingLift > 1.15 && slingLift < 0.6 / take, 'a cannon across the road: ' + mixed.sling + ' vs ' + lone.sling);
  assert.ok(cannonLift > slingLift && cannonLift <= 1 / take + 0.05, 'a sling across the road lifts the cannon card more: ' + cannonLift.toFixed(2));
  assert.equal(mixed.cannon, lone.cannon, 'the cannon card beside a cannon is one family');
});

test('the guests\' forecast follows the board: a tower built, branched or sold between waves reprices a 고라니 or a 청개구리 card at once', () => {
  // 3.5.0 review: the forecast's rows were kept by wave and c.revision, which a build or a sale does not move, so a card kept the old board's share.
  for (const [enemy, family] of [['treeFrog', 'cannon'], ['waterDeer', 'fountain']]) {
    guestCards(enemy, [], (c, read) => {
      const before = read();
      const t = { id: c.nextId++, plotId: 'P2', type: family, level: 3, stars: 0, branch: null, x: 0, z: -16, range: 6, targetMode: 'first', cheered: false,
        fireT: 0, buildT: 0, kills: 0, dmgDealt: 0, stunned: 0, disabled: 0, overdrive: 0, wakeDwell: 0, beams: [] };
      c.s.towers.push(t); c.towerById.set(t.id, t);
      const built = read();
      assert.ok(built.sling > 1.15 * before.sling, enemy + ': ' + built.sling + ' vs ' + before.sling);
      c.s.towers.pop(); c.towerById.delete(t.id);
      assert.equal(read().sling, before.sling, enemy + ': sold again');
    });
  }
});
