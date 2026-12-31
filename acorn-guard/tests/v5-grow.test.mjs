// 5.1.0 한 판 안에서 자란다 (docs/V5-GROWTH.md §1, §4, §7): 자료, 점수와 레벨, 비법 고르기, 선물, 위험 카드, 덧대기, 전적, 싹쓸이, 몰아치기, 저장.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { V5_STAGES } from '../src/data/v5/stages.js';
import { V5_RULES } from '../src/data/v5/tuning.js';
import { waryCuts } from '../src/sim/v5.js';
import { V5_FORMS } from '../src/data/v5/towers.js';
import { V5_GROW as G, V5_GROW_EVENTS } from '../src/data/v5/grow.js';
import { SECRETS, SECRET_ORDER, FIRST_THREE, matesOf } from '../src/data/v5/secrets.js';
import { ENEMIES } from '../src/data/enemies.js';
import { V5_SILENT, V5_CUES } from '../src/audio/v5.js';
import { play, planner } from '../tools/v5-bots.mjs';

const DT = 1 / 30;
const g = (enemy, count, interval = 1, { hpScale = 0.001, elite = false, delay = 0, path = 'N' } = {}) => ({ enemy, count, interval, delay, path, elite, hpScale });
function start({ stage = 1, waves = null, money = 30000, seed = 3, ...rest } = {}) {
  const d = V5_STAGES[stage - 1].data, data = { CHAPTERS: [{ ...d.CHAPTERS[0], startMoney: money }], ...(waves && { WAVES: [waves.map(groups => ({ pay: 0, groups }))] }) };
  const sim = createSim({ campaign: 'v5', stage, seed, data, nearTowers: true, manualUpgrade: true, ...rest }); sim.cmd({ type: 'skipIntro' }); return sim;
}
const put = (sim, plotId) => { const s = sim.state, p = s.plots.find(q => q.id === plotId); s.hero.x = p.x + 1.5; s.hero.z = p.z; sim.setMove(0, 0); for (let i = 0; i < 6; i++) sim.step(DT); };
const build = (sim, plotId, family, ...forms) => { put(sim, plotId); assert.deepEqual(sim.cmd({ type: 'build', plotId, family }), { ok: true }); for (const form of forms) assert.deepEqual(sim.cmd({ type: 'evolve', plotId, form }), { ok: true }, form); return sim.state.towers.find(t => t.plotId === plotId); };
const run = (sim, seconds, each) => { const seen = []; for (let i = 0; i < Math.round(seconds * 30); i++) { each?.(sim.state); sim.step(DT); for (const e of sim.drainEvents()) seen.push({ ...e, at: sim.state.t }); } return seen; };
const until = (sim, ok, seconds = 60, each) => { for (let i = 0; i < seconds * 30; i++) { each?.(sim.state); sim.step(DT); const e = sim.drainEvents().find(ok); if (e) return e; } assert.fail('안 왔다'); };
const chase = s => { const e = s.enemies.find(x => !x.boss); if (e) { s.hero.x = e.x + 1; s.hero.z = e.z; } };
const wallAt = path => [g('beetle', 9, 1, { hpScale: 900, path })], wall = wallAt('N');   // 끝까지 안 나오는 7웨이브: 점수 합만 크게 한다

