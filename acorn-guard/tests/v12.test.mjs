// v1.2 regression tests: CONTRACT §20 items 1–20 and the §20.D design-review decisions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim, RULES_VERSION, ownedEffects, threatsOf, matchup, stageFor } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { MAP } from '../src/data/map.js';
import { BURROW_GROWTH, growthEscorts } from '../src/data/burrows.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { PERKS } from '../src/data/perks.js';
import { TUNING } from '../src/data/tuning.js';
import { ENEMIES } from '../src/data/enemies.js';
import { TOWERS, TOWER_ORDER, ROLE_TAGS, levelCost, efficiencyTable, EFFICIENCY } from '../src/data/towers.js';
import { COIN, CRATE, DT, FEVER, HERO, HONEY, LUCK, MATCHUP, PERK_RULE, SKILL_CHAPTER, STATUS, THREAT, ULT, WAVE, feverKills } from '../src/data/constants.js';
import { initWorld, routes, sampleRoute, coverage, random } from '../src/sim/world.js';
import { spawn, moveEnemies } from '../src/sim/enemies.js';
import { hit, payload, projectiles, startUlt, barrage, act, startHoney, honeyPools } from '../src/sim/combat.js';
import { deaths, leaks, crates } from '../src/sim/economy.js';
import { killFever } from '../src/sim/luck.js';
import { refresh, perkCatalog } from '../src/sim/perks.js';
import { forest } from '../src/sim/_fixtures/forest.js';
import { practiceSim } from '../src/game/practice.js';

const near=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,a+' ≠ '+b);
const ticksFor=seconds=>Math.ceil(seconds/DT-1e-9);
const ok=(sim,cmd)=>assert.deepEqual(sim.cmd(cmd),{ok:true},JSON.stringify(cmd));
function ticks(sim,n) { for (let i=0;i<n;i++) assert.equal(sim.step(DT),1); }
const g=(enemy,count=1,path='N',delay=0,interval=1,extra={})=>({enemy,count,path,delay,interval,elite:false,...extra});

// A minimal sim context on the production map (same shape as sim.test.mjs's arena).
function arena(chapter=1) {
  const c={data:{MAP,TUNING:{...TUNING,chapterHpMul:Array(5).fill(1),bossHpMul:Array(5).fill(1),coinMul:Array(5).fill(1),speedMul:Array(5).fill(1)}},
    foot:MAP.footprint,rng:1,nextId:1,tick:0,revision:0,seen:new Set(),cards:perkCatalog(PERKS),
    mob:new WeakMap(),coinMem:new WeakMap(),shotMem:new WeakMap(),towerMem:new WeakMap(),
    events:[],deaths:[],killWindow:[],lastMultiKillTick:null,heroCooldown:0,pickT:0,streak:0,autoCarry:0,
    emit(type,fields) { this.events.push({type,...fields}); }};
  c.s={chapter,mode:'story',difficulty:'normal',run:{seenElite:false},money:0,wave:{latest:1,hpMul:1,running:[]},fever:{gauge:0,t:0},crates:[],
    hero:{x:0,z:12,level:1,xp:0,ult:0,casting:0,throwT:0,stage:0,honeyCd:0,moving:false},perks:{owned:[]},bosses:[],towers:[],
    projectiles:[],coins:[],enemies:[],pools:[],barn:{hp:100,maxHp:100,hitT:null},
    stats:{dmgDealt:0,kills:0,leaks:0,combo:0,bestCombo:0,stolen:0,collected:0,autoCollected:0,chapterStats:{kills:0,leaks:0,dmgDealt:0,collected:0}}};
  initWorld(c); refresh(c);
  for (let w=1;w<=60;w++) c.waveById.set(w,{alive:0,mod:null});
  return c;
}
const mob=(c,type='mouse',d=0,wave=1,elite=false)=>spawn(c,type,'N',wave,elite,d);
// A straight two-lane test field (from depth.test.mjs) whose waves can be set per test.
function field(waves) {
  const data=structuredClone(forest);
  data.MAP.heroStart=[-32,-2];
  data.MAP.paths=['N','E'].map((id,i)=>({id,chapter:1,air:false,points:[[-40,-12+24*i],[55,-12+24*i]]}));
  data.MAP.plots=Array.from({length:10},(_,i)=>({id:'P'+i,chapter:1,x:i*5,z:-8,pad:[i*5,-5.8]}));
  Object.assign(data.CHAPTERS[0],{newPaths:['N','E'],unlock:TOWER_ORDER,countdown:1000,startMoney:10000});
  data.WAVES=[waves];
  Object.assign(data.TUNING,{chapterHpMul:[1],bossHpMul:[1],speedMul:[1],xpBase:1e8});
  return data;
}

test('§20.1 role table: every family and branch carries valid strong/weak tags and buildOptions shows them',()=>{
  for (const [id,f] of Object.entries(TOWERS)) {
    assert.ok(['attack','support','economy'].includes(f.kind),id);
    for (const list of [f.strong,f.weak]) assert.ok(list.every(t=>ROLE_TAGS.includes(t)),id);
    assert.ok(f.strong.every(t=>!f.weak.includes(t)),id);
  }
  assert.deepEqual([TOWERS.sling.strong,TOWERS.sling.weak],[['fast','flying','tank'],['armored','swarm']]);
  assert.deepEqual([TOWERS.cannon.strong,TOWERS.cannon.weak],[['swarm','armored'],['fast','flying','hidden']]);
  // D1: branches that change a matchup override it (sniper: armored not weak). v2: ants resist every
  // pinecone (swarm takes phys ×0.5), so the rapid sling stays weak to swarms as its data says.
  assert.ok(!TOWERS.sling.branches.A.weak.includes('armored') && TOWERS.sling.branches.B.weak.includes('swarm'));
  assert.equal(MATCHUP.swarm.phys,0.5);
  const sim=createSim({seed:1});
  const card=sim.buildOptions('N3').find(o=>o.family==='cannon');
  assert.deepEqual([card.strong,card.weak,card.kind],[TOWERS.cannon.strong,TOWERS.cannon.weak,'attack']);
});

