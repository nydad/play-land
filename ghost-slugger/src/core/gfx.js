// Low-res pixel renderer: one 480x270 canvas scaled up with nearest-neighbour by CSS.
import { W, H, ZOOM } from './util.js'
import frames from '../../assets/gen/sprites.json'
import fontMeta from '../../assets/gen/fonts.json'
import { dye, dyeArea } from '../data/palettes.js'

export let ctx = null
export let canvas = null
export const img = {}
const tinted = new Map() // recently used frame and colour -> canvas
const fontTint = {}

// World camera. While one is set, every call below takes world units and draws at ZOOM
// screen pixels per unit, offset by the camera; sizes scale, thin lines stay crisp because
// rounding happens in screen pixels. Sprite frames carry the density they were baked at.
let cam = null
export function camera(c) {
  cam = c
}
const sx_ = (x) => (cam ? Math.round((x - cam.x) * ZOOM) : Math.round(x))
const sy_ = (y) => (cam ? Math.round((y - cam.y) * ZOOM) : Math.round(y))
const sz_ = (v) => (cam ? v * ZOOM : v)
export const toScreenX = sx_
export const toScreenY = sy_

let page = null // the canvas's own context, whatever ctx is drawing on
export function init(el) {
  canvas = el
  canvas.width = W
  canvas.height = H
  ctx = page = canvas.getContext('2d', { alpha: false })
  ctx.imageSmoothingEnabled = false
}

// ---------- the close-up ----------
// A phone shows the street through a window of the picture, z times its size (view/closeup.js says
// which), and everything over the street at its own size. The world is drawn as ever; what follows
// it goes on a clear sheet, and main.js lays that over the window. x, y: the window's corner in the
// world's picture. Off, it is the whole picture and nothing below changes a number.
export const lens = { on: false, x: 0, y: 0, z: 1 }
// what a phone's controls lie over, in screen pixels: l from the left below row ly, r from the right
// below row ry (main.js fit)
export const rim = { l: 0, ly: H, r: 0, ry: H }
let glass = null
// for the picture about to be drawn; nothing for the whole of it
export function closeup(win) {
  ctx = page
  lens.on = !!win
  lens.x = win ? win.x : 0
  lens.y = win ? win.y : 0
  lens.z = win ? win.z : 1
}
// the world is down: the rest goes on the sheet
export function overlay() {
  if (!lens.on) return
  glass ||= watched(offscreen(W, H))
  ctx = glass[1]
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, W, H)
  low = 0
}
export const sheetOver = () => (lens.on && glass ? glass[0] : null)
// Rows of it, from the top, with anything on them: mostly the HUD's, and laying clear ones over the
// street costs a phone as much. Read off the sheet's own calls, since not every picture over the
// street is drawn through this file; a call not known here counts as the whole sheet.
let low = 0
export const sheetRows = () => Math.min(H, Math.ceil(low))
export function watched(sheet) {
  const x = sheet[1]
  const { setTransform, translate, save, restore, fillRect, drawImage } = x
  // the transform's rows: y goes to y * down + at, or anywhere once it is turned
  let at = 0,
    down = 1,
    turned = false
  const kept = []
  const mark = (y, h) => {
    low = Math.max(low, turned ? H : Math.max(y * down, (y + h) * down) + at)
  }
  x.setTransform = function (a, b, c, d, e, f) {
    turned = !(b === 0) // (a matrix in one piece too)
    down = d
    at = f
    setTransform.apply(x, arguments)
  }
  x.translate = (a, b) => {
    at += b * down
    translate.call(x, a, b)
  }
  x.save = () => {
    kept.push(at, down, turned)
    save.call(x)
  }
  x.restore = () => {
    if (kept.length) {
      turned = kept.pop()
      down = kept.pop()
      at = kept.pop()
    }
    restore.call(x)
  }
  x.fillRect = (a, b, w, h) => {
    mark(b, h)
    fillRect.call(x, a, b, w, h)
  }
  x.drawImage = function (im, a, b, c, d, e, f, g, h) {
    if (arguments.length > 5) mark(f, h)
    else mark(b, d ?? im.height)
    drawImage.apply(x, arguments)
  }
  for (const k of ['scale', 'rotate', 'transform', 'resetTransform']) {
    const real = x[k]
    x[k] = function () {
      turned = true
      real.apply(x, arguments)
    }
  }
  for (const k of ['fill', 'stroke', 'strokeRect', 'fillText', 'strokeText', 'putImageData']) {
    const real = x[k]
    x[k] = function () {
      low = H
      real.apply(x, arguments)
    }
  }
  return sheet
}
// A place in the world on the screen, for whatever is drawn over it: not rounded.
export const atX = (w, x) => ((x - w.cam.x) * ZOOM - lens.x) * lens.z
export const atY = (w, y) => ((y - w.cam.y) * ZOOM - lens.y) * lens.z
// ...and back, for what the world pass hangs on the screen: the picture's column or row under a
// screen one, and the same in the world's own units
export const colUnder = (x) => lens.x + x / lens.z
export const rowUnder = (y) => lens.y + y / lens.z
export const leftOf = (w, d = 0) => w.cam.x + d + lens.x / ZOOM
export const rightOf = (w, d = 0) => w.cam.x + (lens.x + W / lens.z) / ZOOM - d
export const topOf = (w, d) => (lens.on ? w.cam.y + rowUnder(d * ZOOM) / ZOOM : w.cam.y + d)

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
// An atlas is more than 16 MiB decoded. Cache only visible silhouettes,
// never a full copy per flash, treasure colour or enemy outline.
function silhouette(key, color) {
  const k = key + '|' + color
  let c = tinted.get(k)
  if (c) tinted.delete(k)
  else {
    const [sx, sy, w, h] = frames[key]
    const [frame, x] = offscreen(w, h)
    x.drawImage(img.sprites, sx, sy, w, h, 0, 0, w, h)
    x.globalCompositeOperation = 'source-in'
    x.fillStyle = color
    x.fillRect(0, 0, w, h)
    c = frame
    if (tinted.size >= 192) tinted.delete(tinted.keys().next().value)
  }
  tinted.set(k, c)
  return c
}

