// 6.0.0 싹쓸이 선물, 합체, the one link (src/sim/combine.js, src/data/v6/combine.js; owner: CARDS; docs/V6.md section 15).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { practiceSim } from '../src/game/practice.js';
import { createBot } from '../src/sim/bot.js';
import { horde } from '../src/data/v6/waves.js';
import { COMBINE, cardCode, cardWord, linkCode, linkWord } from '../src/data/v6/combine.js';
import { CARDS, CARD_PLAY, CARD_RULE } from '../src/data/v6/cards.js';
import { COMBINE_TEXT } from '../src/data/text.js';
import { linkOpen } from '../src/sim/combine.js';
import { resultLine } from '../src/ui/result.js';
import { FORM_DRESSES } from '../src/art/forms.js';
import { CardFx, BEAT } from '../src/view/card-fx.js';
import { makeForm } from '../src/art/index.js';
import { effects } from '../src/audio/effects.js';
import { PRELOAD, GLYPH } from '../src/view/glyphs.js';
import { field, DT } from './v6-field-run.mjs';

const FORMS = Object.entries(COMBINE.forms), fx = id => e => e.type === 'cardEffect' && e.card === id;
// What each card needs on the small field: [branch of its family, the animals, more towers].
const SET = {
  splitCone: ['B', {}], rollNut: ['A', {}], trapDomino: ['B', { enemy: 'snail', interval: 0.1 }], puddle: ['A', { enemy: 'snail' }], birdFall: ['A', { enemy: 'crow' }],
  strawDance: ['B', { enemy: 'snail' }], babyBee: ['A', { interval: 0.05 }], venomZap: ['A', { enemy: 'snail', interval: 0.1 }, [['Q', 'hive', 5, 'A', 0]]], mirrorLink: ['B', { enemy: 'snail' }, [['R', 'mirror', 4, 'B', 0]]],
};

test('6.0.0 합체: nine forms, one a family, each a card of that family with a dress of its own and words in 해요체', () => {
  assert.equal(FORMS.length, 9);
  assert.equal(new Set(FORMS.map(([, f]) => f.family)).size, 9);
  assert.deepEqual([...FORM_DRESSES].sort(), FORMS.map(([id]) => id).sort());
  for (const [id, f] of FORMS) {
    assert.ok(CARDS.find(c => c.id === id)?.rule, id);
    assert.match(f.text, /요\.$/); assert.ok(f.name.length <= 9, f.name);
    for (const key of Object.keys(f.row)) assert.ok(Object.hasOwn(CARD_PLAY[id], key) || ['stun', 'freeze', 'again', 'hits', 'most', 'push', 'sting', 'max'].includes(key), id + ' ' + key);
    assert.equal(cardWord(cardCode(id, true)), f.name);
    assert.equal(cardWord(cardCode(id)), CARDS.find(c => c.id === id).name);
  }
  assert.equal(linkWord(linkCode('birdFall', 'popcorn')), '쿵 추락 → 떼 팝콘');
});

