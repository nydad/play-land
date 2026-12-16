// 3.9.0 꽃밭 (docs/SEQUEL.md F4, F6; M3-build §3.b): the flower bushes' hold, the 도롱뇽's slime, the 꽃사마귀 여왕's stop and leap, the 꽃 바구니's
// bush in a honey pool, and the endless 꽃밭's tables.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAP } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { ENEMIES } from '../src/data/enemies.js';
import { DT } from '../src/data/constants.js';
import { ZONE } from '../src/data/zones.js';
import { BARS, leavesGear } from '../src/data/bars.js';
import { builtZoneAt, isBuilt } from '../src/data/forest-year.js';
import { SEASON_GUESTS } from '../src/data/forest-guests.js';
import { MASTERS } from '../src/data/endless-leaders.js';
import { GEAR, gearAt } from '../src/data/gear.js';
import { SPRING_CHAPTERS } from '../src/data/spring/chapters.js';
import { dealOf } from '../src/data/spring/layout.js';
import { initWorld } from '../src/sim/world.js';
import { spawn, moveEnemies, abilities, washSlime, holdable } from '../src/sim/enemies.js';
import { honeyPools } from '../src/sim/combat.js';
import { refresh } from '../src/sim/perks.js';
import { towerMemory } from '../src/sim/towers.js';
import { storyFlowers, flowerSpots, bushOf, STORY_ZONES } from '../src/sim/zones.js';

const ones = Array(CHAPTERS.length).fill(1);
const F = ZONE.flower, SLIME = ENEMIES.salamander.ability.slime, STOP = ENEMIES.mantis.ability.stop, LEAP = ENEMIES.mantis.ability.leap;
// bosses.test's arena as a 2부 stage whose row says zone 'flower', with one bush [d0, d1] on road N (a stand-in for storyFlowers' table, kept
// where sim/zones.js flowerAt keeps it; its first release at `beat` s).
function arena({ chapter = 9, bush = [20, 23], beat = 0, flower = true } = {}) {
  const c = { data: { MAP, WAVES, CHAPTERS: CHAPTERS.map((row, i) => i === chapter - 1 && flower ? { ...row, zone: 'flower' } : row),
    TUNING: { ...TUNING, chapterHpMul: ones, bossHpMul: ones, coinMul: ones, speedMul: ones } }, foot: MAP.footprint,
    rng: 1, nextId: 1, tick: 0, revision: 0, seen: new Set(), mob: new WeakMap(), coinMem: new WeakMap(), shotMem: new WeakMap(),
    towerMem: new WeakMap(), events: [], deaths: [], killWindow: [], lastMultiKillTick: null, heroCooldown: 0, pickT: 0, streak: 0, autoCarry: 0,
    emit(type, fields) { this.events.push({ type, ...fields }); }, phase() {} };
  c.s = { t: 0, chapter, mode: 'story', difficulty: 'normal', run: { seenElite: false, seed: 1 }, money: 0, wave: { latest: 1, hpMul: 1, running: [] },
    fever: { gauge: 0, t: 0 }, crates: [], hero: { x: 0, z: 12, level: 1, xp: 0, ult: 0, casting: 0, throwT: 0 }, perks: { owned: [] }, bosses: [],
    barn: { hp: 100, maxHp: 100, x: 0, z: 0 },
    towers: [], projectiles: [], coins: [], enemies: [], openPaths: ['N', 'E', 'W', 'S'], traps: [], logs: [], pools: [],
    stats: { dmgDealt: 0, kills: 0, leaks: 0, combo: 0, bestCombo: 0, stolen: 0, collected: 0, autoCollected: 0, chapterStats: { kills: 0, dmgDealt: 0, collected: 0 } } };
  initWorld(c); refresh(c); c.waveById.set(1, { alive: 0, mod: null, globalIndex: 1 });
  c.rules = { deal: true, bars: true };
  c.flowerK = 's1:' + chapter;  // flowerAt's key (run seed and stage): the stand-in table is the one it reads
  c.flowerTable = { kind: 'flower', zone: null, spots: [{ x: 0, z: 0, road: 'N', d: (bush[0] + bush[1]) / 2 }], byPath: new Map(), missing: [],
    bushes: new Map([['N', [bush[0], bush[1], 0]]]), beats: [beat] };
  return c;
}
function tower(c, type, x, z) {
  const t = { id: c.nextId++, plotId: 'unit', type, level: 1, stars: 0, branch: null, x, z, range: 12, targetMode: 'first', cheered: false,
    fireT: 0, buildT: 0, kills: 0, dmgDealt: 0, stunned: 0, disabled: 0, overdrive: 0, wakeDwell: 0, beams: [] };
  c.s.towers.push(t); c.towerById.set(t.id, t); return t;
}
const tick = (c, n = 1) => { for (let i = 0; i < n; i++) { c.tick++; moveEnemies(c); abilities(c); honeyPools(c); c.s.t += DT; } };
const events = (c, type) => c.events.filter(e => e.type === type);
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + ' ≠ ' + b);
// The seconds body e stood still from now until it walks past `past` m (c.left: the sim time of the tick it walked on after its last stop).
function held(c, e, past = 30, limit = 20) {
  let still = 0, was = false;
  for (let i = 0; i < limit / DT && e.d < past && e.hp > 0; i++) {
    const d = e.d, t = c.s.t; tick(c);
    const now = e.d === d;
    if (now) still++; else if (was) c.left = t;
    was = now;
  }
  return still * DT;
}

