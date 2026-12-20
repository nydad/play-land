// Treasure icons for the treasures that came after the icon atlas was baked (data/relics.js:
// icon is a name here instead of an atlas cell). Each is a few shapes on a 32-unit grid, put down
// as pixels at the size asked for, so the 26px card icon and the 14px list icon are both drawn,
// not shrunk. The look follows the atlas: light from the top left, a darker tone along the lower
// right of every part, a white glint, an ink outline round the whole thing. Pure: ui.icon() puts
// the pixels on a canvas, and the tests can read them.

const INK = '#05040e'
// tone ramps: light, base, shade, dark
const M = {
  leather: ['#e89458', '#b4582c', '#843a1c', '#52200e'],
  pocket: ['#9a4a24', '#6e3018', '#4c1e0e', '#2e1006'],
  lace: ['#fff0c8', '#e8c890', '#b8945a', '#7a5a30'],
  ball: ['#ffffff', '#f2ece0', '#c8bca8', '#8a8070'],
  red: ['#ff7a7a', '#e8343f', '#a81c28', '#6a1018'],
  cotton: ['#ffffff', '#ece6da', '#bdb4a6', '#857c70'],
  navy: ['#5a6aa0', '#2e3a68', '#1c2446', '#10142a'],
  sole: ['#ffffff', '#dcd6cc', '#a8a096', '#6c665e'],
  steel: ['#ffffff', '#c8d0dc', '#8a94a8', '#4a5264'],
  cream: ['#ffffff', '#f4eedc', '#c8bea4', '#8a8068'],
  grey: ['#a8aab8', '#6c7080', '#484a58', '#2a2c38'],
  tape: ['#8cc8ff', '#3a7ad8', '#24509e', '#142c60'],
  core: ['#f0d0a0', '#c89a5a', '#946a34', '#5c401c'],
  onggi: ['#d88a54', '#a45a32', '#74381c', '#48200e'],
  honey: ['#fff4a8', '#ffcf3f', '#d8981c', '#9a6410'],
  straw: ['#f0dc98', '#c8a85a', '#94783a', '#5c4820'],
  strawFar: ['#c8a85a', '#a08646', '#74602c', '#463616'],
  yellow: ['#fff0a0', '#ffcf3f', '#d89a20', '#9a6410'],
  blue: ['#7ab0ff', '#2f6ad8', '#1e4498', '#102660'],
  bamboo: ['#e8d088', '#b89a48', '#86702e', '#544418'],
  iron: ['#b8c2d4', '#76809a', '#4c546a', '#2a2e3a'],
  ash: ['#fbe2b0', '#dcae6c', '#a8783c', '#6a4620'],
  cork: ['#e0a870', '#b47844', '#84522a', '#523018'],
  wood: ['#b8784a', '#86502c', '#5c341a', '#3a1e0c'],
}

// shapes: each answers "is this point inside" for a point on the 32-unit grid
const ell = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1
// an ellipse turned by deg (clockwise on screen)
const rell = (cx, cy, rx, ry, deg) => {
  const c = Math.cos((deg * Math.PI) / 180),
    s = Math.sin((deg * Math.PI) / 180)
  return (x, y) => ((c * (x - cx) + s * (y - cy)) / rx) ** 2 + ((-s * (x - cx) + c * (y - cy)) / ry) ** 2 <= 1
}
const rect = (x0, y0, x1, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1
const cap = (x0, y0, x1, y1, r) => (x, y) => {
  const dx = x1 - x0,
    dy = y1 - y0
  const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)))
  return (x - x0 - t * dx) ** 2 + (y - y0 - t * dy) ** 2 <= r * r
}
const poly = (pts) => (x, y) => {
  let inside = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i],
      [xj, yj] = pts[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
// a slice of a disc, angles in degrees (0 = right, 90 = down)
const pie = (cx, cy, r, a0, a1) => (x, y) => {
  if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) return false
  const a = ((Math.atan2(y - cy, x - cx) * 180) / Math.PI + 360) % 360
  return a0 <= a1 ? a >= a0 && a <= a1 : a >= a0 || a <= a1
}

