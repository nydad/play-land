// 3.6.0 대장 사냥 표식 · 숲의 선물 (sim/hunt.js; data/endless-pay.js mark, milestone, keystoneFrom): from endless wave 25 every leader felled leaves a
// mark on the run (every later leader takes ENDLESS_PAY.mark.boss more a mark, from every source), starts the slot's fever and fills the hero's gauge;
// every 25th endless wave hands out a free card whose hand shows a keystone, and the keystones join the endless draw from wave 25. Waves 1-24 play
// as recorded (tests/endless-forest.test.mjs), and the marks and the gift ride the checkpoints (sim/checkpoint.js). 빠른 사냥: a leader felled with more
// than ENDLESS_PAY.mark.quickRoad of its road ahead of it leaves ENDLESS_PAY.mark.quick marks instead of one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSim } from '../src/sim/index.js';
import { spawn } from '../src/sim/enemies.js';
import { hit, payload, finishCast } from '../src/sim/combat.js';
import { deaths } from '../src/sim/economy.js';
import { grantGift, openPerks, pick } from '../src/sim/perks.js';
import { scheduledGroups, waveSpec } from '../src/sim/waves.js';
import { markBonus, markCount, marking, milestoneAt, giftWaiting, forestKeystones } from '../src/sim/hunt.js';
import { ENDLESS_PAY } from '../src/data/endless-pay.js';
import { FOREST } from '../src/data/endless-forest.js';
import { ENEMIES } from '../src/data/enemies.js';
import { PERKS } from '../src/data/perks.js';
import { DT, ENDLESS, PERK_RULE, SLOT, SUPPLY } from '../src/data/constants.js';
import { driver } from './_fixtures/endless-driver.mjs';

const OFF = ENDLESS.offset, { mark: MARK, milestone: MILESTONE } = ENDLESS_PAY;
const fixture = name => JSON.parse(readFileSync(new URL('./_fixtures/endless-330-' + name + '.json', import.meta.url), 'utf8'));
const KEYSTONES = new Set(PERKS.filter(p => p.keystone).map(p => p.id));
// The k37 start (a 3.3.0 save) moved on to the start of endless wave k, as tests/endless-forest.test.mjs moves it.
function movedTo(save, k) {
  const out = structuredClone(save), cp = out.checkpoints.wave;
  Object.assign(cp.wave, { latest: OFF + k - 1, latestIndex: k - 2, next: OFF + k });
  cp.waveStart = { called: false, bonus: 0 }; cp.skippedCountdown = 0;
  cp.endless = { current: k - 1, wave: k - 1 }; out.run.endlessBest = Math.max(out.run.endlessBest, k - 1);
  cp.tick += (k - 37) * 3600; cp.t = cp.tick * DT;
  return out;
}
// The sim's private context in the endless forest (createSim's practice hook), standing at endless wave k.
function forest(k = 30, options = {}) {
  let c = null;
  createSim({ seed: 1, mode: 'endless', practice: true, ...options }, ctx => { c = ctx; });
  c.s.endless.current = c.s.endless.wave = k;
  return c;
}
// A leader (or a frost fox's look-alike) of endless wave k on the first open road, its wave's record made if missing. Its HUD record says it has
// `road` of its road left (the share moveEnemies writes every tick): past the quick line unless told, so its fall leaves one mark.
function leader(c, type, k, decoy = false, road = 0.3) {
  const wave = OFF + k;
  if (!c.waveById.has(wave)) c.waveById.set(wave, { globalIndex: wave, alive: 0, mod: null });
  const e = spawn(c, type, c.s.openPaths[0], wave, false, 0, 0, decoy ? 'decoy' : 'scheduled', null, 1, false, 0, 1, decoy), hud = c.mob.get(e).hud;
  if (hud) hud.road = road;
  return e;
}
// Fell it with blasts that are nobody's (no tower's credit, no hero's gauge; a black-tier animal's first hit only breaks its shield), then let
// the kill be paid.
function fell(c, e) {
  for (let i = 0; i < 2 && e.hp > 0; i++) hit(c, e, payload(c, null, null, null, e.hp * 10 + 1e6, 'blast', true, 'pop'), e.x, e.z);
  assert.equal(e.hp, 0);
  deaths(c);
}
const drained = c => c.events.splice(0);

