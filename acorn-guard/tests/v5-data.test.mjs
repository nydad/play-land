// 5.0.0 데이터 (docs/V5.md §1-§3): 아홉 종류, 열여덟 갈래, 열여덟 완성형, 다섯 판의 지도와 웨이브.
import test from 'node:test';
import assert from 'node:assert/strict';
import { V5_TOWERS, V5_FORMS, V5_FINALES } from '../src/data/v5/towers.js';
import { V5_STAGES } from '../src/data/v5/stages.js';
import { V5_RULES, V5_TAGS, V5_MATCH } from '../src/data/v5/tuning.js';
import { roadGap } from '../src/data/v5/maps.js';
import { ENEMIES } from '../src/data/enemies.js';
import { CAMPAIGNS } from '../src/data/campaigns.js';
import { TOWER_ORDER } from '../src/data/towers.js';

test('v5: 종류마다 갈래 둘, 갈래마다 완성형 하나, 완성형마다 다른 종류의 짝', () => {
  assert.deepEqual(Object.keys(V5_TOWERS).sort(), [...TOWER_ORDER].sort());
  assert.equal(V5_FINALES.length, 18); assert.equal(Object.keys(V5_FORMS).length, 36);
  for (const f of Object.values(V5_TOWERS)) {
    const two = Object.values(f.forms).filter(x => x.stage === 2), three = Object.values(f.forms).filter(x => x.stage === 3);
    assert.equal(two.length, 2, f.family);
    assert.deepEqual(three.map(x => x.from).sort(), two.map(x => x.id).sort());
    for (const x of three) { assert.notEqual(x.partner, f.family); assert.ok(V5_TOWERS[x.partner]); assert.ok(x.ability && x.reso && x.resoText, x.id); }
    for (const x of [f, ...two, ...three]) for (const tag of [...x.beats, ...x.loses]) assert.ok(V5_TAGS[tag], x.id + ' ' + tag);
    // 누적 값 1 : 2.6 : 6.2.
    const sum = f.baseCost + two[0].cost + three[0].cost;
    assert.ok(Math.abs((f.baseCost + two[0].cost) / f.baseCost - 2.6) < 0.06 && Math.abs(sum / f.baseCost - 6.2) < 0.1, f.family);
  }
});
test('v5: 글은 짧은 -다체다', () => {
  const texts = [...Object.values(V5_FORMS).flatMap(f => [f.desc, f.resoText].filter(Boolean)), ...V5_STAGES.flatMap(s => [s.chapter.intro, s.chapter.clear, ...s.risks.map(r => r.desc)])];
  for (const t of texts) { assert.doesNotMatch(t, /요[.!?]?$|요[.!?] |니다/u, t); assert.doesNotMatch(t, /\p{Extended_Pictographic}/u, t); }
});
test('v5: 지도: 터는 길에서 비키고, 이음은 9m쯤이고, 외딴 터가 없다', () => {
  for (const stage of V5_STAGES) {
    const map = stage.data.MAP, at = new Map(map.plots.map(p => [p.id, p])), linked = new Set(map.links.flat()), { minX, maxX, minZ, maxZ } = map.bounds;
    for (const p of map.plots) {
      assert.ok(roadGap(map, p.x, p.z) >= 2.4, stage.id + p.id); assert.ok(linked.has(p.id), stage.id + p.id + ' 외딴 터');
      assert.ok(p.x > minX && p.x < maxX && p.z > minZ && p.z < maxZ);
      for (const q of map.plots) if (p.id < q.id) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= 3.2, stage.id + p.id + q.id);
    }
    for (const [a, b] of map.links) assert.ok(Math.hypot(at.get(a).x - at.get(b).x, at.get(a).z - at.get(b).z) <= 9.2, stage.id + a + b);
    // 길마다 2m 걸음의 80%는 어느 터의 1단 사거리(7m) 안이다.
    for (const path of map.paths) {
      let all = 0, seen = 0;
      for (let i = 1; i < path.points.length; i++) { const [ax, az] = path.points[i - 1], [bx, bz] = path.points[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2); for (let k = 0; k < n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; all++; if (map.plots.some(p => Math.hypot(p.x - x, p.z - z) <= 7)) seen++; } }
      assert.ok(seen >= 0.8 * all, `${stage.id}${path.id} ${seen}/${all}`);
    }
  }
});
test('v5: 셋째 웨이브부터 한 위협이 체력의 60%를 넘지 않는다', () => {
  const kind = type => { const t = ENEMIES[type].traits; return ['flying', 'hidden', 'armored', 'swarm', 'rolling', 'fast'].find(x => t.includes(x)) ?? 'plain'; };
  for (const { id, data } of V5_STAGES) {
    assert.equal(data.WAVES[0].length, 7);
    data.WAVES[0].forEach((w, i) => {
      if (i < 2) return;
      const sum = {};
      for (const x of w.groups) if (!ENEMIES[x.enemy].boss) sum[kind(x.enemy)] = (sum[kind(x.enemy)] ?? 0) + V5_RULES.hp[x.enemy] * x.count * x.hpScale * (x.elite ? V5_RULES.eliteHp : 1);
      const all = Object.values(sum).reduce((a, b) => a + b), [top, most] = Object.entries(sum).sort((a, b) => b[1] - a[1])[0];
      assert.ok(most <= 0.6 * all, `S${id} ${i + 1}: ${top} ${Math.round(100 * most / all)}%`);
    });
  }
});
test('v5: 위험은 3·5웨이브 앞 (4판은 소나무가 있어 한 번), 두 웨이브 뒤에 치르고, 나오는 동물마다 체력·도토리·자루가 있다', () => {
  for (const s of V5_STAGES) {
    assert.deepEqual(s.risks.map(r => [r.wave, r.due, r.reward.acorns, r.reward.draft]), s.id === 4 ? [[3, 5, 80, 1]] : [[3, 5, 80, 1], [5, 7, 120, 1]]);
    assert.equal(s.risks.some(r => r.more.some(g => !g.risk)), false);
    for (const x of [...s.data.WAVES[0].flatMap(w => w.groups), ...s.risks.flatMap(r => r.more)]) {
      assert.ok(V5_RULES.hp[x.enemy] > 0 && x.enemy in V5_RULES.coins, x.enemy); assert.ok(ENEMIES[x.enemy].boss ? V5_RULES.bossBite[x.enemy] : V5_RULES.sacks[x.enemy], x.enemy);
      assert.ok(s.data.MAP.paths.some(p => p.id === x.path), s.id + x.path);
    }
  }
});
test('v5: 규칙은 v5에만 달려 있다', () => {
  for (const [id, c] of Object.entries(CAMPAIGNS)) assert.equal(!!c.v5, id === 'v5', id);
  for (const row of Object.values(V5_MATCH)) for (const v of Object.values(row)) assert.ok(v >= V5_RULES.floor && v <= V5_RULES.ceil);
});
