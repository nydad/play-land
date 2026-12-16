// 3.8.0 봄숲: 2부's saves and records. A mid-stage save replays the same; the waiting save after the last built stage holds still; a later update's
// save is kept untouched; 2부's records live in their own key, so 1부's bytes, a shared link and the endless unlock read as they did in 3.7.0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { nextChapter, complete, firstGlobal } from '../src/sim/waves.js';
import { DT } from '../src/data/constants.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { MAX_COUNTER, validEndlessWave, validRecordSeconds } from '../src/sim/checkpoint.js';
import { runOver, CAMPAIGNS } from '../src/data/campaigns.js';
import { createSaveStore, springSlot } from '../src/game/save.js';
import { endlessOpen, receivedRecord, recordLink, records, remember, runRecord, springRecords } from '../src/ui/share.js';

const SPRING = 'acorn-guard-spring-v1', RECORDS = 'acorn-guard-records-v1', SPRING_RECORDS = 'acorn-guard-records-spring-v1';
const SAVE_OPTIONS = { runId: 'aa00000000000007', manualUpgrade: true, holdIntro: true, nearTowers: true, autoBuild: false };
const json = v => JSON.parse(JSON.stringify(v));
// 3.9.0: the last built stage is 12 (3.8.0's was 4); these tests follow CAMPAIGNS.spring.built.
const BUILT = CAMPAIGNS.spring.built;
function springAt(seed, stage) {
  let c = null;
  const sim = createSim({ seed, campaign: 'spring', practice: true }, x => { c = x; });
  for (let st = 2; st <= stage; st++) { c.s.stats.chapterTimes.push(60); nextChapter(c); }
  return { sim, c };
}
// The last built stage cleared as the step clears it (waves.js complete, then the cleared checkpoint), as a run that is not practice (it saves and
// keeps a fair record).
function waiting(seed = 1) {
  const { sim, c } = springAt(seed, BUILT), w = c.s.wave;
  c.s.run.practice = false;
  w.latestIndex = w.total - 1; w.latest = firstGlobal(c) + w.total - 1; w.next = null;
  // 3.9.0: the stages skipped on the way handed out forest gifts (5, 9) a player picks at their starts; this run skipped them, so none is owed.
  c.s.perks.pending = 0;
  assert.ok(complete(c));
  c.checkpoint(null);
  return sim;
}
const projection = sim => {
  const s = sim.state;
  return JSON.stringify([s.phase, s.t, s.money, s.barn.hp, s.wave.latest, s.wave.next, s.hero.x, s.hero.z, s.hero.xp, s.stats.kills,
    s.enemies.map(e => [e.id, e.type, Math.round(e.hp), Math.round(e.x * 100), Math.round(e.z * 100)]), s.towers.map(t => [t.id, t.plotId, t.level])]);
};
function hashes(sim, ticks) {
  const out = [];
  let h = '';
  for (let i = 1; i <= ticks; i++) {
    sim.step(DT);
    if (i % 60 === 0) out.push(h = createHash('sha256').update(h + projection(sim)).digest('hex').slice(0, 16));
  }
  return out;
}
// A save store over a plain map (the synchronous fallback: no Web Locks).
function store(t, initial = {}) {
  let now = 50000;
  t.mock.method(Date, 'now', () => now);
  const data = new Map(Object.entries(initial));
  const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => { data.set(k, String(v)); }, removeItem: k => { data.delete(k); } };
  const host = Object.assign(new EventTarget(), { document: new EventTarget(), localStorage: storage, navigator: {} });
  const saves = createSaveStore({ host, toast() {}, titleVisible: () => true, presentNotice: () => true });
  return { data, storage, saves, advance: ms => { now += ms; } };
}

test('3.8.0 a 2부 run saved at a wave checkpoint mid-stage replays the same 600 ticks after a load and a re-save', () => {
  const { sim } = springAt(3, 2), bot = createBot(sim, { skill: 'good' });
  let save = null;
  for (let i = 0; i < 60 * 600 && !save; i++) {
    bot.tick?.(DT); sim.step(DT);
    if (sim.drainEvents().some(e => e.type === 'checkpoint') && sim.state.wave.latestIndex >= 1) save = json(sim.save());
  }
  assert.ok(save, 'a wave checkpoint inside stage 2');
  assert.equal(save.run.campaign, 'spring');
  const a = createSim({ save: structuredClone(save), ...SAVE_OPTIONS }), b = createSim({ save: json(a.save()), ...SAVE_OPTIONS });
  const ha = hashes(a, 600), hb = hashes(b, 600);
  assert.deepEqual(hb, ha);
  assert.ok(a.state.enemies.length || a.state.stats.kills > save.checkpoints.wave.stats.kills, 'the replay plays a wave');
});

