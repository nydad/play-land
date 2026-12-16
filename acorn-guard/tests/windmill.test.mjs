// 4.0.0 끝없는 숲의 풍차 언덕과 셋째 해 (M4-build §3.b): the extra burrow moves of a built 풍차 언덕 zone, its season friend (거북) and master (큰뿔 사슴),
// the pinwheel from k97, year 3's overlapping zones (half of the last zone's ground), and the forest of 3.9.0 kept where 풍차 언덕 does not reach
// (tests/_fixtures/windmill-from-390.json, recorded from the 3.9.0 tree).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSim } from '../src/sim/index.js';
import { startWave, waveSpec, seatsOf } from '../src/sim/waves.js';
import { visitOf } from '../src/sim/visitors.js';
import { resinSpots, brookSpots, flowerSpots } from '../src/sim/zones.js';
import { EXTRA_MOVE, FOREST, LOGICAL, ROADS, extraAt, extraMove, forestLayout, forestChange, changesAt, changeKind, siteOf } from '../src/data/endless-forest.js';
import { OVERLAP, YEAR_TEXT, ZONE_TEXT, builtZoneAt, isBuilt, overlapAt, zoneAt } from '../src/data/forest-year.js';
import { SEASON_GUESTS, seasonAt } from '../src/data/forest-guests.js';
import { MASTERS } from '../src/data/endless-leaders.js';
import { GEAR, gearAt } from '../src/data/gear.js';
import { WAVES } from '../src/data/waves.js';
import { DT, ENDLESS } from '../src/data/constants.js';
import { zoneChips, overlapBand } from '../src/ui/endless.js';

const OFF = ENDLESS.offset;
const FIXTURE = JSON.parse(readFileSync(new URL('./_fixtures/windmill-from-390.json', import.meta.url), 'utf8')).rows;
const EXTRAS = [76, 82, 88, 94, 196, 202, 208, 214, 316, 322, 328, 334];
const mouth = id => ROADS.find(r => r.id === id).points[0];
const gapOf = (a, b) => { const [x, z] = mouth(a), [tx, tz] = mouth(b); return Math.hypot(tx - x, tz - z); };
const windmill = k => builtZoneAt(k)?.id === 'windmill';
const syllables = part => (part.match(/[가-힣0-9]/g) ?? []).length;

test('4.0.0 풍차 언덕 is built: the extra burrow moves come at k76, 82, 88, 94 of each 풍차 언덕 (k1-340), and changesAt stays seed-free', () => {
  assert.ok(isBuilt('windmill'));
  assert.deepEqual({ ...EXTRA_MOVE }, { gap: 12, waves: 3 });
  const extras = [];
  for (let k = 1; k <= 340; k++) if (extraAt(k)) extras.push(k);
  assert.deepEqual(extras, EXTRAS);
  for (const k of extras) { assert.ok(windmill(k), 'k' + k); assert.equal(changeKind(k), 'move', 'k' + k); }
  // Seed-free: the layout of any seed changes only where changesAt says, and at an extra wave it always does (the move, or its return at the board
  // after it, which is a regular change).
  for (let seed = 1; seed <= 30; seed++) {
    for (let k = 2; k <= 340; k++) {
      const was = forestLayout(seed, k - 1).open.join(), now = forestLayout(seed, k).open.join();
      if (was !== now) assert.ok(changesAt(k), `seed ${seed} k${k} changes off the schedule`);
      if (extraAt(k)) assert.notEqual(was, now, `seed ${seed} k${k}`);
    }
  }
  // The regular schedule is 3.9.0's (k = 25 + 6j); the extra waves add to it and are never one of its waves.
  for (let k = 1; k <= 340; k++) {
    const regular = k >= FOREST.from && (k - 25) % FOREST.period === 0;
    assert.equal(changesAt(k), regular || EXTRAS.includes(k), 'k' + k);
    if (EXTRAS.includes(k)) assert.ok(!regular, 'k' + k);
  }
});

