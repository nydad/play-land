// 6.0.0 살얼음 (package 짐승; docs/V6.md section 20.3, ANIMALS.md section 7).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ICE as R } from '../src/data/v6/wild/ice.js';
import { LAY, PLACES } from '../src/data/v6/wild/places.js';
import { stageFor, until } from '../tools/wild/scene.mjs';
import { nearestOnRoute, routes, sampleRoute } from '../src/sim/world.js';

const row = s => s.wild?.ice?.[0];
// The ice on a quiet road of stage 1 with a crowd of so many ants, no towers. cracks: it starts with so many.
function frozen({ ants = 0, cracks = 0, add = [], others = [], rule = {}, hp = 400, late = 200 } = {}) {
  // (The ice lies as long as its wave is on the field: one straggler who is not out of the burrow yet keeps it there.)
  const at = stageFor('ice', { spots: [{ thing: 'ice', path: 'N', d: 15.5, waves: [1], cracks }], add: [...(ants ? [LAY.ants('N', ants, 1, hp)] : []), LAY.one('ant', 'N', late), ...add], others, rule });
  at.s.towers.length = 0;
  until(at.sim, 5, () => row(at.s));
  return { ...at, r: row(at.s) };
}
const metre = (at, d) => sampleRoute(at.route, d, {});
// He goes along the road from metre a to metre b, at a run or slower.
function go(at, a, b, pace = 1, seconds = 6) {
  const { sim, s } = at, p = metre(at, a), q = metre(at, b), l = Math.hypot(q.x - p.x, q.z - p.z);
  s.hero.x = p.x; s.hero.z = p.z;
  sim.setMove((q.x - p.x) / l * pace, (q.z - p.z) / l * pace);
  const seen = until(sim, seconds, () => (s.hero.x - p.x) * (q.x - p.x) + (s.hero.z - p.z) * (q.z - p.z) >= l * l);
  sim.setMove(0, 0);
  return seen;
}
const over = (at, pace) => go(at, at.r.d - 1, at.r.d + at.r.len + 1, pace), back = at => go(at, at.r.d + at.r.len + 1, at.r.d - 1);
const names = (seen, ...types) => seen.filter(e => types.includes(e.type)).map(e => e.type + (e.by ? ':' + e.by : '') + (e.n ?? ''));
const away = s => { s.hero.x = -30; s.hero.z = 20; };

test('6.0.0 살얼음: it lies on a straight stretch of its road, clear of every site, wherever the table lays it', () => {
  for (const campaign of ['winter', 'spring']) for (const [stage, p] of Object.entries(PLACES[campaign])) for (const spot of (p.spots ?? []).filter(o => o.thing === 'ice')) {
    if (+stage > 8) continue;   // (tools/wild/scene.mjs deals its boards up to there.)
    const { sim, s } = stageFor('ice', { campaign, stage: +stage, spots: [{ ...spot, waves: [1] }], add: [] }), where = campaign + ' ' + stage;
    until(sim, 3, () => row(s));
    const r = row(s), road = routes(sim.map).get(spot.path);
    assert.ok(r, where);
    const a = sampleRoute(road, r.d, {}), b = sampleRoute(road, r.d + r.len, {});
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > r.len - 0.05, 'straight at ' + where);
    for (const q of s.plots) { const on = nearestOnRoute(road, q.x, q.z); if (on.at > r.d && on.at < r.d + r.len) assert.ok(on.dist >= R.clear - 1e-9, where); }
  }
});

test('6.0.0 살얼음: a run across it cracks it once, and back again; half of one and a walk do not; the third time it goes', () => {
  const at = frozen();
  assert.deepEqual(names(go(at, at.r.d - 1, at.r.d + 3), 'iceCrack', 'iceBreak'), []);
  away(at.s); until(at.sim, 0.1);
  assert.deepEqual(names(over(at, 0.4), 'iceCrack', 'iceBreak'), []);
  away(at.s); until(at.sim, 0.1);
  assert.deepEqual(names(over(at), 'iceCrack', 'iceBreak'), ['iceCrack:hero1']);
  assert.deepEqual(names(back(at), 'iceCrack', 'iceBreak'), ['iceCrack:hero2']);
  const last = over(at);
  assert.deepEqual(names(last, 'iceCrack', 'iceBreak'), ['iceBreak:hero0']);
  assert.equal(last.find(e => e.type === 'iceBreak').hero, false);
  assert.equal(at.r.open, true);
  assert.deepEqual(names(back(at), 'iceCrack', 'iceBreak'), []);
});

