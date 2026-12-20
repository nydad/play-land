// Story stills for the attract loop, the last stage card and the ending, cut from the 2x2 story
// sheets in assets/legacy/. Only panels that belong to this game are baked: the radio at midnight,
// Danbi and the ghost ball, the gate over the ballpark, Heukbeom under the red moon and the home
// run into the moon. Panels with the cut 3.0 cast are never baked.
// Output: assets/gen/story_*.png (scenes letterbox and pan them). Every still is a downscale or a
// 1:1 cut of the sheet: nothing is ever blown up.
import sharp from 'sharp'
import fs from 'node:fs/promises'
import { jinFrame, backlit } from './figure.mjs'

const SRC = 'assets/legacy/'
const OUT = process.env.STORY_OUT || 'assets/gen/'
await fs.mkdir(OUT, { recursive: true })

// [name, sheet, quadrant 0-3, crop inside the panel as fractions [x, y, w, h], output width]
// An output width of 0 keeps the cut at 1:1.
const PANELS = [
  ['story_radio', 'story1', 0, [0, 0, 1, 1], 480],
  ['story_ball', 'story1', 1, [0, 0, 1, 1], 480],
  // the gate over the ballpark; the cap left on a seat (a cut character's) stays below the crop
  ['story_gate', 'story1', 3, [0, 0, 1, 0.8], 480],
  ['story_king', 'story2', 2, [0, 0, 1, 1], 480],
  // Heukbeom alone, for Taejin's last card and boss splash: crown to belt under the red moon, with
  // the claw, the banners and the palace, cut just above Danbi's head (she starts at 0.6)
  ['story_king_solo', 'story2', 2, [0.06, 0, 0.94, 0.57], 480],
  ['story_homer', 'story2', 3, [0, 0, 1, 1], 480],
  // Taejin's last home run: the moon breaking round the ball and the city under it, a tall 1:1
  // column right of the bat's end and clear of Danbi and her tiger, with Taejin cast in front of
  // the palace roofs at its foot after the swing, the streak rising out of the sparks behind his bat
  ['story_jin', 'story2', 3, [0.726, 0, 0.274, 1], 0],
]

// Figures cast into a cut (scripts/figure.mjs): Taejin's follow-through frame, backlit by the
// sparks behind him (only where they are: an even gold rim down his whole left read as a cut-out's
// halo) and his face turned into the city's glow. He is framed as Danbi's still frames her: as wide
// as the column (the frame's own 245 px, scaled to 220), head just under the first frame's top
// edge (the ending opens on rows 240-450 and tilts up) and cut below the knees by the column's foot,
// so the shot opens on him and not on a small figure on a roof.
const CAST = {
  story_jin: async (still) => {
    const fig = await jinFrame(1, 3, 258)
    return backlit(still, 3, fig, 3, 246, {
      warm: [0.9, 0.86, 1.0],
      shade: [30, 18, 52],
      shadeK: 0.45,
      fill: [36, 18, 42],
      fillSpan: 0.6,
      fillK: 0.6,
      skinKeep: 0.3,
      rim: [255, 200, 120],
      rimK: 1,
      rimW: 3,
      bgLo: 0.2,
      bgHi: 0.5,
    })
  },
}
const INSET = 6 // source pixels: the sheets have a thin gutter line between panels

// The image tool scribbled fake autographs on two of the balls. Before any resample the dark ink
// inside each box (sheet pixels) is masked, grown 2 px into anything that is not a red stitch, and
// refilled from the leather around it: a smooth base grown in from the edge, plus the grain of a
// clean patch of the same ball (the first offset that lands on clean leather).
const CLEAN = {
  story1: [
    // the ball by the radio
    {
      box: [610, 314, 744, 398],
      ink: 64,
      edge: 170,
      from: [
        [0, -34],
        [-40, 0],
        [0, 40],
        [44, 0],
      ],
    },
    // the ghost ball, in the cyan light
    {
      box: [1500, 88, 1665, 262],
      ink: 70,
      edge: 190,
      pad: 2,
      from: [
        [-60, 0],
        [0, 70],
        [-40, -40],
        [0, -70],
      ],
    },
  ],
}

const lum = (d, k) => 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2]
const isRed = (d, k) => d[k] - Math.max(d[k + 1], d[k + 2]) > 50

