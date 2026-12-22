// What RAGE does to a boss you can see. At each threshold a piece of the
// sprite comes off (cut from its own frame, so no new art) and cracks run
// over what is left. The piece flies, lands and lies on the floor.
// The first time a boss offers its counter, the thing to hit flashes.
import * as g from '../core/gfx.js'
import { ZOOM } from '../core/util.js'

// cut: which pixels break off (frame space). crack: lines over what is left.
//   top  a slab off the top of a standing frame, on a slant (cap, hat, horn)
//   part the far half of the biggest patch of one colour (a club, a fan)
const GOLD = (h, s, v) => h > 32 && h < 58 && s > 0.45 && v > 0.5
const FAN = (h, s, v) => ((h > 200 && h < 300) || s < 0.08) && s < 0.3 && v > 0.62
const MANE = (h, s, v) => h > 160 && h < 200 && s > 0.35 && v > 0.25
const SPEC = {
  jangseung: [
    { cut: { top: 0.13, slant: 0.18 }, crack: { seed: 3, band: 0.62, edge: '#ff8a3d', core: '#2a0d06' } },
  ],
  dueok: [{ cut: { part: GOLD, min: 300 }, crack: { seed: 7, on: GOLD, edge: '#fff2a8', core: '#3a1606' } }],
  chasa: [
    { cut: { top: 0.11, slant: -0.12 }, crack: { seed: 11, band: 0.5, edge: '#7ffce6', core: '#0a0812' } },
  ],
  wolha: [{ cut: { part: FAN, min: 420 }, crack: { seed: 5, on: FAN, edge: '#ffcd53', core: '#3a1c4a' } }],
  bulgasari: [
    { cut: { top: 0.1, slant: 0.6 }, crack: { seed: 13, band: 0.8, edge: '#ffcf3f', core: '#2a0800' } },
  ],
  heukbeom: [
    { cut: { part: MANE, min: 200 }, crack: { seed: 17, on: GOLD, edge: '#ffffff', core: '#3a1a00' } },
    { crack: { seed: 23, band: 0.75, edge: '#ff3a5a', core: '#1a0408' } },
  ],
}
export const breakLevel = (e) => (SPEC[e.type] ? Math.min(SPEC[e.type].length, (e.phase || 1) - 1) : 0)

