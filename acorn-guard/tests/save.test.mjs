import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS } from '../src/data/chapters.js';
import { WAVES } from '../src/data/waves.js';
import { COIN, CRATE, DT, ENDLESS, PAD, SLOT, WAVE } from '../src/data/constants.js';
import { TOWERS } from '../src/data/towers.js';
import { growthKey, GROWTH_KEYS } from '../src/sim/towers.js';
import { TUNING } from '../src/data/tuning.js';
import { practiceSim } from '../src/game/practice.js';
import { createSaveStore } from '../src/game/save.js';
import { earlyBonus } from '../src/sim/waves.js';
import { createSim } from '../src/sim/index.js';
import { capture } from '../src/sim/checkpoint.js';
import { makeMvpBook, receivedRecord, recordLink, records, remember, runRecord } from '../src/ui/share.js';
import { ENDLESS_PAY } from '../src/data/endless-pay.js';
import { readFileSync } from 'node:fs';

const STORY = 'acorn-guard-save-v1', FOREST = 'acorn-guard-endless-v1';
const RECORDS = 'acorn-guard-records-v1', LEASE = 'acorn-guard-lease';
const FIRST = 'aa00000000000007', SECOND = 'bb00000000000007';
const conflict = '다른 탭에서 바뀐 기록이 있어요. 여기서는 저장하지 않아요';
const checkpoint = [{ type: 'checkpoint' }];

function envelope(wave = 1, id = FIRST, mode = 'story') {
  const save = createSim({ seed: 7, runId: id, mode }).save();
  if (wave > 1) {
    const cp = structuredClone(save.checkpoints.wave);
    save.checkpoints.wave = cp;
    const next = (mode === 'endless' ? ENDLESS.offset : 0) + wave;
    Object.assign(cp.wave, { latest: next - 1, latestIndex: wave - 2, next });
    cp.waveStart = { called: false, bonus: 0 };
    cp.tick = wave * 60;
    cp.t = wave;
    if (mode === 'endless') cp.endless = { current: wave - 1, wave: wave - 1 };
  }
  return save;
}

// v2: animals are still on the road, so the 80-acorn call pays the overlap premium (×1.5 = 120).
test('a stage-four wave replays its overlap call bonus exactly once', () => {
  const sim = practiceSim(4, { seed: 7 }), state = sim.state;
  const secondWave = state.wave.next + 1;
  assert.ok(sim.cmd({ type: 'ready' }).ok);
  for (let i = 0; i < 6000 && !state.wave.canCall; i++) {
    if (state.phase === 'perk') sim.cmd({ type: 'pickPerk', offerId: state.perks.offer.id, index: 0 });
    else sim.step(DT);
  }
  // v2.1: the countdown is 7 s (was 10), so the bonus follows it; the fixture reads it from the game.
  const bonus = state.wave.callBonus;
  assert.deepEqual([state.wave.next, state.wave.nextIn], [secondWave, CHAPTERS[3].countdown]);
  assert.ok(state.wave.callField > 0, 'live enemies earn the overlap premium');
  const standard = earlyBonus(state.wave, state.wave.nextIn);
  assert.ok(standard > 0);
  assert.equal(bonus, Math.floor(standard * COIN.overlapMul));
  // Use the review's wallet so changes to chapter 4 loot do not alter this replay fixture.
  state.money = 2151;
  assert.ok(sim.cmd({ type: 'callWave' }).ok);
  assert.equal(state.money, 2151 + bonus);
  const save = JSON.parse(JSON.stringify(sim.save()));
  assert.equal(save.checkpoints.wave.money, 2151);
  assert.deepEqual(save.checkpoints.wave.waveStart, { called: true, bonus });

  for (const manual of [true, false]) {
    const replay = createSim({ save });
    assert.equal(replay.state.money, 2151);
    assert.equal(replay.state.wave.callBonus, bonus);
    if (manual) assert.ok(replay.cmd({ type: 'callWave' }).ok);
    else for (let i = 0; i < Math.round(WAVE.retry / DT); i++) replay.step(DT);
    assert.equal(replay.state.money, 2151 + bonus);
    assert.equal(replay.state.wave.latest, secondWave);
    assert.equal(replay.cmd({ type: 'callWave' }).ok, false);
    const events = replay.drainEvents();
    assert.deepEqual(events.filter(e => e.type === 'callEarly'), [{ type: 'callEarly', globalIndex: secondWave, bonus }]);
    assert.deepEqual(events.filter(e => e.type === 'waveStart').map(e => e.called), [true]);
    const again = createSim({ save: replay.save() });
    assert.equal(again.state.money, 2151);
    assert.ok(again.cmd({ type: 'callWave' }).ok);
    assert.equal(again.state.money, 2151 + bonus);
  }

  const natural = envelope(2); // A timer expired with no skipped time.
  const replay = createSim({ save: natural }), wallet = replay.state.money;
  assert.equal(replay.state.wave.callBonus, 0);
  assert.ok(replay.cmd({ type: 'callWave' }).ok);
  assert.equal(replay.state.money, wallet);
  assert.ok(!replay.drainEvents().some(e => e.type === 'callEarly'));
  for (const bonus of [-1, 0.5, 121, 2 ** 40]) {
    save.checkpoints.wave.waveStart.bonus = bonus;
    assert.throws(() => createSim({ save }), /badSave/);
  }
});

test('wave 2 rejects impossible skipped countdown time', () => {
  const save = envelope(2), cp = save.checkpoints.wave;
  const countdown = CHAPTERS[0].countdown, maxSkip = countdown - WAVE.autoNext;
  const bonus = Math.floor(countdown * (2 + 0.2 * cp.wave.next));
  Object.assign(cp, { skippedCountdown: maxSkip, waveStart: { called: true, bonus } });
  assert.doesNotThrow(() => createSim({ save }));
  for (const bad of [2 ** 40, countdown + 1, maxSkip + DT, -DT]) {
    cp.skippedCountdown = bad;
    assert.throws(() => createSim({ save }), /badSave/);
  }
  cp.skippedCountdown = 0;
  for (const mode of ['story', 'endless']) {
    const opening = envelope(1, FIRST, mode);
    opening.checkpoints.chapter.skippedCountdown = DT;
    assert.throws(() => createSim({ save: opening }), /badSave/);
  }
  const lastWave = WAVES[0].length;
  const cleared = envelope(lastWave);
  const card = cleared.checkpoints.wave;
  Object.assign(card, { cleared: 1, waveStart: null });
  Object.assign(card.wave, { next: null, latestIndex: lastWave - 1, latest: lastWave });
  cleared.checkpoints.chapter = card;
  assert.doesNotThrow(() => createSim({ save: cleared }));
  card.skippedCountdown = DT;
  assert.throws(() => createSim({ save: cleared }), /badSave/);
});

test('rain needs a future drop and a purse earned by the saved wave', () => {
  const save = practiceSim(4, { seed: 7 }).save(), cp = save.checkpoints.wave;
  const period = Math.round(CRATE.rainInterval / DT);
  // 3.0.9: purses follow the wave number and the stage's coin scale; a saved rain may hold up to the big purse.
  // 3.6.0: up to a 777's with all four buffs at their caps (two purses and half a purse for each: sim/economy.js openCrate).
  // A chapter opening also admits a rain still falling from the previous chapter's last wave.
  assert.equal(cp.wave.latestIndex, -1);
  const purseIn = ch => Math.max(1, Math.round(CRATE.purse * Math.max(1, cp.wave.latest) * TUNING.coinMul[ch - 1])) *
    Math.max(CRATE.bigMul, SLOT.jackpotPurse + 4 * SLOT.cappedPurse);
  const purse = Math.max(purseIn(cp.chapter), purseIn(cp.chapter - 1));
  for (const rain of [{ ticks: 1, remaining: 100 }, { ticks: period - 1, remaining: 1 },
    { ticks: period, remaining: purse + 1 }]) {
    cp.rain = rain;
    assert.throws(() => createSim({ save }), /badSave/);
  }
  cp.rain = { ticks: 1, remaining: 0 };
  assert.doesNotThrow(() => createSim({ save }));
  cp.rain = { ticks: period, remaining: purse };
  const replay = createSim({ save });
  replay.step(DT);
  assert.deepEqual(replay.drainEvents().filter(e => e.type === 'coinSpawn').map(e => e.value), [purse]);
});

class FifoLocks {
  queue = [];
  owner = null;
  forTab(tab) {
    return { request: (name, grant) => {
      assert.equal(name, 'acorn-guard-save');
      return new Promise((resolve, reject) => this.queue.push({ tab, grant, resolve, reject }));
    } };
  }
  async drain() {
    while (this.queue.length) {
      await Promise.resolve(); // A request never runs its callback inline.
      const { tab, grant, resolve, reject } = this.queue.shift();
      assert.equal(this.owner, null);
      this.owner = tab;
      try {
        const result = grant();
        assert.equal(result?.then, undefined, 'the critical section must be synchronous');
        resolve(result);
      } catch (error) { reject(error); throw error; }
      finally { this.owner = null; }
    }
    await Promise.resolve();
  }
}

