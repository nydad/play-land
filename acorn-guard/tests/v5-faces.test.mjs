// 5.0.0 다섯 판의 차림: 소품은 길과 터를 비키고, 옛 울타리와 붉은 버섯은 없으며, 베낀 맵도 제 판을 안다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { V5_MAPS } from '../src/data/v5/maps.js';
import { FACES, dress, roadGap, landmarkSpot, stageOfMap } from '../src/view/v5-faces.js';

test('소품은 v5 것뿐이고 길과 터를 막지 않는다', () => {
  V5_MAPS.forEach((map, i) => {
    const list = dress(map, i + 1);
    assert.ok(list.length > 6, `판 ${i + 1} 소품 ${list.length}`);
    for (const p of list) {
      assert.match(p.kind, /^v5/, p.kind);
      assert.ok(roadGap(map, p.x, p.z) > 1, `판 ${i + 1} ${p.kind} ${p.x},${p.z}`);
      for (const q of map.plots) assert.ok(Math.hypot(q.x - p.x, q.z - p.z) > 1.2, `판 ${i + 1} ${p.kind} 터 ${q.id}`);
    }
  });
});
test('명물은 길 밖에 서고, 다섯 판의 얼굴은 다르다', () => {
  V5_MAPS.forEach((map, i) => { const p = landmarkSpot(map, i + 1); const [x, z] = Array.isArray(p) ? p : [p.x, p.z]; assert.ok(roadGap(map, x, z) > 1.3, `판 ${i + 1}`); });
  assert.equal(new Set(FACES.map(f => JSON.stringify(f.line))).size, 5);
});
test('길 하나를 더한 베낀 맵도 제 판의 얼굴을 쓴다', () => {
  V5_MAPS.forEach((map, i) => assert.equal(stageOfMap({ ...map, paths: [...map.paths, { id: 'Z', points: [[0, 0], [1, 1]] }] }), i + 1));
});
