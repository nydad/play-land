// v2.0 regression tests: lane identities, surge waves, re-rolled retries, the overlap premium,
// ground-only lightning, tank and swarm matchups, lane-aware advice, endless replay and practice boards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim, RULES_VERSION } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { MAP } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { setOf } from '../src/data/late.js';
import { PERKS } from '../src/data/perks.js';
import { TUNING } from '../src/data/tuning.js';
import { ENEMIES, TIERS, TIER_TRAIT, tierOf, tierName } from '../src/data/enemies.js';
import { TOWERS, towerRoles } from '../src/data/towers.js';
import { COIN, DT, ENDLESS, FOOTPRINT, HIGH_GROUND, LOGROLL, MATCHUP, PAD, RALLY, SKILL_CHAPTER, WAVE } from '../src/data/constants.js';
import { initWorld, coverage } from '../src/sim/world.js';
import { spawn, moveEnemies, abilities, thresholds, releaseReinforcements } from '../src/sim/enemies.js';
import { hit, payload } from '../src/sim/combat.js';
import { deaths } from '../src/sim/economy.js';
import { refresh, perkCatalog } from '../src/sim/perks.js';
import { earlyBonus } from '../src/sim/waves.js';
import { retrySeed } from '../src/sim/checkpoint.js';
import { skyPlot } from '../src/sim/towers.js';
import { practiceSim } from '../src/game/practice.js';
import { recommendedBuild } from '../src/ui/counters.js';
import { airCoverage, scheduledCount } from '../tools/balance.mjs';

const ok = (sim, cmd) => assert.deepEqual(sim.cmd(cmd), { ok: true }, JSON.stringify(cmd));
const clone = value => JSON.parse(JSON.stringify(value));
function arena(chapter = 1) {
  const c = { data: { MAP, TUNING: { ...TUNING, chapterHpMul: CHAPTERS.map(()=>1), bossHpMul: CHAPTERS.map(()=>1), speedMul: CHAPTERS.map(()=>1) } },
    foot: MAP.footprint, rng: 1, nextId: 1, tick: 0, revision: 0, seen: new Set(), cards: perkCatalog(PERKS),
    mob: new WeakMap(), coinMem: new WeakMap(), shotMem: new WeakMap(), towerMem: new WeakMap(),
    events: [], deaths: [], killWindow: [], lastMultiKillTick: null, heroCooldown: 0,
    emit(type, fields) { this.events.push({ type, ...fields }); } };
  c.s = { t: 0, chapter, mode: 'story', difficulty: 'normal', run: { seenElite: true }, money: 0, wave: { latest: 1, hpMul: 1, running: [] },
    fever: { gauge: 0, t: 0 }, crates: [], hero: { x: 0, z: 12, level: 1, xp: 0, ult: 0, casting: 0, stage: 0, honeyCd: 0 },
    perks: { owned: [] }, bosses: [], towers: [], projectiles: [], coins: [], enemies: [], pools: [], unlocked: [], traps: [], openPaths: [],
    barn: { hp: 100, maxHp: 100 }, stats: { dmgDealt: 0, kills: 0, leaks: 0, chapterStats: { kills: 0, leaks: 0, dmgDealt: 0 } } };
  initWorld(c); refresh(c);
  for (let w = 1; w <= 60; w++) c.waveById.set(w, { alive: 0, mod: null });
  return c;
}
const strike = (c, e, dtype, dmg = 10) => { const before = e.hp; hit(c, e, payload(c, null, null, null, dmg, dtype, true), e.x, e.z); return before - e.hp; };

test('rules 14 refuse a rules-13 campaign', () => {
  assert.equal(RULES_VERSION,14);
  const save = createSim({ seed: 3 }).save();
  assert.throws(() => createSim({ save: { ...save, rules: 13 } }), /badSave/);
});

test('v2 matchups: ants resist pinecones, crowned elites and bosses take sunbeams and darts harder', () => {
  const c = arena();
  assert.equal(strike(c, spawn(c, 'ant', 'N', 1, false, 2), 'phys'), 10 * MATCHUP.swarm.phys);
  assert.equal(strike(c, spawn(c, 'mouse', 'N', 1, false, 3), 'beam'), 10);
  assert.equal(strike(c, spawn(c, 'mouse', 'N', 1, true, 4), 'beam'), 10 * MATCHUP.tank.beam);
  assert.equal(strike(c, spawn(c, 'mouse', 'N', 1, true, 5), 'pierce'), 10 * MATCHUP.tank.pierce);
  assert.equal(strike(c, spawn(c, 'mouse', 'N', 1, true, 6), 'elec'), 10);
});

test('v2 lightning runs through the ground: shrooms cannot hit the sky and say so', () => {
  assert.equal(TOWERS.shroom.air, false);
  for (const key of [null, 'A', 'B']) assert.ok(towerRoles('shroom', key ? 4 : 1, key).weak.includes('flying'));
  assert.ok(towerRoles('shroom').strong.includes('fast'));
  // The rapid sling stays weak to swarms (ants resist every pinecone).
  assert.ok(towerRoles('sling', 4, 'B').weak.includes('swarm'));
});

test('v2 surge: the preview names one ground lane, its groups pile up, the others thin, and reload agrees', () => {
  const save = clone(practiceSim(4, { seed: 3 }).save());
  for (const cp of [save.checkpoints.wave, save.checkpoints.chapter]) Object.assign(cp.wave, { nextMod: 'surge', nextChampions: [] });
  const sim = createSim({ save }), s = sim.state;
  const lane = s.wave.nextSurge, groups = WAVES[3][0].groups;
  assert.ok(s.openPaths.includes(lane), lane); // v2.1: crows fly the west road, a road like any other
  assert.deepEqual(s.wave.preview.filter(r => r.surge).map(r => r.pathId), [lane]);
  assert.equal(createSim({ save: clone(sim.save()) }).state.wave.nextSurge, lane);
  ok(sim, { type: 'callWave' });
  const spawned = {};
  for (let i = 0; i < 6000 && s.wave.running[0]?.spawning; i++) {
    sim.step(DT);
    for (const e of sim.drainEvents()) if (e.type === 'spawn' && e.origin === 'scheduled') {
      spawned[e.pathId] = (spawned[e.pathId] ?? 0) + 1;
    }
  }
  const expected={};
  for (const g of groups) {
    const air = MAP.paths.find(p => p.id === g.path).air;
    const mul = air || g.elite || !['ant','mouse'].includes(g.enemy) ? 1 : g.path === lane ? WAVE.surgeMul : WAVE.surgeRest;
    expected[g.path]=(expected[g.path]??0)+Math.max(1,Math.round(g.count*TUNING.countMul[3]*mul));
  }
  assert.deepEqual(spawned,expected);
  // Chapters before WAVE.surgeFrom never carry a surge.
  const early = clone(practiceSim(2, { seed: 3 }).save());
  early.checkpoints.wave.wave.nextMod = 'surge';
  assert.throws(() => createSim({ save: early }), /badSave/);
});

test('v2 retries roll the dice again from the same checkpoint', () => {
  assert.notEqual(retrySeed(12345, 1), 12345);
  assert.notEqual(retrySeed(12345, 1), retrySeed(12345, 2));
  assert.equal(retrySeed(12345, 2), retrySeed(12345, 2));
  assert.ok(retrySeed(0, 0) > 0);
});

test('v2 overlap call: animals still on the road raise the early-call bonus by overlapMul', () => {
  const sim = practiceSim(4, { seed: 7 }), s = sim.state;
  ok(sim, { type: 'ready' });
  for (let i = 0; i < 6000 && !s.wave.canCall; i++) {
    if (s.phase === 'perk') sim.cmd({ type: 'pickPerk', offerId: s.perks.offer.id, index: 0 });
    else sim.step(DT);
  }
  assert.ok(s.wave.callField > 0);
  assert.equal(s.wave.callBonus, Math.floor(earlyBonus(s.wave, s.wave.nextIn) * COIN.overlapMul));
});

test('endless opens with the story mice plus the four grown mouths’ forecast escorts', () => {
  const sim = createSim({ seed: 4, mode: 'endless' }), s = sim.state;
  const expected={};
  assert.equal(s.wave.preview.length,4);
  for (const row of s.wave.preview) {
    assert.deepEqual(row.escorts.map(g=>g.enemy),['ant','crow']);
    for (const g of row.escorts) expected[row.pathId+'/'+g.enemy]=g.count;
  }
  ok(sim, { type: 'skipIntro' }); ok(sim, { type: 'ready' });
  let mice = 0;
  const others={};
  for (let i = 0; i < 6000 && (s.wave.running[0]?.spawning ?? true); i++) {
    sim.step(DT);
    for (const e of sim.drainEvents()) if (e.type === 'spawn' && e.origin === 'scheduled') {
      if (e.enemy==='mouse') mice++;
      else { const key=e.pathId+'/'+e.enemy; others[key]=(others[key]??0)+1; }
    }
  }
  assert.deepEqual(others,expected);
  // Endless scales a story group to chapter 5 density and back (two roundings): within one mouse.
  assert.ok(Math.abs(mice - WAVES[0][0].groups.reduce((n,g)=>n+Math.round(g.count*TUNING.countMul[0]),0)) <= 1, String(mice));
});

