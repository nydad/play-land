// The same strip of city, kerb and side streets stays in view as the
// fight changes direction. All joins are placed once in world pixels.
// A flight of steps has side walls above the kerb and a walkable foot:
// the next horizontal street is visible *through* the opening.
import * as g from '../core/gfx.js'
import { W, H, ZOOM, clamp } from '../core/util.js'
import { crossings, directionCue, px as dx } from './wayfinding.js'
import { ripples } from './passage.js'
import { repeats, flights, seam } from './scenery.js'

const INK = '#100e22',
  GOLD = '#ffd156',
  AQUA = '#71efe6'
const STEP = { light: 6, pin: 7, moon: 8, lift: 9, cairn: 10, signal: 12 }
const mod = (a, n) => ((a % n) + n) % n
function bar(x, y, width, height, color) {
  g.ctx.fillStyle = color
  g.ctx.fillRect(x, y, width, height)
}

// The strips that run on as they are: first column, period and how far one
// repeat overlaps the next. Water has no joints to hide a cut in, so there
// the two sides fade into each other.
const LOOP = {
  0: [132, 208, 60],
  2: [104, 260, 36],
  4: [104, 256, 36],
  5: [112, 227, 60],
  7: [112, 220, 60],
  8: [104, 259, 36, 8],
  9: [124, 227, 36],
  10: [112, 224, 60],
  12: [100, 280, 24],
}
// Clouds and pools of light that a cut would slice: these repeat back to
// front between two columns, each in the middle of a light or a cloud.
const TURN = { 1: [110, 394], 3: [160, 390], 6: [128, 376] }
const sheet = (width, height) => Object.assign(document.createElement('canvas'), { width, height })
function pixels(im) {
  const x = sheet(im.width, im.height).getContext('2d', { willReadFrequently: true })
  x.drawImage(im, 0, 0)
  return x.getImageData(0, 0, im.width, im.height)
}
const apart = (d, i, j) => (d[i] - d[j]) ** 2 + (d[i + 1] - d[j + 1]) ** 2 + (d[i + 2] - d[j + 2]) ** 2
// How much of the first picture is left d columns inside the cut.
const fade = (d, soft) => (soft ? clamp(d / (2 * soft) + 0.5, 0, 1) : +(d > 0))
function mix(out, k, data, i, j, u) {
  for (let c = 0; c < 4; c++) out[k + c] = data[i + c] * u + data[j + c] * (1 - u)
}
// One period of a strip. Its first columns carry on the previous repeat
// as far as the cut.
function loop({ data, width, height }, [first, period, lap, soft = 0]) {
  const at = (x, y) => (y * width + first + x) * 4
  const cut = seam(lap, height, (x, y) =>
    x < soft || x >= lap - soft ? 1e9 : apart(data, at(x, y), at(x + period, y))
  )
  const out = new ImageData(period, height)
  for (let y = 0; y < height; y++) {
    const row = y * period * 4
    out.data.set(data.subarray(at(0, y), at(period, y)), row)
    for (let x = 0; x < Math.min(lap, cut[y] + soft); x++)
      mix(out.data, row + x * 4, data, at(x + period, y), at(x, y), fade(cut[y] - x, soft))
  }
  const c = sheet(period, height)
  c.getContext('2d').putImageData(out, 0, 0)
  return c
}
// One moon lies on the river, not one in every repeat. The rest of the
// water borrows a dark reach further down the plate, faded in on all four
// sides where the two waters match.
const MOON = { x: 150, y: 300, w: 213, h: 194, down: 236 }
function openWater({ data, width, height }) {
  const { x: x0, y: y0, w, h, down } = MOON
  const out = new ImageData(new Uint8ClampedArray(data), width, height)
  const soft = 8
  const here = (x, y) => ((y0 + y) * width + x0 + x) * 4,
    below = (x, y) => here(x, y + down)
  const edge = (lap, rows, from, turn) =>
    seam(lap, rows, (n, m) => {
      if (n < soft || n >= lap - soft) return 1e9
      const [x, y] = turn ? [m, from + n] : [from + n, m]
      return apart(data, here(x, y), below(x, y))
    })
  const left = edge(32, h, 0),
    right = edge(24, h, w - 24),
    top = edge(44, w, 0, true),
    foot = edge(40, w, h - 40, true)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const inside = Math.min(x - left[y], w - 24 + right[y] - x, y - top[x], h - 40 + foot[x] - y)
      const u = fade(inside, soft)
      if (u) mix(out.data, here(x, y), data, below(x, y), here(x, y), u)
    }
  return out
}
// How a strip is laid: the repeat in view first, the rest spare. The
// painted side rails and their glow only appear above the pavement.
const skins = new WeakMap()
function skinOf(im, n) {
  let skin = skins.get(im)
  if (skin) return skin
  if (TURN[n]) {
    const [first, last] = TURN[n]
    skin = { im, spare: im, first, width: last - first, turn: true }
  } else {
    const plate = pixels(im),
      one = loop(plate, LOOP[n])
    const spare = n === 8 ? loop(openWater(plate), LOOP[n]) : one
    skin = { im: one, spare, first: 0, width: one.width, turn: false }
  }
  skins.set(im, skin)
  return skin
}
// Sample an unscaled strip and wrap in *both* axes.
function tile({ im, spare, first, width, turn }, x0, x1, y0, y1, offset, origin) {
  const ctx = g.ctx
  const row = repeats(x0, x1, width, origin, turn)
  for (let y = y0; y < y1;) {
    const sy = mod(y + offset, im.height),
      h = Math.min(im.height - sy, y1 - y)
    for (const { x, n, k, back, u } of row) {
      const src = k === 1 ? im : spare
      if (back) {
        ctx.save()
        ctx.translate(x + n, 0)
        ctx.scale(-1, 1)
        ctx.drawImage(src, first + u, sy, n, h, 0, y, n, h)
        ctx.restore()
      } else ctx.drawImage(src, first + u, sy, n, h, x, y, n, h)
    }
    if (sy === 0) bar(x0, y, x1 - x0, 2, 'rgba(6,10,27,.7)')
    y += h
  }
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

// The beaded edges of a passage, from y down.
function rails(left, right, top, offset) {
  for (const x of [left, right - 6]) {
    if (x < -20 || x > W + 9) continue
    bar(x, top, 6, H - top + 7, INK)
    bar(x + 2, top, 2, H - top + 7, '#76595e')
    for (let y = top + mod(-offset - top, 28); y < H + 8; y += 28) bar(x + 2, y, 2, 2, '#fcc385')
  }
}

// One continuous service lift. The cab floor travels with passengers,
// while the shaft and steel joists slide behind them.
function lift(w, x0, x1, curb, left, q, scroll) {
  const floor = g.img.steps11
  if (!floor) return
  const total = Math.max(1, dx(Math.abs(w.blocks[q.last].y1 - w.blocks[q.first].y0)))
  const rise = clamp(-scroll, 0, total)
  // The plate has a lamp at both ends. From its first joint on, two plates
  // share one.
  const joint = 48
  for (let x = x0; x < x1;) {
    const s = joint + mod(x - left, floor.width - joint),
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
  const cx = clamp(Math.round(g.colUnder(240)), x0 + 41, x1 - 41),
    cy = Math.round(g.rowUnder(52))
  if (x1 - x0 > 88) {
    bar(cx - 27, cy, 54, 19, INK)
    bar(cx - 25, cy + 2, 50, 15, '#411722')
    g.text(
      '↑ ' + String(1 + Math.floor((11 * rise) / total)).padStart(2, '0') + 'F',
      w.cam.x + cx / ZOOM,
      w.cam.y + (cy + 4) / ZOOM,
      { c: GOLD, f: 'm', align: 'center' }
    )
  }
}
export function drawCrossings(w, curb) {
  const d = dx(w.cam.x)
  const ctx = g.ctx
  const last = w.blocks.at(-1)
  const arena = last.kind === 'boss' ? dx(last.at) - 8 : Infinity
  let ahead = false
  for (const place of crossings(w)) {
    const { start, end, top, spans, q, dir } = place
    const left = start - d,
      right = end - d
    const n = STEP[q?.kind] ?? w.stage
    const im = g.img['steps' + n]
    if (!im) continue
    if (left > W + 12 || right < -12) {
      // The strips further on are cut ahead of time, one a frame, never
      // in a fight as they come into view.
      if (!ahead && !skins.has(im)) {
        skinOf(im, n)
        ahead = true
      }
      continue
    }
    const skin = skinOf(im, n)
    const scroll = dx(w.cam.y - top)
    const offset = scroll + (dir < 0 ? 445 : 105)
    const x0 = Math.max(-12, left),
      x1 = Math.min(W + 12, right)
    if (q) {
      tile(skin, x0, x1, curb, H + 7, offset, left)
      bar(x0, curb, x1 - x0, H - curb + 7, 'rgba(16,9,35,.19)')
      rails(left, right, curb, offset)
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
    if (q.kind === 'lift') {
      lift(w, x0, x1, curb, left, q, scroll)
      // The cab's own floor covers the edges. Its guide rails run up the shaft.
      rails(left, right, -10, offset)
    }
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
    for (const x of [g.leftOf(w, 21), g.rightOf(w, 22)])
      g.spr(w.trial?.brake > 0 ? 'tale:1' : 'tale:0', x, w.floor[0] + 21, { scale: 0.76 })
  }
}

// `aside`: the road's signs hold the right edge and point ahead already, so only a climb or a way
// down is left to say, on the other side
export function drawDirection(w, me, aside) {
  const hint = directionCue(w)
  if (!hint || (aside && !hint.y)) return
  const { x, y, open } = hint
  const k = Math.floor(w.time * 6) % 3
  // Leave a clear gap even for the long bat pose. The GO lettering never overlaps the batter.
  const yy = y === 1 ? 215 : y === -1 ? 88 : 131
  // (in from the edge a phone's controls lie over)
  const left = 26 + (yy + 12 > g.rim.ly ? g.rim.l : 0),
    right = W - 26 - (yy + 12 > g.rim.ry ? g.rim.r : 0)
  const xx = aside || (me && me.x1 > right - 39) ? left : right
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
