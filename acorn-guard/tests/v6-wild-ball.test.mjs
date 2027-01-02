// 6.0.0 호박 멘 개미 떼 (package 떼; docs/V6.md section 20.2, ANIMALS.md section 1): its rules, one test each, and the cheats somebody will try.
import test from 'node:test';
import assert from 'node:assert/strict';
import { V6 } from '../src/data/v6/index.js';
import { WILD } from '../src/data/v6/wild/index.js';
import { LAY } from '../src/data/v6/wild/places.js';
import { sampleRoute } from '../src/sim/world.js';
import { makeWildGeometry } from '../src/art/wild/index.js';
import { stageFor, until } from '../tools/wild/scene.mjs';

const R = WILD.ball;
// A ball on its way with the dust gone and its whole crew on their feet: { sim, s, route, b (its row) }. tough: nobody of the crowd falls by himself (a test of the
// carriers only), and no tower shoots.
function marching(more = {}) {
  const at = stageFor('ball', { ...more, rule: { ...more.rule } });
  at.s.towers.length = 0;
  until(at.sim, 40, () => at.s.wild?.ball?.[0]?.crew === R.crew && !at.s.enemies.some(e => e.trick === 'carry' && e.dusty), () => Object.assign(at.s.hero, { x: 30, z: 30 }));
  const b = at.s.wild.ball[0];
  assert.equal(b.crew, R.crew); assert.equal(b.state, 'carried');
  return { ...at, b, crowd: () => at.s.enemies.filter(e => e.type === 'ant' && e.hp > 0), crew: () => at.s.enemies.filter(e => e.trick === 'carry') };
}
const away = s => Object.assign(s.hero, { x: 30, z: 30 });
// He stands `far` m from the ball (down the road of it, or up: -1) and runs at it until it rolls.
function run(at, far, side = 1) {
  const { sim, s, route, b } = at;
  Object.assign(s.hero, sampleRoute(route, b.d + side * far, {}));
  const seen = until(sim, 2, () => b.state !== 'lying' && b.state !== 'wobble', () => { const n = Math.hypot(b.x - s.hero.x, b.z - s.hero.z) || 1; sim.setMove((b.x - s.hero.x) / n, (b.z - s.hero.z) / n); });
  sim.setMove(0, 0);
  return seen;
}
const topple = at => { for (const e of at.crew()) e.stunned = 1.2; return until(at.sim, 1, () => at.b.state === 'lying', () => away(at.s)); };
const wobble = at => until(at.sim, 6, () => at.b.state === 'wobble', () => away(at.s));
const of = (seen, type) => seen.filter(e => e.type === type);

test('호박 멘 개미 떼: sixteen carry it, the rest walk packed behind it, and it goes on without anybody in its way', () => {
  const at = marching(), d = at.b.d;
  until(at.sim, 2, () => false, () => away(at.s));
  assert.ok(at.b.d > d + 1, 'it goes on');
  const behind = at.crowd().filter(e => e.trick !== 'carry' && !e.dusty);
  assert.ok(behind.length > 30 && behind.every(e => e.d < at.b.d), 'nobody walks before it');
  for (const e of at.crew()) assert.ok(Math.hypot(e.x - at.b.x, e.z - at.b.z) < 1.8, 'they are under it');
});

test('호박 멘 개미 떼: a free place is taken from behind, eight of them empty at once and it falls, ten the next time', () => {
  const at = marching();
  for (const e of at.crew().slice(0, R.drop - 1)) e.hp = 0;
  let seen = until(at.sim, 4, () => false, () => away(at.s));
  assert.equal(of(seen, 'ballDrop').length, 0, 'seven is not enough'); assert.ok(at.b.crew >= R.crew - 1, 'and they are replaced: ' + at.b.crew);
  for (const e of at.crew().slice(0, R.drop)) e.hp = 0;
  seen = until(at.sim, 0.5, () => false, () => away(at.s));
  assert.deepEqual(of(seen, 'ballDrop').map(e => e.by), ['crew']);
  seen = until(at.sim, 8, () => at.b.state === 'carried', () => away(at.s));
  assert.ok(of(seen, 'ballLift').length && of(seen, 'ballUp').length, 'they lift it again');
  until(at.sim, 6, () => at.b.crew === R.crew, () => away(at.s));
  for (const e of at.crew().slice(0, R.drop + R.more - 1)) e.hp = 0;
  assert.equal(of(until(at.sim, 0.1), 'ballDrop').length, 0, 'the second time they hold on longer');
});

