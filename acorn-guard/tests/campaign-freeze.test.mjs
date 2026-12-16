// 3.8.0 봄숲 (M2-build §3.8): the campaign frame leaves 1부 and endless exactly where they were. CAMPAIGNS.winter holds the live 1부 tables
// themselves and every rule value is the constant it names, so a 1부 or endless run reads what 3.7.0 read.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CAMPAIGNS, rulesOf, campaignOf, strengthOf, boardOf, runOver } from '../src/data/campaigns.js';
import { MAP } from '../src/data/map.js';
import { ENDLESS_MAP } from '../src/data/endless-forest.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { TOAD, WAVE, PERK_RULE } from '../src/data/constants.js';
import { SURPRISE_FROM } from '../src/data/omens.js';
import { STORY_STAGES } from '../src/data/late.js';
import { createSim } from '../src/sim/index.js';

test('3.8.0 the winter campaign holds the live 1부 tables, not copies', () => {
  const { data } = CAMPAIGNS.winter;
  assert.equal(data.MAP, MAP);
  assert.equal(data.WAVES, WAVES);
  assert.equal(data.CHAPTERS, CHAPTERS);
  assert.equal(data.TUNING, TUNING);
});

test('3.8.0 every winter rule value is the constant it names', () => {
  const w = CAMPAIGNS.winter;
  assert.equal(w.toadFrom, TOAD.storyFrom);
  assert.equal(w.champ.wave, WAVE.champFrom);
  assert.equal(w.keystoneFrom, PERK_RULE.keystoneFrom);
  for (const kind of ['wanted', 'ambush', 'affix']) assert.equal(w.surprises[kind], SURPRISE_FROM, kind);
  assert.equal(w.final, STORY_STAGES);
  assert.equal(w.built, STORY_STAGES);
  assert.equal(w.stages, STORY_STAGES);
  assert.equal(w.strength, null);
  assert.ok(w.late && w.adapt && w.omens && w.visitors && w.snow && !w.deal);
  assert.ok(Object.isFrozen(w) && Object.isFrozen(w.data) && Object.isFrozen(w.surprises));
});

test('3.8.0 a 1부 sim and an endless sim play by CAMPAIGNS.winter on their 3.7.0 boards', () => {
  const story = createSim({ seed: 3 }), endless = createSim({ seed: 3, mode: 'endless' });
  assert.equal(story.rules, CAMPAIGNS.winter);
  assert.equal(endless.rules, CAMPAIGNS.winter);
  assert.equal(story.map, MAP);
  assert.equal(endless.map, ENDLESS_MAP);
  assert.equal(story.state.run.campaign, undefined);
  assert.equal(endless.state.run.campaign, undefined);
  assert.equal(story.openRegions, null);
  // The UI's accessors agree with the sim.
  assert.equal(campaignOf(story.state), 'winter');
  assert.equal(campaignOf(endless.state), null);
  assert.equal(rulesOf(story.state), CAMPAIGNS.winter);
  assert.equal(rulesOf(endless.state), CAMPAIGNS.winter);
  assert.equal(boardOf(story.state), MAP);
  assert.equal(boardOf(endless.state), ENDLESS_MAP);
  for (const chapter of [1, 4, 9, 20]) assert.equal(strengthOf({ mode: 'story', chapter, run: {} }), chapter);
  assert.equal(runOver(story.state), false);
});

test('3.8.0 a spring sim plays by CAMPAIGNS.spring and stores its campaign', () => {
  const sim = createSim({ seed: 3, campaign: 'spring' });
  assert.equal(sim.rules, CAMPAIGNS.spring);
  assert.equal(sim.state.run.campaign, 'spring');
  assert.equal(campaignOf(sim.state), 'spring');
  assert.equal(boardOf(sim.state), sim.map);
  // An endless run ignores the campaign argument.
  assert.equal(createSim({ seed: 3, mode: 'endless', campaign: 'spring' }).rules, CAMPAIGNS.winter);
});
