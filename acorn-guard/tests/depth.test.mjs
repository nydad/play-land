import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim, RULES_VERSION } from '../src/sim/index.js';
import { COIN, CRATE, DT, ENDLESS, PAD, SKILL_CHAPTER, ULT, WAVE } from '../src/data/constants.js';
import { TOWERS, TOWER_ORDER, levelCost } from '../src/data/towers.js';
import { ENEMIES } from '../src/data/enemies.js';
import { PERKS } from '../src/data/perks.js';
import { forest } from '../src/sim/_fixtures/forest.js';
import { duel } from '../tools/tower-duel.mjs';
import { recommendedBuild } from '../src/sim/towers.js';
import { MAP } from '../src/data/map.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} differs from ${b}`);
const ticksFor=seconds=>Math.ceil(seconds/DT-1e-9);
const cmd=(sim,type,fields={})=>assert.deepEqual(sim.cmd({type,...fields}),{ok:true});
const group=(enemy,path='N')=>({enemy,path,count:1,delay:0,interval:1,elite:false});
function ticks(sim,count) {
  for (let i=0;i<count;i++) assert.equal(sim.step(DT),1);
}
function field(first=[group('snail','far')],second=first) {
  const data=structuredClone(forest);
  data.MAP.heroStart=[-32,-2];
  data.MAP.paths=['N','E'].map((id,i)=>({id,chapter:1,air:false,points:[[0,-12+24*i],[55,-12+24*i]]}));
  data.MAP.paths.push({id:'far',chapter:1,air:false,points:[[-40,-12],[55,-12]]});
  data.MAP.plots=Array.from({length:10},(_,i)=>({id:'P'+i,chapter:1,x:i*5,z:-8,pad:[i*5,-5.8]}));
  Object.assign(data.CHAPTERS[0],{newPaths:['N','E','far'],unlock:TOWER_ORDER,countdown:1000,startMoney:10000});
  data.WAVES=[[{groups:first},{groups:second}]];
  Object.assign(data.TUNING,{chapterHpMul:[1],bossHpMul:[1],speedMul:[0],xpBase:1e8});
  return data;
}
// Start towers on actual checkpoints so their runtime models, IDs and branch reservations
// go through the same restore path as a player's towers. Movement and purchases use sim.cmd.
// A station's fifth entry counts star upgrades using legacy refund receipts.
function game(data=field(),stations=[],owned=[],chapter=1) {
  chapter=Math.max(chapter,Math.ceil(stations.length/2));
  while(data.CHAPTERS.length<chapter) {
    data.CHAPTERS.push({...data.CHAPTERS[0],id:data.CHAPTERS.length+1});
    data.WAVES.push(data.WAVES[0]);
    for (const values of Object.values(data.TUNING)) if(Array.isArray(values)) values.push(values.at(-1));
  }
  const save=createSim({data,seed:11}).save(), cp=save.checkpoints.wave;
  cp.perks.owned=owned;
  if (chapter>1) {
    const latest=data.WAVES.slice(0,chapter-1).reduce((n,waves)=>n+waves.length,0);
    cp.chapter=chapter;
    Object.assign(cp.wave,{latest,next:latest+1,latestIndex:-1});
    save.checkpoints.chapter=null;
  }
  for (const [i,[type,level,branch=null,targetMode='first',ups=0]] of stations.entries()) {
    const p=cp.plots[i], id=cp.nextId++;
    p.towerId=id;
    const invested=Array.from({length:level},(_,n)=>levelCost(type,n+1)).reduce((a,b)=>a+b);
    cp.towers.push({id,plotId:p.id,type,level,branch,branchId:level>=4?TOWERS[type].branches[branch].id:null,
      stars:0,starUps:Array(ups).fill('refund'),overdrive:0,buildT:20,invested,dmgDealt:0,kills:0,targetMode,cooldown:0,pulses:0,chapterDamage:0});
  }
  const sim=createSim({data,save});
  if (sim.state.phase==='chapterIntro') cmd(sim,'skipIntro');
  return sim;
}
function visit(sim,i) {
  const p=sim.state.plots[i];
  Object.assign(sim.state.hero,{x:p.padX,z:p.padZ});
  ticks(sim,ticksFor(PAD.dwell));
  assert.equal(sim.state.hero.padPlotId,p.id);
  return p.id;
}
function choices(sim,index=0) {
  return sim.towerInfo(sim.state.towers[index].id).branchChoice;
}

