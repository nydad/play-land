import assert from 'node:assert/strict'
import { Run } from '../src/game.js'
import { dailyChallenge } from '../src/arcade.js'
import { drive } from './sim.mjs'

// Eight starters and three conditions repeat after 24 days, with new seeds.
const covered = new Set()
let wins = 0
for (let i = 0; i < 24; i++) {
  const daily = dailyChallenge(Date.UTC(2026, 0, i + 1))
  const g = new Run({ daily })
  covered.add(daily.label + daily.starter)
  let frames = 0
  while (!['won', 'lost'].includes(g.phase)) {
    assert.ok(++frames <= 36000, daily.date + ' timed out in stage ' + g.stage)
    if (g.phase === 'pick') g.choose(i % 3, i % 2 === 1)
    g.tick(1 / 60, [drive(g, g.players[0], 2)])
  }
  assert.equal(g.players.length, 1)
  if (g.phase === 'won') wins++
}
assert.equal(covered.size, 24)
console.log('Daily combinations', covered.size, 'wins', wins)
