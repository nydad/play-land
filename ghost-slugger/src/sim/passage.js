import { depthEdge } from './path.js'
import { clamp, VH, H } from '../core/util.js'

export const STREET_Y = H - VH
// Feet span the same screen band (156..258 px) at the wider field of view.
export const BACK = 130,
  FRONT = 215,
  MIDDLE = (BACK + FRONT) / 2
export const streetFloor = (y) => [y + BACK, y + FRONT]

// Distance to the back edge of this view along the entire itinerary.
// A turn to go down after climbing still contributes positive distance.
export function distance(w) {
  const r = w.room
  return r.travel + (w.cam.x - r.at) + (w.cam.y - r.y0) * (r.path?.dir ?? r.pass?.dir ?? 0)
}

export function enterPass(w) {
  const { room: r, belt: b, player: p, cam: c } = w
  // Normal entry is already aligned. An entrance selected directly from
  // the lab also needs to place the slugger on its landing.
  if (c.y !== r.y0) {
    p.y += r.y0 - c.y
    c.y = r.y0
  }
  w.floor = streetFloor(c.y)
  b.rise = 0
  const q = r.pass
  if (q && r.index === q.first) {
    w.sfx('chime')
    b.receipt = { life: 1.7, text: (q.dir < 0 ? '↑  ' : '↓  ') + q.title, color: '#ffdf73', t: w.time }
  }
}

// When crossing a landing, a pair of pursuers can cross it with you.
// Keep literal world space for pickups, corpses, airborne targets, and
// hits in progress. Only the walkable window advances, never the player.
export function followPass(w, dt) {
  const { room: r, belt: b, player: p, cam: c } = w
  const q = r.pass
  const dir = r.path?.dir ?? q.dir
  const advance = (c.y - r.y0) * dir
  const remaining = depthEdge(w) - advance
  if (remaining <= 0 || p.hp <= 0 || p.dying) return
  const free = w.phase === 'go' || b.rushing || b.bypass
  const forward = p.inp.y * dir > 0
  const gap = dir * (p.y - c.y - MIDDLE)
  const walking =
    forward &&
    (p.st === 'walk' || p.st === 'dodge' || p.st === 'jump' || (free && p.st === 'atk' && p.vy * dir > 0))
  // A light pull under a moving fight. To cross the actual exit, the
  // player has to climb or descend. No auto-navigation through a door.
  const lead = walking ? (free ? -4 : 3) : 12
  const space = Math.max(0, (FRONT - BACK) / 2 - 5 + gap)
  const coast = free && b.winding
  const catchup = Math.min((coast ? 149 : 132) * dt, Math.max(0, gap - lead) * (coast ? 10 : 8) * dt)
  const drift = !free && gap > -21 ? Math.min(5.8, (gap + 21) * 0.54) * dt : 0
  const lift = q?.kind === 'lift'
  const moving = lift || q?.kind === 'train'
  const belt = moving && (!free || lift) ? (lift ? (free || w.trial?.won ? 83 : 26) : 13) * dt : 0
  const delta = Math.min(remaining, lift ? belt : Math.max(belt, Math.min(space, Math.max(catchup, drift))))
  if (delta <= 0) return
  c.y += delta * dir
  w.floor[0] = c.y + BACK
  w.floor[1] = c.y + FRONT
  if (lift) {
    carryDeck(w, delta * dir)
    return
  }
  p.y = clamp(p.y, ...w.floor)
  const leftBehind = (a, margin) => a.y < w.floor[0] - margin || a.y > w.floor[1] + margin
  if (w.device && leftBehind(w.device, 3)) {
    // Fixed ward blessings end when their stone leaves the floor.
    // Don't re-arm a device out of reach under a moving staircase.
    if (w.device.kind === 'idol')
      for (const e of w.enemies)
        if (e.idolMark > w.time) {
          if (e.blessed === e.idolMark) e.blessed = 0
          e.idolMark = 0
        }
    w.device = null
  }
  w.props = w.props.filter((k) => !leftBehind(k, 32) || k.fly)
}

// The freight car is a moving platform, not a floor conveyor. Each
// actor belongs to one world list. In particular, e.aim and the lane on
// w.hazards can be the very same object. Never advance the mark twice.
function carryDeck(w, dy) {
  const p = w.player
  p.y = clamp(p.y + dy, ...w.floor)
  if (p.arc) {
    p.arc.y += dy
    p.arc.lane += dy
  }
  if (w.drive) w.drive.y += dy
  const ball = w.belt?.orb
  if (ball) {
    ball.y += dy
    if (ball.from) ball.from.y += dy
    if (ball.land) ball.land.y += dy
    for (const echo of ball.echoes) echo.y += dy
  }
  if (w.trial?.act) w.trial.act.y += dy
  for (const list of [w.enemies, w.shots, w.hazards, w.fx, w.items, w.props, w.pickups]) {
    for (const a of list) {
      if (a.y != null) a.y += dy
      if (a.oy != null) a.oy += dy
      if (a.nextY != null) a.nextY += dy
    }
  }
}
