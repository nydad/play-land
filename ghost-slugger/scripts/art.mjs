// Turns the hi-res source art in assets/ into the low-res pixel art the game draws 1:1.
// Output: assets/gen/sprites.png + sprites.json, backgrounds, portraits, logo + icons (logo.mjs), bitmap fonts.
// Run with `npm run art` after changing anything in assets/. The output is committed.
import sharp from 'sharp'
import fs from 'node:fs/promises'
import { bdfGlyphs, textBits, fixTalisman } from './glyphs.mjs'
import { jinFrame, cast } from './figure.mjs'
import { craneFlag } from './flags.mjs'
import { graft, toBank } from './bank.mjs'
import { stride } from './stride.mjs'
import { unmatte } from './matte.mjs'
import { liveries } from './livery.mjs'

const SRC = 'assets/'
const OUT = 'assets/gen/'
// Fight sprites and stage plates are baked at the camera zoom (src/core/util.js ZOOM), so the
// zoomed-in fight still draws them 1:1. Menu icons stay at 1x.
const DENS = 1.5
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

// ---------- colour, masks and paint (fixes on source art before any resize) ----------
const hsv = (r, g, b) => {
  r /= 255
  g /= 255
  b /= 255
  const mx = Math.max(r, g, b),
    mn = Math.min(r, g, b),
    d = mx - mn
  let h = 0
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx]
}
const rgb = (h, s, v) => {
  const f = (n) => {
    const k = (n + h / 60) % 6
    return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))))
  }
  return [f(5), f(3), f(1)]
}
const luma = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const inPoly = (x, y, p) => {
  let c = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i],
      [xj, yj] = p[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}
const inBox = (x, y, boxes) => boxes.some(([a, b, c, d]) => x >= a && x < c && y >= b && y < d)
// fn(r, g, b, [h, s, v], x, y) -> new [r, g, b] or null, over every pixel of a rect that isn't clear
const recolor = (img, x0, y0, x1, y1, fn) => {
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const k = (y * img.w + x) * 4
      if (img.d[k + 3] < 20) continue
      const o = fn(img.d[k], img.d[k + 1], img.d[k + 2], hsv(img.d[k], img.d[k + 1], img.d[k + 2]), x, y)
      if (!o) continue
      for (let c = 0; c < 3; c++) img.d[k + c] = Math.max(0, Math.min(255, Math.round(o[c])))
    }
}
// Fill the pixels of a rect that pass test() from their neighbours, ring by ring: a mark
// disappears and the surface's own gradient carries on under it.
const inpaint = (img, x0, y0, x1, y1, test) => {
  const w = x1 - x0,
    h = y1 - y0
  const hole = new Uint8Array(w * h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = ((y0 + y) * img.w + x0 + x) * 4
      if (test(img.d[k], img.d[k + 1], img.d[k + 2], x0 + x, y0 + y)) hole[y * w + x] = 1
    }
  for (let pass = 0; pass < w + h; pass++) {
    const fill = []
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (!hole[y * w + x]) continue
        let n = 0
        const s = [0, 0, 0]
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx,
              ny = y + dy
            if (nx < 0 || ny < 0 || nx >= w || ny >= h || hole[ny * w + nx]) continue
            const k = ((y0 + ny) * img.w + x0 + nx) * 4
            for (let c = 0; c < 3; c++) s[c] += img.d[k + c]
            n++
          }
        if (n) fill.push([x, y, s.map((v) => Math.round(v / n))])
      }
    if (!fill.length) break
    for (const [x, y, c] of fill) {
      const k = ((y0 + y) * img.w + x0 + x) * 4
      for (let i = 0; i < 3; i++) img.d[k + i] = c[i]
      hole[y * w + x] = 0
    }
  }
}
// 4-connected opaque regions of a rect, largest first: {n, l, t, r, b, id} plus a label map
const regions = (img, x0, y0, x1, y1, cut = 60) => {
  const w = x1 - x0,
    h = y1 - y0
  const lab = new Int32Array(w * h).fill(-1)
  const solid = (x, y) => img.d[((y0 + y) * img.w + x0 + x) * 4 + 3] > cut
  const list = []
  const stack = []
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (lab[y * w + x] >= 0 || !solid(x, y)) continue
      const c = { id: list.length, n: 0, l: x, r: x, t: y, b: y }
      lab[y * w + x] = c.id
      stack.push(y * w + x)
      while (stack.length) {
        const i = stack.pop(),
          px = i % w,
          py = (i - px) / w
        c.n++
        if (px < c.l) c.l = px
        if (px > c.r) c.r = px
        if (py < c.t) c.t = py
        if (py > c.b) c.b = py
        for (const [nx, ny] of [
          [px + 1, py],
          [px - 1, py],
          [px, py + 1],
          [px, py - 1],
        ]) {
          if (nx < 0 || ny < 0 || nx >= w || ny >= h || lab[ny * w + nx] >= 0 || !solid(nx, ny)) continue
          lab[ny * w + nx] = c.id
          stack.push(ny * w + nx)
        }
      }
      list.push(c)
    }
  list.sort((a, b) => b.n - a.n)
  return { list, lab, w }
}

