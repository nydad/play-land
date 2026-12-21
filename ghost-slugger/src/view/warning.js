// The boss alarm: two bands of warning tape and the red WARNING plate (FINAL over it for the last
// boss). The street draws it over the live fight while the boss walks in (sim/boss.js TAPE); the
// splash of the old boss rooms draws the same tape round its face card (scenes/fight.js).
import * as g from '../core/gfx.js'
import { W } from '../core/util.js'
import { TAPE } from '../sim/boss.js'
import { C } from './ui.js'

// frames a band takes to slide in, and out again
const SLIDE = 6

// One band. Stripes step a pixel at a time, so the edges stay hard. dir -1: in from the left and
// running left; out: 0..1 of the way off the other side.
export function tape(y, dir, fr, out = 0) {
  const sx = Math.round(dir * (Math.max(0, SLIDE - fr) / SLIDE - out) * W)
  const off = fr % 24
  g.rect(sx, y, W, 16, '#3a0a14')
  for (let j = 0; j < 16; j++) {
    // one stripe step per two rows: a 26 degree lean with clean stair edges
    const lean = Math.floor((15 - j) / 2)
    for (let x = -24 + ((off * dir + 240) % 24); x < W; x += 24) g.rect(sx + x + lean, y + j, 9, 1, C.red)
  }
  g.rect(sx, y - 1, W, 1, C.ink)
  g.rect(sx, y + 16, W, 1, C.ink)
}
export function plate(y) {
  const im = g.img.warning
  if (im) g.image('warning', Math.round(W / 2 - im.width / 2), y)
  else g.text('WARNING', W / 2, y + 16, { f: 'l', s: 2, c: C.red, align: 'center', ol: C.ink })
}
export const finalWord = (y) =>
  g.text('FINAL', W / 2, y, { f: 'l', s: 2, c: C.gold, align: 'center', ol: C.ink })

// Under the HUD and along the bottom edge, the floor between them left clear. The plate blinks
// between them and goes a beat before the tape does.
const TOP = 35,
  BOTTOM = 251
export function drawWarning(w) {
  const left = w.belt?.warning
  // (a save from before the tape can hold a boss already fighting under the old clock)
  if (!(left > 0) || !w.arena || (w.boss && w.boss.st !== 'enter')) return
  const last = w.stage === 5
  const fr = Math.max(0, Math.round((TAPE - left) * 60)),
    end = Math.round(left * 60)
  const out = Math.max(0, SLIDE - end) / SLIDE
  tape(TOP, -1, fr, out)
  tape(BOTTOM, 1, fr, out)
  if (fr < SLIDE || end < SLIDE) return
  if (last) finalWord(49)
  if (fr % 16 < 11) plate(last ? 74 : 58)
}
