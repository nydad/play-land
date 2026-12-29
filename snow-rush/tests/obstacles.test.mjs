import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Race } from '../src/race.js';
import { STEP } from '../src/recording.js';
import { RIM, checkMiss, obstacle, resolveObstacles, sweep } from '../src/obstacles.js';
import { resolveContacts } from '../src/contact.js';

function race(id) {
  const r = new Race(id, 0, false);
  r.time = 3;
  r.started = true;
  return r;
}

test('a full-depth sweep hits the front of a fence or rooftop unit and clears its rounded corners', () => {
  for (const type of ['fence', 'rock']) {
    const o = obstacle({ type, width: 5 }, true);
    const entry = sweep(o, 0, -5, 0, 10, 0);
    assert.ok(Math.abs(entry * 10 - (5 - o.depth - RIM)) < 1e-8);
    assert.ok(sweep(o, o.radius + 0.8, o.depth + 0.8, 0, 0, 0) > 1);
    assert.equal(sweep(o, o.radius + 0.4, o.depth + 0.4, 0, 0, 0), 0);
    assert.ok(sweep(o, 0, -5, 0, 10, o.height) > 1);
  }
});

test('a mountain rock has two low shoulders and a narrower crown', () => {
  const o = obstacle({ type: 'rock', width: 5 }, false);
  for (const [x, z] of [
    [-1.65, -2.6],
    [1.4, -2.77],
  ]) {
    assert.equal(sweep(o, x, z, 0, 0, 0), 0);
    assert.ok(sweep(o, x, z, 0, 0, 1.9) > 1);
  }
  assert.equal(sweep(o, 0, 0, 0, 0, 2.9), 0);
  assert.ok(sweep(o, o.radius, 0, 0, 0, 3) > 1);
});

test('all twelve courses release the tub after frontal and oblique impacts, even in a narrow paired gate', () => {
  for (let id = 0; id < 12; id++) {
    const r = race(id),
      c = r.course,
      initial = { ...r.me };
    assert.ok(c.obstacles.length);
    for (const o of c.obstacles) {
      for (const approach of [0, -0.61, 0.61, -0.95, 0.95, -1.08, 1.08]) {
        const x = o.x + approach * o.radius,
          s = o.s - 4;
        const deck = c.deck(s, x);
        if (Math.abs(x) > c.width(o.s) - 0.71 || deck !== c.deck(o.s, o.x)) continue;
        const p = r.me;
        Object.assign(p, initial, { x, s, deck, v: 55, item: c.items.indexOf(o.source) });
        r.time = 3;
        r.stats.hits = r.stats.edges = r.stats.near = 0;
        const label = 'course ' + id + ', ' + o.type + ' at ' + o.s + ' m, relative offset ' + approach;
        const gates = c.obstacles.filter((other) => other.s === o.s);
        for (let n = 0; n < 150 && p.s < o.s + 4.2; n++) {
          const oldS = p.s,
            oldX = p.x;
          r.time += STEP;
          r.tickRider(p, 0, STEP);
          r.popEvents();
          assert.ok(p.s >= oldS && p.s - oldS < 0.65, label);
          assert.ok(Math.abs(p.x - oldX) < 0.38 && Math.abs(p.x) <= c.width(p.s) - 0.67, label);
          for (const gate of gates) {
            const height = p.deck + p.y + p.onRamp - c.deck(gate.s, gate.x);
            if (height >= -0.67) assert.notEqual(sweep(gate, p.x - gate.x, p.s - gate.s, 0, 0, height), 0, label);
          }
        }
        assert.ok(p.s >= o.s + 4.2, label);
        assert.equal(r.stats.hits, 1, label);
        assert.equal(r.stats.near, 0, label);
        assert.equal(r.stats.edges, 0, label);
      }
    }
  }
});

test('a rival side shove next to a barrier gives the free tub the remaining displacement', () => {
  const r = race(0),
    o = r.course.obstacles[0];
  r.riders.length = 2;
  const [a, b] = r.riders;
  const edge = o.x - o.radius - RIM;
  Object.assign(a, { x: edge - 0.012, s: o.s, v: 37 });
  Object.assign(b, { x: a.x - 1.58, s: o.s, v: 37, vx: 12 });
  resolveContacts(r, STEP);
  assert.equal(r.stats.bumps, 1);
  assert.ok(a.x < edge && a.x - b.x >= RIM * 2 - 1e-6);
  assert.ok(sweep(o, a.x - o.x, 0, 0, 0, 0) > 1);
  assert.equal(r.stats.hits, 0);
});

