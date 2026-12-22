// Key art on the sprites' terms: the title poster and the story and ending stills come from the
// image tool as glossy painted illustration (soft gradients, a couple of hundred colours, airbrushed
// light), which reads as generated next to the hard-edged sprites. This redraws each one on a whole
// pixel grid with a small palette of its own: flattened into clusters (thin lines kept), mapped to
// its own 40 colours with no error diffusion, stray single pixels folded into their neighbours,
// and the darkest shapes given a solid ink edge. It is still the generated picture underneath:
// this takes off the gloss, it does not repaint it.
// Input: the baked stills in assets/gen/ (art.mjs, story.mjs), so every fix made there carries over.
// Output: assets/gen/kx_<name>.png at the same size as the still it replaces, and the ending
// stills' 2P colour layers (<name>_jk, kx_<name>_jk). build.mjs ships kx_ in place of the originals
// while its KEYART switch is on; the originals stay as they are.
// KEYART_SHEETS=<dir> also writes original-vs-variant comparison sheets and 2P colour previews.
// art.mjs and story.mjs run this at their end; `node scripts/keyart.mjs [still]` runs it alone.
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
const CH = 1.4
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
  // focus: one box or a list of them, each with `own` entries of its own
  const boxes = !focus ? [] : Array.isArray(focus[0]) ? focus : [focus]
  let rgb = kmeans(im, P, all, n - (own ? boxes.length * own : 0))
  if (own)
    for (const [fx, fy, fw, fh] of boxes) {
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
  // the rust on the radio's case came as painterly blotches; flattened wider, it reads as worn paint
  story_radio: {
    face: [250, 120, 160, 90],
    calm: [
      [68, 72, 52, 172],
      [92, 44, 230, 46],
    ],
    calmR: 3,
  },
  story_ball: { face: [140, 40, 160, 90] },
  story_gate: { face: [160, 20, 160, 90] },
  // crisp: Heukbeom's claw (talons, knuckles) and the gauntlet bands above it, which the
  // flattening melted into one dark gold mass; the claw gets palette entries of its own
  story_king: {
    face: [100, 0, 160, 90],
    focus: [
      [100, 0, 160, 90],
      [50, 95, 150, 165],
    ],
    calm: [[52, 92, 118, 92]],
  },
  story_king_solo: { face: [80, 0, 160, 90] },
  story_homer: { face: [10, 50, 160, 90] },
  story_jin: { face: [100, 550, 160, 90], focus: [70, 540, 330, 430] },
  // colors, own: busier paintings, with a second creature or a whole ballpark in them, get a few
  // more palette entries than the 40 the others share. crisp: faces, which the flattening smears
  story_sori: {
    face: [70, 50, 160, 90],
    focus: [0, 20, 260, 250],
    colors: 48,
    own: 16,
    crisp: [
      [92, 50, 34, 42],
      [118, 60, 62, 64],
    ],
  },
  story_gangsoe: {
    face: [300, 30, 160, 90],
    focus: [170, 40, 310, 230],
    colors: 48,
    own: 16,
    crisp: [[332, 44, 74, 70]],
  },
  dawn_sori: {
    face: [300, 25, 160, 90],
    focus: [230, 20, 250, 200],
    colors: 48,
    own: 18,
    crisp: [
      [340, 28, 60, 56],
      [406, 104, 60, 84],
    ],
  },
  dawn_gangsoe: {
    face: [300, 25, 160, 90],
    focus: [180, 20, 280, 220],
    colors: 48,
    own: 18,
    crisp: [
      [332, 22, 70, 52],
      [180, 150, 140, 84],
      [100, 186, 90, 30],
    ],
  },
}
const TAL = [
  { box: [402, 122, 442, 174], text: '勅令' },
  { box: [250, 106, 282, 148], text: '令', paper: [175, 75] },
  { box: [445, 140, 470, 180], text: '', reach: 3 },
  { box: [449, 106, 480, 128], text: '', reach: 3 },
  { box: [449, 186, 478, 216], text: '', reach: 3 },
]

