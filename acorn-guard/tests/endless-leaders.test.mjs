// 3.6.0 the endless forest's leaders. 겨울 대장 넷이 숲으로 (3.1.7 promised the ant king, the frost fox, the owl and the hedgehog king in the endless forest,
// whose replay of stages 1-8 never brought them): from the second lap some seats of the replayed leaders go to them by a rotation of the lap
// (data/endless-leaders.js), each with its seat's health and bounty. And three rules for the forest's leaders (data/endless-pay.js): a heal mends a
// leader at most what it mends an ordinary friend (leaderHeal), a leaking bear bites the barn instead of ending the run (bearBite), and a leader's health
// takes only the square root of the forest's extra rise (leaderRise). The story keeps every rule it had; endless waves 1-24 keep the recorded golden
// (tests/endless-forest.test.mjs) and 1-48 their leaders.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSim } from '../tools/rules4.mjs';
import { createBot } from '../src/sim/bot.js';
import { waveSpec, seatsOf } from '../src/sim/waves.js';
import { spawn, moveEnemies, enemyHp, waveHp, endlessRise, leaderShare } from '../src/sim/enemies.js';
import { hit, payload } from '../src/sim/combat.js';
import { baseBounty, deaths, leaks } from '../src/sim/economy.js';
import { initWorld } from '../src/sim/world.js';
import { refresh } from '../src/sim/perks.js';
import { MAP } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { ENEMIES } from '../src/data/enemies.js';
import { AFFIXES, classHp } from '../src/data/omens.js';
import { omenFx } from '../src/sim/omen.js';
import { DT, ENDLESS, WAVE, ULT } from '../src/data/constants.js';
import { ENDLESS_PAY } from '../src/data/endless-pay.js';
import { ENDLESS_LEADERS, lapLineup, isSeat, heavyShare } from '../src/data/endless-leaders.js';
import { FOREST } from '../src/data/endless-forest.js';
import { STORY, bearRule } from '../src/data/text.js';
import { endlessBrief } from '../src/ui/briefing.js';

const OFF = ENDLESS.offset, at = k => OFF + k, LAP = 48;
const NINE = ['antking', 'bear', 'boar', 'crowking', 'frostfox', 'hedgeking', 'kingbeetle', 'moleking', 'owl'];
const WINTER = ['antking', 'frostfox', 'hedgeking', 'owl'];
const boss = g => !!ENEMIES[g.enemy].boss;
const close = (a, b, rel = 1e-8) => assert.ok(Math.abs(a / b - 1) <= rel, `${a} differs from ${b}`);
// The sim's private context (createSim's practice hook), for the functions that take it.
function context(options) {
  let c = null;
  createSim({ seed: 1, practice: true, ...options }, ctx => { c = ctx; });
  return c;
}
const leadersAt = (c, k) => waveSpec(c, at(k)).groups.filter(boss);
// The replayed story wave of endless wave k and its own leaders, as authored.
const STORY_CYCLE = WAVES.slice(0, 8).flat();
const authoredLeaders = k => STORY_CYCLE[(k - 1) % LAP].groups.filter(g => !g.escort && boss(g));
// A field of the real board and tuning without the sim's loop (as tests/bosses.test.mjs builds its arena): `mode` and the global wave the bodies belong to.
function arena(mode, chapter, wave) {
  const c = { data: { MAP, WAVES, CHAPTERS, TUNING }, foot: MAP.footprint,
    rng: 1, nextId: 1, tick: 0, revision: 0, seen: new Set(), mob: new WeakMap(), coinMem: new WeakMap(), shotMem: new WeakMap(),
    towerMem: new WeakMap(), events: [], deaths: [], killWindow: [], lastMultiKillTick: null, heroCooldown: 0, pickT: 0, streak: 0, autoCarry: 0,
    emit(type, fields) { this.events.push({ type, ...fields }); }, phase(name) { this.s.phase = name; } };
  c.s = { t: 0, chapter, mode, phase: 'wave', difficulty: 'normal', run: { seenElite: false, seed: 1 }, money: 0, wave: { latest: wave, hpMul: 1, running: [] },
    fever: { gauge: 0, t: 0 }, crates: [], hero: { x: 0, z: 12, level: 1, xp: 0, ult: 0, casting: 0, throwT: 0 }, perks: { owned: [] }, bosses: [],
    barn: { hp: 100, maxHp: 100, x: 0, z: 0 }, endless: { current: 0, wave: 0 },
    towers: [], projectiles: [], coins: [], enemies: [], openPaths: ['N', 'E', 'W', 'S'], traps: [], logs: [], pools: [],
    stats: { dmgDealt: 0, kills: 0, leaks: 0, combo: 0, bestCombo: 0, stolen: 0, collected: 0, autoCollected: 0, chapterStats: { kills: 0, dmgDealt: 0, collected: 0 } } };
  initWorld(c); refresh(c); c.waveById.set(wave, { alive: 0, mod: null, globalIndex: wave });
  return c;
}
const strike = (c, e, dmg) => hit(c, e, payload(c, 'hero', 'hero', null, dmg, 'elec', true, 'hero'), e.x, e.z);

