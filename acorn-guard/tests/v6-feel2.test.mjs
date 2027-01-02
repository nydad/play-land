// 6.0.0 손과 눈 (src/sim/feel.js, src/data/v6/feel.js, src/view/{beats,tower-steps}.js, src/ui/{beats,result}.js; owner: FEEL; docs/V6.md section 12).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { TOWERS } from '../src/data/towers.js';
import { COIN, WAVE } from '../src/data/constants.js';
import { practiceSim } from '../src/game/practice.js';
import { FEEL6 } from '../src/data/v6/feel.js';
import { FEEL_TEXT } from '../src/data/text.js';
import { V6 } from '../src/data/v6/index.js';
import { clearWaits, crowdScore, feelReset, showShots } from '../src/sim/feel.js';

const off = { V6: { feel: null } };
const build = sim => {
  const s = sim.state, p = s.plots.find(q => q.open && !q.towerId);
  s.hero.x = p.padX; s.hero.z = p.padZ; s.money += 1000;
  for (let i = 0; i < 10; i++) sim.step(0.05);
  assert.deepEqual(sim.cmd({ type: 'build', plotId: p.id, family: 'sling' }), { ok: true });
  return [p.id, s.towers.at(-1)];
};
test('6.0.0 겨냥: with no table a tower starts on its family\'s own aim, and an old run never takes the crowd aim', () => {
  for (const sim of [createSim({ seed: 35, data: off }), createSim({ seed: 35, v6: false })]) {
    sim.cmd({ type: 'skipIntro' }); sim.step(0.1);
    const [plotId, t] = build(sim);
    assert.equal(t.targetMode, TOWERS.sling.target ?? 'first');
    assert.deepEqual(sim.cmd({ type: 'targetMode', plotId, mode: 'crowd' }), { ok: false, reason: 'badArg' });
    assert.equal(sim.cmd({ type: 'targetMode', plotId, mode: 'last' }).ok, true);
  }
});
test('6.0.0 다시 하기: with no table a retried wave keeps 4.0.0\'s clock', () => {
  const sim = createSim({ seed: 36, data: off }), s = sim.state;
  sim.cmd({ type: 'skipIntro' });
  for (let i = 0; i < 6000 && s.phase !== 'lost'; i++) sim.step(0.1);
  assert.equal(s.phase, 'lost');
  assert.equal(sim.cmd({ type: 'retry', from: 'wave' }).ok, true);
  assert.ok(Math.abs(s.wave.nextIn - WAVE.retry) < 1e-9);
  assert.equal(sim.retryWaits, false);
  assert.equal(sim.callPrize, null);
});

