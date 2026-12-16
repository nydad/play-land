// 3.7.0 숲의 한 해 · 솔숲 (docs/SEQUEL.md F4): the 송진 spots of the pine zone (sim/zones.js), their slow, the fire that burns twice as long on
// them, and the thrown log's aim that prefers them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAP } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { DT, FIRE, HONEY, STATUS } from '../src/data/constants.js';
import { ZONE } from '../src/data/zones.js';
import { YEAR, zoneAt } from '../src/data/forest-year.js';
import { ENDLESS_MAP, LOGICAL, forestLayout } from '../src/data/endless-forest.js';
import { initWorld, routes, sampleRoute } from '../src/sim/world.js';
import { spawn, moveEnemies, addSlow } from '../src/sim/enemies.js';
import { startUlt, logTarget } from '../src/sim/combat.js';
import { refresh } from '../src/sim/perks.js';
import { resinSpots, resinAt, resinOn, inResin, resinHere, MERGE, SPOT_GROUPS, STORY_ROADS, brookSpots, storyShallows, shallowsAt, inShallows } from '../src/sim/zones.js';
import { SPRING_LEGAL, dealOf } from '../src/data/spring/layout.js';
import { CAMPAIGNS } from '../src/data/campaigns.js';
import { checkStream, crossingsOf, streamTable, STREAM_EXEMPT } from '../tools/spring-data.mjs';
import { checkZoneSpots, ZONE_YEARS } from '../tools/validate-data.mjs';
import { readFileSync } from 'node:fs';

const ones = Array(CHAPTERS.length).fill(1);
// An endless arena on the forest's board at wave k (its open roads), with no towers and no wave running.
function arena(seed = 1, k = 25) {
  const c = { data: { MAP: ENDLESS_MAP, WAVES, CHAPTERS, TUNING: { ...TUNING, chapterHpMul: ones, bossHpMul: ones, coinMul: ones, speedMul: ones } },
    foot: MAP.footprint, rng: 1, nextId: 1, tick: 0, revision: 0, seen: new Set(), mob: new WeakMap(), coinMem: new WeakMap(), shotMem: new WeakMap(),
    towerMem: new WeakMap(), events: [], deaths: [], killWindow: [], lastMultiKillTick: null, heroCooldown: 0, pickT: 0, streak: 0, autoCarry: 0,
    emit(type, fields) { this.events.push({ type, ...fields }); }, phase() {} };
  c.s = { t: 0, chapter: 8, mode: 'endless', difficulty: 'normal', run: { seenElite: false, seed }, money: 0, wave: { latest: 1, hpMul: 1, running: [] },
    fever: { gauge: 0, t: 0 }, crates: [], hero: { x: 0, z: 12, level: 1, xp: 0, ult: 0, casting: 0, throwT: 0, stage: 0 }, perks: { owned: [] }, bosses: [],
    barn: { hp: 100, maxHp: 100, x: 0, z: 0 }, towers: [], projectiles: [], coins: [], enemies: [], openPaths: forestLayout(seed, k).open, traps: [], logs: [],
    pools: [], stats: { dmgDealt: 0, kills: 0, leaks: 0, combo: 0, bestCombo: 0, stolen: 0, collected: 0, autoCollected: 0, chapterStats: { kills: 0, dmgDealt: 0, collected: 0 } } };
  initWorld(c); refresh(c); c.waveById.set(1, { alive: 0, mod: null, globalIndex: 1 });
  c.forestK = k;
  return c;
}
const ROUTES = routes(ENDLESS_MAP);
const PINE = [];
for (let year = 1; year <= ZONE_YEARS; year++) PINE.push(YEAR.from + (year - 1) * YEAR.length);
const tick = (c, n = 1) => { for (let i = 0; i < n; i++) { c.tick++; moveEnemies(c); c.s.t += DT; } };

