// 3.2.1 관리자 모드: "admin 기능으로 돈 100만 추가 되는 기능넣어줘". The gift in the middle of a wave and its reload: tests/resume.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { ADMIN } from '../src/data/constants.js';

test('adminMoney adds a million acorns, marks the run as helped, and a reload keeps them', () => {
  assert.equal(ADMIN.money, 1000000);
  const sim = createSim({ seed: 3, holdIntro: true });
  assert.equal(sim.cmd({ type: 'adminMoney' }).reason, 'phase', 'not over the briefing');
  sim.cmd({ type: 'skipIntro' });
  const before = sim.state.money;
  assert.equal(sim.cmd({ type: 'adminMoney' }).ok, true);
  assert.equal(sim.state.money, before + 1000000);
  assert.equal(sim.state.run.assisted, true);
  const again = createSim({ seed: 3, holdIntro: true, save: JSON.parse(JSON.stringify(sim.save())) });
  assert.equal(again.state.money, before + 1000000);
  assert.equal(again.state.run.assisted, true);
});
