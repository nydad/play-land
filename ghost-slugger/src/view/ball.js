import * as g from '../core/gfx.js'
import { clamp, bodyH } from '../core/util.js'
import { SEAMS } from '../data/seams.js'
import { stakes } from '../sim/fork.js'
import { coin } from './coin.js'
import { upperLane, HUNT_TIME, coinEdge, COIN_TELL } from '../sim/fork.js'
import { FULL, RETURN, SWEET_AT, perfectRing, goldWindow, ready } from '../sim/ball.js'
import { ballOpen, thiefOpen } from '../sim/teach.js'
import { knows } from '../sim/words.js'

const INK = '#0d0a1d',
  WHITE = '#fff9df',
  GOLD = '#ffe566',
  MINT = '#72ffd5'
const PI = Math.PI
// The ball keeps the stitching on its cheeks even when charged. Each
// crown has its own silhouette and brows, visible on a dark floor.
const masks = {
  fire: [
    '......#........',
    '..#...c#....#..',
    '..c#.#gc#..#c..',
    '.#yc##ygy##cy#.',
    '.#wdcyyyyycdw#.',
    '#wrwdcwwwcdwrw#',
    '#wrrwwdwdwwrrw#',
  ],
  thunder: [
    '...#......#....',
    '..#y#....#y#...',
    '.#yy###.#yy#...',
    '#yyyyw##yyyyy#.',
    '.##ywwwydydww#.',
    '#wywwyyyydwwrw#',
    '#wrrwwwydwwrrw#',
  ],
  soul: [
    '....#.....#....',
    '...#c#...#c#...',
    '..#c#..#..#c#..',
    '.#cgcc#w#ccgc#.',
    '.#dcwwcccwwcd#.',
    '#wrdwwgcgwwdrw#',
    '#wrrwwwwwywrrw#',
  ],
  iron: [
    '....#######....',
    '...#gcccccd#...',
    '..#cccgygccc#..',
    '.#dddyyyydgdd#.',
    '.#gy#dgygd#yg#.',
    '#ddddd#c#ddddd#',
    '#wrrwwd#dwwrrw#',
  ],
  wind: [
    '..###....###...',
    '.#gcc#..#ccg#..',
    '...#cc##cc#....',
    '####cdwwdc####.',
    '.cgcccwwgcccgc.',
    '#wcddwcccwdccw#',
    '#wrrwccdcwwrrw#',
  ],
}
const cheeks = [
  '#srw##www##wrs#',
  '#srrw##w##wrrs#',
  '#dsrwwcwcwwrsd#',
  '.#srrwwgwwrrs#.',
  '.#dssr###rssd#.',
  '..#dsswwwssd#..',
  '...##ddddd##...',
  '.....#####.....',
]
function pattern(id) {
  const lines = []
  for (const [j, row] of [...masks[id], ...cheeks].entries()) {
    for (let i = 0; i < row.length;) {
      let n = i + 1
      while (row[n] === row[i]) n++
      if (row[i] !== '.') lines.push([i - 7, j - 7, n - i, row[i]])
      i = n
    }
  }
  const sc = SEAMS[id]
  const ink = {
    '#': INK,
    g: WHITE,
    y: GOLD,
    r: '#ca2e43',
    w: '#fffdf4',
    s: '#c3cae0',
    d: sc.dark,
    c: sc.color,
  }
  const bright = { ...ink, w: '#fffac0', s: GOLD }
  return (x, y, hot, zoom) => {
    const pen = hot ? bright : ink
    for (const [u, v, n, key] of lines) g.rect(x + u * zoom, y + v * zoom, n * zoom, zoom, pen[key])
  }
}
const styles = Object.fromEntries(Object.keys(masks).map((id) => [id, pattern(id)]))
export function spiritBall(x, y, id, hot = false, zoom = 1) {
  styles[id](x, y, hot, zoom)
}

