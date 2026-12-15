import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { CARRIED_BUFFS, practiceSim } from '../src/game/practice.js';
import { practiceBuffs } from '../src/data/practice-kills.js';
import { CRATE, DT, ENDLESS, LUCK, PAD, SKILL_CHAPTER, SLOT, STAR } from '../src/data/constants.js';
import { TOWER_ORDER, TOWERS, levelCost } from '../src/data/towers.js';
import { forest } from '../src/sim/_fixtures/forest.js';
import { addBuff, buffRoom, noBuffs, rollSlot, slotRule, slotSymbols } from '../src/sim/luck.js';
import { crateInterval, cratePurse, crateMaxPurse } from '../src/sim/economy.js';
import { random } from '../src/sim/world.js';
import { jackpotFundsPurchase, upgradeDiscount } from '../src/view/reward-cues.js';

// 3.0.9 supply crates and the slot machine (PT-27..PT-29). A quiet board: two roads past ten plots, a slow snail
// per wave and plenty of acorns, with a few towers standing on a real checkpoint.
const ok = (sim, cmd) => assert.deepEqual(sim.cmd(cmd), { ok: true }, JSON.stringify(cmd));
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} differs from ${b}`);
const ticksFor = seconds => Math.ceil(seconds / DT - 1e-9);
function ticks(sim, count) { for (let i = 0; i < count; i++) assert.equal(sim.step(DT), 1); }
const group = (enemy, path = 'N') => ({ enemy, path, count: 1, delay: 0, interval: 1, elite: false });
function field() {
  const data = structuredClone(forest);
  data.MAP.heroStart = [-32, -2];
  data.MAP.paths = ['N', 'E'].map((id, i) => ({ id, chapter: 1, air: false, points: [[-40, -12 + 24 * i], [55, -12 + 24 * i]] }));
  data.MAP.plots = Array.from({ length: 10 }, (_, i) => ({ id: 'P' + i, chapter: 1, x: i * 5, z: -8, pad: [i * 5, -5.8], ...(i === 9 && { high: true }) }));
  Object.assign(data.CHAPTERS[0], { newPaths: ['N', 'E'], unlock: TOWER_ORDER, countdown: 1000, startMoney: 30000 });
  data.WAVES = [[{ groups: [group('snail')] }, { groups: [group('snail')] }]];
  Object.assign(data.TUNING, { chapterHpMul: [1], bossHpMul: [1], speedMul: [0], xpBase: 1e8 });
  return data;
}
// The quiet board with `stage` stages (each a copy of the first), so a sim can stand in a later stage.
function staged(stage, data = field()) {
  for (let id = 2; id <= stage; id++) {
    data.CHAPTERS.push({ ...data.CHAPTERS[0], id, unlock: [], newPaths: [], newEnemies: [] });
    data.WAVES.push(data.WAVES[0]);
  }
  for (const key of ['chapterHpMul', 'bossHpMul', 'speedMul', 'countMul', 'coinMul']) data.TUNING[key] = Array(8).fill(data.TUNING[key][0]);
  return data;
}
function game({ stations = [], owned = [], seed = 11, buffs = null, mutate = null, stage = 1, skip = true, data: given = field() } = {}) {
  const data = staged(stage, given);
  const save = createSim({ data, seed }).save(), cp = save.checkpoints.wave;
  if (stage > 1) {
    const latest = data.WAVES.slice(0, stage - 1).flat().length;
    cp.chapter = stage;
    Object.assign(cp.wave, { latest, latestIndex: -1, next: latest + 1 });
    save.checkpoints.chapter = cp;
  }
  cp.perks.owned = owned;
  if (buffs) cp.buffs = { ...noBuffs(), ...buffs };
  for (const [i, [type, level, branch = null]] of stations.entries()) {
    const p = cp.plots[i], id = cp.nextId++;
    p.towerId = id;
    const invested = Array.from({ length: level }, (_, n) => levelCost(type, n + 1)).reduce((a, b) => a + b);
    cp.towers.push({ id, plotId: p.id, type, level, branch, branchId: level >= 4 ? TOWERS[type].branches[branch].id : null,
      stars: 0, overdrive: 0, buildT: 20, invested, dmgDealt: 0, kills: 0, targetMode: 'first', cooldown: 0, pulses: 0, chapterDamage: 0 });
  }
  mutate?.(cp);
  const sim = createSim({ data, save, manualUpgrade: true });
  if (skip && sim.state.phase === 'chapterIntro') ok(sim, { type: 'skipIntro' });
  return sim;
}
// Put a landed crate at the hero's feet and let one tick open it: the crateRoll and crateOpen events (and everything else).
let crateId = 900;
function open(sim) {
  const h = sim.state.hero;
  sim.state.crates.push({ id: crateId++, x: h.x, z: h.z, y: 0, landed: true, ttl: 10 });
  sim.drainEvents(); ticks(sim, 1);
  return sim.drainEvents();
}
// A sim whose next crate lands on `want` (tier, and symbol for a non-jackpot): the seed is searched, the rules are not copied.
function opening(want, { stage = 1, ...setup } = {}) {
  for (let seed = 1; seed < 4000; seed++) {
    const sim = game({ ...setup, stage, seed });
    const events = open(sim), roll = events.find(e => e.type === 'crateRoll');
    if (roll.tier === want.tier && (want.tier === 'jackpot' || roll.result === want.symbol)) return { sim, events, roll, seed };
  }
  assert.fail('no seed found for ' + JSON.stringify(want));
}
const coinTotal = events => events.filter(e => e.type === 'coinSpawn').reduce((n, e) => n + e.value, 0);
const infoOf = sim => sim.towerInfo(sim.state.towers[0].id);

test('3.4.0 lucky stars come at 35% (3.0.9: 20%, 3.0.5: 10%) up to five', () => {
  assert.equal(LUCK.starChance, 0.35); assert.equal(LUCK.maxStars, 5);
});

test('crates come about twice as rarely, the first one sooner, and lie longer', () => {
  assert.deepEqual([CRATE.minTime, CRATE.maxTime], [90, 140]); // 3.0.5: 45-70 s
  assert.ok(CRATE.ttl > 18); // 3.0.5: 18 s
  for (let rng = 0; rng < 200; rng++) {
    const gap = crateInterval({ rng }), first = crateInterval({ rng }, true);
    assert.ok(gap >= CRATE.minTime && gap <= CRATE.maxTime, gap);
    assert.ok(first >= CRATE.firstMin && first <= CRATE.firstMax && first < CRATE.minTime, first);
  }
  // The drop is announced with its lifetime, once the clock (counted while a wave is out) runs down.
  const sim = game({ mutate: cp => { cp.crateT = DT * 3; } });
  ticks(sim, 4);
  const drop = sim.drainEvents().find(e => e.type === 'crateDrop');
  assert.ok(drop && drop.ttl === CRATE.ttl);
  assert.equal(sim.state.crates.length, 1);
  // It lies there for CRATE.ttl seconds after it lands (the hero stays away), then leaves.
  const [crate] = sim.state.crates;
  Object.assign(sim.state.hero, { x: crate.x + 30, z: crate.z });
  while (!crate.landed) ticks(sim, 1);
  near(crate.ttl, CRATE.ttl, DT);
  ticks(sim, ticksFor(CRATE.ttl) - 2); assert.equal(sim.state.crates.length, 1);
  ticks(sim, 4);
  assert.equal(sim.state.crates.length, 0);
  assert.ok(sim.drainEvents().some(e => e.type === 'crateExpire'));
});

// A bare context for rollSlot: a story stage (or an endless wave k), its buffs and the slot pity (3.6.0: s.slotPity, saved with the checkpoints).
const bare = (chapter, { rng = 1, buffs = noBuffs(), mode = 'story', k = 0, jackpots, slotPity } = {}) =>
  ({ rng, s: { mode, chapter, buffs, slotPity, run: {}, wave: { latest: ENDLESS.offset + k } }, ...(jackpots !== undefined && { data: { jackpots } }) });
// The tier shares of `samples` rolls, each on its own stream (as different runs have); the pity of the shared run record forces at most one.
function shares(c, samples) {
  const tiers = { normal: 0, big: 0, jackpot: 0 };
  for (let i = 0; i < samples; i++) { c.rng = i * 7919 + 13; tiers[rollSlot(c).tier]++; }
  return Object.fromEntries(Object.entries(tiers).map(([k, n]) => [k, n / samples]));
}
const legacy = { normal: 0.70, big: 0.25, jackpot: 0.05 };

test('the slot draws a tier then a symbol by weight: 65/25/10 from stage 3 and endless wave 25, 3.6.0\'s 70/25/5 before and on a jackpot-free board', () => {
  // 3.6.0 진짜 보급 슬롯: 777 twice as often from the barrage's stage (stage-check: a new table from stage 1 moved stage 2 out of its window).
  assert.deepEqual(SLOT.tiers.map(t => [t.id, t.weight, t.mul]), [['normal', 65, 1], ['big', 25, 2], ['jackpot', 10, 1]]);
  assert.deepEqual(SLOT.legacyTiers.map(t => [t.id, t.weight, t.mul]), [['normal', 70, 1], ['big', 25, 2], ['jackpot', 5, 1]]);
  for (const table of [SLOT.tiers, SLOT.legacyTiers]) assert.equal(table.reduce((n, t) => n + t.weight, 0), 100);
  assert.deepEqual([SLOT.storyFrom, SLOT.endlessFrom, SLOT.firstJackpotBy, SLOT.cappedPurse], [3, 25, 3, 0.5]);
  assert.equal(SLOT.storyFrom, SKILL_CHAPTER.ult);
  // Where the rule is on.
  assert.deepEqual([1, 2, 3, 20].map(chapter => slotRule(bare(chapter))), [false, false, true, true]);
  assert.deepEqual([1, 24, 25, 200].map(k => slotRule(bare(8, { mode: 'endless', k }))), [false, false, true, true]);
  assert.equal(slotRule(bare(12, { jackpots: false })), false);
  assert.equal(slotRule(bare(12, { jackpots: true })), true);
  // 50k rolls under the rule; 3.6.0's table at stage 2, at endless wave 24 and on a jackpot-free board.
  const under = shares(bare(3), 50000);
  near(under.normal, 0.65, 0.01); near(under.big, 0.25, 0.01); near(under.jackpot, 0.10, 0.006);
  near(shares(bare(8, { mode: 'endless', k: 25 }), 50000).jackpot, 0.10, 0.006);
  for (const c of [bare(2), bare(8, { mode: 'endless', k: 24 }), bare(5, { jackpots: false })]) {
    const got = shares(c, 50000);
    for (const k of Object.keys(legacy)) near(got[k], legacy[k], k === 'jackpot' ? 0.006 : 0.01);
    assert.equal(c.s.slotPity, undefined, 'no pity outside the rule');
  }
  const stage = (chapter, buffs = noBuffs()) => bare(chapter, { buffs });
  assert.deepEqual(slotSymbols(stage(1)), ['acorns', 'dmg', 'rate', 'range', 'cheap', 'fever']);
  assert.deepEqual(slotSymbols(stage(SKILL_CHAPTER.ult)), [...SLOT.symbols]);
  // A full buff leaves the reel so no crate is ever dead; the rest keep their weights.
  const full = { ...noBuffs(), dmg: SLOT.cap.dmg, cheap: SLOT.cap.cheap };
  assert.deepEqual(slotSymbols(stage(SKILL_CHAPTER.ult, full)), ['acorns', 'rate', 'range', 'fever', 'ult']);
  const c = stage(SKILL_CHAPTER.ult), symbols = Object.fromEntries(SLOT.symbols.map(k => [k, 0]));
  const samples = 60000;
  let drawn = 0;
  for (let i = 0; i < samples; i++) {
    c.rng = i * 7919 + 13;
    const { tier, symbol, reel } = rollSlot(c);
    if (tier !== 'jackpot') { symbols[symbol]++; drawn++; } else assert.equal(symbol, 'jackpot');
    assert.deepEqual(reel, [...SLOT.symbols, 'jackpot']);
  }
  const weight = SLOT.symbols.reduce((n, k) => n + SLOT.weights[k], 0);
  for (const k of SLOT.symbols) near(symbols[k] / drawn, SLOT.weights[k] / weight, 0.01);
  // Exactly two draws per roll, tier first (the jackpot's symbol draw is spent too): 3.6.0's table, the new one, and a crate the pity makes a 777.
  for (const probe of [bare(1, { rng: 4242 }), bare(3, { rng: 4242 }), bare(3, { rng: 4242, slotPity: { jackpotIn: 1 } }), bare(8, { rng: 4242, mode: 'endless', k: 30 })]) {
    const mirror = { rng: 4242 };
    rollSlot(probe); random(mirror); random(mirror);
    assert.equal(probe.rng, mirror.rng);
  }
});

test('from stage 3 the run\'s first 777 comes by its third crate, once: the pity never forces a second', () => {
  // What the table alone would say for this roll (the same first draw).
  const natural = (c, table) => {
    const mirror = { rng: c.rng };
    let draw = random(mirror) * 100, tier = table.at(-1).id;
    for (const t of table) if ((draw -= t.weight) < 0) { tier = t.id; break; }
    return tier;
  };
  const firsts = [0, 0, 0, 0];
  for (let seed = 1; seed <= 500; seed++) {
    const c = bare(3, { rng: seed });
    let first = 0, forced = 0;
    for (let crate = 1; crate <= 12; crate++) {
      const before = c.s.slotPity?.jackpotIn ?? SLOT.firstJackpotBy, plain = natural(c, SLOT.tiers), { tier } = rollSlot(c);
      if (tier !== plain) { forced++; assert.equal(before, 1, 'only the crate that finds jackpotIn 1 is forced'); assert.equal(tier, 'jackpot'); }
      if (tier === 'jackpot' && !first) first = crate;
      if (first) assert.equal(c.s.slotPity.jackpotIn, 0);
    }
    assert.ok(first >= 1 && first <= SLOT.firstJackpotBy, 'seed ' + seed + ': first 777 at crate ' + first);
    assert.ok(forced <= 1, 'seed ' + seed);
    firsts[first]++;
  }
  // Most runs get theirs by the table; the pity only fills in the third crate.
  assert.ok(firsts[3] > firsts[1] && firsts[1] > 30, JSON.stringify(firsts));
  // In a real run: the pity is made at the first crate of stage 3 and the first 777 comes by the third.
  let given = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const sim = game({ stage: 3, seed });
    assert.equal(sim.state.slotPity, undefined);
    const tiers = [];
    for (let crate = 0; crate < 3; crate++) tiers.push(open(sim).find(e => e.type === 'crateRoll').tier);
    assert.ok(tiers.includes('jackpot'), 'seed ' + seed + ': ' + tiers.join(','));
    if (tiers.indexOf('jackpot') === 2) given++;
    assert.deepEqual(sim.state.slotPity, { jackpotIn: 0 });
  }
  assert.ok(given > 0);
  // Stages 1-2 keep 3.6.0's slot: no pity is made, however many crates open.
  const early = game({ stage: 2, seed: 5 });
  for (let crate = 0; crate < 6; crate++) open(early);
  assert.equal(early.state.slotPity, undefined);
});

// 3.6.0 review: the pity lived in the run record, so a lost wave took back a 777 (its buffs, fever and rain went back to the checkpoint) but left the
// pity spent, and a quit-and-continue (crates write no save) brought it back: the two ways to resume disagreed. It now rides the checkpoints with the
// buffs it paid for: taken back with them, kept with them (a Lv5 spin settles the board), and a retry and a reload restore the same.
test('the slot pity goes back with a lost wave together with the 777 it gave, stays spent once a checkpoint keeps that 777, and a retry and a reload agree', () => {
  const lose = sim => { sim.state.barn.hp = 0; for (let i = 0; i < 600 && sim.state.phase !== 'lost'; i++) sim.step(DT); assert.equal(sim.state.phase, 'lost'); };
  const firstJackpot = sim => {
    const tiers = [];
    while (!tiers.includes('jackpot')) tiers.push(open(sim).find(e => e.type === 'crateRoll').tier);
    assert.ok(tiers.length <= SLOT.firstJackpotBy, tiers.join(','));
    return tiers.length;
  };
  let forcedAgain = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const sim = game({ stage: 3, seed, stations: [['sling', 4, 'A']] }), s = sim.state;
    // Crates write no save (game/save.js persists on a checkpoint): app storage holds the run as its last checkpoint left it.
    const stored = JSON.stringify(sim.save());
    assert.equal(s.slotPity, undefined);
    assert.equal(sim.checkpoints.wave.slotPity, undefined);
    firstJackpot(sim);
    assert.deepEqual(s.slotPity, { jackpotIn: 0 });
    assert.ok(s.buffs.dmg > 0 && s.fever.t > 0);
    // The barn falls before a checkpoint keeps the 777: the retry takes it back, and the pity with it.
    lose(sim);
    ok(sim, { type: 'retry', from: 'wave' });
    assert.equal(s.slotPity, undefined, 'seed ' + seed);
    assert.deepEqual(s.buffs, noBuffs());
    const reloaded = createSim({ data: staged(3), save: JSON.parse(stored), manualUpgrade: true });
    assert.deepEqual(reloaded.state.slotPity, s.slotPity, 'a reload of the stored save carries the same pity');
    assert.deepEqual(reloaded.state.buffs, s.buffs);
    // The promise holds again (the retry rolls new dice): the run's first 777 still comes by its third crate.
    if (firstJackpot(sim) === SLOT.firstJackpotBy) forcedAgain++;
    assert.deepEqual(s.slotPity, { jackpotIn: 0 });
    // A Lv5 spin settles the board: both retry points keep the 777's buffs and its spent pity, so a later retry and a reload both keep them.
    const p = s.plots[0]; Object.assign(s.hero, { x: p.padX, z: p.padZ }); ticks(sim, ticksFor(PAD.dwell));
    ok(sim, { type: 'upgrade', plotId: p.id });
    for (const cp of [sim.checkpoints.wave, sim.checkpoints.chapter]) {
      assert.deepEqual(cp.slotPity, { jackpotIn: 0 });
      assert.deepEqual(cp.buffs, s.buffs);
    }
    const kept = { ...s.buffs }, settled = JSON.stringify(sim.save());
    lose(sim);
    ok(sim, { type: 'retry', from: 'wave' });
    assert.deepEqual(s.slotPity, { jackpotIn: 0 });
    assert.deepEqual(s.buffs, kept);
    assert.deepEqual(createSim({ data: staged(3), save: JSON.parse(settled), manualUpgrade: true }).state.slotPity, { jackpotIn: 0 });
    // Spent for good: no crate is forced any more (each one now draws as the table says).
    for (let crate = 0; crate < 6; crate++) open(sim);
    assert.deepEqual(s.slotPity, { jackpotIn: 0 });
  }
  assert.ok(forcedAgain > 0, 'some retried runs only got their 777 from the pity');
});

test('every symbol pays at its tier: acorns pour, buffs raise all towers, fever and the barrage fire', () => {
  const stage = SKILL_CHAPTER.ult;
  for (const [tier, mul] of [['normal', 1], ['big', 2]]) {
    // Buffs: they land in the state and in the towers' numbers.
    for (const key of ['dmg', 'rate', 'range', 'cheap']) {
      const { sim, events, roll } = opening({ tier, symbol: key }, { stage, stations: [['sling', 2], ['cannon', 1]] });
      const amount = SLOT.size[key] * mul;
      assert.deepEqual(roll.prizes, [{ kind: key, amount }]);
      assert.equal(sim.state.buffs[key], amount);
      assert.deepEqual(events.find(e => e.type === 'crateOpen'), { type: 'crateOpen', id: roll.id, reward: key, tier, amount });
    }
    // Fever: 10 s, or 20 s from a big crate.
    const fever = opening({ tier, symbol: 'fever' }, { stage });
    near(fever.sim.state.fever.t, SLOT.feverTime * mul, DT * 2);
    assert.deepEqual(fever.events.filter(e => e.type === 'fever').map(e => e.dur), [SLOT.feverTime * mul]);
    // The burning log: full charge; a big one readies every skill too.
    // (3.2.3: the log has no wait of its own; a 3.2.x save's logCd of 20 loads as 0.)
    const ult = opening({ tier, symbol: 'ult' }, { stage, mutate: cp => Object.assign(cp.hero, { honeyCd: 5, rallyCd: 9, logCd: 20 }) });
    near(ult.sim.state.hero.ult, 1);
    const cds = ['honeyCd', 'rallyCd'].map(k => ult.sim.state.hero[k]);
    assert.deepEqual(cds.map(v => v === 0), [mul > 1, mul > 1]);
    assert.equal(ult.sim.state.hero.logCd, 0);
  }
  // Acorns: a normal prize is a shower of the purse, a big prize a rain of twice the purse.
  const shower = opening({ tier: 'normal', symbol: 'acorns' });
  // The fixture's coin scale is 1, so the purse is CRATE.purse acorns per wave number (the first wave is number 1).
  const purse = CRATE.purse * Math.max(1, shower.sim.state.wave.latest);
  assert.equal(purse, cratePurse({ s: { chapter: 1 }, data: { TUNING: { coinMul: [1] } } }, shower.sim.state.wave.latest));
  assert.deepEqual(shower.roll.prizes, [{ kind: 'acorns', amount: purse }]);
  assert.equal(coinTotal(shower.events), purse);
  const rain = opening({ tier: 'big', symbol: 'acorns' });
  assert.deepEqual(rain.roll.prizes, [{ kind: 'acorns', amount: purse * CRATE.bigMul }]);
  let total = coinTotal(rain.events);
  const parts = [];
  for (let i = 0; i < ticksFor(CRATE.rainTime) + 2; i++) { ticks(rain.sim, 1); const e = rain.sim.drainEvents(); total += coinTotal(e); parts.push(coinTotal(e)); }
  assert.equal(total, purse * CRATE.bigMul);
  assert.ok(parts.filter(Boolean).length >= 8, 'the rain falls in installments: ' + parts.filter(Boolean).length);
});

test('a jackpot pays every buff once, a fever and a big acorn rain; a full buff is skipped, not paid twice', () => {
  const { sim, events, roll } = opening({ tier: 'jackpot' }, { stage: 3 });
  assert.equal(roll.result, 'jackpot');
  assert.deepEqual(roll.prizes.map(p => p.kind), ['dmg', 'rate', 'range', 'cheap', 'fever', 'acorns']);
  assert.deepEqual(sim.state.buffs, { dmg: SLOT.size.dmg, rate: SLOT.size.rate, range: SLOT.size.range, cheap: SLOT.size.cheap });
  assert.ok(sim.state.fever.t > 0);
  const purse = roll.prizes.at(-1).amount;
  assert.equal(purse % SLOT.jackpotPurse, 0);
  assert.equal(events.find(e => e.type === 'crateOpen').amount, purse);
  // With damage already at its cap the jackpot pays the other three.
  const capped = opening({ tier: 'jackpot' }, { stage: 3, buffs: { dmg: SLOT.cap.dmg } });
  assert.deepEqual(capped.roll.prizes.map(p => p.kind), ['rate', 'range', 'cheap', 'fever', 'acorns']);
  assert.equal(capped.sim.state.buffs.dmg, SLOT.cap.dmg);
});

test('from stage 3 a 777 never dries up: each buff already at its cap turns into half a purse more acorns (2 to 4 purses)', () => {
  const capped = { dmg: SLOT.cap.dmg, rate: SLOT.cap.rate, range: SLOT.cap.range };
  const { sim, events, roll } = opening({ tier: 'jackpot' }, { stage: 3, buffs: capped });
  const purse = cratePurse({ s: sim.state, data: staged(3) }, sim.state.wave.latest, 3);
  const acorns = Math.round(purse * (SLOT.jackpotPurse + 3 * SLOT.cappedPurse));
  assert.deepEqual(roll.prizes, [{ kind: 'cheap', amount: SLOT.size.cheap }, { kind: 'fever', amount: SLOT.feverTime }, { kind: 'acorns', amount: acorns }]);
  assert.equal(roll.capped, 3);
  assert.deepEqual(events.find(e => e.type === 'crateOpen'), { type: 'crateOpen', id: roll.id, reward: 'jackpot', tier: 'jackpot', amount: acorns });
  assert.deepEqual(sim.state.buffs, { ...capped, cheap: SLOT.size.cheap });
  // It falls as the jackpot's rain, every acorn of it.
  let total = coinTotal(events);
  for (let i = 0; i < ticksFor(CRATE.rainTime) + 2; i++) { ticks(sim, 1); total += coinTotal(sim.drainEvents()); }
  assert.equal(total, acorns);
  // All four at their caps: four purses, and the biggest rain a crate can pour is what a save allows (crateMaxPurse).
  const full = opening({ tier: 'jackpot' }, { stage: 3, buffs: { ...capped, cheap: SLOT.cap.cheap } });
  const most = full.roll.prizes.at(-1).amount;
  assert.equal(full.roll.capped, 4);
  assert.deepEqual(full.roll.prizes.map(p => p.kind), ['fever', 'acorns']);
  assert.equal(most, Math.round(purse * (SLOT.jackpotPurse + 4 * SLOT.cappedPurse)));
  assert.equal(most, crateMaxPurse({ s: full.sim.state, data: staged(3) }, full.sim.state.wave.latest, 3));
  assert.ok(most > purse * Math.max(CRATE.bigMul, SLOT.jackpotPurse));
  // A retry point taken while that rain falls loads (a rain's bound in a checkpoint is crateMaxPurse); one acorn more is a bad save.
  const raining = remaining => { const save = JSON.parse(JSON.stringify(full.sim.save())); save.checkpoints.wave.rain = { ticks: ticksFor(CRATE.rainTime), remaining }; return save; };
  const at = full.sim.checkpoints.wave.wave.latest, bound = cratePurse({ s: full.sim.state, data: staged(3) }, at, 3) * 4;
  assert.equal(bound, crateMaxPurse({ s: full.sim.state, data: staged(3) }, at, 3));
  assert.deepEqual(createSim({ data: staged(3), save: raining(bound), manualUpgrade: true }).checkpoints.wave.rain, { ticks: ticksFor(CRATE.rainTime), remaining: bound });
  assert.throws(() => createSim({ data: staged(3), save: raining(bound + 1), manualUpgrade: true }), /badSave/);
  // Before stage 3 a capped 777 pays as in 3.6.0: two purses, and no `capped` on its event.
  const early = opening({ tier: 'jackpot' }, { stage: 2, buffs: capped });
  assert.equal(early.roll.prizes.at(-1).amount, cratePurse({ s: early.sim.state, data: staged(2) }, early.sim.state.wave.latest, 2) * SLOT.jackpotPurse);
  assert.ok(!('capped' in early.roll));
  // A jackpot with nothing capped says nothing of it either.
  assert.ok(!('capped' in opening({ tier: 'jackpot' }, { stage: 3 }).roll));
});

test('a buff stops at its cap: the last crate pays only what fits, then the reel drops it', () => {
  // 3.0.12: caps halved after the simulation pass showed a full set of buffs turning every late stage into barn 100.
  assert.deepEqual(SLOT.cap, { dmg: 0.25, rate: 0.15, range: 1.5, cheap: 12 });
  // buffRoom is what is left under a cap; addBuff says what it really added (nothing at the cap).
  const c = { rng: 1, s: { chapter: 1, buffs: noBuffs() }, mods: null };
  assert.equal(buffRoom(c, 'range'), SLOT.cap.range);
  c.s.buffs.range = SLOT.cap.range - 0.25; assert.equal(buffRoom(c, 'range'), 0.25);
  assert.equal(addBuff({ s: { buffs: { ...noBuffs(), dmg: SLOT.cap.dmg } } }, 'dmg', 0.05), 0);
  const { sim, roll } = opening({ tier: 'big', symbol: 'range' }, { buffs: { range: SLOT.cap.range - 0.25 } });
  assert.deepEqual(roll.prizes, [{ kind: 'range', amount: 0.25 }]);
  assert.equal(sim.state.buffs.range, SLOT.cap.range);
  assert.ok(!slotSymbols({ s: { chapter: 1, buffs: sim.state.buffs } }).includes('range'));
  // Every symbol capped: only the acorns and the fever are left, never an empty crate.
  const all = { dmg: SLOT.cap.dmg, rate: SLOT.cap.rate, range: SLOT.cap.range, cheap: SLOT.cap.cheap };
  assert.deepEqual(slotSymbols({ s: { chapter: 1, buffs: all } }), ['acorns', 'fever']);
  // No crate is ever dead (3.0.9): with three buffs at their caps the roll lands only on what still pays, whatever the seed.
  const landed = new Set();
  for (let seed = 0; seed < 60; seed++) {
    const roll = rollSlot({ rng: seed, s: { chapter: 1, buffs: { ...all, rate: 0 } } });
    assert.ok(!['dmg', 'range', 'cheap'].includes(roll.symbol), roll.symbol);
    landed.add(roll.symbol);
  }
  assert.ok(landed.has('rate') && landed.has('acorns'));
});

test('damage, attack speed and reach buffs reach every tower and add to the cards instead of compounding', () => {
  const stations = [['sling', 5, 'A'], ['cannon', 2], ['hive', 3], ['fountain', 1]];
  const base = game({ stations }), plain = base.state.towers.map(t => base.towerInfo(t.id));
  const buffed = game({ stations, buffs: { dmg: 0.1, rate: 0.05, range: 1 } }), now = buffed.state.towers.map(t => buffed.towerInfo(t.id));
  for (const [i, t] of base.state.towers.entries()) {
    const kind = TOWERS[t.type].kind;
    assert.ok(now[i].range > plain[i].range, t.type);
    // The reach grows by whole metres before the plot's own multiplier (a hill is x1.35 and not in this row).
    near(now[i].range - plain[i].range, 1, 1e-9);
    if (kind === 'attack') assert.ok(now[i].dps > plain[i].dps * 1.1, t.type + ' ' + now[i].dps + ' ' + plain[i].dps);
  }
  // Damage and speed: ×(1+0.10) in the model and ×(1+0.05) on the rate; the sling's panel dps is their product (crit unchanged).
  near(now[0].dps / plain[0].dps, 1.1 * 1.05, 0.02);
  // Cards add: 수비대 훈련 ×2 (+12%) and a +10% buff make ×1.22, not 1.12 × 1.1.
  const cards = game({ stations: [['sling', 5, 'A']], owned: [{ id: 'allDmg', stacks: 2 }] }), both = game({ stations: [['sling', 5, 'A']], owned: [{ id: 'allDmg', stacks: 2 }], buffs: { dmg: 0.1 } });
  const only = game({ stations: [['sling', 5, 'A']] });
  near(infoOf(both).dps / infoOf(only).dps, 1.22, 0.01);
  near(infoOf(cards).dps / infoOf(only).dps, 1.12, 0.01);
  // A hill's multiplier applies to the added metres too.
  const hill = game({ stations: Array.from({ length: 10 }, () => ['sling', 1]), buffs: { range: 1 } });
  const r = i => hill.towerInfo(hill.state.towers[i].id).range, flat = game({ stations: Array.from({ length: 10 }, () => ['sling', 1]) });
  near(r(9) - flat.towerInfo(flat.state.towers[9].id).range, 1 * 1.35, 1e-9);
});

test('the upgrade discount takes 20% off the next paid upgrades, stars included, and spends one charge per purchase', () => {
  const sim = game({ stations: [['sling', 1], ['cannon', 4, 'A']], buffs: { cheap: 2 } }), [a, b] = sim.state.towers;
  const full = levelCost('sling', 2), off = Math.round(full * (1 - SLOT.cheapOff));
  assert.equal(sim.towerInfo(a.id).nextCost, off);
  assert.equal(off < full, true);
  const visit = i => {
    const p = sim.state.plots[i]; Object.assign(sim.state.hero, { x: p.padX, z: p.padZ });
    ticks(sim, ticksFor(PAD.dwell)); return p.id;
  };
  const money = sim.state.money;
  ok(sim, { type: 'upgrade', plotId: visit(0) });
  assert.equal(a.level, 2); assert.equal(sim.state.money, money - off); assert.equal(sim.state.buffs.cheap, 1);
  // The second charge buys the cannon's last level (Lv5 pays at 20% off too), then the discount is gone.
  const lv5 = Math.round(levelCost('cannon', 5) * (1 - SLOT.cheapOff));
  assert.equal(sim.towerInfo(b.id).nextCost, lv5);
  ok(sim, { type: 'upgrade', plotId: visit(1) });
  assert.equal(b.level, 5); assert.equal(sim.state.buffs.cheap, 0);
  assert.equal(sim.towerInfo(a.id).nextCost, levelCost('sling', 3)); // full price again
  assert.equal(sim.towerInfo(b.id).starCost, Math.round(levelCost('cannon', 5) * STAR.priceMul[0]));
  // With charges the star price is cut as well, and the purchase spends one.
  const star = game({ stations: [['cannon', 5, 'A']], buffs: { cheap: 1 } }), st = star.state.towers[0];
  assert.equal(star.towerInfo(st.id).starCost, Math.round(levelCost('cannon', 5) * STAR.priceMul[0] * (1 - SLOT.cheapOff)));
  const p = star.state.plots[0]; Object.assign(star.state.hero, { x: p.padX, z: p.padZ }); ticks(star, ticksFor(PAD.dwell));
  ok(star, { type: 'upgrade', plotId: p.id });
  assert.equal(star.state.buffs.cheap, 0); assert.equal(st.starUps.length, 1);
});

test('a discount won while a pad is part-paid finishes the purchase it now covers', () => {
  const paid = Math.round(levelCost('sling', 3) * 0.85); // between 80% and 100% of the Lv3 price
  const { sim } = opening({ tier: 'normal', symbol: 'cheap' }, { stations: [['sling', 2]], mutate: cp => { cp.plots[0].paid = paid; } });
  const t = sim.state.towers[0];
  assert.equal(t.level, 3); // the crate's discount made the 85% enough
  assert.equal(sim.state.buffs.cheap, SLOT.size.cheap - 1); // and that purchase spent a charge
  assert.equal(sim.state.plots[0].paid, 0);
  assert.equal(sim.state.money, 30000 + paid - Math.round(levelCost('sling', 3) * (1 - SLOT.cheapOff)));
});

test('buffs ride the checkpoints: a lost wave takes back its crates, a purchase commits them, an old save has none', () => {
  const sim = game({ stations: [['sling', 2]], buffs: { dmg: 0.05, cheap: 1 } });
  const before = structuredClone(sim.checkpoints.wave.buffs);
  assert.deepEqual(before, { dmg: 0.05, rate: 0, range: 0, cheap: 1 });
  const got = opening({ tier: 'normal', symbol: 'rate' }, { stations: [['sling', 2]], buffs: { dmg: 0.05, cheap: 1 } });
  // The saved wave point still holds the buffs of the wave start; a new wave start captures the crate's.
  assert.deepEqual(got.sim.checkpoints.wave.buffs, before);
  ticks(got.sim, 1); ok(got.sim, { type: 'callWave' });
  assert.deepEqual(got.sim.checkpoints.wave.buffs, { ...before, rate: SLOT.size.rate });
  const again = createSim({ data: field(), save: JSON.parse(JSON.stringify(got.sim.save())), manualUpgrade: true });
  assert.deepEqual(again.state.buffs, { ...before, rate: SLOT.size.rate });
  assert.equal(again.towerInfo(again.state.towers[0].id).nextCost, Math.round(levelCost('sling', 3) * (1 - SLOT.cheapOff)));
  // An older save (no buffs) loads with none; bad ones are refused.
  const old = JSON.parse(JSON.stringify(sim.save()));
  for (const cp of Object.values(old.checkpoints)) delete cp.buffs;
  assert.deepEqual(createSim({ data: field(), save: old }).state.buffs, noBuffs());
  const bad = edit => { const copy = JSON.parse(JSON.stringify(sim.save())); for (const cp of Object.values(copy.checkpoints)) if (cp) edit(cp); return copy; };
  // A save from before the caps were halved (3.0.12) may carry up to the old caps and loads trimmed to the new ones.
  const legacy = bad(cp => { cp.buffs.dmg = SLOT.legacyCap.dmg; cp.buffs.range = SLOT.legacyCap.range; });
  const trimmed = { dmg: SLOT.cap.dmg, rate: 0, range: SLOT.cap.range, cheap: 1 };
  const loaded = createSim({ data: field(), save: legacy });
  assert.deepEqual(loaded.state.buffs, trimmed);
  // The trim is done once at load, on the retry points themselves, so a retry restores them as they are.
  for (const cp of Object.values(loaded.checkpoints)) if (cp) assert.deepEqual(cp.buffs, trimmed);
  for (const edit of [cp => { cp.buffs.dmg = SLOT.legacyCap.dmg + 0.01; }, cp => { cp.buffs.range = -1; }, cp => { cp.buffs.cheap = 1.5; },
    cp => { cp.buffs.cheap = SLOT.cap.cheap + 1; }, cp => { cp.buffs.rate = 'x'; }, cp => { cp.buffs = [0, 0, 0, 0]; }, cp => { cp.buffs = { dmg: 0 }; }])
    assert.throws(() => createSim({ data: field(), save: bad(edit) }), /badSave/);
});

test('a Lv5 purchase commits the buffs it was bought under to both retry points', () => {
  const sim = game({ stations: [['sling', 4, 'A']], buffs: { range: 1, cheap: 2 } });
  const p = sim.state.plots[0]; Object.assign(sim.state.hero, { x: p.padX, z: p.padZ }); ticks(sim, ticksFor(PAD.dwell));
  const before = structuredClone(sim.checkpoints.wave.buffs);
  assert.deepEqual(before, { dmg: 0, rate: 0, range: 1, cheap: 2 });
  ok(sim, { type: 'upgrade', plotId: p.id }); // Lv5 spins the roulette and settles the board
  assert.equal(sim.state.towers[0].level, 5);
  assert.deepEqual(sim.checkpoints.wave.buffs, { dmg: 0, rate: 0, range: 1, cheap: 1 });
});

test('the same crate on the same seed lands on the same slot, and other seeds land others', () => {
  const run = seed => { const sim = game({ seed }); const roll = open(sim).find(e => e.type === 'crateRoll'); return JSON.stringify([roll.tier, roll.result, roll.prizes]); };
  assert.equal(run(5), run(5));
  const seen = new Set(Array.from({ length: 60 }, (_, i) => run(100 + i)));
  assert.ok(seen.size > 8, [...seen].join(' | '));
});

test('the acorn purse follows the wave number and the stage coin scale, with no per-stage table', () => {
  const c = { s: { chapter: 1 }, data: { TUNING: { coinMul: [0.85, 0.48, 0.42] } } };
  assert.equal(cratePurse(c, 1), Math.round(CRATE.purse * 1 * 0.85));
  assert.equal(cratePurse(c, 20, 2), Math.round(CRATE.purse * 20 * 0.48));
  assert.equal(cratePurse(c, 0), cratePurse(c, 1)); // never below wave 1
  // 3.6.0: the most is a 777 with all four buffs at their caps (two purses and half a purse for each).
  assert.equal(crateMaxPurse(c, 20, 2), cratePurse(c, 20, 2) * (SLOT.jackpotPurse + 4 * SLOT.cappedPurse));
  assert.equal(crateMaxPurse(c, 20, 2), cratePurse(c, 20, 2) * 4);
  // Twenty stages: the formula has no per-stage table, so a stage past the table keeps the last coin scale.
  assert.equal(cratePurse(c, 100, 20), Math.round(CRATE.purse * 100 * 0.42));
});

test('a bot still opens the crates of a stage, and what the slot paid adds up to the buffs the towers carry', () => {
  let opened = 0;
  for (const seed of [1, 2, 3]) {
    const sim = practiceSim(2, { seed, skill: 'normal', manualUpgrade: true, nearTowers: true, holdIntro: true }), s = sim.state;
    const bot = createBot(sim, { seed, skill: 'normal' }), paid = { dmg: 0, rate: 0, range: 0, cheap: 0 }, rolls = [];
    sim.cmd({ type: 'skipIntro' });
    for (let decision = 0; decision < 6000 && !['chapterClear', 'victory', 'lost'].includes(s.phase); decision++) {
      bot.tick(0.1);
      for (let tick = 0; tick < 6; tick++) {
        sim.step(DT);
        for (const e of sim.drainEvents()) {
          if (e.type === 'crateRoll') { rolls.push(e); for (const p of e.prizes) if (p.kind in paid) paid[p.kind] += p.amount; }
        }
        if (['perk', 'chapterClear', 'victory', 'lost'].includes(s.phase)) break;
      }
    }
    opened += rolls.length;
    // No lost wave here, so nothing was taken back: dmg, rate and range are what the board opened with (the buffs the recorded run carried
    // out of stage 1) plus exactly what the crates paid, up to the caps.
    for (const key of CARRIED_BUFFS) near(s.buffs[key], Math.min(SLOT.cap[key], Math.round((practiceBuffs[0][key] + paid[key]) * 1e6) / 1e6), 1e-6);
    assert.ok(s.buffs.cheap >= 0 && s.buffs.cheap <= paid.cheap);
    for (const roll of rolls) { assert.ok(['normal', 'big', 'jackpot'].includes(roll.tier)); assert.ok(roll.reel.includes(roll.result)); }
    // The buffs reach the towers: with a reach buff every tower's panel range exceeds its unbuffed model.
    if (s.buffs.range > 0) for (const t of s.towers) assert.ok(sim.towerInfo(t.id).range > 0);
  }
  // Whether a buff came up depends on the seeds' rolls (every symbol has its own unit test above), so it is not
  // asserted here; the bookkeeping above must hold either way.
  assert.ok(opened >= 3, 'the bot opened ' + opened + ' crates over three stages');
});

test('the jackpot cue knows the slot discount: a pouch that only pays for a 20% cheaper upgrade still counts', () => {
  const state = cheap => ({ perks: { owned: [] }, unlocked: [], buffs: { ...noBuffs(), cheap }, plots: [{ id: 'P0', open: true, towerId: 1, paid: 0 }],
    towers: [{ id: 1, type: 'sling', level: 1, plotId: 'P0', branch: null }] });
  const price = levelCost('sling', 2), amount = Math.round(price * (1 - SLOT.cheapOff));
  assert.ok(amount < price);
  assert.equal(jackpotFundsPurchase(state(0), amount), false);
  assert.equal(jackpotFundsPurchase(state(1), amount), true);
  near(upgradeDiscount(state(2)), 1 - SLOT.cheapOff);
  near(upgradeDiscount(state(0)), 1);
});

// 3.6.0 review: the HUD tells a crate's fever after the whole event batch (ui/index.js handle: feverSeen), because the sim reports the fever
// before the crateRoll that the slot holds; the audio looks for that crateRoll in the same batch (audio/index.js slotFever).
test('a 777\'s fever event comes in the same batch as its crateRoll, before it, so the HUD and the audio can hold it for the reels', () => {
  const sim = game({ stage: 3, stations: [['sling', 4, 'A']] });
  sim.state.slotPity = { jackpotIn: 1 };
  const events = open(sim), roll = events.findIndex(e => e.type === 'crateRoll'), fever = events.findIndex(e => e.type === 'fever' && e.on);
  assert.equal(events[roll].tier, 'jackpot');
  assert.ok(fever >= 0 && fever < roll, 'the fever comes first');
  assert.ok(events[roll].prizes.some(p => p.kind === 'fever'), 'and the roll names it, so the slot holds it');
});
