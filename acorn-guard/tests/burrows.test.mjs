// 3.1.4 burrow levels: what a level is, what it brings to a wave, how the sim spawns a crowned guard and how the view data hangs together.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAP } from '../src/data/map.js';
import { MAT } from '../src/art/geo.js';
import { BURROW_GROWTH, burrowLevel, escortRow, growthEscorts, levelStage, levelStartsAt } from '../src/data/burrows.js';
import { LEVEL_LINES, LEVEL_MARKS, LEVEL_UP, MOUTH_CLEAR, GUARD_NAME, eyeFlash } from '../src/data/burrow-looks.js';
import { AUTHORED_STAGES, STORY_STAGES } from '../src/data/late.js';
import { WAVES } from '../src/data/waves.js';
import { ENEMIES } from '../src/data/enemies.js';
import { DT } from '../src/data/constants.js';
import { practiceSim } from '../src/game/practice.js';
import { createSim } from '../src/sim/index.js';
import { championWave } from '../src/sim/waves.js';
import { chapterBrief } from '../src/ui/briefing.js';
import { makeProp } from '../src/art/props.js';
import { CameraFollow } from '../src/view/camera.js';
import { routes } from '../src/sim/world.js';

const ROADS=['N','E','W','S'];
const near=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,a+' ≠ '+b);

test('a burrow is level 1 until its road grows (N5 E6 W7 S8), level 2 to stage 8 and then 3, 4 and 5 at stages 9, 13 and 17 on every road',()=>{
  assert.deepEqual([levelStage(3),levelStage(4),levelStage(5)],[9,13,17]);
  for (const path of ROADS) for (let stage=1;stage<=STORY_STAGES;stage++) {
    const expected=stage>=17 ? 5 : stage>=13 ? 4 : stage>=9 ? 3 : stage>=BURROW_GROWTH.stage[path] ? 2 : 1;
    assert.equal(burrowLevel(path,stage),expected,path+' at stage '+stage);
    // The one stage a level starts at, and only that one.
    const started=expected>1 && burrowLevel(path,stage-1)<expected ? expected : 0;
    assert.equal(levelStartsAt(path,stage),started,path+' starts a level at stage '+stage);
  }
  assert.deepEqual(ROADS.map(path=>levelStartsAt(path,AUTHORED_STAGES+1)),[3,3,3,3]);
  assert.deepEqual(ROADS.map(path=>levelStartsAt(path,13)),[4,4,4,4]);
  assert.deepEqual(ROADS.map(path=>levelStartsAt(path,17)),[5,5,5,5]);
  // The endless forest plays stage 8's forest: twin mouths and stage 8's escorts, whatever the story stage count.
  assert.deepEqual(ROADS.map(path=>burrowLevel(path,AUTHORED_STAGES)),[2,2,2,2]);
  assert.equal(escortRow(AUTHORED_STAGES),BURROW_GROWTH.escorts[8]);
  assert.equal(escortRow(4),undefined);
});

test('every level has its ring, burst colour and the briefing line of the levels from 3 on; the looks live outside the hashed growth table',()=>{
  for (const level of [2,3,4,5]) { assert.ok(Number.isInteger(LEVEL_MARKS[level].ring) && LEVEL_MARKS[level].grow>=1); assert.ok(Number.isInteger(LEVEL_UP.burst[level])); }
  assert.ok(LEVEL_MARKS[5].grow>LEVEL_MARKS[4].grow && LEVEL_MARKS[4].grow>LEVEL_MARKS[3].grow && LEVEL_MARKS[3].grow>=LEVEL_MARKS[2].grow);
  for (const level of [3,4,5]) assert.match(LEVEL_LINES[level],new RegExp('^굴이 '+level+'단계가 되었어요: .+요\\.$'));
  assert.deepEqual(Object.keys(LEVEL_UP.path).filter(k=>LEVEL_UP.path[k]).map(k=>LEVEL_UP.path[k]).every(id=>ROADS.includes(id)),true);
  assert.equal(GUARD_NAME,'왕관 쓴 굴지기');
  assert.ok(LEVEL_UP.hold>0 && LEVEL_UP.hold<=2);
  // Nothing of the looks is inside BURROW_GROWTH (it is hashed into every stage digest).
  assert.deepEqual(Object.keys(BURROW_GROWTH).sort(),['escorts','laneOffset','mergeDistance','stage']);
  // The eyes flash between dark and bright, and never negative.
  const samples=Array.from({length:400},(_,i)=>eyeFlash(i*0.05,0.3));
  assert.ok(Math.min(...samples)>=0 && Math.max(...samples)>0.9 && Math.min(...samples)<0.3);
});

