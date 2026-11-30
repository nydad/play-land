import test from 'node:test';
import assert from 'node:assert/strict';
import { WAVES } from '../src/data/waves.js';
import { ENEMIES } from '../src/data/enemies.js';
import { TUNING } from '../src/data/tuning.js';
import { DT, HERO } from '../src/data/constants.js';
import { xpNext } from '../src/sim/perks.js';
import { groupCount } from '../src/sim/waves.js';
import { createSim } from '../src/sim/index.js';
import { heroDamage } from '../src/sim/combat.js';
import { forest, group } from '../src/sim/_fixtures/forest.js';

test('authored kill XP reaches evolution 5 in the first boss wave and 10/15/20 in stages 3/5/7',()=>{
  const c={data:{WAVES,TUNING}};
  let xp=0, level=1;
  const milestones=[];
  for (let stage=1;stage<=7;stage++) {
    // Until all eight stages are authored, replay the latest authored XP yield as the estimate.
    const source=Math.min(stage,WAVES.length), waves=WAVES[source-1];
    for (const [i,wave] of waves.entries()) {
      for (const g of wave.groups) {
        const count=groupCount(c,g,null,source);
        xp+=count*ENEMIES[g.enemy].xp;
        if (g.enemy==='caterpillar') xp+=count*ENEMIES.caterpillar.ability.children*ENEMIES.butterfly.xp;
      }
      while (xp>=xpNext(c,level)) {
        xp-=xpNext(c,level++);
        if (HERO.evolveAt.includes(level)) milestones.push([level,stage,i]);
      }
    }
  }
  assert.deepEqual(milestones.map(([level,stage])=>[level,stage]),[[5,1],[10,3],[15,5],[20,7]]);
  assert.ok(WAVES[0][milestones[0][2]].groups.some(g=>ENEMIES[g.enemy].boss));
});

test('unmodified throws climb from 6 to 19 damage and stay bounded past stage 8 and level 20',()=>{
  const damage=(chapter,level)=>heroDamage({s:{chapter,hero:{level}},mods:{}});
  assert.equal(damage(1,1),6);
  assert.equal(damage(2,2),7);
  assert.equal(damage(8,20),19);
  assert.equal(damage(100,1000),19);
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
  takeAtClear();
  assert.equal(s.perks.pending,0);
});