test('3.6.0 the hunt\'s numbers: a mark is +8% on leaders and a 10 s fever from endless wave 25, two in the first tenth of the road, a milestone every 25 waves, keystones from 25', () => {
  assert.deepEqual([MARK, MILESTONE, ENDLESS_PAY.keystoneFrom], [{ from: 25, boss: 0.08, fever: 10, perWave: 6, quick: 2, quickRoad: 0.9 }, { every: 25, picks: 1 }, 25]);
  assert.ok(Object.isFrozen(MARK) && Object.isFrozen(MILESTONE));
  // Every new endless rule starts where the forest first changes: the recorded waves 1-24 never meet one.
  assert.equal(MARK.from, FOREST.from);
  assert.equal(ENDLESS_PAY.keystoneFrom, FOREST.from);
  assert.equal(MILESTONE.every, FOREST.from);
  assert.equal(MARK.fever, SLOT.feverTime, 'the slot machine\'s own fever prize');
  assert.equal(PERK_RULE.keystoneFrom, 9, 'the story\'s keystone rule is not touched');
  assert.deepEqual([24, 25, 26, 49, 50, 75, 100, 0, -25].map(milestoneAt), [false, true, false, false, true, true, true, false, false]);
  // perWave bounds a save's marks (sim/checkpoint.js): no endless wave of the real forest brings more leaders than that, each felled quick (seeds
  // 1-3, waves 1-200).
  const c = forest();
  let most = 0;
  for (const seed of [1, 2, 3]) {
    c.s.run.seed = seed;
    for (let k = 1; k <= 200; k++) {
      const { schedule } = scheduledGroups(c, waveSpec(c, OFF + k).groups, k - 1, null, null, []);
      most = Math.max(most, schedule.filter(slot => ENEMIES[slot.enemy].boss).length);
    }
  }
  assert.equal(most * MARK.quick, MARK.perWave);
});

test('3.6.0 a leader of endless wave 25 on leaves a mark when it falls; one of wave 24 and a frost fox\'s look-alike do not; the field is made at the first', () => {
  const c = forest(30), s = c.s;
  assert.deepEqual(s.endless, { wave: 30, current: 30 }, 'no marks field before the first mark');
  assert.deepEqual([marking(s, OFF + 24), marking(s, OFF + 25)], [false, true]);
  // A leader of wave 24 felled while wave 30 runs: its own wave decides.
  fell(c, leader(c, 'boar', 24));
  assert.ok(!('marks' in s.endless));
  assert.ok(!drained(c).some(e => e.type === 'leaderMark'));
  // The frost fox's look-alikes are no leaders (no kill, no mark).
  fell(c, leader(c, 'frostfox', 30, true));
  assert.ok(!('marks' in s.endless));
  // Ordinary animals of wave 30 leave none.
  fell(c, leader(c, 'beetle', 30));
  assert.deepEqual([markCount(s), markBonus(s)], [0, 0]);
  // A boar of wave 25, then a mole king and the frost fox itself of wave 30.
  const boar = leader(c, 'boar', 25);
  fell(c, boar);
  assert.equal(s.endless.marks, 1);
  assert.deepEqual(drained(c).filter(e => e.type === 'leaderMark'), [{ type: 'leaderMark', marks: 1, bonus: MARK.boss, enemy: 'boar', id: boar.id, x: boar.x, z: boar.z }]);
  for (const type of ['moleking', 'frostfox']) fell(c, leader(c, type, 30));
  assert.deepEqual([s.endless.marks, markBonus(s)], [3, 3 * MARK.boss]);
  assert.deepEqual(drained(c).filter(e => e.type === 'leaderMark').map(e => [e.marks, e.enemy]), [[2, 'moleking'], [3, 'frostfox']]);
  // The barn still mends ENDLESS.heal on a leader's fall.
  s.barn.hp = 50;
  fell(c, leader(c, 'crowking', 31));
  assert.deepEqual([s.barn.hp, s.endless.marks], [50 + ENDLESS.heal, 4]);
  // The story has no marks, whatever its state says.
  let story = null;
  createSim({ seed: 1, practice: true }, ctx => { story = ctx; });
  assert.deepEqual([marking(story.s, OFF + 30), markBonus({ ...story.s, endless: { wave: 0, current: 0, marks: 9 } })], [false, 0]);
});

