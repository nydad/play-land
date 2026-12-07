// v3.0.7 roles and pairings: every animal type has its tower per acorn, and the four pairings are real numbers on
// real hits (tools/tower-duel.mjs is the oracle for the first, the hit pipeline for the second).
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAP } from '../src/data/map.js';
import { TUNING } from '../src/data/tuning.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TOWERS } from '../src/data/towers.js';
import { DAMAGE, MATCHUP, STATUS, SYNERGY, PERK_RULE } from '../src/data/constants.js';
import { SYNERGIES } from '../src/data/synergies.js';
import { NUMBER_STYLE } from '../src/view/feel.js';
import { initWorld } from '../src/sim/world.js';
import { spawn } from '../src/sim/enemies.js';
import { act, hit, payload, poison } from '../src/sim/combat.js';
import { refresh } from '../src/sim/perks.js';
import { huntable, preyMul, matchup, threatsOf } from '../src/sim/roles.js';
import { GUESTS } from '../src/data/enemies.js';
import { matrix, roleReport, PAIRS, pairGain, PAIR_SCENARIOS, capGate, GATE_PARTNERS } from '../tools/tower-duel.mjs';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, a + ' ≠ ' + b);
function arena() {
  const ones = Array(CHAPTERS.length).fill(1);
  const c = { data: { MAP, TUNING: { ...TUNING, chapterHpMul: ones, bossHpMul: ones, coinMul: ones, speedMul: ones } }, foot: MAP.footprint,
    rng: 1, nextId: 1, tick: 0, revision: 0, seen: new Set(), mob: new WeakMap(), coinMem: new WeakMap(), shotMem: new WeakMap(),
    towerMem: new WeakMap(), events: [], deaths: [], killWindow: [], lastMultiKillTick: null, heroCooldown: 0, pickT: 0, streak: 0,
    autoCarry: 0, emit(type, fields) { this.events.push({ type, ...fields }); } };
  c.s = { t: 0, chapter: 1, mode: 'story', difficulty: 'normal', run: { seenElite: false }, money: 0, wave: { latest: 1, hpMul: 1, running: [] },
    fever: { gauge: 0, t: 0 }, crates: [], hero: { x: 0, z: 12, level: 1, xp: 0, ult: 0, casting: 0, throwT: 0 }, perks: { owned: [] }, bosses: [],
    towers: [], projectiles: [], coins: [], enemies: [], openPaths: ['N', 'E', 'W', 'S'], traps: [], logs: [],
    stats: { dmgDealt: 0, kills: 0, leaks: 0, combo: 0, bestCombo: 0, stolen: 0, collected: 0, autoCollected: 0, chapterStats: { kills: 0, dmgDealt: 0, collected: 0 } } };
  initWorld(c); refresh(c); c.waveById.set(1, { alive: 0 });
  return c;
}
const body = (c, type, d = 0, elite = false) => { const e = spawn(c, type, 'N', 1, elite, d); e.hp = e.maxHp = 1e6; return e; };
// One hit of `dmg` from a tower of `family`; returns { dealt, syn } (the hit event carries the pairing that helped).
function strike(c, e, dmg, dtype, { family = 'sling', ...extra } = {}) {
  const hp = e.hp, from = c.events.length;
  hit(c, e, { ...payload(c, null, family, null, dmg, dtype, true), ...extra }, e.x, e.z);
  const event = c.events.slice(from).find(v => v.type === 'hit');
  return { dealt: hp - e.hp, syn: event?.syn };
}

test('감전: a wet body takes the lightning bonus on top of the 찌릿한 물 card, and only lightning', () => {
  const c = arena(), dry = body(c, 'weasel', 0), wet = body(c, 'weasel', 3);
  wet.wet = 2;
  const base = strike(c, dry, 100, 'elec', { family: 'shroom' });
  assert.equal(base.syn, undefined);
  near(strike(c, wet, 100, 'elec', { family: 'shroom' }).dealt, base.dealt * (1 + SYNERGY.shock.elec));
  assert.equal(strike(c, wet, 100, 'elec', { family: 'shroom' }).syn, 'shock');
  near(strike(c, wet, 100, 'elec', { family: 'shroom', wetShock: PERK_RULE.wetShock }).dealt, base.dealt * (1 + SYNERGY.shock.elec + PERK_RULE.wetShock));
  near(strike(c, wet, 100, 'beam').dealt, 100);
  assert.equal(strike(c, wet, 100, 'beam').syn, undefined);
});

