// 5.2.0 판이 끝나도 자란다 (docs/V5-GROWTH.md §2, §3): 공방 자료와 kit, 책의 다섯 비법, 더 버티기, 밤 사다리.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { V5_STAGES } from '../src/data/v5/stages.js';
import { V5_RULES } from '../src/data/v5/tuning.js';
import { SECRETS } from '../src/data/v5/secrets.js';
import { SHELVES, SHOP_ITEMS, WEARS, BOOKS, kitOf, cleanKit, conesOf, barnStep } from '../src/data/v5/shop.js';
import { CLIMB, CLIMB_TWISTS, climbWave, climbTwist, climbBoss, climbTough, waveOf } from '../src/data/v5/climb.js';
import { V5_MOONS, moonStep } from '../src/data/v5/vary.js';
import { climbLog, climbPush } from '../src/sim/v5-climb.js';
import { smallType } from '../src/data/v5/horde.js';
import { ENEMIES, flies } from '../src/data/enemies.js';
import { play, planner } from '../tools/v5-bots.mjs';

const DT = 1 / 30, NOKIT = kitOf(), FULL = kitOf(Object.keys(SHOP_ITEMS), ['pin', 'boots']);
const g = (enemy, count, interval = 1, { hpScale = 0.001, elite = false, delay = 0, path = 'N' } = {}) => ({ enemy, count, interval, delay, path, elite, hpScale }), far = { hpScale: 9000 };
const dataOf = (stage, waves, money) => ({ CHAPTERS: [{ ...V5_STAGES[stage - 1].data.CHAPTERS[0], startMoney: money }], ...(waves && { WAVES: [waves.map(groups => ({ pay: 0, groups }))] }) });
const open = ({ stage = 1, waves = null, money = 30000, seed = 3, ...rest } = {}) => createSim({ campaign: 'v5', stage, seed, data: dataOf(stage, waves, money), nearTowers: true, manualUpgrade: true, ...rest });
const start = opts => { const sim = open(opts); sim.cmd({ type: 'skipIntro' }); return sim; };
const run = (sim, seconds, each) => { const seen = []; for (let i = 0; i < Math.round(seconds * 30); i++) { each?.(sim.state); sim.step(DT); for (const e of sim.drainEvents()) seen.push({ ...e, at: sim.state.t }); } return seen; };
const put = (sim, plotId) => { const s = sim.state, p = s.plots.find(q => q.id === plotId); s.hero.x = p.x + 1.5; s.hero.z = p.z; sim.setMove(0, 0); run(sim, 0.2); };
const build = (sim, plotId, family, ...forms) => { put(sim, plotId); assert.deepEqual(sim.cmd({ type: 'build', plotId, family }), { ok: true }); for (const form of forms) assert.deepEqual(sim.cmd({ type: 'evolve', plotId, form }), { ok: true }, form); return sim.state.towers.find(t => t.plotId === plotId); };
const park = s => { s.hero.x = 24; s.hero.z = 11; }, hold = (sim, id, rank = 1) => sim.state.grow.held.push({ id, rank });
const told = (seen, id) => seen.filter(e => e.type === 'secret' && e.id === id);
const chase = s => { const e = s.enemies.find(x => !x.boss); if (e) { s.hero.x = e.x + 1; s.hero.z = e.z; } };
// 한 웨이브짜리 판을 이긴 자리. 버티기는 그 뒤가 8웨이브다.
const won = opts => { const sim = start({ waves: [[g('ant', 1, 1)]], ...opts }); build(sim, 'D', 'sling'); build(sim, 'E', 'sling'); sim.cmd({ type: 'callWave' }); for (let i = 0; i < 90 * 30 && sim.state.phase !== 'chapterClear'; i++) { chase(sim.state); sim.step(DT); } assert.equal(sim.state.phase, 'chapterClear'); sim.drainEvents(); return sim; };

