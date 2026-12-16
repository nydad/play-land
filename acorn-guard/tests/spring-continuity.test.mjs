// 3.9.0 2부 continuity: a 3.8.0 save waiting on stage 4's clear (recorded by the 3.8.0 build's own tools/spring-boards.mjs --wait --seed=1, never
// re-recorded) resumes into stage 5 on 3.9.0's board for its seed, and stage 5 plays. The fixture is the bytes a 3.8.0 player holds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { DT } from '../src/data/constants.js';
import { CAMPAIGNS } from '../src/data/campaigns.js';
import { dealOf } from '../src/data/spring/layout.js';
import { createSaveStore, springSlot } from '../src/game/save.js';

const FIXTURE = JSON.parse(readFileSync(new URL('./_fixtures/spring-s5-from-380.json', import.meta.url), 'utf8'));
const SAVE_OPTIONS = { runId: 'aa00000000000009', manualUpgrade: true, holdIntro: false, nearTowers: true, autoBuild: false };

test('3.9.0 the 3.8.0 fixture is a waiting save: stage 4 cleared, waiting for 5', () => {
  assert.equal(FIXTURE.run.campaign, 'spring');
  assert.equal(FIXTURE.run.waitFor, 5);
  assert.equal(FIXTURE.checkpoints.wave.cleared, 4);
  assert.equal(FIXTURE.checkpoints.wave.chapter, 4);
  assert.ok(CAMPAIGNS.spring.built >= 5, 'stage 5 is built');
});

test('3.9.0 the title reads the 3.8.0 waiting save as a run to resume at stage 5', t => {
  t.mock.method(Date, 'now', () => 50000);
  const raw = JSON.stringify(FIXTURE), data = new Map([['acorn-guard-spring-v1', raw]]);
  const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => { data.set(k, String(v)); }, removeItem: k => { data.delete(k); } };
  const host = Object.assign(new EventTarget(), { document: new EventTarget(), localStorage: storage, navigator: {} });
  const saves = createSaveStore({ host, toast() {}, titleVisible: () => true, presentNotice: () => true });
  assert.deepEqual(springSlot(saves.readEntry('spring')), { stage: 5, waveIndex: 0 });
});

test('3.9.0 the 3.8.0 waiting save resumes into stage 5 on its deal, keeps its hero and towers, and stage 5 plays', () => {
  const sim = createSim({ save: structuredClone(FIXTURE), ...SAVE_OPTIONS }), s = sim.state;
  assert.equal(s.chapter, 5);
  assert.equal(s.run.waitFor, undefined, 'the wait is over');
  assert.deepEqual(s.openPaths, [...dealOf(FIXTURE.run.seed, 5).openPaths]);
  const towers = FIXTURE.checkpoints.wave.towers.map(t => t.plotId).sort();
  assert.deepEqual(s.towers.map(t => t.plotId).sort(), towers, 'the towers stand where 3.8.0 left them');
  assert.equal(s.hero.level, FIXTURE.checkpoints.wave.hero.level);
  const bot = createBot(sim, { skill: 'good' });
  let ticks = 0;
  while (ticks < 60 * 900 && s.chapter === 5 && s.phase !== 'gameOver' && !(s.phase === 'chapterClear')) { bot.tick?.(DT); sim.step(DT); sim.drainEvents(); ticks++; }
  assert.ok(s.stats.kills > FIXTURE.checkpoints.wave.stats.kills, 'stage 5 sends animals and they fall');
  assert.ok(s.wave.latestIndex >= 1, 'stage 5 gets past its first wave');
});