test('3.6.0 every hit a leader takes, from every source, is (1 + 0.08 a mark) times the hit with no mark, beside the 보스 사냥꾼 card; animals are untouched', () => {
  const c = forest(40), s = c.s;
  // One hit of each source on a fresh, unarmoured body with room for it; the number the hit lands (rounded to 0.1 like every hit).
  const land = (type, by, owner) => {
    const e = leader(c, type, 40);
    e.hp = e.maxHp = 1e12; e.armor = 0;
    const p = payload(c, owner, owner === null ? null : 'sling', null, 1e6, by === 'dot' ? 'poison' : 'phys', true, by);
    hit(c, e, p, e.x, e.z);
    return 1e12 - e.hp;
  };
  const sources = [['tower', null], ['hero', 'hero'], ['pop', null], ['dot', null]];
  for (const type of ['boar', 'bear', 'owl']) for (const [by, owner] of sources) {
    delete s.endless.marks; c.special.bossHunter = 0;
    const plain = land(type, by, owner);
    assert.ok(plain > 1e5, type + ' ' + by);
    for (const n of [1, 3, 10]) {
      s.endless.marks = n;
      // (within the 0.1 rounding of both hits: a hero's or a pop's hit on a leader is not a round number past wave 30, enemies.leaderShare)
      assert.ok(Math.abs(land(type, by, owner) - plain * (1 + n * MARK.boss)) <= 0.05 * (2 + n * MARK.boss), type + ' ' + by + ' ' + n + ' marks');
    }
    // Beside two stacks of 보스 사냥꾼: the two terms add, as two cards would.
    c.special.bossHunter = 2; s.endless.marks = 5;
    assert.ok(Math.abs(land(type, by, owner) - plain * (1 + 2 * PERK_RULE.bossHunter + 5 * MARK.boss)) <= 0.05 * (2 + 2 * PERK_RULE.bossHunter + 5 * MARK.boss), type + ' ' + by + ' with the card');
  }
  // An ordinary animal takes what it took.
  c.special.bossHunter = 0; delete s.endless.marks;
  const beetle = () => { const e = leader(c, 'beetle', 40); e.hp = e.maxHp = 1e12; e.armor = 0; hit(c, e, payload(c, null, null, null, 1e6, 'phys', true, 'pop'), e.x, e.z); return 1e12 - e.hp; };
  const before = beetle();
  s.endless.marks = 10;
  assert.equal(beetle(), before);
});

test('3.6.0 a mark starts the slot\'s fever and fills the hero\'s gauge; while the hero casts the charge waits for the cast\'s end, as the slot\'s ult prize does', () => {
  const c = forest(30), s = c.s, h = s.hero;
  assert.equal(h.ult, 0);
  s.fever = { gauge: 0.4, t: 0 };
  fell(c, leader(c, 'boar', 30));
  assert.deepEqual([s.fever.t, s.fever.gauge, h.ult, h.ultReady], [MARK.fever, 0, 1, true]);
  const events = drained(c).map(e => e.type);
  assert.ok(events.includes('ultReady'));
  assert.ok(events.indexOf('fever') < events.indexOf('leaderMark') && events.indexOf('ultReady') < events.indexOf('leaderMark'));
  // A longer fever running keeps its time; a shorter one is lifted to the mark's.
  s.fever.t = 18;
  fell(c, leader(c, 'boar', 30));
  assert.equal(s.fever.t, 18);
  s.fever.t = 2;
  fell(c, leader(c, 'boar', 30));
  assert.equal(s.fever.t, MARK.fever);
  // Casting: the gauge does not move (combat.charge), the cast keeps the charge for its end (c.cast.crateCharge, which a checkpoint counts).
  Object.assign(h, { ult: 0.25, ultReady: false, casting: 1 });
  c.cast = { id: 1, x: 0, z: 0, fired: 0, crateCharge: 0, dmg: 0, count: 0, spread: 0 };
  fell(c, leader(c, 'owl', 30));
  assert.deepEqual([h.ult, c.cast.crateCharge], [0.25, 1]);
  finishCast(c);
  assert.deepEqual([h.ult, h.ultReady, c.cast], [1, true, null]);
  assert.equal(s.endless.marks, 4);
});

