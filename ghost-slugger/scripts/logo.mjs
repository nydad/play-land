// The 귀문타자 / GHOST SLUGGER wordmark, built from the font as pixel art.
// 90s arcade chrome: slanted Korean lettering with a split chrome face and a block extrude,
// a red ribbon under it carrying the English name with ball-seam stitches, and a paper
// talisman pinned to the last letter.
// Output (assets/gen/): logo.png (title), logo_s.png (small: demo, loading).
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
const PAPER_D = [208, 160, 64]
const lerp = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))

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
function trim(m, cut = 20) {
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
  const o = img(r - l + 1, b - t + 1)
  for (let y = 0; y < o.h; y++)
    m.d.copy(o.d, y * o.w * 4, ((t + y) * m.w + l) * 4, ((t + y) * m.w + r + 1) * 4)
  return o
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
const on = (k, x, y) => x >= 0 && y >= 0 && x < k.w && y < k.h && k.s[y * k.w + x] === 1
const save = (m, file) =>
  sharp(m.d, { raw: { width: m.w, height: m.h, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(file)

// ---------- the lockup ----------
// Layers are painted into a label map first, then coloured, so edges stay crisp.
const E = 0,
  OUTL = 1,
  EXT = 2,
  EXT_RIM = 3,
  FACE = 4,
  RIB = 5,
  RIB_D = 6,
  RIB_TXT = 7,
  STITCH = 8,
  SHADOW = 9

async function lockup(height, opt = {}) {
  const text = opt.text || '귀문타자'
  const ribbon = opt.ribbon !== false
  const tag = opt.tag !== false
  const k = height / 64
  const r = (v) => Math.max(1, Math.round(v * k))
  const kr = slantArch(await render(text, 1600), opt.slant ?? 0.16, text.length > 1 ? 0.05 : 0)
  const fh = r(50)
  const face = toMask(await scale(kr, Math.round((kr.w * fh) / kr.h), fh))
  const en = await render('GHOST SLUGGER', 1000)
  const eh = r(9)
  const eng = toMask(await scale(en, Math.round((en.w * eh) / en.h), eh), 105)
  const ex = r(2),
    ey = r(5)
  const pad = r(4)
  const ribH = r(14)
  const W0 = face.w + ex + pad * 2 + r(6)
  const ribTop = pad + face.h + ey - r(2)
  const H0 = ribbon ? ribTop + ribH + pad + r(3) : pad * 2 + face.h + ey + r(2)
  const L = new Uint8Array(W0 * H0)
  const set = (x, y, v) => x >= 0 && y >= 0 && x < W0 && y < H0 && (L[y * W0 + x] = v)
  const at = (x, y) => (x >= 0 && y >= 0 && x < W0 && y < H0 ? L[y * W0 + x] : E)
  const fx = pad,
    fy = pad
  // ribbon first (it sits behind the letters' extrude), rising slightly to the right, notched tails
  const rx0 = fx + r(6),
    rx1 = fx + face.w + ex - r(2)
  const ribY = (x) => ribTop + Math.round(((rx1 - x) / (rx1 - rx0)) * r(2))
  for (let x = rx0 - r(6); ribbon && x <= rx1 + r(6); x++) {
    const top = ribY(Math.max(rx0, Math.min(rx1, x)))
    const endD = x < rx0 ? rx0 - x : x > rx1 ? x - rx1 : 0
    const notch = endD ? Math.abs(endD - r(6) / 2) < r(1.5) && false : false
    for (let y = top; y < top + ribH; y++) {
      if (endD) {
        // swallowtail ends
        const mid = top + ribH / 2
        if (Math.abs(y - mid) < endD - r(1)) continue
      }
      if (notch) continue
      set(x, y, y >= top + ribH - r(3) ? RIB_D : RIB)
    }
  }
  // extrude and face
  for (let y = 0; y < face.h; y++)
    for (let x = 0; x < face.w; x++)
      if (on(face, x, y))
        for (let d = 1; d <= ey; d++) set(fx + x + Math.round((d * ex) / ey), fy + y + d, EXT)
  for (let y = 0; y < face.h; y++)
    for (let x = 0; x < face.w; x++) if (on(face, x, y)) set(fx + x, fy + y, FACE)
  for (let y = 0; y < H0; y++)
    for (let x = 0; x < W0; x++)
      if (at(x, y) === EXT && at(x, y - 1) !== EXT && at(x, y - 1) !== FACE && at(x, y - 1) !== EXT_RIM)
        set(x, y, EXT_RIM)
  // English on the ribbon, following its slope
  const tx0 = Math.round((rx0 + rx1) / 2 - eng.w / 2)
  for (let y = 0; ribbon && y < eng.h; y++)
    for (let x = 0; x < eng.w; x++)
      if (on(eng, x, y)) {
        const px = tx0 + x
        set(px, ribY(px) + Math.round((ribH - r(3) - eng.h) / 2) + y, RIB_TXT)
      }
  // ball-seam stitches along the ribbon's top and bottom edges, between the letters
  for (let x = rx0 - r(3); x < rx1 + r(3); x += r(5)) {
    for (const yy of [
      ribY(Math.max(rx0, Math.min(rx1, x))) + r(1.5),
      ribY(Math.max(rx0, Math.min(rx1, x))) + ribH - r(4.5),
    ]) {
      if (at(x, yy) === RIB || at(x, yy) === RIB_D) {
        set(x, yy, STITCH)
        if (at(x + 1, yy - 1) === RIB) set(x + 1, yy - 1, STITCH)
      }
    }
  }
  // outline: one ink pixel around everything solid, two below the letters for weight
  const solid = (x, y) => at(x, y) >= EXT && at(x, y) !== SHADOW
  const grow = []
  for (let y = 0; y < H0; y++)
    for (let x = 0; x < W0; x++)
      if (
        at(x, y) === E &&
        (solid(x - 1, y) ||
          solid(x + 1, y) ||
          solid(x, y - 1) ||
          solid(x, y + 1) ||
          solid(x - 1, y - 1) ||
          solid(x + 1, y - 1))
      )
        grow.push([x, y])
  for (const [x, y] of grow) set(x, y, OUTL)
  // hard drop shadow down-right, so it lifts off any background
  const shadow = []
  for (let y = 0; y < H0; y++)
    for (let x = 0; x < W0; x++)
      if (at(x, y) === E && at(x - r(2), y - r(2)) !== E && at(x - r(2), y - r(2)) !== SHADOW)
        shadow.push([x, y])
  for (const [x, y] of shadow) set(x, y, SHADOW)

  // paint: chrome face split by a red horizon, warm below like the sky over the river
  const o = img(W0, H0)
  for (let y = 0; y < H0; y++)
    for (let x = 0; x < W0; x++) {
      const v = at(x, y)
      if (v === E) continue
      if (v === SHADOW) {
        put(o, x, y, [8, 4, 18], 150)
        continue
      }
      let c = INK
      if (v === FACE) {
        const t = (y - fy) / face.h
        const topEdge = at(x, y - 1) !== FACE
        if (topEdge) c = [255, 255, 255]
        else if (t < 0.48) c = lerp([255, 250, 236], [255, 214, 196], t / 0.48)
        else if (t < 0.48 + 2 / face.h) c = [150, 24, 60]
        else c = lerp([255, 112, 56], [255, 222, 96], (t - 0.5) / 0.5)
      } else if (v === EXT) c = lerp([58, 26, 96], [28, 12, 52], Math.min(1, (y - fy) / (face.h + ey)))
      else if (v === EXT_RIM) c = [112, 64, 170]
      else if (v === RIB) c = RED
      else if (v === RIB_D) c = RED_D
      else if (v === RIB_TXT) c = [255, 246, 224]
      else if (v === STITCH) c = [255, 206, 206]
      put(o, x, y, c)
    }
  // the talisman: a paper strip on a string from the top of the last letter, a little crooked
  const tw = r(8),
    th = r(24)
  const tagX = fx + face.w - r(12),
    tagY = fy - r(1)
  const lean = (y) => Math.round((y / th) * r(2))
  for (let y = -1; tag && y <= th; y++)
    for (let x = -1; x <= tw; x++) {
      const sx = tagX + x + lean(y),
        sy = tagY + y
      const edge = x === -1 || y === -1 || x === tw || y === th
      if (edge) {
        put(o, sx, sy, INK)
        continue
      }
      let c = x === tw - 1 ? PAPER_D : PAPER
      // seal box near the top, then a brush stroke running down
      const box = y >= r(2) && y <= r(7) && (x === r(1) || x === tw - 1 - r(1) || y === r(2) || y === r(7))
      const inner = y === r(4.5) && x > r(1) && x < tw - 1 - r(1)
      const stroke =
        y > r(9) &&
        y < th - r(2) &&
        Math.abs(x - (tw / 2 - 0.5 + Math.sin(y * 0.7) * r(1.2))) < 0.75 * Math.max(1, k)
      const tick = y > r(10) && y < th - r(3) && y % r(4) === 0 && Math.abs(x - tw / 2) < r(2)
      if (box || inner || stroke || tick) c = RED
      put(o, sx, sy, c)
    }
  // torn bottom edge
  for (let x = 0; tag && x < tw; x += 2) put(o, tagX + x + lean(th), tagY + th, [0, 0, 0], 0)
  return o
}

const big = await lockup(72)
await save(big, OUT + 'logo.png')
const small = await lockup(30)
await save(small, OUT + 'logo_s.png')

// ---------- web: icons and the share card ----------
// the icon is the first syllable in the same chrome, on a night-sky badge with the red moon
async function icon(size) {
  const g = await lockup(Math.round(size * 0.7), { text: '귀', ribbon: false, tag: false, slant: 0.1 })
  const o = img(size, size)
  const R = size / 2
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      // rounded square
      const qx = Math.max(0, Math.abs(x + 0.5 - R) - R * 0.72),
        qy = Math.max(0, Math.abs(y + 0.5 - R) - R * 0.72)
      if (Math.hypot(qx, qy) > R * 0.28) continue
      const moon = Math.hypot(x - size * 0.68, y - size * 0.3) < size * 0.26
      put(o, x, y, moon ? [150, 20, 46] : lerp([30, 16, 60], [10, 6, 22], y / size))
    }
  const ox = Math.round((size - g.w) / 2),
    oy = Math.round((size - g.h) / 2) + Math.round(size * 0.02)
  for (let y = 0; y < g.h; y++)
    for (let x = 0; x < g.w; x++) {
      const k = (y * g.w + x) * 4
      const a = g.d[k + 3]
      if (!a) continue
      const t = (oy + y) * size + ox + x
      if (ox + x < 0 || oy + y < 0 || ox + x >= size || oy + y >= size) continue
      const b = t * 4
      const f = a / 255
      for (let c = 0; c < 3; c++) o.d[b + c] = Math.round(o.d[b + c] * (1 - f) + g.d[k + c] * f)
      o.d[b + 3] = Math.max(o.d[b + 3], a)
    }
  return o
}
const ic = await icon(64)
await save(ic, OUT + 'icon-64.png')
await sharp(ic.d, { raw: { width: 64, height: 64, channels: 4 } })
  .resize(192, 192, { kernel: 'nearest' })
  .png()
  .toFile(OUT + 'icon-192.png')
const ic60 = await icon(60) // 180 = 3 x 60, so the pixels stay even
await sharp(ic60.d, { raw: { width: 60, height: 60, channels: 4 } })
  .resize(180, 180, { kernel: 'nearest' })
  .png()
  .toFile(OUT + 'icon-180.png')
// share card 1200x630: the poster filling the card, the logo at 2x
{
  const poster = await sharp(OUT + 'poster.png')
    .resize(1200, 630, { kernel: 'nearest', fit: 'cover', position: 'right' })
    .png()
    .toBuffer()
    .catch(() => null)
  if (poster) {
    const lg = await sharp(big.d, { raw: { width: big.w, height: big.h, channels: 4 } })
      .resize(big.w * 2, big.h * 2, { kernel: 'nearest' })
      .png()
      .toBuffer()
    await sharp(poster)
      .composite([{ input: lg, left: 56, top: 70 }])
      .jpeg({ quality: 86 })
      .toFile(OUT + 'og.jpg')
  }
}
console.log('logo', big.w + 'x' + big.h, 'small', small.w + 'x' + small.h, 'icons, og.jpg')
