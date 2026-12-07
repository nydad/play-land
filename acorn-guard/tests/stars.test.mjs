import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { model } from '../src/sim/towers.js';
import { starPool, starBonus, spinStar } from '../src/sim/luck.js';
import { DT, LUCK, PAD, STAR, STATUS } from '../src/data/constants.js';
import { random } from '../src/sim/world.js';
import { TOWERS, TOWER_ORDER, levelCost } from '../src/data/towers.js';
import { starLine } from '../src/data/text.js';
import { forest } from '../src/sim/_fixtures/forest.js';
import { nextStepCost } from '../tools/fun-metrics.mjs';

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

test('reaching Lv5 spins once, then every star spins at its rising price beyond the fifth',()=>{
  const sim=game({stations:[['sling',1]]}), s=sim.state, [t]=s.towers;
  assert.equal(press(sim,0),undefined);
  assert.equal(press(sim,0),undefined);
  ok(sim,{type:'branch',plotId:t.plotId,branch:'A'});
  assert.equal(t.level,4);
  assert.ok(!sim.drainEvents().some(e=>e.type==='starRoll'));
  const fifth=press(sim,0);
  assert.deepEqual([fifth.star,fifth.cost,t.starUps.length,t.levelRoll.result],[0,levelCost('sling',5),0,fifth.result]);
  assert.ok(fifth.growth.after>fifth.growth.before);
  const prices=[660,780,930,1110,1320,1650,2063,2579,3224];
  for (const [i,cost] of prices.entries()) {
    const info=sim.towerInfo(t.id);
    assert.deepEqual([info.starCost,info.starMax],[cost,null]);
    const money=s.money,invested=t.invested;
    const roll=press(sim,0);
    assert.deepEqual([roll.cost,roll.star,roll.towerId,roll.reel],[cost,i+1,t.id,starPool('sling')]);
    assert.deepEqual(t.starUps.at(-1),{result:roll.result,jackpot:roll.jackpot});
    assert.equal(s.money,money-cost+roll.refund);
    assert.equal(t.invested,invested+cost-roll.refund);
    assert.ok(roll.growth.after>roll.growth.before);
    assert.equal(t.overdrive,0);
  }
  call(sim);
  const back=createSim({data:field(),save:sim.save()});
  assert.deepEqual(back.state.towers[0].levelRoll,t.levelRoll);
  assert.equal(back.towerInfo(t.id).starLevel,prices.length);
  assert.deepEqual(back.towerInfo(t.id).starBonus,sim.towerInfo(t.id).starBonus);
});