test('감전: a bolt jumps once more for each wet body it crosses, two at most, and a single big bolt keeps its body', () => {
  const lineHits = (family, level, branch, wetCount) => {
    const c = arena(), line = Array.from({ length: 16 }, (_, i) => body(c, 'weasel', 30 + 2 * i));
    const t = { id: c.nextId++, plotId: 'unit', type: family, level, stars: 0, branch, x: line[0].x + 1, z: line[0].z + 1, range: 12, targetMode: 'last',
      cheered: false, fireT: 0, buildT: 0, kills: 0, dmgDealt: 0, stunned: 0, disabled: 0, overdrive: 0, wakeDwell: 0, beams: [] };
    c.s.towers.push(t); c.towerById.set(t.id, t);
    for (const e of line.slice(0, wetCount)) e.wet = 2;
    c.events.length = 0;
    act(c);
    return { hits: new Set(c.events.filter(v => v.type === 'hit').map(v => v.id)).size, chain: c.events.find(v => v.type === 'chain') };
  };
  const chains = TOWERS.shroom.branches.A.levels[0].chains;
  assert.equal(lineHits('shroom', 4, 'A', 0).hits, chains);
  assert.equal(lineHits('shroom', 4, 'A', 0).chain.shock, false);
  assert.equal(lineHits('shroom', 4, 'A', 1).hits, chains + 1);
  assert.equal(lineHits('shroom', 4, 'A', 2).hits, chains + SYNERGY.shock.extraJumps);
  assert.equal(lineHits('shroom', 4, 'A', 6).hits, chains + SYNERGY.shock.extraJumps);
  assert.equal(lineHits('shroom', 4, 'A', 6).chain.shock, true);
  assert.equal(lineHits('shroom', 4, 'B', 6).hits, 1, 'the coil is one big bolt');
});

test('벌 독침: poison stacks shred armour and ease the armoured penalty in proportion, for every other tower', () => {
  const armour = 12, dmg = 20, a = MATCHUP.armored.phys;
  const hitBeetle = (stacks, shred, family = 'sling') => {
    const c = arena(), e = body(c, 'beetle');
    e.armor = armour;
    if (stacks) poison(c, e, stacks, 1, stacks, shred, null);
    return strike(c, e, dmg, 'phys', { family });
  };
  const bare = hitBeetle(0, 0);
  near(bare.dealt, dmg * a * DAMAGE.phys.floor); // armour 12 stops a 20-damage pinecone
  assert.equal(bare.syn, undefined);
  for (const [stacks, shred] of [[2, 1.5], [5, 1.5], [8, 1.5]]) {
    const cut = Math.min(1, stacks * shred / armour), got = hitBeetle(stacks, shred);
    const raw = dmg * (a + (1 - a) * cut);
    near(got.dealt, Math.max(raw * DAMAGE.phys.floor, raw - Math.max(0, armour - stacks * shred) * DAMAGE.phys.armor), 0.06); // the hit rounds to 0.1
    assert.equal(got.syn, 'sting');
  }
  near(hitBeetle(8, 1.5).dealt, dmg); // fully shredded: the full pinecone
  assert.ok(hitBeetle(8, 1.5).dealt > 8 * bare.dealt, 'a shredded beetle is the sling\'s again');
  assert.equal(hitBeetle(8, 1.5, 'hive').syn, undefined, 'the hive\'s own hits are not its pairing');
  // A body with no armour has nothing to shred, a flat-armour mouse keeps its matchup, and poison itself ignores armour.
  const c = arena(), plain = body(c, 'mouse');
  poison(c, plain, 8, 1, 8, 1.5, null);
  assert.equal(strike(c, plain, dmg, 'phys').syn, undefined);
  assert.ok(armour > 0 && TOWERS.hive.branches.A.levels.every(l => l.shred > 0) && TOWERS.hive.levels.every(l => l.shred > 0));
});

