import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Race, START_TIME } from '../src/race.js';
import { Course, COURSE, timeText } from '../src/course.js';
import { run } from './drive.mjs';

const start = (id = 0) => {
  const race = new Race(id);
  race.update(START_TIME + 0.01, 0);
  race.popEvents();
  return race;
};
test('countdown and launch window are independent of the display refresh rate', () => {
  const delayed = new Race(),
    source = new Race();
  delayed.inputBoost();
  for (let n = 0; n < 90; n++) delayed.update(1 / 30, 0);
  source.update(3, 0);
  source.inputBoost();
  assert.equal(delayed.me.s, 0);
  assert.equal(source.me.s, 0);
  for (const race of [delayed, source]) race.update(0.7, 0);
  assert.ok(source.me.s > delayed.me.s + 5);
  assert.equal(delayed.popEvents().find((a) => a.type === 'go').perfect, false);
  assert.equal(source.popEvents().find((a) => a.type === 'go').perfect, true);
});
test('simulation remains identical at 30, 60, and 144 Hz', () => {
  const states = [30, 60, 144].map((fps) => {
    let r = new Race(2);
    for (let sec = 0; sec < 24; sec++)
      for (let frame = 0; frame < fps; frame++) r.update(1 / fps, Math.sin(sec * 2) * 0.38);
    return [r.me.s, r.me.v, r.me.x, r.place, r.stats.hits, r.stats.sparks];
  });
  assert.deepEqual(states[0], states[1]);
  assert.deepEqual(states[0], states[2]);
});
test('a timed space press makes an aerial trick and a clean landing earns boost', () => {
  let r = start();
  const energy = r.charge;
  r.inputJump();
  r.update(0.173, 0);
  assert.ok(r.me.air > 0);
  r.inputJump();
  r.update(0.76, 0);
  assert.equal(r.me.air, 0);
  assert.equal(r.stats.tricks, 1);
  assert.ok(r.charge >= energy + 0.18);
  assert.ok(r.popEvents().some((e) => e.type === 'land' && e.trick));
});
test('a full charge cannot be spent twice with overlapping boosts', () => {
  let r = start();
  r.charge = 0.96;
  r.inputBoost();
  r.inputBoost();
  assert.equal(r.stats.boosts, 1);
  assert.ok(Math.abs(r.charge - 0.3) < 1e-8);
  r.me.boost = 0;
  r.charge = 0.2;
  r.inputBoost();
  assert.equal(r.charge, 0.2);
  assert.equal(r.stats.boosts, 1);
});
test('swept contacts do not skip a barrier and jumping a fence avoids impact', () => {
  const compare = [];
  for (let airborne of [false, true]) {
    let r = start(),
      p = r.me,
      o = r.course.items.find((o) => o.type === 'fence');
    p.s = o.s - 0.09;
    p.x = o.x;
    p.v = 52;
    p.item = r.course.items.indexOf(o);
    if (airborne) {
      p.y = 2.2;
      p.hang = 0.9;
      p.air = 0.29;
    }
    r.update(0.093, 0);
    compare.push(r.stats.hits);
  }
  assert.deepEqual(compare, [1, 0]);
});
test('all courses have ordered, bounded, passable features and a drivable bank', () => {
  for (let i = 0; i < COURSE.length; i++) {
    const c = new Course(i);
    assert.ok(c.ramps.length >= 5);
    assert.ok(c.data.sectors.some((t) => t[2] === 'bridge'));
    let prev = 0;
    for (const o of c.items) {
      assert.ok(o.s >= prev && o.s < c.length);
      assert.ok(Math.abs(o.x) < c.width(o.s) - 0.6);
      prev = o.s;
      if (o.type === 'rock' || o.type === 'fence') {
        const hazards = c.items.filter((a) => a.s === o.s && (a.type === 'rock' || a.type === 'fence'));
        let gaps = 0;
        for (let x = -c.width(o.s) + 1; x < c.width(o.s) - 1; x += 0.25)
          if (hazards.every((a) => Math.abs(a.x - x) > a.width * 0.5 + 0.74)) gaps++;
        assert.ok(gaps >= 4);
      }
    }
    for (let m = 0; m < c.length; m += 2) {
      assert.ok(c.width(m) > 7.5);
      assert.ok(Math.abs(c.curvature(m)) < 0.03);
      assert.ok(Math.abs(c.dx(m)) < 0.83);
      assert.ok(Number.isFinite(c.y(m, 0)));
    }
  }
});
test('all courses are finishable, skill changes rank and clean driving is faster', () => {
  for (let id = 0; id < 3; id++) {
    const slow = run(id, 0).r,
      fast = run(id, 3).r;
    for (let r of [slow, fast]) {
      assert.ok(r.done);
      assert.equal(r.progress, 1);
      assert.ok(r.stats.maxSpeed <= 270.01);
      assert.ok(r.finishPlace >= 1 && r.finishPlace <= 6);
      const t = r.me.finish,
        place = r.finishPlace;
      r.update(2, 0);
      assert.equal(r.me.finish, t);
      assert.equal(r.finishPlace, place);
      assert.equal(r.popEvents().filter((e) => e.type === 'finish').length, 0);
    }
    assert.ok(fast.me.finish < slow.me.finish);
    assert.ok(fast.finishPlace < slow.finishPlace);
    assert.ok(fast.stats.tricks > 2);
    assert.ok(fast.stats.maxSpeed >= 200);
  }
});
test('best times render at centisecond precision', () => {
  assert.equal(timeText(1.19), '00:01.19');
  assert.equal(timeText(61.32222), '01:01.32');
  assert.equal(timeText(Infinity), '--:--.--');
});
test('full charge opens a short 270 km/h window and an impact ends it', () => {
  const r = start();
  r.me.v = 60;
  r.charge = 1;
  r.inputBoost();
  assert.equal(r.stats.rushes, 1);
  assert.equal(r.charge, 0);
  r.update(0.74, 0);
  assert.ok(r.me.v > 65 && r.me.v <= 75 && r.me.rush);
  r.impact(r.me, { x: r.me.x, type: 'rock' });
  assert.ok(!r.me.rush && !r.me.boost);
  assert.equal(r.stats.hits, 1);
});
test('each checkpoint has enough vertical clearance above jumps', () => {
  for (let i = 0; i < COURSE.length; i++) {
    let c = new Course(i);
    assert.equal(c.gates.length, 5);
    for (let arch of c.gates)
      for (let ramp of c.ramps) {
        let d = arch.s - ramp.s;
        if (d >= 10 && d < 62) assert.ok(arch.height >= 11.5);
      }
  }
});

