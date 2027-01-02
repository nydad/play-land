// 6.0.0 살얼음 (package 짐승; docs/V6.md section 20, ANIMALS.md section 7). Owned by whoever owns the thing: its rules, one test each (section 7, 검사).
import test from 'node:test';
import assert from 'node:assert/strict';
import { WILD } from '../src/data/v6/wild/index.js';
import { LAY } from '../src/data/v6/wild/places.js';
import { stageFor, until } from '../tools/wild/scene.mjs';

test('6.0.0 살얼음: it comes on the field and is told of', () => {
  const { sim } = stageFor('ice');
  const seen = until(sim, 40, () => sim.state.wild?.ice?.length);
  assert.ok(sim.state.wild?.ice?.length, 'ice is there');
  assert.ok(seen.every(e => typeof e.type === 'string'));
  assert.ok(WILD.ice.text.icon);
});

test('6.0.0 살얼음: a ball carried over it is as heavy as a badger', () => {
  const { sim } = stageFor('ice', { others: ['ball'], spots: [{ thing: 'ice', path: 'N', d: 15.5, waves: [1], cracks: 1 }], add: [LAY.ball('N', 1.5)] });
  const seen = until(sim, 40).filter(e => e.type === 'iceCrack');
  assert.deepEqual([seen[0]?.by, seen[0]?.n], ['ball', 2]);
});