test('벌 독침: the venom says so when half and then all of the armour is gone', () => {
  const c = arena(), e = body(c, 'beetle');
  e.armor = 12;
  const says = () => c.events.filter(v => v.type === 'status' && v.status === 'shred').map(v => v.cut);
  poison(c, e, 1, 1, 8, 1.5, null);
  assert.deepEqual(says(), []);
  poison(c, e, 3, 1, 8, 1.5, null);       // 4 stacks x 1.5 = 6 of 12
  assert.deepEqual(says(), [0.5]);
  poison(c, e, 1, 1, 8, 1.5, null);       // 7.5 of 12: said already
  assert.deepEqual(says(), [0.5]);
  poison(c, e, 3, 1, 8, 1.5, null);       // 8 stacks: all of it
  assert.deepEqual(says(), [0.5, 1]);
});

test('뒤집기: a flipped body takes full damage from every kind of hit, and says so', () => {
  const c = arena(), e = body(c, 'beetle');
  e.armor = 12;
  const normal = strike(c, e, 20, 'phys');
  e.bare = 3;
  const flipped = strike(c, e, 20, 'phys');
  near(flipped.dealt, 20);
  assert.equal(flipped.syn, 'flip');
  assert.ok(flipped.dealt > 8 * normal.dealt);
  near(strike(c, e, 20, 'pierce').dealt, 20); // the 0.8x pierce penalty goes too
  near(strike(c, e, 20, 'blast').dealt, 20);
  assert.equal(strike(c, e, 20, 'elec').syn, undefined, 'armour never counted against lightning');
});

test('깨짐: a frozen body takes cannon fire +50% (and the 얼음 깨기 card on top), other damage as before', () => {
  const c = arena(), dry = body(c, 'snail'), cold = body(c, 'snail', 3);
  dry.armor = cold.armor = 0;
  cold.frozen = 1;
  const base = strike(c, dry, 100, 'blast', { family: 'cannon' });
  near(strike(c, cold, 100, 'blast', { family: 'cannon' }).dealt, base.dealt * (1 + SYNERGY.shatter.blast));
  assert.equal(strike(c, cold, 100, 'blast', { family: 'cannon' }).syn, 'shatter');
  near(strike(c, cold, 100, 'blast', { family: 'cannon', shatter: PERK_RULE.shatter }).dealt, base.dealt * (1 + SYNERGY.shatter.blast + PERK_RULE.shatter));
  near(strike(c, cold, 100, 'beam').dealt, strike(c, dry, 100, 'beam').dealt);
});

test('연발 새총 hunts runners and flyers (3.6x), every sling 1.9x, the rolling hedgehog is the thunder mushroom\'s', () => {
  const c = arena();
  const prey = (type, mul) => strike(c, body(c, type), 10, 'phys', { hunt: { mul, tags: TOWERS.sling.branches.B.levels[0].hunt.tags } }).dealt;
  for (const type of ['weasel', 'crow', 'butterfly']) near(prey(type, 3.6), 3.6 * prey(type, 1), 1e-6);
  near(prey('hedgehog', 3.6), prey('hedgehog', 1));
  near(prey('beetle', 3.6), prey('beetle', 1));
  assert.ok(TOWERS.sling.levels.every(l => l.hunt.mul === 1.9 && huntable({ type: 'weasel' }, l.hunt.tags)));
  assert.ok(TOWERS.sling.branches.B.levels.every(l => l.hunt.mul === 3.6 && l.hunt.tags.join() === 'runner,flying'));
  const storm = TOWERS.shroom.branches.A.levels[0];
  assert.ok(huntable({ type: 'hedgehog' }, storm.hunt.tags) && !huntable({ type: 'weasel' }, storm.hunt.tags));
  assert.ok(huntable({ type: 'ladybug' }, TOWERS.shroom.branches.B.levels[0].hunt.tags));
  assert.ok(!huntable({ type: 'ladybug' }, TOWERS.shroom.branches.A.levels[0].hunt.tags));
});

