// 6.0.0 싹쓸이 선물, 합체 and the one link (data/v6/combine.js COMBINE; owner: CARDS; docs/V6.md section 15). Every call is made only in a flagged run (c.v6);
// with c.v6.combine null every answer is the neutral one. Nothing here draws from c.rng. One thing is saved: s.run.forms, the cards whose form this run has made, in
// the order they were made (absent before the first). A made form is paid for: it lives on every awakened tower of its family, and a sale does not take it away.
import { CARD_PLAY } from '../data/v6/cards.js';
import { COMBINE_TEXT } from '../data/text.js';
import { cratePurse, drop } from './economy.js';
import { holding } from './hands.js';
import { openPerks } from './perks.js';
import { prime } from './rulecards.js';
import { towerMemory } from './towers.js';

const table = c => c.v6?.combine ?? null, PILES = 8;

// ---- the gift: c.gift { id, at, until, x, z, blow (how many fell in the one blow, 0: no bundle) }; s.sweepGift { id, x, z }: the bundle at the hero's feet, only for 한 방 싹쓸이 ----
// horde.js hordeLost: did `n` of a horde of `count` in one blow make it a 한 방 싹쓸이?
export const oneBlow = (c, n, count) => { const B = table(c)?.gift?.blow; return !!B && count >= B.least && n >= B.share * count; };
// horde.js hordeLost: horde h (its s.hordes row) has just ended clean. blow: how many of it went in one blow, if that was most of it.
export function sweptClean(c, h, blow = 0) {
  const G = table(c)?.gift;
  // (The fall that ended the horde may pay for the card in this very tick, so whether one is owed is asked later, in giftTick.)
  // (Two hordes in a few seconds: a bundle does not give way to a plain one, and a second blow joins the first.)
  if (!G || (c.gift && !blow)) return;
  if (c.gift?.blow) { c.gift.blow += blow; return; }
  const { x, z } = c.events.at(-1);   // (hordeSwept, just said: where the last one fell)
  c.gift = { id: h.id, at: c.tick + G.wait, until: c.tick + G.window, x, z, blow };
  if (blow) c.s.sweepGift = { id: h.id, x, z };
}
// No card for the bundle: it bursts into acorns at his feet.
function giftPays(c, g) {
  dropGift(c);
  if (!g.blow) return;
  const B = table(c).gift.blow, h = c.s.hero, value = Math.round(cratePurse(c, c.s.wave.latest) * Math.min(B.most, g.blow / B.per));
  let left = value;
  for (let i = PILES; i > 0; i--) { const part = Math.round(left / i); left -= part; drop(c, h.x, h.z, part, 0, false, true, 0.8); }
  c.emit('sweepPay', { id: g.id, x: h.x, z: h.z, value });
}
function dropGift(c) { c.gift = null; if (c.s.sweepGift) delete c.s.sweepGift; }
// May the field stop for a card now? No leader alive, nobody held, no horde coming or out, nobody near the door, no log thrown or rolling.
function calm(c, G) {
  const s = c.s;
  if (c.finale || holding(c) || s.logs.length || s.hero.casting || c.cast) return false;
  if (s.hordes?.some(h => h.state === 'warned' || h.state === 'out')) return false;
  for (const e of s.enemies) if (e.hp > 0 && !e.decoy && (e.boss || c.paths.get(e.pathId).length - e.d < G.door)) return false;
  return true;
}
// The top of perks.js levels(). true: it opened the offer.
export function giftTick(c) {
  const C = table(c);
  if (C?.forms && c.formGen !== c.s.gen) formSeed(c);
  if (C?.forms && c.tick % 30 === 0) lateForm(c, C);
  const g = c.gift;
  if (!g) return false;
  const s = c.s, p = s.perks;
  if (p.offer) { giftPays(c, g); return false; }
  if (c.tick < g.at) return false;
  if (!p.pending || s.phase !== 'wave' || c.tick > g.until) { giftPays(c, g); return false; }
  if (!calm(c, C.gift) || openPerks(c)) return false;
  return true;
}
// perks.js: a hand is about to open at a quiet moment. true: the bundle is still hopping, wait for it (a second at most).
export const giftHolds = c => !!c.gift && c.tick < c.gift.at && c.s.phase === 'countdown';
// perks.js openOffer: the hand is dealt. It is the sweep's, and golden, if a bundle waits (giftWaits) or if it was one before a reload (free).
export const giftWaits = c => !!c.gift?.blow;
export function giftOpens(c, free = false) {
  const g = c.gift;
  dropGift(c);
  if (!g?.blow && !free) return;
  Object.assign(c.s.perks.offer, { sweep: true, free: true });
  if (g) c.emit('sweepGift', { id: g.id });
}

