// 6.0.0 손과 눈 (data/v6/feel.js FEEL6; owner: FEEL; docs/V6.md section 12): the crowd aim, the early call's prize, the retry without a clock, the breath
// before a stage's clear and the shot that follows a purchase.
// Every call is made only in a flagged run (c.v6), reads c.v6.feel (null: 4.0.0's own answer) and never draws from c.rng. Nothing here is saved.
import { TOWERS } from '../data/towers.js';
import { ENEMIES } from '../data/enemies.js';
import { DT, FLIGHT, SKILL_CHAPTER, WAVE } from '../data/constants.js';
import { towerMemory } from './towers.js';
import { dist2, earnMoney } from './world.js';
import { huntable } from './roles.js';
import { charge } from './combat.js';
import { baseBounty } from './economy.js';
import { stat } from './perks.js';

const ARMORED = ['armored'];
const row = (c, key) => c.v6?.feel?.[key] ?? null;

// ---- the aim ----
// The mode a tower of this family starts on (towers.js buildTower; the card's damage price asks it too).
export const defaultAim = (c, family) => row(c, 'aim')?.start.includes(family) ? 'crowd' : TOWERS[family].target ?? 'first';
// towers.js upgrade: tower t has just taken its branch (Lv4). May set t.targetMode. (A branch keeps what the player chose: the mortar's own taste is in
// its count, aim.weigh.)
export function branchAim(c, t) {}
// May a run under v6 (null: an old one) hold and take this mode, besides 4.0.0's first, strong, close and last? The `targetMode` command and the save's
// check ask it: an old run must go on refusing it. Its one name is 'crowd'.
export const aimAllowed = (v6, mode) => mode === 'crowd' && !!v6?.feel?.aim;
// How many animals a shot at body e meets: those its blast reaches where e stands now, when the shell lands there. They have walked `lead` metres by then, so
// it is those behind e that are met, not those before it. near: a list of bodies around e; left(o): the metres o has still to go.
const counted = (e, o, left, reach, lead) => {
  const ahead = left(e) - left(o) + lead;   // how far past e's spot o stands at the landing
  return Math.abs(ahead) <= reach + o.size && dist2(e, o) <= (reach + lead + o.size) ** 2;
};
const weight = (weigh, e) => weigh && huntable(e, ARMORED) ? weigh : 1;
const visible = e => !e.hidden || e.revealed;
// The metres the crowd walks while a shell of this tower flies to e.
const leadOf = (c, id, family, distance, pace) => family === 'cannon' ? distance / FLIGHT.speed[id === 'mortar' ? 'mortar' : 'chestnut'] * pace : 0;
const around = [];
// combat.js targetScore, mode 'crowd': the lowest score is shot at. `left`: metres body e has to go. Asked only when the tower is ready to shoot.
export function crowdScore(c, source, e, left) {
  const aim = row(c, 'aim'), t = c.towerById.get(source.id);
  if (!aim || !t) return left;
  const b = towerMemory(c, t).base, reach = b.splash || b.jump || aim.radius, weigh = aim.weigh[b.id];
  const lead = leadOf(c, b.id, t.type, Math.sqrt(dist2(t, e)), ENEMIES[e.type].speed), to = o => c.paths.get(o.pathId).length - o.d;
  let n = 0;
  for (const o of c.grid.near(e.x, e.z, reach + lead, around))
    if (o.hp > 0 && (!o.flying || b.air || b.airShare) && visible(o) && counted(e, o, to, reach, lead)) n += weight(weigh, o);
  return left - aim.metres * n;
}
// damage-forecast.js bodiesAt, mode 'crowd': may set e.score of the bodies a shot could meet (lowest first). It leaves the front first, as 4.0.0 prices a
// cannon: one shell into a fresh heap would promise nearly twice the cannon's damage on a stage 1 card (7,952 a minute for 100 acorns where 4,266 stood),
// while over a wave the crowd aim is worth 0 to 15% more (docs/V6.md section 12), so the card would outbid every other family with a number it does not keep.
export function crowdOrder(c, bodies, b) {}

// ---- the early call ----
// What calling now brings: { pot (seconds off the pot's clock), log (share of the gauge), coins, field }; null on an empty field.
function prizeOf(c, seconds, field) {
  const call = row(c, 'call');
  if (!call || !field || !(seconds > 0)) return null;
  const s = c.s, brave = 1 + (call.brave - 1) * Math.min(1, field / call.full), worth = [];
  for (const e of s.enemies) if (e.hp > 0 && !e.boss && e.type !== 'toad' && !e.decoy) worth.push(baseBounty(c, e.type, e.wave, e.elite, stat(c, 'eco', 'coinValue', 1), e.tier ?? 0));
  worth.sort((a, b) => b - a);
  return { field, pot: seconds * call.pot * brave, log: s.chapter >= SKILL_CHAPTER.ult ? seconds * call.log * brave : 0,
    coins: Math.floor(call.coin * worth.slice(0, call.cap).reduce((a, b) => a + b, 0)) };
}
// waves.js startWave, a wave called before its time. call: { index, seconds (skipped), field (animals still out), replay (the restored start of a wave that
// was called once: seconds is 0) }.
export function callPrize(c, { index, seconds, field, replay }) {
  const prize = replay ? null : prizeOf(c, seconds, field);
  if (!prize) return;
  const h = c.s.hero;
  if (h.honeyCd > 0 && !(h.honeyCd = Math.max(0, h.honeyCd - prize.pot))) c.emit('honeyReady', {});
  if (prize.log) charge(c, prize.log);
  if (prize.coins) earnMoney(c, prize.coins);
  c.emit('callPrize', { globalIndex: index, field, pot: prize.pot, log: prize.log, coins: prize.coins, x: h.x, z: h.z });
}
// sim.callPrize: what a call now would bring besides the acorns, for the button's words; null: nothing.
export function callOffer(c) {
  const w = c.s.wave;
  return w.canCall && w.nextIn !== null ? prizeOf(c, w.nextIn + c.skippedCountdown, w.callField ?? 0) : null;
}

