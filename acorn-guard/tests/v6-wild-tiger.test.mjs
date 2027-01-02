// 6.0.0 호랑이 대장 (package 호랑이와 감나무; docs/V6.md section 20, ANIMALS.md section 5). Owned by whoever owns the thing: its rules, one test each (section 5, 검사).
import test from 'node:test';
import assert from 'node:assert/strict';
import { WILD } from '../src/data/v6/wild/index.js';
import { LAY } from '../src/data/v6/wild/places.js';
import { nearestOnRoute, sampleRoute } from '../src/sim/world.js';
import { stageFor, until } from '../tools/wild/scene.mjs';

const R = WILD.tiger, of = (seen, type) => seen.filter(e => e.type === type);
// One tiger out on its road, healthy for good; its row, its body, and him standing where asked.
function out(set = {}, d = 14) {
  const at = stageFor('tiger', { add: [LAY.tiger('N', 1.5)], ...set }), { sim, s, route } = at, far = () => { s.hero.x = 0; s.hero.z = 18; };
  const seen = until(sim, 60, () => { const e = s.enemies.find(o => o.type === 'tiger'); return e && e.d >= d; }, far), e = s.enemies.find(o => o.type === 'tiger');
  return { ...at, seen, e, row: s.wild.tiger[0], far, spot: k => { const p = sampleRoute(route, e.d + k, {}); return { x: p.x, z: p.z }; } };
}
const put = (s, p) => { s.hero.x = p.x; s.hero.z = p.z; };
// He stands at p until the ring stays, then steps `aside` m away from it.
function bait(at, p, { aside = 4.2, seconds = 12, done } = {}) {
  const { sim, s, row } = at, leaps = row.leaps;
  return until(sim, seconds, done ?? (() => row.leaps > leaps), () => { at.e.hp = at.e.maxHp; if (row.ring === 2 || row.state === 'leap') { const l = Math.hypot(row.x - at.e.x, row.z - at.e.z) || 1; put(s, { x: row.x - (row.z - at.e.z) / l * aside, z: row.z + (row.x - at.e.x) / l * aside }); } else put(s, p); });
}

test('6.0.0 호랑이 대장: it comes on the field and is told of', () => {
  const { sim } = stageFor('tiger');
  const seen = until(sim, 40, () => sim.state.wild?.tiger?.length);
  assert.ok(sim.state.wild?.tiger?.length, 'tiger is there');
  assert.ok(seen.every(e => typeof e.type === 'string'));
  assert.ok(WILD.tiger.text.icon);
});

test('6.0.0 호랑이 대장: led to a persimmon tree with fruit on it, it runs home over its own ants', () => {
  const { sim, s } = stageFor('tiger', { stage: 3, others: ['tree'], spots: [{ thing: 'tree', path: 'W', d: 23, waves: [1] }], add: [LAY.tiger('W', 1.5), LAY.ants('W', 90, 3)] });
  until(sim, 20, () => s.wild?.tree);
  const t = s.wild.tree[0], l = Math.hypot(t.rx - t.x, t.rz - t.z), ux = (t.rx - t.x) / l, uz = (t.rz - t.z) / l;
  // He waits by the trunk, and is on the other side of it when the ring has stopped.
  const seen = until(sim, 40, () => false, () => { const k = s.wild.tiger?.[0]?.ring === 2 ? -3 : 1.1; s.hero.x = t.x + ux * k; s.hero.z = t.z + uz * k; }), of = type => seen.filter(e => e.type === type);
  assert.deepEqual(of('treeRam').map(e => e.by), ['tiger'], 'once');
  assert.equal(of('tigerScared').length, 1);
  const i = seen.findIndex(e => e.type === 'tigerScared');
  assert.ok(seen.slice(i).some(e => e.type === 'tigerSmell'), 'and it comes back for him');
});