// ---------- sprite sheets ----------
// [row y starts], [row y ends], [per-row x boundaries]; measured on the source sheets.
// Rows are measured separately because the end poses need more room than a guard stance.
const grid = (ys, xs) => [ys.slice(0, -1), ys.slice(1), xs.map((row) => [0, ...row])]
const cells = {
  baekrang: grid(
    [0, 314, 604, 941, 1254],
    [
      [314, 609, 912],
      [314, 603, 907],
      [314, 627, 941],
      [298, 584, 941],
    ]
  ),
  sunra: grid(
    [0, 314, 627, 941, 1254],
    [
      [314, 627, 941],
      [314, 627, 941],
      [314, 598, 933],
      [314, 618, 915],
    ]
  ),
  sunra_hit: grid(
    [0, 314, 627, 941, 1254],
    [
      [314, 609, 932],
      [314, 598, 928],
      [314, 606, 931],
      [314, 599, 926],
    ]
  ),
  sori: grid(
    [0, 311, 619, 936, 1254],
    [
      [312, 626, 935],
      [292, 603, 957],
      [309, 612, 952],
      [320, 601, 952],
    ]
  ),
  gangsoe: grid(
    [0, 311, 624, 932, 1254],
    [
      [309, 627, 941],
      [289, 607, 963],
      [302, 610, 953],
      [323, 606, 955],
    ]
  ),
  sori_brawl: grid(
    [0, 315, 624, 942, 1254],
    [
      [313, 626, 954],
      [306, 635, 949],
      [313, 636, 884],
      [321, 612, 922],
    ]
  ),
  gangsoe_brawl: grid(
    [0, 311, 628, 938, 1254],
    [
      [315, 630, 935],
      [307, 631, 942],
      [314, 630, 895],
      [313, 597, 914],
    ]
  ),
  sori_tech: grid(
    [0, 318, 638, 922, 1254],
    [
      [303, 623, 950],
      [284, 639, 917],
      [289, 622, 970],
      [243, 607, 979],
    ]
  ),
  gangsoe_tech: grid(
    [0, 316, 638, 927, 1254],
    [
      [306, 625, 965],
      [298, 628, 954],
      [280, 616, 966],
      [245, 603, 978],
    ]
  ),
  weave2: grid(
    [0, 299, 623, 924, 1254],
    [
      [309, 610, 927],
      [294, 639, 942],
      [314, 600, 923],
      [285, 627, 934],
    ]
  ),
  rally2: grid(
    [0, 305, 632, 933, 1254],
    [
      [289, 621, 932],
      [292, 603, 949],
      [289, 615, 926],
      [295, 602, 947],
    ]
  ),
  climb2: grid(
    [0, 313, 625, 940, 1254],
    Array.from({ length: 4 }, () => [314, 625, 939])
  ),
  motion: grid(
    [0, 308, 617, 930, 1254],
    [
      [329, 627, 927],
      [309, 628, 930],
      [330, 628, 926],
      [310, 629, 931],
    ]
  ),
  weave: grid(
    [0, 307, 624, 928, 1254],
    Array.from({ length: 4 }, () => [305, 633, 935])
  ),
  rally: grid(
    [0, 313, 627, 941, 1254],
    Array.from({ length: 4 }, () => [314, 627, 941])
  ),
  gut: grid(
    [0, 314, 624, 941, 1254],
    [
      [314, 627, 941],
      [314, 627, 941],
      [314, 627, 941],
      [314, 610, 935],
    ]
  ),
  gut_hit: grid(
    [0, 314, 627, 941, 1254],
    [
      [314, 627, 941],
      [314, 627, 941],
      [314, 625, 941],
      [314, 619, 941],
    ]
  ),
  climb: grid(
    [0, 314, 627, 941, 1254],
    Array.from({ length: 4 }, () => [314, 627, 941])
  ),
  byeolsin: grid(
    [0, 314, 627, 941, 1254],
    [
      [314, 627, 941],
      [314, 627, 920],
      [314, 627, 941],
      [314, 627, 929],
    ]
  ),
  byeolsin_hit: grid(
    [0, 314, 627, 938, 1254],
    [
      [314, 627, 938],
      [314, 614, 931],
      [314, 604, 928],
      [314, 605, 910],
    ]
  ),
  dohwa: grid(
    [0, 314, 623, 941, 1254],
    [
      [314, 626, 907],
      [314, 608, 918],
      [314, 600, 899],
      [314, 571, 859],
    ]
  ),
  dohwa_plays: grid(
    [0, 313, 627, 941, 1254],
    [
      [314, 624, 941],
      [314, 626, 941],
      [314, 627, 941],
      [314, 611, 941],
    ]
  ),
  dohwa_fall: grid(
    [0, 314, 627, 941, 1254],
    [
      [310, 624, 941],
      [314, 626, 942],
      [309, 618, 947],
      [301, 610, 946],
    ]
  ),
  nori: grid(
    [0, 314, 627, 941, 1254],
    [
      [314, 627, 941],
      [314, 627, 941],
      [314, 621, 935],
      [314, 627, 934],
    ]
  ),
  nori_hit: grid(
    [0, 314, 627, 941, 1254],
    [
      [314, 616, 925],
      [314, 619, 920],
      [314, 611, 920],
      [314, 594, 914],
    ]
  ),
  daljip: grid(
    [0, 302, 614, 921, 1254],
    [
      [314, 627, 941],
      [300, 600, 908],
      [314, 616, 911],
      [314, 625, 911],
    ]
  ),
  daljip_hit: grid(
    [0, 296, 606, 939, 1254],
    [
      [314, 620, 915],
      [314, 620, 915],
      [303, 593, 911],
      [311, 588, 909],
    ]
  ),
  nongak: grid(
    [0, 314, 627, 941, 1254],
    [
      [314, 627, 941],
      [314, 627, 941],
      [314, 627, 941],
      [314, 627, 941],
    ]
  ),
  nongak_hit: grid(
    [0, 314, 627, 941, 1254],
    [
      [314, 627, 937],
      [314, 627, 940],
      [314, 627, 933],
      [314, 627, 930],
    ]
  ),
  hawkers: grid(
    [0, 310, 634, 933, 1254],
    [
      [303, 621, 902],
      [306, 613, 901],
      [300, 607, 909],
      [308, 603, 922],
    ]
  ),
  hawkers_hit: grid(
    [0, 313, 627, 931, 1254],
    [
      [291, 613, 953],
      [286, 613, 947],
      [288, 607, 945],
      [285, 611, 951],
    ]
  ),
  locals: grid(
    [0, 305, 634, 915, 1254],
    [
      [310, 609, 890],
      [282, 622, 906],
      [300, 605, 888],
      [284, 588, 853],
    ]
  ),
  locals_hit: grid(
    [0, 307, 622, 921, 1254],
    [
      [299, 609, 944],
      [302, 608, 945],
      [297, 602, 945],
      [300, 594, 944],
    ]
  ),
  nightwatch: grid(
    [0, 301, 626, 928, 1254],
    [
      [305, 613, 922],
      [303, 626, 935],
      [303, 626, 928],
      [298, 605, 932],
    ]
  ),
  nightwatch_hit: grid(
    [0, 312, 620, 936, 1254],
    [
      [300, 603, 926],
      [321, 604, 930],
      [313, 606, 923],
      [315, 600, 922],
    ]
  ),
  wardens_plays: grid(
    [0, 398, 815, 1254],
    [
      [302, 615, 919],
      [306, 600, 904],
      [289, 579, 919],
    ]
  ),
  lords_plays: grid(
    [0, 398, 808, 1254],
    [
      [273, 620, 923],
      [287, 593, 932],
      [308, 573, 927],
    ]
  ),
  wardens_fall: grid(
    [0, 405, 814, 1254],
    [
      [283, 590, 959],
      [278, 584, 956],
      [267, 571, 962],
    ]
  ),
  lords_fall: grid(
    [0, 344, 661, 1024],
    [
      [362, 746, 1165],
      [356, 722, 1163],
      [351, 721, 1170],
    ]
  ),
  vanguard: grid(
    [0, 312, 623, 955, 1254],
    [
      [321, 625, 929],
      [294, 595, 908],
      [288, 593, 901],
      [301, 597, 913],
    ]
  ),
  vanguard_hit: grid(
    [0, 313, 618, 948, 1254],
    [
      [325, 613, 911],
      [296, 605, 906],
      [304, 601, 916],
      [300, 599, 897],
    ]
  ),
  legion: grid(
    [0, 302, 610, 932, 1254],
    [
      [283, 602, 902],
      [302, 590, 879],
      [274, 573, 906],
      [275, 581, 885],
    ]
  ),
  legion_hit: grid(
    [0, 295, 609, 917, 1254],
    [
      [305, 593, 909],
      [306, 583, 891],
      [299, 580, 900],
      [286, 597, 917],
    ]
  ),
  // row 3 starts at 933: the raised bat of frame 15 reaches up to y 934
  // Technique sheets. The bat tip in the last row extends into adjacent
  // cells, so each stance has its own vertical cut.
  danbi_tech: [
    [0, 319, 640, 925],
    [319, 640, 925, 1254],
    [
      [0, 300, 634, 957],
      [0, 290, 640, 930],
      [0, 290, 621, 971],
      [0, 241, 615, 983],
    ],
  ],
  taejin_tech: [
    [0, 311, 650, 926],
    [322, 650, 926, 1254],
    [
      [0, 300, 645, 965],
      [0, 302, 655, 915],
      [0, 300, 626, 960],
      [0, 273, 578, 987],
    ],
  ],
  danbi_brawl: [
    [0, 317, 628, 948],
    [317, 628, 948, 1254],
    [
      [0, 307, 610, 958],
      [0, 280, 645, 954],
      [0, 316, 645, 889],
      [0, 331, 594, 923],
    ],
  ],
  taejin_brawl: [
    [0, 311, 627, 938],
    [311, 627, 938, 1254],
    [
      [0, 311, 618, 948],
      [0, 280, 643, 953],
      [0, 303, 646, 907],
      [0, 321, 580, 914],
    ],
  ],
  hero: [
    [0, 305, 624, 933],
    [314, 624, 933, 1254],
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

// Palette pushes on the source sheets, so the roster reads Korean rather than Japanese or Western.
// Polygons and boxes are in source-sheet pixels, measured per frame.
// 구미호 (foes row 3, hitposes row 3): purple hair to white fur, gold cloth to red; the mask stays gold.
const FOX_MASKS = {
  foes: [
    [148, 958, 200, 1035],
    [512, 990, 558, 1055],
    [738, 955, 805, 1025],
    [1112, 995, 1155, 1060],
  ],
  hitposes: [
    [195, 982, 240, 1045],
    [490, 1038, 548, 1110],
    [660, 968, 725, 1025],
    [940, 1108, 1002, 1150],
  ],
}
const fox =
  (masks) =>
  (r, g, b, [h, s, v], x, y) => {
    if (h > 268 && h < 335 && s > 0.38 && v > 0.1) {
      const l = Math.min(255, 255 * (0.25 + 1.3 * v))
      return [l * 0.94, l * 0.95, l]
    }
    if (h > 28 && h < 62 && s > 0.4 && v > 0.4 && !inBox(x, y, masks)) return rgb(356, s, v * 0.88)
    return null
  }
// DUEOK's club (lords row 0): grey iron to wood, a 도깨비 방망이 rather than a kanabō
const CLUB = [
  [
    [96, 182],
    [107, 161],
    [200, 107],
    [229, 96],
    [264, 99],
    [279, 118],
    [271, 143],
    [236, 154],
    [179, 164],
    [143, 179],
    [114, 196],
  ],
  [
    [379, 154],
    [389, 175],
    [357, 214],
    [336, 239],
    [307, 243],
    [293, 229],
    [296, 204],
    [321, 186],
    [361, 161],
  ],
  [
    [621, 86],
    [643, 54],
    [686, 43],
    [707, 39],
    [743, 14],
    [775, 18],
    [779, 36],
    [743, 46],
    [707, 57],
    [693, 86],
    [664, 114],
    [632, 114],
  ],
  [
    [1139, 146],
    [1171, 136],
    [1214, 121],
    [1239, 129],
    [1243, 154],
    [1221, 168],
    [1179, 171],
    [1143, 171],
  ],
]
const club = (r, g, b, [h, s, v], x, y) => {
  if (!CLUB.some((p) => inPoly(x, y, p))) return null
  if ((h < 25 || h > 335) && s > 0.45) return null // his hands
  if (h >= 28 && h <= 62 && s > 0.4) return null // gold
  return rgb(26, Math.max(0.3, 0.62 - v * 0.3), Math.min(1, v * 1.08 + 0.02))
}
// Taejin's throw frames (throws row 1): the cream sleeves become the teal of his jacket in jin.png
const SLEEVES = [
  [
    [250, 636],
    [329, 643],
    [379, 657],
    [374, 693],
    [357, 729],
    [307, 736],
    [264, 714],
    [243, 679],
  ],
  [
    [598, 640],
    [640, 598],
    [721, 586],
    [771, 600],
    [782, 640],
    [778, 692],
    [742, 708],
    [700, 698],
    [660, 700],
    [603, 700],
  ],
  [
    [1000, 500],
    [1071, 486],
    [1143, 479],
    [1214, 486],
    [1214, 600],
    [1157, 614],
    [1071, 629],
    [1000, 614],
  ],
  [
    [1593, 622],
    [1657, 626],
    [1714, 657],
    [1721, 700],
    [1700, 736],
    [1643, 743],
    [1600, 714],
    [1586, 671],
  ],
]
const sleeve = (r, g, b, [h, s, v], x, y) => {
  if (s > 0.32 || v < 0.45 || !SLEEVES.some((p) => inPoly(x, y, p))) return null
  return rgb(181, 0.58, Math.min(1, 0.1 + v * 0.66))
}
const { vanguard: lancer, ...soldiers } = liveries({ recolor, hsv, rgb, inBox, inPoly })
const sheetEdits = {
  ...soldiers,
  foes: (img) => recolor(img, 0, 942, img.w, 1254, fox(FOX_MASKS.foes)),
  hitposes: (img) => recolor(img, 0, 931, img.w, 1254, fox(FOX_MASKS.hitposes)),
  lords: (img) => recolor(img, 0, 0, img.w, 307, club),
  throws: (img) => recolor(img, 0, 443, img.w, 887, sleeve),
  climb: (img) => {
    // DANBI's far leg is lit so low that its brown falls in the red her 2P colours dye: a few
    // degrees warmer, it is still a leg in shade and stays skin in every colour
    for (const [y0, y1] of [
      [158, 240],
      [466, 548],
    ])
      recolor(img, 0, y0, img.w, y1, (r, g, b, [h, s, v]) =>
        (h < 16 || h > 345) && s > 0.3 && s < 0.72 && v > 0.24 && v < 0.72 ? rgb(18, s, v) : null
      )
    stride(img, 'climb')
  },
  climb2: (img) => stride(img, 'climb2'),
  vanguard: (img) => {
    unmatte(img)
    lancer(img)
  },
  // JANGSEUNG (wardens row 0): the pale straw skirt (lower 45% of each frame) to dark wood, so he
  // reads as a carved village post, not a tiki in a grass skirt
  wardens: (img) => {
    const xs = cells.wardens[2][0]
    for (let j = 0; j < xs.length; j++) {
      const x0 = xs[j],
        x1 = xs[j + 1] || img.w
      const b = bbox(img, x0, 0, x1, 396)
      const top = b.y + b.h * 0.55
      recolor(img, x0, Math.ceil(top), x1, 396, (r, g, b, [h, s, v]) =>
        h < 22 || h > 70 || s > 0.5 || v < 0.42 ? null : rgb(14, 0.55, 0.16 + v * 0.34)
      )
    }
  },
}

// Target height in world units for each row's first (idle) frame (baked at DENS px per unit). Rows of a pose sheet
// borrow the scale of the matching row in the stance sheet so sizes always agree.
const sheets = [
  { name: 'baekrang', rows: [70, ['baekrang', 0, 1.06], ['baekrang', 0, 1], ['baekrang', 0, 1]] },
  { name: 'sunra', rows: [77, 79, 75, 70] },
  { name: 'sunra_hit', rows: [73, 75, 70, 70] },
  { name: 'sori', rows: [75, 'r0', 'r0', 'r0'] },
  { name: 'gangsoe', rows: [85, 'r0', 'r0', 'r0'] },
  { name: 'sori_brawl', rows: [75, 'r0', 'r0', 'r0'] },
  { name: 'gangsoe_brawl', rows: [85, 'r0', 'r0', 'r0'] },
  { name: 'sori_tech', rows: [61, 'r0', 'r0', 'r0'] },
  { name: 'gangsoe_tech', rows: [66, 'r0', 'r0', 'r0'] },
  { name: 'weave2', rows: [58, 67, 68, 76] },
  { name: 'rally2', rows: [57, 63, 63, 71] },
  { name: 'climb2', rows: [76, 76, 85, 85] },
  { name: 'motion', rows: [61, 92, 68, 99] },
  { name: 'weave', rows: [55, 68, 56, 69] },
  { name: 'rally', rows: [55, 61, 56, 62] },
  { name: 'gut', rows: [76, 71, 75, 71] },
  { name: 'gut_hit', rows: [71, 67, 69, 68] },
  { name: 'climb', rows: [76, 76, 78, 78] },
  { name: 'byeolsin', rows: [69, 75, 69, 74] },
  { name: 'byeolsin_hit', rows: [66, 70, 65, 70] },
  { name: 'dohwa', rows: [108, 104, 77, 77] },
  { name: 'dohwa_plays', rows: [108, 102, 74, 76] },
  { name: 'dohwa_fall', rows: [102, 98, 73, 73] },
  { name: 'nori', rows: [69, 68, 73, 70] },
  { name: 'nori_hit', rows: [64, 65, 68, 65] },
  { name: 'daljip', rows: [43, 51, 71, 67] },
  { name: 'daljip_hit', rows: [38, 44, 63, 61] },
  { name: 'nongak', rows: [56, 65, 74, 54] },
  { name: 'nongak_hit', rows: [53, 62, 68, 51] },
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
  { name: 'danbi_tech', rows: [59, 'r0', 'r0', 'r0'] },
  { name: 'taejin_tech', rows: [60, 'r0', 'r0', 'r0'] },
  { name: 'danbi_brawl', rows: [76, 'r0', 'r0', 'r0'] },
  { name: 'taejin_brawl', rows: [78, 'r0', 'r0', 'r0'] },
  { name: 'nightwatch', rows: [56, 68, 55, 85] },
  {
    name: 'nightwatch_hit',
    rows: [
      ['nightwatch', 0, 1.06],
      ['nightwatch', 1, 1.02],
      ['nightwatch', 2, 1],
      ['nightwatch', 3, 1],
    ],
  },
  { name: 'wardens_plays', rows: [76, 94, 96] },
  { name: 'lords_plays', rows: [113, 107, 81] },
  { name: 'wardens_fall', rows: [100, 91, 102] },
  { name: 'lords_fall', rows: [110, 103, 117] },
  // fractions: the keyed figures lost their pale fringe but keep the size they were drawn at
  { name: 'vanguard', rows: [73.45, 70.925, 80.717, 58.764] },
  {
    name: 'vanguard_hit',
    rows: [
      ['vanguard', 0, 0.98],
      ['vanguard', 1, 1.04],
      ['vanguard', 2, 1.02],
      ['vanguard', 3, 0.96],
    ],
  },
  { name: 'hawkers', rows: [59, 63, 49, 70] },
  { name: 'hawkers_hit', rows: [59, 63, 49, 70] },
  { name: 'locals', rows: [56, 66, 50, 68] },
  { name: 'locals_hit', rows: [56, 66, 50, 68] },
  { name: 'legion', rows: [78, 75, 78, 48] },
  { name: 'legion_hit', rows: [53, ['legion', 1, 1], ['legion', 2, 1], ['legion', 3, 1]] },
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
// A cell's figure: its largest opaque region plus any region at least 15% of that size (a
// detached bat). Slivers of the next row (Taejin's soles over his swings) and specks drop out
// before the bbox and the resize.
const figure = (img, x0, y0, x1, y1) => {
  const { list, lab, w } = regions(img, x0, y0, x1, y1)
  if (!list.length) return null
  const keep = list.filter((c) => c.n >= list[0].n * 0.15)
  const ids = new Set(keep.map((c) => c.id))
  const l = Math.min(...keep.map((c) => c.l)),
    t = Math.min(...keep.map((c) => c.t)),
    r = Math.max(...keep.map((c) => c.r)),
    b = Math.max(...keep.map((c) => c.b))
  const box = { x: x0 + l, y: y0 + t, w: r - l + 1, h: b - t + 1 }
  const part = crop(img, box.x, box.y, box.w, box.h)
  for (let y = 0; y < box.h; y++)
    for (let x = 0; x < box.w; x++) {
      const id = lab[(y + t) * w + x + l]
      if (id >= 0 && !ids.has(id)) part.d[(y * box.w + x) * 4 + 3] = 0
    }
  return { box, part }
}
const scales = {}
const frames = {}
const pieces = []
for (const sheet of sheets) {
  const img = await load(SRC + (sheet.file || sheet.name) + '.png')
  sheetEdits[sheet.file || sheet.name]?.(img)
  const [ys, ye, xs] = cells[sheet.name]
  scales[sheet.name] = []
  for (let r = 0; r < ys.length; r++) {
    // Keep the mountain king and his spirit. Two new boss rows live on dohwa.
    if (sheet.name.startsWith('lords') && r < 2) continue
    // Only foot soldiers and throws ship. Keep original row addresses in saves.
    if (sheet.name.startsWith('legion') && !r) continue
    if (sheet.name === 'motion' && r % 2) continue
    const cols = xs[r].length
    const figs = []
    for (let j = 0; j < cols; j++) {
      const x0 = xs[r][j],
        x1 = xs[r][j + 1] || img.w
      // The bear's walking axe and raised axe overlap horizontally,
      // on separate islands. Extract both with their whole blades.
      const overlap = sheet.name === 'sunra' && r === 2 && j === 1 ? 26 : 0
      figs.push(figure(img, x0, ys[r], Math.min(x1 + overlap, img.w), Math.min(ye[r], img.h)))
    }
    const boxes = figs.map((f) => f && f.box)
    const t = sheet.rows[r]
    let scale
    if (Array.isArray(t)) scale = scales[t[0]][t[1]] * t[2]
    else if (t === 'r0') scale = scales[sheet.name][0]
    else if (t < 0) scale = (-t * DENS) / boxes[0].w
    else scale = (t * DENS) / boxes[0].h
    scales[sheet.name][r] = scale
    for (let j = 0; j < cols; j++) {
      if (!figs[j]) continue
      const { box: b, part } = figs[j]
      const small = pixelate(await resize(part, Math.round(b.w * scale), Math.round(b.h * scale)))
      // Pivot x: the torso, the median solid x of the rows at 35-62% of the height, so the body
      // holds still while feet stride and bats swing around it (a feet pivot made walks jump 15-20
      // units and put the dive on the bat tip). The tiger row (fit by width) keeps its feet.
      // Pivot y: the bottom edge.
      const xs = []
      const feet = t < 0
      const y0 = feet ? small.h - 1 - Math.max(3, Math.round(small.h * 0.08)) : Math.floor(small.h * 0.35)
      const y1 = feet ? small.h - 1 : Math.ceil(small.h * 0.62)
      for (let y = y0; y < y1; y++)
        for (let x = 0; x < small.w; x++) if (small.d[(y * small.w + x) * 4 + 3]) xs.push(x)
      const px = !xs.length
        ? small.w >> 1
        : feet
          ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length)
          : xs.sort((a, b) => a - b)[xs.length >> 1]
      pieces.push({ key: sheet.name + ':' + (r * cols + j), img: small, px, py: small.h - 1, dens: DENS })
    }
  }
}
// Props are drawn at their actual interaction size in the world. Each
// silhouette has its own bounds. Anchor them at the foot of the object.
for (const [name, source, widths] of [
  // the food stall (4 whole, 5 wrecked) has a counter to stand at and a roof overhead
  ['prop', 'street_props', [23, 19, 26, 26, 68, 70, 31, 22, 24, 34, 35, 34, 29, 22, 28, 28]],
  // Two frames per district: upright and rolling. The last row
  // previews the coins, kit, meal and treasure inside a breakable.
  ['cargo', 'streetcargo', [23, 26, 23, 27, 25, 26, 26, 27, 20, 27, 24, 27, 24, 25, 28, 29]],
]) {
  const src = await load(SRC + source + '.png')
  for (const [i, width] of widths.entries()) {
    const x = i % 4,
      y = i >> 2,
      edge = (n) => Math.round((src.w * n) / 4)
    const { box, part } = figure(src, edge(x), edge(y), edge(x + 1), edge(y + 1))
    const w = Math.round(width * DENS)
    const small = pixelate(await resize(part, w, Math.round((w * box.h) / box.w)), 110)
    pieces.push({ key: name + ':' + i, img: small, px: w >> 1, py: small.h - 1, dens: DENS })
  }
}
// icons: 14 and 26 px for menus, and the same at DENS for pickups lying in the fight
// 0-15 are the cells of items.png; 16 and up are re-graded copies, so no two items share a picture:
//   16 염주 (PRAYER BEADS): the bead ring of icon 3 without its claw, the beads turned to wood
//   17 도깨비 방망이 (DOKKAEBI BAT): icon 1's black and gold bat as dark wood
{
  const img = await load(SRC + 'items.png')
  const [ys, ye, xs] = cells.items
  const cellOf = (i) => [xs[i >> 2][i & 3], ys[i >> 2], xs[i >> 2][(i & 3) + 1] || img.w, ye[i >> 2]]
  const derived = {
    16: [
      3,
      (im) => {
        im.h = 176 - cellOf(3)[1]
        recolor(im, 0, 0, im.w, im.h, (r, g, b, [h, s, v]) =>
          h > 85 && h < 185 && s > 0.15 ? rgb(24, Math.min(1, s * 0.9 + 0.1), v * 0.82) : null
        )
      },
    ],
    17: [
      1,
      (im) =>
        recolor(im, 0, 0, im.w, im.h, (r, g, b, [h, s, v]) => {
          if (h > 28 && h < 62 && s > 0.4) return rgb(30, 0.72, v * 0.6)
          if (s < 0.35 || v < 0.3) return rgb(24, 0.58, 0.18 + v * 0.62)
          return null
        }),
    ],
  }
  for (let i = 0; i < 18; i++) {
    const [from, edit] = derived[i] || [i]
    const [x0, y0, x1, y1] = cellOf(from)
    const cell = crop(img, x0, y0, x1 - x0, y1 - y0)
    if (edit) edit(cell)
    const b = bbox(cell, 0, 0, cell.w, cell.h)
    const part = crop(cell, b.x, b.y, b.w, b.h)
    for (const [size, dens] of [
      [14, 1],
      [26, 1],
      [21, DENS],
      [39, DENS],
    ]) {
      const k = size / Math.max(b.w, b.h)
      const small = pixelate(await resize(part, Math.round(b.w * k), Math.round(b.h * k)), 110)
      pieces.push({ key: 'icon' + size + ':' + i, img: small, px: small.w >> 1, py: small.h >> 1, dens })
    }
  }
}
// Full-size street food, equipment and treasures. Fit the longer edge at
// its actual canvas size, then anchor to the ground so the shadow always
// meets the bottom of the dish. Slots in the two sheets are independent.
for (const [sheet, key, sizes] of [
  ['jinbeop', 'tale', [60, 60, 45, 45, 60, 60, 60, 60, 72, 72, 72, 72, 30, 54, 51, 58]],
  ['talismans', 'folk', [76, 36, 48, 48, 38, 40, 48, 38, 43, 50, 30, 28, 175, 175, 92, 36]],
  ['setpieces', 'device', [81, 81, 36, 28, 68, 68, 53, 92, 50, 53, 69, 34, 68, 68, 26, 52]],
  ['night_market', 'meal', [30, 39, 30, 34, 34, 41, 35, 42, 33, 39, 33, 41, 34, 47, 33, 33]],
  ['slugger_loot', 'loot', [21, 24, 27, 30, 17, 25, 33, 32, 33, 33, 32, 33, 34, 28, 32, 36]],
]) {
  const src = await load(SRC + sheet + '.png')
  if (sheet === 'jinbeop') craneFlag(src, 934, 314)
  for (const [i, size] of sizes.entries()) {
    const x = i % 4,
      y = i >> 2
    const cuts =
      sheet === 'jinbeop'
        ? [
            [314, 627, 941],
            [314, 626, 932],
            [314, 627, 934],
            [290, 617, 915],
          ]
        : null
    const xAt = (n) => (cuts ? [0, ...cuts[y], src.w][n] : Math.round((src.w * n) / 4)),
      yAt = (n) => (cuts ? [0, 314, 626, 933, src.h][n] : Math.round((src.h * n) / 4))
    const { box, part } = figure(src, xAt(x), yAt(y), xAt(x + 1), yAt(y + 1))
    const k = size / Math.max(box.w, box.h)
    const small = pixelate(await resize(part, Math.round(box.w * k), Math.round(box.h * k)), 110)
    pieces.push({ key: key + ':' + i, img: small, px: small.w >> 1, py: small.h - 1, dens: DENS })
  }
}
// shelf pack
pieces.sort((a, b) => b.img.h - a.img.h)
// Keep both atlas dimensions within the mobile 4096px limit.
const AW = 2688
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
if (AH > 4096) throw new Error('Sprite atlas too tall: ' + AH)
const atlas = { w: AW, h: AH, d: Buffer.alloc(AW * AH * 4) }
for (const p of pieces) {
  for (let j = 0; j < p.img.h; j++)
    p.img.d.copy(atlas.d, ((p.y + j) * AW + p.x) * 4, j * p.img.w * 4, (j + 1) * p.img.w * 4)
  frames[p.key] =
    p.dens === 1 ? [p.x, p.y, p.img.w, p.img.h, p.px, p.py] : [p.x, p.y, p.img.w, p.img.h, p.px, p.py, p.dens]
}
await sharp(toBank(atlas).d, { raw: { width: AW, height: AH, channels: 4 } })
  .png({ palette: true, colors: 256, dither: 0, effort: 10 })
  .toFile(OUT + 'sprites.png')
await fs.writeFile(OUT + 'sprites.json', JSON.stringify(frames))
console.log('sprites', AW + 'x' + AH, pieces.length, 'frames')
if (process.argv.includes('--sprites')) process.exit(0)

// ---------- backgrounds and stills ----------
// Only what the game draws: every stage plate, the plates the screens use, and the event backdrops
// (scripts/build.mjs ships the same set). Quarter plates come from 2x2 sheets: east1 = east.png, q1.
const { FLOOR, STAGES, SCREEN_PLATES } = await import('../src/data/stages.js')
const { EVENTS } = await import('../src/data/events.js')
const wanted = new Set(SCREEN_PLATES)
for (const s of STAGES) for (const p of [...s.plates, s.bossPlate]) wanted.add(p)
for (const e of EVENTS) if (e.plate) wanted.add(e.plate)

// pixel fixes on the source, before the resize (coordinates in source pixels of the plate)
const disc = (cx, cy, r) => (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r
const hand = (img, cx, cy, len, half, c) => {
  for (let y = Math.round(cy - len); y <= cy; y++)
    for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) {
      const k = (y * img.w + x) * 4
      img.d[k] = c[0]
      img.d[k + 1] = c[1]
      img.d[k + 2] = c[2]
    }
}
const EDITS = {
  // the ending: the red high-top loses its swoosh (a real trademark); the side panel goes shoe red
  dawn: (img) => {
    const reds = []
    recolor(img, 960, 680, 1030, 726, (r, g, b) => void (r > 150 && g < 70 && b < 80 && reds.push([r, g, b])))
    const red = [0, 1, 2].map((i) => reds.reduce((s, p) => s + p[i], 0) / reds.length)
    const panel = [
      [966, 712],
      [975, 703],
      [990, 695],
      [1000, 689],
      [1007, 690],
      [1008, 702],
      [1004, 712],
      [996, 718],
      [985, 720],
      [970, 720],
    ]
    recolor(img, 960, 688, 1016, 726, (r, g, b, hv, x, y) =>
      inPoly(x, y, panel) && luma(r, g, b) > 70 ? mix(red, [r * 0.55, g * 0.2, b * 0.2], 0.25) : null
    )
  },
  // the 02:00 stage: every clock stopped at midnight, when the gate opened. south0 read 11:55.
  south0: (img) => {
    const inFace = disc(665, 118, 21)
    inpaint(img, 640, 93, 691, 144, (r, g, b, x, y) => inFace(x, y) && luma(r, g, b) < 150)
    const ink = [30, 32, 30]
    hand(img, 665, 118, 19, 0.5, ink)
    hand(img, 665, 118, 12, 1, ink)
  },
  // 03:00 on the river: the painting had a sunset band behind the skyline. Every warm sky pixel
  // goes to the violet of the night above it and the hot pink cloud bellies to mauve; the two
  // lanterns keep a round pool of their own light, and the crescent (the only moon of the night
  // that isn't full) is painted out
  bridge: (img) => {
    const lamps = [
      [186, 232],
      [1533, 232],
    ]
    const lampT = (x, y) =>
      Math.min(...lamps.map(([a, b]) => Math.min(1, Math.max(0, (Math.hypot(x - a, y - b) - 30) / 22))))
    recolor(img, 0, 60, img.w, 345, (r, g, b, [h, s, v], x, y) => {
      const t = lampT(x, y) * Math.min(1, (y - 60) / 30, (345 - y) / 14)
      if (t <= 0) return null
      const warm = h < 52 || h > 338
      // cloud bellies are deeper and more saturated than the blossoms, which stay
      if (!warm && h > 312 && s > 0.66 && v > 0.45 && v < 0.84)
        return mix([r, g, b], rgb(296, s * 0.72, v * 0.68), t * 0.8)
      if (!warm || s < 0.18) return null
      // windows and bridge lights stay warm
      if (v > 0.9 && s < 0.55 && y > 250) return null
      return mix([r, g, b], rgb(286 + (h > 338 ? h - 360 : h) * 0.25, Math.min(1, s * 0.78), v * 0.6), t)
    })
    inpaint(img, 1195, 50, 1250, 104, (r, g, b, x, y) => disc(1222, 77, 24)(x, y))
  },
  // 02:00 is the last train: the sign named a real station (을지로입구) and the board a real
  // terminus (성수행). The lettering is wiped here, on the source; POST letters it again at plate
  // scale: 저승 on the sign, line 4 in the roundel, and the last train on the board.
  station: (img) => {
    const ring = disc(82, 206, 15)
    inpaint(
      img,
      110,
      172,
      302,
      238,
      grow(img, 110, 172, 302, 238, (r, g, b) => luma(r, g, b) < 82, 2)
    )
    inpaint(
      img,
      62,
      186,
      103,
      227,
      grow(img, 62, 186, 103, 227, (r, g, b, x, y) => ring(x, y) && luma(r, g, b) > 80, 1)
    )
    inpaint(
      img,
      875,
      112,
      1204,
      184,
      grow(
        img,
        875,
        112,
        1204,
        184,
        (r, g, b) => {
          const [h, s, v] = hsv(r, g, b)
          return h > 5 && h < 58 && s > 0.28 && v > 0.14
        },
        3
      )
    )
  },
  // STAGE 5's freight elevator: a cyan magic circle hung on the glass. Its strokes (cyan and
  // brighter than the glass around them) are filled from the glass, its glow goes back to the
  // rainy blue of the other panes, and the pane gets rain again (seeded streaks, mullions dry).
  switchback3: (img) => {
    const CX = 806,
      CY = 66,
      R = 70
    const x0 = CX - R,
      x1 = img.w,
      y1 = CY + R
    const w = x1 - x0
    const L = new Float32Array(w * y1)
    for (let y = 0; y < y1; y++) for (let x = 0; x < w; x++) L[y * w + x] = luma(...px(img, x0 + x, y))
    const inZone = (x, y) => (x - CX) ** 2 + (y - CY) ** 2 <= R * R
    const stroke = (r, g, b, x, y) => {
      if (!inZone(x, y)) return false
      const [h, s] = hsv(r, g, b)
      if (h <= 155 || h >= 210 || s <= 0.25) return false
      const near = []
      for (let j = -3; j <= 3; j++)
        for (let i = -3; i <= 3; i++)
          near.push(L[Math.min(y1 - 1, Math.max(0, y + j)) * w + Math.min(w - 1, Math.max(0, x - x0 + i))])
      return L[y * w + x - x0] - near.sort((p, q) => p - q)[24] > 10
    }
    inpaint(img, x0, 0, x1, y1, grow(img, x0, 0, x1, y1, stroke, 1))
    recolor(img, x0, 0, x1, y1, (r, g, b, [h, s, v], x, y) => {
      const t = Math.min(1, Math.max(0, (R - Math.hypot(x - CX, y - CY)) / 18))
      return t > 0 && h >= 150 && h <= 215 && s >= 0.2 ? mix([r, g, b], rgb(222, s * 0.8, v * 0.72), t) : null
    })
    let seed = 7
    const rnd = () => (seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296
    for (let n = 0; n < 70; n++) {
      const x = Math.floor(x0 + rnd() * w),
        top = Math.floor(rnd() * y1),
        len = 8 + Math.floor(rnd() * 34)
      for (let y = top; y < Math.min(img.h, top + len); y++) {
        if (!inZone(x, y) || hsv(...px(img, x, y))[2] < 0.16) continue
        const k = (y * img.w + x) * 4
        const o = mix(px(img, x, y), [150, 160, 225], 0.35 * Math.sin((Math.PI * (y - top)) / len))
        for (let c = 0; c < 3; c++) img.d[k + c] = Math.round(o[c])
      }
    }
  },
  // Taejin's sunrise: the dawn without Danbi, and Taejin on the ridge of her roof, baked from the
  // hi-res sheet at the painting's own density (not the 1x sprite pasted on top). He faces the low
  // sun: his front catches it warm, his back falls into the roof's plum shade, his sun-side edge
  // gets a gold rim, and a long shadow runs away from the sun along the ridge.
  dawn_city: async (img) => {
    const fig = await jinFrame(0, 0, 276, true) // idle: bat on the shoulder, facing the sun
    const A = (x, y) => (x < 0 || y < 0 || x >= fig.w || y >= fig.h ? 0 : fig.d[(y * fig.w + x) * 4 + 3])
    const feet = []
    for (let y = fig.h - 6; y < fig.h; y++) for (let x = 0; x < fig.w; x++) if (A(x, y) > 128) feet.push(x)
    const FX = 772,
      FY = 442 // the ridge top, in crop pixels
    const ox = Math.round(FX - feet.reduce((a, v) => a + v, 0) / feet.length),
      oy = FY - fig.h
    for (let y = FY - 6; y < FY + 10; y++)
      for (let x = FX - 40; x < Math.min(img.w, FX + 140); x++) {
        const u = (x - FX + 10) / 150,
          v = (y - FY - 2) / 8
        const d = u * u * (u > 0 ? 1 : 6) + v * v
        if (d > 1) continue
        const k = (y * img.w + x) * 4
        const o = mix(px(img, x, y), [30, 14, 34], 0.55 * (1 - d))
        for (let c = 0; c < 3; c++) img.d[k + c] = Math.round(o[c])
      }
    // keyart.mjs cuts the jacket layer the 2P colours dye from this footprint
    img.foot = cast(img, 4, fig, ox, oy, {
      warm: [1.1, 0.84, 0.66],
      shade: [46, 24, 58],
      shadeK: 0.72,
      litK: 0.6,
      rim: [255, 200, 120],
      rimK: 0.8,
    })
  },
  // stage 1's boss wall read as Chinatown: a gold imperial dragon on the shutters under round red
  // lanterns. The dragon turns azure (청룡, the east guardian, by the red clouds it already has);
  // the shutter lamps keep their warm pools and the crates either side keep their colour. Each
  // lantern's lower third goes blue silk, the two-colour 청사초롱.
  east0: (img) => {
    const lamps = [
      [177, 162],
      [387, 162],
      [685, 162],
    ]
    const lampT = (x, y) =>
      Math.min(...lamps.map(([a, b]) => Math.min(1, Math.max(0, (Math.hypot(x - a, y - b) - 18) / 20))))
    recolor(img, 70, 165, 746, 322, (r, g, b, [h, s, v], x, y) => {
      if (h < 22 || h > 66 || s < 0.35 || (x < 112 && y > 262) || (x > 712 && y > 250)) return null
      const t = lampT(x, y)
      return t > 0 ? mix([r, g, b], rgb(205 + (h - 45) * 0.5, s * 0.85, v * 0.92), t) : null
    })
    blueSilk(img, [
      [127, 97],
      [372, 97],
      [600, 97],
      [725, 82],
      [805, 80],
    ])
  },
  // and the night market's lanterns next door, the first street of the game
  market: (img) =>
    blueSilk(img, [
      [875, 253, 23, 29],
      [963, 271, 23, 25],
      [1220, 393, 26, 26],
      [1441, 152, 31, 45],
    ]),
  // blank boards instead of fake hanja
  temple: (img) => blank(img, 1162, 257, 1223, 272),
  storm0: (img) => blank(img, 402, 116, 439, 133),
  east1: (img) => inpaint(img, 619, 96, 646, 116, (r, g, b) => luma(r, g, b) > 68),
  // stage 6: the cyan occult sigil over the gate dimmed to dull gold so it reads as dancheong,
  // and the full moon turned red like the palace's
  switchback1: (img) => {
    recolor(img, 352, 62, 472, 152, (r, g, b, [h, s, v]) =>
      h > 150 && h < 215 && s > 0.3 ? rgb(40, 0.55, Math.min(1, v * 0.42)) : null
    )
    const moon = disc(667, 37, 46)
    recolor(img, 610, 0, 725, 90, (r, g, b, hv, x, y) => {
      if (!moon(x, y)) return null
      const L = luma(r, g, b)
      return [L * 1.05, L * 0.2, L * 0.22]
    })
  },
}
// a lantern's lower third in blue silk, the two-colour cheongsachorong: [centre x, y, half width, height]
function blueSilk(img, lanterns) {
  for (const [cx, cy, rx = 26, ry = 28] of lanterns)
    recolor(img, cx - rx, cy, cx + rx + 1, cy + ry + 1, (r, g, b, [h, s, v], x, y) => {
      const u = (x - cx) / rx,
        w = (y - cy) / ry
      if (u * u + w * w > 1 || w < 0.42 || !((h < 32 || h > 340) && s > 0.4)) return null
      return rgb(222, s * 0.85, v * 0.7)
    })
}
// fill a sign's inner rect with its own darkest board colour
function blank(img, x0, y0, x1, y1) {
  const px = []
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const k = (y * img.w + x) * 4
      px.push([img.d[k], img.d[k + 1], img.d[k + 2]])
    }
  px.sort((a, b) => luma(...a) - luma(...b))
  const base = px.slice(0, Math.max(1, px.length >> 2))
  const c = [0, 1, 2].map((i) => base.reduce((s, p) => s + p[i], 0) / base.length)
  recolor(img, x0, y0, x1, y1, () => c)
}
// a pixel's rgb
function px(img, x, y) {
  const k = (y * img.w + x) * 4
  return [img.d[k], img.d[k + 1], img.d[k + 2]]
}
// test() grown by r pixels, so the soft edge of a painted letter goes with it
function grow(img, x0, y0, x1, y1, test, r) {
  const w = x1 - x0,
    h = y1 - y0
  const hit = new Uint8Array(w * h),
    out = new Uint8Array(w * h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) if (test(...px(img, x0 + x, y0 + y), x0 + x, y0 + y)) hit[y * w + x] = 1
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!hit[y * w + x]) continue
      for (let j = Math.max(0, y - r); j <= Math.min(h - 1, y + r); j++)
        for (let i = Math.max(0, x - r); i <= Math.min(w - 1, x + r); i++) out[j * w + i] = 1
    }
  return (r_, g_, b_, x, y) => out[(y - y0) * w + x - x0] === 1
}