test('gliders run, take off and land on their own fixed ticks after a mid-glide save',()=>{
  const data=field([group('glider')]);
  data.MAP.paths[0].points=[[0,-12],[55,-12]];
  data.TUNING.speedMul=[1];
  const sim=game(data), {interval,duration}=ENEMIES.glider.ability;
  const run=ticksFor(interval-duration), glide=ticksFor(duration);
  const pose=game=>{
    const {id,d,x,y,z,flying,spawnT}=game.state.enemies[0];
    return {id,d,x,y,z,flying,spawnT};
  };
  ticks(sim,run-1);
  assert.equal(pose(sim).flying,false);
  ticks(sim,1);
  assert.equal(pose(sim).flying,true);
  ticks(sim,Math.floor(glide/2));
  const airborne=pose(sim);
  assert.ok(airborne.y>0);
  // The save contract replays the wave from its opening. Compare the live body at the identical tick.
  const replay=createSim({data,save:JSON.parse(JSON.stringify(sim.save()))});
  cmd(replay,'skipIntro');
  ticks(replay,run+Math.floor(glide/2));
  assert.deepEqual(pose(replay),airborne);
  for (const which of [sim,replay]) {
    ticks(which,glide-Math.floor(glide/2)-1);
    assert.equal(pose(which).flying,true);
    ticks(which,1);
    assert.deepEqual([pose(which).flying,pose(which).y],[false,0]);
    ticks(which,run);
    assert.equal(pose(which).flying,true);
  }
  assert.deepEqual(pose(sim),pose(replay));
});

test('ground fire misses a gliding squirrel, including shell splash and secondary lightning',()=>{
  for (const [family,level,branch] of [['sling',1],['hive',1],['cannon',1],['shroom',5,'B']]) {
    const data=field([group('glider'),group('snail')]);
    data.TUNING.chapterHpMul=[1000];
    const sim=game(data,[[family,level,branch]]), {interval,duration}=ENEMIES.glider.ability;
    ticks(sim,ticksFor(interval-duration)-1);
    const squirrel=sim.state.enemies.find(e=>e.type==='glider');
    const hp=squirrel.hp;
    assert.ok(hp<squirrel.maxHp,family+' hit the runner');
    sim.drainEvents();
    ticks(sim,ticksFor(duration));
    assert.ok(squirrel.flying);
    const hits=sim.drainEvents().filter(e=>e.type==='hit');
    if (family==='sling' || family==='hive') assert.ok(hits.some(e=>e.id===squirrel.id),family);
    else {
      assert.ok(hits.some(e=>e.id!==squirrel.id),family+' still hit the nearby ground animal');
      assert.equal(squirrel.hp,hp,family+' missed the glider');
    }
    ticks(sim,ticksFor(interval-duration));
    assert.ok(squirrel.hp<hp,family+' hits after landing');
  }
});

test('depth 1 - no tower family or branch has a count limit: ten snipers stand, reload and sell freely',()=>{
  for (const family of Object.values(TOWERS)) {
    assert.equal(family.limit ?? null,null,family.family);
    for (const branch of Object.values(family.branches)) assert.equal(branch.limit ?? null,null,branch.id);
  }
  const data=field(), sim=game(data,Array.from({length:10},()=>['sling',3]));
  for (let i=0;i<10;i++) {
    const plotId=visit(sim,i);
    assert.deepEqual(choices(sim,i).map(v=>v.limit),[undefined,undefined]);
    cmd(sim,'branch',{plotId,branch:'A'});
  }
  assert.equal(sim.state.towers.filter(t=>t.branch==='A').length,10);
  cmd(sim,'callWave');
  const save=sim.save(), replay=createSim({data,save});
  assert.equal(replay.state.towers.filter(t=>t.branch==='A').length,10);
  cmd(replay,'sell',{plotId:visit(replay,0)});
  assert.equal(replay.state.towers.length,9);
});

test('previously banked boost decays, replays and still affects fire rate',()=>{
  const data=field(undefined,[group('beetle')]);
  data.TUNING.chapterHpMul=[100];
  const sim=game(data,[['sling',5,'A','first',5]]);
  const s=sim.state, t=s.towers[0];
  const bank=t.overdrive=24, remaining=s.money;
  Object.assign(s.hero,{x:-32,z:-2}); ticks(sim,60);
  near(t.overdrive,bank-1); assert.equal(s.money,remaining);
  cmd(sim,'callWave');
  const save=JSON.parse(JSON.stringify(sim.save())), replay=createSim({data,save});
  const saved=save.checkpoints.wave.towers[0].overdrive;
  near(replay.towerInfo(t.id).overdrive,saved);
  ticks(replay,180); near(replay.state.towers[0].overdrive,saved);
  ticks(replay,60); near(replay.state.towers[0].overdrive,saved-1);
  function shotsInTenSeconds(bank) {
    const copy=structuredClone(save);
    copy.checkpoints.wave.towers[0].overdrive=bank;
    const sim=createSim({data,save:copy});
    cmd(sim,'callWave'); ticks(sim,599); // Exclude the next volley on the ten-second boundary.
    return sim.drainEvents().filter(e=>e.type==='shot' && e.owner===t.id).length;
  }
  const rate=TOWERS.sling.branches.A.levels[1].rate;
  assert.equal(shotsInTenSeconds(0),1+Math.floor(599*DT*rate));
  assert.equal(shotsInTenSeconds(saved),1+Math.floor(599*DT*rate*1.5));
  assert.equal(RULES_VERSION,14);
  assert.throws(()=>createSim({data,save:{...save,rules:8}}),/badSave/);
  for (const invalid of [-1,30.01]) {
    save.checkpoints.wave.towers[0].overdrive=invalid;
    assert.throws(()=>createSim({data,save}),/badSave/);
  }
});