test('the endless stage-five file previews and releases gliders alongside one escort pair per grown mouth',()=>{
  const save=createSim({mode:'endless',seed:11}).save(), cp=save.checkpoints.wave;
  const played=WAVES.slice(0,4).flat().length, latest=ENDLESS.offset+played;
  Object.assign(cp.wave,{latest,latestIndex:played-1,next:latest+1,nextMod:null,nextChampions:[]});
  cp.endless={wave:played,current:played};
  save.run.endlessBest=played;
  const sim=createSim({save});
  assert.ok(sim.state.wave.preview.some(r=>r.enemies.includes('glider') && r.threats.includes('flying')));
  assert.ok(sim.state.wave.preview.every(r=>r.escorts.length===2));
  ok(sim,{type:'callWave'});
  for(let i=0;i<60;i++) sim.step(DT);
  assert.ok(sim.drainEvents().some(e=>e.type==='spawn' && e.enemy==='glider'));
});

const file=(enemy,path,count=6)=>({enemy,path,count,delay:12,interval:0.5,elite:false});
function forecast(stage,...groups) {
  return {WAVES:WAVES.map((ws,i)=>i===stage-1 ? ws.map(()=>({groups})) : ws)};
}
// 3.4.0 opens every family at stage 1. The advice tests below compare the cards a stage used to open (the 3.3.0 gates), so they keep
// those gates on their own fixture (the sim still reads CHAPTERS[n].unlock).
const GATES_3_3=[['sling','cannon'],['trap','fountain'],['hive'],['shroom'],['mirror']];
const oldGates=data=>({...data,CHAPTERS:CHAPTERS.map((ch,i)=>({...ch,unlock:[...(GATES_3_3[i] ?? [])]}))});

test('v2 branch advice: a chapter 1 sling facing weasel files gets the rapid ribbon', () => {
  const sim = createSim({ seed: 1,data:forecast(1,file('weasel','N')) }), s = sim.state;
  ok(sim, { type: 'skipIntro' });
  const p = s.plots.find(x => x.id === 'N3');
  Object.assign(s.hero, { x: p.padX, z: p.padZ });
  for (let i = 0; i < 30; i++) sim.step(DT);
  ok(sim, { type: 'build', plotId: 'N3', family: 'sling' });
  s.towers[0].level = 3;
  const choice = sim.towerInfo(s.towers[0].id).branchChoice;
  assert.deepEqual(choice.filter(b => b.recommended).map(b => b.key), ['B']);
});

// With 0.5 s between bodies, the heavier flip can remove more health. Tightening
// the very same files brings enough targets inside each carpet pop to switch the ribbon.
// v3.0.7: the carpet hunts moles (x1.8), so a file with moles wants the carpet at any gap; the flip keeps armour.
test('trap branch advice follows the gap between animals on this plot', () => {
  for (const [chapter, plotId, key, gap, types] of [[2,'E1','A',0.5,['snail','weasel']],[2,'E1','B',0.06,['snail','weasel']],[2,'E1','B',0.5,['mole','weasel']],
      [4,'C2','B',0.5],[4,'C2','A',2.5]]) {
    const sim = practiceSim(chapter, { seed: 5, data:oldGates(chapter===2 ? forecast(2,...types.map(type=>({...file(type,'E'),interval:gap}))) : forecast(4,{...file('beetle','S'),interval:gap})) }), s = sim.state, p = s.plots.find(x => x.id === plotId);
    Object.assign(s.hero, { x: p.padX, z: p.padZ });
    for (let i = 0; i < 30; i++) sim.step(DT);
    ok(sim, { type: 'build', plotId, family: 'trap' });
    const t = s.towers.find(x => x.plotId === plotId);
    t.level = 3;
    assert.deepEqual(sim.towerInfo(t.id).branchChoice.filter(b => b.recommended).map(b => b.key), [key], plotId);
  }
  assert.deepEqual(towerRoles('trap', 4, 'A').weak, ['swarm', 'fast', 'flying']);
});

test('v2 plot fit: a lane whose moles already have a leaf trap discounts a second trap against its remaining hidden escorts', () => {
  const sim = practiceSim(2, { seed: 5 }), s = sim.state;
  const fit = (options, family) => options.find(o => o.family === family).fit;
  const before = fit(sim.buildOptions('H1'), 'trap');
  const p = s.plots.find(x => x.id === 'E1');
  Object.assign(s.hero, { x: p.padX, z: p.padZ });
  for (let i = 0; i < 30; i++) sim.step(DT);
  ok(sim, { type: 'build', plotId: 'E1', family: 'trap' });
  const options = sim.buildOptions('H1');
  assert.ok(fit(options, 'trap') < before, fit(options, 'trap') + ' < ' + before);
  // The production forecast includes the armoured mole king. A trap still helps
  // against its hidden escorts after one carpet, and a plain cannon has poor fit.
  assert.ok(fit(options,'trap')>fit(options,'cannon'));
});

test('v2.1 flyers that slip through point at an open pad beside their road, for an air attacker', () => {
  const c = arena(3), s = c.s;
  Object.assign(s, { t: 1, money: 500, unlocked: ['sling', 'cannon', 'hive'] });
  s.plots = MAP.plots.map(p => ({ id: p.id, chapter: p.chapter, x: p.x, z: p.z, padX: p.pad[0], padZ: p.pad[1], towerId: null, open: p.chapter <= 3 }));
  const west = skyPlot(c, 'W');
  assert.ok(west, west?.id);
  assert.ok(coverage(c.paths.get('W'), west.x, west.z, TOWERS.sling.levels[0].range + 0.5) >= 2);
  s.money = 0; // nothing affordable: no pad to point at
  assert.equal(skyPlot(c, 'W'), null);
  assert.equal(MAP.paths.some(p => p.air), false);
});

test('v2.2 chapter start: the hero waits where the new road meets the north road, off every pad', () => {
  // Stop at the first transition, with one seed and the actual opening economy.
  for (const skill of ['normal','good','lazy']) {
    const sim=createSim({seed:2,practice:true,manualUpgrade:true,nearTowers:true}), s=sim.state;
    const bot=createBot(sim,{skill,seed:2});
    for (let i=0;i<600/DT && s.chapter===1 && s.phase!=='lost';i++) {
      bot.tick(DT); sim.step(DT); sim.drainEvents();
    }
    assert.equal(s.chapter,2,skill);
    assert.deepEqual(s.towers.slice(0,3).map(t=>[t.plotId,t.type]),[['N3','sling'],['F1','cannon']]);
    assert.deepEqual([s.hero.x,s.hero.z],[3,-26]);
    assert.equal(s.hero.padPlotId,null);
  }
  for (const [chapter,junction] of [[3,[-6,-18]],[4,[14,-13]],[5,[-6,-18]]]) {
    const {hero}=practiceSim(chapter).state;
    assert.deepEqual([hero.x,hero.z],junction);
  }
});

test('v2 practice boards carry the average defence of the chapters before', () => {
  const sim = practiceSim(5, { seed: 1 }), towers = sim.state.towers;
  assert.equal(towers.length,8);
  assert.equal(towers.find(t => t.plotId === 'C1').type, 'shroom');
  assert.ok(towers.some(t=>t.level===5));
  assert.ok(towers.filter(t=>t.level===5).every(t=>t.levelRoll?.result));
  assert.ok(Object.values(sim.towerNeeds()).some(v => v > 0));
});

test('v2 a surge wave whose champion stands in the piled group reloads under its own run seed', () => {
  const save = clone(practiceSim(4, { seed: 9 }).save()), cp = save.checkpoints.wave;
  Object.assign(cp.wave, { latest: 22, latestIndex: 3, next: 23, nextMod: 'surge', nextChampions: [] });
  delete cp.buildLeft;
  const lane = createSim({ save: clone(save) }).state.wave.nextSurge;
  const groups = WAVES[3][4].groups, gi = groups.findIndex(g => g.path === lane && g.enemy !== 'ant');
  assert.ok(gi >= 0, lane);
  const piled = Math.round(groups[gi].count * TUNING.countMul[3] * (groups[gi].enemy==='mouse' ? WAVE.surgeMul : 1));
  cp.wave.nextChampions = [[gi, piled - 1]];
  // A fresh sim starts from another seed; validation must still use the saved run's seed.
  const loaded = createSim({ save: clone(save) });
  assert.deepEqual(loaded.state.wave.nextChampions, [[gi, piled - 1]]);
  cp.wave.nextChampions = [[gi, piled]];
  assert.throws(() => createSim({ save: clone(save) }), /badSave/);
});

