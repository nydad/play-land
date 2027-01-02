// 6.0.0 꼬리 뛰기 (src/sim/horde.js tailPace, data/v6/threat.js THREAT.tail) and what an ordinary animal's bite is worth by stage (THREAT.bite); docs/V6.md section 2.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { V6, atStage } from '../src/data/v6/index.js';
import { ENEMIES } from '../src/data/enemies.js';
import { practiceSim } from '../src/game/practice.js';

const TAIL = V6.threat.tail;
const field = (groups, v6 = {}, top = {}) => createSim({ seed: 7, holdIntro: false, manualUpgrade: true, ...top, data: { V6: { overlay: { winter: { 1: { 1: { replace: groups } } }, spring: {} }, ...v6 } } });
const snails = (count, more = {}) => ({ enemy: 'snail', count, path: 'N', delay: 0, interval: 0.2, elite: false, ...more });
// Plays `seconds`; each(event) for every event. Nobody builds, the barn stays whole.
function play(sim, seconds, each = () => {}, tick = () => {}) {
  for (let t = 0; t < seconds; t += 0.05) { sim.step(0.05); sim.state.barn.hp = sim.state.barn.maxHp; for (const e of sim.drainEvents()) each(e); if (tick(t)) return t; }
  return seconds;
}
const arrives = sim => { let at = null; play(sim, 200, e => { if (e.type === 'leak' && e.enemy === 'snail') at ??= sim.state.t; }, () => at !== null); return at; };

test('6.0.0 꼬리 뛰기: the last few of a wave bolt, it is said once, and nobody bolts without the table', () => {
  const said = [], run = field([snails(4)]);
  play(run, 40, e => { if (e.type === 'tailRun') said.push(e); });
  assert.equal(said.length, 1); assert.ok(said[0].n <= TAIL.left && said[0].id);
  const off = { threat: { ...V6.threat, tail: null } }, quick = arrives(field([snails(4)])), slow = arrives(field([snails(4)], off));
  assert.ok(quick && slow && quick < slow * 0.65, `${quick} ${slow}`);
});

test('6.0.0 꼬리 뛰기: a crowd walks on as it did until it has been about for `late` seconds', () => {
  let sent = null, said = null;
  const sim = field([snails(30, { interval: 0.1 })], { threat: { ...V6.threat, tail: { ...TAIL, late: 8 } } });
  play(sim, 40, e => { if (e.type === 'waveSpawned') sent ??= sim.state.t; if (e.type === 'tailRun') said ??= sim.state.t; });
  assert.ok(sent !== null && said - sent > 7.5 && said - sent < 9, `${sent} ${said}`);
});

test('6.0.0 꼬리 뛰기: two waves with stragglers at once each say it once, not in turns every tick', () => {
  const said = [], sim = createSim({ seed: 7, holdIntro: false, manualUpgrade: true, data: { V6: { overlay: { winter: { 1: { 1: { replace: [snails(3)] }, 2: { replace: [snails(3)] } } }, spring: {} } } } });
  sim.cmd({ type: 'skipIntro' });
  play(sim, 30, e => { if (e.type === 'tailRun') said.push(e.wave); }, t => { if (t > 3) sim.cmd({ type: 'callWave' }); return sim.state.wave.latestIndex > 2; });
  assert.ok(said.length >= 2 && new Set(said).size === said.length, said.slice(0, 9).join());
});
test('6.0.0 꼬리 뛰기: not beside a leader, never in an old run or the endless forest', () => {
  const seen = [];
  play(field([snails(3), { enemy: 'boar', count: 1, path: 'N', delay: 0, interval: 1, elite: false }]), 15, e => seen.push(e.type));
  assert.ok(!seen.includes('tailRun') && seen.includes('escortCall'), 'a leader alone calls for more, and who he calls strolls');
  for (const top of [{ v6: false }, { mode: 'endless' }]) play(createSim({ seed: 7, ...top }), 60, e => assert.notEqual(e.type, 'tailRun'));
});

test('6.0.0 꼬리 뛰기: no shove takes a bolting animal back (two beetles and the jets once kept a wave open for ten minutes)', () => {
  const backs = tail => {
    const sim = field([snails(3, { hp: 1 })], { threat: { ...V6.threat, tail, winter: { ...V6.threat.winter, hp: [5000] } } }), s = sim.state;
    sim.cmd({ type: 'skipIntro' }); s.money = 1e6;
    const site = s.plots.find(p => p.open && sim.siteCover(p.id)?.roads?.length); Object.assign(s.hero, { x: site.padX, z: site.padZ }); play(sim, 0.5);
    assert.deepEqual(sim.cmd({ type: 'build', plotId: site.id, family: 'fountain' }), { ok: true });
    for (let l = 2; l <= 5; l++) { play(sim, 0.1); assert.ok(sim.cmd(l === 4 ? { type: 'branch', plotId: site.id, branch: 'B' } : { type: 'upgrade', plotId: site.id }).ok); }
    let knocks = 0; play(sim, 60, e => { if (e.type === 'knock' && s.enemies.find(o => o.id === e.id)?.type === 'snail') knocks++; });
    return knocks;
  };
  assert.ok(backs(null) > 0); assert.equal(backs(TAIL), 0);
});

test('6.0.0: an ordinary bite is worth its stage\'s share, a leader\'s is not touched', () => {
  const first = bite => { let e0 = null; const sim = field([snails(3)], { threat: { ...V6.threat, bite } }); play(sim, 120, e => { if (e.type === 'leak') e0 ??= e; }, () => e0); return e0.bite; };
  const whole = first(null), half = first({ winter: [0.5], spring: [0.5] });
  assert.equal(whole, ENEMIES.snail.bite); assert.ok(Math.abs(half - whole / 2) < 1e-9);
  for (const c of ['winter', 'spring']) { const list = V6.threat.bite[c]; assert.ok(list.every(v => v > 0 && v <= 1) && atStage(list, 6) === 1 && atStage(list, 20) === 1); }
});

test('6.0.0 짧은 숨: a wave the game used to wait out (collectAfter) lets the next one come when next to nobody is left', () => {
  const gap = lull => {
    const sim = practiceSim(3, { seed: 7, skill: 'good', data: { V6: { threat: { ...V6.threat, lull } } } }), s = sim.state; sim.cmd({ type: 'skipIntro' });
    let thin = null, fourth = null, all = false, called = 0;
    play(sim, 160, e => { if (e.type === 'waveSpawned' && s.wave.latestIndex % 6 === 2) all = true; if (e.type === 'waveStart' && s.wave.latestIndex % 6 === 3) fourth ??= s.t; }, t => {
      if (s.phase === 'perk') sim.cmd({ type: 'pickPerk', offerId: s.perks.offer.id, index: 0 });
      if (s.wave.latestIndex % 6 < 2 && t > called + 2) { called = t; sim.cmd({ type: 'callWave' }); }   // straight to the third
      if (all && s.wave.running.length) {   // the crowd is cut down to a handful, and the handful holds out at its burrow
        const few = s.wave.running.at(-1).alive <= 12; if (few) thin ??= s.t;
        for (const m of s.enemies) if (few) { m.hp = m.maxHp; m.d = Math.min(m.d, 20); } else m.hp = Math.min(m.hp, 1);
      }
      return fourth !== null;
    });
    assert.ok(thin !== null, 'the third wave thinned out'); return (fourth ?? Infinity) - thin;
  };
  const now = gap(V6.threat.lull), before = gap(null);
  assert.ok(now <= 13, `${now.toFixed(1)} s`); assert.ok(before > now + 8, `${before} ${now}`);
});