// Lettering on the plate after the resize, at plate pixels, in the game's own bitmap font.
const GLYPHS = {
  sign: await bdfGlyphs('Galmuri14', '저승'),
  roman: await bdfGlyphs('Galmuri7', 'Jeoseung'),
  line: await bdfGlyphs('Galmuri11-Bold', '4'),
  led: await bdfGlyphs('Galmuri11', '4호선막차0분운행종료'),
  tal: await bdfGlyphs('Galmuri9', '勅令'),
}
const stamp = (img, bits, x, y, c) => {
  for (const [i, j] of bits.pts) {
    const k = ((y + j) * img.w + x + i) * 4
    for (let n = 0; n < 3; n++) img.d[k + n] = c[n]
  }
}
const POST = {
  // the sign and board of STAGE 3 (wiped in EDITS); colours sampled from the plate's own lettering
  station: (img) => {
    const INK = [15, 28, 43],
      ROUNDEL = [113, 116, 127],
      LED = [242, 173, 33],
      GLOW = [110, 47, 18]
    const name = textBits(GLYPHS.sign, '저승', { size: 14, bold: [1, 1], track: 6 })
    stamp(img, name, 89 - (name.w >> 1), 76, INK)
    const roman = textBits(GLYPHS.roman, 'Jeoseung', { size: 7 })
    stamp(img, roman, 89 - (roman.w >> 1), 92, INK)
    const line = textBits(GLYPHS.line, '4', { size: 11 })
    stamp(img, line, 35 - (line.w >> 1), 83, ROUNDEL)
    // the board: lit LEDs with a 1 px glow, line / train / minutes, then the end of service
    const led = (text, x, y) => {
      const t = textBits(GLYPHS.led, text, { size: 11, space: 5 })
      const on = new Set(t.pts.map(([i, j]) => i + ',' + j))
      for (const [i, j] of t.pts)
        for (const [di, dj] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          if (on.has(i + di + ',' + (j + dj))) continue
          const k = ((y + j + dj) * img.w + x + i + di) * 4
          for (let n = 0; n < 3; n++)
            img.d[k + n] = Math.round(img.d[k + n] + (GLOW[n] - img.d[k + n]) * 0.55)
        }
      stamp(img, t, x, y, LED)
      return t.w
    }
    led('4호선', 387, 51)
    led('막차', 434, 51)
    led('0분', 513 - textBits(GLYPHS.led, '0분', { size: 11 }).w, 51)
    led('운행 종료', 434, 66)
  },
  // the title poster at 480: the same 勅令 repaint as the share card (logo.mjs), at 1x. The papers
  // by the grip and hanging off the bat are too narrow for two glyphs: 令 and a wipe.
  poster: (img) => {
    for (const t of [
      { box: [402, 122, 442, 174], text: '勅令' },
      { box: [250, 106, 282, 148], text: '令', paper: [175, 75] },
      { box: [445, 140, 470, 180], text: '', reach: 3 },
      { box: [449, 106, 480, 128], text: '', reach: 3 },
      { box: [449, 186, 478, 216], text: '', reach: 3 },
    ])
      fixTalisman(img.d, img.w, 4, { glyphs: GLYPHS.tal, s: 1, lean: 0, ...t })
  },
}

