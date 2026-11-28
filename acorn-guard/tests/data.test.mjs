import test from 'node:test';
import assert from 'node:assert/strict';
import { validateData, checkCoverage, checkTuning, checkWaves } from '../tools/validate-data.mjs';
import { ENEMIES } from '../src/data/enemies.js';
import { TOWERS, TOWER_ORDER } from '../src/data/towers.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { WAVES } from '../src/data/waves.js';
import { PERKS } from '../src/data/perks.js';
import { ENEMY_INTRO, TIPS } from '../src/data/text.js';
import { MAP } from '../src/data/map.js';
import { routes, coverage } from '../src/sim/world.js';
import { ENDLESS } from '../src/data/constants.js';
import { TUNING } from '../src/data/tuning.js';

test('production map, waves, chapters, perks, copy and tuning satisfy the content validator',()=>{
  assert.deepEqual(validateData(),[]);
});
test('startD respects lane length and the opening sits upstream of the hero',()=>{
  const lane=routes(MAP).get('N'), [hx,hz]=MAP.heroStart;
  const closest=lane.segments.map(s=>{
    const along=Math.max(0,Math.min(s.end-s.start,(hx-s.x)*s.dx+(hz-s.z)*s.dz));
    return {d:s.start+along,distance:Math.hypot(hx-s.x-along*s.dx,hz-s.z-along*s.dz)};
  }).sort((a,b)=>a.distance-b.distance)[0];
  const bush=WAVES[0][0].groups.find(g=>g.startD!==undefined);
  assert.ok(bush && bush.path==='N' && bush.enemy==='mouse');
  assert.ok(bush.startD>0 && bush.startD<closest.d);
  const waves=structuredClone(WAVES), group=waves[0][1].groups[0];
  const groupLane=routes(MAP).get(group.path);
  const error='wave 2 invalid startD on '+group.path;
  for (const valid of [0,groupLane.length-10.001]) {
    group.startD=valid; assert.ok(!checkWaves(waves).includes(error));
  }
  for (const invalid of [-0.01,groupLane.length-10,groupLane.length,NaN,Infinity,null,'10']) {
    group.startD=invalid; assert.ok(checkWaves(waves).includes(error));
  }
});
test('ultCost accepts a positive number or five positive chapter costs',()=>{
  for (const ultCost of [200,[100,200,300,400,500]]) assert.deepEqual(checkTuning({...TUNING,ultCost}),[]);
  for (const ultCost of [0,Infinity,[100],[1,2,3,4,5,6],[1,2,3,4,0],[1,2,3,4,NaN],Array(5)])
    assert.deepEqual(checkTuning({...TUNING,ultCost}),['tuning ultCost']);
});
test('speedMul is optional and accepts five positive chapter speeds',()=>{
  const tuning={...TUNING};
  delete tuning.speedMul;
  assert.deepEqual(checkTuning(tuning),[]);
  assert.deepEqual(checkTuning({...tuning,speedMul:[1,1.1,1.2,1.3,1.4]}),[]);
  for (const speedMul of [1.15,null,[1,2,3,4],Array(5),[1,1,0,1,1],[1,1,1,Infinity,1]])
    assert.deepEqual(checkTuning({...tuning,speedMul}),['tuning speedMul']);
});
test('story chapter multipliers produce finite, ordered spawn schedules',()=>{
  for (const key of ['countMul','coinMul','chapterHpMul','bossHpMul','intervalMul']) {
    const values=TUNING[key];
    if (key==='intervalMul' && values===undefined) continue;
    assert.equal(values.length,5,key);
    for (const value of values) assert.ok(Number.isFinite(value) && value>0,key+' '+value);
  }
  WAVES.forEach((chapter,i)=>chapter.forEach((wave,w)=>{
    for (const g of wave.groups) {
      const fixed=ENEMIES[g.enemy].boss || (i===0 && w===0 && g.startD!==undefined);
      const count=fixed?g.count:Math.max(1,Math.round(g.count*TUNING.countMul[i]));
      const interval=g.interval*(TUNING.intervalMul?.[i]??1);
      const last=g.delay+(count-1)*interval;
      const label='chapter '+(i+1)+' wave '+(w+1)+' '+g.enemy;
      assert.ok(Number.isSafeInteger(count) && count>0,label);
      assert.ok(Number.isFinite(last) && g.delay>=0 && (count===1?last===g.delay:last>g.delay),label);
    }
  }));
});
test('all authored enemy and family references resolve to the production catalogs',()=>{
  function enemy(id,where) { assert.ok(Object.hasOwn(ENEMIES,id),where+' references '+id); }
  function tower(id,where) { assert.ok(Object.hasOwn(TOWERS,id),where+' references '+id); }
  assert.deepEqual([...TOWER_ORDER].sort(),Object.keys(TOWERS).sort());
  for (const ch of CHAPTERS) {
    enemy(ch.boss,'chapter '+ch.id);
    for (const id of ch.newEnemies) enemy(id,ch.name);
    for (const id of ch.unlock) tower(id,ch.name);
  }
  for (const [i,wave] of WAVES.flat().entries()) for (const g of wave.groups) enemy(g.enemy,'wave '+(i+1));
  for (const id of ENDLESS.bosses) enemy(id,'boss rotation');
  assert.deepEqual(Object.keys(ENEMY_INTRO).sort(),[...Object.keys(ENEMIES),'elite'].sort());
  for (const [id,e] of Object.entries(ENEMIES)) if (e.ability.summon) enemy(e.ability.summon,id);
  function effect(e,id) {
    if (e.kind==='towerStat' && e.family!=='all') tower(e.family,id);
    if (e.kind==='multi') e.effects.forEach(child=>effect(child,id));
  }
  for (const p of PERKS) {
    p.tags.forEach(id=>tower(id,p.id));
    effect(p.effect,p.id);
  }
});

