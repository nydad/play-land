// 5.0.0 규칙 (docs/V5.md §1, §4): 진화와 거절, 이음, 값, 도둑, 보스, 대장의 받침, 위험, 일찍 부르기, 재도전, 메달, 진행 저장.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { V5_STAGES } from '../src/data/v5/stages.js';
import { V5_FORMS } from '../src/data/v5/towers.js';
import { V5_RULES } from '../src/data/v5/tuning.js';
import { V5_KEY, readProgress, recordClear, unlocked, medalCount } from '../src/game/v5-progress.js';
import { play, planner } from '../tools/v5-bots.mjs';

const base = V5_STAGES[0].data;
const g = (enemy, count, interval = 1, hpScale = 1, path = 'N') => ({ enemy, count, interval, delay: 0, path, elite: false, hpScale });
function start({ stage = 1, money = null, waves = null, links = null } = {}) {
  const d = V5_STAGES[stage - 1].data, data = {};
  if (waves) data.WAVES = [waves.map(groups => ({ pay: 50, groups }))];
  if (money !== null || waves) data.CHAPTERS = [{ ...d.CHAPTERS[0], startMoney: money ?? d.CHAPTERS[0].startMoney }];
  if (links) data.MAP = { ...d.MAP, links };
  const sim = createSim({ campaign: 'v5', stage, seed: 3, data, nearTowers: true, manualUpgrade: true });
  sim.cmd({ type: 'skipIntro' }); return sim;
}
const stand = (sim, plot, far = 1.5) => { const p = sim.state.plots.find(q => q.id === plot); sim.state.hero.x = p.x + far; sim.state.hero.z = p.z; sim.setMove(0, 0); for (let i = 0; i < 6; i++) sim.step(1 / 30); };
const build = (sim, plot, family, ...forms) => { stand(sim, plot); assert.deepEqual(sim.cmd({ type: 'build', plotId: plot, family }), { ok: true }); for (const form of forms) assert.deepEqual(sim.cmd({ type: 'evolve', plotId: plot, form }), { ok: true }, form); return sim.state.towers.find(t => t.plotId === plot); };
const run = (sim, seconds, each) => { const seen = []; for (let i = 0; i < seconds * 30; i++) { each?.(sim.state); sim.step(1 / 30); seen.push(...sim.drainEvents()); } return seen; };
const cost = (sim, plot, family) => sim.buildOptions(plot).find(o => o.family === family).cost;