// Stage 6 is the red-moon hour: its fight plates are graded toward crimson (a dimmed copy blended
// with a crimson gradient map; a multiply alone leaves teal teal), full above the floor line and a
// little less on the floor. Bright lights (luma 190-225 and up: lanterns, fire) keep their colour.
const CRIMSON = new Set(STAGES[STAGES.length - 1].plates)
const RAMP = [
  [0, [16, 2, 8]],
  [60, [64, 8, 22]],
  [130, [150, 30, 44]],
  [200, [236, 110, 100]],
  [255, [255, 226, 214]],
]
const ramp = (L) => {
  for (let i = 1; i < RAMP.length; i++)
    if (L <= RAMP[i][0])
      return mix(RAMP[i - 1][1], RAMP[i][1], (L - RAMP[i - 1][0]) / (RAMP[i][0] - RAMP[i - 1][0]))
  return RAMP[RAMP.length - 1][1]
}
function crimson(img, floorY) {
  for (let y = 0; y < img.h; y++) {
    const wy = y < floorY - 12 ? 1 : y > floorY + 12 ? 0.85 : 1 - ((y - floorY + 12) / 24) * 0.15
    for (let x = 0; x < img.w; x++) {
      const k = (y * img.w + x) * 4
      const c = [img.d[k], img.d[k + 1], img.d[k + 2]]
      const L = luma(...c)
      const t = wy * Math.min(1, Math.max(0, (225 - L) / 35))
      if (t <= 0) continue
      const o = mix(c, mix([c[0], c[1] * 0.55, c[2] * 0.6], ramp(L), 0.7), t)
      for (let i = 0; i < 3; i++) img.d[k + i] = Math.round(o[i])
    }
  }
}