// ---- the rules with their table ----
const put = (sim, family, n = 0) => {
  const s = sim.state, p = s.plots.filter(q => q.open && !q.towerId)[n];
  s.hero.x = p.padX; s.hero.z = p.padZ; s.money += 2000;
  for (let i = 0; i < 10; i++) sim.step(0.05);
  assert.deepEqual(sim.cmd({ type: 'build', plotId: p.id, family }), { ok: true });
  return [p.id, s.towers.at(-1)];
};
// A tower and its memory as towers.js keeps it, for calling a rule by hand.
const memoryOf = (t, rest) => { Object.assign(t, { level: 1, branch: null, stars: 0, starUps: [] }); return { rev: 0, level: 1, stars: 0, levelRoll: undefined, ups: t.starUps, upCount: 0, ...rest }; };
// (a sweep's gift may open a card in the middle of it: the first one is taken)
const until = (sim, done, ticks = 9000) => { const ev = []; for (let i = 0; i < ticks && !done(sim.state, ev); i++) { if (sim.state.phase === 'perk') sim.cmd({ type: 'pickPerk', offerId: sim.state.perks.offer.id, index: 0 }); sim.step(1 / 60); ev.push(...sim.drainEvents()); } return ev; };
test('6.0.0 겨냥: a new cannon aims at the biggest crowd, an old run\'s does not, and the choice survives a save', () => {
  const sim = createSim({ seed: 35 }), old = createSim({ seed: 35, v6: false });
  for (const g of [sim, old]) { g.cmd({ type: 'skipIntro' }); g.step(0.1); }
  const [plotId, t] = put(sim, 'cannon'), [, u] = put(old, 'cannon');
  assert.equal(t.targetMode, 'crowd'); assert.equal(u.targetMode, TOWERS.cannon.target ?? 'first');
  for (const mode of ['first', 'strong', 'close', 'last', 'crowd']) assert.equal(sim.cmd({ type: 'targetMode', plotId, mode }).ok, true);
  assert.equal(put(sim, 'sling')[1].targetMode, TOWERS.sling.target ?? 'first');
  sim.cmd({ type: 'ready' }); until(sim, s => s.wave.latestIndex >= 1 && s.phase === 'wave');
  const again = createSim({ save: structuredClone(sim.save()) });
  assert.equal(again.state.towers.find(x => x.type === 'cannon').targetMode, 'crowd');
});
test('6.0.0 겨냥: of a lone runner ahead and a big crowd behind, the shell goes to the crowd; of two equal crowds to the nearer the barn', () => {
  const c = { v6: { feel: V6.feel }, towerById: new Map(), paths: new Map([['R', { length: 100 }]]) };
  const at = (id, d, x = d) => ({ id, type: 'mouse', hp: 1, size: 0.3, d, x, z: 0, pathId: 'R' });
  const pick = bodies => {
    c.grid = { near: (x, z, r, out) => { out.length = 0; for (const o of bodies) if (Math.hypot(o.x - x, o.z - z) <= r + o.size) out.push(o); return out; } };
    return [...bodies].sort((a, b) => crowdScore(c, t, a, 100 - a.d) - crowdScore(c, t, b, 100 - b.d))[0];
  };
  const t = { id: 1, type: 'cannon', x: 50, z: 3 }; c.revision = 0; c.towerById.set(1, t); c.towerMem = new Map([[t, memoryOf(t, { base: { id: 'cannon', splash: 1.4 } })]]);
  const heap = (n, d) => Array.from({ length: n }, (_, i) => at(10 + i, d + 0.04 * i));
  assert.ok(pick([at(1, 60), ...heap(14, 50)]).id >= 10, 'fourteen ten metres behind are worth more than one in front');
  assert.equal(pick([at(1, 60), ...heap(4, 50)]).id, 1, 'four are not: one body is worth V6.feel.aim.metres of road');
  assert.ok(pick([at(1, 60), at(2, 60.3), at(3, 50), at(4, 50.3)]).id <= 2);
  const hidden = at(5, 40); hidden.hidden = true;
  assert.equal(pick([at(1, 60), hidden, { ...at(6, 40.2), hidden: true }]).id, 1, 'the unseen count for nothing');
});
test('6.0.0 일찍 부르기: paid by the seconds skipped and the animals still out, nothing on an empty field', () => {
  const sim = createSim({ seed: 37 }), s = sim.state; sim.cmd({ type: 'skipIntro' }); sim.step(0.1); sim.cmd({ type: 'ready' });
  assert.equal(sim.callPrize, null);
  until(sim, x => x.phase === 'wave' && x.wave.canCall && x.wave.nextIn > 1 && x.enemies.length > 3);
  const offer = sim.callPrize; assert.ok(offer && offer.field === s.enemies.length && offer.pot > 0 && offer.coins > 0);
  s.hero.honeyCd = 10; s.hero.ult = 0; const money = s.money, seconds = s.wave.nextIn; sim.drainEvents();
  assert.equal(sim.cmd({ type: 'callWave' }).ok, true); sim.step(1 / 60);
  const e = sim.drainEvents().find(x => x.type === 'callPrize'); assert.ok(e);
  assert.ok(e.pot >= seconds * V6.feel.call.pot && e.pot <= (seconds + 30) * V6.feel.call.pot * V6.feel.call.brave);
  assert.ok(s.hero.honeyCd < 10 - Math.min(10, e.pot) + 0.1); assert.ok(s.money >= money + e.coins);
  // An empty field: the same call, no prize.
  const calm = createSim({ seed: 37 }); calm.cmd({ type: 'skipIntro' }); calm.step(0.1); calm.cmd({ type: 'ready' });
  assert.ok(!until(calm, () => false, 30).some(x => x.type === 'callPrize'));
});
test('6.0.0 다시 하기: a retried wave waits for the player, sells at full price until then, and a minute later still does', () => {
  const sim = createSim({ seed: 36 }), s = sim.state; sim.cmd({ type: 'skipIntro' }); sim.step(0.1); const [plotId, t] = put(sim, 'cannon'); sim.cmd({ type: 'ready' });
  until(sim, x => x.phase === 'lost', 40000); assert.equal(s.phase, 'lost');
  assert.equal(sim.cmd({ type: 'retry', from: 'wave' }).ok, true);
  assert.equal(sim.retryWaits, true); assert.equal(s.wave.nextIn, null); assert.equal(s.wave.canCall, true);
  until(sim, () => false, 60 * 60); assert.equal(s.phase, 'countdown'); assert.equal(s.enemies.length, 0);
  const own = s.towers.find(x => x.plotId === plotId); assert.equal(sim.towerInfo(own.id).sellValue, own.invested);
  const pad = s.plots.find(q => q.id === plotId); s.hero.x = pad.padX; s.hero.z = pad.padZ; until(sim, () => false, 30);
  const before = s.money; assert.equal(sim.cmd({ type: 'sell', plotId }).ok, true); assert.equal(s.money, before + own.invested);
  const [, next] = put(sim, 'cannon');
  assert.equal(sim.cmd({ type: 'callWave' }).ok, true); sim.step(0.1);
  assert.equal(sim.retryWaits, false); assert.ok(sim.towerInfo(next.id).sellValue < next.invested);
});
test('6.0.0 대장의 끝: the clear keeps a breath, the longest for a felled leader', () => {
  const ctx = e => ({ v6: { feel: V6.feel }, lastLeader: e, tick: 100, leaderTick: 100, clearT: null, ev: [], emit(type, o) { this.ev.push({ type, ...o }); } });
  const ticks = c => { let n = 0; while (clearWaits(c)) n++; return n; };
  const felled = ctx({ hp: 0, maxHp: 10, type: 'bear', id: 1, x: 1, z: 2 }), walked = ctx({ hp: 2, maxHp: 10, type: 'bear', id: 1, x: 1, z: 2 }), plain = ctx(null);
  const [a, b, d] = [felled, walked, plain].map(ticks); assert.ok(a > b && b > d && d > 0);
  assert.equal(felled.ev.length, 1); assert.equal(felled.ev[0].how, 'felled'); assert.equal(walked.ev[0].how, 'walked'); assert.ok(Math.abs(walked.ev[0].left - 0.2) < 1e-9);
  feelReset(felled); assert.equal(felled.clearT, null);
});
test('6.0.0 산 티: the first shot after a purchase comes at once', () => {
  const [a, b] = [{ id: 1, type: 'cannon', buildT: 0 }, { id: 2, type: 'cannon', buildT: 5 }], c = { v6: { feel: V6.feel }, revision: 0, s: { towers: [a, b] } };
  c.towerMem = new Map([a, b].map(t => [t, memoryOf(t, { cooldown: 2, base: { rate: 1 } })]));
  showShots(c); assert.equal(c.towerMem.get(a).cooldown, V6.feel.steps.show); assert.equal(c.towerMem.get(b).cooldown, 2);
});

