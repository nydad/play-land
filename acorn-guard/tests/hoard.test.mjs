import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { select } from '../src/sim/combat.js';
import { spawn } from '../src/sim/enemies.js';
import { CAMPAIGNS, barnDanger, campaignOf, rulesOf } from '../src/data/campaigns.js';
import { HOARD, HOARD_MAP, HOARD_WAVES } from '../src/data/hoard.js';
import { MAP } from '../src/data/map.js';
import { TOWER_ORDER, levelCost } from '../src/data/towers.js';
import { makeTally } from '../src/ui/hoard.js';

const start = (options = {}) => {
  const sim = createSim({ seed: 1, campaign: 'hoard', manualUpgrade: true, nearTowers: true, holdIntro: true, ...options });
  sim.cmd({ type: 'skipIntro' }); return sim;
};
// Stands the hero on a site and builds there.
function build(sim, id, family) {
  const plot = sim.state.plots.find(p => p.id === id);
  sim.state.hero.x = plot.x + 1.4; sim.state.hero.z = plot.z; sim.setMove(0, 0); sim.step(0.25); sim.step(0.25);
  return sim.cmd({ type: 'build', plotId: id, family });
}
// Runs until `done(event)` says so (or the clock runs out) and returns the events seen.
function until(sim, done, seconds = 300) {
  const seen = [];
  for (let i = 0; i < seconds * 60; i++) { sim.step(1 / 60); for (const e of sim.drainEvents()) { seen.push(e); if (done(e)) return seen; } }
  return seen;
}

test('hoard: the trial is its own campaign and no other run has its rules', () => {
  const sim = start();
  assert.equal(campaignOf(sim.state), 'hoard'); assert.ok(rulesOf(sim.state).hoard);
  for (const options of [{}, { campaign: 'spring' }, { mode: 'endless' }]) {
    const other = createSim({ seed: 1, ...options });
    assert.equal(rulesOf(other.state).hoard, undefined);
    assert.equal(barnDanger(other.state), false);
  }
  for (const id of ['winter', 'spring']) for (const key of ['hoard', 'levels', 'sells', 'rush', 'fever', 'lucky', 'stars', 'waveBonus', 'advice', 'skills', 'look'])
    assert.equal(CAMPAIGNS[id][key], undefined, id + '.' + key);
  assert.equal(HOARD_MAP.plots.length, MAP.plots.length - 2); assert.equal(MAP.plots.some(p => p.id === 'F1'), true);
});

test('hoard: it opens on a theft, and an animal nobody chases takes the acorns home', () => {
  const sim = start(), s = sim.state, thief = s.enemies[0];
  assert.equal(thief.home, true); assert.equal(thief.pouch, HOARD.first.sack);
  thief.hp = thief.maxHp = 1e6;
  const before = s.money, seen = until(sim, e => e.type === 'thiefHome', 60);
  assert.equal(seen.at(-1).value, HOARD.first.sack); assert.equal(s.money, before); assert.equal(s.enemies.includes(thief), false);
});

test('hoard: an entry takes its bite out of the purse, runs back, and falls with exactly what it took', () => {
  const sim = start(), s = sim.state;
  const bite = until(sim, e => e.type === 'leak' && !e.opening, 120).at(-1);
  assert.ok(bite.bite > 0 && bite.bite <= 20); assert.equal(bite.hp, s.money);
  const thief = s.enemies.find(e => e.id === bite.id);
  assert.equal(thief.home, true); assert.equal(thief.pouch, bite.bite); assert.equal(thief.pathId, 'N~');
  thief.hp = 0.1; s.hero.x = thief.x; s.hero.z = thief.z;
  const kill = until(sim, e => e.type === 'kill' && e.id === bite.id, 5).at(-1);
  assert.equal(kill.sack, bite.bite); assert.equal(kill.value, bite.bite + HOARD.coins.mouse);
});

test('hoard: an arrival at an empty barn is the loss, and only that', () => {
  const sim = start(), s = sim.state; s.money = 0;
  for (let i = 0; i < 20; i++) sim.step(0.25);
  assert.notEqual(s.phase, 'lost');
  const seen = [];
  for (let i = 0; i < 120 * 60 && s.phase !== 'lost'; i++) { s.coins.length = 0; s.money = 0; sim.step(1 / 60); seen.push(...sim.drainEvents()); }
  assert.equal(s.phase, 'lost'); assert.equal(seen.find(e => e.type === 'barnEmpty').enemy, 'mouse');
});

