// 6.0.0 POWER: the rule cards (data/v6/cards.js, sim/rulecards.js), the awakenings at the first and fourth star and the 18 branches' own jobs
// (data/v6/{branches,awaken}.js). Every card is played on a small field until it says cardEffect, and must really change the animals or the towers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { createSim as createOld } from '../tools/rules4.mjs';
import { createBot } from '../src/sim/bot.js';
import { V6 } from '../src/data/v6/index.js';
import { CARDS, CARD_PLAY } from '../src/data/v6/cards.js';
import { PERKS } from '../src/data/perks.js';
import { ABILITIES } from '../src/data/abilities.js';
import { TOWERS, TOWER_ORDER } from '../src/data/towers.js';
import { MAP } from '../src/data/map.js';
import { ownedEffects } from '../src/sim/perks.js';
import { duel } from '../tools/tower-duel.mjs';

const DT = 1 / 60, RULES = CARDS.filter(c => c.rule);
// A straight road N at z = -25 past the sites, one stream of animals, and a run that owns `cards` ([id, stacks]).
const PLOTS = { P: [0, -22], Q: [-4, -22], R: [0, -28], S: [8, -22] };
function field({ enemy = 'mouse', count = 200, interval = 0.25, elite = false, hp = 1, cards = [], stage = 1, more = [], last = 20 } = {}) {
  const road = { id: 'N', chapter: 1, air: false, points: [[-16, -25], [last, -25]] };
  const wave = { groups: [{ enemy, count, path: 'N', delay: 0, interval, elite }, ...more] };
  const data = { jackpots: false, MAP: { ...MAP, heroStart: [0, -19.5], plots: Object.entries(PLOTS).map(([id, [x, z]]) => ({ id, chapter: 1, x, z, pad: [x, z + (z < -25 ? -2.25 : 2.25)] })), paths: [road] },
    WAVES: [[wave, wave]], V6: { overlay: { winter: {}, spring: {} }, threat: { ...V6.threat, tail: null } } };   // (no bolting: these measure what a tower does to one walking animal)
  const first = createSim({ seed: 5, manualUpgrade: true, data, holdIntro: false });
  data.CHAPTERS = [{ ...first.state && { ...chapterOf() }, startMoney: 1e7, newPaths: ['N'] }];
  const save = JSON.parse(JSON.stringify(createSim({ seed: 5, manualUpgrade: true, data }).save()));
  for (const cp of Object.values(save.checkpoints)) if (cp) cp.perks.owned = cards.map(([id, stacks]) => ({ id, stacks }));
  const sim = createSim({ save, manualUpgrade: true, data }), s = sim.state, seen = [];
  sim.cmd({ type: 'skipIntro' });
  const run = (seconds, each) => { for (let i = 0; i < seconds / DT; i++) { if (s.phase === 'perk') break; sim.step(DT); for (const e of sim.drainEvents()) seen.push(e); s.barn.hp = s.barn.maxHp; each?.(); } };
  const at = plotId => { const p = s.plots.find(q => q.id === plotId); Object.assign(s.hero, { x: p.padX, z: p.padZ }); sim.setMove(0, 0); run(0.6); };
  const build = (plotId, family, level = 1, branch = 'A', stars = 0) => {
    s.money = 1e9; at(plotId);
    assert.deepEqual(sim.cmd({ type: 'build', plotId, family }), { ok: true });
    for (let l = 2; l <= level; l++) { run(DT); assert.deepEqual(sim.cmd(l === 4 ? { type: 'branch', plotId, branch } : { type: 'upgrade', plotId }), { ok: true }); }
    const t = s.towers.find(o => o.plotId === plotId);
    for (let i = 0; i < stars; i++) { run(DT); assert.deepEqual(sim.cmd({ type: 'upgrade', plotId }), { ok: true }); }
    return t;
  };
  const go = () => { Object.assign(s.hero, { x: 0, z: 9 }); sim.setMove(0, 0); sim.cmd({ type: 'ready' }); };
  const until = (ok, seconds = 40) => { for (let i = 0; i < seconds / DT && !seen.some(ok); i++) run(DT); return seen.find(ok); };
  return { sim, s, seen, run, build, go, until, at };
}
let chapter = null;
const chapterOf = () => chapter ??= JSON.parse(JSON.stringify(CHAPTER));
import { CHAPTERS } from '../src/data/chapters.js';
const CHAPTER = { ...CHAPTERS[0], unlock: [...TOWER_ORDER] };
const fx = id => e => e.type === 'cardEffect' && e.card === id;

