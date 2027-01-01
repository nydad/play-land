// 6.0.0 싹쓸이 선물, 합체, the one link (src/sim/combine.js, src/data/v6/combine.js; owner: CARDS; docs/V6.md section 12).
import test from 'node:test';
import assert from 'node:assert/strict';
import { practiceSim } from '../src/game/practice.js';
import { createBot } from '../src/sim/bot.js';

test('6.0.0 합체·선물: with no table (data.V6.combine null) no card has a big form and no sweep opens an offer', () => {
  const sim = practiceSim(4, { seed: 34, skill: 'good', data: { V6: { combine: null } } }), bot = createBot(sim, { skill: 'good', seed: 5 });
  let cues = 0;
  sim.cmd({ type: 'skipIntro' });
  for (let i = 0; i < 1500; i++) {
    bot.tick(0.1); sim.step(0.1);
    for (const e of sim.drainEvents()) {
      assert.ok(!['sweepGift', 'formMade', 'cardLink'].includes(e.type), e.type);
      if (e.type === 'cardEffect') { cues++; assert.ok(!Object.hasOwn(e, 'form')); }
      if (e.type === 'awakening') assert.ok(!Object.hasOwn(e, 'form'));
    }
  }
  for (const id of ['splitCone', 'rollNut', 'trapDomino', 'puddle', 'birdFall', 'strawDance', 'babyBee', 'venomZap', 'mirrorLink']) assert.equal(sim.formInfo(id), null, id);
  for (const t of sim.state.towers) assert.equal(sim.formHint(t.id), null);
  assert.ok(cues > 0, 'the plain cards did their thing');
});