// ---- the big forms ----
const rows = new WeakMap();
// The card's whole row in its big form.
function rowOf(C, card) {
  let made = rows.get(C);
  if (!made) rows.set(C, made = Object.fromEntries(Object.entries(C.forms).map(([id, f]) => [id, Object.freeze({ ...CARD_PLAY[id], ...f.row })])));
  return made[card];
}
const awake = (c, t) => !!towerMemory(c, t).base.ability;
// 합체 사다리 (COMBINE.need): the bought stars the next form asks of its tower.
const NONE = Object.freeze([]), madeList = c => c.s.run.forms ?? NONE, isMade = (c, card) => madeList(c).includes(card);
const starsOf = t => t.starUps?.length ?? 0;
const needAt = (c, k) => { const list = table(c).need[c.rules?.deal ? 'spring' : 'winter']; return list[Math.min(k, list.length - 1)]; };
const needOf = c => needAt(c, madeList(c).length);
// rulecards.js, where a card takes effect: false, or the card's row in its big form (CARD_PLAY's row of the card with the form's numbers laid over it).
// t: the tower the effect comes from, or null when nobody's.
export function formOf(c, t, card) {
  const C = table(c), f = t && C?.forms?.[card];
  return !!f && t.type === f.family && !!c.special[card] && isMade(c, card) && awake(c, t) && rowOf(C, card);
}
// 무지개 빛줄 needs a second mirror in reach: one alone has nobody to hold the line with.
const paired = (c, t) => c.s.towers.some(o => o !== t && o.type === 'mirror' && (o.x - t.x) ** 2 + (o.z - t.z) ** 2 <= CARD_PLAY.mirrorLink.reach ** 2);
const able = (c, t, card) => awake(c, t) && (card !== 'mirrorLink' || paired(c, t));
// Could the form be made on tower t now?
const ready = (c, t, card) => starsOf(t) >= needOf(c) && able(c, t, card);
// The tower that carries the form (`ok`: able, or ready to make it): the one nearest the hero, so the moment is where he looks.
function carrier(c, card, family, ok = able) {
  let best = null, gap = Infinity;
  for (const t of c.s.towers) if (t.type === family && ok(c, t, card)) {
    const d = (t.x - c.s.hero.x) ** 2 + (t.z - c.s.hero.z) ** 2;
    if (d < gap) { gap = d; best = t; }
  }
  return best;
}
// formMade: once a card in a run, in the tick the last half arrives. The tower's next attack is the card's: what was made shows at once.
function say(c, card, f, t) {
  const first = !madeList(c).length;
  (c.s.run.forms ??= []).push(card);
  prime(c, t, card);
  c.emit('formMade', { card, family: f.family, towerId: t.id, x: t.x, z: t.z, first });
}
// The two halves of a form may have met: a card was picked (perks.js pick) or a star bought (towers.js applySpin: `t`). Says formMade.
// true: it said so, and the awakening's own banner steps back.
export function formCheck(c, t = null) {
  const C = table(c);
  if (!C?.forms) return false;
  for (const [card, f] of Object.entries(C.forms)) {
    if (!c.special[card] || isMade(c, card) || (t && t.type !== f.family)) continue;
    const at = t ? (ready(c, t, card) ? t : null) : carrier(c, card, f.family, ready);
    if (!at) continue;
    say(c, card, f, at);
    if (t) return true;
  }
  return false;
}
// A board that did not earn its stars in this run (a rehearsed one: ?chapter=N, the tools' boards) has no list: the forms it would have made are written down without
// a word, once a restore, the fewest stars first. Before the first pick too (perks.js pick): a hand may be open when the run is loaded.
export function formSeed(c) {
  const C = table(c);
  if (!C?.forms || c.formGen === c.s.gen) return;
  c.formGen = c.s.gen;
  if (c.s.run.forms) return;
  const rows = [];
  for (const [card, f] of Object.entries(C.forms)) if (c.special[card]) {
    const stars = Math.max(0, ...c.s.towers.filter(t => t.type === f.family && able(c, t, card)).map(starsOf));
    if (stars) rows.push([card, stars]);
  }
  for (const [card, stars] of rows.sort((a, b) => a[1] - b[1])) if (stars >= needOf(c)) (c.s.run.forms ??= []).push(card);
}
// 무지개 빛줄 may wait for the second mirror, which is neither a pick nor an awakening.
function lateForm(c, C) {
  const f = C.forms.mirrorLink;
  if (!f || !c.special.mirrorLink || isMade(c, 'mirrorLink')) return;
  const t = carrier(c, 'mirrorLink', f.family, ready);
  if (!t) return;
  say(c, 'mirrorLink', f, t);
}
// Which towers wear which form now: [[towerId, card]] (s.cardMarks.forms, rulecards.js marks; the view dresses them).
export function formMarks(c) {
  const C = table(c), out = [];
  if (C?.forms) for (const t of c.s.towers) for (const card in C.forms) if (C.forms[card].family === t.type && c.special[card] && isMade(c, card) && able(c, t, card)) out.push([t.id, card]);
  return out;
}
// The screens: { name, text, family, towerId, state, need, left, pair } of the card's big form on this board. state 'made' (an awakened tower wears it) | 'ready' (a tower
// has the stars: picking the card makes it) | 'asleep'; need: the stars one tower of the family must have, left: how many the best one still lacks; pair: the stars
// are there and only a second mirror in reach is missing. null: the card has no form, or no tower of its family stands.
export function formInfo(c, card) {
  const f = table(c)?.forms?.[card];
  if (!f) return null;
  const made = isMade(c, card), at = carrier(c, card, f.family, made ? able : ready), need = made ? 1 : needOf(c);
  const own = c.s.towers.filter(o => o.type === f.family), t = at ?? own.reduce((a, b) => !a || starsOf(b) > starsOf(a) ? b : a, null);
  if (!t) return null;
  const left = Math.max(0, need - starsOf(t));
  return { name: f.name, text: f.text, family: f.family, towerId: t.id, state: !at ? 'asleep' : made ? 'made' : 'ready', need, left, pair: !at && !left };
}
// The stars tower t still has to be bought until its family's card, already owned, makes its form on it; 0: none waits for it, or it only waits for a second mirror.
export function formLeft(c, t) {
  const C = table(c);
  if (C?.forms) for (const [card, f] of Object.entries(C.forms)) if (f.family === t.type && c.special[card])
    return Math.max(0, (isMade(c, card) ? 1 : needOf(c)) - starsOf(t));
  return 0;
}
// The sheet of tower t, before its next awakening's words: what its card makes of it, or null.
export function formHint(c, t) {
  const C = table(c);
  if (!C?.forms) return null;
  for (const [card, f] of Object.entries(C.forms)) if (f.family === t.type && c.special[card]) {
    const left = formLeft(c, t);
    if (left) return left === 1 ? COMBINE_TEXT.star + ' ' + f.name : COMBINE_TEXT.left(f.name, left);
    if (able(c, t, card)) return COMBINE_TEXT.made(f.name);
    if (!isMade(c, card)) return COMBINE_TEXT.pair;
  }
  return null;
}
// What the run is on its way to (the result card): { name, left } of the owned card whose form is nearest, { made, of } once none waits, null before the first.
export function formGoal(c) {
  const C = table(c);
  if (!C?.forms) return null;
  let best = null;
  for (const card in C.forms) if (c.special[card] && !isMade(c, card)) {
    const row = formInfo(c, card);
    if (row && (!best || row.left < best.left)) best = row;
  }
  const made = madeList(c).length, of = Object.keys(C.forms).length;
  return best ? { name: best.name, left: best.left, pair: best.pair } : made ? { made, of } : null;
}

// ---- the link ----
// rulecards.js ruleKill: body e fell to a card's own hit (m.lastBy === 'card'). true: one other card may follow from it now.
// (m.depth: 0 when a tower set the card off, 1 when another card did: a chain is two cards long and never longer.)
export const linkOpen = (c, e, m) => !!table(c)?.link && !!m.src && !m.depth;

// A restore, a stage's start and a wave that starts on an empty field (docs/V6.md section 12, 비우기).
export function combineReset(c) { dropGift(c); }
