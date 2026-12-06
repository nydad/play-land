// 3.2.0 arc: a late stage in four beats (the opening omen, a breather, a twist at wave 4, the twist's rules), the four role-tilting rules,
// the countdown rule of the checkpoint validator, and the world that shows it (docs/GAME.md "a late stage in four beats").
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSim } from '../src/sim/index.js';
import { MAP } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { ENEMIES, PLATED, flies } from '../src/data/enemies.js';
import { TOWER_ORDER } from '../src/data/towers.js';
import { forest } from '../src/sim/_fixtures/forest.js';
import { OMENS, OMEN_FX, STAGE_OMEN, STAGE_TWIST, SWARM_KIN, TILT, TWIST, TWIST_NEXT, TWIST_NONE, TWIST_ON, joinedFx, twistOfStage, twistPhase, twistWords } from '../src/data/omens.js';
import { AUTHORED_STAGES, STORY_STAGES, setOf } from '../src/data/late.js';
import { COIN, DT, WAVE } from '../src/data/constants.js';
import { initWorld } from '../src/sim/world.js';
import { spawn, moveEnemies, enemyHp } from '../src/sim/enemies.js';
import { hit, payload } from '../src/sim/combat.js';
import { baseBounty, leaks } from '../src/sim/economy.js';
import { omenFx, countdownBefore, breatherBefore } from '../src/sim/omen.js';
import { firstGlobal, earlyBonus } from '../src/sim/waves.js';
import { refresh } from '../src/sim/perks.js';
import { practiceSim } from '../src/game/practice.js';
import { chapterBrief, twistLine } from '../src/ui/briefing.js';
import { icon } from '../src/ui/icons.js';
import * as THREE from 'three';
import { checkWinter } from '../tools/validate-data.mjs';
import { GRADE, LOOKS, SNOW, snowDepth } from '../src/data/winter.js';
import { Mood } from '../src/view/mood.js';
import { emitSnow } from '../src/view/weather.js';

const ones = Array(CHAPTERS.length).fill(1);
// The surprise tests' one-road arena on the production map and chapter table; the tuning is flat (no pace change) so a measured ratio is the rule's own.
function arena(chapter, { seed = 7, chapters = CHAPTERS } = {}) {
  const c = { data: { MAP, WAVES, CHAPTERS: chapters, TUNING: { ...TUNING, chapterHpMul: ones, bossHpMul: ones, coinMul: ones, speedMul: ones } }, foot: MAP.footprint,
    rng: 1, nextId: 1, tick: 0, revision: 0, seen: new Set(), mob: new WeakMap(), coinMem: new WeakMap(), shotMem: new WeakMap(),
    towerMem: new WeakMap(), events: [], deaths: [], killWindow: [], lastMultiKillTick: null, heroCooldown: 0, pickT: 0, streak: 0, autoCarry: 0, coinCarry: Object.create(null),
    rain: null, comboT: 0, schedules: new WeakMap(),
    emit(type, fields) { this.events.push({ type, ...fields }); } };
  c.s = { t: 0, chapter, mode: 'story', difficulty: 'normal', run: { seenElite: false, seed }, money: 0, wave: { latest: 1, latestIndex: -1, hpMul: 1, running: [] },
    fever: { gauge: 0, t: 0 }, crates: [], hero: { x: 0, z: 12, level: 1, xp: 0, ult: 0, casting: 0, throwT: 0, honeyCd: 0, rallyCd: 0, logCd: 0 }, perks: { owned: [] }, bosses: [],
    barn: { x: 0, z: 0, hp: 100, maxHp: 100, hitT: null },
    towers: [], projectiles: [], coins: [], enemies: [], openPaths: ['N', 'E', 'W', 'S'], traps: [], logs: [], pools: [],
    stats: { dmgDealt: 0, kills: 0, leaks: 0, combo: 0, bestCombo: 0, stolen: 0, collected: 0, autoCollected: 0, chapterStats: { kills: 0, leaks: 0, dmgDealt: 0, collected: 0 } } };
  initWorld(c); refresh(c);
  c.phase = () => {};
  return c;
}
const plain = stage => CHAPTERS.map(ch => ch.id === stage ? { ...ch, omen: undefined } : ch);
// The global index of wave `n` (1-based) of the stage the arena plays, registered as a wave the animals may belong to.
const waveOf = (c, n) => { const index = firstGlobal(c) + n - 1; c.waveById.set(index, { alive: 0, mod: null }); return index; };
const mob = (c, type, n, extra = {}) => spawn(c, type, 'N', waveOf(c, n), false, 0, 0, 'scheduled', null, 1, !!extra.plated, extra.armor ?? 0, 1, false, null, false);
const hpAt = (stage, type, n, chapters = CHAPTERS) => { const c = arena(stage, { chapters }); return enemyHp(c, type, 'N', waveOf(c, n), false, null); };
const walk = (c, seconds) => { for (let i = 0; i < Math.round(seconds / DT); i++) { moveEnemies(c); c.s.t += DT; c.tick++; } };

// ---- the table ----

test('every late stage has a twist that tilts it against its opening: not its own omen, neighbours and a wave set differ, all ten rules are used', () => {
  assert.equal(TWIST.wave, 4);
  for (let stage = 1; stage <= STORY_STAGES; stage++) {
    const twist = CHAPTERS[stage - 1].twist;
    if (stage <= AUTHORED_STAGES) { assert.equal(twist, undefined, 'stage ' + stage + ' has none'); continue; }
    assert.equal(twist, STAGE_TWIST[stage]);
    assert.ok(OMENS[twist] && OMEN_FX[twist], 'stage ' + stage + ' twist ' + twist + ' exists');
    assert.notEqual(twist, STAGE_OMEN[stage], 'stage ' + stage + ' twists into its own omen');
    assert.notEqual(twist, 'lastwinter', 'the last winter belongs to stage 20 alone');
    if (stage < STORY_STAGES) assert.notEqual(twist, STAGE_TWIST[stage + 1], 'stages ' + stage + ' and ' + (stage + 1) + ' differ');
    assert.equal(twistOfStage(stage).name, OMENS[twist].name);
  }
  assert.equal(twistOfStage(AUTHORED_STAGES), null);
  assert.equal(STAGE_OMEN[STORY_STAGES], 'lastwinter');
  const bySet = new Map();
  for (let stage = AUTHORED_STAGES + 1; stage <= STORY_STAGES; stage++) {
    const key = setOf(stage), seen = bySet.get(key) ?? new Set();
    assert.ok(!seen.has(STAGE_TWIST[stage]), 'stage ' + stage + ' repeats a twist of its wave set ' + key);
    seen.add(STAGE_TWIST[stage]); bySet.set(key, seen);
  }
  // The icy road stays out of the silver stages (13-16), as an opening and as a twist.
  for (let stage = 13; stage <= 16; stage++) assert.notEqual(STAGE_TWIST[stage], 'iceroad');
  // Every omen that can be a twist is a twist somewhere: the existing six and the four new rules.
  assert.deepEqual([...new Set(Object.values(STAGE_TWIST))].sort(), Object.keys(OMENS).filter(id => id !== 'lastwinter').sort());
  for (const id of ['skyfog', 'ironsnow', 'swarmnight', 'meltroad']) assert.ok(OMENS[id].name && OMENS[id].line && icon(OMENS[id].icon) !== icon('acorn'), id + ' has its words and icon');
});