test('3.9.0 a bush holds a ground body once, until its next release (at most ZONE.flower.beat s); a crowned elite ZONE.flower.eliteWait s at most', () => {
  assert.deepEqual({ ...F }, { r: 1.5, beat: 1.6, eliteWait: 0.3, yum: 3 });
  for (const beat of [0, 0.4, 1.1]) {
    const c = arena({ beat }), mouse = spawn(c, 'mouse', 'N', 1, false, 17);
    const wait = held(c, mouse);
    assert.ok(wait > 0 && wait <= F.beat + DT + 1e-9, 'beat ' + beat + ': waited ' + wait);
    // It walks on at a release: the bush's first release plus a whole number of beats (to a tick).
    const phase = ((c.left - beat) % F.beat + F.beat) % F.beat;
    assert.ok(phase <= 2 * DT + 1e-9 || F.beat - phase <= 2 * DT + 1e-9, 'beat ' + beat + ': left at phase ' + phase);
    // Walked back into the bush, it is not held again.
    mouse.d = 19; assert.equal(held(c, mouse), 0, 'once a bush');
  }
  const c = arena(), elite = spawn(c, 'mouse', 'N', 1, true, 17);
  assert.ok(held(c, elite) <= F.eliteWait + DT + 1e-9, 'a crowned elite waits at most ' + F.eliteWait + ' s');
});

test('3.9.0 bodies that walked into a bush at different times leave it on the same tick (one bushRelease of n); 냠냠 at most once per 3 s a bush', () => {
  const c = arena({ beat: 0 }), a = spawn(c, 'mouse', 'N', 1, false, 19.9), b = spawn(c, 'mouse', 'N', 1, false, 19.2);
  for (let i = 0; i < 3 / DT && !events(c, 'bushRelease').length; i++) tick(c);
  const rel = events(c, 'bushRelease');
  assert.equal(rel.length, 1);
  assert.equal(rel[0].n, 2, 'both left on the release');
  assert.ok(a.d > 20 && b.d > 20);
  assert.equal(events(c, 'bushYum').length, 1, 'one 냠냠 for the two holds within 3 s');
});

