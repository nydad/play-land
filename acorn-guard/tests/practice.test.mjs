import { practiceBuffs } from '../src/data/practice-kills.js';
import { ENEMIES } from '../src/data/enemies.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { CARRIED_BUFFS, PRACTICE, noJackpotIncome, practiceSim } from '../src/game/practice.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { PERKS } from '../src/data/perks.js';
import { MAP } from '../src/data/map.js';
import { TOWERS, levelCost } from '../src/data/towers.js';
import { TUNING } from '../src/data/tuning.js';
import { AUTHORED_STAGES, STORY_STAGES } from '../src/data/late.js';
import { WAVES } from '../src/data/waves.js';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { COIN, DT, ENDLESS, SLOT, WAVE, retryGiftOf } from '../src/data/constants.js';

// The `?chapter=N` practice jump rebuilds prior purchases. Every persisted
// field the loader requires (wave modifiers, luck and depth state) must be
// present, or the jump lands on a bad-save screen instead of the chapter.
test('practice jumps load every chapter and keep running', () => {
  for (let chapter = 1; chapter <= CHAPTERS.length; chapter++) {
    const sim = practiceSim(chapter, { seed: 7 });
    for (let i = 0; i < Math.round(10 / DT); i++) sim.step(DT);
    const s = sim.state;
    assert.equal(s.chapter, chapter, `chapter ${chapter} jump starts in its own chapter`);
    assert.ok(!s.badSave, `chapter ${chapter} jump is not a bad save`);
    assert.notEqual(s.phase, 'lost', `chapter ${chapter} jump does not start lost`);
    if (chapter > 1) assert.ok(s.towers.length > 0, `chapter ${chapter} jump has its garrison`);
  }
});

test('each stage resumes at its own opening and retry retains investments', () => {
  let nextWave = 1;
  for (const stage of CHAPTERS) {
    const options = { seed:7, holdIntro:true, manualUpgrade:true };
    const sim = practiceSim(stage.id, options);
    assert.equal(sim.state.phase, 'chapterIntro');
    const cp = sim.save().checkpoints.wave;
    assert.equal(cp.wave.next, nextWave);
    assert.deepEqual(cp.openPaths, CHAPTERS.slice(0, stage.id).flatMap(ch => ch.newPaths));
    const restored = createSim({ ...options, save:sim.save() });
    assert.equal(restored.state.phase, 'chapterIntro');
    assert.equal(restored.state.wave.canCall, false);
    assert.deepEqual(restored.save().checkpoints.wave.towers, cp.towers);
    restored.state.phase = 'lost';
    assert.equal(restored.cmd({type:'retry', from:'wave'}).ok, true);
    assert.equal(restored.state.money, cp.money + retryGiftOf(stage.id));
    assert.ok(restored.state.money > cp.money);
    const bot = createBot(restored);
    for (let tick = 0; tick < 300; tick++) { bot.tick(DT); restored.step(DT); }
    nextWave += WAVES[stage.id - 1].length;
  }
  // The endless forest keeps stage 8's board and numbers its waves after the eight authored stages' 48 (late.js).
  const endless = createSim({mode:'endless', seed:7});
  assert.equal(endless.state.chapter, AUTHORED_STAGES);
  assert.equal(ENDLESS.offset + 1, 1 + WAVES.slice(0, AUTHORED_STAGES).reduce((n, w) => n + w.length, 0));
  assert.equal(nextWave, 1 + WAVES.reduce((n, w) => n + w.length, 0));
  assert.equal(endless.save().checkpoints.wave.wave.next, ENDLESS.offset + 1);
  assert.equal(createSim({save:endless.save()}).state.mode, 'endless');
});

const quietWave = (enemy = 'mouse') => ({ groups:[{enemy, path:'N', count:1, interval:1, delay:30}] });

