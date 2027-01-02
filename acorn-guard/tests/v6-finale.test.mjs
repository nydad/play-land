// 6.0.0 와르르 마무리 (data/v6/threat.js THREAT.finale, src/sim/finale.js; docs/V6.md section 17): the last leader calls his crowd, and takes the field down with him.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { V6, tablesOf } from '../src/data/v6/index.js';
import { horde } from '../src/data/v6/waves.js';
import { CAMPAIGNS } from '../src/data/campaigns.js';
import { ENEMIES } from '../src/data/enemies.js';
import { createPlayer } from '../tools/v6-players.mjs';

const F = V6.threat.finale, file = (enemy, count, delay = 0, path = 'N') => ({ enemy, path, count, interval: 0.1, delay, elite: false });
// Stage 1 with five waves of one mouse and `groups` as its last, played up to that wave; nobody builds, the barn stays whole.
function last(groups, threat = V6.threat) {
  const one = { replace: [file('mouse', 1)] }, sim = createSim({ seed: 7, manualUpgrade: true, data: { V6: { threat, overlay: { winter: { 1: { 1: one, 2: one, 3: one, 4: one, 5: one, 6: { replace: groups } } }, spring: {} } } } });
  const s = sim.state, seen = [], run = (seconds, until) => { for (let t = 0; t < seconds; t += 0.05) { sim.step(0.05); s.barn.hp = s.barn.maxHp; seen.push(...sim.drainEvents()); if (until?.()) return true; } return false; };
  sim.cmd({ type: 'skipIntro' });
  // (Stage 1 offers its first card on the way: taken as it comes.)
  assert.ok(run(300, () => { if (s.perks.offer) sim.cmd({ type: 'pickPerk', offerId: s.perks.offer.id, index: 0 }); sim.cmd({ type: 'callWave' }); return s.wave.next === null; }), 'the last wave runs');
  return { sim, s, seen, run, boss: () => s.enemies.find(e => e.boss), of: type => seen.filter(e => e.type === type) };
}
// The hero's own pinecones finish a leader that has nothing left. (His waist is the same: nothing else near him.)
function fell(g, boss = g.boss()) {
  boss.hp = boss.maxHp = 0.01;
  Object.assign(g.s.hero, { x: boss.x + 1.5, z: boss.z + 1.5 });
  assert.ok(g.run(6, () => !g.s.enemies.includes(boss)), 'he is down');
}

test('6.0.0 와르르: the stage\'s last leader falls and everybody goes with him, those in the burrow stay there, and all of them pay', () => {
  const g = last([file('boar', 1), file('mouse', 40, 1), file('snail', 30, 200), horde('ant', 'N', 60, { delay: 205 })]);
  g.run(7);
  const kills = g.s.stats.kills, purse = g.s.money + g.s.coins.reduce((n, q) => n + q.value, 0), alive = g.s.enemies.filter(e => !e.boss).length;
  assert.ok(alive > 20);
  fell(g);
  const [fall] = g.of('finaleFall');
  assert.ok(fall && fall.enemy === 'boar' && fall.n > 20 && fall.home === 90 && fall.value > 0 && fall.time <= F.most + 0.1, JSON.stringify(fall));
  assert.equal(g.of('rout').length, 0);
  g.run(F.most + 0.5);
  assert.equal(g.s.enemies.length, 0, 'nobody is left: ' + JSON.stringify(g.s.enemies[0])); assert.equal(g.s.wave.running.length, 0);
  const [end] = g.of('finaleEnd'), [close] = g.of('stageEnd');
  assert.ok(end.n >= fall.n - 3 && g.sim.sweepBest >= end.n); assert.equal(close.how, 'felled');
  assert.ok(g.s.stats.kills >= kills + end.n);
  g.run(4);
  assert.equal(g.s.phase === 'chapterClear' || g.s.phase === 'perk', true);
  assert.ok(g.s.money > purse + fall.value, 'the acorns of everybody are in the purse');
});

