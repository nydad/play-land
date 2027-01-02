// 6.0.0 판자 든 들쥐 떼 (package 떼; docs/V6.md section 20, ANIMALS.md section 2). Owned by whoever owns the thing: its rules, one test each (section 2, 검사).
import test from 'node:test';
import assert from 'node:assert/strict';
import { WILD } from '../src/data/v6/wild/index.js';
import { LAY } from '../src/data/v6/wild/places.js';
import { nearestOnRoute, sampleRoute } from '../src/sim/world.js';
import { stageFor, until } from '../tools/wild/scene.mjs';
import { plank } from '../src/sim/wild/plank.js';

test('6.0.0 판자 든 들쥐 떼: it comes on the field and is told of', () => {
  const { sim } = stageFor('plank');
  const seen = until(sim, 40, () => sim.state.wild?.plank?.length);
  assert.ok(sim.state.wild?.plank?.length, 'plank is there');
  assert.ok(seen.every(e => typeof e.type === 'string'));
  assert.ok(WILD.plank.text.icon);
});

test('6.0.0 판자 든 들쥐 떼: a ball kicked into their backs sends the chain down the road', () => {
  const { sim, s, route } = stageFor('plank', { others: ['ball'], add: [LAY.planks('N', 1.5), LAY.ball('N', 9)], rule: { push: { r: 0, v: 99 } } }), run = sec => until(sim, sec);
  // (He can not push one himself here. Once the dust is gone from the ball.)
  until(sim, 40, () => s.wild?.ball?.[0]?.crew >= 12 && !s.enemies.some(e => e.trick === 'carry' && e.dusty));
  const b = s.wild.ball[0];
  for (const e of s.enemies) if (e.trick === 'carry') e.stunned = 9;
  until(sim, 2, () => b.state === 'lying');
  assert.equal(b.state, 'lying', 'its crew is down'); assert.ok(b.d < s.wild.plank[0].back.d, 'and it is behind the file');
  Object.assign(s.hero, sampleRoute(route, b.d - 2.5, {}));
  const seen = until(sim, 2, () => b.state === 'roll', () => { const n = Math.hypot(b.x - s.hero.x, b.z - s.hero.z) || 1; sim.setMove((b.x - s.hero.x) / n, (b.z - s.hero.z) / n); });
  sim.setMove(0, 0); seen.push(...run(4));
  assert.ok(seen.some(e => e.type === 'ballKick' && !e.up), 'the way he ran');
  assert.ok(seen.some(e => e.type === 'plankPush' && e.by === 'ball' && e.dir === 1));
  assert.ok(Math.max(...seen.filter(e => e.type === 'plankEnd').map(e => e.n)) >= 12, 'more than the ball itself has touched: ' + seen.filter(e => e.type === 'plankEnd').map(e => e.n));
});

// ---- a file on the open road, nobody shooting, and he can be put where a case wants him ----
const P = WILD.plank;
function marching(rule = {}) {
  const at = stageFor('plank', { rule, add: [LAY.planks('N', 1.5)] }), { sim, s } = at;
  Object.assign(s.hero, { x: 20, z: 20 });
  until(sim, 40, () => s.wild?.plank?.[0]?.out && !s.enemies.some(e => e.trick === 'plank' && e.dusty), () => { s.towers.length = 0; });
  s.towers.length = 0;
  // (Out of the dust they are a heap; the file draws itself out as it walks.)
  until(sim, 15);
  return { ...at, r: s.wild.plank[0], file: () => s.enemies.filter(e => e.hp > 0 && e.trick).sort((a, b) => b.d - a.d || a.id - b.id) };
}
// He runs at `yaw` from `back` m before the body.
const push = ({ sim, s }, e, dir, sec = 4) => {
  const yaw = e.yaw + (dir > 0 ? 0 : Math.PI);
  Object.assign(s.hero, { x: e.x - 2 * Math.sin(yaw), z: e.z - 2 * Math.cos(yaw) });
  const seen = until(sim, 0.5, () => s.wild.plank[0]?.chain, () => sim.setMove(Math.sin(yaw), Math.cos(yaw)));
  sim.setMove(0, 0);
  // (And off the road again.)
  return [...seen, ...until(sim, sec, () => false, () => Object.assign(s.hero, { x: 20, z: 20 }))];
};
const of = (list, type) => list.filter(e => e.type === type);

