import { drawCrossings } from './corners.js'
import { STREET_Y } from '../sim/passage.js'
import { drawTurn } from './passage.js'
// Two independent strips run for the entire length of the district. A
// horizon join or change in floor material has an absolute coordinate.
// Even the boss vista rolls in from the right without moving an actor.
import * as g from '../core/gfx.js'
import { H, W, ZOOM, clamp } from '../core/util.js'
import { FLOOR } from '../data/stages.js'
import { district } from '../data/districts.js'

const SKY = 19,
  CURB = 145,
  PARALLAX = 0.63
export const LIGHT = ['#ffad46', '#ff59c5', '#6be5e9', '#ffa6ca', '#ffd750', '#ff6545']
const DARK = ['#452036', '#221442', '#123044', '#4c263d', '#283354', '#421930']
// A look down the actual road before a district, then back at the
// boss arena as the points add up. No actor or simulation required.
export function panorama(stage, finale, frame = 0) {
  const row = finale ? 2 : [0, 0, 1, 0, 1, 0][stage]
  const floor = district(stage, finale ? Infinity : 0).ground
  const vista = g.img['vista' + stage],
    road = g.img['road' + (floor >> 2)]
  if (!vista || !road) return false
  const x = Math.round(Math.min(120, frame * 0.38))
  if (finale) {
    g.ctx.drawImage(vista, 0, 300, 600, 150, 0, 0, W, 154)
    g.ctx.drawImage(road, 0, (floor % 4) * 128, 512, 128, 0, 154, W, H - 154)
  } else {
    g.ctx.drawImage(vista, x, row * 150, 480, 150, 0, 16, W, 150)
    g.ctx.drawImage(road, x % 32, (floor % 4) * 128, 480, 36, 0, 166, W, 36)
  }
  return true
}

