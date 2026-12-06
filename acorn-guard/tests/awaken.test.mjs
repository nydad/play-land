import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createSim } from '../src/sim/index.js';
import { towerMemory as memoryOf, mix } from '../src/sim/world.js';
import { DT, PAD } from '../src/data/constants.js';
import { TOWERS, TOWER_ORDER, levelCost } from '../src/data/towers.js';
import { ABILITIES, AWAKEN_AT, awakenInfo, awakenTier } from '../src/data/abilities.js';
import { forest } from '../src/sim/_fixtures/forest.js';
import { resetAbilities } from '../src/sim/awaken.js';

// 3.1.5 tower awakening (docs/CONTENT-3.2.md section 4): every branch has an ability from its ★5 (각성) and a stronger one from
// its ★8 (각성 II), derived from the branch and the bought star count alone.
const BRANCHES = TOWER_ORDER.flatMap(family => ['A', 'B'].map(key => ({ family, key, id: TOWERS[family].branches[key].id })));
const neutral = n => Array.from({ length: n }, () => ({ result: 'refund', jackpot: false }));
const ticks = (sim, n) => { for (let i = 0; i < n; i++) assert.equal(sim.step(DT), 1); };
const grp = (enemy, count, interval, path = 'N') => ({ enemy, path, count, delay: 0, interval, elite: false });

// One long road past sixteen plots; every family unlocked; the enemies walk (hp is the chapter's health scale).
function field({ enemy = 'mouse', count = 60, interval = 0.25, hp = 0.3, waves = 2 } = {}) {
  const data = structuredClone(forest);
  data.MAP.heroStart = [-32, -2];
  data.MAP.paths = [{ id: 'N', chapter: 1, air: false, points: [[-40, -12], [55, -12]] }];
  data.MAP.plots = Array.from({ length: 16 }, (_, i) => ({ id: 'P' + i, chapter: 1, x: i * 5, z: -8, pad: [i * 5, -5.8] }));
  Object.assign(data.CHAPTERS[0], { newPaths: ['N'], unlock: TOWER_ORDER, countdown: 1000, startMoney: 30000 });
  data.WAVES = [Array.from({ length: waves }, () => ({ groups: [grp(enemy, count, interval)] }))];
  Object.assign(data.TUNING, { chapterHpMul: [hp], bossHpMul: [1], speedMul: [1], xpBase: 1e8 });
  return data;
}
// A plot for every branch side by side: the field's sixteen, then P16, P17 … further along (3.4.0: 18 branches).
function roomForAll(data) {
  for (let i = data.MAP.plots.length; i < BRANCHES.length; i++) data.MAP.plots.push({ id: 'P' + i, chapter: 1, x: i * 5, z: -8, pad: [i * 5, -5.8] });
  return data;
}
// A sim whose plots hold the stations ([family, branch, bought stars]) on a real checkpoint, the way a loaded save does.
function game(stations, { data = field(), seed = 11 } = {}) {
  const save = createSim({ data, seed }).save(), cp = save.checkpoints.wave;
  for (const [i, [type, branch, stars]] of stations.entries()) {
    const p = cp.plots[i], id = cp.nextId++;
    p.towerId = id;
    const invested = [1, 2, 3, 4, 5].map(l => levelCost(type, l)).reduce((a, b) => a + b);
    cp.towers.push({ id, plotId: p.id, type, level: 5, branch, branchId: TOWERS[type].branches[branch].id, stars: 0,
      starUps: neutral(stars), overdrive: 0, buildT: 20, invested, dmgDealt: 0, kills: 0, targetMode: 'first',
      cooldown: 0, pulses: 0, chapterDamage: 0 });
  }
  const sim = createSim({ data, save, manualUpgrade: true });
  if (sim.state.phase === 'chapterIntro') sim.cmd({ type: 'skipIntro' });
  return sim;
}
const abilityOf = (sim, i = 0) => memoryOf.get(sim.state.towers[i])?.base.ability ?? null;
// Run a wave against one tower: the events of `seconds` seconds.
function battle(family, key, stars, { seconds = 40, seed = 11, scenario, off = false } = {}) {
  const data = field(scenario);
  if (off) data.ABILITIES = {};
  const sim = game([[family, key, stars]], { data, seed }), seen = [];
  // The chapter's first wave starts by itself once the intro is skipped.
  for (let i = 0; i < Math.round(seconds / DT); i += 30) { ticks(sim, 30); seen.push(...sim.drainEvents()); }
  return { sim, events: seen };
}
const cues = (events, id) => events.filter(e => e.type === 'ability' && e.id === id);

