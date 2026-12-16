// 3.7.0 숲의 한 해 · 솔숲 (docs/SEQUEL.md F5, F7): the pine zone's natives, 제비 (a flyer that skims the road every 5 s) and 독수리 대장 (a leader
// whose wind pushes the file behind it, the one leader a seed net brings down), and the 깃털 어깨받이 (a flyer over honey drops from wave 49).
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAP } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { ENEMIES } from '../src/data/enemies.js';
import { DT, ENDLESS, FLIGHT, GROUNDED, HONEY, STATUS, SYNERGY } from '../src/data/constants.js';
import { readFileSync } from 'node:fs';
import { ZONE } from '../src/data/zones.js';
import { VISITORS } from '../src/data/visitors.js';
import { isBuilt } from '../src/data/forest-year.js';
import { nextChapter, complete, firstGlobal } from '../src/sim/waves.js';
import { GEAR, gearAt } from '../src/data/gear.js';
import { BARS, BREAK } from '../src/data/bars.js';
import { initWorld } from '../src/sim/world.js';
import { spawn, moveEnemies, abilities, reveal } from '../src/sim/enemies.js';
import { hit, payload, act, honeyPools } from '../src/sim/combat.js';
import { refresh } from '../src/sim/perks.js';
import { towerMemory } from '../src/sim/towers.js';
import { createSim } from '../src/sim/index.js';
import { phases } from '../src/sim/phase.js';