for (const [id, f] of FORMS) test('6.0.0 합체 ' + f.name + ': made by the card and a woken ' + f.family + ', said once, gone with the tower', () => {
  const [branch, crowd, more = []] = SET[id], g = field({ count: 290, ...crowd, cards: [[id, 1]] });
  for (const row of more) g.build(...row);
  const t = g.build('P', f.family, 5, branch);
  if (id !== 'mirrorLink') assert.equal(g.sim.formInfo(id).state, 'asleep');
  assert.ok(g.sim.formHint(t.id).startsWith(COMBINE_TEXT.star));
  assert.ok(!g.seen.some(e => e.type === 'formMade'));
  g.sim.cmd({ type: 'upgrade', plotId: 'P' }); g.run(1);
  const made = g.seen.filter(e => e.type === 'formMade');
  assert.equal(made.length, 1); assert.equal(made[0].card, id); assert.equal(made[0].towerId, t.id); assert.equal(made[0].first, true);
  assert.equal(g.seen.filter(e => e.type === 'awakening' && e.towerId === t.id)[0].form, true, 'the awakening steps back');
  assert.equal(g.sim.formInfo(id).state, 'made'); assert.equal(g.sim.formHint(t.id), COMBINE_TEXT.made(f.name));
  assert.deepEqual(g.s.cardMarks.forms, [[t.id, id]]);
  g.go(); const e = g.until(v => fx(id)(v) && v.form, 60);
  assert.ok(e, 'it works in its big form');
  if (f.row.r && !Array.isArray(f.row.r)) assert.equal(e.r, f.row.r);
  // (Made with the animals about, the very next attack is the card's.)
  if (['splitCone', 'rollNut', 'strawDance', 'puddle'].includes(id)) assert.ok(!g.seen.slice(g.seen.indexOf(made[0])).some(v => fx(id)(v) && !v.form));
  if (id === 'rollNut') assert.equal(e.r, 1.8);
  if (id === 'birdFall') assert.equal(e.r, COMBINE.forms.birdFall.row.r[0]);
  if (id === 'strawDance') assert.ok(g.s.enemies.some(o => e.ids.includes(o.id) && o.stunned > 0));
  g.at('P');
  assert.deepEqual(g.sim.cmd({ type: 'sell', plotId: 'P' }), { ok: true });
  g.run(0.2); const from = g.seen.length;
  assert.ok(!g.s.cardMarks?.forms); g.run(4);
  // (a ball already on the road, and what it fells, finish what they began)
  assert.ok(!g.seen.slice(from).some(v => fx(id)(v) && v.form && id !== 'rollNut'));
  assert.equal(g.seen.filter(v => v.type === 'formMade').length, 1);
});

test('6.0.0 합체: the card may be the second half; picking it says so, and the same card without its tower does not', () => {
  const g = field({ cards: [] }), t = g.build('P', 'sling', 5, 'B', 1);
  assert.equal(g.sim.formInfo('splitCone').state, 'ready'); assert.equal(g.sim.formInfo('rollNut'), null);
  g.s.hero.xp = g.s.hero.xpNext; g.run(1);
  if (!g.s.perks.offer) assert.deepEqual(g.sim.cmd({ type: 'openPerks' }), { ok: true });
  assert.equal(g.s.phase, 'perk');
  g.s.perks.offer.cards[0].id = 'splitCone';
  for (const c of g.s.perks.offer.cards.slice(1)) if (c.form) assert.ok(['ready', 'asleep', 'made'].includes(c.form.state));
  assert.deepEqual(g.sim.cmd({ type: 'pickPerk', offerId: g.s.perks.offer.id, index: 0 }), { ok: true });
  const made = g.sim.drainEvents().find(e => e.type === 'formMade');
  assert.equal(made.card, 'splitCone'); assert.equal(made.towerId, t.id);
});