export function has(key) {
  return !!frames[key]
}
export function frameOf(key) {
  return frames[key]
}

// Camera shake and scene offset. Sprites set their
// whole transform from it directly: a crowd is hundreds of drawImage calls a frame, and a
// save/restore pair around each one cost more than the drawing.
let baseX = 0,
  baseY = 0
export function shift(x, y) {
  baseX = x
  baseY = y
  ctx.setTransform(1, 0, 0, 1, x, y)
}
// Clip the scrolling scenery to its side of a corner. Preserve the
// camera shake, including sprites that set their own transform.
export function offset(x, y, draw) {
  const ox = baseX,
    oy = baseY
  ctx.save()
  shift(ox + x, oy + y)
  try {
    ctx.beginPath()
    ctx.rect(-12, -12, W + 24, H + 24)
    ctx.clip()
    draw()
  } finally {
    baseX = ox
    baseY = oy
    ctx.restore()
  }
}
// Draws a few things on a sheet of their own, lays a colour over just them and puts them down: a
// part of the picture in the dark while its neighbours are not.
let sheet = null
export function shaded(fns, color, a) {
  sheet ||= offscreen(W, H)
  const [c, x] = sheet,
    main = ctx
  x.setTransform(1, 0, 0, 1, 0, 0)
  x.clearRect(0, 0, W, H)
  ctx = x
  try {
    unplace()
    for (const fn of fns) fn()
  } finally {
    ctx = main
  }
  x.setTransform(1, 0, 0, 1, 0, 0)
  x.globalCompositeOperation = 'source-atop'
  x.globalAlpha = a
  x.fillStyle = color
  x.fillRect(0, 0, W, H)
  x.globalCompositeOperation = 'source-over'
  x.globalAlpha = 1
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.drawImage(c, 0, 0)
  unplace()
}
// Point the context at a sprite's pivot; false when it is well off the screen (nothing to draw).
function place(x, y, o, w, h, sc) {
  const tx = sx_(x) + (o.ox || 0) + baseX,
    ty = sy_(y) + (o.oy || 0) + baseY
  const ext = (w > h ? w : h) * sc + 40
  if (tx < -ext || tx > W + ext || ty < -ext || ty > H + ext) return false
  const fx = (o.flip ? -1 : 1) * sc,
    fy = sc * (o.squash || 1)
  if (o.rot) {
    const c = Math.cos(o.rot),
      s = Math.sin(o.rot)
    ctx.setTransform(c * fx, s * fx, -s * fy, c * fy, tx, ty)
  } else ctx.setTransform(fx, 0, 0, fy, tx, ty)
  return true
}
const unplace = () => ctx.setTransform(1, 0, 0, 1, baseX, baseY)

