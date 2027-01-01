// 6.0.0 손과 눈 (src/sim/feel.js, src/data/v6/feel.js, src/view/{beats,tower-steps}.js, src/ui/{beats,result}.js; owner: FEEL; docs/V6.md section 12).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { TOWERS } from '../src/data/towers.js';
import { WAVE } from '../src/data/constants.js';

const off = { V6: { feel: null } };
const build = sim => {
  const s = sim.state, p = s.plots.find(q => q.open && !q.towerId);
  s.hero.x = p.padX; s.hero.z = p.padZ; s.money += 1000;
  for (let i = 0; i < 10; i++) sim.step(0.05);
  assert.deepEqual(sim.cmd({ type: 'build', plotId: p.id, family: 'sling' }), { ok: true });
  return [p.id, s.towers.at(-1)];
};
test('6.0.0 겨냥: with no table a tower starts on its family\'s own aim, and an old run never takes the crowd aim', () => {
  for (const sim of [createSim({ seed: 35, data: off }), createSim({ seed: 35, v6: false })]) {
    sim.cmd({ type: 'skipIntro' }); sim.step(0.1);
    const [plotId, t] = build(sim);
    assert.equal(t.targetMode, TOWERS.sling.target ?? 'first');
    assert.deepEqual(sim.cmd({ type: 'targetMode', plotId, mode: 'crowd' }), { ok: false, reason: 'badArg' });
    assert.equal(sim.cmd({ type: 'targetMode', plotId, mode: 'last' }).ok, true);
  }
});
test('6.0.0 다시 하기: with no table a retried wave keeps 4.0.0\'s clock', () => {
  const sim = createSim({ seed: 36, data: off }), s = sim.state;
  sim.cmd({ type: 'skipIntro' });
  for (let i = 0; i < 6000 && s.phase !== 'lost'; i++) sim.step(0.1);
  assert.equal(s.phase, 'lost');
  assert.equal(sim.cmd({ type: 'retry', from: 'wave' }).ok, true);
  assert.ok(Math.abs(s.wave.nextIn - WAVE.retry) < 1e-9);
  assert.equal(sim.retryWaits, false);
  assert.equal(sim.callPrize, null);
});
