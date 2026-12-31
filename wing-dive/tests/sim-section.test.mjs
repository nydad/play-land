import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { bindRelief, decode, Relief } from '../src/sim/dem.js';
import { Flight } from '../src/sim/flight.js';
import { Input } from '../src/sim/input.js';
import { saveCheckpoint } from '../src/sim/recovery.js';
import { LINES, Section } from '../src/sim/section.js';
import { installContacts, settlement } from '../src/sim/settlement.js';
import { World } from '../src/sim/world.js';

const worlds = new Map();
function start(line, assist = true) {
  if (!worlds.has(line.site)) {
    const path = new URL('../assets/relief-' + line.site + '.bin', import.meta.url);
    const { dem, shade } = decode(gunzipSync(readFileSync(path)), line.site);
    const w = bindRelief(new World(line.site), new Relief(dem));
    w.slot = line.id === 'mesa';
    installContacts(w, settlement(w, shade).features);
    worlds.set(line.site, w);
  }
  const f = new Flight(worlds.get(line.site), { assist, autoDeploy: false });
  const run = new Section(line);
  run.enter(f);
  assert.equal(f.phase, 'flight');
  assert.ok(Math.abs(f.time - line.start) < 1e-6);
  assert.equal(f.popEvents().length, 0);
  assert.equal(run.right + run.left, 0);
  return { f, run };
}

const arrows = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' };
function fly(line, hz, analog, sensitivity, assist = true, delay = 0.25) {
  const { f, run } = start(line, assist);
  const dt = 1 / hz;
  const input = Object.assign(Object.create(Input.prototype), {
    analog,
    keys: new Set(),
    look: {},
    thumb: { style: {} },
    stick: { style: { removeProperty() {} }, classList: { add() {}, remove() {} } },
    options: { assist, sensitivity },
    cx: 100,
    cy: 100,
    radius: 45,
  });
  input.reset();
  const commands = [];
  let last = '',
    held = '',
    pending = '',
    change = Infinity,
    travel = 0;
  while (!run.done && f.time < line.start + 22) {
    const action = run.advice;
    assert.ok(run.remaining >= 0 && run.remaining <= 1);
    if (action !== last && (arrows[action] || action === 'release')) {
      commands.push(action);
      pending = action === 'release' ? '' : action;
      change = f.time + delay;
    }
    last = action;
    if (f.time >= change - 1e-6) {
      held = pending;
      travel = 0;
      change = Infinity;
      if (analog) {
        if (held) input.left = 7;
        else input.release({ pointerId: 7 });
      } else {
        input.keys.clear();
        if (held) input.keys.add(arrows[held]);
      }
    }
    travel += dt;
    if (analog && held) {
      const ease = Math.min(1, travel / 0.12);
      const x = held === 'left' ? -0.5 * ease : held === 'right' ? 0.5 * ease : 0;
      const y = held === 'up' ? -ease : held === 'down' ? 2 * ease - 1 : 0;
      input.move({ pointerId: 7, clientX: 100 + 45 * x, clientY: 100 + 45 * y });
    }
    input.poll(dt);
    run.step(f, dt, input);
  }
  const debug = [line.id, hz, analog, sensitivity, assist, delay, f.time, -f.z, run.right, run.left, run.peak].join(
    ' ',
  );
  assert.equal(f.impact, null, debug);
  assert.equal(run.won, true, debug);
  assert.equal(run.done, true);
  assert.equal(run.missed, 0);
  assert.equal(run.advice, '');
  assert.ok(-f.z >= line.finish && -f.z < line.finish + 1, debug);
  const score = line.id === 'mesa' ? run.peak : run.left + run.right;
  assert.equal(run.score, Math.round(score * 10) / 10);
  if (line.id === 'mesa') {
    assert.deepEqual(commands, ['up', 'down', 'release']);
    assert.equal(run.left + run.right, 2);
    assert.ok(run.peak >= line.goal, debug);
  } else {
    const first = line.id === 'towers' ? ['right', 'release'] : [];
    assert.deepEqual(commands, [...first, 'left', 'release', 'right', 'release']);
    assert.ok(run.right >= line.goal && run.left >= line.goal, debug);
    assert.ok(run.gap > 0 && run.gap <= 10);
  }
  const state = [f.time, f.x, f.z, f.y, run.score, run.right, run.left];
  run.step(f, 1, { x: 1, y: -1 });
  assert.deepEqual([f.time, f.x, f.z, f.y, run.score, run.right, run.left], state);
  assert.equal(f.display().z, f.z);
}

for (const line of LINES) {
  test(line.id + ' can be flown from its real approach with a stick or keys', () => {
    for (const assist of [true, false])
      for (const hz of [30, 60])
        for (const analog of [true, false]) for (const gain of [0.65, 1, 1.35]) fly(line, hz, analog, gain, assist);
  });
}

test('neutral drift cannot win a timed line, and the first crash ends it immediately', () => {
  for (const line of LINES) {
    const { f, run } = start(line);
    run.step(f, 30);
    assert.equal(run.done, true);
    assert.equal(run.won, false);
    assert.equal(run.score, 0);
    if (line.id === 'towers') assert.equal(run.missed, 1);
    else {
      assert.equal(f.phase, 'crashed');
      if (line.id === 'knife') assert.ok(f.time > 9 && f.time < 10);
      else assert.ok(-f.z < line.mouth);
      assert.ok(f.popEvents().some((event) => event.type === 'crash'));
    }
    const time = f.time;
    run.step(f, 1);
    assert.equal(f.time, time);
  }
});