test('the words of the new rules and of the announcement', () => {
  assert.equal(OMENS.skyfog.name + ': ' + OMENS.skyfog.line, '하늘 안개: 날짐승 체력 +40%');
  assert.equal(OMENS.ironsnow.name + ': ' + OMENS.ironsnow.line, '철갑 눈: 갑옷 동물 갑옷 +4 · 약한 공격은 더 막혀요');
  assert.equal(OMENS.swarmnight.name + ': ' + OMENS.swarmnight.line, '떼 지은 밤: 작은 무리 체력 +35% · 범위 공격으로');
  assert.equal(OMENS.meltroad.name + ': ' + OMENS.meltroad.line, '녹는 길: 가만두면 체력이 차요 · 쉬지 말고 때려요');
  assert.equal(twistWords(twistOfStage(16)), '눈보라가 거세져요 · 하늘 안개: 날짐승 체력 +40%');
  for (const id of ['skyfog', 'ironsnow', 'swarmnight', 'meltroad']) assert.ok(OMENS[id].line.length <= 30, id + ' is one short line a chip');
});

// ---- the twist is a pure function of the stage and the wave ----

test('waves 1-3 play the opening omen, waves 4-6 the opening plus the twist; an animal keeps the rule of its own wave', () => {
  const c = arena(16); // 서릿발, then 하늘 안개
  for (let n = 1; n <= 3; n++) assert.equal(omenFx(c, firstGlobal(c) + n - 1).id, 'hoarfrost', 'wave ' + n);
  for (let n = 4; n <= 6; n++) {
    const fx = omenFx(c, firstGlobal(c) + n - 1);
    assert.equal(fx.id, 'hoarfrost+skyfog', 'wave ' + n);
    assert.deepEqual(fx.armor, { mouse: 3, ant: 3 }, 'the opening rule goes on');
    assert.equal(fx.hpBy.fly, TILT.skyHp);
  }
  // Without a wave, the answer is for the wave being played now: the twist rules once wave 4 has started.
  c.s.wave.latestIndex = 2; assert.equal(omenFx(c).id, 'hoarfrost');
  c.s.wave.latestIndex = 3; assert.equal(omenFx(c).id, 'hoarfrost+skyfog');
  // The same stage with no twist stays the opening omen at every wave; stages 1-8 and endless read nothing.
  const noTwist = arena(16, { chapters: CHAPTERS.map(ch => ch.id === 16 ? { ...ch, twist: undefined } : ch) });
  for (let n = 1; n <= 6; n++) assert.equal(omenFx(noTwist, firstGlobal(noTwist) + n - 1).id, 'hoarfrost');
  for (const stage of [1, 5, 8]) assert.equal(omenFx(arena(stage), firstGlobal(arena(stage)) + 3), null);
  const endless = arena(16); endless.s.mode = 'endless';
  assert.equal(omenFx(endless, 99), null);
  // A wave-3 animal still on the road when wave 4 starts has the opening's rules (it is wave 3's), a wave-4 animal the twist's.
  const old = mob(c, 'crow', 3), young = mob(c, 'crow', 4);
  assert.ok(young.maxHp > old.maxHp * TILT.skyHp * 0.99 - 1e-9 || young.maxHp > old.maxHp, 'the later wave is the tougher');
  assert.ok(Math.abs(hpAt(16, 'crow', 4) / hpAt(16, 'crow', 4, plain(16)) - TILT.skyHp) < 1e-9);
  assert.equal(hpAt(16, 'crow', 3) / hpAt(16, 'crow', 3, plain(16)), 1);
});

test('the joined rows multiply or add the two rules and are made once', () => {
  const fx = joinedFx('harvest', 'swarmnight');
  assert.equal(fx.hp, OMEN_FX.harvest.hp);
  assert.equal(fx.coin, OMEN_FX.harvest.coin);
  assert.deepEqual(fx.hpBy, { swarm: TILT.swarmHp, big: TILT.bigHp });
  assert.equal(joinedFx('harvest', 'swarmnight'), fx, 'one frozen row per pair');
  assert.ok(Object.isFrozen(fx) && Object.isFrozen(fx.hpBy));
  const last = joinedFx('lastwinter', 'swarmnight');
  assert.equal(last.speed, OMEN_FX.lastwinter.speed);
  assert.equal(last.bite, OMEN_FX.lastwinter.bite);
  assert.equal(joinedFx('gale', null), OMEN_FX.gale);
  // A twist that is the opening's own rule again (not authored, but a hand-made table) adds nothing it should not.
  assert.equal(joinedFx('night', 'night').range, 0.9 * 0.9);
});

// ---- the four new rules, each on the right animals only ----

test('하늘 안개: every flier has 40% more health from wave 4, the ground animals and the leaders do not', () => {
  const stage = 16;
  const ratio = (type, n = 4) => hpAt(stage, type, n) / hpAt(stage, type, n, plain(stage));
  for (const type of Object.keys(ENEMIES).filter(id => !ENEMIES[id].boss && flies(id))) assert.ok(Math.abs(ratio(type) - TILT.skyHp) < 1e-9, type + ' ' + ratio(type));
  assert.ok(['crow', 'butterfly', 'glider'].every(flies), 'the sky rule names the species that fly');
  for (const type of ['mouse', 'weasel', 'snail', 'beetle', 'mole', 'hedgehog', 'soldierAnt']) assert.equal(ratio(type), 1, type + ' is as it was');
  for (const boss of ['crowking', 'owl', 'boar']) assert.equal(hpAt(stage, boss, 6), hpAt(stage, boss, 6, plain(stage)), boss + ' stays outside');
  // Before the twist (waves 1-3) nothing changes, and the capped small flier feels it too (the multiplier comes after the story cap).
  assert.equal(ratio('crow', 3), 1);
  const c = arena(stage), e = mob(c, 'butterfly', 4), calm = arena(stage, { chapters: plain(stage) });
  assert.ok(Math.abs(e.maxHp / mob(calm, 'butterfly', 4).maxHp - TILT.skyHp) < 1e-9);
});

test('철갑 눈: armoured animals (plates included) get 4 more armour from wave 4; bare animals and the leaders do not', () => {
  const stage = 14; // 굶주림, then 철갑 눈
  const c = arena(stage), calm = arena(stage, { chapters: plain(stage) });
  const armor = (type, n, extra) => mob(c, type, n, extra).armor - mob(calm, type, n, extra).armor;
  for (const type of ['snail', 'beetle', 'soldierAnt']) {
    assert.ok(ENEMIES[type].armor > 0);
    assert.equal(armor(type, 4), TILT.ironArmor, type);
    assert.equal(armor(type, 3), 0, type + ' before the twist');
  }
  for (const type of ['mouse', 'weasel', 'mole', 'crow', 'ant']) assert.equal(armor(type, 4), 0, type + ' has none to harden');
  // A plated body wears its plates (PLATED.armor) and so counts; a guard's extra armour counts too.
  assert.equal(mob(c, 'mouse', 4, { plated: true }).armor, ENEMIES.mouse.armor + PLATED.armor + TILT.ironArmor);
  assert.equal(mob(c, 'mouse', 4, { armor: 2 }).armor, ENEMIES.mouse.armor + 2 + TILT.ironArmor);
  assert.equal(mob(c, 'mouse', 3, { plated: true }).armor, ENEMIES.mouse.armor + PLATED.armor);
  for (const boss of ['boar', 'antking', 'kingbeetle']) assert.equal(mob(c, boss, 6).armor, mob(calm, boss, 6).armor, boss + ' stays outside');
  // The armour is real: the same blow does less.
  const a = mob(c, 'beetle', 4), b = mob(calm, 'beetle', 4);
  a.shield = b.shield = false;
  const strike = (cc, e) => { const before = e.hp; hit(cc, e, payload(cc, 'hero', 'hero', null, 400, 'phys', true, 'hero'), e.x, e.z); return before - e.hp; };
  assert.ok(strike(c, a) < strike(calm, b));
});

