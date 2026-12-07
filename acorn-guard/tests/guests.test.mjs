// 3.5.0 다섯 손님 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): the rules of the guests that live in the body's hits (sim/guests.js soak and grow,
// sim/enemies.js splitWorm, combat.hit, economy.js): the 쇠똥구리's snowball and the 지렁이's split, the 오소리's dig and breakout (guestMove, digSpot,
// economy.leaks), and what the damage forecast makes of them. The visitor engine (squads, debuts, weights, the endless forest's roll), the 고라니 and the
// 청개구리 are tested in tests/visitors.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { MAP } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { ENEMIES } from '../src/data/enemies.js';
import { DT, HERO, LOGROLL, THREAT, WAVE } from '../src/data/constants.js';
import { LATE } from '../src/data/late.js';
import { TOWER_ORDER } from '../src/data/towers.js';
import { initWorld, routes } from '../src/sim/world.js';
import { digSpot } from '../src/sim/guests.js';
import { omenFx } from '../src/sim/omen.js';
import { checkDigSpots } from '../tools/validate-data.mjs';
import { spawn, moveEnemies, addSlow, enemyHp, wormCut } from '../src/sim/enemies.js';
import { hit, payload, areaHit, poison, frostResist } from '../src/sim/combat.js';
import { baseBounty, deaths, leaks } from '../src/sim/economy.js';
import { fieldsTick } from '../src/sim/awaken.js';
import { expectedDps } from '../src/sim/damage-forecast.js';
import { refresh } from '../src/sim/perks.js';
import { auras, model } from '../src/sim/towers.js';
import { forest } from '../src/sim/_fixtures/forest.js';
import { createBot } from '../src/sim/bot.js';
import { practiceSim } from '../src/game/practice.js';

const ones = Array(CHAPTERS.length).fill(1);
// A one-forest arena on the production map (tests/visitors.test.mjs's): flat tuning, so a measured number is the rule's own.
function arena(chapter, seed = 7) {
  const c = { data: { MAP, WAVES, CHAPTERS, TUNING: { ...TUNING, chapterHpMul: ones, bossHpMul: ones, coinMul: ones, speedMul: ones }, jackpots: false }, foot: MAP.footprint,
    rng: 1, nextId: 1, tick: 0, revision: 0, seen: new Set(), mob: new WeakMap(), coinMem: new WeakMap(), shotMem: new WeakMap(),
    towerMem: new WeakMap(), events: [], deaths: [], killWindow: [], lastMultiKillTick: null, heroCooldown: 0, pickT: 0, streak: 0, autoCarry: 0, coinCarry: Object.create(null),
    rain: null, comboT: 0, schedules: new WeakMap(),
    emit(type, fields) { this.events.push({ type, ...fields }); } };
  c.s = { t: 0, chapter, mode: 'story', difficulty: 'normal', run: { seenElite: false, seed }, money: 0, wave: { latest: 1, hpMul: 1, running: [] },
    fever: { gauge: 0, t: 0 }, crates: [], hero: { x: 0, z: 12, level: 1, xp: 0, ult: 0, casting: 0, throwT: 0, honeyCd: 0, rallyCd: 0, logCd: 0 }, perks: { owned: [] }, bosses: [],
    barn: { x: 0, z: 0, hp: 100, maxHp: 100, hitT: null },
    towers: [], projectiles: [], coins: [], enemies: [], openPaths: ['N', 'E', 'W', 'S'], traps: [], logs: [], pools: [],
    stats: { dmgDealt: 0, kills: 0, leaks: 0, combo: 0, bestCombo: 0, stolen: 0, collected: 0, autoCollected: 0, chapterStats: { kills: 0, leaks: 0, dmgDealt: 0, collected: 0 } } };
  initWorld(c); refresh(c); c.waveById.set(1, { alive: 0, mod: null });
  c.phase = () => {};
  return c;
}
const tick = c => { moveEnemies(c); fieldsTick(c); c.s.t += DT; c.tick++; };
const walk = (c, seconds) => { for (let i = 0; i < Math.round(seconds / DT); i++) tick(c); };
function tower(c, type, x = 0, z = 0, range = 12) {
  const t = { id: c.nextId++, plotId: 'unit', type, level: 1, stars: 0, branch: null, x, z, range, targetMode: 'first', cheered: false,
    fireT: 0, buildT: 0, kills: 0, dmgDealt: 0, stunned: 0, disabled: 0, overdrive: 0, wakeDwell: 0, beams: [] };
  c.s.towers.push(t); c.towerById.set(t.id, t); auras(c);
  return t;
}
const shot = (c, e, dmg, by = 'tower', family = 'sling', dtype = 'phys') =>
  hit(c, e, payload(c, by === 'tower' || by === 'dot' ? c.s.towers[0].id : 'hero', family, null, dmg, dtype, true, by), e.x, e.z);
const heroHit = (c, e, dmg) => hit(c, e, payload(c, 'hero', 'hero', null, dmg, 'phys', true, 'hero'), e.x, e.z);
const logHit = (c, e, dmg) => hit(c, e, payload(c, 'hero', 'hero', null, dmg, 'crush', false, 'log'), e.x, e.z);
const fireHit = (c, e, dmg) => hit(c, e, payload(c, 'hero', 'hero', null, dmg, 'fire', false, 'fire'), e.x, e.z, 1, true);
const ultHit = (c, e, dmg) => hit(c, e, payload(c, 'hero', 'hero', null, dmg, 'blast', true, 'ult'), e.x, e.z);
const of = (c, type) => c.events.filter(x => x.type === type);
const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

