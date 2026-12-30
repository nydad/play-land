import test from 'node:test';
import assert from 'node:assert/strict';
import { FlightWorld } from '../src/flight/world.js';
import { Flight } from '../src/flight/physics.js';
import { rng } from '../src/math.js';
import { driveWing } from './wing-drive.mjs';

const maps = Array.from({ length: 8 }, (_, i) => new FlightWorld(i));
function begin(world = maps[0], assist = true) {
  const flight = new Flight(world, { assist });
  flight.start();
  return flight;
}
function hold(j, frames, axis = 0, pitch = 0) {
  for (let i = 0; i < frames; i++) j.update(1 / 60, axis, pitch);
}
function through(v, x, y, s) {
  if (y < v.ground(x, s)) return 'terrain';
  if (Math.abs(x - v.center(s)) > v.bound(s)) return 'bank';
  for (const b of v.spans) {
    if (Math.abs(s - b.s) > b.d / 2 || Math.abs(x - b.x) > b.extent) continue;
    if (y >= v.underside(b, x) && y <= v.crown(b, x)) return b.kind;
  }
  for (const b of v.solids) {
    if (y >= b.y || y < b.y - b.h) continue;
    const dx = Math.abs((2 * (x - b.x)) / b.w);
    const ds = Math.abs((2 * (s - b.s)) / b.d);
    if (b.kind === 'spire' ? dx * dx + ds * ds <= v.spireScale(b, y) ** 2 : Math.max(dx, ds) <= 1) return b.kind;
  }
  return null;
}

test('eight distinct downhill profiles, open rings and clear lines through the forks', () => {
  assert.equal(new Set(maps.map((v) => v.length)).size, maps.length);
  for (const v of maps) {
    assert.equal(v.base(0), v.drop);
    assert.equal(v.base(v.length), 0);
    assert.ok(v.length > 4000 && v.drop > 1100);
    assert.equal(v.bonusCount, 5);
    assert.ok(v.portals.length >= v.gates.length + 2);
    const j = new Flight(v);
    let max = 0,
      min = 1;
    for (let s = 0; s < v.length; s += 4) {
      const grade = (v.base(s) - v.base(s + 4)) / 4;
      max = Math.max(max, grade);
      min = Math.min(min, grade);
      const river = v.river(s);
      if (river) assert.equal(v.ground(river.x, s), river.y);
      const q = j.recoveryLine(s);
      assert.equal(through(v, q.x, q.y, s), null, 'respawn on course ' + v.theme + ' at ' + s);
    }
    assert.ok(min > 0.035 && max < 0.7 && max - min > 0.3);
    for (const g of v.portals) {
      const main = v.gates[g.id];
      assert.equal(g.s, main.s);
      if (g.alternate) {
        assert.equal(main.low, g);
        assert.ok(Math.hypot(g.x - main.x, g.y - main.y) > g.r + main.r);
      }
      for (let n = 0; n < 64; n++) {
        const a = (n * Math.PI) / 32;
        assert.equal(through(v, g.x + Math.cos(a) * g.r, g.y + Math.sin(a) * g.r, g.s), null);
      }
    }
  }
});

test('first drop is forgiving, but neutral flight never earns a long streak or a skilled score', () => {
  for (const v of maps) {
    const j = begin(v);
    hold(j, 210);
    assert.equal(j.perfect, 1);
    assert.ok(j.me.v >= 60 && j.me.clearance > 16);
    assert.equal(j.crashes, 0);
    hold(j, 125 * 60);
    assert.ok(j.done && j.bestCombo < 5);
    assert.ok(j.passed < v.gates.length * 0.5 && j.score < v.gates.length * 220);
    assert.equal(j.swoops, 0);
  }
});

test('dive trades height for speed, flare trades speed for lift, bank has inertia', () => {
  const climb = begin(),
    dive = begin(),
    turn = begin();
  for (const j of [climb, dive, turn]) hold(j, 186);
  hold(climb, 54, 0, 1);
  hold(dive, 54, 0, -1);
  assert.ok(dive.me.tuck > 0.95 && climb.me.flare > 0.95);
  assert.ok(dive.me.v - climb.me.v > 10 && climb.me.y - dive.me.y > 30);
  assert.ok(dive.me.clearance > 2 && dive.me.clearance < 8);
  hold(turn, 15, 1);
  const edge = turn.me.x;
  assert.ok(turn.me.bank > 0.6 && turn.me.yaw > 0.2);
  hold(turn, 1, -1);
  assert.ok(turn.me.x > edge && turn.me.bank > 0);
  hold(turn, 16, -1);
  assert.ok(turn.me.bank < -0.45 && turn.me.yaw < -0.15);
});