test('Lv5 boost pauses on the chapter card and intro, then resumes with its bank',()=>{
  const data=field();
  data.CHAPTERS.push({...data.CHAPTERS[0],id:2,buildTime:25,gift:100});
  data.WAVES=[[{groups:[{...group('mouse'),delay:2}]}],data.WAVES[0]];
  const sim=game(data,[['sling',5,'A','first',5]]), s=sim.state, [tower]=s.towers;
  tower.overdrive=18;
  for (let i=0;i<240 && s.phase==='wave';i++) ticks(sim,1);
  assert.equal(s.phase,'chapterClear');
  const cash=s.money, bank=tower.overdrive;
  assert.ok(bank>0 && bank<PAD.boostCap);
  sim.drainEvents();
  ticks(sim,120);
  assert.equal(s.money,cash);
  assert.equal(tower.overdrive,bank);
  assert.ok(!sim.drainEvents().some(e=>e.type==='boost'));

  const restored=createSim({data,save:sim.save()});
  cmd(sim,'nextChapter');
  for (const run of [sim,restored]) {
    const state=run.state, [t]=state.towers;
    assert.equal(state.phase,'chapterIntro');
    assert.equal(t.overdrive,bank);
    ticks(run,60);
    assert.equal(state.money,cash+100);
    assert.equal(t.overdrive,bank);
    assert.ok(!run.drainEvents().some(e=>e.type==='boost'));
    cmd(run,'skipIntro');
    assert.equal(state.phase,'build');
    Object.assign(state.hero,{x:-32,z:-2});
    ticks(run,1);
    near(t.overdrive,bank-DT);
  }
});

test('both trap branches keep buying permanent stars',()=>{
  const data=field();
  data.CHAPTERS.push({...data.CHAPTERS[0],id:2,buildTime:25});
  data.WAVES.push(data.WAVES[0]);
  const sim=game(data,[['trap',5,'A','first',5],['trap',5,'B','first',5]],[],2);
  const s=sim.state;
  const [flip,carpet]=s.towers.map(t=>sim.towerInfo(t.id).utility);
  assert.match(flip,/뒤집히면 3초 동안 갑옷이 안 통해요/);
  assert.match(carpet,/덫 10개까지 · 한 번에 1\.3m 안을 모두 튕겨요/);
  for (const [i,t] of s.towers.entries()) {
    const info=sim.towerInfo(t.id), attacks=t.type==='trap';
    assert.equal(info.starCost!==null,attacks);
    const cash=s.money;
    visit(sim,i);
    ticks(sim,ticksFor(PAD.arm)+1);
    const boosted=sim.drainEvents().some(e=>e.type==='boost' && e.towerId===t.id);
    assert.equal(boosted,false);
    if (attacks) {
      assert.ok(s.money<cash && t.overdrive===0 && s.plots[i].paid>0);
    } else {
      assert.equal(s.money,cash,t.branchId);
      assert.equal(t.overdrive,0,t.branchId);
    }
  }
});

test('depth 3 - strong keeps firing on the wounded highest-max-HP enemy and breaks ties by ID',()=>{
  const sim=game(field([group('mouse'),group('beetle'),group('beetle')]),[['sling',1,null,'strong']]);
  ticks(sim,1);
  const [,first,second]=sim.state.enemies;
  assert.equal(sim.state.towers[0].targetId,first.id);
  // A fresh shot picks between the two beetles while the first one's HP is lower.
  first.hp=first.maxHp/2;
  ticks(sim,ticksFor(1/TOWERS.sling.levels[0].rate));
  assert.ok(first.hp>0 && first.hp<second.hp);
  assert.equal(sim.state.towers[0].targetId,first.id);
});

test('depth 4 - hidden bodies take half splash, pulse, chain and split beam damage until revealed',()=>{
  for (const family of ['cannon','fountain','shroom','mirror']) {
    function damage(revealed) {
      const station=family==='mirror'?[family,4,'B']:[family,1];
      const sim=game(field([group('beetle'),group('mole')]),[station]);
      // Moving the hero provides reveal. His physical damage is excluded below.
      if (revealed) Object.assign(sim.state.hero,{x:0,z:-16});
      ticks(sim,family==='mirror'?1:30);
      const mole=sim.state.enemies.find(e=>e.type==='mole');
      const hits=sim.drainEvents().filter(e=>e.type==='hit' && e.id===mole.id && e.dtype===TOWERS[family].dtype);
      assert.equal(hits.length,1,family);
      return hits[0].dmg/(hits[0].crit?2:1);
    }
    // Chain order uses the visible beetle first in both scenes.
    assert.ok(Math.abs(damage(false)-damage(true)/2)<=0.05+1e-9,family);
  }
});

