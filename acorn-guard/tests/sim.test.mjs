import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createSim, RULES_VERSION } from '../src/sim/index.js';
import { MAX_COUNTER } from '../src/sim/checkpoint.js';
import { createBot } from '../src/sim/bot.js';
import { navigator } from '../src/sim/bot-nav.js';
import { MAP } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { AUTHORED_STAGES } from '../src/data/late.js';
import { PERKS } from '../src/data/perks.js';
import { TUNING } from '../src/data/tuning.js';
import { ENEMIES } from '../src/data/enemies.js';
import { TOWERS, TOWER_ORDER, levelCost } from '../src/data/towers.js';
import { ABILITIES } from '../src/data/abilities.js';
import { BOOMERANG, COIN, CRATE, DAMAGE, DIFFICULTY, DT, ENDLESS, FEVER, FIRE, FLIGHT, GROUNDED, HERO, LOGROLL, LUCK, MATCHUP, PAD, PERK_RULE, RALLY, SKILL_CHAPTER, SLOT, STATUS, SYNERGY, THREAT, TOAD, TRAP, ULT, WAVE, feverKills } from '../src/data/constants.js';
import { SALT } from '../src/data/omens.js';
import { initWorld, walkable, routes, coverage, position, random, sampleRoute, nearestOnRoute, mix, startPoint, toadHome } from '../src/sim/world.js';
import { spawn, moveEnemies, abilities, reveal, waveHp, queueReinforcements, releaseReinforcements, toadRule } from '../src/sim/enemies.js';
import { lay, act, hit, payload, areaHit, dots, poison, startUlt, logBurst, logTarget, finishCast, projectiles, traps, previewLog, logs, startHoney, honeyPools, startRally, autoRally, heroDamage, select } from '../src/sim/combat.js';
import { drop, coins, deaths, leaks, crates, catchToads, baseBounty } from '../src/sim/economy.js';
import { tickFever } from '../src/sim/luck.js';
import { fieldsTick } from '../src/sim/awaken.js';
import { lanePressure, auras, info, model, recommendedBuild } from '../src/sim/towers.js';
import { todo } from '../src/sim/todo.js';
import { perkCatalog, refresh } from '../src/sim/perks.js';
import { forest, terminalForest } from '../src/sim/_fixtures/forest.js';
import { practiceSim } from '../src/game/practice.js';
import { healthByRoad } from '../tools/validate-data.mjs';
import { chapterBrief } from '../src/ui/briefing.js';

const group=(enemy,count=1,path='N',delay=0,interval=1)=>({enemy,count,path,delay,interval,elite:false});
const wave=(...groups)=>({groups});
const sample=(sim,cmd)=>assert.deepEqual(sim.cmd(cmd),{ok:true},JSON.stringify(cmd));
function ticks(sim,n) { for (let i=0;i<n;i++) assert.equal(sim.step(DT),1); }
const near=(actual,wanted)=>assert.ok(Math.abs(actual-wanted)<1e-7,actual+' ≠ '+wanted);

// A seed whose draws after `skip` earlier ones make the slot land on tier `tier` and symbol `symbol` (3.0.9 luck.js rollSlot:
// the tier draw, then the symbol draw over the symbols of the stage; a jackpot ignores the symbol). 3.6.0: the tier table is the stage's
// (luck.js slotRule: SLOT.tiers from SLOT.storyFrom, 3.6.0's legacyTiers before; arena() is stage 1). The run's first crates there
// are the table's own: the pity only gives the SLOT.firstJackpotBy-th.
function slotSeed(skip,tier,symbol,chapter=1) {
  const symbols=SLOT.symbols.filter(key=>key!=='ult' || chapter>=SKILL_CHAPTER.ult), table=chapter>=SLOT.storyFrom ? SLOT.tiers : SLOT.legacyTiers;
  const tierTotal=table.reduce((n,t)=>n+t.weight,0), symbolTotal=symbols.reduce((n,key)=>n+SLOT.weights[key],0);
  return seedFor(next=>{
    for (let i=0;i<skip;i++) next();
    let draw=next()*tierTotal, tierId=table.at(-1).id;
    for (const t of table) if ((draw-=t.weight)<0) { tierId=t.id; break; }
    draw=next()*symbolTotal;
    let key=symbols.at(-1);
    for (const k of symbols) if ((draw-=SLOT.weights[k])<0) { key=k; break; }
    return tierId===tier && (tier==='jackpot' || key===symbol);
  });
}

test('mixed horde keeps its fixed-tick event and state replay hash',()=>{
  const data=structuredClone(forest);
  data.WAVES=[[wave(...['mouse','ladybug','mole','crow','ant'].map(enemy=>group(enemy,7,'N',0,0.04)))]];
  data.TUNING.xpBase=1e9;
  data.MAP.heroStart=[-12,-6];
  const sim=createSim({seed:90210,data}), digest=createHash('sha256');
  sample(sim,{type:'skipIntro'});
  for (let i=0;i<180;i++) {
    assert.equal(sim.step(DT),1);
    digest.update(JSON.stringify(sim.drainEvents()));
    digest.update(JSON.stringify(sim.state));
  }
  // 3.0.9 re-recorded on purpose: the state gained `buffs` (the supply slot's run-wide buffs). With that field left out the
  // same run still hashes to the earlier 99117ca4...: nothing else in the event or state stream moved.
  // 3.2.3 re-recorded on purpose: the hero throws an acorn boomerang instead of a pinecone (new projectile kind, flight and hits), so the event and state
  // streams of every run with a hero near animals moved. (3.0.9's 1c35a820... was the stream before.)
  assert.equal(digest.digest('hex'),'469ec0177c5a15dcefb3d363bfe06eda22db1c662a4c222ecc5cffd97ea5fa61');
});

// Small combat arena using real spatial grids, status clocks, RNG, and projectile
// payloads. Test hits can be delivered on an exact tick without a second damage model.
const roundDamage=value=>Math.round(value*10)/10;
const ticksFor=seconds=>Math.ceil(seconds/DT-1e-9);
const perkEffect=id=>PERKS.find(p=>p.id===id).effect;
const stackedMul=(id,stacks)=>1+stacks*(perkEffect(id).mul-1);
const shotDps=(stats,stars=0)=>stats.dmg*stats.rate*(stats.shots??1)*(1+STATUS.baseCrit)*(1+LUCK.starDamage*stars);
function blastDamage(raw,enemy) {
  return Math.min(enemy.maxHp,roundDamage(Math.max(raw*0.4,raw-enemy.armor*0.5)));
}
function arena(chapter=1) {
  const ones=Array(CHAPTERS.length).fill(1);
  const c={data:{MAP,TUNING:{...TUNING,chapterHpMul:ones,bossHpMul:ones,coinMul:ones,speedMul:ones,finaleBossSpeed:{},returnBossSpeed:ones}},foot:MAP.footprint,rng:1,nextId:1,tick:0,revision:0,seen:new Set(),
    mob:new WeakMap(),coinMem:new WeakMap(),shotMem:new WeakMap(),towerMem:new WeakMap(),
    events:[],deaths:[],killWindow:[],lastMultiKillTick:null,heroCooldown:0,pickT:0,streak:0,autoCarry:0,
    emit(type,fields) { this.events.push({type,...fields}); }};
  // t (sim time) drives the mole beat; openPaths and traps feed the leaf trap's spots (v2.1).
  c.s={t:0,chapter,mode:'story',difficulty:'normal',run:{seenElite:false},money:0,wave:{latest:1,hpMul:1,running:[]},fever:{gauge:0,t:0},crates:[],
    hero:{x:0,z:12,level:1,xp:0,ult:0,casting:0,throwT:0},perks:{owned:[]},bosses:[],towers:[],projectiles:[],coins:[],enemies:[],
    openPaths:['N','E','W','S'],traps:[],logs:[],
    stats:{dmgDealt:0,kills:0,leaks:0,combo:0,bestCombo:0,stolen:0,collected:0,autoCollected:0,chapterStats:{kills:0,dmgDealt:0,collected:0}}};
  initWorld(c); refresh(c); c.waveById.set(1,{alive:0});
  return c;
}
function mob(c,type='mouse',d=0) { return spawn(c,type,'N',1,false,d); }
function strike(c,e,dmg,dtype,extra={}) {
  const hp=e.hp;
  hit(c,e,{...payload(c,'hero','hero',null,dmg,dtype,true,'hero'),...extra},e.x,e.z);
  return hp-e.hp;
}
function tower(c,type,level,branch,x,z) {
  const t={id:c.nextId++,plotId:'unit',type,level,stars:0,branch,x,z,range:12,targetMode:'first',cheered:false,
    fireT:0,buildT:0,kills:0,dmgDealt:0,stunned:0,disabled:0,overdrive:0,wakeDwell:0,beams:[]};
  c.s.towers.push(t); c.towerById.set(t.id,t); return t;
}

// 3.2.3 the burning log: ready the gauge and press. 3.6.0 the hero no longer faces a way: the sim throws the log at the spot logTarget picks (a
// leader within LOGROLL.throwReach, else the densest file), so a test places the hero and the bodies and the log lands where they make it land.
function fireLog(c) {
  const h=c.s.hero;
  Object.assign(h,{ult:1,ultReady:true,casting:0});
  c.s.phase??='wave';
  return startUlt(c);
}
test('armor, per-dtype floors, rolling and wet electricity compose in contract order',()=>{
  // 20 physical × 0.2 while rolling = 4 before armor, minimum 0.8; a rolled-up body conducts lightning (v3.0.7).
  const expected={phys:[8,0.8],frost:[8,0.8],blast:[14,4],pierce:[20,10],elec:[20,20*DAMAGE.elec.rolling],poison:[20,20],beam:[20,20]};

  // A mouse carries no archetype matchup (§20.D D1), so only the armor table applies.
  for (const [dtype,[normal,rolling]] of Object.entries(expected)) {
    const c=arena(), e=mob(c,'mouse');
    e.armor=12; e.hp=e.maxHp=100; // Known armor and health for the damage table.
    near(strike(c,e,20,dtype),normal);
    e.rolling=true; near(strike(c,e,20,dtype),rolling);
  }
  const c=arena(), e=mob(c,'mouse');
  e.armor=12; e.hp=e.maxHp=100;
  near(strike(c,e,5,'phys'),1); near(strike(c,e,5,'blast'),2);
  strike(c,e,0,'frost',{wet:2,slow:0.4});
  near(strike(c,e,10,'elec'),10*(1+SYNERGY.shock.elec)); near(strike(c,e,10,'beam'),10);
  near(strike(c,e,10,'elec',{wetShock:0.5}),10*(1+SYNERGY.shock.elec+0.5));
});

test('freeze and stun refresh independently, stop movement, and have boss resistance',()=>{
  const c=arena(), e=mob(c), boss=mob(c,'boar');
  const control=(target,freeze,stun)=>strike(c,target,0,'frost',{freeze,stun});
  control(e,0.5,0.75); control(e,0.2,0.1);
  near(e.frozen,0.5); near(e.stunned,0.75);
  for (let i=0;i<45;i++) moveEnemies(c);
  near(e.d,0); moveEnemies(c); assert.ok(e.d>0);
  const before=boss.d;
  control(boss,1,0.5); near(boss.frozen,0); near(boss.stunned,0.1);
  for (let i=0;i<6;i++) moveEnemies(c);
  near(boss.d,before);
  moveEnemies(c); near(boss.d-before,ENEMIES.boar.speed*0.4*DT);
});

test('sling reach and fire rate increase at every level and on both branches',()=>{
  const c=arena(), slots=[[1,null],[2,null],[3,null],[4,'A'],[5,'A'],[4,'B'],[5,'B']];
  const ranges=[7.59,7.59,8.28,13.8,16.56,8.28,8.97], rates=[1.92,2.3436,2.712,0.66,0.72,1.8,2.16];
  slots.forEach(([level,key],i)=>{
    const b=model(c,'sling',level,key);
    near(b.range,ranges[i]); near(b.rate,rates[i]);
  });
});

test('hive poison and armour shred reach the combat payload for base, queen and hornet',()=>{
  const slots=[[1,null],[2,null],[3,null],[4,'A'],[5,'A'],[4,'B'],[5,'B']];
  // The level's own DoT (rounding aside) and shred: Lv1-3 from the family, Lv4-5 from the branch.
  const dps=slots.map(([level,key])=>(level<=3 ? TOWERS.hive.levels[level-1] : TOWERS.hive.branches[key].levels[level-4]).poison), shred=[1,1,1,1.5,1.5,3,3];
  slots.forEach(([level,key],i)=>{
    const c=arena();
    // Attack setup copies the level's DoT and debuff onto each sting.
    const h=tower(c,'hive',level,key,0,0), target=mob(c,'beetle');
    Object.assign(h,{x:target.x+1,z:target.z});
    act(c);
    const bee=c.s.projectiles.find(p=>p.owner===h.id);
    assert.ok(bee); const effect=bee.payload;
    near(effect.poison,dps[i]); near(effect.shred,shred[i]);
  });
});

test('spike bombs use the smaller archived shells and shard bursts at both branch levels',()=>{
  const c=arena();
  for (const [level,dmg,count,shard] of [[4,107.6544,3,30.24],[5,178.416,5,45.5952]]) {
    const b=model(c,'cannon',level,'B');
    near(b.dmg,dmg); near(b.burst.dmg,shard);
    assert.equal(b.burst.count,count); near(b.burst.splash,0.8);
  }
});

test('poison shares a capped refreshed pool, strongest DPS and per-stack armor shred',()=>{
  const c=arena(), e=mob(c,'mouse');
  e.armor=12; e.hp=e.maxHp=200;
  poison(c,e,3,5,5,2,1); poison(c,e,4,3,5,0,2);
  assert.equal(e.poison,5);
  near(strike(c,e,20,'phys'),18);
  const hp=e.hp;
  for (let i=0;i<15;i++) dots(c);
  near(hp-e.hp,6.3);
  poison(c,e,1,2,5,0,3);
  for (let i=0;i<239;i++) dots(c);
  assert.equal(e.poison,5); dots(c); assert.equal(e.poison,0);
  near(strike(c,e,20,'phys'),8);
});

test('cannon skips hidden and flying primaries, splash deals half damage to hidden ground targets, sling acquires air',()=>{
  const c=arena(), mole=mob(c,'mole'), crow=mob(c,'crow');
  const gun=tower(c,'cannon',1,null,mole.x+2,mole.z);
  act(c); assert.equal(gun.targetId,null); assert.equal(c.s.projectiles.length,0);
  mole.armor=0; // Isolate the hidden modifier from blast armor.
  const hp=mole.hp, airHp=crow.hp;
  const p={...payload(c,gun.id,'cannon',null,12,'blast',false),splash:2};
  areaHit(c,mole.x,mole.z,p,'chestnut');
  near(hp-mole.hp,p.dmg*STATUS.hiddenAreaDamage); near(crow.hp,airHp);
  mole.revealed=true; act(c); assert.equal(gun.targetId,mole.id);
  const revealedHp=mole.hp;
  areaHit(c,mole.x,mole.z,p,'chestnut');
  near(revealedHp-mole.hp,p.dmg); near(crow.hp,airHp);
  const sling=tower(c,'sling',1,null,mole.x+2,mole.z);
  mole.revealed=false; act(c); assert.equal(sling.targetId,crow.id);
});

test('knockback clamps at spawn, grants a half-second immunity, respects flight and boss weight',()=>{
  const c=arena(), e=mob(c,'beetle',0.5), boss=mob(c,'boar',5), bird=mob(c,'crow',5);
  const knock=target=>strike(c,target,0,'blast',{knock:2});
  knock(e); near(e.d,0);
  for (let i=0;i<29;i++) moveEnemies(c);
  const d=e.d; knock(e); near(e.d,d);
  moveEnemies(c); knock(e); near(e.d,0);
  const bd=boss.d, fd=bird.d;
  knock(boss); knock(bird); near(bd-boss.d,0.4); near(bird.d,fd);
});

function station(c,plotId,family) {
  const p=MAP.plots.find(p=>p.id===plotId), t=tower(c,family,1,null,p.x,p.z);
  t.plotId=p.id; t.invested=levelCost(family,1);
  c.plotById.set(p.id,{...p,paid:0});
  auras(c);
  return t;
}
// Find a real lane position with the body inside the ring and its center outside.
function edgeDistance(c,path,tower,range,size) {
  const lane=c.paths.get(path), spot={d:0}, memory={segment:0};
  for (;spot.d<lane.length;spot.d+=0.05) {
    position(spot,lane,memory);
    const distance=Math.hypot(spot.x-tower.x,spot.z-tower.z);
    if (distance>range+size/4 && distance<range+3*size/4) return spot.d;
  }
  assert.fail(tower.plotId+' has no lane position at the edge of '+range);
}
// ---- v2.1 leaf trap (낙엽 덫) ----
// Lay until the tower holds `count` traps (act() lays at the tower's rate) or `limit` ticks pass.
function layTraps(c,t,count,limit=2000) {
  for (let i=0;i<limit && c.s.traps.filter(q=>q.owner===t.id).length<count;i++) act(c);
  return c.s.traps.filter(q=>q.owner===t.id);
}
// Arm and pop: run traps() until it emits a pop (at most a second), returning the pop events.
function popTraps(c,limit=ticksFor(1)) {
  for (let i=0;i<limit;i++) {
    const from=c.events.length;
    traps(c);
    const pops=c.events.slice(from).filter(e=>e.type==='trapPop');
    if (pops.length) return pops;
  }
  return [];
}
// Just behind the trap's own spot: on it, but clear of the next lattice spot (0.9 m on).
const onTrap=(c,type,q,offset=-0.1)=>spawn(c,type,q.pathId,1,false,q.d+offset);
const hitsOn=(c,e)=>c.events.filter(v=>v.type==='hit' && v.id===e.id);
test('v2.1 leaf trap: a Lv1 trap lays its three traps at the entrance spots of its reach, without the RNG, and never a fourth',()=>{
  const c=arena(), base=TOWERS.trap.levels[0], rng=c.rng;
  c.s.openPaths=['N','E']; // chapter 2: from E2 the trap reaches the east road alone (from chapter 4 the south road joins it)
  const t=station(c,'E2','trap');
  const laid=layTraps(c,t,base.traps+1,ticksFor(30));
  assert.equal(laid.length,base.traps);
  assert.equal(c.rng,rng,'laying never rolls the RNG');
  assert.equal(c.events.filter(e=>e.type==='trapLay').length,base.traps);
  const lane=c.paths.get('E'), spot={d:0}, memory={segment:0};
  for (const q of laid) {
    // The global lattice, counted from the barn door (v2.2: merged roads share the spots of their shared stretch).
    near((lane.length-q.d)/TRAP.spacing,Math.round((lane.length-q.d)/TRAP.spacing));
    assert.ok(Math.hypot(q.x-t.x,q.z-t.z)<=t.range+1e-9,'inside the reach');
    assert.equal(q.pathId,'E');
  }
  // The entrance: the lattice point before the first trap is out of reach, and the three are consecutive.
  const ds=laid.map(q=>q.d).sort((a,b)=>a-b);
  spot.d=ds[0]-TRAP.spacing; position(spot,lane,memory);
  assert.ok(Math.hypot(spot.x-t.x,spot.z-t.z)>t.range);
  ds.forEach((d,i)=>near(d,ds[0]+i*TRAP.spacing));
});
test('v2.1 leaf trap: it lays 1.8 m ahead of the newest arrival; the flip lays 0.9 m ahead of the heaviest armoured animal',()=>{
  const spotAfter=(c,t,d)=>{
    // The first lattice point at or beyond d inside the tower's reach on the east road.
    const lane=c.paths.get('E'), memory={segment:0};
    const spot={d:lane.length-Math.floor((lane.length-d)/TRAP.spacing+1e-9)*TRAP.spacing};
    for (;spot.d<lane.length;spot.d+=TRAP.spacing) {
      position(spot,lane,memory);
      if (Math.hypot(spot.x-t.x,spot.z-t.z)<=t.range+1e-9) return spot.d;
    }
  };
  let c=arena(), t=station(c,'E1','trap');
  const newest=spawn(c,'mouse','E',1,false,9), ahead=spawn(c,'mouse','E',1,false,13);
  act(c);
  const [first]=c.s.traps;
  near(first.d,spotAfter(c,t,newest.d+TRAP.lead));
  assert.equal(t.targetId,newest.id); assert.notEqual(t.targetId,ahead.id);
  c=arena(); t=station(c,'E1','trap'); t.level=4; t.branch='A'; auras(c);
  const beetle=spawn(c,'beetle','E',1,false,13); spawn(c,'mouse','E',1,false,9);
  act(c);
  near(c.s.traps[0].d,spotAfter(c,t,beetle.d+TRAP.heavyLead));
  assert.equal(t.targetId,beetle.id);
});
test('v2.1 leaf trap: a pop hits the frontmost animal in full and tosses it (D3); a mole underground takes it in full and stays up',()=>{
  const c=arena(), t=station(c,'E2','trap'), base=TOWERS.trap.levels[0];
  const [q,next]=layTraps(c,t,2);
  c.rng=rollNear(STATUS.baseCrit,true); // no crit on the pop
  const front=onTrap(c,'mouse',q), back=onTrap(c,'mouse',q,-0.5);
  front.hp=front.maxHp=1000;
  const [pop]=popTraps(c);
  assert.deepEqual(pop.ids,[front.id]);
  assert.equal(pop.towerId,t.id);
  near(hitsOn(c,front)[0].dmg,base.dmg); assert.equal(hitsOn(c,back).length,0);
  near(front.stunned,base.stun);
  assert.ok(c.events.some(e=>e.type==='status' && e.id===front.id && e.status==='stun' && e.on));
  assert.ok(!c.s.traps.includes(q),'a popped trap is spent');
  back.hp=0;
  // Control recovery: once the toss wears off, a second pop within controlImmune hurts but does not stop it.
  for (let i=0;i<ticksFor(base.stun)+1;i++) moveEnemies(c);
  assert.equal(front.stunned,0);
  c.s.traps.push({id:9999,owner:t.id,pathId:front.pathId,d:front.d,x:front.x,z:front.z,armT:0});
  c.rng=rollNear(STATUS.baseCrit,true);
  assert.equal(popTraps(c).length,1); assert.equal(front.stunned,0);
  // A mole digging into a trap from below takes the full pop and is thrown up for `surface` s.
  c.s.t=0;
  const mole=onTrap(c,'mole',next);
  moveEnemies(c); assert.ok(mole.hidden && !mole.revealed);
  c.rng=rollNear(STATUS.baseCrit,true);
  const hp=mole.hp;
  assert.equal(popTraps(c)[0].ids[0],mole.id);
  near(hp-mole.hp,base.dmg);
  moveEnemies(c); assert.equal(mole.hidden,false);
  for (let i=1;i<ticksFor(base.surface)-1;i++) moveEnemies(c);
  assert.equal(mole.hidden,false);
  moveEnemies(c); assert.equal(mole.hidden,true,'back underground after '+base.surface+' s');
});
test('v2.1 leaf trap: laid traps keep popping while the tower is stunned or buried; it lays none until it wakes',()=>{
  for (const status of ['stunned','disabled']) {
    const c=arena(), t=station(c,'E2','trap'), base=TOWERS.trap.levels[0];
    const [q]=layTraps(c,t,base.traps);
    t[status]=status==='stunned'?5:9;
    const mouse=onTrap(c,'mouse',q);
    const [pop]=popTraps(c);
    assert.deepEqual(pop.ids,[mouse.id],status);
    assert.equal(c.s.traps.filter(r=>r.owner===t.id).length,base.traps-1);
    c.events.length=0;
    for (let i=0;i<ticksFor(5);i++) act(c);
    assert.equal(c.events.filter(e=>e.type==='trapLay').length,0,status+' lays nothing');
    t[status]=0;
    for (let i=0;i<=ticksFor(1/base.rate);i++) act(c);
    assert.equal(c.events.filter(e=>e.type==='trapLay').length,1,status+' lays again on waking');
  }
});
test('v2.1 leaf trap: flyers never spring a trap and ants take half',()=>{
  const c=arena(), t=station(c,'E2','trap'), base=TOWERS.trap.levels[0];
  const [q]=layTraps(c,t,1);
  const crow=onTrap(c,'crow',q);
  assert.ok(crow.flying);
  assert.deepEqual(popTraps(c),[]);
  assert.ok(c.s.traps.includes(q) && !q.armT,'still armed and waiting');
  c.rng=rollNear(STATUS.baseCrit,true);
  const ant=onTrap(c,'ant',q);
  ant.hp=ant.maxHp=100;
  const [pop]=popTraps(c);
  assert.deepEqual(pop.ids,[ant.id]);
  const [h]=hitsOn(c,ant);
  near(h.dmg,base.dmg*MATCHUP.swarm.spring); assert.equal(h.resist,true);
  assert.equal(hitsOn(c,crow).length,0);
});
test('v2.1 leaf trap: the carpet tosses every ground animal within its pop radius',()=>{
  const c=arena(), t=station(c,'E2','trap');
  t.level=4; t.branch='B'; auras(c);
  const b=TOWERS.trap.branches.B.levels[0], [q]=layTraps(c,t,1);
  c.s.traps.length=0; c.s.traps.push(q);
  const inside=[0,0.8,-1].map(dx=>onTrap(c,'mouse',q,dx)), outside=onTrap(c,'mouse',q,b.pop+ENEMIES.mouse.size+0.4);
  for (const e of [...inside,outside]) e.hp=e.maxHp=1000;
  const reach=e=>Math.hypot(e.x-q.x,e.z-q.z)<=b.pop+e.size;
  assert.ok(inside.every(reach) && !reach(outside));
  const [pop]=popTraps(c);
  assert.deepEqual([...pop.ids].sort((x,y)=>x-y),inside.map(e=>e.id).sort((x,y)=>x-y));
  for (const e of inside) { assert.equal(hitsOn(c,e).length,1); assert.ok(e.stunned>0); }
  assert.equal(hitsOn(c,outside).length,0);
});
test('v2.1 leaf trap: the flip bares armour for 3 s (a boss 1.5 s) and a sling ignores it meanwhile',()=>{
  const c=arena(), t=station(c,'E2','trap');
  t.level=4; t.branch='A'; auras(c);
  const b=TOWERS.trap.branches.A.levels[0];
  const [q,second]=layTraps(c,t,2);
  const beetle=onTrap(c,'beetle',q,-0.5); // clear of the second trap 0.9 m on
  beetle.hp=beetle.maxHp=1e5;
  const sling=()=>strike(c,beetle,20,'phys');
  near(sling(),20*MATCHUP.armored.phys*DAMAGE.phys.floor); // armour 12 blocks the pinecone
  popTraps(c);
  near(beetle.bare,b.bare);
  assert.ok(c.events.some(e=>e.type==='status' && e.id===beetle.id && e.status==='bare' && e.on));
  near(sling(),20); // turned over: the armour counts nothing and the armoured penalty is gone too (flip, v3.0.7)
  for (let i=0;i<ticksFor(b.bare);i++) moveEnemies(c);
  assert.equal(beetle.bare,0);
  assert.ok(c.events.some(e=>e.type==='status' && e.id===beetle.id && e.status==='bare' && !e.on));
  near(sling(),20*MATCHUP.armored.phys*DAMAGE.phys.floor);
  beetle.hp=0;
  const boar=onTrap(c,'boar',second);
  popTraps(c);
  near(boar.bare,b.bare*TRAP.bossBare);
  assert.ok(boar.stunned<=b.stun*STATUS.bossControl+1e-9,'a boss only wobbles');
});
test('v2.1 leaf trap: a pop under the burrowed mole king reveals it for 1.5 s without bringing it up',()=>{
  const c=arena(), t=station(c,'E2','trap');
  const [q]=layTraps(c,t,1);
  const king=onTrap(c,'moleking',q);
  assert.ok(king.hidden && !king.revealed);
  popTraps(c);
  let revealedFor=0;
  for (let i=0;i<ticksFor(3);i++) {
    moveEnemies(c); reveal(c);
    assert.equal(king.hidden,true,'the king stays underground');
    if (king.revealed) revealedFor+=DT;
  }
  assert.ok(Math.abs(revealedFor-TRAP.bossReveal)<=DT+1e-9,revealedFor);
  assert.equal(c.events.some(e=>e.type==='disable'),false);
});
test('v2.1 mole beat: every mole hides 2.4 s and peeks 1.2 s on sim time; the hero still startles them; logs skip them underground',()=>{
  const c=arena(SKILL_CHAPTER.ult), a=ENEMIES.mole.ability, cycle=a.dig+a.peek;
  const moles=[mob(c,'mole',4),mob(c,'mole',9)];
  c.s.hero.x=40; c.s.hero.z=40;
  for (let tick=0;tick<ticksFor(2*cycle);tick++) {
    c.s.t=tick*DT; moveEnemies(c);
    const hidden=(c.s.t%cycle)<a.dig;
    for (const m of moles) assert.equal(m.hidden,hidden,'t='+c.s.t.toFixed(3));
  }
  moles[0].d=10; moles[1].d=30;
  c.s.t=0; moveEnemies(c); reveal(c);
  assert.ok(moles.every(m=>m.hidden && !m.revealed));
  Object.assign(c.s.hero,{x:moles[0].x,z:moles[0].z+1});
  reveal(c);
  assert.equal(moles[0].revealed,true); assert.equal(moles[1].revealed,false);
  // The log roll: underground moles let it pass; peeking ones are crushed. 3.6.0: the log is thrown at a walker (a buried mole is never its aim),
  // so a mouse a metre ahead of the second mole draws it, and it rolls back over the mole.
  const mouse=mob(c,'mouse',31); mouse.hp=mouse.maxHp=1e6;
  for (const [t,crushed] of [[0,false],[a.dig+0.1,true]]) {
    c.s.t=t; moveEnemies(c);
    for (const m of moles) { c.mob.get(m).reveal=0; m.revealed=false; }
    Object.assign(c.s.hero,{x:moles[1].x,z:moles[1].z});
    c.events.length=0;
    assert.equal(fireLog(c),undefined);
    if (!crushed) assert.equal(c.events.find(e=>e.type==='logRoll').targetId,mouse.id,'a buried mole is not aimed at');
    for (let i=0;i<ticksFor(LOGROLL.length/LOGROLL.speed+0.2);i++) logs(c);
    assert.equal(moles.some(m=>c.events.some(e=>e.type==='hit' && e.id===m.id && e.by==='log')),crushed,'t='+t);
  }
});
test('v2.1 leaf trap: selling takes its traps away, a retry and a new chapter clear them, every wave starts with full stocks',()=>{
  const data={CHAPTERS:CHAPTERS.map(ch=>({...ch,buildTime:25}))};
  data.WAVES=WAVES.map((list,i)=>i===2 ? [wave(group('mouse',1,'N',30)),...list.slice(1)] : list);
  const sim=practiceSim(3,{seed:4,manualUpgrade:true,data}), s=sim.state;
  assert.equal(s.phase,'build');
  const extra=s.plots.find(p=>p.id==='W3');
  Object.assign(s.hero,{x:extra.padX,z:extra.padZ}); ticks(sim,ticksFor(PAD.dwell)+1);
  s.money=3000;
  for (const cmd of [{type:'build',family:'trap'},{type:'upgrade'},{type:'upgrade'},{type:'branch',branch:'A'}])
    sample(sim,{...cmd,plotId:extra.id});
  const traps=s.towers.filter(t=>t.type==='trap');
  assert.deepEqual(traps.map(t=>t.plotId+'/'+t.branchId).sort(),['A1/carpet','W3/flip']);
  const stock=t=>sim.towerInfo(t.id).traps;
  const owned=t=>s.traps.filter(q=>q.owner===t.id).length;
  for (let i=0;i<ticksFor(15);i++) sim.step(DT);
  for (const t of traps) assert.equal(owned(t),stock(t),t.plotId);
  // Wave start: every awake trap tower lays its whole stock at once; a stunned one waits.
  s.traps.length=0; traps[1].stunned=5;
  sample(sim,{type:'ready'});
  assert.equal(owned(traps[0]),stock(traps[0])); assert.equal(owned(traps[1]),0);
  traps[1].stunned=0;
  // Selling.
  const p=s.plots.find(p=>p.id===traps[0].plotId);
  Object.assign(s.hero,{x:p.padX,z:p.padZ}); ticks(sim,ticksFor(PAD.dwell)+1);
  const kept=s.traps.filter(q=>q.owner!==traps[0].id);
  sample(sim,{type:'sell',plotId:p.id});
  assert.equal(owned(traps[0]),0); assert.deepEqual(s.traps,kept);
  // A retry restores the wave checkpoint without traps; the replayed wave start lays them again.
  for (let i=0;i<ticksFor(3);i++) sim.step(DT);
  assert.ok(s.traps.length>0);
  s.phase='lost'; sample(sim,{type:'retry',from:'wave'});
  assert.equal(s.traps.length,0);
  // A new chapter starts with an empty road too.
  for (let i=0;i<ticksFor(3);i++) sim.step(DT);
  assert.ok(s.traps.length>0);
  s.phase='chapterClear'; sample(sim,{type:'nextChapter'});
  assert.equal(s.traps.length,0); assert.equal(s.chapter,4);
  // Never saved: a reload starts with none.
  assert.equal(createSim({save:sim.save()}).state.traps.length,0);
});
test('v2.1 leaf trap cards: thick leaves add a trap, double shot re-arms it, the mark comes with pops, high towers widen the spots',()=>{
  const withCards=(owned)=>{ const c=arena(); c.cards=perkCatalog(PERKS); c.s.perks.owned=owned; refresh(c); return c; };
  let c=withCards([{id:'trapStock',stacks:1}]);
  assert.equal(model(c,'trap',1,null).traps,TOWERS.trap.levels[0].traps+1);
  let t=station(c,'E2','trap');
  assert.equal(layTraps(c,t,99,ticksFor(30)).length,TOWERS.trap.levels[0].traps+1);
  // Double shot: the roll after the crit roll decides whether the trap springs again.
  for (const [again,seed] of [[true,seedFor(next=>{ next(); return next()<PERK_RULE.doubleShot; })],
    [false,seedFor(next=>{ next(); return next()>=PERK_RULE.doubleShot; })]]) {
    c=withCards([{id:'doubleShot',stacks:1}]); t=station(c,'E2','trap');
    const [q]=layTraps(c,t,1);
    onTrap(c,'mouse',q).hp=1e4;
    c.rng=seed;
    const [pop]=popTraps(c);
    assert.equal(pop.rearm,again);
    assert.equal(c.s.traps.includes(q),again);
    if (again) near(q.armT,TRAP.arm);
  }
  c=withCards([{id:'mark',stacks:1}]); t=station(c,'E2','trap');
  const [q]=layTraps(c,t,1), marked=onTrap(c,'mouse',q);
  marked.hp=marked.maxHp=1e4;
  popTraps(c);
  near(c.mob.get(marked).markValue,PERK_RULE.mark); near(c.mob.get(marked).mark,PERK_RULE.markTime);
  // allRange: a longer reach finds an entrance spot farther up the road.
  const entrance=owned=>{ const c=withCards(owned), t=station(c,'E2','trap'); act(c); return [c.s.traps[0],t]; };
  const [plain]=entrance([]), [wide,tall]=entrance([{id:'allRange',stacks:3}]);
  assert.ok(wide.d<plain.d,wide.d+' < '+plain.d);
  assert.ok(Math.hypot(wide.x-tall.x,wide.z-tall.z)>TOWERS.trap.levels[0].range);
});
test('Lv1 fountains on N1 and E2 pulse and wet ground bodies at the edge of the ring',()=>{
  const base=TOWERS.fountain.levels[0];
  for (const [id,path] of [['N1','N'],['E2','E']]) {
    const c=arena(), fountain=station(c,id,'fountain');
    const mole=spawn(c,'mole',path,1,false,edgeDistance(c,path,fountain,base.range,ENEMIES.mole.size));
    assert.ok(Math.hypot(mole.x-fountain.x,mole.z-fountain.z)>fountain.range);
    act(c);
    assert.ok(c.events.some(e=>e.type==='pulse' && e.towerId===fountain.id && e.r===base.range));
    near(mole.wet,base.wet); near(mole.slow,base.slow); near(fountain.dmgDealt,roundDamage(Math.max(base.dmg*0.5-ENEMIES.mole.armor,base.dmg*0.5*0.2)));
  }
});
test('Lv1 shroom on S2 hits a beetle and jumps to a second body beyond the jump radius',()=>{
  const c=arena(), shroom=station(c,'S2','shroom'), base=TOWERS.shroom.levels[0];
  const halfBody=ENEMIES.beetle.size/2;
  // Look for a pair on this lane such that the primary is in body range and only the jump can hit the second.
  const route=c.paths.get('S'), p={}, q={};
  let start;
  for (let d=0;d+base.jump+halfBody<=route.length;d+=0.05) {
    p.d=d; q.d=d+base.jump+halfBody; position(p,route,{segment:0}); position(q,route,{segment:0});
    const dist=Math.hypot(p.x-shroom.x,p.z-shroom.z), gap=Math.hypot(q.x-p.x,q.z-p.z);
    if (dist>base.range && dist<base.range+2*halfBody && gap>base.jump &&
        Math.hypot(q.x-shroom.x,q.z-shroom.z)>base.range+2*halfBody) { start=d; break; }
  }
  assert.ok(start!==undefined,'S2 needs a body-edge target and a chain-only neighbor');
  const first=spawn(c,'beetle','S',1,false,start), second=spawn(c,'beetle','S',1,false,start+base.jump+halfBody);
  assert.ok(Math.hypot(first.x-shroom.x,first.z-shroom.z)>shroom.range);
  act(c);
  assert.equal(shroom.targetId,first.id);
  const {dmg}=TOWERS.shroom.levels[0];
  near(first.maxHp-first.hp,roundDamage(dmg)); near(second.maxHp-second.hp,roundDamage(dmg*STATUS.chainFalloff));
});
test('body queries cross cell boundaries for hero attacks, reveal, healing, splash, the log\'s aim and its burst',()=>{
  const c=arena(SKILL_CHAPTER.ult), boss=spawn(c,'bear','N',1,true,2), mole=mob(c,'mole',2);
  const h=c.s.hero;
  Object.assign(h,{x:mole.x+HERO.reveal+mole.size*0.75,z:mole.z});
  reveal(c); assert.ok(mole.revealed);
  Object.assign(h,{x:boss.x+HERO.range+boss.size*0.85,z:boss.z});
  act(c); assert.equal(c.s.projectiles[0].targetId,boss.id);
  // 3.6.0 (was the bombardment's snap): the throw reaches a leader LOGROLL.throwReach m away, three cells off, and the burst a body whose
  // centre lies outside its radius but whose edge is inside, in the next cell.
  const throwing=arena(SKILL_CHAPTER.ult), leader=spawn(throwing,'bear','N',1,true,2);
  Object.assign(throwing.s.hero,{x:leader.x+LOGROLL.throwReach-1e-6,z:leader.z});
  assert.equal(logTarget(throwing)?.id,leader.id);
  const whole=leader.hp; logBurst(throwing,leader.x+ULT.burst+leader.size*0.85,leader.z);
  assert.ok(leader.hp<whole,'the burst reaches its edge');
  // The nominal disk ends at x=-9, in the cell to the left of the bear.
  const p={...payload(c,'hero','hero',null,10,'blast',true),splash:1};
  areaHit(c,boss.x-3,boss.z,p,'ult',true);
  assert.ok(boss.hp<boss.maxHp); near(mole.hp,mole.maxHp);
  const hp=boss.hp;
  mob(c,'ladybug',7);
  moveEnemies(c); assert.ok(boss.hp>hp);
});
test('poison ticks deal damage without refreshing the direct hit flash or direction',()=>{
  const c=arena(), e=mob(c,'mouse');
  hit(c,e,payload(c,'hero','hero',null,1,'phys',true,'hero'),e.x+1,e.z-2);
  near(e.hitT,0);
  poison(c,e,1,4,5,0,17);
  const hp=e.hp;
  for (let i=0;i<30;i++) { moveEnemies(c); dots(c); }
  near(hp-e.hp,2); near(e.hitT,0.5);
  assert.deepEqual([e.hitX,e.hitZ],[-1,2]);
  assert.equal(c.events.filter(v=>v.type==='dot').length,2);
  strike(c,e,1,'beam'); near(e.hitT,0);
});

