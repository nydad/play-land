// The last net under a street that waits for its last ghost. Every body is kept on the walkable
// floor where it moves (enemy.js move), so this should never find anyone. If something does leave a
// ghost where no bat can go, it drops back in from above instead of holding the street shut.
// It is not a cure: tests/physics.mjs fails any night that needed it (belt.strays).
import { clamp } from '../core/util.js'

export const STRAY_TIME = 12
// over any jump
const HIGH = 120

// Its feet are where the batter can walk. Written so that a NaN is never on the floor.
export function onFloor(w, e, slack = 0) {
  return (
    e.x >= w.left - slack && e.x <= w.right + slack && e.y >= w.floor[0] - slack && e.y <= w.floor[1] + slack
  )
}
export const held = (w, e) => w.player.grab?.e === e || w.player.bslam?.e === e
const reachable = (w, e) =>
  e.st === 'grabbed' ? held(w, e) : w.targetable(e) && onFloor(w, e, 8) && (e.z || 0) < HIGH

export function fetchStrays(w, dt) {
  for (const e of w.enemies) {
    if (e.dead || e.gone || e.ally || e.def.boss || e.def.ai === 'courier') continue
    if (reachable(w, e)) {
      if (e.lost) e.lost = 0
      continue
    }
    // One that is walking in is only late, however far a running batter has left it behind.
    const late = e.st === 'enter' && (e.x - e.lostX) * (w.midX - e.x) > 0
    e.lostX = e.x
    if (late) continue
    e.lost = (e.lost || 0) + dt
    if (e.lost >= STRAY_TIME) dropIn(w, e)
  }
}

// Down from the roof, as a side 'T' entrance (World.spawn), clear of the batter.
function dropIn(w, e) {
  const p = w.player
  w.releaseToken(e)
  let x = clamp(Number.isFinite(e.x) ? e.x : w.midX, w.left + 30, w.right - 30)
  if (Math.abs(x - p.x) < 50) x = p.x + (p.x < w.midX ? 60 : -60)
  const y = clamp(Number.isFinite(e.y) ? e.y : p.y, w.floor[0] + 6, w.floor[1] - 6)
  Object.assign(e, { x, y, z: 170, vx: 0, vy: 0, vz: -60, st: 'air', t: 0, hop: true, drop: true })
  Object.assign(e, {
    lost: 0,
    inv: 0,
    door: 0,
    hidden: false,
    approach: null,
    sig: null,
    fly: null,
    reel: null,
  })
  w.belt.strays = (w.belt.strays || 0) + 1
}