test('depth 5 - branch cards distinguish focused shots, beam targets, splash and support',()=>{
  const sim=game(field(),['sling','shroom','mirror','cannon','trap','hive'].map(type=>[type,3]));
  const branch=(family,key)=>TOWERS[family].branches[key].levels[0];
  const [sniper,rapid]=choices(sim);
  assert.deepEqual([sniper.range,sniper.traps,sniper.air,sniper.dtype,sniper.targets],[branch('sling','A').range,0,true,'pierce',1]);
  assert.deepEqual([rapid.shots,rapid.targets,rapid.dpsTotal],[branch('sling','B').shots,1,rapid.dps]);
  const [storm,coil]=choices(sim,1), [,prism]=choices(sim,2);
  assert.equal(storm.targets,branch('shroom','A').chains); assert.ok(storm.dpsTotal>storm.dps && storm.dpsTotal<storm.dps*storm.targets);
  assert.equal(coil.splash,branch('shroom','B').splash);
  const beams=branch('mirror','B').beam.beams;
  assert.deepEqual([prism.beams,prism.targets,prism.dpsTotal],[beams,beams,Math.round(prism.dps*beams*10)/10]);
  const [mortar]=choices(sim,3), [flip,carpet]=choices(sim,4), [queen,hornet]=choices(sim,5);
  assert.deepEqual([mortar.air,mortar.splash,mortar.targets,mortar.dpsTotal],[false,branch('cannon','A').splash,null,null]);
  // v2.1 leaf trap: the flip pops one animal; the carpet tosses a radius (an area card). Rows carry the stock.
  assert.deepEqual([flip.targets,flip.traps,flip.splash,flip.air,flip.dtype],[1,branch('trap','A').traps,0,false,'spring']);
  assert.deepEqual([carpet.targets,carpet.traps,carpet.splash,carpet.dpsTotal],[null,branch('trap','B').traps,branch('trap','B').pop,null]);
  assert.ok(flip.dps>0 && carpet.dps>0 && flip.dpsNote==='밟을 때');
  const bees=branch('hive','A').bees;
  assert.deepEqual([queen.shots,queen.targets,hornet.shots,hornet.targets],[bees,bees,branch('hive','B').bees,1]);
});

test('depth 6 - queen fans out in target order, hornets focus and specialist stats reach combat',()=>{
  for (const branch of ['A','B']) {
    const bees=TOWERS.hive.branches[branch].levels[0].bees;
    const expected=branch==='B'?[bees,0,0]:[0,1,2].map(i=>Math.floor(bees/3)+Number(i<bees%3));
    const sim=game(field([group('beetle'),group('beetle'),group('crow'),group('mole')]),[['hive',4,branch]]);
    ticks(sim,1);
    const shots=sim.drainEvents().filter(e=>e.type==='shot' && e.family==='hive');
    assert.deepEqual(sim.state.enemies.map(m=>shots.filter(e=>e.targetId===m.id).length),[...expected,0]);
  }
  const sniper=game(field([group('mole')]),[['sling',4,'A']]);
  ticks(sniper,1);
  assert.equal(sniper.state.towers[0].targetId,null);
  assert.equal(sniper.state.enemies[0].revealed,false);
  const visible=game(field([group('beetle')]),[['sling',4,'A']]);
  ticks(visible,1);
  assert.equal(visible.state.projectiles[0].payload.dmg,TOWERS.sling.branches.A.levels[0].dmg);
  const jet=game(field([group('beetle')]),[['fountain',5,'B']]);
  ticks(jet,25); near(jet.state.enemies[0].slow,TOWERS.fountain.branches.B.levels[1].slow);
  assert.ok(jet.state.enemies[0].slow>0);
  for (const level of [4,5]) {
    const stun=TOWERS.shroom.branches.B.levels[level-4].stun;
    assert.ok(stun>0);
    const data=field([group('beetle'),group('mole')]);
    data.TUNING.chapterHpMul=[10];
    const coil=game(data,[['shroom',level,'B']]);
    ticks(coil,1); near(coil.state.enemies.find(e=>e.type==='mole').stunned,stun);
  }
  for (const [level,key] of [[1,null],[2,null],[3,null],[4,'A'],[5,'A'],[4,'B'],[5,'B']]) {
    const stats=key?TOWERS.mirror.branches[key].levels[level-4]:TOWERS.mirror.levels[level-1];
    const sim=game(field([group('beetle')]),[['mirror',level,key]]);
    ticks(sim,1); near(sim.state.towers[0].beams[0].heat,0);
    const beam=sim.state.towers[0];
    let elapsed=0;
    while (beam.beams[0].heat===0 && elapsed<60) { ticks(sim,1); elapsed++; }
    assert.ok(beam.beams[0].heat>0);
    near(beam.beams[0].heat,Math.min(1,elapsed*DT/stats.beam.rampTime));
  }
});

