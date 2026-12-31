import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { BIOMES, reliefFile } from '../src/sim/biomes.js';
import { buildBridges, uploadBridges } from '../src/sim/bridge-art.js';
import { bindRelief, decode, Relief } from '../src/sim/dem.js';
import { H, W } from '../src/sim/fields.js';
import { ARCH_STEPS, RAIL_WIDTH, barrel, spansFor } from '../src/sim/spans.js';
import { compileSpans, sweepSpans } from '../src/sim/vaults.js';
import { World } from '../src/sim/world.js';

const wasm = new WebAssembly.Module(readFileSync(new URL('../src/flight/raster.wasm', import.meta.url)));
const api = new WebAssembly.Instance(wasm).exports;

function modelAt(info, photo) {
  const raw = gunzipSync(readFileSync(new URL('../assets/' + reliefFile(info.id), import.meta.url)));
  const { dem } = decode(raw, info.id);
  const world = bindRelief(new World(info.id), new Relief(dem));
  return { world, spans: spansFor(world), hulls: compileSpans(world), models: buildBridges({ info, world, photo }) };
}

// Cast along Y using the actual triangles, including winding. The swept
// collision query below knows nothing about the renderer's vertices.
function vertical({ vertices: p, indices: ids }, x, z, sign) {
  let nearest = Infinity;
  for (let i = 0; i < ids.length; i += 3) {
    const a = ids[i] * 9,
      b = ids[i + 1] * 9,
      c = ids[i + 2] * 9;
    const ux = p[b] - p[a],
      uz = p[b + 2] - p[a + 2],
      vx = p[c] - p[a],
      vz = p[c + 2] - p[a + 2];
    const det = ux * vz - uz * vx;
    if (det * sign <= 0) continue;
    const dx = x - p[a],
      dz = z - p[a + 2];
    const u = (dx * vz - dz * vx) / det,
      v = (ux * dz - uz * dx) / det;
    if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue;
    const y = p[a + 1] + u * (p[b + 1] - p[a + 1]) + v * (p[c + 1] - p[a + 1]);
    nearest = Math.min(nearest, sign * y);
  }
  return nearest * sign;
}

test('rendered crowns, vaults, decks and parapets coincide with swept contacts on every site', () => {
  const photo = new Uint8Array(W * H * 4);
  for (const info of BIOMES) {
    const { spans, hulls, models } = modelAt(info, photo);
    assert.equal(models.length, spans.length);
    for (const [i, b] of spans.entries()) {
      const check = (u, d, sign) => {
        const x = b.x + u,
          z = b.z + d,
          near = b.y - sign * (b.rise + 15),
          far = b.y + sign * (b.rise + 15);
        // A tiny positive sphere also tests the edge sweeps at spring points.
        const hit = { t: 2 };
        sweepSpans(hulls, x, near, z, x, far, z, 0.0001, hit);
        const y = vertical(models[i], x, z, sign);
        const expected = near + (far - near) * hit.t;
        assert.ok(
          hit.t <= 1 && Math.abs(y - expected) < 0.01,
          ['site', info.id, 'span', i, 'offsets', u, d, 'ray', sign, 'mesh', y, 'sweep', expected].join(' '),
        );
      };
      for (let j = -(b.count - 1) / 2; j <= (b.count - 1) / 2; j++) {
        let v = barrel(b, j, 0);
        for (let k = 1; k <= ARCH_STEPS; k++) {
          const next = barrel(b, j, k);
          assert.ok(v.u < next.u);
          const u = v.u * 0.357 + next.u * 0.643;
          check(u, b.depth * (k % 2 ? 0.33 : -0.46), 1);
          check(u, 0, -1);
          v = next;
        }
      }
      if (b.style !== 'rock') {
        for (const s of [-1, 1]) check(0, (s * (b.depth - RAIL_WIDTH)) / 2, -1);
      }
    }
  }
});

test('raster uploads preserve positions, colors and winding while sharing point scratch memory', () => {
  const photo = new Uint8Array(W * H * 4);
  for (const info of BIOMES) {
    const { models } = modelAt(info, photo);
    let cursor = api.base();
    const allocate = (n) => {
      const start = cursor;
      cursor += (n + 15) & ~15;
      if (cursor > api.memory.buffer.byteLength)
        api.memory.grow(Math.ceil((cursor - api.memory.buffer.byteLength) / 65536));
      return start;
    };
    const objects = uploadBridges(api, allocate, models);
    for (const [i, row] of objects.entries()) {
      const { vertices, indices } = models[i];
      assert.equal(row.material, 0);
      assert.equal(row.scratch, objects[0].scratch);
      assert.equal(row.elements, indices.length);
      assert.ok(vertices.length / 9 < 65536);
      const p = new Float32Array(api.memory.buffer, row.v, vertices.length);
      const ids = new Uint32Array(api.memory.buffer, row.ii, row.elements);
      for (let k = 0; k < ids.length; k++)
        if (ids[k] !== indices[k] || ids[k] * 9 >= p.length) assert.fail('bad triangle index');
      for (let k = 0; k < p.length; k += 9) {
        if (
          Math.abs(p[k] - row.x) > row.rx + 0.001 ||
          Math.abs(p[k + 1] - row.y) > row.ry + 0.001 ||
          Math.abs(p[k + 2] - row.z) > row.rz + 0.001
        )
          assert.fail('vertex outside culling bounds');
        for (let lane = 0; lane < 9; lane++) {
          const v = p[k + lane];
          if (!Number.isFinite(v)) assert.fail('non-finite raster vertex');
          if ((lane < 3 || (lane > 4 && lane < 8)) && v !== vertices[k + lane]) assert.fail('raster vertex mismatch');
        }
      }
    }
  }
});