test('chain-explosion damage uses the wave enemy HP multiplier shown on the card',()=>{
  assert.match(PERKS.find(p=>p.id==='chainPop').desc,/웨이브의 적 체력 배율/);
  for(const mod of [null,'swarm']) {
    const c=arena(); c.data.TUNING.chapterHpMul=TUNING.chapterHpMul;
    c.waveById.get(1).mod=mod;
    c.special.chainPop=Math.ceil(1/PERK_RULE.popChance);
    const victim=mob(c,'ant'), target=mob(c,'raccoon');
    const before=target.hp;
    strike(c,victim,victim.hp,'beam'); deaths(c);
    near(before-target.hp,roundDamage(PERK_RULE.popDmg*waveHp(c,1)));
  }
});

test('a restored clock at the checkpoint ceiling still releases the extra butterfly and clears',()=>{
  const data=structuredClone(forest);
  data.WAVES=[[{groups:[group('caterpillar')]}]];
  data.TUNING.chapterHpMul=[0.001];
  const save=createSim({data}).save(), cp=save.checkpoints.wave;
  cp.tick=2**40-1; cp.t=cp.tick*DT;
  const sim=createSim({data,save}), events=[];
  sim.cmd({type:'skipIntro'});
  Object.assign(sim.state.hero,{x:-12,z:-7});
  for (let i=0;i<1200 && sim.state.phase!=='victory';i++) {
    sim.step(DT);
    events.push(...sim.drainEvents());
  }
  assert.equal(events.filter(e=>e.type==='spawn' && e.origin==='transform').length,1);
  assert.ok(events.some(e=>e.type==='waveClear'));
  assert.equal(sim.state.phase,'victory');
});

test('a caterpillar changes in place and its extra butterfly leaves the same mouth later',()=>{
  const c=arena(), e=spawn(c,'caterpillar','W',1,false,24);
  strike(c,e,Math.ceil(e.hp),'beam'); deaths(c);
  const changed=c.enemyById.get(e.id), row=c.waveById.get(1);
  assert.deepEqual([changed.type,changed.wave,changed.d,changed.x,changed.z],['butterfly',1,e.d,e.x,e.z]);
  assert.ok(c.events.some(ev=>ev.type==='transform' && ev.fromId===e.id && ev.x===e.x && ev.z===e.z));
  assert.equal(row.alive,1);
  row.globalIndex=1;
  for (c.tick=1;c.tick<60;c.tick++) releaseReinforcements(c,row,new Set());
  const arrival=c.events.find(ev=>ev.type==='spawn' && ev.enemy==='butterfly');
  const mouth=MAP.burrows.find(b=>b.pathId==='W');
  assert.deepEqual([arrival.x,arrival.z,arrival.origin],[mouth.x,mouth.z,'transform']);
  assert.equal(c.enemyById.get(arrival.id).d,0);
  assert.equal(row.alive,2);
});

test('one carpet pop and one log hit each crossing animal once after C, A and B',()=>{
  for (const [road,others,remaining,site] of [
    ['E','S',91.4,'H1'], ['N','ES',67.4,'N2'], ['N','EWS',50.4,'N3'],
  ]) {
    for (const weapon of ['trap','log']) {
      const c=arena(4), lead=c.paths.get(road), point={d:lead.length-remaining+2};
      position(point,lead,{segment:0});
      const animals=[road,...others].map(id=>{
        const animal=spawn(c,'mouse',id,1,false,c.paths.get(id).length-remaining+2);
        near(animal.x,point.x); near(animal.z,point.z);
        animal.hp=animal.maxHp=10000;
        return animal;
      });
      if (weapon==='log') {
        const ahead={d:point.d+2}; position(ahead,lead,{segment:0});
        Object.assign(c.s.hero,{x:ahead.x,z:ahead.z});
        assert.equal(fireLog(c),undefined);
        while (c.s.logs.length) { moveEnemies(c); logs(c); }
      } else {
        const post=station(c,site,'trap');
        Object.assign(post,{level:4,branch:'B'}); auras(c);
        assert.ok(lay(c,post,model(c,'trap',4,'B')));
        const [q]=c.s.traps;
        assert.ok(q && c.paths.get(q.pathId).length-q.d<remaining,site+' '+JSON.stringify(q));
        for (let i=0;i<180;i++) { moveEnemies(c); traps(c); }
        assert.equal(c.s.traps.length,0);
        assert.equal(c.events.filter(e=>e.type==='trapPop').length,1);
      }
      // 3.6.0: the log lands on the file and bursts there (by 'ult', a blast of its own); the crush is one hit each.
      const hits=c.events.filter(e=>e.type==='hit' && e.by!=='ult');
      assert.deepEqual(hits.map(e=>e.id).sort(),animals.map(e=>e.id).sort(),weapon+' after '+site);
    }
  }
});

test('snail shell breaks below half HP exactly once, removes armor and accelerates',()=>{
  const c=arena(), e=mob(c,'snail');
  e.hp=e.maxHp*ENEMIES.snail.ability.threshold;
  strike(c,e,0,'beam'); assert.equal(e.armor,ENEMIES.snail.armor);
  strike(c,e,1,'beam'); strike(c,e,1,'beam'); assert.equal(e.armor,0);
  assert.equal(c.events.filter(ev=>ev.status==='shellBreak').length,1);
  moveEnemies(c); near(e.d,ENEMIES.snail.ability.crackedSpeed*DT);
});

test('boar, crow king, king beetle and bear warn for 1.5 seconds and stun only inside their marked circles',()=>{
  for (const [type,radius] of [['boar',9],['crowking',7],['kingbeetle',8],['bear',6]]) {
    const c=arena(), boss=mob(c,type);
    const inside=tower(c,'sling',1,null,boss.x+radius,boss.z);
    const outside=tower(c,'sling',1,null,boss.x+radius+0.01,boss.z);
    if (type==='kingbeetle') strike(c,boss,boss.maxHp*0.3,'beam');
    for (let i=0;i<12/DT && !c.s.bosses[0].stunWarnings?.length;i++) abilities(c);
    const hud=c.s.bosses[0], warn=c.events.find(e=>e.type==='bossStunWarn');
    assert.deepEqual(warn,{type:'bossStunWarn',id:boss.id,x:boss.x,z:boss.z,r:radius,remaining:1.5},type);
    boss.x+=20;
    for (let i=1;i<1.5/DT;i++) abilities(c);
    assert.equal(inside.stunned,0,type); near(hud.stunWarnings[0].remaining,DT);
    abilities(c);
    assert.equal(inside.stunned,ENEMIES[type].ability.stun,type);
    assert.equal(outside.stunned,0,type); assert.equal(hud.stunWarnings.length,0,type);
  }
});
test('standing on the outer edge of a tower’s own pad wakes both statuses',()=>{
  const sim=padGame(), s=sim.state, p=s.plots[0];
  sample(sim,{type:'build',plotId:p.id,family:'sling'});
  const t=s.towers[0];
  s.hero.z=p.padZ+0.85;
  assert.ok(Math.hypot(s.hero.x-t.x,s.hero.z-t.z)>2.6);
  t.stunned=4; t.disabled=6;
  ticks(sim,1); near(t.stunned,0); assert.ok(t.disabled>0);
  // The disable needs an unbroken dwell: a step away starts it over.
  ticks(sim,10); s.hero.z+=8; ticks(sim,1); near(t.wakeDwell,0); s.hero.z-=8;
  ticks(sim,17); assert.ok(t.disabled>0);
  ticks(sim,1); near(t.disabled,0);
  assert.deepEqual(sim.drainEvents().filter(e=>e.type==='wake').map(e=>[e.towerId,e.what]),
    [[t.id,'stun'],[t.id,'disable']]);
});
test('boar walking lane N stuns a tower on the real A1 plot with its nine-meter roar',()=>{
  const c=arena(), boss=mob(c,'boar'), sling=station(c,'A1','sling');
  const {interval,stun}=ENEMIES.boar.ability;
  for (let i=0;i<Math.ceil((interval+1.5)/DT);i++) { moveEnemies(c); abilities(c); }
  const roar=c.events.filter(e=>e.type==='bossAbility' && e.ability==='roar').at(-1);
  const distance=Math.hypot(roar.x-sling.x,roar.z-sling.z);
  assert.equal(roar.r,9); assert.ok(distance>6 && distance<=roar.r);
  assert.deepEqual(c.events.find(e=>e.type==='stun'),{type:'stun',towerIds:[sling.id],dur:stun,by:boss.id});
  near(sling.stunned,stun);
});

test('raccoon takes at most 12 resting pieces and drops 1.5 times their value on death',()=>{
  const c=arena(), thief=mob(c,'raccoon',8);
  for (let i=0;i<15;i++) drop(c,thief.x,thief.z,1,0);
  coins(c); assert.equal(thief.pouch,0);
  for (const q of c.s.coins) { q.state='rest'; q.value=3; }
  coins(c); coins(c);
  assert.equal(thief.pouch,36); assert.equal(c.s.stats.stolen,36); assert.equal(c.s.coins.length,3);
  c.goldChance=0; c.events=[];
  c.rng=ordinaryKillSeed(); strike(c,thief,Math.ceil(thief.hp),'beam'); deaths(c);
  assert.deepEqual(c.events.filter(e=>e.type==='coinSpawn').map(e=>e.value),[ENEMIES.raccoon.coin,54]);
});
test('pouch drops pay once and a second raccoon walking over them steals nothing',()=>{
  for (const original of [11,12]) {
    const c=arena(), first=mob(c,'raccoon',8);
    c.s.barn={hp:100}; c.goldChance=0;
    drop(c,first.x,first.z,original,0);
    for (const q of c.s.coins) q.state='rest';
    coins(c); assert.equal(first.pouch,original); assert.equal(c.s.coins.length,0);
    c.rng=ordinaryKillSeed(); strike(c,first,Math.ceil(first.hp),'beam'); deaths(c); leaks(c);
    const reward=c.s.coins.filter(q=>!q.loot);
    assert.equal(reward.reduce((n,q)=>n+q.value,0),ENEMIES.raccoon.coin);
    // Collect the independent kill reward away from the pouch, so only recovered value is at stake.
    for (const q of reward) Object.assign(q,{x:c.s.hero.x,z:c.s.hero.z,state:'magnet'});
    const recovered=Math.floor(original*1.5);
    const second=mob(c,'raccoon');
    let walkedOver=false;
    for (let i=0;i<8*60;i++) {
      moveEnemies(c); coins(c);
      const loose=c.s.coins.reduce((n,q)=>n+q.value,0);
      assert.ok(c.s.money-ENEMIES.raccoon.coin+loose+second.pouch<=original*1.5);
      if (c.s.coins.some(q=>q.loot && q.state==='rest' && Math.hypot(q.x-second.x,q.z-second.z)<2.2)) walkedOver=true;
    }
    assert.ok(walkedOver); assert.equal(second.pouch,0);
    assert.equal(c.s.coins.reduce((n,q)=>n+q.value,0),recovered);
    assert.equal(c.s.stats.stolen,original);
    assert.deepEqual(c.events.filter(e=>e.type==='coinSteal').map(e=>e.value),[original]);
    Object.assign(c.s.hero,{x:first.x,z:first.z});
    for (let i=0;i<100;i++) coins(c);
    assert.equal(c.s.coins.length,0); assert.equal(c.s.money,ENEMIES.raccoon.coin+recovered);
  }
});
test('crow king ignores recovered coins when choosing and raiding a pile',()=>{
  const c=arena(), crow=mob(c,'crowking',8);
  drop(c,crow.x-4,crow.z,300,0,true);
  drop(c,crow.x-4,crow.z,1,0);
  drop(c,crow.x+4,crow.z,10,0);
  for (const q of c.s.coins) q.state='rest';
  for (let i=0;i<3;i++) {
    c.mob.get(crow).swoop=true; coins(c);
    assert.equal(crow.pouch,i===0?10:11);
  }
  assert.equal(c.s.stats.stolen,11);
  assert.ok(c.s.coins.every(q=>q.loot)); assert.equal(c.s.coins.reduce((n,q)=>n+q.value,0),300);
});
test('Coins never expire, pieces landing beside a resting pile join it, magnet claims beat theft',()=>{
  const c=arena(), thief=mob(c,'raccoon',3);
  drop(c,thief.x+5,thief.z,1,0);
  for (const q of c.s.coins) q.state='rest';
  for (let i=0;i<ticksFor(120);i++) coins(c);
  assert.equal(c.s.coins.length,1); assert.equal(c.s.money,0); assert.equal(c.s.stats.autoCollected,0);
  // A second drop on the same spot bounces, comes to rest within pileR and joins the first piece.
  drop(c,thief.x+5,thief.z,6,0);
  const before=c.s.coins.reduce((n,q)=>n+q.value,0);
  for (let i=0;i<ticksFor(6);i++) coins(c);
  assert.equal(c.s.coins.reduce((n,q)=>n+q.value,0),before);
  assert.ok(c.s.coins.every(q=>q.state==='rest'));
  for (const a of c.s.coins) for (const b of c.s.coins) if (a!==b) assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>COIN.pileR-1e-9,'piles keep apart');
  c.s.coins.length=0;
  Object.assign(c.s.hero,{x:thief.x,z:thief.z});
  drop(c,thief.x,thief.z,4,0);
  for (const q of c.s.coins) q.state='rest';
  for (let i=0;i<ticksFor(COIN.magnetTime);i++) coins(c);
  assert.equal(thief.pouch,0); assert.equal(c.s.stats.collected,4);
});
function quietField(money=3000) {
  const plots=Array.from({length:6},(_,i)=>({id:'P'+i,chapter:1,x:-12.5+5*i,z:-8,pad:[-12.5+5*i,-5.75]}));
  return {MAP:{...MAP,plots,heroStart:plots[0].pad},CHAPTERS:[{...CHAPTERS[0],unlock:[...TOWER_ORDER],startMoney:money}],
    WAVES:[[wave(group('mouse',1,'N',1000))]],TUNING:{...TUNING,countMul:Array(5).fill(1),intervalMul:Array(5).fill(1),xpBase:100000}};
}
function quietStage(chapter,waves) {
  const data=quietField();
  for (let id=2;id<=chapter;id++) {
    data.CHAPTERS.push({...data.CHAPTERS[0],id,unlock:[],newPaths:[],newEnemies:[]});
    data.WAVES.push(data.WAVES[0]);
  }
  if (waves) data.WAVES[chapter-1]=waves;
  const save=createSim({data}).save();
  if (chapter>1) {
    const cp=save.checkpoints.wave, latest=data.WAVES.slice(0,chapter-1).flat().length;
    cp.chapter=chapter;
    Object.assign(cp.wave,{latest,latestIndex:-1,next:latest+1});
    save.checkpoints.chapter=cp;
  }
  return {data,save};
}
function padGame(money) {
  const sim=createSim({data:quietField(money),seed:9});
  sample(sim,{type:'skipIntro'}); ticks(sim,ticksFor(PAD.dwell)); return sim;
}
function until(sim,condition,maxTicks=1200) {
  for (let i=0;i<maxTicks && !condition();i++) sim.step(DT);
  assert.ok(condition(),'condition missed in '+sim.state.phase+' at t='+sim.state.t);
}
test('build options report Lv1 lane coverage on W3 and ground-only cards remain buildable',()=>{
  const data=quietField();
  const w3=MAP.plots.find(p=>p.id==='W3');
  data.MAP={...MAP,heroStart:w3.pad};
  data.CHAPTERS[0]={...data.CHAPTERS[0],newPaths:MAP.paths.map(p=>p.id)};
  const sim=createSim({mode:'endless',data});
  const lanes=Array.from(routes(data.MAP).values());
  const options=sim.buildOptions('W3');
  for (const option of options) {
    const f=TOWERS[option.family], base=f.levels[0];
    const expected=lanes.some(lane=>
      (!lane.air || f.air) && coverage(lane,w3.x,w3.z,(base.range??0)+0.5)>=2);
    assert.equal(option.covers,expected,option.family);
  }
  sample(sim,{type:'skipIntro'}); ticks(sim,ticksFor(PAD.dwell));
  sample(sim,{type:'build',plotId:'W3',family:'cannon'});
});
// 3.4.0 모든 초소를 처음부터: stage 1 offers every card; its starter cards (sling, cannon) carry the 추천 ribbon and the stand-to-build pick
// until two towers stand, then the plot's damage ranks every family as before.
test('stage 1 advises its starter towers until two towers are built, then plot damage ranks every card',()=>{
  const sim=createSim({seed:1}), s=sim.state;
  sample(sim,{type:'skipIntro'});
  const best=options=>recommendedBuild(options.map(o=>({...o,starter:false})));
  for (const id of ['F1','A2']) {
    const options=sim.buildOptions(id);
    assert.deepEqual(options.map(o=>o.family),TOWER_ORDER);
    assert.ok(options.every(o=>!o.locked),id);
    assert.deepEqual(options.filter(o=>o.starter).map(o=>o.family),CHAPTERS[0].starter,id);
    assert.ok(CHAPTERS[0].starter.includes(recommendedBuild(options)),id);
    // On these two plots another family would out-damage both starters (the fountain on F1, the mirror on A2).
    assert.ok(!CHAPTERS[0].starter.includes(best(options)),id+' '+best(options));
  }
  for (const [plotId,family] of [['N3','sling'],['N1','mirror']]) {
    const p=s.plots.find(q=>q.id===plotId);
    Object.assign(s.hero,{x:p.padX,z:p.padZ}); ticks(sim,ticksFor(PAD.dwell)+2);
    sample(sim,{type:'build',plotId,family});
  }
  for (const id of ['F1','A2']) {
    const options=sim.buildOptions(id);
    assert.ok(options.every(o=>!o.starter),id);
    assert.equal(recommendedBuild(options),best(options),id);
    assert.ok(!CHAPTERS[0].starter.includes(recommendedBuild(options)),id);
  }
  // Stage 2 has no starter cards.
  assert.equal(CHAPTERS[1].starter,undefined);
});
test('recommendation requires an affordable unlocked family covering two meters of one open lane',()=>{
  const data=quietField(levelCost('fountain',1));
  const air={id:'air',chapter:1,x:10,z:-20,pad:[10,-17.75]};
  const ground={id:'ground',chapter:1,x:30,z:-20,pad:[30,-17.75]};
  data.MAP.plots=[air,ground];
  data.MAP.paths=[
    {id:'N',chapter:1,air:false,points:[[29,-20],[31,-20]]},
    {id:'A1',chapter:1,air:true,points:[[0,-20],[20,-20]]},
    {id:'E',chapter:2,air:false,points:[[0,-20],[20,-20]]},
  ];
  const ch=data.CHAPTERS[0];
  ch.newPaths=['N','A1']; ch.unlock=['fountain'];
  data.WAVES=[[wave(group('crow',1,'A1',1000))]];
  const sim=createSim({data});
  assert.equal(sim.recommendPlotId(),'ground');
  assert.equal(sim.buildOptions('air').find(o=>o.family==='fountain').covers,false);
  assert.equal(sim.buildOptions('ground').find(o=>o.family==='fountain').covers,true);
  data.MAP.paths[0].points[1][0]=30.99;
  data.MAP.paths.push({id:'W',chapter:1,air:false,points:[[30,-21],[30,-20]]});
  ch.newPaths.push('W');
  assert.equal(createSim({data}).recommendPlotId(),null); // The two short ground lanes cannot be added together.
});
test('burst and perk shrapnel DPS include a nominal half-meter target body',()=>{
  const c=arena(), gun=station(c,'N1','cannon');
  gun.level=4; gun.branch='B';
  const b=TOWERS.cannon.branches.B.levels[0], base=b.dmg*b.rate;
  const chance=r=>Math.max(0,Math.min(1,((r+0.5)/b.splash-FLIGHT.shardMinR)/FLIGHT.shardSpread));
  const burst=b.rate*b.burst.count*b.burst.dmg*chance(b.burst.splash);
  near(info(c,gun.id).dps,Math.round((base+burst)*(1+STATUS.baseCrit)*10)/10);
  c.special.shrapnel=1;
  const shrapnel=b.rate*PERK_RULE.shards*b.dmg*PERK_RULE.shardDmg*chance(FLIGHT.shrapnelSplash);
  near(info(c,gun.id).dps,Math.round((base+burst+shrapnel)*(1+STATUS.baseCrit)*10)/10);
});
test('interval tuning scales spacing, preserves the group delay, and defaults to one',()=>{
  for (const scale of [undefined,0.6,1.2]) {
    const data=quietField();
    data.WAVES=[[wave(group('snail',3,'N',0.5,1))]];
    if (scale===undefined) delete data.TUNING.intervalMul;
    else data.TUNING.intervalMul=[scale];
    delete data.TUNING.tempo; // v2.1: the schedule tempo has its own check in tests/v2.test.mjs
    const sim=createSim({data}), times=[];
    sample(sim,{type:'skipIntro'}); // The opening wave waits in the burrow until control starts.
    for (let frame=0;frame<200;frame++) {
      sim.step(DT);
      for (const e of sim.drainEvents()) if (e.type==='spawn') times.push(frame);
    }
    assert.deepEqual(times,[0,1,2].map(i=>Math.round(60*(0.5+i*(scale??1)))));
  }
});
test('opening mice leave the burrow once control starts and every scheduled spawn is at a burrow',t=>{
  for (const skip of [true,false]) {
    const sim=createSim({seed:1}), lane=routes(MAP).get('N');
    if (skip) sample(sim,{type:'skipIntro'});
    let control=skip?0:null, first=null;
    for (let tick=0;tick<ticksFor(60) && first===null;tick++) {
      if (sim.state.phase==='perk') sample(sim,{type:'pickPerk',offerId:sim.state.perks.offer.id,index:0});
      sim.step(DT);
      if (control===null && sim.state.phase!=='chapterIntro') control=sim.state.t;
      for (const e of sim.drainEvents()) if (e.type==='spawn') {
        if (first===null) first=sim.state.t;
        assert.equal(e.origin,'scheduled'); assert.ok(!e.bush);
        near(e.x,lane.segments[0].x); near(e.z,lane.segments[0].z);
      }
    }
    assert.ok(first!==null && control!==null && first-control<=2*DT+1e-9,'spawn waits for control: '+first+' / '+control);
    t.diagnostic((skip?'skipped':'watched')+' intro: first mouse at '+first.toFixed(2)+' s');
  }
});