// 빠른 사냥: the HUD record's road (the share of its road a leader still has ahead of it, moveEnemies) decides, strictly over the line.
test('3.6.0 빠른 사냥: a leader felled with more than the quick line of its road ahead leaves two marks (the event says quick and add), on or past the line one; wave 24 and a look-alike none', () => {
  const c = forest(30), s = c.s;
  const marked = () => drained(c).filter(e => e.type === 'leaderMark');
  const late = leader(c, 'boar', 30, false, MARK.quickRoad - 0.01);
  fell(c, late);
  assert.deepEqual(marked(), [{ type: 'leaderMark', marks: 1, bonus: MARK.boss, enemy: 'boar', id: late.id, x: late.x, z: late.z }], 'past the line: one, no quick');
  fell(c, leader(c, 'boar', 30, false, MARK.quickRoad));
  assert.deepEqual(marked().map(e => [e.marks, e.quick, e.add]), [[2, undefined, undefined]], 'on the line: one');
  const early = leader(c, 'moleking', 30, false, MARK.quickRoad + 0.01);
  fell(c, early);
  assert.deepEqual([s.endless.marks, markBonus(s)], [2 + MARK.quick, (2 + MARK.quick) * MARK.boss]);
  assert.deepEqual(marked(), [{ type: 'leaderMark', marks: 4, bonus: 4 * MARK.boss, enemy: 'moleking', id: early.id, x: early.x, z: early.z, quick: true, add: MARK.quick }]);
  // A leader felled as it comes out (its whole road ahead), and one of the winter four in an endless seat: quick.
  fell(c, leader(c, 'owl', 31, false, 1));
  fell(c, leader(c, 'antking', 31, false, (1 + MARK.quickRoad) / 2));
  assert.deepEqual(marked().map(e => [e.enemy, e.marks, e.quick]), [['owl', 6, true], ['antking', 8, true]]);
  // A leader of wave 24 felled at once leaves none (its own wave decides), and a frost fox's look-alike none.
  fell(c, leader(c, 'boar', 24, false, 1));
  fell(c, leader(c, 'frostfox', 30, true, 1));
  assert.deepEqual([s.endless.marks, marked()], [8, []]);
  // The story never marks, however early its leaders fall.
  let story = null;
  createSim({ seed: 1, practice: true }, ctx => { story = ctx; });
  story.waveById.set(OFF + 30, { globalIndex: OFF + 30, alive: 0, mod: null });
  const boar = spawn(story, 'boar', story.s.openPaths[0], OFF + 30, false, 0, 0, 'scheduled', null, 1, false, 0, 1, false);
  fell(story, boar);
  assert.ok(!story.events.some(e => e.type === 'leaderMark'));
  assert.equal(markCount(story.s), 0);
});

test('3.6.0 빠른 사냥: a quick fall starts the fever and fills the gauge once, as a plain fall does', () => {
  const c = forest(30), s = c.s, h = s.hero;
  s.fever = { gauge: 0.4, t: 0 };
  fell(c, leader(c, 'boar', 30, false, 0.95));
  const events = drained(c).map(e => e.type);
  assert.deepEqual([s.endless.marks, s.fever.t, s.fever.gauge, h.ult, h.ultReady], [MARK.quick, MARK.fever, 0, 1, true]);
  assert.deepEqual(['kill', 'fever', 'ultReady', 'leaderMark'].map(type => events.filter(t => t === type).length), [1, 1, 1, 1]);
  assert.ok(events.indexOf('kill') < events.indexOf('leaderMark'), 'the kill first: the HUD gives the row its beat, then the mark says quick');
  // The run stream: a quick fall draws exactly what a plain one does (the kill's tier roll), so the rest of the run keeps its place.
  const draws = road => {
    const d = forest(30), before = d.rng;
    fell(d, leader(d, 'boar', 30, false, road));
    return [before, d.rng];
  };
  assert.deepEqual(draws(0.95), draws(0.2));
});

// Play a save with the golden's scripted player (it picks the first card of every hand), calling `each(sim, events)` after every step until it
// returns true. Leaders are made one hit from falling as they come, so the board fells every one of them.
function play(save, each, { limit = 200000, soft = true } = {}) {
  const sim = createSim({ save: structuredClone(save), manualUpgrade: true }), drive = driver(sim), s = sim.state;
  sim.drainEvents();
  for (let i = 0; i < limit; i++) {
    drive(); sim.step(DT);
    const events = sim.drainEvents();
    if (soft) for (const e of events) if (e.type === 'spawn' && e.boss) s.enemies.find(x => x.id === e.id).hp = 1;
    if (each(sim, events)) return sim;
  }
  assert.fail('ran out of ticks at endless wave ' + (s.wave.latest - OFF));
}

