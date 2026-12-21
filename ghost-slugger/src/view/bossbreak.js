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
function largest(test, w, h) {
  const seen = new Uint8Array(w * h)
  let best = []
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || !test[i]) continue
    const comp = [],
      stack = [i]
    seen[i] = 1
    while (stack.length) {
      const j = stack.pop()
      comp.push(j)
      const x = j % w
      for (const k of [
        x > 0 ? j - 1 : -1,
        x < w - 1 ? j + 1 : -1,
        j - w,
        j + w,
        x > 0 ? j - w - 1 : -1,
        x < w - 1 ? j - w + 1 : -1,
        x > 0 ? j + w - 1 : -1,
        x < w - 1 ? j + w + 1 : -1,
      ])
        if (k >= 0 && k < w * h && !seen[k] && test[k]) {
          seen[k] = 1
          stack.push(k)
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
  for (let pass = 0; pass < 2; pass++) {
    const grow = test.slice()
    for (let i = 0; i < w * h; i++) {
      if (test[i] || !px[i * 4 + 3]) continue
      const x = i % w
      let n = 0
      for (const k of [i - 1, i + 1, i - w, i + w])
        if (k >= 0 && k < w * h && Math.abs((k % w) - x) <= 1 && test[k]) n++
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
  const near = (i, test) => {
    const x = i % w
    for (const k of [i - 1, i + 1, i - w, i + w, i - w - 1, i - w + 1, i + w - 1, i + w + 1])
      if (k >= 0 && k < w * h && Math.abs((k % w) - x) <= 1 && test(k)) return true
    return false
  }
  for (let pass = 0; pass < 5; pass++) {
    const was = m.slice()
    for (let i = 0; i < w * h; i++) if (!was[i] && px[i * 4 + 3] && near(i, (k) => was[k])) m[i] = 1
  }
  for (let pass = 0; pass < 4; pass++) {
    const was = m.slice()
    for (let i = 0; i < w * h; i++) if (was[i] && near(i, (k) => px[k * 4 + 3] && !was[k])) m[i] = 0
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
function build(e, key, level) {
  const id = e.type + '|' + key + '|' + level
  if (arts.has(id)) return arts.get(id)
  const f = g.frameOf(key)
  const sheet = g.img.sprites
  if (!f || !sheet || typeof document === 'undefined') return null
  const [sx, sy, w, h] = f
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const cx = c.getContext('2d')
  cx.drawImage(sheet, sx, sy, w, h, 0, 0, w, h)
  const d = cx.getImageData(0, 0, w, h)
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
  if (!s) seen.set(e, (s = { level, pieces: [], cue: null }))
  if (level <= s.level) return
  s.level = level
  const art = build(e, key, level)
  if (!art?.piece) return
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
    vx: -e.dir * (70 + 20 * level),
    flip: o.flip,
    scale: o.scale || 1,
    spin: -e.dir * 9,
  })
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

// The first counter of the fight: the thing to answer with flashes, no words.
function counterSpot(w, e) {
  const m = e.mv
  if (!m?.signature || m.punish || e.dead) return null
  switch (m.id) {
    case 'ram':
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
  drawPieces(w, s)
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
