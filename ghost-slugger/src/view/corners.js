// The same strip of city, kerb and side streets stays in view as the
// fight changes direction. All joins are placed once in world pixels.
// A flight of steps has side walls above the kerb and a walkable foot:
// the next horizontal street is visible *through* the opening.
import * as g from '../core/gfx.js'
import { W, H, VW, ZOOM, clamp } from '../core/util.js'
import { crossings, directionCue, px as dx } from './wayfinding.js'
import { ripples } from './passage.js'
import { repeats, flights } from './scenery.js'

const INK = '#100e22',
  GOLD = '#ffd156',
  AQUA = '#71efe6'
const STEP = { light: 6, pin: 7, moon: 8, lift: 9, cairn: 10, signal: 12 }
const mod = (a, n) => ((a % n) + n) % n
function bar(x, y, width, height, color) {
  g.ctx.fillStyle = color
  g.ctx.fillRect(x, y, width, height)
}

// Sample an unscaled strip and wrap in *both* axes. The painted side
// rails and their glow end `margin` px in and only appear on the edges
// above the pavement. The second repeat shows im, the rest spare.
function tile({ im, spare, margin }, x0, x1, y0, y1, offset, origin) {
  const ctx = g.ctx
  const row = repeats(x0, x1, im.width - 2 * margin, origin)
  for (let y = y0; y < y1;) {
    const sy = mod(y + offset, im.height),
      h = Math.min(im.height - sy, y1 - y)
    for (const { x, n, k, back, u } of row) {
      const src = k === 1 ? im : spare
      if (back) {
        ctx.save()
        ctx.translate(x + n, 0)
        ctx.scale(-1, 1)
        ctx.drawImage(src, margin + u, sy, n, h, 0, y, n, h)
        ctx.restore()
      } else ctx.drawImage(src, margin + u, sy, n, h, x, y, n, h)
    }
    if (sy === 0) bar(x0, y, x1 - x0, 2, 'rgba(6,10,27,.7)')
    y += h
  }
}
// One moon lies on the river, not one in every repeat. The rest of the
// water borrows a dark reach further down the plate, row by row with a
// ragged edge, so the patch breaks along the ripples.
let river = null
function openWater(im) {
  if (river?.of === im) return river.water
  const c = document.createElement('canvas')
  c.width = im.width
  c.height = im.height
  const x = c.getContext('2d')
  x.drawImage(im, 0, 0)
  for (let y = 306; y < 460; y++) {
    const inset = Math.max(0, 326 - y, y - 440) * 2
    const l = 172 + inset + mod(y * 37, 23),
      r = 368 - inset - mod(y * 53, 21)
    x.drawImage(im, l, y + 236, r - l, 1, l, y, r - l, 1)
  }
  river = { of: im, water: c }
  return c
}
function pillar(im, x, w, off, side, curb) {
  const sx = side > 0 ? im.width - 63 : 0
  for (let y = -10; y < curb;) {
    const sy = mod(y + off, im.height)
    const h = Math.min(im.height - sy, curb - y)
    g.ctx.drawImage(im, sx, sy, 63, h, x, y, w, h)
    y += h
  }
  bar(x, curb - 4, w, 4, INK)
  bar(x + 3, curb - 3, w - 6, 1, '#ae7647')
  bar(side > 0 ? x + w - 2 : x, 0, 2, curb, INK)
}

// A short turn climbs through the kerb rather than covering a tall
// rectangle of scenery. The joints share the floor scroll, and the two
// masonry lips flare into the foreground to read as a walkable incline.
function alley(w, skin, x, far, curb, offset, anchor) {
  const top = curb - 30
  const ctx = g.ctx
  const light = ['#f79354', '#da7bcf', '#51c6dd', '#e182ab', '#ecaf42', '#ce7569'][w.stage]
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(x + 34, top)
  ctx.lineTo(far - 34, top)
  ctx.lineTo(far, H + 7)
  ctx.lineTo(x, H + 7)
  ctx.closePath()
  ctx.clip()
  tile(skin, Math.max(x, -14), Math.min(W + 14, far), top, H + 7, offset, anchor)
  bar(x, top, far - x, H - top + 7, 'rgba(17,9,29,0.24)')
  for (let i = 0; i < 6; i++) bar(x, top + i * 5, far - x, 5, 'rgba(9,7,20,' + (0.62 - i * 0.1) + ')')
  for (let y = top + mod(-offset, 21); y < curb + 39; y += 21) {
    bar(x, y, far - x, 2, 'rgba(5,7,20,.48)')
    bar(x, y + 2, far - x, 1, 'rgba(188,152,144,.31)')
  }
  bar(x, top, far - x, 4, INK)
  bar(x, top + 2, far - x, 1, '#93704a')
  ctx.restore()
  for (let j = 0; j <= 32; j++) {
    const y = top + j * 5,
      gap = 34 - j
    for (const d of [-1, 1]) {
      const px = d < 0 ? x + gap : far - gap
      bar(px - 4, y, 8, 5, '#171125')
      bar(px - 2, y, 4, 5, j < 6 ? '#98694c' : '#594559')
      bar(px - 2 * d, y, 1, 5, '#977969')
      if (j % 4 === 1) bar(px - 2, y, 4, 2, light)
    }
  }
  for (const px of [x + 31, far - 31]) {
    bar(px - 6, top - 8, 12, 11, INK)
    bar(px - 4, top - 7, 8, 10, '#643e38')
    bar(px - 7, top - 10, 14, 4, INK)
    bar(px - 6, top - 10, 12, 1, light)
    bar(px - 2, top - 6, 4, 5, light)
    bar(px - 1, top - 6, 2, 4, '#ffecb9')
  }
}

