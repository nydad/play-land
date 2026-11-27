import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { navigator } from '../src/sim/bot-nav.js';
import { MAP } from '../src/data/map.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { TOWER_ORDER, levelCost } from '../src/data/towers.js';
import { DT } from '../src/data/constants.js';
import { initWorld, walkable } from '../src/sim/world.js';
import { spawn, moveEnemies, abilities } from '../src/sim/enemies.js';
import { act, hit, payload, areaHit, dots, poison } from '../src/sim/combat.js';
import { drop, coins, deaths, clearBonus } from '../src/sim/economy.js';
import { wake } from '../src/sim/towers.js';
import { refresh } from '../src/sim/perks.js';
import { terminalForest } from '../src/sim/_fixtures/forest.js';

const group=(enemy,count=1,path='N',delay=0,interval=1)=>({enemy,count,path,delay,interval,elite:false});
const wave=(...groups)=>({groups});
const sample=(sim,cmd)=>assert.deepEqual(sim.cmd(cmd),{ok:true},JSON.stringify(cmd));
function ticks(sim,n) { for (let i=0;i<n;i++) assert.equal(sim.step(DT),1); }
const near=(actual,wanted)=>assert.ok(Math.abs(actual-wanted)<1e-7,actual+' ≠ '+wanted);