// Draw a sprite at its pivot. Screen-space art keeps its native resolution.
export function spr(key, x, y, o = {}) {
  const f = frames[key]
  if (!f) return
  const [sx, sy, w, h, px, py, dens = 1] = f
  const sc = (o.scale || 1) * (cam ? ZOOM / dens : 1)
  const src = o.sil ? silhouette(key, o.sil) : img.sprites
  if (!src || !place(x, y, o, w, h, sc)) return
  const a0 = ctx.globalAlpha
  if (o.alpha != null) ctx.globalAlpha = o.alpha
  ctx.drawImage(src, o.sil ? 0 : sx, o.sil ? 0 : sy, w, h, -px, -py, w, h)
  if (o.flash) {
    ctx.globalAlpha = (o.alpha ?? 1) * o.flash
    ctx.drawImage(silhouette(key, o.flashColor || '#ffffff'), 0, 0, w, h, -px, -py, w, h)
  }
  ctx.globalAlpha = a0
  unplace()
}
// Sprite with a 1px coloured rim (elites, selection): offsets in screen pixels.
export function sprRim(key, x, y, color, o = {}) {
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ])
    spr(key, x, y, { ...o, ox: (o.ox || 0) + dx, oy: (o.oy || 0) + dy, sil: color, flash: 0 })
  // o.hue: a hue turn or a 2P colour for the body inside the rim
  if (o.hue) sprHue(key, x, y, o.hue, o)
  else spr(key, x, y, o)
}
// The elite and wind-up rim: a dark keyline two pixels out under a colour rim one pixel out, the
// body not included. That is nine silhouettes, and a crowd of rimmed bodies drew nine sprites
// each every frame, so the nine are drawn once into a canvas and copied. The offsets are screen
// pixels, so the canvas is made in screen space with the sprite's flip; copied at a whole-pixel
// offset it is the same pixels as the nine draws. Only at a whole-number scale, though: a squashed
// or scaled body has edges between pixels, where a small canvas and the screen can round apart,
// so it still draws the nine, as does one fading in or out (o.alpha) or turned (o.rot).
const KEYLINE = [
  [-2, 0],
  [2, 0],
  [0, -2],
  [-1, -1],
  [1, -1],
]
const RIM = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
]
const rimmed = new Map() // frame|rim|ink|x scale|y scale -> { c, l, t }, least recently used first
const RIMMED_MAX = 160
export function sprKeyline(key, x, y, rim, ink, o = {}) {
  const f = frames[key]
  if (!f || !img.sprites) return
  const [, , w, h, px, py, dens = 1] = f
  const sc = (o.scale || 1) * (cam ? ZOOM / dens : 1)
  const fx = (o.flip ? -1 : 1) * sc,
    fy = sc * (o.squash || 1)
  if (o.alpha != null || o.rot || !Number.isInteger(fx) || !Number.isInteger(fy)) {
    for (const [dx, dy] of KEYLINE)
      spr(key, x, y, { ...o, ox: (o.ox || 0) + dx, oy: (o.oy || 0) + dy, sil: ink, flash: 0 })
    for (const [dx, dy] of RIM)
      spr(key, x, y, { ...o, ox: (o.ox || 0) + dx, oy: (o.oy || 0) + dy, sil: rim, flash: 0 })
    return
  }
  // the pivot on the screen, as place() works it out
  const tx = sx_(x) + (o.ox || 0),
    ty = sy_(y) + (o.oy || 0)
  const ext = (w > h ? w : h) * sc + 42
  if (tx + baseX < -ext || tx + baseX > W + ext || ty + baseY < -ext || ty + baseY > H + ext) return
  const k = key + '|' + rim + '|' + ink + '|' + fx + '|' + fy
  let e = rimmed.get(k)
  if (e) rimmed.delete(k)
  else {
    // the frame's box round the pivot in screen pixels, plus the offsets
    const l = Math.floor(Math.min(-px * fx, (w - px) * fx)) - 2,
      t = Math.floor(-py * fy) - 2
    const r = Math.ceil(Math.max(-px * fx, (w - px) * fx)) + 2,
      b = Math.ceil((h - py) * fy) + 2
    const [c, cx] = offscreen(r - l, b - t)
    for (const [list, color] of [
      [KEYLINE, ink],
      [RIM, rim],
    ]) {
      const sil = silhouette(key, color)
      for (const [dx, dy] of list) {
        cx.setTransform(fx, 0, 0, fy, dx - l, dy - t)
        cx.drawImage(sil, 0, 0, w, h, -px, -py, w, h)
      }
    }
    e = { c, l, t }
    if (rimmed.size >= RIMMED_MAX) rimmed.delete(rimmed.keys().next().value)
  }
  rimmed.set(k, e)
  unplace()
  ctx.drawImage(e.c, tx + e.l, ty + e.t)
}