function crown(x, y, k = 1) {
  for (const col of [INK, GOLD]) {
    const d = col === INK ? 1 : 0
    g.rect(x - 8 * k - d, y - 3 * k - d, 16 * k + d * 2, 4 * k + d * 2, col)
    for (let i = -1; i <= 1; i++) {
      const at = x + i * 6 * k,
        top = y - (i === 0 ? 9 : 7) * k
      g.rect(at - k - d, top - d, k * 2 + d * 2, y - top - 2 * k + d, col)
      g.rect(at - 2 * k - d, top + k - d, k * 4 + d * 2, 2 * k + 2 * d, col)
    }
  }
  g.rect(x - 6 * k, y - k, 12 * k, k, '#e57a23')
  g.rect(x - k, y - 3 * k, 2 * k, k * 2, '#fa4156')
  g.rect(x - k, y - 8 * k, 2 * k, k, WHITE)
}

// The mark at home plate is visible from the outward stroke. Use a
// diamond and not a circular warning like a falling hazard.
export function homePlate(w) {
  const a = w.belt?.orb
  if (!a || !['out', 'back'].includes(a.phase)) return
  const { x, y } = a.land
  const t = a.phase === 'back' ? Math.min(1, a.t / RETURN) : 0
  const hot = goldWindow(a),
    c = hot ? GOLD : MINT
  // the staged first serve draws the mark at nearly twice the size
  const big = a.staged ? 1.8 : 1
  const gap = (11 + 10 * (1 - t)) * big
  g.ellipse(x, y, 14 * big, 5 * big, 'rgba(14,11,33,0.7)')
  for (const s of [-1, 1]) {
    for (const h of [-1, 1]) {
      g.line(x + s * gap, y, x, y + h * gap * 0.43, INK, 3)
      g.line(x + s * gap, y, x, y + h * gap * 0.43, c, 1.5)
    }
    g.rect(x + s * (gap + 5) - 2, y - 1, 4, 2, c)
  }
  g.rect(x - 4, y - 2, 8, 3, WHITE)
  g.rect(x - 2, y + 1, 4, 2, c)
}

// The staged serve: a white ring closes on the ball and meets it on the JUST moment.
function approachRing(a, x, y, r) {
  const left = SWEET_AT - a.t
  if (left < -0.12 || left > 0.5) return
  const k = Math.max(0, left) / 0.5
  const R = r + 3 + 34 * k
  g.alpha(left < 0 ? 0.5 : 0.95)
  g.ring(x, y, R + 1, R + 1, INK, 3)
  g.ring(x, y, R, R, left <= 0.09 ? GOLD : WHITE, 1)
  g.alpha(1)
}

function tail(a, col, age, dx, dy, gold) {
  const x = a.x,
    y = a.y - a.z
  for (let i = 4; i >= 1; i--) {
    const size = gold ? 8 - i : 6 - i
    const k = i * (gold ? 8 : 5)
    g.alpha(0.76 - i * 0.13)
    g.ellipse(x - dx * k, y - dy * k + Math.sin(age * 45 + i) * 1.3, size + 2, size, col)
  }
  g.alpha(1)
  g.line(x - dx * 13, y - dy * 13, x, y, WHITE, gold ? 4 : 2)
}

function crownMark(w) {
  const h = w.belt.hunt
  if (!h?.target || h.target.gone || h.target.dead) return
  const mark = h.aim
  if (mark && mark.y >= w.floor[0] - 1 && mark.y <= w.floor[1] + 1) {
    const u = coinEdge(w, mark),
      v = mark.y
    const k = clamp((mark.fire - w.time) / COIN_TELL, 0, 1)
    for (let i = 0; i < 23; i++) {
      const dx = mark.dir * (12 + i * 16)
      g.rect(u + dx - 2, v - 1, 8, 2, INK)
      g.rect(u + dx - 1, v - 1, 6, 1, '#ff704d')
    }
    g.oval(u, v - 33, 10 + 9 * k, 10 + 9 * k, '#ff805d')
    coin(u, v - 33, 15, { world: true })
    for (const d of [-1, 1]) g.line(u + 12 * mark.dir, v - 33 + 5 * d, u + 18 * mark.dir, v - 33, GOLD, 2)
  }
  const e = h.target,
    x = e.x,
    y = Math.max(g.topOf(w, 47), e.y - e.z - bodyH(e) - 11)
  if (!w.onScreen(x)) return
  const pct = h.until == null ? 1 : clamp((h.until - w.time) / HUNT_TIME, 0, 1)
  const c = pct < 0.3 ? '#ff605b' : GOLD
  g.rect(x - 12, y + 2, 24, 4, INK)
  g.rect(x - 11, y + 3, pct * 22, 2, c)
  crown(x, y)
  if (Math.sin(w.time * 16) > 0.36) g.star(x + 9, y - 8, 4, 1, 4, 0, WHITE)
}

