// 6.0.0 손과 눈 (src/sim/feel.js, src/data/v6/feel.js, src/view/{beats,tower-steps}.js, src/ui/{beats,result}.js; owner: FEEL; docs/V6.md section 12).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { TOWERS } from '../src/data/towers.js';
import { WAVE } from '../src/data/constants.js';
import { V6 } from '../src/data/v6/index.js';
import { clearWaits, crowdScore, feelReset, showShots } from '../src/sim/feel.js';

const off = { V6: { feel: null } };
const build = sim => {
  const s = sim.state, p = s.plots.find(q => q.open && !q.towerId);
  s.hero.x = p.padX; s.hero.z = p.padZ; s.money += 1000;
  for (let i = 0; i < 10; i++) sim.step(0.05);
  assert.deepEqual(sim.cmd({ type: 'build', plotId: p.id, family: 'sling' }), { ok: true });
  return [p.id, s.towers.at(-1)];
};
test('6.0.0 겨냥: with no table a tower starts on its family\'s own aim, and an old run never takes the crowd aim', () => {
  for (const sim of [createSim({ seed: 35, data: off }), createSim({ seed: 35, v6: false })]) {
    sim.cmd({ type: 'skipIntro' }); sim.step(0.1);
    const [plotId, t] = build(sim);
    assert.equal(t.targetMode, TOWERS.sling.target ?? 'first');
    assert.deepEqual(sim.cmd({ type: 'targetMode', plotId, mode: 'crowd' }), { ok: false, reason: 'badArg' });
    assert.equal(sim.cmd({ type: 'targetMode', plotId, mode: 'last' }).ok, true);
  }
});
test('6.0.0 다시 하기: with no table a retried wave keeps 4.0.0\'s clock', () => {
  const sim = createSim({ seed: 36, data: off }), s = sim.state;
  sim.cmd({ type: 'skipIntro' });
  for (let i = 0; i < 6000 && s.phase !== 'lost'; i++) sim.step(0.1);
  assert.equal(s.phase, 'lost');
  assert.equal(sim.cmd({ type: 'retry', from: 'wave' }).ok, true);
  assert.ok(Math.abs(s.wave.nextIn - WAVE.retry) < 1e-9);
  assert.equal(sim.retryWaits, false);
  assert.equal(sim.callPrize, null);
});