test('자라는 자료: 숫자, 비법 열여덟, 이벤트 이름, 쉬운 이름', () => {
  assert.equal(Object.keys(SECRETS).length, 18); assert.deepEqual([...SECRET_ORDER].sort(), Object.keys(SECRETS).sort());
  for (const [id, r] of Object.entries(SECRETS)) {
    assert.equal(r.text.length, 2); assert.equal(r.v.length, 2); assert.ok(r.name);
    for (const t of r.text) assert.ok(/다$/.test(t) && !/[!?]/.test(t), id + ' ' + t);
    for (const m of [...r.mates, ...matesOf(id)]) assert.ok(m in SECRETS && m !== id, id + ' ' + m);
  }
  assert.deepEqual(SECRET_ORDER.slice(13), ['lone', 'backroll', 'markshare', 'spores', 'afterglow']); assert.deepEqual(Object.keys(SECRETS).filter(id => SECRETS[id].locked), ['lone', 'backroll', 'spores', 'markshare', 'afterglow']);
  assert.ok(FIRST_THREE.every(id => SECRET_ORDER.includes(id) && !SECRETS[id].locked));
  assert.equal(G.hero.at.length, 8); assert.ok(G.horde.dens.every(r => r.length === 7)); assert.ok(Object.isFrozen(G.horde.dens[0]));
  for (const n of V5_GROW_EVENTS) assert.ok(V5_SILENT.has(n) || n in V5_CUES, n);
  assert.deepEqual([V5_FORMS.dragnet.name, V5_FORMS.prism.name, V5_FORMS.sunlance.name, V5_FORMS.longbow.name], ['하늘 그물', '무지개 거울', '햇살창', '큰활']);
});
test('판을 열면 s.grow의 꼴이 정해져 있다', () => {
  const s = start().state;
  assert.deepEqual(s.grow, { xp: 0, worn: [], held: [], slots: 6, rerolls: 1, queue: 0, draft: null, streak: { n: 0, left: 0, best: 0 }, sweep: { best: 0 }, kills: 0, bestTower: null, rush: null, spots: [], climb: null, wary: [] });
  assert.deepEqual([s.hero.level, s.hero.stage], [1, 0]);
  assert.equal(createSim({ seed: 1 }).state.grow, undefined);
});
test('점수: 판 점수 합의 몫마다 오르고, 왕관은 세 배, 모습은 3·5·7·9에서 바뀐다', () => {
  // 합 = 개미 100. 1.2, 6, 13, 22, 33, 46, 62, 80에서 오른다.
  const sim = start({ waves: [[g('ant', 97, 0.3), g('ant', 1, 1, { elite: true, delay: 0 })]] }), s = sim.state, at = [];
  sim.cmd({ type: 'callWave' });
  for (let i = 0; i < 60 * 30 && s.phase !== 'chapterClear'; i++) { chase(s); if (s.grow.draft) sim.cmd({ type: 'draft', pick: 0 }); sim.step(DT); for (const e of sim.drainEvents()) if (e.type === 'heroLevel') at.push([e.level, e.stage, e.evolved, s.grow.kills]); }
  assert.deepEqual(at.map(r => r[0]), [2, 3, 4, 5, 6, 7, 8, 9]); assert.deepEqual(at.map(r => r[1]), [0, 1, 1, 2, 2, 3, 3, 4]); assert.deepEqual(at.map(r => r[2]), [false, true, false, true, false, true, false, true]);
  assert.ok(at[0][3] <= 2); assert.ok(at[7][3] <= 80 && at[7][3] >= 77, String(at[7][3]));
  assert.equal(s.grow.xp, 1); assert.deepEqual([s.hero.level, s.hero.stage], [9, 4]);
});
test('보스가 불러낸 놈은 점수가 없다', () => {
  const d = V5_STAGES[4].data, sim = start({ stage: 5, waves: [[g('antking', 1, 1, { hpScale: 900, path: 'W' })], wall] }), s = sim.state;
  assert.ok(d); sim.cmd({ type: 'callWave' });
  const seen = run(sim, 60, chase);
  assert.ok(seen.some(e => e.type === 'spawn' && e.origin === 'summon')); assert.ok(s.grow.kills > 0); assert.deepEqual([s.grow.xp, s.hero.level], [0, 1]);
});
test('비법: 반 초 뒤에 뜨고, 고르면 쌓이고, 다음 것은 12초를 띄우거나 들판이 비면 뜬다', () => {
  const sim = start({ waves: [[g('ant', 50, 0.4)], [g('ant', 50, 0.4, { hpScale: 900 })], wall] }), s = sim.state; build(sim, 'D', 'cannon');
  sim.cmd({ type: 'callWave' });
  const up = until(sim, e => e.type === 'heroLevel', 60, chase), from = s.t;
  assert.equal(s.grow.queue, 1); assert.equal(s.grow.draft, null); assert.equal(sim.cmd({ type: 'draft', pick: 0 }).reason, 'badArg'); assert.equal(up.level, 2);
  sim.drainEvents(); const offer = until(sim, e => e.type === 'draftOffer', 5, chase);
  assert.deepEqual(offer, { type: 'draftOffer', n: 1, why: 'level' }); assert.ok(Math.abs(s.t - from - 0.5) < 0.05); assert.equal(s.grow.queue, 0);
  const d = s.grow.draft; assert.deepEqual([d.n, d.why, d.options.length], [1, 'level', 3]);
  for (const o of d.options) assert.deepEqual(Object.keys(o), ['id', 'rank', 'mate', 'lack']);
  for (const pick of [-1, 3, 1.5, '0', undefined]) assert.equal(sim.cmd({ type: 'draft', pick }).reason, 'badArg');
  sim.drainEvents(); assert.deepEqual(sim.cmd({ type: 'draft', pick: 1 }), { ok: true }); const taken = s.t;
  assert.deepEqual(sim.drainEvents(), [{ type: 'draftTaken', id: d.options[1].id, rank: 1 }]); assert.deepEqual(s.grow.held, [{ id: d.options[1].id, rank: 1 }]); assert.equal(s.grow.draft, null);
  const next = until(sim, e => e.type === 'draftOffer', 40, chase); assert.equal(next.n, 2); assert.ok(s.t - taken >= 12 - 1e-6 || !s.enemies.length);
});
test('다시 뽑기는 한 판에 한 번, 본 장은 피한다. 옛 캠페인의 다시 뽑기는 그대로다', () => {
  const sim = start({ waves: [[g('ant', 30, 0.3)], wall] }), s = sim.state;
  assert.equal(sim.cmd({ type: 'reroll' }).reason, 'badArg'); sim.cmd({ type: 'callWave' }); until(sim, e => e.type === 'draftOffer', 60, chase);
  const was = s.grow.draft.options.map(o => o.id); assert.deepEqual(sim.cmd({ type: 'reroll' }), { ok: true });
  assert.deepEqual(sim.drainEvents(), [{ type: 'draftOffer', n: 1, why: 'level', again: true }]); assert.equal(s.grow.rerolls, 0); assert.ok(s.grow.draft.options.every(o => !was.includes(o.id)));
  assert.equal(sim.cmd({ type: 'reroll' }).reason, 'badArg');
  const old = createSim({ seed: 1 }); old.cmd({ type: 'skipIntro' }); assert.equal(old.cmd({ type: 'reroll' }).reason, 'phase'); for (const type of ['draft', 'brace', 'stay']) assert.equal(old.cmd({ type }).reason, 'badArg');
  assert.equal(sim.cmd({ type: 'stay' }).reason, 'phase');
});
test('셋을 뽑는 법: 서로 다르고, 못 쓰는 장은 셋째 자리에만, 여섯을 들면 둘째 겹, 다 차면 선물', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const sim = start({ seed, waves: [[g('ant', 120, 0.3)], [g('beetle', 1, 1, { hpScale: 900 })]] }), s = sim.state; if (seed % 2) { build(sim, 'D', 'cannon'); build(sim, 'E', 'fountain'); }
    sim.cmd({ type: 'callWave' });
    let hands = 0;
    for (let i = 0; i < 150 * 30 && hands < 8; i++) {
      chase(s); sim.step(DT); const d = s.grow.draft; if (!d) continue;
      hands++; const ids = d.options.map(o => o.id ?? o.gift); assert.equal(new Set(ids).size, 3);
      d.options.forEach((o, k) => { if (o.gift) return; assert.ok(!o.lack || k === 2, 'lack ' + k); const had = s.grow.held.find(h => h.id === o.id)?.rank ?? 0; assert.equal(o.rank, had + 1); if (s.grow.held.length === 6) assert.equal(o.rank, 2); });
      sim.cmd({ type: 'draft', pick: hands % 3 }); assert.ok(s.grow.held.length <= 6);
    }
    assert.equal(hands, 8);
  }
});
test('선물: 다 찼으면 도토리 200, 곳간 +10, 통나무', () => {
  const sim = start({ waves: [[g('ant', 40, 0.3)], wall] }), s = sim.state;
  s.grow.held.push(...SECRET_ORDER.slice(0, 6).map(id => ({ id, rank: 2 }))); s.barn.hp = 60; sim.cmd({ type: 'callWave' });
  for (const [pick, what] of ['acorns', 'barn', 'log'].entries()) {
    if (!s.grow.draft) until(sim, e => e.type === 'draftOffer', 60, chase);
    assert.deepEqual(s.grow.draft.options, [{ gift: 'acorns' }, { gift: 'barn' }, { gift: 'log' }]);
    const money = s.money; s.hero.ult = 0; s.hero.ultReady = false; sim.drainEvents(); sim.cmd({ type: 'draft', pick });
    assert.deepEqual(sim.drainEvents().find(e => e.type === 'draftTaken'), { type: 'draftTaken', id: null, rank: 0, gift: what });
    if (what === 'acorns') assert.equal(s.money - money, 200); else if (what === 'barn') assert.equal(s.barn.hp, 70); else assert.equal(s.hero.ultReady, true);
  }
});
test('처음 하는 사람의 첫 비법은 늘 같다. 같은 씨앗은 같은 셋이다', () => {
  const first = (seed, isFirst) => { const sim = start({ seed, first: isFirst, waves: [[g('ant', 9, 0.4)], wall] }); sim.cmd({ type: 'callWave' }); until(sim, e => e.type === 'draftOffer', 60, chase); return sim.state.grow.draft.options.map(o => o.id); };
  for (const seed of [1, 2, 3]) assert.deepEqual(first(seed, true), [...FIRST_THREE]);
  assert.deepEqual(first(5, false), first(5, false)); assert.ok(new Set([1, 2, 3, 4, 5, 6].map(n => first(n, false).join())).size > 3);
});
test('위험 카드: 도토리 80은 바로, 비법은 다음 웨이브가 시작하고 4초 뒤에 온다', () => {
  const sim = start({ money: 400 }), s = sim.state; let asked = null;
  for (let i = 0; i < 6000 && !asked; i++) { s.barn.hp = 100; if (s.wave.canCall && s.wave.next < 3) sim.cmd({ type: 'callWave' }); if (s.grow.draft) sim.cmd({ type: 'draft', pick: 0 }); for (const e of s.enemies) if (e.d > 4) e.hp = 0.001; chase(s); sim.step(DT); asked = sim.drainEvents().find(e => e.type === 'riskOffer') ?? null; }
  assert.ok(asked); assert.deepEqual(s.risk.options[1].reward, { acorns: 80, draft: 1 });
  while (s.grow.draft) sim.cmd({ type: 'draft', pick: 0 });
  // 위험을 묻는 동안은 비법이 안 뜬다.
  assert.ok(!run(sim, 1).some(e => e.type === 'draftOffer'));
  const money = s.money; assert.deepEqual(sim.cmd({ type: 'risk', pick: 1 }), { ok: true }); assert.equal(s.money - money, 80);
  sim.drainEvents(); let from = null, offer = null;
  for (let i = 0; i < 3000 && !offer; i++) { s.barn.hp = 100; if (s.wave.canCall && from === null) sim.cmd({ type: 'callWave' }); if (s.grow.draft && s.grow.draft.why !== 'risk') sim.cmd({ type: 'draft', pick: 0 }); sim.step(DT); for (const e of sim.drainEvents()) { if (e.type === 'waveStart') from ??= s.t; if (e.type === 'draftOffer' && e.why === 'risk') offer = s.t; } }
  assert.ok(from !== null && offer - from >= G.draft.risk - DT && offer - from < G.draft.risk + G.draft.gap + 1, `${from} ${offer}`);
});
test('덧대기: 완성형에만 세 번, 힘과 사거리와 멈추지 않는 등불. 무르기는 닫힌다', () => {
  const sim = start(), s = sim.state; build(sim, 'E', 'fountain', 'frost'); let t = build(sim, 'D', 'cannon', 'mortar');
  assert.equal(t.braceCost, null); assert.equal(sim.cmd({ type: 'brace', plotId: 'D' }).reason, 'badArg'); assert.equal(sim.cmd({ type: 'brace', plotId: 'zz' }).reason, 'badArg');
  assert.deepEqual(sim.cmd({ type: 'evolve', plotId: 'D', form: 'siege' }), { ok: true });
  const whole = t.invested, five = n => Math.round(n / 5) * 5, prices = G.brace.cost.map(k => five(whole * k)), info = () => sim.towerInfo(t.id);
  assert.equal(t.braceCost, prices[0]); assert.deepEqual(info().brace, { step: 0, cost: prices[0], max: 3, ok: true, reason: null }); assert.ok(t.back);
  const range = info().range, dps = info().dps, money = s.money; sim.drainEvents();
  assert.deepEqual(sim.cmd({ type: 'brace', plotId: 'D' }), { ok: true }); assert.deepEqual(sim.drainEvents().find(e => e.type === 'braced'), { type: 'braced', towerId: t.id, step: 1 });
  assert.equal(s.money, money - prices[0]); assert.ok(Math.abs(info().dps / dps - 1 - G.brace.power) < 0.02, String(info().dps / dps)); assert.equal(info().range, range); assert.equal(sim.cmd({ type: 'undoEvolve', plotId: 'D' }).reason, 'used');
  sim.cmd({ type: 'brace', plotId: 'D' }); assert.ok(Math.abs(info().range / range - 1 - G.brace.range) < 1e-9);
  const purse = s.money; s.money = prices[2] - 1; assert.equal(sim.cmd({ type: 'brace', plotId: 'D' }).reason, 'money'); s.money = purse;
  put(sim, 'E'); assert.equal(sim.cmd({ type: 'brace', plotId: 'D' }).reason, 'notOnPad'); put(sim, 'D');
  assert.deepEqual(sim.cmd({ type: 'brace', plotId: 'D' }), { ok: true }); assert.deepEqual([t.brace, t.braceCost], [3, null]); assert.equal(sim.cmd({ type: 'brace', plotId: 'D' }).reason, 'max');
  assert.equal(t.invested, whole + prices[0] + prices[1] + prices[2]); assert.equal(info().sellValue, Math.floor(t.invested * 0.7 + 1e-9));
});
test('덧대기 등불: 우두머리는 그 초소를 안 고른다', () => {
  const stops = lamp => {
    const sim = start({ waves: [[g('boar', 1, 1, { hpScale: 900 })], wall] }), s = sim.state; build(sim, 'E', 'fountain', 'frost'); const t = build(sim, 'D', 'cannon', 'mortar', 'siege');
    if (lamp) for (let i = 0; i < 3; i++) assert.equal(sim.cmd({ type: 'brace', plotId: 'D' }).ok, true);
    sim.cmd({ type: 'callWave' }); return run(sim, 60, st => { st.hero.x = 24; st.hero.z = 11; }).filter(e => e.type === 'bossTell' && e.towers?.includes(t.id)).length;
  };
  assert.ok(stops(false) > 0); assert.equal(stops(true), 0);
});
test('싹쓸이는 셋으로 나뉘고, 몰아치기는 단마다 한 번 주고 끊긴다', () => {
  const sim = start({ waves: [[g('ant', 160, 0.05, { hpScale: 1 })], wall] }), s = sim.state; sim.cmd({ type: 'callWave' });
  s.hero.x = 24; s.hero.z = 11; run(sim, 6);
  // 대포 하나 앞에서는 한 대에 쓰러지게 해 두고 떼를 쓸어 낸다.
  const t = build(sim, 'D', 'cannon'); const seen = [];
  for (let i = 0; i < 70 * 30; i++) { for (const e of s.enemies) if (Math.hypot(e.x - t.x, e.z - t.z) < 6) e.hp = Math.min(e.hp, 1e-6); if (s.grow.draft) sim.cmd({ type: 'draft', pick: 0 }); sim.step(DT); seen.push(...sim.drainEvents().map(e => ({ ...e, at: s.t }))); }
  const sweeps = seen.filter(e => e.type === 'sweep'), streaks = seen.filter(e => e.type === 'streak');
  assert.ok(sweeps.length); for (const e of sweeps) { assert.equal(e.tier, Math.min(e.tier, G.sweep.at.filter(n => e.count >= n).length)); assert.ok(e.count >= 8 && Number.isFinite(e.x + e.z)); }
  assert.equal(s.grow.sweep.best, Math.max(...sweeps.map(e => e.count)));
  const big = sweeps.filter(e => e.tier > 1); big.slice(1).forEach((e, i) => assert.ok(e.at - big[i].at >= G.sweep.gap - 1e-6));
  assert.deepEqual(streaks.slice(0, 2).map(e => [e.n, e.step, e.acorns]), [[30, 1, 10], [80, 2, 10]].slice(0, streaks.length)); assert.ok(streaks.length >= 1);
  assert.equal(seen.find(e => e.type === 'streakEnd')?.n, s.grow.streak.best); assert.equal(s.grow.streak.n, 0); assert.equal(s.grow.streak.left, 0);
  assert.deepEqual(s.grow.bestTower, { id: t.id, kills: t.kills }); assert.equal(t.notch, G.notch.filter(n => t.kills >= n).length); assert.equal(seen.filter(e => e.type === 'notch').length, t.notch); assert.ok(t.notch >= 1);
});
test('다시와 이어하기: 레벨, 모습, 비법, 고르던 셋, 덧대기, 전적이 그대로 온다', () => {
  const sim = start({ waves: [[g('ant', 20, 0.3)], [g('ant', 20, 0.3)], ...Array.from({ length: 5 }, () => [g('ant', 20, 0.3, { hpScale: 900 })])] }), s = sim.state;
  build(sim, 'E', 'fountain', 'frost'); const t = build(sim, 'D', 'cannon', 'mortar', 'siege'); sim.cmd({ type: 'brace', plotId: 'D' }); t.kills = 39; t.notch = 0;
  sim.cmd({ type: 'callWave' });
  for (let i = 0; i < 120 * 30 && !sim.retryPoint(); i++) { chase(s); if (s.wave.latestIndex < 1 && s.wave.canCall) sim.cmd({ type: 'callWave' }); if (s.grow.draft && !s.grow.held.length) sim.cmd({ type: 'draft', pick: 0 }); for (const e of s.enemies) if (e.d > 25) e.hp = 1e-6; sim.step(DT); }
  const point = sim.retryPoint(); assert.equal(point.wave, 3); assert.ok(s.hero.level >= 3);
  const want = structuredClone({ level: s.hero.level, stage: s.hero.stage, held: s.grow.held, draft: s.grow.draft, queue: s.grow.queue, kills: s.grow.kills, xp: s.grow.xp, brace: t.brace, cost: t.braceCost, base: t.braceBase, notch: t.notch, dead: t.kills });
  const again = createSim({ campaign: 'v5', stage: 1, seed: 3, data: { CHAPTERS: [{ ...V5_STAGES[0].data.CHAPTERS[0] }], WAVES: [Array.from({ length: 7 }, () => ({ pay: 0, groups: [g('ant', 20, 0.3)] }))] }, resume: point.data, nearTowers: true, manualUpgrade: true }), r = again.state, u = r.towers.find(x => x.plotId === 'D');
  assert.deepEqual({ level: r.hero.level, stage: r.hero.stage, held: r.grow.held, draft: r.grow.draft, queue: r.grow.queue, kills: r.grow.kills, xp: r.grow.xp, brace: u.brace, cost: u.braceCost, base: u.braceBase, notch: u.notch, dead: u.kills }, want);
  if (want.draft) { again.step(DT); assert.ok(again.drainEvents().some(e => e.type === 'draftOffer' && e.n === want.draft.n)); }
});
test('봇 한 판: 레벨이 아홉까지 오르고, 고른 것이 여섯을 안 넘고, 같은 씨앗은 같은 판이다', () => {
  const once = () => { const ups = []; let held = null; const log = play({ stage: 1, seed: 4, think: planner(), brace: true, first: true, watch: (e, s) => { if (e.type === 'heroLevel') ups.push([e.level, Math.round(s.t)]); held = s.grow; } }); return { ups, held: structuredClone(held), log }; };
  const a = once(); assert.equal(a.ups.at(-1)[0], 9, JSON.stringify(a.ups)); assert.ok(a.held.held.length >= 3 && a.held.held.length <= 6); assert.ok(a.log.won);
  assert.deepEqual(once(), a);
});