function environment(t, locked = true) {
  let now = 50000;
  t.mock.method(Date, 'now', () => now);
  const data = new Map(), writes = [], failures = new Map();
  const locks = new FifoLocks();
  const env = {
    data, writes, locks, beforeSet: null,
    advance(ms) { now += ms; },
    fail(op, key) { failures.set(op + key, 1); },
    settle() { return locks.drain(); },
    tab(name,visible=()=>true) {
      function check(op, key) {
        if (failures.delete(op + key)) throw Error('injected storage failure');
      }
      const storage = {
        getItem(key) { check('get', key); return data.get(key) ?? null; },
        setItem(key, raw) {
          check('set', key);
          env.beforeSet?.(name, key);
          writes.push({ name, key, lock: locks.owner, op: 'set' });
          data.set(key, String(raw));
        },
        removeItem(key) {
          check('remove', key);
          writes.push({ name, key, lock: locks.owner, op: 'remove' });
          data.delete(key);
        },
      };
      const host = Object.assign(new EventTarget(), { document: new EventTarget(), localStorage: storage,
        navigator: locked ? { locks: locks.forTab(name) } : {} });
      const messages = [];
      const store = createSaveStore({ host, toast: message => messages.push(message),titleVisible:visible,
        presentNotice:message=>{ messages.push(message); return true; } });
      return { host, store, messages, storage };
    },
    assertLocked() {
      assert.ok(writes.length);
      for (const write of writes) assert.equal(write.lock, locked ? write.name : null, write.op + ' ' + write.key);
    },
  };
  return env;
}

for (const locked of [true, false]) {
  const variant = locked ? 'Web Locks' : 'synchronous fallback';
  test('stale tab preserves the newer checkpoint and its backup / ' + variant, async t => {
    const env = environment(t, locked), a = env.tab('A'), b = env.tab('B');
    const original = JSON.stringify(envelope(2));
    env.data.set(STORY, original);
    const stale = a.store.read();
    a.store.setRunning(true);
    await env.settle();
    b.store.read();
    env.advance(15001);
    b.store.setRunning(true);
    b.store.persist(createSim({ save: envelope(4) }), checkpoint);
    await env.settle();
    const newer = env.data.get(STORY);
    assert.equal(JSON.parse(newer).checkpoints.wave.wave.next, 4);
    a.store.persist(stale, checkpoint);
    await env.settle(); // B still has the lease.
    env.advance(15001);
    a.store.retry();
    await env.settle();
    a.store.persist(stale, checkpoint);
    assert.equal(env.data.get(STORY), newer);
    assert.equal(env.data.get(STORY + '-prev'), original);
    assert.equal(a.messages.filter(message => message === conflict).length, 1);
    assert.ok(a.store.readOnly);
    env.assertLocked();
  });

  test('same seed with a different run id cannot overwrite a replacement / ' + variant, async t => {
    const env = environment(t, locked), a = env.tab('A'), b = env.tab('B');
    const original = JSON.stringify(envelope(5));
    env.data.set(STORY, original);
    const stale = a.store.read();
    b.store.read();
    b.store.setRunning(true);
    b.store.persist(createSim({ seed: 7, runId: SECOND }), checkpoint);
    await env.settle();
    b.store.setRunning(false);
    await env.settle();
    a.store.setRunning(true);
    a.store.persist(stale, checkpoint);
    await env.settle();
    assert.equal(JSON.parse(env.data.get(STORY)).run.id, SECOND);
    assert.equal(env.data.get(STORY + '-prev'), original);
    assert.ok(a.store.readOnly);
    env.assertLocked();
  });
}

test('FIFO lock serializes interleaved comparisons and commits only the latest envelope', async t => {
  const env = environment(t), a = env.tab('A'), b = env.tab('B');
  a.store.read();
  b.store.read();
  a.store.setRunning(true);
  a.store.persist(createSim({ save: envelope(2) }), checkpoint);
  a.store.persist(createSim({ save: envelope(3) }), checkpoint);
  assert.equal(env.locks.queue.length, 1);
  let interrupted = false;
  env.beforeSet = (tab, key) => {
    if (tab !== 'A' || key !== STORY) return;
    interrupted = true;
    // A has compared the empty slot. Its lease expires before the write.
    env.advance(15001);
    b.store.setRunning(true);
    b.store.persist(createSim({ seed: 7, runId: SECOND }), checkpoint);
  };
  assert.equal(env.data.has(STORY), false);
  await env.settle();
  assert.ok(interrupted);
  assert.ok(b.store.readOnly);
  assert.equal(JSON.parse(env.data.get(STORY)).checkpoints.wave.wave.next, 3);
  assert.deepEqual(env.writes.filter(w => w.key === STORY).map(w => w.name), ['A']);
  assert.equal(env.data.has(STORY + '-prev'), false);
  env.assertLocked();
});

for (const event of ['pagehide', 'visibilitychange']) {
  test(event + ' flushes a pending checkpoint inside its lock grant', async t => {
    const env = environment(t), { store, host } = env.tab('A');
    const first = JSON.stringify(envelope(2));
    env.data.set(STORY, first);
    store.read();
    store.setRunning(true);
    store.persist(createSim({ save: envelope(3) }), checkpoint);
    if (event === 'pagehide') host.dispatchEvent(new Event(event));
    else { host.document.hidden = true; host.document.dispatchEvent(new Event(event)); }
    assert.equal(env.data.get(STORY), first);
    assert.equal(env.data.has(LEASE), false);
    await env.settle();
    assert.equal(JSON.parse(env.data.get(STORY)).checkpoints.wave.wave.next, 3);
    assert.equal(env.data.get(STORY + '-prev'), first);
    env.assertLocked();
    assert.equal(env.writes.filter(w => w.key === STORY).length, 1);
    assert.equal(env.data.has(LEASE), event !== 'pagehide');
  });
}

test('pagehide flush rechecks a foreign lease and a changed slot', async t => {
  const env = environment(t), a = env.tab('A'), b = env.tab('B');
  const original = JSON.stringify(envelope(3));
  env.data.set(STORY, original);
  const stale = a.store.read();
  b.store.read();
  b.store.setRunning(true);
  b.store.persist(createSim({ seed: 7, runId: SECOND }), checkpoint);
  await env.settle();
  a.store.setRunning(true);
  a.store.persist(stale, checkpoint);
  a.host.document.hidden = true;
  a.host.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(a.messages.length, 0);
  env.advance(15001);
  a.host.dispatchEvent(new Event('pagehide'));
  await env.settle();
  assert.ok(a.messages.includes(conflict));
  assert.equal(JSON.parse(env.data.get(STORY)).run.id, SECOND);
  assert.equal(env.data.get(STORY + '-prev'), original);
});

test('failed checkpoint write retries on title with its backup intact', async t => {
  const env = environment(t), { store } = env.tab('A');
  const original = JSON.stringify(envelope(2));
  env.data.set(STORY, original);
  store.read();
  store.setRunning(true);
  env.fail('set', STORY);
  store.persist(createSim({ save: envelope(4) }), checkpoint);
  await env.settle();
  assert.equal(env.data.get(STORY), original);
  store.setRunning(false);
  await env.settle();
  assert.equal(store.readEntry().checkpoint.wave.next, 4);
  env.advance(2001);
  store.retry();
  await env.settle();
  assert.equal(JSON.parse(env.data.get(STORY)).checkpoints.wave.wave.next, 4);
  assert.equal(env.data.get(STORY + '-prev'), original);
  assert.equal(env.data.has(LEASE), false);
  env.assertLocked();
});

for (const restart of [false, true]) {
  test('immutable record retries across title' + (restart ? ' and a new run' : ''), async t => {
    const env = environment(t), { store } = env.tab('A');
    function startEndlessWave(runId) {
      const sim = createSim({ seed: 7, runId, mode: 'endless' });
      assert.deepEqual(sim.cmd({ type: 'skipIntro' }), { ok: true });
      assert.equal(sim.state.phase, 'build');
      assert.ok(!sim.drainEvents().some(e => e.type === 'waveStart'));
      assert.deepEqual(sim.cmd({ type: 'ready' }), { ok: true });
      const events = sim.drainEvents();
      assert.deepEqual(events.filter(e => e.type === 'waveStart').map(e => e.index), [0]);
      return { sim, events };
    }
    const { sim, events } = startEndlessWave(FIRST);
    store.setRunning(true, 'endless');
    sim.state.endless.wave = 19;
    env.fail('set', RECORDS);
    store.persist(sim, events);
    await env.settle();
    assert.equal(env.data.has(RECORDS), false);
    sim.state.run.assisted = true;
    sim.state.endless.wave = 99;
    store.setRunning(false);
    await env.settle();
    if (restart) {
      store.read('endless');
      store.setRunning(true, 'endless');
      const fresh = startEndlessWave(SECOND);
      store.persist(fresh.sim, fresh.events);
      await env.settle();
    }
    env.advance(2001);
    store.retry();
    await env.settle();
    const records = JSON.parse(env.data.get(RECORDS));
    assert.equal(records.fair.endless, 19);
    assert.equal(records.assisted.endless, 0);
    assert.equal(env.data.has(LEASE), restart);
    env.assertLocked();
  });
}

