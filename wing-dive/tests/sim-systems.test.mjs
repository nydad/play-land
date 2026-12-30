import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Cadence, Trace, defaults, loadPreferences, storePreferences, siteLog, logFlight } from '../src/sim/session.js';
import { ViewCheck, WARMUP_MS, SAMPLE_MS } from '../src/sim/check.js';
import { Flight } from '../src/sim/flight.js';
import { STEP } from '../src/sim/aero.js';
import { SITES, World } from '../src/sim/world.js';
import { reliefFile } from '../src/sim/biomes.js';
import { bindRelief, decode, Relief } from '../src/sim/dem.js';
import { installContacts, settlement } from '../src/sim/settlement.js';

const near = (x, expected, tolerance = 1e-6) =>
  assert.ok(Math.abs(x - expected) <= tolerance, x + ' outside ' + expected + ' ± ' + tolerance);
const openSky = { exit: { x: 0, y: 2400, z: 0 }, height: () => -1000 };
const passMs = WARMUP_MS + SAMPLE_MS;

// The test process shares a realm with the input suite. Restore the real
// descriptor even when a browser-privacy or malformed-data assertion fails.
function storage(t, initial = {}) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const entries = new Map(Object.entries(initial));
  const box = {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, String(value)),
  };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: box });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  });
  return box;
}

test('preferences validate fields independently and restore the last valid choices', (t) => {
  const box = storage(t);
  const selected = { ...defaults, site: 7, kit: 5, first: true, music: true, assist: false, sensitivity: 0.65 };
  storePreferences(selected);
  assert.deepEqual(loadPreferences(), selected);
  storePreferences({ site: 8, kit: -1, music: 1, first: true, assist: 'false', sensitivity: 2, unknown: true });
  assert.deepEqual(loadPreferences(), { ...defaults, first: true });
  box.setItem('wing.dive.pilot.v2', '{broken');
  assert.deepEqual(loadPreferences(), defaults);
  const fresh = loadPreferences();
  fresh.site = 6;
  assert.equal(defaults.site, 0);
});

const landed = (error, distance = 2660, maxSpeed = 53, airTime = 62) => ({
  landing: { error },
  distance,
  maxSpeed,
  airTime,
});

test('the log counts crashes separately and retains independent site bests, including zero error', (t) => {
  storage(t);
  assert.equal(logFlight(2, landed(18)).improved, true);
  assert.equal(logFlight(2, landed(19, 2420, 66, 80)).improved, false);
  assert.equal(logFlight(2, landed(0, 2810)).improved, true);
  assert.equal(logFlight(2, landed(0)).improved, false);
  logFlight(2, { impact: { kind: 'ground' }, maxSpeed: 100, distance: 4000, airTime: 130 });
  logFlight(4, landed(9));
  assert.deepEqual(siteLog(2), {
    jumps: 5,
    landings: 4,
    precision: 0,
    distance: 2810,
    peak: 66,
    duration: 80,
    near: 0,
  });
  assert.equal(siteLog(4).precision, 9);
  assert.equal(siteLog(1).precision, null);
});

test('proximity distance is saved per site only for completed landings', (t) => {
  storage(t);
  logFlight(1, { ...landed(2), nearDistance: 38.4 });
  logFlight(1, { ...landed(1), nearDistance: 29.6 });
  logFlight(1, { impact: { kind: 'terrain' }, nearDistance: 77.0 });
  assert.equal(siteLog(1).near, 38.4);
  logFlight(1, { ...landed(5), nearDistance: 71.7 });
  assert.equal(siteLog(1).near, 71.7);
  assert.equal(siteLog(3).near, 0);
});

test('malformed log and inaccessible storage cannot interrupt a flight report', (t) => {
  const box = storage(t, { 'wing.dive.log.v2': '{"1":{"jumps":0.5,"landings":-2,"peak":"41","precision":-1}}' });
  assert.deepEqual(siteLog(1), siteLog(0));
  box.setItem('wing.dive.log.v2', 'false');
  logFlight(1, landed(2));
  assert.equal(siteLog(1).precision, 2);
  box.getItem = box.setItem = () => {
    throw Error('Storage unavailable');
  };
  storePreferences({ ...defaults, first: true });
  assert.deepEqual(loadPreferences(), defaults);
  assert.equal(logFlight(1, landed(7)).data.precision, 7);
  assert.equal(siteLog(1).jumps, 0);
});

test('trace interpolates wind, position and unwrapped yaw, reusing output during reverse seeks', () => {
  const trace = new Trace(),
    f = new Flight(openSky);
  assert.equal(trace.sample(0), null);
  f.start();
  f.update(10);
  f.yaw = 6;
  f.wind.x = 1;
  trace.push(f, true);
  const at = f.time,
    x = f.x;
  f.update(0.2);
  f.yaw = 6.6;
  f.wind.x = 3;
  trace.push(f, true);
  const out = { wind: {}, world: openSky };
  const cache = out.wind;
  assert.equal(trace.sample(at + 0.1, out), out);
  assert.equal(out.wind, cache);
  assert.equal(out.world, openSky);
  near(out.wind.x, 2);
  near(out.yaw, 6.3);
  near(out.x, (x + f.x) * 0.5, 1e-4);
  near(trace.sample(1e5, out).yaw, 6.6);
  near(trace.sample(-1, out).yaw, 6);
});