test('nine splits are interpolated in order and each finish fires once', () => {
  const { r } = run(1, 3);
  assert.equal(r.splits.length, 9);
  for (let i = 0; i < 9; i++) {
    assert.ok(r.splits[i] > (r.splits[i - 1] || 0));
    assert.ok(r.splits[i] < r.me.finish);
  }
});
test('quality changes require sustained load and use hysteresis to avoid flicker', async () => {
  const { FrameBudget } = await import('../src/quality.js');
  let b = new FrameBudget();
  const repeat = (dt, n) => {
    for (let i = 0; i < n; i++) b.sample(dt);
  };
  repeat(16.67, 42);
  b.sample(149);
  repeat(16.67, 60);
  assert.equal(b.level, 0);
  repeat(55, 42);
  assert.ok(b.level >= 2);
  repeat(16.68, 30);
  assert.ok(b.level >= 2);
  repeat(16.68, 1000);
  assert.equal(b.level, 0);
  repeat(88, 120);
  assert.equal(b.level, 4);
});

test('a midair crash disqualifies a trick until the next jump', () => {
  for (let id = 0; id < 3; id++) {
    const r = start(id),
      p = r.me;
    const rock = r.course.items.find((o) => o.type === 'rock');
    Object.assign(p, { s: rock.s - 10, x: rock.x, v: 36, item: r.course.items.indexOf(rock) });
    r.inputJump();
    r.update(0.11, 0);
    r.inputJump();
    assert.ok(p.trick);
    r.update(0.23, 0);
    assert.equal(r.stats.hits, 1);
    assert.equal(p.trick, 0);
    r.inputJump();
    assert.equal(p.trick, 0);
    r.update(0.6, 0);
    assert.equal(p.air, 0);
    assert.equal(r.stats.tricks, 0);
    assert.equal(p.burst, 0);
    assert.ok(!r.popEvents().some((e) => e.type === 'land' && e.bonus));
  }
});

test('coasting into the sidewall after finishing never costs a clean race star', () => {
  for (let id = 0; id < 3; id++) {
    const r = start(id),
      p = r.me,
      end = r.course.length;
    Object.assign(p, { s: end - 0.4, x: r.course.width(end) - 1.31, v: 61.2, vx: 18, item: r.course.items.length });
    r.update(1 / 120, 1);
    assert.ok(r.done);
    assert.equal(r.stats.edges, 0);
    r.update(1.7, 0);
    assert.equal(r.stats.edges, 0);
  }
});

test('flat ground trick chains still count, but ramps and spaced tricks are faster', () => {
  const r = start();
  r.course.items.length = 0;
  const land = (big) => {
    const p = r.me;
    r.jump(p, big);
    r.update(0.11, 0);
    r.inputJump();
    r.update(p.hang - 0.08, 0);
    return r.popEvents().find((e) => e.type === 'land');
  };
  assert.equal(land(false).bonus, true);
  assert.equal(land(false).bonus, false);
  assert.equal(land(true).bonus, true);
  assert.equal(land(false).bonus, true);
  assert.equal(r.stats.tricks, 4);
});

test('mashing jump and boost alone cannot win the three standard courses', () => {
  for (let id = 0; id < 3; id++) {
    const race = new Race(id);
    for (let tick = 0; tick < 9000 && !race.done; tick++) {
      if (tick % 12 === 0) race.inputJump();
      if (tick % 15 === 0) race.inputBoost();
      race.update(1 / 60, 0);
      race.popEvents();
    }
    assert.ok(race.done);
    assert.ok(race.finishPlace > 1, 'course ' + id);
  }
});