// 3.2.2 (audit D8): the big ones used to have 10% less, which took more health off the wave than the swarm's 35% put on; the words say the small ones harden, so only they do.
test('떼 지은 밤: the swarm animals have 35% more health from wave 4 and the big ones keep theirs', () => {
  const stage = 20; // 마지막 겨울, then 떼 지은 밤 (the last winter changes no health)
  const ratio = (type, n = 4) => hpAt(stage, type, n) / hpAt(stage, type, n, plain(stage));
  assert.deepEqual([...SWARM_KIN], ['mouse', 'ant', 'soldierAnt']);
  for (const type of SWARM_KIN) assert.ok(Math.abs(ratio(type) - TILT.swarmHp) < 1e-9, type + ' ' + ratio(type));
  assert.equal(TILT.bigHp, 1, 'the words promise no cut');
  for (const type of ['snail', 'beetle', 'hedgehog']) assert.ok(Math.abs(ratio(type) - TILT.bigHp) < 1e-9 && ratio(type) === 1, type + ' ' + ratio(type));
  for (const type of ['weasel', 'raccoon', 'mole', 'crow', 'ladybug', 'glider']) assert.equal(ratio(type), 1, type + ' is neither');
  // The golden toad (an event animal of 120 health) is not a "big" one: it runs past the rule.
  assert.equal(ratio('toad'), 1, 'the golden toad is left alone');
  assert.equal(ratio('mouse', 3), 1, 'before the twist');
  // So the rule only adds health: no animal of any wave of the stage's set has less than without it (the 3.2.0 rule took about 7% off waves 4-6).
  for (const n of [4, 5, 6]) for (const g of WAVES[stage - 1][n - 1].groups) if (!ENEMIES[g.enemy].boss) assert.ok(ratio(g.enemy, n) >= 1, g.enemy + ' in wave ' + n);
  for (const boss of ['bear', 'kingbeetle']) assert.equal(hpAt(stage, boss, 6), hpAt(stage, boss, 6, plain(stage)), boss + ' stays outside');
  // The small bodies' health is capped by the story (storyHealth); the rule comes after the cap, so the cap does not eat it.
  const c = arena(stage), calm = arena(stage, { chapters: plain(stage) });
  assert.ok(Math.abs(mob(c, 'ant', 4).maxHp / mob(calm, 'ant', 4).maxHp - TILT.swarmHp) < 1e-9);
  // The bear's summoned ants are wave animals like the others and take the rule (they are spawned for the boss's wave).
  assert.ok(Math.abs(mob(c, 'soldierAnt', 6).maxHp / mob(calm, 'soldierAnt', 6).maxHp - TILT.swarmHp) < 1e-9);
});

test('녹는 길: an animal not hit for 2 s heals 1% of its health a second from wave 4; a hit stops it; a leader never heals', () => {
  const stage = 10; // 질풍, then 녹는 길
  const healed = (type, n, { hitT = 99, seconds = 3 } = {}) => {
    const c = arena(stage), e = mob(c, type, n);
    e.shield = false; e.hp = e.maxHp * 0.5; e.hitT = hitT;
    const before = e.hp;
    walk(c, seconds);
    return { gained: (e.hp - before) / e.maxHp, e };
  };
  const rest = healed('snail', 4);
  assert.ok(Math.abs(rest.gained - TILT.meltRate * 3) < 0.002, 'a rested animal mends 1% a second: ' + rest.gained);
  assert.equal(rest.e.healing, true, 'the green plus of the red tier shows');
  assert.equal(healed('snail', 3).gained, 0, 'wave 3 plays without it');
  // Just hit: it waits TILT.meltAfter s, then mends for the rest.
  const lately = healed('snail', 4, { hitT: 0, seconds: 3 });
  assert.ok(Math.abs(lately.gained - TILT.meltRate * (3 - TILT.meltAfter)) < 0.002, 'mends for the last second only: ' + lately.gained);
  assert.equal(healed('snail', 4, { hitT: 0, seconds: 1.5 }).gained, 0, 'a hit holds it off');
  // Never above its health, never a boss, never when it is not hurt.
  const c = arena(stage), full = mob(c, 'snail', 4);
  full.shield = false; walk(c, 3); assert.equal(full.hp, full.maxHp);
  const boss = mob(c, 'boar', 6); boss.hp = boss.maxHp * 0.5; boss.hitT = 99; walk(c, 3);
  assert.equal(boss.hp, boss.maxHp * 0.5);
  // A venom tick is not a hit (the red tier's rule): it does not hold the mending off.
  assert.match(readFileSync(new URL('../src/sim/combat.js', import.meta.url), 'utf8'), /if \(p\.by==='dot' \|\| p\.by==='fire'\) c\.events\.push/);
});

test('the rules do not touch the red tier\'s own heal and an omen-free stage reads nothing', () => {
  const c = arena(10, { chapters: plain(10) }), e = mob(c, 'snail', 4);
  e.shield = false; e.hp = e.maxHp * 0.5; e.hitT = 99;
  walk(c, 3);
  assert.equal(e.hp, e.maxHp * 0.5, 'no 녹는 길 without the omen row');
});

// ---- everything the opening omen does goes on in waves 4-6 (and nothing else of the twist's leaks into waves 1-3) ----

test('the opening rules go on under the twist: 질풍 speeds, 굶주림 bites and pays, 서릿발 armours, per the wave of the animal', () => {
  // Stage 19: 풍년 then 질풍. Wave 4 animals run 10% faster; wave 3's do not; kills of both pay 풍년's 25%.
  const stage = 19, c = arena(stage), calm = arena(stage, { chapters: plain(stage) });
  const run = (cc, n) => { const e = mob(cc, 'mouse', n); walk(cc, 3); return e.d; };
  assert.ok(Math.abs(run(c, 4) / run(calm, 4) - OMEN_FX.gale.speed) < 0.01, 'wave 4 runs 10% faster');
  assert.ok(Math.abs(run(c, 3) / run(calm, 3) - 1) < 0.01, 'wave 3 does not');
  const pay = (cc, n) => baseBounty(cc, 'weasel', waveOf(cc, n), false, 1, 0);
  assert.ok(Math.abs(pay(c, 3) / pay(calm, 3) - OMEN_FX.harvest.coin) < 1e-9);
  assert.ok(Math.abs(pay(c, 4) / pay(calm, 4) - OMEN_FX.harvest.coin) < 1e-9);
  // Stage 18: 얼음 길 then 굶주림: a leaking wave-4 animal bites 1.2 times as hard, and a wave-3 one the same as without it (it has no 굶주림).
  const bite = (cc, n) => { const e = mob(cc, 'mouse', n); e.d = cc.paths.get('N').length; const before = cc.s.barn.hp; leaks(cc); return before - cc.s.barn.hp; };
  const c18 = arena(18), calm18 = arena(18, { chapters: plain(18) });
  assert.ok(Math.abs(bite(c18, 4) / bite(calm18, 4) - OMEN_FX.famine.bite) < 1e-9);
  assert.equal(bite(c18, 3), bite(calm18, 3));
  // Stage 11: 얼음 길 then 서릿발: wave 4's mice and ants wear the frost armour, wave 3's do not.
  const c11 = arena(11);
  assert.equal(mob(c11, 'mouse', 4).armor, ENEMIES.mouse.armor + 3);
  assert.equal(mob(c11, 'mouse', 3).armor, ENEMIES.mouse.armor);
});

