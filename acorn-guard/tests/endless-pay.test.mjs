// 3.4.0 끝없는 숲 도토리 (owner: "도토리 나오는양이 말도안되게 많이나와 몇억씩나와 120탄넘어가니까"; data/endless-pay.js): an endless kill pays the
// forest's growth in full to endless wave 31 and half of each later wave's growth, a star past ★5 costs ×1.12 in the endless forest (3.4.0: ×1.09), and
// no tower holds more than STAR.saveMax bought stars. 3.4.2: past the knee the forest's animals and leaders also grow more a wave (endlessRise;
// 3.4.3 by ENDLESS_PAY.hpRise's bands: 1.06 over waves 31-64, 1 over 65-80, 1.04 from 81). The story's bounty, health and star prices are as they were.
// 3.6.0: a leader takes that rise to the power ENDLESS_PAY.leaderRise (½), the animals the whole of it (tests/endless-leaders.test.mjs has the rest).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { baseBounty } from '../src/sim/economy.js';
import { endlessGrowth, endlessPay, endlessRise, enemyHp, waveHp } from '../src/sim/enemies.js';
import { omenFx } from '../src/sim/omen.js';
import { COIN, DIFFICULTY, DT, ENDLESS, PAD, STAR, WAVE } from '../src/data/constants.js';
import { ENDLESS_PAY } from '../src/data/endless-pay.js';
import { ENEMIES, TIERS, tierOf } from '../src/data/enemies.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { WAVES } from '../src/data/waves.js';
import { TOWERS, TOWER_ORDER, levelCost } from '../src/data/towers.js';
import { forest } from '../src/sim/_fixtures/forest.js';

const close = (a, b, rel = 1e-9) => assert.ok(Math.abs(a / b - 1) <= rel, `${a} differs from ${b}`);
const ticksFor = seconds => Math.ceil(seconds / DT - 1e-9);
function ticks(sim, count) { for (let i = 0; i < count; i++) assert.equal(sim.step(DT), 1); }
// The sim's private context (createSim's practice hook), for the pricing functions that take it.
function context(options) {
  let c = null;
  createSim({ seed: 1, practice: true, ...options }, ctx => { c = ctx; });
  return c;
}
const at = k => ENDLESS.offset + k; // endless wave k as a global wave index

test('3.4.0 endlessPay is endlessGrowth to endless wave 31 exactly, then half of each further wave\'s growth', () => {
  // 3.6.0's leader marks, milestones and endless keystones have their own rows (tests/endless-hunt.test.mjs pins them).
  const { mark, milestone, keystoneFrom, ...pay } = ENDLESS_PAY;
  assert.deepEqual(pay, { knee: 30, follow: 0.5, starPrice: 1.12, hpRise: [[31, 1.06], [65, 1], [81, 1.04]], leaderRise: 0.5, leaderHeal: 0.04, bearBite: 50 });
  assert.ok(Object.isFrozen(ENDLESS_PAY) && Object.isFrozen(ENDLESS_PAY.hpRise) && ENDLESS_PAY.hpRise.every(Object.isFrozen));
  // w = k-1 = 0..30 (and the waves before the forest's first, clamped to 0): the very same number.
  for (let wave = ENDLESS.offset - 3; wave <= at(31); wave++) assert.equal(endlessPay(wave), endlessGrowth(wave), `wave ${wave}`);
  for (let k = 32; k <= 401; k++) assert.ok(endlessPay(at(k)) < endlessGrowth(at(k)), `k${k}`);
  // At endless wave 120 (w 119) a kill pays 1.06^(30+44.5): the forest has grown 1.06^44.5 (about 13.4) times more than the pay.
  close(endlessGrowth(at(120)) / endlessPay(at(120)), WAVE.growth ** 44.5);
  assert.ok(Math.abs(endlessGrowth(at(120)) / endlessPay(at(120)) - 13.37) < 0.01);
  close(endlessPay(at(120)), WAVE.growth ** 74.5);
  // The exponent stops where the growth does (w 400).
  assert.equal(endlessPay(at(401)), endlessPay(at(600)));
  close(endlessPay(at(401)), WAVE.growth ** (30 + 0.5 * 370));
});

