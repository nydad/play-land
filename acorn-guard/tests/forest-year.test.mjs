// 3.7.0 숲의 한 해 (docs/SEQUEL.md F10): the endless forest's year (data/forest-year.js), a pure function of the endless wave k. From k25 a wheel
// of five zones of 24 waves each (솔숲, 꽃밭, 풍차 언덕, 버섯 개울, 겨울숲), 120 waves a year; waves 1-24 have no zone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { YEAR, zoneAt } from '../src/data/forest-year.js';
import { FOREST, epochOf } from '../src/data/endless-forest.js';

const zone = (id, index, year, first, local, epoch) => ({ id, index, year, first, local, epoch });

test('3.7.0 zoneAt: no zone below k25, then 24 waves a zone in the wheel\'s order, four epochs of six waves each, 120 waves a year', () => {
  const TABLE = [
    [-3, null], [0, null], [1, null], [24, null],
    [25, zone('pine', 0, 1, 25, 0, 0)], [30, zone('pine', 0, 1, 25, 5, 0)], [31, zone('pine', 0, 1, 25, 6, 1)],
    [37, zone('pine', 0, 1, 25, 12, 2)], [43, zone('pine', 0, 1, 25, 18, 3)], [48, zone('pine', 0, 1, 25, 23, 3)],
    [49, zone('flower', 1, 1, 49, 0, 0)], [72, zone('flower', 1, 1, 49, 23, 3)],
    [73, zone('windmill', 2, 1, 73, 0, 0)], [96, zone('windmill', 2, 1, 73, 23, 3)],
    [97, zone('brook', 3, 1, 97, 0, 0)], [120, zone('brook', 3, 1, 97, 23, 3)],
    [121, zone('winter', 4, 1, 121, 0, 0)], [126, zone('winter', 4, 1, 121, 5, 0)], [127, zone('winter', 4, 1, 121, 6, 1)],
    [133, zone('winter', 4, 1, 121, 12, 2)], [139, zone('winter', 4, 1, 121, 18, 3)], [144, zone('winter', 4, 1, 121, 23, 3)],
    [145, zone('pine', 0, 2, 145, 0, 0)], [168, zone('pine', 0, 2, 145, 23, 3)], [169, zone('flower', 1, 2, 169, 0, 0)],
    [241, zone('winter', 4, 2, 241, 0, 0)], [264, zone('winter', 4, 2, 241, 23, 3)],
    [265, zone('pine', 0, 3, 265, 0, 0)], [400, zone('pine', 0, 4, 385, 15, 2)],
  ];
  for (const [k, want] of TABLE) assert.deepEqual(zoneAt(k), want, `k${k}`);
  // Wave by wave: a zone runs its 24 waves, then the next one in the wheel begins, and the wheel's turn starts a year. A zone's epoch is the
  // forest's own (data/endless-forest.js epochOf: one board each) counted from the zone's first wave, so a zone shows the boards of
  // first, first+6, first+12 and first+18.
  assert.equal(YEAR.from, FOREST.from);
  let last = null;
  for (let k = YEAR.from; k <= YEAR.from + 3 * YEAR.length; k++) {
    const z = zoneAt(k);
    assert.equal(z.id, YEAR.zones[z.index], `k${k}`);
    assert.equal(z.first + z.local, k, `k${k}`);
    assert.equal(epochOf(k), epochOf(z.first) + z.epoch, `k${k}`);
    if (last && z.local) assert.deepEqual({ ...z, local: z.local - 1, epoch: 0 }, { ...last, epoch: 0 }, `k${k}`);
    if (last && !z.local) {
      assert.equal(z.index, (last.index + 1) % YEAR.zones.length, `k${k}`);
      assert.equal(z.year, last.year + (z.index === 0 ? 1 : 0), `k${k}`);
    }
    assert.equal(zoneAt(k), z, 'the same answer every time');
    last = z;
  }
});
