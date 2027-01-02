// 6.0.0 the stagger (data/v6/stagger.js, sim/stagger.js, docs/V6.md 9): a leader of a flagged run stops dazed each time a quarter of its health is gone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { practiceSim } from '../src/game/practice.js';
import { ENEMIES } from '../src/data/enemies.js';
import { V6, retryGiftFor } from '../src/data/v6/index.js';
import { retryGiftOf } from '../src/data/constants.js';
import { createPlayer } from '../tools/v6-players.mjs';

const lead = (enemy, path = 'N') => ({ enemy, path, count: 1, interval: 0, delay: 0, elite: false });
// A stage whose first wave is the leaders alone, with no tower: the test wounds them itself.
function arena(groups, { stage = 1, seed = 7, campaign = 'winter', stagger = V6.stagger, v6 = true } = {}) {
  const data = { V6: { stagger, overlay: { winter: { [stage]: { 1: { replace: groups } } }, spring: { [stage]: { 1: { replace: groups } } } } } };
  const sim = stage > 1 ? practiceSim(stage, { seed, manualUpgrade: true, data }) : createSim({ seed, campaign, manualUpgrade: true, v6, data });
  sim.cmd({ type: 'skipIntro' }); sim.cmd({ type: 'callWave' });
  for (let i = 0; i < 600 && !sim.state.enemies.some(e => e.boss); i++) sim.step(0.1);
  sim.drainEvents();
  return { sim, s: sim.state, boss: sim.state.enemies.find(e => e.boss) };
}
const step = (sim, seconds, each) => { const seen = []; for (let t = 0; t < seconds - 1e-9; t += 1 / 60) { sim.step(1 / 60); each?.(); seen.push(...sim.drainEvents()); } return seen; };

test('6.0.0 stagger: each quarter lost stops the leader once, with acorns, and healing never buys a second daze', () => {
  const { sim, s, boss } = arena([lead('boar')]);
  assert.equal(boss.staggerT, 0);
  boss.hp = boss.maxHp * 0.74;
  let seen = step(sim, 0.1);
  const first = seen.filter(e => e.type === 'bossStagger');
  assert.equal(first.length, 1);
  assert.deepEqual([first[0].id, first[0].n, first[0].time], [boss.id, 1, V6.stagger.time]);
  assert.ok(boss.staggerT > 2 && first[0].value > 0 && seen.some(e => e.type === 'coinDrop' || e.type === 'coin') || s.coins.length, 'acorns fall out');
  const at = boss.d;
  step(sim, 2);
  assert.equal(boss.d, at, 'it stands while it is dazed');
  step(sim, 1.5);
  assert.equal(boss.staggerT, 0); assert.ok(boss.d > at, 'and walks on');
  boss.hp = boss.maxHp; step(sim, 0.1); boss.hp = boss.maxHp * 0.7;
  assert.equal(step(sim, 0.5).filter(e => e.type === 'bossStagger').length, 0, 'the same line never counts twice');
  step(sim, V6.stagger.gap); boss.hp = boss.maxHp * 0.2;
  const second = step(sim, 0.1).filter(e => e.type === 'bossStagger');
  assert.deepEqual(second.map(e => e.n), [2], 'two lines in one blow are one daze');
  assert.equal(step(sim, V6.stagger.time + V6.stagger.gap - 0.5).filter(e => e.type === 'bossStagger').length, 0, 'the last line waits until it has stood up and fought a little');
  assert.deepEqual(step(sim, 1).filter(e => e.type === 'bossStagger').map(e => e.n), [3]);
});

test('6.0.0 stagger: blows inside the same quarter never stretch it', () => {
  const { sim, boss } = arena([lead('boar')]);
  boss.hp = boss.maxHp * 0.7;
  step(sim, 0.1);
  let longest = 0;
  // A hand that wounds it again and again inside the same quarter.
  step(sim, 6, () => { longest = Math.max(longest, boss.staggerT); boss.hp = Math.max(boss.maxHp * 0.55, boss.hp - 1); });
  assert.ok(longest <= V6.stagger.time && boss.staggerT === 0);
});

test('6.0.0 stagger: a dazed leader goes straight for its move when it comes to, and every species has one that survives it', () => {
  const { sim, boss } = arena([lead('boar')]);
  boss.hp = boss.maxHp * 0.74;
  const seen = step(sim, V6.stagger.time + 1.5);
  assert.ok(seen.some(e => e.type === 'bossStunWarn'), 'the boar roars within a second and a half');
  for (const type of ['moleking', 'crowking', 'kingbeetle', 'bear', 'antking', 'frostfox', 'owl', 'hedgeking']) {
    const { sim, s, boss } = arena([lead(type)]);
    for (const share of [0.74, 0.49, 0.24]) {
      step(sim, V6.stagger.time + V6.stagger.gap + 0.5);
      if (!s.enemies.includes(boss)) break;
      boss.hp = boss.maxHp * share;
      const list = step(sim, 0.2).filter(e => e.type === 'bossStagger' && e.id === boss.id);
      assert.equal(list.length, 1, `${type} at ${share}`);
      assert.ok(!boss.hidden && !boss.flying, `${type} is within everybody's reach`);
    }
    step(sim, 5); assert.ok(Number.isFinite(boss.d) && Number.isFinite(boss.hp), type);
  }
});

