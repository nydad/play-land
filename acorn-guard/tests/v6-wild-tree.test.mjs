// 6.0.0 까치밥 감나무, 앵두나무 (package 호랑이와 감나무; docs/V6.md section 20.4, ANIMALS.md section 6). Its rules, one test each.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WILD } from '../src/data/v6/wild/index.js';
import { LAY, PLACES } from '../src/data/v6/wild/places.js';
import { nearestOnRoute, routes } from '../src/sim/world.js';
import { stageFor, until } from '../tools/wild/scene.mjs';

const R = WILD.tree, of = (seen, type) => seen.filter(e => e.type === type);
// Runs until n birds sit, he himself far off; ram() then throws him at the trunk.
function seated(n, set) {
  const at = stageFor('tree', set), { sim, s } = at, seen = until(sim, 40, () => s.wild?.tree?.[0]?.birds >= n, () => away(s));
  return { ...at, seen, t: s.wild.tree[0] };
}
// A later stage opens with a card.
const card = sim => { if (sim.state.phase === 'perk') sim.cmd({ type: 'pickPerk', offerId: sim.state.perks.offer.id, index: 0 }); };
// He runs at the trunk from the road; once it has been shaken he stands far off.
const away = s => { s.hero.x = 0; s.hero.z = 18; };
function ram({ sim, s, t }, seconds = 2) {
  const l = Math.hypot(t.rx - t.x, t.rz - t.z), ux = (t.rx - t.x) / l, uz = (t.rz - t.z) / l;
  s.hero.x = t.x + ux * 1.7; s.hero.z = t.z + uz * 1.7;
  return until(sim, seconds, () => false, () => { if (t.shaken) { sim.setMove(0, 0); away(s); } else sim.setMove(-ux, -uz); });
}

