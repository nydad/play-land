// 5.0.0 진화 초소: the models, the evolution moment and the glyphs (docs/V5.md §2, §4).
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { Box3, Scene, Vector3 } from 'three';
import { makeEvolved, makeTower } from '../src/art/index.js';
import { EVOLVED_FAMILIES, EVOLVED_FORMS } from '../src/art/evolved-table.js';
import { EVOLVE, evolvePose } from '../src/art/evolved-motion.js';
import { clearEvolves, disposeEvolves, playEvolve, tickEvolves, worldDim } from '../src/view/evolve-fx.js';
import { FORM_ICON_IDS, formIcon } from '../src/ui/form-icons.js';

const all = [...EVOLVED_FAMILIES.map(f => [f, null, 1]), ...Object.entries(EVOLVED_FORMS).map(([id, r]) => [r.family, id, r.level])];
const meshes = root => { const out = []; root.traverse(o => { if (o.isMesh) out.push(o); }); return out; };

test('nine families, two branches each, each with its finale', () => {
  assert.equal(all.length, 45);
  for (const f of EVOLVED_FAMILIES) for (const level of [2, 3]) assert.equal(Object.values(EVOLVED_FORMS).filter(r => r.family === f && r.level === level).length, 2);
  for (const [id, r] of Object.entries(EVOLVED_FORMS)) assert.equal(EVOLVED_FORMS[r.other].other, id);
});
test('every form has the joints of a tower, shares the towers material and stays inside its budget', () => {
  const shared = meshes(makeTower('sling', 1).root)[0].material;
  for (const [family, form, level] of all) for (const rigid of [false, true]) {
    const name = `${form ?? family} ${level}`, { root, parts, update } = makeEvolved(family, form, level, rigid), list = meshes(root);
    assert.ok(parts.head && parts.muzzle && root.getObjectByName('recoil') && root.getObjectByName('frame'), name);
    assert.ok(list.every(m => m.material === shared), name + ' draws with the one enamel');
    assert.ok(list.length <= (rigid ? 6 : 2), name + ' meshes ' + list.length);
    assert.ok(list.reduce((n, m) => n + m.geometry.index.count / 3, 0) <= 3000, name + ' triangles');
    update(.016, { t: 1, yaw: .3, fireT: .05, active: true, straw: family === 'scarecrow' ? 1 : 0, evolveT: .3, resonant: true });
    root.traverse(o => assert.ok([...o.position, ...o.scale, o.rotation.x, o.rotation.y, o.rotation.z].every(Number.isFinite), name));
    update(.016, { t: 60 }); root.updateMatrixWorld(true);
    const size = new Box3().setFromObject(root, true).getSize(new Vector3());
    assert.ok(size.y < 4.3 * 1.12 && Math.max(size.x, size.z) < 3.9 * 1.12, name + ' ' + size.toArray());
  }
});
test('a branch id works at either stage, a wrong pair does not', () => {
  const tri = r => meshes(r.root).reduce((n, m) => n + m.geometry.index.count, 0);
  assert.equal(tri(makeEvolved('sling', 'longbow', 3)), tri(makeEvolved('sling', 'lance', 3)));
  assert.throws(() => makeEvolved('sling', 'mortar', 2), RangeError);
  assert.throws(() => makeEvolved('nobody', null, 1), RangeError);
});
test('the two branches of a family stand in different outlines at the finale: one tall, one wide', () => {
  for (const family of EVOLVED_FAMILIES) {
    const ratio = Object.entries(EVOLVED_FORMS).filter(([, r]) => r.family === family && r.level === 3).map(([id]) => {
      const { root, update } = makeEvolved(family, id, 3); update(0, { t: 0 });
      const s = new Box3().setFromObject(root, true).getSize(new Vector3());
      return s.y / s.x;
    }).sort((a, b) => a - b);
    assert.ok(ratio[1] / ratio[0] > 1.15, family + ' ' + ratio);
  }
});
test('the pose starts and ends at rest', () => {
  for (const t of [0, EVOLVE.settle, 9, Infinity, -1, NaN]) { const p = evolvePose(t); assert.deepEqual([p.squash, p.wide, p.rise, p.turn], [1, 1, 0, 0], String(t)); }
  assert.ok(evolvePose(EVOLVE.squash).squash < .6);
  assert.ok(evolvePose(EVOLVE.lock - .001).rise < .05);
});
test('the moment runs, dims, kicks once and leaves nothing drawn', () => {
  const scene = new Scene(), dims = [], kicks = [], ctx = { scene, dim: k => dims.push(k), kick: (...a) => kicks.push(a) };
  assert.equal(tickEvolves(ctx, .1), 0);
  const m = playEvolve(ctx, { x: 1, y: 0, z: 2, family: 'hive', level: 3 });
  assert.equal(m.swap, false);
  for (let t = 0; t < 1.7; t += 1 / 60) tickEvolves(ctx, 1 / 60);
  assert.equal(m.age, Infinity); assert.equal(m.swap, true); assert.equal(kicks.length, 1);
  assert.ok(Math.max(...dims) > .25 && dims.at(-1) === 0);
  assert.ok(scene.children.every(o => !o.visible));
  const five = [0, 1, 2, 3, 4].map(i => playEvolve(ctx, { x: i, z: 0, family: 'sling', level: 2 }));
  tickEvolves(ctx, 1);
  assert.deepEqual(five.map(q => q.age === Infinity), [true, true, false, false, false], 'a fourth takes the oldest place, and a long frame does not end the rest');
  assert.equal(scene.children.filter(o => o.visible).length, 3);
  clearEvolves(ctx);
  assert.ok(scene.children.every(o => !o.visible));
  disposeEvolves(ctx);
  assert.equal(scene.children.length, 0);
});
test('the world dims and comes back exactly, whoever else writes the light', () => {
  const stage = { lights: { sun: { intensity: 3.15 }, hemi: { intensity: 1.05 } }, post: { grade: { saturation: .1 } } }, dim = worldDim(stage);
  for (const k of [.1, .32, .2, 0]) { dim.lift(); dim.fall(k); }
  assert.deepEqual([stage.lights.sun.intensity, stage.lights.hemi.intensity, stage.post.grade.saturation], [3.15, 1.05, .1]);
  dim.fall(.3); assert.ok(stage.lights.sun.intensity < 2.2);
  dim.lift(); stage.lights.sun.intensity = 2; dim.fall(.3); dim.lift();
  assert.equal(stage.lights.sun.intensity, 2);
});
test('every family and form has its own glyph', () => {
  assert.equal(FORM_ICON_IDS.length, 45);
  const seen = new Set(FORM_ICON_IDS.map(id => formIcon(id)));
  assert.equal(seen.size, 45);
  for (const svg of seen) assert.ok(svg.startsWith('<svg') && !/NaN|undefined/.test(svg) && svg.length < 6000);
  assert.equal(formIcon('nobody'), '');
  assert.ok(!formIcon('longbow', { bare: true }).includes('<rect'));
});
test('nothing of the old toy box comes along', () => {
  const src = ['evolved', 'evolved-kit', 'evolved-forms-a', 'evolved-forms-b'].map(f => readFileSync(new URL('../src/art/' + f + '.js', import.meta.url), 'utf8')).join('');
  assert.ok(!/\bguard\(|\bbasket\(|\bflag\(|\bface\(|\beyes\(|details\.js/.test(src));
});