// ---- 쇠똥구리 ----
const BALL = ENEMIES.dungBeetle.ability;
// A beetle of round numbers: 100 health and its starting ball of 35.
function beetle(c, d = 10, path = 'N') {
  const e = spawn(c, 'dungBeetle', path, 1, false, d), m = c.mob.get(e);
  e.hp = e.maxHp = 100; m.ball = BALL.start * 100;
  return [e, m];
}

test('a 쇠똥구리 starts with a snowball of 35% of its health, grows it 3% a metre walked up to 180%, and a knockback never shrinks it', () => {
  const c = arena(7), e = spawn(c, 'dungBeetle', 'N', 1, false, 0), m = c.mob.get(e);
  assert.equal(e.ball, BALL.start);
  assert.ok(near(m.ball, BALL.start * e.maxHp));
  while (e.d < 10) tick(c);
  assert.ok(near(m.ball, (BALL.start + BALL.grow * e.d) * e.maxHp), 'walking ' + e.d.toFixed(2) + ' m');
  assert.ok(near(e.ball, m.ball / e.maxHp));
  // Thrown back 2 m: the ball keeps its size; it grows again as it walks the metres back.
  const ball = m.ball, d = e.d;
  tower(c, 'cannon');
  hit(c, e, { ...payload(c, c.s.towers[0].id, 'cannon', null, 0, 'blast', false, 'tower'), knock: 2 }, e.x, e.z - 1);
  assert.ok(e.d < d - 1.9 && m.ball === ball, 'knocked back to ' + e.d.toFixed(2) + ' m');
  tick(c);
  assert.ok(m.ball > ball);
  // Past 48.3 m (the N road's trunk is at 41.5 m) it is capped.
  while (e.d < 50) tick(c);
  assert.ok(near(m.ball, BALL.max * e.maxHp) && e.ball === BALL.max);
  // A beetle held in place grows nothing.
  e.frozen = 2;
  const held = spawn(c, 'dungBeetle', 'N', 1, false, 5), hm = c.mob.get(held), start = hm.ball;
  held.frozen = 1; walk(c, 0.5);
  assert.equal(hm.ball, start);
});

test('the snowball takes a hit first and the rest spills into the body in the same hit; the tower is credited with all of it', () => {
  const c = arena(7), t = tower(c, 'sling'), [e, m] = beetle(c);
  shot(c, e, 20);
  assert.equal(e.hp, 100, 'a hit smaller than the ball leaves the body whole');
  assert.ok(near(m.ball, 15) && near(e.ball, 0.15));
  const first = of(c, 'hit').at(-1);
  assert.equal(first.dmg, 20);
  assert.equal(first.ball, true, 'white snow numbers');
  assert.equal(t.dmgDealt, 20, 'the tower is credited with the ball\'s share');
  assert.equal(c.s.stats.dmgDealt, 20);
  assert.equal(of(c, 'ballBreak').length, 0);
  shot(c, e, 40);
  assert.equal(m.ball, 0);
  assert.equal(e.ball, 0);
  assert.ok(near(e.hp, 75), 'the 25 the ball could not take lands on the body');
  assert.equal(of(c, 'hit').at(-1).dmg, 40);
  assert.equal(t.dmgDealt, 60);
  assert.deepEqual(of(c, 'ballBreak').map(x => x.id), [e.id], 'one break');
  assert.deepEqual(of(c, 'guestRule'), [{ type: 'guestRule', enemy: 'dungBeetle' }]);
  // With no ball the hits are plain hits.
  shot(c, e, 10);
  assert.ok(near(e.hp, 65));
  assert.equal(of(c, 'hit').at(-1).ball, undefined);
  assert.equal(of(c, 'ballBreak').length, 1);
  assert.equal(of(c, 'guestRule').length, 1, 'told once');
});

test('a broken snowball dazes the beetle 1.2 s (a stun under the usual rules) and never comes back', () => {
  const c = arena(7);
  tower(c, 'sling');
  const [e, m] = beetle(c);
  shot(c, e, 50);
  assert.ok(near(e.stunned, BALL.daze), 'dazed ' + e.stunned);
  assert.ok(of(c, 'status').some(x => x.id === e.id && x.status === 'stun' && x.on));
  const d = e.d;
  walk(c, BALL.daze - 0.1);
  assert.equal(e.d, d, 'it stands while dazed');
  walk(c, 3);
  assert.ok(e.d > d + 1, 'then walks on');
  assert.equal(m.ball, 0, 'a broken ball never grows again');
  assert.equal(e.ball, 0);
  // Resting after a stop (control recovery), a break does not daze it.
  const [rested, rm] = beetle(c, 12);
  rm.controlImmune = 0.5;
  shot(c, rested, 50);
  assert.equal(rested.stunned, 0);
  // A blue beetle (stage 9) shakes it off sooner.
  const blue = arena(9);
  tower(blue, 'sling');
  const [b] = beetle(blue);
  assert.equal(b.tier, 2);
  shot(blue, b, 50);
  assert.ok(near(b.stunned, BALL.daze * frostResist(b, blue)) && b.stunned < BALL.daze, 'blue: ' + b.stunned);
  // A hit that kills does not daze (nor tell anything but the break).
  const [dead] = beetle(c, 14);
  shot(c, dead, 500);
  assert.equal(dead.hp, 0);
  assert.equal(dead.stunned, 0);
});

