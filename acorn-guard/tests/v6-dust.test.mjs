// 6.0.0 흙먼지 떼 (src/sim/dust.js, src/data/v6/dust.js, the wave-5 bodies of src/data/v6/waves.js; owner: THREAT; docs/V6.md section 13).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { practiceSim } from '../src/game/practice.js';
import { createBot } from '../src/sim/bot.js';
import { routes, sampleRoute } from '../src/sim/world.js';
import { ENEMIES } from '../src/data/enemies.js';
import { CAMPAIGNS } from '../src/data/campaigns.js';
import { V6, atStage, tablesOf } from '../src/data/v6/index.js';
import { horde } from '../src/data/v6/waves.js';

const DUST = V6.dust;
// A stage 1 run whose first wave is `groups`.
const field = (groups, more = {}, top = {}) => createSim({ seed: 7, holdIntro: false, manualUpgrade: true, ...top, data: { V6: { overlay: { winter: { 1: { 1: { replace: groups } } }, spring: {} }, ...more } } });
// Steps the sim, the barn kept whole; each(sim, events) after every step, until it says true.
function play(sim, seconds, each) {
  for (let t = 0; t < seconds; t += 0.05) {
    sim.step(0.05); sim.state.barn.hp = sim.state.barn.maxHp;
    if (each(sim, sim.drainEvents())) return true;
  }
  return false;
}
const one = (kind = 'ant', n = 90, more = {}) => field([horde(kind, 'N', n, { span: 3.2, delay: 5, ...more })]);
const dusty = s => s.enemies.filter(e => e.dusty);
const road = (sim, id) => routes(sim.map).get(id);

test('6.0.0 흙먼지: with no table (data.V6.dust null) a horde runs bare, as it did', () => {
  const sim = practiceSim(2, { seed: 31, skill: 'good', data: { V6: { dust: null } } }), bot = createBot(sim, { skill: 'good', seed: 5 }), started = [];
  let dust = 0;
  sim.cmd({ type: 'skipIntro' });
  for (let i = 0; i < 2400 && started.length < 2; i++) {
    bot.tick(0.1); sim.step(0.1);
    for (const e of sim.drainEvents()) {
      assert.notEqual(e.type, 'dustOpen');
      if (e.type === 'hordeStart') started.push(e);
    }
    for (const e of sim.state.enemies) if (e.dusty || e.mass) dust++;
  }
  assert.ok(started.length, 'a horde came');
  assert.ok(started.every(e => !Object.hasOwn(e, 'dust')));
  assert.equal(dust, 0);
});

test('6.0.0 흙먼지: an old run and the endless forest never see any of it', () => {
  for (const top of [{ v6: false }, { mode: 'endless' }]) {
    const sim = createSim({ seed: 7, ...top }), seen = new Set();
    play(sim, 90, (_, events) => { for (const e of events) seen.add(e.type); for (const e of sim.state.enemies) assert.ok(!Object.hasOwn(e, 'dusty') && !Object.hasOwn(e, 'mass')); });
    assert.ok(!seen.has('dustOpen') && !seen.has('hordeStart') && !sim.state.run.v6, JSON.stringify(top));
  }
});

test('고요 4초: nobody leaves a burrow in the seconds before a horde, and nobody is lost for it', () => {
  const groups = [{ enemy: 'mouse', path: 'N', count: 40, interval: 0.5, delay: 0, elite: false }, horde('ant', 'N', 60, { span: 2, delay: 9 })];
  const heads = dust => {
    const sim = field(groups, dust === null ? { dust: null } : {}), at = [], total = { mouse: 0, ant: 0 };
    let start = null;
    play(sim, 60, (_, events) => { for (const e of events) { if (e.type === 'spawn') { total[e.enemy]++; if (e.enemy === 'mouse') at.push(sim.state.t); } if (e.type === 'hordeStart') start ??= sim.state.t; } });
    return { at, total, start };
  };
  const quiet = heads(), plain = heads(null);
  assert.deepEqual(quiet.total, plain.total);
  assert.ok(plain.at.some(t => t > plain.start - 4 && t < plain.start), 'the plain wave has no valley');
  assert.ok(!quiet.at.some(t => t > quiet.start - 3.9 && t < quiet.start - 0.06), 'the valley is empty');
  assert.ok(quiet.at.some(t => t > quiet.start + 2), 'they come behind the horde instead');
});

