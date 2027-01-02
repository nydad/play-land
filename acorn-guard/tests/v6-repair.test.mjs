// 6.0.0 what the three players found in round 1, kept cured (docs/V6.md section 16): the star's percent, the 큰 별, a loaded run's forms, the gift in parts,
// one stagger at a time, a shell's share, the leader's friends and the lost stage's swap.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { practiceSim } from '../src/game/practice.js';
import { MAP } from '../src/data/map.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TOWERS, TOWER_ORDER } from '../src/data/towers.js';
import { V6, tablesOf } from '../src/data/v6/index.js';
import { CAMPAIGNS } from '../src/data/campaigns.js';
import { lossSwap } from '../src/ui/loss.js';
import * as V6fn from '../src/data/v6/index.js';
import { chapterBrief } from '../src/ui/briefing.js';

const DT = 1 / 60, { bigStars, giftSpread, lateStars } = V6.curve, [L, R] = [1.14, 1.06];
// (The practice board is bought with what the waves before pay, so it is pinned to 6.0.0's own waves: a new animal in them rolls other stars.)
const rich = (stage, seed = 3) => { const sim = practiceSim(stage, { seed, skill: 'good', data: { V6: { ...V6, wild: undefined } } }); sim.cmd({ type: 'skipIntro' }); sim.state.money = 1e9; sim.step(DT); sim.drainEvents(); return sim; };
// (He stands beside the tower for it: the sheet is open.)
const star = (sim, t, choice = null) => { const s = sim.state, q = s.plots.find(p => p.id === t.plotId), dx = q.padX - q.x, dz = q.padZ - q.z, d = Math.hypot(dx, dz);
  Object.assign(s.hero, { x: q.x + dx / d * 1.5, z: q.z + dz / d * 1.5 }); sim.setMove(0, 0); for (let i = 0; i < 40 && s.hero.padPlotId !== q.id; i++) sim.step(DT);
  s.money = 1e9; const ok = sim.cmd(choice ? { type: 'branch', plotId: t.plotId, branch: choice } : { type: 'upgrade', plotId: t.plotId }); sim.step(DT); if (!ok.ok) throw Error(ok.reason); return ok; };

test('6.0.0 a star\'s button tells the truth: the percent is the damage the star adds whatever the reel says, and no star is cheaper than the one before', () => {
  for (const family of ['cannon', 'sling', 'hive', 'mirror']) {
    const sim = rich(8), t = sim.state.towers.find(o => o.type === family);
    assert.ok(t && t.level === 5, family);
    let last = 0;
    for (let i = 0; i < 9; i++) {
      const info = sim.towerInfo(t.id), before = info.dps, big = info.bigStar, luck = t.stars;
      assert.ok(info.starCost > last, `${family} ★${info.starLevel + 1}: ${info.starCost} after ${last}`); last = info.starCost;
      assert.deepEqual(star(sim, t, big ? 'B' : null), { ok: true });
      const roll = t.starUps.at(-1), after = sim.towerInfo(t.id), grown = after.dps / before;
      // (A lucky star (LUCK.starDamage) is a present on top. An awakening star brings its awakening on top, which the button names. A wider shell scatters its shards wider: the panel's number is for ONE body, and there it gains a little less.)
      if (Number.isFinite(grown)) assert.ok(grown > info.starGain - (roll.result === 'blastRadius' ? 0.1 : 0.011) && (big || t.stars > luck || V6.awaken.at.includes(after.starLevel) || !['range', 'refund'].includes(roll.result) || grown < info.starGain + 0.011), `${family} ★${after.starLevel}: says ${info.starGain}, gives ${grown}`);
      const n = after.starLevel; assert.ok(Math.abs(info.starGain - (n >= lateStars.from ? L : R)) < 0.011, `${family} ★${n} ${info.starGain}`);
    }
  }
});