test('밤 as a twist: the tower\'s sight line and the hero\'s reveal circle follow the wave being played', () => {
  const c = arena(15); // 질풍, then 밤
  c.s.wave.latestIndex = 2; assert.equal(omenFx(c).range, 1);
  c.s.wave.latestIndex = 3; assert.equal(omenFx(c).range, OMEN_FX.night.range); assert.equal(omenFx(c).reveal, OMEN_FX.night.reveal);
  // The tower's reach is still cut where it acts, as before (the surprise test pins the source the same way).
  assert.match(readFileSync(new URL('../src/sim/combat.js', import.meta.url), 'utf8'), /omenFx\(c\)\?\.range/);
});

// ---- the countdown before wave 4 ----

test('the countdown before wave 4 of every late stage is the chapter\'s own plus the breather; no other wave, no other stage', () => {
  assert.equal(TWIST.breather, 12);
  for (let stage = 1; stage <= STORY_STAGES; stage++) {
    const c = arena(stage);
    for (let n = 1; n <= 6; n++) {
      const index = firstGlobal(c) + n - 1, base = CHAPTERS[stage - 1].countdown;
      const wanted = stage > AUTHORED_STAGES && n === TWIST.wave ? base + TWIST.breather : base;
      assert.equal(countdownBefore(c, stage, index), wanted, 'stage ' + stage + ' wave ' + n);
      assert.equal(breatherBefore(c, stage, index), wanted - base);
    }
    assert.equal(countdownBefore(c, stage, firstGlobal(c) + 3, 'endless'), CHAPTERS[stage - 1].countdown, 'endless has no breather');
  }
  assert.equal(countdownBefore(arena(12, { chapters: plain(12).map(ch => ({ ...ch, twist: undefined })) }), 12, firstGlobal(arena(12)) + 3), 5);
  assert.ok(CHAPTERS.every(ch => ch.countdown >= 5 && ch.countdown <= 6), 'the chapter table keeps its countdown (the validator pins 5-6)');
});

function playTo(sim, until, limit = 40000) {
  for (let i = 0; i < limit && !until(sim.state); i++) {
    const s = sim.state;
    s.barn.hp = s.barn.maxHp;
    if (s.perks.offer) sim.cmd({ type: 'pickPerk', offerId: s.perks.offer.id, index: 0 });
    sim.step(DT);
  }
  assert.ok(until(sim.state), 'the stage reached the moment');
}
const board = (stage, seed = 3, data = { jackpots: true }) => {
  const sim = practiceSim(stage, { seed, skill: 'normal', manualUpgrade: true, nearTowers: true, holdIntro: true, data });
  sim.cmd({ type: 'skipIntro' });
  return sim;
};
const firstOf = s => firstGlobal({ s, data: { WAVES } });
const phaseOf = (stage, s) => twistPhase(CHAPTERS[stage - 1], s.wave);
// The countdown after wave 3 of a late stage has begun (the wave's last animal has come out of its burrow).
const breather = s => s.wave.next === firstOf(s) + 3 && s.wave.nextIn != null;

test('a played late stage: the countdown after wave 3 is 17 s, the twist is announced for it and rules from wave 4', () => {
  const stage = 10, sim = board(stage), s = sim.state, ctx = () => ({ s, data: { WAVES, CHAPTERS, TUNING } });
  const before = [];
  playTo(sim, st => { if (!breather(st)) before.push(phaseOf(stage, st)); return breather(st); });
  assert.ok(before.length > 1000 && before.every(phase => phase === TWIST_NONE), 'nothing of it before the countdown');
  assert.equal(s.wave.nextIn, CHAPTERS[stage - 1].countdown + TWIST.breather, 'a full breather the moment the countdown starts');
  assert.equal(phaseOf(stage, s), TWIST_NEXT, 'announced, and the rules wait for the wave');
  assert.equal(omenFx(ctx(), s.wave.next).id, STAGE_OMEN[stage] + '+' + STAGE_TWIST[stage], 'the forecast of wave 4 holds the twist');
  assert.equal(omenFx(ctx()).id, STAGE_OMEN[stage], 'and the wave being played does not yet');
  // The countdown runs down at one second a second, and the wave starts when it ends, with the twist ruling.
  const left = s.wave.nextIn;
  for (let i = 0; i < 60; i++) { s.barn.hp = s.barn.maxHp; sim.step(DT); }
  assert.ok(Math.abs(left - s.wave.nextIn - 1) < 0.02, 'one second off');
  playTo(sim, st => st.wave.latestIndex === TWIST.wave - 1);
  assert.equal(phaseOf(stage, s), TWIST_ON, 'ruling from its wave to the end of the stage');
  assert.equal(omenFx(ctx()).id, STAGE_OMEN[stage] + '+' + STAGE_TWIST[stage]);
});

test('an early call in the breather pays the bonus of the seconds it skips; a cleared field does not shorten the breather', () => {
  const stage = 12, sim = board(stage, 5), s = sim.state, full = CHAPTERS[stage - 1].countdown + TWIST.breather;
  playTo(sim, breather);
  // The call is open the moment the countdown starts, and what it pays follows the whole countdown (animals are still out: the overlap premium).
  assert.equal(s.wave.canCall, true);
  assert.equal(s.wave.callBonus, Math.floor(earlyBonus(s.wave, full) * COIN.overlapMul));
  assert.ok(s.wave.callBonus > Math.floor(earlyBonus(s.wave, CHAPTERS[stage - 1].countdown) * COIN.overlapMul) * 2, 'twelve more seconds are worth something');
  // Clear the field with the breather running: the old rule trimmed a countdown to 5 s here; the breather's seconds stay.
  // (Let the whole field run home to a barn that cannot fall: each body leaves the field and its wave's count the proper way.)
  s.barn.maxHp = s.barn.hp = 1e6;
  for (let i = 0; i < 30 && s.enemies.length; i++) { for (const e of s.enemies) e.d = 1e9; sim.step(DT); }
  assert.equal(s.enemies.length, 0);
  for (let i = 0; i < 10; i++) sim.step(DT);
  assert.equal(s.phase, 'countdown');
  assert.ok(s.wave.nextIn > WAVE.autoNext + 5, 'the breather is left: ' + s.wave.nextIn);
  assert.equal(sim.save().checkpoints.wave.skippedCountdown, 0);
  assert.equal(s.wave.callBonus, earlyBonus(s.wave, s.wave.nextIn), 'an empty field pays the plain bonus for every second that is left');
  const wallet = s.money, bonus = s.wave.callBonus;
  assert.ok(sim.cmd({ type: 'callWave' }).ok);
  assert.equal(s.money, wallet + bonus, 'the call pays what it skips');
  assert.equal(s.wave.latestIndex, TWIST.wave - 1);
  // The checkpoint of the called wave (its bonus is a call out of the breather's 17 s) is a state the validator accepts, and it replays the same wave.
  const save = JSON.parse(JSON.stringify(sim.save()));
  assert.deepEqual(save.checkpoints.wave.waveStart, { called: true, bonus });
  assert.ok(bonus > Math.floor(earlyBonus({ next: save.checkpoints.wave.wave.next }, CHAPTERS[stage - 1].countdown) * COIN.overlapMul), 'a call out of the breather pays more than a normal countdown could');
  const again = createSim({ save });
  assert.equal(again.state.wave.next, s.wave.latest);
  assert.equal(phaseOf(stage, again.state), TWIST_NEXT);
  const stale = structuredClone(save); stale.checkpoints.wave.waveStart.bonus = Math.floor(earlyBonus({ next: save.checkpoints.wave.wave.next }, full) * COIN.overlapMul) + 1;
  assert.throws(() => createSim({ save: stale }), /badSave/, 'but not more than the breather\'s countdown can pay');
});