test('it runs as balls of about thirty, fast, and they open one after another at 0.4 of the road', () => {
  const sim = one(), s = sim.state, N = road(sim, 'N'), opens = []; let start, most = 0, warned = 0;
  play(sim, 40, (_, events) => {
    for (const e of events) {
      if (e.type === 'hordeWarn') warned = s.t;
      if (e.type === 'hordeStart') { start = s.t; assert.equal(e.dust, true); }
      if (e.type === 'dustOpen') opens.push({ ...e, t: s.t, far: Math.max(...s.enemies.map(x => x.d)) / N.length });
    }
    for (const e of dusty(s)) { assert.ok(e.hidden && e.mass); most = Math.max(most, e.dusty); }
    return opens.length === 3;
  });
  assert.equal(most, 3, 'ninety ants are three balls');
  assert.deepEqual(opens.map(o => [o.by, o.n, o.k]), [['road', 30, 0], ['road', 30, 1], ['road', 30, 2]]);
  assert.ok(Math.abs(opens[0].far - DUST.until[0]) < 0.02, `the first opens at ${opens[0].far.toFixed(2)} of the road`);
  const beat = [opens[1].t - opens[0].t, opens[2].t - opens[1].t];
  assert.ok(beat.every(b => b > 0.3 && b < 1.5), 'pop, pop, pop: ' + beat.map(b => b.toFixed(2)));
  assert.ok(opens[2].t - start < 10, `all out ${(opens[2].t - start).toFixed(1)} s after the first left the burrow`);
  assert.ok(warned && start - warned >= 3.5);
  assert.ok(s.enemies.every(e => !e.dusty && !e.hidden));
});

test('a mouse mass runs in dust too; a mass of heavy bodies walks in plain sight', () => {
  for (const [kind, dust] of [['mouse', true], ['weasel', false], ['snail', false]]) {
    const sim = one(kind, 40); let n = 0, seen = false;
    play(sim, 20, () => { n = Math.max(n, dusty(sim.state).length); seen ||= sim.state.enemies.some(e => e.mass); });
    assert.ok(seen); assert.equal(n > 0, dust, kind);
  }
});

test('먼지 속 3%: what hits the ball does next to nothing, the same blow bare does it all; an aimed shot passes over it', () => {
  const sim = practiceSim(2, { seed: 7, skill: 'good', data: { V6: { overlay: { winter: { 2: { 1: { replace: [horde('ant', 'N', 60, { span: 2, delay: 5, hpScale: 400 })] } } }, spring: {} } } } });
  sim.cmd({ type: 'skipIntro' });
  const inside = [], outside = [];
  play(sim, 40, (_, events) => { for (const e of events) if (e.type === 'hit' && e.by === 'tower') (e.dust ? inside : outside).push(e.dmg); });
  assert.ok(inside.length > 5, 'towers with nobody else to shoot at fire into the ball'); assert.ok(outside.length > 50);
  const mean = list => list.reduce((n, v) => n + v, 0) / list.length;
  assert.ok(mean(inside) < 0.15 * mean(outside), `${mean(inside).toFixed(1)} in the dust, ${mean(outside).toFixed(1)} out of it`);
});

test('꿀단지: a pot (and the puddle it leaves) bursts the whole ball early', () => {
  const sim = one(), s = sim.state, N = road(sim, 'N'); let pot = false, by = [];
  play(sim, 20, (_, events) => {
    const lead = dusty(s).sort((a, b) => b.d - a.d)[0];
    if (!pot && lead?.d > 12) { Object.assign(s.hero, sampleRoute(N, lead.d + 2, {})); s.hero.x += 1.5; s.hero.honeyCd = 0; pot = sim.cmd({ type: 'honey' }).ok; }
    for (const e of events) if (e.type === 'dustOpen') by.push(e);
    return by.length === 3;
  });
  assert.ok(pot, 'the pot was thrown');
  assert.equal(by[0].by, 'pot'); assert.equal(by[0].n, 30);
  assert.equal(by.filter(e => e.by === 'pot').length, 3, 'the ones behind run into the puddle');
});

