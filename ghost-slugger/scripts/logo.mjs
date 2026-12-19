// The 귀문타자 / GHOST SLUGGER wordmark, built from the font as pixel art (v5).
// Chrome Korean lettering with a bevelled face and a deep block extrude, a 2 px ink line, a red
// outer stroke and an ink rim, so it sits like a sticker on any background. Under it a black bat
// carries the English name; a red seal at the bat's end stamps 鬼門打者 (打者 = batter), so
// 타자 reads as the hitter and not as typing.
// Output (assets/gen/):
//   logo.png              the title lockup
//   logo_k0..3, logo_bar, logo_seal   the same canvas split into the four syllables, the bat and
//                         the seal (the title slam lands them one by one)
//   logo_s.png            the Korean wordmark alone, small (demo header)
//   name_danbi, name_taejin, warning, theend   chrome words for select, the boss splash, the ending
//   icon-16/32/180/192/512, icon-mask-512, og.jpg   web icons and the share card
import sharp from 'sharp'
import fs from 'node:fs/promises'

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

// The seal's hanja come from the game's own bitmap font (Black Han Sans has no hanja).
async function bdfGlyphs(file, chars) {
  const bdf = await fs.readFile('node_modules/galmuri/dist/' + file + '.bdf', 'utf8')
  const out = {}
  for (const ch of chars) {
    const code = ch.codePointAt(0)
    const m = new RegExp(
      `ENCODING ${code}\\n[\\s\\S]*?BBX (-?\\d+) (-?\\d+) (-?\\d+) (-?\\d+)\\s+BITMAP\\s+([\\s\\S]*?)ENDCHAR`
    ).exec(bdf)
    const [bw, bh] = [+m[1], +m[2]]
    const rows = m[5].trim().split(/\s+/)
    const bits = []
    rows.forEach((hex, y) => {
      const v = parseInt(hex, 16),
        n = hex.length * 4
      for (let x = 0; x < bw; x++) if (v & (1 << (n - 1 - x))) bits.push([x, y])
    })
    out[ch] = { w: bw, h: bh, bits }
  }
  return out
}
const HANJA = await bdfGlyphs('Galmuri11', '鬼門打者')
const TAL = { 9: await bdfGlyphs('Galmuri9', '勅令'), 11: await bdfGlyphs('Galmuri11', '勅令') }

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
  KNOB = 17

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
  const text = opt.text || '귀문타자'
  const bar = opt.bar !== false
  const seal = opt.seal !== false && bar
  const P = opt.palette || CHROME
  const k = height / 64
  const r = (v) => Math.max(1, Math.round(v * k))
  const syl = [...text]
  const B = syl.length // owner index of the bat and the seal
  // the face mask, one per syllable: split the flat render at the prefix widths, then slant and
  // scale each part the same way
  const full = await render(text, 1600)
  const cuts = []
  for (let i = 1; i < syl.length; i++) cuts.push((await render(syl.slice(0, i).join(''), 1600)).w + 2)
  const slant = opt.slant ?? 0.16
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
    masks.push(toMask(await scale(sl, Math.round((sl.w * fh) / sl.h), fh)))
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
  // two 11 px glyph columns, a 1 px gap and a 1 px margin inside a 1 px carved frame
  const sealW = seal ? 29 : 0,
    sealH = seal ? 31 : 0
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
  // the seal: 鬼門 down the right column, 打者 down the left, white on vermilion, stamped at
  // the bat's end
  let sealBox = null
  if (seal) {
    const sx = batX1 + 3,
      sy = Math.round(batY + batH / 2 - sealH / 2)
    sealBox = [sx, sy]
    for (let y = 0; y < sealH; y++)
      for (let x = 0; x < sealW; x++) {
        // worn corners
        if ((x === 0 || x === sealW - 1) && (y === 0 || y === sealH - 1)) continue
        set(sx + x, sy + y, SEAL, B + 1)
      }
    const cell = (ch, cx, cy) => {
      const gl = HANJA[ch]
      for (const [x, y] of gl.bits) set(sx + cx + x, sy + cy + y, SEAL_TXT, B + 1)
    }
    // inner frame line, like a carved border
    for (let x = 1; x < sealW - 1; x++) {
      set(sx + x, sy + 1, SEAL_TXT, B + 1)
      set(sx + x, sy + sealH - 2, SEAL_TXT, B + 1)
    }
    for (let y = 1; y < sealH - 1; y++) {
      set(sx + 1, sy + y, SEAL_TXT, B + 1)
      set(sx + sealW - 2, sy + y, SEAL_TXT, B + 1)
    }
    cell('鬼', 15, 3)
    cell('門', 15, 16)
    cell('打', 3, 3)
    cell('者', 3, 16)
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
      put(o, x, y, c, a)
      put(layers[own[y * W0 + x]], x, y, c, a)
    }
  return { o, layers, W: W0, H: H0, face: { x: fx, y: fy, w: fw, h: fh }, bat: { y: batY, h: batH }, sealBox }
}