// ---- saves ----

// A checkpoint of the countdown before global wave `next` of a late stage (the shape a perk pick or a stage clear leaves): the stage's opening save,
// moved on to that countdown with `left` seconds on it. Nothing is skipped.
function countdownSave(stage, wave, left, seed = 3) {
  const save = JSON.parse(JSON.stringify(practiceSim(stage, { seed, skill: 'normal', manualUpgrade: true, data: { jackpots: true } }).save()));
  const cp = save.checkpoints.wave, base = firstGlobal({ s: { chapter: stage, mode: 'story' }, data: { WAVES } });
  Object.assign(cp.wave, { latest: base + wave - 2, latestIndex: wave - 2, next: base + wave - 1, nextChampions: [] });
  Object.assign(cp, { waveStart: null, countdownLeft: left, skippedCountdown: 0, tick: 600, t: 10, chapterTick: 0 });
  delete cp.buildLeft;
  save.checkpoints.wave = cp;
  return save;
}

test('a save made in the countdown before wave 4 loads with its seconds and the twist announced; one from 3.1.9 (at most 5 s left) loads too', () => {
  const stage = 10, full = CHAPTERS[stage - 1].countdown + TWIST.breather;
  for (const left of [full, 11.5, 5, 3.2, DT, 0]) {
    const loaded = createSim({ save: countdownSave(stage, 4, left) });
    assert.ok(Math.abs(loaded.state.wave.nextIn - left) < 1e-9, 'left ' + left);
    assert.equal(loaded.state.phase, 'countdown');
    // The twist is derived from the stage and the wave alone: a 3.1.9 save (5 s at most) plays the twist as well.
    assert.equal(phaseOf(stage, loaded.state), TWIST_NEXT, 'left ' + left);
  }
  // The most a save may hold is the breather's countdown; more than that is not a countdown this game makes.
  for (const left of [full + 0.5, full + 1, -DT, Infinity, NaN]) assert.throws(() => createSim({ save: countdownSave(stage, 4, left) }), /badSave/, 'left ' + left);
  // Skipped seconds still add up to the countdown and no more, and the trim never takes a late stage's countdown below its own (nothing is skipped).
  const skip = countdownSave(stage, 4, 4); skip.checkpoints.wave.skippedCountdown = 1;
  assert.throws(() => createSim({ save: skip }), /badSave/);
  const loaded = createSim({ save: countdownSave(stage, 4, 9) });
  assert.equal(loaded.state.wave.callBonus, earlyBonus(loaded.state.wave, 9), 'an early call from the loaded countdown pays its seconds');
});

test('a save in the countdown before any other wave keeps the old bound (the breather is only wave 4\'s)', () => {
  const stage = 10, base = CHAPTERS[stage - 1].countdown;
  for (const wave of [2, 3, 5, 6]) {
    assert.doesNotThrow(() => createSim({ save: countdownSave(stage, wave, base) }), 'wave ' + wave + ' with its own seconds');
    assert.throws(() => createSim({ save: countdownSave(stage, wave, base + 0.5) }), /badSave/, 'wave ' + wave + ' with more');
    assert.equal(phaseOf(stage, createSim({ save: countdownSave(stage, wave, 3) }).state), wave === 2 || wave === 3 ? TWIST_NONE : wave === 4 ? TWIST_NEXT : TWIST_ON, 'wave ' + wave);
  }
  // Stages 1-8 read no breather and no twist either: the old bound.
  for (const early of [4, 7]) {
    assert.doesNotThrow(() => createSim({ save: countdownSave(early, 4, CHAPTERS[early - 1].countdown) }));
    assert.throws(() => createSim({ save: countdownSave(early, 4, CHAPTERS[early - 1].countdown + 1) }), /badSave/);
  }
});

test('a wave 4 checkpoint (the wave being replayed) and a retry of it carry the twist', () => {
  const stage = 10, sim = board(stage), s = sim.state;
  playTo(sim, breather);
  assert.ok(sim.cmd({ type: 'callWave' }).ok);
  assert.equal(phaseOf(stage, s), TWIST_ON);
  // Lose wave 4 and retry it from its checkpoint: the countdown is the retry's, the twist is announced and rules the replay.
  s.phase = 'lost';
  assert.deepEqual(sim.cmd({ type: 'retry', from: 'wave' }), { ok: true });
  assert.equal(phaseOf(stage, s), TWIST_NEXT);
  const save = JSON.parse(JSON.stringify(sim.save()));
  assert.doesNotThrow(() => createSim({ save }));
});

// ---- forecasts ----

test('the wave forecast and the damage forecast of waves 4-6 use the twist', () => {
  // Stage 14 (굶주림, then 철갑 눈): the forecast of wave 4 is made during wave 3's countdown, when the rules are not ruling yet.
  const stage = 14, sim = board(stage), s = sim.state;
  // The control is the same board with no twist on the stage, played to the same tick (the twist changes nothing before wave 4 starts).
  const calm = board(stage, 3, { jackpots: true, CHAPTERS: CHAPTERS.map(ch => ch.id === stage ? { ...ch, twist: undefined } : ch) });
  const moment = st => st.wave.next === firstOf(st) + 3 && st.wave.nextIn != null;
  playTo(sim, moment); playTo(calm, moment);
  assert.equal(s.t, calm.state.t, 'the same tick');
  assert.equal(omenFx({ s, data: { WAVES, CHAPTERS, TUNING } }, s.wave.next).id, 'famine+ironsnow');
  assert.equal(twistPhase(calm.state.wave && { ...CHAPTERS[stage - 1], twist: undefined }, calm.state.wave), TWIST_NONE, 'the control has no twist');
  // The wave forecast: every road that brings armour or plates names the armoured as its threat (철갑 눈 hardens them).
  let armoured = 0;
  for (const row of s.wave.preview) {
    if (row.plated || row.enemies.some(id => ENEMIES[id].armor > 0)) { armoured++; assert.ok(row.threats.includes('armored'), 'road ' + row.pathId + ' names the armour'); }
  }
  assert.ok(armoured > 0, 'wave 4 of this stage brings armour');
  // The damage forecast prices wave 4's armour: nothing is worth more with armour +4 on the armoured, and single hits are worth less.
  let lower = 0, rows = 0;
  for (const plot of s.plots.filter(p => p.open)) {
    const a = sim.buildOptions(plot.id), b = calm.buildOptions(plot.id);
    assert.equal(a.length, b.length);
    a.forEach((card, i) => {
      rows++;
      assert.equal(card.family, b[i].family);
      assert.ok(card.expectedDps <= b[i].expectedDps + 1e-9, plot.id + '/' + card.family + ' is not worth more under armour +4');
      if (card.expectedDps < b[i].expectedDps - 1e-9) lower++;
    });
  }
  assert.ok(rows > 20 && lower > 0, lower + ' of ' + rows + ' prices fell');
});