test('3.6.0 the rotation is a function of the lap: endless waves 1-48 keep the replayed leaders, the bear keeps its finale, half of every later lap\'s seats change', () => {
  const c = context({ mode: 'endless' }), other = context({ mode: 'endless', seed: 99 });
  // Waves 1-48: the replayed stage's own leaders, untouched (no seat, the authored health weight). 3.7.0 숲의 우두머리: but 솔숲's master, 독수리 대장,
  // takes the crow king's seats of k36, 38 and 42 with the seat's health and bounty (withMasters; tests/forest-year.test.mjs has every seat).
  const master = (k, id) => [36, 38, 42].includes(k) && id === 'crowking';
  for (let k = 1; k <= LAP; k++) {
    const groups = leadersAt(c, k), own = authoredLeaders(k);
    assert.deepEqual(groups.map(g => g.enemy), own.map(g => master(k, g.enemy) ? 'eagle' : g.enemy), 'k' + k);
    for (const [i, g] of groups.entries()) assert.deepEqual([g.seat, g.hpScale], master(k, own[i].enemy) ?
      ['crowking', (own[i].hpScale ?? 1) * ENEMIES.crowking.hp / ENEMIES.eagle.hp] : [undefined, own[i].hpScale], 'k' + k);
  }
  // A pure function of the lap: the seed (which moves the forest's burrows) and a second call change nothing.
  for (let k = 1; k <= 5 * LAP; k++) {
    const mine = leadersAt(c, k).map(g => [g.enemy, g.seat, g.hpScale]);
    assert.deepEqual(leadersAt(other, k).map(g => [g.enemy, g.seat, g.hpScale]), mine, 'k' + k);
    assert.deepEqual(leadersAt(c, k).map(g => [g.enemy, g.seat, g.hpScale]), mine, 'k' + k + ' again');
  }
  // The bear's finale is never a seat.
  for (const k of [48, 96, 144, 192, 240, 480]) assert.deepEqual(leadersAt(c, k).map(g => [g.enemy, g.seat]), [['bear', undefined]], 'k' + k);
  const seats = seatsOf(WAVES, 8).species;
  assert.deepEqual(seats, ['boar', 'moleking', 'moleking', 'crowking', 'moleking', 'kingbeetle', 'boar', 'moleking', 'moleking', 'crowking',
    'kingbeetle', 'crowking', 'boar', 'moleking', 'crowking', 'kingbeetle']);
  assert.ok(!seats.includes('bear') && !isSeat('bear') && isSeat('boar') && !isSeat('mouse'));
  // Lap 2 (endless waves 49-96), seat by seat: the owl takes crow kings' seats, the three ground leaders the others in turn.
  assert.deepEqual(lapLineup(seats, 1), ['frostfox', 'moleking', 'moleking', 'owl', 'hedgeking', 'kingbeetle', 'boar', 'antking', 'frostfox', 'crowking',
    'kingbeetle', 'owl', 'hedgeking', 'moleking', 'crowking', 'antking']);
  assert.deepEqual(lapLineup(seats, 0), seats);
  // Every lap from the second gives away exactly half its seats, the owl only a flier's; twelve laps in a row are twelve different lineups, then they repeat.
  const lineups = [];
  for (let lap = 1; lap <= 13; lap++) {
    const lineup = lapLineup(seats, lap), changed = lineup.filter((id, n) => id !== seats[n]);
    assert.equal(changed.length, seats.length * ENDLESS_LEADERS.take / ENDLESS_LEADERS.every, 'lap ' + (lap + 1));
    lineup.forEach((id, n) => { if (id === 'owl') assert.equal(seats[n], 'crowking'); else if (id !== seats[n]) assert.ok(!ENEMIES[seats[n]].traits.includes('flying')); });
    lineups.push(lineup.join());
  }
  assert.equal(new Set(lineups.slice(0, 12)).size, 12);
  assert.equal(lineups[12], lineups[0]);
  // The wave plays the lap's lineup, seat by seat.
  // 3.9.0 꽃밭: but 꽃밭's master, 꽃사마귀 여왕, takes the mole king's two seats of k60 and 64 (withMasters; tests/forest-year.test.mjs). 4.0.0
  // 풍차 언덕: and its master, 큰뿔 사슴, the boar's seat of k78 and the mole king's of k90.
  const played = [];
  for (let k = LAP + 1; k <= 2 * LAP; k++) played.push(...leadersAt(c, k).filter(g => g.enemy !== 'bear').map(g => g.enemy));
  assert.deepEqual(played, lapLineup(seats, 1).map((id, n) => n === 1 || n === 2 ? 'mantis' : n === 6 || n === 13 ? 'stag' : id));
});