// ---------- the game's lockups ----------
const big = await lockup(68)
await save(big.o, OUT + 'logo.png')
for (let i = 0; i < 4; i++) await save(big.layers[i], OUT + 'logo_k' + i + '.png')
await save(big.layers[4], OUT + 'logo_bar.png')
await save(big.layers[5], OUT + 'logo_seal.png')
const small = await lockup(28, { bar: false, ring: [1, 1, 1], ex: 1, ey: 3, shadow: 1 })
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
// The icon is 귀 in the same chrome on the night sky with the red moon, full bleed (the platform
// rounds the corners). Large sizes are an exact integer blow-up of a 64 px master; 32 and 16 are
// drawn at their own size with a thin line and no extrude so the glyph survives.
async function iconArt(size, o = {}) {
  const gl = await lockup(o.glyphH ?? Math.round(size * 0.74), {
    text: '귀',
    bar: false,
    slant: 0.1,
    ring: o.ring ?? [1, 1, 1],
    ex: o.ex ?? Math.max(1, Math.round(size / 40)),
    ey: o.ey ?? Math.max(1, Math.round(size / 18)),
    shadow: o.shadow ?? 1,
    faceH: o.faceH,
  })
  const g = gl.o
  const im = img(size, size)
  const mx = size * (o.moonX ?? 0.7),
    my = size * (o.moonY ?? 0.3),
    mr = size * (o.moonR ?? 0.24)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - mx, y + 0.5 - my)
      let c = lerp([34, 18, 66], [8, 5, 20], y / size)
      if (o.moon !== false && d < mr) c = d > mr - Math.max(1, size / 32) ? [255, 96, 104] : RED
      put(im, x, y, c)
    }
  const ox = Math.round((size - g.w) / 2) + (o.dx ?? -Math.round(size / 24)),
    oy = Math.round((size - g.h) / 2) + (o.dy ?? 0)
  for (let y = 0; y < g.h; y++)
    for (let x = 0; x < g.w; x++) {
      const k = (y * g.w + x) * 4
      const a = g.d[k + 3]
      const X = ox + x,
        Y = oy + y
      if (!a || X < 0 || Y < 0 || X >= size || Y >= size) continue
      const b = (Y * size + X) * 4,
        f = a / 255
      for (let c = 0; c < 3; c++) im.d[b + c] = Math.round(im.d[b + c] * (1 - f) + g.d[k + c] * f)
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
// maskable: everything that matters inside the safe circle (radius 40%), the sky runs to the
// edges; the moon sits whole behind the glyph so no sliver of it peeks out at a mask's edge
const mask = await iconArt(64, { glyphH: 36, moonR: 0.37, moonX: 0.5, moonY: 0.5, dx: 0 })
await up(mask, 8)
  .png()
  .toFile(OUT + 'icon-mask-512.png')
await save(
  await iconArt(32, { glyphH: 25, ring: [1, 0, 0], ex: 1, ey: 1, shadow: 0, moonR: 0.22 }),
  OUT + 'icon-32.png'
)
await save(
  await iconArt(16, { glyphH: 14, ring: [1, 0, 0], ex: 0, ey: 1, shadow: 0, moon: false, dy: 0 }),
  OUT + 'icon-16.png'
)
await fs.rm(OUT + 'icon-64.png', { force: true })

// The talismans on the poster's bat carry glyph soup from the image tool. On the share card each
// one is wiped back to its paper and stamped with real hanja from the game's bitmap font (勅令,
// 'by order'), in talisman red, at a whole-pixel scale, turned to the paper's lean.
// box: card pixels around the paper; s: glyph scale; lean: degrees, clockwise
const TALISMANS = [
  { box: [1012, 326, 1092, 406], text: '勅令', font: 11, s: 2, lean: -3 }, // on the barrel
  // by the grip, in the red light: its paper runs darker
  { box: [648, 284, 702, 350], text: '勅令', font: 9, s: 2, lean: 0, paper: [175, 75] },
  { box: [1118, 358, 1166, 442], text: '勅令', font: 9, s: 2, lean: 12 }, // hanging off the bat
  // flying edge-on, top right: too steep for a pixel glyph to survive the turn, so it is only wiped
  { box: [1128, 272, 1198, 316], text: '', font: 9, s: 2, lean: 0 },
  { box: [1128, 470, 1190, 534], text: '令', font: 9, s: 2, lean: 36 }, // flying, low right
]
function fixTalisman(d, W, { box: [x0, y0, x1, y1], text, font, s, lean, paper: [pr, pg] = [165, 100] }) {
  const k = (x, y) => (y * W + x) * 3
  const paper = (q) => d[q] > pr && d[q + 1] > pg && d[q + 2] < 150 && d[q] - d[q + 2] > 70
  // red strokes, and the near-black ones the tool laid over them
  const isInk = (q) =>
    !paper(q) &&
    ((d[q] > 80 && d[q] - d[q + 1] > 45) || (d[q] + d[q + 1] + d[q + 2] < 150 && d[q] >= d[q + 2]))
  // the paper's extent, row by row and column by column; marks are only wiped inside both
  const rows = {},
    cols = {}
  let sx = 0,
    sy = 0,
    n = 0
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++)
      if (paper(k(x, y))) {
        const r = (rows[y] ||= [x, x]),
          c = (cols[x] ||= [y, y])
        r[0] = Math.min(r[0], x)
        r[1] = Math.max(r[1], x)
        c[0] = Math.min(c[0], y)
        c[1] = Math.max(c[1], y)
        sx += x
        sy += y
        n++
      }
  const inside = (x, y) =>
    rows[y] && cols[x] && x > rows[y][0] && x < rows[y][1] && y > cols[x][0] && y < cols[x][1]
  let todo = []
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) if (inside(x, y) && isInk(k(x, y))) todo.push([x, y])
  const done = new Set()
  for (let pass = 0; pass < 12 && todo.length; pass++) {
    const next = [],
      fill = []
    for (const [x, y] of todo) {
      const m = [0, 0, 0]
      let c = 0
      for (let j = -3; j <= 3; j++)
        for (let i = -3; i <= 3; i++) {
          const q = k(x + i, y + j)
          if (!paper(q) && !done.has(q)) continue
          m[0] += d[q]
          m[1] += d[q + 1]
          m[2] += d[q + 2]
          c++
        }
      if (c >= 4) fill.push([k(x, y), m.map((v) => Math.round(v / c))])
      else next.push([x, y])
    }
    for (const [q, m] of fill) {
      d[q] = m[0]
      d[q + 1] = m[1]
      d[q + 2] = m[2]
      done.add(q)
    }
    todo = next
  }
  // stamp the glyphs, stacked, centred on the paper, sampled nearest through the lean
  if (!text) return
  const gl = [...text].map((ch) => TAL[font][ch])
  const gw = Math.max(...gl.map((g) => g.w)),
    gap = 2
  const th = gl.reduce((a, g) => a + g.h, 0) + gap * (gl.length - 1)
  const bit = new Uint8Array(gw * th)
  let oy = 0
  for (const g of gl) {
    for (const [x, y] of g.bits) bit[(oy + y) * gw + x + ((gw - g.w) >> 1)] = 1
    oy += g.h + gap
  }
  const cx = sx / n,
    cy = sy / n
  const a = (lean * Math.PI) / 180,
    ca = Math.cos(a),
    sa = Math.sin(a)
  const R = Math.ceil(Math.hypot(gw, th) * s)
  for (let y = Math.floor(cy - R); y <= cy + R; y++)
    for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const dx = x + 0.5 - cx,
        dy = y + 0.5 - cy
      const u = (dx * ca + dy * sa) / s + gw / 2,
        v = (-dx * sa + dy * ca) / s + th / 2
      const bx = Math.floor(u),
        by = Math.floor(v)
      if (bx < 0 || by < 0 || bx >= gw || by >= th || !bit[by * gw + bx]) continue
      const q = k(x, y)
      d[q] = 172
      d[q + 1] = 26
      d[q + 2] = 30
    }
}