test('victory removes only its own slot after the immutable record is durable', async t => {
  const env = environment(t), { store } = env.tab('A');
  const original = JSON.stringify(envelope(5));
  env.data.set(STORY, original);
  const sim = store.read();
  store.setRunning(true);
  Object.assign(sim.state, { phase: 'victory', t: 3500 });
  sim.state.stats.chapterTimes = [500, 600, 700, 800, 900];
  env.fail('set', RECORDS);
  store.persist(sim, [{ type: 'victory' }]);
  await env.settle();
  assert.equal(env.data.get(STORY), original);
  sim.state.stats.chapterTimes[0] = 42;
  store.setRunning(false);
  env.advance(2001);
  store.retry();
  await env.settle();
  assert.equal(env.data.has(STORY), false);
  const row = JSON.parse(env.data.get(RECORDS)).fair;
  assert.equal(row.times[0], 500);
  assert.equal(row.total, 3500);
  const recordWrite = env.writes.findIndex(w => w.key === RECORDS);
  assert.ok(recordWrite >= 0 && recordWrite < env.writes.findIndex(w => w.key === STORY && w.op === 'remove'));
  env.assertLocked();
});

// 3.4.0 review: a tower that reaches Lv5 rolls its star reel, and game/save.js writes the run on that 'starRoll' while the receipt waits to be
// seen. That save must load: the validator took the receipt's growth line from STAR.bonus, which a scarecrow's ('restraw' then) was not in,
// so quitting during a scarecrow's reel lost the run. Now both lines are checked against what applySpin writes (GROWTH_KEYS, the reel).
function starReel(family,seed=1) {
  const sim=practiceSim(3,{seed,manualUpgrade:true}), s=sim.state;
  if (s.phase==='chapterIntro') sim.cmd({type:'skipIntro'});
  assert.ok(sim.cmd({type:'adminMoney'}).ok);
  const p=s.plots.find(p=>p.open && !p.towerId);
  const press=cmd=>{
    Object.assign(s.hero,{x:p.padX,z:p.padZ});
    for (let i=0;i<Math.ceil(PAD.dwell/DT)+2;i++) sim.step(DT);
    sim.drainEvents();
    assert.ok(sim.cmd({...cmd,plotId:p.id}).ok,JSON.stringify(cmd));
    return sim.drainEvents().find(e=>e.type==='starRoll');
  };
  press({type:'build',family});
  let roll=null;
  for (let level=2;level<=5;level++) roll=press(level===4 ? {type:'branch',branch:'A'} : {type:'upgrade'});
  assert.ok(roll,family+' rolled at Lv5');
  return {sim,roll};
}
test('a save written during a star reel loads with the receipt still waiting, the scarecrow\'s too',async t=>{
  assert.deepEqual([...GROWTH_KEYS].sort(),[...new Set(Object.values(TOWERS).map(growthKey))].sort());
  for (const family of ['scarecrow','dandelion','fountain','sling']) {
    const {sim,roll}=starReel(family), save=sim.save();
    assert.deepEqual(save.run.starReceipts.map(r=>[r.receipt,r.growth.key]),[[roll.receipt,growthKey(TOWERS[family])]],family);
    const loaded=createSim({save:structuredClone(save),practice:true,manualUpgrade:true});
    assert.deepEqual(loaded.state.run.starReceipts.map(r=>r.receipt),[roll.receipt],family+': createSim({save}) keeps the waiting receipt');
    loaded.acknowledgeStar(roll.receipt);
    assert.equal(loaded.state.run.starReceipts.length,0);
    // A growth line no tower can write is still refused.
    const forged=structuredClone(save);
    forged.run.starReceipts[0].growth.key='restraw';
    assert.throws(()=>createSim({save:forged,practice:true}),/badSave/,family);
  }
  // The app's own read of a story save written at the scarecrow's 'starRoll' (game/save.js persist), the reel not yet seen.
  const env=environment(t),{store}=env.tab('A');
  const save=starReel('scarecrow',2).sim.save();
  Object.assign(save.run,{id:FIRST,practice:false});
  env.data.set(STORY,JSON.stringify(save));
  const restored=store.read();
  assert.ok(restored,'the run is still there');
  assert.equal(restored.state.run.starReceipts.length,1);
  assert.equal(restored.state.towers.find(t=>t.type==='scarecrow').level,5);
});

test('a completed campaign remains resumable until its last paid star receipt is visible',async t=>{
  const env=environment(t),{store}=env.tab('A');
  const save=practiceSim(CHAPTERS.length,{seed:7}).save(),cp=save.checkpoints.wave;
  Object.assign(save.run,{id:FIRST,practice:false,starSequence:2});
  const change={key:'dmg',before:100,after:120};
  save.run.starReceipts=[1,2].map(receipt=>({receipt,towerId:cp.towers[0].id,star:receipt,name:'새총',
    result:'dmg',reel:['dmg'],growth:change,effect:change,x:0,z:0,jackpot:receipt===2,refund:receipt===2?300:0}));
  // 3.2.0: practiceSim(20) opens with the winter supply's pick pending; a campaign that was won took it.
  Object.assign(cp,{cleared:CHAPTERS.length,skippedCountdown:0,waveStart:null,perks:{...cp.perks,pending:0}});
  delete cp.buildLeft;
  Object.assign(cp.wave,{latest:WAVES.flat().length,latestIndex:WAVES.at(-1).length-1,next:null,nextMod:null,nextChampions:[]});
  save.checkpoints.chapter=cp;
  env.data.set(STORY,JSON.stringify(save));
  let sim=store.read(); store.setRunning(true);
  for(const remaining of [2,1]) {
    assert.equal(sim.state.phase,'victory');
    assert.equal(sim.state.run.starReceipts.length,remaining);
    store.persist(sim,sim.drainEvents()); await env.settle();
    assert.ok(env.data.has(STORY));
    const id=sim.state.run.starReceipts[0].receipt;
    sim.acknowledgeStar(id);sim.acknowledgeStar(id);
    store.persist(sim,sim.drainEvents()); await env.settle();
    sim=store.read();
  }
  assert.equal(sim,null);
  assert.ok(env.data.has(RECORDS));
});

test('delayed victory removal preserves a replacement from another tab', async t => {
  const env = environment(t), a = env.tab('A'), b = env.tab('B');
  const original = JSON.stringify(envelope(5));
  env.data.set(STORY, original);
  const sim = a.store.read();
  a.store.setRunning(true);
  Object.assign(sim.state, { phase:'victory', t:3500 });
  env.fail('set', RECORDS);
  a.store.persist(sim, [{ type:'victory' }]);
  await env.settle();
  a.store.setRunning(false);
  await env.settle();
  b.store.read();
  b.store.setRunning(true);
  b.store.persist(createSim({ seed:7, runId:SECOND }), checkpoint);
  await env.settle();
  b.store.setRunning(false);
  await env.settle();
  env.advance(2001);
  a.store.retry();
  await env.settle();
  assert.equal(JSON.parse(env.data.get(RECORDS)).fair.total, 3500);
  assert.equal(JSON.parse(env.data.get(STORY)).run.id, SECOND);
  assert.equal(env.data.get(STORY + '-prev'), original);
  env.assertLocked();
});

for (const [mode, key, otherMode, otherKey] of [
  ['story', STORY, 'endless', FOREST], ['endless', FOREST, 'story', STORY],
]) {
  test('wrong-mode envelope is quarantined verbatim in the ' + mode + ' slot', async t => {
    const env = environment(t), { store, messages } = env.tab('A');
    const wrong = JSON.stringify(envelope(3, FIRST, otherMode), null, 2);
    const other = JSON.stringify(envelope(4, SECOND, otherMode));
    const backup = JSON.stringify(envelope(2, FIRST, mode));
    env.data.set(key, wrong);
    env.data.set(key + '-prev', backup);
    env.data.set(key + '-bad', 'earlier unreadable bytes');
    env.data.set(otherKey, other);
    env.fail('set', key + '-bad');
    assert.equal(store.read(mode), null);
    assert.equal(store.read(mode), null);
    await env.settle();
    assert.equal(env.data.get(key), wrong);
    env.advance(2001);
    store.retry();
    await env.settle();
    assert.equal(env.data.has(key), false);
    assert.equal(env.data.get(key + '-bad'), wrong);
    assert.equal(env.data.get(key + '-prev'), backup);
    assert.equal(env.data.get(otherKey), other);
    assert.equal(messages.filter(m => m.includes('읽을 수 없어서')).length, 1);
    env.assertLocked();
  });
}

test('checkpoints after quarantine preserve bad bytes and rotate the last good primary', async t => {
  const env = environment(t), { store } = env.tab('A');
  const backup = JSON.stringify(envelope(2), null, 2);
  env.data.set(STORY + '-prev', backup);
  env.data.set(STORY, 'broken JSON');
  assert.equal(store.read(), null);
  store.setRunning(true);
  const first = createSim({ save: envelope(3) });
  store.persist(first, checkpoint);
  await env.settle();
  const primary = env.data.get(STORY);
  assert.equal(env.data.get(STORY + '-prev'), backup);
  assert.equal(createSim({ save: JSON.parse(primary) }).checkpoints.wave.wave.next, 3);

  const next = createSim({ save: envelope(4) });
  env.fail('set', STORY);
  store.persist(next, checkpoint);
  await env.settle();
  assert.equal(env.data.get(STORY), primary);
  env.advance(2001);
  store.retry();
  await env.settle();
  assert.equal(env.data.get(STORY + '-prev'), primary);
  assert.equal(store.readEntry().checkpoint.wave.next, 4);
  assert.equal(env.data.get(STORY + '-bad'), 'broken JSON');
  assert.equal(env.writes.filter(w => w.key === STORY + '-bad').length, 1);
  env.assertLocked();
});

