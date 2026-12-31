// 5.0.0 우두머리 여섯 (docs/V5-DIRECTION.md C): 국면, 예고, 받아치는 수, 기술의 박자, 멈추는 초소의 꼭대기.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { V5_STAGES } from '../src/data/v5/stages.js';
import { V5_BOSSES, V5_BEAT } from '../src/data/v5/bosses.js';

const DT = 1 / 30, none = [{ enemy: 'mouse', count: 1, interval: 1, delay: 0, path: 'N', elite: false, hpScale: 0.001 }];
const g = (enemy, path, { delay = 0, hpScale = 900, count = 1, interval = 1 } = {}) => ({ enemy, count, interval, delay, path, elite: false, hpScale });
const away = s => { s.hero.x = 24; s.hero.z = 11; };
const put = (s, x, z) => { s.hero.x = x; s.hero.z = z; };
// 우두머리만 오는 7웨이브까지 간다. towers: [[터, 종류, ...진화], ...].
function fight(stage, bosses, towers = []) {
  const d = V5_STAGES[stage - 1].data, fix = x => ({ ...x, path: d.MAP.paths[0].id });
  const data = { CHAPTERS: [{ ...d.CHAPTERS[0], startMoney: 30000 }], WAVES: [Array.from({ length: 7 }, (_, i) => ({ pay: 0, groups: i < 6 ? none.map(fix) : bosses }))] };
  const sim = createSim({ campaign: 'v5', stage, seed: 3, nearTowers: true, manualUpgrade: true, data }), s = sim.state;
  sim.cmd({ type: 'skipIntro' });
  for (const [plotId, family, ...forms] of towers) {
    const p = s.plots.find(q => q.id === plotId); put(s, p.x + 1.5, p.z); for (let i = 0; i < 5; i++) sim.step(DT);
    assert.deepEqual(sim.cmd({ type: 'build', plotId, family }), { ok: true }, plotId); for (const form of forms) assert.deepEqual(sim.cmd({ type: 'evolve', plotId, form }), { ok: true }, form);
  }
  for (let i = 0; i < 9000 && s.wave.latestIndex < 6; i++) { const e = s.enemies[0]; if (e) put(s, e.x + 1, e.z); sim.cmd({ type: 'callWave' }); sim.step(DT); }
  assert.equal(s.wave.latestIndex, 6); sim.drainEvents(); return sim;
}
const boss = (s, type) => s.enemies.find(e => e.type === type && e.boss);
function run(sim, seconds, each = away) { const seen = []; for (let i = 0; i < Math.round(seconds * 30); i++) { each(sim.state); sim.step(DT); for (const e of sim.drainEvents()) seen.push({ ...e, at: sim.state.t }); } return seen; }
function until(sim, ok, seconds = 120, each = away) { for (let i = 0; i < seconds * 30; i++) { each(sim.state); sim.step(DT); const e = sim.drainEvents().find(ok); if (e) return e; } assert.fail('안 왔다'); }
const tells = move => e => e.type === 'bossTell' && e.move === move;
const off = s => s.towers.filter(t => t.stunned > 0 || t.disabled > 0).length;
const ROSTER = [[1, 'boar', 'N'], [2, 'crowking', 'W'], [3, 'moleking', 'E'], [4, 'hedgeking', 'N']];