test('S6 covers the south lane and the validator rejects unreachable plots and ineffective Lv1 ranges',()=>{
  const plot=MAP.plots.find(p=>p.id==='S6'), south=routes(MAP).get('S');
  assert.ok(coverage(south,plot.x,plot.z,TOWERS.shroom.levels[0].range+0.5)>=2);
  const oldMap=structuredClone(MAP);
  Object.assign(oldMap.plots.find(p=>p.id==='S6'),{x:MAP.bounds.maxX-2,z:MAP.bounds.maxZ-2});
  assert.ok(checkCoverage(oldMap).includes('plot S6 has no lane in reach'));
  delete oldMap.plots.find(p=>p.id==='W6').antiAir;
  assert.ok(checkCoverage(oldMap).includes('plot W6 has no lane in reach'));
  const narrow=structuredClone(TOWERS.fountain);
  narrow.levels[0].range=2; // Even with a body radius, this falls inside the minimum plot clearance.
  const open=MAP.plots.filter(p=>p.chapter<=narrow.unlockChapter).length;
  assert.deepEqual(checkCoverage(MAP,{fountain:narrow}),['fountain Lv1 covers 2 m of lane from 0/'+open+' open plots']);
});
test('lantern, fountain and shroom keep usable reach through all five levels of both branches',()=>{
  for (const [family,stat] of [['lantern','detect'],['fountain','range'],['shroom','range']]) {
    const f=TOWERS[family];
    for (const branch of Object.values(f.branches)) {
      const levels=[...f.levels,...branch.levels];
      assert.equal(levels.length,5);
      let previous=0;
      for (const level of levels) {
        const reach=level[stat];
        assert.ok(Number.isFinite(reach) && reach>0 && reach>=previous,family+' '+branch.id);
        previous=reach;
      }
    }
  }
});
test('a Lv1 lantern can buff a neighbor from most chapter-two plots',()=>{
  const plots=MAP.plots.filter(p=>p.chapter<=2), reach=2*TOWERS.lantern.levels[0].detect;
  const covered=plots.filter(p=>plots.some(q=>q!==p && Math.hypot(p.x-q.x,p.z-q.z)<=reach));
  assert.ok(covered.length>plots.length/2);
});
test('elite introduction and tip explain the crown and its reward',()=>{
  assert.equal(ENEMY_INTRO.elite,'왕관 쓴 정예 · 네 배 튼튼해요 · 도토리도 세 배');
  assert.ok(TIPS.some(t=>t.includes('정예') && t.includes('도토리')));
});