// 짚신 (see ART.sandals): one shoe's outline, and its layers moved by dx, dy in material mat and
// stretched sy times taller about the middle of the shoe
const shoeBody = poly([
  [2.4, 18],
  [3.6, 15.6],
  [8, 15.4],
  [20, 16.6],
  [25.4, 15.4],
  [29, 12.6],
  [31, 13],
  [30.8, 16.4],
  [28.4, 21],
  [25, 24.4],
  [5, 24.4],
  [2.4, 22],
])
const shoeRim = ell(12.4, 16.4, 10, 3)
// at list size the opening is seen from higher up: deeper, so it still shows as a dark hollow
const shoeRimHi = ell(12.4, 16.2, 10.4, 3.8)
const grow = (f, r) => (x, y) => [-r, 0, r].some((dx) => [-r, 0, r].some((dy) => f(x + dx, y + dy)))
function shoe(dx, dy, mat, size, sy = 1) {
  const at = (f) => (x, y) => f(x - dx, 18 + (y - dy - 18) / sy)
  const parts = [
    [at(shoeBody), mat],
    [at(sy > 1 ? shoeRimHi : shoeRim), mat],
    // the opening, then the sole: the body's bottom rows
    [at(ell(12, 16.6, 8, sy > 1 ? 2.8 : 2)), mat, { flat: true, tone: 3 }],
    [at((x, y) => y >= 22.6 && shoeBody(x, y)), mat, { flat: true, tone: 3 }],
    ...[5.6, 9.6, 13.6, 17.6].map((x) => [
      at(cap(x, 19.6, x - 0.3, 22, 0.55)),
      mat,
      { flat: true, tone: 2, min: 20 },
    ]),
    [at(cap(22.4, 17.4, 25.4, 15.8, 0.55)), mat, { flat: true, tone: 2, min: 20 }],
    [at(cap(23.6, 20.4, 27.4, 17.6, 0.55)), mat, { flat: true, tone: 2, min: 20 }],
  ]
  return parts.map(([f, m, o = {}]) => [f, m, { ...o, ...size }])
}