test('v5 진화: 갈래, 완성형, 거절하는 까닭 다섯', () => {
  const sim = start({ money: 5000 }), s = sim.state;
  build(sim, 'D', 'cannon');
  const why = (plotId, form) => sim.cmd({ type: 'evolve', plotId, form }).reason;
  assert.equal(why('D', 'lens'), 'badArg'); assert.equal(why('D', 'siege'), 'badArg', '갈래를 건너뛰지 못한다'); assert.equal(why('E', 'mortar'), 'notOnPad');
  assert.deepEqual(sim.cmd({ type: 'evolve', plotId: 'D', form: 'mortar' }), { ok: true });
  assert.equal(why('D', 'siege'), 'needsNeighbour');
  build(sim, 'C', 'sling'); stand(sim, 'D'); assert.equal(why('D', 'siege'), 'needsNeighbour', '1단 이웃은 못 연다');
  stand(sim, 'C'); sim.cmd({ type: 'evolve', plotId: 'C', form: 'repeater' });
  stand(sim, 'D'); sim.drainEvents(); const before = s.money, row = sim.towerInfo(s.towers[0].id).evolve[0];
  assert.equal(row.ok, true); assert.equal(row.partner, 'fountain'); assert.equal(row.partnerReady, false);
  assert.deepEqual(sim.cmd({ type: 'evolve', plotId: 'D', form: 'siege' }), { ok: true });
  assert.equal(before - s.money, row.cost); assert.equal(s.towers[0].level, 3); assert.equal(s.towers[0].reso, false);
  assert.deepEqual(sim.drainEvents().filter(e => e.type === 'evolve').map(e => [e.family, e.form, e.level, e.plotId]), [['cannon', 'siege', 3, 'D']]);
  build(sim, 'E', 'cannon', 'scatter'); assert.equal(why('E', 'shrapnel'), 'unique');
  s.money = 0; stand(sim, 'C'); assert.equal(why('C', 'gale'), 'money');
});
test('v5 이음: 짝이 오면 공명하고, 팔면 공명만 쉰다', () => {
  const sim = start({ money: 6000 }), s = sim.state, t = build(sim, 'D', 'cannon', 'mortar');
  build(sim, 'C', 'fountain', 'frost'); stand(sim, 'D'); sim.drainEvents(); sim.cmd({ type: 'evolve', plotId: 'D', form: 'siege' });
  assert.equal(t.reso, true); assert.deepEqual(sim.drainEvents().filter(e => e.type === 'resonance').map(e => e.on), [true]);
  assert.equal(sim.towerInfo(t.id).resonance.active, true);
  stand(sim, 'C'); sim.cmd({ type: 'sell', plotId: 'C' });
  assert.equal(t.reso, false); assert.equal(t.level, 3); assert.equal(t.form, 'siege');
  assert.deepEqual(sim.drainEvents().filter(e => e.type === 'resonance').map(e => e.on), [false]);
});
test('v5 값: 첫 초소는 싸고 다음은 비싸며, 90%를 돌려받고 곧바로 무르면 다 돌려받는다', () => {
  const sim = start({ money: 5000 }), s = sim.state, seen = [];
  assert.equal(sim.buildOptions('D').find(o => o.family === 'sling').firstDiscount, 0.2);
  for (const plot of ['A', 'B', 'C', 'D', 'E', 'F']) { seen.push(cost(sim, plot, 'sling')); build(sim, plot, 'sling'); }
  assert.deepEqual(seen, [80, 100, 115, 135, 170, 220]);
  const money = s.money; sim.cmd({ type: 'sell', plotId: 'F' }); assert.equal(s.money - money, 220, '무르기');
  stand(sim, 'E'); run(sim, 5); const later = s.money; sim.cmd({ type: 'sell', plotId: 'E' }); assert.equal(s.money - later, Math.floor(170 * 0.9));
});
test('v5 도둑: 자루를 물고 돌아서고, 굴에 닿아야 곳간이 준다. 지갑은 따로다', () => {
  const sim = start({ waves: [[g('mouse', 1)], [g('mouse', 1)]] }), s = sim.state;
  sim.cmd({ type: 'callWave' });
  const far = st => { st.hero.x = 24; st.hero.z = 11; };
  let events = [], money = null;
  while (!events.some(e => e.type === 'thief') && s.t < 120) { events = run(sim, 0.1, far); money = s.money; }
  const thief = events.find(e => e.type === 'thief');
  assert.equal(thief.sack, V5_RULES.sacks.mouse); assert.equal(s.barn.hp, 100); assert.ok(s.enemies[0].home && s.enemies[0].sack === 4);
  while (!events.some(e => e.type === 'sackLost') && s.t < 240) events = run(sim, 0.1, far);
  assert.equal(events.find(e => e.type === 'sackLost').value, 4); assert.equal(s.barn.hp, 96); assert.equal(s.money - money >= 0, true);
});
test('v5 도둑: 잡으면 자루가 돌아온다', () => {
  const sim = start({ waves: [[g('mouse', 1)], [g('mouse', 1)]] }), s = sim.state;
  sim.cmd({ type: 'callWave' });
  let events = [];
  while (!events.some(e => e.type === 'thief') && s.t < 120) events = run(sim, 0.1, st => { st.hero.x = 24; st.hero.z = 11; });
  const back = run(sim, 20, st => { const e = st.enemies[0]; if (e) { st.hero.x = e.x + 1; st.hero.z = e.z; } }).find(e => e.type === 'sackBack');
  assert.equal(back.by, 'hero'); assert.equal(back.spilled, 0); assert.ok(back.left > 0); assert.equal(back.value, 4); assert.equal(s.barn.hp, 100);
});
test('v5 보스: 남은 체력만큼만 문다', () => {
  const bite = share => {
    const sim = start({ waves: [[g('boar', 1)], [g('mouse', 1)]] }), s = sim.state; sim.cmd({ type: 'callWave' });
    let leak = null;
    while (!leak && s.t < 240) leak = run(sim, 0.1, st => { st.hero.x = 24; st.hero.z = 11; const e = st.enemies[0]; if (e) e.hp = e.maxHp * share; }).find(e => e.type === 'leak');
    return leak.bite;
  };
  assert.equal(bite(1), V5_RULES.bossBite.boar); assert.equal(bite(0.5), V5_RULES.bossBite.boar / 2); assert.equal(bite(0.02), V5_RULES.bossBiteMin);
});
test('v5 대장: 1초 서 있으면 가까운 초소 하나만 받친다', () => {
  const sim = start({ money: 3000 }), s = sim.state, t = build(sim, 'D', 'sling');
  stand(sim, 'D'); run(sim, 1.2); assert.equal(s.hero.boost, t.id); assert.equal(sim.towerInfo(t.id).boosted, true);
  sim.setMove(1, 0); run(sim, 0.3); assert.equal(s.hero.boost, null);
});
test('v5 위험: 셋째 웨이브 앞에 묻고, 받으면 도토리는 바로, 짐승은 다섯째 웨이브에 온다', () => {
  const offer = pick => {
    const sim = start(), s = sim.state; let asked = null;
    for (let i = 0; i < 4000 && !asked; i++) { s.barn.hp = 100; if (s.wave.canCall && s.wave.next < 3) sim.cmd({ type: 'callWave' }); for (const e of s.enemies) if (e.d > 4) e.hp = 0.001; sim.step(1 / 30); asked = sim.drainEvents().find(e => e.type === 'riskOffer') ?? null; for (const e of s.enemies) { s.hero.x = e.x; s.hero.z = e.z; break; } }
    assert.ok(asked, '물음이 온다'); const money = s.money, count = () => s.wave.preview.reduce((n, r) => n + Object.values(r.counts).reduce((a, b) => a + b, 0), 0), before = count();
    assert.equal(s.risk.options.length, 2); assert.deepEqual(sim.cmd({ type: 'risk', pick: 5 }).ok, false);
    assert.deepEqual(sim.cmd({ type: 'risk', pick }), { ok: true }); assert.equal(s.risk, null);
    const due = s.riskDue.map(r => ({ ...r })), extra = rows => rows.filter(r => r.risk).reduce((n, r) => n + Object.values(r.counts).reduce((a, b) => a + b, 0), 0), later = extra(s.wave.preview2);
    return { gain: s.money - money, more: count() - before, later, due: due.map(r => r.wave), wave: asked.wave };
  };
  const bold = offer(1), safe = offer(0), r = V5_STAGES[0].risks[0];
  assert.deepEqual(bold, { gain: r.reward.acorns, more: 0, later: 0, due: [5], wave: 3 }); assert.deepEqual(safe, { gain: 0, more: 0, later: 0, due: [], wave: 3 });
});
test('v5 일찍 부르기: 남은 초만큼 꿀단지와 통나무가 돌아온다', () => {
  const sim = start({ waves: [[g('mouse', 1, 1, 0.01)], [g('mouse', 1)], [g('mouse', 1)]] }), s = sim.state;
  sim.cmd({ type: 'callWave' });
  for (let i = 0; i < 1800 && s.phase !== 'countdown'; i++) { const e = s.enemies[0]; if (e) { s.hero.x = e.x + 1; s.hero.z = e.z; } sim.step(1 / 30); }
  assert.equal(s.phase, 'countdown'); s.hero.honeyCd = 100; s.hero.ult = 0; run(sim, 0.1); const seconds = s.wave.nextIn;
  const left = s.hero.honeyCd, ult = s.hero.ult; sim.cmd({ type: 'callWave' });
  assert.ok(seconds > 5 && left - s.hero.honeyCd >= seconds - 0.1 && s.hero.ult >= ult + (seconds - 0.1) / V5_RULES.ultSeconds, `${left} ${s.hero.honeyCd} ${s.hero.ult}`);
});
test('v5 재도전: 웨이브 처음의 갈래와 공명이 그대로 온다', () => {
  const sim = start({ money: 6000, waves: [[g('mouse', 3)], [g('mouse', 60, 0.1, 400)], [g('mouse', 1)]] }), s = sim.state;
  build(sim, 'D', 'cannon', 'mortar'); build(sim, 'C', 'fountain', 'frost'); stand(sim, 'D'); sim.cmd({ type: 'evolve', plotId: 'D', form: 'siege' });
  sim.cmd({ type: 'callWave' });
  for (let i = 0; i < 12000 && s.phase !== 'lost'; i++) { s.hero.x = 24; s.hero.z = 11; sim.step(1 / 30); sim.drainEvents(); }
  assert.equal(s.phase, 'lost');
  assert.deepEqual(sim.cmd({ type: 'retry', from: 'wave' }), { ok: true });
  const t = sim.state.towers.find(x => x.plotId === 'D');
  assert.equal(t.form, 'siege'); assert.equal(t.level, 3); assert.equal(t.reso, true); assert.equal(sim.state.barn.hp, 100);
});
test('v5 카드와 예보: 짓기 카드, 이음, 앞뒤 숫자, 다음다음 웨이브', () => {
  const sim = start({ stage: 2, money: 3000 }), s = sim.state;
  build(sim, 'K', 'hive');
  const near = s.links.find(l => l.includes('K')).find(id => id !== 'K'), row = sim.buildOptions(near).find(o => o.family === 'sling');
  for (const key of ['family', 'cost', 'firstDiscount', 'job', 'beats', 'loses', 'linksHere']) assert.ok(key in row, key);
  assert.deepEqual(row.linksHere.map(l => [l.plotId, l.opens]), [['K', true]]); assert.deepEqual(row.linksHere[0].mine, ['lance']); assert.deepEqual(row.linksHere[0].theirs, ['venom']);
  const info = sim.towerInfo(s.towers[0].id); assert.equal(info.evolve.length, 2);
  for (const e of info.evolve) { assert.ok(e.before.dps > 0 && e.after.dps > e.before.dps, e.id); assert.ok(e.finale.name && e.partner && e.resoText); }
  assert.ok(s.wave.preview.length && s.wave.preview2.length && Object.values(s.wave.preview2[0].counts)[0] > 0);
});
test('v5 한 판: 생각하는 봇이 첫 판을 깨고, 같은 씨앗은 같은 판이다', () => {
  let clear = null;
  const go = () => play({ stage: 1, seed: 1, think: planner(), watch: e => { if (e.type === 'chapterClear') clear = e; } }), a = go(), b = go();
  assert.equal(a.won, true); assert.deepEqual(a, b);
  assert.equal(clear.stage, 1); assert.equal(clear.medals.clear, true); assert.equal(clear.medals.barn, clear.barn >= 80); assert.equal(typeof clear.medals.special, 'boolean');
});
test('v5 진행: 앞 판을 깨야 열리고, 딴 메달은 잃지 않으며, 저장이 막혀도 던지지 않는다', () => {
  const box = new Map(), storage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
  let p = readProgress(storage); assert.equal(unlocked(p, 1), true); assert.equal(unlocked(p, 2), false);
  assert.deepEqual(recordClear({ stage: 1, medals: { clear: true, barn: true, special: false }, barn: 88 }, storage).fresh, ['clear', 'barn']);
  assert.deepEqual(recordClear({ stage: 1, medals: { clear: true, barn: false, special: true }, barn: 40 }, storage).fresh, ['special']);
  p = readProgress(storage); assert.equal(unlocked(p, 2), true); assert.equal(medalCount(p), 3); assert.equal(p.stages[1].best, 88); assert.deepEqual([...box.keys()], [V5_KEY]);
  box.set(V5_KEY, '{nope'); assert.deepEqual(readProgress(storage).stages, {});
  const shut = { getItem() { throw Error('x'); }, setItem() { throw Error('x'); } }; assert.equal(recordClear({ stage: 1, medals: { clear: true }, barn: 9 }, shut).saved, false);
});
test('v5 명령은 다른 캠페인에서 거절한다', () => {
  const sim = createSim({ seed: 1 }); for (const cmd of [{ type: 'evolve', plotId: 'A', form: 'lens' }, { type: 'risk', pick: 0 }, { type: 'roll' }, { type: 'fell', side: 'E' }]) assert.equal(sim.cmd(cmd).reason, 'badArg');
  assert.ok(V5_FORMS.lens);
});

