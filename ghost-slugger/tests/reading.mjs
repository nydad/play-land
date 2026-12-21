// Does tracking the landing zone pay for walking away from the nearest
// enemy? Pair normal expert runs with the same bot unable to see the orb.
// No game rules are turned off. Even a blind player can get a lucky hit.
// node tests/reading.mjs < runs.jsonl > docs/dev/v7.0-ring.csv
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Bot } from '../src/sim/bot.js'
import { playStreet } from './lib/street.mjs'

class Blind extends Bot {
  frame(w) {
    if (!w.belt.orb) return super.frame(w)
    // Hide only the pitch from the decision, never from world.step().
    const view = Object.create(w)
    view.belt = Object.create(w.belt)
    view.belt.orb = null
    return super.frame(view)
  }
}

const trained = readFileSync(0, 'utf8')
  .trim()
  .split(/\r?\n/)
  .map((r) => JSON.parse(r))
  .filter((r) => r.skill === 'expert')
  .sort((a, b) => a.char.localeCompare(b.char) || a.seed - b.seed)
assert.ok(trained.length)
function row(r) {
  assert.equal(r.districts.length, 6)
  assert.ok(r.districts.every((d) => !d.timeout))
  return [
    Math.round(r.s * 60),
    r.ct,
    r.districts.reduce((n, d) => n + d.deaths, 0),
    ...['serves', 'returns', 'golden', 'wallBallHits', 'ballDamage', 'goldWon'].map((k) => r.tally[k] || 0),
  ]
}
const cols = [
  'frames',
  'continues',
  'deaths',
  'pitches',
  'returns',
  'perfect',
  'bank_hits',
  'ball_damage',
  'crowns',
]
console.log(
  ['char', 'seed', ...['watch', 'blind'].flatMap((mode) => cols.map((k) => mode + '_' + k))].join(',')
)
for (const r of trained) {
  const { char, seed, skill, gate } = r
  assert.ok(r.stitches && !gate && r.tally.serves)
  const blind = playStreet({ char, seed, skill, gate, meta: {}, bot: new Blind(skill, seed + 99) })
  assert.equal(blind.stitches.first, r.stitches.first)
  console.log([char, seed, ...row(r), ...row(blind)].join(','))
}