const plates = {}
const QUAD = /^(switchback|sideways|east|south|north|detour|storm)(\d)$/
const CROPS = { dawn_city: ['dawn', 0, 300, 900, 506] } // Taejin's ending: the dawn without Danbi
async function plate(name) {
  const q = name.match(QUAD)
  const c = CROPS[name]
  let img = await load(SRC + (q ? q[1] : c ? c[0] : name) + '.png')
  if (q) {
    const hw = img.w >> 1,
      hh = img.h >> 1
    img = crop(img, (q[2] % 2) * hw, (q[2] >> 1) * hh, hw, hh)
  } else if (c) img = crop(img, c[1], c[2], c[3], c[4])
  const plain = name === 'market' ? { ...img, d: Buffer.from(img.d) } : null
  await EDITS[name]?.(img)
  if (CRIMSON.has(name)) crimson(img, (FLOOR[name] / 270) * img.h)
  // fight rooms (every plate with a floor line) at DENS; title, map and ending stills at 1x
  const room = name in FLOOR
  const bake = async (im) => {
    const o = await resize(im, room ? Math.round(480 * DENS) : 480, room ? Math.round(270 * DENS) : 270)
    for (let i = 0; i < o.w * o.h; i++) o.d[i * 4 + 3] = 255
    return o
  }
  const out = await bake(img)
  POST[name]?.(out)
  if (plain) {
    // a repair in a few spots: the rest of the plate keeps the pixels it had
    const raw = (o) => sharp(o.d, { raw: { width: o.w, height: o.h, channels: 4 } })
    const png = { palette: true, colors: 200, dither: 0.4, effort: 9 }
    await (await graft(raw(await bake(plain)), raw(out), png)).toFile(OUT + name + '.png')
  } else await save(out, OUT + name + '.png', 200)
  // a cast figure's footprint at the plate's size, for keyart.mjs's dye layer (not shipped)
  if (img.foot) {
    const f = Buffer.alloc(img.w * img.h)
    for (let i = 0; i < f.length; i++) f[i] = img.foot[i] * 255
    await sharp(f, { raw: { width: img.w, height: img.h, channels: 1 } })
      .resize(out.w, out.h, { kernel: 'linear', fit: 'fill' })
      .threshold(128)
      .png()
      .toFile(OUT + name + '_fig.png')
  }
  plates[name] = true
}
for (const n of wanted) await plate(n)
await import('./streets.mjs')
await import('./steps.mjs')
await import('./entries.mjs')

