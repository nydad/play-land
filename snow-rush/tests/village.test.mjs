import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Village, roofY } from '../src/village.js';
import { Journey } from '../src/village-physics.js';
import { craneRoofs, pictures } from '../src/village-party.js';
import { driveJourney } from './village-drive.mjs';

const villages = Array.from({ length: 8 }, (_, t) => new Village(t));
const step = 1 / 120;
const sides = [
  [1, 0],
  [0, -1],
  [-1, 0],
  [0, 1],
];

function street(v, h, dx, dz, gap = 0.92) {
  const j = new Journey(v);
  j.release(0);
  const p = j.me;
  p.x = h.x - dx * (h.w / 2 + gap);
  p.z = h.z - dz * (h.d / 2 + gap);
  p.y = v.ground(p.x, p.z);
  p.houseId = null;
  j.tilt(true);
  assert.equal(v.houseAt(p.x, p.z), null);
  return j;
}

test('each neighbourhood has five different landmarks, solid roof ridges and traversable alleys', () => {
  for (const v of villages) {
    const sites = [v.start, ...v.friends, v.goal];
    assert.equal(new Set(sites.map((p) => p.houseId)).size, 5);
    for (const p of sites) {
      assert.equal(v.houseAt(p.x, p.z).id, p.houseId);
      assert.equal(v.surface(p.x, p.z), p.y);
    }
    for (const h of v.houses) {
      assert.equal(v.houses[h.id], h);
      assert.equal(v.surface(h.x, h.z), h.eave + h.h);
      for (const dx of [-1, 1])
        for (const dz of [-1, 1]) {
          const x = h.x + (dx * h.w) / 2,
            z = h.z + (dz * h.d) / 2;
          assert.equal(v.houseAt(x, z), h);
          assert.equal(v.surface(x, z), h.eave);
          assert.ok(h.eave > v.ground(x, z) && h.base < v.ground(x, z));
          assert.ok(Math.abs(x) <= v.bounds.maxX - 3 && Math.abs(z) <= v.bounds.maxZ - 3);
        }
      for (const n of v.houses.slice(h.id + 1)) {
        const gap = Math.hypot(
          Math.max(0, Math.abs(h.x - n.x) - (h.w + n.w) * 0.5),
          Math.max(0, Math.abs(h.z - n.z) - (h.d + n.d) * 0.5),
        );
        assert.ok(gap >= 3, 'two bowls must be able to pass near ' + h.id + ' / ' + n.id);
      }
    }
  }
});

test('slingshot tension selects one or two roofs and waits for input before moving', () => {
  for (const v of villages)
    for (const power of [0, 0.06, 0.33, 0.51, 0.76, 0.89, 0.9, 1]) {
      const j = new Journey(v);
      j.aim(power, 0);
      j.inputJump();
      j.inputBoost();
      j.update(0.2, 1, 1);
      assert.equal(j.time, 0);
      assert.equal(j.me.y, v.surface(j.me.x, j.me.z));
      j.release(power, 0);
      for (let i = 0; i < 90; i++) j.update(1 / 30);
      assert.equal(j.me.houseId, power === 0 ? v.start.houseId : power < 0.9 ? 1 : v.friends[0].houseId);
      assert.equal(j.me.v, 0);
      assert.deepEqual(j.found, [power >= 0.9, false, false]);
      const events = j.popEvents();
      assert.equal(events.filter((e) => e.type === 'go').length, +!!power);
      assert.equal(events.filter((e) => e.type === 'rescue').length, +(power >= 0.9));
    }
});

test('centering a stick on a fast hop reaches the next house, a slow departure drops into the alley', () => {
  for (const v of villages)
    for (const speed of [0.3, 1]) {
      const j = new Journey(v);
      j.release(0);
      let lifted = false;
      for (let n = 0; n < 320; n++) {
        j.update(1 / 60, 0, lifted ? 0 : -speed);
        if (j.me.air) lifted = true;
      }
      const events = j.popEvents().map((e) => e.type);
      assert.ok(lifted);
      assert.equal(j.me.houseId, speed === 1 ? 1 : null);
      assert.ok(events.includes(speed === 1 ? 'roof' : 'return'));
      assert.ok(!events.includes('bump'));
      assert.equal(j.me.v, 0);
    }
});

