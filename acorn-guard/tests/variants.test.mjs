// 3.1.6 new species and variants: the 전투개미 (soldier ant), the armoured 갑옷 변종 and the two late colour stages 은빛 and 그림자.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createSim } from '../src/sim/index.js';
import { MAP } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING, waveGrowth } from '../src/data/tuning.js';
import { ENEMIES, TIERS, TIER_TRAIT, LATE_TIERS, PLATED, SQUADS, tierOf, tierName, blurredAt, frostResistOf, tierShields,
  platedShare, squadShare, platedCount, isPlated, storyHealth } from '../src/data/enemies.js';
import { ENEMY_INTRO, ENEMY_COUNTERS } from '../src/data/text.js';
import { DT, MATCHUP, STATUS, WAVE } from '../src/data/constants.js';
import { AUTHORED_STAGES, STORY_STAGES, isLate } from '../src/data/late.js';
import { initWorld } from '../src/sim/world.js';
import { spawn, moveEnemies } from '../src/sim/enemies.js';
import { hit, payload, act, areaHit } from '../src/sim/combat.js';
import { matchup, threatsOf } from '../src/sim/roles.js';
import { refresh } from '../src/sim/perks.js';
import { scheduledGroups, roadHealth, championEligible } from '../src/sim/waves.js';
import { forest, group } from '../src/sim/_fixtures/forest.js';
import { practiceSim } from '../src/game/practice.js';
import { chapterBrief } from '../src/ui/briefing.js';
import { icon } from '../src/ui/icons.js';
import { makeEnemyGeometry, makePlateGeometry } from '../src/art/index.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + ' ≠ ' + b);
const ones = Array(CHAPTERS.length).fill(1);
function arena(chapter = 1) {
  const c = { data: { MAP, WAVES, TUNING: { ...TUNING, chapterHpMul: ones, bossHpMul: ones, coinMul: ones, speedMul: ones } }, foot: MAP.footprint,
    rng: 1, nextId: 1, tick: 0, revision: 0, seen: new Set(), mob: new WeakMap(), coinMem: new WeakMap(), shotMem: new WeakMap(),
    towerMem: new WeakMap(), events: [], deaths: [], killWindow: [], lastMultiKillTick: null, heroCooldown: 0, pickT: 0, streak: 0, autoCarry: 0,
    emit(type, fields) { this.events.push({ type, ...fields }); } };
  c.s = { t: 0, chapter, mode: 'story', difficulty: 'normal', run: { seenElite: false }, money: 0, wave: { latest: 1, hpMul: 1, running: [] },
    fever: { gauge: 0, t: 0 }, crates: [], hero: { x: 0, z: 12, level: 1, xp: 0, ult: 0, casting: 0, throwT: 0 }, perks: { owned: [] }, bosses: [],
    towers: [], projectiles: [], coins: [], enemies: [], openPaths: ['N', 'E', 'W', 'S'], traps: [], logs: [], pools: [],
    stats: { dmgDealt: 0, kills: 0, leaks: 0, combo: 0, bestCombo: 0, stolen: 0, collected: 0, autoCollected: 0, chapterStats: { kills: 0, dmgDealt: 0, collected: 0 } } };
  initWorld(c); refresh(c); c.waveById.set(1, { alive: 0, mod: null });
  return c;
}
const mob = (c, type = 'mouse', d = 0, plated = false) => spawn(c, type, 'N', 1, false, d, 0, 'scheduled', null, 1, plated);
function strike(c, e, dmg, dtype, extra = {}) {
  const hp = e.hp;
  hit(c, e, { ...payload(c, 'hero', 'hero', null, dmg, dtype, true, 'hero'), ...extra }, e.x, e.z);
  return hp - e.hp;
}
function tower(c, type, x, z) {
  const t = { id: c.nextId++, plotId: 'unit', type, level: 1, stars: 0, branch: null, x, z, range: 12, targetMode: 'first', cheered: false,
    fireT: 0, buildT: 0, kills: 0, dmgDealt: 0, stunned: 0, disabled: 0, overdrive: 0, wakeDwell: 0, beams: [] };
  c.s.towers.push(t); c.towerById.set(t.id, t); return t;
}
const walk = (c, seconds) => { for (let i = 0; i < Math.round(seconds / DT); i++) moveEnemies(c); };