test('3.8.0 the waiting save: stage 4\'s clear asks for the next update, and the save holds still on the waiting screen', t => {
  const sim = waiting(1), s = sim.state;
  assert.deepEqual([s.phase, s.chapter, s.run.waitFor, runOver(s)], ['chapterClear', BUILT, BUILT + 1, true]);
  assert.deepEqual(sim.cmd({ type: 'nextChapter' }), { ok: false, reason: 'notBuilt' });
  const save = json(sim.save());
  assert.equal(save.checkpoints.wave.cleared, BUILT);
  const loaded = createSim({ save: structuredClone(save), ...SAVE_OPTIONS });
  assert.deepEqual([loaded.state.phase, loaded.state.wave.next, loaded.state.run.waitFor], ['chapterClear', null, BUILT + 1]);
  const before = json(loaded.save());
  for (let i = 0; i < 600; i++) loaded.step(DT);
  loaded.cmd({ type: 'skipIntro' });
  assert.equal(loaded.cmd({ type: 'nextChapter' }).reason, 'notBuilt');
  assert.deepEqual(json(loaded.save()), before);
  assert.equal(loaded.state.chapter, BUILT);
  // The title reads it as waiting for the next stage.
  const { data, saves } = store(t, { [SPRING]: JSON.stringify(save) });
  assert.deepEqual(springSlot(saves.readEntry('spring')), { waiting: true, next: BUILT + 1 });
  assert.equal(data.get(SPRING), JSON.stringify(save));
});

test('3.8.0 a save past the built stages is a later update\'s: newerSave, read as waiting, and its slot is left as it was', t => {
  const base = json(springAt(1, BUILT).sim.save());
  const five = structuredClone(base);
  for (const cp of Object.values(five.checkpoints)) if (cp) cp.chapter = BUILT + 1;
  const later = json(waiting(1).save());
  later.run.waitFor = BUILT + 2;
  for (const save of [five, later]) {
    assert.throws(() => createSim({ save: structuredClone(save), ...SAVE_OPTIONS }), /newerSave/);
    const raw = JSON.stringify(save), { data, saves, advance } = store(t, { [SPRING]: raw });
    const slot = springSlot(saves.readEntry('spring'));
    assert.deepEqual(slot, { waiting: true, next: save === five ? BUILT + 1 : BUILT + 2 });
    advance(60000);
    saves.readEntry('spring');
    assert.equal(data.get(SPRING), raw, 'kept byte for byte');
  }
});

test('3.8.0 2부 records: 1부\'s key keeps its bytes, both keys survive either kind, an unknown key survives, a corrupt value is replaced', () => {
  const data = new Map(), storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => { data.set(k, String(v)); }, removeItem: k => { data.delete(k); } };
  const winter = createSim({ seed: 5 }).state;
  winter.stats.chapterTimes = [100, 200];
  assert.ok(remember(winter, storage));
  const bytes = data.get(RECORDS);
  const spring = waiting(1).state;
  assert.ok(remember(spring, storage));
  assert.equal(data.get(RECORDS), bytes, 'records-v1 is untouched by a 2부 run');
  assert.deepEqual(springRecords(storage).fair.best, BUILT);
  assert.deepEqual(springRecords(storage).fair.times.slice(0, BUILT + 1), [...Array(BUILT - 1).fill(60), spring.stats.chapterTimes[BUILT - 1], null]);
  assert.equal(springRecords(storage).fair.total, null);
  winter.stats.chapterTimes = [90, 200, 300];
  assert.ok(remember(winter, storage));
  assert.equal(springRecords(storage).fair.best, BUILT, 'a 1부 row leaves the 2부 key');
  assert.deepEqual(records(storage).fair.times.slice(0, 3), [90, 200, 300]);
  // A later build's key in the 2부 record rides along; a corrupt value (an array, a string) is replaced, not spread into the record.
  const stored = JSON.parse(data.get(SPRING_RECORDS));
  data.set(SPRING_RECORDS, JSON.stringify({ ...stored, acts: { 2: 'later' } }));
  assert.ok(remember(spring, storage));
  assert.deepEqual(JSON.parse(data.get(SPRING_RECORDS)).acts, { 2: 'later' });
  for (const corrupt of [JSON.stringify([1, 2, 3]), JSON.stringify('fair'), '{not json']) {
    data.set(SPRING_RECORDS, corrupt);
    assert.ok(remember(spring, storage));
    const out = JSON.parse(data.get(SPRING_RECORDS));
    assert.deepEqual(Object.keys(out), ['fair', 'assisted'], corrupt);
    assert.equal(out.fair.best, BUILT);
  }
  assert.equal(data.get(RECORDS), JSON.stringify(JSON.parse(data.get(RECORDS))), 'still one JSON value');
});