test('3.4.0 an endless kill\'s bounty follows endlessPay while every animal\'s and leader\'s health keep the full growth (and 3.4.2\'s rise, a leader 3.6.0\'s half of it)', () => {
  const c = context({ mode: 'endless' });
  for (const type of ['mouse', 'ant', 'beetle']) {
    const bounty = k => baseBounty(c, type, at(k), false, 1);
    close(bounty(31) / bounty(1), WAVE.growth ** 30);
    close(bounty(131) / bounty(31), WAVE.growth ** 50);
    close(bounty(120) / bounty(1), endlessPay(at(120)));
  }
  // A leader is paid the same way; its health keeps the forest's whole growth. 3.6.0: of 3.4.3's rise past wave 30 (1.06^34 · 1.04^51 by wave 131, ×53.6)
  // a leader takes the square root (ENDLESS_PAY.leaderRise ½: ×7.3), so this pin moved from 1.06^34 · 1.04^51 to its square root; waves 1-30 are as they were.
  const boss = ENDLESS.bosses[0];
  close(baseBounty(c, boss, at(131), false, 1) / baseBounty(c, boss, at(1), false, 1), WAVE.growth ** (30 + 0.5 * 100));
  const hp = k => enemyHp(c, boss, 'N', at(k), false, null);
  close(hp(131) / hp(1), WAVE.growth ** 130 * (1.06 ** 34 * 1.04 ** 51) ** ENDLESS_PAY.leaderRise);
  assert.equal(ENDLESS_PAY.leaderRise, 0.5);
  close(hp(30) / hp(1), WAVE.growth ** 29);
});

test('3.4.3 endlessRise: 1 to endless wave 30, then 1.06 a wave to 64, 1 to 80 and 1.04 from 81; endless waves 1-30 and every story wave keep their health', () => {
  for (let k = -3; k <= 30; k++) assert.equal(endlessRise(at(k)), 1, `k${k}`);
  assert.equal(endlessRise(at(31)), 1.06);
  close(endlessRise(at(64)), 1.06 ** 34);
  for (let k = 65; k <= 80; k++) assert.equal(endlessRise(at(k)), endlessRise(at(64)), `k${k}`);
  close(endlessRise(at(81)), 1.06 ** 34 * 1.04);
  close(endlessRise(at(100)), 1.06 ** 34 * 1.04 ** 20);
  // Against 3.4.2's single 1.04 from wave 31: ×1.84 at wave 65 (×7.25 against ×3.95), and 1.02 times from wave 80 on.
  assert.ok(Math.abs(endlessRise(at(65)) - 7.251) < 0.001 && Math.abs(endlessRise(at(65)) / 1.04 ** 35 - 1.8375) < 0.0001);
  for (const k of [80, 100, 200, 430]) close(endlessRise(at(k)) / 1.04 ** (k - 30), 1.06 ** 34 / 1.04 ** 50);
  assert.equal(endlessRise(at(431)), endlessRise(at(600)));
  close(endlessRise(at(430)), 1.06 ** 34 * 1.04 ** 350);
  const c = context({ mode: 'endless' });
  // The animals' wave health: growth × rise inside the cap, the 3.4.1 number up to k30.
  for (let k = 1; k <= 30; k++) close(waveHp(c, at(k), null), WAVE.growth ** (k + ENDLESS.hpOffset) * c.data.TUNING.chapterHpMul[c.s.chapter - 1] * DIFFICULTY[c.s.difficulty].hp);
  close(waveHp(c, at(80), null) / waveHp(c, at(30), null), WAVE.growth ** 50 * 1.06 ** 34);
  close(waveHp(c, at(100), null) / waveHp(c, at(80), null), WAVE.growth ** 20 * 1.04 ** 20);
  assert.equal(waveHp(c, at(300), null), ENDLESS.maxMultiplier * DIFFICULTY[c.s.difficulty].hp, 'the cap still holds');
  // The story never reads it.
  const story = context({});
  for (let w = 1; w <= 9; w++) close(waveHp(story, w, null), WAVE.growth ** (w - 1) * story.data.TUNING.chapterHpMul[story.s.chapter - 1] * DIFFICULTY[story.s.difficulty].hp);
});