test('the table covers all 18 branches with two tiers, and the thresholds are ★5 and ★8', () => {
  assert.deepEqual([...AWAKEN_AT], [5, 8]);
  assert.deepEqual(Object.keys(ABILITIES).sort(), BRANCHES.map(b => b.id).sort());
  for (const b of BRANCHES) {
    const row = ABILITIES[b.id];
    assert.equal(row.tiers.length, 2, b.id);
    assert.deepEqual(row.tiers.map(t => t.tier), [1, 2]);
    assert.ok(row.name && row.text.every(line => typeof line === 'string' && line.length > 6), b.id);
  }
  assert.deepEqual([4, 5, 7, 8, 12].map(awakenTier), [0, 1, 1, 2, 2]);
  // A tier II line says what the ability still does at ★8, not only what it adds: the base mechanic is in both lines.
  assert.ok(ABILITIES.freeze.text.every(line => line.includes('번째 물결마다') && line.includes('얼음판')));
  assert.ok(ABILITIES.freeze.text[1].includes('바로 얼어요'));
  assert.ok(ABILITIES.lens.text.every(line => line.includes('꿰뚫어요') && line.includes('열이 남아요')));
  assert.ok(ABILITIES.lens.text[1].includes('빨리 올라요'));
});

test('every branch: ★4 has no ability, ★5 has the first tier, ★8 the second', () => {
  const rows = [4, 5, 7, 8, 11];
  const sims = rows.map(stars => game(BRANCHES.map(b => [b.family, b.key, stars]), { data: (() => {
    const data = field(); roomForAll(data); return data; })() }));
  for (const [r, sim] of sims.entries()) {
    ticks(sim, 2);
    for (const [i, b] of BRANCHES.entries()) {
      const ab = abilityOf(sim, i), want = awakenTier(rows[r]);
      assert.equal(ab?.tier ?? 0, want, b.id + ' at ★' + rows[r]);
      if (want) assert.equal(ab.id, ABILITIES[b.id].id, b.id);
      // The tray's data agrees with the sim: the line that is active now and the next unlock.
      const info = sim.towerInfo(sim.state.towers[i].id).awaken;
      assert.equal(info.tier, want, b.id);
      assert.equal(info.next, want === 2 ? null : AWAKEN_AT[want], b.id);
      assert.equal(info.name, ABILITIES[b.id].name);
      assert.equal(info.text, want ? ABILITIES[b.id].text[want - 1] : '');
    }
  }
});

test('a tower below Lv5 or without a branch has nothing to awaken; the lucky stars do not count', () => {
  assert.equal(awakenInfo(null, 9), null);
  assert.equal(awakenInfo('nobody', 9), null);
  const sim = game([['sling', 'A', 4]]);
  sim.state.towers[0].stars = 3;
  ticks(sim, 2);
  assert.equal(abilityOf(sim), null);
});

