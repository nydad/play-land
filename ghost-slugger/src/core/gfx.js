// Low-res pixel renderer: one 480x270 canvas scaled up with nearest-neighbour by CSS.
import { W, H } from './util.js'
import frames from '../../assets/gen/sprites.json'
import fontMeta from '../../assets/gen/fonts.json'

export let ctx = null
export let canvas = null
export const img = {}
const tinted = {} // `${atlas}|${color}` -> canvas
const fontTint = {}

export function init(el) {
  canvas = el
  canvas.width = W
  canvas.height = H
  ctx = canvas.getContext('2d', { alpha: false })
  ctx.imageSmoothingEnabled = false
}

export function loadImage(name, url) {
  return new Promise((res, rej) => {
    const im = new Image()
    im.onload = () => {
      img[name] = im
      res(im)
    }
    im.onerror = () => rej(new Error('image ' + name))
    im.src = url
  })
}

const offscreen = (w, h) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const x = c.getContext('2d')
  x.imageSmoothingEnabled = false
  return [c, x]
}
// A copy of an image where every solid pixel is one colour (hit flash, outlines, tints).
function silhouette(name, color) {
  const k = name + '|' + color
  if (tinted[k]) return tinted[k]
  const src = img[name]
  const [c, x] = offscreen(src.width, src.height)
  x.drawImage(src, 0, 0)
  x.globalCompositeOperation = 'source-in'
  x.fillStyle = color
  x.fillRect(0, 0, c.width, c.height)
  return (tinted[k] = c)
}

export function has(key) {
  return !!frames[key]
}
export function frameOf(key) {
  return frames[key]
}

// Draw a sprite frame with its pivot (feet) at x,y.
export function spr(key, x, y, o = {}) {
  const f = frames[key]
  if (!f) return
  const [sx, sy, w, h, px, py] = f
  const flip = o.flip ? -1 : 1
  const sc = o.scale || 1
  const src = o.sil ? silhouette('sprites', o.sil) : img.sprites
  if (!src) return
  ctx.save()
  if (o.alpha != null) ctx.globalAlpha = o.alpha
  ctx.translate(Math.round(x), Math.round(y))
  if (o.rot) ctx.rotate(o.rot)
  ctx.scale(flip * sc, sc * (o.squash || 1))
  ctx.drawImage(src, sx, sy, w, h, -px, -py, w, h)
  if (o.flash) {
    ctx.globalAlpha = (o.alpha ?? 1) * o.flash
    ctx.drawImage(silhouette('sprites', o.flashColor || '#ffffff'), sx, sy, w, h, -px, -py, w, h)
  }
  ctx.restore()
}
// Sprite with a 1px coloured rim (elites, selection).
export function sprRim(key, x, y, color, o = {}) {
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ])
    spr(key, x + dx, y + dy, { ...o, sil: color, flash: 0 })
  spr(key, x, y, o)
}

export function plate(name, x = 0, y = 0, alpha = 1) {
  const im = img[name]
  if (!im) return false
  if (alpha < 1) ctx.globalAlpha = alpha
  ctx.drawImage(im, Math.round(x), Math.round(y))
  ctx.globalAlpha = 1
  return true
}
export function image(name, x, y, w, h, alpha = 1) {
  const im = img[name]
  if (!im) return
  ctx.globalAlpha = alpha
  ctx.drawImage(im, Math.round(x), Math.round(y), w ?? im.width, h ?? im.height)
  ctx.globalAlpha = 1
}