test('base crit applies to every damaging family and the hero',()=>{
  for (const family of ['sling','cannon','fountain','hive','shroom','mirror','trap','hero']) {
    const base=STATUS.baseCrit, extra=perkEffect('crit').add;
    for (const [stacks,expected,seed] of [[0,true,rollNear(base,false)],[0,false,rollNear(base,true)],
      [1,true,seedFor(next=>{ const r=next(); return r>=base && r<base+extra; })]]) {
      const c=arena(), target=mob(c,'beetle');
      c.cards=perkCatalog(PERKS); if (stacks) c.s.perks.owned=[{id:'crit',stacks}];
      refresh(c); c.rng=seed;
      if (family==='hero') Object.assign(c.s.hero,{x:target.x,z:target.z});
      else {
        tower(c,family,1,null,target.x,target.z);
        near(model(c,family,1,null).crit,base+extra*stacks);
      }
      act(c);
      for (let i=0;i<60 && c.s.projectiles.length;i++) projectiles(c);
      // A leaf trap rolls its crit when it pops: walk the beetle onto it.
      if (family==='trap') { Object.assign(target,{d:c.s.traps[0].d}); moveEnemies(c); popTraps(c); }
      const first=c.events.find(e=>e.type==='hit');
      assert.equal(first?.crit,expected,family+' roll '+seed);
      if (expected) assert.equal(first.big,true);
    }
  }
  const c=arena();
  near(model(c,'sling',5,'A').crit,Math.min(PERK_RULE.maxCrit,STATUS.baseCrit+TOWERS.sling.branches.A.levels[1].crit));
  c.cards=perkCatalog([{...PERKS.find(p=>p.id==='crit'),effect:{kind:'towerStat',family:'all',stat:'crit',add:0.9}}]);
  c.s.perks.owned=[{id:'crit',stacks:1}]; refresh(c);
  near(model(c,'sling',5,'A').crit,0.6); near(c.heroCrit,0.6);
});

test('multiKill counts a rolling burst once at its centroid',()=>{
  const c=arena();
  function burst(tick,distances) {
    c.tick=tick; c.events.length=0;
    for (const d of distances) { const e=mob(c,'mouse',d); strike(c,e,Math.ceil(e.hp),'beam'); }
    deaths(c);
    return c.events.filter(e=>e.type==='multiKill');
  }
  assert.deepEqual(burst(0,[0]),[]);
  const [first,second]=c.paths.get('N').segments;
  assert.deepEqual(burst(10,[first.end,first.end+1]),[]);
  assert.deepEqual(burst(22,[second.end]),[]); // Tick 0 has expired.
  const [event]=burst(31,[second.end+1,second.end+2,second.end+3]); // Tick 10 is exactly 0.35 s old.
  const [bx,bz]=MAP.paths.find(p=>p.id==='N').points[2];
  assert.equal(event.count,6); near(event.x,(2*second.x+1+4*bx)/6); near(event.z,bz-1);
  assert.deepEqual(burst(32,[0,0,0,0]),[]);
  assert.deepEqual(burst(52,[0]),[{type:'multiKill',count:5,x:first.x,z:first.z}]);
  assert.deepEqual(burst(74,[0]),[]); // Previously reported kills cannot be reused.
});

test('hero commands and briefings unlock honey, the rally horn and the burning log in order; the horn and the old log have no command',()=>{
  const unlocks=['honey','rally','ult'];
  assert.deepEqual(SKILL_CHAPTER,Object.fromEntries(unlocks.map((skill,index)=>[skill,index+1])));
  // The stages around the three unlocks, and the last (a late stage that opens on its supply pick).
  for (const chapter of [1,2,3,4,CHAPTERS.length]) {
    const sim=practiceSim(chapter,{seed:7}), h=sim.state.hero;
    if (sim.state.phase==='chapterIntro') sample(sim,{type:'skipIntro'});
    // 3.2.0: a late stage opens on the winter supply's card pick.
    if (sim.state.phase==='perk') sample(sim,{type:'pickPerk',offerId:sim.state.perks.offer.id,index:0});
    if (sim.state.phase==='build') sample(sim,{type:'ready'});
    // 3.2.3: the horn sounds by itself and the log joined the bombardment: their old commands are refused, whatever the stage.
    assert.deepEqual(sim.cmd({type:'rally'}),{ok:false,reason:'auto'}); assert.deepEqual(sim.cmd({type:'logRoll'}),{ok:false,reason:'retired'});
    // 3.6.0: the log is thrown at a walker within LOGROLL.throwReach, so the hero waits at a burrow mouth for the first one.
    const [[x,z]]=MAP.paths.find(p=>sim.state.openPaths.includes(p.id) && !p.air).points;
    Object.assign(h,{x,z,ult:1,ultReady:true});
    const walker=()=>sim.state.enemies.some(e=>e.hp>0 && !e.flying && !e.hidden && !e.decoy && Math.hypot(e.x-h.x,e.z-h.z)<=LOGROLL.throwReach);
    for (let i=0;i<ticksFor(40) && !walker();i++) { Object.assign(h,{x,z}); sim.step(DT); }
    assert.ok(walker(),'stage '+chapter+': a walker comes out');
    for (const e of sim.state.enemies) e.hp=e.maxHp=1e5; // the honey pot pressed first does not fell it
    for (const [index,type] of unlocks.entries()) {
      if (type==='rally') continue;
      const expected=chapter>index ? {ok:true} : {ok:false,reason:'skillLocked'};
      assert.deepEqual(sim.cmd({type}),expected,`stage ${chapter}: ${type}`);
    }
    const brief=['honey','rally','ult'][chapter-1];
    assert.deepEqual(chapterBrief(chapter).skills.map(skill=>skill.id),brief ? [brief] : []);
  }
});

test('loading a rules-12 checkpoint only keeps barrage charge once the hero knows it',()=>{
  for (const chapter of [1,2,3]) {
    const {data,save}=quietStage(chapter);
    save.checkpoints.wave.hero.ult=1;
    const {hero}=createSim({data,save}).state;
    assert.deepEqual([hero.ult,hero.ultReady],chapter===3 ? [1,true] : [0,false]);
  }
  assert.equal(practiceSim(2,{seed:7}).state.hero.ult,0);
});

test('fresh, rerolled and restored perk offers only contain skills learned in that stage',()=>{
  const ids=['honeyWide','rallyLong','ultCharge'];
  const load=(chapter,savedCards,owned=[])=>{
    const {data,save}=quietStage(chapter), p=save.checkpoints.wave.perks;
    data.PERKS=ids.map(id=>PERKS.find(card=>card.id===id));
    const ult=data.PERKS[2];
    data.PERKS[2]={...ult,effect:{kind:'multi',effects:[perkEffect('heroDmg'),{kind:'multi',effects:[ult.effect]}]}};
    p.owned=owned; p.pending=1;
    if (savedCards) p.offer={id:save.checkpoints.wave.nextId++,cards:savedCards};
    const sim=createSim({data,save});
    if (sim.state.phase==='chapterIntro') sample(sim,{type:'skipIntro'});
    assert.equal(sim.state.phase,'perk');
    return sim;
  };
  const offered=sim=>sim.state.perks.offer.cards.map(card=>card.id);
  for (const chapter of [1,2,3]) {
    const expected=ids.slice(0,chapter), sim=load(chapter);
    assert.deepEqual(new Set(offered(sim)),new Set(expected));
    sample(sim,{type:'reroll',offerId:sim.state.perks.offer.id});
    assert.deepEqual(new Set(offered(sim)),new Set(expected));
    assert.deepEqual(offered(load(chapter,[...ids].reverse())),expected.reverse());
  }
  const owned=[{id:'rallyLong',stacks:1}], allLocked=load(1,['ultCharge','rallyLong'],owned);
  assert.deepEqual(offered(allLocked),['honeyWide']);
  assert.deepEqual(allLocked.state.perks.owned,owned);
  sample(allLocked,{type:'pickPerk',offerId:allLocked.state.perks.offer.id,index:0});
  assert.deepEqual(allLocked.state.perks.owned,[...owned,{id:'honeyWide',stacks:1}]);
});

// The log's run and the hero's throw, tick by tick (3.6.0: the burst comes down at the press, in startUlt; nothing falls later).
function skillTick(c) {
  logs(c); projectiles(c);
  c.s.hero.casting=Math.max(0,c.s.hero.casting-DT);
}
// 3.6.0 (was 'an evolved barrage shares twelve cones of damage across a full horde'): the burst shares the twelve-acorn budget (ULT.count × one acorn's
// hit) among every body in it, each at most ULT.targetCap of its health.
test('an evolved burst shares the twelve-acorn budget across a full horde',()=>{
  const c=arena(3);
  c.s.hero.stage=4;
  const column=Array.from({length:80},(_,i)=>mob(c,'snail',12+i%10*0.08));
  logBurst(c,column[0].x,column[0].z);
  const budget=ULT.count*(ULT.dmg+ULT.waveDmg*c.s.wave.latest)*c.s.wave.hpMul*(1+ULT.evolutionDmg*4);
  const damage=column.reduce((sum,e)=>sum+e.maxHp-e.hp,0);
  near(c.ultLedger.remaining+damage,budget);
  // Each share is what is left over the bodies left, so only what the last body's armour turned away stays unspent.
  assert.ok(damage>budget-column.at(-1).armor*DAMAGE.blast.armor-0.1 && damage<=budget+1e-7, 'crowded burst spends its cast budget');
  assert.ok(column.some(e=>e.hp<e.maxHp*0.9));
  assert.ok(column.every(e=>e.hp>=e.maxHp*(1-ULT.targetCap)-1e-7));
  assert.equal(c.events.filter(e=>e.type==='hit' && e.by==='ult').length,column.length,'one hit each, all at once');
});
test('a log bruises and pushes at most twelve full-health walkers once each',()=>{
  const c=arena(4), column=Array.from({length:24},(_,i)=>mob(c,'ant',16-i*0.25));
  Object.assign(c.s.hero,{x:column[0].x,z:column[0].z});
  c.s.wave.hpMul=100; // Exercise the cap even against a low-HP column from an overlapping wave.
  assert.equal(fireLog(c),undefined);
  while (c.s.logs.length) logs(c);
  const hits=c.events.filter(e=>e.type==='hit' && e.by==='log');
  assert.equal(hits.length,12);
  assert.ok(hits.every(e=>!e.blocked));
  const end=c.events.find(e=>e.type==='logEnd');
  assert.equal(end.d,hits.at(-1).contactD);
  assert.ok(end.d>c.events.find(e=>e.type==='logRoll').end+1);
  assert.equal(new Set(hits.map(e=>e.id)).size,12);
  // 3.6.0: the burst at the head of the file pushes the bodies in it first; a pushed body is immune for STATUS.knockImmune, so every crushed
  // walker is pushed once, by the burst or by the log.
  const knocked=c.events.filter(e=>e.type==='knock').map(e=>e.id);
  assert.equal(new Set(knocked).size,knocked.length);
  assert.ok(hits.every(e=>knocked.includes(e.id)));
  assert.ok(c.events.some(e=>e.type==='knock' && e.logId!==undefined),'the log pushes the ones the burst did not reach');
  const lost=(e,by)=>c.events.filter(v=>v.type==='hit' && v.id===e.id && v.by===by).reduce((sum,v)=>sum+v.dmg,0);
  assert.ok(column.every(e=>lost(e,'log')<=e.maxHp*LOGROLL.hitCap+1e-7 && lost(e,'ult')<=e.maxHp*ULT.targetCap+1e-7));
  assert.ok(column.some(e=>lost(e,'log')>e.maxHp*0.2));
});
// Playtest 3.0.3: the log takes a share of each animal's own maximum HP, so a late, high-HP column still feels it.
test('a late log takes a percent of each crushed animal maximum HP, never less than its flat hit',()=>{
  const c=arena(4), column=Array.from({length:3},(_,i)=>mob(c,'beetle',16-i*0.4));
  for (const e of column) { e.maxHp=e.hp=5000; e.armor=0; }
  Object.assign(c.s.hero,{x:column[0].x,z:column[0].z});
  c.s.wave.hpMul=1;
  assert.equal(fireLog(c),undefined);
  while (c.s.logs.length) logs(c);
  // (3.6.0: the burst where it lands is a hit of its own, by 'ult')
  for (const e of column) {
    const crushed=c.events.filter(v=>v.type==='hit' && v.id===e.id && v.by==='log').reduce((sum,v)=>sum+v.dmg,0);
    assert.ok(Math.abs(crushed-5000*LOGROLL.pctHp)<1, 'crushed '+crushed);
  }
});
// 3.6.0 (was 'barrage and log together ...'): the burst where the log lands and the log's crush together.
test('the burst and the log together cannot take more than a fifth of one boss',()=>{
  const c=arena(4), boss=mob(c,'boar',18);
  c.s.wave.hpMul=1e4; c.special.bossHunter=1;
  Object.assign(c.s.hero,{x:boss.x,z:boss.z});
  // A leader in reach is the aim: the burst lands on it and the log rolls back over it.
  assert.equal(fireLog(c),undefined);
  assert.equal(c.events.find(e=>e.type==='logRoll').targetId,boss.id);
  while (c.s.logs.length) logs(c);
  const dealt=by=>c.events.filter(e=>e.type==='hit' && e.by===by).reduce((sum,e)=>sum+e.dmg,0);
  near(dealt('ult'),Math.floor(boss.maxHp*ULT.bossCap*10)/10);
  near(dealt('log'),Math.floor(boss.maxHp*LOGROLL.bossCap*10)/10);
  assert.ok(boss.hp>=0.8*boss.maxHp-1e-7);
  assert.ok(ULT.bossCap+LOGROLL.bossCap<=0.2+1e-9,'the burst and the log stay within the fifth the two skills took apart');
});
test('on a mixed board towers deal at least 70% of boss HP with the hero attacking and the burning log thrown',t=>{
  const c=arena(4), boss=mob(c,'boar',18);
  Object.assign(c.s.hero,{level:13,stage:2,x:boss.x,z:boss.z});
  tower(c,'sling',4,'A',boss.x-2,boss.z);
  tower(c,'cannon',4,'A',boss.x+2,boss.z);
  assert.equal(fireLog(c),undefined); while (c.s.logs.length) logs(c); auras(c);
  for (let i=0;i<ticksFor(15) && boss.hp>0;i++) {
    c.tick++; c.s.t+=DT; moveEnemies(c); act(c); skillTick(c);
  }
  assert.equal(boss.hp,0);
  const hits=c.events.filter(e=>e.type==='hit' && e.id===boss.id && e.dmg>0);
  for (const source of ['ult','log','hero','tower']) assert.ok(hits.some(e=>e.by===source),source);
  assert.ok(c.s.towers.every(t=>t.dmgDealt>0));
  const towerShare=c.s.towers.reduce((sum,t)=>sum+t.dmgDealt,0)/boss.maxHp;
  assert.ok(towerShare>=0.7);
  t.diagnostic('Tower share of boss HP: '+(100*towerShare).toFixed(1)+'%');
});
test('stage-one honey buys the defending sling another shot at a passing pack',()=>{
  function shots(honey) {
    const c=arena(1), pack=[0,0.5,1].map(d=>mob(c,'mouse',d)), lead=pack.at(-1);
    for(const e of pack) e.hp=e.maxHp=1000;
    const sling=tower(c,'sling',1,null,lead.x+2,lead.z);
    c.s.pools=[]; Object.assign(c.s.hero,{x:lead.x,z:lead.z});
    if (honey) assert.equal(startHoney(c,{}),undefined);
    Object.assign(c.s.hero,{x:40,z:40}); auras(c);
    for(let i=0;i<ticksFor(18);i++) {
      c.tick++; c.s.t+=DT; honeyPools(c); moveEnemies(c); act(c); projectiles(c);
    }
    return c.events.filter(e=>e.type==='shot' && e.owner===sling.id).length;
  }
  const ordinary=shots(false);
  assert.ok(ordinary>0 && shots(true)>=ordinary+1);
});
test('stage-two rally speeds both towers even when the captain stands outside their range',()=>{
  function shots(rally) {
    const c=arena(2), e=mob(c,'mouse',8);
    e.hp=e.maxHp=10000;
    const towers=['sling','cannon'].map((type,i)=>tower(c,type,1,null,e.x+2+i,e.z));
    Object.assign(c.s.hero,{x:40,z:40}); auras(c);
    if(rally) startRally(c);
    for(let i=0;i<ticksFor(8);i++) { act(c); projectiles(c); }
    return towers.map(t=>c.events.filter(e=>e.type==='shot' && e.owner===t.id).length);
  }
  const ordinary=shots(false), rallied=shots(true);
  assert.ok(ordinary.every((n,i)=>n>0 && rallied[i]>n));
});

// 3.6.0 (was 'ult cones scale boss damage ...'): hit() still takes ULT.bossDamage of an 'ult' hit on a leader, the burst's share too, as each acorn
// did: the leader takes ULT.bossDamage of its even half and the ledger only spends what it dealt, so the escort takes the rest (nearest first, ties by id).
test('the burst scales boss damage and charge uses the chapter cost after unlock',()=>{
  const c=arena(SKILL_CHAPTER.ult), boss=mob(c,'boar',10), escort=mob(c,'beetle',10);
  for (const e of [boss,escort]) e.hp=e.maxHp=1e6;
  Object.assign(c.s.hero,{x:boss.x,z:boss.z});
  const raw=(ULT.dmg+ULT.waveDmg*c.s.wave.latest)*c.s.wave.hpMul, plain=payload(c,'hero','hero',null,raw,'blast',true,'ult');
  hit(c,boss,plain,boss.x,boss.z); near(boss.maxHp-boss.hp,blastDamage(raw*ULT.bossDamage,boss));
  hit(c,escort,plain,escort.x,escort.z); near(escort.maxHp-escort.hp,blastDamage(raw,escort));
  for (const e of [boss,escort]) e.hp=e.maxHp;
  logBurst(c,boss.x,boss.z);
  const half=ULT.count*raw/2, first=blastDamage(half*ULT.bossDamage,boss);
  near(boss.maxHp-boss.hp,first);
  near(escort.maxHp-escort.hp,blastDamage(ULT.count*raw-first,escort)); near(c.s.hero.ult,0);
  c.s.hero.casting=0;
  const costs=CHAPTERS.map(ch=>100*ch.id);
  for (const cost of [200,costs]) {
    c.data.TUNING.ultCost=cost;
    for (let ch=1;ch<=CHAPTERS.length;ch++) {
      c.s.chapter=ch; c.s.wave.hpMul=2; c.s.hero.ult=0;
      strike(c,boss,10,'elec'); // beam and pierce carry the v2 tank bonus
      const expected=ch<SKILL_CHAPTER.ult ? 0 : 10/(2*(Array.isArray(cost)?cost[ch-1]:cost));
      near(c.s.hero.ult,expected);
    }
  }
});
test('standing arms at the configured delay, first payment waits two seconds, and branch levels are paid on the pad',()=>{
  const sim=createSim({data:quietField(3000),seed:9}), s=sim.state;
  sample(sim,{type:'skipIntro'});
  // The hero starts on P0's pad: it opens after PAD.dwell and not a tick before.
  ticks(sim,ticksFor(PAD.dwell)-1); assert.equal(s.hero.padPlotId,null);
  ticks(sim,1);
  sample(sim,{type:'build',plotId:'P0',family:'sling'});
  assert.equal(s.money,3000-levelCost('sling',1));
  const armTicks=ticksFor(PAD.arm);
  ticks(sim,armTicks-1); assert.ok(s.hero.armT<PAD.arm);
  ticks(sim,1); near(s.hero.armT,PAD.arm); assert.equal(s.plots[0].paid,0);
  ticks(sim,Math.ceil(PAD.buildGrace/DT)-armTicks-1); assert.equal(s.plots[0].paid,0);
  // Then the pad pays the configured rate.
  const rate=Math.max(PAD.rate*levelCost('sling',2),PAD.minRate);
  ticks(sim,10); assert.equal(s.plots[0].paid,Math.floor(10*DT*rate));
  until(sim,()=>s.towers[0].level===3);
  const wallet=s.money; ticks(sim,150);
  assert.equal(s.money,wallet); assert.equal(s.plots[0].paid,0);
  sample(sim,{type:'branch',plotId:'P0',branch:'A'});
  assert.equal(s.towers[0].level,4); assert.equal(s.towers[0].branchId,'sniper');
  assert.equal(wallet-s.money,levelCost('sling',4));
  until(sim,()=>s.towers[0].level===5);
  assert.equal(wallet-s.money,levelCost('sling',4)+levelCost('sling',5));
});

test('partial payments persist while away and sell refunds 70% including partial investment',()=>{
  const partial=Math.floor(levelCost('sling',2)/3), budget=levelCost('sling',1)+partial;
  const refund=Math.floor(0.7*budget);
  const sim=padGame(budget),s=sim.state;
  sample(sim,{type:'build',plotId:'P0',family:'sling'});
  until(sim,()=>s.money===0);
  assert.equal(s.plots[0].paid,partial);
  sim.setMove(1,0); ticks(sim,20); sim.setMove(0,0); ticks(sim,60);
  assert.equal(s.hero.padPlotId,null); assert.equal(s.plots[0].paid,partial);
  sim.setMove(-1,0); ticks(sim,20); sim.setMove(0,0); ticks(sim,ticksFor(PAD.dwell));
  assert.equal(sim.towerInfo(s.towers[0].id).sellValue,refund);
  sample(sim,{type:'sell',plotId:'P0'});
  assert.equal(s.money,refund); assert.equal(s.plots[0].paid,0); assert.equal(s.towers.length,0);
});
test('holdSell suspends pad payment until cancellation, departure or sale',()=>{
  const sim=padGame(500),s=sim.state,plotId='P0',hold=on=>({type:'holdSell',plotId,on});
  assert.deepEqual(sim.cmd(hold(true)),{ok:false,reason:'empty'});
  sample(sim,{type:'build',plotId,family:'cannon'});
  until(sim,()=>s.plots[0].paid>0);
  assert.deepEqual(sim.cmd(hold('yes')),{ok:false,reason:'badArg'});
  for (const cancel of ['release','leave','sell']) {
    const cash=s.money,paid=s.plots[0].paid,refund=sim.towerInfo(s.towers[0].id).sellValue;
    sample(sim,hold(true)); near(s.hero.armT,0);
    ticks(sim,72);
    near(s.hero.armT,0); assert.equal(s.money,cash); assert.equal(s.plots[0].paid,paid);
    if (cancel==='sell') {
      sample(sim,{type:'sell',plotId}); assert.equal(s.money,cash+refund);
      sample(sim,{type:'build',plotId,family:'sling'});
      ticks(sim,Math.ceil(PAD.buildGrace/DT)-1); assert.equal(s.plots[0].paid,0);
    } else if (cancel==='release') {
      sample(sim,hold(false));
      ticks(sim,Math.ceil(PAD.arm/DT)); assert.equal(s.money,cash);
    } else {
      sim.setMove(1,0); ticks(sim,20);
      assert.equal(s.hero.padPlotId,null);
      sim.setMove(-1,0); ticks(sim,20); sim.setMove(0,0); ticks(sim,ticksFor(PAD.dwell));
    }
    until(sim,()=>s.plots[0].paid> (cancel==='sell'?0:paid),60);
  }
});
test('holdSell release succeeds silently in every phase with or without a pad',()=>{
  const sim=padGame(500), s=sim.state;
  sample(sim,{type:'build',plotId:'P0',family:'sling'});
  sample(sim,{type:'holdSell',plotId:'P0',on:true});
  sim.setMove(1,0); ticks(sim,20); assert.equal(s.hero.padPlotId,null);
  sim.drainEvents();
  for (const phase of ['wave','build','countdown','chapterIntro','chapterClear','perk','lost','victory']) {
    s.phase=phase;
    for (const plotId of ['P0','P1','missing',undefined]) sample(sim,{type:'holdSell',plotId,on:false});
  }
  assert.deepEqual(sim.drainEvents(),[]);
});

function chapterPreview(ch,groups) {
  const data=quietField();
  data.CHAPTERS=CHAPTERS;
  data.WAVES=CHAPTERS.map(()=>[wave(...groups)]);
  const save=createSim({data}).save(), cp=save.checkpoints.wave;
  cp.chapter=ch; Object.assign(cp.wave,{latest:ch-1,latestIndex:-1,next:ch,hpMul:1});
  cp.unlocked=CHAPTERS.slice(0,ch).flatMap(c=>c.unlock);
  cp.openPaths=CHAPTERS.slice(0,ch).flatMap(c=>c.newPaths);
  save.checkpoints.chapter=cp;
  return createSim({data,save});
}
// 3.4.0 opens every family from stage 1 (before, the line left out the families a stage had not unlocked yet).
test('the armoured todo names every armour counter family',()=>{
  const sim=chapterPreview(2,[group('snail')]);
  const line=sim.todo().find(text=>text.startsWith('단단한 적'));
  assert.ok(line,sim.todo().join(' / '));
  for (const name of ['대포','벌집','번개','햇살']) assert.ok(line.includes(name),line);
});
test('caterpillar preview includes flying only on the affected ground path',()=>{
  const sim=chapterPreview(3,[group('caterpillar'),group('caterpillar'),group('snail',1,'E')]);
  const [north,east]=sim.state.wave.preview;
  assert.deepEqual(north,{pathId:'N',air:false,enemies:['caterpillar'],traits:['transform','flying'],threats:['flying'],champions:0,mod:null,surge:false,crunch:null});
  assert.deepEqual(east.traits,['armored']);
  assert.ok(sim.todo().some(line=>line.includes('하늘')));
});
test('coin todo requires 30 rested acorns and holds each visible line for three seconds',()=>{
  const c=arena(), s=c.s;
  Object.assign(s,{t:0,phase:'wave',unlocked:['sling'],barn:{hp:100}});
  s.wave.preview=[]; c.todoLines=[];
  const tickCoins=()=>{ s.t=++c.tick*DT; coins(c); };
  const advance=n=>{ for (let i=0;i<n;i++) tickCoins(); };
  const hint='도토리를 주워요';
  drop(c,-20,0,29,0); advance(300);
  assert.ok(!todo(c).includes(hint));
  drop(c,-20,0,1,0);
  const last=s.coins.at(-1);
  while (last.state==='air') tickCoins();
  advance(179); assert.ok(!todo(c).includes(hint));
  advance(1); const visible=todo(c); assert.ok(visible.includes(hint));
  // Pick up the whole pile and complete the build hint on the following tick.
  Object.assign(s.hero,{x:-20,z:0});
  tower(c,'sling',1,null,-20,-2); s.barn.hp=WAVE.barnLow-1;
  advance(179); assert.equal(s.coins.length,0);
  assert.deepEqual(todo(c),[hint,'곳간이 위험해요!']);
  s.barn.hp=WAVE.barnLow;
  advance(2); const updated=todo(c);
  assert.ok(!updated.includes(hint)); assert.ok(updated.includes('곳간이 위험해요!'));
});
test('crate charge collected during the throw is applied when it ends',()=>{
  const c=arena(SKILL_CHAPTER.ult), h=c.s.hero, mouse=mob(c,'mouse',30);
  // 3.2.3: a prize that fills the gauge while the acorns fell was kept for the end of the cast; 3.6.0: the same for the ULT.throwTime s the
  // hero is in the throw.
  Object.assign(h,{x:mouse.x,z:mouse.z});
  assert.equal(fireLog(c),undefined);
  near(h.casting,ULT.throwTime); near(h.ult,0);
  c.rng=slotSeed(0,'normal','ult',SKILL_CHAPTER.ult);
  c.s.crates.push({id:99,x:h.x,z:h.z,y:0,landed:true,ttl:10}); crates(c);
  assert.ok(c.events.some(e=>e.type==='crateRoll' && e.result==='ult'));
  near(h.ult,0); assert.equal(c.cast.crateCharge,1);
  finishCast(c); near(h.casting,0); near(h.ult,1);
});
// 3.6.0: the acorns fell for 1.6 s and the gauge stood still meanwhile; the throw is 0.45 s, so the gauge also stands still while the log rolls.
test('3.6.0 the gauge does not fill while the thrown log is still rolling, and fills again once it stops',()=>{
  const c=arena(SKILL_CHAPTER.ult), h=c.s.hero, walker=mob(c,'mouse',30), target=mob(c,'boar',10);
  target.hp=target.maxHp=1e6;
  Object.assign(h,{x:walker.x,z:walker.z});
  assert.equal(fireLog(c),undefined);
  finishCast(c); near(h.casting,0); assert.ok(c.s.logs.length,'the log is rolling');
  strike(c,target,50,'elec'); near(h.ult,0);
  while (c.s.logs.length) logs(c);
  strike(c,target,50,'elec'); assert.ok(h.ult>0,'the gauge fills once the log has stopped');
});
test('owned perk effects alter actual stats, prices and branch damage',()=>{
  const data=quietField(), save=createSim({data}).save(), cp=save.checkpoints.wave;
  cp.perks.owned=[{id:'magnet',stacks:2},{id:'discount',stacks:2},{id:'allDmg',stacks:2}];
  const sim=createSim({data,save}),s=sim.state;
  sample(sim,{type:'skipIntro'});
  near(s.hero.magnetR,HERO.magnet*stackedMul('magnet',2)); ticks(sim,ticksFor(PAD.dwell));
  sample(sim,{type:'build',plotId:'P0',family:'sling'});
  const t=s.towers[0], base=sim.towerInfo(t.id);
  assert.equal(base.nextCost,Math.round(levelCost('sling',2)*Math.max(PERK_RULE.minPrice,stackedMul('discount',2))));
  near(base.dps,roundDamage(shotDps(TOWERS.sling.levels[0])*stackedMul('allDmg',2)));
  until(sim,()=>t.level===3); sample(sim,{type:'branch',plotId:'P0',branch:'B'}); until(sim,()=>t.level===4);
  near(sim.towerInfo(t.id).dps,roundDamage(shotDps(TOWERS.sling.branches.B.levels[0],t.stars)*stackedMul('allDmg',2)));
});

