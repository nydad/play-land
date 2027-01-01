// 3.2.0 display track (the owner's red circle and "does 방어↓ really work"): three small sim fixes the debuff audit proved, and what the
// numbers, the ember patch and the bodies in it say about what the sim did.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAP } from '../src/data/map.js';
import { TUNING } from '../src/data/tuning.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { DT, STATUS } from '../src/data/constants.js';
import { initWorld } from '../src/sim/world.js';
import { spawn, moveEnemies } from '../src/sim/enemies.js';
import { act, dots, hit, payload, poison, towerPayload } from '../src/sim/combat.js';
import { fieldsTick } from '../src/sim/awaken.js';
import { towerMemory } from '../src/sim/towers.js';
import { deaths } from '../src/sim/economy.js';
import { refresh } from '../src/sim/perks.js';

// The minimal sim context of tests/roles.test.mjs (real grids, status clocks and payloads, no waves).
function arena() {
  const ones = Array(CHAPTERS.length).fill(1);
  const c = { data: { MAP, TUNING: { ...TUNING, chapterHpMul: ones, bossHpMul: ones, coinMul: ones, speedMul: ones } }, foot: MAP.footprint,
    rng: 1, nextId: 1, tick: 0, revision: 0, seen: new Set(), mob: new WeakMap(), coinMem: new WeakMap(), shotMem: new WeakMap(),
    towerMem: new WeakMap(), events: [], deaths: [], killWindow: [], lastMultiKillTick: null, heroCooldown: 0, pickT: 0, streak: 0,
    autoCarry: 0, emit(type, fields) { this.events.push({ type, ...fields }); } };
  c.s = { t: 0, chapter: 1, mode: 'story', difficulty: 'normal', run: { seenElite: false }, money: 0, wave: { latest: 1, hpMul: 1, running: [] },
    fever: { gauge: 0, t: 0 }, crates: [], hero: { x: 0, z: 12, level: 1, xp: 0, ult: 0, casting: 0, throwT: 0 }, perks: { owned: [] }, bosses: [],
    towers: [], projectiles: [], coins: [], enemies: [], openPaths: ['N', 'E', 'W', 'S'], traps: [], logs: [],
    stats: { dmgDealt: 0, kills: 0, leaks: 0, combo: 0, bestCombo: 0, stolen: 0, collected: 0, autoCollected: 0, chapterStats: { kills: 0, dmgDealt: 0, collected: 0 } } };
  initWorld(c); refresh(c); c.waveById.set(1, { alive: 0 });
  return c;
}
const neutral = n => Array.from({ length: n }, () => ({ result: 'refund', jackpot: false }));
// A tower with `bought` stars (★5 awakens it, ★8 awakens it again) standing at (x, z).
function tower(c, type, branch, bought, x = 0, z = 0) {
  const t = { id: c.nextId++, plotId: 'unit', type, level: 5, stars: 0, branch, starUps: neutral(bought), x, z, range: 12, targetMode: 'first',
    cheered: false, fireT: 0, buildT: 0, kills: 0, dmgDealt: 0, stunned: 0, disabled: 0, overdrive: 0, wakeDwell: 0, beams: [] };
  c.s.towers.push(t); c.towerById.set(t.id, t); c.revision++;
  return t;
}
const body = (c, type, d = 0) => { const e = spawn(c, type, 'N', 1, false, d); e.hp = e.maxHp = 1e12; return e; };
const stingOf = (c, t) => towerPayload(c, t, towerMemory(c, t).base, false);

test('a plain sting never shortens a longer venom (the hornet\'s 5 s lethal venom keeps its time)', () => {
  const c = arena(), e = body(c, 'beetle'), pool = c.mob.get(e).pool;
  poison(c, e, 1, 10, 5, 1, null, 0, 5);
  assert.equal(pool.t, 5);
  poison(c, e, 1, 10, 5, 1, null);                          // the ordinary 4 s sting
  assert.equal(pool.t, 5, 'the sting did not cut the venom back to 4 s');
  pool.t = 0.5;
  poison(c, e, 1, 10, 5, 1, null);
  assert.equal(pool.t, STATUS.poisonTime, 'a venom that is nearly out is renewed to the full 4 s');
  poison(c, e, 1, 10, 5, 1, null, 0, 5);
  assert.equal(pool.t, 5, 'and a longer one still lengthens it');
});

test('치명 독: the hornet\'s venom spreads on the death whoever stung last (orders HHH, HHQ, QHH, HQHQ), and never from a body only a queen stung', () => {
  for (const order of ['HHH', 'HHQ', 'QHH', 'HQHQ']) {
    const c = arena(), hornet = tower(c, 'hive', 'B', 5), queen = tower(c, 'hive', 'A', 5);
    assert.equal(towerMemory(c, hornet).base.ability.id, 'lethal');
    assert.equal(towerMemory(c, queen).base.ability.id, 'legion');
    const a = body(c, 'beetle', 30), neighbour = body(c, 'mouse', 29.5), far = body(c, 'mouse', 60);
    for (const who of order) hit(c, a, stingOf(c, who === 'H' ? hornet : queen), a.x, a.z);
    const last = c.mob.get(a).pool.owner;
    assert.equal(last, order.endsWith('H') ? hornet.id : queen.id, order + ': the last stinger is the one the order says');
    assert.equal(c.mob.get(a).pool.lethal, hornet.id, order + ': the hornet stays on the pool');
    c.events.length = 0;
    a.hp = 1e-3;
    c.deaths.push(a);
    deaths(c);
    assert.ok(c.events.some(e => e.type === 'ability' && e.id === 'lethal'), order + ': 치명 독 fires');
    assert.ok(neighbour.poison > 0, order + ': the neighbour is poisoned');
    assert.equal(far.poison, 0, order + ': a body out of reach is not');
    // v34 balance: one generation. The venom it was given carries no hornet, so the neighbour's death spreads nothing more.
    assert.equal(c.mob.get(neighbour).pool.lethal, null, order + ': the venom it was given does not carry the hornet on');
  }
  // QQQ: a body only a queen has stung does not spread lethal venom, though a hornet stands on the board.
  const c = arena();
  tower(c, 'hive', 'B', 5);
  const queen = tower(c, 'hive', 'A', 5), a = body(c, 'beetle', 30), neighbour = body(c, 'mouse', 29.5);
  for (let i = 0; i < 3; i++) hit(c, a, stingOf(c, queen), a.x, a.z);
  assert.equal(c.mob.get(a).pool.lethal, null);
  c.events.length = 0; a.hp = 1e-3; c.deaths.push(a); deaths(c);
  assert.ok(!c.events.some(e => e.type === 'ability' && e.id === 'lethal'), 'QQQ: no 치명 독');
  assert.equal(c.mob.get(neighbour).pool.lethal, null, 'the queen\'s legion spread gave it no hornet');
});