test('§20.D D1/D10 threats are stable per species and matchups apply before armor',()=>{
  assert.deepEqual(threatsOf('weasel'),['fast']);
  assert.deepEqual(threatsOf('hedgehog'),['fast']);
  assert.deepEqual(threatsOf('ant'),['swarm']);
  assert.deepEqual(threatsOf('beetle'),['armored']);
  assert.deepEqual(threatsOf('caterpillar'),['flying']);
  assert.deepEqual(threatsOf('boar'),['tank']); // armor 3 alone is not the armored archetype
  assert.deepEqual(threatsOf({type:'mouse',elite:true}),['tank']);
  assert.equal(matchup('beetle','phys'),MATCHUP.armored.phys); assert.equal(matchup('weasel','blast'),MATCHUP.fast.blast);
  assert.equal(matchup('mouse','phys'),1);
  const c=arena(), beetle=mob(c,'beetle'), mouse=mob(c,'mouse'), weasel=mob(c,'weasel');
  for (const e of [beetle,mouse,weasel]) { e.armor=0; e.hp=e.maxHp=1000; }
  const strike=(e,dtype)=>{ const hp=e.hp; hit(c,e,payload(c,'hero','hero',null,20,dtype,true,'hero'),e.x,e.z); return hp-e.hp; };
  near(strike(beetle,'phys'),20*MATCHUP.armored.phys); near(strike(beetle,'poison'),20*MATCHUP.armored.poison);
  near(strike(weasel,'blast'),20*MATCHUP.fast.blast); near(strike(mouse,'blast'),20);
  // The preview tags the same archetypes.
  const sim=createSim({seed:1});
  assert.deepEqual(sim.state.wave.preview[0].threats,['swarm']);
});

test('§20.2 / D2 cannon shells land where the target stood at launch (no lead)',()=>{
  const c=arena(), e=mob(c,'weasel',20);
  const t={id:c.nextId++,plotId:'unit',type:'cannon',level:1,stars:0,branch:null,x:e.x+3,z:e.z,range:12,targetMode:'first',
    cheered:false,fireT:0,buildT:0,kills:0,dmgDealt:0,stunned:0,disabled:0,overdrive:0,wakeDwell:0,beams:[]};
  c.s.towers.push(t); c.towerById.set(t.id,t);
  const x=e.x, z=e.z;
  act(c);
  const shell=c.events.find(ev=>ev.type==='shot');
  assert.equal(shell.kind,'chestnut'); near(shell.tx,x); near(shell.tz,z);
});

test('§20.3 chapter-1 waves mix spaced weasel runners with ant columns',()=>{
  for (const w of WAVES[0].slice(2)) {
    const enemies=new Set(w.groups.map(g=>g.enemy));
    assert.ok(enemies.has('weasel') && enemies.has('ant'),'two threats after the tutorials');
  }
  assert.ok(WAVES[0].slice(2).flatMap(w=>w.groups).filter(g=>g.enemy==='weasel').every(g=>g.minInterval>=0.8));
  // minInterval floors the tuned spacing.
  const data=field([{groups:[g('weasel',3,'N',0,0.1,{minInterval:1})]}]);
  data.TUNING.intervalMul=[0.1];
  const sim=createSim({data}); ok(sim,{type:'skipIntro'});
  const frames=[];
  for (let i=0;i<200;i++) { sim.step(DT); for (const e of sim.drainEvents()) if (e.type==='spawn') frames.push(i); }
  assert.deepEqual(frames,[0,60,120]);
});

test('§20.4 / D5 small animals bite 1–2 (ants 0.5) and the leak reports the bite',()=>{
  assert.deepEqual([ENEMIES.mouse.bite,ENEMIES.weasel.bite,ENEMIES.ant.bite],[1,1.1,0.5]);
  for (const id of ['snail','raccoon','mole','crow','butterfly','ladybug']) assert.ok(ENEMIES[id].bite>=1 && ENEMIES[id].bite<=2,id);
  const c=arena(), route=c.paths.get('N'), e=mob(c,'mouse',route.length);
  leaks(c);
  assert.deepEqual(c.events.find(ev=>ev.type==='leak'),{type:'leak',id:e.id,enemy:'mouse',bite:1,hp:99});
});

test('§20.5 / D5 barn rush: warned at 14 m, ×1.25 for the last 10 m once, from wave 3, bosses exempt, speed capped',()=>{
  const c=arena(), route=c.paths.get('N');
  const runner=mob(c,'mouse',route.length-15,3), early=mob(c,'mouse',route.length-15,2), boss=mob(c,'boar',route.length-15,3);
  for (let i=0;i<600 && !runner.rush;i++) moveEnemies(c);
  assert.ok(runner.rushWarn && runner.rush && !early.rush && !early.rushWarn && !boss.rush);
  assert.ok(route.length-runner.d<=THREAT.rushDistance+0.05);
  assert.equal(c.events.filter(ev=>ev.type==='rush' && ev.id===runner.id).length,1);
  assert.equal(c.events.filter(ev=>ev.type==='rushWarn' && ev.id===runner.id).length,1);
  const before=runner.d; moveEnemies(c);
  near(runner.d-before,ENEMIES.mouse.speed*THREAT.rushSpeed*DT);
  // A rush wave does not stack with the barn rush.
  c.waveById.get(3).mod='rush';
  const d=runner.d; moveEnemies(c);
  near(runner.d-d,ENEMIES.mouse.speed*Math.max(THREAT.rushSpeed,THREAT.modRushSpeed)*DT);
  // Every non-boss animal is capped at maxSpeed after all multipliers.
  const fast=arena(); fast.data.TUNING.speedMul=[3,3,3,3,3];
  const w=mob(fast,'weasel',0,1); moveEnemies(fast);
  near(w.d,THREAT.maxSpeed*DT);
});

