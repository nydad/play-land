// Taejin cast into a painted still (the sunrise in art.mjs, the last home run in story.mjs): a frame
// of the hi-res sheet at the painting's own density, relit to the scene's light. His jacket keeps
// its hue through the relight (only its lightness follows the light), so the ending can still dye
// it into the run's 2P colour: the scene draws the still, then the _jk layer keyart.mjs cuts from it
// through gfx imageHue, which turns only the pixels in the colour's band.
import sharp from 'sharp'

const SHEET = 'assets/jin.png'
// the sheet's cells, as art.mjs measures them (jin shares hero's grid): row starts, row ends,
// column bounds per row
const ROWS = [0, 314, 624, 933]
const ROW_END = [305, 624, 933, 1254]
const COLS = [
  [0, 315, 620, 950],
  [0, 301, 615, 963],
  [0, 300, 618, 957],
  [0, 326, 608, 949],
]
// Taejin's 2P band (src/data/palettes.js): teal, saturation 0.3 and up
const BAND = [172, 208, 0.3]

const luma = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
function inBand([r, g, b]) {
  r /= 255
  g /= 255
  b /= 255
  const mx = Math.max(r, g, b),
    mn = Math.min(r, g, b),
    d = mx - mn,
    l = (mx + mn) / 2
  if (!d || l < 0.04) return false
  if (d / (1 - Math.abs(2 * l - 1)) < BAND[2]) return false
  let h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  h *= 60
  return h >= BAND[0] && h < BAND[1]
}

// one frame of the sheet, cut to its opaque box (alpha over 60), optionally flopped, scaled so it
// stands `height` pixels tall. Never scaled up.
export async function jinFrame(row, col, height, flop = false) {
  const { data, info } = await sharp(SHEET).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const x0 = COLS[row][col],
    x1 = COLS[row][col + 1] ?? info.width,
    y0 = ROWS[row],
    y1 = ROW_END[row]
  let l = x1,
    t = y1,
    r = x0,
    b = y0
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++)
      if (data[(y * info.width + x) * 4 + 3] > 60) {
        l = Math.min(l, x)
        r = Math.max(r, x)
        t = Math.min(t, y)
        b = Math.max(b, y)
      }
  const w = r - l + 1,
    h = b - t + 1
  if (height > h) throw new Error('jinFrame: would upscale ' + h + ' -> ' + height)
  let img = sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).extract({
    left: l,
    top: t,
    width: w,
    height: h,
  })
  if (flop) img = sharp(await img.flop().raw().toBuffer(), { raw: { width: w, height: h, channels: 4 } })
  const out = await img
    .resize(Math.round((w * height) / h), height, { kernel: 'lanczos3', fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true })
  return { w: out.info.width, h: out.info.height, d: out.data }
}

// Lay fig onto img (raw RGBA or RGB, `ch` channels) with its top-left at ox, oy. The light comes
// from the figure's left: each row is lit from its first opaque pixel and falls into shade across
// it; a rim of `rim` runs down the lit edge. Everything else is tinted by `warm` and pulled toward
// `shade`. Returns the figure's footprint (1 where it is mostly opaque), for the dye layer.
export function cast(img, ch, fig, ox, oy, { warm, shade, shadeK, litK, rim, rimK }) {
  const A = (x, y) => (x < 0 || y < 0 || x >= fig.w || y >= fig.h ? 0 : fig.d[(y * fig.w + x) * 4 + 3])
  const P = (x, y) => [0, 1, 2].map((i) => fig.d[(y * fig.w + x) * 4 + i])
  const foot = new Uint8Array(img.w * img.h)
  for (let y = 0; y < fig.h; y++) {
    let first = -1,
      last = -1
    for (let x = 0; x < fig.w; x++)
      if (A(x, y) > 60) {
        if (first < 0) first = x
        last = x
      }
    for (let x = 0; x < fig.w; x++) {
      const a = A(x, y)
      if (a < 8) continue
      const X = ox + x,
        Y = oy + y
      if (X < 0 || Y < 0 || X >= img.w || Y >= img.h) continue
      const lit =
        first < 0 ? 0 : Math.max(0, Math.min(1, 1 - (x - first) / (Math.max(1, last - first) * 0.55)))
      const src = P(x, y)
      let c = src.map((v, i) => Math.min(255, v * warm[i]))
      c = mix(c, shade, shadeK * (1 - lit * litK))
      let edge = 0
      for (let n = 1; n <= 5; n++)
        if (A(x - n, y) < 60 || A(x - n, y - n) < 60) {
          edge = 1 - (n - 1) / 5
          break
        }
      c = mix(c, rim, edge * rimK)
      // the jacket: the same lightness, its own hue (the rim of light stays the light's colour)
      if (edge < 0.4 && inBand(src)) {
        const k = luma(c) / Math.max(1, luma(src))
        c = src.map((v) => Math.min(255, v * k))
      }
      const q = (Y * img.w + X) * ch
      for (let i = 0; i < 3; i++) img.d[q + i] = Math.round(img.d[q + i] + (c[i] - img.d[q + i]) * (a / 255))
      if (a > 128) foot[Y * img.w + X] = 1
    }
  }
  return foot
}

