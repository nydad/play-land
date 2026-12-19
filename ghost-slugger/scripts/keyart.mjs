// Key art on the sprites' terms: the title poster and the story and ending stills come from the
// image tool as glossy painted illustration (soft gradients, a couple of hundred colours, airbrushed
// light), which reads as generated next to the hard-edged sprites. This redraws each one on a whole
// pixel grid with a small palette of its own: area-averaged down to the grid, flattened into
// clusters, mapped to 24-48 colours with no error diffusion, stray single pixels folded into their
// neighbours, and the darkest shapes given a solid ink edge.
// Input: the baked stills in assets/gen/ (art.mjs, story.mjs), so every fix made there carries over.
// Output: assets/gen/kx_<name>.png at the same size as the still it replaces. build.mjs ships these
// in place of the originals while its KEYART switch is on; the originals stay as they are.
// KEYART_SHEETS=<dir> also writes original-vs-variant comparison sheets for every still.
// Run after art.mjs or story.mjs: `node scripts/keyart.mjs`.
import sharp from 'sharp'
import fs from 'node:fs/promises'
import { bdfGlyphs, fixTalisman } from './glyphs.mjs'
import { PALETTES } from '../src/data/palettes.js'

const GEN = 'assets/gen/'
const SHEETS = process.env.KEYART_SHEETS

// ---------- colour ----------
const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const LIN = Float32Array.from({ length: 256 }, (_, i) => lin(i))
// OKLab, with a and b stretched so small saturated accents (horns, embers, the tiger's cyan) win
// their own palette entries instead of being averaged into the big dull areas
const CH = +(process.env.KEYART_CH || 1.4)
function lab(r, g, b) {
  r = LIN[r]
  g = LIN[g]
  b = LIN[b]
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    CH * (1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s),
    CH * (0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s),
  ]
}

// ---------- images: { w, h, d } with d an RGB Float32Array ----------
async function load(file) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  return { w: info.width, h: info.height, d: Float32Array.from(data) }
}
// area average down to a grid of n x n screen pixels (the last row or column may be partial)
function shrink(im, n) {
  if (n === 1) return { w: im.w, h: im.h, d: Float32Array.from(im.d) }
  const w = Math.ceil(im.w / n),
    h = Math.ceil(im.h / n)
  const d = new Float32Array(w * h * 3)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const s = [0, 0, 0]
      let c = 0
      for (let j = y * n; j < Math.min(im.h, y * n + n); j++)
        for (let i = x * n; i < Math.min(im.w, x * n + n); i++) {
          const k = (j * im.w + i) * 3
          s[0] += im.d[k]
          s[1] += im.d[k + 1]
          s[2] += im.d[k + 2]
          c++
        }
      for (let q = 0; q < 3; q++) d[(y * w + x) * 3 + q] = s[q] / c
    }
  return { w, h, d }
}
// Kuwahara: each pixel takes the mean of the calmest of the four (r+1)^2 windows that touch it.
// Texture inside a shape flattens into one colour while the shape's edge stays sharp.
function kuwahara(im, r) {
  const { w, h, d } = im
  const o = new Float32Array(d.length)
  const L = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) L[i] = 0.299 * d[i * 3] + 0.587 * d[i * 3 + 1] + 0.114 * d[i * 3 + 2]
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let best = Infinity,
        bm = null
      for (const [sx, sy] of [
        [-r, -r],
        [0, -r],
        [-r, 0],
        [0, 0],
      ]) {
        let s = 0,
          s2 = 0,
          c = 0
        const m = [0, 0, 0]
        for (let j = y + sy; j <= y + sy + r; j++)
          for (let i = x + sx; i <= x + sx + r; i++) {
            const X = Math.min(w - 1, Math.max(0, i)),
              Y = Math.min(h - 1, Math.max(0, j))
            const p = Y * w + X
            s += L[p]
            s2 += L[p] * L[p]
            m[0] += d[p * 3]
            m[1] += d[p * 3 + 1]
            m[2] += d[p * 3 + 2]
            c++
          }
        const v = s2 / c - (s / c) ** 2
        if (v < best) {
          best = v
          bm = m.map((q) => q / c)
        }
      }
      const k = (y * w + x) * 3
      o[k] = bm[0]
      o[k + 1] = bm[1]
      o[k + 2] = bm[2]
    }
  return { w, h, d: o }
}