test('practice fills legal seats on a smaller board and the bot starts without new plots', () => {
  const sites = ['N3','F1','A1','H1','B1','E1'];
  const map = { ...MAP, plots:MAP.plots.filter(plot => sites.includes(plot.id)) };
  const waves = WAVES.map((_, i) => Array(i === 0 ? 2 : 1).fill(quietWave()));
  const sim = practiceSim(4, { seed:7, data:{ MAP:map, WAVES:waves } });
  const { state } = sim;
  assert.equal(state.wave.next, 5);
  assert.deepEqual(new Set(state.towers.map(t=>t.plotId)),new Set(sites));
  assert.ok(state.towers.every(t => sites.includes(t.plotId) && t.invested > 0));
  assert.equal(state.phase, 'build');
  createBot(sim).tick(DT);
  assert.equal(state.phase, 'wave');
  assert.equal(state.wave.latest, 5);
});

test('the Endless bot blocks early calls while the authored boss wave is still running', () => {
  for (const enemy of ['mouse','boar']) {
    const data = { WAVES:WAVES.map(() => [quietWave(enemy)]) };
    const sim = createSim({ mode:'endless', seed:7, data });
    assert.ok(sim.cmd({ type:'skipIntro' }).ok);
    assert.ok(sim.cmd({ type:'ready' }).ok);
    assert.equal(sim.state.endless.current, 1);
    assert.equal(sim.state.wave.running[0].boss, enemy === 'boar');
    assert.equal(sim.state.enemies.length, 0);
    // Give the bot a call opportunity before the delayed group spawns.
    Object.assign(sim.state.wave, { canCall:true, nextIn:5 });
    const calls = [];
    createBot({ ...sim, cmd:command => calls.push(command.type) }).tick(DT);
    assert.equal(calls.includes('callWave'), enemy === 'mouse');
  }
});

test('a checkpoint cannot contain more splits than the authored campaign', () => {
  const save = createSim().save();
  save.checkpoints.wave.stats.chapterTimes = CHAPTERS.map(() => 1).concat(1);
  assert.throws(() => createSim({ save }), /badSave/);
});

test('clearing each stage carries the continuous run through to the last wave', () => {
  // One fast mouse per wave exercises the normal completion and checkpoint path quickly.
  const tinyWave = { groups:[{enemy:'mouse', path:'N', count:1, interval:1, delay:0}], champions:0 };
  const waves = WAVES.map(stage => stage.map(() => tinyWave));
  const tuning = { ...TUNING, countMul:CHAPTERS.map(() => 1), speedMul:CHAPTERS.map(()=>1000) };
  let sim = createSim({seed:7, holdIntro:true, data:{WAVES:waves, TUNING:tuning}});
  const cleared = [];
  for (let i = 0; sim.state.phase !== 'victory' && i < 20000; i++) {
    const s = sim.state;
    if (s.phase === 'chapterIntro') sim.cmd({type:'skipIntro'});
    if (s.phase === 'build') sim.cmd({type:'ready'});
    if (s.phase === 'countdown' && s.wave.canCall) sim.cmd({type:'callWave'});
    if (s.phase === 'perk') sim.cmd({type:'pickPerk', offerId:s.perks.offer.id, index:0});
    if (s.phase === 'chapterClear') {
      cleared.push(s.chapter);
      sim = createSim({save:sim.save(), holdIntro:true, data:{WAVES:waves, TUNING:tuning}});
      assert.equal(sim.state.chapter, s.chapter + 1);
    }
    sim.step(0.25);
  }
  assert.equal(sim.state.phase, 'victory');
  assert.deepEqual(cleared, CHAPTERS.slice(0,-1).map(stage => stage.id));
  assert.equal(sim.state.wave.latest, WAVES.flat().length);
  assert.equal(sim.state.stats.chapterTimes.length, CHAPTERS.length);
});

test('checkpoints require the current map roster and a legal tower on each site',()=>{
  const save=practiceSim(2,{seed:7}).save();
  for (const change of [
    cp=>cp.plots.push({id:'retired',towerId:null,paid:0,payCarry:0}),
    cp=>{cp.plots[0].id='unknown';},
    cp=>{cp.plots[1].id=cp.plots[0].id;},
    cp=>{cp.towers[0].type='retired';},
  ]) {
    const invalid=structuredClone(save);
    change(invalid.checkpoints.wave);
    assert.throws(()=>createSim({save:invalid}),/badSave/);
  }
});


