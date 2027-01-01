// 6.0.0 길막, 꿀범벅, 문 앞 3초 (data/v6/hands.js HANDS; owner: HANDS; docs/V6.md section 12). Skeleton: every call site stands, every answer is the neutral one.
// Every call is made only in a flagged run (c.v6), may read c.v6.hands (null: answer as here) and never draws from c.rng. Nothing here is saved.

// ---- 길막: c.hold (made by holdTick) is { on, left, n, peak, x, z, ... }; a body's m.held is absent, 1 (held now) or 2 (held once, never again) ----
// The top of enemies.js moveEnemies.
export function holdTick(c) {}
// Body e would walk to `to` metres of its road this tick: where the hold lets it go. Asked only while c.hold?.on.
export const holdCap = (c, e, m, to) => to;
// The pace of a body that was held (m.held), after dustPace: the run after an over-hold.
export const holdPace = (c, e, m, nominal) => nominal;
// economy.js deaths: how many times its acorns a body that was held (m.held) pays.
export const holdPay = (c, m) => 1;
// Is somebody held at this moment? (CARDS: no gift opens then.)
export const holding = c => false;
// combat.js act: his boomerang rests (he was bowled over).
export const heroSilent = c => false;
// What the screen reads (sim.hold): { on, left, n, peak, x, z } or null.
export const holdState = c => null;

// ---- 꿀범벅 ----
// combat.js startHoney: the body the pot is thrown at, or null for honeyCenter's own choice.
export const potTarget = (c, targetId) => null;
// startHoney: refuse the throw ('noTarget', nothing spent) when `center` is nobody.
export const potRefuses = (c, center) => false;
// startHoney: seconds until the next pot when this one caught `n`; 0: the usual clock.
export const potRefund = (c, n) => 0;
// index.js tick, after the log's preview: keeps the pot's preview fresh.
export function potTick(c) {}
// sim.potAim(): { x, z, r, n, boss } or null.
export const potAim = c => null;

// ---- 문 앞 3초 ----
// economy.js leaks, a body at its road's end, before anything else is done with it. true: it gnaws (e.gnaw) and stays on the field this tick.
export const doorHolds = (c, e, m) => false;
// economy.js deaths: a body that was gnawing (e.gnaw) fell before it bit.
export function doorSaved(c, e, m) {}

// A restore, a stage's start and a wave that starts on an empty field (docs/V6.md section 12, 비우기).
export function handsReset(c) {}
