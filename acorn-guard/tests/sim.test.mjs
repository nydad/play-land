import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createSim, RULES_VERSION } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { navigator } from '../src/sim/bot-nav.js';
import { MAP } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { PERKS } from '../src/data/perks.js';
import { TUNING } from '../src/data/tuning.js';
import { ENEMIES } from '../src/data/enemies.js';
import { TOWERS, TOWER_ORDER, levelCost } from '../src/data/towers.js';
import { COIN, CRATE, DIFFICULTY, DT, ENDLESS, FEVER, FLIGHT, HERO, LUCK, PAD, PERK_RULE, STATUS, ULT, WAVE, feverKills } from '../src/data/constants.js';
import { initWorld, walkable, routes, coverage, position, random } from '../src/sim/world.js';
import { spawn, moveEnemies, abilities, reveal } from '../src/sim/enemies.js';
import { act, hit, payload, areaHit, dots, poison, startUlt, barrage, projectiles } from '../src/sim/combat.js';
import { drop, coins, deaths, leaks, clearBonus, crates } from '../src/sim/economy.js';
import { tickFever } from '../src/sim/luck.js';
import { auras, info, model, wake } from '../src/sim/towers.js';
import { todo } from '../src/sim/todo.js';
import { perkCatalog, refresh } from '../src/sim/perks.js';
import { terminalForest } from '../src/sim/_fixtures/forest.js';