test('the late colours follow the black one by stage: 은빛 in 13-16 and 그림자 in 17-20, for every species', () => {
  assert.deepEqual(TIERS.map(t => t.trait), [null, 'enrage', 'frost', 'regen', 'shield', 'silver', 'shadow']);
  assert.deepEqual(TIERS.slice(5).map(t => t.prefix), ['은빛', '그림자']);
  assert.deepEqual([LATE_TIERS.silverFrom, LATE_TIERS.shadowFrom], [13, 17]);
  for (const type of ['mouse', 'weasel', 'ant', 'glider', 'ladybug', 'soldierAnt']) {
    const ladder = Array.from({ length: STORY_STAGES }, (_, i) => tierOf(type, i + 1));
    // Black from the species' own 4th stage on (the soldier ant debuts in stage 8), then silver and shadow by stage.
    assert.deepEqual(ladder.slice(12, 16), [5, 5, 5, 5], type + ' silver in 13-16');
    assert.deepEqual(ladder.slice(16), [6, 6, 6, 6], type + ' shadow in 17-20');
    assert.ok(ladder.slice(0, 12).every(t => t <= 4), type + ' stays at black or below up to stage 12');
    assert.ok(ladder.every((t, i) => !i || t >= ladder[i - 1]), type + ' only climbs');
  }
  assert.deepEqual([tierOf('soldierAnt', 8), tierOf('soldierAnt', 9), tierOf('soldierAnt', 12), tierOf('soldierAnt', 13)], [0, 1, 4, 5]);
  assert.deepEqual([tierOf('boar', 17), tierOf('toad', 17), tierOf('bear', 20)], [0, 0, 0]);
  assert.deepEqual([tierName('mouse', 13), tierName('mouse', 20), tierName('mouse', 12)], ['은빛 들쥐', '그림자 들쥐', '검은 들쥐']);
  // Pace and coin keep rising; the late colours keep black's health (their trait is the difficulty, and the wave data's balance stays).
  assert.ok(TIERS.every((t, i) => !i || (t.speed > TIERS[i - 1].speed && t.coin > TIERS[i - 1].coin && (i < 5 ? t.hp > TIERS[i - 1].hp : t.hp === TIERS[4].hp))));
  // The view recolours by coat: one row per tier above the plain one.
  const coats = readFileSync(new URL('../src/view/enemies.js', import.meta.url), 'utf8').match(/const TIER_COATS = \[([\s\S]*?)\n\];/)[1];
  assert.equal(coats.split('\n').filter(line => /^\s*\[/.test(line)).length, TIERS.length - 1);
});

test('은빛 slows and freezes half as well and keeps the black shield', () => {
  assert.deepEqual([frostResistOf('silver'), frostResistOf('frost'), frostResistOf('shield'), frostResistOf(null)], [TIER_TRAIT.silverResist, TIER_TRAIT.frostResist, 1, 1]);
  assert.ok(tierShields('silver') && tierShields('shield') && !tierShields('frost') && !tierShields('shadow'));
  const c = arena(13), e = mob(c, 'mouse');
  assert.equal(e.tier, 5);
  e.hp = e.maxHp = 1000;
  assert.equal(e.shield, true);
  const free = (() => { const from = e.d; walk(c, 1); return e.d - from; })();
  c.mob.get(e).slows.push({ amount: 0.5, t: 5 });
  const from = e.d; walk(c, 1);
  near((e.d - from) / free, 1 - 0.5 * TIER_TRAIT.silverResist, 0.02);
  // A stun lasts half as long: first the shield takes one hit.
  assert.equal(strike(c, e, 50, 'phys'), 0);
  assert.equal(e.shield, false);
  strike(c, e, 1, 'phys', { stun: 2 });
  near(e.stunned, 2 * TIER_TRAIT.silverResist, 0.02);
});

test('그림자 blurs for 0.6 s every 3 s, a fifth of a crowd at a time, and cannot be aimed at while blurred', () => {
  assert.equal(TIER_TRAIT.shadowEvery / TIER_TRAIT.shadowBlur, TIER_TRAIT.shadowPhases);
  const c = arena(17), bodies = Array.from({ length: 5 }, () => mob(c, 'mouse'));
  assert.ok(bodies.every(e => e.tier === 6 && e.blur === false));
  const lone = mob(arena(16), 'mouse');
  assert.equal(Object.hasOwn(lone, 'blur'), false, 'only a shadow body carries the flag');
  let blurTicks = 0, ticks = Math.round(3 / DT);
  for (let i = 0; i < ticks; i++) {
    moveEnemies(c);
    const blurred = bodies.filter(e => e.blur).length;
    assert.equal(blurred, 1, 'exactly one of five consecutive bodies is blurred at a time (tick ' + i + ')');
    if (bodies[0].blur) blurTicks++;
  }
  near(blurTicks * DT, TIER_TRAIT.shadowBlur, 0.05);
  assert.equal(blurredAt(0, 0), true);
  assert.equal(blurredAt(0, TIER_TRAIT.shadowBlur + 0.01), false);
  assert.equal(blurredAt(1, 0), false);
  // Aiming skips a blurred body (like a buried mole) but a shell's splash and a hit in the open still land in full.
  const fight = arena(17), body = mob(fight, 'mouse');
  body.hp = body.maxHp = 1000; body.armor = 0;
  const sling = tower(fight, 'sling', body.x + 2, body.z);
  body.blur = false; act(fight);
  assert.equal(sling.targetId, body.id);
  body.blur = true; sling.fireT = 0; fight.towerMem.get(sling).cooldown = 0; act(fight);
  assert.equal(sling.targetId, null, 'a blurred shadow is not a target');
  const before = body.hp, p = { ...payload(fight, 'hero', 'hero', null, 20, 'blast', false), splash: 2 };
  body.shield = false;
  areaHit(fight, body.x, body.z, p, 'chestnut');
  assert.ok(before - body.hp >= p.dmg * 0.5, 'splash reaches a blurred shadow at full strength: ' + (before - body.hp));
  assert.equal(STATUS.hiddenAreaDamage < 1, true);
  assert.equal(before - body.hp > p.dmg * STATUS.hiddenAreaDamage, true, 'and without the half-damage cover of a buried animal');
});

test('the 전투개미: armoured, about 6.5 ants of health and not fodder-capped, weak to venom and strong against pine cones and traps', () => {
  const a = ENEMIES.soldierAnt;
  assert.deepEqual([a.armor, a.traits, a.boss ?? false], [3, ['armored'], false]);
  near(a.hp / ENEMIES.ant.hp, 6.4, 0.1);
  assert.ok(a.speed < ENEMIES.ant.speed && a.size > ENEMIES.ant.size && a.bite >= 1);
  assert.deepEqual(threatsOf('soldierAnt'), ['armored']);
  assert.equal(matchup('soldierAnt', 'phys'), MATCHUP.armored.phys);
  assert.equal(matchup('soldierAnt', 'poison'), MATCHUP.armored.poison);
  assert.ok(matchup('soldierAnt', 'spring') < 1 && matchup('soldierAnt', 'blast') === 1 && matchup('soldierAnt', 'elec') === 1);
  assert.ok(matchup('soldierAnt', 'poison') > 1);
  // Not capped like the fodder: the same wave scale gives it far more than an ant.
  const scale = waveGrowth ** 50, soldier = storyHealth('soldierAnt', 9, 1, scale, false), ant = storyHealth('ant', 9, 1, scale, false);
  assert.ok(soldier > 20 * ant, soldier + ' vs ' + ant);
  near(storyHealth('soldierAnt', 9, 1, 3, false), 58 * 3 * TIERS[1].hp, 1e-6);
  // The registration list: words, counters, icon, chapter, model.
  assert.ok(ENEMY_INTRO.soldierAnt.startsWith('전투개미') && ENEMY_INTRO.plated.startsWith('갑옷'));
  assert.deepEqual(ENEMY_COUNTERS.soldierAnt, ['hive', 'cannon', 'shroom']);
  assert.notEqual(icon('soldierAnt'), icon('acorn'));
  assert.notEqual(icon('plated'), icon('acorn'));
  assert.deepEqual(CHAPTERS[7].newEnemies, ['soldierAnt']);
  const shape = makeEnemyGeometry('soldierAnt');
  assert.ok(shape.geometry.attributes.position.count > 0 && shape.height > makeEnemyGeometry('ant').height && shape.size > makeEnemyGeometry('ant').size);
  assert.ok(makePlateGeometry().attributes.position.count > 0);
  const view = readFileSync(new URL('../src/view/enemies.js', import.meta.url), 'utf8');
  for (const species of PLATED.species) assert.ok(new RegExp('\\b' + species + ': \\{ y:').test(view), species + ' has a plate fit in the view');
});

test('stage 8 brings two authored soldier squads; stages 9-20 turn a rising share of their ants into squads of 5-6', () => {
  const soldiers = stage => WAVES[stage - 1].map(w => w.groups.filter(g => g.enemy === SQUADS.species));
  // Nothing before stage 8 (stages 1-7 carry no hero XP for them: they are not there at all).
  for (let stage = 1; stage < AUTHORED_STAGES; stage++) assert.ok(soldiers(stage).every(list => !list.length), 'stage ' + stage);
  const debut = soldiers(AUTHORED_STAGES);
  assert.deepEqual(debut.map(list => list.length), [0, 1, 0, 1, 0, 0]);
  assert.deepEqual(debut.flat().map(g => g.count), [5, 6]);
  const antsPerSoldier = ENEMIES.soldierAnt.hp / ENEMIES.ant.hp;
  const nominal = (stage, local) => WAVES[stage - 1][local].groups.reduce((n, g) => n + g.count * (g.enemy === 'soldierAnt' ? antsPerSoldier : g.enemy === 'ant' ? 1 : 0), 0);
  // Every converted body is a whole squad of 5 or 6 (a file is never split), and the nominal ant count of the wave holds near stage 9's.
  const share = [];
  for (let stage = AUTHORED_STAGES + 1; stage <= STORY_STAGES; stage++) {
    let ants = 0, converted = 0;
    WAVES[stage - 1].forEach((w, j) => {
      for (const g of w.groups) if (g.enemy === 'soldierAnt') assert.ok(g.count >= 1 && g.count <= SQUADS.size[1], 'squad of ' + g.count);
      const sq = w.groups.filter(g => g.enemy === 'soldierAnt'), sum = sq.reduce((n, g) => n + g.count, 0);
      ants += nominal(stage, j); converted += sum * antsPerSoldier;
    });
    share.push(converted / ants);
  }
  // Squads are whole files, so a stage can sit a few points under its neighbour; the rise shows within each wave set and overall.
  for (const first of [9, 10, 11]) {
    const row = [first, first + 3, first + 6, first + 9].filter(stage => stage < STORY_STAGES).map(stage => share[stage - 9]);
    assert.ok(row.every((v, i) => !i || v >= row[i - 1] - 0.05), 'the share rises through set ' + first + ': ' + row.map(v => v.toFixed(2)));
  }
  const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
  assert.ok(mean(share.slice(-3)) > mean(share.slice(0, 3)) + 0.12, 'late stages convert more: ' + share.map(v => v.toFixed(2)));
  assert.ok(share[0] > 0.2 && share[0] < 0.42, 'stage 9 about 30%: ' + share[0]);
  assert.ok(share.at(-1) > 0.45 && share.at(-1) < 0.75, 'stage 20 about 60%: ' + share.at(-1));
  assert.deepEqual([squadShare(8), squadShare(9), squadShare(20)], [0, SQUADS.shareFrom, SQUADS.shareTo]);
  // The stage-9 finale (an ant-light wave) keeps its twelve ants.
  assert.ok(WAVES[8][5].groups.every(g => g.enemy !== 'soldierAnt'));
});

test('갑옷 변종: from stage 9 a deterministic share of mice, weasels, raccoons and hedgehogs wears armour (+3, health x1.25)', () => {
  assert.deepEqual([...PLATED.species], ['mouse', 'weasel', 'raccoon', 'hedgehog']);
  assert.deepEqual([PLATED.from, PLATED.armor, PLATED.hp, PLATED.prefix], [9, 3, 1.25, '갑옷']);
  assert.deepEqual([platedShare(8), platedShare(9), platedShare(20)], [0, 0.15, 0.4]);
  const share = stage => {
    let plated = 0, bodies = 0;
    for (const w of WAVES[stage - 1]) for (const g of w.groups)
      if (PLATED.species.includes(g.enemy) && !g.elite) { bodies += g.count; plated += g.plated ?? 0; }
    return bodies ? plated / bodies : 0;
  };
  for (let stage = 1; stage <= AUTHORED_STAGES; stage++) assert.equal(share(stage), 0, 'no armour before stage 9 (hero XP and the old snapshots)');
  for (let stage = 9; stage <= 20; stage++) {
    const want = platedShare(stage), got = share(stage);
    assert.ok(Math.abs(got - want) < 0.07, 'stage ' + stage + ': ' + got.toFixed(3) + ' vs ' + want.toFixed(3));
    for (const w of WAVES[stage - 1]) for (const g of w.groups) if (g.plated !== undefined) {
      assert.ok(PLATED.species.includes(g.enemy) && !g.elite && !g.pack && g.plated >= 1 && g.plated <= g.count, 'a plated group is a plain file of one of the four');
    }
  }
  assert.ok(share(20) > share(9) * 1.8, 'the share rises: ' + share(9) + ' → ' + share(20));
  assert.equal(tierName('mouse', 12, true), '갑옷 검은 들쥐');
  assert.equal(tierName('mouse', 2, false), '붉은 들쥐');
  // Bodies are spread through a file (Bresenham), never all at its tail, and counts scale with a count modifier.
  const pattern = Array.from({ length: 10 }, (_, j) => isPlated(j, 10, 4));
  assert.equal(pattern.filter(Boolean).length, 4);
  assert.ok(!pattern.slice(-1)[0] || pattern.slice(0, 5).some(Boolean));
  assert.equal(platedCount({ plated: 2, count: 8 }, 12), 3);
  assert.equal(platedCount({ count: 8 }, 12), 0);
  assert.equal(Array.from({ length: 7 }, (_, j) => isPlated(j, 7, 0)).some(Boolean), false);
});

test('a plated body: +3 armour, health x1.25, a `plated` flag only where it is worn, and the same slots on every replay', () => {
  const c = arena(10), plain = mob(c, 'mouse'), armoured = mob(c, 'mouse', 0, true);
  assert.equal(Object.hasOwn(plain, 'plated'), false);
  assert.equal(armoured.plated, true);
  near(armoured.armor, plain.armor + PLATED.armor);
  near(armoured.maxHp, plain.maxHp * PLATED.hp, 1e-6);
  assert.equal(c.events.filter(e => e.type === 'newPlated').length, 1, 'the first armoured body is announced once');
  assert.ok(c.events.some(e => e.type === 'spawn' && e.plated === true) && c.events.some(e => e.type === 'spawn' && e.plated === undefined));
  // Armour counts: the same hit does less to the plated one.
  plain.shield = armoured.shield = false; plain.hp = plain.maxHp = armoured.hp = armoured.maxHp = 1000;
  const lost = [plain, armoured].map(e => strike(c, e, 20, 'phys'));
  assert.ok(lost[1] < lost[0], lost.join(' vs '));
  // The schedule: a count modifier scales the share; a crowned champion's slot is never plated; the plan is a pure function of the data.
  const wave = { groups: [{ enemy: 'mouse', count: 10, interval: 0.2, path: 'N', delay: 0, elite: false, plated: 4 }] };
  const slots = (mod, plan = []) => scheduledGroups({ ...c, s: { ...c.s, chapter: 10 } }, wave.groups, 0, mod, null, plan).schedule;
  assert.equal(slots(null).filter(x => x.plated).length, 4);
  assert.equal(slots('swarm').length, 15);
  assert.equal(slots('swarm').filter(x => x.plated).length, 6);
  assert.deepEqual(slots(null).map(x => x.plated), slots(null).map(x => x.plated));
  const first = slots(null).findIndex(x => x.plated);
  const crowned = slots(null, [[0, first]]);
  assert.equal(crowned[first].elite, true);
  assert.equal(crowned[first].plated, false);
  assert.equal(crowned.filter(x => x.plated).length, 3);
  // Its health counts in the wave's budget (roadHealth) and the forecast of a card.
  const ctx = { ...c, s: { ...c.s, chapter: 10 } };
  const plainWave = [{ ...wave.groups[0], plated: 0 }];
  assert.ok(roadHealth(ctx, 1, wave.groups).N > roadHealth(ctx, 1, plainWave).N);
  near(roadHealth(ctx, 1, wave.groups).N / roadHealth(ctx, 1, plainWave).N, (10 + 4 * (PLATED.hp - 1)) / 10, 1e-9);
});

test('a plated file in a live wave: the wave start says how many, the forecast row counts them, and no random number is drawn', () => {
  const data = structuredClone(forest);
  data.WAVES = [[{ groups: [{ ...group('mouse', 10, 0.2), plated: 4 }, group('ant', 6, 0.2, 1)] }, { groups: [{ ...group('weasel', 6, 0.9), plated: 3 }] }]];
  data.TUNING.xpBase = 1e9;
  // The same wave with no plated body, run for the same time, draws exactly as many random numbers.
  const plainData = structuredClone(data);
  for (const wave of plainData.WAVES[0]) for (const g of wave.groups) delete g.plated;
  let ctx, plainCtx;
  // (A practice sim hands over its context, which is where the random state lives.)
  const sim = createSim({ seed: 11, data, practice: true }, c => { ctx = c; }), s = sim.state;
  const twin = createSim({ seed: 11, data: plainData, practice: true }, c => { plainCtx = c; });
  assert.deepEqual(sim.cmd({ type: 'skipIntro' }), { ok: true });
  assert.deepEqual(twin.cmd({ type: 'skipIntro' }), { ok: true });
  for (let i = 0; i < 20 / DT; i++) twin.step(DT);
  // The first wave has already started at stage 1; read its preview row of the NEXT wave and the start of this one from the events.
  const events = [];
  for (let i = 0; i < 20 / DT; i++) { sim.step(DT); events.push(...sim.drainEvents()); }
  const start = events.find(e => e.type === 'waveStart' && e.globalIndex === 1);
  assert.equal(start?.plated, 4);
  const spawned = events.filter(e => e.type === 'spawn' && e.enemy === 'mouse');
  assert.equal(spawned.length >= 10, true);
  assert.equal(spawned.filter(e => e.plated).length, 4);
  const live = s.enemies.filter(e => e.type === 'mouse');
  assert.ok(live.every(e => e.plated === undefined || e.plated === true));
  assert.equal(events.filter(e => e.type === 'newPlated').length, 1);
  assert.equal(ctx.rng, plainCtx.rng, 'a plated body costs no random number');
  // The first armoured body is told once per run: the flag is saved with the run (only once set), so a reload does not tell it again.
  assert.ok(!Object.hasOwn(twin.save().run, 'platedSeen') && s.run.platedSeen === true);
  const saved = JSON.parse(JSON.stringify(sim.save()));
  assert.equal(saved.run.platedSeen, true);
  const reloaded = createSim({ save: saved, data });
  assert.equal(reloaded.state.run.platedSeen, true);
  const later = [];
  assert.deepEqual(reloaded.cmd({ type: 'callWave' }), { ok: true });
  for (let i = 0; i < 20 / DT; i++) { reloaded.step(DT); later.push(...reloaded.drainEvents()); }
  assert.ok(later.some(e => e.type === 'spawn' && e.plated), 'the reloaded wave still brings armoured bodies');
  assert.ok(!later.some(e => e.type === 'newPlated'));
  assert.throws(() => createSim({ save: { ...saved, run: { ...saved.run, platedSeen: false } }, data }), /badSave/);
  // The preview of an upcoming plated wave names the count per species.
  const second = structuredClone(forest);
  second.WAVES = [[{ groups: [group('mouse', 3, 0.3)] }, { groups: [{ ...group('mouse', 10, 0.2), plated: 4 }, { ...group('weasel', 5, 0.8), plated: 2 }] }]];
  second.TUNING.xpBase = 1e9;
  const other = createSim({ seed: 11, data: second });
  other.cmd({ type: 'skipIntro' });
  const row = other.state.wave.preview.find(r => r.pathId === 'N');
  assert.deepEqual(row.plated, { mouse: 4, weasel: 2 });
  assert.deepEqual(row.enemies, ['mouse', 'weasel']);
  // Nothing is planted where it is not worn: a plain row has no `plated` key.
  const plain = createSim({ seed: 11, data: structuredClone(forest) });
  plain.cmd({ type: 'skipIntro' });
  assert.ok(plain.state.wave.preview.every(r => !Object.hasOwn(r, 'plated')));
});

test('the stage briefing tells the armour share and the late colours; the wave data has no soldier ant or armour before stage 8', () => {
  assert.ok(!chapterBrief(8).tiers.some(t => t.prefix === '갑옷'));
  const nine = chapterBrief(9).tiers.find(t => t.prefix === '갑옷');
  assert.ok(nine && nine.names.includes('들쥐') && /15%/.test(nine.note), JSON.stringify(nine));
  assert.ok(chapterBrief(20).tiers.some(t => t.prefix === '그림자'));
  assert.ok(chapterBrief(13).tiers.some(t => t.prefix === '은빛' && t.note.includes('반만')));
  assert.ok(chapterBrief(8).animals.find(a => a.id === 'soldierAnt')?.isNew);
  assert.equal(chapterBrief(9).animals.find(a => a.id === 'soldierAnt')?.isNew ?? false, false);
  for (let stage = 1; stage < AUTHORED_STAGES; stage++) for (const w of WAVES[stage - 1]) for (const g of w.groups) {
    assert.ok(g.enemy !== 'soldierAnt' && !g.plated, 'stage ' + stage);
  }
  assert.ok(isLate(9) && WAVE.fieldLimit >= 300);
});

// A saved crown plan names groups by index and slot ([group, slot] of the next wave), so the wave data may only ever grow at its end. These are the
// group count and a digest of the released 3.1.5 layout of every wave (with 3.1.4's burrow guards, before the variants): for each group its index, animal (a boss: 'boss'), road and
// crowned flag, and for a group a crown can name (championEligible) also its count, delay and interval.
const LAYOUT_3_1_5 = {
  1: [[11, '12ffa7e5f6'], [11, 'b578bee876'], [20, 'f08bb14f6f'], [23, '77a84676e7'], [21, '8731f4a1c6'], [25, '2fa540119f']],
  2: [[22, 'c54e4a6c83'], [22, 'd7bd958b01'], [25, '64b0ba5c28'], [24, 'f5b896d913'], [28, '15b5c4372f'], [27, '51786c1064']],
  3: [[26, 'f953362f2c'], [30, '82847c5ba5'], [29, 'd60bb1b7fa'], [32, '5fb9a33a34'], [30, 'd032b05017'], [29, '2419576fdf']],
  4: [[28, '825c3c1802'], [29, '44f76ef9b9'], [29, '60b659a6f8'], [30, '457d0bda58'], [31, '2466fb2180'], [35, 'beedf3d5cc']],
  5: [[33, 'f0ec260233'], [34, '67b150399c'], [37, '2d64b7aa36'], [39, '97ac2bca44'], [38, 'f188163deb'], [48, 'cf01dc4c8f']],
  6: [[39, 'd3de9b63ea'], [41, '8cb1fec559'], [40, 'c8261df97a'], [41, '5f48c74256'], [45, '0489de66f0'], [47, '2aa81c4745']],
  7: [[44, '2fea81e342'], [42, '229ca89e4a'], [46, '8b506c6092'], [48, '13ca0dab2f'], [48, '7785426f16'], [62, '9e8d3990c0']],
  8: [[42, '15da860b49'], [45, '5a10277047'], [56, '16d57b205a'], [48, '40d81818a2'], [50, '2a02886843'], [53, '38a21b1f42']],
  9: [[43, 'e5cd2e22c7'], [41, '2c4dfacc66'], [41, '87eebcc1e9'], [45, 'e8acf067d8'], [45, '75040dfe92'], [56, '785ec7c958']],
  10: [[45, '10d6832c0f'], [46, '1a24b48bcc'], [47, '3fc72346cd'], [46, '2ba57af07b'], [48, 'b8c639be0c'], [55, '08c33b27a6']],
  11: [[46, '207752f7b6'], [47, '70fb8454ca'], [50, 'df53e61f42'], [51, '45a049dfd7'], [50, '4d7cf7d534'], [75, '7e90269296']],
  12: [[44, 'dc9f156842'], [43, 'dbce1dfa0f'], [43, 'b579fa507c'], [47, '20f03aca42'], [47, '849fd9fcb3'], [55, '02add6fefe']],
  13: [[46, 'ff4c0fde81'], [48, '6f21b60048'], [48, '2f658848e3'], [47, '200adf2dfe'], [50, 'f4a8589dfd'], [56, '8cef128d1c']],
  14: [[45, 'ad6087aa64'], [46, '243a8e085e'], [50, 'f416925818'], [52, '67c536b656'], [50, 'a01234e685'], [76, '6de099f736']],
  15: [[44, 'f8b34b89a1'], [45, '2660c8e227'], [42, '2a74b056e2'], [47, '957e729849'], [47, '7e610a7b13'], [58, '67cd588941']],
  16: [[46, '3d809251e8'], [48, '5bf9245498'], [49, 'c04094b77e'], [48, '23a44fe1bb'], [53, '3bd9f4940e'], [56, 'e750433bbc']],
  17: [[48, '2bf8f480c9'], [53, 'd0df9d900e'], [57, 'c57e64d592'], [57, 'f9168a8e28'], [54, '502562e41e'], [77, '0615cf1736']],
  18: [[43, '4362af40f2'], [48, '3ec72da9c9'], [50, 'dce5bbe724'], [52, '0256f6352a'], [51, 'ff54f7b77d'], [57, '6a57e4c107']],
  19: [[48, '788cdfedb1'], [54, '43115cab2f'], [54, '2d3b65742c'], [53, '01c3bcc831'], [56, '8aa24232a1'], [58, '42a23140fb']],
  20: [[47, '9b20dc9f22'], [53, '3f30434f0f'], [63, '527fd519ae'], [54, 'ebd6f6307c'], [57, 'c28ecea06c'], [59, 'af09c27f0c']],
};
// A boss group is named 'boss' here: 3.1.7 changed the finale leaders of stages 9-19 (a boss is no crown's target, and the groups after them did not move).
const layoutDigest = (groups, length) => createHash('sha1').update(groups.slice(0, length).map((g, i) =>
  i + ':' + (ENEMIES[g.enemy].boss ? 'boss' : g.enemy) + ':' + g.path + ':' + (g.elite ? 1 : 0) + (championEligible(g) ? ':' + g.count + ':' + g.delay + ':' + g.interval : '')).join('|')).digest('hex').slice(0, 10);

test('the variants leave the 3.1.5 wave layout alone: every group a saved crown plan can name keeps its index, animal, road and count (older saves load)', () => {
  let squads = 0;
  WAVES.forEach((stage, s) => stage.forEach((wave, j) => {
    const [length, digest] = LAYOUT_3_1_5[s + 1][j], name = 'stage ' + (s + 1) + ' wave ' + (j + 1);
    assert.ok(wave.groups.length >= length, name + ' lost a group');
    assert.equal(layoutDigest(wave.groups, length), digest, name + ' changed a group a saved plan may name');
    // Whatever the variants add comes after the old groups: new squads and the second balance pass's moves.
    squads += wave.groups.slice(length).filter(g => g.enemy === SQUADS.species).length;
  }));
  assert.ok(squads > 0, 'the squads join after the old layout');
});

test('late checkpoints keep loading: a stage 12 and a stage 17 board save, reload and show the same armoured forecast', () => {
  for (const stage of [9, 12, 17]) {
    const sim = practiceSim(stage, { seed: 5 });
    if (sim.state.phase === 'chapterIntro') assert.deepEqual(sim.cmd({ type: 'skipIntro' }), { ok: true });
    const preview = sim.state.wave.preview.map(row => JSON.stringify([row.pathId, row.enemies, row.plated ?? null]));
    const save = JSON.parse(JSON.stringify(sim.save()));
    const again = createSim({ save });
    assert.equal(again.state.chapter, stage);
    assert.deepEqual(again.state.wave.preview.map(row => JSON.stringify([row.pathId, row.enemies, row.plated ?? null])), preview);
    // Armoured bodies come from the first wave that has some: run the reloaded sim into it.
    for (let i = 0; i < 90 / DT; i++) again.step(DT);
    assert.ok(again.state.enemies.length > 0 || again.state.wave.latest > 0);
  }
});