function atWave(index) {
  const stage=Math.ceil(index/6), local=(index-1)%6;
  const base=index>48 ? createSim({mode:'endless',seed:7}) : practiceSim(stage,{seed:7});
  const save=base.save();
  if (index<=48 && local) {
    const cp=save.checkpoints.wave=structuredClone(save.checkpoints.wave);
    Object.assign(cp.wave,{latest:index-1,latestIndex:local-1,next:index,nextMod:null,nextChampions:[]});
    cp.waveStart={called:false,bonus:0};
    delete cp.buildLeft;
  }
  return save;
}
function playOpening(sim) {
  if (sim.state.phase==='chapterIntro') assert.ok(sim.cmd({type:'skipIntro'}).ok);
  if (sim.state.phase==='build') assert.ok(sim.cmd({type:'ready'}).ok);
  else if (sim.state.phase==='countdown') assert.ok(sim.cmd({type:'callWave'}).ok);
}

test('resume and both retry buttons restore global waves 1, 6, 42, 43, 48 and endless 49',()=>{
  for (const index of [1,6,42,43,48,49]) {
    const save=atWave(index), opening=save.checkpoints.chapter.wave.next;
    for (const from of [null,'wave','chapter']) {
      const sim=createSim({save:structuredClone(save),holdIntro:true});
      if (from) {
        sim.state.phase='lost';
        assert.ok(sim.cmd({type:'retry',from}).ok);
      }
      const expected=from==='chapter' ? opening : index;
      playOpening(sim);
      assert.equal(sim.state.wave.latest,expected);
      assert.equal(sim.state.mode,index===49 ? 'endless':'story');
      assert.equal(sim.state.endless.current,index===49 ? 1 : 0);
      assert.equal(createSim({save:sim.save()}).checkpoints.wave.wave.next,expected);
    }
  }
});

test('each multi-boss finale releases its bosses 12–15 seconds apart at distinct mouths',()=>{
  for (const [stage,types] of [[5,['boar','moleking']],[6,['crowking','kingbeetle']],[7,['boar','moleking','crowking']]]) {
    const index=stage*6, sim=createSim({save:atWave(index)}), arrivals=[];
    playOpening(sim);
    for (let i=0;i<50/DT && arrivals.length<types.length;i++) {
      sim.step(DT);
      for (const e of sim.drainEvents()) if (e.type==='spawn' && e.boss) {
        arrivals.push({type:e.enemy,at:sim.state.t,road:e.pathId});
        const actual=sim.state.enemies.find(body=>body.id===e.id);
        const leaderScale=TUNING.finaleHpByBoss?.[stage]?.[e.enemy]??1;
        assert.equal(actual.maxHp,ENEMIES[e.enemy].hp*(TUNING.bossHpMul[stage-1]*leaderScale)*TUNING.roadFactor[e.pathId]);
      }
    }
    assert.deepEqual(arrivals.map(r=>r.type),types);
    assert.equal(new Set(arrivals.map(r=>r.road)).size,types.length);
    for (let i=1;i<arrivals.length;i++) {
      const gap=arrivals[i].at-arrivals[i-1].at;
      assert.ok(gap>=12 && gap<=15,'observed gap '+gap);
    }
  }
});

test('a full field holds scheduled animals in the burrow and releases them when space opens',()=>{
  const crowd={groups:[{enemy:'beetle',path:'N',count:330,interval:0.001,delay:0}]};
  const sim=createSim({data:{WAVES:[[crowd]],TUNING:{...TUNING,countMul:[1]}}});
  sim.cmd({type:'skipIntro'});
  for (let i=0;i<6/DT;i++) sim.step(DT);
  assert.equal(sim.state.enemies.length,300);
  const row=sim.state.wave.running[0];
  assert.equal(row.pendingSpawns,30);
  sim.state.enemies[0].d=500;
  sim.step(DT);
  sim.step(DT);
  assert.equal(sim.state.enemies.length,300);
  assert.equal(row.pendingSpawns,29);
});

