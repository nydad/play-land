// Ground projections used by both the floor art and the damage test.
// Test a player's feet against the same length and depth as the warning.
// The existing 9 px half-body is included here, once, rather than in the renderer.
export function meleeBounds(e, reach, depth, back = 6) {
  return { x: e.x - e.dir * (back + 9), y: e.y, dir: e.dir, len: reach + back + 18, depth }
}
export function inMelee(b, p) {
  const dx = (p.x - b.x) * b.dir
  return dx >= 0 && dx <= b.len && Math.abs(p.y - b.y) <= b.depth
}
// The steel flashes a few frames before the swing can connect.
// The tip is a separate, short-lived contact on the same locked row.
export const COUNTER_TIME = 0.12
export const FLASH_TIME = 0.21
// Standing set: no swing, roll or stagger for SET_TIME (player.js keeps setFor and rollSet). A JUST
// DODGE or a JUST HIT made from a set stance wins the amber back (procs.js).
export const SET_TIME = 0.15
// A COUNTER is a swing started on the flash (the last FLASH_TIME of a wind-up) that lands before
// the blow, by a batter who stood still for COUNTER_SET first: set, and not stepping along the
// street (player.js stillFor; a step up or down the lanes is still). A string, a roll, a walk-in
// or a tap that happens to run into the flash is no COUNTER.
export const COUNTER_SET = 0.3
export function setCounter(p, now, left) {
  if (p.swingT == null) return false
  return now - p.swingT + left <= FLASH_TIME && (p.stillFor ?? 0) >= COUNTER_SET
}
// The flash (view/world.js): a street wind-up a swing begun now can still counter (street.js hit),
// long enough to read and aimed at the batter. Her part is hers: set, square, in reach.
export const COUNTER_TELL = 0.19
export function counterOpen(w, e) {
  return (
    !!w.belt &&
    e.st === 'tell' &&
    !e.dead &&
    !e.ally &&
    e.tell >= COUNTER_TELL &&
    e.tell - e.t <= FLASH_TIME &&
    (w.player.x - e.x) * e.dir > 0
  )
}
// A clean opener: the first contact of a swing begun after standing set for COUNTER_SET (a walk-in
// counts) on a street foe. It hits OPEN_HIT harder and wins back OPENER of the amber (street.js
// recover). A mashed string never has one.
export const OPENER = 0.6
export const OPEN_HIT = 1.6
export function spearTip(e) {
  const left = e.tell - e.t
  if (e.st !== 'tell' || e.kind !== 'pike' || left > FLASH_TIME || e.dead) return
  // Use the raised blade in the wind-up and the extended blade on contact.
  const active = left <= COUNTER_TIME
  return { x: e.x + e.dir * (active ? 47 : 28), y: e.y, z: active ? 40 : 76, active }
}
export const SHOT_DEPTH = 9
export const markDepth = (h) => h.r * 0.42
export const inMark = (h, p) => ((p.x - h.x) / h.r) ** 2 + ((p.y - h.y) / markDepth(h)) ** 2 < 1
export const tracking = (h) => !h.fired && h.t < h.warn * 0.5
export const pillarLive = (h) => h.fired && !h.hit && h.t < h.warn + 0.22

// The gold arc and the frontal damage reduction must return on the same frame.
export const guardUp = (e, time) =>
  !!e.def.shield &&
  !(e.guardBroken && time < e.guardT) &&
  e.st !== 'air' &&
  e.st !== 'down' &&
  e.st !== 'hurt' &&
  e.st !== 'grabbed' &&
  e.st !== 'stagger'
