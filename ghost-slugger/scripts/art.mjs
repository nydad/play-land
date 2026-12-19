// Turns the hi-res source art in assets/ into the low-res pixel art the game draws 1:1.
// Output: assets/gen/sprites.png + sprites.json, backgrounds, portraits, logo, bitmap fonts.
// Run with `npm run art` after changing anything in assets/. The output is committed.
import sharp from 'sharp'
import fs from 'node:fs/promises'
import path from 'node:path'

const SRC = 'assets/'
const OUT = 'assets/gen/'
await fs.mkdir(OUT, { recursive: true })

// ---------- helpers on raw RGBA images ----------
const load = async (file) => {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { w: info.width, h: info.height, d: data }
}
const crop = (img, x, y, w, h) => {
  const d = Buffer.alloc(w * h * 4)
  for (let j = 0; j < h; j++)
    img.d.copy(d, j * w * 4, ((y + j) * img.w + x) * 4, ((y + j) * img.w + x + w) * 4)
  return { w, h, d }
}
const bbox = (img, x0, y0, x1, y1, cut = 60) => {
  let l = x1,
    t = y1,
    r = x0 - 1,
    b = y0 - 1
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++)
      if (img.d[(y * img.w + x) * 4 + 3] > cut) {
        if (x < l) l = x
        if (x > r) r = x
        if (y < t) t = y
        if (y > b) b = y
      }
  return r < l ? null : { x: l, y: t, w: r - l + 1, h: b - t + 1 }
}
const resize = async (img, w, h, kernel = 'lanczos3') => {
  const { data, info } = await sharp(img.d, { raw: { width: img.w, height: img.h, channels: 4 } })
    .resize(Math.max(1, w), Math.max(1, h), { kernel, fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true })
  return { w: info.width, h: info.height, d: data }
}
// Hard alpha, plus a 1px ink outline so sprites read against busy backgrounds.
const pixelate = (img, cut = 118, outline = [12, 9, 26]) => {
  const { w, h, d } = img
  const solid = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) solid[i] = d[i * 4 + 3] > cut ? 1 : 0
  const P = 1,
    W = w + 2 * P,
    H = h + 2 * P
  const o = Buffer.alloc(W * H * 4)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const sx = x - P,
        sy = y - P,
        k = (y * W + x) * 4
      const on = (a, b) => a >= 0 && b >= 0 && a < w && b < h && solid[b * w + a]
      if (on(sx, sy)) {
        const s = (sy * w + sx) * 4
        o[k] = d[s]
        o[k + 1] = d[s + 1]
        o[k + 2] = d[s + 2]
        o[k + 3] = 255
      } else if (outline && (on(sx - 1, sy) || on(sx + 1, sy) || on(sx, sy - 1) || on(sx, sy + 1))) {
        o[k] = outline[0]
        o[k + 1] = outline[1]
        o[k + 2] = outline[2]
        o[k + 3] = 255
      }
    }
  return { w: W, h: H, d: o }
}
const save = (img, file, palette = 0) => {
  let s = sharp(img.d, { raw: { width: img.w, height: img.h, channels: 4 } })
  s = palette
    ? s.png({ palette: true, colors: palette, dither: 0.4, effort: 9 })
    : s.png({ compressionLevel: 9 })
  return s.toFile(file)
}