test('3.6.0 marks ride the checkpoints: a save loads them, a retry of the wave puts back its checkpoint\'s, a retry from wave 1 has none', () => {
  const marks = [];
  let save = null;
  const sim = play(fixture('k24-countdown'), (sim, events) => {
    for (const e of events) {
      if (e.type === 'leaderMark') marks.push([sim.state.wave.latest - OFF, e.enemy, e.marks, e.quick === true]);
      if (e.type === 'checkpoint' && e.kind === 'wave' && sim.state.wave.latest === OFF + 31) save = sim.save();
    }
    return !!save;
  });
  // Seed 1's first leaders past wave 24 are wave 30's boar and mole king; one hit from falling as they come out, both fall while the gold notch still
  // shows, before the quick line of their road (빠른 사냥: two each).
  assert.deepEqual(marks, [[30, 'boar', 2, true], [30, 'moleking', 4, true]]);
  assert.equal(save.checkpoints.wave.wave.next, OFF + 31);
  assert.equal(save.checkpoints.wave.endless.marks, 4);
  assert.ok(!('marks' in save.checkpoints.chapter.endless), 'the chapter point (wave 1) has none');
  const back = createSim({ save: structuredClone(save) });
  assert.deepEqual([back.state.endless.marks, markBonus(back.state)], [4, 4 * MARK.boss]);
  assert.deepEqual(back.save().checkpoints.wave.endless, save.checkpoints.wave.endless);
  // More marks after the checkpoint, then the wave is lost: 이번 웨이브 다시 puts back the checkpoint's four.
  const s = sim.state;
  s.endless.marks = 7; s.phase = 'lost';
  assert.deepEqual(sim.cmd({ type: 'retry', from: 'wave' }), { ok: true });
  assert.deepEqual([s.endless.marks, s.wave.next], [4, OFF + 31]);
  // 처음부터 다시: wave 1 holds no marks (the run plays its leaders again).
  s.phase = 'lost';
  assert.deepEqual(sim.cmd({ type: 'retry', from: 'chapter' }), { ok: true });
  assert.deepEqual([markCount(s), markBonus(s), s.wave.next], [0, 0, OFF + 1]);
  assert.doesNotThrow(() => createSim({ save: sim.save() }));
});

// 빠른 사냥 through the whole tick (sim/index.js tick: moveEnemies writes each leader's road share before deaths reads it), on seed 1's wave 30 from
// the k24 save: the boar comes first and is kept whole (the save's board fells it early) until it has walked past the quick line, then made
// one hit from falling: one mark, and no quick; the mole king after it, one hit from falling as it comes out, falls quick (two marks).
test('3.6.0 빠른 사냥 in play: a leader felled as it comes out leaves two marks; one that walked past the quick line first leaves one', () => {
  const marks = [];
  let walker = null, lastRoad = 1;
  play(fixture('k24-countdown'), (sim, events) => {
    const s = sim.state;
    for (const e of events) {
      if (e.type === 'spawn' && e.boss) {
        if (e.enemy === 'boar' && walker === null && s.wave.latest - OFF >= MARK.from) walker = e.id;
        else s.enemies.find(x => x.id === e.id).hp = 1;
      }
      if (e.type === 'leaderMark') marks.push([s.wave.latest - OFF, e.enemy, e.marks, e.quick === true, e.id === walker ? lastRoad : null]);
    }
    const hud = walker !== null && s.bosses.find(b => b.id === walker), body = hud && s.enemies.find(x => x.id === walker);
    if (hud) {
      lastRoad = hud.road;
      // Kept whole: one shot of this board can take a wave-30 leader's whole health (the boar alone fell at road 0.83).
      if (hud.road >= MARK.quickRoad - 0.05) body.hp = body.maxHp = 1e12;
      else if (body.hp > 1) body.hp = 1;
    }
    return marks.length >= 2;
  }, { soft: false });
  // Whichever falls first (the mole king comes after the boar, which walks on): the mole king leaves two marks, the boar one, three in all.
  const added = marks.map(([k, enemy, count, quick], i) => [k, enemy, count - (i ? marks[i - 1][2] : 0), quick]).sort((a, b) => a[1] < b[1] ? -1 : 1);
  assert.deepEqual(added, [[30, 'boar', 1, false], [30, 'moleking', MARK.quick, true]]);
  assert.equal(marks[1][2], MARK.quick + 1);
  const road = marks.find(m => m[1] === 'boar')[4];
  assert.ok(road < MARK.quickRoad - 0.05 && road > 0, 'it fell after walking past the line: road ' + road);
});

test('3.6.0 an old save without marks loads with none; a marks value that is not a whole number within six a wave reached (three leaders, two marks each) is refused', () => {
  const old = fixture('k37-start'), sim = createSim({ save: structuredClone(old) });
  assert.ok(!('marks' in sim.state.endless));
  assert.deepEqual([markCount(sim.state), markBonus(sim.state)], [0, 0]);
  assert.ok(!('marks' in sim.save().checkpoints.wave.endless), 'a re-save stays as it was');
  const withMarks = value => { const out = structuredClone(old); out.checkpoints.wave.endless.marks = value; return out; };
  const wave = old.checkpoints.wave.endless.wave;
  for (const value of [0, 7, MARK.perWave * wave]) assert.equal(createSim({ save: withMarks(value) }).state.endless.marks, value, 'marks ' + value);
  for (const value of [-1, 1.5, MARK.perWave * wave + 1, '3', null, true, 2 ** 60]) assert.throws(() => createSim({ save: withMarks(value) }), /badSave/, 'marks ' + value);
  // The story keeps no marks.
  const story = createSim({ seed: 1 }).save();
  story.checkpoints.wave.endless.marks = 0;
  assert.throws(() => createSim({ save: story }), /badSave/);
});