test('the story road each logical road merges into is the one it shares the longest stretch with (NE is E\'s)', () => {
  assert.deepEqual(MERGE, { N: 'N', E: 'E', W: 'W', S: 'S', NE: 'E', SW: 'W', NW: 'N', SE: 'S' });
  assert.deepEqual(Object.keys(MERGE).sort(), LOGICAL.map(r => r.id).sort());
  assert.deepEqual(SPOT_GROUPS, [...STORY_ROADS, 'trunk']);
});

// 3.8.0 the guard of the place() refactor (sim/zones.js places resin and shallows by kind): the resin spots of seeds 1-50, years 1-2, as the 3.7.0
// code placed them before the change (tests/_fixtures/resin-spots-370.json, recorded first). Spots, lookups and missing groups, to the bit.
test('3.8.0 resinSpots still places every pine zone of seeds 1-50, years 1-2, exactly as 3.7.0 did (the recorded fixture)', () => {
  const { rows } = JSON.parse(readFileSync(new URL('./_fixtures/resin-spots-370.json', import.meta.url), 'utf8'));
  assert.equal(Object.keys(rows).length, 100);
  for (const [key, row] of Object.entries(rows)) {
    const table = resinSpots(Number(key.split(':')[0]), row.k);
    assert.deepEqual(JSON.parse(JSON.stringify({ spots: table.spots, byPath: Object.fromEntries(table.byPath), missing: table.missing })),
      { spots: row.spots, byPath: row.byPath, missing: row.missing }, key);
  }
});

test('the same seed gives the same spots, and they hold for the whole zone (wave 25 and wave 48 alike)', () => {
  for (const seed of [1, 2, 7, 33]) {
    const a = resinSpots(seed, 25), b = resinSpots(seed, 48);
    assert.ok(a && b);
    assert.deepEqual(b.spots, a.spots, 'seed ' + seed);
    for (let k = 25; k <= 48; k++) assert.deepEqual(resinSpots(seed, k).spots, a.spots, 'seed ' + seed + ' wave ' + k);
    assert.equal(a.spots.length, SPOT_GROUPS.length);
  }
  // Another seed or another year moves them.
  assert.notDeepEqual(resinSpots(1, 25).spots, resinSpots(2, 25).spots);
  assert.notDeepEqual(resinSpots(1, 25).spots, resinSpots(1, 145).spots);
});

test('no spots below wave 25, in a zone not yet built, or in winter', () => {
  for (let k = 1; k < YEAR.from; k++) assert.equal(resinSpots(1, k), null, 'wave ' + k);
  for (const k of [49, 72, 73, 96, 97, 120]) { assert.notEqual(zoneAt(k).id, 'pine'); assert.equal(resinSpots(1, k), null, 'wave ' + k); }
  for (const k of [121, 144]) { assert.equal(zoneAt(k).id, 'winter'); assert.equal(resinSpots(1, k), null, 'winter wave ' + k); }
  // resinAt reads the board on show: none in the story, none without a forest wave.
  const c = arena(1, 25);
  assert.ok(resinAt(c));
  c.forestK = 30;
  assert.equal(resinAt(c), resinSpots(1, 30));
  c.s.mode = 'story';
  assert.equal(resinAt(c), null);
  c.s.mode = 'endless'; c.forestK = null;
  assert.equal(resinAt(c), null);
});