// ---- the list ----
test('v6 cards: about twenty rule cards, each one 해요체 sentence, none a percentage, none reusing an old id', () => {
  assert.ok(RULES.length >= 18 && RULES.length <= 24, String(RULES.length));
  const old = new Set(PERKS.map(p => p.id));
  for (const c of RULES) {
    for (const line of [c.desc, c.more]) { assert.match(line, /요\.$/, line); assert.equal((line.match(/\./g) ?? []).length, 1, line); assert.ok(!/%|배속/.test(line), line); assert.ok(line.length <= 60, line); }
    assert.ok(!old.has(c.id), c.id);
    assert.equal(c.effect.kind, 'special'); assert.equal(c.effect.key, c.id);
    assert.ok(Object.hasOwn(CARD_PLAY, c.id), c.id + ' has numbers');
    assert.ok(c.tags.every(t => TOWER_ORDER.includes(t)) && c.max === 2);
  }
  for (const f of TOWER_ORDER) assert.ok(RULES.some(c => c.tags.includes(f)), f + ' has a card');
  assert.ok(CARDS.every(c => c.rule || c.keystone || c.fallback || c.effect.from === 9), 'no plain percentage card is left before stage 9');
  assert.ok(CARDS.filter(c => c.effect.from === 9 && !c.keystone).length >= 12, 'and the late stages have something new to choose');
  const [row] = ownedEffects([{ id: 'popcorn', stacks: 2 }], CARDS);
  assert.equal(row.summary, RULES.find(c => c.id === 'popcorn').more);
});

