// A second seed range, outside the 60 runs used for tuning. Measure
// intervals in active game frames. A pitch is a chance to act, not a
// successful return. Include time to the first pitch and from the last
// one to the end, even in a district where nobody was hit by a ball.
import assert from 'node:assert/strict'
import { ROSTER } from '../src/data/characters.js'
import { playStreet } from './lib/street.mjs'

const start = Number(process.argv[2] ?? 1001)
const count = Number(process.argv[3] ?? 60)
const skill = process.argv[4] ?? 'expert'
assert.ok(Number.isSafeInteger(start) && start >= 1)
assert.ok(Number.isSafeInteger(count) && count >= 1 && start + count <= 2 ** 32)
assert.ok(['novice', 'average', 'expert'].includes(skill))

const keys = ['serves', 'returns', 'golden', 'wallReturns', 'goldRoad', 'goldWon', 'thieves', 'feasts']
console.log(
  [
    'character',
    'skill',
    'seed',
    'combat_frames',
    'continues',
    'deaths',
    'ko',
    'first_ball',
    'first_pitch',
    'first_return',
    'first_sign',
    'first_jar',
    'max_pitch_gap',
    ...keys,
    ...Array.from({ length: 6 }, (_, i) => 'stage' + (i + 1) + '_pitches'),
    'pitch_gaps',
  ].join(',')
)
for (let seed = start; seed < start + count; seed++)
  for (const char of ROSTER) {
    const gaps = []
    const pitches = Array(6).fill(0)
    let frames = 0,
      prev = 0,
      hit,
      sign,
      jar
    const r = playStreet({
      char,
      seed,
      gate: 0,
      meta: {},
      skill,
      inspectFrame(w) {
        frames++
        const t = w.run.tally
        if (t.serves > gaps.length) {
          gaps.push(frames - prev)
          prev = frames
          pitches[w.stage]++
        }
        if (t.returns) hit ??= frames
        if (w.belt.fork) sign ??= frames
        if (t.jars) jar ??= frames
      },
    })
    assert.equal(r.districts.length, 6)
    assert.equal(r.legs.length, 102)
    assert.ok(!r.districts.some((d) => d.timeout))
    assert.equal(Math.round(r.s * 60), frames)
    assert.ok(gaps.length > 0 && sign && jar)
    assert.equal(gaps.length, r.tally.serves)
    const first = gaps[0]
    gaps.push(frames - prev)
    assert.equal(
      gaps.reduce((a, b) => a + b, 0),
      frames
    )
    console.log(
      [
        char,
        skill,
        seed,
        frames,
        r.ct,
        r.districts.reduce((n, d) => n + d.deaths, 0),
        r.ko,
        r.stitches.first,
        first,
        hit ?? '',
        sign,
        jar,
        Math.max(...gaps),
        ...keys.map((k) => r.tally[k] || 0),
        ...pitches,
        gaps.join('|'),
      ].join(',')
    )
  }
