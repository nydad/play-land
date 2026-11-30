import test from 'node:test';
import assert from 'node:assert/strict';
import { Governor, RUNGS, LAST_RUNG, PHONE_START, LOW_END_START, RETURN_LIFT, startRung, planQuality } from '../src/view/tiers.js';

const feed = (gov, dt, seconds) => { for (let t = 0; t < seconds; t += dt) gov.sample(dt); };
const at = gov => [gov.level, gov.hz];

test('the ladder is ordered: cost levels fall one by one, and 30 Hz comes before the art gets cheaper than pixel ratio 1', () => {
  assert.deepEqual(RUNGS.map(([level]) => level), [0, 1, 2, 3, 4, 4, 5, 6]);
  assert.deepEqual(RUNGS.map(([, hz]) => hz), [60, 60, 60, 60, 60, 30, 30, 30]);
  assert.equal(LAST_RUNG, RUNGS.length - 1);
});

test('a phone picks its light rung before its first frame; a low-end phone starts at pixel ratio 1', () => {
  assert.equal(startRung({ mobile: true, floor: 2 }), PHONE_START);
  assert.deepEqual(RUNGS[PHONE_START], [2, 60]);
  assert.equal(startRung({ mobile: true, lowEnd: true, floor: 2 }), LOW_END_START);
  assert.deepEqual(RUNGS[LOW_END_START], [4, 60]);
  assert.equal(startRung({ mobile: false, floor: 0 }), 0, 'a desktop starts at full quality');
  assert.equal(startRung({ mobile: false, lowEnd: true, floor: 0 }), 0, 'low-end only matters on a phone');
  // A returning device starts one rung better than the rung it ended on (the end of a session is its busiest moment;
  // a rung too high is given up in one window, a rung too low is climbed back at 20 s a rung), within the ladder and
  // never better than the device's floor.
  assert.equal(RETURN_LIFT, 1);
  assert.equal(startRung({ mobile: true, saved: LAST_RUNG, lowEnd: false, floor: 2 }), LAST_RUNG - 1, 'ending on the lowest rung is not starting there');
  assert.equal(startRung({ mobile: true, saved: 6, lowEnd: false, floor: 2 }), 5);
  assert.equal(startRung({ mobile: true, saved: 3, lowEnd: true, floor: 2 }), 2);
  assert.equal(startRung({ mobile: true, saved: 2, lowEnd: true, floor: 2 }), 2, 'the floor holds');
  assert.equal(startRung({ mobile: true, saved: 0, floor: 2 }), 2);
  assert.equal(startRung({ mobile: false, saved: 4, floor: 0 }), 3);
  assert.equal(startRung({ mobile: false, saved: 0, floor: 0 }), 0);
  for (const saved of [-1, 99, 2.5, 'x', null, undefined]) assert.equal(startRung({ mobile: true, saved, floor: 2 }), PHONE_START);
});

test('the graphics setting still overrides: low and high never move, auto hands the rung to a governor', () => {
  const low = planQuality({ quality: 'low', mobile: true, floor: 2 });
  assert.deepEqual([low.level, low.hz, low.governor], [5, 60, null]);
  const high = planQuality({ quality: 'high', mobile: false, floor: 0 });
  assert.deepEqual([high.level, high.hz, high.governor], [0, 60, null]);
  const phone = planQuality({ quality: 'auto', mobile: true, floor: 2, lowEnd: true });
  assert.deepEqual([phone.level, phone.hz], [4, 60]);
  assert.ok(phone.governor instanceof Governor);
  assert.equal(planQuality({ quality: 'auto', mobile: false, floor: 0 }).governor.rung, 0);
});

test('a phone that cannot hold 60 Hz presents a steady 30 Hz instead of cutting the art further', () => {
  const gov = new Governor({ floor: 2, start: 4 });
  assert.deepEqual(at(gov), [4, 60]);
  feed(gov, 0.025, 2.1);                       // 25 ms frames: past the 21 ms line
  assert.deepEqual(at(gov), [4, 30], 'the next rung is 30 Hz at the same level');
  feed(gov, 1 / 30, 15);                       // an even 33 ms is healthy at 30 Hz
  assert.deepEqual(at(gov), [4, 30]);
  feed(gov, 0.05, 2.1);                        // 50 ms frames miss even 30 Hz
  assert.deepEqual(at(gov), [5, 30]);
});

test('a hitch among healthy frames does not move the ladder, a run of slow ones does', () => {
  const gov = new Governor({ floor: 0, start: 2 });
  for (let i = 0; i < 400; i++) gov.sample(i === 100 ? 0.3 : 1 / 60);
  assert.equal(gov.rung, 2);
  feed(gov, 0.04, 4.2);
  assert.ok(gov.rung > 2);
});

test('the ladder ends at the crowded rung and stays there', () => {
  const gov = new Governor({ floor: 2, start: 5 });
  feed(gov, 0.07, 30);
  assert.deepEqual(at(gov), [6, 30]);
  assert.equal(gov.rung, LAST_RUNG);
});

// Feeds frames until the rung changes; returns the seconds that took.
function untilChange(gov, dt, limit = 400) {
  const rung = gov.rung;
  let t = 0;
  while (t < limit && gov.rung === rung) { gov.sample(dt); t += dt; }
  return t;
}

test('healthy frames climb back one rung per 20 s, a failed climb backs off and stops after two failures', () => {
  const gov = new Governor({ floor: 2, start: 5 });
  assert.ok(Math.abs(untilChange(gov, 1 / 30) - 20) < 2.5, 'about 20 s of even frames');
  assert.deepEqual(at(gov), [4, 60], 'one rung up: back to 60 Hz');
  feed(gov, 0.025, 2.1);                       // 60 Hz does not hold
  assert.deepEqual(at(gov), [4, 30]);
  assert.equal(gov.failedRestores[4], 1);
  assert.equal(gov.restoreAfter, 40, 'the next try waits twice as long');
  assert.ok(Math.abs(untilChange(gov, 1 / 30) - 40) < 2.5);
  assert.deepEqual(at(gov), [4, 60]);
  feed(gov, 0.025, 2.1);
  assert.equal(gov.failedRestores[4], 2);
  feed(gov, 1 / 30, 300);
  assert.deepEqual(at(gov), [4, 30], 'two failures: 60 Hz is not tried again');
});

test('the floor holds: a phone never climbs past its cheap rung and a fast desktop reaches full quality', () => {
  const phone = new Governor({ floor: 2, start: 4 });
  feed(phone, 1 / 60, 120);
  assert.equal(phone.rung, 2);
  const desktop = new Governor({ floor: 0, start: 4 });
  feed(desktop, 1 / 60, 120);
  assert.equal(desktop.rung, 0);
});

test('the renderer asks the governor and the main loop paces by it', async () => {
  const { readFileSync } = await import('node:fs');
  const renderer = readFileSync(new URL('../src/view/renderer.js', import.meta.url), 'utf8');
  assert.match(renderer, /planQuality\(/);
  assert.match(renderer, /this\.gov\.sample\(dt\)/);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /view\?\.paceHz\?\.\(\) \?\? 60/);
});
