// 6.0.0 길막, 꿀범벅, 문 앞 3초 (src/sim/hands.js, src/data/v6/hands.js; owner: HANDS; docs/V6.md section 12).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { practiceSim } from '../src/game/practice.js';

const off = { V6: { hands: null, dust: null } };
test('6.0.0 길막·문 앞 3초: with no table (data.V6.hands null) nobody is held and the first bite falls at once', () => {
  const sim = createSim({ seed: 32, data: off }), s = sim.state, road = sim.map.paths.find(p => s.openPaths.includes(p.id) && !p.air);
  sim.cmd({ type: 'skipIntro' });
  let bitten = false;
  for (let i = 0; i < 4000 && !bitten; i++) {
    if (s.phase === 'build' && s.wave.canCall) sim.cmd({ type: 'ready' });
    sim.step(0.05);
    assert.equal(sim.hold, null);
    for (const e of s.enemies) assert.equal(e.gnaw, undefined);
    for (const e of sim.drainEvents()) {
      assert.ok(!['holdStart', 'holdEnd', 'doorStart', 'doorSaved'].includes(e.type), e.type);
      if (e.type === 'leak') bitten = true;
    }
  }
  assert.ok(road && bitten);
});
test('6.0.0 꿀범벅: with no table the screen gets no preview, and a pot at nobody falls on his own feet as it did', () => {
  const sim = practiceSim(3, { seed: 33, skill: 'good', data: off });
  sim.cmd({ type: 'skipIntro' });
  for (let i = 0; i < 900 && sim.state.phase !== 'wave'; i++) sim.step(0.1);
  assert.equal(sim.potAim(), null);
  sim.state.enemies.length = 0; sim.drainEvents();
  assert.equal(sim.cmd({ type: 'honey' }).ok, true);
  const pot = sim.drainEvents().find(e => e.type === 'honey');
  assert.equal(pot.hits, 0);
  assert.ok(!Object.hasOwn(pot, 'refund'));
  assert.deepEqual([pot.x, pot.z], [sim.state.hero.x, sim.state.hero.z]);
});