test('the burning log\'s crush and its fire melt the snowball at once; the crush lands on the body', () => {
  const c = arena(7);
  tower(c, 'sling');
  const [e, m] = beetle(c);
  logHit(c, e, 30);
  assert.equal(m.ball, 0);
  assert.equal(e.ball, 0);
  assert.equal(e.hp, 70, 'the crush lands on the body in full');
  assert.deepEqual(of(c, 'ballMelt').map(x => x.id), [e.id]);
  assert.equal(of(c, 'ballBreak').length, 0);
  assert.equal(of(c, 'hit').at(-1).ball, undefined, 'no snow numbers: the ball took none of it');
  assert.ok(near(e.stunned, BALL.daze), 'a melt dazes it too');
  assert.deepEqual(of(c, 'guestRule').map(x => x.enemy), ['dungBeetle']);
  // The crush keeps its cap (LOGROLL.hitCap of the body's health).
  const [capped] = beetle(c, 12);
  logHit(c, capped, 80);
  assert.equal(capped.hp, 100 - LOGROLL.hitCap * 100);
  // A fire patch's tick melts it and burns the body.
  const [burnt, bm] = beetle(c, 14);
  fireHit(c, burnt, 4.5);
  assert.equal(bm.ball, 0);
  assert.equal(burnt.hp, 95.5);
  assert.equal(of(c, 'ballMelt').length, 3);
  assert.equal(of(c, 'dot').at(-1).ball, undefined);
  // A crush bigger than the body (with its ball melted) is credited with what it took, not with the ball.
  const [weak] = beetle(c, 16);
  weak.hp = 20;
  logHit(c, weak, 30);
  assert.equal(weak.hp, 0);
  assert.equal(of(c, 'hit').at(-1).dmg, 20);
});

test('a hit bigger than the body and its ball kills it; venom ticks and the bombardment are soaked; the hero\'s throw too', () => {
  const c = arena(7), t = tower(c, 'sling');
  const [e] = beetle(c);
  shot(c, e, 200);
  assert.equal(e.hp, 0);
  assert.ok(c.deaths.includes(e));
  assert.equal(of(c, 'hit').at(-1).dmg, 135, 'the ball and the body');
  assert.equal(t.dmgDealt, 135);
  const [v, vm] = beetle(c, 12);
  shot(c, v, 10, 'dot', 'hive', 'poison');
  assert.equal(v.hp, 100);
  assert.ok(near(vm.ball, 25));
  assert.deepEqual(of(c, 'dot').at(-1), { type: 'dot', id: v.id, dmg: 10, dtype: 'poison', ball: true });
  const [u, um] = beetle(c, 14);
  ultHit(c, u, 20);
  assert.equal(u.hp, 100);
  assert.ok(near(um.ball, 15));
  const [h, hm] = beetle(c, 16);
  heroHit(c, h, 20);
  assert.equal(h.hp, 100);
  assert.ok(near(hm.ball, 15));
});

test('a ladybug mends the beetle\'s body, never its ball; a black beetle\'s shield takes the first hit before the ball', () => {
  const c = arena(7);
  tower(c, 'sling');
  const [e, m] = beetle(c);
  e.hp = 50; m.ball = 20; e.ball = 0.2; e.frozen = 5;
  const bug = spawn(c, 'ladybug', 'N', 1, false, e.d);
  tick(c);
  assert.ok(e.hp > 50, 'mended to ' + e.hp);
  assert.equal(m.ball, 20, 'the ball is not');
  // Stage 11: the beetle (from 7) is black, with a first-hit shield.
  const black = arena(11);
  tower(black, 'sling');
  const [b, bm] = beetle(black);
  assert.equal(b.shield, true);
  shot(black, b, 20);
  assert.equal(b.shield, false);
  assert.equal(bm.ball, 35, 'the shield took it');
  assert.equal(b.hp, 100);
  shot(black, b, 20);
  assert.equal(bm.ball, 15, 'then the ball');
});

// ---- 지렁이 ----
const WORM = ENEMIES.worm.ability;
// A worm of 96 health on the north road. The hit that cuts it is a big one for its wave, wormCut: `cut` of a plain worm of wave 1 (8.8 on the flat
// arena), whatever the body's own health; a half's is half that.
const CUT = wormCut(arena(13), 1);
function worm(c, d = 10) {
  const e = spawn(c, 'worm', 'N', 1, false, d);
  e.hp = e.maxHp = 96;
  return e;
}
const alive = c => c.s.enemies.filter(e => e.hp > 0);

test('a big hit cuts a 지렁이 in two: no damage, two bodies of half its health, max health and 0.8 its size, a generation on; the wave counts the twin', () => {
  const c = arena(13), t = tower(c, 'sling'), e = worm(c), m = c.mob.get(e), row = c.waveById.get(1);
  // The parent's venom and slow stay its own.
  poison(c, e, 1, 1, 10, 0, t.id, 0, 4);
  addSlow(m, 0.3, 2); e.slow = 0.3;
  const before = c.events.length, count = row.alive, size = e.size;
  assert.equal(e.gen, 0);
  shot(c, e, 30);
  assert.equal(c.s.enemies.length, 2);
  const twin = c.s.enemies[1], tm = c.mob.get(twin);
  for (const body of [e, twin]) {
    assert.deepEqual([body.hp, body.maxHp, body.gen, body.type], [48, 48, 1, 'worm']);
    assert.ok(near(body.size, size * WORM.shrink));
    assert.equal(body.shield, false);
  }
  assert.equal(twin.d, e.d);
  assert.ok(near(tm.lateral - m.lateral, 2 * WORM.gap), 'side by side');
  assert.equal(row.alive, count + 1, 'the twin counts in the wave');
  assert.equal(t.dmgDealt, 0, 'the hit dealt nothing');
  const events = c.events.slice(before);
  assert.deepEqual(events.filter(x => x.type === 'split'), [{ type: 'split', id: e.id, x: e.x, z: e.z, count: 2, worm: true }]);
  assert.deepEqual(events.filter(x => x.type === 'hit').map(x => [x.id, x.dmg, x.split]), [[e.id, 0, true]]);
  assert.deepEqual(events.filter(x => x.type === 'spawn').map(x => [x.id, x.enemy, x.origin]), [[twin.id, 'worm', 'split']]);
  assert.deepEqual(events.filter(x => x.type === 'guestRule').map(x => x.enemy), ['worm']);
  assert.ok(e.poison > 0 && twin.poison === 0 && twin.slow === 0 && tm.slows.length === 0, 'the twin starts clean');
  assert.equal(tm.lastTower, t.id, 'both pieces remember the tower that cut them');
  // A half cuts once more; a quarter takes a big hit as it comes.
  shot(c, e, 30);
  assert.equal(c.s.enemies.length, 3);
  assert.deepEqual([e.hp, e.maxHp, e.gen], [24, 24, 2]);
  assert.ok(near(e.size, size * WORM.shrink ** 2));
  shot(c, e, 30);
  assert.equal(e.hp, 0);
  assert.equal(c.s.enemies.length, 3);
  assert.equal(of(c, 'split').length, 2);
  assert.equal(of(c, 'guestRule').length, 1, 'told once');
});

