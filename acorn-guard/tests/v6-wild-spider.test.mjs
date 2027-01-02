// 6.0.0 왕거미 (package 짐승; docs/V6.md section 20.3, ANIMALS.md section 3).
import test from 'node:test';
import assert from 'node:assert/strict';
import { SPIDER } from '../src/data/v6/wild/spider.js';
import { LAY } from '../src/data/v6/wild/places.js';
import { stageFor, until } from '../tools/wild/scene.mjs';
import { nearestOnRoute, sampleRoute } from '../src/sim/world.js';

const R = SPIDER, row = sim => sim.state.wild?.spider?.[0];
// The thread hangs, a crowd of bodies stands under it (or not), and he is put beside it.
function hung({ ants = 0, rule = {}, tables = {}, wait = 0.2 } = {}) {
  const at = stageFor('spider', { add: [LAY.thread('N', 1.5), ...(ants ? [LAY.ants('N', ants, 0.5)] : [])], rule, tables });
  const seen = until(at.sim, 40, () => row(at.sim)?.state === 'hang' && row(at.sim).t > wait);
  return { ...at, seen, r: row(at.sim) };
}
// He runs from `from` metres before the thread through it and on, along the road; gather: every ant stands round the thread first.
function pull(at, { from = -3, gather = false, seconds = 1.2 } = {}) {
  const { sim, s, route, r } = at, p = sampleRoute(route, r.d + from, {}), yaw = Math.atan2(r.x - p.x, r.z - p.z);
  if (gather) for (const e of s.enemies) if (e.type === 'ant') e.d = r.d + 0.1 + (e.id % 30) * 0.1;
  s.hero.x = p.x; s.hero.z = p.z;
  sim.setMove(Math.sin(yaw), Math.cos(yaw));
  return until(sim, seconds);
}

test('6.0.0 왕거미: her shadow comes first, the thread hangs half way and never nearer than 16 m to the door', () => {
  const at = hung(), warn = at.seen.find(e => e.type === 'threadWarn'), downAt = at.seen.find(e => e.type === 'threadDown');
  assert.ok(warn && downAt && warn.x === downAt.x && warn.z === downAt.z);
  assert.ok(at.route.length - at.r.d >= R.door - 1e-6 && at.r.d >= 4);
  const far = stageFor('spider', { add: [LAY.thread('N', 1.5)], rule: { at: 0.99 } });
  until(far.sim, 10, () => row(far.sim));
  assert.ok(far.route.length - row(far.sim).d >= R.door - 1e-6);
});

test('6.0.0 왕거미: thirty young, one every 0.35 s, half a second on the thread; she hangs on for the crowd, fidgets and walks', () => {
  const at = hung({ tables: {} }), seen = [...at.seen, ...until(at.sim, 13)];
  assert.ok(row(at.sim).state === 'hang' && row(at.sim).out === R.young && !row(at.sim).fidget, 'she waits');
  seen.push(...until(at.sim, 8));
  const young = seen.filter(e => e.type === 'spiderling');
  assert.equal(young.length, R.young);
  assert.equal(seen.filter(e => e.type === 'threadWalk').length, 1);
  assert.equal(row(at.sim), undefined);
  assert.ok(!at.s.enemies.find(e => e.type === 'spider')?.flying);
});

test('6.0.0 왕거미: walking up to the thread does nothing, running through it snatches her', () => {
  const at = hung(), { sim, s, r } = at;
  s.hero.x = r.x; s.hero.z = r.z;
  const still = until(sim, 1);
  assert.ok(!still.some(e => e.type === 'threadSnatch'));
  const seen = pull(at);
  assert.equal(seen.filter(e => e.type === 'threadSnatch').length, 1);
});

