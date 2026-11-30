import test from 'node:test';
import assert from 'node:assert/strict';
import { practiceSim } from '../src/game/practice.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { MAP } from '../src/data/map.js';
import { TUNING } from '../src/data/tuning.js';
import { WAVES } from '../src/data/waves.js';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { DT, ENDLESS, WAVE } from '../src/data/constants.js';

// The `?chapter=N` practice jump builds a checkpoint by hand. Every persisted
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
    assert.equal(restored.state.money, cp.money + WAVE.retryGift[stage.id - 1]);
    assert.ok(restored.state.money > cp.money);
    const bot = createBot(restored);
    for (let tick = 0; tick < 300; tick++) { bot.tick(DT); restored.step(DT); }
    nextWave += WAVES[stage.id - 1].length;
  }
  const endless = createSim({mode:'endless', seed:7});
  assert.equal(endless.state.chapter, CHAPTERS.length);
  assert.equal(ENDLESS.offset + 1, nextWave);
  assert.equal(endless.save().checkpoints.wave.wave.next, nextWave);
  assert.equal(createSim({save:endless.save()}).state.mode, 'endless');
});

const quietWave = (enemy = 'mouse') => ({ groups:[{enemy, path:'N', count:1, interval:1, delay:30}] });

test('practice fills legal seats on a smaller board and the bot starts without new plots', () => {
  const sites = ['N3','N4','T1','E3','E2','W1','W4'];
  const map = { ...MAP, plots:MAP.plots.filter(plot => sites.includes(plot.id)) };
  const waves = WAVES.map((_, i) => Array(i === 0 ? 2 : 1).fill(quietWave()));
  const sim = practiceSim(4, { seed:7, data:{ MAP:map, WAVES:waves } });
  const { state } = sim;
  assert.equal(state.wave.next, 5);
  assert.deepEqual(new Set(state.towers.map(t => t.type)), new Set(CHAPTERS.slice(0,3).flatMap(stage => stage.unlock)));
  assert.deepEqual(state.towers.filter(t => t.type === 'tree').map(t => t.plotId), ['T1']);
  assert.equal(state.towers.find(t => t.type === 'cannon').plotId, 'N4');
  assert.equal(state.towers.find(t => t.type === 'fountain').plotId, 'E2');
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
    cp=>{const tree=cp.towers.find(t=>t.plotId==='T1'); Object.assign(tree,{type:'sling',branchId:'sniper'});},
  ]) {
    const invalid=structuredClone(save);
    change(invalid.checkpoints.wave);
    assert.throws(()=>createSim({save:invalid}),/badSave/);
  }
});