test('depth 7 - a new build keeps two seconds before payment, including across a checkpoint',()=>{
  const data=field(), sim=game(data), plotId=visit(sim,0);
  cmd(sim,'build',{plotId,family:'sling'});
  const p=sim.state.plots[0], cash=sim.state.money;
  ticks(sim,60); cmd(sim,'callWave');
  const replay=createSim({data,save:sim.save()});
  visit(replay,0); ticks(replay,ticksFor(WAVE.retry)-ticksFor(PAD.dwell));
  near(replay.state.towers[0].buildT,1);
  ticks(replay,ticksFor(1)-1);
  assert.equal(replay.state.plots[0].paid,0);
  const rate=Math.max(levelCost('sling',2)*PAD.rate,PAD.minRate);
  ticks(replay,1); assert.equal(replay.state.plots[0].paid,Math.floor(rate*DT+1e-9));
  ticks(sim,59); assert.equal(p.paid,0);
  const payment=Math.floor(10*DT*rate+1e-9);
  ticks(sim,10); assert.equal(p.paid,payment);
  assert.equal(sim.state.money,cash+sim.drainEvents().find(e=>e.type==='callEarly').bonus-payment);
  cmd(sim,'holdSell',{plotId,on:true}); ticks(sim,60); assert.equal(p.paid,payment);
  cmd(sim,'sell',{plotId}); assert.equal(p.paid,0);
});

test('depth 8 - endless funds 25 seconds of preparation and replays wave one at k + 8',()=>{
  const data=field(), fresh=createSim({data,seed:42,mode:'endless'});
  const restored=createSim({data,save:JSON.parse(JSON.stringify(fresh.save()))});
  for (const sim of [fresh,restored]) {
    assert.equal(sim.state.money,4000); assert.equal(sim.state.endless.current,0);
    ticks(sim,ticksFor(WAVE.intro));
    assert.equal(sim.state.phase,'build'); near(sim.state.phaseT,25);
    const plotId=visit(sim,0); cmd(sim,'build',{plotId,family:'sling'});
    Object.assign(sim.state.hero,{x:-32,z:-2});
    ticks(sim,ticksFor(25)-ticksFor(PAD.dwell)-1); assert.equal(sim.state.wave.latest,0); assert.equal(sim.state.enemies.length,0);
    ticks(sim,1);
    assert.equal(sim.state.wave.latest,ENDLESS.offset+1); assert.equal(sim.state.endless.current,1);
    near(sim.state.wave.hpMul,WAVE.growth**(1+8)*(sim.state.wave.mod==='swarm'?0.6:1));
    assert.equal(sim.state.money,4000-levelCost('sling',1));
  }
  assert.deepEqual(restored.state.wave,fresh.state.wave);
  const called=createSim({data,seed:5,mode:'endless'}); cmd(called,'skipIntro'); ticks(called,60);
  const bonus=called.state.wave.callBonus;
  assert.equal(bonus,Math.floor(24*(COIN.callBase+COIN.callStep*(ENDLESS.offset+1))));
  cmd(called,'ready');
  const resumed=createSim({data,save:called.save()});
  assert.equal(resumed.state.phase,'countdown'); near(resumed.state.wave.nextIn,WAVE.retry);
  cmd(resumed,'callWave'); assert.deepEqual(resumed.state.wave,called.state.wave);
  assert.equal(resumed.state.money,4000+bonus);
});

test('endless Ready preserves a banked boost and the build clock after walking to N3',()=>{
  const sim=createSim({seed:7,mode:'endless'});
  cmd(sim,'skipIntro');
  const pad=MAP.plots.find(p=>p.id==='N3').pad, hero=sim.state.hero;
  assert.deepEqual([hero.x,hero.z],MAP.heroStart);
  sim.setMove(pad[0]-hero.x,pad[1]-hero.z);
  for (let i=0;i<120 && Math.hypot(hero.x-pad[0],hero.z-pad[1])>0.1;i++) ticks(sim,1);
  sim.setMove(0,0); ticks(sim,ticksFor(PAD.dwell));
  cmd(sim,'build',{plotId:'N3',family:'sling'});
  const [tower]=sim.state.towers;
  for (let i=0;i<600;i++) {
    if (tower.level===3 && !tower.branch) cmd(sim,'branch',{plotId:'N3',branch:'A'});
    ticks(sim,1);
  }
  sim.setMove(1,0); ticks(sim,9); sim.setMove(0,0);
  assert.equal(tower.level,5);
  tower.overdrive=14.16; // A previously banked timer at the Ready boundary.
  const buildLeft=sim.state.phaseT;
  near(buildLeft,25-sim.state.t);
  cmd(sim,'ready');
  const save=JSON.parse(JSON.stringify(sim.save())), wave=save.checkpoints.wave;
  assert.equal(save.checkpoints.chapter.waveStart,null);
  assert.deepEqual(wave.waveStart,{called:true,bonus:sim.state.money-wave.money});

  // Seed the other two saved timers at a boundary where a single stray tick is observable.
  wave.fever={gauge:0.5,t:2};
  wave.feverGrace=1;
  // v1.2 crate purses follow the chapter coin scale; two acorns fit the wave-0 endless purse.
  wave.rain={ticks:Math.round(CRATE.rainInterval/DT),remaining:2};
  const replay=createSim({save});
  assert.equal(replay.state.phase,'countdown');
  ticks(replay,ticksFor(WAVE.retry)-1);
  assert.deepEqual(replay.state.fever,wave.fever);
  assert.equal(replay.state.towers[0].overdrive,tower.overdrive);
  assert.ok(!replay.drainEvents().some(e=>e.type==='coinSpawn'));
  ticks(replay,1);
  assert.equal(replay.state.wave.latest,ENDLESS.offset+1);
  assert.equal(replay.state.money,sim.state.money);
  assert.equal(replay.state.towers[0].overdrive,tower.overdrive);
  assert.deepEqual(replay.checkpoints.wave.fever,wave.fever);
  assert.equal(replay.checkpoints.wave.feverGrace,wave.feverGrace);
  assert.deepEqual(replay.checkpoints.wave.rain,wave.rain);
  assert.equal(replay.checkpoints.wave.rng,wave.rng);
  assert.deepEqual(replay.drainEvents().filter(e=>e.type==='coinSpawn').map(e=>e.value),[2]);
  ticks(replay,1); near(replay.state.towers[0].overdrive,tower.overdrive-DT);

  // A save still in build has a live clock and earns the bonus for the time actually left.
  const preparing=structuredClone(save);
  Object.assign(preparing.checkpoints.wave,{waveStart:null,buildLeft});
  const build=createSim({save:preparing});
  assert.equal(build.state.phase,'build'); near(build.state.phaseT,buildLeft);
  ticks(build,60); near(build.state.phaseT,buildLeft-1);
  near(build.state.towers[0].overdrive,tower.overdrive-1);
  const bonus=build.state.wave.callBonus;
  cmd(build,'ready');
  assert.deepEqual(build.checkpoints.wave.waveStart,{called:true,bonus});
  assert.ok(bonus<wave.waveStart.bonus);
});