test('v2 manual upgrades: standing spends nothing, the upgrade button buys the whole level at once', () => {
  const sim = createSim({ seed: 1, manualUpgrade: true }), s = sim.state;
  ok(sim, { type: 'skipIntro' });
  const p = s.plots.find(x => x.id === 'N3');
  Object.assign(s.hero, { x: p.padX, z: p.padZ });
  for (let i = 0; i < 30; i++) sim.step(DT);
  ok(sim, { type: 'build', plotId: 'N3', family: 'sling' });
  const wallet = s.money;
  for (let i = 0; i < 5 / DT; i++) sim.step(DT);
  assert.equal(s.towers[0].level, 1);
  assert.equal(s.money >= wallet, true);
  const cost = sim.towerInfo(s.towers[0].id).nextCost, before = s.money;
  ok(sim, { type: 'upgrade', plotId: 'N3' });
  assert.equal(s.towers[0].level, 2);
  assert.equal(s.money, before - cost);
  s.money = 0;
  assert.equal(sim.cmd({ type: 'upgrade', plotId: 'N3' }).reason, 'money');
});

test('v2 lane fit weighs HP by speed: chapter 2 weasel road no longer asks for cannons five to one', () => {
  // On an empty board (v2.2: the north road's rapid slings by the junction already answer the east runners on the
  // east road's last arm, so on the practice board the fit rightly leans to the cannon).
  const sim = practiceSim(2, { seed: 5,data:forecast(2,file('weasel','E',12),file('snail','E',1)) });
  sim.state.towers.length = 0;
  const options = sim.buildOptions('E1');
  const fit = family => options.find(o => o.family === family).fit;
  assert.ok(fit('sling') >= 0.9 * fit('cannon'), JSON.stringify([fit('sling'), fit('cannon')]));
});

test('v2 the armour line only shows while an armoured road has no armour answer', () => {
  const armoured = families => {
    const sim = createSim({ seed: 1 }), s = sim.state;
    ok(sim, { type: 'skipIntro' });
    s.money = 1000;
    for (const [plotId, family] of families) {
      const p = s.plots.find(x => x.id === plotId);
      Object.assign(s.hero, { x: p.padX, z: p.padZ });
      for (let i = 0; i < 30; i++) sim.step(DT);
      ok(sim, { type: 'build', plotId, family });
    }
    s.wave.preview = [{ pathId: 'N', air: false, enemies: ['snail'], traits: ['armored'], threats: ['armored'], champions: 0 }];
    return sim.todo().some(line => line.startsWith('단단한 적'));
  };
  assert.equal(armoured([['N3', 'sling']]), true);
  assert.equal(armoured([['N3', 'sling'], ['N2', 'cannon']]), false);
  // Two slings: the road is "calm" for the growth advice, but the snails still have no answer.
  assert.equal(armoured([['N3', 'sling'], ['N2', 'sling']]), true);
});

test('v2 resistances show: a cannon shell on a weasel flags the hit and says so once', () => {
  const c = arena();
  const shell = () => { const p = payload(c, null, 'cannon', null, 50, 'blast', false); p.by = 'tower'; return p; };
  const e = spawn(c, 'weasel', 'N', 1, false, 2);
  e.hp = e.maxHp = 1e6;
  hit(c, e, shell(), e.x, e.z);
  hit(c, e, shell(), e.x, e.z);
  assert.deepEqual(c.events.filter(v => v.type === 'resist').map(v => [v.family, v.enemy]), [['cannon', 'weasel']]);
  assert.ok(c.events.filter(v => v.type === 'hit').every(v => v.resist));
  const m = spawn(c, 'mouse', 'N', 1, false, 3);
  hit(c, m, shell(), m.x, m.z);
  assert.equal(c.events.filter(v => v.type === 'hit').at(-1).resist, false);
});

test('v2 branch specials: the rapid sling hunts runners and flyers, the hornet melts its target', () => {
  const c = arena();
  const dart = mul => { const p = payload(c, null, 'sling', 'rapid', 10, 'phys', true); p.hunt = { mul, tags: TOWERS.sling.branches.B.levels[0].hunt.tags }; return p; };
  const hp = e => { e.hp = e.maxHp = 1e6; return e; };
  const dealt = (e, p) => { const before = e.hp; hit(c, e, p, e.x, e.z); return before - e.hp; };
  assert.equal(dealt(hp(spawn(c, 'weasel', 'N', 1, false, 2)), dart(2)), 20);
  assert.equal(dealt(hp(spawn(c, 'mouse', 'N', 1, false, 3)), dart(2)), 10);
  const target = hp(spawn(c, 'mouse', 'N', 1, false, 4));
  const sting = payload(c, null, 'hive', 'hornet', 0, 'poison', true);
  Object.assign(sting, { poison: 1, poisonMax: 5, melt: 0.3 });
  hit(c, target, sting, target.x, target.z);
  assert.equal(dealt(target, payload(c, null, 'cannon', null, 10, 'elec', false)), 13);
  assert.equal(TOWERS.hive.branches.B.levels[1].melt, 0.4);   // v34 balance: 0.4 (was 0.3)
  assert.ok(TOWERS.sling.branches.B.levels.every(l => l.hunt.mul === 3.6 && l.hunt.tags.join() === 'runner,flying'));
  // The rolling hedgehog is the thunder mushroom's prey, not the rapid sling's.
  const rolled = hp(spawn(c, 'hedgehog', 'N', 1, false, 8));
  assert.equal(dealt(rolled, dart(3)), dealt(hp(spawn(c, 'hedgehog', 'N', 1, false, 9)), dart(1)));
  // The sniper hunts crowned elites, bosses and armour.
  const bolt = () => { const p = payload(c, null, 'sling', 'sniper', 10, 'pierce', true); p.hunt = TOWERS.sling.branches.A.levels[1].hunt; return p; };
  const elite = hp(spawn(c, 'mouse', 'N', 1, true, 5)), plain = hp(spawn(c, 'mouse', 'N', 1, false, 6));
  assert.equal(dealt(elite, bolt()), 10 * 3 * MATCHUP.tank.pierce);
  assert.equal(dealt(plain, bolt()), 10);
  // A caterpillar walks: its butterflies are sky prey, it is not yet.
  const crawler = hp(spawn(c, 'caterpillar', 'N', 1, false, 7));
  assert.equal(dealt(crawler, dart(2)), dealt(crawler, dart(1)));
});

test('v2 the plague card spreads the hornet melt along with its shred', () => {
  const c = arena();
  c.special.plague = 1;
  const host = spawn(c, 'mouse', 'N', 1, false, 2), other = spawn(c, 'mouse', 'N', 1, false, 2.2);
  other.hp = other.maxHp = 1e6;
  const sting = payload(c, null, 'hive', 'hornet', 0, 'poison', true);
  Object.assign(sting, { poison: 1, poisonMax: 5, shred: 2, melt: 0.3 });
  hit(c, host, sting, host.x, host.z);
  // A lethal sting puts the host on the death list the way combat does.
  hit(c, host, payload(c, null, 'cannon', null, 1e6, 'blast', false), host.x, host.z);
  deaths(c);
  const pool = c.mob.get(other).pool;
  assert.ok(other.poison > 0);
  assert.deepEqual([pool.shred, pool.melt], [2, 0.3]);
});

test('an unaffordable branch keeps both previews open and an affordable tap buys the chosen Lv4', () => {
  const sim = createSim({ seed: 1, manualUpgrade: true }), s = sim.state;
  ok(sim, { type: 'skipIntro' });
  const p = s.plots.find(x => x.id === 'N3');
  Object.assign(s.hero, { x: p.padX, z: p.padZ });
  for (let i = 0; i < 30; i++) sim.step(DT);
  s.money = 5000;
  ok(sim, { type: 'build', plotId: 'N3', family: 'cannon' });
  ok(sim, { type: 'upgrade', plotId: 'N3' });
  ok(sim, { type: 'upgrade', plotId: 'N3' });
  const t = s.towers[0];
  assert.equal(t.level, 3);
  s.money = 10;
  assert.deepEqual(sim.cmd({ type: 'branch', plotId: 'N3', branch: 'B' }), {ok:false,reason:'money'});
  let info = sim.towerInfo(t.id);
  assert.deepEqual([t.level,t.branch,s.money], [3,null,10]);
  assert.deepEqual(info.branchChoice.map(row=>row.key), ['A','B']);
  assert.equal(info.pendingBranch, null);
  assert.ok(info.nextCost > 0 && info.due > s.money);
  s.money = info.due;
  ok(sim, { type: 'branch', plotId: 'N3', branch: 'A' });
  info = sim.towerInfo(t.id);
  assert.deepEqual([t.level, t.branchId, info.pendingBranch,s.money], [4, 'mortar', null,0]);
});