// share card 1200x630: the source painting resampled once with lanczos, the logo at exactly 2x
{
  const raw = await sharp(SRC + 'poster.png')
    .removeAlpha()
    .resize(1200, 675, { kernel: 'lanczos3' })
    .raw()
    .toBuffer()
  for (const t of TALISMANS) fixTalisman(raw, 1200, t)
  if (process.env.LOGO_DEBUG)
    await sharp(raw, { raw: { width: 1200, height: 675, channels: 3 } })
      .png()
      .toFile(OUT + 'og_poster.png')
  const poster = await sharp(raw, { raw: { width: 1200, height: 675, channels: 3 } })
    .extract({ left: 0, top: 0, width: 1200, height: 630 })
    .modulate({ brightness: 0.92 })
    .png()
    .toBuffer()
  // darken the left so the logo holds, as the title screen does
  const shade = img(1200, 630)
  for (let y = 0; y < 630; y++)
    for (let x = 0; x < 1200; x++) put(shade, x, y, [5, 4, 14], Math.round(255 * Math.max(0, 0.6 - x / 1100)))
  const n = 2
  const lg = await up(big.o, n).png().toBuffer()
  const tag = await sharp({
    text: {
      text: '<span foreground="#fff6e0" letter_spacing="2048">SWING TILL SUNRISE</span>',
      fontfile: FONT,
      font: 'Black Han Sans',
      dpi: 220,
      rgba: true,
    },
  })
    .png()
    .toBuffer()
  const tagMeta = await sharp(tag).metadata()
  // a hard ink outline for the tagline: the same text in ink, offset in 8 directions
  const tagInk = await sharp(tag).linear([0, 0, 0, 1], [16, 8, 30, 0]).png().toBuffer()
  const lx = 60,
    ly = 70
  const ty = ly + big.H * n + 18
  const comps = [
    {
      input: await sharp(shade.d, { raw: { width: 1200, height: 630, channels: 4 } })
        .png()
        .toBuffer(),
      left: 0,
      top: 0,
    },
  ]
  for (const [dx, dy] of [
    [-3, 0],
    [3, 0],
    [0, -3],
    [0, 3],
    [-3, -3],
    [3, 3],
    [-3, 3],
    [3, -3],
  ])
    comps.push({ input: tagInk, left: lx + 30 + dx, top: ty + dy })
  comps.push({ input: tag, left: lx + 30, top: ty })
  comps.push({ input: lg, left: lx, top: ly })
  await sharp(poster)
    .composite(comps)
    // 4:4:4 keeps the red edges from bleeding; a PNG of a painting is five times the bytes
    .jpeg({ quality: 90, chromaSubsampling: '4:4:4', mozjpeg: true })
    .toFile(OUT + 'og.jpg')
  if (tagMeta.width > 900) console.log('og: tagline too wide', tagMeta.width)
}
await fs.rm(OUT + 'og.png', { force: true })
console.log('logo', big.W + 'x' + big.H, 'small', small.W + 'x' + small.H, 'names, warning, icons, og.jpg')
