// The 고스트 슬러거 / GHOST SLUGGER wordmark, built from the font as pixel art (v5).
// Chrome Korean lettering with a bevelled face and a deep block extrude, a 2 px ink line, a red
// outer stroke and an ink rim, so it sits like a sticker on any background. Under it a black bat
// carries the English name, with a baseball at the end.
// Output (assets/gen/):
//   logo.png              the title lockup
//   logo_k0..5, logo_bar, logo_seal   the same canvas split into the six syllables, the bat and
//                         the seal (the title slam lands them one by one)
//   logo_s.png            the Korean wordmark alone, small (demo header)
//   name_danbi, name_taejin, warning, theend   chrome words for select, the boss splash, the ending
//   icon-16/32/180/192/512, icon-mask-512, og.jpg   web icons and the share card
import sharp from 'sharp'
import fs from 'node:fs/promises'
import { bdfGlyphs, textBits } from './glyphs.mjs'

const SRC = 'assets/'
const OUT = process.env.LOGO_OUT || 'assets/gen/'
await fs.mkdir(OUT, { recursive: true })
const FONT = SRC + 'BlackHanSans-Regular.ttf'

const INK = [16, 8, 30]
const RED = [220, 38, 58]
const RED_D = [150, 20, 46]
const PAPER = [246, 214, 104]
const CREAM = [255, 246, 224]
const lerp = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, t))))