test('a venom that runs out forgets its hornet and the armour it shredded', () => {
  const c = arena(), hornet = tower(c, 'hive', 'B', 5), e = body(c, 'beetle', 30), pool = c.mob.get(e).pool;
  hit(c, e, stingOf(c, hornet), e.x, e.z);
  assert.equal(pool.lethal, hornet.id);
  assert.ok(e.shred > 0, 'the armour the venom takes off is on the body for the view');
  for (let i = 0; i < 6 / DT; i++) dots(c);
  assert.equal(e.poison, 0);
  assert.equal(pool.lethal, null);
  assert.equal(e.shred, 0);
});

// The freeze of a body held in the ice sheet's reach for 15 s, by the fountain's own pulses and sheets (the audit's t2c).
function frozenSeconds(bought, rate) {
  const c = arena();
  c.mods.fountain.rate = { pct: rate };
  const e = body(c, 'beetle', 25);
  c.mob.get(e).pace = 0;
  tower(c, 'fountain', 'A', bought, e.x + 2, e.z + 2);
  let frozen = 0;
  for (let i = 0; i < 15 / DT; i++) {
    c.tick++; c.s.t = c.tick * DT;
    moveEnemies(c); act(c); dots(c); fieldsTick(c);
    if (e.frozen > 0) frozen += DT;
    c.events.length = 0;
  }
  return frozen;
}
test('빙결 지대 II (★8) never freezes a body less than ★5 does, at any pulse speed', () => {
  for (const rate of [0, 0.1, 0.22, 0.3]) {
    const five = frozenSeconds(5, rate), eight = frozenSeconds(8, rate);
    assert.ok(eight >= five - 1e-9, 'rate +' + rate * 100 + '%: ★8 ' + eight.toFixed(2) + ' s vs ★5 ' + five.toFixed(2) + ' s');
  }
  assert.ok(frozenSeconds(8, 0.22) > frozenSeconds(5, 0.22), 'and the sheet adds freezing on top of the pulse\'s');
});

test('the ice sheet\'s own freeze still rests (it does not hold a body frozen for as long as it stands on the sheet)', () => {
  const c = arena(), e = body(c, 'beetle', 25);
  c.mob.get(e).pace = 0;
  c.fields.push({ kind: 'ice', owner: 1, x: e.x, z: e.z, r: 2.5, t: 4, clock: 0, period: 0.25, p: null, slow: 0.5, freeze: 0.3 });
  let frozen = 0;
  for (let i = 0; i < 4 / DT; i++) {
    c.tick++; moveEnemies(c); fieldsTick(c);
    if (e.frozen > 0) frozen += DT;
  }
  assert.ok(frozen > 0.5 && frozen < 1.8, 'a 0.3 s freeze every 1.05 s: ' + frozen.toFixed(2) + ' s of 4');
});

test('the sheet\'s rest does not stop a stun, a real freeze\'s rest still does', () => {
  const c = arena(), e = body(c, 'beetle', 25), m = c.mob.get(e);
  m.pace = 0;
  const stun = () => hit(c, e, { ...payload(c, null, 'shroom', null, 1, 'elec', true), stun: 0.5 }, e.x, e.z);
  // After the sheet's freeze thaws the body is resting from the sheet only: a coil's stun lands.
  c.fields.push({ kind: 'ice', owner: 1, x: e.x, z: e.z, r: 2.5, t: 1, clock: 0.25, period: 0.25, p: null, slow: 0.5, freeze: 0.3 });
  fieldsTick(c);
  assert.ok(e.frozen > 0 && m.sheetStop);
  for (let i = 0; i < 0.4 / DT; i++) { c.tick++; moveEnemies(c); }
  assert.equal(e.frozen, 0);
  assert.ok(m.controlImmune > 0 && m.sheetStop, 'resting after the sheet');
  stun();
  assert.ok(e.stunned > 0, 'the stun landed');
  assert.equal(m.sheetStop, false, 'a real stop ends the sheet\'s claim on the rest');
  for (let i = 0; i < 1 / DT; i++) { c.tick++; moveEnemies(c); }
  assert.equal(e.stunned, 0);
  assert.ok(m.controlImmune > 0);
  stun();
  assert.equal(e.stunned, 0, 'the rest after a real stun still holds');
});

