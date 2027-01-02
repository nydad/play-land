// 6.0.0 왕거미 (package 짐승; docs/V6.md section 20, ANIMALS.md section 3). Owned by whoever owns the thing: its rules, one test each (section 3, 검사).
import test from 'node:test';
import assert from 'node:assert/strict';
import { WILD } from '../src/data/v6/wild/index.js';
import { stageFor, until } from '../tools/wild/scene.mjs';

test('6.0.0 왕거미: it comes on the field and is told of', () => {
  const { sim } = stageFor('spider');
  const seen = until(sim, 40, () => sim.state.wild?.spider?.length);
  assert.ok(sim.state.wild?.spider?.length, 'spider is there');
  assert.ok(seen.every(e => typeof e.type === 'string'));
  assert.ok(WILD.spider.text.icon);
});