// ---- what is seen ----
import { Box3, Vector3 } from 'three';
import { makeTower } from '../src/art/index.js';
import { STAR_UNITS } from '../src/art/tower-stars.js';
import { leaderEnd } from '../src/sim/feel.js';
import { closeLine, lossLines, moments, newRun, newStage, resultLine, resultTiles, resultTitle } from '../src/ui/result.js';
import { makeInput } from '../src/ui/input.js';
import { register } from 'node:module';
// ui/beats.js pulls in a stylesheet (pointers.css) through the bundler; Node reads it as an empty module.
register('data:text/javascript,' + encodeURIComponent(`export async function load(url, context, next) {
  if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
  return next(url, context);
}`), import.meta.url);
const { makeBeats } = await import('../src/ui/beats.js');

const meshes = root => { const out = []; root.traverse(o => { if (o.isMesh) out.push(o.geometry); }); return out; };
const triangles = root => meshes(root).reduce((n, g) => n + (g.index?.count ?? g.attributes.position.count) / 3, 0);
// A model's own mark: its corners and how many points it has. Two steps with the same one look the same.
const look = root => { const b = new Box3().setFromObject(root), v = new Vector3(); b.getSize(v); return [triangles(root), v.x.toFixed(3), v.y.toFixed(3), v.z.toFixed(3)].join(); };
test('6.0.0 단계가 보인다: every level and branch of the nine families has a look of its own, and 4.0.0\'s models stay as they were', () => {
  for (const type of Object.keys(TOWERS)) {
    const seen = new Map();
    for (const [level, branch] of [[1, null], [2, null], [3, null], [4, 'A'], [4, 'B'], [5, 'A'], [5, 'B']]) {
      const name = type + ' ' + level + (branch ?? ''), six = makeTower(type, level, branch, false, true).root, old = makeTower(type, level, branch).root;
      const mark = look(six);
      assert.ok(!seen.has(mark), name + ' looks like ' + seen.get(mark)); seen.set(mark, name);
      assert.ok(triangles(six) < 12000, name + ' stays light: ' + triangles(six));
      assert.ok(!old.getObjectByName('star1'), name + ': no star units on an old run\'s model');
      if (level === 5) for (const unit of [...STAR_UNITS, 'awaken2']) assert.ok(six.getObjectByName(unit), name + ' has ' + unit);
    }
  }
});
test('6.0.0 별이 보인다: each star stands one more unit up on the rim, 각성 II lifts its crest', () => {
  const shown = (t, name) => t.root.getObjectByName(name).visible;
  const t = makeTower('cannon', 5, 'B', false, true);
  for (const stars of [0, 1, 3]) {
    for (let i = 0; i < 60; i++) t.update(1 / 30, { fireT: 9, awaken: 0, stars });
    assert.deepEqual(STAR_UNITS.map(n => shown(t, n)), STAR_UNITS.map((_, i) => i < stars), stars + ' stars');
  }
  assert.equal(shown(t, 'awaken2'), false);
});