// the flattening also eats lines one or two pixels wide: whiskers, fangs, rims of light, ink
// strokes. Where the picture before it was far lighter or darker than after, the line comes back.
function keepLines(src, flat, t) {
  if (!t) return flat
  const d = flat.d
  for (let i = 0; i < src.w * src.h; i++) {
    const k = i * 3
    const a = 0.299 * src.d[k] + 0.587 * src.d[k + 1] + 0.114 * src.d[k + 2]
    const b = 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2]
    if (Math.abs(a - b) > t) for (let q = 0; q < 3; q++) d[k + q] = src.d[k + q]
  }
  return flat
}

// ---------- palette ----------
// k-means in stretched OKLab over the pixels in `ids`, seeded k-means++ from a fixed LCG so a
// rerun gives the same file. Returns the plain sRGB mean of each cluster: colours the picture had.
function kmeans(im, P, ids, n) {
  let seed = 12345
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff
  const dist = (i, c) => (P[i * 3] - c[0]) ** 2 + (P[i * 3 + 1] - c[1]) ** 2 + (P[i * 3 + 2] - c[2]) ** 2
  const N = ids.length
  const C = [[P[ids[0] * 3], P[ids[0] * 3 + 1], P[ids[0] * 3 + 2]]]
  const D = new Float32Array(N).fill(Infinity)
  while (C.length < n) {
    let tot = 0
    const last = C[C.length - 1]
    for (let j = 0; j < N; j++) {
      D[j] = Math.min(D[j], dist(ids[j], last))
      tot += D[j]
    }
    let t = rnd() * tot,
      j = 0
    while (j < N - 1 && (t -= D[j]) > 0) j++
    C.push([P[ids[j] * 3], P[ids[j] * 3 + 1], P[ids[j] * 3 + 2]])
  }
  const A = new Uint16Array(N)
  for (let it = 0; it < 24; it++) {
    const S = C.map(() => [0, 0, 0, 0])
    for (let j = 0; j < N; j++) {
      const i = ids[j]
      let b = 0,
        bd = Infinity
      for (let c = 0; c < C.length; c++) {
        const dd = dist(i, C[c])
        if (dd < bd) {
          bd = dd
          b = c
        }
      }
      A[j] = b
      S[b][0] += P[i * 3]
      S[b][1] += P[i * 3 + 1]
      S[b][2] += P[i * 3 + 2]
      S[b][3]++
    }
    S.forEach((s, c) => s[3] && (C[c] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]))
  }
  const R = C.map(() => [0, 0, 0, 0])
  for (let j = 0; j < N; j++) {
    for (let q = 0; q < 3; q++) R[A[j]][q] += im.d[ids[j] * 3 + q]
    R[A[j]][3]++
  }
  return R.filter((s) => s[3]).map((s) => [0, 1, 2].map((q) => Math.round(s[q] / s[3])))
}
// The palette: n entries over the whole picture, plus `own` more drawn from the focus box (the
// slugger), so a small figure keeps the colours of its kit even when the sky outvotes them.
function palette(im, n, focus, own = 0) {
  const N = im.w * im.h
  const P = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) {
    const c = lab(...[0, 1, 2].map((q) => Math.round(Math.min(255, Math.max(0, im.d[i * 3 + q])))))
    P[i * 3] = c[0]
    P[i * 3 + 1] = c[1]
    P[i * 3 + 2] = c[2]
  }
  const all = Array.from({ length: N }, (_, i) => i)
  let rgb = kmeans(im, P, all, n - (focus ? own : 0))
  if (focus && own) {
    const [fx, fy, fw, fh] = focus
    const ids = all.filter((i) => {
      const x = i % im.w,
        y = (i / im.w) | 0
      return x >= fx && y >= fy && x < fx + fw && y < fy + fh
    })
    rgb = rgb.concat(kmeans(im, P, ids, own))
  }
  return { rgb, lab: rgb.map((c) => lab(...c)) }
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5)
// each pixel to its nearest entry; with dither > 0, a 4x4 ordered offset on lightness where the
// picture is smooth (skies, glows), never across an edge
function index(im, pal, dither) {
  const { w, h, d } = im
  const out = new Uint8Array(w * h)
  const Ls = new Float32Array(w * h)
  const labs = []
  for (let i = 0; i < w * h; i++) {
    labs.push(lab(...[0, 1, 2].map((q) => Math.round(Math.min(255, Math.max(0, d[i * 3 + q]))))))
    Ls[i] = labs[i][0]
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      const c = labs[i].slice()
      if (dither) {
        let g = 0
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const X = Math.min(w - 1, Math.max(0, x + dx)),
            Y = Math.min(h - 1, Math.max(0, y + dy))
          g = Math.max(g, Math.abs(Ls[Y * w + X] - Ls[i]))
        }
        const calm = Math.max(0, 1 - g / 0.06)
        c[0] += BAYER[(y & 3) * 4 + (x & 3)] * dither * calm
      }
      let b = 0,
        bd = Infinity
      for (let p = 0; p < pal.lab.length; p++) {
        const q = pal.lab[p]
        const dd = (c[0] - q[0]) ** 2 + (c[1] - q[1]) ** 2 + (c[2] - q[2]) ** 2
        if (dd < bd) {
          bd = dd
          b = p
        }
      }
      out[i] = b
    }
  return out
}
// a pixel that shares its entry with none of its eight neighbours is noise, unless it is a spark:
// clearly lighter than everything round it (embers, stars, catchlights)
function tidy(idx, w, h, pal, passes = 2) {
  const L = pal.lab.map((c) => c[0])
  for (let n = 0; n < passes; n++) {
    const o = idx.slice()
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x,
          v = idx[i]
        const cnt = new Map()
        let same = 0,
          hi = 0
        for (let j = -1; j <= 1; j++)
          for (let k = -1; k <= 1; k++) {
            if (!j && !k) continue
            const X = x + k,
              Y = y + j
            if (X < 0 || Y < 0 || X >= w || Y >= h) continue
            const u = idx[Y * w + X]
            if (u === v) same++
            hi = Math.max(hi, L[u])
            cnt.set(u, (cnt.get(u) || 0) + (j && k ? 1 : 2))
          }
        if (same || L[v] - hi > 0.12) continue
        let b = v,
          bc = -1
        for (const [u, c] of cnt) if (c > bc) [b, bc] = [u, c]
        o[i] = b
      }
    idx.set(o)
  }
}
// solid ink on the dark side of any hard light/dark boundary: where a pixel is much darker than a
// 4-neighbour and already dark, it takes the darkest entry, so silhouettes get a drawn edge
function ink(idx, w, h, pal, drop = 0.22, dark = 0.42) {
  const L = pal.lab.map((c) => c[0])
  let darkest = 0
  L.forEach((v, i) => v < L[darkest] && (darkest = i))
  const o = idx.slice()
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x
      if (L[idx[i]] > dark) continue
      for (const n of [i - 1, i + 1, i - w, i + w])
        if (L[idx[n]] - L[idx[i]] > drop) {
          o[i] = darkest
          break
        }
    }
  idx.set(o)
}

