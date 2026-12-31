// 5.0.0 이음과 판마다 다른 땅: view/links.js의 상태와, 길과 터와 나무가 다른 맵을 view/terrain.js가 제 것으로 그리는지.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MAP } from '../src/data/map.js';
import { routes as routesOf } from '../src/sim/world.js';
import { Terrain } from '../src/view/terrain.js';
import { SceneryFade } from '../src/view/scenery-fade.js';
import { linkState, makeLinks } from '../src/view/links.js';

const V5 = { bounds: MAP.bounds, footprint: MAP.footprint, barn: MAP.barn, heroStart: [3, -7], regions: [{ chapter: 1, rect: [MAP.bounds.minX, MAP.bounds.minZ, MAP.bounds.maxX, MAP.bounds.maxZ] }],
  paths: [{ id: 'N', chapter: 1, air: false, points: [[-17, -26], [8, -26], [8, -8], [0, -8], MAP.barn.doors.N] }],
  burrows: [{ pathId: 'N', chapter: 1, x: -17, z: -26, yaw: Math.PI / 2, s: 1.6 }], barricades: [], crateSpots: [],
  plots: [['A', -8, -22], ['B', -1, -22], ['C', 4, -14, true], ['D', 4, -20]].map(([id, x, z, high = false]) => ({ id, x, z, high, chapter: 1, pad: [x, z + 2.2] })),
  decor: [{ kind: 'rock', x: -12, z: -10, s: 1, yaw: 0, chapter: 1 }, { kind: 'pine', x: 15, z: -10, s: 1, yaw: 0, chapter: 1 }],
  links: [['A', 'B'], ['B', 'D'], ['D', 'C']] };
// 땅의 무늬는 캔버스에 그린다: 여기서는 아무것도 안 하는 붓이면 된다.
const brush = new Proxy({}, { get: (o, k) => o[k] ?? (/^create/.test(String(k)) ? () => ({ addColorStop() {}, data: new Uint8ClampedArray(4) }) : () => ({ data: new Uint8ClampedArray(4 * 1024 * 1024) })), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, getContext: () => brush }) };
const fake = () => {
  const removed = [];
  const batches = { portable: false, attach: rig => ({ rig, nodes: [], draws: [] }), sync() {}, remove(r) { removed.push(r); } };
  const root = () => new THREE.Group(), fx = { feel: { motion: 1 }, burst() {}, ring() {} };
  const scene = new THREE.Scene();
  return { scene, terrain: new Terrain(scene, MAP, routesOf(MAP), { rig: () => ({ root: root(), parts: {} }) }, batches, fx, new SceneryFade()), removed };
};
const tower = (plotId, type, extra = {}) => ({ plotId, type, level: 1, form: null, reso: false, ...extra });

test('이음의 상태: 비었거나 같은 계열은 dim, 다른 계열은 ready, 짝과 공명이면 reso', () => {
  assert.equal(linkState(null, tower('A', 'sling')), 'dim');
  assert.equal(linkState(tower('A', 'sling'), tower('B', 'sling')), 'dim');
  assert.equal(linkState(tower('A', 'sling'), tower('B', 'hive')), 'ready');
  const lance = tower('A', 'sling', { form: 'lance', reso: true }), partnerOf = form => (form === 'lance' ? 'hive' : null);
  assert.equal(linkState(lance, tower('B', 'hive'), partnerOf), 'reso');
  assert.equal(linkState(tower('B', 'hive'), lance, partnerOf), 'reso');
  assert.equal(linkState(lance, tower('B', 'cannon'), partnerOf), 'ready', '짝이 아닌 이웃의 줄은 금빛이 아니다');
});
test('판마다 제 나무와 제 터: 다른 맵을 보이면 1부 나무는 모두 물러나고, 돌아오면 그대로 돌아온다', () => {
  const { terrain } = fake(), story = terrain.props, first = terrain.shared;
  terrain.reset({ mode: 'story', chapter: 1, openPaths: ['N'], phase: 'build' });
  const shown = first.map(p => p.record.rig.root.visible);
  assert.ok(shown.includes(true));
  assert.equal(terrain.useMap(V5), true);
  terrain.reset({ mode: 'story', chapter: 1, openPaths: ['N'], phase: 'build' });
  assert.ok(first.every(p => !p.record.rig.root.visible), '1부 나무가 새 길 위에 남지 않는다');
  assert.ok(terrain.shared.length > 20 && terrain.shared.every(p => p.d.kind.startsWith('v5')), 'v5 판의 소품은 화면이 놓는다 (view/v5-faces.js): 울타리도 점박이 버섯도 없다');
  assert.ok(terrain.shared.every(p => p.record.rig.root.visible));
  assert.ok(terrain.ground.uniforms.landCh.value.every(ch => ch === 1), '들판 전체가 열린 땅이다');
  assert.ok(terrain.height(4, -14) > 0.6 && terrain.height(-8, -22) === 0);
  terrain.useMap(MAP);
  terrain.reset({ mode: 'story', chapter: 1, openPaths: ['N'], phase: 'build' });
  assert.deepEqual(first.map(p => p.record.rig.root.visible), shown);
  assert.equal(terrain.props.length, story.length);
  assert.deepEqual([...terrain.ground.uniforms.landCh.value], MAP.regions.map(r => r.chapter));
});
test('땅 위의 줄: 이음이 없는 맵은 아무것도 안 그리고, 있으면 한 묶음으로 이음 수만큼 그린다', () => {
  const { scene, terrain } = fake(), links = makeLinks(scene, terrain, { partnerOf: () => 'hive' });
  const s = { mode: 'story', chapter: 1, openPaths: ['N'], phase: 'build', towers: [tower('A', 'sling', { form: 'lance', reso: true }), tower('B', 'hive'), tower('D', 'cannon')] };
  terrain.reset(s);
  links.update(s, null, 0.1);
  assert.equal(links.layer.mesh.visible, false);
  terrain.useMap(V5);
  terrain.reset(s);
  links.update(s, null, 0.1);
  assert.deepEqual(links.states, ['reso', 'ready', 'dim']);
  const { mesh } = links.layer, a = mesh.geometry.attributes.aAlpha.array, plain = [...a.slice(0, 3)];
  assert.ok(mesh.visible && mesh.count > 3 && mesh.count < 12, '언덕에 걸친 줄만 나눈다: ' + mesh.count);
  // 줄은 땅에 묻히지 않는다: 마디의 가운데가 땅보다 높다.
  const m = new THREE.Matrix4(), v = new THREE.Vector3();
  for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m); v.setFromMatrixPosition(m); assert.ok(v.y > terrain.height(v.x, v.z), i + ': ' + v.y); }
  links.update(s, 'B', 0.1);
  assert.ok(a[1] > plain[1] * 1.05 && a[2] < plain[2], '고른 터의 줄은 밝고 나머지는 물러난다');
  terrain.useMap(MAP);
  links.update(s, null, 0.1);
  assert.equal(links.layer.mesh.visible, false);
  links.dispose();
});
