// A ghost a charm has lit (sim/loaded.js): lit from inside, on its toes, about to go. The other rims
// in the street are a colour with a dark line round it: a red wind-up, an elite's own. This one is
// the other way out, white next to the body and the charm's colour outside, with nothing dark in it.
import * as g from '../core/gfx.js'
import { ZOOM, clamp } from '../core/util.js'
import { LOAD_TIME, LOAD_LATE } from '../sim/loaded.js'

// line: the colour outside, and the light in the body; spark: the bits that come off it
const LIT = {
  fire: { line: '#ff7a1f', spark: ['#ffd27a', '#ff7a1f'] },
  thunder: { fill: 0.5, line: '#f2ff3a', spark: ['#ffffff', '#f2ff3a'] },
  soul: { line: '#2fc4ff', spark: ['#eaffff', '#2fc4ff'] },
  wind: { line: '#3fd86c', spark: ['#f0fff2', '#3fd86c'] },
}
const lit = (id) => LIT[id] || LIT.soul
// a body it sends off streaks in the charm's colour
export const sentColor = (fly) => fly.school && lit(fly.school).line

// 0..1..0: slow at first, then three times as fast over the last of it
function beat(e) {
  const left = e.loaded
  const age = LOAD_TIME - left
  const slow = Math.min(age, LOAD_TIME - LOAD_LATE)
  const fast = Math.max(0, LOAD_LATE - left)
  return { k: 0.5 - 0.5 * Math.cos((slow * 2.6 + fast * 8) * Math.PI * 2), late: left < LOAD_LATE }
}

export function drawLoaded(w, e, key, x, y, sc, draws) {
  const c = lit(e.loadC)
  const { k, late } = beat(e)
  const hot = k > 0.5
  // it strains one way and the other, faster at the end
  const sway = Math.round(Math.sin(w.time * (late ? 46 : 26) + e.seed * 6) * (late ? 2 : 1.4))
  const o = {
    flip: e.dir < 0 !== !!e.flip,
    scale: sc,
    ox: sway,
  }
  if (e.landT > 0) o.squash = 0.86
  const h = e.def.h * sc
  // light on the ground under it, so it is found in a crowd by its feet too
  g.ellipse(x, e.y + 1, 12 + 3 * k, 3 + k, c.line)
  // the colour outside, wider on the beat, and white next to the body
  const wide = hot ? 4 : 3
  for (const [dx, dy] of AROUND)
    g.spr(key, x, y, { ...o, ox: sway + dx * wide, oy: dy * wide, sil: c.line, flash: 0 })
  g.sprKeyline(key, x, y, '#ffffff', c.line, o)
  g.sprHue(key, x, y, e.def.hue || 0, o)
  // light added to the body, not laid over it: the lines of the drawing stay
  g.blend('lighter')
  g.spr(key, x, y, { ...o, sil: c.line, alpha: (0.42 + 0.36 * k) * (c.fill || 1) })
  g.blend('source-over')
  // it comes off the top of it in bits
  const n = late ? 5 : 3
  for (let i = 0; i < n; i++) {
    const t = (w.time * (late ? 2.4 : 1.5) + i / n + e.seed) % 1
    const px = x + Math.sin(i * 2.4 + e.seed * 9) * e.def.w * 0.8 + sway / ZOOM
    const py = y - h * 0.35 - t * h * 0.95
    const s = t < 0.55 ? 2 : 1
    g.rect(px, py, s, s, c.spark[(i + (draws >> 2)) % 2])
  }
}
const AROUND = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [-0.7, -0.7],
  [0.7, -0.7],
]

// the moment it lights, and the moment it goes
export function loadedFlash(f, k) {
  const c = lit(f.school)
  const y = f.y - f.z
  if (f.sent) {
    g.star(f.x, y, 26 * (1 - k * 0.5), 7 * (1 - k), 8, 0.2, c.line)
    if (k < 0.5) g.star(f.x, y, 17 * (1 - k), 5 * (1 - k), 4, 0.6, '#ffffff')
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + 0.4,
        r = 12 + 26 * k
      g.rect(f.x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, 2, 2, c.spark[i % 2])
    }
    return
  }
  // drawn in from round it
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.3,
      r = 34 * (1 - k) + 6
    g.line(
      f.x + Math.cos(a) * r,
      y + Math.sin(a) * r,
      f.x + Math.cos(a) * (r + 9 * (1 - k)),
      y + Math.sin(a) * (r + 9 * (1 - k)),
      i % 2 ? c.line : '#ffffff',
      1.5
    )
  }
}

// Left alone the light goes out of it: it is charcoal, and it falls to bits from the top down
const ASH = 0.46
const CHAR = '#2c2636'
const GRIT = ['#6d6379', '#3d3548', '#544b61']
// one ragged edge for all of them, a step to each column of pixels: it wanders like burnt paper
const EDGE = [3, 4, 7, 6, 9, 8, 5, 6, 3, 1, 2, 0, 3, 2, 5, 4, 6, 9, 7, 4, 2, 3, 1]
const COL = 2
export function drawAsh(w, e, key, x, y, sc) {
  const c = lit(e.loadC)
  const k = clamp(e.deathT / ASH, 0, 1)
  const h = e.def.h * sc
  // as wide as the drawing, not the body: a big one's arms reach well past it
  const f = g.frameOf(key)
  const half = f ? Math.ceil((f[2] * sc * ZOOM) / (f[6] || 1) / COL) : 0
  const from = Math.floor(e.seed * 50)
  const top = (i) => y - (h * 1.12 + 8) * (1 - k) + EDGE[(i + half + from) % EDGE.length] * Math.min(1, k * 4)
  if (k < 1) {
    const ctx = g.ctx,
      X = g.toScreenX(x)
    ctx.save()
    ctx.beginPath()
    for (let i = -half; i <= half; i++) ctx.rect(X + i * COL, g.toScreenY(top(i)), COL, 200)
    ctx.clip()
    // still hot for a moment, then black
    const hot = k < 0.12
    g.spr(key, x, y, {
      flip: e.dir < 0 !== !!e.flip,
      scale: sc,
      flash: hot ? 0.5 : 0.8,
      flashColor: hot ? c.line : CHAR,
    })
    // it is burning along the edge it goes down by
    ctx.restore()
    for (let i = 1 - half; i < half; i++) {
      if ((i + half + from) % 5 > 2) continue
      const px = x + i * COL
      if (Math.abs(px - x) < e.def.w * sc * (0.4 + 0.25 * k))
        g.rect(px, top(i), 2, 1, c.spark[(i + half) % 3 ? 1 : 0])
    }
  }
  // the bits: they drop off the edge to its feet and lie there while it fades
  const lie = clamp((0.72 - e.deathT) / 0.2, 0, 1)
  if (!lie) return
  g.alpha(lie)
  for (let i = 0; i < 16; i++) {
    const at = 0.05 + (i / 16) * 0.8
    const t = k - at
    if (t < 0) continue
    const px = x + Math.sin(i * 2.4 + e.seed * 9) * e.def.w * sc * 0.55
    const py = Math.min(y - ((i * 5) % 3), y - h * (1 - at) + 260 * t * t)
    g.rect(px, py, i % 3 ? 2 : 3, i % 4 ? 1 : 2, GRIT[i % 3])
  }
  g.alpha(1)
}