function cleanInk(d, W, H, { box: [x0, y0, x1, y1], ink, edge, pad = 1, from }) {
  const bw = x1 - x0,
    bh = y1 - y0
  const mask = new Uint8Array(bw * bh)
  const idx = (x, y) => (y * W + x) * 3
  for (let y = 0; y < bh; y++)
    for (let x = 0; x < bw; x++) {
      const k = idx(x0 + x, y0 + y)
      if (lum(d, k) < ink && !isRed(d, k)) mask[y * bw + x] = 1
    }
  // grow over the soft edge of the line (4 steps into anything darker than the leather), then
  // `pad` more pixels all round for the light halo the tool drew along the strokes; never into a
  // stitch
  for (let n = 0; n < 4 + pad; n++) {
    const add = []
    for (let y = 0; y < bh; y++)
      for (let x = 0; x < bw; x++) {
        const k = idx(x0 + x, y0 + y)
        if (mask[y * bw + x] || isRed(d, k) || (n < 4 && lum(d, k) >= edge)) continue
        if (
          (x > 0 && mask[y * bw + x - 1]) ||
          (x < bw - 1 && mask[y * bw + x + 1]) ||
          (y > 0 && mask[(y - 1) * bw + x]) ||
          (y < bh - 1 && mask[(y + 1) * bw + x])
        )
          add.push(y * bw + x)
      }
    for (const i of add) mask[i] = 1
  }
  // local mean of the untouched picture, for the grain
  const mean = (x, y) => {
    let s = [0, 0, 0],
      n = 0
    for (let j = -4; j <= 4; j++)
      for (let i = -4; i <= 4; i++) {
        const X = x + i,
          Y = y + j
        if (X < 0 || Y < 0 || X >= W || Y >= H) continue
        const k = idx(X, Y)
        s[0] += d[k]
        s[1] += d[k + 1]
        s[2] += d[k + 2]
        n++
      }
    return s.map((v) => v / n)
  }
  const masked = (X, Y) => X >= x0 && Y >= y0 && X < x1 && Y < y1 && mask[(Y - y0) * bw + X - x0]
  const clean = (X, Y) => {
    if (X < 0 || Y < 0 || X >= W || Y >= H || masked(X, Y)) return false
    const k = idx(X, Y)
    return lum(d, k) >= edge && !isRed(d, k)
  }
  // grain first, from the original picture, before the fill changes it
  const grain = new Float32Array(bw * bh * 3)
  for (let y = 0; y < bh; y++)
    for (let x = 0; x < bw; x++) {
      if (!mask[y * bw + x]) continue
      const off = from.find(([dx, dy]) => clean(x0 + x + dx, y0 + y + dy))
      if (!off) continue
      const X = x0 + x + off[0],
        Y = y0 + y + off[1]
      const m = mean(X, Y),
        k = idx(X, Y)
      for (let c = 0; c < 3; c++) grain[(y * bw + x) * 3 + c] = d[k + c] - m[c]
    }
  // base: peel inwards from the edge, each pixel the mean of its known neighbours
  const known = new Uint8Array(bw * bh)
  for (let i = 0; i < known.length; i++) known[i] = mask[i] ? 0 : 1
  let left = mask.reduce((a, b) => a + b, 0)
  while (left > 0) {
    const ring = []
    for (let y = 0; y < bh; y++)
      for (let x = 0; x < bw; x++) {
        if (known[y * bw + x]) continue
        const s = [0, 0, 0]
        let n = 0
        for (let j = -2; j <= 2; j++)
          for (let i = -2; i <= 2; i++) {
            const X = x + i,
              Y = y + j
            if (X < 0 || Y < 0 || X >= bw || Y >= bh || !known[Y * bw + X]) continue
            const k = idx(x0 + X, y0 + Y)
            // red stitches and leftover dark grime do not bleed into the leather
            if (isRed(d, k) || lum(d, k) < edge - 40) continue
            s[0] += d[k]
            s[1] += d[k + 1]
            s[2] += d[k + 2]
            n++
          }
        if (n >= 3) ring.push([x, y, s.map((v) => v / n)])
      }
    if (!ring.length) break
    for (const [x, y, c] of ring) {
      const k = idx(x0 + x, y0 + y)
      for (let q = 0; q < 3; q++) d[k + q] = c[q]
      known[y * bw + x] = 1
      left--
    }
  }
  for (let y = 0; y < bh; y++)
    for (let x = 0; x < bw; x++) {
      if (!mask[y * bw + x]) continue
      const k = idx(x0 + x, y0 + y)
      for (let c = 0; c < 3; c++)
        d[k + c] = Math.max(0, Math.min(255, Math.round(d[k + c] + grain[(y * bw + x) * 3 + c] * 0.9)))
    }
}

const sheets = {}
async function sheet(name) {
  if (sheets[name]) return sheets[name]
  const { data, info } = await sharp(SRC + name + '.png')
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  for (const c of CLEAN[name] || []) cleanInk(data, info.width, info.height, c)
  return (sheets[name] = { data, w: info.width, h: info.height })
}

for (const [name, sh, q, [fx, fy, fw, fh], outW] of PANELS) {
  const s = await sheet(sh)
  const hw = s.w >> 1,
    hh = s.h >> 1
  const px = (q % 2) * hw + INSET,
    py = (q >> 1) * hh + INSET
  const pw = hw - INSET * 2,
    ph = hh - INSET * 2
  const left = Math.round(px + fx * pw),
    top = Math.round(py + fy * ph)
  const width = Math.min(Math.round(pw * fw), px + pw - left),
    height = Math.min(Math.round(ph * fh), py + ph - top)
  if (outW > width) throw new Error(name + ': would upscale ' + width + ' -> ' + outW)
  let img = sharp(s.data, { raw: { width: s.w, height: s.h, channels: 3 } }).extract({
    left,
    top,
    width,
    height,
  })
  if (outW) img = img.resize(outW, Math.round((outW * height) / width), { kernel: 'lanczos3' })
  if (CAST[name]) {
    const { data, info } = await img.raw().toBuffer({ resolveWithObject: true })
    const still = { w: info.width, h: info.height, d: data }
    const foot = await CAST[name](still)
    // the footprint, for keyart.mjs's dye layer (not shipped)
    await sharp(Buffer.from(foot.map((v) => v * 255)), {
      raw: { width: still.w, height: still.h, channels: 1 },
    })
      .png()
      .toFile(OUT + name + '_fig.png')
    img = sharp(still.d, { raw: { width: still.w, height: still.h, channels: 3 } })
  }
  await img.png({ palette: true, colors: 200, dither: 0.4, effort: 9 }).toFile(OUT + name + '.png')
}
console.log('story', PANELS.length, 'panels')
// the pixel key art and the 2P colour layers are cut from these stills: bake them again
await import('./keyart.mjs')