// ---- the walk from the sheet ----
// Just enough of a page for ui/input.js: listeners by name, and nodes that know what holds them.
function page(run) {
  const had = { window: globalThis.window, document: globalThis.document }, on = {}, listen = (name, f) => (on[name] ??= []).push(f);
  globalThis.window = { addEventListener: listen, matchMedia: () => ({ matches: false }) };
  globalThis.document = { addEventListener() {} };
  const fire = (type, o) => { const e = { type, button: 0, pointerId: 1, detail: 1, stopped: false, preventDefault() {}, stopPropagation() { this.stopped = true; }, ...o }; for (const f of on[type] ?? []) f(e); return e; };
  try { run(fire); } finally { Object.assign(globalThis, had); }
}
test('6.0.0 누르고 끌면 걷는다: a press on the sheet that moves walks, a still one stays a tap, the card row keeps its sideways swipe', () => page(fire => {
  const row = { scrollWidth: 800, clientWidth: 300 };
  const button = { closest: q => q.includes('button') ? button : null, blur() {} }, card = { closest: q => q === '.ag-build-list' ? row : q.includes('button') ? card : null, blur() {} };
  const sheet = { contains: n => n === button || n === card, querySelector: () => null, setPointerCapture() {}, hasPointerCapture: () => false };
  const joy = { hidden: true, style: {}, firstElementChild: { style: {} } };
  let on = true, cancelled = 0;
  const { move } = makeInput(joy, () => false, () => {}, () => {}, () => cancelled++, { node: sheet, on: () => on });
  const press = (target, dx, dy) => { fire('pointerdown', { target, clientX: 100, clientY: 700 }); fire('pointermove', { target, clientX: 100 + dx, clientY: 700 + dy }); const at = { ...move }; fire('pointerup', { target }); return [at, fire('click', { target }).stopped]; };
  let [at, eaten] = press(button, 0, -60);
  assert.ok(at.z < -0.9 && eaten, 'up from a button walks, and the button is not pressed'); assert.equal(cancelled, 1, 'a held sale lets go');
  assert.deepEqual({ ...move }, { x: 0, z: 0 });
  [at, eaten] = press(button, 4, 5); assert.ok(!at.x && !at.z && !eaten, 'a still press is a tap');
  [at, eaten] = press(card, 60, 8); assert.ok(!at.x && !at.z, 'sideways on the cards scrolls them');
  [at] = press(card, 8, -60); assert.ok(at.z < -0.9, 'up from the cards walks');
  on = false; [at, eaten] = press(button, 0, -60); assert.ok(!at.z && !eaten, 'an old run\'s sheet is 4.0.0\'s');
}));

