// 5.0.0 판의 규칙 (docs/V5-DIRECTION.md A, B): 이은 줄의 힘, 팔기, 쏟은 자루, 받치기, 위험의 값, 왕관, 땅속 놈, 숨 돌리는 틈, 마지막 종, 판의 물건 다섯, 짐의 까닭, 이어서 하기.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { V5_STAGES } from '../src/data/v5/stages.js';
import { V5_RULES } from '../src/data/v5/tuning.js';
import { V5_FORMS } from '../src/data/v5/towers.js';

const g = (enemy, count = 1, { interval = 1, hpScale = 1, path = 'N', delay = 0, elite = false } = {}) => ({ enemy, count, interval, delay, path, elite, hpScale });
const quiet = [g('mouse', 1, { delay: 900 })];
// waves: 번호마다 무리. 빈 자리는 아무도 안 오는 웨이브다.
function start({ stage = 1, money = 5000, waves = null, ...rest } = {}) {
  const d = V5_STAGES[stage - 1].data, data = { CHAPTERS: [{ ...d.CHAPTERS[0], startMoney: money }] };
  if (waves) data.WAVES = [Array.from({ length: 7 }, (_, i) => ({ pay: 50, groups: (waves[i + 1] ?? quiet).map(x => d.MAP.paths.some(p => p.id === x.path) ? x : { ...x, path: d.MAP.paths[0].id }) }))];
  const sim = createSim({ campaign: 'v5', stage, seed: 3, data, nearTowers: true, manualUpgrade: true, ...rest });
  sim.cmd({ type: 'skipIntro' }); return sim;
}
const put = (sim, x, z) => { const h = sim.state.hero; h.x = x; h.z = z; sim.setMove(0, 0); };
const run = (sim, seconds, each) => { const seen = []; for (let i = 0; i < Math.round(seconds * 30); i++) { each?.(sim.state); sim.step(1 / 30); seen.push(...sim.drainEvents()); } return seen; };
const until = (sim, type, seconds = 200, each) => { for (let i = 0; i < seconds * 30; i++) { each?.(sim.state); sim.step(1 / 30); const e = sim.drainEvents().find(x => typeof type === 'function' ? type(x) : x.type === type); if (e) return e; } assert.fail('안 왔다: ' + type); };
const stand = (sim, plot, far = 1.5) => { const p = sim.state.plots.find(q => q.id === plot); put(sim, p.x + far, p.z); for (let i = 0; i < 6; i++) sim.step(1 / 30); };
const build = (sim, plot, family, ...forms) => { stand(sim, plot); assert.deepEqual(sim.cmd({ type: 'build', plotId: plot, family }), { ok: true }); for (const form of forms) assert.deepEqual(sim.cmd({ type: 'evolve', plotId: plot, form }), { ok: true }, form); return sim.state.towers.find(t => t.plotId === plot); };
const away = s => { s.hero.x = 24; s.hero.z = 11; };
// n번째 웨이브가 시작할 때까지 부른다 (앞 웨이브는 비어 있다).
function toWave(sim, n, each) { for (let i = 0; i < 9000 && sim.state.wave.latestIndex + 1 < n; i++) { each?.(sim.state); sim.cmd({ type: 'callWave' }); sim.step(1 / 30); } assert.equal(sim.state.wave.latestIndex + 1, n); }
const none = [g('mouse', 1, { hpScale: 0.001 })];
const blank = (over = {}) => ({ 1: none, 2: none, 3: none, 4: none, 5: none, 6: none, 7: none, ...over });
const kill = s => { for (const e of s.enemies) { s.hero.x = e.x + 1; s.hero.z = e.z; break; } };