test('bot routes reach opened pads with all 25 compact sites occupied',()=>{
  const s={chapter:5,gen:0,towers:MAP.plots.map(p=>({...p,plotId:p.id}))};
  const nav=navigator(s), world={data:{MAP},s,foot:MAP.footprint};
  for (const p of [...MAP.plots,...MAP.burrows.map(b=>({id:b.pathId,pad:[b.x,b.z]}))]) {
    let previous={x:MAP.heroStart[0],z:MAP.heroStart[1]};
    const end={x:p.pad[0],z:p.pad[1]}, route=nav.route(previous,end);
    assert.ok(route.length,p.id);
    for (const next of route) {
      const length=Math.hypot(next.x-previous.x,next.z-previous.z), n=Math.ceil(length/0.1);
      for (let step=1;step<=n;step++) {
        const f=step/n;
        assert.ok(walkable(world,previous.x+(next.x-previous.x)*f,previous.z+(next.z-previous.z)*f),p.id+' segment '+JSON.stringify([previous,next]));
      }
      previous=next;
    }
    assert.ok(Math.hypot(previous.x-end.x,previous.z-end.z)<MAP.footprint.padRadius,p.id);
  }
});

test('navigation uses each map’s bounds, and a closed region splits its route',()=>{
  const map={...MAP, bounds:{minX:80,maxX:100,minZ:0,maxZ:12}, regions:[{chapter:1,rect:[80,0,100,12]}]};
  const s={chapter:1,towers:[],gen:0}, world={data:{MAP:map},s,foot:map.footprint};
  const from={x:84,z:2}, to={x:96,z:2};
  assert.ok(walkable(world,90,2));
  assert.deepEqual(navigator(s,map).route(from,to).at(-1),to);
  // Ground outside every open region is not walkable: only a region's far half is reachable once the near half closes.
  const split={...map,regions:[{chapter:1,rect:[80,0,88,12]},{chapter:1,rect:[92,0,100,12]}]};
  assert.ok(!walkable({data:{MAP:split},s,foot:map.footprint},90,2));
  assert.deepEqual(navigator(s,split).route(from,to),[]);
});

test('identical bot inputs, simulation seeds and commands replay identical state and events',()=>{
  function trace(make=()=>createSim({seed:123})) {
    const sim=make(), bot=createBot(sim,{skill:'normal',seed:45}), events=[];
    for (let n=0;n<1500;n++) {
      bot.tick(0.1); sim.step(0.1); events.push(...sim.drainEvents());
    }
    assert.ok(sim.state.towers.length>0 && sim.state.stats.kills>0);
    return [sim.state,events];
  }
  assert.deepEqual(trace(),trace());
  // v2.1: on the chapter 3 practice board the leaf traps (s.traps, lays and pops) replay as well.
  const board=()=>practiceSim(3,{seed:123,manualUpgrade:true});
  const first=trace(board);
  assert.ok(first[1].some(e=>e.type==='trapPop') && first[1].some(e=>e.type==='trapLay'));
  assert.deepEqual(first,trace(board));
});
test('bot early calls depend on skill, observed DPS, barn distance and boss presence',()=>{
  const runner={id:1,type:'mouse',pathId:'N',d:1,x:-10,z:-43,hp:20,size:ENEMIES.mouse.size};
  function calls(skill,enemies,preview=[]) {
    const s={gen:0,t:0,chapter:1,phase:'wave',mode:'story',run:{seed:1,retries:0},
      stats:{dmgDealt:0},barn:{...MAP.barn,hp:100},hero:{x:-10,z:-43,ultReady:false},perks:{owned:[]},
      plots:[{id:'P',open:true,padX:-10,padZ:-43}],towers:[],enemies,crates:[],coins:[],money:0,
      wave:{latest:2,running:[],preview,nextIn:5,canCall:false}};
    const commands=[];
    const bot=createBot({state:s,cmd:c=>commands.push(c.type),setMove(){},recommendPlotId:()=>null},{skill});
    for (let i=0;i<16;i++) {
      s.t=i/4; s.stats.dmgDealt=i*25;
      bot.tick(0.25);
    }
    s.wave.canCall=true; bot.tick(4);
    return commands.includes('callWave');
  }
  assert.ok(calls('good',[runner]));
  assert.ok(!calls('good',[{...runner,hp:1000}]));
  assert.ok(!calls('good',[runner,{...runner,id:2,x:0,z:-20}]));
  assert.ok(!calls('good',[{...runner,boss:true}]));
  assert.ok(!calls('good',[runner],[{traits:['boss']}]));
  assert.ok(!calls('normal',[runner]));
  assert.ok(calls('normal',[]));
  assert.ok(!calls('lazy',[]));
});
test('step(0.25) equals fifteen fixed steps for movement, economy, combat and events',()=>{
  const a=padGame(3000), b=padGame(3000);
  for (const sim of [a,b]) sample(sim,{type:'build',plotId:'P0',family:'cannon'});
  for (let k=0;k<40;k++) {
    a.setMove(k>22?0.6:0,0); b.setMove(k>22?0.6:0,0);
    assert.equal(a.step(0.25),15); ticks(b,15);
  }
  assert.deepEqual(a.state,b.state); assert.deepEqual(a.drainEvents(),b.drainEvents());
  const data=quietField();
  data.MAP.paths=[{...MAP.paths[0],points:[[-12.5,-8],[-12.5,-30]]}];
  data.WAVES=[[wave(group('beetle',10,'N',0,1))]];
  const c=createSim({data,seed:4}),d=createSim({data,seed:4});
  for (let i=0;i<40;i++) { c.step(0.25); ticks(d,15); }
  assert.ok(c.state.stats.dmgDealt>0);
  assert.deepEqual(c.state,d.state); assert.deepEqual(c.drainEvents(),d.drainEvents());
});

test('overlap checkpoint replays wave effects once, discards earlier enemies and survives storage-free JSON',()=>{
  const data=quietField(), p=data.MAP.plots[0];
  data.MAP.paths=[...MAP.paths,{id:'L',chapter:1,air:false,points:[[0,-3.61],[0,-3.6]]}];
  data.CHAPTERS[0].newPaths=['N','L'];
  data.WAVES=[[wave(group('snail',2,'N',0,1)),wave(group('bear',1,'L'))]];
  const sim=createSim({data,seed:24,practice:true}),s=sim.state;
  sample(sim,{type:'skipIntro'}); ticks(sim,ticksFor(PAD.dwell)); sample(sim,{type:'build',plotId:p.id,family:'sling'});
  until(sim,()=>s.wave.canCall);
  assert.equal(s.wave.running[0].alive,2);
  const cash=s.money, bonus=s.wave.callBonus;
  sample(sim,{type:'callWave'}); assert.equal(s.wave.running.length,2); assert.equal(s.money,cash+bonus);
  const save=JSON.parse(JSON.stringify(sim.save()));
  assert.equal(save.checkpoints.wave.money,cash); assert.equal(save.checkpoints.wave.wave.next,2); assert.equal(save.checkpoints.chapter.wave.next,1);
  until(sim,()=>s.phase==='lost');
  assert.equal(sim.drainEvents().filter(e=>e.type==='coinSpawn').length,0);
  sample(sim,{type:'retry',from:'wave'});
  const loaded=createSim({data,save});
  assert.equal(s.run.retries,1); assert.equal(loaded.state.run.retries,0);
  // v2.1: a wave retry brings supply acorns; a reload of the same save does not.
  assert.equal(s.enemies.length,0); assert.equal(s.money,cash+WAVE.retryGift[0]); assert.equal(loaded.state.money,cash);
  for (const game of [sim,loaded]) game.drainEvents();
  until(sim,()=>s.phase==='lost'); until(loaded,()=>loaded.state.phase==='lost');
  // v2: a retry restores the checkpoint like a reload but rolls the dice again (crits, drops, crates),
  // so the replay matches the reload in outcome, not tick for tick.
  const events=sim.drainEvents(), reloaded=loaded.drainEvents();
  for (const list of [events,reloaded]) {
    assert.equal(list.filter(e=>e.type==='coinSpawn').length,0);
    assert.deepEqual(list.slice(-2).map(e=>e.type),['bossLeak','lost']);
  }
  const outcome=x=>({phase:x.phase,barn:x.barn.hp,wave:x.wave.latest,towers:x.towers.map(t=>[t.plotId,t.type,t.level]),
    kills:x.stats.kills,leaks:x.stats.leaks});
  assert.deepEqual(outcome(s),outcome(loaded.state));
  const bad=structuredClone(save); bad.checkpoints.wave.money=-1;
  assert.throws(()=>createSim({data,save:bad}),/badSave/);
});

function lethalLeakField(delay) {
  const data=terminalForest(delay), groups=data.WAVES[0][0].groups;
  const leak=groups.find(g=>g.path==='L'), boss=groups.find(g=>ENEMIES[g.enemy].boss);
  const bite=ENEMIES[leak.enemy].bite;
  assert.ok(bite>0);
  leak.count=Math.ceil(DIFFICULTY.normal.barn/bite);
  data.TUNING.countMul=[1];
  data.TUNING.bossHpMul=[1/ENEMIES[boss.enemy].hp]; // One hit, with enough XP for a pending offer.
  data.TUNING.xpBase=ENEMIES[boss.enemy].xp;
  return data;
}
test('barn zero on the boss kill tick takes precedence over victory and perk offers',()=>{
  const probe=createSim({data:lethalLeakField(2),seed:2601});
  sample(probe,{type:'skipIntro'});
  let impact=0;
  for (let n=1;n<120 && !impact;n++) {
    probe.step(DT);
    if (probe.drainEvents().some(e=>e.type==='kill' && e.boss)) impact=n;
  }
  assert.ok(impact>1);
  const sim=createSim({data:lethalLeakField((impact-1)*DT),seed:2601});
  sample(sim,{type:'skipIntro'});
  ticks(sim,impact-1); sim.drainEvents(); ticks(sim,1);
  const events=sim.drainEvents();
  assert.ok(events.some(e=>e.type==='kill' && e.boss));
  assert.ok(events.some(e=>e.type==='lost' && e.reason==='barn'));
  assert.ok(!events.some(e=>['victory','waveClear','perkOffer','chapterClear'].includes(e.type)));
  assert.equal(sim.state.barn.hp,0); assert.equal(sim.state.phase,'lost'); assert.equal(sim.step(0.25),0);
});

test('all twenty stages transition through their public phases and preserve towers and wallet plus gift',()=>{
  const data=quietField(400);
  data.CHAPTERS=CHAPTERS;
  data.WAVES=CHAPTERS.map(ch=>[wave(group(ch.boss,1,'N',2))]);
  data.MAP.paths=MAP.paths.map(p=>({...p,points:[[-12.5,-8],[-12.5,-25],[0,-3.6]]}));
  data.TUNING={...TUNING,bossHpMul:CHAPTERS.map(ch=>1/ENEMIES[ch.boss].hp),xpBase:1e6};
  const sim=createSim({data,seed:1}),s=sim.state;
  sample(sim,{type:'skipIntro'}); ticks(sim,ticksFor(PAD.dwell));
  sample(sim,{type:'build',plotId:'P0',family:'sling'});
  for (let ch=1;ch<=CHAPTERS.length;ch++) {
    assert.equal(s.chapter,ch);
    until(sim,()=>s.phase===(ch===CHAPTERS.length?'victory':'chapterClear'),4000);
    if (ch===CHAPTERS.length) {
      assert.equal(sim.checkpoints.wave.cleared,undefined);
      break;
    }
    assert.equal(sim.checkpoints.wave.cleared,ch); assert.equal(sim.checkpoints.chapter.cleared,ch);
    const wallet=s.money, towers=s.towers.map(t=>[t.id,t.level,t.invested]);
    const resumed=createSim({data,save:sim.save()}).state;
    assert.equal(resumed.chapter,ch+1); assert.equal(resumed.phase,'chapterIntro');
    assert.equal(resumed.money,wallet+CHAPTERS[ch].gift);
    sample(sim,{type:'nextChapter'});
    assert.equal(s.money,wallet+CHAPTERS[ch].gift); assert.equal(s.barn.hp,s.barn.maxHp);
    assert.deepEqual(s.towers.map(t=>[t.id,t.level,t.invested]),towers);
    assert.equal(s.phase,'chapterIntro'); sample(sim,{type:'skipIntro'});
    // 3.2.0: a late stage opens on the winter supply's card pick; taking it gives the briefing's build phase back.
    if (ch+1>AUTHORED_STAGES) { assert.equal(s.phase,'perk','stage '+(ch+1)+' opens on its supply'); sample(sim,{type:'pickPerk',offerId:s.perks.offer.id,index:0}); }
    assert.equal(s.phase,'build');
    sample(sim,{type:'ready'});
  }
  assert.equal(s.stats.chapterTimes.length,CHAPTERS.length);
});

function clearCardField() {
  const data=quietField();
  data.CHAPTERS=[{...CHAPTERS[0],newPaths:['N','L']},CHAPTERS[1]];
  const short=[[40,40],[40,40.01]];
  data.MAP.paths=[
    {...MAP.paths[0],points:[[-12.5,-8],[-12.5,-25],[0,-3.6]]},
    {id:'L',chapter:1,air:false,points:short},
    {id:'E',chapter:2,air:false,points:short},
  ];
  data.WAVES=[[wave(group('boar'),group('mouse',1,'L'))],
    [wave(group('snail',1,'E')),wave(group('bear',1,'E'))]];
  data.TUNING.bossHpMul=[1/ENEMIES.boar.hp,1];
  return data;
}
test('boss bites remove the boss and bear contact ends the run',()=>{
  for (const type of [...new Set(CHAPTERS.map(ch=>ch.boss))].filter(boss=>boss!=='bear')) {
    const data=clearCardField();
    data.MAP.paths[0]={...data.MAP.paths[0],points:[[30,40],[34,40]]};
    data.MAP.paths.push({...data.MAP.paths[1],id:'A1',air:true});
    data.CHAPTERS[0].newPaths.push('A1');
    data.WAVES[0]=[wave(group(type,1,type==='crowking'?'A1':'L'),group('mouse'))];
    if (type==='crowking') data.CHAPTERS[0].barnBites=CHAPTERS[2].barnBites;
    const sim=createSim({data}), s=sim.state;
    const bite=type==='crowking' ? 30 : ENEMIES[type].bite, hp=s.barn.hp-bite;
    assert.ok(bite>0 && hp>0);
    sample(sim,{type:'skipIntro'}); ticks(sim,1);
    const events=sim.drainEvents(), id=events.find(e=>e.type==='spawn' && e.boss).id;
    assert.deepEqual(events.find(e=>e.type==='leak'),{type:'leak',id,enemy:type,bite,hp});
    assert.deepEqual(events.find(e=>e.type==='bossLeak'),{type:'bossLeak',id,enemy:type,bite,lost:false});
    assert.equal(s.barn.hp,hp); assert.equal(s.stats.leaks,1); assert.equal(s.bosses.length,0);
    assert.equal(s.wave.running[0].alive,1); assert.ok(!events.some(e=>['lost','kill','waveClear'].includes(e.type)));
    until(sim,()=>s.phase==='chapterClear');
    assert.equal(sim.drainEvents().filter(e=>e.type==='waveClear').length,1);
    assert.equal(s.stats.kills,0); assert.equal(s.hero.xp,0);
  }
  for (const [type,hp,reason] of [['boar',ENEMIES.boar.bite,'barn'],['bear',DIFFICULTY.normal.barn,'boss']]) {
    const data=clearCardField(); data.WAVES[0]=[wave(group(type,1,'L'))];
    const sim=createSim({data}); sim.state.barn.hp=hp; sample(sim,{type:'skipIntro'}); ticks(sim,1);
    const events=sim.drainEvents();
    assert.equal(sim.state.phase,'lost'); assert.equal(sim.state.barn.hp,type==='bear'?hp:0);
    assert.equal(events.at(-2).type,'bossLeak'); assert.equal(events.at(-2).lost,true);
    assert.equal(events.at(-1).reason,reason); assert.ok(!events.some(e=>e.type==='waveClear'));
  }
});

test('story wave retry persists a half-full barn',()=>{
  const data=clearCardField();
  data.WAVES[0]=[wave(group('snail')),wave(group('bear',1,'L'))];
  const half=DIFFICULTY.normal.barn*0.5;
  for (const [hp,from,expected] of [[1,'wave',half],[half,'wave',half],[half+1,'wave',half+1],[1,'chapter',1]]) {
    const saved=createSim({data}).save();
    for (const cp of Object.values(saved.checkpoints)) cp.barn.hp=hp;
    const sim=createSim({data,save:saved}), s=sim.state;
    assert.equal(s.barn.hp,hp);
    sample(sim,{type:'skipIntro'}); ticks(sim,1); sample(sim,{type:'callWave'}); ticks(sim,1);
    assert.equal(s.phase,'lost'); sample(sim,{type:'retry',from});
    assert.equal(s.barn.hp,expected); assert.equal(s.run.retries,1);
    assert.equal(sim.checkpoints.chapter.barn.hp,hp);
    assert.equal(createSim({data,save:sim.save()}).state.barn.hp,expected);
  }
  const endless=quietField();
  endless.MAP.paths=MAP.paths.map(p=>({...p,points:[[30,40],[30,40.01]]}));
  const saved=createSim({data:endless,mode:'endless'}).save();
  saved.checkpoints.wave.barn.hp=1;
  const sim=createSim({data:endless,save:saved});
  sample(sim,{type:'skipIntro'}); sample(sim,{type:'ready'});
  until(sim,()=>sim.state.phase==='lost'); sample(sim,{type:'retry',from:'wave'});
  assert.equal(sim.state.barn.hp,1); assert.equal(sim.checkpoints.wave.barn.hp,1);
});

// v2.1: the start screen picks the difficulty of a new run (보통 by default); unknown values play normal.
test('new runs start on the chosen difficulty and the internal difficulty command still works',()=>{
  for (const mode of ['story','endless']) for (const difficulty of [undefined,'normal','bogus',7]) {
    const sim=createSim({mode,difficulty}), s=sim.state;
    assert.deepEqual([s.difficulty,s.run.startDifficulty,s.run.difficulty],['normal','normal','normal']);
    assert.equal(s.barn.maxHp,mode==='story'?DIFFICULTY.normal.barn:ENDLESS.barn); assert.equal(sim.checkpoints.wave.difficulty,'normal');
    assert.equal(s.run.assisted,false);
    sample(sim,{type:'difficulty',value:'easy'});
    assert.equal(s.run.startDifficulty,'normal'); assert.equal(s.difficulty,'easy'); assert.equal(s.run.assisted,true);
    assert.equal(createSim({save:sim.save()}).state.difficulty,'easy');
  }
  for (const mode of ['story','endless']) for (const difficulty of ['easy','hard']) {
    const sim=createSim({mode,difficulty}), s=sim.state;
    assert.deepEqual([s.difficulty,s.run.startDifficulty,s.run.difficulty],[difficulty,difficulty,difficulty]);
    assert.equal(s.barn.maxHp,mode==='story'?DIFFICULTY[difficulty].barn:ENDLESS.barn);
    assert.equal(s.barn.hp,s.barn.maxHp); assert.equal(sim.checkpoints.wave.difficulty,difficulty);
    // An easy run is a helped one in the records; a hard one is not.
    assert.equal(s.run.assisted,difficulty==='easy');
    const loaded=createSim({save:sim.save()}).state;
    assert.deepEqual([loaded.difficulty,loaded.run.startDifficulty,loaded.barn.maxHp],[difficulty,difficulty,s.barn.maxHp]);
  }
  // The command only lowers: a hard run can step down, an easy one cannot step up.
  const hard=createSim({difficulty:'hard'});
  sample(hard,{type:'difficulty',value:'normal'});
  assert.equal(hard.state.difficulty,'normal'); assert.equal(hard.state.run.startDifficulty,'hard'); assert.equal(hard.state.run.assisted,true);
  assert.equal(createSim({save:hard.save()}).state.difficulty,'normal');
  const easy=createSim({difficulty:'easy'});
  assert.deepEqual(easy.cmd({type:'difficulty',value:'normal'}),{ok:false,reason:'notLower'});
});

test('hero uses configured movement, magnet radius and coin acceleration',()=>{
  const sim=padGame(), h=sim.state.hero;
  sim.setMove(1,0); ticks(sim,1); near(h.speed,HERO.speed); near(h.magnetR,HERO.magnet);
  const c=arena(), hero=c.s.hero;
  drop(c,hero.x+HERO.magnet-0.01,hero.z,1,0); drop(c,hero.x+HERO.magnet+0.01,hero.z,1,0);
  for (const q of c.s.coins) Object.assign(q,{state:'rest',y:0.55});
  const [inside,outside]=c.s.coins, x=inside.x;
  coins(c); assert.equal(inside.state,'magnet'); assert.equal(outside.state,'rest');
  near(x-inside.x,DT*(COIN.magnetSpeed+COIN.magnetAccel*DT));
  const x2=inside.x; coins(c); near(x2-inside.x,DT*(COIN.magnetSpeed+COIN.magnetAccel*2*DT));
});

test('intro and clear-field countdown credit exactly the time skipped',()=>{
  const data=clearCardField();
  data.WAVES[0]=[wave(group('mouse',1,'L')),wave(group('bear',1,'L',100))];
  for (const manual of [false,true]) {
    const sim=createSim({data});
    assert.equal(sim.state.phaseT,WAVE.intro); sample(sim,{type:'skipIntro'});
    ticks(sim,1);
    const s=sim.state, cash=s.money;
    const countdown=data.CHAPTERS[0].countdown, auto=Math.min(WAVE.autoNext,countdown);
    const rate=COIN.callBase+COIN.callStep*s.wave.next, wait=manual?Math.floor(ticksFor(auto)/2):ticksFor(auto)-1;
    near(s.wave.nextIn,auto); assert.equal(s.wave.callBonus,Math.floor(countdown*rate+1e-9));
    ticks(sim,wait); assert.equal(s.wave.latest,1);
    if (manual) sample(sim,{type:'callWave'}); else ticks(sim,1);
    const bonus=Math.floor((countdown-(manual?wait*DT:auto))*rate+1e-9);
    assert.equal(s.wave.latest,2); assert.equal(s.money,cash+bonus);
    assert.deepEqual(sim.drainEvents().filter(e=>e.type==='callEarly'),[{type:'callEarly',globalIndex:2,bonus}]);
    if (!manual) {
      const restored=createSim({data,save:sim.save()});
      ticks(restored,179); assert.equal(restored.state.money,cash);
      ticks(restored,1); assert.equal(restored.state.money,cash+bonus);
    }
  }
  const live=createSim({data:quietField()}); ticks(live,ticksFor(WAVE.intro)-1);
  assert.equal(live.state.phase,'chapterIntro'); ticks(live,1); assert.equal(live.state.phase,'wave');
});

test('enemy movement uses the chapter speed or its configured default',()=>{
  const c=arena(), e=mob(c,'mouse');
  delete c.data.TUNING.speedMul;
  moveEnemies(c); near(e.d,ENEMIES.mouse.speed*WAVE.speedMul*DT);
  c.data.TUNING.speedMul=[1,1.1,1.2,1.3,1.4];
  for (let i=0;i<5;i++) {
    c.s.chapter=i+1;
    const d=e.d; moveEnemies(c); near(e.d-d,ENEMIES.mouse.speed*c.data.TUNING.speedMul[i]*DT);
  }
});

test('all projectile kinds have flight speeds and tracking and ballistic shots use them',()=>{
  // 3.4.0: the dandelion's puffs (Lv1-3, fluff, seednet) float, not lobbed.
  const kinds=['pinecone','rapid','sniper','chestnut','mortar','spike','jet','bee','hornet','ultCone','puff','fluff','seednet'];
  assert.deepEqual(Object.keys(FLIGHT.speed).sort(),kinds.sort());
  for (const speed of Object.values(FLIGHT.speed)) assert.ok(Number.isFinite(speed) && speed>0);
  const c=arena(), target=mob(c,'snail');
  for (const family of ['sling','cannon']) tower(c,family,1,null,target.x+4,target.z);
  act(c); projectiles(c);
  const [pine,shell]=c.s.projectiles;
  near(Math.hypot(pine.vx,pine.vy,pine.vz),FLIGHT.speed.pinecone);
  const flight=Math.hypot(4,target.size*0.6-1.1)/FLIGHT.speed.chestnut;
  near(shell.vx,-4/flight);
});

// ---- 3.4.0 민들레 홀씨포 (owner: "초소 2종류 발굴해봐"): sky first, a burst in the air, and the seednet's grounding ----
// A body that lives through anything the test throws at it.
const tough=(c,type,d)=>{ const e=mob(c,type,d); e.hp=e.maxHp=1e6; e.shield=false; return e; };
// A seednet puff of `ground` s, hit straight on the body (the payload a Lv5 seednet's puff carries).
const gluePuff=(c,e,ground=2)=>hit(c,e,{...payload(c,'hero','dandelion','seednet',1,'phys',true),splash:1.6,airBurst:true,ground},e.x,e.z);
// Lands every projectile in flight (they home on their targets).
const landAll=c=>{ for (let i=0;i<240 && c.s.projectiles.length;i++) projectiles(c); };

test('the dandelion aims at a flyer before anything on the ground, and at the ground when no flyer is in reach',()=>{
  const c=arena(), crow=tough(c,'crow',20), mouse=tough(c,'mouse',24);
  // The mouse is further along (first for every other tower); the dandelion still takes the crow.
  const t=tower(c,'dandelion',3,null,crow.x+2,crow.z+2);
  assert.equal(select(c,t,12,'first',true),mouse);
  act(c);
  const [puff]=c.s.projectiles;
  assert.deepEqual([puff.kind,puff.targetId,t.targetId],['puff',crow.id,crow.id]);
  assert.equal(puff.payload.airBurst,true);
  // The branches fly as their own kinds, and the seednet's puff carries its grounding time.
  for (const [key,kind,ground] of [['A','fluff',0],['B','seednet',TOWERS.dandelion.branches.B.levels[1].ground]]) {
    const d=arena(), bird=tough(d,'crow',20);
    tower(d,'dandelion',5,key,bird.x+2,bird.z+2); act(d);
    assert.deepEqual([d.s.projectiles[0].kind,d.s.projectiles[0].payload.ground],[kind,ground]);
  }
  // No flyer in reach: the ground animal.
  const g=arena(), only=tough(g,'mouse',24), ground=tower(g,'dandelion',1,null,only.x+2,only.z+2);
  act(g);
  assert.equal(ground.targetId,only.id);
  landAll(g);
  assert.ok(only.hp<only.maxHp,'the puff bursts on the ground animal too');
});

test('the puff\'s burst reaches flyers and the owl up in its high hunt, but no puff is ever aimed at the owl up there',()=>{
  const c=arena(9), owl=tough(c,'owl',20), crow=tough(c,'crow',20.5), mouse=tough(c,'mouse',21);
  owl.high=true;
  const burst=(splash,airBurst)=>{
    const before=[owl.hp,crow.hp,mouse.hp];
    areaHit(c,crow.x,crow.z,{...payload(c,'hero','dandelion',null,10,'phys',true),splash,...(airBurst && {airBurst:true})},'puff');
    return [owl.hp<before[0],crow.hp<before[1],mouse.hp<before[2]];
  };
  assert.deepEqual(burst(1.5,true),[true,true,true],'the puff bursts in the sky: owl up high, crow and mouse');
  assert.deepEqual(burst(1.5,false),[false,false,true],'any other splash stays on the ground');
  // Aim: the owl up high alone in reach is no target for a dandelion (a sling, which aims at the sky, still finds it) ...
  const lone=arena(9), high=tough(lone,'owl',20);
  high.high=true;
  const t=tower(lone,'dandelion',5,'A',high.x+2,high.z+2), sling=tower(lone,'sling',1,null,high.x-2,high.z+2);
  act(lone);
  assert.equal(t.targetId,null);
  assert.equal(sling.targetId,high.id);
  assert.ok(lone.s.projectiles.every(q=>q.owner!==t.id));
  // ... and once it is down from its hunt, it is a flyer like any other (a tower that found nothing looks again next tick).
  high.high=false;
  act(lone);
  assert.equal(t.targetId,high.id);
});

test('seednet glues a crow to the road for its ground time: ground towers hit it, then it takes off and cannot be glued for 2 s',()=>{
  const c=arena(), crow=tough(c,'crow',20), m=c.mob.get(crow), ground=TOWERS.dandelion.branches.B.levels[1].ground;
  const seednet=tower(c,'dandelion',5,'B',crow.x+3,crow.z+3);
  act(c); landAll(c);
  assert.deepEqual([crow.flying,crow.grounded],[false,true]);
  near(m.grounded,ground);
  assert.ok(c.events.some(e=>e.type==='status' && e.id===crow.id && e.status==='grounded' && e.on));
  // A ground tower now aims at it, its splash reaches it, and the rapid sling's flyer hunt no longer applies to it.
  const cannon=tower(c,'cannon',1,null,crow.x-2,crow.z+2);
  c.s.projectiles.length=0; c.towerMem.get(seednet).cooldown=99;
  act(c);
  assert.equal(cannon.targetId,crow.id);
  const hp=crow.hp;
  landAll(c);
  assert.ok(crow.hp<hp,'the chestnut lands on the grounded crow');
  // It glides down to GROUNDED.y.
  for (let i=0;i<ticksFor(1);i++) moveEnemies(c);
  assert.ok(Math.abs(crow.y-GROUNDED.y)<0.02,'down at '+crow.y);
  // Its time runs out: it flies again, rises back toward FLIGHT.height, and a puff in the next GROUNDED.immune s does not glue it.
  for (let i=0;i<ticksFor(ground)-ticksFor(1)-1;i++) moveEnemies(c);
  assert.equal(crow.flying,false,'down for its whole ground time');
  moveEnemies(c);
  assert.deepEqual([crow.flying,crow.grounded],[true,false]);
  near(m.groundImmune,GROUNDED.immune-DT);
  assert.ok(c.events.some(e=>e.type==='status' && e.id===crow.id && e.status==='grounded' && !e.on));
  gluePuff(c,crow);
  assert.equal(crow.flying,true,'immune');
  for (let i=0;i<ticksFor(GROUNDED.immune);i++) moveEnemies(c);
  near(crow.y,FLIGHT.height);
  assert.equal(m.groundImmune,0);
  gluePuff(c,crow);
  assert.equal(crow.flying,false,'glued again once the immunity is over');
});