test('a small hit never cuts a worm, nor does a venom or fire tick, the burning log or the bombardment; the hero\'s throw does', () => {
  const c = arena(13);
  tower(c, 'sling');
  const e = worm(c);
  assert.ok(near(CUT, WORM.cut * ENEMIES.worm.hp), 'the flat arena\'s wave 1: ' + CUT);
  shot(c, e, 8);
  assert.deepEqual([e.hp, c.s.enemies.length], [88, 1], 'under the cut: a plain hit');
  for (const [how, strike] of [['venom', x => shot(c, x, 30, 'dot', 'hive', 'poison')], ['fire', x => fireHit(c, x, 30)], ['log', x => logHit(c, x, 30)], ['bombardment', x => ultHit(c, x, 30)]]) {
    const body = worm(c, 12), n = c.s.enemies.length;
    strike(body);
    assert.deepEqual([body.hp, body.gen, c.s.enemies.length], [66, 0, n], how);
  }
  const thrown = worm(c, 14), n = c.s.enemies.length;
  heroHit(c, thrown, 30);
  assert.deepEqual([thrown.hp, thrown.gen, c.s.enemies.length], [48, 1, n + 1], 'the boomerang cuts it');
  assert.equal(of(c, 'split').length, 1);
});

test('a worm at a fifth of its health or less takes the big hit and dies; a full field takes it too; a shield takes the first hit', () => {
  const c = arena(13);
  tower(c, 'sling');
  const low = worm(c);
  low.hp = WORM.floor * 96;
  shot(c, low, 30);
  assert.equal(low.hp, 0);
  assert.ok(c.deaths.includes(low));
  assert.equal(c.s.enemies.length, 1);
  // Chipped under the floor by small hits, then the big hit: the mix pays.
  const chipped = worm(c, 12);
  for (let i = 0; i < 10; i++) shot(c, chipped, 8);
  assert.ok(chipped.hp <= WORM.floor * 96);
  shot(c, chipped, 30);
  assert.equal(chipped.hp, 0);
  assert.equal(of(c, 'split').length, 0);
  // The field is full: no twin, the hit lands.
  const full = worm(c, 14);
  const filler = [];
  while (c.s.enemies.length + filler.length < WAVE.fieldLimit) filler.push({ hp: 1 });
  c.s.enemies.push(...filler);
  shot(c, full, 30);
  assert.deepEqual([full.hp, full.gen], [66, 0]);
  c.s.enemies.length -= filler.length;
  // A shield (a black or silver tier's) takes the first hit; the second cuts it.
  const shielded = worm(c, 16);
  shielded.shield = true;
  shot(c, shielded, 30);
  assert.deepEqual([shielded.shield, shielded.hp, shielded.gen], [false, 96, 0]);
  shot(c, shielded, 30);
  assert.equal(shielded.gen, 1);
  assert.equal(c.s.enemies.at(-1).shield, false);
});

test('a tower that one-shots a worm needs seven hits (1 + 2 + 4); a cannon volley cuts every worm under it once, and three volleys end them', () => {
  const c = arena(13);
  tower(c, 'sling');
  worm(c);
  let hits = 0;
  while (alive(c).length) { shot(c, alive(c)[0], 500); hits++; }
  assert.equal(hits, 7);
  assert.equal(c.deaths.length, 4, 'four quarters');
  // Four worms in a file under one shell.
  const d = arena(13), cannon = tower(d, 'cannon');
  for (let i = 0; i < 4; i++) worm(d, 10 + 0.3 * i);
  const shell = () => { const at = alive(d)[1]; areaHit(d, at.x, at.z, { ...payload(d, cannon.id, 'cannon', null, 40, 'blast', false, 'tower'), splash: 3 }, 'chestnut'); };
  shell();
  assert.equal(alive(d).length, 8);
  assert.ok(alive(d).every(e => e.gen === 1 && e.hp === 48), 'each cut once: the twins were not under the shell');
  assert.equal(of(d, 'split').length, 4);
  shell();
  assert.equal(alive(d).length, 16);
  assert.ok(alive(d).every(e => e.gen === 2 && e.hp === 24));
  shell();
  assert.equal(alive(d).length, 0, 'the third volley ends them');
  assert.equal(of(d, 'hit').filter(x => !x.split).length, 16);
});