test('3.9.0 a leader, a flyer, a hare in the air, a hidden body and a slick toad never wait at a bush; a 1부 stage has no bushes', () => {
  for (const [type, set] of [['boar', {}], ['crow', {}], ['mouse', { hidden: true }], ['mouse', { airborne: true }], ['mouse', { slick: true }]]) {
    const e = Object.assign({ boss: !!ENEMIES[type].boss, flying: !!ENEMIES[type].traits?.includes('flying') }, set);
    assert.equal(holdable(e), false, type + ' ' + JSON.stringify(set));
  }
  for (const type of ['boar', 'crow']) {
    const c = arena(), e = spawn(c, type, 'N', 1, false, 17);
    assert.equal(held(c, e), 0, type + ' walks through');
  }
  const c = arena({ flower: false }); c.rules = null;
  const mouse = spawn(c, 'mouse', 'N', 1, false, 17);
  assert.equal(held(c, mouse), 0, '1부: no bush');
});

test('3.9.0 storyFlowers: one bush per open dealt head at 30-70% of its own stretch, beats in [0, beat); pure, memoised and frozen', () => {
  for (const seed of [1, 2, 3, 4, 5, 13]) for (let stage = 9; stage <= 12; stage++) {
    const t = storyFlowers(seed, stage), deal = dealOf(seed, stage);
    assert.equal(t, storyFlowers(seed, stage), 'memoised');
    assert.equal(t, STORY_ZONES[SPRING_CHAPTERS[stage - 1].zone](seed, stage), 'the row\'s zone reads it');
    assert.ok(Object.isFrozen(t) && Object.isFrozen(t.spots) && Object.isFrozen(t.beats));
    assert.equal(t.kind, 'flower');
    assert.equal(t.spots.length, deal.openPaths.filter(id => Object.values(deal.heads).includes(id)).length, seed + '/' + stage);
    for (const [i, spot] of t.spots.entries()) {
      assert.ok(spot.d >= 0.3 * spot.own - 1e-9 && spot.d <= 0.7 * spot.own + 1e-9, 'within its head\'s stretch');
      assert.equal(bushOf(t, { pathId: spot.road, d: spot.d }), i, 'the bush is on its road');
      assert.ok(t.beats[i] >= 0 && t.beats[i] < F.beat);
    }
  }
});

test('3.9.0 the 도롱뇽 leaves a piece every metre, 12 at most a body and 48 on the field; a body on one walks ×1.25; a fountain washes them', () => {
  assert.deepEqual({ ...SLIME }, { every: 1, life: 4, perBody: 12, cap: 48, speed: 1.25, after: 1, fountain: 1.5 });
  const c = arena({ flower: false });
  // Each salamander is carried a metre a tick (faster than any walks), so it lays a piece a tick: 12 each at most, 48 in all from the fifth.
  const lizards = Array.from({ length: 5 }, (_, i) => spawn(c, 'salamander', 'N', 1, false, 5 + i * 0.01));
  for (const e of lizards) e.hp = e.maxHp = 1e9;
  const laid = () => { const by = new Map(); for (const p of c.slime ?? []) by.set(p.owner, (by.get(p.owner) ?? 0) + 1); return [...by.values()]; };
  for (let i = 0; i < 20; i++) { for (const e of lizards.slice(0, 4)) e.d += SLIME.every; tick(c); }
  assert.deepEqual(laid(), [12, 12, 12, 12], 'twelve a body');
  for (let i = 0; i < 5; i++) { lizards[4].d += SLIME.every; tick(c); }
  assert.equal(c.slime.length, SLIME.cap, 'the field holds 48 at most');
  assert.equal(events(c, 'slime').length, SLIME.cap, 'a slime event a piece (the view draws them)');
  // A mouse on the trail walks ×1.25 (the pieces lie about a metre apart from d 6 to 17: one is always within reach).
  const mouse = spawn(c, 'mouse', 'N', 1, false, 11);
  tick(c); const from = mouse.d; tick(c);
  const pace = mouse.d - from, m = c.mob.get(mouse);
  assert.ok(m.slimeT > 0, 'on the slime');
  const ref = arena({ flower: false }), plain = spawn(ref, 'mouse', 'N', 1, false, mouse.d);
  tick(ref); const f2 = plain.d; tick(ref);
  near(pace / (plain.d - f2), SLIME.speed, 1e-6);
  // A wash takes every piece within its reach, and says how many.
  const before = c.slime.length, at = c.slime[0];
  washSlime(c, at.x, at.z, 3);
  const washed = events(c, 'slimeWash').at(-1);
  assert.ok(washed && washed.n > 0 && c.slime.length === before - washed.n);
  assert.ok(c.slime.every(p => (p.x - at.x) ** 2 + (p.z - at.z) ** 2 > 9));
});