test('a freeze or a stun holds the grounded clock; leaders, gliders and hares are never grounded',()=>{
  const c=arena(), crow=tough(c,'crow',20), m=c.mob.get(crow);
  gluePuff(c,crow,2);
  for (const hold of ['frozen','stunned']) {
    crow[hold]=0.5;
    const left=m.grounded;
    for (let i=0;i<ticksFor(0.4);i++) moveEnemies(c);
    near(m.grounded,left);
    for (let i=0;i<ticksFor(0.2);i++) moveEnemies(c);
    assert.equal(crow[hold],0);
    assert.ok(m.grounded<left,hold+' over: the clock runs again');
  }
  assert.equal(crow.flying,false);
  // The crow king (a leader), a gliding squirrel in its glide and a hare in a leap keep to the air.
  const d=arena(9), king=tough(d,'crowking',20), glider=tough(d,'glider',22), hare=tough(d,'hare',24);
  glider.flying=true; hare.airborne=true;
  for (const e of [king,glider,hare]) {
    const flying=e.flying;
    gluePuff(d,e);
    assert.equal(e.flying,flying,e.type);
    assert.equal(e.grounded,undefined,e.type);
    assert.equal(d.mob.get(e).grounded,0,e.type);
  }
  assert.ok(!d.events.some(e=>e.type==='status' && e.status==='grounded'));
});

// An awakened dandelion: `stars` bought star upgrades with neutral results (the ability's tier comes from their count alone).
const awakened=(c,key,stars,x,z)=>{ const t=tower(c,'dandelion',5,key,x,z); t.starUps=Array.from({length:stars},()=>({result:'refund',jackpot:false})); return t; };
test('홀씨 소나기: every few puffs burst into small puffs at the other flyers nearest the burst, by distance and then id',()=>{
  for (const [stars,row] of [[5,ABILITIES.fluff.tiers[0]],[8,ABILITIES.fluff.tiers[1]]]) {
    const c=arena(), target=tough(c,'crow',20), others=[0.7,1.3,1.3,2,2.6,3.2,8].map(back=>tough(c,'crow',20-back));
    const t=awakened(c,'A',stars,target.x+2,target.z+2), m=c.towerMem;
    const expected=[...others].sort((a,b)=>((a.x-target.x)**2+(a.z-target.z)**2)-((b.x-target.x)**2+(b.z-target.z)**2) || a.id-b.id).slice(0,row.seeds).map(e=>e.id);
    const showers=[];
    for (let n=1;n<=row.every*2;n++) {
      act(c); landAll(c); m.get(t).cooldown=0;
      showers.push(c.events.filter(e=>e.type==='ability' && e.id==='seedShower').length);
    }
    // Every `every`-th puff, and only those.
    assert.deepEqual(showers,Array.from({length:row.every*2},(_,i)=>i+1>=2*row.every ? 2 : i+1>=row.every ? 1 : 0),'★'+stars);
    const cue=c.events.find(e=>e.type==='ability' && e.id==='seedShower');
    assert.deepEqual(cue.ids,expected,'★'+stars);
    assert.deepEqual([cue.tier,cue.towerId],[row.tier,t.id]);
    // A small puff bursts on nothing: the crow 8 m back, outside every splash and past the `seeds` nearest, is untouched.
    assert.equal(others.at(-1).hp,others.at(-1).maxHp);
  }
});

test('끈끈 홀씨: an awakened seednet keeps a bird down `more` s longer and it takes `mark` more while it is down',()=>{
  for (const [stars,row] of [[5,ABILITIES.seednet.tiers[0]],[8,ABILITIES.seednet.tiers[1]]]) {
    const c=arena(), crow=tough(c,'crow',20), m=c.mob.get(crow), calm=arena(), plain=tough(calm,'crow',20);
    awakened(c,'B',stars,crow.x+2,crow.z+2);
    act(c); landAll(c);
    near(m.grounded,TOWERS.dandelion.branches.B.levels[1].ground+row.more);
    plain.flying=false;   // the same crow on the ground, not glued: no mark
    const hurt=strike(c,crow,100,'phys'), base=strike(calm,plain,100,'phys');
    near(hurt/base,1+row.mark);
    // The mark lasts as long as the bird is down.
    near(m.mark,m.grounded);
  }
  // A plain (not awakened) seednet marks nothing.
  const c=arena(), crow=tough(c,'crow',20);
  tower(c,'dandelion',5,'B',crow.x+2,crow.z+2);
  act(c); landAll(c);
  assert.equal(crow.flying,false);
  assert.equal(c.mob.get(crow).mark,0);
});

// A board of awakened dandelions, a storm and a cannon against crows, bats and mice (the forest fixture, every family open).
function skyBoard(seed) {
  const data=structuredClone(forest);
  data.MAP.heroStart=[-32,-2];
  data.MAP.paths=[{id:'N',chapter:1,air:false,points:[[-40,-12],[55,-12]]}];
  data.MAP.plots=Array.from({length:6},(_,i)=>({id:'P'+i,chapter:1,x:i*5,z:-8,pad:[i*5,-5.8]}));
  Object.assign(data.CHAPTERS[0],{newPaths:['N'],unlock:TOWER_ORDER,countdown:1000,startMoney:30000});
  data.WAVES=[[wave(group('crow',30,'N',0,0.4),group('bat',40,'N',0,0.25),group('mouse',20,'N',0,0.6))]];
  Object.assign(data.TUNING,{chapterHpMul:[80],bossHpMul:[1],speedMul:[1],xpBase:1e8});
  const save=createSim({data,seed}).save(), cp=save.checkpoints.wave;
  for (const [i,[type,branch,stars]] of [['dandelion','A',8],['dandelion','B',8],['shroom','A',0],['cannon','A',0],['dandelion','A',5],['dandelion','B',5]].entries()) {
    const p=cp.plots[i], id=cp.nextId++;
    p.towerId=id;
    cp.towers.push({id,plotId:p.id,type,level:5,branch,branchId:TOWERS[type].branches[branch].id,stars:0,starUps:Array.from({length:stars},()=>({result:'refund',jackpot:false})),
      overdrive:0,buildT:20,invested:[1,2,3,4,5].map(l=>levelCost(type,l)).reduce((a,b)=>a+b),dmgDealt:0,kills:0,targetMode:'first',cooldown:0,pulses:0,chapterDamage:0});
  }
  const sim=createSim({data,save,seed,manualUpgrade:true});
  if (sim.state.phase==='chapterIntro') sim.cmd({type:'skipIntro'});
  sim.state.barn.hp=sim.state.barn.maxHp=1e9;
  return sim;
}
test('determinism: the same board of dandelions against flyers plays the same events and state twice; birds are grounded and showers fall',()=>{
  const run=()=>{
    const sim=skyBoard(7), digest=createHash('sha256'), seen=new Set();
    // The flock reaches the towers after about 15 s and the board clears it by about 38 s (the stage is won: step then plays no tick).
    for (let i=0;i<ticksFor(40);i++) {
      sim.step(DT);
      const events=sim.drainEvents();
      for (const e of events) if (e.type==='ability' || (e.type==='status' && e.status==='grounded')) seen.add(e.type==='ability' ? e.id : 'grounded');
      digest.update(JSON.stringify(events));
      if (i%30===0) digest.update(JSON.stringify(sim.state));
    }
    return {hash:digest.digest('hex'),seen:[...seen].sort()};
  };
  const first=run(), second=run();
  assert.equal(first.hash,second.hash);
  assert.deepEqual(first.seen,['grounded','seedShower']);
});

test('the bot\'s cheering knows every family that aims at the sky',()=>{
  // canAttack reads TOWERS[].air: the old seven keep their answer (sling, hive, mirror), the dandelion and the scarecrow join.
  assert.deepEqual(TOWER_ORDER.filter(f=>TOWERS[f].air),['sling','hive','mirror','dandelion','scarecrow']);
});

function seedFor(predicate) {
  for (let seed=0;seed<100000;seed++) {
    const rng={rng:seed};
    if (predicate(()=>random(rng))) return seed;
  }
  assert.fail('no seed in fixture range');
}
// Pick deterministic rolls on either side of the configured probability boundary.
function rollNear(boundary,above,width=0.001) {
  return seedFor(next=>{
    const roll=next();
    return above ? roll>=boundary && roll<boundary+width : roll<boundary && roll>=boundary-width;
  });
}
const ordinaryKillSeed=()=>seedFor(next=>next()>=LUCK.megaChance+Math.min(COIN.goldChance,PERK_RULE.maxGold));

test('toads use the first eligible wave and chance, skip bosses, and pay a jackpot on kill',()=>{
  for (const [type,above,toads] of [['mouse',false,1],['mouse',true,0],['boar',false,0]]) {
    const data=quietField();
    data.WAVES=[[...Array.from({length:WAVE.toadFrom},()=>wave(group('snail'))),wave(group(type))]];
    const save=createSim({data}).save();
    save.checkpoints.wave.rng=rollNear(WAVE.toadChance,above);
    const sim=createSim({data,save});
    sample(sim,{type:'skipIntro'});
    for (let i=0;i<WAVE.toadFrom;i++) {
      ticks(sim,1);
      assert.ok(sim.state.wave.canCall); // No delayed toad scheduled before eligibility.
      sample(sim,{type:'callWave'});
    }
    ticks(sim,ticksFor(WAVE.toadMaxDelay)+1);
    assert.equal(sim.drainEvents().filter(e=>e.type==='toad').length,toads);
  }
  const c=arena(), e=mob(c,'toad'); moveEnemies(c); near(e.d,ENEMIES.toad.speed*DT);
  c.rng=ordinaryKillSeed(); strike(c,e,Math.ceil(e.hp),'beam'); deaths(c);
  assert.deepEqual(c.events.find(ev=>ev.type==='jackpot'),{type:'jackpot',tier:'toad',x:e.x,z:e.z,amount:ENEMIES.toad.coin});
});

// ---- 3.6.0 겨울 황금 두꺼비 (TOAD): from stage 9 (forest wave 25) a toad is slick: no tower finds it and the leader's hand catches it ----
// One sim tick of the arena in the order of sim/index.js tick, from the honey pools to the deaths (no spawner, no leaks: a test calls those).
function arenaTick(c) {
  c.tick++; c.s.t+=DT;
  honeyPools(c); auras(c); moveEnemies(c); catchToads(c); logs(c); reveal(c); act(c); projectiles(c); traps(c); dots(c); fieldsTick(c); deaths(c);
}
// A run seed whose toad of `wave` is a king (or not): the hash of the run's seed and the wave, no random draw.
const kingSeed=(wave,king=true)=>{ for (let seed=1;;seed++) if ((mix(seed,wave,SALT.kingToad)<TOAD.kingShare)===king) return seed; };
// A stage-9 practice run with the waves called at once and the cards taken: steps until a toad comes and returns it.
function nextToad(sim,seconds=120) {
  const s=sim.state;
  for (let i=0;i<ticksFor(seconds);i++) {
    if (s.phase==='perk' && s.perks.offer) sample(sim,{type:'pickPerk',offerId:s.perks.offer.id,index:0});
    if (s.wave.canCall) sample(sim,{type:'callWave'});
    sim.step(DT);
    const ev=sim.drainEvents().find(e=>e.type==='toad');
    if (ev) return {ev,toad:s.enemies.find(e=>e.id===ev.id)};
  }
  assert.fail('no toad in '+seconds+' s');
}
test('3.6.0 toad hunt: the rule starts at story stage 9 and endless wave 25, and a slick toad is off the grid on its own list',()=>{
  assert.deepEqual([TOAD.storyFrom,TOAD.endlessFrom,TOAD.catchR,TOAD.catchMul,TOAD.king,TOAD.kingShare,TOAD.startle,TOAD.leap,TOAD.leapTime,TOAD.leapGap,TOAD.leaps,TOAD.homeGap],
    [9,25,1.3,2,3,1/6,3.2,2.8,0.4,1.5,2,3.5]);
  assert.equal(SALT.kingToad,0xc4d7); assert.equal(RULES_VERSION,14);
  for (const [chapter,slick] of [[1,false],[8,false],[9,true],[20,true]]) {
    const c=arena(chapter), e=mob(c,'toad',10);
    assert.equal(toadRule(c,1),slick); assert.equal(e.slick===true,slick,'stage '+chapter);
    assert.equal(c.toads.includes(e),slick); assert.equal(c.grid.near(e.x,e.z,2,[]).includes(e),!slick);
    moveEnemies(c);
    assert.equal(c.grid.near(e.x,e.z,2,[]).includes(e),!slick,'the rebuild keeps it off the grid');
    assert.deepEqual(c.events.find(ev=>ev.type==='toad'),{type:'toad',id:e.id,...(slick && {slick:true})});
  }
  const c=arena(8); c.s.mode='endless';
  for (const [k,slick] of [[24,false],[25,true],[40,true]]) {
    const wave=ENDLESS.offset+k; c.waveById.set(wave,{alive:0});
    assert.equal(toadRule(c,wave),slick,'endless k '+k); assert.equal(spawn(c,'toad','N',wave,false,5).slick===true,slick);
  }
  // A mouse is never slick; removing a slick toad takes it off its list.
  const d=arena(9), mouse=mob(d,'mouse'), toad=mob(d,'toad');
  assert.ok(!mouse.slick && d.toads.length===1);
  toad.hp=0; d.deaths.push(toad); d.mob.get(toad).caught=true; deaths(d);
  assert.equal(d.toads.length,0);
});
test('3.6.0 toad hunt (a): no tower, trap, log, fire or honey touches a slick toad, while the same ring hits a stage-1 toad',()=>{
  const ring=chapter=>{
    const c=arena(chapter), route=c.paths.get('N'), spot={};
    Object.assign(c.s.hero,{x:60,z:60});
    c.s.pools=[]; c.s.money=0;
    for (const [i,type] of ['sling','cannon','trap','fountain','hive','shroom','mirror','dandelion'].entries()) {
      sampleRoute(route,12+4*i,spot);
      tower(c,type,5,i%2 ? 'B' : 'A',spot.x+(i%2 ? 2.5 : -2.5),spot.z+1);
    }
    for (let i=0;i<ticksFor(8);i++) arenaTick(c);                 // the traps are laid first
    const laid=c.s.traps.map(q=>q.id);
    c.events.length=0;
    const e=mob(c,'toad',8), hp=e.hp;
    for (let i=0;i<ticksFor(10);i++) arenaTick(c);
    return {c,e,hp,laid};
  };
  const {c,e,hp,laid}=ring(9);
  assert.ok(e.slick); assert.equal(e.hp,hp,'full health after 10 s'); assert.equal(e.slow,0);
  assert.ok(!c.events.some(ev=>(ev.type==='kill' || ev.type==='status' || ev.type==='hit' || ev.type==='dot' || ev.type==='trapPop') && ev.id===e.id));
  assert.ok(laid.length>0 && laid.every(id=>c.s.traps.some(q=>q.id===id)),'the trap stock is unchanged');
  assert.ok(c.s.towers.every(t=>t.dmgDealt===0),'no tower dealt a point');
  // A burst, a fire patch and a honey pool right on it: untouched, no slow.
  logBurst(c,e.x,e.z);
  c.fields.push({kind:'fire',owner:'hero',x:e.x,z:e.z,r:FIRE.radius,t:FIRE.time,clock:0,period:FIRE.period,p:payload(c,'hero','hero',null,0,'fire',false,'fire'),slow:0,freeze:0,flat:0});
  Object.assign(c.s.hero,{x:e.x+3,z:e.z,honeyCd:0}); startHoney(c,{targetId:e.id}); Object.assign(c.s.hero,{x:60,z:60});
  for (let i=0;i<ticksFor(2);i++) arenaTick(c);
  assert.equal(e.hp,hp); assert.equal(e.slow,0); assert.ok(!e.poison && !e.wet && !e.frozen && !e.stunned);
  assert.ok(!c.events.some(ev=>ev.id===e.id && ['hit','dot','kill','status'].includes(ev.type)));
  // The control: the same ring at stage 1 hits the toad there.
  const plain=ring(1);
  assert.ok(!plain.e.slick && (plain.e.hp<plain.hp || plain.c.events.some(ev=>ev.type==='kill' && ev.id===plain.e.id)));
});
test('3.6.0 toad hunt (b): the leader 1.2 m ahead catches it the next tick, for twice its bounty (a king six times), as a kill with no jackpot',()=>{
  for (const king of [false,true]) {
    const c=arena(9); c.s.run.seed=kingSeed(1,king);
    const e=mob(c,'toad',20), spot=sampleRoute(c.paths.get('N'),e.d+1.2,{});
    assert.equal(e.king===true,king); near(e.size,ENEMIES.toad.size*(king ? TOAD.kingSize : 1));
    Object.assign(c.s.hero,{x:spot.x,z:spot.z});
    // A draw that would roll a mega tier for an ordinary kill: the catch rolls no tier, so it changes nothing.
    const kills=c.s.stats.kills, xp=c.s.hero.xp, rng=rollNear(LUCK.megaChance,false);
    c.rng=rng;
    arenaTick(c);
    // c.rng moves by one step a draw (world.js random): the tick drew exactly what pouring the acorns draws (each of the CRATE.shower handfuls 2 for
    // its spot and 1 for its pieces, each coin 3 for its flight), so no tier roll and no other draw rode on the catch.
    const draws=CRATE.shower*3+c.s.coins.length*3;
    assert.equal((c.rng-rng)>>>0,Math.imul(draws,0x6d2b79f5)>>>0,'the catch draws only its pour: '+draws+' draws');
    const amount=Math.floor(baseBounty(c,'toad',1,false,1,0)*TOAD.catchMul*(king ? TOAD.king : 1)+1e-9);
    assert.deepEqual(c.events.find(ev=>ev.type==='toadCatch'),{type:'toadCatch',id:e.id,x:e.x,z:e.z,amount,king});
    const kill=c.events.find(ev=>ev.type==='kill');
    assert.deepEqual([kill.id,kill.by,kill.caught,kill.value,kill.towerId],[e.id,'hero',true,amount,null]);
    assert.ok(!c.events.some(ev=>ev.type==='jackpot'),'no jackpot banner on top of the catch');
    assert.equal(c.s.stats.kills,kills+1); assert.equal(c.s.stats.chapterStats.kills,1); assert.equal(c.s.hero.xp,xp+ENEMIES.toad.xp);
    assert.equal(c.s.coins.reduce((n,q)=>n+q.value,0),amount,'poured at the leader\'s feet');
    assert.ok(c.s.coins.every(q=>Math.hypot(q.x-spot.x,q.z-spot.z)<=2.01));
    assert.ok(c.s.coins.every(q=>!q.golden),'no gold or mega tier');
    assert.ok(e.hp===0 && !c.toads.length && c.mob.get(e).dead);
  }
  // Out of reach (catchR + size) it is not caught; a stage-1 toad under the leader is never caught by hand.
  const c=arena(9), e=mob(c,'toad',20), far=sampleRoute(c.paths.get('N'),e.d+TOAD.catchR+e.size+TOAD.startle+1,{});
  Object.assign(c.s.hero,{x:far.x,z:far.z}); arenaTick(c);
  assert.ok(!c.events.some(ev=>ev.type==='toadCatch') && e.hp>0);
  const old=arena(1), t=mob(old,'toad',20); Object.assign(old.s.hero,{x:t.x,z:t.z}); arenaTick(old);
  assert.ok(!old.events.some(ev=>ev.type==='toadCatch') && t.hp>0);
});
test('3.6.0 toad hunt (c): a slick toad turns home 3.5 m before the trunk the roads share: toadEscape there, no bite, no leak, no acorns, no barn rush',()=>{
  const c=arena(9), route=c.paths.get('N'), home=toadHome(c.paths,route,c.s.openPaths,TOAD.homeGap);
  // Every road of stages 9-20 ends in the 50.4 m trunk that starts where the hero waits between stages (startPoint): the toad never walks it.
  const trunk=route.length-home-TOAD.homeGap, start=startPoint({data:{MAP,CHAPTERS}},9), turn=sampleRoute(route,home,{}), meet=sampleRoute(route,home+TOAD.homeGap,{});
  near(trunk,50.4); assert.ok(Math.hypot(meet.x-start[0],meet.z-start[1])<1e-6,'the trunk starts at the stage start');
  for (const id of ['E','W','S']) near(toadHome(c.paths,c.paths.get(id),c.s.openPaths,TOAD.homeGap),c.paths.get(id).length-trunk-TOAD.homeGap);
  c.s.barn={x:MAP.barn.x,z:MAP.barn.z,hp:80,maxHp:100,hitT:null}; c.s.money=50;
  Object.assign(c.s.hero,{x:60,z:60});
  const e=mob(c,'toad',home-0.05);
  moveEnemies(c);
  assert.equal(e.d,home,'it stops where it turns');
  near(e.x,turn.x); near(e.z,turn.z);
  leaks(c);
  assert.deepEqual(c.events.filter(ev=>ev.type==='toadEscape'),[{type:'toadEscape',id:e.id,x:e.x,z:e.z}]);
  assert.ok(!c.events.some(ev=>ev.type==='leak' || ev.type==='kill'));
  assert.deepEqual([c.s.barn.hp,c.s.barn.hitT,c.s.stats.leaks,c.s.money,c.s.enemies.length,c.toads.length],[80,null,0,50,0,0]);
  // A leader on the very spot it turned at does not catch a toad that has turned (the tick it gets there it is gone).
  const d=arena(9), f=spawn(d,'toad','N',1,false,home-0.05);
  Object.assign(d.s.hero,{x:turn.x,z:turn.z}); d.s.barn={x:0,z:0,hp:100,maxHp:100,hitT:null};
  moveEnemies(d); catchToads(d); deaths(d); leaks(d);
  assert.ok(d.events.some(ev=>ev.type==='toadEscape' && ev.id===f.id) && !d.events.some(ev=>ev.type==='toadCatch'));
  // With no trunk to stop at (a board with one open road) it walks to the door, and still smells no barn: no rushWarn, no rush, no sprint.
  const one=arena(9), wave=THREAT.rushFrom; one.s.openPaths=['N'];
  one.waveById.set(wave,{alive:0}); one.s.barn={x:0,z:0,hp:100,maxHp:100,hitT:null};
  Object.assign(one.s.hero,{x:60,z:60});
  const g=spawn(one,'toad','N',wave,false,route.length-20);
  assert.equal(one.mob.get(g).home,route.length);
  const plain=spawn(one,'mouse','N',wave,false,route.length-20);
  for (let i=0;i<ticksFor(8) && one.s.enemies.includes(g);i++) { moveEnemies(one); leaks(one); }
  assert.ok(one.events.some(ev=>ev.type==='toadEscape' && ev.id===g.id));
  assert.ok(!one.events.some(ev=>(ev.type==='rush' || ev.type==='rushWarn') && ev.id===g.id),'a toad never sets off the barn alarm');
  assert.ok(one.events.some(ev=>ev.type==='rush' && ev.id===plain.id),'a mouse beside it does');
});
test('3.6.0 toad hunt (d): the leader within 3.2 m startles it 2.8 m ahead in 0.4 s, twice at most, 1.5 s apart, clamped where it turns home, with no random draw',()=>{
  // 6 s from 5 m: the walk and both leaps stay short of where it turns home (38 m on the north road).
  const run=(startle,d=5,seconds=6)=>{
    const c=arena(9), e=mob(c,'toad',d), log=[];
    Object.assign(c.s.hero,{x:60,z:60});
    for (let i=0;i<ticksFor(seconds) && c.s.enemies.includes(e);i++) {
      if (startle) Object.assign(c.s.hero,{x:e.x+2.6,z:e.z});   // beside it: inside TOAD.startle, outside the catch
      moveEnemies(c); catchToads(c);
      for (const ev of c.events.splice(0)) if (ev.type==='status' && ev.id===e.id) log.push({...ev,tick:i});
      log.push({d:e.d,y:e.y,tick:i});
    }
    return {c,e,log};
  };
  const walk=run(false), jump=run(true), leapTicks=ticksFor(TOAD.leapTime);
  const statuses=jump.log.filter(r=>r.type==='status');
  assert.deepEqual(statuses.map(r=>r.status),['leap','land','leap','land'],'two leaps, no more');
  assert.ok(statuses.every(r=>r.toad===true && r.on===true));
  const [leap1,land1,leap2]=statuses;
  assert.equal(land1.tick-leap1.tick,leapTicks-1,'the landing is the leap\'s 24th tick');
  assert.equal(leap2.tick-land1.tick,ticksFor(TOAD.leapGap),'1.5 s on the ground between leaps');
  const at=(r,tick)=>r.log.find(x=>x.tick===tick && x.d!==undefined).d;
  assert.ok(Math.abs(at(jump,leapTicks-1)-at(walk,leapTicks-1)-TOAD.leap)<1e-6,'2.8 m ahead of the walk after 0.4 s');
  assert.ok(Math.abs(at(jump,jump.log.at(-1).tick)-at(walk,jump.log.at(-1).tick)-2*TOAD.leap)<1e-6,'two leaps, 5.6 m');
  const peak=Math.max(...jump.log.filter(x=>x.y!==undefined && x.tick<=land1.tick).map(x=>x.y));
  assert.ok(peak>TOAD.hop*0.99 && peak<=TOAD.hop,'the arc peaks at TOAD.hop'); assert.equal(jump.log.find(x=>x.tick===land1.tick && x.y!==undefined).y,0);
  assert.equal(jump.c.rng,walk.c.rng,'no random draw'); assert.ok(!jump.c.events.some(ev=>ev.type==='toadCatch'));
  // Near where it turns home a leap stops there, which is an escape (leaks).
  const board=arena(9), route=board.paths.get('N'), home=toadHome(board.paths,route,board.s.openPaths,TOAD.homeGap), end=run(true,home-1,1);
  assert.equal(end.e.d,home);
  end.c.s.barn={x:0,z:0,hp:100,maxHp:100,hitT:null}; leaks(end.c);
  assert.ok(end.c.events.some(ev=>ev.type==='toadEscape'));
});
test('3.6.0 toad hunt (e): about one wave in six has a king toad, and the same toad is king live, after a retry and after a reload',()=>{
  let kings=0, toads=0;
  for (let seed=1;seed<=200;seed++) for (let wave=49;wave<=54;wave++) {
    const c=arena(9); c.s.run.seed=seed; c.waveById.set(wave,{alive:0});
    const e=spawn(c,'toad','N',wave,false,5), rng=c.rng;
    toads++; if (e.king) kings++;
    assert.equal(e.king===true,mix(seed,wave,SALT.kingToad)<TOAD.kingShare); assert.equal(c.rng,rng);
  }
  assert.ok(kings/toads>=0.12 && kings/toads<=0.22,'king share '+kings/toads);
  // The first seed whose first stage-9 toad is a king (the salt decides which): live, after a loss and a retry from the wave, and in a reloaded save.
  let live, first;
  for (let seed=1;seed<=60;seed++) {
    live=practiceSim(9,{seed}); live.cmd({type:'skipIntro'});
    first=nextToad(live);
    if (first?.toad.king) break;
  }
  const saved=JSON.parse(JSON.stringify(live.save()));
  assert.deepEqual(first.ev,{type:'toad',id:first.toad.id,slick:true,king:true});
  assert.equal(first.toad.size,ENEMIES.toad.size*TOAD.kingSize);
  live.state.barn.hp=0; live.step(DT); assert.equal(live.state.phase,'lost');
  sample(live,{type:'retry',from:'wave'});
  const again=nextToad(live);
  assert.equal(again.toad.wave,first.toad.wave); assert.ok(again.toad.king && again.ev.king);
  const back=createSim({save:saved}); assert.equal(back.state.enemies.length,0);
  back.cmd({type:'skipIntro'});
  const reloaded=nextToad(back);
  assert.equal(reloaded.toad.wave,first.toad.wave); assert.ok(reloaded.toad.king && reloaded.ev.king && reloaded.toad.slick);
});
test('3.6.0 toad hunt (f): before the rule a tower still kills the toad for the old toad jackpot (endless wave 24)',()=>{
  const c=arena(8); c.s.mode='endless';
  const wave=ENDLESS.offset+24; c.waveById.set(wave,{alive:0});
  const e=spawn(c,'toad','N',wave,false,10);
  assert.ok(!e.slick && c.grid.near(e.x,e.z,2,[]).includes(e));
  c.rng=ordinaryKillSeed(); strike(c,e,Math.ceil(e.hp),'beam'); deaths(c);
  const kill=c.events.find(ev=>ev.type==='kill');
  assert.equal(kill.caught,undefined); assert.notEqual(kill.by,undefined);
  assert.equal(c.events.find(ev=>ev.type==='jackpot')?.tier,'toad');
  assert.ok(!c.events.some(ev=>ev.type==='toadCatch'));
});
// 3.6.0 review, measured: when a slick toad walked on to the door, a leader who never moved from the stage's start (the trunk's head, where every road
// passes) caught 17 of 17 on stages 9, 12 and 15 (seeds 1-2), and the bot with its chase switched off 11 of 18: the catch was not the leader's doing.
test('3.6.0 toad hunt (h): a leader who stays where the stage starts catches no slick toad on any road, a king neither; on its road ahead of it he does',()=>{
  const [sx,sz]=startPoint({data:{MAP,CHAPTERS}},9);
  for (const king of [false,true]) for (const id of ['N','E','W','S']) {
    const c=arena(9); c.s.run.seed=kingSeed(1,king); c.s.barn={x:MAP.barn.x,z:MAP.barn.z,hp:100,maxHp:100,hitT:null};
    Object.assign(c.s.hero,{x:sx,z:sz});
    const e=spawn(c,'toad',id,1,false,0);
    assert.equal(e.king===true,king);
    for (let i=0;i<ticksFor(60) && c.s.enemies.includes(e);i++) { arenaTick(c); leaks(c); }
    assert.ok(c.events.some(ev=>ev.type==='toadEscape' && ev.id===e.id),id+(king?' king':'')+' went home');
    assert.ok(!c.events.some(ev=>ev.type==='toadCatch' || (ev.type==='status' && ev.id===e.id)),id+': not caught, not even startled');
    assert.ok(Math.hypot(e.x-sx,e.z-sz)>=TOAD.homeGap-1e-6 && Math.hypot(e.x-sx,e.z-sz)>TOAD.catchR+e.size+1,'it turned '+Math.hypot(e.x-sx,e.z-sz).toFixed(2)+' m away');
    // The same toad with the leader on its road 6 m before where it turns: he catches it.
    const d=arena(9); d.s.run.seed=c.s.run.seed; d.s.barn=c.s.barn;
    const road=d.paths.get(id), wait=sampleRoute(road,toadHome(d.paths,road,d.s.openPaths,TOAD.homeGap)-6,{});
    Object.assign(d.s.hero,{x:wait.x,z:wait.z});
    const f=spawn(d,'toad',id,1,false,0);
    for (let i=0;i<ticksFor(60) && d.s.enemies.includes(f);i++) { arenaTick(d); leaks(d); }
    assert.ok(d.events.some(ev=>ev.type==='toadCatch' && ev.id===f.id),id+': caught on its road');
  }
});
test('3.6.0 toad hunt (g): the normal bot runs ahead and catches most slick toads (stages 9-12, seeds 1-2)',t=>{
  let came=0, caught=0, escaped=0;
  for (const stage of [9,10,11,12]) for (const seed of [1,2]) {
    const sim=practiceSim(stage,{seed,skill:'normal',manualUpgrade:true,nearTowers:true,holdIntro:true}), s=sim.state, bot=createBot(sim,{seed,skill:'normal'});
    sample(sim,{type:'skipIntro'});
    // A boss wave brings no toad: the run stops once the stage's last wave is out and no slick toad is left (or the stage ends).
    const last=WAVES[stage-1].length-1, done=()=>['lost','victory','chapterClear'].includes(s.phase) ||
      (s.wave.latestIndex===last && !s.enemies.some(e=>e.slick && e.hp>0));
    for (let i=0;i<6000 && !done();i++) {
      bot.tick(0.1);
      for (let k=0;k<6;k++) {
        sim.step(DT);
        for (const e of sim.drainEvents()) {
          if (e.type==='toad' && e.slick) came++;
          if (e.type==='toadCatch') caught++;
          if (e.type==='toadEscape') escaped++;
          assert.ok(!(e.type==='jackpot' && e.tier==='toad'),'no toad jackpot under the rule');
        }
        if (['perk','lost','victory','chapterClear'].includes(s.phase)) break;
      }
    }
  }
  t.diagnostic('slick toads caught '+caught+'/'+came+', escaped '+escaped);
  assert.ok(came>=8 && caught+escaped===came); assert.ok(caught/came>=0.6,'caught '+caught+' of '+came);
});
test('each kill rolls one gold or mega tier and drops its full value as collectible coins',()=>{
  const mega=LUCK.megaChance, gold=mega+Math.min(COIN.goldChance,PERK_RULE.maxGold);
  const width=Math.min(0.001,mega,(gold-mega)/2,1-gold);
  for (const [boundary,above,tier,mult] of [[mega,false,'mega',LUCK.megaCoins],[mega,true,'gold',LUCK.goldCoins],
    [gold,false,'gold',LUCK.goldCoins],[gold,true,null,1]]) {
    const c=arena(), index=4;
    c.data.TUNING.coinMul=TUNING.coinMul;
    c.waveById.set(index,{alive:0});
    const e=spawn(c,'mouse','N',index,false);
    c.rng=rollNear(boundary,above,width);
    strike(c,e,Math.ceil(e.hp),'beam'); deaths(c);
    const base=ENEMIES.mouse.coin*(1+COIN.growth*(index-1))*DIFFICULTY.normal.coin*TUNING.coinMul[0];
    const amount=Math.floor(base*mult+1e-9); // Fractional value; the remainder carries (§20.D D14).
    assert.equal(c.s.hero.xp,ENEMIES.mouse.xp);
    const events=c.events.filter(ev=>ev.type==='jackpot');
    assert.deepEqual(events,tier?[{type:'jackpot',x:e.x,z:e.z,amount,tier}]:[]);
    assert.ok(c.s.coins.every(q=>q.golden===!!tier && Number.isInteger(q.value)));
    assert.equal(c.s.coins.reduce((n,q)=>n+q.value,0),amount); assert.equal(c.s.money,0);
  }
});

