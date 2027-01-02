// 6.0.0 호랑이 대장 (package 호랑이와 감나무; docs/V6.md section 20, ANIMALS.md section 5). Owned by whoever owns the thing: its rules, one test each (section 5, 검사).
import test from 'node:test';
import assert from 'node:assert/strict';
import { WILD } from '../src/data/v6/wild/index.js';
import { LAY } from '../src/data/v6/wild/places.js';
import { stageFor, until } from '../tools/wild/scene.mjs';

test('6.0.0 호랑이 대장: it comes on the field and is told of', () => {
  const { sim } = stageFor('tiger');
  const seen = until(sim, 40, () => sim.state.wild?.tiger?.length);
  assert.ok(sim.state.wild?.tiger?.length, 'tiger is there');
  assert.ok(seen.every(e => typeof e.type === 'string'));
  assert.ok(WILD.tiger.text.icon);
});

test('6.0.0 호랑이 대장: led to a persimmon tree with fruit on it, it runs home over its own ants', () => {
  const { sim, s } = stageFor('tiger', { stage: 3, others: ['tree'], spots: [{ thing: 'tree', path: 'W', d: 23, waves: [1] }], add: [LAY.tiger('W', 1.5), LAY.ants('W', 90, 3)] });
  until(sim, 20, () => s.wild?.tree);
  const t = s.wild.tree[0], l = Math.hypot(t.rx - t.x, t.rz - t.z), ux = (t.rx - t.x) / l, uz = (t.rz - t.z) / l;
  // He waits by the trunk, and is on the other side of it when the ring has stopped.
  const seen = until(sim, 40, () => false, () => { const k = s.wild.tiger?.[0]?.ring === 2 ? -3 : 1.1; s.hero.x = t.x + ux * k; s.hero.z = t.z + uz * k; }), of = type => seen.filter(e => e.type === type);
  assert.deepEqual(of('treeRam').map(e => e.by), ['tiger'], 'once');
  assert.equal(of('tigerScared').length, 1);
  const i = seen.findIndex(e => e.type === 'tigerScared');
  assert.ok(seen.slice(i).some(e => e.type === 'tigerSmell'), 'and it comes back for him');
});