test('practice stages 1–8 open sites with their clearings, follow the garrison plan and earn late stars',()=>{
  assert.equal(CHAPTERS.length,STORY_STAGES);
  for (let stage=1;stage<=AUTHORED_STAGES;stage++) {
    const sim=practiceSim(stage,{seed:1}), s=sim.state;
    // No per-stage count: twelve sites in the first clearing, then the east (7), west (2) and south (2) forests.
    assert.equal(s.plots.filter(p=>p.open).length,[12,19,21,23,23,23,23,23][stage-1]);
    assert.equal(s.towers.length,(stage-1)*2);
    for (const t of s.towers) assert.ok(s.plots.some(p=>p.id===t.plotId && p.chapter<stage));
    if (stage>=6) assert.ok(s.towers.some(t=>t.starUps.some(r=>r.result && r.jackpot===false)));
  }
});

test('the endless forest after stage 20 is still stage 8\'s forest: its board, HP, replay and wave numbers',()=>{
  const sim = createSim({mode:'endless', seed:3}), s = sim.state;
  assert.equal(s.chapter, AUTHORED_STAGES);
  assert.equal(s.openPaths.length, 4);
  assert.equal(s.wave.next, ENDLESS.offset + 1);
  assert.equal(ENDLESS.offset, 48);
  // Wave 1 replays story wave 1 (mice on the north road, and all four mouths' escorts); a lap is 48 waves, not 120.
  const roads = rows => rows.map(r => r.pathId + ':' + r.enemies.join('+'));
  const first = roads(s.wave.preview);
  assert.equal(first[0], 'N:mouse+ant+crow');
  assert.equal(s.wave.preview.length, 4);
  // HP: growth^(wave + 7) × stage 8's multiplier (a swarm wave ×0.6), as before the story grew to twenty stages.
  sim.cmd({type:'skipIntro'});
  for (let i = 0; i < 60 * 40 && s.wave.latest < ENDLESS.offset + 1; i++) sim.step(DT);
  assert.equal(s.wave.latest, ENDLESS.offset + 1);
  const expected = WAVE.growth ** (1 + ENDLESS.hpOffset) * TUNING.chapterHpMul[AUTHORED_STAGES - 1] * (s.wave.mod === 'swarm' ? 0.6 : 1);
  assert.ok(Math.abs(s.wave.hpMul - expected) < 1e-9);
});

test('practice stages 9–20 open every site, fill the five last sites and then the two middle ones (F4, C3) one a stage and keep adding stars',()=>{
  let stars=0;
  for (let stage=AUTHORED_STAGES+1;stage<=STORY_STAGES;stage++) {
    const s=practiceSim(stage,{seed:1}).state;
    assert.equal(s.chapter,stage);
    assert.equal(s.plots.filter(p=>p.open).length,23);
    assert.equal(s.towers.length,Math.min(23,16+Math.max(0,stage-9)));
    // The garrison plan reaches F4 on the stage-15 board (planned at stage 14) and C3 on the stage-16 board.
    assert.equal(s.towers.some(t=>t.plotId==='F4'),stage>=15);
    assert.equal(s.towers.some(t=>t.plotId==='C3'),stage>=16);
    const earned=s.towers.reduce((n,t)=>n+t.starUps.length,0);
    assert.ok(earned>=stars,'stage '+stage+' keeps the stars of the stage before');
    stars=earned;
  }
});

