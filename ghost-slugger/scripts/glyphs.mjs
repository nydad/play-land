// Bitmap glyphs from the game's own font (Galmuri BDF) for lettering baked into art: the logo's
// seal, the talismans on the poster's bat (title plate and share card) and the station sign of
// STAGE 3. Painted text from the image tool is wiped first; these stamp real letters at a whole
// pixel scale, so nothing reads as glyph soup up close.
import fs from 'node:fs/promises'

// { ch: { w, h, xo, yo, dw, bits: [[x, y], ...] } } for every character of `chars`
export async function bdfGlyphs(file, chars) {
  const bdf = await fs.readFile('node_modules/galmuri/dist/' + file + '.bdf', 'utf8')
  const out = {}
  for (const ch of new Set(chars)) {
    if (ch === ' ') continue
    const code = ch.codePointAt(0)
    const m = new RegExp(
      `ENCODING ${code}\\n[\\s\\S]*?DWIDTH (-?\\d+) [\\s\\S]*?BBX (-?\\d+) (-?\\d+) (-?\\d+) (-?\\d+)\\s+BITMAP\\s+([\\s\\S]*?)ENDCHAR`
    ).exec(bdf)
    if (!m) throw new Error(file + ' has no ' + ch)
    const [dw, bw, bh, xo, yo] = m.slice(1, 6).map(Number)
    const bits = []
    m[6]
      .trim()
      .split(/\s+/)
      .forEach((hex, y) => {
        const v = parseInt(hex, 16),
          n = hex.length * 4
        for (let x = 0; x < bw; x++) if (v & (1 << (n - 1 - x))) bits.push([x, y])
      })
    out[ch] = { w: bw, h: bh, xo, yo, dw, bits }
  }
  return out
}

// The lit pixels of a line of text with its top at y 0, and its width. size: the font's pixel
// size (its baseline sits there); bold [bx, by] smears each pixel right and down, as the game's xl.
export function textBits(glyphs, text, { size, bold = [0, 0], track = 0, space = 4 }) {
  const pts = []
  let x = 0
  for (const ch of text) {
    if (ch === ' ') {
      x += space
      continue
    }
    const g = glyphs[ch]
    const top = size - g.h - g.yo
    for (const [bx, by] of g.bits)
      for (let j = 0; j <= bold[1]; j++)
        for (let i = 0; i <= bold[0]; i++) pts.push([x + g.xo + bx + i, top + by + j])
    x += g.dw + bold[0] + track
  }
  return { pts, w: x - track }
}

// The talismans on the poster's bat carry glyph soup from the image tool. Each one is wiped back to
// its paper and stamped with real hanja (勅令, 'by order') in talisman red, at a whole-pixel scale,
// turned to the paper's lean. d: raw pixels, W: row width, ch: channels (3 or 4).
// box: pixels around the paper; s: glyph scale; lean: degrees, clockwise; glyphs: bdfGlyphs();
// reach: rows and columns either side that also count toward the paper's extent
export function fixTalisman(
  d,
  W,
  ch,
  { box: [x0, y0, x1, y1], text, glyphs, s, lean, paper: [pr, pg] = [165, 100], reach = 0 }
) {
  const k = (x, y) => (y * W + x) * ch
  const paper = (q) => d[q] > pr && d[q + 1] > pg && d[q + 2] < 150 && d[q] - d[q + 2] > 70
  // red strokes, and the near-black ones the tool laid over them
  const isInk = (q) =>
    !paper(q) &&
    ((d[q] > 80 && d[q] - d[q + 1] > 45) || (d[q] + d[q + 1] + d[q + 2] < 150 && d[q] >= d[q + 2]))
  // the paper's extent, row by row and column by column; marks are only wiped inside both
  const rows = {},
    cols = {}
  let sx = 0,
    sy = 0,
    n = 0
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++)
      if (paper(k(x, y))) {
        const r = (rows[y] ||= [x, x]),
          c = (cols[x] ||= [y, y])
        r[0] = Math.min(r[0], x)
        r[1] = Math.max(r[1], x)
        c[0] = Math.min(c[0], y)
        c[1] = Math.max(c[1], y)
        sx += x
        sy += y
        n++
      }
  // reach: a stroke that runs right across a narrow paper leaves its own row with no paper at
  // the ends, so the extent is also taken from the rows and columns that many pixels away
  const span = (m, v) => {
    let r = null
    for (let i = v - reach; i <= v + reach; i++)
      if (m[i]) r = r ? [Math.min(r[0], m[i][0]), Math.max(r[1], m[i][1])] : m[i]
    return r
  }
  const inside = (x, y) => {
    const r = span(rows, y),
      c = span(cols, x)
    return r && c && x > r[0] && x < r[1] && y > c[0] && y < c[1]
  }
  let todo = []
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) if (inside(x, y) && isInk(k(x, y))) todo.push([x, y])
  const done = new Set()
  for (let pass = 0; pass < 12 && todo.length; pass++) {
    const next = [],
      fill = []
    for (const [x, y] of todo) {
      const m = [0, 0, 0]
      let c = 0
      for (let j = -3; j <= 3; j++)
        for (let i = -3; i <= 3; i++) {
          const q = k(x + i, y + j)
          if (!paper(q) && !done.has(q)) continue
          m[0] += d[q]
          m[1] += d[q + 1]
          m[2] += d[q + 2]
          c++
        }
      if (c >= 4) fill.push([k(x, y), m.map((v) => Math.round(v / c))])
      else next.push([x, y])
    }
    for (const [q, m] of fill) {
      d[q] = m[0]
      d[q + 1] = m[1]
      d[q + 2] = m[2]
      done.add(q)
    }
    todo = next
  }
  // stamp the glyphs, stacked, centred on the paper, sampled nearest through the lean
  if (!text) return
  const gl = [...text].map((c) => glyphs[c])
  const gw = Math.max(...gl.map((g) => g.w)),
    gap = 2
  const th = gl.reduce((a, g) => a + g.h, 0) + gap * (gl.length - 1)
  const bit = new Uint8Array(gw * th)
  let oy = 0
  for (const g of gl) {
    for (const [x, y] of g.bits) bit[(oy + y) * gw + x + ((gw - g.w) >> 1)] = 1
    oy += g.h + gap
  }
  const cx = sx / n,
    cy = sy / n
  const a = (lean * Math.PI) / 180,
    ca = Math.cos(a),
    sa = Math.sin(a)
  const R = Math.ceil(Math.hypot(gw, th) * s)
  for (let y = Math.floor(cy - R); y <= cy + R; y++)
    for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const dx = x + 0.5 - cx,
        dy = y + 0.5 - cy
      const u = (dx * ca + dy * sa) / s + gw / 2,
        v = (-dx * sa + dy * ca) / s + th / 2
      const bx = Math.floor(u),
        by = Math.floor(v)
      if (bx < 0 || by < 0 || bx >= gw || by >= th || !bit[by * gw + bx]) continue
      const q = k(x, y)
      d[q] = 172
      d[q + 1] = 26
      d[q + 2] = 30
    }
}