test('판자 든 들쥐 떼: two abreast behind their boards, each at its distance', () => {
  const at = marching(), f = at.file();
  assert.ok(f.length >= 55 && at.r.n === f.length, f.length + ' boards');
  for (let i = 4; i + 2 < 40; i += 2) assert.ok(Math.abs(f[i].d - f[i + 2].d - P.gap) < 0.15, 'gap ' + (f[i].d - f[i + 2].d));
  assert.ok(at.r.back.d < at.r.d - 12, 'a long file');
});

test('판자 든 들쥐 떼: a board takes what comes from in front, nothing from behind, and venom goes round it', () => {
  const e = { x: 0, z: 0, yaw: 0, trick: 'plank' }, m = { w: { bare: false, open: 0 } }, by = new Map([[1, { x: 0, z: 5 }], [2, { x: 0, z: -5 }], [3, { x: 5, z: 0 }]]);
  const c = { tick: 9, v6: { wild: { plank: P } }, towerById: by, s: { hero: { x: 0, z: 2 } } }, take = (owner, kind = 'shot') => plank.take(c, e, m, { owner, by: kind });
  assert.deepEqual([take(1), take(2), take(3), take('hero')], [P.guard, 1, P.guard, P.guard], 'front, back, side, his own hand');
  assert.deepEqual([take(1, 'dot'), take(1, 'fire')], [1, 1]);
  e.trick = 'under'; assert.deepEqual([take(1), take(2), take(2, 'dot')], [P.guard, P.guard, 1], 'the board lies on him');
  e.trick = 'bare'; m.w = { bare: true, open: 99 }; assert.equal(take(1), P.open2); m.w.open = 0; assert.equal(take(1), 1, 'and he never gets another board');
});

test('판자 든 들쥐 떼: the last one is pushed and the chain runs down the whole file, in order, faster and faster; the far end goes up like corks', () => {
  const at = marching(), f = at.file(), last = f.at(-1), n = f.length, seen = push(at, last, 1), falls = of(seen, 'plankFall'), end = of(seen, 'plankEnd')[0];
  assert.equal(of(seen, 'plankPush')[0].dir, 1);
  assert.ok(end.n >= n - 3, `${end.n} of ${n}`); assert.deepEqual(falls.slice(0, end.n).map(e => e.k), Array.from({ length: end.n }, (_, i) => i + 1));
  assert.ok(falls.filter(e => e.k <= 15).every(e => !e.felled) && falls.filter(e => e.k >= 24 && e.k <= end.n).every(e => e.felled), 'the first live, the far end does not');
  assert.ok(end.felled >= 25 && end.felled < n, 'felled ' + end.felled);
});

test('판자 든 들쥐 떼: a gap stops it', () => {
  const at = marching(), f = at.file(), gone = new Set(f.slice(10, 44).map(e => e.id));
  for (const e of at.s.enemies) if (gone.has(e.id)) e.hp = 0;
  const seen = push(at, f.at(-1), 1), end = of(seen, 'plankEnd')[0];
  assert.ok(end.n <= f.length - 44 && end.n >= 10, 'stopped at the gap: ' + end.n);
});

test('판자 든 들쥐 떼: from in front they fall under their boards, lose nothing, get up braced, and the second time nothing moves', () => {
  const at = marching(), first = at.file()[0], ready = at.r.ready, hp = at.file().reduce((n, e) => n + e.hp, 0), seen = push(at, first, -1, 3.2), end = of(seen, 'plankEnd')[0];
  assert.equal(of(seen, 'plankPush')[0].dir, -1);
  assert.ok(end.n >= 50 && end.felled === 0); assert.ok(at.file().some(e => e.trick === 'under')); assert.deepEqual([ready, at.r.ready], [true, false], 'nobody is asked to push who lies');
  assert.ok(at.file().reduce((n, e) => n + e.hp, 0) > hp * 0.97, 'nobody is hurt by it');
  Object.assign(at.s.hero, { x: 20, z: 20 });
  until(at.sim, 4, () => at.file().every(e => e.trick === 'brace'));
  assert.ok(at.file().every(e => e.trick === 'brace'));
  const again = push(at, at.file()[0], -1, 0.3);
  assert.equal(of(again, 'plankPush').length, 0); assert.ok(of(again, 'plankBrace').length >= 1);
});