test('focusing the opening sling earns its Lv5 roulette before the boar',()=>{
  const sim=practiceSim(1,{seed:1,holdIntro:true,manualUpgrade:true,nearTowers:true});
  const s=sim.state;
  // Save for the first two stations. The bot still walks, collects and pays through the game controls.
  const bot=createBot({...sim,buildOptions:id=>['N3','F1'].includes(id) ? sim.buildOptions(id) : []},{skill:'normal',seed:1});
  sim.cmd({type:'skipIntro'});
  let firstSpin=null;
  for (let i=0;i<3000 && s.wave.latest<6 && s.phase!=='lost' && !firstSpin;i++) {
    bot.tick(0.1);
    for (let tick=0;tick<6 && s.phase!=='perk';tick++) sim.step(DT);
    firstSpin=sim.drainEvents().find(e=>e.type==='starRoll');
  }
  assert.equal(s.towers[0].type,'sling');
  assert.equal(s.towers[0].level,5);
  assert.equal(firstSpin?.towerId,s.towers[0].id);
  assert.ok(s.wave.latest>0 && s.wave.latest<6);
});

test('an unattended entrance freeze fountain and spike cannon leak on the second road',t=>{
  const save=practiceSim(2,{seed:1}).save(), cp=save.checkpoints.wave;
  const towers=[['N1','fountain','A'],['N2','cannon','B']];
  cp.towers=towers.map(([plotId,type,branch],i)=>({...cp.towers[i],plotId,type,level:5,branch,
    starUps:[],branchId:TOWERS[type].branches[branch].id,invested:[1,2,3,4,5].reduce((n,l)=>n+levelCost(type,l),0)}));
  for (const p of cp.plots) { p.towerId=cp.towers.find(t=>t.plotId===p.id)?.id??null; p.paid=0; p.payCarry=0; delete p.selectedFamily; }
  for (const tower of cp.towers) delete tower.levelRoll;
  save.checkpoints.chapter=cp;
  const sim=createSim({save,manualUpgrade:true});
  playOpening(sim);
  const east=new Set();
  let eastLeaks=0;
  for (let i=0;i<120/DT && sim.state.phase!=='lost';i++) {
    if (sim.state.phase==='perk') sim.cmd({type:'pickPerk',offerId:sim.state.perks.offer.id,index:0});
    sim.step(DT);
    for (const e of sim.drainEvents()) {
      if (e.type==='spawn' && e.pathId==='E') east.add(e.id);
      if (e.type==='leak' && east.has(e.id)) eastLeaks++;
    }
  }
  assert.ok(sim.state.barn.hp<=60, 'unattended barn HP '+sim.state.barn.hp);
  assert.ok(eastLeaks>=10, 'east road leaks '+eastLeaks);
  t.diagnostic(eastLeaks+' east-road leaks, '+sim.state.barn.hp.toFixed(2)+' barn HP');
});

test('an overlapping wave cannot consume the three reserved finale places',()=>{
  const escorts={groups:[{enemy:'beetle',path:'N',count:298,delay:0,interval:0.001}]};
  const finale={groups:['boar','moleking','crowking'].map((enemy,i)=>({
    enemy,path:['N','E','W'][i],count:1,delay:1+12.5*i,interval:1,
  }))};
  const sim=createSim({data:{CHAPTERS:[{...CHAPTERS[0],newPaths:['N','E','W']}],
    WAVES:[[escorts,finale]],TUNING:{...TUNING,chapterHpMul:[500],speedMul:[0.01]}}});
  const s=sim.state;
  sim.cmd({type:'skipIntro'});
  for (let i=0;i<6/DT;i++) sim.step(DT);
  assert.equal(s.enemies.length,297);
  assert.equal(s.wave.running[0].pendingSpawns,1);
  s.enemies[0].d=1e4; sim.step(DT); sim.step(DT);
  assert.equal(s.enemies.length,297);
  assert.ok(sim.cmd({type:'callWave'}).ok);
  assert.equal(s.wave.running.length,2);
  const times=[];
  for (let tick=0;tick<28/DT;tick++) {
    sim.step(DT);
    assert.ok(s.enemies.length<=300);
    for (const e of sim.drainEvents()) if (e.type==='spawn' && e.boss) times.push(tick*DT);
  }
  assert.equal(times.length,3);
  for (let i=1;i<3;i++) assert.ok(times[i]-times[i-1]>=12 && times[i]-times[i-1]<=15);
});