// ---- 합체 사다리 ----
test('6.0.0 합체 사다리: each form asks more stars than the one before; the words count them down; made once, it lives on a one-star tower and after a sale and a reload', () => {
  const need = COMBINE.need.winter;
  assert.equal(need.length, FORMS.length); assert.equal(COMBINE.need.spring.length, FORMS.length);
  for (const list of Object.values(COMBINE.need)) { assert.deepEqual([...list].sort((a, b) => a - b), [...list]); assert.deepEqual(list.slice(0, 2), [1, 1]); }
  const g = field({ cards: [['rollNut', 1], ['splitCone', 1], ['babyBee', 1]] });
  assert.equal(g.s.run.forms, undefined, 'nothing is written before the first'); assert.equal(g.sim.formGoal, null);
  g.build('P', 'cannon', 5, 'B', 1); g.build('Q', 'sling', 5, 'B', 1);
  assert.deepEqual(g.s.run.forms, ['rollNut', 'splitCone']);
  // The third asks for two stars on one tower: the first one wakes it and nothing more.
  const hive = g.build('R', 'hive', 5, 'A');
  assert.deepEqual([g.sim.formInfo('babyBee').state, g.sim.formInfo('babyBee').need, g.sim.formInfo('babyBee').left, g.sim.formLeft(hive.id)], ['asleep', 2, 2, 2]);
  assert.equal(g.sim.formHint(hive.id), COMBINE_TEXT.left('아기벌 대가족', 2));
  assert.deepEqual(g.sim.formGoal, { name: '아기벌 대가족', left: 2, pair: false });
  g.sim.cmd({ type: 'upgrade', plotId: 'R' }); g.run(0.5);
  assert.equal(g.s.run.forms.length, 2); assert.equal(g.sim.formLeft(hive.id), 1); assert.ok(g.sim.formHint(hive.id).startsWith(COMBINE_TEXT.star));
  assert.ok(!g.s.cardMarks.forms.some(([, id]) => id === 'babyBee'), 'no dress yet');
  g.sim.cmd({ type: 'upgrade', plotId: 'R' }); g.run(0.5);
  assert.deepEqual(g.s.run.forms, ['rollNut', 'splitCone', 'babyBee']);
  assert.deepEqual(g.seen.filter(e => e.type === 'formMade').map(e => [e.card, e.first]), [['rollNut', true], ['splitCone', false], ['babyBee', false]]);
  assert.deepEqual(g.sim.formGoal, { made: 3, of: 9 });
  // Sold and built again with one star: the form is there at once and nobody shouts.
  g.at('R'); g.sim.cmd({ type: 'sell', plotId: 'R' }); g.run(0.2);
  const again = g.build('R', 'hive', 5, 'A'); assert.equal(g.sim.formLeft(again.id), 1);
  g.sim.cmd({ type: 'upgrade', plotId: 'R' }); g.run(0.5);
  assert.equal(g.sim.formInfo('babyBee').state, 'made'); assert.ok(g.s.cardMarks.forms.some(([id]) => id === again.id));
  assert.equal(g.seen.filter(e => e.type === 'formMade').length, 3);
  const save = JSON.parse(JSON.stringify(g.sim.save())), back = createSim({ save, manualUpgrade: true, data: g.data });
  assert.deepEqual(back.state.run.forms, ['rollNut', 'splitCone', 'babyBee']); assert.equal(back.formInfo('babyBee').state, 'made');
  // Only a list of real forms of a flagged run is a save.
  for (const forms of [['nothing'], ['babyBee', 'babyBee'], 'babyBee']) assert.throws(() => createSim({ save: { ...save, run: { ...save.run, forms } }, manualUpgrade: true, data: g.data }), /badSave/);
  const old = JSON.parse(JSON.stringify(createSim({ seed: 3, v6: false }).save()));
  assert.ok(!('forms' in old.run)); assert.throws(() => createSim({ save: { ...old, run: { ...old.run, forms: [] } } }), /badSave/);
});
test('6.0.0 합체 사다리: a card picked when its tower has the stars makes the form at once; a mirror with the stars says it lacks a partner', () => {
  const g = field({ cards: [['mirrorLink', 1]] }), t = g.build('P', 'mirror', 5, 'B', 1);
  assert.equal(g.sim.formInfo('mirrorLink').pair, true); assert.equal(g.sim.formHint(t.id), COMBINE_TEXT.pair); assert.equal(g.s.run.forms, undefined);
  g.build('R', 'mirror', 1); g.run(1);
  assert.deepEqual(g.s.run.forms, ['mirrorLink']);
  // A rehearsed board writes its list down by itself and is not applauded for it.
  const sim = practiceSim(8, { seed: 11, skill: 'good' }), seen = [];
  sim.cmd({ type: 'skipIntro' }); for (let i = 0; i < 30; i++) { sim.step(0.1); seen.push(...sim.drainEvents()); }
  assert.ok(!seen.some(e => e.type === 'formMade'));
  for (const [id] of FORMS) assert.ok(!sim.formInfo(id) || sim.formInfo(id).state !== 'ready' || !sim.state.perks.owned.some(o => o.id === id), id);
});
test('6.0.0 합체 사다리: the result card asks for the form whose card waits, then counts them', () => {
  const s = { chapter: 7, run: {}, stats: { chapterStats: {} } }, ctx = (goal, detail = {}) => ({ final: false, goal, detail: { stats: { leaks: 3 }, ...detail } });
  assert.match(resultLine(s, ctx({ name: '솔방울 부채', left: 2 })), /솔방울 부채까지 별 2개/);
  assert.match(resultLine(s, ctx({ name: '솔방울 부채', left: 2 }, { leader: 'walked', enemy: 'bear', left: 0.3 })), /쓰러뜨리기/);
  assert.match(resultLine(s, { ...ctx({ made: 6, of: 9 }), detail: { stats: { leaks: 0 } } }), /6\/9/);
  assert.doesNotMatch(resultLine(s, { ...ctx({ made: 9, of: 9 }), detail: { stats: { leaks: 0 } } }), /9\/9/);
});