// ---------- primitives (all pixel-snapped) ----------
export function rect(x, y, w, h, c) {
  ctx.fillStyle = c
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}
export function box(x, y, w, h, c) {
  x = Math.round(x)
  y = Math.round(y)
  w = Math.round(w)
  h = Math.round(h)
  ctx.fillStyle = c
  ctx.fillRect(x, y, w, 1)
  ctx.fillRect(x, y + h - 1, w, 1)
  ctx.fillRect(x, y, 1, h)
  ctx.fillRect(x + w - 1, y, 1, h)
}
export function ellipse(cx, cy, rx, ry, c) {
  ctx.fillStyle = c
  rx = Math.max(1, rx)
  ry = Math.max(1, ry)
  for (let j = -Math.floor(ry); j <= Math.floor(ry); j++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry))))
    ctx.fillRect(Math.round(cx) - half, Math.round(cy) + j, half * 2, 1)
  }
}
export function ring(cx, cy, rx, ry, c, thick = 1) {
  ctx.fillStyle = c
  const n = Math.max(12, Math.ceil((rx + ry) * 1.6))
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    ctx.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), thick, thick)
  }
}
export function line(x0, y0, x1, y1, c, t = 1) {
  ctx.fillStyle = c
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))))
  for (let i = 0; i <= n; i++)
    ctx.fillRect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), t, t)
}
// A swing smear: a thick pixel arc.
export function arc(cx, cy, r, a0, a1, c, t = 3, flip = 1) {
  ctx.fillStyle = c
  const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) * r))
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n
    const th = Math.max(1, Math.round(t * Math.sin((i / n) * Math.PI)))
    ctx.fillRect(Math.round(cx + Math.cos(a) * r * flip), Math.round(cy + Math.sin(a) * r * 0.62), th, th)
  }
}
export function alpha(a) {
  ctx.globalAlpha = a
}
export function blend(mode) {
  ctx.globalCompositeOperation = mode || 'source-over'
}
export function fade(a, c = '#05040e') {
  if (a <= 0) return
  ctx.globalAlpha = Math.min(1, a)
  ctx.fillStyle = c
  ctx.fillRect(0, 0, W, H)
  ctx.globalAlpha = 1
}
// Ordered dither fade for that 16-bit transition look.
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
export function ditherFade(a, c = '#05040e') {
  if (a <= 0) return
  if (a >= 1) return fade(1, c)
  ctx.fillStyle = c
  const lvl = a * 16
  for (let y = 0; y < H; y += 4)
    for (let x = 0; x < W; x += 4)
      for (let i = 0; i < 16; i++) if (bayer[i] < lvl) ctx.fillRect(x + (i & 3), y + (i >> 2), 1, 1)
}

// ---------- bitmap text ----------
function fontImage(f, color) {
  const k = f + color
  if (fontTint[k]) return fontTint[k]
  const src = img['font_' + f]
  const [c, x] = offscreen(src.width, src.height)
  x.drawImage(src, 0, 0)
  x.globalCompositeOperation = 'source-in'
  x.fillStyle = color
  x.fillRect(0, 0, c.width, c.height)
  return (fontTint[k] = c)
}
export function measure(str, f = 'm') {
  const m = fontMeta[f].map
  let w = 0
  for (const ch of String(str)) w += (m[ch] || m['?'])[6]
  return w
}
export function lineH(f = 'm') {
  return fontMeta[f].lineH
}
function rawText(str, x, y, f, color, s) {
  const meta = fontMeta[f]
  const src = fontImage(f, color)
  let cx = x
  for (const ch of str) {
    const g = meta.map[ch] || meta.map['?']
    if (g[2] && g[3])
      ctx.drawImage(src, g[0], g[1], g[2], g[3], cx + g[4] * s, y + g[5] * s, g[2] * s, g[3] * s)
    cx += g[6] * s
  }
}
// o: f(font s|m|l|xl), c(color), align(left|center|right), sh(shadow), ol(outline), s(scale)
export function text(str, x, y, o = {}) {
  str = String(str)
  const f = o.f || 'm',
    s = o.s || 1,
    c = o.c || '#fff6e0'
  const w = measure(str, f) * s
  let sx = Math.round(o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x)
  y = Math.round(y)
  if (o.ol) {
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
    ])
      rawText(str, sx + dx * s, y + dy * s, f, o.ol, s)
  }
  if (o.sh) rawText(str, sx + s, y + s, f, o.sh, s)
  if (o.sh2) rawText(str, sx, y + s * 2, f, o.sh2, s)
  rawText(str, sx, y, f, c, s)
  return w
}
// Wrap by spaces, and inside long Korean words by characters.
export function wrap(str, maxW, f = 'm') {
  const out = []
  for (const para of String(str).split('\n')) {
    let line = ''
    for (const word of para.split(' ')) {
      const t = line ? line + ' ' + word : word
      if (measure(t, f) <= maxW) line = t
      else if (!line) {
        let cur = ''
        for (const ch of word) {
          if (measure(cur + ch, f) > maxW) {
            out.push(cur)
            cur = ''
          }
          cur += ch
        }
        line = cur
      } else {
        out.push(line)
        line = word
      }
    }
    out.push(line)
  }
  return out
}
export function para(str, x, y, maxW, o = {}) {
  const lines = wrap(str, maxW, o.f || 'm')
  const lh = o.lh || lineH(o.f || 'm') + 1
  lines.forEach((l, i) => text(l, x, y + i * lh, o))
  return lines.length * lh
}
