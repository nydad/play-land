// 6.0.0 흙먼지 떼 (src/sim/dust.js, src/data/v6/dust.js; owner: THREAT; docs/V6.md section 12).
import test from 'node:test';
import assert from 'node:assert/strict';
import { practiceSim } from '../src/game/practice.js';
import { createBot } from '../src/sim/bot.js';

test('6.0.0 흙먼지: with no table (data.V6.dust null) a horde runs bare, as it did', () => {
  const sim = practiceSim(2, { seed: 31, skill: 'good', data: { V6: { dust: null } } }), bot = createBot(sim, { skill: 'good', seed: 5 }), started = [];
  let dusty = 0;
  sim.cmd({ type: 'skipIntro' });
  for (let i = 0; i < 2400 && started.length < 2; i++) {
    bot.tick(0.1); sim.step(0.1);
    for (const e of sim.drainEvents()) {
      assert.notEqual(e.type, 'dustOpen');
      if (e.type === 'hordeStart') started.push(e);
    }
    for (const e of sim.state.enemies) if (e.dusty) dusty++;
  }
  assert.ok(started.length, 'a horde came');
  assert.ok(started.every(e => !Object.hasOwn(e, 'dust')));
  assert.equal(dusty, 0);
});