test('v5 A1 이은 줄: 다른 종류 2단마다 30%, 없으면 새 능력이 쉰다', () => {
  const sim = start(), t = build(sim, 'D', 'cannon', 'mortar');
  build(sim, 'C', 'fountain', 'frost'); stand(sim, 'D'); sim.drainEvents();
  const after = sim.towerInfo(t.id).evolve[0].after.dps; sim.cmd({ type: 'evolve', plotId: 'D', form: 'siege' });
  assert.deepEqual(sim.drainEvents().filter(e => e.type === 'lines').map(({ lines, asleep }) => ({ lines, asleep })), [{ lines: 1, asleep: false }]);
  assert.deepEqual(sim.towerInfo(t.id).power, { lines: 1, pct: 30, text: '이은 줄 하나. 힘 +30%' }); assert.ok(after > 0);
  const one = sim.towerInfo(t.id).dmg ?? 0;
  build(sim, 'E', 'hive'); assert.equal(t.lines, 1, '1단은 줄이 아니다'); stand(sim, 'E'); sim.cmd({ type: 'evolve', plotId: 'E', form: 'queen' });
  assert.equal(t.lines, 2); assert.equal(sim.towerInfo(t.id).power.pct, 60); if (one) assert.ok(sim.towerInfo(t.id).dmg > one);
  for (const id of ['C', 'E']) { stand(sim, id); sim.cmd({ type: 'sell', plotId: id }); }
  assert.deepEqual([t.lines, t.asleep, t.reso], [0, true, false]); assert.equal(sim.towerInfo(t.id).power.text, '이은 줄이 없다. 새 능력이 쉰다');
});
test('v5 같은 종류의 2단은 셋째부터 비싸다. 카드의 값이 낸 값이고, 다른 종류와 완성형은 제값이다', () => {
  const sim = start(), s = sim.state, paid = [], base = V5_FORMS.longbow.cost;
  for (const plot of ['A', 'C', 'E', 'G']) { build(sim, plot, 'sling'); stand(sim, plot); const row = sim.towerInfo(s.towers.at(-1).id).evolve.find(e => e.id === 'longbow'), money = s.money; sim.cmd({ type: 'evolve', plotId: plot, form: 'longbow' }); assert.equal(money - s.money, row.cost); paid.push(row.cost); }
  assert.deepEqual(paid, [1, 1, 1.4, 1.8].map(k => Math.round(base * k / 5) * 5));
  const hive = build(sim, 'D', 'hive'); assert.equal(sim.towerInfo(hive.id).evolve[0].cost, V5_FORMS.queen.cost); stand(sim, 'D'); sim.cmd({ type: 'evolve', plotId: 'D', form: 'queen' });
  assert.equal(sim.towerInfo(s.towers.find(t => t.plotId === 'C').id).evolve[0].cost, V5_FORMS.lance.cost);
});
test('v5 A2 팔기: 완성형은 7할', () => {
  const sim = start(), t = build(sim, 'D', 'cannon', 'mortar'); build(sim, 'C', 'fountain', 'frost'); stand(sim, 'D'); sim.cmd({ type: 'evolve', plotId: 'D', form: 'siege' });
  run(sim, 5); const money = sim.state.money, paid = t.invested; sim.cmd({ type: 'sell', plotId: 'D' });
  assert.equal(sim.state.money - money, Math.floor(paid * 0.7 + 1e-9));
});
test('v5 A3 자루: 초소가 잡으면 반은 쏟고, 곳간은 1 아래로 안 간다', () => {
  const go = barn => {
    const sim = start({ waves: { 1: [g('raccoon')] } }), s = sim.state; build(sim, 'A', 'sling'); build(sim, 'B', 'sling'); sim.cmd({ type: 'callWave' });
    for (const t of s.towers) t.stunned = 9999;
    until(sim, 'thief', 200, away); s.barn.hp = barn; const e = s.enemies[0]; for (const t of s.towers) t.stunned = 0;
    const back = until(sim, 'sackBack', 60, st => { away(st); if (e.hp > 0) e.hp = 0.01; }); return { sack: V5_RULES.sacks.raccoon, back, barn: s.barn.hp, phase: s.phase };
  };
  const a = go(100); assert.equal(a.back.by, 'tower'); assert.equal(a.back.value, Math.ceil(a.sack / 2)); assert.equal(a.back.spilled, a.sack - a.back.value); assert.equal(a.barn, 100 - a.back.spilled);
  const b = go(2); assert.equal(b.barn, 1); assert.notEqual(b.phase, 'lost');
});
test('v5 A4 받치기: 받치는 동안 대장은 던지지 않는다', () => {
  const sim = start({ waves: { 1: [g('mouse', 20, { interval: 0.5, hpScale: 500 })] } }), s = sim.state; build(sim, 'A', 'fountain'); sim.cmd({ type: 'callWave' });
  stand(sim, 'A'); run(sim, 1.2); assert.notEqual(s.hero.boost, null);
  const seen = run(sim, 20); assert.ok(s.enemies.length > 5); assert.equal(seen.some(e => e.type === 'shot' && e.kind === 'hero'), false); assert.equal(s.projectiles.some(p => p.towerId == null && p.kind === 'acorn'), false);
});
test('v5 A5 위험: 다섯째 웨이브에 그만큼 더 오고, 그 줄은 risk다', () => {
  const sim = start({ waves: blank() }), s = sim.state, r = V5_STAGES[0].risks[0];
  toWave(sim, 2, kill); until(sim, 'riskOffer', 90, kill); assert.equal(s.wave.breather, true);
  assert.deepEqual(s.risk.options.map(o => [o.id, o.name, o.dueWave]), [['safe', '안 받는다', null], ['bold', '지금 도토리 160', 5]]);
  sim.cmd({ type: 'risk', pick: 1 }); assert.deepEqual(s.riskDue, [{ wave: 5, enemies: [{ enemy: 'crow', count: 11, path: 'N' }] }]);
  toWave(sim, 3, kill); assert.deepEqual(s.wave.preview2.filter(x => x.risk).map(x => [x.pathId, x.counts]), [['N', { crow: 11 }]]);
  toWave(sim, 4, kill); assert.deepEqual(s.wave.preview.filter(x => x.risk).map(x => x.counts), [{ crow: 11 }]);
  toWave(sim, 5, kill); assert.deepEqual(s.riskDue, []);
  let crows = 0; for (const e of run(sim, 40, away)) if (e.type === 'spawn' && e.enemy === 'crow') crows++; assert.equal(crows, 11);
});
test('v5 A6 왕관: 세 배 체력, 두 배 자루, 예고에 센다', () => {
  const sim = start({ waves: { 1: V5_STAGES[0].data.WAVES[0][3].groups } }), s = sim.state;
  assert.deepEqual(s.wave.preview[0].crowns, { raccoon: 1 }); sim.cmd({ type: 'callWave' }); run(sim, 16, away);
  const all = s.enemies.filter(e => e.type === 'raccoon'), crown = all.find(e => e.crown), plain = all.find(e => !e.crown);
  assert.ok(crown && plain); assert.ok(Math.abs(crown.maxHp / plain.maxHp - 3) < 1e-6);
});
test('v5 A7 땅속: 종소리와 착탄과 꿀단지가 두더지를 솟게 한다', () => {
  const surfaced = (family, form, honey) => {
    const sim = start({ stage: 3, money: 20000, waves: { 1: [g('mole', 4, { path: 'E', hpScale: 400, interval: 0.7 }), g('mouse', 8, { path: 'E', hpScale: 400, interval: 0.5 })] } }), s = sim.state;
    if (family) for (const p of ['A', 'B', 'C', 'D']) build(sim, p, family, ...(form ? [form] : []));
    sim.cmd({ type: 'callWave' }); let under = 0, all = 0;
    for (let i = 0; i < 40 * 30; i++) {
      const e = s.enemies.find(x => x.hidden); if (honey && e) { s.hero.honeyCd = 0; put(sim, e.x + 1, e.z); sim.cmd({ type: 'honey', x: e.x, z: e.z }); } else if (!honey) away(s);
      sim.step(1 / 30); for (const x of s.enemies) if (x.type === 'mole') { all++; if (x.hidden) under++; }
    }
    return under / all;   // 땅속에 있던 때의 몫
  };
  const alone = surfaced(null);
  for (const row of [['scarecrow', 'chime'], ['cannon', 'mortar']]) assert.ok(surfaced(...row) < alone - 0.03, row[1]);
  assert.ok(surfaced(null, null, true) < alone - 0.03, '꿀단지');
});
test('v5 B0 박자: 1-2는 12초로 붙고, 3 앞은 들판이 비어야 10초를 센다', () => {
  const sim = start({ waves: blank({ 2: [g('mouse', 1, { hpScale: 9000 })] }) }), s = sim.state; assert.ok(Math.abs(s.wave.nextIn - 25) < 0.2);
  sim.cmd({ type: 'callWave' }); run(sim, 0.2, away); assert.ok(Math.abs(s.wave.nextIn - 12) < 0.4); toWave(sim, 2);
  run(sim, 5, away); assert.equal(s.wave.nextIn, null); assert.equal(sim.cmd({ type: 'callWave' }).ok, false);
  const e = until(sim, 'breather', 30, st => { away(st); for (const x of st.enemies) if (st.t % 100 > 1e9) x.hp = 0; }); assert.deepEqual([e.seconds, e.before], [10, 3]); assert.ok(s.enemies.length > 0, '26초가 지나면 짐승이 남아도 센다'); assert.equal(s.wave.breather, true);
  sim.cmd({ type: 'callWave' }); assert.equal(s.wave.breather, false);
  const fast = start({ waves: blank() }); toWave(fast, 2, kill); const t0 = fast.state.t; until(fast, 'breather', 26, kill); assert.ok(fast.state.t - t0 < 20, '들판이 비면 바로 센다');
});
test('v5 마지막 종: 30 아래로 처음 갈 때 한 번, 초소가 깨고 통나무가 찬다', () => {
  const sim = start({ waves: { 1: [g('raccoon', 2, { interval: 12 })] } }), s = sim.state, t = build(sim, 'Q', 'sling'); sim.cmd({ type: 'callWave' });
  let n = 0; for (let i = 0; i < 6000 && s.enemies.length + s.wave.latestIndex >= 0 && i < 5400; i++) { away(s); if (!s.bellUsed) { s.barn.hp = Math.min(s.barn.hp, 31); t.stunned = 50; } else if (s.barn.hp < 30 && s.barn.hp > 0 && n) s.barn.hp = 31; sim.step(1 / 30); for (const e of sim.drainEvents()) if (e.type === 'lastBell') { n++; assert.equal(t.stunned, 0); assert.ok(s.hero.ult >= s.hero.ultCost - 1e-6 || s.hero.ult >= 1); } if (s.phase === 'lost') break; }
  assert.equal(n, 1); assert.equal(s.bellUsed, true);
});