test('3.6.0 laps 2 and 3 bring all nine leaders; each of them brings the four winter leaders and keeps the boar, the mole king, the crow king and the king beetle', () => {
  const c = context({ mode: 'endless' }), species = (from, to) => {
    const out = new Set();
    for (let k = from; k <= to; k++) for (const g of leadersAt(c, k)) out.add(g.enemy);
    return [...out].sort();
  };
  // 3.8.0 봄숲: 버섯 개울 (k97-120) seats 수달 대장 on three of lap 3's replayed ground seats (data/endless-leaders.js MASTERS); the nine
  // keep every seat they had.
  // 3.9.0 꽃밭 (k49-72) seats 꽃사마귀 여왕 on two of lap 2's mole king seats the same way. 4.0.0: 풍차 언덕 (k73-96) 큰뿔 사슴 on its last boar
  // seat (k78) and mole king seat (k90), so lap 2 has neither: the boar and the mole king come in laps 1 and 3, and laps 2-3 still bring all nine.
  const withOtter = [...NINE, 'otterking'].sort();
  assert.deepEqual(species(LAP + 1, 3 * LAP), [...withOtter, 'mantis', 'stag'].sort());
  assert.deepEqual(species(LAP + 1, 2 * LAP), [...NINE.filter(id => id !== 'boar' && id !== 'moleking'), 'mantis', 'stag'].sort(), 'lap 2');
  assert.deepEqual(species(2 * LAP + 1, 3 * LAP), withOtter, 'lap 3');
  assert.deepEqual(species(1, LAP).filter(id => WINTER.includes(id)), [], 'lap 1 has none');
  // The first winter leader: the frost fox in the boar's seat of endless wave 54 (stage 1's finale replayed).
  assert.deepEqual(leadersAt(c, 54).map(g => [g.enemy, g.seat]), [['frostfox', 'boar']]);
});

