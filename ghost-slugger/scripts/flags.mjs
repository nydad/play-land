// Flags the image tool drew on another country's terms, repainted on the source art before any
// resize. Both take a raw image { w, h, d } with `ch` channels.
const hsv = (r, g, b) => {
  const mx = Math.max(r, g, b),
    d = mx - Math.min(r, g, b)
  let h = 0
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx / 255]
}
const rgb = (h, s, v) => {
  const f = (n) => {
    const k = (n + h / 60) % 6
    return 255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))
  }
  return [f(5), f(3), f(1)]
}
const inside = (x, y, p) => {
  let c = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > y !== p[j][1] > y) {
      const at = ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]
      if (x < at) c = !c
    }
  return c
}
const clamp = (v) => Math.max(0, Math.min(1, v))

// The fourth battle flag (jinbeop.png, slot 7) was a white field with a red disc and a black
// crane, which reads as the Japanese flag at the size the game draws it. It becomes the pattern of
// a goryeo celadon: a white crane on green, over a gold moon. The gold hem, the pole and the
// ribbons are not touched. x, y: the slot's corner on the sheet.
const FIELD = [
  [137, 64],
  [160, 72],
  [205, 82],
  [236, 73],
  [265, 71],
  [267, 120],
  [270, 210],
  [200, 211],
  [168, 201],
  [137, 208],
]
// the crane's own box: outside it a dark pixel is a fold or the shade by the pole
const CRANE = [158, 99, 266, 201]
export function craneFlag(img, x, y, ch = 4) {
  for (let j = 60; j < 212; j++)
    for (let i = 134; i < 272; i++) {
      if (!inside(i, j, FIELD)) continue
      const k = ((y + j) * img.w + x + i) * ch
      const [h, s, v] = hsv(img.d[k], img.d[k + 1], img.d[k + 2])
      const bird = i >= CRANE[0] && i < CRANE[2] && j >= CRANE[1] && j < CRANE[3]
      // the hem, and the crane's eye and legs, are gold already
      if (h > 24 && h < 62 && s > 0.45 && v > 0.3) continue
      // and so is the ink round the hem
      if (!bird && v < 0.4) continue
      const red = clamp((s - 0.25) / 0.5) * (h < 16 || h > 340 ? 1 : 0)
      const cloth = rgb(158, 0.72, clamp(0.12 + 0.46 * v))
      const moon = rgb(43, 0.78, clamp(v * 1.02))
      let c = cloth.map((q, n) => q + (moon[n] - q) * red)
      if (bird) {
        // dark on light becomes light on dark; the soft pixels between keep their share of each
        const t = clamp((0.62 - v) / 0.34)
        const plume = rgb(200, 0.05, 1 - v * 0.55)
        c = c.map((q, n) => q + (plume[n] - q) * t)
      }
      for (let n = 0; n < 3; n++) img.d[k + n] = Math.round(c[n])
    }
}

// The torn pennants over the ballpark (story1.png, the gate in the attract loop): a gold star on
// red is a national flag, and not ours. The star goes and the red cloth closes over it, ring by
// ring from its own folds.
const STARS = [
  [888, 570, 918, 607],
  [979, 643, 991, 658],
  [1620, 645, 1642, 670],
]
export function plainPennants(img, ch = 3) {
  const at = (x, y) => (y * img.w + x) * ch
  const gold = (k) => {
    const [h, s, v] = hsv(img.d[k], img.d[k + 1], img.d[k + 2])
    return h > 14 && h < 70 && s > 0.2 && v > 0.22
  }
  for (const [x0, y0, x1, y1] of STARS) {
    const hole = new Set()
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++)
        if (gold(at(x, y)))
          for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) hole.add(at(x + i, y + j))
    while (hole.size) {
      const ring = []
      for (const k of hole) {
        const sum = [0, 0, 0]
        let n = 0
        // along the cloth's own folds (up and down it) twice as much as across them
        for (const [i, j, w] of [
          [0, -1, 2],
          [0, 1, 2],
          [1, 1, 2],
          [-1, -1, 2],
          [1, 0, 1],
          [-1, 0, 1],
        ]) {
          const q = k + (j * img.w + i) * ch
          const [h, s] = hsv(img.d[q], img.d[q + 1], img.d[q + 2])
          if (hole.has(q) || s < 0.5 || (h > 14 && h < 325)) continue
          for (let c = 0; c < 3; c++) sum[c] += img.d[q + c] * w
          n += w
        }
        if (n) ring.push([k, sum.map((v) => Math.round(v / n))])
      }
      if (!ring.length) break
      for (const [k, c] of ring) {
        for (let n = 0; n < 3; n++) img.d[k + n] = c[n]
        hole.delete(k)
      }
    }
  }
}