// ---- 떼 (§1.1) ----
const park = s => { s.hero.x = 24; s.hero.z = 11; };
const parked = (sim, seconds) => run(sim, seconds, park);
test('작은 놈은 다섯 판 내내 같은 체력, 왕관은 지금처럼 세다. 큰 놈과 보스에는 판의 배수가 붙는다', () => {
  for (const { id, data } of V5_STAGES) {
    const path = data.MAP.paths[0].id, wave = i => [...Object.keys(G.small.hp).map(type => g(type, 1, 1, { path, hpScale: 1 })), g('ant', 1, 1, { path, hpScale: 1, elite: true }), g('raccoon', 1, 1, { path, hpScale: 1 }), ...(i === 1 ? [g(data.CHAPTERS[0].boss, 1, 1, { path, hpScale: 1 })] : [])];
    const sim = start({ stage: id, waves: [wave(0), wave(1), wallAt(path)] }), s = sim.state, hp = [{}, {}];
    for (const i of [0, 1]) { sim.cmd({ type: 'callWave' }); for (let k = 0; k < 90; k++) { park(s); sim.step(DT); for (const e of s.enemies) if (e.wave === i + 1) hp[i][e.type + (e.elite ? '!' : '')] = e.maxHp; } }
    for (const [type, fixed] of Object.entries(G.small.hp)) assert.deepEqual([hp[0][type], hp[1][type]], [fixed, fixed]);
    const T = data.TUNING, once = i => T.chapterHpMul[0] * (1 + 0.15 * i) * T.curve[i], near = (a, b) => assert.ok(Math.abs(a / b - 1) < 1e-9, `${id} ${a} ${b}`);
    near(hp[1]['ant!'], 13 * 3 * once(1)); near(hp[1].raccoon, 190 * once(1) * G.horde.big[id - 1]); near(hp[1][data.CHAPTERS[0].boss], V5_RULES.hp[data.CHAPTERS[0].boss] * T.bossHpMul[0] * G.horde.boss[id - 1]);
  }
});
test('떼: 1판 첫 웨이브는 들쥐 여섯과 개미 서른여섯이고, 넷 앞에 몰려온다고 알린다', () => {
  const sim = start(), s = sim.state; assert.deepEqual(s.wave.preview[0].counts, { mouse: 6, ant: 36 });
  const seen = []; for (let i = 0; i < 90 * 30 && s.wave.latestIndex < 3; i++) { s.barn.hp = 100; for (const e of s.enemies) if (e.d > 3) e.hp = 1e-6; if (s.enemies[0]) { s.hero.x = s.enemies[0].x + 1; s.hero.z = s.enemies[0].z; } sim.cmd({ type: 'callWave' }); if (s.grow.draft) sim.cmd({ type: 'draft', pick: 0 }); sim.step(DT); for (const e of sim.drainEvents()) seen.push({ ...e, at: s.t, state: structuredClone(s.grow.rush) }); if (seen.some(e => e.type === 'rushStart')) break; }
  const warn = seen.find(e => e.type === 'rushComing'), go = seen.find(e => e.type === 'rushStart');
  assert.deepEqual([warn.path, warn.enemy, warn.count], ['N', 'ant', 70]); assert.ok(Math.abs(go.at - warn.at - warn.in) < 0.05 && Math.abs(warn.in - 4) < 0.05); assert.ok(Math.abs(warn.state.in - 4) < 0.05 && go.state.in === 0);
  const out = run(sim, 9, st => { park(st); st.barn.hp = 100; }).filter(e => e.type === 'spawn' && e.enemy === 'ant'); assert.ok(out.length >= 69); assert.ok(out[69 - 1].at - go.at <= 8.2); assert.equal(s.grow.rush, null);
});
test('들판에는 한꺼번에 240까지. 넘으면 굴 앞에서 기다렸다 다 나온다', () => {
  const sim = start({ stage: 4, waves: [[g('mouse', 160, 0.05, { hpScale: 900 }), g('mouse', 160, 0.05, { hpScale: 900, path: 'W' })], wall] }), s = sim.state; sim.cmd({ type: 'callWave' });
  let most = 0; run(sim, 14, st => { park(st); most = Math.max(most, st.enemies.length); }); assert.equal(most, 240); assert.equal(s.wave.running[0].pendingSpawns, 80);
  for (let i = 0; i < 40 * 30 && s.wave.running[0]?.pendingSpawns; i++) { park(s); s.barn.hp = 100; for (const e of s.enemies) if (e.d > 6) e.hp = 1e-6; const e = s.enemies.find(x => x.hp < 1); if (e) { s.hero.x = e.x; s.hero.z = e.z + 1; } sim.step(DT); } assert.ok(!s.wave.running[0]?.pendingSpawns);
});
test('개미와 박쥐는 셋에 하나만 자루를 문다. 들쥐는 다 문다', () => {
  const bites = type => { const sim = start({ stage: 2, waves: [[g(type, 60, 0.1, { hpScale: 900, path: 'W' })], wallAt('W')] }), s = sim.state; sim.cmd({ type: 'callWave' }); const seen = run(sim, 80, st => { park(st); st.barn.hp = 100; }); return [seen.filter(e => e.type === 'thief').length, seen.filter(e => e.type === 'decoyGone').length]; };
  for (const type of ['ant', 'bat']) { const [thieves, gone] = bites(type); assert.equal(thieves + gone, 60); assert.ok(thieves >= 12 && thieves <= 28, type + thieves); }
  assert.deepEqual(bites('mouse'), [60, 0]);
});
test('대장이 오르면 발을 구른다: 곁의 작은 놈이 밀려나고 멈춘다. 큰 놈은 아니다', () => {
  const sim = start({ waves: [[g('ant', 3, 0.1), g('mouse', 6, 0.1, { hpScale: 900, delay: 1 }), g('raccoon', 1, 1, { hpScale: 900, delay: 1.2 })], [g('ant', 60, 0.1)]] }), s = sim.state; sim.cmd({ type: 'callWave' }); parked(sim, 8);
  const mouse = s.enemies.find(e => e.type === 'mouse'); let up = null;
  for (let i = 0; i < 300 && !up; i++) { s.hero.x = mouse.x; s.hero.z = mouse.z + 1; const was = new Map(s.enemies.map(e => [e.id, e.d])); for (const e of s.enemies) if (e.type === 'ant') e.hp = 1e-6; sim.step(DT); const seen = sim.drainEvents(); if (seen.some(e => e.type === 'heroLevel')) up = { was, seen }; }
  const mice = s.enemies.filter(e => e.type === 'mouse' && Math.hypot(e.x - s.hero.x, e.z - s.hero.z) < 3); assert.ok(mice.length >= 3);
  for (const e of mice) { assert.ok(e.stunned > 0.3 && e.stunned <= 0.4 + 1e-9); assert.ok(up.was.get(e.id) - e.d > 0.7); } assert.ok(!(s.enemies.find(e => e.type === 'raccoon').stunned > 0));
});
test('통나무: 길의 작은 놈은 다 쓰러지고 정예와 보스는 끝이 있다. 잡은 점수로 차고, 통나무로 잡은 것은 안 센다', () => {
  const sim = start({ waves: [[g('ant', 60, 0.05, { hpScale: 900 }), g('raccoon', 1, 1, { hpScale: 900, delay: 0.5 }), g('raccoon', 1, 1, { hpScale: 900, delay: 1, elite: true })], wall] }), s = sim.state; sim.cmd({ type: 'callWave' }); parked(sim, 12);
  const front = s.enemies.reduce((a, b) => b.d > a.d ? b : a); s.hero.x = front.x + 3; s.hero.z = front.z; s.hero.ult = 1; s.hero.ultReady = true; const { level } = s.hero, ants = s.enemies.filter(e => e.type === 'ant').length;
  assert.deepEqual(sim.cmd({ type: 'ult' }), { ok: true }); const seen = run(sim, 3, st => { st.hero.x = 24; });
  const dead = seen.filter(e => e.type === 'kill'); assert.ok(dead.length > 25, `${dead.length} / ${ants}`); assert.ok(dead.every(e => e.enemy === 'ant' && ['log', 'ult', 'fire'].includes(e.by))); assert.equal(s.hero.ult, 0); assert.ok(s.hero.level >= level);
  for (const e of s.enemies) if (e.type === 'raccoon') assert.ok(e.hp >= 0.3 * e.maxHp - 1);
  // 점수 합의 15%면 한 번 찬다.
  const slow = start({ waves: [[g('ant', 100, 0.2)]] }), t = slow.state; slow.cmd({ type: 'callWave' }); let n = 0; for (let i = 0; i < 3000 && !t.hero.ultReady; i++) { chase(t); slow.step(DT); n += slow.drainEvents().filter(e => e.type === 'kill').length; } assert.ok(n >= 15 && n <= 17, String(n));
});

