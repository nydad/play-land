// Standalone, bounded SIM-only exercise. Run with: node src/sim/_fixtures/self-check.mjs
import assert from 'node:assert/strict';
import { createSim } from '../index.js';
import { forest, group, terminalForest } from './forest.js';
import { TOWERS } from '../../data/towers.js';
const dt=1/60, seed=2601;
function drive(batch) {
  const sim=createSim({data:forest,seed});
  const s=sim.state, events=[], counts={}, targetTime=180;
  let peak=0, enemyTicks=0;
  while (s.t<targetTime-1e-9) {
    for (const ev of sim.drainEvents()) { counts[ev.type]=(counts[ev.type]??0)+1; events.push(ev); }
    if (s.phase==='perk') { sim.cmd({type:'pickPerk',offerId:s.perks.offer.id,index:0}); continue; }
    assert.notEqual(s.phase,'lost'); assert.notEqual(s.phase,'victory');
    const plot=s.plots[s.t<12?0:1], t=s.towers.find(t=>t.plotId===plot.id);
    const x=plot.padX-s.hero.x,z=plot.padZ-s.hero.z;
    if (Math.hypot(x,z)>0.42) sim.setMove(x,z); else sim.setMove(0,0);
    if (s.hero.padPlotId===plot.id && s.phase!=='chapterIntro') {
      if (!t) assert(sim.cmd({type:'build',plotId:plot.id,family:plot.id==='P1'?'cannon':'sling'}).ok);
      else if (t.level===3 && !t.branch) assert(sim.cmd({type:'branch',plotId:plot.id,branch:'B'}).ok);
    }
    if (s.hero.ultReady && s.phase==='wave') sim.cmd({type:'ult'});
    // All three runs change steering/commands at identical batch boundaries.
    const n=Math.min(15,Math.round((targetTime-s.t)*60));
    let ran=0;
    if (batch) ran=sim.step(n*dt);
    else for (let i=0;i<n;i++) {
      ran+=sim.step(dt);
      if (s.phase==='perk'||s.phase==='lost'||s.phase==='victory') break;
    }
    peak=Math.max(peak,s.enemies.length); enemyTicks+=ran*s.enemies.length;
  }
  events.push(...sim.drainEvents());
  assert(s.towers.length===2 && counts.upgrade>=4 && counts.perkPick>0 && peak>100,
    JSON.stringify({towers:s.towers.length,peak,upgrades:counts.upgrade,picks:counts.perkPick}));
  assert.deepEqual(JSON.parse(JSON.stringify(sim.save())),sim.save());
  const state=JSON.stringify(s,(_key,value)=>{
    if (typeof value==='number') assert(Number.isFinite(value));
    return value;
  });
  return { state,events:JSON.stringify(events),peak,meanEnemies:Math.round(enemyTicks/(s.t*60)),kills:s.stats.kills,level:s.hero.level };
}

const start=process.hrtime.bigint();
const a=drive(true);
const seconds=Number(process.hrtime.bigint()-start)/1e9;
const b=drive(true), singles=drive(false);
assert.equal(a.state===b.state,true,'same seed, identical state');
assert.equal(a.events===b.events,true,'same seed, identical event transcript');
assert.equal(a.state===singles.state,true,'fixed-step batch state');
assert.equal(a.events===singles.events,true,'fixed-step batch events');

// Find the first cone's actual impact tick, then schedule enough mouse leaks on it to empty the barn.
const probe=createSim({data:terminalForest(2),seed});
assert(probe.cmd({type:'skipIntro'}).ok); // Opening spawns wait until control starts (§20.D D21).
let impactTick=0;
for (let i=1;i<=120;i++) {
  probe.step(dt);
  if (probe.drainEvents().some(e=>e.type==='kill'&&e.boss)) { impactTick=i;break; }
}
assert(impactTick>1);
const data=terminalForest((impactTick-1)*dt);
const sim=createSim({data,seed});
const envelope=JSON.parse(JSON.stringify(sim.save()));
assert.deepEqual(envelope,sim.save());
function toLoss(sim) {
  assert(sim.cmd({type:'skipIntro'}).ok);
  let last;
  sim.drainEvents();
  for (let i=0;i<600;i++) {
    sim.step(dt); last=sim.drainEvents();
    if (sim.state.phase==='lost') break;
  }
  assert.equal(sim.state.phase,'lost');
  assert(last.some(e=>e.type==='kill'&&e.boss));
  assert(last.some(e=>e.type==='lost'&&e.reason==='barn'));
  assert(!last.some(e=>['perkOffer','victory','chapterClear','waveClear'].includes(e.type)));
  assert.equal(sim.step(0.25),0);
  return last;
}
const original=toLoss(sim);
assert(sim.cmd({type:'retry',from:'wave'}).ok);
const afterRetry=toLoss(sim);
const loaded=createSim({save:envelope,data});
const afterLoad=toLoss(loaded);
assert.deepEqual(afterRetry,original);
assert.deepEqual(afterLoad,afterRetry);
const restored=structuredClone(sim.state), loadedState=structuredClone(loaded.state);
assert.equal(restored.run.retries,1); assert.equal(loadedState.run.retries,0);
restored.run.retries=0;
assert.deepEqual(restored,loadedState);

