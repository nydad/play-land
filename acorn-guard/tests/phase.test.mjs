// 3.7.0 숲의 우두머리 (sim/phase.js, data/bars.js; docs/SEQUEL.md F6): from endless wave 25 the bear, the king beetle's seat and the masters carry a
// three-segment bar. A line crossed breaks it (several in one tick each in turn, the damage carrying on); a segment that lasted 6 s pays an acorn
// rain of 5% of the leader's bounty in 12 handfuls, wakes every stopped tower and shows the next move 1.5 s ahead, and the second break of a bar
// with a crate pulls the next scheduled supply crate to the leader, a big one at least (sim/economy.js pullCrate, sim/luck.js rollSlot's floor).
// The HUD draws the break lines in cream (ui/boss-hud.js breakLines). Nothing happens in the story or before wave 25, and rollSlot with no options
// is 3.6.0's.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Worker } from 'node:worker_threads';
import { createSim } from '../tools/rules4.mjs';
import { spawn } from '../src/sim/enemies.js';
import { hit, payload } from '../src/sim/combat.js';
import { phases, phaseOf, beatOf } from '../src/sim/phase.js';
import { baseBounty, crateInterval, crates, pullCrate } from '../src/sim/economy.js';
import { noBuffs, rollSlot, slotRule, slotSymbols } from '../src/sim/luck.js';
import { dist2, random, walkable } from '../src/sim/world.js';
import { stat } from '../src/sim/perks.js';
import { BARS, BREAK } from '../src/data/bars.js';
import { ENEMIES } from '../src/data/enemies.js';
import { FOREST } from '../src/data/endless-forest.js';
import { CRATE, DT, ENDLESS, SLOT, SUPPLY } from '../src/data/constants.js';
import { AFFIX, SALT } from '../src/data/omens.js';
import { VISIT_SALT } from '../src/data/visitors.js';
import { ROAD_SHUFFLE } from '../src/data/roads.js';
import { breakLines, makeBossHud, phaseLines } from '../src/ui/boss-hud.js';
import { complete } from '../src/sim/waves.js';
import { CAMPAIGNS } from '../src/data/campaigns.js';

const OFF = ENDLESS.offset;
// The sim's private context in the endless forest (createSim's practice hook), standing at endless wave k (the slot reads the wave the run is at).
function forest(k = 48, options = {}) {
  let c = null;
  createSim({ seed: 1, mode: 'endless', practice: true, ...options }, ctx => { c = ctx; });
  c.s.endless.current = c.s.endless.wave = k; c.s.wave.latest = OFF + k;
  c.events.length = 0;
  return c;
}
// A leader of endless wave k on the first open road (its wave's record made if missing); seat: the species whose seat it took (a winter leader).
function leader(c, type, k, seat = null) {
  const wave = OFF + k;
  if (!c.waveById.has(wave)) c.waveById.set(wave, { globalIndex: wave, alive: 0, mod: null });
  const e = spawn(c, type, c.s.openPaths[0], wave, false, 0, 0, 'scheduled', null, 1, false, 0, 1, false, null, false, seat);
  c.events.length = 0;
  return e;
}
// A stand-in tower (only its stop fields are read here).
function tower(c, type, x, z) {
  const t = { id: c.nextId++, plotId: 'unit', type, level: 1, stars: 0, branch: null, x, z, range: 12, kills: 0, dmgDealt: 0, stunned: 0, disabled: 0, wakeDwell: 0 };
  c.s.towers.push(t); c.towerById.set(t.id, t); return t;
}
// `seconds` of bar ticks (phases alone: nothing else moves), then a cut to `frac` of its health and the tick that reads it.
const run = (c, seconds) => { for (let i = 0, n = Math.round(seconds / DT); i < n; i++) phases(c); };
const cut = (c, e, frac) => { e.hp = e.maxHp * frac; phases(c); };
const of = (c, type) => c.events.filter(ev => ev.type === type);
const drained = c => c.events.splice(0);
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, a + ' != ' + b);
// The bounty a leader's kill counts before luck and fever (economy.deaths: a winter leader in a seat counts the seat's).
const bounty = (c, e, species = e.type) => baseBounty(c, species, e.wave, false, stat(c, 'eco', 'coinValue', 1), 0);