// 3.4.0 민들레 홀씨포: every level hunts flyers (Lv1-3 and seednet 1.4x, fluff 2x); a leader takes base damage. A bird the seednet glued
// to the road walks it as a ground body (the ground towers reach it), and v34 balance: it stays a flyer for every hunt that names flyers
// (the dandelion's, the rapid sling's, every sling's 1.9x), so the seednet no longer takes their bonus away from its partners.
test('the dandelion hunts flyers, never a leader, and a grounded bird is still a flyer for every hunt', () => {
  const c = arena();
  const hunts = [...TOWERS.dandelion.levels, ...TOWERS.dandelion.branches.A.levels, ...TOWERS.dandelion.branches.B.levels].map(l => l.hunt);
  assert.deepEqual(hunts.map(h => h.mul), [1.4, 1.4, 1.4, 2, 2, 1.4, 1.4]);
  const crow = body(c, 'crow'), bat = body(c, 'bat'), mouse = body(c, 'mouse');
  const king = { ...spawn(c, 'crowking', 'N', 1, false, 0) };
  for (const h of hunts) {
    assert.equal(preyMul(crow, h), h.mul);
    assert.equal(preyMul(bat, h), h.mul);
    assert.equal(preyMul(mouse, h), 1);
    assert.equal(preyMul(king, h), 1);
  }
  const glued = body(c, 'crow', 3);
  hit(c, glued, { ...payload(c, null, 'dandelion', 'seednet', 1, 'phys', true), splash: 1.6, airBurst: true, ground: 2 }, glued.x, glued.z);
  assert.equal(glued.flying, false);
  for (const h of hunts) assert.equal(preyMul(glued, h), h.mul);
  assert.equal(preyMul(glued, TOWERS.sling.branches.B.levels[0].hunt), 3.6);
  assert.equal(preyMul(glued, TOWERS.sling.levels[0].hunt), 1.9);
  // A ground-only hunt does not pick it up: the grounded crow is not a runner, armour or a swarm.
  for (const tags of [['runner'], ['armored'], ['swarm'], ['hidden'], ['rolling']]) assert.equal(huntable(glued, tags), false, tags[0]);
});

test('the 3.0.7 type bonuses leave the stage bosses alone, only the rapid sling keeps its old 2.4x on a flying boss', () => {
  const c = arena();
  const boss = (type, extra = {}) => ({ ...spawn(c, type, 'N', 1, false, 0), ...extra });
  const crowking = boss('crowking'), moleking = boss('moleking'), kingbeetle = boss('kingbeetle'), crow = body(c, 'crow'), mole = body(c, 'mole'), snail = body(c, 'snail');
  const hunt = (family, key, level = 0) => (key ? TOWERS[family].branches[key].levels[level] : TOWERS[family].levels[level]).hunt;
  assert.equal(preyMul(crowking, hunt('sling', 'B')), 2.4);
  assert.equal(preyMul(crow, hunt('sling', 'B')), 3.6);
  assert.equal(preyMul(crowking, hunt('sling')), 1);
  assert.equal(preyMul(crow, hunt('sling')), 1.9);
  assert.equal(preyMul(moleking, hunt('trap', 'B')), 1);
  assert.equal(preyMul(mole, hunt('trap', 'B')), 1.8);
  assert.equal(preyMul(kingbeetle, hunt('cannon', 'A')), 1);
  assert.equal(preyMul(snail, hunt('cannon', 'A')), 1.6);
  assert.equal(preyMul(spawn(c, 'mouse', 'N', 1, true, 5), hunt('sling', 'A')), 3, 'the sniper keeps its 3x on crowned elites and bosses');
  assert.equal(preyMul(kingbeetle, hunt('sling', 'A')), 3);
  assert.equal(preyMul(crow, null), 1);
});

test('the hive is no longer the answer to everything: venom shakes off runners, flyers, moles and healers', () => {
  const c = arena(), dtype = 'poison';
  const venom = type => strike(c, body(c, type), 100, dtype, { family: 'hive' }).dealt;
  const plain = venom('mouse');
  for (const type of ['weasel', 'crow', 'mole', 'hedgehog']) assert.ok(venom(type) <= 0.6 * plain + 1e-9, type);
  near(venom('ladybug'), 0.5 * plain);
  near(venom('beetle'), 1.2 * plain);
});