test('샘물과 통나무: one wet body, or one under the log, and its whole ball is out', () => {
  const wet = one(), s = wet.state; let first = null;
  play(wet, 20, (_, events) => { const e = dusty(s).find(x => x.d > 10); if (e && !first) e.wet = 1; first ??= events.find(x => x.type === 'dustOpen'); return !!first; });
  assert.equal(first?.by, 'water'); assert.ok(first.n > 20);
  // (The log is the hero's from a later stage on: stage 4's board.)
  const sim = practiceSim(4, { seed: 7, skill: 'good', data: { V6: { overlay: { winter: { 4: { 1: { replace: [horde('ant', 'N', 90, { span: 3, delay: 5 })] } } }, spring: {} } } } }); let by = null, thrown = false;
  sim.cmd({ type: 'skipIntro' });
  const N = road(sim, 'N');
  play(sim, 30, (_, events) => {
    const st = sim.state, lead = dusty(st).sort((a, b) => b.d - a.d)[0];
    if (!thrown && lead?.d > 14) { Object.assign(st.hero, sampleRoute(N, lead.d + 1, {})); st.hero.ultReady = true; st.hero.ultCharge = st.hero.ult = 100; thrown = sim.cmd({ type: 'ult' }).ok; }
    by ??= events.find(x => x.type === 'dustOpen'); return !!by;
  });
  assert.ok(thrown, 'the log was thrown');
  assert.equal(by?.by, 'log');
});

test('낙엽 덫 does not spring for a ball of dust', () => {
  const sim = practiceSim(2, { seed: 7, skill: 'good', data: { V6: { overlay: { winter: { 2: { 1: { replace: [horde('ant', 'N', 60, { span: 2, delay: 5, hpScale: 400 })] } } }, spring: {} } } } }); const s = sim.state;
  sim.cmd({ type: 'skipIntro' });
  play(sim, 25, (_, events) => { for (const e of events) if (e.type === 'trap' || e.type === 'pop') assert.ok(!(e.ids ?? []).some(id => s.enemies.find(x => x.id === id)?.dusty)); });
});

test('a retry and a reload in the middle of the dust start clean', () => {
  const sim = one(), s = sim.state;
  assert.ok(play(sim, 20, () => dusty(s).length > 20));
  const text = JSON.stringify(sim.save());
  assert.ok(!/dusty|inBall|ballK/.test(text), 'nothing of it is saved');
  const again = createSim({ seed: 7, manualUpgrade: true, save: JSON.parse(text), data: { V6: { overlay: { winter: { 1: { 1: { replace: [horde('ant', 'N', 90, { span: 3.2, delay: 5 })] } } }, spring: {} } } } });
  const opens = []; assert.equal(dusty(again.state).length, 0);
  play(again, 40, (_, events) => { opens.push(...events.filter(e => e.type === 'dustOpen')); return opens.length === 3; });
  assert.deepEqual(opens.map(o => o.n), [30, 30, 30]);
  s.barn.hp = 0.001; for (const e of s.enemies) e.d = road(sim, 'N').length - 0.1;
  for (let i = 0; i < 40 && s.phase !== 'lost'; i++) { sim.step(0.1); sim.drainEvents(); }
  assert.equal(s.phase, 'lost');
  sim.cmd({ type: 'retry', from: 'wave' }); assert.equal(dusty(s).length, 0);
  const more = []; play(sim, 40, (_, events) => { more.push(...events.filter(e => e.type === 'dustOpen')); return more.length === 3; });
  assert.deepEqual(more.map(o => o.n), [30, 30, 30]);
});

test('the same seed opens the same balls at the same tick', () => {
  const log = () => { const sim = one('mouse', 100), list = []; play(sim, 20, (_, events) => { for (const e of events) if (e.type === 'dustOpen') list.push([sim.state.t, e.by, e.n, e.x, e.z]); }); return list; };
  const a = log(); assert.ok(a.length >= 3); assert.deepEqual(a, log());
});