// ---- 방어↓ / 약점: only when the pairing changed the hit ----
function strike(c, e, dmg, dtype, extra = {}) {
  const before = e.hp, from = c.events.length;
  hit(c, e, { ...payload(c, null, 'sling', null, dmg, dtype, true), ...extra }, e.x, e.z);
  const event = c.events.slice(from).find(v => v.type === 'hit');
  return { dealt: before - e.hp, event };
}
test('the word is on exactly the hits whose damage the pairing changed (no flag without a change, no change without a flag)', () => {
  // 방어↓ and 약점 by name: the shred and the flip, on the hits they made bigger.
  const named = arena(), beetle = body(named, 'beetle', 5), mouse = body(named, 'mouse', 10);  // armour 12 and 0
  poison(named, beetle, 8, 1, 8, 1.5, null);                                                  // 12 shred: all of the armour
  poison(named, mouse, 8, 1, 8, 1.5, null);
  const sling = strike(named, beetle, 22, 'phys');
  assert.equal(sling.event.syn, 'sting', 'a sling pinecone on the shredded beetle');
  assert.ok(sling.dealt > 5 * strike(named, body(named, 'beetle', 3), 22, 'phys').dealt, 'and it did hit harder');
  assert.equal(strike(named, mouse, 22, 'phys').event.syn, undefined, 'no armour to shred: no word');
  // The flip trap's own pops pierce armour: on a bare or shredded body they hit exactly as hard as before.
  assert.equal(strike(named, beetle, 100, 'spring', { armorPierce: 1 }).event.syn, undefined, 'a pop that pierces armour gains nothing from the shred');
  beetle.bare = 3;
  assert.equal(strike(named, beetle, 100, 'spring', { armorPierce: 1 }).event.syn, undefined, 'nor from the flip it just set');
  assert.equal(strike(named, beetle, 22, 'phys').event.syn, 'flip', 'but a sling hit on the flipped body does');
  // Lightning never sees armour or the armoured matchup: the flip changes nothing for it. A sniper dart ignores the armour's points but
  // not the armoured body's 0.8: a flipped body lifts that, so the dart does hit harder and says so.
  assert.equal(strike(named, beetle, 100, 'elec').event.syn, undefined);
  assert.equal(strike(named, beetle, 100, 'pierce').event.syn, 'flip');
  assert.equal(strike(named, mouse, 100, 'pierce').event.syn, undefined, 'a body with no armour has no penalty to lift');
  // The sweep.
  const c = arena();
  let flagWithout = 0, changeWithout = 0, flagged = 0;
  for (const armor of [0, 3, 6, 12, 20]) for (const stacks of [0, 1, 3, 5, 8]) for (const dtype of ['phys', 'blast', 'pierce', 'spring', 'elec', 'beam']) for (const pierce of [0, 0.5, 1]) {
    for (const bare of [0, 3]) for (const dmg of [3, 40, 900]) {
      const e = body(c, 'mouse', 20), plain = body(c, 'mouse', 20);
      e.armor = plain.armor = armor; e.bare = bare;
      if (stacks) poison(c, e, stacks, 1, 8, 1.5, null);
      const a = strike(c, e, dmg, dtype, { armorPierce: pierce }), b = strike(c, plain, dmg, dtype, { armorPierce: pierce });
      const changed = Math.round(a.dealt * 10) !== Math.round(b.dealt * 10), flag = a.event.syn !== undefined;
      if (flag) flagged++;
      if (flag && !changed) flagWithout++;
      if (changed && !flag) changeWithout++;
    }
  }
  assert.ok(flagged > 50, 'the sweep reached real shred and flip hits (' + flagged + ')');
  assert.equal(flagWithout, 0, 'a word on a hit the pairing did not change');
  assert.equal(changeWithout, 0, 'a change the word does not say');
});

test('the shield mark (blocked) needs armour to take at least 15% of the hit (STATUS.blockMark)', () => {
  const c = arena(), beetle = body(c, 'beetle', 5);                                  // armour 12
  assert.equal(STATUS.blockMark, 0.15);
  // 1000 on a body whose armour takes 0.5 of 12 (blast): 6 of 1000, not worth the mark.
  assert.equal(strike(c, beetle, 1000, 'blast', { armorPierce: 0.5 }).event.blocked, false);
  // A pinecone of 22 on armour 12 loses a lot of it.
  assert.equal(strike(c, beetle, 22, 'phys').event.blocked, true);
  // The edge: armour 3 on a 20 hit is exactly 15%.
  beetle.armor = 3;
  assert.equal(strike(c, beetle, 40, 'phys', {}).event.blocked, false, 'armour 3 takes 3 of 40 x 0.5 (the matchup first): under the mark');
});

// ======== the view: what the numbers, the ember patch and the bodies say ========
import { readFileSync } from 'node:fs';
import { createSim } from '../tools/rules4.mjs';
import { TOWER_ORDER, levelCost } from '../src/data/towers.js';
import { ABILITIES } from '../src/data/abilities.js';
import { SURPRISE } from '../src/data/text.js';
import { forest } from '../src/sim/_fixtures/forest.js';
import { Numbers } from '../src/view/numbers.js';
import { PRELOAD, SHAPES } from '../src/view/glyphs.js';
import { NUMBER_STYLE, SYNERGY_HIT } from '../src/view/feel.js';
import { hitStyle, isBurn, strongerSyn, styleRank, synOf } from '../src/view/number-style.js';
import { armourCut, shredLevel } from '../src/view/status-cues.js';
import { AwakenFx } from '../src/view/awaken-fx.js';
import { effects } from '../src/audio/effects.js';

const stubCanvas = () => ({ width: 1, height: 1, getContext: () => ({ clearRect() {}, measureText: text => ({ width: text.length * 12 }),
  beginPath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, closePath() {}, stroke() {}, fill() {}, strokeText() {}, fillText() {},
  getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }) });
const labels = ns => { ns.update(0.016); ns.draw(); return ns.snapshot().filter(l => l.style !== 'star'); };
const numbers = () => { const ns = new Numbers(null, { project: (x, y, z, out) => Object.assign(out, { x: 100 + x, y: 300 + y * 10 - z, onScreen: true }) }, true, stubCanvas); ns.resize(390, 844); return ns; };

test('치명! keeps the pairing word: "치명! 방어↓ 6702" in the crit\'s size and colour, for every pairing', () => {
  for (const [syn, hit] of Object.entries(SYNERGY_HIT)) {
    const ns = numbers(), event = { crit: true, syn, blocked: false, resist: false, dtype: 'phys' };
    assert.equal(hitStyle(event), 'crit', 'a crit stays a crit');
    assert.equal(synOf(event), syn);
    ns.add(1, 6702, 0, 1, 0, hitStyle(event), false, 0, false, false, false, undefined, synOf(event));
    const [label] = labels(ns);
    assert.equal(label.text, '치명! ' + hit.word + '6702', syn);
    assert.equal(label.style, 'crit');
    assert.equal(label.size, Math.round(NUMBER_STYLE.crit[1] * 0.83), 'the crit\'s own size');
  }
  const plain = numbers();
  plain.add(1, 6702, 0, 1, 0, 'crit', false, 0, false, false, false, undefined, null);
  assert.equal(labels(plain)[0].text, '치명! 6702', 'a crit no pairing helped says only 치명!');
  const sting = numbers();
  sting.add(1, 22, 0, 1, 0, 'sting', false, 0, false, false, false, undefined, 'sting');
  assert.equal(labels(sting)[0].text, '방어↓ 22', 'a hit that is not a crit says its pairing as before');
});