test('the pairing table is written from the numbers the sim uses', () => {
  // 3.4.0: 추락 (dandelion) and 허수아비 지킴 (scarecrow) follow; data.test reads their numbers.
  assert.deepEqual(SYNERGIES.map(s => s.id), ['shock', 'sting', 'flip', 'shatter', 'drop', 'ward']);
  for (const s of SYNERGIES) {
    assert.ok(s.name && s.text && s.text.endsWith('요.') && s.towers.every(t => t === '*' || TOWERS[t]), s.id);
    assert.ok(s.towers.some(t => t !== '*'), s.id);
  }
  const text = id => SYNERGIES.find(s => s.id === id).text;
  assert.ok(text('shock').includes(Math.round(SYNERGY.shock.elec * 100) + '%') && text('shock').includes(SYNERGY.shock.extraJumps + '번'));
  assert.ok(text('flip').includes(TOWERS.trap.branches.A.levels[0].bare + '초') && text('shatter').includes(Math.round(SYNERGY.shatter.blast * 100) + '%'));
  // Each pairing has the colour its hit numbers wear, and the numbers say its word.
  for (const id of ['shock', 'sting', 'flip', 'shatter']) assert.ok(NUMBER_STYLE[id], id);
  assert.equal(STATUS.wetShock, undefined, 'the wet bonus lives in SYNERGY.shock now');
});

test('pairs in the duel: the partner beside a tower really lifts what it deals', () => {
  // 3.4.0 drop: the storm deals nothing to crows alone, so its gain is over max(alone, 1) (pairGain).
  // 3.4.0 ward: the sniper beside a scarecrow Lv3 in the frost fox's standoff (the freeze it takes in the sniper's place).
  const need = { shock: 1.4, sting: 2, flip: 2.5, shatter: 1.4, melt: 1.2, push: 1.5, drop: 3, ward: 1.3 };
  const found = new Set();
  for (const [what, scenario, tower, partner] of PAIRS) {
    const key = what.startsWith('감전') ? 'shock' : what.startsWith('벌') ? 'sting' : what.startsWith('뒤집기') ? 'flip' : what.startsWith('녹이기') ? 'melt' :
      what.startsWith('밀치기') ? 'push' : what.startsWith('추락') ? 'drop' : what.startsWith('지킴') ? 'ward' : 'shatter';
    const r = pairGain(scenario, tower, partner, 25);
    assert.ok(r.gain >= need[key], what + ' ' + scenario + ' ×' + r.gain.toFixed(2));
    found.add(key);
  }
  assert.deepEqual([...found].sort(), Object.keys(need).sort());
});

// The role structure: who is best per 100 acorns against each animal type (tools/tower-duel.mjs).
const CHAMPIONS5 = { beetle: 'hive/queen', snail: 'cannon/mortar', hedgehog: 'shroom/storm', weasel: 'sling/rapid', elite: 'mirror/lens',
  crow: 'sling/rapid', swarm: 'fountain/freeze', boss: 'sling/sniper', mole: 'trap/carpet', healer: 'shroom/coil',
  // 3.4.0: the bat flock is the dandelion's (one puff bursting in the sky hits many).
  bats: 'dandelion/fluff' };