// ---- 비법 (§1.3): 한 장마다 하는 일과 그 끝 ----
const hold = (sim, id, rank = 1) => sim.state.grow.held.push({ id, rank });
const K = (level = 1) => G.secret.base + G.secret.step * Math.max(0, level - 2);
const far = { hpScale: 9000 };   // 안 죽는 과녁
// 한 놈을 길의 d에 붙들어 둔다.
// 여러 터가 다 닿는 길의 자리 (m).
function reach(sim, ...ids) {
  const pts = sim.map.paths[0].points, at = ids.map(id => sim.state.plots.find(p => p.id === id)); let best = 0, gap = Infinity, d = 0;
  for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], len = Math.hypot(bx - ax, bz - az); for (let k = 0; k < len; k += 0.5) { const far = Math.max(...at.map(p => Math.hypot(ax + (bx - ax) * k / len - p.x, az + (bz - az) * k / len - p.z))); if (far < gap) { gap = far; best = d + k; } } d += len; }
  assert.ok(gap < 6, ids + ' ' + gap); return best;
}
const pin = (s, type, d) => { for (const e of s.enemies) if (e.type === type && !e.home) e.d = d; };
const told = (seen, id) => seen.filter(e => e.type === 'secret' && e.id === id);
const by = (seen, id) => seen.filter(e => (e.type === 'hit' || e.type === 'dot') && e.by === 'secret' && (id === undefined || e.id === id));