test('공방: 열일곱 개, 값의 합 472, 이름과 글', () => {
  const all = SHELVES.flatMap(s => s.items); assert.equal(all.length, 17); assert.equal(new Set(all.map(i => i.id)).size, 17); assert.equal(all.reduce((n, i) => n + i.cost, 0), 472);
  for (const s of SHELVES) for (let i = 1; i < s.items.length; i++) assert.ok(s.items[i].cost > s.items[i - 1].cost, s.items[i].id);
  for (const i of all) assert.ok(i.name && /다$/.test(i.text) && !/[!?]/.test(i.text), i.id);
  assert.deepEqual(BOOKS, Object.keys(SECRETS).filter(id => SECRETS[id].locked).sort((a, b) => SHOP_ITEMS[a].cost - SHOP_ITEMS[b].cost));
  assert.deepEqual(NOKIT, { worn: [], secrets: [], start: 0, hammer: false, early1: false, latch: false, lamp: false, bell: false, yard: false });
  assert.deepEqual(kitOf(['pin', 'purse1', 'lone'], ['pin', 'feather']), { ...NOKIT, worn: ['pin'], secrets: ['lone'], start: 40 }); assert.equal(kitOf(WEARS, WEARS).worn.length, 2);
  assert.deepEqual(cleanKit(null), NOKIT); assert.deepEqual(cleanKit(FULL), FULL); assert.deepEqual(cleanKit({ worn: 'x', start: 1e9, hammer: 1 }), { ...NOKIT, start: 40 });
  assert.equal(conesOf({ stage: 1, waves: 7, won: true, medals: 3 }), 7 + 4 + 9); assert.equal(conesOf({ stage: 5, waves: 7, won: true, night: 3, moons: 1, climb: 6 }), 7 + 8 + 3 + 5 + 6); assert.equal(conesOf({ stage: 2, waves: 4 }), 4);
  assert.deepEqual([0, 2, 3, 6, 10, 13, 16, 17].map(barnStep), [0, 0, 1, 2, 3, 4, 4, 5]);
});
test('버티기의 셈: 같은 값이면 같은 웨이브, 다섯마다 우두머리, 규칙은 잇달아 같지 않다', () => {
  for (const { id, data } of V5_STAGES) {
    const roads = new Set([...data.CHAPTERS[0].newPaths, 'E2', ...data.MAP.paths.map(p => p.id)]);
    for (const seed of [1, 7]) for (let n = 8; n <= 60; n++) {
      const w = climbWave(id, seed, n); assert.deepEqual(w, climbWave(id, seed, n)); assert.equal(w.pay, CLIMB.pay); assert.ok(Object.isFrozen(w) && Object.isFrozen(w.groups));
      for (const q of w.groups) { assert.ok(ENEMIES[q.enemy] && roads.has(q.path), q.path); assert.ok(q.count >= 1 && (!smallType(q.enemy) || q.count <= CLIMB.cap), `${id} ${n} ${q.enemy} ${q.count}`); assert.ok(Number.isFinite(q.interval) && q.interval > 0 && q.delay >= 0); }
      const boss = climbBoss(id, n), bosses = w.groups.filter(q => ENEMIES[q.enemy].boss); assert.deepEqual(bosses.map(q => q.enemy), n % 5 ? [] : [boss]);
      const twist = climbTwist(id, seed, n); assert.ok(twist in CLIMB_TWISTS); if ((n - 8) % 3) assert.equal(twist, climbTwist(id, seed, n - 1)); else if (n > 8) assert.notEqual(twist, climbTwist(id, seed, n - 1));
      if (twist === 'birds') assert.ok(w.groups.some(q => flies(q.enemy)), `${id} ${n}`); if (twist === 'crowns') assert.ok(w.groups.filter(q => q.elite).length >= 3); if (twist === 'rushes') assert.equal(w.groups.filter(q => q.rush).length, 2, `${id} ${n}`);
    }
    assert.ok(!data.MAP.paths.some(p => p.id === 'W') === ![10, 15, 20, 25, 30, 35].some(n => climbBoss(id, n) === 'antking'));
    assert.equal(waveOf(id, 1, 7), data.WAVES[0][6]); assert.equal(waveOf(id, 1, 0), null); assert.deepEqual(waveOf(id, 1, 9), climbWave(id, 1, 9));
  }
  assert.deepEqual([7, 8, 11, 12, 16, 17].map(climbTough), [1, 1, 1, CLIMB.tough.mul, CLIMB.tough.mul, CLIMB.tough.mul ** 2]);
});
test('더 버티기: 이긴 판에서만, 8웨이브부터 끝이 없다. 숨 돌리는 틈에 규칙과 도토리', () => {
  const sim = won(), s = sim.state, money = s.money; assert.deepEqual(sim.cmd({ type: 'stay' }), { ok: true });
  const seen = sim.drainEvents(); assert.deepEqual(seen.find(e => e.type === 'stay'), { type: 'stay', wave: 8 }); const twist = climbTwist(1, 3, 8);
  assert.deepEqual(seen.find(e => e.type === 'climbTwist'), { type: 'climbTwist', id: twist, wave: 8, until: 10, acorns: 60 }); assert.equal(s.money, money + 60);
  assert.deepEqual(s.grow.climb, { wave: 8, twist, best: 7, over: false }); assert.deepEqual([s.phase, s.wave.total, s.wave.breather, s.grow.slots], ['countdown', null, true, 8]); assert.ok(s.wave.nextIn > CLIMB.count && s.wave.nextIn <= CLIMB.rest);
  assert.equal(sim.cmd({ type: 'stay' }).reason, 'phase'); assert.ok(sim.retryPoint());
  sim.cmd({ type: 'callWave' }); run(sim, 12); assert.ok(s.enemies.length > 5); const small = s.enemies.find(e => !e.elite && e.type === 'ant'); assert.ok(small.maxHp <= 45);
  const old = createSim({ seed: 1 }); assert.equal(old.cmd({ type: 'stay' }).reason, 'badArg'); assert.equal(old.state.moon, undefined);
});
test('곳간이 비면 진 것이 아니라 기록이다: climbOver, lost 이벤트도 s.loss도 없다', () => {
  const sim = won(), s = sim.state; for (const t of [...s.towers]) sim.cmd({ type: 'sell', towerId: t.id }); sim.cmd({ type: 'stay' }); const seen = [];
  for (let i = 0; i < 400 * 30 && !s.grow.climb.over; i++) { park(s); if (s.grow.draft) sim.cmd({ type: 'draft', pick: 0 }); sim.step(DT); seen.push(...sim.drainEvents()); }
  const over = seen.filter(e => e.type === 'climbOver'); assert.equal(over.length, 1); assert.equal(over[0].wave, s.grow.climb.best); assert.equal(over[0].reached, s.grow.climb.wave); assert.ok(over[0].wave >= 7);
  assert.ok(!seen.some(e => e.type === 'lost')); assert.equal(s.loss, null); assert.equal(s.phase, 'lost'); assert.equal(sim.retryPoint(), null); assert.equal(sim.cmd({ type: 'stay' }).reason, 'phase');
});
test('버티다 이어서 하기: 규칙, 기록, 칸, kit이 그대로고 끝이 없다', () => {
  const kit = kitOf(['pin', 'yard', 'lone'], ['pin']), sim = won({ kit }), s = sim.state; s.barn.hp = 50; sim.cmd({ type: 'stay' }); assert.equal(s.barn.hp, 80, '넓은 마당');
  const point = JSON.parse(JSON.stringify(sim.retryPoint().data)), again = createSim({ campaign: 'v5', stage: 1, seed: 3, data: dataOf(1, [[g('ant', 1, 1)]], 30000), nearTowers: true, manualUpgrade: true, resume: point }), a = again.state;
  assert.deepEqual(a.grow.climb, s.grow.climb); assert.deepEqual([a.wave.total, a.wave.next, a.grow.slots, a.grow.worn, a.barn.hp, a.money], [null, 2, 8, ['pin'], 80, s.money]);
  again.cmd({ type: 'callWave' }); run(again, 9); assert.equal(a.grow.climb.wave, 8); assert.ok(a.enemies.length);
});
test('다 털린 곳간으로도 버티기를 해 볼 수 있다: 40은 채워서 시작한다. 넓은 마당은 그 위에 얹는다', () => {
  for (const [barn, kit, want] of [[3, null, 40], [55, null, 55], [3, kitOf(['yard'], []), 70]]) { const sim = won({ kit }); sim.state.barn.hp = barn; sim.cmd({ type: 'stay' }); assert.equal(sim.state.barn.hp, want); }
});
test('버티기에서 큰 놈 하나가 밀려나는 길이에는 끝이 있다. 작은 놈과 이야기 판은 그대로다', () => {
  const c = climb => ({ s: { grow: { climb } } }), on = c({ wave: 9 }), big = { type: 'beetle', elite: true }, m = {}; let sum = 0; for (let i = 0; i < 40; i++) sum += climbPush(on, big, m, 1.5); assert.equal(sum, CLIMB.push);
  const ant = {}, day = {}; for (let i = 0; i < 40; i++) { assert.equal(climbPush(on, { type: 'ant' }, ant, 1.5), 1.5); assert.equal(climbPush(c(null), big, day, 1.5), 1.5); }
});
test('통나무는 18웨이브까지 온전하고 그 뒤로 큰 놈에게 덜 듣는다: 밀어 세워 놓고 끝없이 버티지 못한다', () => {
  const at = wave => climbLog({ s: { grow: { climb: { wave } } } }); assert.equal(climbLog({ s: { grow: { climb: null } } }), 1); assert.deepEqual([at(8), at(18)], [1, 1]); assert.ok(at(19) < 1 && at(30) < .2 && at(30) > 0);
});
test('버티기 한 판을 봇이 끝까지: 8을 넘기고, 두 번 돌려도 같다', () => {
  const one = seed => play({ stage: 4, seed, think: planner(), brace: true, draft: 'good', stay: true, limit: 1500 }), a = one(1); assert.ok(a.won && a.climb >= 8, String(a.climb)); assert.deepEqual(a, one(1));
});

