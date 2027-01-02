// 6.0.0 the late stages (data/v6/waves.js late, curve.js lateStars) and the cure for boards of one trick: lenses share an animal, 덫 도미노 and 동물 볼링 let
// an animal rest (docs/V6.md section 6-1). The played side of it is tools/v6-gates.mjs --only=late,pairs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { practiceSim } from '../src/game/practice.js';
import { V6, tablesOf } from '../src/data/v6/index.js';
import { ENDING, SHAPE } from '../src/data/v6/waves.js';
import { CAMPAIGNS } from '../src/data/campaigns.js';
import { CARD_PLAY } from '../src/data/v6/cards.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { WAVES } from '../src/data/waves.js';
import { TUNING } from '../src/data/tuning.js';
import { ENEMIES } from '../src/data/enemies.js';
import { MAP } from '../src/data/map.js';
import { TOWER_ORDER } from '../src/data/towers.js';
import { createPlayer } from '../tools/v6-players.mjs';

const DT = 1 / 60, PLOTS = { P: [-3, -22], Q: [0, -22], R: [3, -22] };
// A straight road past three sites, one stream of one species, and a run that owns `cards`.
function field({ enemy, count = 200, interval = 0.3, cards = [], towers, v6 = {} }) {
  const road = { id: 'N', chapter: 1, air: false, points: [[-16, -25], [20, -25]] }, wave = { groups: [{ enemy, count, path: 'N', delay: 0, interval, elite: false }] };
  const data = { jackpots: false, MAP: { ...MAP, heroStart: [0, -19.5], plots: Object.entries(PLOTS).map(([id, [x, z]]) => ({ id, chapter: 1, x, z, pad: [x, z + 2.25] })), paths: [road] },
    WAVES: [[wave, wave]], CHAPTERS: [{ ...CHAPTERS[0], unlock: [...TOWER_ORDER], startMoney: 1e7, newPaths: ['N'] }], V6: { overlay: { winter: {}, spring: {} }, ...v6 } };
  const save = JSON.parse(JSON.stringify(createSim({ seed: 5, manualUpgrade: true, data }).save()));
  for (const cp of Object.values(save.checkpoints)) if (cp) cp.perks.owned = cards.map(([id, stacks]) => ({ id, stacks }));
  const sim = createSim({ save, manualUpgrade: true, data }), s = sim.state, seen = [];
  let clock = 0;
  const run = seconds => { for (let i = 0; i < seconds / DT && s.phase !== 'perk'; i++) { sim.step(DT); clock += DT; for (const e of sim.drainEvents()) seen.push({ ...e, at: clock }); s.barn.hp = s.barn.maxHp; } };
  sim.cmd({ type: 'skipIntro' });
  for (const [plotId, family, branch] of towers) {
    const p = s.plots.find(q => q.id === plotId); s.money = 1e9; Object.assign(s.hero, { x: p.padX, z: p.padZ }); sim.setMove(0, 0); run(0.6);
    assert.deepEqual(sim.cmd({ type: 'build', plotId, family }), { ok: true });
    for (let l = 2; l <= 5; l++) { run(DT); assert.deepEqual(sim.cmd(l === 4 ? { type: 'branch', plotId, branch } : { type: 'upgrade', plotId }), { ok: true }); }
  }
  Object.assign(s.hero, { x: 0, z: 9 }); sim.setMove(0, 0); sim.cmd({ type: 'ready' });
  return { sim, s, seen, run };
}

test('v6 lenses share an animal: the second and the third on the same one add less, one alone loses nothing', () => {
  const dealt = (n, V) => {
    const g = field({ enemy: 'kingbeetle', count: 1, v6: { stagger: null }, towers: ['Q', 'P', 'R'].slice(0, n).map(id => [id, 'mirror', 'A']) });
    g.run(9);
    return g.seen.filter(e => e.type === 'hit' && e.dtype === 'beam').reduce((sum, e) => sum + e.dmg / (e.crit ? 2 : 1), 0);
  };
  const [one, two, three] = [1, 2, 3].map(n => dealt(n));
  assert.ok(one > 0 && two > one * 1.2 && two < one * 1.85, `${one} ${two}`);
  assert.ok(three > two && three < one * 2.7, `${one} ${two} ${three}`);
  const crowd = V6.branches.lens[0].crowd;
  assert.ok(crowd[0] === 1 && crowd.every((v, i) => !i || v < crowd[i - 1]));
});

// A card's share of an animal's health may strike the same one again only after its rest.
const gaps = (g, skip) => { const last = new Map(); let least = Infinity; for (const e of g.seen) if (e.type === 'hit' && e.by === 'card' && !skip?.(e)) { if (last.has(e.id)) least = Math.min(least, e.at - last.get(e.id)); last.set(e.id, e.at); } return { least, n: last.size }; };
test('v6 덫 도미노 and 동물 볼링 let an animal rest: nobody is worn down a share at a time by one trick', () => {
  const traps = field({ enemy: 'beetle', cards: [['trapDomino', 2]], towers: [['P', 'trap', 'B'], ['Q', 'trap', 'B'], ['R', 'trap', 'B']] });
  traps.run(30);
  const a = gaps(traps); assert.ok(a.n > 2 && a.least >= CARD_PLAY.trapDomino.rest - 0.05, JSON.stringify(a));
  const balls = field({ enemy: 'beetle', cards: [['bowling', 2]], towers: [['P', 'cannon', 'A'], ['Q', 'cannon', 'A'], ['R', 'cannon', 'A']] });
  balls.run(30);
  const b = gaps(balls); assert.ok(b.n > 2 && b.least >= CARD_PLAY.bowling.rest - 0.05, JSON.stringify(b));
  const straw = field({ enemy: 'beetle', cards: [['strawDance', 2]], towers: [['P', 'scarecrow', 'A'], ['Q', 'scarecrow', 'A'], ['R', 'scarecrow', 'A']] });
  straw.run(30);
  const c = gaps(straw); assert.ok(c.n > 2 && c.least >= CARD_PLAY.strawDance.rest - 0.05, JSON.stringify(c));
});

