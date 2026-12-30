import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FlightWorld } from '../src/flight/world.js';
import { Flight } from '../src/flight/physics.js';
import { Track, profile, storeProfile, slot, points, clock } from '../src/flight/record.js';
import { SUITS } from '../src/flight/pilot-canvas.js';
import { driveWing } from './wing-drive.mjs';

function storage(context) {
  const values = new Map();
  const initial = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem(key) {
        return values.get(key) ?? null;
      },
      setItem(key, value) {
        values.set(key, value);
      },
    },
  });
  context.after(() => {
    if (initial) Object.defineProperty(globalThis, 'localStorage', initial);
    else delete globalThis.localStorage;
  });
  return values;
}
function race(p, id, quick = true) {
  const world = new FlightWorld(id);
  const t = new Track(world, p.best[id]);
  const f = new Flight(world);
  f.start();
  let ghost = false;
  for (let n = 0; n < 2400 && !f.done; n++) {
    f.update(1 / 20, ...driveWing(f, quick, quick));
    t.sample(f);
    const other = t.ghost(f);
    if (other) {
      assert.ok(Number.isFinite(other.x + other.y) && other.s > f.me.s && other.alpha <= 0.66);
      ghost = true;
    }
  }
  assert.ok(f.done);
  return { summary: t.finish(p, f), ghost, t, f };
}
test('all courses and suits are selectable without prior flights or currency', (t) => {
  const data = storage(t);
  const p = profile(false);
  data.set('snowRush.save', 'unrelated legacy progress');
  assert.equal(p.best.length, 8);
  assert.equal(SUITS.length, 6);
  for (let i = 0; i < p.best.length; i++)
    for (let kit = 0; kit < SUITS.length; kit++) {
      storeProfile({ ...p, kit, course: i });
      const q = profile();
      assert.equal(q.course, i);
      assert.equal(q.kit, kit);
      assert.equal(q.best[i].runs, 0);
      assert.equal(q.opt.motion, false);
    }
  assert.equal(data.get('snowRush.save'), 'unrelated legacy progress');
  assert.deepEqual([...data.keys()].sort(), ['snowRush.save', slot]);
});
test('eight routes store independent fastest lines which are replayable when a slower pilot returns', (t) => {
  const data = storage(t);
  for (let i = 0; i < 8; i++) {
    const a = race(profile(), i);
    assert.ok(a.summary.fast && a.summary.top && a.summary.stored && !a.ghost);
    const key = slot + '.line.' + i;
    const saved = data.get(key);
    const b = race(profile(), i, false);
    assert.ok(!b.summary.fast && b.ghost && b.t.split > 0);
    assert.equal(data.get(key), saved);
    assert.equal(profile().best[i].time, a.f.time);
    assert.equal(profile().best[i].runs, 2);
    assert.equal(profile().best[i].score, Math.max(a.f.score, b.f.score));
  }
  assert.equal(data.size, 9);
  assert.equal(clock(59.997), '1:00.00');
  assert.equal(points(12122), '12,122');
});
test('a damaged recording, invalid settings or exhausted storage never prevent a new run', (t) => {
  const data = storage(t);
  data.set(slot, '{');
  assert.equal(profile().kit, 0);
  data.set(
    slot,
    JSON.stringify({
      kit: 6,
      course: -1,
      opt: { response: 'huge', quality: 'ultra', assist: 'false' },
      best: [{ speed: -5, score: '123' }],
    }),
  );
  const p = profile();
  assert.deepEqual(
    [p.kit, p.course, p.opt.quality, p.opt.assist, p.opt.response, p.best[0].score, p.best[0].speed],
    [0, 0, 'auto', true, 'normal', 0, 0],
  );
  const a = race(p, 0);
  const key = slot + '.line.0';
  const saved = JSON.parse(data.get(key));
  const world = a.f.world;
  const restore = () => new Track(world, profile().best[0]).speed;
  assert.ok(restore());
  saved.line[18] = -1;
  data.set(key, JSON.stringify(saved));
  assert.equal(restore(), null);
  data.set(key, JSON.stringify({ time: a.f.time + 1, line: a.t.current }));
  assert.equal(restore(), null);
  localStorage.setItem = () => {
    throw new Error('No space');
  };
  const b = race(p, 0);
  assert.ok(!b.summary.stored && p.best[0].runs === 2);
  localStorage.getItem = () => {
    throw new Error('Private');
  };
  assert.deepEqual(
    profile().best.map((r) => r.runs),
    Array(8).fill(0),
  );
});

test('existing flight settings, course records and fastest lines survive the move to Wing Dive', (t) => {
  const data = storage(t);
  const v1 = profile();
  v1.kit = 3;
  v1.course = 1;
  v1.opt.first = true;
  delete v1.opt.quarter;
  const current = race(v1, 1);
  const oldKey = 'snowRush.wingsuit.v1';
  for (const [key, value] of [...data]) {
    data.set(oldKey + key.slice(slot.length), value);
    data.delete(key);
  }
  const archived = data.get(oldKey);
  const p = profile();
  assert.equal(p.kit, 3);
  assert.equal(p.course, 1);
  assert.deepEqual(p.best, v1.best);
  assert.ok(p.opt.first && !p.opt.quarter);
  assert.deepEqual(new Track(current.f.world, p.best[1]).speed, JSON.parse(data.get(oldKey + '.line.1')).line);
  p.opt.first = false;
  p.opt.quarter = true;
  assert.ok(storeProfile(p));
  assert.equal(data.get(oldKey), archived);
  assert.deepEqual(profile(), p);
  assert.ok(race(profile(), 1, false).ghost);
});