// 3.5.0 review: at `cut` of the body's own health (0.25 then) no stage-13 tower ever cut a worm (69-136k of health against an L5 cannon's 1-3k hit).
test('the cut is a big hit for the worm\'s wave, not a share of its own health: a tough, tiered or acorn-raised worm cuts at the same hit, a half at half', () => {
  const c = arena(13);
  tower(c, 'sling');
  c.waveById.get(1).adapt = 3;
  const tough = worm(c);
  tough.hp = tough.maxHp = 1e6;
  shot(c, tough, CUT * 0.99);
  assert.deepEqual([tough.gen, c.s.enemies.length], [0, 1], 'just under the cut');
  shot(c, tough, CUT);
  assert.deepEqual([tough.gen, tough.maxHp, c.s.enemies.length], [1, 5e5, 2], 'at the cut: a hundred-thousandth of its health cuts it');
  shot(c, tough, CUT / 2 * 0.99);
  assert.equal(tough.gen, 1);
  shot(c, tough, CUT / 2);
  assert.equal(tough.gen, 2, 'a half cuts at half');
  assert.ok(near(wormCut(c, 1, 1), CUT / 2) && near(wormCut(c, 1, 2), CUT / 4));
  // The wave's own health rule moves it: a later wave's worm needs a bigger hit.
  assert.ok(wormCut(c, 5) > CUT);
});

// 3.5.0 review: on its debut stage the rule must show. Stage 13, seed 3, the good bot: 1383 hits on worms and not one split at the old cut; now its
// towers cut them (a cannon's shell or a lightning shroom's arc, not only a 연쇄 폭발 pop), and the rule's toast is told.
test('stage 13 with the good bot: the towers cut the worms and the rule is told', () => {
  const sim = practiceSim(13, { seed: 3, skill: 'good', manualUpgrade: true, holdIntro: true, nearTowers: true }), bot = createBot(sim, { seed: 3, skill: 'good' });
  sim.cmd({ type: 'skipIntro' });
  const by = {};
  let told = 0;
  for (let i = 0; i < 20000 && !['lost', 'chapterClear', 'victory'].includes(sim.state.phase); i++) {
    bot.tick(0.1); sim.step(0.1);
    for (const e of sim.drainEvents()) {
      if (e.type === 'hit' && e.split) by[e.by] = (by[e.by] ?? 0) + 1;
      if (e.type === 'guestRule' && e.enemy === 'worm') told++;
    }
    if ((by.tower ?? 0) >= 3 && told) break;
  }
  assert.ok((by.tower ?? 0) >= 3, 'tower cuts: ' + JSON.stringify(by));
  assert.equal(told, 1);
});

// What a worm's pieces count for beyond acorns: the fever gauge and the 연쇄 폭발 card by their share; an awakened burst's spikes or a prism's stack once.
test('four quarters of a worm fill the fever gauge as one worm does, and roll the 연쇄 폭발 card at their share', () => {
  const gauge = (cut) => {
    const k = arena(13), e = spawn(k, 'worm', 'N', 1, false, 10);
    e.hp = e.maxHp = 96;
    if (cut) { heroHit(k, e, 30); for (const x of alive(k)) heroHit(k, x, 30); }
    assert.equal(alive(k).length, cut ? 4 : 1);
    // A venom tick never cuts: the whole worm dies whole.
    for (const x of alive(k)) hit(k, x, payload(k, 'hero', 'hero', null, 500, 'poison', true, 'dot'), x.x, x.z);
    deaths(k);
    assert.equal(of(k, 'kill').length, cut ? 4 : 1);
    return k.s.fever.gauge;
  };
  const one = gauge(false), four = gauge(true);
  assert.ok(one > 0 && near(four, one), four + ' vs ' + one);
});

test('the pieces take the wave\'s acorn factor; four quarters pay one worm\'s acorns and teach its xp, and a quarter that gets in bites a quarter', () => {
  const c = arena(13);
  c.waveById.get(1).adapt = 1.5;
  const whole = spawn(c, 'worm', 'N', 1, false, 10), hp = enemyHp(c, 'worm', 'N', 1, false, null, 1) * 1.5;
  assert.ok(near(whole.maxHp, hp));
  heroHit(c, whole, whole.maxHp);
  assert.ok(alive(c).every(e => near(e.maxHp, hp / 2) && near(e.hp, hp / 2)), 'the halves share the adapted health');
  // Pay: a whole worm (a venom tick never cuts it) against four quarters, on their fractional acorns and their xp.
  const pay = (kill) => {
    const k = arena(13), e = spawn(k, 'worm', 'N', 1, false, 10);
    e.hp = e.maxHp = 96;
    const carry = () => k.coinCarry.worm ?? 0;
    kill(k, e);
    deaths(k);
    const value = of(k, 'kill').reduce((n, x) => n + x.value, 0) + carry();
    return { value, xp: k.s.hero.xp, kills: of(k, 'kill').length };
  };
  const one = pay((k, e) => hit(k, e, payload(k, 'hero', 'hero', null, 500, 'poison', true, 'dot'), e.x, e.z));
  const four = pay((k, e) => {
    heroHit(k, e, 30); for (const x of alive(k)) heroHit(k, x, 30);
    assert.equal(alive(k).length, 4);
    for (const x of alive(k)) heroHit(k, x, 30);
  });
  const bounty = baseBounty(arena(13), 'worm', 1, false, 1);
  assert.equal(one.kills, 1);
  assert.equal(four.kills, 4);
  assert.ok(near(one.value, bounty) && near(four.value, bounty), one.value + ' / ' + four.value + ' of ' + bounty);
  assert.equal(one.xp, ENEMIES.worm.xp);
  assert.equal(four.xp, ENEMIES.worm.xp, '3 + 3 + 3 + 3');
  // Bites at the barn door: a whole worm and a quarter.
  const bite = (cut) => {
    const k = arena(13), e = spawn(k, 'worm', 'N', 1, false, 10);
    e.hp = e.maxHp = 96;
    if (cut) { heroHit(k, e, 30); heroHit(k, e, 30); }
    e.d = k.paths.get('N').length;
    const before = k.s.barn.hp;
    leaks(k);
    return before - k.s.barn.hp;
  };
  const full = bite(false);
  assert.ok(full > 0);
  assert.ok(near(bite(true), full / 4), 'a quarter bites a quarter');
});