test('a changed unreadable primary stays untouched until a title read authorizes quarantine', async t => {
  const env = environment(t), { store, host } = env.tab('A');
  const backup = JSON.stringify(envelope(2));
  env.data.set(STORY + '-prev', backup);
  env.data.set(STORY, JSON.stringify(envelope(3)));
  store.read();
  store.setRunning(true);
  store.persist(createSim({ save: envelope(4) }), checkpoint);
  const bad = JSON.stringify({ ...envelope(2), rules: 'broken' }, null, 2);
  env.data.set(STORY, bad);
  host.document.hidden = true;
  host.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(env.data.get(STORY), bad);
  await env.settle();
  assert.equal(env.data.get(STORY + '-prev'), backup);
  assert.equal(env.data.get(STORY), bad);
  assert.equal(env.data.has(STORY + '-bad'), false);
  assert.ok(store.readOnly);
  store.setRunning(false);
  assert.equal(store.readEntry(), null);
  await env.settle();
  assert.equal(env.data.get(STORY + '-bad'), bad);
  assert.equal(env.data.has(STORY), false);
  env.assertLocked();
});

test('10,000 failed record attempts keep bounded rows and recover once per key', async t => {
  const env = environment(t), { store } = env.tab('A');
  let failedWrites = 0;
  env.beforeSet = (_, key) => {
    if (key === RECORDS) { failedWrites++; throw Error('storage full'); }
  };
  const forest = createSim({ seed: 7, mode: 'endless' });
  const started = [{ type: 'waveStart' }];
  for (let i = 0; i < 10000; i++) {
    if (i % 100 === 0) store.setRunning(true, 'endless');
    forest.state.endless.wave = 10000 - i;
    store.persist(forest, started);
    await env.settle();
  }
  assert.equal(failedWrites, 10000);
  assert.equal(store.pendingRecordCount, 1);

  const original = JSON.stringify(envelope(5));
  env.data.set(STORY, original);
  const story = store.read();
  store.setRunning(true, 'story');
  for (const [phase, t, times] of [
    ['victory', 500, [30, 90, 55, 50, 40]],
    ['victory', 450, [40, 80, 30, 40, 50]],
    ['chapterClear', 20, [20]],
  ]) {
    Object.assign(story.state, { phase, t });
    story.state.stats.chapterTimes = times;
    store.persist(story, [{ type: phase }]);
    await env.settle();
  }
  assert.equal(store.pendingRecordCount, 2);
  assert.equal(env.data.get(STORY), original);

  env.beforeSet = null;
  const before = env.writes.length;
  env.advance(2001);
  store.retry();
  await env.settle();
  assert.deepEqual(env.writes.slice(before).map(w => [w.op, w.key]),
    [['set', RECORDS], ['set', RECORDS], ['remove', STORY]]);
  assert.equal(store.pendingRecordCount, 0);
  const row = JSON.parse(env.data.get(RECORDS)).fair;
  assert.deepEqual(row, { times: [20, 80, 30, 40, 40, ...Array(CHAPTERS.length - 5).fill(null)], total: 450, endless: 10000 });
  env.assertLocked();
});

test('saved and legacy MVP rows drop garbage and retain valid chapter winners', t => {
  const env = environment(t, false), { store, storage } = env.tab('A');
  const recordDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  t.after(() => {
    if (recordDescriptor) Object.defineProperty(globalThis, 'localStorage', recordDescriptor);
    else delete globalThis.localStorage;
  });
  const hostile = { family: { toString: null, valueOf: null }, damage: 1e300 };
  const best = { family: 'cannon', damage: 1e12 };
  const wave = { ...hostile, chapters: { 0:best, 1:best, 2:hostile, 3:{family:'constructor',damage:1},
    4:{family:'sling',damage:'3'}, 5:{family:'sling',damage:-1}, [CHAPTERS.length + 1]:best, '01':best } };
  const chapter = { family:'sling', damage:3, chapters:[] };
  for (const legacy of [false, true]) {
    const save = envelope(2);
    if (legacy) env.data.set(RECORDS, JSON.stringify({ retired: { seed:7, difficulty:'normal',
      wave:{...wave,index:2}, chapter:{...chapter,index:1} } }));
    else save.mvp = { wave, chapter, extra:hostile };
    env.data.set(STORY, JSON.stringify(save).replaceAll('1e+300','1e400'));
    const entry = store.readEntry(), book = makeMvpBook();
    assert.ok(entry);
    if (!legacy) assert.deepEqual(entry.mvp.wave, {chapters:{1:best}});
    book.load(entry);
    book.reset(entry.sim.state, 'load', entry.sim.checkpoints);
    assert.equal(book.best, null);
    assert.deepEqual(book.chapters, { 1:best });
    assert.deepEqual(book.archive, { wave:{chapters:{1:best}}, chapter:{...chapter,chapters:{}} });
  }
});

test('legacy continue assigns one run id and retry preserves it', async t => {
  const env = environment(t), { store } = env.tab('A');
  const save = envelope(2);
  delete save.run.id;
  env.data.set(STORY, JSON.stringify(save));
  assert.equal(store.read().state.run.id, undefined);
  const sim = store.read('story', FIRST);
  assert.equal(sim.state.run.id, FIRST);
  store.setRunning(true);
  store.persist(sim, sim.drainEvents());
  await env.settle();
  assert.equal(JSON.parse(env.data.get(STORY)).run.id, FIRST);
  sim.state.phase = 'lost';
  assert.ok(sim.cmd({ type:'retry', from:'wave' }).ok);
  assert.equal(sim.save().run.id, FIRST);
  assert.equal(store.read('story', SECOND).state.run.id, FIRST);
  for (const id of [null, 7, {}, 'short', 'x'.repeat(41), 'INVALID-ID']) {
    save.run.id = id;
    assert.throws(() => createSim({ save }), /^Error: badSave$/);
    assert.throws(() => createSim({ runId:id }), /^Error: badSave$/);
  }
});

test('old rules archive a rules-13 run with a tree verbatim, once across title visits, without a corrupt slot', async t => {
  const env = environment(t), { store, messages } = env.tab('A');
  const old=envelope(); old.rules=13;
  old.checkpoints.wave.plots.push({id:'T1',towerId:99});
  old.checkpoints.wave.towers.push({id:99,plotId:'T1',type:'tree',invested:600});
  const raw=JSON.stringify(old,null,1);
  env.data.set(STORY,raw);
  const record='{"fair":{"times":[60,70,80,90,100],"total":400}}';
  env.data.set(RECORDS,record);
  assert.equal(store.readEntry(),null);
  await env.settle();
  const second=env.tab('B');
  assert.equal(second.store.readEntry(),null);
  assert.equal(env.data.get(STORY+'-legacy'),raw);
  assert.equal(env.data.has(STORY+'-bad'),false);
  assert.equal(env.data.get(RECORDS),record);
  assert.deepEqual([...messages,...second.messages],['새 버전이라 이전 진행은 이어갈 수 없어요. 기록은 그대로 남아 있어요']);
  env.assertLocked();
});

test('queued quarantine rechecks the slot before removing it', async t => {
  const env = environment(t), { store } = env.tab('A');
  env.data.set(STORY, 'broken');
  assert.equal(store.readEntry(), null);
  const replacement = JSON.stringify(envelope());
  env.data.set(STORY, replacement);
  await env.settle();
  assert.equal(env.data.get(STORY), replacement);
  assert.equal(env.data.has(STORY + '-bad'), false);
  store.setRunning(true);
  store.persist(createSim(), checkpoint);
  await env.settle();
  assert.ok(store.readOnly);
  assert.equal(env.data.get(STORY), replacement);
  assert.deepEqual(env.writes, []);
});

function retryToWaveTwo(sim) {
  sim.state.phase = 'lost';
  assert.ok(sim.cmd({ type: 'retry', from: 'chapter' }).ok);
  assert.ok(sim.cmd({ type: 'skipIntro' }).ok);
  sim.state.wave.nextIn = 0;
  sim.step(1 / 60);
  assert.equal(sim.checkpoints.wave.wave.next, 2);
  assert.equal(sim.state.run.retries, 1);
  return sim.drainEvents();
}

for (const locked of [true, false]) {
  const variant = locked ? 'Web Locks' : 'synchronous fallback';
  test('wave 5 cannot overwrite wave 2 after a chapter retry / ' + variant, async t => {
    const env = environment(t, locked), a = env.tab('A'), b = env.tab('B');
    const original = JSON.stringify(envelope(5));
    env.data.set(STORY, original);
    const stale = a.store.read(), owner = b.store.read();
    b.store.setRunning(true);
    b.store.persist(owner, retryToWaveTwo(owner));
    await env.settle();
    const retried = env.data.get(STORY);
    assert.equal(JSON.parse(retried).checkpoints.wave.wave.next, 2);
    assert.equal(JSON.parse(retried).run.retries, 1);

    a.store.setRunning(true);
    a.store.persist(stale, checkpoint);
    await env.settle();
    env.advance(15001);
    a.store.retry();
    await env.settle();
    assert.ok(a.store.readOnly);
    assert.equal(env.data.get(STORY), retried);
    assert.equal(env.data.get(STORY + '-prev'), original);

    // Even if the exact old bytes reappear, only reading the slot unlocks it.
    env.data.set(STORY, original);
    a.store.setRunning(false);
    a.store.setRunning(true);
    a.store.persist(stale, checkpoint);
    await env.settle();
    assert.ok(a.store.readOnly);
    assert.deepEqual(a.messages.filter(m => m === conflict), [conflict]);
    assert.ok(!env.writes.some(w => w.name === 'A' && w.key === STORY));

    a.store.setRunning(false);
    a.store.read();
    a.store.setRunning(true);
    a.store.persist(createSim({ save: envelope(6) }), checkpoint);
    await env.settle();
    assert.equal(JSON.parse(env.data.get(STORY)).checkpoints.wave.wave.next, 6);
    env.assertLocked();
  });
}

