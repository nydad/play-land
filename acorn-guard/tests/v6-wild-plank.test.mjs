// 6.0.0 판자 든 들쥐 떼 (package 떼; docs/V6.md section 20, ANIMALS.md section 2). Owned by whoever owns the thing: its rules, one test each (section 2, 검사).
import test from 'node:test';
import assert from 'node:assert/strict';
import { WILD } from '../src/data/v6/wild/index.js';
import { LAY } from '../src/data/v6/wild/places.js';
import { sampleRoute } from '../src/sim/world.js';
import { stageFor, until } from '../tools/wild/scene.mjs';

test('6.0.0 판자 든 들쥐 떼: it comes on the field and is told of', () => {
  const { sim } = stageFor('plank');
  const seen = until(sim, 40, () => sim.state.wild?.plank?.length);
  assert.ok(sim.state.wild?.plank?.length, 'plank is there');
  assert.ok(seen.every(e => typeof e.type === 'string'));
  assert.ok(WILD.plank.text.icon);
});

test('6.0.0 판자 든 들쥐 떼: a ball kicked into their backs sends the chain down the road', () => {
  const { sim, s, route } = stageFor('plank', { others: ['ball'], add: [LAY.planks('N', 1.5), LAY.ball('N', 6)], rule: { push: { r: 0, v: 99 } } }), run = sec => until(sim, sec);
  // (He can not push one himself here. Once the dust is gone from the ball.)
  until(sim, 40, () => s.wild?.ball?.[0]?.crew >= 12 && !s.enemies.some(e => e.trick === 'carry' && e.dusty));
  const b = s.wild.ball[0];
  for (const e of s.enemies) if (e.trick === 'carry') e.stunned = 9;
  until(sim, 2, () => b.state === 'lying');
  assert.equal(b.state, 'lying', 'its crew is down');
  Object.assign(s.hero, sampleRoute(route, b.d - 2.5, {}));
  const seen = until(sim, 2, () => b.state === 'roll', () => sim.setMove(Math.sin(b.yaw), Math.cos(b.yaw)));
  sim.setMove(0, 0); seen.push(...run(4));
  assert.ok(seen.some(e => e.type === 'ballKick' && !e.up), 'the way he ran');
  assert.ok(seen.some(e => e.type === 'plankPush' && e.by === 'ball' && e.dir === 1));
  assert.ok(seen.find(e => e.type === 'plankEnd').n >= 5, 'more than the ball itself has touched');
});