test('hits that merge into one number keep the crit and the pairing word whichever came first', () => {
  for (const order of [['crit', 'sting'], ['sting', 'crit']]) {
    const ns = numbers();
    for (const kind of order) {
      if (kind === 'crit') ns.add(7, 100, 0, 1, 0, 'crit', false, 0, false, false, false, undefined, 'sting');
      else ns.add(7, 20, 0, 1, 0, 'sting', false, 0, false, false, false, undefined, 'sting');
    }
    assert.equal(labels(ns)[0].text, '치명! 방어↓ 120', order.join('+'));
  }
  const mixed = numbers();
  mixed.add(7, 100, 0, 1, 0, 'crit', false, 0, false, false, false, undefined, null);
  mixed.add(7, 20, 0, 1, 0, 'shock', false, 0, false, false, false, undefined, 'shock');
  assert.equal(labels(mixed)[0].text, '치명! 감전! 120', 'a crit and a pairing hit merged: both words');
});

test('the style of one explosion\'s total does not depend on the order its victims were hit in (two pairings pick by a fixed rank)', () => {
  const styles = ['blocked', 'normal', 'sting', 'flip', 'shock', 'shatter'];
  const total = list => {
    const ns = numbers(), blast = { x: 0, z: 0, r: 3 };
    for (const [style, syn, blocked] of list) ns.addBlast(blast, 100, 1, style, blocked, 1000, false, syn);
    const out = labels(ns);
    assert.equal(out.length, 1, 'one total per explosion');
    return out[0];
  };
  const victims = styles.map(style => [style, ['sting', 'flip', 'shock', 'shatter'].includes(style) ? style : null, style === 'blocked']);
  // every pair, both orders, and one full permutation sweep of three victims
  for (const a of victims) for (const b of victims) {
    const one = total([a, b]), two = total([b, a]);
    assert.equal(one.text, two.text, a[0] + ' + ' + b[0]);
    assert.equal(one.style, two.style);
  }
  assert.equal(total([victims[2], victims[1]]).text, '방어↓ 200', 'a shredded beetle and a plain mouse in one shell: the word is kept');
  assert.equal(total([victims[1], victims[2]]).text, '방어↓ 200', 'and the other way round');
  assert.equal(total([victims[0], victims[0]]).style, 'blocked', 'blocked when every victim was blocked');
  assert.equal(total([victims[0], victims[1]]).style, 'normal', 'an ordinary victim lifts it');
  assert.ok(total([victims[0], victims[0]]).text.startsWith('\u{1F6E1}'), 'and then the shield mark stays');
  assert.ok(!total([victims[0], victims[1]]).text.includes('\u{1F6E1}'), 'while one unblocked victim takes it off');
  // a crit total keeps its own: two crit victims, one with a pairing
  const ns = numbers(), blast = { x: 0, z: 0, r: 3 };
  ns.addBlast(blast, 300, 1, 'crit', false, 1000, false, null);
  ns.addBlast(blast, 300, 1, 'crit', false, 1000, false, 'sting');
  assert.equal(labels(ns)[0].text, '치명! 방어↓ 600');
  // The rank behind it: crit, then a pairing, then ordinary (a venom tick too), then blocked; no pairing loses to any.
  assert.ok(styleRank('crit') > styleRank('sting') && styleRank('sting') > styleRank('normal') && styleRank('normal') > styleRank('blocked'));
  assert.equal(styleRank('poison'), styleRank('normal'));
  assert.equal(strongerSyn(null, 'flip'), 'flip');
  assert.equal(strongerSyn('flip', null), 'flip');
  assert.equal(strongerSyn(null, null), null);
});

test('⊘ is the resist mark and nothing in the number atlas points down any more; the shield stays', () => {
  const resist = numbers();
  resist.add(1, 2, 0, 1, 0, 'blocked', false, 0, false, true);
  assert.equal(labels(resist)[0].text, '⊘ 2');
  const shield = numbers();
  shield.add(1, 12, 0, 1, 0, 'blocked', true);
  assert.equal(labels(shield)[0].text, '\u{1F6E1}︎ 12');
  assert.ok(PRELOAD.includes('⊘') && '⊘' in SHAPES && !PRELOAD.includes('▼'), 'the atlas draws ⊘ and no ▼');
});

test('the ember tick is a burn number: 불씨 N, amber, ranked with a crit', () => {
  assert.equal(isBurn({ type: 'dot', dtype: 'blast' }), true);
  assert.equal(isBurn({ type: 'dot', dtype: 'poison' }), false);
  const ns = numbers();
  ns.add(-1, 312, 0, 1, 0, 'burn', false, 0, false, false, false, 0.2);
  const [label] = labels(ns);
  assert.equal(label.text, '불씨 312');
  assert.equal(label.style, 'burn');
  assert.equal(NUMBER_STYLE.burn[0], '#ffc15a');
  // on a full board the ordinary numbers cannot push it out: it takes a priority-2 slot like a crit
  const busy = numbers();
  busy.setBudget(true);
  for (let i = 0; i < busy.limit; i++) busy.add(100 + i, 50, i, 1, 0, 'normal');
  busy.add(-1, 312, 3, 1, 0, 'burn', false, 0, false, false, false, 0.2);
  assert.ok(labels(busy).some(l => l.text === '불씨 312'), 'a burn number survives a full pool of ordinary numbers');
});

test('what a body shows of its armour: nothing for a bare-armoured one, chevrons by how much is off', () => {
  assert.equal(armourCut({ armor: 0, shred: 5, bare: 3 }), 0, 'no armour, nothing to lose');
  assert.equal(armourCut({ armor: 12, shred: 0, bare: 0 }), 0);
  assert.equal(armourCut({ armor: 12, shred: 6, bare: 0 }), 0.5);
  assert.equal(armourCut({ armor: 12, shred: 30, bare: 0 }), 1, 'never more than all of it');
  assert.equal(armourCut({ armor: 12, shred: 1, bare: 3 }), 1, 'a flipped body counts none');
  assert.equal(armourCut({ armor: 12 }), 0, 'a body the sim never poisoned has no e.shred at all');
  assert.deepEqual([0, 0.1, 0.11, 0.49, 0.5, 0.99, 1].map(shredLevel), [0, 0, 1, 1, 2, 2, 3]);
});