test('v6 2부 late waves: what walks is heavy, what flies keeps its own weight (waves.js air)', () => {
  const { WAVES: waves } = tablesOf(V6, 'spring', { WAVES, CHAPTERS, TUNING }), plain = tablesOf({ ...V6, overlay: { winter: {}, spring: {} }, wild: { ...V6.wild, places: {} } }, 'spring', { WAVES, CHAPTERS, TUNING }).WAVES;
  let flew = 0;
  for (const st of [6, 9, 12, 16]) waves[st - 1].forEach((wave, w) => plain[st - 1][w].groups.forEach((g, i) => {
    const e = ENEMIES[g.enemy]; if (e.boss || g.pack || g.guard) return;
    const over = V6.overlay.spring[st][w + 1], k = (wave.groups[i].hpScale ?? 1) / (g.hpScale ?? 1), want = (over.hp ?? 1) * (e.traits.includes('flying') ? over.air : 1);
    assert.ok(Math.abs(k - want) < 1e-9, `${st}-${w + 1} ${g.enemy} ${k}`); flew += e.traits.includes('flying');
  }));
  assert.ok(flew > 0);
});

test('v6 the ice spring holds a crowd without standing it still: the ice melts long before the next sheet', () => {
  for (const tier of V6.awaken.table.freeze.tiers) assert.ok(tier.time <= tier.every * 0.5, JSON.stringify(tier));
  for (const row of V6.branches.freeze) assert.ok(row.freezeDur / row.freezeEvery <= 0.17);
});

test('v6 late stars: past the second awakening a star costs less than it did and is worth more, and piling them up still pays less and less', () => {
  const late = V6.curve.lateStars;
  assert.ok(late.from > V6.awaken.at[1] && late.growth > V6.curve.starGrowth && late.step > late.growth, 'the price climbs faster than the damage');
  const sim = practiceSim(16, { seed: 5, skill: 'good', manualUpgrade: true }), s = sim.state, rows = s.towers.filter(t => t.starUps.length >= late.from - 1);
  assert.ok(rows.length > 8);
  for (const t of rows) { const info = sim.towerInfo(t.id), n = t.starUps.length + 1; assert.equal(info.starCost, Math.round(sim.priceOf(t.type, 5, t.id) * late.price * late.step ** (n - late.from))); }
});

test('v6 late stages: six shapes, no two alike in a row, a mass behind every pair of leaders, three pushes at the end of an act, and every wave says what comes', () => {
  for (const campaign of ['winter', 'spring']) {
    const waves = tablesOf(V6, campaign, CAMPAIGNS[campaign].data).WAVES, shapes = SHAPE[campaign];
    assert.equal(new Set(shapes).size, 6, campaign);
    shapes.forEach((shape, i) => {
      const st = i + 6, stage = waves[st - 1], name = `${campaign} ${st} ${shape}`;
      assert.notEqual(shape, shapes[i - 1], name);
      const masses = stage[5].groups.filter(g => g.horde);
      assert.ok(masses.length, name + ': a mass behind the leaders');
      if (st % 4 === 0) assert.ok(new Set(masses.map(g => Math.round(g.delay / 10))).size >= 3, name + ': three pushes');
      for (let w = 1; w < 5; w++) assert.ok(stage[w].tip, `${name} wave ${w + 1} has its line`);
    });
  }
});

test('v6 late stages: a shape that comes back is not the same stage again, and no two neighbours end alike', () => {
  const plan = wave => wave.groups.filter(g => g.horde || g.enemy && g.pack).map(g => g.enemy).join();
  for (const campaign of ['winter', 'spring']) {
    const waves = tablesOf(V6, campaign, CAMPAIGNS[campaign].data).WAVES, ends = ENDING[campaign], seen = {};
    assert.equal(ends.length, SHAPE[campaign].length); assert.equal(new Set(ends).size, 6, campaign);
    SHAPE[campaign].forEach((shape, i) => {
      if (i) assert.notEqual(ends[i], ends[i - 1], `${campaign} ${i + 6}`);
      assert.equal(ends[i] === 'push', (i + 6) % 4 === 0, `${campaign} ${i + 6}: the three pushes close an act and nothing else`);
      const script = waves[i + 5].slice(1, 5).map(plan).join('|'); (seen[shape] ??= []).push(script);
    });
    for (const [shape, scripts] of Object.entries(seen)) assert.equal(new Set(scripts).size, scripts.length, `${campaign} ${shape}`);
  }
});

test('v6 hands off (the gate player who never touches anything) does not build, walk or buy', () => {
  const sim = practiceSim(6, { seed: 3, skill: 'good', manualUpgrade: true }), s = sim.state, who = createPlayer(sim, { kind: 'off', seed: 1 }), x = s.hero.x, towers = JSON.stringify(s.towers.map(t => [t.plotId, t.level, t.starUps.length]));
  for (let i = 0; i < 400; i++) { who.tick(0.1); sim.step(0.1); sim.drainEvents(); }
  assert.ok(s.phase !== 'chapterIntro' && Math.abs(s.hero.x - x) < 1e-6);
  assert.equal(JSON.stringify(s.towers.map(t => [t.plotId, t.level, t.starUps.length])), towers);
});