function hsv(r, gg, b) {
  const mx = Math.max(r, gg, b),
    d = mx - Math.min(r, gg, b)
  let h = 0
  if (d) {
    h = mx === r ? ((gg - b) / d) % 6 : mx === gg ? (b - r) / d + 2 : (r - gg) / d + 4
    h = (h * 60 + 360) % 360
  }
  return [h, mx ? d / mx : 0, mx / 255]
}
// a fixed wobble for a jagged edge, from the pixel's place alone
const jag = (a, b) => (((Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1) + 1) % 1
function rand(seed) {
  let s = seed * 9301 + 49297
  return () => (s = (s * 9301 + 49297) % 233280) / 233280
}
// any of the 8 pixels around i (none across a row's end) passes test
function touches(i, w, h, a, b) {
  const x = i % w,
    y = (i / w) | 0
  for (let dy = -1; dy <= 1; dy++) {
    const yy = y + dy
    if (yy < 0 || yy >= h) continue
    for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx
      if ((!dx && !dy) || xx < 0 || xx >= w) continue
      const k = yy * w + xx
      if (b ? b[k * 4 + 3] && !a[k] : a[k]) return true
    }
  }
  return false
}
function largest(test, w, h) {
  const seen = new Uint8Array(w * h),
    stack = new Int32Array(w * h)
  let best = []
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || !test[i]) continue
    const comp = []
    let top = 0
    stack[top++] = i
    seen[i] = 1
    while (top) {
      const j = stack[--top]
      comp.push(j)
      const x = j % w,
        y = (j / w) | 0
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy
        if (yy < 0 || yy >= h) continue
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx
          if ((!dx && !dy) || xx < 0 || xx >= w) continue
          const k = yy * w + xx
          if (!seen[k] && test[k]) {
            seen[k] = 1
            stack[top++] = k
          }
        }
      }
    }
    if (comp.length > best.length) best = comp
  }
  return best
}
// The pixels that break off this frame. Falls and get-ups keep a cut
// only when it follows a colour; a band off the top needs him upright.
function cutMask(spec, px, w, h, bb, upright) {
  const out = new Uint8Array(w * h)
  if (!spec) return out
  const H = bb.y1 - bb.y0 + 1
  if (spec.top) {
    if (!upright) return out
    // the head is the middle of the top rows; the break runs across it on a slant
    let sx = 0,
      n = 0
    for (let y = bb.y0; y < bb.y0 + H * 0.2; y++)
      for (let x = 0; x < w; x++)
        if (px[(y * w + x) * 4 + 3]) {
          sx += x
          n++
        }
    const mid = n ? sx / n : w / 2
    for (let y = bb.y0; y < bb.y0 + H * (spec.top + 0.08); y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x
        const edge = bb.y0 + H * spec.top + (jag(x, 1) - 0.5) * 5 + (x - mid) * spec.slant
        if (px[i * 4 + 3] && y < edge) out[i] = 1
      }
    return out
  }
  const colour = spec.part
  const test = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) {
    if (!px[i * 4 + 3]) continue
    if (colour(...hsv(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]))) test[i] = 1
  }
  // the dark grain inside a club or the ribs of a fan belong to it: close the gaps
  const grow = new Uint8Array(w * h)
  for (let pass = 0; pass < 2; pass++) {
    grow.set(test)
    for (let i = 0; i < w * h; i++) {
      if (test[i] || !px[i * 4 + 3]) continue
      const x = i % w
      const n =
        (x > 0 && test[i - 1] ? 1 : 0) +
        (x < w - 1 && test[i + 1] ? 1 : 0) +
        (i >= w && test[i - w] ? 1 : 0) +
        (i + w < w * h && test[i + w] ? 1 : 0)
      if (n >= 2) grow[i] = 1
    }
    test.set(grow)
  }
  const comp = largest(test, w, h)
  if (comp.length < spec.min) return out
  // the half of it farthest from the body's middle, with a ragged edge
  const cx = (bb.x0 + bb.x1) / 2,
    cy = (bb.y0 + bb.y1) / 2
  const d = comp.map((i) => Math.hypot((i % w) - cx, Math.floor(i / w) - cy))
  const med = [...d].sort((a, b) => a - b)[Math.floor(d.length * 0.52)]
  comp.forEach((i, k) => {
    if (d[k] > med + (jag(i % w, Math.floor(i / w)) - 0.5) * 5) out[i] = 1
  })
  return close(out, px, w, h)
}
// the outline and the grain of a piece go with it: grow it, then trim it back
// where it meets the body (the sprite's own edge stays with the piece)
function close(m, px, w, h) {
  const was = new Uint8Array(w * h)
  for (let pass = 0; pass < 5; pass++) {
    was.set(m)
    for (let i = 0; i < w * h; i++) if (!was[i] && px[i * 4 + 3] && touches(i, w, h, was)) m[i] = 1
  }
  for (let pass = 0; pass < 4; pass++) {
    was.set(m)
    for (let i = 0; i < w * h; i++) if (was[i] && touches(i, w, h, was, px)) m[i] = 0
  }
  return m
}
function crackLines(spec) {
  const r = rand(spec.seed)
  const lines = []
  for (let n = 0; n < 3; n++) {
    let x = 0.3 + r() * 0.4,
      y = r() * 0.12
    const pts = [[x, y]]
    for (let k = 0; k < 6; k++) {
      x += (r() - 0.5) * 0.16
      y += 0.05 + r() * 0.07
      pts.push([x, y])
      if (k === 2 && r() < 0.7)
        lines.push([
          [x, y],
          [x + (r() < 0.5 ? -1 : 1) * (0.1 + r() * 0.1), y + 0.08],
        ])
    }
    lines.push(pts)
  }
  return lines
}
const arts = new Map()
let scratch = null
function build(e, key, level) {
  const id = e.type + '|' + key + '|' + level
  if (arts.has(id)) return arts.get(id)
  const f = g.frameOf(key)
  const sheet = g.img.sprites
  if (!f || !sheet || typeof document === 'undefined') return null
  const [sx, sy, w, h] = f
  // pixels are read on a scratch canvas kept in memory (a GPU canvas stalls on getImageData)
  scratch ||= document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  scratch.canvas.width = w
  scratch.canvas.height = h
  scratch.drawImage(sheet, sx, sy, w, h, 0, 0, w, h)
  const d = scratch.getImageData(0, 0, w, h)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const cx = c.getContext('2d')
  const px = d.data
  const bb = { x0: w, y0: h, x1: 0, y1: 0 }
  for (let i = 0; i < w * h; i++)
    if (px[i * 4 + 3]) {
      const x = i % w,
        y = Math.floor(i / w)
      bb.x0 = Math.min(bb.x0, x)
      bb.x1 = Math.max(bb.x1, x)
      bb.y0 = Math.min(bb.y0, y)
      bb.y1 = Math.max(bb.y1, y)
    }
  const upright = e.def.sprite.includes(key) || !!e.def.play?.includes(key)
  const chip = new Uint8ClampedArray(px.length)
  let removed = 0,
    mx = 0,
    my = 0
  const specs = SPEC[e.type].slice(0, level)
  for (const spec of specs) {
    const cut = cutMask(spec.cut, px, w, h, bb, upright)
    for (let i = 0; i < w * h; i++)
      if (cut[i]) {
        // only the newest break flies off; older ones are already on the floor
        if (spec === specs[specs.length - 1]) {
          for (let k = 0; k < 4; k++) chip[i * 4 + k] = px[i * 4 + k]
          removed++
          mx += i % w
          my += Math.floor(i / w)
        }
        px[i * 4 + 3] = 0
      }
  }
  for (const spec of specs) {
    const cr = spec.crack
    const bw = bb.x1 - bb.x0,
      bh = bb.y1 - bb.y0
    for (const line of crackLines(cr)) {
      for (let k = 1; k < line.length; k++) {
        const [ax, ay] = line[k - 1],
          [bx, by] = line[k]
        if (cr.band && Math.min(ay, by) > cr.band) continue
        const steps = Math.ceil(Math.hypot((bx - ax) * bw, (by - ay) * bh)) + 1
        for (let s = 0; s <= steps; s++) {
          const x = Math.round(bb.x0 + (ax + ((bx - ax) * s) / steps) * bw),
            y = Math.round(bb.y0 + (ay + ((by - ay) * s) / steps) * bh)
          for (const [ox, col] of [
            [-1, cr.core],
            [0, cr.core],
            [1, cr.edge],
          ]) {
            const xx = x + ox
            if (xx < 0 || xx >= w || y < 0 || y >= h) continue
            const i = (y * w + xx) * 4
            if (!px[i + 3]) continue
            if (cr.on && !cr.on(...hsv(px[i], px[i + 1], px[i + 2]))) continue
            px[i] = parseInt(col.slice(1, 3), 16)
            px[i + 1] = parseInt(col.slice(3, 5), 16)
            px[i + 2] = parseInt(col.slice(5, 7), 16)
          }
        }
      }
    }
  }
  cx.putImageData(d, 0, 0)
  let piece = null
  if (removed > 8) {
    const pc = document.createElement('canvas')
    pc.width = w
    pc.height = h
    pc.getContext('2d').putImageData(new ImageData(chip, w, h), 0, 0)
    piece = { c: pc, cx: mx / removed, cy: my / removed }
  }
  const art = { c, piece, sil: new Map() }
  arts.set(id, art)
  return art
}
function silOf(art, color) {
  let s = art.sil.get(color)
  if (!s) {
    s = document.createElement('canvas')
    s.width = art.c.width
    s.height = art.c.height
    const x = s.getContext('2d')
    x.drawImage(art.c, 0, 0)
    x.globalCompositeOperation = 'source-in'
    x.fillStyle = color
    x.fillRect(0, 0, s.width, s.height)
    art.sil.set(color, s)
  }
  return s
}
// The current transform is the camera shake: everything here is relative to it.
function blit(img, key, x, y, o, dx = 0, dy = 0, alpha = o.alpha) {
  const [, , , , px, py, dens = 1] = g.frameOf(key)
  const sc = (o.scale || 1) * (ZOOM / dens)
  const c = g.ctx
  c.save()
  c.transform(
    (o.flip ? -1 : 1) * sc,
    0,
    0,
    sc * (o.squash || 1),
    g.toScreenX(x) + (o.ox || 0) + dx,
    g.toScreenY(y) + (o.oy || 0) + dy
  )
  if (alpha != null) c.globalAlpha = alpha
  c.drawImage(img, -px, -py)
  c.restore()
}