// ---- every card that is offered works ----
test('6.0.0 찌릿찌릿 번짐 needs no hive: a bolt stings by itself and the next one pops it; the plain card does nothing there', () => {
  const made = stars => { const g = field({ enemy: 'snail', count: 290, interval: 0.1, cards: [['venomZap', 1]] }); g.build('P', 'shroom', 5, 'A', stars); g.go(); g.run(25); return g.seen.filter(fx('venomZap')); };
  assert.equal(made(0).length, 0);
  const pops = made(1); assert.ok(pops.length > 5 && pops.every(e => e.form), String(pops.length));
});
test('6.0.0 the hand: at most one card that does nothing on this board, 쿵 추락 from the last hand before the first flyers, 찌릿 독 with a hive or with its form in reach', () => {
  const needs = CARD_RULE.needs, hands = (chapter, families, phase = 'chapterClear', golden = false) => {
    const out = [];
    for (let seed = 1; seed <= 60; seed++) {
      const sim = practiceSim(chapter, { seed, skill: 'good' }), s = sim.state;
      sim.cmd({ type: 'skipIntro' });
      s.towers.splice(0, s.towers.length, ...s.towers.filter(t => families.includes(t.type)));
      s.perks.owned.length = 0; s.perks.offer = null; s.perks.pending = 1; s.perks.nextBoundary = 0; s.suspended = null; s.phase = 'countdown';
      sim.step(0.1);
      if (s.perks.offer) out.push({ s, cards: s.perks.offer.cards.map(c => c.id) });
    }
    return out;
  };
  for (const families of [['sling', 'cannon'], ['hive', 'trap', 'mirror'], ['shroom', 'fountain']]) {
    const all = hands(3, families);
    assert.ok(all.length > 50, String(all.length));
    for (const { cards } of all) {
      assert.equal(cards.length, 3);
      assert.ok(cards.filter(id => needs[id] && !needs[id].some(f => families.includes(f))).length <= 1, families + ': ' + cards);
      if (!families.includes('hive')) assert.ok(!cards.includes('venomZap') || families.includes('shroom'), String(cards));
    }
  }
  assert.ok(!hands(3, ['sling', 'cannon']).some(h => h.cards.includes('venomZap')));
  // 1부 meets its first flyers in stage 3, 2부 in stage 2.
  assert.ok(!hands(2, ['dandelion', 'sling']).some(h => h.cards.includes('birdFall')), 'nothing flies in stage 2');
  assert.ok(hands(3, ['dandelion', 'sling']).some(h => h.cards.includes('birdFall')));
});

// ---- 이어졌다! ----
test('6.0.0 the link: one card deep, never itself, said at most every few seconds, and the tick budget holds with every card out', () => {
  const c = { v6: { combine: COMBINE } };
  assert.equal(linkOpen(c, null, { src: 'birdFall', depth: 0 }), true);
  assert.equal(linkOpen(c, null, { src: 'birdFall', depth: 1 }), false);
  assert.equal(linkOpen({ v6: { combine: null } }, null, { src: 'birdFall', depth: 0 }), false);
  const g = field({ enemy: 'ant', count: 290, interval: 0.02, cards: CARDS.filter(r => r.rule).map(r => [r.id, 2]), more: [{ enemy: 'crow', count: 60, path: 'N', delay: 0, interval: 0.1, elite: false }] });
  g.build('P', 'cannon', 5, 'B', 2); g.build('Q', 'hive', 5, 'A', 2); g.build('R', 'dandelion', 5, 'A', 2); g.build('S', 'shroom', 5, 'A', 2);
  g.go();
  let most = 0, budget = 0;
  for (let i = 0; i < 20 / DT; i++) {
    const from = g.seen.length; g.run(DT);
    budget = Math.max(budget, g.seen.slice(from).filter(e => e.type === 'hit' && e.by === 'card').length); most = Math.max(most, g.s.enemies.length);
  }
  assert.ok(most > 90, String(most)); assert.ok(budget > 0 && budget <= CARD_PLAY.hitsPerTick + 2, String(budget));
  const links = g.seen.filter(e => e.type === 'cardLink');
  assert.ok(links.length > 0); for (const l of links) assert.notEqual(l.from, l.to);
  assert.ok(links.length <= 1 + 20 / COMBINE.link.every + 1, String(links.length));
});