test('each village offers a descending terrace chain from a high house via an awning down to the street', () => {
  for (const [i, id, x] of [
    [0, 4, 14],
    [1, 9, -10],
    [2, 3, -12],
    [3, 2, 3],
    [4, 20, -14],
    [5, 21, -12],
    [6, 9, 18],
    [7, 16, 14],
  ]) {
    const v = villages[i],
      h = v.houses[id],
      j = new Journey(v),
      p = j.me;
    j.release(0);
    Object.assign(p, { x, z: h.z, houseId: h.id, y: roofY(h, x, h.z) });
    j.tilt(true);
    const heights = [p.y],
      roofs = [];
    for (let k = 0; k < 500; k++) {
      j.update(step, 0, -1);
      if (j.popEvents().some((e) => e.type === 'land')) {
        assert.ok(p.y < heights.at(-1));
        heights.push(p.y);
        if (p.houseId === null) break;
        roofs.push(p.houseId);
      }
    }
    assert.ok(roofs.length >= 2);
    assert.ok(v.houses[roofs.at(-1)].hutch);
    assert.equal(p.houseId, null);
    assert.equal(p.y, v.ground(p.x, p.z));
    assert.ok(heights[0] - p.y > 6);
  }
});

test('a street jump and one optional second kick can reach every roof from all four sides', () => {
  for (const v of villages)
    for (const h of v.houses)
      for (const [x, z] of sides)
        for (const stick of [1, 0.62]) {
          const j = street(v, h, x, z),
            p = j.me;
          j.inputJump();
          for (let i = 0; i < 245; i++) {
            if (i === 68 && p.air && p.y < h.eave + h.h + 0.2) j.inputJump();
            const d = (h.x - p.x) * x + (h.z - p.z) * z;
            const push = d <= 1.45 ? 0 : stick;
            j.update(step, push * x, push * z);
            if (!p.air) break;
          }
          assert.equal(p.houseId, h.id, 'climb ' + [v.theme, h.id, x, z, stick]);
          assert.equal(p.y, roofY(h, p.x, p.z));
          assert.equal(p.kickReady, false);
        }
});

test('boosting directly at every wall bounces at the rim and cannot enter a house', () => {
  for (const v of villages)
    for (const h of v.houses)
      for (const [x, z] of sides) {
        const j = street(v, h, x, z, 1.6),
          p = j.me;
        j.inputBoost();
        let bump = false;
        for (let i = 0; i < 30; i++) {
          j.update(step, x, z);
          const d = (h.x - p.x) * x + (h.z - p.z) * z - (x ? h.w : h.d) / 2;
          assert.ok(d >= 0.885);
          assert.equal(p.houseId, null);
          if (j.popEvents().some((e) => e.type === 'bump')) {
            assert.ok(p.vx * x + p.vz * z < 0);
            bump = true;
          }
        }
        assert.ok(bump);
      }
});

test('a late kick extends the arc once; a second boost waits for enough energy', () => {
  const r = new Journey(villages[0]);
  r.release(0);
  r.inputJump();
  for (let i = 0; i < 62; i++) r.update(step);
  assert.ok(r.me.vy < 0);
  r.inputJump();
  r.update(step);
  assert.ok(r.me.vy > 0 && !r.me.kickReady);
  r.inputJump();
  for (let i = 0; i < 32; i++) r.update(step);
  assert.equal(r.popEvents().filter((x) => x.type === 'jump').length, 2);
  r.charge = 0.35;
  r.inputBoost();
  r.update(step, 0.1, 0);
  assert.ok(r.me.v > 10 && r.charge < 0.01);
  for (let i = 0; i < 60; i++) r.update(1 / 60, 0.1, 0);
  assert.ok(!r.me.boost);
  r.inputBoost();
  assert.equal(r.popEvents().at(-1).type, 'low');
});

test('motion with the same input does not depend on the rendering rate', () => {
  for (const v of villages) {
    const run = (hz) => {
      const r = new Journey(v);
      r.release(0.94, -0.16);
      for (const [x, z, press] of [
        [0, -1],
        [1, -1, 'inputJump'],
        [0.3, 0.5, 'inputJump'],
        [-1, 0.7, 'inputBoost'],
        [0, 0],
      ]) {
        if (press) r[press]();
        for (let i = 0; i < hz; i++) r.update(1 / hz, x, z);
      }
      return [r.me, r.charge, r.popEvents()];
    };
    const expected = run(120);
    for (const hz of [15, 24, 30, 60, 90]) assert.deepEqual(run(hz), expected);
  }
});

