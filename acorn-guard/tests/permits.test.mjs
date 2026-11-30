import test from 'node:test';
import assert from 'node:assert/strict';
import {practiceSim} from '../src/game/practice.js';
import {createSim} from '../src/sim/index.js';
import {towerPermits} from '../src/data/constants.js';

test('a full board refuses construction, reports only on a build command, swaps and reuses a sold permit',()=>{
  const sim=createSim({seed:1,nearTowers:true,manualUpgrade:true}),s=sim.state;
  sim.cmd({type:'skipIntro'});
  const visit=id=>{
    const p=s.plots.find(p=>p.id===id);
    Object.assign(s.hero,{x:p.x,z:p.z});
    for(let i=0;i<4;i++) sim.step(.25);
    return p;
  };
  const build=id=>sim.cmd({type:'build',family:'sling',plotId:id,swappable:true});
  visit('F1');
  assert.equal(s.towers.length,0);
  assert.ok(build('F1').ok);
  const second=visit('N3');
  assert.ok(build('N3').ok);
  assert.equal(s.towers.length,2);
  const prior=s.towers.find(t=>t.id===second.towerId), wallet=s.money;
  const swap=prior.type==='cannon'?'sling':'cannon';
  assert.deepEqual(sim.cmd({type:'select',family:swap,plotId:second.id}),{ok:true});
  assert.equal(s.money,wallet+prior.invested-s.towers.at(-1).invested);
  sim.drainEvents();
  const blocked=visit('A1'), before=s.money;
  visit('A1');
  const notices=()=>sim.drainEvents().filter(e=>e.type==='reject' && e.reason==='permits');
  assert.equal(notices().length,0);
  assert.equal(blocked.towerId,null);
  assert.deepEqual(sim.cmd({type:'build',family:'sling',plotId:blocked.id}),{ok:false,reason:'permits'});
  assert.equal(notices().length,1);assert.equal(s.money,before);
  visit('N3'); visit('A1'); assert.equal(notices().length,0);
  visit('N3'); assert.ok(sim.cmd({type:'sell',plotId:'N3'}).ok);
  visit('A1'); assert.ok(build('A1').ok); assert.ok(blocked.towerId); assert.equal(s.towers.length,2);
  assert.deepEqual([1,2,3,4,5,6,7,8,9].map(towerPermits),[2,4,6,8,10,12,14,16,16]);
});

test('a current checkpoint rejects towers beyond the permit count',()=>{
  const save=practiceSim(2,{seed:1}).save();
  const cp=save.checkpoints.wave;
  for (const plotId of ['A1','N6']) {
    const plot=cp.plots.find(p=>p.id===plotId);
    const tower={...cp.towers[0],id:cp.nextId++,plotId};
    plot.towerId=tower.id;
    cp.towers.push(tower);
  }
  assert.equal(cp.towers.length,4);
  assert.doesNotThrow(()=>createSim({save}));
  const extra=cp.plots.find(p=>p.id==='E2');
  extra.towerId=cp.nextId++;
  cp.towers.push({...cp.towers[0],id:extra.towerId,plotId:extra.id});
  assert.throws(()=>createSim({save}),/badSave/);
});

test('both thirty-site retry boards keep their towers when a site retires or opens later',()=>{
  const save=practiceSim(2,{seed:1}).save();
  const previous='N3 N1 N7 N5 N2 F1 A1 F3 N6 E1 E2 H1 E3 E4 E5 A2 W1 W2 W3 W5 W4 B1 N4 H4 H3 S2 S3 C1 C2 F2'.split(' ');
  for(const cp of Object.values(save.checkpoints)){
    if(!cp) continue;
    const ids=cp.towers.map(t=>t.id);
    cp.towers[0].plotId='E4';
    cp.towers[1].plotId='A2';
    cp.plots=previous.map(id=>({id,towerId:cp.towers.find(t=>t.plotId===id)?.id??null,paid:0,payCarry:0}));
    assert.equal(ids.length,2);
  }
  const result=createSim({save}).save();
  for(const [key,cp] of Object.entries(result.checkpoints)){
    if(!cp) continue;
    assert.equal(cp.plots.length,24);
    assert.equal(new Set(cp.towers.map(t=>t.plotId)).size,2);
    for(const [i,t] of cp.towers.entries()){
      const prior=save.checkpoints[key].towers[i];
      assert.deepEqual({...t,plotId:prior.plotId},prior);
      assert.equal(cp.plots.find(p=>p.id===t.plotId).towerId,t.id);
    }
  }
  assert.doesNotThrow(()=>createSim({save:result}));
});
