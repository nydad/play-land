// The baked art itself: faults that came out of the bakes once and are easy to bring back.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { CHARACTERS } from '../src/data/characters.js'
import { PALETTES, dye } from '../src/data/palettes.js'
import { toBank } from '../scripts/bank.mjs'

const GEN = process.env.GEN_DIR || fileURLToPath(new URL('../assets/gen/', import.meta.url))
const read = async (name) => {
  const { data, info } = await sharp(GEN + name + '.png')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return { w: info.width, h: info.height, d: data }
}
const atlas = await read('sprites')
const frames = JSON.parse(readFileSync(GEN + 'sprites.json'))
const frame = (key) => {
  const [X, Y, w, h, , , dens = 1] = frames[key]
  const at = (x, y) => {
    const k = ((Y + y) * atlas.w + X + x) * 4
    return x < 0 || y < 0 || x >= w || y >= h || !atlas.d[k + 3] ? null : [...atlas.d.subarray(k, k + 3)]
  }
  return { w, h, dens, at }
}
const keys = (sheet) => Array.from({ length: 16 }, (_, i) => sheet + ':' + i)

test('no battle flag is a red disc on a white field', () => {
  for (const key of ['tale:4', 'tale:5', 'tale:6', 'tale:7']) {
    const f = frame(key)
    let white = 0,
      red = 0
    // the cloth, clear of the pole, the ribbons and the hem
    for (let y = Math.round(f.h * 0.3); y < f.h * 0.64; y++)
      for (let x = Math.round(f.w * 0.45); x < f.w * 0.82; x++) {
        const [r, g, b] = f.at(x, y) || [0, 0, 0]
        if (Math.min(r, g, b) > 190) white++
        if (r > 150 && Math.max(g, b) < 70) red++
      }
    if (process.env.PRINT) console.log(key, white, red)
    else assert.ok(!(white > 60 && red > 40), key + ': ' + white + ' white, ' + red + ' red')
  }
})

// STAGE 6's three soldiers wore the same red plume, two of them over red cloth, on a red street
// (scripts/livery.mjs). Each has one colour now, in every frame, and of the three only LANCER's plume is red.
test('SENTRY is green, GOLD GUARD gold and LANCER steel, whatever they are doing', () => {
  const row = (sheet, r) =>
    [0, 1, 2, 3].flatMap((i) => [sheet + ':' + (r * 4 + i), sheet + '_hit:' + (r * 4 + i)])
  // the part of a drawing, line work left out, that is each colour
  const mix = (key) => {
    const f = frame(key),
      n = { green: 0, gold: 0, red: 0, steel: 0, blue: 0, noise: 0, all: 0 }
    for (let y = 0; y < f.h; y++)
      for (let x = 0; x < f.w; x++) {
        const [r, g, b] = f.at(x, y) || [0, 0, 0],
          hi = Math.max(r, g, b),
          lo = Math.min(r, g, b)
        if (hi < 56) continue
        n.all++
        if (g === hi && g - r > 24 && g - b > 24) n.green++
        else if (r === hi && g > b + 28 && g > r * 0.5) n.gold++
        else if (r === hi && r - g > 60 && g < b + 28 && g < r * 0.45) n.red++
        else if (hi - lo < 44 && hi > 96) n.steel++
        if (b === hi && b - Math.max(r, g) > 28) n.blue++
        // a pixel unlike all four round it
        const far = [f.at(x - 1, y), f.at(x + 1, y), f.at(x, y - 1), f.at(x, y + 1)].every(
          (q) => !q || Math.hypot(q[0] - r, q[1] - g, q[2] - b) > 60
        )
        if (far && g === hi && g - r > 24) n.noise++
      }
    for (const k in n) if (k !== 'all') n[k] /= n.all
    return n
  }
  const rules = [
    // one clean ramp of green, not a camouflage of four
    ['gut', 0, (n) => n.green > 0.2 && n.red < 0.02 && n.noise < 0.035],
    // the taegeuk on his shield is all the red and blue he has (doubled up, he turns it away)
    [
      'sunra',
      1,
      (n, key) => n.gold > 0.4 && n.red < 0.06 && (key === 'sunra_hit:5' || (n.blue > 0.005 && n.red > 0.01)),
    ],
    // plume and tassel are red, not the tassel alone. The cloth stays blue from one step to the next,
    // and flat on his back he shows less of it
    [
      'vanguard',
      0,
      (n, key) =>
        n.steel > 0.24 &&
        n.red > 0.05 &&
        n.green < 0.03 &&
        n.blue > (key === 'vanguard_hit:3' ? 0.05 : 0.145),
    ],
  ]
  for (const [sheet, r, rule] of rules)
    for (const key of row(sheet, r)) {
      const n = mix(key)
      if (process.env.PRINT)
        console.log(
          key,
          JSON.stringify(n, (_, v) => (v < 1 ? +v.toFixed(3) : v))
        )
      else assert.ok(rule(n, key), key + ' ' + JSON.stringify(n))
    }
  // SENTRY's boots are pale, or his feet are lost on a dark floor, and his hat has no chip of the
  // plume's green in its crown
  for (const [key, x0, y0, x1, y1] of [
    ['gut:0', 53, 11, 61, 19],
    ['gut:1', 55, 10, 63, 17],
    ['gut:2', 0, 0, 0, 0],
    ['gut:3', 64, 12, 71, 20],
  ]) {
    const f = frame(key)
    let pale = 0,
      foot = 0
    for (let y = f.h - 14; y < f.h; y++)
      for (let x = 0; x < f.w; x++) {
        const [r, g, b] = f.at(x, y) || [0, 0, 0]
        if (Math.max(r, g, b) < 56) continue
        foot++
        if (r >= g && g >= b - 8 && r > 110) pale++
      }
    if (process.env.PRINT) console.log(key, 'pale', (pale / foot).toFixed(2))
    else assert.ok(pale / foot > 0.6, key + ': pale boots ' + pale + ' of ' + foot)
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const [r, g, b] = f.at(x, y) || [0, 0, 0]
        assert.ok(g - r <= 24 || g - b <= 24, key + ': green in the hat at ' + x + ',' + y)
      }
  }
})