test('6.0.0 까치밥 감나무: it stands beside a road of either board, never on a site, a pad or a road, and is told of', () => {
  for (const campaign of ['winter', 'spring']) for (const [stage, row] of Object.entries(PLACES[campaign])) for (const spot of (row.spots ?? []).filter(o => o.thing === 'tree')) {
    const { sim, s } = stageFor('tree', { campaign, stage: +stage, spots: [{ ...spot, waves: [1], needs: undefined }], add: [] });
    until(sim, 30, () => s.wild?.tree, () => card(sim));
    const t = s.wild?.tree?.[0], where = campaign + ' ' + stage;
    assert.ok(t, where + ' has one');
    assert.ok(Math.abs(Math.hypot(t.x - t.rx, t.z - t.rz) - R.side) < 0.05, where);
    for (const p of s.plots) assert.ok(Math.hypot(p.x - t.x, p.z - t.z) >= R.clear - 0.01, where + ' a site');
    for (const id of s.openPaths) { const r = routes(sim.map).get(id); if (r && !r.air) assert.ok(nearestOnRoute(r, t.x, t.z).dist >= 1.69, where + ' road ' + id); }
    assert.equal(t.skin, campaign === 'spring' ? 'cherry' : 'persimmon');
  }
  assert.ok(R.text.icon);
});
test('6.0.0 까치밥 감나무: who flies by sits down, eats for 4.5 s and flies on faster; three share a fruit', () => {
  const at = seated(3), { sim, s, t } = at, sat = s.enemies.filter(e => e.trick === 'perch');
  assert.ok(sat.length >= 3 && sat.every(e => e.type === 'crow' && !e.flying), 'on the ground\'s side of the rules');
  const one = sat[0], began = s.t;
  const seen = until(sim, 8, () => one.flying), left = of(seen, 'treeLeave')[0];
  assert.ok(Math.abs(s.t - began - R.eat) < 0.6, 'eats ' + (s.t - began));
  assert.equal(left.id, one.id);
  assert.ok(Math.abs(t.fruit - (R.fruit - 1 / R.per)) < 0.01);
  until(sim, 12, () => !s.enemies.some(e => e.trick === 'perch'));
  assert.ok(of(seen, 'treeSit').every(e => e.id !== one.id), 'it has eaten');
  // Ants and a wasp are not interested.
  const no = stageFor('tree', { add: [LAY.ants('N', 30, 1.5)] });
  assert.equal(of(until(no.sim, 25), 'treeSit').length, 0);
});
test('6.0.0 까치밥 감나무: rammed, everybody in it falls, is dizzy, and walks for 4.5 s; the more sit, the more it hurts', () => {
  const hurt = n => {
    const at = seated(n), birds = at.s.enemies.filter(e => e.trick === 'perch'), full = birds.map(e => e.hp / e.maxHp), seen = ram(at, 1.2), fell = of(seen, 'treeRam');
    assert.equal(fell.length, 1);
    assert.ok(fell[0].birds >= n && fell[0].by === 'hero');
    assert.equal(of(seen, 'treeDrop').length, fell[0].birds, 'every one of them comes down');
    const live = birds.filter(e => e.hp > 0);
    assert.ok(live.every(e => !e.flying && e.y < 0.6), 'on the ground');
    return { at, live, lost: birds.reduce((a, e, i) => a + full[i] - Math.max(0, e.hp) / e.maxHp, 0) / birds.length };
  };
  const few = hurt(4), many = hurt(20);
  assert.ok(many.lost > few.lost + 0.1, few.lost + ' ' + many.lost);
  const { at, live } = few, one = live[0], t0 = at.s.t;
  until(at.sim, 12, () => one.hp <= 0 || one.flying);
  assert.ok(one.hp <= 0 || at.s.t - t0 > 2.5, 'not up again at once');
});
test('6.0.0 까치밥 감나무: with too few in it it only rustles and stays; rammed it is empty for the wave', () => {
  const at = stageFor('tree'), { sim, s } = at;
  until(sim, 5, () => s.wild?.tree);
  at.t = s.wild.tree[0];
  const seen = ram(at, 0.8);
  assert.ok(of(seen, 'treeRustle').length >= 1 && !at.t.shaken && !of(seen, 'treeRam').length);
  until(sim, 40, () => at.t.birds >= 10, () => away(s));
  ram(at, 1);
  assert.ok(at.t.shaken && at.t.fruit === 0 && at.t.birds === 0);
  const after = until(sim, 12, () => false, k => { s.hero.x = at.t.x; s.hero.z = at.t.z + 1.2; sim.setMove(0, k % 1 < 0.5 ? -1 : 1); });
  assert.ok(!of(after, 'treeSit').length && !of(after, 'treeRam').length, 'once');
});
test('6.0.0 까치밥 감나무: what fruit is left comes down on the crowd under it', () => {
  const at = stageFor('tree', { add: [LAY.ants('N', 60, 1.5)] }), { sim, s } = at;
  until(sim, 40, () => s.wild?.tree && s.enemies.filter(e => Math.hypot(e.x - s.wild.tree[0].rx, e.z - s.wild.tree[0].rz) < 2).length >= 8, () => away(s));
  at.t = s.wild.tree[0];
  const seen = ram(at, 1.4), rain = of(seen, 'treeRam')[0];
  assert.equal(rain.fruit, R.fruit);
  assert.equal(of(seen, 'treeSplat').length, R.fruit);
  assert.ok(of(seen, 'treeSplat').reduce((a, e) => a + e.n, 0) >= 6, 'on their heads');
});
test('6.0.0 까치밥 감나무: a log that rolls past it does the same, and honey under it holds them longer', () => {
  const grounded = honey => {
    const at = seated(8), { sim, s, t } = at;
    if (honey) s.pools.push({ id: 9001, x: t.x, z: t.z, r: 2.5, t: 20, life: 20 });
    const seen = ram(at, 1.1), id = of(seen, 'treeDrop').find(e => !e.fell)?.id, one = s.enemies.find(e => e.id === id), from = s.t;
    assert.equal(of(seen, 'treeRam')[0].honey, honey);
    if (!one) return 0;
    until(sim, 14, () => one.hp <= 0 || one.flying);
    return one.hp <= 0 ? 0 : s.t - from;
  };
  const plain = grounded(false), sap = grounded(true);
  assert.ok(!plain || !sap || sap > plain + 2, plain + ' ' + sap);
  const { sim, s } = stageFor('tree', { stage: 3, spots: [{ thing: 'tree', path: 'W', d: 23, waves: [1] }], add: [LAY.ants('W', 60, 1.5)] }), near = () => s.enemies.filter(e => e.hp > 0 && Math.hypot(e.x - s.wild.tree[0].rx, e.z - s.wild.tree[0].rz) < 3).length;
  until(sim, 40, () => s.wild?.tree && near() >= 5, () => { away(s); card(sim); });
  const seen = until(sim, 6, () => s.wild.tree[0].shaken, () => { const t = s.wild.tree[0]; s.hero.x = t.rx; s.hero.z = t.rz; s.hero.ult = 100; s.hero.ultReady = true; sim.cmd({ type: 'ult' }); });
  assert.equal(of(seen, 'treeRam')[0]?.by, 'log');
});
test('6.0.0 까치밥 감나무: it stays into the next wave with new fruit, and whoever sits in it stays there', () => {
  const at = seated(8, { spots: [{ thing: 'tree', path: 'N', d: 17, waves: [1, 2] }], rule: { eat: 30 } }), { sim, s } = at, old = s.wild.tree[0];
  until(sim, 30, () => s.wave.latestIndex >= 1, () => { away(s); sim.cmd({ type: 'callWave' }); });
  assert.equal(s.wild.tree.length, 1);
  at.t = s.wild.tree[0];
  assert.ok(at.t !== old && at.t.x === old.x && at.t.fruit > 11.9);
  until(sim, 0.1);
  assert.ok(at.t.birds >= 8, at.t.birds + ' sit there');
  assert.ok(of(ram(at, 1.2), 'treeDrop').length >= 8);
});
test('6.0.0 까치밥 감나무: where the next wave has no tree nobody is left hanging in the air or stiff on his way down', () => {
  const one = { spots: [{ thing: 'tree', path: 'N', d: 17, waves: [1] }] }, next = ({ sim, s }) => until(sim, 1, () => s.wave.latestIndex >= 1, () => { away(s); sim.cmd({ type: 'callWave' }); });
  // They sit: they fly on.
  const at = seated(12, one), sat = at.s.enemies.filter(e => e.trick === 'perch');
  next(at);
  assert.ok(!at.s.wild.tree.length, 'the tree is gone');
  until(at.sim, 0.5);
  assert.ok(sat.every(e => e.hp <= 0 || e.trick !== 'perch'), 'nobody sits on air');
  // They fall: they come down, and get up again.
  const fell = seated(12, { ...one, rule: { drop: { ...R.drop, share: 0, each: 0 } } }), down = fell.s.enemies.filter(e => e.trick === 'perch');
  ram(fell, 0.12); next(fell);
  assert.ok(down.some(e => e.trick === 'fall'), 'some are in the air yet');
  until(fell.sim, 9, () => false, () => away(fell.s));
  assert.ok(down.every(e => e.hp <= 0 || e.trick === null), 'and none for good');
});
test('6.0.0 까치밥 감나무: at its first meeting, 3-2, it does turn black', () => {
  const row = PLACES.winter[3], at = stageFor('tree', { stage: 3, spots: row.spots.map(q => ({ ...q, waves: [1] })), add: row[2].add }), { sim, s } = at;
  let most = 0;
  const seen = until(sim, 45, () => false, () => { card(sim); away(s); most = Math.max(most, s.wild?.tree?.[0]?.birds ?? 0); });
  assert.ok(most >= 13, most + ' at once');
  assert.ok(of(seen, 'treeSit').every(e => e.pathId && e.cherry === false), 'and the line says on which road');
});
test('6.0.0 까치밥 감나무: the same seed does the same twice', () => {
  const run = () => { const at = seated(12), seen = ram(at, 4); return JSON.stringify([seen.filter(e => e.type.startsWith('tree')), at.s.enemies.map(e => [e.id, e.x, e.y, e.z, e.hp])]); };
  assert.equal(run(), run());
});
test('6.0.0 까치밥 감나무, the picture: the forest\'s own trees step aside, and only those of the stage come back', async () => {
  const { TreeFx } = await import('../src/view/wild/tree.js');
  const prop = (x, until) => ({ d: { kind: 'maple', x, z: 0, until }, record: { rig: { root: { visible: true } } }, sink: 0 }), near = prop(1), gone = prop(-1, 4), far = prop(9), seen = p => p.record.rig.root.visible;
  const terrain = { chapter: 3, props: [near, gone, far], stagesOf: d => d, animate: (p, how) => { p.record.rig.root.visible = how === 'born'; }, place: (p, on) => { p.record.rig.root.visible = on; } }, none = () => {};
  const fx = new TreeFx({ terrain, clock: 0, ground: () => 0, prop: none, say: none, numbers: { tag: none }, feel: { bump: none, hitStop: none }, fx: { ring: none, burst: none } });
  const row = { spot: 0, x: 0, z: 0, rx: 0, rz: 2, face: 0, skin: 'persimmon', fruit: 12, birds: 20, shaken: false }, run = (rows, n = 60) => { for (let i = 0; i < n; i++) fx.update(rows, {}, 1 / 30); };
  run([row]);
  assert.deepEqual([near, gone, far].map(seen), [false, false, true]);
  fx.event({ type: 'treeRam', by: 'hero', x: 0, z: 0, fx: 0, fz: 1, birds: 20, fruit: 2, honey: false, drops: [[0, 2, 0.4], [1, 2, 0.5]] });
  fx.event({ type: 'treeSplat', x: 0, z: 2, n: 1 });
  terrain.chapter = 4;   // the next stage has opened the clearing one of them stood in
  run([]);
  assert.deepEqual([near, gone, far].map(seen), [true, false, true]);
});