// ---- the ember patch is drawn from the sim's own field list ----
function fxStub() {
  const calls = { mark: [], glow: [], flame: [], particle: [], ring: [], tongues: 0 };
  return { calls, economy: false, crowded: false, feel: { motion: 1 }, room: () => 40,
    mark: (x, y, z, r, tint, alpha, inner) => calls.mark.push({ x, z, r, tint, alpha, inner }), glow: (...a) => calls.glow.push(a),
    flame: (...a) => calls.flame.push(a), particle: (...a) => calls.particle.push(a), burst() {}, ring: (...a) => calls.ring.push(a), transient() {} };
}
const field = (x, z, r = 2.2, t = 3) => ({ kind: 'ember', owner: 1, x, z, r, t, clock: 0, period: 0.5, p: null, slow: 0, freeze: 0 });
function patches(fields = [], extra = {}) {
  const fx = fxStub(), added = [];
  const awaken = new AwakenFx(fx, { height: () => 0 }, { frustum: null, headHeight: () => 1 }, { add: (...a) => added.push(a) });
  return { fx, awaken, added, ...extra, fields };
}
test('the ember disc is the sim\'s patch: same place, same radius, it moves with it and goes with it at a wave start', () => {
  const { fx, awaken } = patches(), f = field(10, -4), fields = [f];
  awaken.mark(fields, []);
  awaken.update(0.016, fields, []);
  const scorch = fx.calls.mark.filter(m => m.tint === 0x1a110b);
  assert.deepEqual(scorch.map(m => [m.x, m.z, m.r]), [[10, -4, 2.2 * 1.04]], 'one dark disc on the field (a little wider than its reach, the soft edge)');
  // a shell lands within 0.6 r of the owner\'s patch: the sim moves the field and renews it; the disc follows it
  f.x = 10.9; f.z = -4.3; f.t = 3;
  fx.calls.mark.length = 0;
  awaken.update(0.016, fields, []);
  assert.deepEqual(fx.calls.mark.filter(m => m.tint === 0x1a110b).map(m => [m.x, m.z]), [[10.9, -4.3]]);
  // two patches the sim keeps apart (another owner, or farther than 0.6 r) are two discs, never merged by the view
  const other = field(10.4, -4, 2.2); other.owner = 2;
  fx.calls.mark.length = 0;
  awaken.update(0.016, [f, other], []);
  assert.equal(fx.calls.mark.filter(m => m.tint === 0x1a110b).length, 2, 'two discs for two fields 0.5 m apart');
  // the wave starts: the sim empties its field list and the disc is gone the same frame (nothing is mirrored)
  fx.calls.mark.length = 0; fx.calls.flame.length = 0;
  awaken.update(0.016, [], []);
  assert.equal(fx.calls.mark.length + fx.calls.flame.length, 0, 'no disc, no flame, nothing without a field');
});

test('the ember look: no ring, no red fill, tongues of fire and scorch; the second awakening is wider and hotter', () => {
  const draw = r => {
    const { fx, awaken } = patches(), f = field(0, 0, r), fields = [f];
    awaken.mark(fields, []);
    for (let i = 0; i < 12; i++) awaken.update(0.05, fields, []);       // the flames have risen
    fx.calls.mark.length = 0; fx.calls.flame.length = 0;
    awaken.update(0.05, fields, []);
    return fx.calls;
  };
  const one = draw(2.2), two = draw(2.8);
  // the marks layer (view/effects.js mark) draws a ring when its inner radius is above 0, and 0.9 is its default: every mark passes 0
  assert.equal(one.ring.length + two.ring.length, 0, 'no ring');
  for (const call of [...one.mark, ...two.mark]) assert.equal(call.inner, 0, 'a filled disc, no inner radius');
  const warning = [0xe8453c, 0xff5c5c, 0xff4b36, 0xff9a3c, 0xff7b3a, 0xff9a72, 0xff5a1a, 0xff5a3c];
  for (const call of [...one.mark, ...two.mark]) assert.ok(!warning.includes(call.tint), 'no enemy warning colour: ' + call.tint.toString(16));
  assert.ok(one.flame.length >= 14 && two.flame.length > one.flame.length, 'II draws more tongues: ' + one.flame.length + ' → ' + two.flame.length);
  const height = calls => Math.max(...calls.flame.map(a => a[4]));
  assert.ok(height(two) > height(one), 'and taller ones');
  assert.ok(two.mark[0].r > one.mark[0].r, 'on a wider scorch');
});

test('a phone draws a fixed small number of patches, tongues and body flames; the crowded rung fewer still', () => {
  const count = (economy, crowded, n = 12) => {
    const { fx, awaken } = patches(), fields = Array.from({ length: n }, (_, i) => field(i * 6, 0));
    fx.economy = economy; fx.crowded = crowded;
    const bodies = Array.from({ length: 40 }, (_, i) => ({ id: i + 1, x: (i % 12) * 6, z: 0.5, size: 0.5, hp: 10, y: 0 }));
    awaken.mark(fields, bodies);
    for (let i = 0; i < 12; i++) awaken.update(0.05, fields, bodies);
    fx.calls.mark.length = fx.calls.flame.length = 0;
    awaken.update(0.05, fields, bodies);
    return { patches: fx.calls.mark.filter(m => m.tint === 0x1a110b).length, flames: fx.calls.flame.length };
  };
  const full = count(false, false), phone = count(true, false), crowded = count(true, true);
  assert.deepEqual([full.patches, phone.patches, crowded.patches], [9, 5, 3]);
  assert.ok(full.flames > phone.flames && phone.flames > crowded.flames, [full.flames, phone.flames, crowded.flames].join(' > '));
  assert.ok(full.flames <= 9 * 2 * 14 + 10 * 2, 'bounded by the caps: ' + full.flames);
});

