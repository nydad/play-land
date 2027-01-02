// 6.0.0: what a close reading of the rules found (a gift lost on a retry, animals that change their shape, a horde that trickles out on a full field, shells that
// spend themselves by the grid's order, a feast for an old sweep, an ambush that takes a horde apart). One test each, so none of it comes back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { practiceSim } from '../src/game/practice.js';
import { V6, tablesOf } from '../src/data/v6/index.js';
import { horde } from '../src/data/v6/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { WAVE } from '../src/data/constants.js';
import { planAmbush } from '../src/sim/surprise.js';
import { areaHit, payload } from '../src/sim/combat.js';
import { spawn } from '../src/sim/enemies.js';
import { field, DT } from './v6-field-run.mjs';

const pick = sim => { const s = sim.state; if (s.phase === 'perk') sim.cmd({ type: 'pickPerk', offerId: s.perks.offer.id, index: 0 }); };

test('6.0.0 the part of the gift a walking wave still owes is in the next wave\'s checkpoint: a retry or a load is no poorer', () => {
  const sim = practiceSim(5, { seed: 7, v6: true }), s = sim.state; sim.cmd({ type: 'skipIntro' });
  const first = s.wave.next, turn = () => { sim.step(DT); pick(sim); s.barn.hp = s.barn.maxHp; return sim.drainEvents(); };
  sim.cmd({ type: 'ready' });
  for (let i = 0; i < 90 / DT && !(s.wave.latest === first && s.wave.canCall); i++) turn();
  assert.ok(s.wave.running.some(r => r.globalIndex === first), 'the first wave still walks');
  const before = s.money; assert.equal(sim.cmd({ type: 'callWave' }).ok, true);
  const part = Math.round(tablesOf(V6, 'winter', { CHAPTERS }).CHAPTERS[4].gift * V6.curve.giftSpread[1]), cp = sim.save().checkpoints.wave;
  assert.ok(part > 100 && cp.money >= before + part, `${cp.money} kept, ${before} in hand, ${part} owed`);
  const again = createSim({ save: JSON.parse(JSON.stringify(sim.save())) });
  assert.ok(again.state.money > before, 'the loaded run has it in hand');
});

test('6.0.0 an animal keeps the fields it was born with: what it is given later was named at its birth', () => {
  const sim = practiceSim(8, { seed: 3, v6: true }), s = sim.state, born = new Map(); sim.cmd({ type: 'skipIntro' }); sim.cmd({ type: 'ready' });
  let seen = 0;
  for (let i = 0; i < 70 / DT; i++) {
    sim.step(DT); pick(sim); sim.drainEvents(); s.barn.hp = s.barn.maxHp; if (s.wave.canCall && s.enemies.length < 120) sim.cmd({ type: 'callWave' });
    if (i % 6) continue;
    for (const e of s.enemies) { const keys = Object.keys(e).join(), was = born.get(e.id); if (was === undefined) { born.set(e.id, keys); seen++; } else if (was !== keys) assert.fail(`${e.type}: ${keys.split(',').filter(k => !was.split(',').includes(k))} came later, ${was.split(',').filter(k => !keys.split(',').includes(k))} went`); }
  }
  assert.ok(seen > 60, `${seen} animals`);
});

test('6.0.0 on a full field a horde waits in its burrow until a whole heap fits and then bursts out; a leader whose time has come does not stand behind it', () => {
  const heap = V6.dust.ball, big = { enemy: 'bear', count: 1, path: 'N', delay: 11, interval: 1, elite: false };
  const g = field({ enemy: 'snail', count: 300, interval: 0.02, last: 300, more: [{ enemy: 'snail', count: 34, path: 'N', delay: 0, interval: 0.02, elite: false }, { ...horde('ant', 'N', 96, { span: 2, delay: 9 }) }, big] }), { s } = g;
  const ants = () => s.enemies.filter(e => e.type === 'ant').length;
  g.go(); g.run(10.5);
  const free = WAVE.fieldLimit - s.enemies.length; assert.ok(free > 2 && free < heap && !ants(), `${free} free places, and no ant dribbles into them (${ants()})`);
  g.run(1.5); assert.ok(s.bosses.length === 1 && !ants(), 'the leader went first');
  // Room for one heap: it comes as one, a body a tick.
  let gone = 0; for (let i = s.enemies.length - 1; i >= 0 && gone < heap; i--) if (s.enemies[i].type === 'snail') { s.enemies[i].hp = 0; gone++; }
  g.run(1.2); assert.ok(ants() >= heap && ants() < heap * 2, `${ants()} ants in 1.2 s`);
  // A field nobody clears keeps the next heap in for fifteen seconds and no longer: then it comes one by one.
  const now = ants(); g.run(12); assert.equal(ants(), now); g.run(4); assert.ok(ants() > now, `${ants()} at last`);
});