test('4.0.0 an extra move: one open road to a site >= 12 m away for k76-78, back at k79 (seeds 1-50); forestChange sees it', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const [l75, l76, l77, l78, l79] = [75, 76, 77, 78, 79].map(k => forestLayout(seed, k)), x = extraMove(seed, 76);
    assert.ok(x, 'seed ' + seed + ': a road to move');
    const i = l76.bases.indexOf(LOGICAL[x.ri].id);
    assert.ok(i >= 0 && LOGICAL[x.ri].opens <= 76);
    assert.equal(x.from, siteOf(seed, x.ri, 76));
    assert.equal(l75.open[i], x.from);
    assert.ok(LOGICAL[x.ri].sites.includes(x.to) && x.to !== x.from);
    assert.ok(gapOf(x.from, x.to) >= EXTRA_MOVE.gap - 1e-6, `seed ${seed}: ${x.from}-${x.to} ${gapOf(x.from, x.to).toFixed(2)} m`);
    // Only that road moves, and it holds for the extra wave and the next two.
    assert.deepEqual(l76.open, l75.open.map((id, j) => j === i ? x.to : id), 'seed ' + seed);
    assert.deepEqual(l77.open, l76.open);
    assert.deepEqual(l78.open, l76.open);
    // k79, the zone's next board: every road at its regular site again (the moved one included).
    assert.deepEqual(l79.open, l79.bases.map(id => siteOf(seed, LOGICAL.findIndex(r => r.id === id), 79)), 'seed ' + seed);
    const change = forestChange(seed, 76);
    assert.deepEqual([change.kind, change.moved, change.opened, change.from, change.to], ['move', [x.ri], null, [x.from], [x.to]], 'seed ' + seed);
    const back = forestChange(seed, 79);
    assert.ok(back.moved.includes(x.ri) || l79.open[i] === x.to, 'seed ' + seed + ': the return is a move of k79');
  }
  // Outside a built 풍차 언덕 no extra move, and k97 (brook's first board) opens SE while k94's move goes back.
  assert.equal(extraMove(1, 70), null);
  assert.equal(extraMove(1, 100), null);
  for (let seed = 1; seed <= 20; seed++) {
    const at97 = forestChange(seed, 97), x = extraMove(seed, 94);
    assert.equal(at97.kind, 'open');
    assert.equal(LOGICAL[at97.opened].id, 'SE');
    assert.equal(forestLayout(seed, 97).open[forestLayout(seed, 97).bases.indexOf(LOGICAL[x.ri].id)], siteOf(seed, x.ri, 97));
  }
});

test('4.0.0 the 거북 season friend and the 큰뿔 사슴 master come only in 풍차 언덕 (k73-96, k193-216, k313-336)', () => {
  assert.deepEqual({ ...SEASON_GUESTS.windmill, size: [...SEASON_GUESTS.windmill.size] }, { species: 'turtle', weight: 3, size: [6, 12], interval: 0.9 });
  assert.equal(MASTERS.windmill, 'stag');
  for (let k = 1; k <= 340; k++) assert.equal(seasonAt(k) === 'windmill', windmill(k), 'k' + k);
  const { species } = seatsOf(WAVES, 8), turtles = new Set(), stags = new Set();
  for (const seed of [1, 2, 3]) {
    let c = null;
    createSim({ seed, mode: 'endless', practice: true }, x => { c = x; });
    for (let k = 25; k <= 340; k++) {
      const index = OFF + k, wave = waveSpec(c, index);
      if (wave.groups.some(g => g.enemy === 'stag')) { assert.ok(windmill(k), `seed ${seed} k${k}: a 큰뿔 사슴 outside 풍차 언덕`); stags.add(k); }
      if (wave.crunch) continue;
      const visit = visitOf(c, index, wave);
      if (visit?.enemy === 'turtle') { assert.ok(windmill(k), `seed ${seed} k${k}: a 거북 outside 풍차 언덕`); turtles.add(k); }
    }
  }
  assert.ok(species.length > 0);
  const inYear = (set, a, b) => [...set].some(k => k >= a && k <= b);
  for (const [a, b] of [[73, 96], [193, 216], [313, 336]]) {
    assert.ok(inYear(turtles, a, b), `a 거북 in k${a}-${b}`);
  }
  assert.ok(inYear(stags, 73, 96) && inYear(stags, 193, 216), 'the 큰뿔 사슴 in years 1 and 2');
});

