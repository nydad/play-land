// 5.2.0 남는 것의 저장 (src/ui/v5/growth.js, docs/V5-GROWTH.md §2, §7.5): 벌고, 만들고, 입고, 옛 메달은 한 번만, 막힌 저장.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeGrowth, cleanGrowth, oldCones, nextGoal, newRunKey, GROW_KEY, OLD_KEY } from '../src/ui/v5/growth.js';
import { SHELVES, kitOf } from '../src/data/v5/shop.js';
import { readFileSync } from 'node:fs';
import { makeProgress, makeKeeper, RUN_KEY } from '../src/ui/v5/progress.js';
import { createSim } from '../src/sim/index.js';
import { V5_STAGES } from '../src/data/v5/stages.js';

const box = (init = {}) => { const m = new Map(Object.entries(init).map(([k, v]) => [k, JSON.stringify(v)])); return { m, getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const at = (store, more = {}) => makeGrowth({ storage: () => store, ...more });
const OLD = { v: 1, stages: { 1: { clear: true, barn: true, special: false }, 2: { clear: true, barn: false, special: false }, 3: { clear: false } }, night: { 1: true } };

test('옛 메달은 한 번만 쳐 준다. 옛 칸은 그대로 둔다', () => {
  const store = box({ [OLD_KEY]: OLD }), was = store.m.get(OLD_KEY), sum = (11 + 6) + (12 + 3) + 5; assert.equal(oldCones(OLD), sum); assert.equal(oldCones(null), 0);
  const a = at(store); assert.deepEqual([a.welcome, a.cones, a.moon(1), a.moon(2)], [sum, sum, 1, 0]); const b = at(store); assert.deepEqual([b.welcome, b.cones], [0, sum]); assert.equal(store.m.get(OLD_KEY), was);
  const fresh = box(), c = at(fresh); assert.deepEqual([c.welcome, c.cones], [0, 0]); fresh.setItem(OLD_KEY, JSON.stringify(OLD)); const d = at(fresh); assert.deepEqual([d.welcome, d.cones, d.moon(1)], [sum, sum, 1], '옛 판으로 돌아가 딴 것도 돌아오면 쳐 준다'); assert.equal(at(fresh).welcome, 0);
  const here = box(), e = at(here); here.setItem(OLD_KEY, JSON.stringify(OLD)); const won = e.finish({ run: 'a', stage: 1, waves: 7, won: true, medals: 2 }).cones; const f = at(here); assert.deepEqual([f.welcome, f.cones], [0, won], '이 판에서 딴 메달은 finish가 주고 끝이다');
  here.m.delete(OLD_KEY); at(here); here.setItem(OLD_KEY, JSON.stringify(OLD)); assert.equal(at(here).welcome, 0, '옛 칸을 한 번 못 읽어도 또 주지 않는다');
});
test('벌기: 같은 판은 더 나아간 만큼만', () => {
  const store = box(), gr = at(store);
  assert.deepEqual(gr.finish({ run: 'a', stage: 1, waves: 3 }), { cones: 3, moon: false, record: false, best: 0, left: 3 }); assert.equal(gr.finish({ run: 'a', stage: 1, waves: 3 }).cones, 0); assert.equal(at(store).finish({ run: 'a', stage: 1, waves: 5 }).cones, 2, '새로 고친 뒤에도');
  assert.equal(gr.finish({ run: 'a', stage: 1, waves: 7, won: true, medals: 3, kills: 50, sweep: 20 }).cones, 2 + 4 + 9); assert.equal(gr.finish({ run: 'a', stage: 1, waves: 7, won: true }).cones, 0);
  const far = gr.finish({ run: 'a', stage: 1, waves: 12, kills: 80, sweep: 9 }); assert.deepEqual([far.cones, far.record, far.best], [5, true, 12]); assert.deepEqual(gr.total, { runs: 1, kills: 80, sweep: 20 });
  const next = gr.finish({ run: 'b', stage: 1, waves: 9, won: true }); assert.deepEqual([next.cones, next.record, next.best], [7 + 4 + 2, false, 12]); assert.equal(gr.finish({ run: 'c', stage: 1, waves: 7, practice: true }).cones, 0); assert.equal(gr.finish({ run: 'd', stage: 9, waves: 7 }).cones, 0); assert.equal(gr.finish({ stage: 1, waves: 7 }).cones, 0);
  assert.notEqual(newRunKey(), newRunKey());
  // 창 둘이 번갈아 끝내도 저마다 한 번씩만 받는다.
  const two = box(), x = at(two), y = at(two); let sum = 0; for (let i = 0; i < 5; i++) sum += x.finish({ run: 'x', stage: 1, waves: 7, won: true }).cones + y.finish({ run: 'y', stage: 1, waves: 1 }).cones; assert.deepEqual([sum, at(two).cones, at(two).total.runs], [11 + 1, 12, 2]);
});
test('달: 앞 달부터 하나씩, 이어서 깬 판은 안 딴다', () => {
  const gr = at(box()); assert.deepEqual([1, 2].map(k => gr.moonOpen(3, k)), [true, false]); assert.equal(gr.finish({ run: 'a', stage: 3, waves: 7, won: true, moon: 2 }).moon, false); assert.equal(gr.finish({ run: 'b', stage: 3, waves: 7, won: true, moon: 1, resumed: true }).moon, false);
  const got = gr.finish({ run: 'c', stage: 3, waves: 7, won: true, moon: 1 }); assert.deepEqual([got.moon, got.cones, gr.moon(3), gr.moons], [true, 7 + 6 + 1 + 5, 1, 1]); assert.equal(gr.finish({ run: 'd', stage: 3, waves: 7, won: true, moon: 1 }).cones, 7 + 6 + 1); assert.ok(gr.moonOpen(3, 2) && !gr.moonOpen(3, 3));
});
test('만들고 입기: 앞의 것부터, 값만큼, 둘까지', () => {
  const store = box({ [GROW_KEY]: { v: 1, paid: true, earned: 160 } }), gr = at(store); assert.ok(gr.canBuy);
  assert.deepEqual(gr.buy('boots'), { ok: false, reason: 'order' }); assert.deepEqual(gr.buy('zzz'), { ok: false, reason: 'badArg' }); assert.deepEqual(gr.wear('pin'), { ok: false, reason: 'badArg' });
  for (const id of ['pin', 'boots']) assert.deepEqual(gr.buy(id), { ok: true, off: null }); assert.equal(gr.yields, 'pin'); assert.deepEqual(gr.buy('feather'), { ok: true, off: 'pin' }); assert.deepEqual([gr.cones, gr.worn, gr.barn], [160 - 56, ['boots', 'feather'], 1]); assert.equal(gr.buy('pin').reason, 'made'); assert.equal(gr.wear('pin').reason, 'full');
  assert.deepEqual(gr.wear('boots', false), { ok: true }); assert.equal(gr.yields, null); assert.deepEqual(gr.wear('pin'), { ok: true }); assert.deepEqual(at(store).kit(), kitOf(['pin', 'boots', 'feather'], ['pin', 'feather'])); assert.deepEqual(gr.buy('basket'), { ok: true, off: 'pin' }); assert.equal(gr.buy('pinwheel').ok, true); assert.equal(gr.cones, 9); assert.equal(gr.buy('lone').reason, 'cones');
  const wear = gr.shelves()[0], book = gr.shelves()[1]; assert.ok(wear.items.every(i => i.state === 'made')); assert.deepEqual(book.items.map(i => i.state), ['next', 'later', 'later', 'later', 'later']); assert.deepEqual([book.items[0].short, book.items[0].ok], [3, false]); assert.equal(gr.shelves().length, SHELVES.length);
  assert.deepEqual(nextGoal(gr, 1, [true, false, false]), { kind: 'near', id: 'lone', name: '외딴 초소', short: 3 });
  const poor = at(box()); assert.deepEqual(nextGoal(poor, 1, [true, false, true]).kind, 'near'); const none = at(box({ [GROW_KEY]: { v: 1, paid: true, earned: 65, made: ['pin', 'boots', 'feather'].concat('lone') } })); assert.equal(none.cones, 0); assert.deepEqual(nextGoal(none, 1, [true, true, false]), { kind: 'medal', which: 2 }); assert.deepEqual(nextGoal(none, 1, [true, true, true]), { kind: 'moon', step: 1 });
});
test('막힌 저장, 깨진 저장, 연습', () => {
  let fails = 0; const wall = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } }, gr = at(wall, { onFail: () => fails++ }); assert.equal(gr.finish({ run: 'a', stage: 1, waves: 7, won: true }).cones, 11); assert.equal(gr.buy('pin').ok, true); assert.equal(gr.cones, 1); assert.ok(fails >= 2);
  const none = makeGrowth({ storage: () => { throw new Error('blocked'); } }); assert.equal(none.cones, 0);
  const bad = box(); bad.m.set(GROW_KEY, '{oops'); assert.equal(at(bad).cones, 0); assert.deepEqual(cleanGrowth({ earned: -5, made: ['x', 'pin'], worn: ['boots', 'pin'], moon: { 1: 99 }, climb: { 2: 3, 3: 30 } }), { v: 1, paid: false, earned: 0, made: ['pin'], worn: ['pin'], moon: { 1: 5 }, climb: { 3: 30 }, total: { runs: 0, kills: 0, sweep: 0 }, runs: [], old: null, firstDone: false });
  const store = box({ [OLD_KEY]: OLD }), off = at(store, { disabled: true }); assert.equal(off.cones, 0); off.finish({ run: 'a', stage: 1, waves: 7 }); assert.equal(store.m.has(GROW_KEY), false);
  // 읽히지만 안 써지는 칸(꽉 찬 저장): 산 것이 그 자리에서는 남는다.
  const full = box({ [GROW_KEY]: { v: 1, paid: true, earned: 20 } }), set = full.setItem; full.setItem = () => { throw new Error('full'); }; const h = at(full); assert.equal(h.buy('pin').ok, true); assert.equal(h.finish({ run: 'a', stage: 1, waves: 3 }).left, 13); assert.deepEqual(h.made, ['pin']); full.setItem = set; h.wear('pin', false); assert.deepEqual([at(full).made, at(full).cones], [['pin'], 13]);
});
test('쉬는 틈 뒤에 들판이 비어도 이어하기 칸은 sim의 자리를 따라간다', () => {
  // 2웨이브의 튼튼한 놈 하나가 남은 채 틈이 시작한다: breather는 났는데 자리는 아직 없다. 그놈이 쓰러진 뒤에야 자리가 생기고, 그때는 이벤트가 없다.
  const g = (enemy, hpScale) => ({ enemy, count: 1, interval: 1, delay: 0, path: 'N', elite: false, hpScale }), waves = [[g('ant', 1)], [g('raccoon', 900)], [g('ant', 1)]].map(groups => ({ pay: 0, groups }));
  const store = box(), kept = makeProgress({ storage: () => store }), keeper = makeKeeper(kept), sim = createSim({ campaign: 'v5', stage: 1, seed: 3, data: { WAVES: [waves], CHAPTERS: [V5_STAGES[0].data.CHAPTERS[0]] }, nearTowers: true, manualUpgrade: true }), s = sim.state;
  sim.cmd({ type: 'skipIntro' }); sim.cmd({ type: 'ready' }); let breath = 0, late = null, events = 0;
  for (let i = 0; i < 120 * 30 && s.wave.latest < 3; i++) {
    s.barn.hp = 100; for (const e of s.enemies) { if (e.type === 'ant') { s.hero.x = e.x + 1; s.hero.z = e.z; } if (e.type === 'raccoon' && breath && s.t > breath + 1) { e.hp = Math.min(e.hp, 1); s.hero.x = e.x + 1; s.hero.z = e.z; } }
    sim.step(1 / 30); for (const e of sim.drainEvents()) if (e.type === 'breather') { events++; breath = s.t; assert.equal(sim.retryPoint(), null); }
    if (keeper.see(sim, { night: 0, run: 'a' })) late = s.t;
    assert.equal(kept.run?.wave ?? null, sim.retryPoint()?.wave ?? null);
  }
  assert.equal(events, 1); assert.ok(late > breath + 1, '자리는 이벤트보다 늦게 생겼다'); assert.deepEqual([kept.run.wave, kept.run.run, keeper.see(sim)], [3, 'a', false]);
});
test('5.1.0에서 쉬던 판을 그대로 이어서 한다', () => {
  // tests/_fixtures/v5-runs-510.json: 5.1.0의 sim으로 돌린 판의 이어하기 칸 둘 (2판 낮, 5판 밤 바뀐 판).
  const runs = JSON.parse(readFileSync(new URL('./_fixtures/v5-runs-510.json', import.meta.url)));
  assert.equal(runs.length, 2);
  for (const r of runs) {
    const kept = makeProgress({ storage: () => box({ [RUN_KEY]: r }) }).run; assert.deepEqual(kept, r);
    const s = createSim({ campaign: 'v5', stage: r.stage, seed: r.data.v5.seed, vary: r.vary, night: Number(r.night) || 0, resume: kept.data, manualUpgrade: true, nearTowers: true, autoBuild: false, kit: { worn: ['pin'] } }).state;
    assert.deepEqual([s.stage5, s.moon, s.wave.next, s.towers.length, s.money, s.grow.worn], [r.stage, r.night ? 1 : 0, r.wave, r.data.towers.length, r.data.money, []]);
  }
  assert.equal(makeProgress({ storage: () => box({ [RUN_KEY]: { ...runs[0], v: '5.0.1' } }) }).run, null, '더 옛 판은 버린다');
});