test('v2.1 high ground: a tower on a hill plot reaches HIGH_GROUND.range times as far and watches two roads', () => {
  const sim = practiceSim(2, { seed: 4, manualUpgrade: true }), s = sim.state;
  const stand = id => { const p = s.plots.find(x => x.id === id); Object.assign(s.hero, { x: p.padX, z: p.padZ }); for (let i = 0; i < 30; i++) sim.step(DT); };
  s.money = 5000;
  for (const t of [...s.towers]) if (['H1', 'E1'].includes(t.plotId)) { stand(t.plotId); ok(sim, { type: 'sell', plotId: t.plotId }); }
  assert.ok(s.plots.find(p => p.id === 'H1').high);
  stand('H1'); ok(sim, { type: 'build', plotId: 'H1', family: 'sling' });
  stand('E1'); ok(sim, { type: 'build', plotId: 'E1', family: 'sling' });
  for (let i = 0; i < 5; i++) sim.step(DT);
  const hill = s.towers.find(t => t.plotId === 'H1'), flat = s.towers.find(t => t.plotId === 'E1');
  assert.ok(Math.abs(hill.range - flat.range * HIGH_GROUND.range) < 1e-9);
  const card = sim.buildOptions('H3').find(o => o.family === 'sling');
  assert.equal(card.high, true);
  // Lv5 sniper on H1: the north and the east road both.
  stand('H1');
  for (let i = 0; i < 2; i++) ok(sim, { type: 'upgrade', plotId: 'H1' });
  ok(sim, { type: 'branch', plotId: 'H1', branch: 'A' });
  ok(sim, { type: 'upgrade', plotId: 'H1' });
  for (let i = 0; i < 5; i++) sim.step(DT);
  const info = sim.towerInfo(hill.id);
  assert.deepEqual([info.high, hill.level, info.lanes.includes('N'), info.lanes.includes('E')], [true, 5, true, true]);
});

test('v2.1 tiers: a species that returns in a later chapter is recoloured, tougher, faster and worth more', () => {
  assert.deepEqual([tierOf('mouse', 1), tierOf('mouse', 2), tierOf('mole', 2), tierOf('mouse', 5), tierOf('boar', 5)], [0, 1, 0, 4, 0]);
  assert.deepEqual([tierName('mouse', 1), tierName('mouse', 2), tierName('beetle', 5)], ['들쥐', '붉은 들쥐', '붉은 장수풍뎅이']);
  const c = arena(2);
  const mouse = spawn(c, 'mouse', 'N', 1, false, 2), mole = spawn(c, 'mole', 'N', 1, false, 2);
  assert.deepEqual([mouse.tier, mole.tier], [1, 0]);
  assert.ok(Math.abs(mouse.maxHp - Math.min(ENEMIES.mouse.hp * TIERS[1].hp,16*1.45)) < 1e-9);
  assert.ok(Math.abs(mole.maxHp - ENEMIES.mole.hp) < 1e-9);
  // Each colour is tougher than the one before up to black; the two late colours (v3.1.6) keep black's health and add a trait instead.
  assert.ok(TIERS.every((t, i) => !i || (t.prefix && t.tint !== 0xffffff && (i <= 4 ? t.hp > TIERS[i - 1].hp : t.hp === TIERS[4].hp))));
});

test('3.2.3 rally horn: no button; the gauge fills over the cooldown and the horn sounds by itself when animals come near the hero; stunned towers wake', () => {
  const sim = practiceSim(2, { seed: 4, manualUpgrade: true }), s = sim.state;
  if (s.phase === 'chapterIntro') ok(sim, { type: 'skipIntro' });
  assert.equal(s.phase, 'build');
  // The old button is refused in words, whatever the phase; the old log button too.
  assert.deepEqual(sim.cmd({ type: 'rally' }), { ok: false, reason: 'auto' });
  assert.deepEqual(sim.cmd({ type: 'logRoll' }), { ok: false, reason: 'retired' });
  ok(sim, { type: 'callWave' });
  s.towers[0].stunned = 5;
  s.towers[1].disabled = 5;
  sim.drainEvents();
  // Full gauge, a wave running, but nobody near the hero: it stays quiet.
  Object.assign(s.hero, { x: 40, z: 40 });
  for (let i = 0; i < 90; i++) sim.step(DT);
  assert.equal(sim.drainEvents().some(e => e.type === 'rally'), false);
  assert.equal(s.hero.rallyCd, 0);
  // RALLY.minFoes animals within RALLY.reach m of the hero: it sounds (at most a tenth of a second later), wakes the towers and starts to fill again.
  for (let i = 0; i < 40 / DT && s.enemies.length < RALLY.minFoes; i++) sim.step(DT);
  assert.ok(s.enemies.length >= RALLY.minFoes);
  sim.drainEvents();
  const lead = s.enemies[0];
  Object.assign(s.hero, { x: lead.x, z: lead.z });
  for (let i = 0; i < 10; i++) sim.step(DT);
  const events = sim.drainEvents();
  assert.equal(events.filter(e => e.type === 'wake' && e.what === 'rally').length, 2);
  const sound = events.find(e => e.type === 'rally');
  assert.deepEqual(sound, { type: 'rally', time: RALLY.time, woke: 2 });
  assert.ok(s.towers.every(t => !t.stunned && !t.disabled));
  assert.ok(Math.abs(s.hero.rallyT - RALLY.time) <= 10 * DT + 1e-9 && s.hero.rallyCd > RALLY.cooldown - 10 * DT - 1e-9);
  assert.equal(s.hero.rallyCdMax, RALLY.cooldown);
  // It does not sound again while it fills; when the buff ends the gauge is part full.
  for (let i = 0; i < Math.round((RALLY.time + 0.5) / DT); i++) sim.step(DT);
  assert.equal(s.hero.rallyT, 0);
  assert.ok(s.hero.rallyCd > 0 && s.hero.rallyCd < RALLY.cooldown - RALLY.time);
  assert.equal(sim.drainEvents().some(e => e.type === 'rally'), false);
});

test('v2.1 tempo: TUNING.tempo plays a wave schedule (delays and gaps) in that share of its authored time', () => {
  const spawnTimes = tempo => {
    const data = { TUNING: { ...TUNING, countMul: [1, 1, 1, 1, 1], intervalMul: [1, 1, 1, 1, 1], tempo: tempo && [tempo, 1, 1, 1, 1] },
      WAVES: [[{ groups: [{ enemy: 'mouse', count: 3, interval: 2, path: 'N', delay: 4, elite: false }] }], ...WAVES.slice(1)] };
    if (!tempo) delete data.TUNING.tempo;
    const sim = createSim({ data, seed: 1 }), times = [];
    ok(sim, { type: 'skipIntro' });
    for (let i = 0; i < 12 / DT; i++) { sim.step(DT); for (const e of sim.drainEvents()) if (e.type === 'spawn' && e.enemy === 'mouse') times.push(Math.round(sim.state.t * 10) / 10); }
    return times.map(t => Math.round((t - times[0]) * 10) / 10);
  };
  assert.deepEqual(spawnTimes(null), [0, 2, 4]);
  assert.deepEqual(spawnTimes(0.5), [0, 1, 2]);
  assert.ok(TUNING.tempo.every(v => v > 0.5 && v <= 1));
});