test('6.0.0 살얼음: everybody on it goes in: a third of their health, wet, and out of the way for a while; nobody beside it', () => {
  const at = frozen({ ants: 60, cracks: 2 }), { sim, s, r } = at;
  away(s);
  until(sim, 40, () => r.n >= 15);
  const on = e => { const q = nearestOnRoute(at.route, e.x, e.z).at; return q > r.d + 0.3 && q < r.d + r.len - 0.3; }, far = e => { const q = nearestOnRoute(at.route, e.x, e.z).at; return q < r.d - 2.5 || q > r.d + r.len + 2.5; };
  let was = [];
  const p = metre(at, r.d - 1), q = metre(at, r.d + r.len + 1), l = Math.hypot(q.x - p.x, q.z - p.z);
  s.hero.x = p.x; s.hero.z = p.z; sim.setMove((q.x - p.x) / l, (q.z - p.z) / l);
  const seen = until(sim, 4, () => r.open, () => { was = s.enemies.map(e => ({ e, hp: e.hp, on: on(e), far: far(e) })); }), broke = seen.find(e => e.type === 'iceBreak');
  assert.ok(broke.n >= 15, 'in it ' + broke.n);
  for (const o of was) {
    if (o.on) { assert.ok(o.e.hp <= o.hp - o.e.maxHp * R.plunge.share + 1); assert.ok(o.e.wet > 0 && o.e.stunned > 1); assert.equal(o.e.trick, 'dunk'); }
    else if (o.far) assert.ok(!(o.e.wet > 0));
  }
  sim.setMove(0, 0); away(s);
  until(sim, 12);
  assert.ok(!s.enemies.some(e => e.trick === 'dunk'), 'they climb out again');
});

test('6.0.0 살얼음: what weighs more cracks it by walking, once each and only if it is of the ice\'s own wave; the last crack is his', () => {
  const at = frozen({ add: [LAY.one('badger', 'N', 1), LAY.one('badger', 'N', 6), LAY.one('badger', 'N', 11), LAY.one('badger', 'N', 16)] }), { sim, s, r } = at;
  away(s);
  let past = 0;
  const seen = until(sim, 90, () => past >= 4, () => { past = s.enemies.filter(e => e.type === 'badger' && e.d > r.d + r.len).length; });
  assert.deepEqual(names(seen, 'iceCrack', 'iceBreak'), ['iceCrack:heavy1', 'iceCrack:heavy2']);
  assert.equal(r.open, false);
  assert.deepEqual(names(over(at), 'iceCrack', 'iceBreak').map(n => n.replace(/\d+$/, '')), ['iceBreak:hero']);
  // (Somebody of the wave before who walks over it: nothing.)
  const old = frozen({ add: [LAY.one('badger', 'N', 1)] });
  away(old.s);
  const all = until(old.sim, 40, () => old.s.enemies.some(e => e.d > old.r.d + old.r.len), () => { for (const e of old.s.enemies) e.wave = 99; });
  assert.deepEqual(names(all, 'iceCrack', 'iceBreak'), []);
});

test('6.0.0 살얼음: the next wave does not take it away from under a crowd; it melts when its own wave is off the field', () => {
  const at = frozen({ ants: 30, late: 3 }), { sim, s, r } = at;
  away(s);
  until(sim, 60, () => s.wave.latest > r.wave);
  assert.ok(s.wave.latest > r.wave && row(s) === r, 'still there');
  for (const e of s.enemies) if (e.wave === r.wave) e.d = at.route.length;
  until(sim, 30, () => !s.wave.running.some(w => w.globalIndex === r.wave));
  until(sim, 0.1);
  assert.equal(row(s), undefined);
});

test('6.0.0 살얼음: a wave whose row waits for a thing that is off has no ice either', () => {
  const at = stageFor('ice', { spots: [{ thing: 'ice', path: 'N', d: 15.5, waves: [1] }], add: [LAY.ants('N', 10, 1)], needs: ['ice', 'ball'] });
  until(at.sim, 4);
  assert.ok(at.s.wave.latestIndex >= 0);
  assert.equal(row(at.s), undefined);
});

