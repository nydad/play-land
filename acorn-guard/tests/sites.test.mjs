import test from 'node:test';
import assert from 'node:assert/strict';
import {practiceSim} from '../src/game/practice.js';
import {createSim} from '../src/sim/index.js';
// Playtest 3.0.6: "초소 지어지는거 제한같은거 없도록". A site opens with the clearing that holds it and then takes any
// tower; nothing counts per stage or per family.
const OPEN_BY_STAGE=[11,17,19,21,21,21,21,21];
test('every site of the first clearing accepts construction and forest sites that are still closed reject it',()=>{
  const sim=createSim({seed:1,nearTowers:true,manualUpgrade:true}), s=sim.state;
  sim.cmd({type:'skipIntro'});
  s.money=100000;
  for(const p of s.plots){
    Object.assign(s.hero,{x:p.x,z:p.z});
    sim.step(.25);
    const result=sim.cmd({type:'build',family:p.id.length%2?'sling':'cannon',plotId:p.id});
    assert.equal(result.ok,p.open,p.id);
  }
  assert.equal(s.towers.length,OPEN_BY_STAGE[0]);
  assert.deepEqual(s.plots.filter(p=>!p.open).map(p=>p.chapter).sort(),[2,2,2,2,2,2,3,3,4,4]);
});

test('sites open by clearing: 11, 17, 19 and 21 from stage 1, 2, 3 and 4 and every one stays open after',()=>{
  for(let stage=1;stage<=8;stage++){
    const s=practiceSim(stage,{seed:1}).state;
    assert.equal(s.plots.filter(p=>p.open).length,OPEN_BY_STAGE[stage-1],'stage '+stage);
    assert.ok(s.plots.every(p=>p.open===(p.chapter<=stage)));
  }
});

for(const size of [24,30]) test('both '+size+'-site retry boards retain towers on retired or delayed sites',()=>{
  const save=practiceSim(2,{seed:1}).save();
  const previous=(size===24?'N3 F1 A1 N2 F3 W2 N1 H1 N6 E1 E2 B1 W3 W1 W4 C1 C2 S2 H3 W5 A2 N4 F2 H4':'N3 N1 N7 N5 N2 F1 A1 F3 N6 E1 E2 H1 E3 E4 E5 A2 W1 W2 W3 W5 W4 B1 N4 H4 H3 S2 S3 C1 C2 F2').split(' ');
  for(const cp of Object.values(save.checkpoints)){
    if(!cp) continue;
    const ids=cp.towers.map(t=>t.id);
    cp.towers[0].plotId=size===24?'E2':'E4';
    cp.towers[1].plotId=size===24?'N6':'A2';
    cp.plots=previous.map(id=>({id,towerId:cp.towers.find(t=>t.plotId===id)?.id??null,paid:0,payCarry:0}));
    assert.equal(ids.length,2);
  }
  const result=createSim({save}).save();
  for(const [key,cp] of Object.entries(result.checkpoints)){
    if(!cp) continue;
    assert.equal(cp.plots.length,21);
    assert.equal(new Set(cp.towers.map(t=>t.plotId)).size,2);
    for(const [i,t] of cp.towers.entries()){
      const prior=save.checkpoints[key].towers[i];
      assert.deepEqual({...t,plotId:prior.plotId},prior);
      assert.equal(cp.plots.find(p=>p.id===t.plotId).towerId,t.id);
    }
  }
  assert.doesNotThrow(()=>createSim({save:result}));
});
