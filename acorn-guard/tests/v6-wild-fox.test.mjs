// 6.0.0 흉내쟁이 여우 (package 짐승; docs/V6.md section 20, ANIMALS.md section 4). Owned by whoever owns the thing: its rules, one test each (section 4, 검사).
import test from 'node:test';
import assert from 'node:assert/strict';
import { WILD } from '../src/data/v6/wild/index.js';
import { stageFor, until } from '../tools/wild/scene.mjs';

test('6.0.0 흉내쟁이 여우: it comes on the field and is told of', () => {
  const { sim } = stageFor('fox');
  const seen = until(sim, 40, () => sim.state.wild?.fox?.length);
  assert.ok(sim.state.wild?.fox?.length, 'fox is there');
  assert.ok(seen.every(e => typeof e.type === 'string'));
  assert.ok(WILD.fox.text.icon);
});