// ---------- hand fixes ----------
// Where the generated picture itself is mush, the grid is repainted by hand after the palette, in
// the still's own entries (the nearest one to each target colour), so the grid and the palette hold.
const nearest = (pal, c) => {
  const q = lab(...c)
  let b = 0,
    bd = Infinity
  pal.lab.forEach((p, i) => {
    const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2
    if (d < bd) [b, bd] = [i, d]
  })
  return b
}
const inPoly = (x, y, P) => {
  let c = false
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (
      P[i][1] > y !== P[j][1] > y &&
      x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]
    )
      c = !c
  return c
}
// wipe a shape: each pixel inside takes the picture from beyond the shape's edge along n (the side
// of the axis point a it is on decides which edge): mirrored across it, so stripes run on, or with
// shift, the strip beyond moved over by the shape's width, so slanted roof lines keep their slope
// instead of folding into a V
function wipe(idx, w, h, poly, a, n, shift = false) {
  const src = idx.slice()
  const inside = (x, y) => inPoly(x + 0.5, y + 0.5, poly)
  const run = (x, y, s) => {
    let k = 1
    while (k < 60 && inside(Math.round(x + s * n[0] * k), Math.round(y + s * n[1] * k))) k++
    return k
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue
      const s = (x + 0.5 - a[0]) * n[0] + (y + 0.5 - a[1]) * n[1] >= 0 ? 1 : -1
      const k = run(x, y, s)
      for (const m of [shift ? k + run(x, y, -s) - 1 : 2 * k - 1, k]) {
        const X = Math.round(x + s * n[0] * m),
          Y = Math.round(y + s * n[1] * m)
        if (X < 0 || Y < 0 || X >= w || Y >= h || inside(X, Y)) continue
        idx[y * w + x] = src[Y * w + X]
        break
      }
    }
}
// a bat on its grid, from the barrel's end b to the knob's top k: a rounded end, a long even taper
// from the barrel to a thin taped handle, and a knob wider than the handle. Lit from the left;
// rim(t): the colour on its right edge at t (0 at the end, 1 at the knob).
function bat(idx, w, h, pal, b, k, { hot, lit, body, shade, ink: inkC, tape, tapeD, rim }) {
  const L = Math.hypot(k[0] - b[0], k[1] - b[1])
  const v = [(k[0] - b[0]) / L, (k[1] - b[1]) / L],
    n = [-v[1], v[0]]
  // half-width along the bat, in pixels
  const hw = (t) =>
    t < 0 || t > L
      ? -1
      : t < 1.2
        ? 3.6
        : t < 0.3 * L
          ? 4.7
          : t < 0.68 * L
            ? 4.7 - (3 * (t - 0.3 * L)) / (0.38 * L)
            : t < L - 4.2
              ? 1.7
              : 3.7
  const P = (c) => nearest(pal, c)
  const C = {
    hot: P(hot),
    lit: P(lit),
    body: P(body),
    shade: P(shade),
    ink: P(inkC),
    tape: P(tape),
    tapeD: P(tapeD),
  }
  const inB = (x, y) => {
    const dx = x + 0.5 - b[0],
      dy = y + 0.5 - b[1]
    const t = dx * v[0] + dy * v[1],
      u = dx * n[0] + dy * n[1]
    return Math.abs(u) <= hw(t)
  }
  const x0 = Math.floor(Math.min(b[0], k[0]) - 6),
    x1 = Math.ceil(Math.max(b[0], k[0]) + 6),
    y0 = Math.floor(Math.min(b[1], k[1]) - 6),
    y1 = Math.ceil(Math.max(b[1], k[1]) + 6)
  for (let y = Math.max(0, y0); y < Math.min(h, y1); y++)
    for (let x = Math.max(0, x0); x < Math.min(w, x1); x++) {
      if (!inB(x, y)) continue
      const dx = x + 0.5 - b[0],
        dy = y + 0.5 - b[1]
      const t = dx * v[0] + dy * v[1],
        u = dx * n[0] + dy * n[1]
      const r = u / Math.max(1, hw(t)) // -1 left edge .. 1 right edge (n points right of b->k)
      const edge = !inB(x - 1, y) || !inB(x + 1, y) || !inB(x, y - 1) || !inB(x, y + 1)
      const knob = t > L - 4.2,
        grip = t > 0.68 * L && !knob
      let c
      if (knob) c = edge ? C.ink : r < -0.2 ? C.hot : r < 0.4 ? C.lit : C.shade
      else if (grip) {
        // tape wound on a slant: a dark turn every third row
        const turn = Math.round(t + r * 1.2) % 3 === 0
        c = r > 0.55 ? P(rim(t / L)) : turn ? C.tapeD : C.tape
      } else if (edge) c = r < 0 ? C.ink : P(rim(t / L))
      else if (r < -0.45) c = C.hot
      else if (r < 0.25) c = C.lit
      else if (r < 0.65) c = C.body
      else c = C.shade
      idx[y * w + x] = c
    }
}

// a talon: two quadratic curves from the base corners bl, br (where it leaves the finger) to the
// tip, bowed through cl and cr; ink round it, the lit side gold with a pale stripe, the far side
// in shadow. The image tool drew them as soft gold blurs that the flattening merged with the
// knuckles.
function talon(idx, w, h, pal, { bl, br, tip, cl, cr }, C) {
  const q = (a, c, b, t) => [0, 1].map((i) => (1 - t) ** 2 * a[i] + 2 * (1 - t) * t * c[i] + t * t * b[i])
  const poly = []
  for (let t = 0; t <= 1; t += 0.05) poly.push(q(bl, cl, tip, t))
  for (let t = 1; t >= 0; t -= 0.05) poly.push(q(br, cr, tip, t))
  const inT = (x, y) => inPoly(x + 0.5, y + 0.5, poly)
  const xs = poly.map((p) => p[0]),
    ys = poly.map((p) => p[1])
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    const row = []
    for (let x = Math.floor(Math.min(...xs)) - 1; x <= Math.ceil(Math.max(...xs)) + 1; x++)
      if (inT(x, y)) row.push(x)
    if (!row.length) continue
    const xl = row[0],
      xr = row[row.length - 1]
    const along = (y - Math.min(bl[1], br[1])) / (tip[1] - Math.min(bl[1], br[1]))
    for (const x of row) {
      const s = xr > xl ? (x - xl) / (xr - xl) : 0.5
      const edge = !inT(x - 1, y) || !inT(x + 1, y) || !inT(x, y + 1)
      let c
      if (edge) c = C.ink
      else if (s > 0.68) c = C.shade
      else if (s > 0.5) c = C.mid
      else if (s > 0.22 && s < 0.45 && along < 0.75) c = C.pale
      else c = C.gold
      idx[y * w + x] = c
    }
  }
}
const KING_TALONS = [
  { bl: [157.5, 196], br: [171.5, 191], tip: [164.5, 231], cl: [156, 216], cr: [176, 221] },
  { bl: [119.5, 226], br: [133.5, 222], tip: [138.5, 254], cl: [122, 247], cr: [138, 236] },
  { bl: [80.5, 236], br: [93, 231.5], tip: [108.5, 257.5], cl: [86, 254], cr: [101, 240] },
]