test('the escort rows: stages 5-8 as before, level 3 adds a finale guard, level 4 one more escort of each kind and armour, level 5 a guard every wave but the first and faster escorts',()=>{
  const row=stage=>growthEscorts(stage,0,false), counts=groups=>({ground:groups.filter(g=>g.escort==='ground').map(g=>g.count),air:groups.filter(g=>g.escort==='air').map(g=>g.count)});
  assert.deepEqual(row(4),[]);
  for (const stage of [5,6,7,8]) {
    // Stage s has the s-4 grown mouths (N from 5, E from 6, ...), each with its stage's ground and air escorts.
    const groups=row(stage), size=BURROW_GROWTH.escorts[stage];
    assert.equal(groups.length,2*(stage-4));
    assert.deepEqual(counts(groups),{ground:Array(stage-4).fill(size.ground),air:Array(stage-4).fill(size.air)});
    assert.ok(groups.every(g=>!g.guard && !g.pace && g.elite===false));
  }
  // Level 3 (stages 9-12): the finale wave of the stage (local 5) gets one crowned beetle a mouth, an ordinary wave none.
  for (const stage of [9,12]) {
    assert.equal(growthEscorts(stage,2,false).filter(g=>g.guard).length,0);
    assert.equal(growthEscorts(stage,0,true).filter(g=>g.guard).length,4);
    const guards=growthEscorts(stage,5,true).filter(g=>g.guard);
    assert.deepEqual(guards.map(g=>g.path),ROADS);
    for (const g of guards) assert.deepEqual({enemy:g.enemy,count:g.count,elite:g.elite,escort:g.escort,armor:g.armor,pace:g.pace},{enemy:'beetle',count:1,elite:true,escort:'guard',armor:undefined,pace:undefined});
    assert.deepEqual(counts(growthEscorts(stage,5,true)),{ground:[3,3,3,3],air:[2,2,2,2]});
  }
  // Level 4 (13-16): 4 ground + 3 air a mouth, the guard wears 3 armour points.
  for (const stage of [13,16]) {
    assert.deepEqual(counts(growthEscorts(stage,5,true)),{ground:[4,4,4,4],air:[3,3,3,3]});
    assert.ok(growthEscorts(stage,5,true).filter(g=>g.guard).every(g=>g.armor===3 && !g.pace));
    assert.equal(growthEscorts(stage,3,false).filter(g=>g.guard).length,0);
  }
  // Level 5 (17-20): no guard in the stage's first wave, one a mouth in every later wave; the escorts leave denser and run faster.
  for (const stage of [17,20]) {
    assert.equal(growthEscorts(stage,0,false).filter(g=>g.guard).length,0);
    for (const wave of [1,2,3,4,5]) assert.equal(growthEscorts(stage,wave,wave===5).filter(g=>g.guard).length,4,'wave '+(wave+1));
    const groups=growthEscorts(stage,2,false), ant=groups.find(g=>g.escort==='ground'), plain=growthEscorts(13,2,false).find(g=>g.escort==='ground');
    near(ant.interval,plain.interval*0.7); assert.equal(ant.pace,1.12);
    assert.ok(groups.filter(g=>g.escort!=='guard').every(g=>g.pace===1.12));
    assert.ok(groups.filter(g=>g.guard).every(g=>g.armor===3 && g.pace===undefined));
  }
});

