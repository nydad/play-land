// An upside-down embroidered shoe, brass studs, lantern eyes and
// ragged sleeves. Its leading hand reaches forward during the dive.
import * as g from '../core/gfx.js'
import { shoeArea } from '../sim/yagwang.js'
import { SEAMS } from '../data/seams.js'
import { spiritBall } from './ball.js'
const ink = '#100e25',
  hot = '#ff5334',
  light = '#fff2cf',
  jade = '#62ffe2'
const pen = {
  '#': ink,
  w: light,
  c: '#ccfff7',
  m: jade,
  t: '#22bdc2',
  b: '#28467b',
  i: '#1f2158',
  y: '#ffdf56',
  o: '#ef7a2e',
  r: '#ec3750',
  a: '#a5194c',
  p: '#ff9f77',
}
const face = [
  '..##.........................',
  '.#yw##.......................',
  '.#opyw####..........######...',
  '..#ppyyyww##########yyywwy#..',
  '..#rppprryyyyyyyyyyyyyroo#...',
  '...#rprrairrrrrrrrrrraao#....',
  '...#araayiiyrpyrrypraaao#....',
  '....#oarryrwayryrpyraao#.....',
  '.....#oyooooooyyyyyyyo#......',
  '....##bcmyyyyyooooooiib#.....',
  '...#bmmttbiiiiiiiiibttmb#....',
  '..#cmttbmccmmmmmmmccmttm#....',
  '..#mcmbmwwwwwwwwwwwwcmtmb#...',
  '.#mmtiibmwwwwwwwwwwcbbbmmb#..',
  '#bmcbi###btccwwccb###ibttmb#.',
  '#tmtb#yyy###mwwb##yyy#bttmt#.',
  '.#tbb#woow##mcc#y#oww#bitmt#.',
  '.#tbi#ywyo#bmcmb#oyyo#bimm#..',
  '..#tbm####tccmcmtt##bmtbt#...',
  '..#btmppcmccmttmcccppmtib#...',
  '...#btmctbbcccccttbmmmbb#....',
  '....#tbm#ww#####ww#cmtb#.....',
  '....#itmbwc#aar#cw#mtb#......',
  '.....#ibtmb#rpr#btmbib#......',
  '......#ibmt#rpr#mtbti#.......',
  '.....#mtbbm#ara#bbtmtb#......',
  '....#itmtbii###ibttmtit#.....',
  '....#biiitmtbbmtmbiibtb#.....',
  '....#i#ibibttmtbbib#ibb#.....',
  '...#b#.##biiibibi#i#.##......',
  '...##....##i##bi#.##.........',
  '...........#..##.............',
]
const hand = [
  '........##...',
  '.....###wc#..',
  '..###ccmm#...',
  '.#wwccmb##...',
  '#cmmtbmcc##..',
  '.##btbccmmm#.',
  '#wwmbmcmtbb#.',
  '.##bmmtbb##..',
  '#wwmbbb##....',
  '.#######.....',
]
function rows(bitmap, cx, cy) {
  const spans = []
  for (const [j, row] of bitmap.entries()) {
    for (let i = 0; i < row.length;) {
      let h = i + 1
      while (row[h] === row[i]) h++
      if (row[i] !== '.') spans.push([i - cx, j - cy, h - i, pen[row[i]]])
      i = h
    }
  }
  return (x, y, dir, lean, wave) => {
    for (const [u, v, n, c] of spans) {
      const x0 = (dir === 1 ? u : 1 - u - n) + Math.round(v * lean + (v > 6 ? (v - 6) * wave : 0))
      g.rect(x + x0, y + v, n, 1, c)
    }
  }
}
const head = rows(face, 14, 16),
  palm = rows(hand, 6, 5)