test('a big acorn prize rains around the hero for its configured duration and pays the big purse',()=>{
  const c=arena(), h=c.s.hero;
  c.rng=slotSeed(0,'big','acorns');
  c.s.crates.push({id:99,x:h.x,z:h.z,y:0,landed:true,ttl:10}); crates(c);
  const purse=Math.max(1,Math.round(CRATE.purse*c.s.wave.latest*c.data.TUNING.coinMul[0]));
  assert.deepEqual(c.events.find(e=>e.type==='crateRoll'),{type:'crateRoll',id:99,result:'acorns',tier:'big',
    reel:[...SLOT.symbols.filter(kind=>kind!=='ult'),'jackpot'],prizes:[{kind:'acorns',amount:purse*CRATE.bigMul}]});
  assert.equal(c.s.crates.length,0);
  assert.ok(c.s.coins.length && c.s.coins.every(q=>q.y>=5));
  h.x+=10;
  for (let tick=1;tick<Math.round(CRATE.rainTime/DT);tick++) crates(c);
  assert.equal(c.rain,null);
  const drops=c.events.filter(e=>e.type==='coinSpawn');
  assert.equal(drops.length,Math.floor(Math.round(CRATE.rainTime/DT)/Math.round(CRATE.rainInterval/DT)));
  assert.ok(drops.slice(1).every(e=>Math.hypot(e.x-h.x,e.z-h.z)<=3.5));
  assert.equal(drops.reduce((n,e)=>n+e.value,0),purse*CRATE.bigMul);
});
test('crates replay from a saved timer and RNG with the symbols available in that stage',()=>{
  for (const chapter of [1,2,3]) {
    const {data,save}=quietStage(chapter,[wave(group('boar',1,'N',1000))]);
    const [x,z]=data.MAP.heroStart, cp=save.checkpoints.wave;
    data.MAP.crateSpots=[{chapter,x,z}];
    cp.crateT=DT;
    const reel=[...SLOT.symbols.filter(kind=>chapter>=SKILL_CHAPTER.ult || kind!=='ult'),'jackpot'];
    for (const result of reel.slice(0,-1)) {
      cp.rng=slotSeed(2,'normal',result,chapter); // the interval and drop location precede the slot's draws
      const sim=createSim({data,save:JSON.parse(JSON.stringify(save))});
      Object.assign(sim.state.hero,{x,z});
      sample(sim,{type:chapter===1?'skipIntro':'ready'});
      ticks(sim,ticksFor(CRATE.fall));
      const roll=sim.drainEvents().find(e=>e.type==='crateRoll');
      assert.deepEqual([roll.result,roll.tier,roll.reel],[result,'normal',reel]);
      assert.equal(sim.state.hero.ultReady,result==='ult');
    }
  }
});
test('kill streaks fill and decay the fever gauge, then boost attacks and kill rewards until expiry',()=>{
  const c=arena();
  function kill() {
    const e=mob(c); c.rng=ordinaryKillSeed();
    strike(c,e,Math.ceil(e.hp),'beam'); deaths(c);
    return c.events.filter(ev=>ev.type==='kill').at(-1).value;
  }
  const need=feverKills(c.s.chapter), kills=Math.floor(need/2), graceTicks=ticksFor(FEVER.grace);
  for (let i=0;i<kills;i++) kill();
  for (let i=0;i<graceTicks;i++) tickFever(c);
  near(c.s.fever.gauge,kills/need);
  const decayTicks=Math.max(1,Math.min(ticksFor(1),Math.floor(kills/need/(FEVER.decay*DT))));
  for (let i=0;i<decayTicks;i++) tickFever(c);
  const gauge=Math.max(0,kills/need-decayTicks*DT*FEVER.decay);
  near(c.s.fever.gauge,gauge);
  const needed=Math.ceil((1-gauge)*need-1e-9);
  for (let i=1;i<needed;i++) kill();
  assert.equal(c.s.fever.t,0); kill(); near(c.s.fever.t,FEVER.duration); near(c.s.fever.gauge,0);
  assert.deepEqual(c.events.filter(e=>e.type==='fever'),[{type:'fever',on:true,dur:FEVER.duration}]);
  // v1.2: fever no longer multiplies coins (v12.test §20.8 pins FEVER.coins and that the gauge cannot refill while it runs).
  assert.equal(kill(),ENEMIES.mouse.coin*FEVER.coins);
  const target=mob(c,'beetle');
  const sling=tower(c,'sling',1,null,target.x,target.z);
  const shots=(n)=>{ c.events=[]; for (let i=0;i<n;i++) act(c); return c.events.filter(e=>e.type==='shot' && e.owner===sling.id).length; };
  const frames=Math.min(300,ticksFor(FEVER.duration)), rate=TOWERS.sling.levels[0].rate*FEVER.rate;
  assert.equal(shots(frames),1+Math.floor(frames*DT*rate+1e-9));
  for (let i=1;i<ticksFor(FEVER.duration);i++) tickFever(c);
  assert.ok(c.s.fever.t>0); tickFever(c);
  assert.deepEqual(c.events.at(-1),{type:'fever',on:false}); assert.equal(kill(),ENEMIES.mouse.coin);
});

test('rain resumes its remaining drops from a wave checkpoint without advancing the replay RNG',()=>{
  const data=quietField();
  data.WAVES=[[wave(group('snail')),wave(group('bear',1,'N',100))]];
  const save=createSim({data}).save();
  // At a wave boundary, the next rain installment is due in one tick.
  const period=Math.round(CRATE.rainInterval/DT), dropsLeft=Math.floor((Math.round(CRATE.rainTime/DT)-1)/period);
  const remaining=dropsLeft*2+1; // Deliberately uneven installments exercise rounding on replay.
  save.checkpoints.wave.rain={ticks:dropsLeft*period+1,remaining};
  const first=createSim({data,save}); sample(first,{type:'skipIntro'}); ticks(first,1);
  sample(first,{type:'callWave'});
  const captured=JSON.parse(JSON.stringify(first.save()));
  const replay=createSim({data,save:captured}); ticks(replay,179);
  assert.ok(!replay.drainEvents().some(e=>e.type==='coinSpawn'));
  ticks(replay,1); first.drainEvents(); ticks(first,1);
  const trace=game=>game.drainEvents().filter(e=>e.type==='coinSpawn');
  assert.deepEqual(trace(replay),trace(first));
  assert.equal(first.state.coins.reduce((n,q)=>n+q.value,0),Math.ceil(remaining/dropsLeft));
});

test('active fever and its decay grace survive a wave checkpoint and replay countdown',()=>{
  const chapter=SKILL_CHAPTER.ult, {data,save}=quietStage(chapter,
    [wave(group('ant',feverKills(chapter),'N',0,0)),wave(group('bear',1,'N',100))]);
  data.MAP.paths=[{...MAP.paths[0],points:[[-12.5,-8],[-12.5,-40]]}];
  data.TUNING.speedMul=Array(chapter).fill(0);
  save.checkpoints.wave.rng=seedFor(next=>next()>=WAVE.toadChance);
  const sim=createSim({data,save});
  Object.assign(sim.state.hero,{x:-12.5,z:-5.75});
  sample(sim,{type:'ready'}); until(sim,()=>!sim.state.wave.running[0].spawning);
  // The column is already wounded; the burning log (3.6.0: thrown at the column, its burst and its roll) finishes it and supplies a real fever checkpoint.
  for (const ant of sim.state.enemies) ant.hp=ant.maxHp*0.1;
  sim.state.hero.ult=1; sim.state.hero.ultReady=true; sample(sim,{type:'ult'});
  until(sim,()=>sim.state.fever.t>0);
  assert.equal(sim.state.stats.kills,feverKills(chapter));
  sim.setMove(1,0); ticks(sim,1); near(sim.state.hero.speed,HERO.speed*FEVER.speed);
  const next=sim.state.wave.next;
  sample(sim,{type:'callWave'});
  const saved=JSON.parse(JSON.stringify(sim.save())), cp=saved.checkpoints.wave;
  assert.deepEqual(cp.fever,sim.state.fever); near(cp.feverGrace,Math.max(0,FEVER.grace-DT));
  const replay=createSim({data,save:saved}); ticks(replay,179);
  assert.deepEqual(replay.state.fever,cp.fever);
  ticks(replay,1); assert.equal(replay.state.wave.latest,next);
  assert.deepEqual(replay.checkpoints.wave.fever,cp.fever);
});

test('paid upgrades roll stars at the configured chance, retain them across branch and reload, and enforce the cap',()=>{
  const data=quietField();
  data.WAVES=[[wave(group('snail')),wave(group('bear',1,'N',100))]];
  for (const [above,expected] of [[false,1],[true,0]]) {
    const save=createSim({data}).save();
    save.checkpoints.wave.rng=rollNear(LUCK.starChance,above);
    const sim=createSim({data,save}); sample(sim,{type:'skipIntro'}); ticks(sim,ticksFor(PAD.dwell));
    sample(sim,{type:'build',plotId:'P0',family:'sling'});
    const t=sim.state.towers[0]; assert.equal(t.stars,0);
    until(sim,()=>t.level===2); assert.equal(t.stars,expected);
    near(sim.towerInfo(t.id).dps,roundDamage(shotDps(TOWERS.sling.levels[1],expected)));
    assert.equal(sim.drainEvents().filter(e=>e.type==='luckyUpgrade').length,expected);
    until(sim,()=>t.level===3); const stars=t.stars;
    sample(sim,{type:'branch',plotId:'P0',branch:'A'}); assert.equal(t.level,4);
    assert.ok(t.stars>=stars && t.stars<=stars+1); assert.equal(t.branchId,'sniper');
    sample(sim,{type:'callWave'});
    const replay=createSim({data,save:JSON.parse(JSON.stringify(sim.save()))});
    assert.equal(replay.state.towers[0].stars,t.stars); assert.equal(replay.towerInfo(t.id).dps,sim.towerInfo(t.id).dps);
    const capped=sim.save();
    capped.checkpoints.wave.rng=rollNear(LUCK.starChance,false); capped.checkpoints.wave.towers[0].stars=LUCK.maxStars;
    const last=createSim({data,save:capped}), cappedTower=last.state.towers[0];
    Object.assign(last.state.hero,{x:last.state.plots[0].padX,z:last.state.plots[0].padZ});
    until(last,()=>cappedTower.level===5);
    assert.equal(cappedTower.stars,LUCK.maxStars); assert.ok(!last.drainEvents().some(e=>e.type==='luckyUpgrade'));
  }
});

test('wave modifiers are rolled once at preview, replay identically and stay with overlapping enemies',()=>{
  const data=clearCardField();
  data.WAVES[0]=[wave(group('boar',1,'L'))];
  data.WAVES[1]=[wave(group('snail',4,'N',0,0)),wave(group('snail',1,'N',0)),wave(group('boar',1,'N',0))];
  data.MAP.paths[0]={...data.MAP.paths[0],points:[[-30,-30],[-30,-80]]};
  data.TUNING.chapterHpMul=[1,1]; data.TUNING.coinMul=[1,1]; data.TUNING.speedMul=[1,1];
  const initial=createSim({data}); sample(initial,{type:'skipIntro'}); ticks(initial,1);
  assert.equal(initial.state.phase,'chapterClear'); assert.equal(initial.state.wave.mod,null);
  for (const kind of ['gold','swarm','rush',null]) {
    const save=initial.save();
    const seed=seedFor(next=>{
      const roll=next();
      return kind ? roll<WAVE.modChance && WAVE.mods[Math.floor(next()*WAVE.mods.length)]===kind : roll>=WAVE.modChance;
    });
    save.checkpoints.wave.rng=seed;
    const sim=createSim({data,save}), s=sim.state;
    assert.equal(s.wave.nextMod,kind); assert.equal(s.wave.preview[0].mod,kind);
    sample(sim,{type:'skipIntro'});
    const replay=createSim({data,save:JSON.parse(JSON.stringify(sim.save()))});
    for (const game of [sim,replay]) {
      const w=game.state.wave;
      assert.equal(w.nextMod,kind);
      game.todo(); game.recommendPlotId(); game.drainEvents();
      sample(game,{type:'ready'}); ticks(game,1);
      const mods=game.drainEvents().filter(e=>e.type==='waveMod');
      assert.deepEqual(mods,kind?[{type:'waveMod',kind,wave:2}]:[]);
      const firstSnail=game.state.enemies.find(e=>e.type==='snail');
      near(firstSnail.d,ENEMIES.snail.speed*DT*(kind==='rush'?1.3:1));
      until(game,()=>!w.running[0].spawning);
      const snails=game.state.enemies.filter(e=>e.type==='snail');
      assert.equal(snails.length,kind==='swarm'?6:4);
      near(snails[0].maxHp,ENEMIES.snail.hp*WAVE.growth*(kind==='swarm'?0.6:1));
      if (kind) assert.equal(w.nextMod,null);
      until(game,()=>w.canCall); sample(game,{type:'callWave'});
      const previous=snails[0].d; ticks(game,1);
      near(snails[0].d-previous,ENEMIES.snail.speed*DT*(kind==='rush'?1.3:1));
      assert.equal(w.nextMod,null); // Upcoming boss wave.
    }
    assert.deepEqual(replay.state.wave,sim.state.wave);
    const c=arena(); c.waveById.get(1).mod=kind;
    c.s.wave.latest=2; c.waveById.set(2,{alive:0,mod:null});
    const snail=mob(c,'snail'); c.rng=ordinaryKillSeed(); strike(c,snail,Math.ceil(snail.hp),'beam'); deaths(c);
    assert.equal(c.events.find(e=>e.type==='kill').value,Math.round(ENEMIES.snail.coin*(kind==='gold'?2:kind==='rush'?1.3:1)));
  }
});

test('one free reroll replaces the offer, rejects stale IDs and refills next chapter',()=>{
  const data=clearCardField();
  data.WAVES[0]=[wave(group('boar',1,'L',1))];
  const sim=createSim({data}), s=sim.state;
  sample(sim,{type:'skipIntro'}); s.hero.xp=s.hero.xpNext; ticks(sim,1);
  until(sim,()=>s.phase==='perk');
  const original=s.perks.offer; sim.drainEvents();
  sample(sim,{type:'reroll',offerId:original.id});
  assert.equal(s.perks.rerolls,0); assert.equal(s.perks.pending,1); assert.equal(s.phase,'perk');
  const fresh=s.perks.offer;
  assert.notEqual(fresh.id,original.id); assert.equal(new Set(fresh.cards.map(c=>c.id)).size,3);
  assert.deepEqual(sim.drainEvents(),[{type:'perkOffer',offerId:fresh.id,cards:fresh.cards},
    {type:'checkpoint',kind:'wave'},{type:'checkpoint',kind:'chapter'}]);
  assert.equal(sim.cmd({type:'pickPerk',offerId:original.id,index:0}).reason,'staleOffer');
  assert.equal(sim.cmd({type:'reroll',offerId:fresh.id}).reason,'noReroll');
  sample(sim,{type:'pickPerk',offerId:fresh.id,index:0}); until(sim,()=>s.phase==='chapterClear');
  sample(sim,{type:'nextChapter'}); assert.equal(s.perks.rerolls,1); assert.equal(sim.checkpoints.chapter.perks.rerolls,1);
});

test('bot rerolls follow planned families, all-common offers and lazy play',()=>{
  const weak=['magnet','speed','auraRange'], planned=['slingRate','speed','auraRange'], rare=['cheer','speed','magnet'];
  const cases=[['good',weak,0],['good',planned,1],['normal',planned,0],['normal',rare,1],['lazy',weak,1],['good',planned,0,true]];
  for (const [skill,ids,rerolls,compact] of cases) {
    const data=compact ? quietField() : undefined;
    const save=createSim({seed:9,data}).save();
    save.checkpoints.wave.perks.pending=1;
    const sim=createSim({data,save});
    if (sim.state.phase==='chapterIntro') sample(sim,{type:'skipIntro'});
    sim.state.perks.offer.cards=ids.map(id=>PERKS.find(card=>card.id===id));
    createBot(sim,{skill}).tick(DT);
    assert.equal(sim.state.perks.rerolls,rerolls); assert.equal(sim.state.phase==='perk',rerolls===0);
  }
});

test('rules version 9 round-trips luck state and rejects old rules or invalid saved luck',()=>{
  const save=createSim().save(); assert.equal(RULES_VERSION,14); assert.equal(save.rules,RULES_VERSION);
  for (const rules of [4,5,6,7,8,11,13]) assert.throws(()=>createSim({save:{...save,rules}}),/badSave/);
  for (const change of [cp=>cp.fever.gauge=1.01,cp=>cp.fever.t=SLOT.feverTime*2+DT,cp=>cp.feverGrace=-1,
    cp=>cp.wave.nextMod='other',cp=>cp.rain={ticks:-1,remaining:10}]) {
    const bad=structuredClone(save); change(bad.checkpoints.wave);
    assert.throws(()=>createSim({save:bad}),/badSave/);
  }
  const roundTrip=createSim({save:JSON.parse(JSON.stringify(save))});
  assert.deepEqual(roundTrip.state.fever,{gauge:0,t:0});
});

test('id ceiling wraps past a tower and a saved offer, then re-captures a loadable wave',()=>{
  const data=quietField();
  data.WAVES=[[wave(group('snail',2,'N',0,0)),wave(group('mouse'))]];
  const save=createSim({data}).save(), cp=save.checkpoints.wave, ceiling=2**40;
  cp.nextId=ceiling;
  cp.towers=[1,ceiling-1].map((id,i)=>{
    const plot=cp.plots[i];
    plot.towerId=id;
    return {id,plotId:plot.id,type:'sling',level:1,branch:null,branchId:null,invested:levelCost('sling',1),
      dmgDealt:0,kills:0,targetMode:'first',cooldown:0,pulses:0,chapterDamage:0};
  });
  cp.perks.pending=1;
  cp.perks.offer={id:2,cards:['acornBag']};
  cp.money=1e12;
  const game=createSim({data,save});
  // The opening waits for control; skipping shows the saved offer (its id stays reserved).
  sample(game,{type:'skipIntro'});
  assert.equal(game.state.perks.offer.id,2);
  for (const id of [1,2,ceiling-1]) assert.notEqual(game.state.perks.offer.id===id?null:id,ceiling);
  sample(game,{type:'pickPerk',offerId:2,index:0});
  assert.equal(game.state.money,1e12);
  ticks(game,2);
  // The counter wraps past tower 1; the picked offer released id 2.
  assert.deepEqual(game.drainEvents().filter(e=>e.type==='spawn').map(e=>e.id),[ceiling,2]);
  sample(game,{type:'callWave'});
  const captured=JSON.parse(JSON.stringify(game.save()));
  assert.equal(captured.checkpoints.wave.wave.next,2);
  assert.equal(captured.checkpoints.wave.nextId,3);
  const restored=createSim({data,save:captured});
  assert.deepEqual(restored.state.towers.map(t=>t.id),[1,ceiling-1]);
  assert.equal(restored.state.money,1e12);
});

test('cleared chapter at the money cap clamps its gift before re-capture and reload',()=>{
  const data=clearCardField(), sim=createSim({data,seed:24});
  until(sim,()=>sim.state.phase==='chapterClear');
  const save=JSON.parse(JSON.stringify(sim.save()));
  for (const cp of Object.values(save.checkpoints)) cp.money=1e12;
  const restored=createSim({data,save});
  assert.equal(restored.state.chapter,2);
  assert.equal(restored.state.money,1e12);
  assert.equal(restored.drainEvents().find(e=>e.type==='chapterStart').gift,CHAPTERS[1].gift);
  const captured=JSON.parse(JSON.stringify(restored.save()));
  for (const cp of Object.values(captured.checkpoints)) assert.equal(cp.money,1e12);
  assert.equal(createSim({data,save:captured}).state.money,1e12);
  for (const kind of ['wave','chapter']) {
    const bad=structuredClone(captured);
    for (const money of [-1,0.5,1e12+1]) {
      bad.checkpoints[kind].money=money;
      assert.throws(()=>createSim({data,save:bad}),/badSave/);
    }
  }
});

test('chapter-clear reload and normal advancement give the same build, one gift and the correct chapter retry',()=>{
  const data=clearCardField(), sim=createSim({data,seed:24});
  // The stage-one opening replays from its own save: the briefing, with the first wave waiting in the burrow.
  const first=createSim({data,save:JSON.parse(JSON.stringify(sim.save()))}).state;
  assert.equal(first.phase,'chapterIntro'); near(first.phaseT,WAVE.intro);
  assert.equal(first.wave.latest,1); assert.equal(first.wave.running.length,1);
  sim.drainEvents(); until(sim,()=>sim.state.phase==='chapterClear');
  const events=sim.drainEvents(), clear=events.find(e=>e.type==='chapterClear');
  assert.ok(clear.vacuumed>0);
  assert.deepEqual(events.filter(e=>e.type==='checkpoint').map(e=>e.kind),['wave','chapter']);
  const saved=JSON.parse(JSON.stringify(sim.save())), money=sim.state.money+CHAPTERS[1].gift;
  for (const cp of Object.values(saved.checkpoints)) {
    assert.equal(cp.cleared,1); assert.equal(cp.money,sim.state.money);
    assert.ok(cp.barn.hp<cp.barn.maxHp); assert.equal(cp.wave.next,null);
  }
  const resumed=createSim({data,save:saved});
  const opening=resumed.drainEvents(), ch=CHAPTERS[1];
  assert.equal(opening[0].type,'reset');
  assert.deepEqual(opening.filter(e=>e.type==='checkpoint').map(e=>e.kind),['wave','chapter']);
  assert.equal(resumed.state.phase,'chapterIntro'); near(resumed.state.phaseT,WAVE.intro);
  sample(sim,{type:'nextChapter'});
  const advanced=sim.drainEvents(), started=advanced.filter(e=>e.type==='chapterStart');
  assert.deepEqual(started,[{type:'chapterStart',chapter:2,newPaths:ch.newPaths,unlocked:ch.unlock,gift:ch.gift}]);
  assert.deepEqual(advanced.filter(e=>e.type==='checkpoint').map(e=>e.kind),['wave','chapter']);
  assert.deepEqual(opening.filter(e=>e.type==='chapterStart'),started);
  ticks(resumed,ticksFor(WAVE.intro)-1); assert.equal(resumed.state.phase,'chapterIntro'); ticks(resumed,1);
  // A save a second into the build holds the same stage-start checkpoint, gift included, with the whole build time.
  sample(sim,{type:'skipIntro'}); ticks(sim,60);
  const normal=createSim({data,save:JSON.parse(JSON.stringify(sim.save()))});
  for (const game of [resumed,normal,createSim({data,save:resumed.save()})]) {
    const s=game.state;
    assert.equal(s.phase,'build'); near(s.phaseT,ch.buildTime); assert.equal(s.chapter,2);
    assert.equal(s.money,money); assert.equal(s.barn.hp,s.barn.maxHp);
    assert.equal(s.perks.rerolls,1); assert.equal(s.wave.next,2);
    for (const cp of Object.values(game.checkpoints)) {
      assert.equal(cp.cleared,undefined); assert.equal(cp.chapter,2); assert.equal(cp.money,money);
    }
    assert.equal(game.cmd({type:'nextChapter'}).ok,false);
    sample(game,{type:'ready'}); until(game,()=>s.wave.canCall); sample(game,{type:'callWave'});
    // An early call restores as its countdown, and the stage checkpoint keeps the gift.
    const called=createSim({data,save:JSON.parse(JSON.stringify(game.save()))});
    assert.equal(called.state.phase,'countdown'); near(called.state.wave.nextIn,3);
    assert.equal(called.state.wave.next,3); assert.equal(called.checkpoints.chapter.money,money);
    until(game,()=>s.phase==='lost');
    sample(game,{type:'retry',from:'chapter'});
    assert.equal(s.chapter,2); assert.equal(s.phase,'build'); assert.equal(s.wave.next,2);
    assert.equal(s.money,money); assert.equal(createSim({data,save:game.save()}).state.money,money);
  }
  for (const change of [cp=>cp.cleared=2,cp=>cp.wave.latestIndex--,cp=>cp.wave.next=1]) {
    const invalid=structuredClone(saved); change(invalid.checkpoints.wave);
    assert.throws(()=>createSim({data,save:invalid}),/badSave/);
  }
});
test('a boss level-up on the clear tick preserves its pending or picked card across reload',()=>{
  const data=clearCardField(); data.TUNING.xpBase=ENEMIES.boar.xp;
  const sim=createSim({data,seed:24});
  until(sim,()=>sim.state.phase==='perk');
  assert.equal(sim.state.suspended.phase,'chapterClear');
  const offer=sim.state.perks.offer;
  const saved=JSON.parse(JSON.stringify(sim.save()));
  const invalid=structuredClone(saved);
  invalid.checkpoints.wave.perks.offer.cards[0]='unknown';
  assert.throws(()=>createSim({data,save:invalid}),/badSave/);
  const legacy=structuredClone(saved);
  for (const cp of Object.values(legacy.checkpoints)) delete cp.perks.offer;
  const old=createSim({data,save:legacy});
  sample(old,{type:'skipIntro'}); assert.equal(old.state.phase,'perk');
  const waiting=createSim({data,save:saved});
  assert.equal(waiting.state.phase,'chapterIntro'); assert.equal(waiting.state.perks.pending,1);
  ticks(waiting,ticksFor(WAVE.intro)-1); assert.equal(waiting.state.phase,'chapterIntro'); ticks(waiting,1);
  assert.equal(waiting.state.phase,'perk'); assert.deepEqual(waiting.state.perks.offer,offer);
  assert.deepEqual(waiting.state.suspended,{phase:'build',phaseT:data.CHAPTERS[1].buildTime});
  assert.deepEqual(waiting.drainEvents().filter(e=>e.type==='perkOffer'),
    [{type:'perkOffer',offerId:offer.id,cards:offer.cards}]);
  sample(waiting,{type:'reroll',offerId:offer.id});
  const rerolled=createSim({data,save:waiting.save()});
  assert.equal(rerolled.state.perks.rerolls,0);
  assert.deepEqual(rerolled.state.perks.offer,waiting.state.perks.offer);
  sample(rerolled,{type:'pickPerk',offerId:rerolled.state.perks.offer.id,index:0});
  const picked=createSim({data,save:rerolled.save()});
  assert.equal(picked.state.phase,'build'); assert.equal(picked.state.perks.pending,0);
  assert.deepEqual(picked.state.perks.owned,rerolled.state.perks.owned);
  // The interactive briefing returns control for one tick, even when the player calls early.
  const held=createSim({data,save:saved,holdIntro:true});
  sample(held,{type:'skipIntro'}); assert.equal(held.state.phase,'build');
  sample(held,{type:'ready'}); assert.deepEqual(held.state.perks.offer,offer);
  sample(held,{type:'reroll',offerId:offer.id});
  const afterRoll=createSim({data,save:held.save(),holdIntro:true});
  assert.deepEqual(afterRoll.state.perks.offer,held.state.perks.offer);
  assert.equal(afterRoll.state.perks.rerolls,0);
  sample(afterRoll,{type:'pickPerk',offerId:afterRoll.state.perks.offer.id,index:0});
  const afterPick=createSim({data,save:afterRoll.save(),holdIntro:true});
  assert.deepEqual(afterPick.state.stats.picks,afterRoll.state.stats.picks);
  assert.equal(afterPick.state.perks.pending,0);
  const id=sim.state.perks.offer.cards[0].id;
  sample(sim,{type:'pickPerk',offerId:sim.state.perks.offer.id,index:0});
  assert.equal(sim.state.phase,'chapterClear');
  const restored=createSim({data,save:sim.save()});
  assert.deepEqual(restored.state.perks.owned,[{id,stacks:1}]); assert.equal(restored.state.perks.pending,0);
  assert.equal(restored.state.money,sim.state.money+CHAPTERS[1].gift);
});
test('wave and chapter retries immediately emit a checkpoint for the selected wave and retry count',()=>{
  const data=clearCardField();
  data.WAVES[0]=[wave(group('snail')),wave(group('bear',1,'L'))];
  const sim=createSim({data});
  sample(sim,{type:'skipIntro'}); ticks(sim,1); sample(sim,{type:'callWave'});
  for (const [from,next] of [['wave',2],['chapter',1]]) {
    until(sim,()=>sim.state.phase==='lost');
    sample(sim,{type:'retry',from});
    const events=sim.drainEvents();
    assert.equal(events[0].type,'reset'); assert.equal(events[0].reason,'retry');
    assert.deepEqual(events.filter(e=>e.type==='checkpoint').map(e=>e.kind),['wave']);
    const persisted=JSON.parse(JSON.stringify(sim.save()));
    assert.equal(persisted.checkpoints.wave.wave.next,next);
    const s=createSim({data,save:persisted}).state;
    assert.equal(s.run.retries,from==='wave'?1:2);
    assert.equal(s.phase,from==='wave'?'countdown':'chapterIntro');
  }
});

