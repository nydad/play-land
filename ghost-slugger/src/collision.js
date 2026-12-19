import { VIEW } from './scroll.js'
import { weaponShot } from './weapons.js'

const mint = '#5cfdec'
const shotTop = 292,
  shotBottom = 546
const point = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, t })
const inside = (v, lo, hi, closed) => (closed ? v >= lo && v <= hi : v > lo && v < hi)

// Intersect the two axis intervals, not just the bounding box of the path.
// A grazing touch counts only on faces accepted by the original hitbox.
export function segmentBox(a, b, left, top, right, bottom, closedX = false, closedY = closedX) {
  const dx = b.x - a.x,
    dy = b.y - a.y
  let enter = 0,
    exit = 1
  if (!dx) {
    if (!inside(a.x, left, right, closedX)) return null
  } else {
    const u = (left - a.x) / dx,
      v = (right - a.x) / dx
    enter = Math.max(enter, Math.min(u, v))
    exit = Math.min(exit, Math.max(u, v))
  }
  if (!dy) {
    if (!inside(a.y, top, bottom, closedY)) return null
  } else {
    const u = (top - a.y) / dy,
      v = (bottom - a.y) / dy
    enter = Math.max(enter, Math.min(u, v))
    exit = Math.min(exit, Math.max(u, v))
  }
  if (enter > exit) return null
  const hit = point(a, b, enter)
  if (enter === exit && (!inside(hit.x, left, right, closedX) || !inside(hit.y, top, bottom, closedY)))
    return null
  return { ...hit, exit }
}

function ellipse(a, b, target) {
  const x = a.x - target.x,
    y = (a.y - target.y) * 1.6
  const dx = b.x - a.x,
    dy = (b.y - a.y) * 1.6
  const c = x * x + y * y - 75 * 75
  if (c < 0) return point(a, b, 0)
  const d = dx * dx + dy * dy,
    v = x * dx + y * dy
  const determinant = v * v - d * c
  if (!d || determinant <= 0) return null
  const t = (-v - Math.sqrt(determinant)) / d
  return t >= 0 && t < 1 ? point(a, b, t) : null
}

function record(hits, hit, actor, counter = false) {
  if (hit) hits.push({ ...hit, actor, counter, gap: Math.hypot(actor.x - hit.x, actor.y - hit.y) })
}
function order(a, b) {
  return (
    a.t - b.t ||
    b.counter - a.counter ||
    a.gap - b.gap ||
    a.actor.y - b.actor.y ||
    a.actor.x - b.actor.x ||
    (a.actor.id ?? a.actor.type) - (b.actor.id ?? b.actor.type)
  )
}
const visible = (g, actor) => actor.x >= g.cam && actor.x <= g.cam + VIEW

// Called after clamping movement, before the thrown body's landing is resolved.
export function bodyHits(g, e, fromX, fromY) {
  const f = e.flying
  if (!f) return
  const start = { x: fromX, y: fromY }
  const hits = []
  for (const t of g.enemies) {
    if (!t.hp || t === e || t.entry || t.mode === 'grabbed' || f.hit.has(t) || !visible(g, t)) continue
    if (e.z >= t.z + t.h || t.z >= e.z + e.h) continue
    const hit = f.thrown
      ? segmentBox(start, e, t.x - 69, t.y - 43, t.x + 69, t.y + 43, true)
      : ellipse(start, e, t)
    record(hits, hit, t)
  }
  const dir = Math.sign(e.x - fromX) || f.dir
  for (const { actor } of hits.sort(order)) {
    if (!actor.hp) continue
    f.hit.add(actor)
    g.hit(f.p, actor, f.thrown ? 42 : 27, 2, dir, 'crash')
  }
}

