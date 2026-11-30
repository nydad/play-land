import test from 'node:test';
import assert from 'node:assert/strict';
import { HIGH_GROUND, NOMINAL_ENEMY_RADIUS } from '../src/data/constants.js';
import { TOWERS } from '../src/data/towers.js';
import { MAP } from '../src/data/map.js';
import { mapBackground } from '../src/ui/minimap-background.js';
import { routes, roadLegs, coverage, measurePlacement, reachOf } from '../src/sim/world.js';
import { practiceSim } from '../src/game/practice.js';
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
  near(+card.placement.unique.toFixed(2),40.01);
  const plot=MAP.plots.find(p=>p.id==='N3'), radius=card.range+NOMINAL_ENEMY_RADIUS;
  const traffic=ids.reduce((sum,id)=>sum+coverage(geometry.get(id),plot.x,plot.z,radius),0);
  near(+traffic.toFixed(2),143.87);
  assert.ok(card.placement.length<card.placement.unique && card.placement.unique<traffic);
  assert.match(reachLine(card.placement),/4개 길 · 약 40m/);
});

test('cached minimap canvas paints each shared road segment once',()=>{
  const geometry=routes(MAP), openPaths=MAP.paths.map(p=>p.id);
  let start,strokes=0;
  const segments=new Map();
  const ctx={setTransform(){},fillRect(){},beginPath(){start=null;},
    moveTo(x,z){start=[x,z];},lineTo(x,z){
      const end=[x,z], id=start+'>'+end;
      segments.set(id,(segments.get(id)??0)+1);
      start=end;
    },stroke(){strokes++;}};
  const draw=mapBackground(ctx,MAP,geometry,1,0,0), state={chapter:Math.max(...MAP.paths.map(p=>p.chapter)),openPaths};
  draw(state); draw(state);
  assert.equal(strokes,7);
  const expected=new Set(MAP.paths.flatMap(p=>p.points.slice(1).map((end,i)=>p.points[i]+'>'+end)));
  assert.deepEqual(new Set(segments.keys()),expected);
  assert.ok([...segments.values()].every(count=>count===1));
  draw({...state,chapter:1,openPaths:['N']});
  assert.equal(strokes,8);
});

test('median unique sling coverage across combat plots clears the opening, unlock and full-board targets',()=>{
  const geometry=routes(MAP),plots=MAP.plots;
  const median=(sites,stage)=>{
    const values=sites.map(p=>{
      const roads=MAP.paths.filter(r=>r.chapter<=(stage??p.chapter)).map(r=>r.id);
      return measurePlacement(geometry,roads,p,{range:TOWERS.sling.levels[0].range*reachOf(p),minRange:0,air:true}).unique;
    }).sort((a,b)=>a-b);
    return (values[Math.floor((values.length-1)/2)]+values[Math.floor(values.length/2)])/2;
  };
  const medians=[median(plots.filter(p=>p.chapter===1),1),median(plots),median(plots,Infinity)];
  // Sites open with their clearing (eleven in the first one), several before the road they watch: the opening median
  // counts the whole first clearing, the unlock median each site against the roads open in its own stage.
  for(const [i,floor] of [18.709,22.016,33.986].entries()) assert.ok(medians[i]>=floor-0.0005,String(medians));
});

test('opening advice follows the pocket and the three newly joined roads',()=>{
  for (const [stage,id] of [[2,'A1'],[3,'B1'],[4,'C1']]) {
    const sim=practiceSim(stage,{seed:1,holdIntro:true});
    assert.equal(sim.recommendPlotId(),id);
  }
  const geometry=routes(MAP);
  for (const [id,minimum] of [['W1',32],['W3',37],['W5',24],['B1',34]]) {
    const plot=MAP.plots.find(p=>p.id===id);
    const result=measurePlacement(geometry,['N','E','W'],plot,{range:TOWERS.sling.levels[0].range,air:true});
    assert.ok(result.branches.includes('W') && result.shared.includes('W') && result.unique>=minimum,id);
  }
  const pocket=MAP.plots.find(p=>p.id==='F1');
  assert.deepEqual([pocket.x,pocket.z,pocket.chapter],[-9.5,-8.5,1]);
});

test('every site puts two distinct road segments in reach once all roads are open',()=>{
  const geometry=routes(MAP);
  for(const plot of MAP.plots){
    const roads=MAP.paths;
    for(const family of ['sling','cannon']){
      const radius=TOWERS[family].levels[0].range*reachOf(plot)+NOMINAL_ENEMY_RADIUS;
      const reached=new Set();
      for(const {id} of roads) for(const segment of geometry.get(id).segments){
        if(coverage({segments:[segment]},plot.x,plot.z,radius)>=1)
          reached.add([segment.x,segment.z,segment.dx,segment.dz].join(','));
      }
      assert.ok(reached.size>=2,plot.id+' '+family);
    }
  }
});