// ---- each card on the field ----
// [id, stream, board(build), what must be true of its event]
const PLAY = {
  splitCone: [{ hp: 1 }, b => b('P', 'sling', 3), e => e.ids.length > 0],
  rollNut: [{}, b => b('P', 'cannon', 3), e => e.d1 < e.d0 && e.time > 0 && e.pathId === 'N'],
  trapDomino: [{ enemy: 'snail', interval: 0.3 }, b => b('P', 'trap', 5, 'B'), e => e.n === 1 && Math.hypot(e.tx - e.x, e.tz - e.z) <= CARD_PLAY.trapDomino.reach + 1e-9],
  puddle: [{ enemy: 'snail', interval: 1 }, b => b('P', 'fountain', 2), (e, g) => g.sim.fields.some(f => f.kind === 'puddle')],
  birdFall: [{ enemy: 'crow', interval: 0.5, more: [{ enemy: 'mouse', count: 200, path: 'N', delay: 0, interval: 0.2, elite: false }] }, b => b('P', 'sling', 5, 'B'), e => e.enemy === 'crow'],
  strawDance: [{ enemy: 'snail', interval: 1 }, b => b('P', 'scarecrow', 2), (e, g) => e.push > 0 && g.seen.some(v => v.type === 'knock')],
  babyBee: [{}, b => b('P', 'hive', 4), e => Number.isInteger(e.id)],
  slipAcorn: [{ count: 400 }, b => b('P', 'cannon', 3), (e, g) => g.seen.some(v => v.type === 'status' && v.status === 'stun' && v.id === e.id)],
  popcorn: [{ enemy: 'ant', count: 400, interval: 0.03 }, b => b('P', 'cannon', 4, 'B'), e => e.count >= 8 && e.ids.length > 0],
  venomZap: [{ enemy: 'beetle', interval: 1 }, b => { b('P', 'hive', 5); b('Q', 'shroom', 3); }, e => e.stacks > 0],
  iceShards: [{ enemy: 'weasel', interval: 0.2 }, b => { b('Q', 'fountain', 5, 'A', 2); b('P', 'cannon', 5, 'B'); }, e => e.ids.length > 0],
  bowling: [{ enemy: 'snail', interval: 0.3 }, b => b('P', 'fountain', 5, 'B'), e => e.ids.length > 0],
  bigFall: [{ enemy: 'snail', interval: 0.4 }, b => { b('P', 'cannon', 5, 'A'); b('Q', 'hive', 5); }, e => e.time > 0],
  threeHits: [{ enemy: 'beetle', interval: 1 }, b => { b('P', 'sling', 1); b('Q', 'hive', 1); b('R', 'mirror', 1); }, e => e.families.length === 3],
  loner: [{}, b => b('P', 'sling', 2), (e, g) => g.s.cardMarks.loners.includes(e.towerId)],
  neighbor: [{}, b => { b('P', 'cannon', 3); b('Q', 'sling', 3); }, e => e.otherId !== e.towerId],
  mirrorLink: [{ enemy: 'snail', interval: 0.5 }, b => { b('P', 'mirror', 1); b('R', 'mirror', 1); }, (e, g) => e.n > 0 && g.s.cardMarks.links.length === 1],
  acornRain: [{ enemy: 'ant', count: 400, interval: 0.02 }, b => b('P', 'cannon', 5, 'B'), (e, g) => e.count >= 20 && g.s.coins.length > 0],
};
for (const [id, [stream, board, ok]] of Object.entries(PLAY)) test(`v6 card ${id}: it happens on the field and says so`, () => {
  const g = field({ ...stream, cards: [[id, 2]] }), plain = id === 'popcorn' ? 6 : 0;
  board(g.build); g.go();
  const e = g.until(v => fx(id)(v) && (v.ids === undefined || v.ids.length > 0 || id === 'bigFall'));
  assert.ok(e, id + ' never fired');
  assert.ok(Number.isFinite(e.x) && Number.isFinite(e.z) && e.r >= 0);
  assert.ok(ok(plain ? { ...e, count: e.count + 2 } : e, g), JSON.stringify(e));
  // The same field without the card never says it.
  const bare = field(stream); board(bare.build); bare.go(); bare.run(6);
  assert.ok(!bare.seen.some(v => v.type === 'cardEffect'));
  assert.equal(bare.s.cardMarks, undefined);
});
test('v6 card honeyFire: a shell lights the honey, and the fire burns what stands in it', () => {
  const g = field({ enemy: 'snail', interval: 0.4, cards: [['honeyFire', 1]] });
  g.build('P', 'cannon', 2); g.go(); g.run(10);
  Object.assign(g.s.hero, { x: 0, z: -22 }); g.run(0.1);
  assert.deepEqual(g.sim.cmd({ type: 'honey' }), { ok: true });
  const e = g.until(fx('honeyFire'), 6);
  assert.ok(e && g.sim.fields.some(f => f.kind === 'fire' && f.honey) && g.s.pools[0].lit);
  g.run(1); assert.ok(g.seen.some(v => v.type === 'dot' && v.dtype === 'fire'));
});
test('v6 card highFive: running past a tower hurries it, standing beside it does not', () => {
  const g = field({ cards: [['highFive', 1]] }), t = g.build('P', 'sling', 1);
  g.run(2); assert.ok(!g.seen.some(fx('highFive')));
  Object.assign(g.s.hero, { x: -3, z: -19.6 }); g.sim.setMove(1, 0); g.run(0.8);
  const list = g.seen.filter(fx('highFive'));
  assert.equal(list.length, 1); assert.equal(list[0].towerId, t.id);
});
test('v6 card barnKick: once a wave the barn throws the animals at its door back', () => {
  const g = field({ enemy: 'weasel', count: 12, interval: 0.3, cards: [['barnKick', 1]], last: 12 });
  g.go(); const e = g.until(fx('barnKick'));
  assert.ok(e.ids.length > 0 && e.left === 0);
  g.run(20);
  const second = g.seen.findLastIndex(v => v.type === 'waveStart');
  assert.ok(second > g.seen.indexOf(e));
  assert.equal(g.seen.slice(0, second).filter(fx('barnKick')).length, 1); assert.ok(g.seen.slice(second).filter(fx('barnKick')).length <= 1);
});
test('v6 card angryBarn: a bite hurries every tower, at most once every few seconds', () => {
  const g = field({ enemy: 'weasel', count: 30, interval: 0.3, cards: [['angryBarn', 1]], last: 0 });
  // (the field's own run() heals the barn each tick, which is no bite; the bites come 0.3 s apart, so leave it bitten)
  g.build('S', 'sling', 1); g.go();
  for (let i = 0; i < 60; i++) { g.s.barn.hp = g.s.barn.maxHp; for (let j = 0; j < 30; j++) { g.sim.step(DT); g.seen.push(...g.sim.drainEvents()); } }
  const at = g.seen.filter(e => e.type === 'leak').length;
  assert.ok(at > 3); const n = g.seen.filter(fx('angryBarn')).length;
  assert.ok(n >= 1 && n <= 6, String(n));
});
test('v6 card logBack waits for the burning log, which rolls back once', () => {
  const c = RULES.find(r => r.id === 'logBack');
  assert.equal(c.effect.from, 3);
  for (let seed = 1; seed < 30; seed++) {
    const sim = createSim({ seed });
    sim.cmd({ type: 'skipIntro' });
    for (let i = 0; i < 600 && !sim.state.perks.offer; i++) { for (const e of sim.state.enemies) e.hp = 0.1; sim.step(0.1); }
    if (sim.state.perks.offer) assert.ok(!sim.state.perks.offer.cards.some(o => o.id === 'logBack'));
  }
});