// ---------- sprite sheets ----------
// [row y starts], [row y ends], [per-row x boundaries]; measured on the source sheets.
const cells = {
  hero: [
    [0, 305, 624, 955],
    [314, 624, 937, 1254],
    [
      [0, 315, 620, 950],
      [0, 301, 615, 963],
      [0, 300, 618, 957],
      [0, 326, 608, 949],
    ],
  ],
  foes: [
    [0, 308, 630, 942],
    [306, 627, 939, 1254],
    [
      [0, 294, 623, 913],
      [0, 275, 617, 915],
      [0, 278, 608, 902],
      [0, 274, 610, 899],
    ],
  ],
  hitposes: [
    [0, 319, 624, 931],
    [319, 624, 931, 1254],
    [
      [0, 322, 604, 913],
      [0, 316, 602, 900],
      [0, 310, 595, 906],
      [0, 316, 585, 890],
    ],
  ],
  visitors: [
    [0, 296, 613, 926],
    [296, 613, 926, 1254],
    [
      [0, 271, 602, 909],
      [0, 274, 609, 909],
      [0, 269, 578, 905],
      [0, 252, 566, 878],
    ],
  ],
  reactions: [
    [0, 304, 621, 936],
    [304, 621, 936, 1254],
    [
      [0, 314, 600, 921],
      [0, 302, 586, 909],
      [0, 311, 581, 906],
      [0, 315, 572, 906],
    ],
  ],
  lords: [
    [0, 307, 631, 950],
    [305, 626, 949, 1254],
    [
      [0, 267, 604, 880],
      [0, 262, 603, 874],
      [0, 274, 601, 879],
      [0, 283, 602, 874],
    ],
  ],
  wardens: [
    [0, 396, 816],
    [396, 816, 1254],
    [
      [0, 300, 604, 916],
      [0, 290, 581, 890],
      [0, 296, 570, 887],
    ],
  ],
  throws: [
    [0, 443],
    [443, 887],
    [
      [0, 464, 869, 1312],
      [0, 464, 869, 1312],
    ],
  ],
  items: [
    [0, 310, 611, 907],
    [309, 610, 906, 1225],
    [
      [0, 336, 659, 948],
      [0, 335, 648, 943],
      [0, 334, 614, 958],
      [0, 338, 611, 954],
    ],
  ],
}
cells.jin = cells.hero

// Target height in game pixels for each row's first (idle) frame. Rows of a pose sheet
// borrow the scale of the matching row in the stance sheet so sizes always agree.
const sheets = [
  { name: 'hero', rows: [76, 'r0', 'r0', 'r0'] },
  { name: 'jin', rows: [78, 'r0', 'r0', 'r0'] },
  {
    name: 'throws',
    file: 'throws',
    rows: [
      ['hero', 0, 290 / 348],
      ['jin', 0, 290 / 348],
    ],
  },
  { name: 'foes', rows: [70, 76, 84, 68] },
  {
    name: 'hitposes',
    rows: [
      ['foes', 0, 289 / 265],
      ['foes', 1, 289 / 265],
      ['foes', 2, 289 / 265],
      ['foes', 3, 289 / 265],
    ],
  },
  { name: 'visitors', rows: [76, 72, 86, 76] },
  {
    name: 'reactions',
    rows: [
      ['visitors', 0, 1],
      ['visitors', 1, 1],
      ['visitors', 2, 1],
      ['visitors', 3, 1],
    ],
  },
  { name: 'wardens', rows: [104, 94, 104] },
  { name: 'lords', rows: [114, 108, 120, -126] }, // negative: fit width (the tiger spirit)
]
const scales = {}
const frames = {}
const pieces = []
for (const sheet of sheets) {
  const img = await load(SRC + (sheet.file || sheet.name) + '.png')
  const [ys, ye, xs] = cells[sheet.name]
  scales[sheet.name] = []
  for (let r = 0; r < ys.length; r++) {
    const cols = xs[r].length
    const boxes = []
    for (let j = 0; j < cols; j++) {
      const x0 = xs[r][j],
        x1 = xs[r][j + 1] || img.w
      boxes.push(bbox(img, x0, ys[r], Math.min(x1, img.w), Math.min(ye[r], img.h)))
    }
    const t = sheet.rows[r]
    let scale
    if (Array.isArray(t)) scale = scales[t[0]][t[1]] * t[2]
    else if (t === 'r0') scale = scales[sheet.name][0]
    else if (t < 0) scale = -t / boxes[0].w
    else scale = t / boxes[0].h
    scales[sheet.name][r] = scale
    for (let j = 0; j < cols; j++) {
      const b = boxes[j]
      if (!b) continue
      const part = crop(img, b.x, b.y, b.w, b.h)
      const small = pixelate(await resize(part, Math.round(b.w * scale), Math.round(b.h * scale)))
      // Pivot: the middle of the lowest solid rows (the feet), and the bottom edge.
      let sum = 0,
        n = 0
      const band = Math.max(3, Math.round(small.h * 0.08))
      for (let y = small.h - 1 - band; y < small.h - 1; y++)
        for (let x = 0; x < small.w; x++)
          if (small.d[(y * small.w + x) * 4 + 3]) {
            sum += x
            n++
          }
      const px = n ? Math.round(sum / n) : small.w >> 1
      pieces.push({ key: sheet.name + ':' + (r * cols + j), img: small, px, py: small.h - 1 })
    }
  }
}
// icons: two sizes
{
  const img = await load(SRC + 'items.png')
  const [ys, ye, xs] = cells.items
  for (let r = 0; r < 4; r++)
    for (let j = 0; j < 4; j++) {
      const b = bbox(img, xs[r][j], ys[r], xs[r][j + 1] || img.w, ye[r])
      const part = crop(img, b.x, b.y, b.w, b.h)
      for (const size of [14, 26]) {
        const k = size / Math.max(b.w, b.h)
        const small = pixelate(await resize(part, Math.round(b.w * k), Math.round(b.h * k)), 110)
        pieces.push({
          key: 'icon' + size + ':' + (r * 4 + j),
          img: small,
          px: small.w >> 1,
          py: small.h >> 1,
        })
      }
    }
}
// shelf pack
pieces.sort((a, b) => b.img.h - a.img.h)
const AW = 1024
let x = 0,
  y = 0,
  shelf = 0