test('v5 보스: 기술 사이는 4초가 넘고 예고한 초소만, 셋까지만 멈춘다', () => {
  for (const [stage, type, path] of ROSTER) {
    const plots = V5_STAGES[stage - 1].data.MAP.plots.filter(p => p.id !== 'O' && p.id !== 'R').map(p => [p.id, 'cannon']), sim = fight(stage, [g(type, path)], plots), s = sim.state, starts = []; let last = null;
    for (let i = 0; i < 45 * 30; i++) {
      away(s); sim.step(DT); assert.ok(off(s) <= 3, type + ' ' + off(s));
      for (const e of sim.drainEvents()) {
        if (e.type === 'bossTell') { assert.ok(e.t >= 1 - 1e-9 && Number.isFinite(e.x + e.z + e.r) && e.id === boss(s, type).id); if (e.move !== 'quills' || type !== 'hedgeking') starts.push(s.t); if (e.towers) last = e.towers; }   // 구른 끝의 가시는 구르기와 한 기술이다
        if (e.type === 'stun') for (const id of e.towerIds) assert.ok(last.includes(id));
        if (e.type === 'disable') assert.ok(last.includes(e.towerId));
      }
    }
    assert.ok(starts.length >= 3, type); starts.slice(1).forEach((t, i) => assert.ok(t - starts[i] >= V5_BEAT - 0.01, `${type} ${t - starts[i]}`));
  }
});
test('v5 5판: 두 우두머리의 기술도 4초를 띄우고 넷까지만 멈춘다', () => {
  const plots = V5_STAGES[4].data.MAP.plots.filter(p => p.id !== 'R').map(p => [p.id, 'cannon']), sim = fight(5, [g('antking', 'W'), g('bear', 'N', { delay: 9 })], plots), s = sim.state, starts = [], who = new Set(); let most = 0;
  for (let i = 0; i < 55 * 30; i++) { away(s); sim.step(DT); most = Math.max(most, off(s)); for (const e of sim.drainEvents()) if (e.type === 'bossTell') { starts.push(s.t); who.add(e.enemy); } }
  assert.equal(most, 4); assert.equal(who.size, 2); starts.slice(1).forEach((t, i) => assert.ok(t - starts[i] >= V5_BEAT - 0.01));
});
test('v5 멧돼지: 돌진하다 꿀을 밟으면 2초 눕고, 30%에 버티고 내달린다', () => {
  const sim = fight(1, [g('boar', 'N')]), s = sim.state; const t = until(sim, tells('charge')); assert.ok(t.line.length >= 2);
  let honey = false; const open = until(sim, e => e.type === 'bossOpen', 4, st => { const e = boss(st, 'boar'); if (!honey) { put(st, e.x + 1, e.z); st.hero.honeyCd = 0; honey = sim.cmd({ type: 'honey', targetId: e.id }).ok; } });
  assert.equal(open.t, 2); const d = boss(s, 'boar').d; run(sim, 1.5); assert.equal(boss(s, 'boar').d, d);
  s.pools.length = 0;   // 자란 대장의 꿀은 길에 더 오래 남는다
  boss(s, 'boar').hp *= 0.29; const p = until(sim, e => e.type === 'bossPhase'); assert.deepEqual([p.phase, p.move], [3, 'sprint']);
  const a = boss(s, 'boar').d; run(sim, 0.9); assert.ok(Math.abs(boss(s, 'boar').d - a) < 0.1, '버틴다'); run(sim, 2); assert.ok(boss(s, 'boar').d - a > 3.8, '내달린다');
});
test('v5 까마귀 왕: 바위에 앉으면 땅 초소가 치고, 굴리면 5초 떨어진다', () => {
  const sim = fight(2, [g('crowking', 'W')], [['K', 'cannon'], ['L', 'cannon']]), s = sim.state, p = until(sim, tells('perch')); assert.deepEqual([p.x, p.z, p.t], [0, -7.2, 2]);
  const by = st => put(st, 1.6, -7.2); run(sim, 2.2, by); const e = boss(s, 'crowking'); assert.ok(Math.hypot(e.x, e.z + 7.2) < 0.1); assert.equal(e.flying, false); assert.equal(e.phase, 2);
  const hits = run(sim, 2, by).filter(x => x.type === 'hit' && x.id === e.id && x.dtype === 'blast'); assert.ok(hits.length > 0, '땅 초소가 친다');
  assert.deepEqual(sim.cmd({ type: 'roll' }), { ok: true }); const seen = run(sim, 0.2, by); assert.equal(seen.find(x => x.type === 'bossOpen')?.t, 5); assert.ok(e.openT > 4);
  run(sim, 7); assert.equal(e.flying, true); assert.equal(e.openT, 0); const d = e.d; run(sim, 1); assert.ok(e.d > d);
});
test('v5 까마귀 왕: 거의 다 내려앉았을 때 굴려도 떨어진다. 이르면 바위만 없어진다', () => {
  const roll = wait => { const sim = fight(2, [g('crowking', 'W')], [['K', 'cannon'], ['L', 'cannon']]), s = sim.state, by = st => put(st, 1.6, -7.2); until(sim, tells('perch')); run(sim, wait, by); assert.equal(boss(s, 'crowking').flying, true); assert.deepEqual(sim.cmd({ type: 'roll' }), { ok: true }); const seen = run(sim, 0.3, by), e = boss(s, 'crowking'); return { t: seen.find(x => x.type === 'bossOpen')?.t, flying: e.flying }; };
  assert.deepEqual(roll(1.4), { t: 5, flying: false }); assert.deepEqual(roll(0.5), { t: undefined, flying: true });
});
test('v5 까마귀 왕: 바위가 없으면 M·N·O의 초소에 앉아 6초 멈춘다', () => {
  const sim = fight(2, [g('crowking', 'W')], [['M', 'cannon']]), s = sim.state; put(s, 1.6, -7.2); run(sim, 0.2, st => put(st, 1.6, -7.2)); assert.deepEqual(sim.cmd({ type: 'roll' }), { ok: true });
  const t = s.towers[0], p = until(sim, tells('perch')); assert.deepEqual(p.towers, [t.id]); run(sim, 2.1); assert.ok(t.stunned > 5.5); run(sim, 4); assert.ok(t.stunned > 0); assert.equal(boss(s, 'crowking').flying, false);
});
test('v5 까마귀 왕: 내달릴 때만 포획망이 한 번 떨어뜨리고, 까마귀는 넷 한 번이다', () => {
  const sim = fight(2, [g('crowking', 'W')], [['L', 'dandelion', 'net'], ['K', 'dandelion', 'net'], ['M', 'dandelion', 'net'], ['B', 'dandelion', 'net'], ['A', 'dandelion', 'net']]), s = sim.state;
  let down = 0; const watch = seen => { down += seen.filter(e => e.type === 'status' && e.status === 'grounded' && e.on && e.id === boss(s, 'crowking')?.id).length; return seen; };
  watch(run(sim, 7)); assert.equal(down, 0); boss(s, 'crowking').hp *= 0.29; const seen = watch(run(sim, 14)); assert.equal(down, 1);
  assert.equal(seen.filter(e => e.type === 'spawn' && e.enemy === 'crow').length, 4);
});
test('v5 두더지 왕: 셋을 묻고, 35%부터는 3초마다 둘을 묻는다', () => {
  const plots = V5_STAGES[2].data.MAP.plots.map(p => [p.id, 'cannon']), sim = fight(3, [g('moleking', 'E')], plots), s = sim.state;
  until(sim, tells('burrow')); boss(s, 'moleking').hp *= 0.34; const seen = run(sim, 32), p = seen.find(e => e.type === 'bossPhase' && e.phase === 3); assert.equal(p.move, 'burrow');
  const late = seen.filter(e => tells('burrow')(e) && e.at > p.at + 7); assert.ok(late.length >= 3); assert.ok(late.every(e => (e.towers?.length ?? 0) <= 2)); assert.ok(late.some((e, i) => i && Math.abs(e.at - late[i - 1].at - 6) < 0.1));
});
test('v5 고슴도치 대왕: 가시밭을 구르다 꿀이나 격류에 닿으면 뒤집히고 가시를 못 쏜다', () => {
  for (const how of ['honey', 'torrent', null]) {
    const sim = fight(4, [g('hedgeking', 'N')], [['C', 'cannon'], ...(how === 'torrent' ? [['D', 'fountain', 'torrent'], ['B', 'fountain', 'torrent']] : [['D', 'cannon']])]), s = sim.state;
    const t = until(sim, tells('thorns')); assert.ok(t.line.length >= 2); assert.equal(boss(s, 'hedgeking').phase, 2); assert.ok(boss(s, 'hedgeking').d >= V5_BOSSES.hedgeking.at);
    let used = false; const seen = run(sim, 6.6, st => { const e = boss(st, 'hedgeking'); if (how === 'honey' && !used && e.d > 33.5) { put(st, e.x + 1, e.z); st.hero.honeyCd = 0; used = sim.cmd({ type: 'honey', targetId: e.id }).ok; } else away(st); });
    assert.equal(seen.some(e => e.type === 'bossOpen' && e.t === 4), how !== null, String(how)); assert.equal(seen.some(e => e.type === 'stun'), how === null, String(how));
  }
});
test('v5 고슴도치 대왕: 구를 때는 번개가 듣고, 30%에 가시비가 둘로 나뉘어 온다', () => {
  const plots = ['A', 'B', 'C', 'D', 'M', 'P', 'J'].map(p => [p, 'cannon']), sim = fight(4, [g('hedgeking', 'N')], plots), s = sim.state; until(sim, tells('roll')); run(sim, 5);
  boss(s, 'hedgeking').hp *= 0.29; const seen = run(sim, 24), rain = seen.find(e => e.type === 'bossPhase' && e.phase === 3), after = seen.filter(e => tells('quills')(e) && e.at >= rain.at - 0.01);
  assert.equal(rain.move, 'quills'); assert.equal(after[0].towers.length, 3); assert.ok(after[1].towers.length <= 2 && Math.abs(after[1].at - after[0].at - 4) < 0.1);
});
test('v5 개미왕: 반에서 서쪽 개미 열둘, 곰보다 먼저 잡으면 행렬이 흩어지고 도토리 150', () => {
  const sim = fight(5, [g('antking', 'W'), g('bear', 'N', { delay: 1 }), g('ant', 'W', { delay: 14, count: 20, interval: 0.4 })]), s = sim.state;
  run(sim, 2); boss(s, 'antking').hp *= 0.49; const seen = run(sim, 9), spawned = seen.filter(e => e.type === 'spawn' && e.enemy === 'ant'); assert.ok(seen.some(e => e.type === 'bossPhase' && e.move === 'column')); assert.ok(spawned.length >= 10 && spawned.every(e => e.pathId === 'W'));
  run(sim, 6); const e = boss(s, 'antking'), money = s.money; e.hp = 0.01; const fall = run(sim, 1, st => { if (e.hp > 0) { put(st, e.x + 1, e.z); st.hero.honeyCd = 0; } }); let down = fall.find(x => x.type === 'bossDown'); if (!down) down = until(sim, x => x.type === 'bossDown', 20, st => put(st, e.x + 1, e.z));
  assert.equal(down.reward, 150); assert.ok(s.money >= money + 150); const quiet = run(sim, 6.8); assert.equal(quiet.filter(x => x.type === 'spawn' && x.enemy === 'ant').length, 0); assert.ok(run(sim, 8).some(x => x.type === 'spawn' && x.enemy === 'ant'));
});
test('v5 대왕 곰: 66%에 울부짖고, 30%에 빨라지며 개미는 한 번뿐이다', () => {
  const sim = fight(5, [g('bear', 'N'), g('mouse', 'W', { delay: 6 })]), s = sim.state, pace = () => { const m = s.enemies.find(x => x.type === 'mouse'), d = m.d; run(sim, 1); return m.d - d; };
  run(sim, 8); const slow = pace(); boss(s, 'bear').hp *= 0.6; const roar = until(sim, tells('roar')); assert.equal(roar.t, 1.5); run(sim, 1.7); assert.ok(Math.abs(pace() / slow - 1.2) < 0.02);
  const walk = () => { const e = boss(s, 'bear'), d = e.d; run(sim, 1); return e.d - d; }, plain = walk(); boss(s, 'bear').hp *= 0.45; until(sim, e => e.type === 'bossPhase' && e.phase === 3); assert.ok(Math.abs(walk() / plain - 1.4) < 0.02);
  assert.equal(run(sim, 25).filter(e => e.type === 'spawn' && e.enemy === 'ant').length + s.enemies.filter(e => e.type === 'ant').length >= 12, true);
});