test('every spot of every pine zone of years 1-2, seeds 1-50, is an answerable point: near a working site, clear of mouths and the door, 10 m apart', () => {
  assert.deepEqual(checkZoneSpots(), []);
  const mouths = ENDLESS_MAP.burrows.map(b => [b.x, b.z]), door = ROUTES.get('N').points.at(-1);
  for (let seed = 1; seed <= 50; seed++) for (const k of PINE) {
    const { spots, missing } = resinSpots(seed, k);
    assert.deepEqual(missing, []);
    for (const [i, s] of spots.entries()) {
      for (const [x, z] of mouths) assert.ok(Math.hypot(s.x - x, s.z - z) >= ZONE.place.mouthGap - 1e-9, 'seed ' + seed + ' mouth');
      assert.ok(Math.hypot(s.x - door[0], s.z - door[1]) >= ZONE.place.doorGap - 1e-9, 'seed ' + seed + ' door');
      for (const o of spots.slice(i + 1)) assert.ok(Math.hypot(s.x - o.x, s.z - o.z) >= ZONE.place.gap - 1e-9, 'seed ' + seed + ' gap');
      // The spot is a point of its road.
      const at = sampleRoute(ROUTES.get(s.road), s.d, {});
      assert.ok(Math.hypot(at.x - s.x, at.z - s.z) < 1e-6);
    }
  }
});

test('the resin lookup is bounded: at most five stretches a road, and a body is in resin exactly when it stands within r of a spot', () => {
  for (let seed = 1; seed <= 50; seed++) for (const k of PINE) {
    const table = resinSpots(seed, k);
    for (const [id, list] of table.byPath) {
      assert.ok(list.length <= 2 * table.spots.length && list.length % 2 === 0, id + ' ' + list.length);
      for (let i = 0; i < list.length; i += 2) assert.ok(list[i] < list[i + 1]);
    }
  }
  const table = resinSpots(3, 25), at = {};
  for (const route of ROUTES.values()) for (let d = 0; d <= route.length; d += 0.7) {
    sampleRoute(route, d, at);
    const inside = table.spots.some(s => Math.hypot(s.x - at.x, s.z - at.z) <= ZONE.resin.r - 1e-6);
    const outside = table.spots.every(s => Math.hypot(s.x - at.x, s.z - at.z) >= ZONE.resin.r + 1e-6);
    if (inside) assert.ok(resinOn(table, route.id, d), route.id + ' ' + d);
    if (outside) assert.ok(!resinOn(table, route.id, d), route.id + ' ' + d);
    if (inside || outside) assert.equal(resinHere(table, at.x, at.z), inside);
  }
});

test('resin slows a ground animal 30%, a leader 15% and a flyer not at all; on honey the larger slow holds, never past maxSlow', () => {
  const c = arena(1, 25), spot = resinSpots(1, 25).spots[0];
  const mouse = spawn(c, 'mouse', spot.road, 1, false, spot.d), crow = spawn(c, 'crow', spot.road, 1, false, spot.d), boar = spawn(c, 'boar', spot.road, 1, false, spot.d);
  tick(c);
  assert.ok(inResin(resinAt(c), mouse));
  assert.equal(mouse.slow, ZONE.resin.slow);
  assert.equal(boar.slow, ZONE.resin.slow * STATUS.bossSlow);
  assert.equal(boar.slow, 0.15);
  assert.equal(crow.slow, 0);
  // It stays on while the body stays inside, and wears off ZONE.resin.refresh s after it leaves.
  const dry = arena(1, 25), far = spawn(dry, 'mouse', spot.road, 1, false, Math.max(0, spot.d - 12));
  tick(dry);
  if (!inResin(resinAt(dry), far)) assert.equal(far.slow, 0);
  // Honey on top: the strongest slow wins (no sum), and the cap holds.
  addSlow(c.mob.get(mouse), HONEY.slow, 1);
  tick(c);
  assert.equal(mouse.slow, Math.max(HONEY.slow, ZONE.resin.slow));
  assert.ok(mouse.slow <= STATUS.maxSlow);
  // The story never has resin.
  const story = arena(1, 25);
  story.s.mode = 'story';
  const plain = spawn(story, 'mouse', spot.road, 1, false, spot.d);
  tick(story);
  assert.equal(plain.slow, 0);
});

// A full gauge thrown at a body d m along road `road` (the log lands LOGROLL.lead m ahead of it).
function throwAt(c, road, d) {
  const e = spawn(c, 'mouse', road, 1, false, d);
  Object.assign(c.s.hero, { x: e.x + 2, z: e.z, ultReady: true, ult: 1 });
  c.grid.clear();
  for (const o of c.s.enemies) c.grid.add?.(o);
  return startUlt(c);
}