const cache = new WeakMap()
const px = (x, y, w, h, c) => {
  const ctx = g.ctx
  ctx.fillStyle = c
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}
function layout(w) {
  if (cache.has(w)) return cache.get(w)
  const panels = [],
    floors = []
  const at = (x) => Math.round(x * ZOOM * PARALLAX)
  const end = at(w.blocks.at(-1).at)
  const spans = w.blocks
    .filter((b) => w.belt.winding || !b.pass)
    .map((b) => ({
      ...district(w.stage, b.index, b.kind === 'boss'),
      at: b.at,
      base: b.plate,
    }))
  for (let i = 0; i < spans.length; i++) {
    const a = spans[i]
    if (i === 0 || a.ground !== spans[i - 1].ground)
      floors.push({ n: a.ground, x: i ? Math.round(a.at * ZOOM) + 146 : -12 })
  }
  let i = 0
  const join = (j) => (j === 0 ? -12 : j === spans.length - 1 ? end - 5 : at(spans[j].at) + 106)
  while (i < spans.length - 1) {
    const a = spans[i],
      x = join(i)
    while (i < spans.length - 1 && spans[i].plate === a.plate) i++
    const width = join(i) - x
    const n = Math.max(1, Math.round(width / 620))
    for (let j = 0; j < n; j++) {
      const start = Math.floor((width * j) / n)
      panels.push({ ...a, x: x + start, width: Math.floor((width * (j + 1)) / n) - start, alt: j % 2 })
    }
  }
  panels.push({ ...spans.at(-1), x: end - 5, width: W + 16, boss: true })
  const plan = { panels, floors }
  cache.set(w, plan)
  return plan
}
function drawFloor(w, floors, d) {
  const ctx = g.ctx
  for (let i = 0; i < floors.length; i++) {
    const { x, n } = floors[i]
    const start = x - d
    const end = (floors[i + 1]?.x ?? Infinity) - d
    if (start > W + 10 || end < -10) continue
    const im = g.img['road' + (n >> 2)]
    if (!im) {
      const alt = g.img[w.plate]
      if (alt) ctx.drawImage(alt, 0, alt.height - 105, alt.width, 105, 0, CURB, W, H - CURB)
      continue
    }
    const tw = 512,
      sy = (n % 4) * 128
    const left = Math.max(start, -12),
      right = Math.min(end, W + 12)
    for (let t = left; t < right;) {
      const src = (t - start) % tw,
        sw = Math.min(tw - src, right - t)
      if (w.belt.winding) {
        const scroll = Math.round((w.cam.y - STREET_Y) * ZOOM)
        for (let y = CURB; y < H + 8;) {
          const v = (((y - CURB + scroll) % 128) + 128) % 128
          const n = Math.min(128 - v, H + 8 - y)
          ctx.drawImage(im, src, sy + v, sw, n, t, y, sw, n)
          y += n
        }
      } else ctx.drawImage(im, src, sy, sw, 128, t, CURB, sw, H - CURB + 4)
      t += sw
    }
    if (i && start >= -7) {
      px(start - 5, CURB, 10, H - CURB + 7, '#100d20')
      px(start - 3, CURB, 5, H - CURB + 7, '#45405a')
      for (let j = 0; j < 7; j++) px(start - 2, CURB + 7 + j * 20, 2, 2, '#adaaae')
    }
  }
  px(-10, CURB, W + 20, H - CURB + 6, 'rgba(12,8,36,0.18)')
}
function column(w, x, i) {
  const st = w.stage
  const mid = DARK[st],
    light = LIGHT[st]
  const steel = st === 2 || st === 4
  const ink = '#0b0a19',
    width = steel ? 19 : 15
  const X = x - Math.floor(width / 2)
  px(X, 0, width, CURB + 1, ink)
  px(X + 2, 0, width - 4, CURB, mid)
  px(X + 3, 0, 1, CURB, steel ? '#657483' : '#864536')
  px(X + width - 5, 0, 3, CURB, ink)
  if (steel) {
    for (let j = 23; j < 137; j += 22) {
      for (let n = 0; n < 12; n++) px(X + 3 + n, j + n * (i % 2 ? 1 : -1), 2, 4, '#57637a')
      px(X + 1, j, 17, 3, ink)
      px(X + 2, j + 1, 2, 1, '#c3c9cc')
    }
    const lamp = Math.sin(w.time * 4.7 + i) > 0 ? '#ed4246' : '#6b2422'
    px(x - 5, 56, 11, 20, ink)
    px(x - 3, 58, 7, 11, st === 4 ? lamp : light)
    px(x - 1, 58, 2, 9, '#fffab6')
  } else if (st === 1) {
    px(x - 3, 24, 5, 116, '#452970')
    for (let j = 0; j < 9; j++) {
      const hot = (j + Math.floor(w.time * 9)) % 3
      px(x - 2, j * 11 + 37, 5, 7, hot === 0 ? '#f7f0ce' : hot === 1 ? light : '#318ace')
    }
  } else {
    for (const y of [34, 80, 124, 140]) {
      px(x - 9, y, 19, 5, ink)
      px(x - 8, y + 1, 17, 1, '#ac6444')
    }
    if (st === 5) {
      // Prayer streamers on the mountain gates.
      for (let j = 0; j < 55; j++) {
        const start = x - 5 + Math.round(Math.sin(j * 0.115 - w.time * 3 + i) * (j / 14))
        px(start, 39 + j, 11, 1, j % 9 < 2 ? '#7c132c' : '#c3282e')
        px(start + 2, 39 + j, 1, 1, '#ff9534')
      }
    } else {
      const X = w.cam.x + x / ZOOM
      const y = w.cam.y + (86 + Math.sin(i * 3 + w.time * 1.2) * 2) / ZOOM
      g.ellipse(X, y, 9, 13, ink)
      g.ellipse(X, y, 8, 12, mid)
      g.ellipse(X, y - 1, 6, 10, light)
      g.ellipse(X - 1, y - 3, 3, 7, '#ffecb8')
      for (let j = -2; j <= 2; j++) g.rect(X - 7, y + j * 4, 14, 0.6, mid)
      g.rect(X - 6, y - 14, 12, 3, ink)
      g.rect(X - 5, y + 11, 10, 3, ink)
      g.rect(X - 1, y + 14, 2, 6, light)
    }
  }
  px(X - 3, CURB - 5, width + 6, 6, ink)
  px(X - 2, CURB - 4, width + 4, 1, '#856777')
}
function movingTrain(w, im, x, width) {
  const ctx = g.ctx
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, SKY, width, CURB - SKY)
  ctx.clip()
  const k = Math.round(w.time * 184) % 575
  for (let j = -k; j < width; j += 575) {
    ctx.drawImage(im, 0, 0, 600, 150, x + j, SKY, 575, CURB - SKY)
    px(x + j - 4, 64, 8, 79, '#060f1e')
  }
  ctx.restore()
}
function spinningFans(w, x, width) {
  // A separate hub and five blades on each of the intake shafts.
  const h = CURB - SKY,
    t = w.time
  for (const j of [0.18, 0.5, 0.818]) {
    const cx = x + j * width,
      cy = SKY + 0.478 * h,
      r = Math.min(0.088 * width, h * 0.319)
    if (cx < -r || cx > W + r) continue
    const ex = w.cam.x + cx / ZOOM,
      ey = w.cam.y + cy / ZOOM
    g.ellipse(ex, ey, r / ZOOM, r / ZOOM, '#7c381c')
    for (let k = 0; k < 5; k++) {
      const angle = t * 1.65 + k * Math.PI * 0.4
      for (let m = 3; m < r; m += 1.6) {
        const a = angle + (m / r) * 0.36
        const b = m * 0.22
        const ox = cx + Math.cos(a) * m,
          oy = cy + Math.sin(a) * m
        px(ox - b, oy - b, b * 2 + 1, b * 2 + 1, '#131526')
        px(ox - b, oy - b, 1.5, 1.5, '#4a4560')
      }
    }
    g.ellipse(ex, ey, 7, 7, '#0b0c19')
    g.ellipse(ex, ey, 6, 6, '#445574')
    g.ellipse(ex - 1, ey - 1, 3, 3, '#8597ac')
    px(cx - 2, cy - 1, 4, 4, '#1b2241')
  }
}
function landmark(w, b, x) {
  const ctx = g.ctx,
    st = w.stage,
    plate = b.plate
  const wide = typeof plate === 'number' && g.img['vista' + st]
  const im = wide || g.img[typeof plate === 'number' ? b.base : plate]
  if (!im) return
  const width = b.width
  if (wide) {
    if (st === 2 && plate === 0) movingTrain(w, im, x, width)
    else {
      const crop = b.alt ? 44 : 0
      const source = clamp(Math.round(width * 1.28), 325, 600 - crop * 2)
      ctx.drawImage(im, (600 - source) >> 1, plate * 150, source, 150, x, SKY, width, CURB - SKY)
      if (st === 4 && plate === 1 && !crop && source === 600) spinningFans(w, x, width)
    }
  } else {
    const y = Math.round(((FLOOR[typeof plate === 'number' ? b.base : plate] || 182) * im.height) / H)
    const srcWidth = Math.min(im.width - b.alt * 90, Math.round(width * 1.36))
    const height = Math.min(y, Math.round(((CURB - SKY) * srcWidth) / width) + 42)
    ctx.drawImage(
      im,
      Math.round((im.width - srcWidth) / 2),
      y - height,
      srcWidth,
      height,
      x,
      SKY,
      width,
      CURB - SKY
    )
  }
  // Preserve saturated highlights above the actors. Keep the silhouettes
  // distinct at the bottom of the mural where a crowd actually stands.
  px(x, SKY, width, CURB - SKY, st === 1 || st === 3 ? 'rgba(13,6,33,0.23)' : 'rgba(9,6,30,0.13)')
  for (let i = 0; i < 5; i++) px(x, CURB - 10 - i * 10, width, 10, 'rgba(10,8,28,' + (0.26 - i * 0.05) + ')')
}
function ambience(w, d) {
  const t = w.time,
    st = w.stage
  const mod = (x, n) => ((Math.floor(x) % n) + n) % n
  if (st === 0) {
    // Ash from the forge and cooking smoke.
    for (let i = 0; i < 11; i++) {
      const y = mod(i * 5.7 + t * (12 + (i % 3)), 78)
      const x = mod(i * 81 + Math.sin(t + i) * 8 - d * 0.88, W)
      px(x, CURB - y, i % 3 ? 1 : 2, 2, y > 48 ? '#bb6142' : '#ffb153')
    }
  } else if (st === 1) {
    for (let i = 0; i < 19; i++) {
      const k = mod(i * 13 + t * 19, 144)
      const x = mod(i * 117 + Math.sin(t * 4 + i) * 5 - d * 0.8, W)
      if (k < 122) px(x, 24 + k, 2, Math.sin(t * 6 + i) > 0 ? 3 : 1, ['#ffc74a', '#ff64cb', '#5ef0ff'][i % 3])
    }
  } else if (st === 2) {
    if (w.belt.index >= 12 && !w.arena) {
      for (let i = 0; i < 58; i++) {
        const x = mod(i * 73 - t * 73 - d * 0.83, W + 14)
        const y = mod(i * 121 + t * 246, 165)
        for (let j = 0; j < 3; j++) px(x - j, y + 3 * j, 1, 3, 'rgba(180,226,255,0.48)')
      }
    }
  } else if (st === 3) {
    for (let i = 0; i < 30; i++) {
      const k = mod(i * 109 + (12 + (i % 6) * 3) * t, 185)
      const x = mod(i * 37 - 13 * t - d * (0.55 + (i % 4) / 10) + Math.sin(k * 0.063 + i) * 17, W)
      if (i % 4 === 2) {
        const h = 50 + mod(i * 67, 84) + Math.sin(i + t * 2) * 10
        px(x, h, 2, 2, Math.cos(i + t * 4) > 0 ? '#fff099' : '#d79862')
      } else {
        px(x, k, 2, 2, '#ff99b6')
        px(x + (Math.sin(i + 2 * t) > 0 ? 2 : -1), k - 1, 1, 2, '#ffdee8')
      }
    }
  } else if (st === 4) {
    for (let i = 0; i < 9; i++) {
      const x = mod(i * 127 - t * (105 + 17 * i) - d * 0.74, W)
      const y = 34 + mod(141 * i + t * 3, 121)
      px(x, y, 4 + i, 1, 'rgba(239,235,255,0.35)')
    }
  } else {
    for (let i = 0; i < 30; i++) {
      const y = mod(i * 87 + t * (15 + (i % 8) * 3), 142)
      const x = mod(i * 137 + Math.sin(t * 2.4 + i) * 8 - t * 11 - d * 0.85, W)
      px(
        x,
        161 - y,
        i % 3 ? 1 : 2,
        i % 4 ? 2 : 3,
        w.belt.index < 7 ? '#71e4da' : i % 4 ? '#ff6435' : '#ffdb6b'
      )
    }
  }
}
export function drawStreet(w) {
  if (!w.belt.winding) return drawTurn(w, sideStreet, SKY)
  sideStreet(w)
  drawCrossings(w, CURB)
}
function sideStreet(w) {
  const d = Math.round(w.cam.x * ZOOM)
  const far = Math.round(w.cam.x * ZOOM * PARALLAX)
  const { panels, floors } = layout(w)
  px(-12, -12, W + 24, H + 24, '#120f23')
  drawFloor(w, floors, d)
  for (const b of panels) {
    const x = b.x - far
    if (x < W + 12 && x + b.width > -12) landmark(w, b, x)
  }
  for (const [i, b] of panels.entries()) {
    const x = b.x - far
    if (i && x >= -14 && x < W + 14 && (!b.boss || x > 0)) column(w, x, i)
  }
  ambience(w, d)
  px(-7, CURB - 1, W + 14, 2, 'rgba(12,8,32,0.57)')
}