test('delayed victory cleanup preserves the other tab’s chapter retry', async t => {
  const env = environment(t), a = env.tab('A'), b = env.tab('B');
  const original = JSON.stringify(envelope(5));
  env.data.set(STORY, original);
  const winner = a.store.read(), owner = b.store.read();
  a.store.setRunning(true);
  Object.assign(winner.state, { phase: 'victory', t: 3500 });
  env.fail('set', RECORDS);
  a.store.persist(winner, [{ type: 'victory' }]);
  await env.settle();
  a.store.setRunning(false);
  await env.settle();
  b.store.setRunning(true);
  b.store.persist(owner, retryToWaveTwo(owner));
  await env.settle();
  const retried = env.data.get(STORY);
  b.store.setRunning(false);
  await env.settle();
  env.advance(2001);
  a.store.retry();
  await env.settle();
  assert.equal(JSON.parse(env.data.get(RECORDS)).fair.total, 3500);
  assert.equal(env.data.get(STORY), retried);
  assert.equal(env.data.get(STORY + '-prev'), original);
  assert.deepEqual(a.messages.filter(m => m === conflict), [conflict]);
  env.assertLocked();
});

test('one tab acknowledges every consecutive checkpoint', async t => {
  const env = environment(t), { store, messages } = env.tab('A');
  assert.equal(store.read('endless'), null);
  store.setRunning(true, 'endless');
  let previous = null;
  for (let wave = 1; wave <= 32; wave++) {
    const sim = createSim({ save: envelope(wave, FIRST, 'endless') });
    store.persist(sim, checkpoint);
    await env.settle();
    assert.equal(env.data.get(FOREST + '-prev') ?? null, previous);
    previous = env.data.get(FOREST);
    assert.equal(JSON.parse(previous).checkpoints.wave.wave.next, wave + ENDLESS.offset);
    assert.equal(store.readOnly, false);
  }
  assert.deepEqual(messages, []);
  env.assertLocked();
});

for (const changed of [false, true]) {
  test('takeover after owner closes with ' + (changed ? 'changed bytes' : 'unchanged bytes'), async t => {
    const env = environment(t), a = env.tab('A'), b = env.tab('B');
    const original = JSON.stringify(envelope(5), null, 2);
    env.data.set(STORY, original);
    const owner = a.store.read();
    b.store.read();
    a.store.setRunning(true);
    if (changed) a.store.persist(owner, checkpoint); // same checkpoint, different raw bytes
    await env.settle();
    b.store.setRunning(true);
    await env.settle();
    a.host.dispatchEvent(new Event('pagehide'));
    await env.settle();
    env.advance(5001);
    b.store.retry();
    await env.settle();
    assert.equal(b.store.readOnly, changed);
    b.store.persist(createSim({ save: envelope(6) }), checkpoint);
    await env.settle();
    const disk = env.data.get(STORY);
    assert.equal(JSON.parse(disk).checkpoints.wave.wave.next, changed ? 5 : 6);
    assert.equal(b.messages.includes(conflict), changed);
    env.assertLocked();
  });
}

const counterCeiling = 2 ** 40;
const checkpointCounters = [
  'gen', 'tick', 'chapterTick', 'hero.level', 'perks.pending', 'endless.wave',
  'stats.kills', 'stats.leaks', 'stats.collected', 'stats.autoCollected', 'stats.stolen',
  'stats.combo', 'stats.bestCombo', 'stats.chapterStats.kills', 'stats.chapterStats.leaks',
  'stats.chapterStats.collected', 'towers.0.invested', 'towers.0.kills', 'towers.0.pulses',
];

function counterEnvelope() {
  const save = envelope(5);
  for (const cp of Object.values(save.checkpoints)) {
    const plot = cp.plots[0];
    plot.towerId = 1;
    cp.towers = [{ id: 1, plotId: plot.id, type: 'sling', level: 1, branch: null, branchId: null,
      invested: 100, dmgDealt: 0, kills: 0, targetMode: 'first', cooldown: 0, pulses: 0, chapterDamage: 0 }];
    cp.nextId = 2;
  }
  return save;
}

function counterField(object, path) {
  const fields = path.split('.');
  const key = fields.pop();
  return [fields.reduce((row, field) => row[field], object), key];
}

test('run and checkpoint counters reject out-of-domain integers and fractions', () => {
  const save = counterEnvelope();
  assert.doesNotThrow(() => createSim({ save }));
  for (const [row, fields] of [
    [save.run, ['retries', 'endlessBest']],
    ...Object.values(save.checkpoints).map(cp => [cp, checkpointCounters]),
  ]) {
    for (const path of fields) {
      const [owner, key] = counterField(row, path);
      const original = owner[key];
      for (const invalid of [-1, 0.5, counterCeiling + 1, Number.MAX_SAFE_INTEGER + 1]) {
        owner[key] = invalid;
        assert.throws(() => createSim({ save }), /badSave/, path + ' = ' + invalid);
      }
      if (original === undefined) delete owner[key];
      else owner[key] = original;
    }
  }
  // The id counter of either checkpoint starts at 1 and runs to the same ceiling.
  for (const cp of Object.values(save.checkpoints)) {
    const original = cp.nextId;
    for (const value of [counterCeiling + 1, Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER + 1, 1.5, 0, -1]) {
      cp.nextId = value;
      assert.throws(() => createSim({ save }), /^Error: badSave$/, 'nextId = ' + value);
    }
    cp.nextId = counterCeiling;
    assert.doesNotThrow(() => createSim({ save }));
    cp.nextId = original;
  }
});

test('an external clear blocks only the affected slot', async t => {
  const env = environment(t), { store, messages } = env.tab('A');
  env.data.set(STORY, JSON.stringify(envelope(2)));
  const story = store.read();
  store.read('endless');
  store.setRunning(true);
  await env.settle();
  env.data.delete(STORY);
  store.persist(story, checkpoint);
  await env.settle();
  assert.ok(store.readOnly);
  assert.equal(env.data.has(STORY), false);
  store.setRunning(true, 'endless');
  store.persist(createSim({ mode: 'endless' }), checkpoint);
  await env.settle();
  assert.equal(store.readOnly, false);
  assert.ok(env.data.has(FOREST));
  assert.deepEqual(messages, [conflict]);
  env.assertLocked();
});

test('maximum counters survive store load, retry, wave capture and reload', async t => {
  const env = environment(t), { store } = env.tab('A');
  const save = counterEnvelope();
  save.run.retries = save.run.endlessBest = counterCeiling;
  for (const cp of Object.values(save.checkpoints)) {
    for (const path of checkpointCounters) {
      const [owner, key] = counterField(cp, path);
      owner[key] = counterCeiling;
    }
  }
  env.data.set(STORY, JSON.stringify(save));
  const sim = store.read();
  assert.ok(sim);
  assert.equal(sim.state.gen, counterCeiling);
  store.setRunning(true);
  sim.state.phase = 'lost';
  assert.ok(sim.cmd({ type: 'retry', from: 'wave' }).ok);
  assert.equal(sim.state.run.retries, counterCeiling);
  // The first tick starts the restored wave, capturing the new generation and clock.
  sim.state.wave.nextIn = 0;
  sim.step(1 / 60);
  store.persist(sim, sim.drainEvents());
  await env.settle();
  const saved = JSON.parse(env.data.get(STORY));
  assert.equal(saved.run.retries, counterCeiling);
  assert.equal(saved.run.endlessBest, counterCeiling);
  for (const path of checkpointCounters) {
    const [owner, key] = counterField(saved.checkpoints.wave, path);
    assert.equal(owner[key], path === 'stats.combo' ? 0 : counterCeiling, path);
  }
  const loaded = env.tab('B').store.read();
  assert.equal(loaded.state.gen, counterCeiling);
  assert.equal(loaded.state.run.retries, counterCeiling);
  assert.equal(env.data.has(STORY + '-bad'), false);
  env.assertLocked();
});

test('failed quarantine retries without blocking the other slot or records', async t => {
  const env = environment(t), { store, storage } = env.tab('A');
  const previous = JSON.stringify(envelope(2, FIRST, 'endless'));
  env.data.set(STORY, 'broken');
  env.data.set(FOREST, previous);
  env.beforeSet = (_, key) => { if (key === STORY + '-bad') throw Error('quota'); };
  store.read();
  store.setRunning(true);
  store.persist(createSim({runId:SECOND}), checkpoint);
  store.read('endless');
  const forest = createSim({save:envelope(4, FIRST, 'endless')});
  store.setRunning(true, 'endless');
  forest.state.endless.wave = 12;
  store.persist(forest, [...checkpoint, {type:'waveStart'}]);
  await env.settle();
  assert.equal(env.data.get(STORY), 'broken');
  assert.equal(env.data.has(STORY + '-prev'), false);
  assert.equal(env.data.get(FOREST + '-prev'), previous);
  assert.equal(JSON.parse(env.data.get(FOREST)).checkpoints.wave.wave.next, ENDLESS.offset+4);
  assert.equal(records(storage).fair.endless, 12);
  env.beforeSet = null;
  env.advance(2001);
  store.retry();
  await env.settle();
  assert.equal(env.data.get(STORY + '-bad'), 'broken');
  assert.equal(JSON.parse(env.data.get(STORY)).run.id, SECOND);
  env.assertLocked();
});