// Small combat arena using real spatial grids, status clocks, RNG, and projectile
// payloads. Test hits can be delivered on an exact tick without a second damage model.
function arena() {
  // Unit hit amounts below use the catalog's base HP, independent of balance passes.
  const c={data:{MAP,TUNING:{...TUNING,chapterHpMul:[1],bossHpMul:[1],coinMul:[1]}},foot:MAP.footprint,rng:1,nextId:1,tick:0,revision:0,seen:new Set(),
    mob:new WeakMap(),coinMem:new WeakMap(),shotMem:new WeakMap(),towerMem:new WeakMap(),
    events:[],deaths:[],lamps:[],heroCooldown:0,pickT:0,streak:0,autoCarry:0,
    emit(type,fields) { this.events.push({type,...fields}); }};
  c.s={chapter:1,mode:'story',difficulty:'normal',money:0,wave:{latest:1,hpMul:1},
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
  const t={id:c.nextId++,plotId:'unit',type,level,branch,x,z,range:12,targetMode:'first',cheered:false,
    fireT:0,buildT:0,kills:0,dmgDealt:0,stunned:0,disabled:0,overdrive:0,wakeDwell:0,beams:[]};
  c.s.towers.push(t); c.towerById.set(t.id,t); return t;
}

test('armor, per-dtype floors, rolling and wet electricity compose in contract order',()=>{
  const expected={phys:[8,0.8],frost:[8,0.8],blast:[14,4],pierce:[20,10],elec:[20,20],poison:[20,20],beam:[20,20]};
  // 20 physical × 0.2 while rolling = 4 before armor, minimum 0.8.

  for (const [dtype,[normal,rolling]] of Object.entries(expected)) {
    const c=arena(), e=mob(c,'beetle');
    near(strike(c,e,20,dtype),normal);
    e.rolling=true; near(strike(c,e,20,dtype),rolling);
  }
  const c=arena(), e=mob(c,'beetle');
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
  moveEnemies(c); near(boss.d-before,1.1*0.4*DT);
});

test('poison shares a capped refreshed pool, strongest DPS and per-stack armor shred',()=>{
  const c=arena(), e=mob(c,'beetle');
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

test('cannon cannot acquire hidden or flying primaries, ground splash hits hidden only, sling acquires air',()=>{
  const c=arena(), mole=mob(c,'mole'), crow=mob(c,'crow');
  const gun=tower(c,'cannon',1,null,mole.x+2,mole.z);
  act(c); assert.equal(gun.targetId,null); assert.equal(c.s.projectiles.length,0);
  const hp=mole.hp, airHp=crow.hp;
  const p={...payload(c,gun.id,'cannon',null,12,'blast',false),splash:2};
  areaHit(c,mole.x,mole.z,p,'chestnut');
  near(hp-mole.hp,12); near(crow.hp,airHp);
  mole.revealed=true; act(c); assert.equal(gun.targetId,mole.id);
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

test('caterpillar transforms into two flying children on the same route, distance and wave',()=>{
  const c=arena(), e=mob(c,'caterpillar',7);
  strike(c,e,500,'beam'); deaths(c);
  const kids=c.s.enemies.filter(k=>k.hp>0);
  assert.equal(kids.length,2);
  for (const k of kids) assert.deepEqual([k.type,k.wave,k.pathId,k.d,k.flying],['butterfly',1,'N',7,true]);
  assert.equal(c.waveById.get(1).alive,2);
});

test('snail shell breaks below half HP exactly once, removes armor and accelerates',()=>{
  const c=arena(), e=mob(c,'snail');
  strike(c,e,55,'beam'); assert.equal(e.armor,5);
  strike(c,e,1,'beam'); strike(c,e,1,'beam'); assert.equal(e.armor,0);
  assert.equal(c.events.filter(ev=>ev.status==='shellBreak').length,1);
  moveEnemies(c); near(e.d,1.3*DT);
});

test('boar roar stuns towers, nearby hero wakes stun immediately and disable after continuous dwell',()=>{
  const c=arena(), boss=mob(c,'boar'), t=tower(c,'sling',1,null,boss.x+1.5,boss.z);
  for (let i=0;i<540;i++) abilities(c);
  near(t.stunned,4); assert.ok(c.events.some(e=>e.type==='stun' && e.towerIds.includes(t.id)));
  Object.assign(c.s.hero,{x:boss.x,z:boss.z}); t.disabled=6;
  wake(c); near(t.stunned,0); assert.ok(t.disabled>0);
  for (let i=0;i<10;i++) wake(c);
  c.s.hero.x+=8; wake(c); near(t.wakeDwell,0);
  c.s.hero.x-=8;
  for (let i=0;i<17;i++) wake(c);
  assert.ok(t.disabled>0); wake(c); near(t.disabled,0);
});

test('raccoon takes at most 12 resting pieces and drops 1.5 times their value on death',()=>{
  const c=arena(), thief=mob(c,'raccoon',8);
  for (let i=0;i<15;i++) drop(c,thief.x,thief.z,1,0);
  coins(c); assert.equal(thief.pouch,0);
  for (const q of c.s.coins) { q.state='rest'; q.value=3; }
  coins(c); coins(c);
  assert.equal(thief.pouch,36); assert.equal(c.s.stats.stolen,36); assert.equal(c.s.coins.length,3);
  c.goldChance=0; c.events=[];
  strike(c,thief,200,'beam'); deaths(c);
  assert.deepEqual(c.events.filter(e=>e.type==='coinSpawn').map(e=>e.value),[7,54]);
});
test('20-second coin expiry credits half with carry, magnet claims beat theft and expiry',()=>{
  const c=arena(), thief=mob(c,'raccoon',3);
  drop(c,thief.x+5,thief.z,1,0); drop(c,thief.x+5,thief.z,1,0);
  for (const q of c.s.coins) { q.state='rest'; q.age=20-DT; }
  coins(c); assert.equal(c.s.money,1); assert.equal(c.s.stats.autoCollected,1);
  Object.assign(c.s.hero,{x:thief.x,z:thief.z});
  drop(c,thief.x,thief.z,4,0);
  for (const q of c.s.coins) { q.state='rest'; q.age=20-DT; }
  for (let i=0;i<90;i++) coins(c);
  assert.equal(thief.pouch,0); assert.equal(c.s.stats.collected,4);
});
test('wave reward counts only the two strongest market bonuses',()=>{
  const c=arena();
  for (const l of [4,5,4,5]) tower(c,'tree',l,'B',0,0);
  assert.equal(clearBonus(c,10),126); // (30 + 6 × 10) × 1.40
});

function quietField(money=3000) {
  const plots=Array.from({length:6},(_,i)=>({id:'P'+i,chapter:1,x:-14+5*i,z:-8,pad:[-14+5*i,-5.75]}));
  return {MAP:{...MAP,plots,heroStart:plots[0].pad},CHAPTERS:[{...CHAPTERS[0],unlock:[...TOWER_ORDER],startMoney:money}],
    WAVES:[[wave(group('mouse',1,'N',1000))]],TUNING:{...TUNING,countMul:Array(5).fill(1),intervalMul:Array(5).fill(1),xpBase:100000}};
}
function padGame(money) {
  const sim=createSim({data:quietField(money),seed:9});
  sample(sim,{type:'skipIntro'}); ticks(sim,15); return sim;
}
function until(sim,condition,maxTicks=1200) {
  for (let i=0;i<maxTicks && !condition();i++) sim.step(DT);
  assert.ok(condition(),'condition missed in '+sim.state.phase+' at t='+sim.state.t);
}
test('interval tuning scales spacing, preserves the group delay, and defaults to one',()=>{
  for (const scale of [undefined,0.6,1.2]) {
    const data=quietField();
    data.WAVES=[[wave(group('snail',3,'N',0.5,1))]];
    if (scale===undefined) delete data.TUNING.intervalMul;
    else data.TUNING.intervalMul=[scale];
    const sim=createSim({data}), times=[];
    for (let frame=0;frame<200;frame++) {
      sim.step(DT);
      for (const e of sim.drainEvents()) if (e.type==='spawn') times.push(frame);
    }
    assert.deepEqual(times,[0,1,2].map(i=>Math.round(60*(0.5+i*(scale??1)))));
  }
});
test('standing arms after 0.8 s, Lv3 waits for branch selection, Lv4 and Lv5 are paid on the pad',()=>{
  const sim=padGame(3000), s=sim.state;
  sample(sim,{type:'build',plotId:'P0',family:'sling'});
  assert.equal(s.money,2900);
  ticks(sim,48); assert.equal(s.plots[0].paid,0);
  ticks(sim,1); assert.ok(s.plots[0].paid>0);
  until(sim,()=>s.towers[0].level===3);
  const wallet=s.money; ticks(sim,150);
  assert.equal(s.money,wallet); assert.equal(s.plots[0].paid,0);
  sample(sim,{type:'branch',plotId:'P0',branch:'A'});
  assert.equal(s.towers[0].level,3); assert.equal(s.money,wallet);
  until(sim,()=>s.towers[0].level===4); assert.equal(s.towers[0].branchId,'sniper');
  assert.equal(wallet-s.money,levelCost('sling',4));
  until(sim,()=>s.towers[0].level===5);
  assert.equal(wallet-s.money,levelCost('sling',4)+levelCost('sling',5));
});

test('partial payments persist while away and sell refunds 70% including partial investment',()=>{
  const sim=padGame(133),s=sim.state;
  sample(sim,{type:'build',plotId:'P0',family:'sling'}); ticks(sim,120);
  assert.equal(s.money,0); assert.equal(s.plots[0].paid,33);
  sim.setMove(1,0); ticks(sim,20); sim.setMove(0,0); ticks(sim,60);
  assert.equal(s.hero.padPlotId,null); assert.equal(s.plots[0].paid,33);
  sim.setMove(-1,0); ticks(sim,20); sim.setMove(0,0); ticks(sim,15);
  assert.equal(sim.towerInfo(s.towers[0].id).sellValue,93);
  sample(sim,{type:'sell',plotId:'P0'});
  assert.equal(s.money,93); assert.equal(s.plots[0].paid,0); assert.equal(s.towers.length,0);
});
test('sixth tree is rejected without charging its construction price',()=>{
  const sim=padGame(5000),s=sim.state;
  for (let i=0;i<6;i++) {
    if (i) { sim.setMove(1,0); ticks(sim,50); sim.setMove(0,0); ticks(sim,15); }
    const p=s.plots[i]; assert.equal(s.hero.padPlotId,p.id);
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
  cp.perks.owned=[{id:'magnet',stacks:2},{id:'discount',stacks:2},{id:'allDmg',stacks:2}];
  const sim=createSim({data,save}),s=sim.state;
  near(s.hero.magnetR,2.8*1.7); ticks(sim,15);
  sample(sim,{type:'build',plotId:'P0',family:'sling'});
  const t=s.towers[0], base=sim.towerInfo(t.id);
  assert.equal(base.nextCost,76); near(base.dps,12.5);
  until(sim,()=>t.level===3); sample(sim,{type:'branch',plotId:'P0',branch:'B'}); until(sim,()=>t.level===4);
  near(sim.towerInfo(t.id).dps,60.5);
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
test('bot early calls depend on skill, observed DPS, barn distance and boss presence',()=>{
  const runner={id:1,type:'mouse',pathId:'N',d:1,x:-10,z:-43,hp:20};
  function calls(skill,enemies,preview=[]) {
    const s={gen:0,t:0,chapter:1,phase:'wave',mode:'story',run:{seed:1,retries:0},
      stats:{dmgDealt:0},barn:MAP.barn,hero:{x:-10,z:-43,ultReady:false},perks:{owned:[]},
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
  data.MAP.paths=[{...MAP.paths[0],points:[[-14,-8],[-14,-30]]}];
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
  data.WAVES=[[wave(group('snail',2,'N',0,1)),wave(group('boar',1,'L'))]];
  const sim=createSim({data,seed:24,practice:true}),s=sim.state;
  sample(sim,{type:'skipIntro'}); ticks(sim,15); sample(sim,{type:'build',plotId:p.id,family:'tree'});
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
  assert.equal(s.enemies.length,0); assert.equal(s.money,cash);
  for (const game of [sim,loaded]) game.drainEvents();
  until(sim,()=>s.phase==='lost'); until(loaded,()=>loaded.state.phase==='lost');
  const events=sim.drainEvents(); assert.deepEqual(events,loaded.drainEvents());
  assert.equal(events.filter(e=>e.type==='coinSpawn').length,1);
  assert.deepEqual(events.slice(-2).map(e=>e.type),['bossLeak','lost']);
  const states=[s,loaded.state].map(value=>{const x=structuredClone(value); delete x.run.retries; return x;});
  assert.deepEqual(...states);
  const bad=structuredClone(save); bad.checkpoints.wave.money=-1;
  assert.throws(()=>createSim({data,save:bad}),/badSave/);
});

test('barn zero on the boss kill tick takes precedence over victory and perk offers',()=>{
  const probe=createSim({data:terminalForest(2),seed:2601});
  let impact=0;
  for (let n=1;n<120 && !impact;n++) {
    probe.step(DT);
    if (probe.drainEvents().some(e=>e.type==='kill' && e.boss)) impact=n;
  }
  assert.ok(impact>1);
  const sim=createSim({data:terminalForest((impact-1)*DT),seed:2601});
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
  data.MAP.paths=MAP.paths.map(p=>({...p,points:[[-14,-8],[-14,-25],[0,-3.6]]}));
  data.TUNING={...TUNING,bossHpMul:Array(5).fill(0.00001),xpBase:1e6};
  const sim=createSim({data,seed:1}),s=sim.state;
  sample(sim,{type:'skipIntro'}); ticks(sim,15);
  sample(sim,{type:'build',plotId:'P0',family:'sling'});
  for (let ch=1;ch<=5;ch++) {
    assert.equal(s.chapter,ch);
    until(sim,()=>s.phase===(ch===5?'victory':'chapterClear'),4000);
    if (ch===5) break;
    const wallet=s.money, towers=s.towers.map(t=>[t.id,t.level,t.invested]);
    sample(sim,{type:'nextChapter'});
    assert.equal(s.money,wallet+CHAPTERS[ch].gift); assert.equal(s.barn.hp,s.barn.maxHp);
    assert.deepEqual(s.towers.map(t=>[t.id,t.level,t.invested]),towers);
    assert.equal(s.phase,'chapterIntro'); sample(sim,{type:'skipIntro'}); assert.equal(s.phase,'build');
    sample(sim,{type:'ready'});
  }
  assert.equal(s.stats.chapterTimes.length,5);
});

test('endless exhausted perk pool offers the fallback and picking it awards chapter-scaled money',()=>{
  const data=quietField();
  data.MAP.paths=MAP.paths.map(p=>({...p,points:[[-14,-8],[-14,-25],[0,-3.6]]}));
  data.MAP.barn={...MAP.barn,doors:{N:[-14,-5.75]}};
  data.TUNING={...TUNING,chapterHpMul:Array(5).fill(0.0001),xpBase:1};
  data.PERKS=[{id:'only',rarity:'common',tags:[],max:1,name:'응원',desc:'응원해요',effect:{kind:'heroStat',stat:'dmg',mul:1.2}}];
  const save=createSim({data,mode:'endless',seed:8}).save();
  save.checkpoints.wave.perks.owned=[{id:'only',stacks:1}];
  const sim=createSim({data,save}),s=sim.state;
  until(sim,()=>s.phase==='perk');
  assert.deepEqual(s.perks.offer.cards.map(c=>c.id),['acornBag']);
  const before=s.money; sample(sim,{type:'pickPerk',offerId:s.perks.offer.id,index:0});
  assert.equal(s.money-before,100*s.chapter);
});

test('maximum-load tick measurement with 300 active enemies and 29 armed towers',t=>{
  const data={TUNING:{...TUNING,countMul:Array(5).fill(1),chapterHpMul:Array(5).fill(1000),xpBase:1e9},
    WAVES:CHAPTERS.map(()=>[wave(...['N','S','E','W','A1','A2'].map(path=>group(path.startsWith('A')?'crow':'beetle',50,path,0,0)))])};
  const save=createSim({data}).save(),cp=save.checkpoints.wave;
  cp.chapter=5; cp.wave={latest:4,latestIndex:-1,next:5,hpMul:1};
  cp.unlocked=[...TOWER_ORDER]; cp.openPaths=MAP.paths.map(p=>p.id);
  cp.towers=cp.plots.map((p,i)=>{
    p.towerId=++cp.nextId;
    return {id:p.towerId,plotId:p.id,type:['sling','cannon','hive','shroom','mirror'][i%5],
      level:3,branch:null,branchId:null,invested:400,dmgDealt:0,kills:0,targetMode:'first',cooldown:0,pulses:0,chapterDamage:0};
  });
  cp.nextId++; save.checkpoints.chapter=null;
  const sim=createSim({data,save}); sample(sim,{type:'callWave'}); ticks(sim,1);
  assert.equal(sim.state.towers.length,29); assert.ok(sim.state.enemies.length>=300);
  const ms=[];
  for (let i=0;i<120;i++) {
    const begin=performance.now(); sim.step(DT); ms.push(performance.now()-begin); sim.drainEvents();
  }
  ms.sort((a,b)=>a-b);
  t.diagnostic('120 fixed ticks, 300 enemies / 29 towers: mean '+(ms.reduce((a,b)=>a+b)/ms.length).toFixed(3)+
    ' ms, p95 '+ms[113].toFixed(3)+' ms, max '+ms.at(-1).toFixed(3)+' ms');
});