test('3.6.0 a winter leader takes its seat\'s health (within 1%) and pays its seat\'s bounty; every wave\'s leader health holds', () => {
  const c = context({ mode: 'endless' }), masters = [], capped = [];
  let swapped = 0;
  for (let k = LAP + 1; k <= 5 * LAP; k++) {
    const groups = leadersAt(c, k), own = authoredLeaders(k), lap = Math.floor((k - 1) / LAP);
    let total = 0, was = 0;
    groups.forEach((g, i) => {
      const hp = enemyHp(c, g.enemy, g.path, at(k), false, null, g.hpScale), seatHp = enemyHp(c, own[i].enemy, g.path, at(k), false, null, own[i].hpScale);
      // 3.7.0 (M1 verify D7): from lap ENDLESS_LEADERS.heavyFrom (k97 on) a winter leader in a seat heavier than itself (only the king beetle's) takes
      // heavyShare(lap, leader) of its own health, so the wave's leader health is that much lighter; before it, and in every other seat, it is the seat's.
      const heavier = g.seat && heavyShare(lap, g.enemy) !== null && ENEMIES[g.seat].hp > ENEMIES[g.enemy].hp;
      const share = heavier ? heavyShare(lap, g.enemy) * ENEMIES[g.enemy].hp / ENEMIES[g.seat].hp : 1;
      if (share < 1) capped.push(`k${k} ${g.enemy}`);
      total += hp; was += seatHp * share;
      if (!g.seat) return;
      // 3.7.0: 독수리 대장 in 솔숲's crow king seat of year 2 (k162) is seated the same way (3.8.0: and 수달 대장 in 버섯 개울's ground seats).
      // 3.9.0: and 꽃사마귀 여왕 in 꽃밭's. 4.0.0: and 큰뿔 사슴 in 풍차 언덕's.
      if (ENEMIES[g.enemy].master) masters.push(`k${k} ${g.enemy}`); else swapped++;
      assert.equal(g.seat, own[i].enemy);
      assert.ok(Math.abs(hp / (seatHp * share) - 1) < 0.01, `k${k} ${g.enemy} in ${g.seat}'s seat: ${hp} against ${seatHp} × ${share}`);
      // The bounty is the seat's, at the wave's endless pay.
      assert.ok(baseBounty(c, g.seat, at(k), false, 1) > 0);
    });
    if (groups.length) assert.ok(Math.abs(total / was - 1) < 0.01, 'k' + k);
  }
  assert.equal(swapped, 4 * 8);
  assert.deepEqual(masters, ['k60 mantis', 'k64 mantis', 'k78 stag', 'k90 stag', 'k102 otterking', 'k108 otterking', 'k118 otterking', 'k162 eagle',
    'k174 mantis', 'k178 mantis', 'k186 mantis', 'k208 stag', 'k222 otterking']);
  // D7: the king beetle's seats of laps 3-5 that a winter leader takes; lap 2's (k93's ant king) keeps the seat's health.
  assert.deepEqual(capped, ['k132 hedgeking', 'k141 antking', 'k168 hedgeking', 'k180 frostfox', 'k216 frostfox']);
  // D7: lap 2 its own health; lap 3 on 0.6, the owl's share in the crow king's seat (k168's hedgehog king lived 182 s on seed 1 at 1 and 150 s
  // at 0.7; 0.7 in lap 2 too left k141's ant king a median life near 50 s). The ant king takes at most 0.7 (its soldier ants shield it: at its own
  // health k141's ant king lived 204 s with the barn standing on seed 12).
  assert.deepEqual([ENDLESS_LEADERS.heavyFrom, ...ENDLESS_LEADERS.heavy], [2, 1, 0.6]);
  assert.deepEqual(ENDLESS_LEADERS.heavyMax, { antking: 0.7 });
  assert.deepEqual([1, 2, 3, 4, 9].map(lap => heavyShare(lap, 'hedgeking')), [null, 1, 0.6, 0.6, 0.6]);
  assert.deepEqual([1, 2, 3, 4, 9].map(lap => heavyShare(lap, 'antking')), [null, 0.7, 0.6, 0.6, 0.6]);
  const k93 = leadersAt(c, 93)[0];
  assert.deepEqual([k93.enemy, k93.seat], ['antking', 'kingbeetle']);
  close(k93.hpScale, ENEMIES.kingbeetle.hp / ENEMIES.antking.hp);
  // On the field: each winter leader (3.7.0: and the eagle) dies to its hits and pays the seat's bounty (not its own), and the barn takes ENDLESS.heal.
  for (const [type, seat] of [['frostfox', 'boar'], ['owl', 'crowking'], ['antking', 'moleking'], ['hedgeking', 'kingbeetle'], ['eagle', 'crowking']]) {
    const wave = at(60), f = arena('endless', 8, wave), scale = ENEMIES[seat].hp / ENEMIES[type].hp;
    const e = spawn(f, type, 'N', wave, false, 20, 0, 'scheduled', null, scale, false, 0, 1, false, null, false, seat);
    const plain = spawn(f, seat, 'E', wave, false, 20);
    close(e.maxHp, plain.maxHp);
    f.s.barn.hp = 50;
    for (let i = 0; i < 400 && e.hp > 0; i++) { strike(f, e, e.maxHp / 7); f.events.length = Math.min(f.events.length, 1e4); }
    assert.ok(e.hp <= 0, type + ' dies');
    f.events.length = 0;
    deaths(f);
    const kill = f.events.find(x => x.type === 'kill' && x.id === e.id && !x.decoy);
    assert.equal(kill.boss, true);
    assert.equal(kill.value, Math.floor(baseBounty(f, seat, wave, false, 1)), type + ' pays the ' + seat + '\'s bounty');
    // (The eagle's own coin is the crow king's, data/enemies.js, so only the winter leaders' bounty tells the seat's from their own.)
    if (type !== 'eagle') assert.notEqual(kill.value, Math.floor(baseBounty(f, type, wave, false, 1)));
    assert.equal(f.s.barn.hp, 50 + ENDLESS.heal);
    // A frost fox's look-alikes take their share of the seat's health (cloneHp of the fox's own).
    if (type === 'frostfox') {
      const decoys = f.s.enemies.filter(x => x.decoy);
      assert.equal(decoys.length, ENEMIES.frostfox.ability.clones);
      for (const d of decoys) close(d.maxHp, ENEMIES.frostfox.ability.cloneHp * e.maxHp, 1e-9);
    }
  }
});