const ones = Array(CHAPTERS.length).fill(1);
// bosses.test's arena: the story board, no wave running. `mode` and `k` (c.forestK) for the gear.
function arena({ chapter = 9, mode = 'story', k = null } = {}) {
  const c = { data: { MAP, WAVES, CHAPTERS, TUNING: { ...TUNING, chapterHpMul: ones, bossHpMul: ones, coinMul: ones, speedMul: ones } }, foot: MAP.footprint,
    rng: 1, nextId: 1, tick: 0, revision: 0, seen: new Set(), mob: new WeakMap(), coinMem: new WeakMap(), shotMem: new WeakMap(),
    towerMem: new WeakMap(), events: [], deaths: [], killWindow: [], lastMultiKillTick: null, heroCooldown: 0, pickT: 0, streak: 0, autoCarry: 0,
    emit(type, fields) { this.events.push({ type, ...fields }); }, phase() {} };
  c.s = { t: 0, chapter, mode, difficulty: 'normal', run: { seenElite: false, seed: 1 }, money: 0, wave: { latest: 1, hpMul: 1, running: [] },
    fever: { gauge: 0, t: 0 }, crates: [], hero: { x: 0, z: 12, level: 1, xp: 0, ult: 0, casting: 0, throwT: 0 }, perks: { owned: [] }, bosses: [],
    barn: { hp: 100, maxHp: 100, x: 0, z: 0 },
    towers: [], projectiles: [], coins: [], enemies: [], openPaths: ['N', 'E', 'W', 'S'], traps: [], logs: [], pools: [],
    stats: { dmgDealt: 0, kills: 0, leaks: 0, combo: 0, bestCombo: 0, stolen: 0, collected: 0, autoCollected: 0, chapterStats: { kills: 0, dmgDealt: 0, collected: 0 } } };
  initWorld(c); refresh(c); c.waveById.set(1, { alive: 0, mod: null, globalIndex: 1 });
  c.forestK = k;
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
// A seed net's puff (홀씨 그물 Lv4: ground 1.5 s) landing on e.
const net = (c, e, ground = 1.5) => { const p = payload(c, 'tower', 'dandelion', 'seednet', 1, 'phys', true); p.ground = ground; p.airBurst = true; hit(c, e, p, e.x, e.z); };
const DIP = ENEMIES.swallow.ability.dip, WIND = ENEMIES.eagle.ability.wind, NET = ENEMIES.eagle.ability.net;

// The swallow's states tick by tick for `seconds`: [{t, dipped, warn, flying, y}].
function watch(c, e, seconds) {
  const out = [];
  for (let i = 0; i < Math.round(seconds / DT); i++) { tick(c); out.push({ t: (i + 1) * DT, dipped: e.dipped, warn: e.dipWarn, flying: e.flying, y: e.y }); }
  return out;
}
// The runs of `key` true: [[start, length]] in seconds.
function runs(list, key) {
  const out = [];
  let from = null;
  list.forEach((r, i) => {
    if (r[key] && from === null) from = i;
    if (!r[key] && from !== null) { out.push([list[from].t, (i - from) * DT]); from = null; }
  });
  return out;
}

test('제비: every 5 s it skims the road for 1.0 s (a ground body then), warned 0.6 s before, at a phase of its own by id', () => {
  const c = arena(), a = spawn(c, 'swallow', 'N', 1, false, 8);
  assert.ok(a.flying);
  const seen = watch(c, a, 21);
  const dips = runs(seen, 'dipped'), warns = runs(seen, 'warn');
  assert.ok(dips.length >= 4, 'four dips in 21 s: ' + dips.length);
  for (const [, length] of dips) near(length, DIP.time, DT + 1e-9);
  for (let i = 1; i < dips.length; i++) near(dips[i][0] - dips[i - 1][0], DIP.every, DT + 1e-9);
  // The warning comes right before each dip, 0.6 s long, and never overlaps it.
  for (const [start] of dips.slice(1)) assert.ok(warns.some(([w, length]) => Math.abs(w + length - start) <= DT + 1e-9 && Math.abs(length - DIP.warn) <= DT + 1e-9));
  for (const r of seen) assert.ok(!(r.warn && r.dipped));
  // In the dip it is no flyer and stands at the road's height; out of it, at flight height (once the ease is over).
  for (const r of seen) {
    assert.equal(r.flying, !r.dipped);
    if (r.dipped) near(r.y, GROUNDED.y);
    if (!r.dipped && !r.warn) assert.ok(r.y > GROUNDED.y);
  }
  assert.ok(seen.some(r => !r.dipped && !r.warn && Math.abs(r.y - FLIGHT.height) < 1e-9));
  // Its phase is (id × 0.37) % 5: two swallows of different ids dip apart, by the difference of their offsets.
  const c2 = arena(), x = spawn(c2, 'swallow', 'N', 1, false, 8), y = spawn(c2, 'swallow', 'E', 1, false, 8);
  const sx = [], sy = [];
  for (let i = 0; i < Math.round(11 / DT); i++) { tick(c2); sx.push({ t: (i + 1) * DT, dipped: x.dipped }); sy.push({ t: (i + 1) * DT, dipped: y.dipped }); }
  const first = list => runs(list, 'dipped').find(([start]) => start > DT)?.[0];
  const offset = id => (id * 0.37) % DIP.every, gap = ((offset(x.id) - offset(y.id)) % DIP.every + DIP.every) % DIP.every;
  near(((first(sy) - first(sx)) % DIP.every + DIP.every) % DIP.every, gap, DT + 1e-9);
  assert.ok(gap > 0.1, 'neighbouring ids dip apart');
});

test('제비: a cannon cannot hit it in flight, and can while it skims the road', () => {
  const c = arena(), e = spawn(c, 'swallow', 'N', 1, false, 8), t = tower(c, 'cannon', 0, 0);
  let fired = { flying: 0, dipped: 0 }, looks = { flying: 0, dipped: 0 };
  for (let i = 0; i < Math.round(12 / DT); i++) {
    tick(c);
    Object.assign(t, { x: e.x + 4, z: e.z });
    towerMemory(c, t).cooldown = 0;
    act(c);
    const state = e.dipped ? 'dipped' : 'flying';
    looks[state]++;
    if (t.targetId === e.id) fired[state]++;
  }
  assert.ok(looks.flying > 0 && looks.dipped > 0);
  assert.equal(fired.flying, 0, 'never in flight');
  assert.equal(fired.dipped, looks.dipped, 'every tick of the dip');
});

// The eagle on road N with files behind and ahead of it.
function eagleArena() {
  const c = arena(), e = spawn(c, 'eagle', 'N', 1, false, 30), m = c.mob.get(e);
  return { c, e, m, hud: c.s.bosses[0] };
}
const cues = c => events(c, 'bossCue');
// The arena's clock (c.tick × DT) at each cue over the next `seconds`.
const cueTimes = (c, seconds) => { const out = []; for (let i = 0; i < Math.round(seconds / DT); i++) { const n = cues(c).length; tick(c); if (cues(c).length > n) out.push(c.tick * DT); } return out; };

test('독수리 대장: its first gust within 3 s, telegraphed on the road 1 s ahead; then one every 12 s from the last; no last stand at low health', () => {
  const { c, e, m } = eagleArena();
  assert.equal(e.flying, true);
  const times = cueTimes(c, 28);
  assert.ok(times[0] <= WIND.first + DT + 1e-9, 'first cue at ' + times[0]);
  near(times[1] - times[0], WIND.every[0], 2 * DT + 1e-9);
  const cue = cues(c)[0];
  assert.deepEqual(Object.keys(cue).sort(), ['d0', 'd1', 'id', 'kind', 'path', 't', 'type']);
  assert.equal(cue.kind, 'wind'); assert.equal(cue.path, 'N'); assert.equal(cue.id, e.id); assert.equal(cue.t, WIND.warn);
  near(cue.d1 - cue.d0, WIND.back);
  assert.ok(events(c, 'bossAbility').some(x => x.ability === 'wind'));
  // 마지막 질주 is not the eagle's: at 29% it neither braces nor sprints.
  e.hp = e.maxHp * 0.29;
  tick(c, Math.round(3 / DT));
  assert.ok(!events(c, 'bossAbility').some(x => x.ability === 'brace' || x.ability === 'sprint'));
  assert.ok(!(m.stand > 0));
  // A bar's break (e.phaseCue, set by the bars) casts at once.
  tick(c, Math.round((WIND.warn + 0.5) / DT));
  const quiet = cues(c).length;
  e.phaseCue = 1;
  tick(c);
  assert.equal(cues(c).length, quiet + 1, 'the break casts a gust');
  e.phaseCue = 1;
  tick(c, 3);
  assert.equal(cues(c).length, quiet + 1, 'once a break, not every tick');
});

test('독수리 대장: the gust makes every body 0-10 m behind it walk 1.5 times as fast for 4 s, not those ahead or further back', () => {
  const { c, e } = eagleArena();
  const behind = spawn(c, 'mouse', 'N', 1, false, 25), far = spawn(c, 'mouse', 'N', 1, false, 17), ahead = spawn(c, 'mouse', 'N', 1, false, 34);
  const other = spawn(c, 'mouse', 'E', 1, false, 25);
  // Hold everything still but the clock (the fox's crouch hold): the eagle's file keeps its gaps.
  for (const o of [e, behind, far, ahead, other]) c.mob.get(o).hold = 99;
  tick(c, Math.round((WIND.first + WIND.warn) / DT) + 2);
  const w = o => c.mob.get(o).windT ?? 0;
  assert.ok(w(behind) > WIND.time - 3 * DT, 'behind it: ' + w(behind));
  assert.equal(w(far), 0, 'more than 10 m back');
  assert.equal(w(ahead), 0, 'ahead of it');
  assert.equal(w(other), 0, 'another road');
  // ×1.5 on the walk: the same mouse a tick with and without the wind.
  for (const o of [behind]) c.mob.get(o).hold = 0;
  const step = () => { const d = behind.d; tick(c); return behind.d - d; };
  const windy = step();
  c.mob.get(behind).windT = 0;
  const calm = step();
  near(windy / calm, WIND.mul, 1e-9);
  // It lasts 4 s and a second gust only refreshes it.
  c.mob.get(behind).windT = WIND.time;
  c.mob.get(behind).hold = 99;
  tick(c, Math.round(WIND.time / DT) + 1);
  assert.ok(!(w(behind) > 0));
});

test('독수리 대장: a seed net brings it down for 1.0 s, then not again for 1.5 s, and holds its next gust 4 s; no other leader comes down', () => {
  const plain = eagleArena(), netted = eagleArena();
  const [first] = cueTimes(plain.c, WIND.first + WIND.warn + 0.5);
  assert.deepEqual(cueTimes(netted.c, WIND.first + WIND.warn + 0.5), [first]);
  const { c, e, m } = netted;
  net(c, e);
  assert.equal(e.flying, false); assert.equal(e.grounded, true);
  near(m.grounded, NET.ground);
  let down = 0;
  for (let i = 0; i < Math.round(3 / DT) && e.grounded === true; i++) { tick(c); down += DT; }
  near(down, NET.ground, DT + 1e-9);
  assert.equal(e.flying, true);
  near(m.groundImmune, NET.immune, DT + 1e-9);
  net(c, e);
  assert.equal(e.flying, true, 'immune for net.immune s');
  tick(c, Math.round(NET.immune / DT) + 1);
  // The next gust: 4 s later than the plain eagle's (both clocks count from the same start).
  const later = cueTimes(c, 30 - c.tick * DT), calm = cueTimes(plain.c, 30 - plain.c.tick * DT);
  near(calm[0] - first, WIND.every[0], DT + 1e-9);
  near(later[0] - calm[0], NET.delay, DT + 1e-9);
  // A second net in the same period holds it at most one period in all (holdWind).
  m.groundImmune = 0; e.flying = true; e.grounded = false; m.grounded = 0;
  const timer = m.timer;
  for (let i = 0; i < 5; i++) { m.groundImmune = 0; e.flying = true; net(c, e); }
  assert.ok(m.windHeld <= WIND.every[0] + 1e-9 && timer - m.timer <= WIND.every[0] + 1e-9);
  // Every other leader that flies stays up (the crow king, the owl), and an eagle netted twice in one period is held at most one period.
  for (const type of ['crowking', 'owl']) {
    const o = arena(), leader = spawn(o, type, 'N', 1, false, 20);
    leader.flying = true;
    net(o, leader);
    assert.equal(leader.flying, true, type);
    assert.ok(!(o.mob.get(leader).grounded > 0), type);
  }
});

// 3.7.0 integration (the bars × 솔숲): the eagle with the bars running, so its break gust reads the bars' own e.phaseCue (sim/phase.js) and its
// cadence their beatOf, never a hand-set cue. An eagle of endless wave k in the forest (createSim's practice hook, as tests/phase.test.mjs does),
// held on its road; each tick runs the movers, the abilities and the bars in the sim's own order (sim/index.js tick).
function eagleForest(k) {
  let c = null;
  createSim({ seed: 1, mode: 'endless', practice: true }, ctx => { c = ctx; });
  const wave = ENDLESS.offset + k;
  c.s.endless.current = c.s.endless.wave = k; c.s.wave.latest = wave;
  if (!c.waveById.has(wave)) c.waveById.set(wave, { globalIndex: wave, alive: 0, mod: null });
  const e = spawn(c, 'eagle', c.s.openPaths[0], wave, false, 20), m = c.mob.get(e);
  m.hold = 999;
  c.events.length = 0;
  return { c, e, m };
}
const forestTick = (c, n = 1) => { for (let i = 0; i < n; i++) { c.tick++; moveEnemies(c); abilities(c); phases(c); c.s.t += DT; } };
// Ticks until the next bossCue (at most `seconds`): the seconds it took, or null.
function nextCue(c, seconds) {
  const n = cues(c).length;
  for (let i = 1; i <= Math.round(seconds / DT); i++) { forestTick(c); if (cues(c).length > n) return i * DT; }
  return null;
}

test('3.7.0 독수리 대장 with the bars: in 솔숲 it carries the eagle\'s bar; a paying break casts a gust on the bars\' own cue, the cadence follows their beat, and the second break pulls a crate', () => {
  const { c, e, m } = eagleForest(31);
  forestTick(c);
  assert.deepEqual([e.bar, e.phase, m.hud.bar], [true, 0, 'eagle']);
  assert.deepEqual(BARS[m.hud.bar].lines, [2 / 3, 1 / 3]);
  // Its first gust within 3 s; 7 s into the first segment the next is still 8 s away (wind.every[0] 12 s).
  assert.ok(nextCue(c, WIND.first + DT) !== null);
  forestTick(c, Math.round((7 - c.tick * DT) / DT));
  assert.equal(cues(c).length, 1);
  // The first line after a 7 s segment: a paying break. The bars run after the abilities, so its gust comes at the next tick, on their cue.
  e.hp = e.maxHp * 0.6; forestTick(c);
  assert.deepEqual(events(c, 'phaseBreak').map(b => [b.phase, b.enemy, b.pay]), [[1, 'eagle', true]]);
  near(e.phaseCue, BREAK.cue);
  assert.equal(cues(c).length, 1);
  forestTick(c);
  assert.equal(cues(c).length, 2, 'the break casts a gust');
  // In the second segment its gusts come on the normal beat (beatOf 1 in year 1: wind.every[1] 10 s).
  near(nextCue(c, 12), WIND.every[1], DT + 1e-9);
  // The second line after another 7 s: it pays, pulls the next scheduled crate (a big one at least) and casts again at the next tick.
  forestTick(c, Math.round(7 / DT));
  const before = cues(c).length;
  e.hp = e.maxHp * 0.3; forestTick(c);
  assert.deepEqual(events(c, 'phaseBreak').map(b => [b.phase, b.pay]), [[1, true], [2, true]]);
  assert.equal(events(c, 'crateDrop').length, 1);
  assert.equal(c.s.crates.at(-1).floor, BREAK.floor);
  forestTick(c);
  assert.equal(cues(c).length, before + 1, 'the second break casts a gust');
  // In the third segment, the fast beat's period from that cast (wind.every[2] 7 s).
  near(nextCue(c, 9), WIND.every[2], DT + 1e-9);

  // A break the bars do not pay (its segment under 6 s) sets no cue and casts nothing: the next gust keeps its beat.
  const quick = eagleForest(31);
  forestTick(quick.c, Math.round((WIND.first + WIND.warn + 0.2) / DT));
  const quiet = cues(quick.c).length;
  quick.e.hp = quick.e.maxHp * 0.6; forestTick(quick.c);
  assert.deepEqual(events(quick.c, 'phaseBreak').map(b => [b.phase, b.pay]), [[1, false]]);
  assert.ok(!(quick.e.phaseCue > 0));
  forestTick(quick.c, Math.round(1 / DT));
  assert.equal(cues(quick.c).length, quiet, 'no gust for an unpaid break');

  // From the forest's second year (k145 on: 솔숲 again) the second segment already uses the fast beat (wind.every[2] 7 s).
  const late = eagleForest(150);
  forestTick(late.c, Math.round(7 / DT));
  late.e.hp = late.e.maxHp * 0.6; forestTick(late.c);
  assert.equal(nextCue(late.c, 1), DT, 'the break gust');
  near(nextCue(late.c, 9), WIND.every[2], DT + 1e-9);
});

// 3.7.0 verify D2 (docs/SEQUEL.md F6, 'the next move after a break is shown 1.5 s ahead'): a gust a break casts is shown BREAK.cue s ahead and lands
// then; a scheduled one keeps wind.warn. A break while a gust is already shown casts no second gust: the shown one lands on time as its answer.
test('3.7.0 독수리 대장 with the bars: a break\'s gust is shown 1.5 s ahead (BREAK.cue), a scheduled one 1 s; a break while one is shown adds none', () => {
  const { c, e } = eagleForest(31);
  const behind = spawn(c, 'mouse', e.pathId, e.wave, false, 15), n = c.mob.get(behind);
  n.hold = 999;
  // The seconds until the shown gust reaches the mouse held 5 m behind the eagle.
  const lands = () => { n.windT = 0; for (let i = 1; i <= Math.round(3 / DT); i++) { forestTick(c); if (n.windT > 0) return i * DT; } return null; };
  assert.ok(nextCue(c, WIND.first + DT) !== null);
  assert.equal(cues(c).at(-1).t, WIND.warn, 'a scheduled gust');
  near(lands(), WIND.warn, DT + 1e-9);
  // A paying break 7 s into the first segment, with no gust shown: the next tick shows its gust BREAK.cue s ahead, and it lands then.
  forestTick(c, Math.round((7 - c.tick * DT) / DT));
  e.hp = e.maxHp * 0.6; forestTick(c);
  assert.deepEqual(events(c, 'phaseBreak').map(b => [b.phase, b.pay]), [[1, true]]);
  forestTick(c);
  assert.equal(cues(c).length, 2, 'the break casts a gust');
  assert.equal(cues(c).at(-1).t, BREAK.cue);
  assert.ok(BREAK.cue > WIND.warn);
  near(lands(), BREAK.cue, DT + 1e-9);
  // The second segment's first gust is scheduled (wind.warn ahead). Its line breaks, and pays, while that gust is shown: the gust lands on time
  // and no second gust follows the break.
  assert.ok(nextCue(c, WIND.every[1] + DT) !== null);
  const shown = cues(c).length;
  assert.equal(cues(c).at(-1).t, WIND.warn);
  e.hp = e.maxHp * 0.3;
  near(lands(), WIND.warn, DT + 1e-9);
  assert.deepEqual(events(c, 'phaseBreak').map(b => [b.phase, b.pay]), [[1, true], [2, true]]);
  forestTick(c, Math.round(3 / DT));
  assert.equal(cues(c).length, shown, 'no second gust for a break while one is shown');
});

test('깃털 어깨받이: from endless wave 49 a crow over honey drops for 1 s; not at wave 48, never a leader, and the gear is told once', () => {
  const run = (k, type = 'crow', mode = 'endless') => {
    const c = arena({ mode, k }), e = spawn(c, type, 'N', 1, false, 20);
    tick(c);
    c.s.pools.push({ id: 99, x: e.x, z: e.z, r: HONEY.radius, t: HONEY.time, dur: HONEY.time });
    let down = 0, first = null;
    const seen = [];
    for (let i = 0; i < Math.round(HONEY.time / DT); i++) {
      c.mob.get(e).hold = 99;
      tick(c);
      if (e.grounded === true) { down += DT; first ??= i; }
      seen.push({ t: (i + 1) * DT, down: e.grounded === true });
    }
    return { c, e, down, first, seen };
  };
  assert.deepEqual(gearAt({ s: { mode: 'endless' }, forestK: 48 }), {});
  assert.equal(gearAt({ s: { mode: 'endless' }, forestK: 49 }).feather, true);
  assert.deepEqual(gearAt({ s: { mode: 'story' }, forestK: 49 }), {});
  const on = run(49);
  assert.equal(on.first, 0, 'down on the first tick over the honey');
  // Down 1 s, up (immune) 2 s, down again while the 4 s pool lasts.
  const [[, d1], [up, d2]] = runs(on.seen, 'down');
  near(d1, GEAR.feather.ground, DT + 1e-9);
  near(up - d1 - DT, GEAR.feather.immune, 2 * DT + 1e-9);
  near(d2, GEAR.feather.ground, DT + 1e-9);
  near(on.down, 2 * GEAR.feather.ground, 2 * DT + 1e-9);
  assert.equal(events(on.c, 'gearGain').length, 1);
  assert.deepEqual(events(on.c, 'gearGain')[0], { type: 'gearGain', id: 'feather' });
  const off = run(48);
  assert.equal(off.down, 0);
  assert.equal(events(off.c, 'gearGain').length, 0);
  assert.equal(run(49, 'crow', 'story').down, 0, 'not in the story');
  for (const type of ['crowking', 'owl', 'eagle']) {
    const boss = run(49, type);
    assert.equal(boss.down, 0, type);
  }
});

// 3.8.0 버섯 개울 · 2부 act 1 (M2-build §3.a.2): the arena as a 2부 stage whose row says zone 'shallows', with one 여울 band [d0, d1] on road N (a
// stand-in for storyShallows' table, kept where sim/zones.js shallowsAt keeps it). Wave `finale` of the arena's stage is its last (a finale leader).
function brookArena({ chapter = 2, band = [20, 23] } = {}) {
  const c = arena({ chapter });
  c.rules = { deal: true, bars: true };
  c.data = { ...c.data, CHAPTERS: CHAPTERS.map((row, i) => i === chapter - 1 ? { ...row, zone: 'shallows' } : row) };
  c.shallowsK = 's' + chapter;
  c.shallowsTable = { kind: 'shallows', zone: null, spots: [], byPath: new Map([['N', band]]), missing: [] };
  c.finale = WAVES.slice(0, chapter).reduce((n, w) => n + w.length, 0);
  c.waveById.set(c.finale, { alive: 0, mod: null, globalIndex: c.finale });
  return c;
}
// Metres body e walks in one tick standing at d (its pace settled first).
function stepAt(c, e, d) {
  e.d = d; tick(c);
  e.d = d; const from = e.d; tick(c);
  return e.d - from;
}
const DIVE = ENEMIES.otterking.ability.dive;

test('3.8.0 여울: an otter walks 1.6 times its pace in a band and a mouse 0.85 times; both are wet in it and 1.5 s after they leave it', () => {
  const c = brookArena(), otter = spawn(c, 'otter', 'N', 1, false, 10), mouse = spawn(c, 'mouse', 'N', 1, false, 10);
  for (const [e, mul] of [[otter, ENEMIES.otter.ability.shallows], [mouse, ZONE.shallows.pace]]) {
    const dry = stepAt(c, e, 10), wet = stepAt(c, e, 21);
    near(wet / dry, mul, 1e-9);
    assert.ok(e.wet > 0, e.type + ' is wet in the band');
  }
  assert.equal(ENEMIES.otter.ability.shallows, 1.6); assert.equal(ZONE.shallows.pace, 0.85); assert.equal(ZONE.shallows.wet, 1.5);
  // Out of the band at once: wet for ZONE.shallows.wet s more, then dry (and said: status 'wet' off).
  for (const e of [otter, mouse]) {
    const m = c.mob.get(e); e.d = 21; tick(c);
    m.hold = 99; e.d = 24;
    let left = 0;
    while (e.wet > 0 && left < 10) { tick(c); left += DT; }
    near(left, ZONE.shallows.wet, DT + 1e-9);
    assert.ok(c.events.some(v => v.type === 'status' && v.status === 'wet' && v.on === false && v.id === e.id));
    m.hold = 0;
  }
  // A flyer, a leader other than the 수달 대장 and a hidden body walk no band.
  const crow = spawn(c, 'crow', 'N', 1, false, 21);
  tick(c);
  assert.ok(!(crow.wet > 0), 'a flyer is never wet');
});

test('3.8.0 여울: a wet otter takes 감전 (SYNERGY.shock) from a shroom\'s lightning; a dry one does not', () => {
  const c = brookArena(), wet = spawn(c, 'otter', 'N', 1, false, 21), dry = spawn(c, 'otter', 'N', 1, false, 5);
  tick(c);
  assert.ok(wet.wet > 0 && !(dry.wet > 0));
  wet.hp = wet.maxHp = dry.hp = dry.maxHp = 1e6;
  const strike = e => { const hp = e.hp, from = c.events.length; hit(c, e, payload(c, null, 'shroom', null, 100, 'elec', true), e.x, e.z);
    return { dealt: hp - e.hp, syn: c.events.slice(from).find(v => v.type === 'hit')?.syn }; };
  const base = strike(dry), shocked = strike(wet);
  near(shocked.dealt, base.dealt * (1 + SYNERGY.shock.elec));
  assert.equal(shocked.syn, 'shock'); assert.equal(base.syn ?? null, null);
});

test('3.8.0 the otter and the 수달 대장 are spring rows: the 1부 stage digest\'s catalogAt drops both, and neither is a 1부 visitor', () => {
  for (const id of ['otter', 'otterking']) {
    assert.equal(ENEMIES[id].spring, true, id);
    assert.ok(!(id in VISITORS.species), id);
  }
  assert.equal(ENEMIES.otterking.master, true);
  const digest = readFileSync(new URL('../tools/stage-digest.mjs', import.meta.url), 'utf8');
  assert.match(digest, /const catalogAt=stage=>Object\.fromEntries\(Object\.entries\(ENEMIES\)\.filter\(\(\[id,row\]\)=>!row\.spring && /);
});

test('3.8.0 수달 대장: wet it cannot dive (\'첨벙!\': splash, the next try a period later); dry it dives, hidden, and swims exactly 4 m on its road', () => {
  const c = brookArena({ band: [90, 93] }), e = spawn(c, 'otterking', 'N', c.finale, false, 2), m = c.mob.get(e);
  e.hp = e.maxHp = 1e9;
  // The first try (DIVE.first s from its spawn) comes wet: a splash, no dive.
  e.wet = 99;
  tick(c, Math.round(DIVE.first / DT) + 1);
  const splash = events(c, 'bossAbility').filter(v => v.ability === 'splash');
  assert.equal(splash.length, 1, 'one splash');
  assert.ok(!events(c, 'status').some(v => v.status === 'dive'), 'no dive while wet');
  assert.equal(e.hidden, false);
  // Dry, the next try (every[0] s later) dives: hidden for time[0] s, 4 m further on, and it comes up.
  e.wet = 0;
  let d0 = null, t0 = null, d1 = null, t1 = null;
  for (let i = 0; i < Math.round((DIVE.every[0] + DIVE.time[0] + 1) / DT) && d1 === null; i++) {
    const from = c.events.length;
    tick(c);
    for (const v of c.events.slice(from)) if (v.type === 'status' && v.status === 'dive') {
      if (v.on) { d0 = e.d; t0 = c.s.t; assert.equal(e.hidden, true); assert.ok(e.diving > 0); }
      else { d1 = e.d; t1 = c.s.t; }
    }
  }
  assert.ok(d0 !== null && d1 !== null, 'it dove and came up');
  near(d1 - d0, DIVE.swim, 1e-9);
  near(t1 - t0, DIVE.time[0], DT + 1e-9);
  assert.equal(e.hidden, false);
  assert.equal(DIVE.swim, 4);
  // It cued the try DIVE.warn s ahead on its road, over the metres it would swim.
  const cue = events(c, 'bossCue').at(-1);
  assert.deepEqual({ kind: cue.kind, path: cue.path, t: cue.t }, { kind: 'ripple', path: 'N', t: DIVE.warn });
  near(cue.d1 - cue.d0, DIVE.swim, 1e-6);
});

test('3.8.0 수달 대장: a visit\'s dive clock waits for its first hit (or its walk to its band), a finale\'s runs from its spawn', () => {
  const firstCue = (c, e, seconds) => { for (let i = 0; i < Math.round(seconds / DT); i++) { tick(c); const cue = events(c, 'bossCue')[0]; if (cue) return c.s.t; } return null; };
  // A visit (wave 1 of stage 2) far from its band: nothing in 10 s; hit once, its first cue DIVE.first - DIVE.warn s later.
  {
    const c = brookArena({ band: [80, 83] }), e = spawn(c, 'otterking', 'N', 1, false, 2);
    e.hp = e.maxHp = 1e9;
    assert.equal(firstCue(c, e, 10), null, 'no cue before its first hit');
    hit(c, e, payload(c, null, 'sling', null, 1, 'phys', false), e.x, e.z);
    const hitAt = c.s.t, at = firstCue(c, e, 6);
    assert.ok(at !== null);
    near(at - hitAt, DIVE.first - DIVE.warn, 2 * DT + 1e-9);
  }
  // A visit never hit starts its clock VISIT_LEAD (2) s of its walk before its band.
  {
    const c = brookArena({ band: [9, 12] }), e = spawn(c, 'otterking', 'N', 1, false, 2);
    e.hp = e.maxHp = 1e9;
    const at = firstCue(c, e, 20);
    assert.ok(at !== null, 'its band starts it');
    assert.ok(!(e.hitT < 99), 'never hit');
  }
  // A finale: DIVE.first - DIVE.warn s after its spawn, untouched.
  {
    const c = brookArena({ band: [80, 83] }), e = spawn(c, 'otterking', 'N', c.finale, false, 2);
    e.hp = e.maxHp = 1e9;
    near(firstCue(c, e, 5), DIVE.first - DIVE.warn, 2 * DT + 1e-9);
  }
});

test('3.8.0 수달 대장: the hero\'s circle does not show it diving (under water, not underground); area damage reaches it at the hidden share', () => {
  const c = brookArena({ band: [90, 93] }), e = spawn(c, 'otterking', 'N', c.finale, false, 2);
  e.hp = e.maxHp = 1e9;
  // The share scales the hit before its armour: a hidden body takes what a hit of hiddenAreaDamage times the damage does above water.
  const area = dmg => { const hp = e.hp; hit(c, e, { ...payload(c, null, 'cannon', null, dmg, 'blast', false), splash: 2 }, e.x, e.z); return hp - e.hp; };
  const up = area(100 * STATUS.hiddenAreaDamage);
  while (!e.diving) tick(c);
  c.s.hero.x = e.x; c.s.hero.z = e.z;
  tick(c); reveal(c);
  assert.equal(e.hidden, true); assert.ok(c.mob.get(e).reveal > 0, 'it stands in the hero\'s circle');
  assert.equal(e.revealed, false, 'not revealed while diving');
  near(area(100), up, 1e-6);
  assert.ok(up > 0);
});

// ---- 3.8.0 봄숲 물장화 (M2-build §3.c.2, §3.c.4): the hero's boots, in 2부 from the stage-4 clear and in endless from k121 once the brook is built.
// While he wears them every ground body in live honey, leaders included, is wet while in it and HONEY.linger s after: a shock mushroom shocks it, and
// a 수달 대장 in it cannot dive. Their arrival is told as the feather's is (gearGain, once a sim: also on the first tick after a load past it). ----
// spring-save.test's helpers: a 2부 run at stage `stage`, and stage 4 cleared as the step clears it (the waiting save).
function springAt(seed, stage) {
  let c = null;
  const sim = createSim({ seed, campaign: 'spring', practice: true }, x => { c = x; });
  for (let st = 2; st <= stage; st++) { c.s.stats.chapterTimes.push(60); nextChapter(c); }
  return { sim, c };
}
function waiting(seed = 1) {
  const { sim, c } = springAt(seed, 4), w = c.s.wave;
  c.s.run.practice = false;
  w.latestIndex = w.total - 1; w.latest = firstGlobal(c) + w.total - 1; w.next = null;
  assert.ok(complete(c));
  c.checkpoint(null);
  return sim;
}
const gains = (sim, ticks = 120) => {
  const out = [];
  for (let i = 0; i < ticks; i++) { sim.step(DT); out.push(...sim.drainEvents().filter(e => e.type === 'gearGain')); }
  return out;
};

test('3.8.0 물장화: off in 1부 and before the stage-4 clear, on at it, after a waiting-save load and after; endless from k121 with the brook built', () => {
  const story = (chapter, phase, campaign = 'spring', waitFor = null) => gearAt({ s: { mode: 'story', chapter, phase, run: { campaign, waitFor } } });
  for (const chapter of [1, 4, 5, 20]) assert.deepEqual(story(chapter, 'chapterClear', 'winter'), {}, '1부 stage ' + chapter);
  assert.deepEqual(gearAt({ s: { mode: 'story', chapter: 5, phase: 'wave', run: {} } }), {}, 'a 1부 save from before 3.8.0');
  for (const chapter of [1, 2, 3]) assert.deepEqual(story(chapter, 'chapterClear'), {}, '2부 stage ' + chapter);
  for (const phase of ['chapterIntro', 'build', 'countdown', 'wave', 'perk', 'lost']) assert.deepEqual(story(4, phase), {}, 'stage 4, ' + phase);
  assert.equal(story(4, 'chapterClear').boots, true, 'at the clear');
  assert.equal(story(4, 'perk', 'spring', 5).boots, true, 'a level-up card at the clear (waitFor is set)');
  assert.equal(story(4, 'chapterClear', 'spring', 5).boots, true, 'the waiting save');
  for (const phase of ['chapterIntro', 'wave']) assert.equal(story(5, phase).boots, true, 'stage 5, ' + phase);
  // One shared frozen object (the sim asks every tick), no feather in the story.
  assert.equal(story(4, 'chapterClear'), story(7, 'wave'));
  assert.ok(Object.isFrozen(story(5, 'wave')));
  assert.equal(story(5, 'wave').feather, undefined);
  // Endless: the feather from k49 as in 3.7.0; the boots from GEAR.boots.endlessFrom once the brook is built (forest-year.js BUILT, track a).
  // 3.9.0 꽃밭: and the basket from k193 (after the second year's flower zone) once the flower zone is built (track b; the integrator's G9 fix).
  // 4.0.0 풍차 언덕: and the pinwheel from k97 (after the first 풍차 언덕) once it is built (track b).
  const endless = k => gearAt({ s: { mode: 'endless' }, forestK: k }), basket = isBuilt('flower') ? { basket: true } : {};
  const pinwheel = isBuilt('windmill') ? { pinwheel: true } : {};
  assert.deepEqual(endless(96), { feather: true });
  assert.deepEqual(endless(120), { feather: true, ...pinwheel });
  for (const k of [121, 192]) assert.deepEqual(endless(k), isBuilt('brook') ? { feather: true, boots: true, ...pinwheel } : { feather: true, ...pinwheel }, 'k' + k);
  for (const k of [240, 400]) assert.deepEqual(endless(k), isBuilt('brook') ? { feather: true, boots: true, ...basket, ...pinwheel } : { feather: true, ...basket, ...pinwheel }, 'k' + k);
  assert.equal(endless(121), endless(192));
  assert.equal(endless(240), endless(400));
  assert.deepEqual({ ...GEAR.boots }, { storyAfter: 4, endlessFrom: 121, zone: 'brook', joint: ['bootL', 'bootR'] });
});

test('3.9.0 the feather after the stage-8 clear and the basket after the stage-12 clear in 2부; one frozen row per set; endless unchanged before k193', () => {
  const story = (chapter, phase, waitFor = null) => gearAt({ s: { mode: 'story', chapter, phase, run: { campaign: 'spring', waitFor } } });
  assert.deepEqual(story(8, 'wave'), { boots: true });
  assert.deepEqual(story(8, 'chapterClear'), { feather: true, boots: true });
  assert.deepEqual(story(9, 'wave'), { feather: true, boots: true });
  assert.deepEqual(story(12, 'wave'), { feather: true, boots: true });
  assert.deepEqual(story(12, 'chapterClear', 13), { feather: true, boots: true, basket: true }, 'the 3.9.0 waiting save');
  assert.equal(story(9, 'wave'), story(11, 'build'));
  assert.ok(Object.isFrozen(story(12, 'chapterClear')));
  assert.deepEqual({ ...GEAR.basket }, { storyAfter: 12, endlessFrom: 193, zone: 'flower' });
  const endless = k => gearAt({ s: { mode: 'endless' }, forestK: k });
  assert.deepEqual(endless(73), { feather: true });
  assert.equal(endless(192).basket, undefined);
  assert.equal(endless(193).basket, isBuilt('flower') ? true : undefined);
});

test('3.8.0 물장화: gearGain boots once a sim at the stage-4 clear and again on the first tick after a load; never before it or in 1부', () => {
  assert.deepEqual(gains(springAt(1, 4).sim), [], 'stage 4 before its clear');
  assert.deepEqual(gains(createSim({ seed: 1 })), [], '1부');
  const sim = waiting(1);
  assert.deepEqual(gains(sim), [{ type: 'gearGain', id: 'boots' }]);
  assert.deepEqual(gains(sim), [], 'once a sim');
  const loaded = createSim({ save: JSON.parse(JSON.stringify(sim.save())), manualUpgrade: true, holdIntro: true });
  loaded.drainEvents();
  const first = gains(loaded, 1);
  assert.deepEqual(first, [{ type: 'gearGain', id: 'boots' }], 'on the first tick after the load');
  assert.deepEqual(gains(loaded), []);
});

test('3.8.0 물장화: in honey every ground body, leaders included, is wet while in it and HONEY.linger s after, and a shroom shocks it; not without them', () => {
  const run = campaign => {
    const c = arena({ chapter: 5 });
    c.s.run.campaign = campaign;
    const bodies = { mouse: spawn(c, 'mouse', 'N', 1, false, 10), bear: spawn(c, 'bear', 'E', 1, false, 10), crow: spawn(c, 'crow', 'W', 1, false, 10) };
    tick(c);
    for (const e of Object.values(bodies)) { e.hp = e.maxHp = 1e6; c.s.pools.push({ id: e.id, x: e.x, z: e.z, r: HONEY.radius, t: HONEY.time, dur: HONEY.time }); }
    for (let i = 0; i < 30; i++) {
      for (const e of Object.values(bodies)) c.mob.get(e).hold = 99;
      tick(c);
    }
    return { c, ...bodies };
  };
  const on = run('spring'), off = run('winter');
  for (const id of ['mouse', 'bear']) {
    assert.ok(on[id].wet > 0, id + ' is wet in boots-honey');
    assert.ok(!(off[id].wet > 0), id + ' is dry in honey without boots');
    assert.ok(on.c.events.some(v => v.type === 'status' && v.status === 'wet' && v.on === true && v.id === on[id].id), id + ': said');
  }
  assert.ok(!(on.crow.wet > 0), 'a flyer stays dry');
  // A shroom's lightning: 감전 (SYNERGY.shock) on the wet body, as on a fountain's wet.
  const strike = (c, e) => { const hp = e.hp, from = c.events.length; hit(c, e, payload(c, null, 'shroom', null, 100, 'elec', true), e.x, e.z);
    return { dealt: hp - e.hp, syn: c.events.slice(from).find(v => v.type === 'hit')?.syn }; };
  const dry = strike(off.c, off.bear), shocked = strike(on.c, on.bear);
  near(shocked.dealt, dry.dealt * (1 + SYNERGY.shock.elec));
  assert.equal(shocked.syn, 'shock');
  assert.equal(dry.syn ?? null, null);
  // Out of the honey: wet HONEY.linger s more, then dry (status 'wet' off).
  on.c.s.pools.length = 0;
  let left = 0;
  while (on.mouse.wet > 0 && left < 5) { c_hold(on); tick(on.c); left += DT; }
  near(left, HONEY.linger, DT + 1e-9);
  assert.ok(on.c.events.some(v => v.type === 'status' && v.status === 'wet' && v.on === false && v.id === on.mouse.id));
  assert.equal(events(on.c, 'gearGain').length, 1);
  assert.equal(events(off.c, 'gearGain').length, 0);
  function c_hold(r) { for (const id of ['mouse', 'bear', 'crow']) r.c.mob.get(r[id]).hold = 99; }
});

// The 수달 대장 is track (a)'s (data/enemies.js): this case runs once (a) is merged.
test('3.8.0 물장화: a 수달 대장 in boots-honey cannot dive (\'첨벙!\'); in honey without boots it dives', { skip: !ENEMIES.otterking && 'no 수달 대장 before track (a) is merged' }, () => {
  const run = campaign => {
    const c = arena({ chapter: 5 });
    c.s.run.campaign = campaign;
    c.rules = { deal: true, bars: true };
    c.finale = WAVES.slice(0, 5).reduce((n, w) => n + w.length, 0);
    c.waveById.set(c.finale, { alive: 0, mod: null, globalIndex: c.finale });
    const e = spawn(c, 'otterking', 'N', c.finale, false, 2);
    e.hp = e.maxHp = 1e9;
    const pool = { id: 98, x: e.x, z: e.z, r: HONEY.radius, t: HONEY.time, dur: HONEY.time };
    c.s.pools.push(pool);
    const first = ENEMIES.otterking.ability.dive.first;
    for (let i = 0; i < Math.round(first / DT) + 2; i++) { pool.x = e.x; pool.z = e.z; pool.t = HONEY.time; tick(c); }
    return { splash: events(c, 'bossAbility').filter(v => v.ability === 'splash').length, dove: events(c, 'status').some(v => v.status === 'dive' && v.on) };
  };
  assert.deepEqual(run('spring'), { splash: 1, dove: false });
  assert.deepEqual(run('winter'), { splash: 0, dove: true });
});