test('the numbers that change a plain stat: bees, arcs, pop radius and heat speed', () => {
  const at = (family, key, stars) => { const sim = game([[family, key, stars]]); ticks(sim, 2); return memoryOf.get(sim.state.towers[0]).base; };
  const [q4, q5, q8] = [4, 5, 8].map(n => at('hive', 'A', n));
  // 1.12^n growth leaves the bee count alone: only the awakening adds bees.
  assert.equal(q5.bees - q4.bees, ABILITIES.queen.tiers[0].bees);
  assert.equal(q8.bees - q4.bees, ABILITIES.queen.tiers[1].bees);
  const [c4, c5, c8] = [4, 5, 8].map(n => at('shroom', 'B', n));
  assert.equal(c5.chains - c4.chains, ABILITIES.coil.tiers[0].chains);
  assert.equal(c8.chains - c4.chains, ABILITIES.coil.tiers[1].chains);
  const [k4, k5, k8] = [4, 5, 8].map(n => at('trap', 'B', n));
  assert.equal(k5.pop, k4.pop);
  assert.ok(Math.abs(k8.pop / k4.pop - 1.3) < 1e-9);
  const [l4, l5, l8] = [4, 5, 8].map(n => at('mirror', 'A', n));
  assert.equal(l5.beam.rampTime, l4.beam.rampTime);
  assert.ok(Math.abs(l4.beam.rampTime / l8.beam.rampTime - ABILITIES.lens.tiers[1].heat) < 1e-9);
});

// What each branch shows on the field once awakened (and does not before).
const SIGNS = {
  vital: { family: 'sling', key: 'A', sign: ev => cues(ev, 'vital').length },
  shower: { family: 'sling', key: 'B', sign: ev => cues(ev, 'shower').length },
  ember: { family: 'cannon', key: 'A', sign: ev => cues(ev, 'ember').length },
  chainSpike: { family: 'cannon', key: 'B', sign: ev => cues(ev, 'chainSpike').length, scenario: { count: 90, interval: 0.1, hp: 0.4 } },
  giantTrap: { family: 'trap', key: 'A', sign: ev => ev.filter(e => e.type === 'trapPop' && e.giant).length, scenario: { enemy: 'snail', interval: 0.8 } },
  minefield: { family: 'trap', key: 'B', sign: ev => ev.filter(e => e.type === 'trapPop' && e.mine).length },
  iceField: { family: 'fountain', key: 'A', sign: ev => cues(ev, 'iceField').length },
  tsunami: { family: 'fountain', key: 'B', sign: ev => cues(ev, 'tsunami').length, seconds: 60 },
  legion: { family: 'hive', key: 'A', sign: ev => cues(ev, 'legion').length, scenario: { count: 80, interval: 0.15, hp: 4 } },
  lethal: { family: 'hive', key: 'B', sign: ev => cues(ev, 'lethal').length, scenario: { count: 80, interval: 0.15, hp: 0.6 } },
  bolt: { family: 'shroom', key: 'A', sign: ev => cues(ev, 'bolt').length },
  overcharge: { family: 'shroom', key: 'B', sign: ev => ev.filter(e => e.type === 'chain' && e.awake).length },
  rainbow: { family: 'mirror', key: 'B', sign: ev => cues(ev, 'rainbow').length, scenario: { count: 80, interval: 0.2, hp: 0.2 } },
};
for (const [id, { family, key, sign, scenario, seconds }] of Object.entries(SIGNS)) {
  test('awakened ' + id + ': the cue is on the field at ★5 and ★8, never at ★4', () => {
    assert.equal(sign(battle(family, key, 4, { scenario, seconds }).events), 0, '★4');
    assert.ok(sign(battle(family, key, 5, { scenario, seconds }).events) > 0, '★5');
    assert.ok(sign(battle(family, key, 8, { scenario, seconds }).events) > 0, '★8');
  });
}

test('the lens: the awakened one out-damages the same lens without the ability (heat carries over, the beam pierces)', async () => {
  const { duel } = await import('../tools/tower-duel.mjs');
  for (const stars of [5, 8]) {
    const on = duel('crown', 'mirror', 5, 'A', 30, null, { stars }), off = duel('crown', 'mirror', 5, 'A', 30, null, { stars, off: true });
    assert.ok(on.dps > off.dps * 1.1, '★' + stars + ': ' + Math.round(on.dps) + ' vs ' + Math.round(off.dps));
  }
});

