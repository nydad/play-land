import { readFileSync } from 'node:fs';
import { collectionMeter } from '../tools/stage-check.mjs';
import { bossTracker } from '../tools/fun-metrics.mjs';
import { stageDigest, rulesAt } from '../tools/stage-digest.mjs';
import { practiceSim } from '../src/game/practice.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { validateData, checkRoles, checkMap, checkCoverage, checkTuning, checkWaves, checkChapters, healthByRoad, pressureIndex, layoutLeaders, layoutWave, openingPlot } from '../tools/validate-data.mjs';
import { ENEMIES, bossScale } from '../src/data/enemies.js';
import { TOWERS, TOWER_ORDER, efficiencyTable } from '../src/data/towers.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { WAVES, fronts, validFrontShare } from '../src/data/waves.js';
import { PERKS } from '../src/data/perks.js';
import { ENEMY_INTRO, TIPS } from '../src/data/text.js';
// 3.4.0 texts-codex: the words of the two new families and of the unlock-all copy.
import { ENEMY_COUNTERS, LEADER_RULES, STAR_RESULT, TOWER_BOOK, starLine, wardWords, groundWords } from '../src/data/text.js';
import { SYNERGIES } from '../src/data/synergies.js';
import { ABILITIES } from '../src/data/abilities.js';
import { GROUNDED, PERK_RULE, WARD, SLOT } from '../src/data/constants.js';
import { checkPerks, checkText } from '../tools/validate-data.mjs';
import { ownedEffects } from '../src/sim/perks.js';
import { transformCue } from '../src/view/transform-cue.js';
import { framingMode, clearingFrame, FOV, PITCH } from '../src/view/framing.js';
import { MAP } from '../src/data/map.js';
import { routes, coverage } from '../src/sim/world.js';
import { ENDLESS, HIGH_GROUND, TRAP, WAVE } from '../src/data/constants.js';
import { TUNING, LAYOUT, roadFactor } from '../src/data/tuning.js';
import { AUTHORED_STAGES, STORY_STAGES, STAGE_WAVES, LATE, LIFT, LEADER_PACE, setOf, hpRatio, round } from '../src/data/late.js';
import { debutIn } from '../src/data/visitors.js';
import { chapterBrief } from '../src/ui/briefing.js';
import { TARGETS, SNAPSHOTS, measurements, lazyPass, carryPass, pressureLow, stageMinutesOf, campaignMinutes, lateBites } from '../tools/targets.mjs';

