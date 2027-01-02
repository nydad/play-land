// 6.0.0 the new rules' frame (docs/V6.md): the saved flag, the neutral tables, and the hooks they hang on. The balance itself is tools/v6-gates.mjs's.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { practiceSim } from '../src/game/practice.js';
import { createBot } from '../src/sim/bot.js';
import { CAMPAIGNS } from '../src/data/campaigns.js';
import { V6, v6Of, tablesOf } from '../src/data/v6/index.js';
import { CURVE } from '../src/data/v6/curve.js';
import { THREAT } from '../src/data/v6/threat.js';
import { HORDE, horde } from '../src/data/v6/waves.js';
import { MATCHUP } from '../src/data/constants.js';
import { PERKS } from '../src/data/perks.js';

// 4.0.0's numbers in the v6 shape, whatever the shipped tables have become since: the hooks must play 4.0.0 with them.
const flat = { count: [1], hp: [1], speed: [1], bossHp: [1] };
const NEUTRAL = { curve: { ...CURVE, levelCost: [1, 1, 1, 1, 1], levelPower: [1, 1, 1, 1, 1], starCost: [1], starGrowth: 1.12, starRoll: 1, coin: { winter: [1], spring: [1] },
  gift: { winter: [1], spring: [1] }, startMoney: { winter: 1, spring: 1 }, clearBonus: 1, adapt: null, rehearse: null, garrisons: null, crowd: null, same: null, retryGift: null,
  giftSpread: null, crate: 1, crateClear: 0, lateStars: null, bigStars: null },
threat: { winter: flat, spring: flat, ramp: { winter: null, spring: null }, bossBite: null }, horde: HORDE, overlay: { winter: {}, spring: {} }, branches: {}, roles: {},
match: { rows: MATCHUP, floor: 0, cap: Infinity }, airShare: {}, push: null, awaken: { at: [5, 8], table: null }, stagger: null, cards: PERKS, cardRule: { ownFamily: false },
  dust: null, hands: null, combine: null, feel: null, wild: null };
const ONLY_V6 = new Set(['hordeWarn', 'hordeStart', 'hordeSwept', 'sweep', 'awakening', 'cardEffect',
  'dustOpen', 'holdStart', 'holdBeat', 'holdEnd', 'doorStart', 'doorSaved', 'sweepGift', 'formMade', 'cardLink']);

// Plays `seconds` with the good bot and returns a digest of the state every ten seconds and every event but the new rules' own.
function play(sim, seconds, skill = 'good') {
  const bot = createBot(sim, { skill, seed: 5 }), digest = [];
  sim.cmd({ type: 'skipIntro' });
  for (let i = 0; i < seconds * 10; i++) {
    if (sim.state.phase === 'lost') sim.cmd({ type: 'retry', from: 'wave' });
    bot.tick(0.1); sim.step(0.1);
    for (const e of sim.drainEvents()) if (!ONLY_V6.has(e.type) && !e.plain) digest.push(JSON.stringify(e));
    if (i % 100 === 0) { const { v6, ...run } = sim.state.run; digest.push(JSON.stringify({ ...sim.state, run })); }
  }
  return digest;
}
const same = (a, b) => { assert.equal(a.length, b.length); a.forEach((row, i) => { if (row !== b[i]) assert.equal(row, b[i]); }); };

test('6.0.0 only a new story run has the flag; a save keeps its own rules; endless never has it', () => {
  for (const campaign of ['winter', 'spring']) {
    const sim = createSim({ seed: 3, campaign });
    assert.equal(sim.state.run.v6, true, campaign);
    assert.equal(sim.v6, V6);
    assert.equal(v6Of(sim.state), V6);
    const again = createSim({ save: JSON.parse(JSON.stringify(sim.save())), v6: false });
    assert.equal(again.state.run.v6, true);
    const old = createSim({ seed: 3, campaign, v6: false });
    assert.ok(!Object.hasOwn(old.state.run, 'v6'));
    assert.equal(old.v6, null);
    assert.equal(v6Of(old.state), null);
    const loaded = createSim({ save: JSON.parse(JSON.stringify(old.save())) });
    assert.ok(!Object.hasOwn(loaded.state.run, 'v6'));
    assert.equal(loaded.v6, null);
  }
  const endless = createSim({ seed: 3, mode: 'endless' });
  assert.ok(!Object.hasOwn(endless.state.run, 'v6'));
  const bad = JSON.parse(JSON.stringify(endless.save())); bad.run.v6 = true;
  assert.throws(() => createSim({ save: bad }), /badSave/);
  const wrong = JSON.parse(JSON.stringify(createSim({ seed: 3 }).save())); wrong.run.v6 = 1;
  assert.throws(() => createSim({ save: wrong }), /badSave/);
  // The practice boards (?chapter=N, the admin jump) open on the new rules, and a retry keeps them.
  const board = practiceSim(3, { seed: 2, skill: 'good' });
  assert.equal(board.state.run.v6, true);
});

