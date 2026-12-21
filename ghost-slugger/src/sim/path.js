// An opening is a two-dimensional area. It expands as a pack joins the
// fight. The camera can lead the bend by a third of a screen in either
// direction. The player still has the full belt in which to turn back,
// sidestep or approach the next group from either side.
import { clamp } from '../core/util.js'

export function openGround(w, pack) {
  const r = w.room
  const points = r.path.points
  // Each terrace is independent of how many groups defend it. Keep the
  // opening pair of flat sections for the first batting lesson, then
  // distribute the remaining terrain over the rest of the encounter.
  const flat = r.opener ? Math.min(pack, 2) : 0
  const at = clamp(
    flat + ((pack - flat) * (points.length - 1 - flat)) / (r.waves.length - flat),
    0,
    points.length - 1
  )
  const a = points[Math.floor(at)],
    b = points[Math.ceil(at)]
  const u = at - Math.floor(at)
  // Give the inside line a shoulder before the next group walks in.
  const shoulder = r.opener && pack <= 2 ? 0 : 1
  const x = Math.max(83 * shoulder, a.x + (b.x - a.x) * u)
  const y = Math.max(31 * shoulder, a.y + (b.y - a.y) * u)
  w.belt.gate = Math.max(w.belt.gate, r.at + Math.min(x, r.path.width))
  w.belt.rise = Math.max(w.belt.rise, Math.min(y, r.path.height))
}

// In either direction, return the far edge of a terrace at the coordinate
// of the other axis. Include the whole flat (zero-rise) ledge at a seam.
export function edge(path, at, axis = 'x') {
  const lateral = axis === 'x' ? 'y' : 'x'
  const points = path.points
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i]
    if (at >= b[axis]) continue
    return a[lateral] + (b[lateral] - a[lateral]) * clamp((at - a[axis]) / (b[axis] - a[axis]), 0, 1)
  }
  return points.at(-1)[lateral]
}

export function eastEdge(w) {
  const r = w.room,
    p = r.path
  if (!p || w.belt.bypass || r.pass?.kind === 'lift') return w.belt.gate
  const y = (w.cam.y - r.y0) * p.dir
  return Math.min(w.belt.gate, r.at + Math.max(118, edge(p, y + 32, 'y') + 69))
}

export function depthEdge(w) {
  const r = w.room,
    p = r.path
  if (!p || w.belt.bypass || r.pass?.kind === 'lift') return w.belt.rise
  return Math.min(w.belt.rise, Math.max(64, edge(p, w.cam.x - r.at + 96) + 27))
}

// A suggestion based on the ground left in front of the player. The steer
// can be cardinal or diagonal. Simulation never reads this for a human.
export function ahead(w) {
  const r = w.room,
    p = r.path
  if (!p) return r.pass ? { x: 0, y: r.pass.dir } : { x: 1, y: 0 }
  const x = Math.max(0, eastEdge(w) - w.cam.x)
  const y = Math.max(0, depthEdge(w) - (w.cam.y - r.y0) * p.dir)
  const lift = r.pass?.kind === 'lift'
  if (lift) return { x: x > 0.5 ? 1 : 0, y: 0 }
  const east = x > 0.5 && (x > 44 || y < 19)
  const depth = y > 0.5 && (y > 25 || x < 74)
  return { x: east || (!depth && x > 0.5) ? 1 : 0, y: depth ? p.dir : 0 }
}