// The run as if endless wave k - 1 was cleared, then wave k started (the forest shows its board first, as startWave does).
function endlessAt(seed, k) {
  let c = null;
  const sim = createSim({ seed, mode: 'endless', practice: true }, x => { c = x; });
  const w = c.s.wave;
  w.latest = OFF + k - 1; w.latestIndex = k - 2; w.next = OFF + k;
  c.s.endless.current = c.s.endless.wave = k - 1;
  c.s.run.practice = false;
  sim.drainEvents();
  startWave(c, false);
  return { sim, c };
}
const pinwheels = (sim, ticks = 60) => {
  const out = [];
  for (let i = 0; i < ticks; i++) { sim.step(DT); out.push(...sim.drainEvents().filter(e => e.type === 'gearGain' && e.id === 'pinwheel')); }
  return out;
};

test('4.0.0 the pinwheel from k97: worn from it, told once a sim (gearGain) and again after a load past it; a k96 save loads without it', () => {
  assert.deepEqual({ ...GEAR.pinwheel }, { storyAfter: 15, endlessFrom: 97, zone: 'windmill', walk: 7.9 });
  assert.equal(gearAt({ s: { mode: 'endless' }, forestK: 96 }).pinwheel, undefined);
  for (const k of [97, 120, 340]) assert.equal(gearAt({ s: { mode: 'endless' }, forestK: k }).pinwheel, true, 'k' + k);
  const k96 = endlessAt(1, 96);
  assert.deepEqual(pinwheels(k96.sim), [], 'k96');
  const back96 = createSim({ save: JSON.parse(JSON.stringify(k96.sim.save())), manualUpgrade: true, holdIntro: true });
  back96.drainEvents();
  assert.deepEqual(pinwheels(back96), [], 'a k96 save');
  const k97 = endlessAt(1, 97);
  assert.deepEqual(pinwheels(k97.sim), [{ type: 'gearGain', id: 'pinwheel' }], 'k97');
  assert.deepEqual(pinwheels(k97.sim), [], 'once a sim');
  const back97 = createSim({ save: JSON.parse(JSON.stringify(k97.sim.save())), manualUpgrade: true, holdIntro: true });
  back97.drainEvents();
  assert.deepEqual(pinwheels(back97, 1), [{ type: 'gearGain', id: 'pinwheel' }], 'on the first tick after a load past k97');
});

test('4.0.0 셋째 해: 꽃밭 keeps half of 솔숲\'s resin (k289-312), 풍차 언덕 half of 꽃밭\'s bushes (k313-336); none before year 3', () => {
  assert.deepEqual({ fromYear: OVERLAP.fromYear, zones: { ...OVERLAP.zones } }, { fromYear: 3, zones: { flower: 'pine', windmill: 'flower' } });
  for (let k = 1; k <= 400; k++) assert.equal(overlapAt(k), k >= 289 && k <= 312 ? 'pine' : k >= 313 && k <= 336 ? 'flower' : null, 'k' + k);
  for (let seed = 1; seed <= 20; seed++) {
    // k289 (year 3's 꽃밭): its own bushes and a half resin table (at most 3 of 솔숲's 5 groups), placed on its own boards.
    const resin = resinSpots(seed, 289), own = flowerSpots(seed, 289);
    assert.equal(resin.kind, 'resin');
    assert.equal(resin.zone.first, 289);
    assert.ok(resin.spots.length >= 1 && resin.spots.length <= 3, 'seed ' + seed + ' resin ' + resin.spots.length);
    assert.equal(resinSpots(seed, 312), resin, 'one table the zone through');
    assert.equal(own.kind, 'flower');
    assert.ok(own.spots.length >= resin.spots.length - 1);
    // k313 (year 3's 풍차 언덕): a half flower table (at most 2 of 꽃밭's 4), no resin; its bushes and their beats.
    const half = flowerSpots(seed, 313);
    assert.equal(half.kind, 'flower');
    assert.equal(half.zone.first, 313);
    assert.ok(half.spots.length >= 1 && half.spots.length <= 2, 'seed ' + seed + ' flowers ' + half.spots.length);
    assert.equal(half.beats.length, half.spots.length);
    assert.equal(resinSpots(seed, 313), null);
    assert.equal(brookSpots(seed, 313), null);
    // The overlap is pure in (seed, zone).
    assert.deepEqual(JSON.stringify(flowerSpots(seed, 313).spots), JSON.stringify(half.spots));
    // None at k73 (year 1's 풍차 언덕) or k169 (year 2's 꽃밭: its own bushes only), nor in year 3's 솔숲 or 버섯 개울.
    assert.equal(resinSpots(seed, 73), null);
    assert.equal(flowerSpots(seed, 73), null);
    assert.equal(resinSpots(seed, 169), null);
    assert.equal(flowerSpots(seed, 169)?.kind, 'flower');
    assert.equal(flowerSpots(seed, 265), null);
    assert.equal(resinSpots(seed, 337), null);
    assert.equal(flowerSpots(seed, 337), null);
  }
  // The words: '두 숲이 겹쳐요' (chip) and the zone-enter band from year 3's 꽃밭; 해요체, each part at most 16 syllables.
  assert.deepEqual(YEAR_TEXT.overlap, { chip: '두 숲이 겹쳐요', enter: '두 숲이 겹쳐요! · 지난 숲의 땅이 반쯤 남아요' });
  for (const part of [YEAR_TEXT.overlap.chip, ...YEAR_TEXT.overlap.enter.split('·')]) {
    assert.ok(syllables(part) <= 16, part);
    assert.match(part.trim(), /요[!.]?$/, part);
  }
  assert.deepEqual(overlapBand({ zone: 'flower', year: 3 }), ['두 숲이 겹쳐요!', '지난 숲의 땅이 반쯤 남아요']);
  assert.deepEqual(overlapBand({ zone: 'windmill', year: 4 }), ['두 숲이 겹쳐요!', '지난 숲의 땅이 반쯤 남아요']);
  for (const e of [{ zone: 'flower', year: 2 }, { zone: 'windmill', year: 1 }, { zone: 'pine', year: 3 }, { zone: 'brook', year: 3 }]) assert.equal(overlapBand(e), null);
  const chips = k => zoneChips({ mode: 'endless', run: { seed: 1 }, endless: { current: k }, wave: { next: OFF + k + 1 } });
  assert.deepEqual(chips(290), { now: { id: 'zone:overlap', name: '두 숲이 겹쳐요', icon: 'forest', line: '지난 숲의 땅이 반쯤 남아요', head: ZONE_TEXT.flower.name }, next: null });
  assert.deepEqual([chips(314).now.id, chips(314).next.id], ['zone:windmill', 'zone:overlap']);
  assert.equal(chips(80).now.id, 'zone:windmill');
  assert.equal(chips(80).next, null);
  assert.deepEqual(chips(170), { now: null, next: null });
  for (const part of [ZONE_TEXT.windmill.chip, ...ZONE_TEXT.windmill.rule.split('·')]) assert.ok(syllables(part) <= 16, part);
});