// ---------- the stills ----------
// face: the crop (in still pixels) that the sheets blow up 3x; tal: the poster's talismans,
// stamped again at the grid (art.mjs stamps them at 1x on the original)
const STILLS = {
  poster: { face: [300, 40, 160, 90] },
  dawn: { face: [300, 40, 160, 90], focus: [280, 50, 150, 170] },
  dawn_city: { face: [330, 60, 150, 84], focus: [370, 85, 100, 185] },
  story_radio: { face: [250, 120, 160, 90] },
  story_ball: { face: [140, 40, 160, 90] },
  story_gate: { face: [160, 20, 160, 90] },
  story_king: { face: [100, 0, 160, 90] },
  story_king_solo: { face: [80, 0, 160, 90] },
  story_homer: { face: [10, 50, 160, 90] },
  story_jin: { face: [0, 230, 150, 84], focus: [0, 250, 150, 175] },
}
const TAL = [
  { box: [402, 122, 442, 174], text: '勅令' },
  { box: [250, 106, 282, 148], text: '令', paper: [175, 75] },
  { box: [445, 140, 470, 180], text: '', reach: 3 },
  { box: [449, 106, 480, 128], text: '', reach: 3 },
  { box: [449, 186, 478, 216], text: '', reach: 3 },
]

// grid: screen pixels per art pixel; colors: palette size; smooth: Kuwahara radius on the grid;
// dither: ordered-dither strength on lightness (0 = flat); ink: drawn edges on dark shapes
export const VARIANTS = process.env.KEYART_VARIANTS
  ? JSON.parse(process.env.KEYART_VARIANTS)
  : {
      A: {
        grid: 1,
        colors: 40,
        smooth: 1,
        lines: 32,
        ink: true,
        label: '1x grid · 40 colours · flat · ink edge',
      },
      B: {
        grid: 1,
        colors: 24,
        smooth: 1,
        lines: 32,
        dither: 0.07,
        ink: true,
        label: '1x grid · 24 colours · ordered dither',
      },
      C: {
        grid: 2,
        colors: 40,
        smooth: 1,
        lines: 32,
        ink: true,
        label: '2x grid · 40 colours · flat · ink edge',
      },
    }