test('a log\'s fire lit on resin burns 9 s, twice the 4.5 s it burns anywhere else', () => {
  const table = resinSpots(1, 25), spot = table.spots[0];
  const wet = arena(1, 25);
  tick(wet);
  assert.equal(throwAt(wet, spot.road, spot.d - 0.8), undefined);
  assert.equal(wet.fields.length, 1);
  assert.ok(resinHere(table, wet.fields[0].x, wet.fields[0].z));
  assert.equal(wet.fields[0].t, FIRE.time * ZONE.resin.fireMul);
  assert.equal(wet.fields[0].t, 9);
  // The same throw outside the zone (the story's ground at the same place) and in a winter zone: 4.5 s.
  const dry = arena(1, 25);
  dry.s.mode = 'story';
  tick(dry);
  throwAt(dry, spot.road, spot.d - 0.8);
  assert.equal(dry.fields[0].t, FIRE.time);
  const winter = arena(1, 121);
  tick(winter);
  throwAt(winter, spot.road, spot.d - 0.8);
  assert.equal(winter.fields[0].t, 4.5);
});

// Files of mice: `n` bodies a metre apart behind (toward the burrow) the point d of road `road`.
function file(c, road, d, n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(spawn(c, 'mouse', road, 1, false, Math.max(0.5, d - i * 0.9)));
  return out;
}
// Where the log meets a file whose head is at `head`: two roads whose aims are a few metres apart, one wet and one dry, both in throw reach.
function aimPair(wetCount, dryCount) {
  const table = resinSpots(1, 25), spot = table.spots.find(s => s.d > 14 && STORY_ROADS.includes(s.road)) ?? table.spots[0];
  const c = arena(1, 25), route = ROUTES.get(spot.road);
  // The wet file ends just behind the spot (its aim lands in it); the dry one is further back on the same road, out of the resin.
  const wet = file(c, spot.road, spot.d - 0.8, wetCount);
  let dryHead = spot.d - 0.8 - ZONE.resin.r - 16;
  if (dryHead < 2) dryHead = Math.min(route.length - 2, spot.d + ZONE.resin.r + 16);
  const dry = file(c, spot.road, dryHead, dryCount);
  const mid = sampleRoute(route, (spot.d + dryHead) / 2, {});
  Object.assign(c.s.hero, { x: mid.x, z: mid.z });
  tick(c);
  return { c, wet, dry, table, spot };
}

test('the log aims at a file on resin that meets at least 60% of the best file\'s count, and at the best file below that', () => {
  {
    const { c, wet, table } = aimPair(6, 10);
    const aim = logTarget(c);
    assert.equal(aim.id, wet[0].id, '6 of 10 is 60%: resin wins');
    assert.equal(c.logAimTag, 'resin');
    assert.equal(aim.resin, true);
    assert.ok(resinOn(table, aim.pathId, aim.at));
  }
  {
    const { c, dry } = aimPair(5, 10);
    const aim = logTarget(c);
    assert.equal(aim.id, dry[0].id, '5 of 10 is under 60%: the best file wins');
    assert.equal(c.logAimTag, null);
    assert.equal(aim.resin, undefined);
  }
  {
    // A held aim on resin stays there while it may; a dry one held does not keep the aim off a resin file that qualifies.
    const { c, wet, dry } = aimPair(7, 10);
    const held = logTarget(c, { id: dry[0].id });
    assert.equal(held.id, wet[0].id);
    assert.equal(logTarget(c, held).id, wet[0].id);
  }
  // Outside a resin zone the tag is never set and the spot has no resin field (the 1부 log aim is unchanged).
  const { c } = aimPair(6, 10);
  c.s.mode = 'story';
  const aim = logTarget(c);
  assert.equal(c.logAimTag, null);
  assert.ok(!('resin' in aim));
});