test('6.0.0 큰 별: two results to choose from, one tap, never by reel; a save keeps it and a hand on the plain button takes the first', () => {
  for (const family of TOWER_ORDER) {
    const sim = rich(8, 5), t = sim.state.towers.find(o => o.type === family);
    if (!t || t.level < 5) continue;
    while (t.starUps.length < 6) assert.deepEqual(star(sim, t), { ok: true });
    for (const [n, choice] of [[7, 'B'], [10, null]]) {
      while (t.starUps.length < n - 1) star(sim, t);
      const offer = sim.towerInfo(t.id).bigStar;
      assert.equal(offer.length, 2, family + ' ★' + n); assert.notEqual(offer[0].star, offer[1].star);
      for (const o of offer) assert.ok(o.cost === sim.towerInfo(t.id).starCost && o.after !== o.before, `${family} ★${n} ${o.star}: ${o.before} ${o.after}`);
      const spent = t.invested;
      assert.deepEqual(star(sim, t, choice), { ok: true });
      assert.deepEqual([t.starUps.length, t.starUps.at(-1).result, t.starUps.at(-1).jackpot], [n, offer[choice === 'B' ? 1 : 0].star, true]);
      assert.equal(t.invested - spent, offer[0].cost, 'a chosen star is paid in full');
      assert.equal(sim.towerInfo(t.id).bigStar, null, 'the next star turns the reel again');
    }
  }
  assert.deepEqual(Object.keys(bigStars.at), ['7', '10']);
  const old = practiceSim(8, { seed: 5, skill: 'good', v6: false }), t = old.state.towers.find(o => o.level === 5);
  old.cmd({ type: 'skipIntro' }); while (t.starUps.length < 6) star(old, t);
  assert.ok(!old.towerInfo(t.id).bigStar, 'an old run has none');
});

test('6.0.0 a loaded run does not announce the forms its board already has: one card, one form at most', () => {
  const sim = rich(8, 11), s = sim.state, forms = V6.combine.forms, owned = [];
  for (const [card, f] of Object.entries(forms)) { const t = s.towers.find(o => o.type === f.family && o.level === 5); if (t) { while (t.starUps.length < 5) star(sim, t); owned.push({ id: card, stacks: 1 }); } }
  assert.ok(owned.length >= 4);
  const save = JSON.parse(JSON.stringify(sim.save()));
  for (const cp of Object.values(save.checkpoints)) if (cp) cp.perks.owned = owned.slice(0, 5);
  const next = createSim({ save }); next.cmd({ type: 'skipIntro' });
  let made = 0;
  for (let i = 0; i < 300; i++) { if (next.state.phase === 'perk') next.cmd({ type: 'pickPerk', offerId: next.state.perks.offer.id, index: 0 }); next.step(DT); made += next.drainEvents().filter(e => e.type === 'formMade').length; }
  assert.ok(made <= 1, 'announced ' + made);
});

test('6.0.0 the stage\'s gift comes in parts that add up to it', () => {
  assert.ok(Math.abs(giftSpread.reduce((a, b) => a + b, 0) - 1) < 1e-9 && giftSpread[0] < 0.5);
  for (const campaign of ['winter', 'spring']) { const laid = tablesOf(V6, campaign, CAMPAIGNS[campaign].data); assert.ok(laid.CHAPTERS.slice(1).every(ch => ch.gift > 0), campaign); }
});