test('v2.1 tier traits: red runs when hurt, blue shrugs off slows, purple heals when left alone, black blocks the first hit', () => {
  // v3.1.6: two late colours follow the black one (silver in stages 13-16, shadow in 17-20; tests/variants.test.mjs plays them).
  assert.deepEqual(TIERS.map(t => t.trait), [null, 'enrage', 'frost', 'regen', 'shield', 'silver', 'shadow']);
  const far = (c, type) => { const e = spawn(c, type, 'N', 1, false, 2); e.hp = e.maxHp = 1000; return e; };
  const walk = (c, e, seconds = 1) => { const from = e.d; for (let i = 0; i < Math.round(seconds / DT); i++) moveEnemies(c); return e.d - from; };
  // Red (a mouse in chapter 2): below half health it runs enrageSpeed times as fast.
  let c = arena(2), e = far(c, 'mouse');
  const calm = walk(c, e);
  e.hp = e.maxHp * 0.4;
  assert.ok(Math.abs(walk(c, e) / calm - TIER_TRAIT.enrageSpeed) < 0.02);
  assert.equal(e.angry, true);
  // Blue (a mouse in chapter 3): a 50 % slow costs it only 30 %.
  c = arena(3); e = far(c, 'mouse');
  const free = walk(c, e);
  c.mob.get(e).slows.push({ amount: 0.5, t: 5 });
  assert.ok(Math.abs(walk(c, e) / free - (1 - 0.5 * TIER_TRAIT.frostResist)) < 0.02);
  // Purple (a mouse in chapter 4): hit, it does not heal for regenAfter s, then regains regen per second.
  c = arena(4); e = far(c, 'mouse');
  e.hp = 500; e.hitT = 0;
  walk(c, e, TIER_TRAIT.regenAfter - 0.1);
  assert.equal(e.hp, 500);
  walk(c, e, 1.1);
  assert.ok(Math.abs(e.hp - 500 - 1000 * TIER_TRAIT.regen) < 2, String(e.hp));
  // Black (a mouse in chapter 5): the first hit breaks the shield and does nothing else.
  c = arena(5); e = far(c, 'mouse');
  assert.equal(e.shield, true);
  assert.equal(strike(c, e, 'phys', 50), 0);
  assert.deepEqual([e.shield, c.events.some(v => v.type === 'shieldBreak' && v.id === e.id)], [false, true]);
  assert.ok(strike(c, e, 'phys', 50) > 0);
});

test('3.2.3 burning log: beside a road the hero fires it the way he faces; walkers are crushed once and thrown back, the road burns and the acorns fall where it stops', () => {
  const chapter = SKILL_CHAPTER.ult;
  const wave = { groups: [{ enemy: 'mouse', path: 'N', count: 4, interval: 0.5, delay: 0 }] };
  const data = { WAVES: WAVES.map((stage, i) => i === chapter - 1 ? [wave] : stage) };
  const save = practiceSim(chapter, { seed: 3, data }).save(), cp = save.checkpoints.wave;
  cp.towers = [];
  for (const plot of cp.plots) plot.towerId = null;
  save.checkpoints.chapter = cp;
  const sim = createSim({ data, save }), s = sim.state;
  ok(sim, { type: 'ready' });
  Object.assign(s.hero, { x: 30, z: 30, ult: 1, ultReady: true }); // nowhere near the north road
  for (let i = 0; i < 5; i++) sim.step(DT);
  assert.deepEqual(sim.cmd({ type: 'ult' }), { ok: false, reason: 'noRoad' });
  assert.equal(s.hero.ultReady, true, 'a refused press keeps the gauge');
  // Wait for mice on the road, then stand beside its last straight before the barn.
  for (let i = 0; i < 40 / DT && s.enemies.filter(e => e.d > 8).length < 3; i++) sim.step(DT);
  const lead = s.enemies.reduce((a, b) => (a.d > b.d ? a : b));
  Object.assign(s.hero, { x: lead.x + 2.5, z: lead.z });
  sim.step(DT); sim.drainEvents();
  // Facing against the march: the log rolls toward the burrow (the way the old log roll went).
  ok(sim, { type: 'ult', yaw: lead.yaw + Math.PI });
  assert.equal(s.logs.length, 1);
  assert.equal(s.logs[0].dir, -1);
  assert.deepEqual([s.hero.ult, s.hero.ultReady], [0, false], 'the press empties the gauge');
  assert.deepEqual(sim.cmd({ type: 'ult' }), { ok: false, reason: 'notReady' });
  let knocked = 0, bombarded = false, burning = 0;
  const crushed = [];
  // The log rolls its length plus one per hero evolution (the board's hero level follows the recorded kills): wait until it ends.
  for (let i = 0; i < Math.round(10 / DT) && (s.logs.length || i === 0); i++) {
    // (a level-up card pauses the field; the board's hero is a few kills from the next level)
    if (s.phase === 'perk') ok(sim, { type: 'pickPerk', offerId: s.perks.offer.id, index: 0 });
    sim.step(DT);
    burning = Math.max(burning, sim.fields.filter(f => f.kind === 'fire').length);
    for (const e of sim.drainEvents()) {
      if (e.type === 'knock') knocked++;
      if (e.type === 'hit' && e.by === 'log') crushed.push(e.id);
      if (e.type === 'ult') bombarded = true;
    }
  }
  assert.equal(s.logs.length, 0);
  assert.ok(crushed.length >= 1 && knocked >= 1, crushed.length + ' hits, ' + knocked + ' knocks');
  assert.equal(new Set(crushed).size, crushed.length, 'each walker is crushed at most once');
  assert.ok(burning >= 2, 'the road burns behind it: ' + burning + ' patches');
  assert.ok(bombarded || s.hero.casting > 0, 'the acorns come down where it stops');
  // The old command is gone, whatever the state of the gauge.
  assert.deepEqual(sim.cmd({ type: 'logRoll' }), { ok: false, reason: 'retired' });
});

test('v2.1 boss gimmicks: the mole king buries three towers and flanks, the crow king screeches, the king beetle shocks', () => {
  const tower = (c, id, x, z) => { const t = { id, plotId: 'p' + id, type: 'sling', level: 1, x, z, stunned: 0, disabled: 0, range: 6 }; c.s.towers.push(t); return t; };
  const ticks = (c, seconds) => { for (let i = 0; i < Math.round(seconds / DT); i++) abilities(c); };
  // Mole king: surfacing buries the three nearest towers in reach; at half health moles come down another road.
  let c = arena(2); c.s.openPaths = ['N', 'E'];
  let boss = spawn(c, 'moleking', 'E', 1, false, 20);
  const a = ENEMIES.moleking.ability;
  const near = [1, 2, 3, 4].map(i => tower(c, i, boss.x + i, boss.z)), far = tower(c, 9, boss.x + 30, boss.z);
  ticks(c, a.burrow + 0.1);
  assert.equal(boss.hidden, false);
  assert.deepEqual(near.map(t => t.disabled > 0), [true, true, true, false]);
  assert.equal(far.disabled, 0);
  assert.equal(c.events.some(e => e.type === 'flank'), false);
  boss.hp = boss.maxHp * 0.49; ticks(c, 0.1);
  const flank = c.events.find(e => e.type === 'flank');
  assert.deepEqual([flank.pathId, flank.count], ['N', a.flankCount]);
  const times=new Map();
  for (let i=0;i<120;i++) {
    c.tick++;
    const start=c.events.length;
    releaseReinforcements(c,Object.assign(c.waveById.get(1),{globalIndex:1}),new Set());
    for (const ev of c.events.slice(start).filter(e=>e.type==='spawn')) {
      const mouth=MAP.burrows.find(b=>b.pathId===ev.pathId);
      assert.deepEqual([ev.x,ev.z],[mouth.x,mouth.z]);
      assert.ok(!times.has(ev.pathId) || c.tick-times.get(ev.pathId)>=15);
      times.set(ev.pathId,c.tick);
    }
  }
  assert.deepEqual([...times.keys()].sort(),['E','N']);
  assert.equal(c.s.enemies.filter(e => e.type === 'mole' && e.pathId === 'N').length, a.flankCount);
  ticks(c, 1);
  assert.equal(c.events.filter(e => e.type === 'flank').length, 1);
  // Crow king: the swoop comes with a screech that stuns towers in reach.
  c = arena(3); c.s.openPaths = ['N', 'E', 'W'];
  boss = spawn(c, 'crowking', 'W', 1, false, 20);
  const close = tower(c, 1, boss.x + 3, boss.z), away = tower(c, 2, boss.x + 20, boss.z);
  ticks(c, ENEMIES.crowking.ability.swoopEvery + 1.5);
  assert.deepEqual([close.stunned, away.stunned], [ENEMIES.crowking.ability.stun, 0]);
  // King beetle: each broken shell stuns the towers around it.
  c = arena(4); c.s.openPaths = ['N', 'E', 'W', 'S'];
  boss = spawn(c, 'kingbeetle', 'S', 1, false, 20);
  const guard = tower(c, 1, boss.x + 4, boss.z);
  boss.hp = boss.maxHp * 0.7; thresholds(c, boss);
  assert.equal(guard.stunned, 0);
  ticks(c, 1.5);
  assert.equal(guard.stunned, ENEMIES.kingbeetle.ability.stun);
});