// ---- the rules with their table ----
const put = (sim, family, n = 0) => {
  const s = sim.state, p = s.plots.filter(q => q.open && !q.towerId)[n];
  s.hero.x = p.padX; s.hero.z = p.padZ; s.money += 2000;
  for (let i = 0; i < 10; i++) sim.step(0.05);
  assert.deepEqual(sim.cmd({ type: 'build', plotId: p.id, family }), { ok: true });
  return [p.id, s.towers.at(-1)];
};
// A tower and its memory as towers.js keeps it, for calling a rule by hand.
const memoryOf = (t, rest) => { Object.assign(t, { level: 1, branch: null, stars: 0, starUps: [] }); return { rev: 0, level: 1, stars: 0, levelRoll: undefined, ups: t.starUps, upCount: 0, ...rest }; };
const until = (sim, done, ticks = 9000) => { const ev = []; for (let i = 0; i < ticks && !done(sim.state, ev); i++) { sim.step(1 / 60); ev.push(...sim.drainEvents()); } return ev; };
test('6.0.0 겨냥: a new cannon aims at the biggest crowd, an old run\'s does not, and the choice survives a save', () => {
  const sim = createSim({ seed: 35 }), old = createSim({ seed: 35, v6: false });
  for (const g of [sim, old]) { g.cmd({ type: 'skipIntro' }); g.step(0.1); }
  const [plotId, t] = put(sim, 'cannon'), [, u] = put(old, 'cannon');
  assert.equal(t.targetMode, 'crowd'); assert.equal(u.targetMode, TOWERS.cannon.target ?? 'first');
  for (const mode of ['first', 'strong', 'close', 'last', 'crowd']) assert.equal(sim.cmd({ type: 'targetMode', plotId, mode }).ok, true);
  assert.equal(put(sim, 'sling')[1].targetMode, TOWERS.sling.target ?? 'first');
  sim.cmd({ type: 'ready' }); until(sim, s => s.wave.latestIndex >= 1 && s.phase === 'wave');
  const again = createSim({ save: structuredClone(sim.save()) });
  assert.equal(again.state.towers.find(x => x.type === 'cannon').targetMode, 'crowd');
});
test('6.0.0 겨냥: of a lone runner ahead and a crowd behind, the shell goes to the crowd; of two equal crowds to the nearer the barn', () => {
  const c = { v6: { feel: V6.feel }, towerById: new Map(), paths: new Map([['R', { length: 100 }]]) };
  const at = (id, d, x = d) => ({ id, type: 'mouse', hp: 1, size: 0.3, d, x, z: 0, pathId: 'R' });
  const pick = bodies => {
    c.grid = { near: (x, z, r, out) => { out.length = 0; for (const o of bodies) if (Math.hypot(o.x - x, o.z - z) <= r + o.size) out.push(o); return out; } };
    return [...bodies].sort((a, b) => crowdScore(c, t, a, 100 - a.d) - crowdScore(c, t, b, 100 - b.d))[0];
  };
  const t = { id: 1, type: 'cannon', x: 50, z: 3 }; c.revision = 0; c.towerById.set(1, t); c.towerMem = new Map([[t, memoryOf(t, { base: { id: 'cannon', splash: 1.4 } })]]);
  assert.ok(pick([at(1, 60), at(2, 50), at(3, 50.4), at(4, 50.8)]).id !== 1);
  assert.ok(pick([at(1, 60), at(2, 60.3), at(3, 50), at(4, 50.3)]).id <= 2);
  const hidden = at(5, 40); hidden.hidden = true;
  assert.equal(pick([at(1, 60), hidden, { ...at(6, 40.2), hidden: true }]).id, 1, 'the unseen count for nothing');
});
test('6.0.0 일찍 부르기: paid by the seconds skipped and the animals still out, nothing on an empty field', () => {
  const sim = createSim({ seed: 37 }), s = sim.state; sim.cmd({ type: 'skipIntro' }); sim.step(0.1); sim.cmd({ type: 'ready' });
  assert.equal(sim.callPrize, null);
  until(sim, x => x.phase === 'wave' && x.wave.canCall && x.wave.nextIn > 1 && x.enemies.length > 3);
  const offer = sim.callPrize; assert.ok(offer && offer.field === s.enemies.length && offer.pot > 0 && offer.coins > 0);
  s.hero.honeyCd = 10; s.hero.ult = 0; const money = s.money, seconds = s.wave.nextIn; sim.drainEvents();
  assert.equal(sim.cmd({ type: 'callWave' }).ok, true); sim.step(1 / 60);
  const e = sim.drainEvents().find(x => x.type === 'callPrize'); assert.ok(e);
  assert.ok(e.pot >= seconds * V6.feel.call.pot && e.pot <= (seconds + 30) * V6.feel.call.pot * V6.feel.call.brave);
  assert.ok(s.hero.honeyCd < 10 - Math.min(10, e.pot) + 0.1); assert.ok(s.money >= money + e.coins);
  // An empty field: the same call, no prize.
  const calm = createSim({ seed: 37 }); calm.cmd({ type: 'skipIntro' }); calm.step(0.1); calm.cmd({ type: 'ready' });
  assert.ok(!until(calm, () => false, 30).some(x => x.type === 'callPrize'));
});
test('6.0.0 다시 하기: a retried wave waits for the player, sells at full price until then, and a minute later still does', () => {
  const sim = createSim({ seed: 36 }), s = sim.state; sim.cmd({ type: 'skipIntro' }); sim.step(0.1); const [plotId, t] = put(sim, 'cannon'); sim.cmd({ type: 'ready' });
  until(sim, x => x.phase === 'lost', 40000); assert.equal(s.phase, 'lost');
  assert.equal(sim.cmd({ type: 'retry', from: 'wave' }).ok, true);
  assert.equal(sim.retryWaits, true); assert.equal(s.wave.nextIn, null); assert.equal(s.wave.canCall, true);
  until(sim, () => false, 60 * 60); assert.equal(s.phase, 'countdown'); assert.equal(s.enemies.length, 0);
  const own = s.towers.find(x => x.plotId === plotId); assert.equal(sim.towerInfo(own.id).sellValue, own.invested);
  const pad = s.plots.find(q => q.id === plotId); s.hero.x = pad.padX; s.hero.z = pad.padZ; until(sim, () => false, 30);
  const before = s.money; assert.equal(sim.cmd({ type: 'sell', plotId }).ok, true); assert.equal(s.money, before + own.invested);
  const [, next] = put(sim, 'cannon');
  assert.equal(sim.cmd({ type: 'callWave' }).ok, true); sim.step(0.1);
  assert.equal(sim.retryWaits, false); assert.ok(sim.towerInfo(next.id).sellValue < next.invested);
});
test('6.0.0 대장의 끝: the clear keeps a breath, the longest for a felled leader', () => {
  const ctx = e => ({ v6: { feel: V6.feel }, lastLeader: e, tick: 100, leaderTick: 100, clearT: null, ev: [], emit(type, o) { this.ev.push({ type, ...o }); } });
  const ticks = c => { let n = 0; while (clearWaits(c)) n++; return n; };
  const felled = ctx({ hp: 0, maxHp: 10, type: 'bear', id: 1, x: 1, z: 2 }), walked = ctx({ hp: 2, maxHp: 10, type: 'bear', id: 1, x: 1, z: 2 }), plain = ctx(null);
  const [a, b, d] = [felled, walked, plain].map(ticks); assert.ok(a > b && b > d && d > 0);
  assert.equal(felled.ev.length, 1); assert.equal(felled.ev[0].how, 'felled'); assert.equal(walked.ev[0].how, 'walked'); assert.ok(Math.abs(walked.ev[0].left - 0.2) < 1e-9);
  feelReset(felled); assert.equal(felled.clearT, null);
});
test('6.0.0 산 티: the first shot after a purchase comes at once', () => {
  const [a, b] = [{ id: 1, type: 'cannon', buildT: 0 }, { id: 2, type: 'cannon', buildT: 5 }], c = { v6: { feel: V6.feel }, revision: 0, s: { towers: [a, b] } };
  c.towerMem = new Map([a, b].map(t => [t, memoryOf(t, { cooldown: 2, base: { rate: 1 } })]));
  showShots(c); assert.equal(c.towerMem.get(a).cooldown, V6.feel.steps.show); assert.equal(c.towerMem.get(b).cooldown, 2);
});