// 3.4.0 민들레 홀씨포: the card's price is the puff's burst where it lands (on the first flyer in reach, sky first) over every body around it,
// so a tight bat flock is worth several times a thin file of bats; a sling's single pinecone is worth the same in both.
test('the damage forecast prices the dandelion\'s burst over the flock it lands in', () => {
  const priced = (enemy, interval) => {
    const data = structuredClone(forest);
    data.MAP.paths = [{ id: 'N', chapter: 1, air: false, points: [[-40, -12], [55, -12]] }];
    data.MAP.plots = [{ id: 'P1', chapter: 1, x: 0, z: -8, pad: [0, -5.8] }];
    Object.assign(data.CHAPTERS[0], { newPaths: ['N'], unlock: TOWER_ORDER, countdown: 1000 });
    data.WAVES = [[{ groups: [{ enemy, count: 40, interval, delay: 0, path: 'N', elite: false }] }]];
    return Object.fromEntries(createSim({ data, seed: 3 }).buildOptions('P1').map(card => [card.family, card.expectedDps]));
  };
  const dense = priced('bat', 0.16), thin = priced('bat', 3);
  assert.ok(thin.dandelion > 0, 'a lone bat is a target too');
  assert.ok(dense.dandelion > 3 * thin.dandelion, dense.dandelion + ' vs ' + thin.dandelion);
  assert.ok(Math.abs(dense.sling / thin.sling - 1) < 0.1, dense.sling + ' vs ' + thin.sling);
  // The burst reaches ground animals as well (base damage, no flyer hunt): a tight file of mice is worth more than a thin one.
  assert.ok(priced('mouse', 0.16).dandelion > 3 * priced('mouse', 3).dandelion);
});

// ---- the briefing, the chips and the stages that read none of it ----

test('the late briefing names the opening omen and says a twist comes at wave 4 without naming it; stages 1-8 say nothing', () => {
  for (let stage = AUTHORED_STAGES + 1; stage <= STORY_STAGES; stage++) {
    const line = twistLine(stage);
    assert.ok(line.text.includes('4번째 웨이브에 날씨가 바뀌어요'), line.text);
    assert.ok(line.text.includes(TWIST.breather + '초'), 'the breather is said');
    for (const omen of Object.values(OMENS)) assert.ok(!line.text.includes(omen.name), 'stage ' + stage + ' does not name ' + omen.name);
    assert.ok(icon(line.icon) !== icon('acorn'));
  }
  assert.equal(twistLine(AUTHORED_STAGES), null);
  assert.equal(twistLine(1), null);
  const unlocked = [...TOWER_ORDER];
  assert.equal(chapterBrief(12, unlocked).omen.id, 'hoarfrost');
  assert.deepEqual(chapterBrief(12, unlocked).twist, twistLine(12));
  assert.equal(chapterBrief(5, unlocked).twist, null);
});

test('stages 1-8, endless and a stage with no twist read no twist state; the phase needs only the stage row and the wave record', () => {
  for (const stage of [1, 5, 8]) assert.equal(twistPhase(CHAPTERS[stage - 1], { latestIndex: 4, next: 40, nextIn: 3 }), TWIST_NONE);
  const row = CHAPTERS[9];
  assert.equal(twistPhase(row, null), TWIST_NONE);
  assert.equal(twistPhase(row, { latestIndex: 1, next: 5, nextIn: 3 }), TWIST_NONE, 'before wave 3 ends');
  assert.equal(twistPhase(row, { latestIndex: 2, next: 5, nextIn: null }), TWIST_NONE, 'wave 3 still spawning');
  assert.equal(twistPhase(row, { latestIndex: 2, next: 5, nextIn: 17 }), TWIST_NEXT);
  assert.equal(twistPhase(row, { latestIndex: 2, next: 5, nextIn: 0.4 }), TWIST_NEXT);
  assert.equal(twistPhase(row, { latestIndex: 3, next: 6, nextIn: null }), TWIST_ON);
  assert.equal(twistPhase(row, { latestIndex: 5, next: null, nextIn: null }), TWIST_ON);
  assert.equal(twistPhase({ ...row, twist: undefined }, { latestIndex: 4, next: 6, nextIn: 2 }), TWIST_NONE);
  // The state record carries nothing for it (a save made before 3.2.0 and a save made now are the same shape).
  const sim = board(10);
  assert.ok(!('twist' in sim.state.wave) && !('twistOn' in sim.state.wave) && !('twistNext' in sim.state.wave));
});

// ---- the world shows the rules (view/mood.js, data/winter.js) ----

test('the snow stays after stage 5 and deepens through the late stages: stages 1-4 autumn, 5 as it was, 6-8 held, 9-20 a line to 0.75, endless as it was', () => {
  for (let stage = 1; stage <= 4; stage++) assert.equal(snowDepth(stage, 1), 0, 'stage ' + stage);
  // Stage 5 builds up with its waves exactly as the ground always did (0.09 + 0.31 × progress), and ends where stage 6 begins.
  for (const p of [0, 0.25, 0.5, 1]) assert.ok(Math.abs(snowDepth(5, p) - (0.09 + 0.31 * p)) < 1e-12);
  assert.equal(snowDepth(5, 1), SNOW.hold);
  for (const stage of [6, 7, 8]) assert.equal(snowDepth(stage, 0), SNOW.hold, 'stage ' + stage);
  let last = SNOW.hold;
  for (let stage = 9; stage <= STORY_STAGES; stage++) {
    const depth = snowDepth(stage, 0.5);
    assert.ok(depth > last, 'stage ' + stage + ' is deeper than the one before');
    assert.equal(depth, snowDepth(stage, 0), 'a late stage does not change within itself');
    last = depth;
  }
  assert.ok(Math.abs(snowDepth(20, 0) - SNOW.deep) < 1e-12 && SNOW.deep === 0.75 && SNOW.hold === 0.4);
  // The endless forest keeps the stage-5 build-up whatever chapter number it plays.
  for (const p of [0, 0.5, 1]) assert.equal(snowDepth(8, p, true), snowDepth(5, p));
});

function fakeView(economy = false) {
  const stage = { economy, scene: { fog: { color: new THREE.Color('#f7ceb4'), density: 0.0026 }, background: new THREE.Color('#ffd7ac') },
    lights: { hemi: new THREE.HemisphereLight('#ece5ff', '#c2a2c4', 1.34), sun: new THREE.DirectionalLight('#ffe3ae', 2.32) },
    post: { grade: { saturation: GRADE.saturation } } };
  const terrain = { snow: 0.5, ground: { uniforms: { moodA: { value: new THREE.Vector4(0, 0, 0, 0) }, moodB: { value: new THREE.Vector2() }, snow: { value: 0.5 } } } };
  return { stage, terrain, mood: new Mood(stage, terrain) };
}
const rec = (stage, latestIndex, next = 1, nextIn = null) => ({ mode: 'story', chapter: stage, wave: { latestIndex, next, nextIn } });
const snapshot = v => JSON.stringify([v.stage.scene.fog.color.getHex(), v.stage.scene.fog.density, v.stage.scene.background.getHex(), v.stage.lights.hemi.intensity,
  v.stage.lights.hemi.color.getHex(), v.stage.lights.sun.intensity, v.stage.lights.sun.color.getHex(), v.stage.post.grade.saturation, v.terrain.ground.uniforms.moodA.value.toArray(),
  v.terrain.ground.uniforms.moodB.value.toArray(), v.terrain.ground.uniforms.snow.value]);