test('6.0.0 stagger: an old run has neither the field nor the event; a flagged one plays the same twice and through a reload', () => {
  const old = arena([lead('boar')], { v6: false });
  for (let i = 0; i < 900 && !old.sim.state.enemies.some(e => e.boss); i++) old.sim.step(0.1);
  assert.ok(!old.sim.state.enemies.some(e => 'staggerT' in e));
  // The last wave of stage 1 by a scripted player, twice, and a third time from the save taken at its start.
  const run = save => {
    const sim = createSim({ seed: 52009, manualUpgrade: true, nearTowers: true, holdIntro: true, skill: 'good', save }), who = createPlayer(sim, { seed: 52009 }), log = [];
    let kept = null;
    for (let i = 0; i < 4200 && sim.state.chapter === 1 && sim.state.phase !== 'chapterClear' && sim.state.phase !== 'lost'; i++) {
      who.tick(0.1); sim.step(0.1);
      // (A steady hand besides the towers, so the leader loses its quarters whatever the tables say.)
      for (const e of sim.state.enemies) if (e.boss && e.hp > e.maxHp * 0.1) e.hp -= e.maxHp * 0.004;
      for (const e of sim.drainEvents()) if (e.type === 'bossStagger' || e.type === 'bossLeak') log.push([e.type, e.n, Math.round(sim.state.t * 60)]);
      if (!kept && sim.state.wave.latestIndex === 5) kept = structuredClone(sim.save());
    }
    return { log, kept, sim };
  };
  const a = run(null), b = run(null);
  assert.ok(a.log.some(x => x[0] === 'bossStagger')); assert.deepEqual(a.log, b.log);
  const replay = () => {
    const sim = createSim({ save: a.kept }), log = [];
    if (sim.retryWaits) { sim.step(0.1); sim.cmd({ type: 'callWave' }); }   // (a resumed wave waits for the player: sim/feel.js)
    for (let i = 0; i < 900; i++) { sim.step(0.1); for (const e of sim.state.enemies) if (e.boss && e.hp > e.maxHp * 0.1) e.hp -= e.maxHp * 0.004; for (const e of sim.drainEvents()) if (e.type === 'bossStagger') log.push(e); }
    assert.equal(sim.state.run.v6, true); return log;
  };
  const c = replay(); assert.ok(c.length); assert.deepEqual(c, replay());
});

test('6.0.0 a lost wave\'s supply is worth a building in a flagged run, and 4.0.0\'s own in an old one', () => {
  const s = (chapter, campaign) => ({ chapter, run: { campaign } });
  for (const campaign of [undefined, 'spring']) for (let stage = 1; stage <= 20; stage++) assert.ok(retryGiftFor(V6, s(stage, campaign)) >= retryGiftOf(stage));
  assert.ok(retryGiftFor(V6, s(2)) >= 300); assert.equal(retryGiftFor(null, s(2)), retryGiftOf(2));
  for (const v6 of [true, false]) {
    const sim = createSim({ seed: 3, manualUpgrade: true, v6 }); sim.cmd({ type: 'skipIntro' });
    for (let i = 0; i < 6000 && sim.state.phase !== 'lost'; i++) sim.step(0.1);
    assert.equal(sim.state.phase, 'lost');
    const before = sim.save().checkpoints.wave.money; sim.cmd({ type: 'retry', from: 'wave' });
    assert.equal(sim.state.money - before, v6 ? retryGiftFor(V6, sim.state) : retryGiftOf(1));
  }
});

test('6.0.0 stagger: a honey pot is worth most on a dazed leader, and says so', () => {
  const pot = dazed => {
    const { sim, s, boss } = arena([lead('boar')]);
    step(sim, 3);
    if (dazed) { boss.hp = boss.maxHp * 0.74; step(sim, 0.1); }
    s.hero.x = boss.x; s.hero.z = boss.z; s.hero.honeyCd = 0;
    const before = boss.hp;
    assert.equal(sim.cmd({ type: 'honey', targetId: boss.id }).ok, true);
    const e = step(sim, 1 / 60).find(x => x.type === 'honey');
    return { share: (before - boss.hp) / boss.maxHp, e };
  };
  const plain = pot(false), open = pot(true);
  assert.equal(plain.e.dazed, undefined); assert.equal(open.e.dazed, true);
  assert.ok(open.share >= V6.stagger.honey[0] * 0.99 && open.share > plain.share * 3, `${plain.share} ${open.share}`);
});