// One road past one site, `groups` on it.
function field(groups, towers = [], v6 = {}) {
  const road = { id: 'N', chapter: 1, air: false, points: [[-16, -25], [20, -25]] }, wave = { groups: groups.map(g => ({ path: 'N', delay: 0, interval: 0.02, elite: false, ...g })) };
  const data = { jackpots: false, MAP: { ...MAP, heroStart: [0, -19.5], plots: [{ id: 'Q', chapter: 1, x: 0, z: -22, pad: [0, -19.75] }], paths: [road] }, WAVES: [[wave, wave]],
    CHAPTERS: [{ ...CHAPTERS[0], unlock: [...TOWER_ORDER], startMoney: 1e7, newPaths: ['N'] }], V6: { overlay: { winter: {}, spring: {} }, ...v6 } };
  const sim = createSim({ seed: 5, manualUpgrade: true, data }), s = sim.state, seen = [];
  const run = seconds => { for (let i = 0; i < seconds / DT; i++) { sim.step(DT); seen.push(...sim.drainEvents()); s.barn.hp = s.barn.maxHp; } };
  sim.cmd({ type: 'skipIntro' });
  for (const [family, branch, top = 5] of towers) {
    s.money = 1e9; const p = s.plots[0]; Object.assign(s.hero, { x: p.padX, z: p.padZ }); sim.setMove(0, 0); run(0.6);
    sim.cmd({ type: 'build', plotId: 'Q', family });
    for (let l = 2; l <= top; l++) { run(DT); sim.cmd(l === 4 ? { type: 'branch', plotId: 'Q', branch } : { type: 'upgrade', plotId: 'Q' }); }
  }
  Object.assign(s.hero, { x: 0, z: 9 }); sim.setMove(0, 0); sim.cmd({ type: 'ready' });
  return { sim, s, seen, run };
}

test('6.0.0 a shell spends itself on the first bodies it meets: the rest of a packed horde takes a share', () => {
  const felled = shell => { const g = field([{ enemy: 'snail', count: 40 }], [['cannon', 'A']], { match: { ...V6.match, shell } }); g.run(12); return g.seen.filter(e => e.type === 'hit' && e.dtype === 'blast').reduce((n, e) => n + e.dmg, 0); };
  const all = felled(null), share = felled(V6.match.shell);
  assert.ok(share < all * 0.85 && share > all * V6.match.shell.rest, `${share} of ${all}`);
});

test('6.0.0 no leader is taken through two lines by one blow: each quarter is its own daze, and its friends come until it falls', () => {
  const g = field([{ enemy: 'boar', count: 1 }], [['sling', 'A']]);
  let most = 0, n = 0, last = null;
  for (let i = 0; i < 90 && g.s.enemies.length + g.s.wave.running.length; i++) {
    const at = g.seen.length; g.run(0.5);
    const boss = g.s.enemies.find(e => e.boss), dazes = g.seen.slice(at).filter(e => e.type === 'bossStagger');
    most = Math.max(most, dazes.length); n += dazes.length;
    for (const d of dazes) { assert.equal(d.n, n); if (last !== null) assert.ok(g.s.t - last > V6.stagger.time + V6.stagger.gap - 1); last = g.s.t; }
    if (!boss && g.s.t > 5) break;
  }
  assert.ok(most <= 1 && n >= 1, `${most} ${n}`);
  const calls = g.seen.filter(e => e.type === 'escortCall');
  assert.ok(calls.length >= 1 && calls.length <= V6.threat.escort.most && calls.every(e => e.enemy === 'boar' && e.count > 0));
  assert.ok(!g.seen.some(e => e.type === 'hit' && !(e.dmg > 0)), 'a blow the line holds back shows no zero');
});

test('6.0.0 a lost stage names a swap only on a full board, of a tower near the barn that could not answer what came in', () => {
  const sim = rich(12), s = sim.state, leaks = new Map([['crow', { count: 30, bite: 60, left: null, horde: 0 }]]), full = s.plots.filter(p => p.open).every(p => p.towerId);
  const swap = lossSwap(leaks, s);
  if (full) { assert.ok(swap && TOWERS[swap.to] && swap.from !== swap.to && s.towers.some(t => t.plotId === swap.plotId && t.type === swap.from)); }
  assert.equal(lossSwap(leaks, { ...s, mode: 'endless' }), null);
  assert.equal(lossSwap(new Map(), s), null);
});