// One continuous service lift. The cab floor travels with passengers,
// while the shaft and steel joists slide behind them.
function lift(w, x0, x1, curb, left, q, scroll) {
  const floor = g.img.steps11
  if (!floor) return
  const total = Math.max(1, dx(Math.abs(w.blocks[q.last].y1 - w.blocks[q.first].y0)))
  const rise = clamp(-scroll, 0, total)
  for (let x = x0; x < x1;) {
    const s = mod(x - left, floor.width),
      n = Math.min(floor.width - s, x1 - x)
    g.ctx.drawImage(floor, s, 0, n, Math.min(H - curb + 7, floor.height), x, curb, n, H - curb + 7)
    x += n
  }
  bar(x0, curb - 17, x1 - x0, 17, 'rgba(16,6,23,.53)')
  for (const h of [-16, -6, 0, H - curb - 9]) {
    bar(x0, curb + h, x1 - x0, 5, INK)
    bar(x0, curb + h + 1, x1 - x0, 2, '#906452')
  }
  for (let x = left; x < x1; x += 97) {
    if (x < x0 - 8) continue
    bar(x - 2, curb - 21, 7, 25, INK)
    bar(x, curb - 20, 3, 23, '#e1964d')
  }
  const cx = clamp(240, x0 + 41, x1 - 41)
  if (x1 - x0 > 88) {
    bar(cx - 27, 52, 54, 19, INK)
    bar(cx - 25, 54, 50, 15, '#411722')
    g.text(
      '↑ ' + String(1 + Math.floor((11 * rise) / total)).padStart(2, '0') + 'F',
      w.cam.x + cx / ZOOM,
      w.cam.y + 56 / ZOOM,
      { c: GOLD, f: 'm', align: 'center' }
    )
  }
}
export function drawCrossings(w, curb) {
  const d = dx(w.cam.x)
  const ctx = g.ctx
  const last = w.blocks.at(-1)
  const arena = last.kind === 'boss' ? dx(last.at) - 8 : Infinity
  for (const place of crossings(w)) {
    const { start, end, top, spans, q, dir } = place
    const left = start - d,
      right = end - d
    if (left > W + 12 || right < -12) continue
    const im = g.img['steps' + (STEP[q?.kind] ?? w.stage)]
    if (!im) continue
    const scroll = dx(w.cam.y - top)
    const offset = scroll + (dir < 0 ? 445 : 105)
    const x0 = Math.max(-12, left),
      x1 = Math.min(W + 12, right)
    // The pines lean further over the cairn trail than any other rail.
    const skin = {
      im,
      spare: q?.kind === 'moon' ? openWater(im) : im,
      margin: q?.kind === 'cairn' ? 134 : 110,
    }
    if (q) {
      tile(skin, x0, x1, curb, H + 7, offset, left)
      bar(x0, curb, x1 - x0, H - curb + 7, 'rgba(16,9,35,.19)')
      for (const x of [left, right - 6]) {
        if (x < -20 || x > W + 9) continue
        bar(x, curb, 6, H - curb + 7, INK)
        bar(x + 2, curb, 2, H - curb + 7, '#76595e')
        for (let y = curb + mod(-offset, 28); y < H + 8; y += 28) bar(x + 2, y, 2, 2, '#fcc385')
      }
    }
    for (const [a, b] of flights(spans, !!q, arena)) {
      const x = a - d,
        far = b - d
      if (x >= W + 12 || far <= -12) continue
      const sl = Math.max(-12, x),
        sr = Math.min(W + 12, far)
      const line = -10
      const trim = 47
      const moving = q?.kind === 'signal'
      const speed = moving ? Math.round(w.trial?.rail || 0) : 0
      const anchor = q ? left : x - 59
      if (!q) {
        alley(w, skin, x, far, curb, offset, anchor)
        continue
      }
      tile(skin, sl, sr, line, curb, offset, anchor)
      if (moving || q?.kind === 'lift') {
        for (let i = x + 122; i < far - 120; i += 270) {
          if (i < -22 || i > W + 12) continue
          bar(i, 0, 13, curb, INK)
          bar(i + 3, 0, 7, curb, '#654554')
          for (let y = mod(-offset + speed, 17); y < curb; y += 17) bar(i + 5, y, 3, 4, '#f6be79')
        }
      }
      const endY = curb
      ctx.save()
      ctx.beginPath()
      ctx.rect(sl, line, sr - sl, endY - line)
      ctx.clip()
      if (x > -72) pillar(im, x, trim, offset - speed, -1, curb)
      if (far < W + 72) pillar(im, far - trim, trim, offset - speed, 1, curb)
      // A bank of escalators has handrails between the flights. They stop
      // at the kerb so they never look like a barrier across the play area.
      // Anywhere else a strip of side wall would hang over open ground.
      if (q.kind === 'train') {
        const lanes = Math.max(1, Math.round((far - x) / 370))
        for (let i = 1; i < lanes; i++) {
          const mx = x + Math.round(((far - x) * i) / lanes)
          if (mx < -34 || mx > W + 34) continue
          pillar(im, mx - 24, 24, offset, 1, curb)
          pillar(im, mx, 24, offset, -1, curb)
        }
      }
      for (let j = 0; j < 9; j++)
        bar(sl, line + j * 16, sr - sl, 16, 'rgba(7,7,23,' + (0.57 - j * 0.055) + ')')
      ctx.restore()
    }
    if (!q) continue
    if (q.kind === 'lift') lift(w, x0, x1, curb, left, q, scroll)
    // An arch and its brass footing mark the beginning of each named
    // passage. They travel off screen with the actual corner.
    const ax = left + 84
    if (g.img.entries && ax > -84 && ax < W + 84) {
      const i = q.arch
      bar(ax - 77, curb - 3, 154, 4, INK)
      ctx.drawImage(
        g.img.entries,
        (i % 4) * 144,
        Math.floor(i / 4) * 118,
        144,
        118,
        ax - 72,
        curb - 118,
        144,
        118
      )
      bar(ax - 26, curb - 2, 52, 2, '#ad8164')
    }
  }
  if (w.room.pass?.kind === 'moon') ripples(w)
  if (w.room.pass?.kind === 'signal') {
    for (let i = 0; i < 22; i++) {
      const y = Math.floor((i * 43 + w.time * 212) % H)
      bar((i * 79) % W, y, 1, 6, 'rgba(153,220,255,.64)')
    }
    for (const x of [21, VW - 22])
      g.spr(w.trial?.brake > 0 ? 'tale:1' : 'tale:0', w.cam.x + x, w.floor[0] + 21, { scale: 0.76 })
  }
}

