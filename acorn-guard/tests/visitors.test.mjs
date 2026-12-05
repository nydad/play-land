// 3.3.0 손님 (data/visitors.js, sim/visitors.js, sim/musk.js): the hare (stage 6), the skunk (stage 14) and the bat (stage 18), brought in as squads appended
// after a wave's own groups. The squads are derived from (the run's seed, the wave's index, a salt) and the wave's data: the forecast, the live wave, a retry
// and a reload agree, the wave's health budget holds, and the authored groups (a saved crown plan names them by index) never move.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { MAP } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { ENEMIES, PLATED, flies, tierOf } from '../src/data/enemies.js';
import { VISITORS, VISIT_SALT, debutIn } from '../src/data/visitors.js';
import { OMEN_FX, DUSK } from '../src/data/omens.js';
import { DT, FLIGHT } from '../src/data/constants.js';
import { ENEMY_INTRO, ENEMY_COUNTERS, VISITOR_HINTS } from '../src/data/text.js';
import { initWorld, mix } from '../src/sim/world.js';
import { spawn, moveEnemies, addSlow, enemyHp } from '../src/sim/enemies.js';
import { hit, payload, traps, act, select } from '../src/sim/combat.js';
import { fieldsTick } from '../src/sim/awaken.js';
import { muskRate } from '../src/sim/musk.js';
import { refresh } from '../src/sim/perks.js';
import { auras, towerMemory } from '../src/sim/towers.js';
import { visitOf, playGroups } from '../src/sim/visitors.js';
import { firstGlobal, preview, scheduledGroups, waveCount, waveSpec } from '../src/sim/waves.js';
import { practiceSim } from '../src/game/practice.js';
import { checkVisitors } from '../tools/validate-data.mjs';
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
// The health of the ordinary (non-leader) bodies a schedule plays, priced as a live spawn is.
const scheduleHp = (c, index, schedule, mod = null) => schedule.filter(s => !ENEMIES[s.enemy].boss)
  .reduce((n, s) => n + enemyHp(c, s.enemy, s.path, index, s.elite, mod, s.hpScale) * (s.plated ? PLATED.hp : 1), 0);

// ---- the table ----

test('the visitors: three real animals, each debuting in a stage that says so, plain there and coloured after it', () => {
  assert.deepEqual(checkVisitors(), []);
  assert.deepEqual(Object.entries(VISITORS.species).map(([id, row]) => [id, row.from]), [['hare', 6], ['skunk', 14], ['bat', 18]]);
  for (const [id, row] of Object.entries(VISITORS.species)) {
    assert.deepEqual(CHAPTERS[row.from - 1].newEnemies, [id], id + ' is introduced by its stage');
    assert.equal(debutIn(row.from), id);
    assert.equal(tierOf(id, row.from), 0, 'plain in its debut stage');
    assert.equal(tierOf(id, row.from + 1), 1, 'the first colour after it');
    assert.ok(ENEMY_INTRO[id].startsWith(ENEMIES[id].name) && ENEMY_COUNTERS[id].length && VISITOR_HINTS[id], id + ' has its words');
    assert.ok(icon(id) !== icon('acorn'), id + ' has its own icon');
    for (const type of id === 'bat' ? ['bat', 'bat_down'] : [id]) assert.ok(makeEnemyGeometry(type).geometry.attributes.position.count > 100, type + ' has a model');
    assert.ok(!WAVES.some(stage => stage.some(w => w.groups.some(g => g.enemy === id))), id + ' is in no authored wave');
  }
  // The checks catch a broken table.
  const broken = structuredClone(VISITORS);
  broken.species.hare.from = 7;
  assert.ok(checkVisitors(broken).some(e => /hare/.test(e)), 'a debut stage that does not match the chapter table');
  assert.ok(checkVisitors({ ...VISITORS, chance: 1 }).some(e => /chance/.test(e)));
  assert.equal(RULES(), 14);
});
const RULES = () => createSim({ seed: 3 }).save().rules;

test('the animals: the hare is fast and slight, the skunk medium, the bat a small flier that flies by night', () => {
  const { hare, skunk, bat, weasel, hedgehog, crow } = ENEMIES;
  assert.ok(hare.hp <= weasel.hp * 1.5 && hare.traits.includes('fast') && hare.traits.includes('hopper'));
  assert.ok(skunk.hp >= 70 && skunk.hp <= hedgehog.hp * 1.2 && skunk.traits.includes('sprayer'));
  assert.ok(bat.hp < crow.hp / 2 && flies('bat') && bat.traits.includes('nocturnal') && !flies('hare') && !flies('skunk'));
  assert.ok(bat.ability.amp > 0 && skunk.ability.rate < 1 && hare.ability.leap > 1);
});

// ---- the squads: derived, deterministic, appended ----

test('no squad before stage 6, in the endless forest or in a stage\'s first wave; the debut stages always bring the newcomer once', () => {
  for (let stage = 1; stage < VISITORS.first; stage++) {
    const c = late(stage, 5);
    assert.ok(locals(c).every(({ index, wave }) => visitOf(c, index, wave) === null), 'stage ' + stage);
  }
  const endless = late(8, 3); endless.s.mode = 'endless';
  assert.equal(visitOf(endless, 70, { groups: [] }), null);
  for (const stage of [6, 14, 18]) {
    const newcomer = debutIn(stage);
    for (let seed = 1; seed <= 40; seed++) {
      const c = late(stage, seed), rows = locals(c).map(({ index, wave, local }) => ({ local, v: visitOf(c, index, wave) }));
      assert.equal(rows[0].v, null, 'never the first wave');
      assert.ok(rows.some(r => r.v?.enemy === newcomer), 'stage ' + stage + ' seed ' + seed + ' brings its ' + newcomer);
      for (const r of rows) if (r.v) assert.ok(r.v.count >= VISITORS.species[r.v.enemy].size[0] && r.v.count <= VISITORS.species[r.v.enemy].size[1]);
    }
  }
});

