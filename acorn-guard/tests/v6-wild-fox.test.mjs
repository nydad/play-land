// 6.0.0 흉내쟁이 여우 (package 짐승; docs/V6.md section 20.3, ANIMALS.md section 4).
import test from 'node:test';
import assert from 'node:assert/strict';
import { FOX as R } from '../src/data/v6/wild/fox.js';
import { LAY } from '../src/data/v6/wild/places.js';
import { stageFor, until } from '../tools/wild/scene.mjs';
import { nearestOnRoute, routes, sampleRoute } from '../src/sim/world.js';

const row = sim => sim.state.wild?.fox?.[0];
// A board with towers (a practice board of stage 3), the fox on it and in its disguise. ants: a crowd that comes with it; alone: no towers at all.
function masked({ ants = 0, alone = false, stage = 3, rule = {}, before } = {}) {
  const at = stageFor('fox', { stage, add: [LAY.mimic('N', 1.5), ...(ants ? [LAY.ants('N', ants, 1, 400)] : [])], rule });
  if (alone) at.s.towers.length = 0;
  before?.(at);
  const seen = until(at.sim, 40, () => row(at.sim)?.state === 'fake');
  return { ...at, seen, r: row(at.sim) };
}
function bump(at) {
  const { sim, s, r } = at;
  s.hero.x = r.x - 2.2; s.hero.z = r.z; sim.setMove(1, 0);
  return until(sim, 0.6, () => r.state !== 'fake');
}

test('6.0.0 흉내쟁이 여우: it takes its place off every road, every site and every pad', () => {
  for (const stage of [2, 3, 6, 8]) {
    const { sim, s, r } = masked({ stage });
    assert.ok(r, 'stage ' + stage);
    for (const p of s.plots) assert.ok(Math.hypot(p.x - r.x, p.z - r.z) >= R.site - 1e-9);
    for (const id of s.openPaths) { const road = routes(sim.map).get(id); if (!road.air) assert.ok(nearestOnRoute(road, r.x, r.z).dist >= R.road - 1e-9); }
  }
});

test('6.0.0 흉내쟁이 여우: it copies the best fighting tower, a small sling where there is none, and changes nothing of his', () => {
  const at = masked(), { s, r, seen } = at, best = Math.max(...s.towers.filter(t => t.type !== 'scarecrow').map(t => t.level * 10 + t.starUps.length * 3));
  const own = s.towers.find(t => t.id === r.copy.id);
  assert.deepEqual([r.copy.type, r.copy.level, r.copy.stars], [own.type, own.level, own.starUps.length]);
  assert.ok(own.level * 10 + own.starUps.length * 3 >= best - 3);
  assert.equal(seen.filter(e => e.type === 'foxFake').length, 1);
  const n = s.towers.length, levels = s.towers.map(t => t.level).join();
  until(at.sim, 5);
  assert.equal(s.towers.length, n);
  assert.equal(s.towers.map(t => t.level).join(), levels);
  const bare = masked({ stage: 1 });
  assert.deepEqual([bare.r.copy.type, bare.r.copy.level, bare.r.copy.id], ['sling', 1, null]);
});

test('6.0.0 흉내쟁이 여우: a tower it hits sneezes and stands still, and he wakes it as he wakes any', () => {
  const at = masked(), { sim, s } = at;
  s.hero.x = at.r.x + 30;
  const shot = until(sim, 4, () => s.towers.some(t => t.stunned > 0)).find(e => e.type === 'foxShot');
  assert.ok(shot?.tower);
  const t = s.towers.find(o => o.id === shot.towerId);
  for (const o of s.towers) if (o !== t) assert.equal(o.stunned > 0, Math.hypot(o.x - t.x, o.z - t.z) <= R.sneeze.r, 'a sneeze is catching, so far and no further');
  assert.ok(t.stunned > R.knock - 0.2 && t.stunned <= R.knock);
  s.hero.x = t.x + 0.8; s.hero.z = t.z;
  until(sim, 0.2);
  assert.equal(t.stunned, 0);
});

test('6.0.0 흉내쟁이 여우: a crowd that stands at its feet is what it throws at, one that walks by hardly ever', () => {
  const at = masked({ ants: 60 }), { sim, s, r, route } = at;
  const where = nearestOnRoute(route, r.x, r.z).at, shots = [];
  for (let i = 0; i < 5; i++) {
    for (const e of s.enemies) if (e.type === 'ant') { e.d = where - 0.4 + (e.id % 9) * 0.1; e.stunned = 3; }
    shots.push(...until(sim, R.every).filter(e => e.type === 'foxShot'));
  }
  const mine = shots.filter(e => !e.tower);
  assert.ok(mine.length >= 4, 'at animals ' + mine.length);
  assert.ok(mine.every(e => e.n >= 1 && e.n <= R.most));
  assert.ok(s.enemies.every(e => e.type !== 'mimicFox' || e.hp === e.maxHp || e.hp > 0));
});

