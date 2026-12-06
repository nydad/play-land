import test from 'node:test';
import assert from 'node:assert/strict';
import { practiceKills } from '../src/data/practice-kills.js';
import { WAVES } from '../src/data/waves.js';
import { ENEMIES } from '../src/data/enemies.js';
import { TUNING } from '../src/data/tuning.js';
import { DT, HERO } from '../src/data/constants.js';
import { xpNext, stageFor } from '../src/sim/perks.js';
import { groupCount } from '../src/sim/waves.js';
import { createSim } from '../src/sim/index.js';
import { heroDamage } from '../src/sim/combat.js';
import { waveHp } from '../src/sim/enemies.js';
import { forest, group } from '../src/sim/_fixtures/forest.js';
import { practiceSim } from '../src/game/practice.js';
import { MAP } from '../src/data/map.js';
import { position, routes, sampleRoute } from '../src/sim/world.js';
import { LogRollPlayback } from '../src/view/log-roll.js';
import { effects } from '../src/audio/effects.js';
import { stageLevelTarget } from '../tools/balance.mjs';

test('authored kill XP reaches evolution 5 in the first boss wave, 10/15/20 in stages 3/5/7 and 25/29 in stages 11/17',()=>{
  const c={data:{WAVES,TUNING}};
  let xp=0, level=1;
  const milestones=[];
  for (const [index,waves] of WAVES.entries()) {
    const stage=index+1, openingLevel=level;
    const h=practiceSim(stage,{seed:19}).state.hero;
    const eligibleXp=practiceKills.slice(0,index).flat().reduce((sum,receipts)=>sum+
      Object.entries(receipts).reduce((n,[type,count])=>n+ENEMIES[type.replace('*','')].xp*count,0),0);
    let spent=h.xp;
    for (let l=1;l<h.level;l++) spent+=xpNext(c,l);
    assert.ok(spent<=eligibleXp,'practice XP must come from earlier scheduled kills');
    assert.equal(h.stage,stageFor(h.level));
    assert.ok(h.xp>=0 && h.xp<h.xpNext);
    for (const [i,wave] of waves.entries()) {
      for (const g of wave.groups) {
        const count=groupCount(c,g,null,stage);
        xp+=count*ENEMIES[g.enemy].xp;
        if (g.enemy==='caterpillar') xp+=count*ENEMIES.caterpillar.ability.children*ENEMIES.butterfly.xp;
      }
      if (stage===1 && i===0) assert.ok(xp>=xpNext(c,1));
      while (xp>=xpNext(c,level)) {
        xp-=xpNext(c,level++);
        if (HERO.evolveAt.includes(level)) milestones.push([level,stage,i]);
      }
    }
    assert.equal(stageLevelTarget(stage),level-openingLevel,'stage '+stage+' balance target');
  }
  assert.deepEqual(milestones.map(([level,stage])=>[level,stage]),[[5,1],[10,3],[15,5],[20,7],[25,11],[29,17]]);
  assert.ok(WAVES[0][milestones[0][2]].groups.some(g=>ENEMIES[g.enemy].boss));
});

test('a level-one checkpoint earned under the original opening price still resumes',()=>{
  // A small opening followed by a dense wave makes the first-choice discount apply.
  const data={...forest,WAVES:[[{groups:[group('mouse',1,1)]},{groups:[group('mouse',100,1)]}]],
    TUNING:{...forest.TUNING,xpBase:[1],xpGrowth:1}};
  const c={data}, price=xpNext(c,1), savedXp=c.legacyOpeningPrice-1;
  assert.ok(savedXp>price);
  const save=createSim({data}).save();
  save.checkpoints.wave.hero.xp=savedXp;
  const sim=createSim({data,save});
  sim.step(DT);
  assert.deepEqual([sim.state.hero.level,sim.state.hero.xp,sim.state.perks.pending],[2,savedXp-price,1]);
  save.checkpoints.wave.hero.xp=c.legacyOpeningPrice;
  assert.throws(()=>createSim({data,save}),/badSave/);
});