// ---------- portraits ----------
// One finish for all eight faces: the slugger and boss sheet (3x2) and the wards (3x1, flopped so
// they face their names on the boss splash, and cropped 8% tighter to match). Each face is baked
// at every size a screen draws it, from the source with lanczos: 96 (select, boss splash), 26
// (_hud: the fight's top bar) and 24 (_map: the boss node). All share one 48-colour palette, get a
// 30% ink vignette that tames the speed-line fields, and a 1px ink inner frame.
{
  const faces = []
  const img = await load(SRC + 'portraits.png')
  const cw = img.w / 3,
    ch = img.h / 2
  // slot 2 of the sheet is an old concept: no screen uses it, so it isn't baked
  for (const [i, n] of [
    [0, 'danbi'],
    [1, 'taejin'],
    [3, 'dueok'],
    [4, 'wolha'],
    [5, 'heukbeom'],
  ]) {
    const part = crop(
      img,
      Math.round((i % 3) * cw),
      Math.round(Math.floor(i / 3) * ch),
      Math.floor(cw),
      Math.floor(ch)
    )
    faces.push({ n, part, sizes: n === 'danbi' || n === 'taejin' ? [96, 26] : [96, 24] })
  }
  const pair = await load(SRC + 'new_faces.png')
  const fw = Math.floor(pair.w / 2)
  for (const [i, n] of ['sori', 'gangsoe'].entries()) {
    faces.push({ n, part: crop(pair, i * fw, 0, fw, pair.h), sizes: [96, 26] })
  }
  const wd = await load(SRC + 'wards.png')
  const ww = Math.floor(wd.w / 3),
    cut = Math.round(ww * 0.08),
    side = ww - cut * 2
  for (const [i, n] of ['jangseung', 'chasa', 'bulgasari'].entries()) {
    const part = crop(wd, Math.round(i * (wd.w / 3)) + cut, Math.round((wd.h - side) / 2), side, side)
    const { data } = await sharp(part.d, { raw: { width: side, height: side, channels: 4 } })
      .flop()
      .raw()
      .toBuffer({ resolveWithObject: true })
    faces.push({ n, part: { w: side, h: side, d: data }, sizes: [96, 24] })
  }
  const finish = (im) => {
    const { w, h, d } = im
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const k = (y * w + x) * 4
        const u = ((x + 0.5) / w) * 2 - 1,
          v = ((y + 0.5) / h) * 2 - 1
        const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1
        const t = edge ? 1 : 0.3 * Math.min(1, Math.max(0, (Math.hypot(u, v) - 0.55) / 0.6))
        for (let c = 0; c < 3; c++) d[k + c] = Math.round(d[k + c] + ([5, 4, 14][c] - d[k + c]) * t)
        d[k + 3] = 255
      }
    return im
  }
  for (const f of faces) {
    f.out = {}
    for (const s of f.sizes) f.out[s] = finish(await resize(f.part, s, s))
  }
  // Keep the original character and boss palettes stable when adding
  // new colours to the roster. The two arrivals share their own bank.
  const newFace = (f) => f.n === 'sori' || f.n === 'gangsoe'
  for (const bank of [faces.filter((f) => !newFace(f)), faces.filter(newFace)]) {
    // the shared palette: median cut over the pixels of every 96px face, then a few k-means passes
    // (sharp's png palette ignores its colour count, so this is done here)
    const px = []
    for (const f of bank) {
      const d = f.out[96].d
      for (let k = 0; k < d.length; k += 4) px.push([d[k], d[k + 1], d[k + 2]])
    }
    let boxes = [px]
    while (boxes.length < 48) {
      let bi = 0,
        bc = 0,
        br = -1
      boxes.forEach((b, i) => {
        for (let c = 0; c < 3; c++) {
          let lo = 255,
            hi = 0
          for (const p of b) {
            if (p[c] < lo) lo = p[c]
            if (p[c] > hi) hi = p[c]
          }
          const range = (hi - lo) * Math.sqrt(b.length)
          if (b.length > 1 && range > br) [bi, bc, br] = [i, c, range]
        }
      })
      if (br <= 0) break
      const b = boxes[bi].sort((p, q) => p[bc] - q[bc])
      boxes.splice(bi, 1, b.slice(0, b.length >> 1), b.slice(b.length >> 1))
    }
    const mean = (b) => [0, 1, 2].map((c) => b.reduce((s, p) => s + p[c], 0) / b.length)
    let pal = boxes.map(mean)
    const nearest = (c) => {
      let best = 0,
        bd = Infinity
      for (let p = 0; p < pal.length; p++) {
        const dr = c[0] - pal[p][0],
          dg = c[1] - pal[p][1],
          db = c[2] - pal[p][2]
        const dd = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11
        if (dd < bd) {
          bd = dd
          best = p
        }
      }
      return best
    }
    for (let it = 0; it < 4; it++) {
      const groups = pal.map(() => [])
      for (const p of px) groups[nearest(p)].push(p)
      pal = groups.map((g, i) => (g.length ? mean(g) : pal[i]))
    }
    pal = pal.map((c) => c.map(Math.round))
    // map to the palette; the 96px faces get light error diffusion, the small ones none
    const quant = (im, dither) => {
      const { w, h, d } = im
      const err = new Float32Array(w * h * 3)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x,
            k = i * 4
          const c = [0, 1, 2].map((j) => d[k + j] + err[i * 3 + j])
          const best = nearest(c)
          for (let j = 0; j < 3; j++) {
            const e = (c[j] - pal[best][j]) * dither
            d[k + j] = pal[best][j]
            if (x + 1 < w) err[(i + 1) * 3 + j] += (e * 7) / 16
            if (y + 1 < h) {
              if (x > 0) err[(i + w - 1) * 3 + j] += (e * 3) / 16
              err[(i + w) * 3 + j] += (e * 5) / 16
              if (x + 1 < w) err[(i + w + 1) * 3 + j] += e / 16
            }
          }
        }
      return im
    }
    for (const f of bank)
      for (const s of f.sizes) {
        const suffix = s === 96 ? '' : s === 26 ? '_hud' : '_map'
        await save(quant(f.out[s], s === 96 ? 0.5 : 0), OUT + 'face_' + f.n + suffix + '.png', 64)
      }
    console.log('faces', bank.length, 'palette', pal.length)
  }
}

await import('./guardians.mjs')
// ---------- logo, icons, share card ----------
await import('./logo.mjs')

await import('./fonts.mjs')
await fs.writeFile(OUT + 'plates.json', JSON.stringify(Object.keys(plates)))
console.log('done')
// the pixel key art and the 2P colour layers are cut from these stills: bake them again
await import('./keyart.mjs')