test('run startup recovers a failed slot read and keeps its observed revision', async t => {
  for (const action of ['new', 'continue', 'read fails again']) {
    const env = environment(t), { store, storage, messages } = env.tab('A');
    const original = JSON.stringify(envelope(3), null, 2);
    env.data.set(STORY, original);
    const reads = [], get = storage.getItem;
    t.mock.method(storage, 'getItem', key => {
      if (key === STORY) reads.push(env.locks.owner);
      return get(key);
    });
    env.fail('get', STORY);
    assert.equal(store.readEntry(), undefined);
    if (action === 'read fails again') env.fail('get', STORY);
    const pendingStart = store.readForStart('story', SECOND);
    await env.settle();
    const entry = await pendingStart;
    assert.deepEqual(reads, [null, 'A']);
    if (action === 'read fails again') assert.equal(entry, undefined);
    else assert.equal(entry.checkpoint.wave.next, 3);
    const sim = action === 'continue' ? entry.sim : createSim({runId:SECOND});
    store.setRunning(true);
    store.persist(sim, checkpoint);
    await env.settle();
    assert.equal(store.readOnly, false);
    assert.equal(env.data.get(STORY + '-prev'), original);
    assert.equal(JSON.parse(env.data.get(STORY)).run.id, sim.state.run.id);
    const replacement = JSON.stringify(envelope(6));
    env.data.set(STORY, replacement);
    store.persist(sim, checkpoint);
    await env.settle();
    assert.equal(store.readOnly, true);
    assert.equal(env.data.get(STORY), replacement);
    assert.equal(messages.filter(m => m === conflict).length, 1);
    env.assertLocked();
  }
});

test('record bounds round-trip and victory cleanup waits for valid readback', async t => {
  const env = environment(t), { store, storage } = env.tab('A');
  const maxWave = 2 ** 40, maxSeconds = maxWave / 60;
  const save = envelope(2, FIRST, 'endless');
  const cp = save.checkpoints.wave;
  cp.tick = maxWave;
  cp.t = maxSeconds;
  cp.stats.chapterTimes = [maxSeconds];
  cp.endless.wave = save.run.endlessBest = maxWave;
  for (const [row, key] of [[cp, 'tick'], [cp, 't'], [cp.stats.chapterTimes, 0],
    [cp.endless, 'wave'], [save.run, 'endlessBest']]) {
    const limit = row[key];
    row[key] = limit + 1;
    assert.throws(() => createSim({save}), /badSave/);
    row[key] = limit;
  }
  const forest = createSim({save});
  store.setRunning(true, 'endless');
  store.persist(forest, [{type:'waveStart'}]);
  await env.settle();
  assert.equal(records(storage).fair.endless, maxWave);
  forest.state.endless.wave++;
  assert.equal(remember(forest.state, storage), false);

  const original = JSON.stringify(envelope(5));
  env.data.set(STORY, original);
  const story = store.read();
  store.setRunning(true);
  Object.assign(story.state, {phase:'victory', t:maxSeconds + 1});
  assert.equal(remember(story.state, storage), false);
  story.state.t = maxSeconds;
  story.state.stats.chapterTimes = [0, maxSeconds];
  const set = storage.setItem;
  const corrupt = t.mock.method(storage, 'setItem', (key, raw) => {
    if (key === RECORDS) {
      const data = JSON.parse(raw);
      data.fair.total = maxSeconds + 1;
      raw = JSON.stringify(data);
    }
    set(key, raw);
  });
  store.persist(story, [{type:'victory'}]);
  await env.settle();
  assert.equal(records(storage).fair.total, null);
  assert.equal(env.data.get(STORY), original);
  assert.equal(store.pendingRecordCount, 1);
  corrupt.mock.restore();
  env.advance(2001);
  store.retry();
  await env.settle();
  assert.deepEqual(records(storage).fair, {
    times:[0, maxSeconds, ...Array(CHAPTERS.length - 2).fill(null)], total:maxSeconds, endless:maxWave,
  });
  assert.equal(env.data.has(STORY), false);
});

test('lifecycle flush retries immediately after a transient lease read failure', async t => {
  for (const locked of [true, false]) {
    for (const event of ['pagehide', 'visibilitychange']) {
      const env = environment(t, locked), { store, host } = env.tab('A');
      const original = JSON.stringify(envelope(2));
      env.data.set(STORY, original);
      store.read();
      store.setRunning(true);
      await env.settle();
      env.fail('get', LEASE);
      store.persist(createSim({save:envelope(4)}), checkpoint);
      await env.settle();
      store.retry();
      await env.settle();
      assert.equal(env.data.get(STORY), original);
      host.document.hidden = true;
      (event === 'pagehide' ? host : host.document).dispatchEvent(new Event(event));
      await env.settle();
      assert.equal(JSON.parse(env.data.get(STORY)).checkpoints.wave.wave.next, 4);
      assert.equal(env.data.get(STORY + '-prev'), original);
      assert.equal(env.data.has(LEASE), event !== 'pagehide');
      env.assertLocked();
    }
  }
});

// v2.1: a shared record names the difficulty its run was played at; v1.1-v2.0 links (always 'normal') still load.
test('a shared record carries its run\'s difficulty and older links still load', () => {
  const hash = record => '#r=' + Buffer.from(JSON.stringify(record)).toString('base64')
    .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  for (const difficulty of ['easy', 'normal', 'hard']) {
    const sim = createSim({ seed: 7, difficulty });
    sim.state.stats.chapterTimes = [612.4, 703];
    const record = runRecord(sim.state, '다람쥐');
    assert.equal(record.d, difficulty);
    assert.equal(record.f, difficulty === 'easy' ? 0 : 1);
    const link = recordLink(record, 'https://example.test/acorn-guard/?seed=3#old');
    assert.deepEqual(receivedRecord(new URL(link).hash), record);
  }
  const old = { v: 1, n: '', d: 'normal', t: [612, 703, 655], k: 1840, w: 0, f: 1 };
  assert.deepEqual(receivedRecord(hash(old)), old);
  assert.deepEqual(receivedRecord(hash({ ...old, d: 'easy', f: 0 })), { ...old, d: 'easy', f: 0 });
  assert.equal(receivedRecord(hash({ ...old, d: 'extreme' })), null);
  assert.equal(receivedRecord(hash({ ...old, d: undefined })), null);
});

test('a mid-wave roulette flushes the run pity counters through app storage',async t=>{
  const env=environment(t), {store}=env.tab('A');
  const sim=practiceSim(2,{seed:7,manualUpgrade:true});
  const save=sim.save();
  save.run.practice=false; save.run.starPity={jackpotIn:1};
  const live=createSim({save,manualUpgrade:true}), s=live.state;
  const tower=s.towers.find(t=>t.level===5 && t.type==='sling'), plot=s.plots.find(p=>p.id===tower.plotId);
  const wave=live.checkpoints.wave;
  Object.assign(s.hero,{x:plot.padX,z:plot.padZ});
  for (let i=0;i<30;i++) live.step(DT);
  s.money=5000;
  store.read();
  store.setRunning(true);
  live.drainEvents();
  assert.ok(live.cmd({type:'upgrade',plotId:plot.id}).ok);
  const events=live.drainEvents();
  assert.ok(events.some(e=>e.type==='starRoll'));
  assert.ok(!events.some(e=>e.type==='checkpoint'));
  store.persist(live,events);
  await env.settle();
  const restored=store.read();
  const receipt=events.find(e=>e.type==='starRoll');
  assert.ok(receipt.jackpot);
  assert.equal(restored.state.money,s.money);
  assert.deepEqual(restored.state.towers.find(t=>t.id===tower.id).starUps,tower.starUps);
  assert.equal(restored.state.towers.find(t=>t.id===tower.id).level,5);
  assert.equal(restored.state.run.starReceipts.length,1);
  restored.acknowledgeStar(receipt.receipt);
  store.persist(restored,restored.drainEvents()); await env.settle();
  assert.deepEqual(store.read().state.run.starReceipts,[]);
  assert.deepEqual(restored.state.run.starPity,s.run.starPity);
  assert.equal(restored.checkpoints.wave.tick,wave.tick);
});

