// 5.0.0 the second layer of art: every piece poses in every state, stays one draw and inside its triangles (docs/V5-DIRECTION.md E10, E11).
import test from 'node:test';
import assert from 'node:assert/strict';
import { V5_STAGES } from '../src/data/v5/stages.js';
import { readFileSync, statSync } from 'node:fs';
import { HOME, homeRoutes, routes, sampleRoute } from '../src/sim/world.js';
import { Box3 } from 'three';
import { Numbers } from '../src/view/numbers.js';
import { makeSetPiece, SET_STATES } from '../src/art/v5-sets.js';
import { SHUT_LOOK } from '../src/view/v5-sets.js';
import * as art from '../src/art/index.js';
import { SHOT_IDS, TRAP_IDS, IMPACT_IDS } from '../src/art/v5-shots.js';
import { EVOLVED_FORMS } from '../src/art/evolved-table.js';

function measure(root, name) {
  let meshes = 0, tris = 0;
  root.updateMatrixWorld(true);
  root.traverse(o => {
    assert.ok(o.matrixWorld.elements.every(Number.isFinite), name + ' has a broken joint');
    if (o.isMesh) { meshes++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; }
  });
  return { meshes, tris };
}
test('set pieces pose in every state, one draw each', () => {
  for (const [kind, states] of Object.entries(SET_STATES)) for (const state of states) {
    const p = makeSetPiece(kind, state);
    for (const age of [0, .2, 1, 9, undefined]) p.update({ state, age, t: 1, dist: 3, shake: .5 });
    const m = measure(p.root, kind + ' ' + state);
    assert.equal(m.meshes, 1); assert.ok(m.tris <= 3000, kind + ' ' + m.tris);
  }
});
test('a plot shut for the run has a wreck of its own', () => {
  const kinds = Object.values(SHUT_LOOK); assert.deepEqual(Object.keys(SHUT_LOOK).sort(), ['night', 'vary']); assert.equal(new Set(kinds).size, 2);
  for (const kind of kinds) { const m = measure(makeSetPiece(kind).root, kind); assert.equal(m.meshes, 1); assert.ok(m.tris > 50 && m.tris <= 3000, kind + ' ' + m.tris); }
});
test('five landmarks stand and answer a win', () => {
  for (let n = 1; n <= 5; n++) {
    const p = art.makeLandmark(n);
    for (const win of [undefined, 0, .7, 20]) p.update({ t: 2, win });
    const m = measure(p.root, 'landmark ' + n);
    assert.equal(m.meshes, 1); assert.ok(m.tris <= 3600, n + ' ' + m.tris);
  }
});
test('bosses take every move, their crowns fall, the barn lights its lamps', () => {
  for (const type of ['boar', 'crowking', 'moleking', 'hedgeking', 'antking', 'bear']) {
    const b = art.makeBossV5(type);
    for (const move of ['charge', 'ram', 'perch', 'swoop', 'burrow', 'tunnel', 'roll', 'thorns', 'quills', 'acid', 'column', 'slam', 'roar', 'sprint'])
      for (const moveT of [-1, 0, .3, 3]) b.update(.016, { t: 1, speed: 1, move, moveT, open: 0, phase: 1 });
    b.update(.016, { t: 1, speed: 0, open: 2, phase: 2 }); b.update(.016, { t: 1, speed: 0, down: .5 });
    const m = measure(b.root, type); assert.equal(m.meshes, 1); assert.ok(m.tris <= 3500, type + ' ' + m.tris);
    const c = art.makeBossTrophy(type); for (const age of [0, .4, 5]) c.update(age); measure(c.root, type + ' trophy');
  }
  const barn = art.makeBarnV5(); barn.update(.016, { t: 1, lamps: 3, flicker: 1 }); measure(barn.root, 'barn');
});
test('every form has its shot, trap and impact models', () => {
  for (const [id, row] of Object.entries(EVOLVED_FORMS)) {
    const shot = art.shotLook(id, 'chestnut'), hit = art.impactLook(id);
    assert.ok(shot === null || SHOT_IDS.includes(shot), id); assert.ok(hit === null || IMPACT_IDS.includes(hit), id);
    if (row.family === 'trap') assert.ok(TRAP_IDS.includes(art.trapLook(id, true)));
  }
  for (const [ids, make] of [[SHOT_IDS, art.makeShotGeometry], [TRAP_IDS, art.makeTrapGeometry], [IMPACT_IDS, art.makeImpactGeometry]])
    for (const id of ids) { const p = make(id).attributes.position.array; assert.ok(p.length && p.every(Number.isFinite), id); }
  assert.equal(art.shotLook('lance', 'boomerang'), null);
});
test('stage strips are there and light', () => {
  for (let n = 1; n <= 5; n++) for (const tail of ['', '-locked'])
    assert.ok(statSync(new URL(`../src/ui/v5/art/stage-${n}${tail}.webp`, import.meta.url)).size < 21000);
});