// experiment: the hi-res source straight to the grid (mitchell), skipping the 480 bake
async function hires(name, base, n) {
  const w = Math.ceil(base.w / n),
    h = Math.ceil(base.h / n)
  const { data } = await sharp('assets/' + name + '.png')
    .removeAlpha()
    .resize(w, h, { kernel: v_kernel, fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true })
  return { w, h, d: Float32Array.from(data) }
}
const v_kernel = process.env.KEYART_KERNEL || 'mitchell'
const glyphs = await bdfGlyphs('Galmuri9', '勅令')
async function treat(name, v) {
  const base = await load(GEN + name + '.png')
  let im = v.hi ? await hires(name, base, v.grid) : shrink(base, v.grid)
  if (v.smooth) im = keepLines(im, kuwahara(im, v.smooth), v.lines ?? 48)
  if (name === 'poster') {
    // the papers keep real letters: wipe and stamp them at the grid, before the palette is made
    const u8 = Uint8ClampedArray.from(im.d)
    const s = v.grid
    for (const t of TAL)
      fixTalisman(u8, im.w, 3, {
        glyphs,
        s: 1,
        lean: 0,
        ...t,
        box: t.box.map((q) => Math.floor(q / s)),
        reach: Math.ceil((t.reach || 0) / s),
      })
    im.d = Float32Array.from(u8)
  }
  const st = STILLS[name]
  const focus = (st.focus || st.face).map((q) => Math.floor(q / v.grid))
  const pal = palette(im, v.colors, focus, v.own ?? 8)
  const idx = index(im, pal, v.dither)
  tidy(idx, im.w, im.h, pal)
  if (v.ink) ink(idx, im.w, im.h, pal)
  // back up to the still's own size, nearest neighbour
  const out = Buffer.alloc(base.w * base.h * 3)
  for (let y = 0; y < base.h; y++)
    for (let x = 0; x < base.w; x++) {
      const c = pal.rgb[idx[Math.floor(y / v.grid) * im.w + Math.floor(x / v.grid)]]
      out.set(c, (y * base.w + x) * 3)
    }
  return { w: base.w, h: base.h, d: out, colors: pal.rgb.length }
}
const png = (im, colors) =>
  sharp(im.d, { raw: { width: im.w, height: im.h, channels: 3 } })
    .png({ palette: true, colors: Math.max(2, colors), dither: 0, effort: 10 })
    .toBuffer()