test('3.9.0 꽃사마귀 여왕: at 3 s it stops exactly the two towers nearest it within 5 m for 3 s; a scarecrow sheltering them falls instead', () => {
  const c = arena({ flower: false }), e = spawn(c, 'mantis', 'N', 1, false, 20), hud = c.s.bosses[0];
  e.hp = e.maxHp = 1e12; e.frozen = 1e9;
  const a = tower(c, 'sling', e.x + 2, e.z), b = tower(c, 'sling', e.x - 3, e.z), far = tower(c, 'sling', e.x + 4.5, e.z), out = tower(c, 'sling', e.x + 6, e.z);
  for (let i = 0; i < (STOP.first - STOP.warn) / DT - 1; i++) tick(c);
  assert.ok(!hud.burial, 'no mark yet');
  tick(c, 2);
  assert.deepEqual([...hud.burial.towerIds].sort(), [a.id, b.id].sort(), 'the two nearest within reach are marked a second ahead');
  for (let i = 0; i < STOP.warn / DT + 2 && !(a.stunned > 0); i++) tick(c);
  assert.ok(a.stunned > 0 && b.stunned > 0 && !(far.stunned > 0) && !(out.stunned > 0));
  near(a.stunned, STOP.time, 2 * DT + 1e-9);
  assert.ok(events(c, 'bossAbility').some(x => x.ability === 'stop'));
  // A straw scarecrow guarding both takes the next stop and falls; neither tower stops.
  a.stunned = b.stunned = 0;
  const crow = Object.assign(tower(c, 'scarecrow', e.x, e.z + 2), { straw: 0 });
  for (let i = 0; i < 14 / DT && !(crow.straw > 0); i++) { tick(c); assert.ok(!(a.stunned > 0) && !(b.stunned > 0)); }
  assert.equal(crow.straw, towerMemory(c, crow).base.restraw, 'it fell for the towers');
});

test('3.9.0 꽃사마귀 여왕: a bar break shows its landing 1 s ahead and it leaps 8 m along the road; in a honey pool it is held 1.5 s instead', () => {
  assert.deepEqual(BARS.mantis, { lines: [2 / 3, 1 / 3], crate: true, story: { visitLines: [2 / 3] } });
  const c = arena({ flower: false }), e = spawn(c, 'mantis', 'N', 1, false, 20), hud = c.s.bosses[0];
  e.hp = e.maxHp = 1e12;
  tick(c);
  const d0 = e.d; e.phase = 1; tick(c);
  assert.ok(hud.blink && hud.blink.petals, 'the landing shows');
  for (let i = 0; i < LEAP.preview / DT - 2; i++) { tick(c); near(e.d, d0, 0.05); }
  tick(c, 3);
  near(e.d, d0 + LEAP.metres, 0.1);
  assert.ok(events(c, 'blink').some(x => x.petals));
  const h = arena({ flower: false }), q = spawn(h, 'mantis', 'N', 1, false, 20);
  q.hp = q.maxHp = 1e12;
  tick(h);
  h.s.pools.push({ id: 1, x: q.x, z: q.z, r: 2.5, t: 9, dur: 10 });
  const d1 = q.d; q.phase = 1;
  let still = 0;
  for (let i = 0; i < 3 / DT; i++) { const d = q.d; tick(h); if (q.d === d) still++; }
  assert.ok(events(h, 'bossAbility').some(x => x.ability === 'stuck'));
  assert.ok(!events(h, 'blink').length, 'no leap');
  near(still * DT, LEAP.honeyHold, 3 * DT);
  assert.ok(q.d < d1 + 3, 'it did not jump ahead');
});

