// Bitmap fonts from Galmuri BDF, holding only the glyphs the game's source uses.
// Run by `npm run build` (the glyph set follows the text in src/) and by the art script.
import sharp from 'sharp'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'assets/gen/')
const save = (img, file) =>
  sharp(img.d, { raw: { width: img.w, height: img.h, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(file)
// ---------- bitmap fonts from Galmuri BDF ----------
const used = new Set()
for (let c = 32; c < 127; c++) used.add(String.fromCharCode(c))
for (const c of '·★☆♥♡←→↑↓…×%「」『』‘’“”○●◆◇■□▲▼▶◀♪·—–') used.add(c)
const walk = async (dir) => {
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) await walk(p)
    else if (/\.(js|mjs)$/.test(e.name))
      for (const ch of await fs.readFile(p, 'utf8')) if (ch.charCodeAt(0) > 126) used.add(ch)
  }
}
await walk(path.join(ROOT, 'src'))
const fonts = { s: 'Galmuri7', m: 'Galmuri9', l: 'Galmuri11-Bold', xl: 'Galmuri14' }
// the bold face lacks some glyphs (the hanja school emblems 火雷魂鐵風); it borrows them from
// the regular face of the same size and metrics
const fallback = { l: 'Galmuri11' }
// xl is the arcade heading face (STAGE n, PRESS START, screen titles, big numbers). Galmuri14 has
// 1 px strokes and reads lighter than the bold body text under it, so every glyph is stamped
// four times (x, x+1, y, y+1): 2 px strokes both ways, one more pixel of advance
const emboldened = { xl: true }
const readBdf = async (file) => {
  const bdf = await fs.readFile(path.join(ROOT, 'node_modules/galmuri/dist/', file + '.bdf'), 'utf8')
  const glyphs = []
  for (const m of bdf.matchAll(
    /ENCODING (\d+)[\s\S]*?DWIDTH (-?\d+)[\s\S]*?BBX (-?\d+) (-?\d+) (-?\d+) (-?\d+)\s+BITMAP\s+([\s\S]*?)ENDCHAR/g
  )) {
    const ch = String.fromCodePoint(+m[1])
    if (!used.has(ch)) continue
    const [adv, bw, bh, bx, by] = [+m[2], +m[3], +m[4], +m[5], +m[6]]
    const rows = m[7].trim().split(/\s+/).filter(Boolean)
    glyphs.push({ ch, adv, bw, bh, bx, by, rows })
  }
  return {
    ascent: +bdf.match(/FONT_ASCENT (\d+)/)[1],
    descent: +bdf.match(/FONT_DESCENT (\d+)/)[1],
    glyphs,
  }
}
const fontMeta = {}
for (const [id, file] of Object.entries(fonts)) {
  const { ascent, descent, glyphs } = await readBdf(file)
  if (fallback[id]) {
    const have = new Set(glyphs.map((g) => g.ch))
    for (const g of (await readBdf(fallback[id])).glyphs) if (!have.has(g.ch)) glyphs.push(g)
  }
  if (emboldened[id])
    for (const g of glyphs) {
      if (!g.bw) continue
      g.bold = true
      g.bw++
      g.bh++
      g.adv++
    }
  const lineH = ascent + descent
  const GW = 512
  let gx = 0,
    gy = 0
  const cell = lineH + 4
  for (const g of glyphs) {
    if (gx + g.bw + 1 > GW) {
      gx = 0
      gy += cell
    }
    g.x = gx
    g.y = gy
    gx += Math.max(1, g.bw) + 1
  }
  const GH = gy + cell
  const img = { w: GW, h: GH, d: Buffer.alloc(GW * GH * 4) }
  const map = {}
  for (const g of glyphs) {
    const bitsOf = g.rows.map((hex) => [parseInt(hex, 16), hex.length * 4])
    const on = (r, c) => {
      if (r < 0 || r >= bitsOf.length || c < 0) return false
      const [bits, n] = bitsOf[r]
      return c < n && bits & (1 << (n - 1 - c))
    }
    for (let r = 0; r < g.bh; r++)
      for (let c = 0; c < g.bw; c++)
        if (on(r, c) || (g.bold && (on(r, c - 1) || on(r - 1, c) || on(r - 1, c - 1)))) {
          const k = ((g.y + r) * GW + g.x + c) * 4
          img.d[k] = img.d[k + 1] = img.d[k + 2] = img.d[k + 3] = 255
        }
    // x, y, w, h, xoff, yoff(from top of line), advance
    // a bold glyph grew one row at the bottom: its top stays where the face put it
    map[g.ch] = [g.x, g.y, g.bw, g.bh, g.bx, ascent - g.by - g.bh + (g.bold ? 1 : 0), g.adv]
  }
  await save(img, OUT + 'font_' + id + '.png')
  fontMeta[id] = { lineH, ascent, map }
  if (process.env.VERBOSE) console.log('font', id, file, glyphs.length + ' glyphs', GW + 'x' + GH)
}
for (const id of Object.keys(fonts)) {
  const missing = [...used].filter((ch) => ch.charCodeAt(0) > 126 && !fontMeta[id].map[ch])
  if (missing.length) console.log('font ' + id + ' lacks: ' + missing.join(''))
}
await fs.writeFile(OUT + 'fonts.json', JSON.stringify(fontMeta))
