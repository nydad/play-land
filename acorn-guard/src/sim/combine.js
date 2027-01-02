// 6.0.0 싹쓸이 선물, 합체 and the one link (data/v6/combine.js COMBINE; owner: CARDS; docs/V6.md section 15). Every call is made only in a flagged run (c.v6);
// with c.v6.combine null every answer is the neutral one. Nothing here draws from c.rng and nothing is saved: a form is read off the board (a card owned, an
// awakened tower standing), so a sale, a retry or a reload needs no bookkeeping.
import { CARD_PLAY } from '../data/v6/cards.js';
import { COMBINE_TEXT } from '../data/text.js';
import { holding } from './hands.js';
import { openPerks } from './perks.js';
import { prime } from './rulecards.js';
import { towerMemory } from './towers.js';

const table = c => c.v6?.combine ?? null;

// ---- the gift: c.gift { id, at, until, x, z }; s.sweepGift { id, x, z } while a card is owed for it (the bundle at the hero's feet) ----
// horde.js hordeLost: horde h (its s.hordes row) has just ended clean.
export function sweptClean(c, h) {
  const G = table(c)?.gift;
  // (The fall that ended the horde may pay for the card in this very tick, so whether one is owed is asked later, in giftTick.)
  if (!G || c.gift) return;
  const { x, z } = c.events.at(-1);   // (hordeSwept, just said: where the last one fell)
  c.gift = { id: h.id, at: c.tick + G.wait, until: c.tick + G.window, x, z };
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
  if (p.offer) { dropGift(c); return false; }
  if (!p.pending) { if (c.tick >= g.at) dropGift(c); return false; }
  s.sweepGift ??= { id: g.id, x: g.x, z: g.z };
  if (c.tick < g.at || s.phase !== 'wave') return false;
  if (c.tick > g.until) { dropGift(c); return false; }
  if (!calm(c, C.gift) || openPerks(c)) return false;
  return true;
}
// perks.js: a hand is about to open at a quiet moment. true: the bundle is still hopping, wait for it (a second at most).
export const giftHolds = c => !!c.gift && c.tick < c.gift.at && c.s.phase === 'countdown';
// perks.js openOffer: the hand is dealt. It is the sweep's if a bundle waits.
export function giftOpens(c) {
  if (!c.s.sweepGift) return;
  c.s.perks.offer.sweep = true;
  c.emit('sweepGift', { id: c.gift?.id ?? c.s.sweepGift.id });
  dropGift(c);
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
// rulecards.js, where a card takes effect: false, or the card's row in its big form (CARD_PLAY's row of the card with the form's numbers laid over it).
// t: the tower the effect comes from, or null when nobody's.
export function formOf(c, t, card) {
  const C = table(c), f = t && C?.forms?.[card];
  return !!f && t.type === f.family && !!c.special[card] && awake(c, t) && rowOf(C, card);
}
// 무지개 빛줄 needs a second mirror in reach: one alone has nobody to hold the line with.
const paired = (c, t) => c.s.towers.some(o => o !== t && o.type === 'mirror' && (o.x - t.x) ** 2 + (o.z - t.z) ** 2 <= CARD_PLAY.mirrorLink.reach ** 2);
const able = (c, t, card) => awake(c, t) && (card !== 'mirrorLink' || paired(c, t));
// The awakened tower that carries the form: the one nearest the hero, so the moment is where he looks.
function carrier(c, card, family) {
  let best = null, gap = Infinity;
  for (const t of c.s.towers) if (t.type === family && able(c, t, card)) {
    const d = (t.x - c.s.hero.x) ** 2 + (t.z - c.s.hero.z) ** 2;
    if (d < gap) { gap = d; best = t; }
  }
  return best;
}
// formMade: once a card on this page (c.forms), in the tick the second half arrives. The tower's next attack is the card's: what was made shows at once.
function say(c, card, f, t) {
  const first = !(c.forms ??= new Set()).size;
  c.forms.add(card);
  prime(c, t, card);
  c.emit('formMade', { card, family: f.family, towerId: t.id, x: t.x, z: t.z, first });
}
// The two halves of a form may have met: a card was picked (perks.js pick) or a tower awakened (towers.js applySpin: `t`). Says formMade.
// true: it said so, and the awakening's own banner steps back.
export function formCheck(c, t = null) {
  const C = table(c);
  if (!C?.forms) return false;
  for (const [card, f] of Object.entries(C.forms)) {
    if (!c.special[card] || c.forms?.has(card) || (t && t.type !== f.family)) continue;
    // (A reloaded run that had the form already: its second tower of the family joins without the fanfare.)
    if (t && c.s.towers.some(o => o !== t && o.type === f.family && able(c, o, card))) { (c.forms ??= new Set()).add(card); continue; }
    const at = t ? (able(c, t, card) ? t : null) : carrier(c, card, f.family);
    if (!at) continue;
    say(c, card, f, at);
    if (t) return true;
  }
  return false;
}
// What the board wore before this moment (a save, a retry, a rehearsed board) is no news: it is noted without a word, once a restore. Before the first pick too
// (perks.js pick): a hand may be open when the run is loaded, and its card used to announce every form the board already had.
export function formSeed(c) {
  const C = table(c);
  if (!C?.forms || c.formGen === c.s.gen) return;
  c.formGen = c.s.gen;
  for (const [card, f] of Object.entries(C.forms)) if (c.special[card] && !c.forms?.has(card) && carrier(c, card, f.family)) (c.forms ??= new Set()).add(card);
}
// 무지개 빛줄 may wait for the second mirror, which is neither a pick nor an awakening.
function lateForm(c, C) {
  const f = C.forms.mirrorLink;
  if (!f || !c.special.mirrorLink || c.forms?.has('mirrorLink')) return;
  const t = carrier(c, 'mirrorLink', f.family);
  if (!t) return;
  say(c, 'mirrorLink', f, t);
}
// Which towers wear which form now: [[towerId, card]] (s.cardMarks.forms, rulecards.js marks; the view dresses them).
export function formMarks(c) {
  const C = table(c), out = [];
  if (C?.forms) for (const t of c.s.towers) for (const card in C.forms) if (C.forms[card].family === t.type && c.special[card] && able(c, t, card)) out.push([t.id, card]);
  return out;
}
// The screens: { name, text, family, towerId, state } of the card's big form on this board, state 'made' | 'ready' (an awakened tower stands) | 'asleep';
// null: the card has none, or no tower of its family stands.
export function formInfo(c, card) {
  const f = table(c)?.forms?.[card];
  if (!f) return null;
  const at = carrier(c, card, f.family), t = at ?? c.s.towers.find(o => o.type === f.family);
  return t ? { name: f.name, text: f.text, family: f.family, towerId: t.id, state: !at ? 'asleep' : c.special[card] ? 'made' : 'ready' } : null;
}
// The sheet of tower t, before its next awakening's words: what its card makes of it, or null.
export function formHint(c, t) {
  const C = table(c);
  if (!C?.forms) return null;
  for (const [card, f] of Object.entries(C.forms)) if (f.family === t.type && c.special[card]) {
    if (!awake(c, t)) return COMBINE_TEXT.star + ' ' + f.name;
    if (able(c, t, card)) return COMBINE_TEXT.made(f.name);
  }
  return null;
}

// ---- the link ----
// rulecards.js ruleKill: body e fell to a card's own hit (m.lastBy === 'card'). true: one other card may follow from it now.
// (m.depth: 0 when a tower set the card off, 1 when another card did: a chain is two cards long and never longer.)
export const linkOpen = (c, e, m) => !!table(c)?.link && !!m.src && !m.depth;

// A restore, a stage's start and a wave that starts on an empty field (docs/V6.md section 12, 비우기).
export function combineReset(c) { dropGift(c); }