// A checkpoint written before the guards existed names a crowned slot as [groupIndex, spawnIndex]: no escort group may change its index.
test('the guards come last: the escort groups of every row are an in-order prefix, so no group index of an older save moves',()=>{
  for (let stage=AUTHORED_STAGES+1;stage<=STORY_STAGES;stage++) for (let wave=0;wave<6;wave++) for (const finale of [false,true]) {
    const groups=growthEscorts(stage,wave,finale), plain=groups.filter(g=>!g.guard), guards=groups.filter(g=>g.guard);
    const name=`stage ${stage} wave ${wave} finale ${finale}`;
    // The plain groups keep their order (ant, crow of every grown mouth) and fill the front of the list; the guards close it.
    assert.deepEqual(groups.slice(0,plain.length),plain,name);
    assert.deepEqual(groups.slice(plain.length),guards,name);
    assert.deepEqual(plain.map(g=>g.escort+g.path),ROADS.flatMap(path=>['ground'+path,'air'+path]),name);
    assert.deepEqual(guards.map(g=>g.path),guards.length ? ROADS : [],name);
  }
  // The built waves keep that order: their authored groups, then the escorts, then the guards in one block. Only groups added
  // later (3.1.6's squads and second balance pass) may follow the guards, and never an escort.
  for (let stage=AUTHORED_STAGES+1;stage<=STORY_STAGES;stage++) WAVES[stage-1].forEach((wave,j)=>{
    const at=wave.groups.findIndex(g=>g.guard);
    if (at<0) return;
    const rest=wave.groups.slice(at), end=rest.findIndex(g=>!g.guard);
    if (end>=0) assert.ok(rest.slice(end).every(g=>!g.guard && !g.escort),'stage '+stage+' wave '+(j+1));
  });
});

// A save written by the build before the guards (RULES_VERSION 14) holds its crowned crows as [groupIndex, spawnIndex] against the
// groups it was written with: plain escorts at the base's counts, no guards. Every such plan must load and mean the same group.
test('a crown plan saved before the guards still loads at stages 17 and 20 and points at the same east, west and south crows',()=>{
  const clone=value=>JSON.parse(JSON.stringify(value));
  // The base's escort count of a crow: stage 8's row, the largest air escort the old build knew.
  const baseAir=BURROW_GROWTH.escorts[8].air;
  for (const stage of [17,20]) {
    const first=WAVES.slice(0,stage-1).reduce((n,list)=>n+list.length,0);
    // The waves a champion can be planned in (no boss, no hand-written tip without its own crowns).
    const crowned=[1,2,3,4,5].filter(local=>championWave(null,first+local+1,WAVES[stage-1][local],'story'));
    assert.ok(crowned.length>=2,'stage '+stage);
    for (const local of crowned) {
      // The old build laid a wave out as its authored groups, then ant and crow of N, E, W, S: the crow of a road sat at a fixed
      // offset from the first escort group (written down here on purpose: it is what the saves hold).
      const groups=WAVES[stage-1][local].groups, from=groups.findIndex(g=>g.escort), crow=path=>from+{E:3,W:5,S:7}[path];
      for (const path of ['E','W','S']) assert.deepEqual([groups[crow(path)].escort,groups[crow(path)].path],['air',path]);
      for (const plan of [[['E','W'],[0,baseAir-1]],[['S'],[baseAir-1]],[['W','S'],[0,1]]]) {
        const [roads,spawns]=plan, slots=roads.map((path,k)=>[crow(path),spawns[k]]).sort((a,b)=>a[0]-b[0]);
        const save=clone(practiceSim(stage,{seed:9}).save()), cp=save.checkpoints.wave;
        Object.assign(cp.wave,{latest:first+local,latestIndex:local-1,next:first+local+1,nextMod:null,nextChampions:slots});
        cp.waveStart={called:false,bonus:0};
        delete cp.buildLeft;
        const sim=createSim({save});
        assert.deepEqual(sim.state.wave.nextChampions,slots,'stage '+stage+' wave '+(local+1)+' '+roads);
        // The slot still names a crow of the road it was saved against, and never a guard.
        for (const [gi,spawn] of sim.state.wave.nextChampions) assert.ok(groups[gi].escort==='air' && !groups[gi].guard && spawn<groups[gi].count);
        // And it can be saved and loaded once more.
        assert.deepEqual(createSim({save:clone(sim.save())}).state.wave.nextChampions,slots);
      }
    }
  }
});