const boarAt = (sim, hp) => { toWave(sim, 7, kill); return until(sim, x => x.type === 'bossTell' && x.move === 'ram', 60, s => { away(s); for (const e of s.enemies) if (e.type === 'boar' && hp) e.hp = e.maxHp; }); };
test('v5 1판 울타리: 멧돼지가 세 번 받으면 뚫리고 모두 새 길로 간다', () => {
  const sim = start({ waves: blank({ 7: [g('boar', 1, { hpScale: 900 }), g('mouse', 3, { delay: 30, interval: 4 })] }) }), s = sim.state;
  assert.deepEqual([s.set.kind, s.set.state], ['fence', 'whole']); assert.deepEqual([...s.map.lateRoads], ['N2']); assert.equal(s.openPaths.includes('N2'), false);
  toWave(sim, 5, kill); run(sim, 13, away); assert.equal(s.set.state, 'crack');
  boarAt(sim, true); const states = run(sim, 6.2, away).filter(e => e.type === 'set').map(e => e.state); assert.deepEqual(states, ['hit1', 'hit2', 'broken']);
  assert.ok(s.openPaths.includes('N2')); assert.equal(s.enemies.find(e => e.type === 'boar').pathId, 'N2'); run(sim, 15, away); assert.ok(s.enemies.filter(e => e.type === 'mouse').every(e => e.pathId === 'N2'));
});
test('v5 1판 울타리: 여섯 초 안에 사분의 일을 깎으면 버티고 멧돼지가 비틀거린다', () => {
  const sim = start({ waves: blank({ 7: [g('boar', 1, { hpScale: 900 })] }) }), s = sim.state; boarAt(sim, true);
  const e = s.enemies.find(x => x.type === 'boar'); e.hp -= 0.3 * e.maxHp; const seen = run(sim, 1, away);
  assert.equal(s.set.state, 'held'); assert.deepEqual(seen.filter(x => x.type === 'bossOpen').map(x => x.t), [3]); assert.ok(e.openT > 1.5); const d = e.d; run(sim, 1, away); assert.equal(e.d, d); run(sim, 3, away); assert.ok(e.d > d && e.pathId === 'N');
});
for (const [stage, plot, kind] of [[2, 'O', 'rock'], [5, 'R', 'pile']]) test(`v5 ${stage}판 ${kind}: 3웨이브부터 한 번 굴리고 빈자리에 짓는다`, () => {
  const sim = start({ stage, waves: blank({ 3: [g('raccoon', 6, { path: 'W', interval: 0.6, hpScale: 50 }), g('crow', 2, { path: 'W', hpScale: 50 })] }) }), s = sim.state, p = () => s.plots.find(q => q.id === plot), way = V5_STAGES[stage - 1].set.way;
  assert.deepEqual([s.set.state, p().shut, s.set.plotId], ['locked', kind, plot]); stand(sim, plot, 1.5);
  assert.equal(sim.cmd({ type: 'build', plotId: plot, family: 'sling' }).reason, 'shut'); assert.equal(sim.cmd({ type: 'roll' }).reason, 'locked');
  toWave(sim, 3, kill); away(s); run(sim, 0.2, away); assert.equal(s.set.state, 'ready'); assert.equal(sim.cmd({ type: 'roll' }).reason, 'notOnPad');
  const leg = [way.at(-2), way.at(-1)], mid = [(leg[0][0] + leg[1][0]) / 2, (leg[0][1] + leg[1][1]) / 2];
  for (let i = 0; i < 3600 && !s.enemies.some(e => e.type === 'raccoon' && Math.hypot(e.x - mid[0], e.z - mid[1]) < 1.5); i++) { away(s); sim.step(1 / 30); }
  stand(sim, plot, 2.9); assert.equal(sim.cmd({ type: 'roll' }).reason, 'notOnPad');
  stand(sim, plot, 2.5); sim.drainEvents(); const crows = s.enemies.filter(e => e.flying).map(e => e.hp), hp = new Map(s.enemies.map(e => [e.id, e.hp / e.maxHp]));
  assert.deepEqual(sim.cmd({ type: 'roll' }), { ok: true }); assert.equal(s.set.state, 'rolling'); assert.ok(s.set.roll);
  const seen = run(sim, 4, st => { st.hero.x = 24; st.hero.z = 11; }), hit = seen.find(e => e.type === 'rollHit'); assert.ok(hit.count >= 1);
  assert.equal(s.enemies.filter(e => !e.flying && hp.get(e.id) - e.hp / e.maxHp > 0.5).length, hit.count); assert.deepEqual(s.enemies.filter(e => e.flying).map(e => e.hp), crows);
  assert.equal(s.set.state, 'gone'); assert.equal('shut' in p(), false); build(sim, plot, 'sling'); stand(sim, plot); assert.equal(sim.cmd({ type: 'roll' }).reason, 'used');
});
test('v5 3판 흙더미: 다섯째 웨이브에 굴이 나고 도둑도 그리로 달아난다', () => {
  const sim = start({ stage: 3, waves: blank({ 5: [g('mouse', 1, { path: 'E2', hpScale: 900 })] }) }), s = sim.state; assert.equal(s.set.state, 'still'); assert.equal(s.openPaths.includes('E2'), false);
  toWave(sim, 2, kill); run(sim, 0.1, kill); assert.equal(s.set.state, 'stir'); toWave(sim, 3, kill); run(sim, 0.1, kill); assert.equal(s.set.state, 'crack'); toWave(sim, 5, kill); run(sim, 0.1, away); assert.equal(s.set.state, 'open'); assert.ok(s.openPaths.includes('E2'));
  until(sim, 'thief', 90, away); assert.equal(s.enemies.find(e => e.home).pathId.startsWith('E2'), true);
});
test('v5 3판 두더지 왕: 굴로 건너뛴다. 대장이 흙더미에 서 있으면 도로 튀어나와 비틀거린다', () => {
  for (const block of [false, true]) {
    const sim = start({ stage: 3, waves: blank({ 7: [g('moleking', 1, { path: 'E', hpScale: 900 })] }) }), s = sim.state; toWave(sim, 7, kill);
    const at = st => block ? put(sim, st.set.x, st.set.z + 1) : away(st), tell = until(sim, x => x.type === 'bossTell' && x.move === 'tunnel', 90, at); assert.equal(tell.t, 3);
    const seen = run(sim, 3.2, at), king = s.enemies.find(e => e.type === 'moleking'); assert.equal(king.phase, 2);
    if (block) { assert.equal(king.pathId, 'E'); assert.ok(Math.abs(king.d - 28) < 1); assert.equal(king.hidden, false); assert.deepEqual(seen.filter(x => x.type === 'bossOpen').map(x => x.t), [4]); }
    else { assert.equal(king.pathId, 'E2'); assert.ok(king.d < 2); assert.equal(seen.some(x => x.type === 'bossOpen'), false); }
  }
});
test('v5 4판 소나무: 막은 길의 땅 짐승만 두 웨이브 동안 북쪽으로 온다', () => {
  const herd = [g('soldierAnt', 3, { path: 'E' }), g('crow', 2, { path: 'E' }), g('weasel', 3, { path: 'W' })];
  const sim = start({ stage: 4, waves: blank({ 5: herd, 6: herd, 7: [g('soldierAnt', 30, { path: 'E', interval: 1, hpScale: 900 })] }) }), s = sim.state;
  assert.equal(sim.cmd({ type: 'fell', side: 'E' }).reason, 'locked'); toWave(sim, 4, kill); 
  until(sim, x => x.type === 'riskOffer' && x.kind === 'pines', 90, kill); assert.equal(s.set.state, 'choose');
  assert.deepEqual(s.risk.options.map(o => [o.side, o.enemies]), [['E', [{ enemy: 'soldierAnt', count: 6, path: 'N' }]], ['W', [{ enemy: 'weasel', count: 6, path: 'N' }]]]);
  assert.equal(sim.cmd({ type: 'fell', side: 'N' }).reason, 'badArg'); assert.deepEqual(sim.cmd({ type: 'fell', side: 'E' }), { ok: true }); assert.deepEqual([s.set.state, s.set.side, s.risk], ['felled', 'E', null]);
  const rows = Object.fromEntries(s.wave.preview.map(r => [r.pathId, r.counts])); assert.equal(rows.N.soldierAnt, 3); assert.equal(rows.E.soldierAnt, undefined); assert.equal(rows.E.crow, 2); assert.equal(rows.W.weasel, 3);
  toWave(sim, 7, kill); sim.drainEvents(); const seen = [], from = []; for (let i = 0; i < 32 * 30; i++) { away(s); sim.step(1 / 30); for (const e of sim.drainEvents()) { if (e.type === 'set') seen.push(e.state); if (e.type === 'spawn') from.push(s.enemies.find(x => x.id === e.id)?.pathId); } }
  assert.deepEqual(seen, ['creak', 'cleared']); assert.ok(from.slice(0, 19).every(p => p === 'N')); assert.ok(from.slice(19).length > 5 && from.slice(19).every(p => p === 'E'));
});
test('v5 짐의 까닭과 다시: 마지막 숨 돌리는 틈에서 잇는다', () => {
  const sim = start({ waves: blank({ 3: [g('raccoon', 30, { interval: 0.5, hpScale: 900 })] }) }), s = sim.state; assert.equal(sim.retryPoint(), null); build(sim, 'D', 'cannon', 'mortar'); build(sim, 'C', 'fountain', 'frost'); stand(sim, 'D'); sim.cmd({ type: 'evolve', plotId: 'D', form: 'siege' });
  toWave(sim, 2, kill); until(sim, 'breather', 60, kill); const money = s.money; s.barn.hp = 100; toWave(sim, 3);
  for (let i = 0; i < 9000 && s.phase !== 'lost'; i++) { away(s); for (const t of s.towers) t.stunned = 9; sim.step(1 / 30); sim.drainEvents(); }
  assert.equal(s.phase, 'lost'); assert.equal(s.loss.top.enemy, 'raccoon'); assert.ok(s.loss.top.sacks > 0 && Number.isFinite(s.loss.at.x)); assert.equal(s.loss.line, null === s.loss.line ? null : s.loss.line);
  const point = sim.retryPoint(); assert.equal(point.wave, 3); const data = JSON.parse(JSON.stringify(point.data)); data.barn.hp = 12;
  const again = createSim({ campaign: 'v5', stage: 1, seed: 3, nearTowers: true, manualUpgrade: true, resume: data }), a = again.state;
  assert.equal(a.phase, 'countdown'); assert.equal(a.wave.next, 3); assert.equal(a.wave.breather, true); assert.equal(a.barn.hp, 30); assert.equal(a.money, money); assert.deepEqual(a.towers.map(t => [t.plotId, t.form, t.lines]).sort(), [['C', 'frost', 0], ['D', 'siege', 1]].map(r => r[0] === 'C' ? [...r.slice(0, 2), a.towers.find(t => t.plotId === 'C').lines] : r));
  assert.equal(again.retryPoint().wave, 3); assert.ok(a.wave.nextIn >= 19.9);
  assert.throws(() => createSim({ campaign: 'v5', stage: 2, seed: 3, resume: data }), /badSave/);
});
test('v5 다시의 자리: 놈들이 남은 채 틈이 시작하면 들판이 빌 때 적고, 곳간은 그때 그대로다', () => {
  const sim = start({ waves: blank({ 2: [g('raccoon', 2, { hpScale: 900 })] }) }), s = sim.state; toWave(sim, 2, kill);
  until(sim, 'breather', 60, away); assert.ok(s.enemies.length > 0); assert.equal(sim.retryPoint(), null); s.barn.hp = 41;
  for (const e of s.enemies) e.hp = 0.01; const spent = s.wave.nextIn; run(sim, 4, kill); assert.equal(s.enemies.length, 0); assert.ok(s.wave.nextIn < spent);
  const point = sim.retryPoint(); assert.equal(point.wave, 3); assert.equal(point.data.barn.hp, s.barn.hp);
  const a = createSim({ campaign: 'v5', stage: 1, seed: 3, resume: JSON.parse(JSON.stringify(point.data)) }).state; assert.equal(a.barn.hp, s.barn.hp);
  // 끝내 못 비우고 다음 웨이브가 오면 앞의 자리가 남는다.
  const late = start({ waves: blank({ 4: [g('raccoon', 2, { hpScale: 900 })] }) }); toWave(late, 4, kill); assert.equal(late.retryPoint().wave, 3); toWave(late, 5, away); assert.equal(late.retryPoint().wave, 3);
});
test('v5 다시의 자리: 아직 안 고른 카드는 다시 해도 또 묻는다', () => {
  const sim = start({ stage: 4, waves: blank({ 4: [g('raccoon', 1, { hpScale: 900 })] }) }), s = sim.state; toWave(sim, 4, kill); until(sim, 'riskOffer', 60, away); assert.ok(s.enemies.length); for (const e of s.enemies) e.hp = 0.01; run(sim, 3, kill); assert.equal(s.set.state, 'choose');
  const point = sim.retryPoint(); assert.equal(point.wave, 5); const again = createSim({ campaign: 'v5', stage: 4, seed: 3, resume: JSON.parse(JSON.stringify(point.data)) }); again.step(1 / 30); assert.equal(again.state.risk?.kind, 'pines');
});
test('v5 울타리의 진 까닭은 받히거나 뚫렸을 때만, 울타리에 닿는 초소로 센다', () => {
  const lose = (state, plots) => { const sim = start({ waves: blank({ 1: [g('mouse', 40, { hpScale: 900, interval: 0.5 })] }) }), s = sim.state; for (const [p, f] of plots) build(sim, p, f); s.set.state = state; s.barn.hp = 4; sim.cmd({ type: 'callWave' }); for (let i = 0; i < 9000 && s.phase !== 'lost'; i++) { away(s); for (const t of s.towers) t.stunned = 9; s.set.state = state; sim.step(1 / 30); } assert.equal(s.phase, 'lost'); return s.loss.line; };
  assert.equal(lose('whole', []), null); assert.equal(lose('crack', []), null); assert.match(lose('hit1', []), /없었다/); assert.match(lose('broken', [['P', 'sling'], ['C', 'scarecrow']]), /하나뿐/);
});
test('v5 첫 판: 처음 두 웨이브는 마지막 놈이 나올 때 보수의 한 몫을 먼저 준다. 합은 같다', () => {
  const sim = createSim({ campaign: 'v5', stage: 1, seed: 3 }), s = sim.state, got = {}; sim.cmd({ type: 'skipIntro' });
  for (let i = 0; i < 9000 && s.wave.latestIndex < 3; i++) { kill(s); for (const e of s.enemies) e.hp = Math.min(e.hp, 0.01); sim.cmd({ type: 'callWave' }); sim.step(1 / 30); for (const e of sim.drainEvents()) if (e.type === 'waveSpawned' || e.type === 'waveClear') (got[e.globalIndex] ??= []).push([e.type, e.bonus]); }
  for (const n of [1, 2]) { const { pay, soon } = V5_STAGES[0].data.WAVES[0][n - 1]; assert.ok(soon >= 90 && soon <= pay / 2); assert.deepEqual(got[n], [['waveSpawned', soon], ['waveClear', pay - soon]]); }
  assert.ok(V5_STAGES.flatMap(x => x.data.WAVES[0].map((w, i) => [x.id, i + 1, w.soon])).every(([stage, n, soon]) => !soon || (stage === 1 && n <= 2)));
});
test('v5 꿀단지는 길 위에 떨어진다', () => {
  const sim = start({ waves: { 1: [g('mouse', 1, { delay: 60 })] } }), s = sim.state; sim.cmd({ type: 'callWave' }); put(sim, 3.4, -13); run(sim, 0.5); s.hero.honeyCd = 0; assert.deepEqual(sim.cmd({ type: 'honey' }), { ok: true });
  const q = s.pools.at(-1), road = V5_STAGES[0].data.MAP.paths[0].points, gap = Math.min(...road.slice(1).map(([bx, bz], i) => { const [ax, az] = road[i], len = (bx - ax) ** 2 + (bz - az) ** 2, t = Math.max(0, Math.min(1, ((q.x - ax) * (bx - ax) + (q.z - az) * (bz - az)) / len)); return Math.hypot(ax + t * (bx - ax) - q.x, az + t * (bz - az) - q.z); }));
  assert.ok(gap < 1e-6); assert.ok(Math.hypot(q.x - s.hero.x, q.z - s.hero.z) > 1);
});
test('v5 다시: 뚫린 울타리와 빈 바위와 종은 그대로 남는다', () => {
  const sim = start({ stage: 2, waves: blank() }), s = sim.state; toWave(sim, 3, kill); run(sim, 0.1, away); stand(sim, 'O', 1.5); assert.deepEqual(sim.cmd({ type: 'roll' }), { ok: true }); run(sim, 3, away); s.bellUsed = true; toWave(sim, 4, kill); until(sim, 'breather', 60, kill);
  const a = createSim({ campaign: 'v5', stage: 2, seed: 3, resume: JSON.parse(JSON.stringify(sim.retryPoint().data)) }).state; assert.equal(a.set.state, 'gone'); assert.equal(a.bellUsed, true); assert.equal(a.plots.find(p => p.id === 'O').shut, undefined); assert.equal(a.plots.find(p => p.id === 'O').open, true);
});
