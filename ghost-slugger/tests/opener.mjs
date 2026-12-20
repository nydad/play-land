// Compare two input policies under identical first-life conditions.
// Stop on the first lethal hit or after three minutes of real 60 Hz steps.
import { ROSTER } from '../src/data/characters.js'
import assert from 'node:assert/strict'
import { ahead } from '../src/sim/path.js'
import { blankFrame } from '../src/core/input.js'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { Bot } from '../src/sim/bot.js'

const seeds = Number(process.argv[2] || 10)
assert.ok(Number.isSafeInteger(seeds) && seeds > 0, 'Expected a positive number of seeds')

function repeat(w) {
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

for (const char of ROSTER) {
  for (const policy of ['repeat', 'expert']) {
    let lost = 0
    let ko = 0
    let frames = 0
    for (let seed = 1; seed <= seeds; seed++) {
      const run = new Run({ char, arcade: true, seed })
      const w = new StreetWorld(run)
      const bot = policy === 'expert' && new Bot('expert', seed + 99)
      for (let f = 0; f < 180 * 60 && !w.player.dying && !w.result; f++) {
        w.step(bot ? bot.frame(w) : repeat(w))
        w.sounds.length = 0
        frames++
      }
      if (w.player.dying) lost++
      ko += run.kills
    }
    console.log(char, policy, {
      seeds,
      lost,
      meanKO: Math.round(ko / seeds),
      seconds: Math.round(frames / seeds / 60),
    })
  }
}