test('the built waves carry the guards: four on a level-3 and level-4 finale, none in their ordinary waves, four in every level-5 wave but the first',()=>{
  for (let stage=AUTHORED_STAGES+1;stage<=STORY_STAGES;stage++) WAVES[stage-1].forEach((wave,j)=>{
    const guards=wave.groups.filter(g=>g.guard), expected=stage>=17 ? (j ? 4 : 0) : j===5 ? 4 : 0;
    assert.equal(guards.length,expected,'stage '+stage+' wave '+(j+1));
    for (const g of guards) assert.ok(g.elite===true && g.count===1 && g.escort==='guard' && g.bonusXp===true && g.enemy==='beetle' && g.delay>0);
    // A crowned guard is no champion candidate and no boss: its crown is its own.
    assert.ok(guards.every(g=>!ENEMIES[g.enemy].boss));
  });
  // Stages 1-8 have no guard, whatever their burrows grew to.
  for (let stage=1;stage<=AUTHORED_STAGES;stage++) for (const wave of WAVES[stage-1]) assert.ok(wave.groups.every(g=>!g.guard && !g.pace));
});

// A one-wave forest whose finale is just the stage's burrow groups, played on the production map.
function guardRun(stage,wave,finale) {
  const groups=growthEscorts(stage,wave,finale).map(g=>({...g,delay:g.delay-4}));
  const data={WAVES:WAVES.map((waves,i)=>i===stage-1 ? [{groups}] : waves)};
  const sim=practiceSim(stage,{seed:4,data});
  // 3.2.0: a late stage opens on the winter supply's card pick; take it so the stage's build phase is where the test starts.
  if (sim.state.phase==='perk') sim.cmd({type:'pickPerk',offerId:sim.state.perks.offer.id,index:0});
  return {sim,groups};
}
test('a level-4 finale sends one crowned, armoured beetle out of every mouth, always one, however the wave is modified',()=>{
  const {sim,groups}=guardRun(13,5,true), s=sim.state;
  assert.equal(sim.cmd({type:'ready'}).ok,true);
  const spawned=[];
  for (let i=0;i<Math.ceil(40/DT);i++) {
    sim.step(DT);
    for (const ev of sim.drainEvents()) if (ev.type==='spawn' && ev.enemy==='beetle') spawned.push(ev.pathId);
    for (const e of s.enemies) if (e.type==='beetle' && !e.seenGuard) {
      e.seenGuard=true;
      assert.ok(e.elite,'crowned');
      assert.equal(e.armor,ENEMIES.beetle.armor+3);
      assert.ok(e.size>ENEMIES.beetle.size,'a crowned body is bigger');
    }
  }
  assert.deepEqual([...spawned].sort(),[...ROADS].sort());
  assert.equal(groups.filter(g=>g.guard).length,4);
  // Previewing it: the road row names one crowned body, flags the guard in its escorts and counts it among the crowns.
  const forecast=practiceSim(13,{seed:4,data:{WAVES:WAVES.map((waves,i)=>i===12 ? [{groups}] : waves)}}).state.wave;
  assert.equal(forecast.preview.length,4);
  for (const row of forecast.preview) {
    assert.deepEqual(row.escorts.map(g=>g.enemy),['ant','crow','beetle']);
    assert.deepEqual(row.escorts.map(g=>g.guard),[undefined,undefined,true]);
    assert.equal(row.escorts[2].count,1);
    // The guard's crown counts among the road's crowns, on top of any champion the wave rolled among its escorts.
    const champions=forecast.nextChampions.filter(([gi])=>groups[gi].path===row.pathId).length;
    assert.equal(row.champions,champions+1);
  }
  assert.ok(forecast.nextChampions.every(([gi])=>!groups[gi].guard),'a guard is no champion candidate');
});