test('4.0.0 keeps 3.9.0\'s forest: layouts k1-72 and every zone table of years 1-2 as recorded; k73-264 differ only by an extra move', () => {
  for (const [seed, { layouts, tables }] of Object.entries(FIXTURE)) {
    const s = Number(seed), was = [];
    let at = 0, open = null;
    for (let k = 1; k <= 264; k++) { if (at < layouts.length && layouts[at][0] === k) open = layouts[at++][1]; was[k] = open; }
    for (let k = 1; k <= 264; k++) {
      const now = forestLayout(s, k);
      if (k <= 72) { assert.equal(now.open.join(), was[k], `seed ${s} k${k}`); continue; }
      const into = (k - 1) % FOREST.period - 3, x = into >= 0 && into < EXTRA_MOVE.waves ? extraMove(s, k - into) : null;
      const old = was[k].split(',');
      if (!x) { assert.equal(now.open.join(), was[k], `seed ${s} k${k}`); continue; }
      const i = now.bases.indexOf(LOGICAL[x.ri].id);
      assert.deepEqual(now.open, old.map((id, j) => j === i ? x.to : id), `seed ${s} k${k}`);
      assert.equal(old[i], x.from, `seed ${s} k${k}`);
    }
    // Every zone's tables (k25, 49, ... 241: each zone's first wave) as 3.9.0 placed them, and no new one (풍차 언덕 has none before year 3).
    const got = [];
    for (let k = 25; k <= 264; k += 24) for (const [kind, fn] of [['resin', resinSpots], ['shallows', brookSpots], ['flower', flowerSpots]]) {
      const t = fn(s, k);
      if (t) got.push({ k, kind, spots: t.spots.map(p => [p.group, p.road, p.x, p.z, p.d]), missing: [...t.missing] });
    }
    assert.deepEqual(got, tables, 'seed ' + s);
  }
  assert.ok(zoneAt(73).id === 'windmill' && zoneAt(193).id === 'windmill' && zoneAt(313).id === 'windmill');
});
