// 5.0.0 다시 하는 층 (docs/V5-DIRECTION.md D, E2): 바뀐 판, 터의 성질, 4·6웨이브의 다른 대본, 밤 다섯, 메달, 진행 저장.
import test from 'node:test';
import assert from 'node:assert/strict';
import { V5_GROW } from '../src/data/v5/grow.js';
import { hordeWave, isSmall } from '../src/data/v5/horde.js';
import { createSim } from '../src/sim/index.js';
import { V5_STAGES } from '../src/data/v5/stages.js';
import { V5_WAVES } from '../src/data/v5/waves.js';
import { V5_TOWERS } from '../src/data/v5/towers.js';
import { V5_TRAITS, V5_NIGHTS, V5_SHUTS, V5_VARY_HP, shutsOf, swapWave, swapsOf, traitsOf, weightOf, nightWave } from '../src/data/v5/vary.js';
import { ENEMIES, flies } from '../src/data/enemies.js';
import { V5_KEY, readProgress, recordClear, recordSeen, medalCount, moonCount, nightOpen } from '../src/game/v5-progress.js';

const DT = 1 / 30, open = (stage, more = {}) => { const sim = createSim({ campaign: 'v5', stage, seed: 5, nearTowers: true, manualUpgrade: true, ...more }); sim.cmd({ type: 'skipIntro' }); return sim; };
const rich = (stage, more = {}) => open(stage, { data: { CHAPTERS: [{ ...V5_STAGES[stage - 1].data.CHAPTERS[0], startMoney: 20000 }] }, ...more });
const at = (sim, plot) => { const p = sim.state.plots.find(q => q.id === plot); sim.state.hero.x = p.x + 1.5; sim.state.hero.z = p.z; for (let i = 0; i < 5; i++) sim.step(DT); };
const traits = s => Object.fromEntries(s.plots.filter(p => p.trait).map(p => [p.id, p.trait]));