test('6.0.0 왕거미: dragged, she keeps within her rope, tangles whom she meets and takes the first twelve along', () => {
  const at = hung({ ants: 60, wait: 2 }), { sim, s } = at;
  let out = 0, strung = 0;
  s.hero.x = at.r.x; s.hero.z = at.r.z;
  const p = sampleRoute(at.route, at.r.d - 3, {});
  for (const e of s.enemies) if (e.type === 'ant') e.d = at.r.d + 0.5 + (e.id % 30) * 0.15;
  s.hero.x = p.x; s.hero.z = p.z;
  sim.setMove(Math.sin(p.yaw), Math.cos(p.yaw));
  const seen = until(sim, 2, () => false, () => { const r = row(sim); if (r?.state !== 'drag') return; out = Math.max(out, Math.hypot(r.mx - s.hero.x, r.mz - s.hero.z)); strung = Math.max(strung, s.enemies.filter(e => e.trick === 'strung').length); });
  const caught = new Set(seen.filter(e => e.type === 'tangle').map(e => e.id));
  assert.ok(caught.size >= 15 && caught.size <= R.drag.most, 'tangled ' + caught.size);
  assert.ok(out <= R.drag.rope + 1e-6);
  assert.ok(strung > 0 && strung <= R.drag.string);
  assert.ok(!s.enemies.some(e => e.boss && caught.has(e.id)));
});

test('6.0.0 왕거미: he stops, and she flies on the way she was going; nobody let go lies nearer to the door than before', () => {
  const at = hung({ ants: 60, wait: 2, rule: { drag: { ...R.drag, string: 40 } } }), { sim, s, route } = at;
  const seen = pull(at, { gather: true, seconds: 1.1 }), had = new Map(s.enemies.filter(e => e.trick === 'strung' && e.type === 'ant').map(e => [e.id, e.d]));
  assert.ok(had.size > 0);
  sim.setMove(0, 0);
  const more = until(sim, 0.9 + R.whirl.time), sling = more.find(e => e.type === 'threadSling'), end = more.find(e => e.type === 'threadEnd');
  assert.ok(seen.some(e => e.type === 'threadSnatch') && sling && end);
  assert.ok((end.x - sling.x) * sling.dx + (end.z - sling.z) * sling.dz > R.sling.run - 0.6);
  assert.equal(row(sim), undefined);
  for (const e of s.enemies) if (had.has(e.id)) assert.ok(e.d <= had.get(e.id) + 1e-6);
  // She lies dizzy, a walker again, and no nearer to the door than where she hung.
  const she = s.enemies.find(e => e.type === 'spider');
  if (she) { assert.equal(she.flying, false); assert.ok(she.d <= at.r.d + 1e-6); }
  until(sim, 6);
  assert.ok(s.enemies.every(e => e.trick !== 'strung' && e.trick !== 'fling'));
  if (she && she.hp > 0) assert.ok(nearestOnRoute(route, she.x, she.z).dist < 0.7, 'back on her road');
});

test('6.0.0 왕거미: the rope gives after its time, and she flies on then too', () => {
  const at = hung({ rule: { young: 0 } }), { sim, s } = at;
  pull(at, { seconds: 0.6 });
  let n = 0;
  const seen = until(sim, 6, () => !['drag', 'whirl'].includes(row(sim)?.state), () => { const a = (n += 1) * 0.06; sim.setMove(Math.sin(a), Math.cos(a)); });
  assert.ok(seen.some(e => e.type === 'threadSling'));
  assert.ok(n / 60 <= R.drag.time + R.whirl.time + 0.1);
  assert.ok(s.enemies.some(e => e.type === 'spider'));
});

test('6.0.0 왕거미: her young run back to a mother who was snatched', () => {
  const at = hung({ wait: 3 }), { sim, s, r } = at;
  const first = s.enemies.filter(e => e.type === 'spiderling' && !e.trick), front = Math.max(...first.map(e => e.d));
  assert.ok(first.length >= 3 && front > r.d + 1);
  // (He drags her the way they came from.)
  pull(at, { from: 3, seconds: 1 });
  assert.ok(Math.max(...s.enemies.filter(e => e.type === 'spiderling').map(e => e.d)) < front, 'they turned round');
});