const DAWN_BAT = {
  // the shape the image tool drew there: a fat dark bottle with a gold label and a cap
  old: [
    [413, 127],
    [425, 127],
    [427, 146],
    [429, 170],
    [427, 190],
    [422, 207],
    [411, 219],
    [399, 227],
    [382, 228],
    [377, 218],
    [382, 199],
    [390, 178],
    [398, 157],
    [406, 141],
  ],
  b: [387.5, 222],
  k: [420.5, 128],
}
// Danbi's hand over her knee: a fingerless glove the flattening left as a navy blot. Drawn again:
// the back of the glove with its knuckle ridge, the sunset's rim down its outer edge, and three
// bare fingertips hanging below it
const DAWN_GLOVE = [
  [301, 131],
  [307, 133],
  [305, 140],
  [301, 146],
  [296, 148.5],
  [290.5, 147],
  [290, 141],
  [294, 135],
]
function glove(idx, w, h, pal) {
  const P = (c) => nearest(pal, c)
  const C = {
    ink: P([21, 15, 30]),
    dark: P([38, 30, 55]),
    mid: P([55, 43, 84]),
    lit: P([109, 88, 137]),
    rim: P([251, 167, 75]),
    skin: P([225, 123, 111]),
    skinL: P([246, 141, 120]),
  }
  const inG = (x, y) => inPoly(x + 0.5, y + 0.5, DAWN_GLOVE)
  for (let y = 128; y < 152; y++)
    for (let x = 286; x < 310; x++) {
      if (!inG(x, y)) continue
      const out = (dx, dy) => !inG(x + dx, y + dy)
      let c = C.dark
      if (out(-1, 0) || (out(0, -1) && x < 300)) c = C.rim
      else if (out(1, 0) || out(0, 1)) c = C.ink
      else if (y === 143 || (y === 142 && x > 298))
        c = C.mid // the knuckle ridge
      else if (out(-1, -1) || out(-2, 0)) c = C.lit // the back of the hand takes the sky
      idx[y * w + x] = c
    }
  // fingertips: 2 px wide, a dark line between them, the lit one outermost
  for (const [x, len] of [
    [291, 3],
    [294, 4],
    [297, 3],
  ])
    for (let j = 0; j < len; j++) {
      const y = 148 + j
      idx[y * w + x] = j === len - 1 ? C.skin : C.skinL
      idx[y * w + x + 1] = C.skin
      if (j < len - 1 && !inG(x + 2, y)) idx[y * w + x + 2] = C.ink
    }
}
// Danbi's legs came out of the flattening as one salmon mass that ran into the jacket, a navy blot
// for a sock and a red blot for a sneaker. Drawn again as flat clusters with lines between them:
// the lit shin, the thigh behind it, the far shin in shade, a striped sock and a laced high-top.
const DAWN_LEGS = {
  shin: [
    [304, 137],
    [310, 146],
    [312, 160],
    [313, 170],
    [306, 177],
    [303, 180.5],
    [292, 177.5],
    [294, 168],
    [297, 158],
    [301, 147],
  ],
  thigh: [
    [305, 136],
    [313, 133],
    [321, 137],
    [328, 144],
    [334, 153],
    [338, 160],
    [338, 166],
    [327, 166],
    [322, 169],
    [318, 173],
    [313, 170],
    [312, 160],
    [310, 146],
  ],
  far: [
    [306, 177],
    [313, 171],
    [317, 172.5],
    [319, 186],
    [319, 199],
    [306, 199],
    [303, 193],
    [303.5, 181],
  ],
  sock: [
    [291.5, 177.5],
    [304, 181],
    [303.5, 193],
    [288, 189.5],
    [289, 184],
  ],
  foot: [
    [304, 199.5],
    [319, 199.5],
    [325, 205],
    [325, 209],
    [303, 209],
    [303, 203],
  ],
  shoe: [
    [287, 188],
    [301, 192],
    [303, 198],
    [302.5, 207],
    [266, 208],
    [267, 204],
    [273, 201],
    [279, 196.5],
    [283, 192],
  ],
}
const segD = (x, y, [ax, ay], [bx, by]) => {
  const dx = bx - ax,
    dy = by - ay
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(x - ax - t * dx, y - ay - t * dy)
}
// distance to a run of a polygon's edges, from point i to point j (wrapping)
const runD = (x, y, P, i, j) => {
  let d = Infinity
  for (let k = i; k !== j; k = (k + 1) % P.length) d = Math.min(d, segD(x, y, P[k], P[(k + 1) % P.length]))
  return d
}
function legs(idx, w, h, pal) {
  const P = (c) => nearest(pal, c)
  const C = {
    ink: P([21, 15, 30]),
    line: P([99, 22, 37]),
    lit: P([246, 141, 120]),
    mid: P([237, 115, 106]),
    cool: P([219, 109, 130]),
    shade: P([195, 57, 60]),
    deep: P([142, 26, 40]),
    navy: P([38, 30, 55]),
    navyL: P([87, 61, 106]),
    pale: P([242, 186, 171]),
    white: P([234, 221, 196]),
  }
  const rim = new Set([P([251, 167, 75]), P([252, 198, 82]), P([253, 235, 119])])
  const navy = new Set([C.navy, P([55, 43, 84]), P([37, 24, 46])])
  const { shin, thigh, far, sock, shoe } = DAWN_LEGS
  const src = idx.slice()
  for (let y = 130; y < 212; y++)
    for (let x = 262; x < 342; x++) {
      const X = x + 0.5,
        Y = y + 0.5,
        i = y * w + x
      const keepRim = rim.has(src[i])
      if (inPoly(X, Y, shoe)) {
        // sunset on the instep, shade under the ankle and along the sole
        const top = runD(X, Y, shoe, 4, 0),
          low = runD(X, Y, shoe, 1, 4)
        idx[i] = keepRim && top < 2 ? src[i] : top < 1.6 ? C.mid : low < 2.6 || x > 296 ? C.deep : C.shade
      } else if (inPoly(X, Y, sock)) {
        const t = Y - (177.5 + (X - 291.5) * 0.28) // depth below the cuff's top edge
        const edge = runD(X, Y, sock, 1, 3)
        idx[i] =
          edge < 1
            ? C.ink
            : (t > 1.4 && t < 2.6) || (t > 4.2 && t < 5.4)
              ? x < 295
                ? C.white
                : C.pale
              : C.navy
      } else if (inPoly(X, Y, shin)) {
        const front = runD(X, Y, shin, 6, 0),
          back = runD(X, Y, shin, 1, 5)
        idx[i] = keepRim && front < 2.5 ? src[i] : back < 1 ? C.line : front < 4.2 ? C.lit : C.mid
      } else if (inPoly(X, Y, thigh)) {
        const top = runD(X, Y, thigh, 0, 3),
          coat = runD(X, Y, thigh, 3, 6),
          under = runD(X, Y, thigh, 6, 10)
        idx[i] =
          coat < 1
            ? C.line
            : under < 1
              ? C.line
              : coat < 4.5 || under < 3
                ? C.cool
                : top < 2.2
                  ? C.lit
                  : C.mid
      } else if (inPoly(X, Y, far)) {
        const left = runD(X, Y, far, 6, 0),
          right = runD(X, Y, far, 1, 4)
        // skin in shade, with the near leg's shadow across its top and down its left
        const cast = runD(X, Y, far, 0, 1)
        idx[i] = keepRim && right < 3 ? src[i] : left < 1 ? C.line : left < 3 || cast < 3.5 ? C.shade : C.cool
      } else if (inPoly(X, Y, DAWN_LEGS.foot)) {
        idx[i] =
          keepRim && x > 315
            ? src[i]
            : y >= 207
              ? C.navyL
              : runD(X, Y, DAWN_LEGS.foot, 5, 1) < 1
                ? C.ink
                : C.line
      } else if (y < 198 && x >= 316 && navy.has(src[i])) {
        // her shorts: one flat navy, the hem catching the sky where it faces left
        const open = (dx, dy) => !navy.has(src[(y + dy) * w + x + dx]) && src[(y + dy) * w + x + dx] !== C.ink
        idx[i] = open(-1, 0) || open(-1, -1) ? C.navyL : C.navy
      }
    }
  // laces: three pale bars across the instep, and the tongue under the cuff
  for (const [x, y] of [
    [276, 201],
    [279, 198],
    [282, 195],
  ])
    for (let k = 0; k < 4; k++) idx[(y + k) * w + x + k] = k === 3 ? C.deep : C.pale
  for (let x = 285; x < 289; x++) idx[190 * w + x] = idx[191 * w + x + 1] = C.pale
  // the rubber toe cap and the round patch on the ankle
  for (let y = 203; y < 208; y++)
    for (let x = 266; x < 273; x++)
      if (inPoly(x + 0.5, y + 0.5, shoe)) idx[y * w + x] = x === 272 ? C.deep : y < 205 ? C.white : C.pale
  for (let k = 0; k < 9; k++) idx[(196 + ((k / 3) | 0)) * w + 292 + (k % 3)] = k === 4 ? C.deep : C.pale
  // the sole: a pale band of its own under a line, and ink where it meets the roof
  for (let x = 265; x < 303; x++) {
    idx[208 * w + x] = C.ink
    idx[209 * w + x] = x < 290 ? C.white : C.pale
    idx[210 * w + x] = C.pale
    if (!rim.has(src[211 * w + x])) idx[211 * w + x] = C.ink
  }
}
// The poster's tiger, in still pixels: its body (head, mane and the flames round them, clear of
// her hair and the bat), the mouth's cavity, the tongue, the four fangs and the eye.
const POSTER_TIGER = {
  body: [
    [400, 0],
    [480, 0],
    [480, 104],
    [442, 104],
    [426, 64],
    [408, 46],
    [400, 26],
  ],
  hair: [
    [349, 50],
    [372, 52],
    [398, 55],
    [418, 68],
    [424, 95],
    [418, 112],
    [396, 113],
    [388, 100],
    [381, 84],
    [366, 76],
    [354, 62],
  ],
  mouth: [
    [429, 48],
    [431, 43],
    [436, 40],
    [443, 37.5],
    [452, 37],
    [460, 40],
    [466, 44],
    [469, 49],
    [468, 56],
    [465, 63],
    [462, 70],
    [458, 76],
    [452, 79.5],
    [444, 79],
    [437, 76],
    [432, 71],
    [429, 64],
    [428, 56],
  ],
  tongue: [
    [437, 63],
    [442, 57.5],
    [449, 56.5],
    [454, 60],
    [456, 66],
    [455, 72],
    [450, 76.5],
    [443, 76.5],
    [438, 70],
  ],
  fangs: [
    [
      [446.5, 36],
      [453, 36],
      [452.5, 42],
      [451, 48],
      [449, 54],
      [447.5, 54],
      [447, 47],
      [446.5, 41],
    ],
    [
      [465, 42.5],
      [470.5, 45],
      [470, 51],
      [467.5, 55.5],
      [464.5, 59.5],
      [463.5, 59],
      [464.5, 53],
      [465, 47],
    ],
    [
      [440, 61.5],
      [441.8, 61.5],
      [442, 68],
      [441.5, 75.5],
      [435, 74.5],
      [436.5, 69.5],
      [438.5, 65],
    ],
    [
      [456, 67.5],
      [457.8, 67.5],
      [457.8, 73],
      [456.5, 78.8],
      [450.5, 78],
      [452.5, 73.5],
      [454.5, 70],
    ],
  ],
  nose: [
    [464, 29],
    [473, 28],
    [474.5, 32],
    [471, 37],
    [466, 35.5],
  ],
  // K ink, W white, d the stripes' dark
  eye: {
    x: 439,
    y: 13,
    rows: [
      '..dddddddd....',
      '.dKKKKKKKKKd..',
      'dKKWWWWKKWWKd.',
      '.dKWWWWKKWWWKd',
      '..dKKWWWWWWKd.',
      '....dKKKKKKd..',
      '.....dddddd...',
    ],
  },
}
// The radio's red case: the image tool's rust came through the flattening as ragged dark smears
// with stray sparks in them. Inside the side panel the grid is sorted into paint and bare metal, a
// 5x5 mode filter gathers the chips into clusters, the paint takes three flat reds by where it is
// on the case, and every chip gets a lit lip of paint along its lower edge.
const RADIO_SIDE = [
  [63, 124],
  [72, 114],
  [84, 112],
  [84, 120],
  [102, 120],
  [104, 110],
  [113, 104],
  [119, 106],
  [119, 236],
  [104, 240],
  [86, 238],
  [83, 208],
  [63, 205],
]
function chippedPaint(idx, w, h, pal, poly, bevel) {
  const P = (c) => nearest(pal, c)
  const T = [P([192, 21, 29]), P([150, 13, 29]), P([112, 18, 27]), P([23, 11, 19])]
  const lip = P([235, 47, 22])
  const L = pal.rgb.map(([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b)
  // only the paint and the chips: brass, the bracket and the bowls keep their pixels
  const cls = new Int8Array(w * h).fill(-1)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!inPoly(x + 0.5, y + 0.5, poly)) continue
      const [r, g, b] = pal.rgb[idx[y * w + x]]
      const l = L[idx[y * w + x]]
      if (r > 1.9 * g && r > 1.9 * b) cls[y * w + x] = l > 68 ? 0 : l > 52 ? 1 : 2
      else if (l < 45) cls[y * w + x] = 3
      else if (r > 1.25 * g && l < 150) cls[y * w + x] = 1 // rust sparks: back to paint
    }
  for (let pass = 0; pass < 2; pass++) {
    const src = cls.slice()
    for (let y = 2; y < h - 2; y++)
      for (let x = 2; x < w - 2; x++) {
        if (src[y * w + x] < 0) continue
        const n = [0, 0, 0, 0]
        for (let dy = -2; dy <= 2; dy++)
          for (let dx = -2; dx <= 2; dx++) {
            const c = src[(y + dy) * w + x + dx]
            if (c >= 0) n[c] += c === 3 ? 1 : 1.6 // a chip needs a clear majority: the case stays red
          }
        let b = src[y * w + x]
        for (let c = 0; c < 4; c++) if (n[c] > n[b]) b = c
        cls[y * w + x] = b
      }
  }
  // the paint's tone follows the case, not the blotches: the lit bevel by the grille, the flat
  // side, and the foot of it in the table's shade
  for (let i = 0; i < cls.length; i++) {
    if (cls[i] < 0) continue
    const x = i % w,
      y = (i / w) | 0
    if (cls[i] === 3) idx[i] = T[3]
    else if (cls[i - w] === 3) idx[i] = lip
    else idx[i] = T[x >= bevel ? 0 : y > 204 - (x - poly[0][0]) * 0.15 ? 2 : 1]
  }
}
const PAINT = {
  // the ballpark by the river: its lit grass is the only green out there, and the sky's palette
  // turned it the yellow of the lamps
  dawn_gangsoe(idx, w, h, pal) {
    const grass = nearest(pal, [120, 190, 130]),
      dirt = nearest(pal, [150, 110, 90])
    for (let y = 188; y < 206; y++)
      for (let x = 112; x < 172; x++) {
        const [r, g, b] = pal.rgb[idx[y * w + x]]
        if (r > 190 && g > 130 && b < 130) idx[y * w + x] = g > 165 ? grass : dirt
      }
  },
  // The title poster's tiger spirit. The flattening left its head as cyan camouflage: an ink line
  // round every stripe, confetti between them, a white blob for an eye and a patchwork mouth. The
  // stripes lose the ink (a spirit is light, not a cut-out) and patches under 6 px join what
  // surrounds them; the eye, the mouth, the tongue and the four fangs are drawn again on the grid.
  poster(idx, w, h, pal) {
    const P = (c) => nearest(pal, c)
    const C = {
      ink: P([8, 7, 24]),
      navy: P([17, 28, 82]),
      deep: P([6, 74, 107]),
      teal: P([18, 130, 154]),
      mid: P([25, 187, 200]),
      lit: P([49, 242, 242]),
      white: P([236, 239, 240]),
    }
    const inside = (poly, x, y) => inPoly(x + 0.5, y + 0.5, poly)
    const each = (poly, f) => {
      const xs = poly.map((p) => p[0]),
        ys = poly.map((p) => p[1])
      for (
        let y = Math.max(0, Math.floor(Math.min(...ys)));
        y <= Math.min(h - 1, Math.ceil(Math.max(...ys)));
        y++
      )
        for (
          let x = Math.max(0, Math.floor(Math.min(...xs)));
          x <= Math.min(w - 1, Math.ceil(Math.max(...xs)));
          x++
        )
          if (inside(poly, x, y)) f(x, y, y * w + x)
    }
    const { body, hair, mouth, tongue, fangs, eye, nose } = POSTER_TIGER
    each(body, (x, y, i) => {
      if (idx[i] === C.ink) idx[i] = C.deep
    })
    // patches under `min` pixels join whatever surrounds them most
    const settle = (poly, min) => {
      const seen = new Uint8Array(w * h)
      each(poly, (x, y, i) => {
        if (seen[i]) return
        const v = idx[i],
          run = [i],
          round = new Map()
        seen[i] = 1
        for (let q = 0; q < run.length; q++) {
          const j = run[q],
            jx = j % w
          for (const n of [jx > 0 ? j - 1 : -1, jx < w - 1 ? j + 1 : -1, j - w, j + w]) {
            if (n < 0 || n >= w * h) continue
            if (idx[n] !== v) round.set(idx[n], (round.get(idx[n]) || 0) + 1)
            else if (!seen[n]) {
              seen[n] = 1
              run.push(n)
            }
          }
        }
        if (run.length >= min) return
        let b = v,
          bc = 0
        for (const [u, c] of round) if (c > bc) [b, bc] = [u, c]
        for (const j of run) idx[j] = b
      })
    }
    for (let pass = 0; pass < 2; pass++) settle(body, 6)
    // her hair on the tiger's side: brown and violet confetti in the pale mass, and one magenta
    // blot the image tool left in its shadow
    const blot = P([150, 50, 150])
    if (pal.rgb[blot][0] > 110 && pal.rgb[blot][1] < 100)
      each(hair, (x, y, i) => {
        if (idx[i] === blot) idx[i] = P([88, 66, 110])
      })
    for (let pass = 0; pass < 2; pass++) settle(hair, 5)
    // the mouth: one dark cavity with an ink lip, the tongue lit from the upper left
    const edge = (poly, x, y) =>
      !inside(poly, x - 1, y) || !inside(poly, x + 1, y) || !inside(poly, x, y - 1) || !inside(poly, x, y + 1)
    // lips: two pixels of the stripes' dark round the cavity, so it sits in the muzzle; gums: the
    // same dark two pixels deep under the upper lip and over the lower one
    for (let y = 32; y < 86; y++)
      for (let x = 422; x < 476; x++) {
        if (inside(mouth, x, y)) continue
        let near = false
        for (let j = -2; j <= 2 && !near; j++)
          for (let k = -2; k <= 2 && !near; k++) near = inside(mouth, x + k, y + j)
        if (near) idx[y * w + x] = C.deep
      }
    each(mouth, (x, y, i) => {
      const gum =
        !inside(mouth, x, y - 2) ||
        !inside(mouth, x, y + 2) ||
        !inside(mouth, x, y - 3) ||
        !inside(mouth, x, y + 3)
      // the throat is the dark; the lower jaw catches the spirit's own light
      idx[i] = edge(mouth, x, y) ? C.ink : gum || y > 59 + (x - 430) * 0.12 ? C.deep : C.navy
    })
    // the nose: a dark pad at the front of the muzzle
    each(nose, (x, y, i) => (idx[i] = edge(nose, x, y) ? C.ink : C.navy))
    each(tongue, (x, y, i) => {
      if (!inside(mouth, x, y)) return
      idx[i] =
        !inside(tongue, x + 1, y) || !inside(tongue, x, y + 1)
          ? C.teal
          : !inside(tongue, x - 1, y) || !inside(tongue, x, y - 1)
            ? C.lit
            : C.mid
    })
    // a row of small teeth under the upper lip and over the lower one, between the fangs
    const col = (x) => {
      const ys = []
      for (let y = 30; y < 84; y++) if (inside(mouth, x, y) && !edge(mouth, x, y)) ys.push(y)
      return ys
    }
    for (const x of [434, 436, 438, 440, 442, 444, 455, 457, 459, 461]) {
      const ys = col(x)
      if (ys.length > 6) idx[ys[0] * w + x] = idx[ys[1] * w + x] = C.white
    }
    for (const x of [431, 433, 444, 446, 448]) {
      const ys = col(x)
      if (ys.length > 6) idx[ys.at(-1) * w + x] = idx[ys.at(-2) * w + x] = C.white
    }
    // fangs: white, the far side in the spirit's own light, ink where they cross the cavity
    for (const f of fangs) {
      each(f, (x, y) => {
        for (const [dx, dy] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ]) {
          const X = x + dx,
            Y = y + dy
          if (!inside(f, X, Y)) idx[Y * w + X] = inside(mouth, X, Y) ? C.ink : C.deep
        }
      })
    }
    for (const f of fangs)
      each(f, (x, y, i) => (idx[i] = !inside(f, x + 1, y) && inside(f, x - 1, y) ? C.lit : C.white))
    // the eye: a heavy lid slanting down to the nose, a slit pupil
    eye.rows.forEach((row, j) =>
      [...row].forEach((ch, k) => {
        if (ch !== '.') idx[(eye.y + j) * w + eye.x + k] = { K: C.ink, W: C.white, c: C.lit, d: C.deep }[ch]
      })
    )
  },
  // a jacket sleeve (the cut cast's, left on a seat) in the corner the pan ends on: the field
  // runs on over it, mirrored from its left
  story_gate(idx, w, h) {
    const sleeve = [
      [416, 185],
      [443, 184],
      [453, 191],
      [463, 202],
      [466, 214],
      [393, 214],
      [397, 205],
      [407, 193],
    ]
    wipe(idx, w, h, sleeve, [470, 200], [1, 0])
  },
  story_radio(idx, w, h, pal) {
    chippedPaint(idx, w, h, pal, RADIO_SIDE, 109)
  },
  story_king(idx, w, h, pal) {
    const P = (c) => nearest(pal, c)
    const C = {
      ink: P([10, 13, 34]),
      pale: P([241, 230, 214]),
      gold: P([242, 206, 122]),
      mid: P([223, 162, 93]),
      shade: P([174, 119, 73]),
    }
    for (const t of KING_TALONS) talon(idx, w, h, pal, t, C)
  },
  dawn(idx, w, h, pal) {
    legs(idx, w, h, pal)
    glove(idx, w, h, pal)
    const { old, b, k } = DAWN_BAT
    wipe(idx, w, h, old, [(b[0] + k[0]) / 2, (b[1] + k[1]) / 2], [1, 0], true)
    // a plain ash bat, lit by the sunset on her side: the palette has no dark brown, and a dark bat
    // vanished into the roof tiles
    bat(idx, w, h, pal, b, k, {
      hot: [251, 167, 75],
      lit: [198, 115, 68],
      body: [157, 90, 66],
      shade: [112, 69, 63],
      ink: [21, 15, 30],
      tape: [252, 198, 82],
      tapeD: [157, 90, 66],
      // the tiger's light on the far edge where it stands behind; ink below, on the roof
      rim: (t) => (t > 0.45 ? [71, 218, 220] : [21, 15, 30]),
    })
  },
}