test('returning mid-stage bosses follow the mapped escorts and use the return scale', () => {
  const authored=[[],[],['moleking'],['moleking'],[],['moleking'],['crowking'],['kingbeetle']];
  // Stages 9-20 return the bosses of the authored stage whose waves they play.
  const expected=WAVES.map((_,i)=>authored[setOf(i+1)-1]);
  WAVES.forEach((waves,i)=>assert.deepEqual(waves.slice(0,-1).flatMap(w=>w.groups.filter(g=>ENEMIES[g.enemy].boss).map(g=>g.enemy)),expected[i]));
  const c=arena(3); c.data.CHAPTERS=CHAPTERS; c.data.WAVES=WAVES;
  const king=spawn(c,'moleking','N',16);
  assert.equal(king.maxHp,ENEMIES.moleking.hp*TUNING.returnBossHp[2]);
});

test('v2.1 retry supplies: the n-th retry of the same wave brings n times retryGift (three at most); a new wave starts over', () => {
  const data={WAVES:[[{groups:[{enemy:'weasel',count:200,path:'N',interval:0.05,delay:0}]}]]};
  const sim = createSim({ seed: 3, practice: true, data }), s = sim.state;
  const lose = () => { for (let i = 0; i < 200000 && s.phase !== 'lost'; i++) sim.step(DT); assert.equal(s.phase, 'lost'); };
  const retry = () => { const wave = s.wave.latest; ok(sim, { type: 'retry', from: 'wave' }); return wave; };
  // An empty village loses wave after wave: follow one wave through four retries.
  const gifts = [];
  let wave = null, money = null;
  for (let i = 0; i < 8 && gifts.length < 4; i++) {
    lose();
    const lostAt = retry();
    if (lostAt !== wave) { wave = lostAt; gifts.length = 0; }
    else gifts.push(s.money - money);
    money = s.money;
  }
  // The first retry of that wave brought one gift; these are the second to fifth.
  const base = WAVE.retryGift[0];
  assert.deepEqual(gifts, [2, 3, 3, 3].map(n => n * base));
  // The step rides on the save: a reload neither loses it nor pays again.
  const save = clone(sim.save());
  assert.equal(save.checkpoints.wave.retried, WAVE.retryGiftSteps);
  assert.equal(save.checkpoints.chapter.retried, undefined);
  assert.equal(createSim({ save,data }).state.money, s.money);
  assert.throws(() => createSim({ save: { ...save, checkpoints: { ...save.checkpoints, wave: { ...save.checkpoints.wave, retried: WAVE.retryGiftSteps + 1 } } } }), /badSave/);
});

test('the ribbon ranks plot damage while the todo names the missing counter on the east road', () => {
  const sim = practiceSim(2, { seed: 5, manualUpgrade: true, data:oldGates(forecast(2,file('mole','E'),file('mouse','N'))) }), s = sim.state;
  const stand = (x, z) => { Object.assign(s.hero, { x, z }); for (let i = 0; i < 30; i++) sim.step(DT); };
  const trap = id => sim.buildOptions(id).find(o => o.family === 'trap');
  // Moles are coming down the east road and nothing there answers them.
  assert.deepEqual(s.wave.preview.find(row => row.pathId === 'E').threats, ['hidden']);
  assert.deepEqual(trap('E1').answers, ['hidden']);
  assert.deepEqual(trap('A1').answers, ['hidden']);              // opening investments also defend the new road
  assert.deepEqual(trap('N3').answers, ['hidden']);              // v2.2: by the junction it covers the east road's last arm
  assert.deepEqual(sim.buildOptions('E1').find(o => o.family === 'sling').answers, []);
  // The opening markers and card share the east junction from the briefing.
  assert.deepEqual(sim.buildOptions('E1').filter(o => o.answers.includes('hidden')).map(o => o.family), ['trap']);
  assert.equal(sim.recommendPlotId(), 'A1');
  const openingCards=sim.buildOptions('A1');
  assert.ok(openingCards.find(o=>o.family==='cannon').expectedDps>trap('A1').expectedDps);
  assert.equal(recommendedBuild(openingCards), 'cannon');
  assert.ok(trap(sim.recommendPlotId()).lanes.includes('E'));
  assert.ok(sim.todo().includes('두더지가 와요 — 동쪽 길에 낙엽 덫을 세워요'), sim.todo().join('|'));
  // Once every site covering the east road has a sling or another attacker, replace a tower to cover the moles.
  s.money = 20000;
  for (const p of s.plots.filter(p => p.open && !p.towerId && trap(p.id).lanes.includes('E'))) {
    stand(p.padX, p.padZ);
    ok(sim, { type: 'build', plotId: p.id, family: 'sling' });
  }
  s.money = 20;
  stand(0, -9.5);
  for (let i = 0; i < 4 / DT; i++) sim.step(DT);
  const eastPads = s.plots.filter(p => p.open && trap(p.id).lanes.includes('E'));
  assert.ok(eastPads.every(p=>p.towerId));
  const marker = sim.recommendPlotId();
  assert.ok(marker == null || s.plots.some(p => p.id === marker && p.towerId),
    'Saving for a counter must not direct the player to an unrelated empty plot');
  assert.ok(sim.todo().includes('동쪽 길에 빈 터가 없어요 — 초소 하나를 팔고 낙엽 덫을 세워요'), sim.todo().join('|'));
});
test('v2.1 advice: a pad whose leaf trap misses the moles\' road gets neither the trap ribbon nor the hill line', () => {
  // Every opening site on the campaign map reaches E. Move one pad up the north
  // approach on this fixture to exercise the no-counter fallback.
  const map=structuredClone(MAP);
  Object.assign(map.plots.find(p=>p.id==='H3'),{chapter:1,x:-15,z:-26,pad:[-15,-28.25]});
  const sim = practiceSim(2, { seed:5, manualUpgrade:true, data:oldGates({MAP:map,...forecast(2,file('mole','E'),file('mouse','N'))}) }), s = sim.state;
  assert.deepEqual(s.wave.preview.find(row => row.pathId === 'E').threats, ['hidden']);
  assert.deepEqual(sim.buildOptions('H1').find(o => o.family === 'trap').lanes, ['N', 'E']);
  {
    const id='H3';
    const p = s.plots.find(q => q.id === id), options = sim.buildOptions(id);
    assert.deepEqual(options.find(o => o.family === 'trap').lanes, ['N'], id);
    assert.notEqual(recommendedBuild(options, s), 'trap', id);
    // Long enough on the pad for older todo lines to fade (3 s).
    Object.assign(s.hero, { x: p.padX, z: p.padZ });
    for (let i = 0; i < 4 / DT; i++) sim.step(DT);
    assert.equal(s.hero.padPlotId, id);
    const line = sim.todo().find(l => l.startsWith('두더지가 와요'));
    assert.equal(line, '두더지가 와요 — 동쪽 길에 낙엽 덫을 세워요', id);
  }
  // An east pad still gets the trap ribbon.
  assert.equal(recommendedBuild(sim.buildOptions('E1'), s), 'trap');
});

test('the balance air audit follows the authored flying roads of every wave',()=>{
  for (const [index,wave] of WAVES.flat().entries()) {
    const roads=new Set(wave.groups.filter(g=>ENEMIES[g.enemy].traits.includes('flying')).map(g=>g.path));
    const label='wave '+(index+1);
    assert.deepEqual(airCoverage(wave,[]),Object.fromEntries([...roads].map(id=>[id,[]])),label);
    for (const id of roads) {
      const [x,z]=MAP.paths.find(p=>p.id===id).points[0];
      const sling={x,z,range:6,plotId:'test',type:'sling',level:1};
      const cannon={...sling,type:'cannon'};
      assert.deepEqual(airCoverage(wave,[sling,cannon])[id],['test/sling/1'],label+' road '+id);
    }
  }
});

// tools/balance.mjs counts the spawns of a wave for its spawn-window search and report. A crowned pack keeps its authored
// count there too, as in the sim (it used to be scaled like a file: 62 crowned weasels in chapter 1 wave 5, not 4).
test('v2.1 balance tool: a crowned pack keeps its authored count at every chapter density', () => {
  const packs = WAVES.flatMap((list, ch) => list.flatMap((w, j) => w.groups.filter(g => g.pack).map(g => [ch, j, g])));
  assert.ok(packs.length > 0);
  for (const [ch, j, g] of packs) for (const count of [TUNING.countMul[ch], 0.05, 20])
    assert.equal(scheduledCount(ch, j, g, count), g.count, 'chapter ' + (ch + 1) + ' wave ' + (j + 1));
  // An ordinary file still scales.
  const file = WAVES[0][3].groups.find(g => !g.pack && g.enemy === 'weasel');
  assert.equal(scheduledCount(0, 3, file, TUNING.countMul[0]), Math.round(file.count * TUNING.countMul[0]));
});