test('3.7.0 the bars\' numbers: the eagle at 2/3 and 1/3, the bear at 2/3 and its rage, the king beetle at two of its shells; from endless wave 25', () => {
  // 3.8.0 봄숲: 수달 대장 carries the eagle's lines, and a 2부 visit breaks once (story.visitLines). 3.9.0 솔숲: so does the eagle's (act 2's leader).
  assert.deepEqual(BARS, { eagle: { lines: [2 / 3, 1 / 3], crate: true, story: { visitLines: [2 / 3] } }, bear: { lines: [2 / 3, 0.3], crate: true, story: { visitLines: [], howl: { time: 6, pace: 1.2 } } }, kingbeetle: { lines: [0.5, 0.25], crate: false },
    otterking: { lines: [2 / 3, 1 / 3], crate: true, story: { visitLines: [2 / 3] } },
    mantis: { lines: [2 / 3, 1 / 3], crate: true, story: { visitLines: [2 / 3] } }, // 3.9.0 꽃밭: 꽃사마귀 여왕 as the otter king
    stag: { lines: [2 / 3, 1 / 3], crate: true, story: { visitLines: [2 / 3] } } }); // 4.0.0 풍차 언덕: 큰뿔 사슴 the same
  for (const id of ['otterking', 'eagle', 'mantis', 'stag']) assert.ok(Object.isFrozen(BARS[id].story) && Object.isFrozen(BARS[id].story.visitLines));
  assert.deepEqual(BREAK, { endlessFrom: 25, rain: 0.05, drops: 12, minPhase: 6, cue: 1.5, floor: 'big', salt: 0xd4b7 });
  assert.ok(Object.isFrozen(BARS) && Object.isFrozen(BREAK) && Object.values(BARS).every(row => Object.isFrozen(row) && Object.isFrozen(row.lines)));
  // Where the grown forest's rules start (the recorded waves 1-24 never meet a bar).
  assert.equal(BREAK.endlessFrom, FOREST.from);
  // The bear's second line is its rage; the king beetle's are two of its shells, so the HUD draws one line where both stand.
  assert.equal(BARS.bear.lines[1], ENEMIES.bear.ability.enrageAt);
  for (const at of BARS.kingbeetle.lines) assert.ok(ENEMIES.kingbeetle.ability.thresholds.includes(at));
  for (const row of Object.values(BARS)) assert.ok(row.lines.length === 2 && 1 > row.lines[0] && row.lines[0] > row.lines[1] && row.lines[1] > 0);
  assert.ok(SLOT.tiers.some(t => t.id === BREAK.floor) && SLOT.legacyTiers.some(t => t.id === BREAK.floor));
  // The rain's salt is its own (the salts of tests/data.test.mjs, the year's two new ones, and the keyed ranges).
  const keyed = [[SALT.affix, AFFIX.order.length], [SALT.kind, AFFIX.order.length], [SUPPLY.saltKeystone, 8], [SUPPLY.saltShuffle, 8]];
  const salts = [...Object.values(SALT), ...Object.values(VISIT_SALT), ...Object.values(ROAD_SHUFFLE.salt), ...Object.values(FOREST.salt),
    SUPPLY.saltKeystone, SUPPLY.saltShuffle, 0xb0e, 0xd3e5, 0xd2c1];
  assert.ok(!salts.includes(BREAK.salt) && keyed.every(([base, span]) => BREAK.salt < base || BREAK.salt >= base + span), BREAK.salt.toString(16));
});

test('3.7.0 a bar breaks exactly twice, at its lines in order; a hit through both lines breaks both and pays both, and its damage carries on', () => {
  for (const [type, at] of [['bear', [66, 30]], ['kingbeetle', [50, 25]]]) {
    const c = forest(48), e = leader(c, type, 48), hud = c.s.bosses.at(-1);
    phases(c);
    assert.deepEqual([e.bar, e.phase, hud.bar, phaseOf(c, e)], [true, 0, type, 0]);
    // Down the bar a hundredth a second.
    const seen = [];
    for (let p = 99; p >= 1; p--) {
      e.hp = e.maxHp * p / 100; run(c, 1);
      for (const ev of drained(c)) if (ev.type === 'phaseBreak') seen.push([p, ev.phase, ev.enemy, ev.id, ev.pay, phaseOf(c, e)]);
    }
    assert.deepEqual(seen, [[at[0], 1, type, e.id, true, 1], [at[1], 2, type, e.id, true, 2]], type);
    assert.equal(e.phase, 2);
  }
  // A winter leader in the king beetle's seat carries the beetle's bar; one in a seat without a row carries none.
  const c = forest(93), ant = leader(c, 'antking', 93, 'kingbeetle'), fox = leader(c, 'frostfox', 93, 'boar');
  phases(c);
  assert.deepEqual([ant.bar, c.mob.get(ant).hud.bar, fox.bar, c.mob.get(fox).hud.bar], [true, 'kingbeetle', undefined, undefined]);
  cut(c, ant, 0.49);
  assert.deepEqual(of(c, 'phaseBreak').map(ev => [ev.enemy, ev.phase]), [['antking', 1]]);
  // One hit after a long first segment takes the bear from full to under its rage: both lines break in that tick, both pay (two rains), the
  // second pulls the crate, and the health the hit left is untouched (no invulnerability: the damage past the first line carried on).
  const d = forest(48), bear = leader(d, 'bear', 48), p = forest(48), probe = leader(p, 'bear', 48);
  // (what a hit of 1e6 takes off a bear of this wave, so the one hit can be sized to leave it at about a fifth)
  const before = probe.hp;
  hit(p, probe, payload(p, null, null, null, 1e6, 'blast', true, 'pop'), probe.x, probe.z);
  run(d, 8);
  hit(d, bear, payload(d, null, null, null, 1e6 * 0.8 * bear.maxHp / (before - probe.hp), 'blast', true, 'pop'), bear.x, bear.z);
  const left = bear.hp;
  assert.ok(left > 0 && left / bear.maxHp < BARS.bear.lines[1], 'one hit past both lines: ' + left / bear.maxHp);
  drained(d); phases(d);
  assert.deepEqual(of(d, 'phaseBreak').map(ev => [ev.phase, ev.pay]), [[1, true], [2, true]]);
  assert.equal(of(d, 'coinSpawn').length, 2 * BREAK.drops);
  assert.equal(of(d, 'crateDrop').length, 1);
  assert.equal(bear.hp, left);
  // A bar never breaks again, whatever the bear's health does (a heal, a fall to its last hundredth).
  bear.hp = bear.maxHp; run(d, 7); cut(d, bear, 0.01);
  assert.equal(of(d, 'phaseBreak').length, 2);
});