export function drawDirection(w, me) {
  const hint = directionCue(w)
  if (!hint) return
  const { x, y, open } = hint
  const k = Math.floor(w.time * 6) % 3
  // Leave a clear gap even for the long bat pose. The GO lettering never overlaps the batter.
  const xx = me && me.x1 > W - 65 ? 26 : W - 26
  const yy = y === 1 ? 215 : y === -1 ? 88 : 131
  const key = open ? GOLD : AQUA
  const len = open ? 9 : 6
  const norm = 1 / Math.hypot(x, y),
    u = x * norm,
    v = y * norm
  g.alpha(open ? 1 : 0.74)
  if (open) g.text('GO', xx, yy + (y === 1 ? -33 : 19), { f: 'l', c: key, align: 'center', ol: INK })
  for (let j = 0; j < 2; j++) {
    const ox = xx + u * ((j - 0.5) * len * 1.33 + 3),
      oy = yy + v * ((j - 0.5) * len * 1.33 + 3)
    const color = k === j ? '#fffbe0' : key
    for (const s of [-1, 1]) {
      const xe = ox - len * (u + s * v),
        ye = oy - len * (v - s * u)
      g.line(xe - 2, ye - 2, ox - 2, oy - 2, INK, open ? 7 : 6)
    }
    for (const s of [-1, 1]) {
      const xe = ox - len * (u + s * v),
        ye = oy - len * (v - s * u)
      g.line(xe, ye, ox, oy, color, open ? 3 : 2)
    }
  }
  g.alpha(1)
}