// ---- 싹쓸이 선물 ----
const gift = (extra = {}) => {
  const g = field({ enemy: 'ant', count: 1, interval: 1, more: [{ ...horde('ant', 'N', 30, { span: 1, delay: 5 }) }, { enemy: 'snail', count: 40, path: 'N', delay: 20, interval: 2, elite: false }], ...extra });
  g.go(); g.until(e => e.type === 'hordeStart'); g.run(2);
  return g;
};
const sweep = g => { for (const e of g.s.enemies) e.hp = Math.min(e.hp, 0.001); g.s.hero.x = -8; g.s.hero.z = -24; for (let i = 0; i < 900 && !g.seen.some(e => e.type === 'hordeSwept'); i++) { for (const e of g.s.enemies) e.hp = 0.001; g.s.hero.x = g.s.enemies[0]?.x ?? 0; g.s.hero.z = -23.5; g.run(DT); } return g.seen.find(e => e.type === 'hordeSwept'); };
// A big horde under three cannons: kept whole until everybody is out, then all of it goes at once.
const blown = g => {
  const h = g.s.hordes[0];
  for (let i = 0; i < 60 / DT && h.state !== 'over'; i++) {
    for (const e of g.s.enemies) if (e.type === 'ant' && e.hp > 0) e.hp = h.spawned >= h.count ? 0.001 : e.maxHp;
    g.run(DT);
  }
  return g.seen.findLast(e => e.type === 'hordeSwept');
};
const heavy = { more: [{ ...horde('ant', 'N', 70, { span: 1, delay: 5 }) }, { enemy: 'snail', count: 40, path: 'N', delay: 20, interval: 2, elite: false }] };
const armed = (extra = {}) => { const g = field({ enemy: 'ant', count: 1, interval: 1, ...heavy, ...extra }); g.build('P', 'cannon', 5, 'B'); g.build('Q', 'cannon', 5, 'B'); g.build('S', 'cannon', 5, 'B'); g.s.hero.xpNext = 1e9; g.go(); g.until(e => e.type === 'hordeStart'); return g; };
test('6.0.0 한 방 싹쓸이: most of a big horde in one blow brings the bundle: a golden hand when a card is owed, and its first reroll is free', () => {
  const g = armed(); g.s.perks.pending = 1;
  const e = blown(g);
  assert.ok(e.burst >= 42 && e.blow === true, JSON.stringify(e));
  g.run(DT); assert.ok(g.s.sweepGift, 'the bundle hops'); assert.equal(g.s.phase, 'wave');
  const t = g.s.t; g.run(3);
  assert.equal(g.s.phase, 'perk'); assert.equal(g.s.perks.offer.sweep, true); assert.equal(g.s.perks.offer.free, true); assert.ok(!g.s.sweepGift);
  assert.ok(g.s.t - t >= COMBINE.gift.wait * DT - 0.05 && g.s.t - t < 2.2, String(g.s.t - t));
  assert.equal(g.seen.filter(v => v.type === 'sweepGift').length, 1); assert.ok(!g.seen.some(v => v.type === 'sweepPay'));
  // The cannons sleep without a star: 데굴 밤송이 is the card whose form is nearest.
  const near = () => g.s.perks.offer.cards.some(c => c.id === 'rollNut');
  assert.ok(near());
  const back = createSim({ save: JSON.parse(JSON.stringify(g.sim.save())), manualUpgrade: true, data: g.data });
  assert.equal(back.state.perks.offer?.free ?? back.save().checkpoints.wave.perks.offer.free, true, 'a reload keeps the golden hand');
  const left = g.s.perks.rerolls;
  assert.deepEqual(g.sim.cmd({ type: 'reroll', offerId: g.s.perks.offer.id }), { ok: true });
  assert.equal(g.s.perks.rerolls, left); assert.equal(g.s.perks.offer.sweep, true); assert.ok(!g.s.perks.offer.free); assert.ok(near(), 'golden again');
  assert.deepEqual(g.sim.cmd({ type: 'reroll', offerId: g.s.perks.offer.id }), { ok: true });
  assert.equal(g.s.perks.rerolls, left - 1);
});
test('6.0.0 한 방 싹쓸이: with no card owed the bundle is full of acorns, once; a horde that falls bit by bit brings nothing', () => {
  const g = armed(); g.s.perks.pending = 0;
  const e = blown(g), from = g.seen.length;
  assert.ok(e.blow); g.run(4);
  const paid = g.seen.slice(from).filter(v => v.type === 'sweepPay');
  assert.equal(paid.length, 1); assert.ok(!g.s.sweepGift); assert.equal(g.s.phase, 'wave');
  const spilt = g.seen.slice(from).filter(v => v.type === 'coinSpawn' && Math.hypot(v.x - paid[0].x, v.z - paid[0].z) < 1e-6).reduce((n, v) => n + v.value, 0);
  assert.ok(paid[0].value > 10 && spilt === paid[0].value, paid[0].value + ' of ' + spilt);
  const small = gift(); small.s.hero.xpNext = 1e9; small.s.perks.pending = 0;
  const s = sweep(small); small.run(4);
  assert.ok(s.clean && !s.blow); assert.ok(!small.seen.some(v => v.type === 'sweepPay')); assert.ok(!small.s.sweepGift);
});
test('6.0.0 싹쓸이 선물: a swept horde opens the card that is owed, once, a breath later', () => {
  const g = gift(); g.s.perks.pending = 1;
  assert.ok(sweep(g)?.clean); g.run(DT);
  assert.ok(!g.s.sweepGift, 'no bundle for thirty'); assert.equal(g.s.phase, 'wave');
  const t = g.s.t; g.run(3);
  assert.equal(g.s.phase, 'perk'); assert.ok(!g.s.perks.offer.sweep && !g.s.perks.offer.free);
  assert.ok(g.s.t - t >= COMBINE.gift.wait * DT - 0.05 && g.s.t - t < 2.2, String(g.s.t - t));
  const save = JSON.parse(JSON.stringify(g.sim.save()));
  assert.ok(!JSON.stringify(save).includes('sweep'), 'nothing of it is saved');
  assert.deepEqual(g.sim.cmd({ type: 'pickPerk', offerId: g.s.perks.offer.id, index: 1 }), { ok: true });
  const owned = JSON.stringify(g.s.perks.owned);
  g.run(5); assert.equal(g.s.phase, 'wave');
  assert.equal(JSON.stringify(g.s.perks.owned), owned);
});
test('6.0.0 싹쓸이 선물: nothing owed, nothing opens; while something presses it waits, and past its window it is gone', () => {
  const none = gift(); none.s.perks.pending = 0; none.s.hero.xpNext = 1e9;
  assert.ok(sweep(none)); none.run(4);
  assert.equal(none.s.phase, 'wave'); assert.ok(!none.s.sweepGift); assert.ok(!none.seen.some(e => e.type === 'sweepGift'));
  // A body stands at the door all the while (the road is 36 m long, the door 14).
  const g = gift(); g.s.hero.xpNext = 1e9; g.s.perks.pending = 1;
  assert.ok(sweep(g)); Object.assign(g.s.hero, { x: 0, z: 9 });
  g.until(e => e.type === 'spawn' && e.enemy === 'snail', 30);
  const fresh = gift({ more: [{ ...horde('ant', 'N', 30, { span: 1, delay: 5 }) }, { enemy: 'snail', count: 4, path: 'N', delay: 5.5, interval: 0.2, elite: false }] });
  fresh.s.hero.xpNext = 1e9; fresh.s.perks.pending = 1;
  const snails = () => fresh.s.enemies.filter(e => e.type === 'snail');
  for (let i = 0; i < 900 && !fresh.seen.some(e => e.type === 'hordeSwept'); i++) { for (const e of fresh.s.enemies) { if (e.type === 'snail') { e.hp = e.maxHp; e.d = 30; } else e.hp = 0.001; } const a = fresh.s.enemies.find(e => e.type === 'ant'); if (a) { fresh.s.hero.x = a.x; fresh.s.hero.z = -23.5; } fresh.run(DT); }
  assert.ok(fresh.seen.some(e => e.type === 'hordeSwept'));
  for (let i = 0; i < 11 / DT; i++) { for (const e of snails()) { e.hp = e.maxHp; e.d = 30; } fresh.run(DT); assert.equal(fresh.s.phase, 'wave'); }
  assert.ok(!fresh.s.sweepGift); assert.equal(fresh.s.perks.pending, 1, 'the card is still owed');
});
test('6.0.0 싹쓸이 선물: a retry of the wave does not bring the same gift again, and the picked card is kept as from any hand', () => {
  const g = gift(); g.s.hero.xpNext = 1e9; g.s.perks.pending = 1;
  assert.ok(sweep(g)); g.run(3);
  assert.equal(g.s.phase, 'perk');
  const id = g.s.perks.offer.cards[0].id;
  g.sim.cmd({ type: 'pickPerk', offerId: g.s.perks.offer.id, index: 0 }); g.run(1);
  const again = createSim({ save: JSON.parse(JSON.stringify(g.sim.save())), manualUpgrade: true, data: g.data });
  assert.ok(again.state.perks.owned.some(o => o.id === id));
  assert.equal(again.state.perks.pending, 0); assert.ok(!again.state.sweepGift);
});