test('kit: 도토리, 장작더미, 핀, 입은 것. 빈손이면 5.1.0 그대로다', () => {
  const bare = open(), full = open({ kit: FULL }), b = bare.state, f = full.state;
  assert.equal(f.money, b.money + 40); assert.deepEqual([b.hero.ult, f.hero.ult], [0, 0.3]); assert.deepEqual([b.grow.rerolls, f.grow.rerolls], [1, 2]); assert.deepEqual(f.grow.worn, ['pin', 'boots']);
  assert.equal(f.grow.queue + (f.grow.draft ? 1 : 0), 1); assert.equal(f.grow.draft, null, '글을 읽는 동안에는 안 뜬다'); full.cmd({ type: 'skipIntro' }); const offer = run(full, 1).find(e => e.type === 'draftOffer'); assert.equal(offer.why, 'start');
  const same = open({ kit: NOKIT }); for (const sim of [bare, same]) { sim.cmd({ type: 'skipIntro' }); sim.cmd({ type: 'callWave' }); run(sim, 30); } assert.deepEqual(bare.state, same.state);
});
test('손에 익은 망치: 첫 2단만 20% 싸고 무르면 돌아온다', () => {
  const sim = start({ kit: kitOf(['hammer']) }), bare = start(), s = sim.state; for (const x of [sim, bare]) { build(x, 'D', 'sling'); build(x, 'E', 'cannon'); }
  const paid = (x, plotId, form) => { put(x, plotId); const was = x.state.money; assert.deepEqual(x.cmd({ type: 'evolve', plotId, form }), { ok: true }); return was - x.state.money; }, full = paid(bare, 'D', 'longbow'), cheap = paid(sim, 'D', 'longbow');
  assert.equal(cheap, Math.round(full * 0.8 / 5) * 5); assert.equal(paid(sim, 'E', 'mortar'), paid(bare, 'E', 'mortar'));
  const again = start({ kit: kitOf(['hammer']) }); build(again, 'D', 'sling'); const money = again.state.money; again.cmd({ type: 'evolve', plotId: 'D', form: 'longbow' }); assert.deepEqual(again.cmd({ type: 'undoEvolve', plotId: 'D' }), { ok: true }); assert.equal(again.state.money, money); assert.equal(paid(again, 'D', 'longbow'), cheap); assert.ok(s);
});
test('문 빗장: 첫 놈만 빈손으로 돌아간다. 큰 종: 마지막 종이 곳간을 10 채운다', () => {
  const sim = start({ waves: [[g('raccoon', 2, 4)]], kit: kitOf(['latch']) }), s = sim.state; sim.cmd({ type: 'callWave' }); let hp = s.barn.hp; const seen = run(sim, 120, park);
  assert.equal(seen.filter(e => e.type === 'latched').length, 1); assert.equal(seen.filter(e => e.type === 'sackLost').length, 1); assert.ok(s.barn.hp < hp); assert.equal(s.enemies.length, 0);
  const lost = kit => { const x = start({ waves: [[g('ant', 1, 1), g('ant', 1, 1, { delay: 60 })]], kit }), y = x.state; y.barn.hp = 27; x.cmd({ type: 'callWave' }); const all = run(x, 60, park); return [all.find(e => e.type === 'lastBell'), y.barn.hp]; };
  const [bell, up] = lost(kitOf(['latch', 'bell'])), [plain, low] = lost(kitOf(['latch'])); if (bell || plain) { assert.equal(bell.heal, 10); assert.equal(up, low + 10); }
});
test('책의 비법은 kit에 있을 때만 뽑힌다', () => {
  const drawn = kit => { const ids = new Set(); for (let seed = 1; seed <= 40; seed++) { const sim = start({ seed, kit: { ...kit, early1: true } }); run(sim, 1); for (const o of sim.state.grow.draft.options) ids.add(o.id); } return BOOKS.filter(id => ids.has(id)); };
  assert.deepEqual(drawn(NOKIT), []); const some = drawn(kitOf(BOOKS)); assert.ok(some.length >= 3, some.join());
});
test('외딴 초소: 이은 터가 비면 사거리와 빠르기, 이웃이 서면 꺼진다', () => {
  const sim = start({ waves: [[g('raccoon', 3, 1, far)], [g('ant', 1)]] }), t = build(sim, 'D', 'sling'), range = sim.towerInfo(t.id).range; sim.state.grow.draft = { n: 1, options: [{ id: 'lone', rank: 1 }] }; assert.deepEqual(sim.cmd({ type: 'draft', pick: 0 }), { ok: true }); run(sim, 0.1);
  assert.ok(Math.abs(sim.towerInfo(t.id).range / range - 1.2) < 1e-6, sim.towerInfo(t.id).range + ' ' + range); sim.cmd({ type: 'callWave' }); assert.ok(told(run(sim, 25, park), 'lone').length >= 1);
  const pair = V5_STAGES[0].data.MAP.links.find(l => l.includes('D')); build(sim, pair.find(id => id !== 'D'), 'sling'); run(sim, 0.1); assert.ok(sim.towerInfo(t.id).range < range * 1.19);
});
test('되도는 통나무: 되굴러오며 다시 친다. 둘째 겹은 큰 놈도 제 힘 그대로', () => {
  const hits = rank => { const sim = start({ waves: [[g('raccoon', 5, 0.6, far)], [g('ant', 1)]] }), s = sim.state; if (rank) hold(sim, 'backroll', rank); s.hero.ult = 1; s.hero.ultReady = true; sim.cmd({ type: 'callWave' }); run(sim, 9, park); const e = s.enemies[0]; s.hero.x = e.x; s.hero.z = e.z; assert.deepEqual(sim.cmd({ type: 'ult' }), { ok: true }); const seen = run(sim, 9); return { n: seen.filter(q => q.type === 'hit' && q.by === 'log').length, dmg: seen.filter(q => q.type === 'hit' && q.by === 'log').reduce((a, q) => a + q.dmg, 0), told: told(seen, 'backroll').length, ends: seen.filter(q => q.type === 'logEnd').length }; };
  const none = hits(0), one = hits(1), two = hits(2); assert.ok(none.n > 0); assert.equal(none.told, 0); assert.ok(one.told >= 1 && one.n > none.n && two.dmg > one.dmg, JSON.stringify([none, one, two])); assert.equal(one.ends, none.ends);
});
test('덤으로 찍기: 표식이 가까운 놈에게 번지고 더는 안 번진다', () => {
  // 표식은 상태에 안 적힌다: 표식 덕에 더 아픈 몫과 번졌다는 알림으로 본다.
  const marked = rank => { const sim = start({ waves: [[g('raccoon', 14, 0.35, far)], [g('ant', 1)]] }); build(sim, 'D', 'scarecrow'); build(sim, 'E', 'cannon'); if (rank) hold(sim, 'markshare', rank); sim.cmd({ type: 'callWave' }); const seen = run(sim, 40, park); return [seen.filter(e => e.type === 'hit').reduce((n, e) => n + e.dmg, 0), told(seen, 'markshare').length]; };
  const [a, x] = marked(0), [b, y] = marked(1), [c] = marked(2); assert.equal(x, 0); assert.ok(y > 0 && b > a && c > b, [a, b, c, y].join());
});
test('번지는 독과 탄 자국: 땅에 남아 데고, 끝나면 사라진다', () => {
  const sim = start({ waves: [[g('raccoon', 10, 0.5, far)], [g('ant', 1)]] }), s = sim.state; build(sim, 'D', 'mirror'); hold(sim, 'afterglow'); sim.cmd({ type: 'callWave' }); let most = 0;
  const seen = run(sim, 25, st => { park(st); most = Math.max(most, st.grow.spots.length); for (const q of st.grow.spots) assert.deepEqual([q.kind, q.r, q.dur], ['afterglow', 1, 1.5]); });
  assert.ok(most > 0 && most <= 12); assert.ok(seen.some(e => e.type === 'dot' && e.by === 'secret' && e.dtype === 'fire')); assert.ok(told(seen, 'afterglow').length);
  const bee = start({ waves: [[g('ant', 40, 0.15, { hpScale: 1 }), g('raccoon', 4, 1, far)], [g('ant', 1)]] }), b = bee.state; build(bee, 'D', 'hive', 'hornet'); hold(bee, 'spores'); bee.cmd({ type: 'callWave' }); let clouds = 0;
  const all = run(bee, 40, st => { park(st); clouds = Math.max(clouds, st.grow.spots.filter(q => q.kind === 'spores').length); }); assert.ok(clouds > 0 && clouds <= 12, 'clouds ' + clouds); assert.ok(all.some(e => e.type === 'dot' && e.by === 'secret' && e.dtype === 'poison'));
  for (const x of [s, b]) x.enemies.length || x; run(sim, 3, st => { st.grow.held.length = 0; }); assert.equal(s.grow.spots.length, 0);
});