test('6.0.0 a flagless run reads the live 4.0.0 tables', () => {
  for (const campaign of ['winter', 'spring']) {
    const sim = createSim({ seed: 3, campaign, v6: false }), base = CAMPAIGNS[campaign].data;
    assert.equal(sim.rules, CAMPAIGNS[campaign]);
    const laid = tablesOf(NEUTRAL, campaign, base);
    for (const key of ['WAVES', 'CHAPTERS', 'TUNING']) assert.equal(laid[key], base[key], campaign + ' ' + key);
  }
});

test('6.0.0 with neutral tables a flagged winter run plays as an unflagged one', () => {
  same(play(createSim({ seed: 11, data: { V6: NEUTRAL } }), 420), play(createSim({ seed: 11, v6: false }), 420));
});
test('6.0.0 with neutral tables a flagged spring run plays as an unflagged one', () => {
  same(play(createSim({ seed: 12, campaign: 'spring', data: { V6: NEUTRAL } }), 300), play(createSim({ seed: 12, campaign: 'spring', v6: false }), 300));
});
test('6.0.0 with neutral tables a flagged late board plays as an unflagged one', () => {
  same(play(practiceSim(9, { seed: 4, skill: 'good', data: { V6: NEUTRAL } }), 180), play(practiceSim(9, { seed: 4, skill: 'good', v6: false }), 180));
});

test('6.0.0 a horde is warned of, walks as one crowd, is followed to its end and names itself in the forecast', () => {
  const overlay = { winter: { 1: { 2: { add: [horde('ant', 'N', 60, { span: 3, delay: 10, hpScale: 0.01 })] } } }, spring: {} };
  const sim = createSim({ seed: 7, data: { V6: { ...NEUTRAL, overlay } } }), bot = createBot(sim, { skill: 'good', seed: 7 }), seen = {};
  sim.cmd({ type: 'skipIntro' });
  let forecast = null;
  for (let i = 0; i < 3000 && !seen.hordeSwept; i++) {
    forecast ??= sim.state.wave.next === 2 ? sim.state.wave.preview.find(row => row.hordes) : null;
    bot.tick(0.1); sim.step(0.1);
    for (const e of sim.drainEvents()) if (ONLY_V6.has(e.type)) seen[e.type] ??= e;
  }
  assert.deepEqual(forecast?.hordes, [{ enemy: 'ant', count: 60, at: 10 }]);
  assert.equal(seen.hordeWarn.count, 60);
  assert.ok(seen.hordeWarn.in <= HORDE.warn && seen.hordeWarn.in > HORDE.warn - 0.1);
  assert.equal(seen.hordeStart.pathId, 'N');
  assert.equal(seen.hordeSwept.killed + seen.hordeSwept.leaked, 60);
  assert.equal(sim.state.hordes[0].state, 'over');
  assert.ok(seen.sweep && sim.sweepBest >= HORDE.tiers[0]);
});

test('6.0.0 a leader bites by the health it has left', () => {
  const bites = {};
  for (const [name, bossBite] of [['old', null], ['new', { min: 0.1, power: 1 }]]) {
    const sim = createSim({ seed: 9, data: { V6: { ...NEUTRAL, threat: { ...NEUTRAL.threat, bossBite } } } });
    sim.cmd({ type: 'skipIntro' });
    for (let i = 0; i < 6000 && bites[name] === undefined; i++) {
      sim.state.barn.hp = 100;
      const boss = sim.state.enemies.find(e => e.boss);
      if (boss) boss.hp = boss.maxHp / 2;
      sim.step(0.1);
      for (const e of sim.drainEvents()) if (e.type === 'leak' && e.enemy === 'boar') bites[name] = e.bite;
    }
  }
  assert.ok(bites.old > 0);
  assert.ok(Math.abs(bites.new / bites.old - 0.55) < 1e-9, JSON.stringify(bites));
});