test('bodies in a patch burn (the tint), flying ones and ones outside do not; the stamp costs nothing per frame', () => {
  const { awaken } = patches(), fields = [field(0, 0, 2.2)];
  const bodies = [{ id: 1, x: 1, z: 0, size: 0.5, hp: 5 }, { id: 2, x: 2.6, z: 0, size: 0.5, hp: 5 }, { id: 3, x: 3.0, z: 0, size: 0.5, hp: 5 },
    { id: 4, x: 0, z: 0, size: 0.5, hp: 5, flying: true }, { id: 5, x: 0, z: 0, size: 0.5, hp: 0 }, { id: 6, x: 0, z: 0, size: 0.5, hp: 5, hidden: true, revealed: false }];
  awaken.mark(fields, bodies);
  assert.deepEqual(bodies.map(b => awaken.burning(b)), [true, true, false, false, false, false], 'the sim\'s own reach: r plus the body\'s size');
  awaken.mark([], bodies);
  assert.ok(bodies.every(b => !awaken.burning(b)), 'the frame after the patch is gone nothing burns');
});

test('burn ticks sum per patch into one 불씨 number about once a second, and the last ticks of a patch are not lost', () => {
  const { awaken, added } = patches(), f = field(5, 5), fields = [f], body = { id: 9, x: 5.5, z: 5, size: 0.5 }, other = { id: 10, x: 4.5, z: 5.2, size: 0.5 };
  // the sim burns every body in the patch every half second; the view's frame handles the events, then draws (update)
  const frame = (dt, dmg) => { if (dmg) { awaken.burnDot(body, dmg); awaken.burnDot(other, dmg); } awaken.mark(fields, []); awaken.update(dt, fields, []); };
  frame(0.5, 0);
  frame(0.5, 100);                                              // the first tick, 0.5 s after the shell
  assert.equal(added.length, 0, 'a number waits for the second tick of its second');
  frame(0.5, 100);
  assert.equal(added.length, 1, 'one number a second after the first tick');
  assert.equal(added[0][1], 400, 'the sum of every body\'s ticks of that second (two bodies, two ticks)');
  assert.equal(added[0][5], 'burn');
  assert.deepEqual([added[0][2], added[0][4]], [5, 5], 'over the patch');
  frame(0.5, 100);
  assert.equal(added.length, 1);
  frame(0.5, 100);
  assert.equal(added.length, 2, 'and the next one a second later: about one a second, not one a tick');
  assert.equal(added[1][1], 400);
  // the patch ends in the tick that burned the bodies: the sum still shows at once
  awaken.burnDot(body, 40);
  fields.length = 0;
  awaken.mark(fields, []);
  awaken.update(0.016, fields, []);
  assert.equal(added.length, 3);
  assert.equal(added[2][1], 40);
  for (let i = 0; i < 5; i++) { awaken.mark(fields, []); awaken.update(0.5, fields, []); }
  assert.equal(added.length, 3, 'and then it is quiet');
  // a tick on a body in no patch at all adds nothing
  awaken.burnDot({ id: 11, x: 80, z: 80, size: 0.5 }, 999);
  awaken.update(2, fields, []);
  assert.equal(added.length, 3);
});

// ---- the sim exposes its fields; the patch the view draws is the one that burns ----
test('sim.fields is the live list of the ground fields: the ember the mortar lit is there with the cue\'s own place and radius', () => {
  const grp = (enemy, count, interval) => ({ enemy, path: 'N', count, delay: 0, interval, elite: false });
  const data = structuredClone(forest);
  data.MAP.heroStart = [-32, -2];
  data.MAP.paths = [{ id: 'N', chapter: 1, air: false, points: [[-40, -12], [55, -12]] }];
  data.MAP.plots = Array.from({ length: 16 }, (_, i) => ({ id: 'P' + i, chapter: 1, x: i * 5, z: -8, pad: [i * 5, -5.8] }));
  Object.assign(data.CHAPTERS[0], { newPaths: ['N'], unlock: TOWER_ORDER, countdown: 1000, startMoney: 30000 });
  data.WAVES = [Array.from({ length: 2 }, () => ({ groups: [grp('mouse', 60, 0.25)] }))];
  Object.assign(data.TUNING, { chapterHpMul: [0.3], bossHpMul: [1], speedMul: [1], xpBase: 1e8 });
  const save = createSim({ data, seed: 11 }).save(), cp = save.checkpoints.wave, id = cp.nextId++;
  cp.plots[0].towerId = id;
  const invested = [1, 2, 3, 4, 5].map(l => levelCost('cannon', l)).reduce((a, b) => a + b);
  cp.towers.push({ id, plotId: cp.plots[0].id, type: 'cannon', level: 5, branch: 'A', branchId: TOWERS_BRANCH('cannon', 'A'), stars: 0, starUps: neutral(5),
    overdrive: 0, buildT: 20, invested, dmgDealt: 0, kills: 0, targetMode: 'first', cooldown: 0, pulses: 0, chapterDamage: 0 });
  const sim = createSim({ data, save, manualUpgrade: true });
  if (sim.state.phase === 'chapterIntro') sim.cmd({ type: 'skipIntro' });
  assert.ok(Array.isArray(sim.fields) && sim.fields.length === 0);
  const live = sim.fields;
  let cue = null;
  for (let i = 0; i < 60 / DT && !cue; i++) { sim.step(DT); cue = sim.drainEvents().find(e => e.type === 'ability' && e.id === 'ember') ?? null; }
  assert.ok(cue, 'the mortar lit the ground');
  assert.equal(sim.fields, live, 'the same list, not a copy');
  const lit = sim.fields.find(f => f.kind === 'ember');
  assert.ok(lit);
  assert.deepEqual([lit.x, lit.z, lit.r], [cue.x, cue.z, cue.r]);
  assert.ok(Math.abs(lit.t - cue.t) <= DT + 1e-9, 'the patch has burned for the tick it was lit in');
});
const TOWERS_BRANCH = (family, key) => ({ cannon: { A: 'mortar', B: 'burst' } })[family][key];

test('the first ember of a run is named once, in plain words, and the ability row says it is the player\'s fire', () => {
  assert.equal(SURPRISE.ember.length, 2);
  assert.match(SURPRISE.ember[0], /불씨 포탄/);
  assert.match(SURPRISE.ember.join(' '), /내 박격포/);
  assert.match(SURPRISE.ember.join(' '), /들어선 동물이 타요/);
  for (const text of ABILITIES.mortar.text) assert.match(text, /내 포탄이 떨어진 곳/), assert.match(text, /들어선 적만 아파요/);
  const ui = readFileSync(new URL('../src/ui/index.js', import.meta.url), 'utf8');
  assert.match(ui, /e\.id==='ember' && !six && told\(surprisesSaid,'ember'\)/);
});

