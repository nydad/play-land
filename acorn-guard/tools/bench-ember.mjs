// Node-only CPU and allocation timings of the ember patches' view (3.2.0): nine ember patches, three hundred bodies, on the real Effects layers
// with a stub camera. Compares a reference tree (an older build, whose AwakenFx mirrors `ability` events) with this one (it reads the sim's
// field list): node tools/bench-ember.mjs [reference acorn-guard directory] [--tier=0|1|2]
//   tier 0: the full rung, 1: the phone (economy) rung, 2: the crowded rung (view/tiers.js).
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const args = process.argv.slice(2), tier = Number((args.find(a => a.startsWith('--tier=')) ?? '--tier=0').slice(7));
const ref = args.find(a => !a.startsWith('--'));
const root = ref ? pathToFileURL(resolve(ref) + '/') : new URL('../', import.meta.url);
let seed = 518;
Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => new Proxy({ createRadialGradient: () => ({ addColorStop() {} }) }, { get: (t, k) => t[k] ?? (() => {}), set: () => true }) }) };
globalThis.window = { devicePixelRatio: 3 };
const THREE = await import('three');
const { Effects } = await import(new URL('src/view/effects.js', root));
const { Feel } = await import(new URL('src/view/feel.js', root));
const { AwakenFx } = await import(new URL('src/view/awaken-fx.js', root));
const camera = new THREE.PerspectiveCamera(50, 390 / 844, 0.1, 400);
camera.position.set(0, 24, 18); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
const cameraFollow = { camera, h: 844, project: (x, y, z, out = {}) => { out.onScreen = true; return out; } };
const fx = new Effects(new THREE.Scene(), { geometry: () => new THREE.BoxGeometry() }, cameraFollow, new Feel(false));
const added = [];
const numbers = { add: (...a) => added.push(a) };
const frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
const bodies = Array.from({ length: 300 }, (_, i) => ({ id: i + 1, x: (i % 30) * 1.1 - 16, z: Math.floor(i / 30) * 2.6 - 12, size: 0.5, hp: 10, y: 0, type: 'beetle' }));
const enemies = { frustum, headHeight: () => 1 };
const awaken = new AwakenFx(fx, { height: () => 0 }, enemies, numbers);
const modern = typeof awaken.mark === 'function';
const fields = Array.from({ length: 9 }, (_, i) => ({ kind: 'ember', owner: 1, x: (i % 3) * 8 - 8, z: Math.floor(i / 3) * 7 - 7, r: i % 2 ? 2.8 : 2.2, t: 1e9, clock: 0, period: 0.5, p: null, slow: 0, freeze: 0 }));
if (!modern) for (const f of fields) awaken.event({ id: 'ember', x: f.x, z: f.z, r: f.r, t: 1e9, tier: 1 });
const frameOf = () => {
  fx.beginFrame(tier > 0, tier > 1);
  if (modern) { awaken.mark(fields, bodies); awaken.update(1 / 60, fields, bodies); } else awaken.update(1 / 60);
  fx.update(1 / 60, { chapter: 4 }, { x: 0, z: 0 });
};
for (let i = 0; i < 240; i++) frameOf();
const times = [];
const count = { marks: 0, flames: 0, glows: 0, clouds: 0, drops: 0 };
const heap0 = (globalThis.gc?.(), process.memoryUsage().heapUsed);
for (let i = 0; i < 1200; i++) {
  const t = performance.now();
  fx.beginFrame(tier > 0, tier > 1);
  if (modern) { awaken.mark(fields, bodies); awaken.update(1 / 60, fields, bodies); } else awaken.update(1 / 60);
  const u = performance.now();
  // instances submitted this frame, before Effects.update flushes them
  if (i === 600) for (const [k, layer] of [['marks', fx.ringLayer], ['flames', fx.flames], ['glows', fx.glows], ['clouds', fx.clouds], ['drops', fx.pieces.drop]]) count[k] = layer?.count ?? 0;
  fx.update(1 / 60, { chapter: 4 }, { x: 0, z: 0 });
  times.push(u - t);
}
const heap1 = process.memoryUsage().heapUsed;
times.sort((a, b) => a - b);
console.log(ref ? 'reference ' + ref : 'this tree', 'tier', tier, modern ? '(reads the field list)' : '(mirrors events)');
console.log('AwakenFx frame ms mean/p95/max', (times.reduce((a, b) => a + b) / times.length).toFixed(4), times[Math.floor(times.length * .95)].toFixed(4), times.at(-1).toFixed(4));
console.log('instances this frame', count, 'live particles', fx.particles.length);
console.log('heap growth over 1200 frames (MiB, noisy: no gc unless run with --expose-gc)', ((heap1 - heap0) / 1048576).toFixed(2), 'burn numbers shown', added.length);