// 3.6.0's validRecord (ui/share.js at 3.6.0), copied: a 2부 link must still read there, as a run with no splits.
const cleanNick = n => typeof n === 'string' ? Array.from(n.replace(/[\u0000-\u001f\u007f‪-‮⁦-⁩]/g, '').trim()).slice(0, 12).join('') : '';
const integer = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
function validRecord360(r) {
  return !!r && r.v === 1 && typeof r.n === 'string' && cleanNick(r.n) === r.n && ['easy', 'normal', 'hard'].includes(r.d)
    && Array.isArray(r.t) && r.t.length <= CHAPTERS.length && r.t.every(validRecordSeconds)
    && (r.start === undefined || (Number.isInteger(r.start) && r.start >= 1 && r.start <= CHAPTERS.length && r.start + r.t.length - 1 <= CHAPTERS.length))
    && integer(r.k, MAX_COUNTER) && validEndlessWave(r.w) && (r.f === 1 || r.f === 0);
}

test('3.8.0 a 2부 record link round-trips here and reads in 3.6.0 as a run with no splits', () => {
  const s = waiting(1).state;
  const record = runRecord(s, '다람쥐');
  assert.deepEqual(record.t, []);
  assert.equal(record.s.length, BUILT);
  const link = recordLink(record, 'https://example.test/acorn-guard/');
  assert.deepEqual(receivedRecord(new URL(link).hash), record);
  assert.ok(validRecord360(record));
  assert.ok(validRecord360(JSON.parse(Buffer.from(new URL(link).hash.slice(3).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'))));
  // A link with both 2부 and 1부 splits is not one this build writes or reads.
  assert.throws(() => recordLink({ ...record, t: [60] }, 'https://example.test/'));
});

test('3.8.0 an admin 2부 run writes no record row; a plain one writes its own key only', async t => {
  for (const admin of [true, false]) {
    const { data, saves } = store(t);
    const sim = waiting(1);
    if (admin) sim.state.run.admin = true;
    saves.read('spring');
    saves.setRunning(true, 'spring');
    saves.persist(sim, [{ type: 'checkpoint' }, { type: 'chapterClear' }]);
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(data.has(RECORDS), false);
    assert.equal(data.has(SPRING_RECORDS), !admin, admin ? 'admin' : 'plain');
    assert.ok(data.has(SPRING), 'the slot is written either way');
  }
});

test('3.8.0 a cleared act 1 (no 2부 total) does not open the endless forest; a 2부 total would', () => {
  const data = new Map(), storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => { data.set(k, String(v)); }, removeItem() {} };
  assert.ok(remember(waiting(1).state, storage));
  assert.equal(springRecords(storage).fair.best, BUILT);
  assert.equal(endlessOpen(records(storage), springRecords(storage)), false);
  data.set(SPRING_RECORDS, JSON.stringify({ fair: { times: [], best: 16, total: 3600 } }));
  assert.equal(endlessOpen(records(storage), springRecords(storage)), true);
});

test('3.8.0 a 2부 save names no other campaign, and the lost squirrel\'s card is found on stage 2 or later of 2부 only', () => {
  const at = stage => json(springAt(1, stage).sim.save());
  const autumn = at(2);
  autumn.run.campaign = 'autumn';
  assert.throws(() => createSim({ save: autumn }), /badSave/);
  const withFound = (save, found) => { for (const cp of Object.values(save.checkpoints)) if (cp) cp.perks.found = found; return save; };
  assert.throws(() => createSim({ save: withFound(at(1), 2) }), /badSave/, 'found 2 at stage 1');
  assert.throws(() => createSim({ save: withFound(at(2), 1) }), /badSave/, 'found 1');
  assert.doesNotThrow(() => createSim({ save: withFound(at(2), 2) }), 'found 2 at stage 2');
  const winter = json(createSim({ seed: 1 }).save());
  assert.throws(() => createSim({ save: withFound(winter, 2) }), /badSave/, 'found in a 1부 save');
  const asWinter = at(2);
  delete asWinter.run.campaign;
  assert.throws(() => createSim({ save: asWinter }), /badSave/, 'a 2부 board without its campaign');
});