test('이어쏘기: 이은 초소가 덤으로 쏜다. 한 초소는 7초(둘째 겹 6초)에 한 번만 받고 제 박자는 그대로다', () => {
  const shots = rank => {
    const sim = start({ waves: [[g('beetle', 1, 1, far)], wall] }), s = sim.state, a = build(sim, 'D', 'sling'), b = build(sim, 'E', 'cannon'); if (rank) hold(sim, 'relay', rank); sim.cmd({ type: 'callWave' });
    const d = reach(sim, 'D', 'E'), keep = st => { park(st); pin(st, 'beetle', d); }; run(sim, 3, keep); const seen = run(sim, 60, keep);
    return { a: seen.filter(e => e.type === 'shot' && e.owner === a.id).length, b: seen.filter(e => e.type === 'shot' && e.owner === b.id).length, gifts: told(seen, 'relay'), ids: [a.id, b.id] };
  };
  const none = shots(0), one = shots(1), two = shots(2); assert.ok(none.a > 20 && none.b > 10, JSON.stringify(none));
  assert.equal(none.gifts.length, 0); assert.ok(one.gifts.length > 5 && one.gifts.every(e => one.ids.includes(e.from) && one.ids.includes(e.to) && e.from !== e.to));
  for (const [key, id] of [['a', 0], ['b', 1]]) { const got = one.gifts.filter(e => e.to === one.ids[id]); assert.ok(one[key] >= none[key] && one[key] - none[key] <= 60 / 3 + 1, `${key} ${none[key]} ${one[key]}`); got.slice(1).forEach((e, i) => assert.ok(e.at - got[i].at >= 3 - 1e-6)); }
  assert.ok(one.a + one.b > none.a + none.b + 5); assert.ok(two.a + two.b > one.a + one.b); two.gifts.filter(e => e.to === two.ids[1]).slice(1).forEach((e, i, all) => i && assert.ok(e.at - all[i - 1].at >= SECRETS.relay.v[1].gap - 1e-6));
});
test('바쁜 손: 받치면서도 던진다. 둘째 겹은 이은 초소도 1.3배가 된다', () => {
  const go = rank => {
    const sim = start({ waves: [[g('beetle', 1, 1, far)], wall] }), s = sim.state, a = build(sim, 'E', 'cannon'), b = build(sim, 'D', 'sling'); if (rank) hold(sim, 'throw', rank); sim.cmd({ type: 'callWave' });
    const p = s.plots.find(q => q.id === 'E'), d = reach(sim, 'D', 'E'), keep = st => { st.hero.x = p.x + 1.5; st.hero.z = p.z; pin(st, 'beetle', d); }; run(sim, 3, keep); assert.equal(s.hero.boost, a.id);
    const seen = run(sim, 40, keep), n = owner => seen.filter(e => e.type === 'shot' && e.owner === owner).length; return [n('hero'), n(a.id), n(b.id)];
  };
  const none = go(0), one = go(1), two = go(2); assert.equal(none[0], 0); assert.ok(one[0] > 20); assert.deepEqual(one.slice(1), none.slice(1)); assert.ok(Math.abs(two[2] / one[2] - 1.3) < 0.08, two[2] + ' ' + one[2]); assert.equal(two[1], one[1]);
});
test('꿀 발자국: 뛴 자리에 여덟(열)까지. 작은 놈은 발이 붙고, 큰 놈은 조금 느리다', () => {
  const sim = start({ waves: [[g('mouse', 1, 1, far), g('raccoon', 1, 1, { ...far, delay: 0.2 })], wall] }), s = sim.state; hold(sim, 'sticky', 2); sim.cmd({ type: 'callWave' }); run(sim, 4, park);
  let most = 0; const e = s.enemies[0]; s.hero.x = e.x; s.hero.z = e.z; sim.setMove(1, 0);
  for (let i = 0; i < 90; i++) { sim.setMove(Math.cos(i / 6), Math.sin(i / 6)); sim.step(DT); most = Math.max(most, s.pools.length); }
  assert.ok(most >= 4 && most <= SECRETS.sticky.v[1].max, String(most)); assert.ok(s.pools.every(p => p.trail === true && p.r === SECRETS.sticky.v[1].r && p.dur === SECRETS.sticky.v[1].time));
  const slow = type => { let v = 0; for (let i = 0; i < 60; i++) { const x = s.enemies.find(q => q.type === type); s.hero.x += 0; const p = s.pools.at(-1); if (p) { x.x = p.x; x.z = p.z; } sim.setMove(Math.cos(i / 6), Math.sin(i / 6)); sim.step(DT); v = Math.max(v, x.slow); } return v; };
  for (const q of s.enemies) q.d = Math.min(q.d, 20);
  const near = s.enemies[0]; s.hero.x = near.x; s.hero.z = near.z; const mouse = slow('mouse'); const r = s.enemies.find(q => q.type === 'raccoon'); s.hero.x = r.x; s.hero.z = r.z; const big = slow('raccoon');
  assert.ok(Math.abs(mouse - 0.5) < 1e-9, String(mouse)); assert.ok(Math.abs(big - 0.3) < 1e-9, String(big)); assert.ok(s.enemies.every(q => q.hp > 0));
});
test('꿀단지 두 개: 4m 밖 몰린 곳에 하나 더, 둘 다 넓어지고 오래 간다. 던질 곳이 없으면 하나가 제 넓이로 떨어진다', () => {
  const throwPot = (rank, count) => {
    const sim = start({ waves: [[g('mouse', count, 0.4, far)], wall] }), s = sim.state; if (rank) hold(sim, 'twopots', rank); sim.cmd({ type: 'callWave' }); run(sim, 12, park);
    const e = s.enemies[Math.floor(count / 2)]; s.hero.x = e.x + 1; s.hero.z = e.z; sim.step(DT); assert.deepEqual(sim.cmd({ type: 'honey' }), { ok: true }); return s.pools.map(p => ({ x: p.x, z: p.z, r: p.r, dur: p.dur }));
  };
  const [one] = throwPot(0, 20), pair = throwPot(1, 20), full = throwPot(2, 20), alone = throwPot(1, 1);
  assert.equal(pair.length, 2); assert.equal(full.length, 2); assert.deepEqual(alone.map(p => p.r), [one.r]);
  for (const p of pair) assert.ok(Math.abs(p.r ** 2 / one.r ** 2 - SECRETS.twopots.v[0].area) < 1e-9 && Math.abs(p.dur / one.dur - SECRETS.twopots.v[0].last) < 1e-9); for (const p of full) assert.ok(Math.abs(p.r ** 2 / one.r ** 2 - SECRETS.twopots.v[1].area) < 1e-9 && Math.abs(p.dur / one.dur - SECRETS.twopots.v[1].last) < 1e-9); assert.ok(Math.hypot(pair[0].x - pair[1].x, pair[0].z - pair[1].z) > 4);
});
test('끓는 꿀: 꿀을 밟은 놈이 1초에 K의 .45(둘째 겹 .7)씩 덴다. 겹친 꿀도 한 번, 보스는 한 번에 1%까지', () => {
  const heat = (rank, pools = 1, type = 'beetle') => {
    const sim = start({ waves: [[g(type, 1, 1, type === 'boar' ? { hpScale: 0.2 } : far)], wall] }), s = sim.state; hold(sim, 'boil', rank); sim.cmd({ type: 'callWave' }); run(sim, 2, park);
    const e = s.enemies[0]; run(sim, 1, st => { park(st); e.d = 25; }); for (let i = 0; i < pools; i++) s.pools.push({ id: 9e6 + i, x: e.x, z: e.z, r: 3, t: 4, dur: 4 });
    const seen = by(run(sim, 3.99, st => { park(st); e.d = 25; }), e.id); return { sum: seen.reduce((n, x) => n + x.dmg, 0), each: Math.max(...seen.map(x => x.dmg)), n: seen.length, max: e.maxHp };
  };
  const one = heat(1), two = heat(2); assert.ok(one.n >= 7 && one.n <= 8); assert.ok(Math.abs(one.each - K() * 0.225) < 0.06); assert.ok(Math.abs(two.each - K() * 0.35) < 0.06); assert.equal(heat(1, 3).n, one.n);
  const boss = heat(2, 1, 'boar'); assert.ok(boss.each <= 0.01 * boss.max * 1.5 + 0.06, `${boss.each} ${boss.max}`);
});
test('땔감 줍기: 한 번에 열 넘게 쓰러지면 통나무가 12%(18%) 찬다. 1초에 한 번', () => {
  const wood = rank => {
    const sim = start({ waves: [[g('ant', 60, 0.05, { hpScale: 1 })], wallAt('N').map(x => ({ ...x, count: 400 }))] }), s = sim.state; if (rank) hold(sim, 'fuel', rank); sim.cmd({ type: 'callWave' }); run(sim, 8, park);
    const t = build(sim, 'D', 'cannon'); let last = 0; const jumps = [];
    for (let i = 0; i < 900; i++) { park(s); for (const e of s.enemies) if (Math.hypot(e.x - t.x, e.z - t.z) < 6) e.hp = Math.min(e.hp, 1e-6); if (s.hero.ultReady) break; const was = s.hero.ult; sim.step(DT); const kills = sim.drainEvents().filter(e => e.type === 'kill').length; last = s.hero.ult - was; if (last > 0.1) jumps.push([s.t, last]); }
    return jumps;
  };
  assert.equal(wood(0).length, 0); const one = wood(1), two = wood(2); assert.ok(one.length >= 1 && two.length >= 1); assert.ok(one[0][1] >= 0.12 && one[0][1] < 0.17, String(one[0][1])); assert.ok(two[0][1] >= 0.18 && two[0][1] < 0.23); one.slice(1).forEach((r, i) => assert.ok(r[0] - one[i][0] >= 1 - 1e-6));
});
// 과녁 하나 곁에서 떼를 한꺼번에 쓰러뜨린다.
function blastRun(id, rank, { count = 60, target = 'beetle', type = 'ant', scale = 9000, kill = () => true, before = null } = {}) {
  const sim = start({ waves: [[g(target, 1, 1, { hpScale: scale }), g(type, count, 0.05, { hpScale: 1, delay: 0.2 })], wall] }), s = sim.state; if (id) hold(sim, id, rank); sim.cmd({ type: 'callWave' });
  run(sim, 6, st => { park(st); for (const e of st.enemies) if (e.d > 12) e.d = 12; }); const mark = s.enemies.find(e => e.type === target), prey = s.enemies.filter(e => e.type === type && kill(e)); before?.(sim, prey);
  // 초소도 대장도 안 닿는 데서: 독 없이 체력만 0 가까이 두고 대장이 한 번에 쓸게 한다.
  return { sim, s, mark, prey };
}
const sweepUp = (sim, prey, seconds = 3) => { const s = sim.state; s.hero.ult = 0; return run(sim, seconds, st => { for (const e of prey) if (e.hp > 0) e.hp = Math.min(e.hp, 0.01); const e = st.enemies.find(x => prey.includes(x) && x.hp > 0); if (e) { st.hero.x = e.x + 1; st.hero.z = e.z; } else park(st); }); };
test('터지는 자루: 작은 놈 일곱(여섯)에 하나가 K로 터진다. 비법은 비법을 한 번만 더 부르고, 1초에 스물넷에서 멈춘다', () => {
  for (const [rank, one] of [1, 2].map(r => [r, SECRETS.popsack.v[r - 1].one])) {
    const { sim, mark, prey } = blastRun('popsack', rank, { kill: () => true }), quiet = prey.filter(e => e.id % one), seen = sweepUp(sim, quiet, 2);
    const chained = seen.filter(e => e.type === 'kill' && e.by === 'secret').length; assert.equal(told(seen, 'popsack').length, 0, '몫이 아닌 놈은 안 터진다'); assert.equal(chained, 0);
    const loud = prey.filter(e => e.id % one === 0 && e.hp > 0); assert.ok(loud.length > 3); const out = sweepUp(sim, loud, 2), hits = by(out, mark.id); assert.ok(told(out, 'popsack').length >= 1); assert.ok(told(out, 'popsack').every(e => e.r === SECRETS.popsack.v[rank - 1].r)); assert.ok(hits.length >= 1 && hits.every(e => Math.abs(e.dmg - K(sim.state.hero.level)) < 7.1 && e.dtype === 'blast'));
  }
  // 1초에 스물넷까지.
  const { sim, mark, prey } = blastRun('popsack', 2, { count: 200 }); for (const e of prey) e.hp = 0.01; const seen = sweepUp(sim, prey, 2), hits = by(seen, mark.id); for (const e of hits) assert.ok(hits.filter(o => o.at > e.at - 1 + 1e-6 && o.at <= e.at).length <= 24);
  const none = blastRun(null, 0), dull = sweepUp(none.sim, none.prey, 2); assert.equal(by(dull).length, 0);
});
test('비법은 보스를 한 번에 체력의 1%까지만, 정예는 K의 두 배까지만 깎고, 비법으로 잡은 도둑은 자루를 온전히 돌려준다', () => {
  const { sim, mark, prey } = blastRun('popsack', 2, { target: 'boar', scale: 0.05 }); const seen = by(sweepUp(sim, prey, 2), mark.id); assert.ok(seen.length); for (const e of seen) assert.ok(e.dmg <= 0.01 * mark.maxHp + 0.06, e.dmg + ' ' + mark.maxHp);
  const home = start({ waves: [[g('mouse', 12, 0.05, { hpScale: 1 })], wall] }), s = home.state; hold(home, 'popsack', 2); home.cmd({ type: 'callWave' }); const seen2 = [];
  for (let i = 0; i < 80 * 30; i++) { park(s); const flee = s.enemies.filter(e => e.home && e.d > 2); if (flee.length > 6) for (const e of flee) if (e.id % SECRETS.popsack.v[1].one === 0) { e.hp = 0.01; s.hero.x = e.x + 1; s.hero.z = e.z; } else e.hp = Math.min(e.hp, 30); home.step(DT); seen2.push(...home.drainEvents()); }
  const saved = seen2.filter(e => e.type === 'kill' && e.by === 'secret').map(e => e.id); assert.ok(saved.length); for (const id of saved) { const back = seen2.find(e => e.type === 'sackBack' && e.id === id); if (back) assert.deepEqual([back.by, back.spilled], ['hero', 0]); }
});
test('신바람: 마흔(서른)을 잡을 때마다 모든 초소가 4초 동안 1.3배로 쏜다', () => {
  for (const [rank, every] of [[1, 40], [2, 30]]) {
    const sim = start({ waves: [[g('beetle', 1, 1, far), g('ant', every, 0.05, { hpScale: 1, delay: 0.1 })], wall] }), s = sim.state; const t = build(sim, 'D', 'sling'); hold(sim, 'momentum', rank); sim.cmd({ type: 'callWave' });
    const seen = run(sim, 40, st => { pin(st, 'beetle', 30); const e = st.enemies.find(x => x.type === 'ant'); if (e) { e.hp = Math.min(e.hp, 0.01); st.hero.x = e.x + 1; st.hero.z = e.z; } else park(st); });
    const zeal = told(seen, 'momentum'); assert.equal(zeal.length, 1); assert.equal(s.grow.kills, every); const shots = seen.filter(e => e.type === 'shot' && e.owner === t.id).map(e => e.at), n = (from, to) => shots.filter(x => x > from && x <= to).length, at = zeal[0].at;
    assert.ok(Math.abs(n(at, at + 4) / (n(at + 4, at + 12) / 2) - 1.3) < 0.2, `${n(at, at + 4)} ${n(at + 4, at + 12) / 2}`);
  }
});
test('뜨거운 김: 젖은 놈이 거울 빛에 닿으면 터진다. 한 놈은 2초에 한 번, 분수가 없으면 안 터진다', () => {
  const go = (rank, wet) => { const sim = start({ waves: [[g('beetle', 1, 1, far)], wall] }), s = sim.state; build(sim, 'D', 'mirror'); if (wet) build(sim, 'E', 'fountain'); if (rank) hold(sim, 'steam', rank); sim.cmd({ type: 'callWave' }); const d = reach(sim, 'D', 'E'); return run(sim, 40, st => { park(st); pin(st, 'beetle', d); }); };
  const one = go(1, true), two = go(2, true), at = told(one, 'steam'); assert.ok(at.length >= 5, String(at.length)); at.slice(1).forEach((e, i) => assert.ok(e.at - at[i].at >= 2 - 1e-6)); assert.ok(at.every(e => e.r === 1.8) && told(two, 'steam').every(e => e.r === 2.4)); assert.ok(by(one).filter(e => e.dtype === 'blast').every(e => Math.abs(e.dmg - K() * 1.8) < 0.1));
  assert.equal(told(go(1, false), 'steam').length, 0); assert.equal(told(go(0, true), 'steam').length, 0);
});
test('와장창: 느려진 놈 셋(둘)에 하나만 깨진다. 안 느린 놈은 안 깨진다', () => {
  for (const [rank, one] of [[1, 3], [2, 2]]) for (const slowed of [true, false]) {
    const { sim, s, prey } = blastRun('shatter', rank); if (slowed) { s.pools.push({ id: 9e6, x: prey[0].x, z: prey[0].z, r: 6, t: 9, dur: 9 }); run(sim, 0.5, park); }
    const near = prey.filter(e => e.hp > 0 && (!slowed || e.slow > 0)), odd = near.filter(e => e.id % one), even = near.filter(e => e.id % one === 0); assert.ok(odd.length && even.length);
    if (!slowed) { s.pools.length = 0; assert.equal(told(sweepUp(sim, near, 1.5), 'shatter').length, 0); continue; }
    assert.equal(told(sweepUp(sim, odd, 1.5), 'shatter').length, 0); const out = sweepUp(sim, even.filter(e => e.hp > 0), 1.5); assert.ok(told(out, 'shatter').length >= 1); assert.ok(told(out, 'shatter').every(e => e.r === 1.6));
  }
});
test('정전기: 번개 맞은 놈은 3초 동안 폭발에 40%(70%) 더 아프다', () => {
  const avg = (rank, shroom = true) => { const sim = start({ waves: [[g('raccoon', 1, 1, far)], wall] }), s = sim.state, t = build(sim, 'D', 'cannon'); if (shroom) build(sim, 'E', 'shroom'); if (rank) hold(sim, 'static', rank); sim.cmd({ type: 'callWave' }); const d = reach(sim, 'D', 'E'), keep = st => { park(st); pin(st, 'raccoon', d); }; run(sim, 6, keep); const hits = run(sim, 40, keep).filter(e => e.type === 'hit' && e.dtype === 'blast' && !e.crit).map(e => e.dmg); assert.ok(hits.length > 5 && t); return hits; };
  const top = rank => Math.max(...avg(rank)), plain = top(0); assert.ok(Math.abs(top(1) / plain - 1.4) < 0.03); assert.ok(Math.abs(top(2) / plain - 1.7) < 0.03); assert.ok(Math.abs(Math.max(...avg(2, false)) / plain - 1) < 0.03);
});
test('추락 주의: 하늘에서 죽은 새가 땅의 놈을 친다. 나는 놈은 안 친다', () => {
  for (const [rank, k] of [[1, 1.2], [2, 2]]) {
    const sim = start({ stage: 2, waves: [[g('beetle', 1, 1, { ...far, path: 'W' }), g('crow', 1, 1, { path: 'W', hpScale: 1 }), g('crow', 1, 1, { ...far, path: 'W', delay: 0.4 })], wallAt('W')] }), s = sim.state; hold(sim, 'birdfall', rank); sim.cmd({ type: 'callWave' }); run(sim, 3, park);
    const low = s.enemies.find(e => e.type === 'beetle'), [bird, high] = s.enemies.filter(e => e.type === 'crow'); const seen = run(sim, 1.5, st => { for (const e of [low, bird, high]) e.d = 20; bird.hp = Math.min(bird.hp, 0.01); st.hero.x = bird.x + 1; st.hero.z = bird.z; });
    assert.ok(seen.some(e => e.type === 'kill' && e.id === bird.id)); assert.equal(told(seen, 'birdfall').length, 1); const hits = by(seen, low.id); assert.equal(hits.length, 1); assert.ok(Math.abs(hits[0].dmg - K() * k) < 0.1); assert.equal(by(seen, high.id).length, 0);
  }
});
test('정예는 정전기까지 겹쳐도 비법 한 번에 K의 두 배까지만 깎인다', () => {
  const low = elite => {
    const sim = start({ waves: [[g('beetle', 1, 1, { ...far, elite }), g('crow', 1, 1, { hpScale: 1 })], wall] }), s = sim.state; build(sim, 'D', 'shroom'); hold(sim, 'birdfall', 2); hold(sim, 'static', 2); sim.cmd({ type: 'callWave' }); run(sim, 3, park);
    const low = s.enemies.find(e => e.type === 'beetle'), bird = s.enemies.find(e => e.type === 'crow'), d = reach(sim, 'D'), hold2 = st => { low.d = d; if (bird.hp > 0) bird.d = d; };
    let hits = []; run(sim, 6, st => { hold2(st); park(st); bird.hp = bird.maxHp; }); hits = by(run(sim, 3, st => { hold2(st); if (bird.hp > 0) { bird.hp = Math.min(bird.hp, 0.01); st.hero.x = bird.x + 1; st.hero.z = bird.z; } }), low.id); assert.equal(hits.length, 1); return hits[0].dmg / K(s.hero.level);
  };
  assert.ok(Math.abs(low(false) - 3.4) < 0.02); assert.ok(Math.abs(low(true) - 2) < 0.02);
});
test('끈끈한 덫: 덫이 터진 자리에 꿀이 2초(3초) 남는다', () => {
  for (const [rank, time] of [[1, 2], [2, 3], [0, 0]]) {
    const sim = start({ waves: [[g('raccoon', 4, 1, far)], wall] }), s = sim.state; build(sim, 'D', 'trap'); if (rank) hold(sim, 'trapjam', rank); sim.cmd({ type: 'callWave' }); let most = 0, slow = 0; const seen = run(sim, 40, st => { park(st); most = Math.max(most, st.pools.length); for (const p of st.pools) assert.deepEqual([p.r, p.dur, p.trail, p.jam], [1.4, time, true, true]); slow = Math.max(slow, ...st.enemies.map(e => e.slow)); });
    assert.ok(seen.some(e => e.type === 'trapPop')); assert.ok(rank ? most >= 1 && most <= 6 && Math.abs(slow - 0.3) < 1e-9 : most === 0, `${rank} ${most} ${slow}`);
  }
});

