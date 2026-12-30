import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FrameBudget, MenuCadence, VisorBudget } from '../src/quality.js';

test('30 Hz power save holds detail while an irregular 30 Hz cadence reduces cost', () => {
  const idle = new MenuCadence(),
    limited = new FrameBudget();
  for (let i = 0; i < 40; i++) idle.sample(i % 7 ? 33.5 : 32.4);
  assert.equal(idle.capped, true);
  limited.menuCapped = idle.capped;
  const probe = new FrameBudget();
  for (let i = 0; i < 400; i++) {
    limited.sample(i % 5 ? 33.3 : 34);
    probe.sample(1000 / 30);
  }
  assert.equal(limited.level, 0);
  assert.equal(probe.level, 1);
  for (let i = 0; i < 90; i++) limited.sample(i % 2 ? 16.7 : 50);
  assert.equal(limited.level, 4);
  assert.equal(limited.unplayable, false);
  for (let i = 0; i < 40; i++) idle.sample(16.6);
  assert.equal(idle.capped, false);
});

test('ignore individual stalls, detect continuous overload and allow a clean restart', () => {
  const budget = new FrameBudget();
  for (let i = 0; i < 220; i++) budget.sample(i % 43 ? 16.7 : 240);
  assert.equal(budget.unplayable, false);
  assert.equal(budget.level, 0);
  for (let i = 0; i < 6; i++) budget.sample(180);
  assert.equal(budget.unplayable, true);
  budget.reset();
  assert.equal(budget.unplayable, false);
  for (let i = 0; i < 120; i++) budget.sample(65);
  assert.equal(budget.level, budget.max);
  assert.equal(budget.unplayable, true);
  budget.reset();
  for (let i = 0; i < 1300; i++) budget.sample(16.67);
  assert.equal(budget.level, 0);
  assert.equal(budget.unplayable, false);
});

test('combine the gloves once only under sustained first-person compositor load', () => {
  const budget = new VisorBudget();
  for (let i = 0; i < 180; i++) {
    assert.equal(budget.sample(i % 18 ? 16.67 : 120, true, 4), false);
  }
  for (let i = 0; i < 120; i++) assert.equal(budget.sample(33.34, true, 4), false);
  for (let i = 0; i < 120; i++) assert.equal(budget.sample(54, false, 4), false);
  for (let i = 0; i < 120; i++) assert.equal(budget.sample(54, true, 1), false);
  for (let i = 0; i < 5; i++) assert.equal(budget.sample(55, true, 3), false);
  assert.equal(budget.sample(350, true, 3), false);
  for (let i = 0; i < 5; i++) assert.equal(budget.sample(42, true, 3), false);
  assert.equal(budget.sample(41, true, 3), true);
  for (let i = 0; i < 150; i++) assert.equal(budget.sample(60, true, 3), false);
});
