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
// running left; out: 0..1 of the way off the other side; h: its height.
export function tape(y, dir, fr, out = 0, h = 16) {
  const sx = Math.round(dir * (Math.max(0, SLIDE - fr) / SLIDE - out) * W)
  const off = fr % 24
  g.rect(sx, y, W, h, '#3a0a14')
  for (let j = 0; j < h; j++) {
    // one stripe step per two rows: a 26 degree lean with clean stair edges
    const lean = Math.floor((h - 1 - j) / 2)
    for (let x = -24 + ((off * dir + 240) % 24); x < W; x += 24) g.rect(sx + x + lean, y + j, 9, 1, C.red)
  }
  g.rect(sx, y - 1, W, 1, C.ink)
  g.rect(sx, y + h, W, 1, C.ink)
}
export function plate(y) {
  const im = g.img.warning
  if (im) g.image('warning', Math.round(W / 2 - im.width / 2), y)
  else g.text('WARNING', W / 2, y + 16, { f: 'l', s: 2, c: C.red, align: 'center', ol: C.ink })
}
export const finalWord = (y) =>
  g.text('FINAL', W / 2, y, { f: 'l', s: 2, c: C.gold, align: 'center', ol: C.ink })

// The street's: one band between the top bar and the HITS count and one along the bottom edge, the
// floor between them left clear, and the plate on the back wall behind everyone, so it never hides
// who is being steered. The plate blinks between the bands and goes a beat before they do.
const BAND = 12,
  TOP = 34,
  BOTTOM = 255
function alarm(w) {
  const left = w.belt?.warning
  // (a save from before the tape can hold a boss already fighting under the old clock)
  if (!(left > 0) || !w.arena || (w.boss && w.boss.st !== 'enter')) return null
  const last = w.stage === 5
  const fr = Math.max(0, Math.round((TAPE - left) * 60)),
    end = Math.round(left * 60)
  return { last, fr, end, y: last ? 74 : 58, up: fr >= SLIDE && end >= SLIDE }
}
export function drawTapes(w) {
  const a = alarm(w)
  if (!a) return
  const out = Math.max(0, SLIDE - a.end) / SLIDE
  tape(TOP, -1, a.fr, out, BAND)
  tape(BOTTOM, 1, a.fr, out, BAND)
}
export function drawPlate(w) {
  const a = alarm(w)
  if (!a?.up || a.fr % 16 >= 11) return
  if (a.last) finalWord(a.y - 25)
  plate(a.y)
}
// what the words over the fight keep off while it is up (view/world.js noGo)
export function alarmBoxes(w) {
  const a = alarm(w)
  if (!a) return []
  const half = (g.img.warning?.width || 240) / 2
  return [
    { x0: 0, x1: W, y0: TOP - 1, y1: TOP + BAND + 1 },
    { x0: 0, x1: W, y0: BOTTOM - 1, y1: BOTTOM + BAND + 1 },
    { x0: W / 2 - half, x1: W / 2 + half, y0: TOP, y1: a.y + (g.img.warning?.height || 50) },
  ]
}