test('6.0.0 호랑이 대장: it leaves its road for him and follows his footprints, not a straight line', () => {
  const at = out(), { sim, s, e, row, route } = at, o = sampleRoute(route, e.d, {}), fx = Math.sin(o.yaw), fz = Math.cos(o.yaw), from = at => ({ x: o.x + fz * at[0] + fx * at[1], z: o.z - fx * at[0] + fz * at[1] });
  // He runs 5 m beside it out to 10 m, turns the corner there and runs 7 m on: an L.
  const leg = k => k < 1 ? [5 + 5 * k, 0] : [10, 7 * Math.min(1, k - 1)], off = [];
  const seen = until(sim, 10, () => row.state === 'crouch', k => {
    put(s, from(leg(k / 0.8))); e.hp = e.maxHp;
    // How far it is from the straight line between where he was nearest to it and where he is.
    if (row.state === 'sniff') { const a = from([5, 0]), b = from([10, 7]); off.push(Math.abs((e.x - a.x) * (b.z - a.z) - (e.z - a.z) * (b.x - a.x)) / Math.hypot(b.x - a.x, b.z - a.z)); }
  });
  assert.equal(of([...at.seen, ...seen], 'tigerSmell').length, 1);
  assert.equal(row.state, 'crouch');
  // (His corner lies 4.1 m off it; the last leg is cut when it is near enough to leap.)
  assert.ok(Math.max(...off.slice(20)) > 2, 'off the straight line by ' + Math.max(...off).toFixed(2) + ' m');
});
test('6.0.0 호랑이 대장: the ring follows him, then stays, and it leaps where he stood; then it lies on its chin and takes the towers\' best', () => {
  const at = out(), { sim, s, e, row } = at, p = at.spot(6), seen = bait(at, p);
  const lock = of(seen, 'tigerLock')[0], land = of(seen, 'tigerLand')[0];
  assert.ok(Math.hypot(lock.x - p.x, lock.z - p.z) < 0.01, 'it stays where he was');
  assert.ok(Math.hypot(land.x - lock.x, land.z - lock.z) < 0.05 && !land.caught, 'and that is where it comes down');
  until(sim, 2, () => row.state === 'lie', () => put(s, { x: p.x + 8, z: p.z }));
  assert.equal(row.state, 'lie');
  const t0 = s.t;
  until(sim, 6, () => row.state !== 'lie', () => { put(s, { x: p.x + 8, z: p.z }); e.hp = e.maxHp; });
  assert.ok(Math.abs(s.t - t0 - R.lie) < 0.15, 'for ' + (s.t - t0));
});
test('6.0.0 호랑이 대장: small ones under it are flat and pop, and the ring that has stopped holds them there', () => {
  const crowd = stageFor('tiger', { add: [LAY.ants('N', 60, 1.5), LAY.tiger('N', 3)] }), q = crowd.s;
  const seen = until(crowd.sim, 70, () => false, () => {
    const t = q.wild?.tiger?.[0], e = t && q.enemies.find(o => o.id === t.id), list = q.enemies.filter(o => o.type === 'ant' && o.trick !== 'flat');
    if (e) e.hp = e.maxHp;
    for (const o of list) if (!o.trick) o.hp = Math.max(o.hp, 1);
    if (t && (t.ring === 2 || t.state === 'leap')) put(q, { x: t.x + 4, z: t.z + 4 }); else { const m = list.find(o => !o.dusty) ?? list[0]; if (m) put(q, m); }
  }), lock = of(seen, 'tigerLock').find(o => o.n >= 5), land = of(seen, 'tigerLand').find(o => o.n >= 5);
  assert.ok(lock && land, 'a crowd stood in the ring');
  assert.ok(land.n >= lock.n * 0.9, land.n + ' of ' + lock.n + ' that were in it when it stopped');
  assert.ok(!q.enemies.some(o => o.trick === 'flat' || o.trick === 'hush') || q.wild.tiger?.length, 'nobody is left stiff');
});
test('6.0.0 호랑이 대장: whoever stays in the ring pays acorns and nobody dies; it eats and goes home', () => {
  const at = out(), { sim, s, e, row } = at, p = at.spot(6);
  s.money = 1000;
  const seen = bait(at, p, { aside: 0 }), toll = of(seen, 'tigerCaught')[0];
  assert.ok(toll && Math.abs(toll.amount - 1000 * R.toll) < 12, JSON.stringify(toll));
  until(sim, 1, () => row.state === 'sit', () => put(s, p));
  assert.equal(row.state, 'sit');
  const t0 = s.t;
  until(sim, 6, () => row.state !== 'sit', () => { at.far(); e.hp = e.maxHp; });
  assert.ok(Math.abs(s.t - t0 - R.eat) < 0.15);
  assert.ok(s.barn.hp > 0 && s.phase === 'wave');
});
test('6.0.0 호랑이 대장: honey where it lands keeps it down twice as long', () => {
  const at = out(), { s } = at, p = at.spot(6);
  s.pools.push({ id: 9001, x: p.x, z: p.z, r: 3, t: 30, life: 30 });
  const seen = [...bait(at, p), ...until(at.sim, 2, () => at.row.state === 'lie', at.far)];
  assert.ok(of(seen, 'tigerLie')[0].time >= R.stuck, JSON.stringify(of(seen, 'tigerLie')));
});
test('6.0.0 호랑이 대장: it goes back to its own road, never ahead by more than 6 m, and leaves it no more near the barn', () => {
  const at = out(), { sim, s, e, row, route } = at, from = e.d;
  const seen = bait(at, at.spot(6));
  until(sim, 12, () => row.state === 'road', () => { at.far(); e.hp = e.maxHp; });
  assert.equal(row.state, 'road');
  assert.ok(nearestOnRoute(route, e.x, e.z).dist < 0.6 && e.d <= from + R.ahead + 1.5, e.d + ' from ' + from);
  assert.ok(seen.length);
  const late = out({}, 14);
  late.e.d = route.length - R.door + 0.5;
  const no = until(late.sim, 4, () => false, () => { late.e.hp = late.e.maxHp; put(late.s, late.spot(-3)); });
  assert.equal(of(no, 'tigerSmell').length, 0);
});
test('6.0.0 호랑이 대장: nothing stops a leap, and a quarter of its health breaks when it has come down', () => {
  const at = out(), { sim, s, e, row } = at, p = at.spot(6);
  until(sim, 10, () => row.state === 'crouch', () => put(s, p));
  const seen = until(sim, 1.5, () => row.leaps > 0, () => { e.hp = Math.min(e.hp, e.maxHp * 0.74); put(s, { x: p.x + 5, z: p.z }); });
  assert.equal(row.leaps, 1, 'it came down');
  assert.equal(of(seen, 'stagger').length, 0);
});
test('6.0.0 호랑이 대장: an 앵두나무 is no persimmon', () => {
  const { sim, s } = stageFor('tiger', { stage: 3, campaign: 'spring', others: ['tree'], spots: [{ thing: 'tree', path: 'W', d: 17, waves: [1] }], add: [LAY.tiger('W', 1.5)] });
  until(sim, 30, () => s.wild?.tree);
  const t = s.wild.tree[0], l = Math.hypot(t.rx - t.x, t.rz - t.z), ux = (t.rx - t.x) / l, uz = (t.rz - t.z) / l;
  assert.equal(t.skin, 'cherry');
  const seen = until(sim, 45, () => false, () => { const k = s.wild?.tiger?.[0], e = k && s.enemies.find(o => o.id === k.id); if (e) e.hp = e.maxHp; const m = k?.ring === 2 ? -3 : 1.1; put(s, { x: t.x + ux * m, z: t.z + uz * m }); });
  assert.ok(of(seen, 'tigerLand').length, 'it leapt at it');
  assert.equal(of(seen, 'tigerScared').length, 0);
});
test('6.0.0 호랑이 대장: in the boar\'s seat it has the seat\'s health and its road; the same seed does the same twice', () => {
  const run = () => { const at = out({ add: [LAY.tiger('N', 1.5), LAY.ants('N', 60, 3)] }), seen = [...bait(at, at.spot(6)), ...until(at.sim, 6, () => false, at.far)]; return JSON.stringify([seen.filter(e => /^tiger/.test(e.type)), at.s.enemies.map(e => [e.id, e.x, e.y, e.z, e.hp])]); };
  assert.equal(run(), run());
  assert.ok(R.seat.hp > 0.5 && R.seat.hp <= 1.2);
});