test('endless retry preserves the record, barn damage and the new opening',()=>{
  const data=field();
  for (const p of data.MAP.paths) p.points=[[50,30],[50,30.01]];
  Object.assign(data.TUNING,{countMul:[0.01],speedMul:[1]});
  const sim=createSim({data,mode:'endless',seed:5}), s=sim.state;
  cmd(sim,'skipIntro');
  for (let i=0;i<2500 && s.phase!=='lost';i++) {
    if (s.wave.canCall && !s.wave.running.length) cmd(sim,'callWave');
    sim.step(0.25);
  }
  assert.equal(s.phase,'lost');
  const best=s.endless.wave, hp=sim.checkpoints.wave.barn.hp;
  assert.ok(best>1 && hp<s.barn.maxHp/2);
  cmd(sim,'retry',{from:'wave'});
  assert.equal(s.barn.hp,hp);
  assert.deepEqual(s.endless,{wave:best,current:best-1});
  cmd(sim,'callWave');
  for (let i=0;i<2500 && s.phase!=='lost';i++) sim.step(0.25);
  cmd(sim,'retry',{from:'chapter'});
  for (const replay of [sim,createSim({data,save:sim.save()})]) {
    assert.deepEqual(replay.state.endless,{wave:best,current:0});
    cmd(replay,'skipIntro'); near(replay.state.phaseT,25); cmd(replay,'ready');
    assert.deepEqual(replay.state.endless,{wave:best,current:1});
  }
});

test('endless exhausted offers pay the chapter-scaled bag during preparation',()=>{
  const data=field();
  data.CHAPTERS=Array.from({length:5},(_,i)=>({...data.CHAPTERS[0],id:i+1}));
  data.PERKS=[]; // Only the fallback bag remains.
  const sim=createSim({data,mode:'endless'}), s=sim.state;
  cmd(sim,'skipIntro');
  s.hero.xp=s.hero.xpNext; ticks(sim,1);
  assert.deepEqual(s.perks.offer.cards.map(c=>c.id),['acornBag']);
  const cash=s.money;
  cmd(sim,'pickPerk',{offerId:s.perks.offer.id,index:0});
  assert.equal(s.money,cash+100*s.chapter); assert.equal(s.phase,'build');
});

test('depth 9 - widened boss abilities reach the lane and hero damage stays in later offers',()=>{
  const data=field([group('boar'),group('crowking')]);
  data.MAP.plots[0]={id:'P0',chapter:1,x:0,z:-4,pad:[0,-1.8]};
  const sim=game(data,[['fountain',1]]);
  ticks(sim,ticksFor(Math.max(ENEMIES.boar.ability.interval,ENEMIES.crowking.ability.swoopEvery)+1.5));
  const events=sim.drainEvents();
  assert.ok(events.some(e=>e.type==='stun' && e.towerIds.includes(sim.state.towers[0].id)));
  assert.ok(events.some(e=>e.type==='bossAbility' && e.ability==='roar' && e.r===9));
  assert.ok(events.some(e=>e.type==='bossAbility' && e.ability==='swoop' && e.r===14));
  for (const chapter of [2,3,5]) {
    const data=field();
    data.PERKS=PERKS.filter(p=>p.id==='heroDmg');
    data.CHAPTERS=Array.from({length:5},(_,i)=>({...data.CHAPTERS[0],id:i+1,buildTime:25}));
    data.WAVES=data.CHAPTERS.map(()=>data.WAVES[0]);
    const sim=game(data,[],[{id:'heroDmg',stacks:1}],chapter);
    sim.state.hero.xp=sim.state.hero.xpNext;
    ticks(sim,1);
    const expected='heroDmg'; // v1.2: hero cards stay in the pool for the whole run.
    assert.deepEqual(sim.state.perks.offer.cards.map(c=>c.id),[expected]);
    cmd(sim,'reroll',{offerId:sim.state.perks.offer.id});
    assert.deepEqual(sim.state.perks.offer.cards.map(c=>c.id),[expected]);
    assert.deepEqual(sim.state.perks.owned,[{id:'heroDmg',stacks:1}]);
  }
});