test('a swarm or surge never multiplies a guard, and an ordinary escort keeps the count of its row',()=>{
  const groups=growthEscorts(17,3,false);
  // groupCount is exported for the preview; a guard keeps 1 where a plain escort would grow with the swarm.
  return import('../src/sim/waves.js').then(({groupCount})=>{
    const ctx={data:{TUNING:{countMul:Array(20).fill(1.5)}},paths:new Map(MAP.paths.map(p=>[p.id,p])),s:{chapter:17,mode:'story'}};
    const guard=groups.find(g=>g.guard), ant=groups.find(g=>g.escort==='ground');
    assert.equal(groupCount(ctx,guard,'swarm',17),1);
    assert.equal(groupCount(ctx,guard,null,17),1);
    assert.ok(groupCount(ctx,ant,'swarm',17)>ant.count);
  });
});

test('a faster escort (pace) covers more road than an ordinary one in the same time, and armour adds to the species armour',async()=>{
  const {spawn,moveEnemies}=await import('../src/sim/enemies.js');
  // Two ants from the same mouth, one with the level-5 pace; two crowned beetles, one with the level-4 armour.
  const pace=BURROW_GROWTH.escorts[17].pace;
  const c=await arenaOf();
  const slow=spawn(c,'ant','N',1,false,0,0,'scheduled',null,1,false,0,1), fast=spawn(c,'ant','N',1,false,0,0,'scheduled',null,1,false,0,pace);
  const armoured=spawn(c,'beetle','N',1,true,0,0,'scheduled',null,1,false,3,1), plain=spawn(c,'beetle','N',1,true);
  assert.equal(slow.armor,ENEMIES.ant.armor); assert.equal(armoured.armor,plain.armor+3);
  for (let i=0;i<60;i++) moveEnemies(c);
  assert.ok(slow.d>0);
  near(fast.d/slow.d,pace,1e-6);
});
async function arenaOf() {
  // The minimal context the sim tests use (tests/v12.test.mjs arena), on the production map.
  const {TUNING}=await import('../src/data/tuning.js'), {PERKS}=await import('../src/data/perks.js');
  const {initWorld}=await import('../src/sim/world.js'), {refresh,perkCatalog}=await import('../src/sim/perks.js');
  const c={data:{MAP,TUNING:{...TUNING,chapterHpMul:Array(5).fill(1),bossHpMul:Array(5).fill(1),coinMul:Array(5).fill(1),speedMul:Array(5).fill(1),finaleBossSpeed:{},returnBossSpeed:Array(5).fill(1)}},
    foot:MAP.footprint,rng:1,nextId:1,tick:0,revision:0,seen:new Set(),cards:perkCatalog(PERKS),
    mob:new WeakMap(),coinMem:new WeakMap(),shotMem:new WeakMap(),towerMem:new WeakMap(),
    events:[],deaths:[],killWindow:[],lastMultiKillTick:null,heroCooldown:0,pickT:0,streak:0,autoCarry:0,
    emit(type,fields) { this.events.push({type,...fields}); }};
  c.s={chapter:1,mode:'story',difficulty:'normal',run:{seenElite:false},money:0,wave:{latest:1,hpMul:1,running:[]},fever:{gauge:0,t:0},crates:[],
    hero:{x:0,z:12,level:1,xp:0,ult:0,casting:0,throwT:0,stage:0,honeyCd:0,moving:false},perks:{owned:[]},bosses:[],towers:[],
    projectiles:[],coins:[],enemies:[],pools:[],barn:{hp:100,maxHp:100,hitT:null},
    stats:{dmgDealt:0,kills:0,leaks:0,combo:0,bestCombo:0,stolen:0,collected:0,autoCollected:0,chapterStats:{kills:0,leaks:0,dmgDealt:0,collected:0}}};
  initWorld(c); refresh(c);
  for (let w=1;w<=60;w++) c.waveById.set(w,{alive:0,mod:null});
  return c;
}

