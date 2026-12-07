import { ENEMIES, GUESTS } from '../data/enemies.js';
import { TOWERS } from '../data/towers.js';
import { DT, HERO } from '../data/constants.js';
import { dec, dist2, mergeAt, sampleRoute } from './world.js';

// 3.5.0 다섯 손님 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): the rules of the five guests (data/enemies.js rows, data/visitors.js squads) in one
// place. A leaf module like musk.js, so combat.js and enemies.js can call it without a cycle: it reads the data and world.js only, and pushes its
// events itself. Everything it keeps lives on the body (the public entity and its private record m, enemies.spawn) or on c.guestTold: nothing is
// saved, and a checkpoint is a wave start.
const GUEST = new Set(GUESTS);
// Does a body of this species carry a guest's rule (m.guest)? Only these five; every hook below asks it first, so the other animals pay nothing.
export const isGuest = type => GUEST.has(type);

// The share of a hit a guest takes, folded into combat.hit's `affinity` (so a small one prints the grey resisted number, STATUS.resistMark).
//   고라니: `guard` while it runs free; in full while it is held or winded (e.winded, guestMove).
//   청개구리: `take` from the family it wears (e.tint, learn), venom and embers of that family too; in full from any other family and from the hero.
export function guardMul(e, m, p) {
  if (e.winded !== undefined) return e.winded ? 1 : ENEMIES.waterDeer.ability.guard;
  if (e.tint !== undefined) return p.owner !== 'hero' && e.tint !== null && p.family === e.tint ? ENEMIES.treeFrog.ability.take : 1;
  return 1;
}
// 청개구리: a hit that landed paints it in its tower's family (called after the hit, so the hit itself was priced by the colour before it). Venom and
// fire ticks, the hero (boomerang, log, bombardment: family 'hero') and a chain pop (no family) never paint it; a trap paints it 'trap', a scarecrow's
// rattle 'scarecrow', an awakened ability its tower's family.
export function learn(c, e, p) {
  if (p.by === 'dot' || p.by === 'fire' || p.owner === 'hero' || !p.family || !(p.family in TOWERS)) return;
  if (e.tint !== p.family) { e.tint = p.family; c.emit('tint', { id: e.id, family: p.family }); }
}
// 쇠똥구리: the part of a hit of `dmg` its snowball takes, called by combat.hit only while there is a ball (m.ball > 0, in health; e.ball is the
// same as a share of the beetle's health, for the view). Every hit goes to the ball first, venom ticks and the bombardment too, and spills over into
// the body in the same hit; the tower is credited with the whole hit. The burning log's crush and its fire melt the ball at once instead (the crush
// itself lands on the body). Broken or melted, it is gone for good (combat.hit dazes the beetle `daze` s): 'ballBreak' or 'ballMelt', and the rule is
// told once. A ladybug's or a melting road's mending is the body's own (e.hp), never the ball's.
export function soak(c, e, m, p, dmg) {
  if (p.by === 'log' || p.by === 'fire') { gone(c, e, m, 'ballMelt'); return 0; }
  const taken = Math.min(m.ball, dmg);
  m.ball -= taken;
  if (m.ball <= 1e-6) gone(c, e, m, 'ballBreak');
  else e.ball = m.ball / e.maxHp;
  return taken;
}
function gone(c, e, m, type) {
  m.ball = 0; e.ball = 0;
  c.emit(type, { id: e.id, x: e.x, z: e.z });
  tell(c, 'dungBeetle');
}
// moveEnemies, once a beetle with its ball has walked `moved` m forward this tick (a knockback never shrinks it; the walk back grows it again): `grow`
// of its health per metre, up to `max` of it.
export function grow(e, m, a, moved) {
  m.ball = Math.min(a.max * e.maxHp, m.ball + a.grow * e.maxHp * moved);
  e.ball = m.ball / e.maxHp;
}