test('depth 10 - the burning log\'s bombardment snapshots wave HP scaling and keeps the boss multiplier on impact',()=>{
  const data=field([group('boar'),group('beetle')]);
  for (let id=2;id<=SKILL_CHAPTER.ult;id++) {
    data.CHAPTERS.push({...data.CHAPTERS[0],id,newPaths:[],unlock:[],newEnemies:[]});
    data.WAVES.push(data.WAVES[0]);
    for (const values of Object.values(data.TUNING)) if(Array.isArray(values)) values.push(values.at(-1));
  }
  data.TUNING.chapterHpMul=[1,1,3];
  data.TUNING.bossHpMul=[1,1,1];
  data.TUNING.countMul=[1,1,1];
  data.TUNING.speedMul=[0,0,0];
  const sim=game(data,[],[],SKILL_CHAPTER.ult); cmd(sim,'ready'); ticks(sim,1);
  const s=sim.state, [boss,escort]=s.enemies;
  // The hero stands on the road 14 m from the burrow (the log rolls back to it, where the animals stand still) and the acorns come down there.
  Object.assign(s.hero,{x:14,z:-12,ult:1,ultReady:true});
  cmd(sim,'ult',{yaw:-Math.PI/2}); // facing against the march (the road runs east)
  let cone=null;
  for (let i=0;i<300 && !cone;i++) { ticks(sim,1); cone=s.projectiles.find(p=>p.kind==='ultCone'); }
  assert.ok(cone,'the acorns fall where the log stops');
  const scale=WAVE.growth**(s.wave.latest-1)*data.TUNING.chapterHpMul[s.chapter-1];
  const raw=(ULT.dmg+ULT.waveDmg*s.wave.latest)*scale;
  near(cone.payload.dmg,raw);
  ticks(sim,10);
  const hits=sim.drainEvents().filter(e=>e.type==='hit' && e.dtype==='blast');
  for (const [target,damage] of [[boss,raw*0.35],[escort,raw]]) {
    const afterArmor=Math.max(damage*0.4,damage-0.5*target.armor);
    near(hits.find(e=>e.id===target.id).dmg,Math.min(target.maxHp,Math.round(afterArmor*10)/10));
  }
});

test('depth 11 - hints follow uncovered preview lanes and upgraded air or trap reach',()=>{
  function hints(type,level,branch,trait,paths,distance) {
    const enemy=trait==='hidden'?'mole':'caterpillar';
    const data=field(undefined,paths.map(path=>group(enemy,path)));
    data.MAP.plots[0].z=-12-distance;
    data.MAP.plots[1].z=8; // Leave a buildable counter next to the second lane.
    return game(data,[[type,level,branch]]).todo().join(' ');
  }
  // Closer to the north lane than the far one even with v2's longer ranges.
  const sniperReach=0.75*(TOWERS.sling.levels[0].range+TOWERS.sling.branches.A.levels[1].range)/2;
  // v2.1: a Lv5 carpet answers moles on the road its longer reach covers, never the sky.
  const trapReach=TOWERS.trap.branches.B.levels[1].range;
  assert.doesNotMatch(hints('sling',5,'A','flying',['N'],sniperReach),/하늘/);
  assert.match(hints('sling',5,'A','flying',['N','E'],sniperReach),/하늘/);
  assert.match(hints('sling',5,'A','hidden',['N'],4),/두더지/);
  assert.doesNotMatch(hints('trap',5,'B','hidden',['N'],trapReach),/두더지/);
  assert.match(hints('trap',5,'B','hidden',['N','E'],4),/두더지/);
  assert.match(hints('trap',4,'A','flying',['N'],4),/하늘/);
});

test('single-target panel agrees with sustained HP removed in the duel for every level and branch',()=>{
  for (const family of TOWER_ORDER) for (let level=1;level<=5;level++) {
    for (const key of level<4?[null]:['A','B']) {
      const {panel,expected,dps}=duel('single',family,level,key,90);
      assert.ok(dps>0 && Math.abs(expected/dps-1)<=0.15,`${family} Lv${level} ${key}: forecast ${expected} vs ${dps}`);
      assert.ok(dps>0 && Math.abs(panel/dps-1)<=0.15,`${family} Lv${level} ${key}: ${panel} vs ${dps}`);
    }
  }
});