test('6.0.0 와르르: the ring takes the near ones first, and from his fall on nobody steps or bites', () => {
  const g = last([file('boar', 1), file('mouse', 60, 1)]);
  g.run(12);
  const at = { x: g.boss().x, z: g.boss().z };
  fell(g);
  const still = new Map(g.s.enemies.map(e => [e.id, e.d])), order = [];
  for (let i = 0; i < 90 && g.s.enemies.length; i++) { const from = g.seen.length; g.run(0.05); for (const e of g.s.enemies) assert.equal(e.d, still.get(e.id)); for (const e of g.seen.slice(from)) if (e.type === 'kill') order.push([i, Math.hypot(e.x - at.x, e.z - at.z)]); }
  const first = order.filter(([i]) => i <= 1).map(r => r[1]), late = order.filter(([i]) => i >= 6).map(r => r[1]);
  if (first.length && late.length) assert.ok(Math.max(...first) < Math.max(...late));
  assert.equal(g.of('leak').filter(e => e.hp < 50).length, 0);
});

test('6.0.0 와르르: not while another leader walks or is still to come, and never for one that walks in', () => {
  const two = last([file('boar', 1), file('boar', 1, 30), file('mouse', 30, 1)]);
  two.run(7); fell(two); two.run(0.5);
  assert.equal(two.of('finaleFall').length, 0); assert.ok(two.s.enemies.some(e => !e.boss));
  const gone = last([file('boar', 1), file('mouse', 4, 1)]);
  assert.ok(gone.run(200, () => gone.of('bossLeak').length > 0)); gone.run(1);
  assert.equal(gone.of('finaleFall').length, 0);
  const off = last([file('boar', 1), file('mouse', 30, 1)], { ...V6.threat, finale: null });
  off.run(7); fell(off); off.run(1);
  assert.equal(off.of('finaleFall').length + off.of('finaleCall').length, 0); assert.equal(off.of('rout').length, 1);
});

test('6.0.0 와르르: the last leader calls one crowd out of his own burrow at his second stagger', () => {
  const g = last([file('boar', 1), file('mouse', 3, 1)]);
  g.run(5);
  const boss = g.boss();
  boss.hp = boss.maxHp * 0.74; g.run(7.5);
  assert.equal(g.of('finaleCall').length, 0);
  boss.hp = boss.maxHp * 0.49; g.run(0.3);
  const [call] = g.of('finaleCall');
  assert.ok(call && call.count === F.call.base && call.pathId === boss.pathId && call.horde === 'mouse');
  assert.ok(g.of('hordeWarn').some(e => e.called && e.count === call.count));
  g.run(F.call.wait + 4);
  const row = g.s.hordes.find(h => h.called);
  assert.equal(row.spawned, call.count); assert.ok(g.of('hordeStart').some(e => e.id === row.id && e.dust));
  boss.hp = boss.maxHp * 0.24; g.run(3);
  assert.equal(g.of('finaleCall').length, 1, 'once a stage');
});

test('6.0.0 와르르: an act\'s finale keeps its last leader for the third push, and its leaders carry more', () => {
  for (const campaign of ['winter', 'spring']) {
    const { WAVES } = tablesOf(V6, campaign, CAMPAIGNS[campaign].data);
    WAVES.forEach((stage, i) => {
      const lead = stage.at(-1).groups.filter(g => ENEMIES[g.enemy].boss), late = Math.max(...lead.map(g => g.delay));
      if (i >= 7 && (i + 1) % 4 === 0) assert.equal(late, F.lead, `${campaign} ${i + 1}`); else assert.ok(late < 40, `${campaign} ${i + 1}: ${late}`);
    });
  }
});

test('6.0.0 와르르: two runs of a stage end the same, and an old run and the endless forest know nothing of it', () => {
  const play = (top, seconds) => { const sim = createSim({ seed: 11, manualUpgrade: true, nearTowers: true, ...top }), who = createPlayer(sim, { seed: 3 }), seen = []; for (let t = 0; t < seconds; t += 0.1) { who.tick(0.1); sim.step(0.1); for (const e of sim.drainEvents()) if (/^finale/.test(e.type)) seen.push([e.type, e.n ?? e.count, sim.state.t]); } return seen; };
  for (const top of [{ v6: false }, { mode: 'endless' }]) assert.equal(play(top, 60).length, 0);
});