function championGame() {
  const data=field([{groups:[g('mouse')]},{groups:[g('mouse')]},{groups:[g('mouse')]},{groups:[g('mouse')]},
    {groups:[g('ant',4,'N',0,0.1),g('weasel',3,'N',0,1),g('mouse',2,'E',0,1)],tip:'왕관 쓴 대장이 와요.',champions:2},
    {groups:[g('boar',1,'N',0)]}]);
  data.TUNING.countMul=[1];
  const save=createSim({data,seed:3}).save(), cp=save.checkpoints.wave;
  Object.assign(cp.wave,{latest:4,latestIndex:3,next:5,hpMul:1});
  delete cp.wave.nextChampions; // planned at the next preview
  cp.waveStart={called:false,bonus:0};
  save.checkpoints.chapter=null;
  return {data,save};
}
test('§20.6 / D6 champions: planned after count expansion, previewed, saved, replayed and biting ×1.5',()=>{
  const {data,save}=championGame();
  const sim=createSim({data,save}), w=sim.state.wave;
  assert.equal(w.nextChampions.length,2);
  for (const [group] of w.nextChampions) assert.ok(['weasel','mouse'].includes(data.WAVES[0][4].groups[group].enemy));
  const crowned=w.preview.reduce((n,row)=>n+row.champions,0);
  assert.equal(crowned,2);
  assert.ok(w.preview.some(row=>row.champions && row.threats.includes('tank')));
  ticks(sim,ticksFor(3)+1);
  const elites=()=>sim.state.enemies.filter(e=>e.elite).map(e=>e.type+':'+e.pathId);
  ticks(sim,ticksFor(3));
  const first=elites();
  assert.equal(first.length,2);
  assert.ok(sim.state.enemies.filter(e=>e.type==='ant').every(e=>!e.elite));
  // The wave checkpoint carried the plan, so a reload replays the same crowns.
  const replay=createSim({data,save:JSON.parse(JSON.stringify(sim.save()))});
  ticks(replay,ticksFor(3)+1+ticksFor(3));
  assert.deepEqual(replay.state.enemies.filter(e=>e.elite).map(e=>e.type+':'+e.pathId),first);
  // Elite bite.
  const c=arena(), route=c.paths.get('N'), e=mob(c,'mouse',route.length,5,true);
  leaks(c);
  assert.equal(c.events.find(ev=>ev.type==='leak').bite,ENEMIES.mouse.bite*WAVE.eliteBite);
  assert.equal(e.elite,true);
});
test('§20.6 / D6 invalid champion plans are rejected and lessons without champions stay plain',()=>{
  const {data,save}=championGame();
  const sim=createSim({data,save});
  ticks(sim,ticksFor(3)+1);
  // The wave-5 checkpoint (captured at its start) holds wave 5's plan.
  const before=JSON.parse(JSON.stringify(sim.save()));
  const planned=before.checkpoints.wave.wave;
  assert.equal(planned.next,5); assert.equal(planned.nextChampions.length,2);
  assert.deepEqual(sim.state.wave.nextChampions,[]); // wave 6 is a boss wave
  for (const bad of [[[0,0]],[[1,0],[1,1],[2,0]],[[1,3]],[[9,0]],[[1,0],[1,0]],['x']]) {
    const copy=structuredClone(before); copy.checkpoints.wave.wave.nextChampions=bad;
    assert.throws(()=>createSim({data,save:copy}),/badSave/,JSON.stringify(bad));
  }
  // Production: wave 5 brings the first crowns, as a crowned pack (v2.1 crunch, no random plan); earlier waves never plan champions.
  const story=createSim({seed:9});
  assert.deepEqual(story.state.wave.nextChampions,[]);
  assert.equal(WAVES[0][3].crunch,'pack'); assert.equal(WAVES[0][3].champions,undefined);
  assert.ok(WAVES[0][3].groups.some(g=>g.pack && g.elite)); assert.equal(WAVE.champFrom,5);
});

test('§20.7 / D12 one barrage removes at most 15 % of a boss’s max HP',()=>{
  const c=arena(SKILL_CHAPTER.ult), boss=mob(c,'boar',20);
  boss.hp=boss.maxHp=1000;
  Object.assign(c.s.hero,{x:boss.x,z:boss.z,ult:1,ultReady:true});
  c.s.wave.hpMul=20; // Heavy cones: uncapped they would remove far more than the cap.
  startUlt(c);
  for (let i=0;i<ticksFor(ULT.duration)+30;i++) {
    barrage(c); projectiles(c);
    c.s.hero.casting=Math.max(0,c.s.hero.casting-DT);
  }
  const dealt=c.events.filter(e=>e.type==='hit' && e.id===boss.id).reduce((n,e)=>n+e.dmg,0);
  assert.ok(dealt>0 && dealt<=ULT.bossCap*boss.maxHp+1e-9,'dealt '+dealt);
  near(boss.hp,boss.maxHp-dealt);
  assert.ok(c.s.projectiles.every(q=>q.payload.castId===c.ultLedger.castId) || !c.s.projectiles.length);
});

test('§20.8 / D16 fever: per-chapter kill steps, no refill while active, no coin doubling',()=>{
  assert.equal(FEVER.kills.length,CHAPTERS.length); assert.ok(FEVER.kills.every(n=>Number.isFinite(n) && n>0));
  assert.equal(FEVER.coins,1);
  assert.equal(feverKills(9),FEVER.kills.at(-1)); // endless reads the last entry
  const c=arena(3);
  killFever(c); near(c.s.fever.gauge,1/FEVER.kills[2]);
  c.s.fever.gauge=1-1e-12; killFever(c);
  assert.equal(c.s.fever.t,FEVER.duration); assert.equal(c.s.fever.gauge,0);
  for (let i=0;i<20;i++) killFever(c);
  assert.equal(c.s.fever.gauge,0);
});

test('§20.9 / D14 / D15 rare loud jackpots, fractional kill values and stars only on damaging towers',()=>{
  assert.deepEqual([LUCK.megaChance,LUCK.megaCoins],[0.004,40]);
  assert.ok(LUCK.goldCoins<LUCK.megaCoins);
  // Ten ants worth 0.3 each pay 3 acorns in total, not 10.
  const c=arena(); c.data.TUNING.coinMul=[0.3,0.3,0.3,0.3,0.3];
  let total=0;
  for (let i=0;i<10;i++) {
    const e=mob(c,'ant'); c.rng=1;
    // Skip lucky rolls so only the ordinary value counts.
    while (random({rng:c.rng})<LUCK.megaChance+COIN.goldChance) c.rng++;
    hit(c,e,payload(c,'hero','hero',null,999,'beam',true,'hero'),e.x,e.z); deaths(c);
    total+=c.events.filter(ev=>ev.type==='kill').at(-1).value;
  }
  assert.equal(total,Math.floor(10*ENEMIES.ant.coin*0.3+1e-9));
  // The crate's star needs a damaging tower; with only trees the reel skips it.
  const crateArena=arena(), h=crateArena.s.hero;
  crateArena.s.towers.push({id:50,plotId:'u',type:'tree',level:1,stars:0,branch:null,x:h.x+1,z:h.z,range:0,targetMode:'first',
    fireT:0,buildT:0,kills:0,dmgDealt:0,stunned:0,disabled:0,overdrive:0,wakeDwell:0,beams:[]});
  crateArena.towerById.set(50,crateArena.s.towers[0]);
  for (let seed=0;seed<40;seed++) {
    crateArena.rng=seed; crateArena.events=[];
    crateArena.s.crates.push({id:99,x:h.x,z:h.z,y:0,landed:true,ttl:10}); crates(crateArena);
    assert.notEqual(crateArena.events.find(e=>e.type==='crateRoll').result,'star');
  }
  assert.equal(crateArena.s.towers[0].stars,0);
});