// A flagged run's own context, for the two rules that are a function of it.
function context(chapter) { let c = null; createSim({ seed: 4, practice: true, v6: true }, x => { c = x; }); c.s.chapter = chapter; c.s.openPaths = ['N', 'E', 'W', 'S']; return c; }

test('6.0.0 an ambush never takes its bodies out of a horde', () => {
  const c = context(12), slot = (enemy, j, horde) => ({ enemy, path: 'N', g: horde ? 0 : 1, j, at: j * 0.1 + (horde ? 4 : 0), elite: false, origin: 'scheduled', hpScale: 1, ...(horde && { horde: true }) });
  let met = 0;
  for (let seed = 1; seed < 400 && met < 5; seed++) for (let index = 1; index < 90 && met < 5; index++) {
    c.s.run.seed = seed;
    const row = [...Array.from({ length: 120 }, (_, j) => slot('ant', j, true)), ...Array.from({ length: 30 }, (_, j) => slot('mouse', j, false))];
    const plan = planAmbush(c, index, [{ enemy: 'ant' }, { enemy: 'mouse' }], null, row); if (!plan) continue;
    met++; assert.equal(plan.enemy, 'mouse'); assert.equal(row.length, 150); assert.equal(row.filter(q => q.horde && q.origin === 'scheduled').length, 120);
  }
  assert.ok(met > 0, 'some wave is ambushed');
});

test('6.0.0 싹쓸이 잔치 pays for the sweep it sees, never at the start of a wave for the last one', () => {
  const g = field({ enemy: 'ant', count: 60, interval: 0.02, cards: [['acornRain', 1]] }), { s } = g, rain = e => e.type === 'cardEffect' && e.card === 'acornRain';
  g.build('P', 'cannon', 5, 'B'); g.build('Q', 'cannon', 5, 'B'); g.build('S', 'cannon', 5, 'B'); s.hero.xpNext = 1e9; g.go(); g.until(rain); assert.equal(g.seen.filter(rain).length, 1, 'the first wave\'s feast');
  const wave = s.wave.latest;
  for (let i = 0; i < 60 / DT && s.wave.latest === wave; i++) { g.run(DT); if (s.wave.canCall) g.sim.cmd({ type: 'callWave' }); }
  assert.ok(s.wave.latest > wave); const from = g.seen.length;
  for (let i = 0; i < 30 / DT && g.seen.filter(rain).length < 2; i++) g.run(DT);
  const late = g.seen.slice(from), first = late.findIndex(rain);
  if (first >= 0) assert.ok(late.slice(0, first).filter(e => e.type === 'kill').length >= 10, 'something fell before it');
});

test('6.0.0 a shell does its whole damage to the nearest bodies, whoever was born first', () => {
  const c = context(3), { full, rest } = V6.match.shell, at = [7, 2, 11, 5, 0, 9, 13, 3, 1, 12, 6, 10, 4, 8].map(k => 20 + k * 0.12);   // (born in no order)
  c.s.wave.latest = 1; const list = at.map(d => { const e = spawn(c, 'snail', 'N', 1, false, d); e.hp = e.maxHp = 1e6; return e; }), mid = list[4];
  areaHit(c, mid.x, mid.z, { ...payload(c, null, 'cannon', 'x', 100, 'crush', false), splash: 3 }, 'mortar');
  const took = list.map(e => 1e6 - e.hp), most = Math.max(...took), near = list.map(e => Math.hypot(e.x - mid.x, e.z - mid.z)), order = near.map((d, i) => i).sort((a, b) => near[a] - near[b]);
  assert.ok(most > 0 && took.every(v => v > 0)); order.forEach((i, rank) => assert.ok(Math.abs(took[i] - most * (rank < full ? 1 : rest)) < 1e-6, `the ${rank + 1}th nearest took ${took[i]} of ${most}`));
});