// Skin, for backlit(): warm hues, some colour, neither ink nor highlight
function isSkin([r, g, b]) {
  r /= 255
  g /= 255
  b /= 255
  const mx = Math.max(r, g, b),
    mn = Math.min(r, g, b),
    d = mx - mn,
    l = (mx + mn) / 2
  if (!d || mx !== r) return false
  const h = (((g - b) / d + 6) % 6) * 60
  return h >= 8 && h < 40 && d / (1 - Math.abs(2 * l - 1)) > 0.25 && l > 0.3 && l < 0.85
}

// Lay fig onto img lit from behind, as cast() does but for a figure standing against a bright
// source with the night in front of him. The edge is lit by what stands behind it: each outline
// pixel facing up and left takes the brightest of the picture a few pixels out that way, so sparks
// give a bright warm edge and the dark city none (no band all down one side). `fill` is the city's
// glow on the side facing it; skin keeps out of the deepest shade so the face reads. Returns the
// footprint, as cast() does.
export function backlit(img, ch, fig, ox, oy, o) {
  const { warm, shade, shadeK, fill, fillSpan, fillK, skinKeep, rim, rimK, rimW, bgLo, bgHi } = o
  const A = (x, y) => (x < 0 || y < 0 || x >= fig.w || y >= fig.h ? 0 : fig.d[(y * fig.w + x) * 4 + 3])
  const P = (x, y) => [0, 1, 2].map((i) => fig.d[(y * fig.w + x) * 4 + i])
  // the picture behind, before the figure lands on it
  const bg = Uint8Array.from(img.d)
  const foot = new Uint8Array(img.w * img.h)
  for (let y = 0; y < fig.h; y++) {
    let first = -1,
      last = -1
    for (let x = 0; x < fig.w; x++)
      if (A(x, y) > 60) {
        if (first < 0) first = x
        last = x
      }
    const span = Math.max(1, last - first)
    for (let x = 0; x < fig.w; x++) {
      const a = A(x, y)
      if (a < 8) continue
      const X = ox + x,
        Y = oy + y
      if (X < 0 || Y < 0 || X >= img.w || Y >= img.h) continue
      const src = P(x, y)
      const lf = luma(src) / 255
      // the front: the city's glow on the right of each row, fading across him
      const fl = first < 0 ? 0 : Math.max(0, Math.min(1, 1 - (last - x) / (span * fillSpan)))
      let c = src.map((v, i) => Math.min(255, v * warm[i]))
      c = mix(c, shade, shadeK * (1 - fl * fillK) * (isSkin(src) ? skinKeep : 1))
      c = c.map((v, i) => Math.min(255, v + fill[i] * fl * (0.3 + 0.7 * lf)))
      // the back: an edge toward the upper left, within rimW pixels
      let edge = 0
      for (let n = 1; n <= rimW; n++)
        if (A(x - n, y) < 60 || A(x - n, y - n) < 60 || A(x, y - n) < 60) {
          edge = 1 - (n - 1) / rimW
          break
        }
      if (edge > 0) {
        let best = [0, 0, 0]
        for (const [dx, dy] of [
          [-3, -3],
          [-5, -2],
          [-2, -5],
          [-6, -6],
          [-4, 0],
          [0, -4],
        ]) {
          const XX = X + dx,
            YY = Y + dy
          if (XX < 0 || YY < 0 || XX >= img.w || YY >= img.h || A(x + dx, y + dy) > 60) continue
          const q = (YY * img.w + XX) * ch
          const b = [bg[q], bg[q + 1], bg[q + 2]]
          if (luma(b) > luma(best)) best = b
        }
        const str = Math.max(0, Math.min(1, (luma(best) / 255 - bgLo) / (bgHi - bgLo)))
        // the surface just inside the edge, lit up: the outline turns to light, not to a stroke
        let inner = src
        for (let n = 1; n <= 3; n++)
          if (A(x + n, y + 1) > 200) {
            const q = P(Math.min(fig.w - 1, x + n), Math.min(fig.h - 1, y + 1))
            if (luma(q) > luma(inner)) inner = q
          }
        const glow = mix(best, rim, 0.35).map((v) => Math.min(255, v * 1.15))
        const lit = mix(
          inner.map((v) => Math.min(255, v * 1.3 + 50)),
          glow,
          0.8
        )
        c = mix(c, lit, edge * str * rimK)
      }
      // the jacket: the same lightness, its own hue, so the 2P dye still finds it
      if (edge < 0.4 && inBand(src)) {
        const k = luma(c) / Math.max(1, luma(src))
        c = src.map((v) => Math.min(255, v * k))
      }
      const q = (Y * img.w + X) * ch
      for (let i = 0; i < 3; i++) img.d[q + i] = Math.round(img.d[q + i] + (c[i] - img.d[q + i]) * (a / 255))
      if (a > 128) foot[Y * img.w + X] = 1
    }
  }
  return foot
}