test('§20.10 / D8 trees report yield and payback; payback includes the full cost even past the remaining story',()=>{
  const sim=createSim({seed:1}), card=sim.buildOptions('T1').find(o=>o.family==='tree');
  near(card.yieldPerWave,TOWERS.tree.levels[0].yield*TUNING.treeMul[0]);
  // v2: trees are a long investment (kills pay more, harvests less): a new tree repays in 8–11 waves.
  assert.ok(card.paybackWaves>=8 && card.paybackWaves<=11,'new tree '+card.paybackWaves);
  // Upgrades pay back in 4–6 waves of the raw table (golden pieces at their expected value).
  const levels=[...TOWERS.tree.levels,...TOWERS.tree.branches.A.levels];
  const value=b=>b.yield*(1+b.goldShare*(COIN.goldMul-1));
  for (let l=2;l<=5;l++) {
    const waves=levelCost('tree',l)/(value(levels[l-1])-value(levels[l-2]));
    assert.ok(waves>=4 && waves<=6,'tree Lv'+l+' '+waves);
  }
  const data=field([{groups:[g('mouse',1,'N',100)]},{groups:[g('mouse',1,'N',100)]}]);
  const late=createSim({data}); ok(late,{type:'skipIntro'});
  Object.assign(late.state.hero,{x:0,z:-5.8}); ticks(late,ticksFor(0.2));
  const option=late.buildOptions('P0').find(o=>o.family==='tree');
  assert.equal(option.paybackWaves,Math.ceil(option.cost/option.yieldPerWave));
  ok(late,{type:'build',plotId:'P0',family:'tree'});
  const info=late.towerInfo(late.state.towers[0].id);
  assert.ok(info.yieldPerWave>0 && info.wavesLeft<=2 && info.paybackWaves>info.wavesLeft && info.next.yieldPerWave>info.yieldPerWave);
  // The panel text names the same chapter-scaled harvest as yieldPerWave, now and for the next level.
  assert.ok(info.utility.includes('웨이브마다 도토리 '+Math.round(info.yieldPerWave)),info.utility);
  assert.ok(info.next.utility.includes('웨이브마다 도토리 '+Math.round(info.next.yieldPerWave)),info.next.utility);
  // Chapter 3 scales the harvest, so the raw data yield would differ there.
  const ch3=practiceSim(3,{seed:7}), grove=ch3.state.towers.find(t=>t.type==='tree'), row=ch3.towerInfo(grove.id);
  assert.notEqual(Math.round(row.yieldPerWave),TOWERS.tree.branches[grove.branch]?.levels[grove.level-4]?.yield ?? TOWERS.tree.levels[grove.level-1].yield);
  assert.ok(row.utility.includes('웨이브마다 도토리 '+Math.round(row.yieldPerWave)),row.utility);
});

test('§20.11 / D9 damage per acorn rises with level and stays within 1.35× of Lv1',()=>{
  for (const family of TOWER_ORDER) {
    const rows=efficiencyTable(family);
    if (!rows.length) continue;
    const pre=rows.filter(r=>!r.key);
    for (let i=1;i<pre.length;i++) assert.ok(pre[i].ratio>=pre[i-1].ratio-1e-9,family);
    for (const r of rows) assert.ok(r.ratio>=1-1e-9 && r.ratio<=EFFICIENCY.curve.at(-1)+1e-9,family+' '+(r.id??r.level)+' '+r.ratio);
    for (const key of ['A','B']) {
      const [lv4,lv5]=rows.filter(r=>r.key===key);
      // A branch keeps the rising shape: Lv4 at least halfway from the Lv3 to the Lv4 point of the curve.
      const floor=(EFFICIENCY.curve[2]+EFFICIENCY.curve[3])/2;
      assert.ok(lv5.ratio>=lv4.ratio && lv4.ratio>=floor-1e-9,family+key+' '+lv4.ratio);
    }
  }
  for (const id of ['prism','storm']) assert.ok(efficiencyTable(id==='prism'?'mirror':'shroom').some(r=>r.id===id));
});

test('§20.12 / D17 towerInfo next{} and perHundred, buildOptions perHundred',()=>{
  const data=field([{groups:[g('mouse',1,'N',100)]}]);
  const sim=createSim({data}); ok(sim,{type:'skipIntro'});
  Object.assign(sim.state.hero,{x:0,z:-5.8}); ticks(sim,ticksFor(0.2));
  const card=sim.buildOptions('P0').find(o=>o.family==='sling');
  near(card.perHundred,Math.round(card.dps/card.cost*1000)/10);
  ok(sim,{type:'build',plotId:'P0',family:'sling'});
  const info=sim.towerInfo(sim.state.towers[0].id), next=info.next;
  assert.equal(next.level,2); assert.equal(next.cost,info.nextCost);
  near(info.perHundred,Math.round(info.dps/levelCost('sling',1)*1000)/10);
  near(next.dpsGain,Math.round((next.dps-info.dps)/info.dps*1000)/1000);
  near(next.gainPerHundred,Math.round((next.dps-info.dps)/next.cost*1000)/10);
  assert.ok(next.perHundred>info.perHundred,'upgrades are more efficient');
  assert.ok(Number.isFinite(next.range) && Number.isFinite(next.rangeGain));
});

test('§20.13 targeting keeps its ids',()=>{
  const data=field([{groups:[g('mouse',1,'N',100)]}]);
  const sim=createSim({data}); ok(sim,{type:'skipIntro'});
  Object.assign(sim.state.hero,{x:0,z:-5.8}); ticks(sim,ticksFor(0.2));
  ok(sim,{type:'build',plotId:'P0',family:'sling'});
  for (const mode of ['first','last','strong','close']) ok(sim,{type:'targetMode',plotId:'P0',mode});
  assert.equal(sim.cmd({type:'targetMode',plotId:'P0',mode:'front'}).reason,'badArg');
});