// ---- the retry ----
// checkpoint.js restore: the seconds before the restored wave starts by itself; null: it waits for the call (then retryWaits must be true).
export const retryIn = c => row(c, 'retry')?.wait && c.s.mode === 'story' && c.replayCountdown ? null : WAVE.retry;
// Does a retried wave wait for the player? (waves.js callState: it can be called although no clock runs.) Read off the state: no clock on a replayed start.
export const retryWaits = c => shopHeld(c) || (!!row(c, 'retry')?.wait && c.replayCountdown && c.s.wave.nextIn === null && c.s.wave.next !== null);
// towers.js refundFor: a sale pays all the tower took. On a retry (the checkpoint counts them) until the wave is called, and while a late stage opens (shop).
export const fullRefund = (c, t) => shopOpen(c) || (!!row(c, 'retry')?.refund && !!c.cp.wave?.retried && retryWaits(c));

// ---- 손보는 시간 (FEEL6.shop): the opening of a late stage ----
const shopAt = (c, stage, mode) => { const S = row(c, 'shop'); return S && mode === 'story' && stage >= S.from ? S : null; };
// The seconds before a stage's first wave: the chapter's own (`own`), or the shop's.
export const openingTime = (c, stage, mode, own) => Math.max(own, shopAt(c, stage, mode)?.time ?? 0);
// Is the board being changed now? (The stage's first wave has not been called; a card on the table hides the field, and nothing is sold then.)
export const shopOpen = c => c.s.phase === 'build' && c.s.wave.latestIndex < 0 && !!shopAt(c, c.s.chapter, c.s.mode);
// A sale has stopped its clock (c.shopHeld; nothing of it is saved: a reload starts the seconds that were left again).
export const shopHeld = c => !!c.shopHeld && shopOpen(c);
export function soldInShop(c) { if (shopOpen(c)) { c.shopHeld = true; c.s.wave.nextIn = null; } }

// ---- a leader's end ----
// enemies.js moveEnemies, a leader's pace this tick, after dustPace and holdPace. (Its stop is the door's: sim/hands.js gives a leader three seconds to gnaw,
// and that is where the last duel is fought. Here it only notes who the last leader was: clearWaits asks how it ended.)
export function bossTires(c, e, m, route, nominal) {
  if (!e.decoy) { c.lastLeader = e; c.leaderTick = c.tick; }
  return nominal;
}
// combat.js hit, a leader: what a tired one takes of this hit (p.by: 'log', 'ult', 'hero', 'tower' ...).
export const tiredTake = (c, e, m, p) => 1;
// waves.js complete, the stage's last wave has nobody left: true holds the clear back one more tick. The first time it says how the stage ended.
export function clearWaits(c) {
  const clear = row(c, 'clear');
  if (!clear) return false;
  if (c.clearT === undefined || c.clearT === null) {
    // (A leader that ended long before the last straggler had his moment: the stage then closes on the plain breath.)
    const e = c.lastLeader, leader = !e ? null : e.hp > 0 ? 'walked' : 'felled', how = leader && (c.tick - (c.leaderTick ?? c.tick)) * DT < 5 ? leader : 'plain';
    c.clearT = Math.round(clear[how] / DT);
    c.emit('stageEnd', { how, leader, ...(e && { enemy: e.type, id: e.id, x: e.x, z: e.z, left: e.hp / e.maxHp }), time: clear[how] });
  }
  return --c.clearT > 0;
}

// waves.js complete, the 'chapterClear' event's own word on the leader: { leader: 'walked', enemy, left (the share of its health it kept) } when the stage's
// last one got to the barn, {} otherwise. (The view, the sound and the card are quiet for it.)
export function leaderEnd(c) {
  const e = row(c, 'clear') && c.lastLeader;
  return e && e.hp > 0 ? { leader: 'walked', enemy: e.type, left: e.hp / e.maxHp } : {};
}

// ---- the shot after a purchase ----
// sim/index.js tick, before the towers act: a tower bought, raised or starred this tick shoots again at once (steps.show s), so the purchase is seen.
// (A leaf trap lays when its stock has room, which a level gives it by itself.)
export function showShots(c) {
  const show = row(c, 'steps')?.show;
  if (!show) return;
  for (const t of c.s.towers) if (t.buildT <= DT + 1e-9 && t.type !== 'trap') { const m = towerMemory(c, t); m.cooldown = Math.min(m.cooldown, show * (m.base?.rate ?? 1)); }
}

// A restore, a stage's start and a wave that starts on an empty field (docs/V6.md section 12, 비우기).
export function feelReset(c) { c.lastLeader = null; c.clearT = null; c.shopHeld = false; }