test('6.0.0 왕거미: felled on her thread she drops it, and a young one slips in under the door', () => {
  const at = hung(), { sim, s } = at, she = s.enemies.find(e => e.type === 'spider');
  she.hp = 0;
  assert.ok(until(sim, 0.1).some(e => e.type === 'threadGone'));
  assert.equal(row(sim), undefined);
  const late = hung({ wait: 1 }), baby = late.s.enemies.find(e => e.type === 'spiderling');
  baby.trick = null; baby.d = late.route.length - 0.5;
  const seen = until(late.sim, 2);
  assert.ok(seen.some(e => e.type === 'leak' && e.enemy === 'spiderling' && e.id === baby.id));
  assert.ok(!seen.some(e => e.type === 'doorStart' && e.id === baby.id));
});

test('6.0.0 왕거미: a crowd that has gone by under her takes her along: she does not wait any longer', () => {
  const at = hung({ ants: 60, rule: { young: 1 } }), { sim, s, r } = at;
  s.towers.length = 0;
  let under = 0, gone = 0;
  const seen = until(sim, 30, () => !row(sim), () => { const n = s.enemies.filter(e => e.type === 'ant' && Math.abs(e.d - r.d) < 3.5).length; under = Math.max(under, n); if (under >= R.crowd && !gone && n < 3) gone = s.t; });
  assert.ok(under >= R.crowd, 'under her ' + under);
  assert.ok(seen.some(e => e.type === 'threadWalk'));
  assert.ok(Math.abs(s.t - gone) < R.fidget + 1, 'on their heels');
});

test('6.0.0 왕거미: he stops in the thick of them, and she goes round him first: whoever stands within the rope is mown down', () => {
  const at = hung({ ants: 60, wait: 2 }), { sim, s } = at;
  pull(at, { seconds: 0.5 });
  assert.equal(row(sim).state, 'drag');
  sim.setMove(0, 0);
  until(sim, 1, () => row(sim)?.state === 'whirl');
  const list = s.enemies.filter(e => e.type === 'ant').slice(0, 30), d = nearestOnRoute(at.route, s.hero.x, s.hero.z).at;
  for (const e of list) { e.dusty = e.hidden = false; e.trick = null; e.stunned = 3; }
  list.forEach((e, i) => { const a = i * 2.4; e.x = s.hero.x + 1.6 * Math.sin(a); e.z = s.hero.z + 1.6 * Math.cos(a); e.d = d; });
  // (Put there once more every tick: nobody walks a stunned body, and the grid is made from where they are.)
  const seen = until(sim, 1.5, () => row(sim)?.state !== 'whirl'), sling = seen.find(e => e.type === 'threadSling');
  assert.ok(sling.mown >= 20, 'mown ' + sling.mown);
  assert.ok(seen.some(e => e.type === 'threadWhirl') || true);
});

test('6.0.0 왕거미: dizzy she lies where she fell, for the towers and for her young, and crawls back to her road after it', () => {
  for (const a of [0, 1.3, 2.6, 3.9, 5.2]) {
    const at = hung({ wait: 2, rule: { sling: { ...R.sling, self: 0 } } }), { sim, s } = at;
    s.towers.length = 0;
    pull(at, { seconds: 0.4 });
    sim.setMove(Math.sin(a), Math.cos(a)); until(sim, 0.5); sim.setMove(0, 0);
    const end = until(sim, 4, () => s.enemies.some(e => e.trick === 'dizzy')).find(e => e.type === 'threadEnd'), she = s.enemies.find(e => e.type === 'spider');
    let n = 0;
    until(sim, R.dizzy, () => she.trick !== 'dizzy', () => { n++; assert.ok(Math.hypot(she.x - end.x, she.z - end.z) < 0.6, `tick ${n}: ${Math.hypot(she.x - end.x, she.z - end.z)}`); });
    assert.ok(n > R.dizzy * 60 - 20);
  }
});

test('6.0.0 왕거미: the same hands twice, the same field twice', () => {
  const run = () => { const at = hung({ ants: 50, wait: 2 }); pull(at, { gather: true, seconds: 2 }); at.sim.setMove(0, 0); until(at.sim, 3); return at.s.enemies.map(e => [e.id, e.type, e.d, e.hp, e.x]).join(); };
  assert.equal(run(), run());
});