test('호박 멘 개미 떼: a plain kick goes the way he ran, hits so many and gets stuck in them', () => {
  const at = marching();
  topple(at);
  const d = at.b.d, seen = [...run(at, 2.4), ...until(at.sim, 4, () => at.b.state !== 'roll', () => away(at.s))];
  const kick = of(seen, 'ballKick'), stop = of(seen, 'ballStop');
  assert.ok(kick.length === 1 && kick[0].up && !kick[0].great, 'from the barn\'s side it goes back up the road');
  assert.ok(stop[0].n > 15 && stop[0].n <= R.roll.most, 'hits ' + stop[0].n); assert.ok(at.b.d < d - 2, 'and it lies further up');
  // From behind it goes down the road instead.
  const two = marching(); topple(two);
  assert.equal(of(run(two, 2.4, -1), 'ballKick')[0].up, false);
});

test('호박 멘 개미 떼: kicked while it wobbles it goes through all of them, crew and all', () => {
  const at = marching();
  topple(at); wobble(at);
  const all = at.crowd(), n = all.length, seen = [...run(at, 2), ...until(at.sim, 5, () => at.b.state !== 'roll', () => away(at.s))], left = all.filter(e => e.hp > 0).length;
  assert.equal(of(seen, 'ballKick')[0].great, true);
  assert.ok(of(seen, 'ballStop')[0].n > R.roll.most, 'more than a plain one can: ' + of(seen, 'ballStop')[0].n);
  assert.ok(left < n * 0.45, `${left} of ${n} are left`);
});

test('호박 멘 개미 떼: kicked against the burrow it comes back out of it', () => {
  const at = marching(); topple(at);
  for (const e of at.crowd()) e.hp = 0;
  const seen = [...run(at, 2.4)];
  assert.equal(at.b.state, 'roll');
  // (The road before it is short: 27 m and a great one.)
  seen.push(...until(at.sim, 6, () => at.b.state !== 'roll', () => away(at.s)));
  while (at.s.wild.ball.length && at.b.d > 3 && at.b.kicks < R.kicks) { seen.push(...run(at, 2.4), ...until(at.sim, 6, () => at.b.state !== 'roll', () => away(at.s))); }
  assert.equal(of(seen, 'ballBounce').length, 1); assert.ok(at.b.d > 2, 'and it lies on the road: ' + at.b.d);
});

test('호박 멘 개미 떼: a hair before the ring is shut is the great one too, and it shakes acorns out of it', () => {
  for (const [lift, great] of [[0.8, false], [R.early, true]]) {
    const at = marching();
    topple(at); until(at.sim, 6, () => at.b.lift >= lift, () => away(at.s));
    assert.equal(at.b.state, 'lying');
    Object.assign(at.s.hero, sampleRoute(at.route, at.b.d + 1.3, {}), { yaw: at.b.yaw + Math.PI, speed: 7 });
    const seen = [...until(at.sim, 0.1, () => at.b.state === 'roll', () => at.sim.setMove(-Math.sin(at.b.yaw), -Math.cos(at.b.yaw))), ...until(at.sim, 5, () => at.b.state !== 'roll', () => away(at.s))];
    assert.equal(of(seen, 'ballKick')[0].great, great, 'at ' + lift);
    assert.equal(of(seen, 'ballStop')[0].prize, great ? R.prize.base + R.prize.stage * at.s.chapter : undefined);
  }
});