test('3.8.0 버섯 개울\'s master: 수달 대장 takes exactly k102, 108, 118 and 222 (one master a wave), at its seat\'s health and bounty; the eagle and the winter seats are 3.7.0\'s', () => {
  const WINTER_SEATS = ('54:frostfox:boar 66:owl:crowking 70:hedgeking:moleking 78:antking:moleking 82:frostfox:moleking 86:owl:crowking ' +
    '90:hedgeking:boar 93:antking:kingbeetle 112:hedgeking:moleking 114:owl:crowking 126:antking:boar 126:frostfox:moleking ' +
    '132:hedgeking:kingbeetle 134:owl:crowking 138:owl:crowking 141:antking:kingbeetle').split(' ');
  for (let seed = 1; seed <= 5; seed++) {
    const c = context({ mode: 'endless', seed }), otters = [], eagles = [], winter = [];
    for (let k = 1; k <= 264; k++) {
      const groups = leadersAt(c, k), own = authoredLeaders(k);
      assert.ok(groups.filter(g => g.enemy === 'otterking' || g.enemy === 'eagle').length <= 1, `seed ${seed} k${k}: one master a wave`);
      groups.forEach((g, i) => {
        if (g.enemy === 'otterking') {
          otters.push(k);
          // A ground seat the replay kept (the boar's or the mole king's, never the king beetle's), at that seat's health.
          assert.ok(['boar', 'moleking'].includes(g.seat) && g.seat === own[i].enemy, `k${k} ${g.seat}`);
          close(enemyHp(c, g.enemy, g.path, at(k), false, null, g.hpScale), enemyHp(c, g.seat, g.path, at(k), false, null, own[i].hpScale));
        }
        if (g.enemy === 'eagle') eagles.push(k);
        if (WINTER.includes(g.enemy) && k >= 49 && k <= 144) winter.push(`${k}:${g.enemy}:${g.seat}`);
      });
    }
    assert.deepEqual(otters, [102, 108, 118, 222], 'seed ' + seed);
    assert.deepEqual(eagles, [36, 38, 42, 162], 'seed ' + seed);
    assert.deepEqual(winter, WINTER_SEATS, 'seed ' + seed);
  }
  // On the field: in the boar's seat it dies to its hits and pays the boar's bounty, and the barn takes ENDLESS.heal.
  const wave = at(102), f = arena('endless', 8, wave), scale = ENEMIES.boar.hp / ENEMIES.otterking.hp;
  const e = spawn(f, 'otterking', 'N', wave, false, 20, 0, 'scheduled', null, scale, false, 0, 1, false, null, false, 'boar');
  close(e.maxHp, spawn(f, 'boar', 'E', wave, false, 20).maxHp);
  f.s.barn.hp = 50;
  for (let i = 0; i < 400 && e.hp > 0; i++) { strike(f, e, e.maxHp / 7); f.events.length = Math.min(f.events.length, 1e4); }
  assert.ok(e.hp <= 0);
  f.events.length = 0;
  deaths(f);
  const kill = f.events.find(x => x.type === 'kill' && x.id === e.id && !x.decoy);
  assert.equal(kill.boss, true);
  assert.equal(kill.value, Math.floor(baseBounty(f, 'boar', wave, false, 1)));
  assert.equal(f.s.barn.hp, 50 + ENDLESS.heal);
});