test('manual deployment between ticks switches phase exactly once and restarts the phase timer', () => {
  const trace = new Trace(),
    f = new Flight(openSky);
  f.start();
  f.update(17);
  trace.push(f, true);
  f.update(0.15);
  trace.push(f);
  const handle = f.time;
  f.deploy();
  trace.push(f, true);
  assert.equal(trace.length, 2);
  f.update(1);
  trace.push(f);
  const prior = trace.sample(handle - 0.002);
  assert.equal(prior.phase, 'flight');
  near(prior.phaseTime, handle - 0.002 - 0.85, 2e-6);
  assert.equal(trace.sample(handle).phase, 'opening');
  near(trace.sample(handle).phaseTime, 0);
  near(trace.sample(handle + 0.6).phaseTime, 0.6);
});

test('crash details appear only at contact and a new trace clears the previous impact', () => {
  const trace = new Trace(),
    f = new Flight({ ...openSky, height: () => 2300 }, { autoDeploy: false });
  f.start();
  f.update(2);
  trace.push(f, true);
  while (!f.impact && f.time < 20) {
    f.update(STEP);
    trace.push(f);
  }
  assert.equal(f.phase, 'crashed');
  const contact = trace.duration;
  f.update(0.5);
  trace.push(f, true);
  const out = trace.sample(contact + 0.25);
  assert.equal(out.impact.kind, 'ground');
  near(out.phaseTime, f.phaseTime - 0.25);
  trace.sample(contact - 0.002, out);
  assert.equal(out.impact, null);
  assert.equal(out.phase, 'flight');
  const buffer = trace.data;
  trace.reset();
  assert.equal(trace.data, buffer);
  assert.equal(trace.sample(contact), null);
  assert.equal(trace.track.length, 0);
  assert.equal(trace.duration, 0);
});

test('long flights compact in place and retain both sides of the deployment knots', () => {
  const trace = new Trace();
  const f = { phase: 'flight', wind: { x: 0, y: 0, z: 0 }, x: 7, y: 4, z: 0 };
  const handle = 109 / 60,
    canopy = 247 / 60;
  const storage = trace.data;
  for (let i = 0; i <= 60 * 360; i++) {
    f.time = i / 60;
    f.z = -f.time * 12;
    f.phase = i < 109 ? 'flight' : i < 247 ? 'opening' : 'canopy';
    f.phaseTime = f.time - (i < 109 ? 0 : i < 247 ? handle : canopy);
    trace.push(f, i === 60 * 360);
  }
  assert.equal(trace.data, storage);
  assert.ok(trace.gap >= 1 / 15);
  assert.equal(trace.duration, 360);
  assert.equal(trace.sample(handle - 0.001).phase, 'flight');
  assert.equal(trace.sample(handle).phase, 'opening');
  assert.equal(trace.sample(canopy - 0.001).phase, 'opening');
  assert.equal(trace.sample(canopy).phase, 'canopy');
  near(trace.sample(211.4).z, -211.4 * 12, 1e-3);
  assert.equal(trace.track.at(-1).z, -4320);
});

test('cadence starts at zero, ignores invalid clocks and rolls over by intervals', () => {
  const clock = new Cadence(3);
  clock.sample(0);
  clock.sample(12, 2);
  assert.equal(clock.summary().count, 1);
  for (const bad of [NaN, 12, 8, Infinity]) clock.sample(bad, 90);
  clock.sample(37, 3);
  clock.sample(47, 2);
  clock.sample(82, 4);
  const result = clock.summary();
  assert.equal(result.count, 3);
  near(result.hz, 3000 / 70);
  assert.equal(result.p95, 35);
  assert.equal(result.long, 1);
  assert.equal(result.cpu, 3);
  clock.reset();
  assert.deepEqual(clock.summary(), { count: 0, hz: 0, p95: 0, long: 0, cpu: 0 });
});

test('P95 is the nearest-rank frame time, unaffected by a single outlier in twenty intervals', () => {
  const clock = new Cadence();
  clock.sample(0);
  for (let i = 1; i <= 19; i++) clock.sample(i * 16);
  clock.sample(19 * 16 + 101);
  const { p95, count, long, hz } = clock.summary();
  assert.equal(count, 20);
  assert.equal(p95, 16);
  assert.equal(long, 1);
  near(hz, 20000 / (19 * 16 + 101));
});

test('fractional frame origins preserve exact pass boundaries and 25 ms threshold', () => {
  const check = new ViewCheck(openSky, {});
  for (const origin of [848.2, 7184.1]) {
    check.start();
    for (let i = 0; i < passMs / 25; i++) assert.equal(check.tick(origin + i * 25, i), false);
    assert.equal(check.tick(origin + passMs, passMs / 25), true);
    const row = check.rows.at(-1);
    assert.equal(row.hz, 40);
    assert.equal(row.long, 0);
    assert.equal(row.count, SAMPLE_MS / 25);
  }
});

