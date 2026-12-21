// Projections shared by the street renderer, the direction sign and the pause map.
import { ZOOM, clamp } from '../core/util.js'
import { ALLEYS } from '../data/night.js'
import { ahead } from '../sim/path.js'
import { distance } from '../sim/passage.js'
export const px = (x) => Math.round(x * ZOOM)
const cache = new WeakMap()

export function crossings(w) {
  if (cache.has(w.blocks)) return cache.get(w.blocks)
  const places = []
  for (const r of w.blocks) {
    const q = r.pass
    if (!r.path || (q && r.index !== q.first)) continue
    const last = q ? w.blocks[q.last] : r
    const start = px(r.at) + 124,
      end = px(last.end) + 124
    const spans = []
    // At the fork the masonry already in view must keep its texture
    // origin. The actual camera scroll still follows the chosen slope.
    const shared = w.belt?.edition >= 7 && r.index === ALLEYS[w.stage].at
    const group = { start, end, q, top: r.y0, dir: shared ? 1 : r.path.dir, spans }
    const fixed = q?.kind === 'lift' || q?.kind === 'signal'
    if (fixed) spans.push([start, end])
    else {
      for (let j = r.index; j <= last.index; j++) {
        const { at, path } = w.blocks[j]
        const pts = path.points
        for (let i = 1; i < pts.length; i++) {
          const p = pts[i - 1],
            b = pts[i]
          const dy = b.y - p.y
          if (dy < (q ? 34 : 30)) continue
          const centre = px(at + (p.x + b.x) / 2) + 205
          const width = q ? clamp(266 + dy * 1.15, 276, 373) : 191
          let l = Math.max(start, Math.round(centre - width / 2))
          let h = Math.min(end, Math.round(centre + width / 2))
          if (h - l < 154) l = Math.max(start, h - 154)
          const prior = spans.at(-1)
          if (prior && l - prior[1] < (q ? 46 : 60)) prior[1] = Math.max(prior[1], h)
          else spans.push([l, h])
        }
      }
    }
    if (q || spans.length) places.push(group)
  }
  cache.set(w.blocks, places)
  return places
}
// A compact chevron fixed to the outside edge. When the player already
// holds one component of a turn, show the other one by itself.
export function directionCue(w) {
  const p = w.player
  if (w.arena || p.dying || w.trans || !['go', 'fight'].includes(w.phase)) return null
  const open = w.phase === 'go' || w.belt.rushing
  const way = ahead(w)
  const x = p.inp?.x > 0 ? 0 : way.x
  const y = p.inp?.y === way.y ? 0 : way.y
  if (!x && !y) return null
  if (!open && (!y || !w.room.path || w.phaseT < 0.52)) return null
  if (open && w.phaseT < 0.25) return null
  return { x, y, open }
}

// The map and its progress fill share the same scale on both sides of
// a landing. For old vertical passages, different points can have the
// same x, so split the ink by full distance travelled, not by x.
export function routeMap(w, top, span) {
  const cur = distance(w)
  const last = w.blocks.at(-1)
  const low = Math.min(...w.blocks.map((b) => b.y0))
  const high = Math.max(...w.blocks.map((b) => b.y0))
  const across = (x) => Math.round(37 + (389 * x) / last.at)
  const height = (y) => Math.round(top + (span * (2 * y - low - high)) / Math.max(1, high - low))
  const points = []
  function point(r, x, y) {
    points.push({ x: across(x), y: height(y), dist: r.travel + x - r.at + Math.abs(y - r.y0) })
  }
  for (const r of w.blocks) {
    point(r, r.at, r.y0)
    if (r.path) for (const v of r.path.points.slice(1, -1)) point(r, r.at + v.x, r.y0 + r.path.dir * v.y)
  }
  const atX = across(w.cam.x),
    atY = height(w.cam.y)
  // Join the played and unplayed segments at the actual player's view.
  // It is possible to cut a corner inside an open terrace.
  const n = points.findIndex((p) => p.dist >= cur)
  const marker = { x: atX, y: atY, dist: cur }
  if (n > 0 && points[n].dist !== cur) points.splice(n, 0, marker)
  else if (n >= 0) points[n] = marker
  return { points, cur, marker, across }
}
