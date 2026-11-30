import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { forest, group } from '../src/sim/_fixtures/forest.js';
import { ENEMIES } from '../src/data/enemies.js';
import { DT, HERO, PAD } from '../src/data/constants.js';

for (const type of ['moleking','bear']) test(type+' marks the actual towers two seconds before impact',()=>{
  const data=structuredClone(forest);
  data.CHAPTERS[0].boss=type;
  data.WAVES=[[{groups:[group(type,1,1)]}]];
  data.MAP.paths[0].points[0]=[-5,-8];
  data.MAP.plots=[-2,2].map((x,i)=>({id:'P'+i,chapter:1,x,z:-5,pad:[x,-2.8]}));
  const sim=createSim({data,seed:7,manualUpgrade:true}), s=sim.state;
  const ok=cmd=>assert.deepEqual(sim.cmd(cmd),{ok:true});
  const tick=()=>assert.equal(sim.step(DT),1);
  const stand=p=>{ s.hero.x=p.padX; s.hero.z=p.padZ; tick(); };
  ok({type:'skipIntro'});
  for (const p of s.plots) {
    stand(p);
    for(let i=1;i<Math.ceil(PAD.dwell/DT);i++) tick();
    ok({type:'build',plotId:p.id,family:'sling'});
  }
  const [retained,sold]=s.towers;
  for(let i=0;i<15/DT && !s.bosses[0]?.burial;i++) tick();
  const boss=s.bosses[0], warning=boss.burial;
  assert.deepEqual(new Set(warning.towerIds),new Set([retained.id,sold.id]));
  assert.ok(Math.abs(warning.remaining-ENEMIES[type].ability.warn)<1e-8);
  ok({type:'sell',plotId:sold.plotId});
  ok({type:'build',plotId:sold.plotId,family:'sling'});
  const rebuilt=s.towers.find(t=>t.plotId===sold.plotId);
  for(let i=1;i<Math.round(ENEMIES[type].ability.warn/DT);i++) {
    tick();
    assert.equal(boss.burial,warning);
    assert.equal(retained.disabled,0);
  }
  tick();
  assert.equal(boss.burial,null);
  assert.equal(retained.disabled,ENEMIES[type].ability.disable);
  assert.equal(rebuilt.disabled,0);
  assert.deepEqual(sim.drainEvents().filter(e=>e.type==='disable').map(e=>e.towerId),[retained.id]);
  stand(s.plots[0]);
  for(let i=1;i<Math.round(HERO.wakeTime/DT);i++) tick();
  assert.equal(retained.disabled,0);
});