test('Lv5 duel: every animal type has its own best branch per acorn, no branch rules three, every family wins one', () => {
  // v34 balance: neutral rolls (★0, a neutral level roll), so no row passes on a lucky level-up roll.
  const rows = matrix(5, { seconds: 20, stars: 0 }), report = roleReport(rows);
  for (const [type, label] of Object.entries(CHAMPIONS5)) {
    assert.equal(report.columns[type].top[0].label, label, type + ' ' + JSON.stringify(report.columns[type].top));
    assert.ok(report.columns[type].margin >= 1.1, type + ' margin ×' + report.columns[type].margin.toFixed(2));
  }
  for (const [label, won] of Object.entries(report.wins)) assert.ok(won.length <= 2, label + ' wins ' + won);
  for (const [family, won] of Object.entries(report.familyWins)) assert.ok(won.length >= 1, family + ' wins nothing');
  // Every branch is poor somewhere (at most 30 % of the column's best) and good somewhere: first or within 30 % of the best in
  // a column, or a helper whose pairing lifts a partner (PAIRS).
  const helpers = new Set(PAIRS.map(([, , , partner]) => partner.family + '/' + TOWERS[partner.family].branches[partner.branch ?? 'A'].id));
  for (const r of rows) {
    assert.ok(report.weakAt[r.label].length >= 1, r.label + ' is never weak');
    assert.ok(helpers.has(r.label) || report.names.some(n => r.cells[n].per100 >= 0.7 * report.columns[n].best), r.label + ' is never near the best');
  }
  // The rapid sling is the answer to runners and flyers.
  assert.deepEqual(report.wins['sling/rapid'].sort(), ['crow', 'weasel']);
  // 3.4.0: the fluff wins the flock and no column of ground animals; the seednet is a helper (the 'drop' pair), not a column's winner.
  assert.deepEqual(report.wins['dandelion/fluff'], ['bats']);
  assert.deepEqual(report.wins['dandelion/seednet'], []);
  assert.ok(helpers.has('dandelion/seednet'));
});

test('Lv3 duel: the families split the animal types too', () => {
  const rows = matrix(3, { seconds: 20 }), report = roleReport(rows);
  const champion = { beetle: 'hive', snail: 'cannon', hedgehog: 'shroom', weasel: 'sling', elite: 'mirror', crow: 'sling', swarm: 'cannon', boss: 'mirror', mole: 'trap', healer: 'shroom',
    bats: 'dandelion' };
  for (const [type, label] of Object.entries(champion)) assert.equal(report.columns[type].top[0].label, label, type + ' ' + JSON.stringify(report.columns[type].top));
  for (const family of ['sling', 'cannon', 'hive', 'shroom', 'mirror', 'trap', 'dandelion']) assert.ok(report.familyWins[family].length >= 1, family);
  for (const [label, won] of Object.entries(report.wins)) assert.ok(won.length <= 2, label + ' wins ' + won);
});

// 3.4.0 the scarecrow's cap gate (tools/tower-duel.mjs --standoff): one decoy Lv5 beside a sniper must not lock a leader out, so every leader
// still stops the sniper at least once in each 30 s. The frost fox is the one exception: its freezes come 12 s apart and the decoy Lv5 lies
// 10.7 s (WARD.minStraw, within the lead's 8-12), so it always stands again in time; it would need 13.5.
// 3.4.0 review: also with stars (★3; ★5 and ★8 awaken 짚 분신), the chime, and both Lv4s (GATE_PARTNERS). Before, ★2 took the decoy's
// restraw under the boar's 9 s roars and ★3 locked out every leader but the bear; the chime Lv4 and Lv5 locked out the ant king and the
// hedgehog king unstarred. The 빠른 짚단 card only brings a scarecrow down to WARD.minStraw (star-traits.test), which is the A5 row.
test('the cap gate: beside one scarecrow, starred, awakened or not, every leader but the frost fox still stops the sniper in each 30 s', () => {
  for (const [label, partner, stars] of GATE_PARTNERS) {
    const passed = Object.keys(PAIR_SCENARIOS).filter(name => capGate(name, { partner, stars }).per.every(n => n >= 1));
    assert.deepEqual(passed, Object.keys(PAIR_SCENARIOS).filter(name => name !== 'fox'), label);
  }
});

// 3.5.0 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): the five guests answer with their own rules, never an archetype,
// so no hunt or pairing table lifts or cuts them; the 고라니's 30% is its gallop, not a matchup.
test('the five guests carry no threat tag and every damage type meets them at 1', () => {
  for (const id of GUESTS) {
    assert.deepEqual(threatsOf(id), [], id);
    for (const dtype of Object.keys(DAMAGE)) assert.equal(matchup(id, dtype), 1, id + ' ' + dtype);
  }
  assert.equal(matchup('waterDeer', 'blast'), 1);
});