test('3.7.0 a break pays only when its segment lasted 6 s: 5% of the bounty in 12 handfuls around the leader, stopped towers awake, the next move shown 1.5 s ahead, no fever', () => {
  const c = forest(48), s = c.s, bear = leader(c, 'bear', 48);
  const stunned = tower(c, 'sling', 3, 3), stopped = tower(c, 'cannon', 5, 5), busy = tower(c, 'hive', 7, 7);
  stunned.stunned = 2; stopped.disabled = 4;
  // A first segment of 6 s less a tick: the break comes, and pays nothing.
  run(c, 6 - 2 * DT); cut(c, bear, 0.6);
  assert.deepEqual(of(c, 'phaseBreak').map(ev => [ev.phase, ev.pay]), [[1, false]]);
  assert.deepEqual([of(c, 'coinSpawn').length, of(c, 'wake').length, of(c, 'crateDrop').length, stunned.stunned, stopped.disabled, s.coins.length], [0, 0, 0, 2, 4, 0]);
  assert.ok(!(bear.phaseCue > 0));
  assert.equal(bear.phaseT, 0);
  // A second segment of exactly 6 s pays.
  drained(c);
  run(c, 6 - DT);
  const fever = structuredClone(s.fever), money = s.money, stream = c.rng;
  cut(c, bear, 0.29);
  const [broke] = of(c, 'phaseBreak');
  assert.deepEqual(broke, { type: 'phaseBreak', id: bear.id, enemy: 'bear', phase: 2, x: bear.x, z: bear.z, pay: true });
  const drops = of(c, 'coinSpawn');
  assert.equal(drops.length, BREAK.drops);
  assert.equal(drops.reduce((n, ev) => n + ev.value, 0), Math.round(BREAK.rain * bounty(c, bear)));
  assert.ok(Math.round(BREAK.rain * bounty(c, bear)) >= BREAK.drops, 'every handful holds acorns');
  for (const ev of drops) near(Math.hypot(ev.x - bear.x, ev.z - bear.z), 0.9, 1e-6);
  assert.equal(s.money, money, 'the rain is picked up like any acorn');
  // Its handfuls come from a stream of the break's own (mix): the run's stream moved by the pulled crate's one draw alone, and the same break
  // rains the same handfuls.
  const mirror = { rng: stream };
  crateInterval(mirror);
  assert.equal(c.rng, mirror.rng);
  const again = forest(48), twin = leader(again, 'bear', 48);
  run(again, 7); cut(again, twin, 0.6); run(again, 6 - DT); drained(again); cut(again, twin, 0.29);
  assert.deepEqual(of(again, 'coinSpawn').map(ev => ev.value), drops.map(ev => ev.value));
  // The rally's wake, for the stopped towers only.
  assert.deepEqual(of(c, 'wake'), [{ type: 'wake', towerId: stunned.id, what: 'break' }, { type: 'wake', towerId: stopped.id, what: 'break' }]);
  assert.deepEqual([stunned.stunned, stopped.disabled, busy.stunned, busy.disabled], [0, 0, 0, 0]);
  // The cue for the movers, counted down by the bars' tick; fever is not touched.
  assert.equal(bear.phaseCue, BREAK.cue);
  assert.deepEqual(s.fever, fever);
  run(c, 1); near(bear.phaseCue, BREAK.cue - 1, 1e-6);
  run(c, 1); assert.equal(bear.phaseCue, 0);
  // A winter leader in the king beetle's seat rains 5% of the seat's bounty (what its kill pays).
  const d = forest(141), ant = leader(d, 'antking', 141, 'kingbeetle');
  run(d, 7); cut(d, ant, 0.5);
  assert.equal(of(d, 'coinSpawn').reduce((n, ev) => n + ev.value, 0), Math.round(BREAK.rain * bounty(d, ant, 'kingbeetle')));
});