// A plate covers a whole 480×270 room, even when the camera shows only a portion.
// Keep adjacent train cars joined at a shared, pixel-aligned boundary.
export function plate(name, x = 0, y = 0, alpha = 1) {
  const im = img[name]
  if (!im) return false
  if (alpha < 1) ctx.globalAlpha = alpha
  if (cam && im.width > W) {
    ctx.drawImage(
      im,
      Math.round(x) - Math.round(cam.x * ZOOM),
      Math.round(y) - Math.round(cam.y * ZOOM),
      Math.round(W * ZOOM),
      Math.round(H * ZOOM)
    )
  } else if (im.width > W) {
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(im, Math.round(x), Math.round(y), W, H)
    ctx.imageSmoothingEnabled = false
  } else ctx.drawImage(im, Math.round(x), Math.round(y))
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

// An image with a white flash over its solid pixels and/or a diagonal light band
// sweeping across it (title logo). sheen is 0..1 across the image, or null.
let fxCanvas = null
export function imageFx(name, x, y, o = {}) {
  const im = img[name]
  if (!im) return
  const w = o.w ?? im.width,
    h = o.h ?? im.height
  if (!fxCanvas) fxCanvas = offscreen(512, 256)
  const [c, cx] = fxCanvas
  if (c.width < im.width || c.height < im.height) {
    c.width = Math.max(c.width, im.width)
    c.height = Math.max(c.height, im.height)
    cx.imageSmoothingEnabled = false
  }
  cx.clearRect(0, 0, im.width, im.height)
  cx.globalCompositeOperation = 'source-over'
  cx.globalAlpha = 1
  cx.drawImage(im, 0, 0)
  cx.globalCompositeOperation = 'source-atop'
  if (o.sheen != null) {
    const bx = -im.height + o.sheen * (im.width + im.height * 2)
    cx.fillStyle = '#ffffff'
    for (const [off, bw, a] of [
      [0, 10, 0.55],
      [14, 3, 0.4],
    ]) {
      cx.globalAlpha = a
      cx.beginPath()
      cx.moveTo(bx + off, 0)
      cx.lineTo(bx + off + bw, 0)
      cx.lineTo(bx + off + bw - im.height * 0.6, im.height)
      cx.lineTo(bx + off - im.height * 0.6, im.height)
      cx.fill()
    }
  }
  if (o.flash) {
    cx.globalAlpha = o.flash
    cx.fillStyle = '#ffffff'
    cx.fillRect(0, 0, im.width, im.height)
  }
  cx.globalAlpha = 1
  cx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = o.alpha ?? 1
  ctx.drawImage(c, 0, 0, im.width, im.height, Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  ctx.globalAlpha = 1
}

// ---------- primitives (all pixel-snapped, in screen pixels) ----------
export function rect(x, y, w, h, c) {
  ctx.fillStyle = c
  const x0 = sx_(x),
    y0 = sy_(y)
  ctx.fillRect(x0, y0, Math.max(cam ? 1 : 0, sx_(x + w) - x0), Math.max(cam ? 1 : 0, sy_(y + h) - y0))
}
export function box(x, y, w, h, c) {
  const x0 = sx_(x),
    y0 = sy_(y),
    x1 = sx_(x + w),
    y1 = sy_(y + h)
  ctx.fillStyle = c
  ctx.fillRect(x0, y0, x1 - x0, 1)
  ctx.fillRect(x0, y1 - 1, x1 - x0, 1)
  ctx.fillRect(x0, y0, 1, y1 - y0)
  ctx.fillRect(x1 - 1, y0, 1, y1 - y0)
}
export function ellipse(cx, cy, rx, ry, c) {
  ctx.fillStyle = c
  rx = Math.max(1, sz_(rx))
  ry = Math.max(1, sz_(ry))
  const X = sx_(cx),
    Y = sy_(cy)
  for (let j = -Math.floor(ry); j <= Math.floor(ry); j++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry))))
    ctx.fillRect(X - half, Y + j, half * 2, 1)
  }
}
// A pile of solid ellipses (a stepped fireball: 33 of them, some 300 rows) drawn once into a
// canvas and copied while the same picture is asked for again. list is flat: cx, cy, rx, ry,
// colour, ... as ellipse() takes them, drawn in order. id must name everything that sets the
// sizes and colours. Each ellipse rounds its own centre to a screen pixel, so where the first
// centre falls inside a pixel moves the others by a pixel or not: their whole-pixel offsets from
// it are part of the key, and a copy is the same pixels as the ellipse() calls.
const blobbed = new Map() // key -> { c, l, t, w, h }, least recently used first
const BLOBS_MAX = 48
export function blobs(id, list) {
  const X0 = sx_(list[0]),
    Y0 = sy_(list[1])
  let k = id
  for (let i = 5; i < list.length; i += 5) k += ',' + (sx_(list[i]) - X0) + ',' + (sy_(list[i + 1]) - Y0)
  let e = blobbed.get(k)
  if (e) blobbed.delete(k)
  else {
    const rows = []
    let l = 0,
      t = 0,
      r = 1,
      b = 1
    for (let i = 0; i < list.length; i += 5) {
      const rx = Math.max(1, sz_(list[i + 2])),
        ry = Math.max(1, sz_(list[i + 3]))
      const X = sx_(list[i]) - X0,
        Y = sy_(list[i + 1]) - Y0
      for (let j = -Math.floor(ry); j <= Math.floor(ry); j++) {
        const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry))))
        if (!half) continue
        rows.push(X - half, Y + j, half * 2, list[i + 4])
        if (X - half < l) l = X - half
        if (X + half > r) r = X + half
        if (Y + j < t) t = Y + j
        if (Y + j + 1 > b) b = Y + j + 1
      }
    }
    // an old canvas big enough is cleared and used again rather than a new one made
    let c = null
    if (blobbed.size >= BLOBS_MAX) {
      const old = blobbed.keys().next().value
      c = blobbed.get(old).c
      blobbed.delete(old)
    }
    if (!c || c.width < r - l || c.height < b - t) c = offscreen(Math.max(r - l, 16), Math.max(b - t, 16))[0]
    const cx = c.getContext('2d')
    cx.clearRect(0, 0, c.width, c.height)
    for (let i = 0; i < rows.length; i += 4) {
      cx.fillStyle = rows[i + 3]
      cx.fillRect(rows[i] - l, rows[i + 1] - t, rows[i + 2], 1)
    }
    e = { c, l, t, w: r - l, h: b - t }
  }
  blobbed.set(k, e)
  ctx.drawImage(e.c, 0, 0, e.w, e.h, X0 + e.l, Y0 + e.t, e.w, e.h)
}
export function ring(cx, cy, rx, ry, c, thick = 1) {
  ctx.fillStyle = c
  rx = sz_(rx)
  ry = sz_(ry)
  thick = Math.max(1, Math.round(sz_(thick)))
  const X = sx_(cx),
    Y = sy_(cy)
  const n = Math.max(12, Math.ceil((rx + ry) * 1.6))
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    ctx.fillRect(Math.round(X + Math.cos(a) * rx), Math.round(Y + Math.sin(a) * ry), thick, thick)
  }
}
export function line(x0, y0, x1, y1, c, t = 1) {
  ctx.fillStyle = c
  const X0 = sx_(x0),
    Y0 = sy_(y0),
    X1 = sx_(x1),
    Y1 = sy_(y1)
  t = Math.max(1, Math.round(sz_(t)))
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(X1 - X0), Math.abs(Y1 - Y0))))
  for (let i = 0; i <= n; i++)
    ctx.fillRect(Math.round(X0 + ((X1 - X0) * i) / n), Math.round(Y0 + ((Y1 - Y0) * i) / n), t, t)
}
// A filled star (hit sparks), rasterised by scanline so the edge stays hard.
export function star(cx, cy, rOut, rIn, points, rot, c) {
  const X = sx_(cx),
    Y = sy_(cy),
    ro = sz_(rOut),
    ri = sz_(rIn)
  const v = []
  for (let i = 0; i < points * 2; i++) {
    const a = rot + (i / (points * 2)) * Math.PI * 2,
      r = i % 2 ? ri : ro
    v.push([X + Math.cos(a) * r, Y + Math.sin(a) * r])
  }
  ctx.fillStyle = c
  const y0 = Math.floor(Y - ro),
    y1 = Math.ceil(Y + ro)
  for (let y = y0; y <= y1; y++) {
    const yc = y + 0.5,
      xs = []
    for (let i = 0; i < v.length; i++) {
      const [ax, ay] = v[i],
        [bx, by] = v[(i + 1) % v.length]
      if (ay <= yc !== by <= yc) xs.push(ax + ((yc - ay) / (by - ay)) * (bx - ax))
    }
    xs.sort((a, b) => a - b)
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const a = Math.round(xs[i]),
        b = Math.round(xs[i + 1])
      if (b > a) ctx.fillRect(a, y, b - a, 1)
    }
  }
}
// A swing smear: a thick pixel arc.
export function arc(cx, cy, r, a0, a1, c, t = 3, flip = 1) {
  ctx.fillStyle = c
  r = sz_(r)
  t = sz_(t)
  const X = sx_(cx),
    Y = sy_(cy)
  const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) * r))
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n
    const th = Math.max(1, Math.round(t * Math.sin((i / n) * Math.PI)))
    ctx.fillRect(Math.round(X + Math.cos(a) * r * flip), Math.round(Y + Math.sin(a) * r * 0.62), th, th)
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
  if (cam) {
    x = sx_(x)
    y = sy_(y)
  }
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
    // a number never starts a line on its own: '+35%' stays with the word before it
    const words = []
    for (const w of para.split(' ')) {
      if (words.length && /^[+\-×x]?[\d.,]+[%초s]?$/.test(w) && w.length <= 5)
        words[words.length - 1] += ' ' + w
      else words.push(w)
    }
    for (const word of words) {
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

// ---------- hue-turned sprite frames (enemy colour variants, 2P colours) ----------
// A frame copied out of the atlas with its hue turned by deg, made once per frame and hue.
// Greys and whites stay put (the turn keeps luminance), so masks and outlines read the same.
// deg can also be a 2P colour (data/palettes.js): then only the jacket is dyed (dye there).
// deg can also name a look (LOOKS below): a recolour a hue turn cannot do, such as white fur
// dyed dark. data/enemies.js puts the name in `hue`, so every sprHue() caller gets it.
const hued = {}
function toHsv(r, g, b) {
  const mx = Math.max(r, g, b),
    d = mx - Math.min(r, g, b)
  let h = 0
  if (d) {
    h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
    h = (h * 60 + 360) % 360
  }
  return [h, mx ? d / mx : 0, mx / 255]
}
function fromHsv(h, s, v) {
  const f = (n) => {
    const k = (n + h / 60) % 6
    return 255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))
  }
  return [f(5), f(3), f(1)]
}
// every solid pixel through fn(hue, sat, val, index): a new [r, g, b], or nothing to keep it
function tone(p, fn) {
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue
    const [h, s, v] = toHsv(p[i], p[i + 1], p[i + 2])
    const c = fn(h, s, v, i)
    if (c) [p[i], p[i + 1], p[i + 2]] = c
  }
}
// the pixels within two of a clear red (a mouth, a shoe): the whites there are teeth and soles
function byRed(p, w, h) {
  const m = new Uint8Array(w * h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      if (!p[i + 3]) continue
      const [hh, s, v] = toHsv(p[i], p[i + 1], p[i + 2])
      if ((hh < 18 || hh > 335) && s > 0.5 && v > 0.3)
        for (let b = Math.max(0, y - 2); b <= Math.min(h - 1, y + 2); b++)
          for (let a = Math.max(0, x - 2); a <= Math.min(w - 1, x + 2); a++) m[b * w + a] = 1
    }
  return m
}
const FUR = (s, v) => s < 0.36 && v > 0.3
const RED = (h, s, v) => (h < 18 || h > 335) && s > 0.5 && v > 0.3
const mix3 = (p, i, c, k) => [
  p[i] + (c[0] - p[i]) * k,
  p[i + 1] + (c[1] - p[i + 1]) * k,
  p[i + 2] + (c[2] - p[i + 2]) * k,
]
// Fur ramps keep their order (a lighter pixel stays lighter) and ease in from the dark end, so a
// fur pixel never flips against the jacket or outline pixel beside it; dark pixels (eyes, snout,
// outline, the black clothes) are left alone.
const LOOKS = {
  // Ink stays dark even in a flare. Muzzle and paws stay ivory.
  goldTiger(p) {
    tone(p, (h, s, v) => {
      if (v < 0.23) return fromHsv(337, 0.52, v)
      if (s < 0.22) return fromHsv(43, 0.17, Math.min(1, v * 1.07))
      return fromHsv(17 + v * 26, 0.95 - v * 0.15, Math.min(1, v * 1.09))
    })
  },
  snowTiger(p) {
    tone(p, (h, s, v) => {
      if (v < 0.32) return fromHsv(228, 0.66, v)
      if (h > 158 && h < 288 && s > 0.5) return fromHsv(194, 0.77, Math.min(1, v * 1.18))
      return fromHsv(196, 0.45 * (1 - v) + 0.05, Math.min(1, v * 1.11))
    })
  },
  // PACK LEADER: the white fur dyed grey (mid grey and up: the face has to hold against STAGE 6's
  // dark hall), the jacket ember, every cyan glow (trim, claws, eyes) amber. Teeth, soles stay white.
  ink(p, w, h) {
    const keep = byRed(p, w, h)
    tone(p, (hh, s, v, i) => {
      if (FUR(s, v)) {
        if (keep[i >> 2]) return
        const t = (v - 0.3) / 0.7
        return mix3(p, i, [57 + 161 * t * t, 49 + 150 * t * t, 82 + 138 * t * t], Math.min(1, t * 4))
      }
      if (hh > 150 && hh < 215 && s > 0.3) return fromHsv(34, Math.min(1, s * 1.08), v)
      if (hh >= 215 && hh < 300) return fromHsv(6, s * 0.85, Math.min(1, v * 1.25))
    })
  },
  // BAENGNANG: still the white wolf; its fur shades to frost blue, the darker the bluer
  frost(p, w, h) {
    const keep = byRed(p, w, h)
    tone(p, (hh, s, v, i) => {
      if (!FUR(s, v) || keep[i >> 2]) return
      const t = (v - 0.3) / 0.7
      return mix3(p, i, fromHsv(210, 0.72 * (1 - t), 0.6 + t * 0.4), Math.min(1, t * 4))
    })
  },
  // RED MASK: the mask itself is red (the whites joined to its red marks, in the upper half of
  // the body), its marks gold, the hood dark so the mask stands out. Skin keeps its own tone.
  redmask(p, w, h) {
    let top = h,
      bot = 0
    for (let n = 0; n < w * h; n++)
      if (p[n * 4 + 3]) {
        top = Math.min(top, (n / w) | 0)
        bot = Math.max(bot, (n / w) | 0)
      }
    const end = Math.round(top + (bot - top) * 0.5) * w
    const is = (n, f) => p[n * 4 + 3] && f(...toHsv(p[n * 4], p[n * 4 + 1], p[n * 4 + 2]))
    const white = (hh, s, v) => s < 0.3 && v > 0.55
    const m = new Uint8Array(w * h),
      q = []
    const spread = (n) => {
      for (const k of [n - 1, n + 1, n - w, n + w])
        if (k >= 0 && k < end && !m[k] && is(k, white)) {
          m[k] = 1
          q.push(k)
        }
    }
    for (let n = 0; n < end; n++) if (is(n, RED)) spread(n)
    while (q.length) spread(q.pop())
    tone(p, (hh, s, v, i) => {
      if (m[i >> 2]) return fromHsv(2, 0.8, v * 0.95)
      if (i >> 2 < end && RED(hh, s, v)) return fromHsv(44, 0.6, Math.min(1, v * 1.3))
      if (hh >= 240 && hh < 325 && s > 0.2) return fromHsv(352, s * 0.6, v * 0.6)
    })
  },
  // OKSAJANG: steel. The skin and rope go grey-blue, the iron on it brighter.
  steel(p) {
    tone(p, (hh, s, v) => {
      if (hh > 5 && hh < 50 && s > 0.2) return fromHsv(214, 0.2, v * 0.96)
      if (s < 0.2 && v > 0.3) return fromHsv(210, 0.06, Math.min(1, v * 1.3))
    })
  },
}
function huedFrame(key, deg) {
  const k = key + '|' + (deg.key || deg)
  if (hued[k]) return hued[k]
  const [sx, sy, w, h] = frames[key]
  const [c, x] = offscreen(w, h)
  x.drawImage(img.sprites, sx, sy, w, h, 0, 0, w, h)
  const d = x.getImageData(0, 0, w, h)
  if (deg.key) {
    dye(d.data, w, h, deg, dyeArea(key, w))
    x.putImageData(d, 0, 0)
    return (hued[k] = c)
  }
  if (typeof deg === 'string') {
    // an unknown name leaves the frame as it is
    if (LOOKS[deg]) LOOKS[deg](d.data, w, h)
    x.putImageData(d, 0, 0)
    return (hued[k] = c)
  }
  const a = (deg * Math.PI) / 180,
    cs = Math.cos(a),
    sn = Math.sin(a)
  const m = [
    0.213 + cs * 0.787 - sn * 0.213,
    0.715 - cs * 0.715 - sn * 0.715,
    0.072 - cs * 0.072 + sn * 0.928,
    0.213 - cs * 0.213 + sn * 0.143,
    0.715 + cs * 0.285 + sn * 0.14,
    0.072 - cs * 0.072 - sn * 0.283,
    0.213 - cs * 0.213 - sn * 0.787,
    0.715 - cs * 0.715 + sn * 0.715,
    0.072 + cs * 0.928 + sn * 0.072,
  ]
  const p = d.data
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue
    const r = p[i],
      g = p[i + 1],
      b = p[i + 2]
    p[i] = r * m[0] + g * m[1] + b * m[2]
    p[i + 1] = r * m[3] + g * m[4] + b * m[5]
    p[i + 2] = r * m[6] + g * m[7] + b * m[8]
  }
  x.putImageData(d, 0, 0)
  return (hued[k] = c)
}
// a whole picture (a face portrait) in a 2P colour, made once per picture and colour
const huedImg = {}
export function imageHue(name, x, y, pal) {
  if (!pal) return image(name, x, y)
  const im = img[name]
  if (!im) return
  const k = name + '|' + pal.key
  if (!huedImg[k]) {
    const [c, cx] = offscreen(im.width, im.height)
    cx.drawImage(im, 0, 0)
    const d = cx.getImageData(0, 0, im.width, im.height)
    dye(d.data, im.width, im.height, pal, dyeArea(name, im.width))
    cx.putImageData(d, 0, 0)
    huedImg[k] = c
  }
  ctx.drawImage(huedImg[k], Math.round(x), Math.round(y))
}
// spr() with the frame's hue turned; the same options (flash still uses the atlas silhouette)
export function sprHue(key, x, y, deg, o = {}) {
  const f = frames[key]
  if (!f || !img.sprites) return
  if (!deg || o.sil) return spr(key, x, y, o)
  const [, , w, h, px, py, dens = 1] = f
  const sc = (o.scale || 1) * (cam ? ZOOM / dens : 1)
  if (!place(x, y, o, w, h, sc)) return
  const a0 = ctx.globalAlpha
  if (o.alpha != null) ctx.globalAlpha = o.alpha
  ctx.drawImage(huedFrame(key, deg), 0, 0, w, h, -px, -py, w, h)
  if (o.flash) {
    ctx.globalAlpha = (o.alpha ?? 1) * o.flash
    ctx.drawImage(silhouette(key, o.flashColor || '#ffffff'), 0, 0, w, h, -px, -py, w, h)
  }
  ctx.globalAlpha = a0
  unplace()
}