test('a timely pull-up following a deep dive earns one swoop, simply diving does not', () => {
  const j = begin(),
    lazy = begin();
  for (const f of [j, lazy]) hold(f, 178);
  for (let i = 0; j.me.clearance > 8 && i < 90; i++) {
    j.update(1 / 60, 0, -1);
    lazy.update(1 / 60, 0, -1);
  }
  hold(j, 31, 0, 1);
  hold(j, 30);
  hold(lazy, 61, 0, -1);
  assert.equal(j.swoops, 1);
  assert.equal(lazy.swoops, 0);
  const reward = j.popEvents().find((e) => e.type === 'swoop');
  assert.ok(reward.points >= 240 && reward.charge > 0 && j.score > lazy.score);
  assert.ok(lazy.proximity > 55);
  assert.ok(lazy.popEvents().some((e) => e.type === 'near' && e.points > 0));
});

test('rolls need a gate or a close pass to score, boost consumes a limited reserve', () => {
  const j = new Flight(maps[0]);
  assert.equal(j.roll(), false);
  assert.equal(j.boost(), false);
  j.update(0.05, -1, 1);
  assert.equal(j.time, 0);
  assert.equal(j.start(), true);
  assert.equal(j.start(), false);
  assert.equal(j.roll(-1), true);
  assert.equal(j.roll(), false);
  hold(j, 20);
  assert.ok(j.me.spin < -2);
  hold(j, 138);
  assert.equal(j.score, 0);
  assert.equal(j.rolls, 1);
  assert.ok(j.roll());
  hold(j, 45);
  assert.equal(j.rolls, 2);
  const events = j.popEvents();
  assert.equal(events.filter((e) => e.type === 'trick').length, 1);
  assert.ok(events.find((e) => e.type === 'gate').perfect);
  assert.equal(j.popEvents().length, 0);
  const charge = j.charge,
    v = j.me.v;
  assert.ok(j.boost() && j.me.v > v + 10);
  assert.ok(Math.abs(j.charge - charge + 0.35) < 1e-6);
  assert.equal(j.boost(), false);
  hold(j, 80);
  assert.equal(j.me.boost, 0);
  assert.ok(j.popEvents().some((e) => e.type === 'thread' && e.points > 0));
});

test('a corkscrew travels about the glide axis, keeps airspeed and rewards all three knife-edge manoeuvres', () => {
  const right = begin(),
    left = begin();
  for (const j of [right, left]) hold(j, 163);
  right.roll(1);
  left.roll(-1);
  const q = { ...right.ahead(0.4) };
  for (let i = 1; i <= 42; i++) {
    for (const j of [right, left]) {
      hold(j, 1);
      const p = j.me;
      assert.ok(Math.abs(Math.hypot(p.vx, p.vy, p.vs) - p.v) < 1e-8);
    }
    if (i === 13) assert.ok(right.me.x > 0.6 && left.me.x < -0.6);
    if (i === 24) assert.ok(Math.hypot(right.me.x - q.x, right.me.y - q.y, right.me.s - q.s) < 0.5);
  }
  const bridge = begin(),
    skim = begin();
  hold(bridge, 279);
  hold(skim, 102, 0, -1);
  bridge.roll();
  skim.roll();
  hold(bridge, 42);
  hold(skim, 42, 0, -1);
  for (const [j, kind] of [
    [left, 'gate'],
    [right, 'gate'],
    [bridge, 'thread'],
    [skim, 'skim'],
  ]) {
    assert.equal(j.knives, 1);
    assert.equal(j.rolls, 1);
    const rewards = j.popEvents().filter((e) => e.type === 'knife' || e.type === 'trick');
    assert.equal(rewards.length, 1);
    assert.equal(rewards[0].type, 'knife');
    assert.equal(rewards[0].kind, kind);
    assert.ok(rewards[0].charge > 0.1 && rewards[0].points >= 300);
  }
});