test('forecast prices distinct beams, falling chains and road traffic in the coming wave',()=>{
  const dense={...group('mouse'),count:12,interval:0.09};
  const data=field([group('weasel')],[dense]);
  data.TUNING.chapterHpMul=[1000];
  for (const [family,key] of [['mirror','B'],['shroom','A']]) {
    const sim=game(data,[[family,5,key]]), t=sim.state.towers[0];
    const {dps,expectedDps}=sim.towerInfo(t.id);
    assert.ok(expectedDps>2*dps,`${family}: ${expectedDps} vs ${dps}`);
    const onlyElsewhere=game(field([group('ant','E')],[{...dense,path:'E'}]),[[family,5,key]]);
    assert.equal(onlyElsewhere.towerInfo(onlyElsewhere.state.towers[0].id).expectedDps,0);
  }
});

test('rapid beats mortar on isolated runners and loses to mortar on a dense ant road',()=>{
  for (const [animals,winner] of [[group('weasel'),'sling'],[{...group('ant'),count:150,interval:0.02},'cannon']]) {
    const data=field([animals],[animals]);
    data.TUNING.speedMul=[1.5];
    const rows=[['sling','B'],['cannon','A']].map(([family,key])=>{
      const sim=game(data,[[family,5,key]]), info=sim.towerInfo(sim.state.towers[0].id);
      const card=sim.buildOptions('P0').find(o=>o.family===family);
      near(card.perHundred,Math.round(card.expectedDps/card.cost*1000)/10);
      return {...info,affordable:true};
    });
    assert.equal(recommendedBuild(rows),winner);
    assert.ok(rows.find(o=>o.family===winner).perHundred>rows.find(o=>o.family!==winner).perHundred,JSON.stringify(rows.map(o=>[o.family,o.expectedDps,o.perHundred])));
  }
});

test('credited HP expires on its own 60-second tick across waves, and pauses preserve the window',()=>{
  const data=field([group('ant'),{...group('mouse'),delay:2.37}],[{...group('mouse'),delay:90}]);
  data.jackpots=false;
  const sim=game(data,[['cannon',5,'A']]), s=sim.state, id=s.towers[0].id;
  const read=()=>sim.towerInfo(id);
  const credits=[];
  let tick=0;
  function advance() {
    ticks(sim,1); tick++;
    for (const e of sim.drainEvents()) if (e.type==='hit' || e.type==='dot') credits.push({tick,damage:e.dmg});
    const expected=credits.filter(hit=>tick-hit.tick<ticksFor(60)).reduce((sum,hit)=>sum+hit.damage,0);
    near(read().recentDamage,expected);
  }
  assert.equal(read().recentDamage,0);
  while (tick<600 && s.phase!=='countdown') advance();
  assert.equal(s.phase,'countdown');
  const credited=ENEMIES.ant.hp+ENEMIES.mouse.hp;
  assert.deepEqual([read().recentDamage,read().chapterDamage,read().chapterKills,s.stats.chapterStats.mvp.dmgDealt],
    [credited,credited,2,credited]);
  assert.ok(credits[0].tick<credits.at(-1).tick);

  s.hero.xp=s.hero.xpNext;
  advance();
  assert.equal(s.phase,'perk');
  for (let i=0;i<300;i++) assert.equal(sim.step(.25),0);
  near(read().recentDamage,credited);
  cmd(sim,'pickPerk',{offerId:s.perks.offer.id,index:0});
  cmd(sim,'callWave');
  near(read().recentDamage,credited);

  const resumed=createSim({data,save:sim.save()});
  const afterLoad=()=>resumed.towerInfo(id);
  assert.equal(afterLoad().recentDamage,0);
  assert.equal(afterLoad().recentSinceLoad,true);
  assert.deepEqual([afterLoad().chapterDamage,afterLoad().chapterKills],[credited,2]);
  ticks(resumed,ticksFor(60)-1);
  assert.equal(afterLoad().recentSinceLoad,true);
  ticks(resumed,1);
  assert.equal(afterLoad().recentSinceLoad,false);

  while (tick<credits.at(-1).tick+ticksFor(60)) advance();
  assert.equal(read().recentDamage,0);
  assert.deepEqual([read().dmgDealt,read().chapterDamage,read().chapterKills],[credited,credited,2]);
});

test('a legacy checkpoint retains stage damage and never assigns run kills to the wrong stage',()=>{
  const data=field(), save=game(data,[['hive',5,'A']]).save();
  const saved=save.checkpoints.wave.towers[0];
  Object.assign(saved,{chapterDamage:113,dmgDealt:513,kills:7});
  let info=createSim({data,save}).towerInfo(saved.id);
  assert.deepEqual([info.chapterDamage,info.chapterKills,info.kills,info.recentDamage,info.recentSinceLoad],[113,null,7,0,true]);
  saved.chapterDamage=513;
  info=createSim({data,save}).towerInfo(saved.id);
  assert.equal(info.chapterKills,7);
});