test('§20.14 / D18 owned-card helper adds stacks like stat()',()=>{
  const rows=ownedEffects([{id:'slingRate',stacks:2},{id:'honeyQuick',stacks:2},{id:'wetShock',stacks:1},
    {id:'goldenAcorn',stacks:1},{id:'missing',stacks:1}],PERKS);
  assert.deepEqual(rows.map(r=>r.id),['slingRate','honeyQuick','wetShock','goldenAcorn']);
  // Two stacks add (two +20 % cards = +40 %), read from the card data so retuning keeps the rule.
  const mulOf=id=>PERKS.find(p=>p.id===id).effect.mul;
  const rate=2*(mulOf('slingRate')-1), quick=2*(mulOf('honeyQuick')-1);
  near(rows[0].effects[0].pct,rate); assert.ok(rows[0].summary.includes('+'+Math.round(rate*100)+'%'),rows[0].summary);
  near(rows[1].effects[0].pct,quick); assert.equal(rows[1].max,PERKS.find(p=>p.id==='honeyQuick').max);
  assert.ok(rows[2].summary.includes(String(Math.round(PERK_RULE.wetShock*100))),rows[2].summary);
  assert.equal(rows[3].effects.length,2);
  const sim=createSim({seed:1}); assert.deepEqual(sim.cardEffects(),[]);
  // Offer cards say how many are owned and the cap.
  const data=field([{groups:[g('mouse',1,'N',100)]}]); data.TUNING.xpBase=1;
  const save=createSim({data}).save(); save.checkpoints.wave.perks.pending=1;
  const game=createSim({data,save}); ok(game,{type:'skipIntro'});
  assert.ok(game.state.perks.offer.cards.every(card=>card.owned===0 && card.max>=1));
});

test('§20.15 staggering throws: 15 % for 1.5 s, bosses half, damage grows gently per stage',()=>{
  const c=arena(), e=mob(c,'mouse',10), boss=mob(c,'boar',0);
  Object.assign(c.s.hero,{x:e.x+1,z:e.z});
  act(c);
  for (let i=0;i<120;i++) projectiles(c);
  assert.ok(c.events.some(ev=>ev.type==='hit' && ev.id===e.id && ev.by==='hero')); // hits name their source
  moveEnemies(c); near(e.slow,HERO.stagger);
  const m=c.mob.get(e);
  assert.ok(m.slows.some(s=>s.amount===HERO.stagger && s.t<=HERO.staggerTime));
  hit(c,boss,{...payload(c,'hero','hero',null,1,'phys',true,'hero'),stagger:HERO.stagger,staggerT:HERO.staggerTime},boss.x,boss.z);
  near(boss.slow,HERO.stagger*HERO.bossStagger);
  const damage=ch=>{ const a=arena(ch); return import('../src/sim/combat.js').then(m=>m.heroDamage(a)); };
  return Promise.all([damage(1),damage(3)]).then(([one,three])=>near(three-one,2*HERO.chapterDmg));
});

function honeyGameData(groups=[g('mouse',5,'N',0,0),g('mouse',1,'E')]) {
  const data=field([{groups},{groups:[g('mouse',1,'N',100)]}]);
  data.MAP.paths[0].points[0]=[-10,-12];
  data.MAP.paths[1].points=[[-20,-12],[-20,12]];
  data.TUNING.speedMul=[0];
  return data;
}
function honeyGame(groups) {
  const sim=createSim({data:honeyGameData(groups)});
  ok(sim,{type:'skipIntro'}); ticks(sim,6);
  return sim;
}
test('§20.16 / D11 honey: densest group, pool + 1 s linger, half on bosses, 10 s cooldown persisted and held in replay',()=>{
  const sim=honeyGame();
  const s=sim.state, h=s.hero;
  Object.assign(h,{x:-10,z:-10});
  assert.equal(sim.cmd({type:'honey'}).ok,true);
  const ev=sim.drainEvents().find(e=>e.type==='honey');
  assert.equal(ev.hits,5); assert.equal(ev.effective,true); assert.equal(ev.boss,false);
  near(h.honeyCd,HONEY.cooldown); assert.equal(s.pools.length,1);
  assert.equal(sim.cmd({type:'honey'}).reason,'cooldown');
  ticks(sim,1);
  assert.ok(s.enemies.filter(e=>e.pathId==='N').every(e=>e.slow===HONEY.slow));
  ticks(sim,ticksFor(HONEY.time));
  assert.equal(s.pools.length,0);
  ticks(sim,ticksFor(HONEY.linger)+1);
  assert.ok(s.enemies.every(e=>e.slow<HONEY.slow));
  // Cooldown cards never go below the floor.
  assert.ok(HONEY.cooldown*(1-0.1*2)>=HONEY.minCooldown-1e-9);
  // The cooldown is saved and holds through the replay countdown.
  ok(sim,{type:'callWave'});
  const save=JSON.parse(JSON.stringify(sim.save())), cd=save.checkpoints.wave.hero.honeyCd;
  assert.ok(cd>0 && cd<HONEY.cooldown);
  const replay=createSim({data:honeyGameData(),save});
  ticks(replay,ticksFor(3)-1); near(replay.state.hero.honeyCd,cd);
  ticks(replay,2); assert.ok(replay.state.hero.honeyCd<cd);
  for (const change of [cp=>cp.hero.honeyCd=-1,cp=>cp.hero.honeyCd=HONEY.cooldown+1,cp=>cp.hero.stage=1]) {
    const bad=structuredClone(save); change(bad.checkpoints.wave);
    assert.throws(()=>createSim({data:honeyGameData(),save:bad}),/badSave/);
  }
});
test('§20.16 / D11 honey prefers a boss in reach and slows it by half',()=>{
  const sim=honeyGame([g('mouse',6,'N',0,0),g('boar',1,'E')]);
  const s=sim.state, boss=s.enemies.find(e=>e.boss);
  Object.assign(s.hero,{x:boss.x-2,z:boss.z+2});
  ok(sim,{type:'honey'});
  const ev=sim.drainEvents().find(e=>e.type==='honey');
  near(ev.x,boss.x); assert.equal(ev.boss,true);
  ticks(sim,1); near(boss.slow,HONEY.slow*HONEY.bossSlow);
});

