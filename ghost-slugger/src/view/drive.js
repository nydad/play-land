// Spirit attacks use the same absolute positions as the bat and the shots
// they return, even while the camera follows a new group down the street.
import * as g from '../core/gfx.js'
import { CHARACTERS } from '../data/characters.js'
import { W, H, clamp, ZOOM } from '../core/util.js'

import { castSilk, rush } from './troupe.js'
import { knows } from '../sim/words.js'
import { wouldCatch, READ_C } from '../sim/duel.js'
const VIOLET = '#e4a5ff'
const INK = '#10091f'
export function driveActor(d) {
  if (d.kind === 'ribbon') return castSilk(d)
  if (d.kind === 'ram') return rush(d)
  if (d.kind === 'comet') {
    const { x, y, dir } = d,
      cy = y - 35
    // A meteor with a clear white stitched core. Stagger the tongues
    // of flame so their tips travel in the opposite direction.
    g.oval(x, y - 1, 11, 3, 'rgba(45,12,54,0.65)')
    g.alpha(0.7)
    for (let i = -3; i <= 3; i++) {
      const len = 26 + 21 * Math.cos(i * 1.98 + d.age * 55) + 13 * (3 - Math.abs(i))
      g.line(x, cy + i * 3, x - dir * len, cy + i * 2.6, '#803cff', 4)
      g.line(x, cy + i * 3, x - dir * (len * 0.79), cy + i * 2.1, i % 2 ? VIOLET : '#fa6bbb', 2)
      if (len > 34) g.rect(x - dir * (len + 8), cy + i * 2.7, 4, 1, '#fac6ff')
    }
    g.alpha(1)
    g.line(x, cy, x - dir * 32, cy, '#fff8d0', 5)
    g.ellipse(x, cy, 11, 11, '#ad41d9')
    g.ellipse(x, cy, 9, 9, '#ff8ed9')
    g.ellipse(x, cy, 8, 8, '#c8adff')
    g.ellipse(x - dir, cy - 1, 7, 7, '#fffdea')
    const a = d.age * 24 * dir
    for (const s of [-1, 1])
      for (let j = -2; j <= 2; j++) {
        const u = s * (2.4 + j * j * 0.64),
          v = j * 2
        g.rect(
          x + u * Math.cos(a) - v * Math.sin(a) - 0.5,
          cy + u * Math.sin(a) + v * Math.cos(a) - 0.5,
          1.5,
          1,
          '#ec325e'
        )
      }
    g.star(x + dir * 6, cy - 6, 4, 1.2, 4, 0.2, '#ffffff')
    return
  }
  for (let i = 0; i < 2; i++) {
    const t = d.age - (i ? 0.333 : 0.14)
    if (t < -0.14 || t > 0.23) continue
    const dir = d.dir * (i ? 1 : -1)
    const alpha = t < 0 ? 0.8 + t * 3 : 0.85 - t * 3.6
    const x = d.x - dir * (57 - clamp((t + 0.08) * 130, 0, 22)),
      y = d.y
    const pose = t < -0.045 ? 13 : t < 0 ? 12 : t < 0.095 ? 14 : 15
    const col = i ? '#5ef0ff' : VIOLET
    const key = 'taejin_tech:' + pose
    for (let j = 2; j > 0; j--)
      g.spr(key, x - dir * j * 8, y, { flip: dir < 0, alpha: (0.31 * alpha) / j, sil: col })
    g.sprRim(key, x, y, col, { flip: dir < 0, alpha, flash: 0.42, flashColor: col })
  }
}

export function focusRings(w, p, x, y) {
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 + w.time * 7
    const rx = 18 + 12 * (1 - p.focus)
    const col = i % 2 ? '#fffad4' : '#ed94ff'
    const px = x + Math.cos(angle) * rx
    const py = y - 34 + Math.sin(angle) * rx * 1.2
    g.line(px, py, px + Math.sin(angle) * 6, py - Math.cos(angle) * 6, col, p.focus === 1 ? 2 : 1)
  }
  if (p.focus === 1) g.ring(x, y - 2, 28 + 2 * Math.sin(w.time * 15), 8, VIOLET)
}

// A readable release cue near the batter's feet. Only the last phase
// consumes spirit. The segmented meter above mirrors the reserved stock.
export function chargeStrip(w, p, sweet) {
  const drive = p.focus > 0
  const ready = p.focus === 1
  const value = drive ? p.focus : Math.min(1, p.charge / 0.8)
  // the boss in reach has read this one (sim/duel.js): no white call, a steel bar, until SP makes
  // a DRIVE of it
  const read = wouldCatch(w, p)
  const color = drive ? VIOLET : read ? READ_C : sweet ? '#ffffff' : '#ffcc54'
  // LET GO, until three HOME RUNS say she knows; the white bar is the same call
  const label = ready
    ? CHARACTERS[w.run.char].driveName + '  SP -1'
    : read
      ? '읽혔다'
      : sweet && !knows(w.run, 'homer')
        ? '떼기!'
        : drive
          ? 'SP 1'
          : ''
  const width = Math.max(40, g.measure(label, 's') + 10)
  const x = clamp(Math.round((p.x - w.cam.x) * ZOOM - width / 2), 2, W - width - 2)
  const y = clamp(Math.round((p.y - w.cam.y) * ZOOM + 3), 48, H - 18)
  g.rect(x - 1, y - 1, width + 2, label ? 16 : 6, INK)
  g.rect(x, y, width, 4, drive ? '#50286a' : '#74322d')
  if (value > 0) {
    const n = Math.round(value * width)
    g.rect(x, y, n, 4, color)
    g.rect(x, y, n, 1, '#fffedb')
  }
  if (!drive && value < 1) g.rect(x + Math.round(width * 0.4), y, 1, 4, INK)
  if (label)
    g.text(label, x + width / 2, y + 4, {
      f: 's',
      align: 'center',
      c: ready ? '#fff6d8' : read ? READ_C : color,
    })
}