test('3.6.0 the 25th wave hands out one free card as it first starts; its checkpoint holds it, its hand shows a keystone, the pick ends the gift', () => {
  const starts = [], gifts = [];
  let grant = null, hand = null, picked = null, afterPick = null;
  play(fixture('k24-countdown'), (sim, events) => {
    const s = sim.state;
    for (const e of events) {
      if (e.type === 'waveStart') starts.push(e.globalIndex - OFF);
      if (e.type === 'milestone') gifts.push(e);
    }
    if (events.some(e => e.type === 'milestone')) {
      // The checkpoint of wave 25 is taken right after the grant, in the same start.
      grant = { save: sim.save(), pending: s.perks.pending, gift: s.perks.gift, phase: s.phase };
      // The gift's hand, opened at once from the HUD's card button.
      assert.deepEqual(sim.cmd({ type: 'openPerks' }), { ok: true });
      hand = structuredClone(s.perks.offer);
      assert.deepEqual(sim.cmd({ type: 'pickPerk', offerId: hand.id, index: hand.cards.findIndex(card => card.keystone) }), { ok: true });
      picked = { pending: s.perks.pending, gift: s.perks.gift, owned: s.perks.owned.map(o => o.id) };
      afterPick = sim.save();
    }
    return s.wave.latest - OFF >= 27;
  });
  assert.deepEqual(gifts, [{ type: 'milestone', k: 25, picks: 1 }], 'one gift, at wave 25 (none at 24, 26 or 27)');
  assert.deepEqual(starts.slice(0, 4), [24, 25, 26, 27]);
  const cp = grant.save.checkpoints.wave;
  assert.equal(cp.wave.next, OFF + 25);
  assert.ok(cp.waveStart, 'the checkpoint of wave 25\'s start');
  assert.deepEqual([cp.perks.pending, cp.perks.gift, grant.gift, grant.phase], [grant.pending, 25, 25, 'wave']);
  assert.ok(cp.endless.wave < 25 && grant.save.run.endlessBest === 25);
  // The hand: three cards, one keystone at least, the gift's.
  assert.equal(hand.gift, 25);
  assert.equal(hand.cards.length, PERK_RULE.cards);
  assert.ok(hand.cards.some(card => KEYSTONES.has(card.id) && card.keystone));
  assert.equal(picked.pending, grant.pending - 1);
  assert.equal(picked.gift, undefined);
  assert.ok(picked.owned.some(id => KEYSTONES.has(id)));
  // The save after the pick holds the pick made in both retry points, and no gift.
  for (const point of [afterPick.checkpoints.wave, afterPick.checkpoints.chapter]) {
    assert.deepEqual([point.perks.pending, point.perks.gift, point.perks.offer], [picked.pending, undefined, undefined]);
    assert.deepEqual(point.perks.owned.map(o => o.id), picked.owned);
  }
});