test('3.4.0 the story\'s bounty is the 3.3.0 bounty: the linear rise, the stage\'s coin scale and its omen, no growth term', () => {
  const c = context({});
  const types = Object.keys(ENEMIES);
  let first = 1, checked = 0;
  for (let stage = 1; stage <= CHAPTERS.length; stage++) {
    c.s.chapter = stage;
    const waves = WAVES[stage - 1].map((_, i) => first + i);
    first += WAVES[stage - 1].length;
    for (const wave of [waves[0], waves.at(-1), waves[2] ?? waves[0], 250]) {
      for (let i = stage % 3; i < types.length; i += 3) {
        const type = types[i], a = ENEMIES[type];
        for (const elite of [false, true]) {
          const tier = tierOf(type, stage);
          // economy.baseBounty as 3.3.0 wrote it for the story.
          const want = a.coin * TIERS[tier].coin * (1 + COIN.growth * Math.min(wave - 1, ENDLESS.maxRewardIndex)) *
            DIFFICULTY[c.s.difficulty].coin * c.data.TUNING.coinMul[stage - 1] * 1.12 * (elite ? WAVE.eliteCoin : 1) *
            (a.boss ? 1 : omenFx(c, wave)?.coin ?? 1);
          assert.equal(baseBounty(c, type, wave, elite, 1.12), want, `stage ${stage} wave ${wave} ${type}${elite ? ' elite' : ''}`);
          checked++;
        }
      }
    }
  }
  assert.ok(checked > 500, `${checked} kills priced`);
});

// Two straight roads past ten plots, every family unlocked (as tests/stars.test.mjs builds them). A station is [family, level, branch, stars];
// the towers stand on a real checkpoint, so they come back through the restore path a player's towers take.
function field() {
  const data = structuredClone(forest);
  data.MAP.heroStart = [-32, -2];
  data.MAP.paths = ['N', 'E'].map((id, i) => ({ id, chapter: 1, air: false, points: [[-40, -12 + 24 * i], [55, -12 + 24 * i]] }));
  data.MAP.plots = Array.from({ length: 10 }, (_, i) => ({ id: 'P' + i, chapter: 1, x: i * 5, z: -8, pad: [i * 5, -5.8] }));
  Object.assign(data.CHAPTERS[0], { newPaths: ['N', 'E'], unlock: TOWER_ORDER, countdown: 1000, startMoney: 30000 });
  data.WAVES = [[{ groups: [{ enemy: 'snail', path: 'N', count: 1, delay: 0, interval: 1, elite: false }] }]];
  Object.assign(data.TUNING, { chapterHpMul: [1], bossHpMul: [1], speedMul: [0], xpBase: 1e8 });
  return data;
}
const roll = i => ({ result: ['dmg', 'rate', 'range', 'crit'][i % 4], jackpot: false });
function game(mode, stations) {
  const data = field(), save = createSim({ data, seed: 11, mode }).save(), cp = save.checkpoints.wave;
  for (const [i, [type, level, branch, stars]] of stations.entries()) {
    const p = cp.plots[i], id = cp.nextId++;
    p.towerId = id;
    const invested = Array.from({ length: level }, (_, n) => levelCost(type, n + 1)).reduce((a, b) => a + b);
    cp.towers.push({ id, plotId: p.id, type, level, branch, branchId: TOWERS[type].branches[branch].id, stars: 0,
      starUps: Array.from({ length: stars }, (_, n) => roll(n)), overdrive: 0, buildT: 20, invested, dmgDealt: 0, kills: 0,
      targetMode: 'first', cooldown: 0, pulses: 0, chapterDamage: 0 });
  }
  const sim = createSim({ data, save, manualUpgrade: true });
  if (sim.state.phase === 'chapterIntro') sim.cmd({ type: 'skipIntro' });
  return sim;
}
function visit(sim, i) {
  const p = sim.state.plots[i];
  Object.assign(sim.state.hero, { x: p.padX, z: p.padZ });
  ticks(sim, ticksFor(PAD.dwell));
  assert.equal(sim.state.hero.padPlotId, p.id);
  return p.id;
}

