// 6.0.0 싹쓸이 선물, 합체 and the one link (data/v6/combine.js COMBINE; owner: CARDS; docs/V6.md section 12). Skeleton: every call site stands, every answer is
// the neutral one. Every call is made only in a flagged run (c.v6), may read c.v6.combine (null: answer as here) and never draws from c.rng.

// ---- the gift: c.gift ----
// horde.js hordeLost: horde h (its s.hordes row) has just ended clean.
export function sweptClean(c, h) {}
// The top of perks.js levels(). true: it opened the offer.
export function giftTick(c) { return false; }

// ---- the big forms ----
// rulecards.js, where a card takes effect: false, or the card's row in its big form (CARD_PLAY's row of the card with the form's numbers laid over it).
// t: the tower the effect comes from, or null when nobody's.
export const formOf = (c, t, card) => false;
// The two halves of a form may have met: a card was picked (perks.js pick) or a tower awakened (towers.js applySpin: `t`). Says formMade.
// true: it said so, and the awakening's own banner steps back.
export function formCheck(c, t = null) { return false; }
// The screens: { name, text, family, state } of the card's big form on this board, state 'made' | 'ready' (an awakened tower stands) | 'asleep'; null: none.
export const formInfo = (c, card) => null;

// The sheet of tower t: the words before its next awakening's ('별을 주면 합체!'), or null.
export const formHint = (c, t) => null;

// ---- the link ----
// rulecards.js ruleKill: body e fell to a card's own hit (m.lastBy === 'card'). true: one other card may follow from it now.
export const linkOpen = (c, e, m) => false;

// A restore, a stage's start and a wave that starts on an empty field (docs/V6.md section 12, 비우기).
export function combineReset(c) {}
