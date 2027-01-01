// 6.0.0 손과 눈 (data/v6/feel.js FEEL6; owner: FEEL; docs/V6.md section 12). Skeleton: every call site stands, every answer is the neutral one.
// Every call is made only in a flagged run (c.v6) unless it says otherwise, may read c.v6.feel (null: answer as here) and never draws from c.rng.
import { TOWERS } from '../data/towers.js';
import { WAVE } from '../data/constants.js';

// ---- the aim ----
// The mode a tower of this family starts on (towers.js buildTower; the card's damage price asks it too).
export const defaultAim = (c, family) => TOWERS[family].target ?? 'first';
// towers.js upgrade: tower t has just taken its branch (Lv4). May set t.targetMode.
export function branchAim(c, t) {}
// May a run under v6 (null: an old one) hold and take this mode, besides 4.0.0's first, strong, close and last? The `targetMode` command and the save's
// check ask it: an old run must go on refusing it. Its one name is 'crowd'.
export const aimAllowed = (v6, mode) => false;
// combat.js targetScore, mode 'crowd': the lowest score is shot at. `left`: metres body e has to go.
export const crowdScore = (c, source, e, left) => left;
// damage-forecast.js bodiesAt, mode 'crowd': set e.score of the bodies a shot could meet (lowest first) so the card's price follows the aim.
export function crowdOrder(c, bodies, b) {}

// ---- the early call ----
// waves.js startWave, a wave called before its time. call: { index, seconds (skipped), field (animals still out), replay (the restored start of a wave that
// was called once: seconds is 0) }.
export function callPrize(c, call) {}
// sim.callPrize: what a call now would bring besides the acorns, for the button's words; null: nothing.
export const callOffer = c => null;

// ---- the retry ----
// checkpoint.js restore: the seconds before the restored wave starts by itself; null: it waits for the call (then retryWaits must be true).
export const retryIn = (c, reason) => WAVE.retry;
// Does a retried wave wait for the player? (waves.js callState: it can be called although no clock runs.)
export const retryWaits = c => false;
// towers.js refundFor: a sale pays all the tower took.
export const fullRefund = (c, t) => false;

// ---- a leader's end ----
// enemies.js moveEnemies, a leader's pace this tick, after dustPace and holdPace.
export const bossTires = (c, e, m, route, nominal) => nominal;
// combat.js hit, a leader: what a tired one takes of this hit (p.by: 'log', 'ult', 'hero', 'tower' ...).
export const tiredTake = (c, e, m, p) => 1;
// waves.js complete, the stage's last wave has nobody left: true holds the clear back one more tick.
export const clearWaits = c => false;

// A restore, a stage's start and a wave that starts on an empty field (docs/V6.md section 12, 비우기).
export function feelReset(c) {}