test('3.4.2 a star past ★5 costs ×ENDLESS_PAY.starPrice (1.12) a star in the endless forest; the story keeps ×1.25', () => {
  const fifth = family => Math.round(levelCost(family, 5) * STAR.priceMul[STAR.max - 1]);
  for (const family of ['sling', 'cannon', 'mirror']) {
    const stations = [[family, 5, 'A', 5], [family, 5, 'A', 7], [family, 5, 'A', 4]];
    const endless = game('endless', stations), story = game('story', stations);
    assert.equal(endless.state.mode, 'endless');
    const [six, eight, five] = endless.state.towers.map(t => endless.towerInfo(t.id));
    assert.equal(five.starCost, fifth(family), 'the fifth star is priced as before');
    assert.equal(six.starCost, Math.round(fifth(family) * ENDLESS_PAY.starPrice));
    let cost = fifth(family);
    for (let i = 0; i < 3; i++) cost = Math.round(cost * ENDLESS_PAY.starPrice);
    assert.equal(eight.starCost, cost);
    // 3.4.3's story step past ★10 (STAR.latePrice) never reaches the forest: ★13 is still eight ×1.12 steps past the fifth.
    const far = game('endless', [[family, 5, 'A', 12]]);
    let thirteen = fifth(family);
    for (let i = 0; i < 8; i++) thirteen = Math.round(thirteen * ENDLESS_PAY.starPrice);
    assert.equal(far.towerInfo(far.state.towers[0].id).starCost, thirteen, 'endless ★13');
    assert.deepEqual([six.starMax, eight.starMax, five.starMax], [null, null, null]);
    const [storySix] = story.state.towers.map(t => story.towerInfo(t.id));
    assert.equal(storySix.starCost, Math.round(fifth(family) * STAR.laterPrice));
    assert.equal(STAR.laterPrice, 1.25);
    // The button buys the sixth endless star at that price.
    const s = endless.state, t = s.towers[0], plotId = visit(endless, 0), money = s.money;
    endless.drainEvents();
    assert.deepEqual(endless.cmd({ type: 'upgrade', plotId }), { ok: true });
    const receipt = endless.drainEvents().find(e => e.type === 'starRoll');
    assert.deepEqual([receipt.cost, t.starUps.length, s.money], [six.starCost, 6, money - six.starCost + receipt.refund]);
  }
});

test('3.4.0 a tower stops at STAR.saveMax stars: no price, 최고 in the panel, the button refused, and the save loads again', () => {
  for (const mode of ['endless', 'story']) {
    const sim = game(mode, [['sling', 5, 'A', STAR.saveMax], ['sling', 5, 'B', STAR.saveMax - 1]]), s = sim.state;
    const [full, below] = s.towers;
    const info = sim.towerInfo(full.id);
    assert.deepEqual([info.starLevel, info.starMax, info.starCost, info.starDue], [STAR.saveMax, STAR.saveMax, null, null], mode);
    assert.deepEqual([sim.towerTag(full.id).starMax, sim.towerTag(full.id).starCost], [STAR.saveMax, null]);
    const under = sim.towerInfo(below.id);
    assert.equal(under.starMax, null);
    assert.ok(under.starCost > 0);
    // However many acorns there are, the capped tower takes none (the button and the pad both).
    s.money = 1e12;
    const plotId = visit(sim, 0);
    sim.drainEvents();
    assert.deepEqual(sim.cmd({ type: 'upgrade', plotId }), { ok: false, reason: 'maxed' });
    assert.deepEqual([full.starUps.length, s.money, s.plots[0].paid], [STAR.saveMax, 1e12, 0]);
    assert.ok(!sim.drainEvents().some(e => e.type === 'starRoll' || e.type === 'pay'));
    // A wave's checkpoint carries the capped tower, and the save loads (checkpoint.js takes at most STAR.saveMax stars).
    Object.assign(s.hero, { x: -32, z: -2 });
    ticks(sim, 1);
    if (mode === 'endless' && s.phase === 'build') sim.cmd({ type: 'ready' });
    else sim.cmd({ type: 'callWave' });
    ticks(sim, 2);
    assert.equal(s.phase, 'wave', mode);
    const back = createSim({ data: field(), save: JSON.parse(JSON.stringify(sim.save())), manualUpgrade: true });
    const loaded = back.state.towers.find(t => t.plotId === full.plotId);
    assert.equal(loaded.starUps.length, STAR.saveMax);
    assert.deepEqual([back.towerInfo(loaded.id).starMax, back.towerInfo(loaded.id).starCost], [STAR.saveMax, null]);
    assert.deepEqual(back.towerInfo(loaded.id).starBonus, sim.towerInfo(full.id).starBonus);
  }
});