test('§20.17 evolutions at levels 5/10/15/20: event, stage, second throw, flinch, bigger honey',()=>{
  assert.deepEqual([4,5,10,15,20].map(stageFor),[0,1,2,3,4]);
  const data=field([{groups:[g('mouse',3,'N',0,0)]},{groups:[g('mouse',1,'N',100)]}]);
  data.TUNING.xpBase=10; data.TUNING.xpGrowth=1; data.PERKS=[];
  const sim=createSim({data}), s=sim.state; ok(sim,{type:'skipIntro'});
  s.hero.xp=10*9.5; ticks(sim,1);
  const evolve=sim.drainEvents().filter(e=>e.type==='heroEvolve').map(e=>e.stage);
  assert.deepEqual(evolve,[1,2]); assert.equal(s.hero.stage,2);
  while (s.phase==='perk') ok(sim,{type:'pickPerk',offerId:s.perks.offer.id,index:0});
  // Stage 2: one cooldown cycle sends two pinecones at two animals.
  const mouse=s.enemies[0];
  Object.assign(s.hero,{x:mouse.x+1,z:mouse.z+1});
  sim.drainEvents(); ticks(sim,1);
  const shots=sim.drainEvents().filter(e=>e.type==='shot' && e.owner==='hero');
  assert.equal(shots.length,2); assert.notEqual(shots[0].targetId,shots[1].targetId);
  // The stage is saved, and a lagging saved stage is promoted from the level on load.
  ok(sim,{type:'callWave'});
  const save=JSON.parse(JSON.stringify(sim.save()));
  assert.equal(save.checkpoints.wave.hero.stage,2);
  save.checkpoints.wave.hero.stage=0;
  assert.equal(createSim({data,save}).state.hero.stage,2);
  // Stage 3 flinch: 0.4 s stop on crowned animals, not reduced by boss resistance, 4 s cooldown.
  const c=arena(), boss=mob(c,'boar',10);
  const p={...payload(c,'hero','hero',null,1,'phys',true,'hero'),flinch:HERO.flinch};
  hit(c,boss,p,boss.x,boss.z); near(boss.stunned,HERO.flinch);
  boss.stunned=0; hit(c,boss,p,boss.x,boss.z); assert.equal(boss.stunned,0);
  // Stage 4: the honey pool widens and lasts longer.
  const a=arena(); a.s.hero.stage=4; Object.assign(a.s.hero,{x:0,z:12});
  startHoney(a,{}); const pool=a.s.pools[0];
  near(pool.r,HONEY.evolvedRadius); near(pool.t,HONEY.evolvedTime);
});

test('§20.18 hero cards stay in the pool all run; honey cards cap at 2',()=>{
  const heroDmg=PERKS.find(p=>p.id==='heroDmg');
  assert.equal(heroDmg.lastOfferChapter,undefined);
  for (const id of ['honeyWide','honeyQuick']) {
    const card=PERKS.find(p=>p.id===id);
    assert.equal(card.max,2); assert.equal(card.effect.kind,'heroStat');
  }
  const c=arena(); c.s.perks.owned=[{id:'honeyWide',stacks:2},{id:'honeyQuick',stacks:2}]; refresh(c);
  startHoney(c,{});
  near(c.s.pools[0].r,HONEY.radius*1.5);
  near(c.s.hero.honeyCd,Math.max(HONEY.minCooldown,HONEY.cooldown*0.8));
});

test('§20.19 / D21 / D22 every story arrival leaves its burrow and the intro tour sweeps the new lanes',()=>{
  for (const w of WAVES.flat()) for (const group of w.groups) assert.equal(group.startD,undefined);
  for (const ch of CHAPTERS) {
    // v2.1: a chapter without a new road (5) sweeps the open ones.
    const toured=ch.newPaths.length ? ch.newPaths : MAP.paths.filter(p=>p.chapter<=ch.id).map(p=>p.id);
    assert.ok(ch.tour.paths.length && ch.tour.paths.every(id=>toured.includes(id)));
    assert.ok(ch.tour.seconds>0 && ch.tour.seconds<=WAVE.intro);
  }
  const groups=MAP.paths.flatMap(p=>[g('mouse',1,p.id),g('crow',1,p.id)]);
  const data={WAVES:WAVES.map(()=>[{groups,crunch:'pincer'}])};
  const lanes=routes(MAP);
  for (const [stage,grown] of [[4,''],[5,'N'],[6,'NE'],[7,'NEW'],[8,'NEWS']]) {
    const sim=practiceSim(stage,{seed:4,data});
    ok(sim,{type:'ready'});
    for (const tower of sim.state.towers) tower.stunned=10;
    sim.state.traps.length=0;
    // Keep the hero by the barn so the entrance remains clear for the whole merge.
    Object.assign(sim.state.hero,{x:MAP.barn.x,z:MAP.barn.z});
    for (const species of ['mouse','crow']) {
      sim.step(DT);
      const arrivals=sim.drainEvents().filter(e=>e.type==='spawn' && e.origin==='scheduled');
      assert.equal(arrivals.length,4);
      for (const mouth of MAP.burrows) {
        const animal=arrivals.find(e=>e.pathId===mouth.pathId);
        assert.equal(animal.enemy,species);
        const side=grown.includes(mouth.pathId) ? (species==='mouse' ? -1 : 1)*BURROW_GROWTH.laneOffset : 0;
        near(animal.x,mouth.x+side*Math.cos(mouth.yaw));
        near(animal.z,mouth.z-side*Math.sin(mouth.yaw));
      }
    }
    ticks(sim,ticksFor(0.4));
    for (const e of sim.state.enemies) {
      const centre=sampleRoute(lanes.get(e.pathId),e.d,{});
      const offset=Math.hypot(centre.x-e.x,centre.z-e.z);
      if (grown.includes(e.pathId)) assert.ok(offset>0 && offset<BURROW_GROWTH.laneOffset);
      else near(offset,0);
    }
    ticks(sim,ticksFor(1.8));
    assert.equal(sim.state.enemies.length,8,'stage '+stage);
    for (const e of sim.state.enemies) {
      assert.ok(e.d>=BURROW_GROWTH.mergeDistance);
      const centre=sampleRoute(lanes.get(e.pathId),e.d,{});
      near(e.x,centre.x); near(e.z,centre.z);
    }
  }
});

test('a grown mouth releases the forecast ground and air counts at their configured HP',()=>{
  const escorts=growthEscorts(5,0);
  const groups=[g('ant'),g('crow'),...escorts];
  const data={WAVES:WAVES.map((waves,i)=>i===4 ? [{groups,crunch:'pincer'}] : waves)};
  const sim=practiceSim(5,{seed:4,data});
  assert.deepEqual(sim.state.wave.preview[0].escorts,escorts.map(({enemy,count})=>({enemy,count})));
  ok(sim,{type:'ready'});
  const hp={ant:[],crow:[]};
  for (let i=0;i<ticksFor(12);i++) {
    sim.step(DT);
    for (const ev of sim.drainEvents()) if (ev.type==='spawn' && ev.origin==='scheduled') {
      hp[ev.enemy].push(sim.state.enemies.find(e=>e.id===ev.id).maxHp);
    }
  }
  for (const g of escorts) {
    const [base,...extra]=hp[g.enemy];
    assert.equal(extra.length,g.count);
    for (const value of extra) near(value,base*g.hpScale);
  }
});