test('all three friends can be rescued before returning home, with keyboard or analog input', () => {
  for (const v of villages)
    for (const hz of [24, 60])
      for (const keyboard of [false, true]) {
        const r = new Journey(v),
          found = [];
        let home = 0;
        for (let n = 0; n < 60 * hz && !r.done; n++) {
          const dt = 1 / hz;
          r.update(dt, ...driveJourney(r, dt, keyboard));
          for (const e of r.popEvents()) {
            if (e.type === 'rescue') found.push(e.index);
            if (e.type === 'finish') {
              assert.equal(found.length, 3);
              home++;
            }
          }
        }
        assert.ok(r.done);
        assert.deepEqual(found.sort(), [0, 1, 2]);
        assert.equal(home, 1);
        assert.equal(r.me.houseId, v.goal.houseId);
        r.inputJump();
        r.inputBoost();
        for (let i = 0; i < 3 * hz; i++) r.update(1 / hz, 1, 1);
        assert.ok(r.finishTime > 2.8);
        assert.equal(r.me.v, 0);
        assert.deepEqual(r.popEvents(), []);
      }
});

test('home cannot finish the adventure before the last rescue', () => {
  for (const v of villages) {
    const r = new Journey(v);
    r.release(0);
    Object.assign(r.me, v.goal);
    r.found[0] = r.found[1] = true;
    r.update(0.2, 0, 0);
    assert.ok(!r.done);
    assert.deepEqual(r.popEvents(), []);
  }
});

test('all three paper cranes are on distinct side routes reachable in one rescue tour', () => {
  assert.equal(villages.length, pictures.length);
  for (const v of villages) {
    const ids = craneRoofs[v.theme];
    const landmarks = [v.start, ...v.friends, v.goal].map((p) => p.houseId);
    assert.equal(new Set([...landmarks, ...ids]).size, 8);
    for (const keyboard of [false, true]) {
      const j = new Journey(v);
      j.release(0);
      const dt = 1 / 30;
      let visits = 0;
      for (let tick = 0; tick < 85 * 30 && !j.done; tick++) {
        const h = v.houses[ids[visits]];
        j.update(dt, ...driveJourney(j, dt, keyboard, h));
        j.popEvents();
        if (h && j.me.houseId === h.id && Math.hypot(j.me.x - h.x, j.me.z - h.z) < 2.5) visits++;
      }
      assert.equal(visits, 3, 'crane route in village ' + v.theme);
      assert.ok(j.done && j.found.every(Boolean) && j.me.houseId === v.goal.houseId);
    }
  }
});

test('the first three directions lead to three different reachable landing roofs', () => {
  for (const v of villages) {
    const landed = new Set();
    for (const x of [-1, 0, 1]) {
      const j = new Journey(v);
      j.release(0);
      for (let k = 0; k < 260; k++) {
        j.update(step, x, -1);
        const p = j.me;
        if (p.houseId === null || p.houseId === v.start.houseId) continue;
        assert.ok(Math.abs(p.yaw - Math.atan2(x, 1)) < 0.03);
        landed.add(p.houseId);
        break;
      }
      assert.ok(j.popEvents().some((e) => e.type === 'roof' && e.transfer));
    }
    assert.equal(landed.size, 3);
  }
});

test('a fast fall just outside the gable settles in the alley without popping sideways', () => {
  // A diagonal kick at the edge of the tall apartment in the second village.
  const v = villages[1],
    j = new Journey(v),
    p = j.me;
  j.release(0);
  const vx = 12.9,
    vz = -21.159;
  Object.assign(p, {
    x: 24.325,
    z: 28.276,
    y: 5.277,
    vx,
    vz,
    vy: -23.25,
    houseId: null,
    v: Math.hypot(vx, vz),
    air: 1.725,
    hang: 1.95,
  });
  for (let i = 0; i < 40 && p.air; i++) {
    const { x, y, z } = p;
    j.update(step, 0.8, -0.6);
    assert.ok(p.y < y && p.y >= v.surface(p.x, p.z));
    assert.ok(Math.hypot(p.x - x, p.z - z) < 0.275);
  }
  assert.equal(p.houseId, null);
  assert.equal(p.y, v.ground(p.x, p.z));
});