test('6.0.0 흉내쟁이 여우: nothing hurts it in its disguise; he runs into it and it is a dizzy fox', () => {
  const at = masked({ ants: 30 }), { sim, s, r } = at, e = s.enemies.find(o => o.type === 'mimicFox'), hp = e.hp;
  until(sim, 2);
  assert.equal(e.hp, hp);
  const seen = bump(at), out = seen.find(q => q.type === 'foxOut');
  assert.equal(out?.why, 'pop');
  assert.ok(!e.hidden && e.trick === 'dizzy' && e.stunned > R.dizzy - 0.3);
  sim.setMove(0, 0);
  until(sim, R.dizzy + 2.5);
  assert.equal(row(sim), undefined);
  if (e.hp > 0) assert.ok(nearestOnRoute(at.route, e.x, e.z).dist < 0.7);
  assert.equal(r.state, 'dizzy');
});

test('6.0.0 흉내쟁이 여우: dizzy it lies where the tower stood, every moment of it', () => {
  const at = masked({ ants: 10 }), { sim, s, r } = at, e = s.enemies.find(o => o.type === 'mimicFox');
  const out = bump(at).find(q => q.type === 'foxOut');
  sim.setMove(0, 0); s.towers.length = 0;
  let n = 0;
  until(sim, R.dizzy, () => e.trick !== 'dizzy', () => { n++; assert.ok(Math.hypot(e.x - out.x, e.z - out.z) < 0.6, 'tick ' + n); });
  assert.ok(n > R.dizzy * 60 - 30);
});

test('6.0.0 흉내쟁이 여우: found out, every tower it made sneeze is awake at once', () => {
  const at = masked(), { sim, s } = at;
  s.hero.x = at.r.x + 30;
  until(sim, 4, () => s.towers.some(t => t.stunned > 0));
  const asleep = s.towers.filter(t => t.stunned > 0).length, seen = bump(at);
  assert.ok(asleep >= 1);
  assert.ok(seen.some(e => e.type === 'foxOut'));
  assert.ok(seen.filter(e => e.type === 'wake').length >= 1);
  assert.ok(s.towers.every(t => !(t.stunned > 0)));
});

test('6.0.0 흉내쟁이 여우: no site stands right in front of its seat, where the camera could not see the tail', () => {
  for (const stage of [3, 8]) for (const path of ['N', 'E', 'W', 'S']) {
    const at = stageFor('fox', { stage, add: [LAY.mimic(path, 1.5)] });
    until(at.sim, 40, () => row(at.sim)?.state === 'fake');
    const r = row(at.sim);
    if (r?.state === 'fake') for (const p of at.s.plots) assert.ok(!(p.z - r.z > 0.6 && p.z - r.z < R.front.z && Math.abs(p.x - r.x) < R.front.x), stage + path + ' behind ' + p.id);
  }
});

test('6.0.0 흉내쟁이 여우: whoever he holds for it stays held when it is shot', () => {
  const at = stageFor('fox', { stage: 1, add: [LAY.mimic('N', 1.5), LAY.ants('N', 60, 6, 400)] }), { sim, s, route } = at;
  s.hero.x = -30; s.hero.z = 20;
  until(sim, 40, () => row(sim)?.state === 'fake');
  const r = row(sim), where = nearestOnRoute(route, r.x, r.z).at, p = sampleRoute(route, where + 2.2, {});
  s.hero.x = p.x; s.hero.z = p.z;
  const past = new Set();
  let held = 0;
  until(sim, 30, () => row(sim)?.state !== 'fake', () => { const h = sim.hold; if (!h?.on) return; held = Math.max(held, h.n); for (const e of h.held) if (e.hp > 0 && e.d > where + 2.7) past.add(e.id); });
  assert.ok(held >= 10 && r.hit >= 10, held + ' held, hit ' + r.hit);
  assert.equal(past.size, 0);
});

test('6.0.0 흉내쟁이 여우: walking past does not pop it, a blow of the forest does', async () => {
  const at = masked(), { sim, s, r } = at;
  s.hero.x = r.x; s.hero.z = r.z; sim.setMove(0, 0);
  assert.ok(!until(sim, 0.8).some(e => e.type === 'foxOut'));
  s.wild.ball = [{ id: 1, state: 'roll', x: r.x + 1, z: r.z, kicks: 0, r: 1, rolled: 0, yaw: 0, skin: 'pumpkin' }];
  assert.equal(until(sim, 0.1).find(e => e.type === 'foxOut')?.why, 'hit');
});

test('6.0.0 흉내쟁이 여우: bored after its time it runs for the door by itself', () => {
  const at = masked(), { sim, s } = at;
  s.hero.x += 30;
  const e = s.enemies.find(o => o.type === 'mimicFox'), from = s.t, seen = until(sim, R.stay + 2, () => !row(sim)), out = seen.find(q => q.type === 'foxOut');
  assert.equal(out?.why, 'bored');
  assert.ok(Math.abs(s.t - from - R.stay) < 0.2);
  assert.ok(!e.hidden && e.trick === 'run');
  const d = e.d;
  until(sim, 0.5);
  assert.ok(e.hp <= 0 || e.d > d);
});

test('6.0.0 흉내쟁이 여우: the same hands twice, the same field twice', () => {
  const run = () => { const at = masked({ ants: 40 }); until(at.sim, 5); bump(at); until(at.sim, 3); return at.s.enemies.map(e => [e.id, e.type, e.d, e.hp, e.x]).join() + at.s.towers.map(t => t.stunned); };
  assert.equal(run(), run());
});