test('the ember tick plays a soft crackle, rate limited, not the poison drip', () => {
  assert.equal(typeof effects.crackle, 'function');
  const audio = readFileSync(new URL('../src/audio/index.js', import.meta.url), 'utf8');
  // 3.2.3: the burning log's fire (damage type fire) crackles like the ember.
  assert.match(audio, /case 'dot': play\(e\.dtype === 'blast' \|\| e\.dtype === 'fire' \? 'crackle' : 'drip', e, 0\)/);
  assert.match(audio, /crackle: \[1, 0\.5\]/);
});

// ---- 3.4.0 새 초소 ("초소 2종류 발굴해봐"): the dandelion and the scarecrow on screen and in the speakers ----
import { makeTower } from '../src/art/index.js';
import { Vector3 } from 'three';
import { wardOf, sheltered, groundedLift } from '../src/view/status-cues.js';
import { GROUNDED, FLIGHT } from '../src/data/constants.js';
import { icon } from '../src/ui/icons.js';
import { TOWERS } from '../src/data/towers.js';

const NEW_FAMILIES = ['dandelion', 'scarecrow'];
const variants34 = type => [[1, null], [2, null], [3, null], [4, 'A'], [5, 'A'], [4, 'B'], [5, 'B']].map(([level, branch]) => ({ type, level, branch }));
const triangles = root => { let n = 0; root.traverse(o => { if (o.isMesh) n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; }); return n; };
const finite = root => { let ok = true; root.traverse(o => { for (const v of [o.position, o.rotation, o.scale]) if (![v.x, v.y, v.z].every(Number.isFinite)) ok = false; }); return ok; };

test('3.4.0 both new families build at every level and branch with their moving parts, inside the phone triangle budget', () => {
  const slingTriangles = triangles(makeTower('sling', 5, 'B').root);
  for (const type of NEW_FAMILIES) for (const { level, branch } of variants34(type)) {
    const name = type + ' ' + level + (branch ?? ''), tower = makeTower(type, level, branch), { root, parts } = tower;
    assert.ok(parts.head && root.getObjectByName('recoil') && root.getObjectByName('muzzle'), name + ' aims and has a muzzle');
    let meshes = 0, materials = new Set();
    root.traverse(o => { if (o.isMesh) { meshes++; materials.add(o.material); } });
    assert.ok(meshes <= 6 && materials.size <= 2, name + ' stays a few draw calls: ' + meshes + ' meshes');
    // Under sling 5B, the busiest of the old towers (about 8k triangles); a dandelion may go 5% over it.
    assert.ok(triangles(root) <= slingTriangles * (type === 'dandelion' ? 1.05 : 1), name + ' triangles ' + triangles(root));
    const id = branch ? TOWERS[type].branches[branch].id : null;
    if (type === 'dandelion') {
      assert.ok(parts.stem && parts.globe, name + ' has the stem that nods and a seed globe');
      const globes = [parts.globe, parts.globe2, parts.globe3].filter(Boolean).length;
      assert.equal(globes, id === 'fluff' ? 3 : (id === 'seednet' || level === 3) ? 2 : 1, name + ' globes');
    } else {
      assert.ok(parts.body && parts.armL && parts.armR, name + ' has the body that topples and two arms that jerk');
      assert.equal(!!parts.chimes, id === 'chime', name + ' chime tubes only on the chime');
      assert.equal(!!parts.clappers, level >= 3 && id !== 'chime', name + ' clappers from Lv3 (the chime rings tubes instead)');
      assert.equal(!!parts.twin, id === 'decoy' && level === 5, name + ' 짚 분신 figure only on the decoy Lv5');
    }
  }
});

test('3.4.0 the new rigs move by the sim\'s fields: the head nods on a release, the scarecrow lies down while straw > 0 and springs back up', () => {
  const d = makeTower('dandelion', 3);
  d.update(1 / 60, { t: 1, fireT: 2 });
  d.update(1 / 60, { t: 1.05, fireT: 0.05 });
  assert.notEqual(d.root.getObjectByName('recoil').rotation.x, 0, 'the release flicks the head');
  assert.ok(finite(d.root));
  const s = makeTower('scarecrow', 5, 'A'), body = s.parts.body;
  let t = 0;
  const step = (fields, n = 30) => { for (let i = 0; i < n; i++) s.update(1 / 60, { t: t += 1 / 60, ...fields }); };
  step({ straw: 0 });
  assert.ok(Math.abs(body.rotation.x) < 0.2, 'stands');
  step({ straw: 4 });
  // Back and to one side, about 80 degrees from upright.
  const up = new Vector3(0, 1, 0).applyEuler(body.rotation);
  assert.ok(up.y < Math.cos(1.2) && body.rotation.x < -0.8 && Math.abs(body.rotation.z) > 0.8, 'lies down: ' + up.y.toFixed(2));
  step({ straw: 0 }, 60);
  assert.ok(Math.abs(body.rotation.x) < 0.2, 'up again after the spring');
  step({ straw: 0, twinT: 0.2 }, 1);
  assert.ok(s.parts.twin.rotation.x < -0.5, '짚 분신 topples in its place');
  step({ fireT: 0.2 }, 1);
  assert.ok(s.parts.armR.rotation.z > 0.3, 'the rattle jerks the arms');
  assert.ok(finite(s.root));
  // A family that is not one of the two never touches the new joints (the quiet towers skip update by type).
  const sling = makeTower('sling', 2);
  sling.update(1 / 60, { t: 1, straw: 3, twinT: 0 });
  assert.ok(finite(sling.root));
});