// ---- 오소리 ----
const DIG = ENEMIES.badger.ability;
const open = (c, spot) => [...c.plotById.values()].some(p => p.open && (p.x - spot.x) ** 2 + (p.z - spot.z) ** 2 <= DIG.cover ** 2);
// The arena's sites, as a stage-`chapter` board has them open (the arena makes none; digSpot looks for one by the spot).
function sites(c) {
  for (const p of MAP.plots) c.plotById.set(p.id, { id: p.id, x: p.x, z: p.z, open: p.chapter <= c.s.chapter });
  return c;
}
// A badger of stage 16 on road N of wave `wave`, with the hero far from its road (the hero beside it pauses the dig).
function badger(c, d = 0, wave = 1) {
  sites(c); c.s.hero.x = 60; c.s.hero.z = 60;
  if (!c.waveById.has(wave)) c.waveById.set(wave, { alive: 0, mod: null });
  const e = spawn(c, 'badger', 'N', wave, false, d);
  return [e, c.mob.get(e)];
}
// Ticks until `done()`, at most `limit` s; how many it took.
function until(c, done, limit = 120) {
  for (let n = 1; n <= Math.round(limit / DT); n++) { tick(c); if (done()) return n; }
  assert.fail('not within ' + limit + ' s');
}

test('an 오소리 digs 8 m before its road\'s branch meets another open road, at most 60% of a lone road and never under 5 m, by an open site', () => {
  const c = sites(arena(16)), spot = id => digSpot(c, id);
  // The story's four roads (their branches end at N 24.5, E 15, W 56 and S 39.5 m). The design table read S 28.5 m by another measure of its trunk;
  // the rule's own spot is 39.5 - 8 = 31.5 m, with C2 3.7 m away (N: W2 4.8 m, E: C3 4.4 m, W: F1 6.7 m, the tightest).
  assert.deepEqual(['N', 'E', 'W', 'S'].map(id => Math.round(spot(id).d * 100) / 100), [16.5, 7, 48, 31.5]);
  for (const id of ['N', 'E', 'W', 'S']) {
    const at = spot(id), q = c.paths.get(id);
    assert.ok(open(c, at), id + ' has a site within ' + DIG.cover + ' m');
    assert.ok(at.d >= DIG.min && at.d < q.length, id);
  }
  // A lone road: 60% of it.
  c.s.openPaths = ['S'];
  assert.ok(Math.abs(spot('S').d - DIG.share * c.paths.get('S').length) < 1e-9);
  // A short road: never under `min` m from the burrow, and with no site near it the spot is the rule's own.
  const short = routes({ paths: [{ id: 'R', chapter: 1, air: false, points: [[0, 0], [6, 0]] }] });
  assert.deepEqual(digSpot({ paths: short, s: { openPaths: ['R'] }, plotById: new Map() }, 'R'), { d: DIG.min, x: DIG.min, z: 0 });
  // No site near the rule's spot: it moves back up the road to the first metre that has one.
  const far = routes({ paths: [{ id: 'R', chapter: 1, air: false, points: [[0, 0], [100, 0]] }] });
  const plots = new Map([['A', { x: 20, z: 7, open: true }], ['B', { x: 58, z: 9, open: true }], ['C', { x: 60, z: 2, open: false }]]);
  assert.equal(digSpot({ paths: far, s: { openPaths: ['R'] }, plotById: plots }, 'R').d, 22, 'the first metre within 7.5 m of A (B stands 9 m off the road, C is shut)');
  // The validator holds every story stage the badger may come in (the forest's layouts: tests/endless-forest.test.mjs), and catches a bare board.
  assert.deepEqual(checkDigSpots(), []);
  assert.ok(checkDigSpots({ ...MAP, plots: [] }).length >= 4);
});

