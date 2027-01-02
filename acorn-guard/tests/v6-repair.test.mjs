// 6.0.0 what the three players found in round 1, kept cured (docs/V6.md section 17): the star's percent, the 큰 별, a loaded run's forms, the gift in parts,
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

const DT = 1 / 60, { bigStars, giftSpread, lateStars } = V6.curve, [L, R] = [1.14, 1.06];
const rich = (stage, seed = 3) => { const sim = practiceSim(stage, { seed, skill: 'good' }); sim.cmd({ type: 'skipIntro' }); sim.state.money = 1e9; sim.step(DT); sim.drainEvents(); return sim; };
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
      const info = sim.towerInfo(t.id), before = info.dps, big = info.bigStar;
      assert.ok(info.starCost > last, `${family} ★${info.starLevel + 1}: ${info.starCost} after ${last}`); last = info.starCost;
      assert.deepEqual(star(sim, t, big ? 'B' : null), { ok: true });
      const roll = t.starUps.at(-1), after = sim.towerInfo(t.id), grown = after.dps / before;
      if (Number.isFinite(grown)) assert.ok(grown > info.starGain - 0.011 && (big || !['range', 'refund'].includes(roll.result) || grown < info.starGain + 0.011), `${family} ★${after.starLevel}: says ${info.starGain}, gives ${grown}`);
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