test('6.0.0 합체·선물: with no table (data.V6.combine null) no card has a big form and no sweep opens an offer', () => {
  const sim = practiceSim(4, { seed: 34, skill: 'good', data: { V6: { combine: null } } }), bot = createBot(sim, { skill: 'good', seed: 5 });
  let cues = 0;
  sim.cmd({ type: 'skipIntro' });
  for (let i = 0; i < 1500; i++) {
    bot.tick(0.1); sim.step(0.1);
    for (const e of sim.drainEvents()) {
      assert.ok(!['sweepGift', 'formMade', 'cardLink'].includes(e.type), e.type);
      if (e.type === 'cardEffect') { cues++; assert.ok(!Object.hasOwn(e, 'form')); }
      if (e.type === 'awakening') assert.ok(!Object.hasOwn(e, 'form'));
    }
  }
  for (const [id] of FORMS) assert.equal(sim.formInfo(id), null, id);
  for (const t of sim.state.towers) assert.equal(sim.formHint(t.id), null);
  assert.ok(cues > 0, 'the plain cards did their thing');
});
test('6.0.0 합체·선물: an old run knows nothing of either', () => {
  const g = createSim({ seed: 3, v6: false });
  assert.equal(g.formInfo('splitCone'), null); assert.ok(!('sweepGift' in g.state));
});