test('an ability never draws c.rng and every cue is derived from mix()', () => {
  const src = readFileSync(new URL('../src/sim/awaken.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.ok(!/\brandom\s*\(/.test(src) && !/Math\.random|c\.rng/.test(src), 'awaken.js draws nothing from c.rng');
  const values = Array.from({ length: 400 }, (_, i) => mix(7, i, 3));
  assert.ok(values.every(v => v >= 0 && v < 1) && new Set(values).size === values.length);
  assert.equal(mix(7, 5, 3), mix(7, 5, 3));
  assert.notEqual(mix(7, 5, 3), mix(8, 5, 3));
  assert.notEqual(mix(7, 5, 3), mix(7, 6, 3));
  assert.notEqual(mix(7, 5, 3), mix(7, 5, 4));
});

// All the branches (eighteen since 3.4.0) awakened side by side on one road, a long wave against them.
const everyone = () => {
  const data = roomForAll(field({ count: 140, interval: 0.2, hp: 3, waves: 1 }));
  const sim = game(BRANCHES.map((b, i) => [b.family, b.key, i % 2 ? 8 : 5]), { data });
  sim.state.barn.hp = sim.state.barn.maxHp = 1e9;
  return sim;
};
function digestOf(sim, seconds) {
  const hash = createHash('sha256');
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    sim.step(DT);
    hash.update(JSON.stringify(sim.drainEvents()));
    if (i % 60 === 0) hash.update(JSON.stringify(sim.state));
  }
  return hash.digest('hex');
}

test('determinism: two runs of the same awakened board play the same events and state', () => {
  assert.equal(digestOf(everyone(), 30), digestOf(everyone(), 30));
});

test('awakened towers change the fight (the table is not decoration)', () => {
  const data = roomForAll(field({ count: 140, interval: 0.2, hp: 3, waves: 1 }));
  data.ABILITIES = {};
  const plain = game(BRANCHES.map((b, i) => [b.family, b.key, i % 2 ? 8 : 5]), { data }), on = everyone();
  plain.state.barn.hp = plain.state.barn.maxHp = 1e9;
  const first = digestOf(on, 30), second = digestOf(plain, 30);
  assert.notEqual(first, second);
});

test('save and restore: an awakened tower keeps its ability and goes on firing; two loads replay alike', () => {
  const sim = everyone();
  ticks(sim, Math.round(12 / DT));
  const save = sim.save(), data = roomForAll(field({ count: 140, interval: 0.2, hp: 3, waves: 1 }));
  // The save has no field for it: the stars alone make the tier.
  const savedTower = save.checkpoints.wave.towers[0];
  assert.ok(!Object.keys(savedTower).some(k => /abilit|awaken/i.test(k)));
  const load = () => createSim({ data, save: JSON.parse(JSON.stringify(save)), manualUpgrade: true });
  const a = load(), b = load();
  for (const sim of [a, b]) {
    if (sim.state.phase === 'chapterIntro') sim.cmd({ type: 'skipIntro' });
    ticks(sim, 2);
    sim.state.barn.hp = sim.state.barn.maxHp = 1e9;
  }

  for (const [i, t] of BRANCHES.entries()) assert.equal(abilityOf(a, i)?.tier, awakenTier(i % 2 ? 8 : 5), t.id + ' after the load');
  assert.equal(digestOf(a, 70), digestOf(b, 70));
  const seen = [];
  const c = load();
  if (c.state.phase === 'chapterIntro') c.cmd({ type: 'skipIntro' });
  c.state.barn.hp = c.state.barn.maxHp = 1e9;
  for (let i = 0; i < Math.round(70 / DT); i += 30) { for (let k = 0; k < 30; k++) c.step(DT); seen.push(...c.drainEvents()); }
  const ids = new Set(seen.filter(e => e.type === 'ability').map(e => e.id));
  assert.ok(ids.size >= 3, 'abilities keep firing after a load: ' + [...ids].join(','));
});

test('a restore clears the counters and the fields; a new wave starts them again', () => {
  // A sniper (a dart counter in its memory) and a mortar (embers on the ground) against a long line of mice.
  const sim = game([['sling', 'A', 5], ['cannon', 'A', 5]]);
  const seen = [];
  for (let i = 0; i < Math.round(30 / DT); i += 30) { ticks(sim, 30); seen.push(...sim.drainEvents()); }
  const [sniper] = sim.state.towers;
  assert.notEqual(memoryOf.get(sniper).ab, null, 'the sniper has counted darts by now');
  assert.ok(cues(seen, 'ember').length > 0, 'the mortar has set the ground alight');
  // Lose the wave and go back: nothing of the lost attempt's counters survives into the restored towers.
  sim.state.barn.hp = 0;
  ticks(sim, 1);
  assert.equal(sim.state.phase, 'lost');
  assert.deepEqual(sim.cmd({ type: 'retry', from: 'wave' }), { ok: true });
  assert.equal(sim.state.projectiles.length, 0);
  assert.equal(sim.state.towers.length, 2);
  for (const t of sim.state.towers) assert.equal(memoryOf.get(t).ab, null, 'the counters of a restored tower start empty');
  // The ground fields are the sim's private list: resetAbilities (a wave start and every restore) empties it.
  const c = { fields: [{ kind: 'ember' }, { kind: 'ice' }], s: { towers: [] } };
  resetAbilities(c);
  assert.equal(c.fields.length, 0);
  // The next wave counts again from zero.
  for (let i = 0; i < Math.round(40 / DT) && memoryOf.get(sim.state.towers[0]).ab === null; i++) {
    if (sim.state.wave.canCall && !sim.state.wave.running.length) sim.cmd({ type: 'callWave' });
    sim.step(DT);
  }
  assert.notEqual(memoryOf.get(sim.state.towers[0]).ab, null, 'a new wave starts the sniper counting again');
});

test('the star roll that awakens a tower says so on its receipt', () => {
  const data = field();
  const save = createSim({ data, seed: 11 }).save(), cp = save.checkpoints.wave, id = cp.nextId++;
  cp.plots[0].towerId = id;
  cp.towers.push({ id, plotId: 'P0', type: 'cannon', level: 5, branch: 'A', branchId: 'mortar', stars: 0, levelRoll: { result: 'refund', jackpot: false },
    starUps: neutral(4), overdrive: 0, buildT: 20, invested: 2004, dmgDealt: 0, kills: 0, targetMode: 'first', cooldown: 0, pulses: 0, chapterDamage: 0 });
  cp.money = 100000;
  const sim = createSim({ data, save, manualUpgrade: true });
  if (sim.state.phase === 'chapterIntro') sim.cmd({ type: 'skipIntro' });
  const [p] = sim.state.plots;
  Object.assign(sim.state.hero, { x: p.padX, z: p.padZ });
  ticks(sim, Math.ceil(PAD.dwell / DT));
  sim.drainEvents();
  assert.deepEqual(sim.cmd({ type: 'upgrade', plotId: 'P0' }), { ok: true });
  const roll = sim.drainEvents().find(e => e.type === 'starRoll');
  assert.equal(roll.star, 5);
  assert.deepEqual([roll.awaken.tier, roll.awaken.id, roll.awaken.name], [1, 'ember', ABILITIES.mortar.name]);
  assert.equal(roll.awaken.text, ABILITIES.mortar.text[0]);
  // The receipt is part of a save: it must pass validation.
  createSim({ data, save: sim.save(), manualUpgrade: true });
  // ★6, ★7 awaken nothing; ★8 awakens the second tier.
  const awakens = [];
  for (let n = 6; n <= 8; n++) {
    sim.cmd({ type: 'upgrade', plotId: 'P0' });
    awakens.push(sim.drainEvents().find(e => e.type === 'starRoll').awaken?.tier);
  }
  assert.deepEqual(awakens, [undefined, undefined, 2]);
});

test('the duel tool can set the stars, switch the abilities off and log their cues', async () => {
  const { duel } = await import('../tools/tower-duel.mjs');
  const logs = { on: [], off: [], four: [] };
  const on = duel('elite', 'sling', 5, 'A', 20, null, { stars: 5, log: logs.on }), off = duel('elite', 'sling', 5, 'A', 20, null, { stars: 5, off: true, log: logs.off });
  assert.ok(on.dps > off.dps * 1.1, 'the sniper at ★5 out-damages the same tower without its ability');
  assert.ok(logs.on.length > 0 && logs.on.every(e => e.id === 'vital'), 'the log holds the sniper\'s vital cues');
  assert.equal(logs.off.length, 0, 'switched off: no cue');
  const four = duel('elite', 'sling', 5, 'A', 20, null, { stars: 4, log: logs.four }), fourOff = duel('elite', 'sling', 5, 'A', 20, null, { stars: 4, off: true });
  assert.equal(four.dps, fourOff.dps, '★4 has no ability to switch off');
  assert.equal(logs.four.length, 0, '★4: no cue');
});

test('the duel report can see the second tier: burst, prism, lens and hornet gain more at ★8 than at ★5 in their rows', async () => {
  // The rows of 3.1.5's first report ('swarm', 'flock', 'elite') were wiped or too sparse to tell a tier from the next; these are
  // streams the tower does not clear whole, whose bodies die.
  const { AWAKEN_ROWS, awakenRow } = await import('../tools/tower-duel.mjs');
  for (const row of AWAKEN_ROWS.filter(r => /연쇄 가시|무지개 분광|태양 집광|치명 독/.test(r[0]))) {
    const { label, rows } = awakenRow(row, 25, [3, 4, 5]);
    for (const r of rows) {
      assert.ok(r.gain1 > 0.1, label + ' ' + r.name + ': tier I adds ' + Math.round(r.gain1 * 100) + '%');
      assert.ok(r.second > 0.05, label + ' ' + r.name + ': tier II adds ' + Math.round(r.second * 100) + '% over tier I');
    }
  }
});

// 3.4.0 the dandelion's two rows in the duel report: 홀씨 소나기 in a hard flock and among crows, 끈끈 홀씨 as the mortar's damage on the
// crows the seednet holds down. Each tier adds, and the second adds more than the first.
test('the dandelion\'s awakenings pay in their rows: the seed shower and the sticky seeds', async () => {
  const { AWAKEN_ROWS, awakenRow } = await import('../tools/tower-duel.mjs');
  const rows = AWAKEN_ROWS.filter(r => r[1] === 'dandelion');
  assert.deepEqual(rows.map(r => r[2]), ['A', 'B']);
  for (const row of rows) {
    const { label, rows: measured } = awakenRow(row, 25, [3, 4, 5]);
    for (const r of measured) {
      assert.ok(r.gain1 >= 0.1, label + ' ' + r.name + ': tier I adds ' + Math.round(r.gain1 * 100) + '%');
      assert.ok(r.gain2 > r.gain1, label + ' ' + r.name + ': tier II ' + Math.round(r.gain2 * 100) + '% over tier I ' + Math.round(r.gain1 * 100) + '%');
    }
  }
});

// 3.4.0 the scarecrow's two rows (the sniper's damage beside it in a leader's standoff): 짚 분신 takes the first stop of each wave standing
// and lengthens the fooled leader's taunt, 종소리 응원 hastes the sniper the chime woke. Small next to an attacker's awakening (a
// scarecrow's job is the stop it takes, not damage), but each tier adds, and the second adds more than the first.
// v34 balance: the guard band, in place of the attack band (+25-40 / +15-25): tier I at least +5%, tier II at least 3 points over tier I.
// What a guard may add is bounded by the leader cap gate (beside one decoy Lv5 every leader but the frost fox still lands a stop in each
// 30 s, roles.test); one more sheltered tower per tier left both rows under the attack band too (docs/TESTING.md).
// 3.4.0 review: measured over 60 s (the tool's --awaken default). In 25 s one stop more or less in the window decides the number (a
// 4-6 s stop is a fifth of it), so the rows read the phase of the leader's beat more than the ability.
test('the scarecrow\'s awakenings pay in their rows: the straw twin and the bell cheer', async () => {
  const { AWAKEN_ROWS, awakenRow } = await import('../tools/tower-duel.mjs');
  const rows = AWAKEN_ROWS.filter(r => r[1] === 'scarecrow');
  assert.deepEqual(rows.map(r => r[2]), ['A', 'B']);
  for (const row of rows) {
    const { label, rows: measured } = awakenRow(row, 60, [3, 4, 5]);
    for (const r of measured) {
      assert.ok(r.gain1 >= 0.05, label + ' ' + r.name + ': tier I adds ' + Math.round(r.gain1 * 100) + '%');
      assert.ok(r.gain2 >= r.gain1 + 0.03, label + ' ' + r.name + ': tier II ' + Math.round(r.gain2 * 100) + '% over tier I ' + Math.round(r.gain1 * 100) + '%');
    }
  }
});

// 3.4.0: the four rows of the new branches, their texts written from the numbers, and the tray's awakenInfo for them.
test('the dandelion and scarecrow branches have their awakening rows and texts', () => {
  const rows = { fluff: ['seedShower', '홀씨 소나기'], seednet: ['stickySeed', '끈끈 홀씨'], decoy: ['strawTwin', '짚 분신'], chime: ['bellCheer', '종소리 응원'] };
  for (const [branch, [id, name]] of Object.entries(rows)) {
    assert.equal(ABILITIES[branch].id, id);
    assert.equal(ABILITIES[branch].name, name);
    const info = awakenInfo(branch, AWAKEN_AT[0]);
    assert.deepEqual([info.tier, info.name, info.text], [1, name, ABILITIES[branch].text[0]]);
    assert.equal(awakenInfo(branch, AWAKEN_AT[1]).text, ABILITIES[branch].text[1]);
  }
  // v34 balance: both dandelion rows into the band (tower-duel --awaken: fluff +36 % on its flock and crows, seednet +30 %).
  assert.deepEqual([...ABILITIES.fluff.text], ['3번째 홀씨마다 다른 하늘 적 4마리에게 작은 홀씨 (80%)', '2번째 홀씨마다 다른 하늘 적 5마리에게 작은 홀씨 (80%)']);
  assert.deepEqual([...ABILITIES.seednet.text], ['떨어진 새가 2초 더 머물고 30% 더 아파요', '떨어진 새가 2초 더 머물고 55% 더 아파요']);
  // v34 balance: the rows the card texts now carry numbers for (the rapid's most targets, the giant trap's pop, the hornet's bodies).
  assert.deepEqual([...ABILITIES.rapid.text], ['6초마다 사거리 안 적 8마리까지 한 발씩 (2.4배)', '4초마다 사거리 안 적 10마리까지 한 발씩 (3배)']);
  assert.deepEqual([...ABILITIES.flip.text], ['3번째 덫이 커져요 (1.75배) · 보스는 2.5초 뒤집히고 일반 적은 1.2초 기절',
    '2번째 덫이 커져요 (2.05배) · 보스는 2.5초 뒤집히고 일반 적은 1.2초 기절']);
  assert.deepEqual([...ABILITIES.hornet.text], ['독에 녹은 적이 죽으면 3.2m 안 가까운 적 2마리도 4초 녹아요 · 옮은 독은 다시 번지지 않아요',
    '독에 녹은 적이 죽으면 3.6m 안 가까운 적 3마리도 4.5초 녹아요 · 옮은 독은 다시 번지지 않아요']);
  // 3.4.0 review: once a wave, and a longer taunt (the spec's two stops per fall broke the lead's 30 s gate, roles.test).
  assert.deepEqual([...ABILITIES.decoy.text], ['웨이브마다 대장의 첫 공격은 분신이 막아요 · 속은 대장은 6초 동안 더 아파요',
    '웨이브마다 대장의 첫 공격은 분신이 막아요 · 속은 대장은 9초 동안 더 아파요']);
  assert.deepEqual([...ABILITIES.chime.text], ['풍경에 깬 초소가 4초 동안 25% 빨리 쏴요', '풍경에 깬 초소가 5초 동안 50% 빨리 쏴요']);
  // Ability ids stay unique across the whole table (awaken.js and the view key on them).
  const ids = Object.values(ABILITIES).map(row => row.id);
  assert.equal(new Set(ids).size, ids.length);
});