test('six riders at mixed launch speeds can clear a paired barrier without a shove through either side', () => {
  const r = race(2),
    c = r.course;
  const gate = c.obstacles.filter((o) => o.s === 452);
  assert.equal(gate.length, 2);
  const o = gate.find((item) => item.type === 'rock');
  for (const p of r.riders) {
    const s = o.s - 4.5 - Math.floor(p.id / 2) * 1.9;
    const x = o.x + (p.id % 2 ? 0.92 : -0.92);
    Object.assign(p, { x, s, v: 30 + p.id * 9, item: c.items.indexOf(o.source) });
  }
  for (let n = 0; n < 150; n++) {
    r.time += STEP;
    for (const p of r.riders) {
      const oldS = p.s;
      r.tickRider(p, 0, STEP);
      assert.ok(p.s >= oldS);
    }
    resolveContacts(r, STEP);
    for (const p of r.riders) {
      assert.ok(Math.abs(p.x) <= c.width(p.s) - 0.67);
      for (const other of gate) {
        assert.notEqual(sweep(other, p.x - other.x, p.s - other.s, 0, 0, p.y), 0);
      }
    }
  }
  assert.ok(r.riders.every((p) => p.s > o.s + 4.2));
  assert.ok(r.stats.bumps > 0 && r.stats.hits === 1);
});

test('landing against a low shoulder bounces at local height without snapping to the top of the rock', () => {
  const r = race(0),
    p = r.me;
  const o = r.course.obstacles.find((a) => a.round);
  const x = o.x - 3.36,
    s = o.s - 0.596;
  Object.assign(p, { x, s: s + 0.2, v: 24, air: 0.5, y: 1.63, vy: -15 });
  resolveObstacles(r, p, s, x, 1.76, STEP);
  assert.equal(r.stats.hits, 1);
  assert.ok(p.s >= s && p.y > 1.74 && p.y < 1.93 && p.vy > 0);
  assert.ok(sweep(o, p.x - o.x, p.s - o.s, 0, 0, p.y) > 1);
});

test('landing on a rooftop unit bounces once above the roof and invalidates the trick', () => {
  const r = race(3),
    p = r.me;
  const o = r.course.obstacles.find((a) => a.type === 'rock');
  const top = r.course.deck(o.s, o.x) + o.height;
  Object.assign(p, { x: o.x, s: o.s, v: 40, deck: 0, y: top - 0.04, air: 0.5, vy: -8, trickReady: true });
  resolveObstacles(r, p, o.s - 0.33, o.x, top + 0.04, STEP);
  assert.equal(r.stats.hits, 1);
  assert.equal(p.deck, 0);
  assert.ok(p.y > top && p.vy > 0 && p.air > 0);
  assert.ok(p.failedTrick && !p.trickReady);
  for (let i = 0; i < 100; i++) {
    r.time += STEP;
    r.tickRider(p, 0, STEP);
  }
  assert.equal(r.stats.hits, 1);
  assert.equal(r.stats.near, 0);
  assert.ok(p.s > o.s + 5 && !p.air);
});

test('a landing beyond the far rim is clean, and a street bypass below a vent cannot earn a near miss', () => {
  for (const street of [false, true]) {
    const r = race(3),
      p = r.me;
    const o = r.course.obstacles.find((a) => a.type === 'rock');
    const top = r.course.deck(o.s, o.x) + o.height;
    const end = o.s + o.depth + RIM;
    Object.assign(p, { x: o.x, s: end + 0.32, v: 42, deck: 0, y: street ? 0 : top - 0.02, vy: -8 });
    resolveObstacles(r, p, end - 0.03, o.x, street ? 0 : top + 0.06, STEP);
    assert.equal(r.stats.hits, 0);
    checkMiss(r, p, end - 0.03);
    checkMiss(r, p, end + 0.3);
    assert.equal(r.stats.near, street ? 0 : 1);
  }
});