// v2.1 mid-chapter crunch (장 중간 고비): chapters 1-3 each have one set piece in wave 4 or 5 on roads open in that chapter.
// A crowned pack keeps its authored count at any tuning; a crunch never rolls a modifier or random crowns; the forecast
// rows and the wave-start event say what it is and where it comes from.
test('v2.1 crunch waves: one per chapter 1-3, on open roads, never rolled, previewed and announced with their roads', () => {
  const TINY = { ...TUNING, countMul: TUNING.countMul.map(() => 0.05) };
  for (const chapter of [1, 2, 3]) {
    const waves = WAVES[chapter - 1], at = waves.findIndex(w => w.crunch), w = waves[at];
    assert.equal(at, [3,3,2][chapter-1], 'chapter ' + chapter + ' crunch at wave ' + (at + 1));
    assert.equal(waves.filter(x => x.crunch).length, 1);
    const open = CHAPTERS.slice(0, chapter).flatMap(c => c.newPaths), roads = [...new Set(w.groups.map(g => g.path))];
    assert.ok(/[가-힣]/.test(w.tip) && roads.every(id => open.includes(id)), 'chapter ' + chapter);
    const packs = w.groups.filter(g => g.pack);
    assert.equal(packs.length > 0, w.crunch === 'pack');
    if (w.crunch === 'pincer') assert.ok(roads.length >= 2);
    for (const seed of [3, 4, 5]) {
      // The checkpoint of the wave before the crunch: starting that wave previews the crunch with a fresh roll.
      const save = practiceSim(chapter, { seed, data: { TUNING: TINY } }).save(), cp = save.checkpoints.wave;
      const first = WAVES.slice(0, chapter - 1).reduce((n, list) => n + list.length, 0) + 1;
      Object.assign(cp.wave, { latest: first + at - 2, latestIndex: at - 2, next: first + at - 1, hpMul: 1, nextMod: null, nextChampions: [] });
      Object.assign(cp, { waveStart: { called: false, bonus: 0 }, skippedCountdown: 0 });
      delete cp.buildLeft;
      save.checkpoints.chapter = null;
      const sim = createSim({ save, data: { TUNING: TINY } }), s = sim.state, starts = [], crowned = [];
      sim.drainEvents();
      for (let i = 0; i < 120 / DT && starts.length < 2; i++) {
        if (s.phase === 'perk') { ok(sim, { type: 'pickPerk', offerId: s.perks.offer.id, index: 0 }); continue; }
        if (starts.length === 1 && s.wave.canCall) sim.cmd({ type: 'callWave' });
        sim.step(DT);
        for (const e of sim.drainEvents()) if (e.type === 'waveStart') {
          starts.push(e);
          if (starts.length > 1) continue;
          assert.equal(s.wave.next, first + at);
          assert.equal(s.wave.nextMod, null); assert.deepEqual(s.wave.nextChampions, []);
          assert.deepEqual(s.wave.preview.map(r => r.pathId).sort(), [...roads].sort());
          assert.ok(s.wave.preview.every(r => r.crunch === w.crunch));
          for (const row of s.wave.preview) {
            const crowns = packs.filter(g => g.path === row.pathId).reduce((n, g) => n + g.count, 0);
            assert.equal(row.champions, crowns, row.pathId);
            if (crowns) assert.ok(row.threats.includes('tank'));
          }
        }
      }
      assert.equal(starts.length, 2, 'chapter ' + chapter + ' seed ' + seed);
      assert.equal(starts[1].globalIndex, first + at);
      assert.equal(starts[1].crunch, w.crunch);
      assert.deepEqual([...starts[1].paths].sort(), [...roads].sort());
      assert.deepEqual(starts[1].packs, packs.map(g => ({ enemy: g.enemy, path: g.path, count: g.count })));
      for (let i = 0; i < 30 / DT && s.phase !== 'lost'; i++) {
        if (s.phase === 'perk') { ok(sim, { type: 'pickPerk', offerId: s.perks.offer.id, index: 0 }); continue; }
        sim.step(DT);
        for (const e of sim.drainEvents()) if (e.type === 'spawn' && e.elite) {
          const animal = s.enemies.find(x => x.id === e.id);
          if (animal.wave === first + at) crowned.push(animal.type + ':' + animal.pathId);
        }
      }
      // Every member of a pack spawns crowned, whatever the chapter's count scale; nothing else is crowned.
      assert.deepEqual(crowned, packs.flatMap(g => Array(g.count).fill(g.enemy + ':' + g.path)), 'chapter ' + chapter);
    }
  }
});

// v2.1 chapter 5 (TODO §6): chapter 1's species return black in numbers, so many small hits matter there; a new mirror
// aims at the largest body in reach (its beam heats only while it stays on one).
test('v2.1 chapter 5: hundreds of black mice, weasels and ants; a new mirror starts on the strongest target', () => {
  // The black coat is tier 4 (silver and shadow, 5 and 6, come only from stage 13).
  const BLACK = 4;
  const black = WAVES[4].flatMap(w => w.groups).filter(g => tierOf(g.enemy, 5) === BLACK)
    .reduce((n, g) => n + Math.round(g.count * TUNING.countMul[4]), 0);
  assert.ok(black >= 400, String(black));
  assert.deepEqual([...new Set(WAVES[4].flatMap(w => w.groups).filter(g => tierOf(g.enemy, 5) === BLACK).map(g => g.enemy))].sort(),
    ['ant', 'mouse', 'weasel']);
  assert.ok(WAVES[4].some(w => w.tip?.includes('첫 한 방')));
  assert.ok(MATCHUP.tank.beam > MATCHUP.tank.pierce);
  const sim = practiceSim(5, { seed: 2 }), s = sim.state;
  for (const [plotId, family, mode] of [['F3', 'mirror', 'strong'], ['H3', 'sling', 'first']]) {
    const p = s.plots.find(x => x.id === plotId);
    Object.assign(s.hero, { x: p.padX, z: p.padZ });
    for (let i = 0; i < 30; i++) sim.step(DT);
    s.money = 5000;
    ok(sim, { type: 'build', plotId, family });
    assert.equal(s.towers.find(t => t.plotId === plotId).targetMode, mode, family);
  }
});

// v2.1.1 (playtest: "초소 발판 말고 초소 옆에 붙으면 뜨게"): in the game (nearTowers) the hero opens a plot by standing
// next to it on any side. The old pad still counts where no plot is that close, so bots keep working; the
// measurement tools (no nearTowers) keep the pad alone.
test('v2.1.1 nearTowers: standing next to a plot or its tower opens it from any side', () => {
  const R = FOOTPRINT.nearRadius, gap = FOOTPRINT.tower + FOOTPRINT.hero;
  const at = (sim, x, z) => { Object.assign(sim.state.hero, { x, z }); for (let i = 0; i < 30; i++) sim.step(DT); return sim.state.hero.padPlotId; };
  const game = createSim({ seed: 1, nearTowers: true, manualUpgrade: true }), tools = createSim({ seed: 1, manualUpgrade: true });
  assert.equal(game.nearTowers, true); assert.equal(tools.nearTowers, false);
  for (const sim of [game, tools]) ok(sim, { type: 'skipIntro' });
  const p = game.state.plots.find(x => x.id === 'N3');
  const len = Math.hypot(p.padX - p.x, p.padZ - p.z), ux = (p.padX - p.x) / len, uz = (p.padZ - p.z) / len;
  assert.ok(R < len - 0.45 && R > gap + 0.2, 'the ring sits between the tower and the pad');
  // An empty plot opens with the hero on it, and the build command works there.
  assert.equal(at(game, p.x, p.z), 'N3');
  ok(game, { type: 'build', plotId: 'N3', family: 'sling' });
  // Beside the tower on four sides (just outside where it blocks the hero), not only on the pad side.
  for (const [dx, dz, padSide] of [[ux, uz, true], [-ux, -uz], [-uz, ux], [uz, -ux]]) {
    const d = gap + 0.15, x = p.x + dx * d, z = p.z + dz * d;
    assert.equal(at(game, x, z), 'N3', `side ${dx.toFixed(2)},${dz.toFixed(2)}`);
    // On the pad side this spot is still inside the old pad circle; elsewhere the tools need the pad.
    assert.equal(at(tools, x, z), padSide ? 'N3' : null, 'the tools still need the pad');
  }
  assert.equal(game.cmd({ type: 'upgrade', plotId: 'N3' }).reason === 'notOnPad', false);
  // The old pad spot (2.25 m out) opens nothing in the game, where no pad is drawn; the tools still use it.
  assert.equal(at(game, p.padX, p.padZ), null);
  assert.equal(at(tools, p.padX, p.padZ), 'N3');
  assert.notEqual(at(game, p.x - ux * (R + 0.3), p.z - uz * (R + 0.3)), 'N3');
});

