// Headless scene inventory and coin CPU time. Run with the locked render dependencies available.
// node tools/bench-render.mjs [reference acorn-guard directory]
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import * as THREE from 'three';
const root = process.argv[2] ? pathToFileURL(resolve(process.argv[2]) + '/') : new URL('../', import.meta.url);
const moduleOf = name => import(new URL('src/' + name + '.js', root));
const { Stage } = await moduleOf('view/renderer');
const { MAP } = await moduleOf('data/map');
const { CameraFollow, routesOf } = await moduleOf('view/camera');
const { Terrain } = await moduleOf('view/terrain');
const { Assets, RigBatches } = await moduleOf('view/art');
const { SceneryFade } = await moduleOf('view/scenery-fade');
const { Items } = await moduleOf('view/items');
const { Village } = await moduleOf('view/village');
const { practiceSim } = await moduleOf('game/practice');

const noop = () => {};
const sink = new Proxy({}, { get: (target, key) => target[key] ??
  (key === 'createRadialGradient' || key === 'createLinearGradient' ? () => ({ addColorStop: noop }) : noop) });
globalThis.document = { createElement: () => ({ style: {}, getContext: () => sink }) };
globalThis.window = { devicePixelRatio: 3, innerWidth: 390, innerHeight: 844 };
const state = practiceSim(5, { seed: 1 }).state;
const scene = new THREE.Scene(), scenery = new SceneryFade();
const batches = new RigBatches(scene, scenery), assets = new Assets(), routes = routesOf(MAP);
const fx = new Proxy({ feel: { motion: 1, flash: 1 } }, { get: (target, key) => target[key] ?? noop });
const terrain = new Terrain(scene, MAP, routes, assets, batches, fx, scenery);
terrain.reset(state);
const village = new Village(assets, batches, terrain, fx, { byId: new Map() });
village.reset(state);
for (const t of state.towers) { t.buildT = 2; t.fireT = 10; }
village.update(state, 0, 0, false);
const rigs = [...village.towers.values()], skins = rigs.flatMap(rig => rig.skins);
const groups = new Set(rigs.flatMap(rig => rig.nodes.map(node => node.mesh)));
console.log({ towers: rigs.length, skinnedTowerMeshes: skins.length, towerMeshes: skins.length + groups.size,
  towerShadowMeshes: skins.filter(skin => skin.mesh.castShadow).length + [...groups].filter(g => g.castShadow).length,
  laneMaskSide: terrain.ground.uniforms.laneMask.value.image.width });
const items = new Items(scene, assets, batches, terrain, fx);
state.phase = 'wave';
state.coins = Array.from({ length: 250 }, (_, i) => ({ id: i + 1, x: -23 + (i * 83 % 480) / 10,
  z: -31 + (i * 79 % 425) / 10, y: 0, value: 12, age: 5, state: 'rest' }));

for (const [w, h] of [[390, 844], [740, 360]]) {
  const follow = new CameraFollow(MAP, routes);
  follow.resize(w, h);
  follow.overview = false;
  follow.update(state, 1 / 60, { x: 0, z: 0, roll: 0, level: 0 });
  const camera = follow.camera;
  const frustum = new THREE.Frustum().setFromProjectionMatrix(
    new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const sun = new THREE.DirectionalLight(), sunOffset = new THREE.Vector3(-19, 32, 14);
  if (terrain.cullHorizon) {
    sun.shadow.mapSize.setScalar(512);
    sun.position.copy(sunOffset).multiplyScalar(2.8);
    sun.shadow.camera.far = 180;
    sun.updateMatrixWorld();
    sun.target.updateMatrixWorld();
    sun.shadow.updateMatrices(sun);
    terrain.cullHorizon(frustum, false);
    terrain.setOuterShadows(false);
  } else sun.shadow.mapSize.setScalar(1024);
  Stage.prototype.lightAt.call({ camera, lights: { sun, sunOffset },
    lightRay: new THREE.Vector3(), lightCorner: new THREE.Vector3() }, follow.point, follow.distance);
  sun.updateMatrixWorld();
  sun.target.updateMatrixWorld();
  sun.shadow.updateMatrices(sun);
  let treeCasterTriangles = 0;
  for (const { d, record } of terrain.props) {
    if (!record.rig.root.visible || !/^(maple|pine)/.test(d.kind)) continue;
    for (const { mesh, node } of record.nodes) {
      if (!mesh.castShadow) continue;
      const geo = node.geometry;
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      if (sun.shadow.getFrustum().intersectsSphere(geo.boundingSphere.clone().applyMatrix4(node.matrixWorld)))
        treeCasterTriangles += geo.index.count / 3;
    }
  }
  const times = [];
  for (let i = 0; i < 320; i++) {
    const start = performance.now();
    items.update(state, 1 / 60, i / 60, frustum);
    if (i >= 100) times.push(performance.now() - start);
  }
  times.sort((a,b) => a - b);
  console.log({ w, h, horizonMeshes: terrain.horizon.filter(mesh => mesh.visible && frustum.intersectsObject(mesh)).length,
    treeCasterTriangles, drawnCoins: items.layers.map.get('acornCoin').mesh.count,
    coinUpdateMedianMs: times[Math.floor(times.length / 2)] });
}