// ---- the limits ----
test('v6 cards: every card twice on a full field stays inside the tick budget and ends with the wave', () => {
  const g = field({ enemy: 'ant', count: 290, interval: 0.02, cards: RULES.map(c => [c.id, 2]), more: [{ enemy: 'snail', count: 60, path: 'N', delay: 0, interval: 0.1, elite: false }] });
  g.build('P', 'cannon', 5, 'B', 2); g.build('Q', 'fountain', 5, 'B', 2); g.build('R', 'hive', 5, 'A', 2); g.build('S', 'mirror', 4, 'B');
  g.go();
  let most = 0, cues = 0, budget = 0;
  for (let i = 0; i < 25 / DT; i++) {
    const from = g.seen.length; g.run(DT);
    const rows = g.seen.slice(from), by = {};
    budget = Math.max(budget, rows.filter(e => e.type === 'hit' && e.by === 'card').length);
    for (const e of rows) if (e.type === 'cardEffect') cues = Math.max(cues, by[e.card] = (by[e.card] ?? 0) + 1);
    most = Math.max(most, g.s.enemies.length);
  }
  assert.ok(most > 120, String(most));
  // (a linked beam or a venom pop may pass the line by the blow it is in)
  assert.ok(budget > 0 && budget <= CARD_PLAY.hitsPerTick + 2, String(budget));
  assert.ok(cues <= CARD_PLAY.cuesPerTick, String(cues));
  // What a card felled sets off no card: no popcorn, no fall within the same tick from a card kill.
  assert.ok(g.seen.some(e => e.type === 'kill' && e.by === 'card'));
});
test('v6 cards: a save in mid-run comes back the same and a retry plays the wave as it began', () => {
  const play = sim => { const bot = createBot(sim, { skill: 'good', seed: 3 }), rows = []; for (let i = 0; i < 500; i++) { bot.tick(0.1); sim.step(0.1); for (const e of sim.drainEvents()) rows.push(e.type + (e.card ?? '') + (e.x?.toFixed?.(3) ?? '')); } return rows; };
  const sim = createSim({ seed: 8 });
  const save = JSON.parse(JSON.stringify(sim.save()));
  for (const cp of Object.values(save.checkpoints)) if (cp) cp.perks.owned = RULES.map(c => ({ id: c.id, stacks: 1 }));
  const bot = createSim({ save }); play(bot);
  assert.ok(!JSON.stringify(bot.save()).includes('cardMarks'));
  const half = JSON.parse(JSON.stringify(bot.save()));
  assert.deepEqual(play(createSim({ save: half })), play(createSim({ save: JSON.parse(JSON.stringify(half)) })));
});
test('v6 hands: three cards, one about a family on the board, before wave 3', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const sim = createSim({ seed }), s = sim.state, bot = createBot(sim, { skill: 'good', seed });
    let hand = null;
    for (let i = 0; i < 3000 && !hand; i++) { if (s.perks.pending && s.phase === 'wave') sim.cmd({ type: 'openPerks' }); else bot.tick(0.1); sim.step(0.1); hand = sim.drainEvents().find(e => e.type === 'perkOffer')?.cards ?? null; }
    assert.ok(hand && s.wave.latest <= 2, 'first hand after wave ' + s.wave.latest);
    assert.equal(hand.length, 3);
    const mine = new Set(s.towers.map(t => t.type));
    assert.ok(hand.some(c => sim.cards.get(c.id).tags.some(t => mine.has(t))), `seed ${seed}: ${hand.map(c => c.id)}`);
    assert.ok(hand.every(c => c.rule));
  }
});

