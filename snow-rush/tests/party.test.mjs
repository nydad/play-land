import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadAlbum, createJourney, follow, nearest, aimAt } from '../src/village-party.js';
import { canEquip } from '../src/progression.js';
import { validTrail } from '../src/trails.js';
import { Village } from '../src/village.js';
const opts = { kit: 0, trail: 0, settings: { motion: true } };
function assertPerched(j) {
  const { village: v, me: p } = j;
  for (const [n, i] of j.order.entries()) {
    const b = j.companions[i];
    assert.equal(b.air, false);
    assert.equal(v.houseAt(b.x, b.z)?.id ?? null, p.houseId);
    assert.ok(Math.abs(v.surface(b.x, b.z) - b.y) < 0.01);
    assert.ok(Math.hypot(p.x - b.x, p.z - b.z) > 1);
    for (const m of j.order.slice(0, n)) {
      const q = j.companions[m];
      assert.ok(Math.hypot(q.x - b.x, q.z - b.z) > 0.76);
    }
  }
}
test('invalid checkpoints reset independently and never unlock equipment', () => {
  const a = loadAlbum({
    theme: -1,
    keeps: [
      { roof: 99, saved: 7, complete: 123, cranes: 12 },
      { roof: 0, saved: 2, cranes: 3 },
      { roof: -2, saved: 1 },
    ],
  });
  assert.equal(a.theme, 0);
  assert.equal(a.keeps.length, 8);
  assert.deepEqual(a.keeps[0], { roof: null, saved: 0, complete: false, cranes: 0 });
  assert.equal(a.keeps[1].saved, 2);
  assert.equal(a.keeps[2].roof, null);
  assert.ok(!canEquip(1, 0, a));
  for (let i = 0; i < 8; i++) {
    a.keeps[i].cranes = 7;
    if (i < 3) assert.ok(canEquip(i + 1, 0, a));
    else assert.equal(validTrail(i - 2, 0, a), i - 2);
  }
  assert.equal(validTrail(5, 60), 0);
});
test('every roof bookmark restores the flock and camera independently of the rendering mode', () => {
  const a = loadAlbum();
  let count = 0;
  for (let i = 0; i < 8; i++) {
    a.theme = i;
    for (const h of new Village(i).houses) {
      Object.assign(a.keeps[i], { roof: h.id, saved: 7 });
      const j = createJourney(a, opts);
      assert.equal(j.me.houseId, h.id);
      assert.equal(j.me.y, h.eave + h.h);
      assert.deepEqual(j.order, [0, 1, 2]);
      assert.equal(nearest(j), 3);
      assertPerched(j);
      for (const [w, t] of [
        [320, 568],
        [844, 390],
        [1920, 1080],
      ]) {
        j.lens.resize(w, t);
        j.lens.tick(j, 0);
        const p = j.lens.project(j.me.x, j.me.y, j.me.z);
        assert.ok(p.visible && p.x > 0 && p.x < w && p.y > 0 && p.y < t);
      }
      count++;
    }
  }
  assert.equal(count, 492);
});
test('after a long leap the chicks finish their jump even if the player stops', () => {
  for (const hz of [24, 30, 60, 120])
    for (let i = 0; i < 8; i++) {
      const j = createJourney(loadAlbum({ theme: i }), opts);
      j.release(1);
      for (let n = 0; n < 4 * hz; n++) {
        j.update(1 / hz);
        follow(j, 1 / hz, j.popEvents());
      }
      assert.deepEqual(j.order, [0]);
      assertPerched(j);
      aimAt(j, 0);
      assert.notEqual(j.tracking, 0);
      assert.ok(j.lens.lookAt === j.village.friends[nearest(j)]);
    }
});