test('nobody is cut in half walking up or down the street', () => {
  // a cut shows as a row whose two edges both jump sideways from the row above it
  for (const key of [...keys('climb'), ...keys('climb2')]) {
    const f = frame(key)
    const legs = (y) => {
      let l = -1,
        r = -1
      for (let x = 0; x < f.w; x++)
        if (f.at(x, y)) {
          if (l < 0) l = x
          r = x
        }
      return [l, r]
    }
    let differ = 0
    for (let y = Math.round(f.h * 0.6); y < f.h * 0.66; y++) {
      const [a, b] = [legs(y - 1), legs(y)]
      let n = 0
      for (let x = Math.min(a[0], b[0]); x <= Math.max(a[1], b[1]); x++) {
        const [p, q] = [f.at(x, y - 1), f.at(x, y)]
        if (!p !== !q || (p && q && Math.max(...p.map((v, i) => Math.abs(v - q[i]))) > 60)) n++
      }
      differ = Math.max(differ, n / (Math.max(a[1], b[1]) - Math.min(a[0], b[0]) + 1))
    }
    if (process.env.PRINT) console.log(key, differ.toFixed(2))
    else assert.ok(differ < 0.46, key + ' breaks at one row: ' + differ.toFixed(2))
  }
})

test('the vanguard are cut out clean of their grey backdrop', () => {
  for (const key of keys('vanguard')) {
    const f = frame(key)
    // pale grey just inside the ink line
    let n = 0
    for (let y = 1; y < f.h - 1; y++)
      for (let x = 1; x < f.w - 1; x++) {
        const c = f.at(x, y)
        if (!c || Math.max(...c) - Math.min(...c) > 24) continue
        const L = (c[0] + c[1] + c[2]) / 3
        if (L < 110 || L > 200) continue
        const edge = [
          [x - 2, y],
          [x + 2, y],
          [x, y - 2],
          [x, y + 2],
        ].some(([i, j]) => !f.at(i, j))
        if (edge) n++
      }
    if (process.env.PRINT) console.log(key, n)
    else assert.ok(n < 30, key + ' has ' + n + ' grey pixels round it')
  }
})

test('one repainted frame leaves the rest of the atlas alone: every colour is in the fixed bank', () => {
  const d = Buffer.from(atlas.d)
  toBank({ d })
  assert.ok(d.equals(atlas.d))
})

test('all four endings are one set: full width, small palettes, dyed whole', async () => {
  for (const [char, c] of Object.entries(CHARACTERS))
    for (const name of [c.finish, c.dawn]) {
      const im = await read('kx_' + name),
        jk = await read('kx_' + name + '_jk')
      assert.equal(im.w, 480, name + ' fills the screen')
      assert.ok(im.h >= 210, name + ' fills the letterbox')
      assert.deepEqual([jk.w, jk.h], [im.w, im.h])
      const colours = new Set()
      for (let k = 0; k < im.d.length; k += 4) colours.add(im.d.readUInt32LE(k))
      assert.ok(colours.size <= 48, name + ' has ' + colours.size + ' colours')
      // no pixel of the layer may keep the colour it was drawn in, or the jacket comes out patched
      const P = PALETTES[char],
        e = Buffer.from(jk.d)
      dye(e, jk.w, jk.h, { ...P.swaps[0], band: P.band })
      let n = 0,
        left = 0
      for (let k = 0; k < e.length; k += 4) {
        if (!jk.d[k + 3]) continue
        n++
        if (e.readUInt32LE(k) === jk.d.readUInt32LE(k)) left++
      }
      assert.ok(n > 900, name + ' has a jacket to dye')
      assert.ok(left <= n * 0.01, name + ': ' + left + ' of ' + n + ' pixels keep the old colour')
    }
})

test('the food stall stands as tall as the fighter defending it', () => {
  const tall = (key) => frame(key).h / frame(key).dens
  assert.ok(tall('prop:4') > tall('hero:0') * 0.85, tall('prop:4') + ' against ' + tall('hero:0'))
})