test('밤 사다리: 단마다 앞의 것이 쌓인다', () => {
  assert.deepEqual([true, false, 0, 3, 9, undefined, '2'].map(moonStep), [1, 0, 0, 3, 5, 0, 2]); assert.equal(V5_MOONS.length, 5); for (const m of V5_MOONS.slice(1)) assert.ok(/다$/.test(m.text));
  const at = night => createSim({ campaign: 'v5', stage: 5, seed: 2, night }).state, sizes = [], crowns = [];
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(n => [at(n).night, at(n).moon, at(n).barn.hp]), [[false, 0, 100], [true, 1, 100], [true, 2, 100], [true, 3, 100], [true, 4, 70], [true, 5, 70]]);
  for (const night of [1, 2, 3]) { const sim = createSim({ campaign: 'v5', stage: 5, seed: 2, night, nearTowers: true }); sim.cmd({ type: 'skipIntro' }); sim.cmd({ type: 'callWave' }); let n = 0, k = 0; const ids = new Set(); run(sim, 45, s => { park(s); for (const e of s.enemies) if (e.wave === 1 && !ids.has(e.id)) { ids.add(e.id); if (smallType(e.type)) n++; if (e.elite) k++; } }); sizes.push(n); crowns.push(k); }
  assert.ok(sizes[1] > sizes[0], sizes.join()); assert.equal(crowns[2], crowns[1] + 1, crowns.join()); assert.ok(V5_RULES.hp.boar);
});
test('입은 것이 정말 듣는다: 바람개비는 걸음, 물장화는 젖은 꿀. gearGain은 안 낸다', () => {
  const walk = worn => { const sim = start({ kit: kitOf(WEARS, worn) }), h = sim.state.hero, x = h.x, z = h.z; sim.setMove(1, 0); run(sim, 0.2); return Math.hypot(h.x - x, h.z - z); };
  assert.ok(walk(['pinwheel']) > walk([]) * 1.05);
  const wet = worn => { const sim = start({ waves: [[g('raccoon', 4, 1, far)], [g('ant', 1)]], kit: kitOf(WEARS, worn) }); sim.cmd({ type: 'callWave' }); let n = 0; const seen = run(sim, 25, s => { const e = s.enemies[0]; if (e) { s.hero.x = e.x + 1; s.hero.z = e.z; sim.cmd({ type: 'honey' }); } n += s.enemies.filter(q => q.wet > 0).length; }); assert.ok(!seen.some(q => q.type === 'gearGain')); return n; };
  const [on, off] = [wet(['boots']), wet([])]; assert.ok(on > 0 && off === 0, on + ' ' + off);
});
