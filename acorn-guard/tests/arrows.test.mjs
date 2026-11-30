import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { roadGuide } from '../src/view/framing.js';

// Playtest 3.0.0: the ground arrows guide a stage's briefing, build time and first wave, then stay hidden.
test('ground arrows guide only until the second wave of each stage starts', () => {
  const s = createSim({ seed: 3 }).state;
  assert.equal(roadGuide({ ...s, wave: { ...s.wave, latestIndex: -1 } }), true);
  assert.equal(roadGuide({ ...s, wave: { ...s.wave, latestIndex: 0 } }), true);
  assert.equal(roadGuide({ ...s, wave: { ...s.wave, latestIndex: 1 } }), false);
  assert.equal(roadGuide({ ...s, wave: { ...s.wave, latestIndex: 5 } }), false);
  assert.equal(roadGuide({ ...s, mode: 'endless', wave: { ...s.wave, latestIndex: -1 } }), false);
});