// ---------- an outline alone (the player seen through whatever stands in front of her) ----------
// A 1px ring of colour round a frame's solid pixels, with the inside left empty, cached per frame
// and colour. Drawn like spr(): pivot at the feet, world units under the camera.
const outlined = {}
function outlineFrame(key, color) {
  const k = key + '|' + color
  if (outlined[k]) return outlined[k]
  const [sx, sy, w, h] = frames[key]
  const [c, x] = offscreen(w + 2, h + 2)
  const sil = silhouette(key, color)
  for (const [dx, dy] of [
    [0, 1],
    [2, 1],
    [1, 0],
    [1, 2],
  ])
    x.drawImage(sil, 0, 0, w, h, dx, dy, w, h)
  x.globalCompositeOperation = 'destination-out'
  x.drawImage(img.sprites, sx, sy, w, h, 1, 1, w, h)
  return (outlined[k] = c)
}
export function sprOutline(key, x, y, color, o = {}) {
  const f = frames[key]
  if (!f || !img.sprites) return
  const [, , w, h, px, py, dens = 1] = f
  const sc = (o.scale || 1) * (cam ? ZOOM / dens : 1)
  if (!place(x, y, o, w, h, sc)) return
  const a0 = ctx.globalAlpha
  if (o.alpha != null) ctx.globalAlpha = o.alpha
  ctx.drawImage(outlineFrame(key, color), 0, 0, w + 2, h + 2, -px - 1, -py - 1, w + 2, h + 2)
  ctx.globalAlpha = a0
  unplace()
}

// ---------- a solid ellipse outline ----------
// ring() places dots round the curve, which leaves gaps on a wide flat ellipse; this walks the
// rows instead, so the edge of a floor marking is one unbroken pixel line at any size.
export function oval(cx, cy, rx, ry, c) {
  ctx.fillStyle = c
  rx = Math.max(1, sz_(rx))
  ry = Math.max(1, Math.round(sz_(ry)))
  const X = sx_(cx),
    Y = sy_(cy)
  const half = (j) => Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry))))
  for (let j = -ry; j <= ry; j++) {
    const h = half(j)
    // the step to the next row inward is filled, so the curve has no gaps at its flat top and bottom
    const inner = Math.abs(j) === ry ? -1 : half(Math.abs(j) + 1)
    const run = Math.max(1, h - inner)
    if (Math.abs(j) === ry) ctx.fillRect(X - h, Y + j, h * 2, 1)
    else {
      ctx.fillRect(X - h, Y + j, run, 1)
      ctx.fillRect(X + h - run, Y + j, run, 1)
    }
  }
}