export function printMark(w, s) {
  const m = s.trail
  if (!m) return
  const x = m.x,
    y = m.y,
    { dx: FOOT_X, dy: FOOT_Y } = shoeArea(m)
  const color = s.reflect ? light : hot
  // The outline is the full danger area even as the inner line closes.
  g.rect(x - FOOT_X, y - FOOT_Y, FOOT_X * 2, FOOT_Y * 2, 'rgba(171,12,48,.29)')
  for (const h of [-1, 1]) {
    g.line(x - FOOT_X, y + h * FOOT_Y, x + FOOT_X, y + h * FOOT_Y, ink, 3)
    g.line(x - FOOT_X, y + h * FOOT_Y, x + FOOT_X, y + h * FOOT_Y, color, 1)
    g.line(x + h * FOOT_X, y - FOOT_Y, x + h * FOOT_X, y + FOOT_Y, hot, 1)
    const dx = x + h * 9
    const dy = y + h * 2
    g.ellipse(dx, dy - 2, 6, 3, hot)
    g.ellipse(dx - h * 2, dy + 3, 4, 2, color)
    for (let i = 0; i < 3; i++) g.rect(dx - 3 + (i - 1) * h * 4, dy - 7, 3, 2, color)
  }
}
// Keep the four corners and the timing cue visible even in a packed crowd.
// Markers close on the axis that is easiest to escape.
function brackets(m, color) {
  const { x, y } = m,
    { dx, dy } = shoeArea(m)
  const k = (m.n ? dy : dx) * (1 - m.t / m.life)
  for (const u of [-1, 1])
    for (const v of [-1, 1]) {
      const a = x + u * dx,
        b = y + v * dy
      g.line(a, b, a - u * 7, b, ink, 4)
      g.line(a, b, a, b - v * 6, ink, 4)
      g.line(a, b, a - u * 7, b, color, 2)
      g.line(a, b, a, b - v * 6, color, 2)
      if (m.n) g.rect(a - (u > 0 ? 4 : 0), y + v * k - 1, 4, 2, light)
      else g.rect(x + u * k - 1, b - (v > 0 ? 4 : 0), 2, 4, light)
    }
}
export function drawThief(w, s) {
  const x = Math.round(s.x),
    y = Math.round(s.y - s.z),
    m = s.trail
  if (m) brackets(m, s.reflect ? light : hot)
  const p = w.player
  const overlaps = Math.abs(p.x - x) < 24 && Math.abs(p.y - p.z - 37 - y) < 24
  if (overlaps) g.alpha(0.7)
  const dir = m?.dir || Math.sign(s.vx) || -1
  const stretch = m ? Math.max(0, 1 - (m.life - m.t) / 0.42) : 1
  const wave = Math.sin(w.time * 19)
  // A thief running off with loot trails the loot's colour, never the batted orange.
  const loot = s.loot && (SEAMS[s.loot.id]?.color || SP_CYAN)
  for (let i = 1; i < 5; i++) {
    const r = 9 - 2 * i
    g.ellipse(
      x - i * dir * (m ? 3 : 10),
      y - 2 + (m ? -7 * i : i * wave),
      r,
      r,
      m ? '#237a97' : loot || '#f68b4e'
    )
    g.ellipse(x - i * dir * (m ? 3 : 10), y - 3 + (m ? -7 * i : i * wave), r / 2, r / 2, m ? jade : light)
  }
  const lean = stretch * 0.18 * dir
  const ox = Math.round(10 * stretch)
  const arm = 6 + Math.round(wave * 3)
  palm(x - dir * 15, y + arm + 1, -dir, 0, 0)
  head(x, y, -dir, lean, wave * 0.3)
  palm(x + dir * (15 + ox), y + 15 - arm, -dir, lean, 0)
  if (overlaps) g.alpha(1)
  if (loot) carry(w, s, x, y)
  else if (!m) g.star(x + dir * 14, y - 8, 7, 2, 5, w.time * 13, '#ffdf56')
  if (m && s.reflect) g.star(x + dir * (18 + ox), y + 13 - arm, 6, 2, 4, 0, light)
}
// The stolen level rides over its head as the ball it came from; a stolen
// SP stock as a cyan orb. Gone the moment it is batted back.
const SP_CYAN = '#5ef0ff'
function carry(w, s, x, y) {
  const by = y - 25 + Math.round(Math.sin(w.time * 9) * 2)
  const r = 10 + (Math.floor(w.time * 8) % 2)
  g.ring(x, by, r + 1, r + 1, ink, 2)
  g.ring(x, by, r, r, SEAMS[s.loot.id]?.color || SP_CYAN)
  if (s.loot.id) return spiritBall(x, by, s.loot.id)
  g.oval(x, by, 7, 7, ink)
  g.oval(x, by, 6, 6, SP_CYAN)
  g.oval(x - 2, by - 2, 2, 2, light)
}