// ---------- raster helpers ----------
const img = (w, h) => ({ w, h, d: Buffer.alloc(w * h * 4) })
const alphaAt = (m, x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h ? 0 : m.d[(y * m.w + x) * 4 + 3])
const put = (m, x, y, c, a = 255) => {
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) return
  const k = (y * m.w + x) * 4
  m.d[k] = c[0]
  m.d[k + 1] = c[1]
  m.d[k + 2] = c[2]
  m.d[k + 3] = a
}
async function render(text, dpi) {
  const { data, info } = await sharp({
    text: {
      text: `<span foreground="#ffffff">${text}</span>`,
      fontfile: FONT,
      font: 'Black Han Sans',
      dpi,
      rgba: true,
    },
  })
    .raw()
    .toBuffer({ resolveWithObject: true })
  return trim({ w: info.width, h: info.height, d: data })
}
function bounds(m, cut = 20) {
  let l = m.w,
    t = m.h,
    r = -1,
    b = -1
  for (let y = 0; y < m.h; y++)
    for (let x = 0; x < m.w; x++)
      if (alphaAt(m, x, y) > cut) {
        l = Math.min(l, x)
        r = Math.max(r, x)
        t = Math.min(t, y)
        b = Math.max(b, y)
      }
  return { l, t, r, b }
}
function crop(m, l, t, w, h) {
  const o = img(w, h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const sx = l + x,
        sy = t + y
      if (sx < 0 || sy < 0 || sx >= m.w || sy >= m.h) continue
      m.d.copy(o.d, (y * w + x) * 4, (sy * m.w + sx) * 4, (sy * m.w + sx) * 4 + 4)
    }
  return o
}
const trim = (m) => {
  const { l, t, r, b } = bounds(m)
  return crop(m, l, t, r - l + 1, b - t + 1)
}
// slant like a swing, and lift the middle a touch like a jersey arch
function slantArch(m, slant, lift) {
  const S = Math.round(m.h * slant),
    A = Math.round(m.h * lift)
  const o = img(m.w + S, m.h + A)
  for (let y = 0; y < m.h; y++)
    for (let x = 0; x < m.w; x++) {
      const u = (x - m.w / 2) / (m.w / 2)
      const nx = x + Math.round((S * (m.h - y)) / m.h)
      const ny = y + A - Math.round(A * (1 - u * u))
      const k = (y * m.w + x) * 4
      m.d.copy(o.d, (ny * o.w + nx) * 4, k, k + 4)
    }
  return o
}
async function scale(m, w, h) {
  const { data, info } = await sharp(m.d, { raw: { width: m.w, height: m.h, channels: 4 } })
    .resize(w, h, { kernel: 'lanczos3', fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true })
  return { w: info.width, h: info.height, d: data }
}
const toMask = (m, cut = 120) => {
  const s = new Uint8Array(m.w * m.h)
  for (let i = 0; i < s.length; i++) s[i] = m.d[i * 4 + 3] > cut ? 1 : 0
  return { w: m.w, h: m.h, s }
}
const save = (m, file) =>
  sharp(m.d, { raw: { width: m.w, height: m.h, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(file)

// ---------- the lockup ----------
// Layers go into a label map first (with the owner of each pixel: its syllable, then the bat, then
// the seal), then get coloured, so every edge stays a hard pixel edge.
const E = 0,
  FACE = 1,
  EXT = 2,
  EXT_RIM = 3,
  OL = 4, // 2 px ink line
  STROKE = 5, // coloured outer stroke
  RIM = 6, // last ink pixel
  SHADOW = 7,
  BAT = 8,
  BAT_HI = 9,
  BAT_LO = 10,
  BAT_TOP = 11,
  WRAP = 12,
  WRAP_TICK = 13,
  TXT = 14,
  SEAL = 15,
  SEAL_TXT = 16,
  KNOB = 17,
  LEATHER = 18,
  RIM_LIGHT = 19,
  SEAM = 20

// A tilted stitched ball. Sample at the native pixel pitch of each icon.
function ball(x, y, r) {
  const d = Math.hypot(x, y)
  if (d > r) return E
  const u = (0.94 * x + 0.342 * y) / r,
    v = (0.94 * y - 0.342 * x) / r
  const t = Math.abs(u) - (0.36 + 0.78 * v * v)
  const row = v * 4.8 + t * 1.22
  if (Math.abs(t) < 0.06 || (Math.abs(t) < 0.17 && Math.abs(row - Math.round(row)) < 0.2))
    return y - x * 0.25 > r * 0.28 ? SEAM : SEAL
  if (Math.hypot(x / r + 0.25, y / r + 0.29) > 0.99) return d > r - 0.8 && y < r * 0.7 ? RIM_LIGHT : LEATHER
  return Math.hypot(x / r + 0.34, y / r + 0.4) < 0.45 ? RIM_LIGHT : SEAL_TXT
}

const CHROME = {
  hi: [255, 255, 255],
  top: [
    [255, 250, 236],
    [255, 212, 200],
  ],
  horizon: [150, 24, 60],
  low: [
    [255, 104, 52],
    [255, 226, 100],
  ],
  shadeTop: [196, 150, 170],
  shadeLow: [190, 70, 30],
  rim: [112, 64, 170],
  side: [
    [60, 28, 100],
    [26, 12, 50],
  ],
  stroke: RED_D,
}
const RED_CHROME = {
  hi: [255, 236, 236],
  top: [
    [255, 226, 226],
    [255, 128, 140],
  ],
  horizon: [110, 8, 30],
  low: [
    [230, 30, 54],
    [255, 120, 70],
  ],
  shadeTop: [210, 100, 120],
  shadeLow: [130, 20, 30],
  rim: [130, 20, 40],
  side: [
    [80, 10, 26],
    [36, 4, 14],
  ],
  stroke: [255, 207, 63],
}

async function lockup(height, opt = {}) {
  const text = opt.text || '고스트 슬러거'
  const bar = opt.bar !== false
  const seal = opt.seal !== false && bar
  const P = opt.palette || CHROME
  const k = height / 64
  const r = (v) => Math.max(1, Math.round(v * k))
  const syl = [...text.matchAll(/\S/gu)]
  const B = syl.length // owner index of the bat and the seal
  // the face mask, one per syllable: split the flat render at the prefix widths, then slant and
  // scale each part the same way
  const full = await render(text, 1600)
  const cuts = []
  for (let i = 1; i < syl.length; i++)
    cuts.push((await render(text.slice(0, syl[i - 1].index + syl[i - 1][0].length), 1600)).w + 2)
  const slant = opt.slant ?? (opt.text ? 0.16 : 0.238)
  const lift = syl.length > 1 ? (opt.lift ?? 0.05) : 0
  const fh = opt.faceH || r(56)
  const masks = []
  for (let i = 0; i < syl.length; i++) {
    const part = img(full.w, full.h)
    const x0 = i ? cuts[i - 1] : 0,
      x1 = i < cuts.length ? cuts[i] : full.w
    for (let y = 0; y < full.h; y++)
      full.d.copy(part.d, (y * full.w + x0) * 4, (y * full.w + x0) * 4, (y * full.w + x1) * 4)
    const sl = slantArch(part, slant, lift)
    masks.push(toMask(await scale(sl, opt.faceW ?? Math.round((sl.w * fh) / sl.h), fh)))
  }
  const fw = masks[0].w
  const faceOn = (x, y) => {
    if (x < 0 || y < 0 || x >= fw || y >= fh) return -1
    for (let i = 0; i < masks.length; i++) if (masks[i].s[y * fw + x]) return i
    return -1
  }
  const ex = opt.ex ?? r(3),
    ey = opt.ey ?? r(7)
  const ring = opt.ring ?? [2, 2, 1] // ink, stroke, rim widths
  const M = ring[0] + ring[1] + ring[2] + 2 // margin around the solid shape (+ shadow)
  // bat geometry, under the letters
  const batH = r(19),
    batGap = -r(5) // overlaps the bottom of the extrude a little: the bat is in front
  const sealW = seal ? 29 : 0,
    sealH = seal ? 29 : 0
  const fx = M,
    fy = M
  const batY = fy + fh + ey + batGap
  const batX0 = fx + r(2),
    batX1 = fx + fw + ex - (seal ? sealW + 1 : r(4))
  const W0 = Math.max(fx + fw + ex, batX1 + (seal ? sealW + 3 : 0)) + M
  const H0 =
    (bar ? Math.max(batY + batH, batY + Math.round(batH / 2) + Math.ceil(sealH / 2)) : fy + fh + ey) + M
  const L = new Uint8Array(W0 * H0)
  const own = new Uint8Array(W0 * H0)
  const set = (x, y, v, o) => {
    if (x < 0 || y < 0 || x >= W0 || y >= H0) return
    L[y * W0 + x] = v
    own[y * W0 + x] = o
  }
  const at = (x, y) => (x >= 0 && y >= 0 && x < W0 && y < H0 ? L[y * W0 + x] : E)
  // extrude, then the face over it
  for (let y = 0; y < fh; y++)
    for (let x = 0; x < fw; x++) {
      const s = faceOn(x, y)
      if (s < 0) continue
      for (let d = 1; d <= ey; d++) {
        const X = fx + x + Math.round((d * ex) / ey),
          Y = fy + y + d
        if (at(X, Y) === E) set(X, Y, EXT, s)
      }
    }
  for (let y = 0; y < fh; y++)
    for (let x = 0; x < fw; x++) {
      const s = faceOn(x, y)
      if (s >= 0) set(fx + x, fy + y, FACE, s)
    }
  for (let y = 0; y < H0; y++)
    for (let x = 0; x < W0; x++)
      if (at(x, y) === EXT && at(x, y - 1) !== EXT && at(x, y - 1) !== FACE)
        set(x, y, EXT_RIM, own[y * W0 + x])
  // the bat: knob, taped handle, taper, a long barrel with a round cap; the English name rides
  // the barrel
  let batProfile = null
  if (bar) {
    const len = batX1 - batX0
    const hHandle = Math.max(2, Math.round(batH * 0.3)),
      hBarrel = batH
    const knobW = r(5)
    const half = (x) => {
      const u = (x - batX0) / len
      if (x - batX0 < knobW) {
        // the knob: a flat disc, rounded at its outer face
        const t = (x - batX0 + 0.5) / knobW
        return Math.round(hHandle * 0.5 + r(3) * Math.min(1, 0.5 + t * 1.5))
      }
      if (u < 0.3) return Math.round(hHandle / 2)
      if (u < 0.44) {
        const t = (u - 0.3) / 0.14
        return Math.round((hHandle + (hBarrel - hHandle) * t * t * (3 - 2 * t)) / 2)
      }
      // the round cap
      const capR = hBarrel / 2
      const dx = batX1 - x
      if (dx < capR) return Math.round(Math.sqrt(Math.max(0, capR * capR - (capR - dx) ** 2)))
      return Math.round(hBarrel / 2)
    }
    batProfile = half
    const cy = batY + batH / 2
    for (let x = batX0; x <= batX1; x++) {
      const h = half(x)
      const top = Math.round(cy - h),
        bot = Math.round(cy + h) - 1
      for (let y = top; y <= bot; y++) {
        let v = BAT
        if (y === top) v = x - batX0 < knobW ? KNOB : BAT_TOP
        else if (y === top + 1 && (x - batX0) / len > 0.44) v = BAT_HI
        else if (y >= bot - Math.max(1, Math.round(h * 0.35))) v = BAT_LO
        if (x - batX0 < knobW && v === BAT) v = KNOB
        set(x, y, v, B)
      }
    }
    // grip: two gold talisman wraps on the handle with red ticks
    for (const u of [0.12, 0.22]) {
      const wx = Math.round(batX0 + u * len)
      for (let x = wx; x < wx + r(4); x++) {
        const h = half(x)
        for (let y = Math.round(cy - h) - 1; y <= Math.round(cy + h); y++)
          set(x, y, (x - wx) % 2 === 1 && y === Math.round(cy) ? WRAP_TICK : WRAP, B)
      }
    }
    // GHOST SLUGGER on the barrel, sheared to match the letters
    const capH = opt.capH ?? Math.max(7, r(11))
    const en = slantArch(await render('GHOST SLUGGER', 1000), slant, 0)
    const eng = toMask(await scale(en, Math.round((en.w * capH) / en.h), capH), 110)
    const barrel0 = batX0 + Math.round(len * 0.44),
      barrel1 = batX1 - Math.round(batH / 2)
    const tx = Math.round((barrel0 + barrel1) / 2 - eng.w / 2) + r(2)
    const ty = Math.round(cy - eng.h / 2) + (k > 0.8 ? 1 : 0)
    for (let y = 0; y < eng.h; y++)
      for (let x = 0; x < eng.w; x++) if (eng.s[y * eng.w + x]) set(tx + x, ty + y, TXT, B)
    // a 1 px ink line under the text so it holds on the highlight
    for (let y = 0; y < eng.h + 1; y++)
      for (let x = 0; x < eng.w + 1; x++)
        if (
          !eng.s[y * eng.w + x] &&
          ((y > 0 && eng.s[(y - 1) * eng.w + x]) || (x > 0 && y < eng.h && eng.s[y * eng.w + x - 1]))
        )
          if ([BAT, BAT_HI, BAT_TOP, BAT_LO].includes(at(tx + x, ty + y))) set(tx + x, ty + y, BAT_LO, B)
  }
  let sealBox = null
  if (seal) {
    const sx = batX1 + 3,
      sy = Math.round(batY + batH / 2 - sealH / 2)
    sealBox = [sx, sy]
    for (let y = 0; y < sealH; y++)
      for (let x = 0; x < sealW; x++) {
        const v = ball(x - 14, y - 14, 14.4)
        if (v) set(sx + x, sy + y, v, B + 1)
      }
  }
  // rings: ink, stroke, rim; each new pixel takes the owner of the pixel that grew it
  const grow = (v, n) => {
    for (let i = 0; i < n; i++) {
      const add = []
      for (let y = 0; y < H0; y++)
        for (let x = 0; x < W0; x++) {
          if (at(x, y) !== E) continue
          for (const [dx, dy] of [
            [0, -1],
            [-1, 0],
            [1, 0],
            [0, 1],
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ]) {
            const q = at(x + dx, y + dy)
            if (q !== E && q !== SHADOW) {
              add.push([x, y, own[(y + dy) * W0 + x + dx]])
              break
            }
          }
        }
      for (const [x, y, o] of add) set(x, y, v, o)
    }
  }
  grow(OL, ring[0])
  grow(STROKE, ring[1])
  grow(RIM, ring[2])
  // hard drop shadow down-right
  const sh = opt.shadow ?? 2
  const add = []
  for (let y = 0; y < H0; y++)
    for (let x = 0; x < W0; x++)
      if (at(x, y) === E && at(x - sh, y - sh) !== E && at(x - sh, y - sh) !== SHADOW)
        add.push([x, y, own[(y - sh) * W0 + x - sh]])
  for (const [x, y, o] of add) set(x, y, SHADOW, o)

  // paint
  const o = img(W0, H0)
  const layers = Array.from({ length: B + 2 }, () => img(W0, H0))
  const isFace = (x, y) => at(x, y) === FACE
  for (let y = 0; y < H0; y++)
    for (let x = 0; x < W0; x++) {
      const v = at(x, y)
      if (v === E) continue
      let c = INK,
        a = 255
      if (v === SHADOW) {
        c = [8, 4, 18]
        a = 160
      } else if (v === FACE) {
        const t = (y - fy) / fh
        const hz = 0.5
        const topEdge = !isFace(x, y - 1) || !isFace(x - 1, y)
        const lowEdge = !isFace(x, y + 1) || !isFace(x + 1, y)
        if (t < hz) c = lerp(P.top[0], P.top[1], t / hz)
        else if (t < hz + 2 / fh) c = P.horizon
        else if (t < hz + 3 / fh) c = P.low[0]
        else if (t < hz + 4 / fh && fh > 30) c = lerp(P.low[0], [255, 255, 255], 0.55)
        else c = lerp(P.low[0], P.low[1], (t - hz) / (1 - hz))
        // bevel: light from the top left
        if (topEdge) c = P.hi
        else if (lowEdge) c = t < hz ? P.shadeTop : P.shadeLow
      } else if (v === EXT) {
        c = lerp(P.side[0], P.side[1], (y - fy) / (fh + ey))
        if ((y - fy) % 3 === 2) c = lerp(c, INK, 0.35) // metal facets
      } else if (v === EXT_RIM) c = P.rim
      else if (v === STROKE) c = P.stroke
      else if (v === BAT) c = [34, 30, 52]
      else if (v === BAT_TOP) c = [70, 64, 104]
      else if (v === BAT_HI) c = [94, 240, 255]
      else if (v === BAT_LO) c = [18, 14, 30]
      else if (v === KNOB) c = [52, 46, 78]
      else if (v === WRAP) c = PAPER
      else if (v === WRAP_TICK) c = RED
      else if (v === TXT) c = CREAM
      else if (v === SEAL) c = [204, 30, 44]
      else if (v === SEAL_TXT) c = [255, 238, 222]
      else if (v === SEAM) c = [148, 21, 65]
      else if (v === RIM_LIGHT) c = [255, 255, 255]
      else if (v === LEATHER) c = [180, 153, 208]
      put(o, x, y, c, a)
      put(layers[own[y * W0 + x]], x, y, c, a)
    }
  return { o, layers, W: W0, H: H0, face: { x: fx, y: fy, w: fw, h: fh }, bat: { y: batY, h: batH }, sealBox }
}

// ---------- the game's lockups ----------
const big = await lockup(68, { faceW: 256, faceH: 55 })
await save(big.o, OUT + 'logo.png')
for (let i = 0; i < 6; i++) await save(big.layers[i], OUT + 'logo_k' + i + '.png')
await save(big.layers[6], OUT + 'logo_bar.png')
await save(big.layers[7], OUT + 'logo_seal.png')
const small = await lockup(28, {
  faceW: 108,
  faceH: 22,
  bar: false,
  ring: [1, 1, 1],
  ex: 1,
  ey: 3,
  shadow: 1,
})
await save(small.o, OUT + 'logo_s.png')
for (const [id, txt] of [
  ['danbi', '단비'],
  ['taejin', '태진'],
]) {
  const n = await lockup(40, { text: txt, bar: false, lift: 0, ring: [2, 1, 1], ex: 2, ey: 4 })
  await save(n.o, OUT + 'name_' + id + '.png')
}
const warn = await lockup(40, { text: 'WARNING', bar: false, lift: 0, palette: RED_CHROME, ring: [2, 1, 1] })
await save(warn.o, OUT + 'warning.png')
const end = await lockup(40, { text: 'THE END', bar: false, lift: 0, ring: [2, 2, 1] })
await save(end.o, OUT + 'theend.png')

// ---------- web: icons and the share card ----------
// A red diamond behind the stitched ball. Keep the mascot inside the
// inscribed safe circle on Android's round and squircle mask variants.
async function iconArt(size, mask = false) {
  const im = img(size, size)
  const r = size * (mask ? 0.34 : 0.397)
  const shade = {
    [SEAL]: [232, 36, 55],
    [SEAM]: [150, 14, 54],
    [SEAL_TXT]: [255, 241, 208],
    [LEATHER]: [178, 152, 222],
    [RIM_LIGHT]: [255, 255, 255],
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - size / 2,
        dy = y + 0.5 - size / 2
      const d = Math.hypot(dx, dy)
      const base = Math.abs(dx) + Math.abs(dy)
      let c = lerp([49, 22, 82], [10, 6, 24], y / size)
      if (base < size * 0.71) c = RED_D
      if (base < size * 0.67) c = RED
      if (d <= r + Math.ceil(size / 24)) c = INK
      const v = ball(dx, dy, r)
      if (v) c = shade[v]
      put(im, x, y, c)
    }
  return im
}
const up = (m, n) =>
  sharp(m.d, { raw: { width: m.w, height: m.h, channels: 4 } }).resize(m.w * n, m.h * n, {
    kernel: 'nearest',
  })
const master = await iconArt(64)
await up(master, 8)
  .png()
  .toFile(OUT + 'icon-512.png')
await up(master, 3)
  .png()
  .toFile(OUT + 'icon-192.png')
const m60 = await iconArt(60) // 180 = 3 x 60
await up(m60, 3)
  .png()
  .toFile(OUT + 'icon-180.png')
await up(await iconArt(64, true), 8)
  .png()
  .toFile(OUT + 'icon-mask-512.png')
await save(await iconArt(32), OUT + 'icon-32.png')
await save(await iconArt(16), OUT + 'icon-16.png')
await fs.rm(OUT + 'icon-64.png', { force: true })

// Share card 1200x630: the title screen as the game shows it, on one pixel grid. The pixel key art
// (kx_poster, scripts/keyart.mjs) with the title's ink shade down the left, the lockup at 1x and
// the tagline in the game's own bitmap font are laid out on a 480x252 canvas, then blown up 5x
// with nearest neighbour and halved by 2x2 averaging: 2.5x, with every art pixel the same size
// (a plain 2.5x nearest would alternate 2 and 3 px wide columns). The painted poster is the
// fallback when the key art has not been baked.
{
  const CW = 480,
    CH = 252
  const posterFile = (await fs
    .access(OUT + 'kx_poster.png')
    .then(() => true)
    .catch(() => false))
    ? OUT + 'kx_poster.png'
    : OUT + 'poster.png'
  const card = img(CW, CH)
  const base = await sharp(posterFile)
    .removeAlpha()
    .resize(480, 270, { kernel: 'nearest' })
    .extract({ left: 0, top: 0, width: CW, height: CH })
    .raw()
    .toBuffer()
  for (let i = 0; i < CW * CH; i++) {
    card.d.set(base.subarray(i * 3, i * 3 + 3), i * 4)
    card.d[i * 4 + 3] = 255
  }
  // the title's shade: ink in 4 px bands, 0.55 at the left edge to nothing at x 286; a touch deeper
  // here, since a feed thumbnail shows the card at a third of its size
  const SHADE = [5, 4, 14]
  for (let x = 0; x < CW; x++) {
    const f = Math.max(0, 0.62 - (x - (x % 4)) / 460)
    for (let y = 0; y < CH; y++) {
      const k = (y * CW + x) * 4
      for (let c = 0; c < 3; c++) card.d[k + c] = Math.round(card.d[k + c] * (1 - f) + SHADE[c] * f)
    }
  }
  const over = (src, ox, oy) => {
    for (let y = 0; y < src.h; y++)
      for (let x = 0; x < src.w; x++) {
        const a = src.d[(y * src.w + x) * 4 + 3]
        if (!a) continue
        const k = ((oy + y) * CW + ox + x) * 4
        const f = a / 255
        for (let c = 0; c < 3; c++)
          card.d[k + c] = Math.round(card.d[k + c] * (1 - f) + src.d[(y * src.w + x) * 4 + c] * f)
      }
  }
  // the lockup where the title puts it, clear of Danbi's grip on the bat; the tagline under it
  const lx = 12,
    ly = 14
  over(big.o, lx, ly)
  const TAG = 'SWING TILL SUNRISE'
  const tg = await bdfGlyphs('Galmuri11-Bold', TAG)
  const { pts, w } = textBits(tg, TAG, { size: 11, track: 1, space: 4 })
  const tag = img(w + 2, 14)
  for (const [x, y] of pts)
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        if (alphaAt(tag, x + 1 + dx, y + 1 + dy) === 0) put(tag, x + 1 + dx, y + 1 + dy, [5, 4, 14])
  for (const [x, y] of pts) put(tag, x + 1, y + 1, [255, 207, 63])
  over(tag, lx + 8, ly + big.H + 6)
  // 5x nearest, then 2x2 averages
  const X5 = CW * 5,
    Y5 = CH * 5
  const out = Buffer.alloc(1200 * 630 * 3)
  for (let y = 0; y < 630; y++)
    for (let x = 0; x < 1200; x++)
      for (let c = 0; c < 3; c++) {
        let s = 0
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 2; i++) {
            const sx = Math.floor((x * 2 + i) / 5),
              sy = Math.floor((y * 2 + j) / 5)
            s += card.d[(sy * CW + sx) * 4 + c]
          }
        out[(y * 1200 + x) * 3 + c] = Math.round(s / 4)
      }
  if (X5 / 2 !== 1200 || Y5 / 2 !== 630) throw new Error('og: card size')
  await sharp(out, { raw: { width: 1200, height: 630, channels: 3 } })
    // 4:4:4 keeps the red edges from bleeding; under q88 the flat clusters start to ripple, and
    // above it the card passes 400 KB, more than some messengers fetch for a preview
    .jpeg({ quality: 88, chromaSubsampling: '4:4:4', mozjpeg: true })
    .toFile(OUT + 'og.jpg')
}
await fs.rm(OUT + 'og.png', { force: true })
console.log('logo', big.W + 'x' + big.H, 'small', small.W + 'x' + small.H, 'names, warning, icons, og.jpg')