test('the mood leaves stages 1-8 and the endless forest exactly as they were made (3.3.0: at their first wave; the evening comes with the later waves, tests/detail.test.mjs)', () => {
  const v = fakeView(), before = snapshot(v);
  for (const stage of [1, 5, 8]) { v.mood.update(rec(stage, 0), 1 / 60); v.mood.update(rec(stage, 0), 1 / 60, true); }
  const endless = rec(14, 0); endless.mode = 'endless';
  v.mood.update(endless, 1 / 60);
  assert.equal(snapshot(v), before);
  assert.deepEqual(v.mood.out, { drift: 0, fall: 1, gold: 0, lamp: 0, rich: true, day: 0, dusk: 0 });
});

test('a rule that rules is shown: the opening omen from the stage\'s start (a saved stage takes it whole), the twist blended in over two seconds at wave 4', () => {
  const v = fakeView(), u = v.terrain.ground.uniforms, b = snapshot(v);
  // Stage 12: 서릿발 then 얼음 길. The first frame takes the opening whole.
  v.mood.update(rec(12, -1), 1 / 60);
  assert.ok(Math.abs(u.moodA.value.y - LOOKS.hoarfrost.frost) < 1e-6, 'a frosty sheen');
  assert.equal(u.moodA.value.x, 0, 'no icy road yet');
  assert.notEqual(snapshot(v), b);
  // The breather (the twist announced, not ruling) changes nothing.
  for (let i = 0; i < 120; i++) v.mood.update(rec(12, 2, 15, 12), 1 / 60);
  assert.equal(u.moodA.value.x, 0);
  // Wave 4 starts: the road turns icy over TWIST.blend s of real time, never jumping.
  const series = [];
  for (let i = 0; i < Math.round(TWIST.blend * 60); i++) { v.mood.update(rec(12, 3, 16), 1 / 60); series.push(u.moodA.value.x); }
  assert.ok(series[0] > 0 && series[0] < 0.1 * LOOKS.iceroad.ice, 'it starts gently: ' + series[0]);
  assert.ok(series.every((x, i) => !i || x >= series[i - 1] - 1e-9), 'and only grows');
  const reached = series.at(-1) / LOOKS.iceroad.ice;
  assert.ok(reached > 0.93 && reached < 1, 'about 95% after ' + TWIST.blend + ' s: ' + reached);
  for (let i = 0; i < 240; i++) v.mood.update(rec(12, 4, 17), 1 / 60);
  assert.ok(Math.abs(u.moodA.value.x - LOOKS.iceroad.ice) < 1e-6);
  assert.ok(Math.abs(u.moodA.value.y - LOOKS.hoarfrost.frost) < 1e-6, 'the opening omen goes on');
  // A different stage blends the old look out and the new one in; a neutral stage gives every parameter back.
  for (let i = 0; i < 600; i++) v.mood.update(rec(5, 0), 1 / 60);
  assert.equal(snapshot(v), b, 'back to the scene as it was made');
});

test('each rule\'s look moves only parameters the scene already has, and every rule that can rule has one', () => {
  const rules = new Set(Object.values(OMENS).flatMap(o => o.rules));
  assert.deepEqual([...rules].sort(), Object.keys(LOOKS).sort(), 'one look per rule');
  const known = new Set(['fog', 'fogAmount', 'density', 'hemi', 'hemiGround', 'hemiAmount', 'hemiI', 'sun', 'sunAmount', 'sunI', 'sat', 'ice', 'frost', 'grey', 'dusk', 'thaw', 'drift', 'fall', 'gold', 'lamp']);
  for (const [id, look] of Object.entries(LOOKS)) {
    for (const key of Object.keys(look)) assert.ok(known.has(key), id + '.' + key + ' is not a parameter the scene has');
    if (look.fog) assert.ok(look.fogAmount > 0 && look.fogAmount <= 1, id);
    if (look.hemi) assert.ok(look.hemiGround && look.hemiAmount > 0 && look.hemiAmount <= 1, id);
    if (look.sun) assert.ok(look.sunAmount > 0 && look.sunAmount <= 1, id);
    for (const key of ['hemiI', 'sunI']) if (look[key] !== undefined) assert.ok(look[key] > 0.2 && look[key] <= 1.2, id + '.' + key + ' keeps the map readable');
    assert.ok((look.density ?? 1) <= 5 && (look.sat ?? 0) >= -0.5 && (look.sat ?? 0) <= 0.2, id);
  }
  // The six that the brief names, each by what it shows.
  assert.ok(LOOKS.night.hemiI < 0.8 && LOOKS.night.sunI < 0.8 && LOOKS.night.lamp > 0 && LOOKS.night.fog.startsWith('#') && LOOKS.night.density > 1, '밤: darker, bluish fog, warmer lamps');
  assert.ok(LOOKS.iceroad.ice > 0, '얼음 길: an icy road');
  assert.ok(LOOKS.gale.drift > 0 && LOOKS.gale.fall > 1, '질풍: the snow blown sideways and faster');
  assert.ok(LOOKS.hoarfrost.frost > 0 && LOOKS.ironsnow.frost > 0, '서릿발 and 철갑 눈: a frosty sheen');
  assert.ok(LOOKS.skyfog.density > 2, '하늘 안개: a thicker fog');
  assert.ok(LOOKS.harvest.gold > 0, '풍년: golden leaves');
  assert.ok(LOOKS.famine.grey > 0 && LOOKS.famine.sat < 0, '굶주림: a cold grey');
  assert.ok(LOOKS.swarmnight.dusk > 0 && LOOKS.meltroad.thaw > 0, '떼 지은 밤 and 녹는 길 have a look of their own');
});