test('separate north runner files release at least 0.8 seconds apart in stage one wave three',()=>{
  const sim=createSim({save:atWave(3)}), times=[];
  playOpening(sim);
  for (let i=0;i<14/DT;i++) {
    sim.step(DT);
    for (const e of sim.drainEvents()) if (e.type==='spawn' && e.enemy==='weasel' && e.pathId==='N') times.push(i*DT);
  }
  assert.ok(times.length>=6);
  assert.ok(times.slice(1).every((at,i)=>at-times[i]>=0.8-1e-9),times.join(','));
});

test('practice spends earned wave proceeds, picks an offered unlocked card, and preserves every spin',()=>{
  const chapters=CHAPTERS.map((stage,i)=>i===0 ? {...stage,unlock:['sling'],startMoney:2500} : stage);
  const onlySling={...MAP,plots:MAP.plots.filter(p=>p.id==='N3')};
  const wave={groups:[{enemy:'mouse',path:'N',count:15,interval:1,delay:0,elite:false}]};
  const data={CHAPTERS:chapters,MAP:onlySling,WAVES:[[wave],...WAVES.slice(1)],
    TUNING:{...TUNING,xpBase:50,xpGrowth:1.5},PERKS:PERKS.filter(p=>['allDmg','mirrorHeat'].includes(p.id))};
  const boards=[1,2].map(seed=>practiceSim(2,{seed,data}).save());
  for (const save of boards) {
    const cp=save.checkpoints.wave, [tower]=cp.towers;
    const bounty=Math.floor(15*ENEMIES.mouse.coin*TUNING.coinMul[0]*PRACTICE.lift+1e-9);
    assert.equal(cp.income,bounty+Math.floor(COIN.waveBase+COIN.waveStep));
    assert.equal(cp.money+tower.invested,chapters[0].startMoney+cp.income+chapters[1].gift);
    assert.deepEqual(cp.stats.picks,['allDmg']);
    assert.deepEqual(cp.perks.owned,[{id:'allDmg',stacks:1}]);
    assert.equal(tower.level,5); assert.ok(tower.levelRoll.result && tower.starUps.length>0);
    assert.equal(save.run.starSequence,1+tower.starUps.length);
    assert.equal(save.run.starReceipts.length,0);
    assert.deepEqual(createSim({save,data}).save().checkpoints.wave.towers,[tower]);
  }
  assert.notDeepEqual(boards[0].checkpoints.wave.towers,boards[1].checkpoints.wave.towers);
  assert.deepEqual(boards[0],practiceSim(2,{data,seed:1}).save());
  const rich={...data,jackpots:false,TUNING:{...data.TUNING,coinMul:[1000,...TUNING.coinMul.slice(1)]}};
  assert.equal(practiceSim(2,{seed:1,data:rich}).checkpoints.wave.income,noJackpotIncome[0]);
});

test('a practice board starts with the supply buffs the recorded run carried out of the stage before',()=>{
  assert.equal(practiceBuffs.length,STORY_STAGES);
  const none={dmg:0,rate:0,range:0,cheap:0};
  assert.deepEqual(practiceSim(1,{seed:7}).state.buffs??none,none);
  for (const stage of [2,5,9,14,20]) {
    const sim=practiceSim(stage,{seed:7}), carried=practiceBuffs[stage-2];
    for (const key of CARRIED_BUFFS) {
      assert.equal(sim.state.buffs[key],carried[key],'stage '+stage+' '+key);
      assert.equal(sim.save().checkpoints.wave.buffs[key],carried[key],'its opening checkpoint holds it');
    }
    assert.equal(sim.state.buffs.cheap,0,'the discount charges are not carried');
  }
  // What a run carries never shrinks, and never passes the caps.
  for (let i=1;i<practiceBuffs.length;i++) for (const key of CARRIED_BUFFS) assert.ok(practiceBuffs[i][key]>=practiceBuffs[i-1][key]);
  for (const carried of practiceBuffs) for (const key of CARRIED_BUFFS) assert.ok(carried[key]<=SLOT.cap[key]+1e-9);
});