test('an 오소리 walks to its dig spot and stops there, digs 8 s, then breaks out under the barn: one leak of 4 by the stage\'s bite rules, no rush', () => {
  const c = arena(16), [e, m] = badger(c, 0, THREAT.rushFrom), route = c.paths.get('N');
  const walked = until(c, () => e.digging);
  assert.equal(e.d, m.digAt);
  assert.ok(Math.abs(walked * DT - m.digAt / ENEMIES.badger.speed) < 0.2, 'walked ' + (walked * DT).toFixed(2) + ' s');
  assert.deepEqual(of(c, 'digStart').map(x => [x.id, x.pathId]), [[e.id, 'N']]);
  assert.deepEqual(c.events.filter(x => x.type === 'status' && x.status === 'dig').map(x => x.on), [true]);
  assert.deepEqual(of(c, 'guestRule').map(x => x.enemy), ['badger']);
  // It stands, its dig line filling (e.dig) on its own clock.
  const x = e.x, z = e.z;
  walk(c, 4 - DT);
  assert.ok(Math.abs(e.dig - 0.5) < 1e-6 && e.x === x && e.z === z && e.digging && !e.breach, 'half dug: ' + e.dig);
  const rest = until(c, () => e.breach);
  assert.equal(rest, 240, 'the 480th tick of digging breaks out');
  assert.equal(e.dig, 1);
  assert.equal(e.d, route.length);
  assert.deepEqual(of(c, 'breach'), [], 'said where it bites');
  assert.deepEqual(c.events.filter(x => x.type === 'status' && x.status === 'dig').map(x => x.on), [true, false]);
  assert.equal(of(c, 'digStart').length, 1);
  assert.deepEqual(of(c, 'rush').concat(of(c, 'rushWarn')), [], 'it never ran the trunk');
  // The bite: `breach` (not the walk-in bite) by the late stages' animal bite and the wave's omen; one leak, flagged, and the badger is gone.
  const before = c.s.barn.hp;
  leaks(c); leaks(c);
  const bite = DIG.breach * LATE.bite.animal * (omenFx(c, e.wave)?.bite ?? 1);
  assert.ok(near(before - c.s.barn.hp, bite), 'bit ' + (before - c.s.barn.hp));
  assert.deepEqual(of(c, 'breach').map(x => [x.id, x.pathId]), [[e.id, 'N']]);
  assert.deepEqual(c.events.filter(x => x.type === 'breach' || x.type === 'leak').map(x => x.type), ['breach', 'leak'], 'the dirt, then the bite');
  assert.deepEqual(of(c, 'leak').map(x => [x.id, x.enemy, x.breach, near(x.bite, bite)]), [[e.id, 'badger', true, true]]);
  assert.ok(!c.s.enemies.includes(e));
  // An ordinary leak carries no flag (a badger that walked in would bite its own 1.5).
  const k = arena(16), [w] = badger(k, 10);
  w.d = k.paths.get('N').length;
  leaks(k);
  assert.ok(near(of(k, 'leak')[0].bite, ENEMIES.badger.bite * LATE.bite.animal * (omenFx(k, 1)?.bite ?? 1)) && !('breach' in of(k, 'leak')[0]));
});

test('a freeze, a stun or the hero beside it pauses an 오소리\'s dig; a knockback sends it walking back, and it resumes with its clock kept', () => {
  const c = sites(arena(16)), [e, m] = badger(c, digSpot(c, 'N').d);
  walk(c, 1);
  assert.ok(e.digging && near(e.dig, 1 / DIG.digTime), 'digging from its first tick there');
  const held = (what, seconds = 1) => { const was = m.digT; what(); walk(c, seconds); return m.digT - was; };
  assert.equal(held(() => { e.frozen = 1; }), 0, 'frozen');
  assert.equal(held(() => { e.stunned = 1; }), 0, 'stunned');
  assert.equal(held(() => { c.s.hero.x = e.x; c.s.hero.z = e.z + HERO.wakeR - 0.05; }), 0, 'the hero beside it');
  assert.ok(near(held(() => { c.s.hero.z = e.z + HERO.wakeR + 0.3; }), 1, 1e-6), 'the hero a step away');
  assert.ok(e.digging);
  // Thrown back 2 m it walks back, its two seconds of digging kept, and digs the six left.
  c.s.hero.x = 60;
  tower(c, 'cannon');
  hit(c, e, { ...payload(c, c.s.towers[0].id, 'cannon', null, 0, 'blast', false, 'tower'), knock: 2 }, e.x, e.z - 1);
  assert.ok(e.d < m.digAt - 1.9);
  assert.ok(!e.digging, 'the push stops the dig at once');
  tick(c);
  assert.ok(!e.digging && near(m.digT, 2, 1e-6) && near(e.dig, 2 / DIG.digTime, 1e-6));
  until(c, () => e.digging);
  assert.equal(e.d, m.digAt);
  assert.equal(until(c, () => e.breach), 359, 'six seconds more');
  assert.deepEqual(c.events.filter(x => x.type === 'status' && x.status === 'dig').map(x => x.on), [true, false, true, false]);
  assert.equal(of(c, 'digStart').length, 1, 'it sets to work again, the dirt spray said once');
  assert.equal(of(c, 'guestRule').length, 1, 'the rule is told once');
});

test('an 오소리 killed while it digs pays its bounty and xp like any animal, and bites nothing', () => {
  const c = sites(arena(16)), [e] = badger(c, digSpot(c, 'N').d);
  walk(c, 3);
  assert.ok(e.digging);
  heroHit(c, e, e.maxHp * 2);
  deaths(c);
  const before = c.s.barn.hp;
  leaks(c);
  const value = of(c, 'kill').reduce((n, x) => n + x.value, 0) + (c.coinCarry.badger ?? 0);
  assert.ok(near(value, baseBounty(arena(16), 'badger', 1, false, 1)), value + '');
  assert.equal(c.s.hero.xp, ENEMIES.badger.xp);
  assert.equal(c.s.barn.hp, before);
  assert.deepEqual(of(c, 'breach'), []);
  // Felled in the very tick it breaks out: a kill, no breach and no bite (3.5.0 review: the dirt at the door showed for a bite never taken).
  const k = sites(arena(16)), [b] = badger(k, digSpot(k, 'N').d);
  until(k, () => b.breach);
  heroHit(k, b, b.maxHp * 2);
  deaths(k);
  const was = k.s.barn.hp;
  leaks(k);
  assert.deepEqual([of(k, 'kill').length, of(k, 'breach').length, of(k, 'leak').length, k.s.barn.hp], [1, 0, 0, was]);
});