test('3.9.0 the stage-12 finale leaves the basket; a 2부 run from its clear has it; in endless from k193 once 꽃밭 is built; a pool then holds as a bush', () => {
  const row = SPRING_CHAPTERS[11];
  assert.equal(row.gear, 'basket');
  assert.ok(leavesGear(row, { enemy: 'mantis', boss: true }));
  assert.ok(!leavesGear(SPRING_CHAPTERS[10], { enemy: 'mantis', boss: true }), 'the stage-11 visit does not');
  assert.equal(gearAt({ s: { mode: 'story', chapter: 12, phase: 'chapterClear', run: { campaign: 'spring' } } }).basket, true);
  assert.equal(gearAt({ s: { mode: 'endless' }, forestK: 192 }).basket, undefined);
  assert.equal(gearAt({ s: { mode: 'endless' }, forestK: 193 }).basket, isBuilt('flower') ? true : undefined);
  assert.equal(GEAR.basket.endlessFrom, 193);
  // With the basket on, a live honey pool hosts a bush at its centre: a mouse walking in waits once for the pool's beat (from its birth); told once.
  const c = arena({ flower: false });
  c.data.gear = Object.freeze({ basket: true });
  const mouse = spawn(c, 'mouse', 'N', 1, false, 10);
  tick(c);
  const ahead = { d: mouse.d + 2 }, mark = c.mob.get(mouse);
  c.s.pools.push({ id: 7, x: mouse.x, z: mouse.z, r: 2.5, t: 9.5, dur: 10 });
  const stood = held(c, mouse, ahead.d + 3, 8);
  assert.ok(stood > 0 && stood <= F.beat + 2 * DT + 1e-9, 'held ' + stood);
  assert.deepEqual(mark.poolSeen, [7]);
  assert.deepEqual(events(c, 'gearGain'), [{ type: 'gearGain', id: 'basket' }]);
});

test('3.9.0 the endless 꽃밭: built (k49-72 of year 1, k169-192 of year 2), a bush per open logical road for seeds 1-50, the salamander and the mantis', () => {
  assert.ok(isBuilt('flower'));
  assert.equal(builtZoneAt(49)?.id, 'flower'); assert.equal(builtZoneAt(72)?.id, 'flower');
  assert.equal(builtZoneAt(48)?.id === 'flower', false); assert.equal(builtZoneAt(73)?.id === 'flower', false);
  assert.equal(builtZoneAt(169)?.id, 'flower');
  for (let seed = 1; seed <= 50; seed++) for (const k of [49, 60, 72, 169, 192]) {
    const t = flowerSpots(seed, k);
    assert.ok(t && t.kind === 'flower' && Object.isFrozen(t), seed + '/' + k);
    assert.equal(t, flowerSpots(seed, k));
    assert.equal(t.beats.length, t.spots.length);
    assert.ok(t.spots.length >= 1);
    for (const [i, spot] of t.spots.entries()) assert.equal(bushOf(t, { pathId: spot.road, d: spot.d }), i);
  }
  assert.equal(flowerSpots(1, 48), null); assert.equal(flowerSpots(1, 73), null);
  assert.equal(SEASON_GUESTS.flower.species, 'salamander');
  assert.equal(MASTERS.flower, 'mantis');
  assert.ok(ENEMIES.mantis.master && ENEMIES.mantis.spring && ENEMIES.salamander.spring);
});