test('3.6.0 a heal mends an endless leader at most what it mends a friend its own size (from wave 25); the story\'s ladybug-on-leader heal is unchanged', () => {
  // One wounded leader beside one healer; the health it gains in one tick (up to the float rounding of adding it to half its health).
  const mend = (mode, chapter, wave, type, healer = 'ladybug', affix = null) => {
    const f = arena(mode, chapter, wave), leader = spawn(f, type, 'N', wave, false, 20), friend = spawn(f, healer, 'N', wave, false, 20.5, 0, 'scheduled', null, 1, false, 0, 1, false, affix);
    leader.hp = leader.maxHp / 2;
    const before = leader.hp;
    f.tick++; moveEnemies(f);
    return { gain: leader.hp - before, leader, friend };
  };
  const { bossHeal, heal } = ENEMIES.ladybug.ability;
  assert.deepEqual([bossHeal, heal, ENDLESS_PAY.leaderHeal], [0.005, 0.04, 0.04]);
  // The story: bossHeal of the leader's own health a second, exactly as before (stages 4 and 9 and the bear's 20).
  for (const [chapter, wave, type] of [[4, 24, 'kingbeetle'], [9, 49, 'antking'], [20, 115, 'bear']]) {
    const { gain, leader } = mend('story', chapter, wave, type);
    close(gain, bossHeal * leader.maxHp * DT);
  }
  // Endless waves 1-24: the story's rule.
  for (const k of [19, 24]) {
    const { gain, leader } = mend('endless', 8, at(k), 'kingbeetle');
    close(gain, bossHeal * leader.maxHp * DT);
  }
  // From wave 25: the story's share, but at most leaderHeal of the healer's own health a second. The bound holds where a leader is many ladybugs big: a
  // king beetle to wave 120 (7.1 times the story's share at wave 25, 1.2 at 120), a bear to 150 (24 at 25, 2.2 at 150); a boar never is (0.38 at 25), and
  // by wave 200 a leader's half rise (leaderRise) leaves every one of them its story share.
  for (const k of [25, 30, 60, 120, 150, 200]) for (const type of ['boar', 'kingbeetle', 'bear']) {
    const { gain, leader, friend } = mend('endless', 8, at(k), type), bound = ENDLESS_PAY.leaderHeal * friend.maxHp, share = bossHeal * leader.maxHp;
    close(gain, Math.min(bound, share) * DT);
    const binds = { boar: false, kingbeetle: k <= 120, bear: k <= 150 }[type];
    assert.equal(bound < share, binds, `k${k} ${type}: the bound ${binds ? 'holds' : 'is above its share'}`);
  }
  // A 치유 후광 elite (the ladybug's numbers) is bound the same way.
  assert.deepEqual([AFFIXES.heal.heal, AFFIXES.heal.bossHeal], [heal, bossHeal]);
  const aura = mend('endless', 8, at(60), 'kingbeetle', 'mouse', 'heal');
  close(aura.gain, ENDLESS_PAY.leaderHeal * aura.friend.maxHp * DT);
  // An ordinary friend is mended as ever: heal of its own health a second.
  const f = arena('endless', 8, at(60)), mouse = spawn(f, 'mouse', 'N', at(60), false, 20);
  spawn(f, 'ladybug', 'N', at(60), false, 20.5);
  mouse.hp = mouse.maxHp / 2;
  const before = mouse.hp;
  f.tick++; moveEnemies(f);
  close(mouse.hp - before, heal * mouse.maxHp * DT);
});

