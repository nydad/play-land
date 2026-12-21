// The vanguard sheet was cut from its light grey backdrop by a soft matte that left the backdrop
// in: a pale fringe round every figure and grey fill between spear, arm, hair and bowstring. The
// backdrop has a colour of its own, so it is keyed out by that instead: flooded in from the open
// air, then out of the pockets it was shut in, and the edge that is left loses the grey it mixed.

// the one place where steel is as grey as the backdrop and as soft: the lancer's thrust spear
const SPEAR = [1190, 84, 1254, 114]
// Where a glow warmed the backdrop: over the lancer's red plume, along the archer's gold bow, and
// all through the rows of the drummer and the rockets
const WARM = [
  [95, 20, 178, 62],
  [405, 20, 490, 62],
  [1005, 38, 1092, 62],
  [238, 360, 285, 565],
  [534, 335, 582, 565],
  [815, 328, 900, 440],
  [826, 440, 890, 508],
  [834, 508, 890, 548],
  [1126, 330, 1166, 572],
  [0, 623, 1254, 1254],
]
// the archer's string, which the matte broke up and the bake would lose: drawn again at the width
// of one pixel in the game
// prettier-ignore
const STRINGS = [
  [[237, 380], [199.5, 509]],
  [[531.5, 367], [525, 491], [525.7, 537]],
  [[812.5, 355], [782, 387]],
  [[760, 441], [831, 516]],
  [[1107, 362], [1116, 384], [1120, 399], [1121.7, 451], [1122.6, 499], [1124.7, 538]],
]
// a pocket the matte took for solid: under the archer's drawn-back hand
const POCKETS = [[475, 490]]

export function unmatte(img) {
  const { w, h, d } = img
  const N = w * h
  const A = (i) => d[i * 4 + 3]
  // 1: the grey itself. 2: the grey warmed by a glow, which only counts where it meets the air
  const grey = new Uint8Array(N)
  for (let i = 0; i < N; i++) {
    const [r, g, b] = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]
    const sat = Math.max(r, g, b) - Math.min(r, g, b),
      L = (r + g + b) / 3
    const x = i % w,
      y = (i - x) / w
    const warm = WARM.some(([x0, y0, x1, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1)
    if (L < 104 || L > 204) continue
    if (sat < 25) grey[i] = 1
    // behind the drummer's red skin, the red caps and the fuses the backdrop took a warm tint
    else if (warm && sat < 84 && r >= g && g >= b - 4 && A(i) < 216) grey[i] = 2
  }
  for (let y = SPEAR[1]; y < SPEAR[3]; y++)
    for (let x = SPEAR[0]; x < SPEAR[2]; x++) if (A(y * w + x) > 190) grey[y * w + x] = 0

  // the open air, and every grey pixel it reaches
  const air = new Uint8Array(N)
  const stack = []
  for (let i = 0; i < N; i++) if (A(i) < 60) (stack.push(i), (air[i] = 1))
  const near = (i) => {
    const x = i % w
    return [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w < N ? i + w : -1]
  }
  const flood = () => {
    while (stack.length)
      for (const j of near(stack.pop())) if (j >= 0 && !air[j] && grey[j]) ((air[j] = 1), stack.push(j))
  }
  flood()
  // the pockets: grey the matte half let go of
  const seen = new Uint8Array(N)
  const shut = new Set(POCKETS.map(([x, y]) => y * w + x))
  for (let s = 0; s < N; s++) {
    if (grey[s] !== 1 || air[s] || seen[s]) continue
    const patch = [s]
    seen[s] = 1
    let soft = 0
    for (let n = 0; n < patch.length; n++) {
      soft += A(patch[n])
      for (const j of near(patch[n]))
        if (j >= 0 && grey[j] === 1 && !air[j] && !seen[j]) ((seen[j] = 1), patch.push(j))
    }
    if (patch.length >= 14 && (soft / patch.length < 237 || patch.some((i) => shut.has(i))))
      for (const i of patch) air[i] = 1
  }

  // the rim: a pixel beside the air is part ink, part backdrop. Its share of the backdrop goes, and
  // what is left stands on its own
  const out = Buffer.from(d)
  for (let i = 0; i < N; i++) {
    if (air[i]) {
      out[i * 4 + 3] = 0
      continue
    }
    out[i * 4 + 3] = 255
    const y = Math.floor(i / w),
      x = i % w
    let back = null,
      dark = 255,
      deep = i
    for (let j = -2; j <= 2; j++)
      for (let e = -2; e <= 2; e++) {
        const X = x + e,
          Y = y + j
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue
        const q = Y * w + X
        if (air[q]) {
          if (Math.abs(j) <= 1 && Math.abs(e) <= 1) back = true
        } else {
          const L = (d[q * 4] + d[q * 4 + 1] + d[q * 4 + 2]) / 3
          if (L < dark) ((dark = L), (deep = q))
        }
      }
    if (!back) continue
    const [r, g, b] = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]
    const sat = Math.max(r, g, b) - Math.min(r, g, b)
    const L = (r + g + b) / 3
    if (sat > 40 || L < 46 || dark > 60) continue
    const share = Math.min(1, (L - dark) / (158 - dark))
    out[i * 4 + 3] = Math.round(255 * (1 - share))
    for (let c = 0; c < 3; c++) out[i * 4 + c] = d[deep * 4 + c]
  }
  for (const line of STRINGS)
    for (let n = 1; n < line.length; n++) {
      const [[ax, ay], [bx, by]] = [line[n - 1], line[n]]
      const steps = Math.ceil(Math.hypot(bx - ax, by - ay) * 2)
      for (let t = 0; t <= steps; t++) {
        const X = ax + ((bx - ax) * t) / steps,
          Y = ay + ((by - ay) * t) / steps
        for (let j = Math.floor(Y - 2); j <= Y + 2; j++)
          for (let e = Math.floor(X - 2); e <= X + 2; e++)
            if (Math.hypot(e + 0.5 - X, j + 0.5 - Y) < 1.45) out.set([232, 214, 184, 255], (j * w + e) * 4)
      }
    }
  out.copy(d)
}