test('benchmark counts one presentation per observed tick, excluding warmup and trailing silence', () => {
  const check = new ViewCheck(openSky, {});
  check.start();
  check.tick(0, 3);
  check.tick(WARMUP_MS - 3, 4);
  check.tick(WARMUP_MS, 6);
  check.tick(WARMUP_MS + 16, 12); // multiple completed bitmaps during this interval
  check.tick(WARMUP_MS + 32, 12); // the previous bitmap is still visible
  check.tick(WARMUP_MS + 48, 13);
  check.tick(WARMUP_MS + 65, 14);
  assert.equal(check.tick(passMs, 14), true);
  assert.deepEqual(check.rows[0], { first: true, count: 3, p95: 32, hz: 3000 / SAMPLE_MS, long: 1, cpu: 0 });
  assert.equal(check.tick(passMs + 50, 40), true);
  assert.equal(check.rows.length, 1);
  check.start();
  check.tick(20000, 40);
  check.tick(20000 + passMs, 40);
  assert.deepEqual(check.rows[1], { first: false, count: 0, p95: 0, hz: 0, long: 0, cpu: 0 });
});

test('60 and 144 Hz callbacks with different delivery rates fly identical 120 Hz positions', () => {
  const check = new ViewCheck(openSky, { assist: true });
  function pass(hz, stride) {
    const f = check.start(),
      poses = [];
    for (let n = 0; ; n++) {
      const end = check.tick(1900 + (n * 1000) / hz, Math.floor(n / stride));
      if (n % (hz / 6) === 0 || end) poses.push([f.time, f.x, f.y, f.z, f.bank, f.pitch, f.yaw, f.g]);
      if (end) break;
    }
    return poses;
  }
  const first = pass(60, 2),
    quarter = pass(144, 1);
  assert.deepEqual(first, quarter);
  const [a, b] = check.rows;
  near(a.hz, 30);
  near(b.hz, 144);
  near(a.p95, 1000 / 30);
  near(b.p95, 1000 / 144);
  assert.equal(a.long, a.count);
  assert.equal(b.long, 0);
});

test('a late callback catches up to exactly the scheduled physics step without counting frames outside the pass', () => {
  const check = new ViewCheck(openSky, {});
  const f = check.start(),
    entry = f.time;
  const total = Math.round(passMs / (1000 * STEP));
  const inputs = [];
  const advance = f.update.bind(f);
  f.update = (dt, x, y) => {
    inputs.push([dt, x, y]);
    advance(dt, x, y);
  };
  for (const now of [0, 1200, 1222, 1240, 1230, NaN, 1520, 5400, passMs + 406]) check.tick(now, now);
  assert.equal(inputs.length, total);
  assert.ok(inputs.every(([dt]) => dt === STEP));
  near(f.time - entry, passMs / 1000);
  assert.equal(check.elapsedMs, passMs);
  assert.equal(check.rows[0].hz, 4000 / SAMPLE_MS);
  assert.equal(check.rows[0].p95, 3880);
  const g = check.start();
  const second = g.update.bind(g);
  let tick = 0;
  g.update = (dt, x, y) => {
    assert.deepEqual([dt, x, y], inputs[tick++]);
    second(dt, x, y);
  };
  for (let n = 0; n <= total; n++) check.tick(n * STEP * 1000, n);
  assert.equal(tick, total);
  assert.deepEqual([g.x, g.y, g.z, g.time], [f.x, f.y, f.z, f.time]);
});

test('each relief and contact grid supports both benchmark views with and without stabilization', (t) => {
  for (const { theme, name } of SITES) {
    const file = new URL('../assets/' + reliefFile(theme), import.meta.url);
    const { dem, shade } = decode(gunzipSync(readFileSync(file)), theme);
    const world = bindRelief(new World(theme), new Relief(dem));
    installContacts(world, settlement(world, shade).features);
    let nearest = Infinity;
    for (const assist of [false, true]) {
      const check = new ViewCheck(world, { assist });
      let expected;
      for (const delay of [16, 71]) {
        const f = check.start();
        const start = f.distance;
        let n = 0;
        while (!check.tick(n * delay, n++)) {
          assert.equal(f.phase, 'flight', name);
          if (check.elapsedMs >= WARMUP_MS) nearest = Math.min(nearest, f.clearance);
        }
        assert.ok(f.distance - start > 360, name + ' traverses a substantial stretch of the valley');
        assert.equal(f.phase, 'flight', name);
        const end = [f.time, f.x, f.y, f.z, f.pitch, f.bank, f.yaw];
        if (expected) assert.deepEqual(end, expected, name);
        else expected = end;
      }
    }
    assert.ok(nearest > 2 && nearest < 85, name + ' stays above and near the surface');
    t.diagnostic(name + ' · nearest observed ground ' + nearest.toFixed(1) + ' m');
  }
});