// ---- the end and the card ----
test('6.0.0 대장의 끝: a leader that walked in is told of by the clear itself, a felled one is not', () => {
  const c = hp => ({ v6: { feel: V6.feel }, lastLeader: { hp, maxHp: 50, type: 'bear' } });
  assert.deepEqual(leaderEnd(c(6)), { leader: 'walked', enemy: 'bear', left: 0.12 }); assert.deepEqual(leaderEnd(c(0)), {});
  assert.deepEqual(leaderEnd({ v6: { feel: null }, lastLeader: { hp: 6, maxHp: 50, type: 'bear' } }), {});
});
test('6.0.0 결과 카드: it remembers the best sweep and the best moment, names one thing to beat, and is quiet after a leader that walked in', () => {
  newRun(); newStage(2); moments.now.sweep = 43; moments.now.saved = 1;
  const s = { chapter: 2, mode: 'story', run: {} }, cells = [1, 2, 3].map(n => ({ key: 'k' + n, value: n }));
  const clear = { final: false, detail: { stats: { leaks: 0 } } }, tiles = resultTiles(cells, s, clear);
  assert.equal(tiles.length, 3); assert.equal(tiles[0].value, '×43'); assert.match(tiles[2].value, /막았어요/);
  assert.match(resultLine(s, clear), /50마리/); assert.equal(resultTitle(s, clear), ''); assert.equal(closeLine(s, clear), '');
  assert.match(resultLine(s, { final: false, detail: { stats: { leaks: 3 } } }), /3마리/);
  const walked = { final: false, detail: { leader: 'walked', enemy: 'bear', left: 0.12, stats: { leaks: 1 } } };
  assert.equal(resultTitle(s, walked), '아슬아슬했어요'); assert.match(closeLine(s, walked), /12%/); assert.match(resultLine(s, walked), /다음 목표/);
  moments.now.roads.set('north', 12).set('east', 4); assert.match(lossLines(new Map(), s)[0], /12마리/);
  newRun();
});
test('6.0.0 일찍 부르기: the button says how many are still out and what the call pays; a waiting retry says to take your time', () => {
  const call = { classList: { contains: () => false, toggle() {} } }, beats = makeBeats({ call });
  const live = { chapter: 3, wave: { nextIn: 5, callBonus: 20 }, hero: { honeyCd: 30, ultReady: false }, towers: [1] };
  const [title, line] = beats.callWords(live, { callPrize: { field: 31, pot: 10, log: 0.25, coins: 80 } }, ['준비 끝!', '']);
  assert.match(title, /\+100/); for (const part of ['31마리', '5초', '−10초']) assert.ok(line.includes(part), part + ' in ' + line);
  const words = ['준비 끝!', '12초']; assert.equal(beats.callWords(live, { callPrize: null }, words), words, 'an empty field: 4.0.0\'s words');
  assert.match(beats.callWords(live, { retryWaits: true, checkpoints: { wave: { retried: true } } }, words)[1], /제값/);
});