test('열여덟 완성형은 모두 제 2단보다 1.25배 넘게, 3.4m 넘게 크다 (docs/V5-GROWTH.md §1.6)', () => {
  // The idle pose a player sees, read vertex by vertex, without the last tenth the view adds on top.
  const tall = (family, form, level) => { const { root, update } = art.makeEvolved(family, form, level); update(.016, { t: 60 }); root.updateMatrixWorld(true); return new Box3().setFromObject(root, true).max.y; };
  const finales = Object.entries(EVOLVED_FORMS).filter(([, r]) => r.level === 3); assert.equal(finales.length, 18);
  const parent = id => Object.keys(EVOLVED_FORMS).filter(k => EVOLVED_FORMS[k].family === EVOLVED_FORMS[id].family).at(Object.keys(EVOLVED_FORMS).filter(k => EVOLVED_FORMS[k].family === EVOLVED_FORMS[id].family).indexOf(id) - 1);
  for (const [id, r] of finales) {
    const below = parent(id); assert.equal(EVOLVED_FORMS[below].level, 2, id + ' ' + below);
    const h = tall(r.family, id, 3), was = tall(r.family, below, 2), first = tall(r.family, null, 1);
    assert.ok(h > 3.4, id + ' ' + h.toFixed(2)); assert.ok(h >= was * 1.25, `${id} ${h.toFixed(2)} / ${below} ${was.toFixed(2)} = ${(h / was).toFixed(2)}`);
    assert.ok(h > first * 1.4, id + ' 처음보다 ' + (h / first).toFixed(2));
  }
});

test('떼의 글이 설 자리: 숫자가 비켜 주고, 보스의 숫자는 남고, v5 판의 숫자에는 느낌표가 없다', () => {
  const canvas = () => ({ width: 1, height: 1, getContext: () => ({ clearRect() {}, measureText: text => ({ width: text.length * 12 }), beginPath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, closePath() {}, stroke() {}, fill() {}, strokeText() {}, fillText() {}, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }) });
  const ns = new Numbers(null, { project: (x, y, z, out) => Object.assign(out, { x: 100 + x, y: 300 + y * 10 - z, onScreen: true }) }, true, canvas); ns.resize(390, 844); ns.v5 = true;
  const texts = () => { ns.update(0.016); ns.draw(); return ns.snapshot().filter(l => l.style !== 'star').map(l => l.text); };
  ns.add(1, 429, 0, 1, 0, 'crit'); assert.deepEqual(texts(), ['429']);
  ns.add(2, 300, 1, 1, 0, 'crit', false, 0, false, false, true); ns.hush(0, 0, 4, 0.5); assert.deepEqual(texts(), ['300']);
  assert.equal(ns.add(3, 90, 1, 1, 1, 'crit'), false); assert.equal(ns.add(4, 90, 9, 1, 0, 'crit'), true);
  ns.update(0.6); assert.equal(ns.add(5, 90, 1, 1, 1, 'crit'), true);
});
test('통나무는 달아나는 도둑의 길에서도 구른다: 그림도 그 길을 안다', () => {
  for (const { data } of V5_STAGES) {
    const back = homeRoutes(new Map(), data.MAP), there = routes(data.MAP);
    for (const [id, road] of there) if (!road.air) { const a = sampleRoute(road, 3, {}), b = sampleRoute(back.get(id + HOME), road.length - 3, {}); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1e-6, id); }
  }
  assert.match(readFileSync(new URL('../src/view/index.js', import.meta.url), 'utf8'), /sampleRoute\(roadOf\(log\.pathId\)/);
});