// 3.6.0 진짜 보급 슬롯 (sim/luck.js rollSlot): the crates left before the run's first 777 is given, saved in the checkpoints beside the buffs it
// paid (a lost wave takes both back). A 3.6.0 save has none and makes it at its next crate opened under the new table; a count past
// SLOT.firstJackpotBy, a negative or a fraction is a bad save.
test('the slot pity rides the checkpoints: it round-trips, a save without it loads, and a bad count is refused', () => {
  const plain = envelope(3);
  assert.equal(plain.checkpoints.wave.slotPity, undefined);
  assert.equal(plain.run.slotPity, undefined);
  assert.equal(createSim({ save: JSON.parse(JSON.stringify(plain)) }).state.slotPity, undefined);
  for (let jackpotIn = 0; jackpotIn <= SLOT.firstJackpotBy; jackpotIn++) {
    const save = JSON.parse(JSON.stringify(plain));
    save.checkpoints.wave.slotPity = { jackpotIn };
    const sim = createSim({ save });
    assert.deepEqual(sim.state.slotPity, { jackpotIn });
    const again = createSim({ save: JSON.parse(JSON.stringify(sim.save())) });
    assert.deepEqual(again.state.slotPity, { jackpotIn });
    assert.deepEqual(again.checkpoints.wave.slotPity, { jackpotIn });
    // The chapter point (stage start, wave 1) has none: a stage retry restores none.
    assert.equal(again.checkpoints.chapter.slotPity, undefined);
  }
  for (const pity of [{ jackpotIn: 7 }, { jackpotIn: -1 }, { jackpotIn: SLOT.firstJackpotBy + 1 }, { jackpotIn: 1.5 }, { jackpotIn: '1' }, {}, null, [1]]) {
    for (const key of ['wave', 'chapter']) {
      const save = JSON.parse(JSON.stringify(plain));
      save.checkpoints[key].slotPity = pity;
      assert.throws(() => createSim({ save }), /badSave/, key + ' ' + JSON.stringify(pity));
    }
  }
  // A stage-3 board opens its crates under the new table: the pity is made and counts down at once, and the save carries it from the next
  // checkpoint (the crate's buffs too); before that a reload resumes from the checkpoint, before the crate, as a retry does.
  const sim = practiceSim(3, { seed: 7, manualUpgrade: true }), h = sim.state.hero;
  assert.equal(sim.state.slotPity, undefined);
  sim.state.crates.push({ id: 9001, x: h.x, z: h.z, y: 0, landed: true, ttl: 10 });
  sim.step(DT);
  const roll = sim.drainEvents().find(e => e.type === 'crateRoll');
  const pity = { jackpotIn: roll.tier === 'jackpot' ? 0 : SLOT.firstJackpotBy - 1 };
  assert.deepEqual(sim.state.slotPity, pity);
  assert.equal(createSim({ save: JSON.parse(JSON.stringify(sim.save())), manualUpgrade: true }).state.slotPity, undefined);
  for (let i = 0; i < 20000 && !sim.drainEvents().some(e => e.type === 'checkpoint' && e.kind === 'wave'); i++) sim.step(DT);
  assert.deepEqual(sim.checkpoints.wave.slotPity, pity);
  assert.deepEqual(createSim({ save: JSON.parse(JSON.stringify(sim.save())), manualUpgrade: true }).state.slotPity, pity);
  // A board rehearsed through a stage under the new table carries the pity spent (game/practice.js); one rehearsed through stages 1-2 has none.
  assert.equal(practiceSim(3, { seed: 7 }).checkpoints.wave.slotPity, undefined);
  for (const stage of [4, 12]) {
    const board = practiceSim(stage, { seed: 7 });
    assert.deepEqual(board.state.slotPity, { jackpotIn: 0 });
    assert.deepEqual(board.checkpoints.wave.slotPity, { jackpotIn: 0 });
  }
  assert.equal(practiceSim(12, { seed: 7, data: { jackpots: false } }).state.slotPity, undefined);
});

test('legacy five-stage records and links survive the longer campaign', t => {
  const env = environment(t, false), { storage } = env.tab('A');
  const times = [300, 310, 320, 330, 340];
  const legacy = {times, total:1600, endless:9};
  storage.setItem(RECORDS, JSON.stringify({ fair:legacy }));
  const old = records(storage).fair;
  assert.equal(old.legacyTotal, legacy.total);
  assert.equal(old.total, null);
  assert.deepEqual(old.legacyTimes, times);
  const link = {v:1, n:'', d:'normal', t:times, k:300, w:0, f:1};
  assert.deepEqual(receivedRecord(new URL(recordLink(link, 'https://example.org/')).hash), link);
  const story = createSim().state;
  story.phase = 'victory';
  story.stats.chapterTimes = CHAPTERS.map(() => 400);
  story.t = CHAPTERS.length * 400;
  assert.ok(remember(story, storage));
  const updated = records(storage).fair;
  assert.equal(updated.legacyTotal, legacy.total);
  assert.equal(updated.total, story.t);
  assert.equal(updated.endless, legacy.endless);
  assert.deepEqual(updated.times, story.stats.chapterTimes);
  const record = runRecord(story, '다람쥐');
  assert.deepEqual(receivedRecord(new URL(recordLink(record, 'https://example.org/')).hash).t, story.stats.chapterTimes);
});


test('legacy eight-stage records keep their splits and endless wave, and their total stays apart from the twenty-stage best', t => {
  const env = environment(t, false), { storage } = env.tab('A');
  const times = [300, 310, 320, 330, 340, 350, 360, 370];
  const legacy = {times, total:2700, endless:12};
  storage.setItem(RECORDS, JSON.stringify({ fair:legacy, assisted:{ times:[...times.slice(0,3)], total:null, endless:0 } }));
  const old = records(storage).fair;
  assert.equal(old.legacyTotal8, legacy.total);
  assert.equal(old.total, null);
  assert.equal(old.legacyTotal, undefined);
  assert.deepEqual(old.times, [...times, ...Array(CHAPTERS.length - 8).fill(null)]);
  assert.equal(old.endless, legacy.endless);
  // A twenty-stage victory records its own total and keeps the old one, and the splits stay the better of the two courses.
  const story = createSim().state;
  story.phase = 'victory';
  story.stats.chapterTimes = CHAPTERS.map(() => 340);
  story.t = CHAPTERS.length * 340;
  assert.ok(remember(story, storage));
  const updated = records(storage).fair;
  assert.equal(updated.total, story.t);
  assert.equal(updated.legacyTotal8, legacy.total);
  assert.deepEqual(updated.times, CHAPTERS.map((_, i) => Math.min(340, times[i] ?? 340)));
  // Reading it again (the page writes the merged row back) changes nothing.
  assert.deepEqual(records(storage).fair, updated);
});

test('twenty best splits retain their stage MVP when the winning save is retired',async t=>{
  const env=environment(t), {store,storage}=env.tab('A');
  const sim=createSim(), s=sim.state;
  store.setRunning(true);
  for (let stage=1;stage<=CHAPTERS.length;stage++) {
    s.chapter=stage; s.stats.chapterTimes.push(240+stage); s.t+=240+stage;
    s.stats.chapterStats.mvp={family:'cannon',towerId:stage,dmgDealt:stage*100};
    s.phase=stage===CHAPTERS.length ? 'victory' : 'chapterClear';
    store.persist(sim,[{type:s.phase}]);
    await env.settle();
  }
  const best=records(storage).fair;
  assert.deepEqual(best.times,s.stats.chapterTimes);
  assert.equal(best.total,s.t);
  assert.deepEqual(Object.values(best.stageMvps).map(m=>m.damage),Array.from({length:CHAPTERS.length},(_,i)=>(i+1)*100));
});

test('an unavailable legacy archive leaves the original checkpoint and retries on the next grant',async t=>{
  const env=environment(t), {store}=env.tab('A');
  const raw=JSON.stringify({...envelope(),rules:11},null,2);
  env.data.set(STORY,raw);
  env.data.set(STORY+'-legacy','an earlier archive');
  env.beforeSet=(_,key)=>{if (key===STORY+'-legacy-2') throw Error('quota');};
  assert.equal(store.readEntry(),null);
  await env.settle();
  assert.equal(env.data.get(STORY),raw);
  assert.equal(env.data.has(STORY+'-bad'),false);
  env.beforeSet=null;
  env.advance(2001);
  store.retry();
  await env.settle();
  assert.equal(env.data.get(STORY+'-legacy-2'),raw);
  assert.equal(env.data.get(STORY+'-legacy'),'an earlier archive');
  assert.equal(env.data.has(STORY),false);
});

test('a migration archived during a briefing stays pending across reload until a visible title presents it',async t=>{
  const env=environment(t), a=env.tab('A',()=>false);
  const old=envelope(); old.rules=12; env.data.set(STORY,JSON.stringify(old));
  env.data.set(LEASE,JSON.stringify({tab:'other',at:Date.now()}));
  a.store.readEntry(); await env.settle();
  env.advance(16000); a.store.retry(); await env.settle();
  assert.ok(env.data.has(STORY+'-legacy'));
  assert.deepEqual(a.messages,[]);
  let title=false;
  const b=env.tab('B',()=>title);
  b.store.readEntry(); title=true; b.host.document.hidden=true;
  b.store.retry(); await env.settle(); assert.deepEqual(b.messages,[]);
  b.host.document.hidden=false;
  b.store.retry(); await env.settle(); b.store.retry(); await env.settle();
  assert.deepEqual(b.messages,['새 버전이라 이전 진행은 이어갈 수 없어요. 기록은 그대로 남아 있어요']);
});