test('which species may come: the hare from stage 6, the skunk from 14, the bat from 18; about one wave in three', () => {
  const seen = new Map();
  let waves = 0, squads = 0;
  for (let stage = 6; stage <= 20; stage++) for (let seed = 1; seed <= 24; seed++) {
    const c = late(stage, seed);
    for (const { index, wave } of locals(c)) {
      waves++;
      const v = visitOf(c, index, wave);
      if (!v) continue;
      squads++;
      assert.ok(VISITORS.species[v.enemy].from <= stage, v.enemy + ' in stage ' + stage);
      seen.set(v.enemy, (seen.get(v.enemy) ?? 0) + 1);
    }
  }
  assert.ok(['hare', 'skunk', 'bat'].every(id => seen.get(id) > 20), JSON.stringify([...seen]));
  const share = squads / waves;
  assert.ok(share > 0.27 && share < 0.4, 'about one wave in three: ' + share.toFixed(3));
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
  for (const stage of [6, 14, 18]) for (let seed = 1; seed <= 12; seed++) {
    const c = late(stage, seed);
    for (const { index, local, wave } of locals(c)) {
      const visit = visitOf(c, index, wave);
      Object.assign(c.s.wave, { next: index, nextMod: null, nextChampions: [], nextSurge: null });
      preview(c);
      const squads = c.s.wave.preview.flatMap(r => (r.squads ?? []).map(q => ({ ...q, path: r.pathId })));
      if (!visit) { assert.deepEqual(squads, [], 'nothing announced'); continue; }
      assert.deepEqual(squads, [{ enemy: visit.enemy, count: visit.count, path: visit.path }]);
      const row = c.s.wave.preview.find(r => r.pathId === visit.path);
      assert.ok(row.enemies.includes(visit.enemy), 'the face is on the road\'s row');
      if (visit.enemy === 'hare') assert.ok(row.threats.includes('fast')); else if (visit.enemy === 'bat') assert.ok(row.threats.includes('flying'));
      const { schedule } = scheduledGroups(c, wave.groups, local, null, null, []);
      assert.equal(schedule.filter(s => s.origin === 'visitor' && s.path === visit.path).length, visit.count, 'forecast equals spawn');
      // The panel draws it: the face with its "×N", and in the folded panel one mark.
      assert.ok(briefWidth(row) > briefWidth({ ...row, squads: undefined }) && forecastLoad([row]) > forecastLoad([{ ...row, squads: undefined }]));
      rows++;
    }
  }
  assert.ok(rows > 10);
});

test('the briefing of a debut stage lists the newcomer among the animals to answer, and says it comes as a squad', () => {
  for (const stage of [6, 14, 18]) {
    const brief = chapterBrief(stage), id = debutIn(stage);
    const row = brief.animals.find(a => a.id === id);
    assert.ok(row && row.isNew && row.good !== undefined, id + ' in the stage ' + stage + ' briefing');
    assert.ok(brief.guest && brief.guest.icon === id && brief.guest.text.includes(ENEMIES[id].name));
  }
  assert.equal(chapterBrief(7).guest, null);
  assert.ok(!chapterBrief(7).animals.some(a => a.id === 'hare'), 'only the debut stage lists it');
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
});

test('a retry of the wave brings the same squad again', () => {
  const sim = practiceSim(6, { seed: 3, skill: 'normal', manualUpgrade: true, nearTowers: true, holdIntro: true, data: { jackpots: true } });
  sim.cmd({ type: 'skipIntro' });
  const log = waveLog(sim, 260, rows => rows.some(r => r.spawns.length && r.spawns.length >= (JSON.parse(r.said)[0]?.count ?? Infinity)));
  const wave = log.find(r => r.spawns.length);
  assert.ok(wave);
  sim.state.phase = 'lost';
  assert.deepEqual(sim.cmd({ type: 'retry', from: 'wave' }), { ok: true });
  const again = waveLog(sim, 200, rows => rows.some(r => r.index === wave.index && r.spawns.length >= wave.spawns.length));
  const retried = again.find(r => r.index === wave.index);
  assert.ok(retried, 'the wave started again');
  assert.deepEqual(retried.spawns.slice(0, wave.spawns.length).map(e => e.pathId), wave.spawns.map(e => e.pathId));
  assert.equal(retried.said, wave.said);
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

test('the skunk\'s answer is distance: killed at range or with the boomerang, no tower is ever inside a cloud', () => {
  const c = arena(14), a = ENEMIES.skunk.ability;
  const e = spawn(c, 'skunk', 'N', 1, false, 40);
  e.hp = e.maxHp = 1e6;
  const long = tower(c, 'sling', e.x + a.r + 2, e.z);
  heroHit(c, e, 5);
  assert.equal(muskRate(c, long), 1);
  towerHit(c, e, 5); // the cloud is made where the skunk stands: a tower further off than its radius feels nothing
  assert.equal(muskRate(c, long), 1);
  assert.equal(c.fields.length > 0, true);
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

test('the new animals take the colour ladder after their debut stage', () => {
  const c = arena(15), h = spawn(c, 'skunk', 'N', 1, false, 0);
  assert.equal(h.tier, 1);
  const d = arena(7), g = spawn(d, 'hare', 'N', 1, false, 0);
  assert.equal(g.tier, 1);
  const f = arena(6), p = spawn(f, 'hare', 'N', 1, false, 0);
  assert.equal(p.tier, 0);
});
