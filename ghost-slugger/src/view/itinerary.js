import * as g from '../core/gfx.js'
import { W, clamp } from '../core/util.js'
import { distance } from '../sim/passage.js'

const INK = '#0b0818',
  PALE = '#fff8d2',
  AQUA = '#6ef4ef',
  GOLD = '#ffd25c',
  RED = '#ff5264',
  MUTED = '#8374a0'

// Mark the whole ascent (or descent) once, even when it contains
// several consecutive fights. Coordinates here are travelled distance.
export function markTurns(w, x, y, n, end) {
  for (const r of w.blocks) {
    const q = r.pass
    if (!q || q.first !== r.index) continue
    const a = r.travel,
      b = w.blocks[q.last + 1].travel
    const dx = x + Math.round((n * (a + b) * 0.5) / end)
    const dir = q.dir
    const col = w.belt.index > q.last ? PALE : w.belt.index >= q.first ? GOLD : '#a296f0'
    // A pixel chevron rises out of the line, below the room name.
    for (let i = -3; i <= 3; i++) {
      const v = y + (dir < 0 ? -1 : 3) - dir * Math.abs(i)
      g.rect(dx + i, v - 1, 1, 4, INK)
      g.rect(dx + i, v, 1, 2, col)
    }
  }
}

// Pause shows the district in world coordinates, before it is
// straightened into a single progress bar. Don't add a map screen.
export function drawItinerary(w, touch) {
  const end = w.blocks.at(-1),
    cur = distance(w)
  const base = touch ? 237 : 204
  const hb = touch ? 33 : 49
  const top = base + (touch ? 22 : 31),
    span = touch ? 5 : 10
  const across = (x) => Math.round(37 + (389 * x) / end.at)
  const bends = w.blocks.filter((r) => r.pass && r.pass.first === r.index)
  let lo = 0,
    hi = 0,
    h = 0
  for (const { pass: q } of bends) {
    h += q.dir
    lo = Math.min(lo, h)
    hi = Math.max(hi, h)
  }
  let x = across(0),
    y = top - Math.round((lo + hi) * span * 0.5)
  const begin = y
  const paths = []
  for (const r of bends) {
    const q = r.pass
    const bx = across(r.at),
      ny = y + span * q.dir
    paths.push([x, y, bx, y], [bx, y, bx, ny])
    x = bx
    y = ny
  }
  paths.push([x, y, across(end.at), y])
  g.rect(8, base, W - 16, hb, 'rgba(9,6,25,.94)')
  g.rect(8, base, W - 16, 1, '#45395e')
  const atX = across(w.cam.x)
  let atY = begin
  for (const r of bends) {
    const q = r.pass
    const f = clamp((cur - r.travel) / (w.blocks[q.last + 1].travel - r.travel), 0, 1)
    atY += Math.round(q.dir * span * f)
    const label = (q.dir < 0 ? '↑ ' : '↓ ') + q.title
    const font = touch ? 's' : 'm'
    const hw = g.measure(label, font) / 2 + 14
    const tx = clamp(across(r.at), hw, W - hw)
    g.text(label, tx, base + (touch ? 1 : 3), {
      f: font,
      c: w.room.pass?.first === q.first ? GOLD : cur >= r.travel ? AQUA : PALE,
      align: 'center',
    })
  }
  const leg = (a, b, c, d, col) => {
    g.rect(a - 1, Math.min(b, d) - 1, 3 + c - a, Math.abs(d - b) + 3, col)
  }
  for (const [a, b, c, d] of paths) {
    leg(a, b, c, d, MUTED)
    if (a > atX) continue
    if (c < atX || (c === atX && a !== c)) leg(a, b, c, d, AQUA)
    else if (a < c) leg(a, b, atX, b, AQUA)
    else leg(a, b, c, atY, AQUA)
  }
  g.rect(34, begin - 3, 7, 7, AQUA)
  g.rect(36, begin - 1, 3, 3, INK)
  g.text('BOSS', 433, y - (touch ? 4 : 6), { f: touch ? 's' : 'm', c: RED })
  g.rect(423, y - 3, 7, 7, RED)
  // Pixel baseball at the real camera position.
  g.rect(atX - 6, atY - 3, 13, 7, INK)
  g.rect(atX - 3, atY - 6, 7, 13, INK)
  for (let i = -4; i <= 4; i++) {
    const r = Math.round(Math.sqrt(18 - i * i))
    g.rect(atX - r, atY + i, 2 * r + 1, 1, PALE)
    if (i % 2 === 0)
      for (const s of [-1, 1]) g.rect(atX + s * Math.min(r, 2 + Math.abs(i) / 4), atY + i, 1, 1, RED)
  }
}
