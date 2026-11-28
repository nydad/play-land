import test from 'node:test';
import assert from 'node:assert/strict';
import { practiceSim } from '../src/game/practice.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { DT } from '../src/data/constants.js';

// The `?chapter=N` practice jump builds a checkpoint by hand. Every persisted
// field the loader requires (wave modifiers, luck and depth state) must be
// present, or the jump lands on a bad-save screen instead of the chapter.
test('practice jumps load every chapter and keep running', () => {
  for (let chapter = 1; chapter <= CHAPTERS.length; chapter++) {
    const sim = practiceSim(chapter, { seed: 7 });
    for (let i = 0; i < Math.round(10 / DT); i++) sim.step(DT);
    const s = sim.state;
    assert.equal(s.chapter, chapter, `chapter ${chapter} jump starts in its own chapter`);
    assert.ok(!s.badSave, `chapter ${chapter} jump is not a bad save`);
    assert.notEqual(s.phase, 'lost', `chapter ${chapter} jump does not start lost`);
    if (chapter > 1) assert.ok(s.towers.length > 0, `chapter ${chapter} jump has its garrison`);
  }
});
