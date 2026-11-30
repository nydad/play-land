// Node-only CPU timings. Uses real Three.js instance buffers and a counting Canvas2D sink.
// With dependencies available: node tools/bench-effects.mjs [reference acorn-guard directory]
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const root = process.argv[2] ? pathToFileURL(resolve(process.argv[2]) + '/') : new URL('../', import.meta.url);
let seed = 518;
Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const { Effects } = await import(new URL('src/view/effects.js', root));
const { Feel } = await import(new URL('src/view/feel.js', root));
const { Numbers } = await import(new URL('src/view/numbers.js', root));
const THREE = await import('three');

let strokes = 0, clears = 0, images = 0, glyphs = 0;
const ctx = {
  createRadialGradient: () => ({ addColorStop() {} }), measureText: s => ({ width: s.length * 13 }),
  strokeText() { strokes++; }, clearRect(x, y, w, h) { if (w === 390 && h === 844) clears++; }, drawImage() { images++; },
  save() {}, restore() {}, translate() {}, scale() {}, setTransform() {}, fillText() {}, fillRect() {},
  beginPath() {}, moveTo() {}, bezierCurveTo() {}, arc() {}, fill() {}, stroke() {},
};
const canvas = () => ({ style: {}, offsetLeft: 0, offsetTop: 0, setAttribute() {}, after() {}, getContext: () => ctx });
globalThis.document = { createElement: canvas };
globalThis.window = { devicePixelRatio: 3 };
const camera = { camera: new THREE.PerspectiveCamera(), h: 844,
  project(x, y, z, out = {}) { out.x = 190 + x * 8; out.y = 422 + z * 6 - y * 12; out.onScreen = true; return out; } };
const fx = new Effects(new THREE.Scene(), { geometry: () => new THREE.BoxGeometry() }, camera, new Feel(false));
// The glyph atlas paints through this canvas; frames afterwards touch no 2D context at all.
const numbers = new Numbers(null, camera, false, () => ({ width: 1, height: 1, getContext: () => ({ ...ctx, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), lineTo() {}, quadraticCurveTo() {}, closePath() {}, fillText() { strokes++; }, strokeText() { strokes++; } }) }));
numbers.resize(390, 844);
const blast = { x: 0, z: 0, r: 3, power: 0.8, kind: 'mortar' };
const hits = Array.from({ length: 250 }, (_, id) => ({ id, x: Math.sin(id), z: Math.cos(id),
  dmg: 16 + id % 5, dtype: 'blast', crit: id === 83, blocked: false }));
const timings = { particles: [], particleUpdate: [], numbers: [], numberDraw: [] };
let peakParticles = 0, peakLabels = 0;
for (let frame = 0; frame < 720; frame++) {
  if (frame === 240) { strokes = clears = images = 0; glyphs = 0; }
  const start = performance.now();
  fx.beginFrame?.(true);
  if (frame % 12 === 0) {
    fx.explode(blast);
    for (const hit of hits) {
      fx.hit(hit, 1, blast);
      fx.burst('dust', hit.x, 0.15, hit.z, 4, 0xc19970, 1.3);
    }
  }
  const update = performance.now();
  fx.update(1 / 60, { chapter: 4 }, blast);
  const numberStart = performance.now();
  numbers.setBudget?.(true, 1);
  if (frame % 12 === 0) {
    for (const hit of hits) {
      const style = hit.crit ? 'crit' : 'normal';
      if (numbers.addBlast) numbers.addBlast(blast, hit.dmg, 1, style, false, 100, false);
      else numbers.add(hit.id, hit.dmg, 0, 1, 0, style, false, 100, true);
    }
  }
  // Ordinary weapons keep the same mixed target pressure between blast volleys.
  for (let j = 0; j < 8; j++) {
    const id = (frame * 8 + j) % 250;
    numbers.add(id, 8, (id % 11) - 5, 1, id % 19 - 9, 'normal', false, 100);
  }
  const draw = performance.now();
  numbers.update(1 / 60);
  numbers.draw();
  glyphs = Math.max(glyphs, numbers.glyphs);
  const end = performance.now();
  if (frame >= 240) {
    timings.particles.push(numberStart - start);
    timings.particleUpdate.push(numberStart - update);
    timings.numbers.push(end - numberStart);
    timings.numberDraw.push(end - draw);
    peakParticles = Math.max(peakParticles, fx.particles.length);
    peakLabels = Math.max(peakLabels, numbers.pool.filter(n => n.active).length);
  }
}
for (const [work, values] of Object.entries(timings)) {
  values.sort((a, b) => a - b);
  console.log(work, 'mean/p95 ms', (values.reduce((a, b) => a + b) / values.length).toFixed(4),
    values[Math.floor(values.length * .95)].toFixed(4));
}
console.log({ peakParticles, peakLabels, peakGlyphQuads: glyphs, textPaintedAfterWarmup: strokes });
numbers.reset();
for (let i = 0; i < 60; i++) numbers.draw();
console.log({ idleGlyphQuads: numbers.glyphs });