// ---------- 2P colour layers ----------
// An ending still shows the slugger in the jacket as drawn; a run in a 2P colour draws the still's
// _jk layer over it through gfx imageHue, which dyes the pixels in the colour's band. The layer
// holds only the jacket: the band's pixels inside the figure's footprint (figure.mjs writes one for
// a cast figure) or, for a painted slugger, the biggest patches of the band inside a box round her
// body, so a red moon or a pink sky next to her never takes the dye. Cut from the still as shipped
// (original or kx_), so it lies exactly on it.
const DYE = {
  // the sunset lights her skin into the red band: lmax keeps her face and legs out
  dawn: { char: 'danbi', box: [270, 70, 160, 165], lmax: 0.55 },
  // the white stripes cut the jacket into patches: small ones count here; cut: a red lining that
  // shows through her hair by the ear, which would read as a dyed spot in her hair
  story_homer: { char: 'danbi', box: [0, 110, 300, 157], least: 0.03, cut: [0, 110, 60, 35] },
  dawn_city: { char: 'taejin', fig: 'dawn_city_fig' },
  story_jin: { char: 'taejin', fig: 'story_jin_fig' },
}
function hsl(r, g, b) {
  r /= 255
  g /= 255
  b /= 255
  const mx = Math.max(r, g, b),
    mn = Math.min(r, g, b),
    d = mx - mn,
    l = (mx + mn) / 2
  if (!d) return [0, 0, l]
  const h = (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60
  return [h, d / (1 - Math.abs(2 * l - 1)), l]
}
// the same test as dye() in src/core/gfx.js
const inBand = ([lo, hi, smin], c) => {
  const [h, s, l] = hsl(...c)
  if (!s || l < 0.04 || s < smin) return false
  return lo > hi ? h >= lo || h < hi : h >= lo && h < hi
}
async function dyeLayer(name, im, file) {
  const { char, box, fig, lmax = 1, least = 0.15, cut } = DYE[name]
  const band = PALETTES[char].band
  const px = (i) => [im.d[i * 3], im.d[i * 3 + 1], im.d[i * 3 + 2]]
  const out_ = (i) => {
    if (!cut) return false
    const x = i % im.w,
      y = (i / im.w) | 0
    return x >= cut[0] && y >= cut[1] && x < cut[0] + cut[2] && y < cut[1] + cut[3]
  }
  const dyed = (c, i) => !out_(i) && inBand(band, c) && hsl(...c)[2] <= lmax
  const keep = new Uint8Array(im.w * im.h)
  if (fig) {
    const f = await sharp(GEN + fig + '.png')
      .greyscale()
      .raw()
      .toBuffer()
    for (let i = 0; i < keep.length; i++) keep[i] = f[i] > 127 && dyed(px(i), i) ? 1 : 0
  } else {
    // patches of the band inside the box, 8-connected; the ones at least `least` of the biggest stay
    const [bx, by, bw, bh] = box
    const lab = new Int32Array(im.w * im.h).fill(-1)
    const sizes = []
    for (let y = by; y < by + bh; y++)
      for (let x = bx; x < bx + bw; x++) {
        const i = y * im.w + x
        if (lab[i] >= 0 || !dyed(px(i), i)) continue
        const id = sizes.length
        let n = 0
        const st = [i]
        lab[i] = id
        while (st.length) {
          const j = st.pop(),
            jx = j % im.w,
            jy = (j / im.w) | 0
          n++
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
              const X = jx + dx,
                Y = jy + dy
              if (X < bx || Y < by || X >= bx + bw || Y >= by + bh) continue
              const k = Y * im.w + X
              if (lab[k] >= 0 || !dyed(px(k), k)) continue
              lab[k] = id
              st.push(k)
            }
        }
        sizes.push(n)
      }
    const big = Math.max(...sizes)
    for (let i = 0; i < keep.length; i++) keep[i] = lab[i] >= 0 && sizes[lab[i]] >= big * least ? 1 : 0
  }
  const out = Buffer.alloc(im.w * im.h * 4)
  for (let i = 0; i < keep.length; i++)
    if (keep[i]) {
      out.set(px(i), i * 4)
      out[i * 4 + 3] = 255
    }
  await sharp(out, { raw: { width: im.w, height: im.h, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(GEN + file + '.png')
  if (SHEETS) await dyePreview(name, im, keep, file)
}
// the still with its layer dyed in every 2P colour, as the ending will draw it (port of gfx dye())
async function dyePreview(name, im, keep, file) {
  const { char } = DYE[name]
  const P = PALETTES[char]
  const tiles = [
    {
      input: await sharp(im.d, { raw: { width: im.w, height: im.h, channels: 3 } })
        .png()
        .toBuffer(),
      left: 0,
      top: 0,
    },
  ]
  P.swaps.forEach((sw, n) => {
    const d = Buffer.from(im.d)
    for (let i = 0; i < keep.length; i++) {
      if (!keep[i]) continue
      const c = [d[i * 3], d[i * 3 + 1], d[i * 3 + 2]]
      if (!inBand(P.band, c)) continue
      const [h, s, l] = hsl(...c)
      const h2 = (h + (sw.turn || 0) + 720) % 360,
        s2 = Math.min(1, s * (sw.s ?? 1)),
        l2 = Math.min(1, Math.max(0, l * (sw.l ?? 1) + (sw.lift || 0)))
      const C = (1 - Math.abs(2 * l2 - 1)) * s2,
        X = C * (1 - Math.abs(((h2 / 60) % 2) - 1)),
        m = l2 - C / 2
      const rgb = [
        [C, X, 0],
        [X, C, 0],
        [0, C, X],
        [0, X, C],
        [X, 0, C],
        [C, 0, X],
      ][(h2 / 60) | 0]
      for (let q = 0; q < 3; q++) d[i * 3 + q] = Math.round((rgb[q] + m) * 255)
    }
    tiles.push({ d, n })
  })
  const comp = []
  for (const t of tiles) {
    if (t.input) comp.push(t)
    else
      comp.push({
        input: await sharp(t.d, { raw: { width: im.w, height: im.h, channels: 3 } })
          .png()
          .toBuffer(),
        left: ((t.n + 1) % 3) * (im.w + 8),
        top: Math.floor((t.n + 1) / 3) * (im.h + 8),
      })
  }
  await sharp({
    create: { width: 3 * (im.w + 8), height: 2 * (im.h + 8), channels: 3, background: '#16121e' },
  })
    .composite(comp)
    .png()
    .toFile(SHEETS + '/dye_' + file + '.png')
}

// ---------- comparison sheets ----------
// top row: the original and each variant at 1x; bottom row: the same face crop at 3x
async function sheet(name, outs) {
  await fs.mkdir(SHEETS, { recursive: true })
  const base = await sharp(GEN + name + '.png')
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const cols = [
    { label: 'ORIGINAL', im: { w: base.info.width, h: base.info.height, d: base.data } },
    ...Object.entries(outs).map(([k, im]) => ({ label: k + ' · ' + VARIANTS[k].label, im })),
  ]
  const [fx, fy, fw, fh] = STILLS[name].face
  const cw = Math.max(base.info.width, fw * 3),
    gap = 12,
    lh = 22
  const rowH = Math.max(base.info.height, fh * 3)
  const W = cols.length * (cw + gap) + gap,
    H = gap + lh + base.info.height + gap + rowH + gap
  const comp = []
  for (const [i, c] of cols.entries()) {
    const x = gap + i * (cw + gap)
    const raw = { raw: { width: c.im.w, height: c.im.h, channels: 3 } }
    comp.push({ input: await sharp(c.im.d, raw).png().toBuffer(), left: x, top: gap + lh })
    const face = await sharp(c.im.d, raw)
      .extract({ left: fx, top: fy, width: Math.min(fw, c.im.w - fx), height: Math.min(fh, c.im.h - fy) })
      .resize({ width: Math.min(fw, c.im.w - fx) * 3, kernel: 'nearest' })
      .png()
      .toBuffer()
    comp.push({ input: face, left: x, top: gap + lh + base.info.height + gap })
    const text = c.label.replace(/&/g, '&amp;')
    comp.push({
      input: Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="${lh}"><text x="0" y="16" font-family="DejaVu Sans Mono" font-size="14" fill="#e8e0c8">${text}</text></svg>`
      ),
      left: x,
      top: gap,
    })
  }
  await sharp({ create: { width: W, height: H, channels: 3, background: '#16121e' } })
    .composite(comp)
    .png()
    .toFile(SHEETS + '/' + name + '.png')
}

// the pick: one variant for every still (a per-still override goes here if one ever needs it)
export const PICK = process.env.KEYART_PICK || 'A'
const only = process.argv[2]
for (const name of Object.keys(STILLS)) {
  if (only && only !== name) continue
  const outs = {}
  for (const k of SHEETS ? Object.keys(VARIANTS) : [PICK]) outs[k] = await treat(name, VARIANTS[k])
  const pick = outs[PICK]
  await fs.writeFile(GEN + 'kx_' + name + '.png', await png(pick, pick.colors))
  if (SHEETS) await sheet(name, outs)
  if (DYE[name]) {
    const base = await sharp(GEN + name + '.png')
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true })
    const orig = { w: base.info.width, h: base.info.height, d: base.data }
    await dyeLayer(name, orig, name + '_jk')
    await dyeLayer(name, pick, 'kx_' + name + '_jk')
  }
}
console.log('keyart', only || Object.keys(STILLS).length + ' stills', 'variant', PICK)