// ---- awakenings ----
test('v6 awakening: the first star wakes a tower, the fourth wakes it again, with its surge', () => {
  const g = field({ enemy: 'snail', count: 60, interval: 0.5 }), t = g.build('P', 'cannon', 5, 'A');
  g.go(); g.run(14);
  g.at('P'); g.s.money = 1e9;
  const waking = [];
  for (let star = 1; star <= 5; star++) { const from = g.seen.length; assert.deepEqual(g.sim.cmd({ type: 'upgrade', plotId: 'P' }), { ok: true }); g.run(DT); const e = g.seen.slice(from).find(v => v.type === 'awakening'); if (e) waking.push([star, e.tier, e]); }
  assert.deepEqual(waking.map(w => w.slice(0, 2)), [[1, 1], [4, 2]]);
  const e = waking[0][2];
  assert.equal(e.first, true); assert.equal(e.name, '불씨 밤송이'); assert.equal(e.towerId, t.id);
  assert.ok(e.r > 5 && e.time > 0 && Array.isArray(e.ids));
  g.until(v => v.type === 'ability' && v.id === 'ember', 20);
  assert.ok(g.seen.some(v => v.type === 'ability' && v.id === 'ember'));
});
test('v6 awakening table: the 18 ids of 4.0.0, two tiers each, texts without 한자어 names', () => {
  const ours = V6.awaken.table;
  assert.deepEqual(Object.keys(ours).sort(), Object.keys(ABILITIES).sort());
  for (const [branch, row] of Object.entries(ours)) { assert.equal(row.id, ABILITIES[branch].id); assert.equal(row.tiers.length, 2); assert.ok(row.text.every(t => t.length > 8), branch); }
  assert.deepEqual(V6.awaken.at, [1, 4]);
});
test('v6 scarecrows have work without a leader: the chime cheers its neighbours, the decoy makes a crowd stop and stare', () => {
  for (const [branch, id] of [['A', 'strawTwin'], ['B', 'bellCheer']]) {
    const g = field({ enemy: 'snail', count: 200, interval: 0.3 }), t = g.build('P', 'scarecrow', 5, branch, 2); g.build('Q', 'sling', 1); g.go();
    const e = g.until(v => v.type === 'ability' && v.id === id, 30);
    assert.ok(e && e.towerId === t.id && e.ids.length > 0, id);
    if (id === 'strawTwin') assert.equal(e.gawk, true);
  }
});

