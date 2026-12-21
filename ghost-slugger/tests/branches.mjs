// How many ways can ONE starting seed play out? Keep the crown outcome
// fixed so failing a timed hunt cannot inflate the effect of choosing a lane.
// Independently replay the recorded offers for every actual clear as well.
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { firstBall, offers } from '../src/sim/fork.js'
import { MAX_SEAM, SEAM_IDS } from '../src/data/seams.js'
import { ROSTER } from '../src/data/characters.js'

const ledger = process.argv[2] || new URL('../docs/dev/v7.0-runs.csv', import.meta.url)
const [header, ...rows] = readFileSync(ledger, 'utf8')
  .trim()
  .split(/\r?\n/)
  .map((line) => line.split(','))
const field = (row, k) => row[header.indexOf(k)]
const trials = new Set()
const signatures = new Set()
const bySeed = new Map()
const skills = ['novice', 'average', 'expert', 'repeat']
function route(seed, decisions) {
  const stitches = firstBall(seed),
    v = stitches.levels
  const streets = []
  for (const [stage, outcome] of decisions.entries()) {
    const { up, down } = offers({ seed, stage, stitches })
    assert.notEqual(up, down)
    const [result, kept = 0] = String(outcome).split(':')
    const id = result === 'rest' ? down : up
    assert.ok(SEAM_IDS.includes(id) && !(v[id] >= MAX_SEAM))
    v[id] = Math.min(MAX_SEAM, (v[id] || 0) + (result === 'win' ? 2 : 1)) - kept
    streets.push(result + '-' + id + (+kept ? '-' + kept : ''))
  }
  const levels = Object.entries(v).sort()
  const effects = levels.map(([id, n]) => id + (n === MAX_SEAM ? '*' : '')).join('|')
  const threads = levels.map(([id, n]) => id + n).join('|')
  return { first: stitches.first, streets: streets.join('|'), threads, effects }
}
for (const row of rows) {
  assert.equal(row.length, header.length)
  const seed = +field(row, 'seed'),
    hero = field(row, 'character'),
    skill = field(row, 'skill')
  assert.ok(ROSTER.includes(hero) && skills.includes(skill))
  assert.ok(seed >= 1 && seed <= 60 && Number.isInteger(seed))
  const streets = field(row, 'streets')
  // A thief's net take on that street rides along as outcome:levels.
  const choices = streets.split('|').map((z) => z.split('-')[0] + ':' + (z.split('-')[2] || 0))
  assert.equal(choices.length, 6)
  assert.ok(choices.every((t) => ['rest', 'win', 'hunt'].includes(t.split(':')[0])))
  const b = route(seed, choices)
  assert.equal(b.first, field(row, 'first_ball'))
  assert.equal(b.streets, streets)
  assert.equal(b.threads, field(row, 'threads'))
  trials.add([seed, hero, skill].join('/'))
  signatures.add(b.effects)
  if (!bySeed.has(seed)) bySeed.set(seed, new Set())
  bySeed.get(seed).add(b.effects)
}
assert.equal(trials.size, rows.length)
assert.equal(trials.size, ROSTER.length * skills.length * 60)
function distribution(counts) {
  counts.sort((a, b) => a - b)
  return { min: counts[0], median: (counts[29] + counts[30]) / 2, max: counts.at(-1) }
}
console.log(
  'Recorded clears',
  rows.length,
  'distinct effect sets',
  signatures.size,
  'per seed',
  distribution(Array.from(bySeed.values(), (v) => v.size))
)
for (const crown of ['hunt', 'win']) {
  const levels = [],
    effects = []
  let different = 0
  for (const seed of bySeed.keys()) {
    const profiles = Array.from({ length: 64 }, (_, bits) =>
      route(
        seed,
        Array.from({ length: 6 }, (_, i) => (bits & (1 << i) ? crown : 'rest'))
      )
    )
    levels.push(new Set(profiles.map((z) => z.threads)).size)
    effects.push(new Set(profiles.map((z) => z.effects)).size)
    // Hold the first five directions fixed and change ONLY the last fork.
    for (let i = 0; i < 32; i++) {
      assert.notEqual(profiles[i].threads, profiles[i + 32].threads)
      if (profiles[i].effects !== profiles[i + 32].effects) different++
    }
  }
  console.log(
    crown,
    'per 64 directions',
    distribution(levels),
    'merging levels 1/2',
    distribution(effects),
    'distinct last fork',
    different,
    'of',
    32 * bySeed.size
  )
}