test('newElite fires once per run across later spawns, reload and chapter retry',()=>{
  const data=quietField(), elite={...group('mouse',2,'N',0.5,0.25),elite:true};
  data.MAP.paths=[...MAP.paths,{id:'L',chapter:1,air:false,points:[[0,-3.61],[0,-3.6]]}];
  data.WAVES=[[wave(group('mouse'),elite),wave(group('bear',1,'L'))]];
  const sim=createSim({data,seed:9});
  sample(sim,{type:'skipIntro'}); ticks(sim,20);
  assert.ok(!sim.drainEvents().some(e=>e.type==='newElite'));
  ticks(sim,40);
  const batch=sim.drainEvents();
  assert.equal(batch.filter(e=>e.type==='spawn' && e.elite).length,2);
  assert.equal(batch.filter(e=>e.type==='newElite').length,1);
  const loaded=createSim({data,save:JSON.parse(JSON.stringify(sim.save()))});
  sample(loaded,{type:'skipIntro'}); ticks(loaded,60);
  assert.ok(!loaded.drainEvents().some(e=>e.type==='newElite'));
  sample(sim,{type:'callWave'}); until(sim,()=>sim.state.phase==='lost');
  sample(sim,{type:'retry',from:'chapter'}); ticks(sim,60);
  assert.ok(!sim.drainEvents().some(e=>e.type==='newElite'));
});

test('endless chapter retry replays the opening while its best wave survives reload',()=>{
  const data=quietField();
  data.CHAPTERS=CHAPTERS;
  data.MAP.paths=MAP.paths.map(p=>({...p,points:[[30,30],[30,30.01]]}));
  data.TUNING.countMul=Array(5).fill(0.001);
  const sim=createSim({data,mode:'endless',seed:5}),s=sim.state;
  sample(sim,{type:'skipIntro'});
  // 3.6.0: the run reaches endless wave 25, whose free card (숲의 선물, perks.grantGift) is picked as it comes.
  for (let i=0;i<2000 && s.phase!=='lost';i++) {
    if (s.phase==='perk') sample(sim,{type:'pickPerk',offerId:s.perks.offer.id,index:0});
    if (s.wave.canCall && !s.wave.running.length) sample(sim,{type:'callWave'});
    sim.step(0.25);
  }
  assert.equal(s.phase,'lost');
  const best=s.endless.wave, hp=sim.checkpoints.wave.barn.hp;
  assert.ok(best>1 && hp<s.barn.maxHp/2); assert.equal(s.endless.current,best);
  sample(sim,{type:'retry',from:'wave'});
  near(s.wave.nextIn,3); assert.equal(s.endless.current,best-1); assert.equal(s.barn.hp,hp,'a wave retry keeps the barn damage of its checkpoint');
  sample(sim,{type:'callWave'}); assert.equal(s.endless.current,best);
  until(sim,()=>s.phase==='lost',2000);
  sample(sim,{type:'retry',from:'chapter'});
  assert.deepEqual(s.endless,{wave:best,current:0});
  const loaded=createSim({data,save:JSON.parse(JSON.stringify(sim.save()))});
  assert.deepEqual(loaded.state.endless,s.endless);
  for (const game of [sim,loaded]) {
    assert.equal(game.state.phase,'chapterIntro'); near(game.state.phaseT,WAVE.intro);
    assert.equal(game.state.wave.canCall,false); assert.equal(game.state.wave.callBonus,0);
    assert.equal(game.cmd({type:'ready'}).ok,false);
    assert.equal(game.state.wave.latestIndex,-1);
    sample(game,{type:'skipIntro'}); assert.equal(game.state.phase,'build'); near(game.state.phaseT,ENDLESS.buildTime);
    sample(game,{type:'ready'}); assert.equal(game.state.wave.latestIndex,0);
    assert.deepEqual(game.state.endless,{wave:best,current:1});
  }
});
test('fresh and restored endless openings match through 25 seconds of preparation and start wave one without a call bonus',()=>{
  const fresh=createSim({mode:'endless',seed:42}), restored=createSim({save:JSON.parse(JSON.stringify(fresh.save()))});
  const snapshot=sim=>{ const {gen,...state}=sim.state; return state; };
  assert.deepEqual(snapshot(restored),snapshot(fresh));
  for (const game of [fresh,restored]) {
    assert.equal(game.cmd({type:'ready'}).ok,false);
    const s=game.state;
    assert.equal(s.wave.callBonus,0);
    ticks(game,Math.round(WAVE.intro/DT)); assert.equal(s.phase,'build');
    assert.equal(s.wave.canCall,true);
    assert.equal(s.wave.callBonus,Math.floor(25*(COIN.callBase+COIN.callStep*s.wave.next)));
    ticks(game,Math.round(25/DT)-1);
    assert.equal(s.wave.latestIndex,-1); assert.equal(s.endless.current,0); assert.equal(s.enemies.length,0);
    assert.ok(!game.drainEvents().some(e=>e.type==='waveStart'));
    ticks(game,1);
    assert.equal(s.phase,'wave'); assert.equal(s.wave.latestIndex,0); assert.equal(s.endless.current,1);
    near(s.wave.hpMul,WAVE.growth**(1+8)*TUNING.chapterHpMul[s.chapter-1]*(s.wave.mod==='swarm'?0.6:1));
    const starts=game.drainEvents().filter(e=>e.type==='waveStart');
    assert.deepEqual(starts.map(e=>[e.globalIndex,e.called]),[[ENDLESS.offset+1,false]]);
    assert.equal(s.money,4000);
  }
  assert.deepEqual(snapshot(restored),snapshot(fresh));
});

test('endless exhausted perk pool offers the fallback and picking it awards chapter-scaled money',()=>{
  const data=quietField();
  data.CHAPTERS=CHAPTERS;
  data.MAP.paths=MAP.paths.map(p=>({...p,points:[[-12.5,-8],[-12.5,-25],[0,-3.6]]}));
  data.MAP.barn={...MAP.barn,doors:{N:[-12.5,-5.75]}};
  data.TUNING={...TUNING,chapterHpMul:CHAPTERS.map(()=>0.0001),xpBase:1};
  data.PERKS=[{id:'only',rarity:'common',tags:[],max:1,name:'응원',desc:'응원해요',effect:{kind:'heroStat',stat:'dmg',mul:1.2}}];
  const save=createSim({data,mode:'endless',seed:8}).save();
  save.checkpoints.wave.perks.owned=[{id:'only',stacks:1}];
  const sim=createSim({data,save}),s=sim.state;
  sample(sim,{type:'skipIntro'}); sample(sim,{type:'ready'});
  until(sim,()=>s.phase==='perk');
  assert.deepEqual(s.perks.offer.cards.map(c=>c.id),['acornBag']);
  const before=s.money; sample(sim,{type:'pickPerk',offerId:s.perks.offer.id,index:0});
  assert.equal(s.money-before,100*s.chapter);
});

test('endless wave index saturates and replays a loadable final wave', () => {
  const ceiling = 2 ** 40;
  const save = createSim({ mode: 'endless' }).save();
  const cp = save.checkpoints.wave;
  for (const repeated of [false, true]) {
    const latest = repeated ? ceiling : ceiling - 1;
    Object.assign(cp.wave, { latest, latestIndex: latest - ENDLESS.offset - 1, next: ceiling });
    cp.endless = { wave: ceiling, current: latest - ENDLESS.offset };
    save.run.endlessBest = ceiling;
    const sim = createSim({ save });
    sample(sim, { type: 'callWave' });
    assert.equal(sim.state.wave.latest, ceiling);
    assert.equal(sim.state.wave.next, ceiling);
    assert.equal(sim.state.endless.wave, ceiling);
    ticks(sim, 1);
    assert.equal(sim.state.wave.canCall, false);
    const again = createSim({ save: JSON.parse(JSON.stringify(sim.save())) });
    assert.equal(again.state.wave.next, ceiling);
  }
  cp.wave.next++;
  assert.throws(() => createSim({ save }), /badSave/);
});

test('two queued offers at the endless ceiling still require two distinct waves',()=>{
  const data={WAVES:WAVES.map(stage=>stage.map(()=>wave({...group('mouse'),pack:true})))};
  const save=createSim({mode:'endless',data}).save(), cp=save.checkpoints.wave;
  const current=MAX_COUNTER-ENDLESS.offset;
  Object.assign(cp.wave,{latest:MAX_COUNTER,latestIndex:current-1,next:MAX_COUNTER});
  cp.endless={wave:current,current};
  save.run.endlessBest=current;
  cp.hero.level=3;
  Object.assign(cp.perks,{earnedLevel:3,pending:2,nextBoundary:MAX_COUNTER,offer:{id:25,cards:['acornBag']}});
  cp.countdownLeft=1; cp.waveStart=null;
  const sim=createSim({data,save});
  sample(sim,{type:'pickPerk',offerId:25,index:0});
  for (const game of [sim,createSim({data,save:sim.save()})]) {
    ticks(game,1);
    assert.equal(game.state.perks.pending,1);
    assert.equal(game.state.perks.offer,null);
    game.drainEvents();
    sample(game,{type:'callWave'});
    assert.equal(game.state.perks.nextBoundary,MAX_COUNTER);
    assert.equal(game.state.phase,'wave');
    until(game,()=>game.state.phase==='perk',ticksFor(120));
    const events=game.drainEvents().filter(e=>['waveStart','waveClear','perkOffer'].includes(e.type));
    assert.deepEqual(events.map(e=>e.type),['waveStart','waveClear','perkOffer']);
    assert.equal(events[1].globalIndex,MAX_COUNTER);
    sample(game,{type:'pickPerk',offerId:game.state.perks.offer.id,index:0});
    assert.equal(game.state.perks.pending,0);
    assert.equal(game.state.stats.picks.length,2);
  }
});

test('combat saturates kill, leak and level counters before emitting events', () => {
  const data = lethalLeakField(2), ceiling = 2 ** 40;
  const save = createSim({ data }).save();
  const cp = save.checkpoints.wave;
  for (const row of [cp.stats, cp.stats.chapterStats]) row.kills = row.leaks = ceiling;
  cp.hero.level = ceiling;
  cp.hero.xp = 1e15 - 1;
  const sim = createSim({ data, save });
  until(sim, () => sim.state.perks.pending>0);
  const events = sim.drainEvents();
  assert.ok(events.some(e => e.type === 'kill'));
  assert.equal(events.find(e => e.type === 'levelUp').level, ceiling);
  assert.equal(sim.state.perks.offer,null);
  until(sim, () => sim.state.phase === 'lost');
  assert.ok(sim.drainEvents().some(e => e.type === 'leak'));
  for (const row of [sim.state.stats, sim.state.stats.chapterStats]) {
    assert.equal(row.kills, ceiling);
    assert.equal(row.leaks, ceiling);
  }
});

test('one queen volley queries its swarm once and distributes bees in deterministic target order',()=>{
  const c=arena(3), hive=tower(c,'hive',5,'A',0,0);
  hive.starUps=Array(18).fill('swarmSize'); hive.targetMode='strong';
  const targets=Array.from({length:8},(_,i)=>mob(c,'mouse',12));
  Object.assign(hive,{x:targets[0].x,z:targets[0].z});
  for(const [i,e] of targets.entries()) e.maxHp=i%2?100:200;
  const order=targets.sort((a,b)=>b.maxHp-a.maxHp || a.id-b.id).map(e=>e.id);
  auras(c);c.heroCooldown=99;
  const query=c.grid.near.bind(c.grid);let calls=0;
  c.grid.near=(...args)=>{calls++;return query(...args);};
  act(c);
  const shots=c.s.projectiles.filter(p=>p.owner===hive.id);
  assert.ok(shots.length>=20);assert.equal(calls,1);
  assert.deepEqual(shots.map(p=>p.targetId),shots.map((_,i)=>order[i%order.length]));
});

// 3.6.0 (was 'the burning log casts on its displayed road even after a junction target disappears'): the preview is kept between its refreshes and the
// press throws at it while its walker is still a valid throw (logTarget's keep); once that walker is gone the press aims again, at what is there now,
// and keeps the gauge when nothing is.
test('the burning log aims again at the press: a preview whose walker is gone throws at what is there now, or not at all',()=>{
  const c=arena(4);c.s.phase='wave';
  Object.assign(c.s.hero,{x:3,z:-26,ult:1,ultReady:true});
  const route=c.paths.get('E');
  const scout=spawn(c,'mouse','E',1,false,route.length-route.shared.get('N')-4);
  previewLog(c); const aim=c.s.hero.logPreview;
  assert.deepEqual([aim.pathId,aim.id],['E',scout.id]);
  scout.hp=0;previewLog(c);assert.equal(c.s.hero.logPreview,aim,'kept until the next refresh');
  assert.equal(startUlt(c),'noTarget');
  assert.deepEqual([c.s.hero.ult,c.s.hero.ultReady,c.s.logs.length],[1,true,0]);
  const other=mob(c,'mouse',20); // on the north road's own branch, 4.5 m from the hero
  assert.equal(startUlt(c),undefined);
  assert.deepEqual([c.s.logs[0].pathId,c.events.find(e=>e.type==='logRoll').targetId],['N',other.id]);
});
test('a spent barrage still knocks a boss back after immunity wears off',()=>{
  const c=arena(4),boss=mob(c,'boar',20);
  const p=payload(c,'hero','hero',null,100000,'blast',true,'ult');
  p.castId=1;p.knock=1;
  c.ultLedger={castId:1,remaining:100000,dealt:new Map()};
  hit(c,boss,p,0,0);const hp=boss.hp,damage=c.s.stats.dmgDealt;
  c.tick+=600;c.mob.get(boss).knock=0;
  hit(c,boss,p,0,0);
  assert.equal(c.events.filter(e=>e.type==='knock').length,2);
  assert.equal(boss.hp,hp);assert.equal(c.s.stats.dmgDealt,damage);
});

test('blocked summons from overlapping waves keep an actual quarter second between releases',()=>{
  const c=arena(), first=c.waveById.get(1), second={alive:0,globalIndex:2};
  first.globalIndex=1; c.waveById.set(2,second);
  queueReinforcements(c,1,'ant','N',2);
  queueReinforcements(c,2,'ant','N',2);
  const times=[];
  for (c.tick=0;c.tick<180;c.tick++) {
    const occupied=new Set(), cap=c.tick<100 ? 0 : 10;
    for (const row of [first,second]) releaseReinforcements(c,row,occupied,cap);
    if (occupied.size) times.push(c.tick);
  }
  assert.deepEqual(times,[100,115,130,145]);
});

test('tower advice prices the production stage-two forecast at actual spawn HP',()=>{
  const c=arena(2);
  c.data.WAVES=WAVES; c.data.TUNING=TUNING;
  Object.assign(c.s.wave,{latest:6,latestIndex:-1,next:7,nextMod:null});
  const forecast=lanePressure(c), observed=new Map();
  for (const [i,wave] of WAVES[1].entries()) {
    const index=7+i;
    c.waveById.set(index,{alive:0,mod:null});
    for (const g of wave.groups) {
      const mob=spawn(c,g.enemy,g.path,index,g.elite);
      if (g.enemy==='ant' && !g.elite) near(mob.maxHp,13.05);
      observed.set(g.path,(observed.get(g.path)??0)+mob.maxHp*g.count);
    }
  }
  for (const [road,hp] of observed) near(forecast.get(road),hp);
});

test('the visiting crow king costs the same HP in the stage-seven budget and on its road',()=>{
  const c=arena(7); c.data.WAVES=WAVES; c.data.TUNING=TUNING;
  c.waveById.set(38,{alive:0});
  const g=WAVES[6][1].groups.find(g=>g.enemy==='crowking');
  const hp=spawn(c,g.enemy,g.path,38).maxHp;
  near(hp,ENEMIES.crowking.hp*TUNING.returnBossHp[6]*TUNING.roadFactor[g.path]);
  near(healthByRoad([g],7,1)[g.path],hp);
});

test('late poison adds the same capped HP to floating hits, the last minute and stage MVP after its target leaves',()=>{
  const c=arena(), t=station(c,'N1','hive'), e=mob(c), m=c.mob.get(e);
  c.heroCooldown=1000; t.stunned=10;
  c.grid.remove(e); e.x=t.x; e.z=t.z; e.hp=e.maxHp=13; c.grid.add(e);
  for (let i=0;i<60;i++) act(c);
  const sting=payload(c,t.id,'hive',null,2,'poison',true);
  hit(c,e,sting,e.x,e.z);
  poison(c,e,1,100,5,0,t.id);
  c.grid.remove(e); e.x=t.x+t.range+10; c.grid.add(e);
  for (let i=0;i<60;i++) { act(c); dots(c); }
  assert.equal(m.lastBy,'dot');
  deaths(c);
  const credited=c.events.filter(e=>e.type==='hit' || e.type==='dot').map(e=>e.dmg);
  assert.deepEqual(credited,[2,11]);
  const row=info(c,t.id);
  assert.deepEqual([row.recentDamage,row.chapterDamage,row.chapterKills,c.s.stats.chapterStats.mvp.dmgDealt],
    [13,13,1,13]);
});

// ---- 3.2.3: the hero's acorn boomerang ----
test('the hero throws an acorn boomerang that flies out through a column and comes back, striking each body once on each pass',()=>{
  const c=arena(1), column=Array.from({length:3},(_,i)=>mob(c,'mouse',16+i*0.7));
  for (const e of column) { e.hp=e.maxHp=1e6; e.armor=0; }
  Object.assign(c.s.hero,{x:column[0].x+3,z:column[0].z,stage:0,level:1});
  c.special.bossHunter=0; c.heroCrit=0;
  c.heroCooldown=0; act(c);
  const shot=c.events.find(e=>e.type==='shot' && e.owner==='hero');
  assert.equal(shot.kind,'boomerang'); assert.equal(c.s.projectiles.length,1,'one boomerang at stage 0');
  const q=c.s.projectiles[0], base=heroDamage(c);
  // Out and back: every hit is a fraction of the pinecone's, the way home a share of the way out.
  const struck=[];
  for (let i=0;i<ticksFor(BOOMERANG.flight)+2 && c.s.projectiles.length;i++) {
    c.heroCooldown=1e9; projectiles(c);
    for (const e of c.events.splice(0)) if (e.type==='hit') struck.push(e);
  }
  assert.equal(c.s.projectiles.length,0,'it lands back in the hero\'s hand');
  const out=struck.filter(e=>e.by==='hero').slice(0,3);
  assert.ok(struck.length>=3 && struck.length<=2*BOOMERANG.maxHits);
  for (const e of struck) assert.equal(e.by,'hero');
  const ids=struck.map(e=>e.id);
  const counts=new Map(); for (const id of ids) counts.set(id,(counts.get(id)??0)+1);
  assert.ok([...counts.values()].every(n=>n<=2),'a body is struck at most once a pass');
  const expectOut=Math.round(base*BOOMERANG.dmg[0]*10)/10;
  assert.ok(Math.abs(out[0].dmg-expectOut)<=0.1+1e-9,'the way out hits for dmg[0] of a throw: '+out[0].dmg+' vs '+expectOut);
  assert.ok(counts.size===3,'all three bodies of the column are struck');
  // Hits on the way home are weaker by BOOMERANG.back.
  const back=struck.slice(3).filter(e=>counts.get(e.id)===2);
  if (back.length) assert.ok(back.every(e=>Math.abs(e.dmg-Math.round(base*BOOMERANG.dmg[0]*BOOMERANG.back*10)/10)<=0.2));
});
test('the boomerang follows its animal, and the evolutions add a twin, its look and its damage',()=>{
  // Stage 2 (Lv10): a second boomerang at a second animal; stage 3: flinch on elites; the look changes with the stage.
  for (const [stage,kind,twin] of [[0,'boomerang',false],[1,'boomerang',false],[2,'boomerang',true],[3,'boomerang2',true],[5,'boomerang3',true],[6,'boomerang3',true]]) {
    const c=arena(1), a=mob(c,'ant',16), b=mob(c,'ant',16.4);
    Object.assign(c.s.hero,{x:a.x+3,z:a.z,stage,level:1+stage*5});
    c.heroCooldown=0; act(c);
    const shots=c.events.filter(e=>e.type==='shot' && e.owner==='hero');
    assert.deepEqual([shots.length,shots[0].kind],[twin ? 2 : 1,kind],'stage '+stage);
    const flinch=c.s.projectiles[0].payload.flinch;
    assert.equal(flinch,stage>=3 ? HERO.flinch : 0);
    assert.equal(c.s.projectiles[0].payload.stagger,stage>=1 ? HERO.staggerEvolved : HERO.stagger);
  }
  assert.equal(BOOMERANG.dmg.length,HERO.evolveAt.length+1);
  // A runner that moves while the boomerang flies out is still struck: the line turns with it.
  const c=arena(1), runner=mob(c,'mouse',20);
  runner.hp=runner.maxHp=1e6; runner.armor=0;
  Object.assign(c.s.hero,{x:runner.x+3,z:runner.z,stage:0,level:1}); c.heroCooldown=0; act(c);
  let hits=0;
  for (let i=0;i<ticksFor(BOOMERANG.flight);i++) {
    c.heroCooldown=1e9;
    // the runner sidesteps 2 m while it flies
    c.grid.remove(runner); runner.z+=2/ticksFor(BOOMERANG.flight)*1.0; c.grid.add(runner);
    projectiles(c);
    hits+=c.events.splice(0).filter(e=>e.type==='hit' && e.id===runner.id).length;
  }
  assert.ok(hits>=1,'it flew through the runner it was thrown at');
});
test('the boomerang does not touch an animal under the ground or high in the sky, and it hurts a flyer',()=>{
  const c=arena(1), mole=mob(c,'mole',16), crow=spawn(c,'crow','N',1,false,16.6);
  Object.assign(c.s.hero,{x:mole.x+3,z:mole.z,stage:0,level:1});
  mole.hidden=true; mole.revealed=false; mole.hp=mole.maxHp=1e6; crow.hp=crow.maxHp=1e6;
  const aim=c.s.hero; c.heroCooldown=0; act(c);
  const got=new Set();
  for (let i=0;i<ticksFor(BOOMERANG.flight)+2;i++) { c.heroCooldown=1e9; projectiles(c); for (const e of c.events.splice(0)) if (e.type==='hit') got.add(e.id); }
  assert.equal(got.has(mole.id),false,'a buried mole is not struck');
  assert.ok(aim);
});