test('호박 멘 개미 떼: whoever runs past a lying ball does not kick it', () => {
  for (const side of [1.25, -1.35]) {
    const at = marching(), { sim, s, b } = at; topple(at);
    const o = sampleRoute(at.route, b.d + 3, {}), dx = -Math.sin(b.yaw), dz = -Math.cos(b.yaw);
    Object.assign(s.hero, { x: o.x + side * Math.cos(o.yaw), z: o.z - side * Math.sin(o.yaw) });
    const seen = until(sim, 1.2, () => (s.hero.x - b.x) * dx + (s.hero.z - b.z) * dz > 2, () => sim.setMove(dx, dz));
    assert.equal(of(seen, 'ballKick').length, 0, 'beside it by ' + side);
  }
});

test('호박 멘 개미 떼: from stage 5 on it does not fall for shots alone while they still have hands for it, and toppled they drop it as ever', () => {
  const at = marching({ stage: 5 }), crew = at.crew();
  for (const e of crew.slice(0, R.drop + 1)) e.hp = 0;
  assert.equal(of(until(at.sim, 1, () => false, () => away(at.s)), 'ballDrop').length, 0, 'they hold on');
  until(at.sim, 4, () => at.b.crew === R.crew, () => away(at.s));
  assert.deepEqual(of(topple(at), 'ballDrop').map(e => e.by), ['topple']);
});

test('호박 멘 개미 떼: frozen they stand there with it on their heads; too few to lift it, they leave it lying and walk on', () => {
  const at = marching(), d = at.b.d;
  for (const e of at.crew()) e.frozen = 1;
  const seen = until(at.sim, 0.8, () => false, () => away(at.s));
  assert.equal(of(seen, 'ballDrop').length, 0); assert.ok(at.b.state === 'carried' && at.b.d < d + 0.2, 'and it does not go on without them');
  topple(at);
  const left = at.crowd().sort((a, b) => b.d - a.d).slice(0, R.lift - 1);
  for (const e of at.crowd()) if (!left.includes(e)) e.hp = 0;
  until(at.sim, 20, () => left.every(e => e.hp <= 0 || e.d > at.b.d + 2), () => away(at.s));
  assert.ok(left.every(e => e.hp <= 0 || e.d > at.b.d + 2), 'nobody waits behind it for ever: ' + left.map(e => e.d.toFixed(0)) + ' ball ' + at.b.d.toFixed(0));
});

test('호박 멘 개미 떼: shot down at the burrow before they were all there, they leave it lying', () => {
  const at = stageFor('ball'), { sim, s } = at;
  s.towers.length = 0;
  const seen = until(sim, 45, () => s.wild?.ball && !s.wild.ball.length, () => { away(s); for (const e of s.enemies) if (e.type === 'ant') e.hp = 0; });
  assert.ok(of(seen, 'ballRot').length === 1 || s.phase !== 'wave', 'and it rolls into the grass');
});

test('호박 멘 개미 떼: too late, and it is up again; standing beside it is no kick', () => {
  const at = marching();
  topple(at); wobble(at);
  Object.assign(at.s.hero, { x: at.b.x + 1, z: at.b.z });
  const seen = until(at.sim, 2, () => at.b.state === 'carried');
  assert.equal(of(seen, 'ballKick').length, 0); assert.ok(of(seen, 'ballUp').length);
});

test('호박 멘 개미 떼: at his own door it bounces off; at the door on their shoulders it opens it', () => {
  const two = marching(), g = two.route.length, seen = until(two.sim, 100, () => !two.s.wild?.ball?.length, () => away(two.s)), ram = of(seen, 'ballRam');
  assert.ok(ram.length === 1 && ram[0].time === R.ram, 'it opens the door');
  const bites = until(two.sim, R.ram - 0.1, () => false, () => away(two.s));
  assert.ok(of(bites, 'leak').length > 20 && !of(bites, 'doorStart').length, 'whoever comes bites at once: ' + of(bites, 'leak').length);
  const far = marching();
  until(far.sim, 100, () => far.b.d > g - 9, () => away(far.s)); topple(far);
  const back = [...run(far, 2.4, -1), ...until(far.sim, 5, () => far.b.state !== 'roll', () => away(far.s))];
  assert.equal(of(back, 'ballBounce').length, 1); assert.ok(far.b.d < g - 3, 'it does not stay there');
});

