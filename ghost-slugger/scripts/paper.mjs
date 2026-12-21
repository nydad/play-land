// Straw ropes the image tool hung with shide, the folded zigzag strips of a Japanese shrine. A
// geumjul carries plain sheets of hanji, so the zigzags come off the source art and folded sheets
// go up in their place. Images are raw { w, h, d } with `ch` channels.
const hsv = (r, g, b) => {
  const mx = Math.max(r, g, b),
    d = mx - Math.min(r, g, b)
  return [mx ? d / mx : 0, mx / 255]
}

// Take the zigzag out of a box. On a post, dy copies the wood that many rows further down, in shade
// under the rope; in a gateway, dark is the colour of the opening behind it.
export function clearZigzag(img, [x0, y0, x1, y1], { ch = 3, dy = 0, dark = null }) {
  const at = (x, y) => (y * img.w + x) * ch
  const w = x1 - x0,
    h = y1 - y0
  const paper = new Uint8Array(w * h),
    hole = new Uint8Array(w * h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = at(x0 + x, y0 + y)
      const [s, v] = hsv(img.d[k], img.d[k + 1], img.d[k + 2])
      if (s < 0.47 && v > (dark ? 0.12 : 0.56)) paper[y * w + x] = 1
    }
  // the soft edge of the paper, and on a post the hard shadow it threw to either side
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (paper[y * w + x]) hole[y * w + x] = 1
      const k = at(x0 + x, y0 + y)
      const shadow = dy && hsv(img.d[k], img.d[k + 1], img.d[k + 2])[1] < 0.3
      const r = shadow ? 9 : 2
      for (let j = Math.max(0, y - 2); j <= Math.min(h - 1, y + 2); j++)
        for (let i = Math.max(0, x - r); i <= Math.min(w - 1, x + r); i++)
          if (paper[j * w + i]) hole[y * w + x] = 1
    }
  const src = Buffer.from(img.d)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!hole[y * w + x]) continue
      const k = at(x0 + x, y0 + y)
      const shade = Math.min(1, 0.4 + y / 34)
      let q = at(x0 + x, y0 + y + dy)
      // the tip of the same zigzag may hang into the grain it borrows: step a few rows past it
      for (let n = 0; n < 12 && y + dy < h + n && hsv(src[q], src[q + 1], src[q + 2])[0] < 0.47; n++)
        q = at(x0 + x, y0 + y + dy + n + 1)
      for (let c = 0; c < 3; c++) img.d[k + c] = dark ? dark[c] : Math.round(src[q + c] * shade)
    }
}

// A sheet of hanji folded over the rope: two loose tails, the back one shorter and in shade, each
// hanging a little off plumb with a slow curl down its length and torn off at a slant. len is the
// front tail's, cast the shadow the tails throw on a post.
export function paperStrip(img, { x, y, w, len, spread = 3, light, shade, cast = 0, ch = 3 }) {
  const put = (i, j, c, a = 1) => {
    const k = (j * img.w + i) * ch
    for (let n = 0; n < 3; n++) img.d[k + n] = Math.round(img.d[k + n] + (c[n] - img.d[k + n]) * a)
  }
  const tail = (dir, length, dim) => {
    const cells = []
    for (let j = 0; j < length; j++) {
      const u = j / length
      // pinched at the rope, full width a few rows down, blown a little to its own side
      const wide = Math.max(2, Math.round(w * Math.min(1, 0.4 + j / 7)))
      const sway = dir * spread * u ** 1.3 + Math.sin(u * 5.2 + dir) * 0.9
      const l = Math.round(x + sway - (dir < 0 ? wide : 0) + (dir < 0 ? 1 : 0))
      for (let i = 0; i < wide; i++) {
        if (j >= length - Math.round((i / wide) * w * 0.55)) continue
        const curl = 0.5 + 0.5 * Math.sin(u * 7.4 + (dir < 0 ? 2.2 : 0) + (i / wide) * 0.9)
        const t = dim + 0.42 * curl + (i === wide - 1 ? 0.3 : 0) + 0.45 * Math.max(0, 1 - j / 6)
        cells.push([l + i, y + j, light.map((v, n) => v + (shade[n] - v) * Math.min(1, t))])
      }
    }
    if (cast) for (const [i, j] of cells) put(i + cast, j + cast, [18, 8, 14], 0.5)
    for (const [i, j, c] of cells) put(i, j, c)
  }
  tail(1, Math.round(len * 0.78), 0.3)
  tail(-1, len, 0)
}

// STAGE 1's village gate (avenue_1.png): two posts, three sheets of paper
const HANJI = { light: [252, 232, 198], shade: [186, 136, 104], cast: 2 }
export const POSTS = [
  { box: [153, 1258, 180, 1340], dy: 72, strip: { x: 166, y: 1256, w: 8, len: 60, ...HANJI } },
  { box: [914, 1264, 944, 1362], dy: 84, strip: { x: 928, y: 1266, w: 8, len: 70, ...HANJI } },
  { box: [941, 1256, 963, 1322], dy: 72, strip: { x: 951, y: 1256, w: 7, len: 50, spread: 2, ...HANJI } },
]
// STAGE 6's stone gate (thresholds.png, row 2 column 2)
const SNOW = { light: [246, 242, 228], shade: [150, 140, 146] }
export const GATE = [
  { box: [841, 868, 862, 920], strip: { x: 851, y: 866, w: 7, len: 50, ...SNOW } },
  { box: [953, 869, 974, 922], strip: { x: 963, y: 867, w: 7, len: 50, ...SNOW } },
]