// view-only memory per boss: the pieces in flight or on the floor, the first counter
const seen = new WeakMap()
function noteBreak(w, e, key, level, x, y, o) {
  let s = seen.get(e)
  if (!s) seen.set(e, (s = { level, pieces: [], cue: null, todo: null }))
  if (level <= s.level) return
  // every level passed since the last frame drops its own piece
  for (let l = s.level + 1; l <= level; l++) {
    const art = build(e, key, l)
    if (!art?.piece) continue
    const [, , , , px, py, dens = 1] = g.frameOf(key)
    const sc = (o.scale || 1) / dens
    const side = o.flip ? -1 : 1
    s.pieces.push({
      art,
      key,
      t0: w.time,
      x: x + (art.piece.cx - px) * sc * side,
      y: e.y + 2,
      z: (py - art.piece.cy) * sc,
      vx: -e.dir * (70 + 20 * l),
      flip: o.flip,
      scale: o.scale || 1,
      spin: -e.dir * 9,
    })
  }
  s.level = level
}
// The broken frames are cut ahead of time, one a frame from the boss's first
// appearance, so RAGE never stops to cut them on the spot.
function prebuild(e, s) {
  if (!s.todo) {
    const keys = new Set([
      ...e.def.sprite,
      ...(e.def.play || []),
      ...(e.def.fall || []),
      ...(e.def.hit || []),
    ])
    s.todo = []
    for (let l = Math.max(1, s.level); l <= SPEC[e.type].length; l++)
      for (const k of keys) if (typeof k === 'string' && g.frameOf(k)) s.todo.push([k, l])
    s.todo.reverse()
  }
  if (s.todo.length) build(e, ...s.todo.pop())
}
const FALL = 520
function drawPieces(w, s) {
  for (const p of s.pieces) {
    const t = w.time - p.t0
    if (t > 9) continue
    // up, over and down onto the floor; then it lies there
    const vz = 160
    const land = (vz + Math.sqrt(vz * vz + 2 * FALL * p.z)) / FALL
    const k = Math.min(t, land)
    const x = p.x + p.vx * k
    const z = Math.max(0, p.z + vz * k - 0.5 * FALL * k * k)
    const rot = p.spin * k
    const [, , , , , , dens = 1] = g.frameOf(p.key)
    const sc = (p.scale * ZOOM) / dens
    const c = g.ctx
    c.save()
    c.translate(g.toScreenX(x), g.toScreenY(p.y - z))
    c.rotate(t >= land ? Math.round(rot / (Math.PI / 2)) * (Math.PI / 2) : rot)
    c.scale((p.flip ? -1 : 1) * sc, sc)
    if (t > 8) c.globalAlpha = 9 - t
    c.drawImage(p.art.piece.c, -p.art.piece.cx, -p.art.piece.cy)
    c.restore()
  }
}

