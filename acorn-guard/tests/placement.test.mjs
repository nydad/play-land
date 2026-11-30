import test from 'node:test';
import assert from 'node:assert/strict';
import { HIGH_GROUND, NOMINAL_ENEMY_RADIUS } from '../src/data/constants.js';
import { TOWERS } from '../src/data/towers.js';
import { MAP } from '../src/data/map.js';
import { routes, roadLegs, coverage } from '../src/sim/world.js';
import { createSim } from '../src/sim/index.js';
import { forest } from '../src/sim/_fixtures/forest.js';
import { reachLine } from '../src/ui/tray.js';

function field() {
  const data=structuredClone(forest);
  const path=(id,start,air=false)=>({id,chapter:1,air,points:[start,[0,0],[50,0]]});
  data.MAP.paths=[path('N',[-50,0]),path('W',[0,-50]),path('sky',[-50,0],true)];
  data.CHAPTERS[0].newPaths=['N','W','sky'];
  const plot=(id,x,high=false)=>({id,x,z:0,chapter:1,high,pad:[x,2]});
  data.MAP.plots=[plot('stem',24,true),plot('fork',0),plot('arm',-24)];
  return data;
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} vs ${b}`);

test('build cards show each open road, the shared segment once and the best road length',()=>{
  const data=field(),sim=createSim({data});
  const card=id=>sim.buildOptions(id).find(o=>o.family==='cannon');
  const stem=card('stem'), fork=card('fork'), arm=card('arm');
  assert.deepEqual(stem.lanes,['N','W']);
  assert.deepEqual(stem.placement.branches,[]);
  assert.deepEqual(stem.placement.shared,['N','W']);
  near(stem.range,TOWERS.cannon.levels[0].range*HIGH_GROUND.range);
  near(stem.placement.length,2*(stem.range+NOMINAL_ENEMY_RADIUS));
  assert.match(reachLine(stem.placement),/북·서 합류/);
  assert.deepEqual(fork.placement.branches,['N','W']);
  assert.deepEqual(fork.placement.shared,['N','W']);
  assert.deepEqual(arm.placement.lanes,['N']);
  assert.deepEqual(arm.placement.shared,[]);
  assert.ok(sim.buildOptions('stem').find(o=>o.family==='sling').lanes.includes('sky'));
  assert.deepEqual(sim.buildOptions('fork').find(o=>o.family==='tree').lanes,[]);
  assert.equal(card('stem').placement,stem.placement);
});

test('card, hill, branch and star range apply to the displayed reach and mortar dead zone',()=>{
  const data=field(), save=createSim({data}).save(), cp=save.checkpoints.wave;
  cp.perks.owned=[{id:'allRange',stacks:1}];
  const plot=cp.plots.find(p=>p.id==='stem'), id=cp.nextId++;
  plot.towerId=id;
  cp.towers.push({id,plotId:plot.id,type:'cannon',level:5,branch:'A',branchId:'mortar',stars:0,starUps:['range'],
    invested:2000,overdrive:0,buildT:20,dmgDealt:0,kills:0,targetMode:'first',cooldown:0,pulses:0,chapterDamage:0});
  const sim=createSim({data,save}), info=sim.towerInfo(id);
  const card=sim.buildOptions('stem').find(o=>o.family==='cannon');
  near(card.range,TOWERS.cannon.levels[0].range*HIGH_GROUND.range*1.06);
  const base=TOWERS.cannon.branches.A.levels[1];
  near(info.range,base.range*HIGH_GROUND.range*1.06*1.1);
  const inner=base.minRange-NOMINAL_ENEMY_RADIUS;
  near(info.placement.length,2*(info.range+NOMINAL_ENEMY_RADIUS-inner));
  near(info.placement.unique,info.placement.length);
  assert.deepEqual(info.lanes,['N','W']);
  assert.deepEqual(info.placement.shared,['N','W']);
});

test('a range card makes the same newly reachable pad eligible for advice and its build card',()=>{
  const data=field(), sling=TOWERS.sling.levels[0].range;
  data.CHAPTERS[0].newPaths=['N'];
  data.CHAPTERS[0].unlock=['sling'];
  data.MAP.plots=[{id:'edge',x:24,z:sling*1.03+NOMINAL_ENEMY_RADIUS,chapter:1,pad:[24,sling+3]}];
  data.WAVES=[[{groups:[{enemy:'weasel',path:'N',count:1,interval:1,delay:0}]}]];
  const before=createSim({data}), save=before.save();
  const option=sim=>sim.buildOptions('edge').find(card=>card.family==='sling');
  assert.equal(option(before).covers,false);
  assert.equal(option(before).fit,0);
  assert.equal(before.recommendPlotId(),null);
  save.checkpoints.wave.perks.owned=[{id:'allRange',stacks:1}];
  const after=createSim({data,save});
  assert.equal(option(after).covers,true);
  assert.deepEqual(option(after).lanes,['N']);
  assert.ok(option(after).fit>0);
  assert.equal(after.recommendPlotId(),'edge');
});

test('the four routes draw seven physical legs and placement counts their pavement once',()=>{
  const geometry=routes(MAP), ids=MAP.paths.map(p=>p.id);
  const legs=roadLegs(geometry,ids);
  assert.equal(legs.length,7);
  const shared=legs.filter(l=>l.roads.length>1);
  assert.deepEqual(shared.map(l=>[l.roads.join(''),+(l.to-l.from).toFixed(1)]),
    [['NES',17],['NEWS',50.4],['ES',24]]);
  near(legs.reduce((n,l)=>n+l.to-l.from,0),226.4);
  const sim=createSim({mode:'endless'}), card=sim.buildOptions('N3').find(o=>o.family==='sling');
  assert.deepEqual(card.placement.lanes,ids);
  near(+card.placement.unique.toFixed(2),29.03);
  const plot=MAP.plots.find(p=>p.id==='N3'), radius=card.range+NOMINAL_ENEMY_RADIUS;
  const traffic=ids.reduce((sum,id)=>sum+coverage(geometry.get(id),plot.x,plot.z,radius),0);
  near(+traffic.toFixed(2),107.99);
  assert.ok(card.placement.length<card.placement.unique && card.placement.unique<traffic);
  assert.match(reachLine(card.placement),/4개 길 · 약 29m/);
});
