// A completed room can still contain broken frames. Check each simulated tick,
// before life/continue handling can mask an invalid state. Prefer ELITE routes.
// Usage: node tests/physics.mjs [gate=all] [firstSeed=101] [count=10]
import { playRun, DOJO_MAX } from './lib/sim.mjs'
import { setProfile } from '../src/data/feats.js'
import assert from 'node:assert/strict'

const gates = process.argv[2] && process.argv[2] !== 'all' ? [Number(process.argv[2])] : [0, 5, 10]
const first = Number(process.argv[3] ?? 101)
const count = Number(process.argv[4] ?? 10)
assert.ok(Number.isSafeInteger(first) && first > 0 && Number.isSafeInteger(count) && count > 0)
for (const gate of gates) {
  assert.ok(Number.isInteger(gate) && gate >= 0 && gate <= 10)
  let frames = 0,
    rooms = 0,
    failed = 0
  for (let seed = first; seed < first + count; seed++)
    for (const char of ['danbi', 'taejin']) {
      setProfile(gate ? null : {})
      const skill = gate ? 'expert' : seed % 2 ? 'novice' : 'average'
      const errors = new Map()
      const fail = (message, w) => {
        if (!errors.has(message))
          errors.set(message, {
            stage: w.stage + 1,
            room: w.room.kind,
            frame: w.frames,
            st: w.player.st,
            hp: w.player.hp,
            z: w.player.z,
          })
      }
      const result = playRun({
        char,
        seed,
        gate,
        elites: true,
        skill,
        meta: gate ? DOJO_MAX : {},
        inspectFrame(w) {
          frames++
          const p = w.player
          if (!Number.isFinite(p.x + p.y + p.z + p.hp + p.sp + w.run.score)) fail('invalid player value', w)
          if (p.hp < 0 || p.hp > w.b.maxHp) fail('HP out of range', w)
          if (p.hp <= 0 && !p.dying && p.st !== 'dead' && p.st !== 'out') fail('active at zero HP', w)
          if (p.hp <= 0 && (w.phase === 'clear' || w.result === 'clear')) fail('clear during KO', w)
          if ((p.st === 'walk' || p.st === 'idle') && p.z !== 0) fail('feet off the floor', w)
          if (w.phase === 'fight' && (p.y < w.floor[0] - 0.01 || p.y > w.floor[1] + 0.01))
            fail('outside playable floor', w)
          for (const e of w.enemies) {
            if (!Number.isFinite(e.x + e.y + e.hp + e.z)) fail('invalid enemy value', w)
            if (e.hp <= 0 && !e.dead && !e.gone && !e.ally) fail('active enemy at zero HP', w)
          }
        },
      })
      rooms += result.log.length
      const unfinished = result.log.filter((f) => !f.cleared)
      if (
        errors.size ||
        unfinished.length ||
        result.log.filter((f) => f.cleared && f.kind === 'boss').length !== 6
      ) {
        failed++
        console.error(
          JSON.stringify({ gate, char, seed, skill, errors: Object.fromEntries(errors), unfinished })
        )
      }
    }
  console.log(JSON.stringify({ gate, first, count, runs: count * 2, frames, rooms, failed }))
  if (failed) process.exitCode = 1
}