test('3.7.0 the second break pulls the next scheduled crate (no crate more), a big one at least; the king beetle\'s seat gets none', () => {
  // The scheduled crate is 50 s of wave time away. The bear's second break brings it now, at the open crate spot nearest the bear, and the
  // crate clock starts again with one draw: over the 50 s it was due in, the run has one crate either way.
  const window = (pull) => {
    const c = forest(48), s = c.s, bear = leader(c, 'bear', 48);
    c.crateT = 50;
    if (pull) { run(c, 7); cut(c, bear, 0.6); run(c, 7); cut(c, bear, 0.2); }
    const pulled = of(c, 'crateDrop').length, clock = c.crateT;
    s.wave.running.push({});
    for (let i = 0; i < Math.round(50 / DT) + 5; i++) crates(c);
    return { pulled, clock, total: of(c, 'crateDrop').length, c, bear };
  };
  const plain = window(false), pulled = window(true);
  assert.deepEqual([plain.pulled, plain.total], [0, 1]);
  assert.deepEqual([pulled.pulled, pulled.total], [1, 1]);
  assert.ok(pulled.clock >= CRATE.minTime && pulled.clock <= CRATE.maxTime, 'the clock starts again: ' + pulled.clock);
  // The pulled crate falls on the open crate spot nearest the bear and lies as long as a scheduled one.
  const pull = of(pulled.c, 'crateDrop')[0], { c, bear } = pulled;
  const open = c.data.MAP.crateSpots.filter(p => p.chapter <= c.s.chapter && dist2(p, c.s.barn) <= CRATE.range ** 2 && walkable(c, p.x, p.z));
  const nearest = open.reduce((best, p) => dist2(p, bear) < dist2(best, bear) ? p : best);
  assert.deepEqual([pull.x, pull.z, pull.ttl], [nearest.x, nearest.z, CRATE.ttl]);
  // Its floor rides the crate to the slot: it opens big or better.
  const d = forest(48), e = leader(d, 'bear', 48);
  const tiers = [];
  for (let seed = 1; seed <= 40; seed++) {
    d.s.crates.length = 0; d.s.slotPity = { jackpotIn: 0 }; e.phase = 0; e.phaseT = 0; e.hp = e.maxHp;
    d.rng = seed * 7919;
    run(d, 7); cut(d, e, 0.6); run(d, 7); cut(d, e, 0.2);
    const q = d.s.crates[0];
    assert.equal(q.floor, 'big');
    Object.assign(d.s.hero, { x: q.x + 30, z: q.z });
    while (!q.landed) crates(d);
    Object.assign(d.s.hero, { x: q.x, z: q.z });
    drained(d); crates(d);
    tiers.push(of(d, 'crateRoll')[0].tier);
  }
  assert.ok(tiers.every(t => t === 'big' || t === 'jackpot') && tiers.includes('big'), tiers.join());
  // The king beetle's second break rains and wakes, but pulls nothing: the clock runs on, and the run's stream is untouched.
  const k = forest(45), beetle = leader(k, 'kingbeetle', 45), stream = k.rng;
  k.crateT = 33;
  run(k, 7); cut(k, beetle, 0.5); run(k, 7); cut(k, beetle, 0.2);
  assert.deepEqual([of(k, 'phaseBreak').map(ev => ev.pay).join(), of(k, 'coinSpawn').length, of(k, 'crateDrop').length, k.crateT, k.s.crates.length, k.rng],
    ['true,true', 2 * BREAK.drops, 0, 33, 0, stream]);
});

test('3.7.0 pullCrate: the nearest open spot with no draw, one draw for the clock; extra leaves the clock alone, ttlMul lies longer, force lands on its tier', () => {
  const c = forest(145), s = c.s;
  const open = c.data.MAP.crateSpots.filter(p => p.chapter <= s.chapter && dist2(p, s.barn) <= CRATE.range ** 2 && walkable(c, p.x, p.z));
  assert.ok(open.length > 3);
  // A pull: the nearest spot (the first of equals), then exactly one draw, the one a scheduled drop's clock takes.
  for (const p of open) {
    const at = { x: p.x + 0.3, z: p.z - 0.2 }, best = open.reduce((b, q) => dist2(q, at) < dist2(b, at) ? q : b);
    const before = c.rng, mirror = { rng: before };
    const q = pullCrate(c, { x: at.x, z: at.z, floor: 'big' });
    assert.deepEqual([q.x, q.z, q.y, q.ttl, q.landed, q.floor, 'force' in q], [best.x, best.z, 6, CRATE.ttl, false, 'big', false]);
    assert.equal(c.crateT, crateInterval(mirror));
    assert.equal(c.rng, mirror.rng);
  }
  assert.equal(s.crates.length, open.length);
  // The festival's call (track B): an extra crate, forced to 777, lying twice as long; the clock and the stream are untouched.
  s.crates.length = 0; c.events.length = 0;
  const clock = c.crateT, stream = c.rng;
  const q = pullCrate(c, { x: s.barn.x, z: s.barn.z, force: 'jackpot', extra: true, ttlMul: 2 });
  assert.deepEqual([c.crateT, c.rng, q.ttl, q.force, 'floor' in q], [clock, stream, 2 * CRATE.ttl, 'jackpot', false]);
  assert.deepEqual(of(c, 'crateDrop'), [{ type: 'crateDrop', id: q.id, x: q.x, z: q.z, ttl: 2 * CRATE.ttl }]);
  // It lies 48 s once landed, then leaves.
  Object.assign(s.hero, { x: q.x + 30, z: q.z });
  while (!q.landed) crates(c);
  let lay = 0;
  while (s.crates.length && lay < 100 / DT) { crates(c); lay++; }
  near(lay * DT, 2 * CRATE.ttl, 2 * DT);
  // Opened, it is a 777 (both draws still taken), and it spends the slot pity.
  const r = pullCrate(c, { x: s.barn.x, z: s.barn.z, force: 'jackpot', extra: true, ttlMul: 2 });
  s.slotPity = { jackpotIn: 3 };
  while (!r.landed) crates(c);
  Object.assign(s.hero, { x: r.x, z: r.z });
  c.events.length = 0;
  crates(c);
  assert.deepEqual([of(c, 'crateRoll')[0].tier, of(c, 'crateRoll')[0].result, s.slotPity.jackpotIn], ['jackpot', 'jackpot', 0]);
  // No open spot: no crate, no event, the clock as it was.
  const chapter = s.chapter;
  s.chapter = 0; c.events.length = 0; s.crates.length = 0;
  assert.equal(pullCrate(c, { x: 0, z: 0 }), null);
  assert.deepEqual([c.events.length, s.crates.length, c.crateT], [0, 0, clock]);
  s.chapter = chapter;
});

