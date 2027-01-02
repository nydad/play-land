// 6.0.0 호박 멘 개미 떼 (package 떼; docs/V6.md section 20, ANIMALS.md section 1). Owned by whoever owns the thing: its rules, one test each (section 1, 검사).
import test from 'node:test';
import assert from 'node:assert/strict';
import { WILD } from '../src/data/v6/wild/index.js';
import { stageFor, until } from '../tools/wild/scene.mjs';

test('6.0.0 호박 멘 개미 떼: it comes on the field and is told of', () => {
  const { sim } = stageFor('ball');
  const seen = until(sim, 40, () => sim.state.wild?.ball?.length);
  assert.ok(sim.state.wild?.ball?.length, 'ball is there');
  assert.ok(seen.every(e => typeof e.type === 'string'));
  assert.ok(WILD.ball.text.icon);
});