// layers bottom to top: [shape, material, options]. o.flat: one tone (o.tone, default base);
// o.cut: clears what is under it; o.min: drawn only at this size and up; o.max: only up to it
const ART = {
  // 포수 미트: the mitt, a ball in the pocket
  mitt: {
    layers: [
      [ell(7, 22, 6.5, 8.5), M.leather],
      [ell(17.5, 15.5, 14, 14), M.leather],
      // rawhide lacing round the rim
      ...[200, 235, 270, 305, 340, 15].map((a) => [
        ell(17.5 + Math.cos((a * Math.PI) / 180) * 12, 15.5 + Math.sin((a * Math.PI) / 180) * 12, 1.4, 1.4),
        M.lace,
        { flat: true, min: 20 },
      ]),
      [ell(17, 16, 8.5, 8), M.pocket],
      [ell(17, 16, 6, 6), M.ball],
      [cap(13.6, 12.5, 12.8, 19.5, 0.6), M.red, { flat: true, min: 20 }],
      [cap(20.4, 12.5, 21.2, 19.5, 0.6), M.red, { flat: true, min: 20 }],
    ],
    glint: [[9, 7]],
  },
  // 목장갑: a white cotton work glove dipped in red rubber
  gloves: {
    layers: [
      [cap(9, 22, 3.5, 14, 2.6), M.cotton],
      [cap(10.5, 6, 10.5, 16, 2.4), M.cotton],
      [cap(15, 3.5, 15, 16, 2.4), M.cotton],
      [cap(19.5, 4.5, 19.5, 16, 2.4), M.cotton],
      [cap(23.6, 8, 23.6, 17, 2.2), M.cotton],
      [cap(10.5, 6, 10.5, 9.5, 2.4), M.red],
      [cap(15, 3.5, 15, 7, 2.4), M.red],
      [cap(19.5, 4.5, 19.5, 8, 2.4), M.red],
      [cap(23.6, 8, 23.6, 11, 2.2), M.red],
      [cap(3.5, 14, 4.6, 16, 2.4), M.red],
      [rect(8, 14, 26, 26), M.cotton],
      [rect(7.5, 25, 26.5, 30), M.cotton],
      [rect(7.5, 27, 26.5, 28.2), M.red, { flat: true }],
    ],
    glint: [[11, 17]],
  },
  // 징 박힌 스파이크: a navy cleat, white sole, steel spikes under it
  spikes: {
    layers: [
      [
        poly([
          [7, 31],
          [9.5, 25],
          [12, 31],
        ]),
        M.steel,
      ],
      [
        poly([
          [13, 31],
          [15.5, 25],
          [18, 31],
        ]),
        M.steel,
      ],
      [
        poly([
          [20, 31],
          [22.5, 25],
          [25, 31],
        ]),
        M.steel,
      ],
      [
        poly([
          [25.5, 31],
          [28, 25],
          [30.5, 31],
        ]),
        M.steel,
      ],
      [
        poly([
          [3, 12],
          [12, 9],
          [18, 13],
          [25, 16],
          [30, 19],
          [31, 24],
          [3, 24],
        ]),
        M.navy,
      ],
      [rect(2, 22.5, 31.5, 27), M.sole],
      [
        poly([
          [6, 19],
          [14, 16],
          [24, 18],
          [29, 21],
          [26, 22],
          [14, 19.5],
          [6, 21.5],
        ]),
        M.red,
        { flat: true },
      ],
      [rect(12, 10, 13.4, 13), M.cream, { flat: true, min: 20 }],
      [rect(15, 11.5, 16.4, 14.5), M.cream, { flat: true, min: 20 }],
    ],
    glint: [[6, 14]],
  },
  // 확성기: a white megaphone with a red bell
  horn: {
    layers: [
      [rect(9, 18, 12.5, 28), M.grey],
      [rect(2, 13, 8, 19), M.grey],
      [
        poly([
          [6, 12.5],
          [24, 5],
          [24, 27],
          [6, 19.5],
        ]),
        M.cream,
      ],
      [
        poly([
          [15, 8.8],
          [19, 7.2],
          [19, 24.8],
          [15, 23.2],
        ]),
        M.red,
        { flat: true },
      ],
      [ell(25, 16, 4, 11.5), M.red],
      [ell(26, 16, 2.2, 9), M.red, { flat: true, tone: 3 }],
    ],
    glint: [[9, 14]],
  },
  // 청테이프: a roll of blue cloth tape, the loose end hanging off
  tape: {
    layers: [
      [
        poly([
          [20, 22],
          [29, 20],
          [31, 30],
          [23, 31],
        ]),
        M.tape,
      ],
      [ell(16, 19.5, 13.5, 10.5), M.tape, { flat: true, tone: 2 }],
      [ell(16, 16, 13.5, 10.5), M.tape],
      [ell(16, 16, 6.5, 5), M.core],
      [ell(16, 16.6, 4.6, 3.4), null, { cut: true }],
    ],
    glint: [[8, 10]],
  },
  // 꿀단지: an onggi pot, straw rope at the neck, honey over the lip
  honey: {
    layers: [
      [ell(16, 21, 12, 9.5), M.onggi],
      [rect(9.5, 8, 22.5, 14), M.onggi],
      [ell(16, 8, 8.5, 3), M.onggi],
      [ell(16, 8, 7, 2.3), M.honey, { flat: true, tone: 1 }],
      [rect(8.5, 12, 23.5, 14.4), M.straw],
      [cap(21, 8, 21.5, 19, 1.6), M.honey],
      [ell(21.5, 20, 2.2, 2.6), M.honey],
    ],
    glint: [[9, 18]],
  },
  // 태극선: a round fan in red, yellow and blue on a bamboo grip
  fan: {
    layers: [
      [cap(16, 20, 16, 29.6, 1.8), M.bamboo],
      [pie(16, 21, 15.5, 180, 360), M.bamboo, { flat: true, tone: 2 }],
      [pie(16, 21, 14, 180, 240), M.red],
      [pie(16, 21, 14, 240, 300), M.yellow],
      [pie(16, 21, 14, 300, 360), M.blue],
      [ell(16, 21, 3.5, 3.5), M.bamboo],
    ],
    glint: [[7, 12]],
  },
  // 솥뚜껑: a cast-iron cauldron lid with its knob
  lid: {
    layers: [
      [ell(16, 21, 15, 8.5), M.iron, { flat: true, tone: 2 }],
      [ell(16, 19, 13.5, 8.5), M.iron],
      [ell(16, 19.5, 8, 4.4), M.iron, { flat: true, tone: 2 }],
      [ell(16, 19, 7, 3.6), M.iron],
      [rect(14, 11, 18, 17), M.iron],
      [ell(16, 10.5, 4.5, 2.4), M.iron],
    ],
    glint: [[8, 15]],
  },
  // BOSS TREASURES (data/relics.js boss)
  // 코르크 배트: an ash bat, red grip tape, the barrel sawn open on its cork core
  cork: {
    layers: [
      [ell(4.2, 28, 3, 3), M.ash],
      [cap(5, 27, 12, 20, 1.8), M.ash],
      [cap(5.4, 26.6, 8.4, 23.6, 2.2), M.red],
      [cap(10.5, 21.5, 15, 17, 3), M.ash],
      [cap(14, 18, 22.5, 9.5, 5.2), M.ash],
      [ell(24.2, 7.8, 5.6, 5.6), M.ash, { flat: true, tone: 0 }],
      [ell(24.2, 7.8, 3.9, 3.9), M.cork, { flat: true, tone: 1 }],
      [ell(23.1, 6.6, 1, 1), M.cork, { flat: true, tone: 3, min: 20 }],
      [ell(25.6, 8.9, 0.9, 0.9), M.cork, { flat: true, tone: 3, min: 20 }],
      [ell(25.8, 5.9, 0.7, 0.7), M.cork, { flat: true, tone: 0, min: 20 }],
    ],
    glint: [[14, 17]],
  },
  // 작두: the shaman's broad blade on a dark handle, five-colour cloth tied at the end
  blade: {
    layers: [
      [cap(27, 13, 25.5, 27, 1.1), M.red, { flat: true }],
      [cap(28.8, 13, 29.4, 28, 1.1), M.yellow, { flat: true }],
      [cap(30.6, 12.5, 31, 25, 1), M.blue, { flat: true }],
      [
        poly([
          [2, 9],
          [21, 4.5],
          [22.5, 17.5],
          [4, 21],
        ]),
        M.steel,
      ],
      [
        poly([
          [3.6, 18.6],
          [22.2, 15],
          [22.5, 17.5],
          [4, 21],
        ]),
        M.steel,
        { flat: true, tone: 0 },
      ],
      [cap(21, 11, 30, 10, 2.6), M.wood],
      [ell(30, 10, 2.2, 2.6), M.wood, { flat: true, tone: 2 }],
    ],
    glint: [[6, 11]],
  },
  // 짚신: a pair in three-quarter view, one behind the other, drawn the way a 고무신 is: long and
  // low, flat under the sole, the toe turned up, a dark opening over the back two thirds. That
  // shape reads as shoes at 14 px, where a pair from above was two blobs. The far one is a tone
  // darker, with a pixel of ink between them. From 20 px up, the rope ribs down each side and the
  // weave over the toe.
  sandals: {
    layers: [
      ...shoe(-3, -8.6, M.strawFar, { min: 20 }),
      [grow((x, y) => shoeBody(x, y) || shoeRim(x, y), 1.8), M.straw, { cut: true, min: 20 }],
      ...shoe(0, 0, M.straw, { min: 20 }),
      // at list size one shoe, centred and drawn 1.7x taller: two stacked there read as a striped
      // bar, and one at true proportions as a canoe
      ...shoe(0, -2, M.straw, { max: 19 }, 1.7),
    ],
    glint: [
      [26.4, 14],
      [23.4, 5.4],
    ],
  },
}