test('wave 5 from stage 2 on is another body than wave 3, and every one of them was met before in the same story', () => {
  const firsts = [];
  for (const id of ['winter', 'spring']) {
    const waves = tablesOf(V6, id, CAMPAIGNS[id].data).WAVES, met = new Set();
    waves.forEach((stage, i) => stage.forEach((wave, w) => {
      const masses = wave.groups.filter(g => g.horde);
      for (const g of masses) assert.ok(met.has(g.enemy) || DUST.kinds.includes(g.enemy), `${id} ${i + 1}-${w + 1}: ${g.enemy} was met before`);
      // (A wave that one of the new animals or toys has taken, data/v6/wild/places.js, has its own bodies; a late stage deals its masses in an order of its own, data/v6/waves.js ORDER.)
      const taken = V6.wild.places[id][i + 1]?.[w + 1];
      if (w === 4 && i >= 1 && i < 5) {
        // (It has its line, and that is all it owes.)
        if (taken?.needs.every(k => V6.wild[k].on)) { assert.ok(wave.tip, `${id} ${i + 1}-5 has its line`); for (const g of wave.groups) if (!g.horde) met.add(g.enemy); return; }
        const heavy = masses.filter(g => !DUST.kinds.includes(g.enemy));
        assert.equal(heavy.length, 1, `${id} ${i + 1}-5 sends one heavy mass`);
        const g = heavy[0]; firsts.push(g.enemy);
        assert.ok(met.has(g.enemy), `${id} ${i + 1}-5: ${g.enemy} was met before`);
        assert.ok(wave.tip, `${id} ${i + 1}-5 has its line`);
        assert.ok(!stage[2].groups.some(x => x.horde && x.enemy === g.enemy));
      }
      if (i >= 5) for (const g of masses) if (!DUST.kinds.includes(g.enemy)) firsts.push(g.enemy);
      for (const g of wave.groups) if (!g.horde) met.add(g.enemy);
    }));
  }
  for (const body of ['weasel', 'crow', 'hedgehog', 'snail', 'mole', 'beetle']) assert.ok(firsts.includes(body), body + ' has its turn');
  for (const body of new Set(firsts)) assert.ok(ENEMIES[body]);
});

test('떼의 무게: from stage 2 on a mass weighs its share of the wave it comes in, whatever it is made of', () => {
  for (const [stage, local] of [[2, 5], [3, 5], [4, 5], [5, 5], [3, 3]]) {
    const sim = practiceSim(stage, { seed: 11, skill: 'good' }), rows = new Map(); const s = sim.state;
    sim.cmd({ type: 'skipIntro' });
    // The sum of full healths of what walked out, mass against the rest, in that wave.
    const wave = (stage - 1) * 6 + local; let heavy = 0, little = 0, rest = 0; const seen = new Set();
    play(sim, 400, () => {
      for (const e of s.enemies) if (!seen.has(e.id) && !e.boss && e.type !== 'toad' && !e.elite) { seen.add(e.id); rows.set(e.id, e); if (e.wave === wave || e.wave === wave - 1) {
        if (e.wave !== wave) continue; if (e.mass) { if (DUST.kinds.includes(e.type)) little += e.maxHp; else heavy += e.maxHp; } else rest += e.maxHp; } }
      for (const e of s.enemies) if (e.wave < wave && e.hp > 0) e.hp = Math.min(e.hp, 1);
      return s.wave.latest > wave || (s.wave.latest === wave && s.phase !== 'wave' && rest > 0);
    });
    if (!rest) continue;
    const got = (heavy || little) / rest, want = atStage(heavy ? DUST.weight.big : DUST.weight.small, stage);
    if (heavy) assert.ok(Math.abs(got / want - 1) < 0.35, `${stage}-${local}: the heavy mass weighs ${got.toFixed(2)} of the rest, want ${want}`);
    else assert.ok(got >= want * 0.7, `${stage}-${local}: ${got.toFixed(2)}`);
  }
});

test('250 animals in dust stay inside the tick budget', () => {
  const sim = field(['N', 'N', 'N'].map((p, i) => horde(i % 2 ? 'ant' : 'mouse', p, 84, { span: 1.2, delay: 3, hpScale: 400 }))), s = sim.state; let ms = 0, n = 0, most = 0;
  play(sim, 30, () => (most = Math.max(most, s.enemies.length)) >= 245);
  for (let i = 0; i < 300; i++) { const t = process.cpuUsage().user; sim.step(1 / 60); ms += (process.cpuUsage().user - t) / 1000; n++; s.barn.hp = s.barn.maxHp; }
  assert.ok(most >= 240); assert.ok(ms / n < 4, `${(ms / n).toFixed(2)} ms a tick`);
});