// ---- 완성형의 첫 발, 2단의 신바람, 보스 ----
test('완성형의 첫 발: 사거리 안의 작은 놈이 다 쓰러지고 큰 놈은 4분의 1, 보스는 3%. 무르기가 닫히고 같은 완성형은 한 번뿐이다', () => {
  const sim = start({ waves: [[g('raccoon', 1, 1, far), g('boar', 1, 1, { ...far, delay: 0.3 }), g('mouse', 30, 0.05, { ...far, delay: 0.6 })], wall] }), s = sim.state; build(sim, 'E', 'fountain', 'frost'); const t = build(sim, 'D', 'cannon', 'mortar'), keep = st => { for (const e of st.enemies) if (e.d > 30) e.d = 30; };
  sim.cmd({ type: 'callWave' }); run(sim, 22, keep); const hp = new Map(s.enemies.map(e => [e.id, e.hp])); assert.equal(s.enemies.filter(e => e.wave === 1).length, 32); put(sim, 'D'); assert.deepEqual(sim.cmd({ type: 'evolve', plotId: 'D', form: 'siege' }), { ok: true }); assert.ok(t.back); assert.equal(t.loaded, true, '첫 발을 아껴 두고 있다');
  assert.ok(!run(sim, 0.85, keep).some(e => e.type === 'debut')); const seen = run(sim, 0.6, keep), first = seen.find(e => e.type === 'debut'); assert.equal(first.towerId, t.id); assert.equal(first.form, 'siege'); assert.ok(first.count >= 12 && first.r > 0); assert.equal(t.back, null); assert.equal(t.loaded, false); assert.equal(sim.cmd({ type: 'undoEvolve', plotId: 'D' }).reason, 'used');
  assert.equal(seen.filter(e => e.type === 'kill' && e.towerId === t.id && e.enemy === 'mouse').length, first.count); assert.ok(t.kills >= first.count);
  for (const [type, share] of [['raccoon', G.debut.big], ['boar', G.debut.boss]]) { const e = s.enemies.find(x => x.type === type), big = seen.filter(x => x.type === 'hit' && x.id === e.id).map(x => x.dmg).sort((a, b) => b - a)[0]; assert.ok(Math.abs(big / e.maxHp - share) < 0.002, type + big / e.maxHp); assert.ok(hp.get(e.id) > 0); }
  // 팔고 다시 세워도 첫 발은 없다. 다시 불러온 판에서도 없다.
  assert.equal(sim.cmd({ type: 'sell', plotId: 'D' }).ok, true); build(sim, 'D', 'cannon', 'mortar', 'siege'); assert.ok(!run(sim, 4, keep).some(e => e.type === 'debut'));
});
test('첫 발은 아무도 없으면 떼가 올 때까지 아껴 둔다', () => {
  const sim = start({ waves: [[g('mouse', 30, 0.1, far)], wall] }), s = sim.state; build(sim, 'E', 'fountain', 'frost'); build(sim, 'D', 'cannon', 'mortar', 'siege'); assert.ok(!run(sim, 5, park).some(e => e.type === 'debut')); sim.cmd({ type: 'callWave' });
  const e = until(sim, x => x.type === 'debut', 60, park); assert.ok(e.count >= 9, String(e.count));
});
test('2단은 5초 동안 1.5배로 쏜다. 무르고 다시 진화해도 새로 안 준다', () => {
  const sim = start({ waves: [[g('beetle', 1, 1, far)], wall] }), s = sim.state, t = build(sim, 'D', 'sling'); sim.cmd({ type: 'callWave' }); const keep = st => { pin(st, 'beetle', 30); }; run(sim, 4, keep);
  const rate = seconds => run(sim, seconds, keep).filter(e => e.type === 'shot' && e.owner === t.id).length / seconds; put(sim, 'D'); sim.cmd({ type: 'evolve', plotId: 'D', form: 'repeater' }); const fast = rate(3); assert.deepEqual(sim.cmd({ type: 'undoEvolve', plotId: 'D' }), { ok: true }); run(sim, 4, keep); put(sim, 'D'); sim.cmd({ type: 'evolve', plotId: 'D', form: 'repeater' }); const again = rate(4), calm = rate(10);
  assert.ok(Math.abs(fast / calm - 1.5) < 0.15, `${fast} ${calm}`); assert.ok(Math.abs(again / calm - 1) < 0.1, `${again} ${calm}`); assert.ok(s);
});
test('보스는 75%와 50%에서 2.5초씩 드러눕고 25%에서는 안 눕는다. 쓰러지면 12m 안의 작은 놈이 다 쓰러진다', () => {
  const sim = start({ stage: 5, waves: [[g('bear', 1, 1, { ...far, path: 'N' }), g('mouse', 20, 0.1, { ...far, path: 'N', delay: 1 })], wallAt('N')] }), s = sim.state; sim.cmd({ type: 'callWave' }); run(sim, 6, park); const e = s.enemies.find(x => x.boss), cracks = [];
  for (const share of [0.74, 0.49, 0.24]) { e.hp = share * e.maxHp; cracks.push(run(sim, 12, park).filter(x => x.type === 'bossCrack' || x.type === 'bossOpen').map(x => [x.type, x.left ?? x.t])); }
  assert.deepEqual(cracks, [[['bossOpen', 2.5], ['bossCrack', 0.75]], [['bossOpen', 2.5], ['bossCrack', 0.5]], []]);
  for (const x of s.enemies) if (x.type === 'mouse') x.d = Math.max(2, e.d - 4); e.hp = 0.01; const out = run(sim, 4, st => { st.hero.x = e.x + 1; st.hero.z = e.z; }), blast = out.find(x => x.type === 'bossBurst'); assert.equal(blast.r, 12); const mice = out.filter(x => x.type === 'kill' && x.by === 'set'); assert.ok(mice.every(x => x.enemy in G.small.hp)); assert.equal(mice.length, blast.count); assert.ok(blast.count >= 10, String(blast.count));
});
test('봇은 비법을 고르고(good), 한 장만 두 겹 들고(force), 완성형을 덧댄다', () => {
  let s = null; const watch = (e, state) => { s = state; }, run1 = more => play({ stage: 1, seed: 2, think: planner({ slip: 0.4 }), watch, ...more });
  run1({ draft: 'force:boil', limit: 200 }); assert.deepEqual(s.grow.held.map(h => [h.id, h.rank]), [['boil', 2]]);
  run1({ draft: 'good', limit: 140 }); assert.ok(s.grow.held.length >= 2 && s.grow.held.every(h => SECRET_ORDER.includes(h.id)));
  const seen = []; run1({ brace: true, watch: e => { if (e.type === 'braced') seen.push(e); } }); assert.ok(seen.length >= 1, '덧댄 적이 없다');
});