test('§20.20 the first recommendation covers the most lane; hero starts beside it; the longer sling reaches the first mice before the old firing line',t=>{
  const sim=createSim({seed:2}), s=sim.state, first=sim.recommendPlotId();
  const lane=routes(MAP).get('N'), reach=TOWERS.sling.levels[0].range+0.5;
  const best=Math.max(...s.plots.filter(p=>p.open).map(p=>coverage(lane,p.x,p.z,reach)));
  assert.equal(first,'N3');
  const plot=s.plots.find(p=>p.id===first);
  near(coverage(lane,plot.x,plot.z,reach),best,1e-6);
  assert.ok(Math.hypot(s.hero.x-plot.padX,s.hero.z-plot.padZ)<=4);
  for (const skip of [true,false]) {
    const game=createSim({seed:2}), st=game.state;
    if (skip) ok(game,{type:'skipIntro'});
    let control=skip?0:null, firstShot=null, arrival=null;
    // Keep the original arrival window at the old firing line. The buff buys
    // the sling extra time to fire before the same mice reach that line.
    const oldRange=6.32;
    for (let i=0;i<ticksFor(60) && arrival===null;i++) {
      game.step(DT);
      if (control===null && st.phase!=='chapterIntro') control=st.t;
      for (const e of st.enemies) if (e.type==='mouse') {
        const distance=Math.hypot(e.x-plot.x,e.z-plot.z)-e.size;
        if (distance<=TOWERS.sling.levels[0].range) firstShot??=st.t;
        if (distance<=oldRange) arrival??=st.t;
      }
    }
    assert.ok(arrival!==null && firstShot!==null);
    const after=arrival-control;
    t.diagnostic('N3 firing range at '+(firstShot-control).toFixed(2)+' s, original line at '+after.toFixed(2)+' s');
    assert.ok(after>=15 && after<=20,(skip?'skipped':'watched')+' intro: '+after.toFixed(1)+' s');
    assert.ok(firstShot-control>=14 && firstShot-control<=20);
    assert.ok(firstShot<arrival-0.5);
  }
});

test('§20.D D3 control recovery: no new freeze or stun for 0.75 s; boss knockback capped at 3 m per 10 s',()=>{
  const c=arena(), e=mob(c,'mouse',20);
  const control=(fields)=>hit(c,e,{...payload(c,'hero','hero',null,0,'frost',true,'hero'),...fields},e.x,e.z);
  control({freeze:0.2});
  for (let i=0;i<ticksFor(0.2);i++) moveEnemies(c);
  assert.equal(e.frozen,0);
  control({freeze:1}); assert.equal(e.frozen,0);
  control({stun:1}); assert.equal(e.stunned,0);
  for (let i=0;i<ticksFor(STATUS.controlImmune);i++) moveEnemies(c);
  control({stun:0.3}); near(e.stunned,0.3);
  const b=arena(), boss=mob(b,'boar',40);
  let pushed=0;
  for (let i=0;i<40;i++) {
    const d=boss.d;
    hit(b,boss,{...payload(b,'hero','hero',null,0,'blast',true,'hero'),knock:5},boss.x,boss.z);
    pushed+=d-boss.d; b.mob.get(boss).knock=0; b.tick+=6;
  }
  assert.ok(pushed<=STATUS.bossKnockCap+1e-9 && pushed>0,'pushed '+pushed);
});

test('§20.D D3 staggered freeze fountains and coils cannot chain one stop past its longest application',()=>{
  const c=arena(), e=mob(c,'snail',5);
  e.hp=e.maxHp=1e7; e.armor=0;
  const control=fields=>hit(c,e,{...payload(c,'hero','hero',null,0,'frost',true,'hero'),...fields},e.x,e.z);
  const start=e.d;
  let stop=0, longest=0;
  // Two Lv5 freeze fountains a second apart (a 1.3 s freeze every second) and a coil stun between them.
  // The tick counter sits at its ceiling: stops are timed by the animal, not by the saturating clock.
  c.tick=2**40;
  for (let i=0;i<ticksFor(30);i++) {
    moveEnemies(c);
    if (i%60===0) control({freeze:1.3});
    if (i%60===40) control({stun:0.5});
    if (e.frozen || e.stunned) stop+=DT; else { longest=Math.max(longest,stop); stop=0; }
  }
  assert.ok(longest<=1.3+1e-6,'longest stop '+longest);
  assert.ok(e.d-start>=ENEMIES.snail.speed*30*0.4,'moved '+(e.d-start));
  // A stun landing late in a freeze cannot outlast it; an early one ends inside it.
  const f=arena(), m=mob(f,'mouse',5); m.hp=m.maxHp=1e6;
  const hold=fields=>hit(f,m,{...payload(f,'hero','hero',null,0,'frost',true,'hero'),...fields},m.x,m.z);
  hold({freeze:1.3});
  for (let i=0;i<ticksFor(1);i++) { f.tick++; moveEnemies(f); }
  hold({stun:0.5}); assert.equal(m.stunned,0);
  hold({freeze:1.3}); near(m.frozen,0.3,1e-6);
});

test('§20.D D12 a cone keeps its own cast’s allowance after the next cast starts; unknown casts deal nothing to bosses',()=>{
  const c=arena(SKILL_CHAPTER.ult), boss=mob(c,'boar',20);
  boss.hp=boss.maxHp=1000; boss.armor=0;
  const cone=castId=>hit(c,boss,{...payload(c,'hero','hero',null,400,'blast',true,'ult'),castId},boss.x,boss.z);
  const cast=()=>{ Object.assign(c.s.hero,{ult:1,ultReady:true,casting:0}); assert.equal(startUlt(c),undefined); return c.ultLedger.castId; };
  const a=cast();
  cone(a); near(boss.hp,1000-400*ULT.bossDamage);
  const b=cast();
  cone(a); near(boss.hp,1000-ULT.bossCap*1000); // the late cone of cast a only fills a's allowance
  cone(b); near(boss.hp,1000-ULT.bossCap*1000-400*ULT.bossDamage);
  const hp=boss.hp; cone(b+7); near(boss.hp,hp);
});