// The gate a boss is lured into stands a step inside its target, clear of the
// screen's edge. When he runs through it, it comes down in pieces: every
// pixel goes with the nearest of these points.
export const GATE = { key: 'folk:12', scale: 1.03 }
export const gateX = (w, a) => a.x + (a.x < w.midX ? 8 : -8)
const SHARDS = [
  [0.17, 0.2],
  [0.46, 0.13],
  [0.8, 0.2],
  [0.27, 0.47],
  [0.68, 0.45],
  [0.2, 0.84],
  [0.82, 0.8],
]
let shards = null
function cutGate() {
  const f = g.frameOf(GATE.key)
  if (shards || !f || !g.img.sprites) return shards
  const [sx, sy, w, h, px, py, dens = 1] = f
  scratch ||= document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  scratch.canvas.width = w
  scratch.canvas.height = h
  scratch.drawImage(g.img.sprites, sx, sy, w, h, 0, 0, w, h)
  const { data } = scratch.getImageData(0, 0, w, h)
  const parts = SHARDS.map(([u, v]) => ({ d: new ImageData(w, h), cx: u * w, cy: v * h }))
  for (let i = 0; i < w * h; i++) {
    if (!data[i * 4 + 3]) continue
    const x = i % w,
      y = (i / w) | 0
    const off = parts.map(
      (p, k) => Math.hypot(x - p.cx, y - p.cy) + jag((x / 5) | 0, ((y / 5) | 0) + k * 31) * 12
    )
    parts[off.indexOf(Math.min(...off))].d.data.set(data.subarray(i * 4, i * 4 + 4), i * 4)
  }
  const sc = GATE.scale / dens
  shards = parts.map(({ d, cx, cy }) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    c.getContext('2d').putImageData(d, 0, 0)
    return { c, cx, cy, x: (cx - px) * sc, z: (py - cy) * sc, sc: sc * ZOOM }
  })
  return shards
}
const LIE = 2.2
function drawWreck(w, e, s) {
  const a = e.mv?.target
  if (a?.kind === 'post' && !a.broken) {
    cutGate()
    s.gate = a
  }
  if (s.gate?.broken) {
    s.wreck = { t0: w.time, x: gateX(w, s.gate), y: s.gate.y, in: s.gate.x < w.midX ? 1 : -1 }
    s.gate = null
  }
  const k = s.wreck
  if (!k || !shards) return
  const t = w.time - k.t0
  if (t > LIE) return void (s.wreck = null)
  // it blinks out once it has lain there
  if (t > LIE - 0.5 && Math.floor(t * 20) % 2) return
  const c = g.ctx
  for (const [i, p] of shards.entries()) {
    // the roof comes down over him, the posts topple where they stood
    const vz = 30 + p.z * 0.45,
      vx = p.x * 1.8 + k.in * (30 + p.z * 0.5)
    const land = (vz + Math.sqrt(vz * vz + 2 * FALL * p.z)) / FALL,
      u = Math.min(t, land)
    const spin = (i % 2 ? -1 : 1) * (5 + (i % 3) * 2) * u
    c.save()
    c.translate(
      g.toScreenX(k.x + p.x + vx * u),
      g.toScreenY(k.y - 4 + (i % 4) * 4 - Math.max(0, p.z + vz * u - 0.5 * FALL * u * u))
    )
    c.rotate(t >= land ? Math.round(spin / (Math.PI / 2)) * (Math.PI / 2) + 0.2 * ((i % 3) - 1) : spin)
    c.scale(p.sc, p.sc)
    c.drawImage(p.c, -p.cx, -p.cy)
    c.restore()
  }
}