test('3.6.0 an endless bear that reaches the barn bites 50 and the run goes on; a story bear still loses the stage', () => {
  const reach = (f, wave) => {
    const e = spawn(f, 'bear', 'N', wave, false, 0);
    e.d = f.paths.get('N').length;
    f.events.length = 0;
    return leaks(f);
  };
  assert.equal(ENDLESS_PAY.bearBite, 50);
  assert.equal(ENEMIES.bear.bite, 0, 'the species bites nothing: the story ends the stage instead');
  const f = arena('endless', 8, at(48));
  assert.equal(reach(f, at(48)), false);
  assert.equal(f.s.barn.hp, 50);
  assert.notEqual(f.s.phase, 'lost');
  assert.deepEqual(f.events.filter(e => e.type === 'leak' || e.type === 'bossLeak' || e.type === 'lost').map(e => [e.type, e.bite, e.lost]),
    [['leak', 50, undefined], ['bossLeak', 50, false]]);
  assert.equal(f.s.stats.leaks, 1);
  // The second one empties the barn: the run is lost to the bear.
  assert.equal(reach(f, at(48)), true);
  assert.equal(f.s.barn.hp, 0);
  assert.equal(f.s.phase, 'lost');
  assert.deepEqual(f.events.find(e => e.type === 'lost').reason, 'boss');
  // The story keeps its rule: the bear reaches the barn, the stage is lost with the barn as it was.
  for (const [chapter, wave] of [[8, 48], [20, 115]]) {
    const story = arena('story', chapter, wave);
    assert.equal(reach(story, wave), true, 'stage ' + chapter);
    assert.equal(story.s.barn.hp, 100);
    assert.deepEqual(story.events.filter(e => e.type === 'bossLeak' || e.type === 'lost').map(e => [e.type, e.lost ?? e.reason]), [['bossLeak', true], ['lost', 'boss']]);
  }
  // The words: the boss bar and the to-do line say the forest's rule in the forest.
  assert.equal(bearRule('story'), STORY.bearRule);
  assert.equal(bearRule('endless'), '곰이 곳간에 닿으면 곳간이 50 털려요!');
  const hud = readFileSync(new URL('../src/ui/boss-hud.js', import.meta.url), 'utf8'), todo = readFileSync(new URL('../src/sim/todo.js', import.meta.url), 'utf8');
  // 4.0.0 봄 잔치: both pass the state too (2부's 봄곰 by its name, text.js enemyName).
  assert.match(hud, /lead\.type==='bear'\?bearRule\(s\.mode,s\):quickOpen\(lead\.hunt,lead\.road\)\?QUICK_RULE:v6Of\(s\)\?LEADER6\.rule:STORY\.bossRule/);
  assert.match(todo, /b\.type==='bear'\)\?bearRule\(s\.mode,s\):STORY\.bossRule/);
});

test('3.6.0 leaderRise: an endless leader takes the square root of endlessRise, every animal all of it; waves 1-30 are as they were', () => {
  const c = context({ mode: 'endless' }), hp = (type, k) => enemyHp(c, type, 'N', at(k), false, null);
  assert.equal(ENDLESS_PAY.leaderRise, 0.5);
  for (let k = 1; k <= 30; k++) {
    assert.equal(endlessRise(at(k)), 1);
    for (const type of ['boar', 'bear', 'owl']) close(hp(type, k) / hp(type, 1), WAVE.growth ** (k - 1));
  }
  for (const k of [31, 64, 80, 100, 131, 200]) {
    for (const type of ['boar', 'kingbeetle', 'bear', 'antking']) close(hp(type, k) / hp(type, 30), WAVE.growth ** (k - 30) * endlessRise(at(k)) ** 0.5);
    // 3.7.0 겨울숲: k121-144 is the winter zone, whose omen of the epoch rules the animals' health as a story stage's does (seed 1 at k131: 떼 지은
    // 밤); the leaders are outside it, as in the story.
    const fx = omenFx(c, at(k)), omen = type => fx ? fx.hp * classHp(fx, type) : 1;
    assert.equal(!!fx, k > 120 && k < 145);
    for (const type of ['mouse', 'beetle', 'ladybug']) close(hp(type, k) / hp(type, 30), WAVE.growth ** (k - 30) * endlessRise(at(k)) * omen(type));
    close(waveHp(c, at(k), null) / waveHp(c, at(30), null), WAVE.growth ** (k - 30) * endlessRise(at(k)));
  }
  // The story's leaders never read it.
  const story = context({});
  const stageHp = enemyHp(story, 'boar', 'N', 6, false, null);
  story.s.mode = 'endless';
  assert.notEqual(enemyHp(story, 'boar', 'N', at(100), false, null), stageHp);
  story.s.mode = 'story';
  assert.equal(enemyHp(story, 'boar', 'N', 6, false, null), stageHp);
});