// The candidates the sheets compare. grid: screen pixels per art pixel; colors: palette size;
// smooth: Kuwahara radius on the grid; lines: how far (luma) a thin line must stand off the
// flattened picture to come back; dither: ordered-dither strength on lightness (0 = flat); ink:
// drawn edges on dark shapes. A ships: B's dither reads as a filter's checkerboard in the skies and
// 24 colours lose Taejin's teal; on C's 2x grid faces, hands and the talismans turn to mush.
export const VARIANTS = {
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

const glyphs = await bdfGlyphs('Galmuri9', '勅令')
async function treat(name, v) {
  const base = await load(GEN + name + '.png')
  let im = shrink(base, v.grid)
  const st = STILLS[name]
  if (v.smooth) {
    const raw = im
    im = keepLines(im, kuwahara(im, v.smooth), v.lines ?? 48)
    // crisp boxes skip the flattening: small hard forms (talons, fingers, a shin) that the
    // Kuwahara windows merge into one dark mass
    const put = (boxes, from) => {
      for (const [cx, cy, cw, ch] of boxes || [])
        for (let y = Math.floor(cy / v.grid); y < Math.min(im.h, Math.ceil((cy + ch) / v.grid)); y++)
          for (let x = Math.floor(cx / v.grid); x < Math.min(im.w, Math.ceil((cx + cw) / v.grid)); x++)
            for (let q = 0; q < 3; q++) im.d[(y * im.w + x) * 3 + q] = from.d[(y * im.w + x) * 3 + q]
    }
    put(st.crisp, raw)
    // calm boxes flatten twice as wide: engraving the image tool scribbled over a big plain form
    // (Heukbeom's gauntlet), which on the plain pass stays a speckle of gold and navy
    if (st.calm) put(st.calm, keepLines(raw, kuwahara(raw, st.calmR ?? v.smooth + 1), (v.lines ?? 48) * 1.5))
  }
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
  const f = st.focus || st.face
  const focus = (Array.isArray(f[0]) ? f : [f]).map((b) => b.map((q) => Math.floor(q / v.grid)))
  const pal = palette(im, st.colors ?? v.colors, focus, st.own ?? v.own ?? 8)
  const idx = index(im, pal, v.dither)
  tidy(idx, im.w, im.h, pal)
  if (v.ink) ink(idx, im.w, im.h, pal)
  // hand fixes on the finished grid (still pixels, so only on the 1x grid that ships)
  if (v.grid === 1) PAINT[name]?.(idx, im.w, im.h, pal)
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
  // shape: outlines round every piece of the kit the sprites dye (Sori's jacket, stripes and socks,
  // Gangsoe's vest with its tiger), so neither hair nor lit skin next to them takes the colour and
  // no piece takes half of it; leave: what lies inside an outline and is not kit; wide: spots of the
  // jacket the light carried out of the band
  story_sori: {
    char: 'sori',
    // prettier-ignore
    shape: [
      [[20, 214], [21, 198], [30, 184], [40, 174], [64, 170], [76, 160], [81, 152], [85, 134], [98, 130], [118, 130], [136, 140], [149, 141], [149, 126], [158, 120], [176, 122], [196, 118], [206, 120], [200, 128], [190, 140], [196, 170], [188, 182], [180, 186], [164, 196], [140, 202], [128, 206], [130, 218], [122, 230], [122, 242], [100, 252], [66, 252], [58, 240], [55, 215], [40, 217]],
      [[204, 168], [216, 172], [226, 187], [238, 180], [241, 165], [250, 166], [250, 188], [240, 208], [226, 214], [214, 217], [206, 196]],
      [[156, 219], [186, 219], [186, 231], [174, 236], [170, 262], [160, 270], [96, 270], [118, 256], [146, 246], [150, 230]],
    ],
  },
  story_gangsoe: {
    char: 'gangsoe',
    cloth: [8, 60, 0.3],
    lmax: 0.8,
    // prettier-ignore
    shape: [
      [[322, 96], [330, 93], [340, 107], [350, 115], [362, 113], [374, 119], [384, 133], [391, 150], [392, 163], [386, 177], [376, 184], [362, 190], [350, 190], [334, 187], [322, 182], [312, 175], [300, 171], [285, 168], [300, 159], [318, 153], [330, 142], [334, 130], [334, 114]],
      [[411, 109], [426, 99], [434, 101], [442, 111], [457, 107], [459, 114], [448, 123], [445, 135], [438, 137], [429, 124], [420, 113]],
      [[166, 226], [178, 210], [194, 192], [206, 189], [207, 197], [222, 193], [243, 193], [244, 203], [226, 218], [206, 217], [190, 221], [168, 238]],
      [[160, 238], [178, 237], [187, 246], [199, 235], [213, 231], [213, 238], [198, 244], [184, 253], [168, 262]],
      [[453, 218], [462, 211], [472, 221], [480, 229], [480, 253], [462, 253], [456, 237]],
    ],
  },
  dawn_sori: {
    char: 'sori',
    // prettier-ignore
    shape: [
      [[307, 96], [312, 86], [340, 81], [352, 79], [372, 84], [384, 91], [393, 101], [397, 118], [395, 126], [399, 132], [406, 142], [407, 151], [398, 160], [398, 172], [384, 172], [360, 160], [342, 160], [340, 150], [336, 130], [330, 122], [318, 122], [307, 112]],
      [[262, 160], [276, 158], [280, 148], [296, 126], [302, 119], [314, 125], [326, 143], [336, 161], [344, 171], [354, 163], [363, 168], [357, 181], [344, 185], [330, 179], [318, 157], [309, 168], [310, 186], [300, 196], [262, 206]],
    ],
    wide: [
      [309, 89, 323, 103],
      [349, 89, 359, 98],
      [352, 124, 361, 131],
      [384, 104, 392, 114],
      [396, 141, 407, 150],
    ],
  },
  dawn_gangsoe: {
    char: 'gangsoe',
    cloth: [8, 60, 0.3],
    lmax: 0.8,
    // prettier-ignore
    shape: [
      [[322, 100], [325, 88], [333, 77], [345, 70], [360, 71], [368, 69], [374, 63], [392, 63], [404, 68], [414, 75], [427, 83], [438, 94], [446, 104], [447, 116], [445, 124], [449, 131], [454, 145], [454, 150], [440, 144], [420, 147], [395, 156], [376, 161], [368, 167], [361, 160], [348, 148], [347, 133], [356, 130]],
    ],
    // prettier-ignore
    leave: [
      [[322, 100], [331, 97], [335, 84], [344, 77.5], [352, 77], [361, 78], [369, 84], [374, 92], [375.5, 104], [373, 113], [369, 119], [360, 127], [350, 133], [340, 137], [322, 137]],
    ],
  },
  // the sunset lights her skin into the red band: lmax keeps her face and legs out
  // cut: her shin, whose sunset shade joins the sleeve's patch through the redrawn glove, and
  // her red sneaker below it
  dawn: { char: 'danbi', box: [270, 70, 160, 165], lmax: 0.55, cut: [262, 140, 62, 72] },
  // the white stripes cut the jacket into patches: small ones count here; cut: a red lining that
  // shows through her hair by the ear, which would read as a dyed spot in her hair
  story_homer: { char: 'danbi', box: [0, 110, 300, 157], least: 0.03, cut: [0, 110, 60, 35] },
  // cloth: hue range and least saturation of the whole jacket, shade included. The sunrise pushes
  // his teal past both ends of the band, so the layer brings those pixels back inside it; without
  // that the dye took the lit half and left the folds teal. cut: the streak in his hair stays teal,
  // as it does on the sprites.
  dawn_city: { char: 'taejin', fig: 'dawn_city_fig', cloth: [160, 216, 0.28], cut: [360, 80, 90, 40] },
  // the box starts at the collar, under the same streak
  story_jin: { char: 'taejin', box: [83, 640, 253, 226], cloth: [160, 208, 0.28], least: 0.002 },
  // Danbi from behind under Heukbeom (the last card and splash in her run): the box starts at her
  // shoulders and stops short of the red robe hanging past her head and her left arm
  story_king: { char: 'danbi', box: [194, 176, 66, 62], least: 0.03 },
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
// a cloth pixel brought inside the band the game dyes, at its own lightness: not to the band's far
// edge, where the folds would come out a different colour from the cloth
function intoBand([lo, hi, smin], c) {
  const [h, s, l] = hsl(...c)
  const h2 = Math.min(hi - 14, Math.max(lo + 4, h)),
    s2 = Math.max(smin + 0.05, s)
  const f = (n) => {
    const k = (n + h2 / 30) % 12
    return Math.round(255 * (l - s2 * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
  }
  return [f(0), f(8), f(4)]
}
async function dyeLayer(name, im, file) {
  const { char, box, fig, lmax = 1, least = 0.15, cut, cloth, shape, leave = [], wide = [] } = DYE[name]
  const band = PALETTES[char].band
  const px = (i) => [im.d[i * 3], im.d[i * 3 + 1], im.d[i * 3 + 2]]
  const out_ = (i) => {
    if (!cut) return false
    const x = i % im.w,
      y = (i / im.w) | 0
    return x >= cut[0] && y >= cut[1] && x < cut[0] + cut[2] && y < cut[1] + cut[3]
  }
  const dyed = (c, i) => !out_(i) && inBand(cloth ?? band, c) && hsl(...c)[2] <= lmax
  const keep = new Uint8Array(im.w * im.h)
  if (shape) {
    for (let i = 0; i < keep.length; i++) {
      const x = (i % im.w) + 0.5,
        y = ((i / im.w) | 0) + 0.5
      if (!shape.some((p) => inPoly(x, y, p)) || leave.some((p) => inPoly(x, y, p))) continue
      const lit = wide.some(([a, b, c, d]) => x > a && y > b && x < c && y < d)
      if (dyed(px(i), i) || (lit && inBand([band[0], 350, band[2]], px(i)))) keep[i] = 1
    }
  } else if (fig) {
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
      out.set(cloth || wide.length ? intoBand(band, px(i)) : px(i), i * 4)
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
export const PICK = 'A'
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