// The sheet must not flash open while the hero runs past plots (PAD.nearSlow, PAD.passDwell).
test('running past a plot opens nothing; stopping for the arm time builds the advised tower', () => {
  const sim = createSim({ seed: 1, nearTowers: true, manualUpgrade: true, autoBuild:true }), s = sim.state;
  ok(sim, { type: 'skipIntro' });
  // z = -12 passes 0.5 m from N3 through open ground from x = -6 to 2.
  Object.assign(s.hero, { x: -6, z: -12 });
  sim.setMove(1, 0);
  const seen = new Set();
  for (let i = 0; i < 60; i++) { sim.step(DT); if (s.hero.padPlotId) seen.add(s.hero.padPlotId); }
  assert.ok(s.hero.x > 1, 'the hero ran the whole line: ' + s.hero.x);
  assert.deepEqual([...seen], []);
  assert.equal(s.towers.length,0);
  sim.setMove(0, 0);
  Object.assign(s.hero, { x: -.25, z: -11.75 });
  for (let i = 1; i < Math.ceil(PAD.arm/DT); i++) sim.step(DT);
  assert.equal(s.hero.padPlotId, 'N3');
  assert.equal(s.towers.length,0);
  const family=recommendedBuild(sim.buildOptions('N3'),s), wallet=s.money;
  sim.step(DT);
  assert.deepEqual(s.towers.map(t=>t.type),[family]);
  assert.equal(s.money,wallet-TOWERS[family].baseCost);
});

test('a first-visit swap refunds the whole price; leaving gives the tower its regular sale price',()=>{
  const sim=createSim({nearTowers:true,manualUpgrade:true,autoBuild:true}),s=sim.state;
  ok(sim,{type:'skipIntro'});
  const p=s.plots.find(p=>p.id==='N3'), select=family=>sim.cmd({type:'select',plotId:p.id,family});
  Object.assign(s.hero,{x:p.x,z:p.z});
  s.money=TOWERS.sling.baseCost;
  for(let i=0;i<(PAD.arm+PAD.buildGrace+.1)/DT;i++) sim.step(DT);
  const first=s.towers[0];
  assert.equal(first.type,'sling');
  const next=TOWERS.cannon.baseCost;
  s.money=next-first.invested-1;
  assert.equal(sim.buildOptions(p.id).find(o=>o.family==='cannon').shortfall,1);
  assert.deepEqual(select('cannon'),{ok:false,reason:'money'});
  assert.equal(p.towerId,first.id);
  s.money++;
  assert.ok(select('cannon').ok);
  assert.deepEqual([s.money,s.towers.length,s.towers[0].type],[0,1,'cannon']);
  assert.equal(sim.drainEvents().find(e=>e.type==='sell').refund,first.invested);
  assert.ok(select('sling').ok);
  assert.equal(s.money,next-first.invested);
  [s.hero.x,s.hero.z]=MAP.heroStart; sim.step(DT);
  assert.equal(s.hero.swapTowerId,undefined);
  Object.assign(s.hero,{x:p.x+1.5,z:p.z}); sim.step(.2);
  assert.deepEqual(select('cannon'),{ok:false,reason:'occupied'});
  const before=s.money;
  ok(sim,{type:'sell',plotId:p.id});
  assert.equal(s.money,before+Math.floor(first.invested*PAD.refund));
  sim.step(.25); sim.step(.25);
  assert.equal(p.towerId,null,'selling does not immediately rebuild the tower');
});

test('stopping builds the advised hill tower with its longer range',()=>{
  const sim=createSim({mode:'endless',nearTowers:true,manualUpgrade:true,autoBuild:true}),s=sim.state;
  ok(sim,{type:'skipIntro'});
  for(const p of s.plots.filter(p=>p.high)) {
    Object.assign(s.hero,{x:p.x,z:p.z});
    const cards=sim.buildOptions(p.id), family=recommendedBuild(cards,s);
    const card=cards.find(o=>o.family===family), wallet=s.money;
    sim.step(.25); sim.step(.25);
    const tower=s.towers.find(t=>t.id===p.towerId);
    assert.equal(tower.type,family);
    assert.equal(sim.towerInfo(tower.id).range,card.range);
    if (p.high) assert.ok(card.range>TOWERS[family].levels[0].range);
    assert.equal(s.money,wallet-card.cost);
  }
});

test('an empty plot remembers its card across visits and a checkpoint',()=>{
  const settings={mode:'endless',nearTowers:true,manualUpgrade:true,autoBuild:true};
  const sim=createSim(settings),s=sim.state,p=s.plots.find(p=>p.id==='N3');
  ok(sim,{type:'skipIntro'});
  s.money=0;
  Object.assign(s.hero,{x:p.x,z:p.z}); sim.step(.2);
  ok(sim,{type:'select',plotId:p.id,family:'cannon'});
  [s.hero.x,s.hero.z]=MAP.heroStart; sim.step(.25);
  ok(sim,{type:'ready'});
  const loaded=createSim({...settings,save:sim.save()});
  for(const game of [sim,loaded]) {
    const state=game.state, plot=state.plots.find(q=>q.id===p.id);
    assert.equal(plot.selectedFamily,'cannon');
    assert.equal(state.plots.find(q=>q.id==='N2').selectedFamily,undefined);
    state.money=TOWERS.cannon.baseCost;
    Object.assign(state.hero,{x:plot.x,z:plot.z});
    game.step(.25); game.step(.25);
    assert.equal(state.towers.find(t=>t.id===plot.towerId).type,'cannon');
    assert.equal(state.money,0);
  }
});

// Review of v2.1.1: building with the hero on the plot used to shut him inside the new tower for good.
test('v2.1.1 nearTowers: building while standing on the plot steps the hero out of the tower', () => {
  const block = FOOTPRINT.tower + FOOTPRINT.hero;
  for (const [ox, oz] of [[0, 0], [0.5, -0.3]]) {
    const sim = createSim({ seed: 1, nearTowers: true, manualUpgrade: true }), s = sim.state;
    ok(sim, { type: 'skipIntro' });
    const p = s.plots.find(x => x.id === 'N3');
    Object.assign(s.hero, { x: p.x + ox, z: p.z + oz });
    for (let i = 0; i < 30; i++) sim.step(DT);
    ok(sim, { type: 'build', plotId: 'N3', family: 'sling' });
    const d = Math.hypot(s.hero.x - p.x, s.hero.z - p.z);
    assert.ok(d >= block && d <= FOOTPRINT.nearRadius, `out of the tower, still beside it: ${d}`);
    for (let i = 0; i < 5; i++) sim.step(DT);
    assert.equal(s.hero.padPlotId, 'N3', 'the panel stays open');
    const ux = (s.hero.x - p.x) / d, uz = (s.hero.z - p.z) / d, x0 = s.hero.x, z0 = s.hero.z;
    sim.setMove(ux, uz);
    for (let i = 0; i < 30; i++) sim.step(DT);
    assert.ok(Math.hypot(s.hero.x - x0, s.hero.z - z0) > 2, 'and he can walk away');
  }
});

// The in-game bot (?bot=, the dock) on a nearTowers sim stands inside the ring and keeps building.
test('v2.1.1 nearTowers: a bot on a game sim still builds and upgrades', () => {
  const sim = createSim({ seed: 3, nearTowers: true, manualUpgrade: true, autoBuild:true }), s = sim.state, bot = createBot(sim, { skill: 'normal' });
  for (let i = 0; i < 60 * 60 * 4; i++) { bot.tick(DT); sim.step(DT); }
  // The plan's two seats, plus at most the tower this sim's autoBuild puts up when the idle hero stops beside F4's pad (3.1.4: a
  // middle site next to the opening plot).
  assert.ok(s.towers.length >= 2 && s.towers.length <= 3, 'towers ' + s.towers.length);
  assert.ok(['N3', 'F1'].every(id => s.towers.some(t => t.plotId === id)), 'the garrison seats ' + s.towers.map(t => t.plotId));
  assert.ok(s.towers.some(t => t.level >= 2), 'upgrades');
  assert.ok(s.wave.latest >= 4, 'wave ' + s.wave.latest);
});