// pixels for one icon at one size: an array of colours (or null), (size + 2) square like an atlas cell
export function relicPixels(id, size) {
  const art = ART[id]
  if (!art) return null
  const n = size + 2, // the atlas cells are two wider than the icon size
    k = (n - 2) / 32 // one pixel of ink round the art
  const own = new Array(n * n).fill(-1)
  const masks = art.layers.map(() => new Uint8Array(n * n))
  art.layers.forEach(([inside, , o = {}], li) => {
    if ((o.min && n < o.min) || (o.max && n > o.max)) return
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        let c = 0
        for (let sy = 0; sy < 4; sy++)
          for (let sx = 0; sx < 4; sx++)
            if (inside((i - 1 + (sx + 0.5) / 4) / k, (j - 1 + (sy + 0.5) / 4) / k)) c++
        if (c < 8) continue
        masks[li][j * n + i] = 1
        own[j * n + i] = o.cut ? -1 : li
      }
  })
  const out = new Array(n * n).fill(null)
  const inMask = (m, i, j) => i >= 0 && j >= 0 && i < n && j < n && m[j * n + i]
  // each part's box, for the light-to-shade run across it
  const box = masks.map((m) => {
    let x0 = n,
      y0 = n,
      x1 = 0,
      y1 = 0
    for (let p = 0; p < m.length; p++)
      if (m[p]) {
        const i = p % n,
          j = (p / n) | 0
        x0 = Math.min(x0, i)
        y0 = Math.min(y0, j)
        x1 = Math.max(x1, i)
        y1 = Math.max(y1, j)
      }
    return [x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)]
  })
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const li = own[j * n + i]
      if (li < 0) continue
      const [, mat, o = {}] = art.layers[li]
      const m = masks[li]
      let t = o.tone ?? 1
      if (!o.flat) {
        // lit along the top left edge, shaded along the bottom right, and darker toward it
        const lower = !inMask(m, i + 1, j) || !inMask(m, i, j + 1)
        const upper = !inMask(m, i - 1, j) || !inMask(m, i, j - 1)
        const [x0, y0, bw, bh] = box[li]
        const u = ((i - x0) / bw + (j - y0) / bh) / 2
        if (lower) t = n >= 20 && (!inMask(m, i + 1, j + 1) || !inMask(m, i + 2, j)) ? 3 : 2
        else if (upper) t = 0
        else if (n >= 20 && (!inMask(m, i + 2, j + 1) || !inMask(m, i + 1, j + 2))) t = 2
        else if (n >= 20 && u < 0.3) t = 0
        else if (u > 0.68) t = 2
      }
      out[j * n + i] = mat[t]
    }
  // ink: round the whole icon, and between parts where a lighter part sits on a darker one
  const filled = (i, j) => i >= 0 && j >= 0 && i < n && j < n && out[j * n + i] && out[j * n + i] !== INK
  const ink = []
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++)
      if (!out[j * n + i] && (filled(i - 1, j) || filled(i + 1, j) || filled(i, j - 1) || filled(i, j + 1)))
        ink.push(j * n + i)
  for (const p of ink) out[p] = INK
  if (n >= 20)
    for (const [gx, gy] of art.glint || []) {
      const i = Math.round(gx * k + 1),
        j = Math.round(gy * k + 1)
      if (out[j * n + i] && out[j * n + i] !== INK) out[j * n + i] = '#ffffff'
    }
  return out
}

export const hasRelicArt = (id) => !!ART[id]
