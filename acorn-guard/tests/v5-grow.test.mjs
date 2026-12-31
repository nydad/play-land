// 5.1.0 한 판 안에서 자란다 (docs/V5-GROWTH.md §1, §4, §7): 자료, 점수와 레벨, 비법 고르기, 선물, 위험 카드, 덧대기, 전적, 싹쓸이, 몰아치기, 저장.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { V5_STAGES } from '../src/data/v5/stages.js';
import { V5_RULES } from '../src/data/v5/tuning.js';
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
  assert.equal(Object.keys(SECRETS).length, 18); assert.equal(SECRET_ORDER.length, 13); assert.equal(new Set(SECRET_ORDER).size, 13);
  for (const [id, r] of Object.entries(SECRETS)) {
    assert.equal(r.text.length, 2); assert.equal(r.v.length, 2); assert.ok(r.name);
    for (const t of r.text) assert.ok(/다$/.test(t) && !/[!?]/.test(t), id + ' ' + t);
    for (const m of [...r.mates, ...matesOf(id)]) assert.ok(m in SECRETS && m !== id, id + ' ' + m);
  }
  assert.ok(SECRET_ORDER.every(id => !SECRETS[id].locked)); assert.deepEqual(Object.keys(SECRETS).filter(id => SECRETS[id].locked), ['lone', 'backroll', 'spores', 'markshare', 'afterglow']);
  assert.ok(FIRST_THREE.every(id => SECRET_ORDER.includes(id)));
  assert.equal(G.hero.at.length, 8); assert.ok(G.horde.dens.every(r => r.length === 7)); assert.ok(Object.isFrozen(G.horde.dens[0]));
  for (const n of V5_GROW_EVENTS) assert.ok(V5_SILENT.has(n) || n in V5_CUES, n);
  assert.deepEqual([V5_FORMS.dragnet.name, V5_FORMS.prism.name, V5_FORMS.sunlance.name, V5_FORMS.longbow.name], ['하늘 그물', '무지개 거울', '햇살창', '큰활']);
});
test('판을 열면 s.grow의 꼴이 정해져 있다', () => {
  const s = start().state;
  assert.deepEqual(s.grow, { xp: 0, worn: [], held: [], slots: 6, rerolls: 1, queue: 0, draft: null, streak: { n: 0, left: 0, best: 0 }, sweep: { best: 0 }, kills: 0, bestTower: null, rush: null, climb: null });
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
  assert.equal(sim.cmd({ type: 'stay' }).reason, 'badArg');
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
test('위험 카드: 도토리 80과 비법 하나가 바로 온다', () => {
  const sim = start({ money: 400 }), s = sim.state; let asked = null;
  for (let i = 0; i < 6000 && !asked; i++) { s.barn.hp = 100; if (s.wave.canCall && s.wave.next < 3) sim.cmd({ type: 'callWave' }); if (s.grow.draft) sim.cmd({ type: 'draft', pick: 0 }); for (const e of s.enemies) if (e.d > 4) e.hp = 0.001; chase(s); sim.step(DT); asked = sim.drainEvents().find(e => e.type === 'riskOffer') ?? null; }
  assert.ok(asked); assert.deepEqual(s.risk.options[1].reward, { acorns: 80, draft: 1 });
  while (s.grow.draft) sim.cmd({ type: 'draft', pick: 0 });
  // 위험을 묻는 동안은 비법이 안 뜬다.
  assert.ok(!run(sim, 1).some(e => e.type === 'draftOffer'));
  const money = s.money; assert.deepEqual(sim.cmd({ type: 'risk', pick: 1 }), { ok: true }); assert.equal(s.money - money, 80);
  sim.drainEvents(); sim.step(DT); assert.equal(s.grow.draft.why, 'risk'); assert.equal(sim.drainEvents().find(e => e.type === 'draftOffer').why, 'risk');
});
test('덧대기: 완성형에만 세 번, 힘과 사거리와 멈추지 않는 등불. 무르기는 닫힌다', () => {
  const sim = start(), s = sim.state; build(sim, 'E', 'fountain', 'frost'); let t = build(sim, 'D', 'cannon', 'mortar');
  assert.equal(t.braceCost, null); assert.equal(sim.cmd({ type: 'brace', plotId: 'D' }).reason, 'badArg'); assert.equal(sim.cmd({ type: 'brace', plotId: 'zz' }).reason, 'badArg');
  assert.deepEqual(sim.cmd({ type: 'evolve', plotId: 'D', form: 'siege' }), { ok: true });
  const whole = t.invested, five = n => Math.round(n / 5) * 5, prices = [0.25, 0.45, 0.7].map(k => five(whole * k)), info = () => sim.towerInfo(t.id);
  assert.equal(t.braceCost, prices[0]); assert.deepEqual(info().brace, { step: 0, cost: prices[0], ok: true, reason: null }); assert.ok(t.back);
  const range = info().range, dps = info().dps, money = s.money; sim.drainEvents();
  assert.deepEqual(sim.cmd({ type: 'brace', plotId: 'D' }), { ok: true }); assert.deepEqual(sim.drainEvents().find(e => e.type === 'braced'), { type: 'braced', towerId: t.id, step: 1 });
  assert.equal(s.money, money - prices[0]); assert.ok(Math.abs(info().dps / dps - 1.15) < 0.02, String(info().dps / dps)); assert.equal(info().range, range); assert.equal(sim.cmd({ type: 'undoEvolve', plotId: 'D' }).reason, 'used');
  sim.cmd({ type: 'brace', plotId: 'D' }); assert.ok(Math.abs(info().range / range - 1.1) < 1e-9);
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