test('all routes are flyable through every fork, with or without boost and on manual controls', () => {
  for (const v of maps) {
    for (const low of [false, true]) {
      for (const [assist, boost] of [
        [true, true],
        [false, true],
        [true, false],
      ]) {
        const j = begin(v, assist);
        const label = JSON.stringify({ map: v.theme, low, assist, boost });
        for (let i = 0; i < 2100 && !j.done; i++) j.update(1 / 15, ...driveWing(j, boost, boost, low));
        const events = j.popEvents();
        const gates = events.filter((e) => e.type === 'gate');
        assert.ok(j.done && j.time > 45 && j.time < (boost ? 74 : 97), label);
        assert.equal(j.crashes, 0, label);
        assert.equal(j.bestCombo, v.gates.length, label);
        assert.equal(j.missed, 0, label);
        assert.equal(j.bonuses, v.bonusCount, label);
        assert.equal(gates.length, v.gates.length, label);
        assert.equal(gates.filter((e) => e.low).length, low ? v.portals.length - v.gates.length : 0, label);
        assert.deepEqual(
          gates.map((e) => e.id),
          v.gates.map((g) => g.id),
          label,
        );
        assert.ok(j.threads >= 5 && j.score > v.gates.length * 580, label);
        if (boost) assert.ok(j.maxSpeed > 87 && j.rolls >= 20);
        const score = j.score,
          time = j.time;
        assert.ok(events.at(-1).type === 'finish' && j.progress === 1);
        assert.ok(!j.boost() && !j.roll());
        hold(j, 40);
        assert.equal(j.score, score);
        assert.equal(j.time, time);
        assert.ok(j.finishTime > 0.5 && j.popEvents().length === 0);
      }
    }
  }
});

test('the short flight forecast is accurate under held controls and changes no game state', () => {
  const j = begin(),
    p = j.me;
  const state = () => ({ ...p, time: j.time, score: j.score, charge: j.charge, events: j.events.slice() });
  for (const [axis, pitch] of [
    [0, 0],
    [0.35, -0.25],
    [0, 0.6],
    [-0.3, -0.5],
    [0.24, 0.12],
    [-0.23, 0],
  ]) {
    j.update(1 / 60, axis, pitch);
    const before = state();
    const q = j.ahead();
    assert.ok(!q.danger && q.kind === null);
    assert.deepEqual(state(), before);
    hold(j, 24, axis, pitch);
    assert.ok(Math.hypot(q.x - p.x, q.y - p.y, q.s - p.s) < 0.5);
  }
});

test('same inputs at 15, 30, 60, 90 and 144 Hz give identical physics and scores', () => {
  function track(fps) {
    const j = begin(maps[3]);
    for (let second = 0; second < 35; second++) {
      if (second % 3 === 2) j.boost();
      if (second % 4 === 1) j.roll(-1);
      const a = Math.sin(second * 1.48) * 0.51,
        p = Math.cos(second * 2.2) * 0.36;
      for (let n = 0; n < fps; n++) j.update(1 / fps, a, p);
    }
    return [j.me, j.time, j.score, j.combo, j.charge, j.popEvents()];
  }
  const reference = track(60);
  for (const hz of [15, 30, 90, 144]) assert.deepEqual(track(hz), reference);
});

test('swept contacts stop at the first face even on a thin wall, recover promptly and do not grant ghost points', () => {
  for (const kind of ['tower', 'spire', 'arch', 'steel', 'bridge']) {
    const v = new FlightWorld(0),
      j = begin(v);
    hold(j, 184);
    const p = j.me,
      before = p.s;
    const block = { id: 0, s: before + 3.12, x: p.x, y: p.y + 7, d: 0.28, h: 22, w: 22, kind };
    if (['tower', 'spire'].includes(kind)) v.solids = [block];
    else v.spans = [{ ...block, y: p.y - 7, u: 3, extent: 120 }];
    j.boost();
    const q = j.ahead();
    assert.ok(q.danger && q.kind === kind);
    assert.ok(!j.recovering && j.crashes === 0);
    j.update(0.12);
    assert.ok(j.recovering && j.crashes === 1 && j.combo === 0 && !p.boost, kind);
    assert.equal(j.popEvents().at(-1).kind, kind);
    assert.ok(p.s > before && p.s < block.s - 0.14, kind);
    assert.ok(!j.roll() && !j.boost());
    assert.deepEqual([p.v, p.vx, p.vy, p.vs], [0, 0, 0, 0]);
    const impact = p.s;
    hold(j, 31);
    assert.ok(!j.recovering && p.grace > 0 && p.s > impact);
    assert.equal(j.roll(), false);
    assert.equal(through(v, p.x, p.y, p.s), null);
    assert.equal(j.popEvents().filter((e) => e.type === 'recover').length, 1);
  }
});