// Called by moveEnemies for a guest once its slows are rebuilt for the tick (e.slow), before it moves: the factor on its pace.
//   고라니: held (any slow, a freeze, a stun) it is winded, and stays winded `winded` s after it is let go; e.winded is what guardMul reads, and a
//   'winded' status event says each change (the view's pose). Its pace is its own.
//   오소리: it walks to its dig spot (m.digAt, digSpot at spawn; moveEnemies holds it there) and stands digging `digTime` s of its own clock
//   (m.digT). A freeze or a stun pauses the clock, and so does the hero standing within HERO.wakeR of it; a knockback sends it walking back, its
//   clock kept (the dig is never undone; combat.hit's knockback stops the dig at once). Done, it breaks out under the barn: e.breach, and its road's
//   end this tick, so economy.leaks bites `breach` once, says 'breach' (the view's dirt at the door; the bite is the leak event's) and takes it off
//   the field; a hit that fells it in the same tick leaves no breach and no bite (3.5.0 review). A 'dig' status event says each start and stop (the
//   view's pose and dig line), 'digStart' the first time it sets to work at its spot (3.5.0 review: not again after each knockback, the dirt spray
//   and its scratch were repeated by a knockback tower at the spot).
export function guestMove(c, e, m, a, route) {
  if (e.winded !== undefined) {
    const held = e.slow > 0 || e.frozen > 0 || e.stunned > 0;
    m.winded = held ? a.winded : dec(m.winded, DT);
    const open = held || m.winded > 0;
    if (open !== e.winded) { e.winded = open; c.events.push({ type: 'status', id: e.id, status: 'winded', on: open }); }
  } else if (m.digAt && !e.breach) {
    if (e.d < m.digAt - 1e-6) {
      if (e.digging) { e.digging = false; c.events.push({ type: 'status', id: e.id, status: 'dig', on: false }); }
      return 1;
    }
    if (!e.digging) {
      e.digging = true;
      c.events.push({ type: 'status', id: e.id, status: 'dig', on: true });
      if (!(m.digT > 0)) c.emit('digStart', { id: e.id, x: e.x, z: e.z, pathId: e.pathId });
      tell(c, 'badger');
    }
    const h = c.s.hero, paused = e.frozen > 0 || e.stunned > 0 || dist2(h, e) <= HERO.wakeR * HERO.wakeR;
    if (!paused) m.digT += DT;
    e.dig = Math.min(1, m.digT / a.digTime);
    if (m.digT >= a.digTime - 1e-9) {
      e.breach = true; e.digging = false; e.dig = 1; e.d = route.length;
      c.events.push({ type: 'status', id: e.id, status: 'dig', on: false });
    }
    return 0;
  }
  return 1;
}

// 오소리: where a badger on road `pathId` stops to dig, { d, x, z }. `before` m before its road's own branch meets another open road (mergeAt), at most
// `share` of the road and never under `min` m from the burrow; then moved back up the road a metre at a time until an open site stands within `cover`
// m of it (fairness on any board: the endless forest's burrows move). A branch so short that the spot sits at `min` with no site near (the forest's
// Nx: 11 m to its merge, the first site in reach at 8.5 m) looks on down its own branch instead, up to the merge. One function for the spawn, the
// forecast, the preview pin and the validator (tools/validate-data.mjs checkDigSpots, checkEndlessForest).
export function digSpot(c, pathId) {
  const a = ENEMIES.badger.ability, route = c.paths.get(pathId), merge = mergeAt(c.paths, pathId, c.s.openPaths);
  const d = Math.max(a.min, Math.min(merge - a.before, a.share * route.length)), q = {};
  const near = k => {
    sampleRoute(route, k, q);
    for (const p of c.plotById.values()) if (p.open && dist2(p, q) <= a.cover * a.cover) return true;
    return false;
  };
  for (let k = d; k >= a.min; k -= 1) if (near(k)) return { d: k, x: q.x, z: q.z };
  for (let k = d + 1; k <= merge; k += 1) if (near(k)) return { d: k, x: q.x, z: q.z };
  sampleRoute(route, d, q);
  return { d, x: q.x, z: q.z };
}

// The first time a run meets a guest's rule: a 'guestRule' event (the UI's one-time toast, data/text.js GUEST_RULES), once per species per sim
// (c.guestTold is never saved: a reload may tell it once more). `extra` rides along (the frog's family).
export function tell(c, enemy, extra = {}) {
  const told = c.guestTold ??= new Set();
  if (told.has(enemy)) return;
  told.add(enemy);
  c.emit('guestRule', { enemy, ...extra });
}
