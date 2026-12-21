import { bodyW, clamp } from '../core/util.js'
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
// The flash (view/world.js, through player.js counterFlash): a set tap begun now COUNTERs this
// wind-up (street.js hit, player.js strike). `a` is the opening swing and `aim` the foe it would
// step onto across the lanes. It returns the wind-up left when the bat lands, 0 when it cannot:
// too short to read, not aimed at her, out of reach or too late. Standing set is her part. The star
// turns white for the last COUNTER_LATE of it.
export const COUNTER_TELL = 0.19
export const COUNTER_LATE = 0.05
export function counterOpen(w, e, a, aim) {
  const p = w.player,
    left = e.tell - e.t
  if (!w.belt || e.st !== 'tell' || e.tell < COUNTER_TELL || left > FLASH_TIME || !w.targetable(e)) return 0
  const dx = (p.x - e.x) * e.dir
  if (dx <= 0 || (e.z || 0) > (a.z1 ?? 66)) return 0
  // The tap is read on the next frame and steps her up to 4 px across the lanes onto `aim`. The
  // bat is live from frame `start`, and the lunge carries her in until it is spent. She moves
  // before the street does, so frame j meets the wind-up j enemy frames on (w.edt).
  const fy = Math.abs(p.y - e.y + (aim && Math.abs(aim.y - p.y) > 2 ? clamp(aim.y - p.y, -4, 4) : 0))
  const as = w.b.atkSpeed,
    end = a.start + a.active,
    edt = w.edt ?? 1 / 60
  // AXE CHAIN's whirl lands with its floor ring, which runs on the street's full clock
  const ring = e.ring && !e.ring.fired && inMark(e.ring, p) ? e.ring.warn - e.ring.t : Infinity
  // she lunges, and a foe still sliding in from its step keeps closing (enemy.js 'tell')
  let gap = dx,
    v = (e.vx || 0) * e.dir
  for (let j = 1; j * as < end; j++) {
    const at = Math.min(left - j * edt, ring - j / 60)
    if (at < 1e-4) return 0
    if (j * as >= a.start) {
      if (gap > 0 && gap - bodyW(e) <= a.reach && fy <= a.depth) return at
      // a pike's spear tip meets the bat further out once it is live (spearTip)
      if (e.kind === 'pike' && at <= COUNTER_TIME && gap - 47 <= a.reach + 3 && fy <= e.def.atk.depth)
        return at
    }
    v = v > 0 ? Math.max(0, v - 300 * edt) : Math.min(0, v + 300 * edt)
    gap -= (a.lunge * (1 - (j * as) / end)) / 60 + v * edt
  }
  return 0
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
