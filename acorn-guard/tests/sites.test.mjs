import test from 'node:test';
import assert from 'node:assert/strict';
import {practiceSim} from '../src/game/practice.js';
import {createSim} from '../src/sim/index.js';
// Playtest 3.0.6: "초소 지어지는거 제한같은거 없도록". A site opens with the clearing that holds it and then takes any
// tower; nothing counts per stage or per family.
const OPEN_BY_STAGE=[12,19,21,23,23,23,23,23];
test('sites open by clearing: 12, 19, 21 and 23 from stage 1, 2, 3 and 4 and every one stays open after; an open site accepts construction, a closed one rejects it',()=>{
  for(let stage=1;stage<=8;stage++){
    const s=practiceSim(stage,{seed:1}).state;
    assert.equal(s.plots.filter(p=>p.open).length,OPEN_BY_STAGE[stage-1],'stage '+stage);
    assert.ok(s.plots.every(p=>p.open===(p.chapter<=stage)));
  }
  // Stage 1: every site of the first clearing takes a tower, the forest sites that are still closed refuse one.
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
  assert.deepEqual(s.plots.filter(p=>!p.open).map(p=>p.chapter).sort(),[2,2,2,2,2,2,2,3,3,4,4]);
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
    assert.equal(cp.plots.length,23);
    assert.equal(new Set(cp.towers.map(t=>t.plotId)).size,2);
    for(const [i,t] of cp.towers.entries()){
      const prior=save.checkpoints[key].towers[i];
      assert.deepEqual({...t,plotId:prior.plotId},prior);
      assert.equal(cp.plots.find(p=>p.id===t.plotId).towerId,t.id);
    }
  }
  assert.doesNotThrow(()=>createSim({save:result}));
});

// 3.1.4 added F4 (stage 1) and C3 (stage 2) to the 21 sites of 3.0.9-3.1.1: a save of that board (told apart by its 21 rows) loads,
// keeps every tower where it stood and gains the two new sites empty.
const OLD_21='N3 F1 A1 N2 F3 W2 N1 H1 E1 B1 W3 C1 C2 H3 H4 W5 A2 N6 W1 E2 S2'.split(' ');
for(const stage of [2,14]) test('a 3.1.1 save of the 21-site board at stage '+stage+' loads and gains F4 and C3',()=>{
  const save=practiceSim(stage,{seed:1}).save();
  assert.equal(OLD_21.length,21);
  for(const cp of new Set(Object.values(save.checkpoints))){
    if(!cp) continue;
    assert.ok(cp.plots.some(p=>p.id==='F4') && cp.plots.some(p=>p.id==='C3'));
    assert.ok(cp.plots.filter(p=>p.id==='F4' || p.id==='C3').every(p=>p.towerId===null));
    cp.plots=cp.plots.filter(p=>OLD_21.includes(p.id));
    assert.equal(cp.plots.length,21);
  }
  const towers=Object.values(save.checkpoints).find(Boolean).towers;
  assert.equal(towers.length,stage===2 ? 2 : 21);
  const result=createSim({save}).save();
  for(const [key,cp] of Object.entries(result.checkpoints)){
    if(!cp) continue;
    assert.equal(cp.plots.length,23);
    assert.deepEqual(cp.towers,save.checkpoints[key].towers);
    for(const t of cp.towers) assert.equal(cp.plots.find(p=>p.id===t.plotId).towerId,t.id);
    assert.ok(cp.plots.filter(p=>p.id==='F4' || p.id==='C3').every(p=>p.towerId===null && p.paid===0));
  }
  assert.doesNotThrow(()=>createSim({save:result}));
  // The loaded board is the 23-site board of the current map, with F4 and C3 open from their stages.
  const board=createSim({save}).state;
  assert.equal(board.plots.length,23);
  assert.ok(board.plots.find(p=>p.id==='F4').open && board.plots.find(p=>p.id==='C3').open===(stage>=2));
});
test('the two middle sites stand where the spec put them and the stage-14/15 garrison plan names them',async()=>{
  const {MAP}=await import('../src/data/map.js'), {garrisons}=await import('../src/data/garrisons.js');
  const site=id=>MAP.plots.find(p=>p.id===id);
  assert.deepEqual([site('F4').x,site('F4').z,...site('F4').pad,site('F4').chapter],[-2.75,-14.75,-2.75,-12.5,1]);
  assert.deepEqual([site('C3').x,site('C3').z,...site('C3').pad,site('C3').chapter],[17.25,-9.75,16.71,-7.72,2]);
  assert.equal(garrisons[13].orders[0][0],'F4');
  assert.equal(garrisons[14].orders[0][0],'C3');
  // Every site is named by exactly one garrison order, so a late board uses all 23.
  assert.deepEqual(garrisons.flatMap(g=>g.orders.map(o=>o[0])).sort(),MAP.plots.map(p=>p.id).sort());
});
