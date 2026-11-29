import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim, RULES_VERSION } from '../src/sim/index.js';
import { COIN, CRATE, DT, ENDLESS, PAD, ULT, WAVE } from '../src/data/constants.js';
import { TOWERS, TOWER_ORDER, levelCost } from '../src/data/towers.js';
import { ENEMIES } from '../src/data/enemies.js';
import { PERKS } from '../src/data/perks.js';
import { forest } from '../src/sim/_fixtures/forest.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} differs from ${b}`);
const ticksFor=seconds=>Math.ceil(seconds/DT-1e-9);
const cmd=(sim,type,fields={})=>assert.deepEqual(sim.cmd({type,...fields}),{ok:true});
const group=(enemy,startD=40,path='N')=>({enemy,startD,path,count:1,delay:0,interval:1,elite:false});
function ticks(sim,count) {
  for (let i=0;i<count;i++) assert.equal(sim.step(DT),1);
}
function field(first=[group('snail',0)],second=first) {
  const data=structuredClone(forest);
  data.MAP.heroStart=[-32,-2];
  data.MAP.paths=['N','E'].map((id,i)=>({id,chapter:1,air:false,points:[[-40,-12+24*i],[55,-12+24*i]]}));
  data.MAP.plots=Array.from({length:10},(_,i)=>({id:'P'+i,chapter:1,x:i*5,z:-8,pad:[i*5,-5.8]}));
  Object.assign(data.CHAPTERS[0],{newPaths:['N','E'],unlock:TOWER_ORDER,countdown:1000,startMoney:10000});
  data.WAVES=[[{groups:first},{groups:second}]];
  Object.assign(data.TUNING,{chapterHpMul:[1],bossHpMul:[1],speedMul:[0],xpBase:1e8});
  return data;
}
// Start towers on actual checkpoints so their runtime models, IDs and branch reservations
// go through the same restore path as a player's towers. Movement and purchases use sim.cmd.
function game(data=field(),stations=[],owned=[],chapter=1) {
  const save=createSim({data,seed:11}).save(), cp=save.checkpoints.wave;
  cp.perks.owned=owned;
  if (chapter>1) {
    const latest=data.WAVES.slice(0,chapter-1).reduce((n,waves)=>n+waves.length,0);
    cp.chapter=chapter;
    Object.assign(cp.wave,{latest,next:latest+1,latestIndex:-1});
    save.checkpoints.chapter=null;
  }
  for (const [i,[type,level,branch=null,targetMode='first']] of stations.entries()) {
    const p=cp.plots[i], id=cp.nextId++;
    p.towerId=id;
    const invested=Array.from({length:level},(_,n)=>levelCost(type,n+1)).reduce((a,b)=>a+b);
    cp.towers.push({id,plotId:p.id,type,level,branch,branchId:level>=4?TOWERS[type].branches[branch].id:null,
      stars:0,overdrive:0,buildT:20,invested,dmgDealt:0,kills:0,targetMode,cooldown:0,pulses:0,chapterDamage:0});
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

test('depth 1 - sniper reservations count immediately, survive reload and release on sale',()=>{
  const data=field(), sim=game(data,Array.from({length:10},()=>['sling',3]));
  for (let i=0;i<8;i++) {
    const plotId=visit(sim,i);
    const [a]=choices(sim,i);
    assert.deepEqual([a.count,a.limit],[i,8]);
    cmd(sim,'branch',{plotId,branch:'A'});
  }
  const plotId=visit(sim,8);
  sim.drainEvents();
  assert.deepEqual(sim.cmd({type:'branch',plotId,branch:'A'}),{ok:false,reason:'limit'});
  assert.deepEqual(sim.drainEvents(),[{type:'reject',cmd:'branch',reason:'limit'}]);
  assert.equal(sim.state.towers[8].branch,null);
  cmd(sim,'branch',{plotId,branch:'B'});
  cmd(sim,'callWave');
  const save=sim.save(), replay=createSim({data,save});
  assert.deepEqual(choices(replay,9).map(v=>[v.count,v.limit]),[[8,8],[1,null]]);
  const bad=structuredClone(save);
  bad.checkpoints.wave.towers[9].branch='A';
  assert.throws(()=>createSim({data,save:bad}),/badSave/);
  cmd(replay,'sell',{plotId:visit(replay,0)});
  cmd(replay,'branch',{plotId:visit(replay,9),branch:'A'});
});

test('a paid Lv6, its traits and the same pending choice survive continue and wave retry',()=>{
  const data=field(undefined,[group('bear',95)]);
  const sim=game(data,[['sling',5,'A']]), s=sim.state, [tower]=s.towers;
  const plotId=visit(sim,0);
  tower.traits=[{id:'slingRate',stacks:1}];
  tower.rollPity=4;
  const cost=sim.towerInfo(tower.id).nextCost, cash=s.money;
  cmd(sim,'upgrade',{plotId});
  assert.equal(tower.level,6); assert.equal(s.money,cash-cost);
  const offer=structuredClone(tower.traitOffer);
  assert.equal(offer.options.length,2); assert.equal(tower.rollPity,0);
  assert.equal(sim.cmd({type:'upgrade',plotId}).reason,'pickTrait');
  cmd(sim,'callWave');
  const save=JSON.parse(JSON.stringify(sim.save()));
  const choose={plotId,offerId:offer.offerId,traitId:offer.options[0]};
  cmd(sim,'pickTrait',choose);
  ticks(sim,1); assert.equal(s.phase,'lost');
  cmd(sim,'retry',{from:'wave'});
  for (const run of [sim,createSim({data,save})]) {
    const [t]=run.state.towers;
    assert.deepEqual([t.level,t.traits,t.rollPity,t.traitOffer],[6,[{id:'slingRate',stacks:1}],0,offer]);
    visit(run,0);
    assert.equal(run.cmd({type:'pickTrait',...choose,offerId:offer.offerId+1}).reason,'noOffer');
    cmd(run,'pickTrait',choose);
    assert.equal(t.traitOffer,null); assert.deepEqual(run.checkpoints.wave.towers[0].traitOffer,offer);
  }
  assert.equal(save.rules,RULES_VERSION);
  for (const invalid of [
    {level:0},{level:5.5},{level:1e12+1},{rollPity:5},{traits:[{id:'owlMark',stacks:1}]},
    {traits:[{id:'slingRate',stacks:3}]},{traitOffer:{...offer,offerId:tower.id}},
    {traitOffer:{...offer,options:[offer.options[0],offer.options[0]]}},
  ]) {
    const copy=structuredClone(save);
    Object.assign(copy.checkpoints.wave.towers[0],invalid);
    assert.throws(()=>createSim({data,save:copy}),/badSave/);
  }
});

test('chapter clear and the next chapter preserve a paid level and its roll progress',()=>{
  const data=field();
  data.CHAPTERS.push({...data.CHAPTERS[0],id:2,buildTime:25,gift:100});
  data.WAVES=[[{groups:[{...group('mouse'),delay:2}]}],data.WAVES[0]];
  const sim=game(data,[['sling',5,'A']]), s=sim.state;
  cmd(sim,'upgrade',{plotId:visit(sim,0)});
  Object.assign(s.hero,{x:-32,z:-2});
  for (let i=0;i<240 && s.phase==='wave';i++) ticks(sim,1);
  assert.equal(s.phase,'chapterClear');
  const cash=s.money, saved=sim.save(), cp=saved.checkpoints.wave.towers[0];
  assert.equal(cp.level,6);
  cmd(sim,'nextChapter');
  for (const run of [sim,createSim({data,save:saved})]) {
    const state=run.state, [t]=state.towers;
    assert.equal(state.phase,'chapterIntro');
    assert.deepEqual([t.level,t.rollPity,t.traits,t.traitOffer],[6,cp.rollPity,cp.traits,cp.traitOffer]);
    cmd(run,'skipIntro'); assert.equal(state.phase,'build'); assert.equal(state.money,cash+100);
  }
});

test('both support and attacking towers can buy permanent upgrades beyond Lv5',()=>{
  const data=field();
  data.CHAPTERS.push({...data.CHAPTERS[0],id:2,buildTime:25});
  data.WAVES.push(data.WAVES[0]);
  const sim=game(data,[['tree',5,'A'],['tree',5,'B'],['lantern',5,'A'],['lantern',5,'B']],[],2);
  for (const [i,t] of sim.state.towers.entries()) {
    const plotId=visit(sim,i), cash=sim.state.money, cost=levelCost(t.type,6);
    assert.equal(sim.towerInfo(t.id).nextCost,cost);
    cmd(sim,'upgrade',{plotId});
    assert.equal(t.level,6); assert.equal(sim.state.money,cash-cost);
    assert.deepEqual(sim.drainEvents().filter(e=>e.type==='upgradeRoll').map(e=>[e.towerId,e.level]),[[t.id,6]]);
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
  const sim=game(field(),['sling','shroom','mirror','cannon','lantern','hive','tree'].map(type=>[type,3]));
  const branch=(family,key)=>TOWERS[family].branches[key].levels[0];
  const [sniper,rapid]=choices(sim);
  assert.deepEqual([sniper.range,sniper.detect,sniper.air,sniper.dtype,sniper.targets],[branch('sling','A').range,0,true,'pierce',1]);
  assert.deepEqual([rapid.shots,rapid.targets,rapid.dpsTotal],[branch('sling','B').shots,1,rapid.dps]);
  const [storm,coil]=choices(sim,1), [,prism]=choices(sim,2);
  assert.equal(storm.targets,branch('shroom','A').chains); assert.ok(storm.dpsTotal>storm.dps && storm.dpsTotal<storm.dps*storm.targets);
  assert.equal(coil.splash,branch('shroom','B').splash);
  const beams=branch('mirror','B').beam.beams;
  assert.deepEqual([prism.beams,prism.targets,prism.dpsTotal],[beams,beams,Math.round(prism.dps*beams*10)/10]);
  const [mortar]=choices(sim,3), [bell,owl]=choices(sim,4), [queen,hornet]=choices(sim,5);
  assert.deepEqual([mortar.air,mortar.splash,mortar.targets,mortar.dpsTotal],[false,branch('cannon','A').splash,null,null]);
  assert.deepEqual([bell.targets,bell.detect,owl.air,owl.targets],[0,branch('lantern','A').detect,true,1]);
  const bees=branch('hive','A').bees;
  assert.deepEqual([queen.shots,queen.targets,hornet.shots,hornet.targets],[bees,bees,branch('hive','B').bees,1]);
  assert.ok(choices(sim,6).every(b=>b.dps===0 && b.utility.includes('도토리')));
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
  assert.ok(TOWERS.sling.branches.A.levels.every(v=>!v.detect));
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
    assert.equal(sim.state.wave.latest,51); assert.equal(sim.state.endless.current,1);
    near(sim.state.wave.hpMul,WAVE.growth**(1+8)*(sim.state.wave.mod==='swarm'?0.6:1));
    assert.equal(sim.state.money,4000-levelCost('sling',1));
  }
  assert.deepEqual(restored.state.wave,fresh.state.wave);
  const called=createSim({data,seed:5,mode:'endless'}); cmd(called,'skipIntro'); ticks(called,60);
  const bonus=called.state.wave.callBonus;
  assert.equal(bonus,Math.floor(24*(COIN.callBase+COIN.callStep*51)));
  cmd(called,'ready');
  const resumed=createSim({data,save:called.save()});
  assert.equal(resumed.state.phase,'countdown'); near(resumed.state.wave.nextIn,WAVE.retry);
  cmd(resumed,'callWave'); assert.deepEqual(resumed.state.wave,called.state.wave);
  assert.equal(resumed.state.money,4000+bonus);
});

test('endless Ready preserves a Lv6 tower and replays the wave 51 timers',()=>{
  const sim=createSim({seed:7,mode:'endless',manualUpgrade:true});
  cmd(sim,'skipIntro');
  const s=sim.state, pad=s.plots.find(p=>p.id==='N5'), plotId=pad.id;
  Object.assign(s.hero,{x:pad.padX,z:pad.padZ});
  ticks(sim,ticksFor(PAD.dwell));
  cmd(sim,'build',{plotId,family:'sling'});
  const [tower]=s.towers;
  while (tower.level<6) {
    if (tower.traitOffer) cmd(sim,'pickTrait',{offerId:tower.traitOffer.offerId,traitId:tower.traitOffer.options[0]});
    if (tower.level===3) cmd(sim,'branch',{plotId,branch:'A'});
    else cmd(sim,'upgrade',{plotId});
  }
  ticks(sim,ticksFor(ENDLESS.buildTime-14.2)-ticksFor(PAD.dwell));
  near(s.phaseT,14.2);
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
  assert.equal(replay.state.towers[0].level,6);
  assert.ok(!replay.drainEvents().some(e=>e.type==='coinSpawn'));
  ticks(replay,1);
  assert.equal(replay.state.wave.latest,51);
  assert.equal(replay.state.money,sim.state.money);
  assert.deepEqual(replay.state.towers[0].traits,tower.traits);
  assert.deepEqual(replay.checkpoints.wave.fever,wave.fever);
  assert.equal(replay.checkpoints.wave.feverGrace,wave.feverGrace);
  assert.deepEqual(replay.checkpoints.wave.rain,wave.rain);
  assert.equal(replay.checkpoints.wave.rng,wave.rng);
  assert.deepEqual(replay.drainEvents().filter(e=>e.type==='coinSpawn').map(e=>e.value),[2]);
  ticks(replay,1); assert.deepEqual(replay.state.towers[0].traitOffer,tower.traitOffer);

  // A save still in build has a live clock and earns the bonus for the time actually left.
  const preparing=structuredClone(save);
  Object.assign(preparing.checkpoints.wave,{waveStart:null,buildLeft:14.2});
  const build=createSim({save:preparing});
  assert.equal(build.state.phase,'build'); near(build.state.phaseT,14.2);
  ticks(build,60); near(build.state.phaseT,13.2);
  assert.equal(build.state.towers[0].rollPity,tower.rollPity);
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
  const sim=game(data,[['tree',1]]);
  ticks(sim,ticksFor(Math.max(ENEMIES.boar.ability.interval,ENEMIES.crowking.ability.swoopEvery)));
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

test('depth 10 - ult snapshots wave HP scaling and keeps the boss multiplier on impact',()=>{
  const data=field([group('boar'),group('beetle')]);
  data.CHAPTERS[0].skills=['honey','rally','ult'];
  data.TUNING.chapterHpMul=[3];
  const sim=game(data); ticks(sim,1);
  const s=sim.state, [boss,escort]=s.enemies;
  Object.assign(s.hero,{x:0,z:-12,ult:1,ultReady:true});
  cmd(sim,'ult'); ticks(sim,1);
  const cone=s.projectiles.find(p=>p.kind==='ultCone');
  const raw=(ULT.dmg+ULT.waveDmg*s.wave.latest)*data.TUNING.chapterHpMul[0];
  near(cone.payload.dmg,raw);
  ticks(sim,10);
  const hits=sim.drainEvents().filter(e=>e.type==='hit' && e.dtype==='blast');
  for (const [target,damage] of [[boss,raw*0.35],[escort,raw]]) {
    const afterArmor=Math.max(damage*0.4,damage-0.5*target.armor);
    near(hits.find(e=>e.id===target.id).dmg,Math.min(target.maxHp,Math.round(afterArmor*10)/10));
  }
});

test('depth 11 - hints follow uncovered preview lanes and upgraded air or detection reach',()=>{
  function hints(type,level,branch,trait,paths,distance) {
    const enemy=trait==='hidden'?'mole':'caterpillar';
    const data=field(undefined,paths.map(path=>group(enemy,0,path)));
    data.MAP.plots[0].z=-12+distance;
    data.MAP.plots[1].z=8; // Leave a buildable counter next to the second lane.
    return game(data,[[type,level,branch]]).todo().join(' ');
  }
  // Closer to the north lane than the far one even with v2's longer ranges.
  const sniperReach=0.75*(TOWERS.sling.levels[0].range+TOWERS.sling.branches.A.levels[1].range)/2;
  const owlReach=TOWERS.lantern.branches.B.levels[1].detect;
  assert.doesNotMatch(hints('sling',5,'A','flying',['N'],sniperReach),/하늘/);
  assert.match(hints('sling',5,'A','flying',['N','E'],sniperReach),/하늘/);
  assert.match(hints('sling',5,'A','hidden',['N'],4),/두더지/);
  assert.doesNotMatch(hints('lantern',5,'B','hidden',['N'],owlReach),/두더지/);
  assert.match(hints('lantern',5,'B','hidden',['N','E'],4),/두더지/);
  assert.match(hints('lantern',4,'A','flying',['N'],4),/하늘/);
});