test('6.0.0 살얼음: whoever he holds stands and pushes, he does not slide on the spot', () => {
  const at = frozen({ ants: 50 }), { sim, s, r } = at, p = metre(at, r.d + r.len + 14);
  s.hero.x = p.x; s.hero.z = p.z;
  let most = 0;
  until(sim, 40, () => most >= 10 && sim.hold?.n < most, () => { const h = sim.hold; if (h?.on) { most = Math.max(most, h.n); for (const e of h.held) assert.notEqual(e.trick, 'skate'); } });
  assert.ok(most >= 10, 'held ' + most);
});

test('6.0.0 살얼음: whole, it is on their side: they slide past him over it and come to a stop a while behind it', () => {
  // (How long the first of them takes from the metre before the ice to thirty metres on, the run in their dust and all, with ice and without.)
  const time = ice => {
    const at = ice ? frozen({ ants: 20 }) : (() => { const o = stageFor('ice', { spots: [], add: [LAY.ants('N', 20, 1, 400)] }); o.s.towers.length = 0; return { ...o, r: { d: 15.5, len: 6 } }; })();
    away(at.s);
    let a = 0, b = 0, t = 0;
    let skated = false;
    until(at.sim, 60, () => b, () => { skated ||= at.s.enemies.some(e => e.trick === 'skate'); t++; const top = Math.max(0, ...at.s.enemies.map(e => e.d)); if (!a && top > at.r.d) a = t; if (top > at.r.d + 30) b = t; });
    return { t: b - a, skated };
  };
  const plain = time(false), slid = time(true);
  assert.ok(slid.t < plain.t * 0.9, slid.t + ' against ' + plain.t);
  assert.ok(slid.skated && !plain.skated);
  // He stands in the road on the ice: they go by.
  const at = frozen({ ants: 40 }), { sim, s, r } = at, mid = metre(at, r.d + 3);
  away(s);
  until(sim, 40, () => r.n >= 3);
  s.hero.x = mid.x; s.hero.z = mid.z;
  let most = 0;
  until(sim, 4, undefined, () => { most = Math.max(most, sim.hold?.n ?? 0); });
  assert.equal(most, 0);
  // When the last has come off it and the slide is over they run as they always did.
  away(s);
  until(sim, 60, () => !r.n && s.enemies.length > 0 && !s.enemies.some(e => e.trick));
  assert.ok(!s.enemies.some(e => e.trick === 'skate'));
});

test('6.0.0 살얼음: it goes under him when he stands on it, and he splashes about for a moment', () => {
  const at = frozen({ cracks: 2, add: [LAY.one('badger', 'N', 1)] }), { sim, s, r } = at, mid = metre(at, r.d + 4.5);
  s.hero.x = mid.x; s.hero.z = mid.z;
  s.wild.ball = [{ id: 1, state: 'roll', x: r.x, z: r.z, kicks: 1, r: 1, rolled: 0, yaw: 0, skin: 'snow' }];   // (only what rolls breaks it without him)
  const seen = until(sim, 2, () => r.open), broke = seen.find(e => e.type === 'iceBreak');
  assert.ok(broke.hero);
  const x = s.hero.x, z = s.hero.z;
  sim.setMove(0, 1);
  until(sim, R.hero - 0.2);
  assert.ok(Math.hypot(s.hero.x - x, s.hero.z - z) < 1e-6, 'in the water');
  until(sim, 0.6);
  assert.ok(Math.hypot(s.hero.x - x, s.hero.z - z) > 0.5, 'and out');
});

test('6.0.0 살얼음: a ball carried over it is as heavy as a badger', () => {
  const { sim } = stageFor('ice', { others: ['ball'], spots: [{ thing: 'ice', path: 'N', d: 15.5, waves: [1], cracks: 1 }], add: [LAY.ball('N', 1.5)] });
  const seen = until(sim, 40).filter(e => e.type === 'iceCrack');
  assert.deepEqual([seen[0]?.by, seen[0]?.n], ['ball', 2]);
});

test('6.0.0 살얼음: the same run twice is the same to the last number', () => {
  const play = () => { const at = frozen({ ants: 50, cracks: 1 }); over(at); until(at.sim, 10); back(at); until(at.sim, 8); return JSON.stringify([at.r, at.s.enemies.map(e => [e.id, e.x, e.z, e.hp, e.trick])]); };
  assert.equal(play(), play());
});
