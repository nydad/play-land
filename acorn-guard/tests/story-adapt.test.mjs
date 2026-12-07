// 3.4.3 도토리 수급 대비 체력 (data/story-adapt.js, sim/waves.js adaptOf) and the story's star step past ★10 (STAR.lateFrom/latePrice).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { adaptOf } from '../src/sim/waves.js';
import { practiceSim } from '../src/game/practice.js';
import { STORY_ADAPT } from '../src/data/story-adapt.js';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} differs from ${b}`);
// The context adaptOf reads: the mode, the stage, the run, what the board cost and the wallet.
const held = ({ chapter = 10, money = 0, invested = 0, paid = 0, mode = 'story', run = {}, data = {} } = {}) =>
  ({ s: { mode, chapter, run, money, towers: [{ invested }], plots: [{ paid }] }, data });
const E = STORY_ADAPT.expected;

test('3.4.3 adaptOf: held acorns against the stage opening board, ^0.8, never below 1, capped at 3', () => {
  assert.deepEqual([STORY_ADAPT.from, STORY_ADAPT.alpha, STORY_ADAPT.cap], [6, 0.8, 3]);
  assert.equal(E.length, 22);
  for (let st = 3; st <= 21; st++) assert.ok(E[st] > E[st - 1], 'expected boards grow stage by stage');
  // The wallet, the towers and the pads' part payments all count.
  close(adaptOf(held({ chapter: 10, money: E[10] }), 0), 1);
  close(adaptOf(held({ chapter: 10, money: E[10], invested: E[10] }), 0), 2 ** 0.8);
  close(adaptOf(held({ chapter: 10, invested: E[10], paid: E[10] }), 0), 2 ** 0.8);
  // Over the stage's six waves the expectation walks to the next stage's opening.
  const mid = (E[10] + E[11]) / 2;
  close(adaptOf(held({ chapter: 10, money: 2 * mid }), 3), 2 ** 0.8);
  close(adaptOf(held({ chapter: 20, money: 2 * E[21] }), 6), 2 ** 0.8);
  // A poorer board meets the stage as tuned; a very rich one at most three times the health.
  assert.equal(adaptOf(held({ chapter: 10, money: E[10] / 2 }), 0), 1);
  assert.equal(adaptOf(held({ chapter: 10, money: 100 * E[10] }), 0), STORY_ADAPT.cap);
});

test('3.4.3 adaptOf leaves stages 1-5, practice-opened stages, the receipts run and the endless forest alone', () => {
  const rich = { money: 10 * E[12] };
  for (let st = 1; st < STORY_ADAPT.from; st++) assert.equal(adaptOf(held({ ...rich, chapter: st }), 2), 1, 'stage ' + st);
  assert.ok(adaptOf(held({ ...rich, chapter: STORY_ADAPT.from }), 0) > 1);
  // A stage opened from a practice board (stage-check, ?chapter=N, the admin jump) and every stage before it play as tuned; the next adapts.
  assert.equal(adaptOf(held({ ...rich, chapter: 12, run: { practiceStart: 12 } }), 0), 1);
  assert.ok(adaptOf(held({ ...rich, chapter: 12, run: { practiceStart: 11 } }), 0) > 1);
  assert.equal(adaptOf(held({ ...rich, chapter: 12, data: { adapt: false } }), 0), 1);
  assert.equal(adaptOf(held({ ...rich, chapter: 12, mode: 'endless' }), 0), 1);
});

// Two copies of one stage-7 board, one still marked as opened from practice: the same wave, the same animals, the same seed.
function twins(money) {
  const save = practiceSim(7, { seed: 3 }).save();
  save.checkpoints.wave.money = money;
  const kept = structuredClone(save), played = structuredClone(save);
  delete played.run.practiceStart;
  return [kept, played].map(s => createSim({ save: s, practice: true, manualUpgrade: true }));
}
// Run until the first ordinary animal of the first wave walks out: its health and the wave's factor.
function firstAnimal(sim) {
  for (let i = 0; i < 60 * 120; i++) {
    const s = sim.state;
    if (s.phase === 'chapterIntro') sim.cmd({ type: 'skipIntro' });
    else if (s.wave.canCall) sim.cmd({ type: 'callWave' });
    sim.step(1 / 60);
    const e = sim.drainEvents().find(e => e.type === 'spawn' && !e.boss && e.enemy !== 'toad');
    if (e) return { type: e.enemy, hp: s.enemies.find(x => x.id === e.id).maxHp };
  }
  throw Error('no animal walked out');
}

test('3.4.3 a rich continuous run meets the stage\'s animals at the factor; a practice-opened stage stays as tuned and a reload replays it', () => {
  const money = 3 * E[7];
  const [kept, played] = twins(money);
  const board = played.state.towers.reduce((v, t) => v + t.invested, 0) + played.state.plots.reduce((v, p) => v + (p.paid ?? 0), 0);
  const factor = Math.min(STORY_ADAPT.cap, ((board + money) / E[7]) ** STORY_ADAPT.alpha);
  assert.ok(factor > 1.5, 'the test board must be well ahead of the stage');
  const a = firstAnimal(kept), b = firstAnimal(played);
  assert.equal(a.type, b.type);
  close(b.hp / a.hp, factor, 1e-9);
  // A save loaded mid-wave (and a retry, which restores the same checkpoint) replays the wave from the checkpoint taken before the factor:
  // the same animal at the same health.
  const back = createSim({ save: played.save(), practice: true, manualUpgrade: true });
  const again = firstAnimal(back);
  assert.equal(again.type, b.type);
  close(again.hp, b.hp, 1e-12);
});