// The first counter of the fight: the thing to answer with flashes, no words.
function counterSpot(w, e) {
  const m = e.mv
  if (!m?.signature || m.punish || e.dead) return null
  switch (m.id) {
    case 'ram':
      // in the open doorway: the roof is too high up to point at
      return m.target && !m.target.broken ? { x: gateX(w, m.target), y: m.target.y, h: 12 } : null
    case 'hunt':
      return m.target && !m.target.broken ? { x: m.target.x, y: m.target.y, h: 60 } : null
    case 'battery': {
      const b = w.shots.find((s) => s.backfire && !s.gone && s.owner === 'e' && s.from === e)
      return b ? { x: b.x, y: b.y, h: b.z } : null
    }
    case 'warrant':
      return m.latest ? { x: e.x, y: e.y, h: 4 } : null
    case 'moon': {
      const s = w.shots.find((o) => o.petal && !o.gone && o.owner === 'e')
      return s ? { x: s.x, y: s.y, h: s.z } : m.safe != null ? { x: w.player.x, y: m.safe, h: 4 } : null
    }
    case 'magnet':
      return m.core?.landed && !m.core.gone ? { x: m.core.x, y: m.core.y, h: 6 } : null
  }
  return null
}
// the arrow is up: whatever it points at needs no mark of its own
export const cueing = (e) => seen.get(e)?.cue?.t0 != null
function counterCue(w, e, s) {
  if (s.cue === undefined) return
  if (!s.cue) {
    if (!e.mv?.signature) return
    s.cue = { mv: e.mv, t0: null }
  }
  const at = e.mv === s.cue.mv && counterSpot(w, e)
  if (at && s.cue.t0 == null) s.cue.t0 = w.time
  // shown once; a counter that never came up waits for the next one
  if (e.mv !== s.cue.mv || (s.cue.t0 != null && w.time - s.cue.t0 > 3)) {
    s.cue = s.cue.t0 == null ? null : undefined
    return
  }
  if (!at) return
  const t = w.time - s.cue.t0
  const blink = Math.floor(t * 10) % 2
  const top = at.y - at.h - 16 - Math.abs(Math.sin(t * 9)) * 5
  const r = 12 + ((t * 30) % 14)
  g.alpha(0.85)
  g.oval(at.x, at.y, r, r * 0.45, blink ? '#fff6e0' : '#ffd441')
  g.alpha(1)
  // a down arrow over it, in the opening's star colours
  for (let i = 0; i < 2; i++) {
    const yy = top + i * 6
    g.line(at.x - 6, yy - 5, at.x, yy, '#05040e', 4)
    g.line(at.x + 6, yy - 5, at.x, yy, '#05040e', 4)
    g.line(at.x - 5, yy - 4, at.x, yy, blink ? '#ffd441' : '#fff6e0', 2)
    g.line(at.x + 5, yy - 4, at.x, yy, blink ? '#ffd441' : '#fff6e0', 2)
  }
  if (t < 0.3) g.star(at.x, top - 10, 12 - t * 20, 3, 4, 0, '#ffffff')
}