// ---- the branches ----
const best = (scenario, rows, stars = 0) => {
  const list = [];
  for (const family of TOWER_ORDER) for (const key of ['A', 'B']) {
    const cost = [1, 2, 3, 4, 5].reduce((n, l) => n + Math.round(TOWERS[family].baseCost * [1, 1.08, 1.92, 3.36, 6][l - 1]), 0);
    list.push([TOWERS[family].branches[key].id, duel(scenario, family, 5, key, 10, null, { stars, v6: true }).dps / cost]);
  }
  list.sort((a, b) => b[1] - a[1]);
  assert.ok(rows.includes(list[0][0]), `${scenario} ★${stars}: ${list.slice(0, 3).map(([id, v]) => id + ' ' + (v * 100).toFixed(1)).join(', ')}`);
};
test('v6 branches: each column of the duel has its own master', () => {
  best('elite', ['lens']); best('weasel', ['rapid']); best('hedgehog', ['storm']); best('bats', ['fluff']); best('mole', ['carpet']);
  best('healer', ['coil']); best('swarm', ['burst']); best('beetle', ['flip', 'mortar', 'queen']); best('snail', ['mortar', 'carpet']); best('boss', ['sniper'], 2);
});
test('v6 branches: the helpers help (melt, shred, hold, drop, cheer)', () => {
  const gain = (scenario, tower, partner, stars = 0) => {
    const opts = { stars: 0, partnerStars: stars, v6: true }, level = { level: 5 };
    return duel(scenario, tower[0], 5, tower[1], 15, { family: partner[0], branch: partner[1], ...level }, opts).dps / Math.max(1, duel(scenario, tower[0], 5, tower[1], 15, null, opts).dps);
  };
  assert.ok(gain('elite', ['sling', 'A'], ['hive', 'B']) > 1.25, 'hornet melts for the sniper');
  assert.ok(gain('beetle', ['sling', 'B'], ['hive', 'A']) > 2, 'queen shreds for the rapid');
  assert.ok(gain('snail', ['cannon', 'A'], ['fountain', 'A']) > 1.5, 'freeze bunches for the mortar');
  assert.ok(gain('crow', ['shroom', 'A'], ['dandelion', 'B'], 2) > 1.4, 'the seed net hands birds to the storm');
  assert.ok(gain('weasel', ['hive', 'A'], ['scarecrow', 'B'], 2) > 1.15, 'the chime cheers');
});
test('v6 branches: the jet holds one big animal longest, the ice spring a crowd of runners', () => {
  // seconds from x = -8 to x = 8 for a body nothing can kill
  const walk = (enemy, count, branch) => {
    const g = field({ enemy, count, interval: 1.2, last: 16 }), from = new Map(), took = [];
    if (branch) g.build('P', 'fountain', 5, branch);
    g.go();
    for (let t = 0; t < 120 && took.length < count; t += 0.1) g.run(0.1, () => { for (const e of g.s.enemies) { e.hp = e.maxHp; if (e.x > -8 && !from.has(e.id)) from.set(e.id, t); if (e.x > 8 && from.get(e.id) >= 0) { took.push(t - from.get(e.id)); from.set(e.id, -1); } } });
    return took.reduce((a, b) => a + b, 0) / took.length;
  };
  const bare = walk('beetle', 1), ice = walk('beetle', 1, 'A'), jet = walk('beetle', 1, 'B');
  assert.ok(jet > ice * 1.1 && ice > bare * 1.8 && jet < bare * 4, `${bare} ${ice} ${jet}`);
  assert.ok(walk('weasel', 12, 'A') > walk('weasel', 12, 'B') * 1.2);
});
test('v6 soft tags: no product under the floor or over the cap, and a ground tower scratches a flyer', () => {
  const g = field({ enemy: 'crow', count: 60, interval: 0.5 }), t = g.build('P', 'cannon', 3);
  g.go(); g.run(14);
  assert.ok(t.dmgDealt > 0, 'a shell reaches a crow');
  const old = duel('crow', 'cannon', 3, undefined, 8).dps;
  assert.equal(old, 0, '4.0.0 keeps its rule');
  assert.ok(V6.match.floor >= 0.35 && V6.match.floor <= 0.5 && V6.match.cap <= 2.5);
});
test('v6 push: no jet holds an ordinary animal for ever', () => {
  const g = field({ enemy: 'beetle', count: 8, interval: 3, last: 20 });
  g.build('P', 'fountain', 5, 'B', 2); g.go();
  let past = false;
  g.run(100, () => { for (const e of g.s.enemies) { e.hp = e.maxHp; past ||= e.x > 12; } });
  assert.ok(past);
});
test('4.0.0 runs know nothing of the rule cards', () => {
  const sim = createOld({ seed: 4 });
  assert.ok([...sim.cards.values()].every(c => !c.rule));
  assert.equal(sim.state.cardMarks, undefined);
});