function currents(a, col) {
  const x = a.x,
    y = a.y - a.z
  const t = a.t * 18
  for (let i = 0; i < 2; i++) {
    const k = t + PI * i
    g.arc(x, y, 12 + Math.cos(k) * 2, k, k + 1.73, col, 1.4)
  }
}

export function drawPitch(w, hit = 'Z') {
  const b = w.belt,
    a = b.orb
  if (b.hunt) crownMark(w)
  if (!a) return
  for (const v of a.echoes) {
    if (v.t < 0) continue
    const c = SEAMS.soul.color
    tail(v, c, v.t, v.dir, 0, false)
    g.ellipse(v.x, v.y - v.z, 7, 7, INK)
    g.ellipse(v.x, v.y - v.z, 6, 6, c)
    for (const s of [-1, 1]) g.rect(v.x + s * 2 - 1, v.y - v.z - 2, 2, 3, INK)
    g.rect(v.x - 3, v.y - v.z - 4, 3, 2, WHITE)
  }
  if (a.phase === 'fade') return
  const x = a.x,
    y = a.y - a.z
  const back = a.phase === 'back',
    gold = a.phase === 'gold',
    hot = goldWindow(a)
  const dx = back ? clamp((a.land.x - a.from.x) / 112, -1, 1) : a.dir
  const dy = back ? -Math.cos(Math.min(1, a.t / RETURN) * PI) * 0.47 : (a.vy || 0) / 512
  const tint = a.banked ? MINT : hot || gold ? GOLD : a.color
  // If the floor mark is hidden behind a body, the short arrow
  // beside the batter still indicates which row the ball will cross.
  if (a.phase === 'out' || back) {
    const p = w.player,
      drift = a.land.y - p.y
    if (Math.abs(drift) > 18) {
      const u = p.x - 14 * a.dir,
        v = Math.max(g.topOf(w, 46), p.y - p.z - 49)
      g.text(drift < 0 ? '↑' : '↓', u, v, { f: 'l', align: 'center', c: hot ? GOLD : MINT, ol: INK })
    }
  }
  if (a.ember && !gold && !a.ember.gone) {
    const e = a.ember
    const spark = 2 + Math.sin(w.time * 27)
    g.star(e.x + 8, e.y - e.z - 28, spark + 4, spark + 1, 5, w.time * 6, '#e53815')
    g.star(e.x + 8, e.y - e.z - 28, spark + 2, spark, 5, w.time * 6, '#fff080')
  }
  // on the bat there is no tail yet: the freeze shows the barrel meeting it
  const onBat = gold && !a.banked && a.t < 0.03
  if (onBat) {
    g.ellipse(x, y, 11, 11, tint)
    spiritBall(x, y, w.run.stitches.first, true)
    return
  }
  if (!back || a.t < RETURN) tail(a, tint, w.time, dx, dy, gold)
  const thread = Object.keys(a.levels)
  // One ribbon per colour tracks the effects without a new HUD row.
  if (gold && a.bank) {
    g.star(x - 12 * dx, y - 6, 5, 2, 4, a.t * 8, WHITE)
    g.star(x - 19 * dx, y + 4, 4, 1, 4, a.t * 8, MINT)
  }
  if (!back) {
    for (const [i, id] of thread.entries()) {
      const n = (i - (thread.length - 1) * 0.5) * 3
      g.line(
        x - dx * (gold ? 33 : 18),
        y - dy * (gold ? 33 : 18) + n,
        x - dx * 4,
        y - dy * 4 + n * 0.64,
        SEAMS[id].color,
        gold ? 1.8 : 1
      )
    }
    if (a.levels.wind) currents(a, SEAMS.wind.color)
  }
  if (back) {
    const r = hot ? 11 + Math.abs(Math.sin((a.t - RETURN) * 9)) * 4 : 13
    g.oval(x, y, r + 1, r + 1, INK)
    g.oval(x, y, r, r, tint)
    if (a.staged) approachRing(a, x, y, r)
    if (hot) {
      const sweet = perfectRing(a.t)
      if (sweet) g.oval(x, y, r + 3, r + 3, WHITE)
      for (let i = 0; i < 4; i++)
        g.star(x + Math.cos(i * 1.57) * r, y + Math.sin(i * 1.57) * r, 3, 1, 4, 0, WHITE)
      // the key too, until the first one goes back; after that the strip and the gold ring say it
      if (!knows(w.run, 'returns', 1))
        g.text(
          hit,
          clamp(x, g.leftOf(w, 37), g.rightOf(w, 37)),
          Math.max(g.topOf(w, 38), y - (a.staged ? 41 : 29)),
          {
            f: a.staged ? 'l' : 'm',
            align: 'center',
            c: GOLD,
            ol: INK,
          }
        )
    }
  }
  g.ellipse(x, y, 9, 9, tint)
  spiritBall(x, y, w.run.stitches.first, hot || gold)
}