// A live first wave is still walking when wave two starts. Its checkpoint
// keeps the tree and the wallet, and replay pays exactly the same harvest.
const overlap=structuredClone(forest);
overlap.MAP.heroStart=[...overlap.MAP.plots[0].pad];
overlap.MAP.paths.push({id:'L',chapter:1,air:false,points:[[0,-3.61],[0,-3.6]]});
overlap.CHAPTERS[0].newPaths.push('L');
overlap.WAVES=[[{groups:[group('snail',2,5,0,'W')]},{groups:[group('bear',1,1,0,'L')]}]];
const farm=createSim({data:overlap,seed,practice:true});
farm.cmd({type:'skipIntro'}); farm.step(0.25);
assert(farm.cmd({type:'build',plotId:'P1',family:'tree'}).ok);
function harvest() {
  const out=[];
  for (let i=0;i<160 && farm.state.phase!=='lost';i++) {
    farm.step(0.25);
    out.push(...farm.drainEvents());
  }
  assert.equal(farm.state.phase,'lost');
  assert.equal(out.at(-2).type,'bossLeak');
  assert.equal(out.at(-1).reason,'boss');
  return out.filter(e=>e.type==='coinSpawn');
}
const firstHarvest=harvest(), farmSave=farm.save();
assert.equal(firstHarvest.length,1); assert.equal(firstHarvest[0].value,TOWERS.tree.levels[2].yield); // Lv3 by wave 2.
assert.equal(farm.state.enemies.length,2);
assert.equal(farmSave.checkpoints.wave.wave.next,2);
assert.equal(farmSave.checkpoints.chapter.wave.next,1);
assert(farm.cmd({type:'retry',from:'wave'}).ok);
assert.equal(farm.state.enemies.length,0);
assert.equal(farm.state.money,farmSave.checkpoints.wave.money);
assert.equal(farm.state.towers[0].invested,farmSave.checkpoints.wave.towers[0].invested);
assert.deepEqual(harvest(),firstHarvest);
assert.equal(farm.state.run.practice,true);
for (const mutate of [
  s=>s.rules++,
  s=>{s.checkpoints.wave.towers[0].type='missing';},
  s=>{s.checkpoints.wave.plots[0].id='missing';},
  s=>{s.checkpoints.wave.perks.owned.push({id:'missing',stacks:1});},
  s=>{s.checkpoints.wave.money=Number.POSITIVE_INFINITY;},
]) {
  const bad=structuredClone(farmSave); mutate(bad);
  assert.throws(()=>createSim({save:bad,data:overlap}),{message:'badSave'});
}
// D24 stress: ten times the usual crowd, packed around clusters of healers, with honey and
// stacked control. Healing scans are bounded; the p95 tick must stay under 8 ms on this desktop.
const crowd=structuredClone(forest);
crowd.WAVES=[[{groups:[group('snail',900,0.004),group('ladybug',500,0.007),group('beetle',500,0.008,0,'W'),group('ladybug',300,0.01,0,'W')]},
  {groups:[group('bear',1,1,999)]}]];
crowd.TUNING.chapterHpMul=[60];
const dense=createSim({data:crowd,seed,practice:true});
assert(dense.cmd({type:'skipIntro'}).ok);
for (let i=0;i<20;i++) dense.step(0.25);
for (const e of dense.state.enemies) e.hp=e.maxHp*0.5;
const times=[];
for (let i=0;i<240;i++) {
  if (i%60===0 && dense.state.hero.honeyCd===0) dense.cmd({type:'honey'});
  const t0=process.hrtime.bigint(); dense.step(1/60); times.push(Number(process.hrtime.bigint()-t0)/1e6);
  dense.drainEvents();
}
times.sort((a,b)=>a-b);
const p95=times[Math.floor(times.length*0.95)];
// The same crowd at full health: healers find nobody to tend and must not scan the clump to learn it.
for (const e of dense.state.enemies) e.hp=e.maxHp;
const healthy=[];
for (let i=0;i<120;i++) {
  const t0=process.hrtime.bigint(); dense.step(1/60); healthy.push(Number(process.hrtime.bigint()-t0)/1e6);
  dense.drainEvents();
}
healthy.sort((a,b)=>a-b);
const healthyP95=healthy[Math.floor(healthy.length*0.95)];
assert(healthyP95<8,'healthy healer clump p95 tick '+healthyP95.toFixed(2)+' ms');
assert(dense.state.enemies.length>=2000,'dense field '+dense.state.enemies.length);
assert(p95<8,'p95 tick '+p95.toFixed(2)+' ms');
console.log(JSON.stringify({simSeconds:180,wallSeconds:+seconds.toFixed(3),simSecondsPerRealSecond:Math.round(180/seconds),
  peakEnemies:a.peak,meanEnemies:a.meanEnemies,kills:a.kills,heroLevel:a.level,terminalTick:impactTick,
  deterministic:true,batchInvariant:true,checkpointReplay:true,terminalPrecedence:true,
  denseEnemies:dense.state.enemies.length,denseP95Ms:+p95.toFixed(2),healthyClumpP95Ms:+healthyP95.toFixed(2)}));

