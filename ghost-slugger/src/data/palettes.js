// 2P colours: each slugger's jacket, and the trim dyed with it (sneakers, bat tape), in other
// colours. Bought with MERIT in DOJO, picked on the select screen with SPECIAL. Looks only: no
// fight number reads them. Horns, face paint, lips, Taejin's hair streak and the portrait's
// backdrop keep their colours, as in an arcade 2P palette (see dye below).
// band: which pixels take the dye. Hues from..to in degrees (wrapping past 360) with at least this
// saturation, so skin, hair and the black kit stay as drawn (measured off hero:0 and jin:0).
// A swap turns the hue by turn, scales saturation by s and lightness by l, then adds lift. chip is
// the jacket's main colour, and for a swap that colour put through its dye: the select swatches.
export const PALETTES = {
  danbi: {
    band: [330, 8, 0.3],
    chip: '#b10f1b', // the jacket as drawn
    swaps: [
      { id: 'blue', en: 'BLUE', turn: -140, chip: '#0f51b1' },
      { id: 'green', en: 'GREEN', turn: 150, s: 0.85, chip: '#1ba556' },
      { id: 'violet', en: 'VIOLET', turn: -75, chip: '#7d0fb1' },
      { id: 'black', en: 'BLACK', s: 0.12, l: 0.7, chip: '#4a3c3d' },
    ],
  },
  taejin: {
    band: [172, 208, 0.3],
    chip: '#0ea3b6',
    swaps: [
      { id: 'red', en: 'RED', turn: 165, chip: '#b60e25' },
      { id: 'gold', en: 'GOLD', turn: -155, l: 1.1, chip: '#c8710f' },
      { id: 'violet', en: 'VIOLET', turn: 90, chip: '#750eb6' },
      { id: 'white', en: 'WHITE', s: 0.1, l: 0.8, lift: 0.3, chip: '#92a2a3' },
    ],
  },
  sori: {
    band: [259, 324, 0.35],
    chip: '#b921c4',
    swaps: [
      { id: 'jade', en: 'JADE', turn: -130, chip: '#18c383' },
      { id: 'red', en: 'RED', turn: 65, chip: '#ea364d' },
      { id: 'azure', en: 'AZURE', turn: -78, chip: '#338de5' },
      { id: 'snow', en: 'SNOW', s: 0.12, l: 0.75, lift: 0.3, chip: '#e1ccec' },
    ],
  },
  gangsoe: {
    band: [32, 58, 0.6],
    chip: '#f7b833',
    swaps: [
      { id: 'blue', en: 'BLUE', turn: 174, chip: '#4288fa' },
      { id: 'jade', en: 'JADE', turn: 108, chip: '#23b855' },
      { id: 'red', en: 'RED', turn: -49, chip: '#fa403c' },
      { id: 'iron', en: 'IRON', s: 0.16, l: 0.7, chip: '#978d85' },
    ],
  },
}
// MERIT for the n-th colour bought, whichever slugger wears it. A night pays about 410-520 MERIT
// (a 2-seed probe, BALANCE.md) and at GATE 0 the DOJO sells only its LV 1 rows and SCOUT (1,030),
// so colours are where MERIT goes between GATEs. The price caps at the eighth purchase
// even with four playable sluggers. No colour makes a run easier.
export const COLOR_COST = [500, 800, 1100, 1400, 1700, 2000, 2300, 2600]

// one frozen object per swap: the sprite cache keys on .key
const BY_KEY = {}
for (const [char, P] of Object.entries(PALETTES))
  for (const sw of P.swaps)
    BY_KEY[char + '.' + sw.id] = Object.freeze({ ...sw, key: char + '.' + sw.id, band: P.band })

// the dye for a slugger's colour id, or null for the colour as drawn (no id, an unknown id)
export function paletteOf(char, id) {
  return (id && BY_KEY[char + '.' + id]) || null
}
// the colours a slugger can wear on this profile: null (as drawn) first, then the bought ones
export function owned(colors, char) {
  return [
    null,
    ...(PALETTES[char]?.swaps || []).filter((sw) => colors?.[char + '.' + sw.id]).map((sw) => sw.id),
  ]
}
// what the next colour costs on this profile (save.colors holds the bought ones)
export function colorCost(colors) {
  const n = Object.keys(colors || {}).filter((k) => BY_KEY[k]).length
  return COLOR_COST[Math.min(n, COLOR_COST.length - 1)]
}