for (const p of pieces) {
  if (x + p.img.w > AW) {
    x = 0
    y += shelf + 1
    shelf = 0
  }
  p.x = x
  p.y = y
  x += p.img.w + 1
  shelf = Math.max(shelf, p.img.h)
}
const AH = y + shelf
const atlas = { w: AW, h: AH, d: Buffer.alloc(AW * AH * 4) }
for (const p of pieces) {
  for (let j = 0; j < p.img.h; j++)
    p.img.d.copy(atlas.d, ((p.y + j) * AW + p.x) * 4, j * p.img.w * 4, (j + 1) * p.img.w * 4)
  frames[p.key] = [p.x, p.y, p.img.w, p.img.h, p.px, p.py]
}
await sharp(atlas.d, { raw: { width: AW, height: AH, channels: 4 } })
  .png({ palette: true, colors: 256, dither: 0, effort: 10 })
  .toFile(OUT + 'sprites.png')
await fs.writeFile(OUT + 'sprites.json', JSON.stringify(frames))
console.log('sprites', AW + 'x' + AH, pieces.length, 'frames')

// ---------- backgrounds and stills ----------
const plates = {}
const plate = async (name, file, qx = null, opts = {}) => {
  let img = await load(SRC + file + '.png')
  if (qx != null) {
    const hw = img.w >> 1,
      hh = img.h >> 1
    img = crop(img, (qx % 2) * hw, (qx >> 1) * hh, hw, hh)
  }
  const w = opts.w || 480,
    h = opts.h || 270
  const out = await resize(img, w, h)
  for (let i = 0; i < out.w * out.h; i++) out.d[i * 4 + 3] = 255
  await save(out, OUT + name + '.png', opts.colors ?? 200)
  plates[name] = true
}
for (const n of ['market', 'arcade', 'ballpark', 'station', 'bridge', 'temple', 'roof', 'forest', 'palace'])
  await plate(n, n)
for (const n of ['harbor', 'altar', 'cages', 'highway', 'poster', 'nightmap', 'dawn']) await plate(n, n)
for (const n of ['switchback', 'sideways', 'east', 'south', 'north', 'detour', 'storm'])
  for (let q = 0; q < 4; q++) await plate(n + q, n, q)