test('unmodified throws gain one damage per level up to level 20 and keep pace with the wave\'s animal health',()=>{
  const first=chapter=>1+WAVES.slice(0,chapter-1).reduce((n,w)=>n+w.length,0);
  const context=(chapter,level,latest=first(chapter))=>({data:{TUNING},s:{chapter,difficulty:'normal',hero:{level},wave:{latest}},mods:{}});
  const damage=(...args)=>heroDamage(context(...args));
  // Stage 1's first wave is the unit: 6, then +1 per level, none past level 20.
  assert.equal(damage(1,1),6);
  assert.equal(damage(1,2),7);
  assert.equal(damage(1,20),25);
  assert.equal(damage(1,1000),25);
  // Later waves multiply the throw by how much tougher their animals are (no swarm discount, never below 1).
  for (const [chapter,latest] of [[2,first(2)],[3,first(3)],[5,first(5)+3],[8,first(8)],[8,first(8)+5]]) {
    const wanted=Math.max(1,waveHp(context(chapter,1,latest),latest,null)/(TUNING.chapterHpMul[0]));
    assert.ok(Math.abs(damage(chapter,1,latest)-6*wanted)<1e-9,chapter+' '+latest);
    assert.ok(Math.abs(damage(chapter,20,latest)-25*wanted)<1e-9,chapter+' '+latest);
  }
  assert.ok(damage(3,1)>=6);
  assert.ok(damage(8,1,first(8)+5)>damage(8,1,first(8)));
  assert.ok(damage(8,1,first(8))>3*damage(1,1));
  assert.ok(Number.isFinite(damage(8,1000,1e6)));
});

test('level 20 reprices from new stage-seven counts without changing the first three milestones',()=>{
  const waves=Array.from({length:8},(_,i)=>WAVES[Math.min(i,WAVES.length-1)]);
  const counts=waves.map((_,i)=>TUNING.countMul[Math.min(i,TUNING.countMul.length-1)]);
  const context=countMul=>({data:{WAVES:waves,TUNING:{...TUNING,countMul}}});
  const original=context(counts), denser=context(counts.with(6,counts[6]*2));
  for(let level=1;level<15;level++) assert.equal(xpNext(original,level),xpNext(denser,level));
  assert.ok(xpNext(denser,19)>xpNext(original,19));
});

test('gliders and growth escorts award bonus XP without changing earlier evolution thresholds',()=>{
  const base=WAVES.map(stage=>stage.map(w=>({...w,groups:w.groups.filter(g=>g.enemy!=='glider' && !g.escort)})));
  const current={data:{WAVES,TUNING}}, opening={data:{WAVES:base,TUNING}};
  for(let level=1;level<=20;level++) assert.equal(xpNext(current,level),xpNext(opening,level));
});

test('levels improve support immediately and deal only one queued card at each quiet wave end',()=>{
  const data=structuredClone(forest);
  data.WAVES=[[{groups:[group('mouse',1,1),group('mouse',1,1,1)]},
    {groups:[group('mouse',1,1)]},{groups:[group('mouse',1,1,10)]}]];
  Object.assign(data.TUNING,{xpBase:100,xpGrowth:1,chapterHpMul:[0.01]});
  const sim=createSim({data,seed:19}), s=sim.state;
  assert.ok(sim.cmd({type:'skipIntro'}).ok);
  Object.assign(s.hero,{x:-12,z:-7,xp:200});
  sim.step(DT);
  const gains=sim.drainEvents().filter(e=>e.type==='levelUp');
  assert.deepEqual(gains.map(e=>e.level),[2,3]);
  assert.equal(gains[0].improvement.stat,'aura');
  assert.equal(gains[0].improvement.from,HERO.auraR);
  assert.equal(gains[1].improvement.to,s.hero.auraR);
  assert.equal(s.perks.pending,2);
  for (let i=0;i<45;i++) { assert.equal(s.phase,'wave'); sim.step(DT); }
  assert.equal(s.enemies.length,0,'first mouse gone, second mouse still in its burrow');
  assert.equal(s.perks.offer,null);
  const takeAtClear=()=>{
    for(let i=0;i<180 && s.phase!=='perk';i++) sim.step(DT);
    assert.equal(s.suspended?.phase,'countdown',JSON.stringify({phase:s.phase,running:s.wave.running,alive:s.enemies.map(e=>e.type)}));
    assert.equal(s.wave.running.length,0);
    const time=s.t; assert.equal(sim.step(0.25),0); assert.equal(s.t,time);
    assert.ok(sim.cmd({type:'pickPerk',offerId:s.perks.offer.id,index:0}).ok);
  };
  takeAtClear();
  sim.step(DT); assert.equal(s.phase,'countdown'); assert.equal(s.perks.pending,1);
  assert.ok(sim.cmd({type:'callWave'}).ok);
  assert.equal(sim.save().checkpoints.wave.perks.pending,1);
  const replay=createSim({data,save:sim.save(),holdIntro:true});
  replay.step(DT);
  assert.equal(replay.state.phase,'countdown');
  assert.equal(replay.state.perks.offer,null);
  assert.equal(replay.state.perks.pending,1);
  takeAtClear();
  assert.equal(s.perks.pending,0);
});