// ---- 3.8.0 버섯 개울 and 2부 act 1: the 여울 (shallows) bands. ----
const BROOK = [];
for (let year = 1; year <= ZONE_YEARS; year++) BROOK.push(YEAR.from + (year - 1) * YEAR.length + 72);

test('3.8.0 the thaw stream crosses every act-1 head once, 30-70% down its own stretch, clear of its mouth and the door, answered on every legal board, 10 m apart', () => {
  assert.deepEqual(checkStream(), []);
  const rows = streamTable();
  assert.deepEqual(rows.map(r => r.id).sort(), ['E', 'En', 'Es', 'N', 'Nx', 'S', 'W']);
  for (const r of rows) {
    assert.equal(r.count, 1, r.id);
    assert.ok(r.at >= 0.3 - 1e-9 && r.at <= 0.7 + 1e-9 && r.mouth >= 6 && r.door >= 6, r.id);
    if (!STREAM_EXEMPT.includes(r.id)) assert.ok(r.answered.length && r.answered.every(Boolean), r.id + ' answered on every board that opens it');
  }
  // The one exemption (M2-build §3.a deviation): 북쪽 끝's own stretch passes no site within 4.5 m but where it shares the east road's, so no
  // point of the stream can answer it without a second crossing on E and Es. Its nearest site stays within a tower's reach.
  assert.deepEqual(STREAM_EXEMPT, ['En']);
  const en = rows.find(r => r.id === 'En');
  assert.ok(en.nearest < 6.5, 'En\'s nearest site ' + en.nearest);
});

test('3.8.0 a 2부 stage\'s 여울: one band on each open head, 3 m of its own road centred on its crossing of the stream; the same table for the same deal', () => {
  // Run seeds 1-2000 deal every legal board of every built stage (the deal is a pure roll of the seed).
  const seen = new Set();
  // 3.9.0: the 여울 is act 1's ground (stages 1-4); acts 2-3 bring their own.
  for (let seed = 1; seed <= 2000; seed++) for (let stage = 1; stage <= 4; stage++) {
    const deal = dealOf(seed, stage), key = deal.order + ' ' + stage + ' ' + Object.values(deal.heads).join('/');
    if (seen.has(key)) continue;
    seen.add(key);
    const table = storyShallows(seed, stage);
    assert.equal(table, storyShallows(seed, stage), 'memoised');
    assert.equal(table.kind, 'shallows');
    assert.deepEqual([...table.byPath.keys()].sort(), [...deal.openPaths].sort(), key);
    for (const id of deal.openPaths) {
      const [d0, d1] = table.byPath.get(id), x = crossingsOf(id)[0];
      assert.ok(Math.abs((d0 + d1) / 2 - x.along) < 1e-6 && Math.abs(d1 - d0 - ZONE.shallows.width) < 1e-6, key + ' ' + id);
      assert.ok(table.spots.some(s => s.road === id && s.stream && Math.hypot(s.x - x.x, s.z - x.z) < 1e-6), key + ' ' + id);
    }
  }
  const legal = ['ew', 'we'].reduce((n, order) => n + [1, 2, 3, 4].reduce((m, stage) => m + SPRING_LEGAL[order][stage].length, 0), 0);
  assert.equal(seen.size, legal, 'every legal board dealt and checked');
  // shallowsAt reads a 2부 stage whose row says zone 'shallows' (act 1); nothing in 1부, nothing on a row without it.
  const c = { s: { mode: 'story', chapter: 2, run: { seed: 7 } }, rules: CAMPAIGNS.spring, data: CAMPAIGNS.spring.data };
  assert.equal(shallowsAt(c), storyShallows(7, 2));
  assert.equal(shallowsAt({ ...c, s: { ...c.s, chapter: 5 }, shallowsK: null }), null);
  assert.equal(shallowsAt({ s: { mode: 'story', chapter: 2, run: { seed: 7 } }, rules: CAMPAIGNS.winter, data: CAMPAIGNS.winter.data }), null);
});