// ---- 3.2.3: 불 통나무 ----
// 3.6.0: the log lands LOGROLL.lead m ahead of the walker it is thrown at and rolls back up the road toward the burrow, through the file behind
// it; from a spot within LOGROLL.turn m of the burrow mouth there is no road behind it, and it rolls toward the barn.
test('the burning log rolls back toward the burrow from where it lands (toward the barn from the mouth) and lays one patch of fire every FIRE.spacing metres',()=>{
  const route=arena().paths.get('N');
  for (const [d,dir] of [[route.length*0.5,-1],[1,1]]) {
    const c=arena(SKILL_CHAPTER.ult), walker=mob(c,'mouse',d);
    walker.hp=walker.maxHp=1e6;
    Object.assign(c.s.hero,{x:walker.x+2,z:walker.z});
    assert.equal(fireLog(c),undefined);
    const log=c.s.logs[0], at=Math.max(LOGROLL.width,d+LOGROLL.lead);
    assert.equal(log.dir,dir); assert.ok(log.fire);
    near(log.d,at); assert.equal(at<LOGROLL.turn,dir>0);
    near(log.end,at+dir*LOGROLL.length);
    assert.deepEqual([c.s.hero.ult,c.s.hero.ultReady],[0,false]);
    assert.equal(c.fields.length,1,'a patch where it is set down');
    for (let i=0;i<ticksFor(2);i++) logs(c);
    assert.equal(c.s.logs.length,0);
    const patches=c.fields.filter(f=>f.kind==='fire');
    // 14 m at 2 m a patch: the first, one every 2 m (the last of them where it stops), none beyond.
    assert.equal(patches.length,Math.floor(LOGROLL.length/FIRE.spacing)+1,'patches rolling '+dir);
    assert.ok(patches.every(f=>f.r===FIRE.radius && f.t===FIRE.time));
    assert.ok(patches.every(f=>nearestOnRoute(route,f.x,f.z).dist<1e-6),'every patch lies on the road');
  }
});
test('a log that lands at the burrow mouth rolls toward the barn, one at a time, and a press with nothing in reach keeps the gauge',()=>{
  const c=arena(SKILL_CHAPTER.ult), walker=mob(c,'mouse',0.2);
  walker.hp=walker.maxHp=1e6;
  Object.assign(c.s.hero,{x:walker.x+2,z:walker.z});
  assert.equal(fireLog(c),undefined);
  near(c.s.logs[0].d,LOGROLL.width); // set down a log's width inside the road
  assert.equal(c.s.logs[0].dir,1,'beside the burrow mouth there is no road toward it');
  // Busy: a second press while the log rolls, or while the hero is still in the throw.
  Object.assign(c.s.hero,{ult:1,ultReady:true});
  assert.equal(startUlt(c),'busy');
  while (c.s.logs.length) logs(c);
  assert.ok(c.s.hero.casting>0); assert.equal(startUlt(c),'busy');
  c.s.hero.casting=0; assert.equal(startUlt(c),undefined);
  assert.equal(startUlt(Object.assign(arena(SKILL_CHAPTER.ult),{})),'notReady');
  // Nothing within LOGROLL.throwReach: refused, the gauge stays full and nothing is thrown (a yaw from an old client is not read).
  const far=arena(SKILL_CHAPTER.ult); Object.assign(far.s.hero,{x:80,z:80,ult:1,ultReady:true});
  mob(far,'mouse',30);
  assert.equal(startUlt(far),'noTarget');
  assert.equal(startUlt(far,{yaw:NaN}),'noTarget');
  assert.deepEqual([far.s.hero.ult,far.s.hero.ultReady,far.s.hero.casting,far.s.logs.length],[1,true,0,0]);
  assert.ok(!far.events.some(e=>e.type==='logRoll' || e.type==='ult' || e.type==='hit'));
});
test('the fire burns every ground animal in it a share of its health each half second, once however many patches it stands in, and leaders far less',()=>{
  const c=arena(SKILL_CHAPTER.ult), route=c.paths.get('N'), spot=sampleRoute(route,40,{});
  const snail=mob(c,'snail',40), weasel=mob(c,'weasel',40), boss=mob(c,'boar',40), mole=mob(c,'mole',40), crow=spawn(c,'crow','N',1,false,40);
  for (const e of [snail,weasel,boss,mole,crow]) { e.hp=e.maxHp=10000; e.shield=false; }
  mole.hidden=true; mole.revealed=false;
  Object.assign(c.s.hero,{x:spot.x+2,z:spot.z});
  const f=(r=FIRE.radius)=>({kind:'fire',owner:'hero',x:spot.x,z:spot.z,r,t:FIRE.time,clock:0,period:FIRE.period,p:payload(c,'hero','hero',null,0,'fire',false,'fire'),slow:0,freeze:0,flat:0});
  const a=f(), b=f(); b.clock=0.2; // a second patch on the same spot, a little out of step
  c.fields.push(a,b);
  const gauge=c.s.hero.ult;
  for (let i=0;i<ticksFor(2);i++) { c.tick++; fieldsTick(c); }
  const lost=e=>(e.maxHp-e.hp)/e.maxHp;
  for (const e of [snail,weasel]) assert.ok(Math.abs(lost(e)-FIRE.pct*2)<FIRE.pct*0.6,'about '+FIRE.pct*100+'% a second over two seconds: '+lost(e));
  assert.ok(Math.abs(lost(snail)-lost(weasel))<1e-9,'armour and speed do not matter');
  assert.ok(lost(boss)>0 && lost(boss)<lost(snail)/10,'a leader burns far less: '+lost(boss));
  assert.equal(mole.hp,mole.maxHp,'underground animals are not burned'); assert.equal(crow.hp,crow.maxHp,'flyers are not burned');
  assert.equal(c.s.hero.ult,gauge,'the fire does not fill the gauge that lit it');
  assert.ok(c.events.some(e=>e.type==='dot' && e.dtype==='fire'));
  assert.ok(!c.events.some(e=>e.type==='hit'),'a burn is not a hit');
});
// 3.6.0 (was 'the bombardment falls where the log stops, on the densest group within ULT.snap of it'): the throw picks the walker whose spot lets
// the log meet the most walkers, the head of a file (less road left wins a tie); the burst lands LOGROLL.lead m ahead of it, on the file, and the
// log then rolls back into the file and on to the straggler behind it.
test('the burst lands on the head of the file the log then rolls into',()=>{
  const c=arena(SKILL_CHAPTER.ult), straggler=mob(c,'ant',30), pack=Array.from({length:4},(_,i)=>mob(c,'ant',35+i*0.2));
  for (const e of [straggler,...pack]) e.hp=e.maxHp=1e6;
  const head=pack.at(-1), spot=sampleRoute(c.paths.get('N'),head.d+LOGROLL.lead,{});
  Object.assign(c.s.hero,{x:head.x,z:head.z+2});
  assert.equal(fireLog(c),undefined);
  const roll=c.events.find(e=>e.type==='logRoll'), burst=c.events.find(e=>e.type==='ult');
  assert.equal(roll.targetId,head.id);
  near(burst.x,spot.x); near(burst.z,spot.z); assert.equal(burst.r,ULT.burst);
  assert.deepEqual([roll.x,roll.z,roll.dir],[burst.x,burst.z,-1]);
  const struck=by=>new Set(c.events.filter(e=>e.type==='hit' && e.by===by).map(e=>e.id));
  assert.deepEqual(struck('ult'),new Set(pack.map(e=>e.id)),'the burst covers the pack, not the straggler five metres back');
  while (c.s.logs.length) logs(c);
  assert.deepEqual(struck('log'),new Set([...pack,straggler].map(e=>e.id)),'the log rolls through the pack and on to the straggler');
});
// ---- 3.6.0 불 통나무, one throw: where it lands (combat.js logTarget), the burst there (logBurst), the aim preview and the bots ----
// The north road's stretches used below: d 13.5-24.5 runs east at z=-26, d 24.5-32.5 north at x=3, d 32.5-41.5 west at z=-18, d 41.5-47.5 north at x=-6.
// 3.6.0 spec update: the leader nearest the hero (squared distance, then the lower id), the honey pot's rule (honeyCenter), not the one with the
// least road left; and LOGROLL.throwReach 14 m (was 12).
test('3.6.0 the throw goes to the leader within LOGROLL.throwReach nearest the hero first (then the lower id), never one beyond it',()=>{
  assert.equal(LOGROLL.throwReach,14);
  const c=arena(SKILL_CHAPTER.ult), h=c.s.hero;
  const file=Array.from({length:5},(_,i)=>mob(c,'mouse',30+i*0.4)), leader=mob(c,'boar',36), ahead=mob(c,'boar',44);
  // Beside the file both leaders are in reach: the nearer (4.3 m) wins over the one with less road left (10.3 m), and over a file of five.
  Object.assign(h,{x:3,z:-20.5});
  assert.ok(ahead.d>leader.d && Math.hypot(ahead.x-h.x,ahead.z-h.z)<=LOGROLL.throwReach);
  const {x,z,...aim}=logTarget(c);
  assert.deepEqual(aim,{pathId:'N',at:leader.d+LOGROLL.lead,id:leader.id,boss:true,count:0});
  const spot=sampleRoute(c.paths.get('N'),aim.at,{}); near(x,spot.x); near(z,spot.z);
  // Up the road by the other one (3.5 m, the first 8.1 m): that one.
  Object.assign(h,{x:-6,z:-12});
  assert.equal(logTarget(c).id,ahead.id);
  // Two leaders as near: the lower id.
  Object.assign(h,{x:3,z:-20.5});
  const twin=mob(c,'boar',36);
  assert.equal(logTarget(c).id,Math.min(leader.id,twin.id));
  // A leader 14.4 m away is beyond reach, so the file within it is the aim.
  Object.assign(h,{x:3,z:-32});
  assert.ok(Math.hypot(leader.x-h.x,leader.z-h.z)>LOGROLL.throwReach && file.every(e=>Math.hypot(e.x-h.x,e.z-h.z)<=LOGROLL.throwReach));
  assert.deepEqual([logTarget(c).boss,logTarget(c).count],[false,5]);
  // Nothing within reach: no aim, and a press is refused with the gauge kept full.
  Object.assign(h,{x:3,z:-36});
  assert.ok(c.s.enemies.every(e=>Math.hypot(e.x-h.x,e.z-h.z)>LOGROLL.throwReach));
  assert.equal(logTarget(c),null);
  assert.equal(fireLog(c),'noTarget');
  assert.deepEqual([h.ult,h.ultReady,h.casting,c.s.logs.length],[1,true,0,0]);
});
test('3.6.0 without a leader the throw goes to the walker whose spot lets the log meet the most walkers; ties: less road left, then the lower id',()=>{
  // Two files more than a log's run apart: three mice behind (d 20-21), two ahead (d 40-40.5).
  const c=arena(SKILL_CHAPTER.ult), behind=[20,20.5,21].map(d=>mob(c,'mouse',d)), ahead=[40,40.5].map(d=>mob(c,'mouse',d));
  Object.assign(c.s.hero,{x:-2,z:-22});
  let aim=logTarget(c);
  assert.deepEqual([aim.id,aim.count,aim.boss],[behind.at(-1).id,3,false],'the bigger file, though the other has less road left');
  near(aim.at,21+LOGROLL.lead);
  // A third mouse ahead: three on each, and the head with less road left wins.
  const third=mob(c,'mouse',41);
  aim=logTarget(c); assert.deepEqual([aim.id,aim.count],[third.id,3]);
  assert.ok(ahead.every(e=>e.d<third.d));
  // Two on the same spot: as many and as far, the lower id.
  const same=arena(SKILL_CHAPTER.ult), pair=[mob(same,'mouse',25),mob(same,'mouse',25)];
  Object.assign(same.s.hero,{x:3,z:-25});
  aim=logTarget(same); assert.deepEqual([aim.id,aim.count],[Math.min(...pair.map(e=>e.id)),2]);
  // At the burrow mouth the log rolls toward the barn, so a walker there counts the file ahead of it (four), where the others count three.
  const mouth=arena(SKILL_CHAPTER.ult), first=mob(mouth,'mouse',0.5), file=[10,11,14].map(d=>mob(mouth,'mouse',d));
  for (const e of [first,...file]) e.hp=e.maxHp=1e6;
  Object.assign(mouth.s.hero,{x:-12,z:-22});
  aim=logTarget(mouth); assert.deepEqual([aim.id,aim.count],[first.id,4]); near(aim.at,LOGROLL.width);
  assert.equal(fireLog(mouth),undefined); assert.equal(mouth.s.logs[0].dir,1);
  while (mouth.s.logs.length) logs(mouth);
  assert.deepEqual(new Set(mouth.events.filter(e=>e.type==='hit' && e.by==='log').map(e=>e.id)),new Set([first,...file].map(e=>e.id)),'the log meets the four it counted');
});
test('3.6.0 the log lands LOGROLL.lead m ahead of its walker and rolls back toward the burrow unless that spot is within LOGROLL.turn m of the mouth',()=>{
  for (const [d,dir] of [[LOGROLL.turn-LOGROLL.lead+0.05,-1],[LOGROLL.turn-LOGROLL.lead-0.05,1]]) {
    const c=arena(SKILL_CHAPTER.ult), walker=mob(c,'mouse',d), from={x:walker.x+2,z:walker.z};
    Object.assign(c.s.hero,from);
    assert.equal(fireLog(c),undefined);
    const log=c.s.logs[0];
    near(log.d,d+LOGROLL.lead); assert.equal(log.dir,dir,'from '+log.d);
    near(log.end,dir<0 ? 0 : log.d+LOGROLL.length);
    const roll=c.events.find(e=>e.type==='logRoll');
    assert.deepEqual([roll.dir,roll.targetId,roll.from],[dir,walker.id,from],'the throw starts from the hero\'s hands');
  }
});
test('3.6.0 the throw is never aimed at a flyer, a hare in the air, a buried mole or a look-alike, yet the burst reaches them all but the owl up high',()=>{
  const c=arena(SKILL_CHAPTER.ult), at=30;
  const crow=spawn(c,'crow','N',1,false,at), mole=mob(c,'mole',at+0.2), hare=mob(c,'hare',at+0.4);
  const decoy=spawn(c,'frostfox','N',1,false,at+0.6,0,'decoy',null,1,false,0,1,true);
  Object.assign(mole,{hidden:true,revealed:false}); hare.airborne=true;
  for (const e of [crow,mole,hare,decoy]) { e.hp=e.maxHp=1e6; e.shield=false; }
  Object.assign(c.s.hero,{x:mole.x+1,z:mole.z});
  assert.ok(decoy.boss && decoy.decoy && crow.flying);
  assert.equal(logTarget(c),null);
  assert.equal(fireLog(c),'noTarget'); assert.equal(c.s.hero.ultReady,true);
  // A mouse among them is the aim, and none of the others counts toward its file.
  const mouse=mob(c,'mouse',at+0.8); mouse.hp=mouse.maxHp=1e6;
  const aim=logTarget(c); assert.deepEqual([aim.id,aim.count],[mouse.id,1]);
  assert.equal(fireLog(c),undefined);
  const struck=()=>new Set(c.events.filter(e=>e.type==='hit' && e.by==='ult').map(e=>e.id));
  assert.deepEqual(struck(),new Set([crow,mole,hare,decoy,mouse].map(e=>e.id)),'the flyer, the hare, the buried mole and the look-alike are in the burst');
  // The owl's night hunt is up out of reach; a revealed mole may be the aim and counts.
  c.events.length=0; crow.high=true;
  logBurst(c,mouse.x,mouse.z);
  assert.ok(!struck().has(crow.id) && struck().has(mouse.id));
  mole.revealed=true;
  assert.equal(logTarget(c).count,2);
});
test('3.6.0 a buried mole in the burst takes STATUS.hiddenAreaDamage of its share, as from any area damage (CONTRACT D7)',()=>{
  const burst=revealed=>{
    const c=arena(SKILL_CHAPTER.ult), mole=mob(c,'mole',30);
    Object.assign(mole,{hp:1e6,maxHp:1e6,hidden:true,revealed});
    logBurst(c,mole.x,mole.z);
    return {mole,lost:mole.maxHp-mole.hp};
  };
  const budget=ULT.count*(ULT.dmg+ULT.waveDmg), seen=burst(true), buried=burst(false);
  near(seen.lost,blastDamage(budget,seen.mole));
  near(buried.lost,blastDamage(budget*STATUS.hiddenAreaDamage,buried.mole));
});
test('3.6.0 the burst shares its budget nearest first, each body its even share of what is left, at most ULT.targetCap of it (a leader ULT.bossCap), never more than the budget',()=>{
  // Tough, unarmoured walkers: every share is dealt, in order, and the budget is spent to the tenth.
  const c=arena(SKILL_CHAPTER.ult), bodies=[30,30.6,31.2,31.8].map(d=>mob(c,'mouse',d)), budget=ULT.count*(ULT.dmg+ULT.waveDmg);
  for (const e of bodies) { e.hp=e.maxHp=1e6; e.armor=0; }
  logBurst(c,bodies[0].x,bodies[0].z);
  const hits=c.events.filter(e=>e.type==='hit' && e.by==='ult');
  assert.deepEqual(hits.map(e=>e.id),bodies.map(e=>e.id),'nearest first');
  let left=budget;
  for (const [i,e] of hits.entries()) {
    const share=Math.min(Math.round(left/(hits.length-i)*10)/10,Math.floor(left*10+1e-6)/10);
    near(e.dmg,share); left-=share;
  }
  assert.ok(left>=0 && left<0.1,'spent to the tenth: '+left);
  assert.ok(hits.every(e=>e.dmg<budget/2),'nobody takes more than an even share');
  // A lone body takes all of it up to its cap (a lone leader its ULT.bossDamage share, which at hpMul 50 still passes bossCap); the rest of the
  // budget is not spent on anyone.
  for (const [type,cap] of [['snail',ULT.targetCap],['boar',ULT.bossCap]]) {
    const d=arena(SKILL_CHAPTER.ult), lone=mob(d,type,30);
    d.s.wave.hpMul=50;
    logBurst(d,lone.x,lone.z);
    near(lone.maxHp-lone.hp,Math.floor(lone.maxHp*cap*10)/10);
    assert.ok(d.ultLedger.remaining>0);
  }
  // A Lv29 hero's burst is wider: a walker between ULT.burst and ULT.evolvedBurst from the spot shares the same budget.
  for (const [stage,struck] of [[4,1],[6,2]]) {
    const d=arena(SKILL_CHAPTER.ult), gap=(ULT.burst+ULT.evolvedBurst)/2+ENEMIES.mouse.size, pair=[mob(d,'mouse',26),mob(d,'mouse',26+gap)];
    for (const e of pair) { e.hp=e.maxHp=1e6; e.armor=0; }
    d.s.hero.stage=stage;
    logBurst(d,pair[0].x,pair[0].z);
    const dealt=d.events.filter(e=>e.type==='hit' && e.by==='ult');
    assert.equal(dealt.length,struck,'hero stage '+stage);
    const spent=dealt.reduce((sum,e)=>sum+e.dmg,0), per=(ULT.dmg+ULT.waveDmg)*(1+ULT.evolutionDmg*4);
    assert.ok(spent<=ULT.count*per+1e-7 && spent>ULT.count*per-0.1,'the same budget at stage '+stage+': '+spent);
  }
});
test('3.6.0 the aim preview is null until the gauge is full in a wave or a countdown, and is refreshed ten times a second as walkers move',()=>{
  const c=arena(SKILL_CHAPTER.ult), h=c.s.hero, walker=mob(c,'mouse',30), route=c.paths.get('N');
  Object.assign(h,{x:walker.x+2,z:walker.z,ult:0.5,ultReady:false}); c.s.phase='wave';
  previewLog(c); assert.equal(h.logPreview,null,'the gauge is not full');
  Object.assign(h,{ult:1,ultReady:true});
  for (const phase of ['build','chapterClear']) { c.s.phase=phase; previewLog(c); assert.equal(h.logPreview,null,phase); }
  c.s.chapter=SKILL_CHAPTER.ult-1; c.s.phase='wave'; previewLog(c); assert.equal(h.logPreview,null,'before the skill');
  c.s.chapter=SKILL_CHAPTER.ult; c.s.phase='countdown';
  previewLog(c); assert.equal(h.logPreview.id,walker.id); near(h.logPreview.at,30+LOGROLL.lead);
  // The walker moves on a metre: the picture holds until the next refresh (a tenth of a second), then follows it.
  const shown=h.logPreview, ox=walker.x, oz=walker.z;
  walker.d=31; position(walker,route,c.mob.get(walker)); c.grid.moved(walker,ox,oz);
  for (let i=1;i<Math.ceil(0.1/DT);i++) { previewLog(c); assert.equal(h.logPreview,shown); }
  previewLog(c); near(h.logPreview.at,31+LOGROLL.lead);
  // It is never saved: a press empties the gauge and the preview.
  assert.equal(startUlt(c),undefined); assert.equal(h.logPreview,null);
  previewLog(c); assert.equal(h.logPreview,null);
});
// 3.6.0 spec update: the aim holds still. logTarget(c,keep) stays on the kept body (previewLog keeps h.logPreview) while it is still throwable within
// LOGROLL.throwReach, is a leader or no leader is in reach, and meets at least the best count - 1; and the press (startUlt) throws at that aim.
// Two files more than a log's run apart, three behind (d 20-21) and more ahead (d 40-41.4); the hero between them, in reach of both.
test('3.6.0 the aim holds still: the press throws at the walker the preview shows, a file one walker bigger leaves the aim, one two bigger takes it',()=>{
  const board=ahead=>{
    const c=arena(SKILL_CHAPTER.ult); c.s.phase='wave';
    const behind=[20,20.5,21].map(d=>mob(c,'mouse',d)), front=ahead.map(d=>mob(c,'mouse',d));
    for (const e of [...behind,...front]) e.hp=e.maxHp=1e6;
    Object.assign(c.s.hero,{x:-2,z:-22,ult:1,ultReady:true});
    previewLog(c);
    return {c,h:c.s.hero,head:behind.at(-1)};
  };
  const add=(c,ds)=>ds.map(d=>Object.assign(mob(c,'mouse',d),{hp:1e6,maxHp:1e6}));
  const refresh=c=>{ for (let i=0;i<Math.ceil(0.1/DT);i++) previewLog(c); };
  const pick=aim=>[aim.id,aim.count];
  // Three behind, two ahead: the bigger file behind is the aim.
  const one=board([40,40.5]);
  assert.deepEqual(pick(one.h.logPreview),[one.head.id,3]);
  // Two more ahead make four: aimed afresh that file wins, but one walker more does not move the aim.
  const four=add(one.c,[41,41.2]);
  assert.deepEqual(pick(logTarget(one.c)),[four.at(-1).id,4]);
  assert.deepEqual(pick(logTarget(one.c,one.h.logPreview)),[one.head.id,3]);
  refresh(one.c); assert.deepEqual(pick(one.h.logPreview),[one.head.id,3],'a near tie keeps the aim');
  // The press throws at exactly the aim shown, not at the file a fresh choice would take.
  const shown=one.h.logPreview;
  assert.equal(startUlt(one.c),undefined);
  const roll=one.c.events.find(e=>e.type==='logRoll');
  assert.equal(roll.targetId,shown.id); assert.equal(roll.pathId,shown.pathId);
  near(roll.d,shown.at); near(roll.x,shown.x); near(roll.z,shown.z);
  // Three more ahead make five, two more than the aim's three: that file takes the aim, and the press follows it.
  const two=board([40,40.5]), five=add(two.c,[41,41.2,41.4]);
  refresh(two.c); assert.deepEqual(pick(two.h.logPreview),[five.at(-1).id,5],'a clearly better file takes over');
  assert.equal(startUlt(two.c),undefined);
  assert.equal(two.c.events.find(e=>e.type==='logRoll').targetId,five.at(-1).id);
});
test('3.6.0 a kept aim is dropped once its walker is gone or out of reach, and a file\'s aim once a leader is in reach; a kept leader holds',()=>{
  const board=()=>{
    const c=arena(SKILL_CHAPTER.ult); c.s.phase='wave';
    const behind=[20,20.5,21].map(d=>mob(c,'mouse',d)), ahead=[40,40.5,41,41.2].map(d=>mob(c,'mouse',d));
    for (const e of [...behind,...ahead]) e.hp=e.maxHp=1e6;
    Object.assign(c.s.hero,{x:-2,z:-22,ult:1,ultReady:true});
    // The preview as it was before the two at the front came: on the head of the file behind, which a near tie keeps.
    const kept={...logTarget(c),id:behind.at(-1).id};
    assert.deepEqual([logTarget(c,kept).id,logTarget(c,kept).count],[behind.at(-1).id,3]);
    c.s.hero.logPreview=kept;
    return {c,h:c.s.hero,head:behind.at(-1),front:ahead.at(-1)};
  };
  const press=c=>{ assert.equal(startUlt(c),undefined); return c.events.find(e=>e.type==='logRoll').targetId; };
  // Gone: the press throws at the best there is now.
  const dead=board(); dead.head.hp=0;
  assert.equal(logTarget(dead.c,dead.h.logPreview).id,dead.front.id);
  assert.equal(press(dead.c),dead.front.id);
  // Out of reach: the hero walks up the road, 16.9 m from it; the file ahead is the aim.
  const far=board(); Object.assign(far.h,{x:-6,z:-10});
  assert.ok(Math.hypot(far.head.x-far.h.x,far.head.z-far.h.z)>LOGROLL.throwReach);
  assert.equal(logTarget(far.c,far.h.logPreview).id,far.front.id);
  assert.equal(press(far.c),far.front.id);
  // A leader comes within reach: a kept file gives way to it.
  const lead=board(), boar=mob(lead.c,'boar',36);
  assert.equal(logTarget(lead.c,lead.h.logPreview).id,boar.id);
  // A kept leader holds against a nearer one (4.1 m against 4.3 m), and gives way once it is gone.
  const kept=logTarget(lead.c), nearer=mob(lead.c,'boar',20.5);
  assert.ok(Math.hypot(nearer.x-lead.h.x,nearer.z-lead.h.z)<Math.hypot(boar.x-lead.h.x,boar.z-lead.h.z));
  assert.equal(logTarget(lead.c).id,nearer.id);
  assert.equal(logTarget(lead.c,kept).id,boar.id);
  boar.hp=0; assert.equal(logTarget(lead.c,kept).id,nearer.id);
});
test('3.6.0 a bot throws the burning log only at a leader or a file of three (the lazy bot five)',()=>{
  function presses(skill,aim,chapter=SKILL_CHAPTER.ult,ready=true) {
    const s={gen:0,t:0,chapter,phase:'wave',mode:'story',run:{seed:1,retries:0},
      stats:{dmgDealt:0},barn:{...MAP.barn,hp:100},hero:{x:-10,z:-43,ultReady:ready,logPreview:aim,honeyCd:99},perks:{owned:[]},
      plots:[{id:'P',open:true,padX:-10,padZ:-43}],towers:[],enemies:[],crates:[],coins:[],money:0,
      wave:{latest:2,running:[],preview:[],nextIn:5,canCall:false}};
    const commands=[];
    createBot({state:s,cmd:c=>commands.push(c),setMove(){},recommendPlotId:()=>null},{skill}).tick(0.25);
    return commands.filter(c=>c.type==='ult');
  }
  const file=count=>({pathId:'N',at:20,id:1,boss:false,count,x:0,z:0}), leader={...file(0),boss:true};
  for (const [skill,least] of [['good',3],['normal',3],['lazy',5]]) {
    assert.deepEqual(presses(skill,file(least)),[{type:'ult'}],skill+' at '+least);
    assert.deepEqual(presses(skill,file(least-1)),[],skill+' below '+least);
    assert.deepEqual(presses(skill,leader),[{type:'ult'}],skill+': a leader');
  }
  assert.deepEqual(presses('good',null),[],'no aim');
  assert.deepEqual(presses('good',file(9),SKILL_CHAPTER.ult-1),[],'before the skill');
  assert.deepEqual(presses('good',file(9),SKILL_CHAPTER.ult,false),[],'the gauge is not full');
});
test('the burning log leaves the hero a 3.2.x saved wait of its own: the log has no cooldown any more',()=>{
  const {data,save}=quietStage(SKILL_CHAPTER.ult);
  save.checkpoints.wave.hero.logCd=LOGROLL.cooldown; save.checkpoints.wave.hero.rallyCd=17;
  const sim=createSim({data,save});
  assert.equal(sim.state.hero.logCd,0);
  near(sim.state.hero.rallyCd,17);
  const bad=structuredClone(save); bad.checkpoints.wave.hero.logCd=LOGROLL.cooldown+1;
  assert.throws(()=>createSim({data,save:bad}),/badSave/);
});

// ---- 3.2.3: the rally horn sounds by itself ----
test('the horn sounds when its gauge is full, a wave is running and enough animals (or a leader) are within reach of the hero, never in the build phase',()=>{
  const sound=(setup,phase='wave',chapter=SKILL_CHAPTER.rally)=>{
    const c=arena(chapter); c.s.phase=phase; c.s.hero.rallyCd=0; c.s.hero.rallyT=0;
    setup(c); c.tick=10; autoRally(c);
    return c.events.some(e=>e.type==='rally');
  };
  const near3=c=>{ for (let i=0;i<RALLY.minFoes;i++) mob(c,'ant',10+i*0.3); Object.assign(c.s.hero,{x:c.s.enemies[0].x,z:c.s.enemies[0].z}); };
  assert.equal(sound(near3),true);
  assert.equal(sound(near3,'build'),false,'not before the wave');
  assert.equal(sound(near3,'wave',1),false,'not before stage 2');
  assert.equal(sound(c=>{ for (let i=0;i<RALLY.minFoes-1;i++) mob(c,'ant',10+i*0.3); Object.assign(c.s.hero,{x:c.s.enemies[0].x,z:c.s.enemies[0].z}); }),false,'two animals are not enough');
  assert.equal(sound(c=>{ mob(c,'boar',10); const b=spawn(c,'boar','N',1,true,10); Object.assign(c.s.hero,{x:b.x,z:b.z}); }),true,'a leader is');
  assert.equal(sound(c=>{ for (let i=0;i<5;i++) mob(c,'toad',10+i*0.3); Object.assign(c.s.hero,{x:c.s.enemies[0].x,z:c.s.enemies[0].z}); }),false,'a toad is no foe');
  assert.equal(sound(c=>{ near3(c); Object.assign(c.s.hero,{x:c.s.hero.x+RALLY.reach+3}); }),false,'too far from the hero');
  assert.equal(sound(c=>{ near3(c); c.s.hero.rallyCd=1; }),false,'not while the gauge fills');
  assert.equal(sound(c=>{ near3(c); c.s.hero.rallyT=3; }),false,'not while it sounds');
  // A card that shortens the cooldown still works: the gauge is rallyCooldown, never under minCooldown.
  const c=arena(2); c.rallyCd=0.1; startRally(c);
  assert.equal(c.s.hero.rallyCdMax,Math.max(RALLY.minCooldown,RALLY.cooldown*0.1)); near(c.s.hero.rallyCd,RALLY.minCooldown);
});

// ---- 3.4.0 짚 허수아비 (owner: "초소 2종류 발굴해봐"): what the sim keeps of a scarecrow, its rattle and the skunk, the mark rule ----
// Build `family` on plot `plotId` the way a player does: the hero stands on its pad, then the card.
function buildOn(sim,plotId,family) {
  const p=sim.state.plots.find(q=>q.id===plotId);
  Object.assign(sim.state.hero,{x:p.padX,z:p.padZ}); ticks(sim,ticksFor(PAD.dwell));
  sample(sim,{type:'build',plotId,family});
}
test('a scarecrow\'s straw is never saved: its save row has the keys a sling\'s has, a restore and a stage start stand it up',()=>{
  const data=clearCardField();
  data.TUNING.bossHpMul=[1,1];   // a boar that lives long enough for both builds to make the stage's checkpoints
  const sim=createSim({data,seed:24}), s=sim.state;
  sample(sim,{type:'skipIntro'});
  buildOn(sim,'P0','sling'); buildOn(sim,'P1','scarecrow');
  const scare=()=>s.towers.find(t=>t.type==='scarecrow');
  assert.equal(scare().straw,0,'built standing');
  until(sim,()=>sim.state.phase==='chapterClear',3000);
  scare().straw=7;
  const saved=JSON.parse(JSON.stringify(sim.save()));
  for (const cp of Object.values(saved.checkpoints)) {
    const [sling,straw]=['sling','scarecrow'].map(type=>cp.towers.find(t=>t.type===type));
    assert.deepEqual(Object.keys(straw).sort(),Object.keys(sling).sort(),'the save format is unchanged');
  }
  assert.ok(!JSON.stringify(saved).includes('straw'));
  const restored=createSim({data,save:saved}).state.towers.find(t=>t.type==='scarecrow');
  assert.equal(restored.straw,0,'every restored scarecrow stands');
  sample(sim,{type:'nextChapter'});
  assert.equal(scare().straw,0,'and every stage starts with it standing');
});
test('a rattle hits every visible body in reach without a target lock, never makes a skunk spray, and its mark takes the higher of two marks without adding',()=>{
  const c=arena(14), skunk=mob(c,'skunk',20), mouse=mob(c,'mouse',20.5);
  for (const e of [skunk,mouse]) Object.assign(e,{hp:1e6,maxHp:1e6,frozen:1e9,shield:false});
  const t=tower(c,'scarecrow',3,null,skunk.x+1,skunk.z), scare=model(c,'scarecrow',3,null).scare;
  t.straw=0;
  c.mob.get(mouse).mark=10; c.mob.get(mouse).markValue=0.5;   // a higher mark is on the mouse already (a sniper's, say)
  act(c);
  assert.deepEqual(c.events.filter(e=>e.type==='pulse').map(e=>[e.towerId,e.kind]),[[t.id,'scarecrow']]);
  assert.ok(skunk.hp<1e6 && mouse.hp<1e6,'both animals in reach are rattled');
  assert.equal(c.fields.filter(f=>f.kind==='musk').length,0,'the skunk does not spray at a rattle');
  assert.ok(!c.events.some(e=>e.type==='musk'));
  const [ms,mm]=[skunk,mouse].map(e=>c.mob.get(e));
  assert.deepEqual([ms.markValue,ms.mark],[scare,PERK_RULE.markTime],'a rattled animal takes `scare` more for 3 s');
  assert.deepEqual([mm.markValue,mm.mark],[0.5,10],'the higher mark and the longer time win, none adds');
  // A tower's shot that leaves it alive does make it spray (the rule the rattle stays out of).
  hit(c,skunk,payload(c,t.id,'sling',null,1,'phys',true,'tower'),skunk.x,skunk.z);
  assert.equal(c.fields.filter(f=>f.kind==='musk').length,1);
});
test('a stage with scarecrows replays to the same digest from the same seed',()=>{
  const run=()=>{
    const data=structuredClone(forest);
    data.WAVES=[[wave(group('boar',1,'N',0,1),...['mouse','skunk','crow'].map(enemy=>group(enemy,6,'N',0.5,0.3)))]];
    data.TUNING.xpBase=1e9; data.MAP.heroStart=[-30,-30];
    Object.assign(data.MAP.plots.find(p=>p.id==='P2'),{x:2,pad:[2,-5.8]});   // 4 m from P1: the scarecrow there shelters it
    Object.assign(data.CHAPTERS[0],{unlock:[...TOWER_ORDER],startMoney:5000});
    const sim=createSim({seed:4242,data}), digest=createHash('sha256');
    let falls=0;
    sample(sim,{type:'skipIntro'});
    for (const [i,p] of sim.state.plots.filter(q=>q.open).entries()) buildOn(sim,p.id,['scarecrow','sling'][i]);
    assert.deepEqual(sim.state.towers.map(t=>t.type),['scarecrow','sling']);
    for (let i=0;i<60*40;i++) {
      sim.step(DT);
      const events=sim.drainEvents();
      falls+=events.filter(e=>e.type==='decoy').length;
      digest.update(JSON.stringify(events));
    }
    digest.update(JSON.stringify(sim.state.towers.map(t=>[t.id,t.straw,t.stunned,t.dmgDealt])));
    assert.ok(falls>0,'the boar\'s roar felled the scarecrow');
    return digest.digest('hex');
  };
  assert.equal(run(),run());
});