test('an early clear preserves its quiet countdown, card and call bonus across reroll and pick reloads',()=>{
  const data=structuredClone(forest);
  data.WAVES=[[{groups:[group('mouse',1,1)]},{groups:[group('mouse',1,1,1)]}]];
  Object.assign(data.TUNING,{chapterHpMul:[.01],xpBase:ENEMIES.mouse.xp,xpGrowth:1});
  let sim=createSim({data});
  const reload=()=>{sim=createSim({data,save:sim.save(),holdIntro:true});};
  sim.cmd({type:'skipIntro'});
  Object.assign(sim.state.hero,{x:-12,z:-7});
  for(let i=0;i<180 && sim.state.phase!=='perk';i++) sim.step(DT);
  const first=sim.state.perks.offer, seconds=sim.state.wave.nextIn;
  assert.ok(sim.checkpoints.wave.skippedCountdown>0);
  reload();
  assert.deepEqual(sim.state.perks.offer,first);
  assert.ok(sim.cmd({type:'reroll',offerId:first.id}).ok);
  const rerolled=sim.state.perks.offer;
  reload();
  assert.deepEqual(sim.state.perks.offer,rerolled);
  assert.equal(sim.state.perks.rerolls,0);
  assert.ok(sim.cmd({type:'pickPerk',offerId:rerolled.id,index:0}).ok);
  const bonus=sim.state.wave.callBonus;
  reload();reload();
  assert.equal(sim.state.phase,'countdown');
  assert.deepEqual(sim.state.stats.picks,[rerolled.cards[0].id]);
  assert.deepEqual([sim.state.wave.nextIn,sim.state.wave.callBonus],[seconds,bonus]);
  assert.ok(sim.cmd({type:'callWave'}).ok);
  assert.equal(sim.state.perks.pending,0);
});

test('a ready burning log previews the cast road and a roll completed between frames still travels the way it was fired',()=>{
  const sim=practiceSim(4,{seed:19}), s=sim.state, h=s.hero;
  if (s.phase==='chapterIntro') sim.cmd({type:'skipIntro'});
  assert.ok(sim.cmd({type:'ready'}).ok);
  const path=MAP.paths.find(p=>s.openPaths.includes(p.id) && !p.air), route=routes(MAP).get(path.id);
  const spot=sampleRoute(route,25,{});
  Object.assign(h,{x:spot.x,z:spot.z}); sim.step(DT);
  // Only a full gauge previews the road (the button says so when the hero stands too far from one).
  assert.equal(h.logPreview,null);
  const fire=yaw=>{
    Object.assign(h,{ult:1,ultReady:true,casting:0}); sim.step(DT);
    const aim=h.logPreview;
    assert.equal(aim.pathId,path.id);
    assert.ok(sim.cmd({type:'ult',yaw}).ok); assert.equal(h.logPreview,null);
    for (let i=0;i<300 && s.logs.length;i++) sim.step(DT); // the whole roll between two presented frames
    const events=sim.drainEvents(), launch=events.find(e=>e.type==='logRoll'), end=events.find(e=>e.type==='logEnd');
    assert.deepEqual([launch.pathId,launch.d],[aim.pathId,aim.at]);
    assert.ok(end && !s.logs.length,'the sim finished the entire roll in one presented frame');
    const playback=new LogRollPlayback(), points=[], breaks=[];
    playback.start(launch);
    for (let i=0;i<12;i++) {
      const visible=playback.frame([],0.1,log=>position(log,route,{segment:0}),log=>breaks.push([log.x,log.z]));
      for (const log of visible) points.push([log.d,log.x,log.z]);
    }
    assert.ok(points.length>=5);
    assert.deepEqual(points[0],[launch.d,launch.x,launch.z]);
    assert.deepEqual(points.at(-1),[end.d,end.x,end.z]);
    assert.deepEqual(breaks,[[end.x,end.z]]);
    return {launch,end,points};
  };
  // Facing against the march: toward the burrow, d falls (as the old log roll went).
  const back=fire(spot.yaw+Math.PI);
  assert.equal(back.launch.dir,-1);
  for(let i=1;i<back.points.length;i++) assert.ok(back.points[i][0]<=back.points[i-1][0]);
  assert.ok(back.end.d<back.launch.d-10);
  for (let i=0;i<150;i++) sim.step(DT); // the bombardment falls and ends
  // Facing with it: toward the barn, d grows.
  const forward=fire(spot.yaw);
  assert.equal(forward.launch.dir,1);
  for(let i=1;i<forward.points.length;i++) assert.ok(forward.points[i][0]>=forward.points[i-1][0]);
  assert.ok(forward.end.d>forward.launch.d+10);
});