// ---- 손보는 시간 ----
test('6.0.0 손보는 시간: from stage 7 on a tower sells whole until the first wave, a sale stops the clock, and who sells nothing waits for nothing', () => {
  const open = (chapter, options = {}) => { const sim = practiceSim(chapter, { seed: 9, skill: 'good', manualUpgrade: true, ...options }); sim.cmd({ type: 'skipIntro' }); for (let i = 0; i < 20 && sim.state.phase === 'perk'; i++) { sim.cmd({ type: 'pickPerk', offerId: sim.state.perks.offer.id, index: 0 }); } sim.step(1 / 60); return sim; };
  const early = open(6); assert.equal(early.state.phase, 'build'); assert.equal(early.shopOpen, false);
  assert.ok(early.towerInfo(early.state.towers[0].id).sellValue < early.state.towers[0].invested);
  const sim = open(8), s = sim.state, from = FEEL6.shop.time;
  assert.equal(s.phase, 'build'); assert.equal(sim.shopOpen, true); assert.equal(sim.retryWaits, false);
  assert.ok(s.wave.nextIn <= from && s.wave.nextIn > from - 2, String(s.wave.nextIn));
  // The seconds added pay nothing for the call.
  assert.ok(s.wave.callBonus <= Math.floor(6 * (COIN.callBase + COIN.callStep * s.wave.next) + 1), String(s.wave.callBonus));
  const t = s.towers.find(o => o.level === 5), p = s.plots.find(q => q.id === t.plotId), purse = s.money;
  assert.equal(sim.towerInfo(t.id).sellValue, t.invested);
  Object.assign(s.hero, { x: p.padX, z: p.padZ }); sim.setMove(0, 0); for (let i = 0; i < 40; i++) sim.step(1 / 60);
  assert.deepEqual(sim.cmd({ type: 'sell', plotId: p.id }), { ok: true });
  assert.equal(s.money, purse + t.invested);
  for (let i = 0; i < 60 * 30; i++) sim.step(1 / 60);
  assert.equal(s.phase, 'build'); assert.equal(sim.retryWaits, true); assert.equal(s.wave.canCall, true); assert.equal(s.wave.nextIn, null);
  // A reload in the middle of it keeps the sale and the full price; its seconds run again.
  const back = createSim({ save: JSON.parse(JSON.stringify(sim.save())), manualUpgrade: true, nearTowers: true });
  assert.equal(back.state.phase, 'build'); assert.equal(back.shopOpen, true); assert.equal(back.state.towers.length, s.towers.length);
  assert.deepEqual(sim.cmd({ type: 'ready' }), { ok: true });
  assert.equal(s.phase, 'wave'); assert.equal(sim.shopOpen, false);
  assert.ok(sim.towerInfo(s.towers[0].id).sellValue < s.towers[0].invested);
  // Who sells nothing: the wave comes by itself.
  const idle = open(8); for (let i = 0; i < 60 * (from + 1) && idle.state.phase === 'build'; i++) idle.step(1 / 60);
  assert.equal(idle.state.phase, 'wave');
  assert.match(FEEL_TEXT.waits(true), /제값/);
});