// Countered, it stays down longer (sim/boss.js READ_HOLD): stars over it until it gets up.
function dizzy(w, e) {
  if (e.st !== 'stagger' || !e.opening?.cue || e.dead || e.t < 0.46) return
  const h = 26 * (e.scale || 1)
  for (let i = 0; i < 3; i++) {
    const a = w.time * 5 + (i * Math.PI * 2) / 3
    const x = e.x + Math.cos(a) * 24,
      y = e.y - h + Math.sin(a) * 6
    g.star(x, y, 8, 3.5, 4, a, '#05040e')
    g.star(x, y, 6, 2.4, 4, a, i ? '#ffd441' : '#fff6e0')
  }
}

// Hooks for view/world.js drawEnemy. The body (broken or whole), the pieces
// on the floor under it and the cues over it are all drawn here.
export function bossSprite(w, e, key, x, y, o, hue) {
  const level = breakLevel(e)
  noteBreak(w, e, key, level, x, y, o)
  const s = seen.get(e)
  if (SPEC[e.type]) prebuild(e, s)
  drawPieces(w, s)
  drawWreck(w, e, s)
  const art = level && build(e, key, level)
  if (art) {
    blit(art.c, key, x, y, o)
    if (o.flash) blit(silOf(art, o.flashColor || '#ffffff'), key, x, y, o, 0, 0, (o.alpha ?? 1) * o.flash)
  } else g.sprHue(key, x, y, hue, o)
  if (s.cue === null || s.cue) counterCue(w, e, s)
  dizzy(w, e)
  return true
}
export function bossKeyline(e, key, x, y, rim, ink, o) {
  const level = breakLevel(e)
  const art = level && build(e, key, level)
  if (!art) return false
  for (const [dx, dy] of [
    [-2, 0],
    [2, 0],
    [0, -2],
    [-1, -1],
    [1, -1],
  ])
    blit(silOf(art, ink), key, x, y, o, dx, dy)
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ])
    blit(silOf(art, rim), key, x, y, o, dx, dy)
  return true
}
