// 6.0.0 까치밥 감나무 (package 호랑이와 감나무; docs/V6.md section 20, ANIMALS.md section 6). Owned by whoever owns the thing: its rules, one test each (section 6, 검사).
import test from 'node:test';
import assert from 'node:assert/strict';
import { WILD } from '../src/data/v6/wild/index.js';
import { stageFor, until } from '../tools/wild/scene.mjs';

test('6.0.0 까치밥 감나무: it comes on the field and is told of', () => {
  const { sim } = stageFor('tree');
  const seen = until(sim, 40, () => sim.state.wild?.tree?.length);
  assert.ok(sim.state.wild?.tree?.length, 'tree is there');
  assert.ok(seen.every(e => typeof e.type === 'string'));
  assert.ok(WILD.tree.text.icon);
});