test('3.7.0 rollSlot\'s floor lifts a normal tier to big and force lands on its tier, after the draws and the pity; the pity reads the tier it lands on', () => {
  const bare = (k, slotPity, rng) => ({ rng, s: { mode: 'endless', chapter: 8, buffs: noBuffs(), slotPity, run: {}, wave: { latest: OFF + k } } });
  const tiers = { normal: 0, big: 0, jackpot: 0 };
  for (let i = 0; i < 10000; i++) {
    const c = bare(48, { jackpotIn: 0 }, i * 7919 + 13), mirror = { rng: c.rng };
    tiers[rollSlot(c, { floor: 'big' }).tier]++;
    random(mirror); random(mirror);
    assert.equal(c.rng, mirror.rng, 'two draws');
  }
  assert.equal(tiers.normal, 0);
  near(tiers.jackpot / 10000, 0.10, 0.01);
  // The legacy table (before endless wave 25) is lifted as well.
  for (let i = 0; i < 500; i++) assert.notEqual(rollSlot(bare(20, undefined, i * 31 + 7), { floor: 'big' }).tier, 'normal');
  // A floor that lifts a normal tier counts it as a big crate for the pity; a forced 777 spends the pity.
  for (let i = 0; i < 200; i++) {
    const plain = bare(48, { jackpotIn: 3 }, i * 104729 + 1), lifted = bare(48, { jackpotIn: 3 }, i * 104729 + 1), forced = bare(48, { jackpotIn: 3 }, i * 104729 + 1);
    const a = rollSlot(plain), b = rollSlot(lifted, { floor: 'big' }), f = rollSlot(forced, { force: 'jackpot' });
    assert.equal(b.tier, a.tier === 'normal' ? 'big' : a.tier);
    assert.equal(lifted.s.slotPity.jackpotIn, b.tier === 'jackpot' ? 0 : 2);
    assert.deepEqual([f.tier, f.symbol, f.mul, forced.s.slotPity.jackpotIn, forced.rng], ['jackpot', 'jackpot', 1, 0, plain.rng]);
    if (b.tier === 'big') assert.equal(b.mul, 2);
  }
});

// rollSlot as 3.6.0 shipped it (src/sim/luck.js at 3befe60), word for word but for its name.
function rollSlot360(c) {
  const rule=slotRule(c), tiers=rule ? SLOT.tiers : SLOT.legacyTiers, symbols=slotSymbols(c);
  const pity=rule ? (c.s.slotPity??={jackpotIn:SLOT.firstJackpotBy}) : null;
  let draw=random(c)*tiers.reduce((n,t)=>n+t.weight,0), tier=tiers[tiers.length-1];
  for (const t of tiers) if ((draw-=t.weight)<0) { tier=t; break; }
  if (pity) {
    if (pity.jackpotIn===1) tier=tiers.find(t=>t.id==='jackpot');
    pity.jackpotIn=tier.id==='jackpot' ? 0 : Math.max(0,pity.jackpotIn-1);
  }
  draw=random(c)*symbols.reduce((n,key)=>n+SLOT.weights[key],0);
  let symbol=symbols[symbols.length-1];
  for (const key of symbols) if ((draw-=SLOT.weights[key])<0) { symbol=key; break; }
  return {tier:tier.id,mul:tier.mul,symbol:tier.id==='jackpot' ? 'jackpot' : symbol,reel:[...symbols,'jackpot']};
}

test('3.7.0 rollSlot with no options is 3.6.0\'s, draw for draw, on 10,000 rolls (story and endless, both tables, every pity, capped buffs)', () => {
  const places = [['story', 1, 0], ['story', 2, 0], ['story', 3, 0], ['story', 12, 0], ['endless', 8, 24], ['endless', 8, 25], ['endless', 8, 130]];
  const pities = [undefined, { jackpotIn: 3 }, { jackpotIn: 2 }, { jackpotIn: 1 }, { jackpotIn: 0 }];
  const buffs = [noBuffs(), { ...noBuffs(), dmg: SLOT.cap.dmg, cheap: SLOT.cap.cheap }, { dmg: SLOT.cap.dmg, rate: SLOT.cap.rate, range: SLOT.cap.range, cheap: SLOT.cap.cheap }];
  for (let i = 0; i < 10000; i++) {
    const [mode, chapter, k] = places[i % places.length], jackpots = i % 11 === 0 ? false : undefined;
    const make = () => ({ rng: i * 7919 + 13, s: { mode, chapter, buffs: structuredClone(buffs[i % 3]), slotPity: structuredClone(pities[i % 5]), run: {}, wave: { latest: OFF + k } },
      ...(jackpots !== undefined && { data: { jackpots } }) });
    const old = make(), expected = rollSlot360(old);
    for (const options of [undefined, {}, { floor: null, force: null }]) {
      const now = make();
      assert.deepEqual(options === undefined ? rollSlot(now) : rollSlot(now, options), expected);
      assert.deepEqual([now.rng, now.s.slotPity], [old.rng, old.s.slotPity]);
    }
  }
});

test('3.7.0 beatOf: the segment\'s cadence (slow, normal, fast); from the forest\'s second year the fast one from the second segment', () => {
  for (const [k, beats] of [[120, [0, 1, 2]], [144, [0, 1, 2]], [145, [0, 2, 2]], [150, [0, 2, 2]], [265, [0, 2, 2]]]) {
    const c = forest(k), e = leader(c, 'kingbeetle', k), got = [];
    phases(c); got.push(beatOf(c, e));
    run(c, 7); cut(c, e, 0.5); got.push(beatOf(c, e));
    run(c, 7); cut(c, e, 0.2); got.push(beatOf(c, e));
    assert.deepEqual(got, beats, 'k' + k);
    assert.deepEqual([phaseOf(c, e)], [2]);
  }
  // A leader without a bar: its first segment, the slow cadence, in any year.
  const c = forest(150), boar = leader(c, 'boar', 150);
  run(c, 7); cut(c, boar, 0.1);
  assert.deepEqual([boar.bar, phaseOf(c, boar), beatOf(c, boar), of(c, 'phaseBreak').length], [undefined, 0, 0, 0]);
});

