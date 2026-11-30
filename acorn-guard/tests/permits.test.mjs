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
  for (const plotId of ['A1','A2']) {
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