test('no crate or forest prop stands inside a mouth\'s clear room (the bigger mounds, rims, arches and totems)',()=>{
  for (const mouth of MAP.burrows) {
    for (const c of MAP.crateSpots) assert.ok(Math.hypot(c.x-mouth.x,c.z-mouth.z)>=MOUTH_CLEAR.crate,'crate at '+c.x+','+c.z);
    for (const d of MAP.decor) assert.ok(Math.hypot(d.x-mouth.x,d.z-mouth.z)>=MOUTH_CLEAR.decor,d.kind+' at '+d.x+','+d.z);
  }
  assert.ok(MOUTH_CLEAR.crate>3 && MOUTH_CLEAR.decor>2.25);
});

test('the level props build: twin mounds per level, a skull, a banner a road and a totem, each one mesh and sized to sit over the seam of the twins',()=>{
  for (const kind of ['burrow','grownBurrow','grownBurrow3','grownBurrow4','grownBurrow5','burrowSkull','burrowFlagN','burrowFlagE','burrowFlagW','burrowFlagS','burrowTotem']) {
    const root=makeProp(kind,0);
    // 3.3.0: a banner's cloth waves, so it is one more mesh in the shared cloth material (all of the map's cloth is one batch, tests/detail.test.mjs).
    const meshes=[], cloth=[]; root.traverse(o=>{ if (o.isMesh) (o.material===MAT.cloth ? cloth : meshes).push(o); });
    assert.equal(meshes.length,1,kind);
    assert.equal(cloth.length,kind.startsWith('burrowFlag') ? 1 : 0,kind+' cloth (the banner, its trim and its crest are one mesh)');
    const box=meshes[0].geometry.boundingBox ?? (meshes[0].geometry.computeBoundingBox(),meshes[0].geometry.boundingBox);
    assert.ok(box.min.y>=-1e-6,kind+' sits on the ground');
    assert.ok(box.max.y>0.9 && box.max.y<6,kind+' is '+box.max.y.toFixed(2)+' m tall');
    // The same kind twice shares geometry and material (no new batch for a second burrow).
    const again=makeProp(kind,0), second=[]; again.traverse(o=>{ if (o.isMesh) second.push(o); });
    assert.equal(second[0].geometry,meshes[0].geometry); assert.equal(second[0].material,meshes[0].material);
  }
  // The four banners differ only in colour: same triangle count.
  const counts=['N','E','W','S'].map(id=>{ let n=0; makeProp('burrowFlag'+id,0).traverse(o=>{ if (o.isMesh) n+=o.geometry.attributes.position.count; }); return n; });
  assert.equal(new Set(counts).size,1);
});

test('the camera tour of a level-up rests on the burrow first, then sweeps the lanes within the same seconds',()=>{
  const map=MAP, rs=routes(MAP), cam=new CameraFollow(map,rs);
  cam.resize(960,640);
  const mouth=map.burrows.find(b=>b.pathId==='E'), state={hero:{x:0,z:0,moving:false,speed:0,casting:false},enemies:[],chapter:9,mode:'story',phase:'chapterIntro',bosses:[],barn:map.barn};
  const feel={level:0};
  cam.overview=true;
  cam.open([],{paths:['N','E','W','S'],seconds:5},{x:mouth.x,z:mouth.z,seconds:1.5});
  assert.equal(cam.hold.seconds,1.5);
  cam.update(state,0.001,feel); cam.snap=false;
  const frame=cam.frame, open=[];
  // Over the hold the view point comes toward the mouth, far from the clearing's frame, and the camera comes closer.
  for (let t=0;t<5;t+=0.25) { cam.update(state,0.25,feel); open.push({t,x:cam.point.x,z:cam.point.z,distance:cam.distance}); }
  const nearest=Math.min(...open.filter(p=>p.t<=1.5).map(p=>Math.hypot(p.x-mouth.x,p.z-mouth.z)));
  assert.ok(nearest<Math.hypot(frame.x-mouth.x,frame.z-mouth.z)*0.5,'the camera comes to the mouth: '+nearest.toFixed(1));
  assert.ok(Math.min(...open.filter(p=>p.t<=1.5).map(p=>p.distance))<frame.distance,'and closer to the ground');
  assert.equal(cam.tour,null,'the tour ends within its seconds');
  // Without a hold the tour is the old sweep.
  cam.open([],{paths:['N'],seconds:3});
  assert.equal(cam.hold,null);
});