test('6.0.0 prices, powers, awakening stars, soft tags and card hands read their tables', () => {
  const V = { ...NEUTRAL, curve: { ...NEUTRAL.curve, levelCost: [1, 2, 2, 2, 2] }, awaken: { at: [1, 2], table: null }, branches: { rapid: [{ dmg: 1 }, { dmg: 2 }] } };
  const sim = createSim({ seed: 1, data: { V6: V } });
  assert.equal(sim.priceOf('sling', 1), 100);
  assert.equal(sim.priceOf('sling', 2), 216);
  sim.cmd({ type: 'skipIntro' });
  const s = sim.state, p = s.plots.find(q => q.id === 'N3');
  const at = () => { s.money = 1e6; s.hero.x = p.padX; s.hero.z = p.padZ; sim.setMove(0, 0); for (let i = 0; i < 30; i++) sim.step(1 / 60); };
  at(); sim.cmd({ type: 'build', plotId: p.id, family: 'sling' });
  at(); const t = s.towers[0];
  for (const cmd of [{ type: 'upgrade' }, { type: 'upgrade' }, { type: 'branch', branch: 'B' }, { type: 'upgrade' }]) { at(); assert.deepEqual(sim.cmd({ ...cmd, plotId: p.id }), { ok: true }, JSON.stringify(cmd)); }
  assert.equal(t.level, 5);
  sim.drainEvents(); at(); sim.cmd({ type: 'upgrade', plotId: p.id });
  const wake = sim.drainEvents().find(e => e.type === 'awakening');
  assert.equal(wake.tier, 1); assert.equal(wake.branchId, 'rapid'); assert.equal(wake.first, true);
  assert.equal(sim.towerInfo(t.id).awaken.next, 2);
  const cover = sim.siteCover('N3');
  assert.ok(cover.roads.length && cover.roads.every(r => r.length > 0 && r.share > 0 && r.share <= 1));
  assert.equal(sim.siteCover('nowhere'), null);
  assert.equal(sim.guided, true);
});

test('6.0.0 the shipped tables are well formed', () => {
  for (const campaign of ['winter', 'spring']) {
    const base = CAMPAIGNS[campaign].data, laid = tablesOf(V6, campaign, base);
    assert.equal(laid.WAVES.length, base.WAVES.length);
    for (const [stage, rows] of Object.entries(V6.overlay[campaign])) for (const [wave, row] of Object.entries(rows)) {
      assert.ok(base.WAVES[stage - 1]?.[wave - 1], `${campaign} ${stage}-${wave}`);
      for (const g of [...(row.add ?? []), ...(row.replace ?? [])]) assert.ok(g.count > 0 && g.interval >= 0 && g.delay >= 0 && ['N', 'E', 'W', 'S'].includes(g.path), JSON.stringify(g));
    }
    for (const list of Object.values(THREAT[campaign])) assert.ok(list.length && list.every(k => k > 0));
  }
  assert.equal(CURVE.levelCost.length, 5); assert.equal(CURVE.levelPower.length, 5);
  assert.ok(V6.awaken.at[0] < V6.awaken.at[1]);
  assert.ok(V6.match.floor <= 1 && V6.match.cap >= 1);
  assert.equal(new Set(V6.cards.map(c => c.id)).size, V6.cards.length);
});

test('6.1.0 a save of an older build, written on other waves, is fitted to the ones of today and not refused', () => {
  const sim = createSim({ seed: 3, holdIntro: false }), fresh = () => JSON.parse(JSON.stringify(sim.save())), need = sim.state.hero.xpNext;
  for (let i = 0; i < 80 && !sim.save().checkpoints.wave; i++) { sim.step(0.5); sim.drainEvents(); }
  const points = save => [save.checkpoints.wave, save.checkpoints.chapter].filter(Boolean);
  // A level asked more on those waves; the named champions stood in groups that are gone.
  const more = fresh(); for (const p of points(more)) { p.hero.xp = need + 3; p.wave.nextChampions = [[40, 0]]; }
  const on = createSim({ save: more });
  assert.equal(on.state.hero.level, 1); assert.equal(on.state.hero.xp, need - 1);
  for (let i = 0; i < 20; i++) on.step(0.1);
  assert.doesNotThrow(() => createSim({ save: JSON.parse(JSON.stringify(on.save())) }));
  // Nonsense is still nonsense, and a run of the old rules, whose waves do not change, is judged as before.
  const mad = fresh(); for (const p of points(mad)) p.hero.xp = need * 9;
  assert.throws(() => createSim({ save: mad }), /badSave/);
  const old = JSON.parse(JSON.stringify(createSim({ seed: 3, v6: false }).save())); for (const p of points(old)) p.hero.xp = 1e6;
  assert.throws(() => createSim({ save: old }), /badSave/);
});