test('3.7.0 no bars in the story, before endless wave 25, or on a leader of wave 24 that walks on into 25; the sim ticks the bars before the deaths', () => {
  // The story: a bear and a king beetle cut to their last hundredth.
  let story = null;
  createSim({ seed: 1, practice: true }, ctx => { story = ctx; });
  story.events.length = 0;
  for (const type of ['bear', 'kingbeetle']) {
    if (!story.waveById.has(40)) story.waveById.set(40, { globalIndex: 40, alive: 0, mod: null });
    const e = spawn(story, type, story.s.openPaths[0], 40);
    run(story, 7); cut(story, e, 0.01);
    assert.deepEqual([e.bar, e.phase, story.mob.get(e).hud.bar], [undefined, undefined, undefined], type);
  }
  assert.equal(of(story, 'phaseBreak').length, 0);
  // Endless wave 24's bear and king beetle, the second while wave 30 runs: its own wave decides.
  const c = forest(30);
  for (const type of ['bear', 'kingbeetle']) {
    const e = leader(c, type, 24);
    run(c, 7); cut(c, e, 0.01);
    assert.equal(e.bar, undefined);
  }
  assert.equal(of(c, 'phaseBreak').length, 0);
  // The tick: after the damage of the tick (dots, fields) and before deaths pays the kills (6.0.0: the story leaders' stagger reads the same moment).
  const source = readFileSync(new URL('../src/sim/index.js', import.meta.url), 'utf8');
  assert.match(source, /dots\(c\); fieldsTick\(c\);\n  barPhases\(c\);\n  staggers\(c\);\n  if \(c\.v6\) finaleTick\(c\);\n  const killed=deaths\(c\);/);
  // And the real tick runs it: a bear of wave 48 in the forest has its bar after a few steps.
  let ctx = null;
  const sim = createSim({ seed: 1, mode: 'endless', practice: true }, x => { ctx = x; });
  const bear = leader(ctx, 'bear', 48);
  sim.step(DT * 10);
  assert.equal(bear.bar, true);
  near(bear.phaseT, 10 * DT, 1e-6);
});

// A 24-wave run in a worker (tests/_fixtures/phase-crates-worker.mjs): the scripted player from k24's countdown through k48, the barn held full.
const crateRun = bars => new Promise((resolve, reject) => {
  const worker = new Worker(new URL('./_fixtures/phase-crates-worker.mjs', import.meta.url), { workerData: { save: '../_fixtures/endless-330-k24-countdown.json', bars, last: 48 } });
  worker.once('message', resolve); worker.once('error', reject);
});

test('3.7.0 over the pine zone\'s 24 waves the bars leave the crate count as it was (the same run with BARS stubbed empty)', async () => {
  const [withBars, without] = await Promise.all([crateRun(null), crateRun({})]);
  assert.ok(withBars.k >= 48 && without.k >= 48, 'both runs reach the bear');
  assert.equal(without.breaks.length, 0);
  assert.ok(withBars.breaks.some(([, , pay]) => pay), 'some break paid: ' + JSON.stringify(withBars.breaks));
  // The rain's handfuls come from a stream of their own, but its acorns change what the player buys, so the two runs part at the first paying
  // break; the crates still come as often. Past that break each run's crate clock draws its intervals (economy.js crateInterval) from a stream
  // the two runs no longer share, so the count over the 24 waves may land one either side (3.7.0 verify D2: the break gust's 1.5 s lead ends the
  // bars' run 17 s sooner, its tenth crate past k48). No crate is pulled in this window; the pull's own count is the window test above.
  assert.ok(Math.abs(withBars.crates - without.crates) <= 1, withBars.crates + ' crates with the bars, ' + without.crates + ' without');
});

// The boss HUD's pieces as the page's skeleton builds them (tests/ui.test.mjs hudDom), on a bare node shim.
class Node {
  constructor(tag) {
    this.tag = tag; this.children = []; this.hidden = false; this.className = ''; this.title = ''; this.textContent = ''; this.innerHTML = '';
    this.style = { setProperty(name, value) { this[name] = value; } };
    this.classList = {
      contains: name => this.className.split(' ').includes(name),
      toggle: (name, on) => { this.className = this.className.split(' ').filter(n => n && n !== name).concat(on ? [name] : []).join(' '); },
    };
  }
  get firstChild() { return this.children[0]; }
  append(...nodes) { for (const n of nodes) { n.parentElement = this; this.children.push(n); } }
  appendChild(n) { this.append(n); return n; }
  remove() { const list = this.parentElement?.children, at = list ? list.indexOf(this) : -1; if (at >= 0) list.splice(at, 1); }
  find(test) { if (test(this)) return this; for (const n of this.children) { const hit = n.find(test); if (hit) return hit; } return null; }
  querySelector(sel) { return this.find(n => sel.startsWith('.') ? n.classList.contains(sel.slice(1)) : n.tag === sel); }
}
function hudDom(t) {
  globalThis.document = { createElement: tag => new Node(tag) };
  t.after(() => { delete globalThis.document; });
  const child = (parent, tag, cls = '') => { const n = new Node(tag); n.className = cls; return parent.appendChild(n); };
  const banner = new Node('div'), pill = new Node('div'), list = new Node('div');
  child(banner, 'span'); child(banner, 'b'); child(banner, 'em'); child(child(banner, 'span', 'ag-meter'), 'i');
  child(banner, 'strong', 'ag-boss-rule'); child(banner, 'small', 'ag-boss-roar');
  child(pill, 'small'); const track = child(pill, 'span', 'ag-meter'); child(track, 'i');
  const rows = [0, 1, 2].map(() => {
    const row = child(list, 'div', 'ag-leader');
    child(row, 'span', 'ag-leader-art'); child(row, 'b'); child(row, 'em'); child(child(row, 'span', 'ag-meter'), 'i');
    return row;
  });
  return { track, rows, list, hud: makeBossHud(banner, pill, list) };
}
// The lines a bar shows, by place: "67% ag-break".
const notches = track => track.children.filter(n => n.tag === 'u' && !n.hidden && !n.className.includes('ag-quick'))
  .map(n => n.style.left + ' ' + n.className.split(' ')[1]).sort();