function friendly(g, s, start, end) {
  const flame = s.kind === 'emberBall',
    fan = s.kind === 'spiritFan'
  const weapon = flame || fan
  const radius = weapon ? 41 : 45,
    depth = flame ? 37 : fan ? 27 : 43
  const hits = []
  for (const e of g.enemies) {
    if (!e.hp || e.z > 65 || (weapon && e.entry) || !visible(g, e) || s.hit.has(e)) continue
    record(hits, segmentBox(start, end, e.x - radius, e.y - depth, e.x + radius, e.y + depth, weapon), e)
  }
  for (const { actor, x, y } of hits.sort(order)) {
    if (!actor.hp || s.hit.has(actor)) continue
    s.x = x
    s.y = y
    s.hit.add(actor)
    if (weapon) weaponShot(g, s, actor)
    else g.hit(s.owner, actor, s.damage, s.kind === 'knife' ? 0 : 2, s.vx < 0 ? -1 : 1, 'shot')
    if (s.kind === 'knife' || fan || (flame && s.hit.size >= 3) || !g.shots.length) {
      s.life = 0
      return
    }
  }
  s.x = end.x
  s.y = end.y
}

function hostile(g, s, start, end) {
  if (!g.enemies.some((e) => e.hp)) {
    s.life = 0
    return
  }
  const hits = []
  for (const p of g.alive()) {
    if (p.z > 65 || !visible(g, p)) continue
    if (p.attack && p.attack.t < p.attack.duration * 0.64) {
      const left = p.x - (p.dir > 0 ? 30 : 129)
      record(hits, segmentBox(start, end, left, p.y - 41, left + 159, p.y + 41, false, true), p, true)
    }
    record(hits, segmentBox(start, end, p.x - 32, p.y - 28, p.x + 32, p.y + 28), p)
  }
  const hit = hits.sort(order)[0]
  s.x = hit?.x ?? end.x
  s.y = hit?.y ?? end.y
  if (!hit) return
  const p = hit.actor
  if (!hit.counter) {
    g.harm(p, s.damage, s.vx < 0 ? -1 : 1)
    s.life = 0
    return
  }
  const rx = s.source.x - s.x,
    ry = s.source.y - s.y
  const length = Math.hypot(rx, ry)
  s.owner = p
  s.kind = 'return'
  s.vx = length ? (695 * rx) / length : p.dir * 695
  s.vy = length ? (695 * ry) / length : 0
  s.life = 2
  s.damage = p.attack.returns++ === 0 ? 74 : 74 * 0.55
  g.gain(p, 15)
  g.reflects++
  g.loadBase(p, 4)
  p.attack.deflected = true
  const elixir = s.water && !s.water.taken
  if (elixir) {
    s.water.taken = true
    g.heal(p, 6, true)
    g.effect('ring', p.x, p.y - 50, 0.36, '#91f5c5', { r: 85 })
  }
  g.impact(s.x, s.y - 53, mint, true, p.dir)
  g.sound('reflect')
  if (p.attack.returns === 1 || elixir) g.text(p.x, p.y - 156, elixir ? '약수 회수!' : '반사!', mint, 23)
  g.addPoints(240)
}

export function updateProjectiles(g, dt) {
  for (const mark of g.marks) {
    mark.time -= dt
    if (mark.time > 0) continue
    for (const p of g.alive())
      if (Math.hypot(p.x - mark.x, (p.y - mark.y) * 1.6) < mark.r) g.harm(p, mark.damage, mark.dir, true)
    g.effect('pillar', mark.x, mark.y, 0.33, '#ff66a9', { r: mark.r })
    g.sound('thud')
    g.shake = 4
  }
  g.marks = g.marks.filter((m) => m.time > 0)
  const shots = g.shots
  for (const s of shots) {
    if (g.shots !== shots) break // defeating a boss clears even the shots we have not reached yet
    if (s.life <= 0) continue
    const time = Math.min(dt, s.life)
    s.life -= dt
    const to = { x: s.x + s.vx * time, y: s.y + s.vy * time }
    // Only the visible portion of the flight can touch a bat or a target.
    const start = segmentBox(s, to, g.cam, shotTop, g.cam + VIEW, shotBottom)
    if (!start) {
      s.life = 0
      continue
    }
    const end = start.exit === 1 ? to : point(s, to, start.exit)
    if (s.owner) friendly(g, s, start, end)
    else hostile(g, s, start, end)
  }
  g.shots = g.shots.filter(
    (s) => s.life > 0 && s.x > g.cam && s.x < g.cam + VIEW && s.y > shotTop && s.y < shotBottom
  )
}