test('3.6.0 a reload or a retry of the wave-25 checkpoint never grants twice, before or after the pick; a retry from wave 1 keeps the gift that waits', () => {
  let save = null;
  play(fixture('k24-countdown'), (sim, events) => {
    if (events.some(e => e.type === 'milestone')) save = sim.save();
    return !!save;
  }, { soft: false });
  const pending = save.checkpoints.wave.perks.pending;
  // A reload replays wave 25 from its start: the same pick waits, and no second one comes.
  const again = [];
  const reloaded = play(save, (sim, events) => {
    again.push(...events.filter(e => e.type === 'milestone'));
    return sim.state.wave.latest === OFF + 25 && sim.state.phase === 'wave';
  }, { soft: false });
  assert.deepEqual(again, []);
  assert.equal(reloaded.state.perks.gift, 25);
  assert.ok(reloaded.state.perks.pending <= pending, 'the driver may have picked; nothing was added');
  // Its hand, opened now, is the gift's; the save after the pick replays with the pick made.
  const s = reloaded.state;
  if (s.phase !== 'perk') assert.deepEqual(reloaded.cmd({ type: 'openPerks' }), { ok: true });
  assert.equal(s.perks.offer.gift, 25);
  assert.ok(s.perks.offer.cards.some(card => card.keystone));
  const id = s.perks.offer.cards.find(card => card.keystone).id;
  reloaded.cmd({ type: 'pickPerk', offerId: s.perks.offer.id, index: s.perks.offer.cards.findIndex(card => card.keystone) });
  const after = reloaded.save(), left = s.perks.pending;
  // A retry of the wave (the checkpoint now holds the pick) and a reload of that save: the card is kept, nothing new comes.
  s.phase = 'lost';
  assert.deepEqual(reloaded.cmd({ type: 'retry', from: 'wave' }), { ok: true });
  assert.deepEqual([s.perks.pending, s.perks.gift, s.perks.owned.some(o => o.id === id)], [left, undefined, true]);
  const third = [];
  play(after, (sim, events) => {
    third.push(...events.filter(e => e.type === 'milestone'));
    assert.ok(sim.state.perks.owned.some(o => o.id === id));
    return sim.state.wave.latest >= OFF + 26;
  }, { soft: false });
  assert.deepEqual(third, []);
  // A retry from wave 1 with the gift still waiting keeps it (rememberCards copies the cards into both points) and its keystone: wave 25 is
  // behind the run (s.endless.wave), so playing up to it again would grant nothing more.
  const early = createSim({ save: structuredClone(save) }), e = early.state;
  e.phase = 'lost';
  assert.deepEqual(early.cmd({ type: 'retry', from: 'chapter' }), { ok: true });
  assert.deepEqual([e.wave.next, e.perks.gift, e.perks.pending, e.endless.wave >= 25], [OFF + 1, 25, pending, true]);
  assert.ok(forestKeystones(e), 'the gift\'s hand may hold a keystone at wave 1');
});

test('3.6.0 wave 50 grants one more; grantGift only at a milestone the run has not reached, only in the endless forest', () => {
  const k37 = fixture('k37-start');
  // The k37 save moved to the start of wave 50 (the run has reached 49): its first start grants.
  const gifts = [];
  const sim = play(movedTo(k37, 50), (sim, events) => {
    gifts.push(...events.filter(e => e.type === 'milestone').map(e => [e.k, sim.state.perks.gift]));
    return sim.state.wave.latest >= OFF + 51;
  });
  assert.deepEqual(gifts, [[50, 50]]);
  assert.notEqual(sim.state.phase, 'lost');
  // Moved to wave 49 (a change wave): its start and 51's grant nothing, 50's does. Moved to 51 (50 is behind the run): its start grants nothing.
  for (const [k, want] of [[49, [50]], [51, []]]) {
    const got = [];
    play(movedTo(k37, k), (sim, events) => { got.push(...events.filter(e => e.type === 'milestone').map(e => e.k)); return sim.state.wave.latest >= OFF + 51; });
    assert.deepEqual(got, want, 'from wave ' + k);
  }
  // The rule itself.
  const c = forest(0), s = c.s;
  for (const [k, reached, granted] of [[24, 23, false], [26, 25, false], [25, 25, false], [25, 24, true], [50, 49, true], [75, 74, true], [50, 50, false]]) {
    Object.assign(s.perks, { pending: 0 }); delete s.perks.gift;
    s.endless.wave = reached;
    assert.equal(grantGift(c, OFF + k), granted, k + ' after ' + reached);
    assert.deepEqual([s.perks.pending, giftWaiting(s)], granted ? [MILESTONE.picks, k] : [0, 0]);
  }
  // A milestone reached while an earlier gift still waits adds its pick and leaves that gift waiting: a hand dealt or saved for it keeps naming it
  // (a 50 over a waiting 25 once made the wave-50 checkpoint's saved hand name 25 beside a gift of 50, a save that no longer loaded).
  Object.assign(s.perks, { pending: 0 }); delete s.perks.gift;
  s.endless.wave = 24; assert.equal(grantGift(c, OFF + 25), true);
  s.endless.wave = 49; assert.equal(grantGift(c, OFF + 50), true);
  assert.deepEqual([s.perks.pending, giftWaiting(s)], [2 * MILESTONE.picks, 25]);
  let story = null;
  createSim({ seed: 1, practice: true }, ctx => { story = ctx; });
  assert.equal(grantGift(story, OFF + 25), false);
});