test('3.6.0 a wave-scaled hit (the hero\'s throw, the burst, the fire, a chain pop) on an endless leader follows the leader\'s rise; a tower\'s hit does not', () => {
  // The hero, the burning log and the chain pop scale with the animals' whole rise (w.hpMul); a leader rises by endlessRise**leaderRise, so on a leader
  // those hits take endlessRise**(leaderRise - 1) of their damage (enemies.leaderShare) and keep their share of a leader at any wave.
  const taken = (f, e, by) => { e.hp = e.maxHp; e.shield = false; hit(f, e, payload(f, by === 'tower' ? 1 : 'hero', by === 'tower' ? 'sling' : 'hero', null, 1000, 'fire', true, by), e.x, e.z); return e.maxHp - e.hp; };
  for (const k of [20, 30, 64, 120, 200]) {
    const f = arena('endless', 8, at(k)), leader = spawn(f, 'crowking', 'N', at(k), false, 20), mouse = spawn(f, 'mouse', 'N', at(k), false, 21);
    const share = leaderShare(f, at(k)), tower = taken(f, leader, 'tower');
    close(share, endlessRise(at(k)) ** (ENDLESS_PAY.leaderRise - 1));
    if (k <= 30) assert.equal(share, 1);
    for (const by of ['hero', 'fire', 'pop']) close(taken(f, leader, by) / tower, share, 5e-3);
    close(taken(f, leader, 'ult') / tower, share * ULT.bossDamage, 5e-3);
    // An ordinary animal takes every hit whole.
    for (const by of ['hero', 'fire', 'pop', 'ult']) close(taken(f, mouse, by), taken(f, mouse, 'tower'));
  }
  // The story never reads it.
  const story = arena('story', 8, 48), owl = spawn(story, 'crowking', 'N', 48, false, 20);
  assert.equal(leaderShare(story, 48), 1);
  close(taken(story, owl, 'hero'), taken(story, owl, 'tower'));
});

test('3.6.0 the winter leaders fight on the endless board: wave 54\'s frost fox in the boar\'s seat, forecast by name, freezes, splits and falls', () => {
  // The k37 start of tests/_fixtures moved on to the start of endless wave 54 (as tests/endless-forest.test.mjs movedTo does).
  const save = JSON.parse(readFileSync(new URL('./_fixtures/endless-330-k37-start.json', import.meta.url), 'utf8')), cp = save.checkpoints.wave, k = 54;
  Object.assign(cp.wave, { latest: at(k - 1), latestIndex: k - 2, next: at(k) });
  cp.waveStart = { called: false, bonus: 0 }; cp.skippedCountdown = 0;
  cp.endless = { current: k - 1, wave: k - 1 }; save.run.endlessBest = Math.max(save.run.endlessBest, k - 1);
  cp.tick += (k - 37) * 3600; cp.t = cp.tick * DT;
  const sim = createSim({ save, manualUpgrade: true }), s = sim.state, bot = createBot(sim, { seed: 1, skill: 'good' });
  sim.drainEvents();
  // The forecast names it (the briefing's animals and the preview's road row).
  assert.ok(s.wave.preview.some(row => row.enemies.includes('frostfox') && row.traits.includes('boss')));
  assert.ok(endlessBrief(s).animals.some(a => a.id === 'frostfox' && a.name === ENEMIES.frostfox.name));
  const seen = { spawn: null, freeze: 0, clone: 0, kill: null, hud: null };
  for (let i = 0; i < 60 * 240 && !seen.kill; i++) {
    s.money = Math.max(s.money, 1e7); s.barn.hp = s.barn.maxHp;
    bot.tick(DT); sim.step(DT);
    if (s.phase === 'perk' && s.perks.offer) sim.cmd({ type: 'pickPerk', offerId: s.perks.offer.id, index: 0 });
    for (const e of sim.drainEvents()) {
      if (e.type === 'spawn' && e.boss) seen.spawn = e;
      if (e.type === 'bossAbility' && e.ability === 'freeze') seen.freeze++;
      if (e.type === 'clone') seen.clone++;
      if (e.type === 'kill' && e.boss && !e.decoy) seen.kill = e;
    }
    if (!seen.hud && s.bosses.length) seen.hud = s.bosses[0].type;
  }
  assert.equal(seen.spawn?.enemy, 'frostfox');
  assert.equal(seen.hud, 'frostfox', 'the boss bar names it by its species');
  assert.ok(seen.freeze > 0 && seen.clone === 1, `freezes ${seen.freeze}, splits ${seen.clone}`);
  assert.equal(seen.kill?.enemy, 'frostfox');
  assert.ok(seen.kill.value > 0);
  assert.equal(s.wave.latest, at(k), 'within its own wave');
});