const group=(enemy,count=1,path='N',delay=0,interval=1)=>({enemy,count,path,delay,interval,elite:false});
const wave=(...groups)=>({groups});
const sample=(sim,cmd)=>assert.deepEqual(sim.cmd(cmd),{ok:true},JSON.stringify(cmd));
function ticks(sim,n) { for (let i=0;i<n;i++) assert.equal(sim.step(DT),1); }
const near=(actual,wanted)=>assert.ok(Math.abs(actual-wanted)<1e-7,actual+' ≠ '+wanted);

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
function arena() {
  const c={data:{MAP,TUNING:{...TUNING,chapterHpMul:[1],bossHpMul:[1],coinMul:[1],speedMul:[1]}},foot:MAP.footprint,rng:1,nextId:1,tick:0,revision:0,seen:new Set(),
    mob:new WeakMap(),coinMem:new WeakMap(),shotMem:new WeakMap(),towerMem:new WeakMap(),
    events:[],deaths:[],killWindow:[],lastMultiKillTick:null,lamps:[],heroCooldown:0,pickT:0,streak:0,autoCarry:0,
    emit(type,fields) { this.events.push({type,...fields}); }};
  c.s={chapter:1,mode:'story',difficulty:'normal',run:{seenElite:false},money:0,wave:{latest:1,hpMul:1,running:[]},fever:{gauge:0,t:0},crates:[],
    hero:{x:0,z:12,level:1,xp:0,ult:0,casting:0,throwT:0},perks:{owned:[]},bosses:[],towers:[],projectiles:[],coins:[],enemies:[],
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

test('five pack animals leave in centred ranks of two and three and a boss leaves alone',()=>{
  const data={TUNING:{...TUNING,countMul:[1],tempo:[1],intervalMul:[1]},WAVES:[[
    wave({...group('mouse',5),pack:true},group('boar'))]]};
  const sim=createSim({data}), s=sim.state, b=MAP.burrows[0];
  sample(sim,{type:'skipIntro'}); ticks(sim,1);
  const mice=()=>s.enemies.filter(e=>e.type==='mouse');
  const offsets=list=>list.map(e=>Math.round((e.x-b.x)*100));
  assert.deepEqual(offsets(mice()),[-32,32]);
  assert.equal(s.enemies.find(e=>e.boss).x,b.x);
  ticks(sim,120);
  assert.equal(mice().length,5);
  assert.deepEqual(offsets(mice().slice(2)),[-64,0,64]);
  assert.equal(sim.drainEvents().filter(e=>e.type==='burrowCluster').length,2);
});

test('burrow dust halves splash and stops control for five metres from the active chapter entrance',()=>{
  const c=arena();
  c.paths=routes(MAP,4);
  const start=c.paths.get('N').spawnD, e=mob(c,'mouse',start+4.99), boss=mob(c,'boar',start+2);
  const control={wet:1,slow:.5,freeze:1,stun:.5,knock:2,splash:1};
  assert.ok(e.dusty && !boss.dusty);
  near(strike(c,e,10,'frost',control),5);
  near(strike(c,e,10,'phys'),10);
  assert.deepEqual([e.slow,e.frozen,e.stunned,e.d],[0,0,0,start+4.99]);
  moveEnemies(c);
  assert.equal(e.dusty,false);
  near(strike(c,e,10,'frost',control),10);
  assert.ok(e.slow && e.frozen && e.stunned && e.d>=start+5);
  strike(c,boss,10,'frost',control);
  assert.ok(boss.slow>0 && !boss.frozen);
});

test('a sling cone pierces only the nearest follower and the sniper keeps its damage type',()=>{
  for (const [level,branch] of [[1,null],[5,'A'],[5,'B']]) {
    const c=arena(), lead=mob(c,'mouse',8), behind=mob(c,'mouse',7.1), further=mob(c,'mouse',7);
    for (const e of c.s.enemies) e.hp=e.maxHp=10000;
    c.heroCooldown=99;
    const t=tower(c,'sling',level,branch,lead.x+2,lead.z);
    auras(c); act(c);
    const q=c.s.projectiles[0];
    c.s.projectiles.splice(1); q.payload.crit=false;
    assert.equal(q.targetId,lead.id);
    assert.equal(q.payload.dtype,branch==='A'?'pierce':'phys');
    for (let i=0;i<60 && c.s.projectiles.length;i++) projectiles(c);
    near(lead.maxHp-lead.hp,roundDamage(q.payload.dmg));
    near(behind.maxHp-behind.hp,roundDamage(q.payload.dmg*.5));
    near(further.hp,further.maxHp);
    near(t.dmgDealt,(lead.maxHp-lead.hp)+(behind.maxHp-behind.hp));
  }
});

test('tower shots combine local shrapnel, mark and hunt with the global cards at fire time',()=>{
  for (const [family,branch,trait] of [['cannon','A','cannonShrapnel'],['lantern','B','owlMark'],['sling','A','sniperHunt']]) {
    const c=arena(), target=mob(c,'beetle',4);
    c.special.shrapnel=c.special.mark=1; c.heroCooldown=10;
    const pair=[0,1].map(()=>tower(c,family,5,branch,target.x+4,target.z));
    pair[0].traits=[{id:trait,stacks:1}]; auras(c); act(c);
    const [local,plain]=pair.map(t=>c.s.projectiles.find(q=>q.owner===t.id).payload);
    if (family==='cannon') assert.deepEqual([local.shards,plain.shards],[PERK_RULE.shards+1,PERK_RULE.shards]);
    if (family==='lantern') assert.deepEqual([local.mark,plain.mark],[2*PERK_RULE.mark,PERK_RULE.mark]);
    if (family==='sling') {
      near(local.hunt.mul,plain.hunt.mul+0.5);
      assert.deepEqual(local.hunt.tags,plain.hunt.tags);
      near(plain.hunt.mul,TOWERS.sling.branches.A.levels[1].hunt.mul);
    }
  }
});

test('only the trained coil adds its wet-shock and hunt bonuses to wet elite damage',()=>{
  const c=arena(), target=spawn(c,'beetle','N',1,true,4);
  target.hp=target.maxHp=10000; target.wet=2;
  c.heroCooldown=10; c.special.wetShock=1;
  const pair=[0,1].map(()=>tower(c,'shroom',5,'B',target.x+2,target.z));
  pair[0].traits=[{id:'shroomWetShock',stacks:2},{id:'coilHunt',stacks:1}];
  c.rng=seedFor(next=>next()>0.6 && next()>0.6); auras(c); act(c);
  const b=TOWERS.shroom.branches.B.levels[1], wet=1+STATUS.wetShock+PERK_RULE.wetShock;
  near(pair[0].dmgDealt,roundDamage(b.dmg*(b.hunt.mul+0.5)*(wet+0.6)));
  near(pair[1].dmgDealt,roundDamage(b.dmg*b.hunt.mul*wet));
});

test('poison spreads from its last hive after sale, even if the hero lands the kill',()=>{
  for (const global of [0,1]) for (const trainedLast of [false,true]) {
    const c=arena(), victim=mob(c,'beetle',4), neighbor=mob(c,'beetle',4);
    c.heroCooldown=10; c.special.plague=global;
    const pair=[0,1].map(()=>tower(c,'hive',5,'B',victim.x+1,victim.z));
    pair[0].traits=[{id:'hivePlague',stacks:1}]; auras(c); act(c);
    const shots=pair.map(t=>c.s.projectiles.find(q=>q.owner===t.id).payload);
    c.towerById.clear(); c.s.towers.length=0;
    for (const shot of trainedLast ? shots.reverse() : shots) hit(c,victim,shot,victim.x,victim.z);
    assert.ok(victim.hp>0);
    strike(c,victim,10000,'beam'); deaths(c);
    const stacks=(global+Number(trainedLast))*PERK_RULE.plagueStacks;
    assert.equal(neighbor.poison,stacks);
    if(stacks) {
      const pool=c.mob.get(neighbor).pool;
      assert.equal(pool.owner,shots.at(-1).owner); assert.equal(pool.localPlague,trainedLast);
    }
  }
});

test('armor, per-dtype floors, rolling and wet electricity compose in contract order',()=>{
  const expected={phys:[8,0.8],frost:[8,0.8],blast:[14,4],pierce:[20,10],elec:[20,20],poison:[20,20],beam:[20,20]};
  // 20 physical × 0.2 while rolling = 4 before armor, minimum 0.8.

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
  near(strike(c,e,10,'elec'),14); near(strike(c,e,10,'beam'),10);
  near(strike(c,e,10,'elec',{wetShock:0.5}),19);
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
  near(hp-mole.hp,p.dmg*0.5); near(crow.hp,airHp);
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
test('Lv1 lantern on E2 reveals and slows a passing mole at the edge of its light',()=>{
  const c=arena(), lamp=station(c,'E2','lantern');
  const base=TOWERS.lantern.levels[0];
  const mole=spawn(c,'mole','N',1,false,edgeDistance(c,'N',lamp,base.detect,ENEMIES.mole.size));
  const d=Math.hypot(mole.x-lamp.x,mole.z-lamp.z);
  assert.ok(d>base.detect && d<base.detect+mole.size);
  moveEnemies(c); reveal(c);
  assert.ok(mole.revealed); near(mole.slow,base.fear);
  near(info(c,lamp.id).range,base.detect);
});
test('lantern utility counts only towers receiving its strongest buff within twice detect',()=>{
  const c=arena(), lamp=station(c,'N1','lantern');
  const base=TOWERS.lantern.levels[0], bell=TOWERS.lantern.branches.A.levels[0], sling=TOWERS.sling.levels[0];
  const utility=t=>info(c,t.id).utility;
  const label='숨은 적 찾기 '+Number(base.detect.toFixed(1))+'m · ';
  const rangeText=b=>'사거리 +'+Math.round(100*b.rangeBuff)+'%';
  assert.equal(utility(lamp),label+'닿는 초소 없음');
  const left=station(c,'N10','sling'), right=station(c,'N2','sling');
  assert.equal(utility(lamp),label+'곁 초소 2곳 '+rangeText(base));
  near(left.range,sling.range*(1+base.rangeBuff)); near(right.range,sling.range*(1+base.rangeBuff));

  // The second lamp reaches only the right-hand sling. At a tie the first lamp keeps it.
  const other=tower(c,'lantern',1,null,right.x+base.detect+1,right.z);
  other.plotId='other'; c.plotById.set('other',{paid:0});
  auras(c); assert.match(utility(other),/닿는 초소 없음/);
  other.level=4; other.branch='A'; auras(c);
  assert.ok(utility(lamp).includes('곁 초소 1곳 '+rangeText(base)));
  assert.ok(utility(other).includes('곁 초소 1곳 '+rangeText(bell)+' · 피해 +'+Math.round(bell.dmgBuff*100)+'%'));
  near(right.range,sling.range*(1+bell.rangeBuff)); near(info(c,right.id).dps,roundDamage(shotDps(sling)*(1+bell.dmgBuff)));
  other.stunned=4; auras(c);
  assert.match(utility(lamp),/곁 초소 2곳/); assert.match(utility(other),/닿는 초소 없음/);

  // A target on the inclusive boundary qualifies. Reveal and fear still use the smaller ring.
  left.x=lamp.x; left.z=lamp.z+2*base.detect; auras(c); assert.ok(left.buffed);
  left.z+=0.001; auras(c); assert.equal(left.buffed,false);
  const mole=mob(c,'mole',edgeDistance(c,'N',lamp,base.detect,ENEMIES.mole.size));
  moveEnemies(c); reveal(c); assert.ok(mole.revealed);
  mole.d=0; moveEnemies(c); moveEnemies(c); reveal(c); // Back at the outer burrow, beyond either lamp.
  assert.equal(mole.revealed,false); near(mole.slow,0);
});
test('lanterns count attacking owls, skip support towers, and expose their perk-adjusted radii',()=>{
  const c=arena(), lamp=station(c,'N1','lantern'), tree=station(c,'N10','tree'), nest=station(c,'N2','lantern');
  for (const t of [lamp,tree,nest]) assert.equal(t.buffed,false);
  for (const t of [lamp,nest]) assert.match(info(c,t.id).utility,/닿는 초소 없음/);
  near(lamp.buffR,2*lamp.detect);

  nest.level=4; nest.branch='B';
  c.cards=perkCatalog(PERKS);
  c.s.perks.owned=[{id:'lanternRadius',stacks:1},{id:'allRange',stacks:3}];
  refresh(c); auras(c);
  const base=TOWERS.lantern.levels[0], [owl,next]=TOWERS.lantern.branches.B.levels;
  const rangeMul=stackedMul('allRange',3), detectMul=stackedMul('lanternRadius',1)*rangeMul;
  near(lamp.detect,base.detect*detectMul); near(lamp.buffR,2*lamp.detect);
  near(nest.detect,owl.detect*detectMul); near(nest.buffR,0);
  near(nest.range,owl.range*rangeMul*(1+base.rangeBuff)); assert.equal(nest.buffed,true);
  assert.equal(tree.buffed,false); assert.equal(lamp.buffed,false);
  assert.match(info(c,lamp.id).utility,/곁 초소 1곳/);
  assert.equal(info(c,nest.id).utility,'숨은 적 찾기 '+Number((owl.detect*detectMul).toFixed(1))+'m · 부엉이 '+owl.owls.count+'마리가 공격해요');
  assert.ok(info(c,nest.id).nextPreview.desc.includes('부엉이 '+next.owls.count+'마리가 공격해요'));
  lamp.disabled=1; auras(c);
  near(lamp.buffR,0); assert.equal(nest.buffed,false); near(nest.range,owl.range*rangeMul);
});
test('Lv1 fountains on N1 and E2 pulse and wet ground bodies at the edge of the ring',()=>{
  const base=TOWERS.fountain.levels[0];
  for (const id of ['N1','E2']) {
    const path='N';
    const c=arena(), fountain=station(c,id,'fountain');
    const mole=spawn(c,'mole',path,1,false,edgeDistance(c,path,fountain,base.range,ENEMIES.mole.size));
    assert.ok(Math.hypot(mole.x-fountain.x,mole.z-fountain.z)>fountain.range);
    act(c);
    assert.ok(c.events.some(e=>e.type==='pulse' && e.towerId===fountain.id && e.r===base.range));
    near(mole.wet,base.wet); near(mole.slow,base.slow); near(fountain.dmgDealt,roundDamage(Math.max(base.dmg*0.5-ENEMIES.mole.armor,base.dmg*0.5*0.2)));
  }
});
test('Lv1 shroom on S6 hits a beetle and jumps to a second body beyond the jump radius',()=>{
  const c=arena(), shroom=station(c,'S6','shroom'), base=TOWERS.shroom.levels[0];
  const halfBody=ENEMIES.beetle.size/2;
  // Look for a pair on this lane such that the primary is in body range and only the jump can hit the second.
  const route=c.paths.get('N'), p={}, q={};
  let start;
  for (let d=0;d+base.jump+halfBody<=route.length;d+=0.05) {
    p.d=d; q.d=d+base.jump+halfBody; position(p,route,{segment:0}); position(q,route,{segment:0});
    const dist=Math.hypot(p.x-shroom.x,p.z-shroom.z), gap=Math.hypot(q.x-p.x,q.z-p.z);
    if (dist>base.range && dist<base.range+2*halfBody && gap>base.jump &&
        Math.hypot(q.x-shroom.x,q.z-shroom.z)>base.range+2*halfBody) { start=d; break; }
  }
  assert.ok(start!==undefined,'S6 needs a body-edge target and a chain-only neighbor');
  const first=mob(c,'beetle',start), second=mob(c,'beetle',start+base.jump+halfBody);
  assert.ok(Math.hypot(first.x-shroom.x,first.z-shroom.z)>shroom.range);
  act(c);
  assert.equal(shroom.targetId,first.id);
  const {dmg}=TOWERS.shroom.levels[0];
  near(first.maxHp-first.hp,roundDamage(dmg)); near(second.maxHp-second.hp,roundDamage(dmg*STATUS.chainFalloff));
});
test('body queries cross cell boundaries for hero attacks, reveal, healing, splash and barrage targeting',()=>{
  const c=arena(), boss=spawn(c,'bear','N',1,true,2), mole=mob(c,'mole',2);
  const h=c.s.hero;
  Object.assign(h,{x:mole.x+HERO.reveal+mole.size*0.75,z:mole.z});
  reveal(c); assert.ok(mole.revealed);
  Object.assign(h,{x:boss.x+HERO.range+boss.size*0.85,z:boss.z});
  act(c); assert.equal(c.s.projectiles[0].targetId,boss.id);
  h.x=boss.x+ULT.range+boss.size*0.85; h.ultReady=true;
  startUlt(c); near(c.cast.x,boss.x); near(c.cast.z,boss.z);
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

test('butterflies keep their own lateral and route spacing on the parent wave',()=>{
  const c=arena(), e=mob(c,'caterpillar',4);
  strike(c,e,Math.ceil(e.hp),'beam'); deaths(c);
  const kids=c.s.enemies.filter(k=>k.hp>0);
  assert.equal(kids.length,2);
  assert.ok(c.events.filter(ev=>ev.type==='spawn').every(ev=>!ev.bush));
  for (const k of kids) assert.deepEqual([k.type,k.wave,k.pathId,k.flying],['butterfly',1,'N',true]);
  const [first,straight]=c.paths.get('N').segments;
  near(kids[0].x,e.x-0.5*first.dz); near(kids[1].x,e.x+0.5*first.dz);
  near(kids[1].d-kids[0].d,0.6);
  const midpoint=(straight.start+straight.end)/2;
  const travelTicks=ticksFor((midpoint-kids[0].d)/ENEMIES.butterfly.speed);
  for (let i=0;i<travelTicks;i++) moveEnemies(c);
  near(kids[1].d-kids[0].d,0.6);
  near(Math.abs(kids[0].z-kids[1].z),1);
  assert.equal(c.waveById.get(1).alive,2);
});

test('snail shell breaks below half HP exactly once, removes armor and accelerates',()=>{
  const c=arena(), e=mob(c,'snail');
  e.hp=e.maxHp*ENEMIES.snail.ability.threshold;
  strike(c,e,0,'beam'); assert.equal(e.armor,ENEMIES.snail.armor);
  strike(c,e,1,'beam'); strike(c,e,1,'beam'); assert.equal(e.armor,0);
  assert.equal(c.events.filter(ev=>ev.status==='shellBreak').length,1);
  moveEnemies(c); near(e.d,ENEMIES.snail.ability.crackedSpeed*DT);
});

test('boar roar stuns towers, nearby hero wakes stun immediately and disable after continuous dwell',()=>{
  const c=arena(), boss=mob(c,'boar'), t=tower(c,'sling',1,null,boss.x+1.5,boss.z);
  for (let i=0;i<ticksFor(ENEMIES.boar.ability.interval);i++) abilities(c);
  near(t.stunned,ENEMIES.boar.ability.stun); assert.ok(c.events.some(e=>e.type==='stun' && e.towerIds.includes(t.id)));
  Object.assign(c.s.hero,{x:boss.x,z:boss.z}); t.disabled=6;
  wake(c); near(t.stunned,0); assert.ok(t.disabled>0);
  for (let i=0;i<10;i++) wake(c);
  c.s.hero.x+=8; wake(c); near(t.wakeDwell,0);
  c.s.hero.x-=8;
  for (let i=0;i<17;i++) wake(c);
  assert.ok(t.disabled>0); wake(c); near(t.disabled,0);
});
test('standing at the edge of a tower’s reach wakes both statuses',()=>{
  const sim=padGame(), s=sim.state, p=s.plots[0];
  sample(sim,{type:'build',plotId:p.id,family:'sling'});
  const t=s.towers[0];
  // v3: there are no pads. Being at the site (within PAD.reach of its centre) is what counts.
  s.hero.z=p.padZ+0.3;
  assert.ok(Math.hypot(s.hero.x-t.x,s.hero.z-t.z)<=2.6);
  t.stunned=4; t.disabled=6;
  ticks(sim,1); near(t.stunned,0); assert.ok(t.disabled>0);
  ticks(sim,16); assert.ok(t.disabled>0);
  ticks(sim,1); near(t.disabled,0);
  assert.deepEqual(sim.drainEvents().filter(e=>e.type==='wake').map(e=>[e.towerId,e.what]),
    [[t.id,'stun'],[t.id,'disable']]);
});
test('boar walking lane N stuns a tower on the real N2 plot with its nine-meter roar',()=>{
  const c=arena(), boss=mob(c,'boar',MAP.burrows[0].spawnD), sling=station(c,'N2','sling');
  const {interval,stun}=ENEMIES.boar.ability;
  for (let i=0;i<Math.ceil(interval/DT);i++) { moveEnemies(c); abilities(c); }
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
test('wave reward counts only the two strongest market bonuses',()=>{
  const c=arena();
  for (const l of [4,5,4,5]) tower(c,'tree',l,'B',0,0);
  const bonuses=c.s.towers.map(t=>TOWERS.tree.branches.B.levels[t.level-4].waveBonus).sort((a,b)=>b-a);
  const topTwo=bonuses[0]+bonuses[1];
  assert.equal(clearBonus(c,10),Math.floor((COIN.waveBase+10*COIN.waveStep)*(1+topTwo)+1e-9));
});

function quietField(money=3000) {
  const plots=Array.from({length:6},(_,i)=>({id:'P'+i,chapter:1,x:-12.5+5*i,z:-8,pad:[-12.5+5*i,-5.75]}));
  return {MAP:{...MAP,burrows:[],plots,heroStart:plots[0].pad},CHAPTERS:[{...CHAPTERS[0],unlock:[...TOWER_ORDER],startMoney:money}],
    WAVES:[[wave(group('mouse',1,'N',1000))]],TUNING:{...TUNING,countMul:Array(5).fill(1),intervalMul:Array(5).fill(1),xpBase:100000}};
}
function padGame(money) {
  const sim=createSim({data:quietField(money),seed:9});
  sample(sim,{type:'skipIntro'}); ticks(sim,ticksFor(PAD.dwell)); return sim;
}
function until(sim,condition,maxTicks=1200) {
  for (let i=0;i<maxTicks && !condition();i++) sim.step(DT);
  assert.ok(condition(),'condition missed in '+sim.state.phase+' at t='+sim.state.t);
}
test('build options report Lv1 lane coverage on W6 and ground-only cards remain buildable',()=>{
  const w6=MAP.plots.find(p=>p.id==='W6');
  const data={MAP:{...MAP,heroStart:w6.pad}};
  const sim=createSim({mode:'endless',data});
  const lanes=Array.from(routes(data.MAP,sim.state.chapter).values());
  const options=sim.buildOptions('W6');
  for (const option of options) {
    const f=TOWERS[option.family], base=f.levels[0];
    const expected=f.family==='tree' || lanes.some(lane=>
      (!lane.air || f.air || base.detect) && coverage(lane,w6.x,w6.z,(base.detect??base.range)+0.5)>=2);
    assert.equal(option.covers,expected,option.family);
  }
  sample(sim,{type:'skipIntro'}); ticks(sim,ticksFor(PAD.dwell));
  sample(sim,{type:'build',plotId:'W6',family:'cannon'});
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
  ch.unlock.push('tree');
  ch.startMoney=levelCost('tree',1)-1;
  assert.equal(createSim({data}).recommendPlotId(),null);
  ch.startMoney++;
  assert.equal(createSim({data}).recommendPlotId(),'air'); // Tree income works here.
});
test('one-road upgrades weigh shared firing stretches and the next wave matchup',()=>{
  function scores(enemy) {
    const data=quietField();
    data.MAP.paths=[{id:'N',air:false,points:[[-30,-10],[30,-10]]}];
    data.WAVES=[[wave(group('mouse',1,'N',1000)),wave(group(enemy,1,'N',1000))]];
    const sim=createSim({data,manualUpgrade:true});
    sample(sim,{type:'skipIntro'});
    for (const plotId of ['P0','P1','P5']) {
      const p=sim.state.plots.find(p=>p.id===plotId);
      Object.assign(sim.state.hero,{x:p.padX,z:p.padZ}); ticks(sim,ticksFor(PAD.dwell));
      sample(sim,{type:'build',plotId,family:'sling'});
    }
    const need=sim.towerNeeds(), [left,neighbor,alone]=sim.state.towers;
    assert.ok(need[alone.id]>need[left.id] && need[left.id]>0);
    near(need[left.id],need[neighbor.id]);
    if (enemy==='weasel') assert.equal(sim.recommendPlotId(),alone.plotId);
    return need[alone.id];
  }
  assert.ok(scores('weasel')>scores('ant'));
});
test('a detector and a distant guard on one road still need an attacker on the lit stretch',()=>{
  const data=quietField();
  data.MAP.paths=[{id:'N',air:false,points:[[-30,-10],[30,-10]]}];
  data.CHAPTERS[0].unlock=['sling','lantern'];
  data.WAVES=[[wave(group('mouse',1,'N',1000)),wave(group('mole',1,'N',1000))]];
  const sim=createSim({data,manualUpgrade:true});
  sample(sim,{type:'skipIntro'});
  function build(plotId,family) {
    const p=sim.state.plots.find(p=>p.id===plotId);
    Object.assign(sim.state.hero,{x:p.padX,z:p.padZ}); ticks(sim,ticksFor(PAD.dwell));
    sample(sim,{type:'build',plotId,family});
  }
  build('P0','sling'); build('P5','lantern');
  const hint='반딧불 등이 밝힌 길에 공격 초소를 세워요';
  assert.ok(sim.todo().includes(hint));
  const next=sim.recommendPlotId();
  assert.equal(next,'P4'); // Closest empty pad to the light.
  build(next,'sling'); ticks(sim,ticksFor(3));
  assert.ok(!sim.todo().includes(hint));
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
    const sim=createSim({seed:1}), lane=routes(MAP,1).get('N');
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
  for (const family of ['sling','cannon','fountain','hive','shroom','mirror','lantern','hero']) {
    const base=STATUS.baseCrit, extra=perkEffect('crit').add;
    for (const [stacks,expected,seed] of [[0,true,rollNear(base,false)],[0,false,rollNear(base,true)],
      [1,true,seedFor(next=>{ const r=next(); return r>=base && r<base+extra; })]]) {
      const c=arena(), target=mob(c,'beetle'), owl=family==='lantern';
      c.cards=perkCatalog(PERKS); if (stacks) c.s.perks.owned=[{id:'crit',stacks}];
      refresh(c); c.rng=seed;
      if (family==='hero') Object.assign(c.s.hero,{x:target.x,z:target.z});
      else {
        tower(c,family,owl?4:1,owl?'B':null,target.x,target.z);
        near(model(c,family,owl?4:1,owl?'B':null).crit,base+extra*stacks);
      }
      act(c);
      for (let i=0;i<60 && c.s.projectiles.length;i++) projectiles(c);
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
  near(model(c,'tree',1,null).crit,0); near(model(c,'lantern',4,'A').crit,0);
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
  const [first,second,third]=c.paths.get('N').segments;
  assert.deepEqual(burst(10,[first.end,first.end+1]),[]);
  assert.deepEqual(burst(22,[second.end]),[]); // Tick 0 has expired.
  const [event]=burst(31,[second.end+1,second.end+2,second.end+3]); // Tick 10 is exactly 0.35 s old.
  assert.equal(event.count,6);
  near(event.x,(2*second.x+second.dx+4*third.x+6*third.dx)/6);
  near(event.z,(2*second.z+second.dz+4*third.z+6*third.dz)/6);
  assert.deepEqual(burst(32,[0,0,0,0]),[]);
  assert.deepEqual(burst(52,[0]),[{type:'multiKill',count:5,x:first.x,z:first.z}]);
  assert.deepEqual(burst(74,[0]),[]); // Previously reported kills cannot be reused.
});

test('ult cones scale boss damage and charge uses the chapter cost',()=>{
  const c=arena(), boss=mob(c,'boar',10), escort=mob(c,'beetle',10);
  Object.assign(c.s.hero,{x:boss.x,z:boss.z,ult:1,ultReady:true});
  startUlt(c); barrage(c);
  while (c.s.projectiles.length) projectiles(c);
  const raw=(ULT.dmg+ULT.waveDmg*c.s.wave.latest)*c.s.wave.hpMul;
  near(boss.maxHp-boss.hp,blastDamage(raw*0.35,boss));
  near(escort.maxHp-escort.hp,blastDamage(raw,escort)); near(c.s.hero.ult,0);
  c.s.hero.casting=0;
  const costs=[100,200,300,400,500];
  for (const cost of [200,costs]) {
    c.data.TUNING.ultCost=cost;
    for (let ch=1;ch<=5;ch++) {
      c.s.chapter=ch; c.s.wave.hpMul=2; c.s.hero.ult=0;
      strike(c,boss,10,'elec'); // beam and pierce carry the v2 tank bonus
      near(c.s.hero.ult,ch<3 ? 0 : 10/(2*(Array.isArray(cost)?cost[ch-1]:cost)));
    }
  }
});
test('standing arms at the configured delay, first payment waits two seconds, and branch levels are paid on the pad',()=>{
  const sim=padGame(3000), s=sim.state;
  function grow(level) {
    until(sim,()=>{
      const t=s.towers[0];
      if(t.traitOffer) sample(sim,{type:'pickTrait',offerId:t.traitOffer.offerId,traitId:t.traitOffer.options[0]});
      return t.level===level;
    });
  }
  sample(sim,{type:'build',plotId:'P0',family:'sling'});
  assert.equal(s.money,3000-levelCost('sling',1));
  const armTicks=ticksFor(PAD.arm);
  ticks(sim,armTicks-1); assert.ok(s.hero.armT<PAD.arm);
  ticks(sim,1); near(s.hero.armT,PAD.arm); assert.equal(s.plots[0].paid,0);
  ticks(sim,Math.ceil(2/DT)-armTicks-1); assert.equal(s.plots[0].paid,0);
  ticks(sim,1); assert.ok(s.plots[0].paid>0);
  grow(3);
  const wallet=s.money; ticks(sim,150);
  assert.equal(s.money,wallet); assert.equal(s.plots[0].paid,0);
  sample(sim,{type:'branch',plotId:'P0',branch:'A'});
  assert.equal(s.towers[0].level,3); assert.equal(s.money,wallet);
  grow(4); assert.equal(s.towers[0].branchId,'sniper');
  assert.equal(wallet-s.money,levelCost('sling',4));
  grow(5);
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
test('armored todo names only counter families unlocked in this chapter',()=>{
  for (const ch of [2,3,4,5]) {
    const sim=chapterPreview(ch,[group('snail')]);
    const hint=sim.todo().join(' ');
    const counters=[['cannon','대포'],['hive','벌집'],['shroom','번개'],['mirror','햇살']];
    assert.ok(counters.some(([family,name])=>sim.state.unlocked.includes(family) && hint.includes(name)),hint);
    for (const [family,name] of counters) if (!sim.state.unlocked.includes(family)) assert.ok(!hint.includes(name),hint);
  }
});
test('one road previews both the caterpillar flyers and the armored escort',()=>{
  const sim=chapterPreview(3,[group('caterpillar'),group('caterpillar'),group('snail')]);
  assert.deepEqual(sim.state.wave.preview,[{pathId:'N',air:false,enemies:['caterpillar','snail'],
    traits:['transform','flying','armored'],threats:['flying','armored'],champions:0,mod:null,surge:false}]);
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
test('crate charge collected during barrage is applied when casting ends',()=>{
  const data=quietField(), [x,z]=data.MAP.heroStart;
  data.CHAPTERS[0].skills=CHAPTERS[2].skills;
  data.MAP.crateSpots=[{chapter:1,x,z}];
  const save=createSim({data}).save(),cp=save.checkpoints.wave;
  cp.crateT=DT; cp.hero.ult=1;
  const eligible=CRATE.reel.filter(kind=>kind!=='star');
  cp.rng=seedFor(next=>{
    for (let i=0;i<4;i++) next(); // Interval, spot and two cone offsets precede roulette.
    return eligible[Math.floor(next()*eligible.length)]==='ult';
  });
  const sim=createSim({data,save}), h=sim.state.hero;
  sample(sim,{type:'skipIntro'}); ticks(sim,ticksFor(CRATE.fall)-1);
  assert.equal(sim.state.crates.length,1);
  sample(sim,{type:'ult'}); ticks(sim,1);
  assert.ok(sim.drainEvents().some(e=>e.type==='crateOpen' && e.reward==='ult' && e.amount===1));
  near(h.ult,0); ticks(sim,ticksFor(ULT.duration)-2); assert.ok(h.casting>0); near(h.ult,0);
  ticks(sim,1); near(h.casting,0); near(h.ult,1);
  ticks(sim,60); near(h.ult,1);
});
test('early crates have no barrage slot and cannot charge the gauge',()=>{
  for (const chapter of [1,2]) {
    const c=arena(),h=c.s.hero;
    c.s.chapter=chapter; h.xpNext=200;
    tower(c,'sling',1,null,h.x+2,h.z);
    c.s.crates.push({id:99,x:h.x,z:h.z,y:0,landed:true,ttl:10});
    crates(c);
    const roll=c.events.find(e=>e.type==='crateRoll');
    assert.deepEqual(roll.reel,CRATE.reel.filter(id=>id!=='ult'));
    assert.ok(roll.reel.includes(roll.result));
    near(h.ult,0);
  }
});
test('skill perks on draws, rerolls and restored offers follow the chapter locks',()=>{
  for (let chapter=1;chapter<=3;chapter++) {
    const data=quietField();
    const gated=['honeyQuick','rallyLong','ultCharge'];
    data.PERKS=PERKS.filter(card=>gated.includes(card.id));
    data.CHAPTERS[0].skills=CHAPTERS[chapter-1].skills;
    const save=createSim({data}).save(), cp=save.checkpoints.wave;
    cp.perks.pending=1;
    cp.perks.offer={id:cp.nextId++,cards:gated}; // A rules-12 offer made before chapter locks.
    const sim=createSim({data,save}); sample(sim,{type:'skipIntro'});
    const offered=()=>sim.state.perks.offer.cards.map(card=>card.id).sort();
    assert.deepEqual(offered(),gated.slice(0,chapter).sort());
    sample(sim,{type:'reroll',offerId:sim.state.perks.offer.id});
    assert.deepEqual(offered(),gated.slice(0,chapter).sort());
  }
});
test('sixth tree is rejected without charging its construction price',()=>{
  const sim=padGame(5000),s=sim.state;
  for (let i=0;i<6;i++) {
    const p=s.plots[i];
    Object.assign(s.hero,{x:p.padX,z:p.padZ}); ticks(sim,ticksFor(PAD.dwell));
    assert.equal(s.hero.padPlotId,p.id);
    const cmd={type:'build',plotId:p.id,family:'tree'};
    if (i<5) sample(sim,cmd);
    else {
      assert.ok(sim.buildOptions(p.id).find(o=>o.family==='tree').limitReached);
      const wallet=s.money; assert.deepEqual(sim.cmd(cmd),{ok:false,reason:'limit'}); assert.equal(s.money,wallet);
    }
  }
  assert.equal(s.towers.length,5);
});
test('owned perk effects alter actual stats, prices and branch damage',()=>{
  const data=quietField(), save=createSim({data}).save(), cp=save.checkpoints.wave;
  cp.rng=normalUpgradeSeed(3);
  cp.perks.owned=[{id:'magnet',stacks:2},{id:'discount',stacks:2},{id:'allDmg',stacks:2}];
  const sim=createSim({data,save}),s=sim.state;
  sample(sim,{type:'skipIntro'});
  near(s.hero.magnetR,HERO.magnet*stackedMul('magnet',2)); ticks(sim,ticksFor(PAD.dwell));
  sample(sim,{type:'build',plotId:'P0',family:'sling'});
  const t=s.towers[0], base=sim.towerInfo(t.id);
  assert.equal(base.nextCost,Math.round(levelCost('sling',2)*Math.max(PERK_RULE.minPrice,stackedMul('discount',2))));
  near(base.dps,roundDamage(shotDps(TOWERS.sling.levels[0])*stackedMul('allDmg',2)));
  until(sim,()=>t.level===3); sample(sim,{type:'branch',plotId:'P0',branch:'B'}); until(sim,()=>t.level===4);
  t.traits=[]; // Lv3 is a roulette point and gave a trait; this test is about the cards.
  near(sim.towerInfo(t.id).dps,roundDamage(shotDps(TOWERS.sling.branches.B.levels[0],t.stars)*stackedMul('allDmg',2)));
});

test('bot routes reach opened pads across the river with all 29 towers built',()=>{
  const s={chapter:5,gen:0,towers:MAP.plots.map(p=>({...p,plotId:p.id}))};
  const nav=navigator(s), world={data:{MAP},s,foot:MAP.footprint};
  for (const p of MAP.plots) {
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

test('identical bot inputs, simulation seeds and commands replay identical state and events',()=>{
  function trace() {
    const sim=createSim({seed:123}), bot=createBot(sim,{skill:'normal',seed:45}), events=[];
    for (let n=0;n<1500;n++) {
      bot.tick(0.1); sim.step(0.1); events.push(...sim.drainEvents());
    }
    assert.ok(sim.state.towers.length>0 && sim.state.stats.kills>0);
    return [sim.state,events];
  }
  assert.deepEqual(trace(),trace());
});
test('the bot picks the role-matching trait on its pad and skips locked skills in a crowd',()=>{
  const sim=createSim({seed:4,manualUpgrade:true}), s=sim.state;
  sample(sim,{type:'skipIntro'});
  const p=s.plots.find(p=>p.id==='N3');
  Object.assign(s.hero,{x:p.padX,z:p.padZ}); sim.step(.2);
  sample(sim,{type:'build',plotId:p.id,family:'sling'});
  const tower=s.towers[0]; tower.rollPity=4;
  sample(sim,{type:'upgrade',plotId:p.id});
  assert.deepEqual(tower.traitOffer.options,['slingCrit','slingRate']);
  const bot=createBot(sim,{skill:'good'}); sim.drainEvents();
  bot.tick(DT);
  assert.equal(tower.traitOffer,null);
  assert.ok(sim.drainEvents().some(e=>e.type==='traitChosen' && e.traitId==='slingRate'));
  // Keep the hero on the pad while the opening wave reaches the bot's log and horn thresholds.
  until(sim,()=>s.enemies.length>=24);
  bot.tick(.25);
  assert.ok(!sim.drainEvents().some(e=>e.type==='reject' && e.reason==='locked'));
});
test('bot early calls depend on skill, observed DPS, barn distance and boss presence',()=>{
  const runner={id:1,type:'mouse',pathId:'N',d:1,x:-10,z:-43,hp:20,size:ENEMIES.mouse.size};
  function calls(skill,enemies,preview=[]) {
    const s={gen:0,t:0,chapter:1,skills:CHAPTERS[0].skills,phase:'wave',mode:'story',run:{seed:1,retries:0},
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
  sample(sim,{type:'skipIntro'}); ticks(sim,ticksFor(PAD.dwell)); sample(sim,{type:'build',plotId:p.id,family:'tree'});
  until(sim,()=>s.wave.canCall);
  assert.equal(s.wave.running[0].alive,2);
  const cash=s.money, bonus=s.wave.callBonus;
  sample(sim,{type:'callWave'}); assert.equal(s.wave.running.length,2); assert.equal(s.money,cash+bonus);
  const save=JSON.parse(JSON.stringify(sim.save()));
  assert.equal(save.checkpoints.wave.money,cash); assert.equal(save.checkpoints.wave.wave.next,2); assert.equal(save.checkpoints.chapter.wave.next,1);
  until(sim,()=>s.phase==='lost');
  assert.equal(sim.drainEvents().filter(e=>e.type==='coinSpawn').length,1);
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
    assert.equal(list.filter(e=>e.type==='coinSpawn').length,1);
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

test('all five chapters transition through their public phases and preserve towers and wallet plus gift',()=>{
  const data=quietField(400);
  data.CHAPTERS=CHAPTERS;
  data.WAVES=CHAPTERS.map(ch=>[wave(group(ch.boss,1,'N',2))]);
  data.MAP.paths=MAP.paths.map(p=>({...p,points:[[-12.5,-8],[-12.5,-25],[0,-3.6]]}));
  data.TUNING={...TUNING,bossHpMul:CHAPTERS.map(ch=>1/ENEMIES[ch.boss].hp),xpBase:1e6};
  const sim=createSim({data,seed:1}),s=sim.state;
  sample(sim,{type:'skipIntro'}); ticks(sim,ticksFor(PAD.dwell));
  sample(sim,{type:'build',plotId:'P0',family:'sling'});
  for (let ch=1;ch<=5;ch++) {
    assert.equal(s.chapter,ch);
    assert.deepEqual(s.skills,['honey','rally','ult','logRoll'].slice(0,ch));
    until(sim,()=>s.phase===(ch===5?'victory':'chapterClear'),4000);
    if (ch===5) {
      assert.equal(sim.checkpoints.wave.cleared,undefined);
      break;
    }
    assert.equal(sim.checkpoints.wave.cleared,ch); assert.equal(sim.checkpoints.chapter.cleared,ch);
    const wallet=s.money, towers=s.towers.map(t=>[t.id,t.level,t.invested]);
    const resumed=createSim({data,save:sim.save()}).state;
    assert.equal(resumed.chapter,ch+1); assert.equal(resumed.phase,'chapterIntro');
    assert.deepEqual(resumed.skills,['honey','rally','ult','logRoll'].slice(0,ch+1));
    assert.equal(resumed.money,wallet+CHAPTERS[ch].gift);
    sample(sim,{type:'nextChapter'});
    assert.equal(s.money,wallet+CHAPTERS[ch].gift); assert.equal(s.barn.hp,s.barn.maxHp);
    assert.deepEqual(s.towers.map(t=>[t.id,t.level,t.invested]),towers);
    assert.equal(s.phase,'chapterIntro'); sample(sim,{type:'skipIntro'}); assert.equal(s.phase,'build');
    sample(sim,{type:'ready'});
  }
  assert.equal(s.stats.chapterTimes.length,5);
});

test('chapter checkpoints preserve the gift during build and replay the chapter-one opening',()=>{
  const data=quietField();
  data.CHAPTERS=CHAPTERS.slice(0,2);
  data.WAVES=[[wave(group('boar'))],[wave(group('snail')),wave(group('snail'))]];
  data.MAP.paths=MAP.paths.map(p=>({...p,points:[[-12.5,-8],[-12.5,-25],[0,-3.6]]}));
  data.TUNING.bossHpMul=[1/ENEMIES.boar.hp,1];
  const opening=createSim({data,seed:24});
  const sim=createSim({data,save:JSON.parse(JSON.stringify(opening.save()))}),s=sim.state;
  assert.equal(s.phase,'chapterIntro'); near(s.phaseT,WAVE.intro);
  assert.equal(s.wave.latest,1); assert.equal(s.wave.running.length,1);
  sample(sim,{type:'skipIntro'});
  until(sim,()=>s.phase==='chapterClear');
  const money=s.money+CHAPTERS[1].gift;
  sim.drainEvents(); sample(sim,{type:'nextChapter'});
  assert.deepEqual(sim.drainEvents().filter(e=>e.type==='checkpoint').map(e=>e.kind),['wave','chapter']);
  sample(sim,{type:'skipIntro'}); ticks(sim,60);
  const save=JSON.parse(JSON.stringify(sim.save()));
  for (const cp of Object.values(save.checkpoints)) {
    assert.equal(cp.chapter,2); assert.equal(cp.wave.next,2); assert.equal(cp.money,money);
  }
  const loaded=createSim({data,save}), live=loaded.state;
  assert.equal(live.phase,'build'); near(live.phaseT,CHAPTERS[1].buildTime);
  assert.equal(live.money,money); assert.equal(live.wave.running.length,0);
  sample(loaded,{type:'ready'}); until(loaded,()=>live.wave.canCall); sample(loaded,{type:'callWave'});
  const replay=createSim({data,save:loaded.save()});
  assert.equal(replay.state.phase,'countdown'); near(replay.state.wave.nextIn,3);
  assert.equal(replay.state.wave.next,3); assert.equal(replay.checkpoints.chapter.money,money);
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
  for (const {boss:type} of CHAPTERS.slice(0,-1)) {
    const data=clearCardField();
    data.MAP.paths[0]={...data.MAP.paths[0],points:[[30,40],[34,40]]};
    data.MAP.paths.push({...data.MAP.paths[1],id:'A1',air:true});
    data.CHAPTERS[0].newPaths.push('A1');
    data.WAVES[0]=[wave(group(type,1,type==='crowking'?'A1':'L'),group('mouse'))];
    const sim=createSim({data}), s=sim.state;
    const bite=ENEMIES[type].bite, hp=s.barn.hp-bite;
    assert.ok(bite>0 && hp>0);
    sample(sim,{type:'skipIntro'}); ticks(sim,1);
    const events=sim.drainEvents(), id=events.find(e=>e.type==='spawn' && e.boss).id;
    assert.deepEqual(events.find(e=>e.type==='leak'),{type:'leak',id,enemy:type,bite,hp});
    assert.deepEqual(events.find(e=>e.type==='bossLeak'),{type:'bossLeak',id,enemy:type,lost:false});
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

test('new runs force normal and the internal difficulty command still works',()=>{
  for (const mode of ['story','endless']) for (const difficulty of [undefined,'easy','hard']) {
    const sim=createSim({mode,difficulty}), s=sim.state;
    assert.deepEqual([s.difficulty,s.run.startDifficulty,s.run.difficulty],['normal','normal','normal']);
    assert.equal(s.barn.maxHp,mode==='story'?DIFFICULTY.normal.barn:ENDLESS.barn); assert.equal(sim.checkpoints.wave.difficulty,'normal');
    sample(sim,{type:'difficulty',value:'easy'});
    assert.equal(s.run.startDifficulty,'normal'); assert.equal(s.difficulty,'easy'); assert.equal(s.run.assisted,true);
    assert.equal(createSim({save:sim.save()}).state.difficulty,'easy');
  }
});

test('density rules reject version 4 saves',()=>{
  const saved=createSim().save();
  assert.ok(RULES_VERSION>4); assert.equal(saved.rules,RULES_VERSION);
  assert.throws(()=>createSim({save:{...saved,rules:4}}),{message:'badSave'});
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

test('pads open after dwell and pay the configured rate after arming',()=>{
  const sim=createSim({data:quietField()}); sample(sim,{type:'skipIntro'});
  const p=sim.state.plots[0]; ticks(sim,ticksFor(PAD.dwell)-1); assert.equal(sim.state.hero.padPlotId,null);
  ticks(sim,1); sample(sim,{type:'build',plotId:p.id,family:'sling'});
  ticks(sim,Math.ceil(PAD.buildGrace/DT)-1); assert.equal(p.paid,0); near(sim.state.hero.armT,PAD.arm);
  const rate=Math.max(PAD.rate*levelCost('sling',2),PAD.minRate);
  ticks(sim,10); assert.equal(p.paid,Math.floor(10*DT*rate));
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
  const kinds=['pinecone','rapid','sniper','chestnut','mortar','spike','jet','bee','hornet','owl','ultCone'];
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
// Isolate global cards and lucky stars from local traits. Each normal grade is followed by its star draw.
function normalUpgradeSeed(count,firstStar=()=>true) {
  return seedFor(next=>{
    for (let i=0;i<count;i++) {
      if (next()>=0.70) return false;
      const star=next();
      if (i===0 && !firstStar(star)) return false;
    }
    return true;
  });
}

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

test('crate roulette applies each reward immediately and rain follows the hero for its configured duration',()=>{
  const order=['shower','ult','fever','star','xp','rain'];
  for (const [i,result] of order.entries()) {
    const c=arena(), h=c.s.hero;
    c.s.chapter=3;
    h.xpNext=120;
    const far=tower(c,'cannon',1,null,h.x-3,h.z), nearTower=tower(c,'sling',1,null,h.x+2,h.z);
    c.rng=seedFor(next=>Math.floor(next()*order.length)===i);
    c.s.crates.push({id:99,x:h.x,z:h.z,y:0,landed:true,ttl:10}); crates(c);
    assert.deepEqual(c.events.find(e=>e.type==='crateRoll'),{type:'crateRoll',result,reel:order});
    assert.equal(c.s.crates.length,0);
    if (result==='ult') { near(h.ult,1); assert.equal(h.ultReady,true); }
    if (result==='fever') near(c.s.fever.t,FEVER.duration);
    if (result==='xp') near(h.xp,h.xpNext*CRATE.xp);
    if (result==='star') {
      assert.equal(nearTower.stars,1); assert.equal(far.stars,0);
      assert.deepEqual(c.events.find(e=>e.type==='luckyUpgrade'),{type:'luckyUpgrade',towerId:nearTower.id,stars:1});
    }
    if (result==='rain') {
      assert.ok(c.s.coins.length && c.s.coins.every(q=>q.y>=5));
      h.x+=10;
      for (let tick=1;tick<Math.round(CRATE.rainTime/DT);tick++) crates(c);
      assert.equal(c.rain,null);
      const drops=c.events.filter(e=>e.type==='coinSpawn');
      assert.equal(drops.length,Math.floor(Math.round(CRATE.rainTime/DT)/Math.round(CRATE.rainInterval/DT))); assert.ok(drops.slice(1).every(e=>Math.hypot(e.x-h.x,e.z-h.z)<=3.5));
    }
    if (result==='rain' || result==='shower') assert.equal(c.s.coins.reduce((n,q)=>n+q.value,0),
      Math.round((CRATE.money+CRATE.waveMoney*c.s.wave.latest)*CRATE.scale));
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
  // v1.2: fever no longer multiplies coins and the gauge cannot refill while it runs.
  assert.equal(FEVER.coins,1);
  assert.equal(kill(),ENEMIES.mouse.coin*FEVER.coins); near(c.s.fever.gauge,0);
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
  const data=quietField();
  data.CHAPTERS[0].skills=CHAPTERS[2].skills;
  data.MAP.paths=[{...MAP.paths[0],points:[[-12.5,-8],[-12.5,-40]]}];
  data.WAVES=[[wave(group('ant',feverKills(1),'N',0,0)),wave(group('bear',1,'N',100))]];
  const sim=createSim({data}); sample(sim,{type:'skipIntro'}); ticks(sim,1);
  sim.state.hero.ult=1; sim.state.hero.ultReady=true; sample(sim,{type:'ult'});
  until(sim,()=>sim.state.fever.t>0);
  assert.equal(sim.state.stats.kills,feverKills(1));
  sim.setMove(1,0); ticks(sim,1); near(sim.state.hero.speed,HERO.speed*FEVER.speed);
  sample(sim,{type:'callWave'});
  const save=JSON.parse(JSON.stringify(sim.save())), cp=save.checkpoints.wave;
  assert.deepEqual(cp.fever,sim.state.fever); near(cp.feverGrace,Math.max(0,FEVER.grace-DT));
  const replay=createSim({data,save}); ticks(replay,179);
  assert.deepEqual(replay.state.fever,cp.fever);
  ticks(replay,1); assert.equal(replay.state.wave.latest,2);
  assert.deepEqual(replay.checkpoints.wave.fever,cp.fever);
});

test('paid upgrades roll stars at the configured chance, retain them across branch and reload, and enforce the cap',()=>{
  const data=quietField();
  data.WAVES=[[wave(group('snail')),wave(group('bear',1,'N',100))]];
  for (const [above,expected] of [[false,1],[true,0]]) {
    const save=createSim({data}).save();
    save.checkpoints.wave.rng=normalUpgradeSeed(3,r=>above ? r>=LUCK.starChance && r<LUCK.starChance+0.001 :
      r<LUCK.starChance && r>=LUCK.starChance-0.001);
    const sim=createSim({data,save}); sample(sim,{type:'skipIntro'}); ticks(sim,ticksFor(PAD.dwell));
    sample(sim,{type:'build',plotId:'P0',family:'sling'});
    const t=sim.state.towers[0]; assert.equal(t.stars,0);
    until(sim,()=>t.level===2); assert.equal(t.stars,expected);
    near(sim.towerInfo(t.id).dps,roundDamage(shotDps(TOWERS.sling.levels[1],expected)));
    assert.equal(sim.drainEvents().filter(e=>e.type==='luckyUpgrade').length,expected);
    until(sim,()=>t.level===3); const stars=t.stars;
    sample(sim,{type:'branch',plotId:'P0',branch:'A'}); assert.equal(t.stars,stars);
    until(sim,()=>t.level===4); assert.ok(t.stars>=stars); assert.equal(t.branchId,'sniper');
    sample(sim,{type:'callWave'});
    const replay=createSim({data,save:JSON.parse(JSON.stringify(sim.save()))});
    assert.equal(replay.state.towers[0].stars,t.stars); assert.equal(replay.towerInfo(t.id).dps,sim.towerInfo(t.id).dps);
    const capped=sim.save();
    capped.checkpoints.wave.rng=normalUpgradeSeed(1,r=>r<LUCK.starChance); capped.checkpoints.wave.towers[0].stars=LUCK.maxStars;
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
      const snails=game.state.enemies.filter(e=>e.type==='snail');
      assert.equal(snails.length,kind==='swarm'?6:4);
      near(snails[0].maxHp,ENEMIES.snail.hp*WAVE.growth*(kind==='swarm'?0.6:1));
      near(snails[0].d,ENEMIES.snail.speed*DT*(kind==='rush'?1.3:1));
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
  const original=s.perks.offer; sim.drainEvents();
  sample(sim,{type:'reroll',offerId:original.id});
  assert.equal(s.perks.rerolls,0); assert.equal(s.perks.pending,1); assert.equal(s.phase,'perk');
  const fresh=s.perks.offer;
  assert.notEqual(fresh.id,original.id); assert.equal(new Set(fresh.cards.map(c=>c.id)).size,3);
  assert.deepEqual(sim.drainEvents(),[{type:'perkOffer',offerId:fresh.id,cards:fresh.cards}]);
  assert.equal(sim.cmd({type:'pickPerk',offerId:original.id,index:0}).reason,'staleOffer');
  assert.equal(sim.cmd({type:'reroll',offerId:fresh.id}).reason,'noReroll');
  sample(sim,{type:'pickPerk',offerId:fresh.id,index:0}); until(sim,()=>s.phase==='chapterClear');
  sample(sim,{type:'nextChapter'}); assert.equal(s.perks.rerolls,1); assert.equal(sim.checkpoints.chapter.perks.rerolls,1);
});

test('bot rerolls follow planned families, all-common offers and lazy play',()=>{
  const weak=['magnet','speed','auraRange'], planned=['slingRate','speed','auraRange'], rare=['cheer','speed','magnet'];
  for (const [skill,ids,rerolls] of [['good',weak,0],['good',planned,1],['normal',planned,0],['normal',rare,1],['lazy',weak,1]]) {
    const sim=padGame(); sim.state.hero.xp=sim.state.hero.xpNext; ticks(sim,1);
    sim.state.perks.offer.cards=ids.map(id=>PERKS.find(card=>card.id===id));
    createBot(sim,{skill}).tick(DT);
    assert.equal(sim.state.perks.rerolls,rerolls); assert.equal(sim.state.phase==='perk',rerolls===0);
  }
});

test('current saves round-trip luck state and reject old rules or invalid saved luck',()=>{
  const save=createSim().save(); assert.equal(save.rules,RULES_VERSION);
  for (const rules of [5,6,7,8,RULES_VERSION-1]) assert.throws(()=>createSim({save:{...save,rules}}),/badSave/);
  for (const change of [cp=>cp.fever.gauge=1.01,cp=>cp.fever.t=FEVER.duration+DT,cp=>cp.feverGrace=-1,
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
  ticks(game,1);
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
  const started=sim.drainEvents().filter(e=>e.type==='chapterStart');
  assert.deepEqual(started,[{type:'chapterStart',chapter:2,road:sim.state.road,previousSpawnD:0,newPaths:ch.newPaths,unlocked:ch.unlock,gift:ch.gift}]);
  assert.deepEqual(opening.filter(e=>e.type==='chapterStart'),started);
  ticks(resumed,ticksFor(WAVE.intro)-1); assert.equal(resumed.state.phase,'chapterIntro'); ticks(resumed,1);
  const normal=createSim({data,save:sim.save()});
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
  for (let i=0;i<2000 && s.phase!=='lost';i++) {
    if (s.wave.canCall && !s.wave.running.length) sample(sim,{type:'callWave'});
    sim.step(0.25);
  }
  assert.equal(s.phase,'lost');
  const best=s.endless.wave;
  assert.ok(best>1); assert.equal(s.endless.current,best);
  sample(sim,{type:'retry',from:'wave'});
  near(s.wave.nextIn,3); assert.equal(s.endless.current,best-1);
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
    assert.equal(s.wave.callBonus,0); assert.equal(s.money,4000);
    ticks(game,Math.round(WAVE.intro/DT)); assert.equal(s.phase,'build'); near(s.phaseT,25);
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
  data.TUNING={...TUNING,chapterHpMul:Array(5).fill(0.0001),xpBase:1};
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

test('maximum-load tick measurement with 300 active enemies and every plot armed',t=>{
  const data={TUNING:{...TUNING,countMul:Array(5).fill(1),chapterHpMul:Array(5).fill(1000),xpBase:1e9},
    WAVES:CHAPTERS.map(()=>[wave(group('beetle',200,'N',0,0),group('crow',100,'N',0,0))])};
  const save=createSim({data}).save(),cp=save.checkpoints.wave;
  cp.chapter=5; Object.assign(cp.wave,{latest:4,latestIndex:-1,next:5,hpMul:1});
  cp.road.spawnD=MAP.burrows[4].spawnD;
  cp.unlocked=[...TOWER_ORDER]; cp.openPaths=MAP.paths.map(p=>p.id);
  cp.towers=cp.plots.map((p,i)=>{
    p.towerId=++cp.nextId;
    return {id:p.towerId,plotId:p.id,type:['sling','cannon','hive','shroom','mirror'][i%5],
      level:3,branch:null,branchId:null,invested:400,dmgDealt:0,kills:0,targetMode:'first',cooldown:0,pulses:0,chapterDamage:0};
  });
  cp.nextId++; save.checkpoints.chapter=null;
  const sim=createSim({data,save}); sample(sim,{type:'callWave'}); ticks(sim,1);
  assert.equal(sim.state.towers.length,MAP.plots.length); assert.ok(sim.state.enemies.length>=300);
  const ms=[];
  for (let i=0;i<120;i++) {
    const begin=performance.now(); sim.step(DT); ms.push(performance.now()-begin); sim.drainEvents();
  }
  ms.sort((a,b)=>a-b);
  t.diagnostic('120 fixed ticks, 300 enemies / '+MAP.plots.length+' towers: mean '+(ms.reduce((a,b)=>a+b)/ms.length).toFixed(3)+
    ' ms, p95 '+ms[113].toFixed(3)+' ms, max '+ms.at(-1).toFixed(3)+' ms');
});

test('endless wave index saturates and replays a loadable final wave', () => {
  const ceiling = 2 ** 40;
  const save = createSim({ mode: 'endless' }).save();
  const cp = save.checkpoints.wave;
  for (const repeated of [false, true]) {
    const latest = repeated ? ceiling : ceiling - 1;
    Object.assign(cp.wave, { latest, latestIndex: latest - 51, next: ceiling });
    cp.endless = { wave: ceiling, current: latest - 50 };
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

test('combat saturates kill, leak and level counters before emitting events', () => {
  const data = lethalLeakField(2), ceiling = 2 ** 40;
  const save = createSim({ data }).save();
  const cp = save.checkpoints.wave;
  for (const row of [cp.stats, cp.stats.chapterStats]) row.kills = row.leaks = ceiling;
  cp.hero.level = ceiling;
  cp.hero.xp = 1e15 - 1;
  const sim = createSim({ data, save });
  until(sim, () => sim.state.phase === 'perk');
  const events = sim.drainEvents();
  assert.ok(events.some(e => e.type === 'kill'));
  assert.equal(events.find(e => e.type === 'levelUp').level, ceiling);
  sample(sim, { type: 'pickPerk', offerId: sim.state.perks.offer.id, index: 0 });
  until(sim, () => sim.state.phase === 'lost');
  assert.ok(sim.drainEvents().some(e => e.type === 'leak'));
  for (const row of [sim.state.stats, sim.state.stats.chapterStats]) {
    assert.equal(row.kills, ceiling);
    assert.equal(row.leaks, ceiling);
  }
});