test('reloading a clear after a failed records write recovers the earlier split MVP',async t=>{
  const env=environment(t), a=env.tab('A'), win={family:'sling',damage:123};
  const save=envelope(), cp=save.checkpoints.wave;
  cp.cleared=1; cp.wave={latest:6,latestIndex:5,next:null,nextMod:null,nextChampions:[],mod:null,hpMul:1};
  cp.stats.chapterTimes=[243]; cp.stats.chapterStats.mvp={towerId:1,family:win.family,dmgDealt:win.damage};
  save.checkpoints.chapter=cp;
  const first={state:{...createSim().state,phase:'chapterClear',stats:cp.stats},save:()=>structuredClone(save)};
  a.store.read(); a.store.setRunning(true); env.fail('set',RECORDS);
  a.store.persist(first,[...checkpoint,{type:'chapterClear'}],{wave:{chapters:{1:win}}});
  await env.settle(); assert.ok(env.data.has(STORY)); assert.ok(!env.data.has(RECORDS));
  env.advance(16000);
  const b=env.tab('B'), entry=b.store.readEntry(), sim=entry.sim;
  assert.equal(sim.state.chapter,2);
  const book=makeMvpBook(); book.load(entry); book.reset(sim.state,'load',sim.checkpoints); book.checkpoint(sim.checkpoints);
  sim.state.stats.chapterTimes.push(239);
  sim.state.stats.chapterStats.mvp={towerId:2,family:'trap',dmgDealt:252};
  b.store.setRunning(true); b.store.persist(sim,[{type:'chapterClear'}],book.archive);
  await env.settle();
  assert.deepEqual(records(b.storage).fair.stageMvps,{1:win,2:{family:'trap',damage:252}});
});

test('a late practice share carries its first actual stage and validates the split range',()=>{
  const last=CHAPTERS.length, s=practiceSim(last,{seed:2}).state;
  s.phase='victory'; s.stats.chapterTimes=[251];
  const record=runRecord(s,'');
  assert.equal(record.start,last);
  assert.deepEqual(receivedRecord(new URL(recordLink(record,'https://example.test')).hash).t,[251]);
  assert.throws(()=>recordLink({...record,t:[251,100]},'https://example.test'));
  // A share from stage 8 can still run on through the twelve later stages, and a share of the old eight-stage course loads.
  assert.ok(recordLink({...record,start:8,t:Array(13).fill(200)},'https://example.test'));
  assert.throws(()=>recordLink({...record,start:8,t:Array(14).fill(200)},'https://example.test'));
  assert.ok(receivedRecord(new URL(recordLink({...record,start:undefined,t:Array(8).fill(200)},'https://example.test')).hash));
});

// 3.6.0 빠른 사냥 (data/endless-pay.js mark.quick, perWave): a leader felled before its road's quick line leaves two marks, so a save may hold six a wave the run
// has reached (three leaders a wave, two each); the bound only widened, so every save 3.6.0 wrote loads. tests/_fixtures/endless-360-k31-marks.json is
// one: the 3.3.0 k24 fixture played by the 3.6.0 sim (a5c1670, before 빠른 사냥) with the golden's driver to the checkpoint of endless wave 31, its
// leaders one hit from falling (tests/endless-hunt.test.mjs play()): wave 30's boar and mole king left 3.6.0's one mark each.
test('3.6.0 빠른 사냥: a save holds up to six marks a wave reached, not seven; a save 3.6.0 wrote loads with its marks', () => {
  const MARK = ENDLESS_PAY.mark, old = JSON.parse(readFileSync(new URL('./_fixtures/endless-360-k31-marks.json', import.meta.url), 'utf8'));
  assert.equal(MARK.perWave, 3 * MARK.quick);
  const cp = old.checkpoints.wave, wave = cp.endless.wave;
  assert.deepEqual([old.rules, cp.endless, cp.wave.next], [14, { wave: 30, current: 30, marks: 2 }, ENDLESS.offset + 31]);
  const sim = createSim({ save: structuredClone(old) });
  assert.equal(sim.state.endless.marks, 2);
  assert.deepEqual(sim.save().checkpoints.wave.endless, cp.endless, 'it saves back as it was');
  const withMarks = value => { const out = structuredClone(old); out.checkpoints.wave.endless.marks = value; return out; };
  // 3 a wave + 1 was refused by 3.6.0 and is a quick run's count now; 6 a wave is the bound; one more, or 7 a wave, is a bad save.
  for (const value of [3 * wave + 1, 6 * wave]) assert.equal(createSim({ save: withMarks(value) }).state.endless.marks, value, 'marks ' + value);
  for (const value of [6 * wave + 1, 7 * wave]) assert.throws(() => createSim({ save: withMarks(value) }), /badSave/, 'marks ' + value);
});

// 3.6.0 겨울 황금 두꺼비: a slick toad's rule lives on the body (slick, king) and its private record (its leaps), never in the save. A save taken while
// one is on the road keeps rules 14 and no new field, loads with the field cleared (the wave replays from its checkpoint), and the toad comes again,
// slick, the same king or not (a hash of the run's seed and the wave).
test('3.6.0 a mid-wave save with a slick golden toad on the road restores with the field cleared, and the toad comes back the same', () => {
  const nextToad = sim => {
    const s = sim.state;
    for (let i = 0; i < 60 * 120; i++) {
      if (s.phase === 'perk' && s.perks.offer) sim.cmd({ type: 'pickPerk', offerId: s.perks.offer.id, index: 0 });
      if (s.wave.canCall) sim.cmd({ type: 'callWave' });
      sim.step(DT);
      const ev = sim.drainEvents().find(e => e.type === 'toad');
      if (ev) return s.enemies.find(e => e.id === ev.id);
    }
    return null;
  };
  // The first seed whose first stage-9 toad is a king (SALT.kingToad decides which).
  let sim, toad;
  for (let seed = 1; seed <= 60; seed++) {
    sim = practiceSim(9, { seed });
    sim.cmd({ type: 'skipIntro' });
    toad = nextToad(sim);
    if (toad?.king) break;
  }
  assert.ok(toad?.slick && toad.king, 'a seed brings a king toad in its first stage-9 wave');
  const saved = JSON.parse(JSON.stringify(sim.save()));
  assert.equal(saved.rules, 14);
  assert.ok(!JSON.stringify(saved).includes('slick') && !JSON.stringify(saved).includes('leap'), 'nothing of the toad is saved');
  const back = createSim({ save: saved }), b = back.state;
  assert.equal(b.phase, 'countdown'); assert.deepEqual(b.enemies, []);
  assert.equal(b.wave.next, toad.wave);
  back.cmd({ type: 'skipIntro' });
  const again = nextToad(back);
  assert.ok(again && again.slick && again.king);
  assert.equal(again.wave, toad.wave); assert.equal(again.size, toad.size);
  // The live run and the reloaded one both have the toad on its own list: a catch by hand pays the same.
  const catchIt = (run, e) => {
    for (let i = 0; i < 60 * 10 && run.state.enemies.includes(e) && e.hp > 0; i++) {
      Object.assign(run.state.hero, { x: e.x, z: e.z });
      run.step(DT);
      const caught = run.drainEvents().find(ev => ev.type === 'toadCatch');
      if (caught) return caught;
    }
    return null;
  };
  const a = catchIt(sim, toad), c = catchIt(back, again);
  assert.ok(a && c && a.king && c.king);
  assert.equal(a.amount, c.amount);
});

// 3.7.0 숲의 한 해 관리자 판 (main.js adminBoard): the deep forest's board at endless wave 130 is a byte copy of the test fixture, played in the
// endless slot like any run but marked run.admin, which rides the saves; game/save.js mergeRecord writes no record for it.
test('3.7.0 the admin board: a copy of the k130 fixture; run.admin rides a save and a load, its checkpoints are kept and it writes no record', async t => {
  const board = readFileSync(new URL('../src/game/admin-boards/endless-k130.json', import.meta.url), 'utf8');
  assert.equal(board, readFileSync(new URL('./_fixtures/endless-360-k130.json', import.meta.url), 'utf8'));
  const save = JSON.parse(board);
  save.run = { ...save.run, admin: true };
  const admin = createSim({ save, manualUpgrade: true });
  assert.equal(admin.state.run.admin, true);
  assert.equal(admin.state.wave.next - ENDLESS.offset, 130);
  assert.equal(createSim({ save: admin.save() }).state.run.admin, true, 'a reload keeps it');
  const env = environment(t), { store } = env.tab('A');
  store.read('endless');
  store.setRunning(true, 'endless');
  admin.state.endless.wave = 131;
  store.persist(admin, [{ type: 'checkpoint' }, { type: 'waveStart' }]);
  await env.settle();
  assert.equal(JSON.parse(env.data.get(FOREST)).run.admin, true, 'the slot holds the board');
  assert.equal(env.data.has(RECORDS), false, 'no record row');
  // The same board without the mark writes its wave as any run does.
  const plain = createSim({ save: JSON.parse(board), manualUpgrade: true });
  plain.state.endless.wave = 131;
  store.persist(plain, [{ type: 'checkpoint' }, { type: 'waveStart' }]);
  await env.settle();
  assert.equal(JSON.parse(env.data.get(RECORDS)).fair.endless, 131);
});

test('3.7.0 a checkpoint leaves the spring species out of seen and coinCarry, so 3.6.0 (which rejects a species it lacks) still reads it', () => {
  let c = null;
  createSim({ seed: 1, mode: 'endless', practice: true }, x => { c = x; });
  c.seen.add('swallow'); c.seen.add('eagle'); c.seen.add('crow');
  c.coinCarry.swallow = 0.5; c.coinCarry.crow = 0.25;
  capture(c, c.s.wave.next);
  assert.ok(!c.cp.wave.seen.includes('swallow') && !c.cp.wave.seen.includes('eagle'));
  assert.ok(c.cp.wave.seen.includes('crow'), 'the other species stay');
  assert.ok(!('swallow' in c.cp.wave.coinCarry));
  assert.equal(c.cp.wave.coinCarry.crow, 0.25);
  assert.ok(c.seen.has('swallow'), 'the live run keeps its own list');
});