// 3.4.3 (owner: "난이도 증가에 비해서 초소 업그레이드 속도가 더 빠른느낌"): a story star past ★STAR.lateFrom steps by STAR.latePrice; the upgrade
// button and fun-metrics price it alike. The sling's ★10 is 4030 and its ★11 6045 (5038 before).
test('3.4.3 a story star past ★10 costs 1.5 times the one before; ★6-★10 keep 1.25', () => {
  assert.deepEqual([STAR.laterPrice, STAR.lateFrom, STAR.latePrice], [1.25, 10, 1.5]);
  for (const [bought, cost] of [[4, 1320], [5, 1650], [8, 3224], [9, 4030], [10, 6045], [11, 9068], [13, 20403]]) {
    const sim = game({ stations: [['sling', 5, 'A', Array(bought).fill('dmg')]] }), [t] = sim.state.towers;
    assert.equal(sim.towerInfo(t.id).starCost, cost, '★' + (bought + 1));
  }
});
// The same price in fun-metrics' mirror (nextStepCost) past ★10, where 3.4.3's step begins: one sling at each of ★9-★14.
test('3.4.3 fun-metrics prices a star past ★10 as the upgrade button does', () => {
  for (const bought of [8, 9, 10, 11, 13]) {
    const sim = game({ stations: [['sling', 5, 'A', Array(bought).fill('dmg')]] }), s = sim.state, [t] = s.towers;
    s.plots.forEach((p, i) => { if (i) p.open = false; });
    assert.equal(nextStepCost(s), sim.towerInfo(t.id).starDue, '★' + (bought + 1));
  }
});
// tools/fun-metrics.mjs '모든 터 다음 단계 가능 시간(%)': once every site is Lv5, a site's next step is its next star at the price the
// upgrade button shows (towerInfo().starDue), with the discount card, past the fifth star and less what the pad already holds.
test('fun-metrics prices a Lv5 site at the star the upgrade button shows', () => {
  const stations = [...TOWER_ORDER, 'sling'].map((family, i) => [family, 5, i % 2 ? 'B' : 'A', Array(i).fill('dmg')]);
  const sim = game({ stations, owned: [{ id: 'discount', stacks: 2 }] }), s = sim.state;
  s.plots[3].paid = 100;
  assert.ok(s.plots.every(p => !p.open || s.towers.some(t => t.plotId === p.id)));
  const dues = s.towers.map(t => sim.towerInfo(t.id).starDue);
  assert.ok(dues.every(due => due > 0));
  assert.equal(nextStepCost(s), dues.reduce((a, b) => a + b));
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
    return JSON.stringify(sim.state.towers[0].starUps);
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

test('legacy star strings retain their saved damage, rate, range, crit and refund values', () => {
  const rows = [[], ['dmg'], ['rate'], ['range'], ['crit'], ['refund'], ['dmg', 'dmg', 'rate']];
  const info = rows.map(ups=>{
    const sim=game({stations:[['sling',5,'A',ups]]});
    return sim.towerInfo(sim.state.towers[0].id);
  }), [base]=info;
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

test('v2.2 stars survive a save round-trip; bad star fields are refused; an older save without them still loads', () => {
  const sim = game({ stations: [['sling', 5, 'A'], ['fountain', 5, 'A']] });
  for (const i of [0, 0, 0, 1]) press(sim, i);
  call(sim);
  const save = JSON.parse(JSON.stringify(sim.save())), rows = save.checkpoints.wave.towers;
  assert.deepEqual(rows.map(r => r.starUps.length), [3, 1]);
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
    rows => { rows[0].starUps = Array(STAR.saveMax + 1).fill('dmg'); },   // exceeds save bound
    rows => { rows[0].level=4; rows[0].starUps=['dmg']; },                           // below Lv5
    rows => { rows[1].starUps = ['crit']; },                          // a fountain rolls slows, not crits
    rows => { rows[0].levelRoll = {result:'dmg',jackpot:3}; },
    rows => { rows[0].starUps = [{result:'refund',jackpot:true}]; },
    rows => { rows[0].starUps = 'dmg'; },
  ]) assert.throws(() => createSim({ save: broken(edit), data }), /badSave/);
  // A save written before v2.2 has no starUps: every tower starts with none and can buy its first star.
  const old = broken(rows => { for (const r of rows) delete r.starUps; });
  const loaded = createSim({ save: old, manualUpgrade: true, data });
  assert.ok(loaded.state.towers.every(t => Array.isArray(t.starUps) && t.starUps.length === 0));
  assert.equal(loaded.towerInfo(loaded.state.towers[0].id).starCost, starCost('sling', 1));
  assert.equal(press(loaded, 0).star, 1);
});

test('v2.2 with pad payment the pad pours acorns into the next star like a level, without charging for boost', () => {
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

test('v2.2 fountains roll slows instead of crits', () => {
  assert.deepEqual(starPool('fountain'), ['slow', 'rate', 'range', 'dmg', 'refund', STAR.traits.fountain]);
  for (const f of ['sling', 'cannon', 'hive', 'shroom', 'mirror', 'trap', 'dandelion']) {
    assert.deepEqual(starPool(f), [...STAR.pools.attack, STAR.traits[f]]);
  }
  // 3.4.0: the scarecrow is a 'guard' support: it rolls from the guard pool, never 'slow' (it slows nothing) and never 'crit'.
  assert.deepEqual(starPool('scarecrow'), ['rate', 'range', 'dmg', 'refund', 'strawCover']);
  for (let rng = 1; rng <= 3000; rng++) assert.notEqual(spinStar({ rng }, 'scarecrow').result, 'slow');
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

test('ordinary, refund, trait and jackpot grow the purchased tower and settle exactly one refund',()=>{
  for (const [family,metric] of [['sling','dmg'],['fountain','wetTime']]) {
    const seen=new Set();
    for (let rng=1;rng<=400 && seen.size<4;rng++) {
      const {sim,roll}=firstSpin(rng,family);
      const kind=roll.jackpot ? 'jackpot' : roll.result===STAR.traits[family] ? 'trait' :
        roll.result==='refund' ? 'refund' : 'ordinary';
      if (seen.has(kind)) continue;
      seen.add(kind);
      assert.equal(roll.growth.key,metric);
      assert.ok(roll.growth.after>roll.growth.before);
      assert.equal(sim.state.money,30000-roll.cost+roll.refund);
      assert.equal(roll.refund,roll.jackpot ? roll.cost : kind==='refund' ? Math.floor(roll.cost*0.6) : 0);
      if (kind==='refund') {
        // A refund pays part of that star's price back at once; the star still counts, and the tower sells for its share of what it now holds.
        const [t]=sim.state.towers, info=sim.towerInfo(t.id);
        assert.equal(roll.amount,roll.refund);
        assert.equal(t.invested,Array.from({length:5},(_,n)=>levelCost(family,n+1)).reduce((a,b)=>a+b)+roll.cost-roll.refund);
        assert.deepEqual([info.starLevel,info.starLine,info.starCost,info.sellValue],[1,'돌려받기 1번',starCost(family,2),Math.floor(0.7*t.invested)]);
      }
      if (roll.effect) {
        assert.ok(roll.effect.after>roll.effect.before);
        assert.equal(roll.amount,STAR.bonus[roll.result]*(roll.jackpot ? 3 : 1));
        assert.equal(sim.towerInfo(roll.towerId).starBonus[roll.result],roll.amount);
      }
      if (roll.jackpot) {
        call(sim);
        const save=sim.save(), cp=save.checkpoints.wave;
        const loaded=createSim({data:field(),save});
        assert.equal(loaded.state.money,cp.money);
        assert.ok(!loaded.drainEvents().some(e=>e.type==='starRoll'));
        assert.deepEqual(loaded.towerInfo(roll.towerId).starBonus,sim.towerInfo(roll.towerId).starBonus);
      }
    }
    assert.equal(seen.size,4,family);
  }
});

test('tower trait streak and first jackpot deadline survive a checkpoint, mid-wave resume and retry',()=>{
  // Pick a stream that starts with four ordinary symbols without the pity rule.
  let rng=0;
  for (;;rng++) {
    const c={rng};
    if (Array.from({length:4},()=>spinStar(c,'hive')).every(r=>!r.jackpot && r.result!==STAR.traits.hive)) break;
  }
  const sim=game({stations:[['hive',5,'A'],['sling',5,'A']],rng});
  for (let i=0;i<4;i++) press(sim,0);
  const streak=sim.state.run.starPity;
  assert.deepEqual([streak.jackpotIn,sim.state.towers[0].ordinary],[2,4]);
  call(sim);
  const resume=save=>createSim({data:field(),save:JSON.parse(JSON.stringify(save)),manualUpgrade:true});
  let back=resume(sim.save());
  back.state.phase='lost';
  ok(back,{type:'retry',from:'wave'});
  assert.equal(back.state.towers[0].ordinary,4);
  const trait=press(back,0);
  assert.equal(trait.result,STAR.traits.hive);
  assert.equal(trait.jackpot,false);
  assert.equal(back.state.run.starPity.jackpotIn,1);
  // Resume before a subsequent wave checkpoint and retry the saved wave.
  back=resume(back.save());
  back.state.phase='lost';
  ok(back,{type:'retry',from:'wave'});
  assert.deepEqual(back.state.run.starPity,{jackpotIn:1});
  const jackpot=press(back,1);
  assert.ok(jackpot.jackpot);
  assert.equal(jackpot.refund,jackpot.cost);
  back=resume(back.save());
  back.state.phase='lost';
  ok(back,{type:'retry',from:'wave'});
  assert.equal(back.state.run.starPity.jackpotIn,0);
  assert.equal(back.state.towers[0].starUps.length,5);
  assert.equal(back.state.towers[1].starUps.length,1);
  assert.ok(!back.drainEvents().some(e=>e.type==='starRoll'));
});

test('a simultaneous pity deadline triples the family trait and pays exactly the purchase cost',()=>{
  const src=game({stations:[['hive',5,'B']]});
  const save=src.save(), [tower]=src.state.towers;
  save.run.starPity={jackpotIn:1,streaks:[{id:tower.id,type:tower.type,plotId:tower.plotId,count:4}]};
  const sim=createSim({data:field(),save,manualUpgrade:true});
  ok(sim,{type:'skipIntro'});
  const roll=press(sim,0);
  assert.deepEqual([roll.jackpot,roll.result,roll.effect.after-roll.effect.before,sim.state.money],[true,'swarmSize',3,30000]);
  assert.deepEqual(sim.state.run.starPity,{jackpotIn:0});
  for (const corrupt of [
    p=>{p.jackpotIn=7;},p=>{p.jackpotIn=-1;},p=>{p.streaks[0].count=5;},
    p=>{p.streaks[0].id=-1;},p=>{p.streaks.push(p.streaks[0]);},
  ]) {
    const copy=structuredClone(save);
    corrupt(copy.run.starPity);
    assert.throws(()=>createSim({data:field(),save:copy}),/badSave/);
  }
});

test('legacy streaks migrate onto both matching tower checkpoints before an immediate second reload',()=>{
  const saved=game({stations:[['hive',5,'B']]}).save();
  saved.checkpoints.chapter=structuredClone(saved.checkpoints.wave);
  const [tower]=saved.checkpoints.wave.towers;
  saved.run.starPity={jackpotIn:6,streaks:[{id:tower.id,type:tower.type,plotId:tower.plotId,count:4}]};
  for(const from of ['wave','chapter']) {
    const migrated=createSim({data:field(),save:saved}).save();
    assert.equal(migrated.run.starPity.streaks,undefined);
    assert.equal(migrated.checkpoints[from].towers[0].ordinary,4);
    const sim=createSim({data:field(),save:migrated,manualUpgrade:true});
    sim.state.phase='lost'; ok(sim,{type:'retry',from});
    if(sim.state.phase==='chapterIntro') ok(sim,{type:'skipIntro'});
    assert.equal(press(sim,0).result,STAR.traits.hive);
  }
});

test('all bot profiles spend a surplus on the sixth star at a full-grown tower',()=>{
  // And on the first paid star of a fresh Lv5 tower (v2.2: the bots spend surplus acorns on a paid star).
  for(const ups of [[],Array(5).fill('range')]) for(const skill of ['normal','good','lazy']) {
    const sim=game({stations:[['sling',5,'B',ups]]});
    const bot=createBot(sim,{skill,seed:4});
    visit(sim,0);
    for(let i=0;i<5 && sim.state.towers[0].starUps.length===ups.length;i++) {
      bot.tick(3);
      sim.step(DT);
    }
    assert.equal(sim.state.towers[0].starUps.length,ups.length+1,skill+' star '+(ups.length+1));
    assert.ok(sim.drainEvents().some(e=>e.type==='starRoll' && e.star===ups.length+1));
  }
});

test('a restored unpaid Lv3 reservation can be previewed again and bought on either branch',()=>{
  const sim=game({stations:[['sling',3,'A']]});
  const [tower]=sim.state.towers;
  assert.equal(tower.branch,null);
  assert.deepEqual(sim.towerInfo(tower.id).branchChoice.map(row=>row.key),['A','B']);
  const plotId=visit(sim,0), due=sim.towerInfo(tower.id).due;
  sim.state.money=due;
  ok(sim,{type:'branch',plotId,branch:'B'});
  assert.deepEqual([tower.level,tower.branch,sim.state.money],[4,'B',0]);
});

test('selling a restored tower retires its streak on both retry points, including a replacement on the same pad',()=>{
  const sim=game({stations:[['sling',5,'B']]}), save=sim.save();
  save.run.starPity={jackpotIn:0};
  save.checkpoints.wave.towers[0].ordinary=3;
  let live=createSim({data:field(),save,manualUpgrade:true});
  ok(live,{type:'skipIntro'});
  press(live,0);
  const old=live.state.towers[0],p=old.plotId;
  live=createSim({data:field(),save:live.save(),manualUpgrade:true});
  if(live.state.phase==='chapterIntro') ok(live,{type:'skipIntro'});
  assert.equal(live.state.towers[0].ordinary,old.ordinary);
  visit(live,0); ok(live,{type:'sell',plotId:p});
  for(const from of ['chapter','wave']) {
    live.state.phase='lost'; ok(live,{type:'retry',from});
    if(live.state.phase==='chapterIntro') ok(live,{type:'skipIntro'});
    visit(live,0); assert.equal(live.state.towers.length,0);
    ok(live,{type:'build',family:'sling',plotId:p});
    assert.equal(live.state.towers[0].ordinary??0,0);
  }
});

// 3.4.0: a star's paid growth step shows what it grows for the tower's kind: an attack's damage, the fountain's wet time, and for
// the scarecrow (a 'guard' support) its rattle's damage. 3.4.0 review: the spec grew its restraw, which WARD.minStraw already holds at
// Lv5, so the line read "10.7 → 10.7"; and the 짚 울타리 trait shelters one more tower.
test('a scarecrow star grows its rattle, and its trait shelters one more tower', () => {
  const rolls = [];
  for (let rng = 1; rng <= 400 && rolls.length < 2; rng++) {
    const r = firstSpin(rng, 'scarecrow').roll;
    if (!r.jackpot && (rolls.length ? r.result === 'strawCover' : r.result !== 'refund' && r.result !== 'strawCover')) rolls.push(r);
  }
  assert.equal(rolls.length, 2);
  for (const roll of rolls) {
    assert.equal(roll.growth.key, 'dmg');
    assert.ok(Math.abs(roll.growth.after - roll.growth.before * STAR.growth) < 1e-9);
    assert.deepEqual(roll.reel, starPool('scarecrow'));
  }
  assert.deepEqual([rolls[1].effect.key, rolls[1].effect.after - rolls[1].effect.before], ['strawCover', 1]);
});

// 3.4.0: a bought star (별 강화) rolls for a lucky star (행운 별) like a level-up does, and the five-star cap holds.
test('3.4.0 a bought star rolls for a lucky star like a level-up, up to the cap', () => {
  const seedWhere = lucky => { for (let seed = 0; seed < 100000; seed++) { const r = { rng: seed }; if ((random(r) < LUCK.starChance) === lucky) return seed; } };
  for (const lucky of [true, false]) {
    const sim = game({ stations: [['sling', 5, 'A']], rng: seedWhere(lucky) }), [t] = sim.state.towers;
    assert.equal(t.stars, 0);
    const roll = press(sim, 0);
    assert.ok(roll && t.starUps.length === 1);
    assert.equal(t.stars, lucky ? 1 : 0);
  }
  const sim = game({ stations: [['sling', 5, 'A']], rng: seedWhere(true) }), [t] = sim.state.towers;
  t.stars = LUCK.maxStars;
  press(sim, 0);
  assert.equal(t.stars, LUCK.maxStars);
});