test('v5 첫 방문은 정해진 판이고, 바뀐 판은 터 셋에 성질이 하나씩이다', () => {
  for (const { id } of V5_STAGES) {
    const plain = open(id).state; assert.deepEqual([plain.vary, plain.night, Object.keys(traits(plain)).length], [0, false, 0]);
    const boards = new Set();
    for (let k = 1; k <= 6; k++) {
      const a = open(id, { vary: k }).state, b = open(id, { vary: k }).state; assert.equal(a.vary, k); assert.deepEqual(traits(a), traits(b)); assert.deepEqual(Object.values(traits(a)).sort(), ['stone', 'sun', 'water']);
      const swaps = swapsOf(5, id, k); assert.ok(swaps.length >= 1 && swaps.every(n => n === 4 || n === 6)); boards.add(JSON.stringify([traitsOf(5, id, k), swaps]));
    }
    assert.ok(boards.size >= 5, id + ' ' + boards.size);
  }
});
test('v5 바뀐 판은 좋은 터 둘이 닫힌다. 첫 방문은 그대로이고, 성질은 열린 터에만 붙는다', () => {
  for (const { id } of V5_STAGES) {
    assert.deepEqual(open(id).state.plots.filter(p => p.shut === 'vary'), []);
    const pairs = new Set();
    for (let k = 1; k <= 6; k++) {
      const s = open(id, { vary: k }).state, shut = s.plots.filter(p => p.shut === 'vary').map(p => p.id).sort(); assert.deepEqual(shut, [...shutsOf(5, id, k)].sort()); assert.equal(shut.length, 2);
      assert.ok(s.plots.every(p => p.shut !== 'vary' || (p.open === false && !p.trait))); pairs.add(shut.join(''));
    }
    assert.ok(pairs.size >= 4, id + ' ' + pairs.size);
  }
  const sim = rich(2, { vary: 1 }), [plot] = shutsOf(5, 2, 1); at(sim, plot); assert.equal(sim.cmd({ type: 'build', plotId: plot, family: 'sling' }).reason, 'shut');
  // 밤에 터가 무너지는 1판은 더 안 닫고, 다른 밤은 닫는다. 이어서 해도 그대로다.
  assert.deepEqual(rich(1, { night: true }).state.plots.filter(p => p.shut).map(p => p.shut), ['night', 'night']); assert.equal(open(4, { night: true }).state.plots.filter(p => p.shut === 'vary').length, 2);
});
test('v5 닫는 터: 판의 물건이 쓰는 터는 아니고, 길마다 1단이 못 보게 되는 자리가 5m를 안 넘는다', () => {
  V5_STAGES.forEach(({ set, data: { MAP: map } }, i) => {
    const sees = (p, x, z) => Math.hypot(p.x - x, p.z - z) <= (p.high ? 9.4 : 7);
    for (const pair of V5_SHUTS[i]) {
      assert.ok(pair.every(id => map.plots.some(p => p.id === id) && id !== set.plotId)); const left = map.plots.filter(p => !pair.includes(p.id));
      // 물건 곁(울타리, 흙더미)에는 초소 자리가 남는다.
      if (set.kind === 'fence') assert.ok(left.filter(p => Math.hypot(p.x - set.x, p.z - set.z) <= 8.6).length >= 2, pair.join()); if (set.kind === 'mound') assert.ok(left.some(p => Math.hypot(p.x - set.x, p.z - set.z) <= 5));
      for (const path of map.paths) { let gap = 0; path.points.slice(1).forEach(([bx, bz], j) => { const [ax, az] = path.points[j], len = Math.hypot(bx - ax, bz - az); for (let d = 0; d < len; d++) { const x = ax + (bx - ax) * d / len, z = az + (bz - az) * d / len; if (map.plots.some(p => sees(p, x, z)) && !left.some(p => sees(p, x, z))) gap++; } }); assert.ok(gap <= 5, i + 1 + pair.join('') + path.id + gap); }
    }
  });
});
test('v5 바뀐 판은 sim 난수를 안 뽑는다', () => { const rng = more => { const sim = open(1, more), { run, ...rest } = sim.checkpoints.wave ?? sim.save().checkpoints.chapter ?? { rng: null }; return rest.rng; }; assert.equal(rng({}), rng({ vary: 3 })); });
test('v5 터의 성질: 맞는 종류만 사거리가 25% 는다', () => {
  const sim = rich(1, { vary: 2 }), plain = rich(1);
  for (const [plot, trait] of Object.entries(traits(sim.state))) for (const family of Object.keys(V5_TOWERS)) {
    const reach = x => x.buildOptions(plot).find(o => o.family === family).range; assert.ok(Math.abs(reach(sim) / reach(plain) - (V5_TRAITS[trait].includes(family) ? 1.25 : 1)) < 1e-9, plot + family);
  }
  const [plot, trait] = Object.entries(traits(sim.state))[0], family = V5_TRAITS[trait].find(f => f !== 'trap'), far = sim.buildOptions(plot).find(o => o.family === family).range; at(sim, plot); sim.cmd({ type: 'build', plotId: plot, family }); assert.ok(Math.abs(sim.towerInfo(sim.state.towers[0].id).range - far) < 1e-9);
});
test('v5 다른 대본: 체력은 A대본과 3% 안, 한 위협이 60%를 안 넘는다', () => {
  const kind = type => ['flying', 'hidden', 'armored', 'swarm', 'rolling', 'fast'].find(x => ENEMIES[type].traits.includes(x)) ?? 'plain';
  for (const { id, data } of V5_STAGES) for (const n of [4, 6]) {
    const b = swapWave(id, n), a = V5_WAVES[id - 1][n - 1], all = weightOf(b.groups), sum = {}; assert.equal(b.pay, a.pay); assert.ok(Math.abs(all / weightOf(a.groups) - 1) < 0.03);
    for (const x of b.groups) { sum[kind(x.enemy)] = (sum[kind(x.enemy)] ?? 0) + weightOf([x]); assert.ok(data.MAP.paths.some(p => p.id === x.path)); }
    assert.ok(Math.max(...Object.values(sum)) <= 0.6 * all, id + ' ' + n + JSON.stringify(sum));
  }
});
test('v5 다른 대본은 예고에 보인다', () => {
  const k = [1, 2, 3].find(x => swapsOf(5, 1, x).includes(4)), sim = open(1, { vary: k }), s = sim.state;
  for (let i = 0; i < 30000 && s.wave.latestIndex < 2; i++) { const e = s.enemies[0]; if (e) { e.hp = Math.min(e.hp, 0.01); s.hero.x = e.x + 1; s.hero.z = e.z; } sim.cmd({ type: 'callWave' }); sim.step(DT); }
  assert.equal(s.wave.next, 4); const { counts } = s.wave.preview[0]; assert.equal(counts.hedgehog, 5); assert.ok(counts.ant > 50 && counts.mouse > 10);
  const horde = hordeWave(V5_STAGES[0], 4, swapWave(1, 4), V5_VARY_HP[0]); for (const type of ['ant', 'mouse']) assert.equal(counts[type], horde.groups.filter(g => g.enemy === type).reduce((n, g) => n + g.count, 0));
});
test('v5 밤: 늘 바뀐 판이고 규칙 하나를 뺏는다', () => {
  for (const { id } of V5_STAGES) { const s = open(id, { night: true }).state; assert.equal(s.night, true); assert.equal(s.vary, 1); assert.ok(V5_NIGHTS[id - 1].text); }
  const one = rich(1, { night: true }), gone = one.state.plots.filter(p => p.shut === 'night').map(p => p.id); assert.deepEqual(gone, ['D', 'G']); at(one, 'D'); assert.equal(one.cmd({ type: 'build', plotId: 'D', family: 'sling' }).reason, 'shut');
  for (const w of V5_WAVES[1]) {
    const dark = nightWave(w, V5_NIGHTS[1]), birds = dark.groups.filter(x => flies(x.enemy) && !ENEMIES[x.enemy].boss); if (birds.length) assert.equal(Math.min(...birds.map(x => x.delay)), 0);
    dark.groups.forEach((x, i) => { if (ENEMIES[x.enemy].traits.includes('armored')) assert.equal(x.delay, w.groups[i].delay + 6); if (ENEMIES[x.enemy].boss) assert.equal(x.delay, w.groups[i].delay); });
  }
  const four = rich(4, { night: true }); at(four, 'A'); four.cmd({ type: 'build', plotId: 'A', family: 'cannon' }); assert.deepEqual(four.cmd({ type: 'sell', plotId: 'A' }), { ok: true }); four.cmd({ type: 'build', plotId: 'A', family: 'cannon' });
  for (let i = 0; i < 150; i++) four.step(DT); assert.equal(four.cmd({ type: 'sell', plotId: 'A' }).reason, 'night');
  assert.deepEqual(nightWave(V5_WAVES[4][6], V5_NIGHTS[4]).groups.filter(x => ENEMIES[x.enemy].boss).map(x => x.delay), [3, 3]);
});
test('v5 밤: 체력은 V5_NIGHTS, 바뀐 판은 V5_VARY_HP대로, 3판 도둑은 두 배로 달아난다', () => {
  // 큰 놈의 체력에 곱한다. 작은 놈은 체력이 그대로이고 수가 는다 (V5_GROW.horde.crowd까지, tests/v5-grow.test.mjs).
  const first = (stage, more) => {
    const sim = open(stage, more), s = sim.state, seen = {};
    for (let i = 0; i < 40000 && !(seen.big && seen.small); i++) {
      for (const e of s.enemies) if (!e.elite && !e.boss && e.spawnT < 0.2) seen[isSmall(e) ? 'small' : 'big'] ??= [e.wave, e.type, e.maxHp];
      const e = s.enemies.find(x => !x.home); if (e) { e.hp = Math.min(e.hp, 0.01); s.hero.x = e.x + 1; s.hero.z = e.z; } s.barn.hp = 100; sim.cmd({ type: 'callWave' }); sim.step(DT);
    }
    return seen;
  };
  for (const { id } of V5_STAGES) for (const [more, mul] of [[{ night: true }, V5_NIGHTS[id - 1].hp], [{ vary: 1 }, V5_VARY_HP[id - 1]]]) {
    const day = first(id), alt = first(id, more); assert.equal(alt.small[2], V5_GROW.small.hp[alt.small[1]]);
    if (day.big[0] === alt.big[0] && day.big[1] === alt.big[1]) assert.ok(Math.abs(alt.big[2] / day.big[2] - mul) < 1e-6, String(id));
  }
  assert.ok([...V5_NIGHTS.map(n => n.hp), ...V5_VARY_HP].every(x => x >= 0.75 && x <= 1.5));
  const flight = more => { const sim = open(3, more), s = sim.state; let from = null, d = 0; sim.cmd({ type: 'callWave' }); for (let i = 0; i < 9000; i++) { s.hero.x = 24; s.hero.z = 11; sim.step(DT); const e = s.enemies.find(x => x.home); if (e && !from) { from = e; d = e.d; for (let k = 0; k < 30; k++) sim.step(DT); return e.d - d; } } };
  assert.ok(Math.abs(flight({ night: true }) / flight({}) - 2) < 0.05);
});
test('v5 5판 밤: 곰이 개미왕과 정말 함께 나온다. 낮에는 뒤에 나온다', () => {
  const gap = night => { const sim = open(5, { night }), s = sim.state, at = {}; for (let i = 0; i < 60000 && !at.bear; i++) { for (const e of s.enemies) if (e.hp > 0.01 && !e.boss) e.hp = 0.01; const e = s.enemies[0]; if (e) { s.hero.x = e.x + 1; s.hero.z = e.z; } s.barn.hp = 100; if (s.wave.latestIndex < 7) sim.cmd({ type: 'callWave' }); sim.step(DT); for (const v of sim.drainEvents()) if (v.type === 'spawn' && v.boss) at[v.enemy] = s.t; } return at.bear - at.antking; };
  assert.ok(Math.abs(gap(true)) < 0.1); assert.ok(gap(false) > 8);
});
test('v5 이어서 하기는 바뀐 판과 밤을 그대로 잇는다', () => {
  const sim = open(1, { vary: 4, night: true }), s = sim.state;
  for (let i = 0; i < 30000 && !sim.retryPoint(); i++) { const e = s.enemies[0]; if (e) { e.hp = Math.min(e.hp, 0.01); s.hero.x = e.x + 1; s.hero.z = e.z; } sim.cmd({ type: 'callWave' }); sim.step(DT); }
  const a = createSim({ campaign: 'v5', stage: 1, seed: 99, resume: JSON.parse(JSON.stringify(sim.retryPoint().data)) }).state; assert.deepEqual([a.vary, a.night, traits(a)], [4, true, traits(s)]); assert.equal(a.plots.find(p => p.id === 'G').shut, 'night'); assert.equal(a.plots.find(p => p.id === 'G').open, false);
});
test('v5 첫 판: 둘째 초소가 서면 3초만 남는다. 다른 판은 아니다', () => {
  const sim = rich(1), s = sim.state; at(sim, 'A'); sim.cmd({ type: 'build', plotId: 'A', family: 'sling' }); sim.step(DT); assert.ok(s.wave.nextIn > 10); at(sim, 'B'); sim.cmd({ type: 'build', plotId: 'B', family: 'cannon' }); sim.step(DT); assert.ok(s.wave.nextIn <= 3 && s.wave.nextIn > 2.8);
  const two = rich(2); for (const p of ['A', 'B']) { at(two, p); two.cmd({ type: 'build', plotId: p, family: 'sling' }); } two.step(DT); assert.ok(two.state.wave.nextIn > 10);
});
test('v5 셋째 메달 다섯', () => {
  assert.deepEqual(V5_STAGES.map(s => s.special.id), ['threeLines', 'sixTowers', 'fiveCatches', 'noHigh', 'threeResonances']);
  const won = (stage, build) => { const sim = rich(stage), s = sim.state; for (const [plot, family, ...forms] of build) { at(sim, plot); assert.equal(sim.cmd({ type: 'build', plotId: plot, family }).ok, true); for (const form of forms) assert.deepEqual(sim.cmd({ type: 'evolve', plotId: plot, form }), { ok: true }, form); }
    for (let i = 0; i < 60000 && s.phase !== 'chapterClear'; i++) { for (const e of s.enemies) if (e.hp > 0.01) e.hp = 0.01; const e = s.enemies[0]; if (e) { s.hero.x = e.x + 1; s.hero.z = e.z; } sim.cmd({ type: 'callWave' }); sim.step(DT); } return s.medals; };
  assert.equal(won(1, [['C', 'fountain', 'frost'], ['E', 'hive', 'queen'], ['P', 'sling', 'longbow'], ['D', 'cannon', 'mortar', 'siege']]).special, true); assert.equal(won(1, [['C', 'fountain', 'frost'], ['D', 'cannon', 'mortar', 'siege']]).special, false);
  assert.equal(won(4, [['A', 'sling'], ['D', 'cannon'], ['M', 'hive'], ['E', 'sling']]).special, true); assert.equal(won(4, [['P', 'sling'], ['D', 'cannon'], ['M', 'hive'], ['E', 'sling']]).special, false);
});
test('v5 진행: 옛 줄을 읽고, 밤은 달만, 이어서 깬 밤은 아무것도 안 남긴다, 도감은 큰 쪽만', () => {
  const box = { v: JSON.stringify({ v: 1, stages: { 1: { clear: true, barn: true, special: false, best: 91 } } }) }, store = { getItem: k => k === V5_KEY ? box.v : null, setItem: (k, v) => { box.v = v; } };
  const old = readProgress(store); assert.deepEqual([old.stages[1].best, old.night, old.seen], [91, {}, {}]); assert.equal(nightOpen(old, 1), true); assert.equal(nightOpen(old, 2), false);
  assert.deepEqual(recordClear({ stage: 1, medals: { clear: true, barn: true, special: true }, barn: 99, night: true, resumed: true }, store).fresh, []); assert.equal(moonCount(readProgress(store)), 0);
  assert.deepEqual(recordClear({ stage: 1, medals: { clear: true, barn: true, special: true }, barn: 99, night: true }, store).fresh, ['night']); const p = readProgress(store); assert.deepEqual([moonCount(p), medalCount(p), p.stages[1].best], [1, 2, 91]);
  assert.equal(recordSeen('lance', 2, store), true); assert.equal(recordSeen('lance', 1, store), false); assert.equal(recordSeen('longbow', 1, store), false); assert.deepEqual(readProgress(store).seen, { lance: 2 });
  assert.deepEqual(recordClear({ stage: 2, medals: { clear: true, barn: false, special: false }, barn: 40, resumed: true }, store).fresh, ['clear']); assert.equal(readProgress(store).stages[2].best, 0); assert.deepEqual(readProgress(store).seen, { lance: 2 });
});