test('the thaw thins the snow, a thick fog weighs less in the overview, and the phone tier is light and colour only', () => {
  const v = fakeView(), u = v.terrain.ground.uniforms;
  // Stage 10 is 질풍, then 녹는 길 from wave 4.
  v.mood.update(rec(10, 3, 14), 1 / 60);
  assert.ok(u.snow.value < v.terrain.snow, 'the snow thins on a thawed road');
  assert.ok(u.moodB.value.x > 0.9);
  const w = fakeView(), base = w.stage.scene.fog.density;
  w.mood.update(rec(16, 3, 20), 1 / 60);
  const thick = w.stage.scene.fog.density / base;
  assert.ok(thick > 1.5, 'the fog is thicker: ' + thick);
  w.mood.update(rec(16, 3, 20), 1 / 60, true);
  assert.ok(w.stage.scene.fog.density / base < thick, 'but weighs less in the overview');
  // The phone tier: `rich` is false, so ambient.js draws no extra glow sprites; the numbers the weather reads are the same.
  const phone = fakeView(true);
  phone.mood.update(rec(13, 0), 1 / 60);
  assert.equal(phone.mood.out.rich, false);
  assert.equal(phone.mood.out.lamp, 1, 'the lamps still glow warmer (a material number, no sprite)');
  const ambient = readFileSync(new URL('../src/view/ambient.js', import.meta.url), 'utf8');
  assert.match(ambient, /lamp>\.02 && rich/, 'the glow sprites need the rich tier');
  // The ground starts with every mood amount at zero (a THREE.Vector4 defaults to w = 1, which would dust stages 1-8 with the dusk).
  assert.match(readFileSync(new URL('../src/view/terrain.js', import.meta.url), 'utf8'), /moodA: \{ value: new THREE\.Vector4\(0, 0, 0, 0\) \}/);
  // No look adds geometry, a light or a particle: the module only writes the parameters it read in its constructor.
  const src = readFileSync(new URL('../src/view/mood.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /new THREE\.(Mesh|PointLight|SpotLight|DirectionalLight|HemisphereLight|InstancedMesh|Points|Sprite)/);
});

test('질풍 blows the same flakes sideways and faster: the same count, the same cost', () => {
  const random = Math.random;
  Math.random = () => 0.5; // one fixed flake, so only the wind differs
  try {
    const run = mood => {
      const flakes = [], fx = { feel: { motion: 1 }, mood, particle: (...args) => flakes.push(args) };
      for (let i = 0; i < 120; i++) emitSnow(fx, { mode: 'story', chapter: 12 }, 1 / 60, { x: 0, z: 0 });
      return flakes;
    };
    const calm = run(undefined), gale = run({ drift: LOOKS.gale.drift, fall: LOOKS.gale.fall });
    assert.equal(gale.length, calm.length, 'no more flakes than before');
    assert.ok(calm.length > 20);
    // The particle's arguments: kind, x, y, z, vx, vy, vz, tint, size, life, g.
    const [, , , , cvx, cvy, cvz, , , clife] = calm[0], [, gx, , , gvx, gvy, gvz, , , glife] = gale[0];
    assert.equal(cvx, 0.16, 'the calm snow is as it was');
    assert.ok(Math.abs(gvx - (0.16 + LOOKS.gale.drift)) < 1e-12, 'sideways');
    assert.ok(Math.abs(gvy - cvy * LOOKS.gale.fall) < 1e-12, 'and falling faster');
    assert.equal(gvz, cvz);
    assert.ok(glife < clife, 'for a shorter life (the field stays as full)');
    assert.ok(gx < calm[0][1], 'from upwind');
  } finally { Math.random = random; }
});

test('the validator holds the twist table, the rules\' looks and the snow curve, and rejects a table that breaks them', () => {
  assert.deepEqual(checkWinter(), []);
  const swap = (stage, patch) => CHAPTERS.map(ch => ch.id === stage ? { ...ch, ...patch } : ch);
  assert.ok(checkWinter(swap(12, { twist: 'hoarfrost' }), { ...STAGE_TWIST, 12: 'hoarfrost' }).some(e => /own omen/.test(e)), 'a twist that is the stage\'s own omen');
  assert.ok(checkWinter(swap(13, { twist: 'iceroad' }), { ...STAGE_TWIST, 13: 'iceroad' }).some(e => /silver/.test(e)), 'the icy road in a silver stage');
  assert.ok(checkWinter(swap(11, { twist: STAGE_TWIST[12] }), { ...STAGE_TWIST, 11: STAGE_TWIST[12] }).some(e => /share a twist/.test(e)), 'neighbours');
  assert.ok(checkWinter(swap(15, { twist: STAGE_TWIST[9] }), { ...STAGE_TWIST, 15: STAGE_TWIST[9] }).some(e => /wave set/.test(e)), 'a wave set');
  assert.ok(checkWinter(swap(10, { twist: 'lastwinter' }), { ...STAGE_TWIST, 10: 'lastwinter' }).some(e => /last winter/.test(e)), 'the last winter belongs to stage 20');
  assert.ok(checkWinter(swap(8, { twist: 'night' })).some(e => /stage 8 has no omen/.test(e)), 'a twist before the late stages');
  assert.ok(checkWinter(CHAPTERS, STAGE_TWIST, OMENS, { ...LOOKS, meltroad: undefined }).some(e => /without a look/.test(e)), 'a rule without a look');
});

// The HUD's two chips in a short landscape screen. In the 601-950 px column (120 px wide) the stage's chip with its label alone takes 114 px, so the
// two wrapped into two rows and pushed the fever, the combo and the buff chips off a 360 px screen; on a screen of 600 px or less the twist's chip with
// its label ran under the stage banner (568x320: 106 of the banner's 156 px). In every short landscape screen they stay on one line as icons.
test('the two omen chips share one line of every short landscape screen: the row says it holds two, the short landscape block keeps it on one line as icons', () => {
  const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8'), ui = readFileSync(new URL('../src/ui/index.js', import.meta.url), 'utf8');
  // The class follows the twist chip (set when it shows, cleared when it goes).
  assert.match(ui, /flag\(omenRow,'ag-two',!!twist\)/);
  // The 601-950 px block keeps the 120 px column the forecast band starts beside, and does not own the chip rules any more.
  const narrowOpen = css.indexOf('@media (min-width:601px) and (max-width:950px) and (max-height:500px) and (orientation:landscape) {');
  assert.ok(narrowOpen > 0, 'the 601-950 px short landscape block');
  const narrow = css.slice(narrowOpen, css.indexOf('\n}\n', narrowOpen));
  assert.match(narrow, /#ui \{--streak-width:120px;\}/, 'the column is as wide as it was (the forecast band starts beside it)');
  assert.equal([...narrow.matchAll(/\.ag-omens\.ag-two/g)].length, 0, 'the 601-950 px block does not name the two-chip row: it is every short landscape screen\'s rule');
  // The rules live in the block of every short landscape screen (no min-width or max-width in its query, so 568x320, 600x360 and 480x320 get them).
  const head = '@media (max-height: 500px) and (orientation:landscape) {\n  .ag-streak {top:0;left:clamp(105px,17vw,158px);}';
  const open = css.indexOf(head);
  assert.ok(open > 0, 'the short landscape block that places the counters');
  const block = css.slice(open, css.indexOf('\n}\n', open));
  assert.match(block, /\.ag-omens\.ag-two \{flex-wrap:nowrap;\}/, 'one line');
  assert.match(block, /#ui \.ag-omens\.ag-two \.ag-omen \{padding:0 2px;justify-content:center;\}/, 'a button of its smallest width, the icon centred (named with #ui: `#ui button` sets a padding with an id\'s weight)');
  assert.match(block, /\.ag-omens\.ag-two \.ag-omen b \{display:none;\}/, 'the label is left out; the title, the tap and the toast say it');
  // Outside that block the row is as it was: it wraps, and nothing else hides a label (the three rules are the only mentions, and the comment's none).
  assert.match(css, /\.ag-omens \{display:flex; flex-wrap:wrap;/);
  assert.equal([...css.matchAll(/\.ag-omens\.ag-two/g)].length, 3, 'only the short landscape block names the two-chip row');
  assert.equal([...block.matchAll(/\.ag-omens\.ag-two/g)].length, 3, 'all three are in that block');
  // The chip words (name, rule) stay on the button for a tap and a screen reader even when the label is hidden.
  assert.match(ui, /node\.title=words;node\.setAttribute\('aria-label',words\)/);
  // The twist's chip is warmer than the stage's, with the weight that beats the paper colour of a button.
  assert.match(css, /#ui \.ag-twist \{background:linear-gradient\(#fff1d4,#f6d6a0\);\}/);
});
