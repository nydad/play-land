// v2.2 star upgrades (별 강화): after Lv5 the upgrade button buys ★1..★5, each spinning a roulette for that tower; after
// ★5 it buys the boost as before. Prices, the roulette's determinism and effects, refunds, the panel's fields, saves
// (with and without the new field), pad payment, trees and fountains, and the bots.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim, RULES_VERSION } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { model } from '../src/sim/towers.js';
import { starPool, starBonus } from '../src/sim/luck.js';
import { practiceSim } from '../src/game/practice.js';
import { DT, PAD, STAR, STATUS } from '../src/data/constants.js';
import { TOWERS, TOWER_ORDER, levelCost } from '../src/data/towers.js';
import { starLine } from '../src/data/text.js';
import { forest } from '../src/sim/_fixtures/forest.js';

const ok = (sim, cmd) => assert.deepEqual(sim.cmd(cmd), { ok: true }, JSON.stringify(cmd));
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} differs from ${b}`);
const ticksFor = seconds => Math.ceil(seconds / DT - 1e-9);
function ticks(sim, count) { for (let i = 0; i < count; i++) assert.equal(sim.step(DT), 1); }
const group = (enemy, path = 'N') => ({ enemy, path, count: 1, delay: 0, interval: 1, elite: false });
// Two straight roads past ten plots, every family unlocked, a slow snail per wave and plenty of acorns.
function field() {
  const data = structuredClone(forest);
  data.MAP.heroStart = [-32, -2];
  data.MAP.paths = ['N', 'E'].map((id, i) => ({ id, chapter: 1, air: false, points: [[-40, -12 + 24 * i], [55, -12 + 24 * i]] }));
  data.MAP.plots = Array.from({ length: 10 }, (_, i) => ({ id: 'P' + i, chapter: 1, x: i * 5, z: -8, pad: [i * 5, -5.8] }));
  Object.assign(data.CHAPTERS[0], { newPaths: ['N', 'E'], unlock: TOWER_ORDER, countdown: 1000, startMoney: 30000 });
  data.WAVES = [[{ groups: [group('snail')] }, { groups: [group('snail')] }]];
  Object.assign(data.TUNING, { chapterHpMul: [1], bossHpMul: [1], speedMul: [0], xpBase: 1e8 });
  return data;
}
// Towers stand on a real checkpoint (the restore path a player's towers take). A station is
// [family, level, branch, starUps]; purchases go through sim.cmd. manual: the game's upgrade button.
function game({ stations = [], owned = [], rng = null, manual = true, data = field() } = {}) {
  const save = createSim({ data, seed: 11 }).save(), cp = save.checkpoints.wave;
  cp.perks.owned = owned;
  if (rng !== null) cp.rng = rng;
  for (const [i, [type, level, branch = null, starUps]] of stations.entries()) {
    const p = cp.plots[i], id = cp.nextId++;
    p.towerId = id;
    const invested = Array.from({ length: level }, (_, n) => levelCost(type, n + 1)).reduce((a, b) => a + b);
    cp.towers.push({ id, plotId: p.id, type, level, branch, branchId: level >= 4 ? TOWERS[type].branches[branch].id : null,
      stars: 0, ...(starUps && { starUps }), overdrive: 0, buildT: 20, invested, dmgDealt: 0, kills: 0, targetMode: 'first',
      cooldown: 0, pulses: 0, chapterDamage: 0 });
  }
  const sim = createSim({ data, save, manualUpgrade: manual });
  if (sim.state.phase === 'chapterIntro') ok(sim, { type: 'skipIntro' });
  return sim;
}
function visit(sim, i) {
  const p = sim.state.plots[i];
  Object.assign(sim.state.hero, { x: p.padX, z: p.padZ });
  ticks(sim, ticksFor(PAD.dwell));
  assert.equal(sim.state.hero.padPlotId, p.id);
  return p.id;
}
// Press the upgrade button once at plot i: the starRoll event it made (if any).
function press(sim, i) {
  const plotId = visit(sim, i);
  sim.drainEvents();
  ok(sim, { type: 'upgrade', plotId });
  return sim.drainEvents().find(e => e.type === 'starRoll');
}
// Start the next wave now (one tick first: the call button lights up on the first tick of a wave).
function call(sim) { ticks(sim, 1); ok(sim, { type: 'callWave' }); }
const starCost = (family, k, discount = 1) => Math.round(levelCost(family, 5) * STAR.priceMul[k - 1] * discount);
// The first star result of a run whose RNG state is rng (towers and saves are otherwise the same).
function firstSpin(rng, family = 'cannon', branch = 'A') {
  const sim = game({ stations: [[family, 5, branch]], rng });
  return { sim, roll: press(sim, 0) };
}

test('v2.2 star upgrades: Lv5 buys ★1..★5 at rising prices, each one spin, then the boost as before', () => {
  assert.equal(RULES_VERSION, 12);
  const sim = game({ stations: [['sling', 5, 'A']] }), s = sim.state, [t] = s.towers;
  let info = sim.towerInfo(t.id);
  assert.deepEqual([info.starLevel, info.starMax, info.boostable, info.starLine], [0, STAR.max, false, '']);
  assert.deepEqual(info.starPool, ['dmg', 'rate', 'range', 'crit', 'refund', STAR.traits.sling]);
  // Below Lv5 there is no star to buy.
  const young = game({ stations: [['sling', 4, 'A']] });
  assert.deepEqual([young.towerInfo(young.state.towers[0].id).starCost, young.towerInfo(young.state.towers[0].id).starPool], [null, null]);
  const prices = [];
  for (let k = 1; k <= STAR.max; k++) {
    const cost = starCost('sling', k), money = s.money, invested = t.invested;
    assert.equal(sim.towerInfo(t.id).starCost, cost);
    assert.equal(sim.towerInfo(t.id).starDue, cost);
    prices.push(cost);
    const plotId = visit(sim, 0);
    sim.drainEvents();
    ok(sim, { type: 'upgrade', plotId });
    const events = sim.drainEvents(), roll = events.find(e => e.type === 'starRoll');
    assert.deepEqual(Object.keys(roll).sort(), ['amount', 'cost', 'jackpot', 'plotId', 'reel', 'result', 'star', 'towerId', 'type']);
    assert.deepEqual([roll.towerId, roll.plotId, roll.star, roll.cost], [t.id, plotId, k, cost]);
    assert.deepEqual(roll.reel, starPool('sling'));
    // A star is not a level: no upgrade event, no lucky-star roll.
    assert.ok(!events.some(e => e.type === 'upgrade' || e.type === 'luckyUpgrade'));
    const refund = roll.jackpot ? cost : roll.result === 'refund' ? Math.floor(cost * STAR.bonus.refund) : 0;
    assert.equal(roll.amount, roll.result === 'refund' ? refund : STAR.bonus[roll.result]);
    assert.equal(s.money, money - cost + refund);
    assert.equal(t.invested, invested + cost - refund);
    assert.deepEqual([t.level, t.starUps.length, t.starUps.at(-1)], [5, k, roll.result]);
    assert.equal(sim.towerInfo(t.id).boostable, k === STAR.max);
  }
  assert.ok(prices.every((p, i) => i === 0 || p > prices[i - 1]), 'prices rise: ' + prices);
  assert.deepEqual(prices, [300, 400, 500, 625, 750]);
  info = sim.towerInfo(t.id);
  assert.deepEqual([info.starLevel, info.starCost, info.starDue], [STAR.max, null, null]);
  // After ★5 the button sells 10 s of boost, as Lv5 did before.
  const money = s.money, plotId = visit(sim, 0);
  sim.drainEvents();
  ok(sim, { type: 'upgrade', plotId });
  const boost = sim.drainEvents().find(e => e.type === 'boost');
  assert.equal(t.overdrive, 10);
  assert.equal(s.money, money - boost.amount);
  assert.equal(boost.amount, Math.ceil(10 * info.boostCostPerSecond));
});

test('v2.2 a star needs its whole price; the upgrade discount card makes stars cheaper too', () => {
  const sim = game({ stations: [['cannon', 5, 'B']] }), s = sim.state, [t] = s.towers;
  s.money = starCost('cannon', 1) - 1;
  const plotId = visit(sim, 0);
  assert.deepEqual(sim.cmd({ type: 'upgrade', plotId }), { ok: false, reason: 'money' });
  assert.deepEqual([t.starUps.length, s.money], [0, starCost('cannon', 1) - 1]);
  const cheap = game({ stations: [['cannon', 5, 'B']], owned: [{ id: 'discount', stacks: 2 }] });
  const discount = 1 + 2 * (0.92 - 1);
  assert.equal(cheap.towerInfo(cheap.state.towers[0].id).starCost, starCost('cannon', 1, discount));
  assert.ok(starCost('cannon', 1, discount) < starCost('cannon', 1));
});

test('v2.2 the roulette rolls the run RNG: one save lands the same results, other seeds land others', () => {
  const spin = rng => {
    const sim = game({ stations: [['sling', 5, 'B']], rng });
    for (let k = 0; k < STAR.max; k++) press(sim, 0);
    return sim.state.towers[0].starUps.join();
  };
  assert.equal(spin(7), spin(7));
  const seen = new Set(Array.from({ length: 16 }, (_, i) => spin(1000 + 37 * i)));
  assert.ok(seen.size > 4, [...seen].join(' | '));
  // A reload of the same checkpoint spins the same.
  const sim = game({ stations: [['sling', 5, 'B']], rng: 99 });
  call(sim);
  const save = JSON.parse(JSON.stringify(sim.save()));
  const a = createSim({ save, manualUpgrade: true, data: field() }), b = createSim({ save, manualUpgrade: true, data: field() });
  for (const run of [a, b]) for (let k = 0; k < 3; k++) press(run, 0);
  assert.deepEqual(a.state.towers[0].starUps, b.state.towers[0].starUps);
});

test('v2.2 each result makes that tower stronger: damage, attack speed, range, crit; a refund changes no stat', () => {
  const rows = [[], ['dmg'], ['rate'], ['range'], ['crit'], ['refund'], ['dmg', 'dmg', 'rate']];
  const sim = game({ stations: rows.map(ups => ['sling', 5, 'A', ups]) });
  const info = sim.state.towers.map(t => sim.towerInfo(t.id)), [base] = info;
  const crit = STATUS.baseCrit + TOWERS.sling.branches.A.levels[1].crit;
  const ratio = i => info[i].dps / base.dps;
  near(ratio(1), 1 + STAR.bonus.dmg, 0.002);
  near(ratio(2), 1 + STAR.bonus.rate, 0.002);
  near(info[3].range, base.range * (1 + STAR.bonus.range));
  near(ratio(3), 1, 1e-9);
  near(ratio(4), (1 + crit + STAR.bonus.crit) / (1 + crit), 0.002);
  assert.deepEqual([info[5].dps, info[5].range], [base.dps, base.range]);
  near(ratio(6), (1 + 2 * STAR.bonus.dmg) * (1 + STAR.bonus.rate), 0.002);
  // The panel names them, added up per stat.
  assert.equal(info[6].starLine, '공격 +40% · 공격 속도 +15%');
  assert.equal(info[5].starLine, '돌려받기 1번');
  assert.deepEqual(info[6].starBonus, { ...starBonus([]), dmg: 2 * STAR.bonus.dmg, rate: STAR.bonus.rate });
  assert.deepEqual(info[6].starRolls, ['dmg', 'dmg', 'rate']);
  assert.equal(info[6].starLevel, 3);
  assert.equal(info[6].starCost, starCost('sling', 4));
  // Lucky stars (행운 별) and star damage add up: one lucky star and one damage star make ×1.35.
  const lucky = model({ mods: { all: {} } }, 'sling', 5, 'A', 1, 1, ['dmg']).dmg;
  near(lucky, model({ mods: { all: {} } }, 'sling', 5, 'A').dmg * 1.35, 1e-9);
  // The panel's line reads the same table.
  assert.equal(starLine({ ...starBonus([]), range: 0.2, crit: 0.1 }, 2), '사거리 +20% · 치명타 +10%p · 돌려받기 2번');
});

test('v2.2 a refund pays part of that star\'s price back at once; the star still counts', () => {
  let found = null;
  for (let rng = 1; rng < 400 && !found; rng++) {
    const { sim, roll } = firstSpin(rng);
    if (roll.result === 'refund' && !roll.jackpot) found = { sim, roll };
  }
  assert.ok(found, 'no refund in 400 seeds');
  const { sim, roll } = found, s = sim.state, [t] = s.towers;
  const cost = starCost('cannon', 1), refund = Math.floor(cost * STAR.bonus.refund);
  assert.equal(roll.amount, refund);
  const invested = Array.from({ length: 5 }, (_, n) => levelCost('cannon', n + 1)).reduce((a, b) => a + b);
  assert.equal(t.invested, invested + cost - refund);
  assert.equal(s.money, 30000 - cost + refund);
  const info = sim.towerInfo(t.id);
  assert.deepEqual([info.starLevel, info.starLine, info.starCost], [1, '돌려받기 1번', starCost('cannon', 2)]);
  assert.equal(info.sellValue, Math.floor(0.7 * t.invested));
});

test('v2.2 stars survive a save round-trip; bad star fields are refused; an older save without them still loads', () => {
  const sim = game({ stations: [['sling', 5, 'A'], ['tree', 5, 'B'], ['fountain', 5, 'A'], ['cannon', 4, 'A']] });
  for (const i of [0, 0, 0, 1, 2]) press(sim, i);
  call(sim);
  const save = JSON.parse(JSON.stringify(sim.save())), rows = save.checkpoints.wave.towers;
  assert.deepEqual(rows.map(r => r.starUps.length), [3, 1, 1, 0]);
  const data = field(), back = createSim({ save, manualUpgrade: true, data });
  for (const [i, t] of sim.state.towers.entries()) {
    const twin = back.state.towers[i], a = sim.towerInfo(t.id), b = back.towerInfo(twin.id);
    assert.deepEqual(twin.starUps, t.starUps);
    assert.deepEqual([b.dps, b.range, b.starLine, b.starCost, b.invested], [a.dps, a.range, a.starLine, a.starCost, a.invested]);
  }
  // The restored tower owns its list (a frozen checkpoint copy would refuse the next star).
  press(back, 0);
  assert.equal(back.state.towers[0].starUps.length, 4);
  const broken = edit => { const copy = structuredClone(save); edit(copy.checkpoints.wave.towers); return copy; };
  for (const edit of [
    rows => { rows[0].starUps = ['dmg', 'gold']; },                   // not a result
    rows => { rows[0].starUps = Array(STAR.max + 1).fill('dmg'); },   // more than five
    rows => { rows[3].starUps = ['dmg']; },                           // below Lv5
    rows => { rows[1].starUps = ['dmg']; },                           // a tree rolls yields, not damage
    rows => { rows[2].starUps = ['crit']; },                          // a fountain rolls slows, not crits
    rows => { rows[0].starUps = 'dmg'; },
  ]) assert.throws(() => createSim({ save: broken(edit), data }), /badSave/);
  // A save written before v2.2 has no starUps: every tower starts with none and can buy its first star.
  const old = broken(rows => { for (const r of rows) delete r.starUps; });
  const loaded = createSim({ save: old, manualUpgrade: true, data });
  assert.ok(loaded.state.towers.every(t => Array.isArray(t.starUps) && t.starUps.length === 0));
  assert.equal(loaded.towerInfo(loaded.state.towers[0].id).starCost, starCost('sling', 1));
  assert.equal(press(loaded, 0).star, 1);
});

test('v2.2 with pad payment the pad pours acorns into the next star like a level, then into the boost', () => {
  const sim = game({ stations: [['mirror', 5, 'A']], manual: false }), s = sim.state, [t] = s.towers;
  const cost = starCost('mirror', 1), money = s.money;
  visit(sim, 0);
  sim.drainEvents();
  let roll = null, pays = 0;
  for (let i = 0; i < 600 && !roll; i++) {
    ticks(sim, 1);
    for (const e of sim.drainEvents()) {
      if (e.type === 'pay') { pays++; assert.ok(e.progress > 0 && e.progress <= 1); }
      if (e.type === 'starRoll') roll = e;
    }
  }
  assert.ok(roll && pays > 1, 'the pad paid in steps and finished the star');
  const refund = roll.jackpot ? cost : roll.result === 'refund' ? Math.floor(cost * STAR.bonus.refund) : 0;
  assert.equal(s.money, money - cost + refund);
  assert.equal(s.plots[0].paid, 0);
  assert.equal(t.overdrive, 0);
});

test('v2.2 trees roll yields (or a refund) and stop at ★5; fountains roll slows instead of crits', () => {
  assert.deepEqual(starPool('tree'), ['yield', 'refund', STAR.traits.tree]);
  assert.deepEqual(starPool('fountain'), ['slow', 'rate', 'range', 'dmg', 'refund', STAR.traits.fountain]);
  for (const f of ['sling', 'cannon', 'hive', 'shroom', 'mirror', 'trap']) {
    assert.deepEqual(starPool(f), [...STAR.pools.attack, STAR.traits[f]]);
  }
  const sim = game({ stations: [['tree', 5, 'A'], ['tree', 5, 'A', ['yield']], ['tree', 5, 'A', Array(STAR.max).fill('yield')]] });
  const [plain, one, full] = sim.state.towers.map(t => sim.towerInfo(t.id));
  const yieldOf = ups => model({ mods: { all: {} } }, 'tree', 5, 'A', 0, 1, ups).yield;
  assert.equal(yieldOf(['yield']), Math.round(TOWERS.tree.branches.A.levels[1].yield * (1 + STAR.bonus.yield)));
  near(one.yieldPerWave / plain.yieldPerWave, yieldOf(['yield']) / yieldOf([]), 0.01);
  assert.equal(one.starLine, '수확 +25%');
  // A tree has no boost: at ★5 the button has nothing left to sell.
  assert.deepEqual([full.starCost, full.boostable], [null, false]);
  const plotId = visit(sim, 2);
  assert.deepEqual(sim.cmd({ type: 'upgrade', plotId }), { ok: false, reason: 'maxed' });
  const slow = ups => model({ mods: { all: {} } }, 'fountain', 5, 'A', 0, 1, ups).slow;
  near(slow(['slow', 'slow']), slow([]) + 2 * STAR.bonus.slow);
  assert.equal(slow(Array(STAR.max).fill('slow')), STATUS.maxSlow);
});

test('v2.2 a run that buys no star is untouched: refused presses and panel reads draw nothing and change nothing', () => {
  // Snails stand in the towers' reach, so crits and drops draw from the RNG all along.
  const data = () => {
    const d=field();
    d.MAP.paths[0].points[0]=[-2,-12];
    d.MAP.paths.push({id:'far',chapter:1,air:false,points:[[-40,12],[55,12]]});
    d.CHAPTERS[0].newPaths.push('far');
    d.WAVES[0][0].groups=[{...group('snail'),count:6,interval:0.4}];
    d.WAVES[0][1].groups=[group('snail','far')];
    return d;
  };
  const runs = [0, 1].map(() => game({ stations: [['mirror', 5, 'A'], ['cannon', 3]], rng: 5, data: data() }));
  const plotId = runs[1].state.plots[0].id;
  // Both stand at the Lv5 tower (their wallets held below the star's price); the second reads its panel and presses the
  // star button every tick.
  for (const sim of runs) visit(sim, 0);
  for (let i = 0; i < 900; i++) {
    for (const sim of runs) { ticks(sim, 1); sim.state.money = Math.min(sim.state.money, 100); }
    runs[1].towerInfo(runs[1].state.towers[0].id);
    assert.deepEqual(runs[1].cmd({ type: 'upgrade', plotId }), { ok: false, reason: 'money' });
  }
  assert.ok(runs[0].state.stats.kills > 0 || runs[0].state.stats.dmgDealt > 0, 'the towers fought');
  assert.equal(JSON.stringify(runs[1].state), JSON.stringify(runs[0].state));
  assert.ok(runs[1].state.towers.every(t => t.starUps.length === 0));
});

test('v2.2 bots: normal and good spend acorns beyond their next planned upgrade on stars; lazy never does', () => {
  // A chapter 1 opening with a deep wallet: the bots build, level up and star their attackers.
  const play = (skill, seconds, stop) => {
    const sim = practiceSim(1, { seed: 4, manualUpgrade: true }), s = sim.state, bot = createBot(sim, { skill, seed: 4 });
    s.money = 60000;
    let first = null;
    for (let i = 0; i < 6 * seconds && s.phase !== 'lost' && !(stop && first); i++) {
      bot.tick(1 / 6);
      for (let k = 0; k < 10; k++) sim.step(1 / 60);
      for (const e of sim.drainEvents()) if (e.type === 'starRoll' && !first) first = { e, money: s.money };
    }
    return { first, stars: s.towers.reduce((n, t) => n + t.starUps.length, 0) };
  };
  for (const skill of ['normal', 'good']) {
    const { first } = play(skill, 300, true);
    assert.ok(first, skill + ' bought no star');
    assert.notEqual(first.e.reel.join(), starPool('tree').join(), 'stars go to attackers');
  }
  assert.equal(play('lazy', 300, false).stars, 0);
});