test('the log rumble has a low rolling beat over its dust trail',()=>{
  const beats=[],noise=[];
  effects.logRoll({tone:(...args)=>beats.push(args),noise:(...args)=>noise.push(args)},1.4);
  assert.ok(beats.length>=3 && beats.every(([start,,,voice])=>voice.to<start));
  assert.equal(noise[0][1],1.4);
});

test('overlap and the last kill settle every earned level before victory, including a reloaded final hand',()=>{
  const data=structuredClone(forest);
  data.WAVES=[[{groups:[group('mouse',1,1),group('mouse',1,1,1)]},{groups:[group('mouse',1,1)]}]];
  Object.assign(data.TUNING,{xpBase:ENEMIES.mouse.xp,xpGrowth:1,chapterHpMul:[0.001]});
  const sim=createSim({data,seed:19}),s=sim.state;
  sim.cmd({type:'skipIntro'});
  // (2 m from the burrow mouth: the boomerang hits a mouse that appears on top of the hero in the very tick it spawns, which would end the first wave before the second is called.)
  Object.assign(s.hero,{x:-12,z:-5});
  for(let i=0;i<600 && s.phase!=='perk';i++) {
    sim.step(DT);
    if(s.wave.canCall) sim.cmd({type:'callWave'});
  }
  assert.equal(s.suspended.phase,'chapterClear');
  assert.equal(s.hero.level,4);
  assert.equal(s.perks.pending,3);
  let live=sim;
  for(let left=3;left>0;left--) {
    const hand=live.state.perks.offer;
    live=createSim({data,save:live.save(),holdIntro:true});
    assert.deepEqual(live.state.perks.offer,hand);
    assert.ok(live.cmd({type:'pickPerk',offerId:hand.id,index:0}).ok);
    assert.equal(live.state.perks.pending,left-1);
  }
  assert.equal(live.state.phase,'victory');
  assert.equal(live.state.stats.picks.length,3);
  assert.equal(live.drainEvents().filter(e=>e.type==='victory').length,1);
});

test('earned cards survive defeat and both retries without awarding a second card for replayed XP',()=>{
  const data=structuredClone(forest);
  data.WAVES=[[{groups:[group('mouse',1,1,2)]},{groups:[group('mouse',1,1,4)]}]];
  for(const from of ['wave','chapter']) {
    const sim=createSim({data}),s=sim.state;
    sim.cmd({type:'skipIntro'}); s.hero.xp=s.hero.xpNext; s.barn.hp=0;
    sim.step(DT);
    assert.equal(s.phase,'lost'); assert.equal(s.perks.pending,1);
    assert.ok(sim.cmd({type:'retry',from}).ok);
    sim.cmd({type:'skipIntro'}); s.hero.xp=s.hero.xpNext; sim.step(DT);
    assert.equal(s.perks.pending,1);
    assert.equal(s.perks.offer,null);
    assert.equal(createSim({data,save:sim.save()}).state.perks.pending,1);
  }
});

test('the log rumble lasts as long as the rendered roll at either pace: sixteen metres in full, or to an early break with its contacts',()=>{
  for(const speed of [1,2]) {
    // The full roll: the rumble follows sixteen metres of playback.
    let frames=0;
    const full=new LogRollPlayback(log=>{if(log) frames++;});
    full.start({id:1,d:16,end:0});
    for(let i=0;i<120;i++) {
      const d=16-i*speed*10/60;
      full.frame(d>0 ? [{id:1,d}] : [],1/60,()=>{},()=>{});
    }
    assert.ok(Math.abs(frames/60-1.6/speed)<=1/60);
    // An early break presents its contacts and ends the rumble at the rendered endpoint.
    const audio=[],impacts=[],player=new LogRollPlayback(log=>audio.push(!!log));
    player.start({id:4,d:16,end:0,length:16});
    player.queue({logId:4,contactD:13,id:1});
    player.end({id:4,d:12});
    let d=16,afterBreak=0;
    for(let frame=0;frame<90;frame++) {
      const remaining=16-frame*(10/60)*speed,live=remaining>12 ? [{id:4,d:remaining}] : [];
      player.frame(live,1/60,log=>{d=log.d;},()=>afterBreak++,e=>impacts.push([e.id,d]));
    }
    assert.ok(impacts[0][1]<=13 && impacts[0][1]>12);
    assert.equal(afterBreak,1);assert.equal(d,12);
    assert.ok(audio.indexOf(false)>0);assert.ok(!audio.slice(audio.indexOf(false)).includes(true));
  }
});