// ---- 검토에서 나온 것 ----
test('가만히 선 대장이 받치는 초소는 늘 그 터에 있는 것이다: 받침 고리가 돌면 띠도 뜬다', () => {
  for (const stage of [1, 3, 5]) {
    const sim = start({ stage }), s = sim.state, p = s.plots.find(q => q.open !== false && !q.shut), t = build(sim, p.id, 'sling');
    for (const far of [1.2, 1.7, 1.9, 2.2, 2.35]) for (let k = 0; k < 8; k++) {
      s.hero.x = p.x + far * Math.cos(k * Math.PI / 4); s.hero.z = p.z + far * Math.sin(k * Math.PI / 4); sim.setMove(0, 0); for (let i = 0; i < 6; i++) sim.step(DT);
      if (s.hero.boost === t.id) assert.equal(s.hero.padPlotId, p.id, `${stage}판 ${far}m ${k}`);
    }
    s.hero.x = p.x + 2.2; s.hero.z = p.z; for (let i = 0; i < 6; i++) sim.step(DT); if (s.hero.boost === t.id) assert.notEqual(sim.cmd({ type: 'evolve', plotId: p.id, form: 'repeater' }).reason, 'notOnPad');
  }
});
test('새가 안 오는 판에는 추락 주의가 안 나온다. 까마귀가 오는 위험을 받으면 나올 수 있다', () => {
  const dealt = (stage, risk) => {
    let n = 0;
    for (let seed = 1; seed <= 3; seed++) play({ stage, seed, think: planner({ slip: 0.4 }), risk, watch: (e, s) => { if (e.type === 'draftOffer') n += s.grow.draft.options.filter(o => o.id === 'birdfall').length; } });
    return n;
  };
  assert.equal(dealt(1, 0), 0); assert.ok(dealt(3, 0) > 0, '셋째 판도 다섯째 웨이브부터 새가 온다'); assert.ok(dealt(2, 0) > 0);
});
test('등불까지 덧댄 허수아비는 우두머리에게 대신 맞고도 안 쓰러지고 곁의 초소를 지킨다', () => {
  const go = lamp => {
    const sim = start({ waves: [[g('boar', 1, 1, { hpScale: 900 })], wall] }), s = sim.state; build(sim, 'D', 'cannon', 'mortar'); const t = build(sim, 'C', 'scarecrow', 'chime', 'belfry');
    if (lamp) for (let i = 0; i < 3; i++) assert.equal(sim.cmd({ type: 'brace', plotId: 'C' }).ok, true);
    sim.cmd({ type: 'callWave' }); const seen = run(sim, 90, st => { st.hero.x = 24; st.hero.z = 11; });
    return { fell: seen.filter(e => e.type === 'decoy' && e.tower === t.id).length, stood: seen.filter(e => e.type === 'ability' && e.id === 'strawTwin' && e.towerId === t.id && e.tier === 1).length, straw: t.straw };
  };
  const plain = go(false), lit = go(true); assert.ok(plain.fell > 0); assert.equal(lit.fell, 0); assert.ok(lit.stood > 0);
});
test('바쁜 손과 정전기도 일하면 알린다: 칸이 반짝인다', () => {
  const sim = start({ waves: [[g('beetle', 1, 1, far)], wall] }), s = sim.state; build(sim, 'E', 'cannon'); hold(sim, 'throw', 1); hold(sim, 'static', 1); sim.cmd({ type: 'callWave' });
  const p = s.plots.find(q => q.id === 'E'), d = reach(sim, 'E', 'E'); build(sim, 'D', 'shroom'); const seen = run(sim, 40, st => { st.hero.x = p.x + 1.5; st.hero.z = p.z; pin(st, 'beetle', d); });
  assert.ok(told(seen, 'throw').length > 0, 'throw'); assert.ok(told(seen, 'static').length > 0, 'static');
});
test('완성형의 첫 발은 사거리 안에 놈이 있으면 3초 안에, 없으면 처음 들어올 때 초소 곁에서 나간다', () => {
  let here = 0, late = 0, near = 0, far = 0;
  for (const stage of [1, 2, 3, 4, 5]) for (const seed of [31, 32]) {
    const at = new Map(); play({ stage, seed, think: planner({ slip: 0.3 }), brace: true, watch: (e, s) => {
      if (e.type === 'evolve' && e.level === 3) { const t = s.towers.find(x => x.id === e.towerId); if (s.enemies.some(o => (!o.hidden || o.revealed) && Math.hypot(o.x - t.x, o.z - t.z) < t.range - 0.5)) at.set(e.towerId, s.t); }
      if (e.type === 'debut') { if (e.far) far++; else near++; if (at.has(e.towerId)) { here++; if (s.t - at.get(e.towerId) > 3) late++; } }
    } });
  }
  // 쏘기 전에 다 지나가 버리면 다음 무리를 기다린다: 그런 것이 셋에 하나를 안 넘는다.
  assert.ok(here >= 5, String(here)); assert.ok(late <= here / 3, `${late}/${here}`); assert.ok(near >= far * 4, `${near} ${far}`);
});
test('짓고 진화하고 덧대고 무르고 팔기를 되풀이해도 버는 것은 없다', () => {
  const sim = start({ waves: [[g('beetle', 1, 1, { hpScale: 900, path: 'N' })], [g('ant', 1)]] }), s = sim.state; build(sim, 'E', 'fountain', 'frost'); sim.cmd({ type: 'callWave' }); run(sim, 1);
  const had = [s.money, s.grow.xp]; let debuts = 0, low = Infinity;
  for (let i = 0; i < 6; i++) {
    build(sim, 'D', 'cannon', 'mortar'); assert.deepEqual(sim.cmd({ type: 'undoEvolve', plotId: 'D' }), { ok: true }); assert.deepEqual(sim.cmd({ type: 'evolve', plotId: 'D', form: 'mortar' }), { ok: true });
    sim.cmd({ type: 'evolve', plotId: 'D', form: 'siege' }); sim.cmd({ type: 'brace', plotId: 'D' }); debuts += run(sim, 2).filter(e => e.type === 'debut').length; put(sim, 'D'); assert.equal(sim.cmd({ type: 'sell', plotId: 'D' }).ok, true);
    assert.ok(s.money < low, `${i} ${s.money} ${low}`); low = s.money;
  }
  assert.ok(s.money < had[0]); assert.equal(s.grow.xp, had[1]); assert.ok(debuts <= 1);
});
test('숲이 익숙해진다: 한 종류가 큰 놈을 거의 다 때리면 다음 웨이브에 그 종류가 덜 듣고, 섞으면 풀린다', () => {
  const waves = Array.from({ length: 7 }, () => [g('beetle', 3, 1, { hpScale: 0.3 })]), go = families => {
    const sim = start({ waves }), seen = []; families.forEach((f, i) => build(sim, 'DECB'[i], f));
    for (let n = 1; n <= 5; n++) { sim.cmd({ type: 'callWave' }); seen.push(...run(sim, 30, park).filter(e => e.type === 'wary')); } return [seen, sim.state.grow.wary];
  };
  const [one, now] = go(['cannon', 'cannon']); assert.ok(one.length >= 1 && one.every(e => e.wave >= 4 && e.list.every(o => o.family === 'cannon' && o.cut >= 0.1 && o.cut <= 0.8)), JSON.stringify(one)); assert.equal(now[0].family, 'cannon');
  const mixed = go(['cannon', 'sling', 'mirror', 'cannon'])[0].flatMap(e => e.list.map(o => o.cut)); assert.ok(mixed.every(cut => cut < 0.8), mixed.join());
});
test('숲이 익숙해진다: 두 종류만으로 큰 놈을 다 잡으면 둘 다 덜 듣고, 셋째가 거들면 풀린다', () => {
  const W = V5_RULES.wary, { cut } = W.duo;
  assert.deepEqual(waryCuts({}, W), {}); assert.deepEqual(waryCuts({ cannon: 50, sling: 45, hive: 5 }, W), { sling: cut, cannon: cut });
  assert.deepEqual(waryCuts({ cannon: 97, sling: 3 }, W), { cannon: W.max }); assert.deepEqual(waryCuts({ cannon: 34, sling: 34, hive: 32 }, W), {});
});
