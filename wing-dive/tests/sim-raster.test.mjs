import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const code = readFileSync(new URL('../src/flight/raster.wasm', import.meta.url));
const api = new WebAssembly.Instance(new WebAssembly.Module(code)).exports;
function frame(w, h) {
  const eye = api.base(),
    color = eye + 80,
    depth = color + w * h * 4;
  const extra = depth + w * h * 4 - api.memory.buffer.byteLength;
  if (extra > 0) api.memory.grow(Math.ceil(extra / 65536));
  new Float32Array(api.memory.buffer, eye, 18).set([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, -1, 64, 6150, 0, 0, 0, 0]);
  api.begin(color, depth, w, h, eye);
  return new Float32Array(api.memory.buffer, depth, w * h);
}

test('a single visible sample keeps a whole software object group, even at partial block edges', () => {
  const w = 97,
    h = 87;
  for (const [x, px] of [
    [0, 48],
    [148, 96],
  ]) {
    const z = frame(w, h);
    z.fill(1 / 80);
    z[w * 43 + px] = 0;
    assert.equal(api.occluded(x, 0, -200, 10, 10), 0);
    z[w * 43 + px] = 1 / 80;
    assert.equal(api.occluded(x, 0, -200, 10, 10), 1);
  }
});

test('software culling forgets old depth and keeps overlapping, near-clipped and tiny views', () => {
  const w = 97,
    h = 87;
  frame(w, h).fill(1 / 80);
  assert.equal(api.occluded(0, 0, -200, 10, 10), 1);
  assert.equal(api.occluded(0, 0, -82, 10, 10), 0);
  frame(w, h);
  assert.equal(api.occluded(0, 0, -200, 10, 10), 0);
  frame(w, h).fill(1);
  assert.equal(api.occluded(0, 0, -4, 10, 10), 0);
  frame(3, 3).fill(1);
  assert.equal(api.occluded(0, 0, -200, 10, 10), 0);
});

test('only the two terrain textures are precomputed when uploaded to software', () => {
  const pixels = 256,
    offset = api.base();
  if (api.memory.buffer.byteLength < offset + 4 * pixels) api.memory.grow(1);
  const rgba = new Uint32Array(api.memory.buffer, offset, pixels);
  const grain = new Float32Array(api.memory.buffer, offset, pixels);
  for (let slot = 0; slot < 5; slot++) {
    for (let i = 0; i < pixels; i++) rgba[i] = 0xff260080 + (i << 8);
    api.texture(slot, 0, offset, 16);
    for (let i = 0; i < pixels; i++) {
      if (slot < 2) {
        const center = slot ? 134 : 151;
        const k = Math.fround(slot ? 0.0056 : 0.0069);
        assert.equal(grain[i], Math.fround((i - center) * k));
      } else assert.equal(rgba[i], 0xff260080 + (i << 8));
    }
  }
});