// ---------- the dye ----------
// The jacket shares its hue with the horns, the face paint and lips (Danbi), the hair streak and
// headband (Taejin) and the portraits' backdrops, so the band alone would dye them all. On a sprite
// frame, a small patch of band pixels centred in the frame's head box stays as drawn; so does a
// speck of skin outline that happens to share the hue, away from any patch that takes the dye. A
// portrait takes the dye only inside its jacket outline.
// Head boxes per frame: [x0, y0, x1, y1] in frame pixels (hero and jin sheets, throws 0-3 Danbi,
// 4-7 Taejin), drawn round hair, horns and face.
const HEADS = {
  'weave:0': [40, 0, 91, 31],
  'weave:1': [12, 4, 53, 36],
  'weave:2': [0, 0, 42, 32],
  'weave:3': [14, 0, 63, 30],
  'weave:4': [15, 0, 62, 32],
  'weave:5': [7, 0, 53, 31],
  'weave:6': [28, 19, 65, 50],
  'weave:7': [13, 0, 59, 31],
  'weave:8': [43, 0, 91, 30],
  'weave:9': [10, 0, 53, 27],
  'weave:10': [0, 0, 42, 31],
  'weave:11': [35, 0, 82, 29],
  'weave:12': [14, 0, 65, 32],
  'weave:13': [8, 0, 53, 31],
  'weave:14': [29, 22, 70, 55],
  'weave:15': [13, 0, 62, 33],
  'rally:0': [28, 0, 54, 27],
  'rally:1': [25, 0, 53, 28],
  'rally:2': [37, 0, 70, 30],
  'rally:3': [17, 0, 50, 28],
  'rally:4': [17, 8, 55, 36],
  'rally:5': [13, 6, 49, 34],
  'rally:6': [27, 0, 65, 27],
  'rally:7': [40, 14, 83, 49],
  'rally:8': [28, 0, 57, 26],
  'rally:9': [27, 0, 58, 25],
  'rally:10': [35, 0, 71, 26],
  'rally:11': [25, 0, 56, 25],
  'rally:12': [22, 7, 58, 34],
  'rally:13': [15, 5, 48, 32],
  'rally:14': [27, 0, 61, 25],
  'rally:15': [39, 19, 76, 47],
  'danbi_tech:0': [30, 0, 74, 30],
  'danbi_tech:1': [25, 0, 68, 29],
  'danbi_tech:2': [10, 10, 59, 36],
  'danbi_tech:3': [22, 14, 66, 38],
  'danbi_tech:4': [28, 5, 69, 32],
  'danbi_tech:5': [14, 0, 55, 25],
  'danbi_tech:6': [37, 10, 77, 36],
  'danbi_tech:7': [12, 0, 54, 32],
  'danbi_tech:8': [30, 0, 69, 27],
  'danbi_tech:9': [40, 0, 89, 29],
  'danbi_tech:10': [0, 0, 49, 26],
  'danbi_tech:11': [13, 0, 57, 28],
  'danbi_tech:12': [14, 4, 63, 30],
  'danbi_tech:13': [49, 0, 98, 30],
  'danbi_tech:14': [9, 0, 54, 31],
  'danbi_tech:15': [20, 0, 61, 27],
  'taejin_tech:0': [30, 0, 78, 30],
  'taejin_tech:1': [27, 0, 75, 31],
  'taejin_tech:2': [13, 7, 59, 35],
  'taejin_tech:3': [20, 15, 65, 43],
  'taejin_tech:4': [30, 1, 69, 26],
  'taejin_tech:5': [17, 0, 55, 28],
  'taejin_tech:6': [25, 11, 67, 38],
  'taejin_tech:7': [19, 0, 66, 31],
  'taejin_tech:8': [29, 0, 77, 30],
  'taejin_tech:9': [37, 0, 88, 32],
  'taejin_tech:10': [9, 0, 59, 28],
  'taejin_tech:11': [13, 0, 56, 30],
  'taejin_tech:12': [19, 6, 61, 31],
  'taejin_tech:13': [30, 0, 86, 29],
  'taejin_tech:14': [40, 0, 81, 30],
  'taejin_tech:15': [20, 0, 61, 31],
  'danbi_brawl:0': [20, 0, 68, 28],
  'danbi_brawl:1': [22, 0, 67, 26],
  'danbi_brawl:2': [31, 0, 79, 26],
  'danbi_brawl:3': [28, 4, 70, 30],
  'danbi_brawl:4': [32, 11, 73, 39],
  'danbi_brawl:5': [18, 0, 65, 26],
  'danbi_brawl:6': [29, 0, 78, 26],
  'danbi_brawl:7': [22, 0, 66, 25],
  'danbi_brawl:8': [63, 0, 112, 30],
  'danbi_brawl:9': [64, 0, 107, 28],
  'danbi_brawl:10': [35, 9, 66, 36],
  'danbi_brawl:11': [27, 0, 78, 28],
  'danbi_brawl:12': [54, 0, 104, 32],
  'danbi_brawl:13': [5, 63, 49, 97],
  'danbi_brawl:14': [0, 22, 38, 72],
  'danbi_brawl:15': [53, 0, 106, 30],
  'taejin_brawl:0': [22, 0, 66, 29],
  'taejin_brawl:1': [21, 0, 69, 29],
  'taejin_brawl:2': [36, 0, 86, 29],
  'taejin_brawl:3': [30, 4, 83, 36],
  'taejin_brawl:4': [29, 12, 78, 43],
  'taejin_brawl:5': [33, 0, 85, 28],
  'taejin_brawl:6': [26, 0, 75, 27],
  'taejin_brawl:7': [34, 0, 84, 30],
  'taejin_brawl:8': [66, 0, 116, 32],
  'taejin_brawl:9': [69, 0, 114, 33],
  'taejin_brawl:10': [31, 9, 74, 38],
  'taejin_brawl:11': [28, 0, 80, 31],
  'taejin_brawl:12': [65, 0, 111, 34],
  'taejin_brawl:13': [10, 59, 55, 97],
  'taejin_brawl:14': [0, 22, 42, 77],
  'taejin_brawl:15': [62, 0, 115, 32],
  'hero:0': [30, 0, 64, 25],
  'hero:1': [30, 0, 66, 25],
  'hero:2': [48, 0, 88, 27],
  'hero:3': [30, 0, 70, 25],
  'hero:4': [31, 15, 66, 42],
  'hero:5': [38, 0, 72, 22],
  'hero:6': [40, 0, 80, 26],
  'hero:7': [24, 6, 60, 32],
  'hero:8': [42, 0, 78, 24],
  'hero:9': [16, 10, 54, 36],
  'hero:10': [40, 22, 58, 40],
  'hero:11': [36, 2, 74, 34],
  'hero:12': [66, 0, 102, 26],
  'hero:13': [4, 0, 40, 22],
  'hero:14': [0, 0, 32, 13],
  'hero:15': [26, 16, 54, 44],
  'throws:0': [48, 0, 102, 34],
  'throws:1': [4, 6, 50, 40],
  'throws:2': [36, 18, 58, 42],
  'throws:3': [52, 0, 106, 40],
  'jin:0': [26, 0, 60, 26],
  'jin:1': [24, 0, 60, 27],
  'jin:2': [50, 0, 86, 27],
  'jin:3': [32, 0, 68, 27],
  'jin:4': [30, 12, 64, 40],
  'jin:5': [34, 0, 68, 28],
  'jin:6': [42, 0, 80, 28],
  'jin:7': [18, 6, 58, 36],
  'jin:8': [36, 0, 72, 30],
  'jin:9': [12, 12, 52, 40],
  'jin:10': [40, 14, 58, 44],
  'jin:11': [36, 0, 72, 30],
  'jin:12': [56, 0, 96, 32],
  'jin:13': [4, 0, 40, 30],
  'jin:14': [0, 2, 22, 32],
  'jin:15': [30, 18, 60, 46],
  'throws:4': [64, 0, 102, 32],
  'throws:5': [12, 2, 52, 34],
  'throws:6': [36, 20, 60, 46],
  'throws:7': [66, 0, 104, 36],
}
// Where the head's patch runs into a jacket patch (hero:10's jaw against the raised sleeve, the
// hair streak against the hood): every band pixel in these boxes stays.
const STAY = {
  'hero:10': [[52, 26, 58, 36]],
  'jin:11': [[46, 1, 56, 15]],
  'jin:12': [[64, 1, 78, 14]],
  'jin:15': [[31, 26, 40, 34]],
}
// A portrait's jacket: polygons in the 96px face's pixels (the 26px _hud copy is the same
// picture, scaled). Traced off the band map so the backdrop, the neck creases and the face stay out.
const KIT = {
  face_sori: [
    [
      [0, 73],
      [21, 70],
      [36, 62],
      [62, 83],
      [96, 89],
      [96, 96],
      [0, 96],
    ],
  ],
  face_gangsoe: [
    [
      [0, 58],
      [31, 67],
      [55, 96],
      [0, 96],
    ],
    [
      [73, 66],
      [96, 83],
      [96, 96],
      [84, 96],
    ],
  ],
  face_danbi: [
    [
      [0, 96],
      [0, 80],
      [8, 74],
      [12, 71],
      [16, 67],
      [26, 64],
      [30, 62],
      [38, 61],
      [46, 63],
      [52, 64],
      [57, 65],
      [60, 72],
      [62, 80],
      [64, 88],
      [64, 96],
    ],
    [
      [69, 96],
      [69, 63],
      [82, 64],
      [96, 69],
      [96, 96],
    ],
  ],
  face_taejin: [
    [
      [0, 96],
      [0, 72],
      [10, 69],
      [18, 66],
      [20, 61],
      [24, 59],
      [50, 60],
      [50, 96],
    ],
    [
      [70, 96],
      [70, 84],
      [80, 83],
      [96, 83],
      [96, 96],
    ],
  ],
}
// what dye() may touch on a sprite frame (by key) or a picture (by name, w its width)
export function dyeArea(name, w) {
  // Gangsoe's diving jacket starts above his face. On horseback,
  // preserve the haetae's gold horn, collar and saddle embroidery.
  if (name === 'gangsoe:11') return { head: [61, 7, 101, 44] }
  if (/^motion:1[2-5]$/.test(name)) {
    const [x, y, low] = [
      [101, 50, 73],
      [106, 37, 60],
      [106, 51, 80],
      [110, 45, 66],
    ][Number(name.slice(7)) - 12]
    return {
      head: [0, 0, w, 19],
      stay: [
        [x, y, w, 180],
        [0, low, w, 180],
      ],
    }
  }
  if (/^(?:sori|gangsoe)(?:_tech|_brawl)?:/.test(name) || /^(?:weave2|rally2|motion|climb2):/.test(name))
    return { head: [0, 0, w, 19], stay: [] }
  if (name.startsWith('climb:')) return { head: [0, 0, w, 24], stay: [] }
  if (HEADS[name]) return { head: HEADS[name], stay: STAY[name] || [] }
  const kit = KIT[name.replace(/_hud$/, '')]
  if (kit) return { kit: kit.map((poly) => poly.map(([x, y]) => [(x * w) / 96, (y * w) / 96])) }
  return {}
}
const inPoly = (poly, x, y) => {
  let n = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i],
      [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) n = !n
  }
  return n
}
// Dye RGBA pixels p (w x h) in a 2P colour, in place. Band pixels (hue in the band, saturated
// enough) get the hue turn and the saturation/lightness scale; area (dyeArea) says which of them
// are the jacket.
export function dye(p, w, h, pal, area = {}) {
  const [lo, hi, smin] = pal.band
  const turn = pal.turn || 0,
    ks = pal.s ?? 1,
    kl = pal.l ?? 1,
    lift = pal.lift || 0
  const n = w * h
  const hsl = new Float64Array(n * 3)
  const band = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    const o = i * 4
    if (!p[o + 3]) continue
    const r = p[o] / 255,
      gr = p[o + 1] / 255,
      b = p[o + 2] / 255
    const mx = Math.max(r, gr, b),
      mn = Math.min(r, gr, b),
      dd = mx - mn,
      l = (mx + mn) / 2
    if (!dd || l < 0.04) continue
    const s = dd / (1 - Math.abs(2 * l - 1))
    if (s < smin) continue
    let hh = mx === r ? ((gr - b) / dd + 6) % 6 : mx === gr ? (b - r) / dd + 2 : (r - gr) / dd + 4
    hh *= 60
    if (lo > hi ? hh < lo && hh >= hi : hh < lo || hh >= hi) continue
    band[i] = 1
    hsl[i * 3] = hh
    hsl[i * 3 + 1] = s
    hsl[i * 3 + 2] = l
  }
  if (area.kit) {
    for (let i = 0; i < n; i++)
      if (band[i] && !area.kit.some((poly) => inPoly(poly, (i % w) + 0.5, ((i / w) | 0) + 0.5))) band[i] = 0
  } else if (area.head) {
    // patches of band pixels, 8-connected: size and centre
    const lab = new Int32Array(n).fill(-1)
    const size = [],
      cx = [],
      cy = []
    const stack = []
    for (let i = 0; i < n; i++) {
      if (!band[i] || lab[i] >= 0) continue
      const id = size.length
      let k = 0,
        sx = 0,
        sy = 0
      lab[i] = id
      stack.push(i)
      while (stack.length) {
        const q = stack.pop(),
          x = q % w,
          y = (q / w) | 0
        k++
        sx += x
        sy += y
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const X = x + dx,
              Y = y + dy
            if (X < 0 || Y < 0 || X >= w || Y >= h) continue
            const j = Y * w + X
            if (band[j] && lab[j] < 0) ((lab[j] = id), stack.push(j))
          }
      }
      size.push(k)
      cx.push(sx / k + 0.5)
      cy.push(sy / k + 0.5)
    }
    const [x0, y0, x1, y1] = area.head
    // a patch under 150 px centred in the head box is the head's (the jacket's main panels are
    // bigger, so a box that overlaps them costs nothing)
    const keep = size.map((k, id) => k < 150 && cx[id] >= x0 && cx[id] < x1 && cy[id] >= y0 && cy[id] < y1)
    // a speck under 8 px with no dyed patch of 40+ px within 2 px: skin outline, not cloth
    const near = (q) => {
      const x = q % w,
        y = (q / w) | 0
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const X = x + dx,
            Y = y + dy
          if (X < 0 || Y < 0 || X >= w || Y >= h) continue
          const id = lab[Y * w + X]
          if (id >= 0 && !keep[id] && size[id] >= 40) return true
        }
      return false
    }
    const cloth = new Uint8Array(size.length)
    for (let i = 0; i < n; i++) if (band[i] && size[lab[i]] < 8 && !keep[lab[i]] && near(i)) cloth[lab[i]] = 1
    const stay = area.stay || []
    for (let i = 0; i < n; i++) {
      if (!band[i]) continue
      const id = lab[i],
        x = i % w,
        y = (i / w) | 0
      if (keep[id] || (size[id] < 8 && !cloth[id])) band[i] = 0
      else if (stay.some((b) => x >= b[0] && x < b[2] && y >= b[1] && y < b[3])) band[i] = 0
    }
  }
  for (let i = 0; i < n; i++) {
    if (!band[i]) continue
    const h2 = (hsl[i * 3] + turn + 720) % 360,
      s2 = Math.min(1, hsl[i * 3 + 1] * ks),
      l2 = Math.min(1, Math.max(0, hsl[i * 3 + 2] * kl + lift))
    const C = (1 - Math.abs(2 * l2 - 1)) * s2,
      X = C * (1 - Math.abs(((h2 / 60) % 2) - 1)),
      m = l2 - C / 2
    const q = (h2 / 60) | 0
    const rgb = [
      [C, X, 0],
      [X, C, 0],
      [0, C, X],
      [0, X, C],
      [X, 0, C],
      [C, 0, X],
    ][q]
    const o = i * 4
    p[o] = Math.round((rgb[0] + m) * 255)
    p[o + 1] = Math.round((rgb[1] + m) * 255)
    p[o + 2] = Math.round((rgb[2] + m) * 255)
  }
}