test('호박 멘 개미 떼: three kicks and it is burst; left alone it rolls into the grass', () => {
  const at = marching();
  topple(at);
  const seen = [];
  for (let i = 0; i < 3; i++) { seen.push(...run(at, 2.2), ...until(at.sim, 6, () => at.b.state !== 'roll', () => away(at.s))); for (const e of at.crowd()) e.stunned = 3; }
  assert.equal(of(seen, 'ballKick').length, 3); assert.equal(of(seen, 'ballBurst').length, 1); assert.equal(at.s.wild.ball.length, 0);
  const two = marching(); topple(two);
  for (const e of two.crowd()) e.hp = 0;
  const rot = until(two.sim, R.rot + 2, () => !two.s.wild?.ball?.length, () => away(two.s));
  assert.ok(of(rot, 'ballRot').length === 1 || two.s.phase !== 'wave', 'nobody keeps it as a wall');
});

test('호박 멘 개미 떼: he stands in their way, they pack up against him, he steps aside in time and the ball comes down with them', () => {
  const at = marching(), stand = sampleRoute(at.route, at.b.d + 3.5, {});
  Object.assign(at.s.hero, stand);
  const seen = until(at.sim, 8, () => at.sim.hold?.on && at.sim.hold.n && at.sim.hold.left < 0.45, () => at.sim.setMove(0, 0));
  assert.ok(at.sim.hold?.n >= 20, 'packed: ' + at.sim.hold?.n); assert.equal(at.b.state, 'carried');
  seen.push(...until(at.sim, 1, () => at.b.state === 'lying', () => at.sim.setMove(Math.cos(stand.yaw), -Math.sin(stand.yaw))));
  assert.equal(of(seen, 'ballDrop').at(-1)?.by, 'topple');
});

test('호박 멘 개미 떼: a pot makes them drop it, a carrier is hard to hit and so is whoever walks behind it', () => {
  const at = marching();
  Object.assign(at.s.hero, sampleRoute(at.route, at.b.d + 4, {})); at.s.hero.honeyCd = 0;
  until(at.sim, 0.3);
  assert.ok(at.sim.cmd({ type: 'honey' }).ok);
  assert.ok(of(at.sim.drainEvents(), 'ballDrop').some(e => e.by === 'pot'));
  // (Nobody is stronger than in any other horde: the shares are what the ball adds, and they end with it.)
  assert.ok(R.under < 1 && R.shield < 1);
});

test('호박 멘 개미 떼: three skins, three insides, and each has its picture', () => {
  for (const skin of ['pumpkin', 'snow', 'melon']) {
    for (const name of ['ball_' + skin, 'shard_' + skin]) assert.ok(makeWildGeometry(name).attributes.position.count <= 900, name);
    assert.ok(R.text[skin].name && R.text[skin].tip);
    const at = marching({ add: [LAY.ball('N', 1.5, { skin })], rule: { kicks: 1 } }); topple(at);
    const drops = at.s.pools.length, seen = [...run(at, 2.2), ...until(at.sim, 6, () => at.b.state === 'gone', () => away(at.s))];
    assert.equal(of(seen, 'ballBurst')[0].skin, skin);
    if (skin === 'melon') assert.equal(at.s.pools.length, drops + 1, 'a puddle');
    if (skin === 'snow') assert.ok(at.b.r > R.r, 'it has grown');
  }
});

test('호박 멘 개미 떼: an old run and a run with it off know nothing of it', () => {
  assert.equal(typeof V6.wild.ball.on, 'boolean');
  const { sim, s } = stageFor('ball', { rule: { on: false } });
  until(sim, 20);
  assert.equal(s.wild, undefined); assert.ok(s.enemies.every(e => e.trick === null));
});