test('3.7.0 the HUD draws a barred leader\'s break lines in cream, in place of the shell or stand line at the same place; others keep their lines', t => {
  assert.deepEqual(breakLines('bear'), [{ at: 0.3, kind: 'break' }, { at: 2 / 3, kind: 'break' }]);
  assert.deepEqual(breakLines('kingbeetle'), [{ at: 0.25, kind: 'break' }, { at: 0.5, kind: 'break' }]);
  assert.deepEqual(breakLines('eagle'), [{ at: 1 / 3, kind: 'break' }, { at: 2 / 3, kind: 'break' }]);
  assert.deepEqual([breakLines('boar'), breakLines(null)], [[], []]);
  // phaseLines is 3.6.0's (tests/bosses.test.mjs and ui.test.mjs read it).
  assert.deepEqual(phaseLines('bear').map(l => l.at + l.kind), ['0.3stand']);
  const { track, rows, list, hud } = hudDom(t);
  const bear = { id: 1, type: 'bear', hp: 50, maxHp: 100, road: 0.6, stand: 0, standT: 0, roar: 0 };
  const s = { phase: 'wave', towers: [], bosses: [bear] };
  hud.update(s, 0);
  assert.deepEqual(notches(track), ['30% stand']);
  // Its live record gains the bar (sim/phase.js): the rage line becomes a break line, and the 2/3 line joins it. One line a place.
  bear.bar = 'bear'; hud.update(s, 0);
  assert.deepEqual(notches(track), ['30% ag-break', '67% ag-break']);
  // A king beetle with its bar: two of its shells are break lines, the third shell and the last stand stay. A winter leader in its seat draws the
  // beetle's lines over its own (the ant king's half-health call shares the 50% line).
  const beetle = { id: 2, type: 'kingbeetle', hp: 90, maxHp: 100, road: 0.9, stand: 0, standT: 0, roar: 0, bar: 'kingbeetle' };
  s.bosses = [beetle]; hud.update(s, 0);
  assert.deepEqual(notches(track), ['25% ag-break', '30% stand', '50% ag-break', '75% shell']);
  const ant = { id: 3, type: 'antking', hp: 90, maxHp: 100, road: 0.9, stand: 0, standT: 0, roar: 0, bar: 'kingbeetle' };
  s.bosses = [ant]; hud.update(s, 0);
  assert.deepEqual(notches(track), ['25% ag-break', '30% stand', '50% ag-break']);
  // Two leaders: the rows draw the same lines.
  s.bosses = [{ ...bear, id: 4 }, { id: 5, type: 'boar', hp: 80, maxHp: 100, road: 0.7, stand: 0, standT: 0, roar: 0 }];
  hud.update(s, 0);
  assert.equal(list.hidden, false);
  const shown = rows.filter(r => !r.hidden).map(r => notches(r.querySelector('.ag-meter')));
  assert.deepEqual(shown.sort(), [['30% ag-break', '67% ag-break'], ['30% stand']]);
  // 3.7.0 integration: the eagle (a master, so no last stand: sim/enemies.js lastStand) draws its two break lines and nothing else.
  assert.deepEqual(phaseLines('eagle'), []);
  s.bosses = [{ id: 6, type: 'eagle', hp: 90, maxHp: 100, road: 0.9, stand: 0, standT: 0, roar: 0, bar: 'eagle' }]; hud.update(s, 0);
  assert.deepEqual(notches(track), ['33% ag-break', '67% ag-break']);
  // The style: a 2 px cream line with its crack, never the quick notch's gold.
  const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  const block = css.slice(css.indexOf('.ag-notch.ag-break {'));
  assert.match(block, /^\.ag-notch\.ag-break \{width:2px; margin-left:-1px; background:#f4e8c8;/);
  assert.match(block, /\.ag-notch\.ag-break::before \{content:''; [^}]*background:#f4e8c8;/);
  assert.ok(!/#ffcf3f|#ffd54a/i.test(block.slice(0, block.indexOf('}', block.indexOf('::before')) + 1)));
  // The view pongs over a break: gold over a paid one (the leader's '퐁!'), white over one that paid nothing; only a paid one chinks.
  const view = readFileSync(new URL('../src/view/index.js', import.meta.url), 'utf8');
  assert.match(view, /case 'phaseBreak': \{[^}]*numbers\.pong\(e\.id, e\.x, [^;]*, e\.z, e\.pay === true\);/);
  const audio = readFileSync(new URL('../src/audio/index.js', import.meta.url), 'utf8');
  assert.match(audio, /case 'phaseBreak': if \(e\.pay\) play\('goldDrop', e, 5\); break;/);
});

// ---- 3.8.0 봄숲 (M2-build §3.a.2): the 2부 bars. ----
// The sim's context on a 2부 run standing at stage `stage` in its wave phase, and a leader of the stage's wave `index` (1-based; the last is the
// finale) on the first open road, alone in its wave: the wave's record runs, done spawning, with only it alive.
function spring(stage) {
  let c = null;
  createSim({ seed: 1, campaign: 'spring', practice: true }, ctx => { c = ctx; });
  c.s.chapter = stage; c.s.phase = 'wave';
  c.events.length = 0;
  return c;
}
function springLeader(c, index) {
  const W = c.data.WAVES, wave = W.slice(0, c.s.chapter - 1).reduce((n, w) => n + w.length, 0) + index;
  const row = { globalIndex: wave, spawning: false, alive: 0, pendingSpawns: 0, mod: null };
  c.waveById.set(wave, row); c.s.wave.running.push(row); c.s.wave.latestIndex = wave - 1; c.s.wave.latest = wave;
  const e = spawn(c, 'otterking', c.s.openPaths[0], wave);
  c.events.length = 0;
  return { e, row };
}

test('3.8.0 2부: the stage-4 수달 대장 (its finale) breaks at 2/3 and 1/3, every break pays, and the second pulls a crate, a big one at least', () => {
  const c = spring(4), { e } = springLeader(c, c.data.WAVES[3].length);
  assert.equal(c.rules.bars, true);
  run(c, 1);
  assert.deepEqual([e.bar, e.visit, c.mob.get(e).hud.bar], [true, false, 'otterking']);
  // No minPhase in a story fight: a break 1 s in pays.
  cut(c, e, 0.6);
  const first = of(c, 'phaseBreak');
  assert.deepEqual(first.map(v => [v.phase, v.pay, v.visit ?? false]), [[1, true, false]]);
  assert.equal(of(c, 'crateDrop').length, 0);
  run(c, 1); cut(c, e, 0.3);
  assert.deepEqual(of(c, 'phaseBreak').map(v => v.phase), [1, 2]);
  assert.equal(of(c, 'crateDrop').length, 1, 'the second break pulls a crate');
  assert.equal(c.s.crates.at(-1).floor, 'big');
  // A finale plays on: still on the field, its moves at the segment's cadence.
  assert.ok(c.s.enemies.includes(e) && e.hp > 0);
  assert.equal(beatOf(c, e), 2);
  assert.equal(of(c, 'bossRetreat').length, 0);
});

test('3.8.0 2부: the stage-3 visit breaks once at 2/3 and dives home that tick: no bounty, no kill, no bite, its wave still ends cleanly', () => {
  const c = spring(3), { e, row } = springLeader(c, 1), s = c.s;
  assert.equal(row.alive, 1);
  run(c, 1);
  assert.deepEqual([e.bar, e.visit, c.mob.get(e).hud.bar], [true, true, 'otterking/visit']);
  assert.equal(beatOf(c, e), 1, 'a visit keeps the normal cadence');
  const money = s.money, kills = s.stats.kills, barn = s.barn.hp, bosses = s.bosses.length;
  // A tick with no other death: the cut and the bars alone.
  cut(c, e, 0.6);
  const breaks = of(c, 'phaseBreak');
  assert.deepEqual(breaks.map(v => [v.phase, v.pay, v.visit]), [[1, true, true]]);
  assert.equal(of(c, 'crateDrop').length, 0, 'a visit pulls no crate');
  const gone = of(c, 'bossRetreat');
  assert.deepEqual(gone, [{ type: 'bossRetreat', id: e.id, enemy: 'otterking', x: e.x, z: e.z }]);
  assert.ok(!s.enemies.includes(e), 'gone from the field that tick');
  assert.equal(s.bosses.length, bosses - 1, 'its HUD record goes');
  assert.equal(c.enemyById.get(e.id), undefined);
  assert.equal(row.alive, 0);
  assert.deepEqual([s.money, s.stats.kills, s.barn.hp], [money, kills, barn], 'no bounty, no kill, no bite (its rain lies on the ground)');
  assert.equal(of(c, 'kill').length + of(c, 'bossLeak').length, 0);
  // The wave ends as if it had died: complete() clears its record and pays the clear bonus.
  complete(c);
  assert.equal(of(c, 'waveClear').length, 1);
  assert.equal(s.wave.running.includes(row), false);
  // Ticking on: nothing breaks again.
  run(c, 1);
  assert.equal(of(c, 'phaseBreak').length, 1);
});

test('3.8.0 1부 leaders have no bar: the winter story\'s rules carry none, so a 수달 대장 or a bear there is never barred', () => {
  assert.ok(!CAMPAIGNS.winter.bars && CAMPAIGNS.spring.bars);
  let c = null;
  createSim({ seed: 1, practice: true }, ctx => { c = ctx; });
  c.events.length = 0;
  for (const type of ['otterking', 'bear', 'eagle']) {
    if (!c.waveById.has(40)) c.waveById.set(40, { globalIndex: 40, alive: 0, mod: null });
    const e = spawn(c, type, c.s.openPaths[0], 40);
    run(c, 7); cut(c, e, 0.01);
    assert.deepEqual([e.bar, e.visit], [undefined, undefined], type);
  }
  assert.equal(of(c, 'phaseBreak').length + of(c, 'bossRetreat').length, 0);
});