test('3.6.0 keystones join the endless draw from wave 25; the gift\'s keystone is hashed (the same for any run stream) and a reroll deals again', () => {
  const c = forest(24), s = c.s;
  // Deal a hand from the HUD's button with the run stream at `rng`, then put the board back.
  const deal = rng => {
    c.rng = rng; s.phase = 'wave'; s.perks.pending = Math.max(1, s.perks.pending); s.perks.offer = null; s.suspended = null;
    assert.equal(openPerks(c), undefined);
    return s.perks.offer;
  };
  const keystoneHands = () => {
    let n = 0;
    for (let i = 1; i <= 120; i++) if (deal(i * 7919).cards.some(card => card.keystone)) n++;
    return n;
  };
  assert.equal(forestKeystones(s), false);
  assert.equal(keystoneHands(), 0, 'wave 24: never');
  s.endless.current = 25;
  assert.equal(forestKeystones(s), true);
  const open = keystoneHands();
  assert.ok(open > 10 && open < 110, 'wave 25: some hands (' + open + ' of 120)');
  // The gift: every hand has the same hashed keystone, whatever the run stream; the hand says it is the gift's.
  s.endless.current = 0; s.perks.gift = 25;
  const hands = [1, 2, 3, 99, 12345].map(deal);
  const common = [...KEYSTONES].filter(id => hands.every(h => h.cards.some(card => card.id === id)));
  assert.equal(common.length >= 1, true, 'one keystone in every hand');
  assert.ok(hands.every(h => h.gift === 25));
  // The draw of the guaranteed one is hashed: the stream moves only by the other cards' draws, exactly as a supply hand moves it.
  const streamAfter = rng => { deal(rng); return c.rng; };
  assert.equal(streamAfter(5), streamAfter(5));
  // A reroll deals the gift's hand again (with its keystone); picking it ends the gift.
  deal(7);
  const first = s.perks.offer;
  assert.equal(pick(c, { type: 'reroll', offerId: first.id }), undefined);
  assert.equal(s.perks.rerolls, 0);
  assert.ok(s.perks.offer.gift === 25 && s.perks.offer.cards.some(card => card.keystone));
  const before = s.perks.pending;
  assert.equal(pick(c, { type: 'pickPerk', offerId: s.perks.offer.id, index: 0 }), undefined);
  assert.deepEqual([s.perks.pending, giftWaiting(s), 'gift' in s.perks], [before - 1, 0, false]);
  assert.equal(SUPPLY.keystones, 1);
});

test('3.6.0 the gift and its hand load and save back; a gift off a milestone, past the run, without a pick waiting or named wrongly by its hand is refused', () => {
  const old = fixture('k37-start');
  const gifted = (gift, edit = () => {}) => { const out = structuredClone(old); out.checkpoints.wave.perks.gift = gift; edit(out.checkpoints.wave); return out; };
  // A gift of wave 25 waiting (the k37 save has nine picks waiting), and its hand.
  const id = old.checkpoints.wave.nextId;
  const hand = gifted(25, cp => { cp.perks.offer = { id, cards: ['slingRate', 'thunderWoods', 'cheer'], gift: 25 }; });
  const sim = createSim({ save: structuredClone(hand) }), s = sim.state;
  // The replay's countdown shows the saved hand at once, as the gift's.
  assert.equal(s.phase, 'perk');
  assert.deepEqual([s.perks.gift, s.perks.offer.id, s.perks.offer.gift, s.perks.offer.cards.map(card => card.id)], [25, id, 25, ['slingRate', 'thunderWoods', 'cheer']]);
  assert.deepEqual(sim.save().checkpoints.wave.perks.offer, hand.checkpoints.wave.perks.offer);
  assert.deepEqual(sim.cmd({ type: 'pickPerk', offerId: id, index: 1 }), { ok: true });
  assert.equal(s.perks.gift, undefined);
  assert.doesNotThrow(() => createSim({ save: sim.save() }));
  // A hand dealt before the gift (no flag) loads, and does not end the gift when picked.
  const plain = createSim({ save: gifted(25, cp => { cp.perks.offer = { id, cards: ['slingRate', 'cheer', 'mark'] }; }) });
  assert.deepEqual(plain.cmd({ type: 'pickPerk', offerId: id, index: 0 }), { ok: true });
  assert.equal(plain.state.perks.gift, 25);
  // Refused: not a milestone, past the run (best 37), no pick waiting, in the story, a hand naming another gift.
  for (const bad of [gifted(24), gifted(30), gifted(50), gifted(0), gifted('25'), gifted(25, cp => { cp.perks.pending = 0; }),
    gifted(25, cp => { cp.perks.offer = { id, cards: ['slingRate'], gift: 50 }; }), gifted(undefined, cp => { cp.perks.offer = { id, cards: ['slingRate'], gift: 25 }; })])
    assert.throws(() => createSim({ save: bad }), /badSave/, JSON.stringify(bad.checkpoints.wave.perks.gift));
  const story = createSim({ seed: 1 }).save();
  Object.assign(story.checkpoints.wave.perks, { gift: 25, pending: 1 });
  assert.throws(() => createSim({ save: story }), /badSave/);
});
