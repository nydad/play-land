// Score treasures, drawn as pixels at their own size (screen pixels, bottom centre at sx, sy):
// the gold toad with a coin in its mouth, and the five baseball cards (#1-#5, one team colour each).
import * as g from '../core/gfx.js'

const INK = '#05040e'
const TOAD = [
  '..xx......xx..',
  '.xwkx....xkwx.',
  '.xGGxxxxxxGGx.',
  'xGLLGGGGGGGGGx',
  'xGLGGGGGGGGDGx',
  'xGGxxxxxxxxGGx',
  'xGGxCCxxCCxGGx',
  '.xGGxxxxxxGGx.',
  'xGLGGGGGGGGDGx',
  'xGGDGGDDGGDDGx',
  '.xxx.xxxx.xxx.',
]
const TPAL = { x: INK, k: INK, w: '#fff6e0', G: '#ffcf3f', L: '#fff0a0', D: '#c88a1c', C: '#e6ae38' }

export const CARD_COLORS = ['#ff4a5a', '#4fb4ff', '#7dff9a', '#ffcf3f', '#c47bff']
const CARD = [
  'xxxxxxxxx',
  'xwwwwwwwx',
  'xwcccccwx',
  'xwccfccwx',
  'xwcfffcwx',
  'xwccfccwx',
  'xwcbbbcwx',
  'xwbbbbbwx',
  'xwcbcbcwx',
  'xwwwwwwwx',
  'xwnnnnnwx',
  'xxxxxxxxx',
]

function paint(rows, pal, sx, sy) {
  const w0 = rows[0].length,
    h0 = rows.length
  const ox = Math.round(sx - (w0 >> 1)),
    oy = Math.round(sy - h0)
  for (let j = 0; j < h0; j++)
    for (let i = 0; i < w0; i++) {
      const c = rows[j][i]
      if (c !== '.' && pal[c]) g.rect(ox + i, oy + j, 1, 1, pal[c])
    }
}

export function toad(sx, sy, o = {}) {
  paint(TOAD, TPAL, sx, sy)
  // a glint that runs across the back now and then
  if (o.t != null && Math.floor(o.t * 3) % 4 === 0)
    g.rect(Math.round(sx) - 3, Math.round(sy) - 8, 1, 1, '#ffffff')
}
export function card(sx, sy, n, o = {}) {
  const c = CARD_COLORS[n] || CARD_COLORS[0]
  paint(CARD, { x: INK, w: '#fff6e0', c: '#2a2048', f: '#f0c8a0', b: c, n: c }, sx, sy)
  if (o.t != null && Math.floor(o.t * 4 + n) % 5 === 0)
    g.rect(Math.round(sx) + 2, Math.round(sy) - 10, 1, 1, '#ffffff')
}
// the HUD's set tracker: five small cards, lit for the ones this credit holds
export function cardRow(x, y, have) {
  for (let i = 0; i < 5; i++) {
    const cx = x + i * 7
    g.rect(cx, y, 6, 8, INK)
    g.rect(cx + 1, y + 1, 4, 6, have[i] ? CARD_COLORS[i] : '#241a44')
    if (have[i]) g.rect(cx + 1, y + 1, 4, 1, '#fff6e0')
  }
}
