import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { DataUtils } from 'three';
import { Relief, bindRelief, decode } from '../src/sim/dem.js';
import { reliefFile } from '../src/sim/biomes.js';
import { buildTerrain } from '../src/sim/mesh.js';
import { World, SITES } from '../src/sim/world.js';
import { packSurvey } from '../src/sim/survey-vertices.js';
import { packFeatures, unpackFeatures } from '../src/sim/features.js';
import { settlement } from '../src/sim/settlement.js';

function load(id) {
  const bytes = gunzipSync(readFileSync(new URL('../assets/' + reliefFile(id), import.meta.url)));
  const { dem, shade } = decode(bytes, id);
  return { relief: new Relief(dem), shade };
}

test('the WebGL vertex format reconstructs every original position on all sites exactly', () => {
  const from = DataUtils.fromHalfFloat;
  for (let id = 0; id < SITES.length; id++) {
    const { relief, shade } = load(id);
    const { xyz } = buildTerrain(relief, shade);
    const packed = packSurvey(xyz);
    assert.equal(packed.byteLength, (xyz.byteLength * 2) / 3);
    for (let i = 0, k = 0; i < xyz.length; i += 3, k += 4) {
      if (
        from(packed[k]) !== xyz[i] ||
        from(packed[k + 1]) + from(packed[k + 3]) !== xyz[i + 1] ||
        from(packed[k + 2]) !== xyz[i + 2]
      ) {
        assert.fail('WebGL position differs from source survey at site ' + id + ', vertex ' + i / 3);
      }
    }
  }
});

test('worker transfer preserves each contact and appearance field, including empty scenes', () => {
  const copy = (items) => {
    const rows = packFeatures(items);
    const moved = structuredClone(rows, { transfer: [rows.buffer] });
    assert.equal(rows.byteLength, 0);
    return unpackFeatures(moved);
  };
  assert.deepEqual(copy([]), []);
  for (const id of [0, 3]) {
    const { relief, shade } = load(id);
    const { features } = settlement(bindRelief(new World(id), relief), shade);
    assert.deepEqual(copy(features), features);
  }
});