test('3.4.0 the view\'s ward and grounded cues read the sim\'s rows and fields the way sim/ward.js and the seed net do', () => {
  assert.deepEqual(wardOf('scarecrow', 1), { guard: 5.5, cover: 2, ring: 0 });
  assert.equal(wardOf('scarecrow', 5, 'B').ring > 0, true, 'the chime has its ring');
  assert.equal(wardOf('scarecrow', 5, 'A').ring, 0);
  assert.equal(wardOf('sling', 3), null);
  assert.equal(wardOf('scarecrow', 4, null), null, 'a Lv4 without its branch has no row (no throw)');
  const scare = { id: 9, type: 'scarecrow', level: 1, x: 0, z: 0, straw: 0 };
  const towers = [scare, { id: 3, type: 'sling', x: 3, z: 0 }, { id: 2, type: 'cannon', x: 0, z: 3 }, { id: 1, type: 'hive', x: 1, z: 0 },
    { id: 4, type: 'scarecrow', level: 1, x: 1, z: 1, straw: 0 }, { id: 5, type: 'mirror', x: 20, z: 0 }];
  const out = new Set();
  assert.deepEqual([...sheltered(towers, out)].sort(), [1, 2], 'cover 2: the nearest first, ties by id (cannon 2 before sling 3), never a scarecrow');
  scare.straw = 3;
  assert.deepEqual([...sheltered(towers, out)].sort(), [1, 2], 'the other scarecrow (id 4) still stands and covers the same two');
  towers[4].straw = 1;
  assert.equal(sheltered(towers, out).size, 0, 'a fallen scarecrow shelters nobody');
  assert.equal(groundedLift({ y: FLIGHT.height }), -1, 'never glued');
  assert.equal(groundedLift({ grounded: true, y: GROUNDED.y }), 0);
  assert.ok(groundedLift({ grounded: false, y: 1 }) > 0 && groundedLift({ grounded: false, y: 1 }) < 1, 'taking off again');
  assert.equal(groundedLift({ grounded: false, y: FLIGHT.height }), -1, 'back up');
});

test('3.4.0 the tray, codex and briefing draw the new families and branches, not the acorn fallback', () => {
  for (const name of ['dandelion', 'scarecrow', 'fluff', 'seednet', 'decoy', 'chime']) assert.notEqual(icon(name), icon('acorn'), name);
  assert.notEqual(icon('fluff'), icon('seednet'));
  assert.notEqual(icon('decoy'), icon('chime'));
});

test('3.4.0 every new voice exists and is capped; awakenings and sim events the other tracks send never throw in the view', () => {
  const audio = readFileSync(new URL('../src/audio/index.js', import.meta.url), 'utf8');
  for (const name of ['puff', 'puffBurst', 'fluffBurst', 'grounded', 'unground', 'seedShower', 'rattle', 'decoyRattle', 'chimeRattle', 'fall', 'standUp', 'ringWake', 'bellCheer']) {
    assert.equal(typeof effects[name], 'function', name);
    assert.match(audio, new RegExp('\\b' + name + ': \\[\\d, 0\\.\\d+\\]'), name + ' has a LIMITS cap');
  }
  const fx = { ...fxStub(), sparkles() {}, glow() {}, feel: { motion: 1, flash: 1 } };
  const bird = { id: 7, x: 2, z: 1, y: 1.8, flying: true };
  const awaken = new AwakenFx(fx, { height: () => 0 }, { frustum: null, headHeight: () => 1, byId: new Map([[7, bird]]), find: id => (id === 7 ? bird : null) });
  awaken.event({ type: 'ability', id: 'seedShower', towerId: 1, x: 0, z: 0, ids: [7, 99] });
  awaken.event({ type: 'ability', id: 'strawTwin', towerId: 1, x: 0, z: 0, left: 1, spared: 5 });
  awaken.event({ type: 'ability', id: 'bellCheer', towerId: 1, x: 0, z: 0, ids: [2], haste: 0.2, time: 4 }, { towers: [{ id: 2, x: 1, z: 1 }] });
  awaken.event({ type: 'ability', id: 'bellCheer', towerId: 1, x: 0, z: 0 });
  assert.ok(fx.calls.particle.some(p => p[0] === 'feather'), 'the shower trails seeds to the bird');
  // A stub with no body list (an older test's) is no reason to throw either.
  new AwakenFx(fx, { height: () => 0 }, { frustum: null, headHeight: () => 1 }).event({ id: 'seedShower', x: 0, z: 0, ids: [1] });
});

// 3.5.0 다섯 손님 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): a 지렁이's split prints the soil-brown 둘로! (a word: it never merges into the damage
// around it), and a hit the 쇠똥구리's snowball took prints snow white with ❄ (a crit too: the snow took it).
test('3.5.0 a worm\'s split prints 둘로! and a snowball\'s hit prints ❄ N, both painted with the atlas', () => {
  assert.equal(hitStyle({ split: true, dmg: 0 }), 'split');
  assert.equal(hitStyle({ ball: true, crit: true }), 'ball');
  assert.equal(hitStyle({ ball: true, syn: 'shock' }), 'ball');
  assert.ok(NUMBER_STYLE.split && NUMBER_STYLE.ball);
  for (const ch of '둘로❄') assert.ok(PRELOAD.includes(ch), ch + ' is painted with the rest');
  assert.ok('❄' in SHAPES, 'the snowflake is a drawn shape, never an emoji font');
  const ns = numbers();
  ns.add(1, 0, 0, 1, 0, 'split', false, 50);
  ns.add(1, 12, 0, 1, 0, 'normal', false, 50);
  ns.add(2, 34, 5, 1, 0, 'ball', false, 50);
  const texts = labels(ns).map(l => l.text).sort();
  assert.deepEqual(texts, ['12', '❄ 34', '둘로!'].sort(), 'the split stays a word beside the damage: ' + texts);
  // 3.5.0 review: the ❄ number sums with the ball's hits only (a body hit after it, or a crit, keeps its own number), and outranks an ordinary one.
  const beetle = numbers();
  beetle.add(3, 10, 0, 1, 0, 'ball', false, 50);
  beetle.add(3, 5, 0, 1, 0, 'ball', false, 50);
  beetle.add(3, 7, 0, 1, 0, 'normal', false, 50);
  assert.deepEqual(labels(beetle).map(l => l.text).sort(), ['❄ 15', '7'].sort());
  assert.ok(beetle.pool.find(n => n.active && n.style === 'ball').priority > beetle.pool.find(n => n.active && n.style === 'normal').priority);
  beetle.add(3, 9, 0, 1, 0, 'crit', false, 50);
  assert.deepEqual(labels(beetle).map(l => l.text).sort(), ['❄ 15', '치명! 16'].sort(), 'a crit on the body joins the body\'s number');
});