for (const q of [0, 1, 3]) await plate('story1_' + q, 'story1', q)
for (const q of [2, 3]) await plate('story2_' + q, 'story2', q)
await plate('story3_0', 'story3', 0)

// portraits 3x2 and wards 3x1, as 128px squares
{
  const img = await load(SRC + 'portraits.png')
  const cw = img.w / 3,
    ch = img.h / 2
  const names = ['danbi', 'taejin', 'hanbyeol', 'dueok', 'wolha', 'heukbeom']
  for (let i = 0; i < 6; i++) {
    const part = crop(
      img,
      Math.round((i % 3) * cw),
      Math.round(Math.floor(i / 3) * ch),
      Math.floor(cw),
      Math.floor(ch)
    )
    const out = await resize(part, 128, 128)
    await save(out, OUT + 'face_' + names[i] + '.png', 160)
  }
  const wd = await load(SRC + 'wards.png')
  const ww = wd.w / 3
  for (const [i, n] of ['jangseung', 'chasa', 'bulgasari'].entries()) {
    const part = crop(wd, Math.round(i * ww), 0, Math.floor(ww), wd.h)
    await save(await resize(part, 128, 128), OUT + 'face_' + n + '.png', 160)
  }
}

// ---------- logo ----------
{
  const render = async (txt, fontfile, font, dpi) => {
    const { data, info } = await sharp({
      text: { text: `<span foreground="#ffffff">${txt}</span>`, fontfile, font, dpi, rgba: true },
    })
      .raw()
      .toBuffer({ resolveWithObject: true })
    return { w: info.width, h: info.height, d: data }
  }
  const big = await render('귀문타자', SRC + 'BlackHanSans-Regular.ttf', 'Black Han Sans', 1400)
  const b = bbox(big, 0, 0, big.w, big.h, 20)
  const H = 64
  const small = await resize(crop(big, b.x, b.y, b.w, b.h), Math.round((b.w * H) / b.h), H)
  // gradient fill, 2px ink edge, hard drop shadow
  const pad = 6,
    W = small.w + pad * 2,
    HH = small.h + pad * 2
  const solid = (x, y) =>
    x >= 0 && y >= 0 && x < small.w && y < small.h && small.d[(y * small.w + x) * 4 + 3] > 110
  const o = Buffer.alloc(W * HH * 4)
  const put = (x, y, c) => {
    const k = (y * W + x) * 4
    o[k] = c[0]
    o[k + 1] = c[1]
    o[k + 2] = c[2]
    o[k + 3] = 255
  }
  const ramp = [
    [255, 252, 226],
    [255, 236, 160],
    [255, 196, 84],
    [255, 128, 52],
    [236, 52, 58],
    [176, 24, 64],
  ]
  for (let yy = 0; yy < HH; yy++)
    for (let xx = 0; xx < W; xx++) {
      const sx = xx - pad,
        sy = yy - pad
      const near = (r) => {
        for (let dy = -r; dy <= r; dy++)
          for (let dx = -r; dx <= r; dx++) if (solid(sx + dx, sy + dy)) return true
        return false
      }
      if (solid(sx, sy)) {
        const t = sy / small.h
        let c = ramp[Math.min(ramp.length - 1, Math.floor(t * ramp.length))]
        if (sy > 0 && !solid(sx, sy - 2)) c = [255, 255, 255]
        put(xx, yy, c)
      } else if (near(2)) put(xx, yy, [20, 10, 36])
      else if (solid(sx - 4, sy - 4) || near(2) || (solid(sx - 3, sy - 4) && yy > 2))
        put(xx, yy, [96, 12, 48])
    }
  await save({ w: W, h: HH, d: o }, OUT + 'logo.png')
}

await import('./fonts.mjs')
await fs.writeFile(OUT + 'plates.json', JSON.stringify(Object.keys(plates)))
console.log('done')