export function ballGauge(w) {
  const b = w.belt
  if (!w.run.stitches || !(b?.edition >= 7) || !ballOpen(w.run, w.stage)) return
  const x = 257,
    y = 23
  const color = SEAMS[w.run.stitches.first].color
  const a = b.orb
  const lit = goldWindow(a) || a?.phase === 'gold'
  const progress = !ready(w) ? 0 : (b.pulse ?? FULL)
  if (w.time - b.chargedAt < 0.3) g.ellipse(x, y, 6, 6, WHITE)
  g.ellipse(x, y, 5, 5, lit ? GOLD : color)
  g.ellipse(x, y, 4, 4, progress === FULL || a ? WHITE : INK)
  g.rect(x - 2, y - 2, 1, 4, '#e34347')
  g.rect(x + 1, y - 2, 1, 4, '#e34347')
  for (let n = 0; n < FULL; n++)
    g.rect(x + 6 + 3 * n, y - 2, 2, 5, lit ? GOLD : n < progress ? color : '#392f4f')
}

const kilo = (n) => (n % 1000 ? (n / 1000).toFixed(1) : n / 1000) + 'K'

// Two painted shop signs stand at the far side of the open stretch.
// Highlight the lane the sim will take, even after a stop or a roll.
export function signpost(w) {
  const fork = w.belt.fork
  const top = upperLane(w)
  // (in from the edge a phone's controls lie over)
  const base = fork.right ? Math.min(323, 334 - g.rim.r) : Math.max(10, g.rim.l + 4)
  const t = w.time - fork.since
  // Short coloured arrows on the two tracks, clear of the slugger.
  for (const up of [true, false]) {
    const selected = up === top
    const k = up ? fork.up : fork.down
    const seam = SEAMS[k],
      lv = (w.run.stitches.levels[k] || 0) + 1
    const y = up ? 148 : 215,
      ink = up ? '#492032' : '#123449'
    const outer = up ? '#e58450' : '#3dae9d',
      trim = up ? GOLD : MINT
    const x0 = base + (selected ? 0 : 5)
    const glow = selected ? WHITE : outer
    const glowing = selected && Math.floor(5 * t) % 2 === 0
    const len = 130 - (x0 - base)
    g.rect(x0 - 2, y - 2, len + 4, 39, INK)
    g.rect(x0 - 1, y - 1, len + 2, 36, glow)
    g.rect(x0, y, len, 34, ink)
    g.rect(x0, y, len, 2, outer)
    g.rect(x0, y + 32, len, 2, outer)
    g.rect(x0 + 2, y + 17, len - 4, 1, '#100e29')
    for (let j = 0; j < 12; j++) {
      g.rect(x0 + len + 1 + j, y - 1 + j, 2, 36 - j * 2, INK)
      g.rect(x0 + len + j, y + j, 1, 34 - j * 2, glow)
      if (j < 10) g.rect(x0 + len + j, y + j + 2, 1, 30 - j * 2, ink)
    }
    g.rect(x0 + 3, y + 3, 20, 28, '#110e24')
    g.rect(x0 + 3, y + 27, 20, 3, seam.color)
    spiritBall(x0 + 13, y + 14, k)
    g.text(up ? '↑' : '↓', x0 + 27, y + 3, { f: 'l', c: trim })
    g.text(seam.name + ' ' + seam.tag, x0 + 41, y + 4, { f: 'm', c: seam.color })
    g.text(lv === 3 ? '각성' : 'LV' + lv, x0 + len - 10, y + 5, {
      f: 's',
      align: 'right',
      c: lv === 3 ? GOLD : WHITE,
    })
    if (w.b.schools.has(k)) g.star(x0 + 19, y + 5, 4, 1, 4, 0, GOLD)
    if (up) crown(x0 + 35, y + 30, 0.79)
    else {
      g.rect(x0 + 30, y + 23, 10, 4, MINT)
      g.rect(x0 + 33, y + 20, 4, 10, MINT)
    }
    // What the door pays right now: the crown's level and points, or the rest stop's HP.
    const deal = stakes(w)[up ? 'up' : 'down'],
      plain = selected ? WHITE : '#c9b7d2'
    if (up) {
      const prize = deal.sp ? 'SP +1' : deal.crown === 3 ? '각성' : 'LV' + deal.crown
      g.text(prize, x0 + 45, y + 19, { f: 'm', c: plain })
      g.text('+' + kilo(deal.score), x0 + 51 + g.measure(prize, 'm'), y + 19, {
        f: 'm',
        c: selected ? GOLD : '#c7ad62',
      })
    } else g.text(deal.heal ? '+' + deal.heal + ' HP' : 'SP +1', x0 + 45, y + 19, { f: 'm', c: plain })
    if (selected) {
      for (let i = 0; i < 2; i++) {
        const u = x0 + len - 8 + i * 5
        g.line(u, y + 12, u + 5, y + 17, glowing ? WHITE : trim, 2)
        g.line(u, y + 22, u + 5, y + 17, glowing ? WHITE : trim, 2)
      }
    }
  }
  const xx = clamp(g.atX(w, w.player.x), 19, 461)
  const yy = clamp(g.atY(w, w.player.y) + 3, 64, 262)
  const c = top ? GOLD : MINT
  g.oval(xx, yy, 19, 5, INK)
  g.oval(xx, yy, 18, 4, c)
  g.text(top ? '↑' : '↓', xx + (xx > 435 ? -30 : 24), yy - 10, { f: 'l', c, ol: INK })
}