test('6.0.0 the leader falls and its wave goes over: every small body left is stunned, nearest first, once', () => {
  const g = field([{ enemy: 'boar', count: 1 }, { enemy: 'mouse', count: 30, delay: 1 }]), { rout: time } = V6.threat;
  g.run(4);
  const boss = g.s.enemies.find(e => e.boss); assert.ok(boss && g.s.enemies.length > 10);
  // (No tower here: the hero's own pinecones finish it.)
  boss.hp = 0.01; boss.maxHp = Math.min(boss.maxHp, 0.01); Object.assign(g.s.hero, { x: boss.x + 2, z: boss.z + 2 });
  for (let i = 0; i < 20 && !g.seen.some(e => e.type === 'rout'); i++) g.run(0.2);
  const calls = g.seen.filter(e => e.type === 'rout'); assert.equal(calls.length, 1);
  const [e] = calls; assert.ok(e.enemy === 'boar' && e.n === e.ids.length && e.n > 5);
  const down = e.ids.map(id => g.s.enemies.find(o => o.id === id)).filter(Boolean);
  assert.ok(down.length && down.every(o => o.stunned > time - 0.5), 'they lie for a while');
});

test('6.0.0 the third tower of a family costs more, for itself and for its levels, the fourth more again; the first two keep their price, in whatever order they are bought', () => {
  const sim = rich(8), { same } = V6.curve, all = id => sim.state.towers.filter(t => t.type === id).length, { priceOf, alikeOf } = V6fn;
  for (const [n, k] of [[0, 1], [2, 1], [3, 1 + same.step], [5, 1 + 3 * same.step], [99, same.max]]) assert.ok(Math.abs(alikeOf(V6, n) - k) < 1e-9);
  const family = TOWER_ORDER.find(f => all(f) > same.from), t = sim.state.towers.find(o => o.type === family && o.level < 5);
  assert.ok(family, 'the practice board has a crowd of one family');
  const own = sim.state.towers.filter(o => o.type === family).sort((a, b) => a.id - b.id), place = o => 1 + own.indexOf(o);
  if (t) assert.equal(sim.towerInfo(t.id).nextCost, priceOf(V6, family, t.level + 1, 0, place(t)));
  own.forEach((o, i) => assert.equal(sim.priceOf(family, 5, o.id), priceOf(V6, family, 5, 0, i + 1)));
  assert.equal(sim.priceOf(family, 1), priceOf(V6, family, 1, sim.state.towers.length, own.length + 1));
  // Six, bought side by side or two to the top first: each costs by its own place, so the sum is one.
  const climb = (from, to, n) => { let sum = 0; for (let l = from; l <= to; l++) sum += priceOf(V6, 'cannon', l, 0, n); return sum; };
  const wide = [1, 2, 3, 4, 5, 6].reduce((n, k) => n + climb(2, 3, k), 0) + [1, 2, 3, 4, 5, 6].reduce((n, k) => n + climb(4, 5, k), 0), tall = [1, 2, 3, 4, 5, 6].reduce((n, k) => n + climb(2, 5, k), 0);
  assert.equal(wide, tall);
  assert.equal(alikeOf(null, 9), 1);
});

test('6.0.0 the stage card: three faces a road at most (two from stage 6), one line on its shape, and an old run keeps the whole list', () => {
  const at = (chapter, v6) => chapterBrief({ mode: 'story', chapter, run: { campaign: 'winter', v6 }, towers: [], plots: [] });
  for (const chapter of [3, 5, 8, 12, 20]) {
    const now = at(chapter, true), before = at(chapter, undefined), most = chapter < 6 ? 3 : 2;
    for (const r of now.roads) assert.ok(r.animals.length <= Math.max(most, 4) && r.animals.filter(a => !a.isNew).length <= 4, `${chapter} ${r.id} ${r.animals.length}`);
    assert.ok(before.roads.reduce((n, r) => n + r.animals.length, 0) >= now.roads.reduce((n, r) => n + r.animals.length, 0));
    assert.equal(before.shape, null); assert.equal(!!now.shape, chapter >= 6);
  }
});
