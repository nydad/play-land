import { ahead } from '../../src/sim/path.js'
import { blankFrame } from '../../src/core/input.js'

export function swingOnly(w) {
  const frame = blankFrame()
  const p = w.player
  const e = w.nearest(p.x, p.y, null, 600)
  // Walk into range and turn to face the nearest target. No deliberate
  // combos, holds, jumps, dodge or special. Accidental counters still count.
  if (e) {
    const dx = e.x - p.x
    const dy = e.y - p.y
    frame.x = Math.abs(dx) > 32 || dx * p.dir < 0 ? Math.sign(dx) : 0
    frame.y = Math.abs(dy) > 7 ? Math.sign(dy) : 0
  } else Object.assign(frame, ahead(w))
  const beat = (w.frames || 0) % 9
  frame.pa = beat === 0
  frame.a = beat <= 4
  return frame
}