test('hoard: towers stop at the last priced level, cannot be sold, and every family can be built from the start', () => {
  const sim = start(), s = sim.state; s.enemies[0].hp = 1e6; s.money = 5000;
  assert.deepEqual([...s.unlocked].sort(), [...TOWER_ORDER].sort());
  assert.equal(build(sim, 'N3', 'sling').ok, true);
  assert.equal(s.money, 5000 - levelCost('sling', 1)); sim.step(0.1);
  assert.equal(sim.cmd({ type: 'upgrade', plotId: 'N3' }).ok, true);
  assert.equal(s.money, 5000 - levelCost('sling', 1) * 2.5); sim.step(0.1);
  assert.equal(sim.cmd({ type: 'upgrade', plotId: 'N3' }).reason, 'maxed');
  assert.equal(sim.cmd({ type: 'sell', plotId: 'N3' }).reason, 'locked');
});

test('hoard: nothing unearned is paid: no level, card, fever, lucky star, crate or wave bonus in a whole run', () => {
  const sim = start(), s = sim.state; s.money = 1e6; const kinds = new Set();
  for (const [id, family] of [['N3', 'sling'], ['F4', 'cannon'], ['A1', 'sling']]) assert.equal(build(sim, id, family).ok, true);
  for (let i = 0; i < 400 * 60 && !['lost', 'chapterClear', 'victory'].includes(s.phase); i++) {
    if (i % 30 === 0) { s.money = 1e6; for (const e of s.enemies) if (e.d > 20) e.hp = Math.min(e.hp, 0.5); }
    sim.step(1 / 60); for (const e of sim.drainEvents()) { kinds.add(e.type); if (e.type === 'waveClear') assert.equal(e.bonus, 0); }
  }
  assert.equal(s.phase, 'chapterClear'); assert.equal(s.wave.latestIndex, HOARD_WAVES[0].length - 1);
  for (const kind of ['levelUp', 'perkOffer', 'fever', 'luckyUpgrade', 'crateDrop', 'jackpot', 'toad', 'victory', 'rush']) assert.equal(kinds.has(kind), false, kind);
});

test('hoard: the end card counts sacks won back and lost, and names who came last', () => {
  const tally = makeTally(), s = { phase: 'chapterClear', money: 300, wave: { latestIndex: 6, total: 7 }, coins: [], enemies: [] };
  tally.see({ type: 'kill', enemy: 'boar', boss: true, sack: 163 }); tally.see({ type: 'thiefHome', enemy: 'mouse', value: 20 });
  const won = tally.end(s);
  assert.equal(won.title, '300개 지켰다'); assert.deepEqual(won.lines, ['멧돼지한테서 163개를 되찾았다', '되찾은 도토리 163 · 놓친 도토리 20']);
  tally.reset(); tally.see({ type: 'barnEmpty', enemy: 'weasel' });
  assert.deepEqual(tally.end({ ...s, phase: 'lost', money: 0 }).lines, ['빈 곳간에 족제비가 들어왔다', '되찾은 도토리 0 · 놓친 도토리 0']);
  tally.reset(); tally.see({ type: 'kill', enemy: 'mouse', sack: 20 }); tally.see({ type: 'kill', enemy: 'mouse', sack: 20 });
  const left = { coins: [{ loot: true, value: 20 }, { loot: false, value: 9 }], enemies: [{ home: true, hp: 5, pouch: 30 }, { home: false, hp: 5, pouch: 0 }] };
  assert.equal(tally.end({ ...s, ...left, phase: 'lost', money: 0 }).lines.at(-1), '되찾은 도토리 20 · 놓친 도토리 50', 'a sack on the road or still in arms is not won back');
  tally.reset(); assert.ok(tally.end({ ...s, money: 350 }).lines.includes('지금까지 최고보다 50개 더'));
});

test('hoard: whatever a tower is told to aim at, an animal coming in is shot before a thief going out', () => {
  const body = (id, x, home) => ({ id, x, z: 0, d: home ? 40 : 30, hp: 50, maxHp: home ? 500 : 50, size: 0.4, pathId: home ? 'N~' : 'N', home });
  const thief = body(1, 1, true), guest = body(2, 2, false), road = { length: 90 };
  const c = { s: { hero: {} }, targets: [], paths: new Map([['N', road], ['N~', road]]), grid: { near: () => [thief, guest] } };
  for (const mode of ['first', 'last', 'strong']) assert.equal(select(c, { x: 0, z: 0 }, 6, mode, true)?.id, guest.id, mode);
  guest.hp = 0;
  for (const mode of ['first', 'last', 'strong']) assert.equal(select(c, { x: 0, z: 0 }, 6, mode, true)?.id, thief.id, mode + ', nobody else about');
});
test('hoard: there is no next stage after it', () => {
  const sim = start(); sim.state.phase = 'chapterClear';
  assert.deepEqual(sim.cmd({ type: 'nextChapter' }), { ok: false, reason: 'notBuilt' });
});
