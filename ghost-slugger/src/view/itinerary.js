import * as g from '../core/gfx.js'
import { W, clamp, commas } from '../core/util.js'
import { routeMap } from './wayfinding.js'
import { talisman } from './ui.js'
import { coin } from './coin.js'
import { cardRow } from './treasure.js'
import { charmById, SCHOOLS, SLOTS } from '../data/charms.js'

const INK = '#0b0818',
  PALE = '#fff8d2',
  AQUA = '#6ef4ef',
  GOLD = '#ffd25c',
  RED = '#ff5264',
  MUTED = '#8374a0'

// Pause shows the district in world coordinates, before it is
// straightened into a single progress bar. Don't add a map screen.
export function drawItinerary(w, touch) {
  const base = touch ? 237 : 204
  drawKit(w.run, base - 21)
  const hb = touch ? 33 : 49
  const top = base + (touch ? 22 : 31),
    span = touch ? 5 : 10
  const { points, cur, marker, across } = routeMap(w, top, span)
  const { x: atX, y: atY } = marker
  const begin = points[0].y,
    y = points.at(-1).y
  g.rect(8, base, W - 16, hb, 'rgba(9,6,25,.94)')
  g.rect(8, base, W - 16, 1, '#45395e')
  for (const r of w.blocks) {
    const q = r.pass
    if (!q || q.first !== r.index) continue
    const label = (q.dir < 0 ? '↑ ' : '↓ ') + q.title
    const font = touch ? 's' : 'm'
    const hw = g.measure(label, font) / 2 + 14
    const tx = clamp(across(r.at), hw, W - hw)
    g.text(label, tx, base + (touch ? 1 : 3), {
      f: font,
      c: w.room.pass?.first === q.first ? GOLD : cur >= r.travel ? AQUA : PALE,
      align: 'center',
    })
  }
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i]
    g.line(a.x - 1, a.y - 1, b.x - 1, b.y - 1, b.dist <= cur ? AQUA : MUTED, 3)
  }
  for (const r of w.blocks) {
    if (!r.pass || r.index !== r.pass.first) continue
    const here = points.find((p) => p.dist === r.travel)
    if (!here) continue
    g.rect(here.x - 2, here.y - 2, 5, 5, INK)
    g.rect(here.x - 1, here.y - 1, 3, 3, GOLD)
  }
  g.rect(34, begin - 3, 7, 7, AQUA)
  g.rect(36, begin - 1, 3, 3, INK)
  g.text('BOSS', 433, y - (touch ? 4 : 6), { f: touch ? 's' : 'm', c: RED })
  g.rect(423, y - 3, 7, 7, RED)
  // Pixel baseball at the real camera position.
  g.rect(atX - 6, atY - 3, 13, 7, INK)
  g.rect(atX - 3, atY - 6, 7, 13, INK)
  for (let i = -4; i <= 4; i++) {
    const r = Math.round(Math.sqrt(18 - i * i))
    g.rect(atX - r, atY + i, 2 * r + 1, 1, PALE)
    if (i % 2 === 0)
      for (const s of [-1, 1]) g.rect(atX + s * Math.min(r, 2 + Math.abs(i) / 4), atY + i, 1, 1, RED)
  }
}

// The kit the fight HUD no longer carries, in a row over the map (clear of the PAUSE menu in the
// middle): the coins against what the next first aid costs and the SCORE the next one-up comes at
// on the left, the four charm slots and the cards on the right.
function drawKit(run, y) {
  const own = String(run.coins),
    fee = '/' + run.toll,
    up = 'NEXT 1UP ' + commas(run.oneUpAt)
  const mid = 20 + g.measure(own, 's'),
    end = mid + g.measure(fee, 's') + 8
  g.rect(4, y - 1, end + g.measure(up, 's') - 2, 19, 'rgba(9,6,25,.94)')
  coin(12, y + 9, 9)
  g.text(own, 20, y + 4, { f: 's', c: GOLD })
  g.text(fee, mid, y + 4, { f: 's', c: PALE })
  g.text(up, end, y + 4, { f: 's', c: PALE })
  const cards = run.cards || []
  const count = cards.filter(Boolean).length
  const width = 4 * 13 + (count ? 8 + 37 + g.measure(count + '/5', 's') : 0)
  let x = W - 8 - width
  g.rect(x - 4, y - 1, width + 8, 19, 'rgba(9,6,25,.94)')
  for (const slot of Object.keys(SLOTS)) {
    const c = run.charms.find((c) => charmById[c.id].slot === slot)
    if (c)
      talisman(x + 1, y + 1, SCHOOLS[charmById[c.id].school], {
        w: 11,
        h: 15,
        f: 'm',
        band: 2,
        fold: 1,
        frame: false,
      })
    else {
      g.rect(x, y, 13, 17, INK)
      g.rect(x + 5, y + 7, 2, 2, '#4a4078')
    }
    x += 13
  }
  if (count) {
    cardRow(x + 8, y + 4, cards)
    g.text(count + '/5', x + 45, y + 4, { f: 's', c: PALE })
  }
}