test('a stepped spire is solid at its shoulder and clear above its narrow neck', () => {
  const v = new FlightWorld(1);
  const b = v.solids.find((b) => v.spireProfile(b).length === 4);
  assert.equal(b.kind, 'spire');
  const p = v.spireProfile(b);
  assert.equal(p.length, 4);
  const x = b.x + b.w * 0.32;
  const floor = b.y - b.h;
  assert.equal(through(v, x, floor + b.h * 0.37, b.s), 'spire');
  assert.equal(through(v, x, floor + b.h * 0.7, b.s), null);
  for (const [height, blocked] of [
    [0.37, true],
    [0.7, false],
  ]) {
    const j = begin(v);
    Object.assign(j.me, { s: b.s - 2, x, y: floor + b.h * height });
    const hit = j.contact(b.s - 3, x, j.me.y);
    assert.equal(hit === 'spire', blocked);
  }
});

test('diagonal wing edges meet an asymmetric spire at the ellipse, without an invisible outer margin', () => {
  const j = begin(maps[0]),
    p = j.me;
  const b = { id: 0, x: 0, s: 0, y: 90, h: 90, w: 18, d: 48 };
  p.rx = 1.02;
  p.rs = 0.84;
  p.ry = 0.55;
  const r = j.world.spireScale(b, 43 - p.ry);
  // Place a wing corner just outside and inside each quadrant rather than
  // growing the whole ellipse by one constant radius.
  for (let i = 0; i < 48; i++) {
    const a = ((i + 0.5) * Math.PI) / 24;
    for (const offset of [-0.004, 0.004]) {
      const x = Math.cos(a) * (r + offset) * b.w * 0.5 + Math.sign(Math.cos(a)) * p.rx;
      const s = Math.sin(a) * (r + offset) * b.d * 0.5 + Math.sign(Math.sin(a)) * p.rs;
      j.lo = 0;
      j.hi = 1;
      const hit = j.spireContact(b, x, s, 43, 0, 0.005, 0);
      assert.equal(Number.isFinite(hit), offset < 0);
    }
  }
});

test('shallow ground contact grazes, steep unassisted dive hits and loses charge', () => {
  const j = begin(maps[0], false),
    p = j.me;
  hold(j, 178);
  p.clearance = p.ry + 0.018;
  p.y = j.world.ground(p.x, p.s) + p.clearance;
  p.pitch = -0.4;
  j.update(1 / 120, 0, -1);
  assert.ok(!j.crashes && j.popEvents().some((e) => e.type === 'graze'));
  assert.ok(p.y > j.world.ground(p.x, p.s) && p.pitch > 0);
  const dive = begin(maps[0], false);
  hold(dive, 106, 0, -1);
  const danger = dive.ahead();
  assert.ok(danger.danger && danger.kind === 'ground' && dive.crashes === 0);
  hold(dive, 14, 0, -1);
  assert.ok(Math.abs(dive.me.s - danger.s) < 1.5);
  assert.equal(dive.crashes, 1);
  assert.ok(dive.charge < 0.55 && dive.popEvents().some((e) => e.type === 'crash' && e.kind === 'ground'));
});

test('variable frame times, erratic stick movement and repeated boosts never tunnel through a wall or strand a pilot', () => {
  for (const v of maps) {
    const j = begin(v),
      r = rng(222 + v.theme);
    const p = j.me;
    let x = 0,
      y = 0,
      next = 0,
      last = 0;
    while (!j.done && j.time < 145) {
      if (next <= j.time) {
        x = r() * 2 - 1;
        y = r() * 2 - 1;
        if (r() < 0.45) j.roll(x);
        if (r() < 0.55) j.boost();
        next = j.time + 0.14 + 0.76 * r();
      }
      j.update(0.008 + 0.048 * r(), x, y);
      assert.ok(j.charge >= 0 && j.charge <= 1);
      assert.ok(p.s >= last && (j.recovering ? p.v === 0 : p.v >= 35 && p.v <= 96));
      last = p.s;
      assert.equal(through(v, p.x, p.y, p.s), null);
      for (const e of j.popEvents()) if (e.type === 'crash') assert.ok(p.grace < 0.4);
    }
    assert.ok(j.done && j.crashes > 0 && j.passed + j.missed === v.gates.length);
  }
});