test('판자 든 들쥐 떼: he runs back along them from the head to the tail and brushes past every board: nothing goes over, and behind them the push is still his', () => {
  for (const side of [0.9, 0.3, -0.3]) {
    const at = marching(), { sim, s, r, route } = at, beside = d => { const o = sampleRoute(route, d, {}); return { x: o.x + side * Math.cos(o.yaw), z: o.z - side * Math.sin(o.yaw) }; };
    let d = r.d - 2.5;
    Object.assign(s.hero, beside(d));
    const to = r.back.d - 1.5, seen = until(sim, 6, () => d < to, () => { d = nearestOnRoute(route, s.hero.x, s.hero.z).at; const p = beside(d - 1.2), n = Math.hypot(p.x - s.hero.x, p.z - s.hero.z) || 1; sim.setMove((p.x - s.hero.x) / n, (p.z - s.hero.z) / n); });
    sim.setMove(0, 0);
    assert.ok(d < to, 'he got there'); assert.deepEqual(of(seen, 'plankPush'), [], 'no push at ' + side); assert.equal(of(seen, 'plankBrace').length, 0);
    assert.ok(at.file().every(e => e.trick === 'plank'));
    assert.ok(of(push(at, at.file().at(-1), 1), 'plankEnd')[0].n >= 50);
  }
});

test('판자 든 들쥐 떼: they come out of one cloud closed up, and from the moment the hint stands behind them a push runs down the file', () => {
  const at = stageFor('plank', { add: [LAY.planks('N', 1.5)] }), { sim, s } = at, away = () => { s.towers.length = 0; Object.assign(s.hero, { x: 20, z: 20 }); };
  const seen = until(sim, 40, () => s.wild?.plank?.[0]?.ready, () => { away(); assert.ok(!s.wild?.plank?.[0]?.ready || !s.enemies.some(e => e.dusty)); });
  assert.equal(of(seen, 'dustOpen').length, 1); assert.ok(s.wild.plank[0].out && !s.enemies.some(e => e.trick === 'plank' && e.dusty));
  const file = s.enemies.filter(e => e.trick === 'plank').sort((a, b) => a.d - b.d), end = of(push({ sim, s }, file[0], 1), 'plankEnd')[0];
  assert.ok(end.n >= 55 && end.dir === 1, 'over at once: ' + end.n);
  // With a hole in it the hint goes: a push would end there.
  const two = marching(), f = two.file();
  for (const e of f.slice(20, 50)) e.hp = 0;
  until(two.sim, 0.3, () => false, away); assert.equal(two.r.ready, false);
});

test('판자 든 들쥐 떼: shoulder to shoulder: what shoves single animals back takes nobody out of the file, and the towers of a real board do not tear it', () => {
  const at = stageFor('plank', { stage: 2, add: [LAY.planks('N', 1.5)] }), { sim, s } = at, away = () => Object.assign(s.hero, { x: 30, z: 30 }), knocked = [];
  assert.ok(s.towers.length >= 2, 'somebody shoots');
  until(sim, 40, () => s.wild?.plank?.[0]?.ready, away);
  let n = 0, whole = 0;
  for (const e of until(sim, 6, () => false, () => { away(); n++; whole += s.wild.plank[0]?.ready ? 1 : 0; })) if (e.type === 'knock' && s.enemies.find(b => b.id === e.id)?.trick === 'plank') knocked.push(e);
  assert.deepEqual(knocked, []); assert.ok(whole > 0.9 * n, `${whole} of ${n}`);
});

test('판자 든 들쥐 떼: off, a run knows nothing of them', () => {
  const { sim, s } = stageFor('plank', { rule: { on: false }, quiet: false });
  until(sim, 12);
  assert.ok(!s.wild?.plank?.length && !s.enemies.some(e => e.trick === 'plank'));
});