// ---- the damage forecast ----
// A one-road board whose wave is a file of `enemy` (tests/visitors.test.mjs guestCards): what a card of `family` at site P1 is worth with its Lv1 model's
// numbers changed by `over` (no crits).
function cards(enemy) {
  const data = structuredClone(forest);
  data.MAP.paths = [{ id: 'N', chapter: 1, air: false, points: [[-40, -12], [55, -12]] }];
  data.MAP.plots = [{ id: 'P1', chapter: 1, x: 0, z: -8, pad: [0, -5.8] }];
  Object.assign(data.CHAPTERS[0], { newPaths: ['N'], unlock: TOWER_ORDER, countdown: 1000 });
  data.WAVES = [[{ groups: [{ enemy, count: 16, interval: 1.2, delay: 0, path: 'N', elite: false }] }]];
  let c = null;
  createSim({ data, seed: 3, practice: true }, ctx => { c = ctx; });
  const w = c.s.wave, index = w.next ?? w.latest, mod = w.next != null ? w.nextMod : w.mod, hp = enemyHp(c, enemy, 'N', index, false, mod);
  let n = 0;
  return { hp, cut: wormCut(c, index, 0, mod), price: (family, over) => expectedDps(c, c.plotById.get('P1'), family, { ...model(c, family, 1, null, 0, 1), crit: 0, ...over }, 'probe' + n++) };
}

// The forecast is rounded to 0.1, so its ratios hold to about a percent.
const close = (a, b, rel = 0.01) => Math.abs(a / b - 1) <= rel;

test('the damage forecast counts a 쇠똥구리\'s snowball as the size it has grown to where the card stands', () => {
  // A one-shot model against one that takes a tenth of a plain body: ten times the health (with its ball) of the bodies it meets, over that of a plain one.
  const plain = cards('mouse'), beetles = cards('dungBeetle');
  const health = ({ hp, price }) => price('sling', { dmg: 1e7 }) / price('sling', { dmg: 0.1 * hp }) / 10;
  assert.ok(close(health(plain), 1), 'the yardstick: a mouse is its health');
  // P1 stands over metres 35-45 of the road: a ball of 1.4-1.7 of the beetle's health on top of it.
  const share = health(beetles);
  assert.ok(share > 1 + BALL.start + BALL.grow * 33 && share < 1 + BALL.start + BALL.grow * 47, 'ball and body: ' + share.toFixed(3));
});

test('the damage forecast prices a hit that would cut a worm at a seventh of the worm, a splash at a third', () => {
  const { hp, cut, price } = cards('worm');
  // The cut is the sim's (wormCut: the plain worm of the wave priced), a small share of this worm.
  assert.ok(cut > 0 && cut < 0.1 * hp, cut + ' of ' + hp);
  const under = 0.96 * cut, below = price('sling', { dmg: under }), big = price('sling', { dmg: 2 * hp });
  assert.ok(below > 0);
  assert.ok(close(price('sling', { dmg: under / 2 }), below / 2), 'under the cut a hit is a hit');
  assert.ok(close(big / below, hp / 7 / under), 'a one-shot sniper: ' + (big / below).toFixed(3));
  const shell = price('cannon', { dmg: under }), bigShell = price('cannon', { dmg: 2 * hp });
  assert.ok(close(bigShell / shell, hp / 3 / under), 'a cannon: ' + (bigShell / shell).toFixed(3));
  assert.ok(close(price('cannon', { dmg: cut }) / bigShell, 1), 'a shell at the cut is priced as a cutting one');
  assert.ok(bigShell > big, 'the cannon beats the one-shot sling here');
});

// A one-road board of 95 m with a squad of six 오소리 a second apart: the rule's spot is 57 m (60% of the lone road), with site P1 4 m beside it and
// site P2 at the trunk, 90 m down the road.
function digCards() {
  const data = structuredClone(forest);
  data.MAP.paths = [{ id: 'N', chapter: 1, air: false, points: [[-40, -12], [55, -12]] }];
  data.MAP.plots = [{ id: 'P1', chapter: 1, x: 17, z: -8, pad: [17, -5.8] }, { id: 'P2', chapter: 1, x: 50, z: -8, pad: [50, -5.8] }];
  Object.assign(data.CHAPTERS[0], { newPaths: ['N'], unlock: TOWER_ORDER, countdown: 1000 });
  data.WAVES = [[{ groups: [{ enemy: 'badger', count: 6, interval: 1, delay: 0, path: 'N', elite: false }] }]];
  let c = null;
  createSim({ data, seed: 3, practice: true }, ctx => { c = ctx; });
  let n = 0;
  return { c, price: (plot, family, over) => expectedDps(c, c.plotById.get(plot), family, { ...model(c, family, 1, null, 0, 1), crit: 0, ...over }, 'probe' + n++) };
}

test('the damage forecast meets an 오소리 at its dig spot for its 8 s of digging, and never at the trunk past it', () => {
  const { c, price } = digCards(), spot = digSpot(c, 'N');
  assert.equal(spot.d, 57);
  // The trunk: nothing to shoot (the badgers break out under the barn).
  for (const family of ['sling', 'cannon', 'hive']) assert.equal(price('P2', family), 0, family + ' at the trunk');
  assert.ok(price('P1', 'sling') > 0);
  // The file stops at the spot and is gone from the road 8 s after it gets there.
  const [file] = c.damageForecast.groups;
  assert.equal(file.digAt, spot.d);
  assert.ok(near(file.breachAt - file.digAt / file.speed, DIG.digTime));
  // So the squad stands together there: a shell lands on all of them, a single shot on one (the same rate and damage).
  const cannon = model(c, 'cannon', 1, null, 0, 1), even = { dmg: 1, rate: cannon.rate };
  const ratio = price('P1', 'cannon', even) / price('P1', 'sling', { ...even, shots: 1 });
  assert.ok(ratio > 3, 'the shell meets ' + ratio.toFixed(2) + ' of them');
});