test('a rain still falling from the previous chapter loads at the next chapter’s opening (purses scale per chapter)',()=>{
  const save=practiceSim(2,{seed:7}).save(), cp=save.checkpoints.wave;
  assert.equal(cp.wave.latestIndex,-1);
  const purseIn=(ch,wave=cp.wave.latest)=>Math.max(1,Math.round((CRATE.money+CRATE.waveMoney*wave)*CRATE.scale*
    TUNING.coinMul[ch-1]/TUNING.coinMul[0]));
  const ticks=Math.round(CRATE.rainTime/DT), carried=Math.max(purseIn(1),purseIn(2));
  for (const target of [cp,save.checkpoints.chapter]) target.rain={ticks,remaining:carried};
  assert.doesNotThrow(()=>createSim({save}));
  const loaded=createSim({save:JSON.parse(JSON.stringify(createSim({save}).save()))});
  assert.equal(loaded.state.chapter,2);
  for (const target of [cp,save.checkpoints.chapter]) target.rain={ticks,remaining:carried+1};
  assert.throws(()=>createSim({save}),/badSave/);
  // Later in the chapter only the chapter's own purse is possible.
  const later=envelopeAt(save,cp.wave.latest+2), purse=purseIn(2,cp.wave.latest+1);
  later.checkpoints.wave.rain={ticks,remaining:purse};
  assert.doesNotThrow(()=>createSim({save:later}));
  if (carried>purse) {
    later.checkpoints.wave.rain={ticks,remaining:carried};
    assert.throws(()=>createSim({save:later}),/badSave/);
  }
});
// A copy of an opening save moved to a later wave of the same chapter (like save.test's envelope()).
function envelopeAt(save,next) {
  const copy=structuredClone(save), cp=copy.checkpoints.wave;
  cp.rain=null; copy.checkpoints.chapter=structuredClone(cp);
  Object.assign(cp.wave,{latest:next-1,latestIndex:next-2-save.checkpoints.wave.wave.latest,next,nextChampions:[]});
  cp.waveStart={called:false,bonus:0}; cp.tick+=600; cp.t+=10;
  return copy;
}

test('ladybugs skip a healthy crowd without scanning it and still tend the same eight wounded friends',()=>{
  const c=arena(), bug=mob(c,'ladybug',10);
  const healthy=Array.from({length:30},()=>mob(c,'snail',10)), hurt=Array.from({length:20},()=>mob(c,'snail',10));
  for (const e of hurt) e.hp=e.maxHp/2;
  moveEnemies(c);
  assert.equal(hurt.filter(e=>e.hp>e.maxHp/2).length,STATUS.healNeighbours);
  assert.ok(healthy.every(e=>e.hp===e.maxHp) && bug.hp===bug.maxHp);
  // The first eight in enemy order are chosen (the main grid's order).
  assert.ok(hurt.slice(0,STATUS.healNeighbours).every(e=>e.hp>e.maxHp/2));
  // 2,200 healthy healers in one clump: nothing to heal, so a tick costs almost nothing.
  const crowd=arena();
  for (let i=0;i<2200;i++) mob(crowd,'ladybug',10);
  moveEnemies(crowd);
  const t0=process.hrtime.bigint();
  for (let i=0;i<10;i++) moveEnemies(crowd);
  const ms=Number(process.hrtime.bigint()-t0)/1e6/10;
  assert.ok(ms<8,'healthy healer clump '+ms.toFixed(2)+' ms per tick');
});

function treeGame(trees) {
  const data=field(Array.from({length:40},()=>({groups:[g('mouse',1,'N',100)]})));
  const save=createSim({data,seed:2}).save(), cp=save.checkpoints.wave;
  for (const {plotId,level,branch=null} of trees) {
    const id=cp.nextId++;
    const invested=Array.from({length:level},(_,j)=>levelCost('tree',j+1)).reduce((a,b)=>a+b);
    cp.towers.push({id,plotId,type:'tree',level,branch,branchId:level>=4?TOWERS.tree.branches[branch].id:null,invested,
      targetMode:'first',dmgDealt:0,chapterDamage:0,kills:0,cooldown:0,pulses:0});
    cp.plots.find(p=>p.id===plotId).towerId=id;
  }
  save.checkpoints.chapter=cp;
  return createSim({data,save});
}
test('a market counts its harvest and clear bonus, and a save with a second tree is rejected',()=>{
  assert.throws(()=>treeGame([{plotId:'P0',level:5,branch:'B'},{plotId:'P2',level:3}]), /badSave/);
  const sim=treeGame([{plotId:'P2',level:3}]);
  const info=sim.towerInfo(sim.state.towers[0].id), market=TOWERS.tree.branches.B.levels[0];
  const choice=info.branchChoice.find(row=>row.key==='B');
  const expected=market.yield+market.waveBonus*(COIN.waveBase+COIN.waveStep*sim.state.wave.next);
  near(choice.yieldPerWave,Math.round(expected*10)/10);
  assert.equal(choice.paybackWaves,Math.ceil(choice.cost/(choice.yieldPerWave-info.yieldPerWave)));
});

test('§20.D D23 rules version 9 persists hero stage, honey cooldown, the champion plan and coin carry',()=>{
  assert.equal(RULES_VERSION,13);
  const save=createSim({seed:5}).save(), cp=save.checkpoints.wave;
  assert.deepEqual([cp.hero.stage,cp.hero.honeyCd,Array.isArray(cp.wave.nextChampions),typeof cp.coinCarry],[0,0,true,'object']);
  for (const change of [c=>c.hero.stage=-1,c=>c.hero.stage=1.5,c=>c.hero.honeyCd=NaN,c=>c.coinCarry={ant:1},
    c=>c.coinCarry={dragon:0.5},c=>c.wave.nextChampions=[[0,0]]]) {
    const bad=structuredClone(save); change(bad.checkpoints.wave); bad.checkpoints.chapter=bad.checkpoints.wave;
    assert.throws(()=>createSim({save:bad}),/badSave/);
  }
  assert.throws(()=>createSim({save:{...save,rules:8}}),/badSave/);
});

test('§20.D D24 a ladybug tends at most eight wounded neighbours',()=>{
  const c=arena();
  const bug=mob(c,'ladybug',10);
  const friends=Array.from({length:20},()=>mob(c,'snail',10));
  for (const e of friends) e.hp=e.maxHp/2;
  c.s.enemies.forEach(e=>{ c.grid.add(e); });
  moveEnemies(c);
  const healed=friends.filter(e=>e.hp>e.maxHp/2).length;
  assert.equal(healed,STATUS.healNeighbours);
  assert.equal(bug.hp,bug.maxHp);
});

test('normal bot clears chapter 1 and drops honey at least once per wave',()=>{
  const sim=createSim({seed:1,practice:true}), bot=createBot(sim,{skill:'normal',seed:1}), s=sim.state;
  let honey=0, waves=0;
  for (let i=0;i<4*60*12 && s.phase!=='chapterClear';i++) {
    bot.tick(0.25); sim.step(0.25);
    for (const e of sim.drainEvents()) { if (e.type==='honey') honey++; if (e.type==='waveStart') waves++; }
    assert.notEqual(s.phase,'lost');
  }
  assert.equal(s.phase,'chapterClear');
  assert.ok(honey>=waves,'honey '+honey+' / waves '+waves);
});