// Words for the ball only while it is new: the first three returns (sim/words.js).
// The fork, the thief and the crown use the words of the signs, HOW TO and the stage tally:
// CROWN, THIEF, REST.
export function ballCue(w, hit) {
  if (w.belt.fork) return thiefOpen(w.run) ? '↑ CROWN · THIEF  ↓ REST' : '↑ CROWN  ↓ REST'
  const thief = w.shots.find((s) => s.kind === 'yagwang' && s.trail && !s.gone)
  if (thief)
    return thief.reflect ? 'THIEF  ·  ' + hit : thief.trail.n ? 'THIEF  ·  MOVE ←→' : 'THIEF  ·  MOVE ↑↓'
  // running off with a level or an SP stock: bat it before it is off the screen (sim/yagwang.js).
  // The red STOLEN pop and receipt say the loss; the strip says what it carries and the key, in
  // the words of the swoop before it.
  const loot = w.shots.find((s) => s.kind === 'yagwang' && s.loot && !s.gone)?.loot
  if (loot) {
    const lv = loot.id && w.run.stitches?.levels?.[loot.id]
    const what = loot.id ? SEAMS[loot.id].name + (lv ? ' LV' + (lv + 1) : '') : 'SP'
    return 'THIEF  ·  ' + what + '  ·  ' + hit
  }
  const hunt = w.belt.hunt
  if (hunt?.until) {
    const incoming = hunt.aim || w.shots.some((s) => s.kind === 'yeop' && s.owner === 'e' && !s.gone)
    const time = Math.max(1, Math.ceil(hunt.until - w.time)) + 's'
    return 'CROWN  ' + time + (incoming ? '  ·  ' + hit + ' ON COIN' : '')
  }
  const a = w.belt.orb
  // (or six serves of it: the ◆ and the gold ring go on saying it)
  const fresh = !knows(w.run, 'returns') && (w.run.tally.serves || 0) <= 6
  if (a && (a.phase === 'out' || a.phase === 'back') && fresh) return 'STAND ON ◆  ·  ' + hit + ' ON GOLD'
  // the result stays: it is a score call, not an instruction
  if (a?.phase === 'gold' && a.precise) return a.bank ? 'JUST HIT  ·  WALL BANK' : 'JUST HIT'
}