test('cached entries and subsequent flight match a full rerun, including all swept tips', () => {
  for (const line of LINES) {
    for (const assist of [true, false]) {
      const first = start(line, assist);
      first.run.step(first.f, 0.37, { x: 0.45, y: -0.2 });
      const { f, run } = start(line, assist);
      const full = new Flight(f.world, { assist, autoDeploy: false });
      full.start();
      for (const [begin, end, x, y] of line.setup ?? []) {
        full.update(begin - full.time);
        full.update(end - full.time, x, y);
      }
      full.update(line.start - full.time);
      assert.equal(run.entry, -full.z);
      assert.deepEqual(saveCheckpoint(f), saveCheckpoint(full));
      for (const [dt, x, y] of [
        [0.21, 0.31, -0.2],
        [0.19, -0.22, 0.35],
        [0.815, 0, 0],
      ]) {
        run.step(f, dt, { x, y, analog: true });
        full.update(dt, x, y);
        assert.deepEqual(saveCheckpoint(f), saveCheckpoint(full));
      }
    }
  }
});

test('the city finish and proximity scores are independent of display frame grouping', () => {
  const towers = LINES.find((line) => line.id === 'towers');
  const commands = [
    [46, 0],
    [47, 0.34],
    [49.65, 0],
    [52.45, -0.365],
    [55, 0],
    [56.83, 0.36],
    [62, 0],
  ];
  const results = [];
  for (const dt of [1 / 30, 1 / 144, 10]) {
    const { f, run } = start(towers);
    let t = towers.start;
    for (const [end, x] of commands) {
      while (t < end - 1e-8 && !run.done) {
        const delta = Math.min(end - t, dt);
        run.step(f, delta, { x, y: 0, analog: true });
        t += delta;
      }
    }
    assert.ok(run.done);
    assert.ok(run.right > 0);
    results.push([run.won, run.missed, run.score, run.right, run.left, run.peak, run.gap, f.time, f.x, f.y, f.z]);
  }
  assert.deepEqual(results[0], results[1]);
  assert.deepEqual(results[1], results[2]);
});

test('Mesa allows both quicker and slower input reactions without changing the controls', () => {
  const line = LINES.find((l) => l.id === 'mesa');
  for (const assist of [true, false])
    for (const analog of [true, false]) for (const delay of [0.15, 0.35]) fly(line, 30, analog, 0.65, assist, delay);
});

test('the tower objectives ignore neighboring buildings, roofs and repeats of the same metre', () => {
  const line = LINES.find((l) => l.id === 'towers');
  const { run, f } = start(line);
  const probe = { ...f, terrainDistance: 6 };
  function pass(n, x, y, side) {
    Object.assign(probe, { z: -n, x, y, terrainSide: side });
    return run.observe(probe);
  }
  pass(2010, -12, 1300, 1);
  pass(2020, 0, 1346, 1);
  pass(2030, 0, 1300, -1);
  assert.equal(run.right, 0);
  pass(2060, 0, 1300, 1);
  pass(2040, 0, 1300, 1);
  pass(2060, 0, 1300, 1);
  assert.equal(run.right, 30);
  pass(2300, -44, 1200, -1);
  pass(2350, -34, 1233, -1);
  assert.equal(pass(line.finish, -5, 1200, 0), true);
  assert.equal(run.left, 0);
  assert.equal(run.won, false);
  assert.equal(run.missed, 2);
  assert.equal(run.score, 0);
});

test('a line ends after thirty seconds even if the pilot never reaches the finish', () => {
  const line = LINES.find((l) => l.id === 'towers');
  const { f, run } = start({ ...line, finish: 10000 });
  run.step(f, 45);
  assert.ok(run.done && run.timedOut);
  assert.equal(run.won, false);
  assert.ok(Math.abs(f.time - line.start - 30) < 1e-6);
});

test('precision awards require an actual finish on the close line on both sides or across the bore', () => {
  // Axis values after shaping. Timing is relative to the same handoff the pilot receives.
  const moves = {
    knife: [
      [1.3, 1.8, -0.25, 0],
      [3.7, 4.15, 0.25, 0],
    ],
    towers: [
      [1.7, 3, 0.35, 0],
      [5.3, 9.1, -0.35, 0],
      [10.7, 12.5, 0.35, 0],
    ],
    mesa: [
      [1.65, 5.9, 0, -1],
      [5.9, 7.9, 0, 1],
    ],
  };
  for (const line of LINES) {
    const { f, run } = start(line);
    while (!run.done && f.time < line.start + 20) {
      const t = f.time - line.start + 1e-7;
      const m = moves[line.id].find(([begin, end]) => t >= begin && t < end);
      run.step(f, 1 / 120, { x: m?.[2] ?? 0, y: m?.[3] ?? 0, analog: true });
    }
    assert.ok(
      run.won && run.tight,
      line.id + ' ' + JSON.stringify([run.gap, run.rightGap, run.leftGap, run.boreGap, run.peak]),
    );
    if (line.id === 'mesa') assert.ok(run.peak >= 220 && run.boreGap <= 4);
    else assert.ok(run.rightGap <= 3 && run.leftGap <= 3);
    const idle = start(line);
    while (!idle.run.done && idle.f.time < line.start + 20) idle.run.step(idle.f, 1 / 60);
    assert.ok(idle.run.done && !idle.run.tight);
  }
});