test('3.8.0 버섯 개울: the bands of seeds 1-50 in years 1-2, one on each logical road, near a working site, clear of the mouths and the door, 10 m apart', () => {
  const mouths = ENDLESS_MAP.burrows.map(b => [b.x, b.z]), door = ROUTES.get('N').points.at(-1);
  for (let seed = 1; seed <= 50; seed++) for (const k of BROOK) {
    const table = brookSpots(seed, k);
    assert.ok(table, 'seed ' + seed + ' wave ' + k);
    assert.equal(table.kind, 'shallows');
    assert.deepEqual(table.missing, [], 'seed ' + seed);
    assert.deepEqual(table.spots.map(s => s.group), STORY_ROADS, 'one band on each logical road');
    for (const [i, s] of table.spots.entries()) {
      for (const [x, z] of mouths) assert.ok(Math.hypot(s.x - x, s.z - z) >= ZONE.shallows.mouthGap - 1e-9, 'seed ' + seed + ' mouth');
      assert.ok(Math.hypot(s.x - door[0], s.z - door[1]) >= ZONE.shallows.doorGap - 1e-9, 'seed ' + seed + ' door');
      for (const o of table.spots.slice(i + 1)) assert.ok(Math.hypot(s.x - o.x, s.z - o.z) >= ZONE.shallows.gap - 1e-9, 'seed ' + seed + ' gap');
      const at = sampleRoute(ROUTES.get(s.road), s.d, {});
      assert.ok(Math.hypot(at.x - s.x, at.z - s.z) < 1e-6);
    }
    // The whole zone keeps its table; resin is none of it.
    assert.equal(brookSpots(seed, k + 23), table);
    assert.equal(resinSpots(seed, k), null);
  }
  for (const k of [96, 121, 216, 241]) assert.equal(brookSpots(1, k), null, 'wave ' + k);
});

test('3.8.0 inShallows matches a slow scan of the bands for 1,000 random (road, d) pairs; flyers, hidden bodies and leaders but the 수달 대장 walk none', () => {
  let r = 12345;
  const rand = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648, at = {}, half = ZONE.shallows.width / 2, ids = [...ROUTES.keys()];
  let inside = 0;
  for (let i = 0; i < 1000; i++) {
    const seed = 1 + Math.floor(rand() * 50), k = BROOK[Math.floor(rand() * BROOK.length)], table = brookSpots(seed, k);
    const route = ROUTES.get(ids[Math.floor(rand() * ids.length)]), d = rand() * route.length;
    sampleRoute(route, d, at);
    const near = table.spots.some(s => Math.hypot(s.x - at.x, s.z - at.z) <= half - 1e-6), far = table.spots.every(s => Math.hypot(s.x - at.x, s.z - at.z) >= half + 1e-6);
    const body = { pathId: route.id, d, flying: false, hidden: false, boss: false };
    if (near) { assert.ok(inShallows(table, body), route.id + ' ' + d); inside++; }
    if (far) assert.ok(!inShallows(table, body), route.id + ' ' + d);
  }
  // Pairs on a band itself, so the inside branch is exercised.
  const table = brookSpots(3, BROOK[0]);
  for (const s of table.spots) {
    const body = { pathId: s.road, d: s.d, flying: false, hidden: false, boss: false };
    assert.ok(inShallows(table, body));
    assert.ok(!inShallows(table, { ...body, flying: true }) && !inShallows(table, { ...body, hidden: true }) && !inShallows(table, { ...body, airborne: true }));
    assert.ok(!inShallows(table, { ...body, boss: true, type: 'bear' }) && inShallows(table, { ...body, boss: true, type: 'otterking' }));
    assert.ok(!inShallows(null, body));
  }
  assert.ok(inside > 0, 'the scan met the bands ' + inside + ' times');
});