test('production map, waves, chapters, perks, copy and tuning satisfy the content validator',()=>{
  assert.deepEqual(validateData(),[]);
});
test('story animals leave their burrows and the hero starts beside the recommended opening plot',()=>{
  for (const wave of WAVES.flat()) for (const g of wave.groups) assert.equal(g.startD,undefined,g.enemy+' on '+g.path);
  const waves=structuredClone(WAVES), group=waves[0][1].groups[0];
  group.startD=10;
  assert.ok(checkWaves(waves).includes('wave 2 story startD on '+group.path));
  const opening=WAVES[0][0].groups;
  assert.ok(opening.every(g=>g.enemy==='mouse' && g.path==='N') && opening.some(g=>g.delay===0));
  // The plot with the most Lv1 lane coverage (range + body) is the first recommendation.
  const lane=routes(MAP).get('N'), first=openingPlot();
  assert.equal(first.id,'N3');
  const reach=family=>TOWERS[family].levels[0].range+0.5;
  for (const p of MAP.plots.filter(p=>p.chapter===1)) for (const family of ['sling','cannon'])
    assert.ok(coverage(lane,p.x,p.z,reach(family))<=Math.max(...['sling','cannon'].map(f=>coverage(lane,first.x,first.z,reach(f))))+1e-9,p.id);
  assert.ok(Math.hypot(MAP.heroStart[0]-first.pad[0],MAP.heroStart[1]-first.pad[1])<=4);
});
test('the validator checks every mouth anchor and the six-metre exclusion across stage boundaries',()=>{
  const map=structuredClone(MAP);
  const town=map.plots.find(p=>p.id==='N1');
  const south=map.burrows.find(b=>b.pathId==='S');
  town.x=south.x+5.99;
  town.z=south.z;
  map.burrows.find(b=>b.pathId==='N').yaw+=0.2;
  map.burrows.find(b=>b.pathId==='E').s=1;
  map.burrows.find(b=>b.pathId==='W').spawnD=1;
  south.entryPointIndex=1;
  const errors=checkMap(map);
  for (const id of ['N','E','W','S']) assert.ok(errors.includes('path '+id+' burrow'));
  assert.ok(errors.includes('plot N1 mouth clearance'));
});
test('chapter-one weasels arrive as spaced runners after their lesson',()=>{
  const runners=WAVES[0].slice(2).flatMap(w=>w.groups).filter(g=>g.enemy==='weasel');
  assert.ok(runners.length>=8 && runners.every(g=>g.minInterval>=0.8));
  const waves=structuredClone(WAVES);
  waves[0][3].groups.find(g=>g.enemy==='weasel').minInterval=-1;
  assert.ok(checkWaves(waves).some(e=>e.includes('invalid minInterval')));
});
test('ultCost accepts a positive number or one positive cost per authored stage',()=>{
  const costs=CHAPTERS.map((_,i)=>100*(i+1));
  for (const ultCost of [200,costs]) assert.deepEqual(checkTuning({...TUNING,ultCost}),[]);
  for (const ultCost of [0,Infinity,costs.slice(1),[...costs,100],costs.with(-1,0),costs.with(-1,NaN),Array(costs.length)])
    assert.deepEqual(checkTuning({...TUNING,ultCost}),['tuning ultCost']);
});
test('speedMul is optional and accepts a positive speed per stage',()=>{
  const tuning={...TUNING};
  delete tuning.speedMul;
  assert.deepEqual(checkTuning(tuning),[]);
  const speeds=CHAPTERS.map((_,i)=>1+i/10);
  assert.deepEqual(checkTuning({...tuning,speedMul:speeds}),[]);
  for (const speedMul of [1.15,null,speeds.slice(1),Array(speeds.length),speeds.with(-1,0),speeds.with(-1,Infinity)])
    assert.deepEqual(checkTuning({...tuning,speedMul}),['tuning speedMul']);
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
  // 'elite' and (v3.1.6) 'plated' are the two shared words that are not species.
  assert.deepEqual(Object.keys(ENEMY_INTRO).sort(),[...Object.keys(ENEMIES),'elite','plated'].sort());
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

// 3.5.0 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): stage 7 is the 쇠똥구리's debut, the only authored stage that names a guest,
// and the 오소리 digs at its marked spot (sim/guests.js digSpot), never on a timer of its own.
test('stage 7 introduces the 쇠똥구리 and the 오소리 has no dig timer in its row',()=>{
  assert.deepEqual(CHAPTERS[6].newEnemies,['dungBeetle']); assert.equal(debutIn(7),'dungBeetle');
  assert.equal(ENEMIES.badger.ability.dig,undefined);
});

// 3.4.0 모든 초소를 처음부터 (owner: "처음부터 초소 제한없이 다 설치할수있게 해주고").
test('every family is built from stage 1: stage 1 unlocks TOWER_ORDER, later stages unlock nothing and keep their spotlight',()=>{
  assert.deepEqual(CHAPTERS[0].unlock,TOWER_ORDER);
  for (const family of TOWER_ORDER) assert.equal(TOWERS[family].unlockChapter,1,family);
  for (const ch of CHAPTERS.slice(1)) assert.deepEqual(ch.unlock,[],'stage '+ch.id);
  // The spotlight keeps each stage's teaching beat: the towers it used to open, with the dandelion on the crows' stage and the
  // scarecrow on the first leader's roar.
  assert.deepEqual(CHAPTERS.slice(0,5).map(ch=>ch.spotlight),[['sling','cannon'],['trap','fountain'],['hive','dandelion'],['shroom'],['mirror','scarecrow']]);
  for (const ch of CHAPTERS) for (const id of ch.spotlight ?? []) assert.ok(Object.hasOwn(TOWERS,id),ch.id+' '+id);
  assert.deepEqual(CHAPTERS[0].starter,['sling','cannon']);
  assert.ok(CHAPTERS[0].starter.every(id=>CHAPTERS[0].unlock.includes(id)));
  assert.ok(CHAPTERS.slice(1).every(ch=>ch.starter===undefined));
  assert.match(CHAPTERS[0].intro,/모든 초소를 처음부터 지을 수 있어요/);
  // The validator holds the rule: a family that opens later, or a starter that is not unlocked, is reported.
  const late=CHAPTERS.map((ch,i)=>i===0 ? {...ch,unlock:ch.unlock.filter(id=>id!=='mirror')} : i===4 ? {...ch,unlock:['mirror']} : ch);
  assert.ok(checkChapters(late).includes('every tower opens in stage 1'));
  assert.ok(checkChapters(late).includes('unlock mirror in chapter 5'));
  const odd=CHAPTERS.map((ch,i)=>i===0 ? {...ch,starter:['sling','owl']} : ch);
  assert.ok(checkChapters(odd).includes('starter in chapter 1'));
  assert.deepEqual(checkChapters(),[]);
});

// 3.4.0 (owner: "초소 2종류 발굴해봐"): the two new families are data like the others: Korean names and lines, appended to TOWER_ORDER
// (the old hotkeys stay), unique branch ids, the efficiency curve the spec measured, and the scarecrow's new support role 'guard'.
test('the dandelion and the scarecrow join TOWER_ORDER at the end with Korean text and the spec\'s efficiency',()=>{
  assert.deepEqual(TOWER_ORDER.slice(7),['dandelion','scarecrow']);
  assert.deepEqual(TOWER_ORDER.slice(0,7),['sling','cannon','trap','fountain','hive','shroom','mirror']);
  const hangul=/[가-힣]/;
  for (const family of ['dandelion','scarecrow']) {
    const f=TOWERS[family];
    assert.ok(hangul.test(f.name) && hangul.test(f.role),family);
    for (const b of Object.values(f.branches)) assert.ok(hangul.test(b.name) && hangul.test(b.desc),b.id);
  }
  assert.deepEqual([TOWERS.dandelion.name,TOWERS.scarecrow.name],['민들레 홀씨포','짚 허수아비']);
  assert.deepEqual(Object.values(TOWERS.dandelion.branches).map(b=>[b.id,b.name]),[['fluff','솜털 폭죽'],['seednet','홀씨 그물']]);
  assert.deepEqual(Object.values(TOWERS.scarecrow.branches).map(b=>[b.id,b.name]),[['decoy','큰 허수아비'],['chime','풍경 허수아비']]);
  const ids=Object.values(TOWERS).flatMap(f=>Object.values(f.branches).map(b=>b.id));
  assert.equal(new Set(ids).size,ids.length);
  assert.deepEqual([TOWERS.dandelion.kind,TOWERS.dandelion.air,TOWERS.dandelion.baseCost],['attack',true,140]);
  assert.deepEqual([TOWERS.scarecrow.kind,TOWERS.scarecrow.support,TOWERS.scarecrow.air,TOWERS.scarecrow.baseCost],['support','guard',true,120]);
  // The lead's decoy numbers: cover 3 at Lv4/Lv5, Lv5's restraw 10.7 after the standoff cap gate (roles.test; WARD.minStraw, the
  // floor under every scarecrow); 3.4.0 review: Lv4 11 and the chime's Lv4 11.5, so each paid level stands up sooner than the one
  // before (12 at Lv3). Guard and ring are not stretched by RANGE_SCALE.
  assert.deepEqual(TOWERS.scarecrow.branches.A.levels.map(b=>[b.restraw,b.cover,b.guard]),[[11,3,7.5],[10.7,3,8.5]]);
  assert.deepEqual(TOWERS.scarecrow.branches.B.levels.map(b=>b.restraw),[11.5,11]);
  assert.equal(TOWERS.scarecrow.branches.A.levels[1].restraw,WARD.minStraw);
  assert.deepEqual(TOWERS.scarecrow.branches.B.levels.map(b=>[b.ring,b.dig]),[[6,2.5],[7,3]]);
  assert.deepEqual(TOWERS.dandelion.branches.B.levels.map(b=>b.ground),[1.5,2]);
  const ratios=family=>efficiencyTable(family).map(r=>Math.round(r.ratio*100)/100);
  assert.deepEqual(ratios('dandelion'),[1,1.06,1.1,1.24,1.31,1.07,1.08]);
  assert.deepEqual(ratios('scarecrow'),[1,1.09,1.14,1.05,1.11,1.1,1.21]);
  // checkRoles takes a support that slows or guards, and nothing else.
  assert.deepEqual(checkRoles(),[]);
  assert.deepEqual(checkRoles({scarecrow:{...TOWERS.scarecrow,support:'heal'}}),['roles of scarecrow']);
  assert.deepEqual(checkRoles({dandelion:{...TOWERS.dandelion,support:'guard'}}),['roles of dandelion']);
});

// 3.4.0 texts-codex: every new line a player reads about the dandelion and the scarecrow is Korean without emoji, and the lines that carry
// a number take it from the data (the seed net's ground time, the re-grounding immunity, the rattle's mark), so tuning never leaves them behind.
test('the dandelion\'s and the scarecrow\'s words are Korean, emoji-free and built from the numbers',()=>{
  const korean=text=>typeof text==='string' && /[가-힣]/.test(text) && !/\p{Extended_Pictographic}/u.test(text);
  const fresh=SYNERGIES.filter(syn=>['drop','ward'].includes(syn.id)), cards=PERKS.filter(p=>['puffWide','strawQuick'].includes(p.id));
  assert.deepEqual(fresh.map(syn=>[syn.id,syn.name,syn.towers[0]]),[['drop','추락','dandelion'],['ward','허수아비 지킴','scarecrow']]);
  const lines=[
    ...['dandelion','scarecrow'].flatMap(family=>{
      const f=TOWERS[family];
      return [f.name,f.role,TOWER_BOOK[family],...Object.values(f.branches).flatMap(b=>[b.name,b.desc])];
    }),
    ...['fluff','seednet','decoy','chime'].flatMap(id=>[ABILITIES[id].name,...ABILITIES[id].text]),
    ...fresh.flatMap(syn=>[syn.name,syn.text]), ...cards.flatMap(p=>[p.name,p.desc]),
    ...TIPS.filter(tip=>/민들레|홀씨|허수아비/.test(tip)), STAR_RESULT.fluffRadius, STAR_RESULT.strawCover,
    starLine({fluffRadius:0.3,strawCover:1}), LEADER_RULES.briefing(), CHAPTERS[0].intro,
    ...wardWords(TOWERS.scarecrow.levels[0]), ...wardWords(TOWERS.scarecrow.levels[0],3.2), groundWords(TOWERS.dandelion.branches.B.levels[0]),
  ];
  for (const line of lines) assert.ok(korean(line),line);
  assert.equal(TIPS.filter(tip=>/민들레|홀씨|허수아비/.test(tip)).length,4);
  // 추락: the seed net's Lv4-Lv5 ground seconds and GROUNDED.immune. 허수아비 지킴: PERK_RULE.markTime and the rattle's lowest and highest mark.
  const [drop,ward]=fresh.map(syn=>syn.text), grounds=TOWERS.dandelion.branches.B.levels.map(b=>b.ground);
  assert.ok(drop.includes(grounds[0]+'~'+grounds[1]+'초') && drop.includes(GROUNDED.immune+'초 동안 떨어지지 않아요'),drop);
  const scarecrow=TOWERS.scarecrow, scares=[...scarecrow.levels,...Object.values(scarecrow.branches).flatMap(b=>b.levels)].map(b=>Math.round(b.scare*100));
  assert.ok(ward.includes(PERK_RULE.markTime+'초 동안 '+Math.min(...scares)+'~'+Math.max(...scares)+'% 더 아파요'),ward);
  assert.ok(TOWER_BOOK.scarecrow.includes(PERK_RULE.markTime+'초 동안'));
  // The tower panel's words read the model's numbers: a standing Lv1 keeps 2 towers within 5.5 m and lies 16 s; a fallen one counts down.
  const lv1=scarecrow.levels[0];
  assert.deepEqual(wardWords(lv1),['곁 '+lv1.guard+'m 안의 초소 '+lv1.cover+'곳을 지켜요','쓰러지면 '+lv1.restraw+'초 뒤 일어나요','놀란 적이 받는 피해 +'+Math.round(lv1.scare*100)+'%']);
  assert.match(wardWords(scarecrow.branches.A.levels[0])[2],/속은 대장이 받는 피해 \+20%/);
  assert.match(wardWords(scarecrow.branches.B.levels[0])[2],/풍경 6m 안 멈춘 초소를 깨워요/);
  assert.deepEqual(wardWords(lv1,3.2),['쓰러졌어요 · 4초 뒤 일어나요','수비대장이 곁에 가면 바로 일어나요']);
  assert.equal(groundWords(TOWERS.dandelion.branches.B.levels[1]),'홀씨에 걸린 새는 2초 동안 땅에 내려와요');
  // The scarecrow's star trait and its card are told apart (짚 울타리 / 빠른 짚단), and the card says where its 20% stops (WARD.minStraw).
  assert.notEqual(STAR_RESULT.strawCover,cards.find(p=>p.id==='strawQuick').name);
  assert.ok(cards.find(p=>p.id==='strawQuick').desc.includes('가장 빨라도 '+WARD.minStraw+'초'));
  assert.deepEqual(checkText(),[]);
});

// 3.4.0 큰 홀씨 / 빠른 짚단: one common card per new family, in the validator's roster; the restraw card is a gain (a mul under 1 on a time).
test('the dandelion and the scarecrow have a card each, and the restraw card reads as a gain',()=>{
  const puff=PERKS.find(p=>p.id==='puffWide'), straw=PERKS.find(p=>p.id==='strawQuick');
  assert.deepEqual([puff.rarity,puff.max,puff.tags,puff.effect],['common',3,['dandelion'],{kind:'towerStat',family:'dandelion',stat:'splash',mul:1.2}]);
  assert.deepEqual([straw.rarity,straw.max,straw.tags,straw.effect],['common',3,['scarecrow'],{kind:'towerStat',family:'scarecrow',stat:'restraw',mul:0.8}]);
  assert.deepEqual(checkPerks(),[]);
  const [wide,quick]=ownedEffects([{id:'puffWide',stacks:2},{id:'strawQuick',stacks:1}],PERKS);
  assert.equal(wide.summary,'민들레 폭발 반지름 +40%');
  assert.equal(quick.summary,'허수아비 쓰러져 있는 시간 −20%');
  assert.ok(!quick.effects[0].down,'a shorter fall is the card\'s gain');
});

// 3.4.0: the counter the briefing and the resist notice name is the first unlocked family. The dandelion leads on the bat flock and
// follows on the other flyers; the scarecrow follows every tower-stopping leader's damage answer, never first.
test('the counters name the dandelion first on bats and add the scarecrow after the damage answer of each stopping leader',()=>{
  assert.equal(ENEMY_COUNTERS.bat[0],'dandelion');
  for (const id of ['crow','butterfly','owl','crowking']) assert.ok(ENEMY_COUNTERS[id].includes('dandelion') && ENEMY_COUNTERS[id][0]!=='dandelion',id);
  // 3.9.0 꽃밭: the 꽃사마귀 여왕 stops towers too.
  const stoppers=['boar','moleking','bear','frostfox','hedgeking','antking','kingbeetle','crowking','owl','mantis'];
  for (const id of stoppers) assert.ok(ENEMY_COUNTERS[id].indexOf('scarecrow')>0 && TOWERS[ENEMY_COUNTERS[id][0]].kind==='attack',id);
  for (const [id,list] of Object.entries(ENEMY_COUNTERS)) if (!stoppers.includes(id)) assert.ok(!list.includes('scarecrow'),id);
});

test('S2 covers the south lane and the validator rejects unreachable plots and ineffective Lv1 ranges',()=>{
  const plot=MAP.plots.find(p=>p.id==='S2'), south=routes(MAP).get('S');
  assert.ok(coverage(south,plot.x,plot.z,TOWERS.shroom.levels[0].range+0.5)>=2);
  const oldMap=structuredClone(MAP);
  Object.assign(oldMap.plots.find(p=>p.id==='S2'),{x:MAP.bounds.maxX+10,z:MAP.bounds.maxZ+10});
  assert.ok(checkCoverage(oldMap).includes('plot S2 has no lane in reach'));
  // v2.1: high ground sits between roads and must watch two of them with a boosted sniper.
  Object.assign(oldMap.plots.find(p=>p.id==='H1'),{x:MAP.bounds.maxX+10,z:MAP.bounds.minZ-10});
  assert.ok(checkCoverage(oldMap).includes('high plot H1 watches 0 roads'));
  Object.assign(oldMap.plots.find(p=>p.id==='H3'),{x:-6,z:-18});
  assert.ok(checkMap(oldMap).includes('plot H3 outside roadside band'));
  const narrow=structuredClone(TOWERS.fountain);
  narrow.levels[0].range=2; // Even with a body radius, this falls inside the minimum plot clearance.
  const open=MAP.plots.filter(p=>p.chapter<=narrow.unlockChapter).length;
  assert.deepEqual(checkCoverage(MAP,{fountain:narrow}),['fountain Lv1 covers 2 m of lane from 0/'+open+' open plots']);
});
test('trap, fountain and shroom keep usable reach through all five levels of both branches',()=>{
  for (const [family,stat] of [['trap','range'],['fountain','range'],['shroom','range']]) {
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
test('v2.1: every plot whose Lv1 leaf trap reaches a road has room for its whole stock',()=>{
  // Trap spots are the road points k × TRAP.spacing inside the tower's reach (sim/combat.js spotsFor).
  const lanes=routes(MAP), base=TOWERS.trap.levels[0], roads=MAP.paths.filter(p=>!p.air);
  const spots=(p,reach)=>{
    const seen=new Set();
    for (const road of roads) {
      const route=lanes.get(road.id);
      for (const g of route.segments) {
        for (let k=Math.ceil((route.length-g.end)/TRAP.spacing); k*TRAP.spacing<=route.length-g.start+1e-9; k++) {
          const d=route.length-k*TRAP.spacing-g.start;
          const x=g.x+g.dx*d, z=g.z+g.dz*d;
          if (Math.hypot(p.x-x,p.z-z)<=reach) seen.add(x.toFixed(6)+','+z.toFixed(6));
        }
      }
    }
    return seen.size;
  };
  let checked=0;
  for (const p of MAP.plots) {
    const reach=base.range*(p.high ? HIGH_GROUND.range : 1);
    if (!roads.some(road=>coverage(lanes.get(road.id),p.x,p.z,reach+0.5)>=2)) continue;
    checked++;
    assert.ok(spots(p,reach)>=base.traps,p.id+' has '+spots(p,reach)+' spots');
  }
  assert.ok(checked>=MAP.plots.length-4,'only '+checked+' plots reach a road');
});
test('elite introduction and tip explain the crown and its reward',()=>{
  assert.equal(ENEMY_INTRO.elite,'왕관 쓴 정예 · 네 배 튼튼하고 더 세게 물어요 · 도토리도 세 배');
  assert.ok(TIPS.some(t=>t.includes('정예') && t.includes('도토리')));
});

test('stage overview fits every open clearing, mouth and six-metre canopy on both phone orientations',()=>{
  const tan=Math.tan(FOV*Math.PI/360);
  for (const [width,height,distances] of [[390,844,[123,190,211,211,215]],[844,390,[89,89,95,100,100]],[740,360,[89,89,95,100,100]]]) {
    const aspect=width/height;
    for (const {id} of CHAPTERS) {
      const frame=clearingFrame(MAP.regions,id,aspect);
      assert.equal(frame.distance,distances[Math.min(id,distances.length)-1]);
      if (id===1) assert.deepEqual([frame.x,frame.z],[-4.75,-12.5]);
      if (id===5) assert.deepEqual([frame.x,frame.z],[0.5,-10]);
      const fits=(x,y,z)=>{
        const dz=z-frame.z, depth=frame.distance-dz*Math.cos(PITCH)-y*Math.sin(PITCH);
        assert.ok(Math.abs(x-frame.x)/depth<=tan*aspect*.88);
        assert.ok(Math.abs(y*Math.cos(PITCH)-dz*Math.sin(PITCH))/depth<=tan*.68);
      };
      for (const {rect,chapter} of MAP.regions) if (chapter<=id)
        for (const x of [rect[0],rect[2]]) for (const z of [rect[1],rect[3]]) for (const y of [0,6]) fits(x,y,z);
      for (const b of MAP.burrows) if (b.chapter<=id) fits(b.x,3,b.z);
      for (const p of MAP.plots.filter(p=>p.chapter<=id)) fits(p.x,2.2,p.z);
    }
  }
});


// The pressure rule of validate-data checkPressure, without its snapshot replays (the content validator test runs those): no recorded stage
// is low against the one before it, and a stage whose animals lose 90% of their health is.
test('pressure validator rejects flat exposure-adjusted health even with six waves and every road',()=>{
  const low=indices=>indices.flatMap((index,i)=>SNAPSHOTS[i] && pressureLow(i+1,index,indices[i-1],indices[AUTHORED_STAGES]) ? [i+1] : []);
  assert.deepEqual(low(pressureIndex()),[]);
  const weaker={...TUNING,chapterHpMul:[...TUNING.chapterHpMul],bossHpMul:[...TUNING.bossHpMul]};
  weaker.chapterHpMul[6]*=0.1;
  weaker.bossHpMul[6]*=0.1;
  assert.deepEqual(low(pressureIndex(WAVES,weaker)),[7]);
  const waves=structuredClone(WAVES);
  for(const g of waves[3][1].groups) g.path='N';
  assert.ok(checkWaves(waves).some(msg=>msg.includes('front HP share')));
});

test('stages 9–20 rise by one rule over the wave sets of stages 5–8 and end with the bear',()=>{
  assert.equal(CHAPTERS.length,STORY_STAGES); assert.equal(WAVES.length,STORY_STAGES);
  // The curve is the layout's (3.1.8) numbers; the live ones are those times the stage's balance lift (late.js LIFT, 3.1.9).
  const start=stage=>WAVE.growth**(STAGE_WAVES*(stage-1))*LAYOUT.chapterHpMul[stage-1];   // animal HP multiplier at a stage's first wave
  // The finale's leaders are the stage's own (LATE.leaders): the wave set's animals are the others.
  const kinds=(w,j)=>new Set(w.groups.map(g=>g.enemy).filter(e=>e!=='glider' && !(j===STAGE_WAVES-1 && ENEMIES[e].boss)));
  // Head count in ants: a 전투개미 squad takes the place of the ants of equal health (6.4 each), so a wave's budget holds as the share rises.
  const antsPerSoldier=ENEMIES.soldierAnt.hp/ENEMIES.ant.hp;
  const total=w=>w.groups.reduce((n,g)=>n+g.count*(g.enemy==='soldierAnt'?antsPerSoldier:1),0);
  assert.deepEqual([9,10,11,12,13,14,15,16,17,18,19,20].map(setOf),[5,6,7,5,6,7,5,6,7,5,6,8]);
  for (let stage=AUTHORED_STAGES+1;stage<=STORY_STAGES;stage++) {
    const set=setOf(stage), ch=CHAPTERS[stage-1], i=stage-1;
    // HP: 1 + hpStep·d + hpCurve·d² times stage 8's start (the multipliers keep four digits); pace +1.2% of stage 8's a stage.
    assert.ok(Math.abs(start(stage)/start(AUTHORED_STAGES)/hpRatio(stage)-1)<1e-3,'HP rise at stage '+stage);
    assert.ok(hpRatio(stage)>hpRatio(stage-1),'HP only rises');
    assert.equal(TUNING.chapterHpMul[i],round(LAYOUT.chapterHpMul[i]*(LIFT.animals[stage]??1)),'live health = layout x lift, stage '+stage);
    // (the pace the rule gives, before the stage's balance lift: late.js LIFT.speed)
    assert.ok(Math.abs((TUNING.speedMul[i]/(LIFT.speed[stage]??1))/(TUNING.speedMul[AUTHORED_STAGES-1]/(LIFT.speed[AUTHORED_STAGES]??1))-(1+LATE.speedRise*(stage-AUTHORED_STAGES)))<2e-3);
    for (const key of ['tempo','coinMul','countMul','intervalMul','ultCost']) assert.equal(TUNING[key][i],TUNING[key][AUTHORED_STAGES-1],key);
    // Every stage keeps the boss count of its wave set and names its own leaders (3.1.7: LATE.leaders, the new table below); only the last one is the bear's.
    assert.deepEqual(ch.bosses,LATE.leaders[stage] ?? CHAPTERS[set-1].bosses); assert.equal(ch.bosses.length,CHAPTERS[set-1].bosses.length); assert.equal(ch.boss,ch.bosses[0]);
    assert.deepEqual(WAVES[i].at(-1).groups.filter(g=>ENEMIES[g.enemy].boss).map(g=>g.enemy),ch.bosses);
    assert.equal(ch.bosses.includes('bear'),stage===STORY_STAGES);
    assert.equal(ch.weather,'snow'); assert.deepEqual(ch.unlock,[]); assert.deepEqual(ch.newPaths,[]); assert.deepEqual(ch.newEnemies,debutIn(stage) ? [debutIn(stage)] : []);
    assert.equal(ch.gift,LATE.giftBase+LATE.giftStep*(stage-AUTHORED_STAGES));
    assert.ok(ch.name.length>=4 && ch.intro.length>10 && ch.clear.length>10);
    // The wave set's animals all come back (the winter shell trade may add snails), with more gliders and head count as stages rise.
    WAVES[i].forEach((w,j)=>{
      for (const kind of kinds(WAVES[set-1][j],j)) assert.ok(kinds(w,j).has(kind),'stage '+stage+' wave '+(j+1)+' keeps the '+kind);
      // Four mouths' ground and air escorts; the later burrow levels add crowned guards (finale from stage 9, every wave but the first from 17).
      assert.equal(w.groups.filter(g=>g.escort && !g.guard).length,8);
    });
    // The same wave set one stage earlier (stage 20 plays stage 8's set, not the three-leader set of stage 17): the head count only grows.
    let earlier=stage-1;
    while (earlier>0 && setOf(earlier)!==set) earlier--;
    if (earlier>=AUTHORED_STAGES) WAVES[i].forEach((w,j)=>assert.ok(total(w)>total(WAVES[earlier-1][j]),'head count of stage '+stage+' wave '+(j+1)));
  }
  assert.equal(new Set(CHAPTERS.map(ch=>ch.name)).size,STORY_STAGES);
  assert.deepEqual(CHAPTERS.at(-1).bosses,['bear']);
  // The last stage ends the run with the bear's own words and the festival; stage 8 now only sends the bear away.
  assert.notEqual(CHAPTERS[AUTHORED_STAGES-1].clear,CHAPTERS.at(-1).clear);
  assert.equal(CHAPTERS[AUTHORED_STAGES-1].boss,'bear');
});

// 3.1.9: waves.js lays a wave out from LAYOUT, the 3.1.8 numbers, so the balance lifts (late.js LIFT, LATE.leaderWeight) move health and no group.
test('the wave layout is made from the 3.1.8 tuning numbers and the balance lifts only multiply the live ones',()=>{
  assert.deepEqual(LAYOUT.chapterHpMul.slice(0,AUTHORED_STAGES),[7,9.95,4.81,7.3,4.65,6.2,4.54,6.3]);
  assert.deepEqual(LAYOUT.bossHpMul.slice(0,AUTHORED_STAGES),[16,24,11.25,0.8,180,5,72.8,3.2]);
  assert.deepEqual(LAYOUT.returnBossHp.slice(0,AUTHORED_STAGES),[1,1.8,28,40,1.4,52,6.76,46]);
  for (let stage=1;stage<=STORY_STAGES;stage++) {
    const i=stage-1;
    // 3.2.0: every leader's health is LIFT.leaderHp (half) of the layout's, finale and visiting alike, on top of the stage's own lift.
    assert.equal(TUNING.bossHpMul[i],round(LAYOUT.bossHpMul[i]*(LIFT.finale[stage]??1)*LIFT.leaderHp),'finale stage '+stage);
    assert.equal(TUNING.returnBossHp[i],round(LAYOUT.returnBossHp[i]*(LIFT.visiting[stage]??1)*LIFT.leaderHp),'visiting stage '+stage);
  }
  // (LIFT.leaderHp, 3.2.0, is a number for every stage: Object.entries of it is empty.) The slots may run higher: they lift a leader that was a decoration
  // (2% of its finale) to its seat (up to 60%), 24 times at most.
  for (const [name,table] of Object.entries(LIFT)) for (const [stage,value] of Object.entries(table)) {
    assert.ok(stage>=1 && stage<=STORY_STAGES,'lift stage '+stage);
    for (const x of [value].flat()) assert.ok(x>0.1 && x<(name==='slots' ? 30 : 12),'a lift is a multiplier: stage '+stage);
  }
  for (const table of [LIFT.slots,LIFT.pace]) for (const [stage,lifts] of Object.entries(table)) assert.equal(lifts.length,CHAPTERS[stage-1].bosses.length,'one lift per leader in stage '+stage);
});

// 3.1.7 the late finales (docs/CONTENT-3.2.md section 6): stages 9-19 swap in the four new leaders, slot for slot, and keep each wave set's roads.
test('the late finales name the new leaders in the spec table, keep the wave set\'s boss count and roads, and debut each leader once',()=>{
  const spec={9:['antking','boar'],10:['owl','kingbeetle'],11:['frostfox','moleking','crowking'],12:['hedgeking','antking'],13:['owl','hedgeking'],
    14:['boar','antking','crowking'],15:['frostfox','moleking'],16:['owl','kingbeetle'],17:['antking','hedgeking','frostfox'],18:['frostfox','boar'],
    19:['owl','antking'],20:['bear']};
  const road=g=>g.path, flyingFirst=new Set([10,13,16,19]);
  const debut={};
  for (const [stage,lineup] of Object.entries(spec)) {
    const n=Number(stage), ch=CHAPTERS[n-1], own=CHAPTERS[setOf(n)-1], groups=WAVES[n-1].at(-1).groups.filter(g=>ENEMIES[g.enemy].boss);
    assert.deepEqual(ch.bosses,lineup,'stage '+n); assert.deepEqual(groups.map(g=>g.enemy),lineup,'stage '+n+' wave 6');
    assert.equal(new Set(lineup).size,lineup.length,'a leader once per stage');
    // The roads and start gaps are the wave set's: only the animals change.
    assert.deepEqual(groups.map(road),WAVES[setOf(n)-1].at(-1).groups.filter(g=>ENEMIES[g.enemy].boss).map(road),'stage '+n+' roads');
    assert.equal(lineup.length,own.bosses.length);
    assert.equal(ENEMIES[lineup[0]].traits.includes('flying'),flyingFirst.has(n),'the owl is the flying slot of set 6 (stage '+n+')');
    for (const id of lineup) debut[id]??=n;
  }
  assert.deepEqual([debut.antking,debut.owl,debut.frostfox,debut.hedgeking],[9,10,11,12]);
  // Set 5 (9, 12, 15, 18), set 6 (10, 13, 16, 19) and set 7 (11, 14, 17) play a different lineup every time they come round (the spec repeats
  // owl + king beetle once, in 10 and 16, two rounds apart), and every late stage has at least one of the four new leaders.
  for (const set of [[9,12,15,18],[10,13,16,19],[11,14,17]]) set.slice(1).forEach((n,k)=>assert.notEqual(spec[n].join(),spec[set[k]].join(),'repeat '+n));
  for (let n=9;n<=19;n++) assert.ok(spec[n].some(id=>['antking','frostfox','owl','hedgeking'].includes(id)),'stage '+n);
  // A new leader's health is the slot's: base health x tuning weight x the stage's boss multiplier equals the leader it replaces (so no front share moves).
  for (const n of [9,10,11,12,13,14,15,16,17,18,19]) {
    // (the layout's table: LATE.leaderWeight and LIFT.slots move the live weights after the layout copy, the next assertion)
    const set=setOf(n), own=CHAPTERS[set-1].bosses, weights=LAYOUT.finaleHpByBoss[n];
    spec[n].forEach((id,k)=>{
      const was=ENEMIES[own[k]].hp*(LAYOUT.finaleHpByBoss[set]?.[own[k]] ?? LATE.finaleLift[set]?.[own[k]] ?? 1);
      assert.ok(Math.abs(ENEMIES[id].hp*weights[id]/was-1)<1e-6,'stage '+n+' slot '+k+' '+id);
      const lifted=weights[id]*(LATE.leaderWeight[id] ?? 1)*(LIFT.slots[n]?.[k] ?? 1);
      assert.ok(Math.abs((TUNING.finaleHpByBoss[n]?.[id] ?? 1)/lifted-1)<1e-6,'live weight of '+id+' in stage '+n);
    });
  }
  // Each new leader has its text, its disable colour, a rig and a place in the endless rotation.
  for (const id of ['antking','frostfox','owl','hedgeking']) {
    assert.ok(ENEMIES[id].boss && ENEMY_INTRO[id] && ENEMIES[id].counter && ENDLESS.bosses.includes(id),id);
  }
});

test('a late stage names how much tougher its animals are than stage 8',()=>{
  assert.equal(chapterBrief(8).lateLine,'');
  const line=stage=>'동물이 스테이지 8보다 '+(Math.round(hpRatio(stage)*10)/10)+'배 튼튼하고 '+Math.round(LATE.speedRise*(stage-AUTHORED_STAGES)*100)+'% 빨라요.';
  assert.equal(chapterBrief(9).lateLine,line(9));
  assert.equal(chapterBrief(20).lateLine,'동물이 스테이지 8보다 '+hpRatio(20).toFixed(1)+'배 튼튼하고 14% 빨라요.');
});

test('recorded normal snapshots clear the density, barn, duration and midgame packet checks',()=>{
  assert.equal(SNAPSHOTS.length,CHAPTERS.length);
  const within=(value,[min,max])=>value>=min && value<=max;
  // Stages 9-20 have no recorded snapshot until the final simulation pass of 3.0.9 (targets.mjs).
  for (const [i,sample] of SNAPSHOTS.entries()) {
    if (!sample) { assert.ok(i>=AUTHORED_STAGES); continue; }
    assert.ok(sample.killsMin>=TARGETS[i].killsMin && sample.peak<=WAVE.fieldLimit);
    assert.ok(within(sample.barn,TARGETS[i].barn) && within(sample.minutes,stageMinutesOf(i+1)));
    if (i>=2 && i<=5) assert.ok(sample.packetWindows>0 && sample.quietWindows>0);
  }
  assert.ok(within(SNAPSHOTS.slice(0,AUTHORED_STAGES).reduce((sum,s)=>sum+s.minutes,0),campaignMinutes));
  // The late curve (targets.mjs lateBites): the normal bot is untouched in at most three of the twelve late stages, and the mean barn is at most 80.
  assert.ok(SNAPSHOTS.slice(AUTHORED_STAGES).every(Boolean));
  assert.ok(lateBites(SNAPSHOTS.slice(AUTHORED_STAGES).map(s=>s.barn)).ok,'late stages bite');
});

test('lazy stage one needs 30 barn and both real lazy handoffs cost at least 60 barn',()=>{
  assert.equal(lazyPass(1,{cleared:false,barn:30}),false);
  assert.equal(lazyPass(1,{cleared:true,barn:29.9}),false);
  assert.equal(lazyPass(1,{cleared:true,barn:30}),true);
  assert.equal(carryPass({cleared:true,barn:40.1}),false);
  assert.equal(carryPass({cleared:true,barn:40}),true);
  for (const r of measurements.filter(r=>r.stage===2 || r.stage===3)) {
    const previous=measurements.find(p=>p.stage===r.stage-1 && p.seed===r.seed).lazy;
    assert.ok(previous.cleared && previous.nextInputHash);
    assert.equal(r.carry.inputHash,previous.nextInputHash);
    assert.equal(r.carry.openingIncome,previous.closedIncome);
    assert.ok(carryPass(r.carry));
  }
});

test('a boss interrupts either camera selection and returns to the selected view',()=>{
  const s={phase:'wave',hero:{}},feel={level:0};
  for(const overview of [true,false]) {
    const rig={overview,bossTime:1};
    assert.equal(framingMode(s,rig,feel),'boss');
    rig.bossTime=0;
    assert.equal(framingMode(s,rig,feel),overview?'overview':'follow');
  }
  assert.equal(framingMode({...s,phase:'victory'},{bossTime:1,overview:true},feel),'victory');
});

test('twenty transformations use stationary reduced-motion marks or at most three live bursts',()=>{
  const marks=[],stars=[],rings=[];
  const fx={transient:(...v)=>marks.push(v),sparkles:(...v)=>stars.push(v),ring:(...v)=>rings.push(v)};
  const expires=new Float64Array(3);
  for(let i=0;i<20;i++) transformCue(fx,i,1,true,i/100,expires);
  assert.equal(marks.length,20);
  assert.ok(marks.every(v=>v[0]==='marker'));
  assert.equal(rings.length+stars.length,0);
  for(let i=0;i<20;i++) transformCue(fx,i,1,false,i/100,expires);
  assert.deepEqual([stars.length,rings.length],[3,3]);
  transformCue(fx,0,0,false,0.65,expires);
  assert.deepEqual([stars.length,rings.length],[4,4]);
});

// What the snapshot gate's "inputs changed" compares (validate-data checkPressure): a retimed stage, an authored wave and an opening board each
// move a stage's digest; the late bite multipliers move it in the late stages only.
test('the stage digest binds the tuning, the waves and the opening board, and the late bite multipliers for the late stages only',()=>{
  const early=practiceSim(2,{seed:1}).save(), opened=stageDigest(2,1,early,WAVES,TUNING);
  const tuning=structuredClone(TUNING); tuning.tempo[7]*=10;
  assert.notEqual(stageDigest(2,1,early,WAVES,tuning),opened,'stage 8 retimed');
  const waves=structuredClone(WAVES); waves[0][0].groups[0].delay+=0.5;
  assert.notEqual(stageDigest(2,1,early,waves,TUNING),opened,'an authored wave moved');
  const board=structuredClone(early); board.checkpoints.wave.money++;
  assert.notEqual(stageDigest(2,1,board,WAVES,TUNING),opened,'another opening board');
  const bitten=bite=>({...LATE,bite:{...LATE.bite,...bite}});
  const late=practiceSim(9,{seed:1}).save(), hash=stageDigest(9,1,late,WAVES,TUNING);
  assert.equal(stageDigest(9,1,late,WAVES,TUNING,LATE),hash);
  assert.notEqual(stageDigest(9,1,late,WAVES,TUNING,bitten({animal:LATE.bite.animal+1})),hash);
  assert.notEqual(stageDigest(9,1,late,WAVES,TUNING,bitten({leader:{...LATE.bite.leader,boar:1}})),hash);
  // the bite never touches a stage before the late ones, whose recorded snapshots stay valid when it is retuned
  assert.equal(stageDigest(2,1,early,WAVES,TUNING,bitten({animal:LATE.bite.animal+1})),stageDigest(2,1,early,WAVES,TUNING));
});

// 3.6.0 진짜 보급 슬롯: the new slot table plays from stage SLOT.storyFrom (sim/luck.js slotRule), so a stage before it binds the slot as 3.6.0 had it
// (tiers 70/25/5, none of the new keys) and keeps its recorded digest (tools/stage-snapshots.json); from SLOT.storyFrom on the digest binds the new one.
test('the stage digest binds 3.6.0\'s slot before the new table\'s stage and the new slot from it',()=>{
  assert.equal(SLOT.storyFrom,3);
  for (const stage of [1,2]) for (const seed of [1,2]) {
    const recorded=measurements.find(r=>r.stage===stage && r.seed===seed);
    const opening=practiceSim(stage,{seed,skill:'normal',holdIntro:true,manualUpgrade:true,nearTowers:true,data:{WAVES,TUNING,jackpots:true}}).save();
    assert.equal(stageDigest(stage,seed,opening,WAVES,TUNING),recorded.inputHash,'stage '+stage+' seed '+seed+' keeps its recorded inputs');
  }
  // What each stage binds: stage 2 the slot as 3.6.0 had it (its tiers are legacyTiers, none of the new keys), stage 3 the module's SLOT.
  const NEW_KEYS=['legacyTiers','firstJackpotBy','cappedPurse','storyFrom','endlessFrom'];
  assert.deepEqual(rulesAt(2).SLOT.tiers,SLOT.legacyTiers);
  for (const key of NEW_KEYS) assert.ok(!(key in rulesAt(2).SLOT),key);
  assert.equal(rulesAt(3).SLOT,SLOT); assert.equal(rulesAt(20).SLOT,SLOT);
  // Through the digest (a changed copy of SLOT, as LATE's bite is tested above): a change to the new table moves the digests of stage 3 on and
  // leaves stage 2's; a change to 3.6.0's table moves stage 2's too; moving the rule's first stage to 2 moves stage 2's.
  const early=practiceSim(2,{seed:1}).save(), third=practiceSim(3,{seed:1}).save();
  const digest=(stage,save,slot)=>stageDigest(stage,1,save,WAVES,TUNING,LATE,slot);
  const two=digest(2,early), three=digest(3,third);
  assert.equal(digest(2,early,SLOT),two); assert.equal(digest(3,third,SLOT),three);
  assert.equal(digest(2,early,{...SLOT}),two,'an equal copy binds the same');
  assert.equal(digest(3,third,{...SLOT}),three);
  const tiers=jackpot=>[{...SLOT.tiers[0],weight:100-25-jackpot},SLOT.tiers[1],{...SLOT.tiers[2],weight:jackpot}];
  const richer={...SLOT,tiers:tiers(12)};
  assert.notEqual(digest(3,third,richer),three,'stage 3 binds the new table');
  assert.equal(digest(2,early,richer),two,'stage 2 does not');
  for (const changed of [{...SLOT,firstJackpotBy:4},{...SLOT,cappedPurse:1}]) {
    assert.notEqual(digest(3,third,changed),three); assert.equal(digest(2,early,changed),two);
  }
  const legacy={...SLOT,legacyTiers:[{...SLOT.legacyTiers[0],weight:69},SLOT.legacyTiers[1],{...SLOT.legacyTiers[2],weight:6}]};
  assert.notEqual(digest(2,early,legacy),two,'stage 2 binds 3.6.0\'s table');
  assert.notEqual(digest(2,early,{...SLOT,storyFrom:2}),two,'a rule from stage 2 would move stage 2');
});

test('the pincer lesson names the actual crow and ant roads',()=>{
  const wave=WAVES[2][2], words={N:'북쪽',E:'동쪽',W:'서쪽'};
  for (const [enemy,suffix] of [['crow',' 하늘의 까마귀 떼'],['ant',' 길의 개미 떼']]) {
    const counts={};
    for (const g of wave.groups) if (g.enemy===enemy) counts[g.path]=(counts[g.path]??0)+g.count;
    const [lane]=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0];
    assert.ok(wave.tip.includes(words[lane]+suffix));
  }
});

test('collection windows require a prior kill crest and a later scheduled arrival',()=>{
  const meter=collectionMeter(), spawn={type:'spawn',origin:'scheduled'}, kill={type:'kill'};
  meter.event(spawn,8); meter.event(kill,9); meter.killsInWindow(5); meter.event(spawn,14);
  assert.equal(meter.gaps,0);
  meter.event(kill,16); meter.killsInWindow(18); meter.event(spawn,18);
  meter.event({type:'spawn',origin:'summon'},21); assert.equal(meter.gaps,0);
  meter.event(spawn,22); meter.event(spawn,25); assert.equal(meter.gaps,0);
  meter.event(spawn,29); assert.equal(meter.gaps,1);
  meter.event(kill,34); meter.killsInWindow(16); assert.equal(meter.gaps,1);
});

test('overlapping boss fights retain separate damage, slow time and terminal results',()=>{
  const tracker=bossTracker(), row={bosses:[],margins:[],bossTicks:0,bossSlowTicks:0};
  for (const [id,type] of [[11,'boar'],[12,'moleking']])
    tracker.spawn({id,enemy:type},{type,pathId:'N',hp:30,slow:id===11?1:0,d:20},row);
  tracker.hit({id:11,dmg:5,by:'ult'}); tracker.hit({id:12,dmg:9,by:'tower'});
  tracker.sample(row,1); tracker.finish(11,'kill',row,5); tracker.sample(row,1);
  tracker.hit({id:12,dmg:3,by:'hero'}); tracker.finish(12,'leak',row,5);
  assert.deepEqual(row.bosses.map(f=>[f.type,f.result,f.damage,f.ultDamage]),[['boar','kill',5,5],['moleking','leak',12,0]]);
  assert.equal(row.bossTicks,3); assert.equal(row.bossSlowTicks,1); assert.equal(row.margins.length,1);
});

test('opening and stage transitions leave overview as a player toggle',()=>{
  for (const file of ['ui/index','view/index','view/camera']) {
    const source=readFileSync(new URL('../src/'+file+'.js',import.meta.url),'utf8');
    assert.doesNotMatch(source,/setOverview\(true\)|overview\s*=\s*true/);
    if (file==='ui/index') assert.match(source,/setOverview\(!overview\)/);
  }
});

// 3.2.0 보스 체력 절반 (the owner: "보스몬스터들이 체력이 너무 비정상적으로 많은거같아 절반정도로 낮춰줘야 될거같아"). The totals below are 3.1.9's: the health
// of every leader of a stage's finale (tuning numbers x road factor, as the sim spawns them) and the visiting leaders' returnBossHp.
const FINALE_319=[32400,194507,151526,51277,1890803,387829,4320457,480000,10408235,3275149,14907942,17131832,2199354,24824827,28100527,10603305,35306823,43238989,4162183,2781000];
const VISITING_319=[1,1.8,28,48,1.4,67.6,6.76,46,6.785,163,24.48,11.76,309.7,38.84,18.04,641.6,56.38,25.61,781.3,266.6];
const finaleLeaders=stage=>WAVES[stage-1].at(-1).groups.filter(g=>ENEMIES[g.enemy].boss);
const leaderHp=(tuning,stage,g)=>ENEMIES[g.enemy].hp*roadFactor[g.path]*bossScale(tuning,stage,true,g.enemy);
const KEPT_SEATS=[5,7,11,12];
// 3.4.0 luck compensation (late.js LIFT comment): `finale` and `visiting` carry a per-stage factor over the 3.3.0 lifts below (the ones inside 3.1.9's
// totals), so a leader is half of 3.1.9 times that factor and leaderHp stays the owner's half.
const LIFT_330={finale:{1:0.84375},visiting:{4:1.2,6:1.3,13:1.15,16:1.6,19:1.4}};
const luckLift=(key,stage)=>(LIFT[key][stage]??1)/(LIFT_330[key][stage]??1);
test('every leader has half the health it had in 3.1.9, finale and visiting, and a finale\'s leaders are levelled to 20-60% each',()=>{
  assert.equal(LIFT.leaderHp,0.5);
  for (let stage=1;stage<=STORY_STAGES;stage++) {
    const leaders=finaleLeaders(stage), hp=leaders.map(g=>leaderHp(TUNING,stage,g)), total=hp.reduce((a,b)=>a+b,0);
    // The finale's leaders are half of 3.1.9's in all (the slot factors are rounded to three digits), the visiting ones exactly half.
    assert.ok(Math.abs(total/(FINALE_319[stage-1]*luckLift('finale',stage))-0.5)<0.005,'stage '+stage+' finale total '+total+' against '+FINALE_319[stage-1]);
    assert.ok(Math.abs(TUNING.returnBossHp[stage-1]/(VISITING_319[stage-1]*luckLift('visiting',stage))-0.5)<0.01,'stage '+stage+' visiting leader');
    // The 3.2.0 balance pass kept the 3.1.9 seats (at half health) of stages 5, 7, 11 and 12: levelled, their boar, fox and hedgehog king
    // lived long enough to lose the good bot those stages.
    if (leaders.length<2 || KEPT_SEATS.includes(stage)) continue;
    // No decoration and no sponge: every leader of a finale holds 20-60% of its leader health.
    hp.forEach((x,n)=>assert.ok(x/total>=0.2 && x/total<=0.6,'stage '+stage+' '+leaders[n].enemy+' holds '+(100*x/total).toFixed(1)+'%'));
    // A pair is about 59/41 and a trio about 45/30/25: the biggest seat is the tank.
    const shares=hp.map(x=>x/total).sort((a,b)=>b-a);
    assert.ok(leaders.length===2 ? shares[0]<=0.6 && shares[1]>=0.4 : shares[0]>=0.44 && shares[0]<=0.46 && shares[2]>=0.24 && shares[2]<=0.26,'stage '+stage+' '+shares.map(x=>x.toFixed(3)));
  }
  // The levelling is the slot table's alone: it names a seat for every leader of the stages that have two or three.
  for (const stage of [6,9,10,13,14,15,16,17,18,19]) assert.equal(LIFT.slots[stage]?.length,CHAPTERS[stage-1].bosses.length,'slots of stage '+stage);
  for (const stage of [5,7]) assert.equal(LIFT.slots[stage],undefined,'stage '+stage+' keeps its 3.1.9 seats');
});

test('a leader whose pace entry is 1 walks LEADER_PACE faster: 1.15 in stages 1-8 and 1.5 in 9-20, never the bear or the king beetle; other entries stay',()=>{
  assert.deepEqual([LEADER_PACE.early,LEADER_PACE.late,[...LEADER_PACE.still]],[1.15,1.5,['bear','kingbeetle']]);
  for (let stage=1;stage<=STORY_STAGES;stage++) {
    const quicker=stage<=AUTHORED_STAGES ? LEADER_PACE.early : LEADER_PACE.late;
    CHAPTERS[stage-1].bosses.forEach((id,n)=>{
      const own=LIFT.pace[stage]?.[n] ?? 1, got=TUNING.finaleBossSpeed[stage]?.[id];
      if (own!==1) assert.equal(got,own,'stage '+stage+' '+id+' keeps its own pace');
      else if (LEADER_PACE.still.includes(id)) assert.equal(got,undefined,'stage '+stage+' '+id+' stays at its species\' pace');
      else assert.equal(got,quicker,'stage '+stage+' '+id);
    });
    // A visiting leader: the stage's entry (3.1.8's literal, from 9 the wave set's times the stage's visitPace) when it is not 1, else the default.
    const entry=TUNING.returnBossSpeed[stage-1], literal=[1,1,1,2.75,1,4.2,1,1.9];
    // 3.4.0: each stage's literal is multiplied by its visitPace (luck compensation); only a product of exactly 1 takes the default.
    const own=literal[stage-1]*(LIFT.visitPace[stage]??1);
    if (stage<=AUTHORED_STAGES) assert.ok(Math.abs(entry-(own!==1 ? own : quicker))<1e-3,'stage '+stage+' visiting pace '+entry);
    else if (entry<=quicker) assert.equal(entry,quicker,'stage '+stage+' visiting pace');
    assert.ok(entry>=1,'stage '+stage+' visiting leaders are never slower');
  }
  // The bear (stages 8 and 20) is no faster than its species.
  for (const stage of [8,20]) assert.equal(TUNING.finaleBossSpeed[stage]?.bear,undefined);
});

test('the layout validators price leaders at LAYOUT: a live-only leader lift moves no front share and no pressure, and no wave leaves the window',()=>{
  assert.deepEqual(checkWaves(),[]);
  // Everything the leaders' live numbers are made of, lifted: the validators do not see it.
  const lifted={...TUNING,bossHpMul:TUNING.bossHpMul.map(x=>x*7),returnBossHp:TUNING.returnBossHp.map(x=>x*3),
    finaleHpByBoss:Object.fromEntries(Object.entries(TUNING.finaleHpByBoss).map(([stage,row])=>[stage,Object.fromEntries(Object.entries(row).map(([id,x])=>[id,x*5]))]))};
  assert.deepEqual(pressureIndex(WAVES,lifted),pressureIndex(WAVES,TUNING));
  for (const [stage,list] of WAVES.entries()) {
    if (stage===0) continue;
    for (const [j,w] of list.entries()) {
      const share=tuning=>{
        const hp=healthByRoad(w.groups,stage+1,j,layoutWave(tuning)), first=fronts(stage+1)[0].reduce((n,id)=>n+(hp[id]??0),0);
        return first/Object.values(hp).reduce((a,b)=>a+b,0);
      };
      assert.equal(share(lifted),share(TUNING),'stage '+(stage+1)+' wave '+(j+1));
      assert.ok(validFrontShare(share(TUNING),j%2===0),'stage '+(stage+1)+' wave '+(j+1)+' front share '+share(TUNING));
    }
  }
  // The animals' lift is a uniform factor per stage, so a wave with no leader keeps its front share to a thousandth whether the lift counts or not
  // (the story health cap on the mice and ants is the only thing that could move it: with 3.4.0's stage-3 animals at 1.26 it moves waves 1 and 3
  // of stage 3 by 0.4%, the rest stay under 0.15%).
  let worst=0;
  for (const [stage,list] of WAVES.entries()) {
    if (stage===0) continue;
    for (const [j,w] of list.entries()) {
      if (w.groups.some(g=>ENEMIES[g.enemy].boss)) continue;
      const share=tuning=>{
        const hp=healthByRoad(w.groups,stage+1,j,tuning), first=fronts(stage+1)[0].reduce((n,id)=>n+(hp[id]??0),0);
        return first/Object.values(hp).reduce((a,b)=>a+b,0);
      };
      worst=Math.max(worst,Math.abs(share(layoutWave(TUNING))-share({...layoutWave(TUNING),chapterHpMul:TUNING.chapterHpMul})));
    }
  }
  assert.ok(worst<0.005,'a non-boss wave\'s front share moved by '+worst);
  // layoutLeaders alone leaves the animals as they are (the pressure rule's pricing).
  assert.equal(layoutLeaders(lifted).chapterHpMul,lifted.chapterHpMul);
  assert.equal(layoutLeaders(lifted).bossHpMul,LAYOUT.bossHpMul);
});

// 3.6.0 review: every derived roll hashes (seed, index, salt) through world.js mix(), so two tables sharing a salt roll the same number for the same
// index: 겨울 황금 두꺼비's first kingToad salt was VISIT_SALT.wave's 0x6fb3, which made every king-toad wave a visitor wave too. Every salt is distinct,
// with room for the keyed salts (SALT.affix and SALT.kind + an affix's index, SUPPLY's + a position) before the next one.
test('3.6.0 every salt of the derived rolls is distinct, keyed ranges included', async () => {
  const { SALT, AFFIX } = await import('../src/data/omens.js');
  const { VISIT_SALT } = await import('../src/data/visitors.js');
  const { ROAD_SHUFFLE } = await import('../src/data/roads.js');
  const { FOREST } = await import('../src/data/endless-forest.js');
  const { SUPPLY } = await import('../src/data/constants.js');
  // 3.7.0 솔숲: the resin spots' pick (sim/zones.js). 숲의 한 해: 겨울숲's omens (data/forest-year.js WINTER_OMENS). The bars: a break's acorn rain
  // (data/bars.js BREAK.salt, sim/phase.js).
  const { ZONE } = await import('../src/data/zones.js');
  const { WINTER_OMENS } = await import('../src/data/forest-year.js');
  const { BREAK } = await import('../src/data/bars.js');
  // 3.8.0 봄숲: the order and deal rolls (data/spring/layout.js).
  const { SPRING_SALT } = await import('../src/data/spring/layout.js');
  // 3.8.0 봄숲 아기 다람쥐: its spot, its story wave and its pouch's stream (data/events.js, sim/events.js).
  const { EVENT } = await import('../src/data/events.js');
  const keyed = new Map([[SALT.affix, AFFIX.order.length], [SALT.kind, AFFIX.order.length], [SUPPLY.saltKeystone, 8], [SUPPLY.saltShuffle, 8]]);
  const salts = [...Object.values(SALT), ...Object.values(VISIT_SALT), ...Object.values(ROAD_SHUFFLE.salt), ...Object.values(FOREST.salt),
    SUPPLY.saltKeystone, SUPPLY.saltShuffle, 0xb0e, ...Object.values(ZONE.salt), WINTER_OMENS.salt, BREAK.salt, ...Object.values(SPRING_SALT),
    ...Object.values(EVENT.salt)];
  assert.equal(new Set(salts).size, salts.length, 'no two salts are equal');
  for (const [base, span] of keyed) for (const other of salts)
    if (other !== base) assert.ok(other < base || other >= base + span, `salt ${other.toString(16)} falls in the keyed range of ${base.toString(16)}`);
  assert.equal(SALT.kingToad, 0xc4d7);
});