// ---- what is seen and heard ----
function stage() {
  const calls = {}, words = [], count = k => { calls[k] = (calls[k] ?? 0) + 1; }, bodies = new Map([1, 2].map(id => [id, { lift: 0, rig: { root: { rotation: {}, scale: { x: 1.4 } } } }]));
  const fx = new Proxy({}, { get: (_, k) => k === 'economy' || k === 'crowded' ? false : k === 'layers' || k === 'cameraFollow' ? undefined : k === 'pieces' ? new Proxy({}, { get: () => ({ add: () => count('pieces') }) }) : k === 'flights' ? { add: () => count('flights') } : () => { count(k); return true; } });
  const worn = new Set(), batches = { attach(rig, key) { const r = { rig, key }; worn.add(r); return r; }, sync() {}, remove: r => worn.delete(r) };
  const parts = { fx, terrain: { height: () => 0, map: { barn: { r: 2 } } }, feel: { motion: 1, flash: 1, bump: n => { calls.bump = Math.max(calls.bump ?? 0, n); }, hitStop() {} }, village: { hop() {}, pop() {}, towers: bodies, batches, assets: { rig: (_, card) => makeForm(card, true), geometry: () => null } },
    enemies: { find: id => ({ id, x: id, z: 0, y: 0 }), hop() {}, headHeight: () => 1 }, calm: false, numbers: { add: (...a) => { words.push(a); return true; } } };
  const s = { t: 1, hero: { x: 0, z: 9 }, perks: { offer: null }, towers: [{ id: 1, x: 0, z: 0 }, { id: 2, x: 4, z: 0 }], cardMarks: null };
  return { cards: new CardFx(parts), s, calls, words, worn, bodies };
}
test('6.0.0 합체 on the field: the card flies, the tower takes its dress and grows, the word is said once; a sale takes the dress off', () => {
  for (const [card] of FORMS) {
    const { cards, s, words, worn, bodies } = stage(); let clock = 1;
    const run = seconds => { for (let i = 0; i < seconds * 30; i++) cards.update(s, 1 / 30, new Map(), clock += 1 / 30, []); };
    s.cardMarks = { links: [], loners: [], pairs: [], forms: [[1, card]] };
    cards.moment({ type: 'formMade', card, towerId: 1, x: 0, z: 0 }, s, clock);
    run(0.3); assert.equal(worn.size, 0, 'the card is still on its way');
    run(2.5);
    assert.equal([...worn][0].key, 'form/' + card); assert.ok(bodies.get(1).form > 0.05);
    assert.deepEqual(words.filter(w => w[5] === 'formed').length, 1);
    s.towers.shift(); bodies.delete(1); s.cardMarks = null; run(0.1);
    assert.equal(worn.size, 0); assert.equal(cards.forms.making.length, 0);
    // (a page that opens on a board which has it already: the dress at once, without the fanfare)
    s.towers.push({ id: 3, x: 0, z: 0 }); bodies.set(3, { lift: 0, rig: { root: { rotation: {}, scale: { x: 1.4 } } } });
    s.cardMarks = { links: [], forms: [[3, card]] }; run(0.1);
    assert.equal(worn.size, 1); assert.equal(words.filter(w => w[5] === 'formed').length, 1);
    cards.reset(); assert.equal(worn.size, 0);
  }
});
test('6.0.0 cards at work: the first use says its name, then one big one every so often and quiet ones between; two never shout at once', () => {
  const { cards, s, words } = stage(), says = [];
  for (let i = 0; i < 60 * 4; i++) {
    const clock = 1 + i * 0.25, from = words.length;
    for (const card of ['splitCone', 'popcorn', 'bowling']) cards.event({ type: 'cardEffect', card, x: 1, z: 1, r: 2, towerId: 1, ids: [1, 2] }, s, clock);
    cards.update(s, 0.25, new Map(), clock, []);
    for (const w of words.slice(from)) says.push([clock, w[5]]);
  }
  assert.equal(says.filter(w => w[1] === 'cardName').length, 3, 'each name once');
  assert.ok(says.length >= 8 && says.length <= 3 * (60 / BEAT.gap + 2), 'a word now and then: ' + says.length);
  for (let i = 1; i < says.length; i++) assert.ok(says[i][0] - says[i - 1][0] >= BEAT.hush - 0.01 || says[i][0] === says[i - 1][0]);
});
test('6.0.0 합체 has its sounds, and every word of it can be written on the field', () => {
  let notes = 0;
  const synth = { tone() { notes++; }, noise() { notes++; } };
  for (const id of ['giftOpen', 'combine', 'cardLink', 'cardBig']) { const from = notes; effects[id](synth, 3); assert.ok(notes > from + 2, id); }
  const all = new Set([...PRELOAD].filter(ch => ch !== ' '));
  for (const ch of '합체!이어졌다→') assert.ok(all.has(ch), ch);
  for (const c of CARDS.filter(r => r.rule)) for (const ch of cardWord(cardCode(c.id)) + cardWord(cardCode(c.id, true))) all.add(ch);
  // (A full sheet of glyphs would answer with a 0: the names must fit beside everything else the field prints.)
  assert.ok(all.size + 12 <= GLYPH.columns * GLYPH.rows, all.size + ' glyphs');
});