test('5.0.1 무르기: 진화는 4초 안에 고르기 전으로 돌아가고, 도토리도 다 돌아온다', () => {
  const sim = start({ money: 5000 }), s = sim.state;
  build(sim, 'D', 'sling'); stand(sim, 'D'); const t = s.towers[0], before = s.money, invested = t.invested;
  assert.equal(sim.cmd({ type: 'undoEvolve', plotId: 'D' }).reason, 'used', '진화한 적이 없으면 무를 것도 없다');
  for (const form of ['longbow', 'repeater']) {
    assert.deepEqual(sim.cmd({ type: 'evolve', plotId: 'D', form }), { ok: true }); assert.equal(t.form, form); assert.ok(s.money < before);
    assert.deepEqual(sim.cmd({ type: 'undoEvolve', plotId: 'D' }), { ok: true });
    assert.deepEqual([t.level, t.form, s.money, t.invested], [1, null, before, invested]);
  }
  assert.equal(sim.cmd({ type: 'undoEvolve', plotId: 'D' }).reason, 'used', '두 번 무르지 않는다');
  sim.cmd({ type: 'evolve', plotId: 'D', form: 'longbow' }); const at = s.t; while (s.t - at < 4.1) sim.step(1 / 60); stand(sim, 'D');
  assert.equal(sim.cmd({ type: 'undoEvolve', plotId: 'D' }).reason, 'used', '4초가 지나면 정해진 것이다');
  assert.equal(createSim({ seed: 1 }).cmd({ type: 'undoEvolve', plotId: 'A' }).reason, 'badArg', '옛 본편에는 없다');
});
